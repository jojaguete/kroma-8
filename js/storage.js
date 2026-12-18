const KEY = 'kroma8_secure_v2';
const SALT = 'K8_2026_CLIENT_SIGN_v2';

function computeHash(str) {
  let h = 2166136261;
  const input = str + SALT;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

export const SecureStorage = {
  load(defaults) {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return { ...defaults };
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.payload !== 'string' || !parsed.sig) {
        return { ...defaults };
      }
      if (computeHash(parsed.payload) !== parsed.sig) {
        return { ...defaults };
      }
      return { ...defaults, ...JSON.parse(parsed.payload) };
    } catch {
      return { ...defaults };
    }
  },

  save(data) {
    const payload = JSON.stringify(data);
    const sig = computeHash(payload);
    localStorage.setItem(KEY, JSON.stringify({ payload, sig }));
  },
};
