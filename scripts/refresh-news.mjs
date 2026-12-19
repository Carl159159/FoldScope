import {readFile,writeFile,mkdir} from 'node:fs/promises';
await mkdir('public/media/news',{recursive:true});
const current=JSON.parse(await readFile('content/news.json','utf8'));
const added=[
 {id:'protein-watermarks-2026',title:'给 AI 设计蛋白质留下可检测的“水印”',category:'蛋白质设计',date:'2026-09-30',source:'Nature',url:'https://www.nature.com/articles/s41586-026-10965-y',summary:'研究探索在保留功能的同时，给人工设计的蛋白质加入可识别的序列标记。',body:['生成模型让蛋白质设计更加普及，也带来了如何辨认人工设计序列的问题。这项研究探索了把统计水印嵌入序列的方法，同时在实验中检查功能能否保留。','水印是一种来源识别思路，仍需要结合检测能力、可移除性和实际应用环境评估。阅读全文可了解研究中的实验对象与适用条件。']},
 {id:'afdb-viral-complexes-2026',title:'AlphaFold 数据库新增病毒蛋白复合体',category:'医学与健康',date:'2026-09-24',source:'EMBL-EBI',url:'https://www.ebi.ac.uk/about/news/technology-and-innovation/alphafold-database-adds-viral-protein-complexes-to-support-pandemic-preparedness/',summary:'面向 2,800 多种病毒的开放预测数据，为感染机制与公共卫生研究提供结构线索。',body:['这次发布把病毒蛋白复合体的预测纳入开放数据库，重点覆盖已知能够感染人类的病毒家族。研究者可以用这些信息提出结合界面和分子相互作用的研究问题。','这些是计算预测。复合体外形提供结构线索，病毒的真实行为、变异效应与干预效果仍需要实验研究。'],imageCredit:'AlphaFold Database；背景设计 Karen Arnott / EMBL-EBI'},
 {id:'dark-proteome-2026',title:'“暗蛋白质组”中发现上千种微小蛋白线索',category:'医学与健康',date:'2026-05-06',source:'EMBL-EBI / TransCODE',url:'https://www.ebi.ac.uk/about/news/technology-and-innovation/scientists-uncover-thousands-of-new-proteins-in-dark-proteome/',summary:'研究汇集非经典开放阅读框的证据，推动人类蛋白质参考注释更加完整。',body:['TransCODE 团队研究了以往容易被忽略的非经典开放阅读框，并报告了 1,700 多个新蛋白的证据。这些较短的分子有时难以被传统的参考注释覆盖。','其中一些分子与癌症细胞研究有关，潜在应用仍需进一步验证。开放数据能帮助其他团队重新检查证据，并探索这些分子在正常细胞中的角色。'],imageCredit:'Leron Kok / Princess Máxima Center for Pediatric Oncology'},
 {id:'protein-design-review-2026',title:'从新折叠到分子机器：蛋白质设计走向哪里？',category:'蛋白质设计',date:'2026-04-15',source:'Nature',url:'https://www.nature.com/articles/s41586-026-10328-7',summary:'一篇综述回顾从头设计的发展，讨论如何从稳定结构走向更复杂的分子功能。',body:['从头设计把问题反过来：先设想需要的结构或功能，再寻找能够实现它的氨基酸序列。综述梳理了这个领域从结构设计走向功能设计的发展。','更复杂的酶、组装体和可运动分子系统是未来研究方向。要把计算设计转化为可用分子，仍需要严格的实验检验。']},
 {id:'afdb-complexes-2026',title:'从单链走向协作：AlphaFold 开放蛋白质复合体预测',category:'结构预测',date:'2026-03-16',source:'EMBL-EBI',url:'https://www.ebi.ac.uk/about/news/technology-and-innovation/first-complexes-alphafold-database/',summary:'新增数据让研究者能够观察蛋白质之间的配合，而不仅是一条孤立的链。',body:['蛋白质经常需要与伙伴结合，才能共同完成工作。此次开放发布把大量同源二聚体预测加入 AlphaFold 数据库，为观察链与链之间的协作提供入口。','原文后续更新还介绍了异源二聚体数据。预测结果具有不同置信度，使用时应检查具体条目的评估信息。'],imageCredit:'AlphaFold Database / EMBL-EBI'},
 {id:'afdb-community-2026',title:'AlphaFold 数据库迎来社区贡献的数据集',category:'数据与工具',date:'2026-02-17',source:'EMBL-EBI',url:'https://www.ebi.ac.uk/about/news/updates-from-data-resources/alphafold-database-community-datasets/',summary:'微生物、寄生虫与病毒研究社区，共同扩展结构知识的覆盖范围。',body:['数据库开始接收专业科研社区的大规模结构数据集，用领域知识补充原有结构覆盖的缺口。首批内容包括微生物蛋白质、被忽视的热带病相关蛋白和病毒数据。','这些数据让较少受到研究的生物也能进入开放结构资源。阅读具体模型时，需要同时关注数据提供者、预测方法和置信度。'],imageCredit:'AlphaFold Database；设计 Karen Arnott / EMBL-EBI'},
 {id:'afdb-annotations-2025',title:'把自己的序列注释放进 AlphaFold 三维视图',category:'数据与工具',date:'2025-11-11',source:'EMBL-EBI',url:'https://www.ebi.ac.uk/about/news/updates-from-data-resources/alphafold-database-custom-annotations/',summary:'新增的注释工具把残基区间、二维轨道与三维结构放在一起观察。',body:['自定义注释允许用户把自己的残基或区间数据放到序列轨道中，与三维模型和 pLDDT 轨道一起查看。它依托 PDBe ProtVista 与 Nightingale 可视化组件。','原文说明这些自定义内容是会话内的临时可视化，不会写入公共数据库。这个例子展示了序列—结构联动如何帮助理解自己的实验数据。'],imageCredit:'AlphaFold Database；编辑 Karen Arnott / EMBL-EBI'},
 {id:'afdb-domains-2025',title:'TED：从一整个蛋白质，读到一个个结构域',category:'结构预测',date:'2025-03-03',source:'EMBL-EBI',url:'https://www.ebi.ac.uk/about/news/updates-from-data-resources/alphafold-database-ted/',summary:'结构域边界与分类信息，让复杂蛋白质的组织方式更容易理解。',body:['结构域可以作为观察复杂蛋白质的基本单位。TED 对预测结构中的结构域进行系统识别和分类，并在 AlphaFold 数据库中提供边界信息。','与整体模型和预测对齐误差信息结合后，这些注释有助于区分局部折叠和结构域之间的相对排列。'],imageCredit:'AlphaFold Database；编辑 Karen Arnott / EMBL-EBI'}
];
const news=[...added,...current.filter(n=>!added.some(a=>a.id===n.id))].map(n=>({...n,art:n.art??1,editedAt:'2026-11-09'}));
const decode=s=>s.replaceAll('&amp;','&').replaceAll('&#038;','&').replaceAll('&quot;','"');
const attr=(tag,name)=>tag.match(new RegExp(`\\b${name}=["']([^"']*)["']`,'i'))?.[1];
const failures=[];
for(const n of news){
 try{
  const response=await fetch(n.url,{signal:AbortSignal.timeout(35000)});if(!response.ok)throw Error(`Page ${response.status}`);const html=await response.text();
  // Publication metadata takes precedence over editorial seed dates.
  const tags=[...html.matchAll(/<meta\b[^>]*>/gi)].map(m=>m[0]);
  const dateTag=tags.find(t=>['dc.date','citation_online_date','citation_publication_date','article:published_time'].includes((attr(t,'name')||attr(t,'property')||'').toLowerCase()));
  const actualDate=attr(dateTag||'','content')?.match(/\d{4}[-/]\d{2}[-/]\d{2}/)?.[0]?.replaceAll('/','-');if(actualDate)n.date=actualDate;
  let image=decode(attr(tags.find(t=>attr(t,'property')==='og:image')||'','content')||'');
  if(!image){const img=[...html.matchAll(/<img\b[^>]*>/gi)].map(m=>m[0]).find(t=>/afdb_news|vf-figure__image|wp-post-image/.test(t));image=decode(attr(img||'','src')||'')}
  // The Nobel press release's lead image contains portraits; use its scientific figure instead if present.
  if(n.id==='nobel-2024'){
   const imgs=[...html.matchAll(/<img\b[^>]*>/gi)].map(m=>m[0]);const figure=imgs.find(t=>/popular|protein|chemistry.*illustration/i.test(t)&&!/portrait|laureate/i.test(t));
   if(figure)image=decode(attr(figure,'src')||image);
  }
  if(!image&&n.id==='alphafold-db'){image='https://content.embl.org/sites/default/files/04-2026/AlphaFold-Release-2023.jpg';n.imagePage='https://www.ebi.ac.uk/about/news/updates-from-data-resources/alphafold-database-custom-annotations/';n.category='数据库导读';n.imageCredit='AlphaFold Database / EMBL-EBI'}
  if(!image)throw Error('No editorial cover image found');image=new URL(image,n.url).href;
  // Use the original EMBL image behind its thumbnail CDN.
  if(image.includes('cloudimg.io/v7/https://'))image=image.slice(image.indexOf('https://',image.indexOf('/v7/')+4)).split('?')[0];
  const img=await fetch(image,{signal:AbortSignal.timeout(35000)});if(!img.ok)throw Error(`Image ${img.status}`);const type=img.headers.get('content-type')||'';if(!type.startsWith('image/'))throw Error('Not an image');
  const bytes=Buffer.from(await img.arrayBuffer());if(bytes.length>7000000)throw Error('Image over budget');
  const ext=type.includes('png')?'png':type.includes('webp')?'webp':type.includes('svg')?'svg':'jpg';
  const name=`${n.id}.${ext}`;await writeFile('public/media/news/'+name,bytes);n.image='/media/news/'+name;n.imageSource=image;n.imageFetchedAt=new Date().toISOString();n.imageCredit ||= n.source;n.imageAlt=n.title+' · 原文配图';
  console.log(n.id,n.date,Math.round(bytes.length/1024),'KB');
 }catch(e){failures.push({id:n.id,error:e.message});console.log('Cover unavailable',n.id,e.message)}
}
news.sort((a,b)=>(a.category==='数据库导读')-(b.category==='数据库导读')||b.date.localeCompare(a.date));
await writeFile('content/news.json',JSON.stringify(news,null,2));
await writeFile('content/news-import-log.json',JSON.stringify({updatedAt:new Date().toISOString(),count:news.length,covers:news.filter(n=>n.image).length,failures},null,2));
console.log('News:',news.length,'covers',news.filter(n=>n.image).length);
