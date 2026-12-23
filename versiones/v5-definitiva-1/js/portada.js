/* Portada: campo de píxeles que reacciona al puntero, y paso entre portada y herramienta */
(function(){
  const intro=document.getElementById('intro'), app=document.getElementById('app');
  const canvas=document.getElementById('introField'), slider=document.getElementById('introPx');
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible=true, raf=0, last=0;

  const draw=()=>Materia.paint(canvas,'FIELD',8+performance.now()/1000,{cell:+slider.value,form:2,seed:3.1,cap:5e5});
  function loop(now){
    raf=requestAnimationFrame(loop);
    if(document.hidden||!visible||now-last<30) return;
    last=now; draw();
  }
  function start(){ draw(); if(!calm&&!raf) raf=requestAnimationFrame(loop); }
  function stop(){ cancelAnimationFrame(raf); raf=0; }
  Materia.follow(canvas.parentNode,canvas,calm?draw:null);
  slider.addEventListener('input',draw);
  new IntersectionObserver(e=>{ visible=e[0].isIntersecting; }).observe(canvas);
  addEventListener('resize',()=>{ if(!intro.classList.contains('is-leaving')) draw(); });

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
