/* Original photographic plates with user-controlled cinematic shot switching. */
(function(){
 'use strict';
 const hero=document.querySelector('.hero'),switcher=document.querySelector('#scene-switch');
 if(!hero||!switcher)return;
 const choices=[...switcher.querySelectorAll('[data-scene-choice]')];
 const allowed=new Set(['sunset','night']);let current='sunset';
 function selectScene(scene){
   if(!allowed.has(scene)||scene===current)return;
   current=scene;hero.dataset.scene=scene;
   for(const button of choices)button.setAttribute('aria-pressed',String(button.dataset.sceneChoice===scene));
 }
 choices.forEach(button=>button.addEventListener('click',()=>selectScene(button.dataset.sceneChoice)));
 switcher.addEventListener('keydown',e=>{
   if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
   e.preventDefault();const scene=current==='sunset'?'night':'sunset';selectScene(scene);
   choices.find(button=>button.dataset.sceneChoice===scene)?.focus();
 });
 // Preload the second plate without blocking the initial scene or content.
 const night=new Image();night.src='assets/coastal-night.webp';
 switcher.hidden=false;
})();
