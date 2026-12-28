/* Top-down camera: one car follows a winding, document-space road.
   The road is painted only for the visible viewport, not as one huge canvas. */
(() => {
  'use strict';
  const rail = document.getElementById('route-world');
  const canvas = document.getElementById('route-road');
  const car = document.getElementById('route-car');
  const sections = [...document.querySelectorAll('main > section')];
  if (!rail || !canvas || !car || !sections.length) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n,a,b) => Math.min(b, Math.max(a,n));
  const lerp = (a,b,t) => a+(b-a)*t;
  const disabled = () => reduced.matches || document.body.classList.contains('motion-paused');
  let w=0,h=0, top=0, lane=0, mid=0, amplitude=0, anchors=[], frame=0;
  let camera=0, position=0, target=0, angle=Math.PI, lastTime=0, lastTarget=0, direction=1;
  let texture = null, lastSpeed=0, initialized=false;
  function makeTexture(){
    const tile=document.createElement('canvas');tile.width=tile.height=48;
    const c=tile.getContext('2d'); c.fillStyle='#32213c';c.fillRect(0,0,48,48);
    let seed=289;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
    for(let i=0;i<350;i++){const x=rand()*48,y=rand()*48;c.fillStyle=rand()>.5?'#ffffff12':'#00000019';c.fillRect(x,y,1+rand(),1+rand());}
    return ctx.createPattern(tile,'repeat');
  }
  function roadX(y) {
    if(y<=anchors[0])return mid-amplitude;
    let i=0;
    while(i<anchors.length-2 && y>anchors[i+1])i++;
    const t=clamp((y-anchors[i])/(anchors[i+1]-anchors[i]),0,1);
    return mid+amplitude*(i%2?1:-1)*Math.cos(Math.PI*t);
  }
  function tangent(y){return (roadX(y+2)-roadX(y-2))/4}
  function targetPosition(){
    camera=window.scrollY+top;
    // The car advances through the real document and moves forward in the
    // camera frame across the opening and closing, with natural curve variation.
    const sway=Math.sin((camera-top)/440)*Math.min(72,h*.12);
    const safe=Math.min(60,h/3);
    return camera+clamp(h*.49+sway,safe,h-safe);
  }
  function measure(){
    const r=rail.getBoundingClientRect();w=r.width;h=r.height;top=r.top;
    if(w<1||h<1)return;
    lane=w<65?34:w<110?45:w<155?57:82;
    mid=w*.56;
    amplitude=Math.max(0,Math.min(w*.23,(w-lane)/2-6,mid-lane/2-4,w-mid-lane/2-4));
    const dpr=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    texture=makeTexture();
    anchors=[sections[0].getBoundingClientRect().top+window.scrollY];
    for(const section of sections){
      const r=section.getBoundingClientRect(), end=r.bottom+window.scrollY;
      const start=anchors[anchors.length-1], steps=Math.max(1,Math.round((end-start)/600));
      for(let j=1;j<=steps;j++)anchors.push(start+(end-start)*j/steps);
    }
    anchors.push(anchors[anchors.length-1]+Math.max(200,h));
    target=targetPosition();
    if(!initialized || Math.abs(position-target)>h*.43){position=target;lastTarget=target;angle=Math.atan2(direction*tangent(position),-direction);}
    initialized=true;
    render();
  }
  function trace(offset=0){
    ctx.beginPath();
    const from=camera-100,to=camera+h+100;
    // Continuous smooth path sampled from the exact same function used by the car.
    for(let y=from;y<=to;y+=5){
      const x=roadX(y)+offset;
      if(y===from)ctx.moveTo(x,y-camera);else ctx.lineTo(x,y-camera);
    }
  }
  function stroke(width,color,dash=[]){
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.setLineDash(dash);ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.setLineDash([]);
  }
  function render(){
    if(!w||!h||!anchors.length)return;
    ctx.clearRect(0,0,w,h);
    // Dim outer shoulder, road surface, realistic edge markings.
    trace();stroke(lane+19,'#06080caa');
    trace();stroke(lane+8,'#8b577c');
    trace();stroke(lane+4,'#101216');
    trace();stroke(lane,texture||'#32213c');
    for(const side of [1]){
      trace(side*(lane/2-4));stroke(1,'#ffb4a389');
    }
    // Dash phase derives from document position (never from an artificial timer).
    ctx.lineDashOffset=-(camera%60);
    trace(-lane/2+7);stroke(w<65?1:1.4,'#ffc790aa',[27,33]);
    ctx.lineDashOffset=0;
    // Street lamps anchor to the route and cast actual warm pools on bends.
    for(let y=Math.floor((camera-140)/210)*210;y<camera+h+140;y+=210){
      const x=roadX(y), ry=y-camera, edge=x+(lane/2+3);
      const g=ctx.createRadialGradient(edge,ry,1,edge,ry,w<65?28:64);
      g.addColorStop(0,'#ff80bc53');g.addColorStop(.55,'#d778ff25');g.addColorStop(1,'#d778ff00');
      ctx.fillStyle=g;ctx.fillRect(0,ry-72,w,144);
      ctx.fillStyle='#ffdeb0';ctx.beginPath();ctx.arc(edge,ry,w<65?1.2:2,0,Math.PI*2);ctx.fill();
    }
    const x=roadX(position),y=position-camera;
    car.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) translate(-50%,-50%) rotate('+angle.toFixed(4)+'rad)';
    car.style.opacity='1';
  }
  function stop(){if(frame)cancelAnimationFrame(frame);frame=lastTime=0;rail.classList.remove('braking')}
  function tick(time){
    frame=0;
    if(disabled()||document.hidden){stop();return}
    const dt=lastTime?clamp(time-lastTime,1,50):16.7;lastTime=time;
    const prior=position;
    // Spring-like easing creates acceleration/deceleration rather than a rigid translation.
    position=lerp(position,target,1-Math.exp(-dt/100));
    // Large navigation jumps reacquire the car inside the new visible scene.
    const safe=Math.min(45,h/3);
    if(position-camera<safe || position-camera>h-safe)position=clamp(position,camera+safe,camera+h-safe);
    const speed=Math.abs(position-prior)/dt;
    const desired=Math.atan2(direction*tangent(position),-direction);
    const turn=Math.atan2(Math.sin(desired-angle),Math.cos(desired-angle));
    angle+=turn*(1-Math.exp(-dt/85));
    rail.classList.toggle('braking',speed<lastSpeed-.02);
    lastSpeed=speed;
    if(Math.abs(target-position)<.4 && Math.abs(turn)<.015){position=target;angle=desired;render();stop();return;}
    render();frame=requestAnimationFrame(tick);
  }
  function update(){
    if(disabled()||document.hidden){stop();return;}
    target=targetPosition();
    if(Math.abs(target-lastTarget)>1.5)direction=target>lastTarget?1:-1;
    lastTarget=target;
    if(!frame)frame=requestAnimationFrame(tick);
  }
  measure();
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',measure,{passive:true});
  window.addEventListener('load',measure,{once:true});
  if('ResizeObserver' in window)new ResizeObserver(measure).observe(document.querySelector('main'));
  document.getElementById('pause-motion')?.addEventListener('click',()=>disabled()?stop():update());
  document.addEventListener('visibilitychange',()=>document.hidden?stop():update());
  if(reduced.addEventListener)reduced.addEventListener('change',()=>disabled()?stop():update());
  else reduced.addListener(()=>disabled()?stop():update());
})();
