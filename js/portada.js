/* Portada: sólido de vidrio (WebGL) y paso entre portada y herramienta */
(function(){
  const intro=document.getElementById('intro'), app=document.getElementById('app'), canvas=document.getElementById('introGlass');
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- vidrio ----
     A: trazabilidad, refracción, densidad, flujo de luz (0 a 1)
     B: giro x, giro y, zoom, intensidad del fondo.  O: desplazamiento x, y, largo del sólido */
  const FRAG=`precision highp float;uniform vec2 R;uniform float T;uniform vec4 A;uniform vec4 B;uniform vec3 O;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}

mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float L;
float map(vec3 p){float t=clamp((p.z+L)/(2.*L),0.,1.);float s=mix(1.,.2,pow(t,.9)),r=max(.07,s*pow(t,.8));
 vec2 q=p.xy-vec2(.16,.16)*t;q=rot(-1.2566*t)*q;vec2 d=abs(q)-(s-r);float e=length(max(d,0.))+min(max(d.x,d.y),0.)-r;
 vec2 w=vec2(e,abs(p.z)-L)+.05;return (min(max(w.x,w.y),0.)+length(max(w,0.))-.05)*.62;}
vec3 nor(vec3 p){vec2 e=vec2(.002,0);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
mat3 M;
float box(vec2 p,vec2 c,vec2 s,float b){vec2 d=abs(p-c)-s;return smoothstep(b,-b,max(d.x,d.y));}
vec3 env(vec3 d){float a=atan(d.x,-d.z),y=d.y;vec3 c=vec3(.004,.009,.007);
 c+=vec3(.93,1.,.96)*2.4*box(vec2(a,y),vec2(-1.35,.25),vec2(.13,.62),.05);
 c+=vec3(.0,.93,.53)*1.5*box(vec2(a,y),vec2(1.0,.1),vec2(.42,.5),.3);
 c+=vec3(.72,.95,.16)*1.3*box(vec2(a,y),vec2(2.3,.35),vec2(.12,.5),.1);
 c+=vec3(.0,.5,.42)*.9*box(vec2(a,y),vec2(-2.4,-.1),vec2(.5,.35),.35);
 c+=vec3(.0,.42,.26)*.75*box(vec2(a,y),vec2(.1,-.05),vec2(.3,.25),.45);
 c+=vec3(.8,1.,.9)*1.1*smoothstep(.72,.96,y);c+=vec3(0.,.25,.19)*smoothstep(-.3,-1.,y);return c;}
vec3 back(vec3 o,vec3 d){vec3 c=env(d);if(d.z<-.05){float t=(-2.6-o.z)/d.z;vec2 u=(o+d*t).xy;float f=exp(-dot(u,u)*.05);
  vec2 g=fract(u*4.)-.5;float v=fbm(floor(u*4.)*.13+T*.05);float r=.05+.2*smoothstep(.38,.72,v);
  c+=B.w*f*smoothstep(r,r-.05,length(g))*mix(vec3(.05,.2,.16),vec3(.1,.95,.6),smoothstep(.42,.7,v))*.8;}return c;}
void main(){vec2 u=(gl_FragCoord.xy-.5*R)/min(R.x,R.y*1.15)*2.;u-=O.xy;L=O.z;
 mat3 X=mat3(1,0,0,0,cos(B.x),-sin(B.x),0,sin(B.x),cos(B.x)),Y=mat3(cos(B.y),0,sin(B.y),0,1,0,-sin(B.y),0,cos(B.y));M=Y*X;
 vec3 ro=vec3(0,0,5.2),rd=normalize(vec3(u/B.z,-2.6));vec3 o=ro*M,d=rd*M;
 float tr=A.x,ior=mix(1.02,1.7,A.y);vec3 col=back(ro,rd)-env(rd);col*=smoothstep(-.95,.35,gl_FragCoord.y/R.y*2.-1.+max(0.,u.x*.25))*(1.-smoothstep(.72,.95,gl_FragCoord.y/R.y)*step(1.2,R.x/R.y));
 {vec2 v=gl_FragCoord.xy/R;col*=smoothstep(.56,.74,v.y+step(1.2,R.x/R.y)*max(0.,v.x-.42)*1.4);} /* sin puntos detrás del texto */
 float t=2.8;bool hit=false;for(int i=0;i<72;i++){float h=map(o+d*t);if(h<.0012){hit=true;break;}t+=h;if(t>8.)break;}
 if(hit){vec3 p=o+d*t,n=nor(p);float k=clamp((p.z+L)/(2.*L),0.,1.);
  float rough=(1.-tr);vec2 jj=vec2(h21(gl_FragCoord.xy),h21(gl_FragCoord.yx+3.7))-.5;vec3 nj=normalize(n+rough*rough*.55*vec3(jj,h21(gl_FragCoord.xy+9.)-.5));
  float fr=.04+.96*pow(1.-max(dot(-d,n),0.),5.);
  vec3 refl=env(M*reflect(d,nj));
  vec3 q=p,e=refract(d,nj,1./ior);float path=0.;q+=e*.03;
  vec3 xo=e;for(int b=0;b<2;b++){float s=0.;for(int i=0;i<36;i++){float h=-map(q+e*s);if(h<.0015)break;s+=max(h,.004);}q+=e*s;path+=s;vec3 m=-nor(q);xo=refract(e,m,ior);if(dot(xo,xo)>.01)break;e=reflect(e,m);q+=e*.03;xo=e;}
  vec3 w=M*xo,qq=M*q;float ds=.045*A.y;vec3 tr3=vec3(back(qq,normalize(w+vec3(ds,0,0))).r,back(qq,w).g,back(qq,normalize(w-vec3(ds,ds,0))).b);
  vec3 ab=mix(vec3(.5,.08,.2),vec3(3.6,.45,1.5),A.z);vec3 g=tr3*exp(-ab*path);
  g+=vec3(0.,.32,.2)*(1.-exp(-path*A.z*.9))*.55;
  float dif=.35+.65*max(dot(M*n,normalize(vec3(-.5,.7,.6))),0.);vec3 fog=vec3(.52,.57,.54)*dif*(.55+.25*fbm(p.xy*3.+p.z*2.));
  g=mix(g,fog,smoothstep(.0,1.,rough)*.9);
  col=mix(g,refl,fr*mix(1.,.35,rough))+refl*.05*tr;
  float ln=abs(fract(k*5.+.5)-.5)/5.;float px=smoothstep(.006,.001,ln)*step(.01,k)*step(k,.99);
  col+=px*mix(vec3(.5),vec3(.45,1.,.75),tr)*.42;
  float pl=fract(T*.13);float pu=exp(-pow((k-pl*1.3+.15)*16.,2.));col+=A.w*pu*vec3(.5,1.,.6)*(.35+fr)*1.1;
 }
 col=col/(1.+col*.28);col=pow(max(col,0.),vec3(.4545*1.06));col+=(h21(gl_FragCoord.xy+fract(T))-.5)*.012;gl_FragColor=vec4(max(col,vec3(.0275,.039,.035)),1);}`;
  const gl=canvas.getContext('webgl',{antialias:false});
  let uni=null, visible=true, raf=0, last=0, mx=0, my=0, sx=0, sy=0;

  function init(){
    const prog=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'],[gl.FRAGMENT_SHADER,FRAG]]){
      const sh=gl.createShader(type); gl.shaderSource(sh,src); gl.compileShader(sh); gl.attachShader(prog,sh);
    }
    gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const loc=gl.getAttribLocation(prog,'a');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    uni={}; for(const k of ['R','T','A','B','O']) uni[k]=gl.getUniformLocation(prog,k);
    return true;
  }
  function draw(t){
    const w=canvas.clientWidth, h=canvas.clientHeight; if(!w||!h) return;
    /* tope de píxeles para que sea fluido en equipos modestos */
    const k=Math.min(Math.min(devicePixelRatio||1,2), Math.sqrt(1.1e6/(w*h))), W=Math.round(w*k), H=Math.round(h*k);
    if(canvas.width!==W||canvas.height!==H){ canvas.width=W; canvas.height=H; }
    const wide=w>860;
    sx+=(mx-sx)*.04; sy+=(my-sy)*.04;
    gl.viewport(0,0,W,H);
    gl.uniform2f(uni.R,W,H); gl.uniform1f(uni.T,t);
    gl.uniform4f(uni.A,.97,.6,.34,.8);
    gl.uniform4f(uni.B,-.62+sy*.3+Math.sin(t*.21)*.08,.72+sx*.5+Math.sin(t*.16)*.16,wide?1.3:1.05,1);
    gl.uniform3f(uni.O,wide?.62:.12,wide?.12:.46,1.25);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function loop(now){
    raf=requestAnimationFrame(loop);
    if(document.hidden||!visible||now-last<30) return;
    last=now; draw(8+now/1000);
  }
  const ready=gl&&init();
  function start(){ if(!ready) return; draw(8+performance.now()/1000); if(!calm&&!raf) raf=requestAnimationFrame(loop); }
  function stop(){ cancelAnimationFrame(raf); raf=0; }
  if(ready){
    new IntersectionObserver(e=>{ visible=e[0].isIntersecting; }).observe(canvas);
    addEventListener('resize',()=>{ if(!intro.classList.contains('is-leaving')) draw(8+performance.now()/1000); });
    intro.addEventListener('pointermove',e=>{ mx=e.clientX/innerWidth-.5; my=e.clientY/innerHeight-.5; });
    canvas.addEventListener('webglcontextlost',stop);
  }else{
    /* sin WebGL: el símbolo plano ocupa el lugar del vidrio */
    canvas.outerHTML='<svg viewBox="0 0 100 100" aria-hidden="true" style="position:absolute;right:5vw;top:9vh;width:min(46vw,60vh);color:#00ED88"><use href="#m6"/></svg>';
  }

  /* ---- navegación ---- */
  function enter(){
    intro.classList.add('is-leaving'); app.inert=false; stop();
    const first=document.getElementById('inputNombre')||document.getElementById('appLogo');
    first.focus({preventScroll:true}); window.scrollTo(0,0);
  }
  function show(){
    intro.classList.remove('is-leaving'); intro.scrollTop=0; app.inert=true; start();
    document.getElementById('introStart').focus({preventScroll:true});
  }
  document.getElementById('introStart').addEventListener('click',enter);
  document.getElementById('introStart2').addEventListener('click',enter);
  document.getElementById('introMoreLink').addEventListener('click',e=>{
    e.preventDefault();
    document.getElementById('introMore').scrollIntoView({behavior:calm?'auto':'smooth'});
  });
  document.getElementById('appLogo').addEventListener('click',show);
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&!intro.classList.contains('is-leaving')) enter(); });
  app.inert=true; start();
})();
