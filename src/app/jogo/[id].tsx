import { Stack, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View,
} from 'react-native';

import { aplicarResposta, mod, resolverRolagem, sinal } from '@/dados';
import { jogar, type Msg } from '@/mestre';
import { ATRIBUTOS, NOME_ATRIBUTO, proficiencia } from '@/regras';
import { type Campanha, lerCampanha, salvarCampanha } from '@/store';
import { Botao, C, Chip, s, Secao } from '@/ui';

export default function Jogo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [c, setC] = useState<Campanha | null>();
  const [pensando, setPensando] = useState(false);
  const [erro, setErro] = useState<string>();
  const [entrada, setEntrada] = useState('');
  const [verFicha, setVerFicha] = useState(false);
  const lista = useRef<FlatList<Msg>>(null);
  const alturaHeader = useHeaderHeight();

  async function enviar(base: Campanha, msg?: Msg) {
    let atual: Campanha = msg ? { ...base, mensagens: [...base.mensagens, msg] } : base;
    setC(atual);
    setErro(undefined);
    setPensando(true);
    await salvarCampanha(atual);
    try {
      const r = await jogar(atual, atual.mensagens);
      atual = {
        ...atual,
        ficha: aplicarResposta(atual.ficha, r),
        fim: atual.fim || r.fim,
        mensagens: [...atual.mensagens, { de: 'mestre', resposta: r }],
      };
      setC(atual);
      await salvarCampanha(atual);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setPensando(false);
    }
  }

  useEffect(() => {
    lerCampanha(id).then((x) => {
      setC(x);
      if (x && !x.mensagens.length) enviar(x, { de: 'sistema', texto: '[INÍCIO]', oculto: true });
    });
  }, [id]);

  if (c === undefined) return <View style={s.tela} />;
  if (c === null) return <View style={[s.tela, s.conteudo]}><Text style={s.corpo}>Campanha não encontrada.</Text></View>;

  const f = c.ficha;
  const ultima = c.mensagens[c.mensagens.length - 1];
  const pedido = ultima?.de === 'mestre' ? ultima.resposta.rolagem : undefined;
  const sugestoes = ultima?.de === 'mestre' && !pedido ? ultima.resposta.sugestoes : [];
  const visiveis = c.mensagens.filter((m) => !(m.de !== 'mestre' && m.oculto));
  const falar = (texto: string) => {
    if (!texto.trim() || pensando) return;
    setEntrada('');
    enviar(c, { de: 'jogador', texto: texto.trim() });
  };

  return (
    <KeyboardAvoidingView style={s.tela} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={alturaHeader}>
      <Stack.Screen
        options={{
          title: c.historia.titulo,
          headerRight: () => (
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <Pressable onPress={() => setVerFicha(true)} accessibilityLabel="Ver ficha"><Text style={{ color: C.ouro, fontSize: 16 }}>Ficha</Text></Pressable>
              <Pressable
                onPress={() => !pensando && enviar(c, { de: 'sistema', texto: '[X-CARD]', oculto: true })}
                accessibilityLabel="X-Card: mudar a cena">
                <Text style={{ color: C.vermelho, fontSize: 16, fontWeight: '800' }}>✕</Text>
              </Pressable>
            </View>
          ),
        }}
      />
      <Text style={[s.meta, { textAlign: 'center', paddingVertical: 6, borderBottomWidth: 1, borderColor: C.borda }]}>
        {f.nome} · Nv {f.nivel} · PV {f.pv}/{f.pvMax}{f.pv === 0 ? ' (caído)' : ''} · CA {f.ca}
      </Text>

      <FlatList
        ref={lista}
        data={visiveis}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        onContentSizeChange={() => lista.current?.scrollToEnd({ animated: true })}
        renderItem={({ item: m }) =>
          m.de === 'mestre' ? (
            <View style={s.cartao}>
              <Text style={[s.corpo, { fontFamily: 'Georgia' }]}>{m.resposta.narracao}</Text>
              {m.resposta.pv_delta ? (
                <Text style={{ color: m.resposta.pv_delta < 0 ? C.vermelho : C.verde, marginTop: 6 }}>
                  {m.resposta.pv_delta < 0 ? '💔' : '💚'} {sinal(m.resposta.pv_delta)} PV
                </Text>
              ) : null}
              {m.resposta.itens_ganhos?.length ? <Text style={[s.meta, { color: C.ouro }]}>+ {m.resposta.itens_ganhos.join(', ')}</Text> : null}
              {m.resposta.marco ? <Text style={{ color: C.ouro, marginTop: 6 }}>⭐ Marco! Você subiu de nível.</Text> : null}
            </View>
          ) : m.de === 'jogador' ? (
            <View style={{ alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: '#3b2f22', borderRadius: 12, padding: 12 }}>
              <Text style={s.corpo}>{m.texto}</Text>
            </View>
          ) : (
            <Text style={[s.meta, { textAlign: 'center', color: C.ouro }]}>🎲 {m.texto.replace('[ROLAGEM] ', '')}</Text>
          )
        }
      />

      <View style={{ padding: 12, gap: 8, borderTopWidth: 1, borderColor: C.borda }}>
        {pensando ? (
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <ActivityIndicator color={C.ouro} />
            <Text style={s.meta}>O Mestre está pensando…</Text>
          </View>
        ) : erro ? (
          <View style={{ gap: 6 }}>
            <Text style={{ color: C.vermelho }}>{erro}</Text>
            <Botao titulo="Tentar de novo" secundario onPress={() => enviar(c)} />
          </View>
        ) : pedido ? (
          <Botao titulo={`🎲 Rolar: ${pedido.motivo}`} onPress={() => enviar(c, { de: 'sistema', texto: resolverRolagem(f, pedido) })} />
        ) : sugestoes.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }} keyboardShouldPersistTaps="handled">
            {sugestoes.map((t) => <Chip key={t} label={t} onPress={() => falar(t)} />)}
          </ScrollView>
        ) : null}
        {c.fim ? <Text style={[s.meta, { color: C.ouro }]}>Aventura concluída. Conte ao Mestre suas estrelas e desejos.</Text> : null}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            style={[s.input, { flex: 1 }]}
            placeholder="O que você faz?"
            placeholderTextColor={C.apagado}
            value={entrada}
            onChangeText={setEntrada}
            onSubmitEditing={() => falar(entrada)}
            returnKeyType="send"
            submitBehavior="submit"
            multiline
          />
          <Pressable onPress={() => falar(entrada)} disabled={pensando} style={[s.botao, { paddingHorizontal: 16, justifyContent: 'center' }]} accessibilityLabel="Enviar">
            <Text style={s.botaoTexto}>➤</Text>
          </Pressable>
        </View>
      </View>

      <Modal visible={verFicha} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setVerFicha(false)}>
        <ScrollView style={s.tela} contentContainerStyle={s.conteudo}>
          <Text style={s.titulo}>{f.nome}</Text>
          <Text style={s.meta}>{f.especie} · {f.classe} · {f.antecedente} · Nível {f.nivel}</Text>
          <Text style={s.meta}>PV {f.pv}/{f.pvMax} · CA {f.ca} · Proficiência {sinal(proficiencia(f.nivel))}</Text>
          <Secao titulo="Atributos">
            {ATRIBUTOS.map((a) => (
              <Text key={a} style={s.item}>{NOME_ATRIBUTO[a]}: {f.atributos[a]} ({sinal(mod(f.atributos[a]))})</Text>
            ))}
          </Secao>
          <Secao titulo="Perícias"><Text style={s.item}>{f.pericias.join(', ')}</Text></Secao>
          <Secao titulo="Equipamento"><Text style={s.item}>{f.equipamento.join(', ')}</Text></Secao>
          {f.magias.length ? <Secao titulo="Magias"><Text style={s.item}>{f.magias.join(', ')}</Text></Secao> : null}
          <Secao titulo="Sessão zero">
            <Text style={s.item}>Linhas: {c.sessaoZero.linhas || 'nenhuma'}</Text>
            <Text style={s.item}>Véus: {c.sessaoZero.veus || 'nenhum'}</Text>
          </Secao>
          <Botao titulo="Fechar" secundario onPress={() => setVerFicha(false)} />
        </ScrollView>
      </Modal>
    </KeyboardAvoidingView>
  );
}
