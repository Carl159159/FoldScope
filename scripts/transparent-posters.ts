// Rebuild the lightweight vector stand-ins from the same coordinates and poses as the hero.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {Euler,Vector3,Box3} from 'three'
import {ribbonGeometry} from '../src/components/nacreGeometry'
mkdirSync('public/art/portraits',{recursive:true})
for(const [id,b,e,rx,ry,rz] of [['P02144',1,154,.2,-.44,-.32],['P04637',95,292,.29,.44,.29],['P12931',270,523,.1,-.18,-.53]] as const){
 const residues=JSON.parse(readFileSync('public/data/'+id+'.json','utf8')).residues
 const g=ribbonGeometry(residues.slice(b-1,e)),pos=g.getAttribute('position')
 const bounds=new Box3(),rot=new Euler(rx,ry,rz)
 const pts=Array.from({length:pos.count},(_,i)=>{
   const p=new Vector3().fromBufferAttribute(pos,i).applyEuler(rot)
   bounds.expandByPoint(p)
   return p
 })
 const size=bounds.getSize(new Vector3()),center=bounds.getCenter(new Vector3())
 const f=878/Math.max(size.x,size.y)
 for(const p of pts)p.sub(center).multiplyScalar(f)
 const xy=(p:Vector3)=>Math.round(500+p.x)+','+Math.round(500-p.y)
 const parts=[]
 for(let i=20;i<pts.length;i+=20){
   const a=pts[i-20],b=pts[i-10],c=pts[i],d=pts[i+10]
   const bright=Math.round(55+18*Math.min(1,(a.z+b.z)/600)+16*Math.abs((c.x-a.x)/(c.distanceTo(a)||1)))
   const color='hsl(196,37%,'+bright+'%)'
   parts.push({z:a.z+b.z,svg:'<path fill="'+color+'" stroke="'+color+'" stroke-width="4" d="M'+[a,b,d,c].map(xy).join(' ')+'Z"/>'})
 }
 writeFileSync('public/art/portraits/'+id+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" stroke-linejoin="round">'+parts.sort((a,b)=>a.z-b.z).map(p=>p.svg).join('')+'</svg>')
}
