import { STRINGS, t } from "./i18n.js";
import { evaluateStart, filterPokemon, gradeLevel, GRADE_ORDER, num, oneIn, pct, sortRoutes, spriteUrl } from "./logic.js";
import { drawMap } from "./map.js";

const $ = (id) => document.getElementById(id);
const state = { lang: "fr", route: null, key: null, start: null, mode: "capture", data: null };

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
  const { route } = current();
  const list = $("results");
  const found = filterPokemon(route.pokemon, query, state.lang);
  list.replaceChildren(...(found.length ? found.map((p) => {
    const li = node("li", { role: "option", id: `opt-${p.key}` }, [
      sprite(p),
      node("span", {}, [
        node("span", { className: "pk-name", textContent: p[state.lang] }),
        node("span", { className: "pk-rate", textContent: pct(p.best.rate / 100, state.lang) }),
      ]),
      versions(p),
    ]);
    li.setAttribute("aria-selected", String(p.key === state.key));
    li.addEventListener("mousedown", (e) => { e.preventDefault(); choose(p.key); });
    return li;
  }) : [node("li", { className: "none", textContent: t(state.lang, "search_none") })]));
  list.hidden = !open;
  $("search").setAttribute("aria-expanded", String(open));
}

function choose(key) {
  state.key = key;
  state.start = null;
  $("search").blur();
  render();
}

// Une carte : étiquette ou voyant, titre, chiffre clé, une phrase.
function card({ tag = "", tone = "", title, fig = "", text }) {
  const head = [];
  if (tone) { const led = node("i", { className: "led" }); led.dataset.tone = tone; head.push(led); }
  head.push(tag || title);
  return node("li", { className: "card" }, [
    node("div", { className: "card-tag" }, head),
    ...(tag && title ? [node("h4", { textContent: title })] : []),
    ...(fig ? [node("div", { className: "card-fig", textContent: fig })] : []),
    node("p", { textContent: text }),
  ]);
}

function figure(label, value, small = "", tone = "") {
  const dt = node("dt", {}, []);
  if (tone) { const led = node("i", { className: "led" }); led.dataset.tone = tone; dt.append(led); }
  dt.append(label);
  return node("div", {}, [dt, node("dd", {}, [value, ...(small ? [node("small", { textContent: small })] : [])])]);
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
  const other = mode === "capture" ? "ko" : "capture";
  const otherPlan = planFor(route, pokemon, other);
  const level = gradeLevel(plan.grade);
  const one = (p) => t(lang, "unit_one_in", { n: oneIn(p, lang) });
  const none = t(lang, "unit_none");
  const worst = Math.max(...plan.targets.map((x) => x.risk));
  const ribbon = node("div", { className: "ribbon" }, [
    node("small", { textContent: t(lang, "grade_label") }),
    node("strong", { textContent: t(lang, `grade_${plan.grade}`) }),
    node("div", { className: "segs" }, GRADE_ORDER.map((_, i) => node("i", { className: i < level ? "on" : "" }))),
  ]);
  ribbon.dataset.grade = plan.grade;
  $("sheet").replaceChildren(head, ribbon, node("dl", { className: "figures" }, [
    figure(t(lang, "fig_reach", { goal: m.goal }), pct(plan.reach_goal, lang),
      otherPlan.none ? "" : t(lang, `fig_reach_other_${other}`, { value: pct(otherPlan.reach_goal, lang) })),
    figure(t(lang, "fig_targets"), String(plan.targets.length)),
    figure(t(lang, "fig_hit"), one(plan.hit_rate)),
    figure(t(lang, "fig_resets"), `≈ ${num(plan.resets, lang)}`, t(lang, "unit_steps", { steps: m.recharge_steps })),
    figure(t(lang, "fig_start"), `≈ ${num(plan.start_radars, lang)}`),
    figure(t(lang, "fig_entry"), one(1 - plan.entry_success), "", "warn"),
    figure(t(lang, "fig_risk"), plan.start_risk ? pct(plan.start_risk, lang, 1) : none, "", plan.start_risk ? "bad" : "ok"),
    figure(t(lang, "fig_after"), worst ? pct(worst, lang, 1) : none, "", worst ? "bad" : "ok"),
    figure(t(lang, "fig_shiny", { goal: m.goal }), one(plan.shiny_radar)),
  ]));
}

function renderPlan() {
  const { lang } = state;
  const { pokemon } = current();
  const m = state.data.mechanics;
  const r4 = m.rings[3];
  const vars = {
    name: pokemon[lang], ring: r4.ring, steps: m.recharge_steps, goal: m.goal, links: m.goal - 1,
    slots: 4 * (2 * r4.ring + 1), shiny: m.shiny_at_goal,
    ko: pct(r4.ko.violent, lang), capture: pct(r4.capture.violent, lang),
    lookKo: pct(r4.ko.looks_violent, lang), lookCapture: pct(r4.capture.looks_violent, lang),
    trustKo: pct(r4.ko.trust, lang, 1), trustCapture: pct(r4.capture.trust, lang, 1),
  };
  $("steps").replaceChildren(...["start", "target", "reset", "capture", "shiny"].map((k, i) => card({
    tag: String(i + 1).padStart(2, "0"), title: t(lang, `step_${k}_t`, vars), text: t(lang, `step_${k}`, vars),
  })));
  const figs = ["reach", "targets", "hit", "resets", "start", "entry", "risk", "shiny"];
  $("explain").replaceChildren(...figs.map((k) => card({
    tag: t(lang, `fig_${k}`, vars), title: "", text: t(lang, `exp_${k}`, vars),
  })));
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
  const take = (k, fig = "") => card({ tag: t(lang, `take_${k}_t`), title: "", fig, text: t(lang, `take_${k}`, tv) });
  $("takeaways").replaceChildren(
    take("draw", t(lang, "take_draw_fig", tv)),
    take("rates", `${pct(m.rings[3].ko.violent, lang)} · ${pct(m.rings[3].capture.violent, lang)}`),
    take("lies", `${pct(m.lies.violent_looks_regular, lang)} · ${pct(m.lies.regular_looks_violent, lang)}`),
    take("floor", `${pct(m.floor_reach_goal.capture, lang)} · ${pct(m.floor_reach_goal.ko, lang)}`),
    take("decoy", t(lang, "take_decoy_fig", tv)),
    take("music", pct(m.music.base, lang)),
  );
  $("ribbons").replaceChildren(...m.grades.map((g) => {
    const item = node("li", {}, [
      node("strong", { textContent: t(lang, `grade_${g.id}`) }),
      node("span", { textContent: g.below ? t(lang, "ribbon_below", { n: g.below }) : t(lang, "ribbon_above") }),
    ]);
    item.dataset.grade = g.id;
    return item;
  }));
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
  const svg = drawMap($("map"), route, plan, lang, pokemon.best.zone);
  $("map-hint").textContent = t(lang, plan.none ? "map_none" : state.start ? "map_custom" : "map_hint", vars);
  $("map-hint").parentElement.classList.toggle("warn", Boolean(plan.none));
  $("map-reset").hidden = !state.start;
  const notes = route.doubts[lang];
  $("map-note").hidden = !notes.length;
  $("map-note").textContent = notes.length ? `${t(lang, "note_t")} : ${notes.join(" ")}` : "";
  svg.setAttribute("aria-label", `${route.name[lang]} — ${pokemon[lang]}`);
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
  const search = $("search");
  search.addEventListener("focus", () => { search.select(); renderResults(true); });
  search.addEventListener("input", () => renderResults(true, search.value));
  search.addEventListener("blur", () => { search.value = current().pokemon[state.lang]; renderResults(false); });
  search.addEventListener("keydown", (e) => {
    const first = filterPokemon(current().route.pokemon, search.value, state.lang)[0];
    if (e.key === "Enter" && first) choose(first.key);
    if (e.key === "Escape") search.blur();
  });
  render();
}

main();
