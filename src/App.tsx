import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { MainMenu } from './components/MainMenu';
import { OutcomeModal, PauseModal } from './components/Overlays';
import { MAP_ORDER, MAPS } from './game/mapsData';
import {
  GameScreen,
  GameSettings,
  HudSnapshot,
  MapId,
  MissionSummary,
  PlayerProgress,
  WeaponId,
} from './game/types';
import { WarzoneEngine } from './game/WarzoneEngine';
import { DEFAULT_LOADOUT } from './game/weaponsData';

const STORAGE_PROGRESS_KEY = 'warzone_strike_progress_v1';
const STORAGE_SETTINGS_KEY = 'warzone_strike_settings_v1';
const STORAGE_LOADOUT_KEY = 'warzone_strike_loadout_v1';

const DEFAULT_SETTINGS: GameSettings = {
  sensitivity: 1.0,
  volume: 0.7,
  invertY: false,
  shadows: true,
  mobileControls: 'auto',
};

const DEFAULT_PROGRESS: PlayerProgress = {
  unlockedMaps: ['training_ground'],
  bestScores: {
    training_ground: 0,
    abandoned_city: 0,
    desert_base: 0,
  },
  totalKills: 0,
  missionsCompleted: 0,
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<WarzoneEngine | null>(null);

  const [screen, setScreen] = useState<GameScreen>('menu');
  const [selectedMap, setSelectedMap] = useState<MapId>('training_ground');
  const [loadout, setLoadout] = useState<[WeaponId, WeaponId, WeaponId]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_LOADOUT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === 3) {
          return parsed as [WeaponId, WeaponId, WeaponId];
        }
      }
    } catch {
      // ignore
    }
    return [...DEFAULT_LOADOUT];
  });
  const [settings, setSettings] = useState<GameSettings>(() =>
    loadJson(STORAGE_SETTINGS_KEY, DEFAULT_SETTINGS)
  );
  const [progress, setProgress] = useState<PlayerProgress>(() =>
    loadJson(STORAGE_PROGRESS_KEY, DEFAULT_PROGRESS)
  );

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [summary, setSummary] = useState<MissionSummary | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
  }, []);

  const progressRef = useRef(progress);
  progressRef.current = progress;

  const handleMissionEnd = useCallback((result: MissionSummary) => {
    const current = progressRef.current;
    const nextUnlocked = [...current.unlockedMaps];
    let unlockedNextMap: MapId | null = null;

    if (result.victory) {
      const idx = MAP_ORDER.indexOf(result.mapId);
      if (idx !== -1 && idx + 1 < MAP_ORDER.length) {
        const candidate = MAP_ORDER[idx + 1];
        if (!nextUnlocked.includes(candidate)) {
          nextUnlocked.push(candidate);
        }
        unlockedNextMap = candidate;
      }
    }

    const updated: PlayerProgress = {
      unlockedMaps: nextUnlocked,
      bestScores: {
        ...current.bestScores,
        [result.mapId]: Math.max(current.bestScores[result.mapId] || 0, result.score),
      },
      totalKills: current.totalKills + result.kills,
      missionsCompleted: current.missionsCompleted + (result.victory ? 1 : 0),
    };

    setProgress(updated);
    localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(updated));
    setSummary({ ...result, unlockedNextMap });
    setScreen(result.victory ? 'victory' : 'gameover');
  }, []);

  useEffect(() => {
    if (!mountRef.current) return;

    const engine = new WarzoneEngine(mountRef.current, settings, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onMissionEnd: handleMissionEnd,
      onPauseRequested: () => {
        engine.setPaused(true);
        setScreen('paused');
      },
      onContextLost: () => setContextLost(true),
    });

    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Mount WebGL canvas once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handleMissionEnd]);

  const handleSelectMap = (mapId: MapId) => {
    setSelectedMap(mapId);
    engineRef.current?.setMenuPreviewMap(mapId);
  };

  const handleUpdateLoadout = (slot: number, weaponId: WeaponId) => {
    const next = [...loadout] as [WeaponId, WeaponId, WeaponId];
    next[slot] = weaponId;
    setLoadout(next);
    localStorage.setItem(STORAGE_LOADOUT_KEY, JSON.stringify(next));
  };

  const handleUpdateSettings = (next: GameSettings) => {
    setSettings(next);
    localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(next));
    engineRef.current?.updateSettings(next);
  };

  const handleUnlockAll = () => {
    const updated: PlayerProgress = {
      ...progress,
      unlockedMaps: [...MAP_ORDER],
    };
    setProgress(updated);
    localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(updated));
  };

  const handleResetProgress = () => {
    setProgress(DEFAULT_PROGRESS);
    setSelectedMap('training_ground');
    engineRef.current?.setMenuPreviewMap('training_ground');
    localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(DEFAULT_PROGRESS));
  };

  const startMission = (mapId: MapId) => {
    setSummary(null);
    setSelectedMap(mapId);
    setScreen('playing');
    engineRef.current?.startMission(mapId, loadout);
  };

  const handlePause = () => {
    engineRef.current?.setPaused(true);
    setScreen('paused');
  };

  const handleResume = () => {
    setScreen('playing');
    engineRef.current?.setPaused(false);
  };

  const handleReturnMenu = () => {
    setSummary(null);
    setScreen('menu');
    engineRef.current?.returnToMenu();
  };

  const showMobileControls =
    settings.mobileControls === 'on' || (settings.mobileControls === 'auto' && isTouchDevice);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#090c10]">
      {/* Isolated WebGL Mount Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090c10] p-6 text-center">
          <div className="max-w-md border border-white/15 rounded-lg p-6 bg-[#0d1117]">
            <h2 className="font-display text-xl font-bold text-white mb-2">
              Graphics Context Interrupted
            </h2>
            <p className="text-sm text-slate-300 mb-4">
              Your browser suspended the 3D WebGL context. Reload the page to restore the battlefield.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-amber-500 text-slate-950 font-semibold text-sm rounded-md cursor-pointer"
            >
              Reload Game
            </button>
          </div>
        </div>
      )}

      {screen === 'menu' && (
        <MainMenu
          selectedMap={selectedMap}
          onSelectMap={handleSelectMap}
          loadout={loadout}
          onUpdateLoadout={handleUpdateLoadout}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          progress={progress}
          onUnlockAll={handleUnlockAll}
          onResetProgress={handleResetProgress}
          onStartGame={() => startMission(selectedMap)}
        />
      )}

      {(screen === 'playing' || screen === 'paused') && hud && (
        <GameHUD
          hud={hud}
          showMobileControls={showMobileControls}
          onPause={handlePause}
          onSwitchWeapon={(slot) => engineRef.current?.switchWeaponSlot(slot)}
          onRequestPointerLock={() => engineRef.current?.requestPointerLock()}
          onTouchMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
          onTouchLook={(dx, dy) => engineRef.current?.applyLookDelta(dx, dy)}
          onTouchShoot={(firing) => engineRef.current?.setTouchShoot(firing)}
          onToggleAim={() => engineRef.current?.toggleAim()}
          onReload={() => engineRef.current?.triggerReload()}
          onJump={() => engineRef.current?.triggerJump()}
          onCrouch={() => engineRef.current?.toggleCrouch()}
        />
      )}

      {screen === 'paused' && (
        <PauseModal
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onResume={handleResume}
          onRestart={() => startMission(selectedMap)}
          onMainMenu={handleReturnMenu}
        />
      )}

      {(screen === 'victory' || screen === 'gameover') && summary && (
        <OutcomeModal
          summary={summary}
          onNextMission={() => {
            if (summary.unlockedNextMap && MAPS[summary.unlockedNextMap]) {
              startMission(summary.unlockedNextMap);
            }
          }}
          onRetry={() => startMission(summary.mapId)}
          onMainMenu={handleReturnMenu}
        />
      )}
    </div>
  );
}
