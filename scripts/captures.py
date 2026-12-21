"""Captures du site pour le README et le contrôle visuel : FR/EN, bureau et mobile."""

import subprocess
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "docs" / "captures"

server = subprocess.Popen(
    [sys.executable, "-m", "http.server", "8765", "--directory", str(ROOT / "web")],
    stdout=subprocess.DEVNULL,
    stderr=subprocess.DEVNULL,
)
time.sleep(1)
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for lang in ("fr", "en"):
            for name, width, height in (("bureau", 1440, 1000), ("mobile", 390, 844)):
                page = browser.new_page(viewport={"width": width, "height": height})
                errors: list[str] = []
                page.on(
                    "console", lambda m, e=errors: e.append(m.text) if m.type == "error" else None
                )
                page.goto(f"http://localhost:8765/?lieu=route-15-herbe&pk=624-xy&lang={lang}")
                page.wait_for_selector("#map svg")
                page.wait_for_load_state("networkidle")
                page.locator(".device").screenshot(path=OUT / f"01-plan-{name}-{lang}.png")
                page.screenshot(path=OUT / f"00-page-{name}-{lang}.png", full_page=True)
                if name == "bureau" and lang == "en":
                    labels = (
                        "02-how-to-run-it",
                        "03-why-this-exists",
                        "04-under-the-hood",
                        "05-ribbons",
                    )
                    for i, label in enumerate(labels):
                        block = page.locator("section.block").nth(i)
                        block.screenshot(path=OUT / f"{label}-en.png")
                if name == "bureau":
                    page.locator("#search").click()
                    page.locator(".device").screenshot(path=OUT / f"02-recherche-{lang}.png")
                print(lang, name, "erreurs console :", errors)
                page.close()
        browser.close()
finally:
    server.terminate()
