'use client';

import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useGameStore } from '@/store/gameStore';
import { ArcticScene } from './ArcticScene';

function ProgressReporter() {
  const { active, progress } = useProgress();
  const setLoadProgress = useGameStore((s) => s.setLoadProgress);

  useEffect(() => {
    setLoadProgress(Math.round(progress));
  }, [progress, setLoadProgress]);

  useEffect(() => {
    if (!active && progress >= 100) setLoadProgress(100);
  }, [active, progress, setLoadProgress]);

  return null;
}

function SceneReadySignal() {
  const setSceneReady = useGameStore((s) => s.setSceneReady);
  const setLoadProgress = useGameStore((s) => s.setLoadProgress);
  const signaled = useRef(false);

  useFrame(() => {
    if (signaled.current) return;
    signaled.current = true;
    setLoadProgress(100);
    setSceneReady(true);
  });

  return null;
}

export function GameCanvas() {
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);
  const high = graphicsQuality === 'high';

  return (
    <>
      <ProgressReporter />
      <Canvas
        flat
        shadows={high}
        dpr={high ? [1, 1.6] : 1}
        gl={{
          antialias: high,
          powerPreference: 'high-performance',
          toneMapping: THREE.NoToneMapping,
        }}
        camera={{ position: [0, 14.5, 15.5], fov: 44, near: 0.1, far: 140 }}
        className="!absolute inset-0"
      >
        <Suspense fallback={null}>
          <ArcticScene />
          <SceneReadySignal />
          {high && (
            <EffectComposer multisampling={0}>
              <Bloom
                mipmapBlur
                intensity={0.35}
                luminanceThreshold={0.92}
                luminanceSmoothing={0.28}
              />
              <Vignette eskil={false} offset={0.2} darkness={0.48} />
            </EffectComposer>
          )}
        </Suspense>
      </Canvas>
    </>
  );
}
