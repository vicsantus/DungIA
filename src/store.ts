// Dados no aparelho (AsyncStorage; a chave do Gemini no SecureStore). Com login Google,
// cada escrita também vai para a nuvem e `sincronizar` junta aparelho e nuvem.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { Historia } from './historias';
import type { DadosCampanha, Msg } from './mestre';
import { MODELO_PADRAO } from './modelos';
import { apagarRemoto, puxarTudo, subir, usuario } from './conta';
import { type Item, planejarSync } from './sincronia';

export type Campanha = DadosCampanha & { id: string; mensagens: Msg[]; fim?: boolean; atualizada: number };

const C = 'campanha:';
const H = 'historia:';
const PERFIL = 'perfil';

// ponytail: na web (só para testar no navegador) não há SecureStore; a chave cai no localStorage.
const web = Platform.OS === 'web';
export const lerChave = () => (web ? AsyncStorage.getItem('gemini_key') : SecureStore.getItemAsync('gemini_key'));
const gravarChave = (v: string) =>
  web ? (v ? AsyncStorage.setItem('gemini_key', v) : AsyncStorage.removeItem('gemini_key'))
  : v ? SecureStore.setItemAsync('gemini_key', v) : SecureStore.deleteItemAsync('gemini_key');

export const lerModelo = async () => (await AsyncStorage.getItem('modelo')) || MODELO_PADRAO;

async function perfilLocal(): Promise<Item | null> {
  const [chave, modelo, t] = await Promise.all([lerChave(), AsyncStorage.getItem('modelo'), AsyncStorage.getItem('perfilAtualizado')]);
  if (!chave && !modelo) return null;
  // Sem data (salvo antes da conta existir) conta como novo, para nunca ser apagado por engano.
  return { chave: PERFIL, valor: { gemini_key: chave, modelo }, atualizado: Number(t) || Date.now() };
}

async function perfilMudou() {
  await AsyncStorage.setItem('perfilAtualizado', String(Date.now()));
  const p = await perfilLocal();
  if (p) void subir(p.chave, p.valor, p.atualizado);
}

export const salvarChave = async (v: string) => { await gravarChave(v); await perfilMudou(); };
export const salvarModelo = async (v: string) => { await AsyncStorage.setItem('modelo', v); await perfilMudou(); };

async function listar<T>(prefixo: string): Promise<T[]> {
  const chaves = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(prefixo));
  const pares = await AsyncStorage.multiGet(chaves);
  return pares.flatMap(([, v]) => (v ? [JSON.parse(v) as T] : []));
}

export const listarCampanhas = async () =>
  (await listar<Campanha>(C)).sort((a, b) => b.atualizada - a.atualizada);
export const lerCampanha = async (id: string) => {
  const v = await AsyncStorage.getItem(C + id);
  return v ? (JSON.parse(v) as Campanha) : null;
};
export async function salvarCampanha(c: Campanha) {
  const v = { ...c, atualizada: Date.now() };
  await AsyncStorage.setItem(C + c.id, JSON.stringify(v));
  void subir(C + c.id, v, v.atualizada);
}
export async function apagarCampanha(id: string) {
  await AsyncStorage.removeItem(C + id);
  void apagarRemoto(C + id);
}

// Histórias criadas têm id "custom-<ms>": a data vem do próprio id.
const criadaEm = (h: Historia) => Number(h.id.split('-')[1]) || 1;
export const listarCustom = () => listar<Historia>(H);
export const lerCustom = async (id: string) => {
  const v = await AsyncStorage.getItem(H + id);
  return v ? (JSON.parse(v) as Historia) : null;
};
export async function salvarCustom(h: Historia) {
  await AsyncStorage.setItem(H + h.id, JSON.stringify(h));
  void subir(H + h.id, h, criadaEm(h));
}
export async function apagarCustom(id: string) {
  await AsyncStorage.removeItem(H + id);
  void apagarRemoto(H + id);
}

export async function sincronizar() {
  if (!(await usuario())) return;
  const ultima = Number(await AsyncStorage.getItem('ultimaSync')) || 0;
  const [remotos, campanhas, historias, perfil] = await Promise.all([puxarTudo(), listarCampanhas(), listarCustom(), perfilLocal()]);
  const locais: Item[] = [
    ...campanhas.map((c) => ({ chave: C + c.id, valor: c, atualizado: c.atualizada })),
    ...historias.map((h) => ({ chave: H + h.id, valor: h, atualizado: criadaEm(h) })),
    ...(perfil ? [perfil] : []),
  ];
  const plano = planejarSync(locais, remotos, ultima);

  for (const i of plano.baixar) {
    if (i.chave === PERFIL) {
      const p = i.valor as { gemini_key?: string | null; modelo?: string | null };
      await gravarChave(p.gemini_key ?? '');
      if (p.modelo) await AsyncStorage.setItem('modelo', p.modelo);
      await AsyncStorage.setItem('perfilAtualizado', String(i.atualizado));
    } else await AsyncStorage.setItem(i.chave, JSON.stringify(i.valor));
  }
  await AsyncStorage.multiRemove(plano.removerLocal.filter((k) => k !== PERFIL));
  await Promise.all(plano.subir.map((i) => subir(i.chave, i.valor, i.atualizado)));
  await AsyncStorage.setItem('ultimaSync', String(Date.now()));
}

// Ao sair da conta: tira do aparelho tudo o que é do usuário (continua salvo na nuvem).
export async function limparLocal() {
  await gravarChave('');
  const chaves = (await AsyncStorage.getAllKeys()).filter(
    (k) => k.startsWith(C) || k.startsWith(H) || ['modelo', 'perfilAtualizado', 'ultimaSync'].includes(k));
  await AsyncStorage.multiRemove(chaves);
}
