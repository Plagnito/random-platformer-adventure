// Chaque salle a-t-elle une sortie atteignable ? Un robot cherche un chemin avec la vraie physique.
// Lancer : cd game && npx tsx ../tools/parcours.ts <part> <parts>
import { Game } from '../game/src/game/run';
import { GAME_BITS } from '../game/src/core/input';

const [part, parts] = [Number(process.argv[2] ?? 0), Number(process.argv[3] ?? 1)];
const B = { L: 1, R: 2, U: 4, D: 8, J: 16, X: 32 };
const copier = <T>(o: T, vu = new Map<unknown, unknown>()): T => {
  if (typeof o !== 'object' || o === null || o instanceof Uint8Array) return o;
  if (vu.has(o)) return vu.get(o) as T;
  if (o instanceof Set) return new Set(o) as T;
  if (o instanceof Map) return new Map(o) as T;
  const c = (Array.isArray(o) ? [] : Object.create(Object.getPrototypeOf(o))) as Record<string, unknown>;
  vu.set(o, c);
  for (const [k, v] of Object.entries(o)) c[k] = k === 'data' || k === 'rooms' || k === 'rec' ? v : copier(v, vu);
  return c as T;
};
let hasard = 7;
const rnd = (): number => ((hasard = (Math.imul(hasard, 1664525) + 1013904223) >>> 0) / 4294967296);
const jouer = (g: Game, bits: number, prev: number): void => {
  const p = bits & ~prev;
  g.tick({ ax: bits & B.L ? -1 : bits & B.R ? 1 : 0, ay: bits & B.U ? -1 : bits & B.D ? 1 : 0, jumpHeld: !!(bits & B.J), jumpPressed: !!(p & B.J), dashPressed: !!(p & B.X), downHeld: !!(bits & B.D), bits: bits & GAME_BITS });
};
const GESTES = [B.R, B.L, B.R | B.J, B.L | B.J, B.J, 0, B.R | B.X, B.L | B.X, B.U | B.X, B.R | B.U | B.X, B.L | B.U | B.X, B.R | B.J | B.X];

function traverser(g0: Game, salle: number, finMs: number): number | null {
  const but = g0.rooms[salle];
  const cases = new Map<string, { g: Game; prev: number; vus: number; t: number }>();
  const cle = (g: Game): string => `${Math.floor(g.player.x / 12)},${Math.floor(g.player.y / 12)},${g.player.maxDashes},${g.player.cape},${g.player.dashes > 0}`;
  cases.set(cle(g0), { g: g0, prev: 0, vus: 0, t: 0 });
  while (Date.now() < finMs) {
    const l = [...cases.values()];
    for (let i = 0; i < 60; i++) {
      let c = l[Math.floor(rnd() * l.length)];
      for (let k = 0; k < 3; k++) { const d = l[Math.floor(rnd() * l.length)]; if (d.vus < c.vus) c = d; }
      c.vus++;
      const g = copier(c.g); let prev = c.prev, t = c.t;
      for (let s = 0; s < 8; s++) {
        const bits = GESTES[Math.floor(rnd() * GESTES.length)], n = 4 + Math.floor(rnd() * 26);
        for (let k = 0; k < n; k++) { jouer(g, bits, prev); prev = bits; t++; if (g.trans || g.state === 'results') return t; if (g.deathT > 0) break; }
        if (g.deathT > 0) break;
        const id = cle(g); if (!cases.has(id)) cases.set(id, { g: copier(g), prev, vus: 0, t });
      }
    }
  }
  void but;
  return null;
}
const vues = new Map<string, () => Game>();
for (let s = 0; s < 40; s++) {
  const base = new Game([]); base.startRun('adventure', 'P' + s, false);
  base.rooms.forEach((r, i) => {
    const id = i + ' ' + r.name + ' ' + r.w + 'x' + r.h + ' ' + r.spawn.x + ' ' + r.grid.reduce((a, v, k) => (a + v * (k % 9973)) % 1e9, 0);
    if (!vues.has(id)) vues.set(id, () => { const g = new Game([]); g.startRun('adventure', 'P' + s, false); if (i > 0) { g.trans = { t: 0, dur: 42, next: i }; for (let k = 0; k < 43; k++) jouer(g, 0, 0); } return g; });
  });
}
const lot = [...vues].filter((_, i) => i % parts === part);
let echecs = 0;
for (const [id, f] of lot) { const g = f(); const t = traverser(g, g.roomIdx, Date.now() + 38000 / lot.length); if (t === null) echecs++; console.log(t === null ? '✗' : '✓', id.split(' ').slice(0, -1).join(' '), t === null ? 'aucun chemin trouvé' : (t / 120).toFixed(1) + ' s'); }
process.exit(echecs ? 1 : 0);
