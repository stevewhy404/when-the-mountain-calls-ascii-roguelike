// gear.js — what you carry decides where you can go. Each danger in the pass
// has one honest answer, and the gear that answers it is found earlier in the
// climb, never after the danger. Gear is the game's memory: it turns a wall
// into a door.
export const GEAR = {
  crampons: {
    id: 'crampons',
    glyph: 'c',
    name: 'Crampons',
    blurb: 'Iron teeth for ice. Opens the Icefield Crossing.',
    opens: 'ice',
  },
  lantern: {
    id: 'lantern',
    glyph: 'l',
    name: 'Storm Lantern',
    blurb: 'A flame that will not die. Opens the Dark Tunnel.',
    opens: 'dark',
  },
  rope: {
    id: 'rope',
    glyph: 'r',
    name: 'Climbing Rope',
    blurb: 'Fifty feet of hemp and trust. Opens the Rope Cliff descent.',
    opens: 'cliff',
  },
  torch: {
    id: 'torch',
    glyph: 't',
    name: 'Pine Torch',
    blurb: 'Fire to wave at wolves. Wins fights you should not take.',
    opens: 'wolves',
  },
  rations: {
    id: 'rations',
    glyph: 'f',
    name: 'Rations',
    blurb: 'Hard bread and dried goat. Lures a wolf away, once.',
    opens: 'lure',
  },
};

// The danger a tile holds, and the gear that answers it. No gear, no passage:
// the game says so out loud instead of letting you walk through a wall.
export const DANGERS = {
  ice: { gear: 'crampons', blocked: 'The ice is glass. You need Crampons.' },
  dark: { gear: 'lantern', blocked: 'The dark is total. You need a Storm Lantern.' },
  cliff: { gear: 'rope', blocked: 'The cliff drops away. You need a Climbing Rope.' },
};

export function hasGear(state, gearId) {
  return state.gear.includes(gearId);
}

export function gearById(id) {
  return GEAR[id];
}

// Can the adventurer step onto a tile of this terrain? Returns null when the
// step is allowed, or the message that stops them.
export function gateCheck(state, terrain) {
  const danger = DANGERS[terrain];
  if (!danger) return null;
  if (hasGear(state, danger.gear)) return null;
  return danger.blocked;
}
