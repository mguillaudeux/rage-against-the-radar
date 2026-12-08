"""CLI : `ratr build` calcule les plans, `ratr report` les résume dans le terminal."""

from __future__ import annotations

import argparse
from pathlib import Path

from ratr.build import build

ROOT = Path(__file__).resolve().parents[2]


def main() -> None:
    parser = argparse.ArgumentParser(prog="ratr", description=__doc__)
    parser.add_argument("command", choices=["build", "report"])
    args = parser.parse_args()
    payload = build(ROOT / "data", ROOT / "web" / "data" / "routes.json")
    if args.command == "build":
        print(f"{len(payload['routes'])} route(s) -> web/data/routes.json")
        return
    for route in payload["routes"]:
        print(f"\n{route['name']['fr']} ({route['status']})")
        for p in route["pokemon"]:
            c, k = p["best"]["capture"], p["best"]["ko"]
            print(
                f"  {p['fr']:<12} {p['best']['rate']:>3} %  départ {c['start']}  "
                f"{len(c['targets'])} cibles  40 : {c['reach_goal']:.1%} (KO {k['reach_goal']:.1%})"
                f"  "
                f"relances {c['resets']}  effort {c['effort']} -> {c['grade']}"
            )
