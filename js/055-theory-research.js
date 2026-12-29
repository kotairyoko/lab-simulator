
globalThis.MTheory=(()=>{
'use strict';
const {topics,specs,sample,methods,chart,esc,matches,plotTitle,supportingResult,spinCut,spinSetting}=TheoryData;
const here=s=>s.m.projects[s.m.active], has=(s,k)=>MLife.has(s,'th'+k);
const say=(s,who,text,title='物性理論研究室')=>MX.say(s,who,text,'room',title);
const choice=(id,label,desc='')=>({id:'theory:'+id,label,desc});
const difficulty=t=>t.bonus?3:2;
// Both new and saved menus should describe the difficulty used for the work.
function labelTopic(m,c){
 const match=/^theory:(start|preview|continue|resume):(.+)$/.exec(c.id);
 if(!match)return;
 const t=topics[['continue','resume'].includes(match[1])?m.projects[match[2]]?.key:match[2]];
 if(!t)return;
 const detail=(c.desc||'').replace(/\s*テーマ[＋+]\d+$/,'').replace(/^(標準|難しい)　/,'');
 c.desc=(difficulty(t)===3?'難しい':'標準')+'　'+detail;
}
function ask(s,who,text,choices,title){
 for(const c of choices)labelTopic(s.m,c);
 return MX.ask(s,who,text,choices,'room',title);
}
const study=p=>topics[p.key],main=p=>p.kind==='theory';
const partner={home:'homeProf',beam:'beamProf',macro:'macroProf'};
// A new request goes to a current lab member. Once sent, its contact and
// the names credited on earlier measurements stay with that work.
const colleagues={home:['rin','azusa'],beam:['beamPD','beamA','beamB'],macro:['mAsst2']};
const colleague=(s,t)=>colleagues[t.lab].find(id=>MX.who(s,id)?.lab===t.lab)||partner[t.lab];
const measurementAuthors=(s,t,who)=>[...new Set([partner[t.lab],who].filter(Boolean).map(id=>MX.who(s,id)?.name||MX.labs[t.lab]))];
// Give each new sample its own team. Later additions to the project
// byline must never change the names recorded on existing measurements.
function jointMeasurements(s,p){
 const t=study(p),member=colleague(s,t),contributors=measurementAuthors(s,t,member);
 p.coauthors=[...new Set([...(p.coauthors||[]),...contributors])];
 const rows=t.checks.map(k=>sample(p,k,{w:s.m.w,contributors},true));
 p.experiments.push(...rows);
 if(!p.strainStudy)MSocial.see(s,member);
 return rows;
}
const lab=p=>MX.labs[study(p).lab];
// The B4 adviser and classmate stay familiar after the move to theory.
// A saved request may name a different sender, so check the actual speaker.
const formerAdvisor=(s,t)=>t.lab==='home'&&s.m.projects.some(p=>p.origin==='b4');
const classmate=(s,t,who)=>t.lab==='home'&&who==='rin'&&Campus.hasMet(s,who);
function invitation(s,t){
 const actor=colleague(s,t),peer=classmate(s,t,actor);
 const text=peer?'なあ、「'+t.title+'」のことで相談があんねん。'+measurements(t.checks)+'、一緒に見てくれへん？':
   measurements(t.checks)+'のデータがあります。一緒に「'+t.title+'」に取り組んでもらえませんか？';
 return {actor,text,label:peer?'うん、一緒にやろう！':'引き受ける'};
}
// The receipt and notebook use the titles of the actual measurements.
// Preserve array order because saved comparison figures reference indices.
function measurements(rows){
 const titles=rows.map(row=>plotTitle(typeof row==='string'?{output:row,experiment:true}:row));
 return titles.length>1?titles.slice(0,-1).join('、')+'と'+titles.at(-1):titles[0];
}
const requested=(t,r)=>r?.outputs||(r?.recheck?[r.output]:t.checks);
const limited=(n,a,b)=>Math.min(b,Math.max(a,n));
const neutral=(s,w,seed)=>MX.roll({seed:((s.m.theory.calendarSeed||489)^Math.imul(w,seed))>>>0});
const first=p=>p.data.filter(d=>!d.discovery&&study(p).items.includes(d.output));
function init(s){
 const m=s.m;
 m.theory={jobs:[],calendarSeed:s.seed,story:[],serial:0};
}
function tour(s){
 say(s,'nagi','こっちこっち！　同じ研究室になるなんてね。私、湯川円です。……って、もう知ってるか。そこの窓際、二人で使おうよ。','隣の席は円');
 say(s,'thAssist','助教の小宮です。計算機の空きは「計算」で見られます。数値計算は一度流したら、待っている間に別のことができますよ。','計算機の使い方');
 say(s,'thM','M2の高瀬です。手計算で極限を一つ解いておくと、プログラムのチェックが楽になるよ。私のノート、見ていく？','消せない一行');
 say(s,'thD','博士の遠山です。この赤いチョークで囲んだ式だけは消さないで。あとの半分は好きに書いていいよ。','黒板を半分こ');
 say(s,'nagi','手法で迷ったら、私にも聞いてね。文献を読むと、どの計算が向いているかも見えてくるから。','黒板を半分こ');
}
const basicTopics=Object.values(topics).filter(t=>t.initial);
const jointTopics=Object.values(topics).filter(t=>!t.initial);
const startOption=t=>choice('start:'+t.key,t.title,t.items.slice(0,2).map(k=>specs[k].title).join('、')+' ほか');
const offerId=(m,i)=>(m.doc?'D':'M')+i;
// Count finished first drafts by subject, across degrees and notebooks.
// Older submitted papers can lack the draft progress marker.
function guaranteedJoint(m){
 const written=new Set();
 for(const a of m.papers){
   if(!a.first||!(a.progress===4||a.sent>0))continue;
   const p=m.projects[a.project];
   if(p&&main(p)&&study(p)?.initial)written.add(p.key);
 }
 return written.size>=4;
}
// Keep the original invitation. A previously empty slot can be filled
// after the fourth draft, even if the experiment was requested first.
// Looking at an offer must not change the outcome of a calculation or experiment.
function drawOffer(s,id){
 const m=s.m,th=m.theory,offers=th.offers??={};
 const guaranteed=guaranteedJoint(m);
 if(offers[id]&&(!guaranteed||offers[id].key))return offers[id];
 const rng=th.offerDraw??={seed:Math.imul((th.calendarSeed??s.seed)^0x35eca7b1,0x9e3779b1)>>>0};
 const pool=jointTopics.filter(t=>collaboration(m,t.key)<0);
 const fresh=pool.filter(t=>!Object.values(offers).some(o=>o.key===t.key));
 const candidates=fresh.length?fresh:pool;
 const key=candidates.length&&(guaranteed||MX.roll(rng)<.75)?candidates[MX.int(rng,0,candidates.length-1)].key:null;
 return offers[id]={key};
}
function jointOption(s,id,introduce=true){
 const offer=drawOffer(s,id),t=topics[offer.key];
 if(!t)return;
 const known=collaboration(s.m,t.key);
 if(known===s.m.active||id==='entry'&&known>=0)return;
 const name=MX.labs[t.lab];
 if(introduce&&!offer.heard&&known<0){
   offer.heard=true;
   say(s,'prof',name+'の先生に、どんなデータが出たのか聞いてみようか。','共同研究の相談');
   say(s,partner[t.lab],t.clue,name+'からの相談');
 }
 const item=choice('preview:'+t.key,'共同研究　'+name+'　'+t.title,known<0?t.request:'受諾済み。元のノートを開く。');
 item.config={offer:id};
 return item;
}
function entryChoices(s,doc,introduce=true){
 const m=s.m;
 const opts=basicTopics.map(startOption);
 if(doc){
  const subjects=m.thesis.projects?.length?m.thesis.projects:[m.thesis.project??m.active];
  for(const i of [...subjects].reverse()){
    const p=m.projects[i];
    if(!p||!main(p))continue;
    const duplicate=opts.findIndex(c=>c.id==='theory:start:'+p.key);
    if(duplicate>=0)opts.splice(duplicate,1);
    opts.unshift(choice('continue:'+i,'修論のテーマを続ける',p.title+'。修士の図と計算を引き継ぎ、'+
      (study(p).initial?'手法や精度を変えて比較する。':'面内ひずみ0.3％での実験データを追加する。')));
  }
  const joint=jointOption(s,'entry',introduce);
  if(joint)opts.push(joint);
 }
 return opts;
}
const doctoralPrompt='博士では何に取り組む？　修論から一歩先に進んでも、新しい問題に挑戦してもいいよ。';
function topicsMenu(s,doc=false){
 ask(s,'prof',doc?doctoralPrompt:'式を立てる前に、何が分かったら面白いか考えよう。どの問題に取り組みたい？',entryChoices(s,doc),doc?'博士課程の研究テーマ':'修士の研究テーマ');
}
// The original offer supplies the same measurements each time. Only
// an explicit doctoral extension comes with a different set of data.
const collaboration=(m,key)=>m.projects.findIndex(p=>main(p)&&p.key===key&&(!p.strainStudy||p.doctoralContinuation));
const doctoralStart=m=>m.doc&&!m.projects.some(MScience.doctoral);
function reopen(s,i){
 const m=s.m,p=m.projects[i];
 if(doctoralStart(m)){
   say(s,'prof','「'+p.title+'」は修士のノートに残っているよ。博士のテーマを決めたあとで、研究テーマの一覧からいつでも戻れるよ。','修士の共同研究');
   return topicsMenu(s,true);
 }
 MScience.open(s,i);m.paperFocus=i;
 if(study(p).initial)say(s,'me','「'+p.title+'」のノートを開いた。前の計算の続きから始めよう。','研究の続き');
 else say(s,'me','「'+p.title+'」のノートを開いた。前に受け取った実験データも、これまでの計算もここにある。','共同研究の続き');
}
function suggestMethod(s,p,earlier){
 const m=s.m;
 // Vary a visible setting on doctoral entry. Changing only the range
 // does not make a new result for the same observable.
 const used=new Set(earlier.flatMap(q=>q.data.filter(d=>!d.discovery).map(d=>d.method*4+2*Number(!!d.fine))));
 const preferred=machine(s).reason?[0,2]:[4,6,8,10,12,14,0,2];
 const next=preferred.find(i=>!used.has(i));
 m.theory.lastPlan=next??preferred[0];
 p.known=Array.from(new Set(earlier.flatMap(q=>q.known||[])));
 const suggestion=next==null?'まだ調べていない物理量や、新たな実験との比較を探してみよう。':
   methods[next>>2]+'の'+(next&2?'高精度':'標準精度')+'はまだ試していないね。前の結果と比べてみようか。';
 say(s,'prof','修士のノートを開いてみよう。'+suggestion,'修論を一歩先へ');
}
// Keep draft credit and experiment indices intact when offering a second lot.
function archiveExperiment(m,p){
 const i=m.projects.indexOf(p);
 const {week,result}=p.request;
 // A draft belongs to its own confirmation, even between the two
 // writing weeks. New D1 drafts can cite the archived result once.
 if(p.confirmed)for(const a of m.papers){
   if(a.first&&a.project===i&&!a.sent&&a.status==='draft')signDraft(m,a);
 }
 p.reference={week,result,coauthors:[...(p.coauthors||p.experiments[0]?.contributors||[])]};
 for(const d of p.experiments){
   d.w??=week;d.historical=true;d.label='前回の実験値';
 }
 delete p.request;delete p.confirmed;delete p.coauthors;
}
function continueTopic(s,i){
 const m=s.m;
 if(!m.projects[i]||!main(m.projects[i]))return;
 const p=MScience.continueDoctor(s,i);
 if(!p)return;
 const t=study(p);
 if(t.initial){
   if(masterResult(p,m))archiveExperiment(m,p);
   suggestMethod(s,p,m.projects.filter(q=>main(q)&&q.key===p.key));
 }else{
   // All unfinished attempts at this point were made on the master's
   // sample. A new failure on the strained sample resets the normal retry.
   for(const key of Object.keys(p.retries||{}))if(p.retries[key])p.retries[key]='unstrained';
   p.strainStudy=true;
   const rows=jointMeasurements(s,p);
   say(s,partner[t.lab],formerAdvisor(s,t)?
     '今度は試料を面内に0.3％伸ばしてみたよ。'+measurements(rows)+'を送るね。修論のときの図と並べてみようか。':
     '今度は試料を面内に0.3％伸ばしました。'+measurements(rows)+'のデータを送ります。修論のときと比べてみましょう。','共同研究のデータが届いた');
 }
}
function launch(s,key){
 const m=s.m,t=topics[key];if(!t)return;
 if(!t.initial){
   const i=collaboration(m,key);
   if(i>=0)return reopen(s,i);
 }
 const earlier=m.projects.filter(p=>main(p)&&p.key===key);
 const n=earlier.length+1;
 const prior=t.initial&&doctoralStart(m)&&earlier.at(-1);
 const p={key,title:t.title+(n>1?'（テーマ'+n+'）':''),origin:m.doc?'doctor':'master',kind:'theory',difficulty:difficulty(t),bonus:t.bonus,
  prep:1,dev:0,comparisonReady:true,data:[],figs:[],overlays:[],reading:0,slides:0,slideTitle:'',checked:false,miss:0,verified:false,known:[],retries:{},experiments:[],finds:[]};
 if(prior)suggestMethod(s,p,earlier);
 m.projects.push(p);MScience.open(s,m.projects.length-1);m.paperFocus=m.active;
 if(prior)shareMeasurements(m);
 if(!t.initial){
   jointMeasurements(s,p);
   say(s,partner[t.lab],formerAdvisor(s,t)?
     'また一緒に研究できてうれしいよ。'+measurements(p.experiments)+'を送るね。計算がどうなるか、楽しみにしてるよ。':
     '「'+t.request+'」の件です。'+measurements(p.experiments)+'のデータを送ります。計算と並べてみてください。','共同研究のデータが届いた');
 }
 say(s,'me','ノートの最初のページに「'+p.title+'」と書いた。まずは'+specs[t.items[0]].title+'から考えてみよう。','新しい研究ノート');
}
const keepTopic=()=>choice('keep','今のテーマを続ける','あとから「計算」か「解析・文献」の「研究テーマを選ぶ」で相談できます。');
function savedOffer(m){
 const own=offerId(m,m.active);
 if(m.theory.offers?.[own])return own;
 if(m.doc&&m.theory.offers?.entry&&!m.theory.lastOffer?.startsWith('D'))return 'entry';
 if(m.theory.lastOffer)return m.theory.lastOffer;
 // A pre-update save can have unlocked theme changes without a saved draw.
 const i=m.projects.findLastIndex(q=>main(q)&&(q.request||q.submissionDiscussed&&(m.doc?MScience.doctoral(q):q.origin==='master')));
 if(i>=0)return offerId(m,i);
 if(guaranteedJoint(m))return own;
}
function nextChoices(s,id,introduce=true){
 const m=s.m;
 const buttons=basicTopics.filter(t=>t.key!==here(s).key).map(t=>{
   const i=m.projects.findLastIndex(p=>main(p)&&p.key===t.key);
   return i<0?startOption(t):choice('resume:'+i,t.title,'元のノートを開き、計算や図を引き継ぐ。');
 });
 const joint=jointOption(s,id,introduce);
 if(joint)buttons.push(joint);
 const keep=keepTopic();
 keep.desc='「'+here(s).title+'」を続ける。'+keep.desc;
 buttons.push(keep);
 return buttons;
}
const nextPrompt='次はどの問題を考えてみたい？　今の研究にもいつでも戻れるよ。';
const jointHint=offer=>offer.key?'　'+MX.labs[topics[offer.key].lab]+'からも相談が来てるよ。':'';
function invite(s,id=savedOffer(s.m)){
 const buttons=nextChoices(s,id??offerId(s.m,s.m.active));
 ask(s,'prof',nextPrompt,buttons,'次の研究テーマ');
}
function propose(s,p,waiting){
 const m=s.m,id=offerId(m,m.projects.indexOf(p));
 if(p.topicDiscussed||p.submissionDiscussed||m.w>=MX.limit(m))return false;
 const offer=drawOffer(s,id);
 m.theory.lastOffer=id;
 p.topicDiscussed=true;
 const line=waiting?'実験の結果が届くまで、もう一つ別のテーマに取り組んでみない？':
   '「'+p.title+'」の原稿がまとまったね。次の研究テーマも考えてみようか。';
 const visit=choice('visit','新しいテーマの話を聞く',waiting?'今の計算も実験の依頼もそのまま。元のテーマにはいつでも戻れます。':'今の原稿は、テーマを変えてからも推敲・投稿できます。');
 visit.config={offer:id};
 ask(s,'prof',line+jointHint(offer),[visit,keepTopic()],waiting?'実験を待つ間に':'初稿を書き上げて');
 return true;
}
function offerWhileWaiting(s,p){
 const m=s.m,r=p.request;
 if(!r||r.result||afterStudy(m,r.due))return false;
 if(m.doc&&r.sent<=104)return false;
 return propose(s,p,true);
}
function slots(s,w=s.m.w){
 const m=s.m,th=m.theory;
 if(!m.doc)return 1;
 const account=th.account||th.application!=null&&th.application<=w;
 const ws=m.life?.goods?.thWS;
 return 1+Number(!!account)+Number(!!ws?.on&&ws.left!==0&&ws.from<=w);
}
function busy(s,w){
 const m=s.m;
 if(w<1||w>364)return '';
 if((w-1)%52===18||(w-1)%52===39)return '定期メンテナンス';
 const period=MX.cal[w],deadline=period.month===12&&period.y>=2||[1,2].includes(period.month)&&[2,5,6,7].includes(period.y);
 const crowded=deadline||m.meetings?.list.some(e=>e.day>=w&&e.day-w<=3);
 const n=neutral(s,w,0x631b589);
 if(n<(crowded?.38:.13))return n<.07?'研究室のメンバーが使用中':crowded?'発表・提出前の予約が満杯':'予約が満杯';
 return '';
}
function availability(s,w){
 const jobs=s.m.theory.jobs.filter(j=>j.end>=w&&j.method!==0);
 const count=slots(s,w),blocked=busy(s,w);
 if(jobs.length>=count)return '計算枠をすべて使用中';
 const reserved=jobs.some(j=>j.slot===0);
 if(blocked&&!reserved&&jobs.length===count-1)return blocked;
 return '';
}
function machine(s){
 const w=s.m.w,reason=availability(s,w);
 let next=w;
 while(next<=MX.limit(s.m)&&availability(s,next))next++;
 return {reason,next,desc:reason?reason+'　次の空き '+(next>MX.limit(s.m)?'課程終了後':MX.date(next)):busy(s,w)?'学内は'+busy(s,w)+'。追加の枠を利用できます。':'計算機を利用できます。'};
}
// A target belongs to one notebook. Snapshot it at launch so changing
// the next target never redirects a running job or a discounted retry.
const targetFor=(p,wide,output=p.priorityOutput)=>!wide&&study(p).items.includes(output)?output:'';
const runKey=(method,fine,wide,target)=>[method,+fine,+wide].join('-')+(target?'@'+target:'');
// A hand calculation counts working weeks. Rebuild the forecast from the
// remaining work on each turn so a withdrawal or newly booked talk is
// reflected without charging the same conference week twice.
function handSchedule(s,start,work){
 const pauses=[];
 let end=start-1;
 while(work>0){
   end++;
   const event=end>s.m.w&&MX.reservedWeek(s,end);
   if(event)pauses.push({w:end,event});
   else work--;
 }
 return {end,breaks:pauses};
}
function endLabel(m,end){
 return end>MX.limit(m)?'課程終了後':MX.date(end);
}
const breakNote=j=>j.breaks?.length?'　'+j.breaks.map(b=>b.event).join('・')+'のため計'+j.breaks.length+'週中断。':'';
// Long calculations are especially useful on the problems they suit.
// Calculate the estimate and the actual award from the same inputs.
const specialist=j=>j.method>=2&&j.aff===1;
const affinityPoints={'△':-1,'○':0,'◎':1};
function dataGrade(p,d,read){
 const method=d.method??1,fit=study(p).fit[method];
 const score={lv:1,levelReason:'基本 Lv.1'};
 MScience.addGrade(score,'文献読解力',d.readBonus??read);
 MScience.addGrade(score,'相性'+fit,affinityPoints[fit]);
 if(d.fine)MScience.addGrade(score,'高精度',1);
 if(method>=2)MScience.addGrade(score,methods[method],1);
 if(d.discovery)MScience.addGrade(score,'特殊発見',2);
 if(d.overseas)MScience.addGrade(score,'海外共同計算',Math.max(2,10-score.lv));
 if(score.lv<1){score.lv=1;score.levelReason+='　下限 Lv.1';}
 return MScience.limitGrade(score,14);
}
function findingChance(s,j){
 return .14+(j.fine?.14:0)+.045*j.aff+(has(s,'Field')?.05:0)+(specialist(j)?.12:0);
}
// Check the theme when a job finishes, including simultaneous jobs, other
// notebooks and discoveries already made under the old catalogue.
function discoveryLeft(m,p){
 if(m.projects.some(q=>main(q)&&q.key===p.key&&(q.finds?.length||q.data.some(d=>d.discovery)||q.figs.some(f=>f.specialName))))return null;
 return study(p).discoveries[0];
}
// A retry always halves the full duration under the equipment available
// at its new start, even if this is the second or third failed attempt.
function duration(s,method,fine,wide,retry,start=s.m.w){
 const full=(1+Number(fine)+[0,0,1,2][method])*(wide?3:1);
 const weeks=method&&full>=3&&MLife.has(s,'thGPU',start)?full-1:full;
 return retry?Math.ceil(weeks/2):weeks;
}
function plan(s,method,fine,wide,p=here(s)){
 const m=s.m,th=m.theory,t=study(p),target=targetFor(p,wide),key=runKey(method,fine,wide,target);
 const fit=t.fit[method],aff=affinityPoints[fit];
 // Legacy boolean entries do not tell us which sample was attempted.
 // Describe the saved work without claiming a repeat on this specimen.
 const previous=p.retries[key],reuse=!!(p.strainStudy&&previous&&previous!=='strained');
 const retry=!!previous&&!reuse;
 const weeks=duration(s,method,fine,wide,!!previous);
 const {end,breaks}=method?{end:m.w+weeks-1}:handSchedule(s,m.w,weeks);
 const energy=(method===0?6:5+method)+(fine?1:0)+(wide?1:0)-(has(s,'Keys')?2:0);
 const chance=s.flags?.superEasy?100:limited(Math.round([31,66,39,30][method]+Math.min(53,s.stats.exp*.32+s.stats.read*.12)+aff*9-(fine?7:0)-(wide?4:0)
  +(p.byHand&&method?15:0)+(has(s,method?'Num':'Math')?7:0)+(method&&has(s,'Code')?4:0)+(p.inspired?6:0)+(previous?8:0)-(s.energy<20?12:0)),15,98);
 const disabled=end>MX.limit(m)?(breaks?.length?'先約を含めると今の課程の最終週を越えます。期間を短くするか、予定を見直しましょう。':'今の課程の最終週を越えます。'):th.jobs.some(j=>j.project===m.active&&j.key===key)?'同じ条件で計算中です。':method?machine(s).reason:'';
 const slot=method?[...Array(slots(s)).keys()].find(i=>(i||!busy(s,m.w))&&!th.jobs.some(j=>j.slot===i)):-1;
 const label=methods[method]+'・'+(fine?'高精度':'標準')+'・'+(wide?'網羅的':'限定')+(target?'・'+specs[target].title:'');
 return {method,model:0,parameter:0,key,fine,wide,...(target?{target}:{}),aff,fit,slot,project:m.active,start:m.w,end,breaks,weeks,energy,chance,retry,reuse,label,disabled};
}
function launchRun(s,j){
 const m=s.m,p=here(s),th=m.theory;
 if(!j||j.disabled)return;
 // Reading during a long run benefits the next calculation, not the one in flight.
 j={...j,run:++th.serial,readBonus:MScience.figureBonuses(s,p).read,insight:p.inspired||false,success:MX.roll(s)*100<(s.flags?.superEasy?100:j.chance)};
 p.inspired=false;
 MX.gain(s,'exp',j.method?3:4);MX.gain(s,'energy',-j.energy);
 // A failed first check uses the initial action only. Never reserve a
 // computer or schedule forced hand-work for the remaining weeks.
 if(!j.success)return finish(s,j);
 // A one-week job is completed and removed before achievements are collected.
 if(j.method>0&&th.jobs.some(a=>a.method>0&&a.success!==false&&(a.start??0)<=m.w&&a.end>=m.w))th.parallelRun=true;
 th.jobs.push(j);
 if(j.end===m.w)return {deferredScene:j};
 if(j.weeks>1)say(s,'me',j.label+'。'+(j.method?'入力ファイルを点検してジョブを流した。実行中も別の作業を進められる。':'途中の式を消さないように印をつけた。続きも自分で計算する。')+'　終了予定は'+MX.date(j.end)+'。',methods[j.method]+'　1／'+j.weeks+'週');
}
const smallSystemAdvice='厳密対角化で扱えるのは小さな系だからね。別の近似でも同じ傾向が残るか、図を重ねて確かめてみよう。';
// A planning preview can use the same order without drawing the number
// of limited-run results or looking at the job's hidden outcome.
function outputPool(p,j){
 const t=study(p);
 if(j.wide)return t.items;
 const rowsHere=first(p).filter(d=>!!d.strainStudy===!!p.strainStudy);
 const unseen=t.items.filter(k=>!rowsHere.some(d=>d.output===k));
 const fresh=t.items.filter(k=>!unseen.includes(k)&&!rowsHere.some(d=>d.output===k&&d.method===j.method&&d.model===j.model&&d.fine===j.fine&&d.parameter===j.parameter));
 const priority=t.items.includes(j.target)?[j.target]:[];
 return [...new Set([...priority,...unseen,...fresh,...t.items.slice(j.run%5),...t.items])];
}
function finish(s,j){
 const m=s.m,p=m.projects[j.project],header=methods[j.method]+'　'+p.title;
 // Conversations may refer to a reported result, never to a running job's hidden roll.
 m.theory.lastCompleted={w:m.w,project:j.project,method:j.method,success:j.success};
 if(!j.success){
   p.retries[j.key]=p.strainStudy?'strained':true;
   const reason=j.method?['最初の反復で値が発散した。初期条件を変えてみよう。','試しに走らせたらエラーが出た。添字が一つずれている。','計算を始めたところで止まった。刻み幅を見直そう。'][MX.int(s,0,2)]:'最初の式で符号を間違えた。括弧の前のマイナスを落としていた。';
   say(s,'me',reason+'　同じ条件なら次は'+duration(s,j.method,j.fine,j.wide,true,m.w+1)+'週を目安にやり直せる。',header+'・計算失敗');
   return;
 }
 delete p.retries[j.key];
 if(j.method===0)p.byHand=true;
 const pool=outputPool(p,j);
 const chosen=j.wide?pool:pool.slice(0,MX.int(s,1,2));
 const rows=[];
 const add=(key,discovery)=>{
   const {lv,levelReason}=MScience.gradeDetails(s,p,{...j,discovery});
   const d=sample(p,key,{w:m.w,method:j.method,model:j.model,parameter:j.parameter,wide:j.wide,fine:j.fine,run:j.run,analyzed:false,lv,levelReason,discovery,prep:lv});
   p.data.push(d);rows.push(discovery||specs[key].title);
 };
 for(const key of chosen)add(key);
 const remaining=discoveryLeft(m,p);
 if(j.wide&&remaining&&MX.roll(s)<findingChance(s,j)){
   const [name,key]=remaining;
   (p.finds??=[]).push(name);add(key,name);
   const message=key==='index'?'質量項の符号を変えたところで、Z₂指数が変わった！　ギャップが閉じる位置と比べてみよう。':
     key==='upperCritical'?'温度を下げると、強い磁場をかけても超伝導が残る！　温度ごとに上部臨界磁場を追ってみよう。':
     key==='afsc'?'置換量を増やすと、反強磁性の転移温度が下がって、超伝導の転移温度と交差する！　両方の境界を一つの相図に描いてみよう。':
     '境界のすぐそばに、予想していなかった変化がある。もしかして「'+name+'」？　'+specs[key].title+'を解析してみよう。';
   say(s,'me',message,'網羅計算で新発見');
 }
 const result=say(s,'me',(specialist(j)?'手法の強みを生かせた。':'')+rows.join('、')+'。'+rows.length+'件を研究ノートに保存した。解析は1件ずつ進めよう。',header+'・計算成功');
 if(j.changes)result.changes=j.changes;
 if(j.method===2&&!p.finite){
   p.finite=true;
   const message=chosen.includes('mag')?'磁化曲線の6 T付近に段差があるね。小さな系で計算した影響かもしれないから、平均場近似でも同じ変化が出るか比べてみよう。':smallSystemAdvice;
   say(s,'thAssist',message,'有限サイズ効果だった？');
 }
 if(MX.roll(s)<(j.method?.09:.38)+.05*j.aff+(has(s,'Chalk')?.1:0)+(has(s,'Field')?.06:0)){
   p.inspired=true;MX.gain(s,'analysis',2);
   say(s,'me','対称性を入れたら、二つの項が打ち消し合った！　次の計算はずっと見通しがいい。','計算のひらめき');
 }
}
// The host uses an extended model. Prefer a previously untried
// method for the chosen outputs without consuming a discovery or a retry.
function visitPlan(p,previous){
 const topic=study(p),items=topic.items;
 const history=first(p).filter(d=>!!d.strainStudy===!!p.strainStudy);
 const count=k=>history.filter(d=>d.output===k&&d.overseas).length;
 const have=k=>history.some(d=>d.output===k);
 const rank=k=>count(k)*10+Number(have(k))*2+Number(!topic.checks.includes(k));
 const order=[...items].sort((a,b)=>rank(a)-rank(b));
 // Keep the previous comparison available for an independent check.
 // The other branch and the common calculation favour uncovered outputs.
 const unused=order.filter(k=>k!==previous?.output);
 const base=unused[0],choices=previous?[previous.output,unused[1]]:order.slice(1,3);
 const used=(method,k)=>history.some(d=>d.method===method&&d.model===1&&d.fine&&d.output===k);
 const score=method=>[base,...choices].reduce((n,k)=>n+Number(used(method,k)),0)*5-affinityPoints[topic.fit[method]];
 const [method]=[2,3,1].sort((a,b)=>score(a)-score(b));
 if(previous){
   const alternative=unused.slice(1).find(k=>!used(method,k))||unused[1];
   return {base,choices:[previous.output,alternative],method,previousMethod:previous.method,fresh:!used(method,alternative)};
 }
 return {base,choices,method};
}
// The two plots are ordinary results, so use the same prerequisites as
// the actual request and comparison menus, even on a repeat visit.
function visitHint(m,p,base,k){
 const t=study(p),question=readingQuestions[p.key][t.items.indexOf(k)];
 if(!t.initial||p.request||pendingElsewhere(m,p)||repeatElsewhere(m,p)){
   const planned=sample(p,k,{fine:true,model:1});
   const paired=p.experiments.some(d=>matches(d,planned));
   if(paired)return question+'　図にすれば、'+lab(p)+'の実験値と重ねられる。';
   if(p.request&&!p.request.result&&requested(t,p.request).includes(k))return question+'　依頼中の実験と比べる準備ができる。';
   return question;
 }
 if(applicable(p))return question+'　今ある図で'+lab(p)+(previous(p,m)?'に追試を頼める。':'に検証を頼める。');
 const goal={orders:'中性子回折',gap:'NMR',topology:'ARPES',multipole:'NQR',predict:'新物質の合成'}[p.key];
 const can=prediction(p,{output:k})?k:prediction(p,{output:base})?base:null;
 const need=p.data.find(d=>!d.analyzed&&prediction(p,d))?.output;
 if(can)return question+'　'+(can===k?'この結果':'最初の「'+specs[base].title+'」')+'を図にすると、'+lab(p)+'に'+goal+'を頼める。';
 const target=need||t.checks[0];
 const other=!need&&p.key==='multipole'?'か「'+specs.order.title+'」':'';
 return question+'　'+goal+'を頼むには「'+specs[target].title+'」'+other+'も'+(need?'図にしよう。':'計算して図にしよう。');
}
function visitDescription(m,p,t,i){
 const {base,choices,previousMethod,fresh}=t.plan;
 if(t.revisit&&!i)return '再現性を確かめる。前回と同じ'+methods[previousMethod]+'で、入力から組み直そう。';
 return (t.revisit?(fresh?'新しい条件で計算。':'別の量で比較。'):'')+visitHint(m,p,base,choices[i]);
}
function visitWeek(s,p,t,n,label){
 const m=s.m,{method,base,choices}=t.plan,topic=k=>specs[k].title;
 const host=(who,text,title)=>{const q=say(s,who,text,title);q.calculationVisit=true;return q;};
 MX.gain(s,'exp',4);MX.gain(s,'energy',-2);
 if(n===0){
   host('me',m.doc.visitsAbroad.length>1?'今度は自分から黒板の前に立った。「ここ、前の計算で気になっていて……」':'到着してすぐ、英語で模型を説明することになった。ええと、この記号の読み方、英語だと何だっけ。',label+'　到着');
   if(!t.revisit)host('me','「'+p.title+'」の式を黒板に書いたら、隣の博士学生が別の色で項を一つ足した。なるほど、向こうの模型との違いはそこか！','二色のチョーク');
 }else if(n===1){
   const askNext=t.revisit?'前回の結果を独立に再現する？　それとも、別の量にも計算を広げてみる？':
     'せっかくなら、同じ拡張模型でもう一つ確かめて帰りたい。何にしよう？';
   MX.ask(s,'me',methods[method]+'で「'+topic(base)+'」を計算できた。'+askNext,
    choices.map((k,i)=>({id:'travel:'+(i?'second':'first'),label:topic(k),desc:visitDescription(m,p,t,i)})),
    'room',label+'　計算結果の検討').calculationVisit=true;
 }else if(n===2){
   host('me','「'+topic(choices[t.compare])+'」を二人で別々に計算したら、最後の桁が少し違う。どこからずれ始めたんだろう。',label+'　検算');
   host('me','一方だけ途中で丸めていたんだ。精度をそろえたら重なった！　相手も同時に画面を指さして、二人で笑ってしまった。','二人分の計算ノート');
 }else{
   const run=++m.theory.serial,firstIndex=p.data.length;
   for(const output of [base,choices[t.compare]]){
     const use=t.revisit&&output===choices[0]?t.plan.previousMethod:method;
     const j={method:use,model:1,parameter:0,wide:false,fine:true,overseas:true,
       run:use===method?run:++m.theory.serial,w:m.w,analyzed:false};
     const {lv,levelReason}=MScience.gradeDetails(s,p,j);
     const d=sample(p,output,{...j,lv,levelReason,prep:lv});
     d.title+='・海外共同計算';
     p.data.push(d);
   }
   t.status='returned';
   if(!p.known.includes(method))p.known.push(method);
   p.pick=firstIndex;
   MX.gain(s,'talk',3);
   const report=t.revisit?'前回の記録と今回の図を並べて、'+(t.compare?'二つの物理量を選んだ理由':'計算を再現するためにそろえた条件')+'を説明した。':
     '「その項を外すとどうなる？」と聞かれて、初日に二人で書いた式を見せた。';
   host('me','最終日のセミナー。'+report+'英語の質問に、今度は自分の言葉で答えられた。',label+'　研究報告');
   host('me','「'+topic(base)+'」と「'+topic(choices[t.compare])+'」の高精度データを「'+p.title+'」に保存した。帰ったら「解析・文献」で図にして、二人で見直そう。','海外共同計算の成果');
 }
}
// The shared trip handler follows the two original results even when
// another notebook is open. Retain the theory notebook entry points.
const visitData=(p,v)=>MOverseas.visitData(p,v);
const visitTitle=(v,part)=>MOverseas.visitTitle(v,part);
const visitPublication=(s,paper)=>MOverseas.visitPublication(s,paper);
// The host compares their two runs even if the first has not been plotted
// locally. Read the original records without creating a notebook overlay.
function visitComparison(p,indices){
 const [a,b]=indices.map(i=>p?.data[i]);
 if(!a?.overseas||!b?.overseas||!matches(a,b)||conditionKey(a)!==conditionKey(b))return;
 const series=[a,b].map((d,i)=>({...d,label:'D'+(MX.cal[d.w].y-2)+(i?' 今回':' 前回')+'　'+d.label}));
 return {theoryComparison:true,name:specs[b.output].title+'　再現性の確認',series};
}
function after(s){
 const m=s.m,th=m.theory;
 for(const j of th.jobs.filter(j=>j.end<=m.w))finish(s,j);
 th.jobs=th.jobs.filter(j=>j.end>m.w);
 // Let the draft result and its rewards finish before the professor speaks.
 const written=/^paper:write:(\d+)$/.exec(m.action?.id||'');
 if(written){
   const i=Number(written[1]),p=m.projects[i];
   if(p&&main(p)&&MPaper.manuscript(m,i)?.progress===4)propose(s,p,false);
 }
}
function forceHand(s){
 const m=s.m,h=m.theory.jobs.find(j=>j.method===0);
 if(!h)return;
 const left=h.weeks-(m.w-h.start-(h.pauses||0));
 const previous=h.end;
 Object.assign(h,handSchedule(s,m.w+Number(!!m.force),left));
 if(m.force){
   h.pauses=(h.pauses||0)+1;
   say(s,'me','今週は'+m.force.label+'。手計算はひと休みだ。終了予定は'+endLabel(m,h.end)+'だ。','手計算の予定を調整');
   return;
 }
 if(h.end!==previous)say(s,'me','手計算の続きを進めよう。新しい終了予定は'+endLabel(m,h.end)+'だ。','手計算の予定を調整');
 MX.force(s,'theory:hand','手計算を続ける','計算ノートを開く。');
}
function calendar(s,w){
 const out=[];
 if(s.m.theory.application===w&&!s.m.theory.account)out.push('共同利用計算機の利用開始予定（同時実行枠＋1）');
 if(busy(s,w)==='定期メンテナンス')out.push('学内計算機メンテナンス');
 for(const j of s.m.theory.jobs)if(j.end===w)out.push(methods[j.method]+' 終了予定');
 for(const p of s.m.projects)if(p.request&&!p.request.result&&p.request.due===w)out.push('実験結果の連絡予定');
 return out;
}
// Multiple notebooks for the same prediction refer to one initial experiment.
// Carry the measured points forward by reference week. Append any subsequent
// experiments so that figures and publications still point to the same series.
function shareMeasurements(m){
 for(const p of m.projects){
   if(!main(p)||!study(p)?.initial||p.reference||p.request?.result)continue;
   const other=m.projects.find(a=>a!==p&&main(a)&&a.key===p.key&&a.request&&!a.request.result);
   if(other)p.referenceDue=other.request.due;
   else delete p.referenceDue;
   const original=m.projects.find(a=>a!==p&&main(a)&&a.key===p.key&&a.request?.result&&!a.request.replication);
   if(!original)continue;
   const {week,result}=original.request;
   p.reference={week,result,coauthors:[...(original.coauthors||original.experiments[0]?.contributors||[])]};
   if(p.request)p.request.replication=true;
   for(const d of original.experiments){
     if(d.historical||d.replication)continue;
     p.experiments.push({...d,w:d.w||week,historical:true,label:'前回の実験値'});
   }
 }
}
// An M2 result has the same identity whether it arrived before doctoral
// entry, after entry, or before a second sample was requested.
function citedMeasurements(p,figures){
 return (figures||[]).map(f=>p.experiments?.[p.overlays?.[f.overlay]?.expId]).filter(Boolean);
}
function referenceAuthors(m,p){
 const ref=previous(p,m);
 if(!ref)return [];
 if(ref.coauthors?.length)return ref.coauthors;
 const original=ref===p.request?p:m.projects.find(t=>t!==p&&main(t)&&t.key===p.key&&
   !t.request?.replication&&t.request?.week===ref.week&&t.request?.result===ref.result);
 return original?.coauthors||original?.experiments[0]?.contributors||[];
}
function previousAuthors(m,a,editing=false){
 const p=m.projects[a.project];
 if(!a.first||p?.kind!=='theory'||!study(p)?.initial)return [];
 // Authorship follows the measured series, independently of the verdict.
 // A submitted paper keeps its original byline, including legacy editions.
 return [...new Set(citedMeasurements(p,a.figures).flatMap(d=>{
   if(!editing&&a.sent&&(!d.ok||!d.historical))return [];
   return d.contributors||(d.historical?referenceAuthors(m,p):p.coauthors)||[];
 }))];
}
// Share this check between the estimated level, completed draft and byline.
// Each experiment can be credited to one paper, even across notebooks.
function confirmationFor(m,p,figures,a){
 if(a?.confirmation&&!a.confirmation.viaComparison)return a.confirmation;
 const ref=previous(p,m);
 const used=week=>week!=null&&m.papers.some(b=>b!==a&&b.first&&m.projects[b.project]?.key===p.key&&
   (b.confirmation?.week===week||!b.confirmation&&!b.followupPaper&&b.levelReason?.includes('理論予言の実証 +2')));
 // A continued notebook carries its result in the text, even when all
 // panels are calculations. A separate notebook must cite a comparison.
 const current=p.confirmed&&!masterResult(p,m)&&!used(p.request?.week);
 if(ref?.result==='confirmed'&&!used(ref.week)){
   const cited=citedMeasurements(p,figures).some(d=>d.ok&&!d.recheck&&!d.replication&&(d.historical||ref===p.request));
   if(cited||thesisReturn(p,m)&&!current)
     return {week:ref.week,coauthors:[...referenceAuthors(m,p)],viaComparison:cited};
 }
 if(current)
   return {week:p.request?.week,coauthors:[...(p.coauthors||[])]};
}
function signDraft(m,a){
 const p=m.projects[a.project],previous=previousAuthors(m,a,true);
 const credit=confirmationFor(m,p,a.figures,a);
 if(credit)a.confirmation=credit;else delete a.confirmation;
 const current=!study(p)?.initial?p.coauthors:[];
 const names=[...new Set([...previous,...(credit?.coauthors||[]),...(current||[])])];
 if(names.length)a.coauthors=names;else delete a.coauthors;
 if(previous.length&&!credit)a.previousOnly=true;else delete a.previousOnly;
}
// Look up the people behind *this manuscript's* observations. The
// current project may have received a new batch since the paper was sent.
function copyContacts(s,a){
 const m=s.m,p=m.projects[a.project],t=study(p);
 if(!t||!a.first)return [];
 const cited=citedMeasurements(p,a.figures);
 const matchesInPaper=new Map();
 for(const f of a.figures||[]){
   const o=p.overlays?.[f.overlay];
   if(!o||o.expId==null||!p.experiments?.[o.expId]||!o.ids?.every(i=>p.figs[i]))continue;
   if(bonuses(p,[f]).agreement)matchesInPaper.set(p.experiments[o.expId],f.overlay);
 }
 const byline=new Set([...(a.coauthors||[]),...previousAuthors(m,a)]);
 const contacts=[];
 for(const id of colleagues[t.lab]||[]){
   const name=MX.who(s,id)?.name;
   if(!name||!byline.has(name)||!MSocial.sameUniversity(s,id))continue;
   const confirmation=a.confirmation?.coauthors?.includes(name);
   const rows=cited.filter(d=>{
     if(d.contributors?.length)return d.contributors.includes(name);
     if(d.recheck)return p.request?.week===d.w&&p.request.who===id;
     if(d.historical)return referenceAuthors(m,p).includes(name);
     return t.initial&&p.request?.who===id;
   });
   if(!confirmation&&!rows.length)continue;
   const match=rows.find(d=>matchesInPaper.has(d));
   const week=match?.w??rows[0]?.w??a.confirmation?.week;
   contacts.push({id,when:week?MX.date(week):'',overlay:matchesInPaper.get(match),confirmation});
 }
 return contacts;
}
const followUps={
 '二つ目の超伝導ドーム':'0.6 GPa付近を³He冷凍機で0.4 Kまで測る',
 '共鳴モードの出現':'2 Kで中性子を使って、1.9 meV付近の鋭いピークを探す',
 '磁化の符号反転':'電流密度を細かく変えて磁化が反転する点を探す',
 '非相反応答の増幅':'発熱を抑え、45°と225°でシフトの絶対値を比べる'
};
const featureName=d=>d.specialName||d.discovery;
function nextFeature(p){
 return p.figs.find(f=>followUps[featureName(f)]&&!p.experiments.some(d=>d.recheck===featureName(f)));
}
const prediction=(p,f)=>!featureName(f)&&(study(p).checks[0]===f.output||p.key==='multipole'&&f.output==='order');
const applicable=p=>main(p)&&(study(p).initial?p.figs.some(f=>prediction(p,f)):!!nextFeature(p));
// The original measurement can arrive before or after the D1 topic menu.
// Keep a late reply on the current draft until the player actually orders a repeat.
const thesisReturn=(p,m)=>p.doctoralContinuation||
  (m?.doc&&p.origin==='master'&&MScience.thesisSubject(m,m.projects.indexOf(p)));
const masterResult=(p,m)=>thesisReturn(p,m)&&study(p).initial&&!p.reference&&
  p.request?.result&&!p.request.replication&&(p.request.sent??p.request.week)<=104;
const previous=(p,m)=>p.reference||(masterResult(p,m)?p.request:null);
// Both notebooks can see the original measurement. A second sample is
// requested only once per prediction, including after its report arrives.
const repeatElsewhere=(m,p)=>m?.projects.find(a=>a!==p&&main(a)&&a.key===p.key&&a.request?.replication);
const available=(p,m)=>applicable(p)&&(study(p).initial?
  (!p.request||masterResult(p,m))&&!repeatElsewhere(m,p)?.request.result:
  !p.request||p.request.result);
function dataTags(p,d,m){
 const labels=[];
 if(d.discovery)labels.push('新発見');
 if(p.experiments.some(e=>matches(d,e)))labels.push('実験値あり');
 if(study(p).initial&&(!p.request||masterResult(p,m))&&!repeatElsewhere(m,p)&&prediction(p,d))labels.push(previous(p,m)?'追試の依頼に使える図':'検証依頼に使える図');
 return labels.map(text=>'・'+text).join('');
}
const pendingElsewhere=(m,p)=>study(p).initial&&m.projects.some(a=>a!==p&&a.key===p.key&&a.request&&!a.request.result);
const historyText=(p,m)=>previous(p,m)?'前回の実験では'+(previous(p,m).result==='confirmed'?'予言を確認。':'未確認。'):'';
// D3/D4 can extend if the degree was not awarded. A master's experiment
// can still report in D1, including in the original master's notebook.
function afterStudy(m,due=m?.w+8){
 if(!m||due<=MX.limit(m))return '';
 if(m.doc)return m.doc.degree?.passed?'修了後':m.y>=7?'年度末以降':'';
 return m.career?.route==='job'||m.career?.deferred||m.thesis?.failed?'年度末以降':'';
}
// Crossing a possible graduation date is not a commitment to D4 or D5.
function reportDate(m,due){
 const date=MX.cal[due];
 if(!date)return due>364?'在学期間後':MX.date(due);
 return m&&due>MX.limit(m)?'来年度の'+date.month+'月第'+date.week+'週':MX.date(due);
}
function requestTiming(m){
 const end=afterStudy(m);
 if(end)return '結果は8～26週後。'+end+'に研究室へ届くため、今のプレイでは受け取れません。';
 if(m.w+26<=MX.limit(m))return '結果は8～26週後。';
 const later=m.w+8>MX.limit(m)?'結果は来年度に届きます。':'来年度に届く場合があります。';
 const final=afterStudy(m,m.w+26);
 const note=final?'年度を越えると、今のプレイでは結果を確認できません。':
   m.doc?'今年度で修了する場合、結果が届く前に卒業することがあります。':'博士に進めば、引き続き結果を受け取れます。';
 return '結果は8～26週後。'+later+note;
}
const sendDescription=m=>'相談に1週。'+requestTiming(m)+(afterStudy(m)?'':'検証を待たずに投稿もできます。');
const measurementPlans={
 orders:'中性子回折で磁気構造因子に対応する散乱強度を、非弾性中性子散乱でスピン励起スペクトルを調べよう。波数は計算のピーク位置、'+spinCut+'に固定するよ。磁化率の温度依存性と磁化曲線も一緒に送るよ。',
 gap:'NMRで核磁気緩和率（1/T₁）とナイトシフトの温度変化を追おう。電子比熱のデータも送るから、ギャップに節があるか調べてみてね。',
 topology:'ARPESでバンド構造を調べよう。バンド分散とフェルミ面、両方のデータを送るよ。',
 multipole:'秩序変数が急に変わるなら、NQRの線がどう分かれるか見てみよう。分裂幅と、磁化率や比熱の温度変化を送るよ。',
 predict:'うちで合成してみようか。置換量を変えて、どの組成で超伝導転移温度が高くなるか調べてみるよ。'
};
const homeConsultation={
 gap:{
   question:'先生、ちょっとこの図、見てもらえますか？　ギャップに節があると、低温で1/T₁がこんなに下がるんです。NMRで確かめられそうですか？',
   reply:'お、面白いね。じゃあ、うちで核磁気緩和率（1/T₁）とナイトシフトを測ってみようか。電子比熱も一緒に見たいね。',
   askBack:'お疲れさま！　低温のところ、どうだった？',
   confirmed:'見て、ここ！　低温で1/T₁が温度のほぼ3乗で下がってるやろ？　送ってくれた図、思わず見返したわ。',
   missed:'低温まで測ってみたんやけど、1/T₁は計算みたいには下がらへんかったんよ。ゼロ磁場の比熱は8 Kで跳んでるんやけどなあ。'
 },
 multipole:{
   question:'先生、磁化率に何も出なくても、NQRなら分かるかもと思って。9 Kのあたりで線が二つに分かれないか、見てもらえませんか？',
   reply:'なるほど、ここで秩序変数が跳ぶんやね。じゃあ、NQRの分裂幅を追ってみようか。磁化率と比熱も一緒に測っておくよ。',
   askBack:'ありがとう！　9 Kのあたり、線はどうなった？',
   confirmed:'9 Kでな、NQRの線がぱっと二つに分かれてん！　磁化率には何も出てへんのに、面白いやろ？',
   missed:'9 Kの前後を細かく測ってみたんやけど、NQRの線は分かれへんかったんよ。比熱には山があって、磁化率は滑らかなままやねん。'
 }
};
// A discovery plotted before graduation still refers to its original
// specimen. Later calculations can use the strained specimen in this notebook.
function followUpSample(p,row){
 if(!p.strainStudy||!row)return '';
 const d=Number.isInteger(row.data)?p.data[row.data]||row:row;
 return d.strainStudy?'博士で届いた試料（面内ひずみ0.3％）':'修士の試料（ひずみなし）';
}
function followUpCondition(p,row){
 const specimen=followUpSample(p,row);
 return specimen?specimen+((row.output==='dynamic'||row.recheck==='共鳴モードの出現')?'・2 K':'')+'　':'';
}
function measurementOffer(s,p,extra){
 const sampleLine=followUpSample(p,extra);
 return (sampleLine?sampleLine+'を使おう。':'')+measurementProposal(s,p,extra);
}
function measurementProposal(s,p,extra){
 const t=study(p);
 if(formerAdvisor(s,t)){
   if(extra){
     const plan=featureName(extra)==='非相反応答の増幅'?'発熱を抑えて、45°と225°でシフトの大きさを比べてみるよ。':'電流密度を細かく変えて、磁化の向きが変わるところを探してみるよ。';
     return 'そこが気になったんやね。じゃあ、'+measurements([extra.output])+'をもう一度測ろうか。'+plan;
   }
   if(previous(p,s.m))return 'うん、そこは気になるよね。別の試料で、'+measurements(t.checks)+'を前と同じ条件で測ってみようか。';
   if(homeConsultation[p.key])return homeConsultation[p.key].reply;
 }
 if(extra&&featureName(extra)==='二つ目の超伝導ドーム')
   return '前の測定は2 Kまでだったから、見逃していたかもしれないね。今度は³He冷凍機で0.4 Kまで冷やして、0.6 GPa付近の'+measurements([extra.output])+'を細かく調べようか？';
 if(extra)return measurements([extra.output])+'を確かめよう。'+followUps[featureName(extra)]+'のはどうかな。';
 if(previous(p,s.m))return '別のロットの試料で、'+measurements(study(p).checks)+'を前回と同じ条件で調べようか？';
 return measurementPlans[p.key];
}
function experiment(s,p){
 const t=study(p),person=partner[t.lab],goal=t.checks[0];
 if(!available(p,s.m)||pendingElsewhere(s.m,p))return;
 const extra=!t.initial&&nextFeature(p),again=previous(p,s.m),familiar=formerAdvisor(s,t);
 if(extra){
   say(s,'me',featureName(extra)==='二つ目の超伝導ドーム'?'低圧側にも「二つ目の超伝導ドーム」が出ました。計算では転移温度が2 Kを下回りそうです。もう少し低温まで測れますか？':
     familiar?'先生、この前のデータで、もう一つ気になるところがあって。計算に「'+featureName(extra)+'」が出たんです。もう少し詳しく測れそうですか？':
     '計算で「'+featureName(extra)+'」が現れました。初めのデータでは判断できません。追加で調べられますか？','追加測定の相談');
 }else if(again){
   say(s,'me',familiar?'先生、前回はありがとうございました。'+(again.result==='confirmed'?'別の試料でも同じように見えるか、もう一度お願いしてもいいですか？':'あれからずっと気になってて。試料を替えて、もう一度お願いできませんか？'):
     historyText(p,s.m)+'別の試料でも同じ結果になるか、確かめたいんです。','実験の再現性');
 }else{
   say(s,'me',familiar&&homeConsultation[p.key]?.question||t.clue,'実験を相談する');
   if(p.key==='predict'){
    say(s,person,'へえ、面白いね。まだ誰も作っていない物質なの？','候補物質の話');
    say(s,'me',p.data.some(d=>d.output==='stability')?'はい。計算では結晶構造も安定するはずです。':'はい。まずは結晶として安定かどうかも気になっています。','候補物質の話');
   }
 }
 const direct=p.figs.findIndex(f=>f.output===goal&&!featureName(f));
 const f=extra?p.figs.indexOf(extra):direct>=0?direct:p.figs.findIndex(f=>prediction(p,f));
 const q=ask(s,person,measurementOffer(s,p,extra),[
  choice('send',extra?'追加測定をお願いする':again?'別試料で追試をお願いする':'実験をお願いする',sendDescription(s.m)),choice('later','もう少し自分で考える','週は進みません。')],lab(p)+'との打ち合わせ');
 q.figure={project:s.m.active,index:f};
}
function send(s,p){
 const m=s.m,t=study(p);
 if(!available(p,m)||pendingElsewhere(m,p)||m.stage!=='plan')return;
 const f=!t.initial&&nextFeature(p);
 if(masterResult(p,m))archiveExperiment(m,p);
 MX.beginAction(s,'theory:send',f?'追加測定を依頼':p.reference?'別試料で追試を依頼':'実験による検証を依頼','social');
 const wait=MX.int(s,8,26);
 p.request={sent:m.w,due:m.w+wait,lab:t.lab,who:colleague(s,t),outputs:f?[f.output]:[...t.checks]};
 if(f)Object.assign(p.request,{recheck:featureName(f),output:f.output,strainStudy:!!(p.data[f.data]||f).strainStudy});
 if(p.reference)p.request.replication=true;
 if(t.initial)shareMeasurements(m);
 const familiar=formerAdvisor(s,t),end=afterStudy(m,p.request.due);
 say(s,'me',familiar?'ありがとうございます！　あとで計算の条件も送りますね。':'本当ですか！　ぜひお願いします！','実験の依頼');
 const response=end?'結果が出るのは'+end+'だね。研究室に送るので、後輩にこの図のことを伝えておいてくれる？':
   reportDate(m,p.request.due)+(familiar?'ごろに連絡するね。また研究室にも顔を出してな。':'ごろに連絡します。解析や執筆も進めておいてね。');
 const reply=say(s,partner[t.lab],(familiar?'うん、助かるよ。':'図をありがとう。')+response,'実験の依頼');
 MX.sceneReward(s,reply,()=>{MX.gain(s,'talk',2);MX.gain(s,'energy',-3);});
 offerWhileWaiting(s,p);
}
function extraReport(s,p,r,ok,subject){
 const contributors=measurementAuthors(s,study(p),r.who);
 const d=sample({...p,strainStudy:r.strainStudy},r.output,{w:r.week,recheck:r.recheck,contributors},true,ok);
 p.experiments.push(d);
 // An additional measurement can involve the original researcher's
 // successor. Keep both contributions without editing a submitted paper.
 const contributor=MX.who(s,r.who)?.name;
 if(contributor&&p.coauthors&&!p.coauthors.includes(contributor))p.coauthors=[...p.coauthors,contributor];
 const title='「'+r.recheck+'」';
 const specimen=followUpSample(p,r);
 if(specimen)subject+=specimen+'の結果です。';
 if(r.recheck==='二つ目の超伝導ドーム'){
   const result=ok?'0.6 GPa付近で、2 Kより低いところに転移が見えました！　'+title+'を確認できました。':'低圧側では転移が見えず、'+title+'は確認できませんでした。';
   say(s,r.who,subject+'³He冷凍機で0.4 Kまで冷やして、'+measurements([d])+'を測り直しました。'+result,'追加測定の結果');
 }else if(r.output==='dynamic'&&!p.experiments.some(a=>!a.recheck&&matches(a,d))){
   const result=ok?'1.9 meV付近に鋭いピークが出ました！　'+title+'を確認できました。':'1.9 meV付近に鋭いピークは見えず、'+title+'は確認できませんでした。';
   say(s,r.who,subject+'今回は2 Kで'+measurements([d])+'を調べました。'+result,'追加測定の結果');
 }else if(classmate(s,study(p),r.who)){
   const angle=r.recheck==='非相反応答の増幅';
   const result=angle?(ok?'今度は45°と225°で、シフトの大きさにはっきり差が出たよ！　予想してた非相反応答の増幅、これやね！':'何回か測ったんやけど、45°と225°でシフトの大きさに差があるとまでは言えへんかったわ。'):
     (ok?'ほんまに磁化の符号が反転したよ！　電流の向きは変えてへんのに、面白いなあ。':'磁化の向きが変わるところまでは見えへんかったわ。');
   say(s,r.who,subject+measurements([d])+'、測り直してみたで。'+result,'追加測定の結果');
   say(s,'me',ok?'ありがとう！　すぐに計算の図と重ねてみるね。':'何度もありがとう。前のデータと一緒に、もう一回見てみよう。','追加測定のお礼');
 }else{
   say(s,r.who,subject+measurements([d])+'を測り直しました。'+(ok?'追加測定で'+title+'を確認しました！':'追加測定でも'+title+'は確認できませんでした。')+'前のデータと見比べてください。','追加測定の結果');
 }
 if(!ok){p.inspired=true;MX.gain(s,'read',2);}
 say(s,'prof',ok?'新しい測定点を予言の図に重ねてみよう。計算とどこまで合うか、楽しみだね。':'測定点を重ねて、ずれがどこから生じているのか考えよう。計算だけでも発表できるよ。','追加測定を受けて');
}
function coauthorAdvice(m,p){
 const project=m.projects.indexOf(p),papers=m.papers.filter(a=>a.first&&a.project===project);
 const draft=papers.find(a=>a.status==='draft'&&!a.sent);
 const printed=papers.filter(a=>a.sent).sort((a,b)=>b.sent-a.sent)[0];
 if(!draft&&printed)return '投稿済みの原稿には、この結果が間に合わなかったね。'+(printed.status==='rejected'?
   '次の投稿に向けて原稿を推敲するときに、今回の結果を加えて、実験の先生たちにも共著に入ってもらおう。':
   '届いた測定点と計算を重ねて、次の発表で見せよう。');
 if(draft&&p.request?.replication&&draft.confirmation?.week===p.reference?.week){
   const added=p.coauthors.filter(name=>!draft.coauthors?.includes(name));
   return '今の原稿には前回の実証結果を使っているね。今回の追試も載せるなら、推敲で追試の比較図を加えよう。'+
     (added.length?added.join('さんと')+'さんにも共著の相談をしよう。':'二つの試料で何が変わらなかったか、説明できるといいね。');
 }
 if(masterResult(p,m))return '今回の実験結果も本文に書いて、'+p.coauthors.join('さんと')+'さんも共著に入れよう。';
 return (draft?'この原稿では':'論文にまとめるときは、')+p.coauthors.join('さんと')+'さんも共著に入れよう。実験の点と計算を重ねた図も見てみたいね。';
}
function report(s,p){
 const t=study(p),r=p.request,m=s.m;
 const ok=MX.roll(s)<(s.flags?.superEasy?1:Math.min(.9,.54+s.stats.analysis*.001+(p.byHand?.08:0)));
 r.result=ok?'confirmed':'negative';r.week=m.w;
 r.who??=colleague(s,t);
 const peer=classmate(s,t,r.who);
 const transferred=MX.who(s,r.who)?.formerLab===t.lab;
 if(transferred)say(s,r.who,peer?'今は別の研究室におるけど、あの測定は最後まで一緒にやるって決めててん。':
   '研究室は移りましたが、この測定は引き続き私も担当しています。'+lab(p)+'のみんなと結果をまとめました。','共同研究の続き');
 if(peer)MSocial.see(s,r.who);
 const subject=p===here(s)?'':'「'+p.title+'」'+(peer?'の話やけど、':'の件です。');
 if(r.recheck)return extraReport(s,p,r,ok,subject);
 const reportText={orders:'予想した波数に磁気ピークが出ました！　スピン励起も'+spinCut+'で測りました。',gap:'低温の緩和率、予言どおり温度のほぼ3乗で下がっています！',topology:'Γ点の両側でバンドがフェルミ準位を横切っています。フェルミ面の大きさも計算と合いました！',multipole:'NQRの線が9 Kで急に二つに分かれました！　磁化率は滑らかなままです。',predict:'出ましたよ、超伝導！　しかも予想にかなり近い温度です！'};
 const news=peer?(r.replication?'別の試料でも測ってみたで。':'頼まれてた測定、昨日やっと終わってん！'):
   (r.replication?'別の試料での追試が終わりました。':'お願いされていた実験、昨日ようやく終わりました！');
 say(s,r.who,subject+news,lab(p)+(transferred?'との共同研究':'からの連絡'));
 const talk=peer&&homeConsultation[p.key];
 say(s,'me',talk?talk.askBack:'どうでしたか……？','待っていた返事');
 const negative=p.key==='orders'?'回折のピークは予想と違う波数に出ました。計算と同じ'+spinCut+'で見ると、励起の山はどちらも3 meV付近です。強度の規格化も確認しましょう。':p.key==='gap'?'ゼロ磁場で比熱の跳びは見えましたが、低温の緩和率は予想した温度依存性になりませんでした。':
   p.key==='multipole'?'9 Kに比熱の山があり、磁化率は滑らかです。ただ、NQRの線が分かれる様子は確認できませんでした。':
   p.key==='topology'?'フェルミ面は見えましたが、計算より大きいです。バルクのバンドとの区別も必要で、表面由来かどうかはまだ分かりません。':
   p.key==='predict'?'0.4 Kまで冷やしましたが、どの組成でも超伝導への転移は見えませんでした。':
   '残念ながら予想した特徴は確認できませんでした。条件を一緒に見直せませんか？';
 const answer=talk?(ok?talk.confirmed:talk.missed):(ok?reportText[p.key]:negative);
 say(s,r.who,answer,'実験結果の報告');
 const contributors=measurementAuthors(s,t,r.who);
 const rows=requested(t,r).map(k=>sample(p,k,{w:m.w,contributors,...(r.replication?{replication:true}:{})},true,ok));
 p.experiments.push(...rows);
 const data=(r.replication?'別の試料で調べた':'')+measurements(rows);
 say(s,r.who,data+(peer?'、まとめて送るね。':'のデータを送ります。計算と比べてみてください。'),lab(p)+'から届いたデータ');
 if(peer)say(s,'me',ok?'ありがとう！　さっそく計算と重ねてみるね。':'うん、見よう。測ってくれてありがとう。計算の条件も見直しておくね。','測定のお礼');
 if(r.replication){
   const same=p.reference?.result===r.result;
   say(s,'prof',p.key==='topology'&&!ok&&!same?'前回と逆の結論を急がずに、今回の試料で表面とバルクを分けられなかった理由を探ろう。フェルミ準位を横切る波数は、前の試料とどう違う？':
    same?'別の試料でも前と同じ結果だね。試料を替えても変わらない点をまとめよう。':
    historyText(p,s.m)+'今回は結果が逆だね。試料の組成や結晶の質に違いがないか、前のデータと見比べてみよう。','追試と前回の結果');
 }
 shareMeasurements(m);
 if(ok){
  p.confirmed=true;m.theory.confirmed=true;
  p.coauthors=contributors;
  // A draft on the desk may change. Never rewrite a sent manuscript.
  for(const a of m.papers)if(a.first&&a.project===m.projects.indexOf(p)&&a.status==='draft'&&!a.sent&&a.figures?.length){
    const grade=MScience.paperAssessment(s,p,a.edits||0,a.figures,a);
    a.lv=grade.level;a.levelReason=grade.levelReason;signDraft(m,a);
  }
  say(s,'me',r.replication?'今回の試料では確かに現象が見えた。前回の条件と並べてみよう。':p.key==='predict'?'本当に……！？　自分の計算で予言した物質が、本当に超伝導になったんだ……！':'ノートの中にしかなかった予想が、本当に実験で見えたんだ！','理論予言の実証');
  say(s,m.y<=5?'nagi':'prof','おめでとう！　黒板の前で悩んだ日、覚えてる？　今日はみんなでお祝いしよう！','黒板から実験室へ');
  say(s,'prof',coauthorAdvice(m,p),'共同研究の成果');
 }else{
  p.inspired=true;MX.gain(s,'read',2);
  say(s,'prof',p.key==='topology'?'表面由来かは未確認だね。バルクのバンドとどこで重なるのかを計算してみよう。理論だけでも論文にはできるよ。':
    '合わなかった点も、模型の限界を教えてくれる。比較図で確かめて、次は手法や精度を変えて計算してみよう。理論だけでも論文にはできるよ。','実験と予言の食い違い');
  say(s,'me',p.key==='topology'?'そうか、二つの分散が離れる波数を先に探して、測る場所を提案すれば……。':
    '理論と実験で何が違ったんだろう。そうか、別の近似で計算してみたら……。','新しい計算のひらめき');
 }
}
// After all four methods have been introduced, cycle independently of
// the gameplay random streams. Each subject has its own reading notebook.
const readingQuestions={
 orders:['二つの候補のエネルギー差はどこで符号を変える？','磁化率の山はどの温度に現れる？','磁化の段差が消える条件も調べたい。','ピークの波数から実空間の周期を求めてみよう。','二つの励起のうち、相互作用に敏感なのはどちらだろう。'],
 gap:['節の向きは結晶の対称性からどこまで絞れる？','低エネルギーの状態密度は不純物にどれくらい敏感だろう。','比熱と緩和率を同じギャップで説明できるかな。','ナイトシフトの軌道成分をどう見積もっている？','緩和率の温度依存性を比べる範囲をそろえよう。'],
 topology:['表面とバルクの分散を区別できる波数はどこかな。','状態密度の山に対応するバンド端を探してみよう。','フェルミ面と分散の交点は合うかな。','ベリー曲率はどの波数に集中するんだろう。','ギャップが閉じる前後で状態がどう変わるか追いたい。'],
 multipole:['NQRの線が分かれるにはどの対称性が破れる？','どの結晶場準位が四極子感受率に効くんだろう。','転移のすぐ近くで秩序変数が跳ぶかを確かめたい。','磁化率に異常がない場合も四極子秩序を検討できる。','比熱の山だけで秩序の種類まで決められるかな。'],
 predict:['構造の安定性は格子体積にどのくらい敏感だろう。','鞍点に近いバンドはどれだろう。','置換でフェルミ面の形はどう変わるかな。','状態密度の山をフェルミ準位に近づけたい。','転移温度を上げる条件と結晶が安定する条件は重なる？'],
 highTc:['フェルミ準位を横切るバンドを数えてみよう。','二つのポケットを結ぶ波数が気になる。','50 K付近のナイトシフトの変化を見直そう。','ΓとMの周りで、ギャップが最大になる向きは同じかな？','緩和率の低下をギャップの異方性から説明できるかな。'],
 response:['スピン軌道相互作用を切ると何が残る？','反対の波数でスピンがどう向くか見比べたい。','電流を反転したときに打ち消し合う成分を探そう。','角度の原点は結晶のどの軸だろう。','発熱の寄与と電流に比例するシフトを分けてみよう。'],
 photo:['分散を切る方向を実験とそろえよう。','状態密度の山と分散の平らな部分を照らし合わせたい。','光の偏光を替えると見えるポケットも変わる？','ピークの幅には装置の分解能も効いていそうだ。','フェルミ面を一周してギャップのばらつきを調べたい。'],
 state:['ギャップの最小値と最大値を比べてみたい。','状態密度の立ち上がりは最小ギャップと合う？','比熱の跳びから何が分かるか整理しよう。','中性子散乱の強度は温度を変えても同じかな。','共鳴の候補を絞るには転移の上下を比べたい。'],
 compound:['バンド端は置換でどちらに動くだろう。','新しいポケットが生まれる組成を探したい。','状態密度の変化だけで転移温度を説明できる？','転移温度が最も高くなる組成に注目しよう。','磁気秩序と共存するとギャップはどう変わるかな。'],
 pressSC:['加圧でバンド幅がどれだけ変わるか比べたい。','最適圧力の両側でもギャップの形は同じかな。','状態密度の極大はどの圧力にある？','磁気秩序の消失点とドームの頂点の距離が気になる。','低圧側も圧力の刻みを細かくしてみよう。']
};
const readingStarts=['図の説明を読み返した。','補足資料に面白い比較があった。','総説の余白に疑問を書き込んだ。','二つの論文を並べてみた。','引用元の論文までたどってみた。','著者が最後に挙げた課題が気になる。','セミナーで聞いた話とつながった。','先行研究の式をノートに写して考えた。','古い論文に、今でも使えそうな考え方がある。','計算の仮定に線を引いた。','実験の論文にもヒントがあった。'];
function readingNote(p){
 const n=p.readingNoteIndex||0;
 p.readingNoteIndex=n+1;
 const questions=readingQuestions[p.key],items=study(p).items;
 const recent=p.figs.at(-1);
 const index=items.indexOf(recent?.output);
 const lead=index>=0&&n%13===0;
 const prefix=lead?'「'+specs[items[index]].title+'」の図と論文を見比べた。':readingStarts[n%readingStarts.length];
 return prefix+questions[lead?index:n%questions.length];
}
function affinity(s,p,focus=false){
 const t=study(p),i=focus?methods.findIndex((_,i)=>t.fit[i]==='◎'&&!p.known.includes(i)):-1;
 const k=i>=0?i:methods.findIndex((_,i)=>!p.known.includes(i));
 if(k<0)return readingNote(p);
 p.known.push(k);
 return '「'+p.title+'」と'+methods[k]+'の相性は'+t.fit[k]+'。'+[
  'まず解ける極限を押さえれば、数値計算を検算できるね。','秩序が育つ場所を広く探してみよう。揺らぎを落としている点には注意だね。','小さな系の量子効果を丁寧に追える。大きさを変えた検算もしてみよう。','結晶の情報から電子状態を出発点にできるね。'][k];
}
function discuss(s){
 const p=here(s);
 if(main(p)&&p.known.length<4){
   const local=MSocial.sameUniversity(s,'nagi');
   globalThis.MPaper?.helped?.(s,p,'nagi','theory');
   MX.say(s,'nagi',affinity(s,p,true),local?'room':'home',local?'円と黒板の前で':'円と画面を共有して');
 }
}
function work(s,p,kind,d){
 const read=kind==='read';
 if(!read&&(!d||d.analyzed))return;
 const great=MScience.outcome(s,p,read?'read':'analysis');
 const mug=MLife.has(s,'mug');
 MX.gain(s,'energy',-(read?4:mug?3:5));
 if(read){
  const bonus=MLife.useBook(s,'read')+Number(has(s,'Matter'));
  MX.gain(s,'read',(great==='great'?5:3)+bonus);
  p.reading++;
  if(great!=='miss'){
    const alreadyInspired=!!p.inspired,msg=affinity(s,p);
    if(great==='great'||has(s,'Field')&&MX.roll(s)<.25)p.inspired=true;
    say(s,'me',msg+(!alreadyInspired&&p.inspired?'　次に試したい計算が浮かんできた。':''),'文献調査'+(great==='great'?'・大成功':''));
  }else say(s,'me','付録に入った途端、添字が増えて先に進めなかった。次は記号の一覧を作ってから読もう。','文献調査');
  return;
 }
 if(great==='miss'){
   MX.gain(s,'analysis',3+Number(MX.has(s,'graphbook')));
   say(s,'me','縦軸の規格化が合わない。元の出力は残っているので、解析をやり直そう。','解析失敗');return;
 }
 d.analyzed=true;delete p.pick;
 const f={...d,specialName:d.discovery,discovery:undefined,data:p.data.indexOf(d),key:'single:'+(p.data.indexOf(d)+1),outcome:great};
 const score={lv:d.lv,levelReason:'計算データ Lv.'+d.lv};
 if(great==='great')MScience.addGrade(score,'大成功',1);
 const pc=MScience.figureItems(s,f,score,15);
 MX.gain(s,'analysis',(great==='great'?5:3)+(pc?2:Number(MX.has(s,'graphbook'))));
 Object.assign(f,score);
 const lv=f.lv;
 p.figs.push(f);
 if(d.discovery){
   s.m.theory.plotted=true;
   const note=d.output==='index'?'Z₂指数が1の側がトポロジカル相だね。表面バンドがギャップを横切る様子を、バンド構造の図と見比べてみよう。':
     d.output==='upperCritical'?'ゼロ磁場では50 Kで超伝導になるね。温度を下げると上部臨界磁場はどう変わるかな？　磁気揺らぎが対形成に関わるかは、緩和率の図も使って考えよう。':
     '「'+d.discovery+'」を示す特別な図になったね。どの近似まで結論が保つかも確かめよう。';
   say(s,'prof',note,'新しい現象を図に');
 }
 const insight=MX.roll(s)<(d.method?.12:.3)+(has(s,'Board')?.12:0)+(has(s,'Chalk')?.08:0);
 if(insight){p.inspired=true;MX.gain(s,'exp',2)}
 const q=say(s,'me',d.observation+(insight?'　そうか、この極限から解き直せそうだ！':'')+(available(p,s.m)&&!pendingElsewhere(s.m,p)&&(study(p).initial?prediction(p,f):!!followUps[featureName(f)])?'　「交流」から'+lab(p)+'に相談しよう。':''),great==='great'?'解析大成功':'解析成功');
 q.figure={project:s.m.active,index:p.figs.length-1};q.plotResult=true;q.plotGrade={lv,levelReason:f.levelReason};
 if(d.overseas){
   const v=s.m.doc?.visitsAbroad?.find(v=>v.project===s.m.active&&v.start+3===d.w);
   if(v)MOverseas.sendVisitFigures(s,v);
 }
}
function overlayRows(p,item){
 if(item.verification)return p.checkPlots?.find(c=>c.key===item.verification)?.rows||[];
 return [...(item.ids||[]).map(i=>p.figs[i]),...(item.expId!=null?[p.experiments[item.expId]]:[])];
}
// A wide run gives more observables, but it does not change any one of
// their curves. Keep historical model and coupling IDs in old results so
// existing plots, manuscripts and the novelty check retain their meaning.
function conditionKey(d){
 return ['theory',d.output,d.model||0,d.parameter||0,d.method??1,d.fine?'fine':'normal',d.discovery||d.specialName||''].join('|')+(d.strainStudy?'|strain0.3':'');
}
function experimentKey(p,d){
 const suffix=d.recheck?'|extra:'+d.recheck:d.replication?'|replication:2':'';
 // Explicit fields and cuts (01-5, 02-3, 08-4) do not create new paper results.
 const conditions=d.output==='spin'?d.conditions?.replace('orders / '+spinSetting,'orders / 基準条件'):
   d.output==='heat'?d.conditions?.replace(/^gap \/ 0 T/,'gap / 基準条件'):
   d.output==='edc'?d.conditions?.replace(/^photo \/ Γ点 k = \(0, 0\)/,'photo / 基準条件'):d.conditions;
 return 'experiment:'+d.output+'|'+conditions+suffix;
}
function resultKeys(p,f){
 const overlay=p.overlays[f.overlay];
 const indices=f.sourceIndices||f.sourceFigures?.map(i=>p.figs[i]?.data)||[f.data];
 const rows=overlay?overlayRows(p,overlay):f.experiment?[f]:indices.map(i=>p.data[i]);
 return [...new Set(rows.filter(Boolean).map(d=>d.experiment?experimentKey(p,d):p.key+'|'+conditionKey(d)))];
}
const repeats=(p,ids)=>new Set(ids.map(i=>conditionKey(p.figs[i]))).size<ids.length;
function agreementStatus(rows){
 const exp=rows.find(d=>d.experiment);
 if(!exp)return {ok:false,text:''};
 if(supportingResult(exp))return {ok:false,supporting:true,text:'この測定だけでは予言の成否を判定できません。'};
 if(!exp.ok)return {ok:false,text:(exp.output==='edge'?'表面由来かどうかを確認できず、':'実験では予言を確認できず、')+'整合性の加点はありません。'};
 const theory=rows.filter(d=>!d.experiment);
 const matching=theory.filter(d=>(featureName(d)||'')===(exp.recheck||''));
 if(!matching.length){
   const feature=exp.recheck||featureName(theory[0]);
   return {ok:false,feature,text:exp.recheck?'追加測定で確認した「'+feature+'」を示す計算と比べよう。':
    '通常の測定では「'+feature+'」を確認できず、整合性の加点はありません。追加測定の結果と比べよう。'};
 }
 if(!matching.some(d=>!d.parameter))
   return {ok:false,text:'以前の結合1.1倍だけでは整合性の加点はありません。今の設定でもう一度計算し、実験と比べよう。'};
 const detail=matching.length===theory.length?'':exp.recheck?'追加測定と特殊な図の一致だけを評価します。':'通常の計算だけが一致。新しい現象はこの測定では未確認です。';
 return {ok:true,partial:!!detail,text:detail+'計算が実験と一致。論文の「実験との整合性」＋1の条件を満たします。'};
}
function comparisons(p){
 const keys=p.figs.map(conditionKey);
 return p.figs.map((f,i)=>i).filter(i=>p.figs.some((f,k)=>keys[k]!==keys[i]&&matches(f,p.figs[i]))||p.experiments.some(d=>matches(d,p.figs[i])));
}
const sameComparison=(a,b)=>(a.expId??null)===(b.expId??null)&&a.ids.length===b.ids.length&&a.ids.every(i=>b.ids.includes(i));
const experimentLevel=5;
function experimentName(d){
 return d.recheck?'追加測定':d.historical?'前回の実験':d.replication?'別試料の追試':'実験値';
}
const sampleName=d=>d.strainStudy?'面内ひずみ0.3％':'基準試料';
function experimentTitle(p,d){
 return lab(p)+'　'+plotTitle(d)+(p.strainStudy?'　'+sampleName(d):'')+(d.recheck?'　'+d.recheck:'');
}
// Keep only source indices in the pending choice. A measurement can be
// selected first, but every saved figure needs at least one calculation.
function pickComparison(s,{ids=[],expId=null,page=0}={}){
 const p=here(s),limit=MOverlay.limit,choices=[],used=new Set();
 if(!main(p))return;
 // Early saves could contain repeated calculations in the same overlay.
 // Deduplicate a working copy without rewriting the saved figure.
 ids=ids.filter(i=>{
   const f=p.figs[i];if(!f)return false;
   const key=conditionKey(f);
   if(used.has(key))return false;
   used.add(key);return true;
 });
 if(!p.experiments[expId])expId=null;
 const item={ids,expId},rows=overlayRows(p,item),n=rows.length,first=rows[0];
 const saved=n>=2&&p.overlays.some(o=>sameComparison(o,item));
 const figures=comparisons(p).filter(i=>ids.includes(i)||n<limit&&
   !used.has(conditionKey(p.figs[i]))&&(!first||matches(first,p.figs[i]))).map(i=>({figure:i}));
 const experiments=p.experiments.flatMap((d,i)=>{
   const show=expId!=null?expId===i:n<limit&&(first?matches(first,d):p.figs.some(f=>matches(f,d)));
   return show?[{experiment:i}]:[];
 });
 const pool=first?[...experiments,...figures]:[...figures,...experiments];
 const isSelected=c=>c.experiment!=null?c.experiment===expId:ids.includes(c.figure);
 const part=MOverlay.pageOf(pool,page);
 if(n===1)part.visible.sort((a,b)=>Number(isSelected(a))-Number(isSelected(b)));
 if(!n&&!part.start&&p.overlays.length)choices.push({id:'overlay:reuse',label:'保存した比較図から選び直す',config:{page:0}});
 if(n>=2&&!saved)choices.push(choice('save:'+ids.join(',')+':'+(expId??''),'この比較図を保存する（1週）'));
 for(const source of part.visible){
   const selected=isSelected(source),{figure:i,experiment:k}=source;
   const next=k!=null?ids:selected?ids.filter(j=>j!==i):[...ids,i];
   const exp=k==null?expId:selected?null:k;
   const label=k==null?'図'+(i+1):experimentName(p.experiments[k]);
   const desc=k==null?p.figs[i].title:experimentTitle(p,p.experiments[k]);
   const id='pick:'+next.join(',')+':'+(exp??'');
   choices.push({...choice(id,label,desc),source,config:{page:next.length+Number(exp!=null)<=1?0:part.page}});
 }
 choices.push(...part.nav(item));
 if(n)choices.push({id:'overlay:reset',label:'選び直す'});
 choices.push({id:'overlay:cancel',label:'解析・文献に戻る'});
 const names=[...(ids.length?['図'+ids.map(i=>i+1).join('・')]:[]),...(expId!=null?[experimentName(p.experiments[expId])+(p.strainStudy?'（'+sampleName(p.experiments[expId])+'）':'')]:[])];
 const status=!first?'最初の1枚を選ぶと、同じ物理量・条件で比べられる図が残る。同じ計算条件の図は1枚だけ選べるよ。':
   names.join('と')+'を選択中。'+(saved?'この組み合わせは保存済み。図を入れ替えて、別の条件でも比べてみよう。':
    !ids.length?'同じ物理量の計算結果を選ぼう。':n===1?'手法や精度の違う図や、実験の測定点を重ねよう。':
    n===limit?'上限の'+limit+'枚です。入れ替えるときは選択中の図を外そう。':'');
 const q=ask(s,'me',status,choices,'比較図を作る');
 q.overlayPick=true;
 if(first)q.comparison={project:s.m.active,manual:true,theory:true,...item};
}
function comparisonGrade(p,item){
 // Keep older notebook overlays intact. A repeated curve contributes
 // only its strongest version, including when submitted from a saved draft.
 const rows=overlayRows(p,item),best=new Map();
 for(const d of rows){
   const key=d.experiment?'experiment':conditionKey(d);
   best.set(key,Math.max(best.get(key)||0,d.experiment?experimentLevel:d.lv));
 }
 const lv=[...best.values()],repeated=lv.length<rows.length;
 const grade=MOverlay.sumGrade(lv,repeated?'同条件は最高Lvの1枚だけを評価　':undefined);
 const message=agreementStatus(rows).text;
 if(message)grade.levelReason+='　'+message;
 return grade;
}
// A verification request is resolved when its results arrive. A collaboration
// can contain both the original measurements and a later requested follow-up.
const experimentFirst=(p,d)=>!study(p).initial&&!d.recheck&&!d.replication&&!d.historical;
function saveComparison(s,ids,expId){
 const m=s.m,p=here(s),item={ids,expId},rows=overlayRows(p,item);
 if(m.stage!=='plan'||m.done||m.force||m.life?.shopping||!ids.length||rows.length<2||rows.length>MOverlay.limit||
    !ids.every(Number.isInteger)||expId!=null&&!Number.isInteger(expId)||rows.some(d=>!matches(d,rows[0])))return;
 if(repeats(p,ids))return;
 if(p.overlays.some(o=>sameComparison(o,item)))return;
 const exp=rows.find(d=>d.experiment);
 const title=plotTitle(exp||rows[0])+'・'+(exp?.recheck?'追加測定と理論':exp?.replication?'追試と理論':exp?.historical?'前回の実験と理論':exp?'実験と理論':'計算の比較')+(p.strainStudy?'　'+sampleName(rows[0]):'')+'（図'+ids.map(i=>i+1).join('・')+'）';
 MX.beginAction(s,'theory:save','比較図を作る','analysis');
 const overlay={ids,expId,title,detail:rows.map(d=>d.label).join(' ／ '),theory:true};
 p.overlays.push(overlay);p.nextOverlay=p.overlays.length-1;
 const q=say(s,'me',comparisonMessage(p,rows),'比較図を保存');
 q.comparison={...overlay,manual:true,project:m.active};q.plotResult=true;q.plotGrade=comparisonGrade(p,item);
 if(exp&&experimentFirst(p,exp)&&agreementStatus(rows).ok)visitPartners(s,p,exp,q.comparison);
 if(optionsFor(p,overlay)){
   const checked=checksFor(m,p).find(c=>c.key===inquiryId(p,overlay));
   const prior=p.overlays.find(o=>o.expId===expId&&o.inquiry);
   if(checked)overlay.inquiry={...checked.note,result:checked.result};
   else if(prior)overlay.inquiry={...prior.inquiry};
   else discussDifference(s,p.nextOverlay);
 }
}
// A different fit to the same measurement is not a new result to report.
// A new strained sample has its own data key.
function visitPartners(s,p,d,plot){
 const m=s.m,key=experimentKey(p,d),reported=p.reportedExperiments??=[];
 if(m.projects.some(a=>a.reportedExperiments?.includes(key)))return;
 reported.push(key);
 const target=study(p).lab,prof=partner[target],member=colleague(s,study(p));
 const peer=classmate(s,study(p),member);
 MSocial.see(s,member);
 const title=lab(p)+'で計算結果を報告';
 const visit=(who,text,happy=false)=>{
   const q=MX.say(s,who,text,target+'Room',title);
   q.researchVisit={target,people:[member,prof],happy};
   return q;
 };
 say(s,'me','この図、早く見せたいな。'+lab(p)+'に行ってこよう！','比較図を持って');
 const dome=['tc','tcP'].includes(d.output);
 let maximum='';
 if(dome){
   const pressure=d.output==='tcP',unit=pressure?' GPa':'',what=pressure?'圧力':'置換量';
   const peak=row=>row?.points?.filter(([,y])=>Number.isFinite(y)).reduce((a,b)=>!a||a[1]<b[1]?b:a,null)?.[0];
   const calc=peak(p.figs[plot.ids[0]]),obs=peak(d);
   maximum=Number.isFinite(calc)&&Number.isFinite(obs)?
     '転移温度が一番高い'+what+'は、計算では'+calc.toFixed(2)+unit+'、実験では'+obs.toFixed(2)+unit+'です。ドームの位置は近いですね。':
     '転移温度が高くなる範囲を、計算でも再現できました。';
 }
 const point={
   knight:'超伝導になるとナイトシフトが下がるでしょ？　この曲がり方まで合ったよ。',
   t1:'50 Kあたりで緩和率がぐっと下がるところ、計算でもきれいに出たよ。',
   heat:'転移温度のところで比熱が跳びます。低温側の形もよく合っています。',
   band:'このバンドがフェルミ準位を横切る位置、測定と計算で重なっています。',
   fs:'フェルミ面の輪郭を重ねてみました。どの方向にふくらむかまで合っています。',
   tc:maximum,
   shiftJ:'電流を逆にすると線のずれも反対になるでしょ？　傾きまでぴったりだよ。',
   angularM:'角度を変えると、この辺でシフトの符号が変わるよね。計算でも同じ角度で変わったよ。',
   edc:'ピークが出るエネルギーだけでなく、幅もよく合いました。',
   excitation:'低温で鋭くなるピーク、計算でも同じエネルギーに現れました。',
   magP:'圧力をかけていくと、磁気転移が消える圧力が計算と一致します。',
   tcP:maximum,
   pt:'磁気転移温度が下がる途中で超伝導が現れます。二つの境界を一つの模型で描けました。'
 };
 const explanation=target==='home'&&member!=='rin'?'「'+plotTitle(d)+'」の特徴を、計算でもここまで再現できました。':
   point[d.output]||(peer?'送ってくれた「'+plotTitle(d)+'」、計算でもこの特徴が出たよ。':'送っていただいた「'+plotTitle(d)+'」に計算を重ねると、この特徴がきれいに出ました。');
 const intro=peer?(m.partner==='rin'?'奏恵':'島川さん')+'、ここ見て！　点が測ってくれたデータで、線が計算。':'こちらが計算の線で、点が測定結果です。';
 const show=visit('me',intro+explanation);
 show.comparison={project:m.active,title:plot.title,ids:[...plot.ids],expId:plot.expId,theory:true};
 const joined=d.contributors?.includes(MX.who(s,member)?.name);
 visit(member,dome?'ほんとだ！　頂上のあたりをもう少し細かく測れば、どこで一番高くなるか絞れそうだね。':!joined?'すごい、重なった！　このデータを引き継いだときから、ここがずっと気になってたんです。':
   member==='azusa'?'本当だ！　測り直しても変わらなかったところまで、きれいに合ったね。':
   {home:'ほんまや、ぴったりやん！　そこ、何回も測り直したんよ。粘ってよかったわあ。',beam:'ほんとだ！　夜中まで粘って測ったところ、こんなにきれいに合うんですね！',macro:'おお、重なってる！　あの試料、苦労して作ったかいがあったなあ。'}[target],true);
 visit(prof,formerAdvisor(s,study(p))?'二人とも、やったね。そういえば、よく似た図を論文で見たなあ。ちょっと一緒に読んでみようか。':
   'やったね、みんな！　そうだ、同じような振る舞いを報告した論文があったよ。どこまで同じ説明ができるか、読んでみよう。',true);
 const end=visit('me','みんなで論文を囲んで、自分たちの図と見比べた。前に読んだときは分からなかった一節が、今なら分かる。なんだか元気も出てきた！',true);
 MX.sceneReward(s,end,()=>{MX.gain(s,'energy',10);MX.gain(s,'read',3);});
}
function comparisonMessage(p,rows){
 const exp=rows.find(d=>d.experiment);
 if(!exp){
   if(new Set(rows.map(d=>d.method)).size>1)return '違う手法で計算した結果を重ねた。どの特徴が共通しているかな？';
   if(new Set(rows.map(d=>!!d.fine)).size>1)return '標準と高精度の結果を重ねた。精度を上げても同じ特徴が見えるかな？';
   return '計算の違いを同じ軸で比べられるようになった。';
 }
 if(exp.measurementLimit)return exp.observation;
 const support=supportingResult(exp);
 if(support)return support;
 if(!exp.ok&&exp.recheck&&!rows.some(d=>!d.experiment&&featureName(d)===exp.recheck))
   return 'この計算にも追加測定にも「'+exp.recheck+'」は出ていない。予言したときの条件と比べてみよう。';
 if(!exp.ok&&p.key==='orders'&&exp.output==='sq')return '回折ピークの波数が違う。想定した磁気構造の周期を見直そう。';
 if(!exp.ok&&exp.output==='edge')return 'ゼロエネルギーを横切るだけでは表面由来と言えない。バルクの分散も計算して比べよう。';
 if(!exp.ok)return '測定点とずれている場所がはっきりした。次はこの仮定を見直そう。';
 const check=agreementStatus(rows);
 if(check.feature)return exp.recheck?'追加測定で見えた「'+check.feature+'」が出る計算を探そう。':
   'この測定では「'+check.feature+'」までは見えないな。追加測定の結果と比べよう。';
 if(check.partial)return exp.recheck?'追加測定の点を重ねると、どの計算が合うかよく分かる。':
   '通常の計算とはよく合う。予言した新しい現象を確かめるには、もう少し測定が必要だな。';
 if(check.ok&&!experimentFirst(p,exp))return '予言した特徴が実験でどう現れたか、一枚の図にまとめた。';
 return check.ok?'測定点に現れた特徴を計算で再現できた。':'前の計算は結合を1.1倍にしていた。今の設定でもう一度計算して、実験と比べよう。';
}
function paperFigures(p){
 return p.overlays.map((v,i)=>({key:'overlay:'+i,overlay:i,title:v.title,...comparisonGrade(p,v),mode:'calc',ylabel:p.figs[v.ids[0]].ylabel,
  sourceFigures:[...v.ids],sourceIndices:v.ids.map(k=>p.figs[k].data)}));
}
// Older saves may be mid-selection or already have an inflated draft.
// Retain all plotted lines, source indices and sent manuscript snapshots.
// Old overlays reference experiment indices. Keep the original records and
// append only missing direct measurements from the same sample and week.
function restoreMeasurements(p){
 const t=study(p);
 if(!t)return;
 if(t.initial&&p.request&&!p.request.result&&!p.request.recheck)p.request.outputs=[...t.checks];
 if(p.directMeasurements)return;
 const replace={multipole:{order:['nqr']},highTc:{spinchi:['knight','t1'],tParam:['knight','t1']},
   response:{internal:['shiftJ']},photo:{spectral:['edc']},pressSC:{magP:['pt']}}[p.key];
 if(replace)for(const d of [...p.experiments]){
   if(d.recheck)continue;
   const {w,replication,historical}=d;
   for(const output of replace[d.output]||[]){
     if(p.experiments.some(e=>e.output===output&&!!e.strainStudy===!!d.strainStudy&&!!e.replication===!!replication&&!!e.historical===!!historical))continue;
     const fresh=sample({...p,strainStudy:!!d.strainStudy},output,{w,replication,historical},true,d.ok!==false);
     if(historical)fresh.label='前回の実験値';
     p.experiments.push(fresh);
   }
 }
 p.directMeasurements=true;
}
// Old joint projects stored one growing list, not a per-series byline.
// Rebuild from the original handover week or the assigned request contact.
function restoreJointAuthors(s,p,t){
 for(const d of p.experiments){
   if(d.contributors?.length)continue;
   const when=MX.cal[d.w];
   const at=when?{...s,m:{...s.m,...when,w:d.w}}:s;
   const member=d.recheck?(p.request?.week===d.w?p.request.who:null):when&&colleague(at,t);
   if(member)d.contributors=measurementAuthors(at,t,member);
 }
}
function restore(s){
 const m=s.m,q=m.queue[0];
 restoreChecks(m);
 // The same grant story can also be in the player's B4 history.
 const grantLine=line=>{
   if(line?.text&&/みんなの予備実験|自分の実験につながってる/.test(line.text))line.text=wording(line.text);
 };
 for(const scene of s.dialogueLog?.scenes||[])if(scene.week>=52)
   for(const line of scene.lines||[])grantLine(line);
 for(const line of m.queue){
   grantLine(line);
   if(line.title==='共同研究の成果'&&line.text?.startsWith('この原稿では')){
     const p=m.projects.find(a=>main(a)&&a.request?.week===m.w&&a.coauthors?.length&&line.text.includes(a.coauthors.join('さんと')));
     if(p)line.text=coauthorAdvice(m,p);
   }
   if(line.title==='コロキの担当'&&line.text)line.text=line.text.replace('測定の見通し','計算の見通し');
   if(line.text?.includes('組成を少し変えただけで転移が消えるんだ。'))line.text=line.text.replace('組成を少し変えただけで転移が消えるんだ。','置換量を変えたら転移温度が大きく下がるんだ。');
   if(line.title==='実験の依頼'&&line.text?.includes('ごろに連絡')){
     const r=here(s)?.request;
     if(r?.due>MX.limit(m)&&r.due<=364)line.text=line.text.replace(MX.date(r.due),reportDate(m,r.due));
   }
   if(line.title==='湯船でひらめいた')Object.assign(line,{actor:'me',place:'home'});
   if(line.title==='有限サイズ効果だった？'&&line.text?.includes('格子の大きさを変えて'))line.text=smallSystemAdvice;
   if(line.title==='追加測定の結果'&&line.text?.includes('非弾性中性子散乱スペクトルを測り直しました。')){
     line.text=line.text.replace('非弾性中性子散乱スペクトルを測り直しました。','今回は2 Kで非弾性中性子散乱スペクトルを調べました。').replace('前のデータと見比べてください。','');
   }
   const active=here(s);
   if(line.title==='論文にまとめよう'&&line.text?.startsWith('五つの物理量')&&active?.priorManuscript!=null&&main(active)&&
      !MPaper.doctoralEvidence(m,{first:true,project:m.active,figures:MPaper.poolFor(active,s)})){
     delete active.writingHint;active.noveltyHint=true;
     line.title='第2報への手がかり';line.text=nextResultAdvice(m,active);
   }
   if(line.choices?.some(c=>c.id==='theory:send')){
     const p=m.projects[line.figure?.project??m.active];
     if(p&&main(p))line.text=measurementOffer(s,p,!study(p).initial&&p.figs[line.figure?.index])||line.text;
   }
 }
 if(!m.theory.soloBath){
   for(const scene of s.dialogueLog?.scenes||[])if(scene.title==='湯船でひらめいた'){
     scene.place='home';
     for(const line of scene.lines||[])Object.assign(line,{speaker:s.player.name,actor:'self'});
   }
   m.theory.soloBath=true;
 }
 // Update the spoken lines of an existing save without touching the grade breakdown.
 if(!m.theory.dialogue125){
   const update=line=>{
     if(!line?.text)return;
     line.text=line.text.replace(/実証の加点は＋2。/g,'')
       .replace('計算で特徴を再現できれば、論文の「実験との整合性」は＋1だよ。','計算とどこまで合うか、楽しみだね。')
       .replace('投稿済みの論文には、あとから実証の加点や共著者の追加はできないよ。','投稿済みの原稿には、この結果が間に合わなかったね。')
       .replace('リジェクト後の原稿を推敲すれば、次の投稿には実証の加点と共著者を反映できるよ。','次の投稿に向けて原稿を推敲するときに、今回の結果を加えて、実験の先生たちにも共著に入ってもらおう。');
     if(line.text.includes('件を研究ノートに保存した。'))line.text=line.text.replace(/ Lv\.\d+/g,'');
     if(line.overlayPick&&line.selectionText)line.text=line.selectionText;
   };
   for(const line of m.queue)update(line);
   for(const scene of s.dialogueLog?.scenes||[])for(const line of scene.lines||[])update(line);
   m.theory.dialogue125=true;
 }
 for(const line of m.queue)if(line.title==='手計算の見通し')line.text='この極限で式が合うなら、数値計算の検算に使えるね。';
 // Older saves also keep the professor's line in the recent dialogue log.
 if(m.doc){
   if(doctoralStart(m))for(const scene of m.queue){
     const options=scene.choices?.filter(c=>c.id.startsWith('theory:continue:'))||[];
     if(!options.length)continue;
     const seen=new Set();
     for(const c of options){
       const p=m.projects[c.id.split(':')[2]];
       if(!p)continue;
       c.label='修論のテーマを続ける';
       seen.add('theory:start:'+p.key);
     }
     scene.choices=scene.choices.filter(c=>!seen.has(c.id));
   }
   const revise=line=>{
     if(line?.text?.includes(reviewFinding))line.text=wording(line.text);
   };
   for(const scene of s.dialogueLog?.scenes||[])for(const line of scene.lines||[])revise(line);
   for(const line of m.queue)revise(line);
 }
 if(m.done&&!MX.doctoralEligible(s))return;
 // Keep old curves and in-flight inputs intact. Reservations and retries
 // now use the settings available in the calculation form.
 for(const p of m.projects.filter(main)){
   restoreMeasurements(p);
   const t=study(p);
   if(t&&!t.initial)restoreJointAuthors(s,p,t);
   if(t?.initial&&p.request?.result&&p.request.who){
     for(const d of p.experiments)if(!d.historical&&!d.recheck)
       d.contributors??=p.coauthors||measurementAuthors(s,study(p),p.request.who);
   }
   for(const key of Object.keys(p.retries||{})){
     const current=key.split('-').slice(0,3).join('-');
     if(current===key)continue;
     p.retries[current]??=p.retries[key];
     delete p.retries[key];
   }
 }
 for(const j of m.theory.jobs){
   j.key=runKey(j.method,j.fine,j.wide,j.target);
   j.readBonus??=MScience.figureBonuses(s,m.projects[j.project]).read;
 }
 // A pending invitation can straddle a version change.
 const guaranteed=guaranteedJoint(m);
 for(const scene of m.queue){
   const handoff=scene.choices?.find(c=>c.config?.kind==='experiment'&&c.id.startsWith('paper:copy:'));
   if(handoff){
     const paper=m.papers[handoff.id.split(':')[2]];
     if(paper&&m.projects[paper.project]?.kind==='theory'){
       const menu=MPaper.copyMenu(s,paper);
       if(menu)scene.choices=menu.choices;
     }
   }
   const old='ARPESで見えた二本の分散';
   if(scene.title==='共同研究の提案'&&MX.who(s,scene.actor)?.formerLab){
     const start=scene.choices?.find(c=>c.id.startsWith('theory:start:')),t=topics[start?.id.split(':')[2]];
     if(t&&!t.initial){
       const {actor,text,label}=invitation(s,t);
       Object.assign(scene,{actor,text});start.label=label;
     }
   }
   if(scene.text?.includes(old))scene.text=scene.text.replace(old,topics.photo.request);
   if(scene.title==='実験を待つ間に')scene.text=scene.text.replace('　ちょうど共同研究の相談が来てるんだ。','');
   if(guaranteed&&(scene.title==='初稿を書き上げて'||scene.title==='実験を待つ間に')&&!scene.text.includes('からも相談が来てるよ。')){
     const id=scene.choices?.find(c=>c.id==='theory:visit')?.config?.offer;
     if(id)scene.text+=jointHint(drawOffer(s,id));
   }
   const missingJoint=guaranteed&&['次の研究テーマ','博士課程の研究テーマ'].includes(scene.title)&&
     scene.choices&&!scene.choices.some(c=>c.id.startsWith('theory:preview:'));
   if(missingJoint||scene.title==='黒板と実験室'||scene.title==='博士課程の研究テーマ'&&scene.choices?.some(c=>c.id==='theory:visit')){
     if(doctoralStart(m))Object.assign(scene,{title:'博士課程の研究テーマ',text:doctoralPrompt,choices:entryChoices(s,true,false)});
     else Object.assign(scene,{title:'次の研究テーマ',text:nextPrompt,choices:nextChoices(s,savedOffer(m)??offerId(m,m.active),false)});
   }
   for(const c of scene.choices||[]){
     const current=here(s),measurement=current?.experiments?.[c.source?.experiment];
     if(scene.overlayPick&&current?.strainStudy&&measurement)c.desc=experimentTitle(current,measurement);
     if(c.id==='theory:preview:photo'&&c.desc?.includes(old))c.desc=c.desc.replace(old,topics.photo.request);
     labelTopic(m,c);
     if(c.id==='theory:send')c.desc=sendDescription(m);
     if((c.id==='travel:first'||c.id==='travel:second')&&m.doc?.overseas?.theory){
       c.desc=visitDescription(m,current,m.doc.overseas,Number(c.id==='travel:second'));
     }
   }
 }
 shareMeasurements(m);
 // Replace only the old dialogue picker. Loading a result must not save it again.
 if(q?.title==='比較図の作成'&&q.choices?.some(c=>c.id.startsWith('theory:'))){
   pickComparison(s,q.thPreview);
   m.queue[0]=m.queue.pop();
 }
 if(q?.title==='比較図を保存'&&q.plotGrade&&(q.thPreview||q.comparison?.theory)){
   const item=q.thPreview||q.comparison,p=m.projects[item.project];
   if(q.thPreview){
     const saved=p.overlays.find(o=>sameComparison(o,item));
     q.comparison={...saved,...item,manual:true,theory:true,title:saved?.title||'比較図'};
     delete q.thPreview;
   }
   q.plotGrade=comparisonGrade(p,item);
   q.text=repeats(p,item.ids)?'同じ条件の計算は一番よくできた図で評価しよう。':comparisonMessage(p,overlayRows(p,item));
   // Older saves can already have the duplicate visit queued after this plot.
   const exp=p.experiments[item.expId];
   if(exp&&!experimentFirst(p,exp)&&m.queue[1]?.title==='比較図を持って'){
     m.queue.splice(1,1);
     while(m.queue[1]?.researchVisit)m.queue.splice(1,1);
   }
 }
 // A pre-update save can be partway through the visit, before end-of-week
 // messages are checked. Preserve contact without rewarding the visit twice.
 if(m.partner&&m.queue.some(line=>line.researchVisit?.people?.includes(m.partner)))MSocial.see(s,m.partner);
 const selected=m.projects[q?.project];
 if(q?.paperPickerVersion&&!q.theoryByline&&selected?.kind==='theory'){
   // Let the normal paper picker rebuild its saved level preview.
   q.paperPickerVersion=0;
 }
 for(const a of m.papers){
   const p=m.projects[a.project];
   // Older saves record the credit in the score breakdown. An historical
   // overlay or a coauthor name alone does not establish a credited draft.
   if(a.first&&p?.kind==='theory'&&!a.confirmation&&['draft','rejected'].includes(a.status)&&
      a.levelReason?.includes('理論予言の実証 +2')&&p.reference?.result==='confirmed'&&!a.followupPaper){
     a.confirmation={week:p.reference.week,coauthors:[...(a.coauthors||p.reference.coauthors||[])]};
     delete a.previousOnly;
   }
   if(!a.first||a.status!=='draft'||a.sent!=null||p?.kind!=='theory'||!a.figures?.length)continue;
   const recovered=!a.confirmation&&!!confirmationFor(m,p,a.figures,a);
   if(recovered||previousAuthors(m,a).some(name=>!a.coauthors?.includes(name)))signDraft(m,a);
   let changed=!!recovered;
   for(const f of a.figures){
     const item=p.overlays[f.overlay];
     if(!item)continue;
     if(!a.sharedPanelScore&&!a.featuresChecked&&item.expId!=null&&item.ids.some(i=>featureName(p.figs[i]))){
       a.featuresChecked=true;
       if(!bonuses(p,a.figures).agreement)changed=true;
     }
     if(!repeats(p,item.ids))continue;
     const grade=comparisonGrade(p,item);
     if(f.lv>grade.lv){f.lv=grade.lv;changed=true;}
   }
   if(!changed)continue;
   const grade=MScience.paperAssessment(s,p,a.edits||0,a.figures,a);
   if(grade.level){a.lv=grade.level;a.levelReason=grade.levelReason;}
 }
}
function bonuses(p,figures){
 const byModel=new Map();let evidence=false,agreement=false;
 for(const f of figures){
   const o=p.overlays[f.overlay],all=o?overlayRows(p,o):[],ds=o?all.filter(d=>!d.experiment):[p.data[f.data]].filter(Boolean);
   if(o&&all.every(d=>matches(all[0],d))){
    evidence||=new Set(ds.map(d=>d.method)).size>=2;
    agreement||=agreementStatus(all).ok;
   }
   for(const d of ds){
    const id=(d.model||0)+'/'+(d.parameter||0);
    if(!byModel.has(id))byModel.set(id,new Set());
    byModel.get(id).add(d.output);
   }
 }
 return {evidence,consistency:[...byModel.values()].some(v=>v.size>1),agreement,confirmed:!!p.confirmed};
}
const stories=[
 ['黒板の前で3時間','左端の式から始まって黒板を三周。お昼を食べに行こうとしたら、食堂はもう夕方のメニューだった。','時間の積分だけは合ってるね。続きはご飯を食べながらにしよう。'],
 ['マイナス符号が一つ違う','矢印を逆向きに定義していた。訂正したら二人の答えがぴったり重なった。','最初の定義を見せ合うだけでよかったんだね。'],
 ['因子2が合わない','何度足しても答えがちょうど2倍になる。','その和、同じ結合を右からも左からも数えてない？'],
 ['収束しない夜','誤差は下がっているのに、最後の二桁が行ったり来たりしている。','二つの解を往復しているのかも。更新する割合を落としてみたら？'],
 ['初期条件のせい？','出発点を変えると、違う答えに落ち着いた。どちらも収束している。','両方の自由エネルギーを並べたら、準安定な解まで見えてきそう。'],
 ['単位の壁','ちょうど千倍。計算が壮大に間違っていたかと思ったら、eVとmeVだった。','単位も変数名に入れよう。来年の自分のために。'],
 ['自然単位系の落とし穴','「温度もエネルギーも1です」「……何ケルビン？」。共同研究の打ち合わせがそこで止まった。','次のスライドは、ボルツマン定数を戻した軸もつけようか。'],
 ['引き継いだコード','先輩のコードを開いて、コメントを探した。最初の一行に「ここから本体」。それっきりだった。','一つ関数を読むごとに、一行ずつ説明を書こう。次の人は助かるよ。'],
 ['変数名はすべて一文字','昨日の自分へ。aとAの違いを教えてください。','温度と時間がどちらもtなのも直そう。'],
 ['数式処理ソフトの答え','「簡単化」を押した。答えを印刷したら、ノートより分厚くなりそうだ。','極限を一つ決めてから展開してみよう。'],
 ['結果の保存を忘れた','画面を閉じた途端に気づいた。試しに流した小さな例、保存してなかった……。','本番の出力は無事だよ。次からは自動保存にしよう。'],
 ['50年前の論文','半年考えた式を、半世紀前の論文の脚注に見つけた。しかも「容易に示せる」とある。','同じ式に自力でたどり着いたんだ。そこから一歩先を考えよう。'],
 ['湯船でひらめいた','湯船から出る頃には忘れそうだった。脱衣所まで同じ式を何度も唱えた。','次の計算で早速試してみよう。'],
 ['川沿いのひらめき','散歩していたら、ずっと気になっていた和の順序を逆にすればいいことに気づいた。','ノートの余白に残しておこう。'],
 ['黒板の三行','自分のノートでは見開き四枚。先生が黒板に書くと、たった三行だった。','途中の計算を省いたんやないよ。対称性を先に使っただけ。'],
 ['この項、本当に必要？','合うまで項を増やして、ようやく説明がついたと思ったのに。','この項、本当に必要？　一つずつ外して、何が変わるか見てみよう。'],
 ['パラメータを一つ減らすと','結合を一つ消しても、山の位置がほとんど動かない。','残した方が本質なのかも。ずいぶん見通しがよくなったね。'],
 ['実験家のひと言','式を長々と説明したら、共同研究者が手を挙げた。「結局、何を測ればいいんですか？」','測れる量で言い直して初めて、何が足りないか分かった。']
];
function story(s){
 const m=s.m,th=m.theory;
 if(!th.cat&&m.w>=3){
   const q=say(s,'me',s.flags.campusCat?'あれ？　シュレじゃないか。こんなところにも来るんだ。':'あ、固体量子研のみんながシュレって呼んでいた猫だ。こんなところにも来るんだ。','中庭で見つけた答え');
   q.pet='schro';
   for(const [who,line] of [['thM','シュレ？　この子、ディンガーっていうんだけど。'],['me','えっ、他の研究室ではシュレって呼ばれてますよ？'],['thM','シュレ……ディンガー……？'],['me','……なるほど。']]){
    say(s,who,line,'中庭で見つけた答え').pet='schro';
   }
   th.cat=true;s.flags.campusCat=true;
   return;
 }
 if(m.w<5||m.w-(th.last||0)<5||neutral(s,m.w,0x3412a7)>.26)return;
 const published=m.papers.find(a=>a.first&&a.status==='published'&&main(m.projects[a.project]));
 if(published&&!th.cited){
  th.cited=true;say(s,'prof','君の論文、実験のグループが引用してるよ。あの予想を調べるために、わざわざ試料を作ったそうだ。','予言が引用された日');
 }else if(published&&!th.shared&&m.w>th.last+14){
  th.shared=true;say(s,'me','海外の研究者から「図の計算コードを試したい」とメールが来た。まず最小限の入力例と単位の説明を添えよう。','海の向こうから');
 }else{
  const hasOutput=m.projects.some(p=>main(p)&&p.data.some(d=>d.method>0));
  const remaining=stories.map((_,i)=>i).filter(i=>!th.story.includes(i)&&(i!==11||m.w>26)&&(i!==10||hasOutput));
  if(!remaining.length)return;
  const i=remaining[MX.int(s,0,remaining.length-1)],a=stories[i];th.story.push(i);
  if(a[0]==='湯船でひらめいた'){
    for(const line of a.slice(1))MX.say(s,'me',line,'home',a[0]);
  }else{
    say(s,'me',a[1],a[0]);say(s,i===14||i===15?'prof':i===17?'me':m.y<=5?'nagi':'thAssist',a[2],a[0]);
  }
  if(i===12||i===13){here(s).inspired=true;MX.gain(s,'analysis',2);}
 }
 th.last=m.w;
}
// A second paper has to contain a *plotted* new result. In particular a
// second wide sweep of the master's settings cannot unlock the editor.
function followupAdvice(s,p,covered){
 const m=s.m,project=m.active,pool=MPaper.poolFor(p,s);
 if(MPaper.doctoralEvidence(m,{first:true,project,figures:pool})){
   p.noveltyHint=true;
   if(!p.writingHint&&MPaper.ready(p,MPaper.recommended(p,s,pool))){
     p.writingHint=true;
     say(s,'prof','博士課程で得た新しい結果が図になったね。そろそろ論文にまとめましょう。第2報には、その図を入れて修論から何が分かったかを示そう。','論文にまとめよう');
   }
   return;
 }
 if(!covered||p.noveltyHint)return;
 p.noveltyHint=true;
 // A pre-update reminder could have fired while all results were repeats.
 delete p.writingHint;
 say(s,'prof',nextResultAdvice(m,p),'第2報への手がかり');
}
function nextResultAdvice(m,p){
 const used=MPaper.existingTheoryKeys(m,p),fresh=d=>!used.has(p.key+'|'+conditionKey(d));
 const pending=p.data.find(d=>d.w>104&&!d.analyzed&&fresh(d));
 if(pending)return '「'+pending.title+'」は修論から一歩進んだ結果だね。第2報に向けて、まずこのデータを解析してみよう。';
 const options=[4,6,0,2,8,10,12,14].map(code=>{
   const method=code>>2,fine=!!(code&2);
   const count=study(p).items.filter(output=>fresh({output,method,fine,strainStudy:p.strainStudy})).length;
   return {method,fine,count};
 });
 const best=options.sort((a,b)=>b.count-a.count)[0];
 const idea=best.count?methods[best.method]+'の'+(best.fine?'高精度':'標準精度')+'で、まだ調べていない条件を試してみよう。':
   '新しい実験データとの比較や、別のテーマで確かめたいことを探してみよう。';
 return '第2報には、修士のときと違う結果がほしいね。計算範囲を変えるだけでは、同じ物理量に新しい情報は増えないよ。'+idea;
}
function week(s){
 const m=s.m,th=m.theory;
 if(m.w===1)return topicsMenu(s);
 // A numerical result may be waiting on return from a leave of absence.
 for(const j of th.jobs.filter(j=>j.method&&j.end<m.w))finish(s,j);
 th.jobs=th.jobs.filter(j=>!j.method||j.end>=m.w);
 if(th.application&&th.application<=m.w){th.account=true;delete th.application;say(s,'prof','共同利用の計算機、アカウントが発行されたよ。同時に実行できる数値計算が一つ増えたね。','共同利用の採択');}
 for(const p of m.projects)if(p.request&&!p.request.result&&p.request.due<=m.w)report(s,p);
 if(m.force||m.w===105)return;
 // A player may load a Ver.140 notebook after both plots were already made.
 for(const v of m.doc?.visitsAbroad||[])if(v.theory)MOverseas.sendVisitFigures(s,v);
 const p=here(s);
 if(!main(p))return;
 // Catch up once for a save made while an experiment was already in progress.
 if(offerWhileWaiting(s,p))return;
 const submitted=m.papers.some((a,i)=>i!==p.priorManuscript&&a.first&&a.sent>(p.doctoralContinuation?104:0)&&a.project===m.active);
 const draft=MPaper.manuscript(m,m.active);
 const written=draft?.status==='draft'&&draft.progress===4&&!draft.sent;
 if((written||submitted)&&propose(s,p,false))return;
 if(!submitted&&!written){
   const covered=new Set(first(p).filter(d=>!p.doctoralContinuation||d.w>104).map(d=>d.output)).size>=3;
   if(p.priorManuscript!=null){
     if(!draft&&(!p.writingHint||!p.noveltyHint))followupAdvice(s,p,covered);
   }else if(covered&&!p.writingHint){
     p.writingHint=true;say(s,'prof','五つの物理量の半分を超えたね。そろそろ論文にまとめましょう。一つの模型で複数の現象を説明できるか、図を並べてみよう。','論文にまとめよう');
   }
 }
 if(!th.maintenance&&busy(s,m.w)==='定期メンテナンス'){
  th.maintenance=true;say(s,m.y<=5?'nagi':'thAssist','計算機のメンテナンス、次の発表の準備と重なったね。今日は黒板で確かめよう。','発表前にメンテナンス');
 }else if(!th.blocked&&busy(s,m.w)&&!th.jobs.length){
   th.blocked=true;say(s,'thAssist','ジョブが順番待ちだね。'+machine(s).desc+'。手計算なら今からでもできるよ。','計算機の順番待ち');
 }else story(s);
}
function actions(s){
 const m=s.m,p=here(s),th=m.theory,opts=[];
 const add=(id,label,desc,group='research',free=false,disabled='')=>opts.push({...choice(id,label,desc),group,free,disabled});
 if(main(p)){
  for(let i=0;i<16;i++){
   const j=plan(s,i>>2,!!(i&2),!!(i&1));
   add('run:'+i,j.label,j.weeks+'週　終了予定　'+endLabel(m,j.end)+breakNote(j),'research',false,j.disabled);
   Object.assign(opts.at(-1),{chance:j.chance,config:j});
  }
  add('talk','計算手法を相談する',p.known.length<4?'黒板で議論して、手法と研究テーマの相性を調べる。':'模型の仮定を説明する練習。','social');
  if(available(p,m)){
   const feature=!study(p).initial&&featureName(nextFeature(p));
   const label=feature?'追加測定を相談する':previous(p,m)?'別試料で追試を相談する':'実験を相談する';
   add('request',lab(p)+'に'+label,(feature?followUps[feature]:study(p).request)+'。'+requestTiming(m),'social',true,
     repeatElsewhere(m,p)?'別のノートで同じ予言の追試を依頼済みです。':
     pendingElsewhere(m,p)?'同じ予言をすでに検証中です。結果はこのノートでも確認できます。':'');
  }
  const missing=comparisons(p).length?'':new Set(p.figs.map(conditionKey)).size<p.figs.length?
    '同一条件の図です。計算手法か精度を変えてみよう。':!p.figs.length?
    '計算結果を解析して、最初の図を作ろう。':'同じ物理量を別の手法や精度で計算するか、対応する実験値を用意しよう。';
  add('compare','比較図を作る',missing?'':'計算結果や実験値を2〜'+MOverlay.limit+'枚重ねる。保存するまで週は進まない。','analysis',true,missing);
  opts.at(-1).commitWeeks=1;
  for(const [i,o] of p.overlays.entries())if(!o.inquiry&&optionsFor(p,o))
    add('difference:'+i,'実験とのずれを相談する',o.title+'　週は進みません。','analysis',true);
  for(const {i,note} of availableChecks(m,p))
    add('check:'+i,'ずれの原因を確かめる　'+note.spot,note.lens+'　'+note.plan+'　1週・同じ実験につき1回。','analysis');
  if(m.doc&&!th.account&&!th.application)add('apply','共同利用計算機の申請','申請に1週、2週後から同時実行数＋1。','research',false,
    m.w+2>MX.limit(m)?'利用開始は今年度の最終週を過ぎるため、今は申請できません。':'');
 }
 if(savedOffer(m))
  add('invite','新しい研究テーマを相談する','基本テーマや先生からの提案を見直せます。今の研究にも戻れます。','research',true);
 return opts;
}
function doAction(s,id,config){
 const m=s.m,p=here(s),th=m.theory;
 switch(id.split(':')[1]){
  case 'run':return launchRun(s,config);
  case 'hand':{
    const j=th.jobs.find(a=>!a.method);
    if(j){MX.gain(s,'energy',-j.energy);MX.gain(s,'exp',2);say(s,'me','前回の式を一行ずつたどって、残りの項を整理した。','手計算　'+(m.w-j.start+1-(j.pauses||0))+'／'+j.weeks+'週');}
    break;
  }
  case 'invite':
    // An older save may open the menu before the first weekly reminder.
    if(p.request&&!p.request.result)p.topicDiscussed=true;
    return invite(s);
  case 'compare':return pickComparison(s);
  case 'difference':return discussDifference(s,Number(id.split(':')[2]));
  case 'check':return checkDifference(s,Number(id.split(':')[2]));
  case 'request':return experiment(s,p);
  case 'talk':
    globalThis.MPaper?.helped?.(s,p,m.y<=5?'nagi':'thAssist','theory');
    MX.bond(s,m.y<=5?'nagi':'thAssist',3);MX.gain(s,'read',3);MX.gain(s,'talk',1);MX.gain(s,'energy',-3);say(s,m.y<=5?'nagi':'thAssist',affinity(s,p,true),'黒板で相談');break;
  case 'apply':
    if(!m.doc||th.account||th.application||m.w+2>MX.limit(m))return;
    th.application=m.w+2;MX.gain(s,'read',2);say(s,'me','必要な計算時間とメモリを見積もって利用申請を出した。連絡は'+MX.date(th.application)+'の予定だ。','共同利用計算機');break;
 }
}
function choose(s,id,config){
 const m=s.m,p=here(s),[,key,a,b]=id.split(':'),initial=doctoralStart(m);
 switch(key){
  case 'start':return launch(s,a);
  case 'resume':return reopen(s,Number(a));
  case 'continue':return continueTopic(s,Number(a));
  case 'visit':return initial?topicsMenu(s,true):invite(s,config?.offer);
  case 'preview':{
    const t=topics[a];
    const back=choice('visit','ほかのテーマも考える');
    back.config=config;
    const i=collaboration(m,a);
    if(i>=0){
      if(initial)return reopen(s,i);
      return ask(s,partner[t.lab],formerAdvisor(s,t)?'この前の「'+t.request+'」だね。前のノートを開いて、続きからやってみようか？':'以前お送りした「'+t.request+'」の続きですね。前のノートを開きましょうか？',[
        choice('start:'+a,'元のノートを開く',m.projects[i].title+'。実験データと研究の進み具合を引き継ぐ。'),back],'受諾済みの共同研究');
    }
    if(!m.theory.offers?.[config?.offer]?.heard)say(s,partner[t.lab],t.clue,MX.labs[t.lab]+'からの相談');
    const {actor,text,label}=invitation(s,t);
    return ask(s,actor,text,[choice('start:'+a,label,'実験データを受け取り、新しいテーマを開始。'),back],'共同研究の提案');
  }
  case 'back':return topicsMenu(s,true);
  case 'send':return send(s,p);
  case 'explain':return discussDifference(s,Number(a),Number(b));
  case 'pick':case 'save':{
    const ids=a?a.split(',').map(Number):[],expId=b?Number(b):null;
    return key==='pick'?pickComparison(s,{ids,expId,page:config?.page}):saveComparison(s,ids,expId);
  }
 }
}
function improve(s,p,f){
 if(!MScience.reanalyze(s,p,f))return;
 const q=say(s,'me','単位と規格化を見直し、計算手法と精度を図に書き添えた。','再解析');
 q.figure={project:s.m.active,index:p.figs.indexOf(f)};q.plotGrade={lv:f.lv,levelReason:f.levelReason};q.plotResult=true;
}
// Keep the active sample first. Previously plotted curves for the other
// sample are still available for direct comparison and old manuscripts.
function sampleProgress(p){
 const regular=first(p);
 return (p.strainStudy?[true,false]:[false]).map(strainStudy=>{
   const same=d=>!!d.strainStudy===strainStudy,rows=regular.filter(same);
   const unique=list=>new Set(list.map(d=>d.output)).size;
   const name=p.strainStudy?sampleName({strainStudy}):'';
   const pending=p.data.filter(d=>same(d)&&!d.analyzed).length;
   const progress='基本データ '+unique(rows)+'／5　作図済 '+unique(rows.filter(d=>d.analyzed))+'／5　未解析 '+pending+'件。';
   return {name,rows,progress};
 });
}
function summary(s){
 const m=s.m,p=here(s),t=study(p);
 const fits=methods.flatMap((name,i)=>p.known.includes(i)?[name+' '+t.fit[i]]:[]);
 return [...sampleProgress(p).map(({name,progress})=>[p.title+(name?'　'+name:''),progress]),
 ...(m.doc?.visitsAbroad||[]).filter(v=>v.theory&&v.project===m.active).map(v=>['海外共同計算',MX.date(v.start)+' ～ '+MX.date(v.start+3)]),
 ['予言と実験',requestText(p,m,MX.finished(s))],['計算手法との相性',(fits.join('　')||(MX.finished(s)?'未確認。':'文献調査や研究室での相談で相性を調べよう。'))+(p.byHand?'　手計算で検算済み。'+(s.flags?.superEasy?'':'数値計算＋15ポイント。'):'')],
 ['原稿の見通し','複数の物理量を一貫して説明＋1。実験と一致する比較図＋1。'+(t.initial?'予言の実証＋2。':'')+'テーマ＋'+p.bonus+'。']];
}
function requestText(p,m,ended=false){
 if(!main(p))return '';
 const r=p.request,t=study(p);
 const end=afterStudy(m,r?.due);
 const due=r&&!r.result?ended?lab(p)+'に依頼済み。終了時点で結果は未着。':lab(p)+'に依頼中　'+(end?'結果は'+end+'に研究室へ届く予定。':
   reportDate(m,r.due)+'に結果の予定。結果を待たずに投稿できます。'):'';
 const handover=end?'依頼する場合、結果は'+end+'に研究室へ届きます。':'';
 if(!t.initial){
   const base=lab(p)+'から'+(p.strainStudy?'面内ひずみ0.3％で測った':'')+measurements(t.checks)+'のデータを受領。';
   const checks=p.experiments.filter(d=>d.recheck).map(d=>followUpCondition(p,d)+'追加測定で「'+d.recheck+'」を'+(d.ok?'確認。':'確認できず。')).join('');
   if(due)return base+checks+followUpCondition(p,r)+measurements(requested(t,r))+'で「'+r.recheck+'」を調べる追加測定を'+due;
   if(ended)return base+checks;
   const next=nextFeature(p);
   return base+checks+(next?followUpCondition(p,next)+'「交流」から「'+featureName(next)+'」の追加測定を頼める。'+handover:'対応する量を解析して「比較図を作る」へ。');
 }
 const other=repeatElsewhere(m,p);
 if(other){
   const status=other.request.result?(other.request.result==='confirmed'?'予言を確認。':'未確認。'):
     ended?'結果は未着。':reportDate(m,other.request.due)+'に結果の予定。';
   return historyText(p,m)+'別試料での追試は「'+other.title+'」で依頼済み。'+status;
 }
 if(ended&&(!r||masterResult(p,m)))return historyText(p,m)||(p.referenceDue?'別のノートで実証を依頼済み。':'実証実験の依頼なし。');
 if(!r&&p.referenceDue)return '別のノートで同じ予言を検証中。'+(afterStudy(m,p.referenceDue)||reportDate(m,p.referenceDue))+'に結果の予定。';
 if(!r||masterResult(p,m))return historyText(p,m)+(applicable(p)?'「交流」で'+lab(p)+'に'+(previous(p,m)?'別試料での追試':'実験')+'を依頼できる。'+handover:'「'+(p.key==='multipole'?specs.order.title+'」か「'+specs.nqr.title:specs[t.checks[0]].title)+'」を解析すると、'+lab(p)+'に実験を頼める。');
 return historyText(p,m)+(r.replication?'別試料の追試　':'')+(r.result?lab(p)+(p.confirmed?'で実証。実験協力　'+p.coauthors.join('、'):ended?'では未確認。':'では未確認。実験値と比較して模型を見直そう。'):measurements(requested(t,r))+'を'+due);
}
function status(s,full=false){
 const m=s.m,th=m.theory;
 const jobs=th.jobs.map(j=>{
  const v=limited(m.w-j.start-(j.pauses||0),0,j.weeks);
  return '<div class="th-run"><b>'+methods[j.method]+' 実行中（'+v+'/'+j.weeks+'週）</b><span>残り'+(j.weeks-v)+'週</span><progress value="'+v+'" max="'+j.weeks+'"></progress><small>'+esc(m.projects[j.project].title)+(j.target&&specs[j.target]?'　'+esc(specs[j.target].title):'')+'　終了予定　'+endLabel(m,j.end)+'</small></div>';
 }).join('');
 const pending=m.projects.filter(p=>p.request&&!p.request.result).map(p=>'<p>'+esc(p.title)+'　'+esc(requestText(p,m))+'</p>').join('');
 return jobs||pending||full?'<div class="th-status">'+jobs+pending+(full?'<p>数値計算 '+th.jobs.filter(j=>j.method).length+'／'+slots(s)+'枠　'+machine(s).desc+'</p>':'')+'</div>':'';
}
const goalByTopic={
 orders:'競合する磁気秩序のエネルギー差を調べる。',gap:'ギャップに節があれば低温で何が見えるか調べる。',
 topology:'状態密度の山とバンド端を照らし合わせ、フェルミ面の形を調べる。',multipole:'電気四極子秩序の転移が感受率と比熱にどう現れるかを調べる。',
 predict:'安定な結晶構造と転移温度を見積もる。',highTc:'スピン揺らぎと転移温度の関係を調べる。',
 response:'電流の向きと誘起磁化の関係を調べる。',photo:'ARPESで見えた分散の起源を探る。',
 state:'ギャップと励起スペクトルの関係を調べる。',compound:'状態密度と転移温度の関係を調べる。',
 pressSC:'磁気秩序と超伝導の圧力依存を追う。'
};
// Use the same observable-level identities as dissertation eligibility.
// A range switch alone is not evidence, but a discovery can still be new.
function methodHistory(s,p,j){
 const m=s.m;
 if(!m.doc)return '';
 const used=MPaper.existingTheoryKeys(m,p,MPaper.manuscript(m,m.active));
 const items=study(p).items;
 const key=output=>p.key+'|'+conditionKey({...j,output,strainStudy:p.strainStudy});
 const fresh=items.filter(k=>!used.has(key(k)));
 const done=m.projects.filter(q=>main(q)&&q.key===p.key).flatMap(first)
   .filter(d=>conditionKey(d)===conditionKey({...j,output:d.output,strainStudy:p.strainStudy}));
 const missing=items.filter(k=>!done.some(d=>d.output===k));
 if(!fresh.length)return (items.every(k=>done.some(d=>d.output===k&&d.w<=104))?'基本5件は修士で計算済み。':'基本5件は既に取得・投稿済み。')+
   '博士の新規成果には、別の手法・精度か新しい実験との比較を試そう。';
 if(!missing.length)return 'この条件の基本5件は計算済み。博士の新規成果は研究ノートで確認しよう。';
 if(missing.length===5&&fresh.length===5)return '未使用の手法・精度の組み合わせ。博士の新規成果の候補です。';
 return '基本5件のうち、博士の新規成果になり得る未取得の物理量は'+missing.filter(k=>fresh.includes(k)).length+'件。';
}
function methodGuide(s,p,j){
 const known=p.known.includes(j.method),history=methodHistory(s,p,j);
 const approach=['解ける極限から、','平均場で傾向をつかみ、','小さな系で量子揺らぎを含め、','実在物質の電子状態から、'][j.method];
 const grade=known?'基本データはLv.'+MScience.grade(s,p,j)+'の見込み。':'';
 const fit=known&&specialist(j)&&j.wide&&discoveryLeft(s.m,p)?'新発見の確率も上昇。':'';
 return '<div class="th-guide">'+esc(approach+goalByTopic[p.key])+
   (grade?'<span>'+esc(grade+fit)+'</span>':'')+(history?'<span>'+esc(history)+'</span>':'')+'</div>';
}
function preview(s,i){
 const j=plan(s,i>>2,!!(i&2),!!(i&1)),p=here(s);
 const warning=!j.method&&!j.disabled&&MX.planRisks(s,j.end,j)[0];
 const material=j.method?'入力':'式';
 const original=j.reuse&&duration(s,j.method,j.fine,j.wide,false);
 const reuse=j.reuse?'面内ひずみ0.3％の試料には、'+(p.retries[j.key]==='unstrained'?'修士のときの':'前の')+material+'を流用できます。'+
   (original>j.weeks?'通常の'+original+'週から'+j.weeks+'週に短縮。':''):'';
 const handNote=s.flags?.superEasy?'手計算ではひらめきが生まれやすくなります。':
   p.byHand?'このテーマは検算済み。':'成功後はこのテーマの数値計算＋15ポイント。';
 return '<div class="th-est"><b>'+j.label+'</b>'+
  '<div class="th-est-line"><strong>'+j.weeks+'週'+(j.reuse?'（'+material+'を流用）':j.retry?'（再計算）':'')+'</strong><span>終了予定　'+endLabel(s.m,j.end)+'</span></div>'+
  (j.breaks?.length?'<small>作業は実質'+j.weeks+'週。'+esc(breakNote(j))+'</small>':'')+
  '<div class="th-chips"><span>成功率　'+Research.chanceBand(j.chance,s.flags?.superEasy)+'</span><span>体力 −'+MX.energyCost(s,j.energy)*(j.method?1:j.weeks)+'</span><span>データ '+(j.wide?(discoveryLeft(s.m,p)?'5件＋発見の可能性（各テーマ1回）':'5件・このテーマは発見済み'):'1～2件')+'</span></div>'+
  methodGuide(s,p,j)+'<small>'+reuse+
  (j.method?(j.weeks>1?'初週のみ準備。翌週から別の行動ができます。':'1週で計算します。'):'計算機不要。全期間、自分で作業します。'+handNote)+
  (j.weeks>1&&!s.flags?.superEasy?'失敗は開始時にわかり、消費は初週分だけです。':'')+'</small>'+
  (!j.disabled&&!j.method&&j.weeks>1&&s.m.doc?.career?.route==='academic'&&!s.m.doc.degree?.failed&&j.end>=MX.jsps(4).open?'<p>手計算中は公募に応募できません。計算中に新しく届いた公募は、作業が終わる前に締め切られる場合があります。</p>':'')+
  (j.disabled?'<p>'+esc(j.disabled)+'</p>':warning?'<p>'+esc(warning.name+'は'+MX.date(warning.due)+'まで。'+warning.note)+'</p>':'')+
  '<button type="button" class="th-submit" data-do="mx-use" data-id="theory:run:'+i+'" '+(j.disabled?'disabled':'')+'>'+(j.retry?'再計算する':'計算を開始する')+'　'+j.weeks+'週</button></div>';
}
function targetMenu(p,wide){
 const target=targetFor(p,false);
 const outputs=study(p).items.map(k=>{
   const acquired=first(p).some(d=>!!d.strainStudy===!!p.strainStudy&&d.output===k);
   return '<option value="'+k+'"'+(target===k?' selected':'')+'>'+esc(specs[k].title.replace(/の(?:温度|相互作用|波数|圧力)依存性$/,'').trim())+(acquired?'（取得済）':'')+'</option>';
 });
 return '<div id="th-target"'+(wide?' hidden':'')+'><label for="th-output">優先する物理量</label>'+
   '<select name="th-output" id="th-output" aria-describedby="th-aim-note"><option value="">おまかせ（未取得を優先）</option>'+outputs.join('')+'</select>'+
   '<small id="th-aim-note">指定すると、成功時にその1件を取得。もう1件得られることもあります。</small></div>';
}
function form(s){
 const p=here(s),i=s.m.theory.lastPlan??(machine(s).reason?0:4);
 const radios=(name,key,opts,selected)=>'<fieldset><legend>'+name+'</legend>'+opts.map((v,k)=>'<label><input type="radio" name="th-'+key+'" value="'+k+'" '+(selected===k?'checked':'')+'><span>'+v+'</span></label>').join('')+'</fieldset>';
 const th=s.m.theory;
 const pending=th.application&&!th.account?'<p>共同利用計算機を申請中。'+esc(MX.date(th.application))+'に利用開始予定（同時実行枠＋1）。</p>':'';
 return status(s,true)+pending+'<section id="th-plan">'+radios('精度','fine',['標準','高精度 <small>＋1週</small>'],i>>1&1)+
  radios('計算手法','method',methods.map((v,k)=>v+(p.known.includes(k)?' <b>'+study(p).fit[k]+'</b>':'')+' <small>'+['紙と鉛筆','入門向き','＋1週','＋2週'][k]+'</small>'),i>>2)+
  radios('パラメータ範囲','wide',['限定','網羅的 <small>期間×3</small>'],i&1)+
  targetMenu(p,i&1)+'<div aria-live="polite" id="th-estimate">'+preview(s,i)+'</div></section>';
}
function change(s,root){
 const value=k=>Number(root.querySelector('input[name="th-'+k+'"]:checked').value);
 const i=value('method')*4+value('fine')*2+value('wide');
 const menu=root.querySelector('#th-target'),select=root.querySelector('#th-output');
 if(menu)menu.hidden=!!(i&1);
 const p=here(s);
 if(select&&typeof select.value==='string'){
   if(targetFor(p,false,select.value))p.priorityOutput=select.value;
   else delete p.priorityOutput;
 }
 s.m.theory.lastPlan=i;
 root.querySelector('#th-estimate').innerHTML=preview(s,i);
}
function experimentNotes(p){
 // Pair only the two handovers in the notebook, never in the eligibility
 // check for an overlay. Original indices and strain-specific IDs stay put.
 const handover=d=>!d.recheck&&!d.replication&&!d.historical;
 const shown=new Set();
 return p.experiments.map(d=>{
   if(shown.has(d))return '';
   const next=p.strainStudy&&!d.strainStudy&&handover(d)&&p.experiments.find(e=>
     e.strainStudy&&handover(e)&&e.output===d.output&&e.conditions===d.conditions+'　面内ひずみ0.3％');
   if(next){
     shown.add(next);
     return '<details><summary>'+esc(experimentTitle(p,d))+'と'+sampleName(next)+'</summary><div class="th-samples">'+
       [d,next].map(row=>'<div><strong>'+sampleName(row)+'</strong>'+chart([row],false,[d,next])+'</div>').join('')+'</div></details>';
   }
   const note=d.recheck&&d.output==='dynamic'&&!p.experiments.some(a=>!a.recheck&&matches(a,d))?
     '<p>2 Kでの中性子散乱。最初の励起スペクトルとは異なる測定です。共鳴モードを予言した計算図と比較できます。</p>':'';
   const tag=d.historical||d.replication||d.recheck?'　'+(d.label||experimentName(d)).replace('　面内ひずみ0.3％',''):'';
   return '<details><summary>'+esc(experimentTitle(p,d)+tag)+'</summary>'+note+chart([d])+'</details>';
 }).join('');
}
// Combine only analyzed calculations with matching settings. This is a
// notebook view, not an extra paper figure or a change to an earlier slide.
function domeComparison(p){
 if(p.key!=='pressSC')return '';
 const low=p.figs.find(f=>featureName(f)==='二つ目の超伝導ドーム'&&f.output==='tcP');
 if(!low)return '';
 const same=f=>f.output==='pt'&&f.branches?.length===1&&f.conditions===low.conditions&&
   (f.method??1)===(low.method??1)&&!!f.fine===!!low.fine&&
   (f.model||0)===(low.model||0)&&(f.parameter||0)===(low.parameter||0);
 const phase=p.figs.find(f=>f.run===low.run&&same(f))||p.figs.find(same);
 if(!phase)return '<p>発見図と同じ手法・精度・試料の圧力–温度相図を作ると、低圧側の超伝導ドームを重ねて見られます。</p>';
 const branch=low.points.filter(([x])=>x>=.3&&x<=.9);
 if(!branch.some(([,y])=>y>0))return '';
 const merged={...phase,combinedDomes:true,branches:[phase.branches[0],branch]};
 return '<details><summary>圧力–温度相図に二つ目の超伝導ドームを重ねる</summary>'+
   '<p>図'+(p.figs.indexOf(phase)+1)+'に、図'+(p.figs.indexOf(low)+1)+'の低圧側の境界を重ねました。0.6 GPa付近にも超伝導領域が見えます。</p>'+chart([merged])+'</details>';
}
function notes(s,p){
 if(!main(p))return '';
 const followUps=p.experiments.filter(d=>d.replication||d.recheck).map(d=>{
   const old=p.experiments.find(a=>!a.replication&&!a.recheck&&matches(a,d));
   if(!old)return '';
   const label=d.replication?'前回と別試料の追試':'最初の測定と追加測定';
   return '<details><summary>'+label+'　'+specs[d.output].title+'</summary>'+chart([old,d])+'</details>';
 }).join('');
 const progress=sampleProgress(p).map(({name,rows,progress})=>
   (name?'<p><strong>'+name+'</strong>　'+progress+'</p>':'')+'<ul>'+study(p).items.map(k=>{
     const ds=rows.filter(d=>d.output===k);
     return '<li><b>'+(ds.some(d=>d.analyzed)?'作図済':ds.length?'未解析':'未取得')+'</b>'+specs[k].title+'</li>';
   }).join('')+'</ul>').join('');
 return '<div class="th-notes"><strong>'+esc(requestText(p,s.m,MX.finished(s)))+'</strong>'+progress+
 p.data.map((d,i)=>d.analyzed?'':'<p>計算'+(i+1)+'　'+(p.strainStudy&&!d.strainStudy?'基準試料　':'')+esc(d.title)+'　Lv.'+d.lv+'</p>').join('')+
 p.overlays.filter(o=>o.inquiry).map(o=>'<p><strong>'+esc(o.title)+'の考察</strong><br>'+esc(o.inquiry.spot+'（'+o.inquiry.lens+'）　'+o.inquiry.plan)+(o.inquiry.result?'<br>'+esc(o.inquiry.result):'')+'</p>').join('')+
 checksFor(s.m,p).map(c=>'<details><summary>検証結果　'+esc(c.title)+'（'+esc(c.note.lens)+'）</summary>'+
   '<p>'+MX.date(c.w)+'　'+esc(c.source)+'</p>'+chart(c.rows)+'<p>'+esc(c.result)+'</p></details>').join('')+
 domeComparison(p)+followUps+experimentNotes(p)+'</div>';
}
function hint(s,p){
 if(!main(p))return ['research','研究テーマを切り替える','理論研のテーマを選んで研究を続けよう。'];
 const pending=p.data.filter(d=>!d.analyzed);
 if(pending.length)return ['analysis','計算結果を解析する',(pending.every(d=>d.method===0)?'手計算の結果をノートにまとめた。':'未解析の計算結果がある。')+'まずは一つずつ図にしてみよう。'];
 if(available(p,s.m)&&!pendingElsewhere(s.m,p))return ['social',!study(p).initial?'追加測定を相談する':previous(p,s.m)?'別試料で追試を相談する':'実験を相談する',requestText(p,s.m)];
 if(p.figs.length>=3&&!MPaper.manuscript(s.m,s.m.active)&&MPaper.actions(s).some(a=>a.id==='paper:write:'+s.m.active&&!a.disabled))return ['paper','論文にまとめる',p.request&&!p.request.result?'実験の返事を待たずに、理論だけで投稿してもいい。':'解析した図を選び、模型を検証しよう。'];
 if(!p.known.length&&s.m.w>1)return ['analysis','文献で相性を調べる','どの近似なら、この問題を無理なく扱えるかな。'];
 return ['research','計算の条件を選ぶ',s.m.theory.jobs.length?'ジョブが終わるまでに、文献を読み直しておこう。':'まず小さな模型で計算しよう。平均場なら短期間で見通しを立てやすい。'];
}
// Read the result actually drawn, not the target of a follow-up request.
// A negative recheck still has a recheck name but does not show that feature.
function followUpQuestion(rows,exp,further){
 const found=exp.ok&&exp.recheck;
 const lines=rows.filter(d=>!d.experiment);
 const name=exp.recheck||lines.map(featureName).find(n=>Object.hasOwn(followUps,n));
 if(!name)return;
 const predicted=lines.some(d=>featureName(d)===name);
 const feature='「'+name+'」';
 if(found&&!predicted){
   const test={
     '非相反応答の増幅':'電流反転で符号が変わらない項を調べます',
     '共鳴モードの出現':'波数で結ばれた二点のギャップの符号を変えて比べます',
     '二つ目の超伝導ドーム':'低圧側で磁気秩序と超伝導の競合を取り入れます',
     '磁化の符号反転':'電流に対する非線形の応答を取り入れます'
   }[name]||'模型で省いた相互作用を一つずつ戻します';
   return further?
     ['新しい項を加えた模型は、ほかの条件でも使えますか？','元の測定も同じ係数で説明できるか調べます','追加測定に合わせて全ての係数を決めます','合わなかった条件を考察から外します','新しい特徴と従来のデータを同時に説明できるかが大切だね。']:
     ['この図では追加測定だけに'+feature+'が見えます。計算で再現するには、どの仮定を見直しますか？',test,'同じ模型のまま計算点を増やし、見落としを調べます','以前の計算と同じ精度で実験点を補間します','図に載せた計算で省いた項が、測定値にどう効くか考えよう。'];
 }
 if(found&&predicted)return further?
   ['この一致を別の条件で試すには？','同じ模型と係数で未測定の条件を予測します','同じ実験点にもう一度合わせます','一致した点だけで平均を取ります','予測を先に示してから次の測定を頼もう。']:
   ['追加測定と計算の両方に'+feature+'が出ています。どう確かめましたか？','特徴の位置と大きさを分解能も含めて比べました','前の測定でも似た傾向があるか見直しました','信号の最大値で規格化して大きさの一致を確かめました','測定とどの計算が合ったのか、凡例を指して示そう。'];
 if(!predicted)return further?
   ['次の測定で条件をどう絞りますか？','予測した信号が検出限界を超える範囲を探します','同じ測定点を結ぶ線を太くします','全条件の平均値だけに注目します','条件を変えたときの信号と測定誤差を両方見積もろう。']:
   ['この図では測定にも計算にも'+feature+'は現れていません。何が言えますか？','この条件で未確認です。別条件での有無は未定です','予言した条件での再測定を提案します','二つの曲線の形が近いので、予言を実証できました','この図で分かる範囲をはっきりさせておこう。'];
 return further?
   ['予測した大きさの信号を見分けられますか？','分解能を入れた計算と実験の雑音を比べます','計算の刻みだけで判断します','信号のない点を除外します','信号が見えない理由は測定条件にもあるかもしれないね。']:
   ['計算で見えた'+feature+'が測定では見えないとき、まず何を調べますか？','測定範囲と検出限界を確認します','同じ条件でもう一度測って再現性を調べます','計算精度を上げれば測定でも現れると考えます','信号を捉えられる条件だったか、実験の人に聞いてみよう。'];
}

// An unconfirmed prediction can motivate a discussion. The note belongs
// to the plotted measurement, and is never an extra roll or a level bonus.
const discussionOptions={
 sq:[['回折ピークの幅','装置の分解能を入れても二つの候補のピークを見分けられるか調べます。'],
     ['ピークの波数','次近接の交換相互作用を変えて、最も安定な磁気構造の周期を計算します。'],
     ['磁気構造の周期','組成の異なる結晶で、同じ温度の回折ピークの位置を比べます。']],
 t1:[['最低温度の緩和率','回復曲線を十分長く測り、遅い緩和を読み取れる範囲を求めます。'],
     ['低温での傾き','ギャップの節の形を変え、同じ温度範囲で緩和率のべき指数を比べます。'],
     ['低温で残る緩和','残留抵抗の違う試料で、低温の緩和率と不純物散乱の関係を調べます。']],
 knight:[['転移前後の差','シフトの予想変化量と、線の中心を決めるときの誤差を比べます。'],
     ['低温のシフト','軌道成分を見積もってから、スピン成分の温度変化を比較します。'],
     ['シフトの温度変化','別の結晶でも磁場の向きをそろえ、各試料の転移温度を基準に比べます。']],
 band:[['重なった分散','バルクと表面のバンド間隔が分解能を超える波数で測ります。'],
     ['フェルミ準位との交点','化学ポテンシャルを変え、交点とフェルミ面の大きさを同時に調べます。'],
     ['表面付近のバンド','別のへき開面で同じ波数を測り、表面状態の違いを調べます。']],
 fs:[['輪郭の幅','運動量分解能を考慮して、フェルミ波数の誤差を見積もります。'],
     ['フェルミ面の大きさ','電子数を変え、フェルミ面の面積とバンドの交点を一緒に調べます。'],
     ['輪郭の広がり','結晶ごとに組成を調べ、同じ光子エネルギーで輪郭を比べます。']],
 nqr:[['分裂が見えない温度域','予想した分裂幅と転移直上の線幅を比べ、二本の線を見分けられるか調べます。'],
     ['9 Kでの変化','四極子と電場勾配の結合を見直し、サイトごとに周波数を計算します。'],
     ['分裂の見え方','ひずみの異なる結晶で、同じ温度における線幅と分裂を比べます。']],
 tc:[['最低到達温度','予測した転移温度よりも低いところまで測れたか、試料の温度を確かめます。'],
     ['転移を予想した組成','実際の結晶構造でバンドを計算し直し、対形成の強さを見積もります。'],
     ['試料ごとの転移','別の合成ロットでも相と組成を確認してから、同じ条件で転移を探します。']]
};
const lenses=['検出限界','模型の仮定','試料差'];
function optionsFor(p,o){
 const d=p.experiments[o?.expId];
 if(!d||d.ok!==false||!study(p).initial||d.recheck||supportingResult(d))return;
 return discussionOptions[d.output==='edge'?'band':d.output];
}
// Follow the measurement through multiple overlays, a degree change and a
// second notebook. A real replication has a separate experimentKey.
function inquiryId(p,o){
 const d=p.experiments[o.expId];
 return d&&p.key+'|'+experimentKey(p,d);
}
function checksFor(m,p){
 return m.projects.filter(a=>a.key===p.key).flatMap(a=>a.checkPlots||[])
   .filter(c=>p.experiments.some(d=>p.key+'|'+experimentKey(p,d)===c.key));
}
function availableChecks(m,p){
 const pending=new Map(),done=new Set(checksFor(m,p).map(c=>c.key));
 for(const [i,o] of p.overlays.entries()){
   if(!o.inquiry||!optionsFor(p,o)||!lenses.includes(o.inquiry.lens))continue;
   const key=inquiryId(p,o);
   if(!done.has(key)&&!pending.has(key)&&o.ids.some(id=>p.figs[id]?.points?.length))
     pending.set(key,{i,note:o.inquiry,key});
 }
 return [...pending.values()];
}
function shareCheck(m,p,key,note,result){
 // Keep the new trace separate from publishable figures. Only the original
 // data may count for the five basic plots, agreement or a doctoral paper.
 for(const [pid,project] of m.projects.entries()){
   if(!main(project)||project.key!==p.key)continue;
   for(const [i,overlay] of project.overlays.entries()){
     if(overlay.expId==null||inquiryId(project,overlay)!==key)continue;
     if(overlay.inquiry&&overlay.inquiry.lens!==note.lens)continue;
     overlay.inquiry={...note,result};
     for(const a of m.papers)if(a.first&&a.project===pid&&a.status==='draft'&&a.sent==null)
       for(const f of a.figures||[])if(f.overlay===i)f.inquiry={...overlay.inquiry};
   }
 }
}
// Upgrade previous notebook entries from their original plot, without
// rerunning the event, changing a submitted paper or awarding credit.
function restoreChecks(m){
 for(const p of m.projects.filter(main))for(const c of p.checkPlots||[]){
   const split=c.result?.startsWith('予想した分裂幅は約');
   const lots=c.title==='合成ロットを変えた抵抗測定'&&c.rows?.some(row=>row.label?.endsWith('x = 0.48'));
   const dispersion=c.title==='バルクと表面の候補の間隔'&&c.rows?.[0]?.label==='二つのピークの間隔';
   if(!split&&!lots&&!dispersion)continue;
   const o=p.overlays.find(item=>item.title===c.source&&inquiryId(p,item)===c.key);
   if(!o)continue;
   const id=o.ids.find(i=>p.figs[i]?.points?.length);
   const data=TheoryData.diagnostic(p.figs[id],p.experiments[o.expId],lenses.indexOf(c.note.lens),id+1);
   if(!data)continue;
   if(split||dispersion){
     if(dispersion)c.rows=data.rows;
     c.result=data.result;
     shareCheck(m,p,c.key,c.note,c.result);
     for(const q of m.queue)if(q.comparison?.verification===c.key&&q.title==='ずれの検証結果')q.text=c.result;
   }else c.rows.forEach((row,i)=>{if(data.rows[i])row.label=data.rows[i].label;});
 }
}
function checkDifference(s,index){
 const m=s.m,p=here(s);
 const entry=availableChecks(m,p).find(x=>x.i===index);
 if(!entry)return;
 const {key,note}=entry,o=p.overlays[index],d=p.experiments[o.expId];
 const calc=o.ids.map(id=>p.figs[id]).find(f=>f?.points?.length);
 const lens=lenses.indexOf(note.lens),data=TheoryData.diagnostic(calc,d,lens,p.figs.indexOf(calc)+1);
 if(!data)return;
 const {title,result,rows}=data;
 (p.checkPlots??=[]).push({key,w:m.w,source:o.title,note:{...note},title,result,rows});
 shareCheck(m,p,key,note,result);
 say(s,partner[study(p).lab],[
   '「'+note.spot+'」の件、測定条件が分かるように記録をまとめたよ。どこまで見分けられるか調べてみよう。',
   '「'+note.spot+'」が気になるんだね。仮定を変えると、元の計算とどう違ってくるかな？',
   '「'+note.spot+'」について、別の試料の記録も見つかったよ。条件をそろえて比べてみよう。'
 ][lens],'共同研究の続き');
 MX.gain(s,'analysis',2);MX.gain(s,'energy',-4);
 const q=say(s,'me',result,'ずれの検証結果');
 q.comparison={project:m.active,ids:[],verification:entry.key,title};
 q.plotResult=true;
 say(s,'prof','予想と違ったところを残しておいてよかったね。元の比較図と一緒に、今日の図もノートに挟んでおこう。','検証を終えて');
}
function discussDifference(s,index,pick){
 const p=here(s),o=p.overlays[index],options=optionsFor(p,o);
 if(!options||o.inquiry)return;
 const teacher=partner[study(p).lab];
 if(pick==null){
   const choices=options.map(([spot],i)=>choice('explain:'+index+':'+i,spot+'を調べる',lenses[i]+'に注目する'));
   choices.push(choice('later','あとで考える','「解析」から、週を進めずに相談できます。'));
   const q=ask(s,teacher,'同じ図を見ながら考えようか。計算と測定の違い、どこから調べてみたい？',choices,lab(p)+'と比較図を検討');
   q.comparison={...o,project:s.m.active,manual:true};
   return;
 }
 if(!Number.isInteger(pick)||!options[pick])return;
 const [spot,plan]=options[pick];
 const note={spot,plan,lens:lenses[pick]};
 // A player can defer two comparisons before choosing what to investigate.
 // Tie both plans to the same incoming data.
 const key=inquiryId(p,o);
 for(const other of p.overlays)if(!other.inquiry&&inquiryId(p,other)===key)other.inquiry={...note};
 say(s,'me',spot+'が気になります。'+plan,'ずれの原因を考える');
 say(s,teacher,['そうだね。見えなかった信号をどこまでなら見分けられたか、こちらでも測定記録を調べておくよ。',
   '面白いね。仮定を変えたら、今まで説明できていたところも一緒に確かめよう。',
   '試料が変わると、ほかの条件も変わりやすいんだ。こちらで試料の履歴をそろえてみるよ。'][pick],'共同研究の次の一手');
 let updated=false;
 for(const a of s.m.papers)if(a.project===s.m.active&&a.first&&a.status==='draft'&&a.sent==null)
   for(const f of a.figures||[])if(f.overlay!=null&&p.overlays[f.overlay]?.inquiry?.lens===note.lens&&inquiryId(p,p.overlays[f.overlay])===key){f.inquiry={...note};updated=true;}
 say(s,'me',updated?'話し合った内容を原稿の考察に書き加えた。':'検証の方針をノートに残した。「解析」から一度だけ、ずれの原因を確かめられる。','比較図の考察');
}

function venue(p,further,f){
 const o=f?.overlay;
 if(o?.expId!=null){
   const exp=p.experiments[o.expId],rows=overlayRows(p,o);
   if(exp&&rows.every(Boolean)){
     const status=agreementStatus(rows);
     if(status.supporting&&p.key==='orders')return ['磁気構造はこの図だけで決まりますか？',
       '回折でピークの波数が合うかも調べます','縦軸をそろえれば構造は決まります','磁化率の山だけで周期まで分かります',
       '磁気構造を決めるには、どの波数に散乱が出るかが大切だね。'];
     if(status.supporting)return ['この測定だけで予言を確かめられますか？',
       exp.output==='heat'?'転移は見えますが、節の有無は緩和率も含めて検討します':'NQRの分裂を検出できる条件まで調べる必要があります',
       'この図だけで予言が正しいと分かります','他の測定は使わず、計算の方だけを調整します',
       'この図から分かることと、別の測定が要ることを分けて答えよう。'];
     if(!exp.ok&&exp.output==='edge')return further?
       ['次はどの波数で測定しますか？','表面とバルクの分散が離れると予想した波数です','測定点が最も密な波数です','常に波数ゼロで測ります','二つの分散の間隔と、測定で見分けられる幅とを比べてみよう。']:[
       'この分散が表面由来かどうか、次は何を調べますか？','光子エネルギーごとの測定をバルクの分散と照合します',
       'ゼロエネルギーを横切ることだけを確認します','理論に重なるようエネルギーの目盛りを変えます',
       '分散が見えても、表面由来とは限らない。バルクのバンドと区別できる条件を探そう。'];
     const extra=followUpQuestion(rows,exp,further);
     if(extra)return extra;
     if(!exp.ok||status.feature)return further?
       ['この不一致をどう切り分けますか？','測定条件と分解能を確かめて模型を見直します','実験点に重なるまで計算結果を拡大します','測定点の間を補間して理論と比べます','測定で見分けられる差かどうかが出発点だよ。']:
       ['計算の特徴が実験で見えない時、まず何を確認しますか？','測定範囲と検出限界を確認します','近似を捨てて計算を一からやり直します','理論値の刻みを細かくして描き直します','信号を捉えられる条件だったか、実験の人に聞いてみよう。'];
     if(!status.ok)return ['以前の計算との差はどう示しますか？','同じ軸に再計算の結果も重ねます','実験に一番近い曲線だけを示します','全ての曲線を個別に規格化します','どんな条件で、どこに差が出たか見せよう。'];
     if(exp.output==='sq')return further?
       ['ピーク位置の一致で磁気構造まで決まりますか？','複数の反射の相対強度も検証します','波数が一致すれば構造も決まります','一番強い反射の幅だけを比べます','磁気構造を絞るには、複数の反射を比べてみよう。']:
       ['磁気構造因子のどこまで実験と一致しましたか？','ピークの位置と相対強度を分けて示します','最も強いピークの高さだけを示します','理論と実験で波数の原点を別々に選びます','ピーク位置が同じでも、強度の比較には規格化の確認が必要だね。'];
     return further?
       ['実験との一致が偶然でないか、どう調べますか？','同じ模型で別の物理量も予測します','測定点ごとに模型の係数を決め直します','今の図の計算精度だけを上げます','新しい予測でも実験と合えば、説明が強くなるよ。']:
       [specs[exp.output].title+'の実験と計算をどう比べましたか？','同じ条件をそろえ誤差の範囲で比べました','特徴の出た場所だけを合わせました','軸の単位を省いて全体の形を合わせました','実験の精度と計算の仮定を明示しよう。'];
   }
 }

 const d=p.data[f?.base]||p.data[f?.data]||p.data[p.figs[f?.index]?.data]||p.data.at(-1);
 const label=specs[d?.output]?.title||'この計算';
 if(further)return [label+'の予測をどのように検証しますか？','別の手法で同じ物理量を計算します','パラメータを増やして同じ図を描きます','最も細かい刻みの計算だけを採用します','仮定の違う計算で結論が保つか確かめよう。'];
 return [
  ['手計算で落とした項の影響は？','小さな項を戻し解が保たれる範囲を示します','式を短く整理して対称性を強調します','計算結果が一致した領域だけを示します','近似を外しても残る性質を探そう。'],
  ['平均場で見つけた解は安定ですか？','複数の初期値から自由エネルギーを比べます','反復回数を増やして収束した解を使います','秩序変数の大きい解から順に調べます','収束しただけでは安定な解とは言えないね。'],
  ['有限サイズの影響をどう見分けますか？','格子サイズを変えて傾向を追います','同じ格子で計算精度を上げます','同じ次元で相互作用を細かく振ります','異なる大きさで比較しよう。'],
  ['第一原理計算の収束は何で判断しましたか？','波数点とカットオフを独立に変えました','格子定数と結晶構造を同時に変えました','同じ条件で別の物質の計算も試しました','収束の基準を物理量ごとに示そう。']
 ][d?.method??1];
}
// Shared graduation, funding and mentoring scenes also serve the three experimental labs.
// Translate only the phrases about the student's own work. Requests and measurements
// from partner labs, and archived undergraduate work, keep their original labels.
const reviewFinding='査読中の研究も、測って分かったこと';
const vocabulary=new Map([
 [reviewFinding,'査読中の研究も、計算で分かったこと'],
 ['本屋・雑貨屋・装置','本屋・雑貨屋・計算機'],
 ['測定の読み方','計算の読み方'],
 ['初めて実験する学生に、データの読み方','初めて計算する学生に、結果の読み方'],['測定条件も分からないと、比べていいのか','計算条件も分からないと、比べていいのか'],
 ['背景と測定法をまとめる','背景と計算手法をまとめる'],['研究の背景と測定方法をまとめた','研究の背景と模型、計算手法をまとめた'],
 ['装置の説明に模式図を入れた','模型の仮定が伝わるように、模式図を入れた'],['来年度の測定に向けて','来年度の計算に向けて'],
 ['最初の測定で、どんな結果','最初の計算で、どんな結果'],['最初の測定では、何を基準','最初の計算では、何を基準'],
 ['測定ノート','計算ノート'],['測定の記録と','計算の記録と'],['実験用品・日用品','計算用品・日用品'],['研究用の測定機器','ワークステーション・GPU'],['装置の特売','計算機の特売'],
 ['同じように測ってみたい','同じ計算を試したい'],['同じ測定をしても','同じ計算をしても'],['実験の引き継ぎメモ','計算の引き継ぎメモ'],['誰もいなくなった実験室','誰もいなくなった居室'],
 ['実験を一つ終えると','計算を一つ終えると'],['自分で考えて測ってた','自分で考えて計算してた'],['同じ条件で測った二つの結果','条件をそろえて計算した二つの結果'],
 ['装置の記録と合い','ジョブの記録と合い'],['博士課程で測った','博士課程で計算した'],['手元の測定から言える','手元の計算から言える'],
 ['装置を見に','計算機を見に'],['研究室でよく使う装置の開発','研究室でよく使う計算環境の開発'],['あの装置、今度','あの計算機、今度'],
 ['測った条件を一つずつ','計算条件を一つずつ'],['受賞済みの測定を','受賞済みの計算結果を'],['前の論文と測定条件','前の論文と計算条件'],
 ['修士のときに測ったデータ','修士のときに計算したデータ'],['実験準備・測定の成功率','計算の成功率'],['実験力','計算力'],['実験装置販売店','計算機販売店'],['測定機器・研究設備','計算機・研究設備'],
 ['博士課程の測定','博士課程の計算'],['博士の新しい測定','博士の新しい計算'],
 ['新しく測った','新しく計算した'],['新たに測った','新たに計算した'],['新たな測定','新たな計算'],['新たに測定','新たに計算'],
 ['実験方法','模型と計算方法'],['実験事実を中心に','計算で確かめたことを中心に'],['卒研の実験ノート','卒研の実験ノート'],['実験ノート','計算ノート'],['実験記録','計算記録'],['測定記録','計算記録'],
 ['測った日には','計算した日には'],['この実験を始めた','この計算を始めた'],['最初の実験から','最初の計算から'],
 ['次の実験','次の計算'],['次にやりたい実験','次にやりたい計算'],['どの実験から','どの計算から'],['実験を再現できるように、装置の設定と測定手順','計算を再現できるように、模型の定義と計算手順'],
 ['最初に実験室を案内してもらった','初めて黒板を半分貸してもらった'],['今の実験に','今の研究に'],['実験と重なり','ゼミと重なり'],
 ['申請書に書いた実験','申請書に書いた計算'],['実験に明け暮れ','計算に明け暮れ'],['もう少し実験に','もう少し研究に'],
 ['みんなの予備実験','みんなの予備計算'],['自分の実験につながってる','自分の計算につながってる'],
 ['同じ実験をしている','同じ手法を使っている'],['装置の写真','計算ノート'],['装置も気になる','手法も気になる'],['装置の仕様を実験した順番','記号の定義を式に出る順番'],
 ['装置のカタログ','計算機のカタログ'],['欲しかった装置','欲しかった計算機'],['欲しかった測定器','欲しかった計算機'],['何を測りたくてどの機種','どんな計算をしたくてどの機種'],
 ['繰り返し測った結果から、ばらつきの幅','刻み幅を変えた結果から、誤差の大きさ'],['どの測定を次に','どの計算を次に'],['測定と発表の準備','計算と発表の準備'],
 ['この条件で測った','この条件で計算した'],['測定を始めた頃','計算を始めた頃'],['測定番号','ジョブ番号'],['二番と三番の測定','二番と三番の計算'],
 ['どこまで測って、どこからが予想','どこまで計算して、どこからが予想'],['校正記録と測定条件','入力値と計算条件'],['双方の測定条件','双方の計算条件'],['測定時間がもう一日','計算時間がもう一日'],
 ['この測定結果、','この計算結果、'],['測定結果のどこ','計算結果のどこ'],['装置が違っても比べられる','計算環境が違っても比べられる'],
 ['何を測ったかは','何を計算したかは'],['試料の向きって、図で描','格子の向きって、図で描'],
 ['先輩も何か測ってる','先輩も何か計算してる'],['どんな測定をしたい','どんな計算をしたい'],['私も測り直して','私も計算し直して'],
 ['何を測りたい？','何を解きたい？'],['その測り方なんですか','その近似を選ぶんですか'],['自分でも測ってみた','自分でも計算してみた'],
 ['次に測りたい','次に解きたい'],['凡例に測定条件','凡例に計算条件'],['測定条件を決めるまで','計算条件を決めるまで'],
 ['何を知りたくて測った','何を知りたくて計算した'],['来週の測定の先','来週の計算の先'],['実験がうまくいかなかった','計算がうまくいかなかった']
]);
const wordPattern=new RegExp([...vocabulary.keys()].join('|'),'g');
function wording(text,s,q){
 if(q){
   // The TA reads an experimental paper. Its methods and the measurements
   // supplied by another lab keep their names, even when the player speaks.
   if(q.researchVisit||q.measurements||q.comparison?.expId!=null||
      /^(?:home|macro|beam)Room$/.test(q.place)||/^(?:TA　|二つの論文|卒研の|実験の依頼|実験を相談|追加測定)/.test(q.title))return text;
   if(q.actor&&!['me','self','prof'].includes(q.actor)){
     const who=MSocial.person(s,q.actor);
     const lab=who?.lab||who?.formerLab;
     if(lab&&lab!=='theory')return text;
   }
 }
 const translate=value=>value.replace(wordPattern,t=>vocabulary.get(t));
 // Only protect the student's name in a salutation or self-introduction.
 // A student named 実験力 must still see 計算力 on the skill label.
 const name=s?.player?.name;
 if(q&&name){
   for(const [intro,suffix] of [['','さん、'],['「来春からお世話になります、','です！'],['お世話になっております。','です。']]){
     if(text.startsWith(intro+name+suffix))return intro+name+translate(text.slice(intro.length+name.length));
   }
 }
 return translate(text);
}
const memoryTitles=new Set([...stories.map(a=>a[0]),...Object.keys(partner).map(k=>MX.labs[k]+'で計算結果を報告'),'ファイル名と計算ノート','先輩の計算ノート','ディンガーの巡回路','中庭で見つけた答え','有限サイズ効果だった？','計算機の順番待ち','発表前にメンテナンス','海の向こうから','予言が引用された日','理論予言の実証','黒板から実験室へ','実験と予言の食い違い']);
return {wording,memoryTitles,visitPlan,visitWeek,visitPublication,visitData,visitTitle,visitComparison,discuss,init,tour,week,after,forceHand,calendar,slots,availability,actions,doAction,choose,plan,outputPool,topicsMenu,dataTags,dataGrade,work,improve,bonuses,confirmationFor,previousAuthors,signDraft,copyContacts,paperFigures,pickComparison,experimentLevel,comparisonGrade,overlayRows,conditionKey,experimentKey,resultKeys,restore,notes,summary,hint,status,form,change,venue,applicable,requestText,afterStudy,reportDate,machine};
})();

