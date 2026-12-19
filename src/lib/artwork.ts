const models=new Set(['P12931','P02144','P04637']);
export function proteinCover(id:string){
  if(models.has(id))return {src:`/art/proteins/${id}.png`,alt:`${id} AlphaFold 预测结构，按 pLDDT 着色`};
  return {src:`/art/science-${id.charCodeAt(id.length-1)%2?0:2}.svg`,alt:'分子信息概念示意图'};
}
