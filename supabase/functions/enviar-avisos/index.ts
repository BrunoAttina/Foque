// Envia as notificações de amigos pelo Firebase. Roda no Supabase (Edge Functions), não no app.
// Como publicar: Documentacao/notificacoes.md. Segredo necessário: FIREBASE_CONTA (o JSON da conta de serviço).
//
// O banco chama esta função sem mandar nada (migration 0019). Ela busca a fila e envia.
// Por isso não confere quem chamou: uma chamada de fora só faz a fila andar mais cedo.

declare const Deno: {
  env: { get(nome: string): string | undefined };
  serve(responder: (pedido: Request) => Promise<Response>): void;
};

interface Aviso {
  token: string;
  tipo: 'pedido' | 'aceite' | 'focando';
  titulo: string;
  texto: string;
}

interface ContaFirebase {
  project_id: string;
  client_email: string;
  private_key: string;
}

/** Tela que abre ao tocar e canal do Android. Os mesmos nomes estão em src/domain/avisos.ts. */
const DESTINOS: Record<Aviso['tipo'], { url: string; canal: string }> = {
  pedido: { url: '/notificacoes', canal: 'amizades' },
  aceite: { url: '/amigos', canal: 'amizades' },
  focando: { url: '/amigos', canal: 'amigos-focando' },
};

function base64url(dados: string | ArrayBuffer): string {
  const bytes = typeof dados === 'string' ? new TextEncoder().encode(dados) : new Uint8Array(dados);
  let binario = '';
  for (const b of bytes) binario += String.fromCharCode(b);
  return btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

let acesso: { token: string; venceEm: number } | null = null;

/** Troca a conta de serviço por um acesso de 1 hora ao Firebase. */
async function acessoFirebase(conta: ContaFirebase): Promise<string> {
  const agora = Math.floor(Date.now() / 1000);
  if (acesso && acesso.venceEm > agora + 60) return acesso.token;

  const pem = conta.private_key.replace(/-----[^-]+-----/g, '').replace(/\s/g, '');
  const chave = await crypto.subtle.importKey(
    'pkcs8',
    Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const cabecalho = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const corpo = base64url(
    JSON.stringify({
      iss: conta.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: agora,
      exp: agora + 3600,
    }),
  );
  const assinatura = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    chave,
    new TextEncoder().encode(`${cabecalho}.${corpo}`),
  );

  const resposta = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${cabecalho}.${corpo}.${base64url(assinatura)}`,
    }),
  });
  if (!resposta.ok) throw new Error(`O Google recusou a conta de serviço (${resposta.status}).`);
  const dados = (await resposta.json()) as { access_token: string; expires_in: number };
  acesso = { token: dados.access_token, venceEm: agora + dados.expires_in };
  return acesso.token;
}

/** Chave de serviço que o Supabase entrega à função: a nova (sb_secret_...) ou a antiga. */
function chaveDoServidor(): string {
  const novas = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (novas) {
    const padrao = (JSON.parse(novas) as Record<string, string>).default;
    if (padrao) return padrao;
  }
  const antiga = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!antiga) throw new Error('Sem a chave de serviço do Supabase.');
  return antiga;
}

async function chamarBanco(funcao: string, argumentos: object): Promise<Response> {
  const chave = chaveDoServidor();
  const cabecalhos: Record<string, string> = { 'Content-Type': 'application/json', apikey: chave };
  // A chave antiga é um JWT e vai também aqui; a nova não pode ir.
  if (chave.startsWith('eyJ')) cabecalhos.Authorization = `Bearer ${chave}`;
  const resposta = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/${funcao}`, {
    method: 'POST',
    headers: cabecalhos,
    body: JSON.stringify(argumentos),
  });
  if (!resposta.ok) throw new Error(`${funcao}: ${resposta.status} ${await resposta.text()}`);
  return resposta;
}

/** Envia para um aparelho. Devolve true se o Firebase aceitou. */
async function enviar(aviso: Aviso, conta: ContaFirebase, token: string): Promise<boolean> {
  const { url, canal } = DESTINOS[aviso.tipo];
  const resposta = await fetch(`https://fcm.googleapis.com/v1/projects/${conta.project_id}/messages:send`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: {
        token: aviso.token,
        notification: { title: aviso.titulo, body: aviso.texto },
        // O expo-notifications lê "body" como JSON e entrega em content.data.
        data: { title: aviso.titulo, message: aviso.texto, channelId: canal, body: JSON.stringify({ url }) },
        android: {
          priority: 'HIGH',
          ttl: aviso.tipo === 'focando' ? '900s' : '43200s',
          notification: { channel_id: canal },
        },
      },
    }),
  });
  if (resposta.ok) return true;

  const erro = await resposta.text();
  // App desinstalado ou aparelho trocado: não tenta mais.
  if (resposta.status === 404 || erro.includes('UNREGISTERED')) {
    await chamarBanco('esquecer_aparelho', { p_token: aviso.token });
  } else {
    // Sem o token do aparelho no registro.
    console.error(`Firebase ${resposta.status}: ${erro.slice(0, 300)}`);
  }
  return false;
}

Deno.serve(async () => {
  try {
    // Antes de buscar a fila: sem a conta de serviço, os avisos continuam nela.
    const segredo = Deno.env.get('FIREBASE_CONTA');
    if (!segredo) throw new Error('Falta o segredo FIREBASE_CONTA.');
    const conta = JSON.parse(segredo) as ContaFirebase;
    const token = await acessoFirebase(conta);

    const avisos = (await (await chamarBanco('pegar_avisos_push', {})).json()) as Aviso[];
    const enviados = await Promise.all(avisos.map((a) => enviar(a, conta, token).catch(() => false)));
    console.log(`Avisos: ${avisos.length}, aceitos pelo Firebase: ${enviados.filter(Boolean).length}`);
    return new Response('ok');
  } catch (erro) {
    console.error(erro instanceof Error ? erro.message : erro);
    return new Response('erro', { status: 500 });
  }
});
