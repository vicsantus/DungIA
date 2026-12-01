import { Redirect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

// Volta do login Google. Quem troca o código pela sessão é `entrar()` (src/nuvem.ts);
// esta rota só existe para o link de retorno não cair numa tela "não encontrada".
WebBrowser.maybeCompleteAuthSession();

export default function Auth() {
  return <Redirect href="/config" />;
}
