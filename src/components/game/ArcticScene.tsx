'use client';

import { CameraRig } from './CameraRig';
import { Creatures } from './Creatures';
import { Effects } from './Effects';
import { Lanes } from './Lanes';
import { Player } from './Player';
import { Simulation } from './Simulation';
import { World } from './World';

export function ArcticScene() {
  return (
    <>
      <CameraRig />
      <Simulation />
      <World />
      <Lanes />
      <Creatures />
      <Player />
      <Effects />
    </>
  );
}
