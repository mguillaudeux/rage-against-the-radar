import { STRINGS, t } from "./i18n.js";
import { filterPokemon, gradeLevel, GRADE_ORDER, num, oneIn, pct, sortRoutes, spriteUrl } from "./logic.js";
import { drawMap } from "./map.js";

const $ = (id) => document.getElementById(id);
const state = { lang: "fr", route: null, key: null, mode: "capture", data: null };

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

function current() {
  const route = state.data.routes.find((r) => r.id === state.route);
  const pokemon = route.pokemon.find((p) => p.key === state.key) ?? route.pokemon[0];
  return { route, pokemon, plan: pokemon.best[state.mode] };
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

function figure(label, value, small = "") {
  return node("div", {}, [
    node("dt", { textContent: label }),
    node("dd", {}, [value, ...(small ? [node("small", { textContent: small })] : [])]),
  ]);
}

function renderSheet() {
  const { lang } = state;
  const { pokemon, plan } = current();
  const m = state.data.mechanics;
  const level = gradeLevel(plan.grade);
  const one = (p) => t(lang, "unit_one_in", { n: oneIn(p, lang) });
  $("sheet").replaceChildren(
    node("div", { className: "sheet-head" }, [
      sprite(pokemon),
      node("div", {}, [
        node("h3", { textContent: pokemon[lang] }),
        node("div", { className: "sheet-sub" }, [
          versions(pokemon),
          t(lang, "sheet_rate", { rate: pct(pokemon.best.rate / 100, lang) }),
        ]),
      ]),
    ]),
    (() => {
      const r = node("div", { className: "ribbon" }, [
        node("small", { textContent: t(lang, "grade_label") }),
        node("strong", { textContent: t(lang, `grade_${plan.grade}`) }),
        node("div", { className: "segs" }, GRADE_ORDER.map((_, i) => node("i", { className: i < level ? "on" : "" }))),
      ]);
      r.dataset.grade = plan.grade;
      return r;
    })(),
    node("dl", { className: "figures" }, [
      figure(t(lang, "fig_reach", { goal: m.goal }), pct(plan.reach_goal, lang)),
      figure(t(lang, "fig_hit"), one(plan.hit_rate)),
      figure(t(lang, "fig_resets"), `≈ ${num(plan.resets, lang)}`, t(lang, "unit_steps", { steps: m.recharge_steps })),
      figure(t(lang, "fig_start"), `≈ ${num(plan.start_radars, lang)}`),
      figure(t(lang, "fig_risk"), pct(plan.start_risk, lang, plan.start_risk ? 1 : 0)),
      figure(t(lang, "fig_shiny", { goal: m.goal }), one(plan.shiny_radar)),
    ]),
  );
}

function renderPlan() {
  const { lang } = state;
  const { route, pokemon, plan } = current();
  const m = state.data.mechanics;
  const ring4 = m.rings[3];
  const both = pokemon.best;
  const vars = {
    name: pokemon[lang], start: num(plan.start_radars, lang), ring: ring4.ring, count: plan.targets.length,
    steps: m.recharge_steps, resets: num(plan.resets, lang), goal: m.goal, shiny: oneIn(plan.shiny_radar, lang),
    ko: pct(ring4.ko.violent, lang), capture: pct(ring4.capture.violent, lang),
    reachKo: pct(both.ko.reach_goal, lang), reachCapture: pct(both.capture.reach_goal, lang),
  };
  $("steps").replaceChildren(...["start", "target", "reset", "capture", "shiny"].map((k, i) => card({
    tag: String(i + 1).padStart(2, "0"), title: t(lang, `step_${k}_t`, vars),
    fig: t(lang, `step_${k}_fig`, vars), text: t(lang, `step_${k}`, vars),
  })));
  const worst = Math.max(...plan.targets.map((x) => x.risk));
  const none = t(lang, "risk_none");
  const risks = [
    card({ tone: "warn", title: t(lang, "risk_entry_t"), fig: t(lang, "unit_one_in", { n: oneIn(1 - plan.entry_success, lang) }), text: t(lang, "risk_entry") }),
    card({ tone: plan.start_risk ? "bad" : "ok", title: t(lang, "risk_start_t"), fig: plan.start_risk ? pct(plan.start_risk, lang, 1) : none, text: t(lang, plan.start_risk ? "risk_start" : "risk_start_zero") }),
    card({ tone: worst ? "bad" : "ok", title: t(lang, "risk_targets_t"), fig: worst ? pct(worst, lang, 1) : none, text: t(lang, worst ? "risk_targets" : "risk_targets_zero") }),
    card({ tone: "ok", title: t(lang, "risk_decoy_t"), fig: t(lang, "risk_decoy_fig"), text: t(lang, "risk_decoy", vars) }),
  ];
  if (route.status === "communaute" && route.doubts[lang].length) {
    risks.push(card({ tone: "warn", title: t(lang, "note_t"), text: route.doubts[lang].join(" ") }));
    risks.at(-1).classList.add("check");
  }
  if (route.status === "a-verifier") {
    const check = card({ tone: "warn", title: t(lang, "risk_grid_t"), text: t(lang, "risk_grid") });
    check.classList.add("check");
    check.append(node("ul", {}, route.doubts[lang].map((d) => node("li", { textContent: d }))));
    risks.push(check);
  }
  $("risks").replaceChildren(...risks);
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
    take("rates"),
    take("lies", `${pct(m.lies.violent_looks_regular, lang)} · ${pct(m.lies.regular_looks_violent, lang)}`),
    take("floor", `${pct(m.floor_reach_goal.capture, lang)} · ${pct(m.floor_reach_goal.ko, lang)}`),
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
  const svg = drawMap($("map"), route, plan, lang);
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
  $("route").addEventListener("change", (e) => { state.route = e.target.value; state.key = null; render(); });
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
