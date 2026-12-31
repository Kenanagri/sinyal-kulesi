import React from 'react';
import { BatteryCharging, Fan, Radio, Zap } from 'lucide-react';
import { TileData } from '../game/types';

interface TileNodeProps {
  tile: TileData;
  onTap: (tileId: number) => void;
  disabled?: boolean;
  isGoalOutput?: boolean;
  isSourceInput?: boolean;
}

function getBasePath(shape: TileData['shape']): string {
  // SVG viewBox is 0 0 100 100, center is (50,50)
  // Base orientation: rotation=0 (North=top, East=right, South=bottom, West=left)
  switch (shape) {
    case 'straight':
      return 'M50 0 L50 100';
    case 'corner':
      return 'M50 0 L50 42 Q50 50 58 50 L100 50';
    case 'tee':
      return 'M50 0 L50 100 M50 50 L100 50';
    case 'cross':
      return 'M50 0 L50 100 M0 50 L100 50';
    case 'end':
      return 'M50 0 L50 50';
  }
}

export const TileNode: React.FC<TileNodeProps> = ({
  tile,
  onTap,
  disabled,
}) => {
  const hasSpark = tile.sparkTimer > 0;
  const pathD = getBasePath(tile.shape);
  const strokeColor = hasSpark
    ? '#ef4444'
    : tile.energized
      ? '#f5a623'
      : '#556573';

  return (
    <button
      type="button"
      onClick={() => onTap(tile.id)}
      disabled={disabled}
      aria-label={
        hasSpark
          ? 'Parazitli modül, temizlemek için dokun'
          : tile.bonus !== 'none'
            ? `${tile.bonus} modülü, döndürmek için dokun`
            : 'Kablo modülü, döndürmek için dokun'
      }
      className={`group relative aspect-square w-full overflow-hidden rounded-lg border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#f5a623] active:scale-[0.96] touch-manipulation ${
        hasSpark
          ? 'border-[#ef4444] bg-[#2a1a1c] animate-spark-shake'
          : tile.energized
            ? 'border-[#f5a623]/70 bg-[#232b2f]'
            : 'border-[#33404b] bg-[#1a2228] hover:border-[#4b5d6d] hover:bg-[#1f2930]'
      }`}
    >
      {/* Subtle chassis texture overlay */}
      <img
        src="/src/assets/images/chassis_plate_texture_1798713972312.jpg"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 mix-blend-overlay"
      />

      {/* Tiny corner rivets for physical salvaged PCB look */}
      <span className="pointer-events-none absolute left-1.5 top-1.5 h-1 w-1 rounded-full bg-white/15" />
      <span className="pointer-events-none absolute right-1.5 top-1.5 h-1 w-1 rounded-full bg-white/15" />
      <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-1 w-1 rounded-full bg-white/15" />
      <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-1 w-1 rounded-full bg-white/15" />

      {/* Rotating copper/amber cable trace */}
      <svg
        viewBox="0 0 100 100"
        className="pointer-events-none relative z-[2] h-full w-full transition-transform duration-150 ease-out"
        style={{ transform: `rotate(${tile.visualAngle}deg)` }}
      >
        {/* Outer recessed conduit trench */}
        <path
          d={pathD}
          fill="none"
          stroke="#0d1216"
          strokeWidth="22"
          strokeLinecap="butt"
          strokeLinejoin="round"
        />
        {/* Metallic copper pipe body */}
        <path
          d={pathD}
          fill="none"
          stroke={strokeColor}
          strokeWidth="12"
          strokeLinecap="butt"
          strokeLinejoin="round"
        />
        {/* Highlight edge */}
        <path
          d={pathD}
          fill="none"
          stroke={tile.energized ? '#ffe29e' : '#7b8d9c'}
          strokeWidth="3"
          strokeOpacity={tile.energized ? 0.8 : 0.35}
          strokeLinecap="butt"
          strokeLinejoin="round"
        />
        {/* Animated energy pulse when energized */}
        {tile.energized && !hasSpark && (
          <path
            d={pathD}
            fill="none"
            stroke="#fff7e2"
            strokeWidth="4"
            strokeDasharray="6 18"
            strokeLinecap="round"
            className="animate-signal-dash"
          />
        )}
        {/* Center joint cap */}
        <circle
          cx="50"
          cy="50"
          r={tile.bonus !== 'none' ? 17 : 10}
          fill="#182026"
          stroke={strokeColor}
          strokeWidth="3.5"
        />
      </svg>

      {/* Bonus module badge centered inside hub (does not rotate with pipe!) */}
      {tile.bonus !== 'none' && !hasSpark && (
        <div
          className={`pointer-events-none absolute left-1/2 top-1/2 z-[3] flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border shadow-sm transition-colors ${
            tile.bonus === 'battery'
              ? tile.energized
                ? 'border-[#34d399] bg-[#10382d] text-[#6ee7b7]'
                : 'border-[#3b5d54] bg-[#162320] text-[#7fb8a8]'
              : tile.bonus === 'cooler'
                ? tile.energized
                  ? 'border-[#38bdf8] bg-[#102e3e] text-[#7dd3fc]'
                  : 'border-[#345063] bg-[#162129] text-[#84b3cc]'
                : tile.energized
                  ? 'border-[#f5a623] bg-[#3d2911] text-[#ffd47a]'
                  : 'border-[#614a2b] bg-[#241c13] text-[#c79d5a]'
          }`}
        >
          {tile.bonus === 'battery' && <BatteryCharging className="h-4 w-4" />}
          {tile.bonus === 'cooler' && <Fan className="h-4 w-4" />}
          {tile.bonus === 'amp' && <Radio className="h-4 w-4" />}
        </div>
      )}

      {/* Storm spark hazard overlay (tap to clear!) */}
      {hasSpark && (
        <div className="pointer-events-none absolute inset-0 z-[4] flex flex-col items-center justify-center bg-[#3b1215]/55">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#ef4444] bg-[#2a0c0e] text-[#ff8f8f] shadow-lg">
            <Zap className="h-5 w-5" />
          </div>
          <span className="font-mono-num mt-0.5 text-[11px] font-semibold text-[#fecaca]">
            {tile.sparkTimer.toFixed(1)}s
          </span>
        </div>
      )}
    </button>
  );
};
