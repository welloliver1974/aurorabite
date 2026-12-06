'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { engine } from '@/game/engine';
import { makeCrackTexture, makeIceTexture, makeRimTexture } from '@/utils/textures';

const LANE_COUNT = 4;
const MAX_FLOES = 6;

export function Lanes() {
  const iceTexture = useMemo(() => makeIceTexture(), []);
  const crackTexture = useMemo(() => makeCrackTexture(), []);
  const rimTexture = useMemo(() => makeRimTexture(), []);
  const groups = useRef<Array<THREE.Group | null>>([]);
  const mainMats = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const topMats = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const rimMats = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const crackMats = useRef<Array<THREE.MeshBasicMaterial | null>>([]);

  useFrame(() => {
    for (let laneIndex = 0; laneIndex < LANE_COUNT; laneIndex += 1) {
      const lane = engine.lanes[laneIndex];
      if (!lane) continue;
      for (let floeIndex = 0; floeIndex < MAX_FLOES; floeIndex += 1) {
        const slot = laneIndex * MAX_FLOES + floeIndex;
        const group = groups.current[slot];
        if (!group) continue;
        const floe = lane.floes[floeIndex];
        if (!floe) {
          group.visible = false;
          continue;
        }
        const x = engine.getFloeX(lane, floe);
        const broken = floe.brokenUntil > engine.time;
        group.visible = !broken && Math.abs(x) < 9.6;
        if (!group.visible) continue;

        const bounce = engine.floeBounce.get(floe.id) ?? 0;
        const dip = Math.sin(bounce * Math.PI) * 0.14;
        const bob = Math.sin(engine.time * 1.15 + floe.hazardPhase) * 0.018 - dip;
        const tremble =
          floe.fragile && engine.player.row === laneIndex && Math.abs(engine.player.x - x) < floe.width / 2
            ? Math.sin(engine.time * 48) * 0.025
            : 0;
        group.position.set(x + tremble, bob, lane.z);
        group.scale.x = floe.width;

        const active = floe.active;
        const main = mainMats.current[slot];
        const top = topMats.current[slot];
        const rim = rimMats.current[slot];
        if (main) {
          main.color.set(active ? '#bfe9ff' : '#25557a');
          main.emissive.set(active ? '#186a94' : '#06121f');
          main.emissiveIntensity = active ? 0.28 : 0.04;
        }
        if (top) {
          top.color.set(active ? '#f2fbff' : '#3b739c');
          top.emissive.set(active ? '#7dffc8' : '#06121f');
          top.emissiveIntensity = active ? 0.14 : 0.02;
        }
        if (rim) {
          rim.color.set(floe.fragile ? '#ff7a5c' : active ? '#7dffc8' : '#183a54');
          rim.opacity = floe.fragile ? 0.72 : active ? 0.62 : 0.25;
        }
        const crack = crackMats.current[slot];
        if (crack) {
          crack.opacity = floe.fragile ? 0.9 : 0;
          crack.visible = floe.fragile;
        }
      }
    }
  });

  return (
    <group>
      {Array.from({ length: LANE_COUNT }).map((_, laneIndex) => (
        <group key={laneIndex}>
          {Array.from({ length: MAX_FLOES }).map((_, floeIndex) => {
            const slot = laneIndex * MAX_FLOES + floeIndex;
            return (
              <group
                key={floeIndex}
                ref={(el) => {
                  groups.current[slot] = el;
                }}
              >
                {/* Submerged ice skirt */}
                <mesh position={[0, 0.08, 0]}>
                  <boxGeometry args={[1.03, 0.26, 1.48]} />
                  <meshStandardMaterial color="#0b3452" roughness={0.6} metalness={0.05} />
                </mesh>

                {/* Main ice body */}
                <mesh castShadow receiveShadow position={[0, 0.32, 0]}>
                  <boxGeometry args={[0.98, 0.44, 1.42]} />
                  <meshStandardMaterial
                    ref={(el) => {
                      mainMats.current[slot] = el;
                    }}
                    map={iceTexture}
                    color="#bfe9ff"
                    roughness={0.34}
                    metalness={0.04}
                    emissive="#186a94"
                    emissiveIntensity={0.28}
                  />
                </mesh>

                {/* Snow-frosted beveled top slab */}
                <mesh castShadow receiveShadow position={[0, 0.56, 0]}>
                  <boxGeometry args={[0.93, 0.1, 1.34]} />
                  <meshStandardMaterial
                    ref={(el) => {
                      topMats.current[slot] = el;
                    }}
                    map={iceTexture}
                    color="#f2fbff"
                    roughness={0.3}
                    metalness={0.02}
                    emissive="#7dffc8"
                    emissiveIntensity={0.14}
                  />
                </mesh>

                {/* Crisp rectangular outline collar (no diagonal wireframe) */}
                <mesh position={[0, 0.614, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[0.94, 1.35]} />
                  <meshBasicMaterial
                    ref={(el) => {
                      rimMats.current[slot] = el;
                    }}
                    map={rimTexture}
                    color="#7dffc8"
                    transparent
                    opacity={0.62}
                    depthWrite={false}
                  />
                </mesh>

                {/* Fragile crack decal */}
                <mesh position={[0, 0.618, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[0.9, 1.3]} />
                  <meshBasicMaterial
                    ref={(el) => {
                      crackMats.current[slot] = el;
                    }}
                    map={crackTexture}
                    transparent
                    opacity={0}
                    depthWrite={false}
                  />
                </mesh>
              </group>
            );
          })}
        </group>
      ))}
    </group>
  );
}
