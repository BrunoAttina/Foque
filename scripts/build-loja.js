#!/usr/bin/env node
// Gera o arquivo AAB para enviar à Google Play: `npm run build:loja`.
//
// 1. Confere se a chave de envio está configurada no gradle.properties global do usuário.
// 2. Aumenta o android.versionCode no app.json.
// 3. Regenera a pasta android/ do zero (expo prebuild --clean).
// 4. Gera o AAB (gradlew bundleRelease).
// 5. Confere que o AAB foi assinado com a chave de envio, e não com a de depuração.
// Se algo falhar depois do passo 2, o versionCode volta ao valor anterior.
// Ver Documentacao/publicacao.md, item 3.3.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const RAIZ = path.resolve(__dirname, '..');
const APP_JSON = path.join(RAIZ, 'app.json');
const ANDROID = path.join(RAIZ, 'android');
const AAB = path.join(ANDROID, 'app', 'build', 'outputs', 'bundle', 'release', 'app-release.aab');
const WINDOWS = process.platform === 'win32';

function falhar(msg) {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
}

function rodar(comando, args, opcoes = {}) {
  console.log(`\n▶ ${comando} ${args.join(' ')}`);
  const r = spawnSync(comando, args, { stdio: 'inherit', shell: WINDOWS, ...opcoes });
  return r.status === 0;
}

// 1. Chave de envio configurada?
function lerPropriedadesGradle() {
  const home = process.env.GRADLE_USER_HOME || path.join(os.homedir(), '.gradle');
  const arquivo = path.join(home, 'gradle.properties');
  if (!fs.existsSync(arquivo)) return { arquivo, props: {} };
  const props = {};
  for (const linha of fs.readFileSync(arquivo, 'utf8').split(/\r?\n/)) {
    const m = linha.match(/^\s*([\w.]+)\s*=\s*(.*?)\s*$/);
    if (m) props[m[1]] = m[2];
  }
  return { arquivo, props };
}

const { arquivo: arquivoProps, props } = lerPropriedadesGradle();
const faltando = [
  'FOQUE_UPLOAD_STORE_FILE',
  'FOQUE_UPLOAD_STORE_PASSWORD',
  'FOQUE_UPLOAD_KEY_ALIAS',
  'FOQUE_UPLOAD_KEY_PASSWORD',
].filter((k) => !props[k]);
if (faltando.length > 0) {
  falhar(
    `A chave de envio não está configurada. Faltam em ${arquivoProps}:\n  ${faltando.join('\n  ')}\n` +
      'Veja o passo a passo em Documentacao/publicacao.md (item 3.3).',
  );
}
const arquivoChave = props.FOQUE_UPLOAD_STORE_FILE;
if (!fs.existsSync(arquivoChave)) {
  falhar(`O arquivo da chave não existe: ${arquivoChave}`);
}

// O Firebase entra no app durante o build: sem o arquivo, as notificações de amigos não chegam.
if (!fs.existsSync(path.join(RAIZ, 'google-services.json'))) {
  falhar('Falta o google-services.json na pasta do projeto. Veja Documentacao/notificacoes.md.');
}
// Pacote da Play, e não o do app de desenvolvimento (app.config.js).
delete process.env.FOQUE_DEV;

// 2. Aumenta o versionCode.
const appJsonOriginal = fs.readFileSync(APP_JSON, 'utf8');
const app = JSON.parse(appJsonOriginal);
const anterior = app.expo.android.versionCode ?? 0;
const novo = anterior + 1;
app.expo.android.versionCode = novo;
fs.writeFileSync(APP_JSON, JSON.stringify(app, null, 2) + '\n');
console.log(`versionCode: ${anterior} → ${novo} (versão ${app.expo.version})`);

function desfazer(msg) {
  fs.writeFileSync(APP_JSON, appJsonOriginal);
  falhar(`${msg}\nO versionCode voltou para ${anterior}.`);
}

// 3. Regenera a pasta android/.
const env = { ...process.env, EXPO_NO_GIT_STATUS: '1', CI: '1' };
if (!rodar('npx', ['expo', 'prebuild', '--clean', '--platform', 'android', '--no-install'], { cwd: RAIZ, env })) {
  desfazer('O expo prebuild falhou.');
}

// 4. Gera o AAB.
if (fs.existsSync(AAB)) fs.rmSync(AAB);
// Com a pasta explícita: alguns terminais do Windows não procuram programas na pasta atual.
const gradlew = WINDOWS ? '.\\gradlew.bat' : './gradlew';
if (!rodar(gradlew, ['bundleRelease'], { cwd: ANDROID, env })) {
  desfazer('O build do AAB falhou.');
}
if (!fs.existsSync(AAB)) desfazer(`O AAB não foi gerado em ${AAB}.`);

// 5. Confere a assinatura.
const keytool = process.env.JAVA_HOME
  ? path.join(process.env.JAVA_HOME, 'bin', WINDOWS ? 'keytool.exe' : 'keytool')
  : 'keytool';
const cert = spawnSync(keytool, ['-printcert', '-jarfile', AAB], { encoding: 'utf8' });
const saida = `${cert.stdout ?? ''}${cert.stderr ?? ''}`;
if (cert.status !== 0 || !/SHA1:/.test(saida)) {
  desfazer(`Não consegui ler a assinatura do AAB com o keytool:\n${saida}`);
}
if (/CN=Android Debug/i.test(saida)) {
  desfazer('O AAB saiu assinado com a chave de DEPURAÇÃO. A Play recusaria. Confira o gradle.properties global.');
}
const dono = (saida.match(/(?:Owner|Proprietário):\s*(.*)/) || [])[1] ?? '?';
const sha1 = (saida.match(/SHA1:\s*([0-9A-F:]+)/) || [])[1] ?? '?';
const tamanhoMb = (fs.statSync(AAB).size / 1024 / 1024).toFixed(1);

console.log(`
✔ AAB pronto para a Google Play
  Arquivo: ${AAB}
  Tamanho: ${tamanhoMb} MB
  Versão:  ${app.expo.version} (versionCode ${novo})
  Chave:   ${dono}
  SHA-1:   ${sha1}

Próximos passos:
  1. Enviar o arquivo na Play Console (Testar e lançar → faixa → Criar nova versão).
  2. Fazer commit do app.json (versionCode ${novo}).
`);
