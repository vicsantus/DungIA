// Decide o que subir, baixar ou apagar ao sincronizar aparelho e nuvem. Puro: testável no check.

export type Item = { chave: string; valor: unknown; atualizado: number };

// ponytail: último que salvou vence; dois celulares jogando a mesma partida ao mesmo tempo perdem turnos de um deles.
export function planejarSync(locais: Item[], remotos: Item[], ultimaSync: number) {
  const nuvem = new Map(remotos.map((r) => [r.chave, r]));
  const aqui = new Map(locais.map((l) => [l.chave, l]));
  const subir: Item[] = [];
  const baixar: Item[] = [];
  const removerLocal: string[] = [];

  for (const l of locais) {
    const r = nuvem.get(l.chave);
    if (!r) {
      // Não está na nuvem: é novo (subir) ou foi apagado em outro aparelho depois da última sincronia.
      if (l.atualizado > ultimaSync) subir.push(l);
      else removerLocal.push(l.chave);
    } else if (l.atualizado > r.atualizado) subir.push(l);
  }
  for (const r of remotos) {
    const l = aqui.get(r.chave);
    if (!l || r.atualizado > l.atualizado) baixar.push(r);
  }
  return { subir, baixar, removerLocal };
}

// Nome de jogo salvo do Play Games só aceita a-z, 0-9, "-", ".", "_" e "~": troca o ":" da chave por ".".
export const nomeSave = (chave: string) => chave.replace(':', '.');
export const chaveDoSave = (nome: string) => nome.replace('.', ':');
