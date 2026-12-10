import { AssociativeModel, CONCEPTS, PRESETS } from './model.js';
import { BrainView } from './brain.js';
import { diagramAnatomy, ASSEMBLY_POSITIONS, ENSEMBLE_POSITIONS, LABEL_POSITIONS, CONVERGENCE_POSITION } from './brain-diagram.js';

const $ = (selector) => document.querySelector(selector);
const concepts = new Map(CONCEPTS.map((concept) => [concept.id, concept]));
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const initialPreset = PRESETS.find((preset) => preset.id === 'river') || PRESETS[0];
const model = new AssociativeModel(initialPreset.id);
let snapshot = model.getSnapshot();
let currentStart = [...snapshot.active];
let running = !reducedMotion;
let speed = 1;
let elapsed = 0;
let selected = null;
let mode = 'assemblies';
let phase = 'hold';
let pictures = true;
let brain = null;
let fallback = false;
let lastTime = performance.now();
let wasRunningBeforeDialog = false;
let focusBeforeDialog = null;
const duration = 8.8;
const phaseText = {
  hold: ['Holding the current state', 'The four ensembles remain coactive.'],
  spread: ['Spreading activation', 'All four concepts activate their associations.'],
  converge: ['Converging on an association', 'Combined support recruits the next ensemble.'],
  update: ['Updating working memory', 'Three concepts persist; one is replaced.'],
};

function word(id) { return concepts.get(id) || {id, label:id, emoji:'', color:'#ddd', tags:[]}; }
function wordMarkup(id, classes = '') {const c = word(id);return `<span class="${classes}" style="color:${c.color}">${escapeHtml(c.label)}</span>`;}
function selectConcept(id) {
  selected = selected === id ? null : id;
  brain?.setSelected(selected);
  const label = $('#scene-selection');
  label.hidden = !selected;
  if (selected) $('#selection-label').innerHTML = `${wordMarkup(selected)} <span style="color:#aaa">ensemble selected</span>`;
  document.querySelectorAll('.word-card').forEach((card) => {card.classList.toggle('is-selected', card.dataset.id === selected);card.setAttribute('aria-pressed', String(card.dataset.id === selected));});
  if (fallback) drawFallback();
}

function setupBrain() {
  try {
    brain = new BrainView($('#brain-viewport'), {concepts:CONCEPTS, onSelect:selectConcept, onError:showFallback});
    brain.setSnapshot(snapshot);
    brain.setMode(mode);
    brain.setPictures(pictures);
    brain.setAutoRotate(!reducedMotion);
    brain.setOpacity(0.3);
    if (fallback) { brain.destroy(); brain = null; drawFallback(); }
  } catch (error) {showFallback(error);}
  $('#loading').hidden = true;
}

function showFallback(error) {
  if (fallback) return;
  fallback = true;
  console.warn('Using the interactive 2D brain view:', error?.message || error);
  brain?.destroy();
  brain = null;
  $('#brain-viewport').replaceChildren();
  $('#fallback-note').hidden = false;
  $('#loading').hidden = true;
  $('#enter-brain').disabled = true;
  $('#rotation-toggle').disabled = true;
  $('#rotation-toggle').checked = false;
  $('.stage-caption span:last-child').textContent = 'Select a word to inspect its representation';
  drawFallback();
}

function drawFallback(progress = 0) {
  if (!fallback) return;
  const active = snapshot.active;
  const winner = snapshot.winner || snapshot.candidates[0]?.id;
  const target = CONVERGENCE_POSITION;
  let nodes = '';
  let paths = '';
  let labels = '';
  active.forEach((id, index) => {
    const c = word(id);
    const sharesInitial = active.some(other=>other!==id && word(other).label[0]===c.label[0]);
    const symbol = c.label.slice(0, sharesInitial ? 2 : 1).toLowerCase();
    const opacity = selected && selected !== id ? 0.16 : 1;
    const positions = mode === 'assemblies' ? ASSEMBLY_POSITIONS[index] : [ENSEMBLE_POSITIONS[index]];
    positions.forEach(([px,py], i) => {
      const r = mode === 'assemblies' ? 10.5 : 22;
      nodes += `<g data-concept="${id}" style="cursor:pointer" opacity="${opacity}"><title>${escapeHtml(c.label)} ${mode==='assemblies'?'assembly':'ensemble'}</title><circle cx="${px}" cy="${py}" r="${r+3}" fill="#090909" opacity=".45"/><circle cx="${px}" cy="${py}" r="${r}" fill="#e7e7e7" stroke="${selected===id?'#fff':'#999'}" stroke-width="${selected===id?2.4:1}"/><text x="${px}" y="${py+0.5}" fill="#161616" text-anchor="middle" dominant-baseline="central" font-size="${mode==='assemblies'?(sharesInitial?10:14):(sharesInitial?17:24)}">${escapeHtml(symbol)}</text></g>`;
      paths += `<path class="fallback-signal" d="M${px} ${py} Q${(px+target[0])/2+(i%2?20:-20)} ${(py+target[1])/2-28} ${target[0]} ${target[1]}" fill="none" stroke="#e0e0e0" stroke-opacity="${phase==='hold'?'.09':'.42'}" stroke-width="1" stroke-dasharray="3 6" stroke-dashoffset="${-progress*50}"/>`;
    });
    const [x,y] = mode === 'assemblies' ? LABEL_POSITIONS[index] : [positions[0][0],positions[0][1]+40];
    const width = Math.max(76, c.label.length*8.5+(pictures?42:24));
    labels += `<g class="diagram-word" role="button" tabindex="0" aria-label="Select ${escapeHtml(c.label)}" aria-pressed="${selected===id}" data-concept="${id}" style="cursor:pointer" opacity="${opacity}"><rect x="${x-width/2}" y="${y-15}" width="${width}" height="30" rx="5" fill="#111" fill-opacity=".94" stroke="${selected===id?'#eee':'#5f5f5f'}"/><text x="${x}" y="${y+6}" fill="${c.color}" text-anchor="middle" font-size="17">${pictures?escapeHtml(c.emoji)+' ':''}${escapeHtml(c.label)}</text></g>`;
  });
  const c=word(winner);
  $('#brain-viewport').innerHTML = `<svg class="fallback-svg" viewBox="40 0 800 740" aria-label="Lateral brain diagram with a cerebral hemisphere, temporal lobe, cerebellum, brainstem, and four distributed concept ensembles">${diagramAnatomy()}<g clip-path="url(#cortex-clip)">${paths}${nodes}</g>${labels}<circle class="fallback-winner" cx="${target[0]}" cy="${target[1]}" r="${phase==='converge'||phase==='update'?17:10}" fill="#ededed" opacity="${phase==='hold'?0.22:0.8}"/><text x="${target[0]}" y="${target[1]+31}" text-anchor="middle" fill="${c.color}" font-size="21">${escapeHtml(c.label)}</text></svg>`;
  const cortex=$('.fallback-cortex');if(cortex)cortex.style.opacity=String(0.48+0.52*Number($('#opacity').value));
  document.querySelectorAll('[data-concept]').forEach((node) => {node.addEventListener('click',()=>selectConcept(node.dataset.concept));node.addEventListener('keydown',(event)=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();selectConcept(node.dataset.concept);}});});
}

function renderState(announce = false) {
  snapshot = model.getSnapshot();
  const last = snapshot.history.at(-1);
  $('#state-number').textContent = `STATE ${String(snapshot.stateNumber).padStart(3,'0')}`;
  $('#active-words').innerHTML = snapshot.active.map((id,index) => {
    const c=word(id);const isNew=last?.added===id;
    return `<button class="word-card${isNew?' is-new':''}${selected===id?' is-selected':''}" data-id="${id}" aria-pressed="${selected===id}" title="Inspect the ${escapeHtml(c.label)} ensemble"><span class="word-line"><span class="word-picture" aria-hidden="true">${c.emoji}</span>${wordMarkup(id)}</span><span class="word-meta">${isNew?'Newly recruited':`Active ensemble ${index+1}`}</span></button>`;
  }).join('');
  $('#active-words').querySelectorAll('button').forEach((button)=>button.addEventListener('click',()=>selectConcept(button.dataset.id)));
  const candidates=snapshot.candidates.slice(0,3);
  $('#candidate-list').innerHTML = candidates.map((candidate,index)=>`<button class="candidate-row" data-id="${candidate.id}" aria-label="Inspect candidate ${escapeHtml(word(candidate.id).label)} with support ${candidate.score.toFixed(2)}"><span class="candidate-line">${wordMarkup(candidate.id,'candidate-word')}<span class="candidate-score">${index===0?'LEADING · ':''}${candidate.score.toFixed(2)}</span></span><span class="candidate-bar"><span style="width:${Math.max(2,Math.min(100,candidate.score*100))}%"></span></span></button>`).join('');
  $('#candidate-list').querySelectorAll('button').forEach((button)=>button.addEventListener('click',()=>selectConcept(button.dataset.id)));
  const best=candidates[0];
  const max=Math.max(...(best?.contributions||[]).map((c)=>c.value),0.01);
  $('#contribution-list').innerHTML=(best?.contributions||[]).map((contribution)=>`<div class="contribution-row">${wordMarkup(contribution.id)}<div class="contribution-bar"><span style="width:${contribution.value/max*100}%"></span></div><span class="mono">${contribution.value.toFixed(2)}</span></div>`).join('');
  renderHistory();
  brain?.setSnapshot(snapshot);
  if(selected&&!snapshot.active.includes(selected)&&selected!==snapshot.winner){selected=null;brain?.setSelected(null);$('#scene-selection').hidden=true;}
  if(fallback)drawFallback();
  if(announce){const added=last?.added;$('#announcer').textContent=`State ${snapshot.stateNumber}. ${snapshot.active.map((id)=>word(id).label).join(', ')}.${added?` ${word(added).label} entered working memory.`:''}`;}
  $('#transition-note').textContent=last?.added?`${word(last.added).label} enters. Three concepts persist.`:'Three concepts persist. One new concept enters.';
  updatePhase('hold');
}

function renderHistory() {
  const history=$('#state-history');
  history.innerHTML=snapshot.history.slice(-12).map((state,index,array)=>`<div class="history-state${index===array.length-1?' current':''}"><div class="history-state-label"><span>STATE ${String(state.stateNumber).padStart(3,'0')}</span><span>${state.added?'3 RETAINED':'INITIAL'}</span></div><div class="history-words">${state.active.map((id)=>wordMarkup(id,state.added===id?'entered':'')).join('')}</div></div>`).join('')+(snapshot.history.length<3?'<div class="empty-history">The next state grows from this one.</div>':'');
  history.scrollLeft=history.scrollWidth;
}

function updatePhase(next) {
  phase=next;
  $('#phase-title').textContent=phaseText[phase][0];
  $('#phase-description').textContent=phase==='converge'?`The four concepts jointly recruit “${word(snapshot.winner).label}”.`:phase==='update'?`“${word(snapshot.dropId).label}” fades as “${word(snapshot.winner).label}” enters.`:phaseText[phase][1];
  document.querySelectorAll('[data-phase]').forEach((el)=>el.classList.toggle('current',el.dataset.phase===phase));
  document.querySelectorAll('.word-card').forEach((el)=>el.classList.toggle('is-leaving',phase==='update'&&el.dataset.id===snapshot.dropId));
}

function step() {model.step();elapsed=0;renderState(true);}
function updatePlay() {
  const button=$('#play-button');
  button.querySelector('span').textContent=running?'Pause':'Play';
  button.setAttribute('aria-label',running?'Pause simulation':'Play simulation');
  button.querySelector('svg').innerHTML=running?'<path d="M5 3v10M11 3v10"/>':'<path d="m5 3 8 5-8 5Z" fill="currentColor" stroke="none"/>';
}
function togglePlay(){running=!running;lastTime=performance.now();updatePlay();}
function setMode(next){mode=next;brain?.setMode(mode);$('#assemblies-button').classList.toggle('selected',mode==='assemblies');$('#ensembles-button').classList.toggle('selected',mode==='ensembles');$('#assemblies-button').setAttribute('aria-pressed',String(mode==='assemblies'));$('#ensembles-button').setAttribute('aria-pressed',String(mode==='ensembles'));$('#view-description').textContent=mode==='assemblies'?'One concept. Many distributed assemblies.':'The same activity, viewed as whole concepts.';if(fallback)drawFallback();}

function openDialog(dialog){focusBeforeDialog=document.activeElement;wasRunningBeforeDialog=running;running=false;updatePlay();dialog.showModal();}
function closeDialog(dialog){dialog.close();}
document.querySelectorAll('dialog').forEach((dialog)=>{
  dialog.querySelector('.close-dialog').addEventListener('click',()=>closeDialog(dialog));
  dialog.addEventListener('close',()=>{running=wasRunningBeforeDialog;lastTime=performance.now();updatePlay();focusBeforeDialog?.focus();});
  dialog.addEventListener('click',(event)=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)closeDialog(dialog);}});
});

function setupContexts(){
  $('#preset-list').innerHTML=PRESETS.map((preset)=>`<button type="button" class="preset-button" data-preset="${preset.id}">${escapeHtml(preset.label)}<small>${preset.words.map((id)=>escapeHtml(word(id).label)).join(' · ')}</small></button>`).join('');
  const options=[...CONCEPTS].sort((a,b)=>a.label.localeCompare(b.label)).map((concept)=>`<option value="${concept.id}">${escapeHtml(concept.label)}</option>`).join('');
  $('#custom-words').innerHTML=Array.from({length:4},(_,index)=>`<label>Concept ${index+1}<select id="custom-word-${index}" required>${options}</select></label>`).join('');
  $('#preset-list').querySelectorAll('button').forEach((button)=>button.addEventListener('click',()=>{const preset=PRESETS.find((p)=>p.id===button.dataset.preset);setContextFields(preset.words);$('#preset-list').querySelectorAll('button').forEach((b)=>b.classList.toggle('selected',b===button));}));
  $('#custom-words').addEventListener('change',()=>{$('#preset-list').querySelectorAll('button').forEach((b)=>b.classList.remove('selected'));$('#context-error').textContent='';});
}
function setContextFields(ids){ids.forEach((id,index)=>{$(`#custom-word-${index}`).value=id;});$('#context-error').textContent='';}
$('#context-form').addEventListener('submit',(event)=>{
  event.preventDefault();
  const words=Array.from({length:4},(_,index)=>$(`#custom-word-${index}`).value);
  if(new Set(words).size!==4){$('#context-error').textContent='Choose four different concepts so each contributes to the search.';return;}
  try{model.setReplacement($('#replacement').value);model.setWords(words);currentStart=[...words];selected=null;brain?.setSelected(null);$('#scene-selection').hidden=true;elapsed=0;renderState(true);closeDialog($('#context-dialog'));}catch(error){$('#context-error').textContent=error.message;}
});

$('#play-button').addEventListener('click',togglePlay);
$('#next-button').addEventListener('click',()=>{running=false;updatePlay();step();});
$('#restart-button').addEventListener('click',()=>{model.setWords(currentStart);elapsed=0;selected=null;brain?.setSelected(null);$('#scene-selection').hidden=true;renderState(true);});
$('#assemblies-button').addEventListener('click',()=>setMode('assemblies'));
$('#ensembles-button').addEventListener('click',()=>setMode('ensembles'));
$('#speed').addEventListener('change',(event)=>{speed=Number(event.target.value);});
$('#pictures-toggle').addEventListener('change',(event)=>{pictures=event.target.checked;document.body.classList.toggle('no-pictures',!pictures);brain?.setPictures(pictures);if(fallback)drawFallback();});
$('#rotation-toggle').checked=!reducedMotion;
$('#rotation-toggle').addEventListener('change',(event)=>brain?.setAutoRotate(event.target.checked));
$('#opacity').addEventListener('input',(event)=>{brain?.setOpacity(Number(event.target.value));const cortex=$('.fallback-cortex');if(cortex)cortex.style.opacity=String(0.48+0.52*Number(event.target.value));});
$('#reset-view').addEventListener('click',()=>brain?.resetView());
$('#enter-brain').addEventListener('click',()=>{brain?.enterBrain();$('#rotation-toggle').checked=false;});
$('#clear-selection').addEventListener('click',()=>{if(selected)selectConcept(selected);});
$('#about-button').addEventListener('click',()=>openDialog($('#about-dialog')));
$('#context-button').addEventListener('click',()=>{setContextFields(snapshot.active);$('#replacement').value=snapshot.replacement||'adaptive';$('#preset-list').querySelectorAll('button').forEach((b)=>b.classList.remove('selected'));openDialog($('#context-dialog'));});
$('#fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if($('.app-shell').requestFullscreen)await $('.app-shell').requestFullscreen();}catch(error){console.warn('Fullscreen unavailable',error.message);}});
if(!document.documentElement.requestFullscreen)$('#fullscreen').hidden=true;
$('#export-button').addEventListener('click',()=>{
  const exportData={title:'Multiassociative Search',theory:'Jared Reser, Iterative Updating',source:'https://aithought.com',implementation:'Illustrative curated associative network; schematic neural locations.',exportedAt:new Date().toISOString(),replacement:snapshot.replacement,states:snapshot.history.map((state)=>({...state,words:state.active.map((id)=>word(id).label)})),next:snapshot.candidates.slice(0,6)};
  const url=URL.createObjectURL(new Blob([JSON.stringify(exportData,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='multiassociative-search-states.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
document.addEventListener('keydown',(event)=>{
  if(event.defaultPrevented||document.querySelector('dialog[open]')||/INPUT|SELECT|TEXTAREA|BUTTON/.test(event.target.tagName))return;
  if(event.code==='Space'){event.preventDefault();togglePlay();}
  if(event.key.toLowerCase()==='n'){running=false;updatePlay();step();}
  if(event.key.toLowerCase()==='r')brain?.resetView();
});
document.addEventListener('visibilitychange',()=>{lastTime=performance.now();});
window.addEventListener('resize',()=>brain?.resize());

let fallbackFrame=0;
function frame(time){
  const dt=Math.min((time-lastTime)/1000,0.08);lastTime=time;
  if(running&&!document.hidden){elapsed+=dt*speed;if(elapsed>=duration)step();}
  const p=elapsed/duration;
  let next='hold',start=0,end=.18;
  if(p>=.91){next='update';start=.91;end=1;}else if(p>=.68){next='converge';start=.68;end=.91;}else if(p>=.18){next='spread';start=.18;end=.68;}
  if(phase!==next)updatePhase(next);
  $('#cycle-progress').style.width=`${Math.min(100,p*100)}%`;
  try{brain?.animate(time/1000,next,(p-start)/(end-start));}catch(error){showFallback(error);}
  if(fallback&&time-fallbackFrame>100){
    fallbackFrame=time;
    document.querySelectorAll('.fallback-signal').forEach((path)=>{path.setAttribute('stroke-opacity',phase==='hold'?'.09':'.42');path.setAttribute('stroke-dashoffset',String(-(p-start)/(end-start)*50));});
    const winner=$('.fallback-winner');if(winner){winner.setAttribute('r',phase==='converge'||phase==='update'?'17':'10');winner.setAttribute('opacity',phase==='hold'?'.22':'.8');}
  }
  requestAnimationFrame(frame);
}

setupContexts();
renderState();
updatePlay();
setupBrain();
requestAnimationFrame(frame);

// Read-only diagnostics make the demonstration inspectable without granting control.
window.multiassociativeSearch={getSnapshot:()=>JSON.parse(JSON.stringify(snapshot)),getView:()=>({mode,phase,running,pictures,fallback,selected})};
