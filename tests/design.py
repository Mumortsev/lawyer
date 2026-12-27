"""Run against a combined Pages build mounted at /lawyer/."""
from pathlib import Path
from urllib.parse import urljoin, urlsplit
import os
from playwright.sync_api import sync_playwright

base = os.getenv("SITE", "http://127.0.0.1:4051/lawyer/")
out = Path("artifacts/review")
out.mkdir(exist_ok=True, parents=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    for size in (1440, 390):
        page = browser.new_page(viewport={"width":size, "height":900 if size==1440 else 844},has_touch=size==390)
        errors = []
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('response',lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.set_default_timeout(9000)
        for path in ('','gas/','praktika/','gas/privacy/'):
            res = page.goto(urljoin(base,path),wait_until='networkidle')
            assert res.ok and page.locator('meta[name=robots]').get_attribute("content").startswith("noindex")
            page.wait_for_timeout(1300)
            def capture(name):
                page.wait_for_timeout(440)
                page.screenshot(path=out/f'{size}-{name}.png')
            print(size,path,flush=True)
            capture(path.replace('/','-')+'top')
            if not path:
                if size==1440:
                    page.mouse.move(1045,395)
                    capture("light")
                    assert float(page.locator('.light').evaluate('e=>getComputedStyle(e).opacity')) > .7
                page.locator('#praktika').scroll_into_view_if_needed()
                capture("cases")
                page.locator('#praktika .record').first.click()
                page.wait_for_url('**/praktika/*/')
                capture("article")
            if path=='gas/':
                slider=page.locator('.compare')
                page.locator(".scene").scroll_into_view_if_needed()
                slider.wait_for(state="visible")
                box=slider.bounding_box()
                y=box['y']+box['height']/2
                page.mouse.move(box['x']+box['width']*.33,y)
                page.mouse.down()
                page.mouse.move(box['x']+box['width']*.81,y,steps=15)
                page.mouse.up()
                assert 78<=int(slider.input_value())<=85,slider.input_value()
                capture("drawing")
                slider.press('Home')
                assert slider.input_value()=='0'
                slider.press('End')
                assert slider.input_value()=='100'
                page.locator('#situations label').last.click()
                assert page.locator('input[value=connected]').is_checked()
                page.locator('#outcome summary').click()
                assert page.locator('.result.connected').is_visible()
                page.locator('#steps summary').last.click()
                page.locator('#steps').evaluate('e=>e.scrollIntoView()')
                page.wait_for_timeout(700)
                assert float(page.locator('.flow').evaluate('e=>parseFloat(getComputedStyle(e).strokeDashoffset)')) == 0
                capture('journey')
                page.locator('#faq summary').first.click()
                assert page.locator('#faq details').first.evaluate('e=>e.open')
            page.evaluate('scrollTo(0,document.documentElement.scrollHeight)')
            capture(path.replace('/','-')+'end')
        assert not errors,errors
        page.close()
    if '127.0.0.1' in base:
        root=Path('artifacts/pages')
        p=browser.new_page(reduced_motion='reduce')
        for f in root.rglob('*.html'):
            p.goto(urljoin(base,str(f.relative_to(root)).removesuffix('index.html')))
            assert p.locator('h1').count()==1
            for link in p.locator('[src], a[href]').evaluate_all('els=>els.map(e=>e.src || e.href).filter(Boolean)'):
                if not link.startswith(base):continue
                url=urlsplit(link[len(base):])
                target=root/url.path
                if target.is_dir():target=target/'index.html'
                assert target.is_file(),link
                if url.fragment:
                    assert f'id="{url.fragment}"' in target.read_text(),link
            for w in (320,360,390,768,1024,1440,1920):
                p.set_viewport_size(dict(width=w,height=850))
                assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),(w,f)
        print('All paths OK')
    browser.close()
