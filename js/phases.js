export const PHASES = [
  { id: 1, name: 'Farol de Aurora', relic: 'lantern', icon: '🏮', linesGoal: 6, frostCount: 2, rewardCoins: 40, color: '#67e8f9' },
  { id: 2, name: 'Loto Violeta', relic: 'lotus', icon: '🪷', linesGoal: 8, frostCount: 3, rewardCoins: 60, color: '#c084fc' },
  { id: 3, name: 'Estrella Polar', relic: 'star', icon: '⭐', linesGoal: 10, frostCount: 3, rewardCoins: 80, color: '#5eead4' },
  { id: 4, name: 'Eclipse Índigo', relic: 'eclipse', icon: '🌙', linesGoal: 12, frostCount: 4, rewardCoins: 100, color: '#818cf8' },
  { id: 5, name: 'Prisma Rosa', relic: 'prism', icon: '💎', linesGoal: 15, frostCount: 5, rewardCoins: 150, color: '#f472b6' },
];

export function getPhase(index) {
  return PHASES[index % PHASES.length];
}
