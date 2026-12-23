import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const swc = require('next/dist/build/swc');
await swc.loadBindings();
const read = path => JSON.parse(fs.readFileSync(path, 'utf8'));
const data = read('lib/directory-round-cutoffs.json');
const phase2 = read('lib/onboarding-cutoffs.json');
const catalogue = read('lib/onboarding-catalogue.json');
const categories = read('lib/keam-categories.json');
const compile = path => swc.transformSync(fs.readFileSync(path, 'utf8'), { filename: path, jsc: { parser: { syntax: 'typescript', tsx: path.endsWith('.tsx') }, target: 'es2022', transform: { react: { runtime: 'automatic' } } }, module: { type: 'commonjs' } }).code;
function evaluate(path, imports) {
  const module = { exports: {} };
  vm.runInNewContext(compile(path), { module, exports: module.exports, require: id => Object.hasOwn(imports, id) ? imports[id] : require(id), console });
  return module.exports;
}
const historyModel=evaluate('lib/college-cutoff-history.ts',{'./college-cutoff-history.json':read('lib/college-cutoff-history.json')});
const helpers = evaluate('lib/directory-cutoffs.ts', { './college-cutoff-history':historyModel, './directory-round-cutoffs.json': data, './onboarding-cutoffs.json': phase2, './onboarding-catalogue.json': catalogue });
assert.equal(data.year, 2025);
assert.equal(data.phase1.length, 800);
assert.equal(data.phase3.length, 775);
assert.equal(data.spot.length, 0);
for (const rows of [data.phase1, phase2, data.phase3]) {
  assert.equal(new Set(rows.map(row => `${row.course}:${row.college}`)).size, rows.length);
  for (const row of rows) {
    assert(row.course >= 0 && row.course < catalogue.courses.length);
    assert.deepEqual(Object.keys(row.ranks).sort(), catalogue.categories.toSorted());
    for (const rank of Object.values(row.ranks)) assert(rank === null || Number.isInteger(rank) && rank > 0);
  }
}
// Independent values checked against the named official PDF cells/seat columns.
let kke = helpers.collegeRoundCutoffs(5, 'SM', 9000).get('KKE');
assert.deepEqual(Array.from(kke.rounds, round => round.rank), [8401, 9520, 10026, null]);
assert.deepEqual(Array.from(kke.rounds, round => round.withinCutoff), [false, true, true, false]);
assert.equal(kke.rounds[2].page, 186);
assert.equal(kke.highestRank, 10026);
assert(helpers.collegeRoundCutoffs(5, 'SM', 10026).get('KKE').rounds[2].withinCutoff);
assert(helpers.collegeRoundCutoffs(5, 'SM', 10027).get('KKE').rounds.every(round => !round.withinCutoff));
const ku = helpers.collegeRoundCutoffs(5, 'KU', 1).get('KKE');
assert.equal(ku.rounds[0].rank, 34281);
assert.equal(ku.rounds[2].rank, null); // Missing P3 category must not inherit P1/P2.
assert.equal(helpers.collegeRoundCutoffs(-1, 'SM', 1).size, 0);
assert(helpers.collegeRoundCutoffs(5, 'invalid', 1).get('KKE').rounds.every(round => round.rank === null && !round.withinCutoff));
assert(helpers.collegeRoundCutoffs(5, 'SM', null).get('KKE').rounds.every(round => !round.withinCutoff));
assert.equal(helpers.collegeRoundCutoffs(0, 'SM', 1).get('KKE').rounds[0].rank, 11530);
assert.equal(helpers.collegeRoundCutoffs(0, 'SM', 1).get('KKE').rounds[2].rank, 15332);

// Exercise the actual card render with different student inputs.
const journey = evaluate('lib/admission-journey.ts', {});
function renderCards(rank, course = '5', category = 'SM') {
  const react = { useState: initial => [typeof initial === 'function' ? initial() : initial, () => {}], useRef: value => ({ current: value }), useEffect() {}, useMemo: fn => fn() };
  const component = evaluate('components/college-directory.tsx', { react, 'next/link': function Link() {}, '@/lib/college-cutoff-history':historyModel, '@/lib/onboarding-catalogue.json': catalogue, '@/lib/keam-categories.json': categories, '@/lib/admission-journey': journey, '@/lib/directory-cutoffs': helpers }).default;
  const college = read('lib/cee-directory.json').find(item => item.id === 'geck');
  return component({ colleges: [college], saved: [], toggle() {}, onView() {}, admissionFilters: { course, rank, category } });
}
function nodes(node) {
  if (!node || typeof node !== 'object') return [];
  if (Array.isArray(node)) return node.flatMap(nodes);
  return [node, ...nodes(node.props?.children)];
}
for (const [rank, count] of [['9000', 2], ['10000', 1], ['10026', 1], ['10027', 0], ['', 0], ['bad-rank', 0]]) {
  const rendered = nodes(renderCards(rank));
  const tiles = rendered.filter(node => node.props?.className === 'directory-round');
  assert.equal(tiles.length, 4);
  assert.equal(tiles.filter(node => node.props['data-match']).length, count);
  assert.equal(rendered.find(node => node.type === 'article').props['data-eligible'], count > 0);
}
console.log('Passed: round provenance and counts, GECK official references, category/course isolation, exact cutoff boundaries, missing P3/spot data, invalid input, four tiles per card and eligibility through Phase 3 alone.');
