// Ember Court — the four houses and the shared 20-card pool.
// Houses differ by colour AND shape: Ember triangle, Tide droplet,
// Thorn leaf, Star diamond. Opposites (for Clash): Ember<->Tide, Thorn<->Star.

export const HOUSES = {
  ember: { key: 'ember', name: 'Ember', role: 'burn & rush', opposite: 'tide' },
  tide:  { key: 'tide',  name: 'Tide',  role: 'draw & heal', opposite: 'ember' },
  thorn: { key: 'thorn', name: 'Thorn', role: 'guard & grow', opposite: 'star' },
  star:  { key: 'star',  name: 'Star',  role: 'swift & drain', opposite: 'thorn' },
};

export const HOUSE_ORDER = ['ember', 'tide', 'thorn', 'star'];

// Card fields: cost in energy; creatures carry atk/hp and keyword tags
// (swift, shield, drain, guard, growth, draw-on-play); spells carry a
// `spell` recipe the rules engine resolves. `art` picks a silhouette motif.
export const CARD_POOL = [
  // ---- Ember: aggressive, direct damage ----
  { id: 'cinder-imp',   name: 'Cinder Imp',   house: 'ember', cost: 1, type: 'creature', atk: 2, hp: 1, tags: ['swift'], art: 'imp',
    text: 'Swift — strikes at once.' },
  { id: 'ash-hound',    name: 'Ash Hound',    house: 'ember', cost: 2, type: 'creature', atk: 3, hp: 2, tags: [], art: 'hound',
    text: 'Cinders, loyalty, teeth.' },
  { id: 'pyre-knight',  name: 'Pyre Knight',  house: 'ember', cost: 4, type: 'creature', atk: 5, hp: 3, tags: [], art: 'knight',
    text: 'Its lance is a lit pyre.' },
  { id: 'ember-blast',  name: 'Ember Blast',  house: 'ember', cost: 2, type: 'spell', art: 'burst',
    spell: { kind: 'blast', amount: 3, target: 'any' }, text: 'Deal 3 damage to any target.' },
  { id: 'firestorm',    name: 'Firestorm',    house: 'ember', cost: 5, type: 'spell', art: 'storm',
    spell: { kind: 'firestorm', amount: 2 }, text: '2 damage to every enemy creature.' },

  // ---- Tide: draw, heal, stall ----
  { id: 'tide-sprite',  name: 'Tide Sprite',  house: 'tide', cost: 1, type: 'creature', atk: 1, hp: 2, tags: ['draw-on-play'], art: 'sprite',
    text: 'When played, draw a card.' },
  { id: 'mist-turtle',  name: 'Mist Turtle',  house: 'tide', cost: 3, type: 'creature', atk: 1, hp: 6, tags: ['shield'], art: 'turtle',
    text: 'Shield — ignores the first hit.' },
  { id: 'wave-rider',   name: 'Wave Rider',   house: 'tide', cost: 3, type: 'creature', atk: 3, hp: 3, tags: ['swift'], art: 'rider',
    text: 'Swift — strikes at once.' },
  { id: 'undertow',     name: 'Undertow',     house: 'tide', cost: 2, type: 'spell', art: 'wave',
    spell: { kind: 'draw', amount: 2 }, text: 'Draw 2 cards.' },
  { id: 'healing-rain', name: 'Healing Rain', house: 'tide', cost: 3, type: 'spell', art: 'rain',
    spell: { kind: 'heal', amount: 6 }, text: 'Restore 6 life to you.' },

  // ---- Thorn: big bodies, Guard, growth ----
  { id: 'bramble-pup',  name: 'Bramble Pup',  house: 'thorn', cost: 2, type: 'creature', atk: 2, hp: 3, tags: ['guard'], art: 'pup',
    text: 'Guard — attack it first.' },
  { id: 'vine-stalker', name: 'Vine Stalker', house: 'thorn', cost: 3, type: 'creature', atk: 3, hp: 4, tags: ['growth'], art: 'stalker',
    text: 'Growth — +1/+1 each turn.' },
  { id: 'thorn-golem',  name: 'Thorn Golem',  house: 'thorn', cost: 5, type: 'creature', atk: 4, hp: 7, tags: ['guard', 'shield'], art: 'golem',
    text: 'Guard. Shield.' },
  { id: 'bark-armor',   name: 'Bark Armor',   house: 'thorn', cost: 2, type: 'spell', art: 'armor',
    spell: { kind: 'buff', atk: 2, hp: 3, target: 'friendly' }, text: 'A friendly creature gets +2/+3.' },
  { id: 'wild-growth',  name: 'Wild Growth',  house: 'thorn', cost: 3, type: 'spell', art: 'growth',
    spell: { kind: 'wild-growth', atk: 1, hp: 2 }, text: 'Your creatures gain +1/+2.' },

  // ---- Star: swift, drain, tricks ----
  { id: 'star-moth',    name: 'Star Moth',    house: 'star', cost: 1, type: 'creature', atk: 2, hp: 1, tags: ['drain'], art: 'moth',
    text: 'Drain — heals you.' },
  { id: 'comet-dancer', name: 'Comet Dancer', house: 'star', cost: 3, type: 'creature', atk: 4, hp: 2, tags: ['swift'], art: 'dancer',
    text: 'Swift — strikes at once.' },
  { id: 'void-priest',  name: 'Void Priest',  house: 'star', cost: 4, type: 'creature', atk: 3, hp: 5, tags: ['drain'], art: 'priest',
    text: 'Drain — heals you.' },
  { id: 'starfall',     name: 'Starfall',     house: 'star', cost: 3, type: 'spell', art: 'starfall',
    spell: { kind: 'blast-draw', amount: 2, target: 'any' }, text: 'Deal 2 to any target. Draw.' },
  { id: 'moon-siphon',  name: 'Moon Siphon',  house: 'star', cost: 4, type: 'spell', art: 'moon',
    spell: { kind: 'siphon', amount: 3 }, text: 'Deal 3 to foe, heal 3.' },
];

export const CARD_BY_ID = Object.fromEntries(CARD_POOL.map((c) => [c.id, c]));

export function cardDef(cardId) {
  const def = CARD_BY_ID[cardId];
  if (!def) throw new Error('unknown card: ' + cardId);
  return def;
}

export function hasTag(def, tag) {
  return def.type === 'creature' && def.tags.includes(tag);
}
