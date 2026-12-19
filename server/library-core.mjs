export const categoryInfo={
 signal:{name:'信号转导',intro:'像细胞的通信网络，接收外部信息并把信号传给细胞内部。',look:'观察催化结构域、结合区域，以及可能调节活性的柔性片段。'},
 immune:{name:'免疫与抗体',intro:'参与识别、传递或执行免疫反应；不同成员承担不同环节。',look:'结合界面和结构域能帮助理解识别过程，单个模型不一定包括完整复合体。'},
 oxygen:{name:'氧气运输',intro:'参与氧的结合、储存或运输，常与血红素等非蛋白成分共同工作。',look:'模型中的球状折叠提供了观察入口；预测单体通常不会显示血红素等配体。'},
 cancer:{name:'肿瘤相关',intro:'参与细胞增殖、损伤响应或生长调控，是肿瘤研究关注的分子。',look:'从功能区域与变异研究的关系入手，结构模型本身不能判断某个变异是否致病。'},
 metabolism:{name:'代谢与激素',intro:'参与物质的合成、分解、转化，或通过激素信号协调这些过程。',look:'留意催化口袋、底物结合区域与成熟链加工；前体可能不同于实际活性分子。'},
 structure:{name:'结构蛋白',intro:'参与支撑细胞、连接组织或组织分子的空间排列。',look:'许多结构蛋白需要多条链协同组装，单体模型只展示其中一部分。'},
 transport:{name:'运输与稳态',intro:'帮助物质在膜两侧或体液中移动，参与维持细胞内部环境。',look:'寻找膜穿越区域与结合位点；静态模型不会直接演示真实的运输循环。'},
 neural:{name:'神经与感知',intro:'参与神经信号传递或感知过程，将化学、光等刺激转变为细胞反应。',look:'受体和通道往往具有多个构象，单一结构不能涵盖所有工作状态。'},
 genetic:{name:'基因与调控',intro:'参与 DNA、RNA 的复制、修复、加工或表达调控，帮助细胞使用遗传信息。',look:'结合核酸的区域往往与多个伙伴一起发挥作用，可结合实验复合体继续观察。'},
 other:{name:'其他功能',intro:'蛋白质通过特定的分子相互作用参与生命活动，可从下方权威功能注释了解它的具体角色。',look:'先认识序列长度和结构域，再结合已标注的结合位点与来源证据阅读模型。'}
};
export function classify(p){
 const name=p.proteinName.toLowerCase(),s=[name,...(p.keywords||[])].join(' ').toLowerCase();
 if(/hemoglobin|myoglobin|neuroglobin|cytoglobin/.test(name))return 'oxygen';
 if(/immunoglobulin|microglobulin|interleukin|interferon|complement |antigen|toll-like|defensin|chemokine|cytokine|tumor necrosis factor/.test(name))return 'immune';
 if(/collagen|keratin|actin,|actin |tubulin|laminin|elastin|fibronectin|desmin|vimentin/.test(name))return 'structure';
 if(/tumor suppressor|breast cancer|apoptosis|oncogene|cellular tumor|caspase|bcl-2/.test(name))return 'cancer';
 if(/neurotransmitter|synaptic|dopamine|serotonin|opsin|acetylcholine|neuropeptide|gamma-aminobutyric/.test(name))return 'neural';
 if(/transporter|channel|albumin|transferrin|solute carrier|apolipoprotein|aquaporin|ferritin/.test(name))return 'transport';
 if(/receptor|signal transduction|g-protein|(?:tyrosine|serine\/threonine|mitogen|cyclin-dependent|protein).*kinase/.test(name))return 'signal';
 if(/insulin|glucagon|growth hormone|somatotropin|growth factor|hormone/.test(s))return 'metabolism';
 if(/polymerase|histone|transcription|ribosomal|dna repair|rna-binding|splicing|dna-binding|nuclease|helicase|chromatin|dna methyl|rna methyl/.test(name))return 'genetic';
 if(/ase\b/.test(name))return 'metabolism';
 if(/polymerase|histone|transcription|ribosomal|dna repair|rna-binding|splicing|dna-binding/.test(s))return 'genetic';
 if(/ase\b|insulin|glucagon|growth hormone|somatotropin|metabolic|enzyme|hormone/.test(s))return 'metabolism';
 return 'other';
}
const text=(u,type)=>(u.comments||[]).filter(c=>c.commentType===type).flatMap(c=>c.texts||[]).map(t=>t.value).join(' ');
export function normalizeEntry(u,fetchedAt=new Date().toISOString()){
 const comments=u.comments||[],refs=u.uniProtKBCrossReferences||[];
 const p={id:u.primaryAccession,gene:u.genes?.[0]?.geneName?.value||u.primaryAccession,
  geneAliases:(u.genes||[]).flatMap(g=>(g.synonyms||[]).map(x=>x.value)),
  proteinName:u.proteinDescription?.recommendedName?.fullName?.value||u.proteinDescription?.submissionNames?.[0]?.fullName?.value||u.primaryAccession,
  alternativeNames:(u.proteinDescription?.alternativeNames||[]).map(n=>n.fullName?.value).filter(Boolean),
  organism:u.organism?.scientificName||'',sequence:u.sequence?.value||'',function:text(u,'FUNCTION'),
  pathways:text(u,'PATHWAY'),family:text(u,'SIMILARITY'),
  keywords:(u.keywords||[]).map(k=>k.name),
  locations:comments.filter(c=>c.commentType==='SUBCELLULAR LOCATION').flatMap(c=>c.subcellularLocations||[]).map(s=>s.location?.value).filter(Boolean),
  diseases:comments.filter(c=>c.commentType==='DISEASE').map(c=>({name:c.disease?.diseaseId||c.disease?.acronym||'疾病研究注释',description:c.disease?.description||'',note:c.note?.texts?.map(x=>x.value).join(' ')||'',mim:c.disease?.dbReference?.id})),
  features:(u.features||[]).filter(f=>['Domain','Region','Active site','Binding site','Motif'].includes(f.type)).map(f=>({type:f.type,start:f.location.start.value,end:f.location.end.value,description:f.description||f.ligand?.name||f.type})).filter(f=>Number.isInteger(f.start)&&Number.isInteger(f.end)),
  pdbIds:refs.filter(r=>r.database==='PDB').slice(0,12).map(r=>r.id),geneId:refs.find(r=>r.database==='GeneID')?.id,
  wikiPageId:refs.find(r=>r.database==='GeneWiki')?.id,
  reviewed:u.entryType?.includes('reviewed')&&!u.entryType?.includes('unreviewed'),
  source:{uniprot:`https://www.uniprot.org/uniprotkb/${u.primaryAccession}/entry`,alphafold:`https://alphafold.ebi.ac.uk/entry/${u.primaryAccession}`,downloadedAt:fetchedAt},
 };
 p.categoryKey=classify(p);p.category=categoryInfo[p.categoryKey].name;
 return p;
}
export const aminoAcids={ALA:'A',ARG:'R',ASN:'N',ASP:'D',CYS:'C',GLN:'Q',GLU:'E',GLY:'G',HIS:'H',ILE:'I',LEU:'L',LYS:'K',MET:'M',PHE:'F',PRO:'P',SER:'S',THR:'T',TRP:'W',TYR:'Y',VAL:'V'};
export function pdbResidues(pdb){return pdb.split('\n').filter(l=>l.startsWith('ATOM  ')&&l.slice(12,16).trim()==='CA'&&l[21]==='A').map(l=>({index:Number(l.slice(22,26)),aa3:l.slice(17,20).trim(),confidence:Number(l.slice(60,66)),x:Number(l.slice(30,38)),y:Number(l.slice(38,46)),z:Number(l.slice(46,54))}))}
export function validModel(pdb,sequence){const r=pdbResidues(pdb);return r.length===sequence.length&&r.map(x=>aminoAcids[x.aa3]||'?').join('')===sequence&&r.every((x,i)=>x.index===i+1&&Number.isFinite(x.confidence)&&x.confidence>=0&&x.confidence<=100&&[x.x,x.y,x.z].every(Number.isFinite))}
