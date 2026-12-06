'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { engine } from '@/game/engine';

export function CameraRig() {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const basePos = useRef(new THREE.Vector3(0, 14.5, 15.5));
  const baseTarget = useRef(new THREE.Vector3(0, 0.55, -1.4));

  useEffect(() => {
    const aspect = Math.max(0.42, size.width / Math.max(1, size.height));
    const isPortrait = aspect < 0.95;
    const isTabletLandscape = aspect >= 0.95 && aspect < 1.4;
    const isWideLandscape = aspect >= 1.85;
    const targetZ = isPortrait ? 0.25 : isWideLandscape ? -0.75 : isTabletLandscape ? -0.65 : -0.55;
    const neededWidth = isPortrait ? 14.0 : isTabletLandscape ? 17.4 : 16.8;
    const neededHeight = isPortrait ? 13.4 : isWideLandscape ? 12.6 : isTabletLandscape ? 13.0 : 12.2;

    const target = new THREE.Vector3(0, 0.55, targetZ);
    const dir = (
      isPortrait ? new THREE.Vector3(0, 1.32, 0.68) : new THREE.Vector3(0, 1.02, 0.9)
    ).normalize();
    const fov = 42;
    const half = THREE.MathUtils.degToRad(fov / 2);
    const distanceWidth = neededWidth / aspect / (2 * Math.tan(half));
    const distanceHeight = neededHeight / (2 * Math.tan(half));
    const distance = Math.max(distanceWidth, distanceHeight) * 1.06;

    baseTarget.current.copy(target);
    basePos.current.copy(target).addScaledVector(dir, distance);
    camera.position.copy(basePos.current);
    camera.lookAt(baseTarget.current);
    if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
      const perspective = camera as THREE.PerspectiveCamera;
      perspective.fov = fov;
      perspective.near = 0.1;
      perspective.far = 180;
      perspective.updateProjectionMatrix();
    }
  }, [camera, size]);

  useFrame(() => {
    if (engine.shakeTime > 0 && engine.shakeIntensity > 0) {
      const mag = engine.shakeIntensity * Math.min(1, engine.shakeTime * 5);
      const ox = Math.sin(engine.time * 68) * mag;
      const oy = Math.cos(engine.time * 54) * mag * 0.7;
      camera.position.set(basePos.current.x + ox, basePos.current.y + oy, basePos.current.z);
    } else {
      camera.position.copy(basePos.current);
    }
    camera.lookAt(baseTarget.current);
  });

  return null;
}
