#!/usr/bin/env python3
"""Capture AquaBaseline Field screenshots (390x844 mobile + Hindi + Desktop Frame)
and a silent 390x844 demo recording using Playwright, while checking for console errors.
"""

import os
import time
from playwright.sync_api import sync_playwright

FIELD_URL = "http://127.0.0.1:5174/field/"
OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "deliverables", "field", "screenshots"))
VIDEO_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "deliverables", "field"))


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    temp_rec = os.path.join(VIDEO_DIR, "temp_rec")
    os.makedirs(temp_rec, exist_ok=True)
    console_errors = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)

        # 1. Desktop Frame Screenshots (1440x900)
        ctx_desk = browser.new_context(viewport={"width": 1440, "height": 900})
        page = ctx_desk.new_page()
        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

        page.goto(FIELD_URL, wait_until="networkidle")
        time.sleep(0.8)
        page.screenshot(path=os.path.join(OUT_DIR, "01_desktop_frame_persona.png"))

        # Click Ramesh
        page.locator("button:has-text('Ramesh Kumar')").click()
        time.sleep(1.0)
        page.screenshot(path=os.path.join(OUT_DIR, "02_desktop_frame_tasks.png"))
        ctx_desk.close()

        # 2. Mobile 390x844 Full Flow + Video Recording
        ctx_mob = browser.new_context(
            viewport={"width": 390, "height": 844},
            record_video_dir=temp_rec,
            record_video_size={"width": 390, "height": 844},
        )
        mp = ctx_mob.new_page()
        mp.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

        mp.goto(FIELD_URL, wait_until="networkidle")
        time.sleep(1.0)
        mp.screenshot(path=os.path.join(OUT_DIR, "03_mobile_persona.png"))

        # Select Ramesh
        mp.locator("button:has-text('Ramesh Kumar')").click()
        time.sleep(1.2)
        mp.screenshot(path=os.path.join(OUT_DIR, "04_mobile_tasks_en.png"))

        # Toggle Hindi on Tasks
        mp.locator("button[aria-label='Toggle language']").click()
        time.sleep(0.8)
        mp.screenshot(path=os.path.join(OUT_DIR, "05_mobile_tasks_hi.png"))
        mp.locator("button[aria-label='Toggle language']").click()
        time.sleep(0.6)

        # Open first job
        job_btn = mp.locator("button.field-card").first
        if job_btn.count() > 0:
            job_btn.click()
            time.sleep(1.2)
            mp.screenshot(path=os.path.join(OUT_DIR, "06_mobile_job_detail_en.png"))

            # Toggle Hindi on Job Detail
            mp.locator("button[aria-label='Toggle language']").click()
            time.sleep(0.8)
            mp.screenshot(path=os.path.join(OUT_DIR, "07_mobile_job_detail_hi.png"))
            mp.locator("button[aria-label='Toggle language']").click()
            time.sleep(0.6)

            # Accept -> On my way -> Arrived/Scan -> Simulate scan -> Checklist -> Outcome -> Verified
            mp.locator("button:has-text('Accept')").click()
            time.sleep(1.0)
            mp.locator("button:has-text(\"I'm on my way\")").click()
            time.sleep(1.0)
            mp.locator("button:has-text('Scan meter QR')").click()
            time.sleep(0.8)
            mp.screenshot(path=os.path.join(OUT_DIR, "08_mobile_scan_qr.png"))

            mp.locator("button:has-text('Simulate scan')").click()
            time.sleep(1.5)
            mp.screenshot(path=os.path.join(OUT_DIR, "09_mobile_checklist.png"))

            mp.locator("button:has-text('Continue')").click()
            time.sleep(0.8)
            mp.screenshot(path=os.path.join(OUT_DIR, "10_mobile_outcome.png"))

            mp.locator("button:has-text('Submit')").click()
            time.sleep(3.0)
            mp.screenshot(path=os.path.join(OUT_DIR, "11_mobile_verified.png"))

        # Alerts Centre & Profile
        mp.goto(f"{FIELD_URL}alerts", wait_until="networkidle")
        time.sleep(1.0)
        mp.screenshot(path=os.path.join(OUT_DIR, "12_mobile_alerts.png"))

        mp.goto(f"{FIELD_URL}profile", wait_until="networkidle")
        time.sleep(1.0)
        mp.screenshot(path=os.path.join(OUT_DIR, "13_mobile_profile.png"))

        # Supervisor Overview
        mp.goto(FIELD_URL, wait_until="networkidle")
        time.sleep(0.8)
        mp.locator("button:has-text('Sunita Sharma')").click()
        time.sleep(1.2)
        mp.screenshot(path=os.path.join(OUT_DIR, "14_mobile_supervisor_overview.png"))

        mp.close()
        ctx_mob.close()
        browser.close()

    # Move recorded video
    recs = [os.path.join(temp_rec, f) for f in os.listdir(temp_rec) if f.endswith(".webm")]
    if recs:
        latest = max(recs, key=os.path.getctime)
        dest = os.path.join(VIDEO_DIR, "demo_capture.webm")
        if os.path.exists(dest):
            os.remove(dest)
        os.rename(latest, dest)
        print(f"Saved demo video: {dest}")
    try:
        os.rmdir(temp_rec)
    except Exception:
        pass

    print(f"Console errors count: {len(console_errors)}")
    for err in console_errors:
        print("CONSOLE ERROR:", err)


if __name__ == "__main__":
    main()
