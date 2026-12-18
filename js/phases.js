import { PROGRESSION } from './config.js';

export const PHASES = [
  {
    id: 1, name: 'Farol de Aurora', relic: 'lantern', icon: '🏮', color: '#5eead4',
    perkText: '+15% monedas al completar niveles',
    bgGradient: 'radial-gradient(circle at 20% 10%, rgba(94,234,212,0.2), transparent 45%), linear-gradient(180deg, #10203a 0%, #091022 100%)'
  },
  {
    id: 2, name: 'Loto Violeta', relic: 'lotus', icon: '🪷', color: '#a78bfa',
    perkText: '+20% carga de Fiebre Lumínica',
    bgGradient: 'radial-gradient(circle at 80% 15%, rgba(167,139,250,0.24), transparent 48%), linear-gradient(180deg, #1e1538 0%, #0d0a1f 100%)'
  },
  {
    id: 3, name: 'Estrella Polar', relic: 'star', icon: '⭐', color: '#38bdf8',
    perkText: 'Más probabilidad de Bloques Núcleo ×2',
    bgGradient: 'radial-gradient(circle at 50% 8%, rgba(56,189,248,0.24), transparent 48%), linear-gradient(180deg, #0d2238 0%, #07101f 100%)'
  },
  {
    id: 4, name: 'Eclipse Índigo', relic: 'eclipse', icon: '🌙', color: '#818cf8',
    perkText: '+1 Cambiar (Reroll) extra al empezar',
    bgGradient: 'radial-gradient(circle at 50% 15%, rgba(129,140,248,0.22), transparent 50%), linear-gradient(180deg, #111635 0%, #060814 100%)'
  },
  {
    id: 5, name: 'Prisma Rosa', relic: 'prism', icon: '💎', color: '#f472b6',
    perkText: 'Escudo: rompe 1 línea al quedarte sin espacio',
    bgGradient: 'radial-gradient(circle at 25% 18%, rgba(244,114,182,0.22), transparent 48%), linear-gradient(180deg, #2a1230 0%, #110817 100%)'
  },
];

export function getLevelInfo(levelNum) {
  const zero = Math.max(0, levelNum - 1);
  const levelsPerCycle = PROGRESSION.LEVELS_PER_ZONE * PROGRESSION.ZONES_PER_CYCLE;
  const cycle = Math.floor(zero / levelsPerCycle) + 1;
  const posInCycle = zero % levelsPerCycle;
  const zoneInCycle = Math.floor(posInCycle / PROGRESSION.LEVELS_PER_ZONE);
  const levelInZone = (posInCycle % PROGRESSION.LEVELS_PER_ZONE) + 1;
  const phase = PHASES[zoneInCycle];

  const linesGoal = Math.min(20, 4 + Math.floor(levelInZone / 9) + zoneInCycle + (cycle - 1) * 2);
  const frostCount = Math.min(10, 1 + Math.floor(levelInZone / 12) + Math.floor(zoneInCycle / 2) + (cycle - 1));
  const coinMult = 1 + (cycle - 1) * 0.5;
  const baseCoins = 10 + Math.floor(zoneInCycle * 2) + (levelNum % 10 === 0 ? 15 : 0);
  const rewardCoins = Math.round(baseCoins * coinMult);

  return {
    levelNum,
    cycle,
    zoneInCycle,
    levelInZone,
    phase,
    linesGoal,
    frostCount,
    rewardCoins,
    coinMult,
  };
}
