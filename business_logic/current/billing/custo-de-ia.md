# Custo de IA

*Gerado a partir do código em 08/12/2026.*

## 1. Propósito
Mostrar quanto cada partida gasta com o Gemini e deixar claro o que gera custo. O app não cobra nada: a pessoa paga o Google (chave do Gemini) e, se usar, o TypeSafe (chave do Jev).

## 2. Atores
- **Jogador:** escolhe o modelo e consulta o custo na Ficha.
- **Gemini:** informa os tokens de cada chamada (`usageMetadata`).
- **App:** estima o custo em US$ e soma na partida.

## 3. Pré-condições
O cálculo usa os preços do plano pago, padrão. No plano grátis o Google não cobra, mas pode usar as conversas para treinar.

## 4. Fluxo principal
1. **O que vai em cada chamada:**
   - constituição do Mestre + GUIA inteiro (~14 mil tokens) + aventura + sessão zero;
   - o histórico inteiro;
   - a ficha atual, por último.
2. **Resposta:** o Gemini devolve os tokens de entrada (com a parte que veio do cache), de saída e de raciocínio.
3. **Custo da chamada:** (entrada − cache) × preço de entrada + cache × preço do cache + (saída + raciocínio) × preço de saída.
4. **Soma:** as chamadas do turno (1, ou 2 com a recusa do Jev) somam no `uso` da partida.
5. **Ficha:** mostra o total em US$, as chamadas, os tokens e a % de entrada que veio do cache.

## 5. Regras de decisão
| Modelo (US$ por 1M tokens) | Entrada | Cache | Saída |
|---|---|---|---|
| gemini-3.1-flash-lite (sai do ar em 07/05/2027) | 0,25 | 0,025 | 1,50 |
| gemini-3.5-flash-lite | 0,30 | 0,03 | 2,50 |
| gemini-3.8-flash até 31/12/2026 | 0,75 | 0,075 | 3,75 |
| gemini-3.8-flash a partir de 01/01/2027 | 1,50 | 0,15 | 7,50 |
| Modelo digitado à mão | Só conta tokens (`semPreco`) | | |

O preço é o do dia da chamada: uma mudança futura de preço não reescreve o custo já somado.

## 6. Transições de estado
O custo não tem estados: ele só acumula, de 0 até o fim da partida.

## 7. Impacto em custo
**O que gera custo:**
- cada turno: 1 chamada;
- o Jev recusar a resposta: +1 chamada, com o GUIA inteiro;
- morte por dano: +1 chamada, para a narração final;
- criar uma história: 1 chamada, com o GUIA inteiro, que não entra na conta de nenhuma partida;
- com a chave do Jev: créditos do TypeSafe, cerca de US$ 0,0014 por turno, segundo o manual. Não entra na conta.

**Por que o turno fica mais caro com o tempo:**
- o histórico cresce, então cada turno manda mais tokens que o anterior;
- o cache automático do Google cobra a parte repetida a 10% do preço, mas só se o começo da chamada for igual ao da anterior;
- por isso a ficha, que muda todo turno, fica no fim da chamada;
- com o Jev, os trechos do guia mudam a cada turno, e o cache só pega a constituição.

## 8. Exceções e casos de borda
- Partidas de antes da medição mostram "Ainda sem medição" e só passam a contar dali para frente.
- Há relatos no fórum do Google de que o cache automático falha no 3.1 Flash-Lite. A % de cache na Ficha mostra se está funcionando de verdade.
- Chamadas que falham sem resposta não somam nada.

## 9. Dados lidos e gravados
O campo `uso` da campanha: `chamadas`, `entrada`, `cache`, `saida`, `usd` e, para modelo sem preço, `semPreco`.

## 10. Ambiguidades e perguntas
- Os preços estão fixos no código, conferidos em dezembro de 2026. Quando o Google mudar, é preciso atualizar `src/modelos.ts`.
- O resumo do histórico, que limitaria o custo por turno, ficou de fora por decisão do usuário.
- Falta uma conversão para reais; a Ficha mostra só US$.

## 11. Referências no código
- Preços e cálculo: `src/modelos.ts:40` (`precoModelo`), `:46` (`custoChamada`), `:55` (`somarUso`).
- Chamada e soma: `src/mestre.ts:251` (`gemini`), `:307` (`jogar`); `src/app/jogo/[id].tsx:52` (`enviar`), `:356` (tela `Custo`).

## Relacionados
- [Turno de jogo](../workflows/turno-de-jogo.md)
