import {useState} from 'react';
import {Link} from 'react-router-dom';
import {Check} from 'lucide-react';
export const lessons:Record<string,{protein:string;start:number;end:number;title:string;goal:string;terms:[string,string][]}>={
 dna:{protein:'P02144',start:1,end:20,title:'从核酸字母走到蛋白质序列',goal:'观察肌红蛋白 1–20 位残基，找出 M、L、K 等氨基酸字母，理解它们与 DNA 的 A、T、C、G 不同。',terms:[['核苷酸','DNA 与 RNA 的基本组成单元。'],['翻译','细胞按 RNA 信息合成多肽链的过程。']]},
 protein:{protein:'P02144',start:20,end:40,title:'一段序列，在空间中在哪里？',goal:'定位肌红蛋白 20–40 位残基，切换飘带和球棍模式，观察同一段序列的不同表示。',terms:[['残基','蛋白质链中的一个氨基酸单元。'],['飘带','强调主链折叠和二级结构的显示方式。']]},
 sequencing:{protein:'P02144',start:1,end:20,title:'从读段到可以分析的字母',goal:'完成下方概念练习，再进入肌红蛋白案例查看序列。结构浏览用于认识后续数据，不模拟测序。',terms:[['读段','一次测序读取到的核酸序列片段。'],['质量控制','检查读段质量并处理低质量数据的步骤。']]},
 alignment:{protein:'P12931',start:270,end:290,title:'先找差异，再定位结构',goal:'比较教学短序列中的替换与缺口；随后定位 SRC 的 270–290 位区域。示例序列不用于推断 SRC 的功能变化。',terms:[['替换','对齐位置上出现不同的序列字母。'],['缺口','比对中为表达插入或删除而引入的占位符。']]},
 databases:{protein:'P02144',start:2,end:148,title:'区分三种数据来源',goal:'打开肌红蛋白 Globin 区域，查看 AlphaFold 模型来源与 UniProt 注释来源；再从词条进入 PDB 实验结构。',terms:[['UniProt','整理蛋白质序列与功能证据的知识库。'],['PDB','收录实验获得的生物大分子结构。'],['AlphaFold DB','提供计算预测结构及其置信度。']]},
 plddt:{protein:'P04637',start:100,end:290,title:'比较 p53 的核心与末端',goal:'先观察 100–290 位区域，再恢复完整结构。切换高置信度聚焦，比较末端与核心的局部分值。',terms:[['pLDDT','模型对逐残基局部结构的预测置信度。'],['PAE','预测两个残基相对位置的误差，用于补充区域间关系判断。']]}
};
export function lessonUrl(id:string){const a=lessons[id]||lessons.protein;return `/explore?id=${a.protein}&start=${a.start}&end=${a.end}&color=confidence&task=${id}`}

export default function LearningTask({id}: {id: string}) {
  const a = lessons[id] || lessons.protein;
  const [answer, setAnswer] = useState('');
  const alignment = id === 'alignment';
  const choices = alignment ? ['仅有替换', '有缺口，也有替换', '完全相同'] : ['碱基识别', '三维渲染', '结构旋转'];
  return <section className="learning-task" id="observe" tabIndex={-1}>
    <span className="folio-flag">观察任务</span>
    <h2>{a.title}</h2>
    <p>{a.goal}</p>
    {(alignment || id === 'sequencing') && <div className="mini-exercise">
      <code>{alignment ? <>ACGTACGT<br/>ACG-ATGT</> : <>原始信号 → ? → 质量控制 → 比对或组装</>}</code>
      <p>{alignment ? '这两条教学序列包含哪些差异？' : '将原始信号转成碱基序列的步骤是什么？'}</p>
      {choices.map(x => <button key={x} className={answer === x ? 'chosen' : ''}
        aria-pressed={answer === x} onClick={() => setAnswer(x)}>{x}</button>)}
      {answer && <p role="status">{answer === (alignment ? '有缺口，也有替换' : '碱基识别')
        ? '✓ 正确。现在可以沿着序列继续探索。'
        : alignment ? '观察第 4 位的缺口，以及第 6 位的不同字母。' : '提示：先将仪器信号转成 A、T、C、G 等字母。'}</p>}
    </div>}
    <Link className="task-link" to={lessonUrl(id)}>
      开始观察 · {a.protein} / {a.start}–{a.end}
    </Link>
    <span className="task-note"><Check size={14}/> 自动定位模型、残基区间与置信度着色</span>
  </section>
}
