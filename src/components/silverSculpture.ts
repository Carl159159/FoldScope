import * as T from 'three'
import contours from '../lib/silverContours.json'
import type { SilverLight } from './silverLight'

const outlines:Record<string,number[][][]>=contours
function extrude(letter:string){
  const path=new T.ShapePath()
  for(const [first,...commands] of outlines[letter]){
    path.moveTo(first[0],first[1])
    for(const p of commands){
      if(p.length===2)path.lineTo(p[0],p[1])
      else if(p.length===4)path.quadraticCurveTo(p[0],p[1],p[2],p[3])
      else path.bezierCurveTo(p[0],p[1],p[2],p[3],p[4],p[5])
    }
    path.currentPath?.closePath()
  }
  const geo=new T.ExtrudeGeometry(path.toShapes(false),{
    depth:189,bevelEnabled:true,bevelThickness:19,bevelSize:9,bevelSegments:5,curveSegments:6
  })
  geo.translate(-500,-390,-94.5)
  return geo
}

type Options={light:SilverLight;still:boolean;paused:boolean;intro:boolean}
export function buildTitle(canvas:HTMLCanvasElement,rows:string[],read:()=>Options,
 pointer:{x:number;y:number;power:number},onReady:()=>void){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'})
  const scene=new T.Scene(),width=Math.max(...rows.map(r=>r.length))*1030+130,height=2500
  const distance=15800
  const camera=new T.PerspectiveCamera(360*Math.atan(height/(2*distance))/Math.PI,width/height,1,22000)
  camera.position.set(width/2,height/2,distance)
  const common={day:{value:read().light.day},tide:{value:0},sweep:{value:-2},lamp:{value:new T.Vector2(.6,.3)}}
  const meshes=rows.flatMap((row,line)=>Array.from(row,(letter,col)=>{
    const mat=new T.ShaderMaterial({
      uniforms:{...common,focus:{value:0},line:{value:line},offset:{value:col/row.length},count:{value:row.length}},
      vertexShader:`
        varying vec3 n;varying vec3 v;
        void main(){
          n=normalMatrix*normal;
          v=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform float tide,day,focus,sweep,line,offset,count;
        uniform vec2 lamp;
        varying vec3 n; varying vec3 v;
        void main(){
          vec3 normal=normalize(n);
          float yy=clamp(v.y*.001+.5,0.,1.);
          float xx=offset+(v.x*.001+.5)/count;
          // A softbox above, a narrow silver bounce below and a dark blue wall.
          float drift=.066*sin(tide*.67+xx*3.4)+.15*(lamp.x-.65)-.08*(lamp.y-.45);
          float h=yy+.10*sin(xx*4.+line*.47)+drift;
          float broad=exp(-pow(abs(h-.82)*3.,2.));
          float band=exp(-pow(abs(h-.33)*12.,2.));
          float edge=smoothstep(.72,.90,normal.z);
          float sun=dot(normal,normalize(vec3(-.82+.46*lamp.x,.92-.3*lamp.y,.66)));
          float glint=exp(-pow(abs(xx-sweep+.052*yy)*15.,2.));
          float soft=.46+.38*broad+.19*band+.115*cos(h*6.3+xx)-.055*line;
          vec3 night=mix(vec3(.44,.65,.735),vec3(1.,1.,1.),soft);
          vec3 morning=mix(vec3(.026,.123,.174),vec3(.31,.565,.615),.09+.46*broad+.29*band);
          vec3 face=mix(night,morning,day);
          vec3 silver=mix(vec3(.26,.436,.50),vec3(.12,.285,.344),day);
          vec3 wall=silver*(.72+.36*sun+.29*cos(v.z*.031+xx*5.));
          vec3 bevel=mix(vec3(.30,.52,.60),vec3(.98,1.,1.),smoothstep(-.54,.79,sun));
          vec3 colour=mix(wall,bevel,smoothstep(.24,.60,normal.z));
          colour=mix(colour,face,edge);
          colour+=vec3(.17,.20,.20)*pow(max(0.,sun),9.);
          colour+=vec3(.29,.32,.34)*(glint+focus*.48)*(.75+.25*day);
          gl_FragColor=vec4(colour,1.);
        }`
    })
    const mesh=new T.Mesh(extrude(letter),mat)
    const x=565+col*1030,y=height-651-line*1195
    mesh.position.set(x,y,0);scene.add(mesh)
    return {mesh,x,y,line,col,level:0}
  }))
  // Small glints settle on the actual contours at the start of the opening.
  const dots:number[]=[],far:number[]=[]
  let seed=239
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  for(const {mesh,x,y} of meshes){
    const pos=mesh.geometry.getAttribute('position')
    for(let i=0;i<160;i++){
      const j=Math.floor(random()*pos.count)
      dots.push(x+pos.getX(j),y+pos.getY(j),120)
      far.push((random()-.5)*1170,(random()-.5)*1390,random()*400)
    }
  }
  const pointsGeometry=new T.BufferGeometry()
  const coords=new T.Float32BufferAttribute(dots,3)
  pointsGeometry.setAttribute('position',coords)
  const specks=new T.Points(pointsGeometry,new T.PointsMaterial({size:1.5,transparent:true,depthWrite:false}))
  scene.add(specks)
  let start=0,raf=0,prev=0,visible=true,dirty=true,ready=false,opacity=0,px=0,py=0,oldSignal=-1
  const resize=()=>{
    if(!canvas.clientWidth||!canvas.clientHeight)return
    renderer.setPixelRatio(Math.min(2.5,Math.max(1.7,devicePixelRatio||1)))
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
    dirty=true
  }
  function draw(ms:number){
    raf=requestAnimationFrame(draw)
    if(!visible||document.hidden||(!dirty&&ms-prev<(pointer.power||read().light.signal<2?16:32)))return
    const {light,paused,still,intro}=read()
    const dt=Math.min((ms-prev)/1000,.1);prev=ms
    if(!start)start=ms
    const progress=still||paused||!intro?1:Math.min(1,(ms-start)/1280)
    if(!dirty&&progress===1&&opacity===1&&common.day.value===light.day&&
      (paused||still)&&oldSignal===light.pulse)return
    oldSignal=light.pulse
    common.tide.value=light.water
    const active=still||paused?0:pointer.power
    if(active){px=pointer.x;py=pointer.y}
    common.day.value=light.day
    common.lamp.value.set(light.x,light.y)
    common.sweep.value=light.signal<1.1?light.signal*1.68-.26:progress<1?progress*1.45-.2:-2
    for(const m of meshes){
      const dx=px*width-m.x,dy=height*(1-py)-m.y
      const f=active*Math.exp(-((dx*dx+dy*dy)/510000))
      m.level=Math.abs(f-m.level)<.001?f:m.level+(f-m.level)*Math.min(1,dt*12)
      const lift=m.level
      m.mesh.material.uniforms.focus.value=lift
      m.mesh.position.y=m.y+lift*38
      m.mesh.position.z=lift*180
      m.mesh.rotation.set(-.258-lift*.092,-.165+lift*.175*Math.tanh(dx/520),.007*lift)
      m.mesh.scale.setScalar(.977+lift*.028)
    }
    specks.visible=progress<1
    if(specks.visible){
      const spread=(1-progress)**2
      for(let i=0;i<coords.array.length;i++)coords.array[i]=dots[i]+spread*far[i]
      coords.needsUpdate=true
      specks.material.opacity=.83*(1-progress)
      specks.material.color.set(light.day>.5?0x307487:0xd1f8ff)
    }
    renderer.render(scene,camera);dirty=false;opacity=progress
    if(!ready){ready=true;onReady()}
  }
  function restore(){dirty=true;ready=false}
  const size=new ResizeObserver(resize)
  const view=new IntersectionObserver(([v])=>{visible=v.isIntersecting;dirty=true})
  canvas.addEventListener('webglcontextrestored',restore)
  size.observe(canvas);view.observe(canvas);resize()
  raf=requestAnimationFrame(draw)
  return()=>{
    canvas.removeEventListener('webglcontextrestored',restore)
    cancelAnimationFrame(raf);size.disconnect();view.disconnect()
    meshes.forEach(({mesh})=>{mesh.geometry.dispose();mesh.material.dispose()})
    pointsGeometry.dispose();specks.material.dispose();renderer.dispose()
  }
}
