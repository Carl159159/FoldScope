import {Link} from 'react-router-dom';
const examples:Record<string,{id:string;name:string;why:string;range?:string}>={
 'protein-watermarks-2026':{id:'P02144',name:'肌红蛋白 / MB',why:'从天然蛋白质的序列与折叠关系入手，理解为何序列设计需要同时考虑结构。'},
 'afdb-viral-complexes-2026':{id:'P01574',name:'干扰素 β / IFNB1',why:'延伸认识人体抗病毒信号中的蛋白质；当前入口展示单链预测模型。'},
 'dark-proteome-2026':{id:'P01308',name:'胰岛素前体 / INS',why:'对照一个已有成熟注释的前体条目，认识编码序列、前体与成熟肽的区别。'},
 'protein-design-review-2026':{id:'P02144',name:'肌红蛋白 / MB',why:'观察天然蛋白质的紧凑折叠，把它作为理解设计目标的入门参照。'},
 'afdb-complexes-2026':{id:'P69905',name:'血红蛋白 α 链 / HBA1',why:'从参与多链协作的 α 链出发；当前单链预测不表示完整血红蛋白复合体。'},
 'afdb-community-2026':{id:'P04637',name:'肿瘤抑制蛋白 / TP53',why:'用同一条目练习核对模型、序列与注释的来源。'},
 'afdb-annotations-2025':{id:'P12931',name:'SRC 激酶',why:'将 UniProt 的功能结构域定位到三维模型，体验注释与结构的联动。',range:'&start=270&end=523&color=domains'},
 'afdb-domains-2025':{id:'P12931',name:'SRC 激酶',why:'观察激酶结构域，并恢复完整结构，比较局部区域与整体折叠。',range:'&start=270&end=523&color=domains'},
 'nobel-2024':{id:'P04637',name:'肿瘤抑制蛋白 / TP53',why:'在真实预测模型中观察高置信度核心与低置信度末端。'},
 alphafold3:{id:'P69905',name:'血红蛋白 α 链 / HBA1',why:'认识单链与多分子协作的区别；此入口为 AlphaFold DB 单链模型，并非 AF3 复合体预测。'},
 rfdiffusion:{id:'P02144',name:'肌红蛋白 / MB',why:'先认识一个天然折叠案例，再理解从目标结构出发的蛋白质设计思路。'},
 pangenome:{id:'P69905',name:'血红蛋白 α 链 / HBA1',why:'从基因组信息延伸到已注释的蛋白质序列；本页不推断个体变异。'},
 t2t:{id:'P04637',name:'肿瘤抑制蛋白 / TP53',why:'沿着基因、蛋白质序列与功能注释继续探索。'},
 'alphafold-db':{id:'P04637',name:'肿瘤抑制蛋白 / TP53',why:'练习阅读预测结构、pLDDT 与原始数据库入口。'}
};

export function exampleUrl(id: string) {
  const e = examples[id];
  return e ? '/explore?id=' + e.id + (e.range || '&color=confidence') : '/explore';
}

export default function NewsConnections({id}: {id: string}) {
  const e = examples[id];
  if (!e) return null;
  return <section className="related-exploration" id="observe">
    <span className="folio-flag">关联蛋白质</span>
    <h2>{e.name}</h2>
    <p>{e.why}</p>
    <div>
      <Link to={'/proteins/' + e.id}>阅读蛋白质词条</Link>
      <Link to={exampleUrl(id)}>打开对应三维模型</Link>
    </div>
    <small>本站延伸教学案例，不表示原研究使用了这个蛋白质。</small>
  </section>
}
