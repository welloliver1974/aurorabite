import { getPhaseConfig } from './levels';
import type {
  Bird,
  DamageReason,
  EngineEvent,
  Fish,
  Floe,
  FxParticle,
  GameMode,
  InputState,
  Lane,
  PhaseConfig,
  PlayerState,
} from './types';

export const BOARD_HALF = 7.4;
export const SHORE_Z = -5.15;
export const LANE_Z = [-2.95, -1.0, 0.95, 2.9];
export const PLAYER_Y = 0.62;
export const SHELTER_X = -4.2;
export const NEED_BLOCKS = 16;
export const TEMP_START = 5;
export const TEMP_FREEZE = -40;
export const LOOP_WIDTH = 16.2;

const PLAYER_SPEED_SHORE = 3.8;
const PLAYER_SPEED_ICE = 2.35;
const PLAYER_SPEED_AIR = 1.6;
const JUMP_DURATION = 0.42;
export const JUMP_BUFFER_WINDOW = 0.12;
export const COMBO_WINDOW = 2.0;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function wrap(value: number, loop: number) {
  return (((value % loop) + loop) % loop) - loop / 2;
}

export class ArcticEngine {
  phase = 1;
  mode: GameMode = 'expedition';
  config: PhaseConfig = getPhaseConfig(1, 'expedition');
  lanes: Lane[] = [];
  player: PlayerState = {
    x: 0,
    y: PLAYER_Y,
    z: SHORE_Z,
    row: -1,
    dir: 1,
    jumping: false,
    jumpT: 0,
    fromRow: -1,
    toRow: -1,
    fromZ: SHORE_Z,
    toZ: SHORE_Z,
    walk: 0,
    invuln: 1.8,
    dead: false,
    onIce: false,
  };
  bear = { x: 3.4, dir: -1 as 1 | -1, speed: 1.25 };
  birds: Bird[] = [];
  fish: Fish[] = [];
  fx: FxParticle[] = [];
  splash: { x: number; z: number; age: number; life: number } | null = null;

  blocks = 0;
  temp = TEMP_START;
  streak = 0;
  maxStreak = 0;
  time = 0;
  wind = 0;
  cleared = false;
  collectFlash = 0;
  hitstopTimer = 0;
  shakeTime = 0;
  shakeIntensity = 0;
  landTimer = 0;
  comboTimer = 0;
  floeBounce = new Map<string, number>();
  events: EngineEvent[] = [];

  private seed = 1;
  private rand: () => number = Math.random;
  private lastTempInt = TEMP_START;
  private prevUp = false;
  private prevDown = false;
  private jumpBufferDir: -1 | 1 | 0 = 0;
  private jumpBufferTimer = 0;
  private fishTimer = 2.2;
  private birdTimer = 4.5;
  private fxId = 1;
  private birdId = 1;
  private fishId = 1;

  constructor() {
    this.reset(1, 'expedition', 0);
  }

  reset(phase: number, mode: GameMode, seed: number) {
    this.phase = Math.max(1, phase);
    this.mode = mode;
    this.seed = seed;
    this.rand = mulberry32(
      (this.phase * 7919 + seed * 31 + (mode === 'classic' ? 17 : mode === 'blizzard' ? 29 : 3)) >>>
        0,
    );
    this.config = getPhaseConfig(this.phase, mode);
    this.time = 0;
    this.blocks = 0;
    this.temp = TEMP_START;
    this.lastTempInt = TEMP_START;
    this.streak = 0;
    this.maxStreak = 0;
    this.wind = 0;
    this.cleared = false;
    this.collectFlash = 0;
    this.hitstopTimer = 0;
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.landTimer = 0;
    this.comboTimer = 0;
    this.jumpBufferDir = 0;
    this.jumpBufferTimer = 0;
    this.floeBounce.clear();
    this.events = [];
    this.fx = [];
    this.splash = null;
    this.birds = [];
    this.fish = [];
    this.fishTimer = 2.2;
    this.birdTimer = 4.5;
    this.prevUp = false;
    this.prevDown = false;

    this.player = {
      x: 0,
      y: PLAYER_Y,
      z: SHORE_Z,
      row: -1,
      dir: 1,
      jumping: false,
      jumpT: 0,
      fromRow: -1,
      toRow: -1,
      fromZ: SHORE_Z,
      toZ: SHORE_Z,
      walk: 0,
      invuln: 1.8,
      dead: false,
      onIce: false,
    };

    this.bear = { x: 4.6, dir: -1, speed: 1.2 + this.phase * 0.035 };

    this.lanes = LANE_Z.map((z, index) => {
      const count = this.config.floes;
      const dir: 1 | -1 = index % 2 === 0 ? 1 : -1;
      const speed = (this.config.speedBase + index * 0.05) * dir;
      const floes: Floe[] = [];

      for (let i = 0; i < count; i += 1) {
        const baseX = (i * LOOP_WIDTH) / count + (this.rand() - 0.5) * 0.3;
        let hazard: Floe['hazard'] = 'none';
        if (this.rand() < this.config.hazardChance) {
          hazard = this.rand() < 0.55 ? 'crab' : 'clam';
        }
        floes.push({
          id: `${index}-${i}`,
          baseX,
          width: this.config.floeWidth,
          active: true,
          hazard,
          hazardPhase: this.rand() * Math.PI * 2,
          brokenUntil: 0,
          fragile: this.config.fragile && this.rand() < 0.22,
          hp: 1,
        });
      }

      if (floes.every((f) => f.hazard !== 'none')) {
        floes[0].hazard = 'none';
      }

      if (index === 0 && floes[0]) {
        floes[0].baseX = 0;
      }

      return {
        index,
        z,
        speed,
        dir,
        loop: LOOP_WIDTH,
        floes,
        scroll: index === 0 ? 0 : this.rand() * LOOP_WIDTH,
      };
    });

    this.emit({ type: 'temp', value: TEMP_START });
    this.emit({ type: 'blocks', value: 0 });
  }

  respawn() {
    const p = this.player;
    p.dead = false;
    p.row = -1;
    p.x = 0;
    p.z = SHORE_Z;
    p.y = PLAYER_Y;
    p.jumping = false;
    p.jumpT = 0;
    p.invuln = 2.2;
    p.walk = 0;
    p.dir = 1;
    p.onIce = false;
    this.streak = 0;
    this.wind = 0;
    this.hitstopTimer = 0;
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.landTimer = 0;
    this.comboTimer = 0;
    this.jumpBufferDir = 0;
    this.jumpBufferTimer = 0;
  }

  getFloeX(lane: Lane, floe: Floe) {
    return wrap(floe.baseX + lane.scroll, lane.loop);
  }

  getFloeAt(laneIndex: number, x: number): Floe | null {
    const lane = this.lanes[laneIndex];
    if (!lane) return null;
    let best: Floe | null = null;
    let bestDist = Infinity;
    for (const floe of lane.floes) {
      if (floe.brokenUntil > this.time) continue;
      const fx = this.getFloeX(lane, floe);
      const dist = Math.abs(x - fx);
      if (dist <= floe.width / 2 - 0.1 && dist < bestDist) {
        best = floe;
        bestDist = dist;
      }
    }
    return best;
  }

  isClamOpen(floe: Floe) {
    return Math.sin(this.time * 2.1 + floe.hazardPhase) > 0.15;
  }

  combo() {
    return 1 + Math.min(2, Math.floor(this.streak / 5) * 0.5);
  }

  update(dt: number, input: InputState) {
    if (this.player.dead || this.cleared) return;

    const step = Math.min(dt, 0.05);
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - step);
    if (this.landTimer > 0) this.landTimer = Math.max(0, this.landTimer - step);
    this.floeBounce.forEach((value, key) => {
      const next = value - step * 5.5;
      if (next <= 0) this.floeBounce.delete(key);
      else this.floeBounce.set(key, next);
    });

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - step);
      return;
    }

    this.time += step;
    if (this.collectFlash > 0) this.collectFlash = Math.max(0, this.collectFlash - step);
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - step);
      if (this.comboTimer === 0) this.streak = 0;
    }

    this.updateTemperature(step);
    if (this.player.dead) return;

    for (const lane of this.lanes) {
      lane.scroll += lane.speed * step;
      for (const floe of lane.floes) {
        if (floe.brokenUntil > 0 && floe.brokenUntil <= this.time) {
          floe.brokenUntil = 0;
          floe.hp = 1;
        }
      }
    }

    this.updateBear(step);
    if (this.player.dead) return;

    this.updatePlayer(step, input);
    if (this.player.dead || this.cleared) return;

    this.updateFish(step);
    this.updateBirds(step);
    this.updateWind(step);
  }

  private updateTemperature(dt: number) {
    this.temp -= this.config.tempRate * dt;
    if (this.temp <= TEMP_FREEZE) {
      this.temp = TEMP_START;
      this.lastTempInt = TEMP_START;
      this.emit({ type: 'temp', value: TEMP_START });
      this.emit({ type: 'freeze' });
      this.kill('freeze', true);
      return;
    }
    const int = Math.floor(this.temp);
    if (int !== this.lastTempInt) {
      this.lastTempInt = int;
      this.emit({ type: 'temp', value: int });
    }
  }

  private updateBear(dt: number) {
    const b = this.bear;
    b.x += b.dir * b.speed * dt;
    if (b.x < 1.3) {
      b.x = 1.3;
      b.dir = 1;
    }
    if (b.x > 6.6) {
      b.x = 6.6;
      b.dir = -1;
    }
    const p = this.player;
    if (p.row === -1 && !p.jumping && p.invuln <= 0 && Math.abs(p.x - b.x) < 0.95) {
      this.kill('bear');
    }
  }

  private updatePlayer(dt: number, input: InputState) {
    const p = this.player;
    if (p.invuln > 0) p.invuln -= dt;

    const move = (input.left ? -1 : 0) + (input.right ? 1 : 0);

    if (p.jumping) {
      p.jumpT = Math.min(1, p.jumpT + dt / JUMP_DURATION);
      const t = p.jumpT;
      p.z = p.fromZ + (p.toZ - p.fromZ) * t;
      p.y = PLAYER_Y + Math.sin(t * Math.PI) * 1.05;
      p.x += move * PLAYER_SPEED_AIR * dt;
      if (t >= 1) this.land();
    } else if (p.row === -1) {
      p.x += move * PLAYER_SPEED_SHORE * dt;
      p.x = clamp(p.x, -7.0, 7.0);
      p.y = PLAYER_Y;
      p.z = SHORE_Z;
      p.onIce = false;
      if (move !== 0) {
        p.dir = move as 1 | -1;
        p.walk += dt * 9;
      }

      if (this.blocks >= NEED_BLOCKS && Math.abs(p.x - SHELTER_X) < 1.2) {
        this.cleared = true;
        this.emit({ type: 'phaseclear', temp: this.temp, blocks: this.blocks });
        return;
      }
    } else {
      const lane = this.lanes[p.row];
      p.x += (lane.speed + move * PLAYER_SPEED_ICE) * dt;
      p.y = PLAYER_Y;
      p.z = lane.z;
      p.onIce = true;
      if (move !== 0) {
        p.dir = move as 1 | -1;
        p.walk += dt * 9;
      }

      if (Math.abs(p.x) > BOARD_HALF + 0.1) {
        this.kill('edge');
        return;
      }

      const floe = this.getFloeAt(p.row, p.x);
      if (!floe) {
        this.kill('water');
        return;
      }
      if (p.invuln <= 0) {
        if (floe.hazard === 'crab') {
          this.kill('crab');
          return;
        }
        if (floe.hazard === 'clam' && this.isClamOpen(floe)) {
          this.kill('clam');
          return;
        }
      }
    }

    const upEdge = input.up && !this.prevUp;
    const downEdge = input.down && !this.prevDown;
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      if (this.jumpBufferTimer === 0) this.jumpBufferDir = 0;
    }

    if (!p.jumping && !p.dead) {
      if (upEdge) this.startJump(p.row - 1);
      else if (downEdge) this.startJump(p.row + 1);
    } else if (p.jumping && !p.dead) {
      if (upEdge) {
        this.jumpBufferDir = -1;
        this.jumpBufferTimer = JUMP_BUFFER_WINDOW;
      } else if (downEdge) {
        this.jumpBufferDir = 1;
        this.jumpBufferTimer = JUMP_BUFFER_WINDOW;
      }
    }
    this.prevUp = input.up;
    this.prevDown = input.down;

    if (input.flip) {
      input.flip = false;
      if (!p.jumping && p.row >= 0 && this.blocks > 0) {
        const lane = this.lanes[p.row];
        lane.speed *= -1;
        lane.dir = (lane.dir * -1) as 1 | -1;
        this.blocks -= 1;
        this.emit({ type: 'flip' });
        this.emit({ type: 'blocks', value: this.blocks });
      }
    }
  }

  private startJump(targetRow: number) {
    const p = this.player;
    if (p.jumping || p.dead) return;
    if (targetRow < -1 || targetRow > 3) return;
    p.jumping = true;
    p.jumpT = 0;
    p.fromRow = p.row;
    p.toRow = targetRow;
    p.fromZ = p.row === -1 ? SHORE_Z : LANE_Z[p.row];
    p.toZ = targetRow === -1 ? SHORE_Z : LANE_Z[targetRow];
    this.emit({ type: 'jump' });
  }

  private land() {
    const p = this.player;
    p.jumping = false;
    p.row = p.toRow;
    p.z = p.toZ;
    p.y = PLAYER_Y;
    p.onIce = p.row >= 0;
    this.landTimer = 0.08;

    if (p.row === -1) {
      p.x = clamp(p.x, -7.0, 7.0);
      this.emit({ type: 'land', x: p.x, z: p.z });
      if (this.jumpBufferTimer > 0 && this.jumpBufferDir !== 0) {
        const dir = this.jumpBufferDir;
        this.jumpBufferDir = 0;
        this.jumpBufferTimer = 0;
        this.startJump(p.row + dir);
      }
      return;
    }

    const floe = this.getFloeAt(p.row, p.x);
    if (!floe) {
      this.kill('water');
      return;
    }
    this.floeBounce.set(floe.id, 1);

    if (p.invuln <= 0) {
      if (floe.hazard === 'crab') {
        this.kill('crab');
        return;
      }
      if (floe.hazard === 'clam' && this.isClamOpen(floe)) {
        this.kill('clam');
        return;
      }
    }

    if (floe.active) {
      floe.active = false;
      this.collectFlash = 0.32;
      this.comboTimer = COMBO_WINDOW;
      this.hitstopTimer = 0.065;
      const previous = this.blocks;
      this.blocks = Math.min(NEED_BLOCKS, this.blocks + 1);
      this.streak += 1;
      this.maxStreak = Math.max(this.maxStreak, this.streak);
      const modeMult = this.mode === 'blizzard' ? 1.5 : 1;
      const comboMult = this.combo();
      const points = Math.round(10 * this.phase * comboMult * modeMult);
      this.emit({
        type: 'collect',
        points,
        blocks: this.blocks,
        streak: this.streak,
        combo: comboMult,
      });
      this.emit({
        type: 'popup',
        text: comboMult > 1 ? `+${points} ×${comboMult}` : `+${points}`,
        tone: 'ice',
        x: p.x,
        z: p.z,
      });
      if (this.blocks !== previous) {
        this.emit({ type: 'blocks', value: this.blocks });
      }
      this.spawnBurst(p.x, 0.95, p.z, 'ice', 7);
      this.spawnBurst(p.x, 0.35, p.z, 'snow', 4);

      const lane = this.lanes[p.row];
      if (lane.floes.every((f) => !f.active)) {
        lane.floes.forEach((f) => {
          f.active = true;
        });
        this.emit({ type: 'laneReset', lane: p.row });
      }
    } else {
      this.spawnBurst(p.x, 0.5, p.z, 'snow', 3);
    }

    if (floe.fragile && floe.hp > 0) {
      floe.hp -= 1;
      if (floe.hp <= 0) {
        floe.brokenUntil = this.time + 3.2;
        floe.active = false;
      }
    }

    this.emit({ type: 'land', x: p.x, z: p.z });
    if (this.jumpBufferTimer > 0 && this.jumpBufferDir !== 0 && !p.dead && !this.cleared) {
      const dir = this.jumpBufferDir;
      this.jumpBufferDir = 0;
      this.jumpBufferTimer = 0;
      this.startJump(p.row + dir);
    }
  }

  private updateWind(dt: number) {
    const p = this.player;
    if (this.config.wind <= 0) {
      this.wind = 0;
      return;
    }
    this.wind = Math.sin(this.time * 0.65) * this.config.wind;
    if (!p.jumping) p.x += this.wind * dt;
  }

  private updateFish(dt: number) {
    const p = this.player;
    this.fishTimer -= dt;
    if (this.fishTimer <= 0) {
      this.fishTimer = 2.4 + this.rand() * 2.8;
      const fromLeft = this.rand() > 0.5;
      const minZ = LANE_Z[0];
      const maxZ = LANE_Z[LANE_Z.length - 1];
      this.fish.push({
        id: this.fishId++,
        x: fromLeft ? -8.5 : 8.5,
        z: minZ + this.rand() * (maxZ - minZ),
        vx: (fromLeft ? 1 : -1) * (0.9 + this.rand() * 0.7),
        phase: this.rand() * Math.PI * 2,
        life: 5,
        alive: true,
      });
    }

    for (const fish of this.fish) {
      fish.life -= dt;
      fish.x += fish.vx * dt;
      if (fish.life <= 0 || Math.abs(fish.x) > 9.5) {
        fish.alive = false;
        continue;
      }
      const fy = 0.35 + Math.abs(Math.sin((5 - fish.life) * 3.1 + fish.phase)) * 0.95;
      if (
        !p.dead &&
        Math.abs(p.x - fish.x) < 0.85 &&
        Math.abs(p.z - fish.z) < 0.95 &&
        Math.abs(p.y + 0.55 - fy) < 1.05
      ) {
        fish.alive = false;
        this.hitstopTimer = 0.06;
        this.temp = Math.min(TEMP_START, this.temp + 6);
        const tempInt = Math.floor(this.temp);
        if (tempInt !== this.lastTempInt) {
          this.lastTempInt = tempInt;
          this.emit({ type: 'temp', value: tempInt });
        }
        this.emit({ type: 'fish' });
        this.emit({
          type: 'popup',
          text: this.mode === 'blizzard' ? '+300 +6°C' : '+200 +6°C',
          tone: 'gold',
          x: fish.x,
          z: fish.z,
        });
        this.spawnBurst(fish.x, fy, fish.z, 'gold', 8);
      }
    }
    this.fish = this.fish.filter((f) => f.alive);
  }

  private updateBirds(dt: number) {
    const p = this.player;
    this.birdTimer -= dt;
    if (this.config.birds && this.birdTimer <= 0) {
      this.birdTimer = 4.6 + this.rand() * 3.4;
      const fromLeft = this.rand() > 0.5;
      this.birds.push({
        id: this.birdId++,
        x: fromLeft ? -9.5 : 9.5,
        z: LANE_Z[Math.floor(this.rand() * LANE_Z.length)] + (this.rand() - 0.5) * 0.7,
        y: 1.45,
        speed: (fromLeft ? 1 : -1) * (2.2 + this.phase * 0.08),
        phase: this.rand() * Math.PI * 2,
        alive: true,
      });
    }

    for (const bird of this.birds) {
      bird.x += bird.speed * dt;
      if (bird.x < -10.5 || bird.x > 10.5) {
        bird.alive = false;
        continue;
      }
      if (
        !p.dead &&
        p.invuln <= 0 &&
        Math.abs(p.x - bird.x) < 0.7 &&
        Math.abs(p.z - bird.z) < 0.8 &&
        Math.abs(p.y + 0.85 - bird.y) < 1.1
      ) {
        this.kill('goose');
      }
    }
    this.birds = this.birds.filter((b) => b.alive);
  }

  private kill(reason: DamageReason, force = false) {
    const p = this.player;
    if (p.dead) return;
    if (!force && p.invuln > 0) return;
    p.dead = true;
    p.jumping = false;
    this.streak = 0;
    this.comboTimer = 0;
    this.jumpBufferDir = 0;
    this.jumpBufferTimer = 0;
    this.hitstopTimer = 0.085;
    this.shakeTime = reason === 'bear' || reason === 'freeze' ? 0.3 : 0.22;
    this.shakeIntensity = reason === 'bear' || reason === 'freeze' ? 0.28 : 0.16;
    if (reason === 'water' || reason === 'edge') {
      this.splash = { x: p.x, z: p.z, age: 0, life: 0.8 };
    }
    this.emit({ type: 'popup', text: '-1 ♥', tone: 'danger', x: p.x, z: p.z });
    this.emit({ type: 'life', reason });
  }

  updateFx(dt: number) {
    const step = Math.min(dt, 0.05);
    for (const particle of this.fx) {
      particle.age += step;
      particle.x += particle.vx * step;
      particle.y += particle.vy * step;
      particle.z += particle.vz * step;
      particle.vy -= 3.4 * step;
    }
    this.fx = this.fx.filter((p) => p.age < p.life);
    if (this.splash) {
      this.splash.age += step;
      if (this.splash.age >= this.splash.life) this.splash = null;
    }
  }

  private spawnBurst(x: number, y: number, z: number, kind: FxParticle['kind'], count: number) {
    for (let i = 0; i < count; i += 1) {
      const angle = this.rand() * Math.PI * 2;
      const speed = 0.8 + this.rand() * 1.8;
      this.fx.push({
        id: this.fxId++,
        kind,
        x,
        y,
        z,
        vx: Math.cos(angle) * speed,
        vy: 1.2 + this.rand() * 2.4,
        vz: Math.sin(angle) * speed,
        age: 0,
        life: 0.45 + this.rand() * 0.35,
        size: 0.05 + this.rand() * 0.07,
      });
    }
  }

  private emit(event: EngineEvent) {
    this.events.push(event);
  }

  drainEvents() {
    const events = this.events;
    this.events = [];
    return events;
  }
}

export const engine = new ArcticEngine();

if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {
  (window as unknown as { __arctic?: ArcticEngine }).__arctic = engine;
}
