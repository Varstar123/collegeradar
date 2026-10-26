import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const source = fs.readFileSync('lib/keam-assessment.ts', 'utf8');
const { engineeringAreas, assessmentQuestions: questions, answeredQuestionCount, buildAssessmentResult } = await import('data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(source)).toString('base64'));
const catalogue = JSON.parse(fs.readFileSync('lib/onboarding-catalogue.json', 'utf8'));
assert.equal(questions.length, 25);
assert.equal(new Set(questions.map(q => q.id)).size, 25);
assert.equal(questions.filter(q => q.kind === 'reasoning').length, 15);
assert.equal(questions.filter(q => q.kind === 'interest').length, 10);
for (const area of engineeringAreas) {
  assert.equal(questions.filter(q => q.area === area.id && q.kind === 'reasoning').length, 3);
  assert.equal(questions.filter(q => q.area === area.id && q.kind === 'interest').length, 2);
  assert.equal(new Set(area.courses).size, area.courses.length);
  for (const course of area.courses) assert(catalogue.courses.includes(course), `Unknown course: ${course}`);
}
assert.deepEqual(new Set(engineeringAreas.flatMap(area => area.courses)), new Set(catalogue.courses));

// Independent arithmetic checks for the authored answer keys, including units.
const expected = {
  functions: String(2 * 3 ** 2 + 1),
  parallel: `${1 / (1 / 6 + 1 / 3)} Ω`,
  'kinetic-energy': 'Four times as much',
  gradient: '3/4',
  dilution: `${(.5 * 100 / 250).toFixed(2)} mol/L`,
  probability: '1/4',
  power: `${12 ** 2 / 6} W`,
  acceleration: `${6 / 2} m/s²`,
  vectors: `${Math.hypot(3, 4)} N`,
  ph: `${10 ** (5 - 3)} times higher`,
  derivative: String(2 * 3 + 4),
  capacitance: `${20 / 10} μF`,
  efficiency: `${1200 / 4000 * 100}%`,
  pressure: `${(1000 * 10 * 2).toLocaleString('en-US')} Pa`,
  moles: `${(5.85 / 58.5).toFixed(2)} mol`,
};
for (const q of questions.filter(q => q.kind === 'reasoning')) {
  assert.equal(q.options.length, 4);
  assert.equal(new Set(q.options).size, 4);
  assert.equal(q.options[q.correct], expected[q.id], `Incorrect answer key for ${q.id}`);
  assert(q.explanation.trim());
}
const allAnswers = Object.fromEntries(questions.map(q => [q.id, q.kind === 'reasoning' ? q.correct : 3]));
const all = buildAssessmentResult(allAnswers);
assert.equal(all.correct, 15);
assert.equal(all.attempted, 15);
assert.equal(all.balancedInterests, true);
assert.equal(all.recommended.length, 5, 'Equal interests must not manufacture a single winner');
assert(all.scores.every(score => score.interest === 6 && score.correct === 3));
assert.equal(buildAssessmentResult({}), null);
const incomplete = { ...allAnswers };
delete incomplete.functions;
assert.equal(answeredQuestionCount(incomplete), 24);
assert.equal(buildAssessmentResult(incomplete), null);
for (const invalid of [-1, 5, 1.5, NaN, '2', null]) assert.equal(buildAssessmentResult({ ...allAnswers, functions: invalid }), null);
assert.equal(buildAssessmentResult({ ...allAnswers, 'coding-interest': 4 }), null);

const unsure = Object.fromEntries(questions.map(q => [q.id, q.kind === 'reasoning' ? 4 : 0]));
const noSignal = buildAssessmentResult(unsure);
assert.equal(noSignal.correct, 0);
assert.equal(noSignal.attempted, 0);
assert.equal(noSignal.noInterestSignal, true);
assert.equal(noSignal.recommended.length, 5);
const interestedOnly = { ...unsure, 'coding-interest': 3, 'data-interest': 3 };
const focused = buildAssessmentResult(interestedOnly);
assert.deepEqual(focused.recommended.map(area => area.id), ['computing']);
assert.equal(focused.scores[0].correct, 0, 'Unfamiliar topics must not erase a stated project interest');
const tied = { ...interestedOnly, 'sensors-interest': 2, 'power-interest': 2, 'machines-interest': 1, 'manufacturing-interest': 1, 'structures-interest': 1, 'water-interest': 1 };
assert.deepEqual(buildAssessmentResult(tied).recommended.map(area => area.id), ['computing', 'electronics', 'mechanical', 'civil']);
const changed = buildAssessmentResult({ ...interestedOnly, 'coding-interest': 0, 'data-interest': 0, 'process-interest': 3, 'materials-interest': 3 });
assert.deepEqual(changed.recommended.map(area => area.id), ['process']);
const wrong = Object.fromEntries(questions.map(q => [q.id, q.kind === 'reasoning' ? (q.correct + 1) % 4 : 0]));
assert.equal(buildAssessmentResult(wrong).correct, 0);
assert.equal(buildAssessmentResult(wrong).attempted, 15);
console.log('PASS: 25 unique questions, independently checked answer keys, balanced 3+2 coverage per area, all 51 CEE course labels, incomplete/invalid answer rejection, separate interest/topic scores, uncertain answers, tied recommendations, no-interest handling and changed answers.');
