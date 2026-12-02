// Modelos do Gemini que aparecem na Config. Puro: sem React Native, testável no check.
// Custo de cada um: README, "Custos e privacidade".

// O Google tira o 3.1 Flash-Lite do ar a partir de 07/05/2027 (aistudio.google.com/docs/deprecations).
const FIM_31 = new Date(2027, 4, 7).getTime();

type Opcao = { id: string; nome: string; dica: string; ate?: number };

// Em ordem de preço; o primeiro ainda no ar é o padrão.
const OPCOES: Opcao[] = [
  { id: 'gemini-3.1-flash-lite', nome: 'Gemini 3.1 Flash-Lite', dica: 'Mais barato. Sai do ar em 07/05/2027.', ate: FIM_31 },
  { id: 'gemini-3.5-flash-lite', nome: 'Gemini 3.5 Flash-Lite', dica: 'Barato.' },
  { id: 'gemini-3.8-flash', nome: 'Gemini 3.8 Flash', dica: 'Narra melhor, mas custa bem mais.' },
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
