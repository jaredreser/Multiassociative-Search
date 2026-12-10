import test from 'node:test';
import assert from 'node:assert/strict';
import { AssociativeModel, CONCEPTS, PRESETS, associationStrength, scoreCandidates } from '../dist/model.js';

test('the curated vocabulary and presets are complete and valid', () => {
  assert.ok(CONCEPTS.length >= 60 && CONCEPTS.length <= 90);
  assert.equal(new Set(CONCEPTS.map(concept => concept.id)).size, CONCEPTS.length);
  for (const preset of PRESETS) {
    assert.equal(new AssociativeModel(preset.id).getSnapshot().active.length, 4);
  }
});

test('independent cues jointly recover the article examples', () => {
  assert.equal(new AssociativeModel('river').getSnapshot().winner, 'river');
  assert.equal(new AssociativeModel('rescue').getSnapshot().winner, 'firefighters');
  assert.equal(new AssociativeModel('venus').getSnapshot().winner, 'venus');
  // Bank alone supports money slightly more strongly, while the complete
  // context selects river. The winner is not just the last cue's neighbor.
  assert.ok(associationStrength('bank', 'money') > associationStrength('bank', 'river'));
  const ranking = scoreCandidates(PRESETS[0].words);
  assert.ok(ranking.find(c => c.id === 'river').score > ranking.find(c => c.id === 'money').score);
});

test('each of the four cues measurably contributes to the selected association', () => {
  const active = [...PRESETS[0].words];
  const original = scoreCandidates(active).find(candidate => candidate.id === 'river');
  assert.equal(original.contributions.length, 4);
  assert.deepEqual(original.contributions.map(input => input.id), active);
  for (let cue = 0; cue < 4; cue += 1) {
    const altered = [...active];
    altered[cue] = 'piano';
    const score = scoreCandidates(altered).find(candidate => candidate.id === 'river').score;
    assert.ok(score < original.score, `Replacing cue ${active[cue]} should reduce river support`);
  }
});

test('scores and displayed contributions agree through 100 real updates', () => {
  const model = new AssociativeModel();
  let previous = model.getSnapshot();
  for (let i = 0; i < 100; i += 1) {
    for (const candidate of previous.candidates) {
      assert.ok(candidate.score >= 0 && candidate.score <= 1);
      assert.ok(candidate.rawScore >= candidate.score - 1e-12);
      assert.ok(candidate.noveltyPenalty >= 0 && candidate.noveltyPenalty < 1);
      assert.equal(candidate.contributions.length, 4);
      assert.ok(Math.abs(candidate.score - candidate.contributions.reduce((sum, input) => sum + input.value, 0)) < 1e-12);
      assert.ok(!previous.active.includes(candidate.id));
    }
    const next = model.step();
    assert.equal(next.active.length, 4);
    assert.equal(new Set(next.active).size, 4);
    assert.equal(next.active.filter(id => previous.active.includes(id)).length, 3);
    assert.ok(next.active.includes(previous.winner));
    assert.ok(!next.active.includes(previous.dropId));
    assert.equal(next.stateNumber, previous.stateNumber + 1);
    assert.ok(next.history.length <= 24);
    previous = next;
  }
});

test('reset reproduces the complete trajectory and oldest policy is explicit', () => {
  const model = new AssociativeModel('rescue');
  const trajectory = Array.from({ length: 30 }, () => model.step().active);
  model.reset('rescue');
  assert.deepEqual(Array.from({ length: 30 }, () => model.step().active), trajectory);
  model.setReplacement('oldest');
  for (let i = 0; i < 10; i += 1) {
    const snapshot = model.getSnapshot();
    assert.equal(snapshot.dropId, snapshot.active[0]);
    model.step();
  }
});

test('recently active candidates are discounted rather than silently excluded', () => {
  const model = new AssociativeModel('river');
  const previous = model.getSnapshot();
  const next = model.step();
  const departed = next.candidates.find(candidate => candidate.id === previous.dropId);
  assert.ok(departed.noveltyPenalty > 0);
  assert.ok(departed.score < departed.rawScore);
});

test('custom contexts reject invalid states and snapshots cannot mutate the model', () => {
  const model = new AssociativeModel();
  for (const words of [[], ['river'], ['river', 'river', 'water', 'rain'], ['river', 'water', 'rain', 'unknown']]) {
    assert.throws(() => model.setWords(words), RangeError);
  }
  assert.throws(() => model.setReplacement('random'), RangeError);
  assert.throws(() => model.reset('unknown'), RangeError);
  const snapshot = model.setWords(['moon', 'night', 'space', 'telescope']);
  assert.equal(snapshot.presetId, 'custom');
  snapshot.active[0] = 'unknown';
  snapshot.history[0].active[0] = 'unknown';
  assert.equal(model.getSnapshot().active[0], 'moon');
  assert.equal(model.getSnapshot().history[0].active[0], 'moon');
});
