import {chromium} from '@playwright/test';
import {mkdir,readFile,writeFile} from 'node:fs/promises';

// Static covers rendered from the same verified local PDBs as the interactive viewer.
await mkdir('public/art/proteins',{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:960,height:600}}),sources=[];
try{
 await page.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle'});
 await page.addScriptTag({url:'/vendor/3Dmol-min.js'});
 for(const id of ['P12931','P02144','P04637']){
  const pdb=await readFile(`public/data/${id}.pdb`,'utf8');
  const metadata=JSON.parse(await readFile(`public/data/${id}.json`,'utf8'));
  const png=await page.evaluate(pdb=>{
   const host=document.createElement('div');host.style.cssText='position:fixed;left:0;top:0;width:800px;height:450px;z-index:9999';document.body.appendChild(host);
   const v=window.$3Dmol.createViewer(host,{backgroundColor:'#102035',antialias:true});
   v.addModel(pdb,'pdb');v.setStyle({},{cartoon:{colorfunc:a=>a.b>90?'#4285f4':a.b>=70?'#6ad7ec':a.b>=50?'#f3d35a':'#ed9260'}});
   v.zoomTo();v.zoom(.83);v.rotate(22,'y');v.rotate(-15,'x');v.render();
   const result=v.pngURI();v.clear();host.remove();return result;
  },pdb);
  await writeFile(`public/art/proteins/${id}.png`,Buffer.from(png.split(',')[1],'base64'));
  sources.push({id,source:metadata.source,render:'3Dmol.js, local AlphaFold model, cartoon, pLDDT palette'});
 }
 await writeFile('public/art/proteins/sources.json',JSON.stringify(sources,null,2));
 console.log('Rendered 3 verified local protein covers.');
}finally{await browser.close()}
