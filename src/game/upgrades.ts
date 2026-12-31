import { InRunUpgrade, RunModifiers, WorkshopLevels } from './types';

export interface WorkshopItemDef {
  key: keyof WorkshopLevels;
  label: string;
  desc: string;
  baseCost: number;
  costStep: number;
  perLevelLabel: string;
}

export const WORKSHOP_ITEMS: WorkshopItemDef[] = [
  {
    key: 'batteryCap',
    label: 'Çift Hücreli Akü',
    desc: 'Enerji tüketimini kalıcı düşürür',
    baseCost: 25,
    costStep: 25,
    perLevelLabel: '-%9 tüketim',
  },
  {
    key: 'coolingSink',
    label: 'Bakır Soğutucu',
    desc: 'Isı artışını yavaşlatır, soğutmayı güçlendirir',
    baseCost: 25,
    costStep: 25,
    perLevelLabel: '-%8 ısınma',
  },
  {
    key: 'stormShield',
    label: 'Paratoner Kafes',
    desc: 'Parazit dalgaları daha seyrek gelir',
    baseCost: 30,
    costStep: 30,
    perLevelLabel: '+1.8 sn aralık',
  },
  {
    key: 'signalGain',
    label: 'Yüksek Kazançlı Anten',
    desc: 'Bant genişliği ve hurda puanını artırır',
    baseCost: 30,
    costStep: 30,
    perLevelLabel: '+%15 skor',
  },
];

export function getWorkshopCost(item: WorkshopItemDef, level: number): number {
  return item.baseCost + level * item.costStep;
}

export function createInitialModifiers(workshop: WorkshopLevels): RunModifiers {
  return {
    heatMult: Math.max(0.5, 1 - workshop.coolingSink * 0.08),
    batteryDrainMult: Math.max(0.5, 1 - workshop.batteryCap * 0.09),
    stormIntervalBonus: workshop.stormShield * 1.8,
    tuneToleranceBonus: 0,
    scoreMult: 1 + workshop.signalGain * 0.15,
    coolPowerBonus: workshop.coolingSink * 3,
    empFreeUses: 1,
    shieldCharges: workshop.stormShield >= 3 ? 1 : 0,
  };
}

const UPGRADE_POOL: InRunUpgrade[] = [
  {
    id: 'copper_fin',
    title: 'Hurda Radyatör',
    effect: 'Isınma hızı -%22, soğutma +6°C',
    icon: 'cooler',
    rarity: 'Standart',
  },
  {
    id: 'li_pack',
    title: 'Kurtarılmış Lityum Paket',
    effect: '+35% anında batarya, tüketim -%18',
    icon: 'battery',
    rarity: 'Standart',
  },
  {
    id: 'wide_dish',
    title: 'Geniş Çanak Anten',
    effect: 'Frekans kilidi toleransı artar',
    icon: 'antenna',
    rarity: 'Nadir',
  },
  {
    id: 'faraday_coil',
    title: 'Faraday Bobini',
    effect: '+1 fırtına kalkanı ve +2.5 sn dalga süresi',
    icon: 'shield',
    rarity: 'Nadir',
  },
  {
    id: 'amp_relay',
    title: 'Çift Röle Yükseltici',
    effect: 'Bant genişliği ve skor +%40',
    icon: 'amp',
    rarity: 'Standart',
  },
  {
    id: 'emp_cap',
    title: 'EMP Kondansatör',
    effect: '+2 ücretsiz EMP temizleme hakkı',
    icon: 'emp',
    rarity: 'Standart',
  },
];

export function pickUpgradeChoices(count = 3): InRunUpgrade[] {
  const shuffled = [...UPGRADE_POOL].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export function applyInRunUpgrade(
  mods: RunModifiers,
  upgrade: InRunUpgrade
): { mods: RunModifiers; batteryDelta: number; heatDelta: number } {
  const next = { ...mods };
  let batteryDelta = 0;
  let heatDelta = 0;

  switch (upgrade.id) {
    case 'copper_fin':
      next.heatMult = Math.max(0.35, next.heatMult * 0.78);
      next.coolPowerBonus += 6;
      heatDelta = -18;
      break;
    case 'li_pack':
      next.batteryDrainMult = Math.max(0.35, next.batteryDrainMult * 0.82);
      batteryDelta = 35;
      break;
    case 'wide_dish':
      next.tuneToleranceBonus += 0.055;
      break;
    case 'faraday_coil':
      next.shieldCharges += 1;
      next.stormIntervalBonus += 2.5;
      break;
    case 'amp_relay':
      next.scoreMult += 0.4;
      break;
    case 'emp_cap':
      next.empFreeUses += 2;
      break;
  }

  return { mods: next, batteryDelta, heatDelta };
}
