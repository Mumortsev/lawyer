"""Hero interactions: test built pages on separate HTTP roots, without a public server."""
import functools
import gzip
import json
import os
import shutil
import tempfile
import threading
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(os.environ.get("REVIEW_DIR", ROOT / "artifacts" / "stage-03"))
SITES = {"jurist93": "/lawyer/", "gas-jurist93": "/lawyer/gas/"}
SIZES = [(1440, 900), (390, 844), (1366, 768), (360, 800), (768, 1024), (1024, 768), (1920, 1080)]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def serve(site, mode):
    base = SITES[site] if mode == "demo" else "/"
    with tempfile.TemporaryDirectory() as root:
        dest = Path(root) / base.strip("/")
        shutil.copytree(ROOT / "apps" / site / "dist" / mode, dest, dirs_exist_ok=True)
        handler = functools.partial(QuietHandler, directory=root)
        with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
            threading.Thread(target=server.serve_forever, daemon=True).start()
            try:
                yield f"http://127.0.0.1:{server.server_port}{base}", Path(root)
            finally:
                server.shutdown()


def layout(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.wait_for_function("""() => [...document.images].every(img => !img.currentSrc ||
        (img.loading === 'lazy' && img.getBoundingClientRect().top > innerHeight) ||
        (img.complete && img.naturalWidth))""")
    assert page.locator("h1").is_visible()
    if "/lawyer/" in page.url: assert page.locator('meta[name=robots]').get_attribute("content").startswith("noindex")
    assert page.locator("form,input:not([type=range]):not([type=radio]):not([type=checkbox]),iframe").count() == 0


def scroll(page, y):
    page.evaluate("y => scrollTo(0, y)", y)
    # Allow scroll listeners and their requestAnimationFrame callbacks to finish.
    page.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")


def exercise(browser, site, url, root, size, mode):
    w, h = size
    gas = site == "gas-jurist93"
    mobile = w <= 768
    still = mode in ("reduced", "nojs")
    name = f"{site}-{w}-{mode}"
    print(name, flush=True)
    page = browser.new_page(viewport={"width": w, "height": h}, is_mobile=mobile,
                            has_touch=mobile, java_script_enabled=mode != "nojs",
                            reduced_motion="reduce" if mode == "reduced" else "no-preference")
    page.set_default_timeout(10000)
    errors, paths = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    def console(message):
        # Headless Chromium reads the drawing buffer for screenshots.
        if (message.type == "warning" and message.text.startswith("[.WebGL-")
                and "GPU stall due to ReadPixels" in message.text):
            return
        if message.type in ("error", "warning"):
            errors.append(message.text)
    page.on("console", console)
    page.on("requestfailed", lambda r: errors.append(r.url + str(r.failure)))

    def response(res):
        if not res.url.startswith(url) or res.status not in (200, 304) or res.request.method != "GET":
            errors.append((res.status, res.url))
        else:
            paths.append(urlsplit(res.url).path.strip("/") or "index.html")

    page.on("response", response)
    if mode != "nojs":
        page.add_init_script("""
          window.framesSeen = [];
          function sample(t) {
            const img = document.querySelector('.frame img');
            if (img) framesSeen.push([Math.round(t), getComputedStyle(img).clipPath]);
            if (t < 2300) requestAnimationFrame(sample);
          }
          requestAnimationFrame(sample);
        """)
    page.goto(url)
    page.evaluate("document.fonts.ready")
    cta = page.locator(".action" if gas else ".primary").first
    assert cta.is_visible() and cta.bounding_box()["y"] < h
    if not still and not gas and w >= 900:
        page.wait_for_function("""() => framesSeen.length > 3 && framesSeen.some(([,v]) => v !== 'none') &&
          getComputedStyle(document.querySelector('.frame img')).clipPath === 'none'""")
        frames = page.evaluate("framesSeen")
        anim = [t for t, shape in frames if shape != "none"]
        assert len({shape for _, shape in frames}) > 3, frames[:3]
    else:
        anim = []
        page.wait_for_timeout(420)
    layout(page)
    if gas:
        opacity = lambda selector: float(page.locator(selector).evaluate("e => getComputedStyle(e).opacity"))
        assert opacity(".summer")==1
        if mode=="nojs":
            assert page.locator(".garden img").count()==1
            assert not any(Path(path).name.startswith(("autumn.", "winter.", "spring.")) for path in paths)
            assert page.locator(".calendar noscript").is_visible()
        else:
            assert opacity(".autumn")==0 and opacity(".spring")==0
        assert page.locator(".chapters").is_visible() == (mode!="nojs")
        assert page.locator("#month").inner_text() == "Июль 2025"
    else:
        assert page.locator(".frame img").evaluate("el => getComputedStyle(el).clipPath") == "none"
    if not gas and w < 900 and not still:
        assert page.locator(".corridor canvas").is_hidden()
        assert page.locator(".threshold").evaluate("e => e.complete && e.naturalHeight>=2000")
        assert page.locator(".frame").is_hidden()
    if still or (not gas and w < 900):
        assert not any("/gsap." in p for p in paths)
    paint = page.evaluate("""() => Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? -1)""")
    raw = compressed = 0
    for path in paths:
        f = root / path
        if f.is_dir():
            f = f / "index.html"
        data = f.read_bytes()
        raw += len(data)
        compressed += len(data) if f.suffix in (".webp", ".avif", ".woff2") else len(gzip.compress(data))
    result = dict(test=name, fcp_ms=paint, body_bytes=raw, gzip_estimate=compressed,
                  requests=len(paths), last_clip_ms=max(anim, default=None))
    if w in (390, 1440):
        page.screenshot(path=OUT / (name + ".png"))
    story = page.locator(".story" if gas else ".passage")
    start, distance = story.evaluate("e=>[e.getBoundingClientRect().top,e.offsetHeight-e.firstElementChild.offsetHeight]")
    if still:
        assert distance == 0
    else:
        assert distance > h, (name, distance)
        for fraction in (.25, .5, .61, 1):
            scroll(page, round(start+distance*fraction))
            if gas:
                assert page.locator(".dates strong").first.inner_text()=="1 июля 2025"
                if fraction == .25:
                    assert opacity(".autumn") > .94 and opacity(".winter")==0
                elif fraction == .5:
                    assert .4 < opacity(".winter") < .6
                elif fraction == .61:
                    assert opacity(".winter") > .97 and opacity(".spring")==0
                else:
                    assert opacity(".spring") > .97
                    assert page.locator("#month").inner_text()=="Апрель 2026"
            else:
                if fraction == .5:
                    assert page.locator(".corridor canvas").evaluate("e=>!e.hidden && e.getContext('webgl2')?.getError()===0 && e.width>=e.clientWidth*.89")
                progress=float(page.locator(".hero").evaluate("e=>getComputedStyle(e).getPropertyValue('--travel')"))
                assert abs(progress-fraction)<.02
            if w==390:
                page.screenshot(path=OUT / f"{name}-{int(fraction*100)}.png")
        scroll(page,0)
        if gas:
            assert opacity(".autumn")==0 and opacity(".spring")==0
        else:
            assert not page.locator(".copy").evaluate("e=>e.inert")
    if mode == "normal":
        page.mouse.wheel(0, page.evaluate("document.documentElement.scrollHeight"))
        page.wait_for_timeout(250)
        assert page.evaluate("scrollY >= document.documentElement.scrollHeight - innerHeight - 2")
        scroll(page, 0)
        if w in (1440, 390, 768):
            page.set_viewport_size({"width": h, "height": w})
            page.wait_for_timeout(500)
            layout(page)
            page.set_viewport_size({"width": w, "height": h})
            page.wait_for_timeout(500)
            layout(page)
        if mobile:
            page.locator("header summary").tap()
            layout(page)
            page.keyboard.press("Escape")
            assert not page.locator("header details").evaluate("el => el.open")
    if not gas:
        page.wait_for_function("() => !document.querySelector('.copy').inert")
    if mobile:
        cta.tap()
    else:
        cta.focus()
        assert cta.evaluate('e=>document.activeElement===e')
        page.keyboard.press("Enter")
    target = "#documents" if gas else "kontakty/"
    page.wait_for_url(url + target)
    assert page.locator(target if gas else ".consult").is_visible()
    if gas:
        for key in ("late", "postponed", "connected"):
            page.locator("#"+key).check()
            assert page.locator(".result."+key).is_visible()
            assert page.locator(".result:visible").count()==1
            page.locator("#outcome summary").click()
            assert page.locator(".message."+key).is_visible()
            assert page.locator(".message:visible").count()==1
            page.locator("#outcome summary").click()
            layout(page)
        page.locator('a[href="#top"]:visible').last.click()
    else:
        page.locator("header .brand").click()
        page.wait_for_url(url)
    assert page.evaluate("scrollY") == 0
    assert not errors, errors
    page.close()
    return result


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    records = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"))
        print("Chromium", browser.version)
        for site in reversed(SITES):
            with serve(site, "demo") as (url, root):
                for i, size in enumerate(SIZES):
                    for mode in (["normal", "reduced", "nojs"] if i < 2 else ["normal"]):
                        records.append(exercise(browser, site, url, root, size, mode))
            with serve(site, "standalone") as (url, root):
                records.append(exercise(browser, site, url, root, SIZES[0], "standalone"))
        browser.close()
    (OUT / "metrics.json").write_text(json.dumps(records, indent=2) + "\n")
