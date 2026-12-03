// Resume a training round without replaying rewards. Store data, never stored HTML.
let persistenceReady=false,restoringSession=false,lastFeedback=null,pendingOptions=null;
let expectedRaw=null,saveTimer=null,externalChange=false,restoredFromBackup=false;
const SESSION_MODES=['library','paper','cloze','rewrite','sprint','mix','type','term','gap','write','review'];
function validateSession(v){
 if(!v||typeof v!=='object'||v.version!==1||!SESSION_MODES.includes(v.mode))return null;
 if(!Array.isArray(v.ids)||v.ids.length>5||v.ids.some(id=>!BANK.some(c=>c.id===id))||new Set(v.ids).size!==v.ids.length)return null;
 if(!Number.isInteger(v.pos)||v.pos<0||v.pos>v.ids.length)return null;
 const d={version:1,mode:v.mode,ids:v.ids.slice(),pos:v.pos,inputs:{},topic:typeof v.topic==='string'?v.topic:'all',material:['all','basics','cases','writing'].includes(v.material)?v.material:'all',lesson:typeof v.lesson==='string'?v.lesson:'auto',unit:typeof v.unit==='string'?v.unit:'all',paperLesson:typeof v.paperLesson==='string'?v.paperLesson:null,lastLesson:typeof v.lastLesson==='string'?v.lastLesson:null};
 for(const k of ['roundXP','roundWins','roundMistakes','sprintMs','activeSeconds'])d[k]=Number.isFinite(v[k])&&v[k]>=0?Math.min(v[k],1e9):0;
 for(const k of ['answered','roundComplete','assisted','attempted','usedRecall','selectedTermMode','hintShown','sampleShown','recallDisabled','sprintRunning'])d[k]=!!v[k];
 for(const [id,value]of Object.entries(v.inputs||{}))if(/^(typing|writing|termAnswer|gap[0-9])$/.test(id)&&typeof value==='string')d.inputs[id]=value.slice(0,10000);
 const card=BANK.find(c=>c.id===d.ids[d.pos]);
 const allowed=card?.type==='term'?[card.answer,...card.wrong]:[];
 d.options=Array.isArray(v.options)&&v.options.length===4&&new Set(v.options).size===4&&v.options.every(x=>allowed.includes(x))?v.options.slice():null;
 d.selected=typeof v.selected==='string'&&allowed.includes(v.selected)?v.selected:null;
 if(v.feedback&&typeof v.feedback==='object'){
  const f=v.feedback;d.feedback={ok:!!f.ok,skipped:!!f.skipped,xp:Number.isFinite(f.xp)?Math.max(0,Math.min(f.xp,1e6)):0,title:String(f.title||'练习完成').slice(0,500),message:String(f.message||'').slice(0,6000)};
 }
 return d;
}
function snapshotSession(){
 const inputs={};document.querySelectorAll('#questionContent input,#questionContent textarea').forEach(el=>{if(el.id)inputs[el.id]=el.value;});
 const options=[...document.querySelectorAll('.option')].map(b=>b.dataset.answer);
 const selected=document.querySelector('.option.wrong')?.dataset.answer||(answered&&lastFeedback?.ok?current?.answer:null);
 return {version:1,mode,ids:queue.map(c=>c.id),pos,roundXP,roundWins,roundMistakes,roundComplete,answered,assisted,attempted,usedRecall,selectedTermMode,inputs,options,selected,feedback:lastFeedback,topic:$('#topic').value,material:$('#materialSource').value,lesson:$('#lessonChoice').value,unit:$('#knowledgeUnit').value,paperLesson:paperLesson?.id||null,lastLesson,hintShown:!!$('#hints .hint-box'),sampleShown:!!$('#sample .hint-box'),recallDisabled:!!$('#recall')?.disabled,sprintMs:sprintTime(),sprintRunning:!!sprintInterval,activeSeconds};
}
function saveStatus(message,failed=false){const el=$('#saveStatus');if(el){el.textContent=message;el.classList.toggle('save-warning',failed);}}
function conflictNotice(){
 externalChange=true;clearTimeout(saveTimer);saveStatus('另一标签页有新进度，请先同步',true);
 let banner=$('#syncNotice');if(!banner){banner=document.createElement('div');banner.id='syncNotice';banner.className='sync-notice';banner.setAttribute('role','status');banner.innerHTML='练习已在另一个标签页更新。为避免覆盖，这一页已暂停保存。<button id="loadLatest" class="secondary">同步并继续</button>';$('#arena').before(banner);$('#loadLatest').onclick=()=>location.reload();}
}
function persistState(){
 if(restoringSession||!persistenceReady||externalChange)return;
 clearTimeout(saveTimer);
 try{
  const existing=localStorage.getItem(KEY);
  if(existing!==expectedRaw){conflictNotice();return;}
  state.session=snapshotSession();state.savedAt=new Date().toISOString();
  const raw=JSON.stringify(state);
  // A previous successful write is a local recovery point if the main record is damaged.
  if(expectedRaw){try{const prev=JSON.parse(expectedRaw);validate(prev);localStorage.setItem(KEY+'-backup',expectedRaw);}catch{}}
  localStorage.setItem(KEY,raw);expectedRaw=raw;storageOK=true;
  saveStatus('已保存到本地 · '+new Date().toLocaleTimeString('zh-CN',{hour12:false}));
 }catch{storageOK=false;saveStatus('未能保存，请先导出记录',true);toast('本地保存失败，请导出练习记录备份');}
}
function scheduleSave(){if(!persistenceReady||restoringSession||externalChange)return;clearTimeout(saveTimer);saveStatus('正在保存…');saveTimer=setTimeout(()=>save(),200);}
function restoreTraining(v){
 const d=validateSession(v);if(!d)return false;
 restoringSession=true;
 try{
  stopSprint();mode=d.mode;queue=d.ids.map(id=>BANK.find(c=>c.id===id));pos=d.pos;
  roundXP=d.roundXP;roundWins=d.roundWins;roundMistakes=d.roundMistakes;roundComplete=d.roundComplete;lastLesson=d.lastLesson;
  $('#topic').value=d.topic;if(!$('#topic').value)$('#topic').value='all';$('#materialSource').value=d.material;syncLessonChoices();$('#lessonChoice').value=d.lesson;if(!$('#lessonChoice').value)$('#lessonChoice').value='auto';
  syncKnowledgeChoices();$('#knowledgeUnit').value=d.unit;if(!$('#knowledgeUnit').value)$('#knowledgeUnit').value='all';paperLesson=LESSONS.find(l=>l.id===d.paperLesson)||null;
  $('#knowledgeSelector').hidden=mode!=='library';$('#lessonSelector').hidden=mode!=='paper';$('#lessonHeading').textContent=paperLesson?.name||'同一素材，逐步脱离提示';$('#lessonFlow').textContent='照打 → 挖空 → '+(queue.some(c=>c.kind==='rewrite')?'重写 → ':'')+'快写';
  pendingOptions=d.options;render();
  if(pos>=queue.length||!queue.length)return true;
  if(d.selectedTermMode&&$('#termSwitch'))$('#termSwitch').click();
  for(const [id,value]of Object.entries(d.inputs)){const el=document.getElementById(id);if(el&&$('#questionContent').contains(el))el.value=value;}
  if(d.usedRecall&&$('#recall'))$('#recall').click();
  if(d.recallDisabled&&$('#recall'))$('#recall').disabled=true;
  if(d.hintShown&&$('#hint'))$('#hint').click();
  if(d.sampleShown&&$('#sampleButton'))$('#sampleButton').click();
  assisted=d.assisted;attempted=d.attempted;usedRecall=d.usedRecall;selectedTermMode=d.selectedTermMode;
  if(current.type==='type'){typeInput();activeSeconds=d.activeSeconds;lastInput=0;}
  if(current.type==='write')writeInput(false);
  sprintElapsedMs=d.sprintMs;sprintSegmentStart=0;answered=d.answered;
  if(answered){
   $$('#questionContent textarea,#questionContent input,#questionContent button').forEach(el=>el.disabled=true);
   if(current.type==='term'&&!d.selectedTermMode&&!d.feedback?.skipped)$$('.option').forEach(b=>{if(b.dataset.answer===current.answer)b.classList.add('correct');if(d.selected&&d.selected!==current.answer&&b.dataset.answer===d.selected)b.classList.add('wrong');});
   const f=d.feedback||{ok:false,title:'已恢复答题结果',message:'本题已记录，不会重复发放经验。',skipped:false,xp:0};feedback(f.ok,f.title,f.message,f.skipped,f.xp);track(100);
  }else{if(d.sprintRunning)startSprint();else refreshSprint();focusGame();}
  return true;
 }finally{restoringSession=false;}
}
document.addEventListener('input',e=>{if(e.target.closest('#questionContent'))scheduleSave();});
document.addEventListener('compositionend',()=>{if(persistenceReady)save();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&persistenceReady)save();});
addEventListener('pagehide',()=>{if(persistenceReady)save();});
addEventListener('beforeunload',()=>{if(persistenceReady)save();});
addEventListener('storage',e=>{
 if(!persistenceReady||e.key!==KEY)return;
 // Notifications may be delayed; compare the current record, not an older event value.
 try{if(localStorage.getItem(KEY)!==expectedRaw)conflictNotice();}catch{conflictNotice();}
});
