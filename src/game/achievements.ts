import type { AchievementDef } from './types';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_shelter',
    icon: '🏠',
    titlePt: 'Primeiro Abrigo',
    titleEn: 'First Shelter',
    descPt: 'Complete a primeira fase.',
    descEn: 'Complete the first phase.',
  },
  {
    id: 'perfect_16',
    icon: '🧊',
    titlePt: 'Coletor Perfeito',
    titleEn: 'Perfect Collector',
    descPt: 'Colete 16 blocos em uma fase.',
    descEn: 'Collect 16 blocks in one phase.',
  },
  {
    id: 'streak_10',
    icon: '⚡',
    titlePt: 'Sequência Glacial',
    titleEn: 'Glacial Streak',
    descPt: 'Colete 10 blocos seguidos.',
    descEn: 'Collect 10 blocks in a row.',
  },
  {
    id: 'fish_10',
    icon: '🐟',
    titlePt: 'Pescador Ártico',
    titleEn: 'Arctic Angler',
    descPt: 'Pegue 10 peixes em uma expedição.',
    descEn: 'Catch 10 fish in one run.',
  },
  {
    id: 'score_5000',
    icon: '🏆',
    titlePt: 'Lenda do Gelo',
    titleEn: 'Ice Legend',
    descPt: 'Alcance 5.000 pontos.',
    descEn: 'Reach 5,000 points.',
  },
  {
    id: 'untouchable',
    icon: '🛡️',
    titlePt: 'Intocável',
    titleEn: 'Untouchable',
    descPt: 'Complete uma fase sem perder vida.',
    descEn: 'Complete a phase without losing a life.',
  },
  {
    id: 'blizzard_survivor',
    icon: '🌨️',
    titlePt: 'Sobrevivente da Nevasca',
    titleEn: 'Blizzard Survivor',
    descPt: 'Complete uma fase no modo Nevasca.',
    descEn: 'Complete a phase in Blizzard mode.',
  },
  {
    id: 'expedition_clear',
    icon: '🌌',
    titlePt: 'Expedição Completa',
    titleEn: 'Expedition Complete',
    descPt: 'Conclua as 12 fases da campanha.',
    descEn: 'Complete all 12 campaign phases.',
  },
];

export const ACHIEVEMENT_MAP = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a]),
) as Record<string, AchievementDef>;
