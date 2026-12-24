import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const browser = { window: {} };
runInNewContext(readFileSync(new URL("../forest-rewards.js", import.meta.url), "utf8"), browser);
const forest = browser.window.PopForest;
const plain = value => JSON.parse(JSON.stringify(value));

test("each completed clearing earns one seed once, then unlocks a chosen forest item", () => {
  let first = null;
  for (let clearing = 1; clearing <= 8; clearing++)
    first = forest.award(first, `run-first-${clearing}`, 1);
  assert.equal(forest.earned(first), 8);
  assert.equal(forest.earned(forest.award(first, "run-first-1", 1)), 8);
  const bought = forest.unlock(first, "flowers");
  assert.deepEqual(plain(bought.unlocked), ["flowers"]);
  assert.equal(forest.balance(bought), 2);
  assert.deepEqual(plain(forest.unlock(bought, "treehouse").unlocked), ["flowers"]);
  assert.deepEqual(plain(forest.unlock(bought, "flowers").unlocked), ["flowers"]);
});

test("progress from two devices merges runs and unlocked forest items", () => {
  const home = forest.unlock(forest.award(null, "run-home", 8), "lantern");
  const school = forest.unlock(forest.award(null, "run-school", 8), "flowers");
  const merged = forest.merge(home, school);
  assert.equal(forest.earned(merged), 16);
  assert.deepEqual(plain(merged.unlocked), ["lantern", "flowers"]);
  assert.equal(forest.balance(merged), 6);
  assert.deepEqual(plain(forest.merge(merged, merged)), plain(merged));
});

test("finished work adds seeds to one entry a day, capped at 20, and the next goal is the cheapest not built", () => {
  let state = forest.addSeeds(null, "work-20261224", 2);
  state = forest.addSeeds(state, "work-20261224", 3);
  assert.equal(forest.earned(state), 5);
  for (let i = 0; i < 10; i++) state = forest.addSeeds(state, "work-20261224", 3);
  assert.equal(forest.earned(state), 20);
  assert.equal(forest.earned(forest.addSeeds(state, "bad key!", 3)), 20);
  assert.equal(forest.earned(forest.addSeeds(state, "work-20261225", 0)), 20);
  const costs = forest.ITEMS.map(i => i.cost);
  assert.deepEqual(plain(costs), plain([...costs].sort((a, b) => a - b)));
  assert.equal(forest.nextGoal(null).item.id, "lantern");
  assert.equal(forest.nextGoal(null).need, 4);
  const built = forest.unlock(state, "lantern");
  assert.equal(forest.nextGoal(built).item.id, "birdbox");
  assert.equal(forest.nextGoal(built).need, 0);
});
