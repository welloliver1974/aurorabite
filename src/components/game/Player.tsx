'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { engine } from '@/game/engine';
import { input } from '@/game/input';
import { useGameStore } from '@/store/gameStore';
import { makeShadowTexture } from '@/utils/textures';
import { useGameTextures, WALK_FRAMES } from './useGameTextures';

const SKIN_COLORS: Record<string, string> = {
  aurora: '#e8fff7',
  ember: '#ffd6a8',
  classic: '#ffffff',
};

export function Player() {
  const textures = useGameTextures();
  const shadowTexture = useMemo(() => makeShadowTexture(), []);
  const parkaSkin = useGameStore((state) => state.parkaSkin);
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.MeshBasicMaterial>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const lastMap = useRef<THREE.Texture | null>(null);

  useFrame(() => {
    const player = engine.player;
    const moving = input.left || input.right;
    let texture: THREE.Texture = textures.idleFront;

    if (player.jumping) {
      texture = textures.jump;
    } else if (engine.collectFlash > 0) {
      texture = textures.collect;
    } else if (moving) {
      const frame = Math.floor(player.walk) % WALK_FRAMES.length;
      texture = textures[WALK_FRAMES[frame]];
    }

    const flip = player.dir === -1 && !player.jumping && engine.collectFlash <= 0;

    if (materialRef.current) {
      if (lastMap.current !== texture) {
        materialRef.current.map = texture;
        materialRef.current.needsUpdate = true;
        lastMap.current = texture;
      }
      const baseColor = SKIN_COLORS[parkaSkin] ?? '#ffffff';
      if (player.invuln > 0) {
        const pulse = Math.sin(engine.time * 20) > 0;
        materialRef.current.color.set(pulse ? '#7dffc8' : baseColor);
      } else {
        materialRef.current.color.set(baseColor);
      }
      materialRef.current.opacity = 1;
    }

    if (meshRef.current) {
      const squash = engine.landTimer > 0 ? engine.landTimer / 0.08 : 0;
      const sx = (flip ? -1 : 1) * (1 + squash * 0.16);
      const sy = 1 - squash * 0.16;
      const pulseScale = player.invuln > 0 ? 1 + Math.sin(engine.time * 20) * 0.03 : 1;
      meshRef.current.position.set(player.x, player.y + 0.94 - squash * 0.1, player.z);
      meshRef.current.rotation.x = -0.24;
      meshRef.current.scale.set(sx * pulseScale, sy * pulseScale, 1);
    }

    if (shadowRef.current) {
      const air = Math.max(0, player.y - 0.62);
      shadowRef.current.position.set(player.x, 0.635, player.z);
      const scale = 1 - Math.min(0.42, air * 0.34);
      shadowRef.current.scale.setScalar(scale);
      const material = shadowRef.current.material as THREE.MeshBasicMaterial;
      material.opacity = Math.max(0.18, 0.68 - air * 0.32);
    }
  });

  return (
    <group>
      <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.3, 1.15]} />
        <meshBasicMaterial
          map={shadowTexture}
          transparent
          opacity={0.68}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={meshRef} renderOrder={4}>
        <planeGeometry args={[1.38, 1.92]} />
        <meshBasicMaterial
          ref={materialRef}
          map={textures.idleFront}
          transparent
          alphaTest={0.08}
          side={THREE.DoubleSide}
          depthWrite={false}
          fog={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
