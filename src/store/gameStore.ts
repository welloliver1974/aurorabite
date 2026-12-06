import { create } from 'zustand';
import type {
  CareerStats,
  ControlScheme,
  DamageReason,
  GameMode,
  GameStatus,
  GraphicsQuality,
  HudPopup,
  Language,
  ParkaSkin,
} from '@/game/types';

const STORAGE_KEY = 'aurora_drift_v2';
const LEGACY_STORAGE_KEY = 'aurora_drift_v1';
const EXTRA_LIFE_STEP = 5000;
let popupSeq = 1;

export interface LastRun {
  score: number;
  phase: number;
  blocks: number;
  fish: number;
  phases: number;
  bestStreak: number;
  victory: boolean;
}

interface PersistedData {
  version?: number;
  highScores?: number[];
  mode?: GameMode;
  language?: Language;
  isMuted?: boolean;
  volume?: number;
  hapticsEnabled?: boolean;
  graphicsQuality?: GraphicsQuality;
  controlScheme?: ControlScheme;
  parkaSkin?: ParkaSkin;
  achievements?: string[];
  career?: CareerStats;
  tutorialSeen?: boolean;
}

function sanitizePersisted(raw: unknown): PersistedData {
  if (!raw || typeof raw !== 'object') return {};
  const data = raw as Record<string, unknown>;
  const out: PersistedData = {};
  if (Array.isArray(data.highScores)) {
    const scores = data.highScores.filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0);
    if (scores.length > 0) out.highScores = scores.slice(0, 5);
  }
  if (data.mode === 'expedition' || data.mode === 'classic' || data.mode === 'blizzard') out.mode = data.mode;
  if (data.language === 'pt' || data.language === 'en') out.language = data.language;
  if (typeof data.isMuted === 'boolean') out.isMuted = data.isMuted;
  if (typeof data.volume === 'number' && Number.isFinite(data.volume)) {
    out.volume = Math.max(0, Math.min(1, data.volume));
  }
  if (typeof data.hapticsEnabled === 'boolean') out.hapticsEnabled = data.hapticsEnabled;
  if (data.graphicsQuality === 'high' || data.graphicsQuality === 'low') out.graphicsQuality = data.graphicsQuality;
  if (data.controlScheme === 'split' || data.controlScheme === 'dpad' || data.controlScheme === 'swipe') {
    out.controlScheme = data.controlScheme;
  }
  if (data.parkaSkin === 'aurora' || data.parkaSkin === 'ember' || data.parkaSkin === 'classic') {
    out.parkaSkin = data.parkaSkin;
  }
  if (Array.isArray(data.achievements)) {
    out.achievements = data.achievements.filter((v): v is string => typeof v === 'string');
  }
  if (data.career && typeof data.career === 'object') {
    out.career = data.career as CareerStats;
  }
  if (typeof data.tutorialSeen === 'boolean') out.tutorialSeen = data.tutorialSeen;
  return out;
}

function loadPersisted(): PersistedData {
  if (typeof window === 'undefined') return {};
  try {
    const rawV2 = window.localStorage.getItem(STORAGE_KEY);
    if (rawV2) return sanitizePersisted(JSON.parse(rawV2));
    const rawV1 = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawV1) {
      const migrated = sanitizePersisted(JSON.parse(rawV1));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...migrated, version: 2 }));
      return migrated;
    }
    return {};
  } catch {
    return {};
  }
}

function savePersisted(state: GameStore) {
  if (typeof window === 'undefined') return;
  try {
    const payload: PersistedData = {
      version: 2,
      highScores: state.highScores,
      mode: state.mode,
      language: state.language,
      isMuted: state.isMuted,
      volume: state.volume,
      hapticsEnabled: state.hapticsEnabled,
      graphicsQuality: state.graphicsQuality,
      controlScheme: state.controlScheme,
      parkaSkin: state.parkaSkin,
      achievements: state.achievements,
      career: state.career,
      tutorialSeen: state.tutorialSeen,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // storage blocked: keep playing
  }
}

export interface GameStore {
  status: GameStatus;
  mode: GameMode;
  phase: number;
  score: number;
  highScores: number[];
  lives: number;
  blocks: number;
  temp: number;
  streak: number;
  maxStreak: number;
  fishCaught: number;
  blocksCollected: number;
  phasesCleared: number;
  phaseBonus: number;
  nextExtraLife: number;
  extraLifeId: number;
  damageThisPhase: boolean;
  phaseStartLives: number;
  lastDamageReason: DamageReason | null;
  lastRun: LastRun | null;
  isNewRecord: boolean;
  recentAchievement: string | null;

  sceneReady: boolean;
  loadProgress: number;
  language: Language;
  isMuted: boolean;
  volume: number;
  hapticsEnabled: boolean;
  popups: HudPopup[];
  graphicsQuality: GraphicsQuality;
  controlScheme: ControlScheme;
  parkaSkin: ParkaSkin;
  achievements: string[];
  career: CareerStats;
  tutorialSeen: boolean;
  tutorialOpen: boolean;
  resetCounter: number;

  setSceneReady: (ready: boolean) => void;
  setLoadProgress: (progress: number) => void;
  setMode: (mode: GameMode) => void;
  setLanguage: (language: Language) => void;
  setMuted: (muted: boolean) => void;
  toggleMute: () => void;
  setVolume: (volume: number) => void;
  setHapticsEnabled: (enabled: boolean) => void;
  pushPopup: (text: string, tone: HudPopup['tone'], x: number, z: number) => void;
  removePopup: (id: number) => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  setControlScheme: (scheme: ControlScheme) => void;
  setParkaSkin: (skin: ParkaSkin) => void;
  setTutorialSeen: (seen: boolean) => void;
  openTutorial: () => void;
  closeTutorial: () => void;

  startGame: (mode?: GameMode) => void;
  retry: () => void;
  returnToMenu: () => void;
  togglePause: () => void;
  resumeFromReady: () => void;
  finishDying: () => void;

  addScore: (points: number) => void;
  collectBlock: (points: number, blocks: number, streak: number) => void;
  catchFish: () => void;
  flipBlock: () => void;
  setBlocks: (blocks: number) => void;
  setTemp: (temp: number) => void;
  loseLife: (reason: DamageReason) => void;
  phaseClear: (temp: number, blocks: number) => void;
  nextPhase: () => void;
  unlockAchievement: (id: string) => void;
  clearRecentAchievement: () => void;
  resetProgress: () => void;
}

const initial = loadPersisted();

const DEFAULT_CAREER: CareerStats = {
  runs: 0,
  bestScore: 0,
  bestPhase: 0,
  totalBlocks: 0,
  totalFish: 0,
  totalPhases: 0,
};

function scoreboard(highScores: number[], score: number) {
  return [...highScores, score].sort((a, b) => b - a).slice(0, 5);
}

export const useGameStore = create<GameStore>((set, get) => ({
  status: 'menu',
  mode: initial.mode ?? 'expedition',
  phase: 1,
  score: 0,
  highScores: initial.highScores ?? [5000, 3200, 2100, 1400, 800],
  lives: 3,
  blocks: 0,
  temp: 5,
  streak: 0,
  maxStreak: 0,
  fishCaught: 0,
  blocksCollected: 0,
  phasesCleared: 0,
  phaseBonus: 0,
  nextExtraLife: EXTRA_LIFE_STEP,
  extraLifeId: 0,
  damageThisPhase: false,
  phaseStartLives: 3,
  lastDamageReason: null,
  lastRun: null,
  isNewRecord: false,
  recentAchievement: null,

  sceneReady: false,
  loadProgress: 0,
  language: initial.language ?? 'pt',
  isMuted: initial.isMuted ?? false,
  volume: initial.volume ?? 0.8,
  hapticsEnabled: initial.hapticsEnabled ?? true,
  popups: [],
  graphicsQuality: initial.graphicsQuality ?? 'high',
  controlScheme: initial.controlScheme ?? 'split',
  parkaSkin: initial.parkaSkin ?? 'aurora',
  achievements: initial.achievements ?? [],
  career: { ...DEFAULT_CAREER, ...(initial.career ?? {}) },
  tutorialSeen: initial.tutorialSeen ?? false,
  tutorialOpen: false,
  resetCounter: 0,

  setSceneReady: (sceneReady) => set({ sceneReady }),
  setLoadProgress: (loadProgress) => set({ loadProgress }),
  setMode: (mode) => {
    set({ mode });
    savePersisted(get());
  },
  setLanguage: (language) => {
    set({ language });
    savePersisted(get());
  },
  setMuted: (isMuted) => {
    set({ isMuted });
    savePersisted(get());
  },
  toggleMute: () => {
    set((s) => ({ isMuted: !s.isMuted }));
    savePersisted(get());
  },
  setVolume: (volume) => {
    set({ volume: Math.max(0, Math.min(1, volume)) });
    savePersisted(get());
  },
  setHapticsEnabled: (hapticsEnabled) => {
    set({ hapticsEnabled });
    savePersisted(get());
  },
  pushPopup: (text, tone, x, z) => {
    const id = popupSeq++;
    set((s) => ({ popups: [...s.popups.slice(-5), { id, text, tone, x, z }] }));
  },
  removePopup: (id) => {
    set((s) => ({ popups: s.popups.filter((p) => p.id !== id) }));
  },
  setGraphicsQuality: (graphicsQuality) => {
    set({ graphicsQuality });
    savePersisted(get());
  },
  setControlScheme: (controlScheme) => {
    set({ controlScheme });
    savePersisted(get());
  },
  setParkaSkin: (parkaSkin) => {
    set({ parkaSkin });
    savePersisted(get());
  },
  setTutorialSeen: (tutorialSeen) => {
    set({ tutorialSeen });
    savePersisted(get());
  },
  openTutorial: () => set({ tutorialOpen: true }),
  closeTutorial: () => {
    set({ tutorialOpen: false, tutorialSeen: true });
    savePersisted(get());
  },

  startGame: (mode) => {
    const nextMode = mode ?? get().mode;
    set((s) => ({
      mode: nextMode,
      status: 'playing',
      phase: 1,
      score: 0,
      lives: 3,
      blocks: 0,
      temp: 5,
      streak: 0,
      maxStreak: 0,
      fishCaught: 0,
      blocksCollected: 0,
      phasesCleared: 0,
      phaseBonus: 0,
      nextExtraLife: EXTRA_LIFE_STEP,
      extraLifeId: 0,
      damageThisPhase: false,
      phaseStartLives: 3,
      lastDamageReason: null,
      lastRun: null,
      isNewRecord: false,
      recentAchievement: null,
      tutorialOpen: false,
      resetCounter: s.resetCounter + 1,
      career: { ...s.career, runs: s.career.runs + 1 },
    }));
    savePersisted(get());
  },

  retry: () => get().startGame(get().mode),

  returnToMenu: () =>
    set({
      status: 'menu',
      lastDamageReason: null,
      recentAchievement: null,
      tutorialOpen: false,
    }),

  togglePause: () =>
    set((s) => {
      if (s.status === 'playing') return { status: 'paused' };
      if (s.status === 'paused') return { status: 'playing' };
      return s;
    }),

  finishDying: () => {
    if (get().status !== 'dying') return;
    set({ status: 'ready' });
  },

  resumeFromReady: () => {
    if (get().status !== 'ready') return;
    set({ status: 'playing', lastDamageReason: null });
  },

  addScore: (points) => {
    if (points <= 0) return;
    const s = get();
    let score = s.score + points;
    let lives = s.lives;
    let nextExtraLife = s.nextExtraLife;
    let extraLifeId = s.extraLifeId;
    while (score >= nextExtraLife && lives < 5) {
      lives += 1;
      nextExtraLife += EXTRA_LIFE_STEP;
      extraLifeId += 1;
    }
    set({ score, lives, nextExtraLife, extraLifeId });
    if (score >= 5000) get().unlockAchievement('score_5000');
  },

  collectBlock: (points, blocks, streak) => {
    get().addScore(points);
    const maxStreak = Math.max(get().maxStreak, streak);
    set((s) => ({
      blocks,
      streak,
      maxStreak,
      blocksCollected: s.blocksCollected + 1,
    }));
    if (blocks >= 16) get().unlockAchievement('perfect_16');
    if (streak >= 10) get().unlockAchievement('streak_10');
  },

  catchFish: () => {
    const fishCaught = get().fishCaught + 1;
    const mult = get().mode === 'blizzard' ? 1.5 : 1;
    set({ fishCaught });
    get().addScore(Math.round(200 * mult));
    if (fishCaught >= 10) get().unlockAchievement('fish_10');
  },

  flipBlock: () => {
    set((s) => ({ blocks: Math.max(0, s.blocks - 1) }));
  },

  setBlocks: (blocks) => set({ blocks }),

  setTemp: (temp) => set({ temp }),

  loseLife: (reason) => {
    const s = get();
    if (s.status !== 'playing') return;
    const lives = s.lives - 1;
    const damageThisPhase = true;
    if (lives <= 0) {
      const isNewRecord = s.score > 0 && s.score > (s.highScores[0] ?? 0);
      const highScores = scoreboard(s.highScores, s.score);
      const career: CareerStats = {
        runs: s.career.runs,
        bestScore: Math.max(s.career.bestScore, s.score),
        bestPhase: Math.max(s.career.bestPhase, s.phase),
        totalBlocks: s.career.totalBlocks + s.blocksCollected,
        totalFish: s.career.totalFish + s.fishCaught,
        totalPhases: s.career.totalPhases + s.phasesCleared,
      };
      const lastRun: LastRun = {
        score: s.score,
        phase: s.phase,
        blocks: s.blocksCollected,
        fish: s.fishCaught,
        phases: s.phasesCleared,
        bestStreak: s.maxStreak,
        victory: false,
      };
      set({
        lives: 0,
        status: 'gameover',
        damageThisPhase,
        lastDamageReason: reason,
        highScores,
        isNewRecord,
        career,
        lastRun,
      });
      savePersisted(get());
      return;
    }
    set({ lives, status: 'dying', damageThisPhase, lastDamageReason: reason });
  },

  phaseClear: (temp, blocks) => {
    const s = get();
    if (s.status !== 'playing') return;
    const multiplier = s.mode === 'blizzard' ? 1.5 : 1;
    const bonus = Math.max(0, Math.round((temp + 40) * 8 * s.phase * multiplier));
    const phasesCleared = s.phasesCleared + 1;
    set({ status: 'phaseclear', phaseBonus: bonus, phasesCleared, blocks });
    get().addScore(bonus);
    get().unlockAchievement('first_shelter');
    if (s.mode === 'blizzard') get().unlockAchievement('blizzard_survivor');
    if (!s.damageThisPhase) get().unlockAchievement('untouchable');
    savePersisted(get());
  },

  nextPhase: () => {
    const s = get();
    if (s.mode === 'expedition' && s.phase >= 12) {
      const isNewRecord = s.score > 0 && s.score > (s.highScores[0] ?? 0);
      const highScores = scoreboard(s.highScores, s.score);
      const career: CareerStats = {
        runs: s.career.runs,
        bestScore: Math.max(s.career.bestScore, s.score),
        bestPhase: Math.max(s.career.bestPhase, s.phase),
        totalBlocks: s.career.totalBlocks + s.blocksCollected,
        totalFish: s.career.totalFish + s.fishCaught,
        totalPhases: s.career.totalPhases + s.phasesCleared,
      };
      const lastRun: LastRun = {
        score: s.score,
        phase: s.phase,
        blocks: s.blocksCollected,
        fish: s.fishCaught,
        phases: s.phasesCleared,
        bestStreak: s.maxStreak,
        victory: true,
      };
      set({ status: 'victory', highScores, isNewRecord, career, lastRun });
      get().unlockAchievement('expedition_clear');
      savePersisted(get());
      return;
    }

    set((state) => ({
      status: 'playing',
      phase: state.phase + 1,
      blocks: 0,
      temp: 5,
      streak: 0,
      phaseBonus: 0,
      damageThisPhase: false,
      phaseStartLives: state.lives,
      lastDamageReason: null,
      resetCounter: state.resetCounter + 1,
    }));
  },

  unlockAchievement: (id) => {
    const s = get();
    if (s.achievements.includes(id)) return;
    set({ achievements: [...s.achievements, id], recentAchievement: id });
    savePersisted(get());
  },

  clearRecentAchievement: () => set({ recentAchievement: null }),

  resetProgress: () => {
    const career: CareerStats = { ...DEFAULT_CAREER };
    set({
      highScores: [5000, 3200, 2100, 1400, 800],
      achievements: [],
      career,
      lastRun: null,
      isNewRecord: false,
      recentAchievement: null,
    });
    savePersisted(get());
  },
}));

if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {
  (window as unknown as { __store?: typeof useGameStore }).__store = useGameStore;
}
