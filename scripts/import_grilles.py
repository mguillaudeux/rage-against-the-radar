"""Fabrique data/routes/*.json à partir des grilles de l'analyse communautaire et des tables Poképédia.

Usage : uv run python scripts/import_grilles.py
- data/sources/analyse-communautaire-grilles.txt : grilles relevées dans le document
  « POKEMON X AND Y POKE RADAR ROUTE ANALYSIS » (# = case d'herbe ou de fleurs).
- data/raw/pokemon_species_names.csv : noms PokeAPI, pour le numéro de Pokédex et le nom anglais.
"""

import csv
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SYMBOL = {"herbe": "h", "fleurs-violettes": "v", "fleurs-jaunes": "j", "fleurs-rouges": "f"}
TERRAIN = {
    "herbe": ("hautes herbes", "tall grass"),
    "fleurs-violettes": ("fleurs violettes", "purple flowers"),
    "fleurs-jaunes": ("fleurs jaunes", "yellow flowers"),
    "fleurs-rouges": ("fleurs rouges", "red flowers"),
    "fleurs-violettes+fleurs-jaunes": ("fleurs violettes et jaunes", "purple and yellow flowers"),
    "fleurs-rouges+fleurs-jaunes": ("fleurs rouges et jaunes", "red and yellow flowers"),
    "herbe+fleurs-rouges": ("hautes herbes", "tall grass"),
}
MAIN = {
    "fleurs-violettes+fleurs-jaunes": "fleurs-violettes",
    "fleurs-rouges+fleurs-jaunes": "fleurs-jaunes",
    "herbe+fleurs-rouges": "herbe",
}
PLACES = {
    "route-2": ("Route 2 · Chemin Progrès", "Route 2"),
    "route-3": ("Route 3 · Chemin Ouvert", "Route 3"),
    "route-4": ("Route 4 · Route Fleurie", "Route 4"),
    "route-5": ("Route 5 · Chemin du Versant", "Route 5"),
    "route-7": ("Route 7 · Chemin des Berges", "Route 7"),
    "route-8": ("Route 8 · Falaise Muraille", "Route 8"),
    "route-10": ("Route 10 · Route Menhir", "Route 10"),
    "route-11": ("Route 11 · Chemin Miroir", "Route 11"),
    "route-12": ("Route 12 · Chemin Fourrage", "Route 12"),
    "route-14": ("Route 14 · Laie Romant-sous-Bois", "Route 14"),
    "route-15": ("Route 15 · Chemin Brun", "Route 15 · Brun Way"),
    "route-16": ("Route 16 · Chemin Tristesse", "Route 16"),
    "route-18": ("Route 18 · Chemin des Gorges", "Route 18"),
    "route-19": ("Route 19 · Chemin du Val", "Route 19"),
    "route-20": ("Route 20 · Bois du Dédale", "Route 20"),
    "route-21": ("Route 21 · Chemin Final", "Route 21"),
    "route-22": ("Route 22 · Chemin Détour", "Route 22"),
    "foret-de-neuvartault": ("Forêt de Neuvartault", "Santalune Forest"),
    "baie-azur": ("Baie Azur", "Azure Bay"),
    "village-pokemon": ("Village Pokémon", "Pokémon Village"),
}
# Tables de rencontres relevées sur Poképédia (X / Y) : nom français, versions, taux en pour cent.
T = {
    (
        "route-2",
        "herbe",
    ): "Sapereau xy 20, Passerouge xy 20, Lépidonille xy 20, Zigzaton xy 15, Roucool xy 14, Aspicot x 11, Chenipan y 11",
    (
        "route-3",
        "herbe",
    ): "Keunotor xy 20, Sapereau xy 20, Passerouge xy 20, Roucool xy 10, Azurill xy 10, Cheniti xy 10, Pikachu xy 5, Insolourdo xy 5",
    (
        "route-4",
        "fleurs-jaunes",
    ): "Apitrini xy 30, Flabébé xy 35, Coxy xy 10, Skitty xy 10, Rozbouton xy 10, Tarsal xy 5",
    (
        "route-5",
        "fleurs-violettes",
    ): "Cabriolaine xy 30, Pandespiègle xy 20, Doduo xy 10, Gloupti xy 10, Sapereau xy 10, Couafarel xy 10, Abra xy 5, Posipi x 5, Négapi y 5",
    (
        "route-7",
        "herbe",
    ): "Cradopaud xy 35, Queulorior xy 10, Muciole xy 10, Lumivole xy 10, Rosélia xy 10, Couaneton xy 10, Sucroquin x 10, Fluvetin y 10, Flabébé xy 5",
    (
        "route-7",
        "fleurs-violettes",
    ): "Flabébé xy 35, Queulorior xy 10, Muciole xy 10, Lumivole xy 10, Rosélia xy 10, Couaneton xy 10, Sucroquin x 10, Fluvetin y 10, Cradopaud xy 5",
    (
        "route-8",
        "herbe",
    ): "Spoink xy 20, Mangriff x 15, Séviper y 15, Absol xy 5, Draby xy 5, Baudrive xy 20, Kungfouine xy 20, Sepiatop xy 15",
    (
        "route-10",
        "herbe",
    ): "Évoli xy 5, Snubbull xy 10, Malosse x 10, Dynavolt y 10, Cryptéro xy 20, Emolga xy 5, Gringolem xy 30, Brutalibré xy 20",
    (
        "route-11",
        "herbe",
    ): "Nidorina x 5, Nidorina y 10, Nidorino x 10, Nidorino y 5, Hariyama xy 20, Étourvol xy 20, Korillon xy 10, Moufouette xy 10, Karaclée x 20, Judokrak y 20, Dedenne xy 5",
    (
        "route-12",
        "fleurs-jaunes",
    ): "Ramoloss xy 10, Noeunoeuf xy 10, Tauros xy 30, Écrémeuh xy 30, Scarabrute x 5, Scarhino y 5, Pachirisu xy 5, Pijako xy 10",
    (
        "route-14",
        "herbe",
    ): "Boustiflor xy 20, Spectrum xy 5, Maraiste xy 10, Rapion xy 20, Vortente xy 10, Carabing xy 10, Escargaume xy 10, Mucuscule xy 15",
    (
        "route-15",
        "herbe",
    ): "Grahyèna x 30, Léopardus y 30, Rapion xy 20, Trompignon xy 20, Miradar xy 10, Scalpion xy 10, Trousselin xy 10",
    (
        "route-16",
        "fleurs-jaunes",
    ): "Boustiflor xy 20, Mustéflott xy 20, Rapion xy 20, Trompignon xy 20, Trousselin xy 10, Brocélôme xy 10",
    (
        "route-18",
        "herbe",
    ): "Sablaireau xy 10, Gravalanch xy 15, Galegon x 10, Ymphect y 10, Chartor xy 20, Ouvrifier xy 30, Aflamanoir xy 5, Fermite xy 10",
    (
        "route-18",
        "fleurs-rouges",
    ): "Sablaireau xy 20, Gravalanch xy 15, Galegon x 30, Ymphect y 30, Chartor xy 10, Ouvrifier xy 10, Aflamanoir xy 5, Fermite xy 10",
    (
        "route-19",
        "fleurs-violettes",
    ): "Drascore xy 30, Boustiflor xy 20, Maraiste xy 10, Carabing xy 10, Escargaume xy 10, Colimucus xy 10, Spectrum xy 5, Vortente xy 5",
    (
        "route-20",
        "herbe",
    ): "Rondoudou xy 20, Noarfang xy 30, Zoroark xy 5, Mesmérella xy 10, Gaulet xy 25, Desséliande xy 10",
    (
        "route-20",
        "fleurs-rouges",
    ): "Rondoudou xy 10, Noarfang xy 10, Zoroark xy 5, Mesmérella xy 30, Gaulet xy 25, Desséliande xy 20",
    (
        "route-21",
        "fleurs-violettes",
    ): "Insécateur xy 10, Ursaring xy 10, Spinda xy 20, Altaria xy 20, Mustéflott xy 40",
    (
        "route-22",
        "herbe",
    ): "Psykokwak xy 10, Canarticho xy 10, Insolourdo xy 5, Azurill xy 20, Keunotor xy 10, Riolu xy 5, Sapereau xy 20, Hélionceau xy 20",
    (
        "route-22",
        "fleurs-jaunes",
    ): "Psykokwak xy 20, Canarticho xy 10, Azumarill xy 20, Insolourdo xy 5, Castorno xy 20, Riolu xy 5, Excavarenne xy 10, Hélionceau xy 10",
    (
        "foret-de-neuvartault",
        "herbe",
    ): "Chenipan x 10, Chenipan y 20, Chrysacier y 4, Aspicot x 20, Aspicot y 10, Coconfort x 4, Pikachu xy 6, Feuillajou xy 10, Flamajou xy 10, Flotajou xy 10, Passerouge xy 10, Lépidonille xy 20",
    ("baie-azur", "herbe"): "Ramoloss xy 40, Noeunoeuf xy 10, Pijako xy 35, Sepiatop xy 15",
    (
        "village-pokemon",
        "fleurs-jaunes",
    ): "Rondoudou xy 10, Métamorph xy 20, Noarfang xy 10, Zoroark xy 10, Mesmérella xy 30, Gaulet xy 20",
}
NOTES = {
    "route-4": (
        "Fleurs rouges et jaunes ne sont pas distinguées case par case : les taux affichés sont ceux des fleurs jaunes.",
        "Red and yellow flowers are not told apart tile by tile: the rates shown are the yellow-flower ones.",
    ),
    "route-7|fleurs-violettes+fleurs-jaunes": (
        "Fleurs violettes et jaunes ont la même table, à la couleur de Flabébé près.",
        "Purple and yellow flowers share one table, apart from Flabébé's colour.",
    ),
    "route-15": (
        "Le bloc du haut est fait de fleurs rouges : il compte pour les anneaux, mais sa table n'est pas encore saisie.",
        "The top block is red flowers: it counts for the rings, but its table is not entered yet.",
    ),
}


def place_of(raw_id: str) -> str:
    return raw_id if raw_id in PLACES else re.sub(r"-\d$", "", raw_id)


def norm(s: str) -> str:
    s = s.replace("œ", "oe").replace("Œ", "Oe")
    return unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()


def names() -> dict[str, tuple[int, str, str]]:
    fr: dict[int, str] = {}
    en: dict[int, str] = {}
    with (ROOT / "data/raw/pokemon_species_names.csv").open(encoding="utf-8") as f:
        for row in csv.DictReader(f):
            if row["local_language_id"] == "5":
                fr[int(row["pokemon_species_id"])] = row["name"]
            if row["local_language_id"] == "9":
                en[int(row["pokemon_species_id"])] = row["name"]
    return {norm(n): (i, n, en[i]) for i, n in fr.items()}


def table(spec: str, known: dict[str, tuple[int, str, str]]) -> list[dict[str, object]]:
    out = []
    for part in spec.split(", "):
        name, versions, rate = part.rsplit(" ", 2)
        dex, fr, en = known[norm(name)]
        out.append({"dex": dex, "fr": fr, "en": en, "rate": int(rate), "versions": list(versions)})
    return out


def main() -> None:
    known = names()
    text = (ROOT / "data/sources/analyse-communautaire-grilles.txt").read_text(encoding="utf-8")
    seen: dict[str, int] = {}
    for old in (ROOT / "data/routes").glob("*.json"):
        old.unlink()
    for order, block in enumerate(text.strip().split("## ")[1:]):
        head, *rows = block.strip().split("\n")
        raw_id, terrain, resets = head.split("|")
        place = place_of(raw_id)
        main_terrain = MAIN.get(terrain, terrain)
        symbol = SYMBOL[main_terrain]
        grid = [r.replace("#", symbol) for r in rows]
        legend = {symbol: main_terrain}
        zones = {symbol: {"encounters": table(T[(place, main_terrain)], known)}}
        if place == "route-15":  # le bloc du haut à droite est en fleurs rouges
            grid = [r[:5] + r[5:].replace("h", "f") if y < 6 else r for y, r in enumerate(grid)]
            legend["f"] = "fleurs-rouges"
            zones["f"] = {"encounters": []}
        key = f"{place}|{main_terrain}"
        seen[key] = seen.get(key, 0) + 1
        total = sum(
            1
            for b in text.split("## ")[1:]
            if place_of(b.split("|")[0]) == place and b.split("|")[1] == terrain
        )
        letter = f" · {'ABC'[seen[key] - 1]}" if total > 1 else ""
        fr_place, en_place = PLACES[place]
        fr_t, en_t = TERRAIN[terrain]
        note = NOTES.get(f"{place}|{terrain}") or NOTES.get(place)
        data = {
            "id": f"{place}-{main_terrain}" + (f"-{'abc'[seen[key] - 1]}" if total > 1 else ""),
            "order": order,
            "name": {"fr": f"{fr_place} · {fr_t}{letter}", "en": f"{en_place} · {en_t}{letter}"},
            "status": "communaute",
            "source": "POKEMON X AND Y POKE RADAR ROUTE ANALYSIS (document communautaire)",
            "community_resets": [
                [int(a), int(b), int(c)]
                for a, b, c in re.findall(r"(\d+),(\d+)\((\d+)/32\)", resets)
            ],
            "doubts": {"fr": [note[0]] if note else [], "en": [note[1]] if note else []},
            "legend": legend,
            "landmarks": [],
            "rows": grid,
            "zones": zones,
        }
        path = ROOT / "data/routes" / f"{data['id']}.json"
        path.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(len(list((ROOT / "data/routes").glob("*.json"))), "fichiers écrits")


if __name__ == "__main__":
    main()
