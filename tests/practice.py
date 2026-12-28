"""Check the real 3D fold, including intermediate scroll positions and diagonal touch input."""
import os
import shutil
from playwright.sync_api import sync_playwright

base = os.environ.get("SITE", "http://127.0.0.1:4051/lawyer/")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width":393, "height":735}, is_mobile=True,
                            has_touch=True, device_scale_factor=1.5)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    response = page.goto(base + "?v=route15b", wait_until="networkidle")
    assert response.ok
    page.wait_for_timeout(1450)
    canvas = page.locator(".corridor canvas")
    assert canvas.is_hidden()
    page.evaluate("scrollTo(0,160)")
    canvas.wait_for(state="visible")
    assert canvas.evaluate("e => !e.hidden && e.width >= 589 && e.height >= 1102")
    print(response.status, canvas.evaluate("e => [e.width,e.height]"), flush=True)
    for w,h in [(393,735),(360,700),(320,620),(412,790),(390,844),(430,932),(768,1024)]:
        page.set_viewport_size(dict(width=w, height=h))
        page.wait_for_timeout(250)
        result = page.evaluate("""async () => {
          const cards = [...document.querySelectorAll('#praktika .record')];
          const list = [];
          const paint = () => new Promise(resolve => requestAnimationFrame(() =>
            requestAnimationFrame(() => requestAnimationFrame(resolve))));
          for (const card of cards) {
            const pos = scrollY + card.getBoundingClientRect().top;
            const states = [];
            for (const fraction of [.74,.6,.54,.48,.42,.36,.25,.35,.48,.65]) {
              scrollTo(0,pos-innerHeight*fraction);
              await paint();
              const r=card.querySelector('.cover').getBoundingClientRect();
              const width = document.documentElement.scrollWidth;
              if (width > innerWidth || scrollX || r.left < -1 || r.right > innerWidth+1)
                throw Error(JSON.stringify({width, innerWidth, scrollX, left:r.left, right:r.right}));
              if (fraction === .25 && r.height > 1) throw Error("Fold still covers " + r.height + "px");
              states.push(Number(card.style.getPropertyValue('--fold')));
            }
            list.push(states);
          }
          return list;
        }""")
        assert len(result)==3
        for states in result:
            assert states[:2]==[0,0] and states[6]>.99 and states[-1]==0, (w,states)
            assert any(0<t<1 for t in states), (w,states)
        print(w, h, "all three folds OK", flush=True)
        if w==393:
            cdp = page.context.new_cdp_session(page)
            for i in range(13):
                cdp.send("Input.dispatchTouchEvent", {
                    "type":"touchMove" if i else "touchStart",
                    "touchPoints":[{"x":310-19*i,"y":500-11*i}]})
                page.wait_for_timeout(20)
            cdp.send("Input.dispatchTouchEvent", {"type":"touchEnd", "touchPoints":[]})
            assert page.evaluate("scrollX===0 && document.documentElement.scrollWidth===innerWidth")
    assert not errors, errors
    page.close()
    fallback = browser.new_page(viewport={"width":393,"height":735},is_mobile=True)
    fallback.add_init_script("""HTMLCanvasElement.prototype.getContext = () => null""")
    fallback.goto(base, wait_until="networkidle")
    assert fallback.locator(".threshold").evaluate("img=>img.complete && img.naturalHeight>=2000")
    assert fallback.locator(".corridor canvas").is_hidden()
    assert fallback.locator(".primary").is_visible()
    print("HD poster OK")
    browser.close()
