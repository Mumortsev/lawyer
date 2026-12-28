"""Exercise the published or locally served mobile experience via Chromium touch input."""
import os
import shutil
from playwright.sync_api import sync_playwright

base = os.environ.get("SITE", "http://127.0.0.1:4051/lawyer/")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    for path in ("", "gas/"):
        page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        client = page.context.new_cdp_session(page)
        errors = []
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(16000)
        response = page.goto(base + path + "?v=pipeline13", wait_until="networkidle")
        page.wait_for_timeout(1450)
        print(response.url, response.status, flush=True)
        assert response.ok
        for direction in (-1, 1):
            for i in range(13):
                y = 490 + direction * (i - 6) * 28
                client.send("Input.dispatchTouchEvent", {
                    "type": "touchMove" if i else "touchStart",
                    "touchPoints": [{"x": 236, "y": y}],
                })
                page.wait_for_timeout(23)
            page.wait_for_timeout(110)
            client.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            page.wait_for_timeout(350)
            scroll = page.evaluate("scrollY")
            print("scrollY", scroll, flush=True)
            assert scroll > 180 if direction < 0 else scroll < 65
        if path:
            page.locator(".chapters button").last.tap()
            page.wait_for_function("document.querySelector('#month').textContent === 'Апрель 2026'")
            page.wait_for_timeout(400)
            page.locator(".chapters button").first.tap()
            page.wait_for_function("scrollY === 0")
        else:
            assert page.locator(".passage.running").count() == 1
            page.locator(".edge a").tap()
            page.wait_for_function("Math.abs(document.querySelector('#areas').getBoundingClientRect().top) < 2")
        assert not errors, errors
        page.close()
    browser.close()
