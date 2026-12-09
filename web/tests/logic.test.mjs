import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { STRINGS, t } from "../js/i18n.js";
import { filterPokemon, gradeLevel, GRADE_ORDER, oneIn, pct, ringBox, sortRoutes } from "../js/logic.js";

const data = JSON.parse(readFileSync(new URL("../data/routes.json", import.meta.url), "utf8"));

test("les deux langues ont exactement les mêmes clés", () => {
  assert.deepEqual(Object.keys(STRINGS.fr).sort(), Object.keys(STRINGS.en).sort());
});

test("aucune clé n'est définie deux fois dans i18n.js", () => {
  const source = readFileSync(new URL("../js/i18n.js", import.meta.url), "utf8");
  const keys = [...source.matchAll(/^ {4}(\w+): /gm)].map((m) => m[1]);
  for (const key of new Set(keys)) assert.equal(keys.filter((k) => k === key).length, 2, key);
});

test("aucun nombre n'est écrit en dur dans les textes", () => {
  for (const lang of Object.keys(STRINGS)) {
    for (const [key, text] of Object.entries(STRINGS[lang])) {
      const plain = text.replace(/<a [^>]*>/g, "");
      assert.doesNotMatch(plain.replace(/\b1 (sur|in|radar)\b/g, ""), /\d/, `${lang}.${key}`);
    }
  }
});

test("mêmes variables dans les deux langues", () => {
  const vars = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  for (const key of Object.keys(STRINGS.fr)) assert.deepEqual(vars(STRINGS.fr[key]), vars(STRINGS.en[key]), key);
  assert.throws(() => t("fr", "leg_ring"), /manquante/);
});

test("la recherche ignore les accents et trouve aussi le nom anglais", () => {
  const list = data.routes.find((r) => r.id === "route-15-herbe").pokemon;
  assert.deepEqual(filterPokemon(list, "grahyena", "fr").map((p) => p.en), ["Mightyena"]);
  assert.deepEqual(filterPokemon(list, "pawn", "fr").map((p) => p.fr), ["Scalpion"]);
  assert.equal(filterPokemon(list, "", "en").length, list.length);
});

test("formats", () => {
  assert.equal(pct(0.72, "fr"), "72 %");
  assert.equal(pct(0.073, "en", 1), "7.3%");
  assert.equal(oneIn(0.146, "fr"), "6,8");
  assert.equal(oneIn(0.0121, "en"), "83");
  assert.deepEqual(ringBox([7, 14], 4), { x: 3, y: 10, size: 9 });
});

test("chaque palier publié a son ruban, et chaque plan un palier connu", () => {
  assert.deepEqual(data.mechanics.grades.map((g) => g.id), GRADE_ORDER);
  for (const g of GRADE_ORDER) assert.ok(STRINGS.fr[`grade_${g}`] && STRINGS.en[`grade_${g}`]);
  for (const route of data.routes) for (const p of route.pokemon) {
    for (const mode of ["capture", "ko"]) assert.ok(gradeLevel(p.best[mode].grade) > 0);
  }
});

test("un Pokémon dont le taux change selon la version apparaît deux fois, avec des clés distinctes", () => {
  const forest = data.routes.find((r) => r.id === "foret-de-neuvartault-herbe-a").pokemon;
  const chenipan = forest.filter((p) => p.fr === "Chenipan");
  assert.deepEqual(chenipan.map((p) => p.versions.join("")).sort(), ["x", "y"]);
  assert.equal(new Set(forest.map((p) => p.key)).size, forest.length);
});

test("les cibles sont toutes à 4 cases de R, sur de l'herbe", () => {
  for (const route of data.routes) for (const p of route.pokemon) {
    const plan = p.best.capture;
    for (const target of plan.targets) {
      const d = Math.max(Math.abs(target.xy[0] - plan.start[0]), Math.abs(target.xy[1] - plan.start[1]));
      assert.equal(d, 4);
      assert.equal(route.rows[target.xy[1]][target.xy[0]], p.best.zone);
    }
  }
});

test("les lieux sont triés par ordre alphabétique, la route 2 avant la route 10", () => {
  const names = sortRoutes(data.routes, "fr").map((r) => r.name.fr);
  assert.equal(names[0], "Baie Azur · hautes herbes");
  assert.ok(names.findIndex((n) => n.startsWith("Route 2 ")) < names.findIndex((n) => n.startsWith("Route 10 ")));
  assert.ok(names.findIndex((n) => n.startsWith("Route 22 ")) < names.findIndex((n) => n.startsWith("Village")));
});

test("le calcul du navigateur retrouve celui de Python sur chaque plan publié", async () => {
  const { evaluateStart } = await import("../js/logic.js");
  let checked = 0;
  for (const route of data.routes) for (const p of route.pokemon) for (const mode of ["capture", "ko"]) {
    const ref = p.best[mode];
    const got = evaluateStart({ route, zone: p.best.zone, safe: ref.safe, start: ref.start, rate: p.best.rate, mode, mechanics: data.mechanics });
    assert.equal(got.targets.length, ref.targets.length, route.id);
    for (const k of ["reach_goal", "hit_rate", "start_risk", "entry_success", "shiny_radar"]) {
      assert.ok(Math.abs(got[k] - ref[k]) < 2e-4, `${route.id} ${p.fr} ${mode} ${k} ${got[k]} ${ref[k]}`);
    }
    assert.ok(Math.abs(got.resets - ref.resets) < 0.06, `${route.id} resets`);
    assert.equal(got.grade, ref.grade, route.id);
    checked++;
  }
  assert.ok(checked > 400);
});

test("une case hors de la zone ne donne pas de plan, une case sans cible le dit", async () => {
  const { evaluateStart } = await import("../js/logic.js");
  const route = data.routes.find((r) => r.id === "route-11-herbe");
  const p = route.pokemon[0];
  const base = { route, zone: p.best.zone, safe: p.best.capture.safe, rate: p.best.rate, mode: "capture", mechanics: data.mechanics };
  assert.equal(evaluateStart({ ...base, start: [0, 0] }), null);
  assert.equal(evaluateStart({ ...base, start: [4, 15] }).none, true);
});

test("la recherche couvre tout Kalos : le lieu courant d'abord, puis les autres du plus facile au plus dur", async () => {
  const { searchEverywhere } = await import("../js/logic.js");
  const found = searchEverywhere(data.routes, "baie-azur-herbe", "boustiflor", "fr");
  assert.ok(found.length >= 3 && found.every((f) => f.p.fr === "Boustiflor"));
  const efforts = found.map((f) => f.p.best.capture.effort);
  assert.deepEqual(efforts, [...efforts].sort((a, b) => a - b));
  const local = searchEverywhere(data.routes, "baie-azur-herbe", "", "fr");
  assert.ok(local.every((f) => f.route.id === "baie-azur-herbe"));
  assert.equal(searchEverywhere(data.routes, "baie-azur-herbe", "ramol", "fr")[0].route.id, "baie-azur-herbe");
});
