import type { RespostaMestre } from './mestre';
import { type Atributo, CLASSES, type Classe, type Ficha, PERICIAS, proficiencia } from './regras';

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
  const m = expr.replace(/\s/g, '').match(/^(\d*)d(\d+)([+-]\d+)?$/i);
  if (!m) return null;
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
  motivo: string;
};

// Resolve a rolagem com a ficha e devolve o texto "[ROLAGEM] ..." enviado ao Mestre.
export function resolverRolagem(f: Ficha, r: Rolagem, rnd: Rnd = Math.random) {
  if (r.tipo === 'dano') {
    const res = rolarExpressao(r.dados ?? '', rnd) ?? rolarExpressao('1d6', rnd)!;
    return `[ROLAGEM] Dano (${r.dados || '1d6'}): [${res.rolagens.join(', ')}]${res.bonus ? ` ${sinal(res.bonus)}` : ''} = ${res.total}`;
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
  if (r.cd) texto += ` contra ${r.tipo === 'ataque' ? 'CA' : 'CD'} ${r.cd}: ${(natural ? dado === 20 : total >= r.cd) ? 'SUCESSO' : 'FALHA'}`;
  if (r.tipo === 'ataque' && dado === 20) texto += ' (ACERTO CRÍTICO)';
  if (r.tipo === 'ataque' && dado === 1) texto += ' (ERRO AUTOMÁTICO)';
  return texto;
}

// Aplica na ficha o que o Mestre decidiu (PV, itens, marco de nível).
export function aplicarResposta(f: Ficha, r: Pick<RespostaMestre, 'pv_delta' | 'itens_ganhos' | 'itens_perdidos' | 'marco'>): Ficha {
  let n = { ...f };
  if (r.pv_delta) n.pv = Math.max(0, Math.min(n.pvMax, n.pv + r.pv_delta));
  if (r.itens_ganhos?.length) n.equipamento = [...n.equipamento, ...r.itens_ganhos];
  if (r.itens_perdidos?.length) n.equipamento = n.equipamento.filter((i) => !r.itens_perdidos!.includes(i));
  if (r.marco && n.nivel < 20) {
    const pvMax = pvMaximo(n.classe, n.nivel + 1, n.atributos.CON);
    n = { ...n, nivel: n.nivel + 1, pv: n.pv + pvMax - n.pvMax, pvMax };
  }
  return n;
}
