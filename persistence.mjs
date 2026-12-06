import {FOODS, MAX_ROUNDS, MAX_TEAM, PETS, TACTICS, WIN_TARGET, tierFor, validatePack} from './engine.mjs';

const runKey = 'woodland-tactics:run';
const backupKey = 'woodland-tactics:backup';
const legacyKey = 'woodland-parity-v2';
const packKey = legacyKey + '-pack';
const outcomes = ['win', 'loss', 'draw'];
const equipment = [null, 'shell', 'blossom', 'clay'];
const integer = (value, min, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(value) && value >= min && value <= max;
const knownId = (value, catalog) => typeof value === 'string' && Object.hasOwn(catalog, value);
const entry = (item, catalog) =>
  item === null || (knownId(item?.id, catalog) && typeof item.frozen === 'boolean');

function unit(value, replay = false) {
  return knownId(value?.id, PETS) && typeof value.uid === 'string' && value.uid.length > 0 &&
    integer(value.atk, 1, 50) && integer(value.hp, replay ? -50 : 1, 50) &&
    integer(value.xp, 0, 5) && equipment.includes(value.gear) &&
    (!replay || value.shield === undefined || integer(value.shield, 0));
}

function battle(value) {
  return outcomes.includes(value?.result) && typeof value.enemyName === 'string' &&
    Array.isArray(value.frames) && value.frames.length > 0 && value.frames.length <= 2000 &&
    value.frames.every(frame => typeof frame?.text === 'string' &&
      Array.isArray(frame.ids) && frame.ids.every(id => typeof id === 'string') &&
      Array.isArray(frame.board) && frame.board.length === 2 &&
      frame.board.every(side => Array.isArray(side) && side.length <= MAX_TEAM &&
        side.every(actor => unit(actor, true))) &&
      (frame.motion?.positions == null ||
        (Array.isArray(frame.motion.positions) && frame.motion.positions.length === 2 &&
          frame.motion.positions.every(side => Array.isArray(side) && side.length <= MAX_TEAM))));
}

function validRun(run) {
  if (run?.v !== 1 || typeof run.seed !== 'string' || run.seed.length > 72 ||
      !integer(run.rng, 1, 0xffffffff) || !['arena', 'hard'].includes(run.mode) ||
      !integer(run.round, 1, MAX_ROUNDS) || run.tier !== tierFor(run.round) ||
      !integer(run.gold, 0) || !integer(run.free, 0) || !integer(run.nextId, 1) ||
      !integer(run.wins, 0, WIN_TARGET) || !integer(run.lives, 0, 5) ||
      !integer(run.losses, 0, 5) || !integer(run.draws, 0, MAX_ROUNDS) ||
      !['shop', 'result', 'ended'].includes(run.phase)) return false;

  if (!Array.isArray(run.slots) || run.slots.length !== MAX_TEAM ||
      !run.slots.every(actor => actor === null || unit(actor)) ||
      !Array.isArray(run.shop) || !integer(run.shop.length, 3, 5) ||
      !run.shop.every(item => entry(item, PETS)) ||
      !Array.isArray(run.food) || !integer(run.food.length, 1, 2) ||
      !run.food.every(item => entry(item, FOODS)) ||
      !Array.isArray(run.offers) || !run.offers.every(offer => Array.isArray(offer) &&
        offer.length === 2 && offer.every(id => knownId(id, PETS))) ||
      (run.pack != null && !validatePack(run.pack)) ||
      (run.tactic != null && !knownId(run.tactic, TACTICS)) ||
      !Array.isArray(run.history) || run.history.length !== run.wins + run.losses + run.draws) return false;

  return run.phase === 'shop' ? run.lastBattle === null : battle(run.lastBattle);
}

function decode(raw) {
  try {
    const record = JSON.parse(raw);
    const run = record?.version === 1 ? record.run : record;
    return validRun(run) ? run : null;
  } catch {
    return null;
  }
}

export function openSave(storage) {
  function load() {
    try {
      const current = storage.getItem(runKey);
      const run = decode(current);
      if (run) return {run, status: 'saved'};
      const backup = storage.getItem(backupKey);
      const legacy = storage.getItem(legacyKey);
      const fallback = decode(backup) ?? decode(legacy);
      if (fallback) return {run: fallback, status: current || backup ? 'recovered' : 'legacy'};
      return {run: null, status: current || backup || legacy ? 'damaged' : 'empty'};
    } catch {
      return {run: null, status: 'unavailable'};
    }
  }

  function store(run) {
    try {
      const current = storage.getItem(runKey);
      if (decode(current)) storage.setItem(backupKey, current);
      storage.setItem(runKey, JSON.stringify({version: 1, run}));
      return true;
    } catch {
      return false;
    }
  }

  function loadPack() {
    try {
      const pack = JSON.parse(storage.getItem(packKey));
      if (validatePack(pack)) return pack;
    } catch {}
    return {pets: Object.keys(PETS).filter(id => PETS[id].tier > 0), foods: Object.keys(FOODS)};
  }

  function storePack(pack) {
    if (!validatePack(pack)) return false;
    try {
      storage.setItem(packKey, JSON.stringify(pack));
      return true;
    } catch {
      return false;
    }
  }

  return {load, store, loadPack, storePack};
}
