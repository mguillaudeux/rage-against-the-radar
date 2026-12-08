import pytest

from ratr.radar import (
    entry_success,
    make_plan,
    no_patch_risk,
    ring_distribution,
    ring_mass,
    truly_violent_given_look,
)

FIELD = frozenset((x, y) for x in range(15) for y in range(15))


@pytest.mark.parametrize("ring", [1, 2, 3, 4])
def test_un_anneau_a_8k_cases_et_des_coins_deux_fois_plus_probables(ring: int) -> None:
    dist = ring_distribution(ring)
    assert len(dist) == 8 * ring
    assert sum(dist.values()) == pytest.approx(1)
    assert dist[(ring, ring)] == pytest.approx(2 * dist[(0, ring)])
    assert dist[(0, ring)] == pytest.approx(1 / (4 * (2 * ring + 1)))


def test_au_milieu_d_un_champ_le_radar_trouve_toujours() -> None:
    assert ring_mass((7, 7), 4, FIELD) == pytest.approx(1)
    assert no_patch_risk((7, 7), FIELD) == 0


def test_une_case_isolee_casse_a_coup_sur() -> None:
    assert no_patch_risk((0, 0), frozenset({(0, 0)})) == 1


def test_une_seule_voisine_en_herbe() -> None:
    # anneau 1 : 1 chance sur 12 ; le leurre choisit l'anneau 1 une fois sur 3
    risk = no_patch_risk((0, 0), frozenset({(0, 0), (1, 0)}))
    assert risk == pytest.approx((11 / 12) * (1 - (1 / 12) / 3))


def test_un_coin_d_herbe_pese_double() -> None:
    assert ring_mass((0, 0), 1, frozenset({(1, 1)})) == pytest.approx(2 / 12)


def test_confiance_dans_une_herbe_violente_de_l_anneau_4() -> None:
    assert truly_violent_given_look(0.93) == pytest.approx(0.744 / 0.751)
    assert truly_violent_given_look(0.83) == pytest.approx(0.664 / 0.681)
    # un faux violent sauve quand même la chaîne au taux de rencontre de l'espèce
    assert entry_success(0.93, 1.0) == pytest.approx(1)
    assert entry_success(0.93, 0.0) == pytest.approx(0.744 / 0.751)


def test_dans_un_grand_champ_seules_les_herbes_menteuses_cassent() -> None:
    plan = make_plan(FIELD, dict.fromkeys(FIELD, 0.1), captured=True)
    assert plan is not None
    assert plan.start_risk == 0 and plan.tolerance == 0
    assert len(plan.targets) == 32
    assert plan.hit_rate == pytest.approx(0.751)
    assert plan.reach_goal == pytest.approx(entry_success(0.93, 0.1) ** 39)
    # la capture bat le K.O.
    ko = make_plan(FIELD, dict.fromkeys(FIELD, 0.1), captured=False)
    assert ko is not None and ko.reach_goal < plan.reach_goal


def test_un_patch_trop_etroit_garde_un_risque_et_l_annonce() -> None:
    strip = frozenset((x, 0) for x in range(9))
    plan = make_plan(strip, dict.fromkeys(strip, 0.2), captured=True)
    assert plan is not None
    assert plan.tolerance > 0
    assert plan.reach_goal < entry_success(0.93, 0.2) ** 39


def test_sans_cible_a_4_cases_pas_de_plan() -> None:
    small = frozenset((x, y) for x in range(3) for y in range(3))
    assert make_plan(small, dict.fromkeys(small, 0.2), captured=True) is None
