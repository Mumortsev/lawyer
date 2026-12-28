"""Last bay in WebGL2 and the still used if the context is unavailable."""
from os import getenv
from shutil import which
from playwright.sync_api import sync_playwright

base = getenv('SITE', 'http://127.0.0.1:4051/lawyer/') + '?v=route15b'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for mode in ('webgl', 'no-webgl', 'reduced', 'save-data'):
        page = browser.new_page(viewport=dict(width=390, height=844), is_mobile=True,
                                reduced_motion='reduce' if mode=='reduced' else 'no-preference')
        if mode=='no-webgl':
            page.add_init_script("""const context=HTMLCanvasElement.prototype.getContext;
                HTMLCanvasElement.prototype.getContext=function(name,...args){
                  return name==='webgl2'?null:context.call(this,name,...args);
                }""")
        if mode=='save-data':
            page.add_init_script("Object.defineProperty(navigator,'connection',{value:{saveData:true}})")
        errors,images=[],[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
        page.on('request',lambda r: images.append(r.url.split('/')[-1]) if r.resource_type=='image' else None)
        assert page.goto(base,wait_until='networkidle').ok
        assert 'themis.webp' not in images and 'arrival.webp' not in images
        dist=page.locator('.passage').evaluate('e=>e.offsetHeight-e.firstElementChild.offsetHeight')
        if mode in ('reduced','save-data'):
            assert dist==0
            page.evaluate("scrollTo(0,innerHeight)")
            page.wait_for_timeout(300)
            assert 'themis.webp' not in images and 'arrival.webp' not in images
        else:
            assert dist>844
            page.evaluate('y=>scrollTo(0,y+1)',dist)
            page.wait_for_function("getComputedStyle(document.querySelector('.arrival')).opacity==='1'")
            page.wait_for_load_state('networkidle')
            if mode=='webgl':
                assert 'themis.webp' in images and 'arrival.webp' not in images
                assert page.locator('.corridor canvas').evaluate("e=>!e.hidden && e.getContext('webgl2').getError()===0")
            else:
                assert 'themis.webp' not in images
                page.wait_for_function("""()=>{const img=document.querySelector('.final-frame');
                    return img?.naturalWidth>0 && getComputedStyle(img).opacity==='1'}""")
            assert page.evaluate("document.documentElement.scrollWidth===innerWidth")
            page.evaluate('scrollTo(0,0)')
            page.wait_for_function("""getComputedStyle(document.querySelector('.arrival')).opacity==='0' &&
                !document.querySelector('.copy').inert""")
        assert not errors,errors
        print(mode,'OK', flush=True)
        page.close()
    browser.close()
