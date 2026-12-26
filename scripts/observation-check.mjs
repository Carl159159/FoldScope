import {chromium,expect} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
import {readFile} from 'node:fs/promises';

const origin=new URL(process.env.FOLDSCOPE_URL||'http://127.0.0.1:5180').origin;
const browser=await chromium.launch({channel:'msedge',headless:true,args:[
  '--enable-webgl','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader'
]});
const page=await browser.newPage({baseURL:origin,viewport:{width:1440,height:1040},reducedMotion:'reduce'});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
// Use only an isolated clipboard stub. The system clipboard is never touched.
await page.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{
    if(window.denyWrite)throw new Error('Clipboard disabled');
    window.testLink=text;
  }}});
});
const find=s=>page.locator(s);
const button=name=>page.getByRole('button',{name,exact:true});
const press=async (target,key='Enter')=>{
  await target.focus();
  await page.keyboard.press(key);
};
const residue=n=>find('.residue').nth(n-1);
async function open(path){
  await page.goto(path);
  await expect(find('.canvas-caption')).toContainText('INTERACTIVE 3D',{timeout:45000});
}
async function selected(a,b){
  await expect(find('.selected-residue')).toHaveCount(b-a+1);
  await expect(residue(a)).toHaveAttribute('aria-pressed','true');
  await expect(residue(b)).toHaveAttribute('aria-pressed','true');
}
await mkdir('qa',{recursive:true});
try{
  await open('/explore?id=P02144&other=ignored');
  await press(residue(40));
  await press(residue(20),'Shift+Enter');
  await selected(20,40);
  await press(residue(45),'Shift+Enter');
  await selected(40,45);
  await press(button('两点选区'));
  await press(residue(34));
  await selected(40,45);
  await page.keyboard.press('Escape');
  await expect(button('两点选区')).toBeVisible();
  await press(button('两点选区'));
  await press(residue(40));
  await press(residue(20));
  await selected(20,40);
  await press(button('区域分析'));
  await expect(find('.analysis-stat').nth(1)).toContainText('98.14');
  await press(find('.compare-pin'));
  await press(button('高置信度区域聚焦'));
  await find('.lab-threshold input').focus();
  await page.keyboard.press('ArrowRight');
  await press(button('两点选区'));
  await press(residue(1));
  await press(residue(15));
  await selected(1,15);
  await press(button('球棍细节'));
  await find('.color-control select').selectOption('domains');
  await press(find('.share-report'));
  const link=await page.evaluate(()=>window.testLink);
  expect(Object.fromEntries(new URL(link).searchParams)).toEqual({
    id:'P02144',start:'1',end:'15',color:'domains',mode:'sticks',threshold:'71',
    tab:'analysis',refStart:'20',refEnd:'40'
  });
  await open(link);
  await selected(1,15);
  await expect(button('球棍细节')).toHaveAttribute('aria-pressed','true');
  await expect(find('.lab-threshold input')).toHaveValue('71');
  await expect(find('.color-control select')).toHaveValue('domains');
  await expect(find('.compare-row').first()).toContainText('98.14');
  await expect(find('.region-compare footer')).toContainText('差值');
  await press(button('交换选区'));
  await selected(20,40);
  await expect(find('.compare-row').first()).toContainText('1–15');
  const download=page.waitForEvent('download');
  await press(find('.export-report'));
  const report=JSON.parse(await readFile(await (await download).path(),'utf8'));
  expect(report.range).toEqual([20,40]);
  expect(report.comparison.referenceRange).toEqual([1,15]);
  expect(report.meanPLDDT).toBe(98.14);
  await page.evaluate(()=>{window.denyWrite=true});
  await press(find('.copy-view'));
  await expect(find('dialog input')).toHaveValue(/start=20&end=40/);
  await page.keyboard.press('Escape');
  await expect(find('dialog')).toBeHidden();
  await press(button('移除对照'));
  await expect(find('.region-compare')).toHaveCount(0);
  await press(find('.protein-card').nth(1));
  await expect(find('.selected-residue')).toHaveCount(0);
  await expect(button('飘带')).toHaveAttribute('aria-pressed','true');
  await open('/explore?id=P12931&start=1e2&end=200&mode=other&threshold=96&tab=x&color=x&refStart=8&refEnd=10000');
  await expect(find('.selected-residue')).toHaveCount(0);
  await expect(find('.lab-threshold')).toHaveCount(0);
  await expect(find('.color-control select')).toHaveValue('confidence');
  await press(find('.feature').filter({hasText:'Protein kinase'}).first());
  await selected(270,523);
  await press(find('.copy-view'));
  await open(await page.evaluate(()=>window.testLink));
  await expect(find('.feature-active')).toContainText('Protein kinase');
  await press(button('区域分析'));
  await press(find('.compare-pin'));
  await press(button('两点选区'));
  await press(residue(248));
  await press(residue(151));
  await selected(151,248);
  await expect(find('.region-compare')).toContainText('270–523');
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await page.waitForTimeout(350);
  await page.screenshot({path:'qa/compare.jpg',quality:90,fullPage:true});
  await press(find('.silver-switch'));
  for(const width of [1024,768,390,320]){
    await page.setViewportSize({width,height:844});
    await page.waitForTimeout(350);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    expect(await find('.sequence-scroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
    if(width<=390){
      await press(find('.sequence-footer .model-jump'));
      await expect(find('.molecular-canvas')).toBeInViewport();
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      await page.screenshot({path:'qa/compare-'+width+'.jpg',quality:86,fullPage:true});
    }
  }
  await press(button('两点选区'));
  await press(residue(75));
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await selected(74,75);
  await press(find('.protein-card').nth(2));
  await expect(find('.residue')).toHaveCount(393);
  await expect(find('.selected-residue')).toHaveCount(0);
  await press(button('区域分析'));
  await expect(find('.region-compare')).toHaveCount(0);
  expect(errors).toEqual([]);
  console.log('PASS: fixed anchor, cancel, reverse selection, comparison, link round trip, clipboard fallback, feature focus, invalid URL, keyboard and small screens.');
} catch(e){
  console.error(page.url(),errors);
  await page.screenshot({path:'qa/observation-failure.jpg',fullPage:true});
  throw e;
}finally{await browser.close()}
