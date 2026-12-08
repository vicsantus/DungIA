# Personagem (ficha)

*Gerado a partir do código em 08/12/2026.*

## 1. Propósito
Guardar o estado do herói do jogador e aplicar nele as regras do SRD 5.2.1 (D&D 2024): PV e morte, XP e nível, aumentos de atributo, inventário por peso.

## 2. Atores
- **Jogador:** cria a ficha, usa os aumentos de atributo e organiza o inventário.
- **Mestre (Gemini):** muda PV fixo, itens, XP e marco pela resposta do turno.
- **App:** rola os dados, aplica as regras e migra fichas antigas.

## 3. Pré-condições
- A ficha nasce de uma história (pronta ou criada pela IA).
- A história criada pela IA passa antes por `normalizarHistoria`:
  - nível de 1 a 20;
  - dois bônus de antecedente diferentes;
  - perícias só da lista;
  - CA de 8 a 25.

## 4. Fluxo principal
1. **Criação:**
   - Atributos: arranjo padrão (15, 14, 13, 12, 10, 8) ou 4d6, descartando o menor, mais os bônus do antecedente (+2 e +1, teto 20).
   - PV máximo: o dado de vida cheio no 1º nível, mais a média (arredondada para cima) nos seguintes, mais o modificador de CON por nível.
   - XP: o mínimo do nível.
   - Aumentos: os dos níveis que o personagem já passou.
   - Itens: armas, armaduras, vestes e recipientes ficam no corpo; o resto vai para a mochila, se couber.
2. **Durante o jogo:** a resposta do Mestre e as rolagens do Mestre mudam PV, itens e XP (ver [turno](../workflows/turno-de-jogo.md)).
3. **Subida de nível:**
   - No modo XP, pela tabela do SRD, podendo subir vários níveis de uma vez.
   - No modo marcos, um nível por marco.
   - O PV sobe junto, e os aumentos dos níveis novos somam.
4. **Aumento de atributo:** são 2 pontos, +2 num atributo ou +1 em dois, teto 20. Se a CON mudar, o PV máximo é recalculado.
5. **Inventário:** equipar, guardar em recipiente (se couber) ou largar. Largar gera um aviso que vai ao Mestre na próxima ação.

## 5. Regras de decisão
| Condição | Resultado |
|---|---|
| Dano leva o PV de mais de 0 a 0 | Caído: `morte = {0 sucessos, 0 falhas}` |
| O que sobra do dano depois de zerar ≥ PV máximo | Morto (dano massivo) |
| Dano com 0 PV | +1 falha (+2 no crítico); deixa de estar estável |
| Salvaguarda contra a morte: d20 ≥ 10 | +1 sucesso |
| Salvaguarda: 2 a 9 | +1 falha |
| Salvaguarda: 1 natural | +2 falhas |
| Salvaguarda: 20 natural | Acorda com 1 PV |
| 3 sucessos | Estável, inconsciente com 0 PV |
| 3 falhas | Morto, e a partida termina |
| Qualquer cura, ou subir de nível, com PV > 0 | Apaga a beira da morte |
| Níveis com aumento de atributo | 4, 8, 12, 16; Guerreiro também 6 e 14; Ladino também 10 |
| Item ganho com o mesmo nome de um que já existe (não recipiente) | Soma na pilha |
| Item perdido "N coisa" | Tira N; se ficar 0 ou menos, a pilha some, e o conteúdo de um recipiente cai no corpo |
| Moeda | 0,01 kg cada (50 = 0,5 kg) |
| Item que não casa com a tabela de pesos | 0,5 kg |
| Carga máxima | FOR × 7,5 kg |

## 6. Transições de estado
```mermaid
stateDiagram-v2
    [*] --> DePe: PV > 0
    DePe --> Caido: dano até 0 PV
    DePe --> Morto: dano massivo
    Caido --> Caido: salvaguarda (sucesso ou falha)
    Caido --> DePe: 20 natural, ou cura
    Caido --> Estavel: 3 sucessos
    Caido --> Morto: 3 falhas
    Estavel --> Caido: levou dano
    Estavel --> DePe: cura, ou 1d4 horas (Mestre dá 1 PV)
    Morto --> [*]
```

## 7. Impacto em custo
Mexer na ficha é local e não chama nenhuma IA.

## 8. Exceções e casos de borda
- **Ficha antiga** (sem XP, sem inventário por peso ou sem aumentos): `migrarFicha` completa ao ler.
- **CA:** vem pronta da história e não muda com DES nem com armadura. É um `shortcut:` anotado no código.
- **Talentos:** só existe o aumento de atributo. A Dádiva Épica do nível 19 e os outros talentos ficam de fora.
- **Ficha aberta enquanto o Mestre responde:** as ações ficam travadas, para a resposta não apagar a edição.

## 9. Dados lidos e gravados
A ficha fica dentro da campanha (`campanha:<id>`). Os campos principais são:
- `pv` e `pvMax`;
- `morte` (sucessos, falhas, estavel) e `morto`;
- `xp`, `nivel` e `aumentos`;
- `atributos` e `itens` (`local` = `corpo` ou o id do recipiente).

## 10. Ambiguidades e perguntas
- A regra de que um atacante ao alcance acerta crítico automático em quem está inconsciente não está implementada. Depende de o Mestre mandar o ataque.
- O tamanho de uma pilha (empilhar só pelo nome) pode juntar itens diferentes que tenham o mesmo nome.

## 11. Referências no código
- Morte e PV: `src/dados.ts:138` (`mudarPv`), `:99` (`salvarDaMorte`).
- Nível e XP: `src/dados.ts:187` (`aplicarResposta`), `src/regras.ts:69` (`xpMinimo`), `:75` (`aumentosAte`).
- Aumento: `src/dados.ts:116` (`aplicarAumento`); migração: `:129`; PV máximo: `:46`.
- Inventário: `src/itens.ts:103` (`catalogar`), `:122` (`cabe`), `:132` (`largar`), `:139` (`criarItens`), `:160` (`ganharItem`), `:168` (`perderItem`), `:118` (carga).
- História da IA: `src/historias/index.ts:86` (`normalizarHistoria`).
- Criação: `src/app/historia/[id].tsx` (`comecar`).

## Relacionados
- [Turno de jogo](../workflows/turno-de-jogo.md)
- [Glossário](../glossary.md)
