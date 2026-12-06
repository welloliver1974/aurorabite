import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  ArcticEngine,
  LANE_Z,
  NEED_BLOCKS,
  SHELTER_X,
  SHORE_Z,
  TEMP_FREEZE,
  TEMP_START,
} = require('../.tmp-test/engine.js');

const idleInput = () => ({ left: false, right: false, up: false, down: false, flip: false });

function stepFrames(engine, seconds, inputFactory = idleInput, dt = 0.04) {
  const count = Math.ceil(seconds / dt);
  for (let i = 0; i < count; i += 1) {
    engine.update(dt, inputFactory(i));
  }
}

test('orientation: shore is at top (-Z) and lanes descend (+Z)', () => {
  assert.equal(SHORE_Z < 0, true);
  assert.deepEqual(LANE_Z, [-2.95, -1.0, 0.95, 2.9]);
  const engine = new ArcticEngine();
  engine.reset(1, 'expedition', 1);
  assert.equal(engine.player.row, -1);
  assert.equal(engine.player.z, SHORE_Z);
});

test('jumping down enters lane 0, collects block, and jumping up returns to shore', () => {
  const engine = new ArcticEngine();
  engine.reset(1, 'expedition', 1);
  const floeX = engine.getFloeX(engine.lanes[0], engine.lanes[0].floes[0]);
  engine.player.x = floeX;

  engine.update(0.04, { ...idleInput(), down: true });
  assert.equal(engine.player.jumping, true);
  assert.equal(engine.player.toRow, 0);

  stepFrames(engine, 0.5);
  assert.equal(engine.player.jumping, false);
  assert.equal(engine.player.row, 0);
  assert.equal(engine.blocks, 1);

  const events = engine.drainEvents();
  assert.equal(events.some((e) => e.type === 'collect' && e.blocks === 1), true);

  engine.update(0.04, { ...idleInput(), up: true });
  assert.equal(engine.player.jumping, true);
  assert.equal(engine.player.toRow, -1);

  stepFrames(engine, 0.5);
  assert.equal(engine.player.row, -1);
  assert.equal(engine.player.z, SHORE_Z);
});

test('input buffer queues jump pressed during landing window', () => {
  const engine = new ArcticEngine();
  engine.reset(1, 'expedition', 1);
  engine.player.x = engine.getFloeX(engine.lanes[0], engine.lanes[0].floes[0]);

  // Start jump to lane 0
  engine.update(0.04, { ...idleInput(), down: true });
  stepFrames(engine, 0.34);
  assert.equal(engine.player.jumping, true);

  // Press down inside the 120ms buffer window before landing
  engine.update(0.04, { ...idleInput(), down: true });
  // Ensure lane 1 has a safe floe underneath
  engine.lanes[1].floes[0].baseX = engine.player.x - engine.lanes[1].scroll + engine.lanes[1].loop / 2;
  stepFrames(engine, 0.06);
  // Buffered jump should immediately trigger toward row 1
  assert.equal(engine.player.jumping, true);
  assert.equal(engine.player.toRow, 1);
});

test('temperature drops to freeze threshold and resets temp to +5°C on freeze', () => {
  const engine = new ArcticEngine();
  engine.reset(1, 'expedition', 1);
  engine.temp = TEMP_FREEZE + 0.02;
  engine.update(0.05, idleInput());
  assert.equal(engine.player.dead, true);
  assert.equal(engine.temp, TEMP_START);
  const events = engine.drainEvents();
  assert.equal(events.some((e) => e.type === 'freeze'), true);
  assert.equal(events.some((e) => e.type === 'life' && e.reason === 'freeze'), true);
});

test('golden fish restores temperature (+6°C up to TEMP_START)', () => {
  const engine = new ArcticEngine();
  engine.reset(1, 'expedition', 1);
  engine.temp = -12;
  engine.fish = [
    {
      id: 99,
      x: engine.player.x,
      z: engine.player.z,
      vx: 0,
      phase: 0,
      life: 4,
      alive: true,
    },
  ];
  // Match fish Y arc (~0.35..1.3)
  engine.update(0.02, idleInput());
  assert.equal(engine.temp > -12, true);
  assert.equal(engine.temp <= TEMP_START, true);
  const events = engine.drainEvents();
  assert.equal(events.some((e) => e.type === 'fish'), true);
});

test('blizzard mode applies 1.5x multiplier to collected blocks', () => {
  const exp = new ArcticEngine();
  exp.reset(1, 'expedition', 1);
  exp.player.x = exp.getFloeX(exp.lanes[0], exp.lanes[0].floes[0]);
  exp.update(0.04, { ...idleInput(), down: true });
  stepFrames(exp, 0.5);
  const expCollect = exp.drainEvents().find((e) => e.type === 'collect');

  const bliz = new ArcticEngine();
  bliz.reset(1, 'blizzard', 1);
  bliz.player.x = bliz.getFloeX(bliz.lanes[0], bliz.lanes[0].floes[0]);
  bliz.update(0.04, { ...idleInput(), down: true });
  stepFrames(bliz, 0.5);
  const blizCollect = bliz.drainEvents().find((e) => e.type === 'collect');

  assert.equal(expCollect.points, 10);
  assert.equal(blizCollect.points, 15);
});

test('fragile floe breaks on 1 landing and restores hp=1 after regeneration', () => {
  const engine = new ArcticEngine();
  engine.reset(9, 'expedition', 2); // Phase 9 has fragile floes
  const floe = engine.lanes[0].floes[0];
  floe.fragile = true;
  floe.hazard = 'none';
  floe.hp = 1;
  engine.player.x = engine.getFloeX(engine.lanes[0], floe);

  engine.update(0.04, { ...idleInput(), down: true });
  stepFrames(engine, 0.5);
  assert.equal(floe.hp, 0);
  assert.equal(floe.brokenUntil > engine.time, true);

  // Advance past brokenUntil (3.2s)
  engine.player.row = -1;
  engine.player.z = SHORE_Z;
  stepFrames(engine, 3.4);
  assert.equal(floe.brokenUntil, 0);
  assert.equal(floe.hp, 1);
});

test('reaching shelter with 16 blocks clears the phase', () => {
  const engine = new ArcticEngine();
  engine.reset(1, 'expedition', 1);
  engine.blocks = NEED_BLOCKS;
  engine.player.x = SHELTER_X;
  engine.player.row = -1;
  engine.update(0.04, idleInput());
  assert.equal(engine.cleared, true);
  const events = engine.drainEvents();
  assert.equal(events.some((e) => e.type === 'phaseclear' && e.blocks === NEED_BLOCKS), true);
});
