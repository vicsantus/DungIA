import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { sincronizar } from '@/store';
import { C } from '@/ui';

const tema = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: C.fundo, card: C.fundo, primary: C.ouro, text: C.texto, border: C.borda },
};

export default function RootLayout() {
  // Com login Google, junta o que está neste aparelho com o que está na conta.
  useEffect(() => { sincronizar().catch((e) => console.warn('sincronia falhou', e)); }, []);

  return (
    <ThemeProvider value={tema}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerTintColor: C.ouro, headerTitleStyle: { color: C.texto }, headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="historia/[id]" options={{ title: 'Aventura' }} />
        <Stack.Screen name="jogo/[id]" options={{ title: 'Mesa' }} />
        <Stack.Screen name="auth" options={{ headerShown: false }} />
      </Stack>
    </ThemeProvider>
  );
}
