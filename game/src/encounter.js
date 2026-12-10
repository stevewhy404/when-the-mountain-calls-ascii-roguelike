// encounter.js — the ordinary encounters, where the game is won or lost. A
// wolf on the trail, a rockfall overhead, a frost wind on the ridge: none of
// them is a boss, and each one offers a real tactical choice whose outcome
// depends on what you carry and what you are willing to spend.
export const ENCOUNTERS = {
  wolf: {
    kind: 'wolf',
    name: 'Crag Wolf',
    glyph: 'w',
    text: 'A crag wolf bars the trail, hackles up. It is hungry, not brave.',
    choices: [
      { key: 'f', label: 'FIGHT it', hint: 'win with a torch or knife; else -2 HP' },
      { key: 'l', label: 'LURE it with rations', hint: 'costs 1 ration, the wolf leaves' },
      { key: 's', label: 'SLIP past', hint: '50/50 — fail and it bites (-1 HP)' },
    ],
  },
  rockfall: {
    kind: 'rockfall',
    name: 'Rockfall',
    glyph: 'r',
    text: 'Stones clatter down the slope above you. The mountain is shedding.',
    choices: [
      { key: 'd', label: 'DODGE aside', hint: 'safe, but costs a turn' },
      { key: 'b', label: 'BRACE under your pack', hint: 'keep moving, -1 HP' },
      { key: 'c', label: 'CLIMB over the fall', hint: 'needs crampons; else -1 HP and stuck' },
    ],
  },
  frostwind: {
    kind: 'frostwind',
    name: 'Frost Wind',
    glyph: 'W',
    text: 'A wind like a knife comes off the ice. It will take your warmth.',
    choices: [
      { key: 'h', label: 'HUDDLE behind a rock', hint: 'safe, costs a turn' },
      { key: 'p', label: 'PUSH through', hint: '-1 HP, keep your pace' },
      { key: 't', label: 'LIGHT your torch', hint: 'needs a torch; warm and free' },
    ],
  },
};

export function describeEncounter(kind) {
  return ENCOUNTERS[kind];
}

// Resolve one choice. Returns { outcome, hp, log, spent } — the game applies
// the damage and the spending, and the log tells the player what happened.
export function resolveChoice(state, encounter, choiceKey, rng) {
  const kind = encounter.kind;
  if (kind === 'wolf') {
    if (choiceKey === 'f') {
      if (state.gear.includes('torch')) {
        return { outcome: 'won', hp: 0, spent: null, log: 'You wave the torch — the wolf yelps and flees. No blood.' };
      }
      return { outcome: 'won', hp: -2, spent: null, log: 'You drive it off bare-handed, bleeding. -2 HP.' };
    }
    if (choiceKey === 'l') {
      if (!state.gear.includes('rations')) {
        return { outcome: 'none', hp: 0, spent: null, log: 'You have no rations to offer. The wolf waits.' };
      }
      return { outcome: 'won', hp: 0, spent: 'rations', log: 'You toss the rations downhill. The wolf follows them away.' };
    }
    if (choiceKey === 's') {
      if (rng.chance(0.5)) {
        return { outcome: 'won', hp: 0, spent: null, log: 'You slip past in its blind spot, silent as snow.' };
      }
      return { outcome: 'won', hp: -1, spent: null, log: 'It catches your scent and bites as you pass. -1 HP.' };
    }
  }
  if (kind === 'rockfall') {
    if (choiceKey === 'd') return { outcome: 'won', hp: 0, spent: null, log: 'You dive aside as the stones hammer past. +1 turn.' };
    if (choiceKey === 'b') return { outcome: 'won', hp: -1, spent: null, log: 'You brace. A stone finds your shoulder. -1 HP.' };
    if (choiceKey === 'c') {
      if (state.gear.includes('crampons')) {
        return { outcome: 'won', hp: 0, spent: null, log: 'Crampons bite the loose rock — you climb straight over.' };
      }
      return { outcome: 'won', hp: -1, spent: null, log: 'No grip. You slide back, scraped and stuck. -1 HP.' };
    }
  }
  if (kind === 'frostwind') {
    if (choiceKey === 'h') return { outcome: 'won', hp: 0, spent: null, log: 'You huddle behind a boulder until the wind spends itself.' };
    if (choiceKey === 'p') return { outcome: 'won', hp: -1, spent: null, log: 'You push through, teeth chattering. -1 HP.' };
    if (choiceKey === 't') {
      if (state.gear.includes('torch')) {
        return { outcome: 'won', hp: 0, spent: null, log: 'The torch blooms warm against the wind. You walk on.' };
      }
      return { outcome: 'none', hp: 0, spent: null, log: 'No torch to light. The wind waits.' };
    }
  }
  return { outcome: 'none', hp: 0, spent: null, log: 'Nothing happens.' };
}
