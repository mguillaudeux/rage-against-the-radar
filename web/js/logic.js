// Logique pure du site : aucune dépendance au DOM, testée avec node --test.

export const SPRITE_BASE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";
export const spriteUrl = (dex) => `${SPRITE_BASE}${dex}.png`;

export function normalize(text) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

// Filtre la liste d'une route : on cherche dans le nom français ET anglais.
export function filterPokemon(list, query, lang) {
  const q = normalize(query);
  return list
    .filter((p) => !q || normalize(p.fr).includes(q) || normalize(p.en).includes(q))
    .sort((a, b) => a[lang].localeCompare(b[lang], lang) || a.key.localeCompare(b.key));
}

// Recherche dans tous les lieux : ceux du lieu courant d'abord, puis les autres du plus facile
// au plus dur. Sans texte, seulement le lieu courant.
export function searchEverywhere(routes, currentId, query, lang, limit = 14) {
  const here = routes.find((r) => r.id === currentId);
  const local = filterPokemon(here.pokemon, query, lang).map((p) => ({ route: here, p }));
  if (!normalize(query)) return local;
  const elsewhere = routes
    .filter((r) => r.id !== currentId)
    .flatMap((r) => filterPokemon(r.pokemon, query, lang).map((p) => ({ route: r, p })))
    .sort((a, b) => a.p.best.capture.effort - b.p.best.capture.effort);
  return [...local, ...elsewhere].slice(0, limit);
}

export function pct(value, lang, digits = 0) {
  const text = (value * 100).toFixed(digits);
  return lang === "fr" ? `${text.replace(".", ",")} %` : `${text}%`;
}

export function num(value, lang, digits = 0) {
  const text = value.toFixed(digits);
  return lang === "fr" ? text.replace(".", ",") : text;
}

// « 1 radar sur N » : l'inverse d'une probabilité, arrondi à une décimale sous 10.
export function oneIn(probability, lang) {
  const n = 1 / probability;
  return num(n, lang, n < 10 ? 1 : 0);
}

export const GRADE_ORDER = ["balade", "endurance", "tenacite", "cauchemar", "naufrage"];
export const gradeLevel = (grade) => GRADE_ORDER.indexOf(grade) + 1;

// Les 8 x anneau cases d'un anneau carré autour d'une case.
export function ringBox(start, ring) {
  return { x: start[0] - ring, y: start[1] - ring, size: 2 * ring + 1 };
}

// Lieux par ordre alphabétique, « Route 2 » avant « Route 10 ».
export function sortRoutes(routes, lang) {
  const collator = new Intl.Collator(lang, { numeric: true, sensitivity: "base" });
  return [...routes].sort((a, b) => collator.compare(a.name[lang], b.name[lang]));
}

// --- Le modèle du radar, côté navigateur -------------------------------------------------
// Même calcul que src/ratr/radar.py, pour une case de lancement choisie à la main.
// Un test compare les deux sur toutes les routes publiées.

const key = (x, y) => `${x},${y}`;

export function ringOffsets(ring) {
  const weight = 1 / (4 * (2 * ring + 1));
  const out = new Map();
  for (let o = -ring; o <= ring; o++) {
    for (const [dx, dy] of [[o, -ring], [o, ring], [-ring, o], [ring, o]]) {
      out.set(key(dx, dy), (out.get(key(dx, dy)) ?? 0) + weight);
    }
  }
  return [...out].map(([k, p]) => [...k.split(",").map(Number), p]);
}

const RING_CACHE = [1, 2, 3, 4].map(ringOffsets);

export function gradeOf(effort, grades) {
  return grades.find((g) => g.below === null || effort < g.below).id;
}

// route : une entrée de routes.json ; zone : symbole de la table du Pokémon ;
// safe : liste [x, y] des cases où l'on accepte d'entrer ; start : [x, y].
export function evaluateStart({ route, zone, safe, start, rate, mode, mechanics }) {
  const grass = new Set();
  const tiles = [];
  route.rows.forEach((row, y) => [...row].forEach((s, x) => {
    if (route.radar.includes(s)) grass.add(key(x, y));
    if (s === zone) tiles.push([x, y]);
  }));
  if (!tiles.some(([x, y]) => x === start[0] && y === start[1])) return null;
  const safeSet = new Set(safe.map(([x, y]) => key(x, y)));
  const mass = ([x, y], ring) => RING_CACHE[ring - 1]
    .reduce((s, [dx, dy, p]) => s + (grass.has(key(x + dx, y + dy)) ? p : 0), 0);
  const riskOf = (t) => {
    const m = [1, 2, 3, 4].map((k) => mass(t, k));
    const risk = m.reduce((r, v) => r * (1 - v), 1) * (1 - (m[0] + m[1] + m[2]) / 3);
    return risk < 1e-9 ? 0 : risk; // un anneau plein donne zéro, pas un résidu d'arrondi
  };
  const c = mechanics.rings[3][mode].violent;
  const { violent_looks_regular: vlr, regular_looks_violent: rlv } = mechanics.lies;
  const look = (1 - vlr) * c + rlv * (1 - c);
  const trust = ((1 - vlr) * c) / look;
  const success = trust + (1 - trust) * (rate / 100);

  const info = new Map(tiles.map((t) => {
    const hits = RING_CACHE[3]
      .map(([dx, dy, p]) => [key(t[0] + dx, t[1] + dy), p])
      .filter(([k]) => safeSet.has(k));
    const total = hits.reduce((s, [, p]) => s + p, 0);
    return [key(...t), { hits, total, hit: look * total, risk: riskOf(t) }];
  }));
  const s0 = info.get(key(...start));
  if (!s0.hit) return { start, targets: [], none: true, start_risk: s0.risk };
  const draw = s0.hit + s0.risk;
  const steps = mechanics.goal - 1;

  let value = new Map([...info.keys()].map((k) => [k, 1]));
  let fromStart = 1;
  for (let i = 0; i < steps; i++) {
    const gain = new Map([...info].map(([k, t]) =>
      [k, look * t.hits.reduce((s, [u, p]) => s + p * success * value.get(u), 0)]));
    fromStart = gain.get(key(...start)) / draw;
    value = new Map([...info].map(([k, t]) => [k, gain.get(k) + (1 - t.hit - t.risk) * fromStart]));
  }

  let resets = 1 / draw;
  let where = new Map(s0.hits.map(([u, p]) => [u, p / s0.total]));
  for (let i = 0; i < steps - 1; i++) {
    const next = new Map();
    const add = (u, v) => next.set(u, (next.get(u) ?? 0) + v);
    for (const [k, w] of where) {
      const t = info.get(k);
      const back = (w * (1 - t.hit - t.risk)) / (1 - t.risk);
      resets += back / draw;
      for (const [u, p] of t.hits) add(u, ((w - back) * p) / t.total);
      for (const [u, p] of s0.hits) add(u, (back * p) / s0.total);
    }
    where = next;
  }

  const shinyMiss = [1, 2, 3, 4].reduce((miss, k) =>
    miss * (1 - (mass(start, k) * mechanics.rings[k - 1][mode].violent) / mechanics.shiny_at_goal), 1);
  const targets = s0.hits
    .map(([k]) => k.split(",").map(Number))
    .sort((a, b) => a[1] - b[1] || a[0] - b[0])
    .map((xy, i) => ({ n: i + 1, xy, risk: info.get(key(...xy)).risk }));
  const startRadars = 100 / rate;
  const effort = (startRadars + resets) / fromStart;
  return {
    start, targets, safe, start_risk: s0.risk, hit_rate: s0.hit, entry_success: success,
    reach_goal: fromStart, resets, start_radars: startRadars, effort,
    grade: gradeOf(effort, mechanics.grades), shiny_radar: 1 - shinyMiss,
  };
}
