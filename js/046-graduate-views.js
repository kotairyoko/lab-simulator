
(()=> {
'use strict';
const groupNames={
 research:['実験','flask','測定・準備'],analysis:['解析・文献','plot','作図・文献調査'],paper:['論文','book','執筆・査読対応'],
 conference:['発表・ゼミ','talk','学会・質疑'],thesis:['修士論文','thesis','執筆・発表練習'],career:['進路・申請','case','就活・奨学金'],
 social:['交流','users','同期・先輩・後輩'],shop:['買い物','bag','本屋・雑貨屋'],rest:['生活','cup','休養・バイト・持ち物']};
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(act,id,label,kind='',disabled=false)=>'<button type="button" class="mx-btn '+kind+'" data-do="mx-'+act+'" data-id="'+e(id)+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
const yen=v=>v.toLocaleString('ja-JP')+'円';
const nl=text=>e(text).replaceAll('\n','<br>');
const main=(name,h)=>'<section class="mx '+name+'">'+h+'</section>';
function person(s,id){return MX.who(s,id)}
const button=(act,label,cl,id='',disabled=false,pressed)=>'<button type="button" class="'+cl+'" data-do="'+act+'" data-id="'+e(id)+'"'+(typeof pressed==='boolean'?' aria-pressed="'+pressed+'"':'')+(disabled?' disabled':'')+'>'+label+'</button>';
const controls=ui=>({icon:()=>'',readingControl:()=>'',...ui,esc:e,btn:button});
function top(s){
 const m=s.m,season=([3,4,5].includes(m.month)?'spring':[6,7,8].includes(m.month)?'summer':[9,10,11].includes(m.month)?'autumn':'winter');
 const weeks=[5,7,8,12].includes(m.month)?5:4;
 const progress='<span class="mx-weeks" aria-hidden="true">'+Array.from({length:weeks},(_,i)=>'<i class="'+(i+1===m.week?'now':i<m.week?'past':'')+'"></i>').join('')+'</span>';
 return '<header class="mx-top '+season+'">'+btn('go','', '<b>'+MX.grade(m.y)+'</b><strong>'+m.month+'月 第'+m.week+'週</strong>'+progress+'<small>'+MX.labs[m.lab]+'</small>','mx-date')+
 '<nav>'+btn('go','notes','研究ノート')+btn('go','roster','メンバー')+btn('go','calendar','年間予定')+btn('go','title','タイトル')+'</nav></header>';
}
function dateLabel(w){return MX.date(w).replace(/^[MD]\d　/,'')}
const labPages=['research','analysis','paper','conference','thesis'];
const jump=(id,html,cl='hub-dock-button')=>'<button type="button" data-do="mx-go" data-id="'+e(id)+'" class="'+cl+'">'+html+'</button>';
// Omit this year's unreachable hearing and its post-degree meeting from
// both displays. Do not change the calendar used by the event scheduler.
function visibleDates(s,w){
 const dates=MX.calendar(s,w);
 if(!s.m.doc||MX.cal[w]?.y!==s.m.y||w<s.m.w)return dates;
 const conditional=name=>name==='博士論文公聴会'||name==='博士課程修了後の進路相談';
 return dates.some(conditional)&&DDegree.publicationTooLate(s)?dates.filter(name=>!conditional(name)):dates;
}
function deadlines(s){
 const m=s.m,goals=[];
 for(let w=m.w;w<=MX.limit(m);w++){
  const dates=visibleDates(s,w);
  const event=dates.find(label=>/開始の最終週|執筆の最終週/.test(label))||dates.find(label=>{
   if(/見送り/.test(label)||(m.career.deferred||m.career.noDegreeJob)&&/修了式|修論提出|修論発表/.test(label)||m.thesis.submitted&&/修論提出/.test(label)||
      m.doc?.degree.submitted&&/博士論文提出/.test(label)||m.doc?.degree.failed&&/公聴会/.test(label))return false;
   return w===m.w?/締切|期限|最終週/.test(label):/締切|期限|最終週|大型施設実験 1|申込|（発表予定）|全体発表会|コロキ発表|^修論発表$|修士中間発表|進路決定|修了後の進路相談|修了式|博士課程の進路相談|D3発表会|公聴会|再審査|学位授与式|年度末の進路面談|企業面接/.test(label);
  });
  if(!event)continue;
  const name=event.replace('（発表予定）','で発表').replace(' 1/2','');
  if(!goals.some(g=>g.name===name))goals.push({week:w,name});
  if(goals.length===2)break;
 }
 return goals;
}
function beamConflict(s,e){
 const m=s.m;
 if(m.lab!=='beam'||e.day<m.w+1||e.day>m.w+2||!MEvents.beamStart(s,m.w+1))return '';
 const same=e.day===m.w+1;
 const when=same?'来週は':'来週からの';
 const name=same?e.name+'とビームタイムが重なる。':'ビームタイムは2週目が'+e.name+'と重なる。';
 return when+name+'どちらに行こう？';
}
function talkGuide(s,can){
 const m=s.m;
 const conflict=m.meetings.list.find(e=>['present','listen'].includes(e.status)&&beamConflict(s,e));
 if(conflict)return ['conference','学会と施設実験の予定を確認',beamConflict(s,conflict)+
   (conflict.status==='present'&&conflict.day===m.w+1?'施設に行くなら、今週中に発表を取り下げよう。':'')];
 const soon=m.meetings.list.filter(e=>e.status==='present'&&e.day>m.w&&e.day<=m.w+5).sort((a,b)=>a.day-b.day)[0];
 if(!soon)return;
 const p=m.projects[soon.project],active=m.active===soon.project;
 if(!p)return;
 if(MEvents.updateTooLate(m,soon)&&!MEvents.ready(m,soon))return ['conference','発表予定を確認する',
   '来週の'+soon.name+'、今からでは資料が間に合わない。今週中に'+(soon.invited?'講演を辞退しよう。':'発表を取り下げよう。')];
 const tip=MEvents.slideUpdate(m,soon);
 if(tip){
  const when=soon.day===m.w+1?'来週の'+soon.name:soon.name+'まであと'+(soon.day-m.w)+'週';
  if(active&&can('sci:slides'))return ['conference','発表資料を更新する',when+'。'+(tip.repeat?'このままだと前と同じ発表だ。':'')+tip.result+'を加えるなら、資料を更新しよう。'];
  if(!active&&can('sci:updateSlides:'+soon.project))return ['conference','発表資料を更新する',when+'。「'+p.title+'」の資料に'+tip.result+'を入れてみようか。'];
 }
 if(MEvents.expiredTalk(m,soon)){
   const due=soon.day-m.w;
   const old=soon.name+'には、新しい研究成果が必要だ。';
   if(soon.fixed||soon.invited)return ['calendar','発表予定を確認する',old+'今の資料のままでは発表できない。'];
   if(due===1)return ['conference','発表予定を確認する',old+'今週中に資料に反映しないと当日取り下げ扱いだ。間に合わなければ今週のうちに取り下げよう。'];
   if(!active&&can('sci:open:'+soon.project))return ['research','発表テーマに戻る',old+'「'+p.title+'」に戻り、別の結果をまとめよう。'];
   if(active&&(can('sci:analyze')||can('sci:improve')))return ['analysis',can('sci:analyze')?'新しい図を作る':'再解析で発表を更新',old+'新しい結果を出して、発表前に「発表・ゼミ」で資料を更新しよう。'];
   return ['conference','発表内容を見直す',old+'新しい成果を加えて資料を更新しよう。'];
 }
 if(soon.day!==m.w+1)return;
 if(!soon.fixed&&!(p.figs.length&&(active?m.slides:p.slides))&&soon.invited){
   return ['conference','招待講演の準備を確認','来週は'+soon.name+'。当日に講演できないと、助教には応募できず、大学や研究機関の内定も取り消される。間に合わなければ今週中に辞退しよう。'];
 }
 if(soon.fixed||p.figs.length&&(active?m.slides:p.slides)){
  if(can('event:practice'))return ['conference','発表練習へ','来週は'+soon.name+'。一番伝えたい結果、時間内に説明できるかな。'];
 }else if(!active&&can('sci:updateSlides:'+soon.project)){
  return ['conference','発表資料を作る','来週は'+soon.name+'。「'+p.title+'」の資料を今週中に仕上げよう。'];
 }else if(!active&&can('sci:open:'+soon.project)){
  return ['research','発表テーマに戻る','来週は'+soon.name+'。「'+p.title+'」に切り替えて、今週中に発表資料を作ろう。'];
 }else if(active&&can('sci:slides')){
  return ['conference','発表資料を作る','来週は'+soon.name+'。今週中に主役の図を決めて、発表資料を仕上げよう。'];
 }
}
function mentorGuide(s,can,needsPlot){
 const m=s.m,r=m.doc?.question;
 if(m.y>5)return;
 if(can('doc:compare'))return ['analysis','後輩と図を比べる','あのときの疑問、今なら二人で確かめられそうだ。前の図も開いてみよう。'];
 if(can('doc:temperature'))return ['analysis','後輩と温度の違いを比べる','温度の違いなら先に確かめられる。方位を変えた図も忘れずに比べよう。'];
 if(can('doc:paper:review'))return ['analysis','掲載した図を見直す',Doctor.paperNote(s)];
 const follow=m.doc?.paperFollow;
 if(follow?.stage==='started'&&can('doc:paper:reopen')){
   if(!Doctor.paperWindow(s,follow))return ['analysis','掲載図の再解析を相談する',Doctor.paperNote(s)];
   const proj=m.projects[follow.project],d=proj?.data[follow.base];
   if(proj===m.projects[m.active]&&can('sci:analyze')&&DDegree.pendingReverse(proj,d))
     return ['analysis','反転測定を解析する',Doctor.paperNote(s)];
   if(!MDiscovery.canCompare(proj,follow.base))return ['analysis','後輩と別の図を選ぶ',Doctor.paperNote(s)];
   if(proj===m.projects[m.active]&&!proj.pending&&can('sci:measure')&&m.week===2)
     return ['research','掲載論文の追加測定',Doctor.paperNote(s)];
 }
 if(!r)return;
 if(can('doc:plan'))return ['analysis','後輩と測定の相談をする',Doctor.questionNote(s)];
 const p=m.projects[r.project],base=p?.data[r.base];
 if(r.stage!=='started'||!base)return;
 const plan=['research','後輩との測定計画',Doctor.questionNote(s)];
 if(r.project!==m.active)return can('sci:open:'+r.project)?plan:null;
 if(base.beam44&&needsPlot)return ['analysis','後輩と比べる図を作る','施設から持ち帰ったデータを解析しよう。方位の違いを調べるには、'+base.temperature+' Kで'+base.direction+'とは別の方位の図が必要だ。'];
 if(needsPlot)
  return ['analysis','後輩と比べる図を作る','「'+base.title+'」と見比べるデータが取れた。後輩に見せる前に、同じ軸で図にしてみよう。'];
 if(p.kind==='arpes'&&MEvents.beamAhead(s))return ['calendar',plan[1],'次の施設実験はいつだっけ。後輩と約束した「'+base.title+'」の測定条件を一緒に決めておこう。'];
 if(!p.pending&&can('sci:measure'))return plan;
}
// Use live, selectable interviews and this year's offers. The last interview
// may coincide with the handover. Never redirect a player who chose a PhD.
function interviewGuide(s,find){
 const m=s.m,c=m.doc?.career||m.career;
 if(m.doc){
   if(DCareer.selected(s)||!DCareer.companySearch(s)||DCareer.validOffers(s).some(o=>o.kind==='company')||!find(/^djob:interview:/))return;
   if(m.doc.degree.failed&&!m.doc.degree.presented)return;
 }else if(!['job','unsure'].includes(c.intent)||c.offers.length||!find(/^life:interview:/))return;
 const winter=m.y>=5&&m.month<=3;
 const last=winter?m.month===3&&m.week===4:m.month===5&&m.week===5;
 if(m.y>5&&m.month===5&&(last||m.week===2))return ['career',last?'春の企業面接の最終週':'春の企業面接を受ける',
   (last?'今週':'今月')+'で春の面接はおしまいだ。次は1月。気になる会社に今のうちに話を聞きにいこう。'];
 if(last)return ['career','最後の企業面接へ',winter?'内定はまだない。春から働くなら、面接を受けられるのは今週が最後だ。':'今週で企業の面接が終わる。まだ内定がないし、気になる会社に話を聞きにいこう。'];
 if(m.week===2)return ['career','企業面接を受ける',m.month===5||winter&&m.month===3?
   '今月が面接の最終月だ。まだ内定がないし、応募できる会社を確かめよう。':
   c.intent==='unsure'?'進学するかはあとで決められる。今のうちに会社の人の話も聞いてみようかな。':
   'まだ内定がない。研究で工夫したこと、面接でどう伝えよう。'];
}
function beamGuide(s,can){
 if(can('life:nextRun'))return ['career','来年度の測定計画','来年のビームタイムで最初に比べる二枚、先生と相談しておこう。'];
 if(can('life:beamPair'))return ['career','比較条件を決める',MEvents.thesisHint(s)];
 if(can('life:beamDraft'))return ['career','施設利用申請書を書く',MEvents.thesisHint(s)];
}
// The same suggestion drives the thought bubble and the optional setup button.
// Always validate against the current control domains, including old saves.
function measurementTip(s){
 const m=s.m,p=m.projects[m.active],setup=MScience.measurementSetup(s);
 if(!setup||setup.pending||p.retry||MScience.machineBusy(s))return;
 const propose=(values,text)=>{
   const config={...MScience.measurementSetup(s,values).defaults,...values};
   const plan=MScience.measurementPlan(s,config);
   return plan&&!plan.disabled?{config,text,preset:plan.label}:undefined;
 };
 const dual=MScience.probeGuide(p);
 if(dual)return dual.config?propose(dual.config,dual.text):dual;
 const data=p.data.filter(d=>!d.unknownField&&d.mode!=='xrd');
 const first=data.find(d=>d.w>(m.doc?104:0))||data[0];
 const choices=k=>setup.controls.find(c=>c.key===k)?.options.map(o=>o.value)||[];
 const fine=!!first?.fine;
 if(p.key==='synth'){
   if(!data.length)return propose({mode:'resist'},'できた結晶を冷やしてみよう。磁場をかけずに電気抵抗を測ったら、どうなるかな。');
   if(!data.some(d=>d.mode==='mag'))return propose({mode:'mag'},'抵抗の変化は結晶のどれくらいの部分で起きているんだろう。磁化でも確かめよう。');
   if(!data.some(d=>d.mode==='resist'))return propose({mode:'resist'},'磁化が変わった温度で、抵抗も下がるかな。磁場をかけずに測ってみよう。');
   return;
 }
 if(choices('temperature').length){
   const t=[2,8,4,6].find(v=>choices('temperature').includes(v)&&!data.some(d=>d.temperature===v));
   const feature={current:'電流を逆にしたときのピークの動き',piezo:'歪みを加えたときの磁化',splitting:'二本のピークの間隔'}[p.key];
   if(t!=null)return propose({temperature:t,fine},first?
     '今度は'+t+' Kで、'+feature+'を比べてみよう。':'まずは'+t+' Kで、'+feature+'を見てみよう。');
   return;
 }
 if(choices('pressure').length){
   const pressure=[0,1,1.5,2,.5].find(v=>choices('pressure').includes(v)&&!data.some(d=>d.pressure===v));
   if(pressure!=null)return propose({pressure,fine},!pressure?'常圧で冷やすと、抵抗はどの温度から下がるかな。':
     pressure+' GPaで抵抗を測ってみよう。'+(first?'圧力で転移の様子はどう変わるかな。':'まずはこの曲線を基準にしよう。'));
   return;
 }
 const fields=choices('field');
 if(!fields.length)return;
 if(p.kind==='nmr'){
   const present=(mode,field)=>data.some(d=>d.mode===mode&&d.field===field);
   const base=data.find(d=>fields.includes(d.field)&&!present(d.mode==='t1'?'spectrum':'t1',d.field));
   if(base){
     const mode=base.mode==='t1'?'spectrum':'t1';
     return propose({mode,field:base.field,fine:!!base.fine},'同じ'+MScience.fieldLabel(base.field)+'で'+
       (mode==='t1'?'T₁':'スペクトル')+'も測ろう。共鳴線と緩和率、同じ温度で変化するかな。');
   }
   const field=fields.find(h=>!present('spectrum',h));
   if(field!=null)return propose({field,mode:'spectrum',fine},(first?'磁場を'+MScience.fieldLabel(field)+'に変えると、ピークはどう動くかな。':
     'まずは'+MScience.fieldLabel(field)+'で、温度を変えながら共鳴線を追ってみよう。'));
   return;
 }
 if(!choices('sample').length||['metal','magnet'].includes(p.key))return;
 const sample=first?.sample||'A',mode=setup.defaults.mode,what=p.kind==='ac'?'交流磁化率':'電気抵抗';
 if(!first)return propose({sample,mode,field:fields[0]},'試料Aの'+what+'を測ってみよう。冷やしていくと、どこで変化が出るかな。');
 const sameRange=d=>!p.rangeTest||!!d.fixedRange===!!first.fixedRange;
 const range=choices('fixedRange').length?{fixedRange:!!first.fixedRange}:{};
 const comparable=c=>!p.rangeTest||sameRange(MScience.measurementPlan(s,c)?.config||{});
 // A refined overseas AC trace may precede every locally repeatable run.
 // Compare the effective precision, including any active literature preset.
 const refs=p.kind==='ac'||p.key==='fieldpeak'?data.filter(d=>d.mode===mode&&!d.outside&&['A','B'].includes(d.sample)):[first];
 const paired=refs.some(a=>data.some(b=>b.sample&&b.sample!==a.sample&&b.mode===a.mode&&!b.outside&&
   b.field===a.field&&MScience.samePrecision(a,b)&&sameRange(b)));
 if(!paired)for(const ref of refs){
   if(!fields.includes(ref.field)||ref.refineGrid)continue;
   const other=ref.sample==='A'?'B':'A';
   const alternate={sample:other,mode,field:ref.field,fine:!!ref.fine,...range};
   const plan=MScience.measurementPlan(s,alternate);
   if(plan&&!plan.disabled&&sameRange(plan.config)&&MScience.samePrecision(ref,plan.config))
     return propose(alternate,'試料'+other+'でも同じ結果になるかな。'+(p.rangeTest?'磁場、精度、記録レンジ':'磁場と精度')+'をそろえて、'+what+'を比べよう。');
 }
 const field=fields.find(h=>!data.some(d=>d.field===h&&d.sample===sample&&sameRange(d))&&comparable({sample,mode,field:h,fine,...range}));
 if(field!=null)return propose({sample,mode,field,fine,...range},'試料'+sample+'で、磁場を'+MScience.fieldLabel(field)+'に変えてみよう。転移の様子はどう変わるかな。');
}
function applicationGuide(s,available){
 const m=s.m,c=m.doc?.career;
 const options=[];
 for(const a of available){
   const [prefix,cmd,k]=a.id.split(':');
   if(prefix==='doc'&&cmd==='grant'){
     const r=m.doc.funding.rounds[k];
     options.push({...r,name:a.label.split('　')[0]});
   }
   if(prefix==='djob'&&cmd==='write'){
     const r=c.posts.find(p=>p.id===k);
     if(r&&!DCareer.offers(s).some(o=>o.kind==='faculty'&&r.kind!=='pd'))options.push(r);
   }
 }
 for(const r of options.sort((a,b)=>a.due-b.due)){
   const last=m.w===r.due||m.w===r.due-1&&MEvents.blocked(s,r.due);
   if(r.id==='dc2'&&!s.flags?.superEasy&&r.lv<2){
     // Only an actual booking consumes a future week. A possible beam
     // trip is optional until the player decides to leave.
     const slots=[];
     for(let w=m.w;w<=r.due;w++)if(!MX.reservedWeek(s,w))slots.push(w);
     if(slots.length<2-r.lv){
       if(!r.lv&&m.w===r.due-1&&available.some(a=>a.id==='event:cancel:'+r.due))
         return ['conference',MX.reservedWeek(s,r.due)+'の予定を確認','学振DC2は初稿だけでは採択されない。来週の参加を取り消せば、今週は初稿、来週は推敲に使える。'];
       continue;
     }
     if(slots.length===2-r.lv)return ['career',r.name+'の申請書',r.lv?
       '採択を目指すなら、今週が推敲の最後の機会だ。':
       '採択には推敲まで必要だ。今週は初稿を書いて、'+(slots[1]===m.w+1?'来週':dateLabel(slots[1]))+'は推敲に使おう。'];
   }
   if(last||m.w===r.open||!r.lv&&m.w===r.due-2){
     const when=m.w===r.due?'今週末が締切だ。':last?'締切の週は予定がある。今のうちに進めよう。':dateLabel(r.due)+'が締切だ。';
     return ['career',r.name+'の申請書',when+(r.lv?'もう一度、研究の狙いが伝わるか読み返そう。':'まずは研究で何を明らかにしたいか、一行書いてみよう。')];
   }
 }
}
function guide(s,p,all,waiting,review,figures){
 const m=s.m,t=m.thesis,budget=MEvents.thesisBudget(s);
 const reschedule=!m.doc&&(m.career.deferred||m.career.noDegreeJob);
 const timer=reschedule?null:budget;
 const available=all.filter(a=>!a.disabled),can=id=>available.some(a=>a.id===id);
 const find=re=>available.find(a=>re.test(a.id));
 const interview=interviewGuide(s,find);
 const last=m.timeline?.at(-1);
 const recent=last?.w===m.w-1?last.id||'':'';
 if(m.w%52===0&&m.y>=5){
   if(interview)return interview;
   if(can('doc:handover'))return ['analysis','後輩にノートを託す','研究室で過ごす最後の週だ。うまくいかなかった日のメモも、'+(m.lab==='theory'?'次に計算する人':'次に測る人')+'に渡しておこう。'];
   return ['notes','研究ノートを開く',m.doc.degree.passed?'最後のページまで読み返してみよう。最初に気になっていたことに、今ならどう答えるだろう。':'年度の最後に、ここまでの成果と残った課題を整理しよう。'];
 }
 const beam=reschedule&&beamGuide(s,can);
 if(beam&&(m.week===1||m.w===MX.at(2,9,4)||m.w===104))return beam;
 // A real deadline can take precedence over the regular rotation.
 let reminder;
 if(m.doc){
   const d=m.doc.degree,{meeting,due,defense,retry}=DDegree.deadlines(s);
   if(can('degree:report')&&m.w>=MX.at(m.y,10,1)){
     const plan=['thesis','D3発表会の資料を作る',DDegree.hint(s)];
     if(meeting-m.w<=2)return plan;
     if(m.week%2)reminder=plan;
   }
   if(m.y>=5&&m.w<due-6&&m.papers.some(p=>p.first&&['major','minor'].includes(p.status))){
     const revision=DDegree.revisionSchedule(s);
     const alternative=revision?.reconsider;
     if(alternative?.start===m.w&&can('event:cancel:'+alternative.day))
       return ['conference','招待講演の予定を確認',revision.note];
   }
   const end=d.submitted?(d.retry?retry:defense):due;
   const hearing=d.retry?'再審査':'公聴会';
   const preparing=d.submitted||d.progress>=4;
   const step=preparing&&can('degree:slides')&&DDegree.needsSlides(s)?(d.slides?'公聴会のスライドを磨く':hearing+'のスライドを作る'):
     preparing&&!d.rehearsed&&can('degree:rehearse')?hearing+'の通し練習':
     d.submitted?hearing+'の準備':can('degree:write')?'博士論文を書く':'博士論文を確認';
   let degree=['thesis',step,DDegree.hint(s)];
   if(!d.passed&&!d.failed&&m.y>=5){
    if(!d.submitted&&d.progress>=4){
      const c=DDegree.candidates(s);
      if(can('degree:pick:publication')&&c.pub.length&&!c.publishedPicks.length)
        return ['thesis','掲載済みの公表論文を選ぶ',DDegree.hint(s)];
      if(DDegree.publicationTooLate(s,c)){
        const late='今年度の博論提出には、筆頭論文の掲載が間に合わない。';
        degree=m.y<7?
          ['thesis','来年度の博論に備える',late+'原稿や発表資料、通し練習の記録は来年度に引き継げる。'] :
          ['career','春からの進路を確認',late+'「進路・申請」で状況を整理して、先生に相談しよう。'];
      }
    }
    if(end-m.w<=(d.submitted?1:4-d.progress))return degree;
    if(m.month===9&&m.week===1&&!d.submitted){
      const c=DDegree.candidates(s);
      if(!c.main.length||!c.selectable.length)return ['thesis','博論に使う論文を確認',DDegree.hint(s)];
      if(can('degree:pick:publication')&&c.publication==null)return ['thesis','公表論文を選ぶ',DDegree.hint(s)];
    }
    if((d.retry||end-m.w<9)&&m.w%2)reminder=degree;
   }
   const application=applicationGuide(s,available);
   if(application&&!interview)return application;
   if(d.failed&&m.week===1&&m.month===3)reminder=['thesis','今年度の審査を振り返る',DDegree.hint(s)];
   if(can('doc:handover')&&m.week===1)reminder=['analysis','後輩にノートを託す','最後のひと月だ。実験ノートを広げて、次に測りたいことを後輩と話しておこう。'];
   if(m.w===108){
     if(m.lab==='theory'){
       if(!m.life.goods.thWS||!m.life.goods.thGPU)return ['shop','計算機を見に行く','研究室に届いたカタログ、気になってた計算機が載ってる。値段だけでも見てみようかな。'];
     }else if(!['amp','logger','scope','station'].some(k=>m.life.goods[k]))return ['shop','装置を見に行く','研究室に届いたカタログ、気になってた測定器が載ってる。値段だけでも見てみようかな。'];
   }
   if(!reminder&&m.w!==105&&m.week===1&&[4,7,10,1].includes(m.month)&&!d.passed&&!d.failed&&
     (m.y>=5||!/^(paper:(write|polish):|sci:(prep|measure|analyze|develop|xrd|synth)$)/.test(recent)))reminder=degree;
 }
 const timing=timer&&[timer.target,(timer.target==='research'&&m.lab==='theory'?'計算':groupNames[timer.target][0])+'へ',timer.text];
 if(timer?.urgent)return timing;
 if(interview&&(m.week===5||s.energy>10))return interview;
 if(timer)return timing;
 const session=MEvents.sessionPlan(s);
 if(session&&!session.saved&&(session.alt||!session.impossible)){
   if(!session.alt&&!p.figs.length&&can('sci:analyze'))return ['analysis',session.label+'の図を作る',session.text];
   return ['conference',session.label+'の資料を確認',session.text];
 }
 const lastChance=MLife.grantGuide(s);
 if(lastChance&&find(/^life:grant:/))return ['career','申請書を開く',lastChance];
 const talk=talkGuide(s,can);
 if(talk)return talk;
 if(reminder)return reminder;
 if(s.energy<=10)return ['rest','休養する','さっきから同じ行を読んでる。今日はもう、帰って寝ようかな……。'];
 if(can('life:grant:dc2')&&m.w===MX.jsps(2).open)return ['career','学振DC2の申請書','博士課程に進んで何を確かめたいか、修論を書いた今のうちにまとめておこう。'];
 if(find(/^life:grant:/)&&MX.calendar(s,m.w).some(x=>x.includes('募集開始')))return ['career','申請書を開く','どんな研究がしたいか、まず一行書いてみよう。'];

 const company=m.doc?m.doc.career.route==='company':['job','unsure'].includes(m.career.intent);
 if(company&&!(m.doc?.career||m.career).interns?.length&&find(/^(life|djob):intern:/)&&
   (m.month===7&&m.week===1||m.month===12&&m.week===2))
  return ['career','インターンを探す','研究室で覚えたこと、会社ではどう使うんだろう。2週続けて行けるうちに見に行こうかな。'];
 if(m.career.noDegreeJob&&!m.doc&&(m.week===1||m.w===104))return ['notes','引き継ぎ用にノートを確認',MEvents.thesisHint(s)];
 // Keep unfinished work visible without letting a single open task, or a
 // backlog of unanalysed measurements, suppress every other opportunity.
 const pending=[],ideas=[];
 const analyzed=recent==='sci:analyze'||recent.startsWith('sci:revisit:');
 const newData=p.data.some(d=>!d.analyzed&&d.w===m.w-1);
 const firstRun=m.w===1||m.w===105||['sci:prep','sci:develop','sci:xrd'].includes(recent);
 const retryPrep=['research','準備をやり直す','前回つまずいたところはノートに残してある。今度はそこから確かめよう。'];
 if(p.prepMiss&&can('sci:prep')&&last?.id==='sci:prep'&&last.w===m.w-1)return retryPrep;
 if(p.pending&&can('sci:measure')){
  const resume=['research','積算を続ける','前半の信号は記録してある。同じ条件で続きを測ろう。'];
  if(p.nmrStart===m.w-1)return resume;
  pending.push(resume);
 }
 const reading=p.literature?.trial;
 if(reading?.done&&!reading.reported&&!MEvents.readingOnSlides(p)&&(can('sci:updateSlides')||can('sci:slides'))){
   const show=['analysis','発表資料に反映する','文献の問いを図'+(reading.figure+1)+'で確かめた。1週で資料に入れて、学会で相談しよう。'];
   if(reading.done===m.w-1)return show;
   pending.push(show);
 }
 if(m.doc&&can('event:exchange')&&[1,2,3,4].every(n=>['sci:read','event:practice'].includes(m.timeline.at(-n)?.id)&&m.timeline.at(-n).w===m.w-n)){
   const exchange=['conference','後輩と図を交換して練習','自分の図は初めて見る人にも伝わるかな。後輩の図と交換してみよう。'];
   const last=m.timeline.findLast(row=>!['sci:read','event:practice'].includes(row.id));
   if((m.w-(last?.w||0)-1)%4===0)return exchange;
   pending.push(exchange);
 }
 if(reading&&!reading.done&&m.w-reading.week<6&&!p.pending){
   if(!reading.target&&can('sci:improve'))pending.push(['analysis','文献の問いを確かめる',reading.plan]);
   else if(reading.target&&p.data.slice(reading.from).some(d=>MScience.trialMatch(reading,d))&&can('sci:analyze'))
     pending.push(['analysis','文献と比べる図を作る',reading.plan]);
   else if(reading.target&&can('sci:measure'))pending.push(['research','文献で考えた条件を試す',reading.plan]);
 }
 if(m.doc&&m.social.mentorNudge&&!m.social.passedAdvice&&m.w===m.social.mentorNudge+1&&can('social:mentor'))
   pending.push(['social','後輩の相談に乗る','先生に頼まれた仕事がひと段落した。今度は後輩のノートを見に行こう。']);
 const lab=find(/^doc:lab:/)&&Doctor.labHint?.(s);
 if(lab&&(Object.values(m.doc.labRequests||{}).some(r=>r.stage==='open'&&r.asked===m.w)||m.w%5===0))return lab;
 const q=m.doc?.question;
 const jointPlot=q?.stage==='started'&&q.project===m.active&&m.y<=5&&can('sci:analyze')&&!can('doc:compare')&&
  p.data.some((d,i)=>i>=q.firstNew&&!d.analyzed&&!d.outside&&d.mode===p.data[q.base]?.mode);
 const mentor=mentorGuide(s,can,jointPlot);
 if(mentor){
  if(q?.start===m.w&&q.stage==='started')return mentor;
  (jointPlot||can('doc:compare')||can('doc:paper:review')?pending:ideas).push(mentor);
 }
 if(m.y===2&&!reschedule&&!t.failed&&!t.presented){
  if(t.submitted||t.progress>=4){
   const ready=t.submitted?'提出できた！':'修論は書き上げた。';
   const prep=!t.rehearsed&&can('event:rehearse')?['thesis','修論発表の通し練習','一人で話すと時間ぴったりだけど、図の説明、聞いてる側にも伝わるかな。'+MEvents.rehearsalPartner(s)+'に頼んでみよう。']:
    ['thesis','修論発表の準備',t.slides?'あの図、初めて見る人にも伝わるかな。質問されそうなところをもう一度確認しよう。':ready+'次は発表だ。いちばん伝えたい結果を最初に見せようかな。'];
   if(MEvents.deadlines(s).defense-m.w<=2)return prep;
   pending.push(prep);
  }else if(m.w>=MX.at(2,10,1))pending.push(['thesis','修論の進み具合',MEvents.thesisHint(s)]);
 }
 const action=find(/^paper:(useData|measure|plot|reuse|compare|analyze|request|answer|quick|resubmit):/);
 if(action&&review){
  const step=action.id.split(':')[1],messages={
   useData:'査読者の求める条件で測ったデータがある。「論文」で確認しよう。',
   reuse:'原稿に入れなかった測定が、査読への返答に使えそうだ。',
   request:'卒研の追加測定か。条件をまとめて、前の研究室の先生に相談しよう。',
   measure:'査読者が気にしてるところ、どの条件をそろえて測れば確かめられるかな。',
   plot:'追加のデータがそろった。元の図と見比べられるように、軸をそろえてみよう。',
   analyze:'どこまでが誤差の範囲なんだろう。解析の条件を変えて確かめてみよう。',
   compare:'追加の結果を見ても、最初の主張はそのまま通るかな。',
   answer:'原稿のどこを直したか、査読の返事に一つずつ書いていこう。',
   resubmit:'原稿と返答書、両方そろった。そろそろ編集部に送り返そう。'
  };
  pending.push(['paper','査読に対応する',messages[step]||messages.answer]);
 }
 if(p.retry&&!p.pending&&can('sci:measure'))pending.push(['research','測定をやり直す',MScience.shortRetry(p)?'前の設定が残ってる。同じ条件なら1週で測り直せるぞ。':'失敗したときの記録がある。今度はどこを見直そう？']);
 if(m.lab==='theory')return pending.filter(Boolean)[0]||MTheory.hint(s,p);
 if(waiting&&can('sci:analyze')&&!jointPlot){
   const caption=MScience.machineBusy(s)?'今月の装置は予約でいっぱいだ。まだ図にしていないデータから見てみよう。':
     p.kind==='arpes'?'出張で取れた信号、角度を変えるとピークはどう動くかな。バンド分散を描いてみよう。':
     p.kind==='nmr'?'測定ノートと見比べながら、温度や磁場を変えたときの違いを図にしよう。':
     '測定ノートと見比べながら、まずは図を描いてみよう。';
   const plot=['analysis','未解析 '+waiting+'件',caption];
   if(!p.pending&&(newData||p.kind==='arpes'&&analyzed))return plot;
   pending.push(plot);
 }
 if(m.y===1&&m.w===1&&p.origin==='b4'&&can('sci:measure'))return ['research','卒研の続きを測る',p.kind==='nmr'?'卒研で見つけたピーク、磁場を変えるとどう動くだろう。':'卒研の続き、最初は何を変えて測ろう。前の図と比べられる条件は残したいな。'];
 if(p.nextExperiment&&!p.nextExperiment.done&&can('sci:measure')&&!p.pending&&m.w-p.nextExperiment.w<5)pending.push(['research','学会の質問を確かめる',p.nextExperiment.plan]);
 let nextRun;
 if(reschedule){
  if(beam)ideas.push(beam);
 }else if(m.lab==='beam'){
  const hint=MEvents.beamHint?.(s);
  if(hint){
   const index=m.beamRequest??m.beamProject;
   const back=m.active!==index&&can('sci:open:'+index);
   const prep=back||can('sci:prep');
   const trip=[prep?'research':'analysis',back?'出張するテーマに戻る':prep?'施設実験の準備':'出張前に文献を読む',hint];
   const soon=prep&&MEvents.beamStart(s,MX.at(m.y,m.month,3));
   if(firstRun||soon&&m.week===2)return trip;
   if(m.active===index||soon)ideas.push(trip);
  }else if(!MEvents.beamAhead(s))ideas.push(['notes','研究ノートを見直す','今年度の施設実験は終わった。次に測る人が迷わないよう、条件と気づいたことを整理しよう。']);
 }else if(can('sci:prep')){
  nextRun=p.prepMiss?retryPrep:['research','実験の準備へ','最初の測定、どこから始めよう。試料の取り付け方を確認しておこう。'];
 }else if(can('sci:xrd')){
  nextRun=['research','X線回折で確認する','光ってるところ、狙った結晶かな。回折のピークで確かめよう。'];
 }else if(can('sci:synth')){
  nextRun=['research','結晶を合成する',p.impurity?'前の回折図では別の相も混じっていた。仕込みや温度を見直して、もう一度試そう。':'まずは結晶を育てよう。先輩の実験ノートも見せてもらえるかな。'];
 }else if(can('sci:develop')){
  const action=find(/^sci:develop$/);
  nextRun=['research',action.label,action.thought];
 }else if(can('sci:measure')&&!p.pending&&!p.retry&&!waiting){
  const tip=measurementTip(s);
  if(tip?.config)nextRun=['research',p.data.some(d=>d.analyzed&&d.mode!=='xrd')?'次の測定へ':'実験へ',tip.text];
  else if(!m.doc&&figures<2&&!t.failed&&!t.submitted&&t.progress<4)
   nextRun=['research','修士の測定を進める','修論に使えるのは、修士に入ってから測った図だ。比較できる二つの条件をそろえよう。'];
 }
 if(nextRun){
  if(firstRun||recent==='sci:synth'||analyzed&&!can('paper:write:'+m.active)&&p.data.length<4)return nextRun;
  pending.push(nextRun);
 }

 const archives=m.projects.filter((q,i)=>i!==m.active&&can('sci:open:'+i)&&q.data.some(d=>!d.analyzed));
 const archive=m.projects.indexOf(archives.find(q=>q.data.some(d=>!d.analyzed&&d.w===m.w-1))||archives[0]);
 if(archive>=0){
   const resume=['analysis','別のテーマのデータを解析','「'+m.projects[archive].title+'」に未解析のデータがある。「研究テーマを選ぶ」から切り替えて見てみよう。'];
   if(recent==='event:beam2'&&m.projects[archive].data.some(d=>d.w===m.w-1&&!d.analyzed))return resume;
   ideas.push(resume);
 }
 const published=!reschedule&&can('sci:new')&&m.papers.find(x=>x.first&&x.project===m.active&&x.status==='published');
 if(published){
  const next=['research','次のテーマを相談する',({home:'あの結果、測り方を変えても見えるかな。装置を自分で作る手もある。',macro:'次は試料に歪みをかけてみたい。新しい測り方、先生に相談してみようかな。',beam:'次のビームタイム、別の物質も持っていくなら今のうちに相談しよう。'})[m.lab]];
  if(published.published===m.w)return next;
  ideas.unshift(next);
 }
 const submission=find(/^paper:submit:/),write=find(/^paper:write:/),polish=find(/^paper:polish:/);
 const work=submission||write||polish,index=Number(work?.id.split(':')[2]),topic=m.projects[index];
 const draft=work&&submissionDraft(m,work);
 const second=work&&MPaper.secondManuscript(m,index,draft);
 const old=!second&&topic?.origin==='b4'&&!topic.doctoralContinuation&&m.active!==index;
 const caption=old?'卒研の':!second&&topic?.origin==='master'&&!topic.doctoralContinuation&&m.doc?'修士の':'';
 const subject=topic&&'「'+topic.title+'」'+(second?'の第2報':'');
 const submitTip=submission&&['paper',second?'第2報の投稿先を考える':'投稿先を考える',caption+subject+'は'+(draft?.status==='rejected'?'次はどの雑誌に出そう。編集部の返事を読み返そう。':'どんな人に読んでもらいたいかな。投稿先を先生に相談しよう。')];
 const pair=find(/^paper:prepare:/);
 if(pair&&!p.pending)pending.push(['paper','比較できる測定を確認',pair.desc.split('　')[0]]);
 // An archived manuscript is always available in the paper menu. Keep the
 // weekly prompt focused on ongoing doctoral work, not a dormant B4 draft.
 const justWrote=recent==='paper:write:'+index||recent==='paper:polish:'+index;
 if(polish&&draft?.revising&&recent===polish.id)
   return ['paper','推敲を仕上げる','図と本文は見比べた。あとは結論が要旨にも伝わるように書き直そう。'];
 if(submitTip){
   if(justWrote)return submitTip;
   ideas.push(submitTip);
 }
 else if(write&&(!old||!m.doc||draft?.progress||m.paperFocus===index)){
   const cost=draft?.progress?1:2;
   const left=MX.limit(m)-m.w+1;
   const time=left<=5?'今週を含めてあと'+left+'週。投稿は初稿完成の翌週から。':'';
   if(cost<left){
     const label=second?(cost===1?'第2報を仕上げる':'第2報を書く'):caption+'原稿'+(cost===1?'を仕上げる':'を開く');
     const invite=['paper',label+'（'+cost+'週）',subject+(cost===1?'の原稿はあと1週。結果と考察を書き切ろう。':second?'を書き始めようか。':'を論文にまとめようか。')+time];
     if((index===m.active&&analyzed&&!waiting)||(recent===write.id&&cost===1))return invite;
     ideas.push(invite);
   }
 }
 if(!submission&&polish&&draft){
   // Use actual submission restrictions. A finished draft can still need a
   // stronger argument or more reading before any journal will accept it.
   const journals=all.filter(a=>a.id.startsWith('paper:submit:'+index+':'));
   const reading=can('sci:read')&&journals.some(a=>/^文献読解力/.test(a.disabled));
   const revise=MX.limit(m)-m.w>=2&&(draft.edits||0)<2&&journals.some(a=>/^論文Lv|^同じ条件/.test(a.disabled));
   const advice=reading?['analysis','投稿に向けて文献を読む',subject+'の原稿はできた。投稿先の雑誌で、近いテーマの論文を読んでみよう。']:
     revise?['paper',second?'第2報を推敲する':'原稿を推敲する',subject+'の投稿には、もう一工夫必要だ。図を見ながら結論までの流れを確かめよう。']:null;
   if(advice&&(justWrote||index===m.active||m.paperFocus===index)){
     if(justWrote)return advice;
     ideas.push(advice);
   }
 }
 const focus=available.filter(a=>a.id.startsWith('paper:focus:')).map(a=>Number(a.id.split(':')[2]))
   .find(i=>(i===m.active||m.projects[i].origin!=='b4')&&MPaper.ready(m.projects[i],MPaper.recommended(m.projects[i],s)));
 if(focus!=null){
   const change=['paper','執筆対象を変更する','「'+m.projects[focus].title+'」の図もそろった。今の研究テーマはそのままで、論文の執筆対象を切り替えようかな。'];
   if(focus===m.active&&analyzed&&!waiting)return change;
   ideas.push(change);
 }
 if(can('overlay:open')&&!p.overlays?.length)
   ideas.push(['analysis','比較図を作る','同じ量を測った図を重ねてみよう。条件を変えても残る特徴はどれだろう。']);
 if(find(/^sci:revisit:/))ideas.push(['analysis','ひらめきを試す','前に測ったデータも、今の見方でもう一度図にしてみよう。']);
 if(can('sci:phase')||can('sci:derive:phase')||can('sci:strainPhase')||can('sci:derive:currentPhase'))ideas.push(['analysis','相図を作る','一枚ずつ見ていた変化、転移温度を並べてみたら何か分かるかも。']);
 if(can('sci:improve')&&!m.timeline?.slice(-4).some(x=>x.id==='sci:improve')&&
    (m.doc||figures>=2||!can('sci:measure')))ideas.push(['analysis','図を再解析する','あの図、誤差の見積もりはこれでいいかな。元のデータに戻ってみよう。']);
 if(available.some(a=>a.group==='shop'&&/フリマ/.test(a.label)))ideas.push(['shop','フリマへ','今日はフリマの日だ。実験で使えそうなもの、出てないかな。']);

 // The calendar alone advances both lists. Reopening the dashboard or
 // loading an older save needs no stored cursor and draws no random numbers.
 // Count out the lab slot so a five-item list cannot lose one item forever.
 const week=lab?m.w-Math.floor(m.w/5):m.w;
 if(pending.length&&week%2)return pending[Math.floor(week/2)%pending.length];
 const turn=Math.floor(week/(pending.length?2:1));
 const reviewing=MEvents.reviewingTalk(s);
 const lines=[
  ['social','誰かと話す','自分では気づかないところ、研究室のみんなならどう見るかな。ちょっと聞いてみよう。'],
  ['analysis','文献を調べる',MScience.machineBusy(s)?'今月は装置が空かないし、次に試したい条件を論文で調べておこうかな。':'先行研究の図、よく見ると測定条件が少し違う。もう一度読んでみよう。'],
  ['notes','研究ノートを開く',reviewing?'研究を始めた頃のノート、久しぶりに読み返してみようかな。':'次のゼミで何を話そう。今のうちに要点をまとめておきたいな。'],
  reviewing?['conference','発表を振り返る','あの質問、今ならどう答えるかな。もう一度、図を見ながら考えよう。']:
    ['calendar','年間予定を開く','次の発表までに何ができるかな。ノートの端に予定を書いておこう。']
 ];
 // With both lab requests and unfinished work, a deadline can repeatedly
 // displace the same draft. Use the generic slot to surface it as well.
 return ideas[turn%(ideas.length+1)]||(lab&&pending.length&&submitTip)||
   lines[Math.floor(turn/(ideas.length+1))%lines.length];
}
function paperQueue(m){
 const leads=m.papers.filter(p=>p.first);
 const ready=leads.filter(p=>p.status==='draft'&&p.progress===4&&!p.revising);
 const revise=leads.filter(p=>['minor','major'].includes(p.status));
 const review=leads.filter(p=>p.status==='review');
 const counts=[[ready,'未投稿'],[revise,'査読対応中'],[review,'査読中']].filter(([a])=>a.length)
   .map(([a,label])=>label+' '+a.length+'本').join('　');
 const tasks=[...revise.map(p=>'査読対応中　'+p.title),...ready.map(p=>'原稿完成　'+p.title)];
 return {ready,counts,detail:tasks.length?[counts,...tasks].join('\n'):counts};
}
function paperHint(m,all,review){
 const waiting=paperQueue(m).ready.length;
 if(!review&&waiting>1)return '未投稿 '+waiting+'本';
 if(review)return '要対応 '+review+'件';
 // The writing target can differ from the current experiment. A coauthor
 // may also submit a separate paper in the week this draft is completed.
 const work=all.find(a=>/^paper:(write|polish):/.test(a.id));
 const draft=work&&submissionDraft(m,work);
 if(draft?.status==='draft')return MPaper.stageLabel(draft);
 if(waiting)return '未投稿 '+waiting+'本';
 if(m.papers.some(p=>p.first&&p.status==='review'))return '筆頭・査読中';
 if(m.papers.some(p=>p.status==='review'))return '共著・査読中';
 return m.papers.length&&m.papers.every(p=>p.status==='published')?'掲載 '+m.papers.length+'本':'執筆・投稿';
}
const awaitingExperiment=p=>p.first&&p.experiment&&['major','minor'].includes(p.status);
function weekly(s,ui,page=''){
 const lab=page==='lab',shopping=s.m.life.shopping;
 const m=s.m,p=m.projects[m.active],t=m.thesis,all=MX.actions(s);
 const waiting=p.data.filter(d=>!d.analyzed).length,figures=m.doc?p.figs.length:MScience.thesisFigures(s).length;
 const review=m.papers.filter(a=>a.first&&['major','minor','rejected'].includes(a.status)).length;
 const [target,label,thought]=shopping?[]:guide(s,p,all,waiting,review,figures);
 const requests=all.filter(a=>a.id.startsWith('doc:lab:')).length;
 const d=m.doc?.degree;
 const done=d?DDegree.menuStatus(s):m.career.noDegreeJob?'就職決定':m.career.deferred?'来年度に向けて':t.presented?'発表済み':t.failed?'今年度は見送り':
  t.submitted?(t.rehearsed?'通し練習済み':'提出済み'):t.progress>=4?'原稿完成・提出待ち':
  t.draft?'スライド構成案':figures<2?'修士の図 あと'+(2-figures)+'枚':m.y===1?'修士の図 '+figures+'枚':'執筆 '+t.progress+' / 4';
 const repeats=m.papers.filter(a=>awaitingExperiment(a)&&!a.arrives).length;
 const hints={
  research:m.lab==='theory'?'手法・精度・範囲':repeats?'査読の追加実験 '+repeats+'件':MScience.machineBusy(s)?'今月は予約満杯':p.pending?'積算の後半':p.kind==='arpes'?'試料準備 Lv.'+p.prep:p.prepMiss?'準備を再確認':p.key==='synth'&&!p.crystal?'合成・回折':'準備・測定',
  analysis:requests?'引き受けた相談 '+requests+'件':waiting?'未解析 '+waiting+'件':'作図済み '+p.figs.length+'枚',
  paper:paperHint(m,all,review),
  conference:all.some(a=>a.id==='campusLife:lecture')?'集中講義あり':slideLabel(m),thesis:done
 };
 const info={lab:m.lab==='theory'?'計算・解析・発表':'実験・解析・発表',instruments:!!m.doc,career:m.doc?DCareer.label(s):MLife.careerLabel(m),
   sale:Campus.currentSale(s),flea:!!m.life.flea};
 const rows=lab?labPages.map(k=>[k,k==='research'&&m.lab==='theory'?'計算':k==='thesis'&&m.doc?'博士論文':groupNames[k][0],groupNames[k][1],hints[k]]):page?Hub.branchRows(page,info):Hub.mainRows(s,info);
 const heading=lab?'研究室':page?groupNames[page][0]:'今週の行動';
 const shortcut=shopping?button('mx-use','買い物を終える','hub-notice-button','life:checkout'):page?jump('','今週の行動に戻る','hub-notice-button'):Hub.calendarCard(s,ui);
 const suggestion=!page&&!shopping&&target?jump(target,'<span>'+e(label)+'</span>','hub-suggestion'):'';
 const line=page==='shop'&&info.flea?'フリマもやってる。どこから見ていこうかな。':Hub.branchThought(page)||thought;
 return '<div class="hub-home">'+Hub.stage(s,ui,{overview:true,recordThought:!page,branch:page,
   goals:shopping?[]:deadlines(s),thought:line,suggestion})+
  '<div class="hub-lab-info">'+(!page||lab?Hub.crowd(s,ui)+'<p class="hub-theme"><span>研究テーマ</span> '+e(p.title)+'</p>':
  '<p class="hub-theme"><span>所持金</span> '+yen(s.money)+'</p>')+'</div>'+
  (m.lab==='theory'&&!shopping?MTheory.status(s):'')+Hub.commands(ui,heading,rows,shortcut,feedback(s,ui),'mx-go')+
  (shopping?'':Hub.nav(ui,true))+'</div>';
}
function feedback(s,ui){
 const changes=MX.feedback?.(s)||[];
 return changes.length?'<div class="grad-feedback">'+Turns.changeTiles(ui,changes,'me',s)+'</div>':'';
}
function theoryThumbnail(rows){
 return '<span class="th-thumb" aria-hidden="true">'+TheoryData.chart(rows,true)+'</span>';
}
// The picker keeps the graduate queue in charge of eligibility and the
// selection. Use the notebook's actual traces, including B4 fits and overlays.
function thumbnail(s,p,f){
 if(p.kind==='theory'){
   const overlay=p.overlays?.[f.overlay];
   const rows=overlay?MTheory.overlayRows(p,overlay):[f];
   return theoryThumbnail(rows);
 }
 if(globalThis.MArpes?.isMap(f))return MArpes.chart(f,true);
 let graph;
 if(Number.isInteger(f.overlay))graph=MOverlay.chart(p,{ids:f.sourceFigures,temp:f.temp,tcCriterion:f.tcCriterion,derivative:p.overlays?.[f.overlay]?.derivative},s);
 else if(f.beam44&&f.derived==='edc')graph=MBandView.edc(f);
 else if(f.mode==='xrd'){
   const scan=p.xrdRuns?.find(d=>d.run===p.data[f.data]?.run);
   if(scan)return xrdChart(p,scan,true);
 }
 graph??=MSweeps.chart(p,f,s)||MThermal.chart(p,f,s)||resistanceChart(s,p,f);
 graph??=globalThis.MSpectra?.chart(s,f);
 if(!graph&&p.origin==='b4'&&f.key&&!f.phase&&!p.data[f.data]?.w)
   graph=s.research?.graphs?.find(g=>g.key===f.key);
 graph??={series:f.originalSeries?.length?f.originalSeries:[{points:f.points||[],label:f.title}],
   xLabel:f.xlabel,yLabel:f.ylabel,kind:f.phase?'phase':undefined};
 return Views.chart({...graph,name:Number.isInteger(f.overlay)?MOverlay.displayTitle(p,f,s):f.title},true)||'';
}
const replyButton=(c,cl='btn back')=>c?button('mx-reply',e(c.label),cl,c.id,!!c.disabled):'';
// Read only the data behind this candidate. A booked talk may belong to
// an older project and the same figure number can exist in both notebooks.
function leadCaption(p,f){
 const title=f.title||'';
 const heading='<strong>'+e(title)+'</strong>';
 // The plotted abscissae include B4 points and detection limits. Looking
 // only in the current notebook would drop the archived fields. Leave the
 // source lists used for degree and publication credit untouched.
 if(f.phase&&f.thermal43&&f.xlabel==='磁場 (T)'){
   const points=[...(f.points||[]),...(f.limits||[])];
   const fields=[...new Set(points.map(pt=>pt[0]).filter(Number.isFinite))].sort((a,b)=>a-b);
   if(fields.length)return heading+'<small>'+e(fields.map(MScience.fieldLabel).join('・'))+'</small>';
 }
 const rows=MPaper.sources(p,f);
 const extra=new Set();
 const add=value=>{if(value&&!title.includes(value))extra.add(value);};
 if(p.kind==='theory'){
   const lines=Number.isInteger(f.overlay)?MTheory.overlayRows(p,p.overlays[f.overlay]):[f];
   for(const d of lines){
     add(d?.label);
     add(d?.conditions?.split(' / ')[1]);
   }
 }else{
   // Prefer the saved caption. Do not infer a field for an uncalibrated
   // run or use the zero placeholders in a diffraction or ARPES record.
   add(f.condition);
   // A phase diagram can include B4 measurements absent from this project.
   const sources=f.phaseSources?.length?f.phaseSources:rows;
   for(const d of sources){
     if(d.mode==='xrd')continue;
     if(d.mode==='arpes'||d.beam44||d.sweep43){
       add(d.direction);
       if(Number.isFinite(d.temperature))add(d.temperature+' K');
       continue;
     }
     if(d.sample&&!title.includes('試料'))add('試料'+d.sample);
     const field=d.field??d.fieldT;
     if(!d.unknownField&&Number.isFinite(field)&&!(field===0&&title.includes('ゼロ磁場')))add(MScience.fieldLabel(field));
     if(Number.isFinite(d.pressure))add(d.pressure+' GPa');
     if(Number.isFinite(d.strain))add(d.strain+'%');
     if(Number.isFinite(d.currentMA))add(d.currentMA+' mA');
   }
 }
 // Long sweeps use a condition count instead of listing every set point.
 const detail=extra.size>5?(f.phaseSources?.length||rows.length||extra.size)+(p.kind==='theory'?'件の計算条件':'件の測定'):[...extra].join('・');
 return heading+(detail?'<small>'+e(detail)+'</small>':'');
}
function leadCard(s,p,f){
 if(p.kind!=='theory'&&Number.isInteger(f.overlay)){
   const preview=MOverlay.leadPreview(p,f,s);
   if(preview){
     const {name,graph,legendLabels}=preview;
     const {plot,legend}=Views.chart(graph,{legendLabels});
     if(plot&&legend){
       const polarity=graph.currentGroups?'<small>上段 ＋5 mA　下段 −5 mA</small>':'';
       // Let the button name include each condition for screen reader users.
       const caption='<strong>'+e(name)+'</strong>'+polarity+
         '<small class="mx-lead-series">'+legend+'</small>';
       return {plot,caption};
     }
   }
   return {plot:thumbnail(s,p,f),caption:'<strong>'+e(f.title)+'</strong>'};
 }
 return {plot:thumbnail(s,p,f),caption:leadCaption(p,f)};
}
function figureTypeName(f){
 return f.phase?(f.sweep43?'まとめ図':'相図'):'図';
}
const leadId=/^sci:(lead|overlayLead):(\d+)$/;
function leadChoices(s,q){
 const cards=[],nav=[],overlays=new Map();
 const reminder=q.actor==='prof';
 for(const c of q.choices){
   const match=leadId.exec(c.id);
   const p=s.m.projects[c.config?.deckFor??s.m.active];
   const plain=()=>button('mx-reply','<span>'+e(c.label)+(c.desc?'<small>'+nl(c.desc)+'</small>':'')+'</span>',
     'ts-choice',c.id,!!c.disabled,c.checked);
   if(!match){nav.push(plain());continue;}
   if(!p){cards.push(plain());continue;}
   const comparison=match[1]==='overlayLead',i=Number(match[2]);
   if(comparison&&!overlays.has(p))overlays.set(p,MOverlay.paperFigures(p,s));
   const f=comparison?overlays.get(p).find(row=>row.overlay===i):p.figs[i];
   if(!f){cards.push(plain());continue;}
   const current=comparison?p.nextOverlay===i:p.nextOverlay==null&&p.nextLead===i;
   const label=(comparison?'比較図':figureTypeName(f))+(i+1);
   const advice=(c.desc||'').replace(/^図Lv\.\d+　?/,'').replace(/^保存した比較図$/,'');
   const {plot,caption}=leadCard(s,p,f);
   const top='<span class="mx-lead-top"><span>'+label+(current?'　選択中':'')+'</span>'+Views.levelBadge(f.lv)+'</span>';
   const info='<span class="mx-lead-info">'+caption+(advice?'<small class="mx-lead-tip">'+nl(advice)+'</small>':'')+
     (reminder?'<b class="mx-lead-action">'+e(c.label)+'</b>':'')+
     (c.disabled?'<small class="availability">'+nl(c.disabled)+'</small>':'')+'</span>';
   cards.push(button('mx-reply',top+'<span class="mx-lead-plot">'+(plot||'図の表示データなし')+'</span>'+info,
     'ts-figure-option mx-lead-card'+(current?' ts-figure-focus':''),c.id,!!c.disabled,c.checked));
 }
 return '<div class="mx-lead-picker"><div class="ts-figure-options mx-lead-grid" role="group" aria-label="発表の主図">'+cards.join('')+
   '</div><div class="mx-lead-nav">'+nav.join('')+'</div></div>';
}
function newResult(s,p,f){
 if(!s.m.doc||!f)return '';
 const project=s.m.projects.indexOf(p);
 const draft=MPaper.manuscript(s.m,project);
 const probe={project,first:true,figures:[f]};
 if(draft?.status==='rejected')Object.assign(probe,{status:draft.status,followupPaper:draft.followupPaper});
 return MPaper.doctoralEvidence(s.m,probe)?'<span class="mx-eligible">博士の新規成果</span>':'';
}
function paperPicker(s,q){
 const i=q.project,p=s.m.projects[i],pool=MPaper.poolFor(p,s),ids=s.m.selection[i]||[];
 const find=id=>q.choices.find(c=>c.id==='paper:'+id+':'+i);
 const figure=k=>k<0?pool.find(f=>f.overlay===-1-k):p.figs[k];
 const draft=MPaper.manuscript(s.m,i);
 const second=MPaper.secondManuscript(s.m,i,draft);
 const label=k=>{
   const name=k<0?'比較図'+(-k):'ノート図'+(k+1);
   if(!s.m.doc||p.origin==='doctor')return name;
   const times=MPaper.sourceWeeks(p,figure(k));
   const stages=['卒研','修士','博士'].filter((_,n)=>times.some(w=>Number.isFinite(w)&&(w>104?2:w>0?1:0)===n));
   return stages.length?name+' · '+stages.join('・'):name;
 };
 const back=replyButton(find('cancel')),done=find('done'),count=ids.length;
 const cards=q.choices.filter(c=>c.id.startsWith('paper:toggle:')).map(c=>{
   const k=Number(c.id.split(':')[3]),f=figure(k),pos=ids.indexOf(k);
   if(!f)return '';
   const caption=f.resistanceDerivative?e(f.title).replace(/^電気抵抗と温度微分・/,'<span class="paper-probe">電気抵抗と温度微分</span>'):e(Number.isInteger(f.overlay)?MOverlay.displayTitle(p,f,s):f.title);
   return '<button type="button" class="paper-figure" data-do="mx-reply" data-id="'+e(c.id)+'" aria-pressed="'+(pos>=0)+'"'+
     (c.disabled?' disabled':'')+'><span class="paper-figure-top"><span>'+label(k)+'</span>'+Views.levelBadge(f.lv)+'</span>'+
     thumbnail(s,p,f)+newResult(s,p,f)+'<strong>'+caption+'</strong>'+figureSources(p,f,true)+'<span class="paper-figure-action">'+
     (c.disabled?e(c.disabled):pos<0?'＋ 選ぶ':'✓ 原稿の図'+(pos+1))+'</span></button>';
 }).join('');
 const ordered=ids.map((k,pos)=>{
   const f=figure(k);
   if(!f)return '';
   const move=(step,caption)=>'<button type="button" class="paper-move" data-do="mx-reply" data-id="paper:move:'+i+':'+pos+':'+step+
     '" aria-label="原稿の図'+(pos+1)+'を'+caption+'"'+(pos+step<0||pos+step>=count?' disabled':'')+'>'+caption+'</button>';
   return '<li><span class="paper-position">図'+(pos+1)+'</span><span class="paper-name">'+e(Number.isInteger(f.overlay)?MOverlay.displayTitle(p,f,s):f.title)+
     '<small>'+label(k)+' · Lv.'+e(f.lv)+'</small>'+figureSources(p,f,true)+'</span><span class="paper-moves">'+
     move(-1,'前へ')+move(1,'後へ')+'</span></li>';
 }).join('');
 const pages=q.choices.filter(c=>c.id.startsWith('paper:page:')).map(c=>replyButton(c)).join('');
 const [preview,...tips]=q.text.split('\n');
 return '<section class="panel paper-picker" data-figure-picker><header class="notebook-heading">'+
   heading(Hub.yearBadge(s.m.w-1,MX.grade(s.m.y))+dateLabel(s.m.w)+'　'+(q.paperEditing?'推敲':'執筆')+' · '+q.paperWeeks+'週間','論文に載せる図を選ぶ')+back+'</header>'+
   (q.paperEditing?'<p class="note">推敲には最新の図を使います。今の原稿は、書き直しが終わるまでそのままです。</p>':'')+
   (draft?.preDoctoralDraft&&MPaper.hasPriorPaper(s.m,i)?'<p>進学前からの原稿です。前報にない結果を含めば、修士までの図だけでも投稿できます。博士の新規成果は別に判定します。</p>':
    p.doctoralContinuation||second?'<p><strong>'+e(p.title)+(second?'　〈第2報〉':'')+'</strong><br>修士と博士の図を合わせて3〜6枚選べます。'+
     (second?'博士課程で新たに得た結果を含む図が1枚以上必要です。'+
       (p.kind==='theory'?'':'新しい条件の測定、標準から高精度に変えた測定、または別々の測定を重ねた再現性の比較図を選びましょう。'):'')+'</p>':
     '<p>研究ノートから図を3〜6枚選んでください。並び順はあとで変えられます。</p>')+
   '<div class="paper-columns"><section class="paper-source"><h3>研究ノートの図</h3>'+
   '<button type="button" data-do="paper-review" class="paper-mobile-status">選択 '+count+'枚 · '+
     (count<3?'あと'+(3-count)+'枚':done.disabled?'組み合わせを確認':'論文 Lv.'+q.paperLevel)+'<span>原稿順を確認</span></button>'+
   '<div class="paper-grid">'+cards+'</div><div class="actions">'+pages+'</div>'+
   '</section>'+
   '<section class="paper-draft" id="paper-order"><h3 tabindex="-1">原稿の図 <small>'+count+' / 6枚</small></h3>'+
   (ordered?'<ol class="paper-order">'+ordered+'</ol>':'<p class="paper-empty">選んだ図がここに並びます。</p>')+
   '<div class="paper-level-preview" aria-live="polite"><strong>'+e(q.paperHeadline||preview)+'</strong>'+Views.levelReason(q.paperLevelReason)+'<p>'+nl(tips.join('\n'))+'</p></div>'+
   (done?.disabled&&!tips.includes(done.disabled)?'<p class="availability">'+e(done.disabled)+'</p>':'')+
   '<div class="actions">'+replyButton(done,'btn primary')+back+'</div></section></div></section>';
}
function comparisonPicker(s,q){
 const p=s.m.projects[s.m.active],ids=q.comparison?.ids||[],saved=q.choices.some(c=>c.id.startsWith('overlay:edit:'));
 const cancel=replyButton(q.choices.find(c=>c.id==='overlay:cancel'));
 const rows=q.choices.filter(c=>c.source||/^overlay:(pick|edit):/.test(c.id));
 const overlayFigures=saved?MOverlay.paperFigures(p,s):[];
 const cards=rows.map(c=>{
   const experiment=c.source?.experiment!=null;
   const k=c.source?.figure??c.source?.experiment??Number(c.id.split(':')[2]);
   const f=saved?overlayFigures.find(v=>v.overlay===k):experiment?p.experiments[k]:p.figs[k];
   const selected=!saved&&(experiment?q.comparison?.expId===k:ids.includes(k));
   if(!f)return '';
   const label=c.source?c.label:(saved?'比較図':'図')+(k+1);
   return '<button type="button" class="comparison-source" data-do="mx-reply" data-id="'+e(c.id)+'" aria-pressed="'+selected+'">'+
     '<span class="comparison-check" aria-hidden="true">'+(selected?'✓':'')+'</span><span class="comparison-source-copy">'+
     '<span class="comparison-source-title"><strong>'+e(label)+'</strong><span>'+Views.levelBadge(experiment?MTheory.experimentLevel:f.lv)+'</span></span>'+
     '<small>'+e(c.source?c.desc:saved?MOverlay.displayTitle(p,f,s):f.title)+'</small></span><span class="research-preview research-preview-plot">'+thumbnail(s,p,f)+'</span></button>';
 }).join('');
 const save=q.choices.find(c=>c.id==='overlay:save'||c.id.startsWith('theory:save:'));
 const actions=q.choices.filter(c=>!rows.includes(c)&&c!==save&&c.id!=='overlay:cancel').map(c=>replyButton(c)).join('');
 // Saves from the previous version still contain the old, unpriced label.
 const commit=replyButton(save&&save.label==='この比較図を保存する'?{...save,label:save.label+'（1週）'}:save,'btn primary');
 const graph=q.comparison?compareChart(p,q.comparison,s):'';
 const limit=MOverlay.limit,score=MOverlay.grade(p,ids,q.comparison?.expId);
 return '<section class="panel comparison-picker" data-figure-picker><header class="notebook-heading">'+
   heading(Hub.yearBadge(s.m.w-1,MX.grade(s.m.y))+dateLabel(s.m.w),'比較図を作る')+cancel+'</header>'+
   '<fieldset><legend>'+(saved?'保存済みの比較図をもとに選び直す':'同じ軸で比べられる図を2〜'+limit+'枚選ぶ')+'</legend>'+
   '<div class="comparison-sources">'+cards+'</div></fieldset><div class="actions">'+actions+'</div>'+
   '<div class="comparison-review"><div role="status" aria-atomic="true"><p>'+nl(q.selectionText||q.text)+'</p>'+
   (score?Views.levelBadge(score.lv)+Views.levelReason(score.levelReason):'')+'</div>'+
   (graph?'<div class="grad-comparison">'+graph+'</div>':'')+'<div class="actions">'+cancel+commit+'</div></div></section>';
}
// Keep raw data separate from completed figures. Neither the thumbnail nor
// its expanded view awards a level or consumes an analysis action.
function rawPlot(s,p,i){
 const d=p?.data[i];
 if(!d)return;
 const source=d.w===0&&p.origin==='b4'?s.research?.raw?.[i]:null;
 if(source&&(d.rawId==null||source.id===d.rawId))return Views.rawFigure(source);
 if(d.theory)return {thRows:[d]};
 if(d.sweep43)return MSweeps.raw(d);
 if(d.beam44)return MBandView.raw(d);
 const map=globalThis.MArpes?.measuredMap?.(d);
 if(map)return map;
 const graph=Views.rawFigure({label:d.title,xLabel:d.xlabel,yLabel:d.ylabel,points:d.points,
   nmrMode:d.mode,noTransition:d.noTransition,temperatureScans:d.recoveryScans||d.temperatureScans});
 if(d.originalSeries?.length)graph.series=d.originalSeries;
 return graph;
}
function rawChart(graph,thumb=false){
 if(graph.thRows)return TheoryData.chart(graph.thRows);
 return graph.heatmap?MArpes.chart(graph,thumb):Views.chart(graph,thumb);
}
function measurementCards(s,q,api){
 const m=s.m;
 let ref=q.measurements;
 // A Ver.37 save may resume on the result itself. Only recover identifiable
 // runs from that week. Never substitute the most recent successful run.
 if(!ref&&['測定成功','NMR測定　2／2','大型施設での共同測定','海外実験の成果','追加実験','卒研の研究室からメール'].includes(q.title)){
   const matches=[];
   m.projects.forEach((p,project)=>{
     const indices=p.data.flatMap((d,i)=>d.w===m.w&&(
       q.title==='海外実験の成果'?d.overseas:
       q.title==='大型施設での共同測定'?d.mode==='arpes'&&q.text.includes(d.direction+'・'+d.temperature+' K'):
       q.title==='追加実験'||q.title==='卒研の研究室からメール'?m.papers.some(a=>a.project===project&&
          a.revisionData?.some(r=>r.data===i)&&(q.title==='追加実験'||q.text.includes(a.title))):
       q.text.includes('「'+d.title+'」'))?[i]:[]);
     if(indices.length)matches.push({project,indices});
   });
   if(matches.length===1)ref=matches[0];
 }
 if(!ref)return '';
 const p=m.projects[ref.project];
 // Show a single energy distribution curve at the beamline, even when
 // there was time for two directions. Both are stored in the notebook.
 const representative=ref.indices.every(i=>p?.data[i]?.beam44)&&!['精査の結果','検証結果'].includes(q.title);
 const indices=representative?ref.indices.slice(0,1):ref.indices;
 const label=representative?'代表角度での信号強度':q.title==='ARPES解析　1／2'?'波数に換算した強度マップ':
   ['精査の結果','検証結果'].includes(q.title)?'精査に使った測定データ':
   ['解析を保留','作図を見送り'].includes(q.title)?'解析に使った測定データ':'取得した測定データ';
 return indices.map(i=>{
   const graph=rawPlot(s,p,i);
   if(!graph)return '';
   const name=graph.heatmap?p.data[i].title.replace('ARPESのバンド分散','ARPES強度マップ'):p.data[i].title;
   return Turns.resultPlot(api,label,name,rawChart(graph,true),'<div class="mx-chart">'+rawChart(graph)+'</div>',null,indices.length===1);
 }).join('');
}
function nameCards(s,ids){
 if(!ids?.length)return '';
 return '<div class="mx-namecards">'+ids.map(id=>{
   const member=MSocial.person(s,id);
   if(!member)return '';
   return '<div><canvas width="96" height="96" aria-hidden="true" data-mface="'+e(id)+'"></canvas><span><small>'+e(member.year)+'</small>'+e(member.name)+'</span></div>';
 }).join('')+'</div>';
}
function sketchChart(sketch){
 const {title,x,y,xs,points}=sketch;
 const labels=xs.map((v,i)=>'<text x="'+(55+130*i)+'" y="151" text-anchor="middle">'+v+'</text>').join('');
 const dots=points.map((v,i)=>'<circle cx="'+(55+26*i)+'" cy="'+(124-v*99)+'" r="4.1" fill="#086877"/>').join('');
 return '<div class="mx-chart"><svg viewBox="0 0 350 180" role="img" aria-label="'+e(title)+'" style="background:white;color:#163344;font-size:13px">'+
  '<g fill="currentColor"><path d="M45 16H325V124H45Z" fill="none" stroke="currentColor" stroke-width="1.5"/>'+dots+labels+
  '<text x="185" y="171" text-anchor="middle">'+x+'</text><text transform="translate(17 70)rotate(-90)" text-anchor="middle">'+y+'</text>'+
  '<text x="29" y="29">1</text><text x="29" y="128">0</text></g></svg></div>';
}
// Resolve both the canvas and its caption here. A message may interrupt a
// trip, and on the final day the trip is marked returned before rendering.
function setting(s,q,scene,remote){
 const m=s.m;
 if(q.researchVisit)return [q.researchVisit.target+'Room',MX.labs[q.researchVisit.target]+'の居室'];
 if(remote)return [scene,'研究室とビデオ通話'];
 const travel=q.calculationVisit||q.paperMail||globalThis.MOverseas?.away(s)||
   m.action?.id==='travel:calculate'||m.action?.id==='travel:experiment';
 if(travel)return m.lab==='theory'?['theory','海外の理論研究室']:
   ['lab',m.lab==='beam'?'海外の放射光施設':'海外の共同研究先'];
 if(scene==='lab'&&m.lab!=='macro'&&(q.title==='マクロ量子研を訪ねて'||m.action?.id==='social:sample'))
   return ['macroLab','マクロ量子研の実験室'];
 if(scene==='room'&&q.actor==='homeProf'&&m.lab!=='home'){
   if(m.lab==='beam'&&q.title==='卒研の論文相談')return ['homeRoom','固体量子研'];
   return [m.lab==='theory'?'theory':scene,q.title?.includes('メール')?'固体量子研からのメール':'固体量子研と通話'];
 }
 if(m.lab==='theory'&&['lab','room','measurement','research','experiment'].includes(scene))scene='theory';
 if(scene==='lab'&&m.lab==='beam')return [scene,'実験施設'];
 if(scene==='lab'&&m.lab==='macro')return [scene,'マクロ量子研の実験室'];
 return [scene,Turns.places[scene]||
   ({bowling:'ボウリング場',christmas:'クリスマス',festival:'学園祭',tanabata:'七夕'})[scene]||MX.labs[m.lab]];
}
// Resolve both references from the thesis, including the edition that
// was submitted. Later edits to a notebook must not change a defense.
function backupComparison(s,q,chart,caption,provenance,art){
 const m=s.m,t=m.thesis,a=q.thesisPair;
 const ref=[t?.slideFigures,t?.submittedFigures].map(refs=>refs?.find(r=>r.project===a.project&&r.index===a.index)).find(Boolean);
 const p=m.projects[a.project],f=p?.figs[a.index];
 if(!p||!f)return;
 const source=ref||a;
 const first=source.edition?'<div class="mx-chart">'+analyzedChart(p,source.edition,source.sourceIndices)+'</div>':plot(s,f);
 if(!first)return;
 const grade=MEvents.thesisLevel(t,source)??(t.submittedFigures?.length?null:f.lv);
 const label=(q.plotVersion||'研究ノート')+(Number.isFinite(grade)?'　Lv.'+grade:'');
 const panel=(name,source,content)=>'<figure><figcaption><span>'+e(source)+'</span><strong>'+e(name)+'</strong></figcaption>'+content+'</figure>';
 return '<div class="ts-presentation mx-comparison-stage">'+art+
   '<div class="ts-projection mx-showcase mx-defense-pair" role="group" aria-label="修論の条件比較">'+
   panel(source.edition?.name||f.title,label,first)+panel(caption,provenance,chart)+'</div></div>';
}
function dialogue(s,q,ui){
 if(q.paperPickerVersion===54&&s.m.projects[q.project])return paperPicker(s,q);
 if(q.overlayPick&&q.choices?.length)return comparisonPicker(s,q);
 if(s.m.lab==='theory'){
   // Adapt only the shared lines and choices. Never rewrite plot captions,
   // experimental records, character names, or a saved choice ID.
   const line=text=>text&&MTheory.wording(text,s,q);
   q={...q,title:line(q.title),text:line(q.text),choices:q.choices?.map(c=>({
     ...c,label:line(c.label),desc:line(c.desc),disabled:typeof c.disabled==='string'?line(c.disabled):c.disabled
   }))};
 }
 const review=globalThis.MPaper?.reviewScene?.(q,s.m);
 const actor=q.actor||(review?'me':'');
 const m=s.m,p=person(s,actor),me=actor==='me'||actor==='self';
 // Grant decisions are recorded on the scene. For saved dialogue from older
 // versions, handle a negative result before matching the positive substring.
 const decision=q.waiverResult?(q.waiverResult==='免除なし'?'worry':'joy'):q.grantResult==='採択'?'joy':q.grantResult==='不採択'||/不採択|不合格|不採用|採択されなかった/.test(q.title+' '+q.text)?'worry':'';
 // Both poses use the same face. Only the experimental pose holds a sample.
 const labPose=m.lab==='theory'?'focus':'research';
 const tone=decision||(q.editorsChoice||/受賞|おめでとう|ありがとう|合格|うれし|成功|完成|全額免除|採択|やったー|大発見/.test(q.text)?'joy':/失敗|間に合|どうしよう|リジェクト|心配|足りない/.test(q.text)?'worry':q.place==='lab'?labPose:'normal');
 const heading=(p?.name||actor||q.title||'今週の出来事')+(q.paperMail&&!me?'からのメール':'');
 const classmates=q.side&&q.side===MSocial.reunionTitle;
 const label=review?.title||q.title||(classmates&&q.side)||m.action?.label||MX.labs[m.lab];
 const api={...controls(ui),yearBadge:w=>Hub.yearBadge(w,MX.grade(m.y))};
 const record=MX.sceneLog?.(s,q);
 if(record)ui?.logScene?.(record);
 const next=!(q.choices?.length);
 const single=!next&&q.choices.length===1&&!q.choices[0].desc&&!q.choices[0].disabled;
 const trip=q.choices?.some(c=>c.id?.startsWith('event:beamConfirm:'))&&m.meetings.list.find(a=>a.status==='present'&&(a.day===m.w||a.day===m.w+1));
 const choices=q.choices?.some(c=>leadId.test(c.id))?leadChoices(s,q):next||single?'<div class="ts-controls">'+button('mx-reply',e(next?(q.nextLabel||'次へ'):q.choices[0].label)+' <span class="ts-play" aria-hidden="true"></span>','ts-go',next?'':q.choices[0].id)+'</div>':
   '<div class="ts-choices'+(q.thesisPick?' thesis-topics':'')+'">'+q.choices.map(opt=>button('mx-reply','<span>'+e(opt.label)+
     (opt.desc?'<small>'+nl(opt.desc)+'</small>':'')+(opt.disabled?'<small class="availability">'+e(opt.disabled)+'</small>':'')+'</span>',opt.reviewMatch?'ts-choice review-match':'ts-choice',opt.id,!!opt.disabled,opt.checked)).join('')+'</div>';
 const fig=q.figure&&m.projects[q.figure.project]?.figs[q.figure.index];
 const owner=m.projects[q.comparison?.project??q.diffraction?.project??q.figure?.project];
 const insight=q.comparison;
 const failed=owner?.xrdRuns?.[q.diffraction?.index];
 const sketch=q.sketch&&Object.hasOwn(MEvents.sketches,q.sketch)&&MEvents.sketches[q.sketch];
 const firstPlot=q.firstPlot&&WeekEvents.projectedFigure(s,{key:q.firstPlot,edition:'first'});
 const visit=q.visitRepeat&&(owner?.kind==='theory'?MTheory.visitComparison(owner,q.visitRepeat):
   visitGraph(s,owner,fig,owner?.figs.find(f=>f.data===q.visitRepeat[0]&&f.derived===fig?.derived)));
 const sharedPlot=firstPlot||visit||q.juniorPlot||q.readerChart||q.seminarPlot||(q.nagiPlot&&MSpectra.predictionPlot(m,q.nagiPlot))||
   (q.wingPlot&&MSpectra.wingPlot(m,q.wingPlot));
 const chart=sharedPlot?.theoryComparison?TheoryData.chart(sharedPlot.series):sharedPlot?'<div class="mx-chart">'+Views.chart(sharedPlot)+'</div>':
     q.margin?globalThis.LabMargins?.plot(q.margin):q.thPreview?TheoryData.chart(MTheory.overlayRows(m.projects[q.thPreview.project],q.thPreview)):sketch?sketchChart(sketch):q.figure?.edition?'<div class="mx-chart">'+analyzedChart(owner,q.figure.edition,q.figure.sourceIndices)+'</div>':
     failed?xrdChart(owner,failed):q.comparison?compareChart(owner,insight,s)||
     plot(s,owner?.figs.find(f=>insight.indices?.includes(f.data))||{}):fig&&plot(s,fig);
 const caption=visit?visit.name.replace(/^海外共同(?:実験|計算)　/,''):sharedPlot?q.readerCaption||sharedPlot.name||'比較図':q.margin?globalThis.LabMargins?.caption(q.margin):q.thPreview?'比較するデータ':sketch?sketch.title:failed?'X線回折　'+failed.run+'回目の合成':q.figure?.edition?.name||(insight?.manual?MOverlay.displayTitle(owner,insight,s):insight?.title)||fig?.title;
 const promise=q.promise&&person(s,q.promise);
 const fermi=q.fermi&&m.lab==='home';
 const speaker=q.paperMail?'self':promise?q.promise:q.cake||(!me&&p?q.actor:'self');
 // Venue dialogue also includes questions, awards and intermission scenes
 // queued by other modules. Resolve it at display time for in-progress saves.
 const conference=q.place==='classroom'&&m.meetings?.attended===m.w&&
   m.meetings.list.find(event=>event.day===m.w&&event.international&&
     (event.status==='present'||event.status==='done'));
 const scene=conference?(conference.invited||q.title===conference.name+'　閉会式'?'conferenceHall':'conferenceFoyer'):q.place||'room';
 const book=q.handoff?'<div class="mx-thesis-book" data-step="'+e(q.handoff.step)+'" role="img" aria-label="'+e(q.handoff.degree)+'の冊子">'+
   '<strong>'+e(q.handoff.degree)+'</strong><span>'+e(s.player.name)+'</span></div>':'';
 const diploma=q.diploma?'<div class="mx-diploma" data-held="'+(me?'student':'prof')+'" role="img" aria-label="'+e(s.player.name+'さんの'+q.diploma+'の学位記')+'">'+
   '<strong>学位記</strong><span>'+e(s.player.name)+'</span><b>'+e(q.diploma)+'</b><i></i></div>':'';
 const effects=book+diploma+recreationProp(q.recreation)+(q.title==='ふたりの約束'?'<svg class="mx-rings" viewBox="0 0 84 68" aria-hidden="true"><g stroke="#925827" stroke-width="7" fill="none"><circle cx="30" cy="37" r="19"/><circle cx="53" cy="37" r="19"/></g><g fill="none" stroke="#ffdc83" stroke-width="5"><circle cx="30" cy="36" r="19"/><circle cx="53" cy="36" r="19"/></g><path d="m24 11 6-6h7l6 6-10 11z" fill="#e0ffff" stroke="#5697b3" stroke-width="1.6"/><path d="m64 2 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" fill="#fff"/></svg>':'')+
   (q.title==='一夜の研究合宿'?'<i class="mx-capsule" aria-hidden="true"></i>':'')+(q.device?deviceArt(q.device):'');
 // Both lines carry the celebration flag for the characters' expressions,
 // including in older saves. Only the announcement gets a badge.
 const editorsAnnouncement=q.editorsChoice&&q.title==='Editors’ Choice';
 const party=q.appointmentParty||q.beamParty;
 const honoree=party&&(party.honoree||'beamPD');
 const happy=q.title==='D3発表会を終えて'||q.researchVisit?.happy||q.diploma||q.photoGuests||q.handoff||party||q.cake||promise&&q.title!=='プロポーズ'||q.editorsChoice;
 const [backdrop,place]=setting(s,q,scene,party?.remote);
 const art=Turns.locationArt(api,s,{actor:speaker,place:backdrop,labPair:q.researchVisit?.people,suitedPair:classmates?['jun','sora']:null,pose:(classmates||happy)?'joy':tone,
   listenerPose:decision||(happy?'joy':'normal'),promise,fermi,pet:q.pet,cake:q.cake,effects,
   partner:q.handoff||q.diploma||m.stage==='ceremony'&&q.figure?'prof':party&&me?honoree:undefined,attendees:q.photoGuests||party?.guests,celebrationCake:party?.cake&&honoree},'event');
 let cards=measurementCards(s,q,api);
 const finding=insight?.detail&&next?'<p class="mx-finding">'+e(insight.detail)+'</p>':'';
 const result=q.plotResult||fig&&['図が完成','再解析','ARPES解析　2／2','相図が完成','電気抵抗の変化率','結晶ができた！',fig.title].includes(q.title);
 if(next&&chart&&result){
   const preview=fig?thumbnail(s,owner,fig):comparisonPreview(owner,insight,s);
   const heading=q.batch43?q.title:fig?'図 '+(q.figure.index+1)+' · '+(q.title==='再解析'?'再解析の結果':'研究ノート'):q.comparison?.manual?'比較図':q.title==='精査の結果'?'精査の結果':'検証結果';
   const extra=fig&&!insight&&!q.figure?.edition?figureExtras(s,owner,fig):'';
   // A save may have been made while the old, averaged result was on screen.
   const overlayScore=q.comparison?.manual&&q.plotGrade?MOverlay.grade(owner,q.comparison.ids,q.comparison.expId):null;
   const source=overlayScore||q.plotGrade||q.figure?.edition||fig||insight;
   cards=Turns.resultPlot(api,heading,caption,preview,chart+extra,source?.lv??fig?.lv,!!q.batch43,source?.levelReason);
 }
 // A historical figure must not inherit today's notebook score.
 const article=q.figure?.edition&&(q.figure.phaseData||q.figure.mhData);
 const version=q.plotVersion||q.figure?.plotVersion||(article&&(q.figure.edition.kind?'掲載時':'再解析'));
 const grade=version?q.versionLv??q.figure?.edition?.lv??q.figure?.versionLv:q.figure?.edition?q.figure.edition.lv:fig?.lv;
 const provenance=(version||(q.figure?.edition?'発表資料':'研究ノート'))+(Number.isFinite(grade)?'　Lv.'+grade:'');
 const pair=q.thesisPair&&chart&&!cards&&backupComparison(s,q,chart,caption,provenance,art);
 const field=pair||(chart&&!cards?'<div class="ts-presentation">'+art+'<figure class="ts-projection mx-showcase"><figcaption><span>'+
   (visit?(owner?.kind==='theory'?'海外共同計算':'海外共同実験'):q.nagiPlot?'円との検討':q.juniorPlot?'後輩の論文':q.wingPlot?'後輩との解析':q.seminarPlot?'研究室ゼミ':q.readerChart?'論文とその後':q.margin?'引き継ぎノート':sketch?'後輩の練習図':failed?'測定データ':e(provenance))+'</span><strong>'+e(caption)+'</strong></figcaption>'+chart+
    finding+'</figure></div>':art);
 const annual=m.stage==='ceremony'||m.stage==='plan'&&!q.overlayPick;
 return Turns.eventFrame(api,{stage:annual?'fixed-dialogue':m.stage==='after'?'sub-dialogue':'researchBeat',
   tone:annual?'annual':m.stage==='after'?'lilac':'mint',advance:next,field,speaker:heading,
   rank:Campus.rankAttr(actor,me?MX.grade(m.y):p?.year||''),title:label,location:place,review,
   week:m.w-1,dateLabel:dateLabel(m.w),text:q.choices?.some(c=>c.id==='life:more:yes')?
     q.text.split('\n')[0]:MOverlay.displayReference(s,q.text,insight?.manual?owner:null),
   details:nameCards(s,q.welcomeGroup)+(trip?'<p class="mx-question">'+e(cancellationImpact(trip,trip.day===m.w))+'</p>':'')+(q.retryReview?reviewHearing(s,false):'')+(q.waiverResult?'<div class="mx-waiver" data-result="'+e(q.waiverResult)+'"><span>審査結果</span><strong>'+e(q.waiverResult)+'</strong></div>':'')+
     Views.levelReason(q.paperLevelReason||(q.showFigureGrade&&fig?.levelReason))+(cards?'<div class="mx-results">'+cards+finding+'</div>':'')+
     (q.choices?.some(c=>c.id==='life:more:yes')?'<p class="grad-receipt">'+nl(q.text.split('\n').slice(1).join('\n'))+'</p>':'')+
     (editorsAnnouncement?'<div class="editors-choice">Editors’ Choice</div>':'')+
     (q.changes?.length?Turns.changeTiles(api,q.changes,q.actor,s):''),controls:choices});
}
// Paper navigation sits on the same light panel as the weekly lab options.
const labOption=(action,id,body,disabled=false)=>button('mx-'+action,body,'option research-option grad-option',id,disabled);
function option(opt,action='use',lab=false){
 if(action==='use'&&!opt.disabled&&opt.id.startsWith('paper:measure:')){
   return labOption('go',opt.id,'<strong>'+e(opt.label)+'<i>条件を確認</i></strong><span>'+nl(opt.desc)+'</span>');
 }
 const spansTwo=/前半。完了まで計2週|精密測定.*計2週/.test(opt.label+' '+opt.desc);
 const badge=action==='reply'||opt.free||opt.info?'':('<i>'+(spansTwo?'前半 1/2':(opt.weeks||(/インターン/.test(opt.label)&&!opt.label.includes('2週目')?2:1))+'週間')+'</i>');
 const odds=opt.chance!=null&&!opt.disabled?'<b class="mx-odds">成功率 '+Research.chanceBand(opt.chance,opt.certain)+'</b>':'';
 const body='<strong>'+e(opt.label)+badge+'</strong>'+odds+(opt.desc?'<span>'+nl(opt.desc)+'</span>':'')+(opt.disabled?'<small>'+e(opt.disabled)+'</small>':'');
 return lab?labOption(action,opt.id,body,!!opt.disabled):btn(action,opt.id,body,'mx-action',!!opt.disabled);
}
const backButton=(to='',label='戻る')=>button('mx-go',label,'btn back',to);
const heading=(overline,title)=>'<div class="panel-head"><span class="eyebrow">'+overline+'</span><h2>'+e(title)+'</h2></div>';
function infoPanel(s,title,contents){
 const back=button('mx-back','戻る','btn back');
 return '<section class="panel info-pane"><header class="notebook-heading">'+
   heading(Hub.yearBadge(s.m.w-1,MX.grade(s.m.y))+dateLabel(s.m.w),title)+back+'</header>'+
   (title==='持ち物'?feedback(s,{esc:e}):'')+'<div class="grad-info">'+contents+'</div>'+
   '<div class="actions">'+back+'</div></section>';
}
function panel(title,contents,back=''){
 return '<div class="mx"><section class="mx-page"><div class="mx-bar"><h2>'+e(title)+'</h2>'+backButton(back)+'</div>'+contents+'</section></div>';
}
function labPanel(title,contents,returnTo='lab',experiment=false){
 const back=backButton(returnTo,returnTo==='paper'?'論文に戻る':returnTo==='research'?'実験に戻る':'研究室の行動へ');
 return '<section class="panel'+(experiment?' research-menu':'')+'"><header class="notebook-heading">'+
   heading('研究室',title)+back+'</header>'+contents+'<div class="actions">'+back+'</div></section>';
}
function panels(entries=[]){
 return entries.map(([title,body,mark])=>'<article class="mx-item"><h3>'+e(title)+
  (mark==='editorsChoice'?' <span class="editors-choice">Editors’ Choice</span>':'')+'</h3><p>'+nl(body)+'</p></article>').join('');
}
// Tabletop props share the dialogue field, clear of faces and caption text.
const recPin=`<path fill="#fffdf4" d="M-10 0C-26-29-4-38-6-58C-7-65-13-82 0-82S7-65 6-58C4-38 26-29 10 0Z"/>
 <path stroke="#d83f43" stroke-width="4" d="M-5-54Q0-52 5-54M-6-47Q0-45 6-47"/>
 <path stroke="#d5e2e2" stroke-width="4" fill="none" d="M9-25Q13-16 8-6"/> `;
const paperRoll=`<path fill="#fffcf0" d="M-14 0H14V22Q0 28-14 22Z"/>
 <path fill="#b9d8db" stroke="none" d="M6 1H13V21L6 23Z"/>
 <ellipse rx="14" ry="4.5" fill="#98b9c6"/><path d="M-9 10H-4" stroke="#e5b74a" stroke-width="4"/>`;
const recProps={
 rally:`<g transform="rotate(11 107 52)">
   <rect x="74" y="12" width="65" height="79" rx="2" fill="#fffdf6"/>
   <g stroke="none"><path fill="#96dcf0" d="M80 18H133V72H80Z"/><circle cx="121" cy="29" r="7" fill="#fff19a"/>
    <path fill="#548c6a" d="M80 42L95 33L111 45L124 37L133 41V72H80Z"/>
    <path fill="#fff3d2" d="M80 50H133V72H80Z"/><path d="M80 54H133L106 72H80Z" fill="#48adb8"/>
    <path fill="#75ae54" d="M80 54L108 54L91 72H80Z"/></g>
   <path d="M102 48H132M120 48V53" fill="none" stroke="#9c573b" stroke-width="3"/></g>
  <g transform="rotate(-6 54 71)">
   <path fill="#516b82" d="M18 46V38H35V46M41 46L46 34H69L75 46"/>
   <rect x="9" y="45" width="93" height="53" rx="8" fill="#e1e8e1"/>
   <path fill="#169a98" d="M9 58H102V89H9Z"/><rect x="18" y="49" width="15" height="6" rx="2" fill="#f6d77b"/>
   <circle cx="59" cy="72" r="25" fill="#47566a"/><circle cx="59" cy="72" r="18" fill="#213847" stroke="#e1e8e1"/>
   <circle cx="59" cy="72" r="11" fill="#3c7997"/><circle cx="53" cy="66" r="5" fill="#edffff" stroke="none"/>
   <circle cx="92" cy="52" r="3" fill="#dd423f" stroke="none"/></g>`,
 drawing:`<g transform="rotate(-7 68 56)">
   <rect x="20" y="14" width="96" height="85" rx="5" fill="#158986"/>
   <rect x="20" y="11" width="93" height="82" rx="4" fill="#fffef0"/>
   <path d="M33 7V17M49 7V17M65 7V17M81 7V17M97 7V17" stroke-width="4"/>
   <g stroke="#336763"><path fill="#bde889" d="M38 57L30 52L33 62L42 63Q42 76 49 70L52 64H69Q71 75 77 70L80 63Q105 63 99 47Q94 37 86 43Q80 46 79 54Z"/>
   <path fill="#7ec488" d="M36 61Q40 32 58 32Q77 32 82 61Z"/>
   <path fill="none" d="M37 53L51 49L57 60M51 49L57 40L55 33M57 40L68 42L71 37M68 42L70 51L65 60M70 51L79 52"/>
   <circle cx="94" cy="48" r="2"/><path d="M36 79Q63 77 91 79" fill="none" stroke="#91ac99"/></g></g>
   <g transform="rotate(23 120 61)"><path d="M113 24H127V84L120 100L113 84Z" fill="#ffc13f"/>
   <path d="M113 34H127V24H113Z" fill="#ed7466"/><path fill="#ffedcf" d="M113 84H127L120 100Z"/>
   <path d="M117 93H123L120 100Z" fill="#243951"/><path d="M117 39V79" stroke="#fff1a6"/></g>`,
 bowling:`<g transform="translate(57 87) rotate(-18)">${recPin}</g>
  <g transform="translate(97 86) rotate(18)">${recPin}</g>
  <g transform="translate(76 88)">${recPin}</g>
  <circle cx="68" cy="74" r="32" fill="#4d75c3"/>
  <path d="M40 85Q79 111 97 65C104 99 57 122 40 85Z" fill="#324b96" stroke="none"/>
  <path d="M43 69Q45 57 56 54" stroke="#b9eaff" stroke-width="5" fill="none"/>
  <g fill="#182943"><circle cx="67" cy="55" r="3.8"/><circle cx="80" cy="60" r="3.8"/><circle cx="68" cy="71" r="4.6"/></g>`,
 board:`<path fill="#ac603c" d="M7 82V91L105 105L146 53V45Z"/>
  <path fill="#fff2c5" d="M7 82L49 32L146 45L105 96Z"/>
  <path fill="none" stroke="#38958d" stroke-width="5" d="M29 75L95 84L111 67L44 58L58 44L120 51"/>
  <path fill="none" stroke="#e59b35" stroke-dasharray=".1 14" stroke-width="9" d="M29 75L95 84L111 67L44 58L58 44L120 51"/>
  <path fill="#ea634a" d="M35 72Q44 60 43 51A9 9 0 1 1 51 51Q50 60 59 72Q47 78 35 72Z"/>
  <path fill="#40b1bb" d="M91 54Q100 42 99 33A9 9 0 1 1 107 33Q106 42 115 54Q103 60 91 54Z"/>
  <path fill="#fff" d="M60 26L75 15L93 20V41L79 52L60 47Z"/>
  <path fill="#cadae5" d="M79 31L93 20V41L79 52Z"/><path fill="none" d="M60 26L79 31"/>
  <ellipse cx="76" cy="23" rx="4" ry="3" fill="#e85145" stroke="none"/>
  <path d="M65 33h.1M73 44h.1M69 38h.1M84 40h.1M89 30h.1" stroke-width="4"/>`,
 tower:`<g transform="translate(24 78)">${paperRoll}</g><g transform="translate(57 78)">${paperRoll}</g>
  <g transform="translate(90 78)">${paperRoll}</g><path d="M5 73H109V78H5Z" fill="#60c3be"/>
  <g transform="translate(42 46)">${paperRoll}</g><g transform="translate(75 46)">${paperRoll}</g>
  <path d="M19 40H95V46H19Z" fill="#ed7856"/><g transform="translate(57 14)">${paperRoll}</g>
  <g transform="rotate(9 124 56)"><rect x="116" y="7" width="19" height="97" rx="2" fill="#ffd160"/>
   <path d="M117 15h10M117 23h5M117 31h5M117 39h10M117 47h5M117 55h5M117 63h10M117 71h5M117 79h5M117 87h10M117 95h5"/></g>`,
 quiz:`<g transform="rotate(-14 45 43)">
   <rect x="14" y="10" width="58" height="67" rx="6" fill="#fffdf6"/>
   <circle cx="43" cy="42" r="18" fill="none" stroke="#de4b40" stroke-width="8"/></g>
  <g transform="rotate(14 106 43)">
   <rect x="78" y="10" width="58" height="67" rx="6" fill="#fffdf6"/>
   <path d="M92 26L122 56M122 26L92 56" stroke="#3669ba" stroke-width="8"/></g>
  <path fill="#325472" d="M39 84Q76 73 113 84V97Q76 110 39 97Z"/>
  <ellipse cx="76" cy="85" rx="37" ry="9" fill="#ffca50"/>
  <path d="M49 84C49 48 103 48 103 84Q76 96 49 84Z" fill="#df4540"/>
  <path d="M57 75Q60 67 70 66" stroke="#ffcdb0" stroke-width="5" fill="none"/>`
};
function recreationProp(kind){
 if(!Object.hasOwn(recProps,kind))return '';
 return '<svg class="mx-rec-prop" data-recreation="'+e(kind)+'" viewBox="0 0 152 112" preserveAspectRatio="xMidYMax meet" aria-hidden="true" stroke="#243c51" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">'+recProps[kind]+'</svg>';
}
// A compact schematic badge on the workbench when an instrument is completed.
function deviceArt(kind){
 const art={
   piezo:'<path d="M19 48h98v19H19z" fill="#98bbc6"/><path d="M24 28v25h26V28zM86 28v25h26V28z" fill="#60dacc"/><path d="M25 33h24m-24 6h24m-24 6h24m38-12h24m-24 6h24m-24 6h24" stroke="#1a5b66" stroke-width="3"/><path d="M42 23h52v9H42z" fill="#ffbc4a"/><path d="M47 22V11h14v8m28 3V11H75v8" stroke="#fff" fill="none"/>',
   pressure:'<rect x="22" y="23" width="92" height="32" rx="13" fill="#a6c6db"/><rect x="12" y="21" width="22" height="36" rx="4" fill="#5dc2bc"/><rect x="102" y="21" width="22" height="36" rx="4" fill="#5dc2bc"/><path d="M37 40h62" stroke="#15324a" stroke-width="14"/><path d="M60 40h16" stroke="#f9c964" stroke-width="7"/>',
   current:'<rect x="12" y="12" width="112" height="57" rx="9" fill="#334f67"/><path d="M20 32h16V19h26v13h50M20 56h21v-9h7v9h7V42h7v14h7v-9h7v9h36" fill="none" stroke="#87efdf" stroke-width="3"/>'
 }[kind];
 return art?'<svg class="mx-device" viewBox="0 0 136 80" role="img" aria-label="完成した装置">'+art+'</svg>':'';
}
function xrdChart(p,scan,thumb=false){
 if(!scan)return '';
 const prior=scan.good&&p.xrdRuns.findLast(d=>!d.good&&d.run<scan.run);
 const sx=v=>+(39+(v-15)*304/55).toFixed(2);
 const curve=(v,base,h,color)=>{
   const path=MScience.diffraction(v).map(([angle,strength])=>sx(angle)+','+(base-strength*h/110).toFixed(1)).join(' ');
   return '<polyline points="'+path+'" fill="none" stroke="'+color+'" stroke-width="1.65" stroke-linejoin="round"/>';
 };
 const mark=sx(36.8);
 const trace=prior?curve(prior,157,61,'#b05b35')+curve(scan,88,61,'#057977'):
             curve(scan,157,124,scan.good?'#057977':'#b05b35');
 const head=prior?'再合成後と前回の回折図':scan.good?'目的相の回折図':'余分なピークのある回折図';
 if(thumb){
   const guide=prior||!scan.good?'<rect x="'+(mark-5)+'" y="25" width="10" height="136" fill="#ffead2"/>'+
     '<path d="M'+mark+' 25v136" stroke="#b3551a" stroke-width="2" stroke-dasharray="4 3"/>'+
     '<text x="'+mark+'" y="20" text-anchor="middle" font-size="21" fill="#99451e">36.8°</text>':'';
   const labels=prior?'<path d="M37 92H350" stroke="#c4d4df"/>'+
     '<g text-anchor="end" font-size="20" font-weight="bold"><text x="347" y="48" fill="#026e67">今回</text>'+
     '<text x="347" y="118" fill="#99451e">前回</text></g>':'';
   return '<svg class="figure-thumbnail" viewBox="29 0 329 170" role="img" aria-label="'+head+'" focusable="false">'+
     '<path d="M37 25V161H350" stroke="#316079" fill="none" stroke-width="1.65"/>'+guide+labels+trace+'</svg>';
 }
 return '<div class="mx-chart"><svg class="mx-plot mx-xrd" viewBox="0 0 368 208" role="img" aria-label="'+head+'">'+
   '<text x="9" y="16">強度（任意単位）</text><path d="M37 25V161H350" stroke="#316079" fill="none"/>'+
   (prior?'<path d="M37 92H350" stroke="#c4d4df"/><text x="347" y="36" text-anchor="end" fill="#026e67">今回</text><text x="347" y="107" text-anchor="end" fill="#99451e">前回</text>':'')+
   (prior||!scan.good?'<rect x="'+(mark-5)+'" y="26" width="10" height="133" fill="#faaf493d"/><path d="M'+mark+' 25v134" stroke="#be642d" stroke-dasharray="2 3"/><text x="'+(mark+4)+'" y="19" fill="#96401d">36.8°</text>':'')+trace+
   [20,30,40,50,60,70].map(t=>'<path d="M'+sx(t)+' 161v5" stroke="#316079"/><text x="'+sx(t)+'" y="180" text-anchor="middle">'+t+'</text>').join('')+
   '<text x="194" y="200" text-anchor="middle">回折角 2θ (°)</text></svg></div>';
}
// Use the B4 renderer for both a single resistance sweep and its derivative.
// Use each original temperature sweep, including every series of a B4 comparison.
function resistanceChart(s,p,f){
 if(p?.kind!=='resist'||!LabIdeas.has(s,'slope')||f.phase)return;
 if(f.key?.startsWith('pair:')||f.originalSeries?.length>1){
   // Inherited pairs have no single data index. Keep their original
   // measured curves even when the B4 notebook is missing in an old save.
   if(p.origin!=='b4'||f.xlabel!=='温度 (K)'||f.ylabel!=='規格化抵抗')return;
   const original=s.research?.graphs?.find(g=>g.key===f.key);
   const series=original?.series||f.originalSeries;
   if(series?.length>1)return {...original,kind:'pair',key:f.key,name:f.title,series,
      xLabel:f.xlabel,yLabel:f.ylabel,tcCriterion:'peak'};
   return;
 }
 const slope=f.resistanceDerivative||f.derived==='slope'||f.key?.startsWith('slope:')||f.ylabel==='変化率';
 if(!slope)return;
 const d=p.data[f.data]||(p.data.includes(f)?f:
   p.data.find((raw,i)=>raw.w===0&&f.key==='single:'+(raw.rawId??i+1)));
 if(d?.mode!=='resist'||!d.points||d.points.length<3)return;
 // Keep the B4 series labels (including automatic range switches) and
 // other annotation metadata. Replot a copy, never a submitted edition.
 const original=p.origin==='b4'&&d.w===0&&s.research.graphs?.find(g=>g.key==='single:'+d.rawId);
 return {...original,kind:'single',name:f.title,xLabel:'温度 (K)',yLabel:'規格化抵抗',
   series:original?.series||[{label:d.title,points:d.points}],tcCriterion:'peak',resistanceDerivative:true,
   suppressTc:p.key==='magnet'||!!d.outside||!!d.noTransition};
}
// A resistance / magnetization pair stores raw indices. Only its analysed
// resistance figure carries the derivative and the correct Tc or TN marks.
function pairedResistance(s,p,i){
 const d=p.data[i];
 if(d?.mode!=='resist'||!LabIdeas.has(s,'slope'))return;
 const f=p.figs.find(f=>f.resistanceDerivative&&(f.data===i||
   d.w===0&&f.key==='single:'+(d.rawId??i+1)));
 if(f)return MThermal.chart(p,f,s)||resistanceChart(s,p,f);
}
function comparisonPreview(p,insight,s){
 if(!p||!insight)return '';
 if(p.kind==='theory'&&insight.ids)return theoryThumbnail(MTheory.overlayRows(p,insight));
 if(insight.axis==='mode')return insight.indices.map(i=>Views.chart(pairedResistance(s,p,i)||{series:[p.data[i]]},true)).join('');
 const data=insight.manual?globalThis.MOverlay?.chart(p,insight,s):globalThis.MDiscovery?.series(p,insight,s);
 return data?Views.chart(insight.manual?{...data,name:MOverlay.displayTitle(p,insight,s)}:data,true):'';
}
function temperatureAnnotations(p,graph,indices){
 const {yLabel,series}=graph;
 if(graph.suppressTc||!series?.length)return [];
 const resist=yLabel==='規格化抵抗',mag=yLabel==='規格化 M/H（ZFC）';
 if(resist&&(p.origin==='b4'||p.key==='continue'))
   return AnalysisData.resistanceAnnotations({...graph,kind:'single'});
 const loss=yLabel==='χ″ (a.u.)';
 if(p.kind==='nmr')return MSpectra.annotateTemperatures(p,graph,indices).annotations||[];
 const peak=mag&&p.key==='magnet'||loss;
 const half=p.key!=='magnet'&&(resist||mag||yLabel==='χ′ (a.u.)');
 if(!peak&&!half)return [];
 return series.flatMap(({points},seriesIndex)=>{
   if(!Array.isArray(points)||points.length<3||!points.every((pt,i)=>Array.isArray(pt)&&pt.length===2&&
      pt.every(Number.isFinite)&&(!i||pt[0]>points[i-1][0])))return [];
   const first=points[0][1],last=points.at(-1)[1];
   if(peak){
     // Demand a resolved rise above both ends of the sweep and its typical
     // point-to-point variation. Don't mark a ripple in the loss background.
     const [x,y]=points.reduce((a,b)=>a[1]>b[1]?a:b);
     const steps=points.slice(1).map((pt,i)=>Math.abs(pt[1]-points[i][1])).sort((a,b)=>a-b);
     const noise=steps.length>=8?steps[Math.floor(steps.length/2)]:0;
     if(y<=0||y-Math.max(first,last)<=Math.max(.1*y,3*noise,loss?.01:0))return [];
     return [{x,y,seriesIndex,label:'ピーク',note:'ピーク '+Number(x.toFixed(2))+' K'}];
   }
   const y=resist?.5:-.5;
   if(first>y-.25||last<y+.25)return [];
   const x=globalThis.MDiscovery?.crossing?.(points,y);
   if(!Number.isFinite(x))return [];
   const criterion=resist?'規格化抵抗 = 0.5':mag?'M/H = −0.5':'χ′ = −0.5';
   return [{x,y,seriesIndex,label:'半値',note:criterion+'　'+Number(x.toFixed(2))+' K'}];
 });
}
// Graduate figures and saved presentation panels don't carry the B4 graph
// kind. Annotate only completed analyses, using the points on this edition.
function analyzedChart(p,graph,indices=[]){
 if(graph.thRows)return TheoryData.chart(graph.thRows);
 if(!p||graph.annotations||graph.kind==='phase'||graph.resistanceDerivative&&graph.kind==='single')return Views.chart(graph);
 if(graph.yLabel==='信号強度 (a.u.)')
   return Views.chart({...graph,annotations:AnalysisData.spectrumAnnotations({...graph,kind:'single'})});
 if(graph.xLabel==='温度 (K)')return Views.chart({...graph,annotations:temperatureAnnotations(p,graph,indices)});
 return Views.chart(graph);
}
function analyzedSingle(p,f){
 if(f.xlabel!=='周波数 (MHz)'&&f.xlabel!=='温度 (K)')return singlePlot(f);
 const data=p?.data[f.data]||f;
 return analyzedChart(p,{name:f.title,xLabel:f.xlabel,yLabel:f.ylabel,pointsOnly:f.ylabel?.startsWith('1/T₁'),
   suppressTc:data.outside||data.noTransition,series:[{label:f.title,points:f.points}]},[f.data??p?.data.indexOf(f)]);
}
function compareChart(p,insight,s){
 if(p?.kind==='theory'&&insight?.ids)return '<div class="mx-chart mx-overlay">'+TheoryData.chart(MTheory.overlayRows(p,insight))+'</div>';
 if(!p||!insight)return '';
 if(insight.axis==='mode'){
   const pair=insight.indices.map(i=>p.data[i]);
   if(pair.every(d=>d?.points?.length))return '<div class="mx-chart mx-paired">'+
      pair.map((d,j)=>{
        const graph=pairedResistance(s,p,insight.indices[j]);
        return '<div><strong>'+(d.mode==='mag'?'磁化':'電気抵抗')+'</strong>'+(graph?Views.chart(graph):analyzedSingle(p,d))+'</div>';
      }).join('')+'</div>';
 }
 const chart=insight.manual?globalThis.MOverlay?.chart(p,insight,s):globalThis.MDiscovery?.series(p,insight,s);
 return chart?'<div class="mx-chart mx-overlay">'+analyzedChart(p,{...chart,name:insight.manual?MOverlay.displayTitle(p,insight,s):insight.title},insight.manual?[]:insight.indices)+'</div>':'';
}
// Discovery is a reading aid. It must never substitute other measurements
// for a single figure in the notebook, picker, slides or analysis result.
function figureSources(p,f,compact=false){
 const text=globalThis.MPaper?.sourceText?.(p,f);
 return text?(compact?'<small class="paper-figure-detail">'+e(text)+'</small>':'<div class="mx-observation">'+e(text)+'</div>'):'';
}
function figureExtras(s,p,f){
 if(!p)return '';
 let out=figureSources(p,f);
 if(f.derived==='t1rate'&&MSpectra.material(p)==='s'&&f.points?.length){
   const peak=MSpectra.coherencePeak(f.points);
   if(peak){
     const [t,r]=peak;
     // Enlarge only recorded points near the peak. Use the original peak
     // identification even if the cropped view has a different warm end.
     const points=f.points.filter(([x])=>x>=.65*t&&x<=1.85*t);
     if(points.length>=3&&points[0][0]<t&&points.at(-1)[0]>t){
       const label=f.originalSeries?.[0]?.label||f.title;
       const chart=Views.chart({kind:'t1rate',xLabel:f.xlabel,yLabel:f.ylabel,
         name:label+'・コヒーレンスピーク付近',pointsOnly:true,series:[{label,points}],
         annotations:[...MSpectra.transitionMarks(p,p.data[f.data],points,0,true),
           {x:t,y:r,seriesIndex:0,label:'ピーク',note:t+' K、'+Number(r.toPrecision(3))+' s⁻¹'}]});
       out+='<details class="mx-plot-extra mx-peak"><summary>'+t+' K のピーク付近を拡大</summary>'+chart+'</details>';
     }
   }else if(p.data[f.data]?.fine&&!p.data[f.data].noTransition){
     out+='<p class="mx-observation">この測定ではピークを判別できない。同じ磁場で磁化回復を高精度でもう一度測ってみよう。</p>';
   }
 }
 if(f.discovery){
   const chart=compareChart(p,f.discovery,s);
   if(chart)out+='<details class="mx-plot-extra mx-reference"><summary>ほかの測定と見比べる（参考）</summary>'+
     chart+'<div class="mx-observation"><b>'+e(f.discovery.title)+'</b><p>'+e(f.discovery.text)+'</p><p>'+e(f.discovery.detail)+'</p></div></details>';
 }
 return out;
}
// Keep the measured series and annotations shared by the mail and its
// replay. Do not create a new figure, paper source or research reward.
function visitGraph(s,p,f,before){
 if(!p||!f)return;
 const one=row=>{
   const g=(row.beam44&&row.derived==='edc'&&MBandView.edc(row))||
     MSweeps.chart(p,row,s)||MThermal.chart(p,row,s)||MSpectra.chart(s,row)||
     {name:row.title,xLabel:row.xlabel,yLabel:row.ylabel,series:row.originalSeries||[{label:row.title,points:row.points}]};
   if(!g.series?.length)return;
   if(!g.annotations&&g.xLabel==='温度 (K)')return {...g,annotations:temperatureAnnotations(p,g,[row.data])};
   return g;
 };
 const now=one(f);
 if(!before||!now)return now;
 const old=one(before);
 if(!old||old.xLabel!==now.xLabel||old.yLabel!==now.yLabel)return now;
 const series=[],annotations=[];
 for(const [graph,row,which] of [[old,before,'前回'],[now,f,'今回']]){
   const offset=series.length,year=MX.cal[p.data[row.data].w].y-2;
   for(const trace of graph.series)series.push({...trace,label:'D'+year+' '+which+'　'+trace.label});
   for(const mark of graph.annotations||[])annotations.push({...mark,seriesIndex:offset+mark.seriesIndex});
 }
 // Compare the same primary observable at both visits. Do not attach
 // the current derivative as if it were a comparison of both years.
 return {name:'海外共同実験　'+now.yLabel+'の再現性',xLabel:now.xLabel,yLabel:now.yLabel,
    kind:now.kind,pointsOnly:now.pointsOnly,noTransition:!!(old.noTransition&&now.noTransition),series,annotations};
}
function plot(s,f){
 if(f.theory)return TheoryData.chart([f]);
 if(globalThis.MArpes?.isMap(f))return '<div class="mx-chart">'+MArpes.chart(f)+'</div>';
 if(f.beam44&&f.derived==='edc'){
   const graph=MBandView.edc(f);
   if(graph)return '<div class="mx-chart">'+Views.chart(graph)+'</div>';
 }
 const project=s.m.projects.find(p=>p.figs.includes(f));
 if(f.mode==='xrd'&&project)return xrdChart(project,project.xrdRuns?.find(d=>d.run===project.data[f.data]?.run))||'<div class="mx-chart">'+singlePlot(f)+'</div>';
 const derived=project&&(MSweeps.chart(project,f,s)||MThermal.chart(project,f,s))||resistanceChart(s,project,f)||globalThis.MSpectra?.chart(s,f);
 const rendered=derived&&analyzedChart(project,project?.data[f.data]?.outside?{...derived,suppressTc:true}:derived,[f.data]);
 if(rendered)return '<div class="mx-chart">'+rendered+'</div>';
 // B4 charts include fit traces, range checks, derivatives and peak metadata
 // that are not part of the compact graduate figure. Always use the saved
 // original for an unmodified B4 chart, never for an expanded phase diagram.
 const archive=s.m.projects[0];
 let original=null;
 if(archive?.origin==='b4'&&!f.phase&&archive.figs.includes(f)){
   if(f.key&&!(archive.data[f.data]?.w>0))original=s.research?.graphs?.find(g=>g.key===f.key);
   // For an unanalysed graduation run first plotted in M1, recover all
   // temperatures. The compact raw trace alone only has a single scan.
   const d=archive.data[f.data];
   if(!original&&d?.w===0&&archive.kind==='nmr'&&f.ylabel!=='変化率'){
     const raw=s.research?.raw?.[f.data];
     if(raw?.temperatureScans?.length&&(d.rawId==null||d.rawId===raw.id))
       original=AnalysisData.recoveryFigure(raw)||{...Views.rawFigure(raw),kind:'single'};
   }
 }
 const multiple=f.originalSeries?.length>1;
 const chart=original?Views.chart({...original,name:f.title}):multiple?
   analyzedChart(project,{series:f.originalSeries,kind:f.phase?'phase':undefined,xLabel:f.xlabel,yLabel:f.ylabel,name:f.title},[f.data]):'';
 const body=chart||analyzedSingle(project,f);
 return body?'<div class="mx-chart">'+body+'</div>':'';
}
function singlePlot(f){
 const p=f.points?.filter(v=>Array.isArray(v)&&Number.isFinite(v[0])&&Number.isFinite(v[1]));
 if(!p?.length)return '';
 const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),l=Math.min(...xs),r=Math.max(...xs),a=Math.min(...ys),b=Math.max(...ys);
 // Keep the measured points, but place grid lines on round values.
 function ticks(lo,hi){
   if(lo===hi)return [lo];
   const rough=(hi-lo)/4,power=10**Math.floor(Math.log10(rough));
   const step=power*([1,2,2.5,5,10].find(v=>v>=rough/power)||10);
   const first=Math.ceil(lo/step-1e-8),last=Math.floor(hi/step+1e-8);
   return Array.from({length:Math.min(6,last-first+1)},(_,i)=>(first+i)*step);
 }
 const x=v=>l===r?207:66+283*(v-l)/(r-l),y=v=>a===b?90:151-122*(v-a)/(b-a);
 const round=v=>Number(v.toPrecision(10)),name=e(f.title);
 return '<svg class="mx-plot" role="img" aria-label="'+name+'" viewBox="0 0 378 205"><text x="8" y="14">'+e(f.ylabel||'')+'</text>'+
 ticks(a,b).map(t=>'<path d="M63 '+y(t)+'H360" stroke="#ccdadd"/><text text-anchor="end" x="59" y="'+(y(t)+4)+'">'+round(t)+'</text>').join('')+
 ticks(l,r).map(t=>'<path d="M'+x(t)+' 155v4" stroke="#284754"/><text text-anchor="middle" x="'+x(t)+'" y="173">'+round(t)+'</text>').join('')+
 '<rect x="63" y="24" width="297" height="131" fill="none" stroke="#293e48" stroke-width="1.65"/>'+
 (f.phase||f.ylabel?.includes('1/T₁')?'':'<polyline stroke="#067875" fill="none" stroke-width="1.7" stroke-linejoin="round" points="'+p.map(v=>x(v[0])+','+y(v[1])).join(' ')+'"/>')+
 p.map(v=>'<circle '+(f.ai?'r="'+(p.length>55?3:4.5)+'" stroke="#086e70" stroke-width="1.35" fill="white"':'r="'+(p.length>55?3:p.length>24?3.5:4.5)+'" fill="#067875"')+' cx="'+x(v[0])+'" cy="'+y(v[1])+'"/>').join('')+'<text x="207" y="196" text-anchor="middle">'+e(f.xlabel||'')+'</text></svg>';
}
// Match each panel to its own paper, even when the same trace appeared in
// multiple journals. A notebook can change without changing the manuscript.
function publicationMarks(s,p,i,scores){
 const tags=new Map(),older=new Map(),sources=new Set();
 // The frozen and live graph builders can emit properties in different
 // orders. Only compare the plotted series and annotations, in draw order.
 const equal=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b);
 const lines=g=>g?.series?.map(v=>[v.label,v.points,v.unresolved,v.fitPoints]);
 const panel=g=>g&&[g.yLabel,g.points,g.annotations];
 for(const paper of s.m.papers){
   if(paper.status!=='published'||paper.project!==i)continue;
   const journal=paper.journal||'論文';
   for(const f of paper.figures||[]){
     const overlay=Number.isInteger(f.overlay);
     const target=overlay?p.overlays?.[f.overlay]:p.figs.find(g=>
       f.key?g.key===f.key&&(f.data==null||f.data===g.data):
       Number.isInteger(f.data)&&g.data===f.data&&g.title===f.title);
     if(overlay)for(const j of f.sourceFigures||[])sources.add(p.figs[j]);
     if(!target)continue;
     const live=overlay?scores.get(f.overlay):target;
     const b4=MPaper.b4Edition(s,p,f);
     const edition=b4||MPaper.mutableEdition(s,p,f);
     // Compare plotted values as well as levels. A replacement at the
     // same field need not change the number of points or the rounded level.
     const now=live&&edition&&!b4&&MPaper.mutableEdition(s,p,live);
     const different=Number.isFinite(f.lv)&&Number.isFinite(live?.lv)&&f.lv!==live.lv||
       f.title!==target.title||overlay&&f.sourceFigures&&!equal(f.sourceFigures,target.ids)||
       f.dataIndices&&live?.dataIndices&&!equal(f.dataIndices,live.dataIndices)||
       f.measured!=null&&live?.measured!=null&&f.measured!==live.measured||
       now&&(!equal(lines(edition),lines(now))||!equal(panel(edition.upperPanel),panel(now.upperPanel))||
         !equal(edition.annotations,now.annotations))||
       b4&&target.phase&&!equal(lines(b4),lines({series:target.originalSeries}))||
       overlay&&f.tcCriterion&&live?.tcCriterion&&f.tcCriterion!==live.tcCriterion;
     if(!tags.has(target))tags.set(target,[]);
     tags.get(target).push({journal,paper,different});
     if(!different)continue;
     // Never pass off the current notebook as a missing published edition.
     let graph=edition&&!edition.latest?edition:null;
     if(overlay&&live&&equal(f.sourceFigures,target.ids)&&equal(f.sourceIndices,live.sourceIndices))
       graph=MPaper.overlayRef(p,f,i,s)?.edition;
     const label=e(journal)+' 掲載時の'+(graph?'図':'記録')+(Number.isFinite(f.lv)?'　Lv.'+f.lv:'');
     const body=graph?'<div class="mx-chart">'+analyzedChart(p,graph)+'</div>':figureSources(p,f);
     const item='<details><summary>'+label+'</summary><div class="mx-observation">論文'+(s.m.papers.indexOf(paper)+1)+'　'+e(paper.title||'')+'</div>'+body+'</details>';
     older.set(target,(older.get(target)||'')+item);
   }
 }
 function tag(f){
   const rows=tags.get(f)||[];
   const labels=rows.map(({journal,paper,different})=>{
     const related=rows.filter(r=>r.journal===journal);
     const order=related.length<2?'':'（論文'+(s.m.papers.indexOf(paper)+1)+'）';
     return journal+order+(different?' 掲載版から更新':' 掲載図');
   });
   if(sources.has(f))labels.push('掲載比較図の元データ');
   return labels.map(label=>'<span class="mx-eligible">'+e(label)+'</span>').join('');
 }
 return {tag,editions:f=>older.get(f)||''};
}
function projects(s){
 const t=s.m.thesis,frozen=t?.submittedFigures;
 const eligible=new Map();
 if(frozen?.length){
   for(const r of frozen){
     const f=s.m.projects[r.project]?.figs[r.index],lv=MEvents.thesisLevel(t,r);
     if(!f)continue;
     const label=t.submitted?'修論提出時':'原稿完成時';
     const changed=Number.isFinite(lv)?lv!==f.lv?'（'+label+' Lv.'+lv+'）':'':
       f.edits||f.ai||f.refined?'（'+label+'のレベルは未記録）':'';
     eligible.set(f,'修論に使用'+changed);
   }
 }else if(!s.m.done)for(const f of MScience.thesisFigures(s,t?.projects))eligible.set(f,'修論に使用可');
 return s.m.projects.map((p,i)=>{
   const samples=(p.xrdRuns||[]).map(d=>'<li><span>'+e(MX.date(d.w))+'</span><b>'+e(d.treatment)+'</b><span>'+
      (d.good?'目的相を確認':'36.8°に余分なピーク')+'</span>'+
      (!d.good?'<details><summary>回折図を見る</summary>'+xrdChart(p,d)+'</details>':'')+'</li>').join('');
   const intro=samples?'<section class="mx-samples"><h3>結晶の育成記録</h3><ol>'+samples+'</ol></section>':'';
   const scores=new Map((globalThis.MOverlay?.paperFigures(p,s)||[]).map(f=>[f.overlay,f]));
   const {tag,editions}=publicationMarks(s,p,i,scores);
   const measured=f=>s.m.doc&&f&&MPaper.sourceWeeks(p,f).some(w=>w>104&&w<=s.m.w)?
     '<span class="mx-eligible">'+(p.kind==='theory'?'博士課程の計算':'博士課程の測定')+'</span>':'';
   const overlays=(p.overlays||[]).map((o,k)=>'<figure>'+compareChart(p,{manual:true,...o},s)+
     '<figcaption>'+(p.slides&&p.slideTitle===o.title?'<span class="mx-eligible mx-lead-tag">発表の主図</span>':'')+
     tag(o)+newResult(s,p,scores.get(k))+(p.kind==='theory'?'':measured(scores.get(k)))+e(MOverlay.displayTitle(p,o,s))+(scores.has(k)?'　Lv.'+e(scores.get(k).lv):'')+'</figcaption>'+
     Views.levelReason(scores.get(k)?.levelReason)+editions(o)+'<div class="mx-observation">'+e(o.detail)+'</div></figure>').join('');
   const raw=p.data.flatMap((d,j)=>{
     if(!d.beam44||d.analyzed)return [];
     const graph=rawPlot(s,p,j);
     return graph?['<figure>'+rawChart(graph)+'<figcaption>測定'+(j+1)+'　'+e(d.title)+'</figcaption></figure>']:[];
   });
   const pending=raw.length?'<details class="mx-item"><summary>未解析の測定データ　'+raw.length+'件</summary><div class="mx-figs">'+raw.join('')+'</div></details>':'';
   const saved=overlays?'<h3>比較図</h3><div class="mx-figs">'+overlays+'</div><h3>元の図</h3>':'';
   // A closed topic still has searchable captions and publication records.
   // Only rasterise its intensity maps when that topic first opens.
   const lazy=s.m.active!==i&&p.figs.some(f=>globalThis.MArpes?.isMap(f));
   const list=p.figs.map((f,j)=>{
     const supp=s.m.papers.some(a=>a.supplementFigures?.some(v=>v.project===i&&v.index===j));
     const lead=p.slides&&!p.slideFocus?.overlay&&(p.slideFocus?.index>=0?p.slideFocus.index===j:p.slideTitle===f.title);
     const prior=lead&&p.slideFocus?.edition;
     const figureName=figureTypeName(f);
     const changed=prior&&(prior.kind==='mh'?MMagnetic.change(prior,MMagnetic.edition(p,f)):
       prior.kind==='single'?!!prior.upperPanel!==!!f.resistanceDerivative:
       MEvents.phaseContent(prior)!==MEvents.phaseContent(f));
     const discovery=f.discovery;
     const source=(f.derived==='slope'||f.key?.startsWith('slope:'))&&
       (p.data[f.data]||globalThis.MPaper?.sources?.(p,f)?.[0]);
     const rawCurve=source?.mode==='resist'&&!resistanceChart(s,p,f)?'<details><summary>元の抵抗曲線と見比べる</summary><div class="mx-chart">'+singlePlot(source)+'</div></details>':'';
     const detail=f.beam44?MBeam.notebookNote(p,f,s):f.observation;
     const observation=discovery?.text&&detail?.endsWith(' '+discovery.text)?
       detail.slice(0,-discovery.text.length-1):detail;
     const note=observation&&f.derived!=='t1t'&&(f.mode==='xrd'||f.beam44||f.derived||f.phaseSources||f.limits||p.data[f.data]?.noTransition)?
       '<div class="mx-observation">'+e(observation)+'</div>':'';
     const chart=lazy&&MArpes.isMap(f)?'<div class="mx-chart" data-arpes-figure="'+j+'"></div>':plot(s,f);
     return '<figure>'+chart+'<figcaption>'+tag(f)+newResult(s,p,f)+(supp?'<span class="mx-eligible">補足図 S1</span>':'')+
       (s.m.doc?measured(f):eligible.has(f)?'<span class="mx-eligible">'+eligible.get(f)+'</span>':'')+
       (lead?'<span class="mx-eligible mx-lead-tag">'+(changed?'発表資料は更新前の'+figureName:'発表の主図')+'</span>':'')+
       e(f.title?.replace(/^1\/T₁Tの温度依存性/,'1/(T₁T)の温度依存性'))+'　Lv.'+e(f.lv)+'</figcaption>'+Views.levelReason(f.levelReason)+editions(f)+note+figureExtras(s,p,f)+rawCurve+
       (changed?'<details><summary>発表資料に入っている'+figureName+'</summary><div class="mx-chart">'+Views.chart(prior)+'</div></details>':'')+
       (f.anomaly?'<div class="mx-observation"><b>解析で見つけた異常</b><p>'+e(f.anomaly)+'</p></div>':'')+'</figure>';
   }).join('');
   return '<details class="mx-item" '+(s.m.active===i?'open':lazy?'data-arpes-topic="'+i+'"':'')+'><summary>'+e(p.title)+'　'+p.figs.length+' 枚</summary>'+(p.kind==='theory'?MTheory.notes(s,p):'')+intro+pending+saved+'<div class="mx-figs">'+list+'</div></details>';
 }).join('');
}
function papers(s){
 return s.m.papers.map(p=>[p.title,(p.first?'筆頭':'共著')+'　'+(p.journal||'投稿先未定')+'　'+MPaper.stageLabel(p)+(p.lv?'　Lv.'+p.lv:'')+
   (MPaper.levelReason(p)?'\nLv.の内訳　'+MPaper.levelReason(p):''),p.status==='published'&&p.editorsChoice?'editorsChoice':'']);
}
function academicRecord(s,w){
 const m=s.m,t=m.thesis,d=m.doc?.degree,labels=[];
 if(t.submitted&&t.sent===w)labels.push('修論提出済み');
 if(t.presented&&MEvents.deadlines(s).defense===w)labels.push('修論発表');
 if(t.failed==='修論発表未実施'&&MEvents.deadlines(s).defense===w)labels.push(t.failed);
 if(t.failed==='修論未提出'&&MEvents.deadlines(s).due===w)labels.push(t.failed);
 if(d){
   if(d.presented&&(d.reportWeek??MX.at(5,11,3))===w)labels.push('D3発表会');
   if(d.filings?.includes(w)||d.sent===w)labels.push('博士論文提出済み');
   for(const h of d.history||[])if(h.w===w)labels.push(h.label);
 }
 return labels;
}
function calendar(s,y){
 const m=s.m,months=new Map(),ended=MX.finished(s);
 // Restored timelines can contain a gap. Match by the recorded week.
 const diaryByWeek=new Map();
 m.timeline.forEach((a,i)=>{if(a)diaryByWeek.set(a.w??i+1,a.label);});
 MX.cal.forEach((d,w)=>{
  if(!d||d.y!==y||ended&&w>m.w)return;
  if(!months.has(d.month))months.set(d.month,[]);
  const diary=diaryByWeek.get(w),events=visibleDates(s,w);
  // Retain year-end milestones next to the last voluntary action. Other
  // calendar entries may be deadlines for things the player never did.
  const meeting=m.recoveryEnding&&w===m.w?'休学前の面談':
    w%52===0&&diary?events.find(label=>['学位授与式','年度末の進路面談','修了式','年度末の面談','研究室の最終日'].includes(label)):'';
  const actual=academicRecord(s,w);
  // If a diary entry is missing, replace only the corresponding planned event.
  const planned=events.filter(name=>!actual.some(label=>
    name==='修論提出期限'&&/^修論(提出|未提出)/.test(label)||
    name==='修論発表'&&label.startsWith(name)||
    name==='D3発表会'&&label.startsWith(name)||
    name==='博士論文提出期限'&&/^博士論文(提出|未提出)/.test(label)||
    name==='博士論文公聴会'&&label.startsWith('公聴会')||
    name==='博士論文再審査'&&label.startsWith('再審査')));
  const row=[...new Set([...(diary?[diary,meeting]:planned),...actual].filter(Boolean))].join('・');
  months.get(d.month).push('<p class="'+(m.w===w?'current':m.w>w?'past':'')+'"><b>'+(m.w===w?'今週':'第'+d.week+'週')+'</b><span>'+e(row||'自由行動')+'</span></p>');
 });
 return infoPanel(s,'年間予定','<div class="mx-flex">'+Array.from({length:ended?m.y:MX.limit(m)/52},(_,i)=>i+1).map(i=>btn('go','year'+i,MX.grade(i),y===i?'go':'')).join('')+'</div><div class="mx-calendar">'+Array.from(months,([mo,rows])=>'<section><h3>'+mo+'月</h3>'+rows.join('')+'</section>').join('')+'</div>');
}
function lifeNotes(s){
 if(!s.m.doc)return panels(lifeSummary(s));
 const history=MLife.masterHistory(s);
 const archive=(title,rows)=>'<details class="mx-item"><summary>'+e(title)+'</summary>'+panels(rows)+'</details>';
 return panels(lifeSummary(s))+(history.length?archive('修士課程の記録',history):'')+
   DCareer.priorApplications(s).map(([year,body])=>archive(year,[['選考結果',body]])).join('');
}
function lifeSummary(s){
 const rows=[...(globalThis.MTA?.notes(s)||[]),...MLife.summary(s)];
 const progress=MLife.waiverProgress(s);
 if(progress)rows.unshift(progress);
 return s.m.doc?[['進路・応募書類',DCareer.summary(s)],['研究生活の支援',Doctor.funding(s)],...rows]:rows;
}
function reviewHearing(s,withPlot){
 const info=DDegree.retryReview(s);
 if(!info)return '';
 const t=s.m.doc.degree,ref=DDegree.hearingFigure(t),owner=s.m.projects[ref?.project],f=owner?.figs[ref?.index];
 const chart=withPlot&&owner&&(ref.edition?analyzedChart(owner,ref.edition,ref.sourceIndices):f&&plot(s,f));
 const heading=info.question?'<dt>前回の質問</dt><dd>'+e(info.question)+'</dd><dt>自分の回答</dt><dd>'+e(info.answer)+'</dd>':
   !t.hadQuestion?'<dt>発表資料の準備</dt><dd>まず、結果を示す図をスライドに入れよう。</dd>':'';
 return '<section class="mx-retry"><h4>再審査に向けたメモ</h4><dl>'+heading+'</dl>'+
   (withPlot&&f?'<figure>'+(chart||'')+'<figcaption>'+e(ref.edition?.name||f?.title||'博士論文の図')+'</figcaption></figure>':'')+
   '<dl>'+info.notes.map(([title,body])=>'<dt>'+e(title)+'</dt><dd>'+e(body)+'</dd>').join('')+'</dl></section>';
}
function doctoratePlan(s){
 const m=s.m,d=m.doc.degree;
 const label=d.passed?'審査 合格':d.retry?'再審査に向けて':d.failed?'審査の記録':d.submitted?'博士論文 提出済み':d.progress>=4?'博士論文　'+DDegree.completionStatus(s):'博士論文　'+d.progress+' / 4 章';
 return '<div class="mx-thesis-plan doc-progress"><h3>'+e(label)+'</h3>'+
   '<div class="mx-sheetmarks">'+[0,1,2,3].map(i=>'<i class="'+(i<d.progress?'ready':'')+'"></i>').join('')+'</div>'+
   '<p>'+e(DDegree.hint(s))+'</p>'+reviewHearing(s,true)+
   '<div class="doc-papers">'+nl(DDegree.summary(s).split('\n').slice(1).join('\n'))+'</div>'+
   '<div class="mx-flex">'+btn('go','paper','論文を確認')+btn('go','calendar','年間予定')+'</div></div>';
}
function oldPhoto(s){
 return '<details class="mx-item"><summary>修士の集合写真と修士論文</summary><figure class="grad-picture"><div class="grad-print"><canvas data-scene="room"></canvas><canvas id="ms-old" width="1600" height="704" role="img" aria-label="修士修了時の集合写真"></canvas></div><figcaption><span>修士修了式</span>'+e(s.m.thesis.title)+'</figcaption></figure></details>';
}
function notebookReply(s){
 const note=s.m.doc.notebookReply;
 if(!note?.reply)return '';
 const graph=WeekEvents.projectedFigure(s,{key:note.key,edition:'first'});
 const label=s.research?.firstEditions?.[note.key]?'最初の図と返事':'最初の測定を今の図で振り返る';
 return '<details class="mx-item"><summary>卒研の自分へ　'+label+'</summary>'+
  '<p>'+e(note.from)+'　「'+e(note.question)+'」</p>'+
  (graph?'<figure class="mx-chart"><figcaption>'+e(graph.name)+'</figcaption>'+Views.chart(graph)+'</figure>':'')+
  '<p>'+e(MX.grade(MX.cal[note.w]?.y||s.m.y))+'　学位授与式の帰り道</p><p>「'+e(note.reply)+'」</p></details>';
}
function doctoralEnding(s,ui){
 const m=s.m,d=m.doc,o=d.outcome;
 const title=o.degree?'博士号取得':o.withdraw?'単位取得退学':'博士課程の最終日';
 const sub=o.undecided?'進路未定':o.offer.label;
 const papersNow=m.papers.filter(p=>p.first&&p.status==='published');
 const voice=MSocial.memory?.(s)||'誰もいなくなった実験室をもう一度のぞいた。机の端に、後輩のノートが開いたままになっている。';
 const presentations=Graduation.doctoralTalks(m);
 const {talks,awards:award,invitations,badges}=presentations;
 const talkHistory=talks.map(t=>{
   const name=t.name||(t.international?'国際会議':'国内学会');
   const kind=t.invited&&!name.includes('招待')?'・招待講演':'';
   return MX.grade(t.y)+'　'+name+kind+'　'+MEvents.talkTitle(m,t)+(t.award?'　'+t.award:'')+'　［'+badges.get(t)+'］';
 }).join('\n');
 const engagement=m.social?.engagement;
 const partner=m.partner&&person(s,m.partner)?.name;
 const growth=Object.entries(G.names).map(([k,n])=>'<tr><th>'+e(n)+'</th><td>'+m.b4Stats[k]+'</td><td>'+d.masters.stats[k]+'</td><td>'+s.stats[k]+'</td></tr>').join('');
 return main('mx-end',top(s)+'<article class="mx-page"><h1>'+e(title)+'　'+e(s.player.name)+'</h1>'+
   '<figure class="grad-picture"><div class="grad-print"><canvas data-scene="room"></canvas><canvas id="ms-photo" width="1600" height="704" role="img" aria-label="博士課程最後の集合写真"></canvas></div><figcaption><span>'+MX.labs[m.lab]+'</span>'+MX.grade(m.y)+'の三月、みんなと</figcaption></figure>'+
   '<h2>'+e(o.undecided?'進路未定エンド':'春からは '+sub+'へ')+'</h2><div class="mx-recollection"><p>'+nl(voice)+'</p></div>'+
   Graduation.assessmentHtml(Graduation.doctoralAssessment(s,presentations))+
   panels([['博士論文　'+(o.degree?'審査合格':'学位未取得'),(d.degree.title?'「'+d.degree.title+'」\n':'')+DDegree.summary(s)],['博士課程での発表　'+talks.length+'件　受賞 '+award+'件'+(invitations?'　招待講演 '+invitations+'件':''),talkHistory||'発表なし'],['研究生活の支援',Doctor.funding(s)],...(globalThis.MTA?.notes(s)||[]),...(partner?[engagement?.id===m.partner?['ふたりの約束',MX.date(engagement.w)+'　'+partner+'と婚約']:['大切な人',partner]]:[])])+
   '<details class="mx-item"><summary>これまでの論文　筆頭掲載 '+papersNow.length+'本　共著掲載 '+m.papers.filter(p=>!p.first&&p.status==='published').length+'本</summary>'+panels(papers(s))+'</details>'+
   '<h2>研究室で過ごした日々</h2><table class="grad-growth"><thead><tr><th>能力</th><th>卒業時</th><th>修士修了時</th><th>'+MX.grade(m.y)+'末</th></tr></thead><tbody>'+growth+'</tbody></table>'+
   notebookReply(s)+oldPhoto(s)+'<details class="mx-item"><summary>4回生の集合写真</summary>'+Graduation.photo(s,ui)+'</details>'+
   (ui.epilogue?.(s)||'')+
 '<div class="mx-flex">'+btn('go','notes','研究ノート')+btn('go','title','タイトルに戻る','go')+'</div></article>');
}
function readingCard(p,actions,m){
 const t=p?.literature?.trial;
 if(!t)return '';
 if(m?.done&&!t.reported)return '<aside class="mx-question"><strong>文献から生まれた問い</strong>'+e(t.question)+'<br>'+
   e(t.done?'図'+(t.figure+1)+'で確認済み。学会での報告は未実施。':t.target&&p.data.slice(t.from).some(d=>MScience.trialMatch(t,d))?'測定済み。解析は未完了。':'未検証。')+'</aside>';
 const status=t.reported?'学会で議論した問い':MEvents.readingOnSlides(p)?'発表資料に反映済み':t.done?'図を発表資料に反映しよう':'文献から生まれた問い';
 const progress=t.reported?MX.date(t.reported)+'に発表。':t.done?'図'+(t.figure+1)+'で確認済み。':
   t.target&&p.data.slice(t.from).some(d=>MScience.trialMatch(t,d))?'測定済み。次は解析しよう。':'';
 const update=actions&&t.done&&!t.reported&&!MEvents.readingOnSlides(p)&&
   (actions.find(a=>a.id==='sci:updateSlides'&&!a.disabled)||actions.find(a=>a.id==='sci:slides'&&!a.disabled));
 const late=update&&m.meetings.list.some(a=>a.project===m.active&&MEvents.updateTooLate(m,a));
 const action=late?btn('go','conference','来週の発表条件を確認する','reading-add'):
   update?btn('use',update.id,(p.slides?'発表資料を更新':'発表資料を作成')+'する（1週）','reading-add'):'';
 return '<aside class="mx-question"><strong>'+e(status)+'</strong>'+e(t.question)+'<br>'+e(t.plan+progress)+action+'</aside>';
}
function readingNotes(s,p,actions){
 const entries=p?.literature?.recent;
 const meeting=!MX.finished(s)&&s.m.meetings.list.find(a=>a.memo&&!a.memo.used&&(a.memo.project==null||a.memo.project===s.m.active));
 const memo=meeting?'<aside class="mx-question"><strong>聴講メモ　'+e(meeting.name)+'</strong>'+e(meeting.memo.question)+
   '<br>'+(meeting.memo.route==='paper'?'引用された論文を次の文献調査か研究で見直そう。':'質問者に教わった手法を次の研究で試そう。')+
   (meeting.memo.project!=null?'<br>次に聴講したとき、図や気になる点を持ち寄って相談できる。':'')+'</aside>':'';
 if(!entries?.length)return memo;
 const past=(p.literature.history||[]).map(t=>[MX.date(t.reported)+'　'+t.subject,t.question+'　図'+(t.figure+1)+'で検証し、学会で議論した。']);
 return memo+readingCard(p,actions,s.m)+(past.length?'<details class="mx-item"><summary>これまでの問いと発表</summary>'+panels(past)+'</details>':'')+'<details class="mx-item mx-reading"><summary>文献メモ　'+e(entries[0].purpose)+'・'+e(entries[0].subject)+'</summary>'+
   panels(entries.map(a=>[MX.date(a.week)+'　'+a.purpose+'・'+a.subject,a.text]))+'</details>';
}
function labNotebook(s){
 const rows=s.m.doc&&globalThis.Doctor?.labNotes?.(s);
 if(!rows?.length)return '';
 const count=MX.finished(s)?0:Object.values(s.m.doc.labRequests||{}).filter(r=>r.stage==='open').length;
 return '<details class="mx-item mx-lab-notes"'+(count?' open':'')+'><summary>後輩との研究・先生からの依頼'+
   (count?'　相談中 '+count+'件':'')+'</summary>'+panels(rows)+'</details>';
}
function notes(s,ui,page){
 const sections=[
  ['notes','研究・図',()=>questionCard(s)+readingNotes(s,s.m.projects[s.m.active])+labNotebook(s)+panels(MScience.summary(s))+projects(s)],
  ['notes-paper','論文',()=>panels(MPaper.summary(s))||'<p>まだ原稿はありません。手元の図を見比べて、伝えたいことを探してみよう。</p>'],
  ['notes-talk',s.m.doc?'発表・博論':'発表・修論',()=>panels(MEvents.summary(s))],
  ['notes-life','進路・生活',()=>lifeNotes(s)]];
 const current=sections.find(row=>row[0]===page)||sections[0];
 const tabs='<nav class="mx-index" aria-label="ノートの見出し">'+sections.map(([key,label])=>btn('go',key,label,current[0]===key?'selected':'')).join('')+'</nav>';
 return infoPanel(s,'研究ノート',tabs+current[2]()+(current[0]==='notes'?(s.m.doc?oldPhoto(s):'')+'<details class="mx-item"><summary>4回生の集合写真と卒業研究</summary>'+Graduation.photo(s,ui)+Views.notebook(s)+'</details>':''));
}
// Use the submitted figure, not the active project at graduation. A figure
// drawn or added to a different notebook in March is not thesis evidence.
function researchMemory(s){
 const m=s.m,t=m.thesis,ev=t.evidence||{};
 const ref=MEvents.defenseLead(m);
 const p=m.projects[ref?.project??t.project];
 const f=p?.figs[ref?.index??ev.index];
 const d=p?.data[f?.data];
 const joint=MSocial.collaborationMemory?.(s)||'';
 const friend=joint?'<div class="mx-recollection"><h3>一緒に書いた論文</h3><p>'+e(joint)+'</p></div>':'';
 if(!f||!d||!d.w||d.w>(t.sent??104))return friend;
 const prompt={
   current:'電流の向きまで変えてみたら、発熱の影響と区別できるだろうか。',
   strain:'歪みを戻したときも、同じ道をたどるだろうか。',
   pressure:'圧力を細かく変えたら、変化の始まりをもっと絞り込めるだろうか。',
   direction:'隣の方向にも同じバンドが続いているだろうか。',
   temperature:'同じ方向で温度の間隔を詰めたら、どこから違いが見えるだろうか。',
   sample:'あの二つの試料で、どこまで同じ結果と言えるだろう。',
   range:'測定レンジを固定したデータからは、どこまで言えるだろう。',
   field:'もう一つ、間の磁場で測ったらどうなるだろう。',
   confounded:'次は一つの条件だけを変えて、どれが効いたのか確かめたい。',
   structure:'結晶の作り方と回折図を一緒に残したノート、後輩にも見せておこう。',
   mixed:'違う方法で見た結果を、同じ条件で比べられたら何が分かるだろう。'
 };
 const theory=p.kind==='theory';
 const after=f.edits||f.ai?'描き直すたびに、どこを見てほしいかがはっきりしていった。':theory?'計算ノートに最初の式を書いた日には、この図が修論の中心になるとは思っていなかった。':'測った日には、この図を修論に使うなんて思っていなかった。';
 const thought=theory?(p.confirmed?'予言を確かめてくれた人たちに、この図をもう一度見せたい。':'近似を一つ外しても、この特徴は残るだろうか。'):prompt[ev.focus]||'次に確かめるなら、どんな条件で測ろう。';
 const title=ref?.edition?.name||f.title,lv=MEvents.thesisLevel(t,ref);
 const panel=ref?.edition?analyzedChart(p,ref.edition,ref.sourceIndices):plot(s,f);
 const memory='<div class="mx-recollection"><h3>修論を支えた一枚</h3><p>'+e(after+' '+thought)+'</p>'+
   '<details><summary>'+e(MX.date(d.w)+(theory?'の計算　':'の測定　')+title)+'</summary><div class="mx-figs"><figure>'+panel+'<figcaption>'+e(title)+
   (Number.isFinite(lv)?'　修論提出時 Lv.'+lv:'')+'</figcaption></figure></div></details></div>';
 return friend+memory;
}
function ending(s,ui){
 if(s.m.recoveryEnding)return main('mx-end',top(s)+'<article class="mx-page"><h1>春を待つ間に</h1>'+
 '<p>先生と話して、しばらく研究を休むことにした。机の引き出しにしまったノートには、次に確かめたいことが、まだ何行も残っている。</p>'+
 '<p>今はゆっくり休もう。続きを考えるのは、元気になってからでいい。</p>'+
 (ui.epilogue?.(s)||'')+
 '<div class="mx-flex">'+btn('go','notes','研究ノート')+btn('go','title','タイトルに戻る','go')+'</div></article>');
 if(s.m.doc)return doctoralEnding(s,ui);
 const m=s.m,c=m.career,t=m.thesis,phd=c.route==='phd';
 const success=m.completed,employed=!!c.noDegreeJob,personName=person(s,m.partner)?.name;
 const photo='<figure class="grad-picture"><div class="grad-print"><canvas data-scene="room"></canvas><canvas id="ms-photo" width="1600" height="704" role="img" aria-label="修士課程修了式の集合写真"></canvas></div><figcaption><span>'+MX.labs[m.lab]+'</span>修了の日、研究室のみんなと</figcaption></figure>';
 const achievements=panels([['修士論文　'+(t.submitted?'提出済み':'未提出'),(t.title||m.projects[m.active].title)+'　'+(t.presented?'発表済み':'未発表')],
 [success||employed?'進路':'来年度',MLife.careerRecord(m)],['奨学金',m.loan?(m.life?.paid>=24?'24回支給済み　':m.fundingStoppedAt<=104?'支給停止　':'')+(m.waiver||'審査なし'):'利用なし'],['GROW・学振DC1','GROW　'+m.grow+'　／　学振DC1　'+m.dc1],['発表・受賞',m.talks.map(v=>(v.y===0?'B4':'M'+(v.y||1))+'　'+(v.name||(v.international?'国際':'国内'))+'　'+v.title+(v.award?'　'+v.award:'')).join('\n')||'発表なし'],...papers(s),...(personName?[['大切な人',personName]]:[])]);
 const first=m.projects[0]?.figs.find(f=>f.key&&s.research.graphs?.some(g=>g.key===f.key));
 const firstTalk=m.talks.filter(v=>v.y>0).sort((a,b)=>a.w-b.w)[0];
 // A post-graduation run in a transferred student's B4 notebook is
 // measured by the former lab. Original B4 plots still belong to B4.
 const firstResult=m.projects.flatMap(p=>{
   const results=p.figs.filter(f=>!f.phase&&p.data[f.data]?.w>0).map(f=>({
     f,w:p.data[f.data].w,verb:p.kind==='theory'?'計算した':p.origin==='b4'&&m.lab!=='home'?'卒研の研究室から届いた':'測った'
   }));
   for(const f of p.experiments||[])if(f.w>0&&f.title)results.push({f,w:f.w,verb:'共同研究先から届いた'});
   return results;
 }).sort((a,b)=>a.w-b.w)[0];
 const milestone=firstTalk?'修士での最初の発表は「'+firstTalk.title+'」。':firstResult?'修士の研究ノートを開くと、'+MX.date(firstResult.w)+'に'+firstResult.verb+'「'+firstResult.f.title+'」が目に留まった。':t.title?'修論の表紙に「'+t.title+'」と自分の名前を並べた。':'';
 const initial=s.flags.initialStats||G.fresh(s.player,1).stats;
 const growth='<table class="grad-growth"><thead><tr><th>能力</th><th>配属時</th><th>卒業時</th><th>M1末</th><th>'+(success?'修了時':'M2末')+'</th></tr></thead><tbody>'+Object.entries(G.names).map(([k,n])=>'<tr><th>'+e(n)+'</th><td>'+initial[k]+'</td><td>'+m.b4Stats[k]+'</td><td>'+m.m1Stats[k]+'</td><td>'+s.stats[k]+'</td></tr>').join('')+'</tbody></table>';
 const memories='<h2>最初の一枚から</h2>'+Graduation.photo(s,ui)+(s.research.raw?.length?'<div class="mx-figs"><figure>'+Views.chart(Views.rawFigure(s.research.raw[0]))+'<figcaption>最初の測定　'+e(s.research.raw[0].label)+'</figcaption></figure></div>':'')+(first?'<div class="mx-figs"><figure>'+plot(s,first)+'<figcaption>'+e(first.title)+'</figcaption></figure></div>':'')+
 '<p>'+e([milestone,m.papers.some(p=>p.status==='published')?'論文が載った日、何度も自分の名前を確かめた。':'','自分の机の名札をはがすと、そこだけ、日焼けせずに白く残っていた。'].join(''))+'</p>'+
 growth;
 return main('mx-end',top(s)+'<article class="mx-page"><h1>'+(success?'修了おめでとう、'+e(s.player.name)+'！':employed?'修士号を取らずに就職':'M3ですね。来年こそ！')+'</h1>'+
 (success?photo:employed?'<p>この春、修士課程を離れる。研究室で身につけたことを、新しい職場でも生かそう。</p>':'<p>'+e(m.failed.join('・'))+'。先生と次の一年の予定を相談した。</p>')+
 '<h2>'+e(success?(phd?'博士後期課程へ':'春からは'+m.destination+'へ'):employed?'春からは'+m.destination+'へ':'3年間の記録')+'</h2>'+
 (success?(phd?'<p>「先生、あの続き、博士でやらせてください」<br>集合写真を撮ったあと、真新しいノートの一行目に、次に試したい条件を書いた。</p>':memories):'')+
 (MX.doctoralEligible(s)?(ui.doctoralBonus?.(m.lab)||'')+'<div class="doc-gate">'+btn('doctorate','','博士後期課程へ進む　D1 4月 第1週','go')+'</div>':'')+
 ((phd||!success)?'<details class="mx-item"><summary>配属からの成長を振り返る</summary>'+growth+'</details>':'')+
 (success?researchMemory(s):'')+
 Graduation.assessmentHtml(Graduation.masterAssessment(s))+
 achievements+
 (ui.epilogue?.(s)||'')+
 '<div class="mx-flex">'+btn('go','notes','研究ノート')+btn('go','title','タイトルに戻る','go')+'</div></article>');
}
function thesisIntro(s){
 const m=s.m,t=m.thesis;
 if(m.career.deferred)return '今年度の修了は見送り';
 const title=t.title?'「'+t.title+'」\n':'';
 if(t.submitted)return title+'修論は提出済み'+(t.sent?'　'+MX.date(t.sent):'');
 if(t.failed)return title+t.failed;
 const {due}=MEvents.deadlines(s);
 if(t.progress>=4)return title+'原稿完成　4 / 4　'+(m.w===due?'今週、':MX.date(due)+'に')+'自動で提出します。';
 return title+'修論の進捗　'+t.progress+' / 4　提出期限 '+MX.date(due);
}
function thesisPlan(s){
 if(s.m.doc)return doctoratePlan(s);
 const m=s.m,t=m.thesis;
 if(m.career.deferred)return '<div class="mx-thesis-plan"><h3>来年度の施設実験</h3><p>'+e(MEvents.thesisHint(s))+'</p><div class="mx-flex">'+btn('go','career',m.career.beamDraft?'計画を確認する':m.career.beamPair?'申請書を書く':m.career.nextRun?'比較条件を決める':'先生と相談する')+btn('go','analysis','解析・文献へ')+'</div></div>';
 if(t.submitted||t.progress>=4||t.failed)return '';
 const groups=[...MScience.thesisGroups(s,t.projects)].map(([i,figs])=>({project:m.projects[i],figs}));
 const count=groups.reduce((n,r)=>n+r.figs.length,0),enough=count>=2;
 const list=count?'<details class="mx-item"><summary>'+(t.projects?'選んだ主題の図':'修論に使える図')+'　'+count+'枚</summary>'+
   groups.map(r=>'<strong>'+e(r.project.title)+'</strong><ol>'+r.figs.map(f=>'<li>'+e(f.title)+'　Lv.'+e(f.lv)+'</li>').join('')+'</ol>').join('')+'</details>':'';
 const links=(!enough?'<div class="mx-flex">'+btn('go','research',m.lab==='theory'?'計算へ':'実験へ')+btn('go','analysis','解析・文献へ')+'</div>':'');
 return '<div class="mx-thesis-plan"><h3>'+MEvents.thesisFigureLabel(m)+'</h3><div class="mx-sheetmarks">'+[0,1].map(i=>'<i class="'+(i<count?'ready':'')+'"></i>').join('')+'</div><p>'+e(MEvents.thesisHint(s))+'</p>'+links+'</div>'+list;
}
// Link to the existing response actions. Ordinary measurements stay separate
// and cannot accidentally spend a week on the wrong specimen or precision.
function reviewExperiments(s,all){
 const m=s.m;
 return m.papers.map((p,j)=>{
   if(!awaitingExperiment(p))return '';
   const i=p.project,t=m.projects[i],focused=MPaper.revision(m,i)===p;
   const action=all.find(a=>focused?['measure','request','waiting','reuse'].some(k=>a.id==='paper:'+k+':'+i):
     a.id==='paper:switchReview:'+i+':'+j);
   if(!t||!action)return '';
   const local=action.id.startsWith('paper:measure:');
   let note='',button='';
   if(p.kind==='arpes'){
     const review=MPaper.beamReviews(m,i).find(r=>r.paper===p);
     const cuts=MBeam.directions.flatMap(axis=>{
       const temps=review?.temperatures(axis);
       return temps?.length?[axis+' '+temps.join('・')+' K']:[];
     });
     note=(MBeam.named(t)?.name||t.title)+'　'+(cuts.length?'査読対応可\n'+cuts.join(' ／ '):'原稿と異なる方向か温度で測定');
     if(action.id.startsWith('paper:reuse:'))note+='\n'+action.desc.replace(p.journal+'「'+p.title+'」　','');
     else if(focused)note+='\n'+action.label+'。'+(m.beamRequest!=null&&m.beamRequest!==i?'次の施設実験では別の試料を優先します。':'');
   }else if(p.arrives||m.lab!=='home'&&i===0){
     note='卒研の研究室で追加実験　'+MPaper.requestTiming(m,p.arrives);
   }else{
     const plan=MPaper.reviewSettings(t,p);
     note=[plan.label,...plan.facts].join('・')+'　'+(plan.pending?'残り':'所要')+plan.weeks+'週';
     if(focused&&all.some(a=>a.id.startsWith('paper:useData:'+i+':'))){
       note+='\n条件に合う測定があります。再測定せずに選べます。';
       if(action.disabled)button=btn('go','paper','手元のデータを選ぶ','go');
     }
     if(action.disabled)note+='\n'+action.disabled;
   }
   if(!action.disabled)button=local?btn('go','research:measure:'+i,(p.accumulating?'積算の後半へ':'再測定の条件を確認'),'go'):
     btn('use',action.id,e(action.label)+(action.free?'':'（1週）'),'go');
   return '<section class="mx-measure-review mx-review-request"><div><strong>査読対応　'+e(p.journal)+'「'+e(p.title)+'」</strong>'+
     '<div class="mx-condition">'+nl(note)+'</div></div>'+button+'</section>';
 }).join('');
}
function reviewerMeasurement(s,id,from='paper'){
 const plan=MPaper.measurementPlan(s,id);
 if(!plan)return '';
 const i=Number(id.split(':')[2]),paper=MPaper.revision(s.m,i);
 const matches=MPaper.actions(s).filter(a=>a.id.startsWith('paper:useData:'+i+':'));
 const choice=matches.length?'<div class="mx-measure-review"><strong>査読者が求めていた条件のデータがあるね。どれを使おうか？</strong>'+
   matches.map(a=>option(a)).join('')+'</div>':'';
 const caption=plan.pending?'前半と同じ条件で積算を仕上げる。':paper.comment?'査読者「'+nl(paper.comment)+'」':'元の図と比較できる条件で測定する。';
 return labPanel('査読の追加実験','<h3>'+e(plan.label)+'</h3><p class="mx-lead">'+e(paper.journal)+'「'+e(paper.title)+'」<br>'+
  caption+'</p>'+choice+
  '<div class="mx-measure-review"><strong>'+e(plan.facts.join('・'))+'</strong><span>'+(plan.pending?'後半　残り':'所要 ')+plan.weeks+'週</span>'+
  btn('use',id,plan.pending?'この条件で測定を続ける':choice?'改めて測定する':'この条件で測定する','go')+
  (choice?btn('go',from,'後で決める'):'')+'</div>',from);
}
function measurementSummary(plan){
 if(!plan)return '<p>測定条件を選び直そう。</p>';
 const status=plan.pending?'前半完了':plan.retry?'再実験':plan.count?'✓ 測定済み':plan.gridNote?'この設定は未測定':'未測定';
 const confirm=plan.pending?'測定を続ける':plan.retry?'1週で測り直す':plan.count?'もう一度測定する':'測定する';
 const note=plan.disabled||plan.followup||plan.advice||'';
 return '<div class="measure-summary"><div class="measure-summary-data"><div class="measure-rate"><span>成功率</span><strong>'+Research.chanceBand(plan.rate,plan.certain)+'</strong>'+
  '<small>'+(plan.pending?'残り':'所要 ')+plan.weeks+'週</small><b class="'+(plan.count?'measure-complete':'measure-new')+'">'+status+'</b></div>'+
  (plan.pending?'<div class="research-choice-facts"><span>'+e(plan.label)+'</span></div>':'')+
  (note?'<small class="'+(plan.disabled?'availability':'research-choice-note')+'">'+e(note)+'</small>':'')+
  (plan.gridNote?'<div class="research-choice-note">'+e(plan.gridNote)+'</div>':'')+
  (plan.reviewNote?'<div class="research-choice-note">'+e(plan.reviewNote)+'</div>':'')+
  '</div></div><div class="actions measure-commit">'+backButton('lab')+button('mx-measure',confirm,'btn primary','',!!plan.disabled)+'</div>';
}
function measurementForm(s){
 const setup=MScience.measurementSetup(s);
 if(!setup)return '';
 const plan=MScience.measurementPlan(s,setup.defaults);
 const tip=measurementTip(s);
 const memo=(globalThis.LabSeminar?.tips(s)||[]).map((next,i)=>
   '<aside class="mx-probe-hint"><span>ゼミで選んだ条件　'+e(next.preset)+'</span>'+
   btn('probe',i?'seminar:'+i:'seminar','条件をセット','mx-probe-set')+'</aside>').join('');
 const guide=tip?'<aside class="mx-probe-hint"><span>'+e(tip.preset?'おすすめ　'+tip.preset:tip.text)+'</span>'+
   (tip.config?btn('probe','apply','条件をセット','mx-probe-set'):'')+'</aside>':'';
 const controls=setup.controls.map(field=>Views.measurementControl(field,setup.defaults[field.key])).join('');
 return '<section id="mx-measurement" aria-label="実験条件"><h3>'+(plan.pending?'NMR測定　積算の後半':({piezo:'歪みを変えて磁化を測る',splitting:'磁場を変えてスペクトルを測る',current:'電流を変えてスペクトルを測る',pressure:'圧力を変えて抵抗を測る'})[s.m.projects[s.m.active].key]||'測定条件')+'</h3>'+
   memo+guide+(controls?'<div class="measure-grid">'+controls+'</div>':'')+
   '<div id="mx-measure-summary" aria-live="polite" aria-atomic="true">'+measurementSummary(plan,!!s.m.doc)+'</div></section>';
}
function lifePage(s,page){
 if(page==='rest:bag')return infoPanel(s,'持ち物','<h3>持っているもの</h3>'+Views.bag(s));
 const [title,pattern]={
  'rest:work':['バイト',/^life:work:/],
  'rest:break':['休養',/^base:/]
 }[page];
 const opts=MX.actions(s).filter(a=>pattern.test(a.id));
 const choices=opts.length?'<div class="mx-options">'+opts.map(o=>option(o)).join('')+'</div>':'';
 return panel(title,choices,'rest');
}
function questionCard(s,activeOnly=false){
 const doc=s.m.doc;
 if(!doc||activeOnly&&s.m.y>5)return '';
 const card=(r,title,note)=>{
   if(!r||activeOnly&&!['started','analyze'].includes(r.stage))return '';
   const text=note(s);
   return text?'<aside class="mx-question"><strong>'+e(title)+'</strong>'+e(text)+'</aside>':'';
 };
 return card(doc.paperFollow,'論文の、その先',Doctor.paperNote)+
   card(doc.question,doc.question?.stage==='done'?'後輩と比べた図':'二人の実験ノート',Doctor.questionNote);
}
function researchStyle(s,page,p){
 if(page!=='research'&&page!=='analysis')return '';
 const info=MScience.styleInfo(s,page);
 if(!info)return '';
 const lined=page==='research'&&p.pending;
 const extra=lined?'積算中の条件はそのまま。次の作業から適用。':
   page==='research'?[p.tips?.measure?'先輩の助言あり':'',Research.readingIdeas(p).includes('measure')?'文献のヒントあり':'',
      MSocial.jointBonus?.(s,p)?'先生と共同測定':''].filter(Boolean).join('　'):'';
 return Views.researchApproach({action:'mx-style',...info,extra});
}
// The draft selected for writing can differ from the active experiment.
function submissionDraft(m,submission){
 const index=Number(submission.id.split(':')[2]);
 return MPaper.manuscript(m,index);
}
function predictionTiming(s,due){
 const m=s.m;
 const future=(m.meetings?.list||[]).filter(v=>v.day>m.w&&v.day<=MX.limit(m)).sort((a,b)=>a.day-b.day);
 const next=future.find(v=>['present','listen'].includes(v.status))||
   future.find(v=>v.status==='open'&&v.invite>=m.w);
 if(!next)return '';
 const label=next.name+(next.status==='open'?'（未申込）':next.status==='listen'?'（聴講）':'（発表予定）');
 const left=next.day-due;
 const timing=left>0?'報告から'+label+'まで'+left+'週。':
   left<0?'報告は'+label+'の'+(-left)+'週後です。':label+'と報告は同じ週です。';
 return timing+(next.fixed&&next.status==='present'?'この発表は申込時の資料を使います。':'');
}
function predictionBenefit(s,draft){
 const preview=MPaper.predictionOptions(s,draft);
 if(!preview)return '';
 const {level,added,reading}=preview;
 const before='今の能力と原稿で実証に成功すると、論文はLv.'+draft.lv+' → Lv.'+level+'。';
 if(added.length)return before+added.join('・')+'にも投稿できます。';
 if(reading.length){
   const gap=reading[0].gap;
   return before+reading.filter(v=>v.gap===gap).map(v=>v.name).join('・')+'には文献読解力があと'+gap+'必要です。';
 }
 return before+'選べる投稿先は変わりません。';
}
// Submission locks the byline and score. The player can also submit a
// manuscript from a notebook that is not currently active.
function predictionNotice(s,draft){
 const m=s.m,p=m.projects[draft.project];
 if(p?.kind!=='theory'||!TheoryData.topics[p.key]?.initial)return '';
 const r=p.request;
 const box=(head,...lines)=>'<aside class="th-paper-note"><strong>'+e(head)+'</strong>'+lines.filter(Boolean).map(text=>'<p>'+e(text)+'</p>').join('')+'</aside>';
 const previous=draft.previousOnly?draft.coauthors:!draft.coauthors?.length?MTheory.previousAuthors(m,draft):[];
 if(draft.confirmation&&(draft.confirmation.viaComparison||draft.confirmation.week===p.reference?.week)){
   const note=r?.replication?(!r.result?'別試料の追試は報告まであと'+Math.max(0,r.due-m.w)+'週です。':
     r.result==='confirmed'?'別試料の追試でも同じ結果が得られました。':'別試料の追試では未確認です。'):'';
   const source=draft.confirmation.viaComparison?'前回の測定点を使った比較図で実証を反映しました。':'前回の実証結果を本文に引用しました。';
   const add=r?.replication&&r.result==='confirmed'&&!draft.sent&&
     !draft.figures?.some(f=>p.experiments[p.overlays[f.overlay]?.expId]?.replication);
   const guide=add?'今回の追試も引用するには、追試と計算の比較図を作り、推敲で選びます。選んだ図に応じて共著者を確認できます。':'';
   return box('実験で予言を確認　実証＋2',source+(draft.coauthors?.length?'共著者　'+draft.coauthors.join('、')+'。':''),note,guide,'追試の実証による再加点はありません。');
 }
 if(draft.coauthors?.length&&!previous.length)return box('実験で予言を確認　実証＋2','共著者　'+draft.coauthors.join('、')+'。実証の加点は表示中の評価に反映済みです。');
 const negative=previous.length&&draft.figures?.some(f=>p.experiments[p.overlays[f.overlay]?.expId]?.ok===false);
 const credit=previous.length?'実験データを使った比較図の共著者　'+previous.join('、')+'。'+(negative?'予言を確認できなかった測定にも協力者を記載しました。':'前回の実証による再加点はありません。'):'';
 if(draft.sent){
   if(p.confirmed)return box('初回投稿のあとに実証',credit,'このまま別誌に出す場合、実証の加点と共著者の追加はありません。推敲して実証結果を反映できます。');
   return credit?box('実験と比較',credit):'';
 }
 if(!credit&&p.doctoralContinuation&&(r?.result==='confirmed'||!r&&p.reference?.result==='confirmed'))
   return box('実験で予言を確認','この実証結果は別の論文で使いました。この原稿にも測定点を載せる場合は、比較図を選ぶと実験協力者が共著に加わります。');
 if(r?.result==='confirmed'||!r&&p.reference?.result==='confirmed'&&!credit)
   return box('実験で予言を確認',credit||'この原稿には前回の実験との比較図がありません。初めて使う実証結果は、比較図を載せると評価に反映されます。');
 if(!r){
   if(MTheory.afterStudy(m))return box(credit?'前回の実験と比較':'理論だけで投稿できます',credit,'今から実験を頼んでも、結果が届くのは年度末を過ぎてからです。この原稿には今回の実証を反映できません。');
   if(credit)return box('前回の実験と比較',credit,'このまま投稿できます。別試料での追試に成功すると、投稿前の原稿に実証＋2が付きます。');
   const possible=MX.actions(s).some(a=>a.id==='theory:request'&&!a.disabled)&&m.active===draft.project;
   return box('理論だけで投稿できます',possible?'実験で確かめるなら、投稿前に「交流」から実験を依頼しましょう。実証に成功すると＋2で、共同研究先のメンバーも共著者になります。':
    '実証を目指すなら、投稿前にこのテーマの研究ノートで実験を依頼する条件を確認しましょう。');
 }
 if(r.result)return credit?box(r.replication?'別試料の追試では未確認':'実験では予言を確認できませんでした',credit,'実証の加点はありません。このまま投稿できます。'):
   box('実験では予言を確認できませんでした','実証の加点はありません。計算結果だけで投稿できます。');
 const end=MTheory.afterStudy(m,r.due);
 if(end)return box('実験結果は'+end+'に研究室へ届く予定です',credit,'今回の実証による加点はありません。今の結果で投稿できます。');
 const left=Math.max(0,r.due-m.w);
 const due=MTheory.reportDate(m,r.due);
 const last=MX.limit(m),late=r.due>last||r.due===last&&MEvents.blocked(s,r.due);
 return box((MX.labs[r.lab]||'共同研究先')+'からの報告まであと'+left+'週　'+due,
   credit,credit?'今投稿すると、追試の実証＋2は付きません。':'今投稿すると、この論文に実証＋2と共著者は追加されません。',
   late?'報告を待つと、今の課程での投稿には間に合いません。':predictionBenefit(s,draft),
   predictionTiming(s,r.due)+(r.due===last&&!late?'報告は今の課程の最終週です。':''));
}
function journalMenu(s,journals){
 const draft=submissionDraft(s.m,journals[0]);
 const timing=s.m.doc&&DDegree.submissionAdvice(s,draft);
 const intro='「'+draft.title+'」　論文 Lv.'+draft.lv;
 const note=draft.status==='rejected'?'前の投稿先で掲載が見送られた。別の雑誌を選ぼう。':MPaper.stageLabel(draft);
 const choices=journals.map(a=>{
   const j=MPaper.journals[Number(a.id.split(':')[3])];
   return option({...a,desc:'投稿条件 Lv.'+j[1]+'　文献読解力 '+MPaper.readingFor(j)+(a.desc?'　'+a.desc:'')},'use',true);
 }).join('');
 return labPanel('投稿先を選ぶ','<p class="mx-lead">'+e(intro)+'　<span class="journal-reading">文献読解力 '+e(s.stats.read)+'</span></p>'+Views.levelReason(MPaper.levelReason(draft))+(note?'<p>'+note+'</p>':'')+
   predictionNotice(s,draft)+(timing?'<aside class="mx-question"><strong>博論の提出まで</strong>'+e(timing)+'</aside>':'')+
   '<div class="option-list">'+choices+'</div>','paper');
}
function journalButton(m,opts,journals){
 const draft=journals.length&&submissionDraft(m,journals[0]);
 const request=draft&&m.projects[draft.project]?.kind==='theory'&&m.projects[draft.project].request;
 const pending=request&&!request.result&&!draft.sent;
 const end=pending&&MTheory.afterStudy(m,request.due);
 if(!draft&&!opts.some(a=>a.id.startsWith('paper:write:')))return '';
 return labOption('go','paper:journals','<strong>投稿先を選ぶ</strong>'+
   (draft?'<span>'+e(draft.title)+'　論文 Lv.'+draft.lv+(draft.status==='draft'?'　未投稿':'')+(end?'　実験結果は'+end:pending?'　実験結果まであと'+Math.max(0,request.due-m.w)+'週':'')+'</span>':'<small>先に原稿を書き上げよう。</small>'),!draft);
}
function cancellationImpact(a,today=false){
 if(a.status!=='present')return '聴講の取消では週を消費せず、能力や親密度も下がりません。';
 const impact='発表力・体力・研究室メンバーとの親密度が下がります。';
 if(today)return '出発すると当日取り下げとなり、'+impact+
   (a.invited?'助教への応募ができなくなり、大学・研究機関の内定も取り消されます。':'');
 return '事前の取り下げでも'+impact+'影響は当日より小さく、取消だけでは週を消費しません。'+
   (a.invited?'公募や内定に影響はありません。':'');
}
function cancelMeeting(a,item,summary){
 return '<details class="meeting-cancel"><summary>'+e(summary||(a.invited?'講演の辞退':'参加の取り消し'))+'</summary>'+
   '<p>'+e(item.desc)+'</p><p>'+e(cancellationImpact(a))+'</p>'+button('mx-use',e(item.label),'meeting-confirm',item.id,!!item.disabled)+'</details>';
}
function slideLabel(m){
 const fixed=MEvents.fixedStatus(m,MEvents.bookedTalks(m)[0]);
 return fixed?(fixed.status==='期限切れ'?'発表予定を確認':'本番 Lv.'+fixed.level):'資料 Lv.'+m.slides;
}
function bookedPanel(m,a){
 const v=MEvents.fixedStatus(m,a),expired=v.status==='期限切れ';
 const name=MX.date(a.day)+'　'+a.name;
 const figures=v.figures.map((name,i)=>'<p><span>'+(i?'収録図':'申込時の主図')+'</span>'+e(name)+'</p>').join('');
 const note=expired?'発表日には前回の発表から1年以上経つため、この資料では発表できません。':
   '申込時の資料で発表します。通常資料を更新しても、この発表には反映されません。';
 return '<section class="deck-status booked-edition" aria-label="'+e(name)+'で使う資料"><p><span>'+e(name)+'</span>'+e(v.status)+'</p>'+
   '<header><strong>'+e(v.label)+'　Lv.'+e(v.level)+'</strong><b class="'+(expired?'needs-update':'')+'">'+
   (expired?'発表不可':'更新不要')+'</b></header>'+figures+'<p class="'+(expired?'deck-alert':'deck-last')+'">'+note+'</p></section>';
}
function slidePanel(s,bookings){
 const m=s.m,p=m.projects[m.active],slot=bookings.find(a=>!a.fixed);
 const v=MEvents.slideStatus(m,m.active,bookings.find(a=>!a.fixed&&a.project===m.active));
 const session=MEvents.sessionPlan(s);
 const list=(name,items)=>{
   if(!items.length)return '';
   return '<details><summary>'+name+' '+items.length+'枚</summary><ul>'+
     items.map(x=>'<li>'+(x.overlay?'比較図':'図'+(x.i+1))+'　'+e(MOverlay.displayReference(s,x.title,p))+(x.added?'':'（更新）')+'</li>').join('')+'</ul></details>';
 };
 const previousMH=p.slideFocus?.edition;
 const temperatures=previousMH?.kind==='mh'&&MMagnetic.change(previousMH,MMagnetic.edition(p,p.figs[p.slideFocus.index]));
 const pending=v.pending.length||v.unverified||temperatures;
 const expired=slot&&MEvents.expiredTalk(m,slot);
 const update=expired&&!MEvents.updateTooLate(m,slot)&&slot.project===m.active?slot.name+'の本番には、同じ内容の発表から1年以上が経ちます。'+
   (slot.invited?'この資料での発表は見送りになります。':
     (pending&&slot.project===m.active?'未反映の成果を加えて、前週までに資料を更新しましょう。':'前週までに新しい結果を加えるか、再解析して資料を更新しましょう。')+
     '未更新のまま当日を迎えると当日取り下げ扱いです。事前に取り下げると影響は半分です。'):'';
 const previous=v.last?'<p class="deck-last">'+e(v.audience)+'の前回発表　'+e(v.last.name)+'　'+
     (v.sameLead?'前回と同じ主図':v.lead?'異なる主図':'')+(v.repeat?(expired&&slot.project===m.active?'　新しい成果が必要':'　同じ研究成果で再発表（賞の対象外）'):'')+'</p>':'';
 const note=slot&&slot.project!==m.active&&!m.projects[slot.project].figs.length?
   '「解析・文献」で「'+m.projects[slot.project].title+'」の図を作ろう。':'';
 const next=v.next&&v.next!==v.lead?'<p><span>次の主図候補</span>'+e(MOverlay.displayReference(s,v.next,p))+'</p>':'';
 const summary=!v.lead?'未作成':expired&&slot.project===m.active?'新しい成果が必要':pending?'資料の更新待ち':'反映済み';
 return '<section class="deck-status" aria-label="発表資料の確認">'+
  '<header><strong>'+e(p.title)+'</strong><b class="'+(!v.lead||pending?'needs-update':'')+'">'+summary+'</b></header>'+
  '<p><span>現在の主図</span>'+e(MOverlay.displayReference(s,v.lead,p)||'まだ資料がありません')+'</p>'+
  (v.audiences?'<p class="deck-last">'+e(v.audiences)+'</p>':'')+previous+next+
  (v.last&&!v.added.length?'<p class="deck-last">前回発表からの追加図はありません。</p>':list('前回発表後に追加した図',v.added))+
  (temperatures?'<p class="deck-alert">'+e(temperatures)+'</p>':'')+list('資料に未反映の図',v.pending)+(v.unverified?'<p>追加検証の結果が未反映です。</p>':'')+
  (v.forecast&&(!bookings.some(a=>a.fixed&&a.project===m.active)||bookings.some(a=>!a.fixed&&a.project===m.active))?'<p class="deck-forecast"><strong>更新の見通し'+(v.last||v.audiences?'（'+e(v.audience)+'）':'')+'</strong> '+e(v.forecast)+'</p>':'')+
  (update?'<p class="deck-alert">'+e(update)+'</p>':'')+
  (note?'<p class="deck-alert">'+e(note)+'</p>':'')+
  (session?'<p class="deck-alert">'+e(session.text)+'</p>':'')+'</section>';
}
function graduatePresentations(s,ui,list,partner){
 const m=s.m,agenda=m.meetings.list;
 const seminar=[],talk=[],scheduled=[],bookedDecks=new Map();
 for(const item of list){
   if(item.deckFor!=null){
     if(!bookedDecks.has(item.deckFor))bookedDecks.set(item.deckFor,[]);
     bookedDecks.get(item.deckFor).push(item);
   }else if(item.id==='event:seminar'||item.id==='campusLife:lecture')seminar.push(item);
   else if(item.id.startsWith('event:cancel:')){
     const day=Number(item.id.split(':')[2]),event=agenda.find(a=>a.day===day&&['present','listen'].includes(a.status));
     if(event)scheduled.push({event,item});
   }else if(item.id==='event:reserve')talk.unshift(item);
   else talk.push(item);
 }
 if(partner)talk.push(partner);
 // Reuse the booking's confirmation step and free cancellation command.
 const urgent=scheduled.filter(({event:a})=>MEvents.updateTooLate(m,a)||beamConflict(s,a));
 const warnings=urgent.map(({event:a,item})=>{
   const conflict=beamConflict(s,a),late=MEvents.updateTooLate(m,a),ready=MEvents.ready(m,a);
   const caution=!late?'':(m.projects[a.project]?.figs.length?'この更新では来週の発表条件を満たせません。':'今週中に作図と資料作成の両方を終えることはできません。')+
     (ready?'現在の資料のまま発表できます。':a.invited?'今週中に世話人に連絡しましょう。':'このままでは当日取り下げになります。');
   const beam=!conflict||late&&!ready?'':a.status==='listen'?'出張を選ぶと聴講は取り消しになります。':
     (ready?'学会に行くなら、今週は発表練習ができます。':'')+(a.day===m.w+1?'来週、出張を確定すると当日取り下げになります。':'来週の出張確認で、どちらに行くか選べます。');
   const label=a.status==='listen'?'今週中に聴講を取り消す':a.invited?'今週中に講演を辞退する':'今週中に取り下げる';
   return '<aside class="deck-status"><strong>'+e(MX.date(a.day)+'　'+a.name)+'</strong><p class="deck-alert">'+
     e(conflict+beam+caution)+'</p>'+(late&&ready&&!conflict?'':cancelMeeting(a,item,label))+'</aside>';
 }).join('');
 const choices=rows=>'<div class="option-list">'+rows.map(o=>{
   const id=o.deckFor??m.active;
   if(/^sci:(selectLead|slides|updateSlides)(:|$)/.test(o.id))
     o={...o,desc:MOverlay.displayReference(s,o.desc,m.projects[id])};
   if(/^sci:(slides|updateSlides)(:|$)/.test(o.id)&&!o.disabled&&urgent.some(({event:a})=>a.project===id&&MEvents.updateTooLate(m,a)))
     return '<details class="meeting-cancel"><summary>次回用に資料を更新する（来週の発表条件は満たせません）</summary>'+
       option({...o,desc:o.desc+'　更新すると1週進みます。'},'use',true)+'</details>';
   return option(o,'use',true);
 }).join('')+'</div>';
 const reserved=[...bookedDecks].map(([i,items])=>{
   const p=m.projects[i],a=items[0],v=MEvents.slideStatus(m,i);
   const deadline=agenda.find(e=>e.status==='present'&&e.project===i&&!e.fixed&&e.day===a.day);
   const renewal=deadline&&MEvents.expiredTalk(m,deadline);
   const status=renewal?'新しい成果が必要':v.lead?'資料 Lv.'+p.slides:'未作成';
   const hint=renewal&&!MEvents.updateTooLate(m,deadline)?'<p class="deck-alert">前の発表から1年以上経つため、前週までに新しい結果を加えよう。'+(deadline.invited?'':'未更新のままだと当日取り下げ扱いになります。')+'</p>':'';
   return '<section class="deck-status"><p><span>'+e(MX.date(a.day))+'　'+e(a.meeting)+'</span>申込済み</p>'+
     '<header><strong>'+e(p.title)+'</strong><b class="'+(v.lead&&!renewal?'':'needs-update')+'">'+status+'</b></header>'+
     (v.lead?'<p><span>現在の主図</span>'+e(MOverlay.displayReference(s,v.lead,p))+'</p>':'')+hint+
     (v.forecast?'<p class="deck-forecast"><strong>更新の見通し'+(v.last||v.audiences?'（'+e(v.audience)+'）':'')+'</strong> '+e(v.forecast)+'</p>':'')+choices(items)+'</section>';
 }).join('');
 const meetings=scheduled.sort((a,b)=>a.event.day-b.event.day).map(({event:a,item})=>{
   const speaking=a.status==='present';
   const status=!speaking?'':MEvents.expiredTalk(m,a)?'新しい成果が必要':!MEvents.ready(m,a)?'発表資料の準備が必要':
     a.fixed?MEvents.fixedStatus(m,a).label+' Lv.'+a.fixed.slides+'（更新不要）':'発表資料あり';
   const action=cancelMeeting(a,item);
   return Hub.meetingCard(e,{date:MX.date(a.day),name:a.name,role:a.invited?'招待講演':speaking?'発表':'聴講',
     topic:speaking?(a.fixed?.title||m.projects[a.project]?.title):'',status,action});
 }).join('')||'<p class="meetings-empty">参加予定の会議はありません。</p>';
 const upcoming=agenda.filter(a=>a.status==='open'&&!a.invited&&a.invite>=m.w&&a.invite<=MX.limit(m))
   .sort((a,b)=>a.invite-b.invite).map(a=>'<li><span>'+e(MX.date(a.invite))+'</span><strong>'+e(a.name)+
     '</strong><small>開催　'+e(MX.date(a.day))+'</small></li>').join('');
 const invitations=upcoming?'<details class="meeting-dates"><summary>今後の申込日</summary><ul>'+upcoming+'</ul></details>':'';
 const bookings=MEvents.bookedTalks(m);
 const fixed=bookings.filter(a=>a.fixed).map(a=>bookedPanel(m,a)).join('');
 const heading=fixed?'<h3>編集中の通常資料　'+(m.slides?'Lv.'+m.slides:'未作成')+'</h3>':reserved?'<h3>研究中のテーマ</h3>':'';
 return Hub.presentationMenu(ui,{slides:m.slides,talkNote:slideLabel(m),lecture:seminar.some(o=>o.id==='campusLife:lecture'),
   talk:warnings+fixed+reserved+heading+slidePanel(s,bookings)+choices(talk),seminar:choices(seminar),count:scheduled.length,meetings:meetings+invitations});
}
const themeChoice=o=>o.id==='theory:invite'||o.id.startsWith('sci:open:')||o.id==='sci:new';
function doctoralChecklist(desk){
 const {main,pub,publishedPicks}=desk.requirements;
 const item=(text,ok,tip)=>'<li><span>'+text+'</span><b class="'+(ok?'met':'open')+'">'+(ok?'達成':tip)+'</b></li>';
 const next=main.length?'':desk.fresh?'新規成果を含み、投稿できる原稿が'+desk.fresh+'本あります。':
   '博士で得た新しい成果を原稿の図に含め、筆頭で投稿しよう。';
 const advice=pub.length&&!publishedPicks.length?desk.publicationNote:'';
 return '<section class="degree-check" aria-label="博士論文の論文要件"><h3>博士論文に必要な筆頭論文</h3><ul>'+
   item('博士の新規成果を投稿',main.length,'未達成')+
   item('博士課程で掲載',pub.length,'未掲載')+
   item('掲載済みの公表論文を選択',publishedPicks.length,'未選択')+'</ul>'+
   (next||advice?'<p>'+e(next+advice)+'</p>':'')+
   (desk.title?'<p class="desk-active">執筆対象　<strong>'+e(desk.title)+'</strong><br>'+e(desk.status)+'</p>':'')+
   '</section>';
}
function menu(s,ui,page){
 const m=s.m,all=MX.actions(s);
 const journals=all.filter(a=>a.id.startsWith('paper:submit:'));
 if(page==='paper:journals'){
   if(journals.length)return journalMenu(s,journals);
   page='paper';
 }
 const g=groupNames[page];
 const form=page==='research'&&m.projects[m.active].kind==='theory'?MTheory.form(s):page==='research'&&all.some(a=>a.id==='sci:measure')?measurementForm(s):'';
 const jobs=page==='analysis'?all.filter(a=>a.id.startsWith('doc:lab:')):[];
 const requests=page==='research'?reviewExperiments(s,all):jobs.length?'<section class="mx-lab-requests"><h3>引き受けた相談</h3><div class="mx-options">'+
   jobs.map(o=>option(o)).join('')+'</div></section>':'';
 const category=a=>['sci:slides','sci:updateSlides','sci:selectLead'].includes(a.id)?'conference':a.group;
 const onPage=a=>category(a)===page||(page==='analysis'&&themeChoice(a));
 const opts=all.filter(a=>onPage(a)&&!a.id.startsWith('theory:run:')&&!jobs.includes(a)&&!journals.includes(a)&&!(form&&/^sci:(measure|repeat|mag|resist|t1|spectrum|fine|field|pressure)$/.test(a.id))),p=m.projects[m.active];
 if(g){
  const mod=({research:MScience,analysis:MScience,paper:MPaper,conference:MEvents,thesis:MEvents,career:MLife,social:MSocial})[page];
  const help=page==='career'?lifeSummary(s):mod.summary(s);
  const progress=page==='career'&&!m.doc&&MLife.waiverProgress(s);
  const chart=page==='thesis'?thesisPlan(s):'';
  const intro=['analysis','research'].includes(page)?p.title+'　／　データ '+p.data.length+'　図 '+p.figs.length+(p.material44?'\n'+MBeam.progress(p,s):''):page==='thesis'&&!m.doc?thesisIntro(s):page==='paper'?paperQueue(m).detail:'';
  const budget=MEvents.thesisBudget(s);
  const timer=m.career.noDegreeJob||m.career.deferred?null:budget;
  const task=p.nextExperiment;
  const hint=task&&!task.done&&['research','analysis'].includes(page)?
    '<aside class="mx-question"><strong>'+e(task.event)+'で出た問い</strong>'+e(task.plan)+'</aside>':'';
  const lab=labPages.includes(page),research=page==='analysis'||page==='research';
  const title=page==='research'&&m.lab==='theory'?'計算':page==='thesis'&&m.doc?'博士論文':g[0];
  const list=opts.map(o=>o.id==='event:write'&&o.disabled&&MScience.thesisFigures(s).length<2?{...o,disabled:m.career.deferred?'今年度の施設実験は終了。来年度の測定計画は「進路・申請」で確認できる。':m.lab==='theory'?MEvents.thesisHint(s):'修士で異なる条件を測定・解析して、図を2枚そろえよう。'}:o);
  if(page==='career'){
   const pinned=m.career.deferred&&!m.doc?/^life:(nextRun|beamPair|beamDraft)$/:/^(life|djob):interview:/;
   if(!m.doc||DCareer.companySearch(s))list.sort((a,b)=>Number(pinned.test(b.id))-Number(pinned.test(a.id)));
  }
  const conflict=page==='career'&&list.some(o=>o.scheduleConflict&&!o.disabled)&&
    all.some(o=>o.id==='event:cancel:'+(m.w+1)&&!o.disabled);
  const desk=page==='paper'&&m.doc?.degree&&MPaper.doctoralDesk(s);
  const deskOption=o=>{
    if(!desk||!/^paper:(focus|switchDraft):/.test(o.id))return option(o,'use',lab);
    const status=desk.label(o.id);
    const previous=desk.previous!=null&&o.id==='paper:focus:'+desk.previous;
    if(!status&&!previous)return option(o,'use',lab);
    const note=o.id.startsWith('paper:focus:')?'研究テーマはそのまま。週は進みません。':o.desc;
    const badges=[previous?'直前の執筆対象':'',...(status||'未着手').split('　')].filter(Boolean);
    return labOption('use',o.id,'<strong>'+e(o.label)+'</strong><span>'+
      badges.map(v=>'<b class="desk-status">'+e(v)+'</b>').join(' ')+'<br>'+nl(note)+'</span>',!!o.disabled);
  };
  const actions=page==='conference'?graduatePresentations(s,ui,list,all.find(o=>o.id==='social:practice')):
   research?researchChoices(s,list,page):'<div class="'+(lab?'option-list':'mx-options')+'">'+
    list.map(deskOption).join('')+(page==='paper'?journalButton(m,opts,journals):'')+'</div>';
  const body=(page==='research'?requests:'')+(research&&p.kind!=='theory'?researchStyle(s,page,p):'')+(timer?btn('go',timer.target,e(timer.text),'mx-focus'+(timer.urgent?' urgent':'')):'')+
   (progress?'<div class="mx-progress-note">'+panels([help.shift()])+'</div>':'')+
   (page==='career'&&m.doc?'<div class="doc-career">'+panels(lifeSummary(s).slice(0,2))+'</div>':'')+
   (intro?'<p class="note">'+e(intro).replace('\n','<br>')+'</p>':'')+(page==='analysis'?requests:'')+(page==='thesis'?chart:'')+(page==='research'&&p.literature?.trial?.target&&!p.literature.trial.done?readingCard(p):'')+form+(page==='analysis'?readingNotes(s,p,all):'')+
   (conflict?btn('go','conference','学会・研究会の参加予定を確認する','mx-focus urgent'):'')+
   (desk?doctoralChecklist(desk):'')+
   (list.length?actions:form||requests||page==='thesis'?'':'<p>今週は予定がありません。次の機会に向けて、準備を進めておこう。</p>')+
   (research?hint+questionCard(s,true):'')+
   (page==='analysis'&&p.figs.length?btn('go','notes','研究ノートで図を見る','btn back'):'')+
   (page==='thesis'?'':chart)+(!research&&help.length&&!(page==='career'&&m.doc)?'<details class="mx-item" '+(list.length||page==='thesis'?'':'open')+'><summary>研究ノートを確認する</summary>'+panels(help)+'</details>':'');
  return lab?labPanel(title,body,'lab',research):panel(title,body);
 }
 return '';
}
function researchChoices(s,list,page){
 const opts=list.filter(o=>!themeChoice(o));
 const p=s.m.projects[s.m.active];
 const preview=o=>{
   if(o.id==='sci:prep'&&['resist','nmr'].includes(p.kind))return Views.researchPreview({research:{topic:p.kind}},{id:'r:prep'});
   if(o.id==='sci:improve'&&p.figs[o.figureIndex]){
     const graph=thumbnail(s,p,p.figs[o.figureIndex]);
     if(graph)return '<span class="research-preview research-preview-plot">'+graph+'</span>';
   }
   if(o.id==='sci:analyze'){
     const i=p.data[p.pick]&&!p.data[p.pick].analyzed?p.pick:p.data.findIndex(d=>!d.analyzed);
     const graph=rawPlot(s,p,i);
     if(graph)return '<span class="research-preview research-preview-plot">'+rawChart(graph,true)+'</span>';
   }
   return '';
 };
 const render=(items,inlineRates=false)=>Hub.researchChoices(items.map(o=>({
   ...o,facts:[o.methodDescription??o.desc].filter(Boolean),
   chance:o.chance==null?'':'成功率 '+Research.chanceBand(o.chance,o.certain)
 })),{esc:e,btn:button,preview,action:'mx-use',analysis:!inlineRates,inlineRates});
 const fold=(title,items,body='')=>items.length||body?'<details class="mx-item mx-research-more"><summary>'+e(title)+'</summary>'+body+render(items,true)+'</details>':'';
 const match=re=>opts.filter(o=>re.test(o.id));
 const except=re=>opts.filter(o=>!re.test(o.id));
 const topics=fold('研究テーマを選ぶ',list.filter(themeChoice));
 if(page==='research')return render(opts,true)+topics;
 const pick=(id,changeId)=>{
   const main=opts.find(o=>o.id===id&&!o.disabled);
   if(!main)return '';
   const change=opts.find(o=>o.id===changeId&&!o.disabled);
   return '<div class="mx-focus-work" id="analysis-'+(id==='sci:analyze'?'raw':'refine')+'">'+render([main],true)+(change?button('mx-use',e(change.label),'mx-analysis-change',change.id):'')+'</div>';
 };
 const raw=pick('sci:analyze','sci:select');
 const extras=except(/^(seminar:open|margin:(?:open|send)|theory:compare|theory:(?:difference|check):\d+|sci:(analyze|select|improve|selectFig|interpret|read|revisit:\d+)|overlay:open)$/);
 const review=pick('sci:improve','sci:selectFig');
 const confirm=match(/^sci:interpret$/);
 const compare=match(/^(seminar:open|margin:(?:open|send)|overlay:open|theory:compare|theory:(?:difference|check):\d+)$/);
 const tools=match(/^sci:(read|revisit:)/).filter(o=>!o.disabled);
 return '<div class="mx-analysis-simple">'+topics+(raw||'<p class="note">'+(p.data.length?'手元のデータは解析済みです。':p.kind==='theory'?'計算が終わったら、ここで1件ずつ図を作ろう。':'まずは実験でデータを集めよう。')+'</p>')+
   render([...compare,...tools],true)+fold(confirm.length?'図の再解析・結論の裏付け':'図の再解析',confirm,review)+
   fold(p.kind==='arpes'?'分散から別の図を作る':'ほかの解析',extras)+'</div>';
}
function view(s,ui={},page=''){
 // Profiles, dialogue and saved graphs use each person's or project's own
 // vocabulary. Other shared command screens describe the player's lab.
 if(page.startsWith('notes')||page==='roster'||page==='friends'||page.startsWith('member:'))
   return renderView(s,ui,page);
 if(!s.m.done&&s.m.queue.length&&page!=='status'&&page!=='calendar'&&!/^year[1-7]$/.test(page))
   return dialogue(s,s.m.queue[0],controls(ui));
 if(s.m.lab!=='theory')return renderView(s,ui,page);
 // Insert the escaped user name after converting the shared UI vocabulary.
 const name=s.player?.name,slot='\u0000player-name\u0000';
 const protect=name&&MTheory.wording(name)!==name;
 const html=renderView(protect?{...s,player:{...s.player,name:slot}}:s,ui,page);
 const result=MTheory.wording(html)
   .replace(/data-scene="(?:room|research|lab|experiment|measurement)"/g,'data-scene="theory"')
   .replaceAll('低温測定の実験室','黒板と計算機のある物性理論研究室');
 return protect?result.replaceAll(slot,()=>e(name)):result;
}
function renderView(s,ui={},page=''){
 ui=controls(ui);
 if(page.startsWith('notes'))return notes(s,ui,page);
 if(['status','roster','friends'].includes(page)||page.startsWith('member:')){
   return infoPanel(s,page.startsWith('member:')?'人物詳細':'ステータス',Views.gradStatus(s,page,ui.fromPage));
 }
 if(page==='calendar'||/^year[1-7]$/.test(page))return calendar(s,page==='calendar'?s.m.y:Number(page.slice(-1)));
 if(s.m.done)return ending(s,ui);
 // A resumed visit can lead back to the shelf or the two shop doors, never to a second weekly command.
 const visit=s.m.life.shopping;
 if(visit&&!page?.startsWith('shop'))page=visit.lastStore==='flea'?'shop':s.m.life.store==='book'?'shop:bookstore':s.m.life.store==='instruments'?'shop:instruments':'shop:general';
 if(!page||['lab','shop','rest'].includes(page))return weekly(s,ui,page);
 if(page==='rest:bag')return lifePage(s,page);
 if(page.startsWith('shop:')){
   const store=page.slice(5),key=store==='bookstore'?'book':store;
   const offers=MX.actions(s).filter(o=>o.store===key&&o.id.startsWith('life:buy:'));
   if(!offers.length)return weekly(s,ui,'shop');
   return Hub.storePage(s,ui,store,offers);
 }
 const content=page.startsWith('rest:')?lifePage(s,page):page.startsWith('research:measure:')?
   reviewerMeasurement(s,page.replace('research:','paper:'),'research')||menu(s,ui,'research'):page.startsWith('paper:measure:')?
   reviewerMeasurement(s,page)||menu(s,ui,'paper'):menu(s,ui,page);
 if(!content)return weekly(s,ui);
 const p=s.m.projects[s.m.active],m=s.m;
 const [, ,thought]=guide(s,p,MX.actions(s),p.data.filter(d=>!d.analyzed).length,
   m.papers.filter(a=>a.first&&['major','minor','rejected'].includes(a.status)).length,
   m.doc?p.figs.length:MScience.thesisFigures(s).length);
 // A general suggestion can point to a different field from the referee's request.
 const reviewing=/^(paper|research):measure:/.test(page)?'元の図と比べられるよう、測定条件を確かめておこう。':
   page==='research'&&m.papers.some(a=>awaitingExperiment(a)&&!a.arrives)?'査読で追加実験を頼まれていたね。どの条件で測ろうか。':'';
 const backdrop=['beam','macro'].includes(m.lab)&&!/^(research(?:$|:)|paper:measure:)/.test(page)?'room':undefined;
 return Hub.shell(s,feedback(s,ui)+content,ui,false,{backdrop,thought:reviewing||thought||'今週は何から始めようかな。',goals:deadlines(s)});
}
async function groupShot(s,c,roster=MSocial.members(s)){
 const set=roster.filter(p=>p.id!=='self'&&p.id!=='me');
 const rows=set.length>16?3:set.length>7?2:1;
 const n=set.length+1,cols=Math.ceil(n/rows),span=Math.min(178,970/cols);
 const data=Array.from({length:rows},(_,r)=>set.splice(0,r===rows-1?set.length:Math.floor(n/rows)));
 const last=data.at(-1);last.splice(Math.floor(last.length/2),0,person(s,'me'));
 const sprites=await Promise.all(data.flatMap((row,r)=>row.map(async(p,i)=>{
   const stand=document.createElement('canvas');stand.dataset.backRow='true';
   const x=500+(i-(row.length-1)/2)*span+(r%2?10:-10);
   await Art.standee(stand,p,i%4===0?'wink':'joy',x>500?'left':'right');
   return {stand,x,y:rows===1?131:rows===2?61+165*r:33+122*r,width:span*1.18};
 })));
 const ctx=c.getContext('2d');ctx.setTransform(1.6,0,0,1.6,0,0);
 for(const a of sprites){ctx.drawImage(a.stand,a.x-a.width/2,a.y,a.width,a.width*a.stand.height/a.stand.width)}
}
function paint(s){
 const m=s.m;
 document.querySelectorAll('details[data-arpes-topic]').forEach(section=>{
   const project=m.projects[Number(section.dataset.arpesTopic)];
   section.removeAttribute('data-arpes-topic');
   const show=()=>{
     if(!section.open)return;
     section.removeEventListener('toggle',show);
     section.querySelectorAll('[data-arpes-figure]').forEach(slot=>{
       const f=project.figs[Number(slot.dataset.arpesFigure)];
       slot.innerHTML=MArpes.chart(f);
       slot.removeAttribute('data-arpes-figure');
     });
   };
   if(section.open)show();
   else section.addEventListener('toggle',show);
 });
 document.querySelectorAll('[data-mactor]').forEach(c=>Art.standee(c,person(s,c.dataset.mactor),c.dataset.pose,c.dataset.facing||'front'));
 document.querySelectorAll('[data-mface]').forEach(c=>Art.avatar(c,person(s,c.dataset.mface)));
 const photo=document.getElementById('ms-photo');if(photo)groupShot(s,photo);
 const old=document.getElementById('ms-old');if(old&&m.doc)groupShot({...s,player:m.doc.masters.look||s.player},old,m.doc.masters.members);
 if(document.getElementById('graduation-group'))Graduation.paint({...s,player:m.b4Look});
}
globalThis.MView={view,paint,visitGraph,measurementSummary,measurementTip,xrdChart,recreationProp};
})();

