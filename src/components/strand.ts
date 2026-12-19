import * as T from 'three'
export function strand(el:HTMLCanvasElement,host:HTMLElement,read:()=>{day:boolean;quiet:boolean},show:(v:boolean)=>void){
 const renderer=new T.WebGLRenderer({canvas:el,alpha:true,antialias:true,preserveDrawingBuffer:true})
 renderer.setClearColor(0,0)
 const scene=new T.Scene()
 const camera=new T.PerspectiveCamera(33,1,.1,100)
 camera.position.z=9
 const uniforms={time:{value:0},day:{value:Number(read().day)},wave:{value:10},aim:{value:new T.Vector2()}}
 const mat=new T.ShaderMaterial({uniforms,vertexShader:`
   varying vec3 n;varying vec3 eye;varying float index;
   void main(){
     vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);
     n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
     eye=-v.xyz;index=float(gl_InstanceID);
     gl_Position=projectionMatrix*v;
   }`,fragmentShader:`
   varying vec3 n;varying vec3 eye;varying float index;
   uniform float time,day,wave;
   uniform vec2 aim;
   float bell(float d,float w){return exp(-d*d*w);}
   void main(){
     vec3 N=normalize(n),E=normalize(eye),R=reflect(-E,N);
     vec3 L=normalize(vec3(-.36+.25*aim.x,.78+aim.y*.14,.69));
     float facing=max(dot(N,E),0.);
     float fresnel=pow(1.-facing,2.3);
     float pearl=clamp(.5+.36*dot(N,L)+.16*sin(index*.76),0.,1.);
     float arc=R.y+.14*sin(4.*R.x+time*.63+index*.6);
     vec3 low=mix(vec3(.035,.147,.204),vec3(.025,.155,.22),day);
     vec3 high=mix(vec3(.77,.914,.97),vec3(.53,.79,.87),day);
     vec3 c=mix(low,high,pearl*.75);
     c+=vec3(.129,.142,.164)*sin(arc*4.+.6)*.65;
     c+=vec3(.38,.42,.40)*bell(arc-.62,36.)*smoothstep(-.57,.11,R.z);
     c+=vec3(.52,.67,.71)*bell(arc+.69,65.)*(.67-.36*R.x);
     c+=vec3(.14,.18,.185)*bell(facing-.89,.7)+vec3(.45,.67,.73)*fresnel+.09*cos(vec3(1.2,1.5,2.2)+arc*7.+index*.16);
     float point=pow(max(0.,dot(R,L)),82.);
     float glow=bell(index-wave*15.,.32);
     c+=vec3(1.,.99,.91)*(point*1.8+glow*(.21+.5*fresnel));
     c+=vec3(.94,.98,1.)*pow(max(0.,dot(R,normalize(vec3(.78,.27,.51)))),190.);
     gl_FragColor=vec4(c,1.);
   }`})
 const count=16
 const steps=150
 const points=Array.from({length:steps+1},()=>new T.Vector3())
 const arc=new Float32Array(steps+1)
 const target=new T.Vector2()
 const pearls=new T.InstancedMesh(new T.SphereGeometry(1,44,32),mat,count)
 const jointMat=new T.MeshPhongMaterial({color:0x82bac7,shininess:80,specular:0xc6f9ff})
 const joints=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,12),jointMat,count-1)
 const light=new T.DirectionalLight(0xf5ffff,2.2)
 light.position.set(-1,2,3)
 pearls.frustumCulled=false;joints.frustumCulled=false
 scene.add(pearls,joints,light,new T.AmbientLight(0xb4dfef,1.4))
 const pose=new T.Object3D(),p=new T.Vector3(),prev=new T.Vector3(),dir=new T.Vector3(),up=new T.Vector3(0,1,0)
 let raf=0,previous=0,visible=true,dirty=true,shown=false,over=false,alpha=0,x=0,y=0
 const resize=()=>{
   const w=el.clientWidth,h=el.clientHeight
   if(!w||!h)return
   renderer.setPixelRatio(Math.min(2,devicePixelRatio||1,1200/w))
   renderer.setSize(w,h,false)
   camera.aspect=w/h;camera.updateProjectionMatrix()
   dirty=true
 }
 function tick(ms:number){
   raf=requestAnimationFrame(tick)
   if(document.hidden||!visible){previous=0;return}
   const {quiet,day}=read(),goal=Number(day)
   if(!dirty&&((quiet&&uniforms.day.value===goal)||ms-previous<1000/(over?55:31)))return
   const dt=previous?Math.min(.09,(ms-previous)/1000):0
   previous=ms
   if(!quiet)uniforms.time.value+=dt
   const t=uniforms.time.value
   const k=Math.min(1,dt*6)
   alpha=quiet?0:alpha+(Number(over)-alpha)*k
   uniforms.aim.value.lerp(target.set(x*alpha,y*alpha),k)
   uniforms.day.value=quiet?goal:T.MathUtils.clamp(goal,uniforms.day.value-dt,uniforms.day.value+dt)
   uniforms.wave.value=quiet?10:uniforms.wave.value+dt
   // Measure the strand in world space. Redistribute at equal distances so the
   // projected beads only get closer as they recede, including on narrow screens.
   for(let i=0;i<=steps;i++){
     const u=i/steps
     const z=2.1-5.3*u+.19*Math.cos(u*6.3+t*.55)+.21*alpha*Math.sin(u*6.3)
     const extent=(9-z)*Math.tan(Math.PI*33/360)
     points[i].set((u*1.615-.796)*extent*camera.aspect,
       (-.32+.68*u+.415*Math.sin(7.1*u+2.91+.12*Math.sin(t*.53))+.047*Math.sin(16*u+t*.72))*extent,z)
     if(i)arc[i]=arc[i-1]+points[i].distanceTo(points[i-1])
   }
   const spacing=arc[steps]/(count-1)
   let j=1
   for(let i=0;i<count;i++){
      const distance=i*spacing
      while(j<steps&&arc[j]<distance)j++
      p.lerpVectors(points[j-1],points[j],(distance-arc[j-1])/(arc[j]-arc[j-1]))
      const r=spacing*(.398-.052*i/count)*(1+.035*alpha)
      pose.quaternion.identity()
      pose.position.copy(p);pose.scale.setScalar(r);pose.updateMatrix()
      pearls.setMatrixAt(i,pose.matrix)
      if(i){
        dir.subVectors(p,prev)
        pose.position.lerp(prev,.5)
        pose.scale.set(.061,dir.length(),.061)
        pose.quaternion.setFromUnitVectors(up,dir.normalize())
        pose.updateMatrix();joints.setMatrixAt(i-1,pose.matrix)
      }
      prev.copy(p)
   }
   pearls.instanceMatrix.needsUpdate=true;joints.instanceMatrix.needsUpdate=true
   renderer.render(scene,camera);dirty=false
   if(!shown){shown=true;show(true)}
 }
 const enter=()=>{over=true;uniforms.wave.value=0}
 const move=(e:PointerEvent)=>{
   const rect=host.getBoundingClientRect()
   x=2*(e.clientX-rect.left)/rect.width-1;y=1-2*(e.clientY-rect.top)/rect.height
   host.style.setProperty('--pool-x',(50+x*50)+'%');host.style.setProperty('--pool-y',(50-y*50)+'%')
 }
 const leave=()=>{over=false}
 const size=new ResizeObserver(resize)
 const view=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;dirty=true})
 const lost=()=>{shown=false;show(false)}
 const restored=()=>{dirty=true}
 size.observe(el);view.observe(el)
 host.addEventListener('pointerenter',enter);host.addEventListener('pointermove',move);host.addEventListener('pointerleave',leave)
 host.addEventListener('focusin',enter);host.addEventListener('focusout',leave)
 el.addEventListener('webglcontextlost',lost);el.addEventListener('webglcontextrestored',restored)
 resize();raf=requestAnimationFrame(tick)
 return()=>{
   cancelAnimationFrame(raf);view.disconnect();size.disconnect()
   host.removeEventListener('pointerenter',enter);host.removeEventListener('pointermove',move);host.removeEventListener('pointerleave',leave)
   host.removeEventListener('focusin',enter);host.removeEventListener('focusout',leave)
   el.removeEventListener('webglcontextlost',lost);el.removeEventListener('webglcontextrestored',restored)
   pearls.dispose();joints.dispose();pearls.geometry.dispose();joints.geometry.dispose()
   mat.dispose();jointMat.dispose();renderer.dispose()
 }
}
