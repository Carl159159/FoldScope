import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
await mkdir('qa',{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:1100},deviceScaleFactor:1});
await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:5180/')?route.continue():route.abort());
const errors=[];page.on('pageerror',e=>errors.push(e.message));
// All interactions use keyboard focus + key presses. No mouse control.
const activate=async locator=>{await locator.focus();await page.keyboard.press('Enter')};
try{
 await page.goto('http://127.0.0.1:5180/explore',{waitUntil:'networkidle'});
 await page.locator('.canvas-caption').filter({hasText:'INTERACTIVE 3D'}).waitFor({timeout:45000});
 assert.equal(await page.locator('.molecular-canvas canvas').count(),1);
 await page.screenshot({path:'qa/01-overview.png',fullPage:true});
 await activate(page.getByRole('button',{name:'区域分析',exact:true}));
 await page.getByRole('spinbutton',{name:'起始残基'}).focus();await page.keyboard.type('270');
 await page.getByRole('spinbutton',{name:'终止残基'}).focus();await page.keyboard.type('523');
 await page.keyboard.press('Tab');await page.keyboard.press('Enter');
 await page.getByText('当前区间 270–523',{exact:true}).waitFor();
 assert.equal(await page.locator('.selected-residue').count(),254);
 const reportDownload=page.waitForEvent('download');await activate(page.getByRole('button',{name:'导出区域分析 JSON'}));const report=await reportDownload;await report.saveAs('qa/exported-report.json');
 await page.waitForTimeout(900);await page.screenshot({path:'qa/02-region-analysis.png',fullPage:true});
 await page.getByRole('spinbutton',{name:'终止残基'}).focus();await page.keyboard.press('ControlOrMeta+A');await page.keyboard.type('9999');await page.keyboard.press('Tab');await page.keyboard.press('Enter');
 await page.getByRole('status').filter({hasText:'请输入'}).waitFor();
 await activate(page.getByRole('button',{name:/MB 肌红蛋白/}));await page.waitForFunction(()=>document.querySelector('.viewer-top h2')?.textContent.startsWith('MB')&&document.querySelectorAll('.residue').length===154);await page.locator('.canvas-caption').filter({hasText:'INTERACTIVE 3D'}).waitFor();
 await activate(page.getByRole('button',{name:'分子表面',exact:true}));
 await page.getByText('正在生成分子表面…',{exact:true}).waitFor({state:'hidden',timeout:60000});
 await page.getByRole('status').waitFor({state:'hidden'});
 await page.waitForTimeout(1200);await page.screenshot({path:'qa/03-surface.png',fullPage:true});
 const downloadPromise=page.waitForEvent('download');await activate(page.getByRole('button',{name:'导出三维截图'}));const download=await downloadPromise;await download.saveAs('qa/exported-view.png');
 await activate(page.getByRole('button',{name:'飘带',exact:true}));
 await activate(page.getByRole('button',{name:/TP53 肿瘤抑制蛋白/}));await page.waitForFunction(()=>document.querySelector('.viewer-top h2')?.textContent.startsWith('TP53')&&document.querySelectorAll('.residue').length===393);await page.locator('.canvas-caption').filter({hasText:'INTERACTIVE 3D'}).waitFor();
 await activate(page.getByRole('button',{name:'开始引导探索'}));await page.getByText('认识整体折叠',{exact:true}).waitFor();
 await activate(page.getByRole('button',{name:'继续探索'}));await page.getByText('定位功能区域',{exact:true}).waitFor();
 await activate(page.getByRole('button',{name:'继续探索'}));await page.getByText('理解结构的不确定性',{exact:true}).waitFor();
 await activate(page.getByRole('button',{name:'完成导览'}));
 await page.getByRole('status').waitFor({state:'hidden'});
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(700);await page.screenshot({path:'qa/04-mobile.png',fullPage:true});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth),false);
 await page.setViewportSize({width:1440,height:1100});
 await page.goto('http://127.0.0.1:5180/explore',{waitUntil:'networkidle'});await page.locator('.canvas-caption').filter({hasText:'INTERACTIVE 3D'}).waitFor();
 await page.waitForTimeout(1000);await page.screenshot({path:'qa/01-overview.png',fullPage:true});
 assert.deepEqual(errors,[]);
 const result={status:'PASS',timestamp:new Date().toISOString(),checks:['WebGL canvas initializes','three real proteins load','range selection highlights 254 residues','invalid range rejected','molecular surface completes','PNG export','three-step guided tour','mobile has no page overflow','no browser runtime exceptions'],errors};await writeFile('qa/browser-result.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}catch(e){await page.screenshot({path:'qa/failure.png',fullPage:true});console.error('Browser errors:',errors);console.error((await page.locator('body').innerText()).slice(0,5000));throw e}finally{await browser.close()}

