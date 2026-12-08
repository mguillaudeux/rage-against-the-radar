"""Le modèle du Poké Radar de Pokémon X et Y.

Tout vient du désassemblage publié par Anubis (Lusamine) en avril 2025, qui prolonge
le travail de wwwwwwzx (2018). Voir SOURCES.md pour les liens et ce qui reste une inférence.
"""

from __future__ import annotations

from collections.abc import Mapping, Set
from dataclasses import dataclass
from functools import cache

Tile = tuple[int, int]

RINGS = (1, 2, 3, 4)
# Chance, en pour cent, qu'un patch tiré sur de l'herbe soit un « vrai » patch violent
# (espèce chaînée forcée), par anneau. Table KO et table capture.
CONTINUE_KO = (23, 43, 63, 83)
CONTINUE_CAPTURE = (33, 53, 73, 93)
# Les herbes mentent : un patch violent a l'air violent 8 fois sur 10,
# un patch normal a l'air violent 1 fois sur 10.
LOOKS_VIOLENT_IF_VIOLENT = 0.8
LOOKS_VIOLENT_IF_REGULAR = 0.1
SHINY_DENOMINATOR_AT_40 = 100
CHAIN_GOAL = 40
RECHARGE_STEPS = 50
# Musique « rapide » : à chaque maillon, elle peut mettre le taux chromatique au maximum.
MUSIC_RATE = 0.02
MUSIC_RATE_BIRTHDAY = 0.04


def continue_rate(ring: int, captured: bool) -> float:
    table = CONTINUE_CAPTURE if captured else CONTINUE_KO
    return table[ring - 1] / 100


@cache
def ring_distribution(ring: int) -> dict[Tile, float]:
    """Probabilité de chaque décalage (dx, dy) tiré dans un anneau.

    Le jeu tire un côté du carré (1 chance sur 4), puis une position sur ce côté parmi
    2 x anneau + 1. Les coins appartiennent à deux côtés : ils sortent deux fois plus.
    """
    weight = 1 / (4 * (2 * ring + 1))
    dist: dict[Tile, float] = {}
    for offset in range(-ring, ring + 1):
        for tile in ((offset, -ring), (offset, ring), (-ring, offset), (ring, offset)):
            dist[tile] = dist.get(tile, 0.0) + weight
    return dist


def ring_tiles(pos: Tile, ring: int) -> dict[Tile, float]:
    x, y = pos
    return {(x + dx, y + dy): p for (dx, dy), p in ring_distribution(ring).items()}


def ring_mass(pos: Tile, ring: int, grass: Set[Tile]) -> float:
    """Chance que la case tirée dans cet anneau soit de l'herbe."""
    return sum(p for tile, p in ring_tiles(pos, ring).items() if tile in grass)


def no_patch_risk(pos: Tile, grass: Set[Tile]) -> float:
    """Chance qu'aucune herbe ne bouge quand le radar part de `pos` : la chaîne casse.

    Cinq tirages : un par anneau, puis le patch leurre dans un anneau 1 à 3 pris au hasard.
    """
    masses = [ring_mass(pos, k, grass) for k in RINGS]
    risk = 1.0
    for m in masses:
        risk *= 1 - m
    return risk * (1 - sum(masses[:3]) / 3)


def looks_violent(rate: float) -> float:
    """Chance qu'un patch tiré sur de l'herbe ait l'air violent."""
    return LOOKS_VIOLENT_IF_VIOLENT * rate + LOOKS_VIOLENT_IF_REGULAR * (1 - rate)


def truly_violent_given_look(rate: float) -> float:
    """Chance qu'un patch qui a l'air violent le soit vraiment."""
    return LOOKS_VIOLENT_IF_VIOLENT * rate / looks_violent(rate)


def entry_success(rate: float, species_rate: float) -> float:
    """Chance que la chaîne continue en entrant dans un patch d'allure violente.

    Si le patch est un faux violent, il reste la chance de tomber quand même sur
    l'espèce chaînée, à son taux de rencontre normal.
    """
    truth = truly_violent_given_look(rate)
    return truth + (1 - truth) * species_rate


def shiny_radar_odds(pos: Tile, grass: Set[Tile], captured: bool) -> float:
    """À 40, chance qu'un radar lancé depuis `pos` montre au moins un patch chromatique."""
    miss = 1.0
    for k in RINGS:
        violent = ring_mass(pos, k, grass) * continue_rate(k, captured)
        miss *= 1 - violent / SHINY_DENOMINATOR_AT_40
    return 1 - miss


@dataclass(frozen=True)
class Plan:
    start: Tile
    targets: tuple[Tile, ...]  # cases à viser depuis `start`, anneau 4
    safe: frozenset[Tile]  # toutes les cases où l'on accepte d'entrer
    tolerance: float  # risque maximal accepté sur une case cible
    start_risk: float  # chance que rien ne bouge à chaque radar relancé depuis `start`
    hit_rate: float  # chance qu'un radar depuis `start` donne une cible d'allure violente
    reach_goal: float  # chance d'aller de la 1re rencontre à 40
    resets: float  # relances manuelles attendues si la chaîne tient
    follow: dict[Tile, tuple[int, float, float]]  # cible -> (nb cibles, taux, risque)


def _hits(pos: Tile, safe: Set[Tile]) -> dict[Tile, float]:
    return {t: p for t, p in ring_tiles(pos, 4).items() if t in safe}


def make_plan(
    grass: Set[Tile],
    species_rate: Mapping[Tile, float],
    captured: bool,
    allowed: Set[Tile] | None = None,
    steps: int = CHAIN_GOAL - 1,
) -> Plan | None:
    """Cherche la case de lancement et les cibles qui donnent le plus de chances d'aller à 40.

    `allowed` limite les cases de lancement et les cibles à une zone (même table de rencontres).
    Les anneaux, eux, voient toute l'herbe de la route.

    La règle de jeu : n'entrer que dans un patch d'allure violente de l'anneau 4, posé sur
    une case « sûre ». Sinon, revenir à la case de lancement, marcher 50 pas, relancer.
    À chances égales, on garde le plan qui demande le moins de relances.
    """
    rate = continue_rate(4, captured)
    look = looks_violent(rate)
    zone = grass if allowed is None else allowed
    risk = {t: no_patch_risk(t, grass) for t in zone}
    best: tuple[tuple[float, float], Plan] | None = None
    for tolerance in sorted({round(r, 6) for r in risk.values()})[:8]:
        safe = frozenset(t for t in zone if risk[t] <= tolerance + 1e-9)
        hits = {t: _hits(t, safe) for t in zone}
        hit_rate = {t: look * sum(h.values()) for t, h in hits.items()}
        candidates = [t for t in zone if hit_rate[t] > 0]
        if not candidates:
            continue
        start = max(
            sorted(candidates),
            key=lambda t: (round(hit_rate[t] / (hit_rate[t] + risk[t]), 6), hit_rate[t]),
        )
        success = {t: entry_success(rate, species_rate.get(t, 0.0)) for t in safe}
        draw = hit_rate[start] + risk[start]

        value = dict.fromkeys(zone, 1.0)
        from_start = 1.0
        for _ in range(steps):
            gain = {
                t: look * sum(p * success[u] * value[u] for u, p in hits[t].items()) for t in zone
            }
            from_start = gain[start] / draw
            value = {t: gain[t] + (1 - hit_rate[t] - risk[t]) * from_start for t in zone}

        # Relances attendues, en suivant où l'on atterrit tant que la chaîne tient.
        resets = 1 / draw
        where = {u: p / sum(hits[start].values()) for u, p in hits[start].items()}
        for _ in range(steps - 1):
            nxt: dict[Tile, float] = {}
            for t, w in where.items():
                back = w * (1 - hit_rate[t] - risk[t]) / (1 - risk[t])
                resets += back / draw
                direct = w - back
                total = sum(hits[t].values())
                for u, p in hits[t].items():
                    nxt[u] = nxt.get(u, 0.0) + direct * p / total
                for u, p in hits[start].items():
                    nxt[u] = nxt.get(u, 0.0) + back * p / sum(hits[start].values())
            where = nxt

        follow = {t: (len(hits[t]), hit_rate[t], risk[t]) for t in sorted(hits[start])}
        plan = Plan(
            start=start,
            targets=tuple(sorted(hits[start], key=lambda t: (t[1], t[0]))),
            safe=safe,
            tolerance=tolerance,
            start_risk=risk[start],
            hit_rate=hit_rate[start],
            reach_goal=from_start,
            resets=resets,
            follow=follow,
        )
        key = (round(from_start, 6), -resets)
        if best is None or key > best[0]:
            best = (key, plan)
    return best[1] if best else None
