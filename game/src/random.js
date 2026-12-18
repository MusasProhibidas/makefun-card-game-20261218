// A tiny seeded random source (mulberry32). Every shuffle and every AI coin
// flip in Ember & Tide draws from one of these, so a ?seed=N game and the
// screenshot scenes are the same game every time they are opened.

export function createRandom(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    /** Whole number in [0, bound). */
    int(bound) {
      return Math.floor(next() * bound);
    },
    /** True with the given probability. */
    chance(p) {
      return next() < p;
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    /** Fisher-Yates, in place; returns the same array for chaining. */
    shuffle(list) {
      for (let i = list.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        const held = list[i];
        list[i] = list[j];
        list[j] = held;
      }
      return list;
    },
  };
}
