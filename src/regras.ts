// Listas do jogo. Lore e categorias vêm do GUIA (guia/GUIA.md); mecânica do SRD 5.2.1,
// que o próprio guia manda usar (seções 2.1 e 2.2).

export const ATRIBUTOS = ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'] as const;
export type Atributo = (typeof ATRIBUTOS)[number];
export const NOME_ATRIBUTO: Record<Atributo, string> = {
  FOR: 'Força', DES: 'Destreza', CON: 'Constituição', INT: 'Inteligência', SAB: 'Sabedoria', CAR: 'Carisma',
};

// Guia 1.4: as 10 espécies básicas do PHB 2024.
export const ESPECIES = ['Aasimar', 'Anão', 'Draconato', 'Elfo', 'Gnomo', 'Golias', 'Halfling', 'Humano', 'Orc', 'Tiefling'] as const;
export type Especie = (typeof ESPECIES)[number];

// Classes do SRD 5.2.1 + Artífice (guia 1.9: Eberron: Forge of the Artificer).
export const CLASSES = {
  'Bárbaro': { dado: 12, prioridade: ['FOR', 'CON', 'DES', 'SAB', 'CAR', 'INT'], salvaguardas: ['FOR', 'CON'] },
  'Bardo': { dado: 8, prioridade: ['CAR', 'DES', 'CON', 'SAB', 'INT', 'FOR'], salvaguardas: ['DES', 'CAR'] },
  'Bruxo': { dado: 8, prioridade: ['CAR', 'CON', 'DES', 'SAB', 'INT', 'FOR'], salvaguardas: ['SAB', 'CAR'] },
  'Clérigo': { dado: 8, prioridade: ['SAB', 'CON', 'FOR', 'DES', 'CAR', 'INT'], salvaguardas: ['SAB', 'CAR'] },
  'Druida': { dado: 8, prioridade: ['SAB', 'CON', 'DES', 'INT', 'CAR', 'FOR'], salvaguardas: ['INT', 'SAB'] },
  'Feiticeiro': { dado: 6, prioridade: ['CAR', 'CON', 'DES', 'SAB', 'INT', 'FOR'], salvaguardas: ['CON', 'CAR'] },
  'Guerreiro': { dado: 10, prioridade: ['FOR', 'CON', 'DES', 'SAB', 'CAR', 'INT'], salvaguardas: ['FOR', 'CON'] },
  'Ladino': { dado: 8, prioridade: ['DES', 'CON', 'INT', 'SAB', 'CAR', 'FOR'], salvaguardas: ['DES', 'INT'] },
  'Mago': { dado: 6, prioridade: ['INT', 'CON', 'DES', 'SAB', 'CAR', 'FOR'], salvaguardas: ['INT', 'SAB'] },
  'Monge': { dado: 8, prioridade: ['DES', 'SAB', 'CON', 'FOR', 'INT', 'CAR'], salvaguardas: ['FOR', 'DES'] },
  'Paladino': { dado: 10, prioridade: ['FOR', 'CAR', 'CON', 'SAB', 'DES', 'INT'], salvaguardas: ['SAB', 'CAR'] },
  'Patrulheiro': { dado: 10, prioridade: ['DES', 'SAB', 'CON', 'FOR', 'INT', 'CAR'], salvaguardas: ['FOR', 'DES'] },
  'Artífice': { dado: 8, prioridade: ['INT', 'CON', 'DES', 'SAB', 'CAR', 'FOR'], salvaguardas: ['CON', 'INT'] },
} satisfies Record<string, { dado: number; prioridade: Atributo[]; salvaguardas: Atributo[] }>;
export type Classe = keyof typeof CLASSES;
export const NOMES_CLASSES = Object.keys(CLASSES) as Classe[];

// Guia 1.8: cenários oficiais.
export const CENARIOS = [
  'Forgotten Realms', 'Greyhawk', 'Dragonlance', 'Eberron', 'Ravenloft', 'Dark Sun', 'Planescape',
  'Spelljammer', 'Mystara', 'Exandria', 'Theros', 'Ravnica', 'Strixhaven', 'Eldraine',
] as const;
export type Cenario = (typeof CENARIOS)[number];

// Guia 2.5 (heroico, sombrio, humor) + 1.8 (horror gótico de Ravenloft, épico de Dragonlance).
export const TONS = ['heroico', 'sombrio', 'horror', 'humor', 'épico'] as const;
export type Tom = (typeof TONS)[number];

// Guia 3.3: os três pilares.
export const PILARES = ['combate', 'exploracao', 'social'] as const;
export type Pilar = (typeof PILARES)[number];
export const NOME_PILAR: Record<Pilar, string> = { combate: 'Mais luta', exploracao: 'Mais exploração', social: 'Mais conversa' };

export const PERICIAS: Record<string, Atributo> = {
  'Acrobacia': 'DES', 'Arcanismo': 'INT', 'Atletismo': 'FOR', 'Atuação': 'CAR', 'Enganação': 'CAR',
  'Furtividade': 'DES', 'História': 'INT', 'Intimidação': 'CAR', 'Intuição': 'SAB', 'Investigação': 'INT',
  'Lidar com Animais': 'SAB', 'Medicina': 'SAB', 'Natureza': 'INT', 'Percepção': 'SAB', 'Persuasão': 'CAR',
  'Prestidigitação': 'DES', 'Religião': 'INT', 'Sobrevivência': 'SAB',
};

// Guia 2.5: "rolagem de atributos ou standard array".
export const ARRANJO_PADRAO = [15, 14, 13, 12, 10, 8];

export const proficiencia = (nivel: number) => 2 + Math.floor((Math.max(1, nivel) - 1) / 4);

// Guia 3.4: orçamento de XP por personagem (DMG 2024).
export const ORCAMENTO_XP: Record<number, [baixa: number, moderada: number, alta: number]> = {
  1: [50, 75, 100], 2: [100, 150, 200], 3: [150, 225, 400], 4: [250, 375, 500], 5: [500, 750, 1100],
  10: [1600, 2300, 3100], 15: [3300, 5400, 7800], 20: [6400, 13200, 22000],
};

// SRD 5.2.1: XP mínimo para cada nível (índice 0 = nível 1).
export const XP_NIVEL = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];
export const xpMinimo = (nivel: number) => XP_NIVEL[Math.min(20, Math.max(1, nivel)) - 1];
export const xpProximo = (nivel: number): number | undefined => XP_NIVEL[nivel];

// SRD 5.2.1: Aumento no Valor de Atributo nos níveis 4, 8, 12 e 16 (Guerreiro também 6 e 14; Ladino também 10).
// shortcut: o nível 19 (Dádiva Épica) e os outros talentos ficam de fora; incluir quando alguém pedir talentos.
const NIVEIS_AUMENTO: Partial<Record<Classe, number[]>> = { Guerreiro: [6, 14], Ladino: [10] };
export const aumentosAte = (classe: Classe, nivel: number) =>
  [4, 8, 12, 16, ...(NIVEIS_AUMENTO[classe] ?? [])].filter((n) => n <= nivel).length;

// Guia 2.5: progressão por marco ou XP, decidida na sessão zero.
export type Progressao = 'xp' | 'marco';

// Item do inventário. `local` é 'corpo' (equipado) ou o id do recipiente onde está guardado.
// Recipiente é o item que tem `capacidade` (kg).
export type Item = { id: string; nome: string; kg: number; qtd: number; local: string; capacidade?: number };

export type Ficha = {
  nome: string;
  especie: Especie;
  classe: Classe;
  antecedente: string;
  nivel: number;
  xp: number;
  atributos: Record<Atributo, number>;
  pvMax: number;
  pv: number;
  ca: number;
  pericias: string[];
  itens: Item[];
  magias: string[];
  aumentos?: number; // aumentos de atributo ainda não usados
  morte?: { sucessos: number; falhas: number; estavel?: boolean }; // só com 0 PV (SRD: salvaguardas contra a morte)
  morto?: boolean;
};

// --- Textos para o jogador (Manual e dicas). SRD 5.2.1 e GUIA. ---

export const DESCRICAO_ATRIBUTO: Record<Atributo, string> = {
  FOR: 'Força física. Entra no ataque e no dano com armas corpo a corpo (que não sejam de acuidade), em Atletismo (escalar, nadar, empurrar, agarrar) e define quanto você carrega: FOR × 7,5 kg.',
  DES: 'Agilidade e reflexos. Soma na CA com armadura leve ou média e na iniciativa, entra no ataque e no dano à distância e com armas de acuidade, e em Acrobacia, Furtividade e Prestidigitação. Salva você de explosões e armadilhas.',
  CON: 'Vigor e saúde. Soma nos seus PV a cada nível, ajuda a resistir a venenos e doenças e a manter a concentração numa magia quando você leva dano.',
  INT: 'Raciocínio e memória. Entra em Arcanismo, História, Investigação, Natureza e Religião. É o atributo de magia do Mago e do Artífice.',
  SAB: 'Percepção e bom senso. Entra em Percepção, Intuição, Sobrevivência, Medicina e Lidar com Animais e resiste a magias que mexem com a mente. É o atributo de magia do Clérigo, do Druida e do Patrulheiro.',
  CAR: 'Presença e força de personalidade. Entra em Persuasão, Enganação, Intimidação e Atuação. É o atributo de magia do Bardo, do Bruxo, do Feiticeiro e do Paladino.',
};
export const SOBRE_MODIFICADOR = 'O número grande é o valor do atributo; o pequeno (+2, −1…) é o modificador, (valor − 10) ÷ 2 arredondado para baixo. É o modificador que entra nas rolagens.';

export const DESCRICAO_PERICIA: Record<string, string> = {
  'Acrobacia': 'Manter o equilíbrio, dar cambalhotas, andar no gelo ou numa corda bamba, escapar de um agarrão.',
  'Arcanismo': 'Reconhecer magias, itens mágicos, símbolos arcanos e lembrar o que se sabe sobre os planos.',
  'Atletismo': 'Escalar, saltar, nadar contra a correnteza, empurrar, derrubar ou agarrar alguém.',
  'Atuação': 'Entreter com música, dança, teatro ou uma boa história; distrair uma plateia.',
  'Enganação': 'Mentir de forma convincente, blefar, disfarçar suas intenções.',
  'Furtividade': 'Esconder-se e se mover sem ser visto nem ouvido.',
  'História': 'Lembrar reinos, guerras, lendas, pessoas importantes e acontecimentos antigos.',
  'Intimidação': 'Pressionar alguém com ameaças, hostilidade ou demonstração de força.',
  'Intuição': 'Perceber se alguém mente, ler intenções e o humor de quem fala com você.',
  'Investigação': 'Procurar pistas, deduzir, achar armadilhas e compartimentos secretos analisando com calma.',
  'Lidar com Animais': 'Acalmar um animal, conduzir uma montaria, entender o que um bicho quer.',
  'Medicina': 'Estabilizar um aliado caído, diagnosticar doenças e venenos.',
  'Natureza': 'Conhecer terrenos, plantas, animais e o clima.',
  'Percepção': 'Notar algo com os sentidos: um barulho, um vulto, um cheiro; evitar ser emboscado.',
  'Persuasão': 'Convencer com tato e boa-fé, negociar, fazer amizade.',
  'Prestidigitação': 'Truques de mão: bater carteira, esconder ou plantar um objeto.',
  'Religião': 'Conhecer deuses, ritos, símbolos sagrados e cultos.',
  'Sobrevivência': 'Rastrear, caçar, achar o caminho no mato e prever o tempo.',
};

export const DESCRICAO_ESPECIE: Record<Especie, string> = {
  'Aasimar': 'Mortais com centelha celestial. Resistência a dano necrótico e radiante, Visão no Escuro (18 m), Mãos Curativas (cura um aliado pelo toque, 1 vez por descanso longo) e o truque Luz. No nível 3, a Revelação Celestial (asas, aura radiante ou sombria) aumenta o dano por 1 minuto. Combina com protetores e curandeiros.',
  'Anão': 'Robustos como a pedra. Visão no Escuro (36 m), Resiliência Anã (resistência a veneno e vantagem contra ficar envenenado), Robustez Anã (+1 PV máximo por nível) e Conhecimento da Pedra (sente tremores pela pedra por 10 minutos). Combina com linha de frente difícil de derrubar.',
  'Draconato': 'Descendentes de dragões. Escolhe a cor do ancestral, que define o tipo de dano: Arma de Sopro (cone ou linha que causa dano, cresce com o nível), resistência a esse tipo de dano e Visão no Escuro (18 m). No nível 5 ganha asas por 10 minutos (Voo Dracônico). Combina com quem gosta de impacto.',
  'Elfo': 'Graciosos e de vida longa. Visão no Escuro (18 m), Ancestralidade Feérica (vantagem contra ser enfeitiçado), Sentidos Aguçados (perícia em Intuição, Percepção ou Sobrevivência) e Transe (descanso longo em 4 horas). A linhagem (Drow, Alto Elfo ou Elfo da Floresta) dá magias extras. Combina com exploradores e conjuradores.',
  'Gnomo': 'Pequenos, curiosos e espertos. Visão no Escuro (18 m) e Astúcia Gnômica (vantagem nas salvaguardas de INT, SAB e CAR). A linhagem dá truques: Gnomo da Floresta fala com animais e cria ilusões; Gnomo das Rochas faz pequenos mecanismos. Combina com magos e inventores.',
  'Golias': 'Descendentes de gigantes, altos e fortes. Deslocamento de 10,5 m, Constituição Poderosa (carrega mais e escapa fácil de agarrões) e um poder de ancestral gigante (teleporte curto, dano de fogo, frio ou trovão, derrubar, reduzir dano). No nível 5 fica Grande por 10 minutos. Combina com combatentes.',
  'Halfling': 'Pequenos e de sorte. Sorte (quando tira 1 no d20, rola de novo), Bravura (vantagem contra medo), Agilidade (passa pelo espaço de criaturas maiores) e Naturalmente Furtivo (esconde-se atrás de criaturas maiores). Combina com ladinos e com quem gosta de se safar.',
  'Humano': 'Versáteis e ambiciosos. Engenhoso (Inspiração Heroica a cada descanso longo: rola de novo um dado), Habilidoso (perícia extra) e Versátil (um talento de origem a mais). Combina com qualquer classe.',
  'Orc': 'Fortes e resistentes. Ímpeto de Adrenalina (Disparada como ação bônus e ganha PV temporários), Visão no Escuro (36 m) e Resistência Implacável (quando cairia a 0 PV, fica com 1, uma vez por descanso longo). Combina com quem gosta da linha de frente.',
  'Tiefling': 'Marcados por um legado dos planos inferiores. Visão no Escuro (18 m), Presença Sobrenatural (truque Taumaturgia) e Legado Infernal (Abissal: veneno; Ctônico: necrótico; Infernal: fogo), que dá resistência e magias nos níveis 1, 3 e 5. Combina com bruxos e feiticeiros.',
};

export const DESCRICAO_CLASSE: Record<Classe, string> = {
  'Bárbaro': 'Guerreiro movido pela Fúria: mais dano, resistência a dano físico e muitos PV (d12). Atributo principal: FOR. Para quem quer entrar na briga e aguentar pancada.',
  'Bardo': 'Artista com magia: inspira aliados, conhece muitas perícias e conjura com CAR (d8). Bom em conversa, apoio e improviso.',
  'Bruxo': 'Fez um pacto com um patrono poderoso. Rajada Mística à distância e magias que voltam num descanso curto; conjura com CAR (d8). Para quem quer poder com um preço.',
  'Clérigo': 'Servo de um deus: cura, protege e castiga com magia divina, usa armadura e escudo; conjura com SAB (d8). Ótimo para sobreviver sozinho.',
  'Druida': 'Guardião da natureza: magias de terra, plantas e feras e a Forma Selvagem (vira um animal); conjura com SAB (d8). Para exploradores.',
  'Feiticeiro': 'Magia no sangue: menos magias, mas Metamagia para moldá-las (dobrar alcance, acelerar); conjura com CAR (d6, frágil). Para quem quer explosões de poder.',
  'Guerreiro': 'Mestre das armas e armaduras: mais ataques, Retomar o Fôlego e Surto de Ação (d10). Atributo principal: FOR ou DES. Simples e muito eficiente.',
  'Ladino': 'Especialista em perícias e furtividade: Ataque Furtivo, Ação Astuta (esconder-se ou correr como ação bônus) e Especialização (d8). Atributo principal: DES. Para quem gosta de astúcia.',
  'Mago': 'Estudioso da magia arcana, com a maior lista de magias e um grimório; conjura com INT (d6, frágil). Resolve quase tudo, se tiver a magia certa.',
  'Monge': 'Lutador de artes marciais: golpes rápidos, muita mobilidade e Foco para técnicas especiais (d8). Atributos: DES e SAB.',
  'Paladino': 'Guerreiro sagrado de um juramento: armadura pesada, Golpe Divino, Imposição de Mãos (cura) e auras de proteção (d10). Atributos: FOR e CAR.',
  'Patrulheiro': 'Caçador e explorador: Marca do Caçador, magia da natureza e ótimo em ermos e rastreio (d10). Atributos: DES e SAB.',
  'Artífice': 'Inventor mágico de Eberron: infunde itens com magia e cria engenhocas; conjura com INT (d8). Só existe no cenário Eberron.',
};

// Guia 1.8.
export const DESCRICAO_CENARIO: Record<Cenario, string> = {
  'Forgotten Realms': 'Toril/Faerûn: alta fantasia clássica, com muitos deuses, facções e ruínas. O cenário padrão.',
  'Greyhawk': 'Oerth: o cenário original de Gygax, espada e feitiçaria; a Cidade Livre de Greyhawk, Iuz, Vecna.',
  'Dragonlance': 'Krynn: épico de guerra, com dragões, draconianos, kender e a Guerra da Lança.',
  'Eberron': 'Khorvaire: fantasia pulp e noir com magitecnologia, trens elementais, aeronaves e forjados. Único cenário com Artífice.',
  'Ravenloft': 'Domínios do Pavor: horror gótico, semiplanos-prisão cercados pelas Brumas (Strahd e outros Senhores Sombrios).',
  'Dark Sun': 'Athas: pós-apocalipse no deserto, reis-feiticeiros, magia que mata a terra e psiônicos.',
  'Planescape': 'Sigil e os Planos: filosofia, facções e portais; a crença molda a realidade.',
  'Spelljammer': 'Wildspace e o Mar Astral: fantasia espacial com navios voadores.',
  'Mystara': 'O "Mundo Conhecido" do D&D Básico dos anos 80: Karameikos, Glantri, o Mundo Oco.',
  'Exandria': 'O mundo de Critical Role: Tal\'Dorei, Wildemount e a Calamidade.',
  'Theros': 'Mundo de Magic inspirado na mitologia grega: deuses, heróis e monstros lendários.',
  'Ravnica': 'Mundo de Magic que é uma cidade sem fim, governada por guildas.',
  'Strixhaven': 'Mundo de Magic numa universidade de magia.',
  'Eldraine': 'Mundo de Magic de contos de fadas e cavaleiros.',
};

// Guia 3.3.
export const DESCRICAO_PILAR: Record<Pilar, string> = {
  combate: 'Lutas contra monstros e inimigos, com rolagens de ataque, dano e táticas.',
  exploracao: 'Viajar, descobrir lugares, desarmar armadilhas, resolver enigmas e sobreviver nos ermos.',
  social: 'Conversar, negociar, investigar pessoas, convencer, enganar ou intimidar NPCs.',
};
