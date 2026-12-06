export type GameStatus =
  | 'menu'
  | 'playing'
  | 'dying'
  | 'ready'
  | 'paused'
  | 'phaseclear'
  | 'gameover'
  | 'victory';

export type GameMode = 'expedition' | 'classic' | 'blizzard';
export type ControlScheme = 'split' | 'dpad' | 'swipe';
export type GraphicsQuality = 'high' | 'low';
export type ParkaSkin = 'aurora' | 'ember' | 'classic';
export type Language = 'pt' | 'en';

export type HazardKind = 'none' | 'crab' | 'clam';

export interface Floe {
  id: string;
  baseX: number;
  width: number;
  active: boolean;
  hazard: HazardKind;
  hazardPhase: number;
  brokenUntil: number;
  fragile: boolean;
  hp: number;
}

export interface Lane {
  index: number;
  z: number;
  speed: number;
  dir: 1 | -1;
  loop: number;
  floes: Floe[];
  scroll: number;
}

export interface PlayerState {
  x: number;
  y: number;
  z: number;
  row: number;
  dir: 1 | -1;
  jumping: boolean;
  jumpT: number;
  fromRow: number;
  toRow: number;
  fromZ: number;
  toZ: number;
  walk: number;
  invuln: number;
  dead: boolean;
  onIce: boolean;
}

export interface Bird {
  id: number;
  x: number;
  z: number;
  y: number;
  speed: number;
  phase: number;
  alive: boolean;
}

export interface Fish {
  id: number;
  x: number;
  z: number;
  vx: number;
  phase: number;
  life: number;
  alive: boolean;
}

export type DamageReason =
  | 'water'
  | 'edge'
  | 'crab'
  | 'clam'
  | 'goose'
  | 'bear'
  | 'freeze';

export interface FxParticle {
  id: number;
  kind: 'ice' | 'gold' | 'snow';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  size: number;
}

export interface HudPopup {
  id: number;
  text: string;
  tone: 'ice' | 'gold' | 'danger' | 'warm';
  x: number;
  z: number;
}

export type EngineEvent =
  | { type: 'collect'; points: number; blocks: number; streak: number; combo: number }
  | { type: 'fish' }
  | { type: 'flip' }
  | { type: 'blocks'; value: number }
  | { type: 'temp'; value: number }
  | { type: 'life'; reason: DamageReason }
  | { type: 'freeze' }
  | { type: 'phaseclear'; temp: number; blocks: number }
  | { type: 'jump' }
  | { type: 'land'; x: number; z: number }
  | { type: 'laneReset'; lane: number }
  | { type: 'popup'; text: string; tone: 'ice' | 'gold' | 'danger' | 'warm'; x: number; z: number };

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  flip: boolean;
}

export interface PhaseConfig {
  id: number;
  namePt: string;
  nameEn: string;
  subtitlePt: string;
  subtitleEn: string;
  auroraA: string;
  auroraB: string;
  waterDeep: string;
  waterShallow: string;
  skyTop: string;
  skyBottom: string;
  tempRate: number;
  speedBase: number;
  floes: number;
  floeWidth: number;
  hazardChance: number;
  birds: boolean;
  wind: number;
  fragile: boolean;
}

export interface AchievementDef {
  id: string;
  icon: string;
  titlePt: string;
  titleEn: string;
  descPt: string;
  descEn: string;
}

export interface RunStats {
  blocks: number;
  fish: number;
  phases: number;
  bestStreak: number;
}

export interface CareerStats {
  runs: number;
  bestScore: number;
  bestPhase: number;
  totalBlocks: number;
  totalFish: number;
  totalPhases: number;
}
