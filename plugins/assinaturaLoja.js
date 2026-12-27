// Plugin de configuração: assina o build de release com a chave de envio da Google Play.
//
// A pasta android/ é gerada pelo `expo prebuild`, então a assinatura não pode ser editada à mão.
// Este plugin coloca no android/app/build.gradle uma configuração "release" que lê a chave
// das propriedades do Gradle. As senhas ficam no gradle.properties GLOBAL do usuário
// (C:\Users\<usuário>\.gradle\gradle.properties), fora do projeto:
//
//   FOQUE_UPLOAD_STORE_FILE=C:/Users/<usuário>/foque-chaves/foque-envio.jks
//   FOQUE_UPLOAD_STORE_PASSWORD=...
//   FOQUE_UPLOAD_KEY_ALIAS=foque-envio
//   FOQUE_UPLOAD_KEY_PASSWORD=...
//
// Sem essas propriedades, o release continua assinado com a chave de depuração (APK de teste).
// Ver Documentacao/publicacao.md, item 3.3.
const { withAppBuildGradle } = require('expo/config-plugins');

const MARCA = '// foque: assinatura da loja';

const CONFIG_RELEASE = `
        ${MARCA}
        release {
            if (project.hasProperty('FOQUE_UPLOAD_STORE_FILE')) {
                storeFile file(FOQUE_UPLOAD_STORE_FILE)
                storePassword FOQUE_UPLOAD_STORE_PASSWORD
                keyAlias FOQUE_UPLOAD_KEY_ALIAS
                keyPassword FOQUE_UPLOAD_KEY_PASSWORD
            }
        }`;

function aplicar(conteudo) {
  if (conteudo.includes(MARCA)) return conteudo;

  // 1. Nova configuração de assinatura "release", logo depois da "debug".
  const debug = /(signingConfigs\s*\{\s*debug\s*\{[^}]*\})/;
  if (!debug.test(conteudo)) {
    throw new Error('[assinaturaLoja] Não achei signingConfigs.debug no android/app/build.gradle.');
  }
  conteudo = conteudo.replace(debug, `$1${CONFIG_RELEASE}`);

  // 2. O buildType release passa a usar a chave da loja quando ela estiver configurada.
  const release = /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/;
  if (!release.test(conteudo)) {
    throw new Error('[assinaturaLoja] Não achei o signingConfig do buildType release.');
  }
  conteudo = conteudo.replace(
    release,
    "$1signingConfig project.hasProperty('FOQUE_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug",
  );
  return conteudo;
}

module.exports = function assinaturaLoja(config) {
  return withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== 'groovy') {
      throw new Error('[assinaturaLoja] Esperava android/app/build.gradle em Groovy.');
    }
    cfg.modResults.contents = aplicar(cfg.modResults.contents);
    return cfg;
  });
};

module.exports.aplicar = aplicar;
