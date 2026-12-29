
// Publication date and the measurements cited in a submitted paper are
// independent requirements. A single first-author article can satisfy both.
// Keep paper indices in the save. The submitted version is a snapshot;
// a later referee decision must not rewrite an earlier public hearing.
(() => {
'use strict';
const stages={review:'査読中',major:'大幅修正中',minor:'修正中',accepted:'掲載待ち',published:'掲載済み'};
const chapters=['問いと先行研究','実験方法','結果と考察','総括と謝辞'];
const approaches={facts:'実験事実を中心にまとめる',model:'新しい解釈を提案する',check:'追加検証を行う'};
const C=(id,label,desc='')=>({id:'degree:'+id,label,desc});
const state=s=>s.m.doc?.degree;
const slideLimit=10;
const opening=()=>MX.at(5,9,1);
const opensInSeptember='博論の執筆はD3の9月第1週からだ。';
const publicationRule='提出するには、選んだ論文のうち1本以上が博士課程で掲載されている必要がある。';
const introduction='博論にまとめたい筆頭論文は、査読中でも選んで書き始めていいよ。提出のときは、選んだ中に博士課程で掲載されたものを少なくとも1本入れてね。修士のときに測ったデータも使えるよ。';
const contribution=m=>m.lab==='theory'?'博士で得た新しい計算結果か、新たな実験との比較図':'博士に入ってから新しく測った成果';
const newWork=m=>(m.lab==='theory'?'同じ条件の再計算だけでは新しい成果にならないよ。計算手法や精度を変えてみよう。':'それと、')+contribution(m)+'も、筆頭で投稿しておいてね。こちらは査読中でもいい。その論文が載れば、1本で両方を兼ねられるよ。';
const labText=(m,text)=>m.lab==='theory'?MTheory.wording(text):text;
const schedule=m=>'いよいよD3だね。9月第1週から博論を書けるよ。公表論文と、'+contribution(m)+'の投稿を確認しておこう。全四章で四週間、提出は1月第1週だよ。';
const missedReport='D3発表会未発表';
const reportJobRule='単位取得退学で企業に就職するにも、この発表が必要だ。';
const reportClosing={title:'D3発表会を終えて',text:'これで博士課程の単位は取れたぞ！　あとは博士論文を提出して、公聴会に臨もう。'};
function init(s){
 if(!s.m.doc||state(s))return;
 s.m.doc.degree={progress:0,slides:0,slideScale:slideLimit,reportReady:false,presented:false,submitted:false,passed:false,failed:'',retry:false,history:[]};
}
function needsReport(s,y=s.m.y){
 const t=state(s);
 return !!t&&y>=5&&y<=7&&!t.presented&&!t.passed;
}
function deadlines(s){
 const y=Math.max(5,s.m.y);
 return {meeting:MX.at(y,11,3),due:MX.at(y,1,1),defense:MX.at(y,1,3),retry:MX.at(y,2,2)};
}
// Eligibility belongs to a paper. The selection window belongs to this
// year's dissertation, including the filing week until it is handed in.
function publicationWindow(s){
 const t=state(s);
 if(!t)return 'none';
 if(t.passed)return 'passed';
 if(t.failed)return 'closed';
 if(t.submitted)return 'filed';
 if(s.m.w>deadlines(s).due)return 'closed';
 return s.m.w<opening()?'early':'open';
}
const publicationStart='D3の9月第1週から選べる。';
function publicationNote(s,published){
 switch(publicationWindow(s)){
  case 'early':return published?'D3の9月第1週から公表論文に使える。':'公表論文の候補。'+publicationStart+publicationRule;
  case 'open':return published?'博士論文の公表論文に使える。':'公表論文に選んでおける。'+publicationRule;
  case 'filed':return '博士論文は提出済み。公表論文は変更できない。';
  case 'passed':return '博士論文の審査に合格済み。公表論文は確定している。';
  case 'closed':return s.m.y<7?'今年度の公表論文の選択は終了。来年度も在籍すれば改めて選べる。':
    '今年度が最後の審査だった。公表論文の選択は終了した。';
  default:return '';
 }
}
function calendar(s,w){
 const a=[],t=state(s),y=MX.cal[w]?.y;
 if(!t||!(y>=5))return a;
 const meeting=MX.at(y,11,3),missed=t.history.some(h=>h.w===meeting&&h.label===missedReport);
 if(w===opening())a.push('博士論文の執筆開始');
 // Before preparation was a command, every completed report was in D3.
 const completed=t.presented&&(t.reportWeek??MX.at(5,11,3))===meeting;
 if(w===meeting&&(needsReport(s,y)||completed||missed))a.push('D3発表会');
 if(missed)return a;
 if(w===meeting-1&&needsReport(s,y)&&!(y===s.m.y&&t.reportReady))a.push('D3発表資料の準備期限');
 if(y===s.m.y&&w>=s.m.w){
   const plan=filingPlan(s);
   if(plan&&w<=deadlines(s).due-6&&w>=opening()&&!candidates(s).selectable.length){
     const issue=issueSchedule(s,plan);
     if(issue.journal&&w===issue.finish)a.push('公表論文の初稿を仕上げる最終週');
     if(issue.journal&&w===issue.post)a.push('公表論文の掲載から逆算した投稿最終週');
   }
   if(plan&&w<=deadlines(s).due-6&&w>=opening()&&s.m.papers.some(p=>p.first&&['minor','major'].includes(p.status))){
     const revision=revisionSchedule(s,plan);
     if(w===meeting-1&&revision?.reportClash)a.push('D3発表準備と査読の日程を確認');
     if(w===revision?.reply)a.push('公表論文の査読への返答最終週');
     if(w===revision?.resubmit)a.push('公表論文の再投稿最終週'+(revision.cmd==='quick'?'（実例集を使用）':''));
   }
   if(plan&&(w===plan.finish||w===plan.post||w===plan.start||w===s.m.w&&plan.post==null)){
     if(!candidates(s).main.length){
       if(w===plan.finish)a.push('博士の成果の初稿を'+(plan.draftWeeks>1?'書き始める':'仕上げる')+'最終週');
       if(w===plan.post)a.push('博士の成果の投稿最終週'+(plan.need?'（博論の執筆から逆算）':'（博論の提出期限）'));
       if(w===s.m.w&&plan.post==null)a.push('博論に必要な投稿と執筆の週が不足'+missedPost(s,plan));
     }else if(w===plan.start)a.push(t.progress?'博士論文執筆再開の最終週':'博士論文執筆開始の最終週');
   }
 }
 if(w===MX.at(y,1,1))a.push('博士論文提出期限');
 if(w===MX.at(y,1,3)&&!t.history.some(h=>h.w===MX.at(y,1,1)))a.push('博士論文公聴会');
 if(w===MX.at(y,2,2)&&(t.retry&&y===s.m.y||t.history.some(h=>h.w===w)))a.push('博士論文再審査');
 return a;
}
// Older saves have only a single publication index (including index 0).
function publications(t){
 return Array.isArray(t.publications)?t.publications:t.publication==null?[]:[t.publication];
}
function candidates(s,picked){
 const m=s.m,t=state(s),pub=[],pending=[],main=[];
 for(const [i,p] of m.papers.entries()){
   if(MPaper.doctoralPublication(m,p))pub.push(i);
   else if(MPaper.pendingPublication(m,p))pending.push(i);
   if(MPaper.doctoralSubmission(m,p))main.push(i);
 }
 // Re-evaluate each selected index without changing the player's order.
 // A review can become an issue (or a rejection) between writing and filing.
 const selectable=[...pub,...pending];
 const selected=[...new Set(picked??publications(t))].filter(i=>selectable.includes(i));
 const publishedPicks=selected.filter(i=>pub.includes(i));
 const publication=selected[0];
 // Use an actual doctoral measurement for chapter III and the hearing.
 // A separate submission can supply this evidence without a second picker.
 // Chapter III or an existing deck can use a doctoral paper outside the
 // publication list. Keep its evidence through additions, sorting and undo.
 const work=subjectUndo(s)?.work??t;
 const basis=work.writtenPapers;
 const keep=main.includes(work.result)&&basis?.length&&sharesSubject(m,selected,basis);
 // A player may narrow a multi-study chapter to another paper it already
 // cited. A newly added paper must not displace a separate submission.
 const cited=basis?.find(i=>selected.includes(i)&&main.includes(i));
 const result=publication==null?undefined:
   cited??(keep?work.result:selected.find(i=>main.includes(i))??(main.includes(t.result)?t.result:main[0]));
 return {pub,selectable,publishedPicks,main,publications:selected,publication,result};
}
function thesisTitle(m,ids){
 return [...new Set(ids.map(i=>m.papers[i].title))].join('・');
}
function bindPapers(m,t,c){
 t.publications=c.publications.slice();
 t.publication=c.publication;
 t.result=c.result;
 t.title=thesisTitle(m,c.publications);
}
function publicationAdvice(m){
 if(m.papers.some(p=>p.first&&p.status==='rejected'))return '掲載を見送られた筆頭論文は、別誌に投稿すると選べる。';
 return '博論に使う筆頭論文を投稿しよう。査読中から選べる。修士のときに測ったデータも使える。';
}
function resultAdvice(m,hasPublication){
 const papers=m.papers.filter(p=>p.first&&MPaper.doctoralEvidence(m,p));
 const results=m.lab==='theory'?'博士で得た研究成果':'博士で測った成果';
 const note=hasPublication?'査読中でも投稿の条件は満たせる。':'博士課程で掲載されれば、その1本で公表論文も兼ねられる。';
 if(papers.some(p=>p.status==='rejected'))return results+'をまとめた筆頭論文を別誌に投稿しよう。'+note;
 if(papers.some(p=>p.status==='draft'))return results+'の原稿がある。筆頭で投稿しよう。'+note;
 if(m.lab==='theory')return contribution(m)+'を筆頭論文に入れて投稿しよう。'+note;
 return '博士に入ってから新たに測ったデータを図にして、筆頭論文に入れて投稿しよう。'+note;
}
function preparation(m,c){
 if(!c.main.length)return resultAdvice(m,c.pub.length>0);
 if(!c.selectable.length)return publicationAdvice(m);
 if(!c.pub.length)return '博士で新たに測った成果は投稿済みだ。査読中から博論を書ける。'+publicationRule;
 return '公表論文の候補があり、博士で新たに測った成果も投稿済みだ。';
}
function openingLine(s,c){
 if(!c.selectable.length||!c.main.length)return '博論の執筆が始まる時期だ。'+preparation(s.m,c);
 return c.publication==null?'今日から博論を書ける。「研究室」の「博士論文」で、公表論文を選ぼう。'+(c.pub.length?'':'査読の返事を待たずに始められる。'):'今週から博論の執筆に取りかかろう。';
}
function writingNeed(s,c){
 if(!c.selectable.length||!c.main.length)return preparation(s.m,c);
 if(c.publication==null)return '「公表論文を選ぶ」で筆頭論文を1本以上選ぼう。査読中でも選べる。';
 return '';
}
// Bound the earliest possible issue by announced status, not by the
// hidden referee verdict or its randomly scheduled delivery date.
function awaitingIssue(m,p,due){
 if(p.status==='accepted')return p.online==null||p.online<=due;
 return p.status==='review'&&Math.max(m.w+2,p.sent+6)<=due;
}
function reviewWait(s,c){
 const m=s.m,{due}=deadlines(s);
 const order=[...c.publications,...c.selectable];
 const i=order.find(i=>m.papers[i].status==='review'&&awaitingIssue(m,m.papers[i],due));
 if(i==null)return '';
 const p=m.papers[i];
 const which=c.publications.includes(i)?'選択中の':c.publications.length?'別の候補の':'';
 return which+'「'+p.title+'」は'+(p.round?'再査読':'査読')+'の結果待ち。掲載時期はまだ確定していない。';
}
function publicationTooLate(s,c){
 const m=s.m,t=state(s);
 if(!t||m.y<5||t.submitted||t.failed||t.passed)return false;
 const {due}=deadlines(s);
 if(m.w+6<due||m.w>due)return false;
 c??=candidates(s);
 if(c.pub.length||c.selectable.some(i=>awaitingIssue(m,m.papers[i],due)))return false;
 if(m.w+6>due)return true;
 // At exactly six weeks a separate response consumes the only posting
 // slot. A completed reply, same-week response or ready new paper can fit.
 const plan=filingPlan(s);
 if(revisionSchedule(s,plan,c)?.start===m.w)return false;
 if(!plan?.open.includes(m.w))return true;
 const issue=MPaper.issuePlan(s);
 return !issue.journal||issue.weeks>6||!!issue.draftWeeks;
}
function publicationNeed(s,c){
 if(c.publishedPicks.length)return '';
 if(c.pub.length)return '「公表論文を選ぶ」で、博士課程で掲載済みの筆頭論文も1本選ぼう。';
 const revision=revisionSchedule(s,filingPlan(s),c);
 if(revision)return publicationRule+revision.note;
 const pool=c.publications.length?c.publications:c.selectable;
 const date=Math.min(...pool.map(i=>s.m.papers[i]).filter(p=>p.status==='accepted'&&p.online>s.m.w).map(p=>p.online));
 const schedule=Number.isFinite(date)?'掲載予定は'+MX.date(date)+'。'+(date>deadlines(s).due?'この論文の掲載は今年度の提出期限に間に合わない。':''):'';
 return publicationRule+schedule+(!schedule||date>deadlines(s).due?reviewWait(s,c):'');
}
function filingNeed(s,c){
 return writingNeed(s,c)||publicationNeed(s,c);
}
// Only show announced issue dates. A private referee decision is not a
// publication promise. Writing can start before the first issue arrives.
function submissionAdvice(s,draft){
 const m=s.m,t=state(s);
 if(!t||t.passed||t.submitted||!draft?.first)return '';
 const c=candidates(s),plan=writingPlan(s);
 const other=c.selectable.filter(i=>m.papers[i]!==draft);
 const fresh=MPaper.doctoralEvidence(m,{...draft,sent:m.w});
 if(c.pub.length&&c.main.length)return '';
 const work=4-t.progress;
 const another=!c.pub.length&&!other.length&&m.papers.some(p=>p!==draft&&p.first&&p.progress===4&&
   ['draft','rejected'].includes(p.status)&&MPaper.issuePlan(s,p).journal);
 const issue=c.pub.length?'公表論文の候補は掲載済み。':other.length?
   '未掲載の筆頭論文がほかに'+other.length+'本。'+publicationRule:
   (another?'ほかにも投稿できる原稿がある。':'この原稿が公表論文の唯一の候補。')+
   '査読中から公表論文に選べる。提出には掲載が必要で、採択から掲載まで2週かかる。'+firstIssueWindow(s,c,draft);
 const data=m.lab==='theory'?(c.main.length?'博士の新しい成果は投稿済み。':fresh?'この原稿を投稿すれば、博士の新しい成果の条件を満たす。':contribution(m)+'の投稿も必要。'):c.main.length?'博士の新しい測定結果は投稿済み。':fresh?'この原稿を投稿すれば、博士の新しい測定結果を含む投稿になる。':
   '博士で新しく測った成果の投稿も必要。';
 const timing=!work?'':plan&&!c.main.length?
   (c.selectable.length?'':'掲載時期とは別に、博論の執筆に必要な週も確保しよう。')+postingSchedule(s,plan,true):
   plan?.start?'博論は残り'+work+'章。今の予定では'+shortDate(plan.start)+'が執筆開始の最終週。':
   plan?'博論の執筆は残り'+work+'週。今の予定で空いているのは'+plan.left+'週。':
   m.y<5?'博論は全4章で4週。D3の1月第1週が提出期限。':'';
 return issue+data+timing;
}
// Once only the writing weeks remain, even an immediate submission
// would be one week too late. Do not show a still-feasible start date.
function missedPost(s,plan){
 return plan.start===s.m.w?'（投稿は遅くとも'+shortDate(s.m.w-1)+'まで）':'';
}
function postingSchedule(s,plan,brief=false){
 const work=s.m.lab==='theory'?'博士で得た研究成果':'博士で測った成果';
 if(!plan)return work+'も、博論の執筆前に筆頭で投稿しよう。';
 if(plan.draftWeeks&&plan.finish==null)return '初稿にあと'+plan.draftWeeks+'週、投稿に1週必要だ。今の予定では今年度の提出に間に合わない。';
 if(plan.post==null)return (brief?'':work+'の')+'投稿にもう1週必要だ。今の予定では今年度の提出に間に合わない。'+missedPost(s,plan);
 const draft=plan.finish==null?'':shortDate(plan.finish)+'までに初稿を'+(plan.draftWeeks>1?'書き始めて、':'仕上げて、');
 return draft+(brief?'':work+'を')+shortDate(plan.post)+'までに筆頭で投稿しよう。残り'+plan.need+'章は'+shortDate(plan.start)+'までに書き始めよう。';
}
function publicationMeeting(s){
 const m=s.m,t=state(s),plan=writingPlan(s);
 if(!plan||!plan.work)return;
 const c=candidates(s);
 const issues=c.selectable.map(i=>m.papers[i]).filter(p=>p.status==='accepted'&&p.online>m.w).sort((a,b)=>a.online-b.online);
 const current=issues[0],published=c.pub.map(i=>m.papers[i]);
 // Once the first usable paper appears, later publications need no warning.
 if(published.length){
   const first=published.find(p=>(p.published??p.online)===m.w);
   if(!first||published.some(p=>(p.published??p.online)<m.w)||plan.left>=plan.need||t.lateMeeting===m.y)return;
   t.lateMeeting=m.y;
   const job=t.presented&&globalThis.DCareer?.offers(s).some(o=>o.kind==='company');
   const later=m.y<7?(job?'来年度も残って仕上げるか、単位取得退学で内定先に進むか。三月の面談で一緒に考えよう。':
     '今から書いた章は来年度に持ち越せるよ。三月に、続きの計画を立てよう。'):
     '今年が最後の審査だね。三月の面談で、この先の進路を相談しよう。';
   MX.say(s,'prof','あの論文、ようやくみんなに読んでもらえるね。おめでとう。今日はちゃんと喜ぼう。','room','掲載のお祝い');
   MX.say(s,'prof','博論はあと'+plan.need+'週、締切までに使えるのは'+plan.left+'週。'+
    (plan.recover?'今のままやと間に合わない。「発表・ゼミ」で予定を見直せるか、一緒に確かめよう。':
     (plan.need-plan.left)+'週足りない。'+later),'room','掲載から博論提出まで');
   return;
 }
 if(current&&plan.start!=null&&current.online>plan.start&&t.lateAcceptance!==current.online){
   t.lateAcceptance=current.online;
   const timely=current.online<=deadlines(s).due;
   const note=c.main.length?'博論は掲載を待たずに書けるよ。':'この論文は公表論文に選べるよ。博論を書くには、博士で得た成果の投稿も必要だよ。';
   MX.say(s,'prof','採択、おめでとう！　'+current.journal+'に載るのは'+MX.date(current.online)+'やね。'+note,'room','採択と掲載');
   const timing=c.main.length?'残り'+plan.need+'章は'+shortDate(plan.start)+'までに書き始めよう。':postingSchedule(s,plan);
   MX.say(s,'prof',timing+(timely?'提出の1月第1週までに、掲載された論文を1本は選んでおこう。':
      'この論文の掲載は締切の後だ。提出までに掲載される別の筆頭論文も必要だね。'),'room','博論に使える日');
 }else if(!current&&m.w===MX.at(m.y,9,1)&&!t.progress){
   const first=c.selectable.map(i=>m.papers[i]);
   if(!first.length||!plan.start)return;
   MX.say(s,'prof',(first.length===1?'今のところ、博論に使えそうなのは'+first[0].journal+'の一本やね。':'筆頭論文を何本か出してるね。')+
     (c.main.length?'査読中でも、'+shortDate(plan.start)+'までには書き始めよう。':postingSchedule(s,plan))+'選んだ論文のうち、1本は1月第1週までに載っている必要があるよ。','room','掲載から逆算しよう');
 }
}
// Booked events cannot move. Preparation may be done earlier than the
// last slot reserved in filingPlan, but still needs a week of its own.
function issueSchedule(s,plan=filingPlan(s),draft){
 const issue=MPaper.issuePlan(s,draft),limit=deadlines(s).due-issue.weeks;
 const remaining=issue.draftWeeks||0;
 if(!plan)return {...issue,limit,post:limit,finish:remaining?limit-1:undefined,start:limit-remaining};
 // Work backwards: the revision must be back at the journal at least
 // six weeks before filing. A talk can displace either of the two actions.
 const due=deadlines(s).due;
 const last=plan.open.findLast(w=>w<=limit&&MPaper.issueTiming(s,issue.weeks,w,plan).online<=due);
 const open=plan.open.filter(w=>w<=last),free=plan.free.filter(w=>w<=last);
 const start=free.at(-1-remaining);
 const post=start!=null?last:undefined;
 const finish=remaining&&post!=null?open.at(-2):undefined;
 return {...issue,limit,start,post,finish};
}
// After a revision request, the initial four weeks of refereeing no
// longer enter the calculation. Work from announced statuses alone.
function revisionSchedule(s,plan=filingPlan(s),c=candidates(s)){
 if(!plan||c.pub.length||!c.selectable.length)return;
 const m=s.m,due=deadlines(s).due;
 const articles=[...new Set([...c.publications,...c.selectable])].map(i=>m.papers[i]);
 if(articles.some(p=>p.status==='accepted'&&p.online<=due))return;
 // The November presentation leaves the action free, but preparing
 // it takes a separate week. Use the earliest open slot for this
 // feasibility check so later revision deadlines stay attainable.
 const reportWeek=needsReport(s)&&!state(s).reportReady?plan.open.find(w=>w<deadlines(s).meeting):undefined;
 const slots=plan.open.filter(w=>w<=due-6&&w!==reportWeek);
 const waiting=reviewWait(s,c);
 const eligible=[];
 let best;
 for(const p of articles){
   const action=MPaper.revisionAction(s,p);
   if(!action)continue;
   const {cmd}=action,split=cmd==='answer';
   const resubmit=slots.at(-1),reply=split?slots.at(-2):undefined;
   const start=split?reply:resubmit;
   // An action ID identifies a project, not which of its papers is open.
   if(start!=null&&!action.switchReview)eligible.push(action.id);
   const name=split?'査読への返答':cmd==='resubmit'?'修正版の再投稿':'返答と再投稿';
   const when=start==null?(waiting?'この論文は再投稿から掲載まで最短でも6週かかり、今の予定では提出期限を過ぎる。':
     '再投稿から掲載までは最短でも6週。今の予定では今年度の提出に間に合わない。'):
     (split?shortDate(reply)+'までに返答を書き、':cmd==='quick'?'実例集で返答し、':cmd==='direct'?'根拠を添えて返答し、':'')+
     shortDate(resubmit)+'までに再投稿しよう。再査読に最短4週、採択から掲載まで2週かかる。';
   const reportClash=start==null&&reportWeek!=null&&slots.length===(split?1:0);
   const note=waiting+p.journal+'「'+p.title+'」。'+
     (action.switchReview&&start!=null?'「査読対応を切り替える」でこの原稿を開こう。':'')+(reportClash?'D3発表会の資料作りと'+name+'には別々の週が必要だ。':'')+when;
   if(!best||start!=null&&(best.start==null||start>best.start)||
      start==null&&best.start==null&&best.cmd==='answer'&&!split)
     best={...action,name,start,reply,resubmit:start==null?undefined:resubmit,note,eligible,reportClash};
 }
 // Review an existing invitation only after a revision is requested.
 // A cancellation is free, but the player may prefer the lecture.
 if(best&&best.start==null&&m.w<due-6){
   const talk=m.meetings.list.find(e=>e.invited&&e.status==='present'&&e.day>m.w&&
     e.day<=due-6&&slots.length+1>=(best.cmd==='answer'?2:1));
   if(talk){
     const days=[...slots,talk.day].sort((a,b)=>a-b);
     const split=best.cmd==='answer',begin=days.at(split?-2:-1);
     const when=w=>w===m.w?'今週':w===m.w+1?'来週':shortDate(w)+'に';
     const action=split?when(begin)+'返答を書き、':best.cmd==='quick'?'実例集を使い、':best.cmd==='direct'?'根拠を添えて返答し、':'';
     best.reconsider={day:talk.day,start:begin};
     best.note+='「発表・ゼミ」で'+shortDate(talk.day)+'の招待講演を辞退すれば、'+action+when(days.at(-1))+'再投稿できる。掲載は最短で'+shortDate(days.at(-1)+6)+'だ。';
   }
 }
 return best;
}
// Refer to the quickest available journal for this draft, or to the
// theoretical best case when no current manuscript meets the conditions.
function firstIssueWindow(s,c,draft){
 const m=s.m;
 if(c.selectable.length||m.y<5)return '';
 const due=deadlines(s).due;
 if(m.w>due)return '';
 const plan=filingPlan(s);
 const {weeks,journal,blocked,post:last,finish,draftWeeks}=issueSchedule(s,plan,draft);
 if(blocked&&draft)return 'この原稿はまだ投稿条件を満たしていない。';
 const next=plan?plan.free[draftWeeks||0]:m.w;
 const estimate=next!=null&&MPaper.issueTiming(s,weeks,next,plan);
 const elapsed=estimate?estimate.online-next:weeks;
 const route=weeks===6?'初回査読で受理されれば':weeks===10?'軽微な修正に実例集を使って同じ週に再投稿すれば':'軽微な修正に返答し、修正版を再投稿すれば';
 const timing=(draftWeeks?'今の図で初稿を仕上げるのにあと1週。':blocked?'今の原稿はまだ投稿条件を満たしていない。':'')+
   (journal?journal+'に投稿し、'+route:'初回受理が可能な原稿でも')+'、掲載は投稿から最短'+elapsed+'週後だ。';
 if(last==null||m.w>last){
   const earliest=next==null?'今の予定では投稿する時間が取れない。':
     (next===m.w?'仮に今週':shortDate(next)+'に')+'投稿しても最短で'+(MX.cal[estimate.online]?shortDate(estimate.online):'来年度')+'。';
   return timing+earliest+'今年度の提出には間に合わない。'+
     (m.y<7?'来年度に備えて投稿を進めよう。':'春からの進路を先生に相談しよう。');
 }
 if(!journal)return timing+(m.w===last?'今週が初回受理を前提にした最後の週。':'初回受理でも'+shortDate(last)+'までの投稿が必要だ。');
 const finishBy=finish==null?'':(m.w===finish?'今週中に':shortDate(finish)+'までに')+'初稿を仕上げて、';
 return timing+(m.w===last?'今週が最短日程で投稿できる最後の週。':finishBy+shortDate(last)+'までに筆頭で投稿しよう。')+'査読が長引くとさらに時間がかかる。';
}
function deadlineAdvice(s,c,plan){
 if(!c.selectable.length)return firstIssueWindow(s,c);
 if(!c.main.length)return postingSchedule(s,plan);
 return writingNeed(s,c);
}
const shortDate=w=>MX.cal[w].month+'月第'+MX.cal[w].week+'週';
// The final chapter can be written on the due date. Booked travel takes
// the whole week. The November report needs a week of preparation,
// but the presentation itself leaves the week's action free.
// A completed manuscript goes in automatically, with no weekly action.
function writingPlan(s,offer,progress=state(s)?.progress){
 if(progress<4)return filingPlan(s,offer,progress);
}
// A rejection can invalidate the doctoral submission even after chapter IV.
// Count the shortest eligible path. Half-written drafts still store their
// panels in the live selection until the final writing action.
function filingPlan(s,offer,progress=state(s)?.progress){
 const m=s.m,t=state(s),due=deadlines(s).due;
 if(!t||m.y<5||t.passed||t.failed||t.submitted||m.w>due)return;
 const work=4-progress,need=work,busy=new Map(),events=[];
 for(const e of m.meetings.list){
   if(e.day<m.w||e.day>due||!(e.status==='present'||e.status==='listen'&&!e.international))continue;
   events.push(e);
 }
 if(offer)events.push(offer);
 for(const e of events)busy.set(e.day,e.invited?'招待講演':e.name);
 if(m.force&&!busy.has(m.w))busy.set(m.w,m.force.label);
 if(m.doc.career?.pending!=null)busy.set(m.w,'インターン');
 if(m.meetings.facility>=m.w&&!MEvents.thesisSeason(MX.cal[m.meetings.facility]))busy.set(m.meetings.facility,'施設実験');
 const free=[];
 for(let w=m.w;w<=due;w++)if(!busy.has(w))free.push(w);
 const open=free.slice();
 if(needsReport(s)&&!t.reportReady){
   const index=free.findLastIndex(w=>w<deadlines(s).meeting);
   if(index>=0)busy.set(free.splice(index,1)[0],'D3発表会の準備');
 }
 // Allow one slide-making action before each talk with no usable deck.
 // Reserve the latest possible slot so the displayed start is feasible.
 const preparing=new Map();
 for(const e of events.sort((a,b)=>a.day-b.day)){
   if(!e.invited||e.day<=m.w||preparing.has(e.project)||(e===offer?!e.prep:MEvents.ready(m,e)))continue;
   const index=free.findLastIndex(w=>w<e.day);
   if(index<0)continue;
   const [week]=free.splice(index,1);
   busy.set(week,'講演の資料作り');
   preparing.set(e.project,week);
 }
 // A report or a talk may be prepared in the summer. Chapters cannot.
 const from=opening(),writingWeeks=free.filter(w=>w>=from);
 const start=writingWeeks[writingWeeks.length-need],left=writingWeeks.length;
 const canCancel=events.filter(e=>e.day>m.w&&e.day>=from);
 const recover=canCancel.length>0&&left+canCancel.length+[...preparing.values()].filter(w=>w>=from).length>=need;
 const cancel=canCancel.length===1&&canCancel[0].invited?'招待講演を辞退すれば間に合う。':'参加予定を見直そう。';
 const schedule=[...busy].filter(([w])=>w<=due).sort(([a],[b])=>a-b)
   .map(([w,name])=>shortDate(w)+'は'+name+'。').join('');
 // Submission consumes one open week before the first remaining chapter.
 const post=need&&start==null?undefined:free[free.length-need-1];
 let draft,draftWeeks=0;
 if(post!=null)for(const p of m.papers){
   if(!p.first||!m.projects[p.project]||!['draft','rejected'].includes(p.status))continue;
   const weeks=p.progress===4?0:p.progress?1:2;
   if(draft&&weeks>=draftWeeks)continue;
   const article=weeks?{...p,figures:MPaper.previewFigures(s,p.project)}:p;
   if(!MPaper.doctoralEvidence(m,article))continue;
   draft=p;draftWeeks=weeks;
   if(!weeks)break;
 }
 const finish=draftWeeks?free[free.length-need-1-draftWeeks]:undefined;
 return {start,post,finish,draftWeeks,project:draft?.project,left,work,need,recover,cancel,schedule,open,free,prepNow:[...preparing.values()].includes(m.w)};
}
function startNote(s,plan){
 const {start,left,work,need}=plan;
 if(left<need)return '執筆にあと'+work+'週必要だけど、空きは'+left+'週しかない。';
 const when=start===s.m.w?'今週':'遅くとも'+shortDate(start);
 if(work===1)return when+'中に最後の章を書き上げよう。';
 return '執筆にあと'+work+'週。'+when+'から'+(s.m.doc.degree.progress?'続きを書こう。':'書き始めよう。');
}
function hearingConflict(s,offer){
 const t=state(s),m=s.m,{due,defense}=deadlines(s);
 if(!t||m.y<5||t.failed||t.passed||t.retry||m.w>due||passes(s,2))return '';
 const talk=offer||m.meetings.list.find(e=>e.invited&&e.status==='present'&&e.day===defense-1);
 if(!talk)return '';
 // A January talk consumes the only free week after submission. Reserve
 // preparation time too, unless this particular talk already has a deck.
 const prep=offer?offer.prep:!MEvents.ready(m,talk);
 const plan=filingPlan(s,{...talk,prep});
 const start='公聴会の直前、1月第2週は招待講演。';
 if(plan&&plan.left<=plan.need){
   const slots=(prep?'講演の資料作りに1週使うと、':'')+'提出までの空きは'+plan.left+'週。';
   const risk=plan.left<plan.need?'博論の執筆だけでもあと'+plan.need+'週必要だ。':
     '公聴会の資料を'+(t.slides?'磨く':'作る')+'週が残らない。';
   const cancel=filingPlan(s).left>=plan.need?
     (offer?'講演を辞退すれば、':'「発表・ゼミ」で招待講演を辞退すれば、')+
     (m.w===due?'来週':'1月第2週')+'に公聴会の資料を'+(t.slides?'磨ける。':'作れる。'):'';
   return start+slots+risk+cancel;
 }
 return start+'公聴会の資料はその前に仕上げよう。';
}
function invitationNote(s,day,prep=false,project){
 const m=s.m,{due,defense}=deadlines(s);
 if(day===defense-1)return hearingConflict(s,{day,invited:true,prep,project});
 if(day>due)return '';
 const plan=filingPlan(s,{day,invited:true,prep,project});
 if(!plan)return '';
 const c=candidates(s);
 const issue=!c.selectable.length?issueSchedule(s,plan):null;
 let advance='';
 if(issue?.journal&&day>=issue.limit&&m.w<=issue.limit){
   const current=issueSchedule(s);
   if(current.post!=null&&current.start!==issue.start)
     advance=issue.post==null?'引き受けると、公表論文の掲載が博論の提出に間に合わない。':
       '掲載まで最短でも'+issue.weeks+'週。'+(issue.finish!=null?shortDate(issue.finish)+'までに初稿を仕上げ、':'')+
       shortDate(issue.post)+'までに筆頭で投稿しよう。';
 }
 if(!advance&&c.selectable.length&&!c.pub.length){
   const current=revisionSchedule(s);
   const revised=revisionSchedule(s,plan,c);
   if(current?.start!=null&&current.start!==revised?.start)
     advance=revised?.start==null?'引き受けると、修正版の掲載が博論の提出に間に合わない。':revised.note;
   // The journal's actual response date and verdict are still private.
   if(!current&&day<=due-6&&MX.publicationRisk(s,day)?.id==='pendingReply')
     advance='査読への返答や再投稿と講演が重なるかもしれない。';
 }
 if(!advance&&(due-m.w>9||!plan.need))return '';
 const advice=advance||(!c.selectable.length||!c.main.length?'提出までの空きは'+plan.left+'週。':startNote(s,plan));
 return '博論は1月第1週が締切。'+(prep?'講演の準備にも1週使う。':'')+advice;
}
function hint(s){
 const t=state(s),m=s.m;
 if(!t)return '';
 if(t.passed)return '博士論文の審査に合格した。';
 if(t.failed===missedReport)return 'D3発表会で発表できず、今年度は公聴会に進めない。'+(m.y<7?'来年度の11月第3週にもう一度、発表の機会がある。':'今年度が最後の機会だった。');
 if(t.failed&&!m.done&&globalThis.DCareer?.aprilPlan?.(s)?.path==='company')
   return t.failed+'。'+DCareer.aprilHint(s);
 if(t.failed)return t.failed+'。'+(m.y>=7?'今年度が最後の審査だった。':t.progress||t.slides?'来年もここまでの原稿と資料を使えるよ。':'来年度に向けて、研究の進め方を先生に相談しよう。');
 const {meeting,due,defense,retry}=deadlines(s);
 if(needsReport(s)&&m.w<meeting&&!t.reportReady&&(t.submitted||m.w>=MX.at(m.y,10,1))){
   if(m.w===meeting-1&&MX.committedWork(m))return '今週は'+MX.committedWork(m)+'で、来週のD3発表会の準備ができない。報告できないと、今年度は公聴会にも進めない。'+reportJobRule;
   if(m.w===meeting-1){
     const revision=revisionSchedule(s);
     return '来週はD3発表会だ。今週「博士論文」で発表資料を作らないと、今年度は公聴会に進めない。'+reportJobRule+
       (revision?.reportClash?'　'+revision.note:'');
   }
   if(m.w===meeting-2)return '再来週のD3発表会、まだ準備できてない。来週までに「博士論文」で発表資料を作ろう。'+reportJobRule;
   const issue=firstIssueWindow(s,candidates(s));
   return 'D3発表会は博士号の取得に必須だ。11月第2週までに1週使って、「博士論文」で進捗報告の資料を作ろう。研究計画だけでも発表できる。'+reportJobRule+issue;
 }
 if(t.submitted){
   const when=t.retry?'2月第2週に再審査':'1月第3週に公聴会';
   const left=(t.retry?retry:defense)-m.w;
   return when+'。'+(left<=0?'今日は研究の一番大事なところを、自分の言葉で伝えよう。':hearingConflict(s)||advice(s));
 }
 const c=candidates(s);
 if(m.w<opening())return opensInSeptember+preparation(m,c);
 const need=writingNeed(s,c);
 if(t.progress>=4&&m.w<=due){
   const issue=filingNeed(s,c);
   if(issue)return '原稿は完成。提出は1月第1週だ。'+(firstIssueWindow(s,c)||issue)+
     (need?revisionSchedule(s,filingPlan(s),c)?.note||'':'');
   return '原稿は完成。1月第1週に先生に手渡す。'+(hearingConflict(s)||advice(s));
 }
 const plan=writingPlan(s);
 if(!plan)return '今年度の提出期限を過ぎた。';
 const urgent=due-m.w<=9,notice=(m.w===due?'博士論文は今日が締切。':'博士論文の提出は1月第1週。')+(urgent?plan.schedule:'');
 if(plan.left<plan.need){
   const next=plan.recover?'「発表・ゼミ」で'+(need?'参加予定を見直そう。':plan.cancel):m.y<7?'来年に向けて、先生に相談しよう。':'三月の進路について先生に相談しよう。';
   return notice+startNote(s,plan)+next+(plan.recover?need:!c.pub.length&&m.y<7?'来年度は、筆頭論文の掲載時期も見込んでおこう。':'');
 }
 const filing=c.main.length&&!c.publishedPicks.length&&(!c.pub.length||c.publications.length)?publicationNeed(s,c):'';
 if(need&&urgent)return notice+deadlineAdvice(s,c,plan)+(c.publication==null&&c.selectable.length&&c.main.length?startNote(s,plan):'')+filing;
 if(need)return need+filing+firstIssueWindow(s,c);
 if(urgent)return notice+startNote(s,plan)+filing+hearingConflict(s);
 return notice+'執筆にあと'+plan.work+'週。'+(filing||(t.slides?'':'公聴会の資料も用意しよう。'));
}
function reminder(s,reply=false){
 const m=s.m;
 if(!reply&&needsReport(s)&&!state(s).reportReady&&!state(s).failed&&
    (m.w===MX.at(m.y,10,1)||m.month===11&&m.week<=2)){
   MX.say(s,'me',hint(s),'room','D3発表会の準備');
   return;
 }
 const plan=filingPlan(s);
 if(!plan)return;
 const due=deadlines(s).due;
 if(!reply&&m.queue.some(q=>q.choices?.some(c=>c.id==='event:invite:skip')))return;
 const issue=m.w<=due-6&&!candidates(s).selectable.length&&issueSchedule(s,plan);
 const issueNow=issue&&(m.w===issue.start||reply&&issue.journal&&m.w<=issue.limit&&
   (issue.post!==issue.limit||m.meetings.list.some(e=>e.invited&&e.day===issue.limit)));
 const revision=revisionSchedule(s,plan);
 const revisionNow=revision&&(revision.start===m.w||revision.reconsider?.start===m.w||reply&&due-m.w<=11);
 if(!plan.need&&!issueNow&&!revisionNow)return;
 const startNow=plan.start===m.w&&m.timeline.at(-1)?.id!=='degree:write';
 const postNow=plan.post===m.w&&!candidates(s).main.length;
 const conflict=plan.left<plan.need&&plan.recover;
 if(m.w===MX.at(m.y,10,1)||m.w===MX.at(m.y,12,1)||m.w===due||
    issueNow||revisionNow||
    postNow||startNow||conflict||(reply||plan.prepNow)&&due-m.w<=9)
   MX.say(s,'me',hint(s),'room','博士論文の進捗');
}
function publicationStatus(p){
 if(p.status==='published')return MX.date(p.published??p.online)+' 掲載';
 if(p.status==='accepted')return '採択・掲載待ち'+(Number.isInteger(p.online)?'（'+MX.date(p.online)+' 掲載予定）':'');
 if(p.status==='review'&&p.round)return '再投稿・査読中';
 return stages[p.status]||MPaper.stageLabel(p);
}
function summary(s){
 const t=state(s);
 if(!t)return '';
 const ended=MX.finished(s);
 const c=t.submitted||ended?t:candidates(s),papers=s.m.papers,ids=publications(c).filter(i=>papers[i]),r=papers[c.result];
 const result=t.submitted?t.journal+'「'+(t.resultTitle||t.title)+'」':r?r.journal+'「'+r.title+'」':'';
 const lines=[(t.submitted?'提出済み':ended?'未提出・執筆 '+t.progress+'/4章':t.progress===4&&!t.failed?completionStatus(s,c):'執筆 '+t.progress+'/4章')+'　'+(t.slides?'公聴会資料 Lv.'+t.slides:'公聴会資料なし')];
 if(t.presented)lines.push('D3発表会　'+MX.date(t.reportWeek??MX.at(5,11,3))+'に発表済み');
 else if(ended)lines.push('D3発表会　未発表');
 else if(!t.failed&&!t.passed)lines.push('D3発表会　'+(s.m.y<5?'D3の11月第3週。':t.reportReady?'準備完了。11月第3週に発表する。':'11月第2週までに進捗報告の資料を作ろう。')+'博士号の取得にも、単位取得退学での就職にも必要。');
 if(!ids.length&&!ended){
   const n=c.selectable?.length??0;
   const count=n?'候補 '+n+'本（うち掲載済み '+c.pub.length+'本）':'筆頭論文を投稿すると選べる';
   lines.push('公表論文　'+(n&&s.m.w>=opening()?'未選択　':'')+count);
 }
 ids.forEach((i,j)=>{
   const filed=t.submitted&&t.filedPapers?.[i],p=filed||papers[i];
   lines.push('公表論文'+(ids.length>1?' '+(j+1)+'/'+ids.length:'')+'　'+p.journal+'「'+p.title+'」　'+
     (filed&&filed.status!=='published'?'提出時は':'')+publicationStatus(p));
 });
 if(!ended&&!t.submitted&&ids.length&&!c.publishedPicks.length)
   lines.push(c.pub.length?'掲載条件　未達成。掲載済みの筆頭論文も1本選ぼう。':'掲載条件　選んだ筆頭論文のうち1本以上が提出までに掲載される必要がある。');
 if(ended&&!t.submitted){if(r)lines.push('執筆時の博士課程の成果　'+result);}
 else if(r&&ids.length>1&&ids.includes(c.result))lines.push('第3章・公聴会で扱う博士課程の成果　'+result);
 else if(r&&!ids.includes(c.result))lines.push('博士課程の成果　'+result+(t.submitted?'（提出時は'+t.status+'）':'（'+stages[r.status]+'）'));
 else if(r)lines.push('博士課程の成果　'+(ids.length===1&&(t.submitted||c.publishedPicks.length)?'公表論文と同じ1本で両方を満たす':s.m.lab==='theory'?'選んだ公表論文に博士の新しい研究成果を含む':'選んだ公表論文に博士課程の新しい測定を含む'));
 else if(!t.submitted){
   const count=c.main.length;
   lines.push('博士課程の成果　'+(s.m.lab==='theory'?(count?'新しい研究成果を含む筆頭論文を'+count+'本投稿済み':contribution(s.m)+'を含む筆頭論文の投稿が必要'):count?'新たな測定を含む筆頭論文を'+count+'本投稿済み':'新たに測定・解析した図を含む筆頭論文の投稿が必要'));
 }
 if(!ended&&!t.submitted&&publications(t).some(i=>papers[i]?.status==='rejected'))lines.push('掲載を見送られた論文は選択から外れています。別誌に投稿すると、また使えます。');
 if(t.submitted&&[...ids,c.result].some(i=>papers[i]?.status==='rejected'))lines.push('提出後に掲載見送り。提出済みの博論に影響はない。'+(ended?'':'別誌への投稿を検討しよう。'));
 if(t.rehearsed)lines.push('公聴会　通し練習済み');
 if(approaches[t.approach])lines.push('第3章　'+approaches[t.approach]);
 const backup=MEvents.backup.label(s.m,t.qaSlide);
 if(backup)lines.push('予備スライド　'+backup);
 if(t.history.length)lines.push(...t.history.map(h=>MX.date(h.w)+'　'+h.label));
 const text=lines.join('\n');
 return s.m.lab==='theory'?MTheory.wording(text):text;
}
function completionStatus(s,c=candidates(s)){
 return filingNeed(s,c)?'原稿完成・提出条件を確認':'原稿完成・提出待ち';
}
function menuStatus(s){
 const t=state(s),m=s.m;
 if(t.passed)return '審査 合格';
 if(t.failed)return '審査の記録';
 if(t.retry)return '再審査';
 if(needsReport(s)&&!t.reportReady&&m.w>=MX.at(m.y,10,1))return 'D3発表に備える';
 if(t.submitted)return '提出済み';
 if(m.w<opening())return 'D3の9月から執筆';
 const c=candidates(s);
 if(!c.main.length)return '博士の成果を投稿';
 if(c.publication==null)return '公表論文を確認';
 return t.progress>=4?completionStatus(s,c):'執筆 '+t.progress+' / 4';
}
function actions(s){
 const t=state(s),m=s.m,a=[];
 if(!t||t.passed||t.failed)return a;
 const {meeting,defense,retry}=deadlines(s);
 const add=(id,label,desc,disabled='',free=false)=>a.push({...C(id,label,desc),group:'thesis',disabled,free});
 if(needsReport(s)&&m.w<meeting&&!t.reportReady)
   add('report','D3発表会の資料を作る','準備に1週。11月第3週に進捗を発表する。結果が出ていなくても、研究計画を報告できる。'+reportJobRule);
 let selectedPaper=t.submitted;
 const selection=publicationWindow(s);
 if(selection==='early'||selection==='open'){
   const c=candidates(s);
   selectedPaper=c.publication!=null;
   const early=selection==='early';
   const selected=c.publications.length?'選択中　'+c.publications.length+'本':'';
   const availability=early?publicationStart:c.selectable.length?'':publicationAdvice(m);
   const desc=selected||(early||!c.selectable.length?'':!c.main.length?'先に公表論文を選んでおける。':'選択しても週は進まない。');
   add('pick:publication','公表論文を選ぶ（複数可）',desc,availability,true);
   const n=t.progress;
   const reason=early?'D3の9月第1週から執筆できる。':writingNeed(s,c);
   if(n<4)add('write','博士論文を書く　'+n+'/4章','次は第'+(n+1)+'章「'+chapters[n]+'」。'+
     (n===2?'どの点を掘り下げるか選ぶ。公聴会ではそこを聞かれる。':n===3?'書き上げたら1月第1週に先生に手渡す。':''),reason);
 }
 if(m.y>=5&&m.w<(t.retry?retry:defense)){
   // Filed work retains its own sources even if a referee decision arrives later.
   const blocked=selectedPaper?'':(m.w<opening()?'D3の9月第1週から、':'')+'「公表論文を選ぶ」で1本以上確定してから作成できる。';
   const priority=t.slides&&selectedPaper&&needsSlides(s);
   const slideAction=()=>add('slides',t.slides?'公聴会のスライドを磨く　Lv.'+t.slides+' / '+slideLimit:'公聴会のスライドを作る',
     blocked?'':t.slides?advice(s):'伝えたい結果とその根拠を図で示そう。',blocked||(t.slides>=slideLimit?'発表資料は完成した。':''));
   if(priority)slideAction();
   if(t.slides&&selectedPaper){
     const talk=t.retry?'再審査':'公聴会';
     add('rehearse',talk+(t.rehearsed?'の発表をもう一度練習':'の通し練習'),
       '研究室で発表を聞いてもらう。'+MLife.recorderNote(s,true));
     add('backup',...MEvents.backup.action(m,t));
   }
   if(!priority)slideAction();
 }
 return a;
}
function picker(s,picked,writeAfter){
 const c=candidates(s,picked),ids=c.publications;
 const confirm=C('confirm:publication','公表論文を決定する','選択中　'+ids.length+'本　うち掲載済み '+c.publishedPicks.length+'本');
 if(!ids.length)confirm.disabled='公表論文を1本以上選ぼう。';
 if(Number.isInteger(writeAfter)){
   confirm.label='決定して第'+(writeAfter+1)+'章を書く（1週）';
   if(writeAfter===3&&c.pub.length&&!c.publishedPicks.length&&!ids.some(i=>s.m.papers[i].status==='accepted'&&s.m.papers[i].online<=deadlines(s).due))
     confirm.disabled='提出に使える掲載済みの筆頭論文も選ぼう。';
 }
 const choices=[confirm];
 for(const i of c.selectable){
   const p=s.m.papers[i],checked=ids.includes(i);
   const detail=publicationStatus(p)+(c.main.includes(i)?'　博士の成果も兼ねる':'　公表論文のみ');
   choices.push({...C('set:publication:'+i,(checked?'✓　':'＋　')+p.title,p.journal+'　'+detail),checked});
 }
 // Keep tentative checks inside the dialogue until the player confirms.
 for(const row of choices)row.config={picked:ids,writeAfter};
 choices.push(C('back','変更せずに戻る'));
 const note=ids.length&&!c.publishedPicks.length&&c.pub.length?'提出するには、掲載済みの論文も1本選ぼう。':publicationRule;
 const eligibility=c.main.length?'査読中の論文も選んで、博論を書き始められる。':'査読中でも選べる。博論を書くには、'+contribution(s.m)+'を筆頭で投稿する必要がある。';
 const paper=s.m.papers[c.result];
 const focus=paper&&(ids.length>1||!ids.includes(c.result))?'\n第3章・公聴会で扱う成果　'+paper.journal+'「'+paper.title+'」':'';
 return {text:eligibility+note+focus,choices,title:'公表論文の選択（複数可）',thesisPick:true};
}
function pick(s,picked,writeAfter){
 const q=picker(s,picked,writeAfter);
 MX.ask(s,'me',q.text,q.choices,'room',q.title).thesisPick=true;
}
// Anchor changes to the work used for chapter III (or an existing deck).
// Adding papers does not turn them into sources of already written chapters.
const subjectFields=['approach','chapterChoice','qaSlide','completedWeek','writtenPapers','filingNotice','figure','qaOther','resultTitle','journal','status'];
function subjectUndo(s){
 const undo=state(s)?.subjectUndo;
 return undo?.week===s.m.w?undo:null;
}
function sharesSubject(m,a,b){
 // A notebook switch within a study preserves the chapter, deck and
 // rehearsal. Paper and figure indices still resolve in their own notebook.
 return a.some(i=>b.some(j=>{
   const x=m.papers[i]?.project,y=m.papers[j]?.project;
   return i===j||x>=0&&y>=0&&MScience.sameTopic(m,x,y);
 }));
}
// A rejected article is no longer selectable, but older decks can still
// point to it. Ignore obsolete links to papers published before D1.
function originalPapers(s){
 const t=state(s);
 if(t.writtenPapers)return t.writtenPapers;
 const {selectable}=candidates(s);
 return publications(t).filter(i=>selectable.includes(i)||s.m.papers[i]?.status==='rejected');
}
function subjectChange(s,c){
 const t=state(s);
 if(subjectUndo(s)||t.progress<3&&!t.slides&&!t.rehearsed)return;
 const original=originalPapers(s);
 if(!original.length||sharesSubject(s.m,c.publications,original))return;
 return {progress:Math.min(t.progress,2),slides:Math.floor(t.slides/2)};
}
function changeSubject(s,c,change){
 const m=s.m,t=state(s),undo=subjectUndo(s);
 if(undo){
   // No week has elapsed since confirmation. Never halve the deck twice.
   if(sharesSubject(m,c.publications,undo.work.writtenPapers)){
     for(const field of subjectFields)delete t[field];
     Object.assign(t,undo.work);
     delete t.subjectUndo;
     // A publication using M2 data may have a separate doctoral submission.
     // Keep that reference if the same submission is still eligible.
     c=candidates(s,c.publications);
   }else if(!sharesSubject(m,c.publications,publications(t)))delete t.qaSlide;
 }else if(t.progress>=3||t.slides||t.rehearsed){
   const old=originalPapers(s);
   t.writtenPapers??=(old.length?old:c.publications).slice();
   if(change){
     const work={progress:t.progress,slides:t.slides,rehearsed:t.rehearsed,result:t.result};
     for(const field of subjectFields){
       if(t[field]!==undefined)work[field]=t[field];
       delete t[field];
     }
     t.subjectUndo={week:m.w,work};
     Object.assign(t,change,{rehearsed:false});
   }
 }
 bindPapers(m,t,c);
}
function confirmSubject(s,c,change){
 const t=state(s),plan=writingPlan(s,null,change.progress);
 const changes=[];
 if(t.progress>change.progress)changes.push('第3章の考察から書き直す。総括まであと2週。');
 if(t.slides)changes.push('公聴会資料はLv.'+t.slides+'からLv.'+change.slides+'になる。');
 if(t.qaSlide&&t.qaSlide!=='skip')changes.push('予備スライドを選び直す。');
 if(t.rehearsed)changes.push('通し練習もやり直す。');
 if(plan&&plan.left<plan.need)changes.push('今の予定では1月第1週の提出に間に合わない。');
 MX.ask(s,'me','博論の主題を「'+thesisTitle(s.m,c.publications)+'」に変えていいかな？　今週の行動前なら元に戻せる。',[
   C('back','今の主題を残す','公表論文の変更を取り消す。'),
   {...C('replace:publication','主題を変更する',changes.join('')),config:{picked:c.publications}}
 ],'room','博士論文の主題を変更');
}
// Old saves may still be displaying a pre-September selector or offering
// papers published in M2. Preserve filed work and any chapters in progress.
function restore(s){
 const t=state(s),m=s.m;
 // A save paused during the talk already includes the presentation reward.
 if(t?.presented&&t.reportWeek===m.w){
   const i=m.queue.findIndex(q=>q.title==='研究の進捗報告');
   if(i>=0&&m.queue[i+1]?.title!==reportClosing.title)
     m.queue.splice(i+1,0,{...reportClosing,actor:'me',place:'classroom'});
 }
 if(t?.subjectUndo&&!subjectUndo(s))delete t.subjectUndo;
 // Convert both the active and parked drafts once. Existing verdicts stay frozen.
 if(t&&t.slideScale==null){
   for(const row of [t,...Object.values(t.drafts||{})]){
     if(row?.slides>0&&row.slides<=5)row.slides*=2;
   }
   t.slideScale=slideLimit;
 }
 // Old versions parked the current slides when the research topic changed.
 // Recover the best existing deck once. Never add levels or alter filed work.
 if(t?.drafts&&!t.submitted&&!t.passed&&!m.done){
   for(const draft of Object.values(t.drafts)){
     if(draft?.slides>t.slides){
       t.slides=draft.slides;
       if(draft.qaSlide)t.qaSlide=draft.qaSlide;
     }
     if(draft?.progress>t.progress){
       t.progress=draft.progress;
       if(draft.approach)t.approach=draft.approach;
     }
   }
   delete t.drafts;
 }
 // Older submissions could lose the reference when every panel was
 // a comparison. Rebuild only that missing link, leaving the verdict and
 // the order of any pending answers intact.
 if(t?.submitted&&!t.passed&&!m.done){
   if(t.retry&&t.hearingMark)t.hearingMark.qaSlide??=t.qaSlide||'skip';
   if(t.retry&&!t.hadQuestion&&m.lab==='theory'&&t.feedback?.question)t.feedback=retryReview(s);
   freezePanels(s,t,true);
   // Keep the same choices on a pre-151 save, but drop a stale warning.
   for(const q of m.queue||[])if(q.scheduleCheck?.prepare==='degree:slides'&&
      q.text?.includes('質疑で十分に答えても合格に届かない')&&practiceCanHelp(s))q.text=advice(s);
   const ref=!t.figure&&figure(m,m.papers[t.result]);
   if(ref?.sourceIndices){
     t.figure=ref;
     if(t.approach==='check')verify(discussion(m,t));
   }
   // A question already on screen in an old save receives the new wording,
   // keeping the same option IDs, position, and scheduled week.
   if(t.hearingQueue&&t.asked===m.w){
     const menu=m.queue.find(q=>q.choices?.some(c=>c.id==='degree:edition:keep'));
     if(menu)Object.assign(menu,editionMenu(s,t,t.hearingQueue));
   }
   if(ref?.sourceIndices||(!t.questionDraw||m.lab==='theory'&&t.figure)&&t.asked===m.w){
     for(const q of m.queue||[]){
       if(ref?.sourceIndices&&(q.title==='博士論文公聴会'||q.title==='博士論文再審査')&&!q.choices)q.figure=ref;
       if(q.title==='質疑の前に')q.text=rehearsal(m,t);
       if(q.choices?.some(c=>c.id?.startsWith('degree:answer:'))){
         const [prompt,...answers]=question(m,t);
         q.text=prompt;
         if(m.lab==='theory'&&t.figure)q.figure=t.figure;
         for(const c of q.choices)if(c.id?.startsWith('degree:answer:'))c.label=answers[Number(c.id.split(':')[2])];
       }
     }
   }
 }
 if(!t||t.submitted||t.passed||m.done)return;
 for(const q of m.queue||[]){
   if(t.chapterChoice===m.w&&t.progress===3){
     const facts=q.choices?.find(c=>c.id==='degree:chapter:facts');
     if(facts)facts.desc=discussion(m,t).facts;
   }
   if(q.title==='博士論文に使う論文')q.text=labText(m,introduction)+(m.queue.some(r=>r.title==='博士課程での研究成果')?'':'　'+newWork(m));
   if(q.title==='博士論文の予定')q.text=schedule(m);
   if(q.title==='D3発表会の準備'&&needsReport(s)&&!t.reportReady&&!q.text.includes('単位取得退学'))q.text=hint(s);
   if(q.title==='学位に必要な発表'&&!q.text.includes('単位取得退学'))q.text+='単位取得退学で企業に就職するにも必要なんだ。';
   if(['博士論文の進捗','博士論文の提出条件'].includes(q.title)&&
     /掲載されてから|掲載後に公表論文|この論文の掲載を待つと|博士課程で掲載された筆頭論文を1本以上選ぼう|発表資料はその前に仕上げよう/.test(q.text))
     q.text=labText(m,hint(s));
   if(q.title==='採択と掲載'&&q.text?.includes('博論に使えるのは掲載されてから'))q.text=q.text.replace('博論に使えるのは掲載されてからなんだ。','博論は掲載を待たずに書けるよ。');
   if(q.title==='博論に使える日'&&q.text?.includes('掲載を待つと')||q.title==='掲載から逆算しよう'&&q.text?.includes('掲載されていてほしい'))
     q.text='査読中の論文も選んで、掲載を待たずに博論を書けるよ。提出までに、選んだ論文のうち1本は掲載されている必要があるよ。';
   if(q.title==='採択と掲載'&&q.text?.includes('博論は掲載を待たず')&&!candidates(s).main.length)
     q.text=q.text.replace('博論は掲載を待たずに書けるよ。','この論文は公表論文に選べるよ。博論を書くには、博士で得た成果の投稿も必要だよ。');
   if(['博論に使える日','掲載から逆算しよう'].includes(q.title)&&!candidates(s).main.length&&!q.text?.includes('投稿'))
     q.text=postingSchedule(s,writingPlan(s))+(q.text?.includes('締切の後')?'この論文の掲載は締切の後だ。提出までに掲載される別の筆頭論文も必要だね。':'1月第1週の提出までに、選んだ筆頭論文のうち1本は掲載されている必要があるよ。');
   if(q.title==='博士課程での研究成果')q.text=newWork(m);
   if(q.title==='博士論文の執筆開始')q.text=openingLine(s,candidates(s));
   if(q.title==='投稿の時期を考える'&&/査読中でも博論|博士で得た成果も|公表論文にできる筆頭の論文/.test(q.text))
     q.text=labText(m,introduction)+'　'+newWork(m);
 }
 const q=m.queue?.find(q=>q.choices?.some(o=>o.id?.startsWith('degree:set:')));
 if(!q)return;
 const a=actions(s).find(o=>o.id==='degree:pick:publication');
 const {picked,writeAfter}=q.choices.find(o=>o.id==='degree:confirm:publication')?.config||{};
 if(a&&!a.disabled)Object.assign(q,picker(s,picked,writeAfter));
 else Object.assign(q,{title:'博士論文の準備',text:hint(s),choices:[C('back','戻る')]});
}
// Show a figure from the selected article. A newer, unrelated analysis in
// the same notebook is not evidence for this thesis.
const beamMap=f=>f?.beam44&&(f.derived==='fermi'||f.derived==='gap');
const panels=p=>[...(p.figures||[]),...(p.round?p.supplementFigures||[]:[]).filter(f=>f.project===p.project)];
// These panels retain their notebook slot when a better measurement is
// added. Resolve both the graph and the runs from the same published version.
function publishedPanel(m,project,index,f){
 const ref={project,index};
 if(!(f.phase||f.derived==='mh')||!f.dataIndices?.length)return ref;
 const t=m.projects[project],edition=MPaper.mutableEdition({m},t,f);
 if(edition&&!edition.latest)ref.edition=edition;
 const {phase,key,mode,derived,sweep43,lv,dataIndices}=f;
 const phaseSources=ref.edition?.phaseSources||f.phaseSources;
 // Keep the reference identical before and after a JSON save, even when
 // this method supplies only some of the optional fields.
 ref[phase?'phaseData':'mhData']=JSON.parse(JSON.stringify({phase,key,mode,derived,sweep43,lv,dataIndices,phaseSources}));
 return ref;
}
function figure(m,p){
 const project=p?.project,t=m.projects[project];
 if(!t)return;
 // Show a doctoral measurement first when a paper also uses earlier work.
 const refs=panels(p)
   .filter(f=>MPaper.doctoralEvidence(m,{...p,figures:[f],supplementFigures:[]}));
 // A cited test of the prediction, including a negative result, takes
 // precedence over a standalone curve. Never pull in an uncited overlay.
 if(t.kind==='theory'){
   const rank=f=>{const exp=t.experiments?.[t.overlays?.[f.overlay]?.expId];return !exp?2:exp.ok===false?(f.inquiry?-1:0):1};
   refs.sort((a,b)=>rank(a)-rank(b));
 }
 for(const f of refs){
   const comparison=MPaper.overlayRef(t,f,project);
   if(comparison)return comparison;
   // Both angular maps cite three windows and have no single data number.
   // Preserve its position in the submitted paper and its exact source set.
   if(beamMap(f)){
     const index=t.figs.findIndex(g=>g.key===f.key&&g.derived===f.derived&&
       g.dataIndices?.length===3&&g.dataIndices.every((v,j)=>v===f.dataIndices?.[j]));
     if(index>=0)return {project,index};
     continue;
   }
   if(!Number.isInteger(f.data)||!t.data[f.data])continue;
   const index=t.figs.findIndex(g=>g.data===f.data&&(g.title===f.title||
     g.resistanceDerivative&&!f.phase&&(!f.derived||f.derived==='slope')));
   if(index>=0)return publishedPanel(m,project,index,f);
 }
 for(const f of refs){
   if(!f.key||beamMap(f))continue;
   const index=t.figs.findIndex(g=>g.key===f.key&&(g.title===f.title||
     f.phase&&/\|range=[01]$/.test(f.key)&&g.title?.replace(/・(自動|固定)レンジ$/,'')===f.title)||
     f.phase&&t.key==='newnmr'&&g.key===f.key.replace(/\|sc$/,'')+'|afsc'||
     g.resistanceDerivative&&g.key===f.key.replace(/^slope:/,'single:'));
   if(index>=0)return publishedPanel(m,project,index,f);
 }
}
// Use the same evidence and overlay rules as the thesis figure. A second
// paper panel is frozen at submission, before later revisions can add data.
function otherPanel(m,p,first){
 if(!p)return null;
 // Rechecking a panel may redraw it with a different caption. Compare
 // original source IDs and temperature, not the new chart title.
 const key=r=>JSON.stringify([r?.index,r?.sourceFigures,r?.sourceIndices,r?.temp]);
 for(const f of panels(p)){
   const ref=figure(m,{...p,figures:[f],supplementFigures:[]});
   if(ref&&key(ref)!==key(first))return ref;
 }
 return null;
}
// Hold the filed panels apart from the published article, the notebook
// and the optional updates used for the oral presentation.
function freezePanels(s,t,legacy=false){
 const m=s.m,p=m.papers[t.result];
 for(const panel of ['figure','qaOther']){
   const ref=t[panel];
   if(!ref||ref.plotVersion)continue;
   const project=m.projects[ref.project],f=project?.figs[ref.index];
   if(!f)continue;
   const version={plotVersion:'博論提出時',versionLv:legacy||ref.sourceIndices?undefined:(ref.phaseData?.lv??ref.mhData?.lv??f.lv)};
   if(ref.edition||ref.sourceIndices){
     Object.assign(ref,version);
     continue;
   }
   let edition=MPaper.mutableEdition?.(s,project,f),source=f,baseline='';
   if(!edition){
     Object.assign(ref,version);
     continue;
   }
   if(legacy&&(f.measured>=t.sent||MPaper.sources(project,f).some(d=>d.w>=t.sent)||f.resistanceDerivative)){
     const cited=p&&panels(p).find(g=>f.phase?g.phase&&g.key===f.key:
       f.derived==='mh'?g.key===f.key:g.data===f.data&&!g.sourceIndices&&!g.derived);
     const earlier=cited&&MPaper.mutableEdition?.(s,project,cited);
     if(earlier&&!earlier.latest){edition=earlier;source=cited;baseline='論文の図';}
     else baseline='復帰時の図';
   }
   const {key,mode,dataIndices,phaseSources}=source;
   const phaseData=f.phase?JSON.parse(JSON.stringify({phase:true,key,mode,dataIndices,phaseSources})):undefined;
   if(legacy)edition={...edition,lv:baseline==='論文の図'?source.lv:undefined};
   t[panel]={...ref,phaseData,edition,baseline,plotVersion:baseline||version.plotVersion};
 }
}
// A temperature bracket can change without moving the estimate. Compare
// against the displayed edition, including the last talk on a second hearing.
function changedBrackets(before,after){
 if(!before.phaseSources?.length||!after.phaseSources?.length)return '';
 const current=after.xLabel==='電流 (mA)';
 const axis=v=>current?v.currentMA:v.fieldT;
 const interval=v=>{
   const r=v.temperatureRange;
   if(r?.length===2&&r.every(Number.isFinite)&&r[0]<r[1]&&r[0]<=v.temperatureK&&v.temperatureK<=r[1])
     return r.join('〜')+' K';
 };
 const notes=[];
 for(const v of after.phaseSources){
   if(v.limitK!=null||!Number.isFinite(v.temperatureK)||!Number.isFinite(axis(v)))continue;
   const prev=before.phaseSources.find(p=>p.limitK==null&&p.branch===v.branch&&
     axis(p)===axis(v)&&p.temperatureK===v.temperatureK);
   if(!prev)continue;
   const a=interval(prev),b=interval(v);
   if(a===b)continue;
   const label={af:'反強磁性転移',sc:'超伝導転移',nematic:'ネマティック転移'}[v.branch]||'転移';
   const at=axis(v)+(current?' mA':' T')+'の'+label+'温度は'+v.temperatureK+' Kのままです。';
   notes.push(at+(a&&b?'転移を挟む温度範囲を'+a+'から'+b+'に更新しました。':
     b?'転移を挟む温度範囲（'+b+'）を縦棒で示しました。':'今回の結果には温度範囲の縦棒（'+a+'）を付けていません。'));
 }
 return notes.join('');
}
function updatedPanel(s,ref){
 if(!ref?.edition||ref.sourceIndices||ref.phaseData&&ref.edition.kind!=='phase')return;
 const project=s.m.projects[ref.project],f=project?.figs[ref.index];
 if(!f)return;
 const current=MPaper.mutableEdition?.(s,project,f);
 if(!current)return;
 if(!ref.phaseData){
   if(current.kind==='mh'){
     const detail=MMagnetic.change(ref.edition,current);
     if(detail)return {edition:current,detail};
   }else if(current.upperPanel&&!ref.edition.upperPanel){
     // The chapter may have replaced the bottom trace with a verification
     // panel. Add the derivative to that panel, never replace its evidence.
     const checked=ref.edition.resistanceCheck;
     const edition=checked?{...ref.edition,kind:'single',upperPanel:current.upperPanel,
       resistanceDerivative:true,annotations:[]}:current;
     return {edition,existingDerivative:!!ref.derivativeAtFiling,
       detail:checked?'下段の検証結果を残し、上段に同じ測定の温度微分を添える。':
         '抵抗の温度依存性に、同じ測定から求めた温度微分を添える。'};
   }
   return;
 }
 if(!f.phase||f.key!==ref.phaseData.key&&!(project.key==='newnmr'&&
    f.key===ref.phaseData.key?.replace(/\|sc$/,'')+'|afsc'))return;
 // Highlight changed coordinates as before. Match within the same
 // branch so a second transition at the same field is not a repeat.
 let added=false,revision;
 for(const [i,row] of current.series.entries()){
   const prev=ref.edition.series.find(v=>row.branch?v.branch===row.branch:v.label===row.label)||
     (!row.branch&&!row.label&&ref.edition.series[i]);
   row.added=(row.points||[]).filter(([x,y])=>!prev?.points?.some(pt=>pt[0]===x&&pt[1]===y));
   row.addedUnresolved=(row.unresolved||[]).filter(x=>!prev?.unresolved?.includes(x));
   if(row.addedUnresolved.length)added=true;
   for(const [x,y] of row.added){
     const old=prev?.points?.find(([u])=>u===x);
     if(!old||row.points.some(([u,v])=>u===x&&v===old[1]))added=true;
     else revision??={row,x,before:old[1],after:y};
   }
 }
 const plotName=f.sweep43?'「'+current.name+'」':'相図';
 const brackets=changedBrackets(ref.edition,current);
 if(!revision&&!added&&!brackets)return;
 const points=revision?(added?plotName+'に新しい点を加え、':'')+'同じ条件の点を測り直した値に差し替える。':
   added?plotName+'に加えた点を丸で囲む。':'';
 return {edition:current,revision,added,plotName,brackets,
   detail:points+(brackets?'転移を挟む温度範囲を更新する。':'')};
}
function measurementLimit(row){
 return row.branch==='limit'||row.label?.includes('測定下限');
}
function panelKey(t,ref){
 if(!ref)return;
 return ['figure','qaOther'].find(k=>t[k]?.project===ref.project&&t[k].index===ref.index&&
   t[k].temp===ref.temp&&JSON.stringify(t[k].sourceIndices)===JSON.stringify(ref.sourceIndices));
}
// One ordinary question is replaced. Keep its existing answer IDs, grade
// thresholds, permutation and week. Upper limits are not transition points.
function pointQuestion(graph,revision){
 if(graph.kind!=='phase')return;
 const unit=label=>label?.match(/\(([^()]+)\)$/)?.[1]||'';
 const xText=x=>[x,unit(graph.xLabel)].filter(v=>v!=='').join(' ');
 const yText=y=>[Number(y.toPrecision(4)),unit(graph.yLabel)].filter(v=>v!=='').join(' ');
 const marked=(x,row)=>{
   const name={af:'反強磁性転移（TN）',sc:'超伝導転移（Tc）'}[row?.branch];
   const shared=name&&graph.series.some(r=>r!==row&&r.added?.some(([u])=>u===x));
   return '丸で囲んだ'+xText(x)+'の'+(shared?name:'点');
 };
 const ask=(x,row)=>marked(x,row)+'について伺います。この一点で、どこまで言えるようになりましたか？';
 if(revision&&!measurementLimit(revision.row)){
   const {row,x,before,after}=revision;
   const from=yText(before),to=yText(after);
   const difference=from===to?'表示の精度では前後とも'+to+'です。丸める前の差を':
     from+'から'+to+'に変わりました。この差を';
   return [marked(x,row)+'を測り直したのですね。前の値との差で、もとの結論は変わりますか？',
     '値が変わったので、この点だけで別の相があると判断しました。',
     '測り直した値で図を描き直して、周りの点との並びを見ました。',
     difference+'測定の不確かさと比べ、全体の傾向を見直します。'];
 }
 const row=graph.series.find(v=>v.added?.length&&!measurementLimit(v));
 if(row){
   const [x,y]=row.added[0];
   const near=row.points.filter(([u])=>u!==x).sort(([u],[v])=>Math.abs(u-x)-Math.abs(v-x))[0];
   const comparison=near?xText(near[0])+'での'+yText(near[1])+'と比較できますが、間の変化までは決まりません。':
     'ほかの条件でも同じ傾向が続くか、まだ判断できません。';
   return [ask(x,row),
     'この一点で曲線の形が決まり、その形を生む機構も一つに絞れました。',
     '追加した点を通るように曲線を引き直しました。次は周りの条件も調べます。',
     xText(x)+'では'+yText(y)+'です。'+comparison];
 }
 const bound=graph.series.find(v=>v.added?.length&&measurementLimit(v));
 if(bound){
   const [x,y]=bound.added[0];
   return [ask(x,bound),'この条件での転移温度を、下向きの印の高さと決定しました。',
     'この条件では転移が見えませんでした。ほかの条件でも測ってみます。',
     yText(y)+'まで転移を確認できませんでした。それより低温での転移は否定できません。'];
 }
 const x=graph.series.find(v=>v.addedUnresolved?.length)?.addedUnresolved[0];
 if(x!==undefined)return [ask(x),'共鳴線が一本に戻ったので、この温度で分裂幅はゼロです。',
   '一本の線が見えたため、隣の温度での分裂幅と比べました。',
   '二本の線を分離できませんでした。分解能より小さな分裂が残る可能性があります。'];
}
function backupFigures(m,t){
 const p=m.papers[t.result];
 const first=t.submitted&&t.figure?t.figure:figure(m,p);
 return [first,t.submitted&&t.qaOther!==undefined?t.qaOther:otherPanel(m,p,first)];
}
function verificationChoice(m,focus){
 const {ref,data,mode,pair,check,fromLoss}=focus;
 const note=check+'　今週のうちにできる。';
 if(!ref||!data||mode==='calc')return note;
 const p=m.projects[ref.project],f=p.figs[ref.index];
 const summary=!ref.sourceFigures&&(f?.phase||f?.derived==='mh');
 if(!summary&&!ref.sourceFigures&&!fromLoss&&mode!=='t1')return note;
 // Use the actual check's caption, including its scan or polarity pair.
 // Keep the preview off the published panel and never reveal the result.
 const preview={temp:ref.temp};
 verify({...focus,ref:preview});
 if(!preview.edition?.name)return note;
 const ids=pair?.indices||[p.data.indexOf(data)];
 const figures=ref.sourceFigures?ids.map(i=>ref.sourceFigures[ref.sourceIndices.indexOf(i)]):[ref.index];
 const derived=p.figs[figures[0]]?.derived;
 const quantity=mode==='t1'?{t1rate:'1/T₁',t1t:'1/(T₁T)'}[derived]:
   mode==='spectrum'&&{knight:'ナイトシフト',linewidth:'線幅',splitH:'分裂幅',
     knightAxis:'ナイトシフト軸',currentShift:'周波数シフト',currentWidth:'線幅'}[derived];
 if(summary||quantity){
   // Look up the actual scan or recovery panel for the run(s) used by
   // verify. A comparison may start with an earlier, non-doctoral run.
   const kind=f.derived==='mh'?'M(H)':f.sweep43?'まとめ図':'相図';
   const original=ids.map(i=>p.figs.findIndex(g=>g.data===i&&!g.phase&&
     (p.data[i]?.mode==='t1'?g.derived==='t1fit':!g.derived||g.resistanceDerivative)));
   const label=original.every(i=>i>=0)?'図'+original.map(i=>i+1).join('・'):'研究ノート';
   const relation=pair?.additional?'と比べる測定':'の元データ';
   const selected=summary?kind+'（図'+(ref.index+1)+'）':'図'+(figures[0]+1)+'（'+quantity+'）';
   return selected+relation+'　'+label+'　'+preview.edition.name+'\n'+note;
 }
 const source=figures.every(Number.isInteger)?'図'+figures.map(i=>i+1).join('・')+'　':
   pair?.additional?'研究ノート　':'';
 return source+preview.edition.name+'\n'+note;
}
function write(s){
 const m=s.m,t=state(s),c=candidates(s);
 bindPapers(m,t,c);
 delete t.chapterChoice;
 if(t.progress<4){
   const n=t.progress++;
   MX.gain(s,'read',2);MX.gain(s,'energy',MLife.has(s,'mug')?-4:-6);
   if(n===2){
     t.writtenPapers=c.publications.slice();
     t.chapterChoice=m.w;
     const topic=discussion(m,t);
     MX.ask(s,'me','図の横に、先生の字で「ここ、どうしてそう言えるの？」。第3章の最後に、何を書き足そう？',[
       C('chapter:facts',approaches.facts,topic.facts),
       C('chapter:model',approaches.model,topic.model),
       C('chapter:check',approaches.check,verificationChoice(m,topic))
     ],'room','博士論文 3/4　結果と考察');
     return;
   }
   const line=[
    c.publications.length>1?'選んだ'+c.publications.length+'本の論文を読み返した。最初の実験から次の研究へ、どうやって問いがつながったのか。ようやく一つの話にできた。':
    '「'+t.title+'」。論文の字数制限で削った、どうしてこの実験を始めたのかという話を、ようやく書けた。',
    '実験ノートを開くと、失敗した日の方がずっと字が細かい。最後にこの条件を選んだ理由も、ちゃんと書いておこう。',
    null,
    '謝辞の一行目を書いたら、次々に顔が浮かんだ。名前を一つ書き足すたびに、少し手が止まる。'
   ][n];
   MX.say(s,'me',line,'room','博士論文 '+t.progress+'/4　'+chapters[n]);
 }
 if(t.progress<4)return;
 t.completedWeek=m.w;
 t.writtenPapers??=c.publications.slice();
 const deadline=m.w===deadlines(s).due;
 const issue=filingNeed(s,c);
 const next=issue?issue:deadline?'今週が締切だ。印刷して先生のところに行こう。':
   '提出は1月第1週だ。'+(t.slides?'公聴会の練習も進めよう。':'次は公聴会のスライドを作ろう。');
 if(issue)t.filingNotice=issue;
 MX.say(s,'me','よし、博論を書き上げた！　'+(issue?'提出条件を確認しよう。':'これでひと安心。')+next,'room','博士論文の原稿完成');
 if(deadline)submitThesis(s);
}
// A leave can skip the deadline. Only papers already published at the
// deadline can satisfy the publication requirement for that filing.
function submitThesis(s,leave=false){
 const m=s.m,t=state(s),{due}=deadlines(s);
 if(!t||m.y<5||m.w<due||t.submitted||t.failed||t.passed||t.progress<4)return false;
 const c=candidates(s);
 if(filingNeed(s,c)||!c.publishedPicks.some(i=>(m.papers[i].published??m.papers[i].online)<=due))return false;
 delete t.subjectUndo;
 const resubmitting=t.sent!=null&&t.sent<due;
 bindPapers(m,t,c);
 const p=m.papers[c.result],focus=discussion(m,t);
 if(t.approach==='check'){
   verify(focus);
   if(focus.ref?.edition?.resistanceCheck)
     focus.ref.derivativeAtFiling=!!m.projects[focus.ref.project].figs[focus.ref.index]?.resistanceDerivative;
 }
 // Keep the original submission date when a later year replaces the manuscript.
 (t.filings??=resubmitting?[t.sent]:[]).push(due);
 t.submitted=true;t.sent=due;t.resultTitle=p.title;t.journal=p.journal;t.status=stages[p.status];t.figure=focus.ref;
 t.qaOther=otherPanel(m,p,t.figure);
 freezePanels(s,t);
 // Archive the submission as it was filed, including any pending manuscripts.
 t.filedPapers=Object.fromEntries(c.publications.map(i=>{
   const {journal,title,status,online,published,round}=m.papers[i];
   return [i,{journal,title,status,online,published,round}];
 }));
 const issued=c.publishedPicks.length,pending=c.publications.length-issued;
 const reprints=issued>1?'公表論文'+issued+'本分の別刷り':m.papers[c.publishedPicks[0]].journal+'に掲載された公表論文の別刷り';
 const copies=reprints+(pending?'と掲載前の原稿'+pending+'本':'');
 if(leave)MX.say(s,'me','休養中、博論の提出日だけは先生に会いに行った。','home','提出の日を振り返る');
 MEvents.handIn(s,'博士論文','博論',
   resubmitting?'先生、掲載情報を更新して、博論を持ってきました。もう一度よろしくお願いします。':'先生、博士論文を持ってきました。よろしくお願いします。',
   '博士論文「'+t.title+'」に、'+copies+'を添えて、先生に手渡した。',
   '確かに受け取りました。'+(resubmitting?'ここまで粘ったね。':'ずっしりくるね。これが君の博士論文か。おつかれさま。')+
   (leave?'今日はこのまま、ゆっくり休んでね。':'1月第3週の公聴会、楽しみにしてるよ。'),resubmitting);
 return true;
}
function bindDeck(s,t){
 if(t.submitted)return;
 const c=candidates(s);
 t.result=c.result;
 if(c.publications.length)t.writtenPapers??=c.publications.slice();
}
function polish(s){
 const t=state(s);
 bindDeck(s,t);
 const before=t.slides;
 // Preserve the original minimum progress of one fifth per week.
 const revising=t.retry&&!t.revised;
 const step=Math.max(revising?4:2,MX.slideGain(s,before));
 // As for conference and master's slides, don't spend a charge if the
 // ordinary step (including the first revision) already finishes the deck.
 const bonus=before+step<slideLimit&&MLife.use(s,'tablet')?2:0;
 MX.gain(s,'talk',3+bonus);MX.gain(s,'energy',-4);
 if(revising)t.revised=true;
 t.slides=Math.min(slideLimit,before+step+bonus);
 const q=MX.say(s,'me',[
   '研究を始めたときの問いを、最後のスライドの隣に並べてみる。最初の一枚から、もう一度考えよう。',
   '図を一枚ずつ大きくして、軸の意味を声に出して説明してみた。これなら、初めて聞く人もついてこられるかな。',
   '「それはほかの解釈でも説明できるのでは？」。研究室で聞かれた質問に答える予備スライドを足した。',
   '通して練習すると、肝心なところで時間が足りない。前半を少し削って、図を見せる時間を残そう。',
   '時間ぴったりで結論まで話せた。……よし。当日は、聞いてくれる人の顔も見て話そう。'
 ][Math.floor(before/2)],'classroom',t.retry?'再審査の準備':'公聴会の準備');
 (q.changes??=[]).push(G.levelChange('slides','公聴会スライド',before,t.slides));
 if(before<4&&t.slides>=4&&t.submitted&&t.figure)q.figure=practiceFigure(t);
}
// Rehearse the figure the examiners saw, including a question about a
// supplementary panel. Keep the filed edition intact for the retry choice.
function hearingFigure(t){
 const shown=t.lastHearing;
 return shown?.[shown.questionPanel]||shown?.figure||shown?.qaOther||t.figure;
}
function practiceFigure(t){
 return t.retry&&t.hadQuestion?hearingFigure(t):t.figure;
}
const practiceMax=5;
function practice(s){
 const m=s.m,t=state(s),again=t.rehearsed,recorded=MLife.use(s,'recorder');
 bindDeck(s,t);
 const ref=t.submitted?practiceFigure(t):figure(m,m.papers[t.result]);
 const rin=MSocial.host(s)==='rin';
 const feedback=t.retry&&t.hadQuestion?
   (rin?'前に聞かれたところ、今の説明ならよく分かるよ。もう一回、私から質問してみていい？':'前の質問への答え、今の説明ならよく分かります。もう一度、私から質問してもいいですか？'):
   again?(rin?'今度は時間ぴったり。最後の一枚、もう少しゆっくり話せたらもっと伝わると思う。':'今度は時間ぴったりでした。最後の一枚、もう少しゆっくり聞きたいです。'):
   publications(t).length>1?(rin?'最初の研究で何が気になって、次の実験を始めたん？　今の話、章の間に入れてみたら？':'最初の研究から次の実験に進んだきっかけ、さっきみたいに発表でも聞かせてほしいです。'):
   ref?(rin?'この図、どこを見てほしい？　最初にそこを指してくれたら、話についていけそう。':'この図はどこを見ればいいですか？　最初にそこを指していただけたら、話についていけそうです。'):
   (rin?'どうしてその研究を始めたん？　その話、最初に聞きたいな。':'そもそも、どうしてこの研究を始めたんですか？　最初にその話を聞きたいです。');
 t.rehearsed=true;
 MX.gain(s,'talk',MX.int(s,3,practiceMax));MX.gain(s,'energy',-4);
 const q=MX.say(s,MSocial.host(s),feedback,'classroom',(t.retry?'再審査':'公聴会')+'の通し練習');
 if(ref)q.figure=ref;
 const reply=recorded&&ref?'録音を聞き直した。質問されたところで、ちょっと詰まってるな。'+rehearsal(m,t):
   again?'最後のところ、もう一回いい？　今度は時計を見ずに話してみるよ。':'自分では分かってるから、つい説明を飛ばしてた。もう一度、そこから聞いてくれる？';
 MX.say(s,'me',reply,'classroom');
}
function doAction(s,id,config){
 if(!actions(s).some(a=>a.id===id&&!a.disabled))return;
 const [,cmd]=id.split(':');
 if(cmd==='backup')MEvents.backup.picker(s);
 if(cmd==='pick')pick(s,undefined,config?.writeAfter);
 if(cmd==='report'){
   state(s).reportReady=true;
   const measured=s.m.projects.some(p=>p.data.some(d=>d.w>104));
   MX.say(s,'me',s.m.lab==='theory'?(measured?'この模型を選んだ理由が伝わるように、最初の一枚を計算ノートの図から描き直した。':'結果が出る前でも、どの模型で何を確かめたいかは話せる。まず図にしてみた。'):measured?'結果を並べるだけじゃ、どうしてこの条件で測ったのか、わからないな。測定を始めた頃のノートを開いて、最初の一枚を書き直した。':'まだ結果がなくても、何を調べたいかは話せる。まず何を測って、そこから何がわかるか。図にしてみた。','room','D3発表会の資料が完成');
 }
 if(cmd==='write')write(s);
 if(cmd==='slides')polish(s);
 if(cmd==='rehearse')practice(s);
}
// The hearing uses the actual method in the submitted work. The entries
// in each row range from an unsupported inference to a qualified answer.
// Follow the figure in the chosen first-author paper even if the active
// notebook changes. A composite panel can have multiple raw measurements.
// Read the plotted peaks, never the simulator's shift coefficient. For a
// doublet use the midpoint and the full envelope width at half height.
function lineShape(scan){
 const pts=scan?.points;
 if(!Number.isFinite(scan?.temperatureK)||!Array.isArray(pts)||pts.length<5)return;
 const peaks=AnalysisData.spectrumPeaks(pts),width=AnalysisData.spectrumLinewidth(pts);
 if(!peaks.length||!Number.isFinite(width))return;
 return {center:(peaks[0].x+peaks.at(-1).x)/2,width,scan};
}
function reversed(a,b){
 return a?.mode==='spectrum'&&b?.mode==='spectrum'&&!a.outside&&!b.outside&&
  Number.isFinite(a.field)&&a.field===b.field&&!a.unknownField&&!b.unknownField&&
  Number.isFinite(a.currentMA)&&a.currentMA!==0&&a.currentMA===-b.currentMA&&
  a.sample===b.sample&&a.material===b.material&&MDiscovery.compatible(a,b)&&
  a.temperatureScans?.some(x=>Number.isFinite(x.temperatureK)&&b.temperatureScans?.some(y=>y.temperatureK===x.temperatureK));
}
function pendingReverse(p,base){
 if(p?.key!=='current'||!base?.currentMA)return;
 return p.data.find(d=>d.w>104&&!d.analyzed&&reversed(base,d));
}
function currentPair(p,base,indices,temp){
 if(p?.key!=='current'||base?.mode!=='spectrum')return;
 // One fixed-temperature acquisition now contains both polarities.
 // Match within that exact run, including when a cited comparison is used.
 const runs=p.data.filter((d,i)=>d.sweepKind==='current'&&(!indices||indices.includes(i))&&
   d.analyzed&&!d.outside&&d.w>104&&(!Number.isFinite(temp)||temp===d.temperature)&&
   p.figs.some(f=>f.data===i&&!f.phase));
 for(const a of runs.sort((a,b)=>Number(b===base)-Number(a===base))){
   for(const ma of [5,1,10,2]){
     const pos=MSweeps.lineShape(a.scans.find(row=>row.currentMA===ma)),neg=MSweeps.lineShape(a.scans.find(row=>row.currentMA===-ma));
     if(!Number.isFinite(pos?.width)||!Number.isFinite(neg?.width)||pos.scan.temperatureK!==neg.scan.temperatureK||pos.scan.field!==neg.scan.field)continue;
     return {pos,neg,field:a.field,ma,temp:a.temperature,sweep43:true,
       odd:((pos.center-neg.center)*500).toFixed(1),indices:[p.data.indexOf(a)]};
   }
 }
 const traces=p.data.filter((d,i)=>(!indices||indices.includes(i))&&d.mode==='spectrum'&&d.analyzed&&!d.outside&&
   Number.isFinite(d.field)&&Number.isFinite(d.currentMA)&&d.currentMA!==0&&d.w>104&&
   p.figs.some(f=>f.data===i&&!f.phase));
 const priority=d=>d===base?0:d.field===base.field?1:2;
 // Keep the reference trace when possible. Otherwise prefer a pair
 // with the same precision to a mixture of standard and fine scans.
 for(const rank of [0,1,2])for(const like of [true,false])for(const a of traces.filter(d=>priority(d)===rank))for(const b of traces){
   if((!!a.fine===!!b.fine)!==like||!reversed(a,b))continue;
   for(const row of a.temperatureScans||[]){
    if(Number.isFinite(temp)&&row.temperatureK!==temp)continue;
    const other=b.temperatureScans?.find(v=>v.temperatureK===row.temperatureK);
    if(!other)continue;
    const x=lineShape(row),y=lineShape(other);
    if(!x||!y)continue;
    const [pos,neg]=a.currentMA>0?[x,y]:[y,x];
    return {pos,neg,field:a.field,ma:Math.abs(a.currentMA),temp:row.temperatureK,
     odd:((pos.center-neg.center)*500).toFixed(1),indices:[p.data.indexOf(a),p.data.indexOf(b)]};
   }
 }
}
// In a comparison the first curve is not representative of the whole
// panel. Describe just the runs cited in this figure, including an older
// reference trace. Do not reorder the plotted lines or the stored indices.
function transitionDiscussion(topic,f,rows,comparison){
 if(!['mag','ac','resist','fieldpeak'].includes(topic)||f?.phase||f?.derived==='mh')return;
 const mode=topic==='fieldpeak'?'resist':topic;
 const traces=rows.filter(d=>d.mode===mode&&!d.outside&&d.points?.length);
 if(topic==='ac'&&f?.derived==='chiLoss'&&traces.length){
   // A single figure shows both channels. Its overlay contains only χ″.
   const observations=new Map();
   for(const d of traces){
     const at=MScience.fieldLabel(d.field)+'では';
     const low=Math.min(...d.points.map(([t])=>t));
     const line=at+(d.noTransition?
       low+' Kまで冷やしたが、'+(comparison?'虚部に':'実部に反磁性の立ち下がりは見えず、虚部にも')+'明瞭なピークは見えなかった。':
       comparison?'虚部にピークが見えた。':'実部が下がる温度付近で、虚部にピークが見えた。');
     if(!observations.has(line))observations.set(line,new Set());
     observations.get(line).add(MThermal.sampleLabel(d));
   }
   return {
     facts:comparison?'測定条件ごとに、虚部のピークを確認できたかを書く。':'実部の立ち下がりと虚部のピークを、それぞれ確認できたかを書く。',
     observation:Array.from(observations,([line,samples])=>
       [...samples].sort().join('と')+(samples.size>1?'のどちらも、':'・')+line).join('')
   };
 }
 const missed=traces.filter(d=>d.noTransition);
 if(!missed.length)return;
 const seen=traces.filter(d=>!d.noTransition&&Number.isFinite(d.tc));
 if(topic==='mag'&&!seen.length)return argumentsByTopic.undetectedMag;
 const samples=new Set(traces.map(MThermal.sampleLabel)).size>1;
 const fields=list=>{
   const labels=list.map(d=>{
     const field=Number.isFinite(d.field)?MScience.fieldLabel(d.field):'磁場不明';
     return {field:d.field,label:samples?MThermal.sampleLabel(d)+'・'+field:field};
   }).sort((a,b)=>a.field-b.field||a.label.localeCompare(b.label));
   return [...new Set(labels.map(v=>v.label))].join('、');
 };
 const yes=fields(seen),no=fields(missed);
 if(topic==='mag'){
   const contrast=yes+'では反磁性の立ち下がりが見え、'+no+'では測定下限まで見えなかった。';
   return {
     facts:'反磁性が見えた条件と、見えなかった条件を分けて書く。',
     observation:contrast+'測定下限と、背景から区別できる信号の大きさを書き添えた。',
     model:'反磁性が見えなくなる理由を、転移温度と検出感度の両面から考える。',
     proposal:contrast+'転移温度が測定下限を下回った可能性と、信号が小さすぎた可能性を考えた。',
     clue:'反磁性が見えなかった条件で、どこまで冷やし、どのくらいの信号を見分けられたかな。',
     challenge:[yes+'では反磁性が見え、'+no+'では測定下限まで見えません。超伝導についてどこまで言えますか？',
       no+'では反磁性が見えないので、超伝導は完全に消失しています。',
       no+'で温度の刻みを細かくし、反磁性が現れるか調べます。',
       no+'では測定範囲で確認できません。測定下限より低い温度での転移や、検出感度以下の信号は否定できません。']
   };
 }
 const limits=new Set(missed.map(d=>Math.min(...d.points.map(point=>point[0]))));
 const low=limits.values().next().value;
 const limit=limits.size===1&&Number.isFinite(low)?low+' K':'測定下限';
 if(topic==='ac')return {
   facts:'交流磁化率の実部で、反磁性を背景から区別できたかを書く。',
   observation:(yes?yes+'では実部に反磁性の立ち下がりが見えた。':'')+
     no+'では'+limit+'まで、背景と区別できる反磁性の立ち下がりは見えなかった。'
 };
 return {
   facts:'抵抗の低下を判定する基準と、測定した温度範囲を示す。',
   observation:(yes?yes+'では抵抗が低下する温度を読み取った。':'')+
     no+'では'+limit+'まで冷やしても抵抗が残った。転移温度や転移幅は決めず、測定範囲を記した。'
 };
}
// Use the panel's axes for the description, but keep the underlying run
// and its method for the optional re-analysis and the oral examination.
function panelDiscussion(f,topic,ref,runs){
 const edition=ref?.edition;
 if(f?.derived==='t1fit'){
   // Only a saved overlay fixes the temperature. Its first source may
   // predate the doctorate, so include all runs shown on that panel.
   if(ref.sourceIndices&&Number.isFinite(ref.temp)){
     const fields=[...new Set(runs.map(d=>d.field??d.fieldT).filter(Number.isFinite))].map(h=>h+' T');
     const at=ref.temp+' Kで'+(fields.length?'、'+fields.join(fields.length===2?'と':'、')+'の':'');
     return {
       facts:at+'磁化回復曲線を比べる。',
       observation:at+'磁化回復曲線を重ねた。温度をそろえて、同じ回復時間で磁化がどこまで戻ったかを比べた。'
     };
   }
   return {
     facts:'磁化回復曲線の実測点とフィット曲線を比べる。',
     observation:'実測点にフィット曲線を重ねた。回復時間が短いところと長いところで、ずれ方に違いがないか確かめた。'
   };
 }
 if(f?.derived==='t1rate')return {
   facts:'緩和率 1/T₁ が温度によってどう変わるかを示す。',
   observation:'各温度で求めた緩和時間 T₁ の逆数が緩和率 1/T₁ だ。温度を横軸にとり、冷やすと緩和率がどう変わるかを示した。'
 };
 if(f?.derived==='t1t')return {
   facts:'緩和率を温度で割った量 1/(T₁T) の温度依存性を示す。',
   observation:'各温度で緩和率 1/T₁ を測定温度 T で割り、1/(T₁T) を求めた。緩和率が温度に比例する範囲では、点が水平に並ぶ。'
 };
 if(f?.phase&&f.sweep43){
   if(topic==='current')return {
     facts:'±5 mAでのピーク周波数の差の半分を、温度ごとに比べる。',
     observation:'各温度で、+5 mAでのピーク周波数から−5 mAでの値を引いて半分にした。電流を反転すると符号が変わる成分を、温度に対して描いた。'
   };
   if(topic==='piezoMag')return {
     facts:'応力の絶対値に対する磁化の増加率を、温度ごとに比べる。',
     observation:'荷重ゼロの磁化を引き、同じ大きさの引張と圧縮で磁化の増加分を平均した。応力の絶対値に対する傾き ΔM/|σ| を求めて、温度ごとに比べた。'
   };
 }
 if(f?.sweep43&&!f.phase&&['absStrain','splitH','currentShift'].includes(f.derived)){
   // The first curve may belong to the master's project. The overlay and
   // its source indices retain the same order, regardless of the date.
   const series=edition?.series||[f];
   const labels=rows=>[...new Set(rows.map(d=>d.temperature).filter(Number.isFinite))].map(t=>t+' K');
   const join=temps=>temps.join(temps.length===2?'と':'、');
   const at=join(labels(runs));
   const where=at?at+'で、':'';
   if(f.derived==='absStrain')return {
     facts:where+'応力の絶対値と磁化の増加分の関係を示す。',
     observation:where+'荷重ゼロの磁化を引き、同じ大きさの引張と圧縮で磁化の増加分を平均した。横軸には応力の絶対値をとった。'
   };
   if(f.derived==='currentShift'){
     const flat=labels(runs.filter((d,i)=>series[i]?.points?.length>1&&series[i].points.every(([,y])=>y===0)));
     const split=runs.some(d=>d.scans?.some(scan=>MSweeps.lineShape(scan)?.split));
     return {
       facts:where+'0 mAを基準にピーク位置のずれを示す。',
       observation:where+'電流ごとに共鳴線の中心を求めた。'+(split?'ピークが二本のときは、その中点を使った。':'')+
         '同じ温度の無通電時（0 mA）を基準に、中心のずれをkHzで示した。'+
         (flat.length?(flat.length===runs.length?'':join(flat)+'では')+'どの電流でもシフトは0 kHzだった。':'')
     };
   }
   const missing=labels(runs.filter((d,i)=>series[i]?.unresolved?.length&&!series[i].points?.length));
   const partial=series.some(line=>line.unresolved?.length&&line.points?.length);
   if(missing.length&&series.every(line=>line.unresolved?.length&&!line.points?.length))return {
     facts:where+'どの磁場でも未分離だったことを示す。',
     observation:at+'では、どの磁場でも共鳴線を二本に分けて読めなかった。分裂幅をゼロとはせず、「未分離」と記した。'
   };
   const resolved=labels(runs.filter((d,i)=>series[i]?.points?.length));
   return {
     facts:where+'磁場と分裂幅の関係を示す。',
     observation:(resolved.length?join(resolved)+'では、':'')+'二本のピークの周波数差を分裂幅として、磁場を横軸に描いた。'+
       (partial?'一本に見えた磁場には「未分離」と記した。':'')+
       (missing.length?join(missing)+'ではどの磁場でも未分離で、分裂幅は決められなかった。':'')
   };
 }
 if(f?.derived==='currentWidth')return {
   facts:'電流の向きや大きさによって、共鳴線の半値全幅がどう変わるかを示す。',
   observation:'電流ごとにピークの高さの半分で線幅を測った。電流の大きさをそろえて、正負で半値全幅に差があるかを比べた。'
 };
 if(f?.derived==='mh')return {
   facts:'温度をそろえて磁化の磁場依存性を比べる手順を書く。',
   observation:'磁場ごとに測った磁化の温度依存性から、共通の温度での磁化を補間して求めた。温度ごとに、磁場を変えると磁化がどう変わるかを図にした。'
 };
 if(f?.phase&&f.phaseSources?.length){
   const rows=f.phaseSources,current=rows.some(v=>Number.isFinite(v.currentMA));
   const axis=current?'電流':'磁場';
   const ranges=rows.some(v=>v.limitK==null&&v.temperatureRange?.[0]<v.temperatureRange?.[1]);
   const limits=rows.filter(v=>Number.isFinite(v.limitK));
   const both=['af','sc'].every(b=>rows.some(v=>v.branch===b&&v.limitK==null));
   let observation=axis+'ごとに、'+(both?'反強磁性と超伝導の':'')+'転移温度を相図にまとめた。';
   if(ranges)observation+='転移を挟む測定温度の範囲を縦棒で示した。';
   if(limits.length===1){
     const v=limits[0],at=current?v.currentMA+' mA':v.fieldT+' T';
     observation+=at+'では'+v.limitK+' Kまで超伝導転移が見えなかったので、測定下限を記した。';
   }else if(limits.length)observation+='超伝導転移が見えなかった条件には、測定下限を記した。';
   return {facts:axis+'ごとに転移温度をどう読み取ったかを書く。',observation};
 }
 // Use the published curves, including the detection limits and any
 // secondary anomaly. Later scans can change the notebook in place.
 if(f?.phase&&!f.sweep43&&edition?.kind==='phase'&&edition.series?.length){
   const axis={'磁場 (T)':'磁場','圧力 (GPa)':'圧力','歪み (%)':'歪み'}[edition.xLabel];
   if(!axis)return;
   const unit=edition.xLabel.match(/\(([^)]+)\)/)[1];
   const rows=edition.series;
   const limits=rows.filter(measurementLimit).flatMap(v=>v.points||[]);
   const transition=rows.some(v=>v.label==='反強磁性転移')?'反強磁性転移':
     rows.some(v=>v.label==='超伝導転移')?'超伝導転移':'転移';
   let observation='横軸に'+axis+'、縦軸に温度をとり、'+axis+'ごとの'+transition+'温度を相図にまとめた。';
   if(rows.some(v=>v.label==='高温側の異常'))observation+='高温側の異常は別の系列で示した。';
   if(limits.length===1){
     const [[x,y]]=limits;
     observation+=x+' '+unit+'では'+y+' Kまで転移が見えなかったので、この点は測定下限として示した。';
   }else if(limits.length)observation+='転移が見えなかった条件では、測定下限を転移点と区別して示した。';
   return {facts:limits.length?'相図で'+axis+'ごとの転移点と測定下限を区別する。':axis+'による転移温度の変化を相図に示す。',observation};
 }
 if(topic!=='spectrum')return;
 if(f?.derived==='linewidth')return {
   facts:'各温度のスペクトルから半値全幅をどう求めたかを書く。',
   observation:'各温度の元のスペクトルで、背景からピークまでの高さの半分に水平線を引いた。いちばん外側の二つの交点の周波数差を半値全幅として、温度ごとに示した。'
 };
 if(f?.derived==='knight')return {
   facts:'各温度の共鳴周波数からナイトシフトをどう求めたかを書く。',
   observation:'各温度の共鳴周波数から基準周波数を引いて、その差を基準周波数で割った。ナイトシフトを％で表して、温度による変化を示した。'
 };
}
function discussion(m,t,publishedOnly=false){
 const paper=m.papers[t.result],project=m.projects[paper?.project];
 const ref=t.submitted&&t.figure?t.figure:figure(m,paper),f=ref?.phaseData||ref?.mhData||project?.figs[ref?.index];
 const rows=f?MPaper.sources(project,ref.sourceIndices?ref:f):[];
 if(!rows.length&&f?.phaseSources)for(const v of f.phaseSources){
   const d=project.data[v.source];
   if(d?.w===v.week)rows.push(d);
 }
 const eligible=d=>d?.analyzed&&d.w>104&&d.w<=paper.sent;
 const follow=publishedOnly&&m.doc?.paperFollow;
 const base=follow&&ref&&follow.paper===t.result&&follow.project===ref.project&&follow.index===ref.index&&project.data[follow.base];
 const data=eligible(base)&&rows.includes(base)?base:rows.find(eligible);
 const key=project?.key;
 const method=f?.phaseSources?.find(v=>v.week>104&&v.week<=paper.sent)?.method;
 let mode=data?.mode||f?.mode||(method==='t1rate'?'t1':method)||(f?.derived==='mh'?'mag':null)||paper?.kind||project?.kind||'resist';
 if(mode==='nmr')mode='spectrum';
 const topic=mode==='spectrum'&&key==='splitting'?'split':mode==='spectrum'&&key==='current'?'current':
   mode==='resist'&&key==='magnet'?'kink':mode==='resist'&&key==='pressure'?'pressure':
   mode==='mag'&&data?.sweepKind==='piezo'?'piezoMag':
   mode==='resist'&&key==='piezo'?'strain':mode==='resist'&&key==='fieldpeak'?'fieldpeak':
   mode==='arpes'&&data?.beam44?(f.derived==='gap'?'beamGap':f.derived==='fermi'?'beamSurface':'beamSpectrum'):
   mode==='arpes'&&key==='anisotropy'?'direction':
   mode==='mag'&&key==='magnet'?'peak':mode;
 const fromLoss=topic==='ac'&&f?.derived==='chiLoss';
 const check=checks[topic]||checks[mode]||checks.resist;
 let pair;
 if(topic==='current'&&data){
   // The selected panel has precedence. Another figure from the paper
   // may supply a matching trace. Later notebook scans are fair game in
   // the dissertation, never a substitute when rereading the article.
   const listed=panels(paper);
   const cited=g=>MPaper.sources(project,g).filter(d=>d.w<=paper.sent).map(d=>project.data.indexOf(d));
   if(ref.sourceIndices)pair=currentPair(project,data,cited(ref),ref.temp);
   // Check each comparison at its displayed scan before combining
   // independent figures. Two different temperatures are not a match.
   for(const g of listed){
     if(pair)break;
     if(g.sourceIndices)pair=currentPair(project,data,cited(g),g.temp);
   }
   if(!pair){
     const temps=new Set(listed.map(g=>g.temp));
     for(const temp of temps){
       const indices=listed.filter(g=>g.temp==null||g.temp===temp).flatMap(cited);
       pair=currentPair(project,data,indices,temp);
       if(pair)break;
     }
   }
   if(!pair&&!publishedOnly){
     pair=currentPair(project,data);
     if(pair)pair.additional=true;
   }
 }
 const pending=topic==='current'&&!pair&&!publishedOnly?pendingReverse(project,data):undefined;
 return {ref,data,mode,topic,pair,pending,publishedOnly,...(beamMap(f)?{runs:rows}:{}),
   ...(topic==='beamGap'?{gapPoints:f.points}:{}),
   ...(argumentsByTopic[topic]||argumentsByTopic[mode]||argumentsByTopic.resist),
   ...transitionDiscussion(topic,f,rows,!!ref?.sourceFigures),
   ...panelDiscussion(f,topic,ref,rows),...check,
   ...(fromLoss?{fromLoss,check:'虚部 χ″ と同時に測った実部 χ′ で、温度点を間引く前後の傾きを比べる。'}:{})};
}
// In each question the response ids run from an overclaim through an
// incomplete answer to a testable argument. Their display order varies.
const argumentsByTopic={
 calc:{
   facts:'どの近似のもとで得た計算結果かを明記する。',
   observation:'仮定から必ず導かれる結論と、数値計算で見つけた傾向を分けた。図の説明もずっと短くなった。',
   model:'現象を説明する最小限の相互作用を提案する。',
   proposal:'余分な自由度を一つ外しても残る特徴がある。逆に、どの相互作用がなければ消えるのか。実験で見分ける方法も書いた。',
   clue:'同じデータを説明する別の模型はあるかな。両者で違う予言を一つ探そう。',
   challenge:['この模型で計算が合えば、機構は一つに決まりますか？','計算値と一致する点が多ければ、機構は一つです。','別の初期値から出発して解の安定性を確認します。','別の機構でも説明し得ます。異なる予言を与える物理量で検証します。']
 },
 split:{
   facts:'どの温度、どの磁場で二本に分かれて見えるかを示す。',
   observation:'「分裂が始まる温度」を「二本に分けて読める温度」に書き直した。線が太ければ、分かれ始めても見えへんもんな。',
   model:'二つの結晶方位でナイトシフトが異なると考える。',
   proposal:'[100]と[010]の磁化率に差がついたら？　向きの違うドメインが二本の線を作ると考えた。確かめるには、磁場を変えたときの分裂幅が鍵になる。',
   clue:'シフトの差なら、周波数の差を基準周波数で割ってみたらどうやろ。',
   challenge:['第3章ではナイトシフトの異方性を提案しています。一定の内部磁場による分裂と、どう区別しますか？',
     '二本の面積が等しければ、二つの方位のシフト差で説明できます。',
     '一定の磁場で温度を下げ、分裂幅と各ピークの面積を比較します。',
     '磁場を変え、分裂幅を基準周波数で割った値がそろうか調べます。']
 },
 current:{
   facts:'電流の向きとピーク位置を対応させる。',observation:'電流の符号と大きさを図のすぐ横に書いた。これで、どの条件で測ったピークかすぐ分かる。',
   model:'電流に比例する成分と発熱の影響を切り分ける。',
   proposal:'通電で温まるだけなら、電流の向きを変えても同じ側に動くはず。向きで反転する成分を取り出す方法を書いた。',
   clue:'電流を反転して、変わる成分と変わらない成分に分けられる。',
   challenge:['提案した電流に比例するシフトは、ジュール発熱だけでも説明できますか？',
     '電流を倍にしてピークがより大きく動けば、発熱の寄与は除けます。',
     '無通電で温度を変え、ピークの温度変化と通電時の変化を比べます。',
     '正負の差で発熱成分を除き、電流が作る磁場の寄与を見積もります。']
 },
 spectrum:{
   facts:'ピーク位置をどの周波数から読んだかを示す。',observation:'基準周波数に縦線を引いた。矢印だけのときより、何を基準にずれを測ったか、ずっと分かりやすい。',
   model:'共鳴位置の変化をスピン磁化率と結びつける。',
   proposal:'スピンの応答が変わったとしたら、磁化率とシフトはどう対応するやろ。軌道の寄与を分けて考える段落を足した。',
   clue:'シフトには、温度でほとんど変わらない成分も入っている。',
   challenge:['シフトからスピン磁化率の変化を議論するには、どんな裏付けが必要ですか？',
     '同じ核種なら、低温で残るシフトを全て軌道成分として差し引けます。',
     '転移付近で温度点を増やし、シフトが動き始める温度を絞り込みます。',
     'シフトと磁化率を比べて、軌道成分や局所磁場の寄与を見積もります。']
 },
 t1:{
   facts:'各温度の回復曲線とフィットの残差を示す。',observation:'緩和率のグラフの隣に、元の回復曲線を戻した。どの時間帯の信号から値を決めたか、これならたどれる。',
   model:'緩和率の温度変化を低エネルギーの揺らぎから考える。',
   proposal:'緩和率の変化が、低い周波数の揺らぎを拾った結果だとしたら。磁場を変えたときに確かめたいことを書き込んだ。',
   clue:'静的な応答と、核の共鳴周波数で見ている揺らぎを区別しよう。',
   challenge:['緩和率から提案した揺らぎの変化を、ほかの測定でどう確かめますか？',
     '静的磁化率が緩和率と同じ割合で変化すれば、揺らぎの強さが決まります。',
     '同じ磁場で温度点を一層増やして、緩和率が増大する温度を絞り込みます。',
     'シフトと1/T₁Tを比べ、磁場を変えて揺らぎの周波数依存も調べます。']
 },
 beamGap:{
   facts:'フェルミ面に沿って、ギャップの大きさを角度ごとに示す。',
   observation:'角度の基準を図に書き込んだ。同じ温度でフェルミ面を一周すると、ギャップの大きさがどう変わるか分かる。',
   model:'ギャップの角度依存性から、超伝導の対称性を考える。',
   proposal:'ギャップの大きさが同じでも、符号が違う場合がある。この図と両立する候補を挙げて、位相に敏感な実験でどう区別できるか考えた。',
   clue:'描いたのはギャップの絶対値だね。符号まで読み取れるかな。',
   challenge:['このギャップの角度依存性から、符号の反転も分かりますか？',
     'ギャップがゼロになる方位さえわかれば、両側で符号が反転するはずです。',
     '最小値の近くで角度をより細かく変えて、ギャップが閉じるか確かめます。',
     '測定したのはその絶対値です。符号の反転は位相に敏感な実験で調べます。']
 },
 beamSurface:{
   facts:'フェルミ準位付近で強度の大きい場所を示す。',
   observation:'分散を測った3本の線と、強度を面で測った範囲を分けて図に示した。',
   model:'強度の尾根を、バンドがフェルミ準位を横切る位置と結びつける。',
   proposal:'強度が大きいだけでフェルミ面だと決めていいかな。候補の線を横切る方向で、分散がフェルミ準位に届くか調べたい。',
   clue:'エネルギー幅をもたせていると、フェルミ準位に近いだけのバンドも映るよ。',
   challenge:['マップで明るい部分は、すべてフェルミ面と呼べるでしょうか？',
     '明るい部分が閉じた輪郭になれば、そこでバンドがフェルミ準位を横切ります。',
     '強度を足すエネルギー幅を段階的に狭めて、同じ輪郭が残るのかを確かめます。',
     '近くのバンドも映ります。輪郭を横切る分散がフェルミ準位を通るか調べます。']
 },
 beamSpectrum:{
   facts:'ピークを読み取った角度と温度を示す。',
   observation:'分散のどの位置からスペクトルを切り出したかを書いた。信号の弱いところでは、ピークを追えた範囲を示した。',
   model:'連続して見える強度の尾根が同じバンドに由来すると考える。',
   proposal:'強い信号だけを追うと、途中で隣のバンドに乗り換えてしまうかもしれない。角度を少しずつ変えたときのピークのつながりを調べたい。',
   clue:'隣り合う角度のスペクトルで、ピークの位置と強度を両方見てみよう。',
   challenge:['分散図でいちばん強い信号をつなぐと、同じバンドを追えるでしょうか？',
     '各波数で最強の線を選べば、途中で他のバンドが近づいても追跡できます。',
     '積算時間を延ばし、隣り合う波数で強度の最大値をもう一度読み取ります。',
     '隣り合う角度で各ピークを追って、偏光も変えて分散のつながりを見ます。']
 },
 arpes:{
   facts:'強度が弱く、分散を読めない領域も示す。',observation:'ピークを追えたところまでで線を止めた。先まで線を延ばすと、測れていないところまで見えたように思えてしまう。',
   model:'バンド底の移動が電子状態の変化を示すと考える。',
   proposal:'バンドの底が動いて見えるのは、バンド自体の変化やろか。エネルギーの基準が動いた場合と、見分ける手順を添えた。',
   clue:'試料のバンドと一緒に、基準にした金のフェルミ端も見よう。',
   challenge:['バンド底が動くという解釈を、測定中のエネルギー基準のずれとどう区別しますか？',
     '同じ装置で測ったので、測定当初のエネルギー基準を全温度に適用できます。',
     '各温度でバンド底付近の測定点を増やし、同じ関数形でフィットし直します。',
     '各温度で金のフェルミ端を確認し、同じ結晶方位で基準をそろえて比べます。']
 },
 direction:{
   facts:'方向ごとにピークを追えた範囲を示す。',observation:'結晶方位を矢印で示した。曲線の途切れたところは、ピークを追えなかった範囲として残した。',
   model:'方向によってバンドの曲率が異なると考える。',
   proposal:'向きで分散が違うとしたら、どの範囲を比べればいいやろ。結晶軸と測定方向を図に書き込んだ。',
   clue:'温度や偏光が同時に変わっていなかったか、確認しよう。',
   challenge:['方向による分散の差が、別のバンドを拾った結果ではないとどう確かめますか？',
     '光子エネルギーが同じなら、各方向の最強の線は同じバンドです。',
     '両方向で温度と測定する波数範囲をそろえ、曲率を求め直します。',
     '中間の方位も測り、偏光を変えながら分散のつながりを調べます。']
 },
 xrd:{
   facts:'回折ピークと背景の強度を並べる。',observation:'一番強いピークの陰に隠れていた弱い信号も拡大した。見分けられる強度に限りがあることを一言添えた。',
   model:'微量の別相が物性に効いている可能性を考える。',
   proposal:'電気抵抗の変化は結晶の一部だけでも起こり得る。別の相が効いていた場合、何が変わるかを書いた。',
   clue:'別の結晶で、弱い回折線と物性の変化を一緒に追う方法がある。',
   challenge:['別相による転移の可能性を、どうやって検証しますか？',
     '最強の回折線が目的相に一致すれば、転移もその相に由来すると考えます。',
     '同じ結晶を長時間積算して、弱い回折線をどこまで検出できるか調べます。',
     '合成条件を変え、別相の回折強度と転移に伴う磁気応答の相関を調べます。']
 },
 undetectedMag:{
   facts:'調べた温度範囲と、検出できる信号の大きさを示す。',
   observation:'最低温度まで反磁性の立ち下がりが見えなかった。試料の信号をどこまで見分けられるかも書いた。',
   model:'反磁性が見えなかった理由を、測定下限と検出感度から考える。',
   proposal:'転移が測定下限より低いのか、信号が小さいのか。さらに冷やす実験と、背景を確かめる測定を提案した。',
   clue:'今回の最低温度と、見分けられる磁化の大きさを確かめよう。',
   challenge:['この図では反磁性の立ち下がりが見えません。超伝導の有無について、どこまで言えますか？',
     '低温まで反磁性が見えないので、この試料は超伝導になりません。',
     '同じ磁場で測定する温度点を増やし、立ち下がりを探します。',
     '測定範囲では確認できません。測定下限より低い温度での転移や検出感度以下の信号は否定できません。']
 },
 mag:{
   facts:'試料とホルダーの信号をどう区別するかを書く。',observation:'何を差し引き、何を基準にそろえたかを書き足した。縦軸の値だけで、超伝導になった割合までは決められへん。',
   model:'低温の磁気応答を超伝導の遮蔽電流で説明する。',
   proposal:'磁場を遮る電流が流れたとすると、試料の形や大きさも効くはず。体積分率を議論するのに足りない情報を書き出した。',
   clue:'値をそろえた図から、元の磁化の大きさは読めるやろか。',
   challenge:['この反磁性から、試料全体が超伝導になったと主張できますか？',
     '低温で反磁性が飽和し、抵抗もゼロになれば、試料全体が超伝導です。',
     '電気抵抗と磁化で転移温度を読み、同じ温度で変化するかを調べます。',
     '反磁場を補正して遮蔽率を求め、比熱にも異常が現れるか確かめます。']
 },
 peak:{
   facts:'磁化のピークを読む条件を記す。',observation:'温度の刻みと磁場を図に書いた。磁化の山のてっぺんをどこまで正確に読めるかも書き込んだ。',
   model:'磁化のピークと抵抗の折れ曲がりを同じ転移で説明する。',
   proposal:'同じ転移なら、磁場を変えたときに二つの温度が一緒に動くはず。ここは次の測定で確かめたい。',
   clue:'二つの測定で、試料と磁場をそろえるところから。',
   challenge:['磁化と抵抗の異常が同じ転移だとする根拠を、どう補いますか？',
     '一つの磁場で温度が測定誤差内に収まれば、同じ転移と判断できます。',
     '別の試料でも磁化のピークを測り、温度と幅が再現するかを調べます。',
     '同じ試料で両方を測り、磁場を変えても誤差内で一致するかを見ます。']
 },
 resist:{
   facts:'抵抗の変化をどこで読んだかを示す。',observation:'曲線に印をつけて、どう読んだかを図の中に書き込んだ。値だけを表にしたときより、転移の幅が気になる。',
   model:'抵抗の低下が試料の一部で先に起きる可能性を考える。',
   proposal:'試料の端から端まで細い経路が一本つながるだけでも、抵抗はゼロになる。その場合、磁化や比熱にはどう見えるかを書いてみた。',
   clue:'電流が通れる経路と、試料全体が占める体積は違う。',
   challenge:['提案した細い超伝導経路と、試料全体の超伝導をどう区別しますか？',
     '電圧端子の位置を変えても抵抗がゼロになるなら、試料全体が超伝導です。',
     '電圧端子の位置を変えて転移の幅やゼロ抵抗になる温度を比較します。',
     '同じ試料でゼロ抵抗と、磁気遮蔽の大きさや比熱の異常を比較します。']
 },
 pressure:{
   facts:'抵抗が残った圧力では、測定した最低温度を示す。',observation:'測定範囲で転移が見えなかったときの書き方を直した。最低温度まで測ったことと、転移温度がゼロというのは違う。',
   model:'限られた圧力範囲で超伝導が現れる理由を考える。',
   proposal:'圧力で超伝導が安定になる領域があるのかもしれない。セルの中の圧力分布でも似た結果にならないか、見分け方を書いた。',
   clue:'低温での圧力と、そのばらつきも押さえておきたい。',
   challenge:['圧力分布が転移の見え方を変えている可能性はどう検証しますか？',
     '加圧する力を一定にすれば、低温でも試料内で圧力は一様とみなせます。',
     '同じ設定圧力で測定点を増やし、転移の始まりと終わりを読み直します。',
     '低温で圧力計の転移幅から分布を見積もり、加圧時と減圧時で比べます。']
 },
 piezoMag:{
   facts:'同じ温度で引張と圧縮を比べる。',
   observation:'荷重ゼロの磁化からどちらへ変化したか、引張と圧縮を分けて書き直した。',
   model:'応力の大きさが磁化の増加分を決めると考える。',
   proposal:'符号を変えても磁化が同じなら、磁化の増加分を応力の絶対値に対して並べてみよう。',
   clue:'印加電圧と試料に伝わる応力を区別しよう。',
   challenge:['磁化が応力の大きさで決まるか、どう確かめますか？',
     '正負で同じ電圧をかければ、試料の応力の大きさも等しくなります。',
     '引張と圧縮で電圧を細かく変え、磁化の変化をそれぞれ記録します。',
     '応力を校正して、同じ温度と応力の絶対値で引張と圧縮を比べます。']
 },
 strain:{
   facts:'歪みの向きと転移温度の読み方を明記する。',observation:'引っ張る側を正と書いた。基準の状態と読み取り方をそろえて、歪みの符号を残したまま図を見直した。',
   model:'歪みの大きさが転移温度を変えると考える。',
   proposal:'引っ張っても縮めても同じ向きに動くのか。歪みの符号を反転しても変わらない成分に注目してみた。',
   clue:'正負を比べる基準は、試料に実際にかかった歪みだ。',
   challenge:['歪みの大きさで転移温度が決まるという仮説は、どう確かめますか？',
     '電圧を正負でそろえたら、歪みの大きさも等しくなると考えます。',
     '引っ張る側で測定点を増やし、歪みと転移温度の関係を調べます。',
     '低温でゼロ点を校正し、等しい引張と圧縮で転移温度を比べます。']
 }
};
argumentsByTopic.fieldpeak={...argumentsByTopic.resist,
 model:'ある磁場で超伝導が強まる可能性を考える。',
 proposal:'磁場をかけた方が超伝導が安定になる領域があるのかもしれない。抵抗の転移幅が変わるだけの場合と区別する方法を考えた。',
 clue:'抵抗の落ち始めと中点は、磁場に対して同じように動くやろか。',
 challenge:['磁場によって超伝導が強まるという解釈を、転移幅の変化とどう区別しますか？',
   '転移幅が変わっても、抵抗の落ち始めが上がれば超伝導は強まります。',
     '抵抗の落ち始めの温度を、磁場の上げ下げで再現できるか確かめます。',
     '同じ試料で落ち始めと中点、転移幅を追い、比熱の異常とも比べます。']};
argumentsByTopic.kink={...argumentsByTopic.peak,
 facts:'抵抗の傾きが変わる温度をどう読んだか示す。',
 observation:'抵抗の折れ曲がりの前後に、直線を当てはめた範囲を書き添えた。どこで傾きが変わるか、これなら説明できる。'};
argumentsByTopic.ac={...argumentsByTopic.mag,
 facts:'交流磁化率の信号と背景を区別する。',observation:'交流磁場の条件を明記して、どこから信号が背景を離れたか指でたどってみた。',
 model:'交流磁場に対する遮蔽と損失を考える。',
 proposal:'電流が流れるときにエネルギーの損失があれば、交流磁化率の虚部にも現れるはず。実部と虚部の対応を議論に加えた。',
 clue:'交流磁場の振幅や周波数を変えたら、損失はどう変わるかな。',
 challenge:['交流磁化率の虚部の信号が、装置の位相のずれで生じた可能性をどう検証しますか？',
   '実部が変化する温度で虚部にピークがあれば、試料の損失と判断します。',
     '同じ設定で繰り返し測定して、虚部のピークの位置と高さを比較します。',
     '基準試料で位相を校正し、周波数や振幅を変えて実部の混入を調べます。']};

// A recheck is performed on the cited trace in the chapter's own week.
// No new acquisition, extra figure, referee roll or change to the source data.
const checks={
 calc:{
   check:'式の極限と計算条件を照らし合わせる。',
   hint:'数値の収束と物理的な妥当性は別々に説明しよう。',
   probe:['計算の精度を上げるだけで模型の妥当性を確認できますか？','十分な桁数が得られれば模型の正しさも示せます。','計算条件を変え、結果の変化を見積もります。','精度の問題と切り分け、既知の極限や独立な手法でも検証します。']
 },
 piezoMag:{
   check:'引張と圧縮で、荷重ゼロからの磁化の変化を比べる。',
   hint:'そろえるのは電圧よりも、試料にかかった応力の大きさだ。',
   probe:['引張と圧縮のデータを平均する前に、何を確認しましたか？',
     '同じ振幅の電圧をかけたので、引張と圧縮の応力は同じとしました。',
     '正負で温度と測定点の数をそろえ、磁化のばらつきを確認しました。',
     '応力のゼロ点を確認し、符号を変えたときの磁化の差を調べました。']
 },
 current:{
   check:'ピークの中心と線幅を別々に読み直す。電流を反転した図があれば重ねて比べる。',
   hint:'線が広がって見えるのか、中心ごと動いたのか。電流の向きにも注目しよう。'
 },
 spectrum:{
   check:'周波数の点を間引いてピークを読み直す。',
   hint:'点を減らすと、小さな分裂は見えにくくなる。二本に分けられないとき、どう書こう。',
   probe:['周波数の刻みを粗くしてピークを読み直したのはなぜですか？',
     '粗い刻みでも一本の場合、元の共鳴線の肩は雑音と判定できるからです。',
     '測定点を減らしたときのピークの高さと背景のばらつきを比較しました。',
     '刻みでピークの判定が変わるかを調べました。小さな分裂は残り得ます。']
 },
 t1:{
   check:'長い待ち時間の点を一部外して再フィットする。',
   hint:'回復の後半を外すと、飽和値をどこまで決められるやろ。',
   probe:['回復曲線の後半を一部外すと、緩和率の見積もりにはどんな影響がありますか？',
     '回復初期の傾きだけで、飽和値と緩和率の両方を独立に決められます。',
     '測定点が減るので、推定した値の誤差がどれだけ増すかを確認します。',
     '飽和値と緩和率の分離が難しくなり、全点の結果や残差を比較します。']
 },
 beamGap:{
   check:'角度の測定点を一つおきに選び、ギャップの最小値を比べる。',
   hint:'ギャップが小さくなる角度を、測定点が飛び越えていないかな。',
   probe:['角度の刻みを変えると、ギャップの最小値はどうなりますか？',
     '測定点を減らすと角度方向の雑音が平均され、最小値は小さくなります。',
     '角度を変える刻み幅ごとに、最大値と最小値の差を記録して比較します。',
     '谷を逃すと過大評価します。谷の付近を細かく測り、分解能も調べます。']
 },
 beamSurface:{
   check:'フェルミ準位付近で強度を足す範囲を狭め、同じ断面で比べる。',
   hint:'広いエネルギー範囲の信号を足すと、近くのバンドも見えてくるかもしれない。',
   probe:['強度を足すエネルギー幅を変えて、何を確かめたのですか？',
     '幅を狭めると装置の分解能も上がり、近いバンドを分離できるはずです。',
     '同じ断面で信号と背景の比を求め、輪郭が見やすくなる幅を調べました。',
     '同じ波数断面で強度の山の位置を比べ、隣のバンドの寄与を調べました。']
 },
 beamSpectrum:{
   check:'エネルギーの刻みを変え、ピークを読み直す。',
   hint:'測定点の間隔とピークの幅が、結果にどう影響するか考えよう。',
   probe:['エネルギーの点を一つおきにしたときも、ピークが近い位置にあれば何が言えますか？',
     '間引いても位置が不変なので、エネルギーの原点のずれも小さいと言えます。',
     'この点数でも山が見えるので、次の実験では測定点を減らす目安になります。',
     '刻みの影響は小さそうです。原点のずれは金のフェルミ端で別に確認します。']
 },
 arpes:{
   check:'波数の範囲を狭めてバンド底を求め直す。',
   hint:'底の近くで成り立つ近似を、どこまで広げて使えるかな。',
   probe:['バンド底を求めるとき、フィット範囲を狭めたのはなぜですか？',
     'フィットに使う点が少ないほど雑音の影響が減り、底を正確に読めるからです。',
     '底に近い位置での曲率を調べて、より広い範囲から得た値と比較するためです。',
     '放物線近似の範囲を変えたときのずれと、観測した移動量を比較するためです。']
 },
 resist:{
   check:'抵抗の読み取り基準を変えて同じ曲線を調べる。',
   hint:'曲線に幅がある。値の読み方で動く分と、物理的に動いた分をどう区別しよう。',
   probe:['抵抗の読み取り基準を変えた検証は、相図を描くときにどう生かせますか？',
     '転移が最も鋭く見える場所を曲線ごとに選び、温度を読み取り相図にします。',
     '全曲線で中点の温度を求め、各点に測定時の温度刻みを添えて相図にします。',
     'すべての曲線に共通の基準を使って、基準を変えても残る傾向を提示します。']
 },
 mag:{
   check:'温度点を間引いて磁気応答の特徴を読み直す。',
   hint:'温度の刻みが変わると、見えていた特徴がどれだけずれるやろ。',
   probe:['温度点を減らしても磁気応答に同じ特徴が見えたら、何が言えますか？',
     '温度点を間引いても同じ特徴が残れば、試料以外の磁気応答は除けています。',
     '粗い温度刻みでも特徴を捉えられるので、次の測定時間を短くできそうです。',
     '温度刻みに対する安定性を示せます。背景や温度計の校正は個別に調べます。']
 },
 xrd:{
   check:'回折角の点を間引いて最強線の位置を読み直す。',
   hint:'一番強い線が残っても、弱い線が残るとは限らない。',
   probe:['最強線の位置を再確認できれば、少量の別相も除外できますか？',
     '最強線の位置が計算どおりで、間引いても動かなければ、単相と判断できます。',
     '最強線以外にも主要な回折線の位置を調べて、計算結果とのずれを確認します。',
     '弱い線が背景に埋もれる可能性があり、積算条件と検出限界の確認が必要です。']
 }
};
checks.ac=checks.mag;
checks.kink={...checks.mag,check:'温度点を間引き、抵抗の折れ曲がりを確かめる。',
 probe:['抵抗の折れ曲がりに対する温度刻みの影響をどう調べましたか？',
   '間引いても同じ位置に折れ曲がりがあれば、その温度が真の転移温度です。',
     '間引いた曲線で折れ曲がりの前後の傾きを求め、温度に対して並べました。',
     '間引く前後で傾きの変化を比べて、刻みより細かい差の解釈を控えました。']};
function verify({data:d,topic,mode,ref,pair,pending,publishedOnly,runs,gapPoints,fromLoss}){
 if(mode==='calc')return '出力と入力条件を照らし合わせた。式を簡単にできる極限を手で追い、どの項が残るかを本文に追記した。';
 const fallback='元の図まで戻って、読み取れる精度を確かめた。条件を変えても同じ結論になるか、今の記録だけでは判断できないところも書き残した。';
 const pts=topic==='beamGap'?gapPoints:d?.points;
 if(!Array.isArray(pts)||pts.length<5||!pts.every(r=>Array.isArray(r)&&r.length>=2&&Number.isFinite(r[0])&&Number.isFinite(r[1])))return fallback;
 const thin=ps=>ps.filter((v,i)=>i%2===0);
 // Keep the text and the graph on the very same scan. A figure can also
 // have an older discovery overlay at a different field or temperature.
 const show=(name,series,xLabel=d.xlabel,yLabel=d.ylabel)=>{
   ref.edition={name,series,xLabel:xLabel||'温度 (K)',yLabel:yLabel||'信号強度 (a.u.)'};
   if(mode==='resist')ref.edition.resistanceCheck=true;
 };
 const thinning=points=>[{label:'全点',points},{label:'1点おき',points:thin(points)}];
 if(topic==='piezoMag'){
   const origin=pts.find(([x])=>x===0)?.[1];
   if(!Number.isFinite(origin))return fallback;
   const branch=side=>pts.filter(([x])=>x*side>=0).map(([x,y])=>[Math.abs(x),y-origin]).sort((a,b)=>a[0]-b[0]);
   const up=branch(1),down=branch(-1);
   const difference=up.flatMap(([x,y])=>{
     const other=down.find(([v])=>x===v);
     return other&&x>0?[Math.abs(y-other[1])]:[];
   });
   if(!difference.length)return fallback;
   show('応力の反転　'+d.temperature+' K',[{label:'引張',points:up},{label:'圧縮',points:down}],'一軸応力の絶対値 |σ| (GPa)','磁化の増加分 ΔM (a.u.)');
   return d.temperature+' Kで同じ大きさの応力をかけた。引張と圧縮での磁化の差は最大で'+Number(Math.max(...difference).toPrecision(3))+'。荷重ゼロの磁化を引いた両方の図を重ねた。';
 }
 if(mode==='spectrum'){
   const scans=(d.scans||d.temperatureScans||d.originalSeries||[]).filter(row=>Number.isFinite(row.temperatureK)&&row.points?.length>=5);
   const scan=(d.sweep43&&scans.find(row=>topic==='current'?row.currentMA===0:row.field===7))||scans.find(row=>row.temperatureK===ref?.temp)||(topic==='split'&&scans.find(row=>row.temperatureK===6))||scans[0];
   const raw=scan?.points||pts;
   if(topic==='current'){
    if(pair){
     const {pos,neg,field,temp,ma,odd}=pair,at=field+' T、'+temp+' K';
     const shape=pair.sweep43?(pos.split?'高周波側のピーク':'ピーク'):'スペクトル全体';
     show('電流反転　'+at,[{label:'+'+ma+' mA',points:pos.scan.points},{label:'−'+ma+' mA',points:neg.scan.points}],'周波数 (MHz)');
     return (pair.additional?'論文の図とは別に、ノートにある測定も使った。':'')+at+'で±'+ma+' mAを比較。正と負の順に中心は'+pos.center.toFixed(4)+'、'+neg.center.toFixed(4)+' MHz。'+shape+'の半値全幅は'+(pos.width*1000).toFixed(1)+'、'+(neg.width*1000).toFixed(1)+' kHz。中心の差の半分は'+odd+' kHz。電流が作る磁場の影響も調べたい。';
    }
    const a=lineShape(scan);
    if(!a)return fallback;
    const condition=d.sweep43?d.field+' T・'+scan.currentMA+' mA':MSpectra.condition(d);
    show('スペクトル　'+condition+'・'+scan.temperatureK+' K',[{label:'測定値',points:raw}],'周波数 (MHz)');
    const next=publishedOnly?'掲載した図には同じ条件で電流を反転した組がない。':pending?'逆向きのスペクトルも測ってある。解析して、同じ温度の線を比べよう。':d.currentMA?'電流を反転したスペクトルも同じ磁場と温度で測ろう。':'次は同じ磁場と温度で正負の電流を流そう。';
    return condition+'、'+scan.temperatureK+' K。中心は'+a.center.toFixed(4)+' MHz、スペクトル全体の半値全幅は'+(a.width*1000).toFixed(1)+' kHz。この一本の測定だけで発熱とシフトは切り分けられない。'+next;
   }
   const count=ps=>AnalysisData.spectrumPeaks(ps).length;
   const a=count(raw),b=count(thin(raw));
   const at=[Number.isFinite(scan?.field??d.field)?(scan?.field??d.field)+' T':'',scan?scan.temperatureK+' K':''].filter(Boolean).join('、');
   show('NMRスペクトル　'+at+(d.currentMA!=null?'、'+d.currentMA+' mA':''),thinning(raw),'周波数 (MHz)');
   const note=a!==b?'刻みで見え方が変わる。どこまで分けて読めたか、図に書いておこう。':
     a===1?'どちらも一本に見える。もっと小さな分裂まで否定はできないな。':a===2?'点を減らしても二本に分けて読めた。':'この条件ではピークを特定できない。';
   return (at?at+'の':'')+'共鳴線。全点で読むとピークは'+a+'本、1点おきでは'+b+'本。'+note;
 }
 if(mode==='t1'){
   const scan=d.recoveryScans?.find(row=>row.temperatureK===ref?.temp)||d.recoveryScans?.[0],raw=scan?.points||pts;
   const field=d.field??d.fieldT;
   const at=[Number.isFinite(field)?field+' T':'',Number.isFinite(scan?.temperatureK)?scan.temperatureK+' K':''].filter(Boolean).join('、');
   show('磁化回復曲線'+(at?'　'+at:''),
     [{label:'全点',points:raw},{label:'最後の3点を除く',points:raw.slice(0,-3)}],'回復時間 (s)','磁化 (a.u.)');
   const a=AnalysisData.recoveryFit(raw),b=AnalysisData.recoveryFit(raw.slice(0,-3));
   if(!a||!b)return '長い待ち時間の3点を外してみた。フィットが安定しない。どこまで回復したかを見届けるのが大事やな。';
   return (at?at+'での':'')+'1/T₁は全点で'+a.rate.toPrecision(3)+' s⁻¹。最後の3点を外すと'+b.rate.toPrecision(3)+' s⁻¹。飽和値も一緒に見比べた。';
 }
 if(topic==='beamGap'){
   const series=thinning(pts);
   const [all,sparse]=series.map(({points})=>Math.min(...points.map(([,v])=>v)));
   show('超伝導ギャップの角度依存性　'+d.temperature+' K',series,'フェルミ面上の角度 φ (°)','|Δ| (meV)');
   return 'ギャップの最小値は全点で'+all.toFixed(1)+' meV、1点おきで'+sparse.toFixed(1)+' meV。'+
     (sparse-all>1?'刻みを粗くすると、ギャップが小さくなる方向を見落とすんだ。':'今回の間引き方では最小値はほとんど変わらなかった。測定点の間でどこまで変わるかも確かめたい。');
 }
 if(topic==='beamSurface'){
   const maps=[MBands.surface(runs),MBands.surface(runs,true)];
   if(maps.some(m=>!m))return fallback;
   const cut=MBands.surfaceCut(d.material44);
   const series=maps.map(({x,y,z},i)=>{
     const row=z[y.indexOf(cut.ky)];
     return {label:i?'±2 meV':'±6 meV',points:x.map((kx,j)=>[kx,row[j]])};
   });
   show('フェルミ面マップの断面　'+d.temperature+' K・'+cut.label,series,'kₓ (Å⁻¹)','規格化強度');
   return '同じ3方位のデータで、フェルミ準位から±6 meVと±2 meVの信号をそれぞれ足した。各マップの最大値を1にそろえ、元の図に示した'+cut.label+'の断面で山の位置を比べた。';
 }
 if(topic==='beamSpectrum'){
   if(!d.edc?.length)return fallback;
   const full=MBands.feature(d),limited=MBands.feature({...d,edc:thin(d.edc)});
   if(!full||!limited)return fallback;
   show(d.direction+'・'+d.temperature+' K・'+d.angle+'°',thinning(d.edc),'E − EF (meV)','信号強度 (a.u.)');
   return '放出角を'+d.angle+'°にそろえた。最も強いピークは全点で'+full.y.toFixed(1)+' meV、1点おきで'+limited.y.toFixed(1)+' meVだった。エネルギーの刻みによる違いを考察に添えた。';
 }
 if(mode==='arpes'){
   const pair=MArpes.bottomCheck(pts);
   show(d.title||'バンド分散',[{label:'全範囲',points:pts},...(pair?[{label:'両端を除いた範囲',points:pair.inner}]:[])],'波数 (Å⁻¹)','E − EF (meV)');
   return pair?'全範囲で求めたバンド底は'+pair.full.toFixed(2)+' meV。両端を外すと'+pair.limited.toFixed(2)+' meV。この差も考察に添えた。':'波数の範囲を狭めると、底の位置を十分に決められない。この範囲で言えることを絞ろう。';
 }
 if(mode==='resist'&&topic!=='kink'){
   const points=pts.slice().sort((a,b)=>a[0]-b[0]);
   const crossing=r=>{
     const i=points.findIndex((v,j)=>j&&v[1]>=r&&points[j-1][1]<r);
     if(i<1)return;
     const [x,y]=points[i-1],[u,v]=points[i];
     return x+(u-x)*(r-y)/(v-y);
   };
   const [lo,hi]=[.25,.75].map(crossing);
   const levels=[.25,.75].map(r=>({label:'基準 '+r,points:[[points[0][0],r],[points.at(-1)[0],r]]}));
   show(d.title||'電気抵抗の読み取り',[{label:'測定値',points},...levels],'温度 (K)','規格化抵抗');
   if(lo!=null&&hi!=null&&hi>=lo)return '規格化抵抗を0.25で読むと'+lo.toFixed(2)+' K、0.75で読むと'+hi.toFixed(2)+' K。読み方で変わる分も、図の脇に書いた。';
   return '最低温度は'+points[0][0]+' K。規格化抵抗が0.75から0.25まで下がる区間を確認できない。無理に転移幅を決めず、測った範囲を明記した。';
 }
 show((d.title||'測定点の比較')+(fromLoss?'　実部 χ′':''),thinning(pts));
 const peak=ps=>ps.reduce((a,b)=>a[1]>=b[1]?a:b)[0];
 const position=ps=>{
   if(mode==='xrd'||topic==='peak')return peak(ps);
   const slopes=ps.slice(1).map(([x,y],i)=>[(ps[i][0]+x)/2,(y-ps[i][1])/(x-ps[i][0])]);
   if(topic==='kink')return peak(slopes.slice(1).map(([x,y],i)=>[(x+slopes[i][0])/2,Math.abs(y-slopes[i][1])]));
   return peak(slopes.map(([x,y])=>[x,Math.abs(y)]));
 };
 const xrd=mode==='xrd',unit=xrd?'°':' K';
 const name=xrd?'最強線の角度':topic==='peak'?'磁化のピーク':topic==='kink'?'隣り合う区間で傾きの差が最大になる温度':'傾きの絶対値が最大になる温度';
 const reading=(fromLoss?'同じ測定の実部 χ′ を読み直した。':'')+name+'は全点で'+position(pts).toFixed(2)+unit+'、1点おきで'+position(thin(pts)).toFixed(2)+unit+'。';
 if(!publishedOnly&&(ref.sourceIndices||fromLoss)&&d.noTransition&&(topic==='mag'||topic==='ac'))
   return reading+'反磁性の立ち下がりは確認できなかった。傾きだけでは転移温度を決められない。';
 return reading+'点の取り方でどこまで変わるか、両方の値を載せた。';
}

function rehearsal(m,t){
 if(t.retry&&t.hadQuestion&&t.addedQuestion)return t.lastHearing?.remeasured?
   '測り直す前と後の値を並べて、差をどう受け止めたか説明しよう。':
   '前回、丸で囲んだ点について聞かれた。どの条件で測ったか、その一点からどこまで言えるかを説明しよう。';
 const focus=discussion(m,t);
 if(focus.mode==='calc'){
   const exp=focus.ref?.edition?.thRows?.find(d=>d.experiment);
   if(exp?.ok===false&&focus.ref.inquiry&&!t.retry)return '共同研究先と話した「'+focus.ref.inquiry.spot+'」のことだ。'+focus.ref.inquiry.lens+'をどう調べるか、図を指しながら説明してみよう。';
   if(exp?.ok===false&&!t.retry)return '予言と違う結果も大事な手がかりだ。合ったところと、模型を見直すきっかけになったところを分けて話そう。';
   if(t.retry&&t.hadQuestion)return '前回の答えから、次にどんな条件で確かめるかまで考えておこう。';
   const f=m.projects[focus.ref?.project]?.figs[focus.ref?.index];
   if(f?.observation&&t.approach==='facts')return '図を作った日のメモを読み返した。「'+f.observation+'」ここから確かに言えるのはどこまでだろう。';
   return t.approach==='model'?focus.clue:focus.hint;
 }
 if(t.retry&&t.hadQuestion){
   const checks={
     current:'電流の向きが変わると、試料の周りの磁場はどう変わるやろ。',
     split:'線が太いとき、一本の線と二本の線ではどこに違いが出るかな。',
     beamGap:'測定で見分けられる最小のギャップを見積もっておこう。',
     piezoMag:'荷重を戻したときに、試料の形も元に戻っているかな。',
     pressure:'室温で決めた荷重から、低温での圧力がわかるかな。',
     kink:'電気抵抗の変化と磁気転移を結びつける根拠を考えよう。',
     t1:'フィットのずれが雑音に比べてどのくらい大きいか、図を見直そう。',
     arpes:'温度を変えたとき、エネルギーの原点はどこに取ったかな。',
     xrd:'同じ結晶でも置く向きで回折線の強さが変わることがある。',
     mag:'試料の大きさや形もノートに書いておいたはずや。'
   };
   const {topic,mode}=focus;
   return checks[topic==='strain'?'piezoMag':topic]||checks[mode==='ac'?'mag':mode==='spectrum'?'split':mode]||
     '電流の通り道と試料全体の性質を分けて考えよう。';
 }
 if(focus.topic==='current'&&focus.pair?.sweep43)return '同じ温度で電流を反転したときのスペクトルを重ねよう。中心の移動と線幅の変化を区別して話せる。';
 if(focus.topic==='current')return focus.pair?'電流を反転した二枚の図を重ねよう。中心の移動と線幅の変化を分けて話せる。':focus.pending?'反転測定は済んだ。まだ解析していない分を、確かめた結果と混同しないようにしよう。':'同じ条件で正負を比べた図はまだない。測ったことと、次に確かめたいことを分けて話そう。';
 if(t.approach==='model')return focus.clue;
 if(t.approach==='check')return focus.hint;
 if(focus.topic==='beamGap')return 'フェルミ面のどこを出発点にして、どちら向きに角度を測ったか、図で示そう。';
 if(focus.topic==='beamSurface')return '分散を測った線と、フェルミ準位付近で角度を掃引した範囲はどう違うかな。';
 if(focus.topic==='split')return '二本に分けて読めた温度と、分裂そのものが始まる温度は分けて話そう。';
 if(focus.topic==='kink')return '折れ曲がりの前後で、どの範囲の傾きを比べたか話そう。';
 if(focus.topic==='pressure')return '最後に測れた温度を、相図の点と混同しないようにしよう。';
 const notes={
   arpes:'光電子の出やすさは偏光やエネルギーでも変わる。強度の薄いところをどう説明しよう。',
   t1:'フィットの式は本当に合ってる？　残差のグラフで、ずれに規則性がないか確かめられる。',
   spectrum:'共鳴周波数は外部磁場でも変わる。シフトを出す前に、基準をどう取ったか話そう。',
   xrd:'回折の弱いピークは背景に紛れる。見えなかったものをどこまで議論できるかな。',
   mag:'試料を支えるものにも磁気応答がある。どこまでが試料の信号か、切り分け方を説明しよう。',
   resist:'幅のある転移は、読み取る位置で温度が違う。相図の一点をどう決めたかが大切だ。'
 };
 const key=focus.mode;
 return notes[key==='nmr'?'spectrum':key==='ac'?'mag':key]||notes.resist;
}
// The second committee asks how to distinguish two possible explanations.
// Each question can be answered from the topic even if the first chapter
// concentrated on observations rather than a model.
function followup(topic,mode){
 if(topic==='current')return [
   '電流を反転すると符号が変わるシフトは、すべて試料固有の応答でしょうか？',
   '正負の差なら、発熱も電流が作る磁場も消えるので、試料の応答だけが残ります。',
   '通電していないときの線幅を温度ごとに測り、発熱による広がりを見積もります。',
   '電流が作る磁場も反転します。電流の経路を変えて、磁場の寄与を切り分けます。'];
 if(topic==='split'||mode==='spectrum')return [
   '冷やすと共鳴線が太くなりました。二本に分裂したと判断するには何が要りますか？',
   '高温の線幅を低温の線幅から引き、差を二つのピークの間隔とします。',
   '同じ磁場で温度点を増やし、線幅が増え始める温度を詳しく調べます。',
   '一本と二本のモデルの残差を比べ、装置の分解能や磁場分布も見ます。'];
 if(mode==='t1')return [
   '回復曲線のフィットが測定点とわずかにずれました。緩和成分を増やすべきでしょうか？',
   '成分を一つ増やし残差の二乗和が減れば、新しい緩和成分があると判断します。',
   '同じ時間範囲で積算を増やして、同様のずれが繰り返し現れるかを確認します。',
   '残差の偏りと雑音を比べ、測定範囲を変えても二成分を識別できるか調べます。'];
 if(topic==='beamGap')return [
   'ギャップが最も小さい角度で、ノードの有無をどう確かめますか？',
   'スペクトルのピークが重なった角度を、ギャップがゼロになる角度とします。',
   'その角度で積算時間を長くして、ピークの強度がどの程度変わるか調べます。',
   '周囲の角度を細かく測り、分解能から見逃し得るギャップの上限を示します。'];
 if(mode==='arpes')return [
   '温度を変えるとピークが動きました。試料の変化と装置のずれをどう見分けますか？',
   '同じ分析器で測れば、エネルギーの基準は変わらず、移動量は試料由来です。',
   '各温度で積算時間をそろえ、ピーク中心がどれだけ正確に決まるか調べます。',
   '各温度で金のフェルミ端を測って、同じ波数で基準からのずれを比較します。'];
 if(topic==='piezoMag'||topic==='strain')return [
   '試料を伸ばしてから戻したところ、信号が元に戻りませんでした。まず何を調べますか？',
   '電圧がゼロに戻れば、荷重もゼロなので、信号は試料の履歴と考えます。',
   '往復の測定回数を増やして、電圧を戻したときの信号を毎回記録します。',
   '実際の'+(topic==='piezoMag'?'応力':'歪み')+'と温度を往復で照合し、装置の履歴と試料の応答を分けます。'];
 if(mode==='xrd')return [
   '別の結晶で弱い回折線が増えました。別相の量の違いでしょうか？',
   '最強回折線で規格化すれば配向の違いも消えるので、別相が増えたと言えます。',
   '同じ試料で積算時間を延ばし、弱い線が背景より有意に大きいかを確かめます。',
   '配向の影響を抑えて測り直し、別相に対応する複数の回折線の強度を比べます。'];
 if(mode==='mag'||mode==='ac')return [
   '別の試料で磁気応答の大きさが違いました。試料固有の違いをどう検証しますか？',
   '温度と磁場が一致していれば、信号の差をそのまま物質の違いといえます。',
   '同じ温度と磁場で測定を繰り返し、試料ごとに測定値のばらつきをみます。',
   '背景を差し引き、試料の体積や形状を考慮しても差が残るかを確かめます。'];
 if(topic==='pressure')return [
   '加圧と減圧で転移温度が違うか確かめるには、何をそろえますか？',
   '室温で同じ荷重をかけているので、低温での圧力も同じとして比較できます。',
   '荷重ごとに温度点を増やし、転移の幅と中点の読み取り誤差を見積もります。',
   '加圧時と減圧時に低温で実際の圧力を校正し、圧力分布も含めて比較します。'];
 if(topic==='kink')return [
   '抵抗の折れ曲がりが同じ磁気転移に由来するか、どんな測定で調べますか？',
   'ゼロ磁場の抵抗と有限磁場の磁化で異常の温度が近ければ、同じ転移です。',
   '別の試料で抵抗の温度変化を測り、折れ曲がりの有無と温度を記録します。',
   '同一試料で磁場をそろえて、抵抗と磁化の異常が一緒に動くかを追います。'];
 return [
   '電気抵抗がゼロになった温度で、試料のどこまでが超伝導になっていますか？',
   '複数の電圧端子で抵抗がゼロになれば、全体が超伝導になったと判断します。',
   '電圧端子の配置を変えて、ゼロ抵抗になる温度に差が出るのかを確かめます。',
   '一部の経路でもゼロになります。磁気遮蔽や比熱の異常と照らし合わせます。'];
}
// In the theory route, ask about the figure frozen at filing, even if
// the player has since switched projects or received another lab report.
// Each row follows the usual unsupported / partial / justified scoring.
const theoryPlots={
 bandP:['バンド幅が小さくなれば、必ず転移温度も上がりますか？','バンドが狭いほど対形成も強くなり、転移温度が上がります。','幅が最小の圧力と、転移温度が最大の圧力を比べます。','状態密度と対形成相互作用の両方の圧力変化を調べます。'],
 dosP:['圧力で状態密度が増えたのは、必ずバンドが狭まったためですか？','状態密度の増加率から、バンド幅の減少率を直接求めます。','圧力刻みを小さくして、状態密度が最大になる位置を絞ります。','充填率を固定した計算です。一般にはバンド端の移動も効きます。'],
 spinFS:['スピンが波数ごとに偏って見えます。平衡状態で磁化が残りますか？','各波数でスピンが分裂していれば、試料全体にも磁化が残ります。','フェルミ面の片側で、スピンの向きと大きさを調べます。','時間反転対称なら、逆向きの波数どうしで相殺されます。'],
 current:['電流を反転したとき、磁化のどの成分を取り出せますか？','反転前後の平均を取れば、電流に比例する成分が残ります。','反転前後で磁化の絶対値を比べ、大きさの違いを調べます。','差の半分が奇成分です。比例するかは電流値を変えて調べます。'],
 quadrupole:['隣のサイトで四極子が逆向きなら、一様な応答だけで検出できますか？','四極子の大きさを足せば一様応答に現れます。','各サイトの四極子の大きさを温度ごとに比べます。','打ち消し合うため、交替する成分への応答を調べます。'],
 scPhase:['相境界の折れ曲がりだけで、二つの超伝導相を区別できますか？','低温側での傾きの変化を、相の切り替わりと判定します。','折れ曲がりの前後で測定点を増やし、傾きを求めます。','超伝導相の内側にも熱力学的な相境界を探します。'],
 ground:['二つのエネルギーが交わる点では、何が言えますか？','交点では二つの秩序が同じ場所に共存しています。','二つの候補が縮退するので、交点の位置を精密に求めます。','二候補の優劣が入れ替わり、別の相の可能性も残ります。'],
 chi:['磁化率の温度変化だけで、秩序の周期は分かりますか？','磁化率が最大になる温度から、秩序の空間周期を求めます。','温度刻みを細かくして、磁化率の異常が出る位置を絞ります。','一様応答では決まりません。構造因子の波数依存性を見ます。'],
 mag:['磁化の段差を相転移と呼ぶには何を確かめますか？','傾きが最大になる磁場を求め、そこを相転移点とします。','段差の近くで磁場の刻みを細かくし、その幅を測ります。','系の大きさを変え、自由エネルギーの特異性を調べます。'],
 sq:['散乱のピーク位置が分かれば、スピンの向きも決まりますか？','ピークの波数ベクトルをスピンの向きと見なします。','波数の刻みを細かくし、ピーク位置を精密に決めます。','位置は周期を、複数の反射の強度は向きを制約します。'],
 spin:['励起の山が二つあります。二種類の秩序があるのでしょうか？','二つの山のエネルギー差から、二つの秩序の安定性を比べます。','エネルギーの刻みを細かくして、二つのピークの幅を比べます。','一つの相でも複数の励起があり得ます。波数依存性を追います。'],
 texture:['スピンの成分が周期的に変われば、らせん構造ですか？','正弦波の周期から、らせんの回転方向も決まります。','山の間隔を測り、磁気構造の周期を見積もります。','振幅変調と区別するため、直交成分の位相差を調べます。'],
 angular:['フェルミ面上のギャップの大きさから、符号も読めますか？','最小値を通過するたびに、ギャップの符号が変わります。','最小値の近くで波数を細かく刻み、節があるか調べます。','絶対値から符号は読めません。対振幅の相対位相を調べます。'],
 dosSC:['低エネルギーに残った状態は、すべてギャップの節によるものですか？','ゼロ付近の状態密度を、節のある領域の広さに換算します。','低エネルギー側の刻みを細かくして、状態密度の傾きを測ります。','計算上の幅を小さくし、最小ギャップの値とも照合します。'],
 heat:['電子比熱だけでギャップの対称性まで決められますか？','転移点での比熱の跳びと常伝導の比熱の比から決めます。','低温での温度依存性を複数の関数で当てはめて比べます。','励起の候補は絞れます。位相に敏感な検証も必要です。'],
 knight:['シフトの変化をスピン磁化率の変化に換算するには？','転移前後のシフトの変化率を、スピン磁化率の変化率とします。','同じ磁場と結晶方位を選び、転移前後のシフトの差を求めます。','軌道項と反磁性を評価し、超微細結合を使って換算します。'],
 t1:['低温の緩和率のべきだけで、ギャップの節を断定できますか？','低温の傾きが理論のべきと合えば、節の方向も特定できます。','当てはめる温度範囲を変え、同じべきが得られるか調べます。','微小ギャップや散乱も考慮し、比熱と併せて検証します。'],
 band:['この経路上の分散だけで、フェルミ面全体を決められますか？','対称点を結ぶ経路の交点を、最短距離で結んで復元します。','表示した経路上の波数点を増やし、交点の位置を絞ります。','経路外のポケットもあり得るため、波数全域を調べます。'],
 fs:['フェルミ面の輪郭だけで、電子型か正孔型か分かりますか？','輪郭が閉じていれば、その内側を電子の占有領域とします。','各ポケットの形を分類し、囲まれた領域の面積を比べます。','輪郭の両側で分散を調べ、どちらが占有側かを確かめます。'],
 dos:['状態密度の山がどの波数から来たか、どう調べますか？','最も高い山は、波数がゼロの状態から来ると考えます。','エネルギー分解能を変え、山の位置と幅を求めます。','そのエネルギーの状態を波数別に分け、緩い分散を探します。'],
 berry:['ベリー曲率の鋭い山だけでトポロジカル相だと言えますか？','最も鋭い山の符号を調べ、相のトポロジーを決めます。','山の近くの波数点を増やし、曲率の符号を確認します。','他の領域も含め、対称性に応じた不変量を求めます。'],
 topPhase:['ギャップが閉じたら、必ず相のトポロジーは変わりますか？','ギャップが閉じた点を指数が反転する境界と見なします。','境界近くを細かく調べて、最小ギャップを求めます。','ギャップが開いた両側で不変量を計算して比べます。'],
 index:['ギャップが閉じる境界にどの指数を割り当てますか？','境界の両側で得た指数を平均して、その点の指数とします。','境界に向かって、両側のギャップの閉じ方を比べます。','占有帯を分離できない点では定義せず、両側の指数を比べます。'],
 nqr:['NQRの分裂から秩序の種類まで分かりますか？','分裂した二本の強度が等しければ、四極子秩序と判断します。','転移の前後で分裂幅を読み、各ピークの積分強度を比べます。','電場勾配と内部磁場の効果を分け、サイト対称性と照合します。'],
 order:['秩序変数が跳んでいます。一次転移をどう確認しましたか？','隣の温度点との差が誤差より十分大きければ一次転移です。','温度の刻みを小さくして、秩序変数の跳びが残るか調べます。','自由エネルギーの二つの極小が入れ替わるか確かめます。'],
 multi:['四極子感受率が大きいと、静的な秩序もありますか？','四極子感受率のピークの高さを秩序変数に換算します。','山の近くで温度点を増やし、ピークの高さと幅を追います。','外場をゼロにしても自発的な四極子秩序が残るか見ます。'],
 cp:['比熱の異常だけから、何が秩序化したか分かりますか？','比熱の山の高さから、秩序変数の対称性を特定します。','格子の寄与を差し引き、異常が現れる温度を求めます。','熱力学的異常は分かります。対称性は局所応答で絞ります。'],
 stability:['エネルギーが最小の格子で、合成できると結論できますか？','格子体積を変えて極小が得られれば、合成可能と判断します。','最小値の付近で格子体積を細かく変え、曲率を調べます。','競合相への分解や格子振動に対しても安定か調べます。'],
 tc:['転移温度の計算値を、新物質の予言としてどう示しますか？','最も高い計算値を、そのまま合成試料の転移温度とします。','組成の刻みを細かくして、最高の転移温度を探します。','相互作用の不確かさを含む予測幅と合成条件を示します。'],
 upperCritical:['上部臨界磁場の曲線だけで、超伝導を壊す機構は決まりますか？','低温で曲線が飽和するならパウリ効果が原因と判断します。','転移温度付近の傾きを求め、低温側へ外挿します。','軌道効果とスピンの効果を分け、磁場の方位依存性を比べます。'],
 shiftJ:['電流とともに符号が変わるシフトはすべて試料固有ですか？','正負の差で、電流がつくる自己磁場の成分が消えます。','電流を流さないときのシフトの温度依存性を調べます。','自己磁場も反転するため、電流経路を変えて分離します。'],
 angularM:['シフトの角度依存性を結晶の対称性と結びつけるには？','最大値を取る角度を、そのまま結晶軸の方向とします。','最大と最小になる角度を、測定点を増やして求めます。','結晶軸を基準に、対称操作と電流反転で成分を分けます。'],
 edc:['光電子強度の山の幅をそのまま寿命に換算できますか？','ピークの半値幅の逆数から直接、準粒子寿命を求めます。','背景の取り方を変え、ピーク幅への影響を見積もります。','装置分解能とフェルミ分布を含めて固有の幅を求めます。'],
 excitation:['この山は超伝導に伴う共鳴モードでしょうか？','低温で鋭くなれば、超伝導に伴う共鳴と判定します。','計算精度を変えて山の位置と幅の変化を追います。','転移前後を比べ、波数と連続励起の下端との関係を見ます。'],
 pt:['二つの相が重なって見える領域は微視的な共存ですか？','相境界の交点から、同じ場所での共存が分かります。','圧力の刻みを細かくして、二つの境界の位置を絞ります。','相分離と区別するため、同じ場所の磁性と超伝導を調べます。'],
 tcP:['転移温度の山が生じる原因を、圧力依存性だけで決められますか？','最適圧力と磁気転移が消える圧力の一致から機構を決めます。','山の付近で圧力点を増やし、最大になる圧力を決めます。','圧力で変わる各量を別々に振り、山を生む要因を調べます。']
};
// One distinct second line of inquiry per project. A re-exam continues
// the original topic, rather than testing the same answer a second time.
const theoryMechanisms={
 orders:['磁気秩序の候補を絞るには、どんな実験を提案しますか？','候補ごとに転移温度を求め、一番実験に近い秩序を選びます。','各候補で磁化率の温度依存性を求め、測定結果と比べます。','候補で差の出る反射を選び、回折で波数と相対強度を比べます。'],
 gap:['節のあるギャップと、極小の深いギャップをどう区別しますか？','転移温度が実験値と一致した模型のギャップ構造を採用します。','転移直下の比熱を計算し、跳びの大きさを比べます。','極小に対応する温度より下で、比熱と緩和率を比べます。'],
 topology:['表面に見えたバンドは、必ずトポロジカルな表面状態ですか？','表面に局在したバンドがフェルミ準位を横切るかで決めます。','各層の波動関数の重みを比較し、表面への局在を調べます。','バルクの不変量と、表面バンドがどのバルクの帯を結ぶかを調べます。'],
 multipole:['磁化率に目立つ異常がなければ、秩序はないのでしょうか？','一様磁化率が滑らかなら、四極子秩序も除外できます。','転移近くの温度点を増やして、磁化率の微小な異常を探します。','電気四極子秩序はあり得ます。比熱と電場勾配も調べます。'],
 predict:['合成した候補がバルクの超伝導体だと、どう確かめますか？','ゼロ抵抗が再現すれば、試料全体の超伝導と判定します。','電圧端子の位置を変え、別の経路でもゼロ抵抗を調べます。','相純度を調べ、磁気遮蔽と比熱異常も確認します。'],
 highTc:['50 Kという転移温度を再現すれば、対形成機構は決まりますか？','50 Kに最も近い転移温度を与える機構を一つ選びます。','相互作用の強さを少しずつ振り、転移温度の変化を追います。','同じ模型でギャップ構造と緩和率も説明できるか確かめます。'],
 response:['通電による発熱と、電流に比例する信号をどう分けますか？','電流の向きを交互に切り替え、平均して発熱を相殺します。','通電前後の温度を記録し、電流の大きさごとに比べます。','温度を監視し、正負電流の差を取り、自己磁場も評価します。'],
 photo:['計算したバンドが光電子測定で見えないときは、どう調べますか？','信号が見えない領域のバンドを模型から外し、再計算します。','同じ偏光で測定時間を延ばし、弱いピークを探してもらいます。','偏光や光子エネルギーを変えて、分散が現れるかを調べます。'],
 state:['超伝導ギャップが符号反転する可能性をどう検証しますか？','比熱の跳びの大きさから、ギャップが反転する領域を決めます。','フェルミ面上でギャップの絶対値が極小になる位置を調べます。','符号の異なる模型でスピン応答を求め、散乱実験と比べます。'],
 compound:['置換で超伝導が弱まるのは、電子数が変わるためですか？','置換量をキャリア数に換算し、変化を電子数だけに帰します。','置換量の刻みを細かくして、転移温度の下がり方を追います。','充填率と散乱率を独立に変え、残留抵抗とも照合します。'],
 pressSC:['磁気秩序が消える近くで超伝導が強まれば、磁気ゆらぎが原因ですか？','磁性が消える圧力と転移温度の山が一致すれば確定できます。','両方の転移温度を細かい圧力刻みで追い、位置を比べます。','磁気ゆらぎと状態密度を別々に変え、影響を調べます。']
};
const theoryChecks=[
 ['手計算で省略した項の影響は、どう見積もりますか？','式が閉じているので、落とした高次項は結果に影響しません。','元の式のまま相互作用を少しずつ変え、図を描き直します。','次の次数の項を戻し、結論が変わらない範囲を調べます。'],
 ['平均場の結果が安定な解に対応するか、どう確かめますか？','自己無撞着に収束した解を安定な状態と見なします。','同じ初期値で収束条件を厳しくし、値が変わらないか調べます。','異なる初期値から得た解の自由エネルギーを比較します。'],
 ['小さな系の厳密解から、巨視的な系の振る舞いをどう推定しますか？','厳密に求めた基底状態の値を、そのまま巨視的な系に適用します。','同じ格子のまま相互作用の刻みを細かくし、変化を追います。','格子の大きさと境界条件を変え、有限サイズの影響を見積もります。'],
 ['第一原理計算の精度を上げたとき、どの点を検証しますか？','全エネルギーの収束から、図の物理量の精度も判定します。','波数点を増やして、全エネルギーの変化量を確認します。','波数点と基底を別々に増やし、対象の量の収束を追います。']
];
const theoryMismatch={
 orders:['励起の山は合ったのに、回折ピークがずれたのはなぜですか？','励起が合えば、回折のずれは強度の規格化で解消できます。','波数の刻みを細かくし、回折ピークの位置を求め直します。','励起エネルギーだけでは周期は決まらず、競合も調べます。'],
 gap:['比熱に跳びがあっても、低温の緩和率が予想と違うのはなぜでしょう？','比熱の跳びで節の構造が決まるので、緩和率の差は誤差です。','比熱から転移温度を読み直し、温度軸をそろえて比べます。','跳びは転移の証拠です。低温の励起に効く節や散乱を調べます。'],
 topology:['予想した分散を確認できなかったら、トポロジカル相は除外できますか？','予測した経路で分散が見えないので、通常相と判断します。','同じ経路で波数点を増やして、分散が見えるか調べます。','表面方位や光電子強度を確認し、バルクの不変量も調べます。'],
 multipole:['比熱に山があり、NQRの分裂は見えません。四極子秩序をどう検証しますか？','線が一本のままなら、四極子秩序の可能性は除外できます。','比熱のピーク温度を絞り、その前後のスペクトルを比べます。','電場勾配から分裂幅を求め、実験の線幅と比べます。'],
 predict:['予言した超伝導が確認できませんでした。最初に何を調べますか？','一つの試料で転移がないので、候補物質を探索から外します。','同じ模型で組成を細かく刻み、最高の転移温度を求め直します。','実際の相と組成、到達温度が予言を試せる条件か調べます。']
};
// Shared plot names need not describe the same band or tuning variable.
function theoryPlotQuestion(key,output){
 if(key==='state'&&output==='dosSC')return [
   'このバンドにギャップがあるのに、試料全体の電子比熱に低温の寄与が残るのはなぜですか？',
   '低温で電子比熱が残るので、このバンドのギャップには必ず節があります。',
   '最低温度付近で電子比熱を温度で割り、残っている寄与の大きさを見積もります。',
   '図は一つのバンドだけです。常伝導のままの別のバンドも電子比熱に寄与します。'];
 if(key==='compound'&&output==='afsc'){
   const [prompt,unsupported,,supported]=theoryPlots.pt;
   return [prompt,unsupported,'置換量を細かく変えて、二つの境界の位置を絞ります。',supported];
 }
 if(key==='compound'&&output==='tc')return [
   'この結晶の転移温度を計算と実験で比べるとき、何をそろえますか？',
   '転移温度が最も高い点をそれぞれ選び、一致すれば模型は正しいと判断します。',
   '置換量の刻みを細かくして、転移温度が最も高くなる組成を調べます。',
   '実際の結晶の組成で計算し、置換量に対する転移温度の変化も比べます。'];
 return theoryPlots[({gap:'angular',dynamic:'excitation'})[output]||output];
}
function theoryQuestion(m,t,ref){
 const p=m.projects[ref?.project],f=p?.figs[ref?.index];
 if(!f||p.kind!=='theory'||!Object.hasOwn(theoryMechanisms,p.key))return;
 const exp=ref.edition?.thRows?.find(d=>d.experiment);
 const mechanism=theoryMechanisms[p.key];
 const plot=theoryPlotQuestion(p.key,f.output)||mechanism;
 const check=theoryChecks[f.method]||theoryChecks[1];
 const note=exp?.ok===false&&!exp.recheck&&ref.inquiry;
 const mismatch=note?
   [note.result?'「'+note.spot+'」を検証して何が分かりましたか？':'考察では「'+note.spot+'」に注目しましたね。'+note.lens+'の影響をどう検証しますか？',
    '今回の結果だけで予言が誤りだと結論します。','測定の回数を増やして、計算との差をもう一度見積もります。',note.result||note.plan]:
   exp?.ok===false&&!exp.recheck&&theoryMismatch[p.key];
 const retry=t.retry&&t.hadQuestion;
 const primary=mismatch||(t.approach==='model'?mechanism:t.approach==='check'?check:plot);
 const [prompt,...answers]=retry?(primary===mechanism?(plot===mechanism?check:plot):mechanism):primary;
 const name=f.specialName||TheoryData.plotTitle(f);
 const lead=retry?'前回の「'+name+'」に戻りましょう。':exp?'「'+name+'」の実験値と計算を重ねましたね。':
    t.approach==='check'?'「'+name+'」の検算について伺います。':t.approach==='model'?'「'+name+'」を説明する模型を提案しましたね。':'「'+name+'」の図を見てください。';
 return [lead+prompt,...answers];
}
function question(m,t){
 if(t.addedQuestion)return t.addedQuestion;
 const {mode,topic,challenge,probe,pair,data,pending,ref}=discussion(m,t);
 if(mode==='calc'){
   const tailored=theoryQuestion(m,t,ref);
   if(tailored)return tailored;
   if(t.retry&&t.hadQuestion)return ['二つの手法から異なる結果が出たら、何を調べますか？','高精度と書かれた手法を採用します。','双方で同じ物理量をグラフにし、差を示します。','共通に解ける極限で検算し、近似と数値誤差の影響を分離します。'];
   return t.approach==='model'?challenge:t.approach==='check'?probe:[
    '計算した範囲からどこまで一般的な結論が言えますか？','一度特徴が現れたら、どのパラメータでも同じと考えます。','代表的なパラメータを表にして傾向を示します。','仮定と探索範囲を示し、未検証の領域には外挿しません。'];
 }
 if(t.retry&&t.hadQuestion)return followup(topic,mode);
 if(topic==='current'){
   if(pair)return [
    (pair.additional?'論文に使った測定に加えて、実験ノートでは':'')+pair.field+' T、'+pair.temp+' Kで±'+pair.ma+' mAを比べましたね。ジュール発熱の影響をどう見積もりましたか？',
    '正負の差の半分は'+pair.odd+' kHzです。この値こそ電流の向きに依存しない発熱の寄与です。',
    '中心の差の半分は'+pair.odd+' kHzでした。次は、線幅と無通電時の温度変化も比べてみます。',
    '差の半分の'+pair.odd+' kHzは奇成分です。共通の発熱は消えますが、自己磁場も含み得ます。'
   ];
   if(pending)return [
    '電流を反転した測定の解析はどこまで進みましたか？　ジュール発熱の影響はどう確かめますか？',
    '反転測定を終え、電流の大きさはそろっているので、解析前でも発熱の寄与は除外します。',
    '反転測定の解析はこれからです。無通電時に測った線幅と温度の関係も調べるつもりです。',
    '反転測定は済み、解析はこれからです。正負の差で奇成分を求め、自己磁場も検討します。'
   ];
   const reverse=data?.currentMA&&m.projects[m.papers[t.result].project].data.some(d=>d.mode==='t1'&&d.field===data.field&&d.currentMA===-data.currentMA&&d.analyzed&&!d.outside&&d.material===data.material&&d.sample===data.sample);
   return [
    'この図だけで、共鳴線の移動とジュール発熱の影響を区別できますか？　次に何を測りますか？',
    '電流を増やして線幅が変わらずに中心だけが動けば、発熱の影響は除けると考えます。',
    '無通電で温度を変えたスペクトルを測り、ピーク位置と線幅を通電時と比べてみます。',
    (reverse?'逆向きは回復曲線です。':'まだ区別はできません。')+'同じ条件で正負のスペクトルを比べ、自己磁場も検討します。'
   ];
 }
 if(t.approach==='model')return challenge;
 if(t.approach==='check')return probe;
 if(topic==='split')return [
   '初めて二本の共鳴線を識別できた温度を、そのまま転移温度と呼べますか？',
   '二本を区別できた最初の点は、線幅によらず転移温度を正確に示します。',
   'その前後で測定点を増やして、ピーク間の距離を温度に対して並べます。',
   '線幅と温度刻みで見え始めが変わります。転移温度とは分けて示します。'
 ];
 if(topic==='pressure')return [
   '測定範囲で抵抗が落ちなかった圧力では、転移温度をどう記録しますか？',
   '最低温度まで電気抵抗が残れば、転移温度をゼロとして相図に記録します。',
   '圧力ごとに測定した最低温度を表にして、電気抵抗の生データも添えます。',
   '最低温度まで転移を確認できなかったと記し、転移のある点と区別します。'
 ];
 if(topic==='kink')return [
   '抵抗が折れ曲がる温度をどうやって比較しますか？',
   '折れ曲がりが緩ければ傾きの最大点、鋭ければ直線の交点を採用します。',
   '同じ温度範囲で抵抗の温度微分を求め、低温側の傾きの違いを比べます。',
   '前後を同じ手順で直線近似し、範囲を変えたときの交点の差も示します。'
 ];
 if(topic==='beamGap')return [
   'ギャップの角度依存性を描くとき、何をそろえて比べましたか？',
   '各角度でΓ点から同じ距離の波数を選び、ピークの位置を比較しました。',
   '測定温度と積算時間をそろえて、角度ごとに最大強度で規格化しました。',
   '角度ごとにフェルミ波数を選び、フェルミ準位の周りで対称化しました。'
 ];
 if(topic==='beamSurface')return [
   '3本の分散から、どうやって面全体の強度を決めたのですか？',
   '各方位で波数に換算した分散を四回対称に回転し、間の強度を補間しました。',
   '3本の分散でフェルミ準位付近の強度を積算して、強い場所を比較しました。',
   '各方位で放出角を二方向に掃引し、角度マップを波数に直してつなぎました。'
 ];
 if(mode==='arpes')return [
   '光電子分光で強度が弱いところに、バンドは存在しないと言えますか？',
   '隣のバンドが同じ条件で見えるので、信号のない部分にはバンドはありません。',
   '同じ測定条件で積算を増やし、背景の揺らぎに埋もれた信号がないか探します。',
   '偏光や光のエネルギーで強度が変わります。測定条件を変えて確かめてみます。'
 ];
 if(mode==='t1')return [
   '緩和時間の温度変化を議論するとき、どうやって解析の確かさを見ますか？',
   '最低温度で測り直して値が安定すれば、同じ式で全温度を解析できます。',
   '各温度のフィット結果と誤差を表にして、隣り合う点の差も比較します。',
   '回復曲線と残差を示し、フィット範囲を変えても傾向が残るか調べます。'
 ];
 if(mode==='nmr'||mode==='spectrum')return [
   '共鳴線の位置が動く要因を、どう切り分けますか？',
   '設定磁場が同じなら、共鳴線の移動は全てスピン応答の変化とみなせます。',
   '同条件で別の試料も測って、ピーク位置の変化に再現性があるか調べます。',
   '基準周波数と実際の磁場のずれを確認し、試料に由来する変化を分けます。'
 ];
 if(mode==='xrd')return [
   'この回折図から、別の相が全くないと言えますか？',
   '主要な回折線の位置が全て計算どおりなら、別の相は含まれていません。',
   '強い回折線の位置と幅を表にまとめ、理論計算で得た位置と比較します。',
   '微量の相は見落とし得ます。背景から弱い線の検出限界を見積もります。'
 ];
 if(mode==='ac'||mode==='mag')return [
   '測定した磁気応答に、試料以外の寄与が入っていないか調べるには？',
   '空のホルダーで信号が温度に依存しなければ、背景はゼロとみなせます。',
   '試料を取り付け直して同じ条件で測り、磁気応答が再現するか調べます。',
   '試料を外した状態でも同じ条件で測り、ホルダーの寄与を差し引きます。'
 ];
 return [
   '転移が幅を持つ場合、条件ごとの転移温度をどう比べますか？',
   '転移が鋭ければ落ち始めを、緩やかなら中点を選んで条件別に比べます。',
   'どの条件でも抵抗が下がり始める温度をグラフから読み取って並べます。',
   '共通の基準で読み取り、基準を変えたときの差と転移の幅も提示します。'
 ];
}
// Slides and delivery are worth at most 15 + 4. Even a flawless talk
// cannot stand in for a defensible answer. A well-founded answer can pass
// from Lv.6 independently of prior speaking experience.
function passes(s,answer,practice=false){
 const slides=Math.min(slideLimit,state(s).slides);
 // Test whether a run-through *can* help, without consuming a random
 // draw. Never promise a pass when the actual gain may be smaller.
 const talk=s.stats.talk+(practice?MX.advanced(s,'talk',practiceMax):0);
 const delivery=4*Math.min(1,talk/200);
 // As in the master's defense, a run-through helps once. An unsupported
 // answer still needs a retry, even with a fully polished presentation.
 const practiceBonus=answer>0&&(practice||state(s).rehearsed)?2:0;
 const reasoning=answer>0&&s.stats.study>=120?1:0;
 const evidence=answer===2&&slides&&discussion(s.m,state(s)).pair?2:0;
 return slides*(15/slideLimit)+delivery+practiceBonus+reasoning+evidence+[0,5,11][answer]>=20;
}
function needsSlides(s){
 const t=state(s);
 return !!t&&!t.failed&&!t.passed&&t.slides<slideLimit&&!passes(s,2);
}
const practiceCanHelp=s=>state(s)?.slides>0&&passes(s,2,true);
function advice(s){
 const t=state(s);
 if(!t.slides)return (t.retry?'再審査':'公聴会')+'の前に、まず結果を示すスライドを作ろう。';
 if(needsSlides(s))return practiceCanHelp(s)?
    '今の説明は少し駆け足だ。スライドに根拠を補うか、通し練習で話の流れを整えるか。どちらも、質疑で十分に答えれば合格の可能性がある。':
    '結果から結論までがまだ駆け足だ。発表資料をもう少し作り込もう。';
 if(!passes(s,1))return '質疑が鍵になりそうだ。別の解釈を問われたときに見せる図も用意しておこう。';
 return '発表の流れは整った。質問には、結論を支える根拠まで答えよう。';
}
// Only use the filed panel and the answer that was actually shown. Older
// saves can recover the exchange from their dated dialogue history.
function retryReview(s){
 const t=state(s),m=s.m;
 if(!t?.retry||t.failed||t.passed)return;
 // A missing deck meant there was no exchange. Some earlier theory
 // saves cached an unused quiz and its answer here as if they were asked.
 if(!t.hadQuestion&&m.lab==='theory'){
   const ref=t.figure,f=m.projects[ref?.project]?.figs[ref?.index];
   const name=ref?.edition?.name||f?.title;
   return {question:'',answer:'',notes:[
     ['提出した図',name||'計算結果のうち、結論の根拠となる図を選ぼう。'],
     ['図をどう読むか','横軸と縦軸が何を表すか、どの条件を変えたかを順に話そう。'],
     ['考察の準備','計算で仮定したことと、図から読み取れることを分けておこう。']
   ]};
 }
 if(t.feedback)return t.feedback;
 const first=deadlines(s).defense;
 const exchange=t.hadQuestion&&s.dialogueLog?.scenes?.findLast(q=>q.week===51+first&&q.title==='博士論文の質疑応答'&&q.reply);
 if(t.addedQuestion){
   const [question,...answers]=t.addedQuestion;
   return {question,answer:exchange?.reply||answers[t.hearingMark?.answer]||'',notes:[
     ['発表した図','丸で囲んだ点の意味を、記号と測定条件に沿って説明しよう。'],
     ['答えの一例',answers[2]],
     ['次に確かめること',t.lastHearing?.remeasured?'同じ条件でのばらつきや、読み取りの幅と比べてみよう。':'測定条件の間で変化が起きている可能性や、読み取りの幅を考えてみよう。']
   ]};
 }
 const focus=discussion(m,t);
 const limits={
   current:'正負の差には、電流が作る磁場の影響も残る。試料固有の応答だけとは限らない。',
   split:'一本の線の広がりでも、分離しきれない二本の線でも、半値幅は増える。',
   spectrum:'線の広がりには、磁場分布も未分離のピークも効く。幅だけでは分裂を確定できない。',
   t1:'回復曲線の小さなずれは、別の緩和成分でも、測定雑音でも生じる。',
   beamGap:'ギャップが分解能より小さい場合も、ゼロの場合も、二つのピークが重なる。',
   arpes:'ピークの移動だけでは、バンドが動いたのか、エネルギーの原点がずれたのかは分からない。',
   piezoMag:'同じ電圧に戻しても、試料にかかる応力が元に戻ったとは限らない。装置の履歴も考えよう。',
   xrd:'弱い回折線の強さには、別相の量も結晶の配向も効く。',
   mag:'磁気応答の違いには、試料の体積、形状や背景信号も効く。',
   pressure:'荷重が等しくても、冷却後の圧力やその分布が同じとは限らない。',
   kink:'抵抗の異常と磁化の異常が近い温度にあっても、起源が同じとは限らない。',
   calc:'一つの模型で説明できても、別の機構が同じ現象を生み出す可能性がある。',
   resist:'抵抗ゼロは電流の通り道があれば起こる。試料全体の超伝導とはまだ言い切れない。'
 };
 if(focus.mode==='calc'&&focus.ref){
   const f=m.projects[focus.ref.project]?.figs[focus.ref.index];
   const row=theoryQuestion(m,{...t,retry:false},focus.ref);
   if(row&&f){
     const exp=focus.ref.edition?.thRows?.find(d=>d.experiment);
     const compare=exp?.ok===false?'実験で予言を確認できなかった。差が出た条件に注目しよう。':
       exp?'実験の測定範囲と計算の仮定をそろえて比較しよう。':'計算で置いた仮定と、図から読めることを分けよう。';
     return {question:exchange?.lines?.[0]?.text||row[0],answer:exchange?.reply||'',notes:[
       ['提出した図',f.title],['図をどう読むか',compare],['答えの一例',row[3]],
       ['次に考えること',theoryQuestion(m,t,focus.ref)[0]]
     ]};
   }
 }
 const next=focus.topic==='current'&&!focus.pair?
   (focus.pending?'電流反転の測定と、その解析が済んだかを区別しよう。':'正負をそろえていない図では、電流の向きに依存する成分は決められない。'):'';
 const pair=focus.topic==='current'&&focus.pair;
 const notes=[
   ['図で示す事実',pair?pair.field+' T、'+pair.temp+' Kで±'+pair.ma+' mAの中心周波数を比較。差の半分は'+pair.odd+' kHz。':focus.facts],
   ['そこから考えられる解釈',pair?'電流反転で符号が変わる成分を取り出せる。正負で同じ大きさの発熱によるずれは差を取ると消える。':focus.model],
   ['まだ区別できないこと',next||limits[focus.topic==='strain'?'piezoMag':focus.topic]||limits[focus.mode==='ac'?'mag':focus.mode]||focus.clue],
   ['次に確かめること',rehearsal(m,t)]
 ];
 return {question:exchange?.lines?.[0]?.text||'',answer:exchange?.reply||'',notes};
}
function outcome(s,answer){
 const t=state(s),m=s.m,second=t.retry;
 const better=t.slides&&answer<2?question(m,t)[3]:'';
 t.retry=false;
 const ok=passes(s,answer);
 // A re-examination replaces the first mark; it never adds a second award.
 // Compare the slides actually used. Reopening the picker or switching
 // back doesn't count, and a free change never consumes the polish bonus.
 const qaSlide=t.qaSlide||'skip';
 if(second&&t.hearingMark?.qaSlide&&t.hearingMark.qaSlide!==qaSlide&&MEvents.backup.label(m,qaSlide))t.revised=true;
 t.hearingMark={slides:t.slides,answer,qaSlide};
 const label=second?'再審査':'公聴会';
 t.history.push({w:m.w,label:label+(ok?'　合格':second?'　不合格':'　再審査へ')});
 if(ok){
   t.passed=true;
   const feedback=answer<2?'発表で研究の道筋がよく伝わったよ。さっきの質問は、また一緒に考えよう。':
     second&&t.hadQuestion?'前に質問されたところ、今度は自分の言葉で説明できてたね。':
     second?'図を見せながらの説明、よく伝わったよ。最後まで準備した甲斐があったね。':'みんな、最後まで熱心に図を見てくれてたね。';
   MX.say(s,'prof','審査、通ったよ。おめでとう。'+feedback,'classroom',label+'を終えて');
 }else if(second){
   t.failed='再審査で不合格';
   MX.say(s,'prof','残念だけど、今年の審査では学位を出せないという結論になった。ここまで、よく頑張ったね。','room','再審査の結果');
 }else{
   t.retry=true;
   const why=!t.slides?'資料がないと結果が伝わらないよ。':answer<2?'図から分かることと、そこから考えたことを分けて話してみよう。':'一番大事な図をもう少し時間をかけて説明しよう。';
   t.feedback=retryReview(s);
   const review=MX.say(s,'prof',why+'　2月第2週に再審査だ。「博士論文」にもメモを残すから、一緒に見直そう。','room','もう一度、審査の機会');
   if(t.figure)review.figure=practiceFigure(t);
   review.retryReview=true;
 }
 if(!ok)globalThis.DCareer?.consultApril?.(s);
 if(better)MX.say(s,'me','……もう少し踏み込んで答えられたな。「'+better+'」って、そこまで言えばよかった。','classroom','質疑を振り返る');
 const focus=discussion(m,t);
 if(focus.topic==='current'&&t.slides&&answer===2&&!second){
   MX.say(s,'審査員',focus.pair?(focus.pair.sweep43?'電流を反転したときの比較':'温度と磁場をそろえた二枚')+'が効いていましたね。次は電流の経路も変えてみると、自己磁場の寄与が見えてきそうです。':'今のデータで言える範囲が分かりました。次に電流を反転するときは、両方の向きで試料温度も記録してください。','classroom','電流の向きを変えたら');
 }
 if(!ok)return;
 const junior=globalThis.MSocial?.members(s).find(p=>p.year==='4回生');
 if(junior){
   MX.say(s,junior.id,answer<2?'先輩も、答えに詰まることあるんですね。ちょっとほっとしました。':'先輩、質問が来ても全然慌ててなかったですね。あんなふうに話せるかなあ。','classroom','発表のあとで');
   MX.say(s,'me',answer<2?'あるよ。今だって、席に戻ってから「あ、ああ言えばよかった」って。あとで一緒に図を見てくれる？':'ほんまに？　手、ずっと震えてたよ。ほら、ここ。手元のメモの字、最後は自分でも読めへん。','classroom');
 }
 MX.say(s,'me','昔、質問のたびにぴったりの予備スライドを出す先輩がいた。あの人も、誰かに何度も聞いてもらって、一枚ずつ足していったのかな。','classroom','客席にいた頃');
 MX.achieve(s,'doctoral-defense');
}
function hearing(s){
 const t=state(s),m=s.m;
 delete t.addedQuestion;
 if(!t.retry)t.hadQuestion=!!t.slides;
 if(!t.slides){outcome(s,0);return;}
 const start=m.queue.length;
 MEvents.rehearsalMemory(s,'hearing');
 const intro=t.retry?(t.hadQuestion?'前回ご質問をいただいた点を中心に、':'用意した図をもとに、'):'これから、';
 const related=!t.retry&&t.resultTitle&&t.resultTitle!==t.title&&!publications(t).includes(t.result)?
   'あわせて、博士課程で新たに取り組んだ「'+t.resultTitle+'」の結果もご紹介します。':'';
 const q=MX.say(s,'me',intro+'「'+t.title+'」についてお話しします。'+related,'classroom',t.retry?'博士論文再審査':'博士論文公聴会');
 if(t.figure)q.figure=t.figure;
 if(s.stats.study>=120)MX.say(s,'me',rehearsal(m,t),'classroom','質疑の前に');
 const follow=m.doc.paperFollow;
 if(follow?.stage==='done'&&!follow.discussed&&[...publications(t),t.result].includes(follow.paper)){
   follow.discussed=m.w;
   MX.say(s,'審査員','「'+m.papers[follow.paper].title+'」の掲載後に、確かめ直したことはありますか？','classroom','論文の、その先');
   MX.say(s,'me','はい。後輩の質問がきっかけで、'+(follow.method==='measure'?'追加測定をして、論文の図と比べました。':'元の測定データに戻り、解析の仕方を変えてみました。'),'classroom','論文の、その先');
   MX.say(s,'','二人で書き込んだ実験ノートを開いた。　'+follow.result,'classroom','後輩と確かめたこと');
   MX.say(s,'me','（あのとき、分からんって正直に言ってよかった。今なら、この図をどこまで信じていいか、自分の言葉で話せる。）','classroom','公聴会の壇上で');
 }
 MEvents.backup.show(s);
 const [line,...answers]=question(m,t);
 const options=answers.map((a,i)=>C('answer:'+i,a));
 // Draw only when asking, independently of the research and referee rolls.
 // The queue keeps these choices in exactly this order when the player reloads.
 t.questionDraw??={seed:Math.imul(s.seed^0x18d2534f,0x9e3779b1)>>>0};
 for(let i=options.length-1;i>0;i--){
   const j=MX.int(t.questionDraw,0,i);
   [options[i],options[j]]=[options[j],options[i]];
 }
 t.asked=m.w;
 const exchange=MX.ask(s,'審査員',line,options,'classroom','博士論文の質疑応答');
 if(m.lab==='theory'&&t.figure)exchange.figure=t.figure;
 const menu=editionMenu(s,t,m.queue.slice(start));
 if(menu){
   // Keep the prepared exchange with the pending choice. MX.run isolates
   // each new dialogue from the remaining events of the week.
   t.hearingQueue=m.queue.splice(start);
   MX.ask(s,'me',menu.text,menu.choices,'classroom','公聴会の図を確認');
 }
}
function editionMenu(s,t,hearing){
 const previous=t.retry&&t.lastHearing;
 const refs=hearing.map(q=>q.figure).filter(Boolean);
 const changes=refs.map(ref=>updatedPanel(s,previous?.[panelKey(t,ref)]||ref)).filter(Boolean);
 const repeat=previous&&refs.some(ref=>previous[panelKey(t,ref)]);
 if(!changes.length&&!repeat)return;
 const baseline=refs.find(ref=>ref.baseline)?.baseline;
 const revised=changes.some(v=>v.revision),extra=changes.some(v=>v.added);
 const bracketsOnly=changes.length&&changes.every(v=>v.brackets&&!v.revision&&!v.added);
 const existing=changes.length&&changes.every(v=>v.existingDerivative);
 const names=new Set(changes.filter(v=>revised?v.revision:v.added).map(v=>v.plotName));
 const plotName=names.size===1?[...names][0]:'図';
 const prompt=repeat?'前回は博論の図を更新して発表した。再審査ではどの図を映そうか。':
   baseline?'提出時の記録が残っていないので、'+baseline+'と今の結果を見比べた。新しい結果も紹介しようか。':
   revised?'博論の'+plotName+'にある点を同じ条件で測り直した。'+(extra?'新しい点もある。':'')+'発表用の図を更新しようか。':
   extra?'研究ノートの'+plotName+'に新しい点がある。今日の発表に加えようか。':
   bracketsOnly?'相図の転移温度は同じだけど、転移を挟む温度範囲が変わった。発表用の図を更新しようか。':
   existing?'提出前に求めた温度微分を、博論の検証図に添えて発表しようか。':
   '提出した図に加えられる解析結果がある。今日の発表で紹介しようか。';
 const choices=[C('edition:keep',repeat?'前回の発表のままにする':(baseline||'提出時の図')+'を使う','そのまま発表する')];
 if(repeat)choices.push(C('edition:file',(baseline||'提出時の図')+'に戻す','前回の更新を取り消す'));
 if(changes.length)choices.push(C('edition:update',bracketsOnly?'転移を挟む温度範囲を更新する':repeat?'さらに更新する':existing?'温度微分を添える':revised?(extra?(plotName==='相図'?'相図':'図')+'を更新する':'測り直した値に差し替える'):'新しい結果を加える',
   (bracketsOnly?'転移温度の点はそのままに、縦棒の表示を見直す。':[...new Set(changes.map(v=>v.detail))].join(''))+' 発表用の図だけを更新する。'));
 return {text:prompt,choices};
}
function chooseEdition(s,t,k){
 const hearing=t.hearingQueue,previous=t.retry&&t.lastHearing,shown={};
 delete t.hearingQueue;
 for(const q of hearing){
   const key=panelKey(t,q.figure);
   if(!key||k==='file')continue;
   const prior=previous?.[key],base=prior||q.figure;
   const change=k==='update'&&updatedPanel(s,base);
   if(!change&&!prior)continue;
   if(!change){
     q.figure=shown[key]={...prior,plotVersion:'前回の発表時'};
     continue;
   }
   const {edition}=change;
   q.figure=shown[key]={...base,edition,plotVersion:t.retry?'再審査の発表時':'公聴会の発表時'};
   if(edition.kind==='mh')q.text+=' 磁場ごとのデータをそろえて、各温度の磁化を読み直しました。';
   else if(edition.upperPanel)q.text+=' 上段には、同じ抵抗曲線から求めた温度微分を加えました。';
   else if(change.revision)q.text+=change.added?' 丸で囲んだのは、新たに測定した点と測り直した点です。':' 丸で囲んだ点は、同じ条件で測り直した値に差し替えました。';
   else if(change.added)q.text+=prior?' 丸で囲んだ点を前回の発表後に加えました。':' 丸で囲んだ点が新しい結果です。';
   if(change.brackets)q.text+=' '+change.brackets;
   if(!t.addedQuestion){
     const question=pointQuestion(edition,change.revision);
     if(question){
       t.addedQuestion=question;shown.questionPanel=key;
       if(change.revision)shown.remeasured=true;
     }
   }
 }
 if(t.addedQuestion){
   const q=hearing.find(q=>q.choices?.some(c=>c.id.startsWith('degree:answer:')));
   q.figure=shown[shown.questionPanel];
   q.text=t.addedQuestion[0];
   for(const c of q.choices)c.label=t.addedQuestion[Number(c.id.split(':')[2])+1];
 }
 t.lastHearing=shown;
 s.m.queue.push(...hearing);
}
function choose(s,id,config){
 const [,cmd,k,i]=id.split(':'),m=s.m,t=state(s);
 if(!t||t.passed||t.failed)return;
 if(cmd==='edition'){
   if(!t.hearingQueue||t.asked!==m.w)return;
   chooseEdition(s,t,k);
   return;
 }
 if(cmd==='wait'&&t.reviewTalk?.asked===m.w&&['prof','rin','close'].includes(k)){
   const talk=t.reviewTalk,p=m.papers[talk.index];
   delete talk.asked;
   if(p?.status!=='review'||p.sent!==talk.sent)return;
   talk.first=k;
   if(k==='close'){
     talk.done=true;
     MX.say(s,'me','通知はちゃんと届くようになってる。今日はもう閉じよう。……明日は朝ごはんを食べてから見る。','home','ノートパソコンを閉じた');
   }else consultation(s,k,false);
 }
 if(cmd==='chapter'&&t.chapterChoice===m.w&&t.progress===3&&!t.submitted&&Object.hasOwn(approaches,k)){
   delete t.chapterChoice;
   t.approach=k;
   const topic=discussion(m,t);
   const text=k==='check'?verify(topic):k==='model'?topic.proposal:topic.observation;
   MX.say(s,'me',text,'room','第3章　'+approaches[k]).figure=topic.ref;
 }
 if(['set','confirm','replace'].includes(cmd)&&k==='publication'&&publicationWindow(s)==='open'){
   const c=candidates(s,config?.picked),ids=c.publications;
   if(cmd==='set'&&c.selectable.includes(+i))pick(s,ids.includes(+i)?ids.filter(n=>n!==+i):[...ids,+i],config?.writeAfter);
   if((cmd==='confirm'||cmd==='replace')&&ids.length){
     const change=subjectChange(s,c);
     if(change&&cmd==='confirm')return confirmSubject(s,c,change);
     changeSubject(s,c,change);
     if(m.w===deadlines(s).due&&t.progress===4)submitThesis(s);
   }
 }
 if(cmd==='answer'&&t.presented&&t.asked===m.w&&['0','1','2'].includes(k)){
   delete t.asked;
   // Keep the verdict and its achievement hidden until the player advances.
   t.pendingHearing={w:m.w,answer:+k};
   MX.ask(s,'prof','発表お疲れ様、今回の審査の結果を伝えるね',[C('verdict','結果を見る')],'classroom','博士論文の審査');
 }else if(cmd==='verdict'&&t.presented&&t.pendingHearing?.w===m.w){
   const {answer}=t.pendingHearing;
   delete t.pendingHearing;
   outcome(s,answer);
 }
}
// Check again on the first regular week back from a multi-week trip.
// Missing a report affects eligibility, not stats or existing research.
function report(s){
 const m=s.m,t=state(s),{meeting}=deadlines(s);
 if(!needsReport(s)||t.failed||m.w<meeting)return;
 if(!t.reportReady||m.w!==meeting){
   t.failed=missedReport;
   t.retry=false;
   t.reportReady=false;
   delete t.asked;
   t.history.push({w:meeting,label:missedReport});
   const next=m.y<7?'来年の11月にもう一度、発表しよう。'+(t.progress||t.slides?'今まで準備した分は、そのまま使えるよ。':''):'これからのことは、三月の面談で一緒に考えよう。';
   MX.say(s,'prof','D3発表会での報告は、学位を取るために必要なんだ。今年度は公聴会に進めない。'+next,'room','D3発表会で発表できなかった');
   if(globalThis.DCareer?.offers(s).some(o=>o.kind==='company'))
     MX.say(s,'prof','単位取得退学で就職するにも、この発表が必要なんだ。内定先には、春から働けなくなったことを早めに伝えよう。','room','内定先への連絡');
   else if(m.doc.career?.route==='company')
     MX.say(s,'prof','単位取得退学で就職するにも、D3発表会での報告が必要なんだ。今年度の企業への応募はここまでにしよう。','room','企業への応募について');
   if(m.absentSince<=meeting&&m.w>meeting)
     MX.say(s,'me','休んでいる間に発表会が終わって、どうしようかと……。まず、これまでの研究を一緒に見直してもらえますか。','room','先生との面談　博士号のこと');
   return;
 }
 t.presented=true;t.reportWeek=meeting;t.reportReady=false;
 const room='classroom';
 const opening=m.y>5?'去年は立てなかった、この壇上。手帳の11月に大きく書いた「D3発表会」の文字を見て、深呼吸した。':
   m.lab==='macro'?'五月の学祭で後輩と屋台の話をしてた頃は、まだずっと先やと思ってたのに。今日はもうD3発表会か。':
   m.lab==='beam'?'施設の後輩から「発表、頑張ってください！」ってメッセージが届いた。学祭の音が聞こえるこの部屋で、今日はD3発表会だ。':
   '窓の外から、焼きそばの匂いとバンドの音。ああ、今日から学祭か。……こっちはD3発表会だ。';
 MEvents.rehearsalMemory(s,'report');
 MX.say(s,'me',opening,room,'D3発表会');
 const c=t.submitted?t:candidates(s);
 const r=c.result??c.main?.[0];
 const measured=m.projects.some(p=>p.data.some(d=>d.w>104));
 const line=r!=null?'「'+thesisTitle(m,[...publications(c),r])+'」。研究を始めた頃から、考えがどこで変わったかをお話しします。':
   measured?'手元の測定から言えることと、まだ確かめられていないこと。今日はそこまで含めて話そう。':
   'まだ、博士課程で測った結果はない。何が課題で、どこから手をつけるか。今日はそこを正直に話そう。';
 const q=MX.say(s,'me',line,room,'研究の進捗報告');
 if(r!=null)q.figure=t.submitted?t.figure:figure(m,m.papers[r]);
 MX.sceneReward(s,q,()=>MX.gain(s,'talk',2));
 MX.say(s,'me',reportClosing.text,room,reportClosing.title);
}
// These conversations never sample a referee outcome, use a research week
// or change the scheduled decision. Rin can be at a different university.
function consultation(s,who,follow){
 const m=s.m,t=state(s);
 if(who==='rin'){
   const nearby=MSocial.person(s,'rin')?.lab===m.lab;
   const place=nearby?'room':'home';
   const title=nearby?'隣の机で、島川と':'島川からのメッセージ';
   if(follow)MX.say(s,'rin','この前の論文、まだ返事待ち？　うちもさっきから、メールの更新ばっかり押してる。',place,title);
   else MX.say(s,'me','なあ、査読待ちのとき、メールって一日に何回ぐらい見る？',place,nearby?'隣の机の島川に':'島川にメッセージを送った');
   MX.say(s,'rin',(follow?'':'今？　最後に見てから、まだ二分やな。')+'覚えてる？　卒研のとき、酒林先輩がやたらコーヒーいれに来てた時期。',place);
   MX.say(s,'me','うん。毎回、こっちの実験どうって聞いてくれた。あの頃、ずいぶん余裕あるんやなって思ってた。',place);
   MX.say(s,'rin','こないだ聞いたらな、査読の返事が気になって、机にじっと座ってられへんかったんやって。',place);
   MX.say(s,'me','……そうやったんか。'+(nearby?'コーヒー、二人分いれてくるわ。':'明日、コーヒーいれるときに、後輩のとこ寄ってみよ。'),place);
   MSocial.see(s,'rin');
   return;
 }
 const plan=writingPlan(s);
 const c=candidates(s),pub=c.pub.length;
 if(follow)MX.say(s,'prof','あの論文、まだ返事が来てないね。ちょっと一緒に予定を見ようか。','room','先生が椅子を持ってきた');
 else MX.say(s,'me',t.submitted?'博論を出しても、査読のことがずっと頭から離れなくて。':t.progress===4?'先生、博論は書き上げたんですけど、査読の返事が気になって……。':pub?'先生、返事が来るまで、博論の考察は保留にした方がいいですか？':'先生、今から大幅修正が来たら、今年の博論に間に合うんでしょうか。','room','先生の部屋で');
 if(t.submitted||t.progress===4){
   MX.say(s,'prof','公聴会で同じところを聞かれるかもしれないよ。自分が査読者なら、どの図で一度立ち止まる？');
   MX.say(s,'me','……この図です。「なぜこの条件を選んだの？」って。実験ノートのあのページ、すぐ見せられるようにしておきます。');
 }else if(!c.main.length&&!pub){
   MX.say(s,'prof','その論文は公表論文に選べるよ。'+postingSchedule(s,plan)+'選んだ筆頭論文のうち1本は、1月第1週までに掲載されている必要があるよ。');
   MX.say(s,'me','そうか、まずは博士に入ってからの成果をまとめて、投稿の準備を進めよう。');
 }else if(pub){
   if(!c.main.length)MX.say(s,'prof',postingSchedule(s,plan));
   MX.say(s,'prof','公表論文に使える一本はもうあるね。査読中の研究も、測って分かったことと、まだ説明しきれないことに分けてみよう。');
   MX.say(s,'me','一番聞かれたくないの、図と結論の間の、この一行なんです。……そこから考えてみます。');
 }else{
   const line=plan?.start?'今の予定だと、'+(plan.start===m.w?'今週中':'遅くとも'+shortDate(plan.start)+'まで')+'に書き始めたいね。':'今の予定だと、今年度の提出までに執筆の時間が足りないね。';
   MX.say(s,'prof',line+'査読中でも博論は書けるよ。1月の提出までには、1本は掲載されていてほしいね。');
   MX.say(s,'prof','査読の返事は、私にもいつ来るか分からない。今できるのは、質問が来そうな図を一緒に読み直すことかな。どれが気になってる？');
   MX.say(s,'me','この図です。……先生も、ここに印つけてたんですね。');
 }
}
function reviewConversation(s){
 const m=s.m,t=state(s),talk=t.reviewTalk;
 if(m.y!==5||m.w>=deadlines(s).due||t.failed||t.passed||talk?.done||m.force||m.exhaust>=2||
    m.absentSince!=null||m.doc.career?.pending!=null||globalThis.MOverseas?.away(s))return;
 if(talk){
   const p=m.papers[talk.index];
   if(!talk.first||!p||p.sent!==talk.sent)return;
   if(p.status!=='review'){
     talk.done=true;
     const note={major:'追加で確かめることがある。まず、どの図のことを言ってるか、一つずつ読もう。',
       minor:'修正箇所に印をつけた。返事を書く前に、もう一度落ち着いて読もう。',
       accepted:'「採択」の二文字を、もう一回読んだ。……よかった。',rejected:'悔しい。今はそれしか出てこない。少し置いてから、次に出す先を考えよう。'}[p.status];
     if(note)MX.say(s,'me',(talk.first==='rin'||talk.follow?'島川に「返事、来たよ」って送った。':'先生にメールを転送して、ようやく息を吐いた。')+note,'room','待っていた返事');
     return;
   }
 }
 // Leave priority to bookings, defenses, other choices and heavy story weeks.
 if(m.queue.length>2||m.queue.some(q=>q.choices?.length||/D3発表会|博士論文/.test(q.title))||
    m.w===deadlines(s).meeting||DCareer.calendar(s,m.w).length)return;
 if(talk){
   if(!talk.follow&&m.w-talk.started>=3){
     talk.follow=m.w;
     consultation(s,talk.first==='prof'?'rin':'prof',true);
   }
   return;
 }
 const papers=m.papers.filter(p=>p.first&&p.status==='review'&&Number.isInteger(p.sent)&&m.w-p.sent>=4);
 const p=papers.find(p=>p===m.papers[t.result])||papers.find(p=>MPaper.doctoralSubmission(m,p))||papers[0];
 if(!p)return;
 t.reviewTalk={index:m.papers.indexOf(p),sent:p.sent,started:m.w,asked:m.w};
 MX.ask(s,'me',p.journal+'に'+(p.round?'再投稿':'投稿')+'して'+(m.w-p.sent)+'週間。今日も「査読中」。……さっきもこの画面、開いたな。',[
   C('wait:prof',t.submitted||t.progress===4?'先生と公聴会の準備を相談する':'先生と博論の段取りを相談する'),
   C('wait:rin','島川に、返事を待つのがしんどいと話す'),
   C('wait:close','今日は画面を閉じる')
 ],'room','査読の返事を待つ間に');
}
// Only discuss decisions already delivered. The article may concern another
// project (including the student's former lab), so use the paper's subject.
function timingAdvice(m,articles){
 if(articles.some(p=>p.status==='accepted'))
   return '掲載を待っている論文も、博論を書くときに選べるよ。掲載予定はいつ頃かな？';
 const revisions=articles.filter(p=>p.status==='major'||p.status==='minor');
 const theory=p=>m.projects[p.project]?.kind==='theory';
 if(revisions.length){
   const p=revisions.find(p=>p.answer)||revisions.find(p=>p.status==='major')||revisions[0];
   if(p.answer)return '返答書ができた論文があるね。修正版を再投稿してから掲載まで、どれくらいかかるか考えよう。';
   if(p.status==='minor')return '軽微な修正の依頼が届いているね。本文を直して、返答と再投稿の予定を立てよう。';
   const next=p.arrives?'追加データを待つ間に、ほかの指摘への返答をまとめよう。':
     p.experiment?'追加の測定が必要だね。データがそろってから再投稿までの予定を立てよう。':
     p.analysis&&theory(p)?'計算条件を変えて、近似の妥当性と結果の不確かさを確かめよう。':
     p.analysis?'追加解析の結果をどう示すか、一緒に考えよう。':
     p.singleFollowup?'追加解析の結果を表にまとめて、査読者に示そう。':
     '指摘にどう答えるか整理して、再投稿の予定を立てよう。';
   return '大幅な修正の依頼が届いているね。'+next;
 }
 if(articles.every(theory))return '査読中の論文は、計算条件や近似について詳しい説明を求められるかもしれないね。修正にかかる時間も見込んでおこう。';
 if(articles.some(theory))return '査読中の論文がいくつかあるね。それぞれ、修正や再投稿にかかる時間も見込んでおこう。';
 return '査読の返事が来てから、追加実験が必要になることもあるよ。掲載までどれくらいかかるか、一緒に考えようか。';
}
function week(s){
 const m=s.m,t=state(s);
 if(!t)return;
 if(t.subjectUndo&&!subjectUndo(s))delete t.subjectUndo;
 if(t.submitted&&MX.cal[t.sent]?.y===m.y)for(const i of new Set([t.result,...publications(t)])){
   const paper=m.papers[i];
   if(paper?.status!=='rejected'||t.rejectedAfterFiling?.[i]===paper.journal||i===t.result&&t.rejectedBy===paper.journal)continue;
   (t.rejectedAfterFiling??={})[i]=paper.journal;
   MX.say(s,'prof',paper.journal+'は残念やったね。提出済みの博論には影響しないよ。論文のほうは、どこを直して次にどの雑誌に送るか、一緒に考えよう。','room','博論を出したあとの返事');
 }
 if(t.passed)return;
 const {defense,retry}=deadlines(s);
 if(m.w===MX.at(3,4,2)){
   MX.say(s,'prof',introduction,'room','博士論文に使う論文');
   MX.say(s,'prof',newWork(m),'room','博士課程での研究成果');
 }
 if(m.w===MX.at(4,1,2)&&!t.discussedTiming){
   t.discussedTiming=true;
   const c=candidates(s);
   if(!c.main.length){
     const plan=m.lab==='beam'?'次のビームタイム、どの条件で測るか決めた？':'今のテーマで、どの図を論文の軸にしようか。';
     MX.say(s,'prof',(c.pub.length?'公表論文の候補はあるね。':'')+contribution(m)+'も、君が筆頭で投稿しておく必要があるよ。'+plan,'room','投稿の時期を考える');
   }else if(!c.pub.length){
     MX.say(s,'prof',timingAdvice(m,c.selectable.map(i=>m.papers[i])),'room','投稿の時期を考える');
   }
 }
 if(m.y<5)return;
 if(m.week===1&&m.month===4){
   if(m.y>5){
     delete t.hearingMark;
     delete t.filedPapers;
     delete t.rejectedAfterFiling;
     delete t.rejectedBy;
     delete t.feedback;
     delete t.lastHearing;
     delete t.addedQuestion;
     Object.assign(t,{failed:'',submitted:false,retry:false,revised:false,hadQuestion:false,reportReady:false});
     MX.say(s,'prof','今年も提出は1月第1週、公聴会はその二週後だよ。'+(t.progress===4?'前の原稿と公表論文を確認しておこう。提出の週にまた持ってきてね。':t.progress?'去年の続きから書こうか。':'今年、何を一番に進めようか。'),'room','新年度の面談');
   }else MX.say(s,'prof',schedule(m),'room','博士論文の予定');
   if(needsReport(s))MX.say(s,'prof','11月第3週のD3発表会は、博士号を取るのに欠かせないよ。単位取得退学で企業に就職するにも必要なんだ。結果が出ていなくても、研究計画を話せばいい。前の週までに、進捗報告の資料を作っておこう。','room','学位に必要な発表');
 }
 if(m.w===opening()&&!t.submitted&&!t.failed){
   const c=candidates(s);
   MX.say(s,'me',openingLine(s,c),'room','博士論文の執筆開始');
 }
 report(s);
 if(m.w===deadlines(s).due)submitThesis(s);
 // A separate submission may be declined between writing and filing.
 // Alert the player once while there is still time to send it elsewhere.
 if(t.progress===4&&!t.submitted&&!t.failed&&!t.passed&&m.w<=deadlines(s).due){
   const need=filingNeed(s,candidates(s));
   if(!need)delete t.filingNotice;
   else if(t.filingNotice!==need){
     t.filingNotice=need;
     MX.say(s,'me','博論は書き上げたけど、このままじゃ提出できない。'+need,'room','博士論文の提出条件');
   }
 }
 publicationMeeting(s);
 reminder(s);
 reviewConversation(s);
 if(t.presented&&t.submitted&&!t.failed){
   if(m.w===defense-1){
     const next=m.force?'今週は予定が埋まっている。移動中に、聞かれそうなことを整理しよう。':advice(s);
     MX.say(s,'me','来週は公聴会。'+next,'room','発表の最終確認');
   }
   if(m.w===defense||t.retry&&m.w===retry)hearing(s);
 }
}
function after(s){
 const t=state(s),m=s.m;
 if(t&&m.y>=5)report(s);
 if(!t||m.y<5||m.w!==deadlines(s).due||t.submitted||t.failed||t.passed||submitThesis(s))return;
 t.failed='博士論文未提出';
 t.history.push({w:m.w,label:t.failed});
 MX.say(s,'prof','提出の締切を過ぎたね。今年度の公聴会には進めない。これからのこと、少し話そうか。','room','博士論文の提出期限');
 globalThis.DCareer?.consultApril?.(s);
}
globalThis.DDegree={publicationNote,publicationTooLate,practiceCanHelp,needsSlides,hearingFigure,writingPlan,filingPlan,issueSchedule,revisionSchedule,submissionAdvice,retryReview,backupFigures,submitThesis,completionStatus,init,restore,menuStatus,calendar,deadlines,needsReport,hint,summary,actions,doAction,choose,week,after,candidates,invitationNote,reminder,discussion,verify,currentPair,pendingReverse};
})();

