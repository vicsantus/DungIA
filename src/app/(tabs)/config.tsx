import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GUIA } from '@/guia';
import { listarModelos } from '@/mestre';
import { dicaModelo, escolherModelo, type Modelo } from '@/modelos';
import { disponivel, entrar, sair, usuario } from '@/conta';
import { lerChave, lerModelo, limparLocal, salvarChave, salvarModelo, sincronizar } from '@/store';
import { Botao, C, s, Secao } from '@/ui';

const msgErro = (e: unknown) => (e instanceof Error ? e.message : String(e));

export default function Config() {
  const [nome, setNome] = useState<string | null>();
  const [chave, setChave] = useState('');
  const [modelo, setModelo] = useState('');
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [ocupado, setOcupado] = useState(false);
  const [status, setStatus] = useState<string>();
  const [verGuia, setVerGuia] = useState(false);

  // Valida a chave buscando os modelos dela e garante que o modelo salvo existe na lista.
  const carregarModelos = useCallback(async (k: string) => {
    setModelos([]);
    if (!k) return;
    try {
      const lista = await listarModelos(k);
      const escolhido = escolherModelo(lista.map((m) => m.id), await lerModelo());
      setModelos(lista);
      if (escolhido) {
        setModelo(escolhido);
        if (escolhido !== (await lerModelo())) await salvarModelo(escolhido);
      }
      setStatus(lista.length ? undefined : 'Sua chave não tem nenhum modelo de texto disponível.');
    } catch (e) {
      setStatus(`Chave inválida: ${msgErro(e)}`);
    }
  }, []);

  const recarregar = useCallback(
    () => Promise.all([lerChave(), lerModelo(), usuario()]).then(([k, m, u]) => {
      setChave(k ?? '');
      setModelo(m);
      setNome(u?.nome ?? null);
      return carregarModelos(k ?? '');
    }),
    [carregarModelos],
  );

  useEffect(() => { recarregar(); }, [recarregar]);

  const tarefa = async (f: () => Promise<void>) => {
    setOcupado(true);
    setStatus(undefined);
    try { await f(); } catch (e) { setStatus(msgErro(e)); } finally { setOcupado(false); }
  };

  const salvar = () => tarefa(async () => {
    await salvarChave(chave.trim());
    await carregarModelos(chave.trim());
  });

  const login = () => tarefa(async () => {
    if (!(await entrar())) return;
    await sincronizar();
    await recarregar();
  });

  const logout = () =>
    Alert.alert(
      'Sair da conta?',
      'Isso apaga DESTE aparelho a chave do Gemini, o modelo escolhido, suas partidas e as histórias que você criou. Tudo continua salvo na sua conta Google e volta quando você entrar de novo.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Sair', style: 'destructive', onPress: () => tarefa(async () => { await sair?.(); await limparLocal(); await recarregar(); }) },
      ],
    );

  const escolher = async (id: string) => {
    setModelo(id);
    await salvarModelo(id);
  };

  return (
    <SafeAreaView style={s.tela} edges={['top']}>
      <ScrollView contentContainerStyle={s.conteudo} keyboardShouldPersistTaps="handled">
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
        </Secao>

        {ocupado ? <ActivityIndicator color={C.ouro} /> : null}
        {status ? <Text style={{ color: C.vermelho }}>{status}</Text> : null}

        {modelos.length ? (
          <Secao titulo="Modelo de IA">
            {modelos.map((m) => (
              <Pressable
                key={m.id}
                onPress={() => escolher(m.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: modelo === m.id }}
                style={{ flexDirection: 'row', gap: 10, paddingVertical: 8, alignItems: 'center' }}>
                <Text style={{ color: modelo === m.id ? C.ouro : C.apagado, fontSize: 18 }}>{modelo === m.id ? '●' : '○'}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[s.corpo, modelo === m.id && { color: C.ouro }]}>{m.nome}</Text>
                  {dicaModelo(m.id) ? <Text style={s.meta}>{dicaModelo(m.id)}</Text> : null}
                </View>
              </Pressable>
            ))}
          </Secao>
        ) : null}

        <Secao titulo="A regra de ouro">
          <Text style={s.item}>
            Todo o Mestre e a criação de histórias seguem o Guia Completo de D&D (edição de novembro de 2026), enviado na íntegra
            à IA em cada jogada. Nenhuma IA pode fugir dele.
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
      </ScrollView>
    </SafeAreaView>
  );
}
