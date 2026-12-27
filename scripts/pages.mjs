import {cpSync,existsSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

const demo=process.argv[2]==='demo';
const out='artifacts/pages';
for(const site of ['jurist93','gas-jurist93']){
  const dir=join('apps',site,'dist',demo?'demo':'standalone');
  const pages=readdirSync(dir,{recursive:true}).filter(p=>p.endsWith('.html'));
  const urls=[];
  for(const path of pages){
    const text=readFileSync(join(dir,path),'utf8');
    const address=text.match(/rel="canonical" href="([^"]+)"/)?.[1];
    if(!address || !text.includes('Демонстрационная версия') || /<form|type="file"|mailto:|tel:|mc\.yandex/i.test(text)) throw Error(path);
    if(demo && !text.includes('noindex')) throw Error(path);
    if(!demo && !text.includes('noindex')) urls.push(address);
  }
  if(!demo){
    writeFileSync(join(dir,'sitemap.xml'),'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+u+'</loc></url>').join('')+'</urlset>');
    writeFileSync(join(dir,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: '+new URL('/sitemap.xml',urls[0])+'\n');
  } else {
    if(site==='jurist93'){
      if(existsSync(join(dir,'gas'))) throw Error('Conflict: gas/');
      rmSync(out,{recursive:true,force:true});
      mkdirSync(out,{recursive:true});
      cpSync(dir,out,{recursive:true});
    }else cpSync(dir,join(out,'gas'),{recursive:true});
  }
  console.log(site,pages.length,'HTML');
}
