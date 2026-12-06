'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { engine } from '@/game/engine';
import { makeShadowTexture } from '@/utils/textures';
import { useGameTextures, type GameTextures } from './useGameTextures';

const LANE_COUNT = 4;
const MAX_FLOES = 6;
const HAZARD_SLOTS = LANE_COUNT * MAX_FLOES;
const FISH_SLOTS = 8;
const BIRD_SLOTS = 6;

export function Creatures() {
  const textures = useGameTextures();
  return (
    <group>
      <Bear textures={textures} />
      <Hazards textures={textures} />
      <FishSprites textures={textures} />
      <BirdSprites textures={textures} />
    </group>
  );
}

function Bear({ textures }: { textures: GameTextures }) {
  const shadowTexture = useMemo(() => makeShadowTexture(), []);
  const meshRef = useRef<THREE.Mesh>(null);
  const shadowRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const bear = engine.bear;
    if (meshRef.current) {
      meshRef.current.position.set(bear.x, 1.08, -5.6);
      meshRef.current.rotation.x = -0.22;
      meshRef.current.scale.x = bear.dir === -1 ? -1 : 1;
    }
    if (shadowRef.current) {
      shadowRef.current.position.set(bear.x, 0.645, -5.6);
      shadowRef.current.scale.x = bear.dir === -1 ? -1 : 1;
    }
  });

  return (
    <group>
      <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.35, 1.05]} />
        <meshBasicMaterial map={shadowTexture} transparent opacity={0.55} depthWrite={false} />
      </mesh>
      <mesh ref={meshRef} renderOrder={3}>
        <planeGeometry args={[2.35, 1.05]} />
        <meshStandardMaterial
          map={textures.bear}
          transparent
          alphaTest={0.08}
          roughness={0.85}
          metalness={0}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function Hazards({ textures }: { textures: GameTextures }) {
  const groups = useRef<Array<THREE.Group | null>>([]);
  const materials = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const rings = useRef<Array<THREE.MeshBasicMaterial | null>>([]);

  useFrame(() => {
    let slot = 0;
    for (let laneIndex = 0; laneIndex < LANE_COUNT; laneIndex += 1) {
      const lane = engine.lanes[laneIndex];
      for (let floeIndex = 0; floeIndex < MAX_FLOES; floeIndex += 1) {
        const group = groups.current[slot];
        const floe = lane?.floes[floeIndex];
        if (!group) {
          slot += 1;
          continue;
        }
        if (!lane || !floe || floe.hazard === 'none') {
          group.visible = false;
          slot += 1;
          continue;
        }
        const x = engine.getFloeX(lane, floe);
        const broken = floe.brokenUntil > engine.time;
        if (broken || Math.abs(x) > 9.5) {
          group.visible = false;
          slot += 1;
          continue;
        }

        const isClam = floe.hazard === 'clam';
        const open = isClam && engine.isClamOpen(floe);
        group.visible = true;
        const crabBob = isClam ? 0 : Math.sin(engine.time * 4 + floe.hazardPhase) * 0.06;
        group.position.set(x + crabBob, 0.98, lane.z);
        group.scale.x = isClam ? 0.95 : 1.08;

        const material = materials.current[slot];
        if (material) {
          const map = isClam
            ? open
              ? textures.clamOpen
              : textures.clamClosed
            : textures.crab;
          if (material.map !== map) {
            material.map = map;
            material.needsUpdate = true;
          }
          material.emissiveIntensity = isClam && open ? 0.35 : 0.05;
        }

        const ring = rings.current[slot];
        if (ring) {
          ring.opacity = isClam ? (open ? 0.72 : 0.14) : 0.34;
          ring.color.set(isClam ? (open ? '#ff7a5c' : '#5ee6ff') : '#ff7a5c');
        }
        slot += 1;
      }
    }
    for (; slot < HAZARD_SLOTS; slot += 1) {
      const group = groups.current[slot];
      if (group) group.visible = false;
    }
  });

  return (
    <group>
      {Array.from({ length: HAZARD_SLOTS }).map((_, index) => (
        <group
          key={index}
          ref={(el) => {
            groups.current[index] = el;
          }}
          visible={false}
        >
          <mesh rotation={[-0.24, 0, 0]} renderOrder={3}>
            <planeGeometry args={[1, 0.72]} />
            <meshStandardMaterial
              ref={(el) => {
                materials.current[index] = el;
              }}
              map={textures.crab}
              transparent
              alphaTest={0.08}
              roughness={0.8}
              metalness={0}
              emissive="#ff7a3c"
              emissiveIntensity={0.05}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, -0.33, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.34, 0.46, 28]} />
            <meshBasicMaterial
              ref={(el) => {
                rings.current[index] = el;
              }}
              color="#ffd166"
              transparent
              opacity={0.16}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function FishSprites({ textures }: { textures: GameTextures }) {
  const groups = useRef<Array<THREE.Group | null>>([]);

  useFrame(() => {
    for (let index = 0; index < FISH_SLOTS; index += 1) {
      const group = groups.current[index];
      if (!group) continue;
      const fish = engine.fish[index];
      if (!fish) {
        group.visible = false;
        continue;
      }
      const y = 0.35 + Math.abs(Math.sin((5 - fish.life) * 3.1 + fish.phase)) * 0.95;
      group.visible = true;
      group.position.set(fish.x, y + 0.22, fish.z);
      group.scale.x = fish.vx < 0 ? -1 : 1;
    }
  });

  return (
    <group>
      {Array.from({ length: FISH_SLOTS }).map((_, index) => (
        <group
          key={index}
          ref={(el) => {
            groups.current[index] = el;
          }}
          visible={false}
        >
          <mesh rotation={[-0.24, 0, 0]} renderOrder={3}>
            <planeGeometry args={[0.78, 0.52]} />
            <meshStandardMaterial
              map={textures.fish}
              transparent
              alphaTest={0.08}
              roughness={0.6}
              metalness={0.1}
              emissive="#ffb020"
              emissiveIntensity={0.35}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function BirdSprites({ textures }: { textures: GameTextures }) {
  const groups = useRef<Array<THREE.Group | null>>([]);
  const materials = useRef<Array<THREE.MeshStandardMaterial | null>>([]);

  useFrame(() => {
    for (let index = 0; index < BIRD_SLOTS; index += 1) {
      const group = groups.current[index];
      if (!group) continue;
      const bird = engine.birds[index];
      if (!bird) {
        group.visible = false;
        continue;
      }
      group.visible = true;
      group.position.set(bird.x, bird.y, bird.z);
      group.scale.x = bird.speed < 0 ? -1 : 1;
      group.rotation.z = Math.sin(engine.time * 9 + bird.phase) * 0.08;
      const material = materials.current[index];
      if (material) {
        const map =
          Math.sin(engine.time * 12 + bird.phase) > 0 ? textures.gooseUp : textures.gooseDown;
        if (material.map !== map) {
          material.map = map;
          material.needsUpdate = true;
        }
      }
    }
  });

  return (
    <group>
      {Array.from({ length: BIRD_SLOTS }).map((_, index) => (
        <group
          key={index}
          ref={(el) => {
            groups.current[index] = el;
          }}
          visible={false}
        >
          <mesh rotation={[-0.18, 0, 0]} renderOrder={3}>
            <planeGeometry args={[1.25, 0.78]} />
            <meshStandardMaterial
              ref={(el) => {
                materials.current[index] = el;
              }}
              map={textures.gooseUp}
              transparent
              alphaTest={0.08}
              roughness={0.85}
              metalness={0}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
