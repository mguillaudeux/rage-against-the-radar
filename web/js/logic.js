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
