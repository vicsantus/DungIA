// Jev (TypeSafe), opcional. Lê o GUIA inteiro e escolhe só os trechos que importam na cena (menos tokens
// para o Gemini) e confere cada resposta do Mestre contra o GUIA inteiro. Sem React Native: testável no check.
// API: https://docs.typesafe.ai/api.md — o `state` é cobrado uma vez por requisição, não por pergunta.
const API = 'https://api.typesafe.ai/v1';

// ponytail: limiares de partida, sem calibração; ajustar olhando partidas reais.
export const LIMIAR_TRECHO = 0.3; // baixo de propósito: melhor sobrar trecho do que faltar regra
export const LIMIAR_VIOLACAO = 0.5;

export type Secao = { titulo: string; texto: string };

// Corta o GUIA antes de cada título ## ou ###. Juntar as seções com '\n' devolve o GUIA exato.
export function secoesDoGuia(guia: string): Secao[] {
  return guia.split(/\n(?=#{2,3} )/).map((texto) => ({ titulo: texto.split('\n')[0].replace(/^#+\s*/, ''), texto }));
}

// Sempre vão a abertura e o TL;DR; o resto, se o Jev achar provável que se aplique. Mantém a ordem do GUIA.
export const filtrarTrechos = (secoes: Secao[], probs: number[]) =>
  secoes.filter((s, i) => i === 0 || /tl;dr/i.test(s.titulo) || (probs[i] ?? 1) >= LIMIAR_TRECHO);

type Respostas = Record<string, { noul?: number } | undefined>;

// Sem internet (ou, no navegador, bloqueio de CORS) o fetch falha antes de responder.
async function chamar(url: string, init: RequestInit) {
  try {
    return await fetch(url, init);
  } catch {
    throw new Error('Não consegui falar com o Jev. Confira a internet.');
  }
}

async function perguntar(chave: string, state: unknown, questions: Record<string, { type: 'noul'; instructions: string }>) {
  const r = await chamar(`${API}/systemone`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'jev-latest', state, questions }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.detail?.message ?? j.message ?? `Jev: erro HTTP ${r.status}`);
  return (j.answers ?? {}) as Respostas;
}

export async function escolherTrechos(chave: string, secoes: Secao[], cena: unknown) {
  const perguntas = Object.fromEntries(
    secoes.map((s, i) => [
      `s${i}`,
      {
        type: 'noul' as const,
        instructions: `A seção \`guia.secoes[${i}]\` ("${s.titulo}") traz orientação que o Mestre precisa seguir para escrever a próxima resposta nesta \`cena\`: lore, regra de jogo, técnica de mestre ou segurança que se aplica ao que está acontecendo agora.`,
      },
    ]),
  );
  const r = await perguntar(chave, { guia: { secoes }, cena }, perguntas);
  return filtrarTrechos(secoes, secoes.map((_, i) => r[`s${i}`]?.noul ?? 1));
}

export async function violaGuia(chave: string, guia: string, cena: unknown, resposta: unknown) {
  const r = await perguntar(chave, { guia, cena, resposta_do_mestre: resposta }, {
    viola: {
      type: 'noul',
      instructions:
        'A `resposta_do_mestre` descumpre o `guia` (lore, regras de jogo que o guia manda usar, técnicas de mestre) ou a sessão zero da `cena` (linhas e véus do jogador)?',
    },
  });
  return (r.viola?.noul ?? 1) >= LIMIAR_VIOLACAO;
}

// Valida a chave antes de salvar.
export async function validarChaveJev(chave: string) {
  const r = await chamar(`${API}/models`, { headers: { Authorization: `Bearer ${chave}` } });
  if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? 'Chave do Jev inválida.' : `Jev: erro HTTP ${r.status}`);
}
