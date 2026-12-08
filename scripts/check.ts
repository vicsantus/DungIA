// Self-check: npm run check. Falha (assert) se as histórias fugirem das listas do guia,
// se a cobertura de filtros quebrar ou se dados/fichas calcularem errado.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

import {
  aplicarAumento, aplicarResposta, migrarFicha, mod, pvMaximo, resolverRolagem, rolar4d6, rolarDoMestre, rolarExpressao, salvarDaMorte,
  sugerirAtributos,
} from '../src/dados';
import { GUIA } from '../src/guia';
import { filtrar, HISTORIAS, type Historia, normalizarHistoria } from '../src/historias';
import { cabe, catalogar, criarItens, ganharItem, largar, mover, perderItem, recipientes } from '../src/itens';
import { filtrarTrechos, LIMIAR_VIOLACAO, motivos, secoesDoGuia } from '../src/jev';
import { topico } from '../src/manual';
import { custoChamada, dicaModelo, modeloPadrao, modeloValido, opcoesModelo, somarUso } from '../src/modelos';
import { buscar } from '../src/rede';
import { chaveDoSave, nomeSave, planejarSync } from '../src/sincronia';
import {
  ARRANJO_PADRAO, ATRIBUTOS, aumentosAte, CENARIOS, DESCRICAO_PERICIA, ESPECIES, type Ficha, NOMES_CLASSES, PERICIAS, PILARES, TONS,
} from '../src/regras';

let nId = 0;
const novoId = () => `i${nId++}`;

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
  pericias: ['Furtividade'], itens: criarItens(['Adaga'], novoId), magias: [], xp: 0,
};
// Furtividade: DES +3, proficiente +2, d20 = 10 → 15 contra CD 15: sucesso.
assert.match(resolverRolagem(ficha, { tipo: 'teste', pericia: 'Furtividade', cd: 15, motivo: 'x' }, seq(face(10, 20))).texto, /= 15 contra CD 15: SUCESSO/);
// Atletismo sem proficiência: FOR -1, d20 = 10 → 9: falha.
assert.match(resolverRolagem(ficha, { tipo: 'teste', pericia: 'Atletismo', cd: 10, motivo: 'x' }, seq(face(10, 20))).texto, /= 9 contra CD 10: FALHA/);
// Ataque com 20 natural acerta mesmo contra CA alta.
assert.match(resolverRolagem(ficha, { tipo: 'ataque', cd: 30, motivo: 'x' }, seq(face(20, 20))).texto, /SUCESSO.*CRÍTICO/);
// Vantagem usa o maior.
assert.match(resolverRolagem(ficha, { tipo: 'salvaguarda', atributo: 'DES', vantagem: 'vantagem', motivo: 'x' }, seq(face(3, 20), face(17, 20))).texto, /\[3, 17\] \(vantagem\) 17 \+5 = 22/);
assert.match(resolverRolagem(ficha, { tipo: 'dano', dados: '1d6+3', motivo: 'x' }, seq(face(4, 6))).texto, /= 7$/);
// Ataque que acerta devolve o dano a rolar (dados dobrados no crítico); erro ou falta de CA, não.
// DES +3, proficiência +2: d20 10 = 15 contra CA 15.
const ataque = { tipo: 'ataque', cd: 15, dano: '1d6+3', motivo: 'x' } as const;
assert.equal(resolverRolagem(ficha, ataque, seq(face(10, 20))).dano, '1d6+3', 'acertou: dano');
assert.equal(resolverRolagem(ficha, ataque, seq(face(20, 20))).dano, '2d6+3', 'crítico: dobro de dados');
assert.equal(resolverRolagem(ficha, ataque, seq(face(9, 20))).dano, undefined, 'errou: sem dano');
assert.equal(resolverRolagem(ficha, { ...ataque, cd: undefined }, seq(face(20, 20))).dano, undefined, 'sem CA: sem dano');
assert.equal(resolverRolagem(ficha, { ...ataque, dano: 'muito' }, seq(face(10, 20))).dano, undefined, 'dano inválido');

// --- Ficha após resposta do Mestre ---
const f2 = aplicarResposta(ficha, { pv_delta: -15, itens_ganhos: [{ nome: 'Corda de cânhamo', kg: 2.5 }], itens_perdidos: ['adaga'] });
assert.equal(f2.pv, 0, 'PV não fica negativo');
assert.deepEqual(f2.itens.map((i) => [i.nome, i.local]), [['Mochila', 'corpo'], ['Corda de cânhamo', 'corpo']], 'ganho vai pro corpo; perda ignora maiúsculas');
// Marcos: sobe com marco, ignora XP. XP: ignora marco, sobe pelo XP (vários níveis de uma vez, teto 20).
const f3 = aplicarResposta(ficha, { marco: true, xp_ganho: 5000 }, 'marco');
assert.equal(f3.nivel, 2);
assert.equal(f3.pvMax, pvMaximo('Ladino', 2, 14));
assert.equal(f3.pv, f3.pvMax);
assert.equal(f3.xp, 300, 'marco leva o XP ao mínimo do nível');
assert.equal(aplicarResposta(ficha, { marco: true }).nivel, 1, 'no modo XP o marco não sobe');
const f4 = aplicarResposta({ ...ficha, xp: 290 }, { xp_ganho: 20 });
assert.deepEqual([f4.nivel, f4.xp, f4.pvMax], [2, 310, pvMaximo('Ladino', 2, 14)]);
assert.equal(aplicarResposta(ficha, { xp_ganho: 3000 }).nivel, 4, '3000 XP: nível 4');
assert.equal(aplicarResposta({ ...ficha, nivel: 20, xp: 355000 }, { xp_ganho: 99999 }).nivel, 20);

// --- 0 PV: salvaguardas contra a morte (SRD 5.2.1) ---
const caiu = aplicarResposta(ficha, { pv_delta: -12 });
assert.deepEqual([caiu.pv, caiu.morte, caiu.morto], [0, { sucessos: 0, falhas: 0 }, undefined], 'cair a 0 PV');
assert.equal(aplicarResposta(ficha, { pv_delta: -20 }).morto, true, 'dano massivo: sobra 10 ≥ PV máximo 10');
assert.deepEqual(aplicarResposta(caiu, { pv_delta: -3 }).morte, { sucessos: 0, falhas: 1 }, 'dano caído: 1 falha');
assert.deepEqual(aplicarResposta({ ...caiu, morte: { sucessos: 0, falhas: 0, estavel: true } }, { pv_delta: -1 }).morte, { sucessos: 0, falhas: 1 }, 'dano tira o estável');
assert.equal(aplicarResposta({ ...caiu, morte: { sucessos: 1, falhas: 2 } }, { pv_delta: -1 }).morto, true, '3ª falha pelo dano: morte');
const curado = aplicarResposta({ ...caiu, morte: { sucessos: 1, falhas: 2 } }, { pv_delta: 4 });
assert.deepEqual([curado.pv, curado.morte], [4, undefined], 'cura acorda');
const vinte = salvarDaMorte(caiu, seq(face(20, 20)));
assert.deepEqual([vinte.ficha.pv, vinte.ficha.morte], [1, undefined], '20 natural: volta com 1 PV');
assert.deepEqual(salvarDaMorte(caiu, seq(face(1, 20))).ficha.morte, { sucessos: 0, falhas: 2 }, '1 natural: duas falhas');
const estavel = salvarDaMorte({ ...caiu, morte: { sucessos: 2, falhas: 1 } }, seq(face(10, 20)));
assert.deepEqual(estavel.ficha.morte, { sucessos: 0, falhas: 0, estavel: true }, '3 sucessos: estável, contadores zerados');
assert.match(estavel.texto, /ESTÁVEL/);
const morto = salvarDaMorte({ ...caiu, morte: { sucessos: 2, falhas: 2 } }, seq(face(9, 20)));
assert.equal(morto.ficha.morto, true, '3 falhas: morte');
assert.match(morto.texto, /MORTE/);

// --- Rolagens do Mestre: o app rola sozinho e aplica nos PV ---
const orc = { motivo: 'Orc ataca', bonus: 5, contra: 14, dados: '1d12+3', no_jogador: 'dano' } as const;
const acerto = rolarDoMestre(ficha, [orc], seq(face(9, 20), face(4, 12)));
assert.equal(acerto.ficha.pv, 3, '9+5 = 14 acerta CA 14: 4+3 = 7 de dano');
assert.match(acerto.textos[0], /^\[ROLAGEM DO MESTRE\] Orc ataca: d20 9 \+5 = 14 contra 14: SUCESSO · 1d12\+3: \[4\] \+3 = 7 de dano em Teste \(PV 10 → 3\)$/);
assert.equal(rolarDoMestre(ficha, [orc], seq(face(8, 20))).ficha.pv, 10, 'erra: PV igual');
assert.equal(rolarDoMestre(ficha, [orc], seq(face(1, 20))).ficha.pv, 10, '1 natural erra sempre');
const critico = rolarDoMestre(ficha, [{ ...orc, contra: 40 }], seq(face(20, 20), face(1, 12), face(1, 12)));
assert.match(critico.textos[0], /ACERTO CRÍTICO\) · 2d12\+3: \[1, 1\] \+3 = 5/, '20 natural acerta e dobra os dados');
assert.equal(rolarDoMestre({ ...ficha, pv: 5 }, [{ motivo: 'Poção', dados: '2d4+2', no_jogador: 'cura' }], seq(face(4, 4))).ficha.pv, 10, 'cura até o máximo');
const save = rolarDoMestre(ficha, [{ motivo: 'Goblin resiste', bonus: 2, contra: 13 }], seq(face(20, 20)));
assert.deepEqual([save.ficha, save.textos[0]], [ficha, '[ROLAGEM DO MESTRE] Goblin resiste: d20 20 +2 = 22 contra 13: SUCESSO'], 'sem dados: só o texto');
assert.match(rolarDoMestre(ficha, [{ motivo: 'x', dados: 'muito', no_jogador: 'dano' }]).textos[0], /inválidos, sem efeito/);
assert.equal(rolarDoMestre(ficha, [{ motivo: 'x', dados: 'muito', no_jogador: 'dano' }]).ficha.pv, 10);
assert.deepEqual(rolarDoMestre(caiu, [orc], seq(face(15, 20), face(1, 12))).ficha.morte, { sucessos: 0, falhas: 1 }, 'dano caído: 1 falha');
assert.deepEqual(rolarDoMestre(caiu, [orc], seq(face(20, 20), face(1, 12))).ficha.morte, { sucessos: 0, falhas: 2 }, 'crítico caído: 2 falhas');
assert.equal(rolarDoMestre(ficha, [{ motivo: 'Queda', dados: '20d1', no_jogador: 'dano' }]).ficha.morto, true, 'dano massivo mata');
assert.equal(rolarDoMestre(ficha, [orc, orc], seq(face(15, 20), face(4, 12))).ficha.pv, 0, 'duas rolagens somam');

// --- Jev: cada conferência acima do limiar vira um motivo de recusa ---
assert.deepEqual(motivos({ viola: { noul: 0.1 }, antecipa: { noul: 0.1 }, inventa: { noul: 0.1 }, item: { noul: 0.1 }, burla: { noul: 0.1 }, jogador: { noul: 0.1 } }), []);
const recusa = motivos({ viola: { noul: 0.1 }, antecipa: { noul: LIMIAR_VIOLACAO }, inventa: { noul: 0.1 }, item: { noul: 0.9 }, burla: { noul: 0.1 }, jogador: { noul: 0.1 } });
assert.equal(recusa.length, 2);
assert.match(recusa.join(' '), /antes do dado.*itens_ganhos/);
assert.equal(motivos({}).length, 6, 'sem resposta do Jev: recusa (refaz com o guia inteiro)');
assert.match(motivos({ viola: { noul: 0 }, antecipa: { noul: 0 }, inventa: { noul: 0 }, item: { noul: 0 }, burla: { noul: 0.8 }, jogador: { noul: 0 } }).join(), /declarou.*GUIA 3\.9/, 'burla aceita: recusa');

// --- Aumento de atributo (níveis 4, 8, 12, 16; Guerreiro 6 e 14; Ladino 10) ---
assert.deepEqual([aumentosAte('Guerreiro', 6), aumentosAte('Ladino', 10), aumentosAte('Mago', 3)], [2, 3, 0]);
assert.equal(aplicarResposta({ ...ficha, nivel: 3, xp: 900 }, { xp_ganho: 1800 }).aumentos, 1, 'subir para o 4 dá um aumento');
assert.equal(aplicarResposta({ ...ficha, xp: 0 }, { xp_ganho: 300 }).aumentos, 0, 'subir para o 2 não dá');
const comAumento = { ...ficha, aumentos: 1 };
assert.equal(aplicarAumento(comAumento, ['DES', 'DES'])!.atributos.DES, 18, '+2 num atributo');
const doisUm = aplicarAumento(comAumento, ['CON', 'INT'])!;
assert.deepEqual([doisUm.atributos.CON, doisUm.atributos.INT, doisUm.aumentos], [15, 13, 0], '+1 em dois');
const maisCon = aplicarAumento(comAumento, ['CON', 'CON'])!;
assert.deepEqual([maisCon.pvMax, maisCon.pv], [pvMaximo('Ladino', 1, 16), 10 + pvMaximo('Ladino', 1, 16) - 10], 'CON recalcula o PV');
assert.equal(aplicarAumento({ ...comAumento, atributos: { ...ficha.atributos, DES: 19 } }, ['DES', 'DES']), null, 'máximo 20');
assert.equal(aplicarAumento(ficha, ['DES', 'DES']), null, 'sem aumento disponível');
assert.equal(aplicarAumento(comAumento, ['DES']), null, 'precisa de 2 pontos');
assert.equal(migrarFicha({ ...ficha, nivel: 5 }).aumentos, 1, 'ficha antiga de nível 5 recebe o aumento do 4');
assert.equal(migrarFicha({ ...ficha, nivel: 5, aumentos: 0 }).aumentos, 0, 'aumento já usado não volta');

// --- Inventário por peso ---
assert.deepEqual(catalogar('2 machadinhas'), { nome: 'Machadinhas', qtd: 2, kg: 1, tipo: 'arma', capacidade: undefined });
assert.equal(catalogar('Machado grande').kg, 3.5);
assert.equal(catalogar('Mochila').capacidade, 15);
assert.equal(catalogar('Saco de dormir').capacidade, undefined, 'saco de dormir não é recipiente');
assert.equal(catalogar('Coisa estranha').kg, 0.5, 'desconhecido pesa 0,5 kg');
const antiga = migrarFicha({
  ...ficha, nivel: 3, xp: undefined, itens: undefined,
  equipamento: ['Machado grande', '2 machadinhas', 'Armadura de peles', 'Corda', 'Barril de cerveja (vazio)'],
});
assert.equal(antiga.xp, 900, 'ficha antiga: XP mínimo do nível');
const mochila = recipientes(antiga.itens)[0];
assert.equal(mochila.nome, 'Mochila', 'sem recipiente ganha mochila');
const onde = Object.fromEntries(antiga.itens.map((i) => [i.nome, i.local === 'corpo' ? 'corpo' : 'mochila']));
assert.deepEqual(onde, { 'Machado grande': 'corpo', 'Machadinhas': 'corpo', 'Armadura de peles': 'corpo', 'Corda': 'mochila', 'Barril de cerveja (vazio)': 'corpo', 'Mochila': 'corpo' });
const barril = antiga.itens.find((i) => i.nome.startsWith('Barril'))!;
assert.equal(cabe(antiga.itens, barril, mochila.id), false, '35 kg não cabe em 15 kg');
const machado = antiga.itens.find((i) => i.nome === 'Machado grande')!;
const guardado = mover(antiga.itens, machado.id, mochila.id);
assert.equal(guardado.find((i) => i.id === machado.id)!.local, mochila.id);
assert.equal(cabe(guardado, mochila, mochila.id), false, 'recipiente não entra em si mesmo');
const solto = largar(guardado, mochila.id);
assert.deepEqual(solto.largados.map((i) => i.nome).sort(), ['Corda', 'Machado grande', 'Mochila'], 'largar mochila leva o conteúdo');
assert.equal(perderItem(antiga.itens, 'machadinha').find((i) => i.nome === 'Machadinhas')!.qtd, 1, 'perder um de dois');
assert.equal(migrarFicha(antiga).itens, antiga.itens, 'migrar de novo não mexe');

// --- Jev: seções do guia ---
const secoes = secoesDoGuia(GUIA);
assert.equal(secoes.map((x) => x.texto).join('\n'), GUIA, 'as seções remontam o guia sem perder texto');
assert.ok(secoes.length >= 30);
assert.match(secoes[1].titulo, /TL;DR/);
assert.deepEqual(filtrarTrechos(secoes, secoes.map(() => 0)).map((x) => x.titulo), [secoes[0].titulo, secoes[1].titulo], 'sempre abertura e TL;DR');
const meio = secoes.map((_, i) => (i === 20 ? 0.9 : 0.1));
assert.deepEqual(filtrarTrechos(secoes, meio).map((x) => x.titulo), [secoes[0].titulo, secoes[1].titulo, secoes[20].titulo], 'mantém a ordem do guia');

// --- Manual: todo "ⓘ" aponta para um tópico; toda escolha tem explicação ---
const fontes = ['src/ui.tsx', ...readdirSync(new URL('../src/app', import.meta.url), { recursive: true, encoding: 'utf8' }).map((f) => `src/app/${f}`)]
  .filter((f) => f.endsWith('.tsx'))
  .map((f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));
for (const [, t] of fontes.join('\n').matchAll(/<Ajuda t="([^"]+)"/g)) assert.ok(topico(t), `tópico do manual inexistente: ${t}`);
for (const e of ESPECIES) assert.ok(topico(`especie-${e}`), e);
for (const c of NOMES_CLASSES) assert.ok(topico(`classe-${c}`), c);
for (const c of CENARIOS) assert.ok(topico(`cenario-${c}`), c);
for (const p of PILARES) assert.ok(topico(`pilar-${p}`), p);
for (const p of Object.keys(PERICIAS)) assert.ok(DESCRICAO_PERICIA[p] && topico(`pericia-${p}`), p);

// --- Modelos ---
const hoje = new Date(2026, 11, 2).getTime();
const saiu31 = new Date(2027, 4, 7).getTime();
assert.deepEqual(opcoesModelo(hoje).map((m) => m.id), ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.8-flash']);
assert.deepEqual(opcoesModelo(saiu31 - 1).map((m) => m.id)[0], 'gemini-3.1-flash-lite', '3.1 aparece até 06/05/2027');
assert.deepEqual(opcoesModelo(saiu31).map((m) => m.id), ['gemini-3.5-flash-lite', 'gemini-3.8-flash'], '3.1 some em 07/05/2027');
assert.equal(modeloPadrao(hoje), 'gemini-3.1-flash-lite');
assert.equal(modeloPadrao(saiu31), 'gemini-3.5-flash-lite', 'sem o 3.1, o padrão vira o 3.5');
assert.equal(modeloValido(null, hoje), 'gemini-3.1-flash-lite', 'sem escolha: padrão');
assert.equal(modeloValido('gemini-3.8-flash', saiu31), 'gemini-3.8-flash', 'mantém o escolhido');
assert.equal(modeloValido('gemini-2.5-flash-lite', hoje), 'gemini-2.5-flash-lite', 'mantém o digitado');
assert.equal(modeloValido('gemini-3.1-flash-lite', saiu31), 'gemini-3.5-flash-lite', '3.1 salvo vira o padrão quando sai do ar');
assert.ok(dicaModelo('gemini-3.1-flash-lite', hoje).startsWith('Padrão'));
assert.ok(dicaModelo('gemini-3.5-flash-lite', saiu31).startsWith('Padrão'));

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

// --- Moedas, pilhas e perda com quantidade ---
assert.deepEqual([catalogar('20 moedas de ouro').qtd, catalogar('20 moedas de ouro').kg], [20, 0.01], 'moeda: 50 = 0,5 kg');
assert.equal(catalogar('Peças de prata').kg, 0.01);
const bolso = [{ id: 'm', nome: 'Moedas de ouro', kg: 0.01, qtd: 5, local: 'corpo' }, { id: 's', nome: 'Saco', kg: 0.25, qtd: 1, local: 'corpo', capacidade: 15 }];
const somou = ganharItem(bolso, { nome: '10 moedas de ouro', kg: 0.01 }, () => 'novo');
assert.deepEqual(somou.map((i) => [i.nome, i.qtd]), [['Moedas de ouro', 15], ['Saco', 1]], 'mesma pilha soma');
assert.equal(ganharItem(bolso, 'Saco', () => 'novo').length, 3, 'recipiente não empilha');
assert.equal(ganharItem(bolso, 'Adaga', () => 'novo').at(-1)!.nome, 'Adaga');
assert.equal(perderItem(somou, '10 moedas de ouro').find((i) => i.nome === 'Moedas de ouro')!.qtd, 5, 'perde a quantidade dita');
assert.equal(perderItem(bolso, '10 moedas de ouro').some((i) => i.nome === 'Moedas de ouro'), false, 'perder mais do que tem acaba com a pilha');
assert.equal(aplicarResposta({ ...ficha, itens: bolso }, { itens_ganhos: [{ nome: '3 moedas de ouro', kg: 0.01 }] }).itens[0].qtd, 8);

// --- Expressões de dado inválidas ---
assert.equal(rolarExpressao('0d6'), null);
assert.equal(rolarExpressao('1d0'), null);
assert.equal(rolarExpressao('2d6+1', seq(face(3, 6)))!.total, 7);

// --- História vinda da IA é corrigida; as prontas passam sem mudança ---
for (const h of HISTORIAS) assert.deepEqual(normalizarHistoria(h), h, `história pronta ${h.id} mudou na validação`);
const torta = { ...HISTORIAS[0], nivel: 25, personagem: { ...HISTORIAS[0].personagem, classe: 'Guerreiro', bonus: ['FOR', 'FOR'], pericias: ['Atletismo', 'Voar'], ca: 99 } } as Historia;
const certa = normalizarHistoria(torta);
assert.deepEqual([certa.nivel, certa.personagem.bonus, certa.personagem.pericias, certa.personagem.ca], [20, ['FOR', 'CON'], ['Atletismo'], 25]);
assert.equal(normalizarHistoria({ ...torta, nivel: 0 }).nivel, 1);

// --- Custo do Gemini ---
const meta = { promptTokenCount: 20000, cachedContentTokenCount: 15000, candidatesTokenCount: 400, thoughtsTokenCount: 100 };
const c31 = custoChamada('gemini-3.1-flash-lite', meta);
// 5000 × 0,25 + 15000 × 0,025 + 500 × 1,50 = 1250 + 375 + 750 = 2375 por 1M → US$ 0,002375
assert.ok(Math.abs(c31.usd - 0.002375) < 1e-12, `custo 3.1: ${c31.usd}`);
assert.deepEqual([c31.entrada, c31.cache, c31.saida, c31.chamadas, c31.semPreco], [20000, 15000, 500, 1, undefined]);
assert.equal(custoChamada('meu-modelo', meta).semPreco, true, 'modelo digitado: sem preço');
assert.equal(custoChamada('meu-modelo', meta).usd, 0);
const antes27 = custoChamada('gemini-3.8-flash', { promptTokenCount: 1e6 }, new Date(2026, 11, 31).getTime()).usd;
const depois27 = custoChamada('gemini-3.8-flash', { promptTokenCount: 1e6 }, new Date(2027, 0, 1).getTime()).usd;
assert.deepEqual([antes27, depois27], [0.75, 1.5], '3.8 Flash dobra em 2027');
const total = somarUso(somarUso(undefined, c31), custoChamada('meu-modelo', meta));
assert.deepEqual([total.chamadas, total.entrada, total.semPreco], [2, 40000, true]);

// --- Rede: nova tentativa em sobrecarga, prazo e falta de internet (assíncrono: o check roda como CommonJS) ---
async function testarRede() {
  const fetchOriginal = globalThis.fetch;
  let chamadas = 0;
  globalThis.fetch = (async () => new Response('{}', { status: ++chamadas === 1 ? 503 : 200 })) as typeof fetch;
  assert.equal((await buscar('x', {}, { quem: 'o teste', espera: 0 })).status, 200);
  assert.equal(chamadas, 2, '503 tenta de novo uma vez');
  chamadas = 0;
  globalThis.fetch = (async () => new Response('{}', { status: 503 })) as typeof fetch;
  assert.equal((await buscar('x', {}, { quem: 'o teste', espera: 0 })).status, 503, 'só uma nova tentativa');
  globalThis.fetch = (async () => { throw new TypeError('Network request failed'); }) as typeof fetch;
  await assert.rejects(buscar('x', {}, { quem: 'o teste' }), /Não consegui falar com o teste/);
  globalThis.fetch = ((_: string, init: RequestInit) => new Promise((_ok, falha) =>
    init.signal!.addEventListener('abort', () => falha(new Error('abort'))))) as typeof fetch;
  await assert.rejects(buscar('x', {}, { quem: 'o teste', ms: 10 }), /demorou demais/);
  globalThis.fetch = fetchOriginal;
}

// Falha aqui vira rejeição não tratada: o Node sai com erro.
testarRede().then(() => console.log('check ok:', { porClasse, porEspecie, porPilar }));
