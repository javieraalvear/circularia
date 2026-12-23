/* Circularia: imágenes generativas de la marca, compartidas por la guía y la herramienta.
   FIELD  campo de píxeles que reacciona al puntero
   FILM   el símbolo plano visto a través de vidrio estriado
   SCAN   imagen con franjas estriadas (cada franja es un dato) y códigos encima */
const Materia=(()=>{
const SEQ=['#000000','#161616','#3A3A3A','#6F7D22','#A2CC00','#C8F400','#FAFF22'];
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const HEAD=`precision highp float;uniform vec2 R;uniform float T;uniform vec3 S[7];uniform vec3 P[10];
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 ramp(float v){v=clamp(v,0.,.9999)*6.;vec3 c=S[0];for(int i=0;i<6;i++)c=mix(c,S[i+1],clamp(v-float(i),0.,1.));return c;}
/* rastro del puntero: x, y (0 a 1) y fuerza */
float trail(vec2 u,float r){float s=0.;vec2 a=vec2(R.x/R.y,1.);for(int i=0;i<10;i++){vec2 d=(u-P[i].xy)*a;s+=P[i].z*exp(-dot(d,d)/(r*r));}return s;}
uniform vec3 ink;uniform float inkset;
#define INK mix(vec3(0.),ink,inkset)

`;
const FRAG={
/* cell: lado del píxel. form: 0 masa libre, 1 comparación izquierda a derecha, 2 portada con texto abajo a la izquierda */
FIELD:`uniform float cell,form,seed;
void main(){vec2 g=floor(gl_FragCoord.xy/cell),u=(g+.5)*cell/R;float asp=R.x/R.y;vec2 p=u*vec2(asp,1.);
 vec2 g3=floor(g/3.),u3=(g3*3.+1.5)*cell/R;if(form!=1.&&h21(g3+seed)<.16){u=u3;p=u*vec2(asp,1.);}
 vec2 w=vec2(fbm(p*2.+T*.05+seed),fbm(p*2.+5.-T*.04+seed));float v=smoothstep(.24,.76,fbm(p*vec2(2.1,1.7)+w*1.9+seed));
 float tr=trail(u,.13);tr=min(tr,1.);float ring=sin(tr*9.-T*3.)*.5+.5;
 if(form==1.){v=v*.5+.62*(1.-u.x)-.05;v+=tr*.45;gl_FragColor=vec4(ramp(v),1);return;}
 float m;
 if(form==0.)m=smoothstep(1.02,.42,abs(u.y-.5)*1.75+(.25-.25*u.x))*smoothstep(.42,.75,length(vec2(u.x*.8,(1.-u.y)*1.15)));
 else if(asp>1.)m=smoothstep(.44,.82,u.x+.34*max(0.,u.y-.5)+(fbm(p*3.)-.5)*.35)*smoothstep(.98,.84,u.y)*smoothstep(.02,.34,u.y);
 else m=smoothstep(.62,.8,u.y+(fbm(p*3.)-.5)*.2)*smoothstep(.97,.84,u.y);
 v=v*m+tr*(.35+.35*ring)*(form==2.?mix(.35,1.,smoothstep(0.,.5,m)):1.);
 gl_FragColor=vec4(mix(INK,ramp(v),smoothstep(.06,.24,v)),1);}`,
/* A: trazabilidad, transformación, impacto, flujo (0 a 1). reeds: estrías. fit: tamaño del símbolo */
FILM:`uniform sampler2D tex;uniform vec4 A;uniform float reeds,fit,seed;
void main(){vec2 u=gl_FragCoord.xy/R;float asp=R.x/R.y;vec2 q=(gl_FragCoord.xy-.5*R)/min(R.x,R.y);
 float n=reeds*max(1.,asp),x=u.x*n,i=floor(x),f=fract(x)-.5;
 float tr=min(trail(u,.22),1.);
 float bend=A.y*(1.+tr*1.5);
 /* la imagen se corta en franjas horizontales que se corren de lado, y cada estría repite un poco a la anterior */
 float row=floor((q.y+.5)*9.),h=h21(vec2(row,seed+3.));
 float slip=step(.42,h)*(h-.68)*bend*.62*(1.+.25*sin(T*.5+row*2.));
 float lens=f*bend*.75/n*max(1.,asp)+slip;
 float fr=(1.-A.x);vec2 j=(vec2(h21(gl_FragCoord.xy),h21(gl_FragCoord.yx+4.))-.5)*fr*fr*.42;
 vec2 s=q+vec2(lens,0.)+j;
 vec2 w=vec2(fbm(s*1.5+T*.06+seed),fbm(s*1.5+4.-T*.05+seed));float v=smoothstep(.22,.78,fbm(s*1.7+w*1.7+seed));
 v+=A.w*.45*exp(-pow((fract(T*.12)*2.6-1.3-s.y)*3.,2.));
 vec2 t=s/fit+.5;float k=0.;if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.)k=texture2D(tex,vec2(t.x,1.-t.y)).a;
 float d=mix(1.15,.42,A.z);
 vec3 a=ramp(.3+v*.7)*d,b=ramp(v*.34)*mix(.62,.25,A.z);
 vec3 c=fit>0.?mix(b,a,k):ramp(v)*d;
 c*=1.-.42*A.y*pow(abs(f)*2.,3.);c+=.13*A.y*smoothstep(.16,.0,abs(f+.27))*(.4+v);
 c=mix(c,vec3(dot(c,vec3(.33)))*.75+.1,fr*.72);
 gl_FragColor=vec4(c+(h21(gl_FragCoord.xy+3.)-.5)*.02,1);}`,
/* bars: largo de las seis franjas. photo: 1 usa la foto cargada */
SCAN:`uniform sampler2D tex;uniform float photo,pasp,rows,seed;uniform float bars[6];
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
/* pétalo o pliegue: forma suave con nervaduras y borde iluminado */
void leaf(inout vec3 c,vec2 p,vec2 o,float a,vec2 r,float soft,float sd,vec3 dk,vec3 md,vec3 lt){
 vec2 q=rot(a)*(p-o);q.x+=.16*sin(q.y*5.+sd)*r.x;q+=(vec2(fbm(q*3.+sd),fbm(q*3.+sd+9.))-.5)*.2;
 float e=length(q/r);float an=atan(q.x,q.y+r.y*1.1);
 float fo=sin(an*13.+sd*3.+fbm(q*4.+sd)*5.)*.5+.5;float li=smoothstep(-1.,1.,q.x/r.x*.8+q.y/r.y*.7);
 float v=.16+.5*li*fo+.34*li;vec3 k=mix(dk,md,smoothstep(.05,.6,v));k=mix(k,lt,smoothstep(.62,1.05,v));
 k=mix(k,lt,smoothstep(.82,.98,e)*.5*li);
 c*=1.-.5*smoothstep(1.45,.9,length((q+vec2(-.05,.07))/r));
 c=mix(c,k,smoothstep(1.+soft,1.-soft,e));}
vec3 src(vec2 u){
 if(photo>.5){float a=R.x/R.y;vec2 t=u-.5;if(a>pasp)t.y*=pasp/a;else t.x*=a/pasp;t+=.5;return texture2D(tex,vec2(t.x,1.-t.y)).rgb;}
 vec2 p=(u-.5)*vec2(R.x/R.y,1.);p+=.012*vec2(sin(T*.3+p.y*3.),cos(T*.26+p.x*3.));
 vec3 c=mix(vec3(.09,.09,.055),vec3(.62,.585,.545),smoothstep(-.35,.6,p.y+(fbm(p*1.3+seed)-.5)*.9));
 vec3 n=vec3(.012,.03,.13),m=vec3(.05,.22,.72),l=vec3(.36,.68,.98);
 leaf(c,p,vec2(-.62,.38),1.1,vec2(.3,.42),.6,2.,vec3(.1,.22,.42),vec3(.22,.45,.75),vec3(.5,.74,.95));
 leaf(c,p,vec2(-.08,.33),-.8,vec2(.13,.27),.45,5.,vec3(.24,.08,.03),vec3(.62,.27,.13),vec3(.85,.5,.33));
 leaf(c,p,vec2(.13,.36),.5,vec2(.07,.2),.5,7.,vec3(.06,.12,.03),vec3(.2,.33,.1),vec3(.42,.55,.22));
 leaf(c,p,vec2(-.02,-.35),.35,vec2(.035,.4),.35,8.,vec3(.03,.025,.015),vec3(.07,.06,.035),vec3(.15,.13,.08));
 leaf(c,p,vec2(-.38,-.2),-.5,vec2(.24,.3),.28,3.,n,m,l);
 leaf(c,p,vec2(.56,.2),-.25,vec2(.36,.34),.13,1.,n,m,l);
 leaf(c,p,vec2(.3,-.12),.75,vec2(.2,.4),.09,4.,n,m*1.1,l);
 leaf(c,p,vec2(.62,-.2),-.75,vec2(.25,.36),.07,6.,n*.8,m*.9,l*.95);
 return c;}
void main(){vec2 u=gl_FragCoord.xy/R;float tr=min(trail(u,.16),1.);vec3 c=src(u);
 float y=(1.-u.y)*rows,r=floor(y);float b=0.,off=(rows-6.)*.5;off=floor(off);
 for(int i=0;i<6;i++)if(r==float(i)+off)b=bars[i];
 b+=.05*tr*step(.001,b);
 if(u.x<b){float N=R.x/R.y*34.,x=u.x*N,f=fract(x),i=floor(x);
  /* la franja estira el borde de la imagen, estría por estría */
  float seg=step(b*(.25+.5*h21(vec2(r,seed+2.))),u.x);
  vec2 s=vec2(b-(1.-seg)*b*.45+f*.035,1.-(r+.12+fract(y)*.76)/rows);
  c=src(s)*mix(.62,1.22,f)*(.93+.07*sin(i*.7+T));c+=.05*smoothstep(.9,1.,f);
 }
 c+=(h21(gl_FragCoord.xy+fract(T))-.5)*.045;gl_FragColor=vec4(c,1);}`
};
const glc=document.createElement('canvas'),gl=glc.getContext('webgl',{antialias:false,preserveDrawingBuffer:true});
const prog={},texs=new Map();
function program(n){if(prog[n])return prog[n];const p=gl.createProgram();
 for(const[t,s]of[[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'],[gl.FRAGMENT_SHADER,HEAD+FRAG[n]]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))console.error(n,gl.getShaderInfoLog(h));gl.attachShader(p,h)}
 gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);const loc={};return prog[n]={p,u:k=>k in loc?loc[k]:loc[k]=gl.getUniformLocation(p,k)}}
if(gl){gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)}
function texture(src){let t=texs.get(src);if(!t){t=gl.createTexture();texs.set(src,t);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)}gl.bindTexture(gl.TEXTURE_2D,t)}
let markC=null;
function mark(){if(!markC){markC=document.createElement('canvas');markC.width=markC.height=1024;const x=markC.getContext('2d');const vb=document.querySelector('#m6').viewBox.baseVal.width||100;x.scale(1024/vb,1024/vb);document.querySelectorAll('#m6 path').forEach(q=>x.fill(new Path2D(q.getAttribute('d')),'evenodd'))}return markC}
const SEQF=SEQ.flatMap(rgb),none=new Float32Array(30);

/* o: uniformes. o.src: textura. o.cap: tope de píxeles. cell se da en px de pantalla */
function paint(c,n,t,o={}){const W=c.clientWidth,H=c.clientHeight;if(!W||!H)return;
 const k=Math.min(Math.min(devicePixelRatio||1,2),Math.sqrt((o.cap||6e5)/(W*H))),w=Math.round(W*k),h=Math.round(H*k);
 if(c.width!==w||c.height!==h){c.width=w;c.height=h}const x=c.getContext('2d');
 if(!gl||gl.isContextLost()){const g=x.createLinearGradient(0,h,w,0);['#000000','#3A3A3A','#A2CC00','#C8F400'].forEach((s,i)=>g.addColorStop(i/3,s));x.fillStyle=g;x.fillRect(0,0,w,h);return}
 if(glc.width<w||glc.height<h){glc.width=Math.max(glc.width,w);glc.height=Math.max(glc.height,h)}
 const p=program(n);gl.useProgram(p.p);gl.viewport(0,0,w,h);gl.uniform2f(p.u('R'),w,h);gl.uniform1f(p.u('T'),t);gl.uniform3fv(p.u('S[0]'),o.seq?o.seq.flatMap(rgb):SEQF);gl.uniform3fv(p.u('P[0]'),c._trail?c._trail():none);
 for(const[q,v]of Object.entries(o)){if(q==='src'||q==='cap'||q==='seq')continue;if(q==='bars')gl.uniform1fv(p.u('bars[0]'),v);else if(Array.isArray(v))gl['uniform'+v.length+'fv'](p.u(q),v);else gl.uniform1f(p.u(q),q==='cell'?v*k:v)}
 if(o.src)texture(o.src);gl.drawArrays(gl.TRIANGLES,0,3);x.drawImage(glc,0,glc.height-h,w,h,0,0,w,h)}

/* guarda los últimos puntos del puntero sobre el área y los deja apagarse */
function follow(area,c=area,onmove){const pts=[],out=new Float32Array(30);let head=0;
 const add=e=>{const b=c.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=1-(e.clientY-b.top)/b.height,l=pts[(head+9)%10];if(l&&Math.hypot(l.x-x,l.y-y)<.015){l.x=x;l.y=y;l.t=performance.now()}else{pts[head]={x,y,t:performance.now()};head=(head+1)%10}onmove&&onmove()};
 area.addEventListener('pointermove',add);area.addEventListener('pointerdown',add);
 c._trail=()=>{const n=performance.now();for(let i=0;i<10;i++){const p=pts[i],s=p?Math.max(0,1-(n-p.t)/1800):0;out.set(p?[p.x,p.y,s*s*.8]:[0,0,0],i*3)}return out}}

/* códigos sobre la imagen: grupos de tres filas, sacados del texto que se entrega */
function glyphs(c,t,text,seed=1){const x=c.getContext('2d'),k=c.width/c.clientWidth,W=c.clientWidth,H=c.clientHeight,fs=W<420?11:14,cw=fs*.95,ch=fs*1.24,nx=Math.floor(W/cw),ny=Math.floor(H/ch/3);
 const rnd=(a,b)=>{const s=Math.sin(a*127.1+b*311.7+seed*74.7)*43758.5453;return s-Math.floor(s)};const step=Math.floor(t*1.6);
 x.save();x.scale(k,k);x.font=`${fs}px 'Bai Jamjuree',sans-serif`;x.textBaseline='top';x.fillStyle='rgba(255,255,255,.94)';
 const tr=c._trail?c._trail():none;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;){const len=1+Math.floor(rnd(i,j)**2.2*7),age=Math.floor((step+rnd(i,j+50)*9)/9);let on=rnd(i+age*13,j+7)<.13;
  for(let q=0;q<30&&!on;q+=3)if(tr[q+2]>.25){const dx=tr[q]*W-i*cw,dy=(1-tr[q+1])*H-(j*3+1.5)*ch;on=dx*dx+dy*dy<3600&&rnd(i,j+step)<.6}
  if(on)for(let r=0;r<3;r++)for(let m=0;m<len&&i+m<nx;m++)x.fillText(text[Math.floor(rnd(i+m+age,j*3+r)*text.length)],(i+m)*cw+6,(j*3+r)*ch+6);
  i+=len+1+Math.floor(rnd(i+3,j)*3)}
 x.restore()}
return{paint,follow,glyphs,mark,ok:!!gl,SEQ}})();
