import sites from '../data/echoes.json' with { type: 'json' };

export const profileKey = 'echoes-desert.profile';
export const profileDefaults = Object.freeze({
  version: 1, locale: 'ar', master: 100, music: 75, effects: 85, muted: false, complete: false,
  echoes: Object.freeze([])
});

export function loadProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(profileKey));
    if (saved?.version !== profileDefaults.version) return { ...profileDefaults };
    const profile = { ...profileDefaults };
    if (saved.locale === 'en') profile.locale = 'en';
    for (const channel of ['master', 'music', 'effects']) {
      const value = saved[channel];
      if (Number.isInteger(value) && value >= 0 && value <= 100) profile[channel] = value;
    }
    profile.muted = saved.muted === true;
    profile.complete = saved.complete === true;
    if (Array.isArray(saved.echoes)) profile.echoes = sites.map(site => site.id).filter(id => saved.echoes.includes(id));
    return profile;
  } catch {
    return { ...profileDefaults };
  }
}

export function saveProfile(profile) {
  try {
    localStorage.setItem(profileKey, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
}
