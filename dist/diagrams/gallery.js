import { mountMemory } from './memory.js';
import { mountAssemblies } from './assemblies.js';
import { mountSearch } from './search.js';

const $ = selector => document.querySelector(selector);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const diagrams = {
  memory: {
    mount: mountMemory, duration:18, aspect:975/473, title:'A continuous thread of thought',
    description:'Three successive states, with part of each state carried forward.',
    source:'https://aithought.com/wp-content/uploads/2023/04/image-1.png', figure:'14',
    reading:'White circles mark items sustained in the focus of attention. Black circles mark displaced items or an incoming candidate. Follow the retained items down the original sequence. Notice that D leaves at the second update, while C remains.',
    phases:[
      {start:0,label:'State 1',tag:'CURRENT STATE',caption:'B, C, D, and E are sustained together in the focus of attention.',state:'BCDE'},
      {start:.18,label:'Recruit F',tag:'FIRST UPDATE',caption:'F is recruited. B is displaced, while C, D, and E carry into the next state.',state:'BCDE'},
      {start:.38,label:'State 2',tag:'THREE RETAINED',caption:'C, D, and E persist. F joins them to form the next four-item state.',state:'CDEF',entering:'F'},
      {start:.53,label:'Recruit G',tag:'SECOND UPDATE',caption:'The new context recruits G. This time D is displaced; C, E, and F persist.',state:'CDEF'},
      {start:.78,label:'State 3',tag:'CONTINUITY',caption:'C, E, F, and G form the next state. H is shown as the following candidate.',state:'CEFG',entering:'G'},
    ],
  },
  assemblies: {
    mount:mountAssemblies,duration:16,aspect:4002/1743,title:'A concept has many assemblies',
    description:'The original two-state brain illustration, with its distributed representations animated.',
    source:'https://aithought.com/wp-content/uploads/2022/03/11.-coactive-neural-assemblies-and-ensembles-in-working-memory-and-the-focus-of-attention-1.jpg',figure:'25',
    reading:'Each repeated lowercase letter marks an assembly belonging to the same concept. The animation highlights whole families across the brain. C, D, and E persist as B leaves and F joins. The two panels compare states; the assemblies do not travel between brains.',
    phases:[
      {start:0,label:'Current state',tag:'STATE t1',caption:'The distributed B, C, D, and E assemblies form four coactive ensembles.',state:'BCDE'},
      {start:.18,label:'Coactive ensembles',tag:'DISTRIBUTED ACTIVITY',caption:'Assemblies belonging to each concept remain coactive across multiple cortical locations.',state:'BCDE'},
      {start:.48,label:'B is displaced',tag:'PARTIAL REPLACEMENT',caption:'B becomes inactive in the next state. C, D, and E retain their representation.',state:'BCDE'},
      {start:.72,label:'F joins',tag:'STATE t2',caption:'F is recruited across its distributed assemblies. The new active set is C, D, E, and F.',state:'CDEF',entering:'F'},
    ],
  },
  search: {
    mount:mountSearch,duration:16,aspect:975/555,title:'Four concepts converge on the next',
    description:'Follow spreading activation through the original multiassociative search diagram.',
    source:'https://aithought.com/wp-content/uploads/2023/12/image-10.png',figure:'27',
    reading:'B, C, D, and E occupy the focus of attention. Their activation spreads into the cortical assembly field and jointly supports F. The return path recruits the F ensemble for the next update. A remains in the short-term store, outside the current focus.',
    phases:[
      {start:0,label:'Hold four concepts',tag:'FOCUS OF ATTENTION',caption:'B, C, D, and E are coactive. A remains outside the current focus of attention.',state:'BCDE'},
      {start:.18,label:'Spread activation',tag:'JOINT SEARCH',caption:'All four ensembles spread activation simultaneously into their associated cortical assemblies.',state:'BCDE'},
      {start:.48,label:'Converge on F',tag:'CONVERGENCE',caption:'Shared support converges on the distributed f assemblies in the cortical field.',state:'BCDE'},
      {start:.72,label:'Recruit the ensemble',tag:'NEXT UPDATE: F',caption:'The return signal recruits F as the next update. It is shown separately from the current four-item focus.',state:'BCDE'},
    ],
  },
};

let currentId = null;
let instance = null;
let elapsed = 0;
let running = !reducedMotion;
let speed = 1;
let original = false;
let runningBeforeOriginal = false;
let lastFrame = performance.now();
let phaseIndex = -1;
const timeText = seconds => `0:${String(Math.floor(seconds)).padStart(2,'0')}`;

function applyZoom() {
  if(!currentId)return;
  const viewport=$('#figure-scroll');
  const style=getComputedStyle(viewport);
  const availableWidth=viewport.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
  const availableHeight=Math.max(160,Math.min(450,innerHeight*.46));
  const fitWidth=Math.min(availableWidth,availableHeight*diagrams[currentId].aspect);
  $('#figure-stage').style.width=`${fitWidth*Number($('#zoom').value)}px`;
}

function updateControls() {
  $('#play span').textContent = running ? 'Pause' : 'Play';
  $('#play').setAttribute('aria-label',running?'Pause animation':'Play animation');
  $('#play-icon').innerHTML = running ? '<path d="M7 4v12M13 4v12"/>' : '<path d="m6 3 10 7-10 7Z" fill="currentColor" stroke="none"/>';
  $('#play').disabled = original;
  $('#timeline').disabled = original;
  $('#restart').disabled = original;
  $('#phase-navigation').querySelectorAll('button').forEach(button=>button.disabled=original);
  $('#original-toggle').textContent = original ? 'Show animation' : 'Show original';
  $('#original-toggle').setAttribute('aria-pressed',String(original));
  $('#original-message').hidden = !original;
  $('#figure-stage').classList.toggle('original',original);
}

function render() {
  const data=diagrams[currentId];
  const p=Math.max(0,Math.min(1,elapsed/data.duration));
  instance.render(p);
  $('#timeline').value=String(Math.round(p*1000));
  $('#time-label').textContent=`${timeText(elapsed)} / ${timeText(data.duration)}`;
  const next=data.phases.findLastIndex(phase=>p>=phase.start);
  if(next!==phaseIndex){
    phaseIndex=next;
    const phase=data.phases[next];
    $('#phase-tag').textContent=phase.tag;
    $('#phase-caption').textContent=phase.caption;
    $('#state-readout').innerHTML=[...phase.state].map(letter=>`<span${letter===phase.entering?' class="entering"':''}>${letter}</span>`).join('');
    $('#state-readout').setAttribute('aria-label',`Current focus of attention: ${[...phase.state].join(', ')}`);
    $('#phase-navigation').querySelectorAll('button').forEach((button,index)=>button.setAttribute('aria-current',String(index===next)));
  }
  $('#timeline').setAttribute('aria-valuetext',`${timeText(elapsed)}. ${data.phases[next].label}`);
}

function chooseDiagram(id,announce=false) {
  if(!diagrams[id])id='memory';
  if(id===currentId)return;
  instance?.destroy?.();
  if(original)running=runningBeforeOriginal;
  currentId=id;elapsed=0;phaseIndex=-1;original=false;
  const data=diagrams[id];
  $('#figure-stage').replaceChildren();
  $('#figure-stage').style.width='100%';
  $('#zoom').value='1';
  $('#figure-scroll').scrollLeft=0;$('#figure-scroll').scrollTop=0;
  instance=data.mount($('#figure-stage'));
  $('#diagram-title').textContent=data.title;
  $('#diagram-description').textContent=data.description;
  $('#reading-copy').textContent=data.reading;
  $('#source-link').href=data.source;
  $('#source-link').textContent=`Original illustration · Figure ${data.figure}`;
  $('#diagram-panel').setAttribute('aria-labelledby',`tab-${id}`);
  document.querySelectorAll('.diagram-tab').forEach(button=>{
    const chosen=button.dataset.diagram===id;
    button.setAttribute('aria-selected',String(chosen));button.tabIndex=chosen?0:-1;
  });
  $('#phase-navigation').innerHTML=data.phases.map((phase,index)=>`<button type="button" data-phase-index="${index}" aria-current="false">${phase.label}</button>`).join('');
  $('#phase-navigation').querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{
    const index=Number(button.dataset.phaseIndex);
    const start=data.phases[index].start;
    const end=data.phases[index+1]?.start??1;
    elapsed=(start+(end-start)*.40)*data.duration;running=false;
    updateControls();render();$('#announcer').textContent=data.phases[index].caption;
  }));
  history.replaceState(null,'',`#${id}`);
  applyZoom();updateControls();render();lastFrame=performance.now();
  if(announce)$('#announcer').textContent=data.title;
}

document.querySelectorAll('.diagram-tab').forEach((button,index)=>{
  button.addEventListener('click',()=>chooseDiagram(button.dataset.diagram,true));
  button.addEventListener('keydown',event=>{
    let next=index;
    if(event.key==='ArrowRight')next=(index+1)%3;
    else if(event.key==='ArrowLeft')next=(index+2)%3;
    else if(event.key==='Home')next=0;
    else if(event.key==='End')next=2;
    else return;
    event.preventDefault();const target=document.querySelectorAll('.diagram-tab')[next];
    chooseDiagram(target.dataset.diagram,true);target.focus();
  });
});
$('#play').addEventListener('click',()=>{running=!running;lastFrame=performance.now();updateControls();});
$('#restart').addEventListener('click',()=>{elapsed=0;render();lastFrame=performance.now();});
$('#timeline').addEventListener('input',event=>{running=false;elapsed=Number(event.target.value)/1000*diagrams[currentId].duration;updateControls();render();});
$('#speed').addEventListener('change',event=>{speed=Number(event.target.value);});
$('#zoom').addEventListener('change',applyZoom);
$('#original-toggle').addEventListener('click',()=>{
  original=!original;
  if(original){runningBeforeOriginal=running;running=false;}else{running=runningBeforeOriginal;lastFrame=performance.now();}
  updateControls();
});
$('#fullscreen').addEventListener('click',async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await $('#diagram-panel').requestFullscreen();}
  catch{$('#announcer').textContent='Fullscreen is unavailable in this browser. Use Zoom to inspect the diagram.';}
});
if(!document.documentElement.requestFullscreen)$('#fullscreen').hidden=true;
document.addEventListener('keydown',event=>{
  if(event.defaultPrevented||/INPUT|BUTTON|SELECT|TEXTAREA/.test(event.target.tagName)||original)return;
  if(event.code==='Space'){event.preventDefault();running=!running;lastFrame=performance.now();updateControls();}
});
document.addEventListener('visibilitychange',()=>{lastFrame=performance.now();});
document.addEventListener('fullscreenchange',applyZoom);
window.addEventListener('resize',applyZoom);
window.addEventListener('hashchange',()=>chooseDiagram(location.hash.slice(1)));

function frame(time){
  const dt=Math.min(.1,(time-lastFrame)/1000);lastFrame=time;
  if(running&&!original&&!document.hidden){elapsed=(elapsed+dt*speed)%diagrams[currentId].duration;render();}
  requestAnimationFrame(frame);
}
chooseDiagram(location.hash.slice(1)||'memory');
requestAnimationFrame(frame);
