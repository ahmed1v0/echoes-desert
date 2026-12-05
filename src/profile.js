import sites from '../data/echoes.json' with { type: 'json' };
import { raceLimitMs } from './race.js';
import { hasOutfit, valleyLandmarkIds } from './progression.js';

export const profileKey = 'echoes-desert.profile';
export const profileDefaults = Object.freeze({
  version: 1, locale: 'ar', master: 100, music: 75, effects: 85, muted: false, complete: false,
  echoes: Object.freeze([]), completedChallenges: Object.freeze([]), campMornings: 0,
  treasuryDiscovered: false, surveyComplete: false, raceBestMs: null,
  valleyLandmarks: Object.freeze([]), outfit: 'valley'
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
    profile.surveyComplete = saved.surveyComplete === true;
    profile.treasuryDiscovered = saved.treasuryDiscovered === true || profile.surveyComplete;
    if (Number.isInteger(saved.raceBestMs) && saved.raceBestMs > 0 && saved.raceBestMs < raceLimitMs) {
      profile.raceBestMs = saved.raceBestMs;
    }
    if (profile.complete) profile.valleyLandmarks = [...valleyLandmarkIds];
    else if (Array.isArray(saved.valleyLandmarks)) {
      profile.valleyLandmarks = valleyLandmarkIds.filter(id => saved.valleyLandmarks.includes(id));
    }
    if (hasOutfit(saved.outfit, profile)) profile.outfit = saved.outfit;
    if (Number.isSafeInteger(saved.campMornings) && saved.campMornings >= 0) profile.campMornings = saved.campMornings;
    if (Array.isArray(saved.echoes)) profile.echoes = sites.map(site => site.id).filter(id => saved.echoes.includes(id));
    if (Array.isArray(saved.completedChallenges)) {
      profile.completedChallenges = sites.filter(site => site.challenge && profile.echoes.includes(site.id) &&
        saved.completedChallenges.includes(site.id)).map(site => site.id);
    }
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
