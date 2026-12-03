import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Historia } from '@/historias';
import { criarHistoria } from '@/mestre';
import {
  type Cenario, CENARIOS, type Classe, DESCRICAO_CENARIO, DESCRICAO_CLASSE, DESCRICAO_ESPECIE, DESCRICAO_PILAR, type Especie, ESPECIES,
  NOME_PILAR, NOMES_CLASSES, type Pilar, PILARES, type Tom, TONS,
} from '@/regras';
import { salvarCustom } from '@/store';
import { Botao, C, Escolha, HistoriaDetalhe, s } from '@/ui';

const NIVEIS = ['1', '3', '5', '8', '11', '15', '20'] as const;

export default function Criar() {
  const [cenario, setCenario] = useState<Cenario>();
  const [tom, setTom] = useState<Tom>();
  const [pilar, setPilar] = useState<Pilar>();
  const [especie, setEspecie] = useState<Especie>();
  const [classe, setClasse] = useState<Classe>();
  const [nivel, setNivel] = useState<(typeof NIVEIS)[number]>();
  const [premissa, setPremissa] = useState('');
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string>();
  const [previa, setPrevia] = useState<Historia>();

  const ia = (v?: string) => v ?? 'a IA escolhe';
  const gerar = async () => {
    setGerando(true);
    setErro(undefined);
    try {
      setPrevia(await criarHistoria(
        `Crie uma aventura com:
- Cenário: ${ia(cenario)}
- Tom: ${ia(tom)}
- Pilar principal (peso 3): ${pilar ? NOME_PILAR[pilar] : 'a IA escolhe'}
- Espécie do personagem: ${ia(especie)}
- Classe do personagem: ${ia(classe)}
- Nível inicial: ${nivel ?? 'a IA escolhe (de preferência 1 a 5)'}
- Ideia do jogador: ${premissa.trim() || 'nenhuma, surpreenda dentro do GUIA'}`,
      ));
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setGerando(false);
    }
  };

  const salvar = async () => {
    if (!previa) return;
    await salvarCustom(previa);
    setPrevia(undefined);
    router.push({ pathname: '/historia/[id]', params: { id: previa.id } });
  };

  return (
    <SafeAreaView style={s.tela} edges={['top']}>
      {/* Android edge-to-edge: a janela não encolhe com o teclado; o padding abre espaço para rolar até o campo. */}
      <KeyboardAvoidingView style={s.tela} behavior={Platform.OS === 'android' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.conteudo} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        {previa ? (
          <>
            <HistoriaDetalhe h={previa} />
            <Botao titulo="Salvar e escolher personagem" onPress={salvar} />
            <Botao titulo={gerando ? 'Criando…' : 'Refazer'} secundario desabilitado={gerando} onPress={gerar} />
            <Botao titulo="Voltar ao formulário" secundario onPress={() => setPrevia(undefined)} />
          </>
        ) : (
          <>
            <Text style={s.titulo}>Crie sua história</Text>
            <Text style={s.meta}>O Mestre monta a aventura com você, sempre dentro do Guia. Deixe em branco o que quiser que a IA escolha.</Text>
            <Escolha titulo="Cenário" opcoes={CENARIOS} valor={cenario} onChange={setCenario} info={(c) => DESCRICAO_CENARIO[c]} />
            <Escolha titulo="Tom" opcoes={TONS} valor={tom} onChange={setTom} />
            <Escolha titulo="Estilo de jogo" opcoes={PILARES} valor={pilar} onChange={setPilar} rotulo={(p) => NOME_PILAR[p]} info={(p) => DESCRICAO_PILAR[p]} />
            <Escolha titulo="Espécie" opcoes={ESPECIES} valor={especie} onChange={setEspecie} info={(e) => DESCRICAO_ESPECIE[e]} />
            <Escolha titulo="Classe" opcoes={NOMES_CLASSES} valor={classe} onChange={setClasse} info={(c) => DESCRICAO_CLASSE[c]} />
            <Escolha titulo="Nível inicial" opcoes={NIVEIS} valor={nivel} onChange={setNivel} />
            <Text style={s.rotulo}>Sua ideia</Text>
            <TextInput
              style={[s.input, { minHeight: 100, textAlignVertical: 'top' }]}
              placeholder="Ex.: uma bardo tiefling que precisa recuperar o alaúde roubado por um Zhentarim em Portal de Baldur"
              placeholderTextColor={C.apagado}
              value={premissa}
              onChangeText={setPremissa}
              multiline
              maxLength={600}
            />
            {erro ? <Text style={{ color: C.vermelho }}>{erro}</Text> : null}
            {gerando ? (
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator color={C.ouro} />
                <Text style={s.meta}>O Mestre está preparando a aventura…</Text>
              </View>
            ) : (
              <Botao titulo="Criar com o Mestre" onPress={gerar} />
            )}
          </>
        )}
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
