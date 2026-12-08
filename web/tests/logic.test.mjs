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
