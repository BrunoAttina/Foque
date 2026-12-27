// Cliente do Supabase. Segue o guia do Expo: https://docs.expo.dev/guides/using-supabase/
import 'expo-sqlite/localStorage/install';

import { createClient, type Session } from '@supabase/supabase-js';
import { AppState } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Supabase não configurado: defina EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY no .env.local (veja .env.example).',
  );
}

// Mesmo nome que o Supabase usa por padrão; explícito porque lerSessaoSalva depende dele.
const CHAVE_SESSAO = `sb-${new URL(supabaseUrl).hostname.split('.')[0]}-auth-token`;

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    storageKey: CHAVE_SESSAO,
    // Sessão de login guardada no SQLite do aparelho.
    storage: localStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

/**
 * Sessão de login guardada no aparelho, mesmo com o acesso vencido. Não vai à rede.
 * Sem internet, supabase.auth devolve null para um acesso vencido, embora a conta continue
 * conectada: ele só apaga o que está guardado quando o servidor recusa a renovação.
 */
export function lerSessaoSalva(): Session | null {
  try {
    const sessao = JSON.parse(localStorage.getItem(CHAVE_SESSAO) ?? 'null') as Session | null;
    return sessao?.refresh_token && sessao.user?.id ? sessao : null;
  } catch {
    return null;
  }
}

// Renova o token só enquanto o app está em primeiro plano.
AppState.addEventListener('change', (estado) => {
  if (estado === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
