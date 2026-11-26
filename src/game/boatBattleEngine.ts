/**
 * Boat Battle — 2D Naval Combat Engine (50 Levels, Garage Fleet, Dual-Boat at Lv 10+)
 * Pure HTML5 Canvas rendering, delta-time physics, enemy AI, escort wingman AI,
 * collision detection, power-up drops, and procedural Web Audio sound synthesis.
 */

export type GameStatus = 'TITLE' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export type EnemyKind = 'cutter' | 'gunboat' | 'frigate';

export type PowerUpKind = 'repair' | 'rapid' | 'speed';

export type BoatId =
  | 'corvette'
  | 'interceptor'
  | 'cruiser'
  | 'destroyer'
  | 'dreadnought'
  | 'admiral';

export interface BoatSpec {
  id: BoatId;
  name: string;
  role: string;
  unlockLevel: number;
  maxHealth: number;
  maxSpeed: number;
  thrust: number;
  turnSpeed: number;
  damage: number;
  barrels: 1 | 2 | 3;
  fireCooldown: number;
  projSpeed: number;
  radius: number;
  hullColor: string;
  trimColor: string;
  deckColor: string;
  accentColor: string;
}

export const BOAT_CATALOG: BoatSpec[] = [
  {
    id: 'corvette',
    name: 'Patrol Corvette',
    role: 'Balanced Warboat',
    unlockLevel: 1,
    maxHealth: 100,
    maxSpeed: 235,
    thrust: 460,
    turnSpeed: 2.95,
    damage: 25,
    barrels: 1,
    fireCooldown: 0.3,
    projSpeed: 550,
    radius: 21,
    hullColor: '#1e3a5f',
    trimColor: '#93c5fd',
    deckColor: '#e2e8f0',
    accentColor: '#f59e0b',
  },
  {
    id: 'interceptor',
    name: 'Swift Interceptor',
    role: 'High-Speed Flanker',
    unlockLevel: 3,
    maxHealth: 90,
    maxSpeed: 300,
    thrust: 590,
    turnSpeed: 3.45,
    damage: 22,
    barrels: 1,
    fireCooldown: 0.23,
    projSpeed: 600,
    radius: 19,
    hullColor: '#115e59',
    trimColor: '#5eead4',
    deckColor: '#ccfbf1',
    accentColor: '#fbbf24',
  },
  {
    id: 'cruiser',
    name: 'Ironclad Cruiser',
    role: 'Armored Heavy Gunner',
    unlockLevel: 6,
    maxHealth: 145,
    maxSpeed: 205,
    thrust: 410,
    turnSpeed: 2.55,
    damage: 38,
    barrels: 1,
    fireCooldown: 0.34,
    projSpeed: 540,
    radius: 23,
    hullColor: '#334155',
    trimColor: '#cbd5e1',
    deckColor: '#f1f5f9',
    accentColor: '#f59e0b',
  },
  {
    id: 'destroyer',
    name: 'Twin Destroyer',
    role: 'Dual-Cannon Striker',
    unlockLevel: 10,
    maxHealth: 135,
    maxSpeed: 248,
    thrust: 495,
    turnSpeed: 3.0,
    damage: 21,
    barrels: 2,
    fireCooldown: 0.29,
    projSpeed: 585,
    radius: 22,
    hullColor: '#1d4ed8',
    trimColor: '#93c5fd',
    deckColor: '#dbeafe',
    accentColor: '#fde047',
  },
  {
    id: 'dreadnought',
    name: 'Aegis Dreadnought',
    role: 'Heavy Twin Battleship',
    unlockLevel: 20,
    maxHealth: 185,
    maxSpeed: 218,
    thrust: 445,
    turnSpeed: 2.65,
    damage: 27,
    barrels: 2,
    fireCooldown: 0.27,
    projSpeed: 595,
    radius: 24,
    hullColor: '#065f46',
    trimColor: '#6ee7b7',
    deckColor: '#d1fae5',
    accentColor: '#fbbf24',
  },
  {
    id: 'admiral',
    name: 'Tempest Admiral',
    role: 'Triple-Salvo Flagship',
    unlockLevel: 35,
    maxHealth: 220,
    maxSpeed: 265,
    thrust: 540,
    turnSpeed: 3.15,
    damage: 25,
    barrels: 3,
    fireCooldown: 0.26,
    projSpeed: 625,
    radius: 25,
    hullColor: '#0f172a',
    trimColor: '#38bdf8',
    deckColor: '#e0f2fe',
    accentColor: '#f59e0b',
  },
];

export const MAX_LEVEL = 50;

export function getBoatSpec(id: BoatId): BoatSpec {
  return BOAT_CATALOG.find((b) => b.id === id) ?? BOAT_CATALOG[0];
}

export interface LevelConfig {
  level: number;
  totalEnemies: number;
  maxConcurrent: number;
  hpScale: number;
  fireRateScale: number;
  dualBoatsAllowed: boolean;
  roster: EnemyKind[];
}

export function getLevelConfig(level: number): LevelConfig {
  const lv = clamp(Math.floor(level), 1, MAX_LEVEL);
  const totalEnemies = 3 + Math.floor((lv - 1) * 0.42); // Lv1: 3 -> Lv10: 6 -> Lv50: 23
  const maxConcurrent = Math.min(totalEnemies, 4 + Math.floor(lv / 7));
  const hpScale = 1 + (lv - 1) * 0.024;
  const fireRateScale = 1 + Math.min(0.45, (lv - 1) * 0.009);

  const roster: EnemyKind[] = [];
  for (let i = 0; i < totalEnemies; i++) {
    if (lv >= 18 && i % 5 === 4) {
      roster.push('frigate');
    } else if (lv >= 5 && i === totalEnemies - 1 && lv % 2 === 1) {
      roster.push('frigate');
    } else if (lv >= 10 && i % 4 === 3) {
      roster.push('frigate');
    } else if (i % 2 === 1 || lv >= 12) {
      roster.push(i % 3 === 0 && lv < 28 ? 'cutter' : 'gunboat');
    } else {
      roster.push('cutter');
    }
  }

  return {
    level: lv,
    totalEnemies,
    maxConcurrent,
    hpScale,
    fireRateScale,
    dualBoatsAllowed: lv >= 10,
    roster,
  };
}

export interface PlayerBoatHudInfo {
  id: BoatId;
  name: string;
  health: number;
  maxHealth: number;
  alive: boolean;
  isActive: boolean;
}

export interface HudSnapshot {
  status: GameStatus;
  level: number;
  highestUnlockedLevel: number;
  health: number;
  maxHealth: number;
  boats: PlayerBoatHudInfo[];
  dualBoatMode: boolean;
  enemiesRemaining: number;
  totalEnemies: number;
  score: number;
  totalScore: number;
  shotsFired: number;
  shotsHit: number;
  boatsSunk: number;
  timeElapsed: number;
  muted: boolean;
  rapidFireRemaining: number;
  speedBoostRemaining: number;
  primaryBoatId: BoatId;
  wingmanBoatId: BoatId;
}

interface PlayerBoat {
  spec: BoatSpec;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  turretAngle: number;
  radius: number;
  health: number;
  maxHealth: number;
  fireCooldown: number;
  recoil: number;
  hitFlash: number;
  ramCooldown: number;
  wakeTimer: number;
  rapidFireTimer: number;
  speedBoostTimer: number;
}

interface PowerUp {
  id: number;
  kind: PowerUpKind;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  bobPhase: number;
}

interface EnemyBoat {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  health: number;
  maxHealth: number;
  maxSpeed: number;
  turnSpeed: number;
  preferredRange: number;
  strafeDir: number;
  fireCooldown: number;
  fireInterval: number;
  telegraphTimer: number;
  damage: number;
  scoreValue: number;
  recoil: number;
  hitFlash: number;
  wakeTimer: number;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  fromPlayer: boolean;
  life: number;
  maxLife: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  grow: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'circle' | 'ring' | 'wake';
  angle?: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface WaveBand {
  x: number;
  y: number;
  length: number;
  amp: number;
  phase: number;
  speed: number;
  alpha: number;
}

interface SavedProgress {
  highestUnlockedLevel: number;
  selectedLevel: number;
  primaryBoatId: BoatId;
  wingmanBoatId: BoatId;
  totalScore: number;
}

const STORAGE_KEY = 'boat_battle_progress_v1';

class SoundSynth {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public playCannon(isPlayer: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isPlayer ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isPlayer ? 155 : 120, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.16);

    gain.gain.setValueAtTime(isPlayer ? 0.2 : 0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);

    this.playNoise(0.12, isPlayer ? 950 : 650, isPlayer ? 0.13 : 0.07);
  }

  public playHit(heavy: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(heavy ? 180 : 240, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);

    gain.gain.setValueAtTime(heavy ? 0.19 : 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playSplash(): void {
    this.playNoise(0.14, 1400, 0.045);
  }

  public playExplosion(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 0.42);

    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);

    this.playNoise(0.38, 520, 0.2);
  }

  public playVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((freq, i) => {
      const now = ctx.currentTime + i * 0.1;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    });
  }

  public playDefeat(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [293.66, 261.63, 220, 174.61];
    notes.forEach((freq, i) => {
      const now = ctx.currentTime + i * 0.13;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.35);
    });
  }

  public playPowerUp(kind: PowerUpKind): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const freqs =
      kind === 'repair'
        ? [440, 554.37, 659.25]
        : kind === 'rapid'
          ? [523.25, 659.25, 783.99]
          : [493.88, 659.25, 880];
    freqs.forEach((freq, i) => {
      const now = ctx.currentTime + i * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.23);
    });
  }

  private playNoise(duration: number, cutoff: number, volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export class BoatBattleEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudChange: (snapshot: HudSnapshot) => void;

  private width = 1280;
  private height = 720;
  private dpr = 1;

  private status: GameStatus = 'TITLE';
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private oceanTime = 0;
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private outcomeDelayTimer = 0;
  private pendingOutcome: 'VICTORY' | 'GAME_OVER' | null = null;

  private keysHeld = new Set<string>();
  private fireBufferedTimer = 0;
  private pointerX = 0;
  private pointerY = 0;
  private mouseAimActive = false;
  private mouseFireHeld = false;
  private mouseFireBufferedTimer = 0;

  private currentLevel = 1;
  private highestUnlockedLevel = 1;
  private primaryBoatId: BoatId = 'corvette';
  private wingmanBoatId: BoatId = 'interceptor';
  private totalScore = 0;

  private playerBoats: PlayerBoat[] = [];
  private activeBoatIndex = 0;
  private enemies: EnemyBoat[] = [];
  private pendingEnemyQueue: EnemyKind[] = [];
  private currentLevelConfig: LevelConfig = getLevelConfig(1);
  private reinforcementTimer = 0;
  private projectiles: Projectile[] = [];
  private powerUps: PowerUp[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private waveBands: WaveBand[] = [];

  private score = 0;
  private shotsFired = 0;
  private shotsHit = 0;
  private boatsSunk = 0;
  private timeElapsed = 0;
  private nextEnemyId = 1;
  private nextPowerUpId = 1;
  private powerUpSpawnTimer = 8;
  private hudSyncTimer = 0;

  private sound = new SoundSynth();

  constructor(canvas: HTMLCanvasElement, onHudChange: (snapshot: HudSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('2D Canvas context is unavailable.');
    }
    this.ctx = context;
    this.onHudChange = onHudChange;
    this.loadProgress();
    this.resize();
    this.initWaveBands();
    this.setupTitleDemo();
    this.emitHud();
  }

  private loadProgress(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SavedProgress>;
      if (typeof parsed.highestUnlockedLevel === 'number') {
        this.highestUnlockedLevel = clamp(Math.floor(parsed.highestUnlockedLevel), 1, MAX_LEVEL);
      }
      if (typeof parsed.selectedLevel === 'number') {
        this.currentLevel = clamp(Math.floor(parsed.selectedLevel), 1, this.highestUnlockedLevel);
      }
      if (parsed.primaryBoatId && BOAT_CATALOG.some((b) => b.id === parsed.primaryBoatId)) {
        const spec = getBoatSpec(parsed.primaryBoatId);
        if (spec.unlockLevel <= this.highestUnlockedLevel) {
          this.primaryBoatId = parsed.primaryBoatId;
        }
      }
      if (parsed.wingmanBoatId && BOAT_CATALOG.some((b) => b.id === parsed.wingmanBoatId)) {
        const spec = getBoatSpec(parsed.wingmanBoatId);
        if (spec.unlockLevel <= this.highestUnlockedLevel) {
          this.wingmanBoatId = parsed.wingmanBoatId;
        }
      }
      if (typeof parsed.totalScore === 'number' && parsed.totalScore >= 0) {
        this.totalScore = Math.floor(parsed.totalScore);
      }
    } catch {
      // Ignore invalid localStorage
    }
  }

  private saveProgress(): void {
    try {
      const payload: SavedProgress = {
        highestUnlockedLevel: this.highestUnlockedLevel,
        selectedLevel: this.currentLevel,
        primaryBoatId: this.primaryBoatId,
        wingmanBoatId: this.wingmanBoatId,
        totalScore: this.totalScore,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }

  private createPlayerBoat(spec: BoatSpec, x: number, y: number, angle = -Math.PI / 2): PlayerBoat {
    return {
      spec,
      x,
      y,
      vx: 0,
      vy: 0,
      angle,
      turretAngle: angle,
      radius: spec.radius,
      health: spec.maxHealth,
      maxHealth: spec.maxHealth,
      fireCooldown: 0,
      recoil: 0,
      hitFlash: 0,
      ramCooldown: 0,
      wakeTimer: 0,
      rapidFireTimer: 0,
      speedBoostTimer: 0,
    };
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public resize(): void {
    const parent = this.canvas.parentElement;
    const rect = parent
      ? parent.getBoundingClientRect()
      : { width: window.innerWidth, height: window.innerHeight };
    const prevW = this.width;
    const prevH = this.height;
    this.width = Math.max(320, Math.floor(rect.width));
    this.height = Math.max(320, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    if (prevW > 0 && prevH > 0) {
      for (const pb of this.playerBoats) {
        pb.x = clamp(pb.x, 36, this.width - 36);
        pb.y = clamp(pb.y, 36, this.height - 36);
      }
      for (const e of this.enemies) {
        e.x = clamp(e.x, 36, this.width - 36);
        e.y = clamp(e.y, 36, this.height - 36);
      }
      for (const pu of this.powerUps) {
        pu.x = clamp(pu.x, 44, this.width - 44);
        pu.y = clamp(pu.y, 68, this.height - 48);
      }
    }
    if (this.waveBands.length > 0) {
      this.initWaveBands();
    }
  }

  private initWaveBands(): void {
    this.waveBands = [];
    const count = Math.max(26, Math.floor((this.width * this.height) / 28000));
    for (let i = 0; i < count; i++) {
      this.waveBands.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        length: 48 + Math.random() * 76,
        amp: 3 + Math.random() * 4,
        phase: Math.random() * Math.PI * 2,
        speed: 14 + Math.random() * 18,
        alpha: 0.08 + Math.random() * 0.12,
      });
    }
  }

  private setupTitleDemo(): void {
    this.status = 'TITLE';
    const primarySpec = getBoatSpec(this.primaryBoatId);
    const demoBoat = this.createPlayerBoat(primarySpec, this.width * 0.25, this.height * 0.68, -0.32);
    this.playerBoats = [demoBoat];
    if (this.currentLevel >= 10) {
      const wingSpec = getBoatSpec(this.wingmanBoatId);
      this.playerBoats.push(
        this.createPlayerBoat(wingSpec, this.width * 0.21, this.height * 0.77, -0.32)
      );
    }
    this.activeBoatIndex = 0;
    this.enemies = [
      this.makeEnemy('cutter', this.width * 0.78, this.height * 0.26, Math.PI * 0.85, 1, 1),
      this.makeEnemy('gunboat', this.width * 0.84, this.height * 0.72, -Math.PI * 0.75, 1, 1),
    ];
    this.pendingEnemyQueue = [];
    this.projectiles = [];
    this.powerUps = [];
    this.particles = [];
    this.floatingTexts = [];
    this.emitHud();
  }

  public selectLevel(level: number): void {
    this.currentLevel = clamp(Math.floor(level), 1, this.highestUnlockedLevel);
    this.saveProgress();
    if (this.status === 'TITLE') {
      this.setupTitleDemo();
    } else {
      this.emitHud();
    }
  }

  public selectPrimaryBoat(id: BoatId): void {
    const spec = getBoatSpec(id);
    if (spec.unlockLevel <= this.highestUnlockedLevel) {
      this.primaryBoatId = id;
      this.saveProgress();
      if (this.status === 'TITLE') {
        this.setupTitleDemo();
      } else {
        this.emitHud();
      }
    }
  }

  public selectWingmanBoat(id: BoatId): void {
    const spec = getBoatSpec(id);
    if (spec.unlockLevel <= this.highestUnlockedLevel) {
      this.wingmanBoatId = id;
      this.saveProgress();
      if (this.status === 'TITLE') {
        this.setupTitleDemo();
      } else {
        this.emitHud();
      }
    }
  }

  public startNewGame(levelOverride?: number): void {
    this.sound.unlock();
    if (typeof levelOverride === 'number') {
      this.currentLevel = clamp(Math.floor(levelOverride), 1, this.highestUnlockedLevel);
      this.saveProgress();
    }

    this.status = 'PLAYING';
    this.pendingOutcome = null;
    this.outcomeDelayTimer = 0;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.fireBufferedTimer = 0;
    this.mouseFireHeld = false;
    this.mouseFireBufferedTimer = 0;

    this.currentLevelConfig = getLevelConfig(this.currentLevel);

    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const primarySpec = getBoatSpec(this.primaryBoatId);

    if (this.currentLevelConfig.dualBoatsAllowed) {
      // Ensure wingman boat is unlocked; fall back safely if needed
      let wingSpec = getBoatSpec(this.wingmanBoatId);
      if (wingSpec.unlockLevel > this.highestUnlockedLevel) {
        wingSpec = getBoatSpec('interceptor');
      }
      this.playerBoats = [
        this.createPlayerBoat(primarySpec, cx - 38, cy, -Math.PI / 2),
        this.createPlayerBoat(wingSpec, cx + 44, cy + 16, -Math.PI / 2),
      ];
    } else {
      this.playerBoats = [this.createPlayerBoat(primarySpec, cx, cy, -Math.PI / 2)];
    }

    this.activeBoatIndex = 0;
    this.projectiles = [];
    this.powerUps = [];
    this.particles = [];
    this.floatingTexts = [];
    this.score = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.boatsSunk = 0;
    this.timeElapsed = 0;
    this.powerUpSpawnTimer = 7.0;
    this.reinforcementTimer = 1.6;

    this.spawnInitialLevelFleet();
    this.emitHud();
  }

  public startNextLevel(): void {
    const nextLv = Math.min(MAX_LEVEL, this.currentLevel + 1);
    this.startNewGame(nextLv);
  }

  public returnToTitle(): void {
    this.clearInputs();
    this.setupTitleDemo();
  }

  public swapActiveBoat(): void {
    if (this.status !== 'PLAYING' || this.playerBoats.length < 2) return;
    const otherIndex = this.activeBoatIndex === 0 ? 1 : 0;
    if (this.playerBoats[otherIndex] && this.playerBoats[otherIndex].health > 0) {
      this.activeBoatIndex = otherIndex;
      const active = this.playerBoats[this.activeBoatIndex];
      this.floatingTexts.push({
        x: active.x,
        y: active.y - active.radius - 10,
        vy: -28,
        text: 'COMMAND',
        color: '#93c5fd',
        life: 0,
        maxLife: 0.7,
      });
      this.emitHud();
    }
  }

  public togglePause(): void {
    if (this.status === 'PLAYING' && !this.pendingOutcome) {
      this.status = 'PAUSED';
      this.clearInputs();
      this.emitHud();
    } else if (this.status === 'PAUSED') {
      this.status = 'PLAYING';
      this.lastTimestamp = performance.now();
      this.emitHud();
    }
  }

  public toggleMute(): void {
    this.sound.muted = !this.sound.muted;
    if (!this.sound.muted) {
      this.sound.unlock();
    }
    this.emitHud();
  }

  public setPointerPosition(x: number, y: number): void {
    this.pointerX = x;
    this.pointerY = y;
    this.mouseAimActive = true;
  }

  public setMouseFire(pressed: boolean): void {
    if (pressed) {
      this.sound.unlock();
      this.mouseFireHeld = true;
      this.mouseFireBufferedTimer = 0.14;
    } else {
      this.mouseFireHeld = false;
    }
  }

  public handleKeyDown(code: string): void {
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD'
    ) {
      this.keysHeld.add(code);
    }
    if (code === 'Space') {
      this.fireBufferedTimer = 0.14;
      this.sound.unlock();
    }
    if ((code === 'KeyQ' || code === 'Tab') && this.status === 'PLAYING') {
      this.swapActiveBoat();
    }
  }

  public handleKeyUp(code: string): void {
    this.keysHeld.delete(code);
  }

  public clearInputs(): void {
    this.keysHeld.clear();
    this.mouseFireHeld = false;
  }

  private getActivePlayer(): PlayerBoat {
    if (this.playerBoats[this.activeBoatIndex] && this.playerBoats[this.activeBoatIndex].health > 0) {
      return this.playerBoats[this.activeBoatIndex];
    }
    const alive = this.playerBoats.find((b) => b.health > 0);
    return alive ?? this.playerBoats[0];
  }

  private makeEnemy(
    kind: EnemyKind,
    x: number,
    y: number,
    angle: number,
    hpScale: number,
    fireRateScale: number
  ): EnemyBoat {
    const specs: Record<
      EnemyKind,
      {
        radius: number;
        hp: number;
        speed: number;
        turn: number;
        range: number;
        interval: number;
        damage: number;
        score: number;
      }
    > = {
      cutter: {
        radius: 17,
        hp: 42,
        speed: 170,
        turn: 2.5,
        range: 195,
        interval: 2.4,
        damage: 9,
        score: 100,
      },
      gunboat: {
        radius: 21,
        hp: 68,
        speed: 132,
        turn: 1.9,
        range: 255,
        interval: 2.15,
        damage: 13,
        score: 150,
      },
      frigate: {
        radius: 26,
        hp: 118,
        speed: 96,
        turn: 1.35,
        range: 295,
        interval: 1.85,
        damage: 17,
        score: 300,
      },
    };
    const s = specs[kind];
    const scaledHp = Math.round(s.hp * hpScale);
    return {
      id: this.nextEnemyId++,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      angle,
      radius: s.radius,
      health: scaledHp,
      maxHealth: scaledHp,
      maxSpeed: s.speed * (1 + (hpScale - 1) * 0.15),
      turnSpeed: s.turn,
      preferredRange: s.range,
      strafeDir: Math.random() < 0.5 ? 1 : -1,
      fireCooldown: 0.9 + Math.random() * 1.4,
      fireInterval: Math.max(1.05, s.interval / fireRateScale),
      telegraphTimer: 0,
      damage: s.damage,
      scoreValue: s.score,
      recoil: 0,
      hitFlash: 0,
      wakeTimer: 0,
    };
  }

  private spawnInitialLevelFleet(): void {
    this.enemies = [];
    const cfg = this.currentLevelConfig;
    const initialCount = cfg.maxConcurrent;
    const initialKinds = cfg.roster.slice(0, initialCount);
    this.pendingEnemyQueue = cfg.roster.slice(initialCount);

    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const margin = 52;
    const rx = Math.max(180, this.width * 0.43);
    const ry = Math.max(150, this.height * 0.41);

    initialKinds.forEach((kind, idx) => {
      const bearing = (idx / initialKinds.length) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const sx = clamp(cx + Math.cos(bearing) * rx, margin, this.width - margin);
      const sy = clamp(cy + Math.sin(bearing) * ry, margin + 44, this.height - margin - 24);
      const aimToCenter = Math.atan2(cy - sy, cx - sx);
      this.enemies.push(
        this.makeEnemy(kind, sx, sy, aimToCenter, cfg.hpScale, cfg.fireRateScale)
      );
    });
  }

  private spawnReinforcementIfNeeded(dt: number): void {
    if (this.pendingEnemyQueue.length === 0) return;
    if (this.enemies.length >= this.currentLevelConfig.maxConcurrent) return;

    this.reinforcementTimer -= dt;
    if (this.reinforcementTimer > 0) return;
    this.reinforcementTimer = 1.35;

    const kind = this.pendingEnemyQueue.shift();
    if (!kind) return;

    const edge = Math.floor(Math.random() * 4);
    let sx = 50;
    let sy = 80;
    if (edge === 0) {
      sx = 50 + Math.random() * (this.width - 100);
      sy = 60;
    } else if (edge === 1) {
      sx = this.width - 44;
      sy = 70 + Math.random() * (this.height - 130);
    } else if (edge === 2) {
      sx = 50 + Math.random() * (this.width - 100);
      sy = this.height - 46;
    } else {
      sx = 44;
      sy = 70 + Math.random() * (this.height - 130);
    }

    const active = this.getActivePlayer();
    const aim = Math.atan2(active.y - sy, active.x - sx);
    const cfg = this.currentLevelConfig;
    this.enemies.push(this.makeEnemy(kind, sx, sy, aim, cfg.hpScale, cfg.fireRateScale));
    this.particles.push({
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      size: 10,
      grow: 44,
      alpha: 0.6,
      life: 0,
      maxLife: 0.45,
      color: '#fca5a5',
      kind: 'ring',
    });
  }

  private update(dt: number): void {
    this.oceanTime += dt;
    this.updateWaveBands(dt);

    if (this.status === 'TITLE') {
      this.updateTitleBackdrop(dt);
      this.updateParticles(dt);
      return;
    }

    if (this.status === 'PAUSED' || this.status === 'VICTORY' || this.status === 'GAME_OVER') {
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 26);
      return;
    }

    this.timeElapsed += dt;
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 28);

    if (this.pendingOutcome) {
      this.outcomeDelayTimer -= dt;
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      if (this.outcomeDelayTimer <= 0) {
        this.status = this.pendingOutcome;
        this.pendingOutcome = null;
        this.clearInputs();
        if (this.status === 'VICTORY') {
          this.totalScore += this.score;
          if (this.currentLevel >= this.highestUnlockedLevel && this.currentLevel < MAX_LEVEL) {
            this.highestUnlockedLevel = this.currentLevel + 1;
          }
          this.saveProgress();
          this.sound.playVictory();
        } else {
          this.sound.playDefeat();
        }
        this.emitHud();
      }
      return;
    }

    this.updatePlayerBoats(dt);
    this.spawnReinforcementIfNeeded(dt);
    this.updateEnemies(dt);
    this.resolveBoatCollisions();
    this.updateProjectiles(dt);
    this.updatePowerUps(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.15) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private updateTitleBackdrop(dt: number): void {
    for (let i = 0; i < this.playerBoats.length; i++) {
      const pb = this.playerBoats[i];
      pb.x += Math.cos(pb.angle) * 42 * dt;
      pb.y += Math.sin(pb.angle) * 42 * dt;
      pb.angle += 0.08 * dt;
      pb.turretAngle = pb.angle;
      if (pb.x > this.width + 60) pb.x = -50;
      if (pb.x < -60) pb.x = this.width + 50;
      if (pb.y > this.height + 60) pb.y = -50;
      if (pb.y < -60) pb.y = this.height + 50;

      pb.wakeTimer -= dt;
      if (pb.wakeTimer <= 0) {
        pb.wakeTimer = 0.09;
        this.spawnWake(pb.x, pb.y, pb.angle, 18, 1);
      }
    }

    for (const e of this.enemies) {
      e.x += Math.cos(e.angle) * 34 * dt;
      e.y += Math.sin(e.angle) * 34 * dt;
      e.angle -= 0.06 * dt;
      if (e.x > this.width + 60) e.x = -50;
      if (e.x < -60) e.x = this.width + 50;
      if (e.y > this.height + 60) e.y = -50;
      if (e.y < -60) e.y = this.height + 50;
      e.wakeTimer -= dt;
      if (e.wakeTimer <= 0) {
        e.wakeTimer = 0.11;
        this.spawnWake(e.x, e.y, e.angle, e.radius * 0.85, 0.8);
      }
    }
  }

  private updateWaveBands(dt: number): void {
    for (const w of this.waveBands) {
      w.x += w.speed * dt;
      w.phase += dt * 1.4;
      if (w.x - w.length > this.width + 20) {
        w.x = -w.length - 10;
        w.y = Math.random() * this.height;
      }
    }
  }

  private updatePlayerBoats(dt: number): void {
    // Ensure activeBoatIndex points to an alive boat
    if (!this.playerBoats[this.activeBoatIndex] || this.playerBoats[this.activeBoatIndex].health <= 0) {
      const aliveIdx = this.playerBoats.findIndex((b) => b.health > 0);
      if (aliveIdx !== -1) this.activeBoatIndex = aliveIdx;
    }

    for (let i = 0; i < this.playerBoats.length; i++) {
      const pb = this.playerBoats[i];
      if (pb.health <= 0) continue;

      pb.fireCooldown = Math.max(0, pb.fireCooldown - dt);
      pb.recoil = Math.max(0, pb.recoil - dt * 28);
      pb.hitFlash = Math.max(0, pb.hitFlash - dt);
      pb.ramCooldown = Math.max(0, pb.ramCooldown - dt);
      pb.rapidFireTimer = Math.max(0, pb.rapidFireTimer - dt);
      pb.speedBoostTimer = Math.max(0, pb.speedBoostTimer - dt);

      if (i === this.activeBoatIndex) {
        this.updateControlledBoat(pb, dt);
      } else {
        this.updateWingmanBoat(pb, this.getActivePlayer(), dt);
      }
    }
  }

  private updateControlledBoat(p: PlayerBoat, dt: number): void {
    this.fireBufferedTimer = Math.max(0, this.fireBufferedTimer - dt);
    this.mouseFireBufferedTimer = Math.max(0, this.mouseFireBufferedTimer - dt);

    const turnLeft = this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft');
    const turnRight = this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight');
    const moveFwd = this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp');
    const moveBack = this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown');
    const fireHeld = this.keysHeld.has('Space') || this.mouseFireHeld;

    const turnInput = (turnRight ? 1 : 0) - (turnLeft ? 1 : 0);
    const turnMult = p.speedBoostTimer > 0 ? 1.18 : 1;
    p.angle = normalizeAngle(p.angle + turnInput * p.spec.turnSpeed * turnMult * dt);

    if (this.mouseAimActive) {
      p.turretAngle = Math.atan2(this.pointerY - p.y, this.pointerX - p.x);
    } else {
      p.turretAngle = p.angle;
    }

    const speedMult = p.speedBoostTimer > 0 ? 1.45 : 1;
    let thrust = 0;
    if (moveFwd) thrust += p.spec.thrust * speedMult;
    if (moveBack) thrust -= p.spec.thrust * 0.58 * speedMult;

    p.vx += Math.cos(p.angle) * thrust * dt;
    p.vy += Math.sin(p.angle) * thrust * dt;

    const drag = Math.exp(-2.2 * dt);
    p.vx *= drag;
    p.vy *= drag;

    const speed = Math.hypot(p.vx, p.vy);
    const maxSpeed = (moveBack && !moveFwd ? p.spec.maxSpeed * 0.55 : p.spec.maxSpeed) * speedMult;
    if (speed > maxSpeed) {
      p.vx = (p.vx / speed) * maxSpeed;
      p.vy = (p.vy / speed) * maxSpeed;
    }

    this.moveAndClampPlayerBoat(p, speed, dt);

    if ((fireHeld || this.fireBufferedTimer > 0 || this.mouseFireBufferedTimer > 0) && p.fireCooldown <= 0) {
      this.firePlayerBoatCannon(p, true);
      this.fireBufferedTimer = 0;
      this.mouseFireBufferedTimer = 0;
    }
  }

  private updateWingmanBoat(w: PlayerBoat, leader: PlayerBoat, dt: number): void {
    // Sail in tactical wingman formation offset beside the flagship
    const flankAngle = leader.angle + Math.PI * 0.68;
    const targetX = clamp(leader.x + Math.cos(flankAngle) * 86, 54, this.width - 54);
    const targetY = clamp(leader.y + Math.sin(flankAngle) * 86, 74, this.height - 54);

    const dx = targetX - w.x;
    const dy = targetY - w.y;
    const distToSlot = Math.hypot(dx, dy);

    let desiredAngle = leader.angle;
    if (distToSlot > 24) {
      desiredAngle = Math.atan2(dy, dx);
    }

    const diff = normalizeAngle(desiredAngle - w.angle);
    w.angle = normalizeAngle(w.angle + clamp(diff, -w.spec.turnSpeed * dt, w.spec.turnSpeed * dt));

    const speedMult = w.speedBoostTimer > 0 ? 1.45 : 1;
    const desiredSpeed =
      distToSlot > 24
        ? clamp(distToSlot * 2.1, 40, w.spec.maxSpeed * speedMult)
        : Math.hypot(leader.vx, leader.vy) * 0.9;

    w.vx = lerp(w.vx, Math.cos(w.angle) * desiredSpeed, clamp(dt * 4.0, 0, 1));
    w.vy = lerp(w.vy, Math.sin(w.angle) * desiredSpeed, clamp(dt * 4.0, 0, 1));

    const speed = Math.hypot(w.vx, w.vy);
    this.moveAndClampPlayerBoat(w, speed, dt);

    // Wingman auto-targets nearest enemy within range and fires
    let nearest: EnemyBoat | null = null;
    let nearestDist = 520;
    for (const e of this.enemies) {
      const ed = Math.hypot(e.x - w.x, e.y - w.y);
      if (ed < nearestDist) {
        nearestDist = ed;
        nearest = e;
      }
    }

    if (nearest) {
      const targetAim = Math.atan2(nearest.y - w.y, nearest.x - w.x);
      const aimDiff = normalizeAngle(targetAim - w.turretAngle);
      w.turretAngle = normalizeAngle(w.turretAngle + clamp(aimDiff, -4.5 * dt, 4.5 * dt));

      if (Math.abs(aimDiff) < 0.25 && w.fireCooldown <= 0) {
        this.firePlayerBoatCannon(w, false);
      }
    } else {
      const aimDiff = normalizeAngle(w.angle - w.turretAngle);
      w.turretAngle = normalizeAngle(w.turretAngle + clamp(aimDiff, -3.5 * dt, 3.5 * dt));
    }
  }

  private moveAndClampPlayerBoat(p: PlayerBoat, speed: number, dt: number): void {
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    const padX = p.radius + 14;
    const padTop = p.radius + 54;
    const padBottom = p.radius + 36;
    if (p.x < padX) {
      p.x = padX;
      p.vx = Math.max(0, p.vx);
    } else if (p.x > this.width - padX) {
      p.x = this.width - padX;
      p.vx = Math.min(0, p.vx);
    }
    if (p.y < padTop) {
      p.y = padTop;
      p.vy = Math.max(0, p.vy);
    } else if (p.y > this.height - padBottom) {
      p.y = this.height - padBottom;
      p.vy = Math.min(0, p.vy);
    }

    p.wakeTimer -= dt;
    if (speed > 26 && p.wakeTimer <= 0) {
      p.wakeTimer = clamp(0.11 - speed * 0.00025, 0.04, 0.11);
      this.spawnWake(
        p.x,
        p.y,
        p.angle,
        p.radius * 0.9,
        clamp(speed / 210, 0.4, 1.3),
        p.speedBoostTimer > 0 ? '#67e8f9' : '#bae6fd'
      );
    }
  }

  private firePlayerBoatCannon(p: PlayerBoat, isControlled: boolean): void {
    const isRapid = p.rapidFireTimer > 0;
    const baseCooldown = isControlled ? p.spec.fireCooldown : p.spec.fireCooldown * 1.45;
    p.fireCooldown = isRapid ? baseCooldown * 0.45 : baseCooldown;
    p.recoil = 7;

    const aimAngle = p.turretAngle;
    const muzzleDist = p.radius + 11;
    const projSpeed = (isRapid ? 1.16 : 1) * p.spec.projSpeed;

    const offsets =
      p.spec.barrels === 1
        ? [{ lat: 0, spread: 0 }]
        : p.spec.barrels === 2
          ? [
              { lat: -5.5, spread: -0.02 },
              { lat: 5.5, spread: 0.02 },
            ]
          : [
              { lat: 0, spread: 0 },
              { lat: -7, spread: -0.09 },
              { lat: 7, spread: 0.09 },
            ];

    const perpX = -Math.sin(aimAngle);
    const perpY = Math.cos(aimAngle);

    for (const off of offsets) {
      const mx = p.x + Math.cos(aimAngle) * muzzleDist + perpX * off.lat;
      const my = p.y + Math.sin(aimAngle) * muzzleDist + perpY * off.lat;
      const shotAngle = aimAngle + off.spread;

      this.projectiles.push({
        x: mx,
        y: my,
        vx: Math.cos(shotAngle) * projSpeed + p.vx * 0.2,
        vy: Math.sin(shotAngle) * projSpeed + p.vy * 0.2,
        radius: isRapid ? 5.8 : 5.2,
        damage: p.spec.damage,
        fromPlayer: true,
        life: 0,
        maxLife: 1.35,
      });

      this.particles.push({
        x: mx,
        y: my,
        vx: Math.cos(shotAngle) * 40,
        vy: Math.sin(shotAngle) * 40,
        size: isRapid ? 10 : 8,
        grow: 20,
        alpha: 0.9,
        life: 0,
        maxLife: 0.15,
        color: isRapid ? '#67e8f9' : '#fde047',
        kind: 'circle',
      });
    }

    if (isControlled) {
      this.shotsFired += offsets.length;
      this.shakeIntensity = Math.min(8, this.shakeIntensity + (isRapid ? 1.1 : 1.7));
      this.sound.playCannon(true);
    }
  }

  private updateEnemies(dt: number): void {
    const marginX = 40;
    const marginTop = 64;
    const marginBottom = 46;

    const alivePlayers = this.playerBoats.filter((b) => b.health > 0);
    if (alivePlayers.length === 0) return;

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      e.recoil = Math.max(0, e.recoil - dt * 24);
      e.hitFlash = Math.max(0, e.hitFlash - dt);

      // Target nearest alive player boat
      let target = alivePlayers[0];
      let minDist = Math.hypot(target.x - e.x, target.y - e.y);
      for (let pIdx = 1; pIdx < alivePlayers.length; pIdx++) {
        const cand = alivePlayers[pIdx];
        const d = Math.hypot(cand.x - e.x, cand.y - e.y);
        if (d < minDist) {
          minDist = d;
          target = cand;
        }
      }

      const dx = target.x - e.x;
      const dy = target.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const angleToPlayer = Math.atan2(dy, dx);

      let desiredAngle = angleToPlayer;
      if (dist < e.preferredRange * 0.85) {
        desiredAngle = angleToPlayer + e.strafeDir * 1.15;
      } else if (dist < e.preferredRange * 1.2) {
        desiredAngle = angleToPlayer + e.strafeDir * 0.42;
      }

      let sepX = 0;
      let sepY = 0;
      for (let j = 0; j < this.enemies.length; j++) {
        if (i === j) continue;
        const other = this.enemies[j];
        const ox = e.x - other.x;
        const oy = e.y - other.y;
        const od = Math.hypot(ox, oy);
        const minSep = e.radius + other.radius + 42;
        if (od > 0 && od < minSep) {
          const weight = (minSep - od) / minSep;
          sepX += (ox / od) * weight;
          sepY += (oy / od) * weight;
        }
      }
      if (sepX !== 0 || sepY !== 0) {
        const sepAngle = Math.atan2(sepY, sepX);
        desiredAngle = normalizeAngle(desiredAngle + normalizeAngle(sepAngle - desiredAngle) * 0.45);
      }

      if (
        e.x < marginX + 36 ||
        e.x > this.width - marginX - 36 ||
        e.y < marginTop + 36 ||
        e.y > this.height - marginBottom - 36
      ) {
        const toCenter = Math.atan2(this.height * 0.5 - e.y, this.width * 0.5 - e.x);
        desiredAngle = normalizeAngle(desiredAngle + normalizeAngle(toCenter - desiredAngle) * 0.65);
      }

      const angleDiff = normalizeAngle(desiredAngle - e.angle);
      e.angle = normalizeAngle(e.angle + clamp(angleDiff, -e.turnSpeed * dt, e.turnSpeed * dt));

      const throttle = dist < e.preferredRange * 0.65 ? 0.55 : 1.0;
      const targetSpeed = e.maxSpeed * throttle;
      e.vx = lerp(e.vx, Math.cos(e.angle) * targetSpeed, clamp(dt * 3.2, 0, 1));
      e.vy = lerp(e.vy, Math.sin(e.angle) * targetSpeed, clamp(dt * 3.2, 0, 1));

      e.x = clamp(e.x + e.vx * dt, marginX, this.width - marginX);
      e.y = clamp(e.y + e.vy * dt, marginTop, this.height - marginBottom);

      const spd = Math.hypot(e.vx, e.vy);
      e.wakeTimer -= dt;
      if (spd > 24 && e.wakeTimer <= 0) {
        e.wakeTimer = 0.1;
        this.spawnWake(e.x, e.y, e.angle, e.radius * 0.85, clamp(spd / 170, 0.35, 1));
      }

      if (e.health < e.maxHealth * 0.55 && Math.random() < dt * 4.5) {
        this.particles.push({
          x: e.x + (Math.random() - 0.5) * 10,
          y: e.y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 18,
          vy: -15 - Math.random() * 14,
          size: 4 + Math.random() * 3,
          grow: 10,
          alpha: 0.45,
          life: 0,
          maxLife: 0.55,
          color: '#475569',
          kind: 'circle',
        });
      }

      const aimError = Math.abs(normalizeAngle(angleToPlayer - e.angle));
      if (e.telegraphTimer > 0) {
        e.telegraphTimer -= dt;
        if (e.telegraphTimer <= 0) {
          this.fireEnemyCannon(e, angleToPlayer);
          e.fireCooldown = e.fireInterval + Math.random() * 0.45;
        }
      } else {
        e.fireCooldown -= dt;
        if (e.fireCooldown <= 0 && dist < 560 && aimError < 0.55) {
          e.telegraphTimer = 0.44;
        }
      }
    }
  }

  private fireEnemyCannon(e: EnemyBoat, angleToPlayer: number): void {
    const fireAngle = e.angle + clamp(normalizeAngle(angleToPlayer - e.angle), -0.35, 0.35);
    e.recoil = 6;
    const muzzleDist = e.radius + 9;
    const mx = e.x + Math.cos(fireAngle) * muzzleDist;
    const my = e.y + Math.sin(fireAngle) * muzzleDist;
    const speed = e.kind === 'frigate' ? 380 : 345;

    this.projectiles.push({
      x: mx,
      y: my,
      vx: Math.cos(fireAngle) * speed,
      vy: Math.sin(fireAngle) * speed,
      radius: e.kind === 'frigate' ? 5.5 : 4.6,
      damage: e.damage,
      fromPlayer: false,
      life: 0,
      maxLife: 1.7,
    });

    this.particles.push({
      x: mx,
      y: my,
      vx: Math.cos(fireAngle) * 30,
      vy: Math.sin(fireAngle) * 30,
      size: 7,
      grow: 18,
      alpha: 0.9,
      life: 0,
      maxLife: 0.15,
      color: '#fb7185',
      kind: 'circle',
    });

    this.sound.playCannon(false);
  }

  private resolveBoatCollisions(): void {
    // Separate player boats from each other
    if (this.playerBoats.length === 2 && this.playerBoats[0].health > 0 && this.playerBoats[1].health > 0) {
      const b0 = this.playerBoats[0];
      const b1 = this.playerBoats[1];
      const dx = b1.x - b0.x;
      const dy = b1.y - b0.y;
      const dist = Math.hypot(dx, dy) || 0.01;
      const minDist = b0.radius + b1.radius + 10;
      if (dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = minDist - dist;
        b0.x -= nx * overlap * 0.5;
        b0.y -= ny * overlap * 0.5;
        b1.x += nx * overlap * 0.5;
        b1.y += ny * overlap * 0.5;
      }
    }

    // Collisions with enemies
    for (const p of this.playerBoats) {
      if (p.health <= 0) continue;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const minDist = p.radius + e.radius;
        if (dist < minDist) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;
          p.x += nx * overlap * 0.55;
          p.y += ny * overlap * 0.55;
          e.x -= nx * overlap * 0.45;
          e.y -= ny * overlap * 0.45;

          p.vx += nx * 110;
          p.vy += ny * 110;
          e.vx -= nx * 90;
          e.vy -= ny * 90;

          if (p.ramCooldown <= 0) {
            p.ramCooldown = 0.75;
            this.damagePlayerBoat(p, 8, (p.x + e.x) * 0.5, (p.y + e.y) * 0.5);
          }
        }
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.life += dt;

      if (Math.random() < 0.5) {
        this.particles.push({
          x: proj.x,
          y: proj.y,
          vx: 0,
          vy: 0,
          size: proj.fromPlayer ? 2.4 : 2.1,
          grow: 4,
          alpha: 0.42,
          life: 0,
          maxLife: 0.16,
          color: proj.fromPlayer ? '#fde68a' : '#fca5a5',
          kind: 'circle',
        });
      }

      if (
        proj.life >= proj.maxLife ||
        proj.x < -20 ||
        proj.x > this.width + 20 ||
        proj.y < -20 ||
        proj.y > this.height + 20
      ) {
        this.spawnSplash(proj.x, proj.y);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (proj.fromPlayer) {
        let hitEnemy = false;
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          const dx = proj.x - e.x;
          const dy = proj.y - e.y;
          const hitDist = proj.radius + e.radius;
          if (dx * dx + dy * dy <= hitDist * hitDist) {
            hitEnemy = true;
            this.shotsHit++;
            this.damageEnemy(j, proj.damage, proj.x, proj.y);
            break;
          }
        }
        if (hitEnemy) {
          this.projectiles.splice(i, 1);
        }
      } else {
        let hitPlayer = false;
        for (const pb of this.playerBoats) {
          if (pb.health <= 0) continue;
          const dx = proj.x - pb.x;
          const dy = proj.y - pb.y;
          const hitDist = proj.radius + pb.radius;
          if (dx * dx + dy * dy <= hitDist * hitDist) {
            hitPlayer = true;
            this.damagePlayerBoat(pb, proj.damage, proj.x, proj.y);
            break;
          }
        }
        if (hitPlayer) {
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private damageEnemy(index: number, damage: number, hitX: number, hitY: number): void {
    const e = this.enemies[index];
    e.health -= damage;
    e.hitFlash = 0.12;
    this.spawnHitSparks(hitX, hitY, '#fbbf24');

    if (e.health <= 0) {
      this.score += e.scoreValue;
      this.boatsSunk++;
      this.spawnExplosion(e.x, e.y, e.radius * 1.6);
      this.floatingTexts.push({
        x: e.x,
        y: e.y - e.radius,
        vy: -38,
        text: `+${e.scoreValue}`,
        color: '#fde047',
        life: 0,
        maxLife: 0.95,
      });

      const totalRemainingAfter = this.enemies.length - 1 + this.pendingEnemyQueue.length;
      if (totalRemainingAfter > 0 && Math.random() < 0.58 && this.powerUps.length < 4) {
        this.spawnPowerUpAt(e.x, e.y);
      }

      this.enemies.splice(index, 1);
      this.hitstopTimer = 0.032;
      this.shakeIntensity = Math.min(14, this.shakeIntensity + 7);
      this.sound.playExplosion();

      if (this.enemies.length === 0 && this.pendingEnemyQueue.length === 0 && !this.pendingOutcome) {
        this.pendingOutcome = 'VICTORY';
        this.outcomeDelayTimer = 0.55;
      }
      this.emitHud();
    } else {
      this.shakeIntensity = Math.min(10, this.shakeIntensity + 2.2);
      this.sound.playHit(false);
    }
  }

  private pickRandomPowerUpKind(): PowerUpKind {
    const active = this.getActivePlayer();
    if (active.health < active.maxHealth * 0.65 && Math.random() < 0.45) {
      return 'repair';
    }
    const kinds: PowerUpKind[] = ['repair', 'rapid', 'speed'];
    return kinds[Math.floor(Math.random() * kinds.length)];
  }

  private spawnPowerUpAt(x: number, y: number): void {
    const kind = this.pickRandomPowerUpKind();
    this.powerUps.push({
      id: this.nextPowerUpId++,
      kind,
      x: clamp(x, 48, this.width - 48),
      y: clamp(y, 72, this.height - 52),
      radius: 16,
      life: 0,
      maxLife: 16,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  private updatePowerUps(dt: number): void {
    this.powerUpSpawnTimer -= dt;
    if (this.powerUpSpawnTimer <= 0) {
      this.powerUpSpawnTimer = 10.5;
      if (this.powerUps.length < 3) {
        const px = 70 + Math.random() * Math.max(100, this.width - 140);
        const py = 90 + Math.random() * Math.max(100, this.height - 160);
        this.spawnPowerUpAt(px, py);
      }
    }

    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const pu = this.powerUps[i];
      pu.life += dt;
      pu.bobPhase += dt * 3.4;

      if (pu.life >= pu.maxLife) {
        this.spawnSplash(pu.x, pu.y);
        this.powerUps.splice(i, 1);
        continue;
      }

      for (const pb of this.playerBoats) {
        if (pb.health <= 0) continue;
        const dx = pb.x - pu.x;
        const dy = pb.y - pu.y;
        const collectDist = pb.radius + pu.radius + 5;
        if (dx * dx + dy * dy <= collectDist * collectDist) {
          this.collectPowerUp(pu);
          this.powerUps.splice(i, 1);
          break;
        }
      }
    }
  }

  private collectPowerUp(pu: PowerUp): void {
    let label = '';
    let color = '#6ee7b7';

    // Apply power-up across alive fleet boats for crisp team feel
    if (pu.kind === 'repair') {
      let maxHealed = 0;
      for (const pb of this.playerBoats) {
        if (pb.health <= 0) continue;
        const healed = Math.min(35, pb.maxHealth - pb.health);
        pb.health = Math.min(pb.maxHealth, pb.health + 35);
        maxHealed = Math.max(maxHealed, healed);
      }
      label = maxHealed > 0 ? `+${maxHealed} HP` : 'REPAIR +100';
      if (maxHealed === 0) this.score += 100;
      color = '#6ee7b7';
    } else if (pu.kind === 'rapid') {
      for (const pb of this.playerBoats) {
        if (pb.health > 0) pb.rapidFireTimer = 8.0;
      }
      label = 'RAPID FIRE!';
      color = '#fde047';
    } else {
      for (const pb of this.playerBoats) {
        if (pb.health > 0) pb.speedBoostTimer = 8.0;
      }
      label = 'SPEED BOOST!';
      color = '#67e8f9';
    }

    this.floatingTexts.push({
      x: pu.x,
      y: pu.y - 14,
      vy: -38,
      text: label,
      color,
      life: 0,
      maxLife: 1.05,
    });
    this.particles.push({
      x: pu.x,
      y: pu.y,
      vx: 0,
      vy: 0,
      size: 10,
      grow: 64,
      alpha: 0.9,
      life: 0,
      maxLife: 0.38,
      color,
      kind: 'ring',
    });

    this.sound.playPowerUp(pu.kind);
    this.emitHud();
  }

  private damagePlayerBoat(p: PlayerBoat, damage: number, hitX: number, hitY: number): void {
    if (this.pendingOutcome) return;
    p.health = Math.max(0, p.health - damage);
    p.hitFlash = 0.14;
    this.spawnHitSparks(hitX, hitY, '#f87171');
    this.floatingTexts.push({
      x: p.x,
      y: p.y - p.radius - 6,
      vy: -32,
      text: `-${damage}`,
      color: '#fca5a5',
      life: 0,
      maxLife: 0.75,
    });

    if (p.health <= 0) {
      this.spawnExplosion(p.x, p.y, 40);
      this.hitstopTimer = 0.045;
      this.shakeIntensity = 15;
      this.sound.playExplosion();

      // Switch command if another boat is alive; otherwise Game Over
      const survivorIndex = this.playerBoats.findIndex((b) => b.health > 0);
      if (survivorIndex !== -1) {
        this.activeBoatIndex = survivorIndex;
        const survivor = this.playerBoats[survivorIndex];
        this.floatingTexts.push({
          x: survivor.x,
          y: survivor.y - survivor.radius - 12,
          vy: -30,
          text: 'COMMAND TRANSFERRED',
          color: '#93c5fd',
          life: 0,
          maxLife: 1.1,
        });
      } else {
        this.pendingOutcome = 'GAME_OVER';
        this.outcomeDelayTimer = 0.6;
      }
    } else {
      this.hitstopTimer = 0.018;
      this.shakeIntensity = Math.min(12, this.shakeIntensity + 4.5);
      this.sound.playHit(true);
    }
    this.emitHud();
  }

  private spawnWake(
    x: number,
    y: number,
    angle: number,
    sternOffset: number,
    scale: number,
    color = '#bae6fd'
  ): void {
    const sx = x - Math.cos(angle) * sternOffset;
    const sy = y - Math.sin(angle) * sternOffset;
    this.particles.push({
      x: sx,
      y: sy,
      vx: -Math.cos(angle) * 14,
      vy: -Math.sin(angle) * 14,
      size: 6 * scale,
      grow: 18 * scale,
      alpha: 0.34,
      life: 0,
      maxLife: 0.72,
      color,
      kind: 'wake',
      angle,
    });
  }

  private spawnSplash(x: number, y: number): void {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 4,
      grow: 32,
      alpha: 0.55,
      life: 0,
      maxLife: 0.42,
      color: '#bae6fd',
      kind: 'ring',
    });
    for (let i = 0; i < 4; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 20 + Math.random() * 35;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2.5,
        grow: 4,
        alpha: 0.7,
        life: 0,
        maxLife: 0.28,
        color: '#e0f2fe',
        kind: 'circle',
      });
    }
    if (this.status === 'PLAYING') {
      this.sound.playSplash();
    }
  }

  private spawnHitSparks(x: number, y: number, color: string): void {
    for (let i = 0; i < 9; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2.5 + Math.random() * 2.5,
        grow: -4,
        alpha: 1,
        life: 0,
        maxLife: 0.26 + Math.random() * 0.14,
        color,
        kind: 'circle',
      });
    }
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 6,
      grow: 46,
      alpha: 0.75,
      life: 0,
      maxLife: 0.24,
      color,
      kind: 'ring',
    });
  }

  private spawnExplosion(x: number, y: number, radius: number): void {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 10,
      grow: radius * 3.4,
      alpha: 0.9,
      life: 0,
      maxLife: 0.48,
      color: '#fde047',
      kind: 'ring',
    });
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 12,
      grow: radius * 4.2,
      alpha: 0.55,
      life: 0,
      maxLife: 0.7,
      color: '#bae6fd',
      kind: 'ring',
    });

    const colors = ['#f97316', '#ef4444', '#fde047', '#475569'];
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 185;
      const isSmoke = i % 4 === 3;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: isSmoke ? 8 : 4 + Math.random() * 4,
        grow: isSmoke ? 18 : -6,
        alpha: isSmoke ? 0.65 : 1,
        life: 0,
        maxLife: isSmoke ? 0.75 : 0.4 + Math.random() * 0.2,
        color: colors[i % colors.length],
        kind: 'circle',
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.exp(-3 * dt);
      pt.vy *= Math.exp(-3 * dt);
      pt.size = Math.max(0.5, pt.size + pt.grow * dt);
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += dt;
      if (ft.life >= ft.maxLife) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
    }
  }

  private emitHud(): void {
    const active = this.getActivePlayer();
    const boatsHud: PlayerBoatHudInfo[] = this.playerBoats.map((pb, idx) => ({
      id: pb.spec.id,
      name: pb.spec.name,
      health: pb.health,
      maxHealth: pb.maxHealth,
      alive: pb.health > 0,
      isActive: idx === this.activeBoatIndex,
    }));

    this.onHudChange({
      status: this.status,
      level: this.currentLevel,
      highestUnlockedLevel: this.highestUnlockedLevel,
      health: active ? active.health : 0,
      maxHealth: active ? active.maxHealth : 100,
      boats: boatsHud,
      dualBoatMode: this.currentLevelConfig.dualBoatsAllowed,
      enemiesRemaining: this.enemies.length + this.pendingEnemyQueue.length,
      totalEnemies: this.currentLevelConfig.totalEnemies,
      score: this.score,
      totalScore: this.totalScore,
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      boatsSunk: this.boatsSunk,
      timeElapsed: this.timeElapsed,
      muted: this.sound.muted,
      rapidFireRemaining: active ? active.rapidFireTimer : 0,
      speedBoostRemaining: active ? active.speedBoostTimer : 0,
      primaryBoatId: this.primaryBoatId,
      wingmanBoatId: this.wingmanBoatId,
    });
  }

  // ==================== RENDERING ====================

  private render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    if (this.shakeIntensity > 0.2) {
      const sx = (Math.random() - 0.5) * this.shakeIntensity;
      const sy = (Math.random() - 0.5) * this.shakeIntensity;
      ctx.translate(sx, sy);
    }

    this.renderOcean(ctx);
    this.renderParticles(ctx, 'wake');
    this.renderParticles(ctx, 'ring');
    this.renderPowerUps(ctx);

    for (const e of this.enemies) {
      this.renderEnemyBoat(ctx, e);
    }

    for (let i = 0; i < this.playerBoats.length; i++) {
      const pb = this.playerBoats[i];
      if (pb.health > 0 || this.status === 'TITLE') {
        this.renderPlayerBoat(ctx, pb, i === this.activeBoatIndex);
      }
    }

    this.renderProjectiles(ctx);
    this.renderParticles(ctx, 'circle');
    this.renderFloatingTexts(ctx);

    if (this.status === 'PLAYING' && this.mouseAimActive) {
      this.renderAimReticle(ctx);
    }

    ctx.restore();
  }

  private renderOcean(ctx: CanvasRenderingContext2D): void {
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, '#07243f');
    grad.addColorStop(0.5, '#0b3860');
    grad.addColorStop(1, '#0e497a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.strokeStyle = 'rgba(148, 210, 255, 0.045)';
    ctx.lineWidth = 1;
    const gridSize = 96;
    const offsetX = (this.oceanTime * 6) % gridSize;
    ctx.beginPath();
    for (let x = offsetX; x < this.width; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
    }
    for (let y = 0; y < this.height; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
    }
    ctx.stroke();

    for (const w of this.waveBands) {
      ctx.strokeStyle = `rgba(186, 230, 253, ${w.alpha})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      const segs = 6;
      for (let s = 0; s <= segs; s++) {
        const t = s / segs;
        const px = w.x + t * w.length;
        const py = w.y + Math.sin(w.phase + t * Math.PI * 2) * w.amp;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }

  private renderParticles(ctx: CanvasRenderingContext2D, filterKind: Particle['kind']): void {
    for (const pt of this.particles) {
      if (pt.kind !== filterKind) continue;
      const progress = pt.life / pt.maxLife;
      const alpha = pt.alpha * (1 - progress);
      if (alpha <= 0.01) continue;

      ctx.save();
      ctx.globalAlpha = alpha;

      if (pt.kind === 'wake') {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.angle || 0);
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, Math.PI * 0.65, Math.PI * 1.35);
        ctx.stroke();
      } else if (pt.kind === 'ring') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 2.2 * (1 - progress * 0.6);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private renderPowerUps(ctx: CanvasRenderingContext2D): void {
    for (const pu of this.powerUps) {
      const bobY = Math.sin(pu.bobPhase) * 2.5;
      const remaining = pu.maxLife - pu.life;
      if (remaining < 3 && Math.floor(remaining * 6) % 2 === 0) {
        continue;
      }

      ctx.save();
      ctx.translate(pu.x, pu.y + bobY);

      const palette =
        pu.kind === 'repair'
          ? { ring: 'rgba(16, 185, 129, 0.5)', bg: '#064e3b', border: '#6ee7b7', label: 'REPAIR' }
          : pu.kind === 'rapid'
            ? { ring: 'rgba(245, 158, 11, 0.5)', bg: '#78350f', border: '#fde047', label: 'RAPID' }
            : { ring: 'rgba(6, 182, 212, 0.5)', bg: '#164e63', border: '#67e8f9', label: 'SPEED' };

      const ripple = (pu.bobPhase * 0.5) % 1;
      ctx.strokeStyle = palette.ring;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, pu.radius + 3 + ripple * 8, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = palette.bg;
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-13, -13, 26, 26, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = palette.border;
      if (pu.kind === 'repair') {
        ctx.fillRect(-2.5, -7.5, 5, 15);
        ctx.fillRect(-7.5, -2.5, 15, 5);
      } else if (pu.kind === 'rapid') {
        for (let offset = -5; offset <= 5; offset += 5) {
          ctx.beginPath();
          ctx.arc(offset, 0, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillRect(-7, -6, 14, 2);
        ctx.fillRect(-7, 4, 14, 2);
      } else {
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-4, -7);
        ctx.lineTo(-1, 0);
        ctx.lineTo(-4, 7);
        ctx.closePath();
        ctx.fill();
      }

      ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#020617';
      ctx.fillText(palette.label, 1, 24);
      ctx.fillStyle = palette.border;
      ctx.fillText(palette.label, 0, 23);

      ctx.restore();
    }
  }

  private renderAimReticle(ctx: CanvasRenderingContext2D): void {
    const active = this.getActivePlayer();
    ctx.save();
    ctx.translate(this.pointerX, this.pointerY);
    const color = active && active.rapidFireTimer > 0 ? '#67e8f9' : '#fbbf24';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.85;

    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.lineTo(-6, 0);
    ctx.moveTo(6, 0);
    ctx.lineTo(15, 0);
    ctx.moveTo(0, -15);
    ctx.lineTo(0, -6);
    ctx.moveTo(0, 6);
    ctx.lineTo(0, 15);
    ctx.stroke();

    ctx.restore();
  }

  private renderPlayerBoat(ctx: CanvasRenderingContext2D, p: PlayerBoat, isActive: boolean): void {
    ctx.save();
    ctx.translate(p.x, p.y);

    // Active command ring in dual-boat mode
    if (this.status === 'PLAYING' && this.playerBoats.length > 1) {
      ctx.strokeStyle = isActive ? 'rgba(251, 191, 36, 0.55)' : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = isActive ? 1.8 : 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 9, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Aiming sightline on active boat
    if (this.status === 'PLAYING' && isActive) {
      ctx.save();
      ctx.rotate(p.turretAngle);
      ctx.strokeStyle = p.rapidFireTimer > 0 ? 'rgba(103, 232, 249, 0.34)' : 'rgba(250, 204, 21, 0.24)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.moveTo(p.radius + 14, 0);
      ctx.lineTo(p.radius + 140, 0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.save();
    ctx.rotate(p.angle);
    const scale = p.radius / 21;
    ctx.scale(scale, scale);

    if (p.speedBoostTimer > 0 && this.status === 'PLAYING') {
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 31, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(2, 12, 27, 0.38)';
    ctx.beginPath();
    ctx.moveTo(29, 3);
    ctx.lineTo(10, 14);
    ctx.lineTo(-22, 13);
    ctx.lineTo(-24, -10);
    ctx.lineTo(10, -11);
    ctx.closePath();
    ctx.fill();

    const flashing = p.hitFlash > 0;
    ctx.fillStyle = flashing ? '#ffffff' : p.spec.hullColor;
    ctx.strokeStyle = p.speedBoostTimer > 0 ? '#67e8f9' : p.spec.trimColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(10, 12);
    ctx.lineTo(-22, 11);
    ctx.lineTo(-24, 0);
    ctx.lineTo(-22, -11);
    ctx.lineTo(10, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = flashing ? '#fef08a' : p.spec.deckColor;
    ctx.beginPath();
    ctx.moveTo(21, 0);
    ctx.lineTo(7, 8);
    ctx.lineTo(-18, 7.5);
    ctx.lineTo(-18, -7.5);
    ctx.lineTo(7, -8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.spec.accentColor;
    ctx.beginPath();
    ctx.moveTo(25, 0);
    ctx.lineTo(14, 4);
    ctx.lineTo(14, -4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-13, -5, 11, 10);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-5, -4, 3, 8);
    ctx.restore();

    // Independent rotating turret with 1, 2, or 3 barrels
    ctx.save();
    ctx.rotate(p.turretAngle);
    const barrelX = 2 - p.recoil;
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = p.rapidFireTimer > 0 ? '#67e8f9' : p.spec.accentColor;
    ctx.lineWidth = 1.4;

    if (p.spec.barrels === 1) {
      ctx.fillRect(barrelX + 4, -2.8, 21, 5.6);
    } else if (p.spec.barrels === 2) {
      ctx.fillRect(barrelX + 4, -5.8, 20, 4.2);
      ctx.fillRect(barrelX + 4, 1.6, 20, 4.2);
    } else {
      ctx.fillRect(barrelX + 4, -7.2, 19, 3.6);
      ctx.fillRect(barrelX + 5, -1.8, 22, 3.6);
      ctx.fillRect(barrelX + 4, 3.6, 19, 3.6);
    }

    ctx.beginPath();
    ctx.arc(barrelX + 2, 0, 6.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Compact health bar over escort wingman when damaged or in dual-boat mode
    if (this.status === 'PLAYING' && this.playerBoats.length > 1 && p.health < p.maxHealth) {
      const bw = 36;
      const bh = 4;
      const bx = -bw * 0.5;
      const by = -p.radius - 14;
      const ratio = clamp(p.health / p.maxHealth, 0, 1);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = ratio > 0.5 ? '#38bdf8' : '#f59e0b';
      ctx.fillRect(bx, by, bw * ratio, bh);
    }

    ctx.restore();
  }

  private renderEnemyBoat(ctx: CanvasRenderingContext2D, e: EnemyBoat): void {
    ctx.save();
    ctx.translate(e.x, e.y);

    if (e.telegraphTimer > 0) {
      const pulse = 1 - e.telegraphTimer / 0.44;
      ctx.strokeStyle = `rgba(251, 146, 60, ${0.4 + pulse * 0.55})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 7 + pulse * 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.save();
    ctx.rotate(e.angle);
    const flashing = e.hitFlash > 0;

    if (e.kind === 'cutter') {
      ctx.fillStyle = 'rgba(2, 12, 27, 0.35)';
      ctx.beginPath();
      ctx.moveTo(22, 3);
      ctx.lineTo(-16, 11);
      ctx.lineTo(-14, -8);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = flashing ? '#ffffff' : '#991b1b';
      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(-15, 10);
      ctx.lineTo(-18, 0);
      ctx.lineTo(-15, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = flashing ? '#fef08a' : '#ef4444';
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-10, 5.5);
      ctx.lineTo(-10, -5.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(4 - e.recoil, -2, 14, 4);
      ctx.beginPath();
      ctx.arc(3 - e.recoil, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'gunboat') {
      ctx.fillStyle = 'rgba(2, 12, 27, 0.36)';
      ctx.fillRect(-20, -9, 38, 22);

      ctx.fillStyle = flashing ? '#ffffff' : '#7c2d12';
      ctx.strokeStyle = '#fdba74';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.lineTo(9, 12);
      ctx.lineTo(-20, 11);
      ctx.lineTo(-22, 0);
      ctx.lineTo(-20, -11);
      ctx.lineTo(9, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = flashing ? '#fef08a' : '#ea580c';
      ctx.fillRect(-15, -7, 24, 14);

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-12, -4.5, 9, 9);
      ctx.fillRect(4 - e.recoil, -2.5, 17, 5);
      ctx.beginPath();
      ctx.arc(3 - e.recoil, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(2, 12, 27, 0.42)';
      ctx.beginPath();
      ctx.moveTo(33, 4);
      ctx.lineTo(13, 17);
      ctx.lineTo(-28, 16);
      ctx.lineTo(-28, -12);
      ctx.lineTo(13, -13);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = flashing ? '#ffffff' : '#450a0a';
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(32, 0);
      ctx.lineTo(12, 15);
      ctx.lineTo(-27, 14);
      ctx.lineTo(-30, 0);
      ctx.lineTo(-27, -14);
      ctx.lineTo(12, -15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = flashing ? '#fef08a' : '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(23, 0);
      ctx.lineTo(9, 10);
      ctx.lineTo(-22, 9.5);
      ctx.lineTo(-22, -9.5);
      ctx.lineTo(9, -10);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-16, -6, 13, 12);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-12, -4, 3, 8);

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(6 - e.recoil, -3.5, 22, 7);
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(4 - e.recoil, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    if (this.status === 'PLAYING' && e.health < e.maxHealth) {
      const bw = e.radius * 1.9;
      const bh = 4.5;
      const bx = -bw * 0.5;
      const by = -e.radius - 13;
      const ratio = clamp(e.health / e.maxHealth, 0, 1);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = ratio > 0.5 ? '#f59e0b' : '#ef4444';
      ctx.fillRect(bx, by, bw * ratio, bh);
    }

    ctx.restore();
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const proj of this.projectiles) {
      ctx.save();
      ctx.translate(proj.x, proj.y);

      ctx.fillStyle = proj.fromPlayer ? 'rgba(251, 191, 36, 0.35)' : 'rgba(239, 68, 68, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, proj.radius * 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = proj.fromPlayer ? '#fef08a' : '#fca5a5';
      ctx.strokeStyle = proj.fromPlayer ? '#d97706' : '#dc2626';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  private renderFloatingTexts(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.font = '700 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    for (const ft of this.floatingTexts) {
      const alpha = clamp(1 - ft.life / ft.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#0f172a';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }
}
