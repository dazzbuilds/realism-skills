// Animals that decide for themselves. No scenes, no triggers: needs, limited senses, one choice
// at a time, a body with limits. Plain JavaScript, no dependencies, same seed = same morning.
//
//   const world = createWorld({ seed: 7, wind: [1, 0], water: [{ x: 0, z: 40, r: 12 }] })
//   world.add('deer', { x: 0, z: 0 }); world.add('wolf', { x: 90, z: 10 })
//   world.step(1 / 30)                       then read animal.x, z, heading, speed, doing, why
//
// Metres, seconds, z is north. `why` is one readable line: what it wants right now, and for what
// reason. Show it while you build; if you cannot say why an animal does something, neither can it.

/** Every number says where it comes from. RELATIVE and GUESS are starting points: look yours up. */
export const SPECIES = {
  deer: { eats: 'plants', walk: 1.3, run: 14, turn: 3.2, breath: 25, sight: 120, field: 300, hearing: 60, smell: 150, flight: 45, herd: 12, mass: 80, fears: ['wolf', 'visitor'] },
  cow: { eats: 'plants', walk: 1.1, run: 7, turn: 1.6, breath: 18, sight: 90, field: 320, hearing: 50, smell: 120, flight: 6, herd: 14, mass: 600, fears: ['wolf'] },
  rabbit: { eats: 'plants', walk: 0.7, run: 11, turn: 6, breath: 14, sight: 80, field: 340, hearing: 70, smell: 30, flight: 30, herd: 0, mass: 2, cover: true, fears: ['wolf', 'fox', 'visitor', 'deer', 'cow'] },
  bird: { eats: 'plants', walk: 0.5, run: 12, turn: 8, breath: 60, sight: 80, field: 320, hearing: 40, smell: 0, flight: 14, herd: 5, mass: 0.1, flies: true, fears: ['wolf', 'fox', 'visitor', 'cow'] },
  fox: { eats: ['rabbit', 'bird'], walk: 1.6, run: 12, turn: 4, breath: 12, sight: 70, field: 260, hearing: 90, smell: 200, flight: 60, herd: 0, mass: 7, fears: ['wolf', 'visitor'] },
  wolf: { eats: ['deer', 'rabbit'], walk: 2.2, run: 15, turn: 2.6, breath: 16, sight: 110, field: 250, hearing: 120, smell: 400, flight: 70, herd: 0, mass: 40, fears: ['visitor'] },
};

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const turnTo = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const random = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

export function createWorld({ seed = 1, wind = [0, 0], water = [], cover = [], size = 200, species = {}, sees, thinkEvery = 0.3, tick = 1 / 20 } = {}) {
  const rnd = random(seed), kinds = { ...SPECIES, ...species }, animals = [], events = [], sounds = [];
  let time = 0, id = 0;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const angle = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  const say = (kind, who, about) => events.push({ time, kind, who: who.id, species: who.species, about: about?.id });

  function add(name, { x = 0, z = 0, heading = rnd() * TAU, ...rest } = {}) {
    const kind = kinds[name]; if (!kind) throw new Error(`no species "${name}", there are: ${Object.keys(kinds).join(', ')}`);
    // nobody starts the morning alike
    const a = { id: ++id, species: name, kind, x, z, heading, speed: 0, goal: null, hunger: 0.1 + rnd() * 0.7, thirst: rnd() * 0.7, tired: rnd() * 0.5, fear: 0, breath: 1, bold: 0.75 + rnd() * 0.5, doing: 'stand', why: 'just woke up', since: 0, think: rnd() * thinkEvery, knows: new Map(), used: new Map(), prey: null, pause: 0, up: 0, saw: false, alive: true, ...rest };
    animals.push(a); return a;
  }

  /** What does it notice? Only through its own senses, and only sometimes. */
  function notice(a) {
    const k = a.kind;
    for (const b of animals) {
      if (b === a || !b.alive) continue;
      const d = dist(a, b), off = Math.abs(turnTo(a.heading, angle(a, b))); let how = null;
      // sight: moving things are seen much farther than still ones, a stalking one is seen late
      const stands = b.speed < 0.2 ? 0.55 : b.doing === 'stalk' ? 0.35 : b.speed > 4 ? 1.3 : 1, hidden = cover.some((c) => Math.hypot(b.x - c.x, b.z - c.z) < c.r) ? 0.4 : 1;
      if (d < k.sight * stands * hidden && off < (k.field / 2) * (Math.PI / 180) && (!sees || sees(a, b))) how = 'sees';
      else if (d < k.hearing * clamp(b.speed / 5, 0, 1.4) * clamp(Math.cbrt(b.kind.mass / 50), 0.3, 1.6)) how = 'hears';
      else if (k.smell) { // the wind carries the smell from b to a
        const w = Math.hypot(...wind); if (w > 0.1) { const with_ = ((a.x - b.x) * wind[0] + (a.z - b.z) * wind[1]) / (w * (d || 1)); if (with_ > 0.8 && d < k.smell * clamp(w / 3, 0.3, 1)) how = 'smells'; }
      }
      if (how && (how !== 'smells' || rnd() < 0.5)) a.knows.set(b.id, { sure: how === 'sees' ? time : a.knows.get(b.id)?.sure ?? -99, it: b, x: b.x, z: b.z, speed: b.speed, heading: b.heading, how, time });
    }
    for (const [i, m] of a.knows) if (time - m.time > 20 || !m.it.alive) a.knows.delete(i); // it forgets, and may be wrong until then
  }

  const safe = (b) => b.up > 0.8 || b.kind.cover && cover.some((c) => Math.hypot(b.x - c.x, b.z - c.z) < c.r);
  const isFood = (a, b) => Array.isArray(a.kind.eats) && a.kind.eats.includes(b.species);

  // What it saw a moment ago stays as frightening when it turns its back and only hears it.
  /** Fear grows with nearness, speed and direction. Being walked past is not being hunted. */
  function danger(a) {
    let worst = 0, from = null;
    for (const m of a.knows.values()) {
      if (!a.kind.fears?.includes(m.it.species)) continue;
      const d = Math.max(0.5, Math.hypot(m.x - a.x, m.z - a.z)), toMe = Math.cos(turnTo(m.heading, Math.atan2(a.x - m.x, a.z - m.z)));
      let f = (a.kind.flight / d) * (0.55 + clamp(m.speed / 6) * (0.35 + 0.75 * clamp(toMe))) * (time - m.sure < 10 ? 1 : 0.6) / a.bold;
      f *= Math.exp(-(time - m.time) / 9);
      // it gets used to a near neighbour that never hunts it, sooner if that one keeps still, never while it comes closer, and forgets that again when startled
      if (!isFood(m.it, a)) { const u = a.used.get(m.it.id) || 0; f *= 1 - 0.75 * u; if (f > 0.9) a.used.set(m.it.id, u * 0.5); else if (d < 2 * a.kind.flight && (m.speed < 0.3 || toMe < 0.8)) a.used.set(m.it.id, Math.min(1, u + (thinkEvery / (m.speed < 0.3 ? 45 : 90)) * a.bold)); }
      if (f > worst) { worst = f; from = m; }
    }
    return { level: clamp(worst, 0, 2), from };
  }

  const choose = (a, doing, why, goal, pace) => { if (a.doing !== doing) { a.doing = doing; a.since = time; } a.why = why; a.goal = goal; a.pace = pace; };
  const nearest = (list, a) => list.reduce((b, c) => (!b || Math.hypot(c.x - a.x, c.z - a.z) < Math.hypot(b.x - a.x, b.z - a.z) ? c : b), null);
  const wander = (a, r = 25) => { if (a.goal && a.doing !== 'flee' && Math.hypot(a.goal.x - a.x, a.goal.z - a.z) > 2 && time - a.since < 40) return a.goal; const w = a.heading + (rnd() - 0.5) * 2.4, l = r * (0.4 + rnd()); return { x: clamp(a.x + Math.sin(w) * l, -size, size), z: clamp(a.z + Math.cos(w) * l, -size, size) }; };

  function think(a) {
    notice(a);
    const k = a.kind, { level, from } = danger(a), what = from && `${from.how} a ${from.it.species}`, away = from && Math.atan2(a.x - from.x, a.z - from.z);
    const news = animals.some((b) => b !== a && b.alive && b.species === a.species && k.herd && b.doing === 'flee' && b.saw && dist(a, b) < k.herd * 2.5);
    a.fear = Math.max(level, a.fear * 0.86, news ? 0.95 : 0); a.saw = level > 0.9; // only who noticed the danger itself passes the panic on, or it never ends

    // 1. fear has steps: notice, watch, move away, flee
    if (a.fear > 1 || (news && a.fear > 0.9)) {
      if (a.doing !== 'flee') say('flees', a, from?.it);
      const friend = !from && animals.find((b) => b !== a && b.species === a.species && b.doing === 'flee' && dist(a, b) < k.herd * 3), hide = k.cover && nearest(cover, a);
      const h = away ?? (friend ? friend.heading : a.heading), near = from ? Math.hypot(from.x - a.x, from.z - a.z) : 99, side = Math.sin(a.id * 2.4) * 0.35 + (near < 9 ? (Math.floor(time / 1.7 + a.id) % 2 ? -1.25 : 1.25) : 0);
      let goal = { x: a.x + Math.sin(h + side) * 40, z: a.z + Math.cos(h + side) * 40 };
      if (hide && (!from || Math.cos(turnTo(h, angle(a, hide))) > -0.3)) goal = { x: hide.x, z: hide.z };
      return choose(a, 'flee', what ? `${what}, much too close` : 'the others are running', goal, k.run);
    }
    if (a.doing === 'flee' && time - a.since < 3) return;
    if (a.up > 0.05) return choose(a, 'land', 'comes down again', { x: a.x + Math.sin(a.heading) * 20, z: a.z + Math.cos(a.heading) * 20 }, k.run * 0.4);
    // a step up is quick, a step down needs a while
    const calm = time - a.since > 4;
    if (level > (a.doing === 'leave' ? (calm ? 0.42 : 0.2) : 0.6)) { if (a.doing !== 'leave') say('leaves', a, from.it); return choose(a, 'leave', `${what}, keeps its distance`, { x: a.x + Math.sin(away) * 20, z: a.z + Math.cos(away) * 20 }, k.walk * 1.6); }
    if (level > (a.doing === 'watch' || a.doing === 'leave' ? (calm ? 0.2 : 0.1) : 0.28)) { if (a.doing !== 'watch') say('watches', a, from.it); return choose(a, 'watch', `${what}, head up`, { x: from.x, z: from.z, look: true }, 0); }

    // 2. otherwise the strongest wish wins, and the present one gets a little extra, so nobody flickers
    const wish = [], plus = (n) => (a.doing === n ? 0.16 : 0), pool = nearest(water, a), hunter = Array.isArray(k.eats);
    if (pool) wish.push([a.thirst * 1.1 + plus('drink') + plus('go drink'), () => { const d = Math.hypot(pool.x - a.x, pool.z - a.z); if (d < pool.r + 1.5) { if (a.doing !== 'drink') say('drinks', a); choose(a, 'drink', 'thirsty, at the water', { ...pool, look: true }, 0); } else choose(a, 'go drink', 'thirsty', pool, k.walk); }]);
    wish.push([a.tired + plus('rest'), () => { if (a.doing !== 'rest') say('rests', a); choose(a, 'rest', 'tired', null, 0); }]);
    if (!hunter) wish.push([a.hunger + plus('eat'), () => { if (a.doing !== 'eat') say('eats', a); choose(a, 'eat', 'hungry', time - a.since > 6 + a.id % 5 || !a.goal ? (a.since = time, wander(a, 8)) : a.goal, k.walk * 0.35); }]);
    else {
      const seen = [...a.knows.values()].filter((m) => isFood(a, m.it) && !safe(m.it)).sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z)), best = seen.find((m) => m.it === a.prey) || seen[0]; // it stays with the one it chose
      // after a failure it has to recover first, and a full hunter lets its prey graze
      if (best && time > a.pause && a.hunger > 0.35) wish.push([a.hunger * 1.2 + plus('stalk') + plus('rush') * 4 - (a.breath < 0.25 ? 1 : 0), () => hunt(a, best)]);
      wish.push([a.hunger * 0.8 + plus('search'), () => choose(a, 'search', 'hungry, looking for a trail', wander(a, 60), k.walk)]);
    }
    if (k.herd) { const near = animals.filter((b) => b !== a && b.alive && b.species === a.species), f = nearest(near, a), d = f ? dist(a, f) : 0; if (f) wish.push([clamp((d - k.herd) / k.herd, 0, 0.9) + plus('join'), () => choose(a, 'join', 'too far from the others', { x: f.x, z: f.z }, k.walk * 1.3)]); }
    wish.push([0.22 + plus('wander'), () => choose(a, 'wander', 'nothing presses', wander(a), k.walk * 0.8)]);
    wish.sort((p, q) => q[0] - p[0])[0][1]();
  }

  /** Creep up, then a short rush. Success comes out of distance, breath and turning, never decided before. */
  function hunt(a, m) {
    const k = a.kind, d = Math.hypot(m.x - a.x, m.z - a.z), prey = m.it, ran = a.doing === 'rush' ? time - a.since : 0;
    if (a.prey !== prey) { a.prey = prey; say('hunts', a, prey); }
    if (a.doing === 'rush' && (a.breath < 0.12 || safe(prey) || (ran > 4 && d > 25))) { say('gives up', a, prey); a.pause = time + 90 + rnd() * 330; a.tired = clamp(a.tired + 0.35); a.hunger = clamp(a.hunger - 0.15); a.prey = null; a.knows.delete(prey.id); return choose(a, 'rest', 'out of breath, it got away', null, 0); }
    const close = Math.min(35, k.run * k.breath * 0.22);
    if (a.doing === 'rush' || d < close || (prey.doing === 'flee' && d < close * 1.3)) { if (a.doing !== 'rush') say('rushes', a, prey); return choose(a, 'rush', `${m.how} a ${prey.species}, close enough`, { x: m.x + Math.sin(m.heading) * m.speed * 0.4, z: m.z + Math.cos(m.heading) * m.speed * 0.4 }, k.run); }
    choose(a, 'stalk', `${m.how} a ${prey.species}, ${Math.round(d)} m away, creeps`, { x: m.x, z: m.z }, k.walk * (d < close * 2 ? 0.5 : 1));
  }

  function body(a, dt) {
    const k = a.kind, run = a.speed / k.run; let want = a.pace || 0;
    if (a.goal) {
      const d = Math.hypot(a.goal.x - a.x, a.goal.z - a.z), t = turnTo(a.heading, angle(a, a.goal));
      // the faster and heavier, the wider the turn
      a.heading += clamp(t, -1, 1) * k.turn * (1 - 0.7 * clamp(run)) * dt; if (Math.abs(t) > 1.2) want *= 0.45; if (d < 1.2 && a.doing !== 'rush') want = 0;
    }
    if (a.breath < 0.1) want = Math.min(want, k.walk * 1.5);
    const push = (want > a.speed ? 0.45 : 0.9) * k.run / Math.max(1, Math.cbrt(k.mass / 40)); a.speed += clamp(want - a.speed, -push * dt, push * dt); a.speed = Math.max(0, a.speed);
    a.x = clamp(a.x + Math.sin(a.heading) * a.speed * dt, -size, size); a.z = clamp(a.z + Math.cos(a.heading) * a.speed * dt, -size, size);
    for (const b of animals) if (b !== a && b.alive && !isFood(a, b) && !isFood(b, a)) { const r = 0.25 * (Math.cbrt(k.mass) + Math.cbrt(b.kind.mass)) * 0.6, dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz); if (d < r && d > 1e-6) { a.x += (dx / d) * (r - d) * 0.5; a.z += (dz / d) * (r - d) * 0.5; } }
    if (!(a.up > 0)) for (const p of water) { const dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz) || 1e-6; if (d < p.r) { a.x = p.x + (dx / d) * p.r; a.z = p.z + (dz / d) * p.r; } } // stands at the shore, runs around it
    const hour = dt / 3600; if (k.flies) a.up = Math.max(0, a.up + (a.doing === 'flee' ? 2.5 : -1.2) * dt); // height in metres
    a.breath = clamp(a.breath + (run > 0.5 ? -dt / k.breath * run : dt / 45)); a.tired = clamp(a.tired + (a.doing === 'rest' ? -hour * 6 : hour * (0.4 + 8 * run)));
    a.thirst = clamp(a.thirst + (a.doing === 'drink' ? -dt / 60 : hour * (0.5 + 3 * run))); a.hunger = clamp(a.hunger + (a.doing === 'eat' ? -hour * 2.2 : hour * 0.6));
    if (a.doing === 'rush' && a.prey?.alive && !safe(a.prey) && dist(a, a.prey) < 1.4 + Math.cbrt(k.mass) * 0.15) { a.prey.alive = false; a.prey.doing = 'dead'; a.prey.speed = 0; say('catches', a, a.prey); a.hunger = 0; a.tired = clamp(a.tired + 0.3); a.prey = null; choose(a, 'rest', 'eating what it caught', null, 0); }
  }

  function step(dt) {
    for (let left = dt; left > 1e-9; left -= tick) { const h = Math.min(left, tick); time += h; for (const a of animals) { if (!a.alive || a.species === 'visitor') continue; if ((a.think -= h) <= 0) { a.think = thinkEvery * (0.8 + rnd() * 0.4); think(a); } body(a, h); } }
    return api;
  }
  kinds.visitor ||= { eats: 'plants', walk: 1.4, run: 5, turn: 6, breath: 60, sight: 0, field: 0, hearing: 0, smell: 0, flight: 0, herd: 0, mass: 75, fears: [] };
  /** The player is one more animal: seen, heard and smelled like everybody else. Call it every frame. */
  let guest = null;
  function visitor(x, z, dt = 1 / 60) { guest ||= add('visitor', { x, z, heading: 0 }); const dx = x - guest.x, dz = z - guest.z, v = Math.hypot(dx, dz) / dt; guest.speed += (Math.min(v, 12) - guest.speed) * Math.min(1, dt * 8); if (v > 0.05) guest.heading = Math.atan2(dx, dz); guest.x = x; guest.z = z; return guest; }
  const api = { add, step, visitor, animals, events, wind, water, cover, size, get time() { return time; }, kinds };
  return api;
}
