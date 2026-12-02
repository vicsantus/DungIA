# Dungia

App de celular (Expo / React Native) em que o Gemini é o Mestre de D&D.

- 100 histórias prontas em `src/historias/` (mundo e personagem prontos; você escolhe nome e atributos).
- Busca por estilo de jogo (mais luta, conversa ou exploração), classe, espécie, cenário, tom e nível.
- Criação de histórias com a ajuda da IA (aba Criar).

## Regra de ouro

`guia/GUIA.md` é o livro sagrado. Ele vai **inteiro** para o Gemini em toda jogada e em toda criação de
história, e as regras do Mestre (`src/mestre.ts`) mandam seguir o guia acima de tudo. Se o guia mudar:

```bash
npm run guia
```

## Rodar

```bash
npm install
npx expo start
```

Escaneie o QR code com o app Expo Go no celular (sem conta Google). Na aba **Config**, cole sua chave do Gemini
(https://aistudio.google.com/apikey) e escolha o modelo.

## Custos e privacidade

- **Plano grátis do Gemini:** o Google pode usar as conversas para melhorar os produtos dele, e revisores
  humanos podem lê-las.
- **Plano pago (faturamento ativo na chave, no Google AI Studio):** o Google não usa as conversas para treinar.
  Ele só guarda registros por um tempo para detectar abuso.
- **Modelos na Config:** `gemini-3.1-flash-lite` (padrão), `gemini-3.5-flash-lite` e `gemini-3.8-flash`, mais um
  campo para digitar o nome de outro. A lista fica em `src/modelos.ts`.
- **Cada turno** manda o guia inteiro (~20 mil tokens, a maior parte reaproveitada do cache) e recebe ~1.200 tokens.
- **Estimativa de custo no plano pago** (R$ 10 ≈ US$ 1,93):

  | Modelo | Por turno | Turnos com R$ 10 |
  |---|---|---|
  | `gemini-3.1-flash-lite` | ~US$ 0,0032 | ~600 (~280 se o cache não pegar) |
  | `gemini-3.5-flash-lite` | ~US$ 0,0047 | ~410 |
  | `gemini-3.8-flash` | ~US$ 0,0087 | ~220 (~110 a partir de 01/01/2027, quando o preço dobra) |

- **3.1 Flash-Lite sai do ar a partir de 07/05/2027.** Nesse dia o app tira ele da lista sozinho, e quem estava com
  ele passa para o padrão seguinte, o 3.5 Flash-Lite.
- **2.5 Flash-Lite:** o Google não libera mais para chaves e projetos novos (a chamada devolve 404). Quem já usava
  modelos 2.5 ainda pode digitar `gemini-2.5-flash-lite` em "Outro modelo".

## Jev (opcional)

O [Jev](https://typesafe.ai) é uma IA que não escreve: ela só julga. Com a chave dele na Config
(https://console.typesafe.ai/keys), cada turno funciona assim:

1. O Jev lê o guia inteiro e escolhe as seções que importam na cena.
2. O Gemini recebe só essas seções.
3. O Jev confere a resposta contra o guia inteiro. Se a resposta fugir do guia, ou se o Jev falhar, o Mestre refaz
   o turno com o guia completo.

Custos e limites:
- Cada turno gasta ~US$ 0,0014 dos créditos do Jev (duas consultas de ~16 mil tokens, a US$ 0,042 por milhão).
- Com o cache do Gemini funcionando, o guia inteiro já sai barato. Então o Jev economiza tokens do Gemini, mas
  não necessariamente dinheiro.
- Os limiares de decisão ficam em `src/jev.ts` e ainda não foram calibrados com partidas reais.

A chave do Jev sincroniza com a conta, como a do Gemini.

## Conta Google (opcional)

Com a conta, a chave, o modelo, as partidas e as histórias criadas ficam salvos e voltam em qualquer
celular. Usa o Supabase (grátis). Sem configurar, o app funciona normalmente, só no aparelho.

1. **Supabase**: crie um projeto em https://supabase.com. Em *SQL Editor*, rode `supabase/schema.sql`.
2. **Google Cloud** (https://console.cloud.google.com):
   - *APIs e serviços > Tela de permissão OAuth*: tipo **Externo**, preencha nome e e-mail e, em
     *Usuários de teste*, adicione o seu e-mail do Google.
   - *Credenciais > Criar credenciais > ID do cliente OAuth*: tipo **Aplicativo da Web**. Em
     *URIs de redirecionamento autorizados*, coloque `https://SEU-PROJETO.supabase.co/auth/v1/callback`.
     Copie o *ID do cliente* e a *Chave secreta*.
3. **Supabase > Authentication**:
   - *Sign In / Providers > Google*: ative e cole o ID do cliente e a chave secreta.
   - *URL Configuration > Redirect URLs*: adicione `dungia://**`.
4. Copie `.env.example` para `.env.local` e preencha com a *Project URL* e a chave *publishable* do
   Supabase (*Project Settings > API*).
5. Instale o app no celular (veja **Instalar no celular** abaixo). O login Google não funciona no
   Expo Go: o navegador não devolve o login para ele. Precisa do Dungia instalado, com o endereço
   `dungia://`.

Na aba **Config** aparece **Entrar com Google**. Ao sair da conta, os dados somem deste aparelho, mas
continuam na conta.

Atenção: as chaves do Gemini e do Jev ficam no banco do seu projeto Supabase, protegidas para que cada conta só veja
a própria. Quem administra o projeto (você) consegue ver as chaves de todos os usuários.

## Instalar no celular (sem PC)

O APK *preview* leva o app inteiro dentro dele: abre sozinho, sem o Mac ligado. É gerado na nuvem do
Expo, de graça, sem Xcode nem Android Studio.

1. As variáveis do Supabase precisam estar no EAS, porque o `.env.local` não é enviado para o build
   (uma vez só, com os mesmos valores do `.env.local`):

   ```bash
   npx eas-cli@latest env:set --environment preview --visibility plaintext --name EXPO_PUBLIC_SUPABASE_URL --value "https://SEU-PROJETO.supabase.co"
   ```

   ```bash
   npx eas-cli@latest env:set --environment preview --visibility plaintext --name EXPO_PUBLIC_SUPABASE_KEY --value "sb_publishable_..."
   ```

2. Gere o APK:

   ```bash
   npx eas-cli@latest build --profile preview --platform android
   ```

   Ao terminar (uns 15 minutos), abra o link ou QR code no celular, baixe o APK e instale (o Android
   pede para permitir apps de fora da Play Store). Ele substitui o Dungia de desenvolvimento, se houver.

### Atualizar o app

Mudança só de código (telas, histórias, regras) chega sem reinstalar:

```bash
npx eas-cli@latest update --channel preview --environment preview --message "o que mudou"
```

O celular baixa ao abrir o app e aplica na próxima vez que abrir. Biblioteca nativa nova exige APK
novo: suba o `version` no `app.json` e gere o build de novo (assim o update antigo não cai no APK novo
nem o contrário).

### Desenvolver com o Mac (opcional)

Para ver mudanças na hora, use o build de desenvolvimento, que busca o código no Mac:

```bash
npx eas-cli@latest build --profile development --platform android
```

```bash
npx expo start --dev-client
```

Celular e Mac na mesma rede Wi-Fi; se não conectar, use `npx expo start --dev-client --tunnel`.

## Play Games (desligado)

O login pelo Google Play Games, com os dados nos Jogos Salvos da conta, já está escrito, mas fica fora
do app até ser ativado:

- `modules/play-games/`: módulo nativo Android (login v2 e Jogos Salvos).
- `src/playgames.ts`: mesma interface de `src/nuvem.ts` (Supabase).
- `src/conta.ts`: escolhe qual dos dois o app usa.

Para ativar (precisa de conta no Google Play Console, taxa única de US$ 25):

1. **Play Console**: crie o app com o pacote `com.dungia.app` e categoria **Jogo**.
2. **Play Games Services > Configuração**: crie o projeto, ative **Jogos salvos** e crie uma credencial
   **Android** com o pacote `com.dungia.app` e o SHA-1 da chave de assinatura do EAS
   (`npx eas-cli@latest credentials -p android`). Se publicar pela loja com a assinatura do Google Play,
   crie outra credencial com o SHA-1 que o Play Console mostra.
3. **Testadores**: enquanto o jogo não está publicado, adicione o seu e-mail do Google.
4. Cole o **ID do projeto** (só números) em `modules/play-games/android/src/main/res/values/strings.xml`.
5. No `package.json`, apague o bloco `"expo": { "autolinking": { "exclude": ["play-games"] } }`.
6. Em `src/conta.ts`, troque `'./nuvem'` por `'./playgames'`. Para tirar o Supabase de vez: apague
   `src/nuvem.ts`, `src/app/auth.tsx` (e a linha dele em `src/app/_layout.tsx`), a pasta `supabase/`,
   o `.env.example` e rode `npm uninstall @supabase/supabase-js expo-crypto`.
7. Suba o `version` no `app.json` e gere o APK de novo. O código nativo só é compilado neste build: se
   der erro, ele aparece no log do EAS.

O Play Games não tem botão **Sair**: a conta é gerenciada no app Play Games. O botão da aba Config
continua "Entrar com Google"; troque o texto em `src/app/(tabs)/config.tsx` se quiser.

## Ícone

O ícone (porta de masmorra com a cabeça do robô do Android, de olhos bravos, no escuro: você joga D&D contra uma IA)
é gerado por `python3 scripts/icone.py` (precisa do Pillow).

"The Android robot is reproduced or modified from work created and shared by Google and used according to terms
described in the Creative Commons 3.0 Attribution License." A frase também aparece na Config do app. O robô continua
sendo marca do Google; antes de publicar na Play Store, vale conferir as regras de marca do Google
(https://developer.android.com/distribute/marketing-tools/brand-guidelines). O script regrava `icon.png`, os
ícones adaptáveis do Android, o splash e o favicon em `assets/images/`.

## Verificar

```bash
npm run check
npx tsc --noEmit
npx expo lint
```

`npm run check` confere as 100 histórias (listas do guia, cobertura de classes/espécies/pilares), os dados,
a ficha, o filtro da lista de modelos e as regras de sincronização.

Regras de jogo: SRD 5.2.1, da Wizards of the Coast LLC, sob CC-BY-4.0.
