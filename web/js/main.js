import { STRINGS, t } from "./i18n.js";
import { evaluateStart, gradeLevel, GRADE_ORDER, num, oneIn, pct, searchEverywhere, sortRoutes, spriteUrl } from "./logic.js";
import { BIG, drawMap } from "./map.js";

const $ = (id) => document.getElementById(id);
const state = { lang: "fr", route: null, key: null, start: null, wide: false, mode: "capture", data: null };

function initialLang() {
  const asked = new URLSearchParams(location.search).get("lang");
  if (asked in STRINGS) return asked;
  try {
    const saved = localStorage.getItem("ratr-lang");
    if (saved in STRINGS) return saved;
  } catch { /* stockage indisponible */ }
  return navigator.language?.startsWith("fr") ? "fr" : "en";
}

function node(tag, props = {}, children = []) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...children);
  return n;
}

const versions = (p) => node("span", { className: "ver" },
  p.versions.map((v) => node("b", { className: v, textContent: v.toUpperCase(), title: `Pokémon ${v.toUpperCase()}` })));

function sprite(p) {
  const img = node("img", { className: "sprite", src: spriteUrl(p.dex), alt: "", loading: "lazy" });
  img.addEventListener("error", () => { img.style.visibility = "hidden"; });
  return img;
}

// Le plan affiché : celui calculé par Python, ou celui recalculé ici si R a été déplacé.
function planFor(route, pokemon, mode) {
  const ref = pokemon.best[mode];
  if (!state.start) return ref;
  return evaluateStart({
    route, zone: pokemon.best.zone, safe: ref.safe, start: state.start,
    rate: pokemon.best.rate, mode, mechanics: state.data.mechanics,
  }) ?? ref;
}

function current() {
  const route = state.data.routes.find((r) => r.id === state.route);
  const pokemon = route.pokemon.find((p) => p.key === state.key) ?? route.pokemon[0];
  return { route, pokemon, plan: planFor(route, pokemon, state.mode) };
}

function renderResults(open, query = "") {
  const { lang } = state;
  const list = $("results");
  const found = searchEverywhere(state.data.routes, state.route, query, lang);
  list.replaceChildren(...(found.length ? found.map(({ route, p }) => {
    const here = route.id === state.route;
    const where = here ? "" : ` · ${route.name[lang]}`;
    const li = node("li", { role: "option" }, [
      sprite(p),
      node("span", {}, [
        node("span", { className: "pk-name", textContent: p[lang] }),
        node("span", { className: "pk-rate", textContent: `${pct(p.best.rate / 100, lang)}${where}` }),
      ]),
      versions(p),
    ]);
    li.setAttribute("aria-selected", String(here && p.key === state.key));
    li.addEventListener("mousedown", (e) => { e.preventDefault(); choose(p.key, route.id); });
    return li;
  }) : [node("li", { className: "none", textContent: t(lang, "search_none") })]));
  list.hidden = !open;
  $("search").setAttribute("aria-expanded", String(open));
  return found;
}

function choose(key, routeId = state.route) {
  state.route = routeId;
  state.key = key;
  state.start = null;
  $("search").blur();
  render();
}

// Les variables communes aux textes explicatifs (toutes tirées des données).
function textVars() {
  const { lang } = state;
  const { pokemon } = current();
  const m = state.data.mechanics;
  const r4 = m.rings[3];
  return {
    name: pokemon[lang], ring: r4.ring, steps: m.recharge_steps, goal: m.goal, links: m.goal - 1,
    slots: 4 * (2 * r4.ring + 1), shiny: m.shiny_at_goal,
    ko: pct(r4.ko.violent, lang), capture: pct(r4.capture.violent, lang),
    lookKo: pct(r4.ko.looks_violent, lang), lookCapture: pct(r4.capture.looks_violent, lang),
    trustKo: pct(r4.ko.trust, lang, 1), trustCapture: pct(r4.capture.trust, lang, 1),
  };
}

// Une ligne de la fiche : libellé, valeur, et l'explication qui se déplie au clic.
function figure(label, value, why, small = "", tone = "") {
  const name = node("span", { className: "fig-label" });
  if (tone) { const led = node("i", { className: "led" }); led.dataset.tone = tone; name.append(led); }
  name.append(label);
  const val = node("span", { className: "fig-value" }, [value, ...(small ? [node("small", { textContent: small })] : [])]);
  return node("details", { className: "fig" }, [node("summary", {}, [name, val]), node("p", { textContent: why })]);
}

function renderSheet() {
  const { lang, mode } = state;
  const { route, pokemon, plan } = current();
  const m = state.data.mechanics;
  const head = node("div", { className: "sheet-head" }, [
    sprite(pokemon),
    node("div", {}, [
      node("h3", { textContent: pokemon[lang] }),
      node("div", { className: "sheet-sub" }, [versions(pokemon), t(lang, "sheet_rate", { rate: pct(pokemon.best.rate / 100, lang) })]),
    ]),
  ]);
  if (plan.none) { $("sheet").replaceChildren(head); return; }
  const v = textVars();
  const why = (k) => t(lang, `exp_${k}`, v);
  const other = mode === "capture" ? "ko" : "capture";
  const otherPlan = planFor(route, pokemon, other);
  const level = gradeLevel(plan.grade);
  const one = (p) => t(lang, "unit_one_in", { n: oneIn(p, lang) });
  const none = t(lang, "unit_none");
  const worst = Math.max(...plan.targets.map((x) => x.risk));
  const ribbon = node("div", { className: "ribbon" }, [
    node("small", { textContent: t(lang, "grade_label") }),
    node("strong", { textContent: t(lang, `grade_${plan.grade}`) }),
    node("em", { textContent: t(lang, `tag_${plan.grade}`) }),
    node("div", { className: "segs" }, GRADE_ORDER.map((_, i) => node("i", { className: i < level ? "on" : "" }))),
  ]);
  ribbon.dataset.grade = plan.grade;
  $("sheet").replaceChildren(head, ribbon, node("div", { className: "figures" }, [
    figure(t(lang, "fig_reach", { goal: m.goal }), pct(plan.reach_goal, lang), why("reach"),
      otherPlan.none ? "" : t(lang, `fig_reach_other_${other}`, { value: pct(otherPlan.reach_goal, lang) })),
    figure(t(lang, "fig_targets"), String(plan.targets.length), why("targets")),
    figure(t(lang, "fig_hit"), one(plan.hit_rate), why("hit")),
    figure(t(lang, "fig_resets"), `≈ ${num(plan.resets, lang)}`, why("resets"), t(lang, "unit_steps", { steps: m.recharge_steps })),
    figure(t(lang, "fig_start"), `≈ ${num(plan.start_radars, lang)}`, why("start")),
    figure(t(lang, "fig_entry"), one(1 - plan.entry_success), why("entry"), "", "warn"),
    figure(t(lang, "fig_risk"), plan.start_risk ? pct(plan.start_risk, lang, 1) : none, why("risk"), "", plan.start_risk ? "bad" : "ok"),
    figure(t(lang, "fig_after"), worst ? pct(worst, lang, 1) : none, why("after"), "", worst ? "bad" : "ok"),
    figure(t(lang, "fig_shiny", { goal: m.goal }), one(plan.shiny_radar), why("shiny")),
  ]), node("p", { className: "fig-hint", textContent: t(lang, "fig_hint") }));
}

function renderPlan() {
  const { lang } = state;
  const v = textVars();
  $("steps").replaceChildren(...["start", "target", "reset", "capture", "shiny"].map((k) =>
    node("li", {}, [node("h3", { textContent: t(lang, `step_${k}_t`, v) }), node("p", { textContent: t(lang, `step_${k}`, v) })])));
}

// Combien de Pokémon du site tombent dans chaque ruban, en capture.
function ribbonCounts() {
  const counts = {};
  for (const r of state.data.routes) for (const p of r.pokemon) {
    const g = p.best.capture.grade;
    counts[g] = (counts[g] ?? 0) + 1;
  }
  return counts;
}

function renderMechanics() {
  const { lang } = state;
  const m = state.data.mechanics;
  const head = ["th_ring", "th_true_ko", "th_true_capture", "th_trust_ko", "th_trust_capture"];
  $("rings").replaceChildren(
    node("tr", {}, head.map((k) => node("th", { textContent: t(lang, k) }))),
    ...m.rings.map((r) => node("tr", {}, [
      String(r.ring), pct(r.ko.violent, lang), pct(r.capture.violent, lang),
      pct(r.ko.trust, lang, 1), pct(r.capture.trust, lang, 1),
    ].map((v) => node("td", { textContent: v })))),
  );
  const ring = m.rings[3].ring;
  const tv = { ring, shiny: m.shiny_at_goal, musicBirthday: pct(m.music.birthday, lang), draws: m.rings.length + 1 };
  const fact = (k, fig) => node("li", {}, [
    node("strong", { textContent: `${t(lang, `take_${k}_t`)} · ${fig}.` }), " ", t(lang, `take_${k}`, tv),
  ]);
  $("takeaways").replaceChildren(
    fact("draw", t(lang, "take_draw_fig", tv)),
    fact("rates", `${pct(m.rings[3].ko.violent, lang)} / ${pct(m.rings[3].capture.violent, lang)}`),
    fact("lies", `${pct(m.lies.violent_looks_regular, lang)} / ${pct(m.lies.regular_looks_violent, lang)}`),
    fact("floor", `${pct(m.floor_reach_goal.capture, lang)} / ${pct(m.floor_reach_goal.ko, lang)}`),
    fact("decoy", t(lang, "take_decoy_fig", tv)),
    fact("music", pct(m.music.base, lang)),
  );
  const counts = ribbonCounts();
  $("ribbons").replaceChildren(...m.grades.map((g) => {
    const n = counts[g.id] ?? 0;
    const item = node("li", {}, [
      node("strong", { textContent: t(lang, `grade_${g.id}`) }),
      node("span", { className: "limit", textContent: g.below ? t(lang, "ribbon_below", { n: g.below }) : t(lang, "ribbon_above") }),
      node("span", { className: "count", textContent: t(lang, "ribbon_count", { n }) }),
      node("em", { textContent: t(lang, `tag_${g.id}`) }),
    ]);
    item.dataset.grade = g.id;
    item.style.flexGrow = String(Math.max(n, 1));
    return item;
  }));
}

// L'état vit dans l'adresse : un plan se partage en copiant le lien.
function readUrl() {
  const q = new URLSearchParams(location.search);
  const route = state.data.routes.find((r) => r.id === q.get("lieu"));
  if (!route) return;
  state.route = route.id;
  state.key = q.get("pk");
  if (q.get("mode") === "ko") state.mode = "ko";
  const r = q.get("r")?.split(",").map(Number);
  if (r?.length === 2 && r.every(Number.isInteger)) state.start = r;
}

function writeUrl() {
  const q = new URLSearchParams({ lieu: state.route, pk: state.key, lang: state.lang });
  if (state.mode === "ko") q.set("mode", "ko");
  if (state.start) q.set("r", state.start.join(","));
  try { history.replaceState(null, "", `?${q}`); } catch { /* aperçu sans historique */ }
}

function render() {
  const { lang } = state;
  const m = state.data.mechanics;
  document.documentElement.lang = lang;
  const vars = { goal: m.goal, ring: m.rings[3].ring };
  for (const n of document.querySelectorAll("[data-i18n]")) n.textContent = t(lang, n.dataset.i18n, vars);
  for (const n of document.querySelectorAll("[data-i18n-html]")) n.innerHTML = t(lang, n.dataset.i18nHtml, vars);
  for (const b of document.querySelectorAll("[data-lang]")) b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
  for (const b of document.querySelectorAll("[data-mode]")) b.setAttribute("aria-pressed", String(b.dataset.mode === state.mode));

  const rules = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  $("rules").replaceChildren(...rules.map((r) =>
    node("li", { textContent: t(lang, `rule_${r}`, { ...vars, steps: m.recharge_steps }) })));
  const { route, pokemon, plan } = current();
  state.key = pokemon.key;
  $("route").replaceChildren(...sortRoutes(state.data.routes, lang).map((r) =>
    node("option", { value: r.id, textContent: r.name[lang], selected: r.id === route.id })));
  $("search").value = pokemon[lang];
  $("screen-title").textContent = route.name[lang];
  $("screen-status").textContent = t(lang, { verifiee: "status_ok", communaute: "status_community" }[route.status] ?? "status_check");
  const big = route.rows.length > BIG || route.rows[0].length > BIG;
  const svg = drawMap($("map"), route, plan, lang, pokemon.best.zone, big && !state.wide);
  $("map-zoom").hidden = !big;
  $("map-zoom").textContent = t(lang, state.wide ? "map_zoom_in" : "map_zoom_out");
  $("map-hint").textContent = t(lang, plan.none ? "map_none" : state.start ? "map_custom" : "map_hint", vars);
  $("map-hint").parentElement.classList.toggle("warn", Boolean(plan.none));
  $("map-reset").hidden = !state.start;
  const notes = route.doubts[lang];
  $("map-note").hidden = !notes.length;
  $("map-note").textContent = notes.length ? t(lang, "note_t", { note: notes.join(" ") }) : "";
  svg.setAttribute("aria-label", `${route.name[lang]} — ${pokemon[lang]}`);
  writeUrl();
  renderResults(false);
  renderSheet();
  renderPlan();
  renderMechanics();
}

async function main() {
  state.lang = initialLang();
  state.data = await (await fetch("data/routes.json")).json();
  state.route = sortRoutes(state.data.routes, state.lang)[0].id;
  state.key = null;
  readUrl();

  for (const b of document.querySelectorAll("[data-lang]")) {
    b.addEventListener("click", () => {
      state.lang = b.dataset.lang;
      try { localStorage.setItem("ratr-lang", state.lang); } catch { /* tant pis */ }
      render();
    });
  }
  for (const b of document.querySelectorAll("[data-mode]")) {
    b.addEventListener("click", () => { state.mode = b.dataset.mode; render(); });
  }
  $("route").addEventListener("change", (e) => { state.route = e.target.value; state.key = null; state.start = null; render(); });
  $("map").addEventListener("click", (e) => {
    const xy = e.target.dataset?.xy;
    if (!xy) return;
    state.start = xy.split(",").map(Number);
    render();
  });
  $("map-reset").addEventListener("click", () => { state.start = null; render(); });
  $("map-zoom").addEventListener("click", () => { state.wide = !state.wide; render(); });
  const search = $("search");
  // Au clic, le champ se vide : on tape directement, le nom courant reste en filigrane.
  search.addEventListener("focus", () => {
    search.placeholder = current().pokemon[state.lang];
    search.value = "";
    renderResults(true);
  });
  search.addEventListener("input", () => renderResults(true, search.value));
  search.addEventListener("blur", () => { search.value = current().pokemon[state.lang]; renderResults(false); });
  search.addEventListener("keydown", (e) => {
    if (e.key === "Escape") search.blur();
    if (e.key !== "Enter") return;
    const first = renderResults(true, search.value)[0];
    if (first) choose(first.p.key, first.route.id);
  });
  render();
}

main();
