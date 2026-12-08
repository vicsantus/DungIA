# Conta e sincronia

*Gerado a partir do código em 08/12/2026.*

## 1. Propósito
Permitir que a pessoa continue as partidas em outro celular. Com login Google, chaves, modelo, partidas e histórias criadas ficam guardados numa cópia na nuvem (Supabase). Sem as variáveis `EXPO_PUBLIC_SUPABASE_*`, tudo fica só no aparelho.

## 2. Atores
- **Jogador:** entra e sai da conta pela Config.
- **App:** sobe cada escrita e, ao abrir, sincroniza aparelho e nuvem.
- **Supabase:** guarda uma linha por item. Cada conta só vê as próprias linhas.

## 3. Pré-condições
- O app foi compilado com a URL e a chave publishable do Supabase.
- O login Google precisa do app instalado: no Expo Go o retorno do login não funciona.

## 4. Fluxo principal
1. **Login:** OAuth do Google pelo navegador, com PKCE. O código volta pelo endereço `dungia://auth` e é trocado por uma sessão.
2. **Ao abrir o app e logo depois do login, a sincronização:**
   1. baixa todos os itens da conta;
   2. lista o que há no aparelho;
   3. decide o que fazer com cada item:
      - só no aparelho e mais novo que a última sincronia: sobe;
      - só no aparelho e mais antigo: foi apagado em outro celular, então sai daqui;
      - nos dois lugares: vale o mais novo.
   4. grava a hora da sincronia.
3. **Cada escrita local** (turno, partida nova, história criada, chave, modelo) sobe em segundo plano. Se falhar, só avisa no log; a próxima sincronia corrige.
4. **Apagar uma partida ou história** apaga também na nuvem.
5. **Sair:** apaga do aparelho as chaves, o modelo, as partidas e as histórias. Tudo continua na nuvem.

## 5. Regras de decisão
| Condição | Ação |
|---|---|
| Item local sem cópia na nuvem e `atualizado > ultimaSync` | Sobe |
| Item local sem cópia na nuvem e `atualizado ≤ ultimaSync` | Remove do aparelho (o perfil nunca é removido) |
| Os dois existem; o local é mais novo | Sobe |
| Os dois existem; a nuvem é mais nova, ou só existe na nuvem | Baixa |
| Perfil sem data (salvo antes da conta existir) | Conta como novo, para nunca ser apagado por engano |
| Registro local com JSON corrompido | É ignorado na lista, com aviso no log |

## 6. Transições de estado
```mermaid
stateDiagram-v2
    [*] --> SoAparelho: sem Supabase ou sem login
    SoAparelho --> Conectado: Entrar com Google
    Conectado --> Conectado: escrita local sobe / sincronia ao abrir
    Conectado --> SoAparelho: Sair (dados locais apagados)
```

## 7. Impacto em custo
O app não cobra nada aqui; o uso cabe no plano gratuito do Supabase. As chaves do Gemini e do Jev ficam na nuvem, então outro celular logado na mesma conta gasta dos mesmos créditos.

## 8. Exceções e casos de borda
- **Dois celulares jogando a mesma partida ao mesmo tempo:** vence o último que salvou, e os turnos do outro se perdem. É um `shortcut:` anotado no código.
- **Relógio do celular errado:** decide errado o que é "mais novo".
- **Sincronia com uma partida aberta na tela:** a tela pode estar mostrando uma versão anterior.
- **Segurança:** as chaves de API vão em texto puro dentro de `valor` (jsonb). Elas ficam protegidas pela RLS "so o dono", mas não são cifradas.

## 9. Dados lidos e gravados
- **Supabase, tabela `public.itens`:** `dono` (uuid), `chave` (`perfil`, `campanha:<id>` ou `historia:<id>`), `valor` (jsonb) e `atualizado` (ms).
- **Aparelho:** AsyncStorage (`campanha:*`, `historia:*`, `modelo`, `perfilAtualizado`, `ultimaSync`) e SecureStore (`gemini_key`, `jev_key`).

## 10. Ambiguidades e perguntas
- Cifrar as chaves de API na nuvem? Hoje quem administra o projeto Supabase consegue lê-las.
- Não há aviso de conflito entre aparelhos.

## 11. Referências no código
- `src/store.ts:98` (`sincronizar`), `:72` (`salvarCampanha`), `:124` (`limparLocal`), `:32` (perfil), `:50` (`listar`).
- `src/sincronia.ts:6` (`planejarSync`).
- `src/nuvem.ts:52` (`entrar`), `:79` (`puxarTudo`), `:87` (`subir`), `:94` (`apagarRemoto`).
- `supabase/schema.sql` (tabela e RLS).

## Relacionados
- [Glossário](../glossary.md)
