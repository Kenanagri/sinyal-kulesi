import React, { useEffect, useRef, useState } from 'react';
import { Check, Sparkles, Zap } from 'lucide-react';
import { TuningPuzzle } from '../game/types';
import { soundEngine } from '../game/audio';

interface FrequencyLockModalProps {
  floor: number;
  puzzle: TuningPuzzle;
  battery: number;
  stormActive: boolean;
  onLockSuccess: (speedBonus: boolean) => void;
  onAutoTune: () => void;
}

export const FrequencyLockModal: React.FC<FrequencyLockModalProps> = ({
  floor,
  puzzle,
  battery,
  stormActive,
  onLockSuccess,
  onAutoTune,
}) => {
  const [freq, setFreq] = useState<number>(() => {
    const offset = Math.random() < 0.5 ? -0.95 : 0.95;
    return Number(Math.max(1.2, Math.min(4.8, puzzle.targetFreq + offset)).toFixed(2));
  });
  const [phase, setPhase] = useState<number>(() => (puzzle.needsPhase ? (puzzle.targetPhase > 50 ? 18 : 82) : 50));
  const [lockProgress, setLockProgress] = useState(0);
  const [locked, setLocked] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const freqRef = useRef(freq);
  const phaseRef = useRef(phase);
  const startedAtRef = useRef(performance.now());
  const lockedRef = useRef(false);

  freqRef.current = freq;
  phaseRef.current = phase;

  const freqErr = Math.abs(freq - puzzle.targetFreq);
  const phaseErr = puzzle.needsPhase ? Math.abs(phase - puzzle.targetPhase) / 100 : 0;
  const freqAccuracy = Math.max(0, 1 - freqErr / 1.4);
  const phaseAccuracy = puzzle.needsPhase ? Math.max(0, 1 - phaseErr / 0.55) : 1;
  const accuracy = freqAccuracy * (puzzle.needsPhase ? 0.65 : 1) + phaseAccuracy * (puzzle.needsPhase ? 0.35 : 0);
  const isInZone =
    freqErr <= puzzle.tolerance && (!puzzle.needsPhase || Math.abs(phase - puzzle.targetPhase) <= 13);

  const isInZoneRef = useRef(isInZone);
  isInZoneRef.current = isInZone;

  useEffect(() => {
    soundEngine.updateTuneTone(accuracy);
  }, [accuracy]);

  useEffect(() => {
    return () => {
      soundEngine.stopTuneTone();
    };
  }, []);

  // Live Canvas oscilloscope + lock hold progression
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();
    let hold = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const t = now * 0.004;

      if (!lockedRef.current) {
        if (isInZoneRef.current) {
          hold = Math.min(1, hold + dt * 1.9);
          if (hold >= 1) {
            lockedRef.current = true;
            setLocked(true);
            soundEngine.stopTuneTone();
            const elapsed = (now - startedAtRef.current) / 1000;
            window.setTimeout(() => onLockSuccess(elapsed <= 4.5), 260);
          }
        } else {
          hold = Math.max(0, hold - dt * 1.2);
        }
        setLockProgress(hold);
      }

      // Phosphor dark CRT background
      ctx.fillStyle = '#0d1417';
      ctx.fillRect(0, 0, w, h);

      // Subtle scope grid lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      for (let gx = 1; gx < 6; gx++) {
        const x = (w / 6) * gx;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      const amp = h * 0.32;
      const targetPhaseRad = (puzzle.targetPhase / 100) * Math.PI * 2;
      const playerPhaseRad = (phaseRef.current / 100) * Math.PI * 2;
      const noiseLevel = stormActive ? 3.2 : 1.0;

      // Target Amber Wave
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(245, 166, 35, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      for (let x = 0; x <= w; x += 2) {
        const u = (x / w) * Math.PI * 2;
        const y =
          h / 2 +
          Math.sin(u * puzzle.targetFreq + t + targetPhaseRad) * amp +
          (Math.sin(x * 0.4 + t * 5) * noiseLevel);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Player Emerald Wave
      ctx.beginPath();
      ctx.strokeStyle = isInZoneRef.current || lockedRef.current ? '#34d399' : '#7dd3fc';
      ctx.lineWidth = isInZoneRef.current || lockedRef.current ? 3.5 : 2.5;
      for (let x = 0; x <= w; x += 2) {
        const u = (x / w) * Math.PI * 2;
        const y = h / 2 + Math.sin(u * freqRef.current + t + playerPhaseRad) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [puzzle, stormActive, onLockSuccess]);

  const pct = Math.round(accuracy * 100);
  const canAuto = battery >= 15 && !locked;

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-[#090d10]/70 p-3 backdrop-blur-[2px] sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#f5a623]/40 bg-[#172026] p-4 shadow-2xl sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[#f5a623]">Kat {floor} Bağlantısı Kuruldu</p>
            <h2 className="font-display text-2xl font-bold tracking-wide text-[#f1f5f9]">
              Frekans Kilidi Aç
            </h2>
          </div>
          <div className="text-right">
            <span className="text-[11px] text-[#94a3b8]">Uyum</span>
            <p
              className={`font-mono-num text-xl font-semibold ${
                locked || isInZone ? 'text-[#34d399]' : 'text-[#e2e8f0]'
              }`}
            >
              %{pct}
            </p>
          </div>
        </div>

        {/* Live Oscilloscope Canvas */}
        <div className="relative mt-3 overflow-hidden rounded-xl border border-[#32404d] bg-[#0d1417]">
          <canvas ref={canvasRef} className="block h-32 w-full sm:h-36" />
          <div className="pointer-events-none absolute left-2.5 top-2 flex items-center gap-3 text-[11px] text-[#cbd5e1]">
            <span className="text-[#f5a623]">--- Hedef Dalga</span>
            <span className={isInZone ? 'text-[#34d399]' : 'text-[#7dd3fc]'}>— Sinyalin</span>
          </div>
          {locked && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#0d1417]/70">
              <div className="flex items-center gap-2 rounded-lg border border-[#34d399]/60 bg-[#0f3328] px-4 py-2 text-sm font-semibold text-[#6ee7b7]">
                <Check className="h-4 w-4" />
                <span>Sinyal Kilitlendi</span>
              </div>
            </div>
          )}
        </div>

        {/* Lock Progress Bar */}
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#0f161b]">
          <div
            className={`h-full transition-[width] duration-75 ${
              isInZone || locked ? 'bg-[#34d399]' : 'bg-[#f5a623]'
            }`}
            style={{ width: `${Math.round(lockProgress * 100)}%` }}
          />
        </div>

        {/* Frequency Slider */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-[#cbd5e1]">
            <label htmlFor="freq-slider" className="font-medium">
              Frekans
            </label>
            <span className="font-mono-num text-[#f5a623]">
              {freq.toFixed(2)} MHz
            </span>
          </div>
          <input
            id="freq-slider"
            type="range"
            min={1.2}
            max={4.8}
            step={0.02}
            value={freq}
            disabled={locked}
            onChange={(e) => setFreq(parseFloat(e.target.value))}
            className="freq-slider mt-1"
          />
        </div>

        {/* Phase Slider (Floor 3+) */}
        {puzzle.needsPhase && (
          <div className="mt-2">
            <div className="flex items-center justify-between text-xs text-[#cbd5e1]">
              <label htmlFor="phase-slider" className="font-medium">
                Faz Açısı
              </label>
              <span className="font-mono-num text-[#7dd3fc]">{phase}°</span>
            </div>
            <input
              id="phase-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={phase}
              disabled={locked}
              onChange={(e) => setPhase(parseInt(e.target.value, 10))}
              className="freq-slider mt-1"
            />
          </div>
        )}

        <div className="mt-4 flex items-center justify-between gap-2">
          <p className="text-xs text-[#94a3b8]">
            {isInZone ? 'Aynı hizada tut...' : 'Yeşil çizgiyi hedefe oturt'}
          </p>
          <button
            type="button"
            disabled={!canAuto}
            onClick={() => {
              soundEngine.playModuleBonus('amp');
              setFreq(puzzle.targetFreq);
              setPhase(puzzle.targetPhase);
              onAutoTune();
            }}
            className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#38bdf8]/40 bg-[#132936] px-3 py-2 text-xs font-semibold text-[#7dd3fc] transition hover:bg-[#193647] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Oto Kilit</span>
            <span className="font-mono-num text-[11px] opacity-80 flex items-center gap-0.5">
              <Zap className="h-3 w-3" />15
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
