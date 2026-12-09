"""Le JSON publié est-il à jour, et dit-il ce que le site affirme ?"""

import json
from pathlib import Path
from typing import Any

from ratr.build import build, grade
from ratr.radar import ring_tiles
from ratr.routes import load_routes

ROOT = Path(__file__).resolve().parents[2]
PUBLISHED = ROOT / "web" / "data" / "routes.json"


def test_le_json_publie_est_celui_que_le_code_calcule(tmp_path: Path) -> None:
    fresh = build(ROOT / "data", tmp_path / "routes.json")
    assert json.loads(PUBLISHED.read_text(encoding="utf-8")) == fresh


def test_chaque_table_de_rencontres_fait_100_dans_chaque_version() -> None:
    assert load_routes(ROOT / "data" / "routes")  # load_route lève sinon


def _route(route_id: str) -> dict[str, Any]:
    data = json.loads(PUBLISHED.read_text(encoding="utf-8"))
    return next(r for r in data["routes"] if r["id"] == route_id)


def test_route_15_scalpion() -> None:
    route = _route("route-15-herbe")
    scalpion = next(p for p in route["pokemon"] if p["fr"] == "Scalpion")
    plan = scalpion["best"]["capture"]
    assert scalpion["en"] == "Pawniard" and scalpion["best"]["rate"] == 10
    assert plan["start_risk"] == 0 and all(t["risk"] == 0 for t in plan["targets"])
    assert plan["reach_goal"] > scalpion["best"]["ko"]["reach_goal"]
    assert plan["grade"] == grade(plan["effort"])
    versions = {p["fr"]: p["versions"] for p in route["pokemon"]}
    assert versions["Grahyèna"] == ["x"] and versions["Léopardus"] == ["y"]


def test_les_cases_de_lancement_de_l_analyse_communautaire_sont_sur_de_l_herbe() -> None:
    routes = load_routes(ROOT / "data" / "routes")
    assert len(routes) == 28
    for route in routes:
        for x, y, safe in route.raw["community_resets"]:
            assert (x, y) in route.grass, route.id
            ring = [t for t in ring_tiles((x, y), 4) if t in route.grass]
            assert len(ring) >= safe, route.id


def test_le_classement_retrouve_celui_de_la_communaute_aux_deux_bouts() -> None:
    def effort(route_id: str) -> float:
        return min(p["best"]["capture"]["effort"] for p in _route(route_id)["pokemon"])

    easy = [
        effort(r)
        for r in ("baie-azur-herbe", "village-pokemon-fleurs-jaunes", "route-5-fleurs-violettes")
    ]
    hard = [effort(r) for r in ("route-3-herbe", "route-11-herbe", "route-4-fleurs-jaunes-a")]
    assert max(easy) < min(hard)


def test_les_chiffres_du_readme_sortent_du_json() -> None:
    best = next(p for p in _route("route-15-herbe")["pokemon"] if p["fr"] == "Scalpion")["best"]
    capture, ko = best["capture"], best["ko"]
    grades = {"cauchemar": "Nightmare Ribbon"}
    sentence = (
        f"Pawniard on Route 15: {len(capture['targets'])} targets from R, "
        f"a {capture['reach_goal']:.0%} chance of reaching 40 if you catch, "
        f"{ko['reach_goal']:.0%} if you knock out, "
        f"and about {capture['resets']:.0f} resets along the way. {grades[capture['grade']]}."
    )
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    assert sentence in readme
    mech = json.loads(PUBLISHED.read_text(encoding="utf-8"))["mechanics"]
    ring4 = mech["rings"][3]
    assert f"{ring4['ko']['violent']:.0%} after a knock-out" in readme
    assert f"{ring4['capture']['violent']:.0%} after a catch" in readme
    pokemon = {p["fr"] + "".join(p["versions"]) for r in _all_routes() for p in r["pokemon"]}
    assert f"the {len(pokemon)} Pokémon" in readme


def _all_routes() -> list[dict[str, Any]]:
    routes: list[dict[str, Any]] = json.loads(PUBLISHED.read_text(encoding="utf-8"))["routes"]
    return routes
