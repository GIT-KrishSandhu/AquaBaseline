"""Capture after-unslop screenshots and verify zero console errors + mobile layout."""
from __future__ import annotations

import os
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE_URL = os.environ.get("AQUABASELINE_PREVIEW_URL", "http://127.0.0.1:4173")
OUT_DIR = Path(__file__).resolve().parent.parent / "docs" / "unslop" / "after"

ROUTES = [
    ("today", "/"),
    ("buildings", "/buildings"),
    ("problems", "/problems"),
    ("savings", "/savings"),
    ("learn", "/learn"),
    ("practice", "/practice"),
    ("check_data", "/check-data"),
]

VIEWPORTS = [
    ("1440", 1440, 900),
    ("768", 768, 1024),
    ("390", 390, 844),
]


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    console_errors: list[str] = []
    overflow_issues: list[str] = []

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.on(
            "console",
            lambda msg: console_errors.append(f"{page.url}: {msg.text}")
            if msg.type == "error"
            else None,
        )
        page.on("pageerror", lambda err: console_errors.append(f"{page.url}: {err}"))

        for slug, route in ROUTES:
            for label, w, h in VIEWPORTS:
                page.set_viewport_size({"width": w, "height": h})
                page.goto(f"{BASE_URL}{route}", wait_until="networkidle", timeout=20000)
                page.wait_for_timeout(600)
                out_path = OUT_DIR / f"{slug}_{label}.png"
                page.screenshot(path=str(out_path), full_page=True)

            # Also check 360px overflow
            page.set_viewport_size({"width": 360, "height": 800})
            page.goto(f"{BASE_URL}{route}", wait_until="networkidle", timeout=20000)
            page.wait_for_timeout(300)
            scroll_w = page.evaluate("document.documentElement.scrollWidth")
            inner_w = page.evaluate("window.innerWidth")
            if scroll_w > inner_w:
                overflow_issues.append(f"{route} at 360px: scrollWidth={scroll_w} > innerWidth={inner_w}")

        browser.close()

    print(f"Saved {len(ROUTES) * len(VIEWPORTS)} screenshots to {OUT_DIR}")
    if console_errors:
        print("CONSOLE ERRORS:")
        for e in console_errors:
            print(" -", e)
        raise SystemExit(1)
    if overflow_issues:
        print("OVERFLOW ISSUES:")
        for o in overflow_issues:
            print(" -", o)
        raise SystemExit(1)
    print("Zero console errors and zero 360px overflow issues.")


if __name__ == "__main__":
    main()
