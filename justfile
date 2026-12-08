# Rage Against the Radar — recettes du projet. `just` sans argument liste tout.
set shell := ["bash", "-cu"]

default:
    @just --list

# Installe l'environnement
setup:
    uv sync

# Calcule les plans de chaîne → web/data/routes.json
build:
    uv run ratr build

# Résumé des plans dans le terminal
report:
    uv run ratr report

# Sert le site en local : http://localhost:8000
serve:
    uv run python -m http.server 8000 --directory web

# Tous les tests (Python, puis logique et textes du site)
test:
    uv run pytest
    node --test web/tests/*.test.mjs

# Lint, format et typage
check:
    uv run ruff check .
    uv run ruff format --check .
    uv run mypy

# Corrige le lint et formate
fmt:
    uv run ruff check --fix .
    uv run ruff format .

# Refait les captures du README (docs/captures/)
captures:
    uv run --with playwright python scripts/captures.py
