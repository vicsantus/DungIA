# Regras de negócio do Dungia (código em produção)

*Gerado a partir do código em 08/12/2026.*

| Documento | O que cobre | Código principal |
|---|---|---|
| [Turno de jogo](workflows/turno-de-jogo.md) | Ação, rolagens do jogador e do Mestre, Jev, morte, fim, X-Card, erros de rede | `src/app/jogo/[id].tsx`, `src/mestre.ts`, `src/jev.ts`, `src/dados.ts`, `src/rede.ts` |
| [Personagem](models/personagem.md) | Criação, PV e morte, XP e nível, aumentos de atributo, inventário e peso | `src/dados.ts`, `src/itens.ts`, `src/regras.ts`, `src/historias/index.ts` |
| [Conta e sincronia](workflows/conta-e-sincronia.md) | Login Google, cópia na nuvem, conflitos, sair da conta | `src/store.ts`, `src/nuvem.ts`, `src/sincronia.ts`, `supabase/schema.sql` |
| [Custo de IA](billing/custo-de-ia.md) | O que cada turno envia, preços, cache, medição por partida | `src/modelos.ts`, `src/mestre.ts` |
| [Glossário](glossary.md) | Termos do jogo e do app | |
