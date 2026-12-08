"""Le JSON publié est-il à jour, et dit-il ce que le site affirme ?"""

import json
from pathlib import Path

from ratr.build import build, grade
from ratr.routes import load_routes

ROOT = Path(__file__).resolve().parents[2]
PUBLISHED = ROOT / "web" / "data" / "routes.json"


def test_le_json_publie_est_celui_que_le_code_calcule(tmp_path: Path) -> None:
    fresh = build(ROOT / "data", tmp_path / "routes.json")
    assert json.loads(PUBLISHED.read_text(encoding="utf-8")) == fresh


def test_chaque_table_de_rencontres_fait_100_dans_chaque_version() -> None:
    assert load_routes(ROOT / "data" / "routes")  # load_route lève sinon


def test_route_15_scalpion() -> None:
    data = json.loads(PUBLISHED.read_text(encoding="utf-8"))
    route = next(r for r in data["routes"] if r["id"] == "route-15")
    scalpion = next(p for p in route["pokemon"] if p["fr"] == "Scalpion")
    plan = scalpion["best"]["capture"]
    assert scalpion["en"] == "Pawniard" and scalpion["best"]["rate"] == 10
    assert len(plan["targets"]) == 6
    assert plan["start_risk"] == 0 and all(t["risk"] == 0 for t in plan["targets"])
    assert plan["reach_goal"] > scalpion["best"]["ko"]["reach_goal"]
    assert plan["grade"] == grade(plan["effort"])
    versions = {p["fr"]: p["versions"] for p in route["pokemon"]}
    assert versions["Grahyèna"] == ["x"] and versions["Léopardus"] == ["y"]


def test_les_chiffres_du_readme_sortent_du_json() -> None:
    data = json.loads(PUBLISHED.read_text(encoding="utf-8"))
    route = next(r for r in data["routes"] if r["id"] == "route-15")
    best = next(p for p in route["pokemon"] if p["fr"] == "Scalpion")["best"]
    capture, ko = best["capture"], best["ko"]
    grades = {"cauchemar": "Ruban Cauchemar"}
    sentence = (
        f"Exemple, Scalpion sur la route 15 : {len(capture['targets'])} cibles depuis R, "
        f"{capture['reach_goal']:.0%} de chances d'aller à 40 en capturant, "
        f"{ko['reach_goal']:.0%} en mettant K.O., "
        f"et environ {capture['resets']:.0f} relances à prévoir. {grades[capture['grade']]}."
    ).replace("%", " %")
    assert sentence in (ROOT / "README.md").read_text(encoding="utf-8")
