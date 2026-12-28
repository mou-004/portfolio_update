'use strict';
const hero=document.querySelector('.hero');
const contact=document.querySelector('.contact');
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
const pauseButton=document.querySelector('#pause-motion');
const replayButton=document.querySelector('#replay-motion');
const motionLabel=pauseButton.querySelector('.motion-label');
const motionIcon=pauseButton.querySelector('.motion-icon');
const scenes=[...document.querySelectorAll('.scene')];
const sections=[...document.querySelectorAll('main section')];
const navLinks=[...document.querySelectorAll('nav a, .contact-link')];
const seams=[...document.querySelectorAll('.chapter-seam')];
const progress=document.querySelector('#progress');
let paused=reduced.matches;
let revealObserver,ambientObserver,raf=0,introTimer=0;
function stopIntro(){clearTimeout(introTimer);hero.classList.remove('play-intro');}
function revealScene(scene){scene.classList.add('seen');revealObserver?.unobserve(scene);}
function setupObservers(){
  revealObserver?.disconnect();ambientObserver?.disconnect();
  if(!('IntersectionObserver' in window)||paused){scenes.forEach(revealScene);hero.classList.add('in-view');return;}
  revealObserver=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting)revealScene(e.target);}}, {threshold:0,rootMargin:'0px 0px -5% 0px'});
  for(const scene of scenes){if(!scene.classList.contains('seen'))revealObserver.observe(scene);}
  ambientObserver=new IntersectionObserver(entries=>{for(const e of entries)e.target.classList.toggle('in-view',e.isIntersecting);},{threshold:0});
  ambientObserver.observe(hero);ambientObserver.observe(contact);
}
function setMotion(value){
 paused=value||reduced.matches;
 document.body.classList.toggle('motion-enabled',!paused);
 document.body.classList.toggle('motion-paused',paused);
 pauseButton.setAttribute('aria-pressed',String(paused));
 motionLabel.textContent=paused?'Resume motion':'Pause motion';
 motionIcon.textContent=paused?'▶':'Ⅱ';
 if(paused){stopIntro();hero.style.setProperty('--city','0px');hero.style.setProperty('--palms','0px');scenes.forEach(revealScene);} setupObservers();
}
function playIntro(scroll=false){
 if(reduced.matches)return;
 if(paused)setMotion(false);
 stopIntro();if(scroll)window.scrollTo({top:0,behavior:'instant'});
 void hero.offsetWidth;
 hero.classList.add('play-intro');
 introTimer=window.setTimeout(stopIntro,2700);
}
pauseButton.addEventListener('click',()=>setMotion(!paused));
replayButton.addEventListener('click',()=>playIntro(true));
reduced.addEventListener?.('change',()=>setMotion(reduced.matches));
function updateScroll(){
 raf=0;
 const height=document.documentElement.scrollHeight-innerHeight;
 progress.style.width=(height>0?Math.min(100,Math.max(0,scrollY/height*100)):0)+'%';
 const heroRect=hero.getBoundingClientRect();
 if(!paused&&heroRect.bottom>0){const y=Math.max(0,Math.min(-heroRect.top,hero.offsetHeight));hero.style.setProperty('--city',(y*.10)+'px');hero.style.setProperty('--palms',(y*.17)+'px');}
 if(!paused){for(const seam of seams){
   const top=seam.parentElement.getBoundingClientRect().top;
   const amount=Math.max(0,Math.min(1,(innerHeight*.94-top)/(innerHeight*.78)));
   seam.style.setProperty('--sweep',(-125+amount*230)+'%');
   seam.style.setProperty('--opacity',String(.15+Math.sin(amount*Math.PI)*.65));
   seam.style.setProperty('--offset',(amount*12)+'px');
 }}
 const current=sections.filter(s=>s.getBoundingClientRect().top<=innerHeight*.38).pop();
 for(const link of navLinks){if(link.hash==='#'+current?.id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');}
}
window.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(updateScroll);},{passive:true});
window.addEventListener('resize',()=>{if(!raf)raf=requestAnimationFrame(updateScroll);},{passive:true});
document.addEventListener('focusin',event=>{const scene=event.target.closest?.('.scene');if(scene)revealScene(scene);});
setMotion(reduced.matches);updateScroll();if(!paused&&!location.hash)playIntro();
// Accessible native project preview: retains navigation and all full-size original screenshots.
const dialog=document.querySelector('#project-preview');
let opener=null;
let galleryIndex=0;
const gallery=[...document.querySelectorAll('.project-shot')];
function displayProject(index){
 if(!gallery.length)return;
 galleryIndex=(index+gallery.length)%gallery.length;
 const button=gallery[galleryIndex],project=button.closest('.project'),img=button.querySelector('img');
 dialog.querySelector('#preview-title').textContent=project.querySelector('h3').textContent;
 const preview=dialog.querySelector('#preview-image');preview.src=img.src;preview.alt=img.alt;
 dialog.querySelector('#preview-description').textContent=project.querySelector('.description').textContent;
 const demo=project.querySelector('.project-link'),repo=project.querySelector('.project-repo');
 const demoButton=dialog.querySelector('#preview-demo'),repoButton=dialog.querySelector('#preview-repo');
 demoButton.hidden=!demo;repoButton.hidden=!repo;
 if(demo)demoButton.href=demo.href;else demoButton.removeAttribute('href');
 if(repo)repoButton.href=repo.href;else repoButton.removeAttribute('href');
 dialog.querySelector('#preview-category').textContent=project.querySelector('.category').textContent;
 const highlightList=dialog.querySelector('#preview-highlights');
 const highlights=Array.isArray(project.projectHighlights)?project.projectHighlights:[];
 highlightList.replaceChildren(...highlights.map(text=>{const li=document.createElement('li');li.textContent=text;return li;}));
 dialog.querySelector('#preview-highlights-panel').hidden=!highlights.length;
 const technologyList=dialog.querySelector('#preview-technologies');
 const technologies=[...project.querySelectorAll('.tags li')].map(li=>li.cloneNode(true));
 technologyList.replaceChildren(...technologies);
 dialog.querySelector('#preview-tech-panel').hidden=!technologies.length;
 dialog.querySelector('#previous-project').disabled=visibleGalleryIndexes().length<=1;
 dialog.querySelector('#next-project').disabled=visibleGalleryIndexes().length<=1;
}
function visibleGalleryIndexes(){return gallery.map((button,i)=>button.closest('.project').hidden?-1:i).filter(i=>i>=0);}
function moveGallery(direction){
 const indexes=visibleGalleryIndexes();if(!indexes.length)return;
 const place=indexes.indexOf(galleryIndex);
 displayProject(indexes[(Math.max(0,place)+direction+indexes.length)%indexes.length]);
}
function openProject(index,trigger){
 const button=gallery[index];if(!button)return;
 const img=button.querySelector('img');
 if(typeof dialog.showModal!=='function'){window.open(img.src,'_blank','noopener');return;}
 opener=trigger||button;displayProject(index);dialog.showModal();
}
gallery.forEach((button,index)=>{
 button.addEventListener('click',()=>{if(!button.disabled)openProject(index,button);});
 const detailButton=button.closest('.project').querySelector('.project-details');
 detailButton?.addEventListener('click',()=>openProject(index,detailButton));
});
dialog.querySelector('#previous-project').addEventListener('click',()=>moveGallery(-1));
dialog.querySelector('#next-project').addEventListener('click',()=>moveGallery(1));
dialog.addEventListener('keydown',e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();moveGallery(e.key==='ArrowLeft'?-1:1);}
});
dialog.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
dialog.addEventListener('close',()=>{opener?.focus();opener=null;});
// Clipboard API with a local-file fallback; status only shows success on success.
document.querySelector('#copy-email').addEventListener('click',async()=>{
 const email='halimaakthermou004@gmail.com',status=document.querySelector('#copy-status');
 let copied=false;
 try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(email);copied=true;}}catch{}
 if(!copied){const field=document.createElement('textarea');field.value=email;field.style.position='fixed';field.style.opacity='0';document.body.append(field);field.select();try{copied=document.execCommand('copy');}catch{}field.remove();}
 status.textContent=copied?'Email copied.':'Copy unavailable. You can select the email address above.';
});

// Film cuts for all section navigation. Native scrolling remains the default for
// reduced motion, unsupported browsers, modifier clicks and accessibility skips.
const cut=document.querySelector('#scene-cut');
const cutTitle=document.querySelector('#cut-title');
const chapterNames={home:'Halima Akther Mou',about:'About me',projects:'Selected work',skills:'Technical skills',education:'Education',contact:'Contact'};
const cutEase='cubic-bezier(.76,0,.24,1)';
let activeCut=null;
function closeCut(){
 if(activeCut){for(const animation of activeCut.animations)animation.cancel();}
 activeCut=null;cut.hidden=true;
}
function animateCut(state,element,frames,options){
 const animation=element.animate(frames,options);
 state.animations.push(animation);return animation.finished.catch(()=>null);
}
function moveToChapter(section,updateHash=true){
 if(updateHash&&location.hash!=='#'+section.id){
  try{history.pushState(null,'','#'+section.id);}catch{location.hash=section.id;}
 }
 section.scrollIntoView({behavior:'instant',block:'start'});
 updateScroll();
 // Make the newly visible content accessible immediately, even in a fast jump.
 const heading=section.querySelector('h1,h2');
 const head=heading?.closest('.scene');
 if(head)revealScene(head);
 return heading;
}
async function cinematicNavigate(section){
 closeCut();stopIntro();
 const current={animations:[]};activeCut=current;
 cutTitle.textContent=chapterNames[section.id];
 cut.setAttribute('data-scene',section.id==='contact'||section.id==='education'?'night':'sunset');
 cut.hidden=false;
 const city=cut.querySelector('.cut-world'),caption=cut.querySelector('.cut-content'),streak=cut.querySelector('.cut-streak');
 const from='polygon(0 0,-12% 0,-30% 100%,0 100%)';
 const full='polygon(0 0,112% 0,100% 100%,0 100%)';
 const away='polygon(112% 0,112% 0,100% 100%,100% 100%)';
 try{
  const cover=animateCut(current,cut,[{clipPath:from},{clipPath:full}],{duration:330,easing:cutEase,fill:'both'});
  animateCut(current,city,[{transform:'scale(1.12) translateX(-1%)',filter:'blur(3px)'},{transform:'scale(1.03) translateX(1%)',filter:'blur(0px)'}],{duration:820,easing:'ease-out',fill:'both'});
  animateCut(current,caption,[{opacity:0,transform:'translate(-25px,-50%)',filter:'blur(5px)'},{opacity:1,transform:'translate(0,-50%)',filter:'blur(0)'}],{duration:260,delay:120,easing:'ease-out',fill:'both'});
  animateCut(current,streak,[{transform:'translateX(-100%) rotate(-4deg)'},{transform:'translateX(90%) rotate(-4deg)'}],{duration:740,easing:'ease-in-out',fill:'both'});
  for(const bar of cut.querySelectorAll('.cut-letterbox'))animateCut(current,bar,[{transform:'scaleY(.25)'},{transform:'scaleY(1)'}],{duration:350,easing:cutEase,fill:'both'});
  await cover;
  if(activeCut!==current)return;
  const heading=moveToChapter(section);
  await animateCut(current,cut,[{clipPath:full},{clipPath:full,offset:.18},{clipPath:away}],{duration:460,easing:cutEase,fill:'both'});
  if(activeCut!==current)return;
  closeCut();
  heading?.focus({preventScroll:true});
 }catch(error){
  // Fail open: the navigation never depends on a successful animation.
  if(activeCut===current){closeCut();moveToChapter(section)?.focus({preventScroll:true});}
 }
}
document.addEventListener('click',event=>{
 const link=event.target.closest?.('a[href^="#"]');
 if(!link||link.classList.contains('skip-link')||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||paused||reduced.matches||typeof cut.animate!=='function')return;
 const section=sections.find(s=>'#'+s.id===link.getAttribute('href'));
 if(!section||section.id==='projects')return;
 event.preventDefault();
 cinematicNavigate(section);
});
pauseButton.addEventListener('click',()=>{if(paused)closeCut();});
reduced.addEventListener?.('change',()=>{if(reduced.matches)closeCut();});
window.addEventListener('popstate',closeCut);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&activeCut)closeCut();});
