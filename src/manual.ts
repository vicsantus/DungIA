// Manual do jogador: tudo o que aparece na aba Manual e nos "ⓘ O que é?". Puro: testável no check.
import {
  ATRIBUTOS, CENARIOS, DESCRICAO_ATRIBUTO, DESCRICAO_CENARIO, DESCRICAO_CLASSE, DESCRICAO_ESPECIE, DESCRICAO_PERICIA,
  DESCRICAO_PILAR, ESPECIES, NOME_ATRIBUTO, NOME_PILAR, NOMES_CLASSES, PERICIAS, PILARES, SOBRE_MODIFICADOR,
} from './regras';

export type Topico = { id: string; grupo: string; titulo: string; texto: string };

// Temas comuns das ferramentas de segurança (TTRPG Safety Toolkit, citado no GUIA 2.5), com o que cada um cobre.
export const TEMAS_SENSIVEIS: Record<string, string> = {
  'Violência sexual': 'qualquer abuso ou violência de natureza sexual.',
  'Tortura': 'cenas de tortura, mesmo de inimigos.',
  'Violência contra crianças': 'crianças feridas, ameaçadas ou mortas.',
  'Maus-tratos a animais': 'animais feridos ou maltratados.',
  'Aranhas e insetos': 'aranhas gigantes, enxames, larvas e afins.',
  'Suicídio e automutilação': 'personagens que se ferem ou tiram a própria vida.',
  'Preconceito': 'racismo, machismo, homofobia e outros preconceitos reais.',
  'Gore': 'descrições detalhadas de sangue, vísceras e mutilação.',
  'Romance e sexo': 'cenas românticas ou sexuais.',
  'Doenças e pragas': 'doenças, pestes, infecções.',
  'Afogamento': 'cenas de afogamento ou sufocamento.',
};

const G = {
  comecar: 'Começando',
  especies: 'Espécies',
  classes: 'Classes',
  mundo: 'Cenários e estilos',
  personagem: 'Seu personagem',
  pericias: 'Perícias',
  jogando: 'Jogando',
  sessao: 'Sessão zero',
  app: 'O app',
};

export const TOPICOS: Topico[] = [
  { id: 'dungia', grupo: G.comecar, titulo: 'O que é o Dungia', texto: 'Um jogo de RPG de mesa (Dungeons & Dragons) para jogar sozinho. Uma IA faz o papel do Mestre: descreve o mundo, interpreta os personagens e monstros e reage ao que você decide. Você escreve o que o seu personagem faz.' },
  { id: 'comecar', grupo: G.comecar, titulo: 'Como começar', texto: 'Na aba Explorar há 100 aventuras prontas; filtre por estilo de jogo, classe ou cenário e toque numa. Na tela da aventura você dá nome ao personagem, ajusta os atributos, faz a sessão zero e toca em Começar. Também dá para pedir uma aventura nova na aba Criar. As partidas em andamento ficam na aba Aventuras.' },
  { id: 'mestre', grupo: G.comecar, titulo: 'O Mestre e a regra de ouro', texto: 'O Mestre segue um guia de D&D como regra de ouro (dá para ler o guia inteiro na Config). Toda a lore e as regras (D&D 2024, SRD 5.2.1) vêm dele. O Mestre nunca decide o que o seu personagem faz, fala ou sente. Se você pedir algo que não cabe no mundo, ele responde dentro da história com um "Não, mas…" e oferece outro caminho.' },

  ...ESPECIES.map((e) => ({ id: `especie-${e}`, grupo: G.especies, titulo: e, texto: DESCRICAO_ESPECIE[e] })),
  ...NOMES_CLASSES.map((c) => ({ id: `classe-${c}`, grupo: G.classes, titulo: c, texto: DESCRICAO_CLASSE[c] })),
  ...PILARES.map((p) => ({ id: `pilar-${p}`, grupo: G.mundo, titulo: `Estilo: ${NOME_PILAR[p]}`, texto: `${DESCRICAO_PILAR[p]} Toda aventura mistura os três pilares (combate, exploração e conversa); o estilo diz qual pesa mais.` })),
  ...CENARIOS.map((c) => ({ id: `cenario-${c}`, grupo: G.mundo, titulo: c, texto: DESCRICAO_CENARIO[c] })),

  { id: 'atributos', grupo: G.personagem, titulo: 'Atributos', texto: `Seis números que dizem do que o personagem é capaz: Força, Destreza, Constituição, Inteligência, Sabedoria e Carisma. ${SOBRE_MODIFICADOR} Na criação, use o arranjo padrão (15, 14, 13, 12, 10, 8) ou role 4d6; o antecedente soma +2 num atributo e +1 em outro.` },
  ...ATRIBUTOS.map((a) => ({ id: `atributo-${a}`, grupo: G.personagem, titulo: `${NOME_ATRIBUTO[a]} (${a})`, texto: DESCRICAO_ATRIBUTO[a] })),
  { id: 'pv-ca', grupo: G.personagem, titulo: 'PV, CA, nível e proficiência', texto: 'PV (pontos de vida): quanto dano você aguenta; a 0 você cai. CA (classe de armadura): o número que o inimigo precisa alcançar para te acertar. Nível: de 1 a 20; cada nível dá mais PV e poderes. Bônus de proficiência (+2 no nível 1, até +6): soma nos ataques, nas perícias que você tem e nas salvaguardas da sua classe.' },
  { id: 'progressao', grupo: G.personagem, titulo: 'XP ou marcos', texto: 'Dois jeitos de subir de nível, escolhidos na sessão zero. XP: você ganha experiência ao derrotar ou superar monstros, cumprir objetivos e vencer desafios de exploração e conversa; ao juntar o XP do próximo nível (300 para o 2, 900 para o 3, 2.700 para o 4…), sobe sozinho. Marcos: sobe ao concluir um capítulo importante da história, sem contar pontos. XP é mais transparente; marcos favorecem a história. Nos níveis 4, 8, 12 e 16 (o Guerreiro também no 6 e no 14, o Ladino no 10) você ganha um aumento de atributo: na Ficha, ponha +2 num atributo ou +1 em dois (máximo 20).' },
  { id: 'pericias', grupo: G.pericias, titulo: 'O que são perícias', texto: 'Perícias são coisas em que o personagem é treinado. Nos testes da perícia, você soma o modificador do atributo dela e, se a perícia está na sua ficha, também o bônus de proficiência. Toque numa perícia na Ficha para ver para que serve.' },
  ...Object.entries(PERICIAS).map(([p, a]) => ({ id: `pericia-${p}`, grupo: G.pericias, titulo: `${p} (${a})`, texto: DESCRICAO_PERICIA[p] })),

  { id: 'agir', grupo: G.jogando, titulo: 'Como agir', texto: 'Escreva o que o personagem faz ou diz, do jeito que quiser ("me escondo atrás do barril e espio"), ou toque numa das sugestões. Quanto mais específico, melhor o Mestre reage. Você pode falar com os NPCs em primeira pessoa. Você diz o que o personagem tenta; o que acontece, quem decide é o Mestre e os dados. Escrever que achou um tesouro ou ganhou XP não faz isso acontecer.' },
  { id: 'rolagens', grupo: G.jogando, titulo: 'Rolagens', texto: 'Quando o resultado é incerto e importa, o Mestre pede uma rolagem e aparece o botão 🎲 Rolar. O app rola o d20 e soma o modificador do atributo (e a proficiência, se couber). Se o total alcança a CD (dificuldade: 10 fácil, 15 médio, 20 difícil), você consegue. Com vantagem rola dois d20 e fica com o maior; com desvantagem, com o menor. Num ataque, 20 natural é acerto crítico e 1 é erro. Se o ataque acerta, aparece na hora o botão Rolar dano (no crítico, com o dobro de dados), e só depois os dois resultados vão para o Mestre. Todo dado é rolado pelo app, nunca pela IA: os dos monstros, armadilhas e curas o app rola sozinho, sem você tocar, e mostra cada um como 🎲 na conversa, já aplicado nos seus PV.' },
  { id: 'ficha', grupo: G.jogando, titulo: 'A Ficha', texto: 'O botão Ficha, no topo da mesa, mostra atributos, perícias, inventário, magias e a sua sessão zero. Toque num atributo ou numa perícia para ver o que faz.' },
  { id: 'inventario', grupo: G.jogando, titulo: 'Inventário e peso', texto: 'Cada item tem o peso do livro, em kg. Itens ficam equipados (no corpo) ou guardados num recipiente: Mochila 15 kg, Saco 15 kg, Bolsa 3 kg. O total que você carrega vai até FOR × 7,5 kg. Na Ficha, toque num item para Equipar, Guardar ou Largar. Equipar e guardar não gastam IA: o Mestre vê a ficha atualizada no próximo turno. Ao largar, o Mestre é avisado na sua próxima ação de que o item ficou para trás.' },
  { id: 'x-card', grupo: G.jogando, titulo: 'X-Card (✕)', texto: 'O ✕ vermelho no topo da mesa. Se algo na cena te incomodar, toque nele: o Mestre muda a cena na hora, sem explicar e sem perguntar por quê.' },
  { id: 'morte', grupo: G.jogando, titulo: 'Cair a 0 PV', texto: 'Com 0 PV o personagem cai inconsciente e não pode agir. A cada vez, toque em Salvaguarda contra a morte: o app rola um d20, e 10 ou mais é sucesso. Um 1 conta duas falhas; um 20 faz você acordar com 1 PV. Com 3 sucessos você fica estável (desacordado, mas fora de perigo); com 3 falhas, morre. Levar dano caído conta uma falha (duas se for acerto crítico), e um golpe que deixa dano igual ou maior que o seu PV máximo depois de zerar mata na hora. Qualquer cura acorda você.' },
  { id: 'fim', grupo: G.jogando, titulo: 'Fim da aventura', texto: 'Quando a aventura termina (ou o personagem morre), o Mestre narra o fim e a partida se encerra: não dá mais para enviar ações. Para jogar de novo, comece outra aventura.' },

  { id: 'sessao-zero', grupo: G.sessao, titulo: 'O que é a sessão zero', texto: 'Uma conversa antes de jogar para combinar o que entra na história: o tom, os temas que você não quer ver (linhas), os que podem existir só fora de cena (véus) e como o personagem sobe de nível (XP ou marcos). Nada é obrigatório; deixe em branco se não se importar.' },
  { id: 'linhas', grupo: G.sessao, titulo: 'Linhas', texto: 'Temas que nunca aparecem na história, nem de passagem. Ex.: marcar "Aranhas e insetos" faz o Mestre nunca usar aranhas. Escolha nos chips ou escreva o seu em "Outro…".' },
  { id: 'veus', grupo: G.sessao, titulo: 'Véus', texto: 'Temas que podem existir na história, mas acontecem fora de cena, com um "corte para preto". Ex.: com "Romance e sexo" como véu, um romance pode acontecer, mas sem descrição. Escolha nos chips ou escreva o seu em "Outro…".' },
  { id: 'temas', grupo: G.sessao, titulo: 'Os temas prontos', texto: Object.entries(TEMAS_SENSIVEIS).map(([t, d]) => `${t}: ${d}`).join('\n') },

  { id: 'chave-gemini', grupo: G.app, titulo: 'Chave do Gemini', texto: 'O Mestre é o Gemini, do Google. Pegue uma chave no Google AI Studio (link na Config) e cole na Config. Privacidade: no plano grátis o Google pode usar as conversas para melhorar os produtos dele e pessoas podem lê-las; com o faturamento ativo na chave (plano pago), o Google não usa suas conversas para treinar.' },
  { id: 'modelo', grupo: G.app, titulo: 'Modelos e custo', texto: 'O padrão é o Gemini 3.1 Flash-Lite, o mais barato: no plano pago, cerca de 600 turnos com R$ 10 (estimativa; varia com o tamanho da partida). Cada partida mostra na Ficha, em "Custo desta partida", quantos tokens já usou e quanto custou, em dólar, pelos preços do plano pago. O Google tira esse modelo do ar a partir de 07/05/2027; nesse dia ele some da lista e o padrão passa a ser o 3.5 Flash-Lite (cerca de 410 turnos). O 3.8 Flash narra melhor, mas faz só uns 220 turnos, e o preço dele dobra em 01/01/2027. Em "Outro modelo" dá para digitar o nome exato de outro modelo do Gemini. Troque na Config quando quiser.' },
  { id: 'jev', grupo: G.app, titulo: 'Jev (opcional)', texto: 'O Jev é outra IA, que não escreve, só julga. Com a chave dele na Config, a cada turno ele lê o guia inteiro e manda ao Mestre só os trechos que importam na cena (o Mestre gasta menos tokens) e depois confere a resposta: se seguiu o guia, se contou o resultado antes do dado, se inventou um dado, se esqueceu de registrar um item que você pegou, se aceitou um resultado que você mesmo declarou (como achar um tesouro ou ganhar XP) e se decidiu algo pelo seu personagem. Se algo deu errado, o Mestre refaz com o guia inteiro, sabendo o motivo. Gasta créditos do Jev (cerca de US$ 0,0014 por turno) e deixa o turno um pouco mais lento. Sem a chave, tudo funciona igual, só com o Gemini.' },
  { id: 'conta', grupo: G.app, titulo: 'Conta Google e sincronização', texto: 'Entrando com Google na Config, suas chaves, o modelo escolhido, as partidas e as histórias criadas ficam salvos na nuvem e voltam em outro celular. Sem conta, tudo fica só neste aparelho.' },
  { id: 'criar', grupo: G.app, titulo: 'Criar uma história', texto: 'Na aba Criar, escolha o que quiser (cenário, tom, estilo, espécie, classe, nível) ou deixe a IA decidir, escreva uma ideia se tiver e toque em Criar. A história nova aparece na Explorar como as outras.' },
];

const porId = new Map(TOPICOS.map((t) => [t.id, t]));
export const topico = (id: string) => porId.get(id);
export const GRUPOS = [...new Set(TOPICOS.map((t) => t.grupo))];
