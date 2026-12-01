import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Historia } from '@/historias';
import { apagarCampanha, apagarCustom, type Campanha, listarCampanhas, listarCustom } from '@/store';
import { C, s, Secao } from '@/ui';

export default function Aventuras() {
  const [campanhas, setCampanhas] = useState<Campanha[]>([]);
  const [custom, setCustom] = useState<Historia[]>([]);
  const carregar = useCallback(() => {
    listarCampanhas().then(setCampanhas);
    listarCustom().then(setCustom);
  }, []);
  useFocusEffect(carregar);

  const confirmar = (texto: string, apagar: () => Promise<void>) =>
    Alert.alert('Apagar?', `${texto}\nIsso não pode ser desfeito.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Apagar', style: 'destructive', onPress: () => apagar().then(carregar) },
    ]);

  return (
    <SafeAreaView style={s.tela} edges={['top']}>
      <ScrollView contentContainerStyle={s.conteudo}>
        <Text style={s.titulo}>Suas aventuras</Text>
        {campanhas.length ? null : <Text style={s.meta}>Nenhuma partida ainda. Escolha uma história em Explorar.</Text>}
        {campanhas.map((c) => (
          <Pressable
            key={c.id}
            style={s.cartao}
            onPress={() => router.push({ pathname: '/jogo/[id]', params: { id: c.id } })}
            onLongPress={() => confirmar(`A partida de ${c.ficha.nome} em "${c.historia.titulo}".`, () => apagarCampanha(c.id))}>
            <Text style={s.subtitulo}>{c.historia.titulo}</Text>
            <Text style={[s.meta, { color: C.ouro }]}>
              {c.ficha.nome} · {c.ficha.especie} {c.ficha.classe} · Nv {c.ficha.nivel} · PV {c.ficha.pv}/{c.ficha.pvMax}
            </Text>
            <Text style={s.meta}>
              {c.fim ? 'Concluída' : 'Em andamento'} · {new Date(c.atualizada).toLocaleDateString('pt-BR')}
            </Text>
          </Pressable>
        ))}
        {custom.length ? (
          <Secao titulo="Histórias que você criou">
            {custom.map((h) => (
              <Pressable
                key={h.id}
                onPress={() => router.push({ pathname: '/historia/[id]', params: { id: h.id } })}
                onLongPress={() => confirmar(`A história "${h.titulo}". Partidas já começadas continuam.`, () => apagarCustom(h.id))}
                style={{ paddingVertical: 6 }}>
                <Text style={s.corpo}>{h.titulo}</Text>
                <Text style={s.meta}>{h.cenario} · {h.personagem.especie} {h.personagem.classe}</Text>
              </Pressable>
            ))}
          </Secao>
        ) : null}
        <Text style={s.meta}>Segure um item para apagar.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
