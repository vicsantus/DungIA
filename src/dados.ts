import { criarItens, ganharItem, perderItem } from './itens';
import type { RespostaMestre } from './mestre';
import {
  type Atributo, aumentosAte, CLASSES, type Classe, type Ficha, type Item, PERICIAS, type Progressao, proficiencia, xpMinimo,
} from './regras';

export type Rnd = () => number;
export type Vantagem = 'normal' | 'vantagem' | 'desvantagem';

export const rolar = (lados: number, rnd: Rnd = Math.random) => 1 + Math.floor(rnd() * lados);
export const mod = (valor: number) => Math.floor((valor - 10) / 2);
export const sinal = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

// Guia 2.5: rolagem de atributos (4d6, descarta o menor).
export function rolar4d6(rnd: Rnd = Math.random) {
  const d = [0, 0, 0, 0].map(() => rolar(6, rnd)).sort((a, b) => a - b);
  return d[1] + d[2] + d[3];
}

export function d20(v: Vantagem = 'normal', rnd: Rnd = Math.random) {
  const a = rolar(20, rnd);
  if (v === 'normal') return { dado: a, rolagens: [a] };
  const b = rolar(20, rnd);
  return { dado: v === 'vantagem' ? Math.max(a, b) : Math.min(a, b), rolagens: [a, b] };
}

// "2d6+3", "d8", "1d10-1". Retorna null se a expressão não for válida.
export function rolarExpressao(expr: string, rnd: Rnd = Math.random) {
  const m = expr.replace(/\s/g, '').match(/^(\d*)d([1-9]\d*)([+-]\d+)?$/i);
  if (!m || /^0+$/.test(m[1])) return null; // "0d6" e "1d0" não são dados
  const qtd = Math.min(Number(m[1] || 1), 100);
  const rolagens = Array.from({ length: qtd }, () => rolar(Number(m[2]), rnd));
  const bonus = Number(m[3] || 0);
  return { total: rolagens.reduce((s, n) => s + n, 0) + bonus, rolagens, bonus };
}

// Distribui valores (maior primeiro) pela prioridade de atributos da classe.
export function sugerirAtributos(valores: number[], classe: Classe) {
  const ordenados = [...valores].sort((a, b) => b - a);
  const r = {} as Record<Atributo, number>;
  CLASSES[classe].prioridade.forEach((at, i) => (r[at] = ordenados[i]));
  return r;
}

// PV: máximo do dado de vida no 1º nível + média arredondada para cima nos seguintes, + CON por nível (SRD).
export function pvMaximo(classe: Classe, nivel: number, con: number) {
  const dado = CLASSES[classe].dado;
  return Math.max(1, dado + (nivel - 1) * (dado / 2 + 1) + nivel * mod(con));
}

// Pedido de rolagem feito pelo Mestre. Quem rola é sempre o app, nunca a IA.
export type Rolagem = {
  tipo: 'teste' | 'ataque' | 'salvaguarda' | 'dano' | 'iniciativa';
  atributo?: Atributo;
  pericia?: string;
  cd?: number;
  dados?: string;
  vantagem?: Vantagem;
  dano?: string; // em "ataque": rolado logo depois, se acertar
  motivo: string;
};

// Acerto crítico (SRD 5.2.1): rola os dados de dano duas vezes; o modificador não dobra. "1d8+3" vira "2d8+3".
export const dobrarDados = (expr: string) => expr.replace(/^\s*(\d*)d/i, (_, q: string) => `${2 * Number(q || 1)}d`);

// Resolve a rolagem com a ficha e devolve o texto "[ROLAGEM] ..." enviado ao Mestre. Ataque que acerta devolve
// também o dano que o jogador rola antes de a mensagem ir para o Mestre.
export function resolverRolagem(f: Ficha, r: Rolagem, rnd: Rnd = Math.random): { texto: string; dano?: string } {
  if (r.tipo === 'dano') {
    const res = rolarExpressao(r.dados ?? '', rnd) ?? rolarExpressao('1d6', rnd)!;
    return { texto: `[ROLAGEM] Dano (${r.dados || '1d6'}): [${res.rolagens.join(', ')}]${res.bonus ? ` ${sinal(res.bonus)}` : ''} = ${res.total}` };
  }
  const prof = proficiencia(f.nivel);
  const at: Atributo | undefined =
    r.tipo === 'iniciativa' ? 'DES'
    : r.pericia && PERICIAS[r.pericia] ? PERICIAS[r.pericia]
    : r.atributo ?? (r.tipo === 'ataque' ? (f.atributos.DES > f.atributos.FOR ? 'DES' : 'FOR') : undefined);
  let bonus = at ? mod(f.atributos[at]) : 0;
  if (r.tipo === 'teste' && r.pericia && f.pericias.includes(r.pericia)) bonus += prof;
  if (r.tipo === 'salvaguarda' && at && (CLASSES[f.classe].salvaguardas as Atributo[]).includes(at)) bonus += prof;
  if (r.tipo === 'ataque') bonus += prof;

  const { dado, rolagens } = d20(r.vantagem ?? 'normal', rnd);
  const total = dado + bonus;
  const nome = { teste: 'Teste', ataque: 'Ataque', salvaguarda: 'Salvaguarda', iniciativa: 'Iniciativa' }[r.tipo];
  const alvo = [r.pericia, at].filter(Boolean).join(' / ');
  let texto = `[ROLAGEM] ${nome}${alvo ? ` de ${alvo}` : ''}: d20 ${rolagens.length > 1 ? `[${rolagens.join(', ')}] (${r.vantagem}) ` : ''}${dado} ${sinal(bonus)} = ${total}`;
  const natural = r.tipo === 'ataque' && (dado === 20 || dado === 1); // 20 sempre acerta, 1 sempre erra
  const passou = !!r.cd && (natural ? dado === 20 : total >= r.cd);
  if (r.cd) texto += ` contra ${r.tipo === 'ataque' ? 'CA' : 'CD'} ${r.cd}: ${passou ? 'SUCESSO' : 'FALHA'}`;
  if (r.tipo === 'ataque' && dado === 20) texto += ' (ACERTO CRÍTICO)';
  if (r.tipo === 'ataque' && dado === 1) texto += ' (ERRO AUTOMÁTICO)';
  const dano = r.tipo === 'ataque' && passou && r.dano && rolarExpressao(r.dano) ? (dado === 20 ? dobrarDados(r.dano) : r.dano) : undefined;
  return dano ? { texto, dano } : { texto };
}

// SRD 5.2.1, com 0 PV: d20 sem bônus. 10+ é sucesso, 1 vale duas falhas, 20 volta com 1 PV.
// 3 sucessos: estável (contadores zerados); 3 falhas: morte.
export function salvarDaMorte(f: Ficha, rnd: Rnd = Math.random): { ficha: Ficha; texto: string } {
  const d = rolar(20, rnd);
  const inicio = `[ROLAGEM] Salvaguarda contra a morte: d20 ${d}`;
  if (d === 20) return { ficha: { ...f, pv: 1, morte: undefined }, texto: `${inicio}: 20 NATURAL, recupera 1 PV e acorda` };
  const m = { sucessos: f.morte?.sucessos ?? 0, falhas: f.morte?.falhas ?? 0 };
  if (d === 1) m.falhas += 2;
  else if (d >= 10) m.sucessos++;
  else m.falhas++;
  const placar = `${d >= 10 ? 'SUCESSO' : d === 1 ? 'FALHA DUPLA (1 natural)' : 'FALHA'} (sucessos ${m.sucessos}/3, falhas ${Math.min(3, m.falhas)}/3)`;
  if (m.falhas >= 3) return { ficha: { ...f, morte: m, morto: true }, texto: `${inicio}: ${placar}. MORTE: o personagem morreu` };
  if (m.sucessos >= 3) {
    return { ficha: { ...f, morte: { sucessos: 0, falhas: 0, estavel: true } }, texto: `${inicio}: ${placar}. ESTÁVEL: inconsciente com 0 PV` };
  }
  return { ficha: { ...f, morte: m }, texto: `${inicio}: ${placar}` };
}

// Aumento no Valor de Atributo: 2 pontos (+2 num atributo ou +1 em dois), máximo 20. Null se a escolha não vale.
export function aplicarAumento(f: Ficha, escolhas: Atributo[]): Ficha | null {
  if (!f.aumentos || escolhas.length !== 2) return null;
  const atributos = { ...f.atributos };
  for (const a of escolhas) atributos[a]++;
  if (escolhas.some((a) => atributos[a] > 20)) return null;
  // shortcut: a CA vem pronta da história e não acompanha a DES; recalcular quando a ficha guardar a armadura.
  const pvMax = pvMaximo(f.classe, f.nivel, atributos.CON);
  return { ...f, atributos, aumentos: f.aumentos - 1, pvMax, pv: f.pv ? f.pv + pvMax - f.pvMax : 0 };
}

// Fichas salvas antes do XP e do inventário por peso: XP = mínimo do nível; equipamento (texto) vira itens.
// Fichas de antes dos aumentos de atributo recebem os do nível que já têm.
export type FichaAntiga = Omit<Ficha, 'xp' | 'itens'> & { xp?: number; itens?: Item[]; equipamento?: string[] };
export function migrarFicha(f: FichaAntiga): Ficha {
  const { equipamento, ...resto } = f;
  return {
    ...resto, xp: f.xp ?? xpMinimo(f.nivel), itens: f.itens ?? criarItens(equipamento ?? []),
    aumentos: f.aumentos ?? aumentosAte(f.classe, f.nivel),
  };
}

// PV com as regras de 0 PV da SRD 5.2.1: cair, dano massivo, dano em quem está caído e cura que acorda.
export function mudarPv(f: Ficha, delta: number, critico = false): Ficha {
  const n = { ...f, pv: Math.max(0, Math.min(f.pvMax, f.pv + delta)) };
  if (delta < 0 && f.pv === 0) {
    // Dano em quem está caído: 1 falha, 2 se for crítico (e deixa de estar estável).
    n.morte = { sucessos: f.morte?.sucessos ?? 0, falhas: (f.morte?.falhas ?? 0) + (critico ? 2 : 1) };
    if (n.morte.falhas >= 3) n.morto = true;
  } else if (delta < 0 && n.pv === 0) {
    n.morte = { sucessos: 0, falhas: 0 };
    if (-(f.pv + delta) >= f.pvMax) n.morto = true; // dano massivo: o que sobra ≥ PV máximo
  }
  if (n.pv > 0 && n.morte) n.morte = undefined; // cura tira da beira da morte
  return n;
}

// Rolagem que o Mestre pede para monstros, NPCs, armadilhas e efeitos. O app rola sozinho, sem o jogador tocar.
// Com "contra": d20 + bonus contra a CA ou a CD. Com "dados": rola se o d20 passar (ou sem d20); d20 com dados é ataque,
// então 20 natural acerta e dobra os dados, e 1 natural erra. "no_jogador" aplica o valor nos PV do personagem.
export type RolagemMestre = { motivo: string; bonus?: number; contra?: number; dados?: string; no_jogador?: 'dano' | 'cura' };

export function rolarDoMestre(f: Ficha, rolagens: RolagemMestre[] = [], rnd: Rnd = Math.random) {
  let ficha = f;
  const textos = rolagens.map((r) => {
    let texto = `[ROLAGEM DO MESTRE] ${r.motivo}`;
    let passou = true;
    let critico = false;
    if (r.contra != null) {
      const d = rolar(20, rnd);
      const total = d + (r.bonus ?? 0);
      const ataque = !!r.dados;
      critico = ataque && d === 20;
      passou = ataque && (d === 20 || d === 1) ? d === 20 : total >= r.contra;
      texto += `: d20 ${d} ${sinal(r.bonus ?? 0)} = ${total} contra ${r.contra}: ${passou ? 'SUCESSO' : 'FALHA'}`;
      if (critico) texto += ' (ACERTO CRÍTICO)';
      if (ataque && d === 1) texto += ' (ERRO AUTOMÁTICO)';
    }
    if (!passou || !r.dados) return texto;
    const expr = critico ? dobrarDados(r.dados) : r.dados;
    const res = rolarExpressao(expr, rnd);
    if (!res) return `${texto} · dados "${r.dados}" inválidos, sem efeito`;
    texto += ` · ${expr}: [${res.rolagens.join(', ')}]${res.bonus ? ` ${sinal(res.bonus)}` : ''} = ${res.total}`;
    if (!r.no_jogador) return texto;
    const antes = ficha.pv;
    ficha = mudarPv(ficha, r.no_jogador === 'dano' ? -res.total : res.total, critico);
    return `${texto} de ${r.no_jogador} em ${f.nome} (PV ${antes} → ${ficha.pv})`;
  });
  return { ficha, textos };
}

// Aplica na ficha o que o Mestre decidiu (PV, itens, XP ou marco de nível). Com 0 PV valem as regras de morte da SRD.
export function aplicarResposta(
  f: Ficha,
  r: Pick<RespostaMestre, 'pv_delta' | 'itens_ganhos' | 'itens_perdidos' | 'marco' | 'xp_ganho'>,
  progressao: Progressao = 'xp',
): Ficha {
  let n = mudarPv(f, r.pv_delta ?? 0);
  for (const g of r.itens_ganhos ?? []) n.itens = ganharItem(n.itens, g);
  for (const p of r.itens_perdidos ?? []) n.itens = perderItem(n.itens, p);

  const subirPara = (nivel: number) => {
    const pvMax = pvMaximo(n.classe, nivel, n.atributos.CON);
    const aumentos = (n.aumentos ?? 0) + aumentosAte(n.classe, nivel) - aumentosAte(n.classe, n.nivel);
    n = { ...n, nivel, pv: n.pv + pvMax - n.pvMax, pvMax, aumentos };
  };
  if (progressao === 'xp') {
    if (r.xp_ganho && r.xp_ganho > 0) n.xp += Math.round(r.xp_ganho);
    let alvo = n.nivel;
    while (alvo < 20 && n.xp >= xpMinimo(alvo + 1)) alvo++;
    if (alvo > n.nivel) subirPara(alvo);
  } else if (r.marco && n.nivel < 20) {
    subirPara(n.nivel + 1);
    n.xp = Math.max(n.xp, xpMinimo(n.nivel));
  }
  if (n.pv > 0 && n.morte) n.morte = undefined; // cura ou novo nível tira da beira da morte
  return n;
}
