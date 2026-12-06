'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect } from 'react';
import { engine } from '@/game/engine';
import { input } from '@/game/input';
import { useGameStore } from '@/store/gameStore';
import { soundEngine } from '@/utils/soundEngine';
import { haptics } from '@/utils/haptics';

export function Simulation() {
  const resetCounter = useGameStore((state) => state.resetCounter);
  const mode = useGameStore((state) => state.mode);
  const phase = useGameStore((state) => state.phase);

  useEffect(() => {
    engine.reset(phase, mode, resetCounter);
  }, [resetCounter, phase, mode]);

  useFrame((_, delta) => {
    engine.updateFx(delta);

    const state = useGameStore.getState();
    if (state.status === 'ready' && engine.player.dead) {
      engine.respawn();
    }
    if (state.status !== 'playing') return;

    if (engine.player.dead) {
      engine.respawn();
      return;
    }

    engine.update(delta, input);
    soundEngine.updateEnvironment(engine.temp, Math.abs(engine.wind), engine.mode === 'blizzard', delta);

    for (const event of engine.drainEvents()) {
      switch (event.type) {
        case 'collect':
          state.collectBlock(event.points, event.blocks, event.streak);
          soundEngine.collect(event.streak);
          haptics.light();
          break;
        case 'fish':
          state.catchFish();
          soundEngine.fish();
          haptics.medium();
          break;
        case 'popup':
          state.pushPopup(event.text, event.tone, event.x, event.z);
          break;
        case 'flip':
          soundEngine.flip();
          haptics.light();
          break;
        case 'blocks':
          state.setBlocks(event.value);
          break;
        case 'temp':
          state.setTemp(event.value);
          if (event.value <= -20 && event.value % 5 === 0) soundEngine.freezeWarn();
          break;
        case 'life':
          state.loseLife(event.reason);
          if (event.reason === 'water' || event.reason === 'edge') {
            soundEngine.splash();
          } else if (event.reason === 'bear') {
            soundEngine.bear();
          } else if (event.reason === 'clam') {
            soundEngine.clam();
          } else if (event.reason === 'goose') {
            soundEngine.goose();
          } else if (event.reason === 'freeze') {
            soundEngine.hazard();
          } else {
            soundEngine.hazard();
          }
          haptics.error();
          break;
        case 'freeze':
          soundEngine.freezeWarn();
          break;
        case 'phaseclear':
          state.phaseClear(event.temp, event.blocks);
          soundEngine.phaseClear();
          haptics.success();
          break;
        case 'jump':
          soundEngine.jump();
          break;
        case 'land':
          soundEngine.land();
          break;
        default:
          break;
      }
    }
  });

  return null;
}
