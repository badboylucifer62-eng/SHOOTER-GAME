import React from 'react';
import { Award, Home, Play, RotateCcw, Skull } from 'lucide-react';
import { MAPS } from '../game/mapsData';
import { GameSettings, MissionSummary } from '../game/types';

interface PauseModalProps {
  settings: GameSettings;
  onUpdateSettings: (s: GameSettings) => void;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  settings,
  onUpdateSettings,
  onResume,
  onRestart,
  onMainMenu,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-md bg-[#0d1117] border border-white/15 rounded-lg p-6 space-y-5">
        <div>
          <div className="text-xs text-amber-400 font-medium mb-1">Mission Paused</div>
          <h2 className="font-display text-2xl font-bold text-white">Tactical Pause</h2>
        </div>

        <div className="space-y-4 border-y border-white/10 py-4">
          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1.5">
              <span>Mouse Sensitivity</span>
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

          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1.5">
              <span>Audio Volume</span>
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

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300">Mobile Touch Overlay</span>
            <button
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  mobileControls: settings.mobileControls === 'on' ? 'auto' : 'on',
                })
              }
              className="px-3 py-1 rounded bg-white/10 hover:bg-white/15 text-slate-200 font-medium cursor-pointer"
            >
              {settings.mobileControls === 'on' ? 'Always On' : 'Auto'}
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            onClick={onResume}
            className="w-full flex items-center justify-center gap-2 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-md transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Resume Mission
          </button>
          <button
            onClick={onRestart}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-white/5 hover:bg-white/10 border border-white/12 text-slate-200 font-medium text-sm rounded-md transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Restart Mission
          </button>
          <button
            onClick={onMainMenu}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-white/5 hover:bg-white/10 border border-white/12 text-slate-300 font-medium text-sm rounded-md transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Return to Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};

interface OutcomeModalProps {
  summary: MissionSummary;
  onNextMission: () => void;
  onRetry: () => void;
  onMainMenu: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  summary,
  onNextMission,
  onRetry,
  onMainMenu,
}) => {
  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}m ${String(s).padStart(2, '0')}s`;
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-lg bg-[#0d1117] border border-white/15 rounded-lg p-7 space-y-6">
        <div className="flex items-start gap-4">
          <div
            className={`p-3 rounded-md border ${
              summary.victory
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                : 'bg-red-500/15 border-red-500/40 text-red-400'
            }`}
          >
            {summary.victory ? <Award className="w-7 h-7" /> : <Skull className="w-7 h-7" />}
          </div>
          <div>
            <div className="text-xs text-slate-400 mb-1">{summary.mapName}</div>
            <h2 className="font-display text-3xl font-bold text-white">
              {summary.victory ? 'Mission Accomplished' : 'Operative Down'}
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              {summary.victory
                ? 'All hostile forces in the combat zone have been neutralized.'
                : 'You were overwhelmed by enemy fire. Regroup and retry the assault.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-y border-white/10 py-5">
          <div>
            <div className="text-xs text-slate-400">Final Score</div>
            <div className="font-mono-num text-2xl font-bold text-amber-400">
              {summary.score.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Eliminations</div>
            <div className="font-mono-num text-2xl font-bold text-white">
              {summary.kills} / {summary.totalEnemies}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Headshots</div>
            <div className="font-mono-num text-2xl font-bold text-white">{summary.headshots}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Accuracy</div>
            <div className="font-mono-num text-xl font-bold text-slate-200">
              {summary.accuracy}%
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Mission Time</div>
            <div className="font-mono-num text-xl font-bold text-slate-200">
              {formatTime(summary.elapsedSeconds)}
            </div>
          </div>
        </div>

        {summary.unlockedNextMap && (
          <div className="p-3.5 rounded-md bg-amber-500/12 border border-amber-500/35 text-sm text-amber-200">
            New Operation Unlocked:{' '}
            <span className="font-semibold text-white">
              {MAPS[summary.unlockedNextMap].name}
            </span>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          {summary.victory && summary.unlockedNextMap && (
            <button
              onClick={onNextMission}
              className="flex-1 flex items-center justify-center gap-2 py-3 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-md transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Next Mission
            </button>
          )}
          <button
            onClick={onRetry}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 font-semibold text-sm rounded-md transition-colors cursor-pointer ${
              summary.victory && summary.unlockedNextMap
                ? 'bg-white/8 hover:bg-white/15 border border-white/12 text-white'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            {summary.victory ? 'Replay Mission' : 'Retry Mission'}
          </button>
          <button
            onClick={onMainMenu}
            className="flex items-center justify-center gap-2 py-3 px-4 bg-white/5 hover:bg-white/10 border border-white/12 text-slate-300 font-medium text-sm rounded-md transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
