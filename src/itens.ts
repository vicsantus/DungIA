// Inventário por peso (SRD 5.2.1, em kg como no livro em português: 1 lb = 0,5 kg). Puro: testável no check.
import type { Item } from './regras';

type Tipo = 'arma' | 'armadura' | 'escudo' | 'veste' | 'recipiente' | 'item';
type Entrada = [RegExp, kg: number, Tipo, capacidade?: number];

// A ordem importa: o mais específico vem antes ("machado grande" antes de "machado").
// ponytail: tabela por palavra-chave; item que não casar pesa 0,5 kg. Ampliar aqui quando aparecer item novo.
const TABELA: Entrada[] = [
  // Recipientes
  [/mochila/, 2.5, 'recipiente', 15],
  [/\bbau\b|\barca\b/, 12.5, 'recipiente', 150],
  [/bolsa de componentes/, 1, 'veste'],
  [/saco de dormir/, 3.5, 'item'],
  [/\bsaco\b|sacola/, 0.25, 'recipiente', 15],
  [/algibeira|\bbolsa\b/, 0.5, 'recipiente', 3],
  // Armaduras e escudo
  [/escudo/, 3, 'escudo'],
  [/placas/, 32.5, 'armadura'],
  [/talas/, 30, 'armadura'],
  [/cota de malha/, 27.5, 'armadura'],
  [/cota de aneis/, 20, 'armadura'],
  [/meia.armadura/, 20, 'armadura'],
  [/escamas/, 22.5, 'armadura'],
  [/peitoral/, 10, 'armadura'],
  [/camis[aã]o de malha|cota de malha leve/, 10, 'armadura'],
  [/couro batido|couro cravejado/, 6.5, 'armadura'],
  [/armadura de peles|\bpeles\b/, 6, 'armadura'],
  [/armadura de couro|\bcouro\b/, 5, 'armadura'],
  [/acolchoad/, 4, 'armadura'],
  // Armas
  [/machado grande|machado de duas maos/, 3.5, 'arma'],
  [/machado de batalha|machado/, 2, 'arma'],
  [/machadinha/, 1, 'arma'],
  [/espada grande|montante|espada de duas maos/, 3, 'arma'],
  [/espada longa/, 1.5, 'arma'],
  [/espada curta/, 1, 'arma'],
  [/cimitarra/, 1.5, 'arma'],
  [/rapieira|florete/, 1, 'arma'],
  [/espada/, 1.5, 'arma'],
  [/adaga|punhal/, 0.5, 'arma'],
  [/lanca de cavalaria/, 3, 'arma'],
  [/\blanca\b/, 1.5, 'arma'],
  [/azagaia|dardo de arremesso/, 1, 'arma'],
  [/alabarda|glaive|archa/, 3, 'arma'],
  [/\bpique\b/, 9, 'arma'],
  [/tridente/, 2, 'arma'],
  [/malho/, 5, 'arma'],
  [/martelo de guerra/, 2.5, 'arma'],
  [/martelo leve/, 1, 'arma'],
  [/maca estrela|estrela da manha/, 2, 'arma'],
  [/\bmaca\b/, 2, 'arma'],
  [/mangual/, 1, 'arma'],
  [/picareta de guerra/, 1, 'arma'],
  [/clava grande/, 5, 'arma'],
  [/clava|porrete/, 1, 'arma'],
  [/bordao|cajado/, 2, 'arma'],
  [/foice/, 1, 'arma'],
  [/chicote/, 1.5, 'arma'],
  [/besta pesada/, 9, 'arma'],
  [/besta de mao/, 1.5, 'arma'],
  [/besta/, 2.5, 'arma'],
  [/\barco\b/, 1, 'arma'],
  [/zarabatana/, 0.5, 'arma'],
  [/\bfunda\b/, 0, 'arma'],
  [/\brede\b/, 1.5, 'arma'],
  [/\bdardo/, 0.1, 'arma'],
  // Vestes e itens usados no corpo
  [/tatuagem|cicatriz/, 0, 'veste'],
  [/manto|\bcapa\b|roupa|traje|botas|luvas|chapeu|capuz|tunica/, 2, 'veste'],
  [/\banel\b|amuleto|medalh|simbolo sagrado|\bcolar\b|broche|insignia/, 0.5, 'veste'],
  // Equipamento de aventura
  [/barril/, 35, 'item'],
  [/tenda/, 10, 'item'],
  [/corrente/, 5, 'item'],
  [/algemas/, 3, 'item'],
  [/pe de cabra/, 2.5, 'item'],
  [/\bcorda\b/, 2.5, 'item'],
  [/cantil|odre/, 2.5, 'item'],
  [/racao|racoes|provis/, 1, 'item'],
  [/tocha/, 0.5, 'item'],
  [/lanterna/, 1, 'item'],
  [/gancho/, 2, 'item'],
  [/grimorio|livro|tomo|diario/, 1.5, 'item'],
  [/kit de (primeiros socorros|curandeiro)|kit de herbalismo|kit/, 1.5, 'item'],
  [/ferramentas de ladrao/, 0.5, 'item'],
  [/ferramentas|ferreiro|carpinteiro/, 4, 'item'],
  [/alaude|lira|harpa|violino/, 1, 'item'],
  [/tambor/, 1.5, 'item'],
  [/flauta|apito|corneta|trompa|berrante/, 0.5, 'item'],
  [/pocao|frasco|vial|ampola/, 0.25, 'item'],
  [/pederneira|isqueiro/, 0.5, 'item'],
  [/aljava/, 0.5, 'item'],
  [/flechas|virotes/, 0.5, 'item'],
  // Moedas: 50 pesam 0,5 kg (SRD 5.2.1).
  [/moeda|pecas? de (ouro|prata|cobre|platina|electro)/, 0.01, 'item'],
];

const PESO_PADRAO = 0.5;

export const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export function catalogar(texto: string) {
  const m = texto.trim().match(/^(\d+)\s*x?\s+(.+)$/i);
  const qtd = m ? Math.max(1, Number(m[1])) : 1;
  const nome = m ? m[2].charAt(0).toUpperCase() + m[2].slice(1) : texto.trim();
  const n = normalizar(nome);
  const e = TABELA.find(([re]) => re.test(n));
  return { nome, qtd, kg: e ? e[1] : PESO_PADRAO, tipo: (e ? e[2] : 'item') as Tipo, capacidade: e?.[3] };
}

const novoId = () => Math.random().toString(36).slice(2, 10);
const NO_CORPO: Tipo[] = ['arma', 'armadura', 'escudo', 'veste', 'recipiente'];

export const pesoDe = (i: Pick<Item, 'kg' | 'qtd'>) => i.kg * i.qtd;
export const pesoTotal = (itens: Item[]) => itens.reduce((s, i) => s + pesoDe(i), 0);
export const cargaNo = (itens: Item[], recipiente: string) => itens.filter((i) => i.local === recipiente).reduce((s, i) => s + pesoDe(i), 0);
export const cargaMaxima = (forca: number) => forca * 7.5;
export const recipientes = (itens: Item[]) => itens.filter((i) => i.capacidade);

// Recipiente só fica no corpo (sem mochila dentro de mochila).
export function cabe(itens: Item[], item: Item, recipiente: string) {
  const r = itens.find((i) => i.id === recipiente);
  if (!r?.capacidade || item.capacidade || item.id === recipiente) return false;
  const ja = item.local === recipiente ? pesoDe(item) : 0;
  return cargaNo(itens, recipiente) - ja + pesoDe(item) <= r.capacidade + 1e-9;
}

export const mover = (itens: Item[], id: string, local: string) => itens.map((i) => (i.id === id ? { ...i, local } : i));

// Larga o item; se for recipiente, larga junto o que está dentro.
export function largar(itens: Item[], id: string) {
  const sai = (i: Item) => i.id === id || i.local === id;
  return { itens: itens.filter((i) => !sai(i)), largados: itens.filter(sai) };
}

// Equipamento inicial (texto) → itens: armas, armaduras, vestes e recipientes no corpo; o resto na mochila se couber.
// Sem nenhum recipiente, ganha uma Mochila (vem no pacote de aventureiro do SRD).
export function criarItens(nomes: string[], id: () => string = novoId): Item[] {
  const base = nomes.map((t) => ({ ...catalogar(t), id: id() }));
  if (!base.some((i) => i.tipo === 'recipiente')) base.push({ ...catalogar('Mochila'), id: id() });
  let itens: Item[] = base.map(({ tipo, capacidade, ...i }) => ({ ...i, local: 'corpo', ...(capacidade ? { capacidade } : {}) }));
  const mochila = recipientes(itens)[0];
  for (const b of base) {
    if (NO_CORPO.includes(b.tipo)) continue;
    const item = itens.find((i) => i.id === b.id)!;
    if (cabe(itens, item, mochila.id)) itens = mover(itens, item.id, mochila.id);
  }
  return itens;
}

// Item dado pelo Mestre: vai para o corpo; o jogador organiza depois.
export function itemGanho(g: string | { nome: string; kg?: number }, id: () => string = novoId): Item {
  const c = catalogar(typeof g === 'string' ? g : g.nome);
  const kg = typeof g === 'object' && typeof g.kg === 'number' && g.kg >= 0 ? g.kg : c.kg;
  return { id: id(), nome: c.nome, kg, qtd: c.qtd, local: 'corpo', ...(c.capacidade ? { capacidade: c.capacidade } : {}) };
}

// Item ganho que já existe na ficha (mesmo nome, não é recipiente) soma na pilha: "10 moedas de ouro" + 5 = 15.
export function ganharItem(itens: Item[], g: string | { nome: string; kg?: number }, id: () => string = novoId): Item[] {
  const novo = itemGanho(g, id);
  const pilha = !novo.capacidade && itens.find((i) => !i.capacidade && normalizar(i.nome) === normalizar(novo.nome));
  return pilha ? itens.map((i) => (i.id === pilha.id ? { ...i, qtd: i.qtd + novo.qtd } : i)) : [...itens, novo];
}

// Item tirado pelo Mestre (pelo nome, com quantidade opcional: "10 moedas de ouro"): diminui a pilha ou remove.
// O conteúdo de um recipiente removido cai no corpo.
export function perderItem(itens: Item[], nome: string): Item[] {
  const c = catalogar(nome);
  const n = normalizar(c.nome);
  const alvo =
    itens.find((i) => normalizar(i.nome) === n) ??
    itens.find((i) => normalizar(i.nome).includes(n) || n.includes(normalizar(i.nome)));
  if (!alvo) return itens;
  if (alvo.qtd > c.qtd) return itens.map((i) => (i.id === alvo.id ? { ...i, qtd: i.qtd - c.qtd } : i));
  return itens.filter((i) => i.id !== alvo.id).map((i) => (i.local === alvo.id ? { ...i, local: 'corpo' } : i));
}

export const kg = (n: number) => `${Number(n.toFixed(2)).toLocaleString('pt-BR')} kg`;
