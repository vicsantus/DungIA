// Self-check: npm run check. Falha (assert) se as histórias fugirem das listas do guia,
// se a cobertura de filtros quebrar ou se dados/fichas calcularem errado.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { aplicarResposta, mod, pvMaximo, resolverRolagem, rolar4d6, rolarExpressao, sugerirAtributos } from '../src/dados';
import { GUIA } from '../src/guia';
import { filtrar, HISTORIAS } from '../src/historias';
import { escolherModelo, filtrarModelos, MODELO_PADRAO } from '../src/modelos';
import { chaveDoSave, nomeSave, planejarSync } from '../src/sincronia';
import { ARRANJO_PADRAO, ATRIBUTOS, CENARIOS, ESPECIES, type Ficha, NOMES_CLASSES, PERICIAS, PILARES, TONS } from '../src/regras';

// Gerador previsível: devolve os valores dados (0..1) em sequência.
const seq = (...v: number[]) => { let i = 0; return () => v[i++ % v.length]; };
const face = (n: number, lados: number) => (n - 0.5) / lados; // rnd que produz a face n

// --- Guia embutido é a cópia literal ---
assert.equal(GUIA, readFileSync(new URL('../guia/GUIA.md', import.meta.url), 'utf8'), 'src/guia.ts desatualizado: rode npm run guia');

// --- Histórias ---
assert.equal(HISTORIAS.length, 100, 'devem existir exatamente 100 histórias');
assert.equal(new Set(HISTORIAS.map((h) => h.id)).size, 100, 'ids repetidos');

const vazios = (v: unknown, caminho: string): string[] =>
  typeof v === 'string' ? (v.trim() ? [] : [caminho])
  : Array.isArray(v) ? v.flatMap((x, i) => vazios(x, `${caminho}[${i}]`))
  : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => vazios(x, `${caminho}.${k}`))
  : [];

for (const h of HISTORIAS) {
  const p = h.personagem;
  const onde = `${h.id} (${h.titulo})`;
  assert.deepEqual(vazios(h, h.id), [], `${onde}: texto vazio`);
  assert.ok(CENARIOS.includes(h.cenario), `${onde}: cenário fora do guia`);
  assert.ok(TONS.includes(h.tom), `${onde}: tom inválido`);
  assert.ok(ESPECIES.includes(p.especie), `${onde}: espécie fora do guia`);
  assert.ok(NOMES_CLASSES.includes(p.classe), `${onde}: classe inválida`);
  assert.ok(p.classe !== 'Artífice' || h.cenario === 'Eberron', `${onde}: Artífice só em Eberron`);
  assert.ok(p.bonus.length === 2 && p.bonus[0] !== p.bonus[1] && p.bonus.every((a) => ATRIBUTOS.includes(a)), `${onde}: bônus inválido`);
  for (const pe of p.pericias) assert.ok(pe in PERICIAS, `${onde}: perícia desconhecida "${pe}"`);
  assert.ok(h.nivel >= 1 && h.nivel <= 20, `${onde}: nível`);
  assert.ok(p.ca >= 10 && p.ca <= 22, `${onde}: CA`);
  assert.ok(PILARES.every((x) => [1, 2, 3].includes(h.pilares[x])), `${onde}: pilares 1-3`);
  assert.equal(PILARES.filter((x) => h.pilares[x] === 3).length, 1, `${onde}: exatamente um pilar 3`);
  assert.ok(h.cenas.length >= 3 && h.segredos.length >= 6 && h.npcs.length >= 2, `${onde}: preparação incompleta`);
  assert.ok(h.locais.length >= 2 && h.locais.every((l) => l.aspectos.length === 3), `${onde}: locais com 3 aspectos`);
  assert.ok(h.monstros.length && h.recompensas.length && h.frente.pressagios.length >= 3, `${onde}: monstros/recompensas/presságios`);
}

const contar = (f: (h: (typeof HISTORIAS)[number]) => string) =>
  HISTORIAS.reduce<Record<string, number>>((m, h) => ({ ...m, [f(h)]: (m[f(h)] ?? 0) + 1 }), {});
const porClasse = contar((h) => h.personagem.classe);
const porEspecie = contar((h) => h.personagem.especie);
const porPilar = contar((h) => PILARES.find((x) => h.pilares[x] === 3)!);
for (const c of NOMES_CLASSES.filter((c) => c !== 'Artífice')) assert.ok((porClasse[c] ?? 0) >= 6, `poucas histórias de ${c}: ${porClasse[c] ?? 0}`);
for (const e of ESPECIES) assert.ok((porEspecie[e] ?? 0) >= 6, `poucas histórias de ${e}: ${porEspecie[e] ?? 0}`);
for (const x of PILARES) assert.ok((porPilar[x] ?? 0) >= 25, `poucas histórias com foco em ${x}: ${porPilar[x] ?? 0}`);

// --- Filtro ---
assert.ok(filtrar(HISTORIAS, { pilar: 'social' }).every((h) => h.pilares.social === 3));
assert.ok(filtrar(HISTORIAS, { texto: 'aguas profundas' }).some((h) => h.id === 'fr-01'), 'busca deve ignorar acentos');
assert.ok(filtrar(HISTORIAS, { classe: 'Mago', faixa: 'iniciante' }).every((h) => h.personagem.classe === 'Mago' && h.nivel <= 4));
assert.equal(filtrar(HISTORIAS, {}).length, 100);

// --- Dados ---
assert.deepEqual([mod(8), mod(10), mod(15), mod(20)], [-1, 0, 2, 5]);
assert.equal(rolarExpressao('2d6+3', seq(face(4, 6), face(6, 6)))!.total, 13);
assert.equal(rolarExpressao('d8', seq(face(8, 8)))!.total, 8);
assert.equal(rolarExpressao('banana'), null);
assert.equal(rolar4d6(seq(face(1, 6), face(5, 6), face(6, 6), face(3, 6))), 14, '4d6 descarta o menor');
assert.deepEqual(sugerirAtributos(ARRANJO_PADRAO, 'Mago'), { INT: 15, CON: 14, DES: 13, SAB: 12, CAR: 10, FOR: 8 });
assert.equal(pvMaximo('Guerreiro', 1, 14), 12);
assert.equal(pvMaximo('Mago', 3, 10), 6 + 2 * 4);

const ficha: Ficha = {
  nome: 'Teste', especie: 'Humano', classe: 'Ladino', antecedente: 'Criminoso', nivel: 1,
  atributos: { FOR: 8, DES: 16, CON: 14, INT: 12, SAB: 10, CAR: 13 }, pvMax: 10, pv: 10, ca: 14,
  pericias: ['Furtividade'], equipamento: ['Adaga'], magias: [],
};
// Furtividade: DES +3, proficiente +2, d20 = 10 → 15 contra CD 15: sucesso.
assert.match(resolverRolagem(ficha, { tipo: 'teste', pericia: 'Furtividade', cd: 15, motivo: 'x' }, seq(face(10, 20))), /= 15 contra CD 15: SUCESSO/);
// Atletismo sem proficiência: FOR -1, d20 = 10 → 9: falha.
assert.match(resolverRolagem(ficha, { tipo: 'teste', pericia: 'Atletismo', cd: 10, motivo: 'x' }, seq(face(10, 20))), /= 9 contra CD 10: FALHA/);
// Ataque com 20 natural acerta mesmo contra CA alta.
assert.match(resolverRolagem(ficha, { tipo: 'ataque', cd: 30, motivo: 'x' }, seq(face(20, 20))), /SUCESSO.*CRÍTICO/);
// Vantagem usa o maior.
assert.match(resolverRolagem(ficha, { tipo: 'salvaguarda', atributo: 'DES', vantagem: 'vantagem', motivo: 'x' }, seq(face(3, 20), face(17, 20))), /\[3, 17\] \(vantagem\) 17 \+5 = 22/);
assert.match(resolverRolagem(ficha, { tipo: 'dano', dados: '1d6+3', motivo: 'x' }, seq(face(4, 6))), /= 7$/);

// --- Ficha após resposta do Mestre ---
const f2 = aplicarResposta(ficha, { pv_delta: -15, itens_ganhos: ['Corda'], itens_perdidos: ['Adaga'] });
assert.equal(f2.pv, 0, 'PV não fica negativo');
assert.deepEqual(f2.equipamento, ['Corda']);
const f3 = aplicarResposta(ficha, { marco: true });
assert.equal(f3.nivel, 2);
assert.equal(f3.pvMax, pvMaximo('Ladino', 2, 14));
assert.equal(f3.pv, f3.pvMax);

// --- Lista de modelos ---
const modelos = filtrarModelos({
  models: [
    { name: 'models/gemini-3.5-flash', displayName: 'Gemini 3.5 Flash', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-3.8-flash', displayName: 'Gemini 3.8 Flash', supportedGenerationMethods: ['generateContent', 'countTokens'] },
    { name: 'models/gemini-3.10-pro', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-embedding-2', supportedGenerationMethods: ['embedContent'] },
    { name: 'models/gemini-3.8-flash-tts', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/imagen-5', supportedGenerationMethods: ['predict'] },
  ],
});
assert.deepEqual(modelos.map((m) => m.id), ['gemini-3.10-pro', 'gemini-3.8-flash', 'gemini-3.5-flash'], 'filtra não-texto e ordena do mais novo (numérico)');
assert.equal(modelos[0].nome, 'gemini-3.10-pro', 'sem displayName usa o id');
const ids = modelos.map((m) => m.id);
assert.equal(escolherModelo(ids, 'gemini-3.5-flash'), 'gemini-3.5-flash', 'mantém o escolhido se existe');
assert.equal(escolherModelo(ids, 'digitado-errado'), MODELO_PADRAO, 'troca inválido pelo padrão');
assert.equal(escolherModelo(['gemini-9-pro', 'gemini-9-flash-lite', 'gemini-9-flash'], null), 'gemini-9-flash', 'sem padrão: flash comum');

// --- Sincronia ---
const it = (chave: string, atualizado: number) => ({ chave, valor: chave, atualizado });
const plano = planejarSync(
  [it('novo', 500), it('apagado-la', 50), it('local-mais-novo', 400), it('igual', 300), it('remoto-mais-novo', 100)],
  [it('local-mais-novo', 200), it('igual', 300), it('remoto-mais-novo', 250), it('so-na-nuvem', 10)],
  100,
);
assert.deepEqual(plano.subir.map((i) => i.chave), ['novo', 'local-mais-novo']);
assert.deepEqual(plano.removerLocal, ['apagado-la']);
assert.deepEqual(plano.baixar.map((i) => i.chave), ['remoto-mais-novo', 'so-na-nuvem']);
// Primeira sincronia (ultimaSync 0): nada local é apagado.
assert.deepEqual(planejarSync([it('a', 1)], [], 0), { subir: [it('a', 1)], baixar: [], removerLocal: [] });
// Nomes de jogo salvo do Play Games: só caracteres aceitos, e voltam à chave original.
for (const chave of ['perfil', 'campanha:1764612345678', 'historia:custom-1764612345678']) {
  assert.match(nomeSave(chave), /^[a-zA-Z0-9._~-]{1,100}$/);
  assert.equal(chaveDoSave(nomeSave(chave)), chave);
}

console.log('check ok:', { porClasse, porEspecie, porPilar });
