
/* Each week is a serializable queue: incoming mail, choices, one action,
   and end-of-week submissions. Saves can be resumed between any two lines. */
(()=> {
'use strict';
const months=[4,5,6,7,8,9,10,11,12,1,2,3], cal=[null];
for(let y=1;y<=7;y++)for(const month of months)for(let week=1;week<=([5,7,8,12].includes(month)?5:4);week++)cal.push({y,month,week});
const at=(y,month,week)=>cal.findIndex(d=>d&&d.y===y&&d.month===month&&d.week===week);
const juniorTalk=(m,y=m.y)=>at(y,2,m.lab==='macro'?3:1);
// The application opens in March, with submission and results in the next academic year.
const jsps=y=>({open:at(y,3,2),due:at(y+1,5,4),result:at(y+1,9,4)});
const grade=y=>y===0?'B4':y<=2?'M'+y:'D'+(y-2);
// The end of the current course, including a confirmed fourth/fifth year.
const limit=m=>m.doc?52*Math.max(5,m.y):104;
const date=w=>{const d=cal[w];return d?grade(d.y)+'　'+d.month+'月 第'+d.week+'週':w>104?'修了後':'卒業前'};
const labs={theory:'物性理論研',home:'固体量子研',macro:'マクロ量子研',beam:'量子ビーム研'};
const modules=s=>({...(globalThis.LabMargins?{margin:LabMargins}:{}),sci:MScience,paper:MPaper,event:MEvents,life:MLife,social:MSocial,...(globalThis.MOverlay?{overlay:MOverlay}:{}),base:base,
 ...(globalThis.MTA?{ta:MTA}:{}),
 ...(globalThis.LabSeminar?{seminar:LabSeminar}:{}),
 ...(s?.m?.doc?{doc:Doctor,degree:DDegree,djob:DCareer}:{}),
 ...(globalThis.MCampusLife?{campusLife:MCampusLife}:{}),
 ...(s?.m?.lab==='theory'?{theory:MTheory}:{}),
 ...(s?.m?.doc&&globalThis.MOverseas?{travel:MOverseas}:{}),
 ...(globalThis.LabFaculty?{faculty:LabFaculty}:{})});
const who=(s,id)=>id==='me'||id==='self'?Art.person(s,'self'):id?(MSocial.person(s,id)||Art.person(s,id)):null;
function say(s,actor,text,place='room',title=''){
 const q={actor:actor||'',text:String(text||''),place,title};
 if(s.m.lab==='theory'){
   q.title=MTheory.wording(q.title||'',s,q);q.text=MTheory.wording(q.text,s,q);
 }
 const side=globalThis.LabMemories?.marker(s,q);
 if(side)q.side=side;
 s.m.queue.push(q);return q;
}
function ask(s,actor,text,choices,place,title){
 const q=say(s,actor,text,place,title);
 q.choices=choices;return q;
}
function force(s,id,label,desc){if(s.m.force)return false;s.m.force={id,label,desc};return true}
// Advanced training still yields at least one point. Do not reduce the
// gains from a low starting value, energy recovery, income or penalties.
const advanced=(s,key,n)=>{
 const base=['exp','analysis','read'].includes(key)&&s.stats[key]>=125&&n>1?n-1:n;
 return (s.flags?.superHard||s.flags?.superEasy)&&Object.hasOwn(G.names,key)?G.growth(s,Math.round(base)):base;
};
const energyCost=(s,n)=>s.flags.superHard||s.flags.superEasy?G.effort(s,n):s.flags.hard?Math.ceil(n*1.25):n;
function gain(s,key,n){
 if(!Number.isFinite(n))throw Error('増減値が不正 '+key);
 n=Math.round(advanced(s,key,n));
 let obj=key==='money'||key==='energy'?s:s.stats;
 if(!(key in obj))throw Error('未知の能力 '+key);
 if(key==='energy'&&n<0)n=-energyCost(s,-n);
 const before=obj[key];
 obj[key]=Math.min(key==='energy'?100:key==='money'?99999999:999,Math.max(0,before+n));
 return obj[key]-before;
}
function bond(s,id,n){const v=s.bonds[id]||0;s.bonds[id]=Math.max(0,Math.min(100,v+n));return s.bonds[id]-v;}
function has(s,id){return s.items.some(i=>i.id===id&&(i.available??0)<=s.week+s.m.w-1)}
// Only the milestone catalogue defines titles and points. The shared
// ledger tracks ownership independently of these per-playthrough records.
function badgeRecord(id){
 const item=Milestones.list.find(a=>a.id===id);
 if(item)return {title:item.title,points:item.points};
}
function achieve(s,id,after){
 if(s.m.badges[id])return;
 const record=badgeRecord(id);
 if(!record)return;
 if(after)after.grantBadge={id,...record};
 else s.m.badges[id]=record;
}
function refreshBadges(m){
 // Repair metadata in place, without earning or disclosing pending awards.
 for(const [id,record] of Object.entries(m.badges||{})){
   if(record&&typeof record==='object')Object.assign(record,badgeRecord(id));
 }
 for(const q of m.queue)if(q.grantBadge)Object.assign(q.grantBadge,badgeRecord(q.grantBadge.id));
}
function selectionMail(s,name,{place='home',title='新着メール',late=false}={}){
 const subject=name+(name.endsWith('選考')?'':'の選考')+'結果について';
 const news=late?'お、メールが届いてた。':'お、メールが届いてる。';
 const mail=say(s,'me',news+'……「'+subject+'」……！　どれどれ。',place,title);
 mail.nextLabel='メールを開く';
 return mail;
}
// Decide only once in the weekly update, but let the player open the notice.
// The two lead-in scenes must be identical for either outcome, even on reload.
function applicationResult(s,{name,week,grant,ok,reaction,comment}){
 const title=name+'の結果';
 selectionMail(s,name,{place:'room',title,late:s.m.w>week}).nextLabel='結果を見る';
 const pause=say(s,'me','……','room',title);
 const result=say(s,'me',reaction||(ok?'採択だ！　やったー！':'不採択か……。悔しいな。'),'room',title);
 const advisor=say(s,'prof',comment,'room',title);
 if(grant){
   result.grantResult=advisor.grantResult=ok?'採択':'不採択';
   // Awards are checked on every render, including the title screen.
   if(ok)achieve(s,'grant-'+grant,pause);
 }
}
function photo(s){
 const values={...s.stats,energy:s.energy,money:s.money,inventory:MLife.inventory(s)};
 for(const id in s.bonds)values['@'+id]=s.bonds[id];
 return values;
}
const mTheoryName=(s,key)=>s.m.lab==='theory'&&key==='exp'?'計算力':G.names[key];
function diff(s,before=s.m.before){
 const changes=[];
 function track(key,label,value,old){
   const delta=value-old;
   if(delta)changes.push({key,label,delta,after:value});
 }
 for(const key in G.names)track(key,mTheoryName(s,key),s.stats[key],before[key]);
 track('energy','体力',s.energy,before.energy);
 track('money','所持金',s.money,before.money);
 for(const id in s.bonds){
   const value=s.bonds[id],old=before['@'+id]||0;
   if(value!==old)track('bond:'+id,(who(s,id)?.name||id)+'との親密度',value,old);
 }
 // Legacy weeks have no inventory baseline. Never announce all inherited
 // belongings as new gifts on a load, or count a used coupon as a reward.
 if(before.inventory)for(const [id,count] of Object.entries(MLife.inventory(s))){
   const old=before.inventory[id]||0;
   if(count>old)track('item:'+id,MLife.itemName(id)||id,count,old);
 }
 return changes;
}
function sceneLog(s,q){
 if(!q||q.overlayPick||q.paperPickerVersion||q.thesisPick)return null;
 const m=s.m,person=who(s,q.actor),speaker=person?.name||q.actor;
 const review=q.reviewVerdict&&globalThis.MPaper?.decision?.(q.reviewVerdict);
 const title=q.title||m.action?.label||labs[m.lab];
 // The invitation, pair selection and result have different captions.
 const side=q.recreation?MSocial.recreationTitle(m):q.side;
 return {week:51+m.w,title:review?title+'　'+review.en:title,
   lines:[{speaker,actor:person?.id,text:q.text}],changes:q.changes,...(side?{side,place:q.place,pet:q.pet}:{})};
}
const feedback=s=>s.m.feedback||[];
// Multiple publications can arrive in a single weekly update. Keep each
// purchase, party and gift on the scene where it happened.
function sceneReward(s,q,perform){
 const before=photo(s);
 perform();
 q.changes=diff(s,before);
}
// A single call can produce several lines, or no lines at all (e.g. a monthly
// payment). Attach the results to this call only, before the next event runs.
// These are snapshots of applied deltas, so reloading never awards them again.
function report(s,perform,title,firstResult=false){
 const m=s.m,first=m.queue.length,before=photo(s);
 const deposits=()=>m.doc?.funding?.paid??m.life?.paid;
 const paid=deposits();
 const outcome=perform();
 const changes=diff(s,before);
 if(!changes.length)return;
 // These invitations start a separate event after this week's activity.
 // Their own rewards are computed later, only after the player replies.
 const lines=m.queue.slice(first).filter(q=>!q.nagiIntro&&!q.nagiPlot&&!q.overlayPick&&!q.paperPickerVersion&&!q.thesisPick&&
   !q.choices?.some(c=>/^(?:social:camp$|event:xmas:)/.test(c.id)));
 // A one-week calculation produces its result in after(), after this call.
 // Its cost belongs on that result, even if other scenes intervene.
 if(!lines.length&&outcome?.deferredScene)lines.push(outcome.deferredScene);
 const silent=[];
 const recorded=lines.flatMap(q=>q.changes||[]);
 for(const change of changes){
   for(const prior of recorded)if(prior.key===change.key)change.delta-=prior.delta;
   if(!change.delta)continue;
   let scene=firstResult?lines[0]:lines.at(-1);
   if(change.key.startsWith('item:')){
     scene=lines.find(q=>q.text.includes(change.label))||scene;
   }else if(change.key==='money' && deposits()!==paid){
     scene=lines.find(q=>q.title?.includes('振込'));
   }
   if(scene)(scene.changes??=[]).push(change);
   else silent.push(change);
 }
 if(silent.length){
   (m.feedback??=[]).push(...silent);
   DialogueLog.record(s,{week:51+m.w,title:title||'今週の変化',lines:[],changes:silent});
 }
}
// Older saves kept the start of the week but no per-scene breakdown.
// Preserve the measurable balance in the menu, and mark only gifts that
// are both explicitly named by a pending scene and still in the inventory.
function restoreFeedback(s){
 const m=s.m;
 // Old saves can still contain last week's tiles alongside a new deposit.
 // Only keep changes recorded without a speaking scene in this week.
 if(m.feedback?.length&&s.dialogueLog?.scenes){
   const current=s.dialogueLog.scenes.filter(q=>q.week===51+m.w&&!q.lines.length).flatMap(q=>q.changes||[]);
   m.feedback=m.feedback.filter(a=>current.some(b=>b.key===a.key&&b.delta===a.delta&&b.after===a.after));
   if(!m.feedback.length)delete m.feedback;
 }
 if(!m.before || m.before.inventory)return;
 m.before.inventory=MLife.inventory(s);
 if(m.done)return;
 const totals=diff(s);
 if(totals.length){
   m.feedback=totals;
   DialogueLog.record(s,{week:51+m.w,title:'今週ここまでの変化',lines:[],changes:totals});
 }
 for(const q of m.queue){
   if(q.overlayPick || q.changes)continue;
   for(const [id,after] of Object.entries(m.before.inventory)){
     const name=MLife.itemName(id);
     if(!name || !q.text?.includes('「'+name+'」を受け取った。') &&
        !(q.title==='買い物' && q.text?.includes(name+'を') && q.text.includes('円で購入した。')))continue;
     (q.changes??=[]).push({key:'item:'+id,label:name,delta:1,after});
   }
 }
}
function run(s,mode,item){
 const target=modules(s)[item.id.split(':')[0]];
 if(!target?.[mode])throw Error('未登録の行動 '+item.id);
 const m=s.m,tail=m.queue.splice(0);
 // A new insight following a literature search has its own line. Keep
 // the skill gains and energy cost on the search itself.
 report(s,()=>target[mode](s,item.id,item.config),item.label,item.id==='sci:read');
 // Keep optional dialogue after the result and before any trip home.
 if(mode==='doAction'&&!item.free)globalThis.MCampusLife?.researchScene?.(s);
 m.queue.push(...tail);
}
const arrival={
 theory:'物理棟の階段をもう一階。黒板いっぱいの式の隅に、小さな猫の落書き。その隣に、自分の名前を見つけた。',
 home:'入学式の帰り道、足は勝手にいつもの研究室へ。昨日までと同じ扉なのに、今日はちょっと緊張する。',
 macro:'大学が変わると、研究室にたどり着くのもひと苦労や。構内図を畳んだところで、ドアの向こうから聞き覚えのある声がした。',
 beam:'通い慣れたキャンパス。つい固体量子研の方に曲がりかけた。新しい研究室の前には大きなカレンダー。赤い丸が二週間ずつ。これ、全部実験の日かな。'
};
const firstDay=lab=>arrival[lab]+'　今日から'+labs[lab]+'のM1だ。';
function week(s){
 const m=s.m;
 delete m.feedback;
 Object.assign(m,cal[m.w],{force:null,stage:'plan',before:photo(s),action:null});
 // Travel occupies the whole week. Paper decisions and grant deposits
 // still arrive on time. Save in-person celebrations for the return.
 const abroad=m.doc&&globalThis.MOverseas?.away(s);
 // A four-week trip skips the social calendar. A recovery break may
 // skip August entirely. Honour a July wish even in those weeks.
 if(m.social?.wish){
   const due=at(m.y,8,1);
   if(m.w>due||m.w===due&&abroad)report(s,()=>MSocial.grantWish(s,abroad?'abroad':'return'));
 }
 if(abroad){
   if(m.week===1)m.life.flea='';
   report(s,()=>Doctor.deposit(s));
   report(s,()=>MPaper.week(s));
   m.queue=m.queue.filter(q=>{
     if(q.cake&&q.place==='room'){
       q.text=q.text.replace('今日、初めての','出張中に、初めての').replace('今日で','今回で');
       (m.returnParty??=[]).push(q);
       return false;
     }
     return true;
   });
   report(s,()=>globalThis.MTA?.week(s));
   MSocial.beamCelebration(s,true);
   report(s,()=>MOverseas.week(s));
   return;
 }
 if(m.returnParty?.length&&!MSocial.atBeamline(m)){
   const facility=m.returnParty.some(q=>q.facilityReturn);
   say(s,'me','研究室に帰ると、もうお皿が並んでる。出張中に出た論文のお祝い、待っててくれたんや。','room',facility?'施設実験を終えて、みんなと':'帰国して、みんなと');
   for(const q of m.returnParty)MSocial.returnCake(s,q);
   delete m.returnParty;
 }
 if(m.w===53)m.m1Stats={...s.stats};
 if(m.w===1){
  say(s,'me',firstDay(m.lab),'room','大学院入学式');
  say(s,'prof',m.lab==='theory'?'ようこそ、物性理論研究室へ。ここの黒板、途中の式も残しておいてな。どこでつまずいたかが、いちばん面白いから。':m.lab==='home'?'入学おめでとう。卒論を出して、少しはゆっくりできた？　今日は、これから何を調べたいか聞かせてもらおうか。':m.lab==='beam'?'ああ、赤い丸？　あれがうちのビームタイム。施設に行ったら、みんなで交代しながら測るんです。':'ようこそ。今日はひとりずつ、どんな試料を作ってるか聞いて回ってみて。顔と名前もすぐに覚えられるよ。','room','新しい机');
  if(m.lab==='theory')MTheory.tour(s);else if(m.lab!=='home')MSocial.firstTour?.(s);
 }
 if(m.w===53){
  const spring={theory:'去年の自分が悩んでいた式を、新しく来た後輩と一緒に追っている。黒板の前に立つ側になったんやな。',home:'座席表から、見慣れた先輩の名前がいくつか消えた。次にこの部屋を出ていくのは、自分たちか。',macro:'去年は構内図を片手に迷ってたのに、今朝は新入生に実験室までの近道を教えてた。',beam:'鏡さんの名前が座席表から消えた。実験の引き継ぎノート、何度も読み返してしまう。'};
  say(s,'me','今日からM2。'+spring[m.lab],'room','研究室の座席表');
 }
 for(const mod of Object.values(modules(s)))if(mod.week)report(s,()=>mod.week(s));
 if(m.lab==='theory'){
   MTheory.forceHand(s);
   // Reports arrive after the paper module runs. Reconcile only after the
   // scheduled dialogue, so the new candidate cannot cause extra advice or RNG.
   MPaper.returningAuthor(m,true);
 }
 if(m.w===53&&s.flags.hard)say(s,'me','M2になると何かと忙しい。今のうちに、ちゃんと休む日も決めとこう。');
}
// Version-one saves contain the actual lines of pending and completed
// conversations. Update wording without re-running events, payment or review.
// Figures, paper summaries and pending dialogue can contain copies of these
// lines. Only migrate the exact generated wording, leaving data untouched.
function restoreSavedPhrases(record,oldNmr){
 if(!record||typeof record!=='object')return;
 for(const key of Object.keys(record)){
   const value=record[key];
   if(typeof value==='string'){
     if(value.includes('共同測定による電子構造の解析'))
       record[key]=value.replace(/共同測定による(?=電子構造の解析・第\d+報)/g,'');
     if(value.includes('この比較図を論文に使うと「理論の検証」'))
       record[key]=record[key].replace('この比較図を論文に使うと「理論の検証」＋1。','どの特徴が共通しているかな？');
     if(value.includes('別物質')||value.includes('新しい超伝導体の試料合成'))
       record[key]=record[key].replaceAll('新しい超伝導体の試料合成','新物質合成').replace(/（別物質\s*(\d+)）/g,'（テーマ$1）');
     if(oldNmr&&value.includes('卒研試料のNMR測定'))record[key]=record[key].replaceAll('卒研試料のNMR測定','超伝導体のNMR測定');
     if(value.includes('一度上がった転移温度がまた下がった！'))
       record[key]=record[key].replace(/(一度上がった転移温度がまた下がった！)　[0-9.]+ Tの前後をもう少し細かく測ってみよう。/g,'$1');
   }else if(key!=='points'&&key!=='fitPoints')restoreSavedPhrases(value,oldNmr);
 }
}
function refreshText(s){
 const m=s.m;
 if(!m)return s;
 refreshBadges(m);
 if(!(m.storyRevision>=4)){
   WeekEvents.restoreExamScenes(s);
   for(const q of m.queue){
     if(q.title==='大学院入学式'&&q.actor==='me')q.text=firstDay(m.lab);
     if(q.actor==='卒研の指導教員'&&m.lab!=='home')q.actor='homeProf';
   }
 }
 if(!(m.storyRevision>=7)){
   const oldNmr=!(m.storyRevision>=3);
   restoreSavedPhrases(m,oldNmr);
   restoreSavedPhrases(s.dialogueLog,oldNmr);
 }
 if(m.lab==='theory')for(const q of m.queue)
   if(q.title==='修士課程修了式'&&q.actor==='me'&&!q.text)q.text=theorySpring;
 if(m.doc?.masters)m.doc.masters.look??={...s.player};
 restoreFeedback(s);
 Research.syncResistanceFigures(s);
 MScience.restoreMeasurements?.(s);
 globalThis.MOverlay?.restorePrecision?.(s);
 globalThis.MPaper?.restore?.(s);
 globalThis.LabMargins?.restore?.(s);
 if(m.doc)globalThis.DDegree?.restore?.(s);
 globalThis.MEvents?.restoreMeetings?.(s);
 if(m.doc){
   globalThis.Doctor?.restore?.(s);
   globalThis.DCareer?.restore?.(s);
 }
 if(m.done&&!m.recoveryEnding&&!m.completed&&!m.doc)m.destination=m.career?.noDegreeJob?m.career.company:'修士課程を継続';
 if(MSocial.restore?.(s)&&!m.queue.length&&!m.done&&m.stage!=='plan')pump(s);
 // The facility confirmation stores its rendered text in existing saves.
 for(const q of m.queue)for(const opt of q.choices||[]){
   if(opt.id?.startsWith('event:beamConfirm:')&&opt.desc)
     opt.desc=opt.desc.replace(/成功率\s*(\d+(?:\.\d+)?)[%％]/,(_,value)=>'成功率 '+Research.chanceBand(Number(value),s.flags?.superEasy));
 }
 globalThis.MLife?.restoreDeadlines?.(s);
 if(m.storyRevision>=2){
   m.storyRevision=Math.max(m.storyRevision,7);
   return s;
 }
 Research.restoreStoryText(s,'初めての図ができた！　これで発表のスライドも作れるぞ。');
 function line(text,title){
  if(typeof text!=='string')return text;
  if(title==='奨学金の返還免除審査'&&m.waiver)return '奨学金の返還免除審査の結果が届いた。今回は「'+m.waiver+'」だった。';
  return text.replace(/修論発表時に、研究実績\d+点と発表\d+点で返還免除を審査します。/g,'返還免除の審査では研究の成果と修論発表の内容をあわせて見ます。')
   .replace(/\n資料 \d+点・発表力 [^\n]+/g,'')
   .replace(/能力がそれぞれ4下がった。|合成成功率が\d+ポイント上がった。/g,'')
   .replace(/査読の結果、今回はリジェクトです。同じ難度か、それより下の別誌に投稿できます。/g,'今回はリジェクトです。ほかの投稿先を検討しよう。')
   .replace(/卒研の原稿はLv\.\d+まで書けているね。/g,'卒研の原稿、ここまで書けてたんやね。')
   .replace(/([　 ])親密度 [−＋-]\d+/g,'')
   .replace(/　全能力＋10|　体力全回復・全能力−10/g,'');
 }
 for(const q of [...m.queue,...(s.dialogueLog?.scenes||[])]){
   if(q.title)q.title=line(q.title);
   if(q.text)q.text=line(q.text,q.title);
   for(const row of q.lines||[])if(row?.text)row.text=line(row.text,q.title);
   for(const o of q.choices||[]){
    if(o.id==='life:loan:yes')o.desc='今月から修士2年の3月まで、毎月初めに振り込まれる。';
    else if(o.id==='life:loan:no')o.desc='手元のお金とバイト代でやりくりしよう。';
    else if(/[%％]|確率|実績を解除|[＋−]\d|[0-9]点|体力と親密度|発表力と親密度/.test(o.desc||''))o.desc='';
   }
 }
 m.storyRevision=7;
 return s;
}
function eligible(s){return s&&!s.m&&s.phase==='end'&&s.flags?.delivered&&s.flags.graduated!==false&&!s.flags.recoveryEnding&&['home','nov','feb'].includes(s.route)}
function start(s,transfer){
 if(!eligible(s))return false;
 WeekEvents.restoreExamScenes(s);
 Research.syncResistanceFigures(s);
 s.m={v:1,storyRevision:7,w:1,...cal[1],lab:transfer==='theory'?'theory':({home:'home',nov:'macro',feb:'beam'})[s.route],queue:[],badges:{},timeline:[],exhaust:0,b4Stats:{...s.stats},b4Money:s.money,
      b4Look:{...s.player},partner:s.flags.partner||'',projects:[],papers:[],talks:[],active:0,career:{},thesis:{},done:false};
 s.phase='master';
 for(const mod of Object.values(modules(s)))mod.init?.(s);
 week(s);pump(s);return true;
}
// A doctoral difficulty selection must never change how the preceding degree was earned.
function recordMasterMode(s){
 if(s.m.completed&&!s.m.doc)s.m.masterMode??=
   ['hard','superHard','superEasy'].find(k=>s.flags?.[k])||'normal';
}
function doctoralEligible(s){
 const m=s?.m;
 return !!(s?.phase==='master'&&m?.done&&!m.doc&&m.completed&&m.w===104&&m.career.route==='phd'&&m.thesis.submitted&&m.thesis.presented);
}
// The M2 graduation screen can still lead to D1. Only terminal records
// switch from next steps to a history of the player's work.
const finished=s=>!!s.m?.done&&!doctoralEligible(s);
function doctorate(s){
 if(!doctoralEligible(s))return false;
 Research.syncResistanceFigures(s);
 const m=s.m;
 delete m.feedback;
 // Record existing manuscripts once, before choosing a theme or receiving
 // the first D1 referee report. Reopening a notebook must not retag drafts.
 for(const p of m.papers)if(p.first&&['draft','rejected'].includes(p.status))p.preDoctoralDraft=true;
 // Keep the master's photograph as a snapshot of the actual graduating cohort.
 m.doc={masters:{look:{...s.player},stats:{...s.stats},members:MSocial.members(s).filter(p=>!['me','self'].includes(p.id)).map(p=>({...p})),score:m.score}};
 Object.assign(m,{w:105,...cal[105],done:false,force:null,stage:'plan',action:null,queue:[]});
 Doctor.init(s);
 DDegree.init(s);
 DCareer.init(s);
 MEvents.enterDoctor?.(s);
 MScience.enterDoctor?.(s);
 week(s);pump(s);
 return true;
}
function actions(s){
 if(!s.m||s.m.done||s.m.queue.length||s.m.stage!=='plan')return [];
 // After the first purchase, browsing may resume, but only within the
 // same shopping trip. This lock also applies when reloading a save.
 if(s.m.life?.shopping)return MLife.actions(s);
 if(s.m.force)return [s.m.force];
 const options=Object.values(modules(s)).flatMap(module=>module.actions?.(s)||[]);
 if(s.flags.superEasy)for(const o of options)if(o.chance!=null){o.chance=100;o.certain=true}
 return options;
}
// Count the player's choices, using the energy they had before acting. A
// forced second week, a free item, and another purchase aren't new choices.
const recoveryWeeks=12;
function strainAfter(s,id){
 return s.energy>10||['base:sleep','base:walk','social:lounge'].includes(id)?0:(s.m.exhaust||0)+1;
}
function beginAction(s,id,label,group){
 const m=s.m;
 m.action={id,label,group,strain:strainAfter(s,id)};
 m.stage='acting';
}
function checkStrain(s){
 const m=s.m,count=m.action.strain;
 if(count===undefined)return;
 delete m.action.strain;
 m.exhaust=count<3&&s.energy<=10?count:0;
 if(m.exhaust){
   say(s,'me',count===1?'あれ、いつもの道やのに足が重い。ちょっと体がやばいかも……。':
     '今週も無理しちゃったな……。もう頭が回らない。そろそろ休んだ方がいい。','river','帰り道で');
 }else if(count>=3)report(s,()=>{
   m.action.exhausted=true;
   s.energy=0;
   for(const key of Object.keys(G.names))gain(s,key,-Math.ceil(s.stats[key]*.3));
   say(s,'me','ノートを開いても、同じ行ばかり読んでる。好きだったことも、今は何もしたくない……。誰かに話してみよう。','home','何も手につかない');
 });
}
function yearEndMeeting(s){
 const m=s.m;
 // Direct exhaustion on March's last turn skips homeBreak.
 m.fundingStopped=true;
 m.fundingStoppedAt??=m.w;
 for(const r of Object.values(m.doc?.labRequests||{}))if(r.stage==='open')r.stage='interrupted';
 m.stage='meeting';
 absenceInterview(s);
 const passed=s.m.doc?.degree?.passed,job=passed&&DCareer.selected(s);
 const next=job?(job.kind==='pd'?'学振PDの受入先の先生':'「'+job.label+'」の担当の方')+'に、休学のことと春からの予定をどう伝えるか、一緒に考えよう。':
   'これからのことは、ゆっくり一緒に考えよう。';
 const note=passed?'審査に合格するまで、本当によく頑張ったね。今は体を休めよう。'+next:
   '今すぐに答えを出さなくても大丈夫ですよ。将来のことは、ゆっくり一緒に考えましょう。';
 say(s,'prof','顔を見せに来てくれてありがとう。'+note,'room','先生とふたりで');
 say(s,'me','ありがとうございます。今はもう少し休んで、また先生に話を聞いてもらいに来ます。','room','これからのこと');
}
// Record the missed milestone when the calendar advances. Discuss it only
// after the student returns, or at the year-end visit if still on leave.
function absenceInterview(s){
 const m=s.m,miss=m.absenceMeeting;
 if(!miss)return;
 delete m.absenceMeeting;
 const notes={
   修論未提出:'休んでいた間に修論の締切が来たんだ。今回は提出に間に合わなかったね。',
   修論発表未実施:'修論は受け取ってるよ。発表の日はちょうど休んでいたから、今年度の修了は見送りになるんだ。',
   博士論文未提出:'休んでいる間に博論の提出期限が過ぎたんだ。今年度は公聴会に進めない。',
   公聴会未実施:'博論は受け取ってるよ。休養中に公聴会があったから、今年度の学位授与は見送りになるんだ。',
   再審査未実施:'休んでいた間に再審査の日が来たんだ。今年度の学位授与は見送りになる。'
 };
 if(miss==='博士論文未提出'&&DCareer.offers(s).some(o=>o.kind!=='company'))
   notes[miss]+='博士号が条件の内定は、今回は着任を見送ることになるよ。';
 const next=m.doc?(m.y<7?'D3発表会で話したことはちゃんと記録に残ってる。来年も続けるかどうか、焦らず一緒に考えよう。':'ここまでに分かったことは、ちゃんと残ってるよ。この先どうするか、一緒に考えよう。'):
   'ここまでの研究は無駄にならないよ。来年度の予定は、体調を見ながら一緒に考えよう。';
 say(s,'prof',notes[miss]+'　'+next,'room',m.doc?'先生との面談　博士号のこと':'先生との面談　修論のこと');
 say(s,'me','ずっと気になってたんです。……先生に聞けて、よかったです。','room','先生との面談');
}
function consultation(s){
 const m=s.m;
 m.action=null;m.force=null;
 if(m.w%52===0)return yearEndMeeting(s);
 delete m.feedback;
 Object.assign(m,cal[++m.w],{stage:'consult',before:photo(s)});
 say(s,'me','ここ何週間か、休まずに頑張ったら何とかなるって思ってて……。今は朝、布団から出るのもしんどいんです。','classroom','学生相談室へ');
 say(s,'counselor','話してくれてありがとう。しばらくは、ゆっくり休んだ方がいいですね。大学のことは先生にも相談して、ご実家で過ごしてみませんか？','classroom','ひと息つく時間');
}
function homeBreak(s){
 const m=s.m,from=m.w,last=52*m.y,until=Math.min(from+recoveryWeeks,last),ending=from+recoveryWeeks>last;
 // Keep the award and amounts already paid. The suspension follows the
 // student across the M2/D1 boundary, including any pending award decisions.
 m.fundingStopped=true;
 m.fundingStoppedAt??=from;
 for(let w=from;w<(ending?last+1:until);w++)
   m.timeline.push({w,id:'base:recovery',label:'実家での休養',changes:[]});
 // Machine jobs run unattended. Hand work resumes only after returning.
 if(m.lab==='theory')for(const j of m.theory.jobs)if(!j.method){
   const missed=until-from+Number(ending);j.pauses=(j.pauses||0)+missed;j.end+=missed;
 }
 Object.assign(m,cal[until],{w:until,stage:ending?'letter':'return'});
 m.life.flea='';
 const missed=w=>w>=from&&(ending?w<=last:w<until);
 const career=m.doc?.career||m.career;
 career.pending=null;
 for(const e of m.meetings.list){
   if(e.status==='open'&&missed(e.invite))e.status='skip';
   if(['present','listen'].includes(e.status)&&missed(e.day)){
     if(e.status==='present')e.cancelled=true;
     else {e.listenCancelled=true;e.cancelledOnLeave=true;}
     e.status='skip';
   }
 }
 // Display delayed notices and celebrate publications back in the lab.
 if(!ending){
   m.absentSince=from;
   report(s,()=>{
     s.energy=100;
     say(s,'me','実家に戻って12週間。よく寝て、ご飯を食べて、散歩して。久しぶりに、研究室のみんなに会いたくなった。','home','12週間ぶりの朝');
   });
   say(s,'prof','おかえり。まずは、今のペースでできそうなことから始めましょう。','room','研究室に戻って');
   if(m.y<=5&&m.fundingStoppedAt===from){
     const grant=m.doc&&Doctor.stipendAt(m,from);
     const program=m.doc?({grow:'GROW',dc1:'学振DC1',dc2:'学振DC2'})[grant]:m.loan?'奨学金':'';
     const note=program?program+'の振込は、実家で休み始めた時点で止まった。復帰しても再開されないんだ。':
       'これからGROWや学振に採択されても、支給は受けられないんだ。';
     say(s,'me','学生課からの連絡を読み返した。'+note+'今月からの生活費を見直しておこう。','home','学生課からの連絡');
   }
 }
 (m.doc?Doctor:MLife).duringLeave(s,missed);
 // On the filing date decisions arrive in the morning. Submissions
 // due that evening still depend on the actual filing of the thesis.
 const through=ending?last:until-1;
 const filing=m.doc&&m.y>=5?DDegree.deadlines(s).due:Infinity;
 if(m.doc)DCareer.duringLeave(s,from,Math.min(through,filing),filing);
 // An absence can bridge both the manuscript deadline and the defense.
 // DDegree.week handles a missed November report separately on return.
 if(m.y===2||m.y>=5){
   const t=m.doc?.degree||m.thesis,{due,defense,retry}=m.doc?DDegree.deadlines(s):MEvents.deadlines(s);
   if(!t.failed&&!t.passed&&(m.doc?t.presented:!t.presented)){
     let date;
     // A finished manuscript goes in on schedule even during leave.
     // Missing the defense in the same absence is still a separate failure.
     if(!t.submitted&&t.progress>=4&&missed(due)){
       // Freeze the filing before the return week processes any later mail.
       if(m.doc)report(s,()=>MPaper.throughDeadline(s,from,due));
       (m.doc?DDegree:MEvents).submitThesis(s,true);
     }
     if(!t.submitted&&missed(due)){
       t.failed=m.doc?'博士論文未提出':'修論未提出';date=due;
     }else if(m.doc&&t.retry&&missed(retry)){
       t.failed='再審査未実施';date=retry;t.retry=false;
     }else if(!t.retry&&missed(defense)){
       t.failed=m.doc?'公聴会未実施':'修論発表未実施';date=defense;
     }
     if(t.failed){
       m.absenceMeeting=t.failed;
       if(m.doc)(t.history??=[]).push({w:date,label:t.failed});
     }
   }
 }
 if(filing<=through)DCareer.duringLeave(s,Math.max(from,filing),through);
 if(ending){
   say(s,'me','実家に戻って、もう年度末だ。先生から「少しお話ししませんか」って連絡が来た。会いに行ってみよう。','home','年度末の便り');
   return;
 }
 absenceInterview(s);
}
// Revisit time-sensitive decisions and mail on return.
const dueNow=(m,w)=>m.w===w||(m.absentSince<=w&&w<m.w);
// Modules send reminders before the forced action has been queued.
function committedWork(m){
 if(m.force)return m.force.label;
 if(m.theory?.jobs.some(j=>!j.method&&j.start<m.w))return '手計算の続き';
 if((m.doc?.career||m.career)?.pending!=null)return 'インターンの後半';
 return '';
}
// Only events which consume the action count here. The November doctoral
// presentation and lab colloquia take place before the weekly action.
function reservedWeek(s,w){
 const m=s.m;
 if(!m.doc&&w===MEvents.deadlines(s).defense&&MEvents.defenseExpected(s))return '修論発表';
 return m.meetings.list.find(e=>e.day===w&&(e.status==='present'||e.status==='listen'&&!e.international))?.name||'';
}
// The same filing window applies to hand work, internships and a two-week
// beam trip. A pending first report may require a reply even in the best
// case. Use only the public review window and journal rules, never p.due
// or p.report, which would give away the editor's decision.
function publicationRisk(s,end,plan=DDegree.filingPlan(s)){
 if(!plan)return;
 const m=s.m,due=DDegree.deadlines(s).due;
 if(m.w>due-6)return;
 const c=DDegree.candidates(s);
 if(c.pub.length)return;
 if(!c.selectable.length){
   const issue=DDegree.issueSchedule(s,plan);
   if(!issue.journal||issue.start==null||end<issue.start)return;
   const note=issue.journal+'でも掲載は投稿から最短'+issue.weeks+'週後。博論提出は'+date(due)+'。';
   if(issue.draftWeeks)return {due:issue.finish,id:'paper:write:'+issue.project,project:issue.project,
     name:'公表論文の初稿',note:'初稿の残りは1週。今週仕上げて、'+date(issue.post)+'までに投稿すれば、間に合う可能性がある。'+note};
   return {due:issue.post,id:'firstIssue',project:issue.project,name:'公表論文を間に合わせるための投稿',
     note:note+(end<issue.limit?'ほかの予定もあり、終わってからでは投稿できる週が残らない。':'終わってから投稿しても、今年度の提出に間に合わない。')};
 }
 const revision=DDegree.revisionSchedule(s,plan,c);
 if(revision)return revision.start!=null&&end>=revision.start?
   {due:revision.start,id:revision.id,name:revision.name,note:revision.note,switchReview:revision.switchReview}:undefined;
 const quick=MLife.has(s,'reply');
 const slots=plan.open.filter(w=>w>m.w&&w<=due-6);
 const last=slots.at(quick?-1:-2);
 if(last==null||end<last)return;
 let pending=false;
 for(const i of c.selectable){
   const p=m.papers[i];
   if(p.status==='accepted'&&p.online<=due)return;
   if(p.status!=='review')continue;
   // A later review can be accepted directly; a first one may also
   // qualify, depending on the level at submission and the chosen mode.
   if(Math.max(m.w+1,p.sent+4)>due-2)continue;
   const j=MPaper.journals.find(row=>row[0]===p.journal||row[3]===p.journal);
   if(!j||p.round||(p.guaranteedFirst??s.flags?.superEasy)||MPaper.rates(j,p.lv).accept!==0)return;
   if(p.sent+4<=last)pending=true;
 }
 if(!pending)return;
 return {due:last,id:'pendingReply',name:'公表論文の査読への返答',
   note:'まだ初回の査読を待っている。仮に軽微な修正でも、'+(quick?'実例集を使って返答と再投稿に1週':'返答と再投稿に2週')+
     'かかる。終わってからでは、博論の提出までに掲載が間に合わない。'};
}
// Warn before committing multiple *occupied* weeks. Numerical jobs run in
// the background; the second half of an ordinary measurement can wait.
function planRisks(s,end,run){
 const m=s.m,risks=[];
 if(end<=m.w)return risks;
 function check(due,need,id,name,note){
   if(need<=0||due<m.w)return;
   let left=0;
   for(let w=end+1;w<=due;w++)if(!reservedWeek(s,w))left++;
   if(left<need){
     risks.push({due,id,name,note:typeof note==='function'?note(need-left):note});
     return true;
   }
 }
 if(!m.doc&&m.y===2){
   const c=m.career;
   if(['job','unsure'].includes(c.intent)&&!c.offers.length&&!MLife.allInterviewed(c))
     check(at(2,5,5),1,'life:interview','企業の面接','このままでは、残っている会社の面接を一社も受けられない。');
   const t=m.thesis,{due,defense}=MEvents.deadlines(s);
   if(!t.failed&&!t.presented&&!m.career.noDegreeJob&&!m.career.deferred){
     const chapters=t.submitted?0:Math.max(0,4-t.progress);
     const plan=chapters&&MEvents.thesisBudget(s,{end,run});
     const {analysis=0,acquire=0,prepare='event:write'}=plan||{};
     const work=chapters+analysis+acquire;
     const late=check(due,work,prepare,'修論の執筆',short=>{
       const tasks=[acquire&&(m.lab==='theory'?'追加計算':'実験')+acquire+'週',analysis&&'解析'+analysis+'週','執筆'+chapters+'週'];
       return '終了後も最短で'+tasks.filter(Boolean).join('、')+'が必要。あと'+short+'週足りない。';
     });
     // The final chapter inserts figures into an existing outline for free.
     if(!late&&(!t.slides||t.draft&&!chapters))check(defense-1,work+1,work?prepare:'event:slides','修論発表の資料','スライドが間に合わないと今年度は修了できない。');
   }
 }else if(m.doc&&m.y>=5){
   const t=m.doc.degree,{due,defense,retry,meeting}=DDegree.deadlines(s);
   if(!t.failed&&!t.passed){
     if(DDegree.needsReport(s)&&!t.reportReady)
       check(meeting-1,1,'degree:report','D3発表会の資料','報告を逃すと今年度は学位取得も企業への就職もできない。');
     const chapters=t.submitted?0:Math.max(0,4-t.progress);
     // The degree calendar also reserves time to prepare invited lectures.
     // Counting only the lecture date would let the player lose the last
     // feasible writing week to an internship or hand calculation.
     const plan=DDegree.filingPlan(s);
     // A published first-author paper and a submission containing doctoral
     // work are separate requirements. The journal may need 6, 10 or 11
     // weeks even when there is still plenty of time to write the thesis.
     const issueRisk=publicationRisk(s,end,plan);
     if(issueRisk)risks.push(issueRisk);
     const papers=plan?.post!=null&&end>=(plan.finish??plan.post)?DDegree.candidates(s):null;
     // Without a selectable article or even a draft the extra week
     // cannot rescue the filing. Keep the ordinary writing warning.
     if(!issueRisk&&papers&&!papers.main.length&&(papers.selectable.length||m.papers.some(p=>p.first&&['draft','rejected'].includes(p.status)))){
       const rejected=plan.project!=null&&MPaper.manuscript(m,plan.project)?.status==='rejected';
       const note=plan.schedule+(chapters?date(plan.start)+'から残り'+chapters+'章を書くには、その前に博士の成果を筆頭で投稿する必要がある。':
         '博論は完成しているけど、提出には博士の成果を'+(rejected?'別の雑誌に投稿し直す':'筆頭で投稿する')+'必要がある。');
       if(plan.draftWeeks&&plan.finish==null)risks.push({due:plan.post,id:'',name:'博士の成果の投稿',
         note:'初稿の残り'+plan.draftWeeks+'週と投稿の1週を確保できない。今の予定では今年度の提出に間に合わない。'});
       else if(plan.draftWeeks)risks.push({due:plan.finish,id:'paper:write:'+plan.project,project:plan.project,name:'博士の成果の初稿',
         note:'初稿の残りは'+plan.draftWeeks+'週。'+date(plan.post)+'までに投稿しよう。'+note});
       else risks.push({due:plan.post,id:'paper:submit',project:plan.project,name:'博士の成果の投稿',note});
     }else if(chapters&&plan&&(!plan.start||end>=plan.start)){
       const note=plan.schedule+'残り'+chapters+'章を提出日までに書き終えられない。';
       risks.push({due,id:'degree:write',name:'博士論文の執筆',note});
     }else if(DDegree.needsSlides(s))check((t.retry?retry:defense)-1,chapters+1,'degree:slides',t.retry?'再審査の資料':'公聴会の資料',
       DDegree.practiceCanHelp(s)?'スライドを磨くか、通し練習で質疑に備える時間を取ろう。':
       t.slides?'今の資料では質疑で十分に答えても合格に届かない。先にスライドを磨こう。':'スライドを準備する時間がなくなる。');
   }
 }
 if(m.doc){
   const due=DCareer.interviewDeadline(s);
   if(due)check(due,1,'djob:interview','企業の面接','このままでは、今期の残りの面接を一社も受けられない。');
 }
 if(m.doc){
   const drafts=DCareer.openDeadlines(s).filter(p=>!p.lv);
   for(const due of new Set(drafts.map(p=>p.due))){
     const group=drafts.filter(p=>p.due===due);
     if(group.length===1){
       const [p]=group;
       check(due,1,'djob:write:'+p.id,p.name+'の応募','今週から始めると、'+p.name+'の初稿を書けず、応募できない。');
     }else{
       const name=group.map(p=>p.name).join('と')+'の応募';
       check(due,group.length,'applications:'+due,name,short=>{
         const left=group.length-short;
         return (left?'戻ってから初稿を書けるのは'+left+'件だけ。':'戻ってからでは初稿を書く時間がない。')+
           (short===1&&left?'両方に応募するなら、今週どちらかの初稿を書こう。':'今週、どの初稿を書くか考えよう。');
       });
     }
   }
 }
 for(const r of (m.doc?Doctor:MLife).openDeadlines(m,s.flags?.superEasy,end)){
   const opening=r.open>m.w?date(r.open)+'に募集が始まるけど、このままだと':'';
   check(r.due,r.need,r.id,r.name+'の申請',opening+(r.name==='GROW'||s.flags?.superEasy?'初稿を提出できなくなる。':'採択に必要な推敲まで終えられない。'));
 }
 for(const e of m.meetings.list){
   if(e.status!=='present'||e.day<=m.w||e.day>end+1||MEvents.ready(m,e))continue;
   check(e.day-1,1,m.active===e.project?'sci:slides':'',e.name+'の準備','このままでは発表できない。先に資料や参加予定を見直そう。');
 }
 return risks.sort((a,b)=>a.due-b.due);
}
function lastReportWeek(s){
 const m=s.m;
 return m.doc&&m.stage==='plan'&&!m.force&&!m.life?.shopping&&DDegree.needsReport(s)&&
    !m.doc.degree.failed&&!m.doc.degree.reportReady&&m.w===DDegree.deadlines(s).meeting-1;
}
function declineLecture(day){
 return {id:'event:cancel:'+day,label:date(day)+'の招待講演を辞退する',
   desc:'世話人に連絡し、今週の行動を選び直す。週は進みませんが、発表力や信頼に響きます。'};
}
// The last opportunity to decline is earlier than the last day of
// review. Even writing the reply now can trigger the trip immediately.
function lectureDecision(s,a,selection,reply,r,multi){
 const m=s.m,{day}=r.reconsider;
 const q=ask(s,'me',r.note+'　講演の予定をどうしよう？',[
   {id:'base:replan',label:reply?'前の選択に戻る':'今週の行動を選び直す',desc:'週も予定も変わりません。'},
   declineLecture(day),
   {id:'base:proceed',label:'講演の予定を残し、選んだ行動を続ける',desc:a.label}
 ],'room','招待講演と再投稿の予定を確認');
 q.scheduleCheck={id:a.id,selection,reply,lecture:day,multi};
 if(reply)m.queue.unshift(m.queue.pop());
 return true;
}
// A January lecture can consume the only week between filing and the
// hearing. The last chapter can be reached directly or via a deadline prompt.
function hearingLecture(s){
 const m=s.m,t=m.doc?.degree;
 if(!t||m.y<5||!t.presented||!DDegree.needsSlides(s))return;
 const {defense,retry}=DDegree.deadlines(s),hearing=t.retry?retry:defense;
 if(hearing!==m.w+2)return;
 return m.meetings.list.find(e=>e.day===hearing-1&&e.invited&&e.status==='present');
}
function warnHearing(s,a,selection,reply){
 const e=hearingLecture(s);
 if(!e)return false;
 const m=s.m,t=m.doc.degree;
 const name=t.retry?'再審査':'公聴会';
 const lack=t.slides?'今の資料では合格に届きそうにない。':'まだ'+name+'の資料を作っていない。';
 const action=a.id==='degree:write'?'最終章を書いたら':'このまま進めると';
 const q=ask(s,'me',lack+action+'、来週は招待講演で、その次の週が'+name+'だ。講演を辞退すれば来週、資料を'+(t.slides?'磨ける。':'作れる。')+'どうしよう？',[
   {id:'base:replan',label:reply?'前の選択に戻る':'今週の行動を選び直す',desc:'週も予定も変わりません。'},
   declineLecture(e.day),
   {id:'base:proceed',label:'講演の予定を残して進む',desc:a.label+'。来週は講演のため、'+name+'の準備に使えません。'}
 ],'room','招待講演と'+name+'の予定を確認');
 q.scheduleCheck={id:a.id,selection,reply,hearing:e.day};
 if(reply)m.queue.unshift(m.queue.pop());
 return true;
}
function warnReport(s,a,selection,reply=false){
   const revision=DDegree.revisionSchedule(s);
   const preparing=a.id==='degree:report';
   if(preparing&&!revision?.reportClash)return false;
   const note=revision?.reportClash?'　'+revision.note:'';
   const options=[{id:'base:prepare',label:'D3発表会の資料を作る',desc:'研究計画だけでも発表できる。'}];
   if(revision?.reportClash&&revision.reconsider)options.push(declineLecture(revision.reconsider.day));
   options.push({id:'base:replan',label:reply?'前の選択に戻る':'今週の行動を選び直す',desc:'週は進みません。'});
   if(!preparing)options.push({id:'base:proceed',label:'発表を見送り、選んだ行動を続ける',desc:a.label});
   const warning=preparing?'来週はD3発表会。資料は今週中に作ろう。':
     '来週はD3発表会だ。今週、資料を作らないと今年度は博士号を取れず、単位取得退学で企業に就職することもできない。内定があっても辞退することになる。';
   const q=ask(s,'me',warning+note,options,'room','D3発表会の準備は今週まで');
   q.scheduleCheck={id:a.id,prepare:'degree:report',selection,reply};
   if(reply)s.m.queue.unshift(s.m.queue.pop());
   return true;
}
// Keep the journal and the employer in the player's hands. Offer only
// actions available right now, including the normal submission checks.
const employerGroup=group=>group==='life:interview'||group==='djob:interview';
function alternatives(s,options,group){
 if(group?.startsWith('applications:')){
   const due=Number(group.split(':')[1]);
   const ids=DCareer.openDeadlines(s).filter(p=>p.due===due&&!p.lv).map(p=>'djob:write:'+p.id);
   return options.filter(o=>!o.disabled&&ids.includes(o.id));
 }
 if(group==='firstIssue'){
   const {due}=DDegree.deadlines(s);
   return options.filter(o=>!o.disabled&&o.id.startsWith('paper:submit:')&&o.earliestIssue<=due);
 }
 return options.filter(o=>!o.disabled&&o.id.startsWith(group+':')&&
   (employerGroup(group)||group==='paper:submit'&&MPaper.doctoralEvidence(s.m,MPaper.manuscript(s.m,Number(o.id.split(':')[2])))));
}
// Thesis work can begin with a new measurement, an unfinished run, or
// a plot in a different notebook. Compare the selected action to the same
// shortest plan used by the weekly reminder, without predicting success.
function lastFigureWeek(s,a,options,warn,chapters,left,total,deck){
 const m=s.m,b=MEvents.thesisBudget(s,{now:true});
 if(!b?.route||b.waiting||b.route.idle)return false;
 const need=chapters+b.analysis+b.acquire;
 const includeDeck=deck&&total===left&&left===need+1;
 if(left!==need&&!includeDeck)return false;
 if(a.id==='event:slides'&&includeDeck)return false;
 if(a.id==='sci:analyze'&&b.usable)return false;
 const {first,route:r}=b,calc=m.lab==='theory';
 const work=[
   b.acquire&&(calc?'計算':r.prep?'準備・実験':'測定')+'に最短'+b.acquire+'週',
   b.analysis&&'解析に最短'+b.analysis+'週','執筆に'+chapters+'週',includeDeck&&'発表資料に1週'
 ].filter(Boolean).join('、');
 const note='修論の提出までに、'+work+'かかる。';
 const title='修論に使う図を確認';
 const project=m.projects[m.active],measurement=MScience.plannedMeasurement(s,a);
 let reason='';
 // A review may use another project's trace and is independent of the
 // currently selected analysis. Price the selected work, not the menu.
 if(/^paper:(measure|plot):/.test(a.id)){
   const after=MEvents.thesisBudget(s,{end:m.w,action:a});
   if(after&&after.analysis+after.acquire<b.analysis+b.acquire)return false;
   if(after?.repeat)reason='同じ条件の図は修論では合わせて1枚だ。';
 }
 if(b.acquire&&r.i===m.active){
   if(calc){
     if(a.id.startsWith('theory:run:')&&a.config?.end<=m.w+Number(!!first))return false;
   }else if(measurement||['sci:prep','sci:develop','sci:synth','sci:xrd'].includes(a.id)){
     // Apply the same selection as the leave check. Finishing a mandatory
     // NMR second half can save a week even when the condition is a repeat.
     const after=MEvents.thesisBudget(s,{end:m.w,action:a});
     if(after&&after.analysis+after.acquire<b.analysis+b.acquire)return false;
     if(measurement?.repeat)reason='この条件はすでに測定済みだ。';
     else if(measurement?.weeks===2)reason='この条件は積算に2週かかる。';
   }
 }
 const nav=(page,i,label,desc,warning,pick)=>warn({label,desc},warning,title,label,
   {destination:page,project:i,pick});
 if(first){
   const source=(first.i===m.active?'':'「'+m.projects[first.i].title+'」の')+b.source;
   if(a.id==='sci:analyze'&&!b.usable){
     const raw=MScience.waiting(project);
     const repeated=raw&&MScience.thesisRepeat(s,m.active,raw,true);
     reason=repeated?'同じ条件の図があるから、今のデータを解析しても修論の枚数は増えない。':'今のデータでは解析が間に合わない。';
   }
   const next=(options||MScience.actions(s)).find(o=>o.id==='sci:analyze'&&!o.disabled);
   if(b.usable&&next)return warn(next,note+'今週から解析を進めようか？',title);
   const pick=m.projects[first.i].data.indexOf(first.d);
   return nav('analysis',first.i,'解析するデータを切り替える',source+'　週は進みません。',
     reason+note+source+'なら修論に使える。切り替えようか？',pick);
 }
 if(!b.acquire)return false;
 if(r.review!=null)return nav('paper',r.i,r.p.pending?'査読対応の積算を確認する':'査読対応の追加実験を確認する',
   (r.p.pending?'後半の条件':'測定条件')+'を確認する。週は進みません。',reason+note+
   (r.p.pending?'今週は査読対応の積算の後半を終えよう。':'今週から「'+m.papers[r.review].title+'」の査読対応の追加実験を始めよう。'),r.review);
 // Open the actual form rather than executing an arbitrary default.
 const switchTo=r.i!==m.active?'「'+r.p.title+'」に切り替えて、':'';
 const label=calc?'計算条件を選ぶ':r.xrd?(r.p.batch||r.p.crystal?'X線回折を確認する':'結晶の合成を確認する'):
   r.prep?'実験の準備を確認する':r.p.pending?'積算の続きを確認する':'測定条件を選ぶ';
 const step=r.other?MEvents.splitAdvice(m,r,true):
   calc?'今週から計算を始めよう。'+(b.missing===2?'限定計算なら2件の結果が必要だ。':''):
   r.xrd?(r.p.batch||r.p.crystal?'今週はX線回折で結晶を確かめよう。':'今週から結晶を合成しよう。'):
   r.prep?'今週から準備を進めよう。':r.p.pending?'今週は積算の後半を終えよう。':
   r.retries?'前に失敗した条件を選べば、1週で測り直せる。':'今週、まだ測っていない条件を選ぼう。';
 return nav('research',r.i,label,'条件を確認してから決める。週は進みません。',reason+note+(r.other?'':switchTo)+step);
}
// Run this at the moment the week is committed, including a final choice
// in a free picker. The picker stays intact until the player decides.
function lastWeekCheck(s,a,options,selection,reply=false,multi=false){
 const m=s.m;
 if(m.stage!=='plan'||m.force||m.life?.shopping)return false;
 if(!multi&&lastReportWeek(s))return warnReport(s,a,selection,reply);
 function warn(prep,warning,title,label=prep.label,more={}){
   const q=ask(s,'me',warning,[
     {id:'base:prepare',label,desc:prep.desc},
     {id:'base:replan',label:reply?'前の選択に戻る':'今週の行動を選び直す',desc:'週は進みません。'},
     {id:'base:proceed',label:'選んだ行動を続ける',desc:a.label}
   ],'room',title);
   q.scheduleCheck={id:a.id,prepare:prep.id,selection,reply,...more};
   if(reply)m.queue.unshift(m.queue.pop());
   return true;
 }
 // The active topic and an editable conference registration can have different decks.
 if(a.id==='sci:updateSlides'||a.id==='sci:slides'&&!MEvents.reviewingTalk(s)){
   const talk=MEvents.bookedTalks(m).find(e=>e.day===m.w+1&&!e.fixed&&e.project!==m.active&&
     !MEvents.ready(m,e)&&!MEvents.updateTooLate(m,e));
   const prep=talk&&options?.find(o=>o.id==='sci:updateSlides:'+talk.project&&!o.disabled);
   if(prep)return warn(prep,'来週の'+talk.name+'は「'+m.projects[talk.project].title+'」で申し込んでいる。今のテーマ「'+m.projects[m.active].title+'」の資料を作ると、申込済みの資料を更新できず、発表は取り下げになる。',
     '発表するテーマを確認',talk.name+'の'+prep.label);
 }
 // Use the lab's filing and defense dates. Macro students have to fit
 // both tasks in before filing; everyone else can prepare the next week.
 if(!m.doc){
   const t=m.thesis;
   if(multi||m.y!==2||!t||t.failed||t.presented||m.career.noDegreeJob||m.career.deferred)return false;
   const {due,defense}=MEvents.deadlines(s);
   if(m.w>=defense)return false;
   const writing=a.id==='event:write'||a.id.startsWith('event:writeMain:');
   const slides=a.id==='event:slides';
   const chapters=t.submitted?0:4-t.progress;
   const deck=!t.slides||(!chapters&&t.draft);
   const slots=day=>{
     let n=0;
     for(let w=m.w;w<=day;w++)if(w===m.w||!reservedWeek(s,w))n++;
     return n;
   };
   const left=slots(due),total=slots(defense-1);
   const find=id=>(options||MEvents.actions(s)).find(o=>o.id===id&&!o.disabled);
   if(chapters&&left>=chapters&&!writing){
     const write=find('event:write');
     if(!write&&left>chapters)return lastFigureWeek(s,a,options,warn,chapters,left,total,deck);
     if(write&&left===chapters)
       return warn(write,'修論の提出は'+date(due)+'。あと'+chapters+'章だ。今週は執筆に戻ろうか？','修論の提出期限を確認',chapters===1?'最終章を書く':'第'+(t.progress+1)+'章を書く');
     if(write&&deck&&total===chapters+1&&!slides)
       return warn(write,'修論は残り'+chapters+'章。発表資料にも1週必要だ。今週からどちらかを進めよう。','修論と発表資料の期限を確認');
   }
   if(!chapters&&deck&&total===1&&!slides){
     const make=find('event:slides');
     if(make)return warn(make,'修論発表は'+date(defense)+'。今週中にスライドを仕上げないと発表できない。','修論発表の資料を確認');
   }
   return false;
 }
 const degree=m.doc.degree;
 if(!degree||m.y<5||degree.failed||degree.passed)return false;
 const {due}=DDegree.deadlines(s);
 if(!degree.submitted&&m.w<due-6&&m.papers.some(p=>p.first&&['minor','major'].includes(p.status))){
   const revision=DDegree.revisionSchedule(s);
   if(revision?.reconsider?.start===m.w)return lectureDecision(s,a,selection,reply,revision,multi);
 }
 const thesis=options||DDegree.actions(s);
 if(!degree.submitted&&m.w<=due&&a.id!=='degree:report'){
   const write=thesis.find(o=>o.id==='degree:write'&&!o.disabled);
   const pick=thesis.find(o=>o.id==='degree:pick:publication'&&!o.disabled);
   const plan=(write||pick)&&DDegree.filingPlan(s);
   if(plan&&(plan.start===m.w||degree.progress===4&&plan.left===1)){
     const c=DDegree.candidates(s),left=plan.work;
     const issued=c.publishedPicks.length||c.publications.some(i=>m.papers[i].status==='accepted'&&m.papers[i].online<=due);
     const addPaper=c.pub.length&&!issued;
     if(pick&&c.main.length&&(!c.publications.length||addPaper&&left<=1)){
       const which=addPaper?'掲載済みの筆頭論文がまだ選ばれていない。提出には掲載済みのものを1本以上選ぼう。':'執筆を始めるには、公表論文を選ぼう。査読中でも選べる。';
       return warn(pick,which+(left?'　選択に週はかからない。残り'+left+'章を書くには、今週から執筆を進めよう。':'　4章は完成している。今週のうちに選択を見直そう。'),
         '博士論文の公表論文を確認',left?'公表論文を選んでから書く':'公表論文を選ぶ',{resumeWriting:left>0});
     }
     if(!multi&&write&&a.id!=='degree:write'&&left){
       return warn(write,(left===1?'残りは最終章だけだ。':'博士論文はあと'+left+'章。')+
         '今の予定だと、今週書かないと1月第1週の提出に間に合わない。どうしよう？',
         '博士論文の提出期限を確認',left===1?'最終章を書く':'第'+(degree.progress+1)+'章を書く');
     }
   }
   if(multi)return false;
   if(plan&&(plan.finish??plan.post)===m.w&&plan.project!=null){
     const c=DDegree.candidates(s);
     // A published paper can be based entirely on the master's project.
     // The separate doctoral result still needs a first-author submission.
     if(c.pub.length&&!c.main.length){
       const opts=options||MPaper.actions(s),focus=opts.find(o=>o.id==='paper:focus:'+plan.project&&!o.disabled)?.id;
       const desk=focus?MPaper.actions({...s,m:{...m,paperFocus:plan.project}}):opts;
       const note='公表論文の掲載条件とは別に、博士課程で得た成果を筆頭で投稿する必要がある。';
       if(plan.draftWeeks&&plan.finish!=null){
         const prep=desk.find(o=>o.id==='paper:write:'+plan.project&&!o.disabled);
         if(prep&&a.id!==prep.id&&a.id!=='paper:done:'+plan.project)
           return warn(prep,note+'今週中に初稿を仕上げよう。','博士課程の成果を確認','先に初稿を仕上げる',{focus});
       }else if(!plan.draftWeeks){
         const available=alternatives(s,desk,'paper:submit');
         if(available.length&&!available.some(o=>o.id===a.id))
           return warn({desc:'投稿先は次の画面で選べます。'},note+'今週が投稿の最終週だ。','博士課程の成果を確認','投稿先を選ぶ',{group:'paper:submit',focus});
       }
     }
   }
   if(m.w<=due-6&&m.papers.some(p=>p.first&&['minor','major','draft','rejected'].includes(p.status))){
     const r=DDegree.revisionSchedule(s);
     if(r?.start===m.w&&!r.eligible.includes(a.id)){
       const desk=reviewDesk(s,r.switchReview,options||MPaper.actions(s));
       const prep=desk.find(o=>o.id===r.id&&!o.disabled);
       if(prep)return warn(prep,r.name+'は今週が最後の機会だ。'+r.note,'公表論文の締切を確認','先に'+prep.label,{focus:r.switchReview});
     }
     if(!DDegree.candidates(s).selectable.length){
       const issue=DDegree.issueSchedule(s);
       if(issue.start===m.w&&issue.journal){
         const opts=options||MPaper.actions(s),id='paper:write:'+issue.project;
         const note=issue.journal+'でも投稿から掲載まで最短'+issue.weeks+'週。今週を逃すと、今年度の提出には間に合わない。';
         const focus=opts.find(o=>o.id==='paper:focus:'+issue.project&&!o.disabled)?.id;
         const desk=focus?MPaper.actions({...s,m:{...m,paperFocus:issue.project}}):opts;
         if(issue.draftWeeks){
           const prep=desk.find(o=>o.id===id&&!o.disabled);
           if(prep&&a.id!==id&&a.id!=='paper:done:'+issue.project)
             return warn(prep,'今週中に初稿を仕上げよう。'+note,'公表論文の締切を確認','先に初稿を仕上げる',{focus});
         }else if(!opts.some(o=>o.id===a.id&&o.earliestIssue<=due)&&alternatives(s,desk,'firstIssue').length){
           return warn({desc:'投稿先は次の画面で選べます。'},'最短日程で投稿できるのは今週までだ。'+note,'公表論文の締切を確認','投稿先を選ぶ',{group:'firstIssue',focus});
         }
       }
     }
   }
 }
 if(a.id==='degree:write'&&degree.progress===3&&warnHearing(s,a,selection,reply))return true;
 if(!multi&&a.id!=='degree:slides'&&degree.submitted&&
    DDegree.needsSlides(s)){
   const day=DDegree.deadlines(s)[degree.retry?'retry':'defense'];
   let last=day-1;
   while(last>m.w&&reservedWeek(s,last))last--;
   const prep=last===m.w&&thesis.find(o=>o.id==='degree:slides'&&!o.disabled);
   if(prep){
     const practice=DDegree.practiceCanHelp(s)&&thesis.some(o=>o.id==='degree:rehearse'&&!o.disabled);
     if(practice&&a.id==='degree:rehearse')return false;
     if(warnHearing(s,a,selection,reply))return true;
     const warning=practice?'今週が最後の準備だ。スライドを磨いて根拠を補うか、行動を選び直して通し練習で質疑に備えよう。':
       degree.slides?'今の資料では質疑で十分に答えても合格に届かない。スライドを磨けるのは今週までだ。':
       degree.retry?'今週スライドを作らないと、再審査で発表できなくなる。':
       '今週スライドを作らないと、公聴会で結果を示せず、再審査になる。';
     return warn(prep,warning,(degree.retry?'再審査':'公聴会')+'の資料を確認');
   }
 }
 return false;
}
// Preview the same commands as a free switch, without modifying a notebook,
// the paper being edited, or the publications chosen for the dissertation.
function reviewDesk(s,focus,options){
 if(!focus)return options;
 if(!options.some(o=>o.id===focus&&o.free&&!o.disabled))return [];
 const m=s.m,[,,i,k]=focus.split(':');
 const projects=m.projects.slice();
 projects[i]={...projects[i],reviewFocus:Number(k)};
 return MPaper.actions({...s,m:{...m,projects}});
}
function reviewPlan(s,a,options,selection,keepLecture=false){
 const m=s.m;
 const internship=/^(life|djob):intern:/.test(a.id);
 const end=internship?s.m.w+1:a.id.startsWith('theory:run:')&&a.config.method===0?a.config.end:0;
 if(!keepLecture&&!a.free&&lastWeekCheck(s,a,options,selection,false,end>m.w))return true;
 const risks=planRisks(s,end,internship?undefined:a.config);
 // Lab talks precede that week's action. Cover the first week back as
 // well, including pauses already counted in the hand calculation.
 const talks=[];
 for(let day=m.w+1;day<=end+1;day++){
   const plan=MEvents.sessionPlan(s,day);
   if(plan&&!plan.saved)talks.push(plan);
 }
 if(!risks.length&&!talks.length)return false;
 const next=risks[0];
 // Another project may be on the writing desk. Preview the free focus
 // change, then apply it only if the player chooses to work on the paper.
 const focus=next?.switchReview||(next?.project!=null&&options.find(o=>o.id==='paper:focus:'+next.project&&o.free&&!o.disabled)?.id);
 const available=next?.switchReview?reviewDesk(s,focus,options):
   focus?MPaper.actions({...s,m:{...m,paperFocus:next.project}}):options;
 const prep=next&&available.find(o=>o.id===next.id&&!o.disabled);
 const group=next&&alternatives(s,available,next.id).length?next.id:undefined;
 const choices=[];
 if(group?.startsWith('applications:'))choices.push({id:'base:prepare',label:'先に応募書類を書く',desc:'今週、初稿を書く応募先を選ぶ。'});
 else if(group)choices.push({id:'base:prepare',label:employerGroup(group)?'今週面接に行く':'先に投稿する',desc:employerGroup(group)?'面接を受ける会社を選ぶ。':group==='firstIssue'?'最短なら博論提出までに掲載できる雑誌を選ぶ。':'博士の成果をまとめた原稿の投稿先を選ぶ。'});
 else if(prep)choices.push({id:'base:prepare',label:'先に'+prep.label,desc:(internship?'研修':'手計算')+'は後にする。'});
 const info=risks.map(r=>r.name+'は'+date(r.due)+'まで。'+r.note).join('\n');
 if(talks.length){
   const {alt,label}=talks[0],what=internship?'インターン':'手計算';
   const dates=talks.map(t=>date(t.day)+'の'+t.label).join('と');
   if(alt)choices.push({id:'base:reserve',label:alt.source+'の資料を用意して'+(internship?'参加':'手計算を始める'),
     desc:'「'+alt.title+'」を'+(talks.length>1?'両方の発表で':'')+'使う。準備に週はかかりません。'+(risks.length?'ほかの締切には間に合いません。':'')});
   choices.push({id:'base:replan',label:'今週の行動を選び直す',desc:'週は進みません。'},
     {id:'base:proceed',label:internship?'そのまま参加する':'資料なしで手計算を始める',desc:talks.map(t=>t.label).join('と')+'で発表できません。'});
   const q=ask(s,'me',dates+'がある。'+(internship?'2週間のインターンに行くと、':'手計算を'+date(end)+'まで続けると、')+
     '発表までに資料を準備する時間がない。'+(alt?'前の資料を持っていこうかな。':'')+(info?'\n'+info:''),choices,'room',what+'と'+label);
   q.scheduleCheck={id:a.id,group,focus,prepare:prep?.id,reserve:alt,later:talks.slice(1).map(t=>t.alt)};
   return true;
 }
 choices.push({id:'base:replan',label:'今週の行動を選び直す',desc:'週は進みません。'},
  {id:'base:proceed',label:internship?'それでも研修に参加する':'それでも手計算を始める',desc:group?.startsWith('applications:')?'すべての応募先に初稿を出す時間がなくなります。':next?.id==='pendingReply'?'博論の提出までに掲載が間に合いません。':'準備が締切に間に合いません。'});
 const q=ask(s,'me',(internship?'研修':'手計算')+'は'+date(end)+'まで。その間はほかの作業を選べない。\n'+info,choices,'room','始める前に、締切を確認');
 q.scheduleCheck={id:a.id,group,focus,prepare:prep?.id};
 return true;
}
function selectedAction(s,options,id,selection){
 const a=options.find(o=>o.id===id);if(!a)return false;
 // A selected one-week retry can fit when the default two-week run cannot.
 if(a.disabled&&!(id==='sci:measure'&&selection!==undefined))return false;
 if(selection!==undefined){
   if(id!=='sci:measure')return false;
   const plan=MScience.measurementPlan(s,selection);
   if(!plan||plan.disabled)return false;
   a.config=plan.config;
   a.label=plan.label+(plan.pending?'　後半':plan.retry?'　再実験':plan.weeks===2?'　前半':'');
 }
 return a;
}
// homeBreak begins the following week. Check the same window before
// any optional commitment, including confirming a selection in a free menu.
function leaveRisk(s,a){
 const m=s.m,t=m.doc?m.doc.degree:m.thesis;
 if(!t||t.failed||t.passed)return;
 if(m.doc?m.y<5:m.y!==2||t.presented||m.career.deferred||m.career.noDegreeJob)return;
 const d=m.doc?DDegree.deadlines(s):MEvents.deadlines(s);
 const back=m.w+recoveryWeeks+1,defense=t.retry?d.retry:d.defense;
 const missed=w=>w>m.w&&w<back&&w<=52*m.y;
 const absent=name=>({name,note:'療養で'+name+'に出られなくなる。'});
 const report=m.doc&&DDegree.needsReport(s);
 if(report&&missed(d.meeting))return absent('D3発表会');
 const talk=!m.doc?'修論発表':t.retry?'再審査':'公聴会';
 if(missed(defense))return absent(talk);
 if(defense<=m.w)return;
 // The return week has an action, but the presentation happens before it.
 // Count the current choice once. A draft deck gets its figures for free
 // on completing the manuscript. A completed thesis can be filed on leave.
 const slots=last=>{
   let open=0;
   for(let w=back;w<=last;w++)if(!reservedWeek(s,w))open++;
   return open;
 };
 const risk=(name,note)=>({name,title:name+'を確認',note:'療養から戻れるのは'+date(back)+'。'+note});
 const prep=report&&!t.reportReady&&a.id!=='degree:report';
 if(prep&&!slots(d.meeting-1))
   return risk('D3発表会の準備','D3発表会の資料を'+date(d.meeting-1)+'までに作れない。今年度の公聴会にも、単位取得退学での就職にも影響する。');
 const writing=m.doc?a.id==='degree:write':a.id==='event:write'||a.id.startsWith('event:writeMain:');
 const chapters=t.submitted?0:Math.max(0,4-t.progress-Number(writing));
 let work=chapters+Number(!!prep),repeat='';
 if(!m.doc&&chapters){
   // Count the work left after this particular selection. Numerical jobs
   // may run unattended. Do not deduct a second week for a projected run.
   const b=MEvents.thesisBudget(s,{end:back-1,action:a});
   if(b?.analysis!=null)work+=Math.max(0,b.analysis+b.acquire-Number(a.id.startsWith('theory:run:')));
   if(b?.repeat)repeat='同じ条件のデータは、修論では合わせて1枚にしか数えられない。';
 }
 const thesis=m.doc?'博士論文':'修論';
 if(chapters&&work>slots(d.due))
   return risk(thesis+'の提出',repeat+thesis+'はあと'+chapters+'章。'+date(d.due)+'の提出に間に合わなくなる。');
 if(m.doc&&!t.submitted&&!chapters&&missed(d.due)){
   const c=DDegree.candidates(s);
   if(!c.main.length||!c.publications.some(i=>{
     const p=m.papers[i];
     return p.status==='published'||p.status==='accepted'&&p.online<=d.due;
   }))return risk('博士論文の提出','提出期限は'+date(d.due)+'。今の公表論文の状況では、療養中に提出できないおそれがある。');
 }
 const slides=a.id===(m.doc?'degree:slides':'event:slides');
 const needsDeck=m.doc?DDegree.needsSlides(s)&&!(a.id==='degree:rehearse'&&DDegree.practiceCanHelp(s)):
   !t.slides||t.draft&&t.progress>=4;
 if(!slides&&needsDeck&&work+1>slots(defense-1))
   return risk(talk+'の準備',repeat+talk+'は'+date(defense)+'。その前に発表資料を'+(t.slides?'仕上げる':'作る')+'時間がなくなる。');
}
function warnOverwork(s,a,selection,reply=false,reservation){
 const m=s.m;
 if(a.free||strainAfter(s,a.id)<3||m.force||m.life?.shopping||m.stage!=='plan')return false;
 const outing=a.id.startsWith('social:meet:')||a.id==='social:practice';
 const talk=leaveRisk(s,a);
 if(!outing&&!talk)return false;
 const warning=talk?'もう2週続けて無理をしてる。'+(talk.title?'このまま続けたら12週間の療養になる。':'このまま続けると、')+talk.note+'今週は休んでおこうか？':
   'このところ無理が続いてる。出かけたら気分転換にはなるけど、今の体力で出かけると長く休むことになりそうだ。';
 const q=ask(s,'me',warning,[
   {id:'base:prepare',label:'家でゆっくり休む',desc:talk?'今週は体力を回復します。提出や発表の期限は変わりません。':'今週は外出を見送って、体力を回復する。'},
   {id:'base:replan',label:reply?'前の選択に戻る':'今週の行動を選び直す',desc:'週は進みません。'},
   {id:'base:proceed',label:talk?'それでも続ける':'それでも出かける',desc:talk?a.label+'。行動後に療養に入ります。':'この外出は休養に含まれません。行動後に療養に入ります。'}
 ],'home',talk?talk.title||talk.name+'の前に':'出かける前に');
 q.scheduleCheck={id:a.id,prepare:'base:sleep',outing:true,selection,reply,reservation};
 if(reply)m.queue.unshift(m.queue.pop());
 return true;
}
function act(s,id,selection){
 const options=actions(s),a=selectedAction(s,options,id,selection);
 if(!a)return false;
 delete s.m.feedback;
 if(reviewPlan(s,a,options,selection)||warnOverwork(s,a,selection))return true;
 if(!a.free&&MSocial.offerHangout?.(s,a))return true;
 performAction(s,a);
 pump(s);return true;
}
function performAction(s,a){
 const m=s.m;
 if(a.id.startsWith('theory:run:')&&a.config?.method===0)a.config.reviewedThrough=a.config.end+1;
 if(!a.free){
   if(!m.life?.shopping)beginAction(s,a.id,a.label,a.group);
   else m.stage='acting';
 }
 run(s,'doAction',a);
 if(!a.free&&MSocial.researchHelp)report(s,()=>MSocial.researchHelp(s));
}
function respond(s,id='',confirmed=false){
 const m=s.m,q=m.queue[0];if(!q)return false;
 let c=null;
 if(q.choices?.length){c=q.choices.find(c=>c.id===id&&!c.disabled);if(!c)return false;}
 else if(id)return false;
 // A picker is free to open. Keep its live selection behind the warning so
 // Back and reload never discard work or consume a week.
 if(c&&!confirmed&&(MSocial.commitsWeek(id)||/^theory:(send|save)(:|$)/.test(id))){
   if(lastWeekCheck(s,c,null,undefined,true)||warnOverwork(s,c,undefined,true))return true;
 }
 const entry=sceneLog(s,q);
 if(entry)DialogueLog.record(s,entry);
 m.queue.shift();
 if(q.pet){
   if(q.pet==='dirac'||q.pet==='cooper')s.flags[q.pet]=true;
   else if(q.pet==='schro'||q.pet==='nap')s.flags.campusCat=true;
 }
 if(q.grantBadge)achieve(s,q.grantBadge.id);
 if(c){
   if(entry)DialogueLog.reply(s,c.label);
   const pending=q.beforeAction;
   if(q.scheduleCheck){
     if(c.id==='base:replan'){
       if(q.scheduleCheck.restoreDesk){
         const {prior}=q.scheduleCheck.restoreDesk;
         if(prior==null)delete m.paperFocus;else m.paperFocus=prior;
       }
       return true;
     }
     function leavePicker(){
       const picker=m.queue.shift();
       const cancel=picker?.choices?.find(a=>a.id.startsWith('paper:cancel:'));
       if(cancel)run(s,'choose',cancel);
     }
     if(c.id.startsWith('event:cancel:')){
       const offer=DDegree.revisionSchedule(s)?.reconsider;
       const day=q.scheduleCheck.hearing;
       const canFreeHearing=day&&day===hearingLecture(s)?.day&&c.id==='event:cancel:'+day;
       if(canFreeHearing||offer&&c.id==='event:cancel:'+offer.day&&
          (lastReportWeek(s)||offer.day===q.scheduleCheck.lecture&&offer.start===m.w)){
         if(q.scheduleCheck.reply)leavePicker();
         act(s,c.id);
       }
       return true;
     }
     const {group,focus,reply,select}=q.scheduleCheck;
     if(group&&c.id==='base:prepare'){
       // Opening the journal list must not consume the underlying picker.
       // A nested list previews the desk without disturbing the live picker.
       // A direct shortcut opens the appropriate manuscript immediately.
       const restoreDesk=focus&&!reply?{prior:m.paperFocus}:undefined;
       const preview={...s,m:{...m,queue:[],...(focus?{paperFocus:+focus.split(':')[2]}:{})}};
       const choices=alternatives(preview,actions(preview),group).map(({id,label,desc})=>({id,label,desc}));
       if(!choices.length)return true;
       choices.push({id:'base:replan',label:reply?'前の選択に戻る':'今週の行動を選び直す',desc:'週は進みません。'});
       const pick=group.startsWith('applications:')?ask(s,'me','どの初稿から書こう？',choices,'room','応募先を選ぶ'):
         ask(s,'me',employerGroup(group)?'どの会社の面接を受けよう？':'どの雑誌に投稿しよう？',choices,'room',employerGroup(group)?'面接を受ける会社':group==='firstIssue'?'公表論文の投稿先を選ぶ':'博士の成果を投稿');
       if(restoreDesk)m.paperFocus=preview.m.paperFocus;
       pick.scheduleCheck={select:group,focus:reply?focus:undefined,reply,restoreDesk};
       if(reply)m.queue.unshift(m.queue.pop());
       return true;
     }
     if(reply){
       if(c.id==='base:proceed'){
         const original=m.queue[0]?.choices?.find(o=>o.id===q.scheduleCheck.id&&!o.disabled);
         if(!original)return true;
         if(!q.scheduleCheck.outing&&warnOverwork(s,original,undefined,true))return true;
         return respond(s,original.id,true);
       }
       leavePicker();
     }
     if(c.id==='base:prepare'&&q.scheduleCheck.destination){
       const {destination,project,pick}=q.scheduleCheck;
       const plan=MEvents.thesisBudget(s,{now:true}),p=m.projects[project];
       if(!p||!plan?.route)return true;
       if(destination==='paper'){
         if(plan.route.i!==project||plan.route.review!==pick||!MPaper.reviewRun(m,m.papers[pick]))return true;
         const change=actions(s).find(o=>o.id==='paper:switchReview:'+project+':'+pick&&o.free&&!o.disabled);
         if(change)performAction(s,change);
         return true;
       }
       if(destination==='analysis'){
         if(plan.first?.i!==project||plan.first.d!==p.data[pick])return true;
       }else if(destination!=='research'||plan.route.i!==project)return true;
       if(m.active!==project){
         const change=actions(s).find(o=>o.id==='sci:open:'+project&&o.free&&!o.disabled);
         if(!change)return true;
         performAction(s,change);
       }
       if(destination==='analysis')p.pick=pick;
       return true;
     }
     if(focus&&(select||c.id==='base:prepare')){
       const opts=actions(s);
       const change=opts.find(o=>o.id===focus&&o.free&&!o.disabled&&/^paper:(focus|switchReview):/.test(o.id));
       if(!change)return true;
       if(focus.startsWith('paper:switchReview:')&&
          !reviewDesk(s,focus,opts).some(o=>o.id===q.scheduleCheck.prepare&&!o.disabled))return true;
       performAction(s,change);
     }
     if(select&&!alternatives(s,actions(s),select).some(o=>o.id===c.id))return true;
     const target=select?c.id:c.id==='base:prepare'?q.scheduleCheck.prepare:q.scheduleCheck.id;
     // Re-read the action from the current save. Never bypass availability
     // checks or auto-select a changed measurement after a reload.
     const item=selectedAction(s,actions(s),target,c.id==='base:proceed'?q.scheduleCheck.selection:undefined);
     if(!item)return true;
     if(q.scheduleCheck.lecture&&q.scheduleCheck.multi&&reviewPlan(s,item,actions(s),q.scheduleCheck.selection,true))return true;
     // A pre-153 save can still offer a paper action over the last
     // report slot. Only an explicit decision to miss the talk may do so.
     if(!q.scheduleCheck.outing&&(select||c.id==='base:prepare')&&!item.free&&item.id!=='degree:report'&&lastReportWeek(s))
       return warnReport(s,item);
     if(c.id==='base:prepare'&&item.id==='degree:write'&&lastWeekCheck(s,item,actions(s)))return true;
     // Save the exact measurement and any tentative deck choice. Only
     // reserve the deck if the player also confirms the strain warning.
     const saved=c.id==='base:reserve'?[q.scheduleCheck.reserve,...(q.scheduleCheck.later||[])]:
       c.id==='base:proceed'?q.scheduleCheck.reservation:null;
     if(!q.scheduleCheck.outing&&warnOverwork(s,item,c.id==='base:proceed'?q.scheduleCheck.selection:undefined,false,saved))return true;
     if(q.scheduleCheck.outing&&c.id==='base:prepare'&&lastWeekCheck(s,item,actions(s))){
       // Both working and resting can have consequences. Make the rest
       // option explicit so the two warnings never suggest each other first.
       const opts=m.queue[0].choices,rest=opts.find(o=>o.id==='base:proceed');
       if(rest){
         rest.label='締切を確認したうえで休む';
         opts.unshift(opts.splice(opts.indexOf(rest),1)[0]);
       }
       return true;
     }
     if(saved){
       const decks=saved.map(d=>MEvents.sessionPlan(s,d?.day)?.alt);
       if(decks.some((alt,i)=>!alt||alt.day!==saved[i]?.day||alt.project!==saved[i].project||alt.title!==saved[i].title))return true;
       MEvents.reserveSessions(s,decks);
     }
     if(!(q.scheduleCheck.outing&&c.id==='base:prepare')&&!item.free&&MSocial.offerHangout?.(s,item))return true;
     if(q.scheduleCheck.resumeWriting&&c.id==='base:prepare'&&item.id==='degree:pick:publication')
       item.config={writeAfter:m.doc.degree.progress};
     performAction(s,item);
   }else if(q.tour&&c.id.startsWith('social:tour:')){
     MSocial.visitFirst(s,c.id.split(':')[2]);
   }else if(pending&&c.id==='social:stay'){
     if(pending.reply)run(s,'choose',pending.item);
     else performAction(s,pending.item);
   }else{
     if(!pending&&MSocial.offerHangout?.(s,c,true))return true;
     // A week spent playing cancels tentative edits to the paper's figures.
     if(pending?.item.id.startsWith('paper:done:'))
       run(s,'choose',{...pending.item,id:pending.item.id.replace(':done:',':cancel:')});
     const start=m.queue.length;
     run(s,'choose',c);
     // The button explicitly promises to write. Don't consume a week if
     // the selection was canceled, changed the subject or needs a decision.
     if(c.id==='degree:confirm:publication'&&Number.isInteger(c.config?.writeAfter)&&
        !m.queue.length&&m.doc?.degree.progress===c.config.writeAfter)
       return act(s,'degree:write');
     if(q.side&&/^(campusLife:|social:chair:|social:rec:)/.test(c.id)){
       for(const next of m.queue.slice(start)){
         if(next.title&&next.title!==q.side||next.choices?.length)break;
         next.side=q.side;
       }
     }
   }
 }
 pump(s);return true;
}
function pump(s){
 const m=s.m;
 while(!m.queue.length&&!m.done){
  if(m.stage==='plan'){
   if(!m.force)return;
   // Calendar entries remain visible. Only offer sales on weeks with a free action.
   m.action={...m.force};m.stage='acting';
   run(s,'doAction',m.force);
  }else if(m.stage==='acting'){
   m.stage='after';
   const abroad=['travel:experiment','travel:calculate'].includes(m.action?.id);
   if(!abroad)for(const mod of Object.values(modules(s)))if(mod.after)report(s,()=>mod.after(s));
   // Degree deadlines run after social events. Check the offer only once
   // the whole week has been settled, just as when resuming this scene.
   if(m.social?.proposalWeek===m.w)MSocial.reconcileProposal(s);
  }else if(m.stage==='after'){
   checkStrain(s);
   if(m.queue.length)continue;
   const entry={w:m.w,label:m.action.label,changes:diff(s),id:m.action.id};
   m.timeline.push(entry);
   DialogueLog.record(s,{week:51+m.w,title:'今週の記録',lines:[{text:m.action.label}]});
   if(m.action.exhausted){consultation(s);continue;}
   if(m.w===104||m.doc&&m.w>=260&&m.w%52===0){
    if(!m.doc)m.failed=masterShortfalls(m);
    if(m.doc?m.doc.degree.passed:!m.failed.length&&!m.career.noDegreeJob)ceremony(s);
    else closeCourse(s);
    continue;
   }
   m.w++;week(s);
  }else if(m.stage==='ceremony'){
   closeCourse(s);
  }else if(m.stage==='consult'){
   homeBreak(s);
  }else if(m.stage==='return'){
   week(s);
   delete m.absentSince;
  }else if(m.stage==='letter'){
   yearEndMeeting(s);
  }else if(m.stage==='meeting'){
   // completed records the master's degree earned before entering D1.
   if(!m.doc)m.completed=false;
   Object.assign(m,{done:true,recoveryEnding:true,stage:'end',destination:'療養のため休学'});
  }else if(m.stage==='decision'){
   if(m.doc.outcome){m.done=true;m.stage='end';return;}
   if(!m.doc.extending||m.y>=7)throw Error('進路を選んでください');
   m.doc.extending=false;
   m.w++;week(s);
  }else throw Error('週の状態を確認してください');
 }
}
// The master's opening recalls the walk to the lab on the first day of M1.
const theorySpring='入学した日、黒板の隅の猫の隣に自分の名前があった。今日は猫が学位記を抱えてる。誰が描き足したんやろ。';
function ceremony(s){
 const m=s.m,doc=!!m.doc,staying=!doc&&m.career.route==='phd';
 m.stage='ceremony';
 const title=doc?'学位授与式':'修士課程修了式',degree=doc?'博士':'修士';
 const spring={
   theory:theorySpring,
   home:'修士の入学式の日も、こうやって大部屋の扉の前で立ち止まったっけ。今日は中から、みんなの笑い声がする。',
   macro:'入学した日は、構内図を広げてもこの研究室にたどり着けなかったなあ。今日は目をつぶっても来られそうや。',
   beam:'入学した日に見た、赤い丸だらけのカレンダー。あの頃は、丸が一つ増えるたびに、次は何を測るんだろうってわくわくしてたな。'
 };
 say(s,'me',doc?'大部屋に戻ると、机の上に修了式の写真が立ててある。あの日「M2」を「D1」に書き替えた名札、今日は外す日や。':spring[m.lab],'room',title);
 const prof=doc?{
   theory:'博士号取得、おめでとう。黒板の端に残していたあの式、次は君が誰かと一緒に続きを書いてや。',
   home:'博士号取得、おめでとう。これからは、僕のほうから研究の相談をさせてもらうこともあるやろうね。',
   macro:'博士号取得、おめでとう。今度ここに来るときは、ぜひ君の研究の話をしに来てな。僕も最前列で聞くから。',
   beam:'博士号取得、おめでとう。次に施設で会ったら、どんな実験をしているか、お互いに聞かせ合いましょうね。'
 }[m.lab]:'修士課程修了、おめでとう。'+(staying?'四月からはいよいよ博士やね。今日はまず、ここまでの二年間をみんなでお祝いしよう。':'四月からは新しい職場やね。またここに、どんな仕事をしてるか話しに来てね。');
 say(s,'prof',s.player.name+'さん、'+prof,'room',title).diploma=degree;
 say(s,'me',doc?'ありがとうございます。両手で受け取った学位記に、自分の名前と「博士」の二文字が並んでる。……何度でも読み返してしまうな。':
   'ありがとうございます！　両手で学位記を受け取った。「修士」か。……やっと実感が湧いてきた。','room','学位記を手に').diploma=degree;

 // Use the actual first defense slide or hearing panel, including its saved
 // comparison. Never substitute the currently selected research project.
 const t=doc?m.doc.degree:m.thesis;
 const hearing=doc&&t.history?.some(h=>h.label==='再審査　合格')?'再審査':'公聴会';
 const ref=doc?DDegree.hearingFigure(t):MEvents.defenseLead(m)||{project:t.project,index:t.evidence?.index};
 const panel=m.projects[ref?.project]?.figs[ref?.index];
 if(panel){
   const line=doc?'先生、'+hearing+'でこの図を見せたとき、発表時間があと五分あったらなって思ったんです。……今、その続きを話してもいいですか？':
     staying?'先生、修論発表のとき、この図を見ていて一つ思いついたんです。四月になったら、まずそれを試してみたいです。':
     '修論発表で最初に見せたのが、この図でした。就職しても、先生とこの図を囲んで話したことは、きっと覚えてます。';
   const memory=say(s,'me',line,'room',doc?hearing+'の一枚':'修論発表の一枚');
   if(doc)memory.figure=ref;
   else MEvents.thesisFigure(m,memory,ref);
   if(doc)say(s,'prof','もちろん。五分で切り上げなくてもいいよ。……あのね、実はこっちにも、あの日に聞きそびれたことがあるんだ。','room',hearing+'の続き').figure=ref;
 }else if(t.title){
   say(s,'me','「'+t.title+'」。表紙を開くと、いちばん書き直したページに、まだ付箋が残ってる。','room',doc?'博士論文を開いて':'修士論文を開いて');
 }

 const members=MSocial.members(s);
 const juniors=members.filter(p=>/^(4回生|M1)$/.test(p.year)||doc&&/^(M2|D1|D2)$/.test(p.year));
 const helped=p=>m.social?.mentored?.[p.id]||0;
 const junior=juniors.sort((a,b)=>helped(b)-helped(a)||(s.bonds[b.id]||0)-(s.bonds[a.id]||0))[0];
 if(junior){
   const voice=staying?'先輩、四月からもよろしくお願いします。次のゼミ、今度はこっちから質問しますからね！':
     helped(junior)?'先輩に相談したときのメモ、今もノートに挟んでます。今度は後輩に聞かれたら、ちゃんと答えられるように頑張ります。':
     doc?'先輩、博論の謝辞、読ませてもらいました。いつか自分が書くときには、先輩の名前も書かせてくださいね。':
     '先輩、修論を一冊、研究室に置いていってもらえますか？　自分が書くとき、もう一度読みたいんです。';
   say(s,junior.id,voice,'room','後輩からのひと言');
 }
 const photographer=MSocial.host(s);
 const shot=say(s,photographer,'みんな、もうちょっと真ん中に寄って！　学位記、ちゃんと写ってる？　じゃあ、タイマー押すよ！','room','研究室の集合写真');
 // The foreground is the group gathering for the timer. The ending photo
 // has space for the entire cohort, including the larger macro lab.
 const faculty=who(s,'prof').id;
 shot.photoGuests=members.filter(p=>p.id!==photographer).sort((a,b)=>
   Number(b.id===faculty)-Number(a.id===faculty)||Number(b===junior)-Number(a===junior)||
   (s.bonds[b.id]||0)-(s.bonds[a.id]||0)).slice(0,3).map(p=>p.id);
 if(!doc&&m.partner){
   const line={
     ito:'修了おめでとう！　今日は一冊、きみの好きな本を選んで。表紙の裏に、今日の日付を書いて渡したいんよ。',
     yu:'修了おめでとう！　ほら、カップのふた開けてみて。泡の上に「修了」って書くの、朝から何回も練習したんだ。',
     shiori:'修了おめでとう！　いつもの道やけど、今日はゆっくり歩こ。式の話、最初から全部聞きたいな。',
     rin:'お互い、お疲れさん。修論書いてる間、ずっと行きたかったお店、今日は予約してん。二人分やで。',
     gaku:'修了おめでとう！　学位記を見て笑ってる今の顔、撮りたかったなあ。……もう一回、開いてみてくれる？'
   }[m.partner];
   if(line){
     MSocial.see(s,m.partner);
     say(s,m.partner,line,m.partner==='yu'?'cafe':'river','修了式の帰り道');
   }
 }
}
// The recognition is attached to the published article, not to acceptance.
const editorsBonus=p=>p.status==='published'&&p.editorsChoice?(p.first?3:1):0;
function masterShortfalls(m){
 const c=m.career,t=m.thesis,failed=[];
 if(!t.submitted)failed.push('修論未提出');
 if(!t.presented)failed.push('修論未発表');
 if(!(c.route==='phd'||(c.route==='job'&&(c.company||c.offerReview))))failed.push('進路未決定');
 return failed;
}
// The course summary and scholarship waiver use different rubrics. The
// breakdown and the final grades share the same publication and talk counts.
function masterResults(m){
 const tally=first=>{
   let published=0,accepted=0,review=0,venue=0,choice=0;
   for(const p of m.papers||[]){
     if(!!p.first!==first)continue;
     if(p.status==='published'){
       published++;
       if(first){
         const min=MPaper.journals.find(j=>j[0]===p.journal)?.[1]||4;
         venue+=Math.floor((min-4)/3);
       }
       choice+=editorsBonus(p);
     }else if(p.status==='accepted')accepted++;
     else if(['review','major','minor'].includes(p.status))review++;
   }
   const points=(first?12*published+8*accepted+2*review:3*published+2*accepted+review)+venue+choice;
   return {published,accepted,review,venue,choice,points};
 };
 const lead=tally(true),joint=tally(false),papers=lead.points+Math.min(9,joint.points);
 const credited=MEvents.creditedTalks(m);
 const international=credited.filter(v=>v.international).length,domestic=credited.length-international;
 const awards=credited.filter(v=>v.award).length,talks=2*domestic+4*international+awards;
 const dc1=m.dc1==='採択'?7:0,grow=m.grow==='採択'?3:0;
 const grades={defense:m.thesis.score||0,papers:Math.min(30,papers),presentations:Math.min(20,talks),grants:dc1+grow};
 return {grades,lead,joint,papers,domestic,international,awards,talks,
   repeats:(m.talks?.length||0)-credited.length,b4:credited.filter(v=>v.y===0).length,dc1,grow};
}
// The last weekly action is already in the timeline. Let the ceremony play
// once before enabling the master's ending or asking for a doctoral job choice.
function closeCourse(s){
 const m=s.m;
 if(m.doc){
   m.stage='decision';
   report(s,()=>Doctor.closeYear(s));
   return;
 }
 const c=m.career;
 m.done=true;m.stage='end';
 m.completed=!m.failed.length&&!c.noDegreeJob;
 recordMasterMode(s);
 m.destination=m.completed||c.noDegreeJob?(c.route==='phd'?'博士後期課程':c.company):'修士課程を継続';
 m.grades=masterResults(m).grades;
 m.score=Object.values(m.grades).reduce((a,v)=>a+v,0);

}
function calendar(s,w){
 const d=cal[w];if(!d||finished(s)&&w>s.m.w)return [];
 const labels=[...(MEvents.calendar?.(s,w)||[]),...(MLife.calendar?.(s,w)||[])];
 if(s.m.doc&&d.y>=3)for(const mod of [Doctor,DDegree,DCareer])labels.push(...(mod.calendar?.(s,w)||[]));
 labels.push(...(globalThis.MCampusLife?.calendar(s,w)||[]));
 labels.push(...(globalThis.MTA?.calendar(s,w)||[]));
 if(s.m.papers?.some(p=>p.readerReply?.intent==='joint'&&p.readerReply.meetingWeek===w))
   labels.push('国際共同研究の打ち合わせ');
 if(s.m.lab==='theory')labels.push(...MTheory.calendar(s,w));
 if(s.m.doc&&d.y>=3)labels.push(...(globalThis.MOverseas?.calendar(s,w)||[]));
 if(w===1)labels.unshift('入学式');
 if(s.m.booked?.[d.y]===d.month&&d.week===1)labels.push('共用装置は月末まで予約済み');
 if(w===104)labels.push(s.m.doc||s.m.completed?'修了式':s.m.career?.noDegreeJob?'研究室の最終日':MLife.staying(s.m)||!MEvents.defenseExpected(s)?'年度末の面談':'修了式');
 if((d.month===6||d.month===11)&&d.week===1)labels.push(MSocial.recreationTitle(d));
 if(d.month===12&&d.week===4)labels.push('クリスマス');
 if(d.month===1&&d.week===1)labels.push('お正月');
 return [...new Set(labels.filter(Boolean))];
}
const base={
 actions(s){return [
  {group:'rest',id:'base:sleep',label:'家でゆっくり休む',desc:has(s,'sleep-mask')?'アイマスクをつけて、朝の光を気にせず眠ろう。':'明日のアラームを切って、しっかり休もう。'},
  {group:'rest',id:'base:walk',label:'鴨川を歩く',desc:'気分転換に、いつもの川沿いへ。'}
 ]},
 doAction(s,id){
  const home=id==='base:sleep';
  gain(s,'energy',home?MX.int(s,40,50)+(has(s,'sleep-mask')?5:0):MX.int(s,24,32));
  s.m.exhaust=0;
  const lines=home?[
   'カーテンの隙間から光が差している。よく寝たなあ。……もうお昼？',
   '目が覚めて、時計を見て、布団に戻った。予定のない朝って、こんなにうれしかったっけ。',
   '読みかけの小説を開いた。しおりにしていたレシート、日付が去年だ。',
   '洗濯機が止まるまで、ちょっと横に……。起きたら、洗濯物がすっかりしわくちゃになってた。',
   '久しぶりに鍋いっぱいのカレーを作った。明日の分まであるのが、ちょっとうれしい。',
   '机の上を片づけたら、なくしたと思っていたイヤホンが出てきた。今日は音楽を聴きながら、のんびりしよう。'
  ]:[
   '川べりに座って、石をいくつか飛ばした。三つ跳ねたところで、隣の子にあっさり記録を抜かれた。',
   '頭の上をトビがぐるぐる回ってる。……このおにぎり、橋の下で食べよう。',
   '飛び石を渡った。向こう岸に着く頃には、気持ちも軽くなっていた。',
   'サックスの練習をしている人がいる。帰り道、さっきより少し長くメロディーが続いた。',
   'ベンチの端で、二匹の猫が丸くなっている。起こさないように、そっと隣に座った。',
   'いつもより橋ひとつぶん遠くまで歩いた。帰りは、あのパン屋さんに寄っていこう。'
  ];
  say(s,'me',lines[s.m.timeline.filter(t=>t.id===id).length%lines.length],home?'home':'river',home?'ひと休み':'鴨川沿い');
  if(!home)globalThis.MCampusLife?.walk(s);
 }
};
globalThis.MX={juniorTalk,finished,recordMasterMode,masterResults,masterShortfalls,jsps,selectionMail,applicationResult,sceneReward,beginAction,dueNow,energyCost,slideGain:Research.slideGain,grade,limit,doctoralEligible,doctorate,editorsBonus,refreshText,advanced,at,date,cal,labs,roll:G.roll,int:G.int,has,achieve,bond,gain,say,ask,force,eligible,who,start,act,respond,actions,calendar,modules,diff,sceneLog,feedback,reservedWeek,planRisks,publicationRisk,committedWork};
})();

