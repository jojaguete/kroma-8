import { SecureStorage } from './storage.js';

export const BackendAdapter = {
  mode: 'local',
  loadProfile(defaults) { return SecureStorage.load(defaults); },
  saveProfile(profile) { SecureStorage.save(profile); },
  async claimWeeklyEventReward(currentZones) {
    return { ok: true, zones: currentZones };
  },
};
