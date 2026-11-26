import { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Pause,
  Play,
  RotateCcw,
  Download,
  Anchor,
  Grid3X3,
  Lock,
  ArrowRight,
  Repeat,
  X,
} from 'lucide-react';
import {
  BOAT_CATALOG,
  BoatBattleEngine,
  MAX_LEVEL,
  getLevelConfig,
  type BoatSpec,
  type HudSnapshot,
} from './game/boatBattleEngine';

const INITIAL_HUD: HudSnapshot = {
  status: 'TITLE',
  level: 1,
  highestUnlockedLevel: 1,
  health: 100,
  maxHealth: 100,
  boats: [],
  dualBoatMode: false,
  enemiesRemaining: 3,
  totalEnemies: 3,
  score: 0,
  totalScore: 0,
  shotsFired: 0,
  shotsHit: 0,
  boatsSunk: 0,
  timeElapsed: 0,
  muted: false,
  rapidFireRemaining: 0,
  speedBoostRemaining: 0,
  primaryBoatId: 'corvette',
  wingmanBoatId: 'interceptor',
};

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

function BoatPreviewSvg({ spec }: { spec: BoatSpec }) {
  return (
    <svg width="78" height="44" viewBox="-32 -20 72 40" fill="none" aria-hidden="true">
      <path
        d="M28 0 L10 12 L-22 11 L-24 0 L-22 -11 L10 -12 Z"
        fill={spec.hullColor}
        stroke={spec.trimColor}
        strokeWidth="1.6"
      />
      <path
        d="M21 0 L7 8 L-18 7.5 L-18 -7.5 L7 -8 Z"
        fill={spec.deckColor}
      />
      <path d="M25 0 L14 4 L14 -4 Z" fill={spec.accentColor} />
      <rect x="-13" y="-5" width="11" height="10" fill="#0f172a" />
      <rect x="-5" y="-4" width="3" height="8" fill="#38bdf8" />
      {spec.barrels === 1 && (
        <rect x="6" y="-2.8" width="20" height="5.6" fill="#334155" />
      )}
      {spec.barrels === 2 && (
        <>
          <rect x="6" y="-5.8" width="20" height="4.2" fill="#334155" />
          <rect x="6" y="1.6" width="20" height="4.2" fill="#334155" />
        </>
      )}
      {spec.barrels === 3 && (
        <>
          <rect x="6" y="-7.2" width="18" height="3.6" fill="#334155" />
          <rect x="7" y="-1.8" width="21" height="3.6" fill="#334155" />
          <rect x="6" y="3.6" width="18" height="3.6" fill="#334155" />
        </>
      )}
      <circle cx="4" cy="0" r="6.5" fill="#334155" stroke={spec.accentColor} strokeWidth="1.4" />
    </svg>
  );
}

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BoatBattleEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [modalView, setModalView] = useState<'NONE' | 'GARAGE' | 'LEVELS'>('NONE');
  const statusRef = useRef(hud.status);
  const modalRef = useRef(modalView);
  const levelRef = useRef(hud.level);
  statusRef.current = hud.status;
  modalRef.current = modalView;
  levelRef.current = hud.level;

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const engine = new BoatBattleEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.startLoop();

    const resizeObserver = new ResizeObserver(() => {
      engine.resize();
    });
    resizeObserver.observe(container);

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'Tab'
      ) {
        e.preventDefault();
      }

      if (modalRef.current !== 'NONE') {
        if (e.code === 'Escape') {
          setModalView('NONE');
        }
        return;
      }

      const currentStatus = statusRef.current;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (currentStatus === 'PLAYING' || currentStatus === 'PAUSED') {
          engine.togglePause();
          return;
        }
      }

      if (e.code === 'Enter' && currentStatus === 'TITLE') {
        engine.startNewGame();
        return;
      }

      if (e.code === 'Space' && currentStatus === 'TITLE' && !e.repeat) {
        engine.startNewGame();
        return;
      }

      if ((e.code === 'KeyR' || e.code === 'Enter') && (currentStatus === 'VICTORY' || currentStatus === 'GAME_OVER')) {
        if (currentStatus === 'VICTORY' && e.code === 'Enter' && levelRef.current < MAX_LEVEL) {
          engine.startNextLevel();
        } else {
          engine.startNewGame();
        }
        return;
      }

      engine.handleKeyDown(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      engine.handleKeyUp(e.code);
    };

    const onBlur = () => {
      engine.clearInputs();
    };

    const onWindowMouseUp = () => {
      engine.setMouseFire(false);
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('mouseup', onWindowMouseUp);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('mouseup', onWindowMouseUp);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const healthPct = Math.max(0, Math.min(100, Math.round((hud.health / hud.maxHealth) * 100)));
  const hullState = healthPct > 60 ? 'INTACT' : healthPct > 30 ? 'DAMAGED' : 'CRITICAL';
  const hullBarColor =
    healthPct > 60 ? 'bg-sky-400' : healthPct > 30 ? 'bg-amber-400' : 'bg-rose-500';
  const accuracy = hud.shotsFired > 0 ? Math.round((hud.shotsHit / hud.shotsFired) * 100) : 0;

  const selectedLevelCfg = getLevelConfig(hud.level);
  const unlockedBoatsCount = BOAT_CATALOG.filter(
    (b) => b.unlockLevel <= hud.highestUnlockedLevel
  ).length;
  const newlyUnlockedBoat = BOAT_CATALOG.find((b) => b.unlockLevel === hud.level + 1);

  return (
    <main
      ref={containerRef}
      className="relative w-screen h-screen overflow-hidden bg-[#061b30] select-none"
    >
      {/* Isolated full-viewport game canvas */}
      <canvas
        ref={canvasRef}
        className="block w-full h-full cursor-crosshair"
        onContextMenu={(e) => e.preventDefault()}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          engineRef.current?.setPointerPosition(e.clientX - rect.left, e.clientY - rect.top);
        }}
        onMouseDown={(e) => {
          if (e.button === 2 || e.button === 0) {
            const rect = e.currentTarget.getBoundingClientRect();
            engineRef.current?.setPointerPosition(e.clientX - rect.left, e.clientY - rect.top);
            engineRef.current?.setMouseFire(true);
          }
        }}
        onMouseUp={() => {
          engineRef.current?.setMouseFire(false);
        }}
        onMouseLeave={() => {
          engineRef.current?.setMouseFire(false);
        }}
      />

      {/* TITLE SCREEN OVERLAY */}
      {hud.status === 'TITLE' && modalView === 'NONE' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 pointer-events-none">
          <div className="pointer-events-auto max-w-xl w-full flex flex-col items-center text-center bg-[#071a2e]/90 border border-sky-200/20 rounded-xl px-8 py-8 shadow-2xl">
            <svg
              width="62"
              height="62"
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
              className="mb-3"
            >
              <circle cx="32" cy="32" r="29" stroke="#38bdf8" strokeOpacity="0.35" strokeWidth="1.5" />
              <path
                d="M32 10L44 36L32 52L20 36L32 10Z"
                fill="#1e3a5f"
                stroke="#93c5fd"
                strokeWidth="2"
              />
              <path d="M32 15L38 35L32 45L26 35L32 15Z" fill="#e2e8f0" />
              <circle cx="32" cy="30" r="4.5" fill="#f59e0b" />
              <rect x="30.5" y="14" width="3" height="14" rx="1" fill="#334155" />
            </svg>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white mb-2">
              BOAT BATTLE
            </h1>
            <p className="text-sm text-sky-100/80 mb-5 max-w-md">
              50 escalating naval levels · Collect power-ups · Unlock 6 warboats in the Garage · Deploy 2 boats from Level 10.
            </p>

            <div className="text-xs sm:text-sm font-medium text-sky-200 mb-5 flex flex-wrap items-center justify-center gap-2 tabular-nums">
              <span>Level {hud.level} / {MAX_LEVEL}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedLevelCfg.totalEnemies} Enemy Boats</span>
              <span aria-hidden="true">·</span>
              <span className={selectedLevelCfg.dualBoatsAllowed ? 'text-amber-300 font-semibold' : ''}>
                {selectedLevelCfg.dualBoatsAllowed ? '2-Boat Fleet Active' : '1-Boat Mode (2 Boats at Lv 10)'}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 w-full">
              <button
                type="button"
                onClick={() => engineRef.current?.startNewGame()}
                className="inline-flex items-center justify-center gap-2.5 min-h-[46px] px-8 py-3 rounded-lg bg-amber-400 hover:bg-amber-300 active:translate-y-px text-slate-950 font-bold text-base tracking-wide transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                Start Level {hud.level}
              </button>

              <button
                type="button"
                onClick={() => setModalView('GARAGE')}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-100 font-semibold text-sm border border-sky-200/20 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Anchor className="w-4 h-4 text-amber-300" aria-hidden="true" />
                Garage ({unlockedBoatsCount}/{BOAT_CATALOG.length})
              </button>

              <button
                type="button"
                onClick={() => setModalView('LEVELS')}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-100 font-semibold text-sm border border-sky-200/20 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Grid3X3 className="w-4 h-4 text-sky-300" aria-hidden="true" />
                Levels ({hud.highestUnlockedLevel}/{MAX_LEVEL})
              </button>
            </div>

            <p className="mt-5 text-xs text-sky-200/85 font-medium tracking-wide">
              W/S Thrust · A/D Turn · Right-Click or Space Aim &amp; Fire · Q Swap Boat (Lv 10+)
            </p>

            <div className="mt-4 pt-4 border-t border-sky-200/15 w-full flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-md text-xs font-medium text-sky-100 bg-slate-900/70 hover:bg-slate-800 border border-sky-200/15 transition-colors cursor-pointer whitespace-nowrap"
              >
                {hud.muted ? (
                  <VolumeX className="w-4 h-4 text-rose-400" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4 text-sky-300" aria-hidden="true" />
                )}
                {hud.muted ? 'Sound Off' : 'Sound On'}
              </button>

              <a
                href="/boat-battle.html"
                download="boat-battle.html"
                className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-md text-xs font-medium text-sky-100 bg-slate-900/70 hover:bg-slate-800 border border-sky-200/15 transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4 text-amber-300" aria-hidden="true" />
                Download Single HTML
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE PLAY HUD */}
      {hud.status !== 'TITLE' && (
        <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
          <div className="flex items-start justify-between gap-3">
            {/* Top-Left: Active Boat Health, 2-Boat Fleet Status & Power-Ups */}
            <div className="flex flex-col gap-2">
              <div className="bg-[#071a2e]/88 border border-sky-200/20 rounded-lg px-3.5 py-2.5 min-w-[225px]">
                <div className="flex items-center justify-between gap-4 text-xs font-semibold text-sky-100 mb-1.5">
                  <span>HULL · {hullState}</span>
                  <span className="tabular-nums text-white">
                    {hud.health} / {hud.maxHealth}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-900 rounded-sm overflow-hidden border border-slate-700/80">
                  <div
                    className={`h-full ${hullBarColor} transition-[width] duration-150`}
                    style={{ width: `${healthPct}%` }}
                  />
                </div>
              </div>

              {hud.boats.length > 1 && (
                <div className="bg-[#071a2e]/88 border border-sky-200/20 rounded-lg px-3.5 py-2 flex flex-col gap-1.5 pointer-events-auto">
                  <div className="flex items-center justify-between gap-3 text-[11px] font-semibold text-sky-200/85">
                    <span>2-Boat Fleet</span>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.swapActiveBoat()}
                      className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 cursor-pointer whitespace-nowrap"
                    >
                      <Repeat className="w-3 h-3" aria-hidden="true" />
                      Swap (Q)
                    </button>
                  </div>
                  {hud.boats.map((b, idx) => (
                    <div key={`${b.id}-${idx}`} className="flex items-center justify-between gap-3 text-xs">
                      <span className={b.alive ? (b.isActive ? 'text-amber-300 font-semibold' : 'text-sky-100') : 'text-slate-500 line-through'}>
                        {idx === 0 ? '1.' : '2.'} {b.name}
                      </span>
                      <span className="tabular-nums text-sky-200/90">
                        {b.alive ? `${b.health} HP` : 'SUNK'}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {(hud.rapidFireRemaining > 0 || hud.speedBoostRemaining > 0) && (
                <div className="bg-[#071a2e]/88 border border-sky-200/20 rounded-lg px-3.5 py-2 flex flex-col gap-1 text-xs font-semibold">
                  {hud.rapidFireRemaining > 0 && (
                    <div className="flex items-center justify-between gap-4 text-amber-300">
                      <span>Rapid Fire</span>
                      <span className="tabular-nums">{hud.rapidFireRemaining.toFixed(1)}s</span>
                    </div>
                  )}
                  {hud.speedBoostRemaining > 0 && (
                    <div className="flex items-center justify-between gap-4 text-cyan-300">
                      <span>Speed Boost</span>
                      <span className="tabular-nums">{hud.speedBoostRemaining.toFixed(1)}s</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Top-Center: Level, Enemies & Score */}
            <div className="bg-[#071a2e]/88 border border-sky-200/20 rounded-lg px-4 py-2 flex items-center gap-4 sm:gap-5 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-sky-200/75 text-xs font-medium">Level</span>
                <span className="font-bold text-sky-300 tabular-nums text-base">
                  {hud.level} / {MAX_LEVEL}
                </span>
              </div>
              <span className="text-sky-200/25" aria-hidden="true">|</span>
              <div className="flex items-center gap-2">
                <span className="text-sky-200/75 text-xs font-medium">Enemies</span>
                <span className="font-bold text-rose-300 tabular-nums text-base">
                  {hud.enemiesRemaining}
                </span>
              </div>
              <span className="text-sky-200/25" aria-hidden="true">|</span>
              <div className="flex items-center gap-2">
                <span className="text-sky-200/75 text-xs font-medium">Score</span>
                <span className="font-bold text-amber-300 tabular-nums text-base">
                  {hud.score}
                </span>
              </div>
            </div>

            {/* Top-Right: Audio & Pause Controls */}
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                aria-label={hud.muted ? 'Unmute sound' : 'Mute sound'}
                className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] px-2.5 rounded-lg bg-[#071a2e]/88 hover:bg-slate-800 border border-sky-200/20 text-sky-100 transition-colors cursor-pointer"
              >
                {hud.muted ? (
                  <VolumeX className="w-4 h-4 text-rose-400" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4 text-sky-300" aria-hidden="true" />
                )}
              </button>

              {(hud.status === 'PLAYING' || hud.status === 'PAUSED') && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.togglePause()}
                  aria-label={hud.status === 'PAUSED' ? 'Resume game' : 'Pause game'}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-lg bg-[#071a2e]/88 hover:bg-slate-800 border border-sky-200/20 text-sky-100 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  {hud.status === 'PAUSED' ? (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      Resume
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      Pause
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Bottom-Center: Continuous Controls */}
          <div className="flex justify-center">
            <div className="bg-[#071a2e]/82 border border-sky-200/15 rounded-md px-4 py-1.5 text-[11px] sm:text-xs text-sky-100/90 font-medium tracking-wide whitespace-nowrap">
              W/S ↑/↓ Move · A/D ←/→ Turn · Right-Click or Space Fire
              {hud.dualBoatMode ? ' · Q Swap Boat' : ''} · Esc Pause
            </div>
          </div>
        </div>
      )}

      {/* PAUSE MODAL */}
      {hud.status === 'PAUSED' && modalView === 'NONE' && (
        <div className="absolute inset-0 flex items-center justify-center p-6 bg-slate-950/55">
          <div className="max-w-sm w-full bg-[#08192c] border border-sky-200/25 rounded-xl p-7 text-center shadow-2xl">
            <h2 className="text-2xl font-bold text-white mb-1.5">Level {hud.level} Paused</h2>
            <p className="text-sm text-sky-100/75 mb-6 tabular-nums">
              {hud.enemiesRemaining} enemy {hud.enemiesRemaining === 1 ? 'boat' : 'boats'} remaining · Score{' '}
              <span className="font-semibold text-amber-300">{hud.score}</span>
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                Resume
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => engineRef.current?.startNewGame()}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm border border-sky-200/20 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  Restart
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToTitle()}
                  className="inline-flex items-center justify-center min-h-[42px] px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-100 font-semibold text-sm border border-sky-200/20 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Main Menu
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY / GAME OVER MODAL */}
      {(hud.status === 'VICTORY' || hud.status === 'GAME_OVER') && modalView === 'NONE' && (
        <div className="absolute inset-0 flex items-center justify-center p-6 bg-slate-950/60">
          <div className="max-w-md w-full bg-[#08192c] border border-sky-200/25 rounded-xl p-8 text-center shadow-2xl">
            <h2
              className={`text-3xl font-extrabold tracking-tight mb-2 ${
                hud.status === 'VICTORY' ? 'text-amber-300' : 'text-rose-400'
              }`}
            >
              {hud.status === 'VICTORY'
                ? hud.level === MAX_LEVEL
                  ? 'CAMPAIGN VICTORY'
                  : `LEVEL ${hud.level} CLEARED`
                : 'GAME OVER'}
            </h2>
            <p className="text-sm text-sky-100/85 mb-4">
              {hud.status === 'VICTORY'
                ? hud.level === MAX_LEVEL
                  ? 'You conquered all 50 naval levels and defeated the armada.'
                  : 'All enemy boats destroyed. Ready for the next engagement.'
                : `Your fleet fell on Level ${hud.level}.`}
            </p>

            {hud.status === 'VICTORY' && (hud.level === 9 || newlyUnlockedBoat) && (
              <div className="mb-5 px-4 py-2.5 rounded-lg bg-amber-400/12 border border-amber-300/35 text-xs font-semibold text-amber-200">
                {hud.level === 9 && 'Level 10 Unlocked: 2-Boat Fleet Deployment Ready! '}
                {newlyUnlockedBoat && `New Boat Unlocked in Garage: ${newlyUnlockedBoat.name}`}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 mb-6 text-left bg-slate-900/70 border border-sky-200/15 rounded-lg p-4">
              <div>
                <div className="text-xs text-sky-200/70">Level Score</div>
                <div className="text-xl font-bold text-amber-300 tabular-nums">{hud.score}</div>
              </div>
              <div>
                <div className="text-xs text-sky-200/70">Enemies Sunk</div>
                <div className="text-xl font-bold text-white tabular-nums">
                  {hud.boatsSunk} / {hud.totalEnemies}
                </div>
              </div>
              <div>
                <div className="text-xs text-sky-200/70">Accuracy</div>
                <div className="text-lg font-semibold text-sky-200 tabular-nums">{accuracy}%</div>
              </div>
              <div>
                <div className="text-xs text-sky-200/70">Battle Time</div>
                <div className="text-lg font-semibold text-sky-200 tabular-nums">
                  {formatTime(hud.timeElapsed)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              {hud.status === 'VICTORY' && hud.level < MAX_LEVEL ? (
                <button
                  type="button"
                  onClick={() => engineRef.current?.startNextLevel()}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-7 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  Next Level ({hud.level + 1})
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => engineRef.current?.startNewGame()}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-7 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  Retry Level {hud.level}
                </button>
              )}

              <button
                type="button"
                onClick={() => setModalView('GARAGE')}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-100 font-semibold text-sm border border-sky-200/20 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Anchor className="w-4 h-4 text-amber-300" aria-hidden="true" />
                Garage
              </button>

              <button
                type="button"
                onClick={() => setModalView('LEVELS')}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-100 font-semibold text-sm border border-sky-200/20 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Grid3X3 className="w-4 h-4 text-sky-300" aria-hidden="true" />
                Levels
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GARAGE MODAL */}
      {modalView === 'GARAGE' && (
        <div className="absolute inset-0 flex items-center justify-center p-4 sm:p-6 bg-slate-950/75">
          <div className="max-w-4xl w-full max-h-[90vh] overflow-y-auto bg-[#08192c] border border-sky-200/25 rounded-xl p-6 sm:p-7 shadow-2xl">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h2 className="text-2xl font-extrabold text-white">Naval Garage</h2>
                <p className="text-xs sm:text-sm text-sky-100/75 mt-1">
                  Equip your Primary Warboat. From Level 10 upward, you deploy 2 boats into battle simultaneously.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalView('NONE')}
                aria-label="Close garage"
                className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-100 border border-sky-200/20 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {BOAT_CATALOG.map((spec) => {
                const unlocked = spec.unlockLevel <= hud.highestUnlockedLevel;
                const isPrimary = hud.primaryBoatId === spec.id;
                const isWingman = hud.wingmanBoatId === spec.id;
                const dualUnlocked = hud.highestUnlockedLevel >= 10;

                return (
                  <div
                    key={spec.id}
                    className={`rounded-lg border p-4 flex flex-col justify-between transition-colors ${
                      unlocked
                        ? isPrimary || isWingman
                          ? 'bg-slate-900/95 border-amber-300/45'
                          : 'bg-slate-900/65 border-sky-200/15'
                        : 'bg-slate-950/60 border-slate-800 opacity-75'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-sm font-bold text-white">{spec.name}</span>
                        <span className="text-[11px] font-medium text-sky-200/75 tabular-nums">
                          {unlocked ? 'Unlocked' : `Lv ${spec.unlockLevel}`}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3 mb-3 py-2 px-3 rounded bg-[#06192c] border border-sky-200/10">
                        <BoatPreviewSvg spec={spec} />
                        <div className="text-right text-xs text-sky-100/80">
                          <div>{spec.role}</div>
                          <div className="text-[11px] text-amber-300 font-semibold mt-0.5 tabular-nums">
                            {spec.barrels}x Cannon
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs mb-4 bg-slate-950/50 rounded p-2.5 border border-sky-200/10">
                        <div>
                          <div className="text-[11px] text-sky-200/65">Hull HP</div>
                          <div className="font-bold text-white tabular-nums">{spec.maxHealth}</div>
                        </div>
                        <div>
                          <div className="text-[11px] text-sky-200/65">Speed</div>
                          <div className="font-bold text-sky-300 tabular-nums">{spec.maxSpeed}</div>
                        </div>
                        <div>
                          <div className="text-[11px] text-sky-200/65">Salvo</div>
                          <div className="font-bold text-amber-300 tabular-nums">
                            {spec.damage * spec.barrels}
                          </div>
                        </div>
                      </div>
                    </div>

                    {unlocked ? (
                      <div className="flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={() => engineRef.current?.selectPrimaryBoat(spec.id)}
                          className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            isPrimary
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-slate-800 hover:bg-slate-700 text-sky-100 border border-sky-200/15'
                          }`}
                        >
                          {isPrimary ? 'Equipped · Boat 1 (Main)' : 'Select as Boat 1'}
                        </button>

                        <button
                          type="button"
                          disabled={!dualUnlocked}
                          onClick={() => engineRef.current?.selectWingmanBoat(spec.id)}
                          className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                            !dualUnlocked
                              ? 'bg-slate-900 text-slate-500 border border-slate-800 cursor-not-allowed'
                              : isWingman
                                ? 'bg-sky-400 text-slate-950 font-bold cursor-pointer'
                                : 'bg-slate-800 hover:bg-slate-700 text-sky-100 border border-sky-200/15 cursor-pointer'
                          }`}
                        >
                          {!dualUnlocked
                            ? 'Boat 2 Unlocks at Lv 10'
                            : isWingman
                              ? 'Equipped · Boat 2 (Escort)'
                              : 'Select as Boat 2'}
                        </button>
                      </div>
                    ) : (
                      <div className="min-h-[40px] flex items-center justify-center gap-1.5 rounded-md bg-slate-900/90 border border-slate-800 text-xs text-slate-400 font-medium">
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        Reach Level {spec.unlockLevel} to Unlock
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 50-LEVEL SELECT MODAL */}
      {modalView === 'LEVELS' && (
        <div className="absolute inset-0 flex items-center justify-center p-4 sm:p-6 bg-slate-950/75">
          <div className="max-w-3xl w-full max-h-[90vh] overflow-y-auto bg-[#08192c] border border-sky-200/25 rounded-xl p-6 sm:p-7 shadow-2xl">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h2 className="text-2xl font-extrabold text-white">Select Level (1 – 50)</h2>
                <p className="text-xs sm:text-sm text-sky-100/75 mt-1">
                  Enemy fleets grow larger every level. Levels 10–50 deploy your 2-boat fleet.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalView('NONE')}
                aria-label="Close level selector"
                className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-100 border border-sky-200/20 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
              {Array.from({ length: MAX_LEVEL }, (_, idx) => {
                const lv = idx + 1;
                const unlocked = lv <= hud.highestUnlockedLevel;
                const isSelected = lv === hud.level;
                const isDual = lv >= 10;

                return (
                  <button
                    key={lv}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      engineRef.current?.startNewGame(lv);
                      setModalView('NONE');
                    }}
                    className={`min-h-[48px] rounded-lg border flex flex-col items-center justify-center text-xs font-bold tabular-nums transition-colors ${
                      unlocked
                        ? isSelected
                          ? 'bg-amber-400 text-slate-950 border-amber-300 cursor-pointer'
                          : 'bg-slate-900 hover:bg-slate-800 text-white border-sky-200/20 cursor-pointer'
                        : 'bg-slate-950/60 text-slate-600 border-slate-800/80 cursor-not-allowed'
                    }`}
                  >
                    <span>{lv}</span>
                    <span
                      className={`text-[9px] font-medium ${
                        isSelected ? 'text-slate-900' : isDual ? 'text-sky-300/80' : 'text-slate-400/80'
                      }`}
                    >
                      {unlocked ? (isDual ? '2x' : '1x') : 'Lock'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
