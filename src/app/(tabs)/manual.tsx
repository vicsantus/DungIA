import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GRUPOS, TOPICOS } from '@/manual';
import { C, s } from '@/ui';

// Manual do jogador: grupos e tópicos em sanfona (toque no título para abrir).
export default function Manual() {
  const [grupo, setGrupo] = useState<string | undefined>(GRUPOS[0]);
  const [aberto, setAberto] = useState<string>();
  return (
    <SafeAreaView style={s.tela} edges={['top']}>
      <ScrollView contentContainerStyle={s.conteudo}>
        <Text style={s.titulo}>Manual</Text>
        <Text style={s.meta}>Como jogar, o que cada coisa faz e para que serve cada escolha.</Text>
        {GRUPOS.map((g) => (
          <View key={g} style={s.cartao}>
            <Pressable onPress={() => setGrupo(grupo === g ? undefined : g)} accessibilityRole="button" accessibilityState={{ expanded: grupo === g }}>
              <Text style={[s.secao, { marginBottom: 0 }]}>{grupo === g ? '▾' : '▸'} {g}</Text>
            </Pressable>
            {grupo === g
              ? TOPICOS.filter((t) => t.grupo === g).map((t) => (
                  <View key={t.id} style={{ marginTop: 10 }}>
                    <Pressable onPress={() => setAberto(aberto === t.id ? undefined : t.id)} accessibilityRole="button" accessibilityState={{ expanded: aberto === t.id }}>
                      <Text style={[s.subtitulo, { fontSize: 15 }, aberto === t.id && { color: C.ouro }]}>{t.titulo}</Text>
                    </Pressable>
                    {aberto === t.id ? <Text style={[s.corpo, { marginTop: 6 }]}>{t.texto}</Text> : null}
                  </View>
                ))
              : null}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
