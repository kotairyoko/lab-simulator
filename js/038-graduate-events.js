
(function(){
'use strict';
const symposia=[
 ['春の研究会',5,2,5,4],['秋の物理学会',6,4,9,2],['物性若手夏の学校',7,1,8,3],
 ['秋の研究会',10,2,10,4],['春の物理学会',12,4,3,2],['国際会議',2,4,7,2]
];
const C=(key,label,desc='',disabled='')=>({id:'event:'+key,label,desc,disabled});
const friend=s=>MSocial.host(s);
const beamLead=s=>s.m.doc?'prof':'beamD';
function deadlines(s){
 const ext=s.m.lab==='macro', due=ext?MX.at(2,2,1):MX.at(2,1,3);
 return {due,defense:MX.at(2,2,ext?2:1),latest:due-3};
}
const manuscriptReady=t=>t.submitted||t.progress>=4;
function submissionDate(s){
 const {month,week}=MX.cal[deadlines(s).due];
 return month+'月第'+week+'週';
}
// Only the scheduled week (or a recovery break spanning it) files the
// finished manuscript. No extra weekly action, including on the deadline.
function submitThesis(s,leave=false){
 const m=s.m,t=m.thesis,{due,defense}=deadlines(s);
 if(m.doc||m.w<due||t.submitted||t.failed||!manuscriptReady(t))return false;
 t.submitted=true;t.sent=due;
 if(leave)MX.say(s,'me','休養中、修論の提出日だけは先生に会いに行った。','home','提出の日を振り返る');
 handIn(s,'修士論文','修論','先生、修士論文を持ってきました。よろしくお願いします。',
   '表紙に印刷された自分の名前をもう一度見て、両手で修論を先生に手渡した。',
   'うん、確かに受け取りました。おつかれさま。'+
   (continuedThesis(m)?'卒研で始めた研究を、ここまで掘り下げたんだね。':t.projects?.length>1?'最初は別々に見えた研究が、こうして一冊につながったね。':'最初に実験ノートを一緒に開いた頃を思い出すね。よくここまでまとめたね。'));
 if(m.loan&&!m.waiver&&m.w<=defense&&defenseExpected(s))
   MX.say(s,'prof','そうそう、修論発表のあとに、奨学金の返還免除の審査もあるからね。これまでの研究成果と、当日の発表の両方を見てもらうんだよ。','room','修論発表に向けて');
 return true;
}
function handIn(s,degree,short,opening,narration,reply,resubmitting=false){
 const scenes=[
   MX.say(s,'me',opening,'room',degree+(resubmitting?'の再提出':'の提出')),
   MX.say(s,'',narration,'room',(short==='修論'?short:degree)+'の提出完了'),
   MX.say(s,'prof',reply,'room',short+'を受け取って')
 ];
 scenes.forEach((q,i)=>{q.handoff={degree,step:i};});
}
// Freeze the research shown when the slides are edited. Raw data, cosmetic
// edits and the number of times a slide deck was rehearsed are not results.
function phaseCount(p,f){
   if(f.conditionCount!=null)return f.conditionCount;
   // An imported B4 limit remains in the original plot, not in f.points.
   if(p.origin==='b4'&&!f.phase&&f.originalSeries?.length)return WeekEvents.phaseFields({series:f.originalSeries}).length;
   return (f.points?.length||0)+(f.limits?.length||0);
}
function sourceKey(p,f){
   const d=f.key?.startsWith('single:')&&globalThis.MPaper?MPaper.sources(p,f)[0]:p.data[f.data];
   return f.phase||f.key?.startsWith('phase:')?(f.key||'phase')+':'+phaseCount(p,f):
      d?(d.mode==='t1'&&globalThis.MPaper?.observable(f)==='t1fit'?'fit:':'curve:')+MScience.conditionKey(d):f.key||f.title;
}
// Preserve the measurement key for series/award strength, but distinguish
// physical quantities extracted from the very same run. A redraw, title,
// level increase or second extraction of the same quantity adds nothing.
function resultKey(p,f,base=sourceKey(p,f)){
 if(p.kind==='theory'||!base?.startsWith('curve:'))return base;
 const kind=f.resistanceDerivative?'slope':globalThis.MPaper?.observable?.(f)||f.derived;
 return !kind||['single','phase','t1fit','t1rate'].includes(kind)?base:'quantity:'+kind+':'+base;
}
// Experimental data in a theory notebook become presentable once plotted.
// Like ordinary figures, saved comparisons enter the deck on the next edit.
// Changing the model or overlay title does not change the measured series.
function experimentKey(p,o){
 if(p.kind!=='theory'||o?.expId==null)return;
 const d=p.experiments?.[o.expId];
 if(!d?.experiment||!o.ids?.some(i=>globalThis.TheoryData?.matches(p.figs[i],d)))return;
 return MTheory.experimentKey(p,d);
}
function comparisonKeys(p,o){
 if(p.kind==='theory'){
   const key=experimentKey(p,o);
   return key?[key]:[];
 }
 if(!globalThis.MPaper||!o.ids?.length)return [];
 const rows=o.ids.map(i=>p.figs[i]&&MPaper.sources(p,p.figs[i])[0]);
 if(rows.some(d=>!d||d.outside||d.unknownField))return [];
 // The comparison, not merely taking the second measurement, is the result.
 // Neither reordering, adding another replicate nor changing the scan
 // displayed from the same acquisition earns it a second time.
 const keys=[];
 for(let i=0;i<rows.length;i++){
   const d=rows[i];
   for(let j=0;j<i;j++){
     const kind=MPaper.repeatKind(rows[j],d);
     if(!kind)continue;
     const group=kind==='precision'?kind:kind+':'+Number(!!d.fine);
     keys.push(group+':'+MScience.conditionKey(d));
   }
 }
 return keys;
}
function newComparisons(p,known){
 const fresh=new Map();
 for(let i=(p.overlays?.length||0)-1;i>=0;i--){
   const o=p.overlays[i],row={i,title:o.title,overlay:true,added:true};
   for(const key of comparisonKeys(p,o)){
     if(known.has(key)||fresh.has(key))continue;
     fresh.set(key,row);
   }
 }
 return fresh;
}
function slideResults(p){
 const results=new Set();
 for(const f of p.figs){
   const base=sourceKey(p,f),key=resultKey(p,f,base);
   results.add(base);
   results.add(key);
   if(f.edits||f.ai||f.refined)results.add('reanalysis:'+key);
 }
 for(const key of newComparisons(p,results).keys())results.add(key);
 if(p.checked)results.add('verified');
 return JSON.stringify([...results].sort());
}
// Record the lead figure when editing the deck, independent of later analyses.
// Keep just the facts needed for the questions, not another copy of every curve.
function slideFocus(p,f,edition){
 const d=f&&(p.data[f.data]||globalThis.MPaper?.sources?.(p,f)?.[0]);
 const title=f?.title||p.slideTitle||p.title;
 const mode=p.kind==='theory'?'calc':f?.phase||f?.key?.startsWith('phase:')||/相図/.test(title)?'phase':
   d?.mode||f?.mode||(/X線回折/.test(title)?'xrd':/回復|緩和|1\/T[₁1]/.test(title)?'t1':/磁化(?!率)/.test(title)?'mag':p.kind);
 const focus={mode,title,index:p.figs.indexOf(f),base:p.data.indexOf(d),current:d?.currentMA,field:d?.field,reading:!!p.reading,checked:!!p.checked};
 if(f?.sweep43||d?.sweep43)focus.sweepKind=p.key;
 if(mode==='mag'&&d?.crystal44)focus.shielding=true;
 if(f?.beam44)focus.beam44=true;
 if(f?.derived)focus.derived=f.derived;
 if(f?.limits?.length||d?.noTransition)focus.noTransition=true;
 if(f?.resistanceDerivative||f?.derived==='slope'||f?.key?.startsWith('slope:'))focus.slope=true;
 if(mode==='t1'&&f)focus.fit=globalThis.MPaper?.observable(f)==='t1fit';
 // Keep the actual points and temperatures with this deck. Magnetic
 // isotherms and the derivative panel can also change in place.
 if(f?.derived==='mh'||f?.thermal43&&d?.mode==='resist'&&!f.phase)
   focus.edition=edition||globalThis.MPaper?.mutableEdition?.(null,p,f);
 if(f&&!edition)focus.versionLv=f.lv;
 if(mode==='phase'&&f?.points){
   const sweep=f.sweep43&&MSweeps.chart(p,f);
   const series=edition?.series||sweep?.series||f.originalSeries||[{label:'転移温度',points:f.points}];
   focus.edition=JSON.parse(JSON.stringify({
     ...sweep,name:title,kind:'phase',lv:edition?edition.lv:f.lv,xLabel:edition?.xLabel||f.xlabel,yLabel:edition?.yLabel||f.ylabel,
     series,phaseSources:edition?edition.phaseSources:f.phaseSources,rangeChecks:edition?.rangeChecks,
     temperatureCriterion:edition?.temperatureCriterion||(f.phaseSources?'nmr-transition':undefined)
   }));
 }
 return focus;
}
function leadIndex(p,focus){
 if((focus?.overlay||focus?.mode==='phase')&&p.figs[focus.index])return focus.index;
 if(p.figs[focus?.index]?.resistanceDerivative&&p.figs[focus.index].data===focus.base)return focus.index;
 return p.figs[focus?.index]?.title===focus?.title&&Number.isInteger(focus?.index)?focus.index:
   p.figs.findIndex(f=>f.title===focus?.title);
}
function leadDatum(p,focus){
 const f=p.figs[leadIndex(p,focus)];
 return p.data[focus?.base]||p.data[f?.data]||(f&&globalThis.MPaper?.sources?.(p,f)?.[0]);
}
function resultItems(results,prize=false){
 if(!results)return [];
 try{
   const items=JSON.parse(results);
   if(Array.isArray(items))return prize?items.filter(k=>!k.startsWith('reanalysis:')):items;
 }catch{}
 return []; // Older snapshots may have only an opaque ID.
}
function legacyMatch(m,a,b){
 return !!a.title&&a.title===b.title&&!!a.international===!!b.international&&
   (a.project==null||b.project==null||MScience.sameTopic(m,a.project,b.project));
}
// Return the earliest appearance by which all the proposed results had
// been shown. Taking a subset or recombining old slides does not reset
// the clock. A reanalysis counts for a talk, never for a second prize.
function priorWork(m,e,history=m.talks,prize=false,legacy=true){
 const missing=new Set(resultItems(e.results,prize));
 for(const t of history){
   if(!!t.international!==!!e.international||prize&&!t.award)continue;
   let source=t;
   if(t.results==null){
     if(!legacy||prize||!t.title)continue;
     // Link a title-only record once. A newly added result may keep the
     // old title. Its own date must survive filtering by the one-year rule.
     const i=m.talks.indexOf(t);
     source=m.talks.find((x,j)=>j>i&&x.results!=null&&legacyMatch(m,t,x));
     if(!source){
       if(legacyMatch(m,t,e))return t;
       continue;
     }
   }
   if(!MScience.sameTopic(m,source.project,e.project))continue;
   if(source.results===e.results)return t;
   if(!missing.size)continue;
   for(const key of resultItems(source.results,prize))missing.delete(key);
   if(!missing.size)return t;
 }
}
// Read the frozen slide deck. A new analysis can sharpen an argument but
// cannot turn one physical condition into a series after the talk is booked.
function researchStrength(results){
 let items;
 try{items=JSON.parse(results);}catch{return 0;}
 if(!Array.isArray(items))return 0;
 const runs=[...new Set(items.filter(v=>typeof v==='string'&&/^(curve|fit):/.test(v))
   .map(v=>v.slice(v.indexOf(':')+1)))].map(v=>v.split('|'));
 const axes=new Set();
 for(let i=0;i<runs.length;i++)for(let j=0;j<i;j++){
   const a=runs[i],b=runs[j];
   if(a[0]==='xrd'||b[0]==='xrd'){
     if(['mag','resist'].includes(a[0])||['mag','resist'].includes(b[0]))axes.add('phase');
     continue;
   }
   if(a.length!==b.length)continue;
   const diff=a.map((v,k)=>v!==b[k]?k:-1).filter(k=>k>=0);
   if(diff.length===1&&a[diff[0]]&&b[diff[0]])axes.add(diff[0]);
 }
 return Number(runs.length>=2)+Number(axes.size>0)+Number(runs.length>=3&&axes.size>0)+
   Number(axes.size>=2||items.includes('verified')||items.some(v=>/^phase:/.test(v)));
}
function alreadyPresented(m,e){
 return !!priorWork(m,e);
}
// Within each category, title, lead figure and rehearsal level cannot reset
// the clock. Always compare the frozen presentation with *all* earlier talks
// on the day it will be given, not the date the abstract is due.
function expiredTalk(m,e,slides){
 const project=e.project,p=m.projects[project],day=e.day??m.w;
 if(!p)return;
 const saved=slides||e.fixed||deck(m,project);
 if(!saved)return;
 const work={project,international:e.international,results:saved.results??p.slideResults??slideResults(p),title:saved.title};
 return priorWork(m,work,m.talks.filter(t=>{
   // B4's final spring meeting is stored at w=0, one week later in
   // March than the graduate event. It is the same annual meeting.
   return day-t.w>=52||(!e.invited&&!t.invited&&t.name===e.name&&MX.cal[day]?.y>t.y);
 }));
}
function renewal(m,e){
 const p=m.projects[e.project];
 const fresh=!expiredTalk(m,e,proposedSlides(p));
 return fresh?'新しい結果がノートにある。「発表・ゼミ」で資料を更新しよう。':
   p.kind==='theory'?'別条件の計算、初めて示す実験値との比較、再解析。どれか一つを加えて「発表・ゼミ」で資料を更新しよう。':
   '別の物理量を解析するか、条件を変えて測ってみよう。まだ見直していない図の再解析でもいい。結果は「発表・ゼミ」で資料に反映しよう。';
}
// Release the week before any venue, travel or interview is forced. Old
// accepted invitations also pass through here without a no-show penalty.
function skipExpired(s,e,slides){
 if(e.status!=='present'||!expiredTalk(s.m,e,slides))return false;
 e.expired=true;
 if(e.day===s.m.w&&!e.fixed&&!e.invited){
   withdraw(s,e);
   return true;
 }
 e.status='skip';
 MX.say(s,'me',e.name+'には、前に発表した内容のままでは出られない。今回は世話人に連絡して、発表を見送った。次は新しい結果を持っていこう。','room','次の発表に向けて');
 return true;
}
// The submitted edition is immutable. Only the notebooks that contributed
// to the lead study belong in this presentation, in the submitted order.
function archiveFigures(m,e){
 const t=m.thesis,owner=e.archiveProject??e.project;
 if(!e.fixed||!t||!(e.fixed.fromThesis||m.doc&&(e.invited||e.fixed.results===t.results)))return [];
 const refs=t.slideFigures?.length?t.slideFigures:t.submittedFigures||[];
 return refs.filter(r=>m.projects[r.project]?.figs[r.index]&&
   MScience.thesisStudy(m,r.project)===MScience.thesisStudy(m,owner));
}
function panelName(m,r){
 return r.edition?.name||m.projects[r.project].figs[r.index].title;
}
// Use the submitted name and the actual source of each result. A figure
// number alone is ambiguous as soon as a talk spans two notebooks.
function titleAddition(m,e,p,last){
 const lead=e.focus.title,known=new Set(resultItems(last.results)),added=resultItems(e.results).filter(k=>!known.has(k));
 if(added.includes('verified'))return '　― 追加検証の結果';
 const comparison=p.overlays?.find(o=>comparisonKeys(p,o).some(key=>added.includes(key)));
 if(comparison)return comparison.title===lead?'':'　― '+comparison.title;
 const saved=archiveFigures(m,e);
 const refs=saved.length?saved:p.figs.map((f,index)=>({project:e.project,index}));
 for(const r of refs){
   const owner=m.projects[r.project],f=owner.figs[r.index],name=panelName(m,r);
   if(!name||name===lead)continue;
   if(added.includes(resultKey(owner,f)))return '・'+name;
 }
 return added.length&&added.every(k=>k.startsWith('reanalysis:'))?'　― 解析の見直し':'';
}
function presentTitle(m,e,p){
 const last=lastTalk(m,e.project,!!e.international);
 if(!last||alreadyPresented(m,e)||!last.title?.includes(e.focus.title))return;
 e.title+=titleAddition(m,e,p,last);
}
// Older histories keep their scores, order and saved work. Correct only
// display text that can be reconstructed from the recorded deck.
function talkTitle(m,t){
 const lead=t.lead,title=t.title||'';
 if(!lead||!t.results)return title;
 if(t.invited&&title.endsWith('　'+lead+'・'+lead))return title.slice(0,-lead.length-1);
 if(!title.endsWith('　― 解析の見直し'))return title;
 const booking=m.meetings?.list?.find(e=>e.fixed&&e.day===t.w&&e.name===t.name);
 const prior=m.talks.findLast(a=>a.w<t.w&&!!a.international===!!t.international&&MScience.sameTopic(m,a.project,t.project));
 if(!booking||!prior?.results||!m.projects[t.project])return title;
 const extra=titleAddition(m,{...booking,focus:{title:lead},results:t.results},m.projects[t.project],prior);
 return extra.startsWith('・')?booking.fixed.title+extra:title;
}
// Figure indices are stable within a notebook. Track the visible figures
// separately from physical quantities. A new rendering is not a new experiment.
// Compare coordinates separately from novelty. Refining an existing point
// can change a slide without changing the number of conditions or its score.
function phaseContent(f){
 const series=f.series||f.originalSeries||[{points:f.points,unresolved:f.unresolved}];
 const curves=series.map(v=>[v.branch||(/測定下限/.test(v.label)?'limit':''),v.points,v.unresolved||[]]);
 const ranges=(f.phaseSources||[]).filter(v=>v.temperatureRange).map(v=>[v.branch,v.currentMA??v.fieldT,v.temperatureRange]);
 return JSON.stringify([curves,ranges]);
}
function figMark(p,f,edition){
 const parts=[resultKey(p,f),f.edits||0,Number(!!f.ai),Number(!!f.refined)];
 if(f.derived==='mh')parts.push(f.dataIndices?.join(','));
 const mark=parts.join('/');
 return f.phase||f.key?.startsWith('phase:')?mark+'|plot='+phaseContent(edition||f):mark;
}
function matchesFigure(p,f,mark,edition){
 const now=figMark(p,f);
 if(mark===now)return true;
 // Old decks only saved coordinates for the lead. For other figures,
 // fall back to the original metadata until the next slide edit.
 return !!mark&&now.startsWith(mark+'|plot=')&&(!edition||phaseContent(edition)===phaseContent(f));
}
function figureChanges(p,snapshot,results,focus){
 const known=new Set();
 try{for(const k of JSON.parse(results||'[]'))known.add(k);}catch{}
 const changes=[];
 p.figs.forEach((f,i)=>{
   const key=resultKey(p,f);
   const fresh=snapshot?!snapshot[i]:!known.has(key);
   const edit=snapshot?!matchesFigure(p,f,snapshot[i],focus?.index===i?focus.edition:null):(f.edits||f.ai||f.refined)&&!known.has('reanalysis:'+key);
   if(fresh||edit)changes.push({i,title:f.title,added:fresh});
 });
 changes.push(...new Set(newComparisons(p,known).values()));
 return changes;
}
function upcomingTalk(m,index){
 return m.meetings?.list?.filter(e=>e.status==='present'&&e.day>m.w&&e.project===index).sort((a,b)=>a.day-b.day)[0];
}
function lastTalk(m,index,international){
 return m.talks.findLast(t=>(international==null||!!t.international===!!international)&&MScience.sameTopic(m,t.project,index));
}
function audienceFor(m,index,e=upcomingTalk(m,index)){
 return !!(e||lastTalk(m,index))?.international;
}
// The first plot only guides the audience. The whole deck determines credit.
function leadAdvice(m,p){
 const index=m.projects.indexOf(p),last=lastTalk(m,index,audienceFor(m,index));
 if(!last?.results)return;
 let known;
 try{known=new Set(JSON.parse(last.results));}catch{return;}
 return (f,overlay)=>{
   if(overlay){
     const fresh=comparisonKeys(p,f).filter(k=>!known.has(k));
     if(fresh.length&&p.kind==='theory')return '前回になかった実験値を計算と比較できます。';
     if(fresh.some(k=>k.startsWith('precision:')))return '標準精度と高精度の測定結果を比べられます。';
     if(fresh.length)return '別々に測った結果を重ね、再現性を示せます。';
     if(f.ids?.some(i=>p.figs[i]&&!known.has(resultKey(p,p.figs[i]))))return '前回から増えた結果を並べて示せます。';
     return '';
   }
   const key=resultKey(p,f);
   if(!known.has(key))return '主図にすると前回との違いが伝わります。';
   if((f.edits||f.ai||f.refined)&&!known.has('reanalysis:'+key))return '前回からの解析の見直しを示せます。';
   return '';
 };
}
function priorPrize(m,index,results,international){
 return !!priorWork(m,{project:index,results,international},m.talks,true);
}
// Presentation credit and prize eligibility have different histories.
// Compare the results on the slides, never just the title or the lead figure.
function prizeAdvice(m,index,results,previous,updated=false,international=audienceFor(m,index)){
 const p=m.projects[index];
 if(!p||!results||!m.talks?.some(t=>t.award&&!!t.international===international&&MScience.sameTopic(m,t.project,index)))return '';
 const fresh=p.kind==='theory'?'新しい計算条件の結果や、初めて示す実験値との比較図':'別の条件で測った結果、新しく解析した物理量の図、初めて示す精度や再現性の比較図など';
 if(priorPrize(m,index,results,international)){
   const repeat=alreadyPresented(m,{project:index,results,international});
   return (repeat?'同じ成果の再発表です。':'再解析は新しい発表実績になります。')+
     '今の内容は再受賞の対象外です。'+fresh+'を資料に加えましょう。';
 }
 if(previous&&priorPrize(m,index,previous,international)&&!alreadyPresented(m,{project:index,results,international}))
   return updated?'新しい結果を反映しました。再び賞を狙えます。':'新しい結果を反映すれば、再び賞を狙えます。';
 return '';
}
function revisionAdvice(m,p,previous,updated=false){
 const index=m.projects.indexOf(p);
 const results=updated?p.slideResults:slideResults(p);
 if(results===previous)return '';
 const note=prizeAdvice(m,index,results,previous,updated);
 return note?'\n'+(audienceFor(m,index)?'【国際会議】':'【国内】')+note:'';
}
// Model the actual next slide save, including an edited lead and older
// talks identified only by title. No item consumption or random rolls.
function proposedSlides(p){
 const results=slideResults(p);
 const lead=p.overlays?.[p.nextOverlay]||p.figs[p.nextLead]||p.figs.at(-1);
 const topic=({magnet:'磁性体の磁気転移',metal:'超伝導体の転移温度'})[p.key]||MScience.themeEvidence(p,null,results)?.subject||p.title;
 const title=lead?.title&&topic!==lead.title?topic+'　'+lead.title:topic;
 return {results,title};
}
function updateTooLate(m,e){
 if(e.status!=='present'||e.day!==m.w+1||e.fixed)return false;
 const p=m.projects[e.project];
 return !!p&&(!p.figs.length||!!expiredTalk(m,e,proposedSlides(p)));
}
// Compare the *entire* proposed deck with past talks, using the same snapshots
// as the venue. A new title, polished drawing or different lead is not enough.
function slideForecast(m,index,e,international){
 const p=m.projects[index],saved=deck(m,index);
 if(!saved||!p.figs.length)return '';
 if(e?.fixed)return '申込時の資料を使用。今週の更新は今回の発表には反映されません。';
 const {results,title}=proposedSlides(p);
 const again=alreadyPresented(m,{project:index,results,title,international});
 const now=alreadyPresented(m,{project:index,...saved,international});
 const prize=prizeAdvice(m,index,results,saved.results,false,international);
 if(!again&&!now&&results===saved.results)return prize;
 if(e&&expiredTalk(m,e,{results,title}))return '更新しても発表期限を過ぎています。'+(p.kind==='theory'?'新しい計算、実験値との比較、再解析のいずれかが必要です。':'別の測定条件、新たな解析結果、初めて示す精度や再現性の比較図などが必要です。');
 if(again){
   const repeat='更新後も再発表。主図の差し替えや同じ物理量の描き直しだけでは、成果は変わりません。';
   return repeat+(p.kind==='theory'?'':'同じ条件で測り直したら、精度の違いや再現性を示す比較図を初めて発表すると実績になります。');
 }
 const changes=addedResult(p,saved);
 const leadTip=now&&changes?.index>=0?(changes.overlay?'未反映の比較図':'未反映の図')+'を主図にすると前回との違いが伝わります。':'';
 const update=index!==m.active?'「'+p.title+'」の「発表資料を更新する」':
   (m.slides>=10||reviewingTalk({m})?'発表資料を更新する':'発表資料を作成・改善');
 return (now?'今の資料は再発表。':'')+update+'から変更を反映できます。'+leadTip+(prize||'更新後は新しい成果として発表できます。');
}
function bookedTalks(m){
 return (m.meetings?.list||[]).filter(e=>e.status==='present'&&e.day>m.w).sort((a,b)=>a.day-b.day);
}
// Describe the registered edition, independent of the editable deck or
// the currently open project. Compare against the same audience as at play.
function fixedStatus(m,e){
 const deck=e?.fixed;
 if(!deck)return;
 const submitted=archiveFigures(m,e);
 const panels=submitted.map(r=>panelName(m,r));
 const thesis=!!(deck.fromThesis||submitted.length);
 const status=expiredTalk(m,e)?'期限切れ':alreadyPresented(m,{...e,...deck})?'再発表':
   lastTalk(m,e.project,!!e.international)?'新しい成果あり':'初回発表';
 return {label:thesis?'修論資料':'申込時の資料',level:deck.slides,status,
   figures:panels.length?panels:[deck.focus?.title||deck.title].filter(Boolean)};
}
function slideStatus(m,index=m.active,meeting){
 const p=m.projects[index],saved=deck(m,index);
 const upcoming=meeting||upcomingTalk(m,index),international=audienceFor(m,index,upcoming);
 const last=lastTalk(m,index,international);
 const lead=saved?.focus.title||'';
 const next=p.overlays?.[p.nextOverlay]?.title||p.figs[p.nextLead]?.title||p.figs.at(-1)?.title||'';
 const pending=figureChanges(p,saved?.figMarks,saved?.results,saved?.focus);
 const unverified=!!p.checked&&!saved?.results?.includes('"verified"');
 const since=last?figureChanges(p,last.project===index?last.figMarks:null,last.results):[];
 const added=since.filter(x=>x.added);
 const sameLead=!!(lead&&last&&(last.lead?last.lead===lead:last.title?.includes(lead)));
 const history=[false,true].map(international=>!!saved&&alreadyPresented(m,{...saved,project:index,international}));
 const repeat=history[Number(international)];
 const audiences=history.some(Boolean)?'国内　'+(history[0]?'発表済み':'初回')+'　／　国際　'+(history[1]?'発表済み':'初回'):'';
 const booking=bookedTalks(m)[0];
 return {lead,next,last,pending,unverified,since,added,sameLead,repeat,booking,audiences,audience:international?'国際会議':'国内',forecast:slideForecast(m,index,upcoming,international)};
}
function saveSlides(p,lead,overlay,s){
 if(s?.m)p.slideWeek=s.m.w;
 p.slideResults=slideResults(p);
 p.slideFigMarks=p.figs.map(f=>figMark(p,f));
 p.slideFocus=slideFocus(p,lead);
 // Only an explicitly selected overlay becomes the lead of the deck.
 // The first source still identifies the measurement for follow-up work.
 if(overlay){
   p.slideFocus.title=overlay.title;
   p.slideFocus.overlay=overlay;
   p.slideFocus.comparison=overlay.comparison;
   if(p.slideFocus.mode==='spectrum')p.slideFocus.peaks=globalThis.MOverlay?.peakInfo?.(p,overlay,s);
 }
}
function deckFocus(p,title){
 return p.slideFocus?.title===title?p.slideFocus:slideFocus(p,p.figs.find(f=>f.title===title)||{title});
}
function deck(m,index){
 const p=m.projects[index];
 const active=m.active===index,slides=active?m.slides:p.slides;
 if(!slides||!p.figs.length)return null;
 const title=(active?m.slideTitle:p.slideTitle)||p.figs[0].title;
 const focus=deckFocus(p,title);
 // A broad project name can mention two techniques even if the deck shows
 // just one. Lead with the material and name only the result on the slide.
 const results=p.slideResults??slideResults(p);
 const theme=MScience.themeEvidence(p,null,results);
 const subject=({magnet:'磁性体の磁気転移',metal:'超伝導体の転移温度'})[p.key]||theme?.subject||p.title;
 return {slides,focus,results,figMarks:p.slideFigMarks,title:subject===title?title:subject+'　'+title};
}
// A doctoral student can present the submitted master's work even if the
// ordinary conference slides for this project still show the B4 results.
function archiveProject(m){
 const t=m.thesis;
 return t?.slides&&!t.draft?defenseLead(m)?.project??t.project:t?.project;
}
function thesisDeck(m){
 const t=m.thesis,lead=defenseLead(m),p=m.projects[archiveProject(m)],f=p?.figs[lead?.index];
 if(!t.slides||t.draft||!f)return p?deck(m,t.project):null;
 const source=lead.edition?{...f,title:lead.edition.name,resistanceDerivative:!!lead.edition.upperPanel}:f;
 const focus=slideFocus(p,source,lead.edition);focus.index=lead.index;
 focus.versionLv=thesisLevel(t,lead);
 return {fromThesis:true,slides:t.slides,focus,results:t.results??slideResults({...p,overlays:[]}),title:t.title+'　'+source.title};
}
// An identical opening figure says nothing about the remaining slides.
function distinctArchive(regular,saved){
 return !regular||regular.results!==saved.results||regular.focus?.title!==saved.focus?.title||
   regular.focus?.index!==saved.focus?.index||regular.slides!==saved.slides||
   regular.focus?.versionLv!==saved.focus?.versionLv;
}
// Group frozen results once, retaining the performances in chronological order.
// Old saves without a result snapshot can only be linked by title.
function talkGroups(m){
 const groups=[],seen=new Map(),legacy=[],history=[];
 for(const t of m.talks||[]){
   const index=legacy.findIndex(old=>legacyMatch(m,old,t));
   const previous=t.results!=null&&priorWork(m,t,history,false,false);
   let group=seen.get(previous)||seen.get(legacy[index]);
   if(!group){group=[];groups.push(group);}
   group.push(t);
   seen.set(t,group);
   if(t.results!=null){
     if(index>=0)legacy.splice(index,1);
     history.push(t);
   }else if(t.title&&index<0)legacy.push(t);
 }
 return groups;
}
// Keep the first presentation rule for conference eligibility, scholarships,
// master's grades and interviews. The doctoral evaluation uses the whole group.
function creditedTalks(m){
 return talkGroups(m).map(group=>group[0]);
}
// The notebook may contain results added after B4's last talk. A save
// predating the talk snapshot still knows which figures were on the slides.
function b4Results(p,r,snapshot){
 const keys=snapshot?.keys||r?.slideFigures;
 if(!keys)return slideResults(p);
 const figs=p.figs.filter(f=>keys.includes(f.key)).map(f=>{
   if(!f.key?.startsWith('phase:'))return f;
   const prepared=r.slideEditions?.[f.key];
   const count=snapshot?.phaseCounts?.[f.key];
   // Before v153 a three-field diagram with a limit could save as just two.
   // Trust a valid frozen count even after the slides are edited again.
   if(count>=3)return {...f,conditionCount:count};
   if(prepared?.series && (count==null || count===prepared.series[0].points.length))
     return {...f,conditionCount:WeekEvents.phaseFields(prepared).length};
   return count==null?f:{...f,conditionCount:count};
 });
 return slideResults({...p,figs});
}
function init(s){
 const m=s.m;
 m.separateQuantities=true;
 m.talks=[];
 const b4=m.projects[0];
 if(b4?.slides){
   const lead=b4.figs.find(f=>f.title===b4.slideTitle)||b4.figs[0];
   b4.slideFocus=slideFocus(b4,lead,s.research?.slideEditions?.[lead?.key]);
   b4.slideResults=b4Results(b4,s.research);
   b4.slideFigMarks=b4.figs.map(f=>!s.research?.slideFigures||s.research.slideFigures.includes(f.key)?figMark(b4,f,s.research?.slideEditions?.[f.key]):null);
 }
 if(s.flags?.conference&&!s.flags?.missedConference&&!s.flags?.conferenceProxy)
   m.talks.push({title:s.flags.conferenceTitle||'卒業研究の成果',name:'春の物理学会',y:0,w:0,award:'',international:false,project:0,
     results:b4&&s.flags.conferenceDeck?b4Results(b4,s.research,s.flags.conferenceDeck):b4?.slideResults});
 m.thesis={progress:0,slides:0,submitted:false,presented:false,score:0,title:'',project:null,answers:[]};
 m.meetings={list:[],attended:0,facility:0,trips:0,quiz:null,julyFrom:2};
 addMeetings(m,1,2);
}
// Schedule by meeting year. International abstracts are normally due the
// preceding February. Old M2 saves may already have passed that deadline.
function addMeetings(m,first,last,internationalOnly=false){
 const list=m.meetings.list;
 for(let y=first;y<=last;y++)symposia.forEach(([name,a,b,c,d],i)=>{
   const international=i===5;
   if(internationalOnly&&!international||international&&y===1)return;
   const day=MX.at(y,c,d);
   if(day<1||list.some(e=>e.day===day))return;
   let invite=MX.at(international?y-1:y,a,b);
   if(international&&invite<m.w&&y===m.y)invite=MX.at(y,4,2);
   list.push({name,invite,day,international,summer:i===2,status:'open'});
 });
 list.sort((a,b)=>a.day-b.day);
}
function enterDoctor(s){
 const m=s.m;
 restoreQuantities(s);
 if(m.doc)addMeetings(m,3,MX.cal[MX.limit(m)].y);
}
function continuing(m){
 if(m.y===2)return m.career?.route==='phd'&&m.thesis.submitted&&m.thesis.presented;
 return m.y>=5&&m.y<7&&!m.doc?.degree?.passed;
}
// Keep the thesis writing and defense period clear for M2 and D3.
const thesisYear=y=>y===2||y===5;
const thesisSeason=d=>thesisYear(d?.y)&&[10,11,12,1,2].includes(d.month);
const lastBeam=y=>MX.at(y,thesisYear(y)?8:2,3);
const beamChoice=q=>q.choices?.some(c=>c.id==='event:trip'||c.id?.startsWith('event:beam'));
// At the start of the final trip a submitted paper may still change the
// destination. Once the trip is chosen or skipped there is no new slot.
function beamAhead(s){
 const m=s.m,last=lastBeam(MX.cal[MX.limit(m)].y);
 return m.lab==='beam'&&(m.w<last||m.w===last&&m.stage==='plan'&&!m.force&&!declined(m,last)&&
   (m.life?.seenWeek!==m.w||m.queue.some(beamChoice)));
}
function reportSlot(s,w){
 const d=MX.cal[w];
 return d?.month===11&&d.week===3&&!!globalThis.DDegree?.calendar?.(s,w).includes('D3発表会');
}
function beamStart(s,w){
 const d=MX.cal[w];
 return s.m.lab==='beam'&&d?.week===3&&[5,8,11,2].includes(d.month)&&!thesisSeason(d)&&!reportSlot(s,w);
}
function beamHint(s){
 const m=s.m,index=m.beamRequest??m.beamProject,p=m.projects[index];
 if(m.lab!=='beam'||p?.kind!=='arpes'||m.force)return '';
 let w=m.w+1;
 const limit=MX.limit(m);
 while(w<=limit&&!beamStart(s,w))w++;
 if(w>limit)return '';
 const next=MX.cal[w];
 const date=(next.y===m.y?'':'来年度の')+next.month+'月第3・4週';
 const target=m.active===index?'':'「実験」で「'+p.title+'」に戻ろう。';
 const task=p.prep>=6?'試料の準備はできた。先行研究を読んで、比べたい温度と方向を絞ろう。':
   p.prep?'へき開を練習しておこう。試料の準備が進むほど、分散の図もきれいに仕上がる。':
   '「施設実験の準備」で、結晶を割ってきれいな面を出す練習をしよう。';
 return '次の施設実験は'+date+'だ。'+target+task;
}
const declined=(m,start)=>m.meetings.skippedTrips?.includes(start);
function booked(e){return e.status==='present'||(!e.international&&e.status==='listen')}
// Base cost, supervisor's trust, other current lab members' trust.
// Off campus the same base cost also applies to presentation skill.
const penalties={
 'コロキ':[10,5,2],'研究室全体発表会':[15,8,3],'修士中間発表':[20,10,5],
 workshop:[15,10,3],summer:[10,5,2],physics:[25,15,8],international:[35,20,10],
 invited:[35,25,10],abroad:[40,30,15]
};
function meetingKind(e){
 if(e.invited)return e.international?'abroad':'invited';
 if(e.international)return 'international';
 if(e.summer)return 'summer';
 return e.name.includes('物理学会')?'physics':'workshop';
}
function penalty(s,kind,external,early=false){
 const [cost,advisor,other]=penalties[kind].map(n=>early?Math.ceil(n/2):n);
 MX.gain(s,'energy',-cost);
 if(external)MX.gain(s,'talk',-cost);
 const prof=s.m.lab==='home'?'prof':s.m.lab+'Prof';
 for(const {id} of MSocial.members(s))if(s.bonds[id]>0)MX.bond(s,id,-(id===prof?advisor:other));
}
const inviteRisk='当日に講演できないと、今後は助教公募に応募できず、大学や研究機関の内定も取り消される。';
function cancellationNote(e){
 if(e.status!=='present')return '聴講の取り消し。再申込はできない。';
 return e.invited?'世話人に事情を伝え、講演を辞退する。':'主催者に連絡して、発表を取り下げる。再申込はできない。';
}
function withdraw(s,e,trip=false){
 if(!booked(e))return;
 const m=s.m,mt=m.meetings,early=e.day>m.w,talk=e.status==='present';
 e.status='skip';
 if(!talk){
   e.listenCancelled=true;
   MX.say(s,'me',e.name+'の聴講を取り消した。','room',e.name);
   return;
 }
 if(early)e.cancelled=true;
 else e.missed=true;
 penalty(s,meetingKind(e),true,early);
 if(early){
   MX.say(s,'me',e.name+(e.invited?'の世話人に事情を説明して、講演を辞退した。':'の発表を取り下げた。')+'一緒に準備してくれたみんなにも、きちんと謝ろう。','room',e.name);
   return;
 }
 const reason=e.expired?'新しい成果を資料に反映できないまま、'+e.name+'の当日を迎えてしまった。主催者にお詫びして、発表を取り下げた。':
   trip?'施設実験を優先して、発表当日に取り下げの連絡を入れた。':
   e.invited?'資料が仕上がらず、招待講演に穴をあけてしまった。世話人の方に電話でお詫びした。':
   e.international?'ポスターが間に合わなかった。主催者に発表取り下げの連絡を入れた。':
   '資料が間に合わなかった。プログラムに自分の名前が残ったまま、次の発表が始まった。';
 MX.say(s,'me',reason,e.international||e.invited||trip?'room':'classroom',e.name);
 const repeated=s.flags.conferenceProxy||mt.list.some(x=>x!==e&&x.missed&&x.day<m.w);
 if(e.invited){
   mt.inviteBlockedThrough=m.w+52;
   MX.say(s,'me','世話人から連絡があった。これから一年は、招待講演の依頼を見送るそうだ。','room',e.name);
   globalThis.DCareer?.missInvitation(s);
 }else{
   MX.say(s,'prof',repeated?'前にも同じことがあったね。君のために発表の時間を空けてくれた人がいる。次の申し込みの前に、準備の進め方を一緒に見直そう。':
     '共同研究者も、当日まで準備してくれた世話人もいるんだよ。難しいと思ったら、もっと早く相談してほしかったな。','room','発表を終えられずに');
 }
}
function ready(m,e){
 const slides=m.projects[e.project]&&(e.fixed||deck(m,e.project));
 return !!slides&&!expiredTalk(m,e,slides);
}
// Archived decks and fixed bookings from older saves keep their original
// material. For live decks, point out an actual unseen result.
function slideUpdate(m,e){
 if(!e||e.status!=='present'||e.fixed||e.day<=m.w||e.day>m.w+5)return;
 const p=m.projects[e.project],saved=p&&deck(m,e.project);
 if(!saved?.results)return;
 if(expiredTalk(m,e,proposedSlides(p)))return;
 const change=addedResult(p,saved);
 if(!change||alreadyPresented(m,{project:e.project,international:e.international,results:slideResults(p),title:saved.title}))return;
 return {...change,repeat:alreadyPresented(m,{...saved,project:e.project,international:e.international})};
}
function addedResult(p,saved){
 let known;
 try{known=new Set(JSON.parse(saved.results));}catch{return;}
 const comparison=newComparisons(p,known).values().next().value;
 if(comparison)return {index:comparison.i,overlay:true,result:'比較図「'+comparison.title+'」'};
 let index=-1,review=-1;
 for(let i=p.figs.length-1;i>=0;i--){
   const f=p.figs[i],key=resultKey(p,f);
   if(!known.has(key)){index=i;break;}
   if(review<0&&(f.edits||f.ai||f.refined)&&!known.has('reanalysis:'+key))review=i;
 }
 if(index<0)index=review;
 if(index<0&&(!p.checked||known.has('verified')))return;
 const result=index<0?'追加検証の結果':(index===review?'見直した':'')+'図'+(index+1)+'「'+p.figs[index].title+'」';
 return {index,result};
}
function slideReminder(s,booking){
 const m=s.m;
 if(m.force||m.career?.pending!=null||m.theory?.jobs?.some(j=>j.method===0)||beamStart(s,m.w)||m.meetings.facility===m.w)return;
 for(const e of booking?[booking]:m.meetings.list){
   if(e.updateNoted)continue;
   const tip=slideUpdate(m,e);
   if(!tip)continue;
   const p=m.projects[e.project];
   const awarded=!e.invited&&priorPrize(m,e.project,p.slideResults,e.international);
   if(!tip.repeat&&!awarded)continue;
   // The weekly action card stays visible. Do not ask about the same
   // unadded result at every conference when the player chose to wait.
   const revision=slideResults(p);
   if(p.lastSlideSuggestion===revision)continue;
   p.lastSlideSuggestion=revision;
   e.updateNoted=true;
   const when=e.day===m.w+1?'来週の'+e.name+'、':e.name+'まであと'+(e.day-m.w)+'週やね。';
   const previous=tip.repeat?'今の資料だと前と同じ発表になるね。':'';
   const effect=awarded?(priorPrize(m,e.project,revision,e.international)?
     'を加えたら新しい発表実績になるよ。再受賞には別の条件の結果や、'+
       (p.kind==='theory'?'初めて示す実験値との比較がほしいね。':'新しく解析した物理量の図がほしいね。'):
     'を加えたら、また賞を狙えるよ。'):'を加えたら新しい成果として話せるよ。';
   const updated=figureChanges(p,p.slideFigMarks,p.slideResults).filter(x=>x.added).length;
   const change=updated?'資料を作ったあとで図が'+updated+'枚増えてるよ。':'';
   const topic=e.project===m.active?'':'「'+p.title+'」の発表だね。';
   const line=when+topic+previous+change+tip.result+effect;
   const title='発表資料の見直し';
   if(tip.index<0||p.nextLead!=null||p.nextOverlay!=null){
     MX.say(s,'prof',line+'　「発表・ゼミ」で1週あれば資料を更新できるよ。','room',title);
   }else{
     MX.ask(s,'prof',line+'この図を最初に見せてみる？',[
       {id:(tip.overlay?'sci:overlayLead:':'sci:lead:')+tip.index,config:{deckFor:e.project},label:'この図を主図に選ぶ',desc:'このあと「発表・ゼミ」で発表資料を更新しよう。更新に1週。'},
       {id:'sci:stay',label:'今はそのままにする',desc:'本番の前の週まで、資料は更新できる。'}
     ],'room',title);
   }
   return;
 }
}
// Ver.88 kept the comparison title and series on the lead slide, but not
// in its identity. Only repair evidence explicitly shown there, never infer
// older slides from all comparisons now in the notebook or reroll any award.
function restoreComparison(p,o,results){
 const key=experimentKey(p,o);
 if(!key||typeof results!=='string'||results.includes(JSON.stringify(key)))return results;
 try{
   const keys=JSON.parse(results);
   if(Array.isArray(keys))return JSON.stringify([...keys,key].sort());
 }catch{}
 return results;
}
// Through v106, the raw spectrum and its derived quantities shared a key.
// Upgrade each snapshot from its own saved indices, never from the current
// list of figures alone. A linewidth plotted later must remain new.
function restoreQuantities(s){
 const m=s.m;
 if(m.separateQuantities)return;
 const thesis=m.thesis,submitted=thesis?.results;
 const migrate=(p,results,marks,indices)=>{
   if(!p?.figs?.length||p.kind==='theory'||!results||!(marks||indices))return results;
   let keys;
   try{keys=new Set(JSON.parse(results));}catch{return results;}
   const moved=new Set(),kept=new Set();
   let changed=false;
   for(const [i,f] of p.figs.entries()){
     const mark=marks?.[i];
     if(!mark&&!indices?.has(i))continue;
     const base=sourceKey(p,f),key=resultKey(p,f,base);
     if(!keys.has(base)||mark&&!mark.startsWith(base+'/'))continue;
     const edited=mark&&!mark.endsWith('/0/0/0'),old='reanalysis:'+base;
     if(key===base){if(edited)kept.add(old);continue;}
     changed=true;
     keys.add(key);
     if(mark)marks[i]=key+mark.slice(base.length);
     if(edited&&keys.has(old)){
       keys.add('reanalysis:'+key);
       moved.add(old);
     }
   }
   for(const old of moved)if(!kept.has(old))keys.delete(old);
   return changed?JSON.stringify([...keys].sort()):results;
 };
 const refs=thesis?.submittedFigures||thesis?.slideFigures;
 const source=archiveProject(m);
 const submittedIds=refs&&new Set(refs.filter(r=>r.project===source).map(r=>r.index));
 if(submitted)thesis.results=migrate(m.projects[source],submitted,null,submittedIds);
 for(const [i,p] of (m.projects||[]).entries()){
   if(p.slideResults)p.slideResults=migrate(p,p.slideResults,p.slideFigMarks);
   const upgrade=(t,indices)=>{
     if(!t?.results)return;
     if(!t.figMarks&&submitted&&i===source&&t.results===submitted&&t.title?.startsWith(thesis.title))
       indices=submittedIds;
     t.results=migrate(p,t.results,t.figMarks,indices);
   };
   for(const t of m.talks||[])if(t.project===i){
     const keys=t.y===0&&s.flags?.conferenceDeck?.keys;
     upgrade(t,keys?new Set(p.figs.map((f,k)=>keys.includes(f.key)?k:-1)):null);
   }
   for(const e of m.meetings?.list||[])if(e.project===i){upgrade(e);upgrade(e.fixed);}
 }
 m.separateQuantities=true;
}
// A v17 save can be between the invitation and the player's reply, or
// already booked for July. Never rewrite a finished meeting or its rewards.
function restoreMeetings(s){
 const m=s.m;
 restoreThesisSelection(s);
 restoreQuantities(s);
 restoreProbeQuestions(m);
 for(const [i,p] of (m.projects||[]).entries()){
   if(p.kind!=='theory'||!p.overlays?.length)continue;
   if(p.slideFocus?.overlay)p.slideResults=restoreComparison(p,p.slideFocus.overlay,p.slideResults);
   for(const t of m.talks||[]){
     if(t.project!==i||!t.lead||!t.results)continue;
     const o=p.overlays.find(o=>o.expId!=null&&o.title===t.lead);
     if(o)t.results=restoreComparison(p,o,t.results);
   }
   for(const e of m.meetings?.list||[]){
     if(e.project!==i||e.status!=='present')continue;
     for(const saved of [e,e.fixed])if(saved?.focus?.overlay)saved.results=restoreComparison(p,saved.focus.overlay,saved.results);
   }
 }
 if(m.lab==='theory'&&m.queue.length){
   const b4=m.projects.find(p=>p.origin==='b4');
   if(b4)for(const q of m.queue)if(q.title==='コロキ'&&q.text?.startsWith('「'+(b4.slideTitle||b4.title)+'」を映した。'))
     q.text=q.text.replace('どうしてその近似を選ぶんですか？',colloquiumQuestion(b4));
   const soon=m.meetings?.list.find(e=>e.status==='present'&&e.day===m.w+2);
   const note=soon&&m.queue.find(q=>q.title===soon.name+'の準備');
   if(note&&!ready(m,soon))note.text=handReminder(s,soon)||note.text;
   recoverHandDecks(s);
 }
 if(m.doc){
   for(const [project,p] of m.projects.entries()){
     const t=p.literature?.trial;
     if(!t)continue;
     const f=p.figs[t.source],d=readingDatum(p,f);
     if(!d)continue;
     if(!t.reported)restoreReadingTrial(m,project,p,t,f,d);
     // Pre-145 saves may point at an EDC from the right exposure or
     // ask about an angular gap on a single cut. Preserve earned credit.
     if(t.done&&t.target&&d.mode==='arpes'&&readingKind(p,p.figs[t.figure])!==readingKind(p,f)){
       const match=trialFigure(p,t);
       if(match>=0)t.figure=match;
     }
     // Keep the figure picked for an existing reanalysis. Correct its
     // scientific question and any still-open instruction together.
     if(!t.target&&(!t.done||t.subject==='ギャップ')){
       const mode=readingMode[t.subject],limit=readingLimit(t.subject,d,f);
       if((limit||mode&&mode!==d.mode)&&t.question===readingChecks[t.subject]?.[0]){
         const [question,check,answer]=limit||defaultPuzzle(p,d);
         const line=m.queue.find(q=>q.title==='次の一手をノートに'&&q.figure?.project===project&&q.figure.index===t.source);
         const plan='図'+(t.source+1)+'　'+check+'。';
         if(line&&t.plan)line.text=line.text.replace(t.plan,plan);
         Object.assign(t,{question,answer,plan});
       }
     }
     if(t.done){
       const line=m.queue.find(q=>q.title==='文献の問いを自分の図で'&&q.figure?.project===project);
       if(line&&d.mode==='arpes'&&p.figs[t.figure]){
         line.figure.index=t.figure;
         line.text=trialResult(p,t);
       }
       continue;
     }
     if(!t.target)continue;
     if(p.key==='synth'){
       Object.assign(t.target,{crystal44:true,fine:false});
       delete t.target.refineGrid;
       t.key=MScience.conditionKey(t.target);
       t.plan=trialPlan(p,t.target,t.source);
       // A pre-144 notebook can already contain the requested figure.
       const index=trialFigure(p,t);
       if(index>=0)Object.assign(t,{done:m.w,figure:index});
     }
     if(p.rangeTest&&t.target.fixedRange==null){
       // An omitted flag in a pre-143 trial's condition key meant automatic.
       t.target.fixedRange=false;
       t.plan=trialPlan(p,t.target,t.source);
     }
     if(t.precision)continue;
     const question=axisQuestion({axis:t.axis,d,f});
     if(question)t.question=question;
     t.precision=true;
   }
   const pending=m.queue.find(q=>q.title==='文献から生まれた問い'&&!(q.readingVersion>=5)&&
     q.choices?.some(c=>c.id==='event:reading:measure'||c.id==='event:reading:review'));
   if(pending){
     const p=m.projects[m.active],ways=p.literature?.recent?.length&&readingRoutes(s,p);
     if(ways){
       const fresh=trialPrompt(s,true);
       if(fresh){
         m.queue.pop();
         Object.assign(pending,{text:fresh.text,choices:fresh.choices,figure:fresh.figure,readingVersion:fresh.readingVersion});
       }
     }
   }
 }
 // Retire impossible legacy questions without losing a completed follow-up.
 for(const [i,p] of (m.projects||[]).entries()){
   const q=p.nextExperiment;
   if(!q)continue;
   const base=p.data[q.base];
   if(!q.reported&&!q.quantity){
     const talk=m.talks?.find(a=>a.project===i&&a.w===q.w);
     const lead=talk?.lead&&p.figs.find(f=>f.data===q.base&&f.title===talk.lead);
     if(lead?.derived){
       q.quantity=lead.derived;
       const previous=p.figs[q.figure];
       if(q.done&&previous){
         // Keep the original acquisition. Only replace the linked panel.
         const index=followUpPanel(p,q,q.figure);
         if(index!==q.figure){
           for(const line of m.queue)if(line.title==='会場で生まれた問いに答える'&&line.figure?.project===i&&line.figure.index===q.figure)
             line.figure.index=index;
           q.figure=index;
           talk.outcome=p.figs[index].title;
         }
       }
     }
   }
   if(q.axis==='sample'&&base&&!q.reported){
     const answer=p.data[p.figs[q.figure]?.data];
     if(q.done&&answer&&!MScience.samePrecision(base,answer)){
       const talk=m.talks?.find(a=>a.project===i&&a.w===q.w);
       const index=followUpFigure(p,q);
       if(index>=0){
         q.figure=index;
         if(talk)talk.outcome=p.figs[index].title;
       }else{
         delete q.done;delete q.figure;
         if(talk)delete talk.outcome;
         // Keep the acknowledgement in the queue. It can be the last
         // line of the analysis week and is what advances the calendar.
         for(const line of m.queue)if(line.title==='会場で生まれた問いに答える'&&line.figure?.project===i){
           line.title='会場で生まれた問いを見直す';
           line.text='試料AとBで測定精度が違っていた。再現性を確かめるには、精度もそろえよう。';
         }
       }
     }
     if(!q.done&&base.mode==='mag'&&!base.refineGrid&&q.plan?.includes('で試料を替えて、')){
       const revised=sampleQuestion(base);
       const talk=m.talks?.find(a=>a.project===i&&a.w===q.w&&a.plan===q.plan);
       if(talk)talk.plan=revised;
       for(const line of m.queue)if(line.text?.includes(q.plan))line.text=line.text.replace(q.plan,revised);
       q.plan=revised;
     }
   }
   if(q.done)continue;
   // A review can supply a sample B curve, but the pressure cell in
   // the regular experiment menu can only be used with sample A.
   const pressure=p.key==='pressure'&&(q.axis==='field'||
     q.axis==='pressure'&&base&&!probeAvailable(p,base,'pressure'));
   if(!pressure&&q.axis==='field'&&q.plan?.includes('磁場だけ')){
     const revised=q.plan.replace(/磁場だけ([\d.]+ m?T)から変えて測る。/,'$1とは別の磁場で測る。');
     const talk=m.talks?.find(a=>a.project===i&&a.w===q.w&&a.plan===q.plan);
     if(talk)talk.plan=revised;
     for(const line of m.queue||[])if(line.text?.includes(q.plan))line.text=line.text.replace(q.plan,revised);
     q.plan=revised;
   }
   const probe=['mode','sample'].includes(q.axis)&&['metal','magnet'].includes(p.key)&&base&&!probeAvailable(p,base,q.axis);
   if(!pressure&&!probe)continue;
   const alternative=probe&&probeAvailable(p,base,'field')&&!p.data.some(b=>paired(base,b,'field'))&&
     m.w+1<=MX.limit(m)&&fieldQuestion(base);
   const old=m.talks?.find(a=>a.project===i&&a.w===q.w&&a.plan===q.plan);
   if(old){
     if(alternative)old.plan=alternative;
     else delete old.plan;
   }
   for(const line of m.queue||[]){
     if(q.plan&&line.text?.includes(q.plan))line.text=line.text.replace(q.plan,alternative||
       (pressure?'圧力ごとの結果をノートに並べ直そう。':'磁化と抵抗を同じ磁場で比べられる条件を整理しよう。'));
   }
   if(alternative)Object.assign(q,{axis:'field',plan:alternative,from:p.figs.length});
   else delete p.nextExperiment;
 }
 // Keep an already announced June date or a previously booked July talk.
 if(m.lab==='beam'&&m.meetings&&m.meetings.julyFrom==null){
   const fixed=m.w>=MX.at(m.y,6,1)||m.meetings.list.some(e=>e.invited&&e.day===MX.at(m.y,7,3));
   m.meetings.julyFrom=Math.max(2,m.y+Number(fixed));
 }
 // Older saves can still have the pre-departure advice behind the ticket.
 // A confirmed booking has already used up the two preparation weeks.
 if(m.lab==='beam'&&m.y===1&&m.month===11&&m.week===3&&(m.queue.some(beamChoice)||m.meetings?.facility===m.w+1)){
   const stale=m.queue.find(q=>q.title==='コロキの準備'&&!q.choices&&q.text?.includes('発表・ゼミ'));
   const alt=sessionPlan(s,m.w+2)?.alt;
   if(stale&&alt&&m.meetings.facility===m.w+1){
     stale.text='施設実験から戻ったらすぐコロキだ。出発前に'+alt.source+'の資料を持っていこうかな。';
     stale.choices=[{...C('handDeck:'+alt.day,alt.source+'の資料を用意して出張する','「'+alt.title+'」を使う。'),config:alt},
       C('handDeck:skip','資料なしで出張する','コロキで発表できません。')];
   }else if(stale)m.queue.splice(m.queue.indexOf(stale),1);
   const offer=m.queue.find(q=>q.title==='前の研究を振り返る'&&q.text?.includes('今回はその資料で話してみる？'));
   if(offer)m.queue.splice(m.queue.indexOf(offer),1);
 }
 // An old save can still be showing the registration or trip confirmation.
 // Remove only the penalty preview, keeping the dates, deadlines and choices.
 for(const q of m.queue){
   if(m.doc?.degree?.retry&&!m.doc.degree.hadQuestion&&q.actor==='me'){
     // The old reply may already be queued, or its rehearsal saved for the hearing.
     if(q.text===partnerCues.retry[0][1])q.text=partnerCues.retryStart[0][1];
     if(q.title==='発表の直前に'&&q.text?.endsWith(partnerCues.retry[0][2]))
       q.text=q.text.replace(partnerCues.retry[0][2],partnerCues.retryStart[0][2]);
   }
   if(q.place!=='river')restorePartnerPractice(m,q);
   // Old temperature prompts used the same choice IDs for different values.
   // Keep the saved choice intact until it is confirmed or the user goes back.
   if(m.lab==='beam'&&q.choices?.some(c=>/^event:(beamTemp|beamConfirm|proposalPair):/.test(c.id))&&
      [...(q.choices.some(c=>c.id.startsWith('event:beamTemp:'))?[]:[q.text]),...q.choices.map(c=>c.label)].some(line=>/\b(?:15|30|45|60) K/.test(line||''))){
     for(const c of q.choices)if(/^event:(beamTemp|beamConfirm|proposalPair):/.test(c.id))c.config={...c.config,legacyTemps:true};
   }
   if(m.lab==='beam'&&beamChoice(q)){
     markReviewCuts(m,q);
     markDepartureDeck(s,q);
   }
   if(m.lab==='beam'&&m.doc&&q.text&&q.choices?.some(c=>c.id==='event:trip'||c.id?.startsWith('event:beamConfirm:'))){
     const paper=tripPublication(s);
     if(paper&&!q.text.includes(paper.warning))q.text+='\n'+paper.warning;
     const stay=q.choices.find(c=>c.id==='event:stay');
     if(stay&&paper)Object.assign(stay,beamStay(s));
     const old='「学振DC2」は来週末が締切。出発すると、今の原稿で提出になるよ。';
     if(q.text.includes(old)){
       const line=tripDeadlines(s,'trip').split('\n').find(line=>line.startsWith('「学振DC2」'));
       if(line)q.text=q.text.replace(old,line);
     }
   }
   if(m.lab==='beam'&&m.y>5&&q.choices?.some(c=>/^event:beam(?:Direction|Confirm):/.test(c.id))){
     // A D4 save may still be displaying a pre-148 prompt from a finished mentoring year.
     q.text=q.text.replace(/　後輩と比べるなら、[^。]+。/,'')
       .replace(/その条件なら、後輩(?:と一緒に前のデータ|が気にしていた方位の違い)を比べられるね。/,'この条件で測ろうか。')
       .replace(/後輩の問いには、[^。]+。/,'');
   }
   for(const opt of q.choices||[]){
     if(opt.id?.startsWith('event:register:')&&opt.desc)
       opt.desc=opt.desc.replace(/　取り下げると、体力[^。]*。$/,'');
     if(opt.id?.startsWith('event:invite:')&&opt.desc)
       opt.desc=opt.desc.replace('　'+inviteRisk,'');
     if(opt.id?.startsWith('event:beamConfirm:')&&q.text){
       const old='その条件なら、後輩と一緒に前のデータと比べられるね。';
       if(q.text.includes(old)&&!opt.config?.legacyTemps){
         const [, ,dir,temp]=opt.id.split(':');
         const junior=juniorCut(m,m.projects[opt.config?.beamProject??m.beamProject]);
         if(junior?.directionOnly)q.text=q.text.replace(old,juniorNote(junior,beamDirections[dir],beamTemps[temp]));
       }
       q.text=q.text.replace(/(?:当日の取り下げになる。)?体力、発表力、研究室での信頼[^。]*。(?:再申込はできない。|公募や内定に影響はない。)?/,'').replace(inviteRisk,'');
       const meeting=overlappingMeeting(m);
       if(meeting)q.text=q.text.replace('出発したら、'+meeting.name+'への参加は取り消すよ。',tripCancellation(m,meeting));
     }
   }
 }
 if(m.lab==='beam'&&(thesisSeason(m)||reportSlot(s,m.w))){
   // Old saves may be on the direction/temperature picker or between
   // shifts. Release only the unplayed reservation, preserving other mail.
   const mt=m.meetings;
   const reserved=m.stage==='plan'&&/^event:beam[12]$/.test(m.force?.id);
   const pending=mt?.facility>=m.w||reserved;
   if(pending){
     if(reserved)m.force=null;
     const item=m.life?.goods?.[mt.beamTool];
     if(item?.left>=0)item.left++;
     clearBeam(mt);
   }
   const old=m.queue.find(q=>beamChoice(q)||q.title==='最後のビームタイム');
   if(old||pending){
     const notice={actor:'prof',title:'ビームタイムの引き継ぎ',text:'今回のシフトはほかのメンバーにお願いしたよ。今は'+(reportSlot(s,m.w)?'D3発表会':m.y===2?'修論':'博論')+'に時間を使ってね。',place:'room'};
     if(old)m.queue[m.queue.indexOf(old)]=notice;
     else m.queue.push(notice);
   }
 }
 // An unfinished v20 holiday choice can predate the new deadline guidance.
 // Rebuild just that prompt without replaying payments, replies or the week.
 if(m.y===2&&[12,1].includes(m.month)&&m.queue.some(q=>q.choices&&
    /初詣は提出後|次のビームタイム、申し込みは|まだ修論とにらめっこ|修論の話はろうそく|年内に一度見せてね/.test(q.text))&&!defenseExpected(s)){
   const shadow={...s,m:{...m,queue:[]}};
   winterBreak(shadow);
   const prompt=shadow.m.queue[0];
   if(prompt)for(const q of m.queue)if(q.choices&&q.title===prompt.title)Object.assign(q,prompt);
 }
 // Saves made before slide editions were recorded can reuse the B4 deck.
 // If a later diagram already replaced it and the old map is missing, show
 // the talk without a chart instead of projecting newly acquired points.
 function recover(p,focus,results){
   if(!focus||!p)return;
   // Older decks copied the notebook's suggested comparison onto single figures.
   if(!focus.overlay)delete focus.comparison;
   if(focus.mode==='spectrum'&&focus.overlay&&(!focus.peaks||focus.peaks.axis==='基準周波数からの差 (MHz)'))
     focus.peaks=globalThis.MOverlay?.peakInfo?.(p,focus.overlay,s)??focus.peaks;
   if(focus.edition!==undefined)return;
   if(focus.derived==='mh'){
     // No scan list on old decks. Never project a newer M(H) in its place.
     focus.edition=null;
     return;
   }
   if(focus.mode!=='phase')return;
   const f=p.figs[leadIndex(p,focus)];
   if(!f)return;
   const old=p.origin==='b4'?s.research?.slideEditions?.[f.key]:null;
   const matches=count=>!results||results.includes(JSON.stringify((f.key||'phase')+':'+count));
   focus.edition=matches(phaseCount(p,f))?slideFocus(p,f).edition:
     old?.series&&matches(WeekEvents.phaseFields(old).length)?slideFocus(p,f,old).edition:null;
   if(focus.edition)delete focus.edition.lv;
 }
 const live=m.meetings?.list?.find(e=>e.day===m.w&&e.status==='present'&&(m.meetings.quiz?.reading||e.invited&&e.opening==='first'&&e.focus||unseenTransition(m.projects[e.project],e.focus)||e.focus?.comparison&&!e.focus.overlay||e.focus?.overlay&&(
   (m.lab==='theory'&&e.focus.overlay.expId!=null&&m.queue.some(q=>q.title===e.name+'　質疑応答'&&
     ['計算の特徴が実験で見えない時、まず何を確認しますか？','この不一致をどう切り分けますか？','追加測定で見えた特徴の信頼性をどう示しますか？'].includes(q.text)))||
   e.focus.peaks?.axis==='基準周波数からの差 (MHz)'||e.focus.derived==='edc'&&m.meetings.quiz?.note?.startsWith('表示したのは一つの角度'))));
 if(live){
   recover(m.projects[live.project],live.focus,live.results);
   restoreVenueQuestion(m,live);
 }
 for(const p of m.projects||[])recover(p,p.slideFocus,p.slideResults);
 if(m.doc?.degree)restoreInvitations(s);
 for(const e of m.meetings?.list||[]){
   if(m.doc&&e.status==='present'&&e.day>m.w&&e.fixed?.results&&
      e.fixed.results===m.thesis.results&&e.project===m.thesis.project&&
      e.fixed.title?.startsWith(m.thesis.title+'　')&&archiveProject(m)!==e.project){
     e.project=archiveProject(m);e.fixed=thesisDeck(m);
   }
   if(e.fixed&&e.day>=m.w)recover(m.projects[e.archiveProject??e.project],e.fixed.focus,e.fixed.results);
   if(e.day<m.w)continue;
   if(!e.invited&&e.status==='open'&&e.invite===m.w){
     // Pre-73 prompts could freeze slides at registration, including after
     // choosing an older topic. Replace the prompt in place, retaining that topic.
     const q=m.queue.find(q=>q.choices?.some(c=>c.id==='event:register:skip'||c.id==='event:register:practice'||c.id==='event:register:present'));
     if(q&&(!q.archive163||!q.audience107||q.choices.some(c=>c.id==='event:register:practice')||
       (!q.prizeAdvice&&m.talks.some(t=>t.award))||
       (pastTopics(m,e).length&&!q.choices.some(c=>c.id==='event:register:topics'))||
       expiredTalk(m,{...e,project:e.initial??m.active})||
       (q.choices.some(c=>c.id==='event:register:archive')&&
         (archiveProject(m)!==m.thesis.project||expiredTalk(m,{...e,project:archiveProject(m)},thesisDeck(m)))))){
       const chosen=q.choices.find(c=>c.id==='event:register:present')?.config?.project;
       registration(s,e,q,pastTopics(m,e).includes(chosen)?chosen:undefined);
     }
   }
   if(e.day===m.w&&m.stage==='plan'&&skipExpired(s,e)){
     if(m.force?.id==='event:venue')m.force=null;
     continue;
   }
   if(e.status==='present')for(const q of m.queue){
     if(q.title===e.name&&q.text)q.text=q.text.replace('間に合わなければ聴講だ。','難しそうなら早めに取り下げよう。');
   }
   if(!e.international||e.invited)continue;
   if(e.status==='open'&&e.invite===m.w){
     for(const q of m.queue){
       if(!q.choices?.some(c=>c.id==='event:register:listen'))continue;
       q.choices=q.choices.filter(c=>c.id!=='event:register:listen');
       if(q.text?.includes('ほかの研究室の発表を聞きに行こうか？'))
         q.text=q.choices.length===1?'今回は発表に使える図がまだないね。次の機会に向けて、準備を進めよう。':'前の研究成果を使って、英語で発表してみる？';
     }
   }
   const pending=e.day===m.w&&m.stage==='plan'&&m.force?.id==='event:venue';
   if(e.status==='listen'){
     e.status='skip';
     if(pending)m.force=null;
   }else if(pending&&e.status==='present'&&!ready(m,e)){
     m.force=null;withdraw(s,e);
   }
 }
}
function blocked(s,w){
 const mt=s.m.meetings;
 if(!mt)return '';
 if(reportSlot(s,w))return 'D3発表会';
 if(w===deadlines(s).defense&&defenseExpected(s))return '修論発表';
 if((beamStart(s,w)&&!declined(s.m,w))||mt.facility===w&&!thesisSeason(MX.cal[w]))return '大型施設実験';
 if(beamStart(s,w-1)&&s.m.w<w-1)return '大型施設実験の候補日';
 return mt.list.find(e=>booked(e)&&e.day===w)?.name||'';
}
// One schedule for the calendar, preparation reminders and the actual talk.
function colloquiumMonth(m,y){
 return y===1?12:m.lab==='beam'&&y>=(m.meetings?.julyFrom??2)?7:6;
}
function labSession(m,d){
 if(!d)return '';
 const lab=m.lab;
 const at=(month,week)=>d.month===month&&d.week===week;
 if(at(colloquiumMonth(m,d.y),d.y===1?1:3))return 'コロキ';
 if(lab==='home'&&at(7,4)||lab!=='beam'&&at(12,4))return '研究室全体発表会';
 if(lab==='macro'&&d.y===1&&at(2,2))return '修士中間発表';
 return '';
}
function calendar(s,w){
 const m=s.m,t=[],{due,defense}=deadlines(s),d=MX.cal[w];
 if(!d)return t;
 const at=(month,week)=>d.month===month&&d.week===week;
 for(const e of m.meetings.list){
  if(w===e.invite)t.push(e.name+(e.invited?'の依頼':'の申込'));
  if(w===e.day)t.push(e.name+(booked(e)?(e.status==='present'?'（発表予定）':'（聴講予定）'):e.missed?'（未発表）':e.cancelled?'（取り下げ）':e.status==='skip'?'（見送り）':''));
 }
 if(beamStart(s,w))t.push(declined(m,w)?'大型施設実験（見送り）':'大型施設実験 1/2');
 if(beamStart(s,w-1)&&!declined(m,w-1))t.push('大型施設実験 2/2');
 if(d.y===m.y&&at(2,4)&&continuing(m)&&!m.meetings.list.some(e=>e.invite===w))t.push('国際会議の申込');
 const session=labSession(m,d);
 if(session)t.push(session==='コロキ'?'コロキ発表':session);
 if(d.y===1?at(11,2):at(colloquiumMonth(m,d.y),1))t.push('コロキの打診');
 if(w===due&&!m.career?.deferred)t.push('修論提出期限');
 if(w===defense&&defenseExpected(s))t.push('修論発表');
 if(d.y===1&&at(2,m.lab==='macro'?2:1))t.push('修論発表会の聴講');
 if(w===MX.juniorTalk(m,d.y))t.push('卒論発表会');
 return t;
}
// Vary recurring lines from the durable timeline, without advancing the RNG.
function sceneLine(m,id,lines){
 const n=m.timeline.filter(a=>a.id===id).length;
 return lines[n%lines.length];
}
function invite(m,e){
 const d=MX.cal[e.day],time=(m.y===d.y?'':'来年度の')+d.month+'月第'+d.week+'週';
 const lines={
  '春の研究会':['春の研究会、今年は'+time+'だよ。顔を出してみない？','春の研究会は'+time+'。今いちばん聞いてみたいこと、持っていこうか。'],
  '秋の物理学会':['秋の物理学会は'+time+'。夏の間に準備する時間もあるし、発表してみる？','秋の物理学会の案内が来たよ。'+time+'だって。今の研究、どこを一番見てもらいたい？'],
  '物性若手夏の学校':['物性若手夏の学校、知ってる？　'+time+'に学生が集まるんやけど、ポスターを出してみない？','夏の学校、今年は'+time+'だよ。ほかの大学の院生と、じっくり話せる機会だね。'],
  '秋の研究会':['秋の研究会は'+time+'。少人数やから、途中の結果でも相談しやすいよ。','秋の研究会、'+time+'にあるよ。修論を書く前に、外の人の意見も聞いてみる？'],
  '春の物理学会':['春の物理学会は'+time+'。この一年の成果を発表してみようか。','春の物理学会は'+time+'。年度末に、今の研究を話してみる？'],
  '国際会議':['来年度の国際会議、締切は今週だよ。会期は7月第2週。英語でポスターを出してみない？']
 };
 const advanced={
   '春の研究会':'春の研究会、'+time+'だよ。次に何を調べるか迷ってたら、会場で相談してみる？',
   '秋の物理学会':'秋の物理学会、'+time+'だよ。'+(m.meetings.discussed?'前に議論した人にも、今の図を見てもらいたいね。':'専門の近い人たちに意見を聞いてみない？'),
   '物性若手夏の学校':'夏の学校は'+time+'。ポスターの前なら、細かいところまで話せるよ。どうする？',
   '秋の研究会':'秋の研究会は'+time+'。研究の途中で気づいたこと、話してみない？',
   '春の物理学会':'春の物理学会、'+time+'だよ。年度の締めくくりに、今年の成果を持っていこうか。',
   '国際会議':m.y===d.y?'7月第2週の国際会議、追加募集が来たよ。英語で発表してみる？':
     '来年度の国際会議は7月第2週。'+(m.y>=5?'研究室に残る予定なら、':'')+'今週のうちに英語の要旨を出しておく？'
 };
 return (m.y>=3||e.international&&m.y===2?advanced[e.name]:lines[e.name]?.[m.y-1])||e.name+'は'+time+'だよ。参加してみる？';
}
// Keep the selection in the queued choices until confirmation. Saves made
// between prompts can be resumed without booking or cancelling anything.
function clearBeam(mt){
 mt.facility=0;
 delete mt.beamPlan;delete mt.beamRate;delete mt.beamTarget;delete mt.beamTool;
}
const beamDirections=MBeam.directions,beamTemps=MBeam.temps,priorBeamTemps=[15,30,45,60];
function pendingBeamTrial(p){
 const t=p?.literature?.trial;
 if(t?.target?.mode==='arpes'&&!t.done&&!p.data.slice(t.from).some(d=>MScience.trialMatch(t,d)))return t;
}
// A repeat may be absent from the manuscript being revised but reserved
// by a companion paper. Use the same ownership check on every menu page.
function beamReservation(reviews,focused,axis,t){
 const review=reviews.find(r=>r.paper===focused)||reviews[0];
 const owner=review?.reservedBy(axis,t);
 if(!owner||owner===review.paper)return '';
 if(owner.followupPaper&&owner.status==='review')return '査読中の続報';
 return owner.followupPaper?'続報':'別の原稿';
}
function beamRepeatNote(other){
 return (other?'その条件は'+other+'で使っているよ。':'原稿に載せた図と同じ条件だよ。')+
   '査読に答えるには、測定方向か温度を変えよう。';
}
// Only a guaranteed second shift counts in the plan. Use the same rule
// as facility(), so a second direction earned by chance is never promised.
function plannedCuts(m,p,axis,t){
 return MScience.beamRecovery(m,p)?[axis,bonusDirection(p,axis,t)]:[axis];
}
function reviewCuts(m,p,axis,t,reviews){
 return plannedCuts(m,p,axis,t).filter(dir=>reviews.some(r=>r.accepts(dir,t)));
}
function pairedBeamNote(m,p,axis,t,reviews){
 const second=bonusDirection(p,axis,t);
 const note='今回は'+t+' Kで'+axis+'と'+second+'の2方位を続けて測れるよ。';
 if(!reviews.length)return note;
 const usable=reviewCuts(m,p,axis,t,reviews);
 if(!usable.length)return note+'どちらも原稿で使った条件だね。査読に答えるには、測定方向か温度を変えよう。';
 if(usable.includes(axis))return note+usable.join('と')+'を査読の追加データとして使えるよ。';
 const other=beamReservation(reviews,MPaper.revision(m,m.projects.indexOf(p)),axis,t);
 return note+axis+'は'+(other?other+'で使用済み':'再測定')+'。追加の'+second+'で査読に答えられるよ。';
}
// Keep the measurement history and the submitted conditions separate. This
// also labels a pre-update save paused in the middle of the facility menu.
function markReviewCuts(m,q,reviews){
 const first=q.choices?.find(c=>/^event:beam(Direction|Temp|Confirm):/.test(c.id));
 if(!first)return;
 const current=first.id.split(':')[1];
 const project=m.beamRequest??first.config?.beamProject??m.beamProject;
 const p=m.projects[project];
 const trial=pendingBeamTrial(p);
 if(trial)for(const c of q.choices){
   const [,step,j,k]=c.id.split(':');
   if(step!==current||c.desc?.includes('文献メモの条件'))continue;
   const direction=beamDirections[j],temps=c.config?.legacyTemps?priorBeamTemps:beamTemps;
   const temperature=step==='beamDirection'?trial.target.temperature:temps[k];
   if(!temps.includes(temperature)||!MScience.trialMatch(trial,{mode:'arpes',direction,temperature}))continue;
   const tag='文献メモの条件'+(step==='beamDirection'?'　'+temperature+' K':'');
   c.desc=tag+(c.desc?'\n'+c.desc:'');
   if(step==='beamConfirm'&&q.text&&!q.text.includes('文献メモの条件'))q.text+='　方位も温度も文献メモの条件と合っているね。';
 }
 reviews??=MPaper.beamReviews(m,project);
 const pair=!!p&&MScience.beamRecovery(m,p);
 if(!reviews.length&&!pair)return;
 const focused=MPaper.revision(m,project);
 for(const c of q.choices){
   const [,step,j,k]=c.id.split(':');
   if(step!==current)continue;
   const axis=beamDirections[j],t=(c.config?.legacyTemps?priorBeamTemps:beamTemps)[k];
   const cuts=t==null?[]:plannedCuts(m,p,axis,t);
   const other=t!=null&&beamReservation(reviews,focused,axis,t);
   // Rebuild a pre-153 prompt without discarding conflict warnings.
   const old='今回は2方位分の時間を確保してあるよ。';
   if(pair&&step==='beamConfirm'&&q.text?.includes(old)){
     if(reviews.length)q.text=q.text.replace(beamRepeatNote(other),'').replace(beamRepeatNote(''),'')
       .replace('この条件なら、査読で求められた追加データとして使えるよ。','');
     q.text=q.text.replace(old,pairedBeamNote(m,p,axis,t,reviews));
   }
   if(!reviews.length)continue;
   if(pair&&c.desc)c.desc=c.desc.replace(/^(?:✓ )?査読対応[^\n]*\n?/,'');
   if(step==='beamConfirm'&&other&&q.text)q.text=q.text.replace(beamRepeatNote(''),beamRepeatNote(other));
   if(c.desc?.includes('査読対応')){
     if(other)c.desc=c.desc.replace('査読対応外（原稿と同じ条件）','査読対応外（'+other+'で使用）');
     continue;
   }
   const options=reviews.flatMap(r=>{
     const temps=step==='beamDirection'?beamTemps.filter(k=>plannedCuts(m,p,axis,k).some(a=>r.accepts(a,k))):
       cuts.filter(a=>r.accepts(a,t));
     if(!temps.length)return [];
     const tag=reviews.length>1?r.paper.journal+'「'+r.paper.title+'」':'';
     const label=step==='beamDirection'?temps.join('・')+' K':pair?temps.join('・')+'（'+t+' K）':'';
     return [tag+(tag&&label?'　':'')+label];
   });
   c.reviewMatch=options.length>0;
   const cue=c.reviewMatch?'✓ 査読対応可'+(options[0]?'　'+options.join(' ／ '):''):
     step==='beamDirection'?'査読対応外（両温度とも使用済み）':
     pair?'査読対応外（2方位とも使用済み）':
     other?'査読対応外（'+other+'で使用）':'査読対応外（原稿と同じ条件）';
   c.desc=cue+(c.desc?'\n'+c.desc:'');
 }
}
function seenBeam(p,axis,t){
 return p.data.some(d=>d.direction===axis&&d.temperature===t||d.title?.includes('・'+axis+'・'+t+' K'));
}
// Start on the adjacent cut. If already acquired at this temperature,
// use the remaining cut before spending the extra beamtime on a repeat.
function bonusDirection(p,dir,t){
 const i=beamDirections.indexOf(dir),next=beamDirections[(i+1)%3],other=beamDirections[(i+2)%3];
 return seenBeam(p,next,t)&&!seenBeam(p,other,t)?other:next;
}
function beamProgress(p){
 // Focus on the most nearly complete map. The same direction at a
 // different temperature does not fill a missing window.
 return beamTemps.map(t=>({t,todo:beamDirections.filter(dir=>!seenBeam(p,dir,t))}))
   .sort((a,b)=>(a.todo.length||4)-(b.todo.length||4));
}
// A junior can only compare two spectra from the same sample with one
// coordinate held fixed. Prefer that temperature if the request is open.
// Do not change an explicit choice, a reviewer trip, or a pending analysis.
function juniorCut(m,p){
 if(!m.doc||m.y>5||m.beamRequest!=null)return;
 for(const job of [m.doc.question,m.doc.paperFollow]){
   if(job?.stage!=='started'||m.projects[job.project]!==p)continue;
   const recent=p.data.slice(job.firstNew).filter(d=>d.beam44&&!d.outside&&d.w>=job.start);
   const base=p.data[job.base];
   const d=base?.beam44?base:job.paper==null?recent[0]:null;
   const directionOnly=job===m.doc.question;
   if(!d||recent.some(b=>b!==d&&b.material44===d.material44&&(directionOnly?
     d.direction!==b.direction&&d.temperature===b.temperature:
     d.direction===b.direction||d.temperature===b.temperature)))continue;
   return {direction:d.direction,temperature:d.temperature,directionOnly};
 }
}
function juniorNote(junior,direction,temperature){
 if(!junior.directionOnly)return direction===junior.direction||temperature===junior.temperature?
   'その条件なら、後輩と一緒に前のデータと比べられるね。':'';
 if(direction!==junior.direction&&temperature===junior.temperature)
   return 'その条件なら、後輩が気にしていた方位の違いを比べられるね。';
 const change=direction!==junior.direction?'方位と温度が両方変わるね。':
   temperature===junior.temperature?'同じ条件での再測定だね。':'温度による違いを先に比べられるね。';
 return change+'後輩の問いには、'+junior.temperature+' Kで'+junior.direction+'とは別の方位が必要だよ。';
}
// A proposal is a plan, never a measurement. Keep the in-progress choices
// in the saved dialog and commit the pair together, including on edits.
const beamSetting=d=>d.direction+'・'+d.temperature+' K';
const beamPairLabel=c=>c.beamPair.map(beamSetting).join(' と ');
const beamPlanning=m=>m.lab==='beam'&&m.y===2&&m.career?.deferred&&!m.career.noDegreeJob&&!m.doc;
// Keep event:proposal* distinct from event:beam*; the latter describes
// active trips, which are cancelled on restore during the thesis period.
function planBeam(s,selection=[],legacy=false){
 const m=s.m,c=m.career;
 if(!beamPlanning(m)||!c.nextRun||c.beamDraft)return;
 const varyTemp=c.nextRunAxis?c.nextRunAxis==='temperature':c.nextRun==='同じ方向で温度を変える';
 const temps=legacy?priorBeamTemps:beamTemps;
 const [fixed,vary]=varyTemp?[beamDirections,temps]:[temps,beamDirections];
 const [i,j,k]=selection;
 if(selection.length>3||selection.some((n,r)=>!Number.isInteger(n)||(r?vary:fixed)[n]==null))return;
 const setting=n=>varyTemp?{direction:fixed[i],temperature:vary[n]}:{direction:vary[n],temperature:fixed[i]};
 if(k!=null){
   if(j===k)return;
   c.beamPair=[setting(j),setting(k)];
   MX.say(s,'me',beamPairLabel(c)+'。'+(varyTemp?'これで同じ方向のバンドを、温度だけ変えて比べられる。':'温度はそのまま。方向を変えたら分散に違いが出るかな。')+'　「進路・申請」で施設利用申請書にまとめよう。','room','次のビームタイムの条件');
   return;
 }
 const step=selection.length,coord=varyTemp?'測定方向':'温度';
 const ask=step===0?'二枚を比べるために、'+coord+'をどうそろえる？':
   step===1?'まず一枚目はどの条件で測ろう？':beamSetting(setting(j))+' と比べる二枚目は？';
 const data=m.projects[m.beamProject]?.data||[];
 const rows=(step?vary:fixed).flatMap((v,n)=>{
   if(n===j)return [];
   const label=typeof v==='number'?v+' K':v,d=step&&setting(n);
   const seen=d&&data.some(x=>x.direction===d.direction&&x.temperature===d.temperature);
   return [C('proposalPair:'+selection.concat(n).join(':'),step?beamSetting(d):label,seen?'測定済みの条件。再現性も確認できる。':'')];
 });
 if(legacy)for(const c of rows)c.config={legacyTemps:true};
 if(step)rows.push(C('proposalPair','最初から選び直す'));
 rows.push(C('proposalCancel','後で決める','保存済みの計画は変わらない。'));
 MX.ask(s,'prof',ask,rows,'room','来年度の比較条件　'+(step+1)+'/3');
}
function beamPlanAdvice(c,december){
 if(c.beamDraft)return december?'来年度の申請書、読んだよ。測定の順番まで書き込んでおくと、当日も迷わずに済むね。':
   '申請書に書いた二つの条件、春にすぐ取りかかれるように実験ノートにも残そう。';
 if(c.beamPair)return beamPairLabel(c)+(december?'。この二枚をどう比べるか、申請書に書いてみよう。':
   ' で何を確かめるか、申請書にまとめておこう。');
 if(c.nextRun)return december?'「'+c.nextRun+'」という計画、申請書にも書き込もう。前回とどこが違うかを一行添えてね。':
   '次の実験は「'+c.nextRun+'」だったね。申請書の下書き、今度見せてくれるかな。';
 return december?'今あるデータを整理して、来年度のビームタイムに何を測るか相談しよう。':
   '春の施設実験の申請を始めよう。次に比べる二つの条件、決めておこうか。';
}
function draftBeam(s,aim){
 const c=s.m.career;
 if(!beamPlanning(s.m)||!c.beamPair||c.beamDraft)return;
 const [a,b]=c.beamPair,byTemp=a.direction===b.direction;
 const aims=byTemp?['同じ波数でピークの位置が温度で変わるか調べる','同じ波数でピークの幅が温度で変わるか調べる']:
   ['測定方向によるバンドの曲がり方の違いを調べる','方向を変えても同じバンドが見えるか確かめる'];
 if(aim==null){
   MX.ask(s,'me',beamPairLabel(c)+'。申請書の「研究目的」に、何を書こう？',aims.map((line,i)=>C('proposalAim:'+i,line)),'room','施設利用申請書の下書き');
   return;
 }
 if(!aims[aim])return;
 c.beamDraft=aims[aim]+'。';
 MX.gain(s,'energy',-4);MX.gain(s,'read',1);
 MX.say(s,'me','測定条件　'+beamPairLabel(c)+'\n研究目的　'+c.beamDraft,'room','施設利用申請書の下書き');
 const note=byTemp?(aim==='0'?'エネルギーの基準も両方の温度で確かめよう。':'装置の分解能も記録しよう。ピークの幅を比べるときに大事だからね。'):
   (aim==='0'?'両方の図を同じ縮尺にしてみよう。':'光の偏り方でも見え方が変わるから、偏光も記録しよう。');
 MX.say(s,'prof','うん、この二枚を並べたい理由が伝わるよ。'+note,'room','申請書を先生と読む');
}

const overlappingMeeting=m=>m.meetings.list.find(e=>booked(e)&&(e.day===m.w||e.day===m.w+1));
function tripCancellation(m,e){
 if(e.status==='listen')return '出発したら、'+e.name+'の聴講を取り消すよ。';
 const when=e.day===m.w?'今日の':'来週の';
 const what=e.invited?'招待講演':e.summer||e.international?'ポスター発表':'発表';
 return '出発したら、'+when+what+'を取り下げて、'+e.name+'への参加は取り消すよ。';
}
// Declining a shift keeps any workshop booking and the choice of journal.
function tripPublication(s){
 const m=s.m;
 if(!m.doc||m.y<5||m.w>DDegree.deadlines(s).due-6)return;
 const risk=MX.publicationRisk(s,m.w+1);
 if(!risk)return;
 if(risk.id==='firstIssue')return {
   warning:'博論の公表論文にするには、'+MX.date(risk.due)+'までに投稿しよう。戻ってからの投稿では掲載が間に合わないよ。',
   label:'研究室に残って投稿を優先する',stay:'先に投稿できるよう、時間を確保する'
 };
 if(risk.id.startsWith('paper:write:'))return {
   warning:'今回は出張すると、博論の公表論文を仕上げて投稿する時間が足りないよ。'+risk.note,
   stay:'先に初稿を仕上げる時間を取る'
 };
 return {warning:'博論の公表論文のことも考えよう。'+risk.note,stay:'査読に対応する時間を取る'};
}
function beamStay(s){
 const m=s.m,same=overlappingMeeting(m),publication=tripPublication(s);
 return C('stay',same?same.name+'を優先する':publication?.label||'今回は研究室に残る',
   publication?publication.stay+(same?'。'+same.name+'には予定どおり参加する。':'。'):
   same?'予定どおり参加する':'出張を見送って、手元の研究を進める');
}
// Check both weeks before a booking. At this point the trip is optional,
// so a reminder based only on the current forced action would be premature.
function tripDeadlines(s,when){
 const m=s.m;
 if(!m.doc)return when==='stay'?'':globalThis.MLife?.grantConflict?.(m,m.w+1,when,s.flags?.superEasy)||'';
 const {career,funding}=m.doc;
 const due=p=>p.open<=m.w&&p.due>=m.w&&p.due<=m.w+1&&p.lv<3;
 const deadlines=career?.route==='academic'&&!m.doc.degree?.failed?career.posts.filter(p=>p.status==='open'&&due(p)):[];
 for(const g of funding?.rounds||[]){
   if(g.status||!due(g)||['dc1','dc2'].includes(funding.award)||g.id==='grow'&&funding.award==='grow')continue;
   deadlines.push({...g,name:g.id==='dc2'?'学振DC2':'GROW'});
 }
 const same=overlappingMeeting(m);
 return deadlines.map(p=>{
   const today=p.due===m.w;
   const heading='「'+p.name+'」は'+(today?'今':'来')+'週末が締切。';
   if(p.id==='dc2'&&!p.lv&&!s.flags?.superEasy){
     const start=when==='stay'?'':'出発すると、応募書類を書けないよ。';
     if(today||same?.day===m.w)return heading+start+'初稿だけでは採択されない。推敲にも1週必要だ。';
     const path=same?'来週は'+same.name+'。このままなら今週が最後で、初稿だけでは採択されない。'+
       (when==='stay'?'':'出張を見送って、')+'「発表・ゼミ」で研究会の参加を取り消せば、':
       when==='stay'?'':'出張を見送れば、';
     return heading+start+path+'今週は初稿、来週は推敲に使えるよ。';
   }
   if(p.id==='dc2'&&p.lv===1&&!s.flags?.superEasy){
     const slot=same?.day===m.w?(today?'':'来週'):'今週';
     const note=slot?(when==='stay'?'':'出張を見送れば')+slot+'推敲できるよ。':'今週は'+same.name+'でも時間が取れないね。';
     return heading+'初稿のままでは採択されない。'+note;
   }
   if(when==='stay'){
     if(same?.day===m.w&&today)return heading+'今週は'+same.name+'。'+(p.lv?'今の原稿で提出だ。':'今回は応募を見送ろう。');
     if(p.lv>=2)return heading+'推敲は済んだ。今の原稿なら、このまま提出できる。';
     const slot=same?.day===m.w?'来週':same?.day===p.due?'今週が最後':today?'今週':'今週か来週';
     return heading+(p.lv?'今の原稿でも提出できる。':'')+(same?.day===p.due?same.name+'の前に、':'')+
       (p.lv?'推敲するなら':'書き始めるなら')+slot+'だ。';
   }
   return heading+'出発すると、'+(p.lv?'今の原稿で提出になるよ。':'応募書類を書けないよ。')+
     (today&&same?.day===m.w?same.name+'でも今週は埋まるね。':'');
 }).join('\n');
}
function tripWarning(s,when){
 const message=[tripDeadlines(s,when).trim(),tripPublication(s)?.warning].filter(Boolean).join('\n');
 return message?'\n'+message:'';
}
// A second scan at the same cut is useful for reproducibility but not a
// second thesis result. Include distinct unfinished measurements as available.
function beamNeeds(s){
 return Math.max(0,2-MScience.thesisFigures(s).length-thesisBacklog(s).length);
}
function beamConditions(s,cmd,dir,temp,config){
 const m=s.m,mt=m.meetings,i=m.beamRequest??config?.beamProject??m.beamProject,p=m.projects[i];
 if(m.force||!beamStart(s,m.w)||declined(m,m.w)||p?.kind!=='arpes')return;
 // Carry the notebook on the ticket until confirmation. Going back, reloading
 // or declining must not change the active project or the booked seminar.
 const legacy=config?.legacyTemps;
 const ticket=(id,label,desc,project=i)=>({...C(id,label,desc),config:{beamProject:project}});
 const notebooks=m.projects.map((q,j)=>({q,j})).filter(({q})=>q.kind==='arpes');
 const canSwitch=m.beamRequest==null&&notebooks.length>1;
 if(cmd==='beamSamples'){
   if(!canSwitch)return;
   const rows=notebooks.map(({q,j})=>ticket('beamDirections:'+j,
     (j===i?'選択中　':'')+MScience.topicLabel(q)+'・'+q.title,
     '試料準備 Lv.'+q.prep+'　測定'+q.data.length+'件　図'+q.figs.length+'枚',j));
   MX.ask(s,beamLead(s),'今回はどの試料を測ろうか？　前の試料も持っていけるよ。',[...rows,beamStay(s)],'lab','施設実験　試料の切替');
   return;
 }
 const direction=beamDirections[dir],temperature=(legacy?priorBeamTemps:beamTemps)[temp];
 const junior=juniorCut(m,p);
 const trial=pendingBeamTrial(p);
 const noteInBook=trial?{event:'文献調査',base:p.figs[trial.source]?.data,plan:trial.plan}:p.nextExperiment;
 const reminder=junior?'　後輩と比べるなら、'+junior.temperature+' Kのまま'+junior.direction+'から方向だけ変えてみよう。':
   noteInBook&&!noteInBook.done&&m.beamRequest==null&&beamTemps.includes(p.data[noteInBook.base]?.temperature)?'　'+noteInBook.event+'のメモに「'+noteInBook.plan+'」って書いてたね。':'';

 const seen=(axis,t)=>seenBeam(p,axis,t);
 const reviews=MPaper.beamReviews(m,i);
 const sampleName=MBeam.named(p)?.name||p.title;
 const suitable=(axis,t)=>reviewCuts(m,p,axis,t,reviews).length>0;
 if(cmd==='trip'||cmd==='beamDirections'){
   const progress=beamProgress(p),{t,todo}=progress[0];
   const material=MBeam.named(p)?.name;
   const intro=reviews.length?sampleName+'の追加測定だね。'+(MScience.beamRecovery(m,p)?
     '今回は2方位を測れるよ。どちらかに原稿で使っていない条件があれば、査読に答えられるよ。':
     '査読に答えるには、原稿に使っていない方向と温度の組み合わせを一つ選ぼう。'):
     m.beamRequest!=null?'査読で頼まれた追加測定、どの方向の分散を押さえようか？':
     (material?material+'は':'今回は')+'どの方向を測ろうか？';
   const rows=beamDirections.map((axis,j)=>{
     const done=beamTemps.filter(k=>seen(axis,k));
     return ticket('beamDirection:'+j,axis,done.length?'測定済み　'+done.join('・')+' K':'未測定');
   });
   const rank=axis=>junior?(axis===junior.direction?2:Number(seen(axis,junior.temperature))):
     progress[0].todo.includes(axis)?0:progress[1].todo.includes(axis)?1:2;
   const eligible=axis=>Number(beamTemps.some(t=>suitable(axis,t)));
   rows.sort((a,b)=>eligible(b.label)-eligible(a.label)||rank(a.label)-rank(b.label));
   const tip=m.beamRequest!=null||reminder?'':todo.length===3?
     '　同じ温度で3方向、フェルミ準位付近も広く測っておくと、解析でフェルミ面を描けるよ。':
     todo.length?'　'+t+' Kであと'+todo.join('と')+'を測れば、3方向そろうね。':
     '　どちらの温度も3方向がそろったね。気になったところをもう一度見てみようか。';
   if(canSwitch)rows.push(ticket('beamSamples','試料を切り替える','これまでに研究を始めた試料から選ぶ。'));
   const q=MX.ask(s,beamLead(s),intro+reminder+tip,[...rows,beamStay(s)],'lab','施設実験　測定方向');
   markReviewCuts(m,q,reviews);
   return;
 }
 if(!direction)return;
 if(cmd==='beamDirection'){
   const rank=t=>junior&&direction!==junior.direction?Number(t!==junior.temperature):Number(seen(direction,t));
   const rows=beamProgress(p).sort((a,b)=>Number(suitable(direction,b.t))-Number(suitable(direction,a.t))||rank(a.t)-rank(b.t))
     .map(({t,todo})=>ticket('beamTemp:'+dir+':'+beamTemps.indexOf(t),t+' K'+(seen(direction,t)?'　✓ 測定済み':''),
       (3-todo.length)+' / 3 方向を測定済み'));
   const tc=MBands.tc(p.material44);
   const hint=tc?'　超伝導転移は'+tc+' K。20 Kで3方向そろえると、ギャップの角度依存性も描けるよ。':
     p.material44==='weyl'?'　この試料の磁気転移は50 Kだよ。':
     p.material44==='density'?'　60 Kを境に電荷密度波が現れるよ。':'';
   const q=MX.ask(s,beamLead(s),direction+'に沿って測るんだね。試料の温度は何ケルビンにしよう？'+hint,
    [...rows,ticket('beamDirections','測定方向に戻る'),beamStay(s)],'lab','施設実験　試料温度');
   markReviewCuts(m,q,reviews);
   return;
 }
 if(!temperature)return;
 const rate=MScience.measurementRate(s,p);
 if(cmd==='beamTemp'){
   const same=overlappingMeeting(m);
   const warning=same?'　'+tripCancellation(m,same):'';
   const prior=seen(direction,temperature);
   let note=prior?'前の測定と同じ条件で、もう一度確かめるんだね。':'まずはこの条件から測ろうか。';
   if(junior)note=juniorNote(junior,direction,temperature)||note;
   else if(!trial&&reminder&&paired(p.data[noteInBook.base],{mode:'arpes',direction,temperature,analyzed:true},noteInBook.axis))
     note='その条件なら、'+noteInBook.event+'で話したことを確かめられるね。';
   const pair=MScience.beamRecovery(m,p);
   if(pair&&reviews.length)note=pairedBeamNote(m,p,direction,temperature,reviews);
   else if(suitable(direction,temperature))
     note='この条件なら、査読で求められた追加データとして使えるよ。';
   else if(reviews.length)
     note=beamRepeatNote(beamReservation(reviews,MPaper.revision(m,i),direction,temperature));
   else if(prior&&m.w<=lastBeam(2)&&beamNeeds(s)){
     const second=pair&&bonusDirection(p,direction,temperature);
     const completes=second&&!seen(second,temperature)&&MScience.thesisFigures(s).length===1;
     note=completes?'1本目は再現性の確認だね。2本目の'+second+'を解析すれば、修論の2条件がそろうよ。':
       '前と同じ条件だね。再現性は確かめられるけど、修論用にもう一つ、方向か温度を変えた図も必要だよ。';
   }
   if(pair&&!reviews.length)note+='　'+pairedBeamNote(m,p,direction,temperature,reviews);
   const sample=canSwitch||reviews.length?sampleName+'、':'';
   const q=MX.ask(s,beamLead(s),sample+direction+'方向、'+temperature+' K。'+note+warning+tripWarning(s,'confirm'),[
     {...ticket('beamConfirm:'+dir+':'+temp,'この条件で測定する','試料準備 Lv.'+p.prep+'　成功率 '+Research.chanceBand(rate,s.flags?.superEasy)+'　所要 2週'),...(legacy?{config:{beamProject:i,legacyTemps:true}}:{})},
     ticket('beamDirection:'+dir,'試料温度を変える'),ticket('beamDirections','測定方向を変える'),beamStay(s)
   ],'lab','施設実験　測定条件の確認');
   markReviewCuts(m,q,reviews);
   markDepartureDeck(s,q);
   return;
 }
 if(cmd!=='beamConfirm')return;
 if(canSwitch&&i!==m.beamProject)MScience.open(s,i);
 if(config?.reserveDeck){
   const plan=sessionPlan(s,m.w+2);
   if(plan?.alt)reserveSessions(s,[plan.alt]);
 }
 mt.beamPlan={direction,temperature};
 mt.beamTarget=i;mt.beamRate=rate;mt.beamTool=MScience.reserveTool(s);
 for(const e of mt.list)if(booked(e)&&(e.day===m.w||e.day===m.w+1))withdraw(s,e,true);
 mt.facility=m.w+1;
 MX.force(s,'event:beam1','大型施設実験　1週目','研究室のメンバーと現地に移動');
}
// Is there a way to finish even with first-try success? Count only
// playable weeks. The two-week facility visit is followed by one analysis
// week and one week for slides. Unfinished legacy scans can need two passes.
function cannotPresent(s,e,p){
 const m=s.m;
 if(p.figs.length)return '';
 const available=w=>w<e.day&&w!==deadlines(s).defense&&
   !(w===m.w&&m.career?.pending!=null)&&!m.meetings.list.some(x=>booked(x)&&x.day===w&&!beamStart(s,w)&&!beamStart(s,w-1));
 const slots=from=>MX.cal.slice(from,e.day).reduce((sum,_,i)=>sum+Number(available(from+i)),0);
 const pending=p.data.filter(d=>!d.analyzed);
 if(p.kind==='theory'){
   // Count only work that can happen before the meeting. A running hand
   // calculation occupies the student even if another result is available.
   const jobs=m.theory?.jobs||[],hand=jobs.find(j=>j.method===0);
   const freeFrom=hand?Math.max(m.w,hand.end+1):m.w;
   const resultsAt=jobs.filter(j=>m.projects[j.project]===p).map(j=>j.end+1);
   const readyAt=pending.length?freeFrom:Math.max(freeFrom,Math.min(e.day,...resultsAt));
   if(slots(readyAt)>=2)return ''; // analysis, then slide preparation
   if(!pending.length&&slots(freeFrom)>=3)return ''; // start with a one-week hand calculation
   if(hand)return '手計算のあとに解析と資料作成の時間が取れないね。';
   return pending.length?'今あるデータを解析して発表資料を作るには、あと2週ほしいね。':
     resultsAt.length?'計算の終了後に解析と資料作成の時間が取れないね。':'計算から始めると、解析と資料作成が本番に間に合わないね。';
 }
 if(p.kind==='arpes'&&!pending.length){
   let first=m.w;
   while(first<e.day&&!beamStart(s,first))first++;
   if(first>=e.day)return '本番までに施設で測れる日がないね。';
   if(slots(first+2)<2)return MX.cal[first].month+'月の出張後に解析に1週、発表資料に1週かかるね。';
   return '';
 }
 if(pending.length){
   const cost=p.kind==='arpes'&&!pending.some(d=>d.beam44||d.cut)?3:2;
   return slots(m.w)<cost?'今あるデータを解析して発表資料を作るには、あと'+cost+'週ほしいね。':'';
 }
 if(p.origin==='b4'&&m.lab!=='home')return '卒研で発表に使える図はまだないね。';
 const a=acquisition(p,1);
 const wait=instrumentWait(closure(m,m.w,available),{...a,p});
 const cost=a.measure+a.prep+wait+(a.xrd?1:2);
 return slots(m.w)<cost?'今から測定と発表の準備をすると、本番に間に合わないね。':'';
}
// Keep registration separate from the experiment currently on the bench.
// Only the final reply books a session. The theme picker can be backed out
// of, saved, or reopened without changing the lab's active project.
function pastTopics(m,e){
 if(m.lab==='beam'&&e.invite===MX.at(1,5,2))return [];
 return m.projects.map((p,i)=>i).reverse().filter(i=>i!==m.active&&i!==e.initial&&m.projects[i].figs.length);
}
function registrationTopics(s,e,page=0){
 const m=s.m,ids=pastTopics(m,e),size=4;
 if(!ids.length)return registration(s,e);
 const start=page*size;
 const rows=ids.slice(start,start+size).map(i=>{
   const p=m.projects[i],saved=deck(m,i);
   const stage=MScience.topicLabel(p);
   const status=expiredTalk(m,{...e,project:i},saved)?'新しい成果が必要':
     saved?'発表資料 Lv.'+saved.slides:'発表資料は未作成';
   const lead=saved?.focus.title||p.figs.at(-1).title;
   return C('register:topic:'+i,stage+'　'+p.title,'図'+p.figs.length+'枚　'+status+'\n'+(saved?'主図　':'最新の図　')+lead);
 });
 if(page>0)rows.push(C('register:topics:'+(page-1),'前のテーマを見る'));
 if(start+size<ids.length)rows.push(C('register:topics:'+(page+1),'次のテーマを見る'));
 rows.push(C('register:back','申込画面に戻る'));
 MX.ask(s,'prof',e.name+'では、どのテーマの話をしようか？',rows,'room','以前のテーマを選ぶ');
}
function registration(s,e,restored,chosen){
 const m=s.m,overlap=beamStart(s,e.day)||beamStart(s,e.day-1);
 const firstWorkshop=m.lab==='beam'&&m.w===MX.at(1,5,2);
 const selected=m.projects[m.active];
 // Before the first facility run the spring workshop conflicts with data
 // collection. The undergraduate deck can be presented without a topic switch.
 const picking=Number.isInteger(chosen);
 const problem=firstWorkshop||picking?'':cannotPresent(s,e,selected);
 const needsArchive=firstWorkshop||!!problem;
 const previous=m.projects.findIndex((p,i)=>i!==m.active&&p.origin!=='b4'&&p.figs.length);
 if(!picking)e.initial=firstWorkshop?0:problem?(previous>=0?previous:0):m.active;
 const index=picking?chosen:e.initial;
 const p=m.projects[index],slides=deck(m,index);
 const archive=(m.lab!=='home'||needsArchive)&&p.origin==='b4';
 const repeat=slides&&alreadyPresented(m,{...slides,project:index,international:e.international});
 const expired=expiredTalk(m,{...e,project:index},slides);
 const rows=[];
 const date=MX.cal[e.day],when=(date.y>m.y?'来年度の':'')+date.month+'月第'+date.week+'週';
 const earlier=archive?'卒研の成果':'前の「'+p.title+'」';
 const attached=overlap?(firstWorkshop?'初めての施設実験':'出張')+'と重なるよ。':'';
 let line=invite(m,e);
 if(picking)line=e.name+'は「'+p.title+'」で申し込もうか？';
 else if(needsArchive||overlap){
   line=when+'の'+e.name+'、'+(attached||problem);
   if(needsArchive&&p.figs.length)line+=(expired?earlier+'に新しい結果を足してみる？':earlier+'で申し込む？');
   else if(needsArchive)line+=e.international?'今回は発表できる図がまだないね。':'今回は聴講にする？';
   else line+='発表してみる？';
 }
 if(!needsArchive||p.figs.length){
   const label=picking?'このテーマで申し込む':archive?'卒研の図で発表する':'発表を申し込む';
   if(expired){
     const reason=expired.name===e.name?'同じ会での翌年の発表には新しい結果が必要。':'本番は初回の発表から1年以上たつので、同じ内容では発表できない。';
     rows.push(C('register:present','新しい成果を加えて申し込む',reason+'前週までに新しい成果を資料に反映しよう。未更新のまま当日を迎えると当日取り下げ扱い。事前の取り下げなら影響は半分。'));
   }else if(repeat&&!firstWorkshop){
     rows.push(C('register:present','このテーマで申し込む','「'+p.title+'」の再発表。前週までに更新すれば最新版で発表。'));
   }else rows.push(C('register:present',label,'「'+p.title+'」'+(repeat?'の再発表。前の質疑を思い出して、説明を磨こう。':slides?'の資料を使う。':'の図を使って、本番の前週までに発表資料を用意する。')));
 }
 // Keep submitted slides available regardless of which notebook is open.
 // A topic submenu still shows only the chosen topic.
 const previousIndex=archiveProject(m);
 if(m.y>=3&&m.projects[previousIndex]&&(!picking||index===previousIndex)){
   const saved=thesisDeck(m);
   if(saved&&!expiredTalk(m,{...e,project:previousIndex},saved)&&
      (previousIndex!==index||distinctArchive(slides,saved))){
     const repeat=alreadyPresented(m,{...saved,project:previousIndex,international:e.international});
     const prize=priorPrize(m,previousIndex,saved.results,e.international)?'　受賞済みの成果を使うため、再受賞の対象外です。':'';
     rows.push(C('register:archive','修論のテーマで発表する','「'+saved.title+'」'+(repeat?'の再発表。前の質疑を踏まえて説明を磨く。':'の資料をそのまま使う。')+prize));
   }
 }
 if(slides&&rows.length){
   const status=slideStatus(m,index,{...e,project:index});
   const opt=rows.find(c=>c.id==='event:register:present');
   if(opt)opt.desc='主図　'+status.lead+(status.sameLead?'（前回と同じ）':'')+
     (status.pending.length?'　未反映の図 '+status.pending.length+'枚':'')+'\n'+opt.desc;
 }
 if(!e.invited){
   const opt=rows.find(c=>c.id==='event:register:present');
   const student=!m.doc&&!e.international&&(e.summer||e.name.endsWith('研究会'));
   const results=slides?.results??slideResults(p);
   const prize=prizeAdvice(m,index,results,undefined,false,!!e.international);
   if(opt&&prize){
     const proposed=slideResults(p);
     const update=!firstWorkshop&&!priorPrize(m,index,proposed,e.international)&&prizeAdvice(m,index,proposed,results,false,!!e.international);
     opt.desc+='\n'+(firstWorkshop?'申込時の資料を使うため、今回は再受賞の対象外です。':update?'今の資料は再受賞の対象外です。'+update:prize);
   }else if(opt&&student)opt.desc+='\n'+(repeat?
       '同じ成果の再発表は賞の対象外。新しい結果を資料に加えよう。':
       '修士向けの'+(e.summer?'ポスター賞':'学生優秀発表賞')+'あり。比較する図と質疑の準備をしよう。');
 }
 const main=rows.find(c=>c.id==='event:register:present');
 if(main&&slides&&!repeat&&alreadyPresented(m,{...slides,project:index,international:!e.international}))
   main.desc+='\n'+(e.international?'国内で発表済みでも、国際会議では初回の発表です。':'国際会議で発表済みでも、国内では初回の発表です。');
 const others=pastTopics(m,e);
 if(picking){
   for(const row of rows)row.config={project:index};
   rows.push(C('register:topics:'+Math.floor(others.indexOf(index)/4),'別のテーマを選ぶ'),
     C('register:back','申込画面に戻る'));
 }else{
   if(others.length)rows.push(C('register:topics','以前のテーマで発表する','作成済みの図があるテーマから選ぶ。'));
   if(!e.international)rows.push(C('register:listen','聴講する','他の研究室の発表を聞く'));
   else if(!rows.length)line='今回は国際会議で発表できる図がまだないね。次の機会に向けて、準備を進めよう。';
   const report=posterVenues.includes(e.name)&&m.talks.some(t=>t.posterPeer==='maeno'&&
      m.projects[t.project]?.key==='metal'&&!t.posterAdvice?.result&&(t.posterAdvice?.greeted||t.posterAdvice?.closed));
   const last=report&&!posterMeetings(m,e.day).length;
   rows.push(C('register:skip','今回は見送る',report?(last?'現在の予定では、前野くんに報告できる最後の会場です。':
     '参加すれば、前野くんに夏の学校の続きを報告できます。'):''));
 }
 if(overlap)for(const option of rows){
   if(option.id==='event:register:present'||option.id==='event:register:archive')
     option.desc+='\n出張を選ぶと'+(e.summer?'ポスター発表':'発表')+'を'+(beamStart(s,e.day)?'当日':'前週')+'に取り下げることになります。';
   if(option.id==='event:register:listen')option.desc='出張を選ぶと聴講は取り消し。';
 }
 if(!picking)line+=globalThis.MLife?.grantConflict?.(m,e.day,'meeting',s.flags?.superEasy)||'';
 if(restored){restored.text=line;restored.choices=rows;}
 const prompt=restored||MX.ask(s,'prof',line,rows,'room',e.name+'の申込');
 prompt.prizeAdvice=true;
 prompt.audience107=true;
 prompt.archive163=true;
}
// A speaking invitation is a separate engagement, not a second draw for
// a student prize. Keep it in the same calendar as ordinary presentations.
function invitedSlot(s){
 const m=s.m,end=m.y*52;
 const clear=w=>{
   if(calendar(s,w).length)return false;
   if(m.doc.degree&&globalThis.DDegree?.calendar?.(s,w).some(label=>!label.endsWith('最終週')))return false;
   if(m.doc.career&&globalThis.DCareer?.calendar?.(s,w).some(x=>x.includes('締切')))return false;
   if(m.doc.funding?.rounds?.some(r=>r.due===w))return false;
   const {month,week}=MX.cal[w];
   if(month===2&&week===2&&m.y>=5)return false;
   return w<end;
 };
 // Prefer four weeks' lead time. Near graduation allow a shorter notice
 // appearance using existing slides, never displacing a booked event.
 for(let w=m.w+4;w<=Math.min(m.w+12,end);w++)if(clear(w))return w;
 for(let w=Math.min(m.w+3,end-1);w>m.w;w--)if(clear(w))return w;
 // Crossing 300 at the spring meeting still leaves the following week.
 // A last-minute replacement can use a ready deck in that free slot.
 if(m.y>=5&&m.w===end-1&&m.doc.career?.pending==null&&clear(m.w))return m.w;
}
// A first appearance in another language is still a new audience. For a
// return visit compare the actual deck with everything already shown there.
// Rehearsing, renaming, or swapping between subsets of old figures won't do.
function freshInvitation(m,international,i,slides){
 const previous=m.talks.filter(t=>t.invited&&!!t.international===!!international&&MScience.sameTopic(m,t.project,i));
 if(!previous.length)return true;
 if(!resultItems(slides?.results).length||previous.some(t=>!t.results))return false;
 return !priorWork(m,{project:i,international,results:slides.results},previous);
}
function invitedArchive(m){
 // Before slide snapshots were stored on the thesis, only the invitation
 // kept the exact deck. Never silently add newer research to that archive.
 const saved=m.meetings.list.find(e=>e.invited&&e.fixed&&(e.archiveProject??e.project)===archiveProject(m));
 return saved?.fixed||thesisDeck(m);
}
function invitationOptions(s,day,international){
 const m=s.m,choices=[];
 const add=(i,fixed)=>{
   const p=m.projects[i];
   if(!p?.figs.length||p.origin==='b4'&&m.lab!=='home')return;
   const slides=fixed||deck(m,i);
   if(!slides&&day<=m.w+2||!freshInvitation(m,international,i,slides))return;
   if(expiredTalk(m,{day,project:i,invited:true,international},slides||{results:slideResults(p),title:p.title}))return;
   const desc=fixed?'修論発表の資料を使う。':day===m.w?'今週、手元の資料で講演する。':slides?'準備済みの資料を使う。本番までに更新もできる。':'前週までに「発表・ゼミ」で発表資料を作ろう。';
   const key=fixed?'archive':String(i);
   const note=globalThis.DDegree?.invitationNote?.(s,day,!slides,i);
   choices.push(C('invite:'+key,fixed?'修論の成果を紹介する':'「'+p.title+'」で引き受ける',(fixed?fixed.title+'　':'')+desc+(note?'　'+note:'')));
 };
 add(m.active);
 // New slides can be made on a reopened notebook. For an undated deck
 // keep the frozen figure evidence rather than counting later measurements.
 for(let i=m.projects.length-1;i>=0;i--){
   if(i===m.active)continue;
   const p=m.projects[i];
   const updated=p.slides&&(p.slideWeek>104||p.slideWeek==null&&
     p.figs.some((f,k)=>p.slideFigMarks?.[k]&&p.data?.[f.data]?.w>104));
   if(MScience.doctoral(p)||updated)add(i);
 }
 const archived=invitedArchive(m),owner=archiveProject(m);
 if(archived&&(!choices.length||owner!==m.active||m.projects[m.active]?.doctoralContinuation||distinctArchive(deck(m,owner),archived)))add(owner,archived);
 return choices;
}
// Old saves can be on the letter itself, or on a reminder queued before
// the decision. Refresh just those lines; never replay a booking or a talk.
function restoreInvitations(s){
 const m=s.m;
 const e=m.meetings?.list.find(x=>x.invited&&x.invite===m.w&&x.status==='open');
 const letter=e&&m.queue.find(q=>q.choices?.some(c=>c.id==='event:invite:skip'));
 if(letter){
   const choices=invitationOptions(s,e.day,e.international);
   if(choices.length)letter.choices=[...choices,letter.choices.find(c=>c.id==='event:invite:skip')];
   else if(letter.choices.length===1||letter.choices.some(c=>{
     const key=c.id.split(':')[2];
     return key!=='skip'&&expiredTalk(m,{...e,project:key==='archive'?archiveProject(m):Number(key)},key==='archive'?invitedArchive(m):null);
   })){
     letter.text='今回は、最初の発表から1年以上たった内容はお引き受けできません。新しい結果がまとまったら、またぜひお願いします。';
     letter.choices=letter.choices.filter(c=>c.id==='event:invite:skip');
   }
   else{
     letter.text='前に紹介した図を使って、初めて実験する学生に、データの読み方を教えていただけませんか。日程は'+MX.date(e.day)+'です。';
     e.tutorial=true;
   }
 }
 for(const q of m.queue)if(q.title==='博士論文の進捗'&&m.stage==='plan'){
   if(letter)m.queue=m.queue.filter(item=>item!==q);
   else {q.text=DDegree.hint(s);q.actor='me';}
 }
}
function inviteSpeaker(s){
 const m=s.m,mt=m.meetings;
 if(!m.doc||m.w<=(mt.inviteBlockedThrough||0)||s.stats.talk<150||m.w%52===1||m.force||m.queue.some(q=>q.choices?.length))return;
 const seen=mt.list.filter(e=>e.invited);
 const eligible=intl=>!seen.some(e=>e.international===intl&&(MX.cal[e.invite].y===m.y||m.w-e.invite<12));
 const abroad=s.stats.talk>=300&&eligible(true);
 const domestic=eligible(false)&&!seen.some(e=>m.w-e.invite<8);
 if(!abroad&&!domestic||seen.some(e=>m.w===e.invite))return;
 const day=invitedSlot(s);
 if(!day)return;
 const overseas=abroad?invitationOptions(s,day,true):[];
 const international=!!overseas.length;
 const choices=international?overseas:domestic?invitationOptions(s,day,false):[];
 if(!choices.length)return;
 const name=international?'国際物性会議・招待講演':'若手物性シンポジウム・招待講演';
 const e={name,invite:m.w,day,international,invited:true,status:'open'};
 mt.list.push(e);mt.list.sort((a,b)=>a.day-b.day);
 const again=m.talks.some(t=>t.invited&&!!t.international===international);
 const letter=international?(again?'今年も英語での招待講演をお願いします。今回は、前回とは別の結果を取り上げていただけませんか。':'若手研究者のセッションで、英語での招待講演をお願いできますか。研究が動き出した瞬間をぜひ伺いたいです。'):
   (again?'前回のお話を聞いて、自分でも測ってみたという学生がいました。今度は別の図を題材に、結果の読み方をお話しいただけませんか。':'どの測定を次に試すか、どうやって決めていますか。研究を始めたばかりの学生に向けて、招待講演をお願いできませんか。');
 const voice=international?'国際会議の世話人':'研究会の世話人';
 const text=day===m.w?'今週の招待講演に急な空きが出ました。直前で恐縮ですが、お手元の資料を使って'+(international?'英語でのご講演':'ご講演')+'をお願いできますか。':
   letter+'　日程は'+MX.cal[day].month+'月第'+MX.cal[day].week+'週です。'+(day<=m.w+2?'急なお願いで恐縮ですが、ご検討ください。':'');
 choices.push(C('invite:skip','今回は辞退する','予定は入れず、お礼の返事だけ送る。'));
 MX.ask(s,voice,text,choices,'room',name+'の依頼');
}
function respondToInvitation(s,opt){
 const m=s.m,e=m.meetings.list.find(x=>x.invited&&x.invite===m.w&&x.status==='open');
 if(!e)return;
 if(opt==='skip'){
   e.status='skip';
   MX.say(s,'me','お声がけいただいたお礼を伝えて、今回は辞退した。','room','世話人への返信');
   globalThis.DDegree?.reminder?.(s,true);
   return;
 }
 const archive=opt==='archive',project=archive?archiveProject(m):Number(opt);
 const p=m.projects[project],slides=archive?invitedArchive(m):deck(m,project);
 if(!p?.figs.length||archive&&!slides)return;
 if(expiredTalk(m,{...e,project},slides)){
   e.status='skip';
   MX.say(s,'me','この資料で最初に発表してから、もう1年。新しい成果をまとめてから、次の機会にお願いしよう。','room',e.name);
   return;
 }
 e.status='present';e.project=project;
 if(archive)e.fixed=slides;
 if(e.day===m.w){
   MX.say(s,'me','「お引き受けします」。返事を送って、さっそくスライドを開いた。','room',e.name);
   forceMeeting(s);
   return;
 }
 const next=slides?e.international?'一番伝えたいこと、英語でも一言で言えるようにしておこう。':'途中で行き詰まったときの実験ノート、最初に見せてみようかな。':
   '本番の前の週までに「発表・ゼミ」で、このテーマの資料を作ろう。';
 MX.say(s,'me',MX.date(e.day)+'、講演を引き受けた。'+next,'room',e.name);
 globalThis.DDegree?.reminder?.(s,true);
}
function thesisShifts(s){
 const m=s.m;
 if(m.lab!=='beam'||!thesisYear(m.y))return;
 const thesis=m.y===2?'修論':'博論';
 if(m.month===8&&m.week===2){
   MX.say(s,beamLead(s),'秋からは'+thesis+'の発表準備もあるし、今年度のビームタイムは来週が最後だよ。測り残しがないか、今のうちにノートを一緒に見ようか。','lab','最後のビームタイム');
 }
 if(m.month===10&&m.week===1){
   MX.say(s,'prof',m.y===2?'シフト表、自分の名前がないって？　10月から2月までは、M2は施設に行かなくていいよ。11月と2月の分は、みんなで回すから。':
     '11月と2月のビームタイム、後輩たちがシフトを組んでくれたよ。D3は10月から2月まで、博論と公聴会に専念してね。','room','ビームタイムの引き継ぎ');
   MX.say(s,'me',m.y===2?'そういえば、去年の秋は鏡さんの名前がなかった。今度は自分が、交代の人にノートを渡す番か。':
     '「先輩、現地で迷ったら電話します」。そう言って、後輩が記録用のノートを持っていった。……うん、任せよう。','room');
 }
}
// Registrations can outlast a warning acknowledged when starting a
// hand calculation. With two weeks to go, only next week could be free.
function handReminder(s,e){
 const m=s.m,hand=m.theory?.jobs?.find(j=>j.method===0),p=m.projects[e.project];
 if(!hand||hand.end<m.w||!p)return '';
 const free=hand.end<e.day-1&&!MX.reservedWeek(s,e.day-1);
 if(free&&p.figs.length&&!expiredTalk(m,e,{results:slideResults(p),title:p.title}))return '';
 return '再来週の'+e.name+'、手計算を終えてからでは資料の準備が間に合わない。今回は発表を見送って、次の機会に新しい結果を持っていこう。'+(e.invited?inviteRisk:'');
}
function schedule(s){
 const m=s.m,meet=m.meetings;
 thesisShifts(s);
 if(m.doc&&m.month===4&&m.week===1)enterDoctor(s);
 if(m.month===2&&m.week===4&&continuing(m))addMeetings(m,m.y+1,m.y+1,true);
 for(const e of meet.list)if(!e.invited&&e.invite===m.w&&e.status==='open')registration(s,e);
 for(const e of meet.list)if(e.day===m.w)skipExpired(s,e);
 const soon=meet.list.find(e=>e.status==='present'&&e.day===m.w+2&&!ready(m,e));
 const warning=soon&&handReminder(s,soon);
 if(warning)MX.say(s,'me',warning,'room',soon.name+'の準備');
 else if(soon&&expiredTalk(m,soon))MX.say(s,'me','再来週の'+soon.name+'、今の資料では前の発表から1年がたってしまう。'+(soon.fixed||soon.invited?'今回は発表を見送ろう。':renewal(m,soon)+'来週までに反映できないと当日取り下げ扱いだ。難しければ早めに連絡しよう。'),'room',soon.name+'の準備');
 else if(soon)MX.say(s,'me','来週までに「'+m.projects[soon.project].title+'」の資料を用意しよう。間に合いそうになければ、早めに世話人に連絡しないと。'+(soon.invited?inviteRisk:''),'room',soon.name+'の準備');
 if(beamStart(s,m.w)&&!m.force){
   const same=overlappingMeeting(m);
   const departure=m.doc?sceneLine(m,'event:beam2',[
     '明日からのビームタイム、測る順番は決まった？　手元の試料で確かめたいことがあれば、シフトに入れておくよ。',
     '測定枠が二週間取れたよ。今のうちに、次の論文で必要になる図を考えておこう。今回は参加する？',
     '明日、施設に向かうよ。試料の状態がいちばんいいときに、どの条件から測ろうか。来られそう？'
   ]):!meet.trips?'明日からビームタイムだよ。初めての施設実験、一緒に行ってみる？':m.month===8?'明日から施設に入るよ。向こう、冷房がきついから上着を忘れずにね。今回は行けそう？':'次のシフトを組んでるんだけど、明日からのビームタイム、入れる？';
   let message=same?'あっ、'+same.name+'とビームタイムが重なってるね。今回はどっちに行く？':departure;
   if(m.y===2&&beamNeeds(s)){
     const need=beamNeeds(s);
     message+='\n'+(need===1?'修論用に、方向か温度の違うデータがもう1件必要だね。':'修論には方向か温度の違うデータが2件必要だね。')+
       (m.month===5?'見送ると、提出に間に合うのは8月の出張だけ。'+(MScience.beamRecovery(m)?'':'1件しか測れないこともあるよ。'):'');
   }
   if(thesisYear(m.y)&&m.month===8)message+='　'+(m.y===2?'修論発表':'博論の公聴会')+'まで、ビームタイムは今回が最後だよ。';
   const requests=MPaper.beamReviews(m,m.beamRequest??m.beamProject);
   if(requests.length)message+='\n'+requests.map(r=>r.paper.journal+'「'+r.paper.title+'」').join('と')+'の査読で、別の条件での測定を頼まれていたね。';
   MX.ask(s,beamLead(s),message+tripWarning(s,'trip'),[
    C('trip','施設実験の条件を決める','今週と来週の2週間。'+(same?'条件を確定するまで、参加予定はそのまま。':'測定方向と試料温度を選ぶ。')),
    beamStay(s)
   ],'lab','大型施設実験');
 }else if(meet.facility===m.w&&!m.force&&!thesisSeason(m)){
    MX.force(s,'event:beam2','大型施設実験　2週目','シフトを交代して、目的の領域を測る');
 }else forceMeeting(s);
}
function forceMeeting(s){
 const m=s.m,e=m.meetings.list.find(e=>booked(e)&&e.day===m.w);
 if(!e||m.force||skipExpired(s,e))return;
 if(e.international&&!e.invited&&!ready(m,e)){withdraw(s,e);return;}
 MX.force(s,'event:venue',e.name,e.status==='present'?'発表・質疑応答':'聴講と交流');
}
// The same events return each year, but the former junior is now the
// person the new cohort watches. Carry a question forward to graduation.
function doctoralSession(s,colloq,opener,source,title){
 const m=s.m,mt=m.meetings;
 // The reserved deck may be from a different project than the current one.
 const theory=source?.kind==='theory';
 const comparison=theory&&source.overlays?.some(o=>o.title===title&&o.expId!=null);
 if(colloq){
   const lines=[
     '予備の図を出したら、後ろの席で「なんで質問が分かるんやろ」って声がした。',
     '「そこ、前から気になってました」。後輩が開いたノートには、去年の自分の説明が絵にしてあった。',
     '質疑で、考えていた二つの解釈を黒板に並べた。「こっちを確かめるなら何を'+(theory?'計算し':'測り')+'ますか？」。気づけば黒板の前に人が集まっていた。',
     '去年、最後に一言で流したところで手が挙がった。今度は止まって、そこに時間を使った。',
     '一年目のノートに残っていた疑問を、最初の一枚に書いた。話し終えると、その一枚にもう一度戻ってほしいと言われた。'
   ];
   MX.say(s,'',opener+lines[m.y-3],'classroom','コロキ');
   if(m.y===3){
     mt.reserveSlide=true;
     MX.say(s,'me','昨日、どこを聞かれても困る気がして、気づいたら予備の図が本編より多くなってたんよ。……昔の先輩も、そうやったんかな。','classroom','発表のあとで');
   }
   return;
 }
 const lines=m.month===7?[
   '後輩が一番迷ったところを聞いてくれた。今まで消していた途中の図を一枚戻して、順番に説明した。',
   '「条件、ひとつずつ変えられませんか」。図を見直した。そうか、あの二つを同時に変えたから、違いが分からなかったんだ。',
   '次の測定の話で詰まったら、隣の席から「それなら、うちの時間を少し使えるかも」。終わってから予定表を開いた。',
   '自信がなくて最後に回した図に、質問が集中した。最初にこの話をすればよかったな。',
   '発表が終わっても、後輩が残ってくれた。ノートを並べると、同じところに赤い丸がついていた。'
 ]:[
   '予想と合わないところを残しておいたら、そこから話が弾んだ。「次はその続きを聞かせてね」',
   '質問の途中で後輩が「あ、分かった」と言った。どこで分かったのか、今度はこちらから聞いてみた。',
   '「この研究、最初の疑問は何だった？」。原稿の最初の段落を、帰ったらもう一度読んでみよう。',
   'ひとつの図を巡って、違う説明が三つ出た。区別するために必要な'+(theory?'計算':'測定')+'をノートに書き留めた。',
   '「前のデータと並べてみて」。'+(comparison?'以前の結果と重ねて':theory?'これまでの計算結果を重ねて':'年をまたいで続けた測定を重ねて')+'、ようやく説明できることがあった。'
 ];
 MX.say(s,'',opener+lines[m.y-3],'classroom','研究室全体発表会');
}
// The current project can change right before a lab meeting. A fallback
// deck belongs to this date only and never replaces the research project.
// The first reservation retains the original save format. A long hand
// calculation can cover both the colloquium and the December lab talk.
function reserveSessions(s,decks){
 const m=s.m,mt=m.meetings;
 const future=[mt.reserve,...(mt.laterDecks||[]),...decks].filter(d=>d?.day>m.w).sort((a,b)=>a.day-b.day);
 if(future.length)mt.reserve=future.shift();else delete mt.reserve;
 if(future.length)mt.laterDecks=future;else delete mt.laterDecks;
}
function sessionPlan(s,target){
 const m=s.m,mt=m.meetings;
 if(!mt||m.slides||!m.projects?.length)return;
 const beforeTrip=m.lab==='beam'&&m.y===1&&m.month===11&&m.week===2;
 const day=target??(beforeTrip?m.w+3:[m.w+1,m.w+2].find(w=>labSession(m,MX.cal[w])));
 if(!day||day<=m.w||!labSession(m,MX.cal[day]))return;
 const label=labSession(m,MX.cal[day]),p=m.projects[m.active];
 const when=day===m.w+1?'来週の':day===m.w+2?'再来週の':MX.date(day)+'の';
 const saved=mt.reserve?.day===day?mt.reserve:mt.laterDecks?.find(d=>d.day===day);
 if(saved)return {label,day,saved,text:when+label+'は「'+saved.title+'」の資料を使える。'};
 const blockedNow=m.force||m.meetings.list.some(e=>booked(e)&&e.day===m.w);
 const problem=!p.figs.length&&cannotPresent(s,{day},p);
 const impossible=!!problem||day===m.w+1&&!!blockedNow;
 const other=m.projects.map((q,i)=>({q,i})).reverse().find(({q,i})=>i!==m.active&&q.slides&&q.figs.length);
 const owner=m.doc&&archiveProject(m);
 const thesis=m.doc&&owner!==m.active&&m.thesis?.presented&&m.thesis.slides&&!m.thesis.draft?m.thesis:null;
 const alt=thesis&&(!other||other.q.origin==='b4')&&m.projects[owner]?
  {day,title:thesis.title||m.projects[owner].title,project:owner,source:'修論発表'}:
  other&&{day,title:other.q.slideTitle||other.q.title,project:other.i,
  source:MScience.doctoral(other.q)?'前の研究':other.q.origin==='b4'?'卒研':'修士の研究'};
 const text=when+label+'、今のテーマのスライドがまだない。'+
  (impossible?'今から新しく作ると間に合わない。':p.figs.length?'「発表・ゼミ」で資料を作ろう。':'図を用意して「発表・ゼミ」で資料を作ろう。')+
  (alt?'「発表・ゼミ」で'+alt.source+'の資料も選べる。':'');
 return {day,label,text,alt,impossible};
}
// The visit uses both remaining weeks. Preview the deck for the actual
// notebook on the ticket; backing out must not change the active project.
function markDepartureDeck(s,q){
 const m=s.m;
 if(m.y!==1||m.month!==11||m.week!==3)return;
 const opt=q.choices.find(c=>c.id.startsWith('event:beamConfirm:'));
 if(!opt||opt.config?.deckChecked)return;
 const i=m.beamRequest??opt.config?.beamProject??m.beamProject;
 const active=m.beamRequest==null&&i!==m.beamProject?i:m.active;
 const next=active===m.active?s:{...s,m:{...m,active,slides:m.projects[active]?.slides}};
 const plan=sessionPlan(next,m.w+2);
 if(!plan||plan.saved)return;
 opt.config={...opt.config,deckChecked:true};
 q.text+='\n帰ったらすぐコロキだよ。出張中は資料を作れないけど、どうする？';
 if(plan.alt){
   const {source,title}=plan.alt;
   q.choices.splice(1,0,{...opt,id:opt.id+':noDeck',label:'資料なしで出張する',desc:'コロキで発表できません。'});
   opt.config={...opt.config,reserveDeck:true};
   opt.label=source+'の資料を用意して出張する';
   q.text+='　'+source+'の「'+title+'」なら使えるよ。';
 }else opt.desc+='\n出張するとコロキで発表できません。';
}
// A save from before the preview, or a delay from a new invitation,
// can leave a meeting inside a hand calculation with no playable week.
function recoverHandDecks(s){
 const m=s.m,hand=m.theory?.jobs?.find(j=>j.method===0);
 if(!hand||m.slides||hand.reviewedThrough>=hand.end+1)return;
 for(let day=Math.max(m.w+1,(hand.reviewedThrough||0)+1);day<=hand.end+1;day++){
   const plan=sessionPlan(s,day);
   if(!plan?.alt)continue;
   const {alt,label}=plan;
   const old=m.queue.find(q=>q.title===label+'の準備'&&q.text?.includes('発表・ゼミ')&&!q.choices);
   const q=old||MX.say(s,'me','','room',label+'の準備');
   q.text=MX.date(day)+'の'+label+'まで手計算が続く。前の資料を用意しておこうかな。';
   q.choices=[{...C('handDeck:'+day,alt.source+'の資料を用意する','「'+alt.title+'」を使う。'),config:alt},
     C('handDeck:skip','今回は資料なしで進む',label+'で発表できません。')];
 }
 hand.reviewedThrough=hand.end+1;
}
const wiringQuestion='試料の抵抗と配線の抵抗は、どうやって区別したんですか？';
function colloquiumQuestion(project,title=project?.slideTitle||project?.title){
 if(project?.kind==='theory')return 'どうしてその近似を選ぶんですか？';
 if(project?.kind==='resist'){
   // A dual-probe study keeps its original kind even for a magnetization-only deck.
   const focus=deckFocus(project,title);
   if(focus.sweepKind==='piezo'||project.key==='piezo'&&focus.mode==='mag')
     return '試料にかかる応力のゼロ点は、どうやって決めたんですか？';
   if(focus.mode==='mag')return '試料ホルダーの磁化の寄与は、どうやって見積もったんですか？';
   if(focus.mode==='xrd')return 'どの回折ピークから、目的の結晶ができたと判断したんですか？';
   if(focus.mode==='phase')return '相図の各点で、転移温度はどうやって決めたんですか？';
   return wiringQuestion;
 }
 if(project?.kind==='nmr')return '磁場をかける向きはどうやって決めたんですか？';
 return '測定条件はどうやって決めたんですか？';
}
// Refresh only the open lines of an older save. Keep the shuffled scores,
// selected research project and the actual experimental conditions intact.
function restoreProbeQuestions(m){
 const oldAnswer='同じ試料で、抵抗と磁化をどちらも 1 mT で測ります';
 const quiz=m.meetings?.quiz;
 if(quiz?.full===oldAnswer)quiz.full=magnetControl({key:'magnet'},0);
 // A pre-189 save may already have shuffled the three answers. Update
 // only the pending full-credit reply, without choosing another question.
 if(quiz?.full===summerAxes&&!quiz.defense&&quiz.day===m.w){
   const e=m.meetings.list?.find(e=>e.summer&&e.day===quiz.day&&e.status==='present');
   const p=e&&m.projects[e.project];
   const q=e&&m.queue?.find(q=>q.title===e.name+'　質疑応答');
   const c=q?.choices?.find(c=>c.id==='event:answer:'+quiz.vals?.indexOf(10)&&c.label===summerAxes);
   const answer=c&&p&&summerReading(p,e.focus||p.slideFocus);
   if(answer){c.label=quiz.full=answer[0];quiz.note=answer[1]}
 }
 for(const q of m.queue||[]){
   if(q.title==='コロキ'&&q.text?.includes(wiringQuestion)){
     const source=m.projects.find(p=>p.kind==='resist'&&q.text.startsWith('「'+(p.slideTitle||p.title)+'」を映した。'));
     if(source)q.text=q.text.replace(wiringQuestion,colloquiumQuestion(source));
   }
   if(q.text?.includes(oldAnswer))q.text=q.text.replace(oldAnswer,magnetControl({key:'magnet'},0));
   if(quiz)for(const c of q.choices||[])if(c.label===oldAnswer)c.label=quiz.full;
 }
}
function sessions(s){
 const m=s.m,at=(mo,w)=>m.month===mo&&m.week===w;
 const month=colloquiumMonth(m,m.y);
 if(m.y===1&&at(11,2)||m.y>=2&&at(month,1)){
  MX.say(s,'prof',m.y===1?'12月の第1週、コロキをお願いできる？　専門の違う人も来るし、最初の一枚で何が面白いのか伝えたいね。':m.y===2?month+'月の第3週は、またコロキの担当だよ。去年の自分が聞いても分かるように、説明してみて。':month+'月の第3週、コロキをお願い。'+[
    '今年入ってきた人にも、研究の出発点が分かるようにね。','去年の質問で、気になってるものはある？','後輩が質問しやすいように、途中で一度、間を取ってみて。',m.lab==='theory'?'計算の見通しも聞かせてもらえるかな。':'測定の見通しも聞かせてもらえるかな。','最初にこのテーマを選んだきっかけから話してくれる？'
  ][m.y-3],'room','コロキの担当');
 }
 const plan=sessionPlan(s);
 recoverHandDecks(s);
 const hand=m.theory?.jobs?.find(j=>j.method===0);
 if(plan?.alt&&m.lab==='beam'&&m.y===1&&at(11,2))
   MX.say(s,'prof','来週から施設実験に行くと、戻った週にコロキだよ。今週のうちに「発表・ゼミ」で'+plan.alt.source+'の資料を用意しておけるよ。','room','コロキの準備');
 else if(plan&&!plan.saved&&!m.queue.some(beamChoice)&&!(hand&&hand.end+1>=plan.day)&&(m.doc?.career||m.career).pending==null&&(plan.day===m.w+2||plan.impossible&&plan.alt&&!m.force)){
   MX.say(s,'me',plan.text,'room',plan.label+'の準備');
   if(plan.alt&&plan.impossible&&!m.force)MX.say(s,'prof','前に見せてくれた「'+plan.alt.title+'」、あの続きが気になるなあ。今回はその資料で話してみる？','room','前の研究を振り返る');
 }
 const label=labSession(m,m),colloq=label==='コロキ',interim=label==='修士中間発表';
 if(label){
  if(m.meetings.lastSession===m.w)return;
  m.meetings.lastSession=m.w;
  const backup=m.meetings.reserve?.day===m.w?m.meetings.reserve:null;
  reserveSessions(s,[]);
  if(!m.slides&&!backup){
    penalty(s,label,false);
    const again=m.meetings.lastMissedSession;
    m.meetings.lastMissedSession=m.w;
    MX.say(s,'me','自分の番になっても、映せるスライドが一枚もない。前に出て、準備が間に合わなかったことを謝った。','classroom',label);
    MX.say(s,'prof',again?'前にも同じことがあったね。今度は、構成が決まった段階で一度私に見せて。締切の前に一緒に確認しよう。':
      interim?'一年目の進み具合をみんなで確かめる大事な日だったんだよ。あとで、研究ノートを持って私のところに来て。':
      '途中までの結果でも、相談したいことはあったでしょう。みんなが集まる機会は限られてるから、次は早めに用意しようね。','classroom',label);
    if(colloq&&m.y===3){
      m.meetings.missedColloq=true;
      MX.say(s,'me','4回生の頃、博士の先輩ならどんな質問にも答えられると思ってた。自分は悩んでるところを見せるのが怖くて、ノートを開いたまま、最初の一枚も書けなかった。','room','白紙のスライド');
    }
    return;
  }
  rehearsalMemory(s,'lab');
  const source=m.projects[m.slides?m.active:backup.project];
  const title=m.slides?m.slideTitle||source.title:backup.title;
  const opener='「'+title+'」を映した。';
  if(m.doc)doctoralSession(s,colloq,opener,source,title);
  else{
   const detail=colloq?(m.y===1?'専門用語を一つずつ言い換えたら、後ろの席の人が大きくうなずいてくれた。':'「'+colloquiumQuestion(source,title)+'」。一年前の自分も、同じところでつまずいたっけ。'):
    interim?'一年目に分かったことと、二年目に確かめたいこと。話してみると、次に何をすればいいのかがはっきりしてきた。':
    m.month===7?(m.y===1?'「うちの試料でも似たことがあってね」。先輩との話は、休憩時間になっても終わらなかった。':'後輩の質問に答えていたら、先生が笑った。「それ、去年は君が聞いてたね」'):
    m.y===1?(source?.origin==='b4'&&m.lab!=='home'?'「卒研で残った疑問、今の研究でどこまで分かりそう？」。ノートに二つのテーマを並べてみた。':'「この先、何を測りたい？」。答えながら、新年の予定がひとつ決まった。'):
    !defenseExpected(s)?'「そこ、もう一度考えてみようか」。先生と並んで、年が明けたら確かめたいことを書き出した。':
    manuscriptReady(m.thesis)?'修論発表のつもりで話してみた。手を挙げたのは、いつも隣の席で話を聞いてくれる人だった。':'質問をノートに書き留めた。この説明、修論にも入れておこう。';
   MX.say(s,'',opener+detail,'classroom',label);
  }
  MX.gain(s,'talk',3);
  MX.gain(s,'study',2);
 }
 if(m.y===1&&at(2,m.lab==='macro'?3:1)){
  MX.say(s,'me',m.lab==='macro'?'卒論発表。今年は客席から見てるのに、去年の自分を思い出して手に汗が……。':'修論と卒論の発表会。先輩、質問されるたびにぴったりの予備スライドが出てくる。何枚用意したんだろう。','classroom','発表会を聴講');
  MX.gain(s,'talk',2);
 }
 if(m.doc&&m.w===MX.juniorTalk(m)){
   const lines=[
     m.meetings.missedColloq?'卒論発表の後、後輩がノートを片手に声をかけてくれた。「先輩のコロキのこと、前に話してくれたでしょう。私も悩んでたんですけど、途中の結果も見せてみました」':m.meetings.reserveSlide?'卒論発表の後、4回生がそっと画面を見せてくれた。「先輩のコロキを見て、自分も予備を作りました。結局、一枚も使いませんでしたけど」':m.meetings.reserveNote?'卒論発表の後、後輩がノートを見せてくれた。「先輩のコロキを聞いて、私も質問されそうなことを書き出してみたんです」':'後輩が最後の質問に答え終えるまで、こっちも息を止めていた。',
     '「今のデータだけでは、まだ分かりません」。そこで一呼吸置いて、後輩は次にやりたい実験の話を始めた。',
     '去年は客席でそわそわしていた後輩が、今年は4回生にマイクを渡していた。',
     '何度も練習していた最初の一言が、今日は後ろの席までよく聞こえた。',
     '「この図を使ってもいいですか？」と相談に来た日のことを覚えている。今はもう、自分の言葉で説明できてる。'
   ];
   MX.say(s,'',lines[m.y-3],'classroom','卒論発表会');
   const ta=globalThis.MTA?.active(m);
   if(ta)ta.witnessed=true;
   if(m.y===3&&m.meetings.reserveNote&&!m.meetings.reserveSlide)MX.say(s,'me','うわ、びっしりやなあ。これ、書くだけでちょっと落ち着くよな。','classroom','ノートの続き');
   if(m.y===3&&m.meetings.reserveSlide)MX.say(s,'me','そっか。……でも、あれ作っとくと、ちょっと安心して前に立てるやろ？','classroom','予備の一枚');
   MX.gain(s,'talk',2);
 }
 if(m.y===2&&m.lab==='macro'&&at(2,3))juniorPresentation(s);
}
function juniorPresentation(s){
 const m=s.m,t=m.social;
 const student=MSocial.members(s).filter(p=>p.year==='4回生'&&t.mentored[p.id])
  .sort((a,b)=>(t.lastLesson?.[b.id]||0)-(t.lastLesson?.[a.id]||0))[0];
 if(!m.thesis.presented){
  const note=student?'先輩、卒論発表が終わりました！　前に一緒に考えてくれたところ、ちゃんと自分の言葉で説明できました。':
    '研究室のグループに「卒論発表、全員終わりました！」と写真が届いた。みんな、いい顔してる。「お疲れさま」って送った。';
  MX.say(s,student?.id||'me',note,'home','卒論発表会');
  return;
 }
 const text=student?student.name.split(' ')[0]+'さんの卒論発表。あの日、一緒にノートを開いて悩んだところだ。今はひとりで堂々と説明してる。':
   '卒論発表。後輩が最後の質問に答え切った。こっちまで、ほっとしてしまった。';
 MX.say(s,'me',text,'classroom','卒論発表会');
}
// A thesis can draw on more than one project. Only completed analyses of
// measurements from the master's course count. A submitted thesis is final.
// Count only unanalysed runs that would add an independent master's result.
// The data selector lets the player work on the shortest remaining pass first.
function thesisBacklog(s){
 const m=s.m;
 const seen=new Set(),work=new Map();
 for(const [i,figs] of MScience.thesisGroups(s))
   for(const f of figs)seen.add(MScience.thesisKey(m,i,m.projects[i].data[f.data]));
 for(const [i,p] of m.projects.entries()){
   if(p.origin==='b4'&&m.lab!=='home')continue;
   for(const d of p.data){
     if(!(d.w>0)||d.analyzed)continue;
     const key=MScience.thesisKey(m,i,d),cost=p.kind==='arpes'&&!d.beam44&&!d.cut?2:1;
     const old=work.get(key);
     if(seen.has(key)||old&&(old.cost<cost||old.cost===cost&&(i!==m.active||i===old.i)))continue;
     work.set(key,{i,d,cost});
   }
 }
 return [...work.values()].sort((a,b)=>a.cost-b.cost||(b.i===m.active)-(a.i===m.active));
}
// The shortest limited calculation may give both missing quantities. A
// numerical job can also finish while analysing an existing result, but
// hand calculation occupies every remaining week. Never inspect a job's roll.
function theoryWork(m,missing,pending,forecast){
 // A proposed hand run can itself supply missing results. Include its finish
 // date and possible outputs, never queue a trial run or roll a success here.
 const jobs=m.theory?.jobs||[];
 const hand=forecast?.run||jobs.find(j=>j.method===0);
 const reserved=Math.max(0,(forecast?.end??hand?.end??(m.w-1))-m.w+1);
 // Count independent outputs using only visible settings and finish dates.
 // A job may arrive while we analyse another quantity. Do not read its roll.
 const available=new Set(),expected=new Set();
 let arrival;
 for(const j of (forecast?.run?[...jobs,forecast.run]:jobs.slice()).sort((a,b)=>a.end-b.end)){
   if(!missing)break;
   const p=m.projects[j.project];
   if(p?.kind!=='theory')continue;
   const known=new Set(p.data.map(MScience.conditionKey));
   const pool=MTheory.outputPool(p,j);
   // A requested repeat uses an output slot even when it earns no new figure.
   for(const output of j.wide?pool:pool.slice(0,2)){
     const key=MScience.conditionKey({...j,output,theory:true,strainStudy:p.strainStudy});
     if(known.has(key))continue;
     const id=j.project+'|'+key;
     if(j.end<m.w+reserved+pending)available.add(id);
     if(j.method>0&&j.end>=m.w&&!arrival){
       expected.add(id);
       if(expected.size>=missing)arrival={end:j.end,limited:!j.wide,project:j.project};
     }
   }
 }
 const extra=Number(missing>available.size);
 return {measure:reserved+extra,prep:0,wait:0,reserved,extra,arrival,limited:extra||hand&&!hand.wide};
}
// Only project the selected operation, assuming success. Reuse the real
// thesis and backlog filters without rolling, changing the notebook or
// inspecting the outcome of a batch. Other projects remain available.
function afterExperiment(s,action){
 const m=s.m,id=action.id,review=MPaper.reviewWork(s,id);
 const index=review?.i??m.active,p=m.projects[index];
 if(!p||!review&&!id.startsWith('sci:'))return;
 const q={...p},run=review?.run??MScience.plannedMeasurement(s,action);
 let papers=m.papers;
 let repeat=false;
 if(run){
   repeat=run.repeat;
   // A review and an ordinary NMR run can be half finished independently.
   if(review){
     const half=run.weeks===2;
     papers=m.papers.map(a=>a!==review.paper?a:{...a,experiment:half,accumulating:half,
       nmrStart:m.w,reviewTarget:run.config});
   }else if(run.weeks===2){q.pending=run.config;q.nmrStart=m.w;}
   else q.pending=null;
   if(run.weeks===1)q.data=p.data.concat({...run.config,w:m.w,analyzed:false});
 }else if(id==='sci:analyze'||review?.d){
   const d=review?.d??MScience.waiting(p);
   if(!d)return;
   const i=p.data.indexOf(d);
   repeat=MScience.thesisRepeat(s,index,d,true);
   q.data=p.data.slice();
   if(p.kind==='arpes'&&!d.beam44&&!d.cut)q.data[i]={...d,cut:true};
   else{
     q.data[i]={...d,analyzed:true};
     q.figs=p.figs.concat({data:i});
   }
 }else if(id==='sci:prep')q.prep=1;
 else if(id==='sci:develop')q.dev=(p.dev||0)+1;
 else if(id==='sci:synth')q.batch={};
 else if(id==='sci:xrd'){
   q.crystal=true;q.prep=1;
   q.figs=p.figs.concat({data:p.data.length});
   q.data=p.data.concat({mode:'xrd',w:m.w,analyzed:true});
 }else return;
 const projects=m.projects.slice();projects[index]=q;
 return {state:{...s,m:{...m,projects,papers}},repeat};
}
// A booking is tied to a calendar month. Do not charge a week spent on
// leave, in an internship or at a meeting a second time as instrument wait.
function closure(m,from,available){
 const day=MX.cal[from];
 if(!day||!['home','macro'].includes(m.lab)||m.booked?.[day.y]!==day.month)return;
 let blocked=0;
 for(let w=from;MX.cal[w]?.month===day.month;w++)
   if(!available||available(w))blocked++;
 return {blocked,first:!available||available(from)?from:null};
}
function instrumentWait(window,a,other){
 if(!window?.blocked)return 0;
 // An NMR slot is held only for the week immediately after its first half.
 // A new sample or a synthesis can be prepared during the closure.
 const held=window.first&&a.p.pending&&a.p.nmrStart===window.first-1?1:0;
 if(a.measure+(other?.measure||0)<=held)return 0;
 return Math.max(0,window.blocked-held-a.setup-(other?.setup||0));
}
// Optimistic cost: first-try success, including the unfinished half of an
// NMR acquisition. An ongoing repeat still occupies a week before a new run.
function acquisition(p,missing,studyData=p.data){
 if(!missing)return {measure:0,prep:0,setup:0};
 // Diffraction includes analysis in the same week. Before the first
 // crystal, an instrument closure still permits a synthesis attempt.
 const xrd=p.key==='synth'&&!p.data.some(d=>d.mode==='xrd');
 const setup=xrd?Number(!p.crystal&&!p.batch):Number(!p.prep);
 const dev=['current','piezo','pressure'].includes(p.key)?Math.max(0,3-(p.dev||0)):0;
 // A successful diffraction run identifies the phase and mounts the
 // crystal. No additional preparation is needed before the first probe.
 const prep=setup+dev;
 const repeat=p.pending&&studyData.some(d=>d.w>0&&MScience.conditionKey(d)===MScience.conditionKey(p.pending));
 let measure=missing,retries=0,credits;
 if(p.kind==='nmr'){
   // A first half or a retry saves one week per missing, distinct result.
   const held=new Set(studyData.filter(d=>d.w>0).map(MScience.conditionKey));
   if(p.pending)held.add(MScience.conditionKey(p.pending));
   const failed=new Set(MScience.retryRuns(p).map(MScience.conditionKey).filter(key=>!held.has(key)));
   const fresh=missing-Number(!!p.pending&&!repeat);
   retries=Math.min(fresh,failed.size);
   if(missing===1)credits=p.pending&&!repeat?[MScience.conditionKey(p.pending)]:[...failed];
   measure=Number(!!p.pending)+2*fresh-retries;
 }
 return {measure,prep,setup,repeat,retries,xrd,credits};
}
// At most two figures are needed. Compare a single notebook with taking
// one independent result from each of two notebooks. Setup and unfinished
// halves belong to the individual notebook; an instrument closure is shared.
function figureRoute(m,missing,passes,write,slides,pending,running,window){
 const eligible=m.projects.flatMap((p,i)=>{
   if(running&&p.kind!=='theory'||missing&&p.origin==='b4'&&m.lab!=='home')return [];
   return [{p,i}];
 });
 function single({p,i},n){
   const data=p.kind==='nmr'&&n?eligible.flatMap(o=>
     MScience.thesisStudy(m,i)===MScience.thesisStudy(m,o.i)?o.p.data:[]):p.data;
   return {...(running||acquisition(p,n,data)),p,i};
 }
 function price(a,other){
   const measure=a.measure+(other?.measure||0),prep=a.prep+(other?.prep||0);
   const wait=instrumentWait(window,a,other);
   const idle=Math.max(0,wait-pending-slides);
   const analysis=passes-Number(!!a.xrd)-Number(!!other?.xrd);
   return {...a,other,measure,prep,wait,idle,analysis,minimum:write+analysis+measure+prep+slides+idle};
 }
 const routes=eligible.map(o=>price(single(o,missing)));
 const active=routes.find(r=>r.i===m.active);
 let best=active||routes[0];
 // On a tie, avoid a switch this week, then favour completing runs
 // already in progress over new acquisitions in an unrelated notebook.
 function consider(r){
   if(r.minimum!==best.minimum){if(r.minimum<best.minimum)best=r;return;}
   if((r.i===m.active)!==(best.i===m.active)){if(r.i===m.active)best=r;return;}
   const halves=x=>Number(!!x.p.pending&&!x.repeat)+Number(!!x.other?.p.pending&&!x.other.repeat);
   if(halves(r)>halves(best))best=r;
 }
 routes.forEach(consider);
 if(missing&&!running){
   // Local referee runs have their own reservation and never replace the
   // pending settings on the experiment screen. A repeat adds no new result.
   const reviews=[];
   for(const [review,paper] of m.papers.entries()){
     const source=eligible.find(o=>o.i===paper.project);
     if(!source)continue;
     const plan=MPaper.reviewRun(m,paper);
     if(!plan)continue;
     const {i,p}=source,{config,weeks}=plan;
     const key=MScience.thesisKey(m,i,config);
     if(eligible.some(o=>o.p.data.some(d=>d.w>0&&MScience.thesisKey(m,o.i,d)===key)))continue;
     // A new review can start while the regular experiment is repeating
     // a condition. It never borrows the ordinary run's reserved week.
     const run={i,p:{...p,pending:paper.accumulating?config:null,nmrStart:paper.nmrStart},review,
       measure:weeks,prep:0,setup:0,credits:[MScience.conditionKey(config)]};
     if(missing===1)consider(price(run));
     else reviews.push(run);
   }
   if(missing===2&&(eligible.length>1||reviews.length)){
     const one=[...reviews,...eligible.map(o=>single(o,1))];
     for(const a of one)for(const b of one){
       if(a===b||a.i===b.i&&a.review==null&&b.review==null)continue;
       if(a.credits?.length===1&&b.credits?.length===1&&a.credits[0]===b.credits[0]&&
          MScience.thesisStudy(m,a.i)===MScience.thesisStudy(m,b.i))continue;
       consider(price(a,b));
     }
   }
 }
 return {active,route:best};
}
function splitAdvice(m,route,prompt=false){
 const {p,other,repeat}=route;
 const label=r=>r.review!=null?'「論文」の「'+m.papers[r.review].title+'」の追加実験':'「'+r.p.title+'」';
 return label(route)+'と'+label(other)+'で'+
   (p.pending&&other.p.pending&&!repeat&&!other.repeat?(prompt?'積算を1週ずつ進めよう。':'積算の後半を1週ずつ終えよう。'):'1件ずつ結果をそろえよう。');
}
function thesisSource(m,item){
 const p=m.projects[item.i],n=p.data.indexOf(item.d)+1;
 return '未解析の'+(p.kind==='theory'?'計算':'測定')+n+(item.d.title?'「'+item.d.title+'」':'');
}
function thesisBudget(s,forecast){
 const projected=forecast?.action&&afterExperiment(s,forecast.action);
 if(projected)s=projected.state;
 const m=s.m,t=m.thesis,{due,defense}=deadlines(s);
 if(m.y!==2||t.failed||t.presented||m.w>=defense)return null;
 if(manuscriptReady(t))return !t.slides&&m.w+1===defense?{target:'thesis',urgent:true,text:'来週は修論発表。今週中に発表資料を仕上げよう。'}:null;
 const left=due-m.w+1,write=4-t.progress,need=Math.max(0,2-MScience.thesisFigures(s).length);
 const backlog=need?thesisBacklog(s):[];
 const pending=backlog.slice(0,need);
 const missing=need-pending.length,passes=pending.reduce((a,d)=>a+d.cost,0)+missing;
 if(missing&&m.lab==='beam'){
   const last=lastBeam(2),closed=m.w===last?declined(m,last):m.w>last&&m.meetings.facility!==m.w;
   if(closed)return {target:'thesis',urgent:true,closed:true,missing,text:'修論用のデータがあと'+missing+'件必要ですが、提出前の施設実験は終了しました。'};
   return null;
 }
 const slides=Number(!t.slides&&forecast?.action?.id!=='event:slides'&&defense===due+1);
 const theory=m.lab==='theory',running=theory&&theoryWork(m,missing,pending.length,forecast);
 const from=forecast?.end==null?m.w:forecast.end+1;
 const window=missing&&closure(m,from,forecast?w=>w===m.w||!MX.reservedWeek(s,w):null);
 const {active,route}=figureRoute(m,missing,passes,write,slides,pending.length,running,window);
 if(!route)return null;
 const {p,i,measure,prep,wait,minimum,idle,repeat,xrd,analysis}=route;
 // The earliest filing date can differ from the route that requires no
 // additional calculation. Prefer the running job if it still fits.
 const arrival=running?.arrival;
 // A numerical job finishes at the end of its last week. Existing results
 // may be analysed during that time, but a booked week cannot be used twice.
 const free=arrival&&!running.reserved?Array.from({length:Math.max(0,left)},(_,i)=>m.w+i)
   .filter(w=>!MX.reservedWeek(s,w)):[];
 const afterRun=arrival?free.filter(w=>w>arrival.end).length:0;
 const onTime=arrival&&free.length>=write+analysis&&afterRun>=write+analysis-pending.length;
 const waiting=!!(onTime&&!pending.length);
 // Multi-week commitments need the same prerequisites even outside the
 // reminder window. The caller counts available weeks after the end date.
 if(forecast){
   const first=pending[0];
   const prepare=!need?'event:write':!first?'':first.i!==m.active?'sci:open:'+first.i:
     pending.some(v=>v.d===MScience.waiting(m.projects[m.active]))?'sci:analyze':'sci:select';
   const result={analysis,acquire:measure+prep+idle-(route.reserved||0),prepare};
   if(projected?.repeat&&need)result.repeat=true;
   if(forecast.now){
     // Waiting uses calendar time, not an action to launch another job.
     if(onTime)result.acquire=0;
     const current=m.projects[m.active],d=current&&MScience.waiting(current);
     // A different run with the same (new) condition also works, provided
     // it takes no longer than the last analysis in the shortest schedule.
     const usable=!!d&&pending.length>0&&d.w>0&&
       backlog.some(x=>MScience.thesisKey(m,x.i,x.d)===MScience.thesisKey(m,m.active,d))&&
       (current.kind==='arpes'&&!d.beam44&&!d.cut?2:1)<=pending.at(-1).cost;
     Object.assign(result,{first,source:first&&thesisSource(m,first),missing,route,usable,waiting});
   }
   return result;
 }
 if(left>Math.max(minimum,active?.minimum||0)+3||left<=0)return null;
 const urgent=left<=minimum,late=left<minimum;
 const blocked=wait>0&&!route.setup&&!route.other?.setup;
 const usePending=pending.length&&(!missing||blocked||onTime||theory&&!route.extra);
 const review=route.review!=null&&!usePending&&!blocked;
 const target=review?'paper':route.reserved?'research':usePending?(pending[0].i===m.active?'analysis':'research'):missing&&(!blocked||t.slides)?'research':'thesis';
 const switchTo=usePending?pending[0].i:i;
 const research=theory?[route.reserved&&'手計算の続き'+route.reserved+'週',route.extra&&'標準・限定計算1週']:
   route.other?[prep&&'準備・開発'+prep+'週',(p.kind==='nmr'&&route.other.p.kind==='nmr'?'NMR測定':'測定')+measure+'週']:
   xrd?[prep&&'合成1週','X線回折1週',measure>1&&'物性測定1週']:
   [prep&&'準備・開発'+prep+'週',measure&&(p.kind==='nmr'?'NMR測定':'測定')+measure+'週'];
 const effort=[...research,
   analysis&&'解析'+analysis+'週','執筆'+write+'週',slides&&'発表資料1週',idle&&'装置待ち'+idle+'週'].filter(Boolean).join('、');
 const other=route.other,split=other?splitAdvice(m,route):'';
 const next=review?'「論文」で「'+m.papers[route.review].title+'」の査読対応の'+
   (p.pending?'積算の後半を終えよう。':'追加実験を始めよう。'):
   route.reserved?'今の手計算を終えてから次の作業に進もう。':
   usePending?thesisSource(m,pending[0])+'を図にしよう。':
   blocked?(t.slides?'装置の予約は来月から。':'装置を待つ間にスライドを作ろう。'):
   split?split:theory&&missing?'計算機が空いていなければ手計算で進めよう。':
   xrd?(p.batch||p.crystal?'まずX線回折で結晶を調べよう。':'結晶を合成して、次の週にX線回折で確かめよう。'):prep?'実験の準備を進めよう。':measure?p.pending?(repeat?'積算を終えたら別の条件で測ろう。':'積算の後半を終えよう。'):route.retries?'前に失敗した条件なら、1週で測り直せる。':'まだ図にしていない条件で測ろう。':'原稿を書こう。';
 const margin=left-minimum;
 const assumption=route.limited&&!onTime&&missing===2?'限定計算で2件取得できた場合。1件なら、追加計算に少なくとも1週必要。':
   xrd?'回折で目的相を確認したら、すぐに物性を測れる。':'';
 const alternative=active&&active.minimum>minimum?'今のテーマで測るなら'+active.minimum+'週。':'';
 const method=alternative&&p.kind==='resist'&&p.key==='b4'?'電気抵抗のテーマ':'';
 const switchNote=!review&&switchTo!==m.active&&!route.reserved?'「'+m.projects[switchTo].title+'」'+(method&&!usePending?'（'+method+'）':'')+'に戻り、':'';
 const advice=late?(alternative?(split?'両テーマを合わせても、':'「'+p.title+'」に戻っても、'):'')+'あと'+(-margin)+'週足りない。今年度の提出と発表の両方を終えるのは難しい。':
   ((missing||analysis)?'失敗に備えた予備は'+margin+'週。':'')+
   (split?'':switchNote)+next;
 let text='提出まで今週を含めて'+left+'週。'+alternative+'最短'+minimum+'週（'+effort+'）。'+assumption+advice;
 if(onTime){
   const d=MX.cal[arrival.end],span=arrival.end-m.w+1;
   const when=span===1?'今週':d.month+'月第'+d.week+'週';
   const subject=arrival.project!==m.active?'「'+m.projects[arrival.project].title+'」の':'';
   const idleWeeks=Math.max(0,free.length-afterRun-pending.length);
   const spare=free.length-write-analysis-idleWeeks;
   const detail='解析'+analysis+'週、執筆'+write+'週';
   const flexible=idleWeeks+spare;
   const last=free[flexible],day=MX.cal[last];
   const by=last===m.w+1?'来週':day.month+'月第'+day.week+'週';
   const after=waiting?'結果がそろったら'+(span===1?'来週から':'')+'解析しよう。':
     flexible?'今週は'+switchNote+thesisSource(m,pending[0])+'を解析できる。休養や資料作りを先にして、'+by+'から解析を始めても間に合う。':
       '今週は'+switchNote+next;
   text=subject+(arrival.limited?'限定計算':'網羅計算')+'は'+when+(span===1?'':'に')+'終了予定。提出まで今週を含めて'+left+'週。'+
     '必要な結果が得られれば、'+detail+'で間に合う。'+after+
     (arrival.limited&&missing===2?'結果が1件なら追加計算が必要だ。':'')+
     (idleWeeks?'計算待ちの間にほかの行動を選べるのは'+idleWeeks+'週。':'')+'結果が届いた後の予備は'+spare+'週。';
 }else if(arrival&&!running.reserved&&!late){
   text+='実行中の計算が終わるのを待つと間に合わない。';
 }
 return {target,urgent,missing,analysis,measure,prep,late,minimum,left,text,waiting,split,alternate:!!alternative,running:!!onTime};
}
// Only a draft can be made without two independent master's results.
// Store the figure references at submission so later analyses cannot leak in.
const rehearsalPartner=s=>s.m.lab==='beam'?'晴海先輩':'同期';
// Use the same provisional subjects in the slide editor and the first
// manuscript prompt. A duplicate in an unselected book cannot take a slot.
function defaultSubjects(s,topics=thesisTopics(s)){
 const picked=[];
 for(const {i} of topics){
   const n=MScience.thesisFigures(s,[...picked,i]).length;
   if(n>picked.length)picked.push(i);
   if(n>=2)break;
 }
 return picked;
}
function slideSubjects(t){
 if(t.projects?.length)return t.projects;
 if(t.slideFigures?.length)return [...new Set(t.slideFigures.map(r=>r.project))];
 return Number.isInteger(t.project)?[t.project]:[];
}
function sameFigure(a,b){
 return a.project===b.project&&a.index===b.index;
}
// Match by source notebook AND figure. Use the current edition from the
// manuscript, keeping the order practised by the player, then append new work.
function updateSlides(m,refs,changed=false){
 const t=m.thesis,old=t.slideFigures||[];
 if(t.rehearsed&&old.length){
   const kept=old.map(r=>refs.find(next=>sameFigure(r,next)));
   const lost=kept.findIndex(r=>!r);
   if(!changed&&lost<0){
     const used=new Set(kept);
     t.slideFigures=kept.concat(refs.filter(r=>!used.has(r)));
     return '';
   }
   t.rehearsed=false;
   t.slideFigures=refs.slice();
   const label=r=>r?.edition?.name||m.projects[r?.project]?.figs[r?.index]?.title;
   const removed=label(old[lost]),added=label(refs.find(r=>!old.some(prev=>sameFigure(prev,r))));
   const reason=removed?'「'+removed+'」'+(added?'を「'+added+'」に差し替えた。':'を資料から外した。'):'主題を変更した。';
   return reason+'もう一度通し練習をしよう。';
 }
 if(changed)t.rehearsed=false;
 t.slideFigures=refs.slice();
 return '';
}
// Immutable curves need only their submission level. Storing the levels
// alongside the ordered submission also survives figure-index migrations.
function thesisLevel(t,r){
 if(!r)return;
 const i=t.submittedFigures?.findIndex(f=>sameFigure(f,r));
 return r.edition?.lv??r.versionLv??t.submittedLevels?.[i];
}
function thesisFigure(m,q,r){
 q.figure=r;
 if(!m.thesis?.submittedFigures?.length)return;
 q.plotVersion='修論の図';
 const lv=thesisLevel(m.thesis,r);
 if(Number.isFinite(lv))q.versionLv=lv;
 else delete q.versionLv;
}
function thesisRefs(s){
 const m=s.m,t=m.thesis;
 if(t.submittedFigures)return t.submittedFigures;
 const main=thesisIndex(s);
 const projects=t.projects?.length?t.projects:defaultSubjects(s);
 const refs=[...MScience.thesisGroups(s,projects,t.completedWeek??t.sent)].flatMap(([project,figures])=>figures
   .map(f=>{
     const p=m.projects[project],ref={project,index:p.figs.indexOf(f)};
     const edition=globalThis.MPaper?.mutableEdition?.(s,p,f);
     return edition?{...ref,edition,plotVersion:'修論の図'}:ref;
   }));
 const rank=r=>r.project!==main?2:r.index===t.evidence?.index?0:1;
 refs.sort((a,b)=>rank(a)-rank(b));
 return refs;
}
// A reserve slide is part of preparing a defense, never another weekly
// action or a source of points. Keep its purpose so that an early choice
// follows the figures actually submitted, including a change of theme.
const backupLabels={method:'測定の読み方',compare:'条件の比較',limits:'解釈の限界'};
const backupLabel=(m,key)=>m.lab==='theory'&&key==='method'?'計算の読み方':backupLabels[key];
const backupHints={
 resist:'電圧計で読み取れる最小の信号はどのくらいか。ゼロと見分けられる範囲を考えよう。',
 mag:'試料を支える部分も磁場に応答する。試料だけの信号をどう見分けるか。',
 ac:'交流磁場の大きさと周波数を確認しよう。応答が遅れると、どの成分に表れるだろう。',
 xrd:'ピークが見えない場合、検出できる量の下限はどのくらいか。',
 arpes:'線が薄くなったところでは、バンドの位置と光電子の強度を分けて考えよう。',
 t1:'磁化の戻り方をどの時間範囲で追ったか。速い成分を見落としていないかな。',
 spectrum:'基準の周波数はどこか。共鳴線の位置と幅を分けて説明しよう。',
 phase:'一つの点を指して、元の測定からその温度をどう決めたかを説明しよう。'
};
function thesisConditions(owner,d){
   const arpes=owner.kind==='arpes';
   const cut=arpes?d.title?.match(/([ΓXM]–[ΓXM])・([0-9.]+) K/):null;
   return {mode:d.mode||owner.kind,field:d.field??d.fieldT,sample:d.sample,pressure:d.pressure,range:!!d.fixedRange,
     strain:d.strain,current:d.currentMA,direction:d.direction??cut?.[1],temperature:d.temperature??(cut?Number(cut[2]):undefined)};
}
function changedCondition(a,b){
 const diff=Object.keys(a).filter(k=>a[k]!==b[k]);
 return diff.length===1&&a[diff[0]]!=null&&b[diff[0]]!=null?diff[0]:null;
}
// Compare the submitted figures in rehearsal order. The first slide is
// still the opening slide even if the control is on a later page.
function backupPair(m,refs,axis){
 const rows=[];
 for(const r of refs){
   const book=m.projects[r?.project],d=book?.data[book.figs[r.index]?.data];
   if(d)rows.push({r,d,settings:thesisConditions(book,d)});
 }
 let best;
 const axes=['sample','pressure','strain','current','temperature','direction','field','range','mode'];
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
   const {r:a,settings:u}=rows[i],{r:b,settings:v}=rows[j];
   if(!MScience.sameTopic(m,a.project,b.project))continue;
   const key=axis==='structure'&&(u.mode==='xrd')!==(v.mode==='xrd')?'structure':changedCondition(u,v);
   if(!key||key!=='structure'&&!axes.includes(key))continue;
   if(key==='sample'&&!MScience.samePrecision(rows[i].d,rows[j].d))continue;
   const rank=key===axis?0:1+axes.indexOf(key);
   const across=a.project!==b.project;
   if(!best||rank<best.rank||rank===best.rank&&across&&!best.across)best={a,b,key,rank,across};
 }
 return best;
}
function backupOptions(s){
 const m=s.m,doc=m.doc,t=doc?doc.degree:m.thesis;
 const refs=doc?DDegree.backupFigures(m,t):t.slideFigures||thesisRefs(s);
 const first=refs[0];
 const p=m.projects[first?.project],f=p?.figs[first?.index];
 const mode=f?slideFocus(p,f).mode:null;
 // When a submitted thesis has several traces, prefer a control for the
 // question (e.g. the other sample at the same field), not just page two.
 // A checked notebook may have contributed no figure after deduplication.
 // Pick the comparison and its wording from the same two actual slides.
 const rest=refs.slice(1).filter(Boolean),across=rest.filter(r=>r.project!==first?.project);
 const continued=!doc&&continuedThesis(m);
 const different=!doc&&slideSubjects(t).length>1&&across.length;
 let focus=different?(continued?'continued':'mixed'):t.evidence?.focus;
 const theory=m.lab==='theory';
 const pair=!doc&&!theory&&(!different||continued)&&backupPair(m,refs,t.evidence?.focus);
 const other=pair?.b||(different?across[0]:refs[1]);
 if(pair)focus=pair.across?'continued':pair.key;
 else if(!doc&&!theory&&!different&&!['repeat','samplePrecision'].includes(focus))focus='confounded';
 const method=theory?'模型の仮定と、図の値をどう計算したかを順番に説明しよう。':
   backupHints[mode]||'縦軸は何を表していて、そこからどうやって結論を出したか。順番に話そう。';
 const comparison=theory?'二つの図で、何を固定して何を変えたか。計算の前提をそろえて説明しよう。':{
   continued:'元のテーマと続編の図を並べて、同じ条件と変えた条件を示そう。',
   field:'磁場だけを変えた二枚だ。どの特徴が動いたか、図を指して示そう。',
   range:'自動レンジと固定レンジの結果を見比べて、段差が残るかを示そう。',
   mode:'測定方法を変えて、同じ試料のどんな性質が分かったのか説明しよう。',
   current:'電流だけを変えた二枚で、共通の特徴と変化したところを見比べよう。',
   pressure:'圧力以外の条件をそろえた二枚で、どこが変化したか示そう。',
   strain:'ひずみ以外の条件をそろえた二枚で、どこが変化したか示そう。',
   mixed:'テーマの違う二枚だ。どこまで同じ量を測っているだろう。',
   structure:'回折で確かめた結晶相と、低温での変化を結びつけて話そう。',
   samplePrecision:'測定精度が違う試料AとBは、共通の測定範囲と比較の限界を示そう。',
   sample:'試料を替えたとき、測定条件はどうそろえたか。一致する特徴を指してみよう。',
   direction:'測定方向を示す前に、二枚の図の温度を確かめておこう。',
   temperature:'温度で変わったところを指す前に、どの方向を測ったか話そう。',
   repeat:'測り直しても同じだったところと、ばらつきの大きかったところを見比べよう。'
 }[focus]||(p?.key==='current'&&mode==='spectrum'?'電流の向きで変わる効果と、どちら向きでも残る効果を分けてみよう。':
   '何をそろえて、何を変えたか。測定のばらつきと見比べてみよう。');
 const title=ref=>ref?.edition?.name||m.projects[ref?.project]?.figs[ref?.index]?.title||'';
 const make=(key,ref,note,stage)=>({key,ref,note,stage,title:title(ref)});
 const opts=[make('method',first,method,0),make('compare',other||first,comparison,1)];
 if(pair){
   opts[1].pair=pair.a;
   opts[1].title=[title(pair.a),title(pair.b)].filter(Boolean).join(' ／ ');
 }
 if(doc)opts.push(make('limits',first,t.approach==='model'?
   'この仮説が間違っていたら、どんな結果が出るだろう。ほかの解釈も一つ考えよう。':
   t.approach==='check'?'同じデータを別の方法で解析しても残るずれを、どう確かめるか。':
   theory?'この近似が成り立つ範囲はどこまでか。別の手法で確かめられる点を一つ考えよう。':
     '直接測ったのはどこまでか。その先の予想を確かめる測定を一つ考えよう。',0));
 return opts;
}
function backupPicker(s){
 const m=s.m,t=m.doc?m.doc.degree:m.thesis;
 const place=m.doc?t.retry?'再審査':'公聴会':'修論発表';
 const opts=backupOptions(s).map(o=>C('backup:'+o.key,
   (o.key===t.qaSlide?'選択中　':'')+({method:m.lab==='theory'?'「どう計算したの？」に備える':'「何を測ったの？」に備える',compare:'「ほかの条件では？」に備える',limits:'「別の説明はできる？」に備える'})[o.key],
   backupLabel(m,o.key)+(o.title?'　'+o.title:'　提出する図に合わせて準備する')));
 opts.push(C('backup:back',backupLabels[t.qaSlide]?'今の一枚を残す':'今は選ばない','発表前に選び直せる。週は進まない。'));
 MX.ask(s,'me','最後のスライドの後ろに、もう一枚。質問が来たら、どれを映そう？',opts,'classroom',place+'の予備スライド');
}
function attachBackup(m,q,o){
 if(!o.ref)return;
 if(m.doc){q.figure=o.ref;return;}
 thesisFigure(m,q,o.ref);
 // Store just the pointer. The version and level live on the thesis.
 if(o.pair)q.thesisPair={project:o.pair.project,index:o.pair.index};
 else delete q.thesisPair;
}
function chooseBackup(s,key){
 const m=s.m,t=m.doc?m.doc.degree:m.thesis;
 if(!t?.slides||t.draft||t.passed||t.failed||!m.doc&&t.presented)return;
 if(key==='back'){t.qaSlide??='skip';return;}
 const o=backupOptions(s).find(v=>v.key===key);
 if(!o)return;
 t.qaSlide=key;
 const q=MX.say(s,'me',o.note+(t.submitted||!m.doc&&manuscriptReady(t)?'':'　提出する図に合わせて、最後にもう一度見直そう。'),'classroom','予備スライド　'+backupLabel(m,key));
 attachBackup(m,q,o);
}
function showBackup(s,index){
 const m=s.m,t=m.doc?m.doc.degree:m.thesis;
 if(!backupLabels[t.qaSlide])return;
 const o=backupOptions(s).find(v=>v.key===t.qaSlide);
 if(!o||!m.doc&&index!==o.stage)return;
 const q=MX.say(s,'me','（聞かれたら、この一枚だ。'+o.note+'）','classroom','予備スライド　'+backupLabel(m,o.key));
 attachBackup(m,q,o);
}
function backupAction(m,t){
 const label=backupLabel(m,t.qaSlide);
 return [label?'予備スライドを選び直す':'予備スライドを選ぶ',
    (label?'準備済み　'+label+'。':'想定質問に合わせて一枚用意する。')+'週は進まない。','',true];
}
const backup={picker:backupPicker,show:showBackup,action:backupAction,label:backupLabel};
function includeResults(s,order){
 const t=s.m.thesis;
 if(!t.slides||!manuscriptReady(t)||!t.draft||!(t.submittedFigures?.length>=2))return;
 t.slideFigures=t.submittedFigures.slice();
 t.draft=false;
 const lead=order==='lead';
 if(lead){
   [t.slideFigures[0],t.slideFigures[1]]=[t.slideFigures[1],t.slideFigures[0]];
   if(MScience.thesisStudy(s.m,t.project)!==MScience.thesisStudy(s.m,t.slideFigures[0].project))
     t.results=submittedResults(s.m);
 }
 const work=s.m.lab==='theory'?'計算':'測定';
 const q=MX.say(s,'me',lead?'二枚目の図を先に見せて、そこから最初の'+work+'に戻ろう。':'修論と同じ順番で図を入れた。これなら、次の'+work+'をした理由も伝わりそうだ。','room','発表資料に結果を追加');
 thesisFigure(s.m,q,t.slideFigures[0]);
}
// An optimistic plan can be revised if the available data change. Only the
// actual deadline handlers record failure or prevent submitting a manuscript.
function defenseExpected(s,plan){
 const m=s.m,t=m.thesis;
 if(t.failed)return false;
 if(t.presented||m.y!==2)return true;
 const {due,defense}=deadlines(s);
 if(!t.submitted&&m.w>due)return false;
 if(m.w>=defense)return !!(t.submitted&&t.slides&&!t.draft);
 if(plan===undefined)plan=thesisBudget(s);
 return !plan?.closed&&!plan?.late;
}
const thesisFigureLabel=m=>m.lab==='theory'?'修士で計算・解析した図':'修士で測定・解析した図';
function thesisHint(s){
 const m=s.m,t=m.thesis;
 if(m.career?.noDegreeJob)return '修士号を取らずに春から'+m.career.company+'へ。'+(m.lab==='theory'?
   '後輩が計算を再現できるように、ノートで模型と計算条件を確かめよう。コードを使ったら保存先も書いておこう。':'研究室を離れる前に、測定の記録をまとめよう。');
 if(beamPlanning(m)&&m.career.beamPair){
   const c=m.career;
   return beamPairLabel(c)+'。'+(c.beamDraft?'施設利用申請書の下書き完成。'+c.beamDraft:'「進路・申請」で施設利用申請書の下書きを作ろう。1週で書ける。');
 }
 if(m.career?.deferred)return m.career.nextRun?'来年度の計画は「'+m.career.nextRun+'」。「進路・申請」で二つの条件を選ぼう。':'来年度の施設実験でどの条件を比べるか、「進路・申請」で先生と相談しよう。';
 if(t.failed)return '今年度の修了は見送り。来年の計画を先生と相談しよう。';
 if(t.submitted)return '原稿は提出済み。';
 if(manuscriptReady(t))return '原稿は完成。'+submissionDate(s)+'に自動で提出する。';
 const plan=thesisBudget(s);
 if(!defenseExpected(s,plan))return (plan?.text||'今年度の提出は難しそうだ。')+'　手元の記録を整理して、来年度の計画を相談しよう。';
 const count=MScience.thesisFigures(s,t.projects).length;
 if(count>=2){
   const topics=thesisTopics(s);
   const main=topics[0].figs.length;
   const project=m.projects[topics[0].i];
   const tip=MScience.themeEvidence(project,topics[0].figs)?.tip;
   const crystal=crystalEvidence(project,topics[0].figs);
   const plan=m.y===1?'M2から執筆できる。':topics.length<2||t.projects?.length===1?'':!t.mainChosen&&!t.progress?
     '書き始めるときに、修論にまとめる研究を一つ以上選ぼう。':
     continuedThesis(m)?'卒研から続けてきた研究だね。修士で得た図'+thesisRefs(s).length+'枚から、何が新しく分かったかをまとめよう。':
     t.projects?.length>1?'選んだ'+t.projects.length+'つの主題の図'+thesisRefs(s).length+'枚で、研究のつながりを説明しよう。':
     main===1?'主題の図に別の研究の図を1枚添えて、二つの研究をつなごう。':'主題の図'+main+'枚で結果をまとめよう。';
   return (t.projects?.length?'選んだ主題の図':thesisFigureLabel(m))+'は'+count+'枚。'+(plan||(t.progress?'原稿の続きを書こう。':'執筆の準備が整った。'))+
     (t.draft?'　発表の構成案には、原稿が完成したら図を入れられる。':'')+
     (main<2?'':crystal?.note?'　'+crystal.note:tip?'　図の枚数は足りている。さらに踏み込むなら、'+tip:'');
 }
 if(plan?.running)return plan.text;
 const pending=thesisBacklog(s);
 const lead=thesisFigureLabel(m)+'があと'+(2-count)+'枚必要。';
 if(pending.length){
  const item=pending[0],p=m.projects[item.i];
  return lead+'「解析・文献」で'+(item.i===m.active?'':'「'+p.title+'」に切り替えて、')+(p.kind==='arpes'&&item.d.cut?'分散の図を仕上げよう。':thesisSource(m,item)+'を図にしよう。');
 }
 if(m.lab==='beam'){
  const last=lastBeam(2);
  if(m.w>last+1)return lead+'提出に間に合う施設実験は終了した。';
  return lead+(beamHint(s)||'施設実験でデータを取得しよう。')+'「解析・文献」で図を仕上げよう。M2の8月が提出前の最後の出張。';
 }
 if(plan?.split||plan?.alternate)return plan.text;
 if(m.lab==='theory')return '修論用の図があと'+(2-count)+'枚必要。「計算」で異なるデータを取得し、1件ずつ解析しよう。限定計算は成功すると1〜2件を取得できる。';
 const p=m.projects[m.active];
 if(p?.key==='synth')return lead+(p.data.some(d=>d.mode==='xrd'&&d.phaseOK)?'同じ結晶の電気抵抗か磁化を測定し、「解析・文献」で図にしよう。':
   (p.batch||p.crystal?'':'結晶を合成し、')+'X線回折で目的相を確かめよう。成功すると回折図ができ、翌週から物性を測れる。');
 return lead+'「実験」で条件を変えて測定し、「解析・文献」で図にしよう。同じ条件の繰り返しは1枚にまとめる。';
}
function recoverFiles(s){
 const t=s.m.thesis;
 if(t.recovered)return;
 t.recovered=true;
 MX.say(s,'me','……電源、入らへん。昨日まで普通に動いてたのに。'+(t.progress?'修論の図も原稿も、':'実験ノートも参考文献も、')+'あのパソコンの中や。','room','画面が真っ暗');
 MX.say(s,friend(s),'落ち着いて。昨日、帰り際にバックアップ取ってなかった？　こっちのパソコン使ってみ。','room','隣の席から');
 MX.say(s,'me','あった！　'+(t.progress?'昨日直した原稿まで、ちゃんと開く。':'ノートも論文も、ちゃんと開く。')+'バックアップ取っといて、ほんまに助かった……。','room','昨日の自分に感謝');
}
function wakeUpCall(s,why){
 if(s.m.thesis.reminded)return;
 s.m.thesis.reminded=true;
 MX.say(s,'prof','もう修士なんやからしっかりしないとダメだよ。'+why,'room','先生と作戦会議');
}
const chapters=['背景と目的','実験方法','結果と考察','結論と謝辞'];
function winterBreak(s){
 const m=s.m;
 if(m.month===12&&m.week===3){
   MX.say(s,'me','忘年会の出欠表、ずっと空けていた自分の欄に丸をつけた。みんなとご飯を食べたら、少しは気が晴れるかな。','room','忘年会の締切');
 }else if(m.month===12&&m.week===4){
   MX.ask(s,m.partner||friend(s),'今夜、少しだけ会える？　ケーキ買ってきたよ。話したいことがあれば聞くし、二人で食べるだけでもいいよ。',[
    C('xmas:share','一緒にケーキを食べる'),C('xmas:work','研究でつまずいたところを話す')
   ],'christmas','M2のクリスマス');
 }else if(m.month===12&&m.week===5){
   MX.ask(s,'me','先生から「年明けに、これからのことを相談しよう」と連絡が来た。今のうちに、どこまで進んだか整理しておこう。',[
    C('year:sort','ノートを読み返して整理する'),C('year:call','気になっていることを先生に伝える')
   ],'room','年末のファイル整理');
 }else if(m.month===1&&m.week===1){
   MX.ask(s,'me','先生から「年明けの相談、いつでもいいからね」とメールが届いた。去年の今ごろ、こんな気持ちでお正月を迎えるとは思わなかったな。……今日は少し休もう。',[
    C('ny:soup','お雑煮を食べてひと息つく'),C('ny:pray','初詣で心機一転')
   ],'home','年明け一通目');
 }
}
function winter(s){
 const m=s.m,t=m.thesis,peer=friend(s),left=4-t.progress,{due,defense}=deadlines(s),slack=due-m.w+1-left;
 const behind=left>0&&(slack<=2||left===4);
 const at=(mo,w)=>m.month===mo&&m.week===w;
 const ready=manuscriptReady(t)||MScience.thesisFigures(s).length>=2;
 const plan=thesisBudget(s),delayed=!defenseExpected(s,plan);
 if(!m.career.noDegreeJob&&plan?.closed&&m.w>=MX.at(2,9,1))m.career.deferred=true;
 if(at(9,1)&&plan?.closed)MX.say(s,'prof','夏の測定記録を全部並べても、修論に必要な条件があと'+plan.missing+'つ足りないね。今年度の修了は難しい。来年の測定計画を立て直そう。進路のことも、一緒に相談しようか。','room','夏の測定を振り返って');
 else if(!ready&&(at(4,2)||at(9,1))){
   const theory=m.lab==='theory';
   const lead=at(4,2)?'M2になったし、修論の図を並べてみようか。':'夏の間に、'+(theory?'計算':'実験')+'はどこまで進んだ？　';
   const hint=MScience.thesisFigures(s).length?'あと1枚、どんなデータがあれば話がつながるかな？':
     theory?'まずは計算結果を解析して、修論に使える図を2枚そろえようか。':'まずは修士に入ってからのデータを解析して、図を2枚作ってみて。';
   MX.say(s,'prof',lead+hint,'room','修論に使う図');
 }
 if(!ready&&!plan?.closed&&at(10,1))wakeUpCall(s,'修論で一番伝えたいことは何？　今日は一緒に、そこに必要な図を考えよう。');
 if(at(12,1)&&plan?.closed)MX.say(s,'prof',beamPlanAdvice(m.career,true),'room',declined(m,lastBeam(2))?'次のビームタイムに向けて':'最後の出張を終えて');
 else if(at(12,1)&&delayed){
   t.budgetMissed=true;
   MX.say(s,'prof','今年度の発表は難しそうだね。春からのこともあるし、今のうちに一度、これからの予定を立て直そうか。','room','先生との面談');
 }
 else if(at(12,1)&&!ready&&m.lab==='beam'&&plan)MX.say(s,'prof','今あるデータを図にするのにあと'+plan.analysis+'週。原稿にも4週かかるね。まずは解析。発表資料は提出後の1月第4週にも作れるよ。','room','提出日を赤丸で囲んだ');
 else if(at(12,1)&&!manuscriptReady(t))MX.say(s,'prof','修論の締切は'+MX.cal[due].month+'月第'+MX.cal[due].week+'週だよ。'+(ready?(t.progress?'原稿はあと'+left+'章だね。1週に1章ずつ進めよう。':'原稿は4章。1週に1章ずつ進めよう。'):'図はそろいそう？　執筆にも4週間かかるからね。')+(t.slides?'':'発表用のスライドも別に仕上げておこう。'),'room','提出日を赤丸で囲んだ');
 if(at(12,2))recoverFiles(s);
 if(delayed)winterBreak(s);
 else if(at(12,3)&&t.progress<2)
   MX.say(s,'me',m.lab==='beam'?'忘年会の出欠表、返事がまだなのは自分だけだ。去年、鏡さんが最後まで迷ってた理由がよく分かる……。':'忘年会の出欠表、M2の欄だけ全員「保留」。隣の席から「先生に一度送ってから決めるわ」。……自分もそうしよう。','room','忘年会の締切');
 else if(at(12,4)){
  const other=m.partner||peer;
  MX.ask(s,other,behind?'まだ修論とにらめっこしてる？　せっかくのクリスマスやし、ケーキだけでも持っていこうか。':left?'ケーキ買ってきたよ。修論の話はろうそくが消えるまで禁止ね。':'修論、もう書き上げたんだって？　おつかれさま！　今日はパソコン閉じて、一緒にケーキ食べようよ。',[
    C('xmas:share',behind?'差し入れを頼む':'一緒にケーキを食べる','ちょっとだけ休憩しよう'),
    C('xmas:work',left?(ready?'原稿の図を一緒に見てもらう':'話の組み立てを聞いてもらう'):'発表練習に付き合ってもらう',!left&&m.partner?'ケーキのあと、鴨川を歩きながら':'気になるところを教えてもらう')
   ],'christmas','M2のクリスマス');
 }
 else if(at(12,5)){
  if(left){
   MX.ask(s,'me','「年内に一度見せてね」って先生に言われたっけ。'+(t.progress?'添付しようとしたら、修論_最終、修論_最終2、修論_本当に最終……。':'送れそうなのは、まだ章立てのメモだけ。')+(behind?'年越しは原稿と一緒になりそうだ。':'どれを送る？'),[
    C('year:sort',t.progress?'更新時刻と図番号を照らし合わせる':'章立てを整理して送る'),C('year:call','先生に未完成の箇所も相談する')
   ],'room','年末のファイル整理');
  }else MX.say(s,'',(m.lab==='home'?'大掃除で机の奥から4回生の実験ノートが出てきた。':'大掃除の手を止めて、固体量子研から持ってきた卒研ノートを開いた。')+'あの頃の「よく分からない」に、今なら少し答えられる。','room','研究室の仕事納め');
 }
 else if(at(1,1)){
   MX.ask(s,'me',behind?'元日の朝、一通目は先生からのメール。'+(ready?'「グラフの縦軸、単位が抜けてるよ」':'「手元のデータ、一緒に見直そうか」')+'。初詣は提出後かな……。':'あけましておめでとう。今年はまず、'+(left?'修論の仕上げだ。':'修論発表の準備だ。')+(m.papers.some(p=>p.status==='review')?'おみくじの「待ち人」って査読者も含むのかな。':'おみくじ、学問の欄が妙に気になる。'),[
    C('ny:soup',behind?'お雑煮を食べて机に向かう':'お雑煮を食べてひと息つく'),C('ny:pray',behind?'研究室の窓から初日の出を拝む':'初詣で発表成功を祈る')
   ],behind?'room':'home','年明け一通目');
 }
 if(plan&&!plan.closed&&(!ready||plan.late)){
   const margin=plan.left-plan.minimum;
   if(margin===1&&!t.budgetWarning||margin===0&&t.budgetWarning!=='last'){
     t.budgetWarning=margin?'near':'last';
     MX.say(s,'prof',(margin||plan.waiting?'間に合ううちに確認しておこう。':'今週からは一週も空けられないよ。')+plan.text,'room','図の確認');
   }else if(plan.late&&!t.budgetMissed&&m.w<due){
     t.budgetMissed=true;
     MX.say(s,'prof','原稿と発表の準備も考えると、今年度は時間が足りないね。どこまで進んだか、一緒に整理しよう。','room','図の確認');
   }
 }
 if(ready&&m.w<=due&&left&&slack===1&&m.lab==='macro'&&!t.slides)
   MX.say(s,'prof','うちの修論発表は提出の翌週。原稿にあと'+left+'週、スライドに1週。今週から毎週どちらかを進めないと間に合わないよ。','room','発表の準備も忘れずに');
 const shortBoth=m.w===defense-1&&m.w===due&&left>0&&!t.slides;
 if(shortBoth)MX.say(s,'prof','今日が原稿の締切で、来週は発表会だ。両方を今週仕上げる時間は残っていないね。'+(t.progress?'まずは書けたところまで、一緒に確認しよう。':'これからの研究計画を一緒に立て直そう。'),'room','修論と発表の締切');
 if(ready&&!plan?.late&&!shortBoth&&m.w<=due&&left&&slack===0)MX.say(s,'prof','締切は今週を入れてあと'+left+'週。残り'+left+'章、毎週ひとつずつ仕上げれば、まだ間に合うよ。','room','執筆の最終ライン');
 if(ready&&!delayed&&!shortBoth&&m.w===defense-1&&!t.slides&&!t.failed){
   const occupied=MX.committedWork(m);
   MX.say(s,'prof',occupied?'来週が本番だけど、今週は'+occupied+'があるね。発表資料がないと、今年度は修了できないんだ。':'来週が本番だよ。今週中に修論発表のスライドを仕上げよう。','room','発表準備の最終週');
 }
 if(m.w===defense&&!m.force){
   if(!t.submitted||!t.slides||t.draft){
     t.failed=t.submitted?'修論発表未実施':'修論未提出';
     if(t.submitted)MX.say(s,'prof','発表資料が間に合わなかったね。原稿は受け取ったけど、発表がないと今年度の修了は認められないんだ。','classroom','修論発表当日');
   }else MX.force(s,'event:defend','修論発表','「'+t.title+'」を発表し、質問に答える');
 }
}
// Rehearsals belong to a particular appearance, never to the currently
// selected project. A cancelled booking must not trigger a later memory.
const rehearsalLines={
 rin:['最初にその図を見たとき、どこで「あれ？」って思ったん？　そこから話してみて。','どこで「あれ？」って思ったん？','最初に引っかかったところから話そう。'],
 ito:['今の話、最初に聞きたかったな。そしたら、その先が気になってページをめくりたくなるやん。','今の話、最初に聞きたかったな','いちばん伝えたいことから話そう。'],
 yu:['時間、計ってみたよ。まだ余裕あるから、最初のひと言はゆっくりで大丈夫。','最初のひと言はゆっくりで大丈夫','ひとつ息を吐いてから、顔を上げた。'],
 shiori:['この図、最初にどこを見たらいい？　そこを指しながら、もう一回聞かせて。','最初にどこを見たらいい？','図を出したら、まず見てほしいところを指そう。'],
 gaku:['何が面白くて始めたん？　僕は、そこを聞いてからの方がぐっと引き込まれたよ。','何が面白くて始めたん？','研究を始めたときの疑問から話してみよう。']
};
const practiceInvitation='あそこのベンチ、空いてるよ。最初のところだけでも聞こうか。';
const practiceReply='そっか。もう一回いい？　今度は川の音に負けないくらい、声を出してみるね。';
const practiceLater='うん、応援してるよ。練習したくなったら、また声かけてね。';
const christmasPractice='最後に話してくれたところ、すごく分かりやすかった。あの話、最初にも聞きたいな。';
// Keep the cue and the student's response together. The cue the player
// actually heard must survive a save, a proposal and a later slide edit.
const partnerCues={
 lab:[
   ['みんなに相談したいこと、先に言ってみる？','最初に聞いておけば、図を見ながら考えてもらえるね。','今日は迷っているところから話そう。'],
   ['先週の自分に、何を教えてあげたい？','そこか。どうして考えが変わったか、黒板に描いてみるよ。','考え直したきっかけを話そう。'],
   ['初めて聞く人が、一緒に考えられる問いにしようよ。','それなら、答えを出す前にみんなの予想も聞いてみようかな。','ひと呼吸おいて、みんなの顔を見よう。']
 ],
 poster:[
   ['ポスターの前を通りかかったら、何て声をかけてくれる？','じゃあ、そこから歩いてきて。今度は三十秒で話してみるよ。','足を止めてくれた人に、まずひと言。'],
   ['一歩下がっても伝わるのは、どの図かな？','こっちの大きな図だ。ここから指してみるね。','まず大きな図を指して、相手の反応を見よう。']
 ],
 international:[
   ['英語でひと言だけ伝えるなら、どう言う？','長くなってたね。主語を決めて、もう一度言ってみる。','用意した短い一文から始めればいい。'],
   ['英語の質問、聞き取れなかったらどうする？','もう一度お願いしてから、聞きたいのはここですかって図を指してみる。','聞き返してもいい。図も使って話そう。']
 ],
 invited:[
   ['呼んでくれた人たちは、どの話を待ってると思う？','きっと、意外な結果に気づいた日のことだ。そこから始めよう。','自分が驚いたあの日のことから話そう。'],
   ['この話、始めた頃の自分にも聞かせたいね。','うん。途中で迷ったことも、今日は話してみようかな。','結論までの寄り道も、今日は大事な話だ。']
 ],
 venue:[
   ['一番後ろの席にも届く声で、もう一回。','うん。今度は橋の向こうまで届くつもりで言ってみる。','会場の一番後ろを見て、声を出した。'],
   ['さっきの短い答え、そのまま出だしにしたら？','質問に答えてたときの？　確かに、原稿よりずっと短いね。','原稿を追わず、あのときの自分の言葉で話そう。'],
   ['この図を見て、会場から何を聞かれたい？','その質問につながるところ、急いで飛ばしてたね。もう一度聞いて。','質問してほしいところこそ、丁寧に。'],
   ['結論の前に、少しだけ間を取ってみて。','その間に図を見てもらえるね。どれくらいがいいか、合図してくれる？','結論を急がず、図を読む時間を置こう。']
 ],
 thesis:[['二年間で、自分の答えが変わったところはどこ？','最初の頃の予想と今の図、並べて話すと伝わりそう。','二年前の問いに、今日は自分の言葉で答えよう。']],
 report:[['博士論文までに確かめたいのは、あと何かな？','今言えたことと残った課題、分けて話してみる。','ここまでの成果と、次の一歩を分けよう。']],
 hearing:[['何年も考えてきたことだよ。最初の一言、ゆっくりね。','ありがとう。研究を始めたときの疑問から話してみる。','最初の問いを、ゆっくり口にした。']],
 retryStart:[['最初の一枚、どこから話してみる？','この図で何が分かったか、ちゃんと伝わるかな。出だしだけ聞いてくれる？','一緒に練習した出だしから、最初の図をゆっくり説明しよう。']],
 retry:[['前の審査から、どこを一番考え直した？','あの質問に、今ならこう答えられるってところ、聞いてくれる？','前に残った問いに、今の答えを伝えよう。']]
};
function partnerScene(m,target){
 const id=m.partner,engaged=m.social.engagement?.id===id;
 const previous=Object.values(m.meetings.partnerPractice||{}).filter(r=>r.partner===id);
 const count=previous.length,mode=target.mode;
 const tips=partnerCues[mode],n=previous.filter(r=>r.mode===mode).length;
 const seasoned=m.talks.some(t=>t.y>0)||count>0;
 const lines={
   rin:['今日は、うちが最初の質問する役な。','前よりずっと話の流れが見えたで。','練習終わったらごはん何にしよっか。ほな、まずは一回通してみて。'],
   ito:['今日はうちが最初のお客さんやね。','前より話に引き込まれたよ。','二人の本棚の話は帰り道にしよか。今はこっち、聞かせて。'],
   yu:['時間はこっちで計っておくね。','今の、時間に余裕があったよ。','二人の予定に、本番の日も書いておいたよ。'],
   shiori:['聞きながら、気になったとこに印をつけるね。','今の説明、メモを取る手が追いついたよ。','新居の間取り図はいったん閉じて、今日はこっちの図ね。'],
   gaku:['僕が客席にいるつもりで話してみて。','今の話、僕にも先が読めてきたよ。','結婚の話も研究の話も、こうして二人で考えるのが好きやな。']
 };
 const warm=engaged?2:seasoned?1:0;
 const [quote,reply,resolve]=tips[n%tips.length];
 const invitation=engaged?['今日は二人で練習する日にしようか。','帰る前に、いつもの川辺でひとつ聞かせて。']:
   [practiceInvitation,'川沿いをちょっと歩きながら、出だしを聞かせてくれる？','あのベンチを客席にして、出だしを練習してみる？'];
 const offers=Object.values(m.meetings.practiceOffered||{}).filter(v=>v===id).length;
 const opener=previous.at(-1)?.warm===warm?['','今のところ、もう一回いい？　','ひとつ聞いてもいい？　'][count%3]:lines[id][warm]+'　';
 return {quote,resolve,reply,warm,feedback:opener+quote,invite:invitation[offers%invitation.length]};
}
function restorePartnerPractice(m,q){
 // Older saves can be on any line of the invitation or the rehearsal itself.
 // Do not rerun the event, charge the date again, or change a lab rehearsal.
 if(!m.partner)return;
 if(q.actor===m.partner){
   if(q.choices?.some(c=>c.id==='event:partner:practice')){
     q.place='river';
     q.text=q.text.replace('今、ちょっと電話できる？　最初のところだけでも聞こうか。',practiceInvitation);
   }else if(q.riverPractice||q.text===rehearsalLines[m.partner]?.[0]||q.text===practiceLater)q.place='river';
   else if(q.title==='赤いペンと白いケーキ'&&q.text===christmasPractice){
     q.title='クリスマスの発表練習';q.place='river';
   }
 }else if(q.actor==='me'&&q.text==='そっか。ちょっと待って、最初のところだけもう一回いい？'){
   q.place='river';q.text=practiceReply;
 }
}
function hearingExpected(s,t,d){
 if(!t.presented||!t.slides)return false;
 if(t.submitted)return true;
 const m=s.m;
 if(t.retry||m.w>d.due||m.w<d.defense-4)return false;
 // A rehearsal uses this week. The last chapter can still be written on
 // the submission week, provided that week is free.
 let chapters=t.progress;
 for(let w=m.w+1;w<=d.due;w++)if(!blocked(s,w))chapters++;
 const c=DDegree.candidates(s);
 return chapters>=4&&c.result!=null&&(c.publishedPicks.length>0||c.publications.some(i=>{
   const paper=m.papers[i];
   return paper.status==='accepted'&&paper.online<=d.due;
 }));
}
function partnerTarget(s,kind=''){
 const m=s.m,mt=m.meetings,t=m.doc?.degree;
 if(!rehearsalLines[m.partner]||!mt)return;
 const targets=[];
 function add(type,day,name,mode=type){
   const key=type+day;
   if(day>m.w&&day<=m.w+4&&(!kind||kind===type)&&mt.partnerPractice?.[key]?.partner!==m.partner)
     targets.push({key,day,name,mode});
 }
 if(m.y===2&&manuscriptReady(m.thesis)&&!m.thesis.failed&&!m.thesis.presented)
   add('thesis',deadlines(s).defense,'修論発表');
 if(t&&m.y>=5&&!t.failed&&!t.passed){
   const d=DDegree.deadlines(s);
   if(t.reportReady&&DDegree.needsReport(s))add('report',d.meeting,'D3発表会');
   if(hearingExpected(s,t,d))add('hearing',t.retry?d.retry:d.defense,t.retry?'再審査':'公聴会',t.retry?(t.hadQuestion?'retry':'retryStart'):'hearing');
 }
 for(const e of mt.list)if(e.status==='present'&&e.day>m.w&&e.day<=m.w+4&&ready(m,e))
   add('venue',e.day,e.name,e.invited?'invited':e.summer?'poster':e.international?'international':'venue');
 if(m.slides||mt.reserve)for(let w=m.w+1;w<=Math.min(m.w+4,m.y*52);w++){
   if(!m.slides&&mt.reserve.day!==w)continue;
   const label=labSession(m,MX.cal[w]);
   if(label)add('lab',w,label);
 }
 return targets.sort((a,b)=>a.day-b.day)[0];
}
function recordPractice(m,key,christmas=false){
 (m.meetings.partnerPractice??={})[key]={partner:m.partner,christmas};
}
function partnerPractice(s,date=false){
 const m=s.m,a=m.partner,pending=m.meetings.practiceOffer;
 const target=partnerTarget(s,date?'':pending?.kind);
 if(!target||date&&s.money<300)return;
 if(!date&&(!pending||pending.key!==target.key||pending.partner!==a))return;
 if(date){
   MX.gain(s,'money',-300);MX.gain(s,'energy',MX.int(s,15,22));
 }
 // Both routes meet at the riverside. Only a planned outing costs a fare.
 MSocial.see(s,a);
 const scene=partnerScene(m,target);
 recordPractice(m,target.key);
 // Use the deck on hand *today*. Later topic changes must not move
 // the credit, and a reserved talk can use another project's slides.
 const project=target.mode==='lab'?(m.slides?m.active:m.meetings.reserve?.project):
   target.key.startsWith('thesis')?archiveProject(m):
   target.key.startsWith('venue')?m.meetings.list.find(e=>e.day===target.day&&e.status==='present')?.project:null;
 if(project!=null)globalThis.MPaper?.helped?.(s,m.projects[project],a,'practice');
 Object.assign(m.meetings.partnerPractice[target.key],{mode:target.mode,quote:scene.quote,resolve:scene.resolve,warm:scene.warm});
 MX.bond(s,a,date?MX.int(s,5,8):2);MX.gain(s,'talk',2);
 MX.say(s,a,scene.feedback,'river',target.name+'の練習').riverPractice=true;
 MX.say(s,'me',scene.reply,'river');
}
function offerPractice(s){
 const m=s.m,id=m.action?.id,mt=m.meetings;
 if(!m.partner||m.queue.some(q=>q.choices?.length))return;
 const kind=id?.startsWith('sci:updateSlides:')?'venue':({'event:rehearse':'thesis','event:slides':'thesis','event:practice':'venue','degree:slides':'hearing','degree:rehearse':'hearing','degree:report':'report','sci:slides':'','sci:updateSlides':''})[id];
 if(kind===undefined)return;
 const target=partnerTarget(s,kind);
 if(!target||mt.practiceOffered?.[target.key]===m.partner)return;
 const invitation=partnerScene(m,target).invite;
 (mt.practiceOffered??={})[target.key]=m.partner;
 mt.practiceOffer={kind,key:target.key,partner:m.partner};
 MX.ask(s,m.partner,target.name+'、もうすぐやね。'+invitation,[
   C('partner:practice','発表の出だしを聞いてもらう'),C('partner:later','今日は応援だけお願いする')
 ],'river','ふたりで発表練習');
}
function rehearsalMemory(s,kind){
 const m=s.m,practice=m.meetings.partnerPractice?.[kind+m.w];
 if(!practice||practice.recalled||practice.partner!==m.partner||!rehearsalLines[m.partner])return;
 practice.recalled=true;
 const [,line,resolve]=rehearsalLines[m.partner];
 if(kind==='hearing'&&practice.mode==='retry'&&!m.doc?.degree?.hadQuestion)practice.resolve=partnerCues.retryStart[0][2];
 const quote=practice.christmas?'あの話、最初にも聞きたいな':practice.quote||line;
 MX.say(s,'me','「'+quote+'」　'+Campus.familiarName(m.partner)+'と練習したときの言葉を思い出した。'+(practice.christmas?'ケーキを食べたあと、鴨川で最後に話したことを、今日は最初に伝えよう。':practice.resolve||resolve),'classroom','発表の直前に');
}
function reviewingTalk(s){
 const m=s.m;
 if(m.y===2?!(m.thesis.presented&&m.w>deadlines(s).defense):!(m.y>=5&&m.doc?.degree?.passed))return false;
 // The next year's international meeting is registered in February,
 // before it has been added to the calendar of a continuing M2 student.
 if(continuing(m)&&m.w<MX.at(m.y,2,4))return false;
 return !m.meetings.list.some(e=>e.day>m.w&&(e.status==='present'||e.status==='open'&&e.invite>=m.w&&e.invite<=m.y*52));
}
function reflect(s){
 if(!reviewingTalk(s))return;
 const mt=s.m.meetings,notes=[
   '質問が出た図を拡大してみた。これなら、どの点を見てそう考えたか、すぐに指せる。',
   '図の横に測定条件を書き足して、もう一度答えてみた。さっきまでの半分の言葉で説明できた。',
   '測定で分かったことと、自分の解釈を別々に書き出した。あのとき、二つを一緒に話してたんだ。'
 ];
 mt.talkReviews??=0;
 MX.gain(s,'energy',-4);MX.gain(s,'analysis',MX.int(s,1,2));MX.gain(s,'talk',MX.int(s,2,4)+Number(MX.has(s,'slides-guide')));
 MX.say(s,'me',notes[mt.talkReviews++%notes.length],'room','発表を振り返る');
}
function after(s){
 const career=s.m.career;
 if(s.m.w===104&&beamPlanning(s.m)&&career.beamPair){
   const pair=beamPairLabel(career);
   MX.say(s,'prof',career.beamDraft?'申請書の下書き、持ってきたね。'+pair+'。春のビームタイムでこの二枚がそろったら、真っ先に一緒に見よう。':
     pair+'。比べたい二枚が決まったね。新学期は、このメモを申請書にするところから始めよう。','room','年度末の面談');
   if(career.beamDraft)MX.say(s,'me','「'+career.beamDraft+'」って、今度は自分の言葉で説明できた。来年度のノートの最初のページに、この下書きを挟んだ。','room','春からの実験ノート');
 }
 if(s.m.meetings.attended===s.m.w)posterReunion(s);
 revisitMemo(s);
 checkFollowUp(s);
 progressTrial(s);
 // The outline may acquire its results at manuscript completion, even in the
 // last week. Wait for the insert-order question to be resolved first.
 const m=s.m,deck=m.doc?m.doc.degree:m.thesis;
 if(deck?.slides&&!deck.draft&&!deck.qaSlide&&!deck.failed&&
    (m.doc?m.action?.id==='degree:slides':m.y===2&&(m.action?.id==='event:slides'||m.action?.id==='event:write'&&manuscriptReady(deck))))
   backupPicker(s);
 else offerPractice(s);
 // On the joint day, show the B4 scene after the player's own defense.
 if(s.m.y===2&&s.m.lab!=='macro'&&s.m.month===2&&s.m.week===1)juniorPresentation(s);
 const t=s.m.thesis;
 if(s.m.w===deadlines(s).due&&!t.submitted&&!t.failed&&!submitThesis(s)){
    t.failed='修論未提出';
    const c=s.m.career;
    MX.say(s,'prof',c.deferred?beamPlanAdvice(c,false):'提出期限を過ぎた。残念だけど、今年度は修了できない。来年に向けて相談しよう。','room',c.deferred?'春の実験に向けて':'修論未提出');
 }
}
function week(s){
 if(s.m.w===deadlines(s).due)submitThesis(s);
 schedule(s);
 sessions(s);
 // The interim talk can end early if the player has no slides. Everyone
 // still gets to hear the seniors before the scholarship conversation.
 if(s.m.lab==='macro'&&s.m.w===MX.at(1,2,2))
   MX.say(s,'me','先輩の修論発表。実験室で見た、あの小さな結晶だ。最後の一枚で、抵抗と磁化のグラフがきれいにつながった。','classroom','先輩の修論発表');
 inviteSpeaker(s);
 const m=s.m;
 if(m.lab==='theory'&&m.w===MX.at(1,4,2))MX.say(s,'prof','修論に使うのは修士で計算した図だよ。物理量や手法の違う図を最低2枚、用意しておこう。','room','最初の研究計画');
 else if(m.w===MX.at(1,4,2))MX.say(s,'prof','修論を書き始める前に、修士で測ったデータから、条件や測定方法の違う図を最低2枚用意してね。'+
   (m.lab==='beam'?'最初のビームタイムは5月第3週から。M2の8月が最後だから、今年のうちに違う方向や温度でも測っておこうね。':m.lab==='macro'?'新しい装置ばかりやろうし、まず一つ、先輩と一緒に測ってみようか。':'卒研のテーマを続ける人も、ここからが新しい研究だよ。'),'room','最初の研究計画');
 if(m.w===MX.at(1,1,4)&&MScience.thesisFigures(s).length<2)MX.say(s,'prof','この一年を振り返ってみようか。'+(m.lab==='beam'?'次のビームタイムは2月だよ。測りたい条件を書き出そう。':'まだ図にしてないデータ、手元に残ってない？　何が言えそうか見てみよう。'),'room','実験ノートを開いて');
 if(m.y===2)winter(s);
 slideReminder(s);
}
// One principle question and one question about the limits of the evidence.
// The order drawn is part of the saved quiz, not rolled when rendering.
const principles={
 nmr:['ピーク位置のわずかな変化を議論する前に、何を確認しますか？','基準周波数と磁場のずれを調べます','線幅とピークの高さの変化を比べます','面積がそろうように信号を規格化します','周波数の基準をそろえると、小さなシフトにも意味が出るね。'],
 arpes:['同じバンドが途中で見えなくなります。そこに電子状態がないと言えますか？','偏光で強度が変わるため、まだ言えません','隣の方向で同じ波数まで追えば判断できます','背景を引いて信号がなければそう言えます','同じバンドでも偏光で強さが変わるね。見えないことと、存在しないことは区別しよう。'],
 ac:['交流磁化率に現れた異常は、磁場でどう変わりますか？','磁場ごとに同じ基準で異常の位置を比べます','同じ磁場で温度を細かく刻んで位置を求めます','磁場ごとのピークの高さから温度差を見積もります','まず、異常の位置をどう読み取ったかをそろえよう。'],
 resist:['抵抗が下がる途中の温度を試料どうしで比べたいとき、どこを基準にしますか？','転移直前の抵抗の半分でそろえます','各曲線で最も読み取りやすい位置を選びます','同じ抵抗値を示す点を試料ごとに読み取ります','試料によって抵抗の大きさが違うから、転移のどの位置を比べるのかをそろえよう。'],
 current:['電流の向きによる違いを、発熱の影響とどう切り分けますか？','同じ磁場で電流の極性を反転します','無通電の結果と正の電流だけを比べます','磁場を変え、電流の大きさは一定にします','発熱なら電流の符号を変えても同じはず。向きに依存する成分を見分けられるね。'],
 piezo:['印加電圧が同じなら、結晶の歪みも同じでしょうか？','歪みを実測し、往復の履歴も確認します','電圧をかける順序と速さをそろえて比べます','ピエゾ素子の室温での伸びを基準に換算します','素子の履歴に加えて、試料に歪みがどのくらい伝わるかにも注意しよう。'],
 pressure:['圧力による変化を、磁場による変化とどう切り分けますか？','磁場をそろえて圧力を変えます','同じ圧力で磁場依存性を細かく測ります','各圧力で最も鋭く変化した曲線を比べます','圧力の効果を取り出すなら、試料と磁場をそろえよう。'],
 xrd:['X線回折図から、狙った結晶相ができたと判断した根拠は何ですか？','複数の回折ピークの位置を標準図と照合しました','最も強いピークが出る角度を標準図と照合しました','一番鋭いピークの幅を前の結晶と比較しました','一本だけなら別の相とも重なる。何本かのピークを一緒に見ると判断しやすいね。'],
 synth:['回折図に弱い余分なピークが見つかったら、何を調べますか？','候補になる不純物相の別のピークも探します','弱いピークの周りだけ測定点を増やします','主相の線幅を広げてピーク全体を合わせます','候補の相なら、ほかにどこにピークがあるかが手がかりになる。']
};
// A project can contain both magnetic and transport data or both NMR
// measurements. Discuss the actual lead figure, not the nominal topic.
const analysisQuestions={
 knightAxis:['磁場ごとの共鳴線を重ねるため、横軸をどう変えましたか？','基準からの周波数のずれを、各磁場の基準周波数で割りました','各スペクトルの強度を磁場で割りました','一番強いピークを中央に移しました','同じ基準で比べると、磁場に比例する違いが見やすくなるね。'],
 currentWidth:['共鳴線が二本に分かれるとき、どの幅を比べますか？','高周波側のピークの半値全幅です','二本のピークの間隔です','低周波側のピークの高さです','分裂幅と、一つのピークの太さは分けて見たいね。'],
 absStrain:['磁化の増加分をどう求めましたか？','同じ温度で、荷重ゼロの磁化を引きました','引張の磁化から圧縮の磁化を引きました','磁化の絶対値を取りました','応力の符号を入れ替えたときに同じ変化があるか調べたいね。'],
 t1t:['1/T₁T はどのように求めましたか？','回復曲線から求めた緩和率を各測定温度で割りました','緩和率に測定温度を掛けました','緩和時間に測定温度を掛けました','元の緩和率と並べると、温度で割った効果が分かりやすいね。'],
 splitT:['二本の線を見分けられない温度の分裂幅はどうしましたか？','分離できた温度の値だけを示しました','分裂幅をゼロにしました','一本の線の半値全幅を使いました','線が重なって見えても、分解能より小さな分裂があるかもしれないね。'],
 splitH:['磁場が違うときに、シフトの差をどう比べますか？','分裂幅をそれぞれの基準周波数で割ります','分裂幅に磁場を掛けます','分裂幅をピークの高さで割ります','周波数で広がる二本の間隔が、ナイトシフトでは重なるか見てみよう。'],
 currentShift:['電流が逆向きのとき、何を比べましたか？','同じ温度と磁場で共鳴線の中心を比べました','線幅だけを比べました','各スペクトルの中心を重ねてから位置を比べました','正負の電流で逆に動く成分と、両方に共通のずれを分けるといいね。'],
 chiLoss:['交流磁化率の虚部には何が現れますか？','磁場に対する応答の遅れに伴う損失です','直流磁場の値です','実部の温度微分です','周波数や交流磁場の大きさでもピークが変わるか、見たくなるね。'],
 mh:['この M(H) は一定温度で磁場を掃引した結果ですか？','磁場ごとにゼロ磁場冷却した後、同じ温度の磁化を読み取りました','単一の掃引で往復測定しました','規格化した曲線の低温端だけを並べました','磁場を変えた順序が大事だね。この測定で往復の履歴までは決められないね。'],
 intensity:['この色の濃淡は何を表しますか？','光電子の強度の分布です','結晶中の電子の速度です','試料表面の温度分布です','ピーク位置と強度の変化を分けて見ると分かりやすいね。'],
 fermi:['フェルミ面のうち、測定方向の間はどう描きましたか？','Γ–X と Γ–M の結果から四回対称性を仮定して補間しました','全ての方向で実測しました','全方向でフェルミ波数が同じだと仮定しました','間の方向も測ると、仮定した対称性を確かめられるね。'],
 bandBottom:['バンド底の温度変化を比べるとき、何をそろえましたか？','結晶方位とエネルギーの基準です','各温度で一番強い信号の高さです','各温度でバンドの底をゼロにしました','底が動いたのか、基準がずれたのか、区別できるようにしたいね。']
};
function edcQuestion(p,focus){
 const ids=focus.overlay?.ids;
 const multiple=ids?.length>1;
 const labels=multiple?ids.map(i=>{
   const f=p.figs[i],d=p.data[f?.data],angle=f?.angle??d?.angle;
   return d?.direction&&Number.isFinite(angle)?d.direction+'で'+angle+'°':'';
 }):[];
 const cuts=[...new Set(labels)];
 const settings=cuts.length&&cuts.every(Boolean)?cuts.join('、')+'。':'';
 const note=multiple?settings+'曲線ごとに放出角を固定しているね。':'この曲線は放出角を固定して測ったんだね。';
 return [multiple?'重ねた曲線の一本一本は、どんな信号ですか？':'この曲線はどんな信号ですか？',
   '一つの放出角で測った光電子強度のエネルギー依存性です','一つのエネルギーで測った光電子強度の角度依存性です',
   '全ての角度の強度を足し合わせたものです',note+'前後の角度でもピークを追うと、分散が見えるよ。'];
}
// Restrict the conclusion to the curve(s) actually on the slide, even
// when the student has since obtained a transition at another field.
function unseenTransition(p,focus){
 if(!p||!['ac','mag','resist'].includes(focus?.mode))return false;
 const ids=focus.overlay?.ids;
 if(ids?.length)return ids.some(i=>p.data[p.figs[i]?.data]?.noTransition);
 return !!(focus.noTransition||leadDatum(p,focus)?.noTransition);
}
function magnetControl(p,field){
 const common=MScience.commonProbeFields(p);
 if(common.includes(field))return '同じ試料と磁場で磁化も測ります';
 if(!common.length)return '同じ試料で磁場を変えながら、抵抗と磁化の異常を追います';
 return '同じ試料で、抵抗と磁化をどちらも '+MScience.fieldLabel(common[0])+' で測ります';
}
function venueQuestion(p,further,focus=p.slideFocus||slideFocus(p,p.figs[0])){
 if(p.kind==='theory')return MTheory.venue(p,further,focus);
 const mode=focus.mode;
 if(unseenTransition(p,focus)&&(p.key!=='pressure'||further)){
   const quantity={ac:'交流磁化率',mag:'磁化',resist:'電気抵抗'}[mode];
   if(further)return ['小さな転移の兆候を見逃していないか、どう確かめますか？','低温で繰り返し測定し、ばらつきから検出感度を見積もります','低温の測定点を増やして見比べます','曲線が滑らかになるまで平均を取ります','検出できる変化の大きさまで示せば、見えていない範囲も伝わるね。'];
   return [quantity+'に転移が見えない条件で、どこまで結論できますか？','測定下限まで、検出感度を超える転移の兆候は確認できません','最低温度での値を示します','この条件では絶対零度まで転移はありません','下限温度と検出感度を添えよう。さらに低温での転移や、ごく小さな変化はまだ否定できないね。'];
 }
 if(focus.beam44&&focus.derived==='gap'){
   if(further)return ['ギャップが超伝導に由来するか、次はどう確かめますか？','同じフェルミ波数で転移の上下のスペクトルを比べます','20 Kのマップを拡大して、明るい点を探します','77 Kで別のバンドを測ります','同じ場所のスペクトルを温度だけ変えて比べると、転移との関係を調べられるね。'];
   return ['超伝導ギャップの角度依存性をどう求めましたか？','フェルミ面に沿って各点のスペクトルからギャップを読みました','フェルミ面マップの明るさをそのまま使いました','バンドの底のエネルギーを比較しました','フェルミ面のどこで、どれだけギャップが開いたかを追ったんだね。'];
 }
 if(!further&&focus.beam44){
   if(focus.derived==='fermi')return ['3方向の分散だけでは、フェルミ面全体の形は決まりませんね。何を使いましたか？','各方向の周囲も測り、準位付近の強度をつなぎました','3本の分散から交点だけを取り出して補間しました','3本の分散でバンドの底を読み、滑らかに結びました','分散の線に加えて、周りの角度も測っておいたのが効いたね。'];
   if(focus.derived==='edc')return edcQuestion(p,focus);
   if(focus.derived==='second')return ['二階微分で見えた細い線を、どう検証しましたか？','元の強度分布でピークの連続性を見ました','微分した図で線幅を変えて比較しました','明るくなった線を全てバンドと判断しました','微分でノイズも強くなるから、元のデータに戻って確かめたいね。'];
   if(!focus.overlay)return analysisQuestions.intensity;
 }
 if(!further&&focus.sweepKind==='splitting'&&((focus.mode==='phase'&&focus.edition?.series?.some(line=>line.unresolved?.length))||
    (focus.derived==='splitH'&&p.figs[focus.index]?.unresolved?.length)))
   return ['一本にしか見えなかった共鳴線は、どう扱いましたか？','未分離と記し、分裂幅の数値は示しませんでした','分裂幅をゼロにしました','一本の線の半値全幅を分裂幅にしました','線幅や測定の分解能より小さな分裂は見逃し得るね。'];
 if(!further&&analysisQuestions[focus.derived])return analysisQuestions[focus.derived];
 if(focus.sweepKind){
   if(further)return p.key==='splitting'?analysisQuestions.splitH:principles[p.key];
   if(mode==='phase')return ({
     splitting:['分裂幅を温度ごとに比べるとき、何をそろえましたか？','7 Tのスペクトルで統一しました','各温度で最も強いピークだけを使いました','ピークの高さを引き算しました','同じ磁場を選べば、分裂幅の温度変化を追えるね。'],
     current:['このシフトの温度依存性をどう求めましたか？','±5 mAでピーク位置の差を取り、半分にしました','正負のピーク位置の平均を取りました','最も幅の広いスペクトルを選びました','電流を反転すると向きが変わる成分を取り出せるね。'],
     piezo:['温度ごとに、何の傾きを比べましたか？','応力の絶対値に対する磁化の増加分です','磁場に対する転移温度です','応力に対する抵抗の変化です','各温度で荷重ゼロの磁化からの変化を見たんだね。']
   })[p.key];
   if(p.key==='piezo')return ['引張と圧縮で、磁化の変化をどう比べますか？','応力の大きさが同じ正負の点を比べます','引張の点だけに絞ります','測定した順番に沿って比べます','同じ温度と同じ大きさの応力なら、符号による違いがわかるね。'];
   if(p.key==='current')return analysisQuestions.currentShift;
   return principles.nmr;
 }
 if(!further&&p.key==='pressure'&&(focus.noTransition||unseenTransition(p,focus)))
   return ['転移が見えない圧力では、どこまで言えますか？','測定の下限温度まで抵抗が残ったと言えます','転移温度は必ずゼロです','直近の圧力と同じ転移温度です','測定で確かめた範囲が分かれば、もっと冷やすべきかも考えられるね。'];
 if(!further&&mode==='phase'&&focus.edition?.xLabel==='歪み (%)')
   return ['圧縮と引張で転移を比べるには、どの点を見ますか？','歪みの絶対値が同じで符号が反対の点です','圧縮側だけの二点です','測定した順に最初と最後の点です','歪みゼロからの変化を両側で追うと対称性が見えてくるね。'];
 if(mode==='resist'&&focus.slope&&!further)
   return ['この dR/dT の細かい構造を議論する前に、何を確認しましたか？','元の抵抗曲線と温度刻みを確かめました','微分した曲線で山の高さを比較しました','突出している点をすべて転移と判定しました','微分すると小さなばらつきも目立つから、元の曲線と照らし合わせたいね。'];
 const peaks=focus.peaks;
 // A spectrum drawn at one temperature only supports claims about that trace.
 // For the unsplit superconductor, follow the shift even on a follow-up question.
 const material=p.kind==='nmr'&&(leadDatum(p,focus)?.material||globalThis.MSpectra?.material?.(p));
 const unsplit=material==='s'&&!peaks?.counts?.some(n=>n>1);
 const shiftQuestion=['磁場が違う二つのスペクトルで、シフトの大きさをどう比べますか？','各磁場で基準周波数からのずれを求め、基準周波数で割ります','ピークの周波数をそのまま引き算します','ピークの高さをそろえて、線幅を比べます','磁場を変えると基準周波数も変わるから、ずれを比で表すといいね。'];
 if(mode==='spectrum'&&peaks?.counts?.length){
   const single=peaks.counts.every(n=>n===1),split=peaks.counts.every(n=>n===2);
   const at=Number.isFinite(peaks.temp)?peaks.temp+' Kでは':'この温度では';
   if(further&&single)return shiftQuestion;
   if(!split&&further)
     return ['分裂が始まる温度を絞り込むには、次にどこを測りますか？','線の形が変わる前後で温度を細かく刻みます','同じ温度で磁場だけを変えます','いちばん強い信号が出る温度を一度だけ測ります','一本に見える温度と、分裂が分かる温度の間をもう少し測りたいね。'];
   if(!split&&!single)
     return [at+'、分裂幅をどう比較しますか？','分解能も考えて、分離できたところだけで間隔を求めます','最も高い山の幅を二本の間隔とします','一本に見えるところでは間隔をゼロとします','一本に見えても、近い周波数の線が重なっているかもしれないね。'];
   if(single&&focus.comparison?.axis==='currentMA')
     return [at+'どの電流でもピークが一本ずつ見えますね。電流で位置が動くか、何を比べますか？','同じ基準で各ピークの周波数を比べます','各ピークの線幅を比べます','位置を重ねて高さを比べます','基準を共通にしておけば、電流を変えたときの位置の違いが残るね。'];
   if(single&&unsplit)return [at+'どの磁場でもピークは一本ですね。わずかな位置の違いを見るには、何を基準にしますか？',...shiftQuestion.slice(1)];
   if(single)
     return [at+'それぞれ一本に見えます。分裂はないと言い切れますか？','線幅や周波数の分解能より小さい分裂は見逃し得ます','ピークの高さが同じなら言い切れます','一つの山が見えれば分裂はゼロです','線が重なって一本に見えている可能性も考えたいね。'];
   if(!further&&peaks.axis===AnalysisData.frequencyRatio)
     return [at+'磁場ごとに基準周波数で割っていますね。横軸上の二本の間隔は何を表しますか？','元の二本の間隔 Δf を基準周波数 f₀ で割った値です','元の二本の間隔を MHz で表した値です','それぞれのピークの半値全幅です','横軸が f/f₀ だから、二本の間隔も Δf/f₀ になるね。'];
   if(!further&&peaks.axis==='基準周波数からの差 (MHz)')
     return [at+'磁場ごとに基準周波数を引いていますね。分裂幅はどうなりますか？','同じ量を引くので二本の間隔は変わりません','二本の中心は必ずゼロになります','分裂幅もゼロになります','共通の基準を引いても、同じスペクトルの二本の間隔は保たれるね。'];
 }
 if(!further&&p.kind==='nmr'){
   const title=focus.title||'';
   if(unsplit&&/ナイトシフト/.test(title))return ['ナイトシフトの温度変化を、スペクトルのどこから読み取りましたか？','各温度でピークの位置を求め、基準周波数からのずれを調べました','共鳴線の半値全幅を基準周波数で割りました','いちばん強い信号の高さを温度ごとに比べました','線の位置と広がりは別々に追うんだね。元のスペクトルもあると分かりやすいよ。'];
   if(unsplit&&/線幅/.test(title))return ['この図の半値全幅は、どう測りましたか？','ピークの高さの半分で、左右の周波数の差を取りました','頂点から片側の半分の高さまでを測りました','ピーク位置と基準周波数の差を取りました','同じ高さで左右の裾を読むと、線の広がりを温度ごとに比べられるね。'];
   if(/ナイトシフト/.test(title))return ['このナイトシフトは、共鳴線が二本に分かれた場合、どう求めますか？','同じ基準周波数を使い、二つのピークを別々に追います','強いピークを基準周波数にします','二本の間隔を基準周波数で割ります','二本の間隔と、それぞれが基準からどれだけずれたかは、別々に見ると分かりやすいね。'];
   if(/線幅/.test(title))return ['この線幅は、共鳴線が二本に分かれた場合、何を表しますか？','外側で半分の高さを横切る二点の間隔です','片方のピークの半値全幅です','二本のピークの中心間隔です','分裂していると、一本ずつの幅が変わらなくても全体は広がるね。'];
   if(focus.slope||/スペクトルの(微分|変化率)/.test(title))return ['微分した曲線がゼロを通るところは、全部ピークですか？','符号の変わり方と、元の信号の形を確かめます','ゼロを通る点を全部数えました','いちばん傾きが急な点だけをピークとしました','極小でもゼロを通るね。ノイズの影響もあるから、元の信号も見せてくれると助かる。'];
   if(mode==='phase'){
     const branches=new Set(focus.edition?.series?.map(v=>v.branch));
     if(branches.has('af')&&branches.has('sc')){
       const limit=branches.has('limit')?'下向き三角は、超伝導転移が見えなかったときの測定下限だね。':'';
       return ['相図の丸と四角は、それぞれ何を表していますか？',
         '丸が反強磁性転移温度 TN、四角が超伝導転移温度 Tc です',
         '丸は反強磁性への転移を示しています',
         '丸が超伝導転移温度 Tc、四角が反強磁性転移温度 TN です',
         '二つの転移を分けて描くと、同じ磁場でどちらが先に起こるか分かるね。'+limit];
     }
     const methods=new Set(focus.edition?.phaseSources?.map(v=>v.method));
     const line=unsplit?'ピーク位置の変化':'共鳴線の分裂';
     const cue=methods.size===1&&methods.has('spectrum')?line:methods.size===1&&methods.has('t1rate')?'緩和率の変化':line+'や緩和率の変化';
     return [(focus.edition?.xLabel==='電流 (mA)'?'電流':'磁場')+'ごとの転移温度を、どうやって見積もりましたか？',cue+'を目印にしました','最も強い信号を測った温度を使いました','各測定でいちばん低い温度を使いました','どの変化を見たかに加えて、測った温度の間隔も大事だね。'];
   }
 }
 // Use only the conditions present on the projected comparison. Newer
 // measurements in the notebook cannot alter a booked practice talk.
 if(focus.overlay&&focus.comparison?.labels?.length>=2&&!further){
   const pair=focus.comparison.labels.join('、');
   if(mode==='spectrum'&&unsplit&&focus.comparison.axis==='field')return shiftQuestion;
   const prompt={
     strain:[pair+'の図で、歪みによる違いをどう読み取りましたか？','同じ抵抗の基準を通る温度を比べました','各曲線の一番鋭い部分の傾きを比べました','同じ温度での抵抗値の差を転移温度差としました','転移のどこで比べたのかをそろえると、変化の向きが読み取れるね。'],
     currentMA:[pair+'の共鳴線で、電流に伴う位置の変化をどう見分けますか？',unsplit?'共通の基準からピークの位置を読み取ります':'同じ基準で二本の中心を比べます','ピークごとの線幅の違いを確認します','各スペクトルの中心を重ねてから比べます','中心を重ねてしまうと、電流による位置の変化まで消えてしまうね。'],
     direction:[pair+'でバンド分散を比べていますね。何をそろえましたか？','温度を同じにして方向だけを変えました','各方向で最も信号が強くなる温度を選びました','各方向で底のエネルギーをゼロにそろえました','同じ温度で測れば、方向による差を考えられるね。'],
     temperature:[pair+'で分散を比べています。温度の影響をどう取り出しましたか？','方向を固定して温度だけを変えました','各温度で最も明瞭に見える方向を選びました','各温度で底が最も低い方向を比較しました','切る方向が違うと、温度による差と区別しにくいね。'],
     mode:['この試料の抵抗と磁化は、何を目印に比較しましたか？','それぞれに特徴が出る温度です','高温の値で規格化した変化の大きさです','二つの曲線が交わる温度です','測っている量が違うときには、それぞれの変化がどの温度で起きたかを見よう。'],
     fixedRange:['高温側の抵抗の段差が本物か、どの条件を変えて調べましたか？','記録レンジの切り替え方です','転移近くで測る温度の間隔です','記録する温度の範囲です','記録レンジを固定したときに同じ段差が残るかどうかが鍵だね。']
   }[focus.comparison.axis];
   if(prompt&&(focus.comparison.axis!=='currentMA'||mode==='spectrum'))return prompt;
   if(focus.comparison.axis==='field'&&mode==='spectrum'&&peaks?.axis==='二本の中心からの差 (MHz)')
     return [pair+'の共鳴線を重ねるとき、二本の中心をそろえたのはなぜですか？','共通のずれを除いて間隔を比べるためです','ピークの絶対周波数を正確に比べるためです','信号の積算回数の違いを補正するためです','二本の間隔だけを見たいとき、中心をそろえると変化が追いやすくなるね。'];
 }
 if(mode==='xrd')return further?
   ['X線回折で余分なピークが見えなければ、不純物相はゼロと言えますか？','検出できる量やピークの重なりに限界があります','主相の弱いピークが見えていれば判断できます','同じ結晶で抵抗がゼロなら不純物相も除けます','少量の相や重なった線は見逃すこともある。回折で分かる範囲を伝えられたね。']:principles.xrd;
 if(mode==='t1'&&focus.fit&&!further)
   return ['この回復曲線から、1/T₁ の温度依存性を求めるには、次に何をしますか？','各温度でフィットした緩和時間の逆数を、温度に対して描きます','回復曲線の最後の点の高さを温度ごとに比べます','横軸の待ち時間を、そのまま温度に置き換えます','横軸が待ち時間の図から、温度ごとに一つずつ緩和率を取り出すんだね。'];
 if(mode==='t1')return further?
   ['回復曲線のどの時間域を使うかで、緩和率は変わりませんか？','範囲を変えた結果と誤差を比べます','全範囲でフィットして誤差を求めます','信号が大きい時間域に絞って値を決めます','短時間側と長時間側のどちらを外したときに変わるか、確かめたいね。']:
   ['緩和率を求めるとき、回復曲線が仮定した式に合うか、どう確かめましたか？','測定値とフィットの残差を並べて示します','測定点の多い時間帯での傾きと比べます','フィットの初期値を変えて同じ解を探します','残差に偏りがないかを見ると、式がデータを説明できているか判断しやすいね。'];
 if(mode==='mag'&&focus.shielding)return further?
   ['この値を厳密な超伝導体積分率と言えますか？','反磁場や遮蔽電流の流れ方によるため、目安として扱います','抵抗がゼロなら正確な値とみなせます','最低温度で磁化が飽和すれば正確な値とみなせます','形の違う結晶でも確かめたいね。']:
   ['体積分率をどう見積もりましたか？','弱い磁場で常伝導状態の磁化を差し引き、−ΔM/H から求めました','各温度の磁化を最低温度の値で割りました','転移温度での磁化の傾きから求めました','最低温度で規格化すると、遮蔽の大きさが分からなくなるね。'];
 if(mode==='mag')return further?
   ['この磁化の特徴が試料を替えても再現するか、どう確かめますか？','同じ磁場で別の試料の磁化を測ります','同じ試料を同じ磁場で繰り返し測ります','同じ試料で磁場を変えて異常の位置を追います','同じ測定を繰り返すのと、別の試料でも同じ結果が出るかは、違う問いだね。']:
   ['試料ホルダーの磁化の寄与は、どう見積もりますか？','空のホルダーを同じ条件で測ります','転移より上の磁化を背景として引きます','試料の質量で全体の磁化を規格化します','同じ条件で背景を確かめておくと、小さな変化も議論しやすくなるね。'];
 if(mode==='phase')return ['相図の各点で、転移温度をどう決めましたか？','各曲線に共通の基準を当てました','転移幅の小さい曲線だけを採用しました','曲線ごとに一番目立つ変化を選びました','基準と誤差の両方が見えると、点の動きがどこまで確かか考えられるね。'];
 if(p.key==='current'&&focus.current)return principles.current;
 if(!further){
   if(mode==='spectrum'||p.kind==='nmr')return principles.nmr;
   if(mode==='resist'&&!['piezo','pressure'].includes(p.key))return p.key==='magnet'?
     ['抵抗の傾きが変わる温度に磁気異常があるか、どう調べますか？',magnetControl(p,focus.field),'抵抗の温度間隔を狭めて変化を調べます','磁場を変えて抵抗の傾きの変化を追います','電気伝導と磁気応答の両方に特徴があるか、条件をそろえて比べよう。']:principles.resist;
   return principles[p.key]||principles[mode]||principles[p.kind]||principles.resist;
 }
 if(p.key==='piezo')return ['歪みによる転移温度の変化をどう確かめますか？','試料と磁場をそろえて歪みを変えます','同じ歪みで磁場を変え、転移温度を比べます','引張と圧縮で試料を替え、同じ磁場で測ります','歪みだけを変えて、抵抗のどこを転移温度とするかもそろえよう。'];
 if(p.key==='pressure'||p.key==='current')return principles[p.key];
 if(mode==='arpes')return ['測定方向でバンド分散が変わるか、どう確かめますか？','温度を固定して測定方向だけを変えます','同じ方向の温度変化を細かく測ります','方向ごとに最も明瞭に見える温度を選びます','温度をそろえて方向だけを変えれば、分散の違いを比べられるね。'];
 if(mode==='spectrum'&&unsplit)return shiftQuestion;
 if(focus.checked||focus.reading)return question({kind:p.kind,checked:focus.checked,reading:+focus.reading},true);
 if(mode==='spectrum'||p.kind==='nmr')
   return ['共鳴線の間隔が磁場によって変わるか、どう調べますか？','磁場を変えて二本の周波数差を比べます','磁場を変えて高周波側の位置を比べます','同じ磁場で積算し、二本の線幅を見積もります','ピークの絶対位置と二本の間隔を区別できているね。'];
 return question({kind:p.kind},true);
}
function question(p,further){
 if(p.kind==='theory')return MTheory.venue(p,further);
 if(!further)return principles[p.key]||principles[p.kind]||principles.resist;
 if(p.kind==='resist'&&p.verified&&new Set(p.data.map(d=>d.sample).filter(Boolean)).size>1)
   return ['その特徴は別の試料でも確認しましたか？','試料ごとに条件をそろえた図を示します','試料間で違いが残る条件を絞り込みます','一番きれいな試料での再測定結果を示します','試料を区別して見せると、どこまでが共通の特徴か判断できるね。'];
 if(p.verified||p.checked)
   return ['別の解釈はどこまで排除できましたか？','検証の結果と残る可能性を示します','追加の測定で確かめる方法を説明します','測定を繰り返した回数と順番を説明します','検証した部分と、まだ仮説の部分を分けて話せたね。'];
 if(p.reading>0)
   return ['先行研究の結果とどう比較しますか？','測定条件の一致する範囲を示します','測定範囲の広い文献を選んで比べます','報告されている数値をすべて平均します','測定条件までそろえてから、結果の違いを議論しよう。'];
 return ['磁場による変化をどう切り分けますか？','ほかの条件をそろえ、磁場を変えます','同じ磁場で精度を上げて測り直します','測定ごとに信号が一番強くなる条件を探します','一つずつ条件を変えて、何を比べるかがはっきりしたね。'];
}
// Freeze the submitted work, not later figures or the project's B4 record.
// Group by physical settings. A finer scan, another week or a nicer plot of
// the same measurement is not a new comparison.
// The two probes of a synthesized crystal intentionally use different
// fields. Compare the observed transitions, never the hidden target Tc.
function crystalEvidence(p,figs){
 if(p.key!=='synth'||figs.length<2)return;
 const data=figs.map(f=>p.data[f.data]);
 const phase=data.some(d=>d.mode==='xrd'&&d.phaseOK);
 const probes=data.filter(d=>d.crystal44&&!d.unknownField);
 if(!probes.length)return;
 const resistance=probes.filter(d=>d.mode==='resist');
 const magnetization=probes.filter(d=>d.mode==='mag');
 const prefix=phase?'X線回折で目的相を確認。':'目的相を確認した回折図を添えよう。';
 const base=phase?2:0;
 const tc=d=>!d.noTransition&&!d.outside&&Number.isFinite(d.tc)&&d.tc>0?Math.round(d.tc*10)/10:null;
 for(const r of resistance)for(const m of magnetization){
   if(!MScience.crystalPair(r,m))continue;
   const a=tc(r),b=tc(m),agree=a!=null&&a===b;
   const note=agree?'同じ結晶を測ると、抵抗と磁化の転移温度が約'+a+' Kで一致した。':
     a!=null&&b!=null?'抵抗では約'+a+' K、磁化では約'+b+' K。転移温度を読み取る基準を見直そう。':
     '抵抗と磁化の両方で転移を特定できるか、測定範囲を見直そう。';
   return {paired:true,points:base+2+3*Number(agree),note:prefix+note};
 }
 const next=!resistance.length?'電気抵抗（0 T）':!magnetization.length?'磁化（1 mT）':'電気抵抗（0 T）と磁化（1 mT）';
 return {paired:false,points:base,note:prefix+'同じ結晶で'+next+'も図にすると、転移温度を照らし合わせられる。'};
}
function evidence(s,index,study){
 const m=s.m,p=m.projects[index],sent=m.thesis.completedWeek??m.thesis.sent??m.w;
 // Local indices belong to their source notebooks, even if two notebooks
 // describe the same study. Never renumber data or mutate the saved plots.
 const books=study?.books||[p];
 const figs=study?study.refs.map(r=>m.projects[r.project].figs[r.index]):MScience.thesisFigures(s,index,sent);
 if(p.kind==='theory'){
   // A numerical sweep may produce five independent quantities in one job.
   // Preserve the shared 10 + 5 + 5 rubric, but evaluate the actual work.
   const best=figs.slice().sort((a,b)=>b.lv-a.lv),outputs=new Set(figs.map(f=>f.output));
   const panels=MTheory.paperFigures(p).filter(o=>o.sourceFigures.every(i=>figs.includes(p.figs[i])));
   const b=MTheory.bonuses(p,[...figs,...panels]);
   const quality=Math.min(5,Math.floor(best.slice(0,2).reduce((n,f)=>n+Math.min(6,f.lv),0)*5/12));
   const support=Math.min(10,Math.max(0,outputs.size-1)+2*Number(b.consistency)+3*Number(b.evidence)+Number(b.agreement||b.confirmed));
   const discussion=Math.min(5,Number(!!p.reading)+Number(figs.some(f=>f.edits))+Number(!!panels.length)+Number(!!p.byHand)+Number(b.consistency)+Number(b.evidence));
   const tip=b.evidence?'二つの手法で一致する部分と違いが出た部分を分けて説明しよう。':b.consistency?'一つの模型で説明できた物理量と、近似の限界を示そう。':'近似を変えたときにも残る特徴を調べよう。';
   return {focus:'calc',mode:'calc',tip,index:p.figs.indexOf(best[0]),quality,support,discussion};
 }
 const conditions=new Map();
 for(const [j,f] of figs.entries()){
   const owner=study?m.projects[study.refs[j].project]:p;
   const d=owner.data[f.data],settings=thesisConditions(owner,d);
   const key=JSON.stringify(settings);
   if(!conditions.has(key)||conditions.get(key).f.lv<f.lv)conditions.set(key,{settings,f,d});
 }
 // A comparison isolates one variable only if all others match. In particular
 // two ARPES cuts at different temperatures are not a temperature series.
 const rows=[...conditions.values()].sort((a,b)=>b.f.lv-a.f.lv);
 const axes=new Set(),matched=new Set();
 let mixedSamplePrecision=false;
 for(let i=0;i<rows.length;i++)for(let j=0;j<i;j++){
   const a=rows[i].settings,b=rows[j].settings;
   const axis=changedCondition(a,b);
   // The grid is a control for A/B, not a new physical condition or repeat bonus.
   if(axis==='sample'&&!MScience.samePrecision(rows[i].d,rows[j].d)){
     mixedSamplePrecision=true;
     continue;
   }
   if(axis){
     axes.add(axis);matched.add(i);matched.add(j);
   }
 }
 // Only real repeated measurements count as replication. A copied plot
 // or a second analysis of a trace is not another run.
 const seen=new Set(),submitted=new Set(rows.map(r=>MScience.conditionKey(r.d)));
 let repeat=false;
 for(const book of books){
   const runs=new Set(book.figs.filter(f=>!f.phase).map(f=>book.data[f.data]));
   for(const d of runs){
     if(!d?.analyzed||!(d.w>0&&d.w<=sent))continue;
     const key=MScience.conditionKey(d);
     if(!submitted.has(key))continue;
     if(seen.has(key))repeat=true;
     seen.add(key);
   }
 }
 const n=rows.length,checked=books.some(book=>book.checked);
 const xrd=rows.some(r=>r.settings.mode==='xrd');
 const theme=MScience.themeEvidence(p,figs);
 const focus=!n?'legacy':figs.length<2&&MScience.thesisFigures(s,null,sent).length>=2?'mixed':n===1?'repeat':
   theme?.axis||['sample','pressure','strain','current','temperature','direction','field','range'].find(k=>axes.has(k))||
   (xrd?'structure':axes.has('mode')?'mode':mixedSamplePrecision?'samplePrecision':'confounded');
 // 20 points for the work itself. Replication supports precision, whereas
 // a trend requires a controlled comparison across distinct settings.
 const breadth=Math.max(0,Math.min(4,n-1));
 const comparisons=Math.min(6,Math.max(0,matched.size-1)*2);
 // Breadth in unrelated controls helps the discussion but cannot
 // substitute for the main comparison. Eligibility still needs two figures.
 const limit=theme&&!theme.axis?3:theme?.partial?8:10;
 const crystal=crystalEvidence(p,figs);
 const support=Math.min(limit,breadth+Math.max(comparisons,crystal?.points||0)+Number(repeat||axes.size>1||checked));
 const quality=Math.min(5,Math.floor(rows.slice(0,2).reduce((v,r)=>v+Math.min(6,r.f.lv||0),0)*5/12));
 const revisited=figs.some(f=>f.edits>0)||((axes.has('field')||axes.has('pressure'))&&books.some(book=>book.figs.some(f=>f.phase)));
 const discussion=Math.min(theme&&!theme.axis?2:theme?.partial?4:5,
   Number(books.some(book=>book.reading))+Number(revisited)+Number(matched.size>0||!!crystal?.paired)+2*Number(checked));
 const fitOnly=p.kind==='nmr'&&rows.some(r=>r.settings.mode==='t1')&&
   rows.filter(r=>r.settings.mode==='t1').every(r=>globalThis.MPaper?.observable(r.f)==='t1fit');
 return {focus,fitOnly,tip:theme?.tip,subject:theme?.subject,...(crystal?{crystalNote:crystal.note}:{}),currentUsed:rows.some(r=>!!r.settings.current||r.d.sweepKind==='current'),mode:rows[0]?.settings.mode,field:rows[0]?.settings.field,index:p.figs.indexOf(rows[0]?.f),support,quality,discussion};
}
// Score one coherent body of work. Adding a topic never combines controls
// from unrelated experiments, or lowers the score of an existing study.
function thesisEvidence(s){
 const m=s.m,t=m.thesis,groups=new Map();
 for(const i of t.projects||[t.project]){
   const key=MScience.thesisStudy(m,i);
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(i);
 }
 const score=e=>e.support+e.quality+e.discussion;
 const candidates=[];
 let combined=false;
 for(const ids of groups.values()){
   if(ids.length===1){
     candidates.push({i:ids[0],e:evidence(s,ids[0])});
     continue;
   }
   // Match the same representative per condition as the manuscript.
   // Keep the owner of the strongest figure as the presentation project.
   const refs=thesisRefs(s).filter(r=>ids.includes(r.project)&&m.projects[r.project]?.figs[r.index])
     .sort((a,b)=>m.projects[b.project].figs[b.index].lv-m.projects[a.project].figs[a.index].lv);
   if(!refs.length)continue;
   const i=refs[0].project;
   candidates.push({i,e:evidence(s,i,{refs,books:ids.map(j=>m.projects[j])})});
   combined=true;
 }
 const best=candidates.sort((a,b)=>score(b.e)-score(a.e))[0];
 if(!best)return evidence(s,t.project);
 t.project=best.i;
 if(combined)best.e.combined=true;
 return best.e;
}
// Include both notebooks in the frozen results used for a later conference.
// Each key must be calculated against the notebook that owns the figure.
function submittedResults(m){
 // The archived talk is about the study on the lead slide. Never attach
 // the results of an unrelated (but higher-scoring) project to that talk.
 const t=m.thesis,keys=new Set(),study=MScience.thesisStudy(m,archiveProject(m));
 for(const i of new Set(t.submittedFigures.map(r=>r.project))){
   if(MScience.thesisStudy(m,i)!==study)continue;
   const p=m.projects[i],figs=t.submittedFigures.filter(r=>r.project===i).map(r=>p.figs[r.index]).filter(Boolean);
   for(const k of JSON.parse(slideResults({...p,overlays:[],figs})))keys.add(k);
 }
 return JSON.stringify([...keys].sort());
}
function continuedThesis(m){
 const ids=m.thesis?slideSubjects(m.thesis):[];
 return ids.length>1&&ids.includes(0)&&ids.every(i=>MScience.thesisStudy(m,i)===0);
}
// The scoring project and the speaker's first slide need not be the same.
// In particular, an early outline can be finished in the opposite order.
function defenseLead(m){
 const t=m.thesis;
 return (t.slideFigures?.length?t.slideFigures:t.submittedFigures)?.find(r=>m.projects[r.project]?.figs[r.index]);
}
function defenseFocus(m,e){
 const t=m.thesis,lead=defenseLead(m);
 if(lead){
   const p=m.projects[lead.project],f=p.figs[lead.index],d=p.data[f.data];
   e={...e,index:lead.index,project:lead.project};
   if(d&&p.kind!=='theory'){
     e.mode=d.mode||p.kind;e.field=d.field;
     if(d.mode==='t1')e.fitOnly=globalThis.MPaper?.observable(f)==='t1fit';
   }
 }
 if(continuedThesis(m))return {...e,focus:'continued'};
 return slideSubjects(t).length>1?{...e,focus:'mixed'}:e;
}
// The second examiner asks how to test the observable on the submitted
// figure. An independent calculation already in the thesis changes the test.
function theoryFollowup(p,e,t){
 const d=p.data[p.figs[e.index]?.data];
 if(!d?.output)return;
 const other=(t.submittedFigures||t.slideFigures||[]).filter(r=>r.project===(e.project??t.project))
   .map(r=>p.data[p.figs[r.index]?.data]).find(x=>x?.method!=null&&x.method!==d.method&&
     TheoryData.matches(x,d)&&x.discovery===d.discovery&&
     (x.model||0)===(d.model||0)&&(x.parameter||0)===(d.parameter||0));
 if(other){
   const pair=[d.method,other.method],a=TheoryData.methods[d.method],b=TheoryData.methods[other.method];
   const [check,partial]=pair.includes(2)?
     ['系の大きさを変えて差の変化を追います','格子を固定し、固有値の精度を上げます']:
     pair.includes(0)?['省いた項を一つずつ戻して差を追います','式を整理して対称性をもう一度調べます']:
     ['使った軌道と相互作用の違いを調べます','波数点の数を増やして収束を確かめます'];
   return [a+'と'+b+'で同じ量を調べましたね。結果に差が出る原因をどう切り分けますか？',
     check,partial,'二つの結果を平均し一つの答えにします'];
 }
 switch(d.output){
  case 'ground':return ['二つの磁気構造の安定性が入れ替わる位置をどう絞りますか？','交差近くでエネルギー差の符号を追います','広い範囲で二つの曲線の傾向を見直します','それぞれの曲線の最低点を直線で結びます'];
  case 'chi':return p.key==='multipole'?
   ['磁化率に目立つ異常がなくても、四極子秩序を検証できますか？','比熱とNQRの分裂を照合します','磁化率をもっと細かい温度間隔で調べます','磁化率が滑らかなので転移は除外します']:
   ['磁化率の山は、長距離磁気秩序の証拠でしょうか？','磁気ブラッグ反射の出現を調べます','別の試料で山の温度を確かめます','山の位置と幅から秩序の周期を求めます'];
  case 'mag':return ['磁化の段差が転移によるものか、どう検証しますか？','段差の前後で磁気構造を比べます','磁場を細かく振って磁化の傾きを調べます','磁化の段差の高さから転移の次数を決めます'];
  case 'sq':case 'texture':return ['磁気構造の候補を回折で絞るには、何を比較しますか？','複数の反射の位置と強度比を比べます','最も強い反射の位置を比べます','全反射の強度の和を比べます'];
  case 'spin':case 'dynamic':case 'excitation':return ['励起スペクトルの山が二つに分かれるか、どう検証しますか？','装置の分解能を計算に畳み込みます','エネルギーの刻みを細かくします','散乱強度を最大値で規格化します'];
  case 'gap':case 'angular':case 'gap3d':return ['小さいギャップと節をどう見分けますか？','極小付近を細かく調べ、対称性も確かめます','フェルミ面を等分した点の最小値を調べます','フェルミ面全体の平均値を低温まで追います'];
  case 'dosSC':return ['低エネルギー状態の起源をどう絞りますか？','散乱の強さを変え、低温比熱とも比べます','状態密度の低エネルギー側を拡大します','高エネルギーの山の高さから決めます'];
  case 'heat':return ['比熱から考えた超伝導ギャップを、ほかの量でどう検証しますか？','同じギャップで低温の熱伝導率を計算します','電子比熱の測定温度をさらに低温側に広げます','転移点での比熱の跳びから対称性を特定します'];
  case 'knight':return ['シフトの変化からスピン磁化率を議論する前に、何を見積もりますか？','軌道シフトと反磁性の寄与です','常伝導状態のシフトの平均値です','共鳴線の積分強度の温度変化です'];
  case 't1':return ['緩和率の低温でのべき乗をどう確かめますか？','温度域を変えて両対数での傾きを追います','最低温度付近の二点から傾きを読みます','直線目盛りで引いた接線の傾きを指数とします'];
  case 'band':return ['このバンド分散をARPESと比べるとき、まず何をそろえますか？','測定経路とエネルギーの原点です','フェルミ準位と縦軸の目盛りです','異なる波数でのピークの高さです'];
  case 'dos':return ['状態密度の山がどのバンドに由来するか、どう確かめますか？','バンドごとの寄与を分けて調べます','全状態密度のエネルギー刻みを詰めます','積分した電子数からバンドを決めます'];
  case 'fs':return ['このフェルミ面の形をARPESで確かめるには？','複数の経路のフェルミ波数を重ねます','一つの経路でフェルミ準位との交点を数えます','信号の総強度から輪郭を決めます'];
  case 'berry':return ['ベリー曲率が大きい領域で、精度をどう検証しますか？','バンド間隔と波数点の密度を調べます','バンドの分散を拡大してみます','曲率の最大値でトポロジカル相を判定します'];
  case 'nqr':return ['NQRの分裂を四極子秩序と結びつけるには？','対称性と電場勾配から分裂を計算します','分裂の始まる温度を調べます','分裂の本数から秩序を特定します'];
  case 'multi':case 'quadrupole':return ['電気四極子の揺らぎを実験で追うには？','同じ対称性のひずみへの応答を調べます','転移の前後で格子定数の変化を詳しく調べます','一様磁化率をそのまま四極子感受率とします'];
  case 'order':return ['秩序変数の跳びが一次転移を示すか、どう確かめますか？','競合する相の自由エネルギーを比べます','転移付近の温度の刻みを細かくして調べます','低温極限の値から転移の次数を決めます'];
  case 'cp':return ['比熱の山がどの秩序に対応するか、何と比べますか？','NQRの分裂や弾性定数の異常を調べます','比熱の背景を引いて山の大きさを調べます','積分したエントロピーの量から秩序を確定します'];
  case 'stability':return ['計算した構造が安定だと判断するには？','競合構造と最適体積でのエネルギーを比べます','この構造の最適体積を探します','体積の一番小さい構造を選びます'];
  case 'tc':case 'tcP':return ['転移温度が最大になる条件をどう絞り込みますか？','山の両側で刻みを詰め、位置のずれを調べます','最大値に対応する一点をもう一度調べます','計算した範囲の中央を選びます'];
  case 'spinFS':return ['フェルミ面上のスピンの向きをどう検証しますか？','スピン分解ARPESで偏極を比べます','通常のARPESでフェルミ面の輪郭を測ります','状態密度の高さから向きを決めます'];
  case 'current':case 'shiftJ':case 'angularM':return ['電流で誘起される応答と発熱の効果をどう切り分けますか？','正負の電流で奇成分と偶成分に分けます','電流を流す前の値と比べます','正負の結果を足して奇成分を求めます'];
  case 'edc':return ['計算から実際の光電子スペクトルを予想するには？','占有率とエネルギー分解能を取り入れます','ピーク位置を分散と照らし合わせます','全波数で平均した状態密度を各点の強度にします'];
  case 'bandP':case 'dosP':return ['加圧でバンドが狭くなるとき、状態密度も増えるでしょうか？','フェルミ準位付近の分散を調べます','バンド幅が最小となる圧力を探します','バンド幅から状態密度を一意に決めます'];
  case 'pt':case 'scPhase':case 'upperCritical':case 'afsc':case 'topPhase':case 'index':
   return ['相図の境界の位置はどこまで正確ですか？','境界の両側で刻みを半分にして差を見ます','相図全体の計算点の数を示します','隣り合う点を結んだ線を正確な境界とみなします'];
 }
}
function defenseQuestion(p,e,further,t){
 if(p.kind==='theory')return (further&&theoryFollowup(p,e,t))||MTheory.venue(p,further,e);
 if(!further){
   if(e.mode==='xrd')return principles.xrd;
   // Only refer to figures actually on the submitted slides, never to a later run.
   const lead=p.figs?.[e.index],refs=t.slideFigures?.length?t.slideFigures:t.submittedFigures||[];
   const owner=e.project??t.project;
   if(lead){
     const ref=refs.find(r=>r.project===owner&&r.index===e.index);
     const focus=slideFocus(p,lead,ref?.edition);
     if(p.key==='magnet'&&focus.mode==='resist'&&!unseenTransition(p,focus)){
       const d=leadDatum(p,focus);
       const match=d&&Number.isFinite(d.field)&&refs.some(r=>{
         if(r.project!==owner)return false;
         const f=p.figs[r.index],b=f&&p.data[f.data];
         return b?.mode==='mag'&&b.field===d.field&&b.sample===d.sample&&MPaper.observable(f)==='single';
       });
       if(match)return ['抵抗の傾きの変化と磁気異常の関係を、この二枚でどう調べますか？',
         '同じ試料の '+MScience.fieldLabel(d.field)+' の電気抵抗と磁化を同じ温度軸で照合します',
         '抵抗だけで傾きの変化を調べます','二枚の異常の温度を平均します'];
     }
     return venueQuestion(p,false,focus);
   }
   if(e.mode==='mag'||e.mode==='t1'&&(p.key!=='current'||!e.currentUsed)||e.mode==='resist')
     return venueQuestion(p,false,{mode:e.mode,fit:e.fitOnly,field:e.field});
   if(p.key==='current'&&e.currentUsed===false)return principles.nmr;
   return question(p,false);
 }
 if(e.focus==='legacy')return question(p,true);
 if(e.focus==='structure')return ['X線回折と低温での測定を両方示すのはなぜですか？','結晶相を確認してから物性の変化を議論するためです','低温の物性から室温の結晶構造を確定するためです','回折だけで低温の転移温度を決められるためです'];
 if(e.focus==='continued')return ['卒研から続けてきた研究ですね。修士で得た二つの結果を、どう比べましたか？','測定条件と物理量を確認し、何を変えたか示しました','測定の順に図を並べて比較しました','二枚の図の目盛りだけをそろえました'];
 if(e.focus==='mixed')return ['別のテーマの図も使っていますね。どこまで直接比べられますか？','条件と物理量が一致する範囲を比べます','試料を作ったときの条件が近い場合を示します','単位と目盛りをそろえて同じ図に描きます'];
 if(e.focus==='repeat'){
   const field=p.kind==='arpes'||e.field==null?'':MScience.fieldLabel(e.field)+'での測定ですね。';
   return [field+'同じ条件で測り直したのは、何を確かめるためですか？','同じ条件でのばらつきを調べるためです','平均を取ってノイズを減らすためです','試料による違いの大きさを推定するためです'];
 }
 if(e.focus==='samplePrecision')return ['試料AとBで測定精度が違いますね。試料による差をどう確かめますか？','共通の測定範囲で比べ、精度をそろえて再測定します','測定点の数だけをそろえて比べます','見えた差はすべて試料の違いです'];
 if(e.focus==='confounded')return ['この二つの図では、測定条件がいくつか同時に変わっていますね。何が言えますか？','差の原因は一つに絞れません','変えた条件ごとに予想した傾向を挙げます','変化率の高い条件を主な原因と考えます'];
 if(e.focus==='mode'&&e.fitOnly)return ['同じ磁場で共鳴線と磁化回復曲線を測ったのはなぜですか？','局所磁場の分布と、磁化が戻る速さの両方を調べるためです','共鳴線の位置から測定温度を直接求めるためです','回復曲線の高さから共鳴線の幅を読み取るためです'];
 if(e.focus==='mode')return p.kind==='nmr'?
   ['同じ磁場で共鳴線と緩和率を測ったのはなぜですか？','局所磁場の分布と揺らぎを比べるためです','共鳴線の変化と同じ温度域に絞って測れるためです','線幅から求めた緩和率を直接確認するためです']:
   ['磁化と電気抵抗の両方を調べる利点は何ですか？','磁気応答と電気伝導の変化を照合できます','一方の異常に合わせて他方の温度域を絞れます','異常の温度の平均から転移点を正確に決められます'];
 if(e.focus==='sample')return ['別の試料でも共通の特徴だと、どう確かめましたか？','同じ測定条件で二つの試料を比べました','合成条件がどこまで一致したか確認しました','二つの試料で平均した曲線を使いました'];
 const axis={pressure:'圧力',strain:'歪み',current:'電流',field:'磁場',direction:'測定方向',temperature:'温度',range:'記録レンジ'}[e.focus];
 return [axis+'を変えたときの差は、どうすれば意味のある変化だと言えますか？','ほかの条件をそろえ、差と誤差を比べます','測定範囲を広げて全体の傾向を確認します','全測定点の平均との差から判断します'];
}
function defenseAdvice(e){
 if(e.focus==='continued')return '卒研から続けた研究で、修士になって新しく分かったことを説明できた。';
 if(e.crystalNote)return e.crystalNote;
 if(e.tip)return '今の図から言える範囲を整理した。'+e.tip;
 if(e.focus==='legacy')return '修論の質疑応答を終えた。';
 if(e.focus==='repeat')return '繰り返し測った結果から、ばらつきの幅は見えてきた。次は条件を一つ変えて、何が動くか確かめたい。';
 if(e.focus==='structure')return '回折で確認した結晶の情報と、低温での物性を結びつけて説明できた。';
 if(e.focus==='mixed')return 'テーマごとに測定条件を整理した。一つのテーマでもう少し比較できる図をそろえたい。';
 if(e.focus==='samplePrecision')return '試料ごとに測定精度が違った。共通の範囲を比べ、次は精度もそろえたい。';
 if(e.focus==='confounded')return 'いくつかの条件が同時に変わっていた。どの条件が効いたのか、次は一つずつ切り分けたい。';
 if(e.support<7)return '二つの結果の違いは見えた。条件をもう一つ加えたら、変化の傾向まで追えそうだ。';
 if(e.quality<5)return '測定条件ごとの違いを追えた。差が小さいところは、元のデータに戻って解析し直してみたい。';
 if(e.discussion<5)return '測定結果を比べて、傾向をつかめた。先行研究と照らし合わせて、別の解釈も検討してみたい。';
 return '測定条件を変えて追った結果と、解釈を確かめるための検証。どちらも結論を支える大切な図になった。';
}
// A second visit to the same venue should bring a different discussion.
// Keep the extra questions specific to the measurement on the slide.
const measurementQuestions={
 mag:[
   ['この磁化の図で、磁場をかけるのは冷却の前ですか、後ですか？','ゼロ磁場で冷やしてから磁場をかけます','測定中の磁場の強さだけ記録します','最初から測定用の磁場をかけて冷やします','冷やすときの磁場で、同じ温度でも磁化が違うことがあるね。'],
   ['磁場ごとに規格化した図で、磁化を磁場で割った M/H の大きさまで比べられますか？','規格化に使った値を確認し、元の M/H に戻して比べます','曲線の形と異常の位置を比べます','規格化した後の縦軸の値をそのまま比べます','曲線の形は比べやすくても、元の大きさは図だけでは分からないね。']
 ],
 t1:[
   ['回復曲線の最後の点で、もう平衡に戻ったと言えますか？','待ち時間を延ばし、飽和を確かめます','最後の数点の平均値を計算します','最後の点を平衡値に固定して解析します','待ち時間を延ばしてみると、ゆっくりした回復を見落としていないか分かるよ。'],
   ['回復曲線が立ち上がるところに測定点が少ないと、何が困りますか？','速く回復する成分を見落とすかもしれません','曲線全体を使える点数が減ります','長時間後の平衡値が必ず小さくなります','短時間で戻る成分を捉えるには、最初の待ち時間の刻み方も大事だね。']
 ],
 spectrum:[
   ['共鳴線が一本なのか、近い二本が重なっているのか、どう判断しますか？','分解能を確認し、一本と二本のモデルで残差を比べます','一本の線として幅を見積もります','二本でわずかでも残差が減れば二本とします','パラメータを増やせば残差は減りやすい。分解能も含めて考えたいね。'],
   ['共鳴線の裾まで含めて面積を比べるとき、背景をどう決めますか？','信号のない両側の領域を使って見積もります','片側の端の一点を基準にします','面積が等しくなるように背景を動かします','裾がどこまで続くかを見て、背景に使う範囲を選べたね。']
 ],
 resist:[
   ['抵抗の信号がノイズに埋もれたら、どれくらい小さいとまで言えますか？','検出限界の電圧を測定時の電流で割ります','ゼロ付近での電圧のばらつきを示します','グラフの目盛りの最小値を上限にします','測定電流で電圧の検出限界を割れば、抵抗の上限を見積もれるね。'],
   ['抵抗の測定で、試料が電流で温まっていないか調べるには？','電流を小さくして、同じ温度で抵抗を比べます','温度計の表示が安定するまで待ちます','電流の大きさを保ったまま向きだけ反転します','向きだけ変えても発熱は残る。電流の大きさを変えてみよう。']
 ],
 ac:[
   ['交流磁化率の異常に時間スケールがあるか、どう調べますか？','振幅を固定して周波数を変え、異常の位置を比べます','同じ周波数で温度の刻みを細かくします','周波数と振幅を一緒に上げて比べます','揺さぶる速さだけ変えると、応答がどこまで追いつくかを調べられるね。'],
   ['交流磁場の振幅は、どこまで大きくしてもよいでしょうか？','振幅を変えても交流磁化率が一定の範囲を探します','信号がノイズを上回る振幅を探します','装置の出力が最大になるところに合わせます','信号の大きさに加えて、線形応答の範囲かどうかも大事だね。']
 ],
 arpes:[
   ['分散を追うとき、エネルギーのゼロはどう決めますか？','接地した参照金属のフェルミ端を測ります','試料のスペクトルの端を目安にします','バンドの底を毎回ゼロにそろえます','共通の基準があれば、バンド自体の移動を消さずに比較できるね。'],
   ['分散が折れ曲がって見えたら、どこから調べますか？','元の強度分布で隣のバンドも追います','折れ曲がりの前後の傾きを求めます','各点で最も明るい場所だけを結び直します','強いところを追うだけだと、交差する別のバンドを拾うことがあるね。']
 ],
 xrd:[principles.synth,
   ['X線回折のピークが一斉にずれたら、まず装置側で何を確かめますか？','標準試料で角度のずれを調べます','同じ試料でもう一度測ります','一番強い線に合わせて全体を平行移動します','角度の基準を確認しておけば、格子定数の変化と切り分けられるね。']
 ],
 phase:[
   ['相図で点と点の間を線で結ぶとき、何に気をつけますか？','測った点と、傾向を示す補助線を区別します','点の間隔を示します','線上の値も測定点として扱います','測っていない領域がどこか、聞いている人にも伝わるね。'],
   ['相境界の曲がり方を確かめるなら、次はどこを測りますか？','傾きが変わりそうな区間の中間点を測ります','今ある点の誤差を小さくします','曲線の近似式の次数を上げてみます','次の測定点をどこに置くかで、予想した形を検証できるね。']
 ]
};
// Revisit a previous audience question only once the new curve is in THIS
// deck. A booking made with the older slides must not reveal later results.
function returnQuestion(p,e){
 const task=p.nextExperiment;
 if(!task?.done||task.reported)return;
 const f=p.figs[task.figure],d=p.data[f?.data];
 if(!d||!e.results?.includes(JSON.stringify(resultKey(p,f))))return;
 const change={
   strain:'歪み',currentMA:'電流',temperature:'温度',direction:'測定方向',
   pressure:'圧力',field:'磁場',fixedRange:'記録レンジ',sample:'試料'
 }[task.axis];
 const start=task.event+'での質問を受けて、';
 if(task.axis==='property')return [start+'X線回折に加えて物性も測ったんですね。回折だけでは分からないのは何ですか？','低温で物性に異常が出るかどうかです','少量の不純物相があるかどうかです','主な結晶相の種類です','構造と低温の物性を別々の測定から説明できたね。'];
 if(task.axis==='mode')return [start+'抵抗と磁化を比べたんですね。異常が同じ温度に出たら、起源も同じですか？','対応する可能性はあります。磁場を変えて一緒に動くか追います','それぞれの異常の幅を調べます','温度が一致すれば起源を特定できます','二つの異常が一緒に動くかを調べると、対応をもう一歩確かめられるね。'];
 if(!change)return;
 const base=p.data[task.base];
 const label=x=>{
   if(task.axis==='field')return MScience.fieldLabel(x.field);
   if(task.axis==='fixedRange')return x.fixedRange?'固定':'自動';
   if(task.axis==='temperature'&&x.sweep43)return x.temperature+' K';
   if(task.axis==='direction'||task.axis==='temperature'){
     const [,dir,temp]=MScience.conditionKey(x).split('|');
     return task.axis==='direction'?dir:temp+' K';
   }
   return x[task.axis]+({strain:'%',currentMA:' mA',pressure:' GPa'}[task.axis]||'');
 };
 const setting=base?label(base)+'から'+label(d)+'に':'';
 return [start+change+'を'+setting+'変えたんですね。二つの結果に差があるか、何を目安にしますか？','同じ基準で読み、差と誤差を比べます','条件ごとの測定値を並べて差を計算します','図を拡大して二つに見えるか確かめます','比べたい量をそろえたうえで、ばらつきまで考えたのがよかったね。'];
}
const summerAxes='両軸を説明し、変化する場所を指します';
// A visiting researcher sees the actual lead slide, including its analysis
// and sweep. The choice of a question is stable during rehearsal and reload.
const replication={
 slope:[
  ['dR/dTの小さい山を追試します。微分前に何をそろえますか？','温度の刻みと平滑化の幅です','元の抵抗曲線の温度範囲です','微分した曲線の縦軸の幅です','平滑化が強いほど近くの二つの山は重なりやすいね。'],
  ['追試では微分の山が一つです。最初に何を比べますか？','生の抵抗曲線と微分の手順です','最大の山が出た温度の数値です','二つの山の高さを足した値です','微分する前に差があるかどうかを切り分けてみよう。']],
 resist:[
  ['抵抗を追試したら転移温度がずれました。読み方の差を調べるには？','同じ基準で両方の曲線を読みます','両方の図で転移の幅を測り直します','各曲線の最も急な部分を拡大します','立ち上がりと中点を混ぜて比べないようにしよう。'],
  ['追試で試料の太さが変わります。発熱の影響をどう調べますか？','電流密度を下げて転移を比べます','試料の長さと断面積を記録します','元の電流値に固定して測り直します','断面積が違うと同じ電流でも電流密度が変わるね。']],
 mag:[
  ['磁化の大きさを追試します。試料の寸法が異なる場合は？','体積で規格化し、形状も記録します','試料の質量と寸法を一覧にします','磁気モーメントの絶対値を比べます','大きさだけでなく、形状による反磁場も気になるね。'],
  ['磁化を追試するとき、磁場の履歴をそろえるには？','冷却時と測定時の磁場を記します','測定中の磁場の安定度を記します','室温での磁場だけを合わせます','同じ測定磁場でも、冷やすときの磁場で変わり得るよ。']],
 ac:[
  ['交流磁化率の追試でピークが動きました。励起条件は？','周波数と交流磁場の振幅です','測定に使ったコイルの寸法です','試料の重量と取付位置です','周波数と振幅をそろえ、必要なら一つずつ変えよう。']],
 spectrum:[
  ['異なる磁場でシフトを追試したいです。横軸をどうそろえますか？','基準周波数からの相対変化にします','基準試料の共鳴周波数を記録します','ピークの周波数をそのまま比べます','磁場によって基準周波数も変わるね。ずれを基準周波数で割って比べよう。'],
  ['共鳴線の幅を追試するなら、幅を読む前に何を確認しますか？','装置の分解能と磁場の均一性です','ピーク中心での信号の強さです','グラフの縦横比と余白の広さです','装置や磁場の不均一さでも線は広がるよ。']],
 t1:[
  ['緩和測定の追試で値が合いません。解析の違いをどう検証しますか？','同じ曲線を両方の式で解析します','待ち時間ごとの測定点数を比べます','各自の解析で得た値を平均します','元データを共通にすると解析による差を調べられるね。'],
  ['回復曲線を追試します。待ち時間の範囲をどう決めましたか？','初期の変化から飽和まで測定します','予想した緩和時間の周辺を測ります','全温度で最初の一点だけを測ります','最初の立ち上がりと長時間後の値がどちらも大事だね。']],
 arpes:[
  ['この分散を追試します。波数の経路を再現するには？','結晶軸と測定方向を対応させます','試料表面の写真と寸法を渡します','装置の回転角をそのまま使います','試料の取り付け角と結晶方位の関係を伝えよう。'],
  ['別の装置で追試するとバンドが少し暗いです。どう比較しますか？','偏光と測定配置をそろえます','積算時間を延ばして撮り直します','明るさだけでバンドを決めます','光の当て方による強度の違いも考えよう。']],
 second:[
  ['二階微分像を追試します。弱い線を検証するために必要なのは？','元の強度と微分前の処理条件です','二階微分の画像と色の目盛りです','強調した線を抜き出した画像です','微分でノイズも強まる。元の強度までさかのぼれるとよいね。']],
 gap:[
  ['ギャップの角度依存性を追試します。角度の基準は？','結晶軸と測定点の座標を示します','測定した角度の間隔を報告します','最大値の位置を毎回ゼロとします','結晶のどの方向に谷があるかが大事だね。']],
 fermi:[
  ['フェルミ面マップを追試します。強度を積分する条件は？','エネルギーの原点と積分の幅です','測定したエネルギーの全幅です','画像の濃淡に使った色の数です','積分幅が広がると別のバンドも入ることがあるね。']],
 phase:[
  ['相図の境界を追試したいです。各点に何を添えますか？','異常を読む基準と誤差です','測定した温度と日付です','点を結んだ線の式だけです','同じ特徴を同じ方法で読み取ったかを比べよう。']],
 current:[
  ['電流反転の効果を追試します。奇成分だけを取り出すには？','正負の応答の差を半分にします','無通電の値との差を確認します','正負の電流での平均を求めます','電流がつくる磁場も奇成分に入ることに注意しよう。']],
 piezo:[
  ['歪み応答を追試します。別の素子とそろえる量は？','試料に実際にかかる歪みです','素子単体での室温の伸びです','素子に印加した電圧の値です','取り付け方と冷却で、歪みの伝わり方は変わるよ。']],
 splitting:[
  ['ピーク分裂を追試します。二本に見える条件を比べるには？','線幅と分解能を記録します','測定周波数の範囲を示します','最大強度の値だけを比べます','同じ分裂幅でも元の線幅が違えば見え方が変わるね。']],
 xrd:[
  ['回折ピークの位置を追試します。別の波長なら何で比較しますか？','面間隔に換算して比べます','各ピークの角度を一覧にします','ピークの順番だけで照合します','回折角は波長に依存するから、面間隔で比べるといいね。']]
};
function reproduce(e,focus,history){
 const rows=replication[focus.sweepKind]||(focus.slope&&replication.slope)||replication[focus.derived]||replication[focus.mode];
 if(!rows)return;
 const candidates=rows.filter(r=>!history.includes(r[0]));
 if(!candidates.length)return;
 const index=(e.day||0)+(focus.index||0)+(focus.title||'').length+(e.results?.length||0);
 return candidates[Math.abs(index)%candidates.length];
}
// Name the quantity shown on this deck, including analysis plots that
// share a raw measurement. Temperature summaries contain no phase boundary.
function audienceTopic(focus){
 const {mode,fit,derived}=focus;
 if(mode==='phase'&&focus.sweepKind)return focus.edition?.name||focus.title||'温度依存性のまとめ図';
 const analysis={
   calc:'計算結果',fermi:'フェルミ面マップ',gap:'超伝導ギャップの角度依存性',edc:'光電子スペクトル',second:'二階微分で見た分散',
   t1t:'緩和率を温度で割った量 1/(T₁T)',t1rate:'緩和率 1/T₁ の温度依存性',t1fit:'磁化回復曲線',
   knight:'ナイトシフトの温度依存性',linewidth:'線幅（半値全幅）の温度依存性',knightAxis:'ナイトシフトを横軸にした共鳴線',
   currentShift:focus.sweepKind?'ピーク周波数シフトの電流依存性':'中心周波数の電流依存性',currentWidth:'線幅（半値全幅）の電流依存性',
   splitH:'分裂幅の磁場依存性',splitT:'分裂幅の温度依存性',chiLoss:'交流磁化率の虚部',
   absStrain:'一軸応力の大きさと磁化の増加分の関係',mh:'磁化の磁場依存性'
 };
 return analysis[derived]||{mag:'磁化',resist:'電気抵抗',t1:fit?'回復曲線':'緩和率の温度依存性',spectrum:'共鳴線',arpes:'バンド分散',phase:'相図',ac:'交流磁化率',xrd:'X線回折'}[mode]||'測定結果';
}
// Read the panel that was put on the poster, including every curve in
// a comparison. An unresolved peak has no numerical width, even at zero.
const summerUnresolved='未分離の印を示し、分裂幅は決められないと伝えます';
const summerFlat='両軸を説明し、測定範囲では変化が見えないと伝えます';
function summerReading(p,focus){
 if(!p||!focus?.sweepKind)return;
 const f=p.figs[leadIndex(p,focus)];
 // A summary may have been expanded in the notebook since registration.
 const graph=focus.edition||(focus.overlay?.ids?MOverlay.chart(p,focus.overlay):!f?.phase&&MSweeps.chart(p,f));
 const series=graph?.series;
 if(!series?.length)return;
 const missing=series.some(line=>line.unresolved?.length);
 const values=series.flatMap(line=>(line.points||[]).map(point=>point[1])).filter(Number.isFinite);
 if(missing&&!values.length)return [summerUnresolved,'一本に見えても、分裂幅がゼロとは限らないんだね。未分離の印の意味が分かったよ。'];
 if(!missing&&values.length>1&&values.every(y=>y===values[0]))
   return [summerFlat,'どの範囲で比べたかが分かったよ。変化が見えないことも大事な結果なんだね。'];
}
function audienceQuestion(e,focus,p){
 const {mode}=focus;
 if(mode==='calc'){
   if(e.summer)return ['このポスターの図は、どこから読めばいいですか？',summerAxes,'結論と計算手法の名前を伝えます','最初に導出を全て示します','まず軸の意味と、実線が示す予測を伝えよう。'];
   if(e.international)return ['同じ計算を再現するには何が必要ですか？','模型、入力値、収束の基準を共有します','手法名と計算時間をお伝えします','最終結果の画像をお送りします','計算を再現できる形で条件を残そう。'];
   if(!e.invited)return ['私たちの計算と違いがあります。何を照らし合わせますか？','定義と単位を統一し、近似の違いを調べます','計算に用いたプログラムを比較します','計算時間の長い結果を採用します','近似による差と定義の違いを区別しよう。'];
 }
 const topic=audienceTopic(focus);
 if(e.invited)return ['ここまでの研究で、ご自身の解釈を見直すとしたら何が決め手になりますか？','解釈が正しければ起こらないはずの結果を挙げます','解釈の判断に迷った測定を順に紹介します','今の説明で理解できる実験結果を全て示します','どんな結果なら考えを変えるか。そこまで話すと次の議論につながるね。'];
 if(e.international)return ['私たちの研究室でも追試したいです。装置が違っても比べられるように、何を共有できますか？','校正記録と測定条件に解析手順を添えます','装置構成と測定ファイルを日付順に渡します','全測定の図の範囲と縦横比を統一します','別の装置で測る人にも、何を基準にそろえるか伝わったね。'];
 if(e.summer){
   const [full,note]=summerReading(p,focus)||[summerAxes,'今、相手が見ている図から説明を始めると、一緒に考えてもらえるね。'];
   return ['この分野は初めてです。ポスターのこの図、'+topic+'のどこに注目すればいいですか？',full,'結論を短く伝え、対応する図を示します','装置の仕様を実験した順番に説明します',note];
 }
 if(e.name?.endsWith('研究会'))return ['この'+topic+'、うちの結果と少し様子が違います。何から照らし合わせましょうか？','双方の測定条件と解析の手順を照合します','両方の論文の図を同じ縮尺にして並べます','二つの測定結果を平均して図を描きます','その場で違いを一緒に探せるのも研究会の面白さだね。'];
}
const discussionQuestions=[
 ['この結果を別のグループの論文と比べるとき、どんな点をそろえますか？','物理量の定義と測定条件を合わせます','測定した範囲の重なる部分を選びます','引用数が一番多い論文を基準にします','同じ名前の量でも、定義を確認してから比べると安心だね。'],
 ['この図から直接分かることと、解釈の境目はどこでしょう？','観測と仮説を区別して順に話します','現象を説明できる仕組みを順に挙げます','理論に合うところを観測事実として選びます','図を指して説明できるところから話すと、解釈の根拠が見えるね。'],
 ['もし測定時間がもう一日だけあったら、何を優先しますか？','結論が変わりそうな条件を一つ選び、そこを測ります','同じ測定を繰り返して精度を上げます','手早く図の枚数を増やせる条件を選びます','次の一日でどんな疑問に答えたいか、はっきり伝わったよ。'],
 ['解析の手順に結論が左右されていないか、どう確認しますか？','妥当な範囲で手順を変え、結論が残るか調べます','元の計算を同じ手順でもう一度行います','予想に最も近い結果になる手順を選びます','解析の仮定を変えても残る特徴なら、説得力が増すね。']
];
// Turn a run of reading into one optional, testable question in this
// doctoral notebook. Avoid borrowing plots or credits from another theme.
const readingMode={
 '転移の定義':'resist','測定電流':'resist','温度の刻み':'resist','ゼロ抵抗':'resist','磁場中の転移':'resist',
 '抵抗の折れ曲がり':'resist','回復曲線':'t1','緩和率':'t1','線幅':'spectrum','シフトの基準':'spectrum',
 '磁化のピーク':'mag','磁気異方性':'mag','遮蔽体積分率':'mag'
};
// A single measurement may produce several observables. Older NMR
// notebooks have a single temperature plot of 1/T₁ without a derived key.
function readingKind(p,f){
 if(!f)return;
 const kind=globalThis.MPaper?.observable(f)||f.derived||'single';
 if(kind==='single'&&p.data[f.data]?.mode==='t1'&&f.xlabel==='温度 (K)')return 't1rate';
 return kind;
}
function readingDatum(p,f){
 return p.data[f?.derived==='gap'?f.dataIndices?.[0]:f?.data];
}
function readingRoutes(s,p){
 if(s.m.lab==='theory')return;
 const m=s.m;
 if(!m.doc||!MScience.doctoral(p)||p.pending||m.doc.degree?.passed||m.w>=MX.limit(m)-1)return;
 const subject=p.literature?.recent?.[0]?.subject;
 const preferred=readingMode[subject];
 const needed=subject==='緩和率'?'t1rate':subject==='回復曲線'?'t1fit':null;
 const figs=p.figs.map((f,i)=>({f,i,d:readingDatum(p,f)})).filter(({f,d})=>{
   if(!d?.analyzed||d.mode==='xrd'||f.phase||f.outcome==='miss')return false;
   if(needed)return d.mode==='t1'&&readingKind(p,f)===needed;
   if(subject==='ギャップ'&&f.derived==='gap')return true;
   return !f.derived;
 }).reverse();
 if(!figs.length){
   if(!needed||p.kind!=='nmr')return;
   const measured=p.data.some(d=>d.mode==='t1'&&d.outcome!=='miss');
   return {missing:(measured?'手元の磁化回復データを解析して、':'まず「1/T₁を測定」で磁化の回復を測って、解析で')+
     (needed==='t1fit'?'回復曲線をフィットしよう。':'温度ごとの回復曲線をフィットして、緩和率 1/T₁ の温度依存性を描こう。')};
 }
 const bySubject=figs.filter(({d})=>d.mode===preferred);
 const usable=bySubject.length?bySubject:figs;
 const available=usable.filter(({f})=>MScience.canImprove(p,f));
 const review=available.find(({d,f})=>!readingLimit(subject,d,f))||available[0];
 const mayMeasure=m.w+(p.kind==='nmr'?3:2)<=MX.limit(m)&&(p.kind!=='arpes'||beamAhead(s));
 const options=mayMeasure?MScience.experimentOptions(p):[];
 // Keep the original recording range fixed while changing one other variable.
 // Range is not an extra condition for project coverage.
 const settings=p.rangeTest?options.flatMap(o=>[false,true].map(fixedRange=>({...o,fixedRange}))):options;
 // Show a single question, even in notebooks with several kinds of data.
 // A gap map spans three exposures. Only a single dispersion can be
 // the reference for an additional measurement at one temperature or angle.
 const candidates=usable.filter(row=>row.f.derived!=='gap'&&(!review||row.d.mode===review.d.mode));
 const key=MScience.conditionKey;
 const measured=new Set(p.data.map(key));
 let test;
 for(const row of candidates){
   const d=row.d;
   if(['温度の刻み','抵抗の折れ曲がり'].includes(subject)&&d.mode==='resist'&&p.key!=='synth'){
     const same=settings.find(x=>key(x)===key(d));
     if(same){
       test={...row,axis:'grid',target:{...same,fine:true,refineGrid:!!d.fine&&!d.refineGrid}};
       break;
     }
   }
   const axes=d.sweep43?['temperature']:d.mode==='arpes'?['temperature','direction']:
     p.key==='pressure'?['pressure']:p.key==='synth'?['mode']:['field','sample'];
   for(const axis of axes){
     const precision=readingPrecision(d);
     const other=settings.find(x=>!measured.has(key(x))&&paired(d,{...x,sweepKind:d.sweepKind,...precision,analyzed:true},axis));
     if(other){
       test={...row,axis,target:{...other,...precision}};
       break;
     }
   }
   if(test)break;
 }
 // Repeating a scan is legitimate, but not a new physical condition for a prize.
 if(!test&&settings.length){
   const row=candidates.find(({d})=>settings.some(x=>key(x)===key(d)));
   const other=row&&settings.find(x=>key(x)===key(row.d));
   if(other)test={...row,axis:'repeat',target:{...other,...readingPrecision(row.d)}};
 }
 if(test?.target.sweep43)test.target.sweepKind=p.key;
 if(test&&p.key==='synth'){
   Object.assign(test.target,{crystal44:true,fine:false});
   delete test.target.refineGrid;
 }
 return review||test?{review,test}:null;
}
// The literature preset, unlike the normal high-precision button, can
// retain a dense acquisition. Crystal growth has no local grid control.
function readingPrecision(d){
 const dense=d.refineGrid&&!d.sweep43&&!d.crystal44&&d.mode!=='arpes';
 return dense?{fine:true,refineGrid:true}:{fine:!!d.fine};
}
// Keep the reading, the proposed experiment and the final question about
// the same observable. A new experimental axis gets its own explicit question.
const readingChecks={
 'ギャップ':['ギャップの谷は、測った角度の間に隠れていないかな？','フェルミ準位近くのスペクトルと測定位置をたどる','実測点と補間を分け、角度の間隔から言える範囲を示す'],
 '光の偏光':['バンドが暗いだけで、ギャップがあると言えるかな？','強度とピーク位置を分けて読む','強度の抑制だけで判断せず、ピークのエネルギーも追う'],
 'へき開面':['測定中の表面の変化を見落としていないかな？','取得順に強度の変化を点検する','測定順と強度を照合し、温度の効果と区別できる範囲を示す'],
 'フェルミ面':['どの波数でバンドがフェルミ準位を横切る？','分散の交点を読み直す','強度の明暗と区別して分散の交点を見積もる'],
 '転移の定義':['転移の始まりと中点で、読み取る温度はどれだけ動く？','抵抗の落ち始めと中点を読み分ける','二つの定義で温度を読み、転移幅と比べる'],
 '測定電流':['抵抗を測る電流による発熱を見落としていないかな？','電流条件と低温の曲線を照合する','電流条件を示し、この測定だけでは発熱を切り分けられないと説明する'],
 'ゼロ抵抗':['この図でゼロと言える抵抗の上限はいくらだろう？','低温のばらつきを見直す','ノイズの幅から検出限界を見積もる'],
 '磁場中の転移':['磁場中で転移の始まりと終わりを区別できる？','転移の両端を探す','同じ判定基準を使い、転移幅も示す'],
 'シフトの基準':['基準周波数のずれがシフトにどれだけ効く？','基準周波数と共鳴位置を照合する','基準からのずれを基準周波数で割り、基準の誤差も見積もる'],
 '回復曲線':['回復曲線のどこまでフィットが合っているかな？','短い時間と長い時間で測定点とフィットのずれを比べる','時間ごとのずれを確かめ、フィット範囲を変えても緩和時間が安定するか調べる'],
 '緩和率':['緩和率 1/T₁ が温度に比例する範囲はあるかな？','各点の1/T₁を測定温度で割って比べる','1/(T₁T) の変化がフィットの不確かさを超えるか確かめる'],
 '分解能':['二つのピークを見分けられる間隔はどこまで？','一本の線の幅を確認する','ピーク間隔を分解能と線幅の両方と比べる'],
 '電流反転':['電流を反転すると、どの成分の符号が変わる？','正負のピーク位置をそろえる','差の半分を取り、電流の作る磁場の寄与も考える'],
 '歪みの基準':['応力の原点がずれたら、左右の非対称は残るかな？','原点付近の点を点検する','原点の不確かさを含めて正負の変化を比べる']
};
function readingLimit(subject,d,f){
 if(subject==='ギャップ'&&d.mode==='arpes'&&f?.derived!=='gap')
   return [d.direction+'方向で、今回の分散はフェルミ準位にどこまで近づいている？','フェルミ準位と分散の最も近い点のエネルギー差を読む',
     '分散とフェルミ準位の差を分解能と比べ、この一方向だけからギャップの有無は断定しない'];
 if(d.noTransition&&d.mode==='resist')
   return ['最低温度でも抵抗が残った。この測定範囲から何が言える？','最低温度と、そこで残る抵抗を読み直す','最低温度での抵抗を示し、転移幅は決められないと記して、測定下限より低温の状態は断定しない'];
 if(d.noTransition&&['mag','ac'].includes(d.mode))
   return ['反磁性の立ち下がりが見えなかった。この測定範囲から何が言える？','最低温度と背景信号のばらつきを確認する','測定下限と感度を示し、この範囲では反磁性の立ち下がりを確認できなかったと説明する'];
 if(subject==='フェルミ面'&&d.mode==='arpes'&&globalThis.MBands?.hasFermiCrossing?.(d)===false)
   return [d.direction+'方向でバンドとフェルミ準位の交点を確認できる？','分散がフェルミ準位まで届くかを確かめる',
     'この方向では交点を確認できないので、'+(d.direction==='X–M'?'Γ点を通る方向':'別の方位や温度')+'の分散と比べる'];
}
function readingPuzzle(p,d,f){
 const book=p.literature,subject=book.recent[0].subject;
 const mode=readingMode[subject];
 const exact=(!mode||mode===d.mode)&&readingChecks[subject];
 const issue=readingLimit(subject,d,f)||exact||defaultPuzzle(p,d);
 if(d.noTransition)return issue;
 const past=[...(book.history||[]),book.trial].filter(t=>t?.reported);
 if(!past.some(t=>t.question===issue[0]))return issue;
 const label=f?.derived==='gap'?'ギャップの大きさ':d.mode==='arpes'?'ピーク位置':d.mode==='t1'?(subject==='緩和率'?'緩和率':'緩和時間'):d.mode==='spectrum'?'線の中心':'異常の位置';
 const next=[
   ['前の図と比べて、'+label+'の差は読み取りの誤差より大きい？','前の図と今回の読み取り幅を見積もる','共通の基準を決め、差と読み取りの誤差を比べる'],
   ['解析する範囲を少し狭めても、'+label+'は動かない？','端の点を順に外して比べる','範囲を変えた結果の幅を見積もる'],
   ['次に一点だけ測れるなら、どこで解釈を区別できる？','解釈が分かれる場所を図に記す','二通りの解釈で差が大きくなる条件を挙げる'],
   ['前の解釈と両立しない点はどこだろう？','ずれの大きな点を元データに戻って調べる','外れた点も残し、ずれの向きに偏りがあるか調べる']
 ];
 return next.find(row=>!past.some(t=>t.question===row[0]))||issue;
}
function experimentQuestion(a,p){
 const prev=p.literature?.trial;
 const base=axisQuestion(a);
 if(!prev?.reported||prev.question!==base)return base;
 const variable={grid:'刻みを変えた',temperature:'温度を変えた',direction:'向きの異なる',sample:'別の試料の',field:'磁場を変えた',pressure:'圧力を変えた',mode:'測定量の異なる',repeat:'同じ条件の'}[a.axis];
 return variable+'二つの図で、前に注目した差は測定のばらつきより大きい？';
}
function axisQuestion(a){
 const d=a.d;
 const feature=d.sweepKind==='piezo'?'磁化の応答':d.sweep43?'共鳴線の形':d.mode==='arpes'?'バンドの位置':d.mode==='t1'?(a.f?.derived==='t1fit'?'回復曲線':'緩和率 1/T₁'):d.mode==='spectrum'?'共鳴線の形':d.mode==='mag'?'磁化の変化':d.mode==='ac'?'交流応答':'抵抗の変化';
 return ({grid:'抵抗の変化は温度の刻み方で違って見えるかな？',repeat:'もう一度測ると、'+feature+'はどれくらい再現する？',
   mode:'抵抗の変化に対応する反磁性が見えるかな？',direction:'同じ温度で測定方向を変えると、分散はどう変わる？',
   field:'磁場を変えると、'+feature+'はどう変わる？',sample:'同じ条件で試料を替えても、'+feature+'は再現する？',
   pressure:'圧力を変えると、抵抗転移の有無や位置はどう変わる？',
   temperature:'温度だけを変えたとき、'+feature+'にどんな差が残る？'})[a.axis];
}
function defaultPuzzle(p,d){
 if(d.mode==='arpes')return ['バンドの動きとエネルギー原点のずれを、どう見分ける？','原点とピークを読み直す','基準のずれを見積もってから、分散を比べる'];
 if(p.key==='current')return ['電流の効果と試料の発熱を、どう見分ける？','正負の電流でピークを比べる','電流を反転して符号が変わる成分と、変わらない成分を分ける'];
 if(p.key==='piezo')return ['磁化の変化は応力の向きにもよるのかな？','引張側と圧縮側を見直す','大きさが同じ正負の応力で、磁化の差を確かめる'];
 if(p.key==='splitting')return ['ピークが二つあるのか、幅が広がっただけなのか？','線幅とピークの間隔を読み直す','ピーク間隔を線幅や測定の分解能と比べる'];
 if(d.mode==='t1')return ['緩和率の変化は、解析に使う時間範囲に左右されないかな？','回復曲線の最初の数点を見直す','フィット範囲を変えても緩和率の傾向が残るか確認する'];
 if(d.mode==='spectrum')return ['ピークの動きと線の広がりを、どう見分ける？','ピーク位置と線幅を分けて調べる','ピークの位置と幅を別々に読み、誤差も見積もる'];
 if(d.mode==='mag'||d.mode==='ac')return ['磁化の変化は背景の傾きと区別できるかな？','変化の前後の傾きを見直す','背景を取る範囲を変えて、変化が残るか確かめる'];
 if(p.key==='pressure')return ['圧力による変化と、転移の幅の違いを区別できるかな？','転移の幅と読み取り方を点検する','同じ基準で転移を読み、幅や測定下限も併記する'];
 return ['抵抗の変化は温度の刻み方で違って見えるかな？','曲線を元の測定点と照合する','点の間隔と変化の幅を比べ、読み取りの不確かさを示す'];
}
function targetName(d){
 if(d.sweep43)return d.temperature+' Kで'+({current:'電流',piezo:'応力',splitting:'磁場'})[d.sweepKind]+'を掃引';
 if(d.mode==='arpes')return d.direction+'方向・'+d.temperature+' K';
 if(Number.isFinite(d.pressure))return d.pressure+' GPaで抵抗測定';
 return [d.sample?'試料'+d.sample:'',MScience.fieldLabel(d.field),
   {resist:'電気抵抗',mag:'磁化',ac:'交流磁化率',spectrum:'NMRスペクトル',t1:'緩和測定'}[d.mode],
   d.fixedRange!=null&&(d.fixedRange?'固定レンジ':'自動レンジ')].filter(Boolean).join('・');
}
function trialPrompt(s,manual=false){
 if(s.m.lab==='theory')return;
 const m=s.m,p=m.projects[m.active],book=p?.literature;
 if(!book?.recent?.length||book.trial?.done&&!book.trial.reported)return;
 if(!manual){
   if(book.trial&&!book.trial.done||book.askedYear===m.y||book.recent[0].week!==m.w||
      ![1,2].every(n=>m.timeline.at(-n)?.id==='sci:read'&&m.timeline.at(-n).w===m.w-n&&book.recent[n]?.week===m.w-n))return;
 }
 const ways=readingRoutes(s,p);
 if(!ways)return;
 const choices=[],{review,test}=ways;
 if(ways.missing){
   book.askedYear=m.y;
   const q=MX.ask(s,'me','「'+book.recent[0].subject+'」を調べるには、'+ways.missing,
     [C('reading:pass','測定・解析の手順を確認した')],'room','文献から生まれた問い');
   q.readingVersion=5;return q;
 }
 const issue=readingPuzzle(p,(review||test).d,(review||test).f);
 if(review)choices.push(C('reading:review','手元の図を再解析する','図'+(review.i+1)+'　'+issue[1]+'。'));
 if(test)choices.push(C('reading:measure',test.axis==='repeat'?'再現性を調べる':test.axis==='grid'?'温度の刻みを変えて測る':'条件を変えて確かめる',
   experimentQuestion(test,p)+'　図'+(test.i+1)+'と比較。'+(test.d.mode==='arpes'?'次の施設実験で':'')+targetName(test.target)+precisionLabel(test.target)+'。'));
 choices.push(C('reading:pass',manual?'今のままにする':'文献を読み進める','後から「解析・文献」で考え直せる。'));
 book.askedYear=m.y;
 const topic=book.recent[0].subject;
 const prior=book.trial?.reported?'前の発表で「'+book.trial.subject+'」を議論した。':'';
 const q=MX.ask(s,'me',prior+'「'+topic+'」を読んで、自分の図が気になった。'+(review?issue[0]:experimentQuestion(test,p))+'　'+(review&&test&&issue[0]!==experimentQuestion(test,p)?'別の疑問を追加測定で追う手もある。':'ノートに次の一手を書いておこう。'),choices,'room','文献から生まれた問い');
 q.figure={project:m.active,index:(review||test).i};q.readingVersion=5;return q;
}
function precisionLabel(c){
 if(c.mode==='arpes'||c.crystal44)return '';
 if(c.refineGrid&&c.mode==='spectrum')return '・高精度（周波数点を追加）';
 if(c.refineGrid&&c.mode==='t1')return '・高精度（待ち時間の点を追加）';
 return c.refineGrid?'・高精度（刻み半分）':c.fine?'・高精度':'・標準精度';
}
function trialPlan(p,target,source){
 return (p.kind==='arpes'?'次の施設実験で':'')+targetName(target)+precisionLabel(target)+'。解析して図'+(source+1)+'と比べる。';
}
function selectTrial(s,option){
 const m=s.m,p=m.projects[m.active],book=p?.literature;
 if(!book||!['review','measure'].includes(option))return;
 const routes=readingRoutes(s,p),a=option==='review'?routes?.review:routes?.test;
 if(!a)return;
 const [question,check,answer]=readingPuzzle(p,a.d,a.f);
 const t={week:m.w,source:a.i,question,answer,plan:'図'+(a.i+1)+'　'+check+'。',subject:book.recent[0].subject};
 if(a.target){
   const target=a.target;
   Object.assign(t,{question:experimentQuestion(a,p),precision:true,axis:a.axis,from:p.data.length,target,key:MScience.conditionKey(target)});
   t.plan=trialPlan(p,target,a.i);
 }else p.refine=a.i;
 if(book.trial?.reported)(book.history??=[]).push(book.trial);
 book.trial=t;
 MX.say(s,'me',t.plan+(a.target?'　条件は実験のときに変更できる。':'　「解析・文献」でこの図を再解析しよう。'),'room','次の一手をノートに').figure={project:m.active,index:a.i};
}
function trialFigure(p,t){
 return t.target?p.figs.findIndex(f=>f.data>=t.from&&!f.phase&&f.outcome!=='miss'&&p.data[f.data]?.analyzed&&
   readingKind(p,f)===readingKind(p,p.figs[t.source])&&MScience.trialMatch(t,p.data[f.data])):p.figs[t.source]?.edits?t.source:-1;
}
function restoreReadingTrial(m,project,p,t,f,d){
 const plan=t.plan;
 if(!t.target){
   const limit=d.noTransition&&readingLimit(t.subject,d,f);
   if(limit){
     const [question,check,answer]=limit;
     Object.assign(t,{question,answer,plan:'図'+(t.source+1)+'　'+check+'。'});
   }
   // A Ver.176 save may be between the edit and the next weekly check.
   // A review can be assigned only to a figure that has not been edited.
   if(!t.done&&f.edits&&t.week<m.w)Object.assign(t,{done:t.week,figure:t.source});
 }else if(['field','sample','pressure','repeat'].includes(t.axis)){
   if(t.question?.startsWith('磁場だけを変えても、')||t.question?.startsWith('同じ条件でもう一度測ると、')||
      t.question==='圧力を変えると、抵抗転移の位置や幅はどう動く？')
     t.question=axisQuestion({axis:t.axis,d,f});
   // Do not invalidate a run already in the notebook or being accumulated.
   if(!t.done&&readingPrecision(d).refineGrid&&!t.target.refineGrid&&
      ![p.pending,...MScience.retryRuns(p),...p.data.slice(t.from)].some(run=>MScience.trialMatch(t,run))){
     Object.assign(t.target,readingPrecision(d));
     t.plan=trialPlan(p,t.target,t.source);
   }
 }
 for(const line of m.queue){
   if(line.figure?.project!==project)continue;
   if(line.title==='次の一手をノートに'&&line.figure.index===t.source&&plan&&t.plan!==plan)
     line.text=line.text.replace(plan,t.plan);
   if(line.title==='文献の問いを自分の図で'&&t.done&&line.figure.index===t.figure&&p.figs[t.figure]&&
      (d.noTransition||['field','sample','pressure','repeat','mode'].includes(t.axis)))line.text=trialResult(p,t);
 }
}
function trialComparison(p,t){
 const [a,b]=[t.source,t.figure].map(i=>readingDatum(p,p.figs[i]));
 if(!a||!b)return '';
 if(b.mode==='arpes')return targetName(a)+'と'+targetName(b)+'のバンド分散を比べよう。';
 if(t.axis==='grid')return '試料と磁場は同じで、測定点は'+a.points.length+'点と'+b.points.length+'点。'+
   (a.noTransition&&b.noTransition?'どちらにも転移は見えない。点を間引いても、検出できる変化の大きさや結論は変わらないかな。':
    '細かい方の点を間引いても、同じ温度で抵抗が変わるかな。');
 if(!a.sweep43&&!b.sweep43){
   const nmr=['t1','spectrum'].includes(a.mode);
   const points=d=>nmr?(d.recoveryScans||d.temperatureScans)?.[0]?.points?.length||d.points?.length:d.points?.length;
   const first=points(a),next=points(b);
   if(first&&next&&first!==next){
     const unit=nmr?'各温度の'+(a.mode==='t1'?'待ち時間':'周波数'):'温度';
     return unit+'の測定点は'+first+'点と'+next+'点。'+(nmr?'測定範囲と分解能の違いも考えて比べよう。':'共通の温度範囲で、刻みの違いも考えて比べよう。');
   }
 }
 return t.axis==='repeat'?'二回の測定を、ばらつきも含めて比べよう。':'変えた条件と、そろえた条件を図に書き添えよう。';
}
function trialResult(p,t){
 const index=t.figure;
 const link=t.target?'図'+(t.source+1)+'と図'+(index+1)+'がそろった。'+trialComparison(p,t):
     '図'+(index+1)+'を読み直した。'+t.answer+'。この手順も説明できるようにしておこう。';
 return '「'+t.question+'」　'+link+'　次の発表資料に反映しよう。';
}
function progressTrial(s){
 const m=s.m;if(!m.doc)return;
 if(m.action?.id==='sci:read')trialPrompt(s);
 for(const [project,p] of m.projects.entries()){
   const t=p.literature?.trial;
   // A free menu choice and the subsequent reanalysis can share a week.
   // Only unedited figures can be selected, and trialFigure requires the edit.
   if(!t||t.done||t.week>m.w||t.week===m.w&&t.target)continue;
   const index=trialFigure(p,t);
   if(index<0)continue;
   t.done=m.w;t.figure=index;
   MX.say(s,'me',trialResult(p,t),'lab','文献の問いを自分の図で').figure={project,index};
 }
}
function trialQuestion(p,e){
 const t=p.literature?.trial,results=e.results;
 if(!t?.done||t.reported||!results||e.day<t.done)return;
 const base=p.figs[t.source],f=p.figs[t.figure];
 if(!base||!f||![base,f].every(x=>results.includes(JSON.stringify(resultKey(p,x)))))return;
 // A repeat measurement and its original can share a physical condition key.
 if(t.target&&!e.figMarks?.[t.figure])return;
 if(!t.target&&!results.includes(JSON.stringify('reanalysis:'+resultKey(p,f))))return;
 const how={temperature:'温度',direction:'方位',pressure:'圧力',field:'磁場',sample:'試料',mode:'測定量'};
 if(t.axis==='grid'&&[base,f].every(x=>readingDatum(p,x)?.noTransition))
   return ['どちらの図にも転移が見えません。温度の刻みの影響をどう確かめますか？',
     '点を間引き、測定下限と検出感度から結論が変わるか確かめます','測定点が多い図の最低温度だけを確認します',
     '点を増やしても見えないので転移はないと判断します','見逃し得る変化の大きさを、同じ温度範囲で比べよう。'];
 if(t.axis==='grid')return ['温度の刻みが変化の読み取りに効くか、どう検証できますか？','点を間引き、同じ基準で温度を読み直します','細かく測った図だけで、変化の幅を調べます','二つの図を重ね、見た目で滑らかな方を選びます','同じデータの点を間引けば、試料や磁場を動かさずに刻みの影響を確かめられるね。'];
 if(t.axis==='repeat')return ['もう一度測ったのはなぜですか？','二回の差を見て再現性を調べるためです','平均に使える測定点を増やすためです','二度測れば系統誤差も消えるためです','文献をきっかけに、再現性と誤差を分けて考えられたね。'];
 if(t.axis==='pressure'&&[base,f].some(x=>readingDatum(p,x)?.noTransition))
   return ['抵抗の転移が見えない圧力があるとき、どう比較しましたか？',
     '各圧力の測定下限と抵抗を示し、転移が見えない条件では転移温度を決めませんでした',
     '二つの曲線の傾きだけを比べました','最低測定温度を転移温度として扱いました',
     '転移を確認できなかった範囲と、実際に読み取れた温度を区別できたね。'];
 if(t.target){
   const variable=how[t.axis];
   if(t.axis==='mode')return ['抵抗と磁化の両方を調べた理由は？','電流の通り道と、反磁性が示す体積の情報を区別するためです','同じ温度で変化するかを見るためです','抵抗ゼロだけで全体の超伝導が分かるからです','電流の経路と超伝導体積の違いを意識できたね。'];
   return [t.question+'　'+variable+'を変えた二つの図で、どう判断しましたか？',
     '同じ基準で読んだ差と不確かさを比べます',
     '二枚を重ねて最も違いが大きい場所を探します','少しでも差が見えたら原因を確定します',
     '文献を読んで選んだ'+variable+'の比較を、測定の限界まで含めて説明できたね。'];
 }
 return ['「'+t.question+'」　この疑問を再解析でどう検討しましたか？',
   t.answer+'ようにしました','前と同じ条件で図を拡大し、変化の大きい部分を詳しく見ました','予想どおりの変化が最大になる区間に絞って解析をやり直しました','文献の着眼点を自分の図で確かめる手順まで説明できたね。'];
}
function readingOnSlides(p){
 return !!trialQuestion(p,{day:Infinity,results:p.slideResults,figMarks:p.slideFigMarks});
}
// The introductory slide must belong to this deck. A later analysis in the
// same notebook cannot become part of an archived master's presentation.
function invitedOpening(s,e,p){
 if(!e.invited||e.international||e.tutorial||e.focus.edition===null||trialQuestion(p,e))return;
 const m=s.m,refs=e.fixed?archiveFigures(m,e):
   e.figMarks?.flatMap((mark,index)=>mark&&p.figs[index]&&matchesFigure(p,p.figs[index],mark,e.focus.index===index?e.focus.edition:null)?[{index,project:e.project}]:[]);
 if(!refs?.length)return;
 const theory=p.kind==='theory',lead=leadIndex(p,e.focus);
 if(lead<0&&!e.focus.overlay)return;
 const panel=r=>m.projects[r.project].figs[r.index];
 const week=r=>m.projects[r.project].data[panel(r).data]?.w??Infinity;
 const candidates=refs.filter(r=>{
   const f=panel(r),owner=m.projects[r.project];
   return !f.phase&&!f.experiment&&f.mode!=='xrd'&&owner.data[f.data]?.mode!=='xrd'&&
     !['fermi','gap','second','mh'].includes(f.derived)&&(!f.resistanceDerivative||r.edition);
 }).sort((a,b)=>a.project===b.project?a.index-b.index:week(a)-week(b));
 const first=candidates[0];
 if(!first)return;
 // Keep the registration on the original notebook. The projected result,
 // quiz, research memo and delivered talk all use the final panel's owner.
 if(!e.focus.overlay&&sameFigure(first,{project:e.project,index:lead})){
   if(!e.fixed)return;
   const later=refs.filter(r=>r.project===first.project?r.index>lead:week(r)>=week(first));
   const end=later.find(r=>panel(r).phase||panel(r).derived==='fermi')||later.at(-1);
   if(!end)return;
   if(e.project!==end.project){e.archiveProject=e.project;e.project=end.project;}
   e.focus=slideFocus(m.projects[end.project],panel(end),end.edition);
   e.focus.versionLv=thesisLevel(m.thesis,end);
   if(end.edition){e.focus.edition=end.edition;e.focus.title=panelName(m,end);}
 }
 const title=panelName(m,first);
 const start=theory?'最初の計算':'研究を始めた頃の図';
 MX.ask(s,'me','前の席に、研究を始めたばかりの学生が集まっている。どの図から話そう？',[
   C('opening:first',start+'から話す',title+'　→　'+e.focus.title),
   C('opening:result','結論を示す図から話す',e.focus.title)
 ],'classroom','招待講演の最初の一枚');
 e.opening='result';
 const q=MX.say(s,'me','本日はお招きいただき、ありがとうございます。まずは、'+
   (theory?'この模型で最初に計算した図です。どの予測を実験で確かめられるか、ここから考えました。':
     '研究を始めた頃の一枚です。次に何を測れば解釈を絞れるのか、ここでずいぶん迷いました。'),'classroom',e.name);
 q.openingSlide=true;q.figure=first;q.plotVersion='発表資料';
 if(e.fixed)q.versionLv=thesisLevel(s.m.thesis,first);
 return q;
}
function openingRuns(m,p,e){
 if(p.kind==='theory'||e.focus.overlay||e.focus.mode==='phase')return false;
 const origin=m.projects[e.openingProject??e.project];
 const first=origin?.figs[e.openingIndex],last=p.figs[leadIndex(p,e.focus)];
 if(!first||!last)return false;
 const runs=(owner,f)=>globalThis.MPaper?.sources?.(owner,f)||[owner.data[f.data]].filter(Boolean);
 const a=runs(origin,first),b=runs(p,last);
 if(a.length!==1||b.length!==1)return;
 if(a[0]===b[0])return 'single';
 if(!MScience.isControl(a[0],b[0],'repeat'))return;
 return !!a[0].fine===!!b[0].fine&&!!a[0].refineGrid===!!b[0].refineGrid?'repeat':'precision';
}
// The deck, not subsequent calculations in the notebook, determines whether
// the speaker can claim to have compared different models.
function theoryOpeningQuestion(p,e){
 const ids=e.focus.overlay?.ids||[leadIndex(p,e.focus)];
 const shown=[e.openingIndex,...ids].map(i=>p.figs[i]).filter(Boolean).map(f=>p.data[f.data]||f);
 if(new Set(shown.map(d=>d.model||0)).size>1)return;
 if(e.focus.overlay?.expId!=null)return ['最初の計算を見た時点で、どこを実験と比べたいと思いましたか？',
   'この模型に特有の違いが、測定の分解能を超えて現れるところです','計算曲線の変化が一番大きなところです','計算に合った測定点だけです',
   '実験で見分けられる大きさの違いかどうか、そこが大切だね。'];
 const first=shown[0],last=shown.at(-1);
 if(p.key==='orders'&&first?.output==='ground'&&['mag','chi'].includes(last.output)){
   const magnet=last.output==='mag',name=magnet?'磁化曲線':'磁化率',feature=magnet?'磁化曲線':'磁化率の温度依存性';
   return ['エネルギーで絞った秩序の候補を、どうやって実験で見分けますか？',
     '候補ごとに'+feature+'を計算し、同じ条件での測定結果と比べます',
     name+'に異常が出るか確かめます','エネルギーが交わったところで二つの秩序が共存すると判断します',
     '候補によって応答がどう違うかまで示すと、最初の図と'+name+'がつながるね。'];
 }
 if(new Set(shown.map(d=>d.output)).size>1)return ['同じ模型で異なる物理量を計算すると、何を確かめられますか？',
   '共通の仮定とパラメータで、複数の観測結果を同時に説明できるか調べられます',
   'それぞれの量で変化が目立つところを探せます','物理量ごとに模型を調整すれば、同じ説明が成り立つと分かります',
   '一つの模型から別の予測を引き出して、実験で検証できるね。'];
 return ['同じ模型で得た結果が、計算条件に左右されないかどう確かめますか？',
   '条件を一つずつ変えて、結論が保たれる範囲を調べます','計算の刻みを一度だけ細かくします','予想に一番近い値を採用します',
   'どの仮定を固定して何を変えたかまで伝わったね。'];
}
function openingQuestion(m,p,e){
 const theory=p.kind==='theory';
 if(unseenTransition(p,e.focus))return venueQuestion(p,false,e.focus);
 if(e.opening==='first'&&theory){
   const question=theoryOpeningQuestion(p,e);
   if(question)return question;
 }
 const runs=e.opening==='first'&&openingRuns(m,p,e);
 if(runs==='precision'){
   const thermal=['ac','mag','resist'].includes(e.focus.mode)&&!e.focus.sweepKind;
   return ['同じ条件で測定精度を変えたのはなぜですか？',
     thermal?'見かけの転移幅が温度の刻みで決まっていないか確かめました':'測定精度を変えても、注目した特徴が残るか確かめました',
     '測定点の多い図のほうが見やすいと思ったからです','精度を変えれば系統誤差も消えるからです',
     '何を見分けるために精度を変えたのか、二枚の図で伝わったね。'];
 }
 if(runs==='repeat')return ['同じ条件で測り直したのはなぜですか？',
   '二回の測定のばらつきを見て、同じ特徴が再現するか確かめました','二回の平均を取りたかったからです',
   '同じ結果が二回出れば系統誤差を除けるからです','再現性を確かめることと、系統誤差の検討は別なんだね。'];
 if(runs==='single'){
   if(p.kind==='arpes'&&p.figs[e.openingIndex].derived==='edc'&&!e.focus.derived)
     return ['角度ごとのスペクトルから、どうやって分散を読み取りましたか？',
       '角度を波数に換算し、隣り合う波数で同じバンドのピークを追いました',
       '各角度で一番強いピークを順につなぎました','すべての角度で平均してピーク位置を求めました',
       '途中で山の強さが入れ替わることもあるね。隣のスペクトルまで見て線を追うのが大切だよ。'];
   return ['同じ測定から作った二枚の図で、解析の確かさをどう確かめますか？',
     '元の測定値に戻り、解析の条件を変えても特徴が残るか調べます',
     '二枚を同じ大きさに拡大して見比べます','二枚の図を別々の測定結果として数えます',
     '元のデータが同じなら、別の解析を試すことと測り直すことは区別したいね。'];
 }
 if(e.opening==='first')return [
   theory?'最初の計算を見た時点で、次に何を確かめるか、どう決めましたか？':'その時点で、次の測定をどう決めましたか？',
   theory?'模型ごとに予測が分かれ、実験で比べられる量を選びました':'二つの解釈で予想が分かれる条件を選びました',
   theory?'同じ計算をもっと細かい刻みで試しました':'まず同じ条件で精度を上げることにしました',
   '最初の予想に合う結果が出そうなところを選びました',
   '最初の図があると、次に何を見分けたかったのかが伝わるね。'];
 if(theory&&e.focus.overlay?.expId!=null)return ['計算と実験を重ねたこの図で、結論の決め手はどの点ですか？',
   '予測が分かれる領域で、実験との差を誤差と比べた点です','実験点の多いところの傾向を見ました','線と点がいちばん近いところだけを見ました',
   '予測のどこを試したかが分かると、一致もずれも議論できるね。'];
 return ['この図で、結論の決め手はどの点ですか？',
   theory?'仮定を変えたときに予測が分かれる箇所です':'他の解釈では説明できない差が誤差を超える箇所です',
   '変化がいちばん大きく見えるところです','予想に最も近い一点を選びました',
   '他の説明と見分けられる箇所を示すと、図を読む手がかりになるね。'];
}
function talkQuestion(m,p,e){
 if(e.invited&&e.opening)return openingQuestion(m,p,e);
 const trial=trialQuestion(p,e);
 if(trial)return trial;
 const history=m.meetings.recentQuestions||[],focus=e.focus||p.slideFocus||slideFocus(p,p.figs[0]);
 const first=venueQuestion(p,false,focus),second=venueQuestion(p,true,focus);
 if(unseenTransition(p,focus))return history.lastIndexOf(first[0])<=history.lastIndexOf(second[0])?first:second;
 const audience=(!e.invited&&e.international&&reproduce(e,focus,history))||audienceQuestion(e,focus,p);
 const special=e.invited||e.international||e.summer;
 if(p.kind==='theory'){
   const pool=[focus.overlay?.expId!=null&&first,special&&audience,first,second,!special&&audience,
     ['未知のパラメータはどう決めましたか？','既知の量で決め、別の量で検証しました','計算しやすい範囲を選びました','図ごとに最も合う値を採用しました','合わせる量と予言する量は分けよう。'],
     ['単位系の違う計算を実験と照合するには？','エネルギーの尺度を固定し物理単位に戻します','両方とも最大値で割ります','横軸の範囲だけそろえます','物理単位での大きさも重要な予言だね。']
   ].filter(Boolean);
   return pool.reduce((best,q)=>history.lastIndexOf(q[0])<history.lastIndexOf(best[0])?q:best);
 }
 const callback=returnQuestion(p,e);
 if(callback&&!history.slice(-2).includes(callback[0]))return callback;
 const pool=[focus.overlay&&focus.comparison&&first,special&&audience,first,second,
   ...(focus.sweepKind||focus.shielding?[]:measurementQuestions[focus.mode]||[]),!special&&audience,...discussionQuestions].filter(Boolean);
 // Pick the first unseen prompt, then the least recently asked. This is
 // deterministic so that rehearsing or reloading cannot reroll a question.
 return pool.reduce((best,q)=>history.lastIndexOf(q[0])<history.lastIndexOf(best[0])?q:best);
}
// A save can already be showing an old comparison question. Keep the
// shuffled scores and the queued reply IDs when updating that question.
function restoreVenueQuestion(m,e){
 const {quiz,recentQuestions}=m.meetings,p=m.projects[e.project];
 if(!p||quiz?.day!==m.w||quiz.defense||quiz.vals?.length!==3)return;
 const q=m.queue.find(q=>q.title===e.name+'　質疑応答'&&q.choices?.length===3&&q.choices.every((c,i)=>c.id==='event:answer:'+i));
 if(!q)return;
 const recorded=recentQuestions?.at(-1)===q.text;
 if(recorded)recentQuestions.pop();
 const [ask,full,half,zero,note]=talkQuestion(m,p,e);
 if(recorded)recentQuestions.push(ask);
 q.text=ask;
 const answers={10:full,5:half,0:zero};
 q.choices.forEach((c,i)=>c.label=answers[quiz.vals[i]]);
 Object.assign(quiz,{full,note});
}
function quiz(s,defense,e=null){
 const m=s.m,t=m.thesis,p=m.projects[defense?(defenseLead(m)?.project??t.project):e.project],index=defense?t.answers.length:0;
 const [ask,full,half,zero,note]=defense?defenseQuestion(p,defenseFocus(m,t.evidence??=evidence(s,t.project)),index===1,t):talkQuestion(m,p,e),opts=[full,half,zero];
 if(!defense)m.meetings.recentQuestions=[...(m.meetings.recentQuestions||[]).slice(-15),ask];
 const quiz={defense,day:m.w,vals:[10,5,0],note,full};
 if(!defense&&trialQuestion(p,e))quiz.reading=true;
 for(let i=2;i>0;i--){
  const j=MX.int(s,0,i);
  [opts[i],opts[j]]=[opts[j],opts[i]];
  [quiz.vals[i],quiz.vals[j]]=[quiz.vals[j],quiz.vals[i]];
 }
 m.meetings.quiz=quiz;
 if(defense)showBackup(s,index);
 MX.ask(s,defense?'審査員':'会場の研究者',ask,opts.map((x,i)=>C('answer:'+i,x)),'classroom',defense?'修論発表　質疑 '+(index+1)+'/2':e.name+'　質疑応答');
}
// A question belongs to the actual slide, even when the student is now
// working on a different project. Keep only data/figure indices in the save.
function paired(a,b,axis){
 if(!a||!b||!b.analyzed)return false;
 if(axis==='sample'&&!MScience.samePrecision(a,b))return false;
 if(a.sweep43||b.sweep43)return axis==='temperature'&&a.sweep43&&b.sweep43&&a.sweepKind===b.sweepKind&&a.temperature!==b.temperature;
 if(axis==='property')return ['resist','mag'].includes(b.mode);
 if(axis==='mode'&&(a.crystal44||b.crystal44))return MScience.crystalPair(a,b);
 if(axis==='direction'||axis==='temperature'){
   const [,u,t]=MScience.conditionKey(a).split('|'),[,v,r]=MScience.conditionKey(b).split('|');
   return b.mode==='arpes'&&u&&v&&t&&r&&(axis==='direction'?u!==v&&r===t:u===v&&r!==t);
 }
 if(axis==='fixedRange'){
   if(!!a.fixedRange===!!b.fixedRange)return false;
 }else if(a[axis]===b[axis]||a[axis]==null||b[axis]==null||b.mode==='xrd')return false;
 return MScience.conditionKey(a)===MScience.conditionKey({...b,[axis]:a[axis]});
}
// The lowest field selectable for magnetometry is absent from the
// resistance menu. A proposed control must be executable in the same notebook.
function probeAvailable(p,d,axis){
 return MScience.experimentOptions(p).some(c=>paired(d,{...c,fine:!!d.fine,analyzed:true},axis));
}
function sampleQuestion(d){
 return MScience.fieldLabel(d.field)+'・'+(d.fine?'高精度':'標準精度')+'のまま試料を替えて、磁化の変化が再現するか調べる。';
}
function fieldQuestion(d,mode=d.mode==='mag'?'磁化':'電気抵抗'){
 return (d.sample?'試料'+d.sample+'の':'')+mode+'を、'+MScience.fieldLabel(d.field)+'とは別の磁場で測る。';
}
// Ask about the control actually chosen for the notebook, including when
// the slide already compares two cuts at one temperature.
function beamDiscussion(p,next){
 if(!next)return '測った範囲で、バンドの位置と強度の変化はどう見分けたの？';
 const [,dir,t]=MScience.conditionKey(p.data[next.base]).split('|');
 return next.axis==='temperature'?
   dir+'方向のまま、'+t+' Kから温度を変えたら、このバンドはどう見えると思う？':
   t+' Kのまま、'+dir+'から測定方向を変えたら、このバンドはどう見えると思う？';
}
function followUp(s,p,e){
 const m=s.m,focus=e.focus,d=leadDatum(p,focus);
 if(!d||focus.mode==='phase'||p.origin==='b4'&&m.lab!=='home')return;
 const rate=d.mode==='t1'&&!focus.fit;
 const rows=[];
 const add=(axis,plan)=>rows.push({axis,plan});
 if(d.sweep43){
   add('temperature',d.temperature+' Kから温度を変えて、同じ測定を比べる。');
 }else if(d.mode==='arpes'){
   if(!beamAhead(s))return;
   const [,dir,t]=MScience.conditionKey(d).split('|');
   if(!beamDirections.includes(dir)||!beamTemps.includes(+t))return;
   add('direction',t+' Kのまま、'+dir+'と別の方向で分散を比べる。');
   add('temperature',dir+'方向のまま、'+t+' Kから温度を変えて測る。');
 }else if(d.mode==='xrd'){
   add('property','回折で確認した結晶を使い、抵抗か磁化の温度変化を調べる。');
 }else if(p.key==='synth'){
   if(d.crystal44&&d.sample==='A')add('mode','同じ結晶で'+(d.mode==='mag'?'電気抵抗':'磁化')+'も測ってみる。');
 }else{
   if(!Number.isFinite(d.field))return;
   const mode={resist:'電気抵抗',mag:'磁化',ac:'交流磁化率',spectrum:'NMRスペクトル',t1:focus.fit?'磁化回復曲線':'緩和率'}[d.mode];
   if(!mode)return;
   const field=MScience.fieldLabel(d.field);
   const hold=(d.sample?'試料'+d.sample+'、':'')+field;
   if(Number.isFinite(d.strain)&&p.key==='piezo')add('strain',hold+'で、歪みを'+d.strain+'%から変えて転移温度を比べる。');
   if(Number.isFinite(d.pressure)&&p.key==='pressure'&&probeAvailable(p,d,'pressure'))
     add('pressure',hold+'で、圧力を'+d.pressure+' GPaから変えて転移の有無を調べる。');
   if(Number.isFinite(d.currentMA)&&p.key==='current')add('currentMA',hold+'で、電流を'+d.currentMA+' mAから変えて'+mode+'を比べる。');
   if(p.rangeTest)add('fixedRange',hold+'で、記録レンジを'+(d.fixedRange?'自動':'固定')+'にして段差を見比べる。');
   const dual=['metal','magnet'].includes(p.key);
   // Keep the hallway note consistent with the low-field suggestion.
   const fieldFirst=dual&&d.noTransition&&d.field>0&&probeAvailable(p,d,'field');
   if(fieldFirst)add('field',fieldQuestion(d));
   if(d.mode==='mag'&&d.sample&&probeAvailable(p,d,'sample'))add('sample',sampleQuestion(d));
   if(dual&&probeAvailable(p,d,'mode'))add('mode',hold+'で、'+(d.mode==='mag'?'電気抵抗':'磁化')+'も測ってみる。');
   if(dual){
     if(!fieldFirst&&probeAvailable(p,d,'field'))add('field',fieldQuestion(d));
   }else if(p.key!=='pressure')add('field',fieldQuestion(d,mode)+(p.rangeTest?'記録レンジは'+(d.fixedRange?'固定':'自動')+'のまま。':''));
 }
 const plan=rows.find(r=>!p.data.some(b=>paired(d,b,r.axis))&&
   m.w+(rate?4:p.kind==='nmr'?3:2)-Number(p.kind==='nmr'&&!p.pending&&
     MScience.retryRuns(p).some(b=>paired(d,{...b,analyzed:true},r.axis)))<=MX.limit(m));
 return plan&&{...plan,base:p.data.indexOf(d),event:e.name,w:m.w,from:p.figs.length,
   ...(focus.derived?{quantity:focus.derived}:{}),...(rate?{rate:true}:{})};
}
function rememberQuestion(s,p,e,talk){
 const task=p.nextExperiment,m=s.m;
 if(task?.done&&!task.reported){
   const f=p.figs[task.figure],d=p.data[f?.data];
   if(!d||!e.results?.includes(JSON.stringify(resultKey(p,f))))return;
   task.reported=true;
   talk.followed=task.event+'の質問から「'+f.title+'」を追加';
   MX.say(s,'me','「'+task.event+'でいただいた質問をきっかけに、こちらも調べました」。あのときノートに残した問いに、今日は自分の図で答えられた。','classroom','前の発表の続き').figure={project:e.project,index:task.figure};
 }
 if(task&&!task.done||talk.repeat)return;
 const next=followUp(s,p,e);
 if(!next)return;
 p.nextExperiment=next;
 talk.plan=next.plan;
 return next;
}
function followUpPanel(p,a,index){
 if(!a.quantity||index<0||p.figs[index]?.data==null)return index;
 const match=p.figs.findIndex((f,i)=>i>=a.from&&f.data===p.figs[index].data&&!f.phase&&
   f.derived===a.quantity&&!(f.beam44&&f.derived));
 return match<0?index:match;
}
function followUpFigure(p,a){
 const index=p.figs.findIndex((f,i)=>i>=a.from&&!f.phase&&!(f.beam44&&f.derived)&&
   (!a.rate||globalThis.MPaper?.observable(f)!=='t1fit')&&paired(p.data[a.base],p.data[f.data],a.axis));
 return followUpPanel(p,a,index);
}
function sharedTemperatureRange(a,b){
 if(!a.thermal43||!b.thermal43||MScience.samePrecision(a,b))return '';
 const low=Math.max(a.points?.[0]?.[0],b.points?.[0]?.[0]);
 const high=Math.min(a.points?.at(-1)?.[0],b.points?.at(-1)?.[0]);
 return low<high?'　測定精度が違うから、両方で測った'+low+'〜'+high+' Kの範囲で比べよう。':'';
}
function checkFollowUp(s){
 const m=s.m;
 for(const [project,p] of m.projects.entries()){
   const a=p.nextExperiment;
   if(!a||a.done||a.w>=m.w||!p.data[a.base])continue;
   const index=followUpFigure(p,a);
   if(index<0)continue;
   a.done=m.w;a.figure=index;
   const f=p.figs[index],talk=m.talks.find(t=>t.w===a.w&&t.project===project);
   if(talk)talk.outcome=f.title;
   const range=a.axis==='field'?sharedTemperatureRange(p.data[a.base],p.data[f.data]):'';
   MX.say(s,'me',a.event+'のとき、余白に書いたメモを見つけた。「'+a.plan+'」……これだ。'+range+'今度はこの図を持っていこう。','lab','会場で生まれた問いに答える').figure={project,index};
 }
}
// Poster feedback comes from a student in another lab. The original
// cohort graduates after D3, so use a younger student on extended runs.
function summerPeer(s){
 const peers=s.m.lab==='macro'?['maeno','hB0']:['mC0','mB0'];
 return peers.find(id=>/^[MD]\d$/.test(MSocial.person(s,id)?.year))||'他の研究室の院生';
}
// Follow the summer poster's notebook even if the player has moved on.
// The two scans have to exist, but preparing a publication figure is optional.
function posterScan(note,d){
 return ['resist','mag'].includes(d.mode)&&d.sample===note.sample&&d.field===note.field&&
   !d.outside&&!d.noTransition&&d.points?.length&&Number.isFinite(d.tc);
}
function posterComparison(p,indices,talk){
 const includes=ids=>indices.every(i=>ids?.includes(i));
 if(p.checked&&includes(p.checkData))return p.checkedWeek>talk.w?'new':'existing';
 // A conclusion key starts with the two data indices and may end in a
 // separate supporting measurement. Only the two plotted scans count.
 const i=p.arguments?.findIndex(a=>includes(a.key?.split('/').slice(0,2).map(Number)));
 if(i>=0)return i>=talk.posterAdvice.argumentsAtPoster?'new':'existing';
 return p.figs.some(f=>f.discovery?.axis==='mode'&&includes(f.discovery.indices))?'existing':'';
}
const posterVenues=['秋の物理学会','秋の研究会','春の物理学会','春の研究会'];
function posterMeetings(m,after){
 return m.meetings.list.filter(x=>x.day>after&&posterVenues.includes(x.name)&&
   (booked(x)||x.status==='open'&&x.invite>=m.w));
}
function posterNote(talk){
 const n=talk.posterAdvice;
 if(!n)return '';
 const label='\n　前野くんの提案　試料'+n.sample+'・'+n.field+' Tで抵抗と磁化を比べる。';
 if(!n.result)return label+(n.greeted||n.closed?'　挨拶のみ・未報告':'');
 const d=MX.cal[n.reported];
 const when=d&&d.y!==talk.y?MX.date(n.reported):d?.month===3?'春':'秋';
 return label+'　'+when+'に報告　'+n.result;
}
function posterReunion(s,reply){
 const m=s.m,e=m.meetings.list.find(x=>x.day===m.w);
 if(!posterVenues.includes(e?.name)||!['done','listened'].includes(e.status))return;
 // A greeting carries the same notebook through missed meetings and promotion.
 const talk=m.talks.find(t=>{
   const n=t.posterAdvice;
   if(!n||n.result||t.w>=m.w||t.posterPeer!=='maeno'||m.projects[t.project]?.key!=='metal')return false;
   return n.greeted||n.closed||t.y===m.y&&e.name.startsWith('秋');
 });
 const note=talk?.posterAdvice,p=m.projects[talk?.project];
 // In older saves a greeting also set closed, but never recorded a result.
 if(!note||note.greeted===m.w)return;
 const deferred=!!(note.greeted||note.closed);
 const indices=['resist','mag'].map(mode=>{
   const match=d=>d.mode===mode&&d.w<m.w&&posterScan(note,d);
   const latest=p.data.findLastIndex(match);
   if(latest<0||p.data[latest].w>talk.w)return latest;
   const analyzed=p.data.findLastIndex((d,i)=>match(d)&&d.analyzed&&note.pending?.includes(i));
   return analyzed>=0?analyzed:latest;
 });
 if(indices.includes(-1))return;
 const measured=indices.some(i=>p.data[i].w>talk.w);
 const analyzed=indices.some(i=>p.data[i].analyzed&&note.pending?.includes(i));
 const compared=posterComparison(p,indices,talk);
 const firstPair=!measured&&!analyzed&&!compared&&indices.every(i=>p.data[i].analyzed);
 if(!measured&&!analyzed&&!firstPair&&compared!=='new')return;
 const title='試料'+note.sample+'・'+note.field+' Tの抵抗と磁化';
 const [next,later]=posterMeetings(m,m.w);
 const opportunity=next?'次は'+MX.date(next.day)+'の'+next.name+'で話せます。'+(later?'':'今の予定では次が最後です。'):
   m.y===2&&m.career.route==='phd'&&!m.thesis.failed?'修士課程では今回が最後です。博士課程に進めば、春の研究会で話せます。':
   continuing(m)?'今年度は今回が最後です。来年度も在学すれば、春の研究会で話せます。':
   '前野くんに報告できるのは今回が最後です。';
 if(!reply)return MX.ask(s,'me',deferred?'前野くんだ。この前は挨拶だけだったけど、今日はノートを見せてみようかな。':'前野くんだ。夏の学校で一緒に考えた測定、ノートを見せに行こうかな。',[
   C('poster:show',firstPair?'二つの図を並べて一緒に比べる':'測定結果を見せる',title),
   C('poster:pass','今日は挨拶だけにする',opportunity)
 ],'classroom','夏の学校の続き');
 if(reply==='pass'){
   note.greeted=m.w;
   return MX.say(s,talk.posterPeer,next?'あ、久しぶり！　次に会ったとき、夏の続きも聞かせてね。':'あ、久しぶり！　会えてよかったよ。','classroom');
 }
 if(reply!=='show')return;
 note.closed=true;
 note.reported=m.w;
 const [r,h]=indices.map(i=>p.data[i].tc.toFixed(2));
 note.result='抵抗 '+r+' K、磁化 '+h+' K';
 const intro=note.greeted&&indices.some(i=>p.data[i].w>note.greeted)?'前に会ってから、もう一度測ってきたよ。':
   measured?'こないだ言ってた'+note.field+' T、測ってきたよ。':
   analyzed?'実はもう測ってあったんだ。あれから解析してみたよ。':
   compared?'あれから二つの図を並べて比べてみたよ。':'ちょうど両方の図があるんだ。一緒に比べてみようよ。';
 MX.say(s,'me',intro+'これが'+title+'だよ。','classroom','夏の学校の続き');
 const q=MX.say(s,talk.posterPeer,r===h?
   'おっ、半分まで変化する温度がどっちも'+r+' K！　転移温度がそろったね。磁場を変えても一緒に動くかな？':
   '半分まで変化するのは、抵抗が'+r+' Kで磁化が'+h+' Kか。少しずれたね。温度の刻みを細かくしても、この差は残るかな？','classroom',title);
 q.comparison={project:talk.project,axis:'mode',indices,title};
}
function summerFeedback(q,score){
 if(q.full===summerUnresolved||q.full===summerFlat){
   if(score===10)return q.note;
   if(score===5)return q.full===summerUnresolved?'この印はどういう意味？　分裂幅がゼロだと考えていいのかな？':
     'どの範囲で変化が見えなかったのか、図を指しながら教えてくれる？';
   return '装置も気になるけど、まず横軸と縦軸の意味を教えてくれる？';
 }
 if(q.full===summerAxes){
   if(score===10)return 'あ、ここか！　軸の意味から教えてくれたから、どこが面白いのか分かったよ。';
   if(score===5)return 'なるほど、結論は分かったよ。どこを見たらそう言えるのか、この図を指しながら教えてくれる？';
   return '装置も気になるけど、まずこの図を読めるようになりたいな。横軸と縦軸はそれぞれ何？　どこに注目したらいい？';
 }
 return score===10?q.note:score===5?'なるほど。「'+q.full+'」ってところまで聞けると、もっとイメージしやすいな。':
   'ごめん、もう少し聞いてもいい？　例えば「'+q.full+'」っていうこと？';
}
// The visitor saw the submitted slide, not the last curve in the current notebook.
const theoryQuestions={
 ground:'二つの磁気構造のエネルギーが近いところ、相互作用の比をどこまで細かく振ってみた？',
 chi:'磁化率が山を作る温度と、長距離秩序が現れる温度はどうやって区別したらいい？',
 mag:'磁化の増え方が急になるあたり、スピンの向きはどう変わってるのかな？',
 sq:'構造因子のピーク、位置だけでなく強度の比でも磁気構造を絞り込めそう？',
 spin:'スピン励起のピーク、どの波数で測ると一番見つけやすいかな？',
 angular:'フェルミ面上でギャップが閉じる角度は、結晶のどの方向に対応するのかな？',
 gap:'フェルミ面上でギャップが最大になる向きは、結晶のどの軸に当たるの？',
 dosSC:'ゼロエネルギー付近の状態密度、少し散乱を入れたらどれくらい変わる？',
 heat:'電子比熱の低温の振る舞いを見分けるには、どこまで冷やせばよさそう？',
 knight:'ナイトシフトのうち、軌道の寄与はどうやって切り分けたの？',
 t1:'緩和率の低温でのべき乗、どの温度範囲なら信頼できるかな？',
 band:'バンドがフェルミ準位を横切る波数は、どの仮定にいちばん敏感なの？',
 dos:'状態密度の山、どのバンドから来ているか追えそう？',
 fs:'このフェルミ面の形、どの方向に切ると特徴がよく分かる？',
 berry:'ベリー曲率が大きいところ、どのバンドが近づいているのかな？',
 edge:'表面の信号とバルクの信号を見分けるには、実験で何を変えるといい？',
 nqr:'共鳴線の分裂が急に始まるところ、温めたときと冷やしたときで差は出そう？',
 cef:'結晶場準位の間隔って、磁場をかける方向でどのくらい変わる？',
 multi:'この多極子感受率を実験で追うなら、どの向きにひずみをかけるといい？',
 order:'秩序変数が立ち上がるところ、実験で一緒に変化しそうな量はある？',
 cp:'比熱の山の面積から、転移で失われるエントロピーをどこまで見積もれるかな？',
 stability:'エネルギーが最小になる格子体積は、計算手法を変えても同じかな？',
 tc:'最初に一つだけ合成するなら、どの置換量を選ぶ？　決め手が知りたいな。',
 spinchi:'スピン感受率が大きい波数は、フェルミ面のどことどこを結んでいるの？',
 tParam:'転移温度が最大になる U/t の近くを調べるなら、実験では何を変えるのがよさそう？',
 spinFS:'フェルミ面の反対側に移ると、スピンの向きはどうなる？',
 current:'電流を反転させたとき、磁化のどの成分が符号を変えるのかな？',
 angularM:'応答がゼロになる角度は、結晶の対称性だけからでも決まるの？',
 shiftJ:'共鳴線のずれが電流に比例することは、どの範囲まで確認したの？',
 internal:'電流が作る磁場と、予想している内部磁場はどう区別できそう？',
 edc:'このピーク、測定する波数を変えたらどちらに動くの？',
 spectral:'スペクトルの幅、装置の分解能を入れても違いが見えるかな？',
 dynamic:'中性子散乱のピークは、超伝導転移をまたぐとどう変わると予想してる？',
 excitation:'低い方の励起を見分けるには、どれくらいのエネルギー分解能が必要かな？',
 bandP:'バンド幅が最小になる圧力で、フェルミ準位の状態密度はどうなるかな？',
 fsP:'フェルミ面の断面積が最大になる圧力は、状態密度のピークと合っているかな？',
 dosP:'圧力で状態密度が増えたところ、電子比熱も大きくなるかな？',
 pt:'この相図で、反強磁性と超伝導が重なる圧力域をどんな実験で調べたい？',
 magP:'磁気秩序が消える圧力と、超伝導が現れる圧力はどれくらい近いの？',
 tcP:'超伝導が現れる圧力の範囲、次の実験ではどこを細かく測るといい？',
 tcX:'転移温度が組成に敏感なところ、試料のむらがどのくらい効きそう？',
 ht:'磁場と温度の相図、相境界のどこを測れば模型の違いが出そう？',
 exchange:'相互作用の比を変えると、相境界の磁場はどっちに動くのかな？',
 texture:'このスピンの並び方を実験で確かめるなら、どの反射を探すといい？',
 upperCritical:'ゼロ磁場での転移温度と低温での上部臨界磁場は、どうやって見積もったの？',
 afsc:'反強磁性と超伝導が同じ場所で起きているか、どんな測定で確かめたい？',
 scPhase:'超伝導相図の低温側、どの仮定が臨界磁場の値にいちばん効くの？',
 gap3d:'このギャップの形なら、どの方向に磁場を回すと違いが出そう？',
 topPhase:'相の境目でギャップが閉じることは、どうやって確かめたの？',
 arc:'このフェルミアークの端は、バルクのどの状態につながるの？',
 index:'Z₂指数が変わるところ、表面の状態はどう変化するのかな？',
 quadrupole:'この四極子の並び方なら、結晶のどの対称性が破れているの？',
 efg:'電場勾配が変化するなら、どの核の共鳴線に注目するといい？'
};
function theoryDiscussion(p,focus){
 const data=leadDatum(p,focus);
 const exp=p.experiments?.[focus.overlay?.expId];
 if(exp?.recheck)return MTheory.venue(p,false,focus)[0];
 if(p.key==='orders'&&TheoryData.supportingResult(exp)){
   return {spin:'励起の山の位置は近いのに、強度が違うのはなぜだろう？　規格化はどうした？',
     mag:'磁化の段差を説明できる構造は、回折で見えた周期とも両立するかな？',
     chi:'磁化率に山が出る温度は近いね。回折ピークの波数が予想と違うのはなぜだろう？'}[exp.output];
 }
 if(TheoryData.supportingResult(exp))return exp.output==='heat'?'比熱で転移は見えたね。節の有無を調べるには、ほかに何を測る？':
   '磁化率や比熱だけでは秩序を決められないね。NQRの分裂を見分けるには、何を工夫する？';
 if(exp&&!exp.ok)return exp.output==='edge'?'この分散が表面由来か確かめるには、次は光のエネルギーを変えてみる？':
   '今回の実験で確かめきれなかった予測、どの条件ならもっとはっきり見えるかな？';
 if(p.key==='multipole'&&data?.output==='chi')return '磁化率に異常が見えなくても、四極子の秩序を確かめられる測定はあるかな？';
 if(p.key==='photo'&&data?.output==='angular')return 'ギャップが等方的か確かめるには、フェルミ面に沿ってどのくらい細かく測る？';
 if(p.key==='pressSC'&&data?.output==='gap')return '転移温度が最も高い圧力では、フェルミ面上のどこに小さなギャップがあるかな？';
 return theoryQuestions[data?.output||exp?.output]||'この計算でいちばん確かめたい予測は、実験でどう見分けたらいいかな？';
}
// Use the two recorded answers and the submitted thesis. For older saves
// recover delivery by subtraction, never from the player's later abilities.
function defenseMark(t,delivery){
 const e=t.evidence;
 if(!e||t.answers?.length!==2||!Number.isFinite(t.slides))return;
 const slides=Math.min(4,Math.floor(t.slides*4/10));
 const [first,second]=t.answers.map(v=>v*3/5);
 const {support,quality,discussion}=e;
 const subtotal=slides+first+second+support+quality+discussion;
 delivery??=t.score-subtotal;
 if(!Number.isInteger(subtotal)||!Number.isInteger(delivery)||delivery<0||delivery>4)return;
 return {support,quality,discussion,slides,delivery,first,second,total:subtotal+delivery};
}
function answer(s,i){
 const m=s.m,q=m.meetings.quiz,t=m.thesis;
 if(!q||q.day!==m.w||q.vals[i]==null)return;
 const score=q.vals[i];m.meetings.quiz=null;
 const e=q.defense?null:m.meetings.list.find(x=>x.day===m.w);
 const peer=e?.summer?summerPeer(s):null;
 const response=peer?summerFeedback(q,score):score===10?q.note:score===5?'そこまで考えられたなら、あと一歩。「'+q.full+'」まで言えると、ぐっと具体的になるよ。':'その答えだと根拠が伝わりにくいね。「'+q.full+'」と説明してみよう。';
 // The supervisor does not coach the student from the audience mid-defense.
 if(q.defense)MX.say(s,'me',score===10?'よし、ここは自分の言葉で説明できた。'+(t.answers.length?'最後までちゃんと声が届いたかな。':'次の質問も落ち着いて聞こう。'):score===5?'……「'+q.full+'」って、そこまで言えばよかった。':'うまく答えられなかった。あとで実験ノートに戻って、もう一度考えよう。','classroom','質疑の振り返り');
 else MX.say(s,peer||'prof',response,'classroom',peer?'質疑の振り返り　他の研究室の院生と':'質疑の振り返り');
 if(q.defense){
   t.answers.push(score);
   if(t.answers.length<2){quiz(s,true);return;}
   t.evidence??=evidence(s,t.project);
   // Public speaking experience and rehearsing this particular argument
   // each contribute to delivery. Practice never gates graduation.
   const delivery=Math.floor(2*Math.min(s.stats.talk,120)/120)+(t.rehearsed?2:0);
   t.defenseMark=defenseMark(t,delivery);
   t.score=t.defenseMark.total;
   t.presented=true;
   MX.say(s,'','マイクを置いて、一礼した。顔を上げたら、後ろの席で研究室のみんなが拍手してくれていた。肩の力が、すっと抜けた。','classroom','修論発表を終えた');
   MX.achieve(s,'masters-defense');
   if(t.score===40)MX.achieve(s,'masters-perfect');
   MLife.exemption(s);
 }else{
   if(!e||e.status!=='present'||skipExpired(s,e,e))return;
   const p=m.projects[e.project];
   const speaking=Math.min(10,s.stats.talk/15),delivery=Math.floor(speaking);
   const theme=MScience.themeEvidence(p,null,e.results??p.slideResults??slideResults(p));
   const shown=e.slides+delivery+score;
   const ceiling=theme&&!theme.axis?23:theme?.partial?27:30;
   const rating=Math.min(shown,ceiling);
   const content=Math.min(researchStrength(e.results),theme&&!theme.axis?1:theme?.partial?2:4);
   // Rehearsing a familiar deck still builds confidence, but a new prize
   // requires new results. Re-analysis can earn talk credit, not a second
   // prize for the same set of measurements.
   const repeat=alreadyPresented(m,e)||priorPrize(m,e.project,e.results,e.international);
   // At 150 speaking skill a perfect deck and answer can reach 30.
   // Only a full research score then reaches the 70% ceiling.
   // Keep the report in whole points, but let each increment of speaking
   // skill help eligible talks, without overriding the research ceiling.
   const precise=Math.min(ceiling,e.slides+speaking+score);
   // Smaller meetings reward a clear first result in the master's years.
   // Large conferences and all doctoral talks keep their original rubric.
   const student=!m.doc&&!e.invited&&!e.international&&(e.summer||e.name==='春の研究会'||e.name==='秋の研究会');
   const cutoff=student?(e.summer?10:12):24;
   const chance=student?Math.min(.70,.22+.035*(precise-cutoff)+.08*(content-1)):
     .70*Math.max(0,precise-22)/8*content/4;
   const award=!e.invited&&(!theme||theme.axis)&&rating>=cutoff&&content>=(student?1:2)&&!repeat&&MX.roll(s)<chance?(e.international?'若手研究奨励賞':e.summer?'ポスター賞':'学生優秀発表賞'):'';
   e.status='done';
   const talk={title:e.title,name:e.name,y:m.y,w:m.w,international:e.international,invited:!!e.invited,award,score:rating,delivery,content,
      lead:e.focus?.title,figMarks:e.figMarks,
      project:e.project,mode:e.focus?.mode,results:e.results??p.slideResults??slideResults(p)};
   if(q.reading&&p.literature?.trial){
     p.literature.trial.reported=m.w;
     talk.readingSubject=p.literature.trial.subject;
   }
   if(peer)talk.posterPeer=peer;
   m.talks.push(talk);
   if(!creditedTalks(m).includes(talk)){
     talk.repeat=true;
     if(!e.invited&&!m.meetings.repeatDiscussed){
       m.meetings.repeatDiscussed=true;
       MX.say(s,peer||'prof',peer?'さっきの質問、次の実験のヒントになりそうだね。新しい図ができたら、今日のと並べて見せてほしいな。':'前よりずっと説明が分かりやすくなったね。次に発表するときは、新しい図を足すか、今日の質問を手がかりに解析を深めて、資料も更新してみよう。','classroom','次の発表に向けて');
     }
   }
   const next=rememberQuestion(s,p,e,talk);
   if(e.invited){
     if(e.international){
       MX.say(s,'me','質疑が終わっても、前の列に人が残っている。英語で説明し直すうちに、こっちにも次に測りたいものが見えてきた。','classroom','招待講演を終えて');
       MX.achieve(s,'doctor-invited-international');
     }else{
       const first=!m.talks.some(t=>t!==talk&&t.invited&&!t.international);
       MX.say(s,'',first?'最前列の学生が「迷ったときの話、聞けてよかったです」と声をかけてくれた。あの頃の自分なら、同じことを言ったかな。':'「あのあと、私も測り直してみたんです」。前に会った学生が、自分の図を見せに来てくれた。','classroom','招待講演を終えて');
       MX.achieve(s,'doctor-invited');
     }
   }else if(!repeat&&theme?.tip&&p.lastThemeAdvice!==theme.tip&&!unseenTransition(p,e.focus||p.slideFocus)){
     p.lastThemeAdvice=theme.tip;
     let tip=theme.tip;
     if(peer==='maeno'&&p.key==='metal'){
       const sample=leadDatum(p,e.focus||p.slideFocus)?.sample||'A';
       const note=talk.posterAdvice={sample,field:.5,argumentsAtPoster:p.arguments?.length||0};
       note.pending=p.data.flatMap((d,i)=>!d.analyzed&&posterScan(note,d)?[i]:[]);
       tip=tip.replace('同じ試料に','試料'+sample+'に');
     }
     MX.say(s,peer||'prof',(peer?'この図を見てたら、もう一つ比べてみたくなったんだけど、どうかな？　':'今日の図を出発点に、次は何を切り分けられるかな。')+tip,'classroom','次の発表に向けて');
   }else if(!repeat&&rating>=24&&content<2&&!p.evidenceAdvice){
     p.evidenceAdvice=true;
     MX.say(s,peer||'prof',peer?'条件を一つだけ変えたら、この図のどこが変わるんだろう。二枚並べて見てみたいな。':'説明はよく伝わってたよ。次は、条件を一つだけ変えた図を並べてみようか。どこまで言えるか、聞く人も一緒に考えられるよ。','classroom','次の発表に向けて');
   }
   MX.gain(s,'talk',4);MX.gain(s,'read',2);
   // Post-talk conversations use the actual project and a visitor from a
   // different laboratory. A good M2 presenter can meet the visitor again.
   const guest=(m.meetings.discussed?{theory:'beamProf',home:'beamProf',macro:'homeProf',beam:'macroProf'}:{theory:'homeProf',home:'macroProf',macro:'beamProf',beam:'mAssoc'})[m.lab];
   const impressed=m.y===2&&!m.meetings.mistaken&&rating>=22;
   // Summer school leaves the visiting faculty encounters for a later meeting.
   if(!peer&&(!m.meetings.discussed||impressed)){
     const focus=e.focus||p.slideFocus||slideFocus(p,p.figs.find(f=>e.title?.endsWith(f.title)));
     const theory=p.kind==='theory';
     const unseen=unseenTransition(p,focus);
     const line=theory?theoryDiscussion(p,focus):unseen?
       '転移が見えなかった条件だけど、次は'+(p.key==='pressure'?'圧力を変えてみる？':(focus.field??leadDatum(p,focus)?.field)>0?'低磁場にする？':'検出感度を上げてみる？')+'　それとも、もっと冷やしてみる？':
       ({piezo:'引っ張ったときと縮めたとき、磁化の変化はどこまで同じに見える？',current:'電流で試料が温まるとしたら、どの結果を使って見分ける？',splitting:'分裂を見分けられるかどうか、線の幅も効くよね。'})[focus.sweepKind]||{
       arpes:focus.mode==='arpes'&&beamDiscussion(p,next),
       t1:'回復曲線、短い時間のところまで取れた？　うちでも測り始めの信号を拾うのに苦労してね。',
       mag:'磁化の変化、ほかの結晶でも同じ温度に出るのかな？',
       phase:'その相図、転移の幅も一緒に載せてみない？　点と点の間が気になってね。',
       ac:'この異常、磁場を強くしたらどっちへ動く？　うちでも似た信号が出てね。',
       xrd:'きれいな回折図だね。狙った相だって分かったとき、真っ先に測りたくなったのは何？'
     }[focus.mode]||({
       piezo:'引っ張ったときと縮めたときで、転移の動き方はどうなるかな？',
       pressure:'超伝導が出る圧力の範囲、どこまで絞れそう？',
       current:'この共鳴線、同じ磁場で電流の向きを反対にしたらどうなるんやろ？'
     })[p.key]||(p.kind==='nmr'?'この共鳴線、磁場を変えたら、形はどう変わるかな？':'この折れ曲がり、磁場を変えたらどっちに動く？　うちでも似たデータが出てね。');
     const revisit=m.meetings.discussed;
     const prompt=revisit&&!theory&&!unseen&&!(focus.mode==='arpes'&&next)?'あの図、どの条件をそろえるのが一番大変やった？':line;
     MX.say(s,guest,(revisit?'発表、面白かったよ。':'さっきの発表のことで、ひとつ聞いてもいい？　')+prompt,'classroom','発表のあと、他の研究室の先生から');
     if(theory)MX.say(s,'',focus.overlay?.expId!=null?'図の実験点を指しながら、計算から言えることと、次の測定で確かめたいことを話し合った。':
       revisit?'先生が取り出したノートに、今度は自分の方から式を書き込んだ。近似を一つ外したらどうなるか、二人で考えてみた。':'手元の図を広げ、模型で何を仮定したかを説明した。先生が余白に描いてくれたのは、その予測を試す実験の案だった。','classroom','廊下で始まった議論');
     else MX.say(s,'',next?'手元の図を広げて話し込んだ。忘れないうちにプログラムの余白に書いておこう。「'+next.plan+'」':revisit?'測定条件を決めるまでの話をしたら、先生が身を乗り出した。「そこ、うちの学生も苦労してるんよ」':'手元の図を広げて、測った条件を一つずつ説明した。いつの間にか、プログラムの余白がメモで埋まっていた。','classroom','廊下で始まった議論');
     m.meetings.discussed=true;
     if(impressed){
       m.meetings.mistaken=true;
       if(guest==='homeProf')MX.say(s,guest,'卒研の頃からずいぶん頼もしくなったね。今の質問、自分で考えてきたからこその答えやったよ。','classroom','卒研の先生と再会');
       else MX.say(s,guest,'あれ、名札……まだM2なん？　ドクターやと思った。'+(theory?'そこまで自分で模型を考えてたんやね。':'そこまで自分で考えて測ってたんやね。'),'classroom','名札を二度見');
     }
   }else if(next)MX.say(s,'me','今日の質問、忘れたくないな。ノートに残そう。「'+next.plan+'」','classroom','次の実験のメモ');
   else if(!award&&!e.invited)MX.say(s,'',e.international?'ポスターを巻いていたら、さっきの人が戻ってきた。来週、文献を送ってくれるそうだ。':e.summer?'夕食の席で、昼に質問してくれた学生とまた会った。そこから、もう一度研究の話が始まった。':sceneLine(m,'event:venue',[
     '鞄を片づけていたら、廊下でもう一つ質問をもらった。図を広げて、しばらく立ち話をした。',
     '席に戻って、質問されたことをノートに書き留めた。次に試したいことがひとつ増えた。',
     '最初は震えていた声も、最後の一枚を説明する頃にはすっかり落ち着いていた。',
     '休憩中、同じ実験をしている学生と連絡先を交換した。装置の写真を見せ合う約束をした。'
   ]),'classroom',e.name+'を終えて');
   if(award)MX.say(s,'','閉会式で名前を呼ばれた！　'+award+'を受賞。'+(m.talks.filter(x=>x.award).length===1?'賞状を写真に撮って、真っ先に研究室に送った。':'席に戻ったら、研究室のみんなからもうお祝いのメッセージが届いていた。'),'classroom',e.name+'　閉会式');
   const previous=m.meetings.list.find(x=>x.name===e.name&&x.day===m.w-52);
   if(previous?.missed){
     MX.say(s,friend(s),'去年、発表できなくて悔しそうにしてたの、覚えてるよ。今年は自分の言葉で最後まで話せたね。','classroom','一年ぶりの会場');
   }else if(m.y===2&&previous?.status==='listened'){
     MX.say(s,friend(s),award?'去年は客席から見てたのに、今年は賞状を持って帰るんやね。おめでとう！':'去年は客席から見てたよね。今年は自分の図で、あんなに議論できたんやなあ。','classroom','一年ぶりの会場');
   }
   if(award)MX.achieve(s,'masters-award');
   if(e.international)MX.achieve(s,'masters-international');
 }
}
// A listener takes one idea away from the meeting, without spending
// another week or rolling an extra research reward. Store the actual memo
// on the booking so several conferences can precede the next experiment.
// Question, method, paper, and one concrete suggestion if the listener comes back.
const listeningQuestions={
 home:[
   ['小さなシフトは基準のずれとどう見分けましたか？','基準をどの時点で取ったか、図の脇に書いておこう。','あの論文では、補足資料に基準の決め方まで書いてあった。自分のノートにも残そう。','基準を取り直した時刻を、ノートからたどれるようにしてみて。'],
   ['二つのピークが重なるとき、どこまで分けられますか？','片方ずつ説明できる条件から考えよう。無理に二つに分ける必要はない。','元の図も見たら、線幅の情報まで載っていた。見た目で決めつけないようにしよう。','二つの原因を切り分けるなら、片方の影響が小さい条件も探してみて。'],
   ['磁場をかけた向きはどう確かめましたか？','結晶軸と磁場の向き、図の矢印だけで伝わるかな。','あの論文の試料のスケッチが分かりやすかった。自分の図にも向きが分かる印を入れよう。','結晶と磁場の向きを、小さな模式図にできそうかな。'],
   ['当てはめる範囲で結果は変わりますか？','使った範囲を少し変えても結論が変わらないか、見直してみよう。','あの論文は、図に使わなかった範囲まで補足で見せていた。範囲を選んだ理由も大事だな。','解析範囲を狭めた場合と広げた場合で、結論が変わるかを比べてみよう。'],
   ['試料の温度が落ち着いた目安は何ですか？','設定値に着いた時刻と、信号が安定した時刻を分けて記録しよう。','引用先では、時間をおいて同じ点をもう一度測っていた。待ち時間も条件の一つだ。','温度を変えた直後と、少し待った後の値を見比べてみて。'],
   ['磁場を戻したときにも同じ値でしたか？','往路と復路を色分けすれば、どの範囲で差があるか分かる。','あの論文は矢印で掃引の順番を示していた。順番も書いておこう。','磁場を上げた順と下げた順が分かるように、ノートに矢印を描こう。'],
   ['信号が弱いところの誤差は、どう見積もりましたか？','同じ条件の繰り返しで、ばらつきの目安をつけてみよう。','図の下にエラーバーの定義があった。何の幅か書かないと伝わらないな。','いちばん差が小さいところで、同じ条件を何回か繰り返してみよう。'],
   ['試料を取り付け直しても同じ特徴が出ますか？','取り付け方の違いが分かるように、装置に入れる直前に写真を残そう。','引用された論文には、取り付けを変えた結果も載っていた。どの違いが効くんだろう。','取り付け方を変える前後で、基準にする条件を一つ決めておこう。']
 ],
 beam:[
   ['バンドが途中で消えるのは光の偏りのせいですか？','信号が弱いときは光の条件も確認しよう。見えないだけかもしれない。','引用先では、偏光を変えた図を横に並べていた。強度だけで判断しないようにしよう。','信号の弱い場所は、入射条件を変えても同じかな。'],
   ['フェルミ準位の位置はどうやって決めましたか？','基準をそろえる前にエネルギーの差を読まないようにしよう。','補足に基準試料の図があった。うちのデータでも基準を追えるようにしたい。','エネルギーのゼロ点をどのデータから取ったか、図の横にメモしてみて。'],
   ['別の試料でも同じ波数を通っていますか？','測った経路をフェルミ面の上に描けば、比較できるかすぐに分かる。','引用先の経路図をまねて、ノートの隅に波数の向きを描いてみた。','波数空間でたどった経路を小さく描いて、向きも書き込もう。'],
   ['その細かい構造は元の画像にも見えますか？','強調した図と元の図を横に並べて確認しよう。','あの論文は処理前の画像にも印を付けていた。うちの図でも元の強度に戻って確かめたい。','処理を一段ずつ戻しても、同じ特徴を指せるか試してみて。'],
   ['背景はどこから見積もりましたか？','背景に使った領域に、元の画像でも印を付けておこう。','引用先では背景を引く前と後の図が一組だった。同じ処理を試してみよう。','背景を取る範囲を少しずらして、何が残るか見てみよう。'],
   ['このピークの幅は装置の分解能に近くありませんか？','分解能の幅を同じ横軸に描いてみよう。','図の端にある短い横棒、装置の分解能だったのか。自分の図にも添えてみよう。','変化の幅と装置の分解能を同じ単位で見せると、議論しやすいよ。'],
   ['温度を戻した後に、強度も元に戻りましたか？','最初の条件に戻して、試料の時間変化が混ざっていないか確かめよう。','補足には最初と最後に同じ条件で撮った図がある。変化が元に戻るか見比べてみた。','実験の最後に最初の条件をもう一度入れてみよう。'],
   ['色の濃さはどの図でも同じ強度を表していますか？','色の上限と下限を合わせた図も用意しよう。','引用先は、強度の差を見る図と、弱い構造を探すための拡大図を分けていた。','全体の強度を比べる図では、色や縦軸の範囲をそろえてみて。']
 ],
 macro:[
   ['転移温度は変化の始まりと中点のどちらで決めましたか？','比較する前に、どの位置を読むか決めておこう。','引用先の図の説明に、温度を読み取る位置が書いてあった。うちの基準も明記しよう。','変化の位置の決め方を二通り試すと、読み取りの幅も見積もれるよ。'],
   ['試料を替えても同じ変化が出ましたか？','仕込みと試料番号を対応させよう。後で別の結晶とも比べられる。','あの論文は結晶ごとに記号を変えてた。試料を取り違えずに追えるのがいいな。','同じ仕込みから採った二つの試料で、どこまで一致するか調べてみよう。'],
   ['温度を上げたときと下げたときで、違いはありますか？','温度を変える向きも条件の一つだ。往復の記録は分けておこう。','あの図の矢印は温度を変えた向きだった。条件の履歴も読み取れるようにしよう。','行きと帰りのデータがそろったら、一本のグラフに重ねよう。'],
   ['細かい温度変化はどのくらいの間隔で追いましたか？','温度の刻みと変化の幅を見比べよう。点と点をつなぐ線だけでは分からない。','元の論文で、変化の大きい所だけ点を増やした図を見つけた。条件を絞る参考になりそうだ。','変化が気になる所だけ、点の間隔を半分にしてみて。'],
   ['装置やホルダーだけの信号はどのくらいですか？','試料なしの値を同じ軸に載せて、どこで効くか見てみよう。','引用先には差し引く前の信号もあった。どんな補正をしたのか追いやすいな。','試料なしの信号を、引き算する前に一度見ておこう。'],
   ['磁場をかけてから冷やした試料でも同じですか？','磁場をかけたタイミングまで記録しよう。温度と磁場が同じでも履歴が違う。','引用先で冷却手順が二つに分かれた理由が分かった。磁場をかける順番も比べよう。','温度と磁場を変えた順番を、時系列で描いてみよう。'],
   ['この二つの試料は、どの量で規格化しましたか？','試料の大きさの違いがそのまま縦軸に効いていないか確認しよう。','元の論文に寸法の測り方まで載っていた。規格化に使った数字もノートに残そう。','規格化した量だけでなく、元の数値と単位も残しておいてね。'],
   ['小さな異常は、軸を拡大する前から見えていましたか？','全体図に拡大した範囲を示そう。ほかの温度域も一緒に比べたい。','引用先は同じデータを広い範囲と狭い範囲で見せていた。両方あると変化の大きさが分かる。','変化の前後まで含めて見ると、背景の傾きがどのくらいか分かるよ。']
 ],
 theory:[
   ['その近似が正しいことはどうやって確かめましたか？','まず厳密に解ける極限を一つ探そう。そこで答えが合うか検算できる。','あの論文の付録では、相互作用を切った極限で式を確かめていた。自分の式でも試してみよう。','模型をいちばん単純にして、手で確かめられる式まで戻ってみよう。'],
   ['刻みを細かくしても、その山は残りますか？','大事なのは山の高さだけじゃない。刻みを変えたときの位置も比べてみよう。','引用先には粗い刻みの図も載っていた。収束を示すには、途中の値も残しておきたい。','刻みを半分にしたとき、どの値がどれくらい動くか書き出してみて。'],
   ['二つの計算で、エネルギーの単位は同じですか？','係数を一つずつ見直そう。単位をそろえれば、別の手法とも比べやすい。','元の論文の式の下に、何を単位にしたか書いてある。図の軸だけ見ても分からなかったな。','同じ記号でも定義が違うことがあるよ。元の式まで戻って確かめよう。'],
   ['その結果はどの仮定にいちばん敏感ですか？','仮定を全部いっぺんに変えず、一つずつ外したらどうなるか考えよう。','あの論文は、仮定を一つ減らした場合も補足に載せていた。自分の模型だとどうなるかな。','仮定を一つだけ外した模型を、比較の基準にしてみよう。'],
   ['初期値を変えても同じ解に落ち着きますか？','違う初期値から出発して、同じところに落ち着くか比べてみよう。','付録に別の初期値で得た解も並んでいた。収束しただけで安心しないようにしよう。','違う初期値から得た解が二つ残ったら、どちらが安定かも調べてみよう。'],
   ['境界条件を変えると、何が変わりますか？','有限の系で境界の影響がどこまで及ぶのか、比べる条件を決めよう。','引用先は両端をつないだ場合と開いた場合を比べていた。端の効果を考えるヒントになりそうだ。','端のある系でしか出ない変化と、大きな系でも残る変化を分けてみよう。'],
   ['この二つの状態を区別できる物理量はありますか？','両方の候補で値が違う量を探そう。それが次の予言になるかもしれない。','引用先では候補ごとに対称性の違いを表にしていた。自分の模型でも整理してみよう。','候補ごとに予想が分かれる条件を、次の計算で狙ってみよう。'],
   ['その近似で保存則は保たれていますか？','保存されるはずの量を計算の途中でも出力して、ずれを追ってみよう。','元の論文では、数値誤差を保存量のずれで評価していた。検算に使えそうだ。','保存量のずれが大きくなり始める条件を探すと、計算の限界も分かるよ。']
 ]
};
function listen(s,e){
 const m=s.m,previous=m.meetings.list.filter(a=>a.day<m.w&&a.status==='listened');
 e.status='listened';
 MX.gain(s,'study',3);MX.gain(s,'read',3);
 const last=previous.at(-1),memo=last?.memo;
 // Pair successive attendances, not calendar dates. A legacy note without
 // a project remains usable, but must never be linked to a guessed figure.
 if(memo&&!memo.from&&m.projects[memo.project])return listeningReturn(s,e,last);
 const pool=listeningQuestions[m.lab];
 const index=previous.filter(a=>a.memo&&!a.memo.from).length%pool.length;
 const question=pool[index][0];
 const openings=e.summer?[
   '夜の分科会。隣の学生が、昼間の質問をノートに書き写していた。',
   '夕食のあともポスターの前はにぎやかだ。別の大学の院生が手を挙げた。',
   '夏の学校の最終日。朝食の席で、昨日の質疑の続きが始まった。',
   '黒板を消そうとしたところで、他大学の学生が「その図、もう少し残しといて」と手を挙げた。',
   '夏の学校もあと一時間。帰りのバスを待つ間に、宿のロビーで予稿集を広げた。'
 ]:[
   '講演が終わる間際、後ろの席から声が上がった。',
   '休憩時間になっても、黒板の前で議論が続いている。',
   'スライドが一枚戻った。さっき見落とした小さな文字を、質問者が指した。',
   '一番前で聞いていた学生が手を挙げた。自分もそこが気になってたんだ。',
   '会場を出ようとしたら、座長の最後の質問に思わず足が止まった。',
   '予稿集の余白に疑問を書き留めたところで、同じ質問が出た。',
   '立ち見の人まで詰めかけた講演で、静かだった会場に議論の火がついた。',
   '質問用のマイクが隣の席に回ってきた。手元のメモに、さっきの図がきれいに描いてある。',
   '聞き逃したところを予稿で探していると、発表者が予備のスライドを開いた。',
   '質疑の時間が終わったあと、廊下で発表の続きを聞かせてもらった。',
   '隣の会場に移る前に最後の一問だけ聞こう。そう思ったところに、気になる質問が出た。'
 ];
 const n=e.summer?previous.filter(a=>a.summer).length:previous.filter(a=>!a.summer).length;
 MX.ask(s,'me',openings[n%openings.length]+'\n「'+question+'」\n帰る前に、もう少し調べてみよう。',[
   C('listen:method','質問した人に手法を聞く',m.lab==='theory'?'次の計算や解析で試す。':'次の実験や解析で試す。'),
   C('listen:paper','引用された論文を読む','帰りに該当箇所を読み、次の文献調査や研究に生かす。')
 ].map(c=>({...c,config:{index}})),'classroom',e.name);
}
function listeningMemo(s,route,index){
 const m=s.m,e=m.meetings.list.find(a=>a.day===m.w&&a.status==='listened');
 const entry=listeningQuestions[m.lab]?.[index];
 if(!e||e.memo||!entry||!['method','paper'].includes(route))return;
 const paper=route==='paper';
 e.memo={route,project:m.active,question:entry[0],hint:entry[paper?2:1]};
}
// Match the question to the plotted variables, not to the name of the
// laboratory. A temperature scan at fixed field has no field sweep history.
function listeningMatch(p,f,question){
 const axes=[f.xlabel,f.ylabel,f.title].join(' ');
 if(/磁場を戻した/.test(question))return /磁場/.test(f.xlabel)&&!f.phase;
 if(/小さなシフト/.test(question))return /周波数|シフト/.test(axes);
 if(/ピークが重なる/.test(question))return /周波数|スペクトル|回折角/.test(axes);
 if(/当てはめる/.test(question))return readingKind(p,f)==='t1fit';
 if(/転移温度|温度が落ち着いた|温度を上げた|温度変化/.test(question))return /温度/.test(f.xlabel);
 if(/ホルダー|磁場をかけてから/.test(question))return p.data[f.data]?.mode==='mag'&&/温度/.test(f.xlabel);
 if(/規格化/.test(question))return /規格化|磁化|抵抗/.test(axes);
 if(/波数|バンド|細かい構造|光の偏り/.test(question))return /波数|バンド|フェルミ面/.test(axes);
 if(/フェルミ準位|装置の分解能/.test(question))return /meV|エネルギー/.test(axes);
 if(/エネルギーの単位/.test(question))return /エネルギー|meV/.test(axes);
 return true;
}
function listeningCandidates(m,memo){
 const p=m.projects[memo.project],seen=new Map();
 for(const e of m.meetings.list){
   if(e.day<m.w&&e.memo?.project===memo.project&&Number.isInteger(e.memo.figure))
     seen.set(e.memo.figure,Math.max(seen.get(e.memo.figure)||0,e.day));
 }
 return p.figs.map((fig,index)=>({fig,index,match:listeningMatch(p,fig,memo.question),last:seen.get(index)||0}))
   .sort((a,b)=>Number(b.match)-Number(a.match)||a.last-b.last||b.index-a.index).slice(0,3);
}
function listeningReturn(s,e,last){
 const m=s.m,{project,question,route}=last.memo,p=m.projects[project];
 const lead=route==='paper'?'あのとき紹介されていた論文、読んでみた？':'前に話した方法、試してみた？';
 const options=listeningCandidates(m,last.memo).map(({fig,index},i)=>({
   ...C(i?'listen:show:'+index:'listen:show','図'+(index+1)+'を見せる',fig.title),config:{from:last.day,index}
 }));
 if(!options.length)options.push({...C('listen:plan','次の'+(p.kind==='theory'?'計算':'実験')+'の計画を話す','図を作る前に、比較する条件を相談する。'),config:{from:last.day}});
 options.push({...C('listen:discuss','まだ分からない点を相談する','前の質問を手がかりに、何を確かめるか一緒に考える。'),config:{from:last.day}});
 MX.ask(s,'会場の研究者',last.name+'で「'+question+'」って質問したの、覚えてる？　'+lead+
   '\n「'+p.title+'」の'+(m.active===project?'話、もう少し聞きたいな。':'こと、その後どうなった？'),
   options,'classroom',e.name+'　前の話の続き');
}
function listeningAdvice(p,fig,question,tip){
 const x=fig.xlabel;
 const axes=x&&fig.ylabel&&!fig.gapMap?'「'+x+'」を横軸に「'+fig.ylabel+'」を見てるんだね。':'';
 if(p.kind==='theory')return axes+tip;
 if(p.data[fig.data]?.noTransition&&!fig.phase)
   return axes+'転移が見えなかった範囲を示すなら、測定した下限の温度と検出感度も添えてみて。';
 if(listeningMatch(p,fig,question))return axes+tip;
 if(/温度/.test(x))return axes+'この図では温度を変えているね。注目したところの温度の刻みと、変化の幅を見比べてみよう。';
 if(/周波数/.test(x))return axes+'山の幅と、周波数をどのくらい細かく変えたのかを見比べてみて。';
 if(/回折角/.test(x))return axes+'回折のピークがどの結晶で重なるか、角度をそろえて見るといいよ。';
 if(fig.phase)return axes+'相の境目をどの測定から読み取ったのか、点ごとにたどれるようにしよう。';
 return axes+'この図ではどんな条件をそろえて比べたら、解釈を絞れるかな。';
}
function discussMemo(s,route,{from,index}){
 const m=s.m,e=m.meetings.list.find(a=>a.day===m.w&&a.status==='listened');
 const old=m.meetings.list.find(a=>a.day===from)?.memo,p=m.projects[old?.project];
 if(!e||e.memo||!p)return;
 const fig=p.figs[index],show=route==='show'&&fig,plan=route==='plan';
 const title=e.name+'　前の話の続き';
 const shown=show?'図'+(index+1)+'「'+fig.title+'」':'';
 const lead=old.project===m.active?'':'今は別のテーマに取り組んでいます。';
 const reply=show?'こちらが'+shown+'です。この図、どこから見ますか？':
   plan?'まだ図はないんです。まず一つ条件を変えて比べたいのですが、どう進めたらいいですか？':
     '前の質問を自分の研究に置き換えてみたら、何を確かめれば結論が出せるのか、迷ってしまって。';
 const line=MX.say(s,'me',lead+reply,'classroom',title);
 if(show)line.figure={project:old.project,index};
 const tip=listeningQuestions[m.lab].find(a=>a[0]===old.question)?.[3]||'次はどんな結果が出たら考えを変えるか、今のうちに書いてみよう。';
 const advice=show?listeningAdvice(p,fig,old.question,tip):(plan?'先に条件を決めておくの、いいね。':'一緒に考えようか。')+tip;
 MX.say(s,'会場の研究者',advice,'classroom',title);
 // A return visit closes the original note even if no action has used it.
 old.used??=m.w;
 e.memo={route,project:old.project,from,question:old.question,hint:advice,used:m.w,
   ...(show?{figure:index,shown}:{})};
}
function listeningRecord(m,e,ended=false){
 const memo=e.memo,title=m.projects[memo.project]?.title;
 const label=({paper:'引用された論文',method:'質問者の手法',show:'図を見せて相談',plan:'研究計画を相談',discuss:'未解決の点を相談'})[memo.route];
 const subject=title?'　'+title:'';
 const header=MX.date(e.day)+'　'+e.name+'　'+label+subject;
 if(memo.from)return header+'\n'+MX.date(memo.from)+'の続き　「'+memo.question+'」\n'+(memo.shown?memo.shown+'\n':'')+memo.hint;
 return header+'\n「'+memo.question+'」'+(memo.used?'\n'+MX.date(memo.used)+'　'+memo.hint:ended?'　未検証。':'　次の研究で試そう。');
}
function revisitMemo(s){
 const m=s.m,id=m.action?.id||'',reading=id==='sci:read';
 if(!reading&&!/^(?:sci:(?:measure|spectrum|t1|fine|repeat|mag|resist|xrd|synth|analyze|revisit|improve|derive|arpes|magnetic|strainPhase|phase|archive)|theory:(?:run|hand|save)|overlay:save|event:beam2|paper:(?:analyze|measure|compare|plot))(?::|$)/.test(id))return;
 const e=m.meetings.list.find(a=>a.memo&&!a.memo.used&&a.day<m.w&&
   (a.memo.project==null||a.memo.project===m.active)&&(!reading||a.memo.route==='paper'));
 if(!e)return;
 e.memo.used=m.w;
 MX.say(s,'me',e.name+'の「'+e.memo.question+'」を思い出した。'+e.memo.hint,'room',e.memo.route==='paper'?'会場で知った論文':'会場で教わった手法');
}
function choose(s,id,config){
 if(id==='event:proposalCancel')return;
 if(id==='event:proposalPair'||id.startsWith('event:proposalPair:'))return planBeam(s,id.split(':').slice(2).map(Number),config?.legacyTemps);
 if(id.startsWith('event:proposalAim:'))return draftBeam(s,id.split(':')[2]);
 const [,cmd,opt,temp]=id.split(':'),m=s.m,mt=m.meetings;
 if(cmd==='opening'){
   const e=mt.list.find(x=>x.day===m.w&&x.invited&&x.status==='present'&&x.opening);
   if(!e?.openingScenes)return;
   const [first,final,question]=e.openingScenes;
   delete e.openingScenes;
   // Keep the submitted deck intact. Only the delivered talk changes its lead.
   const original=e.fixed?.focus?.title;
   if(original&&original!==e.focus.title&&e.fixed.title?.endsWith(original)){
     // Rebuild from the unmodified booking, never from a title that
     // already includes a suffix for the newly presented measurement.
     e.title=e.fixed.title.slice(0,-original.length)+e.focus.title;
   }
   if(opt==='first'){
     e.opening='first';
     e.openingIndex=first.figure.index;
     e.openingProject=first.figure.project;
     const runs=openingRuns(m,m.projects[e.project],e);
     if(runs==='single'){
       first.text='本日はお招きいただき、ありがとうございます。まず、研究を始めた頃の一枚です。どこに注目すればいいのか、この図を何度も見直しました。';
       final.text='同じ測定のデータを別の角度から見たのが、こちらの「'+e.focus.title+'」です。';
     }else if(runs==='precision'||runs==='repeat'){
       first.text='本日はお招きいただき、ありがとうございます。まず、研究を始めた頃の一枚です。この特徴が本当に見えているのか、もう一度確かめたくなりました。';
       final.text=(runs==='precision'?'測定精度だけを変えて':'同じ条件でもう一度')+'測った結果が、こちらの「'+e.focus.title+'」です。';
     }else final.text='そこから研究を進めて、ここまで分かりました。「'+e.focus.title+'」をご覧ください。';
     m.queue.push(first);
   }
   m.queue.push(final,question);
   // Also refresh an unanswered question saved in the previous version.
   restoreVenueQuestion(m,e);
   return;
 }
 if(cmd==='poster')return posterReunion(s,opt);
 if(cmd==='handDeck'){
   if(opt==='skip')return;
   const alt=sessionPlan(s,Number(opt))?.alt;
   if(alt&&alt.project===config?.project&&alt.title===config.title)reserveSessions(s,[alt]);
   return;
 }
 if(cmd==='listen')return config?.from?discussMemo(s,opt,config):listeningMemo(s,opt,config?.index);
 if(cmd==='reading')return selectTrial(s,opt);
 if(cmd==='exchange')return exchange(s,opt);
 if(cmd==='backup'){
   chooseBackup(s,opt);
   // Keep the speaker's response next to the choice. A free replacement
   // must never trigger a second rehearsal offer.
   if(m.stage==='after'){
     offerPractice(s);
     MSocial.distanceAfterPractice(s);
   }
   return;
 }
 if(cmd==='partner'){
   if(opt==='practice')partnerPractice(s);
   else if(m.partner&&mt.practiceOffer?.partner===m.partner){
     MSocial.see(s,m.partner);
     MX.bond(s,m.partner,1);
     const count=Object.values(mt.practiceOffered||{}).filter(id=>id===m.partner).length;
     const support=m.social.engagement?.id===m.partner?'終わったら、二人でゆっくりごはん食べようね。':'本番が終わったら、どんな質問が出たか聞かせてね。';
     MX.say(s,m.partner,[practiceLater,support,'分かった。今日はここまでにしよっか。当日、うまくいきますように。'][Math.max(0,count-1)%3],'river').riverPractice=true;
   }
   delete mt.practiceOffer;
   MSocial.distanceAfterPractice(s);
   return;
 }
 if(cmd==='invite'){respondToInvitation(s,opt);return;}
 if(cmd==='register'){
   const e=mt.list.find(x=>!x.invited&&x.invite===m.w&&x.status==='open');
   if(!e||e.status!=='open'||(e.international&&opt==='listen'))return;
   if(opt==='back')return registration(s,e);
   if(opt==='topics')return registrationTopics(s,e,Number(temp||0));
   if(opt==='topic')return registration(s,e,null,pastTopics(m,e).includes(+temp)?+temp:undefined);
   if(!['present','practice','archive','listen','skip'].includes(opt))return;
   if(config?.project!=null&&!pastTopics(m,e).includes(config.project))return registration(s,e);
   e.status=opt==='practice'||opt==='archive'?'present':opt;
   if(e.status==='present'){
     // Also handle a v10 save made while the original invitation was open.
     e.project=opt==='archive'?archiveProject(m):m.lab==='beam'&&m.w===MX.at(1,5,2)?0:config?.project??e.initial??m.active;
     const p=m.projects[e.project];
     const slides=opt==='archive'?thesisDeck(m):deck(m,e.project);
     if((opt==='archive'||m.lab==='beam'&&m.w===MX.at(1,5,2))&&slides)e.fixed=slides;
     const expired=expiredTalk(m,e,slides);
     if(expired&&e.fixed){skipExpired(s,e);return;}
     const repeat=slides&&alreadyPresented(m,{...slides,project:e.project,international:e.international});
     const prepared=e.international?'英語での説明も、声に出して練習しておこう。':e.summer?'ポスター、遠くからでも読めるようにしよう。':m.y===1?'どの図を最初に見せようかな。':'今度は、質疑で聞かれそうなこともまとめておこう。';
     const switchBack=e.project!==m.active&&p.figs.length?'「発表・ゼミ」で、このテーマの資料を作っておこう。':'';
     const note=expired?renewal(m,e)+'本番の前週までに反映しないと、当日取り下げ扱いだ。難しければ早めに連絡しよう。':
       e.fixed&&repeat?'今回は今の図で話そう。前に質問されたところ、もう少し丁寧に説明してみよう。':
       !slides?switchBack||'本番までに、このテーマの図と発表資料を用意しよう。難しそうなら「発表・ゼミ」から早めに取り下げよう。':
       repeat?'前に出た質問を振り返って、説明を練っておこう。':prepared;
     MX.say(s,'me','「'+(opt==='archive'&&slides?.title||p.title)+'」で申し込んだ。'+note,'room',e.name);
     // A short-notice workshop may have no later free preparation week.
     if(!e.fixed&&e.day<=m.w+5)slideReminder(s,e);
   }
 }else if(cmd==='trip'||cmd==='beamSamples'||cmd==='beamDirections'||cmd==='beamDirection'||cmd==='beamTemp'||cmd==='beamConfirm'){
   beamConditions(s,cmd,opt,temp,config);
 }else if(cmd==='stay'){
   if(!beamStart(s,m.w)||m.force||declined(m,m.w))return;
   (mt.skippedTrips??=[]).push(m.w);
   const reminder=tripDeadlines(s,'stay');
   if(reminder)MX.say(s,'me',reminder,'room','応募書類の締切');
   forceMeeting(s);
 }else if(cmd==='answer'){
   answer(s,Number(opt));
 }else if(cmd==='insert'){
   includeResults(s,opt);
 }else if(cmd==='main'||cmd==='writeMain'){
   const t=m.thesis,write=cmd==='writeMain';
   if(opt==='back'||m.y!==2||m.w>deadlines(s).due||manuscriptReady(t)||t.failed)return;
   if(opt==='toggle'){
     const i=Number(temp),picked=config.picked;
     return chooseTheme(s,write,picked.includes(i)?picked.filter(j=>j!==i):[...picked,i]);
   }
   // Old saves can still be paused on a direct, one-topic answer.
   const picked=opt==='confirm'?config.picked:[Number(opt)];
   if(!picked.length||picked.some(i=>!Number.isInteger(i)||!MScience.thesisFigures(s,i).length))return;
   if(opt==='confirm'&&MScience.thesisFigures(s,picked).length<2)return;
   const before=slideSubjects(t);
   const changed=before.length!==picked.length||picked.some(i=>!before.includes(i));
   if(opt==='confirm')t.projects=picked.slice();
   t.project=picked[0];t.mainChosen=true;t.title=thesisTitle(m);
   if(t.slides&&!t.draft){
     const notice=updateSlides(m,thesisRefs(s),changed);
     if(notice&&write)MX.say(s,'me',notice,'room','修論発表の資料を変更');
   }else if(changed)t.rehearsed=false;
   if(write){
     if(m.stage==='plan')MX.beginAction(s,'event:write','修論を書く　1/4','thesis');
     doAction(s,'event:write');
   }
 }else if(cmd==='xmas'){
   const f=m.partner||friend(s);
   if(m.partner)MSocial.see(s,f);
   MX.bond(s,f,3);
   if(opt==='share'){
     const rush=defenseExpected(s)&&(m.thesis.progress===0||m.thesis.progress<4&&deadlines(s).due-m.w+1-(4-m.thesis.progress)<=2);
     MX.gain(s,'energy',rush?6:18);
     MX.say(s,'',rush?'机の隅に紙皿と小さなフォーク。「返信は提出してからでいいよ」。ありがとう。ケーキを食べたら修論の続きだ。':'クリームの上のサンタをどちらが食べるか、じゃんけんで決めた。','christmas','ひと切れのクリスマス');
   }else{
     MX.gain(s,'talk',2);
     const practice=m.partner&&manuscriptReady(m.thesis)&&defenseExpected(s);
     if(practice){
       recordPractice(m,'thesis'+deadlines(s).defense,true);
       globalThis.MPaper?.helped?.(s,m.projects[archiveProject(m)],f,'practice');
     }
     MX.say(s,f,!defenseExpected(s)?'そっか、そこからずっと悩んでたんやね。話してくれてありがとう。今度はもう少し早く聞かせてね。':manuscriptReady(m.thesis)?christmasPractice:MScience.thesisFigures(s).length>=2?'ねえ、縦軸の単位、こっちだけ違うよ。……よかった、今気づいて！':'最初に「何が知りたいんだっけ」って話してくれたとこ、よかったよ。それ、書き出しにしてみたら？',practice?'river':'christmas',practice?'クリスマスの発表練習':'赤いペンと白いケーキ');
   }
 }else if(cmd==='year'){
   MX.gain(s,opt==='sort'?'analysis':'read',2);
   MX.say(s,opt==='sort'?'me':'prof',!defenseExpected(s)?
      (opt==='sort'?'ノートの端に何度も同じ疑問を書いていた。次の相談はここから始めよう。':'読んだよ。年明けに一緒にノートを開こうか。今日はゆっくり休んでね。'):
      opt==='sort'?(m.thesis.progress?'ようやく見つかった。今日からファイル名は日付と版番号にしよう。':'章ごとに、分かったことと残っている課題を書き出した。まずはこれで先生に相談してみよう。'):'書けてないところには見出しだけでも入れておいて。何を言いたいか分かれば一緒に考えられるから。','room','仕事納めの一通');
 }else if(cmd==='ny'){
   MX.gain(s,opt==='soup'?'energy':'study',opt==='soup'?10:3);
   MX.say(s,'',!defenseExpected(s)?
      (opt==='soup'?'お雑煮を食べていたら、同期から「あけましておめでとう」の一言。うん、今年もよろしく。':'「今度は一人で抱え込みませんように」。手を合わせて、ゆっくり息を吐いた。'):
      opt==='soup'?'湯気の向こうで年賀メッセージが届いた。'+(manuscriptReady(m.thesis)?'同期から「初詣、行く？」。今年はゆっくり歩けそうだ。':'同期からの「あと何ページ？」には、あとで返そう。'):'「無事に発表を終えられますように」。お願いしたら、まずはバックアップ。','home','新年の抱負');
 }
}
function thesisTopics(s){
 const m=s.m,t=m.thesis;
 const rows=m.projects.map((p,i)=>({i,title:p.title,figs:MScience.thesisFigures(s,i)})).filter(r=>r.figs.length);
 // An unfinished outline has no permanent theme. Put the largest series
 // first, retaining a previous preference on ties and honoring real drafts.
 const locked=t.mainChosen||t.progress>0||t.slides&&!t.draft;
 const preferred=r=>Number(r.i===t.project);
 return rows.sort((a,b)=>(locked&&preferred(b)-preferred(a))||b.figs.length-a.figs.length||
   preferred(b)-preferred(a)||Number(b.i===m.active)-Number(a.i===m.active));
}
function thesisIndex(s,topics){
 const m=s.m,t=m.thesis;
 if(manuscriptReady(t)&&m.projects[t.project])return t.project;
 return (topics??thesisTopics(s))[0]?.i??(m.active===0&&m.projects.length>1?m.projects.length-1:m.active);
}
function thesisTitle(m){
 const t=m.thesis;
 const ids=slideSubjects(t);
 const joined=ids.includes(0)&&ids.some(i=>i!==0&&MScience.thesisStudy(m,i)===0);
 const titles=[];
 let used=false;
 for(const i of ids){
   if(joined&&MScience.thesisStudy(m,i)===0){
     if(!used)titles.push(m.projects[0].title+'（卒研からの継続研究）');
     used=true;
   }else titles.push(m.projects[i].title);
 }
 return titles.join('・');
}
// If there was just one choice when writing started, remember it as
// explicitly as a selection made in the topic picker. Later figures in
// another notebook must wait for an intentional change of subject.
function rememberSubject(s){
 const t=s.m.thesis;
 if(!t.projects?.length&&Number.isInteger(t.project)&&MScience.thesisFigures(s,t.project).length>=2)
   t.projects=[t.project];
}
function restoreThesisSelection(s){
 const m=s.m,t=m.thesis;
 if(!t)return;
 // A v161 save lacks the submission level of a static curve. Capture it
 // before future edits only when it is still known. Never invent a past
 // level for an already edited plot or recalculate a completed defense.
 if(!t.presented&&!m.doc&&t.submittedFigures?.length&&!t.submittedLevels){
   t.submittedLevels=t.submittedFigures.map(r=>{
     const f=m.projects[r.project]?.figs[r.index];
     return r.edition?.lv??r.versionLv??(f&&!f.edits&&!f.ai&&!f.refined?f.lv:null);
   });
 }
 if(!m.doc&&t.submittedFigures?.length){
   for(const q of m.queue||[])if(q.figure&&/^(修士論文発表会|修論発表の通し練習|修論発表の準備|発表資料に結果を追加|修論発表の一枚|予備スライド　)/.test(q.title))
     thesisFigure(m,q,q.figure);
 }
 if(!m.doc&&t.slideFigures?.length)for(const q of m.queue||[]){
   if(q.title==='予備スライド　条件の比較'){
     const option=backupOptions(s).find(o=>o.key==='compare');
     if(!option?.ref)continue;
     attachBackup(m,q,option);
     q.text=q.text.startsWith('（')?'（聞かれたら、この一枚だ。'+option.note+'）':
       option.note+(q.text.includes('提出する図に合わせて')?'　提出する図に合わせて、最後にもう一度見直そう。':'');
   }else if(q.choices?.some(c=>c.id==='event:backup:compare')){
     const option=backupOptions(s).find(o=>o.key==='compare');
     if(option?.title)q.choices.find(c=>c.id==='event:backup:compare').desc=backupLabels.compare+'　'+option.title;
   }
 }
 if(!m.projects?.some((p,i)=>i>0&&MScience.thesisStudy(m,i)===0))return;
 if(t.projects?.length&&t.projects.every(i=>m.projects[i])){
   const old=t.projects.map(i=>m.projects[i].title).join('・');
   if(t.title===old){
     t.title=thesisTitle(m);
     for(const q of m.queue||[])if(q.text?.includes(old))q.text=q.text.replaceAll(old,t.title);
   }
 }
 // Restore an ungraded joint thesis from its frozen selection once.
 // A completed defense, its scholarship and all awarded points are final.
 if(m.doc||t.failed||t.presented)return;
 for(const q of m.queue||[]){
   if(q.title==='修論発表の通し練習'&&defenseLead(m))thesisFigure(m,q,defenseLead(m));
 }
 if(t.submitted||manuscriptReady(t)){
   if(!t.evidence?.combined&&t.projects?.includes(0)&&t.projects.some(i=>i!==0&&MScience.thesisStudy(m,i)===0)&&
      t.submittedFigures?.length>=2&&t.submittedFigures.every(r=>{
        const p=m.projects[r.project],f=p?.figs[r.index];
        return f&&p.data[f.data]?.w>0;
      })){
     t.evidence=thesisEvidence(s);
     t.results=submittedResults(m);
   }
   return;
 }
 if(t.progress)rememberSubject(s);
 if(t.projects?.length>1&&MScience.thesisFigures(s,t.projects).length<2){
   delete t.projects;
   t.mainChosen=false;t.rehearsed=false;t.title='';
   if(t.slides)t.draft=true;
   delete t.slideFigures;
 }
 for(const q of m.queue||[])if(q.thesisPick){
   const confirm=q.choices.find(c=>c.id.endsWith(':confirm')),picked=confirm?.config?.picked;
   if(picked)Object.assign(confirm,selectionSummary(s,picked));
 }
}
function selectionSummary(s,picked){
 const t=s.m.thesis,figs=MScience.thesisFigures(s,picked),count=figs.length;
 const changed=t.rehearsed&&t.slideFigures?.find(r=>!figs.includes(s.m.projects[r.project]?.figs[r.index]));
 const warning=changed?'　「'+(changed.edition?.name||s.m.projects[changed.project]?.figs[changed.index]?.title||'練習した図')+'」が外れるため、再練習が必要です。':'';
 const overlap=count<picked.reduce((n,i)=>n+MScience.thesisFigures(s,i).length,0);
 return {desc:'選択中　'+picked.length+'件 ／ 図 '+count+'枚'+(overlap?'　元のテーマと続編の同じ条件は合わせて1枚。':'')+warning,
   disabled:count<2?'図が合計2枚以上になるように選ぼう。':''};
}
function chooseTheme(s,write,picked){
 const m=s.m,t=m.thesis,topics=thesisTopics(s);
 if(topics.length<2||m.y!==2||manuscriptReady(t)||t.failed||m.w>deadlines(s).due)return false;
 // Keep tentative checks on the dialogue itself. Closing the picker discards
 // them and loading a save mid-selection restores them without using a week.
 picked??=t.projects||defaultSubjects(s,topics);
 const {desc,disabled}=selectionSummary(s,picked);
 const key=write?'writeMain:':'main:';
 const rows=[C(key+'confirm',write?'この主題で書き始める':'この主題に決める',
    desc,disabled)];
 for(const {i,title,figs} of topics){
   const checked=picked.includes(i);
   rows.push({...C(key+'toggle:'+i,(checked?'✓　':'＋　')+title,'修士の図 '+figs.length+'枚'),checked});
 }
 for(const row of rows)row.config={picked};
 rows.push(C('main:back','変更せずに戻る'));
 const note=t.rehearsed?'主題や練習した図が変わったら、もう一度通し練習をしよう。':'書き上げるまでは選び直せるよ。';
 MX.ask(s,'prof','どの研究を修論にまとめようか？　つながりのあるテーマなら、いくつ選んでもいいよ。'+note,rows,'room','修論の主題を選ぶ（複数可）').thesisPick=true;
 return true;
}
function bind(s){
 const m=s.m,t=m.thesis;
 t.project=thesisIndex(s);
 if(!manuscriptReady(t))t.title=thesisTitle(m);
}
function canRehearse(s){
 const m=s.m,t=m.thesis;
 return m.y===2&&m.w<deadlines(s).defense&&!t.failed&&!t.presented&&t.slides>0&&!t.draft&&
    MScience.thesisFigures(s).length>=2;
}
function rehearsalFeedback(e){
 const topic={
  repeat:'同じ条件で測った二つの結果、どのくらい重なった？　ばらつきが見えるように並べてみたら？',
  structure:'回折図で狙った相を確かめたところから話すと、そのあとの低温測定につながるね。',
  continued:'卒研で残った疑問を先に話してくれたら、修士で何を確かめたのかがもっと伝わるよ。',
  mixed:'ここでテーマが変わるよね。二つの実験をつなぐ問いを、先に一言入れてほしいな。',
  confounded:'この二枚、条件がいくつか違うよね。どこまで比べていいのか、先にひとこと欲しいな。',
  sample:'試料が替わったの、説明を聞いて初めて気づいたよ。試料ごとに色を決めてみたら？',
  field:'磁場を強くすると、図のどこが動くの？　最初の一本を指してから話してみて。',
  mode:'この二つの測り方、何が違って見えるの？　そこを聞いてから図を見ると、分かりやすそう。',
  pressure:'圧力を変えたところで、磁場はいくつだったっけ。比べる条件を図の横に置こうよ。',
  current:'電流を変えたときの図を並べてみようか。発熱のこと、きっと聞かれるよ。',
  strain:'電圧と歪みって、どう対応するの？　校正の図を予備に入れておこうか。',
  temperature:'温度を変えても同じ向きで測ってるんだね。その線、どこを通るか最初に見せてほしいな。',
  range:'レンジを固定した図と自動で切り替えた図、どこが変わったかな。',
  direction:'結晶のどの向きに沿って測ったか、図の隅に矢印があると迷わずに済むと思う。'
 };
 return topic[e.focus]||'ここでいちばん見てほしいのはどこ？　その一言を先に持ってこようよ。';
}
function actions(s){
 const m=s.m,t=m.thesis,{due,defense}=deadlines(s),a=[];
 function add(group,k,l,d,disabled='',free=false){a.push({...C(k,l,d,disabled),group,free});}
 const active=m.projects[m.active],book=active?.literature;
 if(m.doc&&book?.askedYear&&(!book.trial||!book.trial.done)&&readingRoutes(s,active))
   add('analysis','readingPlan',book.trial?'文献の問いを見直す':'文献から次の一手を選ぶ','再解析と測定の計画を確認する。週は進まない。','',true);
 const plan=sessionPlan(s);
 if(plan?.alt)add('conference','reserve',plan.label+'に'+plan.alt.source+'の資料を用意する',
   '「'+plan.alt.title+'」　週を消費しない。今のテーマで資料を作れたら、そちらを使う。','',true);
 if(m.y===2){
   const topics=thesisTopics(s),p=m.projects[thesisIndex(s,topics)];
   const title=t.projects?.length||manuscriptReady(t)?t.title:p.title;
   if(m.w<=due&&!manuscriptReady(t)&&!t.failed){
    const ask=topics.length>1&&!t.mainChosen&&!t.progress;
    add('thesis','write','修論を書く　'+t.progress+'/4章',m.career.deferred?'来年度の実験で、比較できる図を2枚そろえてから執筆しよう。':chapters[t.progress]+' ／ '+(ask?'主題を選んで書き始める（複数可）。':'「'+title+'」　')+submissionDate(s)+'に先生に手渡す。',MScience.thesisFigures(s).length<2?thesisHint(s):'',ask);
    if(topics.length>1)add('thesis','theme',ask?'修論の主題を選ぶ':'修論の主題を選び直す',
      (ask?'複数の研究を一緒にまとめられる。':'現在　「'+title+'」　')+'主題の選択だけなら週は進まない。','',true);
   }
   if(m.w<defense&&!t.failed){
    if(t.slides&&!t.draft&&!t.presented)add('thesis','backup',...backupAction(m,t));
    const draft=!manuscriptReady(t)&&MScience.thesisFigures(s).length<2;
    const label=draft?(t.slides?'修論スライドの構成案を練る':'修論スライドの構成案を作る'):t.draft?'修論スライドに結果を入れる':t.slides?'修論スライドを磨く':'修論スライドを作る';
    const desc=draft?'背景と測定法をまとめる。主題はあとで決められる。':title+' ／ 修論用の資料 Lv.'+t.slides+'／10。';
    add('thesis','slides',label,desc+(m.career.deferred?'来年度の測定に向けて、説明の流れを考えよう。':'発表は'+MX.date(defense)+'。'),draft&&t.slides>=3?(m.career.deferred?'構成案は完成。次の実験で調べたいことを整理しよう。':'構成案は完成。次は修士の図を2枚そろえよう。'):t.slides>=10&&!t.draft?'すでにLv.10':'');
   }
 }
 if(canRehearse(s))add('thesis','rehearse',t.rehearsed?'修論発表をもう一度練習':'修論発表の通し練習',(t.rehearsed?'前に指摘されたところを直して、もう一度時間を計ってみよう。':rehearsalPartner(s)+'に図を見てもらい、質疑に備える。')+MLife.recorderNote(s));
 for(const e of m.meetings.list)if(booked(e)&&e.day>m.w)
   add('conference','cancel:'+e.day,e.name+(e.invited?'を辞退する':'の参加を取り消す'),MX.date(e.day)+'の予定を空ける。'+cancellationNote(e),'',true);
 const peer=exchangePartner(s);
 if(peer)add('conference','exchange','後輩と図を交換して練習',peer.name+'さんと交代で図を読む。発表力と解析力を磨く。1週。');
 add('conference','practice','発表練習','本番のつもりで通し練習。'+MLife.recorderNote(s));
 add('conference','seminar','院生ゼミに参加','気になる論文を持ち寄って、みんなで式や図を読み解く。');
 return a;
}
// Remember which project was rehearsed, not just how many weeks have
// passed. A fixed talk follows its saved deck even after a topic switch.
const firstDoctoralTips=[
 '一枚目の話、もう少し聞いていいですか？　そこから今の実験にどうつながったんでしょう。',
 'この言葉、うちの研究室以外でも使うんですか？　入った頃、意味が分からなくてこっそり調べたんです。',
 'さっき質問したときの説明、そのまま入れてほしいです。私にも分かったので。',
 '最後に結論を聞いてから最初に戻ったら、よく分かりました。最初に少しだけ結論を言ってみたらどうでしょう。'
];
const laterDoctoralTips=[
 '最初の一枚で、何を知りたいか伝わってきました。',
 '今の言い換え、いいですね。初めて聞く人にも通じそうです。',
 'そこ、図を指した瞬間に分かりました。',
 '結論を先に聞くと、どこに注目すればいいか分かりますね。',
 'いちばん後ろに座ってみます。そこからも軸の数字が読めるかな。',
 '今の間、ちょうどよかったです。図を見る時間がありました。',
 'どこまで測って、どこからが予想か、今の説明だとよく分かります。',
 '同じ結果を一文で言うとしたら、どうなりますか？',
 '質問を受けてから図に戻るところ、もう一度お願いします。',
 'その予想が外れたら、どんな図になりますか？',
 '途中で一度、聴いてる人の方を見てもらえるとうれしいです。',
 'さっき一番声が弾んだところ、もう少し聞きたいです。',
 'もう半分の時間しかなかったら、どの図を残しますか？',
 '最後に最初の問いに戻ると、すっと頭に入りますね。',
 '今の答え、短いのに知りたいことが全部入ってました。',
 '次は私が図を説明してみますね。違ったら止めてください。'
];
const laterMastersTips=[
 '最初の一枚で、どんな実験か見えてきたよ。',
 '今の言い方、いいね。初めて聞いたときにそう教えてほしかったな。',
 'さっき迷ったところ、今度は指してくれたから分かったよ。',
 '今の速さなら、図を見ながら説明も聞けるね。',
 '一番後ろの席で聞いてみるね。軸の数字、ここから読めるかな。',
 '次は図を隠して説明してみて。どんな形か、聞いた通りに描いてみるよ。',
 'どこからが予想なのか、今の説明でよく分かったよ。',
 'この結果、一言で後輩に伝えるとしたら何て言う？',
 'さっき途中で質問したところ、そこからもう一度聞いていい？',
 '今の予想が外れたら、図のどこが変わるかな？',
 'さっきからずっと図と目が合ってるよ。こっちも見て。',
 '今、一番楽しそうに話してたところ、もうちょっと聞きたいな。',
 '持ち時間が半分だったら、どの図を残す？',
 '最後に最初の問いに戻ると、答えがすっと頭に入ってくるね。',
 'さっきの答え、短くてよかったよ。あれならもう一つ質問できるね。',
 '今度はこっちが図を説明してみるね。違ったら止めてよ。'
];
const startingDoctoralTips=[
 '最初に何を確かめる実験か、教えてもらえますか？',
 'こんな結果になりそう、っていう予想も聞いてみたいです。',
 'どんな物質か、今の説明でイメージできました。',
 '何と比べたら、予想どおりだったか分かりますか？',
 '準備で一番大変なのはどこですか？　そこから聞きたいです。',
 'どんなグラフになりそうか、黒板に描いてもらってもいいですか？',
 'どうしてその測り方にしたんですか？',
 'もし予想と逆の結果が出たら、最初に何を確かめますか？'
];
const startingTips=[
 'まず研究の目的を聞かせて。それが分かったら、これからどんな測定をしたいか教えてよ。',
 '最初の測定で、どんな結果が出そう？　予想を聞かせて。',
 '今の説明を聞いて、どんな物質か想像できたよ。',
 '何と比べたら、予想どおりかどうか分かるかな？',
 '準備でいちばん苦労しそうなのはどこ？',
 '黒板に、どんなグラフになりそうか描いてみない？',
 'その測り方を選んだ決め手、私にも分かるように教えて。',
 '予想と逆の結果が出たら、最初に何を確かめようか。'
];
const theoryStartingTips=[
 'まず研究の目的を聞かせて。どんな模型から始めるつもり？',
 '最初の計算で、どんな結果が出そう？　予想を聞かせて。',
 '今の説明で、どんな系か想像できたよ。',
 'どの物理量を計算すれば、予想を確かめられるかな？',
 'この近似がいちばん効きそうなのはどこ？',
 '黒板に、どんなグラフになりそうか描いてみない？',
 'その計算手法を選んだ決め手、私にも分かるように教えて。',
 '予想と逆の結果が出たら、最初に何を確かめようか。'
];
const theoryDoctoralTips=startingDoctoralTips.map((text,i)=>({
 0:'最初の計算で何を確かめたいか、教えてもらえますか？',
 2:'どんな模型か、今の説明でイメージできました。',
 6:'どうしてその計算手法にしたんですか？'
})[i]||text);
// The junior's sketch is a rehearsal prop. Never add it to a project,
// a paper, the list of conference results or the publication requirement.
const sketches={
 theory:{title:'収束の確認',x:'反復回数',y:'残差',xs:[0,50,100],points:[1,.61,.5,.36,.21,.11,.07,.05,.05,.05,.05],
  question:'残差が小さくなりました。もう収束と言えますか？',check:'最後の数値を収束条件と比べよう',control:'初期値も変えて確かめよう',result:'許容誤差より大きいままですね。',again:'違う解に落ちることもありますね。'},
 theory2:{title:'有限サイズと励起',x:'1 / L',y:'励起エネルギー',xs:[0,.1,.2],points:[.05,.09,.13,.17,.2,.27,.32,.41,.5,.61,.71],
  question:'大きな格子でも励起にギャップが残るでしょうか？',check:'外挿範囲を変えてみよう',control:'境界条件を変えてみよう',result:'切片の誤差も示します。',again:'周期境界でも比べてみます。'},
 home2:{title:'磁化の回復',x:'待ち時間 (ms)',y:'規格化磁化',xs:[0,10,20],points:[0.02,0.2,0.36,0.48,0.57,0.63,0.71,0.76,0.79,0.84,0.86],
   question:'待ち時間はここまでで十分でしょうか。最後の点、まだ少し上がっています。',
   check:'長時間側の残差が偏らないか見よう',control:'待ち時間をもっと長くして測ろう',
   result:'最後の数点が同じ側にずれます。平衡値を固定した影響か、確かめます。',again:'最後の点を平衡値と決めずに、飽和するところまで測ってきます。'},
 macro2:{title:'磁化の山',x:'温度 (K)',y:'規格化磁化',xs:[2,4,6],points:[0.28,0.32,0.43,0.59,0.78,1,0.96,0.83,0.75,0.70,0.63],
   question:'山の位置を4.00 Kと書いたら、そんなに細かく読めるの、と聞かれました。',
   check:'両隣の点の温度も示そう',control:'山の近くを細かく測り直そう',
   result:'両隣までは0.4 Kもあるんですね。図と一緒に温度の刻みも書きます。',again:'4 Kの少し上に頂点があるかもしれませんね。そこを細かく測ってみます。'},
 beam2:{title:'フェルミ準位での強度',x:'放出角 (°)',y:'規格化強度',xs:[-10,0,10],points:[0.1,0.15,0.44,0.97,0.36,0.12,0.18,0.46,0.72,0.27,0.09],
   question:'二つの山が違う高さです。右側のバンドは電子が少ないんでしょうか？',
   check:'強度と分散の交差位置を見分けよう',control:'光の偏光を変えて比べてみよう',
   result:'横軸に注目ですね。バンドがフェルミ準位を横切る角度を確かめます。',again:'偏光で山の高さが入れ替わるかもしれませんね。次のビームタイムで試します。'},
 home:{title:'共鳴線のすそ',x:'周波数差 (kHz)',y:'強度',xs:[-50,0,50],points:[0.07,0.09,0.19,0.42,0.81,1,0.79,0.56,0.44,0.17,0.09],
   question:'右側に肩があるんです。ピークは二本、と書いてもいいでしょうか？',
   check:'一本で合わせて残差を見てみよう',control:'同じ条件で積算を増やしてみよう',
   result:'一本で合わせると、肩のあたりでずれが続きます。二本で合わせた残差とも比べますね。',
   again:'積算を増やしたら、肩の形が残るか見ます。線の本数を決めるのはそれからですね。'},
 macro:{title:'抵抗が下がる温度',x:'温度 (K)',y:'規格化抵抗',xs:[1,2,3],points:[0,0.01,0.01,0.06,0.25,0.71,0.84,0.92,0.96,0.98,1],
   question:'転移の温度を一つだけ書こうとしたら、読む人によって答えが違ったんです。',
   check:'低下の始まりと中点を両方記そう',control:'変化の大きい温度で点を増やそう',
   result:'同じ図でも二つの値が出ますね。図の説明に、どちらを使ったか書きます。',
   again:'点の間が空いてるところですね。中点の前後を細かく測って、誤差も見積もります。'},
 beam:{title:'フェルミ準位近くの強度',x:'エネルギー (meV)',y:'強度',xs:[-40,0,40],points:[0.38,0.62,0.89,1,0.7,0.34,0.15,0.06,0.03,0.02,0.01],
   question:'ゼロの近くで強度が落ちました。ギャップが開いたって言えますか？',
   check:'金のフェルミ端で原点を見直そう',control:'同じ波数で温度を変えて比べよう',
   result:'まずゼロの位置ですね。装置の分解能と占有率の影響も確かめてみます。',
   again:'温度で占有率も変わりますね。同じ波数のスペクトルを並べてから考えます。'}
};
function exchangePartner(s){
 const m=s.m,p=m.projects[m.active];
 if(!m.doc||!p?.figs.length)return;
 const peers=MSocial.members(s).filter(v=>['4回生','M1','M2'].includes(v.year));
 return peers.find(v=>v.id===m.doc.swap?.actor)||peers.find(v=>m.social.mentored?.[v.id])||peers[0];
}
function exchange(s,choice){
 const m=s.m,doc=m.doc;
 if(choice==null){
   const peer=exchangePartner(s);if(!peer)return;
   const p=m.projects[m.active],last=doc.swap;
   const i=last?.project===m.active?(last.i+1)%p.figs.length:p.figs.length-1;
   const repeat=last?.actor===peer.id&&last.done;
   const key=repeat&&last.key===m.lab?m.lab+'2':m.lab,sketch=sketches[key];
   doc.swap={actor:peer.id,project:m.active,i,week:m.w,key};
   const intro=repeat?'前の「'+sketches[last.key||m.lab][last.done]+'」、ノートに残しました。今日はこの図です。':'先輩、今日は私の図からでいいですか？';
   const q=MX.ask(s,peer.id,intro+'　'+sketch.question,[
     C('exchange:check',sketch.check),C('exchange:control',sketch.control)],'classroom','後輩と図を交換');
   q.sketch=key;
   return;
 }
 const pair=doc.swap;
 if(!pair||pair.done||pair.week!==m.w||!['check','control'].includes(choice))return;
 const sketch=sketches[pair.key||m.lab];
 pair.done=choice;
 MX.gain(s,'talk',3);MX.gain(s,'analysis',1);MX.gain(s,'energy',-4);MX.bond(s,pair.actor,1);
 const p=m.projects[pair.project],f=p.figs[pair.i];
 const prompt=venueQuestion(p,choice==='control',slideFocus(p,f));
 MX.say(s,pair.actor,choice==='check'?sketch.result:sketch.again,'classroom','後輩の図を読む');
 const q=MX.say(s,pair.actor,'今度は私が質問する番ですね。先輩の図'+(pair.i+1)+'ですが、'+prompt[0],'classroom','役割を交代');
 q.figure={project:pair.project,index:pair.i};
 MX.say(s,'me',prompt[1]+'。……自分の図を人に読んでもらうと、説明を飛ばしていたところが分かるなあ。','classroom','自分の図を説明する');
}
function practiceFeedback(m,index,saved,masters){
 const book=m.meetings.coaching??={},role=m.doc?'doctor':'master';
 const log=book[role]??={intro:0,later:0,plans:0,updates:0,topics:{}};
 const p=m.projects[index],lead=saved?.focus?.title||p.figs.at(-1)?.title;
 if(!lead){
   const tips=p.kind==='theory'?(m.doc?theoryDoctoralTips:theoryStartingTips):m.doc?startingDoctoralTips:startingTips;
   return tips[log.plans++%tips.length];
 }
 const prev=log.topics[index],level=saved?.slides||0;
 log.topics[index]={lead,level};
 if(prev&&lead!==prev.lead)
   return m.doc?'今度の「'+lead+'」、どこに注目すればいいですか？':'「'+lead+'」を見せるとき、まずどこを指す？';
 if(prev&&level>prev.level){
   const praise=m.doc?['前より、最初の一枚で言いたいことが分かりました。','資料を直したんですね。さっきの図、ぐっと読みやすくなりました。','今度は説明を聞きながら、図の中の数字まで追えました。']:
     ['前より、最初の一枚で言いたいことが分かったよ。','今度の資料、説明を聞きながら図を追いやすいね。','さっきの図、前よりゆっくり眺められたよ。'];
   return praise[log.updates++%praise.length];
 }
 const opening=m.doc?firstDoctoralTips:masters;
 if(log.intro<opening.length){
   const i=log.intro++;
   if(p.kind==='theory'&&m.doc&&!i)return '一枚目の話、もう少し聞いていいですか？　そこから今の模型にどうつながったんでしょう。';
   if(p.kind==='theory'&&!m.doc&&i===4)return '今度はこっちが初めて聞く人の役ね。どうしてその模型を選んだんですか？';
   return opening[i];
 }
 const tips=m.doc?laterDoctoralTips:laterMastersTips;
 const i=log.later++%tips.length;
 return p.kind==='theory'&&!m.doc&&!i?'最初の一枚で、どんな計算か見えてきたよ。':tips[i];
}
// Count visits to the conference, including repeat posters, across the
// master's/doctoral transition. Applications, withdrawals and invited
// lectures have their own scenes and do not count as conference visits.
function internationalArrival(s,e){
 if(!e.international||e.invited||e.arrivalShown)return;
 e.arrivalShown=true;
 const m=s.m,visits=m.talks.filter(t=>t.international&&!t.invited).length;
 const scene=(actor,line,title)=>MX.say(s,actor,line,'classroom',title);
 if(!visits){
   const senior=MSocial.members(s).find(p=>/^D[1-3]$/.test(p.year)&&Number(p.year[1])>m.y-2);
   scene('me','うわ、もうこんなに人が……。先生、あの、受付までご一緒してもいいですか？','初めての国際会議');
   scene('prof','もちろん。あそこの「Registration」って書いてあるところだよ。参加登録の確認メール、出せる？');
   scene('me','「はい。……あれ、さっきまで開いてたのに」　メールを探しながら、'+(senior?'先生と先輩':'先生')+'の後ろを恐る恐るついていった。');
   scene(senior?.id||'prof','ゆっくりで大丈夫。ほら、もう名札が用意してあるよ。自分の名前、見つけた？');
   scene('me','あ、あった！　名前の下に、大学名も英語で入ってる。……本当に国際会議に来たんだなあ。');
 }else if(visits===1){
   scene('me','先生、受付はあっちです。名札をもらったら、先にポスターを貼ってきますね。','今度は自分が先に');
   scene('prof','あれ、もう会場の場所も分かったの？');
   scene('me','はい、さっき入口のスタッフに聞いて……あれ？　今、英語で聞くのに、頭の中で一度も練習しなかった。');
   scene('me','初めてのときは、先生の後ろをついて歩くのが精いっぱいだったのに。自分もずいぶん慣れてきたな。');
 }else if(visits%2===0){
   scene('me','入口で、ポスターの筒を抱えた人がきょろきょろしている。……初めて来たときの自分みたいだ。','受付までご一緒に');
   scene('me','“Looking for registration?”　そう声をかけると、ほっとした顔でうなずいてくれた。');
   scene('me','一緒に受付まで歩くうちに、研究の話で盛り上がった。あとであの人のポスターも見に行こう。');
 }else{
   scene('me','名札を受け取ったところで、向こうから手を振られた。あっ、前の国際会議でポスターを見てくれた人だ！','名札を見る前に');
   scene('me','“Good to see you again!”　近況を話しながら、今日の発表場所を教え合った。');
   scene('me','前は英語で名前を言うだけで緊張してたのに。今は、研究の続きを話せるのが楽しみだ。');
 }
}
function doAction(s,id){
 const [,cmd,opt]=id.split(':'),m=s.m,t=m.thesis,mt=m.meetings;
 switch(cmd){
  case 'exchange':return exchange(s);
  case 'readingPlan':return trialPrompt(s,true);
  case 'reserve':{
    const plan=sessionPlan(s);
    if(plan?.alt){
      reserveSessions(s,[plan.alt]);
      MX.say(s,'me',plan.label+'のフォルダに「'+plan.alt.title+'」を入れた。これで、前の研究から今のテーマに移った理由も話せる。','room','予備のスライド');
    }
    return;
  }
  case 'backup':backupPicker(s);return;
  case 'theme':chooseTheme(s,false);return;
  case 'cancel':{
    const e=mt.list.find(x=>x.day===Number(opt)&&booked(x));
    if(e&&e.day>m.w){
      withdraw(s,e);
      if(e.invited&&m.doc)globalThis.DDegree?.reminder?.(s,true);
    }
    return;
  }
  case 'write':{
    if(m.y!==2||manuscriptReady(t)||t.failed||m.w>deadlines(s).due)return;
    const figures=MScience.thesisFigures(s);
    if(figures.length<2)return;
    if(!t.progress&&!t.mainChosen&&chooseTheme(s,true))return;
    bind(s);
    rememberSubject(s);
    const n=t.progress++;
    const first=MScience.thesisFigures(s,t.project)[0]||figures[0];
    if(n>=2)recoverFiles(s);
    MX.gain(s,'energy',MLife.has(s,'mug')?-4:-6);
    MX.gain(s,'read',2);
    const detail=['「'+t.title+'」。最初の問いを一文にまとめると、必要な文献が見えてきた。','後輩がこれだけで実験を再現できるように、装置の設定と測定手順を図にした。',n===2?continuedThesis(m)?'卒研で残った問いに、修士で取ったデータがどう答えるかを書き添えた。':t.projects?.length>1?'主題ごとに図を並べて、次の実験に進んだきっかけを書き添えた。':'「'+first.title+'」をはじめ、修士で作った図を並べた。'+defenseAdvice(evidence(s,t.project)):'','謝辞を書きながら、最初に実験室を案内してもらった日のことを思い出した。'][n];
    MX.say(s,'',detail,'room','修論 '+t.progress+'/4　'+chapters[n]);
    if(t.progress===4){
      t.completedWeek=m.w;t.evidence=thesisEvidence(s);
      t.submittedFigures=thesisRefs(s);
      t.submittedLevels=t.submittedFigures.map(r=>r.edition?.lv??m.projects[r.project].figs[r.index].lv);
      if(t.evidence.subject&&!(t.projects?.length>1))t.title=t.evidence.subject;
      // Attach the finished figures directly to legacy slides without a draft flag.
      t.draft=!!(t.slides&&t.draft);
      const notice=t.slides&&!t.draft?updateSlides(m,t.submittedFigures):'';
      const deadline=m.w===deadlines(s).due;
      t.results=submittedResults(m);
      const advice=t.draft?'構成案に結果の図を入れよう。':!t.slides?'次は発表のスライドを作ろう。':
        t.rehearsed?'練習した順番で発表しよう。':'発表の練習もしておこう。';
      const next=deadline?'今週が締切だ。印刷して先生のところに行こう。':
        '提出は'+submissionDate(s)+'。'+(notice?'':advice);
      MX.say(s,'me','よし、修論を書き上げた！　これでひと安心。'+next+notice,'room','修論の原稿完成');
      if(deadline)submitThesis(s);
      if(t.draft){
        const [first,second]=t.submittedFigures.map(r=>m.projects[r.project].figs[r.index].title);
        MX.ask(s,'me','修論の「'+first+'」と「'+second+'」。発表では、どっちから見せよう？',[
          C('insert:normal','一枚目から順に見せる',first),C('insert:lead','二枚目から話を始める',second)
        ],'room','構成案に結果を入れる');
      }
    }
    return;
  }
  case 'slides':{
    if(m.y!==2||m.w>=deadlines(s).defense||t.failed||t.presented)return;
    const before=t.slides;
    const refs=manuscriptReady(t)&&t.slideFigures?.length?t.slideFigures:thesisRefs(s);
    const draft=!manuscriptReady(t)&&refs.length<2;
    if(!draft)bind(s);
    t.draft=draft;
    const notice=updateSlides(m,t.draft?[]:refs);
    if(!t.draft&&!manuscriptReady(t))t.title=thesisTitle(m);
    if(!t.draft){
      // Defense slides have their own work history. Updating them never
      // imports a B4 deck or changes an upcoming conference presentation.
      const growth=MX.slideGain(s,t.slides);
      const bonus=t.slides+growth<10&&MLife.use(s,'tablet');
      MX.gain(s,'talk',MX.int(s,2,4)+(bonus?2:Number(MX.has(s,'slides-guide'))));
      MX.gain(s,'energy',-4);
      t.slides=Math.min(10,t.slides+growth+(bonus?2:0));
    }else{
      t.slides=Math.max(t.slides,Math.min(3,t.slides+MX.slideGain(s,t.slides)));MX.gain(s,'talk',2);MX.gain(s,'energy',-4);
    }
    const review=!t.draft?[
     '最後の一枚に、いちばん伝えたいことを一文で書いた。',
     '図を二回り大きくした。教室の後ろから見ても、これなら軸の数字が読める。',
     '途中の説明を一枚、予備に回した。これで、いちばん面白いところに時間を使える。',
     '声に出して読んでみる。……この二枚、逆にしたほうが話が通じるな。',
     '最初に立てた問いに、最後の一枚でちゃんと答えられてる。よし。',
     '図中の色と凡例をそろえた。指し棒がなくても、どの線の話か分かりそうだ。'
    ]:['まずは研究の背景と測定方法をまとめた。修論の図がそろったら、ここに入れよう。','装置の説明に模式図を入れた。あとは、結果の図を並べてから考えよう。','手順の説明はこれで十分かな。修論を書き上げたら、結果の図を入れよう。'];
    const q=MX.say(s,'me',sceneLine(m,id,review),'room',t.draft?'修論スライドの構成案':'修論発表の準備');
    (q.changes??=[]).push(G.levelChange('slides',t.draft?'修論スライド構成案':'修論発表スライド',before,t.slides));
    if(notice)q.text=notice;
    if(!t.draft&&t.slideFigures.length)thesisFigure(m,q,t.slideFigures[0]);
    return;
  }
  case 'defend':{
    if(!t.submitted||!t.slides||t.draft||t.presented)return;
    // Preserve defenses already authorized in older saves.
    t.slideFigures??=thesisRefs(s);
    const e=t.evidence??=evidence(s,t.project);
    rehearsalMemory(s,'thesis');
    const intro=MX.say(s,'me','「'+t.title+'」について発表します。よろしくお願いします。','classroom','修士論文発表会');
    if(defenseLead(m))thesisFigure(m,intro,defenseLead(m));
    else if(m.projects[t.project].figs[e.index])intro.figure={project:t.project,index:e.index};
    quiz(s,true);return;
  }
  case 'rehearse':
  case 'practice':{
    const thesis=cmd==='rehearse'&&canRehearse(s);
    if(cmd==='rehearse'&&!thesis)return;
    if(thesis&&!manuscriptReady(t))bind(s);
    const p=m.projects[thesis?(defenseLead(m)?.project??t.project):m.active];
    const recorded=MLife.use(s,'recorder');
    MX.gain(s,'talk',MX.int(s,3,5));MX.gain(s,'energy',-4);
    const rehearsal=[
      '時間が来たらベルを鳴らすね。最後の一枚まで行けなくても、一番言いたいことは伝えてみて。',
      '今の説明、図を指しながらもう一度聞かせて。どの線を見たらいいか、途中で迷っちゃった。',
      '最初の一分、少しゆっくり話してみない？　聞いてる方も、そこで気持ちが落ち着くから。',
      'さっき質問に答えてくれたときの言い方、分かりやすかったよ。そのまま本番で使えるんじゃない？',
      '今度はこっちが初めて聞く人の役ね。そもそも、どうしてその物質を選んだんですか？',
      '時計を見ないで、最後まで一度通してみようか。タイムはこっちで計っとくよ。'
    ];
    if(thesis){
      const e=defenseFocus(m,t.evidence||evidence(s,t.project));
      const first=!t.rehearsed;
      t.rehearsed=true;
      const q=MX.say(s,friend(s),first?rehearsalFeedback(e):sceneLine(m,id,rehearsal),'classroom','修論発表の通し練習');
      globalThis.MPaper?.helped?.(s,p,q.actor,'practice');
      if(defenseLead(m))thesisFigure(m,q,defenseLead(m));
      else if(p.figs[e.index])q.figure={project:t.project,index:e.index};
      const prompt=defenseQuestion(p,e,true,t);
      MX.say(s,'me',recorded?'録音を聞き直した。「'+prompt[0]+'」って聞かれたとき、一瞬詰まってる。次は「'+prompt[1]+'」から話そう。':first?'自分では分かってるから、説明を飛ばしてた。今のところだけ、もう一度聞いてくれる？':'今度はベルの前に結論まで話せた。質問の時間も、これなら残せそう。','classroom');
      return;
    }
    const next=mt.list.find(e=>e.status==='present'&&e.day>m.w);
    const index=next?.project??m.active,topic=m.projects[index],saved=next?.fixed||deck(m,index);
    const prompt=recorded&&(topic.figs.length?talkQuestion(m,topic,{...next,...saved}):topic.kind==='theory'?
      ['最初の計算では、何を基準にしますか？','答えが分かっている極限で、計算結果を確かめます']:
      ['最初の測定では、何を基準にしますか？','ほかの条件をそろえて比べられるよう、まず基準となるデータを取ります']);
    const line=!recorded?practiceFeedback(m,index,saved,rehearsal):m.doc?
      '録音を戻していいですか？　「'+prompt[0]+'」って聞かれたら、さっきの「'+prompt[1]+'」って答えが分かりやすかったです。':
      '録音、ここから聞いてみて。「'+prompt[0]+'」って聞かれたら、「'+prompt[1]+'」と答えてみるのはどう？';
    const helper=friend(s);
    globalThis.MPaper?.helped?.(s,topic,helper,'practice');
    MX.say(s,helper,line,'classroom','発表練習');
    return;
  }
  case 'seminar':{
    MX.gain(s,'study',MX.int(s,3,5)+Number(!!MX.has(s,'practice')));MX.gain(s,'read',2);MX.gain(s,'energy',-4);
    const seminar=[
      '「容易に導ける」と書いてある式に、黒板二枚とゼミの時間を丸ごと使った。……どこが容易やねん。',
      '本文で見つからなかった測定条件、図の説明の最後に小さく書いてあった。そこかあ。',
      '同じ記号が、こっちの論文では角周波数で、あっちでは周波数。どうりで計算が合わないわけだ。',
      '論文を閉じて、図だけ見ながら説明してみた。分かったつもりだったところで、見事に言葉が詰まった。',
      '「この近似、どこまで使えるんやろ」。式に実際の数値を入れたら、みんなで顔を見合わせる結果になった。',
      '遠慮しながら質問したら、あちこちから「そこ、自分も分からんかった」。もっと早く聞けばよかった。',
      '前に撮った板書の写真が役に立った。気になっていた符号、最初の定義から違ってたんだ。',
      '今日の論文、参考文献の一本がやたら面白い。気づけば来週の担当に立候補していた。'
    ];
    MX.say(s,'me',sceneLine(m,id,seminar),'classroom','院生ゼミ');return;
  }
  case 'beam1':{
    if(thesisSeason(m))return;
    const shifts=[
      '初めてやね。まずは私の隣で見てて。試料を替えた時刻は、ここのノートに残すんよ。',
      '前のシフトから引き継いだ条件、いっぺん一緒に確認しよか。試料の順番はこの表の通りね。',
      '今日は交代でご飯に行こう。戻ってきたら、今度はそっちが記録をお願い。',
      'こっちの画面、前回のデータを出してるよ。比べながら測れるようにしてみた。',
      '今回は引き継ぎメモ、任せてもいい？　次の人が迷わないように、設定を残しておいてね。',
      '測る順番、ちょっと相談しよ。時間が足りなくなったら困る条件は、先に押さえておこう。',
      '記録の取り方、ずいぶん慣れたね。あとで後輩にも教えてあげて。',
      '今日の当番表、取っておこうかな。こうやって一緒にシフトに入るのも、もう何回もないしね。'
    ];
    if(m.doc){
      const logged=MLife.has(s,'logger');
      const first=!mt.doctorShift;
      mt.doctorShift=true;
      const line=first?'「最初は隣で見てて。試料を替えた時刻は、ここに残すんよ」……晴海さんの言い方が、そのまま口から出た。':sceneLine(m,id,[
        '夜勤の交代前、後輩に条件を読み上げてもらった。あれ、温度の順番が逆や。助かった！',
        '測定の合間に、次の班が使う画面を準備した。前のシフトの人がいつも開いてくれていたやつだ。',
        '「どこまで測れたら成功ですか？」。うん、先にそこを決めておかんと、いくら時間があっても足りへんね。',
        '順番に食堂へ行くことにした。戻ってきたら、後輩がもう次の試料の記録欄を作ってくれていた。',
        '交代の時刻に、ぴったり同じ条件で一度重ねておいた。あとから二つの班のデータをつなげるためだ。'
      ]);
      MX.say(s,'me',line+(logged?'　ログは自動で残るし、交代まで少し休めそうだ。':''),'lab','施設実験　1/2');
      MX.gain(s,'energy',logged?-2:-5);
    }else{
      MX.say(s,'beamD',shifts[Math.min(mt.trips,shifts.length-1)],'lab','施設実験　1/2');
      MX.gain(s,'energy',-5);
    }
    return;
  }
  case 'beam2':
    if(thesisSeason(m))return;
    mt.trips++;MScience.facility(s);clearBeam(mt);
    return;
  case 'venue':{
    const e=mt.list.find(e=>e.day===m.w&&booked(e));
    if(!e)return;
    const p=m.projects[e.project];
    const slides=p&&(e.fixed||deck(m,e.project));
    if(skipExpired(s,e,slides))return;
    if(e.status==='present'&&!slides){withdraw(s,e);return;}
    mt.attended=m.w;
    MX.gain(s,'energy',-5);
    if(e.status==='present'&&slides){
       internationalArrival(s,e);
       Object.assign(e,slides);
       e.focus??=slideFocus(p,p.figs.find(f=>e.title.endsWith(f.title)));
       e.results??=p.slideResults??slideResults(p);
       presentTitle(m,e,p);
       rehearsalMemory(s,'venue');
       // Honour repeat bookings made before the evidence check as a workshop.
       if(e.invited&&(e.tutorial||!freshInvitation(m,e.international,e.project,slides))){
         e.tutorial=true;e.title='図の読み方入門　'+e.title;
         MX.say(s,'me','「図の説明を隠してみます。軸の目盛りと単位だけで、どこまで読み取れますか？」。学生たちが手元の図に気づいたことを書き込んでいく。','classroom',e.title);
       }
       const invited=e.tutorial?'「測定条件も分からないと、比べていいのか迷います」。私もそうだった。今度は条件を一つずつ見せてみよう。':e.international?'座長が英語で名前を読み上げた。深呼吸して、最初のスライドを映す。「'+e.title+'」。':'本日はお招きいただき、ありがとうございます。「'+e.title+'」の話をします。まず、研究を始めた頃のことから。';
       const opening=invitedOpening(s,e,p);
       const intro=MX.say(s,'me',e.opening?'本日はお招きいただき、ありがとうございます。まず、結論の根拠になる「'+e.focus.title+'」をご覧ください。':e.invited?invited:(e.international?'英語でのポスター発表。最初の一人が足を止めてくれた。':'「'+e.title+'」について発表します。')+(e.international?'「'+e.title+'」の図を指して説明した。':''),'classroom',e.name);
       const index=leadIndex(m.projects[e.project],e.focus);
       if(e.focus.overlay)intro.comparison={project:e.project,manual:true,...e.focus.overlay,
         ...(e.focus.mode==='resist'?{tcCriterion:e.focus.slope?'peak':'onset'}:{})};
       else if(index>=0&&e.focus.edition!==null){
         intro.figure={project:e.project,index};
         intro.plotVersion='発表資料';
         intro.versionLv=e.focus.edition?e.focus.edition.lv:e.focus.versionLv;
         if(e.focus.edition)intro.figure.edition=e.focus.edition;
       }
       quiz(s,false,e);
       // The command dispatcher isolates the rest of the queue while
       // responding. Hold these three scenes until the choice is made.
       if(opening)e.openingScenes=m.queue.splice(m.queue.indexOf(opening));
    }else listen(s,e);
    globalThis.MPaper?.readerEncounter?.(s,e);
    return;
  }
 }
}
function thesisSummary(s){
 const m=s.m,t=m.thesis,{due,defense}=deadlines(s);
 const status=t.failed||((t.submitted?'提出済み':manuscriptReady(t)?'原稿完成':t.progress+'/4章')+'・'+
   (t.presented?'発表済み':t.draft?'スライド構成案':t.slides?'資料Lv.'+t.slides:'資料未作成'));
 const label='修士論文　'+status,heading=t.title?t.title+'\n':'';
 const extra=backupLabel(m,t.qaSlide);
 const slide=extra?'\n予備スライド　'+extra:'';
 if(m.done&&!t.presented)return [label,heading+(t.submitted?'提出済み。発表は未実施。':'未提出。')+slide];
 if(!defenseExpected(s))return [label,heading+thesisHint(s)];
 const dates='提出 '+MX.date(due)+' ／ 発表 '+MX.date(defense)+'\n';
 const next=t.presented?(t.evidence?defenseAdvice(defenseFocus(m,t.evidence)):'修論の質疑応答を終えた。'):
   m.y===1?'M2に執筆4週と修論スライド1週。原稿は提出週に自動で提出する。':
   (manuscriptReady(t)?thesisHint(s):'今週を含めて残り'+Math.max(0,due-m.w+1)+'週。執筆にあと'+(4-t.progress)+'週。')+
   (t.draft?'　修論の原稿が完成したら構成案に図を入れよう。':t.slides?'　発表資料は準備済み。':'　発表前週までに修論スライド1週も必要。');
 return [label,heading+(!manuscriptReady(t)?thesisHint(s)+'\n':'')+dates+next+slide];
}
function summary(s){
 const m=s.m,mt=m.meetings,credited=new Set(creditedTalks(m));
 const ended=MX.finished(s);
 const future=ended?[]:mt.list.filter(e=>e.day>=m.w&&!['skip','done','listened'].includes(e.status)).map(e=>
  e.name+'　'+MX.date(e.day)+'　'+(e.status==='present'?'発表・'+(e.fixed?.title||m.projects[e.project].title)+(expiredTalk(m,e)?'（新しい成果が必要）':''):e.status==='listen'?'聴講':'申込 '+MX.date(e.invite)));
 const ret=[
   m.doc?['博士論文',DDegree.summary(s)]:thesisSummary(s),
   ...(!ended?[['これからの学会・研究会',future.join('\n')||'今後の参加予定はありません。']]:[]),
   ['発表記録　'+m.talks.length+'件',m.talks.map(e=>(e.y?MX.grade(e.y):'4回生')+' '+e.name+'　'+talkTitle(m,e)+(!credited.has(e)?'（再発表）':'')+(e.award?'　'+e.award:'')+
      (e.followed?'\n　'+e.followed:'')+(e.plan?'\n　'+(e.outcome?'確かめたこと　'+e.outcome:'会場でのメモ　'+e.plan):'')+
      posterNote(e)).join('\n')||(ended?'発表の記録はありません。':'発表の申込後、対象のテーマで図入り資料を用意しよう。')]
 ];
 if(ended){
   const attendance=mt.list.filter(e=>e.status==='listened'||e.listenCancelled||e.cancelled||e.missed||booked(e));
   if(attendance.length)ret.push(['聴講・不参加の記録',attendance.map(e=>MX.date(e.day)+'　'+e.name+'　'+
     (e.status==='listened'?'聴講':e.listenCancelled?'聴講取り消し'+(e.cancelledOnLeave?'（療養）':''):
       e.cancelled?'取り下げ':e.missed?'未発表':'参加せず')).join('\n')]);
 }
 const notes=mt.list.filter(e=>e.memo);
 if(notes.length)ret.push(['聴講メモ　'+notes.length+'件',notes.map(e=>listeningRecord(m,e,ended)).join('\n')]);
 if(m.lab==='beam')ret.push(['施設実験に参加　'+mt.trips+'回',ended?'参加回数は修士課程からの累計。':'5・8・11・2月の第3〜4週。M2とD3は5・8月のみ。D3発表会を控えた年は11月も休み。研究会や夏の学校と重なったら第3週に選択。']);
 return ret;
}
globalThis.MEvents={phaseContent,fixedStatus,bookedTalks,talkTitle,thesisLevel,thesisFigure,defenseLead,splitAdvice,canRehearse,thesisFigureLabel,defenseMark,leadAdvice,revisionAdvice,sketches,readingOnSlides,handIn,submitThesis,beamDirections,beamTemps,bonusDirection,backup,planBeam,draftBeam,beamPairLabel,beamPlanning,expiredTalk,updateTooLate,sessionPlan,reserveSessions,slideStatus,reviewingTalk,reflect,partnerTarget,partnerPractice,rehearsalMemory,thesisSeason,beamStart,restoreMeetings,enterDoctor,paired,beamAhead,beamHint,rehearsalPartner,talkGroups,creditedTalks,slideResults,saveSlides,slideUpdate,thesisBudget,defenseExpected,thesisHint,init,week,after,actions,choose,doAction,summary,deadlines,blocked,calendar,ready};
})();

