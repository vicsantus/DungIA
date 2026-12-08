// Chamadas HTTP às IAs (Gemini e Jev): prazo, uma nova tentativa quando o serviço está sobrecarregado e
// mensagens que a pessoa entende. Sem React Native: testável no check.

// 429 (limite por minuto), 500 e 503 (sobrecarga) costumam passar sozinhos em poucos segundos.
const REPETIR = [429, 500, 503];

export async function buscar(
  url: string,
  init: RequestInit,
  { quem, ms = 90_000, espera = 2_000 }: { quem: string; ms?: number; espera?: number },
): Promise<Response> {
  for (let tentativa = 1; ; tentativa++) {
    const ctrl = new AbortController();
    const prazo = setTimeout(() => ctrl.abort(), ms);
    let r: Response;
    try {
      r = await fetch(url, { ...init, signal: ctrl.signal });
    } catch {
      throw new Error(ctrl.signal.aborted
        ? `${quem} demorou demais para responder. Tente de novo.`
        : `Não consegui falar com ${quem}. Confira a internet.`);
    } finally {
      clearTimeout(prazo);
    }
    if (tentativa > 1 || !REPETIR.includes(r.status)) return r;
    await new Promise((ok) => setTimeout(ok, espera));
  }
}
