"""Season changes, joint travel, responsive layout and local callback drafts."""
from os import getenv
from shutil import which
from playwright.sync_api import sync_playwright

base = getenv('SITE', 'http://127.0.0.1:4051/lawyer/') + 'gas/?v=route15b'
sizes = [(390,844), (320,620), (360,800), (412,790), (768,1024),
         (1024,768), (1366,768), (1440,900), (1920,1080)]
# Allow scroll, ResizeObserver and requestAnimationFrame to settle before measuring.
inspect = """async () => {
    const frame = () => new Promise(resolve => requestAnimationFrame(() =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const find = s => document.querySelector(s);
    const rect = s => find(s).getBoundingClientRect();
    const pipe = find('.pipeline');
    const value = key => parseFloat(pipe.style.getPropertyValue('--'+key));
    const top = rect('.story').top + scrollY;
    const run = rect('.story').height - rect('.stage').height;
    if (run <= 0) throw Error('missing travel');
    const scroll = async y => {
        scrollTo(0,y);
        await frame();
        if (scrollX !== 0 || document.documentElement.scrollWidth !== innerWidth)
            throw Error('overflow at '+scrollY+' on '+innerWidth);
    };
    for (const [t, days] of [[0,0],[1/3,92],[2/3,184],[1,274],[2/3,184],[0,0]]) {
        await scroll(top+t*run);
        const count = parseInt(find('#elapsed').innerText);
        if(count!==days) throw Error('calendar '+t+' '+count);
    }
    await scroll(top+run*.083);
    if(getComputedStyle(find('.leaf')).transform==='none' ||
       parseFloat(find('.leaf').style.getPropertyValue('--curve'))<.2) throw Error('tear');
    const travel=Math.min(180,innerHeight*.21);
    const bend=find('.spring-bend');
    const arc=bend.querySelector('.arc');
    const samples=new Map();
    for(const t of [-.1,.2,.45,.72,.95,1,.95,.72,.45,.2,-.1]){
        await scroll(top+run+t*travel);
        if(t<1 && find('.section').dataset.finished!=='no') throw Error('early tube');
        if((getComputedStyle(bend).visibility==='visible')!==(t>0)) throw Error('early bend');
        if(t<0) continue;
        const source=rect('.chapters button:last-child');
        const line=rect('.spring-bend');
        const neck=rect('.spring-bend .neck');
        const sections=rect('.sections');
        if(Math.abs(line.x-source.x)>1 || Math.abs(line.y-source.y-1)>1 ||
           rect('.spring-bend .metal').top<rect('.garden').bottom-1) throw Error('spring alignment '+JSON.stringify({source,line,metal:rect('.spring-bend .metal'),garden:rect('.garden')}));
        const length=arc.getTotalLength();
        const height=rect('.spring-bend .metal').height;
        if((length>0)!==(t>.5) || (neck.height>0)!==(t>.91) ||
           (height>sections.width*.8)!==(t>.3)) throw Error('bend sequence');
        if(t===1 && (Math.abs(neck.x-sections.x)>1 || neck.bottom<sections.top-.1 ||
            neck.bottom-sections.top>2)) throw Error('pipe connection');
        const frame=[height,length,neck.height];
        if(samples.has(t) && samples.get(t).some((n,i)=>n!==frame[i])) throw Error('bend reverse');
        samples.set(t,frame);
    }
    await scroll(top+run+innerHeight*.45);
    const count=()=>pipe.querySelectorAll('[data-finished=yes]').length;
    const first=count();
    await scroll(top+run+innerHeight*2.1);
    if(count()<=first)throw Error('sections');
    if(find('#help figure,.compare') || !find('#help h3')) throw Error('help');
    const legs=[...pipe.querySelectorAll('.sections')];
    const center=e=>e.getBoundingClientRect().x+e.getBoundingClientRect().width/2;
    if(center(legs[0])<innerWidth*.7 || center(legs[1])>innerWidth*.3 ||
       Math.abs(center(legs[2])-center(legs[0]))>1) throw Error('side');
    for(const [i,name] of ['help','results'].entries()){
        const cross=find('[data-route='+name+']');
        const boundary=scrollY+rect('#'+name).top;
        const band=Math.min(innerHeight*.16,200);
        const horizontal=cross.querySelectorAll('path')[1];
        for(const [t,progress] of [[-1.1,1],[0,.5],[1.1,0],[0,.5],[-1.1,1]]){
            await scroll(boundary-innerHeight*.65+band*t);
            const c=cross.getBoundingClientRect();
            const x1=center(legs[i]),x2=center(legs[i+1]);
            if(Math.abs(c.left-Math.min(x1,x2))>1 || Math.abs(c.right-Math.max(x1,x2))>1 ||
               Math.abs(c.y+c.height/2-rect('#'+name).top)>1 ||
               Math.abs(+horizontal.getAttribute('stroke-dashoffset')-progress)>.04)
                throw Error('crossing '+name+' '+innerWidth+' '+t);
        }
    }
    const end=scrollY+rect('.callback').top;
    const finish=Math.min(end-innerHeight*.34,document.documentElement.scrollHeight-innerHeight-8);
    const begin=Math.min(end-innerHeight*.79,finish-innerHeight*.38);
    const checkpoints=[];
    for(const t of [0,.28,.61,.72,1,.61,.28,0]){
        await scroll(begin+(finish-begin)*t);
        const contact=rect('.callback');
        const socket=rect('.socket');
        const valve=rect('.valve');
        const axis=contact.left+contact.width/2;
        const turn=rect('[data-route=contact]');
        if(valve.right>innerWidth+.5 || valve.bottom>turn.top ||
           Math.abs(socket.x+socket.width/2-axis)>1 || Math.abs(turn.x-axis)>1 ||
           socket.top>=contact.top || socket.bottom<=contact.top || turn.bottom>socket.top ||
           Math.abs(turn.right-center(legs[2]))>1 || Math.abs(center(find('.plug'))-axis)>1 ||
           (t===1 && rect('.plug').bottom<socket.top)) throw Error(JSON.stringify({valve,socket,contact,turn}));
        for(const path of document.querySelectorAll('.trace path')){
            const origin=path.getPointAtLength(0);
            if(Math.abs(origin.x-contact.width/2)>1 || origin.y!==0) throw Error('light');
        }
        checkpoints.push([value('turn'), value('join'), +find('.callback').style.getPropertyValue('--light')]);
    }
    return checkpoints;
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    errors = []
    page = browser.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('response', lambda res: errors.append(res.url)
            if res.status >= 400 or res.request.method != 'GET' else None)
    page.context.grant_permissions(['clipboard-read','clipboard-write'])
    assert page.goto(base,wait_until='networkidle').ok
    for w,h in sizes:
        page.set_viewport_size(dict(width=w,height=h))
        page.wait_for_timeout(240)
        states=page.evaluate(inspect)
        assert states[0]==states[-1]==[0,0,0] and states[4]==[255,1,1], states
        assert 0<states[1][0]<255 and 0<states[2][1]<1 and 0<states[3][2]<1, states
        assert states[1]==states[-2] and states[2]==states[-3], states
        print(w,h,'calendar, bend, both crossings, top socket, reverse OK',flush=True)
    page.set_viewport_size(dict(width=390,height=844))
    page.locator('#postponed').check()
    page.locator('#outcome summary').tap()
    page.locator('#steps summary').last.tap()
    page.locator('#faq summary').first.tap()
    page.wait_for_timeout(450)
    page.evaluate(inspect)
    print('Expanded message, steps, FAQ OK',flush=True)
    page.locator('.brief a[href="#contacts"]').tap()
    assert page.locator('#topic').input_value()=='postponed'
    page.locator('#topic').select_option('connected')
    assert page.locator('#connected').is_checked()
    page.locator('#method').select_option(index=1)
    page.locator('#when').select_option(index=2)
    page.locator('.request summary').tap()
    page.locator('.copy-request').tap()
    page.wait_for_function("document.querySelector('.callback [role=status]').innerText.includes('скопирована')")
    message=page.evaluate('navigator.clipboard.readText()')
    assert message==page.locator('.prepared').inner_text()
    assert all(term in message for term in ('позже','мессенджере','с 12 до 18'))
    assert not errors,errors
    page.close()
    for mode in ('reduced','saveData','nojs'):
        page=browser.new_page(viewport=dict(width=390,height=844),is_mobile=True,
            reduced_motion='reduce' if mode=='reduced' else 'no-preference',java_script_enabled=mode!='nojs')
        if mode=='saveData':
            page.add_init_script("Object.defineProperty(navigator,'connection',{value:{saveData:true}})")
        page.goto(base, wait_until='networkidle')
        assert page.locator('.story').evaluate('e=>e.offsetHeight===e.firstElementChild.offsetHeight')
        assert page.evaluate("document.documentElement.scrollWidth===innerWidth")
        if mode=='nojs':
            assert not page.locator('.callback').is_visible()
            assert page.locator('#contacts a[href="#documents"]').is_visible()
        else:
            assert page.locator('.callback').evaluate("e=>e.style.getPropertyValue('--light')==='1'")
            if mode=='saveData':
                assert page.locator('.garden img').count()==1
            page.locator('.chapters button').last.click()
            assert page.locator('#elapsed').inner_text()=='274 дня'
        print(mode,'OK',flush=True)
        page.close()
    browser.close()
