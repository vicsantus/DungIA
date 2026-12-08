// Modelos do Gemini que aparecem na Config. Puro: sem React Native, testável no check.
// Custo de cada um: README, "Custos e privacidade".

// O Google tira o 3.1 Flash-Lite do ar a partir de 07/05/2027 (aistudio.google.com/docs/deprecations).
const FIM_31 = new Date(2027, 4, 7).getTime();
const JAN_2027 = new Date(2027, 0, 1).getTime();

// US$ por 1 milhão de tokens: entrada, entrada vinda do cache e saída (com o raciocínio).
// Plano pago, padrão (aistudio.google.com/docs/pricing, dezembro de 2026). Conferir lá quando o Google mudar.
type Preco = [entrada: number, cache: number, saida: number];
type Opcao = { id: string; nome: string; dica: string; ate?: number; preco: Preco; precoDesde?: [quando: number, Preco] };

// Em ordem de preço; o primeiro ainda no ar é o padrão.
const OPCOES: Opcao[] = [
  { id: 'gemini-3.1-flash-lite', nome: 'Gemini 3.1 Flash-Lite', dica: 'Mais barato. Sai do ar em 07/05/2027.', ate: FIM_31, preco: [0.25, 0.025, 1.5] },
  { id: 'gemini-3.5-flash-lite', nome: 'Gemini 3.5 Flash-Lite', dica: 'Barato.', preco: [0.3, 0.03, 2.5] },
  {
    id: 'gemini-3.8-flash', nome: 'Gemini 3.8 Flash', dica: 'Narra melhor, mas custa bem mais.',
    preco: [0.75, 0.075, 3.75], precoDesde: [JAN_2027, [1.5, 0.15, 7.5]],
  },
];

export const opcoesModelo = (agora = Date.now()) => OPCOES.filter((o) => !o.ate || agora < o.ate);
export const modeloPadrao = (agora = Date.now()) => opcoesModelo(agora)[0].id;

// Vale o que a pessoa escolheu (ou digitou); se o escolhido saiu do ar pela data, volta ao padrão.
export const modeloValido = (salvo: string | null | undefined, agora = Date.now()) =>
  !salvo || OPCOES.some((o) => o.id === salvo && o.ate && agora >= o.ate) ? modeloPadrao(agora) : salvo;

export function dicaModelo(id: string, agora = Date.now()) {
  const o = OPCOES.find((x) => x.id === id);
  if (!o) return 'Modelo digitado por você.';
  return id === modeloPadrao(agora) ? `Padrão. ${o.dica}` : o.dica;
}

// Gasto com o Gemini: tokens e custo estimado em US$. Modelo digitado à mão não tem preço conhecido.
export type Uso = { chamadas: number; entrada: number; cache: number; saida: number; usd: number; semPreco?: boolean };
export type MetaUso = { promptTokenCount?: number; cachedContentTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };

export function precoModelo(id: string, agora = Date.now()): Preco | undefined {
  const o = OPCOES.find((x) => x.id === id);
  return o && (o.precoDesde && agora >= o.precoDesde[0] ? o.precoDesde[1] : o.preco);
}

// O total de entrada já inclui o que veio do cache, que é cobrado mais barato.
export function custoChamada(modelo: string, m: MetaUso = {}, agora = Date.now()): Uso {
  const entrada = m.promptTokenCount ?? 0;
  const cache = m.cachedContentTokenCount ?? 0;
  const saida = (m.candidatesTokenCount ?? 0) + (m.thoughtsTokenCount ?? 0);
  const p = precoModelo(modelo, agora);
  const usd = p ? ((entrada - cache) * p[0] + cache * p[1] + saida * p[2]) / 1e6 : 0;
  return { chamadas: 1, entrada, cache, saida, usd, ...(p ? {} : { semPreco: true }) };
}

export const somarUso = (a: Uso | undefined, b: Uso): Uso => ({
  chamadas: (a?.chamadas ?? 0) + b.chamadas,
  entrada: (a?.entrada ?? 0) + b.entrada,
  cache: (a?.cache ?? 0) + b.cache,
  saida: (a?.saida ?? 0) + b.saida,
  usd: (a?.usd ?? 0) + b.usd,
  ...(a?.semPreco || b.semPreco ? { semPreco: true } : {}),
});
