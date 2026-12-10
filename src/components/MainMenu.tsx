import React, { useState } from 'react';
import {
  Crosshair,
  Lock,
  Play,
  RotateCcw,
  Shield,
  Sliders,
  Target,
  Trophy,
  Unlock,
} from 'lucide-react';
import { MAP_ORDER, MAPS } from '../game/mapsData';
import { GameSettings, MapId, PlayerProgress, WeaponId } from '../game/types';
import { WEAPON_LIST, WEAPONS } from '../game/weaponsData';

type MenuTab = 'deploy' | 'missions' | 'armory' | 'settings';

interface MainMenuProps {
  selectedMap: MapId;
  onSelectMap: (mapId: MapId) => void;
  loadout: [WeaponId, WeaponId, WeaponId];
  onUpdateLoadout: (slot: number, weaponId: WeaponId) => void;
  settings: GameSettings;
  onUpdateSettings: (settings: GameSettings) => void;
  progress: PlayerProgress;
  onUnlockAll: () => void;
  onResetProgress: () => void;
  onStartGame: () => void;
}

function WeaponSilhouette({ id }: { id: WeaponId }) {
  if (id === 'sniper_rifle') {
    return (
      <svg viewBox="0 0 180 48" className="w-36 h-10 text-slate-200" fill="currentColor">
        <rect x="8" y="21" width="38" height="12" rx="2" />
        <rect x="46" y="19" width="54" height="10" rx="1" />
        <rect x="100" y="21" width="68" height="4" />
        <rect x="164" y="19" width="10" height="8" rx="1" />
        <rect x="54" y="9" width="44" height="7" rx="2" className="text-amber-400" />
        <rect x="66" y="16" width="5" height="4" />
        <rect x="84" y="16" width="5" height="4" />
        <rect x="64" y="29" width="14" height="10" rx="1" />
        <rect x="46" y="29" width="8" height="13" transform="rotate(14 46 29)" />
      </svg>
    );
  }
  if (id === 'shotgun') {
    return (
      <svg viewBox="0 0 180 48" className="w-36 h-10 text-slate-200" fill="currentColor">
        <path d="M10 26 L44 20 L48 31 L14 38 Z" className="text-amber-700" />
        <rect x="44" y="18" width="46" height="12" rx="1" />
        <rect x="90" y="18" width="76" height="5" />
        <rect x="90" y="25" width="66" height="4" />
        <rect x="104" y="24" width="28" height="8" rx="2" className="text-amber-700" />
      </svg>
    );
  }
  if (id === 'smg') {
    return (
      <svg viewBox="0 0 180 48" className="w-36 h-10 text-slate-200" fill="currentColor">
        <rect x="34" y="16" width="56" height="14" rx="2" />
        <rect x="90" y="18" width="24" height="9" />
        <rect x="114" y="17" width="34" height="10" rx="2" className="text-slate-400" />
        <rect x="56" y="9" width="18" height="6" rx="1" className="text-amber-400" />
        <rect x="44" y="30" width="10" height="14" transform="rotate(14 44 30)" />
        <rect x="74" y="30" width="9" height="16" transform="rotate(-10 74 30)" />
      </svg>
    );
  }
  if (id === 'pistol') {
    return (
      <svg viewBox="0 0 180 48" className="w-36 h-10 text-slate-200" fill="currentColor">
        <rect x="58" y="13" width="60" height="10" rx="1" />
        <rect x="60" y="23" width="48" height="5" />
        <rect x="62" y="28" width="14" height="16" transform="rotate(14 62 28)" />
        <rect x="112" y="10" width="4" height="4" className="text-amber-400" />
      </svg>
    );
  }
  // Assault Rifle
  return (
    <svg viewBox="0 0 180 48" className="w-36 h-10 text-slate-200" fill="currentColor">
      <rect x="14" y="18" width="32" height="12" rx="2" className="text-stone-400" />
      <rect x="46" y="17" width="46" height="12" rx="1" />
      <rect x="92" y="18" width="38" height="10" rx="1" />
      <rect x="130" y="20" width="36" height="4" />
      <rect x="62" y="10" width="18" height="6" rx="1" className="text-amber-400" />
      <rect x="52" y="29" width="10" height="14" transform="rotate(15 52 29)" className="text-stone-400" />
      <rect x="76" y="29" width="11" height="16" transform="rotate(-14 76 29)" />
    </svg>
  );
}

export const MainMenu: React.FC<MainMenuProps> = ({
  selectedMap,
  onSelectMap,
  loadout,
  onUpdateLoadout,
  settings,
  onUpdateSettings,
  progress,
  onUnlockAll,
  onResetProgress,
  onStartGame,
}) => {
  const [activeTab, setActiveTab] = useState<MenuTab>('deploy');
  const [inspectWeapon, setInspectWeapon] = useState<WeaponId>(loadout[0]);
  const [activeAssignSlot, setActiveAssignSlot] = useState<number>(0);

  const mapDef = MAPS[selectedMap];
  const inspectedSpec = WEAPONS[inspectWeapon];

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between bg-gradient-to-b from-[#090c10]/85 via-[#090c10]/55 to-[#090c10]/90 text-slate-100">
      {/* Top Bar Contract: Brand — Navigation Links — 1 Primary Action */}
      <header className="flex items-center justify-between gap-8 px-6 lg:px-10 py-4 border-b border-white/10 bg-[#0b0e12]/90">
        <div className="font-display text-xl lg:text-2xl font-bold tracking-wider text-white whitespace-nowrap shrink-0">
          WARZONE STRIKE
        </div>

        <nav className="flex items-center gap-5 lg:gap-7 text-sm font-medium">
          {(
            [
              ['deploy', 'Overview'],
              ['missions', 'Missions'],
              ['armory', 'Armory'],
              ['settings', 'Settings'],
            ] as [MenuTab, string][]
          ).map(([tabId, label]) => (
            <button
              key={tabId}
              onClick={() => setActiveTab(tabId)}
              className={`py-1.5 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                activeTab === tabId
                  ? 'text-amber-400 border-amber-400'
                  : 'text-slate-300 border-transparent hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="shrink-0">
          <button
            onClick={onStartGame}
            className="flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Start Game
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto px-6 lg:px-10 py-6 flex items-center justify-center">
        {activeTab === 'deploy' && (
          <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Mission Focal Panel */}
            <section className="lg:col-span-7 bg-[#0d1117]/92 border border-white/10 rounded-lg p-6 lg:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs text-amber-400 font-medium mb-2">
                  <span>{mapDef.difficulty} Operation</span>
                  <span aria-hidden="true">·</span>
                  <span>{mapDef.subtitle}</span>
                </div>
                <h1 className="font-display text-3xl lg:text-5xl font-bold text-white tracking-tight mb-4 [text-wrap:balance]">
                  {mapDef.name}
                </h1>
                <p className="text-slate-300 text-sm lg:text-base leading-relaxed max-w-2xl mb-6">
                  {mapDef.briefing}
                </p>

                <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-5 mb-6">
                  <div>
                    <div className="text-xs text-slate-400 mb-1">Hostile Forces</div>
                    <div className="font-mono-num text-xl font-bold text-white">
                      {mapDef.enemies.length} Units
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 mb-1">Best Score</div>
                    <div className="font-mono-num text-xl font-bold text-amber-400">
                      {progress.bestScores[selectedMap] > 0
                        ? progress.bestScores[selectedMap].toLocaleString()
                        : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 mb-1">Career Kills</div>
                    <div className="font-mono-num text-xl font-bold text-white">
                      {progress.totalKills}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={onStartGame}
                  className="flex items-center gap-2.5 px-7 py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-md transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Start Mission
                </button>
                <button
                  onClick={() => setActiveTab('missions')}
                  className="px-5 py-3.5 bg-white/5 hover:bg-white/10 border border-white/12 text-slate-200 font-medium text-sm rounded-md transition-colors cursor-pointer"
                >
                  Change Map
                </button>
                <button
                  onClick={() => setActiveTab('armory')}
                  className="px-5 py-3.5 bg-white/5 hover:bg-white/10 border border-white/12 text-slate-200 font-medium text-sm rounded-md transition-colors cursor-pointer"
                >
                  Customize Weapons
                </button>
              </div>
            </section>

            {/* Active Loadout & Controls Summary */}
            <aside className="lg:col-span-5 bg-[#0d1117]/92 border border-white/10 rounded-lg p-6 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-lg font-bold text-white">Equipped Loadout</h2>
                  <button
                    onClick={() => setActiveTab('armory')}
                    className="text-xs text-amber-400 hover:text-amber-300 font-medium cursor-pointer"
                  >
                    Edit Slots
                  </button>
                </div>

                <div className="space-y-3">
                  {loadout.map((wId, idx) => {
                    const w = WEAPONS[wId];
                    return (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-3 p-3 rounded-md bg-white/[0.03] border border-white/8"
                      >
                        <div className="min-w-0">
                          <div className="text-xs text-slate-400">
                            Slot {idx + 1} · {w.codeName}
                          </div>
                          <div className="text-sm font-semibold text-white truncate">{w.name}</div>
                        </div>
                        <WeaponSilhouette id={wId} />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-white/10 pt-4">
                <h3 className="text-xs font-semibold text-slate-300 mb-2.5">Field Controls</h3>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-slate-400">
                  <div>
                    <span className="text-slate-200 font-mono-num">WASD</span> Move
                  </div>
                  <div>
                    <span className="text-slate-200 font-mono-num">Mouse</span> Aim & Look
                  </div>
                  <div>
                    <span className="text-slate-200 font-mono-num">LMB / RMB</span> Fire / Sight
                  </div>
                  <div>
                    <span className="text-slate-200 font-mono-num">R / 1-3</span> Reload / Switch
                  </div>
                  <div>
                    <span className="text-slate-200 font-mono-num">Shift / C</span> Sprint / Crouch
                  </div>
                  <div>
                    <span className="text-slate-200 font-mono-num">Space / Esc</span> Jump / Pause
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}

        {activeTab === 'missions' && (
          <div className="w-full max-w-6xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl lg:text-3xl font-bold text-white">
                  Mission Selection
                </h2>
                <p className="text-sm text-slate-400">
                  Complete each operation to unlock the next combat zone.
                </p>
              </div>
              {progress.unlockedMaps.length < 3 && (
                <button
                  onClick={onUnlockAll}
                  className="flex items-center gap-2 px-4 py-2 text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/12 text-slate-200 rounded-md transition-colors cursor-pointer"
                >
                  <Unlock className="w-3.5 h-3.5 text-amber-400" />
                  Unlock All Maps
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {MAP_ORDER.map((mId, index) => {
                const map = MAPS[mId];
                const isUnlocked = progress.unlockedMaps.includes(mId);
                const isSelected = selectedMap === mId;
                const best = progress.bestScores[mId] || 0;

                return (
                  <div
                    key={mId}
                    onClick={() => {
                      if (isUnlocked) onSelectMap(mId);
                    }}
                    className={`rounded-lg border p-5 flex flex-col justify-between transition-colors ${
                      !isUnlocked
                        ? 'bg-[#0d1117]/75 border-white/8 opacity-70 cursor-not-allowed'
                        : isSelected
                        ? 'bg-[#121822]/95 border-amber-500 cursor-pointer'
                        : 'bg-[#0d1117]/90 border-white/10 hover:border-white/25 cursor-pointer'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs mb-2">
                        <span className="text-amber-400 font-medium">
                          0{index + 1}. {map.difficulty}
                        </span>
                        <span className="text-slate-400 font-mono-num">
                          {map.enemies.length} Hostiles
                        </span>
                      </div>

                      <h3 className="font-display text-xl font-bold text-white mb-2">
                        {map.name}
                      </h3>
                      <p className="text-xs text-slate-400 mb-3">{map.subtitle}</p>
                      <p className="text-sm text-slate-300 leading-relaxed mb-5">{map.briefing}</p>
                    </div>

                    <div className="border-t border-white/10 pt-4 flex items-center justify-between gap-3">
                      {isUnlocked ? (
                        <>
                          <div className="text-xs text-slate-400">
                            Best:{' '}
                            <span className="font-mono-num text-slate-200 font-semibold">
                              {best > 0 ? best.toLocaleString() : 'Not Cleared'}
                            </span>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectMap(mId);
                              onStartGame();
                            }}
                            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                                : 'bg-white/10 text-white hover:bg-white/20'
                            }`}
                          >
                            {isSelected ? 'Deploy Now' : 'Select & Play'}
                          </button>
                        </>
                      ) : (
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <Lock className="w-3.5 h-3.5 text-slate-500" />
                          <span>Clear previous mission to unlock</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'armory' && (
          <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Weapon List */}
            <div className="lg:col-span-5 bg-[#0d1117]/92 border border-white/10 rounded-lg p-5 space-y-4">
              <div>
                <h2 className="font-display text-xl font-bold text-white">Weapon Selection</h2>
                <p className="text-xs text-slate-400">
                  Choose a slot below, then select any of the 5 tactical weapons.
                </p>
              </div>

              {/* Target Slot Selector */}
              <div className="grid grid-cols-3 gap-2">
                {loadout.map((wId, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveAssignSlot(idx)}
                    className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                      activeAssignSlot === idx
                        ? 'bg-amber-500/15 border-amber-500 text-white'
                        : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="text-[11px] text-slate-400 font-mono-num">Slot {idx + 1}</div>
                    <div className="text-xs font-semibold truncate">{WEAPONS[wId].name}</div>
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                {WEAPON_LIST.map((w) => {
                  const equippedSlot = loadout.indexOf(w.id);
                  const isInspecting = inspectWeapon === w.id;
                  return (
                    <div
                      key={w.id}
                      onClick={() => setInspectWeapon(w.id)}
                      className={`p-3.5 rounded-md border flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isInspecting
                          ? 'bg-white/10 border-amber-500/80'
                          : 'bg-white/[0.02] border-white/8 hover:border-white/20'
                      }`}
                    >
                      <div>
                        <div className="text-xs text-slate-400">
                          {w.codeName}
                          {equippedSlot !== -1 && (
                            <span className="text-amber-400 font-medium">
                              {' '}
                              · Equipped Slot {equippedSlot + 1}
                            </span>
                          )}
                        </div>
                        <div className="text-sm font-semibold text-white">{w.name}</div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setInspectWeapon(w.id);
                          onUpdateLoadout(activeAssignSlot, w.id);
                        }}
                        className="px-3 py-1.5 text-xs font-semibold rounded bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shrink-0 cursor-pointer"
                      >
                        Equip Slot {activeAssignSlot + 1}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Inspected Weapon Specifications */}
            <div className="lg:col-span-7 bg-[#0d1117]/92 border border-white/10 rounded-lg p-6 lg:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4 mb-2">
                  <span className="text-xs text-amber-400 font-medium">
                    {inspectedSpec.category} · {inspectedSpec.codeName}
                  </span>
                  <span className="text-xs text-slate-400 font-mono-num">
                    {inspectedSpec.magazineSize} / {inspectedSpec.maxReserve} Ammo
                  </span>
                </div>
                <h3 className="font-display text-3xl font-bold text-white mb-3">
                  {inspectedSpec.name}
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed mb-6">
                  {inspectedSpec.description}
                </p>

                <div className="bg-[#090c10] border border-white/10 rounded-md p-6 flex items-center justify-center mb-6">
                  <div className="scale-125">
                    <WeaponSilhouette id={inspectedSpec.id} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(
                    [
                      ['Damage', inspectedSpec.stats.damage],
                      ['Fire Rate', inspectedSpec.stats.fireRate],
                      ['Accuracy', inspectedSpec.stats.accuracy],
                      ['Mobility', inspectedSpec.stats.mobility],
                    ] as [string, number][]
                  ).map(([label, val]) => (
                    <div key={label}>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-slate-300">{label}</span>
                        <span className="font-mono-num text-amber-400 font-semibold">{val}</span>
                      </div>
                      <div className="h-2 bg-white/10 rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-amber-500 transition-all duration-200"
                          style={{ width: `${val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-white/10 pt-5 mt-6 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-400">
                  Fire Mode:{' '}
                  <span className="text-slate-200 font-medium">
                    {inspectedSpec.automatic ? 'Full-Auto' : 'Semi-Auto / Bolt'}
                  </span>{' '}
                  · Reload:{' '}
                  <span className="text-slate-200 font-mono-num">
                    {(inspectedSpec.reloadTimeMs / 1000).toFixed(1)}s
                  </span>
                </div>
                <button
                  onClick={onStartGame}
                  className="flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded-md transition-colors cursor-pointer"
                >
                  <Crosshair className="w-4 h-4" />
                  Deploy with Loadout
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="w-full max-w-2xl bg-[#0d1117]/92 border border-white/10 rounded-lg p-6 lg:p-8 space-y-6">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <Sliders className="w-5 h-5 text-amber-400" />
              <div>
                <h2 className="font-display text-2xl font-bold text-white">Game Settings</h2>
                <p className="text-xs text-slate-400">
                  Adjust controls, audio, graphics, and touch interface options.
                </p>
              </div>
            </div>

            <div className="space-y-5">
              {/* Mouse Sensitivity */}
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-slate-200 font-medium">Mouse Sensitivity</span>
                  <span className="font-mono-num text-amber-400">
                    {settings.sensitivity.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={2.5}
                  step={0.1}
                  value={settings.sensitivity}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, sensitivity: parseFloat(e.target.value) })
                  }
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              {/* Master Audio */}
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-slate-200 font-medium">Master Audio Volume</span>
                  <span className="font-mono-num text-amber-400">
                    {Math.round(settings.volume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.volume}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, volume: parseFloat(e.target.value) })
                  }
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              {/* Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <button
                  onClick={() => onUpdateSettings({ ...settings, invertY: !settings.invertY })}
                  className="flex items-center justify-between p-3.5 rounded-md border border-white/10 bg-white/[0.03] hover:border-white/25 cursor-pointer"
                >
                  <span className="text-sm text-slate-200">Invert Y-Axis</span>
                  <span
                    className={`text-xs font-mono-num font-semibold ${
                      settings.invertY ? 'text-amber-400' : 'text-slate-400'
                    }`}
                  >
                    {settings.invertY ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  onClick={() => onUpdateSettings({ ...settings, shadows: !settings.shadows })}
                  className="flex items-center justify-between p-3.5 rounded-md border border-white/10 bg-white/[0.03] hover:border-white/25 cursor-pointer"
                >
                  <span className="text-sm text-slate-200">Dynamic Shadows</span>
                  <span
                    className={`text-xs font-mono-num font-semibold ${
                      settings.shadows ? 'text-amber-400' : 'text-slate-400'
                    }`}
                  >
                    {settings.shadows ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>

              {/* Mobile Touch Controls Mode */}
              <div>
                <div className="text-sm text-slate-200 font-medium mb-2">
                  Mobile Touch Controls
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['auto', 'on', 'off'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => onUpdateSettings({ ...settings, mobileControls: mode })}
                      className={`py-2 text-xs font-semibold rounded-md border capitalize transition-colors cursor-pointer ${
                        settings.mobileControls === mode
                          ? 'bg-amber-500 text-slate-950 border-amber-500'
                          : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {/* Progression Actions */}
              <div className="border-t border-white/10 pt-4 flex flex-wrap items-center justify-between gap-3">
                <button
                  onClick={onUnlockAll}
                  className="flex items-center gap-2 px-4 py-2 text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/12 text-slate-200 rounded-md cursor-pointer"
                >
                  <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  Unlock All Missions
                </button>
                <button
                  onClick={onResetProgress}
                  className="flex items-center gap-2 px-4 py-2 text-xs font-medium bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 rounded-md cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Career Progress
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="px-6 lg:px-10 py-3 border-t border-white/10 bg-[#0b0e12]/90 flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <Shield className="w-3.5 h-3.5 text-amber-400" />
          <span>3D Tactical First-Person Shooter</span>
        </div>
        <div className="flex items-center gap-2">
          <Target className="w-3.5 h-3.5 text-slate-400" />
          <span>Missions Cleared: {progress.missionsCompleted}</span>
        </div>
      </footer>
    </div>
  );
};
