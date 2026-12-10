// quest.js — one seed, one quest. The mountain never asks two things at once:
// recover a relic, break a curse, or drive out a beast. The quest also writes
// the TRUE CLUE, the one honest sentence that points at the target, and the
// two false rumours the village tells instead.
export const QUEST_KINDS = ['relic', 'curse', 'beast'];

const RELICS = [
  { name: 'the Sunken Bell', place: 'Summit Shrine', verb: 'Recover' },
  { name: 'the Ember Standard', place: 'Summit Shrine', verb: 'Recover' },
  { name: 'the First Rope', place: 'Summit Shrine', verb: 'Recover' },
];

const CURSES = [
  { name: 'the Frost Curse', place: 'Summit Shrine', verb: 'Break' },
  { name: 'the Silent Snow', place: 'Summit Shrine', verb: 'Break' },
  { name: 'the Long Night', place: 'Summit Shrine', verb: 'Break' },
];

const BEASTS = [
  { name: 'the Stone Maw', place: 'Summit Shrine', verb: 'Drive out' },
  { name: 'the White Howler', place: 'Summit Shrine', verb: 'Drive out' },
  { name: 'the Grey Talon', place: 'Summit Shrine', verb: 'Drive out' },
];

const TRUE_CLUES = [
  'TRUE CLUE: the white pine leans toward the shrine — follow it, not the trail.',
  'TRUE CLUE: the bell tolls once at dusk from the highest stones.',
  'TRUE CLUE: the old cairn marks the true gap; the wide trail is a dead end.',
  'TRUE CLUE: where the stream runs uphill, the shrine is near.',
];

const FALSE_RUMOURS = [
  'RUMOUR: the relic is buried under the village well. (It is not.)',
  'RUMOUR: the beast nests in the Pinewood. (It does not.)',
  'RUMOUR: the curse lifts if you shout at the moon. (It will not.)',
];

export function pickQuest(seedText, rng) {
  const kind = QUEST_KINDS[hashKind(seedText)];
  const table = kind === 'relic' ? RELICS : kind === 'curse' ? CURSES : BEASTS;
  const picked = table[rng.int(0, table.length - 1)];
  const clue = TRUE_CLUES[rng.int(0, TRUE_CLUES.length - 1)];
  const rumours = [FALSE_RUMOURS[rng.int(0, FALSE_RUMOURS.length - 1)]];
  return {
    kind,
    name: picked.name,
    place: picked.place,
    verb: picked.verb,
    targetRegion: 9,
    clue,
    rumours,
    title: `${picked.verb} ${picked.name}`,
  };
}

function hashKind(seedText) {
  let h = 0;
  for (let i = 0; i < seedText.length; i++) h = (h * 31 + seedText.charCodeAt(i)) >>> 0;
  return h % QUEST_KINDS.length;
}
