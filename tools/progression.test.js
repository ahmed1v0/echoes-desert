import assert from 'node:assert/strict';
import { test } from 'node:test';
import { profileDefaults } from '../src/profile.js';
import { expeditionProgress, hasOutfit } from '../src/progression.js';

test('unique milestones determine level, coins, outfit eligibility and achievements', () => {
  const progress = {
    ...profileDefaults, valleyLandmarks: ['pillars'], treasuryDiscovered: true, surveyComplete: true, raceBestMs: 9000
  };
  const results = expeditionProgress(progress);
  assert.deepEqual(results, {
    level: 3, xp: 215, coins: 73, regions: 2,
    achievements: { first: true, petra: true, runner: true, treasure: true, jordan: true }
  });
  assert.deepEqual(expeditionProgress({ ...progress, raceBestMs: 8000 }), results);
  assert.equal(hasOutfit('survey', profileDefaults), false);
  assert.equal(hasOutfit('rider', progress), true);
});
