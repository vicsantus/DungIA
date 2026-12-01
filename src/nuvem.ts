// Conta Google + cópia na nuvem (Supabase). Sem as variáveis EXPO_PUBLIC_SUPABASE_*, fica desligado
// e o app funciona só no aparelho. Passo a passo de configuração no README.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { requireOptionalNativeModule } from 'expo';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import type { CryptoDigestAlgorithm } from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { AppState } from 'react-native';

import type { Item } from './sincronia';

// O login (PKCE) do Supabase usa WebCrypto, que o React Native não tem; sem ele, o Supabase usa um
// desafio "plain" e Math.random. O expo-crypto fornece as duas peças, mas o Expo Go não traz esse
// módulo nativo: lá seguimos sem ele (só aviso no log) e no app instalado ele entra.
async function prepararCripto() {
  const g = globalThis as { crypto?: object };
  if (g.crypto || !requireOptionalNativeModule('ExpoCrypto')) return;
  const Crypto = await import('expo-crypto');
  g.crypto = {
    getRandomValues: Crypto.getRandomValues,
    subtle: { digest: (alg: string, dados: BufferSource) => Crypto.digest(alg as CryptoDigestAlgorithm, dados) },
  };
}

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const chavePublica = process.env.EXPO_PUBLIC_SUPABASE_KEY;

export const supabase = url && chavePublica
  ? createClient(url, chavePublica, {
    auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: 'pkce' },
  })
  : null;

export const disponivel = !!supabase;

// No React Native o token só se renova com o app em primeiro plano.
if (supabase) {
  AppState.addEventListener('change', (estado) =>
    estado === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh());
}

export async function usuario() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const u = data.session?.user;
  return u ? { id: u.id, nome: u.email ?? '' } : null;
}

// Login Google pelo navegador: o Google volta para o Supabase, que volta para o app com um código (PKCE).
export async function entrar() {
  if (!supabase) throw new Error('Conta não configurada.');
  await prepararCripto();
  // No Expo Go o navegador não devolve o login para o app (fica carregando no supabase.co).
  // Precisa do app próprio, com o endereço dungia:// (build de desenvolvimento; ver README).
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    throw new Error('O login com Google não funciona no Expo Go. Instale o build de desenvolvimento do Dungia (veja o README).');
  }
  const redirectTo = Linking.createURL('auth');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;
  const r = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (r.type !== 'success') return null;
  const { queryParams } = Linking.parse(r.url);
  const codigo = queryParams?.code;
  if (typeof codigo !== 'string') throw new Error(String(queryParams?.error_description ?? 'Login cancelado.'));
  const s = await supabase.auth.exchangeCodeForSession(codigo);
  if (s.error) throw s.error;
  return usuario();
}

// null quando o login não tem "sair" (Play Games).
export const sair: (() => Promise<void>) | null = async () => { await supabase?.auth.signOut(); };

export async function puxarTudo(): Promise<Item[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('itens').select('chave, valor, atualizado');
  if (error) throw error;
  return (data ?? []).map((r) => ({ chave: r.chave, valor: r.valor, atualizado: Number(r.atualizado) }));
}

// Escritas em segundo plano: falha só avisa; a próxima sincronia corrige.
export async function subir(chave: string, valor: unknown, atualizado: number) {
  const u = await usuario();
  if (!u) return;
  const { error } = await supabase!.from('itens').upsert({ dono: u.id, chave, valor, atualizado });
  if (error) console.warn('nuvem: falha ao subir', chave, error.message);
}

export async function apagarRemoto(chave: string) {
  if (!(await usuario())) return;
  const { error } = await supabase!.from('itens').delete().eq('chave', chave);
  if (error) console.warn('nuvem: falha ao apagar', chave, error.message);
}
