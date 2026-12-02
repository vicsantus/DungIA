import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { type Faixa, FAIXAS, type Filtro, filtrar, HISTORIAS, type Historia } from '@/historias';
import {
  CENARIOS, DESCRICAO_CENARIO, DESCRICAO_CLASSE, DESCRICAO_ESPECIE, DESCRICAO_PILAR, ESPECIES, NOME_PILAR, NOMES_CLASSES, PILARES, TONS,
} from '@/regras';
import { listarCustom } from '@/store';
import { C, Chip, Escolha, Pilares, s } from '@/ui';

export default function Explorar() {
  const [f, setF] = useState<Filtro>({});
  const [mais, setMais] = useState(false);
  const [custom, setCustom] = useState<Historia[]>([]);

  useFocusEffect(useCallback(() => { listarCustom().then(setCustom); }, []));

  const lista = useMemo(() => filtrar([...custom, ...HISTORIAS], f), [custom, f]);
  const mudar = <K extends keyof Filtro>(k: K) => (v?: Filtro[K]) => setF((x) => ({ ...x, [k]: v }));
  const ativos = Object.values(f).filter(Boolean).length;

  return (
    <SafeAreaView style={s.tela} edges={['top']}>
      <FlatList
        data={lista}
        keyExtractor={(h) => h.id}
        contentContainerStyle={s.conteudo}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View>
            <Text style={s.titulo}>Que aventura você procura?</Text>
            <TextInput
              style={[s.input, { marginVertical: 12 }]}
              placeholder="Buscar: dragão, Águas Profundas, vampiro…"
              placeholderTextColor={C.apagado}
              value={f.texto ?? ''}
              onChangeText={mudar('texto')}
            />
            <Escolha titulo="Estilo de jogo" opcoes={PILARES} valor={f.pilar} onChange={mudar('pilar')} rotulo={(p) => NOME_PILAR[p]} info={(p) => DESCRICAO_PILAR[p]} />
            <Escolha titulo="Classe" opcoes={NOMES_CLASSES} valor={f.classe} onChange={mudar('classe')} info={(c) => DESCRICAO_CLASSE[c]} />
            {mais ? (
              <>
                <Escolha titulo="Espécie" opcoes={ESPECIES} valor={f.especie} onChange={mudar('especie')} info={(e) => DESCRICAO_ESPECIE[e]} />
                <Escolha titulo="Cenário" opcoes={CENARIOS} valor={f.cenario} onChange={mudar('cenario')} info={(c) => DESCRICAO_CENARIO[c]} />
                <Escolha titulo="Tom" opcoes={TONS} valor={f.tom} onChange={mudar('tom')} />
                <Escolha titulo="Nível" opcoes={Object.keys(FAIXAS) as Faixa[]} valor={f.faixa} onChange={mudar('faixa')} rotulo={(k) => FAIXAS[k][0]} />
              </>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 4 }}>
              <Chip label={mais ? 'Menos filtros' : 'Mais filtros'} onPress={() => setMais(!mais)} />
              {ativos ? <Chip label="Limpar" onPress={() => setF({})} /> : null}
              <Text style={s.meta}>{lista.length} histórias</Text>
            </View>
          </View>
        }
        ListEmptyComponent={<Text style={s.meta}>Nenhuma história com esses filtros. Que tal criar uma na aba Criar?</Text>}
        renderItem={({ item: h }) => (
          <Pressable style={s.cartao} onPress={() => router.push({ pathname: '/historia/[id]', params: { id: h.id } })}>
            <Text style={s.subtitulo}>{h.titulo}</Text>
            <Text style={s.meta}>{h.cenario} · {h.local}</Text>
            <Text style={[s.meta, { color: C.ouro }]}>
              {h.personagem.especie} · {h.personagem.classe} · nível {h.nivel} · {h.tom}{h.custom ? ' · sua' : ''}
            </Text>
            <Text style={[s.item, { marginVertical: 6 }]} numberOfLines={3}>{h.sinopse}</Text>
            <Pilares h={h} />
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}
