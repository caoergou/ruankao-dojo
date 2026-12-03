'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const KEY='ruankao-dojo-v1';
const defaultState=()=>({version:1,xp:0,wins:0,combo:0,best:0,wrong:[],mastery:{},days:{},history:[],drafts:{},session:null,independentWriting:false,sound:false,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches});
let state=defaultState(), storageOK=true;
try{const raw=localStorage.getItem(KEY);expectedRaw=raw;if(raw)state=validate(JSON.parse(raw));}catch{storageOK=false;try{const backup=localStorage.getItem(KEY+'-backup');if(backup){state=validate(JSON.parse(backup));restoredFromBackup=true;}}catch{}}
function validate(v){if(!v||v.version!==1)throw Error('不支持的记录格式');const d=defaultState();for(const k of ['xp','wins','combo','best']){if(!Number.isSafeInteger(v[k])||v[k]<0||v[k]>1e9)throw Error('记录数值异常');d[k]=v[k];}d.wrong=Array.isArray(v.wrong)?[...new Set(v.wrong.filter(id=>BANK.some(c=>c.id===id)))]:[];for(const k of ['mastery','days','drafts']){if(v[k]&&typeof v[k]==='object'&&!Array.isArray(v[k]))for(const [a,b]of Object.entries(v[k])){if(k==='drafts'){if(BANK.some(c=>c.id===a)&&typeof b==='string')d.drafts[a]=b.slice(0,10000);}else if(/^[\w-]+$/.test(a)&&Number.isSafeInteger(b)&&b>=0)d[k][a]=b;}}d.history=Array.isArray(v.history)?v.history.slice(-500).filter(x=>x&&typeof x.id==='string'&&typeof x.answer==='string').map(x=>({id:x.id,answer:x.answer.slice(0,10000),ok:!!x.ok,at:String(x.at||''),xp:Number(x.xp)||0})):[];d.independentWriting=!!v.independentWriting;d.session=validateSession(v.session);d.sound=!!v.sound;d.motion=!!v.motion;return d;}
function save(){persistState();}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function dayKey(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[\s，。；、！？：,.!?:;“”‘’"'（）()【】\[\]—_\-＋+]/g,'');
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const TITLES={library:'知识点示例',paper:'论文专项',cloze:'段落挖空',rewrite:'开头续写',sprint:'90秒表达',mix:'混合闯关',type:'句式手感',term:'术语辨析',gap:'案例填空',write:'论文小 Boss',review:'错题再战'};
const TYPES={type:'打字 · 让表达形成手感',term:'辨析 · 把术语记准确',gap:'填空 · 回忆关键考点',write:'给开头 · 续写一两句'};
let mode='paper', queue=[], pos=0, roundXP=0, roundWins=0, roundMistakes=0, current, answered=false, composing=false, assisted=false, attempted=false, usedRecall=false, started=0, activeSeconds=0, lastInput=0, milestones=0, roundComplete=false, selectedTermMode=false;
let lastLesson=null,paperLesson=null,sprintInterval=null,sprintElapsedMs=0,sprintSegmentStart=0;
const ranks=['表达见习生','术语探索者','论证练习生','案例破题者','表达进阶者','论文挑战者'];
const level=()=>Math.floor(state.xp/200)+1;
function updateHUD(){const lv=level();$('#rank').textContent=ranks[Math.min(ranks.length-1,Math.floor((lv-1)/2))];$('#levelMark').textContent=String(lv).padStart(2,'0');$('#xpLabel').textContent=`LV.${lv} · ${state.xp%200} / 200 XP`;$('#xpFill').style.width=`${state.xp%200/2}%`;$('#totalWins').textContent=state.wins;$('#todayCount').textContent=state.days[dayKey()]||0;$('#combo').textContent=state.combo;$('#comboFill').style.width=`${Math.min(state.combo,10)*10}%`;$('#comboHint').textContent=state.combo>=5?'手感正热，下一题继续！':state.combo>0?`再过 ${5-state.combo} 关，点亮高能连击`:'从第一关开始积攒手感';$('.combo-card').classList.toggle('hot',state.combo>=5);$('#wrongCount').textContent=state.wrong.length;$('#questCount').textContent=`${Math.min(pos,queue.length)} / ${queue.length||5}`;$('#questFill').style.width=`${queue.length?pos/queue.length*100:0}%`;$('#modeTitle').textContent=TITLES[mode];$('#roundLabel').textContent=queue.length?`第 ${Math.min(pos+1,queue.length)} / ${queue.length} 关`:'';$('#soundButton').textContent=`音效 ${state.sound?'开':'关'}`;$('#soundButton').setAttribute('aria-pressed',String(state.sound));$('#motionButton').textContent=`动效 ${state.motion?'开':'关'}`;$('#motionButton').setAttribute('aria-pressed',String(state.motion));document.body.classList.toggle('reduce-motion',!state.motion);$$('.nav-item').forEach(b=>{b.classList.toggle('active',b.dataset.mode===mode);if(b.dataset.mode===mode)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});}
function track(progress=0){$('#stageTrack').innerHTML=queue.map((_,i)=>`<div class="stage-step ${i<pos?'done':i===pos&&!roundComplete?'current':''}" style="--progress:${progress}%"></div>`).join('');}
function matchesSource(c){const v=$('#materialSource').value;return v==='all'||c.source===v;}
function syncLessonChoices(){const previous=$('#lessonChoice').value;const tag=$('#topic').value;const lessons=LESSONS.filter(l=>(tag==='all'||l.tag===tag)&&matchesSource(l));$('#lessonChoice').innerHTML='<option value="auto">自动选一组</option>'+lessons.map(l=>`<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('');if(lessons.some(l=>l.id===previous))$('#lessonChoice').value=previous;}
function makeRound(){
 stopSprint();roundComplete=false;pos=0;roundXP=0;roundWins=0;roundMistakes=0;paperLesson=null;
 const topic=$('#topic').value;
 let pool=BANK.filter(c=>(topic==='all'||c.tag===topic)&&matchesSource(c));
 if(mode==='library'){
  const unit=$('#knowledgeUnit').value;const seen=new Set();
  queue=shuffle(pool.filter(c=>c.coverageRefs?.length&&(unit==='all'||c.coverageRefs.includes(unit)))).sort((a,b)=>(state.mastery[a.id]||0)-(state.mastery[b.id]||0)).filter(c=>{if(seen.has(c.knowledgeId))return false;seen.add(c.knowledgeId);return true;}).slice(0,5);
 }else if(mode==='paper'){
  const selected=$('#lessonChoice').value;
  let lessons=LESSONS.filter(l=>pool.some(c=>c.lesson===l.id)&&(selected==='auto'||selected===l.id));
  if(selected==='auto'&&lessons.length>1)lessons=lessons.filter(l=>l.id!==lastLesson);
  const score=l=>{const cards=pool.filter(c=>c.lesson===l.id);return cards.reduce((n,c)=>n+(state.mastery[c.id]||0),0)/cards.length;};
  lessons.sort((a,b)=>score(a)-score(b));paperLesson=lessons[0]||null;
  queue=paperLesson?pool.filter(c=>c.lesson===paperLesson.id):[];
  if(paperLesson)lastLesson=paperLesson.id;
 }else{
  pool=pool.filter(c=>mode==='mix'||(mode==='review'?state.wrong.includes(c.id):['cloze','rewrite','sprint'].includes(mode)?c.kind===mode:c.type===mode&&(mode!=='gap'||c.kind!=='cloze')));
  if(mode==='mix'){
   const basic=shuffle(pool.filter(c=>c.type!=='write')),boss=shuffle(pool.filter(c=>c.type==='write'));
   queue=[...basic.slice(0,4),...boss.slice(0,1)];
   if(queue.length<5){const ids=new Set(queue.map(c=>c.id));queue.push(...shuffle(pool.filter(c=>!ids.has(c.id))).slice(0,5-queue.length));}
  }else queue=shuffle(pool).sort((a,b)=>(state.mastery[a.id]||0)-(state.mastery[b.id]||0)).slice(0,5);
 }
 $('#knowledgeSelector').hidden=mode!=='library';$('#lessonSelector').hidden=mode!=='paper';
 $('#lessonHeading').textContent=paperLesson?paperLesson.name:'同一素材，逐步脱离提示';
 $('#lessonFlow').textContent=paperLesson?'照打 → 挖空 → '+(queue.some(c=>c.kind==='rewrite')?'重写 → ':'')+'快写':'可以选择专题与素材来源，再开始一组递进练习。';
 render();save();
}
function sourceLine(c){return `<div class="source-line">${esc(SOURCES[c.source]?.short||'练习示例')} · ${esc(c.loc||c.id)} · 独立编写${c.source==='cases'?' · 虚构场景':''}</div>`;}
function render(){stopSprint();sprintElapsedMs=0;sprintSegmentStart=0;updateHUD();track();if(!queue.length){$('#game').innerHTML=`<div class="empty"><span class="finish-icon">${mode==='review'?'✧':'◇'}</span><h2>${mode==='review'?'这个专题暂时没有错题':'这个专题暂无该类练习'}</h2><p>${mode==='review'?'去闯一局，薄弱点会自动加入这里。':'可以切换专题，或试试混合闯关。'}</p><button class="primary" id="emptyStart">开始混合闯关 →</button></div>`;$('#emptyStart').onclick=()=>{mode='mix';$('#topic').value='all';makeRound();};return;}
 if(pos>=queue.length){finish();return;}
 current=queue[pos];answered=false;composing=false;assisted=false;attempted=false;usedRecall=false;started=0;activeSeconds=0;lastInput=0;milestones=0;selectedTermMode=false;lastFeedback=null;const c=current;
 $('#game').innerHTML=`<div class="question-head"><span class="tag">${esc(c.tag)}</span><span class="round-type">${c.kind==='sprint'?'快速表达 · 90秒参考目标':c.kind==='rewrite'?'提示重写 · 不必逐字复现':c.kind==='cloze'?'段落回忆 · 找回关键词':c.kind==='paragraph'?'段落打字 · 练习论证节奏':TYPES[c.type]}</span></div><h2 class="question-title">${esc(c.title)}</h2><div id="questionContent"></div><div id="feedback" aria-live="polite"></div>${sourceLine(c)}`;
 if(c.type==='type')renderType(c);if(c.type==='term')renderTerm(c);if(c.type==='gap')renderGap(c);if(c.type==='write')renderWrite(c);
 focusGame();save();
}
function commonActions(extra='',label='提交答案 →'){return `<div class="actions"><button class="primary" id="submit">${label} <kbd>Ctrl ↵</kbd></button>${extra}<span class="spacer"></span><button class="subtle" id="skip">暂时跳过</button></div>`;}
function wireSkip(){const b=$('#skip');if(b)b.onclick=()=>{if(answered)return;record(false,'[跳过]',0);answered=true;state.combo=0;save();updateHUD();feedback(false,'先记下，再回来打败它',current.explain||'看完参考段落后，再用自己的项目重新组织。',true);};}
function renderType(c){$('#questionContent').innerHTML=`<p class="instruction">照着输入这段话。中英文标点与空格不影响过关；中文组词时不判错。</p><div class="target" id="target"></div><label class="field-label" for="typing">你的输入</label><textarea id="typing" placeholder="从第一句开始……" spellcheck="false" autocomplete="off"></textarea><div class="input-status"><span id="typeProgress">等待你的第一句</span><span id="typeSpeed">不设倒计时，按自己的节奏来</span></div>${commonActions('<button class="secondary" id="recall">挑战默写 +15 XP</button>','检查并过关 →')}`;
 paintTarget('');let t=$('#typing');t.addEventListener('compositionstart',()=>composing=true);t.addEventListener('compositionend',()=>{composing=false;typeInput();});t.addEventListener('input',e=>{if(!e.isComposing&&!composing)typeInput();});t.addEventListener('paste',()=>{assisted=true;});$('#recall').onclick=()=>{usedRecall=true;$('#target').classList.add('memory');$('#target').textContent='原句已收起。试着凭记忆输入；需要时可以重新查看。';$('#recall').textContent='重新查看原句';$('#recall').onclick=()=>{assisted=true;usedRecall=false;$('#target').classList.remove('memory');paintTarget(t.value);$('#recall').disabled=true;};t.focus();};$('#submit').onclick=()=>{if(composing||answered)return;if(!norm(t.value)){toast('先试着输入一句话');return;}if(norm(t.value)===norm(c.text))complete(!assisted&&!attempted,t.value,usedRecall?15:0);else{attempted=true;state.combo=0;addWrong(c.id);save();updateHUD();animate($('#arena'),'shake');$('#typeProgress').textContent='还有不同之处，调整后再试一次';toast('还差一点，标红的位置可以修改');}};wireSkip();}
function paintTarget(value){if(usedRecall)return;const chars=[...current.text],typed=[...norm(value)];let idx=0;$('#target').innerHTML=chars.map(ch=>{if(!norm(ch))return esc(ch);const i=idx++;const cls=i<typed.length?(norm(ch)===typed[i]?'typed':'incorrect'):i===typed.length?'cursor':'';return `<span class="${cls}">${esc(ch)}</span>`;}).join('');}
function typeInput(){if(answered)return;const val=$('#typing').value;const now=Date.now();if(!started)started=now;if(lastInput)activeSeconds+=Math.min((now-lastInput)/1000,6);lastInput=now;const a=[...norm(val)],b=[...norm(current.text)];const right=a.reduce((n,c,i)=>n+(b[i]===c?1:0),0);const pct=Math.min(100,Math.floor(right/b.length*100));paintTarget(val);track(pct);$('#typeProgress').textContent=`${Math.min(a.length,b.length)} / ${b.length} 字 · 匹配 ${pct}%`;$('#typeSpeed').textContent=activeSeconds>2?`活跃输入 ${Math.round(a.length/activeSeconds*60)} 字/分钟`:'中文组词中不判错';const m=Math.floor(pct/25);if(m>milestones){milestones=m;if(pct<100){animate($('.stage-track'),'bump');tone(350+pct*3,.055);}}if(norm(val)===norm(current.text)){$('#submit').textContent='完成了，领取奖励 ✦';$('#typeProgress').textContent='全部匹配！这一段已经到你手上了';animate($('#submit'),'pop');tone(720,.08);}}
function renderTerm(c){$('#questionContent').innerHTML=`<p class="instruction">先从场景辨认术语。也可以切换到不看选项的回忆挑战。</p><p class="prompt">${esc(c.prompt)}</p><div id="termArea"></div><button class="subtle" id="termSwitch">不看选项，直接回忆 +15 XP ↗</button>`;const options=pendingOptions||shuffle([c.answer,...c.wrong]);pendingOptions=null;$('#termArea').innerHTML=`<div class="options">${options.map((a,i)=>`<button class="option" data-answer="${esc(a)}"><span class="option-letter">${i+1}</span><span>${esc(a)}</span></button>`).join('')}</div><div class="actions"><span class="instruction">按 A–D 或 1–4 选择，答完按 Enter 继续</span><span class="spacer"></span><button class="subtle" id="skip">暂时跳过</button></div>`;$$('.option').forEach(b=>b.onclick=()=>{if(answered)return;const ok=b.dataset.answer===c.answer;$$('.option').forEach(x=>{x.disabled=true;if(x.dataset.answer===c.answer)x.classList.add('correct');});if(!ok)b.classList.add('wrong');complete(ok,b.dataset.answer);});$('#termSwitch').onclick=()=>{selectedTermMode=true;$('#termSwitch').hidden=true;$('#termArea').innerHTML=`<label class="field-label" for="termAnswer">输入术语（接受题库已收录的同义词）</label><input id="termAnswer" class="answer-input" autocomplete="off" placeholder="试着从记忆里找出它">${commonActions()}`;$('#submit').onclick=()=>{const v=$('#termAnswer').value;if(!norm(v)){toast('先写下你的答案');return;}const ok=[c.answer,...c.aliases].some(a=>norm(a)===norm(v));complete(ok,v,ok?15:0);};wireSkip();$('#termAnswer').focus();};wireSkip();}
function renderGap(c){$('#questionContent').innerHTML=`<p class="instruction">用软考术语补全答案。支持已收录的合理同义词，不区分英文大小写。</p><p class="prompt">${esc(c.prompt)}</p><div class="gap-grid ${c.answers.length===1?'one':''}">${c.answers.map((a,i)=>`<label class="gap-label" for="gap${i}">第 ${i+1} 空<input id="gap${i}" class="answer-input" placeholder="写出考点名称" autocomplete="off"></label>`).join('')}</div><div id="hints"></div>${commonActions('<button class="secondary" id="hint">给我一点提示</button>')}`;$('#hint').onclick=()=>{assisted=true;$('#hints').innerHTML=`<div class="hint-box">${c.hints.map((h,i)=>`${i+1}．${esc(h)}`).join('<br>')}</div>`;$('#hint').disabled=true;};$('#submit').onclick=()=>{const vals=c.answers.map((_,i)=>$(`#gap${i}`).value);if(vals.some(v=>!norm(v))){toast('每一空都试着写一下');return;}const details=vals.map((v,i)=>({v,ok:c.answers[i].some(a=>norm(a)===norm(v))}));const ok=details.every(x=>x.ok);complete(ok,vals.join('；'),0,details.map((d,i)=>`${d.ok?'✓':'○'} 第${i+1}空：${c.answers[i][0]}${!d.ok?'（你的答案：'+d.v+'）':''}`).join('；'));};wireSkip();}
function sprintTime(){return sprintElapsedMs+(sprintSegmentStart?performance.now()-sprintSegmentStart:0);}
function refreshSprint(){const el=$('#sprintClock');if(!el)return;const secs=Math.floor(sprintTime()/1000),target=current.targetSeconds||90;el.textContent=`${secs} 秒 / ${target} 秒参考目标`+(!sprintInterval?' · 已暂停或完成':'');el.classList.toggle('over',secs>target);}
function startSprint(){if(current.kind!=='sprint'||sprintInterval||answered)return;sprintSegmentStart=document.hidden?0:performance.now();sprintInterval=setInterval(refreshSprint,300);refreshSprint();}
function stopSprint(){if(sprintSegmentStart){sprintElapsedMs+=performance.now()-sprintSegmentStart;sprintSegmentStart=0;}if(sprintInterval)clearInterval(sprintInterval);sprintInterval=null;refreshSprint();}
document.addEventListener('visibilitychange',()=>{if(!sprintInterval)return;if(document.hidden){if(sprintSegmentStart)sprintElapsedMs+=performance.now()-sprintSegmentStart;sprintSegmentStart=0;}else sprintSegmentStart=performance.now();refreshSprint();});

function writingSpec(c){
 const background=c.background||'虚构练习场景：'+(LESSONS.find(l=>l.id===c.lesson)?.name||c.title)+'。请按题目给定条件作答，示例中的项目、角色和结果均为模拟设定。';
 if(state.independentWriting)return {criteria:c.criteria,min:c.minChars||80,max:c.targetMax||160,opening:'',background,prompt:c.prompt};
 const opening=c.opening||c.sample.split('。')[0]+'。';
 const covered=k=>k.words.some(w=>norm(opening).includes(norm(w)));
 const remaining=c.criteria.filter(k=>!covered(k));
 const points=(remaining.length?remaining:c.criteria.slice(-2)).slice(0,3);
 return {opening,background,criteria:points,min:c.kind==='sprint'?20:25,max:100,prompt:'接着给出的开头续写一两句，重点补上：'+points.map(k=>k.label).join('、')+'。不必从头写完整段落。'};
}

function renderWrite(c){
 const spec=writingSpec(c),min=spec.min,max=spec.max;
 $('#questionContent').innerHTML=`<p class="prompt">${esc(spec.prompt)}</p>${spec.background?`<div class="writing-context">${esc(spec.background)}</div>`:''}${spec.opening?`<div class="given-opening"><span>开头已经给你</span>${esc(spec.opening)}<b> ↓ 接着写一两句</b></div>`:''}${c.cues?`<div class="writing-cues"><span>组织线索</span>${esc(c.cues)}</div>`:''}${c.kind==='sprint'?'<div class="sprint-bar"><strong id="sprintClock">输入第一字开始计时</strong><small>90秒是参考目标，不超时扣分；切走页面暂停</small></div>':''}<div class="criteria" id="criteria">${spec.criteria.map((k,i)=>`<span class="criterion" id="cr${i}">○ ${esc(k.label)}</span>`).join('')}</div><label class="field-label" for="writing">${spec.opening?'你的续写（不用重复开头）':'用自己的话写出来'}</label><textarea id="writing" rows="${c.kind==='sprint'?4:6}" maxlength="2000" placeholder="${spec.opening?'例如：实施时，我先……；但仍需……，后续将……':'先回答问题，再写具体机制与验证……'}"></textarea><div class="input-status"><span id="wordCount">0 字 · 建议 ${min}～${max} 字</span><span>草稿自动保留</span></div><p class="instruction" style="margin-top:12px">仅检查字数与已收录表达要素，不判断论证正确性。保留事实边界，避免为点亮标签堆砌关键词。</p><div id="sample"></div>${commonActions('<button class="secondary" id="sampleButton">看参考段落</button><button class="subtle" id="writingLevel">'+(state.independentWriting?'回到给开头续写':'进阶：不看开头，独立写')+'</button>','检查表达要素 →')}`;
 $('#writing').value=state.drafts[c.id]||'';const w=$('#writing');$('#writingLevel').onclick=()=>{stopSprint();state.independentWriting=!state.independentWriting;save();renderWrite(c);focusGame('#writing');save();};
 w.addEventListener('compositionstart',()=>composing=true);w.addEventListener('compositionend',()=>{composing=false;writeInput();});w.addEventListener('input',()=>{if(!composing)writeInput();});writeInput(false);
 $('#sampleButton').onclick=()=>{assisted=true;$('#sample').innerHTML=`<div class="hint-box">独立编写的虚构练习示例：<br>${esc(c.sample)}<div class="sample-caution">这是短段结构示例。考场还需回应具体题干，使用本人真实职责、选型理由、实施细节和验证依据。字数与关键词检查不能预测考试分数。</div></div>`;$('#sampleButton').disabled=true;};
 $('#submit').onclick=()=>{
  if(composing)return;const v=w.value,n=[...v.replace(/\s/g,'')].length,matched=criteriaFor(c,v);
  if(n<min){toast(`再补充一点细节，还差 ${min-n} 字达到练习长度`);return;}
  const ok=matched.every(Boolean),missing=spec.criteria.filter((_,i)=>!matched[i]).map(k=>k.label);
  if(!ok){attempted=true;addWrong(c.id);state.combo=0;save();updateHUD();$('#feedback').innerHTML=`<div class="feedback fail"><h3>继续补充：${esc(missing.join('、'))}</h3><p>规则只识别已收录表达，不是人工阅卷。可以对照参考段落核对，或保留草稿后跳过，留待复盘。</p></div>`;animate($('#arena'),'shake');return;}
  const seconds=Math.round(sprintTime()/1000);stopSprint();
  complete(!assisted&&!attempted,v,c.kind==='sprint'?15:35,(c.kind==='sprint'?`本次用时约${seconds}秒。`:'')+'表达要素已覆盖；仍须自查是否回应题干、技术是否准确、论据是否真实。');
 };wireSkip();
}
function criteriaFor(c,v){const n=norm(v);return writingSpec(c).criteria.map(k=>k.words.some(w=>n.includes(norm(w))));}
function writeInput(markStarted=true){const c=current,v=$('#writing').value;if(markStarted&&v.trim())startSprint();state.drafts[c.id]=v;scheduleSave();const count=[...v.replace(/\s/g,'')].length;$('#wordCount').textContent=`${count} 字 · 建议 ${writingSpec(c).min}～${writingSpec(c).max} 字`;const match=criteriaFor(c,v);writingSpec(c).criteria.forEach((k,i)=>{const el=$(`#cr${i}`);el.textContent=`${match[i]?'✓':'○'} ${k.label}`;el.classList.toggle('met',match[i]);});track(Math.min(count/writingSpec(c).min,1)*match.filter(Boolean).length/writingSpec(c).criteria.length*100);}
function addWrong(id){if(!state.wrong.includes(id))state.wrong.push(id);}
function record(ok,answer,xp){state.history.push({id:current.id,answer:String(answer),ok,at:new Date().toISOString(),xp});state.history=state.history.slice(-500);state.days[dayKey()]=(state.days[dayKey()]||0)+1;if(!ok)addWrong(current.id);}
function complete(ok,answer,bonus=0,detail=''){if(answered)return;stopSprint();answered=true;const c=current,oldLevel=level();let xp;
 if(ok){state.combo++;state.best=Math.max(state.best,state.combo);xp=(c.type==='type'?30:c.type==='write'?55:40)+bonus+Math.min(20,(state.combo-1)*3);if(assisted)xp=Math.round(xp*.65);state.wins++;roundWins++;state.mastery[c.id]=(state.mastery[c.id]||0)+1;state.wrong=state.wrong.filter(x=>x!==c.id);}else{state.combo=0;roundMistakes++;xp=(c.type==='type'||c.type==='write')?15:8;}
 state.xp+=xp;roundXP+=xp;record(ok,answer,xp);save();updateHUD();track(100);$$('#questionContent textarea,#questionContent input,#questionContent .option,#questionContent .primary,#questionContent .secondary,#termSwitch,#writingLevel,#skip').forEach(e=>e.disabled=true);
 const correct=c.type==='term'?`正确术语：${c.answer}。`:'';const explain=c.explain||'文字已经保存，可导出后继续修改。结构检查只是辅助，需自行核对事实与论证。';feedback(ok,ok?(c.type==='write'?'结构已点亮，论证还要自己把关':state.combo>=5?'连击继续，手感正热！':'漂亮，拿下这一关！'):(assisted||attempted?'练习完成，下次试着独立写出':'记住这个区别，下次就更稳了'),[correct,detail,explain].filter(Boolean).join(' '),false,xp);
 if(ok){animate($('#combo'),'pop');animate($('#arena'),'victory');burst(state.combo>=5?75:35);tone(600,.09);setTimeout(()=>tone(850,.13),100);if(state.combo>0&&state.combo%5===0)toast(`${state.combo} 连击 ✦ 越写越顺！`);}else{animate($('#arena'),'shake');tone(220,.12);}
 if(level()>oldLevel){toast(`升级！LV.${level()} · ${$('#rank').textContent}`);burst(110);}
}
function feedback(ok,title,message,skipped=false,xp=0){lastFeedback={ok,title,message,skipped,xp};stopSprint();$('#feedback').innerHTML=`<div class="feedback ${ok?'':'fail'}"><h3>${ok?'✦':'↺'} ${esc(title)}${xp?` <span style="float:right">+${xp} XP</span>`:''}</h3><p>${esc(message)}</p>${skipped?answerReference(current):''}</div><div class="actions"><button id="next" class="primary">${pos+1>=queue.length?'领取本轮结算 ✦':'下一关 →'} <kbd>Enter ↵</kbd></button>${(!ok||skipped)?'<button id="retry" class="secondary">再练这题 <kbd>R</kbd></button>':''}</div>`;$('#next').onclick=()=>{pos++;render();};if($('#retry'))$('#retry').onclick=()=>render();focusGame('#next');save();}
function answerReference(c){if(c.type==='term')return `<p>参考：${esc(c.answer)}</p>`;if(c.type==='gap')return `<p>参考：${esc(c.answers.map(a=>a[0]).join('；'))}</p>`;if(c.type==='write')return `<p>参考：${esc(c.sample)}</p>`;return '';}
function finish(){if(!roundComplete){roundComplete=true;state.xp+=50;roundXP+=50;save();burst(95);tone(660,.1);setTimeout(()=>tone(880,.2),160);}updateHUD();track();const wrongInRound=queue.filter(c=>state.wrong.includes(c.id));$('#game').innerHTML=`<div class="finish"><span class="finish-icon">✦</span><span class="tag">这一局，完成了</span><h2>${roundWins===queue.length?'这一组全亮，漂亮。':'又把几个考点练熟了。'}</h2><p>休息一下也很好。你的进步已经记下了。</p><div class="finish-stats"><div><strong>+${roundXP}</strong><small>本轮经验（含完成奖励）</small></div><div><strong>${roundWins}</strong><small>独立过关次数</small></div><div><strong>${state.best}</strong><small>最佳连续过关</small></div></div>${wrongInRound.length?`<div class="review-list">这几题值得再看：<br>${wrongInRound.map(c=>`○ ${esc(c.title)}`).join('<br>')}</div>`:''}<div class="actions"><button id="again" class="primary">再来一局 →</button><button id="reviewNow" class="secondary">${state.wrong.length?'去错题再战':'挑战论文小 Boss'}</button><button class="subtle" id="rest">本轮收工</button></div></div>`;$('#again').onclick=()=>makeRound();$('#reviewNow').onclick=()=>{mode=state.wrong.length?'review':'write';$('#topic').value='all';makeRound();};$('#rest').onclick=()=>{toast('今天练得不错，进度已保存。');$('#rest').textContent='已收工，下次见';$('#rest').disabled=true;};focusGame('#again');save();}
let toastTimer;function toast(msg){$('#toast').textContent=msg;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2600);}
function animate(el,name){if(!state.motion||!el)return;el.classList.remove(name);void el.offsetWidth;el.classList.add(name);setTimeout(()=>el.classList.remove(name),700);}
let audioContext;function tone(freq,duration){if(!state.sound)return;try{audioContext=audioContext||new(window.AudioContext||window.webkitAudioContext)();if(audioContext.state==='suspended')audioContext.resume();const o=audioContext.createOscillator(),g=audioContext.createGain();o.type='sine';o.frequency.setValueAtTime(freq,audioContext.currentTime);g.gain.setValueAtTime(.035,audioContext.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+duration);o.connect(g);g.connect(audioContext.destination);o.start();o.stop(audioContext.currentTime+duration);}catch{}}
let particleFrame,particles=[];const canvas=$('#particles'),ctx=canvas.getContext('2d');function resizeCanvas(){canvas.width=innerWidth;canvas.height=innerHeight;}addEventListener('resize',resizeCanvas);resizeCanvas();function burst(count){if(!state.motion||matchMedia('(prefers-reduced-motion: reduce)').matches||!ctx)return;const b=$('#arena').getBoundingClientRect();const x=b.left+b.width*.6,y=b.top+Math.min(230,b.height*.4);for(let i=0;i<count;i++)particles.push({x,y,vx:(Math.random()-.5)*13,vy:-4-Math.random()*8,life:60+Math.random()*25,size:3+Math.random()*5,color:['#7561e9','#a5e8c2','#f3b7d2','#eccb7e'][i%4],r:Math.random()*6});if(!particleFrame)particleFrame=requestAnimationFrame(drawParticles);}
function drawParticles(){ctx.clearRect(0,0,canvas.width,canvas.height);particles=particles.filter(p=>p.life>0);for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.16;p.vx*=.99;p.life--;ctx.save();ctx.globalAlpha=Math.min(1,p.life/25);ctx.translate(p.x,p.y);ctx.rotate(p.r+=.08);ctx.fillStyle=p.color;ctx.fillRect(-p.size/2,-p.size/2,p.size,p.size*.6);ctx.restore();}if(particles.length)particleFrame=requestAnimationFrame(drawParticles);else particleFrame=null;}
function modal(title,body){$('#modalTitle').textContent=title;$('#modalBody').innerHTML=body;$('#modal').showModal();}
function showSources(){modal('练习内容与反馈说明',`<p>本项目设有 ${BANK.length} 道练习、${LESSONS.length} 组递进训练与 ${COVERAGE.length} 个知识点示例。选择题围绕系统架构设计师的架构设计、评估、建模、数据库、安全与测试等知识方向独立编写；案例与短段续写用于练习案例分析和论文论证。案例均为虚构，解析说明对应知识方向，知识点清单支持按主题开练。</p><ul>${Object.values(SOURCES).map(s=>`<li>${esc(s.name)}</li>`).join('')}</ul><h3>怎样练到论文里</h3><p>先照打句式，熟悉表达；再回忆术语与案例；通过给开头续写逐步过渡到独立组织一段“问题—方法—实施—验证”的论证。整篇论文仍需另做限时练习，并逐条回应题干。使用案例结构时，请换成本人的真实经历与可核对证据。</p><h3>内容范围</h3><p>内置示例用于演示练习方式，尚未覆盖完整考试大纲。项目未获考试组织方或培训机构背书。贡献新题时，请独立组织题目和解析，使用虚构场景，并说明技术结论的适用条件。</p><h3>反馈怎么计算</h3><p>选择题与填空按已收录答案匹配，支持已录入的同义词。打字忽略空格与常见标点。写作练习只检查字数与关键词覆盖，不能判断论证正确性或预测考试分数。可导出记录供自己复盘或人工批改。</p><h3>保存与使用</h3><p>当前题目、答案、选项顺序、本轮进度、错题和草稿保存在当前浏览器，清除浏览器数据会丢失，请用“导出练习记录”备份。页面不调用在线AI，不上传练习内容。导出的JSON包含作答和草稿，请自行保管。</p>`);}
$('#sourcesButton').onclick=showSources;$('#helpButton').onclick=()=>modal('玩一小局，就好',`<p>论文专项按同一素材依次练习：照打、挖空、提示重写、90秒表达。当前每组包含4关。也可以单练某种题型，或切换到混合闯关。</p><ul><li>打字：输入匹配后点击领取奖励，标点和空格不影响过关。</li><li>术语：从场景选择答案，或切换到不看选项的回忆。</li><li>填空：写出考点术语，提示可随时使用。</li><li>开头续写：先读背景与给出的开头，再续写一两句；可切到独立写作进阶。</li><li>90秒表达：默认给开头，续写20～100字；进阶模式独立表达，计时只作参考。</li><li>小Boss：默认先读背景与开头，再续写一两句；字数与要素检查不能代替阅卷。</li></ul><p>独立答对增加连击；提示、参考与答错后的练习仍有参与经验。每轮完成额外获得50 XP，每200 XP升一级。连击不计时，慢慢想也不会中断；答错或跳过会重新累计。</p><h3>键盘就能完成一局</h3><p>Ctrl＋Enter（Mac用⌘＋Enter）提交；答完按Enter进入下一关；A–D或1–4选择选项；填空按Enter跳到下一空，最后一空按Enter提交；解析页按R重练。输入框自动聚焦，中文输入法确认选词不会触发跳关。</p><p>音效默认关闭，可随时开启。系统偏好减少动态效果时，粒子自动停用。</p><h3>换网址或换设备</h3><p>练习记录按网址分开保存。换域名或换电脑后，先在旧地址「导出练习记录」，再到新地址「恢复练习记录」，进度就能接上。</p><div class="actions"><button class="secondary" id="helpSources">查看资料来源</button><button class="secondary" id="helpExport">导出练习记录</button><label class="secondary import-label">恢复记录<input id="helpImport" type="file" accept="application/json" hidden></label></div>`);$('#modal').addEventListener('click',e=>{if(e.target.id==='helpSources')showSources();if(e.target.id==='helpExport')$('#exportButton').click();if(e.target===$('#modal')){const r=$('#modal').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('#modal').close();}});$('#closeModal').onclick=()=>$('#modal').close();
$('#soundButton').onclick=()=>{state.sound=!state.sound;save();updateHUD();tone(660,.12);};$('#motionButton').onclick=()=>{state.motion=!state.motion;save();updateHUD();if(!state.motion){particles=[];ctx?.clearRect(0,0,canvas.width,canvas.height);}toast(state.motion?'动效已开启':'已切换到安静模式');};
$$('.nav-item').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;syncLessonChoices();syncKnowledgeChoices();makeRound();});$('.brand').onclick=e=>{e.preventDefault();mode='mix';$('#topic').value='all';makeRound();};$('#topic').innerHTML+=[...new Set(BANK.map(c=>c.tag))].map(t=>`<option value="${esc(t)}">${esc(t)}</option>`).join('');$('#topic').onchange=()=>{syncLessonChoices();syncKnowledgeChoices();makeRound();};$('#materialSource').onchange=()=>{syncLessonChoices();syncKnowledgeChoices();makeRound();};$('#lessonChoice').onchange=()=>makeRound();syncLessonChoices();initLibrary();$('#bankCount').textContent=`${BANK.length} 道练习 · ${COVERAGE.length} 个知识点示例 · ${LESSONS.length} 组论文训练`;$('#lessonCount').textContent=`${LESSONS.length} 组论文专项，逐步减少提示。`;
function downloadJSON(data,name){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('#exportButton').onclick=()=>{downloadJSON(state,`架构师练笔记录-${dayKey()}.json`);toast('记录已导出，包含错题与写作草稿');};$('#importInput').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>3e6)throw Error('文件过大');const imported=validate(JSON.parse(await file.text()));storePendingImport(imported);}catch(err){toast('无法读取记录：'+err.message);}e.target.value='';};
function canRestoreBackup(){
 try{if(!externalChange&&localStorage.getItem(KEY)===expectedRaw)return true;}catch{toast('无法访问本地存储，请先导出当前记录');return false;}
 conflictNotice();toast('另一标签页已更新，请先同步最新进度，再恢复备份');return false;
}
function storePendingImport(imported){
 if(!canRestoreBackup())return;
 modal('恢复练习记录',`<p>即将用备份替换当前浏览器记录。备份包含 ${imported.wins} 次过关、${imported.xp} XP 和 ${imported.wrong.length} 道错题。</p><p>建议先导出当前记录再恢复。</p><div class="actions"><button class="secondary" id="backupBefore">先导出当前记录</button><button class="primary" id="confirmImport">恢复这份记录</button></div>`);
 $('#backupBefore').onclick=()=>downloadJSON(state,`架构师练笔记录-恢复前-${dayKey()}.json`);
 $('#confirmImport').onclick=()=>{if(!canRestoreBackup()){$('#modal').close();return;}state=imported;$('#modal').close();if(!restoreTraining(imported.session))makeRound();save();toast(storageOK&&!externalChange?'练习记录已恢复':'记录已载入，但未能保存。请先导出备份');};
}
$('#modal').addEventListener('change',e=>{if(e.target.id==='helpImport'){const dt=new DataTransfer();if(e.target.files[0]){dt.items.add(e.target.files[0]);$('#importInput').files=dt.files;$('#modal').close();$('#importInput').dispatchEvent(new Event('change'));}}});
// Keep keyboard actions inside the game and separate IME confirmation from navigation.
let imeActive=false,lastCompositionEnd=-Infinity;
function focusGame(selector='#typing, #termAnswer, #gap0, #writing, .option:not(:disabled)'){
 const target=$('#game').querySelector(selector);if(!target)return;
 target.focus({preventScroll:true});
 if(target.id==='next')target.scrollIntoView({block:'nearest',behavior:'instant'});
 if(target.id==='again'||selector.startsWith('#typing')){
  const top=$('#arena').getBoundingClientRect().top;
  if(top<0||top>innerHeight*.55)$('#arena').scrollIntoView({block:'start',behavior:'instant'});
 }
}
document.addEventListener('compositionstart',()=>{imeActive=true;},true);
document.addEventListener('compositionend',()=>{imeActive=false;lastCompositionEnd=performance.now();},true);
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||$('#modal').open)return;
 if(e.repeat&&e.key==='Enter'&&$('#game').contains(e.target)){e.preventDefault();return;}
 if(e.repeat||e.isComposing||imeActive||composing||e.keyCode===229||performance.now()-lastCompositionEnd<180)return;
 const target=e.target;if(target!==document.body&&!$('#game').contains(target))return;
 const editable=target.matches('input,textarea,[contenteditable="true"]');
 const modified=e.ctrlKey||e.metaKey;
 if(e.key==='Enter'&&!e.altKey&&!e.shiftKey){
  if(answered){const next=$('#next');if(next){e.preventDefault();next.click();return;}}
  if(modified){const submit=$('#submit:not(:disabled)');if(submit){e.preventDefault();submit.click();return;}}
  if(!modified&&target.matches('input.answer-input')){
   e.preventDefault();const fields=$$('#questionContent input.answer-input:not(:disabled)');const index=fields.indexOf(target);
   if(index>=0&&index<fields.length-1)fields[index+1].focus();else $('#submit:not(:disabled)')?.click();return;
  }
 }
 if(!editable&&!modified&&!e.altKey){
  if(answered&&e.key.toLowerCase()==='r'&&$('#retry')){e.preventDefault();$('#retry').click();return;}
  if(!answered&&current?.type==='term'&&!selectedTermMode){
   const key=e.key.toLowerCase();const index='abcd'.indexOf(key);const choice=/^[1-4]$/.test(key)?Number(key)-1:(key.length===1?index:-1);
   const buttons=$$('.option:not(:disabled)');if(choice>=0&&choice<buttons.length){e.preventDefault();buttons[choice].click();}
  }
 }
});
const resumed=restoreTraining(state.session);persistenceReady=true;if(!resumed)makeRound();else {save();toast('已接回上次练习，答案与进度已恢复');}if(restoredFromBackup)toast('已从上一次本地备份恢复记录');if(!storageOK)saveStatus('无法保存，请导出备份',true);
