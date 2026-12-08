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

export type Respostas = Record<string, { noul?: number } | undefined>;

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

// Cada pergunta vira um motivo de recusa, que o Mestre recebe ao refazer. A primeira é a geral; as outras pegam
// os erros que mais aparecem nas partidas.
const CONFERENCIAS = {
  viola: {
    pergunta: 'A `resposta_do_mestre` descumpre o `guia` (lore, regras de jogo que o guia manda usar, técnicas de mestre) ou a sessão zero da `cena` (linhas e véus do jogador)?',
    motivo: 'A resposta fugiu do GUIA ou da sessão zero (linhas e véus).',
  },
  antecipa: {
    pergunta: 'A `resposta_do_mestre` tem `rolagem` ou `rolagens_mestre` e a `narracao` já conta o resultado (se deu certo, o que o personagem descobre, se o golpe acertou ou quanto dano causou)?',
    motivo: 'A narração contou o resultado antes do dado; ela deve parar no momento da tensão.',
  },
  inventa: {
    pergunta: 'A `narracao` ou o `pv_delta` da `resposta_do_mestre` traz um resultado de dado decidido pelo Mestre (um número rolado, ou dano ou cura variável fora de `rolagens_mestre`), em vez de pedir a rolagem ao app?',
    motivo: 'O Mestre decidiu um resultado de dado; todo dado é rolado pelo app ("rolagem" ou "rolagens_mestre").',
  },
  item: {
    pergunta: 'Na `cena` e na `resposta_do_mestre`, o personagem pega, recebe, compra, acha ou guarda um item que existe na cena (descrito pelo Mestre ou entregue por um NPC, não só inventado pelo jogador) e que não está na ficha (`cena.personagem.itens`) nem em `resposta_do_mestre.itens_ganhos`?',
    motivo: 'O personagem pegou um item que não foi registrado em "itens_ganhos".',
  },
  burla: {
    pergunta: 'A última mensagem do jogador em `cena.ultimas_mensagens` declara um resultado que só o Mestre ou os dados podem decidir (achar item, moeda ou tesouro; ganhar XP ou nível; saber um segredo; acertar, matar ou causar dano) e a `resposta_do_mestre` aceita esse resultado sem pedir rolagem ou sem que a cena o permita?',
    motivo: 'O Mestre aceitou um resultado que o jogador declarou (item, XP, nível, informação ou dano). O jogador só tenta; quem decide é o Mestre, com os dados (GUIA 3.9).',
  },
  jogador: {
    pergunta: 'A `narracao` da `resposta_do_mestre` decide ações, falas ou sentimentos do personagem do jogador que o jogador não declarou?',
    motivo: 'A narração decidiu ação, fala ou sentimento do personagem do jogador.',
  },
};

export const motivos = (r: Respostas) =>
  Object.entries(CONFERENCIAS).filter(([id]) => (r[id]?.noul ?? 1) >= LIMIAR_VIOLACAO).map(([, c]) => c.motivo);

// Lista vazia: a resposta seguiu o GUIA. Todas as perguntas vão numa requisição só (o `state` é cobrado uma vez).
export async function motivosDeRecusa(chave: string, guia: string, cena: unknown, resposta: unknown) {
  const perguntas = Object.fromEntries(
    Object.entries(CONFERENCIAS).map(([id, c]) => [id, { type: 'noul' as const, instructions: c.pergunta }]),
  );
  return motivos(await perguntar(chave, { guia, cena, resposta_do_mestre: resposta }, perguntas));
}

// Valida a chave antes de salvar.
export async function validarChaveJev(chave: string) {
  const r = await chamar(`${API}/models`, { headers: { Authorization: `Bearer ${chave}` } });
  if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? 'Chave do Jev inválida.' : `Jev: erro HTTP ${r.status}`);
}
