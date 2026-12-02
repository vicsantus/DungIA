import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import type { Historia } from './historias';
import { topico } from './manual';
import { NOME_PILAR, PILARES } from './regras';

export const C = {
  fundo: '#14110f',
  cartao: '#221c17',
  borda: '#3a3029',
  texto: '#efe6d8',
  apagado: '#a89a86',
  ouro: '#d4a24c',
  vermelho: '#c0503f',
  verde: '#6fa86a',
};

export function Chip({ label, ativo, onPress }: { label: string; ativo?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, ativo && s.chipAtivo]}>
      <Text style={[s.chipTexto, ativo && { color: C.fundo }]}>{label}</Text>
    </Pressable>
  );
}

// Linha horizontal de chips de escolha única; tocar de novo desmarca. Com `info`, explica a opção marcada.
export function Escolha<T extends string>({ titulo, opcoes, valor, onChange, rotulo, info }: {
  titulo?: string; opcoes: readonly T[]; valor?: T; onChange: (v?: T) => void; rotulo?: (v: T) => string;
  info?: (v: T) => string | undefined;
}) {
  const explicacao = valor && info?.(valor);
  return (
    <View style={{ marginBottom: 10 }}>
      {titulo ? <Text style={s.rotulo}>{titulo}</Text> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {opcoes.map((o) => (
          <Chip key={o} label={rotulo ? rotulo(o) : o} ativo={valor === o} onPress={() => onChange(valor === o ? undefined : o)} />
        ))}
      </ScrollView>
      {explicacao ? <Text style={s.dica}>{explicacao}</Text> : null}
    </View>
  );
}

// "ⓘ O que é?": abre ali mesmo o texto do tópico do Manual, sem sair da tela.
export function Ajuda({ t, rotulo = 'O que é?' }: { t: string; rotulo?: string }) {
  const [aberto, setAberto] = useState(false);
  const tp = topico(t);
  if (!tp) return null;
  return (
    <View>
      <Pressable onPress={() => setAberto(!aberto)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${rotulo}: ${tp.titulo}`}>
        <Text style={{ color: C.ouro, fontSize: 13 }}>ⓘ {rotulo}</Text>
      </Pressable>
      {aberto ? <Text style={s.dica}>{tp.texto}</Text> : null}
    </View>
  );
}

// Chips + "Outro…" para escrever um valor próprio (vira chip também). Várias escolhas, ou só uma com `unico`.
export function CampoComOpcoes({ opcoes, valor, onChange, placeholder = 'Outro…', unico, rotulo, info }: {
  opcoes: readonly string[]; valor: string[]; onChange: (v: string[]) => void; placeholder?: string;
  unico?: boolean; rotulo?: (v: string) => string; info?: (v: string) => string | undefined;
}) {
  const [outro, setOutro] = useState('');
  const todas = [...opcoes, ...valor.filter((v) => !opcoes.includes(v))];
  const alternar = (o: string) =>
    onChange(unico ? [o] : valor.includes(o) ? valor.filter((v) => v !== o) : [...valor, o]);
  const adicionar = () => {
    const t = outro.trim();
    if (t && !valor.includes(t)) onChange(unico ? [t] : [...valor, t]);
    setOutro('');
  };
  const explicacao = unico && valor[0] ? info?.(valor[0]) : undefined;
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {todas.map((o) => <Chip key={o} label={rotulo ? rotulo(o) : o} ativo={valor.includes(o)} onPress={() => alternar(o)} />)}
      </View>
      {explicacao ? <Text style={s.dica}>{explicacao}</Text> : null}
      <TextInput
        style={s.input}
        placeholder={placeholder}
        placeholderTextColor={C.apagado}
        value={outro}
        onChangeText={setOutro}
        onSubmitEditing={adicionar}
        onBlur={adicionar}
        returnKeyType="done"
      />
    </View>
  );
}

export function Botao({ titulo, onPress, desabilitado, secundario }: {
  titulo: string; onPress: () => void; desabilitado?: boolean; secundario?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={desabilitado}
      style={[s.botao, secundario && s.botaoSec, desabilitado && { opacity: 0.4 }]}>
      <Text style={[s.botaoTexto, secundario && { color: C.ouro }]}>{titulo}</Text>
    </Pressable>
  );
}

export function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <View style={s.cartao}>
      <Text style={s.secao}>{titulo}</Text>
      {children}
    </View>
  );
}

const ICONE_PILAR = { combate: '⚔️', exploracao: '🧭', social: '💬' } as const;

export function Pilares({ h }: { h: Historia }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {PILARES.map((p) => (
        <Text key={p} style={{ color: h.pilares[p] >= 3 ? C.ouro : C.apagado, fontSize: 12 }} accessibilityLabel={`${NOME_PILAR[p]}: ${h.pilares[p]} de 3`}>
          {ICONE_PILAR[p]} {'●'.repeat(h.pilares[p])}{'○'.repeat(Math.max(0, 3 - h.pilares[p]))}
        </Text>
      ))}
    </View>
  );
}

const Item = ({ children }: { children: ReactNode }) => <Text style={s.item}>• {children}</Text>;

// Ficha da história mostrada ao jogador (sem spoilers: segredos, frente e dilema ficam com o Mestre).
export function HistoriaDetalhe({ h }: { h: Historia }) {
  const p = h.personagem;
  return (
    <View style={{ gap: 12 }}>
      <View>
        <Text style={s.titulo}>{h.titulo}</Text>
        <Text style={s.meta}>{h.cenario} · {h.local}</Text>
        <Text style={s.meta}>Tom {h.tom} · Nível {h.nivel}{h.custom ? ' · criada por você' : ''}</Text>
        <View style={{ marginTop: 6 }}><Pilares h={h} /></View>
      </View>
      <Text style={s.corpo}>{h.sinopse}</Text>
      <Secao titulo="Seu personagem">
        <Text style={s.corpo}>{p.especie} · {p.classe} · {p.antecedente}</Text>
        <View style={{ gap: 4, marginTop: 4 }}>
          <Ajuda t={`especie-${p.especie}`} rotulo={p.especie} />
          <Ajuda t={`classe-${p.classe}`} rotulo={p.classe} />
        </View>
        <Text style={[s.corpo, { marginTop: 6 }]}>{p.conceito}</Text>
        <Text style={[s.corpo, { marginTop: 6, color: C.ouro }]}>Gancho: {p.gancho}</Text>
        <Text style={[s.meta, { marginTop: 8 }]}>Perícias: {p.pericias.join(', ')}</Text>
        <Text style={s.meta}>CA {p.ca} · Equipamento: {p.equipamento.join(', ')}</Text>
        {p.magias?.length ? <Text style={s.meta}>Magias: {p.magias.join(', ')}</Text> : null}
      </Secao>
      <Secao titulo="Lugares">
        {h.locais.map((l) => <Item key={l.nome}>{l.nome}</Item>)}
      </Secao>
      <Secao titulo="Quem você vai encontrar">
        {h.npcs.map((n) => <Item key={n.nome}>{n.nome} — {n.traco}</Item>)}
      </Secao>
    </View>
  );
}

export const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: C.fundo },
  conteudo: { padding: 16, gap: 12, paddingBottom: 40 },
  titulo: { color: C.texto, fontSize: 24, fontWeight: '700', fontFamily: 'Georgia' },
  subtitulo: { color: C.texto, fontSize: 17, fontWeight: '700' },
  meta: { color: C.apagado, fontSize: 13, marginTop: 2 },
  corpo: { color: C.texto, fontSize: 15, lineHeight: 22 },
  item: { color: C.texto, fontSize: 14, lineHeight: 21 },
  rotulo: { color: C.apagado, fontSize: 12, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 },
  secao: { color: C.ouro, fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  cartao: { backgroundColor: C.cartao, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: C.borda },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, borderWidth: 1, borderColor: C.borda, backgroundColor: C.cartao },
  chipAtivo: { backgroundColor: C.ouro, borderColor: C.ouro },
  chipTexto: { color: C.texto, fontSize: 13 },
  botao: { backgroundColor: C.ouro, borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  botaoSec: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.ouro },
  botaoTexto: { color: C.fundo, fontWeight: '700', fontSize: 16 },
  dica: { color: C.texto, fontSize: 13, lineHeight: 19, marginTop: 8, padding: 10, borderRadius: 8, backgroundColor: '#2b231c', borderLeftWidth: 3, borderLeftColor: C.ouro },
  input: { backgroundColor: C.cartao, color: C.texto, borderRadius: 10, borderWidth: 1, borderColor: C.borda, padding: 12, fontSize: 15 },
});
