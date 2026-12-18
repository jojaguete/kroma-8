import { ECONOMY } from './config.js';
import { State } from './state.js';

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export const AdsManager = {
  getAdsUsedToday() {
    if (State.adsDate !== todayKey()) {
      State.adsDate = todayKey();
      State.adsUsedToday = 0;
      State.save();
    }
    return State.adsUsedToday;
  },

  getAdsRemaining() {
    return Math.max(0, ECONOMY.MAX_ADS_PER_DAY - this.getAdsUsedToday());
  },

  showRewardedAd({ buttonEl, onReward }) {
    if (this.getAdsRemaining() <= 0) return;

    const originalText = buttonEl ? buttonEl.textContent : '';
    if (buttonEl) {
      buttonEl.disabled = true;
      buttonEl.textContent = 'Viendo anuncio... (2s)';
    }

    setTimeout(() => {
      State.adsDate = todayKey();
      State.adsUsedToday = (State.adsUsedToday || 0) + 1;
      State.save();

      if (buttonEl) {
        buttonEl.disabled = false;
        buttonEl.textContent = originalText;
      }
      if (onReward) onReward();
    }, 2000);
  },
};
