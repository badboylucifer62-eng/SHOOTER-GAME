import React, { useEffect, useRef } from 'react';
import { Crosshair, Heart, Pause, RotateCw, Shield } from 'lucide-react';
import { HudSnapshot } from '../game/types';
import { WEAPONS } from '../game/weaponsData';

interface GameHUDProps {
  hud: HudSnapshot;
  showMobileControls: boolean;
  onPause: () => void;
  onSwitchWeapon: (slot: number) => void;
  onRequestPointerLock: () => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchLook: (dx: number, dy: number) => void;
  onTouchShoot: (firing: boolean) => void;
  onToggleAim: () => void;
  onReload: () => void;
  onJump: () => void;
  onCrouch: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  showMobileControls,
  onPause,
  onSwitchWeapon,
  onRequestPointerLock,
  onTouchMove,
  onTouchLook,
  onTouchShoot,
  onToggleAim,
  onReload,
  onJump,
  onCrouch,
}) => {
  const radarRef = useRef<HTMLCanvasElement | null>(null);
  const joyOrigin = useRef<{ x: number; y: number } | null>(null);
  const lookLast = useRef<{ x: number; y: number } | null>(null);

  const activeState = hud.loadout[hud.activeSlot];
  const activeSpec = WEAPONS[activeState.id];
  const isSniperScoped = activeSpec.id === 'sniper_rifle' && hud.isAiming && !hud.isReloading;

  // Draw tactical radar mini-map
  useEffect(() => {
    const canvas = radarRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const half = size / 2;
    const radarRange = 46; // meters radius shown on radar
    const scale = half / radarRange;

    ctx.clearRect(0, 0, size, size);

    // Background & circular clip
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = 'rgba(11, 15, 21, 0.88)';
    ctx.fillRect(0, 0, size, size);

    // Concentric range rings
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    [half * 0.35, half * 0.7].forEach((r) => {
      ctx.beginPath();
      ctx.arc(half, half, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Rotate map relative to player yaw so forward is always UP
    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(hud.playerYaw);

    // Draw obstacles relative to player
    for (const obs of hud.minimapObstacles) {
      const rx = (obs.x - hud.playerX) * scale;
      const rz = (obs.z - hud.playerZ) * scale;
      const rw = obs.w * scale;
      const rd = obs.d * scale;
      if (Math.abs(rx) > size || Math.abs(rz) > size) continue;
      ctx.fillStyle =
        obs.kind === 'building'
          ? 'rgba(148, 163, 184, 0.38)'
          : obs.kind === 'vehicle'
          ? 'rgba(245, 158, 11, 0.35)'
          : 'rgba(100, 116, 139, 0.32)';
      ctx.fillRect(rx - rw / 2, rz - rd / 2, rw, rd);
    }

    // Draw enemies
    for (const enemy of hud.minimapEnemies) {
      const ex = (enemy.x - hud.playerX) * scale;
      const ez = (enemy.z - hud.playerZ) * scale;
      const dist = Math.hypot(ex, ez);
      const clampedScale = dist > half - 8 ? (half - 8) / dist : 1;
      ctx.beginPath();
      ctx.arc(ex * clampedScale, ez * clampedScale, enemy.alerted ? 4.2 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = enemy.alerted ? '#ef4444' : '#f59e0b';
      ctx.fill();
    }

    ctx.restore();

    // Player view cone + triangle at center
    ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    ctx.beginPath();
    ctx.moveTo(half, half);
    ctx.arc(half, half, half * 0.75, -Math.PI / 2 - 0.45, -Math.PI / 2 + 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.moveTo(half, half - 6);
    ctx.lineTo(half - 4.5, half + 5);
    ctx.lineTo(half + 4.5, half + 5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Outer ring border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.stroke();
  }, [hud]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const healthColor =
    hud.health > 60 ? 'bg-emerald-500' : hud.health > 30 ? 'bg-amber-500' : 'bg-red-500';

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none overflow-hidden">
      {/* Damage Red Vignette */}
      {hud.damageFlash > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(circle, transparent 48%, rgba(220, 38, 38, ${
              hud.damageFlash * 0.55
            }) 100%)`,
          }}
        />
      )}

      {/* Directional Damage Indicator */}
      {hud.damageFlash > 0.05 && hud.damageAngle !== null && (
        <div
          className="absolute left-1/2 top-1/2 w-44 h-44 -ml-22 -mt-22 pointer-events-none"
          style={{
            transform: `rotate(${hud.damageAngle}rad)`,
            opacity: hud.damageFlash,
          }}
        >
          <div className="mx-auto w-8 h-2 bg-red-500 rounded-sm shadow-[0_0_10px_rgba(239,68,68,0.85)]" />
        </div>
      )}

      {/* Sniper Scope Overlay */}
      {isSniperScoped && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className="absolute inset-0 bg-black/85" style={{
            maskImage: 'radial-gradient(circle 210px at center, transparent 98%, black 100%)',
            WebkitMaskImage: 'radial-gradient(circle 210px at center, transparent 98%, black 100%)',
          }} />
          <div className="relative w-[420px] h-[420px] rounded-full border-4 border-slate-900">
            <div className="absolute inset-x-0 top-1/2 h-[1px] bg-black/80" />
            <div className="absolute inset-y-0 left-1/2 w-[1px] bg-black/80" />
            <div className="absolute left-1/2 top-1/2 w-2 h-2 -ml-1 -mt-1 rounded-full bg-red-500" />
          </div>
        </div>
      )}

      {/* Center Dynamic Crosshair & Hitmarker */}
      {!isSniperScoped && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          {/* Crosshair ticks */}
          <div
            className="absolute left-1/2 -translate-x-1/2 w-0.5 h-2.5 bg-white/90 shadow"
            style={{ bottom: `${hud.crosshairSpread}px` }}
          />
          <div
            className="absolute left-1/2 -translate-x-1/2 w-0.5 h-2.5 bg-white/90 shadow"
            style={{ top: `${hud.crosshairSpread}px` }}
          />
          <div
            className="absolute top-1/2 -translate-y-1/2 h-0.5 w-2.5 bg-white/90 shadow"
            style={{ right: `${hud.crosshairSpread}px` }}
          />
          <div
            className="absolute top-1/2 -translate-y-1/2 h-0.5 w-2.5 bg-white/90 shadow"
            style={{ left: `${hud.crosshairSpread}px` }}
          />
          <div className="w-1 h-1 rounded-full bg-amber-400" />
        </div>
      )}

      {/* Hitmarker X */}
      {hud.hitMarkerType !== 'none' && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <svg
            viewBox="0 0 32 32"
            className={`w-7 h-7 ${
              hud.hitMarkerType === 'kill'
                ? 'text-red-500'
                : hud.hitMarkerType === 'headshot'
                ? 'text-amber-400'
                : 'text-white'
            }`}
            stroke="currentColor"
            strokeWidth="2.5"
          >
            <line x1="6" y1="6" x2="12" y2="12" />
            <line x1="26" y1="6" x2="20" y2="12" />
            <line x1="6" y1="26" x2="12" y2="20" />
            <line x1="26" y1="26" x2="20" y2="20" />
          </svg>
        </div>
      )}

      {/* Reload Progress Indicator */}
      {hud.isReloading && (
        <div className="absolute left-1/2 top-[58%] -translate-x-1/2 bg-[#0b0e12]/90 border border-white/15 rounded px-3 py-1.5 flex items-center gap-2.5">
          <RotateCw className="w-3.5 h-3.5 text-amber-400 animate-spin" />
          <div className="w-24 h-1.5 bg-white/15 rounded-sm overflow-hidden">
            <div
              className="h-full bg-amber-400"
              style={{ width: `${Math.round(hud.reloadProgress * 100)}%` }}
            />
          </div>
          <span className="text-[11px] font-mono-num text-slate-200">RELOADING</span>
        </div>
      )}

      {/* Pickup Notice */}
      {hud.pickupNotice && (
        <div className="absolute left-1/2 top-[24%] -translate-x-1/2 bg-[#0b0e12]/90 border border-emerald-500/40 rounded px-4 py-1.5 text-xs font-semibold text-emerald-400">
          {hud.pickupNotice}
        </div>
      )}

      {/* Top-Left: Mini-Map Radar & Pause */}
      <div className="absolute top-4 left-4 flex items-start gap-3">
        <div className="relative">
          <canvas ref={radarRef} width={132} height={132} className="w-[120px] h-[120px] sm:w-[132px] sm:h-[132px]" />
          <div className="text-[10px] text-slate-300 text-center mt-1 font-mono-num">
            RADAR · {hud.totalEnemies - hud.kills} ACTIVE
          </div>
        </div>
        <button
          onClick={onPause}
          className="pointer-events-auto p-2.5 rounded-md bg-[#0b0e12]/88 border border-white/15 hover:border-amber-400 text-slate-200 cursor-pointer"
          aria-label="Pause Game"
        >
          <Pause className="w-4 h-4" />
        </button>
      </div>

      {/* Top-Center: Mission Objective & Kill/Score Progress */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-[#0b0e12]/88 border border-white/12 rounded-md px-4 py-2 flex items-center gap-5 min-w-[260px]">
        <div className="text-center">
          <div className="text-[10px] text-slate-400">Eliminations</div>
          <div className="font-mono-num text-base font-bold text-white">
            {hud.kills} / {hud.totalEnemies}
          </div>
        </div>
        <div className="h-6 w-px bg-white/12" />
        <div className="text-center">
          <div className="text-[10px] text-slate-400">Score</div>
          <div className="font-mono-num text-base font-bold text-amber-400">{hud.score}</div>
        </div>
        <div className="h-6 w-px bg-white/12 hidden sm:block" />
        <div className="text-center hidden sm:block">
          <div className="text-[10px] text-slate-400">Time</div>
          <div className="font-mono-num text-base font-bold text-slate-200">
            {formatTime(hud.elapsedSeconds)}
          </div>
        </div>
      </div>

      {/* Desktop Pointer Lock Prompt (when unlocked during gameplay) */}
      {!showMobileControls && !hud.pointerLocked && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 pointer-events-auto">
          <button
            onClick={onRequestPointerLock}
            className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs shadow cursor-pointer"
          >
            Click Battlefield to Lock Mouse Look (or Drag to Aim)
          </button>
        </div>
      )}

      {/* Bottom-Left: Health & Stamina */}
      <div className="absolute bottom-4 left-4 bg-[#0b0e12]/88 border border-white/12 rounded-md p-3.5 w-60">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
            <Heart className="w-3.5 h-3.5 text-red-400" />
            <span>Health</span>
          </div>
          <span className="font-mono-num text-lg font-bold text-white">{hud.health}</span>
        </div>
        <div className="h-2.5 bg-white/10 rounded-sm overflow-hidden mb-2.5">
          <div
            className={`h-full transition-all duration-150 ${healthColor}`}
            style={{ width: `${Math.max(0, (hud.health / hud.maxHealth) * 100)}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
          <span className="flex items-center gap-1">
            <Shield className="w-3 h-3 text-sky-400" />
            Stamina {hud.isCrouching ? '· Crouched' : ''}
          </span>
          <span className="font-mono-num">{Math.round(hud.stamina)}%</span>
        </div>
        <div className="h-1 bg-white/10 rounded-sm overflow-hidden">
          <div
            className="h-full bg-sky-400"
            style={{ width: `${Math.max(0, hud.stamina)}%` }}
          />
        </div>
      </div>

      {/* Bottom-Right: Weapon & Ammo Counter */}
      <div className="absolute bottom-4 right-4 flex flex-col items-end gap-2">
        {/* Weapon Slot Bar */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          {hud.loadout.map((st, idx) => (
            <button
              key={idx}
              onClick={() => onSwitchWeapon(idx)}
              className={`px-2.5 py-1 rounded text-[11px] font-medium border cursor-pointer transition-colors ${
                hud.activeSlot === idx
                  ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                  : 'bg-[#0b0e12]/88 text-slate-300 border-white/12 hover:border-white/30'
              }`}
            >
              <span className="font-mono-num mr-1">{idx + 1}</span>
              {WEAPONS[st.id].codeName.split(' ')[0]}
            </button>
          ))}
        </div>

        {/* Active Ammo Card */}
        <div className="bg-[#0b0e12]/88 border border-white/12 rounded-md px-4 py-3 min-w-[200px] text-right">
          <div className="text-xs text-amber-400 font-medium">{activeSpec.name}</div>
          <div className="flex items-baseline justify-end gap-1.5 mt-0.5">
            <span
              className={`font-mono-num text-3xl font-bold ${
                activeState.mag === 0 ? 'text-red-400' : 'text-white'
              }`}
            >
              {activeState.mag}
            </span>
            <span className="font-mono-num text-sm text-slate-400">/ {activeState.reserve}</span>
          </div>
        </div>
      </div>

      {/* Responsive Mobile Touch Controls */}
      {showMobileControls && (
        <>
          {/* Left Virtual Movement Joystick */}
          <div
            className="pointer-events-auto absolute bottom-28 left-6 w-28 h-28 rounded-full bg-white/10 border border-white/25 flex items-center justify-center touch-none"
            onTouchStart={(e) => {
              const t = e.touches[0];
              joyOrigin.current = { x: t.clientX, y: t.clientY };
            }}
            onTouchMove={(e) => {
              if (!joyOrigin.current) return;
              const t = e.touches[0];
              const dx = (t.clientX - joyOrigin.current.x) / 42;
              const dy = (t.clientY - joyOrigin.current.y) / 42;
              const len = Math.hypot(dx, dy);
              const nx = len > 1 ? dx / len : dx;
              const ny = len > 1 ? dy / len : dy;
              onTouchMove(nx, ny);
            }}
            onTouchEnd={() => {
              joyOrigin.current = null;
              onTouchMove(0, 0);
            }}
          >
            <div className="w-10 h-10 rounded-full bg-amber-400/70 border border-white/40" />
          </div>

          {/* Right Look Pad */}
          <div
            className="pointer-events-auto absolute right-0 top-16 bottom-44 w-1/2 touch-none"
            onTouchStart={(e) => {
              const t = e.touches[0];
              lookLast.current = { x: t.clientX, y: t.clientY };
            }}
            onTouchMove={(e) => {
              if (!lookLast.current) return;
              const t = e.touches[0];
              onTouchLook((t.clientX - lookLast.current.x) * 1.4, (t.clientY - lookLast.current.y) * 1.4);
              lookLast.current = { x: t.clientX, y: t.clientY };
            }}
            onTouchEnd={() => {
              lookLast.current = null;
            }}
          />

          {/* Action Buttons */}
          <div className="pointer-events-auto absolute bottom-28 right-6 flex items-center gap-3">
            <div className="flex flex-col gap-2">
              <button
                onClick={onReload}
                className="w-12 h-12 rounded-full bg-[#0b0e12]/88 border border-white/20 text-xs font-bold text-white"
              >
                R
              </button>
              <button
                onClick={onCrouch}
                className={`w-12 h-12 rounded-full border text-xs font-bold ${
                  hud.isCrouching
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-[#0b0e12]/88 border-white/20 text-white'
                }`}
              >
                C
              </button>
            </div>
            <div className="flex flex-col gap-2">
              <button
                onClick={onToggleAim}
                className={`w-12 h-12 rounded-full border flex items-center justify-center ${
                  hud.isAiming
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-[#0b0e12]/88 border-white/20 text-white'
                }`}
              >
                <Crosshair className="w-5 h-5" />
              </button>
              <button
                onClick={onJump}
                className="w-12 h-12 rounded-full bg-[#0b0e12]/88 border border-white/20 text-[11px] font-bold text-white"
              >
                JUMP
              </button>
            </div>
            <button
              onTouchStart={() => onTouchShoot(true)}
              onTouchEnd={() => onTouchShoot(false)}
              onMouseDown={() => onTouchShoot(true)}
              onMouseUp={() => onTouchShoot(false)}
              className="w-16 h-16 rounded-full bg-red-600/90 active:bg-red-500 border-2 border-red-300 text-xs font-bold text-white shadow-lg"
            >
              FIRE
            </button>
          </div>
        </>
      )}
    </div>
  );
};
