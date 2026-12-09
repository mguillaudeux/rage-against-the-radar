// La carte redessinée : une case = un carré, rien n'est extrait du jeu.
import { ringBox } from "./logic.js";

const NS = "http://www.w3.org/2000/svg";
const T = 32; // côté d'une case dans le viewBox
const PAD = 1; // marge en cases autour de la grille

function el(name, attrs = {}, parent = null, text = null) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== null) node.textContent = text;
  if (parent) parent.append(node);
  return node;
}

const css = (name) => `var(--${name})`;

function tile(g, kind, x, y, vertical = false) {
  const px = x * T, py = y * T;
  if (kind === "herbe") {
    el("rect", { x: px + 1, y: py + 1, width: T - 2, height: T - 2, rx: 3, fill: css("herbe") }, g);
    // trois brins : la même petite marque, répétée partout
    for (const dx of [9, 16, 23]) {
      el("path", { d: `M${px + dx} ${py + 22}v-9`, stroke: css("phosphore"), "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0.55 }, g);
    }
  } else if (kind.startsWith("fleurs-")) {
    const petal = { "fleurs-rouges": css("corail"), "fleurs-jaunes": css("ambre"), "fleurs-violettes": "#b79cf0" }[kind];
    el("rect", { x: px + 1, y: py + 1, width: T - 2, height: T - 2, rx: 3, fill: css("herbe") }, g);
    el("circle", { cx: px + 11, cy: py + 13, r: 2.6, fill: petal, opacity: 0.85 }, g);
    el("circle", { cx: px + 21, cy: py + 21, r: 2.6, fill: petal, opacity: 0.85 }, g);
  } else if (kind === "massif") {
    el("rect", { x: px + 1, y: py + 1, width: T - 2, height: T - 2, rx: 9, fill: "#0b1c1d", stroke: css("grille") }, g);
  } else if (kind === "cloture") {
    el("path", { d: vertical ? `M${px + T / 2} ${py}v${T}` : `M${px} ${py + T / 2}h${T}`, stroke: css("ecran-txt"), "stroke-width": 2, "stroke-dasharray": "5 3", opacity: 0.6 }, g);
  } else if (kind === "chemin") {
    el("circle", { cx: px + T / 2, cy: py + T / 2, r: 1.2, fill: css("ecran-txt"), opacity: 0.35 }, g);
  }
}

export const BIG = 20; // au-delà, on cadre par défaut autour de R

export function drawMap(container, route, plan, lang, zone = null, focus = false) {
  const rows = route.rows;
  const w = rows[0].length, h = rows.length;
  const [fx, fy] = plan?.start ?? [0, 0];
  const R = 7; // cases visibles de part et d'autre de R quand on cadre
  const box = focus
    ? [(fx - R) * T, (fy - R) * T, (2 * R + 1) * T, (2 * R + 1) * T]
    : [-PAD * T, -PAD * T, (w + 2 * PAD) * T, (h + 2 * PAD) * T];
  const svg = el("svg", {
    viewBox: box.join(" "),
    role: "img",
  });
  const ground = el("g", {}, svg);
  rows.forEach((row, y) => [...row].forEach((s, x) => {
    const kind = route.legend[s];
    const fence = (r, c) => route.legend[rows[r]?.[c]] === "cloture";
    const vertical = kind === "cloture" && !fence(y, x - 1) && !fence(y, x + 1);
    if (s !== ".") tile(ground, kind, x, y, vertical);
  }));

  for (const mark of route.landmarks) {
    el("text", {
      x: (mark.xy[0] + 0.5) * T, y: (mark.xy[1] + 0.5) * T + 4,
      "text-anchor": "middle", "font-family": "Silkscreen, monospace", "font-size": 10,
      fill: css("ecran-txt"), "letter-spacing": 1,
    }, svg, mark[lang].toUpperCase());
  }

  if (plan?.targets) {
    const over = el("g", {}, svg);
    for (const [x, y] of plan.safe) {
      el("rect", { x: x * T + 12, y: y * T + 24, width: 8, height: 3, fill: css("phosphore") }, over);
    }
    const box = ringBox(plan.start, 4);
    el("rect", {
      x: box.x * T, y: box.y * T, width: box.size * T, height: box.size * T,
      fill: "none", stroke: css("ambre"), "stroke-width": 2, "stroke-dasharray": "2 6", "stroke-linecap": "round",
    }, over);
    for (const target of plan.targets) {
      const [x, y] = target.xy;
      el("rect", { x: x * T + 2, y: y * T + 2, width: T - 4, height: T - 4, rx: 4, fill: css("ambre") }, over);
      el("text", {
        x: (x + 0.5) * T, y: (y + 0.5) * T + 5, "text-anchor": "middle",
        "font-family": "Silkscreen, monospace", "font-size": 14, fill: "#10282a",
      }, over, String(target.n));
    }
    const [sx, sy] = plan.start;
    el("rect", { x: sx * T + 2, y: sy * T + 2, width: T - 4, height: T - 4, rx: 4, fill: css("cyan") }, over);
    el("text", {
      x: (sx + 0.5) * T, y: (sy + 0.5) * T + 5, "text-anchor": "middle",
      "font-family": "Silkscreen, monospace", "font-size": 14, fill: "#10282a",
    }, over, "R");
  }
  if (zone) {
    const clicks = el("g", {}, svg);
    rows.forEach((row, y) => [...row].forEach((s, x) => {
      if (s !== zone) return;
      el("rect", { x: x * T + 1, y: y * T + 1, width: T - 2, height: T - 2, rx: 3, fill: "transparent", "data-xy": `${x},${y}` }, clicks);
    }));
  }
  container.replaceChildren(svg);
  return svg;
}
