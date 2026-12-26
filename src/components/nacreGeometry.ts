import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Vector3 } from 'three'
import type { Residue } from '../lib/api'

/** A smoothed Cα portrait. Width and colour are illustrative, not structural annotations. */
export function ribbonGeometry(residues: Residue[], origin?:Vector3) {
  const ca = residues.map(p => new Vector3(p.x, p.y, p.z))
  const n = ca.length
  const at = (i:number) => ca[Math.min(n - 1, Math.max(0, i))]
  const helix = ca.map((_, i) => i>1 && i<n-2 && at(i-2).distanceTo(at(i+2))<7.1 &&
    at(i-1).distanceTo(at(i+2))<6.5 && at(i-2).distanceTo(at(i+1))<6.5)
  const helixWeight = ca.map((_,i) => Math.min(1, Math.max(0, (helix.slice(Math.max(0,i-2),i+3).filter(Boolean).length-1)/3)))
  const strand = ca.map((_,i)=>i>1 && i<n-2 && at(i-2).distanceTo(at(i+2))>11.6 ? 1 : 0)
  const controls = ca.map((p,i) => {
    const weight = helixWeight[i] ? .04 : strand[i] ? .46 : .28
    return p.clone().lerp(at(i-1).clone().lerp(at(i+1),.5),weight)
  })
  const spline = new CatmullRomCurve3(controls, false, 'catmullrom', .54)
  // Carry a parallel frame through loops, aligning its wide axis with the local helix.
  const axes:Vector3[] = []
  const density:number[] = []
  const widths:number[] = []
  for (let i=0;i<n;i++) {
    const axis = new Vector3()
    for(let offset=-1;offset<=1;offset++) axis.add(at(i+2+offset)).sub(at(i-2+offset))
    axis.normalize()
    const tangent = spline.getTangent(i/(n-1))
    const prev = axes[i-1]?.clone() ?? new Vector3(0,1,0)
    if(prev.dot(axis)<0) axis.negate()
    prev.lerp(axis, helixWeight[i] * .95)
    prev.addScaledVector(tangent,-prev.dot(tangent))
    if(prev.lengthSq()<.0001) prev.crossVectors(tangent,new Vector3(1,0,0))
    axes.push(prev.normalize())
    const near = ca.reduce((a,p,j)=> a+(Math.abs(i-j)>4 ? Math.max(0,1-p.distanceToSquared(ca[i])/110):0),0)
    density.push(Math.exp(-.038*near))
    widths.push(Math.max(helixWeight[i],.82*strand[i]))
  }
  const positions:number[]=[], indices:number[]=[], silk:number[]=[]
  const steps=(n-1)*10, sides=20
  const t=new Vector3(), center=new Vector3(), x=new Vector3(), y=new Vector3(), point=new Vector3()
  const round=(v:number,e:number)=>Math.sign(v)*Math.pow(Math.abs(v),e)
  for(let i=0;i<=steps;i++){
    const u=i/steps, k=Math.min(n-2,Math.floor(i/10)), f=(i/10-k), blend=f*f*(3-2*f)
    spline.getPoint(u,center)
    spline.getTangent(u,t)
    x.copy(axes[k]).lerp(axes[k+1],blend)
    y.crossVectors(t,x).normalize()
    x.crossVectors(y,t).normalize()
    const width = widths[k]+(widths[k+1]-widths[k])*blend
    const w=.39+1.28*width, h=.385-.13*width
    const ao=density[k]*(1-f)+density[k+1]*f
    for(let j=0;j<sides;j++) {
      const theta = Math.PI*2*j/sides
      const a=round(Math.cos(theta),1-width*.43), b=round(Math.sin(theta),1-width*.28)
      point.copy(center).addScaledVector(x,a*w).addScaledVector(y,b*h)
      positions.push(point.x,point.y,point.z)
      silk.push(u, a, ao)
      if (i>0) {
        const m=i*sides+j, r=i*sides+(j+1)%sides
        indices.push(m-sides,r-sides,m, m,r-sides,r)
      }
    }
  }
  for(let j=1;j<sides-1;j++){
    const s=steps*sides
    indices.push(0,j+1,j, s,s+j,s+j+1)
  }
  const g=new BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position',new BufferAttribute(new Float32Array(positions),3))
  g.setAttribute('silk',new BufferAttribute(new Float32Array(silk),3))
  g.computeVertexNormals()
  if(origin) {
    g.computeBoundingBox()
    g.boundingBox!.getCenter(origin)
  }
  g.center()
  return g
}
