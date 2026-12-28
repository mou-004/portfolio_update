(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const form=$('editor-form'),list=$('studio-list'),category=$('p-category'),preview=$('p-preview');
  let projects=Array.isArray(window.PORTFOLIO_PROJECTS)?structuredClone(window.PORTFOLIO_PROJECTS):[];
  const basic=['Gaming','Landing Page',...(window.PORTFOLIO_PROJECT_CATEGORIES||[])];
  let editing=-1,image='',dirty=false,busy=false,changedForm=false;
  const text=(id)=>$(id).value.trim();
  const node=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n};
  function categories(selected=''){
    const all=[...new Set([...basic,...projects.map(p=>p.category)].filter(Boolean))].sort((a,b)=>a.localeCompare(b));
    category.replaceChildren(new Option('Select category',''),...all.map(c=>new Option(c,c)),new Option('＋ Custom category','__custom'));
    category.value=selected;toggleCustom();
  }
  function toggleCustom(){const custom=category.value==='__custom';$('custom-group').hidden=!custom;$('p-custom').required=custom;}
  function showImage(value){image=value||'';preview.hidden=!image;if(image)preview.src=image;else preview.removeAttribute('src');}
  function reset(){form.reset();editing=-1;changedForm=false;showImage('');categories();$('form-title').textContent='Add a project';$('apply-project').textContent='Add project';}
  function render(){
    $('studio-count').textContent='('+projects.length+')';list.replaceChildren();
    projects.forEach((p,i)=>{
      const row=node('article','','project-row'),img=node('img'),copy=node('div'),actions=node('div','','row-actions');
      img.src=p.image;img.alt='';copy.append(node('h3',p.name),node('p',p.category)); 
      const edit=node('button','Edit'),remove=node('button','Remove');edit.type=remove.type='button';
      edit.addEventListener('click',()=>load(i));remove.addEventListener('click',()=>{if(!confirm('Remove '+p.name+' from the project list?'))return;projects.splice(i,1);dirty=true;reset();render();$('export-status').textContent='Project removed. Export to apply changes.';});
      actions.append(edit,remove);row.append(img,copy,actions);list.append(row);
    });
    if(!projects.length)list.append(node('p','No projects yet. Add your first one.'));
  }
  function load(i){
    if(changedForm&&!confirm('Discard the unfinished form?'))return;
    reset();editing=i;const p=projects[i];
    $('p-name').value=p.name||'';categories(p.category);
    $('p-description').value=p.description||'';$('p-tech').value=(p.technologies||[]).join(', ');
    $('p-live').value=p.live||'';$('p-github').value=p.github||'';$('p-highlights').value=(p.highlights||[]).join('\n');$('p-resume').value=p.resumeDescription||'';
    showImage(p.image);$('form-title').textContent='Edit project';$('apply-project').textContent='Update project';$('p-name').focus();
  }
  category.addEventListener('change',toggleCustom);
  form.addEventListener('input',()=>{changedForm=true;});
  $('p-file').addEventListener('change',async()=>{
    const file=$('p-file').files[0];if(!file)return;
    if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)||file.size>15*1024*1024){$('form-status').textContent='Please choose a supported image under 15 MB.';$('p-file').value='';return;}
    busy=true;$('apply-project').disabled=true;
    const url=URL.createObjectURL(file);
    try{
      const img=new Image();img.src=url;await img.decode();
      const ratio=Math.min(1,1280/img.naturalWidth,900/img.naturalHeight);
      const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
      showImage(canvas.toDataURL('image/webp',.83));changedForm=true;$('form-status').textContent='Screenshot ready.';
    }catch{$('form-status').textContent='Unable to read that screenshot. Choose another image.';}finally{URL.revokeObjectURL(url);busy=false;$('apply-project').disabled=false;}
  });
  const values=(v,sep)=>v.split(sep).map(x=>x.trim()).filter(Boolean);
  function web(v){if(!v)return '';const u=new URL(v);if(!['http:','https:'].includes(u.protocol))throw Error('Use a complete https:// link.');return u.href;}
  form.addEventListener('submit',e=>{
    e.preventDefault();if(busy)return;
    if(!image){$('form-status').textContent='Choose a project screenshot first.';return;}
    const group=category.value==='__custom'?text('p-custom'):category.value;
    if(!group||!text('p-name')||!text('p-description')){$('form-status').textContent='Name, category and description are required.';return;}
    try{
      const p={name:text('p-name'),category:group,description:text('p-description'),resumeDescription:text('p-resume')||text('p-description'),image,technologies:values(text('p-tech'),','),highlights:values(text('p-highlights'),/\r?\n/),live:web(text('p-live')),github:web(text('p-github'))};
      if(editing>=0)projects[editing]=p;else projects.push(p);dirty=true;reset();render();$('form-status').textContent='Project saved to the list. Export projects.js to apply it.';
    }catch(err){$('form-status').textContent=err.message;}
  });
  $('clear-editor').addEventListener('click',()=>{if(!changedForm||confirm('Discard the unfinished form?')){reset();$('form-status').textContent='';}});
  function exportText(){return 'window.PORTFOLIO_PROJECT_CATEGORIES = '+JSON.stringify([...new Set([...basic,...projects.map(p=>p.category)])],null,2)+';\nwindow.PORTFOLIO_PROJECTS = '+JSON.stringify(projects,null,2).replace(/</g,'\\u003c')+';\n';}
  function ready(){if(busy||changedForm){$('export-status').textContent='Add or update the current project before exporting.';return false;}return true;}
  $('download-projects').addEventListener('click',()=>{
    if(!ready())return;
    const url=URL.createObjectURL(new Blob([exportText()],{type:'text/javascript'})),a=node('a');a.href=url;a.download='projects.js';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);dirty=false;
    $('export-status').textContent='Download requested. Replace projects.js in your portfolio folder, then reload.';
  });
  if(typeof window.showSaveFilePicker==='function'){
    $('save-projects').hidden=false;
    $('save-projects').addEventListener('click',async()=>{
      if(!ready())return;
      try{const handle=await window.showSaveFilePicker({suggestedName:'projects.js',types:[{description:'JavaScript project data',accept:{'text/javascript':['.js']}}]});
      const writer=await handle.createWritable();await writer.write(exportText());await writer.close();dirty=false;$('export-status').textContent='Project list saved. Reload your portfolio.';}
      catch(e){if(e.name!=='AbortError')$('export-status').textContent='Direct save unavailable. Use Download projects.js instead.';}
    });
  }
  window.addEventListener('beforeunload',e=>{if(dirty||changedForm){e.preventDefault();e.returnValue='';}});
  categories();render();
})();
