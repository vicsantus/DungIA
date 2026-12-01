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
(https://aistudio.google.com/apikey) e escolha o modelo na lista que aparece.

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

Atenção: a chave do Gemini fica no banco do seu projeto Supabase, protegida para que cada conta só veja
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

## Verificar

```bash
npm run check
npx tsc --noEmit
npx expo lint
```

`npm run check` confere as 100 histórias (listas do guia, cobertura de classes/espécies/pilares), os dados,
a ficha, o filtro da lista de modelos e as regras de sincronização.

Regras de jogo: SRD 5.2.1, da Wizards of the Coast LLC, sob CC-BY-4.0.
