/**
 * A small, inspectable associative model for the IU visualization.
 * This is a hand-authored semantic graph, not a trained neural network or a
 * measurement of biological activity. Every next concept is scored from the
 * current four concepts; there is no stored sequence of answers.
 */

const PALETTE = ['#efb86b', '#8dd0e5', '#b9a6ef', '#a7d29e', '#ed9dbd', '#a6bbf0', '#e6c783', '#97d4c4'];
const rows = [
  ['course', 'Course', '🧭', 'route flow education direction'],
  ['current', 'Current', '〰️', 'water flow movement electricity'],
  ['wet', 'Wet', '💧', 'water rain moisture touch'],
  ['bank', 'Bank', '🏞️', 'water shore landscape money finance'],
  ['river', 'River', '🏞️', 'water flow shore landscape route nature'],
  ['stream', 'Stream', '💦', 'water flow nature landscape'],
  ['water', 'Water', '💧', 'water moisture nature life'],
  ['rain', 'Rain', '🌧️', 'water weather moisture cloud'],
  ['ocean', 'Ocean', '🌊', 'water shore nature travel'],
  ['boat', 'Boat', '⛵', 'water travel transport route'],
  ['bridge', 'Bridge', '🌉', 'route water transport structure'],
  ['fish', 'Fish', '🐟', 'water animal life food'],
  ['shore', 'Shore', '🏖️', 'water land landscape nature'],
  ['forest', 'Forest', '🌲', 'tree plant nature land habitat'],
  ['tree', 'Tree', '🌳', 'tree plant nature life wood'],
  ['leaf', 'Leaf', '🍃', 'tree plant green nature'],
  ['root', 'Root', '🌱', 'tree plant soil growth'],
  ['soil', 'Soil', '🪴', 'soil land plant growth'],
  ['garden', 'Garden', '🌷', 'plant soil growth flower nature'],
  ['flower', 'Flower', '🌸', 'plant flower beauty growth'],
  ['seed', 'Seed', '🌱', 'plant growth food life'],
  ['sun', 'Sun', '☀️', 'light heat space growth weather'],
  ['light', 'Light', '💡', 'light vision energy'],
  ['rainbow', 'Rainbow', '🌈', 'light water weather color beauty'],
  ['red', 'Red', '🔴', 'color vision fire warning'],
  ['truck', 'Truck', '🚚', 'transport road rescue vehicle'],
  ['siren', 'Siren', '🚨', 'sound warning rescue alarm'],
  ['fire', 'Fire', '🔥', 'heat light danger rescue combustion'],
  ['firefighters', 'Firefighters', '🧑‍🚒', 'rescue fire warning people help'],
  ['smoke', 'Smoke', '🌫️', 'fire air warning combustion'],
  ['heat', 'Heat', '🌡️', 'heat fire energy cooking weather'],
  ['alarm', 'Alarm', '⏰', 'warning sound time rescue'],
  ['rescue', 'Rescue', '🛟', 'rescue people help danger'],
  ['ladder', 'Ladder', '🪜', 'structure rescue height tool'],
  ['helmet', 'Helmet', '🪖', 'rescue protection vehicle'],
  ['house', 'House', '🏠', 'structure home people shelter'],
  ['road', 'Road', '🛣️', 'route transport land travel'],
  ['car', 'Car', '🚗', 'transport road vehicle travel'],
  ['city', 'City', '🏙️', 'structure people transport home'],
  ['people', 'People', '🧑‍🤝‍🧑', 'people society help learning'],
  ['help', 'Help', '🤝', 'help rescue people society'],
  ['planet', 'Planet', '🪐', 'space orbit world nature'],
  ['goddess', 'Goddess', '🏛️', 'mythology beauty culture story'],
  ['beauty', 'Beauty', '✨', 'beauty art vision flower'],
  ['venus', 'Venus', '♀️', 'space planet mythology beauty flower'],
  ['space', 'Space', '🌌', 'space orbit science exploration'],
  ['earth', 'Earth', '🌍', 'space world land nature life'],
  ['moon', 'Moon', '🌙', 'space orbit night light'],
  ['star', 'Star', '⭐', 'space light night heat'],
  ['orbit', 'Orbit', '🛰️', 'space orbit movement route'],
  ['telescope', 'Telescope', '🔭', 'space vision science exploration'],
  ['night', 'Night', '🌃', 'night time dream sky'],
  ['music', 'Music', '🎵', 'sound music rhythm art'],
  ['rhythm', 'Rhythm', '🥁', 'music rhythm time movement'],
  ['melody', 'Melody', '🎶', 'music sound song art'],
  ['piano', 'Piano', '🎹', 'music sound instrument art'],
  ['song', 'Song', '🎼', 'music sound voice word story'],
  ['sound', 'Sound', '🔊', 'sound hearing energy'],
  ['ear', 'Ear', '👂', 'sound hearing body perception'],
  ['voice', 'Voice', '🗣️', 'sound voice word people'],
  ['brain', 'Brain', '🧠', 'mind memory learning body science'],
  ['neuron', 'Neuron', '🔬', 'mind memory network science body'],
  ['memory', 'Memory', '🧩', 'mind memory learning word picture'],
  ['thought', 'Thought', '💭', 'mind memory idea word imagination'],
  ['idea', 'Idea', '💡', 'mind idea learning imagination'],
  ['learning', 'Learning', '📚', 'learning memory education science'],
  ['book', 'Book', '📖', 'word story education learning'],
  ['word', 'Word', '🔤', 'word language meaning learning'],
  ['picture', 'Picture', '🖼️', 'picture vision art meaning memory'],
  ['story', 'Story', '📜', 'story word imagination culture'],
  ['dream', 'Dream', '💤', 'dream night mind imagination picture'],
  ['bread', 'Bread', '🍞', 'food cooking grain kitchen'],
  ['flour', 'Flour', '🌾', 'food grain cooking kitchen'],
  ['oven', 'Oven', '♨️', 'heat cooking kitchen tool'],
  ['kitchen', 'Kitchen', '🍳', 'food cooking kitchen home'],
  ['baking', 'Baking', '🥐', 'food cooking heat grain'],
  ['wheat', 'Wheat', '🌾', 'food grain plant growth'],
  ['food', 'Food', '🍽️', 'food life taste cooking'],
  ['apple', 'Apple', '🍎', 'food plant tree taste color'],
  ['taste', 'Taste', '👅', 'food taste body perception'],
  ['money', 'Money', '💰', 'money finance exchange society'],
  ['loan', 'Loan', '🏦', 'money finance exchange'],
  ['finance', 'Finance', '🪙', 'money finance society'],
  ['school', 'School', '🏫', 'education learning people structure'],
  ['path', 'Path', '🥾', 'route land travel exploration'],
  ['travel', 'Travel', '🧳', 'travel transport exploration route'],
  ['mountain', 'Mountain', '🏔️', 'land nature landscape height'],
  ['air', 'Air', '🌬️', 'air weather sky movement'],
  ['cloud', 'Cloud', '☁️', 'cloud weather sky water'],
  ['window', 'Window', '🪟', 'vision light structure home'],
];

export const CONCEPTS = Object.freeze(rows.map(([id, label, emoji, tags], index) => Object.freeze({
  id, label, emoji, color: PALETTE[index % PALETTE.length], tags: Object.freeze(tags.split(' ')),
})));
const byId = new Map(CONCEPTS.map(concept => [concept.id, concept]));

export const PRESETS = Object.freeze([
  { id: 'river', label: 'A river takes shape', description: 'Four different cues converge on a shared association.', words: ['course', 'current', 'wet', 'bank'] },
  { id: 'rescue', label: 'An emergency unfolds', description: 'Color, a vehicle, a sound, and an event combine.', words: ['red', 'truck', 'siren', 'fire'] },
  { id: 'venus', label: 'A surprising connection', description: 'A planet, a flower, a goddess, and beauty share a name.', words: ['planet', 'flower', 'goddess', 'beauty'] },
  { id: 'music', label: 'A musical thought', description: 'Different components of a musical experience become coactive.', words: ['rhythm', 'melody', 'piano', 'sound'] },
  { id: 'garden', label: 'Something grows', description: 'A seed and its surroundings suggest a living place.', words: ['seed', 'soil', 'sun', 'water'] },
  { id: 'bread', label: 'In the kitchen', description: 'Ingredients, tools, and a setting suggest what comes next.', words: ['flour', 'oven', 'heat', 'kitchen'] },
  { id: 'memory', label: 'Thinking about thought', description: 'Words and images meet learning and the brain.', words: ['word', 'picture', 'brain', 'learning'] },
].map(preset => Object.freeze({ ...preset, words: Object.freeze(preset.words) })));

// Undirected, authored associations represent illustrative long-term knowledge.
// Multiple strong edges can jointly favor a candidate, including combinations
// that have never appeared as a preset or earlier state.
const links = new Map();
function link(hub, neighbors) {
  for (const [neighbor, weight] of Object.entries(neighbors)) {
    links.set([hub, neighbor].sort().join('|'), weight);
  }
}
link('river', { course: .94, current: .98, wet: .91, bank: .96, water: .94, stream: .91, bridge: .81, boat: .78, fish: .79, shore: .88, ocean: .66, rain: .68 });
link('money', { bank: .99, finance: .97, loan: .96, people: .44 });
link('firefighters', { red: .85, truck: .97, siren: .99, fire: .99, rescue: .96, ladder: .87, helmet: .92, help: .92, smoke: .88, house: .69, water: .7 });
link('fire', { smoke: .97, heat: .98, alarm: .88, red: .8, light: .86, rescue: .79, house: .63 });
link('rescue', { help: .98, people: .89, siren: .86, alarm: .85, ladder: .78, truck: .7, helmet: .75 });
link('venus', { planet: .96, flower: .91, goddess: .99, beauty: .97, space: .88, earth: .71, orbit: .83, star: .65, telescope: .72 });
link('garden', { seed: .95, soil: .94, sun: .88, water: .91, flower: .95, tree: .82, leaf: .79, root: .86, rain: .77, beauty: .76 });
link('tree', { leaf: .96, root: .95, forest: .96, soil: .85, seed: .82, apple: .85, sun: .7, water: .74 });
link('forest', { mountain: .83, path: .8, air: .64, river: .7, soil: .78, rain: .74 });
link('music', { rhythm: .99, melody: .99, piano: .98, sound: .92, song: .98, voice: .87, ear: .86, beauty: .67 });
link('song', { word: .86, voice: .96, melody: .98, rhythm: .92, story: .78, memory: .66 });
link('bread', { flour: .99, oven: .98, heat: .91, kitchen: .96, wheat: .97, food: .94, baking: .99, taste: .83 });
link('baking', { oven: .88, flour: .86, heat: .82, kitchen: .86, food: .83 });
link('memory', { word: .94, picture: .96, brain: .98, learning: .99, neuron: .94, thought: .94, idea: .78, book: .75, dream: .8, story: .82 });
link('thought', { brain: .93, idea: .98, word: .86, picture: .84, dream: .87, learning: .85, neuron: .83 });
link('learning', { book: .95, school: .97, course: .85, word: .84, idea: .82, people: .72 });
link('story', { book: .97, word: .94, dream: .83, picture: .82, idea: .81, people: .72 });
link('space', { planet: .98, moon: .96, star: .97, telescope: .98, orbit: .97, earth: .98, night: .83, travel: .65 });
link('night', { moon: .94, star: .96, dream: .87, window: .57 });
link('rain', { cloud: .98, wet: .98, water: .96, rainbow: .87, air: .64, soil: .76 });
link('rainbow', { red: .81, sun: .9, light: .96, beauty: .91, cloud: .77 });
link('travel', { road: .92, car: .95, boat: .9, path: .88, city: .82, mountain: .76, course: .77 });
link('house', { window: .96, kitchen: .93, people: .82, city: .77, light: .71 });
link('neuron', { brain: .99, learning: .91, idea: .79, light: .47 });

export const MODEL_DESCRIPTION = Object.freeze({
  name: 'Illustrative associative model',
  summary: 'All four active concepts jointly score inactive concepts using authored associations and shared semantic features. Three concepts persist as one is replaced.',
  scoring: 'Each cue supplies an affinity. A shared-context factor rewards balanced support from multiple cues. Recent concepts receive a recency discount. The four displayed contributions sum to the candidate score.',
  anatomy: 'Neural locations and activation are schematic. The graph is hand-authored, not a trained whole-brain simulation.',
});

function validateActive(active) {
  if (!Array.isArray(active) || active.length !== 4) throw new RangeError('Choose exactly four concepts.');
  if (new Set(active).size !== 4) throw new RangeError('Choose four different concepts.');
  for (const id of active) if (!byId.has(id)) throw new RangeError(`Unknown concept: ${id}`);
}

/** Pairwise affinity, in [0, 1], before the four-cue combination. */
export function associationStrength(sourceId, candidateId) {
  if (!byId.has(sourceId) || !byId.has(candidateId)) throw new RangeError('Unknown concept.');
  if (sourceId === candidateId) return 1;
  const a = byId.get(sourceId).tags;
  const b = byId.get(candidateId).tags;
  const overlap = a.reduce((count, tag) => count + Number(b.includes(tag)), 0) / Math.sqrt(a.length * b.length);
  const semantic = .045 + .64 * overlap;
  return Math.max(semantic, links.get([sourceId, candidateId].sort().join('|')) || 0);
}

/**
 * Scores are support strengths, not probabilities. Their range is [0, 1].
 * A multiplicative shared-context factor reduces single-cue dominance:
 * score = mean(affinities) * (geometricMean / mean)^0.7 * recencyMultiplier.
 */
export function scoreCandidates(active, history = []) {
  validateActive(active);
  const lastState = history.at(-1)?.stateNumber || 1;
  const lastSeen = new Map();
  for (const state of history) for (const id of state.active) lastSeen.set(id, state.stateNumber);
  return CONCEPTS.filter(concept => !active.includes(concept.id)).map(concept => {
    const affinities = active.map(id => associationStrength(id, concept.id));
    const mean = affinities.reduce((a, b) => a + b, 0) / 4;
    const geometricMean = Math.exp(affinities.reduce((sum, value) => sum + Math.log(value), 0) / 4);
    const jointFactor = Math.min(1, Math.pow(geometricMean / mean, .7));
    const seen = lastSeen.get(concept.id);
    const noveltyPenalty = seen === undefined ? 0 : .76 * Math.exp(-(lastState - seen) / 5);
    const noveltyMultiplier = 1 - noveltyPenalty;
    const contributions = active.map((id, index) => ({ id, affinity: affinities[index], value: affinities[index] * jointFactor * noveltyMultiplier / 4 }));
    const score = contributions.reduce((sum, input) => sum + input.value, 0);
    return { id: concept.id, score, rawScore: mean * jointFactor, contributions, noveltyPenalty, noveltyMultiplier, jointFactor, supportCount: affinities.filter(value => value >= .2).length };
  }).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

export class AssociativeModel {
  constructor(presetId = 'river') {
    this.replacement = 'adaptive';
    this.reset(presetId);
  }

  reset(presetId = 'river') {
    const preset = PRESETS.find(item => item.id === presetId);
    if (!preset) throw new RangeError(`Unknown starting context: ${presetId}`);
    this.presetId = presetId;
    return this._initialize(preset.words);
  }

  setWords(ids) {
    validateActive(ids);
    this.presetId = 'custom';
    return this._initialize(ids);
  }

  _initialize(ids) {
    this.active = [...ids];
    this.stateNumber = 1;
    this.ages = new Map(ids.map((id, index) => [id, 4 - index]));
    this.history = [{ stateNumber: 1, active: [...ids], added: null, removed: null }];
    return this.getSnapshot();
  }

  setReplacement(policy) {
    if (!['adaptive', 'oldest'].includes(policy)) throw new RangeError('Replacement must be adaptive or oldest.');
    this.replacement = policy;
    return this.getSnapshot();
  }

  _chooseDrop(winner) {
    if (this.replacement === 'oldest') return this.active[0];
    // The new item and the other current items reinforce each active concept.
    // A small age penalty allows old context to gradually relinquish activity.
    return this.active.map(id => {
      const others = this.active.filter(other => other !== id);
      const mutualSupport = others.reduce((sum, other) => sum + associationStrength(id, other), 0) / 3;
      const support = .68 * associationStrength(id, winner) + .32 * mutualSupport - Math.min(.35, .018 * this.ages.get(id));
      return { id, support, age: this.ages.get(id) };
    }).sort((a, b) => a.support - b.support || b.age - a.age || a.id.localeCompare(b.id))[0].id;
  }

  getSnapshot() {
    const candidates = scoreCandidates(this.active, this.history);
    const winner = candidates[0].id;
    return {
      stateNumber: this.stateNumber,
      presetId: this.presetId,
      active: [...this.active],
      candidates,
      winner,
      dropId: this._chooseDrop(winner),
      replacement: this.replacement,
      ages: Object.fromEntries(this.ages),
      history: this.history.map(state => ({ ...state, active: [...state.active] })),
    };
  }

  step() {
    const { winner, dropId } = this.getSnapshot();
    this.active = this.active.filter(id => id !== dropId).concat(winner);
    const previousAges = this.ages;
    this.ages = new Map(this.active.map(id => [id, id === winner ? 0 : previousAges.get(id) + 1]));
    this.stateNumber += 1;
    this.history.push({ stateNumber: this.stateNumber, active: [...this.active], added: winner, removed: dropId });
    if (this.history.length > 24) this.history.shift();
    return this.getSnapshot();
  }
}
