/* Render from projects.js before app.js initializes the cinematic gallery. */
(function(){
  'use strict';
  const source=window.PORTFOLIO_PROJECTS;
  if(!Array.isArray(source))return; // The original four HTML cards remain as a fallback.
  function cleanLink(value){
    if(typeof value!=='string'||!value.trim())return '';
    try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)?url.href:'';}catch{return '';}
  }
  const projects=source.filter(p=>p&&typeof p.name==='string'&&p.name.trim()&&typeof p.description==='string'&&typeof p.image==='string'&&p.image.trim()).map(p=>({
    name:p.name.trim(),category:typeof p.category==='string'?p.category:'Project',description:p.description,
    resumeDescription:typeof p.resumeDescription==='string'&&p.resumeDescription.trim()?p.resumeDescription:p.description,
    image:p.image,technologies:Array.isArray(p.technologies)?p.technologies.filter(t=>typeof t==='string'&&t.trim()):[],
    highlights:Array.isArray(p.highlights)?p.highlights.filter(t=>typeof t==='string'&&t.trim()):[],
    live:cleanLink(p.live),github:cleanLink(p.github)
  }));
  if(source.length!==projects.length)console.warn('Invalid project entries were skipped. Check the name, description and image fields in projects.js.');
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  function link(cls,label,url){
    const a=el('a',cls,label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
  }
  const grid=document.querySelector('#project-grid');
  if(grid){
    const fragment=document.createDocumentFragment();
    projects.forEach(p=>{
      const article=el('article','project scene');
      article.projectHighlights=p.highlights;
      const shot=el('button','project-shot');shot.type='button';shot.setAttribute('aria-label','Enlarge '+p.name+' screenshot');
      const image=el('img');image.src=p.image;image.alt=p.name+' application screenshot';image.loading='lazy';
      image.addEventListener('error',()=>{shot.classList.add('image-unavailable');shot.disabled=true;image.hidden=true;shot.querySelector('.shot-label').textContent='Screenshot unavailable';});
      shot.append(image,el('span','shot-label','View screenshot ↗'));
      const info=el('div','project-info');
      info.append(el('p','category',p.category),el('h3',null,p.name),el('p','description',p.description));
      const tags=el('ul','tags');tags.setAttribute('aria-label','Technologies');
      p.technologies.forEach(t=>tags.append(el('li',null,t)));info.append(tags);
      {
        const links=el('div','project-links');
        const details=el('button','project-details','View details ↗');details.type='button';links.append(details);
        if(p.live){const a=link('project-link','Live demo ',p.live);a.append(el('span',null,'↗'));links.append(a);}
        if(p.github){const a=link('project-repo','GitHub ',p.github);a.append(el('span',null,'↗'));links.append(a);}
        info.append(links);
      }
      article.append(shot,info);fragment.append(article);
    });
    if(!projects.length)fragment.append(el('p','empty-projects','No projects are listed yet.'));
    grid.replaceChildren(fragment);
    const count=document.querySelector('#project-count');if(count)count.textContent=String(projects.length).padStart(2,'0');
  }
  const resume=document.querySelector('#resume-projects');
  if(resume){
    const fragment=document.createDocumentFragment();
    projects.forEach(p=>{
      const article=el('article','resume-project');article.append(el('h3',null,p.name));
      const description=el('p',null,p.resumeDescription+' ');
      if(p.live)description.append(link(null,'Demo',p.live));
      if(p.github){description.append(document.createTextNode(p.live?' · ':''),link(null,'GitHub',p.github));}
      article.append(description);
      if(p.technologies.length)article.append(el('p','resume-technologies','Technologies: '+p.technologies.join(', ')));
      fragment.append(article);
    });
    if(!projects.length)fragment.append(el('p',null,'No projects listed.'));
    resume.replaceChildren(fragment);
  }
})();
