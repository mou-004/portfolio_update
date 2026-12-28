/* Lightweight 2D atmosphere and scroll-reactive motion. No external libraries. */
(function(){
 'use strict';
 const hero=document.querySelector('.hero'),canvas=document.querySelector('#atmosphere');
 const timeline=document.querySelector('.timeline'),routeRows=timeline?[...timeline.querySelectorAll('.timeline-row')]:[];
 const cards=[...document.querySelectorAll('.skill-card, .project')],count=document.querySelector('#project-count');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const finePointer=matchMedia('(hover: hover) and (pointer: fine)');
 const pauseButton=document.querySelector('#pause-motion');
 let canvasContext=null;try{canvasContext=canvas?.getContext('2d')||null;}catch{}
 let w=0,h=0,particles=[],atmosphereId=0,previousTime=0,scrollFrame=0,heroVisible=false;
 const clamp=(n,low=0,high=1)=>Math.min(high,Math.max(low,n));
 const motion=()=>!reduced.matches&&!document.body.classList.contains('motion-paused');
 function resizeAtmosphere(){
   if(!canvasContext||!canvas)return;
   const rect=canvas.getBoundingClientRect();w=rect.width;h=rect.height;
   if(!w||!h)return;
   const dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);canvasContext.setTransform(dpr,0,0,dpr,0,0);
   const n=Math.min(64,Math.max(24,Math.round(w/24)));particles=Array.from({length:n},()=>({x:Math.random()*w,y:Math.random()*h,r:.4+Math.random()*1.4,s:5+Math.random()*25,a:.12+Math.random()*.5,phase:Math.random()*Math.PI*2}));
 }
 function draw(time){
   atmosphereId=0;if(!motion()||!heroVisible||document.hidden||!canvasContext)return;
   const dt=previousTime?Math.min((time-previousTime)/1000,.05):.016;previousTime=time;
   canvasContext.clearRect(0,0,w,h);
   for(const p of particles){
     p.x+=p.s*dt;p.y-=p.s*.19*dt;
     if(p.x>w+4){p.x=-4;p.y=Math.random()*h;}
     if(p.y<-5)p.y=h+5;
     const alpha=p.a*(.65+.35*Math.sin(time*.001+p.phase));
     canvasContext.fillStyle='rgba(255,199,156,'+alpha+')';canvasContext.beginPath();canvasContext.arc(p.x,p.y,p.r,0,Math.PI*2);canvasContext.fill();
     if(p.r>1.3){canvasContext.fillRect(p.x-5,p.y,4,.5);}
   }
   atmosphereId=requestAnimationFrame(draw);
 }
 function syncAtmosphere(){
   if(motion()&&heroVisible&&!document.hidden&&canvasContext&&w&&h){if(!atmosphereId){previousTime=0;atmosphereId=requestAnimationFrame(draw);}}
   else {if(atmosphereId)cancelAnimationFrame(atmosphereId);atmosphereId=0;previousTime=0;if(canvasContext)canvasContext.clearRect(0,0,w,h);}
 }
 function updateScroll(){
   scrollFrame=0;
   if(hero){const rect=hero.getBoundingClientRect();heroVisible=rect.bottom>0&&rect.top<innerHeight;}
   syncAtmosphere();
   if(timeline){
     const rect=timeline.getBoundingClientRect(),point=innerHeight*.67;
     const amount=motion()?clamp((point-rect.top-12)/Math.max(1,rect.height-42)):1;
     timeline.style.setProperty('--route-progress',String(amount));
     routeRows.forEach(row=>row.classList.toggle('route-reached',!motion()||row.getBoundingClientRect().top<=point));
   }
 }
 function scheduleScroll(){if(!scrollFrame)scrollFrame=requestAnimationFrame(updateScroll);}
 function clearPointer(el){el.style.setProperty('--pointer-x','50%');el.style.setProperty('--pointer-y','50%');el.style.setProperty('--camera-x','0px');el.style.setProperty('--camera-y','0px');}
 if(hero){
   hero.addEventListener('pointermove',e=>{
     if(!motion()||!finePointer.matches)return;
     const rect=hero.getBoundingClientRect();if(!rect.width||!rect.height)return;
     hero.style.setProperty('--camera-x',((e.clientX-rect.left)/rect.width-.5)*-22+'px');
     hero.style.setProperty('--camera-y',((e.clientY-rect.top)/rect.height-.5)*-12+'px');
     hero.style.setProperty('--pointer-x',clamp((e.clientX-rect.left)/rect.width)*100+'%');
     hero.style.setProperty('--pointer-y',clamp((e.clientY-rect.top)/rect.height)*100+'%');
   },{passive:true});
   hero.addEventListener('pointerleave',()=>clearPointer(hero));
 }
 for(const card of cards){
   card.addEventListener('pointermove',e=>{
      if(!motion()||!finePointer.matches)return;const rect=card.getBoundingClientRect();if(!rect.width||!rect.height)return;
      card.style.setProperty('--pointer-x',clamp((e.clientX-rect.left)/rect.width)*100+'%');card.style.setProperty('--pointer-y',clamp((e.clientY-rect.top)/rect.height)*100+'%');
   },{passive:true});card.addEventListener('pointerleave',()=>clearPointer(card));
 }
 // Only animate the real project count, never fabricated experience statistics.
 let counterRaf=0,finalCount=count?.textContent||'',counterStarted=false;
 function finishCounter(){if(counterRaf)cancelAnimationFrame(counterRaf);counterRaf=0;if(count)count.textContent=finalCount;}
 function countUp(){
   if(counterStarted||!count)return;counterStarted=true;
   const n=parseInt(finalCount,10);if(!motion()||!Number.isFinite(n)||n<1)return;
   count.setAttribute('aria-label',n+' featured projects');let start=0;
   function frame(t){if(!motion()){finishCounter();return;}if(!start)start=t;const p=clamp((t-start)/650);count.textContent=String(Math.round(n*(1-Math.pow(1-p,3)))).padStart(2,'0');if(p<1)counterRaf=requestAnimationFrame(frame);else finishCounter();}
   counterRaf=requestAnimationFrame(frame);
 }
 if(count&&'IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){countUp();observer.disconnect();}},{threshold:.3});observer.observe(count);}
 function resetMotion(){if(!motion()){finishCounter();if(hero)clearPointer(hero);cards.forEach(clearPointer);}updateScroll();}
 pauseButton?.addEventListener('click',resetMotion);reduced.addEventListener?.('change',resetMotion);finePointer.addEventListener?.('change',()=>{if(!finePointer.matches){if(hero)clearPointer(hero);cards.forEach(clearPointer);}});
 addEventListener('scroll',scheduleScroll,{passive:true});
 addEventListener('resize',()=>{resizeAtmosphere();scheduleScroll();},{passive:true});
 document.addEventListener('visibilitychange',syncAtmosphere);
 resizeAtmosphere();updateScroll();
})();
