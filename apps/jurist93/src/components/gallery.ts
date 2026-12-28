// One architectural bay. Coordinates are in metres, Y up, camera looking down +Z.
type Point = [number, number, number];
const {sin,cos,PI}=Math;
const spacing=4.85, bays=7;
const marble=0, bronze=1, onyx=2, limestone=3, floor=4;

function masonry(){
  const data:number[]=[];
  function quad(a:Point,b:Point,c:Point,d:Point,n:Point,m:number){
    for(const v of [a,b,c,a,c,d]) data.push(...v,...n,m);
  }
  function box(x:number,y:number,z:number,w:number,h:number,l:number,m:number){
    const a=x-w/2,b=x+w/2,i=z-l/2,j=z+l/2,k=y+h;
    quad([a,y,i],[b,y,i],[b,k,i],[a,k,i],[0,0,-1],m);
    quad([a,y,j],[b,y,j],[b,k,j],[a,k,j],[0,0,1],m);
    quad([a,y,i],[a,k,i],[a,k,j],[a,y,j],[-1,0,0],m);
    quad([b,y,i],[b,k,i],[b,k,j],[b,y,j],[1,0,0],m);
    quad([a,k,i],[a,k,j],[b,k,j],[b,k,i],[0,1,0],m);
    quad([a,y,i],[a,y,j],[b,y,j],[b,y,i],[0,-1,0],m);
  }
  function arch(inner:number,outer:number,z:number,length:number,m:number){
    const steps=96;
    for(let i=0;i<steps;i++){
      const a=i*PI/steps,b=(i+1)*PI/steps,t=(a+b)/2;
      const v=(u:number,r:number,d:number):Point=>[r*cos(u),5.72+r*sin(u),d];
      quad(v(a,inner,z),v(b,inner,z),v(b,outer,z),v(a,outer,z),[0,0,-1],m);
      quad(v(a,inner,z),v(b,inner,z),v(b,inner,z+length),v(a,inner,z+length),[-cos(t),-sin(t),0],m);
    }
  }
  for(const sign of [-1,1]){
    const x=sign*2.7;
    // Carved shafts with 24 concave flutes and narrow fillets in between.
    function drum(radius:number,y:number,top:number,m:number,fluted=false){
      const count=fluted?192:64;
      for(let i=0;i<count;i++){
        const point=(k:number,h:number):Point=>{
          const t=2*PI*k/count;
          const depth=fluted ? .043*Math.sqrt(Math.max(0,1-((k%8-4)/3.45)**2)):0;
          const r=radius-depth-(fluted ? .012*h:0);
          return [x+r*cos(t),h,r*sin(t)];
        };
        const a=point(i,y),b=point(i+1,y),dx=b[0]-a[0],dz=b[2]-a[2];
        const len=Math.hypot(dx,dz);
        quad(a,b,point(i+1,top),point(i,top),[dz/len,0,-dx/len],m);
      }
    }
    box(x,0,0,1.53,.29,1.53,onyx);
    box(x,.29,0,1.51,.045,1.51,bronze);
    box(x,.335,0,1.42,.09,1.42,limestone);
    drum(.675,.42,.55,marble);
    drum(.65,.55,.585,bronze);
    drum(.6,.58,4.98,marble,true);
    drum(.57,4.96,5.04,bronze);
    drum(.628,5.04,5.22,limestone);
    drum(.665,5.18,5.28,bronze);
    box(x,5.26,0,1.44,.23,1.44,limestone);
    for(let i=0;i<13;i++){
      const offset=(i-6)*.11;
      box(x+offset,5.35,-.73,.074,.11,.08,marble);
      box(x-sign*.73,5.35,offset,.08,.11,.074,marble);
    }
    box(x,5.48,0,1.55,.055,1.55,bronze);
    box(x,5.535,0,1.63,.19,1.63,marble);
    box(sign*3.1,5.72,spacing/2,1.7,3,spacing,onyx);
    box(sign*2.34,5.65,spacing/2,.27,.11,spacing,bronze);
    box(sign*4.25,0,spacing/2,.35,6.1,spacing,onyx);
    for(const y of [.15,.28,4.97,5.1])box(sign*4.03,y,spacing/2,.16,.05,spacing,bronze);
    box(sign*4.01,.36,spacing/2,.12,4.4,2.4,marble);
  }
  arch(2.15,3.54,-.74,1.48,marble);
  arch(2.14,2.22,-.78,.09,bronze);
  arch(2.26,2.39,-.84,.13,limestone);
  arch(2.4,2.43,-.86,.13,bronze);
  arch(2.45,2.81,-.8,.13,marble);
  arch(2.81,2.87,-.84,.12,bronze);
  arch(2.87,3.06,-.86,.15,limestone);
  arch(2.11,2.16,-.47,.085,bronze);
  arch(2.11,2.16,.39,.085,bronze);
  arch(2.96,3.1,0,spacing,onyx);
  box(0,8.58,0,8,.95,1.7,onyx);
  quad([-10,0,31.25],[10,0,31.25],[10,14,31.25],[-10,14,31.25],[0,0,-1],6);
  // The cutout stands on the optical axis beyond the last (z = 29.78) arch.
  // Position.xy carries UV here. The camera, depth test and floor use the
  // same projection for the statue as for the architecture.
  quad([0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,-1],5);
  quad([-6,0,-9],[6,0,-9],[6,0,40],[-6,0,40],[0,1,0],floor);
  return new Float32Array(data);
}

const vertex=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in float surface;
uniform vec3 eye;
uniform vec2 tilt;
uniform float aspect;
uniform float mirror;
out vec2 uv;
out vec3 world;
flat out vec3 N;
flat out float material;
void main(){
  // The vault and its trim end at the last pair of columns.
  world=position+vec3(0.,0.,float(gl_InstanceID)*4.85);
  if(gl_InstanceID==6)world.z=min(world.z,29.78);
  uv=vec2(position.x,1.-position.y);
  if(surface==5.){
    float size=min(5.36,aspect*12.3);
    world=vec3((position.x-.42)*size*(2./3.),(position.y-.009)*size,30.42);
  }
  N=normal;
  material=surface;
  vec3 v=world*vec3(1.,mirror,1.)-eye;
  v.yz=mat2(tilt.x,tilt.y,-tilt.y,tilt.x)*v.yz;
  gl_Position=vec4(1.46*v.x/aspect,1.46*v.y,1.002*v.z-.12,v.z);
}`;

const fragment=`#version 300 es
precision highp float;
in vec2 uv;
in vec3 world;
flat in vec3 N;
flat in float material;
uniform sampler2D grain, sculpture;
uniform float reveal, aspect;
uniform vec3 eye;
uniform float mirror;
out vec4 color;
float noiseAt(vec2 uv){return texture(grain,uv).r-.5;}
float line(float d,float width){
  float aa=max(fwidth(d),.0001);
  return 1.-smoothstep(width-aa*.45,width+aa*.65,abs(d));
}
void main(){
  if(material==6.){
    // Gilt dial engraved into the stone at the end of the gallery.
    float height=min(5.36,aspect*12.3);
    vec2 p=world.xy-vec2(0.,height*.93);
    float r=length(p);
    float a=atan(p.y,p.x);
    vec3 slate=vec3(.041,.079,.13)+.10*exp(-abs(p.x)*.42);
    float grainValue=noiseAt(world.xy*.014)+.45*noiseAt(world.xy*.14);
    float rays=.85+.06*cos(31.*a)+.024*sin(61.*a)+.06*noiseAt(vec2(a*.46,.5));
    float glow=exp(-r*r*.51)*rays;
    vec3 base=slate+vec3(1.,.61,.215)*glow*.90+grainValue*.061;
    float rim=line(r-1.42,.009)+line(r-1.57,.004);
    float ticks=line(fract(a*15.2789+.5)-.5,.045)*smoothstep(1.445,1.46,r)*(1.-smoothstep(1.53,1.54,r));
    base+=vec3(.99,.74,.38)*(rim+.8*ticks)*(.69+.22*sin(4.*a));
    base+=vec3(.38,.19,.05)*exp(-abs(world.y)*1.45);
    color=vec4(base,reveal);
    return;
  }
  if(material==5.){
    vec4 figure=texture(sculpture,uv);
    float alpha=smoothstep(.70,.97,figure.a)*reveal;
    // Subpixel chains need analytic coverage when seen through several bays.
    vec2 px=uv*vec2(1024.,1536.);
    float y=(px.y-354.)/200.;
    float x=abs(px.x-(px.x<819.?700.:938.));
    float thread=min(x,abs(x-70.*y));
    float chain=line(thread,1.95)*step(0.,y)*step(y,1.)*reveal;
    if(alpha<.005 && chain<.005) discard;
    vec3 ivory=mix(vec3(1.,.876,.63),figure.rgb,smoothstep(.03,.94,reveal));
    ivory=mix(ivory,vec3(.96,.69,.32),chain*(1.-alpha));
    alpha=max(alpha,chain);
    if(mirror<0.) ivory*=vec3(.62,.67,.76);
    color=vec4(ivory,alpha);
    return;
  }
  vec3 V=normalize(eye-world);
  vec2 tex=vec2(world.x+world.z*.8,world.y+world.z*.27);
  float fine=noiseAt(tex*.9), coarse=noiseAt(tex*.066);
  float stone=noiseAt(tex*.018)+.43*coarse+.26*fine;
  vec3 warm=vec3(1.,.68,.37);
  float distanceToEnd=max(30.-world.z,0.);
  if(material>3.5){
    vec2 uv=world.xz/vec2(1.38,1.1);
    vec2 edge=abs(fract(uv+.5)-.5);
    float seam=max(line(edge.x,.003),line(edge.y,.003));
    float brass=line(abs(world.x)-1.51,.021)+line(abs(world.x)-1.61,.008);
    float path=exp(-abs(world.x)*1.8);
    vec3 pavement=vec3(.09,.125,.17)+stone*.09+fine*.045;
    pavement+=warm*(brass*.75+path*(.44+stone*.28));
    pavement*=1.-seam*.53;
    float shadow=length((world.xz-vec2(-.15,30.4))*vec2(.88,2.4));
    pavement*=1.-.91*reveal*(1.-smoothstep(.42,1.28,shadow));
    color=vec4(pavement,clamp(.65+.13*stone+.1*fine+.23*seam-.25*path+.18*brass,.25,.98));
    return;
  }
  vec3 L=normalize(vec3(-world.x,2.-world.y,7.));
  float side=max(dot(N,normalize(vec3(.94,.26,.38))),0.);
  float rim=max(dot(N,L),0.);
  float grazing=pow(max(0.,1.-abs(dot(N,V))),3.);
  float shine=pow(max(dot(N,normalize(V+L)),0.),18.);
  float bounce=exp(-distanceToEnd*.079);
  float shade=.68+.32*smoothstep(.0,1.,world.y);
  float recess=1.-.36*exp(-abs(world.y-5.67)*2.8);
  vec3 base=vec3(.16,.208,.266)+vec3(.04,.04,.05)*N.y;
  base+=warm*(.06*side+.42*rim+.26*shine+.075*grazing);
  base+=warm*bounce*(.38+.54*rim+.27*grazing);
  base*=shade*recess*(.96+stone*.29);
  if(material==1.){
    base=(vec3(.41,.247,.111)+warm*(.32*side+.43*rim+.51*shine+.3*grazing+bounce*.6))*(.96+stone*.13);
  }else if(material==2.)base*=.49;
  else if(material==3.)base*=1.24;
  if(world.y>5.72 && material==0. && N.z<-.9){
    vec2 pos=world.xy-vec2(0.,5.72);
    float wedge=atan(pos.y,pos.x)*8.276;
    base*=1.-.54*line(fract(wedge+.5)-.5,.012);
  }
  float mist=pow(clamp((world.z-eye.z)/39.,0.,1.),2.);
  base=mix(base,vec3(1.,.79,.54),.44*mist);
  color=vec4(base,1.);
}`;

export function gallery(canvas:HTMLCanvasElement,onImageError:()=>void){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});
  if(!gl)return;
  const program=gl.createProgram();
  if(!program)return;
  for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
    const shader=gl.createShader(kind);
    if(!shader)return;
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  const mesh=masonry();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
  for(let i=0;i<3;i++){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,i===2?1:3,gl.FLOAT,false,28,i*12);
  }
  const grain=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,grain);
  const pixels=new Uint8Array(256*256);
  let seed=93;
  for(let i=0;i<pixels.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    pixels[i]=seed>>>24;
  }
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,pixels);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  const uniform=(name:string)=>gl.getUniformLocation(program,name);
  const eye=uniform('eye'), tilt=uniform('tilt'), mirror=uniform('mirror'), aspect=uniform('aspect');
  const sculpture=gl.createTexture();
  const reveal=uniform('reveal');
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D,sculpture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.uniform1i(uniform('sculpture'),1);
  const image=new Image();
  image.decoding='async';
  image.onerror=onImageError;
  let loaded=false, last=0;
  gl.clearColor(1,.928,.808,1);
  gl.enable(gl.DEPTH_TEST);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  const count=mesh.length/7-18;
  const scene={
    resize(){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      const scale=Math.min(devicePixelRatio,Math.sqrt(2350000/(w*h)));
      if(canvas.width===Math.round(w*scale) && canvas.height===Math.round(h*scale)){
        gl.uniform1f(aspect,w/h);
        return;
      }
      canvas.width=Math.round(w*scale);
      canvas.height=Math.round(h*scale);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform1f(aspect,w/h);
    },
    draw(t:number){
      last=t;
      if(t>0 && !image.src)image.src=import.meta.env.BASE_URL+'assets/hall/themis.webp';
      const f=Math.min(1,Math.max(0,(t-.73)/.21));
      const show=f*f*(3-2*f);
      const angle=.329-.266*t+.035*show;
      gl.uniform1f(reveal,show);
      gl.uniform3f(eye,sin(t*PI*2)*.24,1.35+.47*sin(t*PI)+.17*show,-5.8+28.6*t-.72*show);
      gl.uniform2f(tilt,cos(angle),sin(angle));
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      // The mirrored bays are seen through the translucent inlaid floor.
      gl.uniform1f(mirror,-1);
      gl.drawArraysInstanced(gl.TRIANGLES,0,count,bays);
      gl.enable(gl.BLEND);
      if(loaded && show>0)gl.drawArrays(gl.TRIANGLES,count,12);
      gl.drawArrays(gl.TRIANGLES,count+12,6);
      gl.disable(gl.BLEND);
      gl.uniform1f(mirror,1);
      gl.drawArraysInstanced(gl.TRIANGLES,0,count,bays);
      if(loaded && show>0){
        gl.enable(gl.BLEND);
        gl.drawArrays(gl.TRIANGLES,count,12);
        gl.disable(gl.BLEND);
      }
    },
    dispose(){
      image.onload=image.onerror=null;
      gl.deleteTexture(sculpture);
      gl.deleteTexture(grain);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    }
  };
  image.onload=()=>{
    if(gl.isContextLost())return;
    gl.bindTexture(gl.TEXTURE_2D,sculpture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    gl.generateMipmap(gl.TEXTURE_2D);
    loaded=true;
    if(last>.73)scene.draw(last);
  };
  return scene;
}
