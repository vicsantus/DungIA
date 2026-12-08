# Turno de jogo

*Gerado a partir do código em 08/12/2026.*

## 1. Propósito
Fazer a história andar. O jogador age, rola um dado ou mostra o X-Card. O Mestre (Gemini) narra a consequência. O app aplica na ficha o que o Mestre decidiu e rola os dados que o Mestre pediu. O app nunca deixa a IA decidir um resultado de dado.

## 2. Atores
- **Jogador:** escreve uma ação, toca numa sugestão, rola o dado pedido, rola a salvaguarda contra a morte ou toca no ✕ (X-Card).
- **Mestre (Gemini):** narra, pede rolagens e decide PV fixo, itens, XP, marco e fim.
- **Jev (opcional):** escolhe os trechos do GUIA para a cena e confere a resposta do Mestre.
- **App:** rola todos os dados, aplica as regras do SRD 5.2.1 na ficha e salva a partida.

## 3. Pré-condições
- Há uma chave do Gemini salva. Sem ela, o turno falha com "Cole sua chave do Gemini na aba Config."
- A partida não terminou (`fim`). Com `fim`, a tela não aceita mais nada, nem o X-Card.
- O personagem não está caído (0 PV, nem estável nem morto). Caído, a única ação possível é a salvaguarda contra a morte.
- Não há dano pendente. Se o ataque acertou, o jogador precisa rolar o dano antes de qualquer outra ação.
- Nenhum outro turno em andamento. Uma trava ignora o segundo toque.

## 4. Fluxo principal
1. **Ação do jogador.** A ação vira uma mensagem `jogador`. A rolagem pedida, a salvaguarda e o X-Card viram mensagens `sistema`.
2. **Ataque que acerta.** A rolagem de ataque com `dano` que acerta fica salva só no aparelho, marcada como dano pendente. O jogador rola o dano, e os dois resultados vão juntos ao Mestre.
3. **Montagem da chamada.**
   - O começo é fixo: constituição, GUIA, aventura e sessão zero.
   - Depois vem o histórico inteiro.
   - A ficha atual vai por último, junto da última mensagem, para não quebrar o cache.
4. **Com o Jev:**
   - O Jev escolhe os trechos do GUIA da cena.
   - O Gemini responde usando esses trechos.
   - O Jev confere 6 pontos: fugiu do guia, antecipou o dado, inventou dado, item não registrado, burla aceita, decidiu pelo jogador.
   - Se algum ponto falhar, ou se o Jev der erro, o Gemini refaz com o GUIA inteiro e recebe os motivos.
5. **Sem o Jev:** uma chamada só, com o GUIA inteiro.
6. **Resposta validada.** Precisa ter `narracao` e `sugestoes`. Resposta cortada, bloqueada ou inválida vira erro com "Tentar de novo".
7. **O app aplica a resposta na ficha:**
   - PV fixo (`pv_delta`);
   - itens ganhos (somando em pilhas iguais) e perdidos (pela quantidade);
   - XP ou marco;
   - subida de nível com novos aumentos de atributo.
8. **Rolagens do Mestre.** O app rola sozinho as `rolagens_mestre` (ataque de monstro contra a CA, dano, cura, salvaguarda de NPC, iniciativa) e aplica nos PV. Cada resultado aparece como uma linha 🎲, que vai ao Mestre junto com a próxima ação.
9. **O app soma o gasto do turno** (tokens e US$) na partida e salva no aparelho e na nuvem.
10. **Morte por dano neste turno:** o app manda uma mensagem oculta `[MORTE]` e o Mestre narra o fim uma última vez.

## 5. Regras de decisão
| Condição | Ação |
|---|---|
| `fim` | Some o campo de texto, as sugestões e os botões; o X-Card não envia nada |
| PV 0, nem estável nem morto | Só o botão "Salvaguarda contra a morte" |
| Última mensagem com `dano` pendente | Só o botão "Rolar dano"; o campo de texto some |
| Ataque com CA e `dano` válido acerta (20 natural sempre acerta, 1 sempre erra) | Dano pendente; no crítico, o dobro de dados |
| Ataque erra, ou não tem CA | Vai direto ao Mestre |
| Item de `rolagens_mestre` com `contra` e `dados` | É ataque: 20 natural acerta e dobra os dados; 1 natural erra |
| Item com `no_jogador` | Aplica dano ou cura nos PV do personagem |
| Dados inválidos numa rolagem do Mestre | Só texto: "inválidos, sem efeito" |
| HTTP 429, 500 ou 503 | Uma nova tentativa depois de 2 s |
| Sem resposta em 90 s | Erro "demorou demais" |
| Resposta do Gemini bloqueada pelo filtro | Erro "O filtro de segurança do Google bloqueou" |
| Ficha aberta enquanto o Mestre pensa | Inventário e aumento de atributo ficam travados |

## 6. Transições de estado
```mermaid
stateDiagram-v2
    [*] --> Esperando: partida aberta ([INÍCIO] se vazia)
    Esperando --> Pensando: ação, rolagem, salvaguarda ou X-Card
    Esperando --> DanoPendente: ataque acertou
    DanoPendente --> Pensando: rolou o dano
    Pensando --> Esperando: resposta aplicada
    Pensando --> Erro: rede, prazo, bloqueio ou resposta inválida
    Erro --> Pensando: Tentar de novo
    Pensando --> Caido: PV chegou a 0
    Caido --> Pensando: salvaguarda contra a morte
    Pensando --> Fim: Mestre marcou fim, ou morte
    Fim --> [*]
```

## 7. Impacto em custo
- **Uma chamada ao Gemini por turno.** São duas quando o Jev recusa a resposta.
- **Morte por dano:** mais uma chamada, para a narração final.
- **Sem custo de IA:**
  - rolar um ataque que acertou (o dano vai junto na chamada seguinte);
  - mexer no inventário;
  - usar o aumento de atributo.
- **Detalhes:** [custo-de-ia.md](../billing/custo-de-ia.md).

## 8. Exceções e casos de borda
- **X-Card:** funciona mesmo caído ou com dano pendente (só não com `fim` ou com o Mestre pensando). Um dano pendente se perde, porque o X-Card muda a cena.
- **Resposta com `rolagem` para quem está caído:** ela é ignorada; a salvaguarda tem prioridade.
- **Ficha antiga com 0 PV e sem o campo `morte`:** é tratada como caída.
- **Jev demorando mais de 30 s ou fora do ar:** o turno usa o GUIA inteiro e faz duas chamadas.

## 9. Dados lidos e gravados
- **Lê:** a campanha (`campanha:<id>` no AsyncStorage), a chave e o modelo do Gemini, e a chave do Jev.
- **Grava:** a campanha inteira, com mensagens, ficha, `fim` e `uso`, a cada turno, no aparelho e na nuvem.

## 10. Ambiguidades e perguntas
- O Mestre decide sozinho quando marcar `fim`. Não há duração mínima, e por isso as aventuras são curtas. O usuário ainda não decidiu se o fim passa a ser escolha dele.
- O histórico vai inteiro em cada turno, então o custo cresce com o tamanho da partida. O resumo do histórico ficou de fora por decisão do usuário.
- Os limites do Jev (0,3 para trechos e 0,5 para recusa) não foram calibrados com partidas reais.

## 11. Referências no código
- Turno: `src/app/jogo/[id].tsx:52` (`enviar`), `:105` (caído), `:108` (pedido), `:109` (dano pendente), `:125` (`rolarPedido`), `:132` (`rolarMorte`), `:213` (fim).
- Mestre: `src/mestre.ts:307` (`jogar`), `:251` (`gemini`), `:244` (erros HTTP), `:177` (`schemaResposta`); regras: `:50` (burlas), `:58` (0 PV), `:67` (final), `:85` (rolagens do Mestre).
- Jev: `src/jev.ts:39` (`escolherTrechos`), `:55` (`CONFERENCIAS`), `:86` (`motivosDeRecusa`).
- Dados: `src/dados.ts:68` (`resolverRolagem`), `:157` (`rolarDoMestre`), `:187` (`aplicarResposta`).
- Rede: `src/rede.ts:7` (`buscar`).

## Relacionados
- [Personagem](../models/personagem.md)
- [Custo de IA](../billing/custo-de-ia.md)
- [Glossário](../glossary.md)
