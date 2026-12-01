// Conta pelo Google Play Games (Android), com os dados nos Jogos Salvos da conta. Mesma interface de
// nuvem.ts. Desligado: o módulo nativo (modules/play-games) fica fora do build até ativar (ver README).
import { requireOptionalNativeModule } from 'expo';

import { chaveDoSave, type Item, nomeSave } from './sincronia';

type Nativo = {
  entrar(): Promise<boolean>;
  jogador(): Promise<{ id: string; nome: string } | null>;
  lerTudo(): Promise<{ nome: string; valor: string; atualizado: number }[]>;
  gravar(nome: string, valor: string, atualizado: number): Promise<void>;
  apagar(nome: string): Promise<void>;
};

const pg = requireOptionalNativeModule<Nativo>('DungiaPlayGames');

export const disponivel = !!pg;

export const usuario = async () => (pg ? pg.jogador() : null);

export async function entrar() {
  if (!pg) throw new Error('Play Games não está ativado neste build.');
  return (await pg.entrar()) ? pg.jogador() : null;
}

// O Play Games v2 não tem "sair": a conta é gerenciada no app Play Games.
export const sair: (() => Promise<void>) | null = null;

// ponytail: baixa todos os jogos salvos a cada sincronia; se ficar lento, ler só os metadados e baixar o que mudou.
export async function puxarTudo(): Promise<Item[]> {
  if (!(await usuario())) return [];
  return (await pg!.lerTudo()).map((s) => ({ chave: chaveDoSave(s.nome), valor: JSON.parse(s.valor), atualizado: s.atualizado }));
}

// Escritas em segundo plano: falha só avisa; a próxima sincronia corrige.
export async function subir(chave: string, valor: unknown, atualizado: number) {
  if (!(await usuario())) return;
  await pg!.gravar(nomeSave(chave), JSON.stringify(valor), atualizado).catch((e) => console.warn('play games: falha ao subir', chave, e));
}

export async function apagarRemoto(chave: string) {
  if (!(await usuario())) return;
  await pg!.apagar(nomeSave(chave)).catch((e) => console.warn('play games: falha ao apagar', chave, e));
}
