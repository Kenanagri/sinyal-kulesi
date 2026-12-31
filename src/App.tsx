import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BatteryCharging,
  Fan,
  Pause,
  Radio,
  Shield,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  initAdMob,
  isNativeAdMob,
  maybeShowInterstitial,
  showNativeRewardedAd,
  syncAdMobMute,
} from './game/admob';
import { soundEngine } from './game/audio';
import {
  createTuningPuzzle,
  evaluateSignalFlow,
  generateFloor,
} from './game/gridGenerator';
import { loadSaveData, persistSaveData } from './game/storage';
import {
  AdRewardKind,
  FailReason,
  FloatingText,
  FloorState,
  GamePhase,
  InRunUpgrade,
  RunModifiers,
  SaveData,
  TuningPuzzle,
  WorkshopLevels,
} from './game/types';
import {
  applyInRunUpgrade,
  createInitialModifiers,
  getWorkshopCost,
  pickUpgradeChoices,
  WORKSHOP_ITEMS,
} from './game/upgrades';
import { FrequencyLockModal } from './components/FrequencyLockModal';
import {
  GameOverModal,
  PauseModal,
  TitleScreen,
  UpgradeModal,
  AdRewardModal,
} from './components/Overlays';
import { PWAInstallButton } from './components/PWAInstallButton';
import { StormCanvas } from './components/StormCanvas';
import { TileNode } from './components/TileNode';
import { TowerSilhouette } from './components/TowerSilhouette';

const BASE_STORM_INTERVAL = 13.5;

export default function App() {
  const [save, setSave] = useState<SaveData>(() => {
    const loaded = loadSaveData();
    soundEngine.setMuted(loaded.muted);
    return loaded;
  });

  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [floorState, setFloorState] = useState<FloorState>(() => generateFloor(1));
  const [heat, setHeat] = useState(22);
  const [battery, setBattery] = useState(100);
  const [score, setScore] = useState(0);
  const [runScrap, setRunScrap] = useState(0);
  const [stormCountdown, setStormCountdown] = useState(BASE_STORM_INTERVAL);
  const [stormFlashKey, setStormFlashKey] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const [climbKey, setClimbKey] = useState(0);
  const [coolCooldown, setCoolCooldown] = useState(0);
  const [mods, setMods] = useState<RunModifiers>(() =>
    createInitialModifiers(save.workshop)
  );
  const [tuningPuzzle, setTuningPuzzle] = useState<TuningPuzzle>(() =>
    createTuningPuzzle(1, 0)
  );
  const [upgradeChoices, setUpgradeChoices] = useState<InRunUpgrade[]>([]);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [reviveUsed, setReviveUsed] = useState(false);
  const [supplyDropUsed, setSupplyDropUsed] = useState(false);
  const [doubleScrapUsed, setDoubleScrapUsed] = useState(false);
  const [adBusy, setAdBusy] = useState(false);
  const [adKind, setAdKind] = useState<AdRewardKind>('revive');
  const [failReason, setFailReason] = useState<FailReason>({
    code: 'heat',
    title: 'Termal Aşım',
    detail: 'Kule 100°C sınırını aştı ve ana röle sigortası attı.',
  });

  const floatIdRef = useRef(1);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const floorStateRef = useRef(floorState);
  floorStateRef.current = floorState;
  const modsRef = useRef(mods);
  modsRef.current = mods;
  const heatRef = useRef(heat);
  heatRef.current = heat;
  const batteryRef = useRef(battery);
  batteryRef.current = battery;
  const scoreRef = useRef(score);
  scoreRef.current = score;
  const runScrapRef = useRef(runScrap);
  runScrapRef.current = runScrap;
  const bankedScrapRef = useRef(0);
  const saveRef = useRef(save);
  saveRef.current = save;

  const updateSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSaveData(next);
      return next;
    });
  }, []);

  const spawnFloat = useCallback(
    (text: string, xPct: number, yPct: number, tone: FloatingText['tone']) => {
      const id = floatIdRef.current++;
      setFloatingTexts((prev) => [...prev.slice(-6), { id, text, xPct, yPct, tone }]);
      window.setTimeout(() => {
        setFloatingTexts((prev) => prev.filter((item) => item.id !== id));
      }, 950);
    },
    []
  );

  const triggerGameOver = useCallback(
    (code: FailReason['code']) => {
      soundEngine.stopTuneTone();
      soundEngine.playGameOver();
      const f = floorStateRef.current.floor;
      const sc = scoreRef.current;
      const earned = runScrapRef.current;
      const unbanked = Math.max(0, earned - bankedScrapRef.current);
      bankedScrapRef.current = earned;

      setFailReason(
        code === 'heat'
          ? {
              code: 'heat',
              title: 'Aşırı Isınma · 100°C',
              detail: 'Kule çekirdeği aşırı ısındı. Soğutucu fanları ve Soğut düğmesini kullanarak ısıyı dengede tut.',
            }
          : {
              code: 'battery',
              title: 'Enerji Tükendi · %0',
              detail: 'Batarya tamamen boşaldı. Yeşil akü modüllerinden sinyal geçirerek enerji yenileyebilirsin.',
            }
      );

      updateSave((prev) => ({
        ...prev,
        bestFloor: Math.max(prev.bestFloor, f),
        bestScore: Math.max(prev.bestScore, sc),
        totalScrap: prev.totalScrap + unbanked,
        totalRuns: prev.totalRuns + 1,
      }));
      setPhase('GAME_OVER');
    },
    [updateSave]
  );

  const startNewRun = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playPathComplete();
    const initialMods = createInitialModifiers(saveRef.current.workshop);
    setMods(initialMods);
    setFloorState(generateFloor(1));
    setHeat(22);
    setBattery(100);
    setScore(0);
    setRunScrap(0);
    bankedScrapRef.current = 0;
    setStormCountdown(BASE_STORM_INTERVAL + initialMods.stormIntervalBonus);
    setCoolCooldown(0);
    setReviveUsed(false);
    setSupplyDropUsed(false);
    setDoubleScrapUsed(false);
    setFloatingTexts([]);
    setClimbKey((k) => k + 1);
    setPhase('PLAYING');
  }, []);

  // Initialize Google AdMob SDK once on native Android
  useEffect(() => {
    void initAdMob(saveRef.current.muted);
  }, []);

  const handleToggleMute = useCallback(() => {
    updateSave((prev) => {
      const muted = !prev.muted;
      soundEngine.setMuted(muted);
      void syncAdMobMute(muted);
      return { ...prev, muted };
    });
  }, [updateSave]);

  const handleBuyWorkshop = useCallback(
    (key: keyof WorkshopLevels) => {
      const item = WORKSHOP_ITEMS.find((i) => i.key === key);
      if (!item) return;
      const lvl = saveRef.current.workshop[key];
      if (lvl >= 5) return;
      const cost = getWorkshopCost(item, lvl);
      if (saveRef.current.totalScrap < cost) return;
      soundEngine.playModuleBonus('amp');
      updateSave((prev) => ({
        ...prev,
        totalScrap: prev.totalScrap - cost,
        workshop: { ...prev.workshop, [key]: lvl + 1 },
      }));
    },
    [updateSave]
  );

  const handleTriggerStorm = useCallback(() => {
    soundEngine.playStormHit();
    setStormFlashKey((k) => k + 1);
    setShakeKey((k) => k + 1);

    if (modsRef.current.shieldCharges > 0) {
      setMods((prev) => ({ ...prev, shieldCharges: Math.max(0, prev.shieldCharges - 1) }));
      spawnFloat('Kalkan Engelledi', 50, 22, 'sky');
      return;
    }

    const current = floorStateRef.current;
    const sparkCount = current.floor >= 5 ? 2 : 1;
    const eligible = current.tiles.filter((t) => t.sparkTimer <= 0);
    if (eligible.length === 0) return;

    const chosenIds = new Set<number>();
    const shuffled = [...eligible].sort(() => Math.random() - 0.5);
    for (let i = 0; i < Math.min(sparkCount, shuffled.length); i++) {
      chosenIds.add(shuffled[i].id);
    }

    setFloorState((prev) => {
      const updatedTiles = prev.tiles.map((t) =>
        chosenIds.has(t.id) ? { ...t, sparkTimer: 5.5 } : t
      );
      return evaluateSignalFlow({ ...prev, tiles: updatedTiles }).state;
    });
    setHeat((h) => Math.min(100, h + 7 * modsRef.current.heatMult));
    spawnFloat('Parazit Dalgası!', 50, 18, 'red');
  }, [spawnFloat]);

  // Core Real-Time Survival Game Loop
  useEffect(() => {
    if (phase !== 'PLAYING' && phase !== 'TUNING') return;

    const tickMs = 100;
    const interval = window.setInterval(() => {
      const dt = tickMs / 1000;
      const curFloor = floorStateRef.current;
      const m = modsRef.current;
      const isTuning = phaseRef.current === 'TUNING';

      // Cool button cooldown
      setCoolCooldown((c) => (c > 0 ? Math.max(0, c - dt) : 0));

      // Heat & Battery dynamics scaled gently by floor depth
      const floorFactor = 1 + (curFloor.floor - 1) * 0.09;
      const activeSparks = curFloor.tiles.filter((t) => t.sparkTimer > 0).length;
      const sparkHeat = activeSparks * 3.1;
      const baseHeatRise = (isTuning ? 1.1 : curFloor.isCompletePath ? 1.25 : 2.1) * floorFactor;
      const coolerActive = curFloor.tiles.some((t) => t.energized && t.bonus === 'cooler');
      const netHeatDelta = ((baseHeatRise + sparkHeat) - (coolerActive ? 2.1 : 0)) * m.heatMult * dt;

      const batActive = curFloor.tiles.some((t) => t.energized && t.bonus === 'battery');
      const baseDrain = (isTuning ? 1.0 : curFloor.isCompletePath ? 0.55 : 1.75) * floorFactor;
      const netBatDelta = (batActive ? 1.4 : -baseDrain) * m.batteryDrainMult * dt;

      setHeat((prev) => {
        const next = Math.max(12, Math.min(100, prev + netHeatDelta));
        if (next >= 100 && phaseRef.current !== 'GAME_OVER') {
          window.setTimeout(() => triggerGameOver('heat'), 0);
        }
        return next;
      });

      setBattery((prev) => {
        const next = Math.max(0, Math.min(100, prev + netBatDelta));
        if (next <= 0 && phaseRef.current !== 'GAME_OVER') {
          window.setTimeout(() => triggerGameOver('battery'), 0);
        }
        return next;
      });

      // Live bandwidth score trickle when path is energized
      if (curFloor.activeBandwidth > 0) {
        setScore((s) => s + Math.round((curFloor.activeBandwidth / 12) * m.scoreMult * dt));
      }

      // Advance spark hazard timers on active floor
      if (phaseRef.current === 'PLAYING' && activeSparks > 0) {
        let exploded = false;
        setFloorState((prev) => {
          const nextTiles = prev.tiles.map((t) => {
            if (t.sparkTimer <= 0) return t;
            const nt = t.sparkTimer - dt;
            if (nt <= 0) {
              exploded = true;
              // Rotate tile randomly when interference completes
              const rot = (t.rotation + 1) % 4;
              return {
                ...t,
                sparkTimer: 0,
                rotation: rot,
                visualAngle: t.visualAngle + 90,
              };
            }
            return { ...t, sparkTimer: nt };
          });
          return evaluateSignalFlow({ ...prev, tiles: nextTiles }).state;
        });

        if (exploded) {
          setShakeKey((k) => k + 1);
          setHeat((h) => Math.min(100, h + 11 * m.heatMult));
          spawnFloat('Kısa Devre! +11°C', 50, 48, 'red');
        }
      }

      // Storm wave countdown (only during active grid play)
      if (phaseRef.current === 'PLAYING') {
        setStormCountdown((prev) => {
          const next = prev - dt;
          if (next <= 0) {
            window.setTimeout(() => handleTriggerStorm(), 0);
            const intervalBase = Math.max(7.5, BASE_STORM_INTERVAL - (curFloor.floor - 1) * 0.55);
            return intervalBase + m.stormIntervalBonus;
          }
          return next;
        });
      }
    }, tickMs);

    return () => window.clearInterval(interval);
  }, [phase, handleTriggerStorm, spawnFloat, triggerGameOver]);

  const handleTileTap = useCallback(
    (tileId: number) => {
      if (phaseRef.current !== 'PLAYING') return;
      soundEngine.unlock();

      let wasSparkCleared = false;
      const result = (() => {
        const prev = floorStateRef.current;
        const nextTiles = prev.tiles.map((t) => {
          if (t.id !== tileId) return t;
          if (t.sparkTimer > 0) {
            wasSparkCleared = true;
            return { ...t, sparkTimer: 0 };
          }
          return {
            ...t,
            rotation: (t.rotation + 1) % 4,
            visualAngle: t.visualAngle + 90,
          };
        });
        return evaluateSignalFlow({ ...prev, tiles: nextTiles });
      })();

      setFloorState(result.state);

      if (wasSparkCleared) {
        soundEngine.playSparkClear();
        setScore((s) => s + 65);
        spawnFloat('Parazit Kesildi +65', 50, 45, 'emerald');
      } else {
        soundEngine.playClick();
        // Slight thermal wear from rapid switching
        setHeat((h) => Math.min(99, h + 0.65 * modsRef.current.heatMult));
      }

      // Grant bonus module pops when first connected to live signal
      for (const hit of result.newlyTriggeredBonuses) {
        const xPct = (hit.tile.col + 0.5) * 25;
        const yPct = (hit.tile.row + 0.5) * 25;
        if (hit.bonus === 'battery') {
          soundEngine.playModuleBonus('battery');
          setBattery((b) => Math.min(100, b + 18));
          spawnFloat('+18% Batarya', xPct, yPct, 'emerald');
        } else if (hit.bonus === 'cooler') {
          soundEngine.playModuleBonus('cooler');
          setHeat((h) => Math.max(12, h - 16));
          spawnFloat('-16°C Soğutma', xPct, yPct, 'sky');
        } else if (hit.bonus === 'amp') {
          soundEngine.playModuleBonus('amp');
          const bonusPts = Math.round(140 * modsRef.current.scoreMult);
          setScore((s) => s + bonusPts);
          spawnFloat(`+${bonusPts} MB`, xPct, yPct, 'amber');
        }
      }

      if (result.justCompletedPath) {
        soundEngine.playPathComplete();
        spawnFloat('Hat Tamamlandı!', 50, 14, 'emerald');
      }
    },
    [spawnFloat]
  );

  const handleOpenTuning = useCallback(() => {
    if (!floorStateRef.current.isCompletePath || phaseRef.current !== 'PLAYING') return;
    soundEngine.unlock();
    soundEngine.playPathComplete();
    setTuningPuzzle(
      createTuningPuzzle(floorStateRef.current.floor, modsRef.current.tuneToleranceBonus)
    );
    setPhase('TUNING');
  }, []);

  const handleCoolAction = useCallback(() => {
    if (phaseRef.current !== 'PLAYING' || coolCooldown > 0) return;
    if (batteryRef.current < 8) {
      spawnFloat('Yetersiz Batarya', 50, 75, 'red');
      return;
    }
    soundEngine.unlock();
    soundEngine.playCoolVent();
    const power = 24 + modsRef.current.coolPowerBonus;
    setHeat((h) => Math.max(12, h - power));
    setBattery((b) => Math.max(1, b - 8));
    setCoolCooldown(2.8);
    spawnFloat(`-${power}°C Fan`, 28, 72, 'sky');
  }, [coolCooldown, spawnFloat]);

  const handleEmpAction = useCallback(() => {
    if (phaseRef.current !== 'PLAYING') return;
    const hasSparks = floorStateRef.current.tiles.some((t) => t.sparkTimer > 0);
    const hasFree = modsRef.current.empFreeUses > 0;

    if (!hasFree && batteryRef.current < 16) {
      spawnFloat('EMP için %16 Batarya', 50, 75, 'red');
      return;
    }

    soundEngine.unlock();
    soundEngine.playEmpPulse();
    if (hasFree) {
      setMods((prev) => ({ ...prev, empFreeUses: Math.max(0, prev.empFreeUses - 1) }));
    } else {
      setBattery((b) => Math.max(1, b - 16));
    }

    setFloorState((prev) => {
      const cleaned = prev.tiles.map((t) => ({ ...t, sparkTimer: 0 }));
      return evaluateSignalFlow({ ...prev, tiles: cleaned }).state;
    });
    setStormCountdown((s) => s + 3.5);
    spawnFloat(hasSparks ? 'Tüm Parazitler Temiz!' : 'Dalga Ötelendi +3.5s', 50, 62, 'amber');
  }, [spawnFloat]);

  const advanceToNextFloor = useCallback(
    (clearedFloor: number) => {
      const nextFloor = clearedFloor + 1;
      setFloorState(generateFloor(nextFloor));
      setHeat((h) => Math.max(18, h - 10));
      setBattery((b) => Math.min(100, b + 12));
      setStormCountdown(
        Math.max(8, BASE_STORM_INTERVAL - (nextFloor - 1) * 0.5) +
          modsRef.current.stormIntervalBonus
      );
      setClimbKey((k) => k + 1);
      setPhase('PLAYING');
    },
    []
  );

  const handleFrequencyLockSuccess = useCallback(
    (speedBonus: boolean) => {
      soundEngine.playFloorLock();
      const cleared = floorStateRef.current.floor;
      const bonusCount = floorStateRef.current.connectedBonusCount;
      const floorPts = Math.round(
        (220 + cleared * 55 + bonusCount * 80 + (speedBonus ? 110 : 0)) *
          modsRef.current.scoreMult
      );
      const scrapGain = 10 + Math.floor(cleared * 2.5) + bonusCount * 3;

      setScore((s) => s + floorPts);
      setRunScrap((r) => r + scrapGain);
      updateSave((prev) => ({
        ...prev,
        bestFloor: Math.max(prev.bestFloor, cleared),
      }));
      spawnFloat(
        speedBonus ? `Hızlı Kilit! +${floorPts}` : `+${floorPts} MB · +${scrapGain} Hurda`,
        50,
        24,
        'emerald'
      );

      // Every 2 floors offer 3-choice Salvage Upgrade
      if (cleared % 2 === 0) {
        setUpgradeChoices(pickUpgradeChoices(3));
        setPhase('UPGRADE');
      } else {
        advanceToNextFloor(cleared);
      }
    },
    [advanceToNextFloor, spawnFloat, updateSave]
  );

  const handlePickUpgrade = useCallback(
    (upgrade: InRunUpgrade) => {
      soundEngine.playModuleBonus('amp');
      const applied = applyInRunUpgrade(modsRef.current, upgrade);
      setMods(applied.mods);
      if (applied.batteryDelta) setBattery((b) => Math.min(100, b + applied.batteryDelta));
      if (applied.heatDelta) setHeat((h) => Math.max(12, h + applied.heatDelta));
      advanceToNextFloor(floorStateRef.current.floor);
    },
    [advanceToNextFloor]
  );

  const grantReward = useCallback(
    (kind: AdRewardKind) => {
      soundEngine.playFloorLock();
      if (kind === 'revive') {
        setReviveUsed(true);
        setHeat(35);
        setBattery(60);
        setFloorState((prev) => {
          const cleaned = prev.tiles.map((t) => ({ ...t, sparkTimer: 0 }));
          return evaluateSignalFlow({ ...prev, tiles: cleaned }).state;
        });
        setStormCountdown(12 + modsRef.current.stormIntervalBonus);
        setPhase('PLAYING');
        spawnFloat('Kule Kurtarıldı!', 50, 30, 'emerald');
      } else if (kind === 'double_scrap') {
        const extra = runScrapRef.current;
        setDoubleScrapUsed(true);
        if (extra > 0) {
          setRunScrap((r) => r + extra);
          bankedScrapRef.current += extra;
          updateSave((prev) => ({
            ...prev,
            totalScrap: prev.totalScrap + extra,
          }));
        }
        setPhase('GAME_OVER');
        spawnFloat(`+${extra} Ekstra Hurda!`, 50, 30, 'amber');
      } else {
        setSupplyDropUsed(true);
        setBattery((b) => Math.min(100, b + 40));
        setHeat((h) => Math.max(12, h - 20));
        setPhase('PLAYING');
        spawnFloat('+40% Pil · -20°C', 50, 30, 'emerald');
      }
    },
    [spawnFloat, updateSave]
  );

  const handleCompleteAdReward = useCallback(() => {
    grantReward(adKind);
  }, [adKind, grantReward]);

  const requestRewardedAd = useCallback(
    async (kind: AdRewardKind) => {
      if (adBusy) return;
      if (!isNativeAdMob()) {
        // Web/PWA preview falls back cleanly to simulated 3-second preview
        setAdKind(kind);
        setPhase('AD_REWARD');
        return;
      }
      setAdBusy(true);
      setAdKind(kind);
      try {
        const result = await showNativeRewardedAd();
        if (result === 'rewarded') {
          grantReward(kind);
        } else if (result === 'unavailable') {
          spawnFloat('Reklam şu an yüklenemedi', 50, 26, 'amber');
        }
      } finally {
        setAdBusy(false);
      }
    },
    [adBusy, grantReward, spawnFloat]
  );

  const handleRestartFromGameOver = useCallback(async () => {
    if (isNativeAdMob()) {
      await maybeShowInterstitial(saveRef.current.totalRuns);
    }
    startNewRun();
  }, [startNewRun]);

  // Keyboard shortcuts for desktop comfort
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (phaseRef.current === 'PLAYING') setPhase('PAUSED');
        else if (phaseRef.current === 'PAUSED') setPhase('PLAYING');
      } else if (e.key === ' ' && phaseRef.current === 'PLAYING') {
        e.preventDefault();
        if (floorStateRef.current.isCompletePath) handleOpenTuning();
        else handleCoolAction();
      } else if ((e.key === 'e' || e.key === 'E') && phaseRef.current === 'PLAYING') {
        handleEmpAction();
      } else if ((e.key === 'r' || e.key === 'R') && phaseRef.current === 'GAME_OVER') {
        startNewRun();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCoolAction, handleEmpAction, handleOpenTuning, startNewRun]);

  const activeSparks = floorState.tiles.filter((t) => t.sparkTimer > 0).length;
  const stormIntensity =
    phase === 'TITLE'
      ? 0.25
      : Math.min(1, 0.28 + (activeSparks > 0 ? 0.52 : 0) + (stormCountdown < 3 ? 0.3 : 0));

  const heatStatus = heat >= 82 ? 'Kritik' : heat >= 62 ? 'Sıcak' : 'Normal';
  const heatColor = heat >= 82 ? 'text-[#f87171]' : heat >= 62 ? 'text-[#f5a623]' : 'text-[#7dd3fc]';
  const heatBar = heat >= 82 ? 'bg-[#ef4444]' : heat >= 62 ? 'bg-[#f5a623]' : 'bg-[#38bdf8]';
  const batLow = battery <= 28;
  const batColor = batLow ? 'text-[#f87171]' : 'text-[#34d399]';
  const batBar = batLow ? 'bg-[#ef4444]' : 'bg-[#34d399]';

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#12171b] text-[#e8ecef]">
      {/* Generated Atmospheric Dusk Scrapyard Tower Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <img
          src="/src/assets/images/scrap_tower_backdrop_1798713971889.jpg"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0d1318]/80 via-[#10161b]/70 to-[#0d1216]/92" />
      </div>

      {/* Live Rain Canvas */}
      <StormCanvas intensity={stormIntensity} />

      {/* Storm Lightning Flash */}
      {stormFlashKey > 0 && (
        <div
          key={stormFlashKey}
          aria-hidden="true"
          className="animate-storm-flash pointer-events-none fixed inset-0 z-[2] bg-[#f5d292]"
        />
      )}

      {/* TITLE SCREEN */}
      {phase === 'TITLE' && (
        <TitleScreen
          save={save}
          onStart={startNewRun}
          onBuyWorkshop={handleBuyWorkshop}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* ACTIVE GAME LAYOUT */}
      {phase !== 'TITLE' && (
        <div
          key={shakeKey > 0 ? `shake-${shakeKey}` : 'stable'}
          className={`relative z-10 mx-auto flex h-full w-full max-w-6xl flex-col px-3 pb-3 pt-2 sm:px-5 sm:py-4 ${
            shakeKey > 0 ? 'animate-screen-shake' : ''
          }`}
        >
          {/* Compact Top HUD Bar (≤ 12% mobile viewport height) */}
          <header className="flex shrink-0 items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#141c22]/90 px-3 py-2 backdrop-blur-md">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="font-display text-2xl font-bold leading-none text-[#f8fafc] whitespace-nowrap">
                Kat {floorState.floor}
              </span>
              <span aria-hidden="true" className="text-[#475569]">·</span>
              <span className="font-mono-num text-sm font-semibold text-[#f5a623] whitespace-nowrap">
                {score.toLocaleString('tr-TR')} MB
              </span>
              {mods.shieldCharges > 0 && (
                <span className="hidden items-center gap-1 text-xs text-[#93c5fd] sm:flex whitespace-nowrap">
                  <Shield className="h-3.5 w-3.5" />
                  {mods.shieldCharges}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={save.muted ? 'Sesi aç' : 'Sesi kapat'}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#1d2730] text-[#cbd5e1] hover:bg-[#25323d]"
              >
                {save.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setPhase('PAUSED')}
                aria-label="Duraklat"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#1d2730] text-[#cbd5e1] hover:bg-[#25323d]"
              >
                <Pause className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Main 3-Zone Desktop / Single-Column Mobile Workspace */}
          <main className="mt-2.5 grid min-h-0 flex-1 grid-cols-1 gap-3 lg:mt-4 lg:grid-cols-[230px_minmax(0,1fr)_270px] lg:gap-5">
            {/* Desktop Left Rail: Vertical Tower Mast Silhouette */}
            <aside className="hidden lg:block">
              <TowerSilhouette
                currentFloor={floorState.floor}
                bestFloor={Math.max(save.bestFloor, floorState.floor)}
                signalReady={floorState.isCompletePath}
              />
            </aside>

            {/* Center Zone: Mobile Meters + Modular 4x4 Circuit Deck + Thumb Dock */}
            <section className="flex min-h-0 flex-1 flex-col items-center justify-between gap-2.5 lg:justify-center lg:gap-4">
              {/* Compact Mobile Resource Strip (Heat / Battery / Storm Timer) */}
              <div className="grid w-full max-w-[460px] grid-cols-3 gap-2 rounded-xl border border-white/10 bg-[#141c22]/88 px-3 py-2 backdrop-blur-sm lg:hidden">
                <div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#94a3b8]">Isı</span>
                    <span className={`font-mono-num font-semibold ${heatColor}`}>
                      {Math.round(heat)}°C
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#0d1317]">
                    <div
                      className={`h-full transition-[width] duration-150 ${heatBar}`}
                      style={{ width: `${heat}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#94a3b8]">Batarya</span>
                    <span className={`font-mono-num font-semibold ${batColor}`}>
                      %{Math.round(battery)}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#0d1317]">
                    <div
                      className={`h-full transition-[width] duration-150 ${batBar}`}
                      style={{ width: `${battery}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#94a3b8]">Fırtına</span>
                    <span
                      className={`font-mono-num font-semibold ${
                        stormCountdown <= 3.5 ? 'text-[#f87171]' : 'text-[#f5a623]'
                      }`}
                    >
                      {stormCountdown.toFixed(0)}s
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#0d1317]">
                    <div
                      className={`h-full transition-[width] duration-150 ${
                        stormCountdown <= 3.5 ? 'bg-[#ef4444]' : 'bg-[#f5a623]'
                      }`}
                      style={{
                        width: `${Math.max(
                          4,
                          Math.min(100, (stormCountdown / (BASE_STORM_INTERVAL + mods.stormIntervalBonus)) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Modular 4x4 Circuit Board Frame */}
              <div
                key={`floor-${climbKey}`}
                className="animate-tower-climb relative w-full max-w-[440px] rounded-2xl border border-white/15 bg-[#12191e]/90 p-2.5 shadow-2xl backdrop-blur-sm sm:p-3.5 lg:max-w-[490px]"
              >
                {/* Top Output Antenna Port Indicator */}
                <div className="mb-1.5 grid grid-cols-4 gap-1.5 px-0.5 sm:gap-2">
                  {Array.from({ length: 4 }, (_, col) => {
                    const isOut = col === floorState.outputCol;
                    return (
                      <div key={col} className="flex h-7 items-end justify-center">
                        {isOut && (
                          <div
                            className={`flex items-center gap-1 rounded-t-md border-x border-t px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                              floorState.isCompletePath
                                ? 'border-[#34d399] bg-[#10382d] text-[#6ee7b7]'
                                : 'border-[#f5a623]/50 bg-[#251f17] text-[#f5c76b]'
                            }`}
                          >
                            <Radio className="h-3 w-3" />
                            <span>Anten</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* 4x4 Grid */}
                <div className="relative grid grid-cols-4 gap-1.5 sm:gap-2">
                  {floorState.tiles.map((tile) => (
                    <TileNode
                      key={tile.id}
                      tile={tile}
                      onTap={handleTileTap}
                      disabled={phase !== 'PLAYING'}
                    />
                  ))}

                  {/* Floating Feedback Popups */}
                  {floatingTexts.map((ft) => (
                    <span
                      key={ft.id}
                      className={`animate-float-up pointer-events-none absolute z-20 rounded-md px-2 py-0.5 text-xs font-bold shadow-md whitespace-nowrap ${
                        ft.tone === 'emerald'
                          ? 'bg-[#0e3226]/95 text-[#6ee7b7]'
                          : ft.tone === 'sky'
                            ? 'bg-[#102d3d]/95 text-[#7dd3fc]'
                            : ft.tone === 'red'
                              ? 'bg-[#3c1518]/95 text-[#fca5a5]'
                              : 'bg-[#382710]/95 text-[#ffd47a]'
                      }`}
                      style={{ left: `${ft.xPct}%`, top: `${ft.yPct}%` }}
                    >
                      {ft.text}
                    </span>
                  ))}
                </div>

                {/* Bottom Source Power Input Port Indicator */}
                <div className="mt-1.5 grid grid-cols-4 gap-1.5 px-0.5 sm:gap-2">
                  {Array.from({ length: 4 }, (_, col) => {
                    const isSrc = col === floorState.sourceCol;
                    return (
                      <div key={col} className="flex h-7 items-start justify-center">
                        {isSrc && (
                          <div className="flex items-center gap-1 rounded-b-md border-x border-b border-[#f5a623] bg-[#362612] px-2.5 py-0.5 text-[11px] font-semibold text-[#ffd47a]">
                            <Zap className="h-3 w-3" />
                            <span>Güç</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Ergonomic Android Thumb Action Dock */}
              <div className="grid w-full max-w-[460px] shrink-0 grid-cols-3 gap-2 lg:max-w-[490px]">
                <button
                  type="button"
                  onClick={handleCoolAction}
                  disabled={coolCooldown > 0 || battery < 8}
                  className="flex min-h-[54px] flex-col items-center justify-center rounded-xl border border-[#38bdf8]/40 bg-[#142530] px-2 text-[#bae6fd] transition hover:bg-[#19303e] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <div className="flex items-center gap-1 text-xs font-semibold">
                    <Fan className="h-4 w-4 text-[#38bdf8]" />
                    <span>Soğut</span>
                  </div>
                  <span className="font-mono-num text-[11px] text-[#7dd3fc]">
                    {coolCooldown > 0 ? `${coolCooldown.toFixed(1)}s` : '-8% Pil'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleEmpAction}
                  disabled={mods.empFreeUses <= 0 && battery < 16}
                  className={`flex min-h-[54px] flex-col items-center justify-center rounded-xl border px-2 transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 ${
                    activeSparks > 0
                      ? 'border-[#ef4444] bg-[#3b181b] text-[#fecaca]'
                      : 'border-[#f5a623]/40 bg-[#261f16] text-[#fde68a] hover:bg-[#302619]'
                  }`}
                >
                  <div className="flex items-center gap-1 text-xs font-semibold">
                    <Zap className="h-4 w-4" />
                    <span>EMP</span>
                  </div>
                  <span className="font-mono-num text-[11px] opacity-90">
                    {mods.empFreeUses > 0 ? `${mods.empFreeUses} Ücretsiz` : '-16% Pil'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenTuning}
                  disabled={!floorState.isCompletePath}
                  className={`flex min-h-[54px] flex-col items-center justify-center rounded-xl border px-2 transition active:scale-[0.97] ${
                    floorState.isCompletePath
                      ? 'border-[#34d399] bg-[#34d399] text-[#0c1b16] shadow-lg hover:bg-[#4ade80]'
                      : 'border-white/10 bg-[#1a232a] text-[#64748b] cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center gap-1 text-xs font-bold">
                    <Radio className="h-4 w-4" />
                    <span>Kilitle</span>
                  </div>
                  <span className="text-[11px] font-medium">
                    {floorState.isCompletePath ? 'Hazır' : 'Hattı Kur'}
                  </span>
                </button>
              </div>

              {/* Unobtrusive Optional Supply Drop Button when Battery drops low */}
              {batLow && !supplyDropUsed && phase === 'PLAYING' && (
                <button
                  type="button"
                  disabled={adBusy}
                  onClick={() => void requestRewardedAd('battery_drop')}
                  className="flex min-h-[40px] items-center gap-2 rounded-lg border border-[#34d399]/50 bg-[#102d23]/95 px-3.5 text-xs font-semibold text-[#6ee7b7] shadow-md hover:bg-[#153c2f] disabled:opacity-50"
                >
                  <BatteryCharging className="h-4 w-4" />
                  <span>
                    {adBusy ? 'Reklam Yükleniyor...' : 'Yedek Pil Paketi Al (+%40 · Reklam)'}
                  </span>
                </button>
              )}
            </section>

            {/* Desktop Right Rail: Detailed Live Telemetry & Storm Monitor */}
            <aside className="hidden lg:flex lg:flex-col lg:justify-between lg:gap-4 lg:rounded-2xl lg:border lg:border-white/10 lg:bg-[#151c22]/85 lg:p-4 lg:backdrop-blur-sm">
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-[#94a3b8]">Kule Kaynakları</p>
                  <div className="mt-3 space-y-3">
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#cbd5e1]">Isı · {heatStatus}</span>
                        <span className={`font-mono-num font-semibold ${heatColor}`}>
                          {Math.round(heat)}°C / 100°C
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#0d1317]">
                        <div
                          className={`h-full transition-[width] duration-150 ${heatBar}`}
                          style={{ width: `${heat}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#cbd5e1]">Batarya</span>
                        <span className={`font-mono-num font-semibold ${batColor}`}>
                          %{Math.round(battery)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#0d1317]">
                        <div
                          className={`h-full transition-[width] duration-150 ${batBar}`}
                          style={{ width: `${battery}%` }}
                        />
                      </div>
                    </div>

                    <div className="border-t border-white/10 pt-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#cbd5e1]">Bant Genişliği</span>
                        <span className="font-mono-num font-semibold text-[#f5a623]">
                          {floorState.activeBandwidth} Mbps
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs">
                        <span className="text-[#cbd5e1]">Sonraki Parazit</span>
                        <span
                          className={`font-mono-num font-semibold ${
                            stormCountdown <= 3.5 ? 'text-[#f87171]' : 'text-[#e2e8f0]'
                          }`}
                        >
                          {stormCountdown.toFixed(1)} sn
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs">
                        <span className="text-[#cbd5e1]">Toplanan Hurda</span>
                        <span className="font-mono-num font-semibold text-[#34d399]">
                          +{runScrap}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bonus Module Legend */}
                <div className="border-t border-white/10 pt-3 text-xs text-[#94a3b8]">
                  <p className="mb-2 font-medium text-[#cbd5e1]">Grid Modülleri</p>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <BatteryCharging className="h-3.5 w-3.5 text-[#34d399]" />
                      <span>Akü · +18% batarya yeniler</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Fan className="h-3.5 w-3.5 text-[#38bdf8]" />
                      <span>Fan · -16°C ısı düşürür</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Radio className="h-3.5 w-3.5 text-[#f5a623]" />
                      <span>Röle · Bant ve skor artırır</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Zap className="h-3.5 w-3.5 text-[#f87171]" />
                      <span>Parazit · Dokun ve temizle</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2 border-t border-white/10 pt-3">
                <p className="text-[11px] text-[#7c8b99]">
                  Kısayollar: Boşluk (Soğut/Kilitle) · E (EMP) · P (Duraklat)
                </p>
                <PWAInstallButton compact />
              </div>
            </aside>
          </main>
        </div>
      )}

      {/* Frequency Lock Oscilloscope Mini-Puzzle */}
      {phase === 'TUNING' && (
        <FrequencyLockModal
          floor={floorState.floor}
          puzzle={tuningPuzzle}
          battery={battery}
          stormActive={activeSparks > 0 || stormCountdown < 4}
          onLockSuccess={handleFrequencyLockSuccess}
          onAutoTune={() => setBattery((b) => Math.max(1, b - 15))}
        />
      )}

      {/* Every-2-Floors Salvage Upgrade Picker */}
      {phase === 'UPGRADE' && (
        <UpgradeModal
          floor={floorState.floor}
          choices={upgradeChoices}
          onPick={handlePickUpgrade}
        />
      )}

      {/* Rewarded Ad Simulation Modal (Web Preview Fallback) */}
      {phase === 'AD_REWARD' && (
        <AdRewardModal
          kind={adKind}
          onComplete={handleCompleteAdReward}
          onCancel={() =>
            setPhase(adKind === 'battery_drop' ? 'PLAYING' : 'GAME_OVER')
          }
        />
      )}

      {/* Pause Modal */}
      {phase === 'PAUSED' && (
        <PauseModal
          floor={floorState.floor}
          score={score}
          muted={save.muted}
          onResume={() => setPhase('PLAYING')}
          onRestart={startNewRun}
          onHome={() => setPhase('TITLE')}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Game Over Modal */}
      {phase === 'GAME_OVER' && (
        <GameOverModal
          floor={floorState.floor}
          score={score}
          bestFloor={Math.max(save.bestFloor, floorState.floor)}
          scrapEarned={runScrap}
          reason={failReason}
          reviveUsed={reviveUsed}
          doubleScrapUsed={doubleScrapUsed}
          adBusy={adBusy}
          onRevive={() => void requestRewardedAd('revive')}
          onDoubleScrap={() => void requestRewardedAd('double_scrap')}
          onRestart={() => void handleRestartFromGameOver()}
          onHome={() => setPhase('TITLE')}
        />
      )}
    </div>
  );
}
