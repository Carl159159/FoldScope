import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';

const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const base='http://127.0.0.1:5180',checks=[];
const press=async l=>{await l.focus();await page.keyboard.press('Enter')};
// Observe the actual viewer without modifying application code or model data.
await page.route('**/vendor/3Dmol-min.js',async route=>{
 const original=await readFile('public/vendor/3Dmol-min.js','utf8');
 await route.fulfill({contentType:'application/javascript',body:original+`;const engineQA=window.$3Dmol;window.$3Dmol={...engineQA,createViewer(...args){const v=engineQA.createViewer(...args);window.__viewerQA=v;return v}};`});
});
try{
 await page.goto(base+'/proteins',{waitUntil:'networkidle'});
 const position=await page.locator('.item-save').first().evaluate(el=>{
  const before=el.getBoundingClientRect(),x=before.left+7,y=before.top+11;
  // DOM event dispatch tests the ripple math; the desktop mouse is never used.
  el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,clientX:x,clientY:y}));
  const wave=el.querySelector('.tap-wave'),after=el.getBoundingClientRect();
  return {before:[before.x,before.y],after:[after.x,after.y],position:getComputedStyle(el).position,
   origin:[parseFloat(wave.style.left)+parseFloat(wave.style.width)/2,parseFloat(wave.style.top)+parseFloat(wave.style.height)/2],duration:getComputedStyle(wave).animationDuration};
 });
 assert.deepEqual(position.before,position.after);assert.equal(position.position,'absolute');
 assert.ok(Math.abs(position.origin[0]-7)<.1&&Math.abs(position.origin[1]-11)<.1);assert.equal(position.duration,'0.52s');
 await page.waitForTimeout(600);assert.equal(await page.locator('.tap-wave').count(),0);
 checks.push('ripple originates at event coordinates, lasts 520ms, cleans up, and preserves absolute button position');

 await page.goto(base+'/learn',{waitUntil:'networkidle'});
 const modified=await page.locator('.article-card').first().evaluate(el=>{
  return ['ctrlKey','metaKey'].map(key=>{
   let prevented;
   const observe=e=>{prevented=e.defaultPrevented;e.preventDefault()};
   el.addEventListener('click',observe,{capture:true,once:true});
   el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,button:0,[key]:true}));
   return {prevented,href:el.getAttribute('href')};
  });
 });
 assert.ok(modified.every(e=>e.prevented===false&&e.href==='/learn/dna'));
 checks.push('Ctrl/Cmd-modified clicks pass through motion handler; whole rows retain native anchor hrefs');

 await page.goto(base+'/explore?id=P02144',{waitUntil:'networkidle'});
 await page.locator('.canvas-caption').filter({hasText:'INTERACTIVE 3D'}).waitFor();
 await press(page.locator('.residue').nth(9));
 assert.equal(await page.locator('.selected-residue').count(),1);
 await page.locator('.residue').nth(19).focus();await page.keyboard.press('Shift+Enter');
 assert.equal(await page.locator('.selected-residue').count(),11);
 await press(page.getByRole('button',{name:'清除选择',exact:true}));
 const curveIndex=await page.locator('.confidence-chart svg').evaluate(el=>{
  const box=el.getBoundingClientRect(),event=new MouseEvent('click',{bubbles:true,clientX:box.left+box.width/2,clientY:box.top+box.height/2});
  el.dispatchEvent(event);return Math.floor((event.clientX-box.left)/box.width*154);
 });
 assert.equal(await page.locator('.selected-residue').count(),1);
 assert.equal(await page.locator('.residue').nth(curveIndex).getAttribute('class'),'residue selected-residue');
 checks.push('sequence keyboard selection, Shift range, clear, and confidence-curve linkage');

 await press(page.getByRole('button',{name:'清除选择',exact:true}));
 const picked=await page.evaluate(()=>{
  const viewer=window.__viewerQA;
  const canvas=document.querySelector('.molecular-canvas canvas');
  for(const atom of viewer.selectedAtoms({atom:'CA'})){
   const p=viewer.modelToScreen(atom),x=p.x-scrollX,y=p.y-scrollY;
   const hit=document.elementFromPoint(x,y);
   if(hit!==canvas)continue;
   canvas.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,button:0,clientX:x,clientY:y}));
   canvas.dispatchEvent(new MouseEvent('mouseup',{bubbles:true,button:0,clientX:x,clientY:y}));
   if(document.querySelector('.selected-residue'))return true;
  }
  return false;
 });
 // React commits selection asynchronously after the renderer's picking callback.
 await page.waitForFunction(()=>document.querySelectorAll('.selected-residue').length===1);
 assert.equal(await page.locator('.molecular-canvas .tap-wave').count(),0);
 checks.push('projected 3D atom hit testing selects a linked sequence residue; canvas receives no UI ripple');

 await press(page.getByRole('button',{name:'清除选择',exact:true}));
 for(const color of ['domains','uniform','confidence'])await page.getByRole('combobox',{name:'结构着色方式'}).selectOption(color);
 await press(page.getByRole('button',{name:'球棍细节',exact:true}));
 await page.waitForFunction(()=>window.__viewerQA.selectedAtoms({}).some(a=>a.style.stick));
 await press(page.getByRole('button',{name:'飘带',exact:true}));
 await page.waitForFunction(()=>!window.__viewerQA.selectedAtoms({}).some(a=>a.style.stick));
 const before=await page.evaluate(()=>JSON.stringify(window.__viewerQA.getView()));
 await press(page.getByRole('button',{name:'自动旋转',exact:true}));await page.waitForTimeout(400);
 const after=await page.evaluate(()=>JSON.stringify(window.__viewerQA.getView()));assert.notEqual(before,after);
 await press(page.getByRole('button',{name:'暂停旋转',exact:true}));
 await press(page.getByRole('button',{name:'全屏视图',exact:true}));
 await page.waitForFunction(()=>!!document.fullscreenElement);
 await press(page.getByRole('button',{name:'全屏视图',exact:true}));
 await page.waitForFunction(()=>!document.fullscreenElement);
 checks.push('three color controls, stick/cartoon render styles, real auto-rotation and fullscreen enter/exit');
 assert.deepEqual(errors,[]);
 const result={status:'PASS',timestamp:new Date().toISOString(),checks,errors};
 await writeFile('qa/design/interaction-result.json',JSON.stringify(result,null,2));console.log(result);
}catch(e){await page.screenshot({path:'qa/design/interaction-failure.png',fullPage:true});console.error(errors);throw e}
finally{await browser.close()}

