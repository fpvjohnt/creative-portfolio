'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const paths = {
  out:'M5 19 19 5M6 5h13v13', down:'M12 1v22M4 15l8 8 8-8', up:'M12 22V2M4 10l8-8 8 8',
  right:'M2 12h20M14 4l8 8-8 8',left:'M22 12H2M10 4l-8 8 8 8',menu:'M2 8h20M2 16h20',
  download:'M12 2v13m-5-5 5 5 5-5M3 15v5a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-5',
  close:'M5 5l14 14M5 19 19 5',play:'M4 3Q4 1 6 2L21 11Q23 12 21 13L6 22Q4 23 4 21Z'
};
function icons(){
  all('[data-i]').forEach(i => {
    const name=i.dataset.i;
    i.outerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" fill="'+(name==='play'?'currentColor':'none')+'"><path d="'+paths[name]+'"/></svg>';
  });
}
icons();
const menu=$('.menu'), nav=$('#nav');
function toggle(on){
  menu.setAttribute('aria-expanded',String(on));
  nav.classList.toggle('open',on);
  menu.querySelector('path').setAttribute('d',paths[on?'close':'menu']);
}
menu.onclick=e=>{toggle(!nav.classList.contains('open'));if(!e.detail&&nav.classList.contains('open'))nav.querySelector('a').focus()};
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))toggle(false)});
matchMedia('(max-width:760px)').onchange=()=>toggle(false);
const pictures=all('.cinema img'), thumbs=all('.strip button');
let scene=0;
function select(index){
  scene=(index+pictures.length)%pictures.length;
  pictures.forEach((picture,i)=>{
    picture.classList.toggle('active',scene===i);
    picture.setAttribute('aria-hidden',String(scene!==i));
    thumbs[i].setAttribute('aria-pressed',String(scene===i));
  });
}
thumbs.forEach((b,i)=>b.onclick=()=>select(i));
$('.prev').onclick=()=>select(scene-1);
$('.next').onclick=()=>select(scene+1);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}
  if($('dialog[open]')||window.scrollY>innerHeight*.5||e.altKey||e.ctrlKey||e.metaKey)return;
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    select(scene+(e.key==='ArrowLeft'?-1:1));
    if(thumbs.includes(document.activeElement))thumbs[scene].focus();
  }
});
let start;
$('.hero').addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
$('.hero').addEventListener('touchend',e=>{
  if(!start)return;
  const dx=e.changedTouches[0].clientX-start.clientX, dy=e.changedTouches[0].clientY-start.clientY;
  if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)select(scene+(dx<0?1:-1));
  start=null;
});
const reel=$('#reel'), video=$('video'), project=$('#project');
const movies = window.portfolioMovies || ['assets/films.mp4','assets/reel.mp4'];
const markers=all('[data-cue]'), highlights=$('#career'), title=$('#playing');
const labels=[...markers.map(b=>b.lastChild.textContent.trim()),'Career highlights'];
let careerMode=false;
function markScene(pos){
  const idx=careerMode?markers.length:markers.reduce((x,b,i)=>pos>=Number(b.dataset.cue)?i:x,0);
  if(title.textContent!==labels[idx])title.textContent=labels[idx];
  [...markers,highlights].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===idx)));
}
function playAt(sec,career=false){
  if(careerMode!==career||!video.getAttribute('src'))video.src=movies[Number(career)];
  careerMode=career;
  video.classList.toggle('career',career);
  video.setAttribute('aria-label',career?'Career and project highlights':labels.slice(0,-1).join(', ')+' by John Tapia');
  $('.credit').textContent=career?'John Tapia':'John Tapia / Runway';
  if(!reel.open)reel.showModal();
  video.currentTime=sec;
  markScene(sec);
  video.play().catch(()=>{});
}
markers.forEach(b=>b.onclick=()=>playAt(Number(b.dataset.cue)));
video.ontimeupdate=()=>markScene(video.currentTime);
highlights.onclick=()=>playAt(0,true);
$('#play').onclick=()=>playAt(0);
reel.addEventListener('close',()=>video.pause());
all('dialog').forEach(d=>{
  d.querySelector('.close').onclick=()=>d.close();
  d.addEventListener('click',e=>{if(e.target===d)d.close()});
});
const outcomes={
  uncertain:['Manual clip review','The camera moves forward and the reflections shift. I’ll have a specialist check the ring’s angle against the original frame before suggesting another generation.'],
  billing:['Billing review','I’ll flag the charge for a specialist to check against the generation record. Please keep your job ID handy and leave out payment details.'],
  failed:['Technical support','The job failed. Please share the job ID and approximate time so we can check the failure before you spend credits trying again.'],
  waiting:['Check job progress','The job is still processing. Keep this job open and avoid starting a duplicate. If it stays stuck, send the job ID so we can check the queue.'],
  missing:['Request evidence','I can’t verify motion from a still. Can you share the job ID and a short clip you’re comfortable sharing?'],
  clarify:['Clarify the mismatch','The ring appears to turn in the reviewed clip. Which moment looks frozen on your side? I’ll compare it with the saved output.'],
  prompt:['Offer prompt guidance','The prompt describes a still scene. If you choose to try another take, specify the motion directly, for example “The ring rotates slowly while the camera stays still.”'],
  escalate:['Escalate with the clip','The prompt asked for rotation, but the ring stayed still. I’ll flag the clip and prompt for a specialist to compare. Please keep the job ID.']
};
function route({job,prompt,motion,charge}){
  if(charge)return 'billing';
  if(job==='failed')return 'failed';
  if(job==='waiting')return 'waiting';
  if(job==='done'&&motion==='uncertain')return 'uncertain';
  if(job!=='done'||!['moves','still'].includes(motion))return 'missing';
  if(motion==='moves')return 'clarify';
  if(prompt==='static')return 'prompt';
  return 'escalate';
}
function initTriage(){
  $('.viewShot').onclick=()=>playAt(Number($('#orbit-cue').dataset.cue));
  const form=$('#triage');
  const render=()=>{
    const record=Object.fromEntries(new FormData(form));
    const [title,reply]=outcomes[route(record)];
    $('.result').innerHTML='<b>'+title+'</b>'+reply;
  };
  form.onchange=render;
  form.onreset=()=>{queueMicrotask(render);$('#checks').textContent=''};
  form.onsubmit=e=>e.preventDefault();
  render();
  $('#check').onclick=()=>{
    const tests=[
      ['done','clear','uncertain',false,'uncertain'],
      ['done','clear','still',false,'escalate'],['done','static','still',false,'prompt'],
      ['done','clear','moves',false,'clarify'],['done','static','unknown',false,'missing'],
      ['failed','static','still',false,'failed'],['waiting','clear','unknown',false,'waiting'],
      ['failed','clear','unknown',true,'billing'],['done','static','still',true,'billing']
    ];
    const passed=tests.filter(([job,prompt,motion,charge,expected])=>route({job,prompt,motion,charge})===expected);
    $('#checks').textContent=passed.length+' / '+tests.length+' sample cases passed. Checks cover job status, motion evidence, prompt clarity and billing priority.';
  };
}
function initMetrics(){
  const box=$('#duplicate');
  box.onchange=()=>{
    const rows=box.checked?[101,102,102,103]:[101,102,103];
    $('.events').textContent=rows.map(x=>'#'+x).join('   ·   ');
    $('.counts').textContent=rows.length+' event rows  /  '+new Set(rows).size+' unique tickets';
  };
  box.onchange();
}
all('[data-open]').forEach(button=>button.onclick=()=>{
  const key=button.dataset.open;
  $('.case').replaceChildren($('#'+key).content.cloneNode(true));
  icons();
  if(key==='frame')initTriage();
  if(key==='metrics')initMetrics();
  project.showModal();
  project.scrollTop=0;
});

