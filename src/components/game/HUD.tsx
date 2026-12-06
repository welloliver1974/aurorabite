'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Gamepad2,
  Gauge,
  Heart,
  HelpCircle,
  Home,
  Info,
  Languages,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Shield,
  Snowflake,
  Sparkles,
  Star,
  Thermometer,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { ACHIEVEMENTS, ACHIEVEMENT_MAP } from '@/game/achievements';
import { COMBO_WINDOW, engine, NEED_BLOCKS } from '@/game/engine';
import { getPhaseConfig } from '@/game/levels';
import { input } from '@/game/input';
import type {
  ControlScheme,
  DamageReason,
  GameMode,
  GraphicsQuality,
  HudPopup,
  Language,
  ParkaSkin,
} from '@/game/types';
import { strings, type StringKey } from '@/i18n/strings';
import { useGameStore } from '@/store/gameStore';
import { haptics } from '@/utils/haptics';
import { soundEngine } from '@/utils/soundEngine';
import { APP_VERSION } from '@/utils/version';
import { MobileControls } from './MobileControls';

type ModalKind = 'achievements' | 'settings' | 'tutorial' | 'scores' | 'quit' | null;

const PARKA_COLORS: Record<ParkaSkin, string> = {
  aurora: 'linear-gradient(135deg,#7dffc8,#5ee6ff)',
  ember: 'linear-gradient(135deg,#ffd166,#ff7a45)',
  classic: 'linear-gradient(135deg,#ffffff,#b9d8e8)',
};

const DAMAGE_KEY: Record<DamageReason, StringKey> = {
  water: 'damageWater',
  edge: 'damageEdge',
  crab: 'damageCrab',
  clam: 'damageClam',
  goose: 'damageGoose',
  bear: 'damageBear',
  freeze: 'damageFreeze',
};

function formatNumber(value: number, language: Language) {
  return value.toLocaleString(language === 'pt' ? 'pt-BR' : 'en-US');
}

export function HUD() {
  const status = useGameStore((s) => s.status);
  const mode = useGameStore((s) => s.mode);
  const phase = useGameStore((s) => s.phase);
  const score = useGameStore((s) => s.score);
  const highScores = useGameStore((s) => s.highScores);
  const lives = useGameStore((s) => s.lives);
  const blocks = useGameStore((s) => s.blocks);
  const streak = useGameStore((s) => s.streak);
  const lastDamageReason = useGameStore((s) => s.lastDamageReason);
  const lastRun = useGameStore((s) => s.lastRun);
  const isNewRecord = useGameStore((s) => s.isNewRecord);
  const phaseBonus = useGameStore((s) => s.phaseBonus);
  const recentAchievement = useGameStore((s) => s.recentAchievement);
  const language = useGameStore((s) => s.language);
  const isMuted = useGameStore((s) => s.isMuted);
  const volume = useGameStore((s) => s.volume);
  const hapticsEnabled = useGameStore((s) => s.hapticsEnabled);
  const popups = useGameStore((s) => s.popups);
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);
  const controlScheme = useGameStore((s) => s.controlScheme);
  const parkaSkin = useGameStore((s) => s.parkaSkin);
  const achievements = useGameStore((s) => s.achievements);
  const tutorialSeen = useGameStore((s) => s.tutorialSeen);
  const tutorialOpen = useGameStore((s) => s.tutorialOpen);
  const extraLifeId = useGameStore((s) => s.extraLifeId);
  const career = useGameStore((s) => s.career);

  const startGame = useGameStore((s) => s.startGame);
  const retry = useGameStore((s) => s.retry);
  const returnToMenu = useGameStore((s) => s.returnToMenu);
  const togglePause = useGameStore((s) => s.togglePause);
  const resumeFromReady = useGameStore((s) => s.resumeFromReady);
  const finishDying = useGameStore((s) => s.finishDying);
  const nextPhase = useGameStore((s) => s.nextPhase);
  const setMode = useGameStore((s) => s.setMode);
  const setLanguage = useGameStore((s) => s.setLanguage);
  const setMuted = useGameStore((s) => s.setMuted);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const setVolume = useGameStore((s) => s.setVolume);
  const setHapticsEnabled = useGameStore((s) => s.setHapticsEnabled);
  const removePopup = useGameStore((s) => s.removePopup);
  const setGraphicsQuality = useGameStore((s) => s.setGraphicsQuality);
  const setControlScheme = useGameStore((s) => s.setControlScheme);
  const setParkaSkin = useGameStore((s) => s.setParkaSkin);
  const closeTutorial = useGameStore((s) => s.closeTutorial);
  const openTutorial = useGameStore((s) => s.openTutorial);
  const clearRecentAchievement = useGameStore((s) => s.clearRecentAchievement);
  const resetProgress = useGameStore((s) => s.resetProgress);

  const t = strings[language];
  const [modal, setModal] = useState<ModalKind>(null);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);
  const [extraLifeToast, setExtraLifeToast] = useState(false);
  const [hintVisible, setHintVisible] = useState(true);
  const [viewport, setViewport] = useState({
    isTouch: false,
    isFinePointer: true,
    isTablet: false,
    isPhoneLandscape: false,
    isTabletLandscape: false,
  });
  const isTouch = viewport.isTouch;
  const previousStatus = useRef(status);

  const config = useMemo(() => getPhaseConfig(phase, mode), [phase, mode]);

  useEffect(() => {
    const coarseMedia = window.matchMedia('(pointer: coarse)');
    const fineMedia = window.matchMedia('(pointer: fine)');
    const update = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const isTouchDevice = coarseMedia.matches || navigator.maxTouchPoints > 0;
      const isFinePointer = fineMedia.matches && !coarseMedia.matches;
      const isTablet = isTouchDevice && (Math.min(width, height) >= 600 || width >= 768);
      const isPhoneLandscape = !isFinePointer && width > height && height < 500;
      const isTabletLandscape = isTablet && width > height && width >= 1024;
      setViewport({
        isTouch: isTouchDevice,
        isFinePointer,
        isTablet,
        isPhoneLandscape,
        isTabletLandscape,
      });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    coarseMedia.addEventListener?.('change', update);
    fineMedia.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      coarseMedia.removeEventListener?.('change', update);
      fineMedia.removeEventListener?.('change', update);
    };
  }, []);

  useEffect(() => {
    soundEngine.setMuted(isMuted);
  }, [isMuted]);

  useEffect(() => {
    soundEngine.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    haptics.setEnabled(hapticsEnabled);
  }, [hapticsEnabled]);

  useEffect(() => {
    document.documentElement.lang = language === 'pt' ? 'pt-BR' : 'en';
  }, [language]);

  useEffect(() => {
    if (status === 'menu') {
      soundEngine.stopAmbience();
    }
  }, [status]);

  useEffect(() => {
    if (previousStatus.current === status) return;
    previousStatus.current = status;
    if (status === 'gameover') soundEngine.gameOver();
    if (status === 'victory') soundEngine.victory();
  }, [status]);

  useEffect(() => {
    if (!recentAchievement) return;
    const timer = window.setTimeout(() => clearRecentAchievement(), 3400);
    return () => window.clearTimeout(timer);
  }, [recentAchievement, clearRecentAchievement]);

  useEffect(() => {
    if (!extraLifeId) return;
    setExtraLifeToast(true);
    soundEngine.extraLife();
    const timer = window.setTimeout(() => setExtraLifeToast(false), 2000);
    return () => window.clearTimeout(timer);
  }, [extraLifeId]);

  useEffect(() => {
    if (status !== 'dying') return;
    const timer = window.setTimeout(() => finishDying(), 950);
    return () => window.clearTimeout(timer);
  }, [status, finishDying]);

  useEffect(() => {
    if (status !== 'ready') return;
    const timer = window.setTimeout(() => resumeFromReady(), 1050);
    return () => window.clearTimeout(timer);
  }, [status, resumeFromReady]);

  useEffect(() => {
    if (status !== 'playing') setHintVisible(false);
    else {
      setHintVisible(true);
      const timer = window.setTimeout(() => setHintVisible(false), 5200);
      return () => window.clearTimeout(timer);
    }
  }, [status, phase]);

  useEffect(() => {
    if (!tutorialOpen) return;
    setTutorialStep(0);
  }, [tutorialOpen]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && useGameStore.getState().status === 'playing') {
        togglePause();
        clearInput();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [togglePause]);

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const gameKeys = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' ', 'spacebar'];
      if (gameKeys.includes(key)) event.preventDefault();

      if (key === 'arrowleft' || key === 'a') input.left = true;
      if (key === 'arrowright' || key === 'd') input.right = true;
      if (key === 'arrowup' || key === 'w') input.up = true;
      if (key === 'arrowdown' || key === 's') input.down = true;
      if ((key === ' ' || key === 'spacebar') && !event.repeat) input.flip = true;

      if (key === 'p' || key === 'escape') {
        const current = useGameStore.getState().status;
        if (current === 'playing' || current === 'paused') {
          togglePause();
          clearInput();
        }
      }
      if (key === 'm') toggleMute();
      if (key === 'enter') {
        const current = useGameStore.getState();
        if (current.status === 'menu') beginGame();
        else if (current.status === 'paused') togglePause();
        else if (current.status === 'ready') resumeFromReady();
        else if (current.status === 'gameover' || current.status === 'victory') retry();
      }
    };

    const release = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === 'arrowleft' || key === 'a') input.left = false;
      if (key === 'arrowright' || key === 'd') input.right = false;
      if (key === 'arrowup' || key === 'w') input.up = false;
      if (key === 'arrowdown' || key === 's') input.down = false;
    };

    window.addEventListener('keydown', press);
    window.addEventListener('keyup', release);
    return () => {
      window.removeEventListener('keydown', press);
      window.removeEventListener('keyup', release);
    };
  });

  const clearInput = () => {
    input.left = false;
    input.right = false;
    input.up = false;
    input.down = false;
    input.flip = false;
  };

  const beginGame = () => {
    soundEngine.ensure();
    soundEngine.uiClick();
    soundEngine.startAmbience();
    clearInput();
    startGame(mode);
  };

  const handleRetry = () => {
    soundEngine.uiClick();
    soundEngine.startAmbience();
    clearInput();
    retry();
  };

  const handleResume = () => {
    soundEngine.uiClick();
    soundEngine.startAmbience();
    clearInput();
    togglePause();
  };

  const handleMenu = () => {
    soundEngine.uiClick();
    clearInput();
    returnToMenu();
    setModal(null);
  };

  const chooseMode = (next: GameMode) => {
    soundEngine.uiClick();
    haptics.light();
    setMode(next);
  };

  const openHowTo = () => {
    soundEngine.uiClick();
    setTutorialStep(0);
    openTutorial();
  };

  const tutorialSteps = [
    { icon: <ChevronRight size={18} />, title: t.tutorialStep1Title, desc: t.tutorialStep1Desc },
    { icon: <Snowflake size={18} />, title: t.tutorialStep2Title, desc: t.tutorialStep2Desc },
    { icon: <Wind size={18} />, title: t.tutorialStep3Title, desc: t.tutorialStep3Desc },
    { icon: <RotateCcw size={18} />, title: t.tutorialStep4Title, desc: t.tutorialStep4Desc },
  ];

  const inGame = status !== 'menu';

  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none">
      {inGame && status === 'playing' && <PopupLayer popups={popups} onExpire={removePopup} />}

      {inGame && status !== 'phaseclear' && status !== 'gameover' && status !== 'victory' && (
        <TopHUD
          t={t}
          language={language}
          mode={mode}
          phase={phase}
          phaseName={language === 'pt' ? config.namePt : config.nameEn}
          score={score}
          best={highScores[0] ?? 0}
          lives={lives}
          blocks={blocks}
          streak={streak}
          isMuted={isMuted}
          status={status}
          railMode={viewport.isTabletLandscape}
          compactLandscape={viewport.isPhoneLandscape}
          onPause={() => {
            soundEngine.uiClick();
            togglePause();
            clearInput();
          }}
          onToggleMute={() => {
            soundEngine.uiClick();
            toggleMute();
          }}
        />
      )}

      {inGame && (status === 'playing' || status === 'paused') && (
        <>
          <div
            className={`pointer-events-none absolute inset-x-0 z-10 flex justify-center px-4 ${
              viewport.isTabletLandscape
                ? 'bottom-[calc(env(safe-area-inset-bottom)+1.1rem)] pl-52'
                : viewport.isPhoneLandscape && isTouch && status === 'playing'
                  ? 'bottom-[calc(env(safe-area-inset-bottom)+0.45rem)]'
                  : isTouch && status === 'playing'
                    ? 'bottom-[calc(env(safe-area-inset-bottom)+10rem)]'
                    : 'bottom-[calc(env(safe-area-inset-bottom)+0.7rem)]'
            }`}
          >
            <div className="hud-chip pointer-events-none gap-2 text-[10px] sm:text-[11px]">
              <Snowflake size={12} className="text-cyan-300" />
              {blocks >= NEED_BLOCKS ? t.goToShelter : `${t.objectiveShort} · ${blocks}/${NEED_BLOCKS}`}
            </div>
          </div>
          <MobileControls
            scheme={controlScheme}
            t={t}
            visible={status === 'playing' && isTouch}
            railOffset={viewport.isTabletLandscape}
            compactLandscape={viewport.isPhoneLandscape}
          />
        </>
      )}

      {hintVisible && status === 'playing' && !viewport.isPhoneLandscape && (
        <div
          className={`pointer-events-none absolute inset-x-0 z-10 flex justify-center px-4 ${
            viewport.isTabletLandscape
              ? 'bottom-[calc(env(safe-area-inset-bottom)+3.8rem)] pl-52'
              : isTouch
                ? 'bottom-[calc(env(safe-area-inset-bottom)+12.5rem)]'
                : 'bottom-[calc(env(safe-area-inset-bottom)+4.4rem)]'
          }`}
        >
          <div className="rise-fade rounded-full border border-cyan-300/20 bg-[#04101f]/70 px-3 py-1 text-[10px] font-semibold text-cyan-100/80 backdrop-blur">
            {isTouch ? t.hintTouch : t.hintKeyboard}
          </div>
        </div>
      )}

      {status === 'dying' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#04101f]/45 backdrop-blur-[2px]">
          <div className="freeze-flash absolute inset-0 bg-cyan-200/20" />
          <div className="animate-float-in text-center">
            <div className="text-4xl font-black tracking-tight text-white drop-shadow-[0_0_20px_rgba(94,230,255,0.6)] sm:text-5xl">
              {t.damageFallback}
            </div>
            {lastDamageReason && (
              <div className="mt-2 text-sm font-bold uppercase tracking-[0.2em] text-cyan-200/90">
                {t[DAMAGE_KEY[lastDamageReason]]}
              </div>
            )}
            <div className="mt-4 text-xs font-semibold uppercase tracking-[0.3em] text-slate-300/70">
              {lives} {t.lives}
            </div>
          </div>
        </div>
      )}

      {status === 'ready' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#04101f]/35">
          <div className="animate-float-in text-center">
            <div className="text-xs font-black uppercase tracking-[0.5em] text-cyan-300/80">
              {t.phase} {phase}
            </div>
            <div className="mt-2 text-5xl font-black tracking-tight text-white drop-shadow-[0_0_24px_rgba(94,230,255,0.5)] sm:text-6xl">
              {t.readyTitle}
            </div>
            <div className="mt-2 text-sm font-semibold text-cyan-100/70">{t.readySubtitle}</div>
          </div>
        </div>
      )}

      {status === 'paused' && (
        <Overlay>
          <div className="glass animate-float-in w-full max-w-sm rounded-3xl p-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-400/15 text-cyan-200">
              <Pause size={24} />
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white">{t.paused}</h2>
            <p className="mt-1 text-xs font-semibold text-slate-300/70">{t.pauseHint}</p>
            <div className="mt-5 space-y-2">
              <button className="game-btn game-btn-primary w-full px-4 py-3 text-sm" onClick={handleResume}>
                <Play size={16} className="mr-2 inline" /> {t.resume}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  className="game-btn px-3 py-2.5 text-xs"
                  onClick={() => {
                    soundEngine.uiClick();
                    handleRetry();
                  }}
                >
                  <RotateCcw size={14} className="mr-1 inline" /> {t.restart}
                </button>
                <button
                  className="game-btn px-3 py-2.5 text-xs"
                  onClick={() => {
                    soundEngine.uiClick();
                    setModal('settings');
                  }}
                >
                  <Settings size={14} className="mr-1 inline" /> {t.settings}
                </button>
              </div>
              <button
                className="game-btn w-full px-3 py-2.5 text-xs"
                onClick={() => {
                  soundEngine.uiClick();
                  setModal('quit');
                }}
              >
                <Home size={14} className="mr-1 inline" /> {t.mainMenu}
              </button>
            </div>
          </div>
        </Overlay>
      )}

      {status === 'phaseclear' && (
        <Overlay>
          <div className="glass animate-float-in w-full max-w-sm rounded-3xl p-6 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-200">
              <Home size={26} />
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white">{t.phaseClearTitle}</h2>
            <p className="mt-1 text-xs font-semibold text-slate-300/70">{t.phaseClearSubtitle}</p>
            <div className="mt-4 rounded-2xl border border-emerald-300/20 bg-emerald-400/10 px-4 py-3">
              <div className="text-[10px] font-black uppercase tracking-[0.25em] text-emerald-200/80">
                {t.phaseBonus}
              </div>
              <div className="text-3xl font-black tabular-nums text-emerald-100">
                +{formatNumber(phaseBonus, language)}
              </div>
            </div>
            <button
              className="game-btn game-btn-primary mt-5 w-full px-4 py-3 text-sm"
              onClick={() => {
                soundEngine.uiClick();
                nextPhase();
              }}
            >
              {mode === 'expedition' && phase >= 12 ? t.continue : t.nextPhase}
              <ChevronRight size={16} className="ml-1 inline" />
            </button>
          </div>
        </Overlay>
      )}

      {status === 'gameover' && (
        <Overlay>
          <div className="glass animate-float-in w-full max-w-sm rounded-3xl p-6 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-400/15 text-rose-200">
              <X size={28} />
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white">{t.gameOverTitle}</h2>
            <p className="mt-1 text-xs font-semibold text-slate-300/70">{t.gameOverSubtitle}</p>
            {isNewRecord && (
              <div className="mt-3 inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-300/15 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-amber-200">
                <Star size={12} /> {t.newRecord}
              </div>
            )}
            <div className="mt-4 text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">
              {t.finalScore}
            </div>
            <div className="text-4xl font-black tabular-nums text-white">
              {formatNumber(score, language)}
            </div>
            <RunStats t={t} language={language} run={lastRun} />
            <div className="mt-5 space-y-2">
              <button className="game-btn game-btn-primary w-full px-4 py-3 text-sm" onClick={handleRetry}>
                <RotateCcw size={16} className="mr-1 inline" /> {t.playAgain}
              </button>
              <button className="game-btn w-full px-4 py-2.5 text-xs" onClick={handleMenu}>
                <Home size={14} className="mr-1 inline" /> {t.mainMenu}
              </button>
            </div>
          </div>
        </Overlay>
      )}

      {status === 'victory' && (
        <Overlay>
          <div className="glass animate-float-in w-full max-w-sm rounded-3xl p-6 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-300/20 text-amber-200">
              <Trophy size={28} />
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white">{t.victoryTitle}</h2>
            <p className="mt-1 text-xs font-semibold text-slate-300/70">{t.victorySubtitle}</p>
            {isNewRecord && (
              <div className="mt-3 inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-300/15 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-amber-200">
                <Star size={12} /> {t.newRecord}
              </div>
            )}
            <div className="mt-4 text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">
              {t.finalScore}
            </div>
            <div className="text-4xl font-black tabular-nums text-white">
              {formatNumber(score, language)}
            </div>
            <RunStats t={t} language={language} run={lastRun} />
            <div className="mt-5 space-y-2">
              <button className="game-btn game-btn-primary w-full px-4 py-3 text-sm" onClick={handleRetry}>
                <RotateCcw size={16} className="mr-1 inline" /> {t.playAgain}
              </button>
              <button className="game-btn w-full px-4 py-2.5 text-xs" onClick={handleMenu}>
                <Home size={14} className="mr-1 inline" /> {t.mainMenu}
              </button>
            </div>
          </div>
        </Overlay>
      )}

      {status === 'menu' && (
        <MenuScreen
          t={t}
          language={language}
          mode={mode}
          parkaSkin={parkaSkin}
          controlScheme={controlScheme}
          isTouch={isTouch}
          compactLandscape={viewport.isPhoneLandscape}
          isMuted={isMuted}
          tutorialSeen={tutorialSeen}
          best={highScores[0] ?? 0}
          achievementsCount={achievements.length}
          onChooseMode={chooseMode}
          onChooseControl={(scheme) => {
            soundEngine.uiClick();
            setControlScheme(scheme);
          }}
          onChooseParka={(skin) => {
            soundEngine.uiClick();
            setParkaSkin(skin);
          }}
          onPlay={beginGame}
          onHowTo={openHowTo}
          onAchievements={() => {
            soundEngine.uiClick();
            setModal('achievements');
          }}
          onScores={() => {
            soundEngine.uiClick();
            setModal('scores');
          }}
          onSettings={() => {
            soundEngine.uiClick();
            setModal('settings');
          }}
          onToggleLanguage={() => {
            soundEngine.uiClick();
            setLanguage(language === 'pt' ? 'en' : 'pt');
          }}
          onToggleMute={() => {
            soundEngine.uiClick();
            toggleMute();
          }}
        />
      )}

      {tutorialOpen && (
        <Modal title={t.howToPlayTitle} onClose={closeTutorial}>
          <div className="mb-3 flex items-center gap-2">
            {tutorialSteps.map((_, index) => (
              <div
                key={index}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  index <= tutorialStep ? 'bg-cyan-300' : 'bg-white/10'
                }`}
              />
            ))}
          </div>
          <div className="rounded-2xl border border-cyan-300/15 bg-cyan-400/5 p-4">
            <div className="flex items-center gap-2 text-cyan-200">
              {tutorialSteps[tutorialStep].icon}
              <span className="text-[10px] font-black uppercase tracking-[0.25em]">
                {t.tutorialStep} {tutorialStep + 1}/{tutorialSteps.length}
              </span>
            </div>
            <h3 className="mt-2 text-lg font-black text-white">{tutorialSteps[tutorialStep].title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-300/85">
              {tutorialSteps[tutorialStep].desc}
            </p>
          </div>
          <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300/15 bg-amber-300/5 p-3 text-[11px] leading-relaxed text-amber-100/80">
            <Info size={14} className="mt-0.5 shrink-0" /> {t.tutorialHint}
          </p>
          <div className="mt-4 flex gap-2">
            <button
              className="game-btn flex-1 px-3 py-2.5 text-xs"
              disabled={tutorialStep === 0}
              onClick={() => {
                soundEngine.uiClick();
                setTutorialStep((s) => Math.max(0, s - 1));
              }}
            >
              <ChevronLeft size={14} className="mr-1 inline" /> {t.back}
            </button>
            {tutorialStep < tutorialSteps.length - 1 ? (
              <button
                className="game-btn game-btn-primary flex-1 px-3 py-2.5 text-xs"
                onClick={() => {
                  soundEngine.uiClick();
                  setTutorialStep((s) => Math.min(tutorialSteps.length - 1, s + 1));
                }}
              >
                {t.next} <ChevronRight size={14} className="ml-1 inline" />
              </button>
            ) : (
              <button
                className="game-btn game-btn-primary flex-1 px-3 py-2.5 text-xs"
                onClick={() => {
                  soundEngine.uiClick();
                  closeTutorial();
                  if (status === 'menu') beginGame();
                }}
              >
                <Play size={14} className="mr-1 inline" /> {t.play}
              </button>
            )}
          </div>
        </Modal>
      )}

      {modal === 'achievements' && (
        <Modal title={t.achievements} onClose={() => setModal(null)}>
          <div className="mb-3 flex items-center justify-between text-[11px] font-bold text-slate-300/70">
            <span>
              {achievements.length}/{ACHIEVEMENTS.length} {t.achievementsCount}
            </span>
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-emerald-300"
                style={{ width: `${(achievements.length / ACHIEVEMENTS.length) * 100}%` }}
              />
            </div>
          </div>
          <div className="space-y-2">
            {ACHIEVEMENTS.map((achievement) => {
              const unlocked = achievements.includes(achievement.id);
              return (
                <div
                  key={achievement.id}
                  className={`flex items-center gap-3 rounded-2xl border p-3 ${
                    unlocked
                      ? 'border-emerald-300/25 bg-emerald-400/10'
                      : 'border-white/8 bg-white/[0.03]'
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg ${
                      unlocked ? 'bg-emerald-400/15' : 'bg-white/5 grayscale'
                    }`}
                  >
                    {unlocked ? achievement.icon : <Lock size={15} className="text-slate-400" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-black text-white">
                      {language === 'pt' ? achievement.titlePt : achievement.titleEn}
                    </div>
                    <div className="text-[11px] leading-snug text-slate-300/65">
                      {language === 'pt' ? achievement.descPt : achievement.descEn}
                    </div>
                  </div>
                  {unlocked && <Check size={16} className="shrink-0 text-emerald-300" />}
                </div>
              );
            })}
          </div>
        </Modal>
      )}

      {modal === 'scores' && (
        <Modal title={t.top5Title} onClose={() => setModal(null)}>
          <div className="space-y-2">
            {highScores.map((value, index) => (
              <div
                key={index}
                className={`flex items-center gap-3 rounded-2xl border px-3 py-2.5 ${
                  index === 0 ? 'border-amber-300/30 bg-amber-300/10' : 'border-white/8 bg-white/[0.03]'
                }`}
              >
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-black ${
                    index === 0 ? 'bg-amber-300 text-amber-950' : 'bg-white/8 text-slate-300'
                  }`}
                >
                  {index + 1}
                </div>
                <div className="flex-1 text-sm font-black tabular-nums text-white">
                  {formatNumber(value, language)}
                </div>
                {index === 0 && <Trophy size={15} className="text-amber-300" />}
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-center">
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                {t.bestPhase}
              </div>
              <div className="text-xl font-black text-cyan-200">{career.bestPhase}</div>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                {t.runsLabel}
              </div>
              <div className="text-xl font-black text-cyan-200">{career.runs}</div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <MiniStat label={t.totalBlocks} value={career.totalBlocks} />
            <MiniStat label={t.totalFish} value={career.totalFish} />
            <MiniStat label={t.totalPhases} value={career.totalPhases} />
          </div>
        </Modal>
      )}

      {modal === 'settings' && (
        <Modal title={t.settingsTitle} onClose={() => setModal(null)}>
          <SettingRow label={t.graphics} icon={<Gauge size={15} />}>
            <Segmented
              value={graphicsQuality}
              options={[
                { value: 'high', label: t.qualityHigh },
                { value: 'low', label: t.qualityLow },
              ]}
              onChange={(value) => {
                soundEngine.uiClick();
                setGraphicsQuality(value as GraphicsQuality);
              }}
            />
          </SettingRow>
          <SettingRow label={t.controls} icon={<Gamepad2 size={15} />}>
            <Segmented
              value={controlScheme}
              options={[
                { value: 'split', label: t.splitControls },
                { value: 'dpad', label: t.dpad },
                { value: 'swipe', label: t.swipe },
              ]}
              onChange={(value) => {
                soundEngine.uiClick();
                setControlScheme(value as ControlScheme);
              }}
            />
          </SettingRow>
          <SettingRow label={t.language} icon={<Languages size={15} />}>
            <Segmented
              value={language}
              options={[
                { value: 'pt', label: 'PT' },
                { value: 'en', label: 'EN' },
              ]}
              onChange={(value) => {
                soundEngine.uiClick();
                setLanguage(value as Language);
              }}
            />
          </SettingRow>
          <SettingRow label={t.sound} icon={isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}>
            <Segmented
              value={isMuted ? 'off' : 'on'}
              options={[
                { value: 'on', label: t.on },
                { value: 'off', label: t.off },
              ]}
              onChange={(value) => {
                setMuted(value === 'off');
                soundEngine.setMuted(value === 'off');
                if (value === 'on') soundEngine.uiClick();
              }}
            />
          </SettingRow>
          <SettingRow label={t.volumeLabel} icon={<Volume2 size={15} />}>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(volume * 100)}
                onChange={(event) => {
                  const v = Number(event.target.value) / 100;
                  setVolume(v);
                  soundEngine.setVolume(v);
                }}
                className="h-2 w-24 accent-[#7dffc8]"
                aria-label={t.volumeLabel}
              />
              <span className="font-mono-num w-9 text-right text-[11px] font-bold text-[#bfe9ff]">
                {Math.round(volume * 100)}%
              </span>
            </div>
          </SettingRow>
          <SettingRow label={t.hapticsLabel} icon={<Zap size={15} />}>
            <Segmented
              value={hapticsEnabled ? 'on' : 'off'}
              options={[
                { value: 'on', label: t.on },
                { value: 'off', label: t.off },
              ]}
              onChange={(value) => {
                const next = value === 'on';
                setHapticsEnabled(next);
                haptics.setEnabled(next);
                if (next) haptics.light();
                soundEngine.uiClick();
              }}
            />
          </SettingRow>
          <p className="mt-3 rounded-xl border border-[#1d4a6b] bg-[#0a1e33] p-3 text-[11px] leading-relaxed text-slate-300/80">
            {t.graphicsHint} {t.controlsHint}
          </p>
          <div className="mt-3 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <span>{t.credits}</span>
            <span className="font-mono-num">v{APP_VERSION}</span>
          </div>
          <div className="mt-4 rounded-2xl border border-rose-300/15 bg-rose-400/5 p-3">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-rose-200/80">
              <Trash2 size={14} /> {t.reset}
            </div>
            {!confirmReset ? (
              <button
                className="mt-2 w-full rounded-xl border border-rose-300/25 bg-rose-400/10 px-3 py-2 text-xs font-bold text-rose-100"
                onClick={() => setConfirmReset(true)}
              >
                {t.resetConfirm}
              </button>
            ) : (
              <div className="mt-2 space-y-2">
                <p className="text-[11px] leading-snug text-rose-100/80">{t.confirmReset}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-slate-200"
                    onClick={() => setConfirmReset(false)}
                  >
                    {t.cancel}
                  </button>
                  <button
                    className="rounded-xl border border-rose-300/30 bg-rose-400/20 px-3 py-2 text-xs font-black text-rose-100"
                    onClick={() => {
                      resetProgress();
                      setConfirmReset(false);
                      soundEngine.uiClick();
                    }}
                  >
                    {t.yesReset}
                  </button>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {modal === 'quit' && (
        <Modal title={t.quit} onClose={() => setModal(null)}>
          <p className="text-sm leading-relaxed text-slate-300/80">{t.quitConfirm}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              className="game-btn px-3 py-2.5 text-xs"
              onClick={() => {
                soundEngine.uiClick();
                setModal(null);
              }}
            >
              {t.stay}
            </button>
            <button
              className="game-btn game-btn-primary px-3 py-2.5 text-xs"
              onClick={handleMenu}
            >
              {t.leave}
            </button>
          </div>
        </Modal>
      )}

      {recentAchievement && ACHIEVEMENT_MAP[recentAchievement] && (
        <div className="pointer-events-none absolute inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-[60] flex justify-center px-4">
          <div className="animate-float-in flex items-center gap-3 rounded-2xl border border-amber-300/35 bg-[#0a1a2c]/95 px-4 py-2.5 shadow-[0_18px_50px_rgba(0,0,0,0.55)] backdrop-blur">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-300/15 text-lg">
              {ACHIEVEMENT_MAP[recentAchievement].icon}
            </div>
            <div>
              <div className="text-[9px] font-black uppercase tracking-[0.25em] text-amber-300/80">
                {t.achievementToast}
              </div>
              <div className="text-sm font-black text-white">
                {language === 'pt'
                  ? ACHIEVEMENT_MAP[recentAchievement].titlePt
                  : ACHIEVEMENT_MAP[recentAchievement].titleEn}
              </div>
            </div>
          </div>
        </div>
      )}

      {extraLifeToast && (
        <div className="pointer-events-none absolute inset-x-0 top-[max(4.6rem,calc(env(safe-area-inset-top)+4rem))] z-[60] flex justify-center">
          <div className="animate-float-in flex items-center gap-2 rounded-full border border-emerald-300/40 bg-emerald-400/15 px-4 py-1.5 text-xs font-black uppercase tracking-[0.2em] text-emerald-200 backdrop-blur">
            <Heart size={13} /> {t.extraLifeToast}
          </div>
        </div>
      )}
    </div>
  );
}

function clearInput() {
  input.left = false;
  input.right = false;
  input.up = false;
  input.down = false;
  input.flip = false;
}

function PopupLayer({
  popups,
  onExpire,
}: {
  popups: HudPopup[];
  onExpire: (id: number) => void;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {popups.map((popup) => (
        <PopupItem key={popup.id} popup={popup} onExpire={onExpire} />
      ))}
    </div>
  );
}

function PopupItem({ popup, onExpire }: { popup: HudPopup; onExpire: (id: number) => void }) {
  useEffect(() => {
    const timer = window.setTimeout(() => onExpire(popup.id), 950);
    return () => window.clearTimeout(timer);
  }, [popup.id, onExpire]);

  const leftPct = Math.max(14, Math.min(86, 50 + (popup.x / 7.6) * 36));
  const topPct = Math.max(22, Math.min(72, 32 + ((popup.z + 5.15) / 8.8) * 28));
  const colorClass =
    popup.tone === 'gold'
      ? 'border-[#ffb15e] bg-[#06121f]/95 text-[#ffb15e]'
      : popup.tone === 'danger'
        ? 'border-[#ff7a5c] bg-[#06121f]/95 text-[#ff7a5c]'
        : 'border-[#7dffc8] bg-[#06121f]/95 text-[#7dffc8]';

  return (
    <div
      className={`rise-fade font-mono-num absolute -translate-x-1/2 -translate-y-1/2 rounded-md border px-2 py-0.5 text-xs font-black tracking-wide shadow-lg ${colorClass}`}
      style={{ left: `${leftPct}%`, top: `${topPct}%` }}
    >
      {popup.text}
    </div>
  );
}

function ComboBar({ streak }: { streak: number }) {
  const fillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (fillRef.current) {
        const pct = Math.max(0, Math.min(100, (engine.comboTimer / COMBO_WINDOW) * 100));
        fillRef.current.style.width = `${pct}%`;
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, []);

  if (streak < 2) return null;

  return (
    <div className="flex items-center gap-1.5 rounded-md border border-[#ffb15e]/60 bg-[#0b1f33] px-2 py-0.5">
      <Flame size={11} className="text-[#ffb15e]" />
      <span className="font-mono-num text-[10px] font-black text-[#ffb15e]">x{streak}</span>
      <div className="h-1.5 w-10 overflow-hidden rounded-sm bg-[#06121f]">
        <div ref={fillRef} className="h-full bg-[#ffb15e]" style={{ width: '100%' }} />
      </div>
    </div>
  );
}

function VerticalThermometer({ compact = false }: { compact?: boolean }) {
  const fillRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      const temp = engine.temp;
      const pct = Math.max(0, Math.min(100, ((temp + 40) / 45) * 100));
      if (fillRef.current) {
        fillRef.current.style.height = `${pct}%`;
        fillRef.current.style.background =
          temp > 0 ? '#7dffc8' : temp > -20 ? '#ffb15e' : '#ff7a5c';
      }
      if (labelRef.current) {
        const rounded = Math.round(temp);
        labelRef.current.textContent = `${rounded}°`;
        labelRef.current.style.color =
          rounded > 0 ? '#7dffc8' : rounded > -20 ? '#ffb15e' : '#ff7a5c';
      }
      raf = requestAnimationFrame(update);
    };
    update();
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      className={`pointer-events-none absolute left-[max(0.6rem,env(safe-area-inset-left))] z-20 flex flex-col items-center gap-1 rounded-lg border border-[#1d4a6b] bg-[#06121f]/90 px-1.5 shadow-lg ${
        compact ? 'top-[3.15rem] py-1.5' : 'top-[5.8rem] py-2 sm:top-[4.6rem]'
      }`}
    >
      <Thermometer size={compact ? 11 : 13} className="text-[#bfe9ff]" />
      <div
        className={`relative w-2.5 overflow-hidden rounded-sm border border-[#1d4a6b] bg-[#091c2e] ${
          compact ? 'h-20' : 'h-28 sm:h-36'
        }`}
      >
        <div
          ref={fillRef}
          className="absolute inset-x-0 bottom-0"
          style={{ height: '100%', background: '#7dffc8' }}
        />
        {/* 0°C threshold tick (40/45 = 88.8%) */}
        <div className="absolute inset-x-0 bottom-[88.8%] h-0.5 bg-white/85" />
      </div>
      <span ref={labelRef} className="font-mono-num text-[10px] font-black text-[#7dffc8]">
        5°
      </span>
    </div>
  );
}

function TemperatureMeter({ fullWidth = false }: { fullWidth?: boolean }) {
  const barRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      const temp = engine.temp;
      const pct = Math.max(0, Math.min(100, ((temp + 40) / 45) * 100));
      if (barRef.current) {
        barRef.current.style.width = `${pct}%`;
        barRef.current.style.background =
          temp > 0
            ? 'linear-gradient(90deg,#5ee6ff,#7dffc8)'
            : temp > -20
              ? 'linear-gradient(90deg,#ffd166,#ff9f43)'
              : 'linear-gradient(90deg,#ff6b6b,#ff3b3b)';
      }
      if (labelRef.current) {
        const rounded = Math.round(temp);
        labelRef.current.textContent = `${rounded}°C`;
        labelRef.current.style.color =
          rounded > 0 ? '#c9f2ff' : rounded > -20 ? '#ffd166' : '#ff8080';
      }
      raf = requestAnimationFrame(update);
    };
    update();
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      className={`flex items-center gap-2 rounded-full border border-white/10 bg-[#04101f]/65 px-2.5 py-1.5 backdrop-blur ${
        fullWidth ? 'w-full shrink-0' : 'flex-1'
      }`}
    >
      <Thermometer size={13} className="shrink-0 text-cyan-300" />
      <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-white/8">
        <div
          ref={barRef}
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ width: '50%', background: 'linear-gradient(90deg,#5ee6ff,#7dffc8)' }}
        />
        <div className="absolute inset-y-0 left-[88.8%] w-px bg-white/50" />
      </div>
      <span
        ref={labelRef}
        className="w-11 text-right text-[10px] font-black tabular-nums text-cyan-100"
      >
        5°C
      </span>
    </div>
  );
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#04101f]/65 p-4 backdrop-blur-[3px]">
      {children}
    </div>
  );
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="pointer-events-auto absolute inset-0 z-[55] flex items-end justify-center bg-black/65 p-3 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        className="glass flex max-h-[90dvh] w-full max-w-md animate-float-in flex-col overflow-hidden rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#1d4a6b]/70 px-4 py-3">
          <h2 className="font-display text-lg font-black tracking-tight text-white">{title}</h2>
          <button
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/15 active:scale-95"
            onClick={onClose}
            aria-label="close"
          >
            <X size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-5 pt-3">{children}</div>
      </div>
    </div>
  );
}

function SettingRow({
  label,
  icon,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-1.5 flex items-center justify-between gap-3 rounded-xl border border-[#1d4a6b] bg-[#0a1e33] px-3 py-2">
      <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
        <span className="text-cyan-300">{icon}</span>
        {label}
      </div>
      {children}
    </div>
  );
}

function Segmented({
  value,
  options,
  onChange,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex rounded-xl border border-white/10 bg-black/25 p-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          className={`rounded-lg px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider transition ${
            value === option.value
              ? 'bg-cyan-300 text-[#04101f]'
              : 'text-slate-400 hover:text-slate-200'
          }`}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-2.5">
      <div className="text-lg font-black tabular-nums text-white">{value}</div>
      <div className="text-[9px] font-bold uppercase tracking-widest text-slate-400">{label}</div>
    </div>
  );
}

function RunStats({
  t,
  language,
  run,
}: {
  t: Record<StringKey, string>;
  language: Language;
  run: ReturnType<typeof useGameStore.getState>['lastRun'];
}) {
  if (!run) return null;
  const items = [
    { label: t.phaseReached, value: `${run.phase}` },
    { label: t.blocksCollected, value: `${run.blocks}` },
    { label: t.fishCaught, value: `${run.fish}` },
    { label: t.bestStreak, value: `${run.bestStreak}` },
  ];
  return (
    <div className="mt-4 grid grid-cols-2 gap-2 text-left">
      {items.map((item) => (
        <div key={item.label} className="rounded-2xl border border-white/8 bg-white/[0.03] px-3 py-2">
          <div className="text-[9px] font-bold uppercase tracking-widest text-slate-400">
            {item.label}
          </div>
          <div className="text-sm font-black tabular-nums text-cyan-100">{item.value}</div>
        </div>
      ))}
      <div className="col-span-2 rounded-2xl border border-amber-300/20 bg-amber-300/10 px-3 py-2">
        <div className="text-[9px] font-bold uppercase tracking-widest text-amber-200/70">
          {t.bestScore}
        </div>
        <div className="text-sm font-black tabular-nums text-amber-100">
          {formatNumber(useGameStore.getState().highScores[0] ?? 0, language)}
        </div>
      </div>
    </div>
  );
}

function TopHUD({
  t,
  language,
  mode,
  phase,
  phaseName,
  score,
  best,
  lives,
  blocks,
  streak,
  isMuted,
  status,
  railMode,
  compactLandscape,
  onPause,
  onToggleMute,
}: {
  t: Record<StringKey, string>;
  language: Language;
  mode: GameMode;
  phase: number;
  phaseName: string;
  score: number;
  best: number;
  lives: number;
  blocks: number;
  streak: number;
  isMuted: boolean;
  status: string;
  railMode: boolean;
  compactLandscape: boolean;
  onPause: () => void;
  onToggleMute: () => void;
}) {
  if (railMode) {
    return (
      <aside className="pointer-events-none absolute inset-y-0 left-0 z-20 flex w-52 flex-col gap-2.5 border-r-2 border-[#1d4a6b] bg-[#06121f]/95 pb-[max(0.9rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-2.5 pt-[max(0.9rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between gap-1.5">
          <div className="min-w-0">
            <div className="font-display truncate text-xs font-black uppercase tracking-wider text-[#7dffc8]">
              {t.phase} {phase}
              {mode === 'expedition' ? '/12' : ''}
            </div>
            <div className="truncate text-[10px] font-bold uppercase tracking-wider text-[#bfe9ff]/80">
              {phaseName}
            </div>
          </div>
          <div className="flex shrink-0 gap-1">
            <button
              className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-lg border border-[#24567a] bg-[#0b2236] text-[#bfe9ff] transition hover:brightness-125 active:scale-95"
              onClick={onToggleMute}
              aria-label={t.soundToggle}
            >
              {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <button
              className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-lg border border-[#2c6b96] bg-[#10304a] text-[#7dffc8] transition hover:brightness-125 active:scale-95"
              onClick={onPause}
              aria-label={t.pauseToggle}
            >
              {status === 'paused' ? <Play size={16} /> : <Pause size={16} />}
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-[#1d4a6b] bg-[#091c2e] px-3 py-2">
          <div className="text-[9px] font-black uppercase tracking-[0.25em] text-slate-400">
            {t.score}
          </div>
          <div className="font-mono-num mt-0.5 text-2xl font-black leading-none text-white">
            {formatNumber(score, language)}
          </div>
          <div className="font-mono-num mt-1 text-[10px] font-bold text-slate-400">
            {t.best} {formatNumber(best, language)}
          </div>
        </div>

        <TemperatureMeter fullWidth />

        <div className="flex items-center justify-between rounded-lg border border-[#1d4a6b] bg-[#091c2e] px-3 py-2">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
            {t.lives}
          </span>
          <div className="flex items-center gap-1.5">
            {Array.from({ length: 3 }).map((_, index) => (
              <Heart
                key={index}
                size={14}
                className={index < lives ? 'fill-[#ff7a5c] text-[#ff7a5c]' : 'text-slate-700'}
              />
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-[#1d4a6b] bg-[#091c2e] px-3 py-2.5">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-[#bfe9ff]">
            <span className="flex items-center gap-1.5">
              <Snowflake size={12} className="text-[#7dffc8]" />
              {t.hudBlocks}
            </span>
            <span className="font-mono-num">
              {blocks}/{NEED_BLOCKS}
            </span>
          </div>
          <div className="grid grid-cols-8 gap-1">
            {Array.from({ length: NEED_BLOCKS }).map((_, index) => (
              <div
                key={index}
                className={`h-2 rounded-sm ${
                  index < blocks
                    ? blocks >= NEED_BLOCKS
                      ? 'bg-[#7dffc8]'
                      : 'bg-[#bfe9ff]'
                    : 'bg-[#14324a]'
                }`}
              />
            ))}
          </div>
        </div>

        <ComboBar streak={streak} />
      </aside>
    );
  }

  if (compactLandscape) {
    return (
      <>
        <header className="pointer-events-none absolute inset-x-0 top-0 z-20 border-b border-[#1d4a6b] bg-[#06121f]/90 py-1 pl-[max(0.65rem,env(safe-area-inset-left))] pr-[max(0.65rem,env(safe-area-inset-right))] pt-[max(0.25rem,env(safe-area-inset-top))]">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
            <div className="flex shrink-0 items-center gap-2">
              <span className="font-display text-[11px] font-black uppercase tracking-wider text-[#7dffc8]">
                {t.phase} {phase}
                {mode === 'expedition' ? '/12' : ''}
              </span>
              <div className="flex items-center gap-1">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Heart
                    key={index}
                    size={12}
                    className={index < lives ? 'fill-[#ff7a5c] text-[#ff7a5c]' : 'text-slate-700'}
                  />
                ))}
              </div>
            </div>

            <div className="flex max-w-[200px] flex-1 items-center gap-1.5">
              <div className="flex flex-1 gap-0.5">
                {Array.from({ length: NEED_BLOCKS }).map((_, index) => (
                  <div
                    key={index}
                    className={`h-1.5 flex-1 rounded-[1px] ${
                      index < blocks
                        ? blocks >= NEED_BLOCKS
                          ? 'bg-[#7dffc8]'
                          : 'bg-[#bfe9ff]'
                        : 'bg-[#122d44]'
                    }`}
                  />
                ))}
              </div>
              <span className="font-mono-num text-[10px] font-black text-[#bfe9ff]">
                {blocks}/{NEED_BLOCKS}
              </span>
              <ComboBar streak={streak} />
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <span className="font-mono-num text-sm font-black text-white">
                {formatNumber(score, language)}
              </span>
              <button
                className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-lg border border-[#24567a] bg-[#0b2236] text-[#bfe9ff] active:scale-95"
                onClick={onToggleMute}
                aria-label={t.soundToggle}
              >
                {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
              </button>
              <button
                className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-lg border border-[#2c6b96] bg-[#10304a] text-[#7dffc8] active:scale-95"
                onClick={onPause}
                aria-label={t.pauseToggle}
              >
                {status === 'paused' ? <Play size={15} /> : <Pause size={15} />}
              </button>
            </div>
          </div>
        </header>
        <VerticalThermometer compact />
      </>
    );
  }

  return (
    <>
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 border-b-2 border-[#1d4a6b] bg-[#06121f]/90 pb-2 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-[max(0.55rem,env(safe-area-inset-top))]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
          <div className="min-w-0">
            <div className="font-display flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#7dffc8]">
              <Snowflake size={12} />
              <span>
                {t.phase} {phase}
                {mode === 'expedition' ? '/12' : ''}
              </span>
              <span className="hidden text-[#bfe9ff]/80 sm:inline">· {phaseName}</span>
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              {Array.from({ length: 3 }).map((_, index) => (
                <Heart
                  key={index}
                  size={13}
                  className={index < lives ? 'fill-[#ff7a5c] text-[#ff7a5c]' : 'text-slate-700'}
                />
              ))}
              <span className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-300 sm:hidden">
                {phaseName}
              </span>
            </div>
          </div>

          <div className="order-last flex w-full flex-col items-center gap-1 sm:order-none sm:w-auto sm:max-w-xs sm:flex-1 sm:px-1">
            <div className="flex w-full items-center gap-1.5">
              <div className="flex flex-1 gap-0.5">
                {Array.from({ length: NEED_BLOCKS }).map((_, index) => (
                  <div
                    key={index}
                    className={`h-2 flex-1 rounded-[2px] ${
                      index < blocks
                        ? blocks >= NEED_BLOCKS
                          ? 'bg-[#7dffc8]'
                          : 'bg-[#bfe9ff]'
                        : 'bg-[#122d44]'
                    }`}
                  />
                ))}
              </div>
              <span className="font-mono-num text-[10px] font-black text-[#bfe9ff]">
                {blocks}/{NEED_BLOCKS}
              </span>
            </div>
            <ComboBar streak={streak} />
          </div>

          <div className="flex items-center gap-2">
            <div className="text-right">
              <div className="font-mono-num text-xl font-black leading-none text-white sm:text-2xl">
                {formatNumber(score, language)}
              </div>
              <div className="font-mono-num mt-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                {t.best} {formatNumber(best, language)}
              </div>
            </div>

            <div className="flex shrink-0 gap-1">
              <button
                className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-lg border border-[#24567a] bg-[#0b2236] text-[#bfe9ff] transition hover:brightness-125 active:scale-95"
                onClick={onToggleMute}
                aria-label={t.soundToggle}
              >
                {isMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}
              </button>
              <button
                className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-lg border border-[#2c6b96] bg-[#10304a] text-[#7dffc8] transition hover:brightness-125 active:scale-95"
                onClick={onPause}
                aria-label={t.pauseToggle}
              >
                {status === 'paused' ? <Play size={17} /> : <Pause size={17} />}
              </button>
            </div>
          </div>
        </div>
      </header>
      <VerticalThermometer />
    </>
  );
}

function MenuScreen({
  t,
  language,
  mode,
  parkaSkin,
  controlScheme,
  isTouch,
  compactLandscape,
  isMuted,
  tutorialSeen,
  best,
  achievementsCount,
  onChooseMode,
  onChooseControl,
  onChooseParka,
  onPlay,
  onHowTo,
  onAchievements,
  onScores,
  onSettings,
  onToggleLanguage,
  onToggleMute,
}: {
  t: Record<StringKey, string>;
  language: Language;
  mode: GameMode;
  parkaSkin: ParkaSkin;
  controlScheme: ControlScheme;
  isTouch: boolean;
  compactLandscape: boolean;
  isMuted: boolean;
  tutorialSeen: boolean;
  best: number;
  achievementsCount: number;
  onChooseMode: (mode: GameMode) => void;
  onChooseControl: (scheme: ControlScheme) => void;
  onChooseParka: (skin: ParkaSkin) => void;
  onPlay: () => void;
  onHowTo: () => void;
  onAchievements: () => void;
  onScores: () => void;
  onSettings: () => void;
  onToggleLanguage: () => void;
  onToggleMute: () => void;
}) {
  const modes: { id: GameMode; name: string; desc: string; accent: string; badge?: string }[] = [
    { id: 'expedition', name: t.modeExpedition, desc: t.modeDescExpedition, accent: '#7dffc8' },
    { id: 'classic', name: t.modeClassic, desc: t.modeDescClassic, accent: '#5ee6ff' },
    { id: 'blizzard', name: t.modeBlizzard, desc: t.modeDescBlizzard, accent: '#ffb15e', badge: '×1.5' },
  ];

  const controlOptions: { id: ControlScheme; label: string }[] = [
    { id: 'split', label: t.splitControls },
    { id: 'dpad', label: t.dpad },
    { id: 'swipe', label: t.swipe },
  ];

  return (
    <div className="pointer-events-auto absolute inset-0 z-40 overflow-y-auto bg-[#06121f]">
      {/* Full-bleed painted HD key art */}
      <picture className="pointer-events-none fixed inset-0">
        <source media="(orientation: portrait)" srcSet="./assets/keyart-portrait.png" />
        <img
          src="./assets/keyart-desktop.png"
          alt="Aurora Drift"
          className="h-full w-full object-cover object-center"
        />
      </picture>

      {/* Directional contrast scrim for crisp UI legibility */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(6,18,31,0.72) 0%, rgba(6,18,31,0.12) 34%, rgba(6,18,31,0.78) 68%, #06121f 94%)',
        }}
      />

      <div
        className={`relative mx-auto flex min-h-full w-full max-w-xl flex-col justify-between pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] lg:max-w-2xl ${
          compactLandscape
            ? 'pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-[max(0.5rem,env(safe-area-inset-top))]'
            : 'pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]'
        }`}
      >
        {/* Top bar */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="font-display text-[11px] font-bold uppercase tracking-[0.35em] text-[#7dffc8]">
              {t.subtitle}
            </div>
            <h1
              className={`font-display font-black uppercase leading-none tracking-tight text-white drop-shadow-[0_3px_0_#06121f] ${
                compactLandscape ? 'text-2xl' : 'text-3xl sm:text-5xl'
              }`}
            >
              {t.brand}
            </h1>
          </div>

          <div className="flex gap-1.5">
            <button
              className="flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-lg border-2 border-[#255c82] bg-[#071829] px-3 text-xs font-black uppercase tracking-wider text-[#bfe9ff] transition hover:border-[#5ee6ff] active:scale-95"
              onClick={onToggleLanguage}
            >
              <Languages size={14} /> {language === 'pt' ? 'PT' : 'EN'}
            </button>
            <button
              className="flex h-11 w-11 items-center justify-center rounded-lg border-2 border-[#255c82] bg-[#071829] text-[#bfe9ff] transition hover:border-[#5ee6ff] active:scale-95"
              onClick={onToggleMute}
              aria-label={t.soundToggle}
            >
              {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
          </div>
        </div>

        {/* Bottom action dock */}
        <div className={`mt-auto ${compactLandscape ? 'pt-2' : 'pt-12 sm:pt-28'}`}>
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#bfe9ff]/90">
            <span className="truncate pr-2">{t.tagline}</span>
            <span className="font-mono-num shrink-0 rounded border border-[#ffb15e]/50 bg-[#071829] px-2 py-0.5 text-[#ffb15e]">
              {t.best} {formatNumber(best, language)}
            </span>
          </div>

          {/* 3 solid ice-plaque mode selectors */}
          <div className="grid grid-cols-3 gap-2">
            {modes.map((item) => {
              const selected = mode === item.id;
              return (
                <button
                  key={item.id}
                  className={`flex flex-col justify-between rounded-lg border-2 text-left transition ${
                    compactLandscape ? 'p-1.5' : 'p-2.5'
                  } ${
                    selected
                      ? 'bg-[#0c273d] shadow-[0_4px_0_#04101f]'
                      : 'border-[#1b4666] bg-[#071626]/95 hover:border-[#2e6e99]'
                  }`}
                  style={{ borderColor: selected ? item.accent : undefined }}
                  onClick={() => onChooseMode(item.id)}
                >
                  <div>
                    <div
                      className="mb-1 h-1 w-8 rounded-full"
                      style={{ backgroundColor: item.accent }}
                    />
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display truncate text-xs font-black uppercase tracking-wide text-white sm:text-sm">
                        {item.name}
                      </span>
                      {item.badge && (
                        <span className="font-mono-num rounded bg-[#ffb15e] px-1 py-0.5 text-[9px] font-black text-[#06121f]">
                          {item.badge}
                        </span>
                      )}
                    </div>
                  </div>
                  {!compactLandscape && (
                    <div className="mt-1 hidden text-[10px] leading-snug text-slate-300/80 sm:block">
                      {item.desc}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Touch-only quick control scheme selector */}
          {isTouch && (
            <div
              className={`flex items-center justify-between gap-2 rounded-lg border-2 border-[#1b4666] bg-[#071626] px-3 ${
                compactLandscape ? 'mt-1.5 py-1' : 'mt-2 py-1.5'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-300">
                <Gamepad2 size={14} className="shrink-0 text-[#7dffc8]" />
                <span>{t.controls}</span>
              </div>
              <div className="flex gap-1">
                {controlOptions.map((item) => (
                  <button
                    key={item.id}
                    className={`min-h-[34px] rounded-md px-2.5 py-1 text-[10px] font-black uppercase tracking-wider transition ${
                      controlScheme === item.id
                        ? 'bg-[#7dffc8] text-[#06121f]'
                        : 'border border-[#1d4a6b] bg-[#0a1e33] text-[#bfe9ff] hover:border-[#5ee6ff]'
                    }`}
                    onClick={() => onChooseControl(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Compact solid parka selector + primary CTA */}
          <div className={`flex flex-col gap-2 sm:flex-row sm:items-stretch ${compactLandscape ? 'mt-1.5' : 'mt-2'}`}>
            <div
              className={`flex items-center justify-between gap-3 rounded-lg border-2 border-[#1b4666] bg-[#071626] px-3 sm:w-56 ${
                compactLandscape ? 'py-1.5' : 'py-2'
              }`}
            >
              <div>
                <div className="text-[9px] font-black uppercase tracking-widest text-slate-400">
                  {t.parka}
                </div>
                <div className="text-xs font-black text-white">
                  {parkaSkin === 'aurora' ? t.parkaAurora : parkaSkin === 'ember' ? t.parkaEmber : t.parkaClassic}
                </div>
              </div>
              <div className="flex gap-1.5">
                {(Object.keys(PARKA_COLORS) as ParkaSkin[]).map((skin) => (
                  <button
                    key={skin}
                    className={`h-7 w-7 rounded-md border-2 transition ${
                      parkaSkin === skin ? 'scale-105 border-white' : 'border-[#255c82] opacity-75 hover:opacity-100'
                    }`}
                    style={{ background: PARKA_COLORS[skin] }}
                    onClick={() => onChooseParka(skin)}
                    aria-label={skin}
                  />
                ))}
              </div>
            </div>

            <button
              className={`game-btn game-btn-primary font-display flex flex-1 items-center justify-center gap-2 px-5 font-black ${
                compactLandscape ? 'py-2 text-sm' : 'py-3.5 text-base'
              }`}
              onClick={onPlay}
            >
              <Play size={18} /> {t.play}
            </button>
          </div>

          {/* Single-line text navigation links */}
          <nav
            className={`flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[11px] font-black uppercase tracking-widest text-[#bfe9ff] ${
              compactLandscape ? 'mt-1.5' : 'mt-3'
            }`}
          >
            <button
              className={`${compactLandscape ? 'min-h-[36px]' : 'min-h-[44px]'} px-1 underline-offset-4 hover:text-[#7dffc8] hover:underline`}
              onClick={onHowTo}
            >
              {t.howToPlay}
            </button>
            <button
              className={`${compactLandscape ? 'min-h-[36px]' : 'min-h-[44px]'} px-1 underline-offset-4 hover:text-[#7dffc8] hover:underline`}
              onClick={onAchievements}
            >
              {t.achievements}
              {achievementsCount > 0 ? ` (${achievementsCount})` : ''}
            </button>
            <button
              className={`${compactLandscape ? 'min-h-[36px]' : 'min-h-[44px]'} px-1 underline-offset-4 hover:text-[#7dffc8] hover:underline`}
              onClick={onScores}
            >
              {t.top5}
            </button>
            <button
              className={`${compactLandscape ? 'min-h-[36px]' : 'min-h-[44px]'} px-1 underline-offset-4 hover:text-[#7dffc8] hover:underline`}
              onClick={onSettings}
            >
              {t.settings}
            </button>
          </nav>

          {!tutorialSeen && !compactLandscape && (
            <div className="mt-1 text-center">
              <button
                className="text-[11px] font-bold text-[#7dffc8] underline-offset-4 hover:underline"
                onClick={onHowTo}
              >
                {t.firstRunHint}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
