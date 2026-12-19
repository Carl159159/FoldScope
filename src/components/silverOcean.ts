// The surface, underwater shafts and filament sheets are evaluated in world coordinates.
// Each sheet has its own phase and depth, with a finite travelling pressure wave.
export const oceanVertex=`#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 uv=p; gl_Position=vec4(p*2.-1.,0.,1.);
}`
export const oceanFragment=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 result;
uniform vec2 screen, aim, origin;
uniform float time, day, age, signal, enter;
uniform bool portrait;
uniform float depth,power,rush;

float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float grain(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float sq(float x){return x*x;}
float exp2n(float x){return exp2(-x*x);}
float rays(float x,float t){
 float a=grain(vec2(x*5.5,t*.41));
 float b=grain(vec2(12.*x+a*2.,t*.56));
 float c=grain(vec2(63.*x+2.2*b,t*.68));
 return sq(.55*a+.31*b+.14*c);
}
float crests(vec2 u,float t){
 vec2 q=vec2(4.3,2.3)*u;
 float s=0.;
 for(int j=0;j<4;++j){
   q+=.42*vec2(cos(1.97*q.y+.64*t),sin(2.13*q.x-.55*t));
   float f=sin(q.x+sin(q.y+t*.23))+cos(q.y+t*.38);
   s+=.44*exp(-abs(f)*7.)+.08*sin(f*3.);
   q=mat2(1.26,-.79,.79,1.26)*q+vec2(4.2,1.5);
 }
 return s;
}
vec3 water(vec2 p,float t){
 float x=p.x,y=p.y;
 float sun=(portrait?.67:.775)+.042*sin(t*.24)+.065*(aim.x-.68);
 vec2 delta=vec2((x-sun)*screen.x/screen.y,y+.065);
 float distanceToSun=length(delta);
 float angle=atan(delta.x,delta.y)*.68;
 float lightfall=rays(angle+.033*sin(.38*t),t);
 float fade=exp(-1.95*distanceToSun);
 float beams=lightfall*fade*1.24;
 float fog=grain(vec2(3.3*x+.065*t,4.*y))*.11+grain(vec2(10.*x,7.*y-.046*t))*.06;
 float cloud=exp(-sq((x-.73)*2.)-sq((y-.48)*1.63));
 float plate=exp(-sq((x-.25)*3.)-sq((y-.43)*2.8));
 vec3 deep=mix(vec3(.028,.085,.127),vec3(.88,.927,.94),day);
 vec3 luminous=mix(vec3(.041,.161,.208),vec3(-.143,-.074,-.052),day);
 vec3 c=deep+luminous*(.19+.9*cloud+fog-.14*plate);
 c+=mix(vec3(.069,.177,.205),vec3(.10,.105,.12),day)*fade;
 c+=mix(vec3(.47,.645,.68),vec3(.26,.25,.22),day)*(beams+.42*exp(-distanceToSun*6.));
 // Undulating water viewed from below, projected into the distance.
 if(y<.45){
    float warp=grain(vec2(4.*x-.043*t,6.*y+.051*t))-.5;
    vec2 point=vec2(delta.x,.33)/(y+.18+warp*.045);
    float caustic=crests(point+vec2(.13*t+.21*warp,warp*.2),t);
    float mask=(1.-smoothstep(.016,.4,y))*(.10+.97*fade);
    c+=mix(vec3(.27,.48,.52),vec3(.19,.21,.21),day)*caustic*mask;
 }
 c+=mix(vec3(.021,.074,.084),vec3(.064,.07,.074),day)*exp(-distanceToSun*2.)*sin(1.8*angle+t*.32);
 return c;
}
float sheet(vec2 p,float t,float k,float push){
 float x=p.x;
 float f=x*7.4-.44*t+1.66*k;
 float slow=x*5.8+.36*t+k*1.32;
 float center=(portrait?.836:.832)+.057*k+.032*enter
   +.058*sin(slow)+.034*cos(1.55*f)+.014*sin(f*2.3+.21*t)
   -pow(max(x,0.),4.)*(.26+.095*sin(t*.32+k*2.));
 center+=push+(.032*aim.y-.012)*sin(x*4.+k);
 float fold=sin(x*6.1-.21*t+k*1.58+sin(slow)*.55);
 float width=.012+.106*abs(fold)+.025*sin(slow)*sin(slow);
 float z=(p.y-center)/width;
 if(abs(z)>2.9)return 0.;
 float tissue=exp2n(z*.92);
 float edge=(.55+.45*sin(f+.52*t))*exp2n((z-.82)*5.8)+.5*exp2n((z+.95)*7.);
 float thread=z*10.3+sin(z*4.+f)*.42+.55*cos(z*1.8+slow);
 float fine=1.-smoothstep(.16,.49,fwidth(thread));
 float filament=pow(max(0.,cos(6.283*thread)),6.)*fine;
 float silk=.18+.8*grain(vec2(1.63*x-t*.39+z*.42,thread*1.35));
 float fray=grain(vec2(x*22.-t*1.25,thread*1.8));
 float gleam=exp2n((z+.31-.42*sin(x*5.-t*.58))*4.);
 float spark=pow(max(0.,sin(thread*2.+f)*fray),6.);
 return (.055*tissue+.15*edge+.085*gleam+
  (.37*filament+.122*fray+.15*gleam)*silk*tissue+.85*spark*tissue)
  *(.72+.42*abs(fold)+.31*sin(f+z*.41));
}
void main(){
 vec2 p=vec2(uv.x,1.-uv.y);
 float below=smoothstep(0.,.92,depth);
 float abyss=smoothstep(.78,2.55,depth);
 p=.5+(p-.5)/(1.+rush*rush*.48);
 float t=time;
 float aspect=screen.x/screen.y;
 vec2 a=vec2(aspect,1.);
 vec2 o=(p-origin)*a;
 float r=length(o);
 float d=r-age*.43;
 float pressure=exp(-age*1.28)*exp2n(d*11.);
 float wave=sin(57.*d)*pressure;
 p+=.012*wave*o/(r+.001);
 vec2 m=(p-aim)*a;
 float push= .065*m.y*exp(-dot(m,m)*23.)+.013*wave;
 vec2 sky=p;
 sky.x+=below*(.22*sin(depth*2.3)-.18);
 sky.y+=min(.64,depth*.42);
 vec3 col=water(sky,t);
 vec3 ink=mix(vec3(.021,.072,.115),vec3(.912,.954,.972),day);
 float pool=exp(-dot((p-vec2(.20+.13*sin(depth*2.),.38))*vec2(2.65,1.65),
                     (p-vec2(.20+.13*sin(depth*2.),.38))*vec2(2.65,1.65)));
 col=mix(col,ink,below*(.41+.35*abyss));
 col+=below*pool*mix(vec3(.027,.116,.153),vec3(-.118,-.056,-.034),day);
 vec2 currents=p+vec2(depth*.069,.15*sin(depth*2.));
 currents.y+=below*(.135*sin(p.x*5.+depth*.98+.14*t)+.09);

 float threads=sheet(currents,t,0.,push)+.72*sheet(currents,t*.88,1.,push*.63)+.46*sheet(currents,t*.72,-1.,push*.84);
 if(depth>.01){
   vec2 farP=vec2(1.-p.x,.91-p.y+.07*sin(depth+.15*t)+.36);
   float west=exp2n((p.x-.07)*2.9);
   threads=threads*(1.-below*.59)+below*(.23+.64*west)*sheet(farP,t*.48,1.,push*.55);
   float caustic=exp2n((p.x+.36*p.y-.18-.08*sin(t*.23+depth))*4.);
   col+=mix(vec3(.042,.085,.096),vec3(-.041,-.028,-.015),day)*below*caustic;
 }
 float radiance=exp2n((p.x-.26-signal*.51)*8.)*exp2n((p.y-.48)*3.);
 vec3 silver=mix(vec3(.80,.977,1.),vec3(-.46,-.307,-.237),day);
 float strength=threads*(.74+day*.14+radiance+pressure*.7);
 col+=silver*strength;
 col+=vec3(.08,.143,.16)*(pressure*(.24+.4*wave)+radiance*.58);
 // Parallax layers of suspended fine matter.
 for(int j=1;j<=3;j++){
   float layer=float(j);
   vec2 g=(p-.5)*a*(layer*7.+3.)/(1.+rush*rush*layer*.63)+vec2(0.,depth*(.6+layer*.47))+vec2(.071*t+.09*sin(t*.31+p.y*7.+layer),.104*t)+aim*.15/layer;
   vec2 local=(p-aim)*a;
   g+=local*exp(-dot(local,local)*12.)*below*(.8+.6*layer);
   vec2 i=floor(g);
   float id=hash(i+layer);
   vec2 diff=fract(g)-(.13+.74*vec2(id,hash(i+4.1)));
   float intensity=(.48+.46*sin(t*.65+id*61.))*smoothstep(.63,.99,id);
   float dotRadius=max(.010,layer*9./screen.y);
   col+=silver*intensity*(exp(-dot(diff,diff)/sq(dotRadius))*.74+.045*exp(-dot(diff,diff)*95.));
 }
 float foot=smoothstep(.78,1.,p.y)*.93;
 col=mix(col,mix(vec3(.034,.097,.13),vec3(.924,.957,.971),day),foot);
 float head=(1.-smoothstep(.0,.18,p.y))*.54;
 col=mix(col,mix(vec3(.032,.105,.152),vec3(.964,.98,.986),day),head);
 // Local contrast for the two columns of the exhibit, including stacked layouts.
 vec3 shade=mix(vec3(.023,.075,.119),vec3(.946,.969,.976),day);
 float titleVeil=portrait ? .76*(1.-smoothstep(.16,.49,p.y)) :
     .44*exp2n((p.x-.18)*3.2)*exp2n((p.y-.54)*3.);
 vec2 tag=(p-(portrait?vec2(.825,.78):vec2(.882,.752)))*vec2(6.,8.4);
 float labelVeil=.63*exp(-dot(tag,tag));
 col=mix(col,shade,max(labelVeil,titleVeil)*(1.-below));
 float textZone=portrait ? smoothstep(.2,.7,p.y) : smoothstep(.32,.70,p.x);
 col=mix(col,ink,below*(.09+textZone*.43));
 // Faint suspended glints stay out of the text column.
 float shaft=exp2n((p.x+.34*p.y-.55+.05*sin(t*.25))*6.);
 col+=below*(1.-textZone)*shaft*mix(vec3(.026,.07,.088),vec3(-.036,-.017,-.01),day);
 float side=smoothstep(.18,.57,abs(p.x-.5));
 // Reserve contrast in the centre of reading pages while keeping the margins alive.
 float strengthScale=mix(.07+.47*power,.38+.62*power,side);
 col=mix(ink,col,mix(strengthScale,1.,smoothstep(.76,1.,power)));
 col+=rush*rush*vec3(.079,.14,.17);
 col+=(hash(gl_FragCoord.xy)-.5)*.009;
 result=vec4(col,1.);
}`
