/* Search and filter the portfolio's real project cards. No network calls. */
(function(){
 'use strict';
 const grid=document.querySelector('#project-grid'),tools=document.querySelector('#explorer-tools');
 const search=document.querySelector('#project-search'),category=document.querySelector('#project-category');
 const count=document.querySelector('#explorer-count'),empty=document.querySelector('#explorer-empty');
 const clear=document.querySelector('#clear-project-search'),reset=document.querySelector('#reset-project-filter');
 if(!grid||!tools||!search||!category||!count||!empty||!clear||!reset)return;
 const cards=[...grid.querySelectorAll('.project')];
 const data=cards.map(card=>{
   const group=card.querySelector('.category').textContent.trim();
   const highlights=Array.isArray(card.projectHighlights)?card.projectHighlights:[];
   return {card,group,text:(card.querySelector('h3').textContent+' '+group+' '+card.querySelector('.description').textContent+' '+card.querySelector('.tags').textContent+' '+highlights.join(' ')).toLowerCase()};
 });
 [...new Set(['Gaming','Landing Page',...(window.PORTFOLIO_PROJECT_CATEGORIES||[]),...data.map(p=>p.group)])].sort((a,b)=>a.localeCompare(b)).forEach(group=>{const option=document.createElement('option');option.value=group;option.textContent=group;category.append(option);});
 function filter(){
   const words=search.value.toLowerCase().trim().split(/\s+/).filter(Boolean),selected=category.value;
   let matches=0;
   for(const p of data){const show=(!selected||p.group===selected)&&words.every(word=>p.text.includes(word));p.card.hidden=!show;if(show)matches++;}
   count.textContent=matches+' of '+data.length+' project'+(data.length===1?'':'s');
   empty.hidden=matches!==0;clear.hidden=!search.value;
 }
 search.addEventListener('input',filter);category.addEventListener('change',filter);
 clear.addEventListener('click',()=>{search.value='';filter();search.focus();});
 reset.addEventListener('click',()=>{search.value='';category.value='';filter();search.focus();});
 tools.hidden=false;filter();
})();
