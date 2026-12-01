// Modelos do Gemini mostrados como opções na Config. Puro: sem React Native, testável no check.

export const MODELO_PADRAO = 'gemini-3.8-flash';

export type Modelo = { id: string; nome: string };

type RespostaModelos = { models?: { name: string; displayName?: string; supportedGenerationMethods?: string[] }[] };

// ponytail: filtro por nome; se o Google lançar outro tipo de modelo não-texto, adicionar à regex.
const NAO_TEXTO = /embedding|tts|image|live|audio|robotics|computer/;

export function filtrarModelos(j: RespostaModelos): Modelo[] {
  return (j.models ?? [])
    .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
    .map((m) => {
      const id = m.name.replace(/^models\//, '');
      return { id, nome: m.displayName || id };
    })
    .filter((m) => m.id.startsWith('gemini') && !NAO_TEXTO.test(m.id))
    .sort((a, b) => b.id.localeCompare(a.id, undefined, { numeric: true }));
}

export function escolherModelo(ids: string[], atual?: string | null) {
  if (atual && ids.includes(atual)) return atual;
  if (ids.includes(MODELO_PADRAO)) return MODELO_PADRAO;
  return ids.find((i) => i.includes('flash') && !/lite|preview/.test(i)) ?? ids[0];
}

export const dicaModelo = (id: string) =>
  id.includes('lite') ? 'Mais barato'
  : id.includes('flash') ? 'Rápido (recomendado)'
  : id.includes('pro') ? 'Mais inteligente, mais lento e caro'
  : '';
