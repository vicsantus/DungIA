import { router, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { mod, pvMaximo, rolar4d6, sinal, sugerirAtributos } from '@/dados';
import { HISTORIAS, type Historia } from '@/historias';
import { criarItens } from '@/itens';
import { TEMAS_SENSIVEIS } from '@/manual';
import {
  ARRANJO_PADRAO, type Atributo, ATRIBUTOS, aumentosAte, DESCRICAO_ATRIBUTO, type Ficha, NOME_ATRIBUTO, type Progressao, xpMinimo,
} from '@/regras';
import { lerCustom, salvarCampanha } from '@/store';
import { Ajuda, Botao, C, CampoComOpcoes, Chip, Escolha, HistoriaDetalhe, s, Secao } from '@/ui';

const TEMAS = Object.keys(TEMAS_SENSIVEIS);
const PROGRESSOES: Progressao[] = ['xp', 'marco'];

const rolarSeis = () => Array.from({ length: 6 }, () => rolar4d6());

export default function HistoriaTela() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [h, setH] = useState<Historia | null | undefined>(() => HISTORIAS.find((x) => x.id === id));

  useEffect(() => { if (!h) lerCustom(id).then(setH); }, [id, h]);

  if (h === undefined) return <View style={s.tela} />;
  if (h === null) return <View style={[s.tela, s.conteudo]}><Text style={s.corpo}>História não encontrada.</Text></View>;
  return <Preparar h={h} />;
}

function Preparar({ h }: { h: Historia }) {
  const p = h.personagem;
  const [nome, setNome] = useState('');
  const [metodo, setMetodo] = useState<'arranjo' | 'rolagem'>('arranjo');
  const [base, setBase] = useState(() => sugerirAtributos(ARRANJO_PADRAO, p.classe));
  const [sel, setSel] = useState<Atributo>();
  const [info, setInfo] = useState<Atributo>();
  const [linhas, setLinhas] = useState<string[]>([]);
  const [veus, setVeus] = useState<string[]>([]);
  const [progressao, setProgressao] = useState<Progressao>('xp');
  const [criando, setCriando] = useState(false); // toque duplo não cria duas partidas
  const insets = useSafeAreaInsets();
  const alturaHeader = useHeaderHeight();

  const escolherMetodo = (m: typeof metodo) => {
    setMetodo(m);
    setBase(sugerirAtributos(m === 'arranjo' ? ARRANJO_PADRAO : rolarSeis(), p.classe));
  };

  // Toque em dois atributos para trocar os valores entre eles.
  const tocar = (a: Atributo) => {
    setInfo(a);
    if (!sel) return setSel(a);
    if (sel !== a) setBase((b) => ({ ...b, [sel]: b[a], [a]: b[sel] }));
    setSel(undefined);
  };

  const final = (a: Atributo) => Math.min(20, base[a] + (p.bonus[0] === a ? 2 : 0) + (p.bonus[1] === a ? 1 : 0));

  const comecar = async () => {
    if (criando) return;
    setCriando(true);
    const atributos = Object.fromEntries(ATRIBUTOS.map((a) => [a, final(a)])) as Record<Atributo, number>;
    const pvMax = pvMaximo(p.classe, h.nivel, atributos.CON);
    const ficha: Ficha = {
      nome: nome.trim(), especie: p.especie, classe: p.classe, antecedente: p.antecedente, nivel: h.nivel, xp: xpMinimo(h.nivel),
      atributos, pvMax, pv: pvMax, ca: p.ca, pericias: p.pericias, itens: criarItens(p.equipamento), magias: p.magias ?? [],
      aumentos: aumentosAte(p.classe, h.nivel), // começa no nível 4+: os aumentos ficam para usar na Ficha
    };
    const id = `${Date.now()}`;
    const sessaoZero = { linhas: linhas.join(', '), veus: veus.join(', '), progressao };
    try {
      await salvarCampanha({ id, historia: h, ficha, sessaoZero, mensagens: [], atualizada: Date.now() });
      router.replace({ pathname: '/jogo/[id]', params: { id } });
    } finally {
      setCriando(false);
    }
  };

  return (
    // Android edge-to-edge: a janela não encolhe com o teclado; o padding abre espaço para rolar até o campo.
    <KeyboardAvoidingView style={s.tela} behavior={Platform.OS === 'android' ? 'padding' : undefined} keyboardVerticalOffset={alturaHeader}>
    <ScrollView style={s.tela} contentContainerStyle={[s.conteudo, { paddingBottom: 40 + insets.bottom }]} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <HistoriaDetalhe h={h} />

      <Secao titulo="Sessão zero">
        <Text style={s.meta}>Combine antes de jogar o que entra na história. Nada é obrigatório.</Text>
        <Ajuda t="sessao-zero" />

        <Text style={[s.rotulo, { marginTop: 16 }]}>Linhas · nunca aparecem</Text>
        <CampoComOpcoes opcoes={TEMAS} valor={linhas} onChange={setLinhas} placeholder="Outra linha…" />
        <View style={{ marginTop: 6 }}><Ajuda t="linhas" /></View>

        <Text style={[s.rotulo, { marginTop: 16 }]}>Véus · só fora de cena</Text>
        <CampoComOpcoes opcoes={TEMAS} valor={veus} onChange={setVeus} placeholder="Outro véu…" />
        <View style={{ marginTop: 6, gap: 6 }}>
          <Ajuda t="veus" />
          <Ajuda t="temas" rotulo="O que cada tema cobre" />
        </View>

        <View style={{ marginTop: 16 }}>
          <Escolha
            titulo="Progressão"
            opcoes={PROGRESSOES}
            valor={progressao}
            onChange={(v) => setProgressao(v ?? progressao)}
            rotulo={(v) => (v === 'xp' ? 'XP: luta, exploração e objetivos' : 'Marcos: por capítulo')}
          />
          <Ajuda t="progressao" />
        </View>

        <Text style={[s.meta, { marginTop: 16 }]}>Durante o jogo, o ✕ no topo da mesa muda a cena na hora.</Text>
        <Ajuda t="x-card" />
      </Secao>

      <Secao titulo="Nome do personagem">
        <TextInput style={s.input} placeholder={`Nome do seu ${p.especie.toLowerCase()}`} placeholderTextColor={C.apagado} value={nome} onChangeText={setNome} maxLength={40} />
      </Secao>

      <Secao titulo="Atributos">
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
          <Chip label="Arranjo padrão" ativo={metodo === 'arranjo'} onPress={() => escolherMetodo('arranjo')} />
          <Chip label={metodo === 'rolagem' ? 'Rolar de novo 🎲' : 'Rolar 4d6'} ativo={metodo === 'rolagem'} onPress={() => escolherMetodo('rolagem')} />
        </View>
        <Text style={[s.meta, { marginBottom: 8 }]}>
          Toque num atributo para ver o que ele faz; toque em dois para trocar os valores. Antecedente: +2 {p.bonus[0]}, +1 {p.bonus[1]}.
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {ATRIBUTOS.map((a) => (
            <Pressable
              key={a}
              onPress={() => tocar(a)}
              accessibilityLabel={`${NOME_ATRIBUTO[a]} ${final(a)}`}
              style={[s.cartao, { width: '31%', alignItems: 'center', padding: 10 }, sel === a && { borderColor: C.ouro }]}>
              <Text style={s.meta}>{a}</Text>
              <Text style={[s.titulo, { fontSize: 22 }]}>{final(a)}</Text>
              <Text style={{ color: C.ouro }}>{sinal(mod(final(a)))}</Text>
            </Pressable>
          ))}
        </View>
        {info ? (
          <Text style={s.dica}>
            {NOME_ATRIBUTO[info]} ({info}) {final(info)} ({sinal(mod(final(info)))}): {DESCRICAO_ATRIBUTO[info]}
          </Text>
        ) : null}
        <Text style={[s.meta, { marginTop: 8 }]}>
          PV {pvMaximo(p.classe, h.nivel, final('CON'))} · CA {p.ca} · Nível {h.nivel}
        </Text>
        <View style={{ marginTop: 6 }}><Ajuda t="atributos" rotulo="Como funcionam os atributos" /></View>
      </Secao>

      <Botao titulo={nome.trim() ? `Começar como ${nome.trim()}` : 'Dê um nome ao personagem'} desabilitado={!nome.trim() || criando} onPress={comecar} />
    </ScrollView>
    </KeyboardAvoidingView>
  );
}
