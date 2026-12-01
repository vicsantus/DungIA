import type { Atributo, Cenario, Classe, Especie, Pilar, Tom } from '../regras';
import { DARKSUN_MYSTARA } from './darksun-mystara';
import { DRAGONLANCE } from './dragonlance';
import { EBERRON } from './eberron';
import { GREYHAWK } from './greyhawk';
import { OUTROS_MUNDOS } from './outros-mundos';
import { PLANOS } from './planos';
import { RAVENLOFT } from './ravenloft';
import { REINOS_1 } from './reinos-1';
import { REINOS_2 } from './reinos-2';

// Preparação do "Mestre Preguiçoso" (guia 3.2) + NPCs (3.5) + frente e dilema (3.6).
export type Historia = {
  id: string;
  titulo: string;
  sinopse: string;
  cenario: Cenario;
  local: string;
  tom: Tom;
  pilares: Record<Pilar, number>; // peso 1-3; o pilar com 3 é o foco
  nivel: number;
  personagem: {
    especie: Especie;
    classe: Classe;
    antecedente: string;
    conceito: string;
    gancho: string;
    bonus: [Atributo, Atributo]; // +2, +1 do antecedente (guia 1.4)
    pericias: string[];
    equipamento: string[];
    magias?: string[];
    ca: number;
  };
  inicio: string;
  cenas: string[];
  segredos: string[];
  locais: { nome: string; aspectos: string[] }[];
  npcs: { nome: string; desejo: string; medo: string; traco: string }[];
  monstros: string[];
  recompensas: string[];
  frente: { ameaca: string; objetivo: string; pressagios: string[] };
  dilema: string;
  custom?: boolean;
};

export const HISTORIAS: Historia[] = [
  ...REINOS_1, ...REINOS_2, ...RAVENLOFT, ...GREYHAWK, ...EBERRON,
  ...DRAGONLANCE, ...PLANOS, ...DARKSUN_MYSTARA, ...OUTROS_MUNDOS,
];

export type Faixa = 'iniciante' | 'intermediario' | 'avancado';
export const FAIXAS: Record<Faixa, [string, number, number]> = {
  iniciante: ['Nível 1–4', 1, 4],
  intermediario: ['Nível 5–10', 5, 10],
  avancado: ['Nível 11–20', 11, 20],
};

export type Filtro = {
  texto?: string;
  pilar?: Pilar;
  classe?: Classe;
  especie?: Especie;
  cenario?: Cenario;
  tom?: Tom;
  faixa?: Faixa;
};

const normalizar = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function filtrar(lista: Historia[], f: Filtro) {
  const t = normalizar(f.texto?.trim() ?? '');
  return lista.filter((h) => {
    const p = h.personagem;
    if (f.pilar && h.pilares[f.pilar] < 3) return false;
    if (f.classe && p.classe !== f.classe) return false;
    if (f.especie && p.especie !== f.especie) return false;
    if (f.cenario && h.cenario !== f.cenario) return false;
    if (f.tom && h.tom !== f.tom) return false;
    if (f.faixa && (h.nivel < FAIXAS[f.faixa][1] || h.nivel > FAIXAS[f.faixa][2])) return false;
    return !t || normalizar([h.titulo, h.sinopse, h.local, h.cenario, p.conceito, p.antecedente].join(' ')).includes(t);
  });
}
