'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { engine } from '@/game/engine';
import { makeSnowTexture } from '@/utils/textures';
import { useGameTextures } from './useGameTextures';

const MAX_PARTICLES = 140;
const SNOW_COUNT = 900;

export function Effects() {
  const textures = useGameTextures();
  return (
    <group>
      <Splash textures={textures} />
      <Particles />
      <Snow />
    </group>
  );
}

function Splash({ textures }: { textures: ReturnType<typeof useGameTextures> }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(() => {
    const splash = engine.splash;
    if (!meshRef.current || !materialRef.current) return;
    if (!splash) {
      meshRef.current.visible = false;
      return;
    }
    const t = Math.min(1, splash.age / splash.life);
    meshRef.current.visible = true;
    meshRef.current.position.set(splash.x, 0.95 + t * 0.25, splash.z);
    meshRef.current.scale.setScalar(0.8 + t * 1.5);
    materialRef.current.opacity = Math.max(0, 1 - t);
  });

  return (
    <mesh ref={meshRef} rotation={[-0.24, 0, 0]} renderOrder={5} visible={false}>
      <planeGeometry args={[1.35, 0.95]} />
      <meshBasicMaterial
        ref={materialRef}
        map={textures.splash}
        transparent
        opacity={0.9}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function Particles() {
  const instancedRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);

  useFrame(() => {
    const mesh = instancedRef.current;
    if (!mesh) return;
    for (let index = 0; index < MAX_PARTICLES; index += 1) {
      const particle = engine.fx[index];
      if (!particle) {
        dummy.position.set(0, -100, 0);
        dummy.scale.setScalar(0);
      } else {
        const t = Math.min(1, particle.age / particle.life);
        dummy.position.set(particle.x, particle.y, particle.z);
        dummy.scale.setScalar(particle.size * (1 - t * 0.55));
        color.set(
          particle.kind === 'gold' ? '#ffd166' : particle.kind === 'snow' ? '#ffffff' : '#bff4ff',
        );
        mesh.setColorAt(index, color);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={instancedRef}
      args={[undefined, undefined, MAX_PARTICLES]}
      frustumCulled={false}
      renderOrder={5}
    >
      <octahedronGeometry args={[0.09, 0]} />
      <meshBasicMaterial transparent opacity={0.9} depthWrite={false} />
    </instancedMesh>
  );
}

function Snow() {
  const pointsRef = useRef<THREE.Points>(null);
  const snowTexture = useMemo(() => makeSnowTexture(), []);
  const positions = useMemo(() => {
    const array = new Float32Array(SNOW_COUNT * 3);
    for (let index = 0; index < SNOW_COUNT; index += 1) {
      array[index * 3] = (Math.random() - 0.5) * 36;
      array[index * 3 + 1] = Math.random() * 15;
      array[index * 3 + 2] = (Math.random() - 0.5) * 28 - 2;
    }
    return array;
  }, []);

  useFrame((_, delta) => {
    const points = pointsRef.current;
    if (!points) return;
    const step = Math.min(delta, 0.05);
    const blizzard = engine.mode === 'blizzard';
    const fallMult = blizzard ? 1.55 : 1;
    const windPush = engine.wind * 1.15 + (blizzard ? 1.1 : 0);
    const array = points.geometry.attributes.position.array as Float32Array;
    for (let index = 0; index < SNOW_COUNT; index += 1) {
      const offset = index * 3;
      array[offset + 1] -= (1.0 + (index % 7) * 0.13) * fallMult * step;
      array[offset] +=
        (Math.sin(engine.time * 0.55 + index) * 0.22 + windPush) * step;
      if (array[offset + 1] < 0.15) {
        array[offset + 1] = 15;
        array[offset] = (Math.random() - 0.5) * 36;
        array[offset + 2] = (Math.random() - 0.5) * 28 - 2;
      }
      if (array[offset] > 19) array[offset] = -19;
      if (array[offset] < -19) array[offset] = 19;
    }
    points.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={snowTexture}
        color="#e6faff"
        size={0.12}
        transparent
        opacity={0.72}
        depthWrite={false}
        sizeAttenuation
        alphaTest={0.01}
      />
    </points>
  );
}
