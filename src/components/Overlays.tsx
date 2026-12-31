import React, { useEffect, useState } from 'react';
import {
  BatteryCharging,
  Fan,
  Play,
  Radio,
  RotateCcw,
  Shield,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
  Award,
  X,
} from 'lucide-react';
import {
  AdRewardKind,
  FailReason,
  InRunUpgrade,
  SaveData,
  WorkshopLevels,
} from '../game/types';
import { getWorkshopCost, WORKSHOP_ITEMS } from '../game/upgrades';
import { PWAInstallButton } from './PWAInstallButton';

/* ================= TITLE SCREEN ================= */
interface TitleScreenProps {
  save: SaveData;
  onStart: () => void;
  onBuyWorkshop: (key: keyof WorkshopLevels) => void;
  onToggleMute: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  save,
  onStart,
  onBuyWorkshop,
  onToggleMute,
}) => {
  const [tab, setTab] = useState<'play' | 'workshop'>('play');

  return (
    <div className="relative z-20 flex h-full w-full flex-col items-center justify-between overflow-y-auto px-5 py-6 sm:justify-center sm:py-10">
      {/* Top quiet utility bar */}
      <div className="flex w-full max-w-md items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-medium text-[#cbd5e1]">
          <span className="font-mono-num text-[#f5a623]">{save.totalScrap}</span>
          <span>Hurda</span>
          <span aria-hidden="true" className="text-[#64748b]">·</span>
          <span>Rekor Kat</span>
          <span className="font-mono-num text-[#f8fafc]">{save.bestFloor}</span>
        </div>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={save.muted ? 'Sesi aç' : 'Sesi kapat'}
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-[#161e24]/80 text-[#e2e8f0] hover:bg-[#202b34]"
        >
          {save.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>

      {/* Center Panel */}
      <div className="my-auto w-full max-w-md py-6">
        {/* Emblem + Title */}
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-[#f5a623]/40 bg-[#182026] shadow-xl">
            <img
              src="/src/assets/images/signal_tower_icon_1798713971551.jpg"
              alt="Sinyal Kulesi simgesi"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <p className="text-xs font-medium tracking-wider text-[#f5a623]">SCRAP OS EDITION</p>
          <h1 className="font-display mt-1 text-5xl font-bold leading-none tracking-tight text-[#f8fafc] sm:text-6xl">
            Sinyal Kulesi
          </h1>
          <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-[#cbd5e1]">
            Kabloları döndür, fırtına parazitlerini kes ve her katta frekansı kilitleyerek yukarı tırman.
          </p>
        </div>

        {/* Segmented Tabs: Oyna / Atölye */}
        <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-[#131a1f]/90 p-1">
          <button
            type="button"
            onClick={() => setTab('play')}
            className={`min-h-[44px] rounded-lg text-sm font-semibold transition whitespace-nowrap ${
              tab === 'play'
                ? 'bg-[#25313a] text-[#f8fafc]'
                : 'text-[#94a3b8] hover:text-[#e2e8f0]'
            }`}
          >
            Kuleye Çık
          </button>
          <button
            type="button"
            onClick={() => setTab('workshop')}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition whitespace-nowrap ${
              tab === 'workshop'
                ? 'bg-[#25313a] text-[#f8fafc]'
                : 'text-[#94a3b8] hover:text-[#e2e8f0]'
            }`}
          >
            <Wrench className="h-3.5 w-3.5" />
            <span>Atölye</span>
          </button>
        </div>

        {tab === 'play' ? (
          <div className="mt-4 rounded-2xl border border-white/10 bg-[#141c22]/88 p-5 backdrop-blur-sm">
            {/* Concise 3-step guide */}
            <div className="grid grid-cols-3 gap-3 border-b border-white/10 pb-4 text-center">
              <div>
                <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg bg-[#212c35] text-[#f5a623]">
                  <Radio className="h-4 w-4" />
                </div>
                <p className="mt-1.5 text-xs font-medium text-[#e2e8f0]">Kablo Bağla</p>
              </div>
              <div>
                <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg bg-[#212c35] text-[#34d399]">
                  <Zap className="h-4 w-4" />
                </div>
                <p className="mt-1.5 text-xs font-medium text-[#e2e8f0]">Parazit Kes</p>
              </div>
              <div>
                <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg bg-[#212c35] text-[#7dd3fc]">
                  <Fan className="h-4 w-4" />
                </div>
                <p className="mt-1.5 text-xs font-medium text-[#e2e8f0]">Isıyı Yönet</p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-[#94a3b8]">
              <span>En İyi Skor</span>
              <span className="font-mono-num text-sm font-semibold text-[#f8fafc]">
                {save.bestScore.toLocaleString('tr-TR')} MB
              </span>
            </div>

            <button
              type="button"
              onClick={onStart}
              className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#f5a623] px-5 py-3 text-base font-bold text-[#12171b] shadow-lg transition hover:bg-[#ffb63d] active:scale-[0.98]"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>Oyna</span>
            </button>

            <div className="mt-3">
              <PWAInstallButton />
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-white/10 bg-[#141c22]/90 p-4 backdrop-blur-sm">
            <div className="mb-3 flex items-center justify-between text-xs text-[#cbd5e1]">
              <span>Kalıcı Kule Geliştirmeleri</span>
              <span className="font-mono-num font-semibold text-[#f5a623]">
                {save.totalScrap} Hurda
              </span>
            </div>
            <div className="flex flex-col gap-2.5">
              {WORKSHOP_ITEMS.map((item) => {
                const level = save.workshop[item.key];
                const maxed = level >= 5;
                const cost = getWorkshopCost(item, level);
                const canAfford = !maxed && save.totalScrap >= cost;
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#1b242b] p-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-[#f1f5f9]">
                          {item.label}
                        </span>
                        <span className="font-mono-num text-[11px] text-[#94a3b8]">
                          Sv {level}/5
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#94a3b8]">{item.perLevelLabel}</p>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyWorkshop(item.key)}
                      className={`min-h-[44px] rounded-lg px-3.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                        maxed
                          ? 'bg-[#122621] text-[#6ee7b7]'
                          : canAfford
                            ? 'bg-[#f5a623] text-[#12171b] hover:bg-[#ffb63d] active:scale-[0.97]'
                            : 'bg-[#26323c] text-[#64748b] cursor-not-allowed'
                      }`}
                    >
                      {maxed ? 'Tamam' : `${cost} Hurda`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bottom spacer for vertical balance */}
      <p className="text-[11px] text-[#7c8b99]">
        Çevrimdışı oynanabilir · İlerleme bu cihazda saklanır
      </p>
    </div>
  );
};

/* ================= IN-RUN UPGRADE PICKER ================= */
interface UpgradeModalProps {
  floor: number;
  choices: InRunUpgrade[];
  onPick: (upgrade: InRunUpgrade) => void;
}

const UpgradeIcon: React.FC<{ icon: InRunUpgrade['icon'] }> = ({ icon }) => {
  switch (icon) {
    case 'battery':
      return <BatteryCharging className="h-5 w-5 text-[#34d399]" />;
    case 'cooler':
      return <Fan className="h-5 w-5 text-[#38bdf8]" />;
    case 'antenna':
      return <Radio className="h-5 w-5 text-[#f5a623]" />;
    case 'shield':
      return <Shield className="h-5 w-5 text-[#93c5fd]" />;
    case 'amp':
      return <Award className="h-5 w-5 text-[#fcd34d]" />;
    case 'emp':
      return <Zap className="h-5 w-5 text-[#fca5a5]" />;
  }
};

export const UpgradeModal: React.FC<UpgradeModalProps> = ({ floor, choices, onPick }) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#090d10]/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-[#f5a623]/40 bg-[#172026] p-5 shadow-2xl">
        <p className="text-xs font-medium text-[#f5a623]">Kat {floor} Tamamlandı</p>
        <h2 className="font-display mt-0.5 text-3xl font-bold text-[#f8fafc]">
          Hurda Modülü Seç
        </h2>
        <p className="mt-1 text-xs text-[#94a3b8]">
          Bir sonraki katlarda kuleyi güçlendirecek tek bir parça ekle.
        </p>

        <div className="mt-4 flex flex-col gap-2.5">
          {choices.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => onPick(u)}
              className="flex min-h-[68px] w-full items-center gap-3.5 rounded-xl border border-white/10 bg-[#1e2932] p-3.5 text-left transition hover:border-[#f5a623]/60 hover:bg-[#25323d] active:scale-[0.98]"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#141c22]">
                <UpgradeIcon icon={u.icon} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-[#f8fafc]">
                    {u.title}
                  </span>
                  <span className="text-[11px] text-[#94a3b8] shrink-0">{u.rarity}</span>
                </div>
                <p className="mt-0.5 text-xs text-[#cbd5e1]">{u.effect}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ================= REWARDED AD SIMULATION MODAL ================= */
interface AdRewardModalProps {
  kind: AdRewardKind;
  onComplete: () => void;
  onCancel: () => void;
}

export const AdRewardModal: React.FC<AdRewardModalProps> = ({ kind, onComplete, onCancel }) => {
  const [remaining, setRemaining] = useState(3);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const done = remaining === 0;
  const pct = ((3 - remaining) / 3) * 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090d10]/85 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl border border-[#f5a623]/40 bg-[#172026] p-5 text-center shadow-2xl">
        <p className="text-xs font-medium text-[#94a3b8]">Ödüllü Reklam Önizlemesi</p>
        <h3 className="font-display mt-1 text-2xl font-bold text-[#f8fafc]">
          {kind === 'revive'
            ? 'Acil Kurtarma Sinyali'
            : kind === 'double_scrap'
              ? 'Hurda İki Katına Çıksın'
              : 'Yedek Pil Paketi'}
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-[#cbd5e1]">
          {kind === 'revive'
            ? 'Süre dolunca ısı 35°C, batarya %60 olur ve tüm parazitler temizlenir.'
            : kind === 'double_scrap'
              ? 'Süre dolunca bu turda topladığın hurda miktarı iki katına çıkar.'
              : 'Süre dolunca kuleye +40% batarya ve -20°C soğutma takviyesi gelir.'}
        </p>

        <div className="mx-auto mt-5 flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#27343f] bg-[#11181e]">
          <span className="font-mono-num text-3xl font-bold text-[#f5a623]">
            {done ? '✓' : remaining}
          </span>
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#0f161b]">
          <div
            className="h-full bg-[#f5a623] transition-[width] duration-700 ease-linear"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[46px] flex-1 rounded-xl border border-white/15 bg-[#1e2932] px-4 text-sm font-medium text-[#cbd5e1] hover:bg-[#273440]"
          >
            Vazgeç
          </button>
          <button
            type="button"
            disabled={!done}
            onClick={onComplete}
            className={`min-h-[46px] flex-1 rounded-xl px-4 text-sm font-bold transition ${
              done
                ? 'bg-[#34d399] text-[#0c1b16] hover:bg-[#4ade80]'
                : 'bg-[#2a3640] text-[#64748b] cursor-not-allowed'
            }`}
          >
            {done ? 'Ödülü Al' : 'Bekleniyor'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ================= PAUSE MODAL ================= */
interface PauseModalProps {
  floor: number;
  score: number;
  muted: boolean;
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
  onToggleMute: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  floor,
  score,
  muted,
  onResume,
  onRestart,
  onHome,
  onToggleMute,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#090d10]/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xs rounded-2xl border border-white/15 bg-[#172026] p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-3xl font-bold text-[#f8fafc]">Duraklatıldı</h2>
          <button
            type="button"
            onClick={onResume}
            aria-label="Devam et"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[#94a3b8] hover:bg-white/5 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-2 flex items-center gap-2 text-xs text-[#94a3b8]">
          <span>Kat</span>
          <span className="font-mono-num text-[#f8fafc]">{floor}</span>
          <span aria-hidden="true">·</span>
          <span>Skor</span>
          <span className="font-mono-num text-[#f8fafc]">{score.toLocaleString('tr-TR')} MB</span>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#f5a623] text-sm font-bold text-[#12171b] hover:bg-[#ffb63d]"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Devam Et</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#1f2a33] text-sm font-medium text-[#e2e8f0] hover:bg-[#273541]"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            <span>{muted ? 'Sesi Aç' : 'Sesi Kapat'}</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#1f2a33] text-sm font-medium text-[#e2e8f0] hover:bg-[#273541]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Yeniden Başlat</span>
          </button>
          <button
            type="button"
            onClick={onHome}
            className="min-h-[44px] w-full rounded-xl text-sm font-medium text-[#94a3b8] hover:bg-white/5 hover:text-[#e2e8f0]"
          >
            Ana Menü
          </button>
          <PWAInstallButton compact />
        </div>
      </div>
    </div>
  );
};

/* ================= GAME OVER MODAL ================= */
interface GameOverModalProps {
  floor: number;
  score: number;
  bestFloor: number;
  scrapEarned: number;
  reason: FailReason;
  reviveUsed: boolean;
  doubleScrapUsed: boolean;
  adBusy: boolean;
  onRevive: () => void;
  onDoubleScrap: () => void;
  onRestart: () => void;
  onHome: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  floor,
  score,
  bestFloor,
  scrapEarned,
  reason,
  reviveUsed,
  doubleScrapUsed,
  adBusy,
  onRevive,
  onDoubleScrap,
  onRestart,
  onHome,
}) => {
  const isNewRecord = floor >= bestFloor && floor > 1;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#090d10]/82 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl border border-[#ef4444]/40 bg-[#172026] p-5 shadow-2xl">
        <p className="text-xs font-medium text-[#fca5a5]">
          {reason.title}
        </p>
        <h2 className="font-display mt-1 text-4xl font-bold text-[#f8fafc]">
          Bağlantı Koptu
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#cbd5e1]">{reason.detail}</p>

        {/* Summary Metrics */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-[#11181e] p-3 text-center">
          <div>
            <p className="text-[11px] text-[#94a3b8]">Kat</p>
            <p className="font-mono-num text-xl font-bold text-[#f8fafc]">
              {floor}
            </p>
          </div>
          <div className="border-x border-white/10">
            <p className="text-[11px] text-[#94a3b8]">Skor</p>
            <p className="font-mono-num text-xl font-bold text-[#f5a623]">
              {score}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#94a3b8]">Hurda</p>
            <p className="font-mono-num text-xl font-bold text-[#34d399]">
              +{scrapEarned}
            </p>
          </div>
        </div>

        {isNewRecord && (
          <p className="mt-2.5 text-center text-xs font-semibold text-[#f5a623]">
            Yeni kule yüksekliği rekoru
          </p>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          {!reviveUsed && (
            <button
              type="button"
              disabled={adBusy}
              onClick={onRevive}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl border border-[#34d399]/50 bg-[#123328] px-4 text-sm font-bold text-[#6ee7b7] transition hover:bg-[#174234] active:scale-[0.98] disabled:opacity-50"
            >
              <BatteryCharging className="h-4 w-4" />
              <span>{adBusy ? 'Reklam Yükleniyor...' : 'Reklam İzle · Kurtar (+1 Can)'}</span>
            </button>
          )}
          {!doubleScrapUsed && scrapEarned > 0 && (
            <button
              type="button"
              disabled={adBusy}
              onClick={onDoubleScrap}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#f5a623]/45 bg-[#292014] px-4 text-sm font-semibold text-[#ffd47a] transition hover:bg-[#362a19] active:scale-[0.98] disabled:opacity-50"
            >
              <Award className="h-4 w-4" />
              <span>{adBusy ? 'Bekleyin...' : `Reklam İzle · Hurdayı 2x Yap (+${scrapEarned})`}</span>
            </button>
          )}
          <button
            type="button"
            disabled={adBusy}
            onClick={onRestart}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#f5a623] px-4 text-sm font-bold text-[#12171b] hover:bg-[#ffb63d] active:scale-[0.98] disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Tekrar Dene</span>
          </button>
          <button
            type="button"
            disabled={adBusy}
            onClick={onHome}
            className="min-h-[44px] w-full rounded-xl text-sm font-medium text-[#94a3b8] hover:bg-white/5 hover:text-[#e2e8f0] disabled:opacity-50"
          >
            Atölye ve Ana Menü
          </button>
        </div>
      </div>
    </div>
  );
};
