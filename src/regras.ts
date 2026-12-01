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

export type Ficha = {
  nome: string;
  especie: Especie;
  classe: Classe;
  antecedente: string;
  nivel: number;
  atributos: Record<Atributo, number>;
  pvMax: number;
  pv: number;
  ca: number;
  pericias: string[];
  equipamento: string[];
  magias: string[];
};
