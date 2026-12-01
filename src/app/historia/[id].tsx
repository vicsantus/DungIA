import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { mod, pvMaximo, rolar4d6, sinal, sugerirAtributos } from '@/dados';
import { HISTORIAS, type Historia } from '@/historias';
import { ARRANJO_PADRAO, type Atributo, ATRIBUTOS, type Ficha, NOME_ATRIBUTO } from '@/regras';
import { lerCustom, salvarCampanha } from '@/store';
import { Botao, C, Chip, HistoriaDetalhe, s, Secao } from '@/ui';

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
  const [linhas, setLinhas] = useState('');
  const [veus, setVeus] = useState('');

  const escolherMetodo = (m: typeof metodo) => {
    setMetodo(m);
    setBase(sugerirAtributos(m === 'arranjo' ? ARRANJO_PADRAO : rolarSeis(), p.classe));
  };

  // Toque em dois atributos para trocar os valores entre eles.
  const tocar = (a: Atributo) => {
    if (!sel) return setSel(a);
    if (sel !== a) setBase((b) => ({ ...b, [sel]: b[a], [a]: b[sel] }));
    setSel(undefined);
  };

  const final = (a: Atributo) => Math.min(20, base[a] + (p.bonus[0] === a ? 2 : 0) + (p.bonus[1] === a ? 1 : 0));

  const comecar = async () => {
    const atributos = Object.fromEntries(ATRIBUTOS.map((a) => [a, final(a)])) as Record<Atributo, number>;
    const pvMax = pvMaximo(p.classe, h.nivel, atributos.CON);
    const ficha: Ficha = {
      nome: nome.trim(), especie: p.especie, classe: p.classe, antecedente: p.antecedente, nivel: h.nivel,
      atributos, pvMax, pv: pvMax, ca: p.ca, pericias: p.pericias, equipamento: p.equipamento, magias: p.magias ?? [],
    };
    const id = `${Date.now()}`;
    await salvarCampanha({ id, historia: h, ficha, sessaoZero: { linhas, veus }, mensagens: [], atualizada: Date.now() });
    router.replace({ pathname: '/jogo/[id]', params: { id } });
  };

  return (
    <ScrollView style={s.tela} contentContainerStyle={s.conteudo} keyboardShouldPersistTaps="handled">
      <HistoriaDetalhe h={h} />

      <Secao titulo="Sessão zero">
        <Text style={[s.meta, { marginBottom: 8 }]}>
          Linhas são conteúdos que nunca aparecem. Véus acontecem fora de cena. Durante o jogo, o botão X muda a cena na hora.
        </Text>
        <TextInput style={s.input} placeholder="Linhas (ex.: aranhas, tortura)" placeholderTextColor={C.apagado} value={linhas} onChangeText={setLinhas} />
        <TextInput style={[s.input, { marginTop: 8 }]} placeholder="Véus (ex.: morte de animais)" placeholderTextColor={C.apagado} value={veus} onChangeText={setVeus} />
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
          Toque em dois atributos para trocar os valores. Antecedente: +2 {p.bonus[0]}, +1 {p.bonus[1]}.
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
        <Text style={[s.meta, { marginTop: 8 }]}>
          PV {pvMaximo(p.classe, h.nivel, final('CON'))} · CA {p.ca} · Nível {h.nivel}
        </Text>
      </Secao>

      <Botao titulo={nome.trim() ? `Começar como ${nome.trim()}` : 'Dê um nome ao personagem'} desabilitado={!nome.trim()} onPress={comecar} />
    </ScrollView>
  );
}
