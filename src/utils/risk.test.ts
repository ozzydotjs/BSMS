import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAge,
  calculateRiskScore,
  clampScore,
  deriveRiskLevel,
  isSeniorCitizen,
} from './risk';

test('clampScore bounds values between 1 and 5', () => {
  assert.equal(clampScore(0), 1);
  assert.equal(clampScore(6), 5);
  assert.equal(clampScore(3.6), 4);
  assert.equal(clampScore(NaN), 1);
});

test('calculateRiskScore multiplies clamped likelihood and consequence', () => {
  assert.equal(calculateRiskScore(2, 3), 6);
  assert.equal(calculateRiskScore(5, 5), 25);
  assert.equal(calculateRiskScore(0, 4), 4);
});

test('deriveRiskLevel classifies low, medium, and high thresholds accurately', () => {
  assert.equal(deriveRiskLevel(1), 'low');
  assert.equal(deriveRiskLevel(6), 'low');
  assert.equal(deriveRiskLevel(7), 'medium');
  assert.equal(deriveRiskLevel(14), 'medium');
  assert.equal(deriveRiskLevel(15), 'high');
  assert.equal(deriveRiskLevel(25), 'high');
});

test('calculateAge computes exact age accounting for birthday month/day', () => {
  const ref = new Date(2026, 10, 29); // Nov 29, 2026
  assert.equal(calculateAge('1991-05-10', ref), 35);
  assert.equal(calculateAge('1991-12-15', ref), 34);
  assert.equal(calculateAge('1966-11-29', ref), 60);
  assert.equal(calculateAge('1966-11-30', ref), 59);
  assert.equal(calculateAge('', ref), null);
});

test('isSeniorCitizen identifies residents aged 60 and above', () => {
  const ref = new Date(2026, 10, 29);
  assert.equal(isSeniorCitizen('1966-11-29', ref), true);
  assert.equal(isSeniorCitizen('1960-01-01', ref), true);
  assert.equal(isSeniorCitizen('1966-11-30', ref), false);
});
