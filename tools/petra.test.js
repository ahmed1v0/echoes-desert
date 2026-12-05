import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  canWalkPetra, claimSurveyCache, newSurvey, readMark, surveyCache, surveyMarks, surveyor, turnSurveyDial
} from '../src/petra.js';

test('the survey requires all marks, the correct dial sequence and one cache claim', () => {
  const survey = newSurvey();
  assert.equal(readMark(survey, 'water'), false);
  survey.started = true;
  assert.equal(readMark(survey, 'unknown'), false);
  assert.equal(turnSurveyDial(survey, 'water'), 'locked');
  assert.equal(claimSurveyCache(survey), false);
  for (const { id } of surveyMarks) assert.equal(readMark(survey, id), true);
  assert.equal(readMark(survey, 'stone'), false);
  assert.equal(turnSurveyDial(survey, 'water'), 'aligned');
  assert.equal(turnSurveyDial(survey, 'sun'), 'reset');
  assert.equal(turnSurveyDial(survey, 'water'), 'aligned');
  assert.equal(turnSurveyDial(survey, 'stone'), 'aligned');
  assert.equal(turnSurveyDial(survey, 'sun'), 'opened');
  assert.equal(claimSurveyCache(survey), true);
  assert.equal(claimSurveyCache(survey), false);
  assert.equal(newSurvey().marks.size, 0);
});

test('survey destinations lie inside the accessible gorge and Treasury court', () => {
  for (const position of [surveyor, surveyCache, ...surveyMarks.map(mark => mark.position)]) {
    assert.equal(canWalkPetra(...position), true, String(position));
  }
  assert.equal(canWalkPetra(10, 4), false);
  assert.equal(canWalkPetra(0, -45), false);
});
