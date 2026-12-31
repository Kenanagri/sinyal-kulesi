import React from 'react';
import { Radio } from 'lucide-react';

interface TowerSilhouetteProps {
  currentFloor: number;
  bestFloor: number;
  signalReady: boolean;
}

export const TowerSilhouette: React.FC<TowerSilhouetteProps> = ({
  currentFloor,
  bestFloor,
  signalReady,
}) => {
  const maxVisible = Math.max(8, currentFloor + 3);
  const startFloor = Math.max(1, maxVisible - 7);
  const floors = Array.from({ length: 8 }, (_, idx) => startFloor + (7 - idx));

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-white/10 bg-[#151c22]/85 p-4 backdrop-blur-sm">
      <div>
        <p className="text-xs font-medium text-[#94a3b8]">Kule Kesiti</p>
        <div className="mt-1 flex items-baseline justify-between">
          <span className="font-display text-3xl font-bold tracking-wide text-[#f8fafc]">
            Kat {currentFloor}
          </span>
          <span className="font-mono-num text-xs text-[#94a3b8]">
            Rekor {bestFloor}
          </span>
        </div>
      </div>

      {/* Vertical Tower Mast Diagram */}
      <div className="my-4 flex flex-1 flex-col items-center justify-center gap-1.5">
        <div
          className={`mb-1 flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
            signalReady
              ? 'border-[#34d399] bg-[#10382d] text-[#6ee7b7]'
              : 'border-[#f5a623]/40 bg-[#251f17] text-[#f5a623]'
          }`}
        >
          <Radio className="h-4 w-4" />
        </div>

        <div className="relative flex w-full max-w-[168px] flex-col gap-1.5">
          {floors.map((f) => {
            const cleared = f < currentFloor;
            const active = f === currentFloor;
            const isRecord = f === bestFloor && bestFloor > 0;
            return (
              <div
                key={f}
                className={`flex h-7 items-center justify-between rounded-md border px-2.5 text-xs transition-colors ${
                  active
                    ? 'border-[#f5a623] bg-[#2e2416] text-[#ffd47a]'
                    : cleared
                      ? 'border-[#34d399]/35 bg-[#122621] text-[#86efac]'
                      : 'border-white/10 bg-[#1a2228]/70 text-[#64748b]'
                }`}
              >
                <span className="font-mono-num font-semibold">K{f}</span>
                <span className="text-[11px]">
                  {active ? 'Aktif' : cleared ? 'Tamam' : isRecord ? 'Rekor' : '—'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="border-t border-white/10 pt-3 text-xs leading-relaxed text-[#94a3b8]">
        Her 2 katta yeni hurda modülü seçersin. Kıvılcımlı modüllere dokunup paraziti kes.
      </div>
    </div>
  );
};
