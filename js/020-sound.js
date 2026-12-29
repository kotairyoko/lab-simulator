
'use strict';
globalThis.LabSound=(()=>{
 const tracks={campus:'四月の大部屋',lab:'夜の測定室',town:'鴨川の寄り道',stage:'出番の前',graduation:'机を片づけたら',
   theory:'消さずに残した式',beam:'ビームタイム、午前零時',macro:'結晶が育つまで',defense:'最後の質問',album:'その後の研究室'};
 const storageKey='kotai-lab-b4.sound.v1';
 const defaults={music:28,effect:40,muted:false};
 function preferences(){
   const p={...defaults};
   try{
     const saved=JSON.parse(localStorage.getItem(storageKey));
     for(const k of ['music','effect'])if(Number.isFinite(saved?.[k]))p[k]=Math.max(0,Math.min(100,Math.round(saved[k])));
     p.muted=saved?.muted===true;
   }catch{}
   return p;
 }
 // Identify the occasion before the room (some games take place in a classroom).
 const townEvents=new Set(['rec','season-lorentz','season-foundation','season-tanabata','season-summer',
   'season-moonview','season-festival','season-christmas','season-newyear','season-valentine','season-whiteday']);
 const socialTitles=new Set(['研究室レク','創立記念日','忘年会の締切','バレンタイン','2月の差し入れ',
   'ホワイトデーのメッセージ','七夕の願い','年明け一通目','初書き']);
 function score(screen,s){
   if(screen==='alumni')return 'album';
   if(!s||screen==='title')return 'campus';
   if(s.m){
     const q=s.m.queue[0];
     // Stay with the hearing through the last question and the pause before the result.
     if(s.m.doc&&/^(博士論文(公聴会|再審査|の質疑応答|の審査)|質疑の前に|論文の、その先|後輩と確かめたこと|公聴会の壇上で|もう一度、審査の機会|再審査の結果)$/.test(q?.title))return 'defense';
     if(s.m.doc&&/^(公聴会|再審査)を終えて$/.test(q?.title))return 'graduation';
     if(s.m.done&&s.m.doc?.outcome&&!q)return 'album';
     if(s.m.done||s.m.stage==='meeting'||s.m.stage==='ceremony'||s.m.stage==='decision'&&s.m.doc?.degree.passed)return 'graduation';
     if(q?.recreation||socialTitles.has(q?.title)||q?.place==='moonview')return 'town';
     if(q?.place==='classroom')return 'stage';
     if(['cafe','home','river','shop','general','festival','christmas','bowling','lorentz','tanabata'].includes(q?.place))return 'town';
     if(['beamLab','beamRoom'].includes(q?.place))return 'beam';
     if(['macroLab','macroRoom'].includes(q?.place))return 'macro';
     if(['theory','beam','macro'].includes(s.m.lab))return s.m.lab;
     return q?.place==='lab'||s.m.month>=10||s.m.month<4?'lab':'campus';
   }
   if(s.phase==='end'||screen==='end')return 'graduation';
   const scene=screen==='event'?s.pending?.choice:screen==='receipt'?s.receipt?.event:null;
   if(scene?.type==='recovery')return ['yearEndMeeting','takeTime'].includes(scene.key)?'graduation':s.week>=27?'lab':'campus';
   const key=scene?.event?.key||scene?.key;
   if(['graduation','seniorFarewell','fermiFarewell'].includes(key))return 'graduation';
   if(['exam','midterm','slideFigure','defenseFigure','presentation','conference'].includes(key))return 'stage';
   if(townEvents.has(key))return 'town';
   const group=screen==='receipt'?s.receipt?.group:['action','event'].includes(screen)?s.pending?.group:null;
   if(!key && ['rest','work','shop'].includes(group))return 'town';
   return s.week>=27?'lab':'campus';
 }
 function reward(screen,s){
   if(screen==='item-insight')return 'idea';
   const c=screen==='event'?s.pending?.choice:screen==='master'?s.m.queue[0]||{changes:s.m.feedback}:null;
   if(c?.type==='recovery')return c.key==='exhausted'?'miss':undefined;
   if(c?.type==='fixedBeat'&&c.event?.key==='exam'&&c.remaining?.length===0)return c.pose==='joy'?'pass':'miss';
   if(c?.diploma&&c.actor==='me'||c?.key==='graduation'&&s.flags.delivered)return 'graduate';
   if(c?.waiverResult&&c.waiverResult!=='免除なし')return 'pass';
   if(c?.missingSlides)return 'miss';
   if(screen==='master'){
     if(c?.overlayPick)return;
     if(/^(初稿完成|修論の原稿完成|博士論文の原稿完成)$/.test(c?.title))return 'finish';
     if(/^(もう一度、審査の機会|測定を見直す|ノイズに埋もれた信号|作図を見送り|解析に苦戦|解析を保留)$/.test(c?.title))return 'miss';
     if(c?.title==='施設実験'&&c.actor==='prof'&&/スペクトルの形が変わってる/.test(c.text))return 'miss';
     if(c?.feature79||c?.title==='予想を超えた転移')return 'idea';
     if(c?.plotResult||c?.showFigureGrade&&c.figure)return 'figure';
     if(c?.measurements&&/^(測定成功|NMR再実験　測定成功|NMR測定　2／2|大型施設での共同測定|海外実験の成果)$/.test(c.title))return 'measure';
     if(/^(公聴会|再審査)を終えて$/.test(c?.title))return 'pass';
     if(/計算失敗$|^再審査の結果$/.test(c?.title))return 'miss';
     if(c?.title==='計算のひらめき'||c?.title==='網羅計算で新発見')return 'idea';
     if(/・計算成功$/.test(c?.title))return 'measure';
     // A comparison can also be displayed in a draft or a talk. Only
     // the actual joint analysis is a result outside the plotResult path.
     if(c?.comparison&&['doc:compare','doc:temperature','doc:paper:review'].includes(s.m.action?.id))return 'figure';
   }
   if(c?.type==='firstFigure')return 'idea';
   if(c?.type==='researchBeat'){
     // Shared dialogue type, including casual conversation. The second
     // line of a discovery repeats its plot but belongs to the student.
     if(c.key==='readingInsight'||c.key==='talkInsight')return 'idea';
     if(c.actor==='prof'&&c.title==='Editors’ Choice')return 'idea';
     if(c.actor&&c.actor!=='self'&&(
       c.rawId!=null&&c.title==='初めてのNMR信号'||
       c.figure&&(c.title==='重ねて見えたこと'||c.title?.endsWith('相図ができた！'))
     ))return 'idea';
     return;
   }
   const r=screen==='receipt'?s.receipt:null;
   if(!r&&!c)return;
   const changes=(r||c).changes||[];
   const up=changes.filter(v=>v.delta>0);
   if(up.some(v=>v.key?.startsWith('item:')))return 'item';
   if(r?.paperReturned)return 'miss';
   if(r?.paperCompleted||r?.event?.key==='submitThesis'&&s.flags.delivered)return 'finish';
   if(Number.isInteger(r?.figureIndex)||r?.upgradedFigures?.length)return 'figure';
   if(r?.rawId)return 'measure';
   if(r?.kind==='main'&&!r.progress&&r.id?.startsWith('r:measure:'))return 'miss';
   if(up.some(v=>v.key==='money'))return 'pay';
   if(up.length)return 'gain';
   if(changes.some(v=>v.delta<0))return 'miss';
 }
 // All checks refer to the scene being shown. Never inspect the hidden roll,
 // the future publication date or the next result to choose a winning cue.
 const ranks={helium:1,vacuum:1,synthesis:1,computation:1,mail:1,
   submit:2,review:2,cake:2,accepted:3,jsps:3,doctor:4};
 const isJob=id=>/^theory:run:(?:[4-9]|1[0-5])$/.test(id||'');
 function additional(screen,s,previous,started){
   // undefined falls through to the original cues. null suppresses a second
   // success on the same achievement, including the reply to a celebration.
   if(screen==='receipt'){
     const r=s?.receipt;
     if(r?.kind==='sub'&&/^campus:event:transfer:/.test(r.answerId)&&s.flags?.transferRequest)return 'helium';
     if(r?.kind!=='main'||r.progress||s.pending?.diverted)return;
     if(r.id==='r:prep')return 'vacuum';
     if(r.id?.startsWith('r:submit:')&&s.research?.submitted&&s.research.submission?.week===r.week)return 'submit';
   }
   if(screen==='event'){
     const c=s?.pending?.choice;
     if(c?.type!=='researchBeat')return;
     if(c.key==='paperCake'&&c.cake)return 'cake';
     if(c.key==='shareCake'&&c.cake)return null;
     if(c.title==='掲載論文への問い合わせ'&&s.research?.submission?.readerQuestion)return 'mail';
     if(c.title==='編集部からのメール'&&s.research?.submission?.notified){
       const result=globalThis.MPaper?.b4Result?.(s);
       return !result?null:result.value==='accepted'?'accepted':'review';
     }
   }
   if(screen!=='master')return;
   const m=s.m,q=m.queue[0],a=m.action;
   if(m.done)return null;
   if(!q)return;
   if(q.diploma==='博士'){
     const d=m.doc?.degree;
     return m.stage==='ceremony'&&d?.passed&&!d.failed&&q.actor==='prof'?'doctor':null;
   }
   // The two grant notices and their advisor's response share a heading.
   // The later payment summary has its own heading but also grantResult.
   if(q.grantResult&&q.actor==='me'&&q.grantResult==='採択'&&
      (q.title==='学振DC1の結果'||q.title==='学振DC2の結果'))return 'jsps';
   if(q.nextLabel==='結果を見る'||q.nextLabel==='メールを開く')return 'mail';
   if(q.actor==='me'&&m.doc?.career?.posts?.some(p=>
     p.kind==='pd'&&p.status==='offered'&&p.outcome==='offer'&&q.title===p.name+'の最終選考の結果')){
     // The mail, suspense, reveal and comment are separate queue entries.
     // Only the reveal is followed by the advisor for that selection.
     const next=m.queue[1];
     return next?.actor==='prof'&&next.title===q.title?'jsps':null;
   }
   if(q.reviewVerdict)return q.actor==='me'&&q.reviewVerdict==='accepted'?'accepted':'review';
   if(q.cake)return q.title==='論文ケーキ'?'cake':null;
   if(q.actor==='me'&&q.title==='掲載論文への問い合わせ')return 'mail';
   if(q.title==='卒研の研究室からメール'&&q.measurements)return 'mail';
   if(q.actor==='me'&&q.title==='申請完了'&&(m.dc1==='申請中'||m.grow==='申請中'))return 'mail';
   if(q.actor==='me'&&q.title==='海の向こうから'&&m.lab==='theory'&&m.theory?.shared)return 'mail';
   if(q.actor==='me'&&q.place==='home'&&q.title==='後輩からの採択報告'&&
      m.doc?.stories?.draftAdvice?.reported===m.w)return 'mail';
   if(q.actor==='me'&&q.place==='lab'&&(m.lab==='home'||m.lab==='macro')&&m.month===6){
     if(m.y===1&&m.week===2&&!q.title&&previous?.title==='当番表の空白'||
        m.y===2&&m.week===3&&q.title==='先週のお返し')return 'helium';
   }
   if(a&&m.stage==='acting'&&q.actor==='me'){
     const t=m.projects?.[m.active];
     if(a.id==='sci:synth'&&t?.key==='synth'&&t.batch&&q.title==='試料合成')return 'synthesis';
     if(a.id==='sci:prep'&&t?.kind==='arpes'&&m.lab==='beam'){
       // Only the fresh cleave and mounting involve the specimen itself.
       // Later preparations select angles, references, polarization or slots.
       const prep=q.changes?.find(v=>v.key==='level:prep');
       if(prep&&prep.delta>0&&prep.after-prep.delta<2)return 'synthesis';
     }
     if(a.id==='sci:prep'&&['resist','ac','nmr'].includes(t?.kind)&&
        (q.title==='測定準備'||q.title==='準備のやり直し'))return 'vacuum';
     if(/^paper:(submit|resubmit|direct|quick):/.test(a.id)){
       const [,key,index]=a.id.split(':');
       if(m.papers?.some(p=>p.first&&p.project===+index&&p.sent===m.w&&p.status==='review'&&
          (key==='submit'?!p.round:p.round>0)&&q.title===p.journal+(key==='submit'?'　投稿完了':'　再投稿')))return 'submit';
     }
   }
   // All 16 choices are indexed as 4*method+2*fine+wide. Method 0 is
   // handwritten. An action exists only after confirmation, even on failure.
   if(m.lab==='theory'&&isJob(a?.id)&&!started?.has(a)&&
      (m.stage==='acting'||m.stage==='after')&&m.theory?.serial>0){
     const method=Number(a.id.split(':')[2])>>2;
     const completed=m.theory.lastCompleted;
     if(m.theory.jobs?.some(j=>j.start===m.w&&j.method===method&&j.run===m.theory.serial)||
        completed?.method===method&&completed.w===m.w){
       started?.add(a);
       return 'computation';
     }
   }
 }
 function create(){
   const $=id=>document.getElementById(id);
   const opener=$('open-sound'),panel=$('sound-dialog'),mute=$('sound-mute'),status=$('sound-track');
   const api=window.AudioContext||window.webkitAudioContext;
   let prefs=preferences(),ctx,music,effects,active,target='campus',failure='',unavailable=!api;
   let prev,retryAfter=0;
   const buffers=new Map(),positions=new Map();
   const musicOn=()=>!prefs.muted&&prefs.music>0;
   const effectOn=()=>!prefs.muted&&prefs.effect>0;
   function showTrack(){
     const playing=active?.name===target && ctx?.state==='running';
     $('sound-playing').textContent=unavailable||failure===target?'':!musicOn()?'消音中':playing?'再生中':loading===target?'読込中':'';
     $('sound-preview').hidden=unavailable||!musicOn()||playing||loading===target;
     status.textContent=unavailable?'この環境では音声を再生できません':failure===target?'曲を読み込めませんでした':tracks[target];
   }
   function sync(){
     opener.dataset.silent=String(!musicOn()&&!effectOn());
     mute.setAttribute('aria-pressed',String(prefs.muted));
     mute.textContent=prefs.muted?'消音を解除':'すべて消音';
     for(const key of ['music','effect']){
       $('sound-'+key).value=prefs[key];
       $('sound-'+key+'-value').textContent=prefs[key]+'%';
     }
     $('sound-test').disabled=unavailable||!effectOn();
     showTrack();
   }
   function volumes(){
     if(!ctx)return;
     music.gain.setTargetAtTime(musicOn()?prefs.music/100:0,ctx.currentTime,.022);
     effects.gain.setTargetAtTime(effectOn()?prefs.effect/100:0,ctx.currentTime,.012);
   }
   // Load the short WAV files separately from the music cache. Offline decoding
   // never opens an audio output or asks the browser for autoplay permission.
   const samples=new Map(), decoded=new Map(), retry=new Map();
   const uiSounds=new Set(['tap','back','next']);
   const clips=['tap','next','back','start','drop','item','gain','miss','pay',
     'measure','figure','idea','finish','pass','graduate',...Object.keys(ranks)];
   let decoder=null, ticket=0, lastUi=-1, lastBig=-1;
   let lastName='', uiVoice, prizeVoice, dropVoice, transition=null;
   const clock=()=>performance.now()/1000;
   function loadEffect(name){
     if(decoded.has(name))return Promise.resolve(decoded.get(name));
     if(samples.has(name))return samples.get(name);
     if(clock()<(retry.get(name)||0))return Promise.resolve(null);
     const read=Promise.resolve().then(()=>PlayMedia.se(name)).then(bytes=>{
       const ac=decoder||ctx;
       if(!ac)return null;
       return new Promise((ok,fail)=>ac.decodeAudioData(bytes,ok,fail)).catch(err=>{
         // Some browsers support decoding on the live context only.
         if(ac===ctx)throw err;
         decoder=null;
         if(!ctx)return null;
         return PlayMedia.se(name).then(data=>new Promise((ok,fail)=>ctx.decodeAudioData(data,ok,fail)));
       });
     }).then(buf=>{
       if(buf)decoded.set(name,buf);
       retry.delete(name);
       return buf;
     }).catch(()=>{
       // A missing file is independent of the other samples and the music.
       retry.set(name,clock()+15);
       return null;
     }).finally(()=>samples.delete(name));
     samples.set(name,read);
     return read;
   }
   function preload(){
     if(!api)return;
     if(!ctx&&!decoder){
       const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
       if(Offline)try{decoder=new Offline(2,1,48000);}catch{}
     }
     if(ctx||decoder)for(const name of clips)loadEffect(name);
   }
   function retire(v){
     if(!v||!ctx||v.ended)return;
     const now=ctx.currentTime;
     try{
       if(v.time>now)v.src.stop(now);
       else{
         v.env.gain.cancelScheduledValues(now);
         v.env.gain.setValueAtTime(v.env.gain.value,now);
         v.env.gain.linearRampToValueAtTime(0,now+.009);
         v.src.stop(now+.010);
       }
     }catch{}
     v.ended=true;
   }
   // A separate gain stage leaves the music preference, track changes,
   // source positions and the player's mute state completely independent.
   let duck, duckOwner, noticeVoice, waiting;
   const seen=new WeakSet(), launched=new WeakSet();
   const priority=n=>ranks[n]??0;
   function restoreBed(v){
     if(!duck||!duckOwner||duckOwner!==v)return;
     duckOwner=null;
     const t=ctx.currentTime;
     duck.gain.cancelScheduledValues(t);
     duck.gain.setTargetAtTime(1,t,.115);
   }
   function lowerBed(v){
     const g=duck.gain,t=ctx.currentTime;
     const level=v.name==='doctor' ? .32 : .43;
     duckOwner=v;
     g.cancelScheduledValues(t);
     // When mail and the verdict share a single screen, the mail is dry.
     g.setTargetAtTime(level,v.time,.038);
     g.setTargetAtTime(1,v.until,.115);
   }
   function silence(){
     ++ticket;waiting=null;
     retire(uiVoice);retire(prizeVoice);retire(dropVoice);retire(noticeVoice);
     restoreBed(duckOwner);
     uiVoice=prizeVoice=dropVoice=noticeVoice=null;
     lastBig=lastUi=-1;
   }
   function playSample(name,buffer,when,offset=0,limit=0){
     if(!buffer||!ctx||document.hidden||!effectOn()||offset>=buffer.duration)return null;
     try{
       const src=ctx.createBufferSource(),env=ctx.createGain();
       const duration=limit||buffer.duration-offset;
       const voice={src,env,time:when,name,ended:false,until:when+duration};
       src.buffer=buffer;src.connect(env);env.connect(effects);
       src.onended=()=>{
         voice.ended=true;
         restoreBed(voice);
         src.disconnect();env.disconnect();
       };
       if(offset>0){
         env.gain.setValueAtTime(0,when);
         env.gain.linearRampToValueAtTime(1,when+.003);
       }
       if(limit){
         env.gain.setValueAtTime(1,when+limit-.055);
         env.gain.linearRampToValueAtTime(0,when+limit);
         src.start(when,offset,limit);
       }else src.start(when,offset);
       return voice;
     }catch{return null;}
   }
   function nearDrop(now){
     return transition?.voice && now>transition.at-.11 && now<transition.at+.40;
   }
   function effect(name){
     if(!name||!ctx||!effectOn()||document.hidden)return;
     const small=uiSounds.has(name),now=clock(),rank=priority(name);
     const live=prizeVoice&&!prizeVoice.ended&&prizeVoice.until>ctx.currentTime;
     // No stale decode or repeated key can cut off a higher-tier voice.
     if(waiting&&now-waiting.at<.48&&waiting.rank>rank)return;
     if(live&&priority(prizeVoice.name)>rank)return;
     if(small){
       if(now-lastUi<.070||now-lastBig<.125||nearDrop(now))return;
       lastUi=now;
     }else{
       if(lastName===name&&now-lastBig<.135)return;
       lastBig=now;lastName=name;
       retire(uiVoice);
     }
     const request=++ticket;
     waiting={rank,at:now};
     const play=buf=>{
       if(request!==ticket)return;
       waiting=null;
       if(!buf||!effectOn()||document.hidden||clock()-now>(small ? .120 : .48))return;
       if(small){
         if(nearDrop(clock()))return;
         retire(uiVoice);
         uiVoice=playSample(name,buf,ctx.currentTime);
       }else{
         retire(prizeVoice);retire(noticeVoice);
         restoreBed(prizeVoice);
         const t=ctx.currentTime;
         // No extra dialogue is inserted. Every editorial outcome starts
         // with the same notification. Only a revealed first-author acceptance
         // continues into the jingle. The two samples never overlap.
         noticeVoice=name==='accepted'&&decoded.has('review')?
           playSample('review',decoded.get('review'),t,0,.32):null;
         prizeVoice=playSample(name,buf,noticeVoice?noticeVoice.until:t);
         if(prizeVoice&&rank>=3)lowerBed(prizeVoice);
       }
     };
     if(decoded.has(name))play(decoded.get(name));
     else loadEffect(name).then(play);
   }
   function cancelDrop(stopAll=false){
     const d=transition;
     if(!d)return;
     clearTimeout(d.timer);
     if(stopAll||clock()<d.at)retire(d.voice);
     transition=null;
   }
   // Use the point whose animation starts at zero resistance. An early sample's
   // animation can already be finished and its currentTime clamped to the end.
   const zeroPoint=()=>document.querySelector('.monitor-sample[cx="158"][cy="176"]');
   function monitorCue(){
     cancelDrop(true);
     if(!api||document.hidden||!effectOn())return;
     const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
     // js/016 starts the steep sweep at 1.830 s. The first zero-resistance
     // point arrives 10,560 frames later at 48 kHz.
     const node=zeroPoint();
     const d=transition={at:clock()+(reduced?0:1.830),node};
     if(reduced){++ticket;retire(uiVoice);}
     function schedule(buf){
       if(!buf||transition!==d||!ctx||!effectOn()||document.hidden)return;
       const now=clock();
       // Prefer the real CSS animation clock when style calculation was delayed.
       let anim,ts;
       try{anim=node?.getAnimations?.().find(a=>a.animationName==='monitor-measure');}catch{}
       try{ts=ctx.getOutputTimestamp?.();}catch{}
       if(!reduced&&anim?.playState!=='finished'&&Number.isFinite(anim?.currentTime))d.at=now+1.830-anim.currentTime/1000;
       const acNow=ctx.currentTime;
       const latency=Math.max(0,Math.min(.25,(ctx.baseLatency||0)+(ctx.outputLatency||0)));
       const actual=ts?.performanceTime>0&&ts.contextTime>0&&Math.abs(ts.performanceTime/1000-now)<.3;
       const aim=reduced?acNow:actual?ts.contextTime+(d.at-ts.performanceTime/1000):acNow+(d.at-now)-latency;
       const skip=Math.max(0,acNow-aim);
       if(skip>.185)return;
       retire(dropVoice);
       dropVoice=d.voice=playSample('drop',buf,Math.max(acNow,aim),skip);
     }
     function queue(){
       if(transition!==d)return;
       if(decoded.has('drop'))schedule(decoded.get('drop'));
       else loadEffect('drop').then(schedule).catch(()=>{});
     }
     // Wake in advance. The scheduled source starts on the audio clock.
     if(reduced)queue();
     else d.timer=setTimeout(queue,1380);
   }
   function operation(cue,event){
     const before=ticket,at=clock();
     setTimeout(()=>{
       if(before===ticket&&clock()-at<.15&&(!event||event.defaultPrevented)&&clock()-lastBig>=.125&&!nearDrop(clock()))effect(cue);
       change();
     },0);
   }
   // Hold only the last two decodes. Remember the playhead even if the buffer
   // was evicted, so returning from a short errand continues the previous bar.
   function load(name){
     let entry=buffers.get(name);
     if(entry)buffers.delete(name);
     else entry=PlayMedia.audio(name).then(data=>new Promise((resolve,reject)=>ctx.decodeAudioData(data,resolve,reject)));
     buffers.set(name,entry);
     if(buffers.size>2)buffers.delete(buffers.keys().next().value);
     return entry;
   }
   let loading='';
   async function change(){
     if(!ctx||document.hidden||!musicOn()||active?.name===target||loading===target)return;
     if(target===failure&&Date.now()<retryAfter)return;
     const name=target;
     loading=name;
     showTrack();
     try{
       const buffer=await load(name);
       if(target!==name||document.hidden||!musicOn()||active?.name===name)return;
       const src=ctx.createBufferSource(),fade=ctx.createGain(),time=ctx.currentTime;
       src.buffer=buffer;src.loop=true;src.connect(fade);fade.connect(music);
       const offset=(positions.get(name)||0)%buffer.duration;
       fade.gain.setValueAtTime(0,time);
       const ramp=active ? .48 : .28;
       fade.gain.linearRampToValueAtTime(1,time+ramp);
       src.start(time,offset);
       if(active){
         const previous=active;
         positions.set(previous.name,time-previous.started);
         previous.fade.gain.cancelScheduledValues(time);
         previous.fade.gain.setValueAtTime(Math.min(1,(time-previous.entered)/previous.ramp),time);
         previous.fade.gain.linearRampToValueAtTime(0,time+.42);
         previous.src.stop(time+.43);
       }
       active={name,src,fade,entered:time,started:time-offset,ramp};
       failure='';
     }catch{
       buffers.delete(name);
       if(target===name){failure=name;retryAfter=Date.now()+15000;}
     }finally{
       if(loading===name)loading='';
       showTrack();
     }
   }
   function unlock(){
     if(unavailable||document.hidden||(!musicOn()&&!effectOn()))return;
     try{
       if(!ctx){
         ctx=new api();
         ctx.onstatechange=showTrack;
         music=ctx.createGain();effects=ctx.createGain();
         music.gain.value=effects.gain.value=0;
         duck=ctx.createGain();duck.gain.value=1;
         music.connect(duck);duck.connect(ctx.destination);effects.connect(ctx.destination);
         volumes();preload();
       }
       if(ctx.state!=='running')ctx.resume().catch(()=>{});
     }catch{unavailable=true;sync();}
   }
   function saveSettings(){
     try{localStorage.setItem(storageKey,JSON.stringify(prefs));}catch{}
     if(!effectOn()){silence();cancelDrop(true);}
     unlock();volumes();sync();change();
   }
   // Keep identity in memory only. The queue is serialized by the original
   // game, but a save opened on a result is not a new award.
   function remember(s){
     const q=s?.m?(s.m.queue?.[0]||s.m.feedback):s?.receipt||s?.pending?.choice;
     if(q&&typeof q==='object')seen.add(q);
     if(isJob(s?.m?.action?.id))launched.add(s.m.action);
     prev=s?.phase==='week'&&s.itemInsight?'item-insight':q;
     silence();cancelDrop(true);
   }
   function scene(screen,s,monitor,inspecting=false){
     target=score(screen,s);
     showTrack();change();
     if(inspecting)return;
     const step=monitor?'monitor':screen==='event'?s.pending?.choice:screen==='receipt'?s.receipt:screen==='master'?s.m.queue[0]||s.m.feedback||screen:screen;
     if(monitor){
       if(prev!=='monitor'||transition?.node!==zeroPoint())monitorCue();
     }else{
       if(transition)cancelDrop();
       if(step!==prev){
         const object=step!==null&&typeof step==='object';
         if(!object||!seen.has(step)){
           if(object)seen.add(step);
           const special=additional(screen,s,prev,launched);
           const name=special===undefined?reward(screen,s):special;
           if(waiting){++ticket;waiting=null;}
           effect(name);
         }
       }
     }
     prev=step;
   }
   // The browser requires a user gesture. Opening settings first stays quiet
   // so a player can mute before beginning or continuing a save.
   opener.addEventListener('click',()=>{sync();panel.showModal();});
   $('sound-close').addEventListener('click',()=>panel.close());
   panel.addEventListener('click',e=>{if(e.target===panel)panel.close();});
   mute.addEventListener('click',()=>{prefs.muted=!prefs.muted;saveSettings();});
   for(const key of ['music','effect']){
     $('sound-'+key).addEventListener('input',e=>{
       prefs[key]=Number(e.target.value);
       saveSettings();
     });
   }
   $('sound-effect').addEventListener('change',()=>effect('gain'));
   $('sound-preview').addEventListener('click',()=>{retryAfter=0;unlock();change();});
   $('sound-test').addEventListener('click',()=>{unlock();effect('item');change();});
   document.addEventListener('click',e=>{
     if(panel.open||opener.contains(e.target))return;
     const control=e.target.closest('button,[data-advance-surface],summary');
     if(!control||control.disabled)return;
     unlock();
     const act=control.dataset.do||'';
     const cue=/back|cancel|^title$|^home$/.test(act)?'back':
       (act==='event-choice'&&control.dataset.id==='continue'&&globalThis.Turns?.canAdvance(prev))||
       (act==='mx-reply'&&!control.dataset.id)||['next','action-advance','intro-next','theme-guide-next','reunion-next','memory-next'].includes(act)||control.hasAttribute('data-advance-surface')?'next':
       ['enroll','master-enroll','theme-set','slot-open'].includes(act)?'start':act==='use'?'item':'tap';
     // Render first. A result chime takes priority over the button sound.
     operation(cue);
   },true);
   document.addEventListener('keydown',e=>{
     if(e.repeat||panel.open||e.target.closest?.('button,input,select,textarea,summary')||![' ','Enter'].includes(e.key))return;
     unlock();change();
     if(!e.altKey&&!e.ctrlKey&&!e.metaKey)operation('next',e);
   },true);
   document.addEventListener('visibilitychange',()=>{
     if(!ctx)return;
     if(document.hidden){silence();cancelDrop(true);ctx.suspend().catch(()=>{});}
     else {unlock();change();}
   });
   sync();preload();
   return {scene,remember,isOpen:()=>panel.open};
 }
 return {create,score,reward};
})();

