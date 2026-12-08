// Dados no aparelho (AsyncStorage; as chaves do Gemini e do Jev no SecureStore). Com login Google,
// cada escrita também vai para a nuvem e `sincronizar` junta aparelho e nuvem.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { type FichaAntiga, migrarFicha } from './dados';
import type { Historia } from './historias';
import type { DadosCampanha, Msg } from './mestre';
import { modeloValido, type Uso } from './modelos';
import { apagarRemoto, puxarTudo, subir, usuario } from './conta';
import { type Item, planejarSync } from './sincronia';

export type Campanha = DadosCampanha & { id: string; mensagens: Msg[]; fim?: boolean; atualizada: number; uso?: Uso };

const C = 'campanha:';
const H = 'historia:';
const PERFIL = 'perfil';

// ponytail: na web (só para testar no navegador) não há SecureStore; as chaves caem no localStorage.
const web = Platform.OS === 'web';
const lerSegredo = (k: string) => (web ? AsyncStorage.getItem(k) : SecureStore.getItemAsync(k));
const gravarSegredo = (k: string, v: string) =>
  web ? (v ? AsyncStorage.setItem(k, v) : AsyncStorage.removeItem(k))
  : v ? SecureStore.setItemAsync(k, v) : SecureStore.deleteItemAsync(k);
export const lerChave = () => lerSegredo('gemini_key');
const gravarChave = (v: string) => gravarSegredo('gemini_key', v);
export const lerChaveJev = () => lerSegredo('jev_key');

export const lerModelo = async () => modeloValido(await AsyncStorage.getItem('modelo'));

async function perfilLocal(): Promise<Item | null> {
  const [chave, modelo, jev, t] = await Promise.all([
    lerChave(), AsyncStorage.getItem('modelo'), lerChaveJev(), AsyncStorage.getItem('perfilAtualizado')]);
  if (!chave && !modelo && !jev) return null;
  // Sem data (salvo antes da conta existir) conta como novo, para nunca ser apagado por engano.
  return { chave: PERFIL, valor: { gemini_key: chave, modelo, jev_key: jev }, atualizado: Number(t) || Date.now() };
}

async function perfilMudou() {
  await AsyncStorage.setItem('perfilAtualizado', String(Date.now()));
  const p = await perfilLocal();
  if (p) void subir(p.chave, p.valor, p.atualizado);
}

export const salvarChave = async (v: string) => { await gravarChave(v); await perfilMudou(); };
export const salvarChaveJev = async (v: string) => { await gravarSegredo('jev_key', v); await perfilMudou(); };
export const salvarModelo = async (v: string) => { await AsyncStorage.setItem('modelo', v); await perfilMudou(); };

async function listar<T>(prefixo: string): Promise<T[]> {
  const chaves = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(prefixo));
  const pares = await AsyncStorage.multiGet(chaves);
  // Um registro corrompido não pode esconder todos os outros.
  return pares.flatMap(([k, v]) => {
    try {
      return v ? [JSON.parse(v) as T] : [];
    } catch {
      console.warn('registro ilegível ignorado', k);
      return [];
    }
  });
}

// Campanhas salvas antes do XP e do inventário por peso são atualizadas ao ler.
const migrar = (c: Campanha) => ({ ...c, ficha: migrarFicha(c.ficha as FichaAntiga) });
export const listarCampanhas = async () =>
  (await listar<Campanha>(C)).map(migrar).sort((a, b) => b.atualizada - a.atualizada);
export const lerCampanha = async (id: string) => {
  const v = await AsyncStorage.getItem(C + id);
  return v ? migrar(JSON.parse(v) as Campanha) : null;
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
      const p = i.valor as { gemini_key?: string | null; modelo?: string | null; jev_key?: string | null };
      await gravarChave(p.gemini_key ?? '');
      await gravarSegredo('jev_key', p.jev_key ?? '');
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
  await gravarSegredo('jev_key', '');
  const chaves = (await AsyncStorage.getAllKeys()).filter(
    (k) => k.startsWith(C) || k.startsWith(H) || ['modelo', 'perfilAtualizado', 'ultimaSync'].includes(k));
  await AsyncStorage.multiRemove(chaves);
}
