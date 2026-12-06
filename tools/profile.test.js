import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadProfile, profileDefaults, profileKey, saveProfile } from '../src/profile.js';

test('player profiles round trip while defaults and malformed data stay safe', () => {
  const storage = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) }
  });
  assert.deepEqual(loadProfile(), profileDefaults);
  const profile = {
    ...profileDefaults, locale: 'en', master: 40, music: 0, effects: 100, muted: true, complete: true,
    echoes: ['ridge-stones'], completedChallenges: ['ridge-stones'], campMornings: 3,
    valleyLandmarks: ['pillars', 'arch', 'split', 'lookout']
  };
  assert.equal(saveProfile(profile), true);
  assert.deepEqual(loadProfile(), profile);
  storage.set(profileKey, JSON.stringify({ version: 1, locale: 'fr', master: -1, music: '20', effects: 31, complete: 'true', campMornings: -1 }));
  assert.deepEqual(loadProfile(), { ...profileDefaults, effects: 31 });
  storage.set(profileKey, JSON.stringify({
    version: 1, valleyLandmarks: ['arch', 'unknown', 'arch'], outfit: 'rider', raceBestMs: -10, surveyComplete: true
  }));
  assert.deepEqual(loadProfile(), {
    ...profileDefaults, valleyLandmarks: ['arch'], surveyComplete: true, treasuryDiscovered: true
  });
  storage.set(profileKey, JSON.stringify({ version: 1, raceBestMs: 10281, outfit: 'rider' }));
  assert.deepEqual(loadProfile(), { ...profileDefaults, raceBestMs: 10281, outfit: 'rider' });
  storage.set(profileKey, JSON.stringify({ version: 1, echoes: ['camp-thread', 'invalid', 'camp-thread'] }));
  assert.deepEqual(loadProfile(), { ...profileDefaults, echoes: ['camp-thread'] });
  storage.set(profileKey, JSON.stringify({
    version: 1, echoes: ['camp-thread', 'arch-shadow'], completedChallenges: ['arch-shadow', 'ridge-stones', 'camp-thread', 'camp-thread']
  }));
  assert.deepEqual(loadProfile(), { ...profileDefaults, echoes: ['camp-thread', 'arch-shadow'], completedChallenges: ['camp-thread'] });
  for (const invalid of ['{', '{"version":2,"complete":true}']) {
    storage.set(profileKey, invalid);
    assert.deepEqual(loadProfile(), profileDefaults);
  }
  Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('Storage disabled'); } });
  assert.deepEqual(loadProfile(), profileDefaults);
  assert.equal(saveProfile(profile), false);
});
