import { DoubleSide, ShaderMaterial, Vector2 } from 'three'

// Studio lighting for a nacreous, satin surface. All palette stops are in display RGB.
export function nacreMaterial(variant: number) {
  return new ShaderMaterial({
    side: DoubleSide, transparent:true,
    uniforms:{ colourway:{value:variant}, appear:{value:1}, time:{value:0}, day:{value:-1},cursor:{value:new Vector2()}, signalAge:{value:10},
      segment:{value:new Vector2(-1,-1)}, residue:{value:-1} },
    vertexShader:`
      attribute vec3 silk;
      varying vec3 vN, vP, vSilk;
      void main(){
        vSilk=silk;
        vN=normalize(normalMatrix*normal);
        vec4 view=modelViewMatrix*vec4(position,1.);
        vP=view.xyz;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      uniform float colourway, appear, time, day, signalAge;
      uniform vec2 cursor, segment;
      uniform float residue;
      varying vec3 vN, vP, vSilk;
      float shine(vec3 r,vec3 l,float e) { return pow(max(dot(r,normalize(l)),0.),e); }
      void main(){
        float path=vSilk.x, edge=abs(vSilk.y);
        float wave=appear*1.22-path;
        if(wave<0.) discard;
        vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);
        vec3 eye=vec3(0.,0.,1.);
        vec3 reflection=reflect(-eye,n);
        float rim=pow(1.-max(dot(n,eye),0.),2.5);
        float shineX=.4+.25*sin(time*.46)+.76*(cursor.x-.7);
        vec3 key=normalize(vec3(shineX,1.-cursor.y*.28,.73));
        float sun=max(.0,dot(n,key));
        float fill=max(.0,dot(n,normalize(vec3(-.9,.36,.37))));
        float ao=clamp(vSilk.z,.43,1.);
        float phase=.5+.5*sin(path*11.8+colourway*.8);
        vec3 shadow=mix(vec3(.025,.105,.16),vec3(.035,.15,.205),day);
        vec3 body=mix(mix(vec3(.52,.78,.86),vec3(.83,.92,.95),phase),
                      mix(vec3(.105,.405,.49),vec3(.28,.54,.63),phase),day);
        float diffuse=.16+.5*sun+.23*max(n.z,0.)+.21*fill;
        vec3 c=mix(shadow,body,diffuse)*(.46+.6*ao);
        float band=exp(-pow(abs(dot(reflection,normalize(vec3(shineX,.82,.24)))-.68)*9.,2.));
        c+=vec3(.83,.96,1.)*(.15*band+.51*shine(reflection,key,13.));
        c+=vec3(.31,.56,.66)*shine(reflection,vec3(-.97,-.18,.3),8.)*.54;
        c+=vec3(.64,.81,.87)*shine(reflection,vec3(.16,-.68,-.12),11.)*.54;
        c+=vec3(.71,.89,.95)*(.42*rim+.14*smoothstep(.79,.99,edge));
        c+=vec3(.24,.39,.41)*pow(sun,9.)*(1.-.48*day);
        float pulse=exp(-pow(abs(path-(signalAge-.48)*.79)*13.,2.));
        c+=vec3(.64,.98,1.)*(pulse*.92+exp(-wave*30.)*.93);
        c+=.006*sin(edge*90.)*sun;
        if(segment.x>=0.){
          float inside=smoothstep(segment.x-.002,segment.x,path)*(1.-smoothstep(segment.y,segment.y+.002,path));
          float spot=1.-smoothstep(.002,.006,abs(path-residue));
          vec3 amber=mix(vec3(.97,.56,.24),vec3(.84,.34,.07),day);
          vec3 lit=amber*(.54+.57*diffuse)+c*.28+vec3(.4,.26,.16)*spot;
          c=mix(c*mix(.74,.9,day),lit,inside);
        }
        gl_FragColor=vec4(c,smoothstep(0.,.018,wave));
      }`
  })
}
