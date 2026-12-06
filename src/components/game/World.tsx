'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { engine, NEED_BLOCKS, SHELTER_X } from '@/game/engine';
import { getPhaseConfig } from '@/game/levels';
import { useGameStore } from '@/store/gameStore';
import { makeSnowTexture } from '@/utils/textures';

export function World() {
  return (
    <group>
      <Sky />
      <Aurora />
      <Stars />
      <Moon />
      <Water />
      <Shore />
      <Shelter />
      <Icebergs />
      <Lights />
    </group>
  );
}

function Sky() {
  const phase = useGameStore((s) => s.phase);
  const mode = useGameStore((s) => s.mode);
  const config = useMemo(() => getPhaseConfig(phase, mode), [phase, mode]);

  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color(config.skyTop) },
      uBottom: { value: new THREE.Color(config.skyBottom) },
      uGlow: { value: new THREE.Color(config.auroraB) },
      uTime: { value: 0 },
    }),
    [config],
  );

  useFrame((_, delta) => {
    uniforms.uTime.value += delta;
  });

  return (
    <mesh position={[0, 0, 0]} scale={[1, 1, 1]} renderOrder={-10}>
      <sphereGeometry args={[70, 32, 20]} />
      <shaderMaterial
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
        vertexShader={`
          varying vec3 vWorld;
          void main() {
            vWorld = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          varying vec3 vWorld;
          uniform vec3 uTop;
          uniform vec3 uBottom;
          uniform vec3 uGlow;
          uniform float uTime;
          void main() {
            float h = clamp(vWorld.y / 70.0, -0.2, 1.0);
            vec3 col = mix(uBottom, uTop, smoothstep(-0.15, 0.85, h));
            float horizon = smoothstep(0.34, -0.02, h);
            col += uGlow * horizon * 0.16;
            float glow = pow(max(0.0, 1.0 - abs(h - 0.05) * 3.0), 3.0);
            col += uGlow * glow * 0.08;
            gl_FragColor = vec4(col, 1.0);
          }
        `}
      />
    </mesh>
  );
}

function Stars() {
  const positions = useMemo(() => {
    const count = 420;
    const array = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.42;
      const radius = 58;
      array[i * 3] = Math.cos(theta) * Math.sin(phi) * radius;
      array[i * 3 + 1] = Math.cos(phi) * radius * 0.9 + 4;
      array[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * radius;
    }
    return array;
  }, []);

  const pointsRef = useRef<THREE.Points>(null);

  useFrame((_, delta) => {
    if (pointsRef.current) pointsRef.current.rotation.y += delta * 0.006;
  });

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#dff6ff"
        size={0.34}
        sizeAttenuation
        transparent
        opacity={0.75}
        depthWrite={false}
      />
    </points>
  );
}

function Aurora() {
  const phase = useGameStore((s) => s.phase);
  const mode = useGameStore((s) => s.mode);
  const config = useMemo(() => getPhaseConfig(phase, mode), [phase, mode]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(config.auroraA) },
      uColorB: { value: new THREE.Color(config.auroraB) },
      uIntensity: { value: mode === 'blizzard' ? 0.55 : 0.95 },
    }),
    [config, mode],
  );

  useFrame((_, delta) => {
    uniforms.uTime.value += delta * 0.7;
  });

  return (
    <group position={[0, 4.6, -19]}>
      {[0, 1, 2, 3].map((layer) => (
        <mesh
          key={layer}
          position={[0, layer * 0.55, layer * -0.9]}
          scale={[32 + layer * 5, 4.2 + layer * 0.85, 1]}
          renderOrder={-8}
        >
          <planeGeometry args={[1, 1]} />
          <shaderMaterial
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            uniforms={uniforms}
            vertexShader={`
              varying vec2 vUv;
              void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `}
            fragmentShader={`
              varying vec2 vUv;
              uniform float uTime;
              uniform vec3 uColorA;
              uniform vec3 uColorB;
              uniform float uIntensity;
              float hash(vec2 p) {
                return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
              }
              void main() {
                float t = uTime;
                float band = 0.0;
                for (int i = 0; i < 4; i++) {
                  float fi = float(i);
                  float y = 0.42 + 0.11 * sin(vUv.x * 3.1 + t * 0.32 + fi * 1.7);
                  y += 0.045 * sin(vUv.x * 7.3 - t * 0.5 + fi * 2.1);
                  float d = abs(vUv.y - y);
                  float ribbon = smoothstep(0.17, 0.0, d);
                  float flicker = 0.55 + 0.45 * sin(vUv.x * 12.0 + t * 1.2 + fi * 3.0);
                  band += ribbon * flicker;
                }
                float vertical = smoothstep(0.0, 0.42, vUv.y) * smoothstep(1.0, 0.62, vUv.y);
                float edges = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
                float grain = 0.82 + 0.18 * hash(floor(vUv * 90.0) + floor(t));
                vec3 col = mix(uColorA, uColorB, clamp(vUv.x * 0.8 + 0.15 * sin(t * 0.2), 0.0, 1.0));
                col += vec3(0.12, 0.2, 0.25) * band;
                float alpha = band * vertical * edges * uIntensity * grain * 0.55;
                if (alpha < 0.004) discard;
                gl_FragColor = vec4(col, alpha);
              }
            `}
          />
        </mesh>
      ))}
    </group>
  );
}

function Moon() {
  return (
    <group position={[5.4, 8.2, -22]}>
      <mesh>
        <sphereGeometry args={[1.2, 24, 24]} />
        <meshBasicMaterial color="#eaf8ff" />
      </mesh>
      <mesh>
        <sphereGeometry args={[2.0, 24, 24]} />
        <meshBasicMaterial color="#9fe8ff" transparent opacity={0.12} depthWrite={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[3.4, 24, 24]} />
        <meshBasicMaterial color="#6fd6ff" transparent opacity={0.05} depthWrite={false} />
      </mesh>
      <pointLight color="#bfeaff" intensity={10} distance={50} decay={1.4} />
    </group>
  );
}

function Water() {
  const phase = useGameStore((s) => s.phase);
  const mode = useGameStore((s) => s.mode);
  const config = useMemo(() => getPhaseConfig(phase, mode), [phase, mode]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(config.waterDeep) },
      uShallow: { value: new THREE.Color(config.waterShallow) },
      uAurora: { value: new THREE.Color(config.auroraA) },
    }),
    [config],
  );

  useFrame((_, delta) => {
    uniforms.uTime.value += delta;
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 8]} receiveShadow>
      <planeGeometry args={[140, 140, 1, 1]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={`
          varying vec2 vUv;
          varying vec3 vWorld;
          void main() {
            vUv = uv;
            vec4 world = modelMatrix * vec4(position, 1.0);
            vWorld = world.xyz;
            gl_Position = projectionMatrix * viewMatrix * world;
          }
        `}
        fragmentShader={`
          varying vec2 vUv;
          varying vec3 vWorld;
          uniform float uTime;
          uniform vec3 uDeep;
          uniform vec3 uShallow;
          uniform vec3 uAurora;
          void main() {
            vec2 p = vWorld.xz;
            float t = uTime;
            float wave = sin(p.x * 0.45 + t * 0.5) * 0.35
              + cos(p.y * 0.75 - t * 0.45) * 0.45
              + sin((p.x + p.y) * 0.32 + t * 0.35) * 0.22;
            float laneShadow = smoothstep(4.6, 0.0, abs(p.y)) * 0.28;
            float depthMix = clamp(0.45 + wave * 0.16 - laneShadow, 0.0, 1.0);
            vec3 col = mix(uDeep, uShallow, depthMix);
            float ripple = smoothstep(0.68, 1.0, sin(p.y * 1.35 - t * 0.85 + sin(p.x * 0.35 + t * 0.3) * 0.7) * 0.5 + 0.5);
            col += vec3(0.06, 0.16, 0.24) * ripple * 0.16;
            float horizonBand = smoothstep(2.0, 14.0, p.y + 8.0);
            float auroraWave = smoothstep(0.15, 0.95, sin(p.x * 0.28 + t * 0.35 + sin(p.y * 0.4) * 0.8) * 0.5 + 0.5);
            col += uAurora * auroraWave * (0.04 + 0.07 * (1.0 - horizonBand));
            float foam = smoothstep(0.75, 0.0, abs(vWorld.z + 4.22))
              * (0.42 + 0.35 * sin(p.x * 2.1 + t * 1.5));
            col = mix(col, vec3(0.84, 0.96, 1.0), clamp(foam, 0.0, 1.0) * 0.52);
            float fade = 1.0 - smoothstep(16.0, 52.0, length(p - vec2(0.0, 4.0)));
            gl_FragColor = vec4(col, 0.96 * fade + 0.04);
          }
        `}
        transparent
      />
    </mesh>
  );
}

function Shore() {
  const snowTexture = useMemo(() => makeSnowTexture(), []);

  return (
    <group>
      {/* Cliff foundation */}
      <mesh position={[0, 0.22, -8.3]} receiveShadow>
        <boxGeometry args={[38, 0.56, 8.2]} />
        <meshStandardMaterial color="#8ebcd4" roughness={0.88} metalness={0.03} />
      </mesh>
      {/* Crisp front shoreline ink rim */}
      <mesh position={[0, 0.515, -4.24]}>
        <boxGeometry args={[38, 0.06, 0.14]} />
        <meshStandardMaterial color="#0b2840" roughness={0.75} />
      </mesh>
      {/* Back cliff edge rim so shore reads as a sculpted Arctic peninsula */}
      <mesh position={[0, 0.46, -12.35]}>
        <boxGeometry args={[38, 0.28, 0.35]} />
        <meshStandardMaterial color="#173852" roughness={0.85} />
      </mesh>
      {/* Snow top deck */}
      <mesh position={[0, 0.525, -8.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[38, 8.0]} />
        <meshStandardMaterial color="#eef9ff" roughness={0.85} metalness={0.01} />
      </mesh>

      {/* Sculpted snowbanks */}
      {[
        [-7.6, -6.2, 0.75],
        [-6.6, -8.6, 0.85],
        [7.2, -7.8, 0.72],
        [8.4, -5.8, 0.52],
        [2.6, -9.2, 0.68],
        [-1.8, -9.8, 0.78],
        [10.2, -10.5, 1.15],
        [-10.4, -10.2, 1.1],
      ].map(([x, z, s], index) => (
        <mesh key={index} position={[x, 0.5 + s * 0.2, z]} scale={[1.3, 0.45, 0.95]}>
          <dodecahedronGeometry args={[s, 1]} />
          <meshStandardMaterial color="#f5fcff" roughness={0.92} />
        </mesh>
      ))}

      {/* Dark Arctic stones for diorama contrast */}
      {[
        [-8.8, -5.1, 0.34],
        [6.8, -4.9, 0.28],
        [0.8, -8.8, 0.32],
        [-5.7, -9.2, 0.36],
      ].map(([x, z, s], index) => (
        <mesh key={`rock-${index}`} position={[x, 0.55, z]} rotation={[0.2, index * 1.1, 0.1]} scale={[1.2, 0.65, 1]}>
          <dodecahedronGeometry args={[s, 0]} />
          <meshStandardMaterial color="#1b354b" roughness={0.9} />
        </mesh>
      ))}

      {/* Shelter beacon post */}
      <group position={[SHELTER_X + 1.85, 0.52, -5.35]}>
        <mesh position={[0, 0.42, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.06, 0.84, 8]} />
          <meshStandardMaterial color="#4a3122" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.78, 0]} castShadow>
          <boxGeometry args={[0.52, 0.24, 0.08]} />
          <meshStandardMaterial color="#0b2438" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.78, 0.045]}>
          <planeGeometry args={[0.42, 0.14]} />
          <meshBasicMaterial color="#7dffc8" />
        </mesh>
      </group>

      <mesh position={[0, 0.5, -4.32]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[38, 0.5]} />
        <meshBasicMaterial map={snowTexture} transparent opacity={0.45} depthWrite={false} />
      </mesh>
    </group>
  );
}

const IGLOO_BLOCKS = (() => {
  const blocks: Array<{ pos: [number, number, number]; rotY: number; scale: [number, number, number] }> = [];
  // Ring 1 (7 blocks)
  for (let i = 0; i < 7; i += 1) {
    const angle = (i / 7) * Math.PI * 2 + 0.35;
    blocks.push({
      pos: [Math.cos(angle) * 0.96, 0.2, Math.sin(angle) * 0.96],
      rotY: -angle,
      scale: [0.34, 0.32, 0.68],
    });
  }
  // Ring 2 (5 blocks)
  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * Math.PI * 2 + 0.15;
    blocks.push({
      pos: [Math.cos(angle) * 0.7, 0.56, Math.sin(angle) * 0.7],
      rotY: -angle,
      scale: [0.32, 0.3, 0.64],
    });
  }
  // Ring 3 (3 blocks)
  for (let i = 0; i < 3; i += 1) {
    const angle = (i / 3) * Math.PI * 2;
    blocks.push({
      pos: [Math.cos(angle) * 0.36, 0.88, Math.sin(angle) * 0.36],
      rotY: -angle,
      scale: [0.3, 0.28, 0.54],
    });
  }
  // Cap block (16th block)
  blocks.push({
    pos: [0, 1.08, 0],
    rotY: 0,
    scale: [0.48, 0.2, 0.48],
  });
  return blocks;
})();

function Shelter() {
  const groupRef = useRef<THREE.Group>(null);
  const blockRefs = useRef<Array<THREE.Mesh | null>>([]);
  const blockScales = useRef<number[]>(Array(NEED_BLOCKS).fill(0));
  const doorwayRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const flagRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const smokeRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    const blocks = engine.blocks;
    const p = blocks / NEED_BLOCKS;

    for (let i = 0; i < NEED_BLOCKS; i += 1) {
      const mesh = blockRefs.current[i];
      if (!mesh) continue;
      const target = i < blocks ? 1 : 0;
      const curr = blockScales.current[i];
      const next = curr + (target - curr) * Math.min(1, delta * 12);
      blockScales.current[i] = next;
      mesh.visible = next > 0.02;
      if (mesh.visible) {
        const def = IGLOO_BLOCKS[i];
        mesh.scale.set(def.scale[0] * next, def.scale[1] * next, def.scale[2] * next);
      }
    }

    if (doorwayRef.current) {
      const doorTarget = Math.min(1, p * 1.4);
      doorwayRef.current.visible = doorTarget > 0.05;
      doorwayRef.current.scale.setScalar(Math.max(0.05, doorTarget));
    }

    if (glowRef.current) {
      const material = glowRef.current.material as THREE.MeshBasicMaterial;
      material.opacity = 0.1 + p * 0.45;
      glowRef.current.scale.setScalar(0.65 + p * 0.85 + Math.sin(engine.time * 2.2) * 0.04);
    }
    if (flagRef.current) {
      flagRef.current.visible = blocks >= NEED_BLOCKS;
      flagRef.current.rotation.y = Math.sin(engine.time * 2.6) * 0.25;
    }
    if (smokeRef.current) {
      smokeRef.current.visible = blocks >= NEED_BLOCKS;
      smokeRef.current.position.y = 1.45 + ((engine.time * 0.45) % 0.75);
      const sMat = smokeRef.current.material as THREE.MeshBasicMaterial;
      sMat.opacity = 0.35 * (1 - ((engine.time * 0.45) % 0.75) / 0.75);
    }
    if (ringRef.current) {
      const ready = blocks >= NEED_BLOCKS;
      ringRef.current.visible = true;
      const material = ringRef.current.material as THREE.MeshBasicMaterial;
      material.opacity = ready ? 0.55 + Math.sin(engine.time * 5) * 0.22 : 0.16 + Math.sin(engine.time * 2) * 0.06;
      material.color.set(ready ? '#7dffc8' : '#ffb15e');
      ringRef.current.rotation.z += delta * (ready ? 1.5 : 0.6);
      ringRef.current.position.y = 1.65 + Math.sin(engine.time * 2.2) * 0.1;
    }
    if (groupRef.current) {
      groupRef.current.position.y = 0.52;
    }
  });

  return (
    <group ref={groupRef} position={[SHELTER_X, 0.52, -5.85]}>
      <mesh ref={glowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[1.9, 32]} />
        <meshBasicMaterial color="#ffb15e" transparent opacity={0.14} depthWrite={false} />
      </mesh>

      {/* Blueprint foundation circle */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <ringGeometry args={[1.05, 1.16, 32]} />
        <meshBasicMaterial color="#bfe9ff" transparent opacity={0.45} depthWrite={false} />
      </mesh>

      {/* 16 individual ice blocks */}
      {IGLOO_BLOCKS.map((block, index) => (
        <mesh
          key={index}
          ref={(el) => {
            blockRefs.current[index] = el;
          }}
          position={block.pos}
          rotation={[0, block.rotY, 0]}
          castShadow
          receiveShadow
          visible={false}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial
            color={index % 2 === 0 ? '#f4fdff' : '#d6f2ff'}
            roughness={0.45}
            metalness={0.04}
            emissive="#5ee6ff"
            emissiveIntensity={0.08}
          />
        </mesh>
      ))}

      {/* Warm lit igloo tunnel entrance facing shore/camera */}
      <group ref={doorwayRef} visible={false}>
        <mesh position={[0, 0.24, 1.08]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.42, 0.46, 0.78, 12, 1, true, 0, Math.PI]} />
          <meshStandardMaterial color="#e8f9ff" roughness={0.5} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.28, 1.38]}>
          <circleGeometry args={[0.3, 16]} />
          <meshBasicMaterial color="#ffb15e" />
        </mesh>
        <pointLight position={[0, 0.35, 1.15]} color="#ffb15e" intensity={4.5} distance={7.5} decay={2} />
      </group>

      <mesh ref={flagRef} position={[0.7, 1.55, 0]} visible={false}>
        <planeGeometry args={[0.58, 0.34]} />
        <meshBasicMaterial color="#7dffc8" side={THREE.DoubleSide} />
      </mesh>

      <mesh ref={smokeRef} position={[0, 1.45, 0]} visible={false}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshBasicMaterial color="#fff1dc" transparent opacity={0.3} depthWrite={false} />
      </mesh>

      <mesh ref={ringRef} position={[0, 1.65, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[1.25, 1.45, 36]} />
        <meshBasicMaterial color="#ffb15e" transparent opacity={0.35} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function Icebergs() {
  const items = useMemo(
    () => [
      { x: -13, z: -17.5, s: 3.1, h: 5.4 },
      { x: -6.8, z: -21.5, s: 2.3, h: 3.8 },
      { x: 3.6, z: -19.5, s: 2.8, h: 4.6 },
      { x: 11.5, z: -16.5, s: 3.4, h: 5.9 },
      { x: 17.5, z: -24.5, s: 2.5, h: 4.2 },
      { x: -18, z: -24, s: 2.7, h: 4.8 },
    ],
    [],
  );

  return (
    <group>
      {items.map((item, index) => {
        const tilt = 0.04 * (index % 2 === 0 ? 1 : -1);
        const capH = item.h * 0.38;
        return (
          <group key={index} position={[item.x, 0, item.z]}>
            <mesh position={[0, item.h / 2 - 0.5, 0]} rotation={[0, index * 0.7, tilt]}>
              <coneGeometry args={[item.s, item.h, 6]} />
              <meshStandardMaterial color="#7bb5d6" roughness={0.68} metalness={0.05} />
            </mesh>
            <mesh position={[item.s * 0.36, item.h * 0.31, 0.2]} rotation={[0, index * 1.2, -0.05]}>
              <coneGeometry args={[item.s * 0.54, item.h * 0.62, 5]} />
              <meshStandardMaterial color="#9fd4f0" roughness={0.64} />
            </mesh>
            <mesh position={[0, item.h - 0.5 - capH / 2 + 0.04, 0]} rotation={[0, index * 0.7, tilt]}>
              <coneGeometry args={[item.s * 0.39, capH, 6]} />
              <meshStandardMaterial color="#f2fbff" roughness={0.55} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Lights() {
  return (
    <>
      <ambientLight color="#8fd8ff" intensity={0.55} />
      <hemisphereLight color="#bfeaff" groundColor="#04121f" intensity={0.75} />
      <directionalLight
        position={[9, 16, 8]}
        color="#d6f2ff"
        intensity={1.35}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-far={50}
      />
      <pointLight position={[0, 5, -4]} color="#9fe6ff" intensity={8} distance={26} decay={2} />
    </>
  );
}
