import { Stack, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, FlatList, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { aplicarAumento, aplicarResposta, mod, type Rolagem, resolverRolagem, rolarDoMestre, salvarDaMorte, sinal } from '@/dados';
import { cabe, cargaMaxima, cargaNo, kg, largar, mover, pesoDe, pesoTotal, recipientes } from '@/itens';
import { type Fase, jogar, type Msg } from '@/mestre';
import { somarUso, type Uso } from '@/modelos';
import {
  type Atributo, ATRIBUTOS, DESCRICAO_ATRIBUTO, DESCRICAO_PERICIA, type Ficha, type Item, NOME_ATRIBUTO, PERICIAS, proficiencia,
  xpProximo,
} from '@/regras';
import { type Campanha, lerCampanha, salvarCampanha } from '@/store';
import { Ajuda, Botao, C, Chip, s, Secao } from '@/ui';

const TEXTO_FASE: Record<Fase, string> = {
  guia: 'Jev escolhendo os trechos do guia…',
  mestre: 'O Mestre está pensando…',
  conferindo: 'Jev conferindo a regra de ouro…',
};
// Avisos de inventário e rolagens do Mestre não contam como última mensagem: não somem com o pedido de rolagem nem as sugestões.
const ehAviso = (m: Msg) => m.de === 'sistema' && (m.texto.startsWith('[INVENTÁRIO]') || m.texto.startsWith('[ROLAGEM DO MESTRE]'));
const nomeItem = (g: string | { nome: string }) => (typeof g === 'string' ? g : g.nome);

export default function Jogo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [c, setC] = useState<Campanha | null>();
  const [pensando, setPensando] = useState(false);
  const [erro, setErro] = useState<string>();
  const [entrada, setEntrada] = useState('');
  const [verFicha, setVerFicha] = useState(false);
  const [fase, setFase] = useState<Fase>('mestre');
  const lista = useRef<FlatList<Msg>>(null);
  const alturaHeader = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const [teclado, setTeclado] = useState(false);
  const enviando = useRef(false); // toque duplo não manda a mesma ação duas vezes

  // Edge-to-edge: a tela vai até atrás da barra do Android / indicador do iPhone. Com o teclado aberto, ele cobre essa faixa.
  useEffect(() => {
    const subs = [
      Keyboard.addListener('keyboardDidShow', () => setTeclado(true)),
      Keyboard.addListener('keyboardDidHide', () => setTeclado(false)),
    ];
    return () => subs.forEach((x) => x.remove());
  }, []);

  async function enviar(base: Campanha, msg?: Msg): Promise<void> {
    if (enviando.current) return;
    enviando.current = true;
    let atual: Campanha = msg ? { ...base, mensagens: [...base.mensagens, msg] } : base;
    let morreuAgora = false;
    setC(atual);
    setErro(undefined);
    setPensando(true);
    await salvarCampanha(atual);
    try {
      const { resposta: r, uso } = await jogar(atual, atual.mensagens, setFase);
      // Os dados dos monstros: o app rola sozinho, depois do que o Mestre decidiu, e mostra cada resultado.
      const { ficha, textos } = rolarDoMestre(aplicarResposta(atual.ficha, r, atual.sessaoZero.progressao ?? 'xp'), r.rolagens_mestre);
      const subiu = ficha.nivel > atual.ficha.nivel ? ficha.nivel : undefined;
      morreuAgora = !!ficha.morto && !atual.ficha.morto && !r.fim;
      atual = {
        ...atual,
        ficha,
        uso: somarUso(atual.uso, uso),
        fim: atual.fim || r.fim || ficha.morto,
        mensagens: [
          ...atual.mensagens,
          { de: 'mestre', resposta: r, ...(subiu ? { subiu } : {}) },
          ...textos.map((texto): Msg => ({ de: 'sistema', texto })),
        ],
      };
      setC(atual);
      await salvarCampanha(atual);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setPensando(false);
      enviando.current = false;
    }
    // Morreu pelo dano desta resposta: o Mestre ainda narra o fim, uma última vez.
    if (morreuAgora) return enviar(atual, { de: 'sistema', texto: `[MORTE] ${atual.ficha.nome} morreu.`, oculto: true });
  }

  useEffect(() => {
    lerCampanha(id).then((x) => {
      setC(x);
      if (x && !x.mensagens.length) enviar(x, { de: 'sistema', texto: '[INÍCIO]', oculto: true });
    });
    // Só ao abrir outra campanha: `enviar` muda a cada render e não deve recarregar a tela.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (c === undefined) return <View style={s.tela} />;
  if (c === null) return <View style={[s.tela, s.conteudo]}><Text style={s.corpo}>Campanha não encontrada.</Text></View>;

  const f = c.ficha;
  const porXp = (c.sessaoZero.progressao ?? 'xp') === 'xp';
  const proximo = xpProximo(f.nivel);
  const caido = f.pv === 0 && !f.morto && !f.morte?.estavel; // inconsciente: só pode rolar as salvaguardas
  const estado = f.morto ? ' (morto)' : f.pv > 0 ? '' : f.morte?.estavel ? ' (estável)' : ' (caído)';
  const ultima = c.mensagens.findLast((m) => !ehAviso(m));
  const pedido = ultima?.de === 'mestre' ? ultima.resposta.rolagem : undefined;
  const danoPendente = ultima?.de === 'sistema' ? ultima.dano : undefined; // o ataque acertou: rola o dano antes do Mestre
  const sugestoes = ultima?.de === 'mestre' && !pedido ? ultima.resposta.sugestoes : [];
  const visiveis = c.mensagens.filter((m) => !(m.de !== 'mestre' && m.oculto) || ehAviso(m));
  const falar = (texto: string) => {
    if (!texto.trim() || pensando || c.fim || caido || danoPendente) return;
    setEntrada('');
    enviar(c, { de: 'jogador', texto: texto.trim() });
  };

  // Mudanças no inventário são locais (sem IA). Largar deixa um aviso oculto que vai junto com a próxima ação.
  const salvarFicha = (ficha: Ficha) => {
    const novo: Campanha = { ...c, ficha };
    setC(novo);
    void salvarCampanha(novo);
  };
  // Ataque que acertou fica salvo só no aparelho; vai ao Mestre junto com o dano.
  const rolarPedido = (r: Rolagem) => {
    const { texto, dano } = resolverRolagem(f, r);
    if (!dano) return enviar(c, { de: 'sistema', texto });
    const novo: Campanha = { ...c, mensagens: [...c.mensagens, { de: 'sistema', texto, dano }] };
    setC(novo);
    void salvarCampanha(novo);
  };
  const rolarMorte = () => {
    const { ficha, texto } = salvarDaMorte(f);
    enviar({ ...c, ficha, fim: c.fim || ficha.morto }, { de: 'sistema', texto });
  };

  const mudarItens = (itens: Item[], largados: Item[] = []) => {
    const aviso: Msg[] = largados.length
      ? [{ de: 'sistema', oculto: true, texto: `[INVENTÁRIO] ${f.nome} largou: ${largados.map((l) => (l.qtd > 1 ? `${l.nome} ×${l.qtd}` : l.nome)).join(', ')}` }]
      : [];
    const novo: Campanha = { ...c, ficha: { ...f, itens }, mensagens: [...c.mensagens, ...aviso] };
    setC(novo);
    void salvarCampanha(novo);
  };

  return (
    <KeyboardAvoidingView style={s.tela} behavior="padding" keyboardVerticalOffset={alturaHeader}>
      <Stack.Screen
        options={{
          title: c.historia.titulo,
          headerRight: () => (
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <Pressable onPress={() => setVerFicha(true)} accessibilityLabel="Ver ficha"><Text style={{ color: C.ouro, fontSize: 16 }}>Ficha</Text></Pressable>
              <Pressable
                onPress={() => !pensando && !c.fim && enviar(c, { de: 'sistema', texto: '[X-CARD]', oculto: true })}
                accessibilityLabel="X-Card: mudar a cena">
                <Text style={{ color: C.vermelho, fontSize: 16, fontWeight: '800' }}>✕</Text>
              </Pressable>
            </View>
          ),
        }}
      />
      <Text style={[s.meta, { textAlign: 'center', paddingVertical: 6, borderBottomWidth: 1, borderColor: C.borda }]}>
        {f.nome} · Nv {f.nivel}{porXp ? ` · XP ${f.xp}${proximo ? `/${proximo}` : ''}` : ''} · PV {f.pv}/{f.pvMax}{estado} · CA {f.ca}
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
              {m.resposta.itens_ganhos?.length ? <Text style={[s.meta, { color: C.ouro }]}>+ {m.resposta.itens_ganhos.map(nomeItem).join(', ')}</Text> : null}
              {m.resposta.xp_ganho ? <Text style={[s.meta, { color: C.ouro }]}>✨ +{m.resposta.xp_ganho} XP</Text> : null}
              {m.subiu ? (
                <Text style={{ color: C.ouro, marginTop: 6 }}>
                  ⭐ Você subiu para o nível {m.subiu}!{f.aumentos ? ' Abra a Ficha para usar seu aumento de atributo.' : ''}
                </Text>
              ) : null}
            </View>
          ) : m.de === 'jogador' ? (
            <View style={{ alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: '#3b2f22', borderRadius: 12, padding: 12 }}>
              <Text style={s.corpo}>{m.texto}</Text>
            </View>
          ) : (
            <Text style={[s.meta, { textAlign: 'center', color: C.ouro }]}>
              {m.texto.startsWith('[INVENTÁRIO] ') ? `🎒 ${m.texto.slice(13)}` : `🎲 ${m.texto.replace(/^\[ROLAGEM( DO MESTRE)?\] /, '')}`}
            </Text>
          )
        }
      />

      <View style={{ padding: 12, paddingBottom: 12 + (teclado ? 0 : insets.bottom), gap: 8, borderTopWidth: 1, borderColor: C.borda }}>
        {pensando ? (
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <ActivityIndicator color={C.ouro} />
            <Text style={s.meta}>{TEXTO_FASE[fase]}</Text>
          </View>
        ) : erro ? (
          <View style={{ gap: 6 }}>
            <Text style={{ color: C.vermelho }}>{erro}</Text>
            <Botao titulo="Tentar de novo" secundario onPress={() => enviar(c)} />
          </View>
        ) : c.fim ? (
          <Text style={[s.meta, { color: C.ouro, textAlign: 'center' }]}>{f.morto ? `☠️ ${f.nome} morreu. ` : ''}Aventura concluída.</Text>
        ) : caido ? (
          <Botao
            titulo={`🎲 Salvaguarda contra a morte · ✓ ${f.morte?.sucessos ?? 0}/3 · ✗ ${f.morte?.falhas ?? 0}/3`}
            onPress={rolarMorte}
          />
        ) : danoPendente ? (
          <Botao
            titulo={`🎲 Rolar dano: ${danoPendente}`}
            onPress={() => enviar(c, { de: 'sistema', texto: resolverRolagem(f, { tipo: 'dano', dados: danoPendente, motivo: 'dano' }).texto })}
          />
        ) : pedido ? (
          <Botao titulo={`🎲 Rolar: ${pedido.motivo}`} onPress={() => rolarPedido(pedido)} />
        ) : sugestoes.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }} keyboardShouldPersistTaps="handled">
            {sugestoes.map((t) => <Chip key={t} label={t} onPress={() => falar(t)} />)}
          </ScrollView>
        ) : null}
        {c.fim || caido || danoPendente ? null : (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            style={[s.input, { flex: 1, maxHeight: 120 }]}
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
        )}
      </View>

      <Modal visible={verFicha} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setVerFicha(false)}>
        <FichaCompleta
          c={c} f={f} porXp={porXp} proximo={proximo} ocupado={pensando}
          mudarItens={mudarItens} salvarFicha={salvarFicha} fechar={() => setVerFicha(false)}
        />
      </Modal>
    </KeyboardAvoidingView>
  );
}

// `ocupado`: o Mestre está respondendo. Mexer na ficha agora se perderia quando a resposta chegar.
function FichaCompleta({ c, f, porXp, proximo, ocupado, mudarItens, salvarFicha, fechar }: {
  c: Campanha; f: Ficha; porXp: boolean; proximo?: number; ocupado: boolean; mudarItens: (itens: Item[], largados?: Item[]) => void;
  salvarFicha: (f: Ficha) => void; fechar: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [atr, setAtr] = useState<Atributo>();
  const [pontos, setPontos] = useState<Atributo[]>([]); // aumento de atributo em andamento (2 pontos)
  const valor = (a: Atributo) => f.atributos[a] + pontos.filter((p) => p === a).length;
  const confirmarAumento = () => {
    const n = aplicarAumento(f, pontos);
    if (n) salvarFicha(n);
    setPontos([]);
  };
  const [per, setPer] = useState<string>();
  return (
    <ScrollView style={s.tela} contentContainerStyle={[s.conteudo, { paddingBottom: 40 + insets.bottom }]}>
      <Text style={s.titulo}>{f.nome}</Text>
      <Text style={s.meta}>{f.especie} · {f.classe} · {f.antecedente} · Nível {f.nivel}</Text>
      <Text style={s.meta}>PV {f.pv}/{f.pvMax} · CA {f.ca} · Proficiência {sinal(proficiencia(f.nivel))}</Text>
      {porXp ? <Text style={s.meta}>XP {f.xp}{proximo ? ` / ${proximo} para o nível ${f.nivel + 1}` : ' (nível máximo)'}</Text> : null}
      {ocupado ? <Text style={[s.dica, { color: C.ouro }]}>Espere o Mestre responder para mexer na ficha.</Text> : null}
      <Secao titulo="Atributos">
        {f.aumentos ? (
          <Text style={[s.dica, { marginBottom: 6 }]}>
            Aumento de atributo ({f.aumentos}): ponha 2 pontos, +2 num atributo ou +1 em dois (máximo 20). Faltam {2 - pontos.length}.
          </Text>
        ) : null}
        {ATRIBUTOS.map((a) => (
          <View key={a} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable style={{ flex: 1 }} onPress={() => setAtr(atr === a ? undefined : a)} accessibilityRole="button">
              <Text style={[s.item, (atr === a || valor(a) > f.atributos[a]) && { color: C.ouro }]}>
                {NOME_ATRIBUTO[a]}: {valor(a)} ({sinal(mod(valor(a)))}) ⓘ
              </Text>
            </Pressable>
            {f.aumentos && !ocupado && pontos.length < 2 && valor(a) < 20 ? (
              <Pressable
                onPress={() => setPontos([...pontos, a])}
                style={s.chip}
                accessibilityRole="button"
                accessibilityLabel={`Mais 1 ponto em ${NOME_ATRIBUTO[a]}`}>
                <Text style={s.chipTexto}>+1</Text>
              </Pressable>
            ) : null}
          </View>
        ))}
        {atr ? <Text style={s.dica}>{DESCRICAO_ATRIBUTO[atr]}</Text> : null}
        {pontos.length ? (
          <View style={{ gap: 8, marginTop: 8 }}>
            <Botao titulo="Confirmar aumento" desabilitado={ocupado || pontos.length !== 2} onPress={confirmarAumento} />
            <Botao titulo="Desfazer" secundario onPress={() => setPontos([])} />
          </View>
        ) : null}
      </Secao>
      <Secao titulo="Perícias">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {f.pericias.map((p) => <Chip key={p} label={p} ativo={per === p} onPress={() => setPer(per === p ? undefined : p)} />)}
        </View>
        {per ? <Text style={s.dica}>{per}{PERICIAS[per] ? ` (${PERICIAS[per]})` : ''}: {DESCRICAO_PERICIA[per] ?? ''} Você soma {sinal(proficiencia(f.nivel))} de proficiência.</Text> : null}
      </Secao>
      <Secao titulo="Inventário">
        <Inventario f={f} mudar={mudarItens} ocupado={ocupado} />
        <View style={{ marginTop: 8 }}><Ajuda t="inventario" rotulo="Como funciona" /></View>
      </Secao>
      {f.magias.length ? <Secao titulo="Magias"><Text style={s.item}>{f.magias.join(', ')}</Text></Secao> : null}
      <Secao titulo="Sessão zero">
        <Text style={s.item}>Linhas: {c.sessaoZero.linhas || 'nenhuma'}</Text>
        <Text style={s.item}>Véus: {c.sessaoZero.veus || 'nenhum'}</Text>
        <Text style={s.item}>Progressão: {porXp ? 'XP' : 'marcos'}</Text>
      </Secao>
      <Secao titulo="Custo desta partida">
        <Custo uso={c.uso} />
      </Secao>
      <Botao titulo="Fechar" secundario onPress={fechar} />
    </ScrollView>
  );
}

function Barra({ fracao }: { fracao: number }) {
  return (
    <View style={{ height: 6, borderRadius: 3, backgroundColor: C.borda, overflow: 'hidden' }}>
      <View style={{ width: `${Math.min(100, fracao * 100)}%`, height: '100%', backgroundColor: fracao > 1 ? C.vermelho : C.ouro }} />
    </View>
  );
}

function confirmar(titulo: string, msg: string, faz: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${titulo}\n\n${msg}`)) faz();
    return;
  }
  Alert.alert(titulo, msg, [{ text: 'Cancelar', style: 'cancel' }, { text: 'Largar', style: 'destructive', onPress: faz }]);
}

function Custo({ uso }: { uso?: Uso }) {
  if (!uso) return <Text style={s.meta}>Ainda sem medição (partidas antigas só contam daqui para frente).</Text>;
  const mil = (n: number) => `${(n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`;
  const pctCache = uso.entrada ? Math.round((uso.cache / uso.entrada) * 100) : 0;
  return (
    <View style={{ gap: 4 }}>
      <Text style={s.item}>≈ US$ {uso.usd.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}{uso.semPreco ? ' (sem o modelo digitado)' : ''}</Text>
      <Text style={s.meta}>{uso.chamadas} chamadas ao Gemini · entrada {mil(uso.entrada)} tokens ({pctCache}% do cache) · saída {mil(uso.saida)}</Text>
      <Text style={s.meta}>Estimativa pelos preços do plano pago. Não inclui o Jev nem a criação de histórias.</Text>
    </View>
  );
}

function Inventario({ f, mudar, ocupado }: { f: Ficha; mudar: (itens: Item[], largados?: Item[]) => void; ocupado: boolean }) {
  const [aberto, setAberto] = useState<string>();
  const recs = recipientes(f.itens);
  const total = pesoTotal(f.itens);
  const max = cargaMaxima(f.atributos.FOR);
  const grupos = [{ id: 'corpo', nome: 'No corpo (equipado)', capacidade: 0 }, ...recs.map((r) => ({ id: r.id, nome: r.nome, capacidade: r.capacidade ?? 0 }))];
  const fazer = (itens: Item[], largados?: Item[]) => { setAberto(undefined); mudar(itens, largados); };

  const pedirLargar = (i: Item) => {
    const dentro = f.itens.filter((x) => x.local === i.id);
    confirmar(
      `Largar ${i.nome}?`,
      `${dentro.length ? `Vai junto o que está dentro: ${dentro.map((d) => d.nome).join(', ')}. ` : ''}O Mestre fica sabendo na sua próxima ação.`,
      () => { const r = largar(f.itens, i.id); fazer(r.itens, r.largados); },
    );
  };

  return (
    <View style={{ gap: 14 }}>
      <Text style={[s.meta, total > max && { color: C.vermelho }]}>
        Carga {kg(total)} / {kg(max)} (FOR {f.atributos.FOR} × 7,5){total > max ? ' · acima do limite' : ''}
      </Text>
      {grupos.map((g) => {
        const itens = f.itens.filter((i) => i.local === g.id);
        const carga = cargaNo(f.itens, g.id);
        return (
          <View key={g.id} style={{ gap: 6 }}>
            <Text style={s.rotulo}>{g.nome}{g.capacidade ? ` · ${kg(carga)} / ${kg(g.capacidade)}` : ''}</Text>
            {g.capacidade ? <Barra fracao={carga / g.capacidade} /> : null}
            {itens.length ? null : <Text style={s.meta}>Vazio</Text>}
            {itens.map((i) => (
              <View key={i.id}>
                <Pressable
                  onPress={() => setAberto(aberto === i.id ? undefined : i.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`${i.nome}, ${kg(pesoDe(i))}`}
                  style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 }}>
                  <Text style={[s.item, { flex: 1 }, aberto === i.id && { color: C.ouro }]}>{i.nome}{i.qtd > 1 ? ` ×${i.qtd}` : ''}</Text>
                  <Text style={s.meta}>{kg(pesoDe(i))}</Text>
                </Pressable>
                {aberto === i.id && !ocupado ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center', paddingBottom: 6 }}>
                    {i.local !== 'corpo' ? <Chip label="Equipar" onPress={() => fazer(mover(f.itens, i.id, 'corpo'))} /> : null}
                    {i.capacidade ? null : recs.filter((r) => r.id !== i.local).map((r) =>
                      cabe(f.itens, i, r.id)
                        ? <Chip key={r.id} label={`Guardar em ${r.nome}`} onPress={() => fazer(mover(f.itens, i.id, r.id))} />
                        : <Text key={r.id} style={s.meta}>{r.nome}: não cabe</Text>)}
                    <Pressable onPress={() => pedirLargar(i)} style={[s.chip, { borderColor: C.vermelho }]} accessibilityRole="button">
                      <Text style={[s.chipTexto, { color: C.vermelho }]}>Largar</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}
