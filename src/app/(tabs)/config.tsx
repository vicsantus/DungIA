import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Linking, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GUIA } from '@/guia';
import { validarChaveJev } from '@/jev';
import { validarChaveGemini } from '@/mestre';
import { dicaModelo, opcoesModelo } from '@/modelos';
import { disponivel, entrar, sair, usuario } from '@/conta';
import { lerChave, lerChaveJev, lerModelo, limparLocal, salvarChave, salvarChaveJev, salvarModelo, sincronizar } from '@/store';
import { Ajuda, Botao, C, CampoComOpcoes, s, Secao } from '@/ui';

const msgErro = (e: unknown) => (e instanceof Error ? e.message : String(e));

export default function Config() {
  const [nome, setNome] = useState<string | null>();
  const [chave, setChave] = useState('');
  const [modelo, setModelo] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [status, setStatus] = useState<{ t: string; ok?: boolean }>();
  const [verGuia, setVerGuia] = useState(false);
  const [jev, setJev] = useState(false);
  const [jevEntrada, setJevEntrada] = useState('');
  const [jevStatus, setJevStatus] = useState<string>();

  const recarregar = useCallback(
    () => Promise.all([lerChave(), lerModelo(), usuario(), lerChaveJev()]).then(([k, m, u, j]) => {
      setChave(k ?? '');
      setModelo(m);
      setNome(u?.nome ?? null);
      setJev(!!j);
    }),
    [],
  );

  useEffect(() => { recarregar(); }, [recarregar]);

  const tarefa = async (f: () => Promise<void>) => {
    setOcupado(true);
    setStatus(undefined);
    try { await f(); } catch (e) { setStatus({ t: msgErro(e) }); } finally { setOcupado(false); }
  };

  const salvar = () => tarefa(async () => {
    const k = chave.trim();
    if (k) await validarChaveGemini(k);
    await salvarChave(k);
    setStatus({ t: k ? '✓ Chave salva' : 'Chave apagada', ok: true });
  });

  const login = () => tarefa(async () => {
    if (!(await entrar())) return;
    await sincronizar();
    await recarregar();
  });

  const logout = () =>
    Alert.alert(
      'Sair da conta?',
      'Isso apaga DESTE aparelho as chaves do Gemini e do Jev, o modelo escolhido, suas partidas e as histórias que você criou. Tudo continua salvo na sua conta Google e volta quando você entrar de novo.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Sair', style: 'destructive', onPress: () => tarefa(async () => { await sair?.(); await limparLocal(); await recarregar(); }) },
      ],
    );

  // A chave do Jev só é salva depois de validada; desligar apaga do aparelho e da conta.
  const ligarJev = async () => {
    setOcupado(true);
    setJevStatus(undefined);
    try {
      await validarChaveJev(jevEntrada.trim());
      await salvarChaveJev(jevEntrada.trim());
      setJev(true);
      setJevEntrada('');
    } catch (e) {
      setJevStatus(msgErro(e));
    } finally {
      setOcupado(false);
    }
  };
  const desligarJev = () => tarefa(async () => { await salvarChaveJev(''); setJev(false); });

  const escolher = async (id: string) => {
    setModelo(id);
    await salvarModelo(id);
  };

  return (
    <SafeAreaView style={s.tela} edges={['top']}>
      {/* Android edge-to-edge: a janela não encolhe com o teclado; o padding abre espaço para rolar até o campo. */}
      <KeyboardAvoidingView style={s.tela} behavior={Platform.OS === 'android' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.conteudo} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <Text style={s.titulo}>Configurações</Text>

        {disponivel ? (
          <Secao titulo="Conta">
            {nome ? (
              <>
                <Text style={s.corpo}>Conectado como {nome}</Text>
                <Text style={[s.meta, { marginVertical: 8 }]}>Chave, modelo, partidas e histórias ficam salvos na sua conta.</Text>
                {sair ? <Botao titulo="Sair" secundario desabilitado={ocupado} onPress={logout} /> : null}
              </>
            ) : (
              <>
                <Text style={[s.meta, { marginBottom: 8 }]}>
                  Entre com o Google para guardar sua chave, partidas e histórias e continuar em qualquer celular.
                </Text>
                <Botao titulo="Entrar com Google" desabilitado={ocupado} onPress={login} />
              </>
            )}
          </Secao>
        ) : null}

        <Secao titulo="Chave do Gemini">
          <Text style={[s.meta, { marginBottom: 8 }]}>
            {nome ? 'Fica neste aparelho e na sua conta. É enviada só ao Google.' : 'Fica guardada só neste aparelho e é enviada apenas ao Google.'}
          </Text>
          <Text style={[s.meta, { marginBottom: 8 }]}>
            Ative o faturamento da chave no AI Studio: no plano pago o Google não usa suas conversas para treinar.
          </Text>
          <TextInput
            style={s.input}
            placeholder="Cole sua chave da API"
            placeholderTextColor={C.apagado}
            value={chave}
            onChangeText={setChave}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Text style={[s.meta, { color: C.ouro, marginVertical: 8 }]} onPress={() => Linking.openURL('https://aistudio.google.com/apikey')}>
            Pegar uma chave no Google AI Studio →
          </Text>
          <Botao titulo="Salvar chave" desabilitado={ocupado} onPress={salvar} />
          <View style={{ marginTop: 8 }}><Ajuda t="chave-gemini" /></View>
        </Secao>

        {ocupado ? <ActivityIndicator color={C.ouro} /> : null}
        {status ? <Text style={{ color: status.ok ? C.verde : C.vermelho }}>{status.t}</Text> : null}

        <Secao titulo="Modelo de IA">
          <CampoComOpcoes
            unico
            opcoes={opcoesModelo().map((m) => m.id)}
            valor={modelo ? [modelo] : []}
            onChange={([id]) => escolher(id)}
            rotulo={(id) => opcoesModelo().find((m) => m.id === id)?.nome ?? id}
            info={(id) => dicaModelo(id)}
            placeholder="Outro modelo: digite o nome exato"
          />
          <View style={{ marginTop: 8 }}><Ajuda t="modelo" rotulo="Modelos e custo" /></View>
        </Secao>

        <Secao titulo="Jev (opcional)">
          <Text style={[s.meta, { marginBottom: 8 }]}>
            O Jev lê o guia e manda ao Mestre só o que importa na cena (menos tokens do Gemini) e confere cada resposta contra o
            guia. Gasta créditos do Jev.
          </Text>
          {jev ? (
            <>
              <Text style={[s.corpo, { color: C.verde, marginBottom: 8 }]}>✓ Jev ligado</Text>
              <Botao titulo="Desligar Jev" secundario desabilitado={ocupado} onPress={desligarJev} />
            </>
          ) : (
            <>
              <TextInput
                style={s.input}
                placeholder="Cole sua chave do Jev"
                placeholderTextColor={C.apagado}
                value={jevEntrada}
                onChangeText={setJevEntrada}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Text style={[s.meta, { color: C.ouro, marginVertical: 8 }]} onPress={() => Linking.openURL('https://console.typesafe.ai/keys')}>
                Pegar uma chave do Jev →
              </Text>
              <Botao titulo="Ligar Jev" desabilitado={ocupado || !jevEntrada.trim()} onPress={ligarJev} />
            </>
          )}
          {jevStatus ? <Text style={{ color: C.vermelho, marginTop: 8 }}>{jevStatus}</Text> : null}
          <View style={{ marginTop: 8 }}><Ajuda t="jev" /></View>
        </Secao>

        <Secao titulo="A regra de ouro">
          <Text style={s.item}>
            Todo o Mestre e a criação de histórias seguem o Guia Completo de D&D (edição de novembro de 2026), enviado na íntegra
            à IA em cada jogada. Com o Jev ligado, vão os trechos da cena e o Jev confere cada resposta contra o guia inteiro; se
            ela fugir, o Mestre refaz com o guia completo. Nenhuma IA pode fugir dele.
          </Text>
          <Text style={[s.meta, { color: C.ouro, marginTop: 8 }]} onPress={() => setVerGuia(!verGuia)}>
            {verGuia ? 'Esconder o Guia' : 'Ler o Guia'}
          </Text>
          {verGuia ? <Text style={[s.item, { marginTop: 8 }]} selectable>{GUIA}</Text> : null}
        </Secao>

        <Text style={s.meta}>
          Regras de jogo: System Reference Document 5.2.1 (SRD 5.2.1), da Wizards of the Coast LLC, disponível em
          https://dnd.wizards.com/resources/systems-reference-document e licenciado sob Creative Commons Attribution 4.0
          International (https://creativecommons.org/licenses/by/4.0/legalcode).
        </Text>
        <Text style={s.meta}>
          Ícone: the Android robot is reproduced or modified from work created and shared by Google and used according to terms
          described in the Creative Commons 3.0 Attribution License (https://creativecommons.org/licenses/by/3.0/).
        </Text>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
