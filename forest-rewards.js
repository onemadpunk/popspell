/* Pip's Forest: a free, pupil-owned collection built with glow seeds from Counting Canopy and from all finished work.
   Kept inside the existing progress sync. */
(function () {
  // Cheapest first, so there is always something near enough to save for
  const ITEMS = [
    { id: "lantern", name: "Glow lantern", icon: "🏮", cost: 4, description: "Light the path for Pip." },
    { id: "birdbox", name: "Bird box", icon: "🐦", cost: 5, description: "A snug home for a robin." },
    { id: "flowers", name: "Flower garden", icon: "🌼", cost: 6, description: "Give the forest friends a bright patch." },
    { id: "mushrooms", name: "Mushroom ring", icon: "🍄", cost: 8, description: "A circle of spotty toadstools." },
    { id: "treehouse", name: "Owl's treehouse", icon: "🏡", cost: 10, description: "Build a cosy place for the owl." },
    { id: "frog", name: "Frog pond", icon: "🐸", cost: 12, description: "A splashy pond for a frog." },
    { id: "rainbow", name: "Rainbow bridge", icon: "🌈", cost: 14, description: "Colour the crossing over the stream." },
    { id: "hedgehog", name: "Hedgehog house", icon: "🦔", cost: 16, description: "A pile of leaves for a sleepy hedgehog." },
    { id: "butterfly", name: "Butterfly meadow", icon: "🦋", cost: 20, description: "Wild flowers for butterflies." },
    { id: "tent", name: "Camping tent", icon: "⛺", cost: 25, description: "Pip can sleep under the stars." },
    { id: "kite", name: "Kite", icon: "🪁", cost: 30, description: "Fly a kite above the trees." },
    { id: "star", name: "Shooting star", icon: "🌠", cost: 40, description: "Make a wish with Pip." }
  ];
  const byId = Object.fromEntries(ITEMS.map(item => [item.id, item]));

  function normalise(value) {
    const source = value && typeof value === "object" ? value : {};
    const runs = {};
    for (const [id, count] of Object.entries(source.runs || {})) {
      if (/^[a-z0-9-]{8,80}$/i.test(id) && Number.isInteger(count) && count > 0 && count <= 20)
        runs[id] = count;
    }
    const owned = new Set(Array.isArray(source.unlocked) ? source.unlocked : []);
    return { runs, unlocked: ITEMS.filter(item => owned.has(item.id)).map(item => item.id) };
  }

  function merge(a, b) {
    const left = normalise(a), right = normalise(b);
    const runs = { ...left.runs };
    for (const [id, count] of Object.entries(right.runs)) runs[id] = Math.max(runs[id] || 0, count);
    return normalise({ runs, unlocked: left.unlocked.concat(right.unlocked) });
  }

  function earned(value) {
    return Object.values(normalise(value).runs).reduce((total, count) => total + count, 0);
  }

  function balance(value) {
    const state = normalise(value);
    return Math.max(0, earned(state) - state.unlocked.reduce((total, id) => total + byId[id].cost, 0));
  }

  function award(value, runId, clearings) {
    const state = normalise(value);
    if (!/^[a-z0-9-]{8,80}$/i.test(runId) || !Number.isInteger(clearings) || clearings < 1 || clearings > 20)
      return state;
    state.runs[runId] = Math.max(state.runs[runId] || 0, clearings);
    return state;
  }

  // Seeds for finished work (any list, activity or game): one entry a day, so saved progress stays small.
  // A day's entry holds up to 20 seeds.
  function addSeeds(value, key, seeds) {
    const state = normalise(value);
    if (!/^[a-z0-9-]{8,80}$/i.test(key) || !Number.isInteger(seeds) || seeds < 1) return state;
    state.runs[key] = Math.min(20, (state.runs[key] || 0) + seeds);
    return state;
  }

  // The next thing to save for, and how many more seeds it needs
  function nextGoal(value) {
    const state = normalise(value), have = balance(state);
    const item = ITEMS.find(x => !state.unlocked.includes(x.id));
    return item ? { item, need: Math.max(0, item.cost - have) } : null;
  }

  function unlock(value, itemId) {
    const state = normalise(value), item = byId[itemId];
    if (!item || state.unlocked.includes(itemId) || balance(state) < item.cost) return state;
    state.unlocked.push(itemId);
    return normalise(state);
  }

  window.PopForest = { ITEMS, normalise, merge, earned, balance, award, addSeeds, nextGoal, unlock };
})();
