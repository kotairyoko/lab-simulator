
/* From D2's conversation to offers. Nothing here changes the record of the
   master's job search. An offer applies to the following spring only. */
(()=>{
'use strict';
const rates={pd:[0,20,35,50],postdoc:[0,30,50,70],faculty:[0,10,20,40]};
const fields={
 pd:['学振PD','受入先でしか試せない実験'],
 postdoc:['ポスドク','共同研究に持ち込める手法'],
 faculty:['助教','学生と進める研究の計画']
};
// Keep the original host keys for interview topics and skills. A displayed
// university and lab name can change without changing the application.
const labs=[
 ['東雲大','高圧物性'],['白波研','低温計測','白波大'],['千歳大','物質合成'],
 ['橘大','超伝導'],['比良大','電子状態'],['青葉研','分光計測','青葉大']
].map(([host,field,university=host])=>({
 host,site:university+' '+field+'研',legacy:host+'・'+field,group:host+'の'+field+'グループ'
}));
const oldSites=new Map(labs.flatMap(l=>[[l.legacy,l.site],[l.group,l.site]]));
const sitePattern=new RegExp([...oldSites.keys()].join('|'),'g');
const labText=text=>typeof text==='string'?text.replace(sitePattern,name=>oldSites.get(name)):text;
// Labels were used as identifiers for early offers and in alumni records.
function destinationKey(label){
 const lab=labs.find(l=>label?.startsWith(l.site+' '));
 return lab?lab.legacy+label.slice(lab.site.length):label;
}
const hostOf=p=>p.host||labs.find(l=>p.name?.startsWith(l.site+' '))?.host||p.name?.split('・')[0];
// Prompts follow the host's research, not the order in which calls open.
// A response is remembered for the next message and for the eventual offer.
const research={
 '学振PD':{
   draft:'今の研究室で続けられることに線を引いた。消さずに残った一行が、受入先を選んだ理由になった。',
   edit:'受入先の先生から「最初の半年で何が分かる？」と返信が来た。最初の測定にしぼって計画を引き直した。',
   question:'研究室を移ることで、今の研究にどんな変化を期待しますか？',
   answers:[['今まで見えなかった量を別の手法で測ります','新旧の測定で比べられる量を整理したい。'],['別の分野の人と解釈を練り直します','まずは一番説明に困っている図を持っていこう。']]
 },
 '東雲大':{
   draft:'圧力とともに動く転移を、加圧前の状態からどう追うか。最初に測る条件を一つに絞った。',
   edit:'圧力を戻したときの測定も計画に加えた。上げるときと同じ道をたどるとは限らない。',
   question:'圧力を上げたら転移の幅が広がりました。最初にどう調べますか？',
   answers:[['圧力分布の影響を調べます','圧力のばらつきと転移幅を並べてみよう。'],['圧力を戻して測り直します','加圧と減圧で、同じところまで戻るか追いたい。']]
 },
 '白波研':{
   draft:'低温で一晩じっくり待つ意味を、装置を知らない人にどう伝えるか。温度の時間変化を添える案にした。',
   edit:'「十分に冷えてから」の一言を消した。何を見て測定を始めるか、判断の基準まで書いた。',
   question:'温度計の値が落ち着いても、信号がゆっくり変わります。どうしますか？',
   answers:[['待ち時間を変えて記録します','信号が落ち着くまでの変化も残しておこう。'],['測定による発熱を疑います','信号の強さと発熱の両方を見積もりたい。']]
 },
 '千歳大':{
   draft:'同じ手順で育てた結晶にも個性がある。どの結晶を測るか決めるまでの流れを一枚にまとめた。',
   edit:'ばらつきの小さい試料だけを選ぶと、隠れてしまう情報がある。比較用の試料を計画に戻した。',
   question:'同じ日に育てた結晶で測定結果が違います。どこから確かめますか？',
   answers:[['回折図を見比べます','物性の違いを構造の違いと照らし合わせたい。'],['結晶を取り出した位置を確認します','結晶の場所と測定結果が対応する図を作りたい。']]
 },
 '橘大':{
   draft:'超伝導の始まりをどこで判断するか。抵抗と磁化で定義が変わるところから計画を書き始めた。',
   edit:'「転移温度を比較する」と書いただけでは伝わらない。二つの測定で何が違って見えるかを足した。',
   question:'抵抗が消えても磁化の変化がごく小さい試料です。次に何を見ますか？',
   answers:[['比熱にも異常が出るかを調べます','試料全体の変化かどうか、比熱で確かめたい。'],['電流経路を変えて抵抗を比べます','どの経路で抵抗が下がるのか地図にしてみたい。']]
 },
 '比良大':{
   draft:'電子状態が変わったと考える根拠を二つ書いた。その二つを同じ試料で比べるのはどうだろう。',
   edit:'別の解釈でも説明できるところに印をつけた。どのデータがあれば区別できるだろう。',
   question:'同じ異常を説明できる模型が二つあります。どちらを調べますか？',
   answers:[['予想が分かれる条件を探します','二つの模型の予想を同じ軸で比べてみたい。'],['別の物理量も説明できるか調べます','一つの解釈でどこまでの測定を説明できるか調べたい。']]
 },
 '青葉研':{
   draft:'気にかかっているのはスペクトルの肩だ。強いピークの陰にある変化をどう確かめるか、順を追って書いた。',
   edit:'分解能について一行追加。どこまで分かれていれば二本のピークと見なせるか、先に見積もっておこう。',
   question:'一本に見えるピークに小さな肩があります。何を確かめますか？',
   answers:[['装置の分解能と比較します','肩の大きさが分解能でどう変わるか調べよう。'],['温度を変えて形を追います','ピークと肩が同じように動くか確かめたい。']]
 }
};
const theoryPD={
 ...research['学振PD'],
 edit:'受入先の先生から「最初の半年で何が分かる？」と返信が来た。まず解く模型と、計算結果を確かめる手順を書き直した。',
 answers:[['新しい計算手法で同じ模型を解きます','二つの手法が一致する範囲を確かめてから、まだ解けていない条件へ進みたい。'],research['学振PD'].answers[1]]
};
const scene=(s,p)=>s.m.lab==='theory'&&p.kind==='pd'?theoryPD:research[hostOf(p)]||research['学振PD'];
const planTopic=(m,p)=>m.lab==='theory'&&p.kind==='pd'?'受入先で初めて試せる計算手法':fields[p.kind][1];
// Both replies are scientifically defensible. An answer backed by a
// practiced skill is easier to substantiate with a specific example.
const hostSkills={
 '学振PD':['exp','read'],'東雲大':['analysis','exp'],'白波研':['analysis','study'],
 '千歳大':['analysis','exp'],'橘大':['study','exp'],'比良大':['study','analysis'],'青葉研':['analysis','exp']
};
const firmSkills=[
 [['talk','analysis'],['analysis','exp']],
 [['analysis','talk'],['read','exp']],
 [['analysis','talk'],['exp','talk']]
];
const examples={
 exp:'自分で測定条件を詰めた経験',analysis:'データを比較して違いを切り分けた経験',
 study:'現象の仕組みを考えた経験',read:'先行研究を読み比べた経験',talk:'研究の狙いを人に伝えた経験'
};
function strengths(s,keys){
 // A balanced profile keeps the tabulated rates. Equivalent experience
 // gives neither reply an edge. At most six percentage points either way.
 const [a,b]=keys.map(k=>Math.max(0,(s.stats[k]||0)-60));
 const edge=Math.max(-6,Math.min(6,Math.round((a-b)/3)));
 return keys.map((key,i)=>({edge:i?-edge:edge,example:s.m.lab==='theory'&&key==='exp'?'計算条件を自分で検証した経験':examples[key]}));
}
function replyOption(id,label,fit){
 return choice(id,label,fit.example+(fit.edge>0?'が、ここで生かせそうだ。':'を話す。'));
}
const employers=[
 {type:'中小企業',names:['葵精機','鞍馬計器'],skill:'exp',base:65,work:'試作した計測器を使い手と一緒に改良する',
   diary:['納品先で、技術の人がずっと使い手の手元を見てた。何を探してるんだろう。','手袋をはめてると、つまみが回せない。昨日のうちに大きいものを作ってきたんだって。'],
   interview:['うちで、どんな装置を作ってみたいですか？','初めての人も迷わず使える装置です','異常に気づいたとき記録をさかのぼれる装置です']},
 {type:'大企業',names:['西都化学','鳴滝電工'],skill:'talk',base:55,work:'材料開発の成果を生産ラインで確かめる',
   diary:['きれいな試料が一つできた、と喜んだら「残りの九個も見せて」と言われた。','九個を並べて、作った順に番号を振った。少しずつ傾向がずれてる。これ、研究室でもやってみよう。'],
   interview:['一番良かった試料の結果が再現できなかったら、どうしますか？','作った順に並べて違いを探します','どの工程を変えたか、一緒に洗い出します']},
 {type:'研究職',names:['桜坂材料研','山科基礎研'],skill:'analysis',base:45,work:'研究チームで新しい材料の評価方法を考える',
   diary:['研究員の机に、測る前の予想を描いた紙が貼ってある。もう何年も前の日付だ。','「予想と違って困ったけど、今のテーマはここから始まったんだよ」。紙、捨てないでおこう。'],
   interview:['博士課程で一番長く悩んだこと、教えてもらえますか？','測り直すか、解釈を変えるか迷った話をする','自分の予想と違う結果を人に見せた話をする']}
];
const choice=(id,label,desc='')=>({id:'djob:'+id,label,desc});
const menu=(id,label,desc,disabled='',free=false)=>({...choice(id,label,desc),group:'career',disabled,free});
const state=s=>s.m?.doc?.career;
const date=w=>{const d=MX.cal[w];return d.month+'月第'+d.week+'週'};
const byId=(c,id)=>c.posts.find(p=>p.id===id);
const current=(m,c)=>c.posts.filter(p=>p.open<=m.w&&(p.y===m.y||p.kind==='pd'&&m.y===4&&p.y===5));
const resultsOn=p=>p.result??p.due+6;
function openPD(m,c){
 const dates=MX.jsps(4);
 if(c.route!=='academic'||m.w<dates.open||m.w>dates.due||c.posts.some(p=>p.kind==='pd'))return;
 c.posts.push({id:'5-pd',y:5,kind:'pd',name:'学振PD',...dates,lv:0,status:'open'});
}
function restore(s){
 const m=s.m,c=state(s);
 if(!c)return;
 // An in-progress save may predate the per-offer round. Match the actual
 // interview in this hiring year, never the student's latest consultation.
 if(!m.done&&!m.doc.outcome&&m.y>=5&&m.month<=3){
   for(const o of c.offers){
     if(o.kind!=='company'||o.recruitment||o.y!==m.y)continue;
     const title=o.label+'　4月入社の面接';
     if(s.dialogueLog?.scenes?.some(q=>q.title===title&&q.week>=51+MX.at(o.y,1,1)&&q.week<=51+m.w))
       o.recruitment='april';
   }
   if(c.interview&&!c.interview.recruitment&&m.queue.some(q=>q.title===c.interview.name+'　4月入社の面接'))
     c.interview.recruitment='april';
 }
 if(!c.labNames136){
   for(const p of c.posts)if(p.kind==='postdoc'||p.kind==='faculty'){
     p.name=labText(p.name);
     p.host=hostOf(p);
   }
   for(const o of [...c.offers,m.doc.outcome?.offer])if(o?.kind==='postdoc'||o?.kind==='faculty')o.label=labText(o.label);
   if(m.destination)m.destination=labText(m.destination);
   const update=row=>{
     if(!row)return;
     for(const key of ['title','text','label','desc','reply'])if(row[key])row[key]=labText(row[key]);
   };
   for(const q of m.queue){
     update(q);update(q.beforeAction?.item);
     for(const option of q.choices||[])update(option);
   }
   for(const scene of s.dialogueLog?.scenes||[])if(scene.week>=156){
     update(scene);
     for(const line of scene.lines||[])update(line);
   }
   update(m.action);
   for(const item of m.timeline||[])if(item.w>104)update(item);
   c.labNames136=true;
 }
 const pd=c.posts.find(p=>p.id==='5-pd');
 if(pd&&!pd.result){
   const dates=MX.jsps(4);
   pd.open=dates.open;
   // Keep an existing submission, or a draft whose new deadline had
   // already passed when the player first loaded this version.
   if(pd.status==='open'&&(m.w<=dates.due||!pd.lv)){
     pd.due=dates.due;
     if(m.w>pd.due)pd.status='skipped';
   }
   pd.result=dates.result;
 }
 // Older versions used "skipped" for an unfiled draft, a missed
 // interview and an unsuccessful screening. Never reroll a past deadline.
 const absent=w=>m.timeline?.some(e=>e.id==='base:recovery'&&e.w===w);
 for(const p of c.posts)if(p.status==='skipped'){
   if(p.outcome&&absent(p.due+4)){
     if(p.outcome==='screened'&&p.kind==='pd'){
       p.status=m.w<resultsOn(p)?'sent':'rejected';
       delete p.closedAt;
       continue;
     }
     p.status=p.outcome==='screened'?'rejected':'missedInterview';
     p.closedAt=p.due+4;
   }else if(!p.outcome&&(p.lv||p.kind==='pd')&&absent(p.due)){
     p.status='unfiled';p.unfiledOnLeave=true;p.closedAt=p.due;
   }
 }
 // Old saves could lose a decision that arrived during leave, before
 // eligibility actually ended. Recover only a documented, known result.
 for(const p of c.posts){
   const result=resultsOn(p);
   if(p.status!=='withdrawn'||!(p.closedAt>=result)||!absent(result)||
      !(p.answer!=null&&['offer','interview'].includes(p.outcome)||p.kind==='pd'&&p.outcome==='screened')||
      !degree(s).history?.some(h=>['D3発表会未発表','博士論文未提出','公聴会未実施','再審査未実施'].includes(h.label)&&
          (h.w>result||h.w===result&&h.label==='博士論文未提出')&&h.w<=p.closedAt&&MX.cal[h.w]?.y===p.y))continue;
   delete p.closedAt;
   p.status=p.outcome==='offer'?'offered':'rejected';
   if(p.status==='offered'&&m.y===p.y)addOffer(s,p.id,p.name,p.kind,p.followUp);
   for(const q of m.queue)if(q.title==='公募の選考終了'&&q.text.startsWith(p.name+'は'))
     q.text=p.name+'の結果は'+date(result)+'に届いていた。'+(p.status==='offered'?'採用内定だったけど、博士号が条件なので今回は着任を見送る。':'今回は不採用だった。');
 }
 openPD(m,c);
 for(const q of m.queue)if(q.title==='博士課程の進路メモ'&&!q.choices)q.text=summary(s);
 // Old saves can be paused on the January announcement, a job interview
 // or an invitation that will resume the interview. Keep the week and
 // earlier offers intact, but don't generate an unusable new offer.
 if(!m.done&&missedCompanyReport(s)){
   for(const q of m.queue){
     if(q.title==='企業の面接'||q.title==='博士課程の進路メモ'||
        q.choices?.some(v=>/^djob:(answer|scout):/.test(v.id))||
        /^djob:(interview|intern):/.test(q.beforeAction?.item?.id)){
       delete q.choices;
       delete q.beforeAction;
       Object.assign(q,{actor:'me',title:'博士課程の進路メモ',text:summary(s),place:'room'});
     }
   }
   delete c.interview;
 }
 // A save from before the February meeting was added may already be in
 // the weekly menu. Never interrupt a conversation or the March ceremony.
 if(m.stage==='plan'&&!m.queue.length&&!m.force&&!m.done){
   if(degree(s)?.failed)closeApplications(s);
   else if(offers(s).length)discussSpring(s);
 }
}
// Publication of work started before D1 does not by itself establish
// doctoral research. Check the measurement dates of the submitted figures.
const evidence=m=>m.papers.find(p=>p.first&&p.status==='published'&&
  (p.published==null||p.published>104&&p.published<=m.w)&&MPaper.doctoralEvidence(m,p));
const degree=s=>s.m.doc.degree;
const awaiting=s=>!degree(s)?.passed&&!degree(s)?.failed;
const duringTrip=m=>m.queue.some(q=>q.choices?.some(c=>c.id==='event:trip'||c.id?.startsWith('event:beamConfirm:')));
// A single late vacancy is available if all six earlier interviews failed.
// Keep the old attempts intact so a change of plan never rerolls an interview.
const referral='洛北計測';
function firmName(c,i){
 const name=employers[i].names[c.attempts[i]];
 if(name||i!==0||c.april?.path!=='company'||c.offers.some(o=>o.kind==='company'))return name;
 if(employers.every((f,k)=>c.attempts[k]===f.names.length))return referral;
}
const available=(c,i)=>!!firmName(c,i);
const interviewing=c=>employers.some((_,i)=>available(c,i));
const interning=c=>employers.some((_,i)=>available(c,i)&&!c.interns.includes(i));
const guest=m=>({theory:'beamProf',home:'macroProf',macro:'homeProf',beam:'macroProf'})[m.lab];
function init(s){
 const d=s.m?.doc;
 if(d)d.career??={route:'',posts:[],offers:[],interns:[],attempts:[0,0,0],contact:'',pending:null,labNames136:true};
}
function offers(s){return (state(s)?.offers||[]).filter(o=>o.y===Math.max(5,s.m.y))}
// The meeting is a weekly conversation. The diploma, ending and awards
// are still issued at the end of March. Use a stable key across save/load
// and cancellations, including old offers without an id.
const offerKey=o=>o.id??o.kind+'|'+destinationKey(o.label);
function springDate(s){
 const t=degree(s),y=s.m.y;
 const retry=MX.at(y,2,2);
 return t.retry||t.history?.some(h=>h.w===retry)?retry+1:MX.at(y,2,1);
}
function springRecord(s){
 const c=state(s);
 return c?.spring?.y===s.m.y?c.spring:null;
}
function selected(s){
 // A last-week offer can still change the final answer at graduation.
 if(s.m.doc?.outcome)return s.m.doc.outcome.offer||undefined;
 const record=springRecord(s);
 if(!record||record.key==null||!degree(s).passed||degree(s).failed)return;
 return offers(s).find(o=>offerKey(o)===record.key);
}
function newOffers(s){
 const record=springRecord(s);
 return !!record&&offers(s).some(o=>!record.known.includes(offerKey(o)));
}
function discussSpring(s){
 const m=s.m,c=state(s),t=degree(s);
 if(m.y<5||!t?.passed||t.failed||m.w<springDate(s)||m.doc.outcome||m.done)return;
 const jobs=offers(s),previous=springRecord(s),chosen=selected(s);
 if(previous&&!newOffers(s)&&(previous.key==null||chosen))return;
 if(m.queue.some(q=>q.choices?.some(a=>a.config?.springKey!=null)))return;
 const title='春からの進路';
 if(!jobs.length){
   c.spring={y:m.y,w:m.w,key:null,known:[]};
   if(previous)return; // a cancelled offer has its own conversation
   const waiting=current(m,c).some(p=>['sent','interview'].includes(p.status));
   MX.say(s,'prof','審査も終わったし、四月からのこと、少し話そうか。','room',title);
   if(aprilPhase(s)==='passed'&&aprilPlan(s)?.phase!=='passed'){
     consultApril(s);
     return;
   }
   if(aprilPlan(s)?.path==='company'){
     MX.say(s,'me',interviewing(c)?'4月入社の会社を探しています。面接では、博士課程で工夫したことを話してみます。':
       '応募できる会社はひと通り受けました。これからのこと、相談させてください。','room',title);
     return;
   }
   MX.say(s,'me',waiting?'まだ選考の結果を待っているところです。返事が来たら、また相談させてください。':
     'まだ決まっていなくて……。これからのこと、先生に相談したいです。','room',title);
   MX.say(s,'prof',waiting?'うん。返事を待つ間に、ほかにどんな道があるかも一緒に考えよう。':
     'もちろん。まずは、研究室でやってきたことの中で、これからも続けたいことを聞かせてもらえる？','room',title);
   if(!waiting){
     MX.say(s,'me','思った通りの結果が出なかったとき、みんなで原因を探るのが好きでした。そういう仕事ができたら、と思ってます。','room',title);
     MX.say(s,'prof','うん。じゃあ、'+(m.lab==='theory'?'計算':'実験')+'でどんな工夫をしたか、まず一つ書き出してみようか。私も一緒に考えるよ。','room',title);
   }
   return;
 }
 const text=chosen?'新しい内定も出たね。前に聞いていた「'+chosen.label+'」と比べて、今はどう考えてる？':
   previous?'四月からのこと、もう一度相談しようか。どこで働きたい？':
   '審査、おつかれさま。四月からのこと、もう決めた？　どこに行くか聞かせてくれるかな。';
 const options=jobs.map((o,i)=>({id:'doc:accept:'+i,label:o.label,
   desc:(o===chosen?'前に選んだ進路にする。':'四月からここで働く。')+MLife.offerNote(c,o.label),config:{springKey:offerKey(o)}}));
 MX.ask(s,'prof',text,options,'room',title);
}
function decideSpring(s,key){
 const m=s.m,c=state(s);
 if(!degree(s).passed||degree(s).failed||m.y<5||m.w<springDate(s)||m.doc.outcome)return;
 const jobs=offers(s),o=jobs.find(job=>offerKey(job)===key);
 if(!o){discussSpring(s);return;}
 const same=springRecord(s)?.key===key;
 c.spring={y:m.y,w:m.w,key,known:jobs.map(offerKey)};
 if(same){
   MX.say(s,'me',o.kind==='company'?'やっぱり、「'+o.label+'」で働きたいです。':
     '考えてみましたけど、やっぱり「'+o.label+'」に決めます。','room','春からの進路');
   return;
 }
 MX.say(s,'me',o.kind==='pd'?'四月からは、学振PDとして受入先で研究を続けます。':
   '「'+o.label+'」に決めました。','room','春からの進路');
 const line={faculty:'今度は君が学生と一緒に研究を進めるんだね。'+(m.lab==='theory'?'最初にどんな模型を解くか、':'最初にどんな実験をするか、')+'楽しみだな。',
   pd:'受入先の先生にも、審査が終わったことを伝えておこう。新しい環境で、あの研究計画を試せるね。',
   postdoc:'新しい研究室でどんなデータが出るか、楽しみだね。次の学会で聞かせてね。',
   company:'うん、いいね。今度会うときは、会社でどんな仕事をしているか聞かせてね。'};
 MX.say(s,'prof',line[o.kind]||'そうか。四月からのこと、楽しみだね。','room','春からの進路');
}
// Only an accepted invitation missed on the day reaches this handler.
// The date survives annual job-search resets. A later incident can revoke
// new offers, but replaying the same week must not repeat the penalty.
const openings=c=>c.missedInvitationWeek?'ポスドク':'ポスドク・助教';
function missInvitation(s){
 const m=s.m;
 if(!m?.doc)return;
 init(s);
 const c=state(s);
 if(c.missedInvitationWeek===m.w)return;
 const first=!c.missedInvitationWeek;
 c.missedInvitationWeek=m.w;
 const lost=offers(s).filter(o=>o.kind!=='company');
 c.offers=c.offers.filter(o=>!lost.includes(o));
 // Drop calls that were never filed. A submitted application is a dated
 // record even if the interview or decision can no longer take place.
 const cancelled=new Set();
 c.posts=c.posts.filter(p=>{
   if(p.y!==m.y)return true;
   if(lost.some(o=>o.id===p.id)){
     p.status='revoked';p.revokedAt=m.w;
   }
   if(p.kind!=='faculty')return true;
   if(p.status==='open')return false;
   if(p.status==='sent'||p.status==='interview'){
     cancelled.add(p.id);
     p.status='cancelled';p.closedAt=m.w;
   }
   return true;
 });
 if(cancelled.size)m.queue=m.queue.filter(q=>!q.choices?.some(v=>v.id?.startsWith('djob:reply:')&&cancelled.has(v.id.split(':')[2])));
 const reason=first?'君の話を聞こうと、遠くから足を運んだ人もいたんだよ。今回のことで、今後は助教の公募に応募できない。':'また当日に穴をあけてしまったね。今後も、助教の公募には応募できないよ。';
 MX.say(s,'prof',reason+(cancelled.size?'選考中の助教の話も、ここまでだ。':''),'room','招待講演のあとで');
 if(lost.length){
   const names=lost.map(o=>o.label).join('、');
   MX.say(s,'me',names+'から、内定を取り消すと連絡が来た。春からの予定、考え直さなきゃ。','home','内定の取り消し');
 }
}
// A previous report remains valid on extension. Missing the report closes
// company recruitment for this spring even before the first offer arrives.
function missedCompanyReport(s){
 const m=s.m,t=degree(s),company=state(s)?.route==='company';
 // An old company save can be past the deadline without a recorded
 // outcome. Do not treat a revoked academic invitation as a missed report.
 return m.y>=5&&!t?.presented&&!t?.passed&&
   (t?.failed==='D3発表会未発表'||company&&m.w>MX.at(m.y,11,3))&&
   (company||offers(s).some(o=>o.kind==='company'));
}
// Retain declined positions in the history without using them for a new
// decision. A company may still hire after a failed thesis if the report
// was delivered. Research appointments require the degree.
function validOffers(s){
 if(s.m.doc?.outcome?.declined)return [];
 const missed=missedCompanyReport(s);
 return offers(s).filter(o=>o.kind==='company'?!missed:!degree(s)?.failed);
}
// January's first hearing is provisional. An April job search can run
// alongside the February re-examination without cancelling academic calls.
const aprilPlan=s=>state(s)?.april?.y===s.m.y?state(s).april:null;
const lateVacancy=c=>interviewing(c)||c.attempts[0]===employers[0].names.length&&!c.offers.some(o=>o.kind==='company');
function aprilPhase(s){
 const m=s.m,t=degree(s);
 if(!state(s)||m.y<5||m.month>3||m.done||m.doc.outcome||!t?.presented)return '';
 // Open the same late vacancies on the day of a successful hearing. The
 // February meeting also offers them to students who haven't yet asked.
 if(t.passed)return !t.failed&&!offers(s).length&&aprilPlan(s)?.path!=='company'&&lateVacancy(state(s))?'passed':'';
 if(t.retry)return 'retry';
 return ['博士論文未提出','再審査で不合格','公聴会未実施','再審査未実施'].includes(t.failed)?'final':'';
}
function aprilHint(s){
 if(offers(s).some(o=>o.kind==='company'))return '「進路・申請」で企業の内定先を確認しよう。';
 if(interviewing(state(s)))return '「進路・申請」で4月入社の募集を確認しよう。';
 return '今年度の企業面接はすべて終了。'+(s.m.y<7?'先生と来年度の準備を相談しよう。':'先生と春からの進路を相談しよう。');
}
function companySearch(s){
 const plan=aprilPlan(s);
 if(plan&&(degree(s).failed||degree(s).retry||plan.path==='company'))return plan.path==='company';
 return state(s)?.route==='company';
}
function consultApril(s,revisit=false){
 const m=s.m,phase=aprilPhase(s),plan=aprilPlan(s);
 if(degree(s)?.failed)closeApplications(s);
 if(!phase||!revisit&&plan?.phase===phase||m.queue.some(q=>q.choices?.some(v=>v.id?.startsWith('djob:april:'))))return;
 if(phase==='passed'){
   const academic=state(s).route==='academic';
   const waiting=current(m,state(s)).some(p=>p.status==='sent'||p.status==='interview');
   const question=waiting?'公募の結果を待つ間に、4月入社の会社にも応募できるよ。どうしたい？':
     '今からでも4月入社の追加募集に間に合うよ。企業にも話を聞きに行ってみる？';
   MX.ask(s,'prof',question,[
     choice('april:stay',academic?'アカデミアの道を探す':'今はほかの道を考える','「進路・申請」からもう一度相談できる。'),
     choice('april:company','4月入社の企業を探す',(waiting?'今の選考はそのまま続く。':'')+'3月最終週まで面接を受けられる。')
   ],'room','春からの進路');
   return;
 }
 const retry=phase==='retry',next='D'+(m.y-1),extend=m.y<7;
 const job=offers(s).find(o=>o.kind==='company');
 const working=plan?.path==='company';
 const available=lateVacancy(state(s));
 const topic=job?'もう'+job.label+'から内定をもらってるね。4月からそこで働くこともできるよ。':
   working?'4月入社の企業を探し始めていたね。今はどうしたい？':
   '今からでも、4月に入社できる企業を探すのも手だよ。';
 const intro=retry?'再審査の準備は一緒に進めよう。そのうえで、春からのことも少し考えてみようか。':
   extend?'もう一年、研究室に残って博士号を目指す道もある。':'今年が最後の年度だね。';
 const opts=[choice('april:stay',extend?(retry?'再審査に集中して、難しければ':'')+next+'に進む':
   retry?'まずは再審査に集中する':'就職以外の道も考える',
   extend?'研究や原稿を引き継いで博士号を目指す。':'研究室に残れるのは今年度まで。')];
 if(available||job)opts.push(choice('april:company',job?'4月から企業で働きたい':working?'企業への応募を続ける':'4月入社の企業を探す',
   (retry?'再審査も受ける。':'')+(job?'3月の面談で内定先を選ぶ。':'3月最終週まで面接を受けられる。')+'学位を取れなくても単位取得退学で入社できる。'));
 MX.ask(s,'prof',intro+(opts.length>1?topic:'応募できる会社はひと通り受けたね。これからのことを相談しよう。'),opts,'room','4月からの進路');
}
function chooseApril(s,path){
 const m=s.m,c=state(s),phase=aprilPhase(s);
 if(!phase||!['stay','company'].includes(path))return;
 const w=aprilPlan(s)?.path===path?c.april.w:m.w;
 c.april={y:m.y,phase,path,w};
 if(phase==='passed'&&path==='stay'){
   MX.say(s,'me',c.route==='academic'?'研究を続けたいです。これまでの研究を生かせるところを、もう少し探してみます。':
     'もう少し考えてみます。気持ちが決まったら、また相談させてください。','room','春からの進路');
   return;
 }
 const job=offers(s).find(o=>o.kind==='company');
 const t=degree(s);
 const retryPlan=()=>t.hadQuestion?
   (m.w===DDegree.deadlines(s).defense?'今日':'前回')+'の質問から、もう一度考え直そう。':
   t.slides?'用意したスライドで、結果を説明する練習をしよう。':'まず、結果を見せるスライドを作ろう。';
 const note=path==='stay'?(phase==='retry'?retryPlan():
    m.y<7?'D'+(m.y-1)+'で博士号を取ろう。今のうちに、次の提出までに何をするか先生と相談しておこう。':'研究室を出たあと、どんな仕事をしたいか考えてみよう。'):
   (job?'3月の面談で、'+job.label+'への返事を決めよう。':
     (firmName(c,0)===referral?'先生が'+referral+'の追加募集を教えてくれた。':'')+
     '「進路・申請」から面接に行こう。3月の最終週まで応募できる。')+
   (phase==='retry'?'再審査の準備も続けよう。':'');
 MX.say(s,'me',note,'room','4月からの進路');
}
function label(s){
 const c=state(s),jobs=offers(s),n=jobs.length;
 if(s.m.recoveryEnding)return '療養のため休学';
 if(selected(s))return '進路決定';
 if(s.m.doc?.outcome?.declined)return '進路未定';
 if(missedCompanyReport(s))return '今年度は就職見送り';
 if(aprilPlan(s)?.path==='company'&&!interviewing(c)&&
    !(degree(s)?.passed?n:jobs.some(o=>o.kind==='company')))return '今年度の企業面接は終了';
 if(!n&&degree(s)?.passed&&aprilPlan(s)?.path==='company')return '4月入社の就職活動';
 if(aprilPlan(s)&&!degree(s)?.passed){
   if(!companySearch(s))return degree(s).retry?'再審査の準備':s.m.y<7?'D'+(s.m.y-1)+'に進む':'進路を検討中';
   const jobs=offers(s).filter(o=>o.kind==='company');
   return jobs.length?'企業内定 '+jobs.length+'件':'4月入社の就職活動';
 }
 if(n)return (jobs.some(o=>o.kind!=='company')&&!degree(s)?.passed?(degree(s)?.failed?'採用見送り ':'条件付内定 '):'採用・内定 ')+n+'件';
 if(c?.route==='company')return '企業就職';
 if(c?.route==='academic')return 'アカデミア';
 return '進路相談';
}
function credit(s,kind,mail){
 if(kind!=='company'&&(!degree(s)?.passed||s.m.doc.outcome?.offer?.kind!==kind))return;
 MX.achieve(s,'doctoral-'+kind,mail);
}
function addOffer(s,id,title,kind,followUp='',mail,recruitment='regular'){
 const c=state(s);
 if(c.offers.some(o=>o.id===id))return;
 const offer={id,label:title,kind,y:Math.max(5,s.m.y),conditional:kind!=='company',followUp};
 if(kind==='company')offer.recruitment=recruitment;
 c.offers.push(offer);
 if(kind==='company')credit(s,kind,mail);
}
function interviewSeason(m){
 if(m.doc?.career?.april?.y===m.y&&m.doc.career.april.path==='company'&&m.month<=3)return true;
 // D2 winter through the following May. Students returning after D3 can
 // participate in the spring interviews and the next winter round.
 return m.y===4?m.month<=3:m.y===5?m.month===4||m.month===5:m.y>5&&m.month<=5;
}
function interviewDeadline(s){
 const m=s.m,c=state(s);
 if(!c||!companySearch(s)||!interviewSeason(m)||missedCompanyReport(s)||!interviewing(c)||validOffers(s).length)return;
 // D2's winter intake continues into D3. Later March rounds end before April.
 if(m.y===4)return MX.at(5,5,5);
 return m.month<=3?MX.at(m.y,3,4):MX.at(m.y,5,5);
}
function internSeason(m){return (m.y===4||m.y>5)&&m.month>=7&&m.month<=12}
function internConflict(s){
 const m=s.m,n=m.w+1;
 if(m.month===12&&m.week===5)return '年内に研修を終えられない';
 const clash=MEvents.blocked(s,n);
 return clash?'来週は'+clash:'';
}
function jobChance(s,i){
    if(s.flags?.superEasy)return 100;
 const m=s.m,c=state(s),f=employers[i];
 const fit=Math.min(12,Math.floor((s.stats[f.skill]+s.stats.study)/15));
 const record=Math.min(12,m.papers.filter(p=>p.first&&p.status==='published').length*5+MEvents.creditedTalks(m).length*2);
 return Math.min(96,f.base+fit+record+(c.interns.includes(i)?12:0));
}
function startSearch(s){
 const m=s.m,c=state(s);
 openPD(m,c);
 if(m.y<5||c.searchYear===m.y||c.posts.some(p=>p.y===m.y&&p.kind!=='pd'))return;
 c.searchYear=m.y;
 function post(id,kind,lab,open,due){
  if(kind==='faculty'&&c.missedInvitationWeek)return;
  c.posts.push({id:m.y+'-'+id,y:m.y,kind,host:lab.host,name:lab.site+' '+fields[kind][0],open,due,lv:0,status:'open'});
 }
 // Randomize the role, institution and week. Sampling six disjoint parts of
 // April–December keeps announcements distinct without fixing the months.
 const pool=labs.slice(),types=['postdoc','postdoc','postdoc','postdoc','faculty','faculty'];
 const first=MX.at(m.y,4,1),last=MX.at(m.y,12,5),split=i=>first+Math.floor(i*(last-first+1)/6);
 for(let i=0;i<6;i++){
   const lab=pool.splice(MX.int(s,0,pool.length-1),1)[0];
   const kind=types.splice(MX.int(s,0,types.length-1),1)[0];
   const open=MX.int(s,split(i),split(i+1)-1);
   post(i,kind,lab,open,open+4);
 }
}
const hasOtherFacultyOffer=(s,p)=>p.kind!=='pd'&&offers(s).some(o=>o.kind==='faculty'&&o.id!==p.id);
function announce(s,p){
 const c=state(s),pd=p.kind==='pd',email=c.contact&&!pd&&!c.forwarded;
 if(email)c.forwarded=true;
 const heading=pd?'学振PDの募集':p.name+'の公募';
 const deadline='　締切は'+(pd?'D3の':'')+date(p.due)+'の週末。';
 const thought=hasOtherFacultyOffer(s,p)?(p.kind==='faculty'?
   'ここの研究も面白そうやけど、もう助教の内定をもらってるし、今回は見送ろうかな。':
   '助教の内定も出てるし、今回は応募せずにおこうかな。'):'';
 const subject=pd?'学振PDの募集が始まったよ。受入先の先生に相談して、'+(s.m.lab==='theory'?'そこで解きたい問題と計算手法':'そこでやってみたい実験')+'を申請書に書いてみようか。':
  email?c.contact+'で、研究を続けたいって言ってたよね。'+p.name+'の公募が出たよ。募集要項、転送しておくね。':
  '「'+p.name+'」の募集要項が届いた。'+(thought||planTopic(s.m,p)+'を、応募書類にまとめよう。');
 MX.say(s,pd?'prof':email?guest(s.m):'me',subject+deadline,'room',heading);
 if(email&&thought)MX.say(s,'me',thought,'room',heading);
}
function submit(s,p,onLeave=false){
 // A V14 draft may have been promoted using a talk or an old article.
 // Enforce the new evidence rule only on drafts, never redraw a submission.
 if(p.lv===3&&!evidence(s.m))p.lv=2;
 if(!p.lv){p.status='skipped';return}
 // Preserve the established shortlist rate. Store the draw within that
 // shortlist so practising up to the interview can still make a difference.
 const base=s.flags?.superEasy?1:rates[p.kind][p.lv]/100,shortlist=Math.min(1,2*base),roll=MX.roll(s);
 p.outcome=roll<shortlist?'interview':'screened';
 if(p.outcome==='interview')p.interviewDraw=roll/shortlist;
 p.status='sent';
 if(onLeave){
   p.sentOnLeave=true;
   MX.say(s,'me',date(p.due)+'に、'+p.name+'の'+(p.kind==='pd'?'申請書':'応募書類')+'が自動で提出されていた。受付完了のメールも届いてる。','room','応募完了');
   return;
 }
 const note=p.kind==='pd'?'学振PDの申請書を提出した。採否が分かるのは'+date(resultsOn(p))+'だ。':p.name+'に応募した。書類の結果が届くのは'+date(p.due+4)+'。手帳に書いておこう。';
 MX.say(s,'me',note,'room','応募完了');
}
function assessInterview(s,p){
 // Until Ver.15 the offer was decided at submission. An older invitation
 // therefore carries its final decision instead of an interview draw.
 if(!Number.isFinite(p.interviewDraw))return;
 const base=s.flags?.superEasy?1:rates[p.kind][p.lv]/100;
 const skill=Math.min(300,Math.max(0,s.stats.talk));
 const fit=p.responses?.[p.answer];
 const chance=s.flags?.superEasy?1:base/Math.min(1,2*base)+(skill-150)/1500+(fit?.edge||0)/100;
 p.outcome=p.interviewDraw<chance?'offer':'interview';
 delete p.interviewDraw;
}
// Check live offers on the notification date. An interview, or an offer
// withdrawn in the meantime, is not a position the student can count on.
function facultyAfterPD(s,p,stage){
 if(!offers(s).some(o=>o.kind==='faculty'))return false;
 MX.applicationResult(s,{name:p.name+'の'+stage,week:resultsOn(p),ok:false,
   reaction:'今回は通らなかったか。助教の内定はもらってるし、気を取り直して頑張ろう！',
   comment:'申請書に書いたアイデア、助教になってからも大事にしてね。'});
 return true;
}
function screening(s,p){
 const late=s.m.w>p.due+4;
 if(p.kind!=='pd')MX.selectionMail(s,p.name+'の書類選考',{late});
 if(p.kind==='pd'){
   const ok=p.outcome!=='screened';
   if(!ok&&facultyAfterPD(s,p,'書類選考')){p.status='rejected';return;}
   MX.applicationResult(s,{name:p.name+'の書類選考',week:ok?p.due+4:resultsOn(p),ok,
     reaction:ok?'やったー！　書類、通った！　次は面接だ。':'「不採用」か……。面接で話したいこと、いっぱいあったのにな。',
     comment:ok?'おめでとう！　面接では、あの研究室で何を確かめたいのか、自分の言葉で話しておいで。':
       (['','残念やったね。次は、最初の一段落を専門外の人にも読んでもらおうか。','悔しいね。次は、今までの成果がどう計画につながるか、一緒に書き直そう。','惜しかったね。次の応募先でこそできる'+(s.m.lab==='theory'?'計算':'実験')+'を、もう少し掘り下げようか。'][p.lv]||'残念やったね。今度、一緒に読み直そうか。')});
   if(!ok){p.status='rejected';return;}
 }else if(p.outcome==='screened'){
   p.status='rejected';
   MX.say(s,'me',(late?date(p.due+4)+'に届いた結果だ。':'')+'「今回はご希望に添えず……」。面接まで行けなかった。'+['','次は、最初の一段落を専門外の人にも読んでもらおう。','今度は計画とこれまでの実績をもう少しつなげて書こう。','次の応募先の研究テーマも読み込んでみよう。'][p.lv],'home',p.name+'　書類選考');
   return;
 }else{
   MX.say(s,'me','「面接にお進みください」……やった、書類が通った！','home',p.name+'　書類選考');
 }
 p.status='interview';
 const host=scene(s,p);
 const question=p.kind==='faculty'?'卒研生から「'+host.question.split('。')[0]+'」と相談されました。最初に何を一緒に確かめますか？':host.question;
 const remote=s.m.force||s.m.action?.id?.startsWith('event:beam');
 p.hostInterview=true;
 p.responses=strengths(s,hostSkills[hostOf(p)]||hostSkills['学振PD']);
 MX.ask(s,'examiner',question,host.answers.map(([label],i)=>replyOption('reply:'+p.id+':'+i,label,p.responses[i])),
   remote?'room':'classroom',p.name+(remote?'　オンライン面接':'　面接'));
}
function outcome(s,p){
 const ok=p.outcome==='offer';
 p.status=ok?'offered':'rejected';
 if(ok)addOffer(s,p.id,p.name,p.kind,p.followUp);
 const pd=p.kind==='pd';
 if(pd&&!ok&&facultyAfterPD(s,p,'最終選考')){
   if(p.followUp)MX.say(s,'me','面接で浮かんだアイデアも、忘れないうちに書いておこう。　'+p.followUp,'home',p.name+'　選考結果');
   return;
 }
 if(pd)MX.applicationResult(s,{name:p.name+'の最終選考',week:resultsOn(p),ok,
   reaction:ok?'採用内定だ！　やったー！':'不採用か……。あそこで研究、したかったな。',
   comment:ok?'おめでとう！　今度は向こうの研究室で、あのアイデアを試せるね。':
     s.m.lab==='theory'?'悔しいね。面接で話したあの模型、別の研究室で解く道も一緒に探そう。':'悔しいね。面接で話したあの実験、ほかにどこでできるか一緒に探そう。'});
 else MX.selectionMail(s,p.name+'の最終選考',{late:s.m.w>resultsOn(p)});
 const offer=pd?'受入先の先生にも、すぐに知らせよう。':
   p.kind==='faculty'?'助教の内定だ。学生から「先生」って呼ばれるところを想像してしまった。':
   'ポスドクの内定だ。メールを読み返して、やっと実感が湧いてきた。';
 const note=awaiting(s)?'　「博士号の取得が条件です」。'+(s.m.w>resultsOn(p)?'':'博論、最後まで気を抜けないな。'):'';
 const line=ok?offer+note:
  (pd?'':'最後まで残ったけど、今回は不採用か。')+(offers(s).length?'今ある話も、もう一度じっくり考えてみよう。':'今日はちょっと、メールを閉じよう。');
 const next=p.followUp?'　'+(ok?'面接で話したことをメモした。':'でも、面接で生まれたアイデアは残った。')+p.followUp:'';
 MX.say(s,'me',line+next,'home',p.name+'　選考結果');
}
// Filing is automatic even during recovery. Only attendance requires
// the student. Process deadlines in order and keep the PD result sealed
// until September if the student wasn't invited to interview.
function duringLeave(s,from,through,deferFiling){
 const c=state(s);
 if(!c||c.route!=='academic')return;
 // The November report is checked on return. Later missed deadlines
 // already have a dated record, including a defense after a valid filing.
 const m=s.m,t=degree(s);
 const stop=t.failed?failureWeek(s):m.y>=5&&!t.presented?MX.at(m.y,11,3):Infinity;
 for(let w=from;w<=through&&w<stop;w++)for(const p of c.posts){
   if(resultsOn(p)===w){
     if(p.status==='interview')outcome(s,p);
     else if(p.status==='sent'&&p.kind==='pd'&&p.outcome==='screened')screening(s,p);
   }
   if(p.status==='open'&&p.due===w&&w!==deferFiling){
     if(!p.lv&&p.kind==='pd'){
       p.status='unfiled';p.unfiledOnLeave=true;p.closedAt=w;
       MX.say(s,'me',date(w)+'が学振PDの締切だった。休みに入る前に初稿を用意できず、今回は提出できなかった。','room','学振PD　未提出');
     }else submit(s,p,true);
   }
   if(p.status!=='sent'||p.due+4!==w)continue;
   if(p.outcome==='screened'){
     if(p.kind!=='pd'){
       screening(s,p);
       p.closedAt=w;
     }
   }else{
     p.status='missedInterview';p.closedAt=w;
   }
 }
}
function decision(s,p){
 // Only an interview invitation can arrive early. Both PD rejection
 // paths and all PD offers are announced in the same September week.
 const final=MX.dueNow(s.m,resultsOn(p));
 if(p.status==='sent'){
   if(p.kind==='pd'&&p.outcome==='screened'){
     if(final)screening(s,p);
   }else if(s.m.w===p.due+4)screening(s,p);
 }
 if(final&&p.status==='interview')outcome(s,p);
}
// Academic applications depend on the degree. Only a *final* failure
// closes them; a pending second hearing leaves the selection intact.
function failureWeek(s){
 const m=s.m,t=degree(s);
 return t.history?.find(h=>h.label===t.failed&&MX.cal[h.w]?.y===m.y)?.w??m.w;
}
function closeApplications(s){
 const m=s.m,c=state(s);
 if(!c||!degree(s)?.failed||degree(s).passed)return;
 for(const p of current(m,c)){
   const draft=p.status==='open';
   if(!draft&&p.status!=='sent'&&p.status!=='interview')continue;
   p.closedAt=failureWeek(s);
   p.status=draft?(p.lv?'unfiled':'skipped'):'withdrawn';
   if(p.status==='skipped')continue;
   const message=draft?'応募書類は提出せずに手元に残した。':
     '先方に連絡して、応募を取り下げた。今回の選考はここまでだ。';
   MX.say(s,'me',p.name+'は年度内の博士号取得が条件だ。'+message,'room',draft?'応募書類の見送り':'公募の選考終了');
 }
}
function openDeadlines(s){
 const c=state(s);
 if(c?.route!=='academic'||degree(s)?.failed)return [];
 return current(s.m,c).filter(p=>p.status==='open'&&s.m.w<=p.due);
}
function academicWeek(s){
 const m=s.m,c=state(s);
 if(degree(s)?.failed)return closeApplications(s);
 if(m.w<MX.jsps(4).open)return;
 startSearch(s);
 const open=current(m,c);
 const busy=MX.committedWork(m)||(m.force?'別の予定':'');
 const due=open.filter(p=>p.due===m.w&&p.status==='open'&&!p.lv);
 if(due.length>1&&!duringTrip(m)){
   const note=busy?'今週は'+busy+'があるので、初稿を書けない。今回は応募を見送ろう。':
     '今週、初稿を書けるのは1件だけ。どこに応募するか決めよう。';
   MX.say(s,'me',due.map(p=>p.name).join('と')+'は今週末が締切だ。'+note,'room','応募書類の締切');
 }
 for(const p of open){
   if(p.status==='open'&&p.lv===3&&!evidence(m)){
     p.lv=2;
     MX.say(s,'me',p.name+'の業績欄は、博士で得た成果が筆頭で掲載されてから書き足そう。推敲した原稿のままでも提出できる。','room','応募書類の確認');
   }
   if(m.w===p.open)announce(s,p);
   if(m.w===p.due&&p.status==='open'&&!duringTrip(m)&&(p.lv<3||busy)&&(p.lv||due.length<2)){
     const note=p.lv?'今の原稿が週末に自動で提出される。':busy?
       '今週は'+busy+'があるので、初稿を書けない。今回は応募を見送ろう。':hasOtherFacultyOffer(s,p)?
       '応募するなら、今からでも間に合う。':'今から初稿を書けば、まだ間に合う。';
     MX.say(s,'me',p.name+'は今週末が締切だ。'+note,'room','応募書類の締切');
   }
   // Hearing answers and beam trips are unresolved while their choices
   // are in the queue. Complete those interviews in after() instead.
   if(degree(s)?.asked!==m.w&&!duringTrip(m))decision(s,p);
 }
}
function companyWeek(s){
 const m=s.m,c=state(s);
 if(c.pending!==null&&!m.force)MX.force(s,'djob:complete','インターン 2週目','研修先で気になったことを確かめる。');
 if(missedCompanyReport(s))return;
 if(internSeason(m)&&interning(c)&&m.month===7&&m.week===1)
   MX.say(s,'me','企業のインターン、今年はどこに行こう。参加は自由で、期間は2週間。年内に終わるようにしないと。','room','博士向けインターン');
 if(interviewSeason(m)&&interviewing(c)&&m.month===1&&m.week===1)
   MX.say(s,'me','企業の博士採用の面接が始まった。'+(m.y===4?'5月末':'3月末')+'まで、一社ずつ話を聞きに行こう。','home','企業の面接');
 if(m.y>=5&&m.w===MX.at(m.y,5,5)&&interviewing(c)&&!MX.committedWork(m))
   MX.say(s,'me','春の面接は今週が最後か。まだ話を聞きたい会社、あったかな。','room','企業の面接');
 // Scouting is limited to the year in which the position is offered.
 if(m.y>=5&&m.month===6&&m.week===4){
   const experienced=m.papers.some(p=>p.first&&p.status==='published')||m.talks.some(t=>t.y>=3);
   if(MX.roll(s)<(experienced ? .42 : .22)){
     MX.ask(s,'','「北山技術開発の採用担当です。指導教員の先生からご紹介いただきました。春から、うちの研究開発部に来ませんか？」',[
       choice('scout:yes','詳しく話を聞く','担当者と研究内容や勤務条件を確認する。'),
       choice('scout:no','今回はお断りする')],'room','企業からの連絡');
   }
 }
}
function week(s){
 const m=s.m,c=state(s);
 if(!c||m.y<3||c.seen===m.w)return;
 c.seen=m.w;
 for(const p of current(m,c))if(p.status==='missedInterview'&&m.absentSince<=p.closedAt&&p.closedAt<m.w){
   MX.say(s,'me',p.name+'の書類は通っていたけど、療養中の'+date(p.closedAt)+'が面接日だった。出席できず、今回はここで選考終了か。','room',p.name+'　面接の欠席');
 }
 if(MX.dueNow(m,MX.at(4,6,2))||(m.y>5&&m.month===4&&m.week===1)){
   const first=m.y===4;
   if(!first){
     // Count attempts before clearing the year's offers. This also
     // recognises declined offers and interviews from pre-142 saves.
     const visits=c.previousInterviews??={};
     for(const [i,f] of employers.entries()){
       for(let n=0;n<c.attempts[i];n++){
         const name=f.names[n]||(i===0&&n===2?referral:null);
         if(name)visits[name]=(visits[name]||0)+1;
       }
     }
     const companies=c.offers.filter(o=>o.kind==='company'&&o.y===m.y-1).map(o=>o.label);
     if(companies.length)(c.priorCompanies??={})[m.y-1]=[...new Set(companies)];
     c.route='';c.offers=[];c.attempts=[0,0,0];c.interns=[];c.pending=null;delete c.spring;delete c.interview;delete c.april;delete c.questions;
   }
   MX.say(s,'me',first?'研究はまだまだやりたい。でも、どこで、どんなふうに続けたいんやろ。':'新しい年度だ。今年はどこに応募しよう。','room','この先のこと');
   MX.ask(s,'prof',first?'来年にはもう、次の居場所を探すことになるね。今のところ、どっちを考えてる？':'次の春のこと、もう一度相談しようか。今はどう考えてる？',[
     choice('route:company','企業に就職したいです',first?'7月からインターン、1月から企業の面接。':'春と冬に、合わせて最大6社の面接を受けられる。'),
     choice('route:academic','アカデミアに残りたいです',(first?'D2の3月第2週から学振PDの申請書を書ける。':'')+openings(c)+'の公募に応募する。採用には博士号が必要。')
   ],'room','博士課程の進路相談');
   return;
 }
 if(c.route==='academic'){
   academicWeek(s);
 }
 if(c.route==='company')companyWeek(s);
 // Also cover returns from leave and saves made after an earlier deadline.
 if(degree(s)?.failed||degree(s)?.retry)consultApril(s);
 // Include any results delivered at the start of this week.
 discussSpring(s);
}
function after(s){
 const m=s.m,c=state(s);
 if(!c||c.route!=='academic')return;
 if(degree(s)?.failed)return closeApplications(s);
 for(const p of current(m,c)){
   if(p.status==='open'&&p.due===m.w)submit(s,p);
   else decision(s,p);
 }
 if(c.contact||degree(s)?.passed)return;
 const event=m.meetings.list.find(e=>e.day===m.w&&['done','listened'].includes(e.status));
 if(!event)return;
 c.contact=event.name;
 MX.say(s,guest(m),'博士を取ったらどうするの？　'+(m.lab==='theory'?'次に解きたい問題':'次にやってみたい実験')+'、もう考えてる？','classroom',event.name+'　休憩時間');
 MX.say(s,'me','アカデミアに残るつもりです。実は、今の研究でどうしても気になることが一つあって……。','classroom','進路を話した日');
 MX.say(s,guest(m),'その話、もうちょっと聞かせて。あとで連絡先も教えてくれる？　公募の話が来たら知らせるよ。','classroom','進路を話した日');
}
function actions(s){
 const m=s.m,c=state(s),a=[];
 if(!c||m.y<3)return a;
 if(companySearch(s)){
   const closed=missedCompanyReport(s);
   if(!closed&&internSeason(m)){
     const conflict=internConflict(s);
     employers.forEach((f,i)=>available(c,i)&&a.push({...menu('intern:'+i,'インターン　'+f.type,f.work+'。同じ業種での面接で話せる経験になる。',c.interns.includes(i)?'体験済み':c.pending!==null?'参加中':conflict),weeks:2}));
   }
   if(interviewSeason(m))employers.forEach((f,i)=>{
     const name=firmName(c,i);
     if(name&&closed)a.push(menu('interview:'+i,'面接　'+name,'','D3発表会での報告がないため、今年度は応募できません。'));
     else if(name)a.push({...menu('interview:'+i,'面接　'+name,f.type+'　'+f.work+'。'+(c.interns.includes(i)?'研修の話ができそうだ。':'')),chance:jobChance(s,i)});
   });
 }
 if(aprilPhase(s))a.push(menu('reconsider','4月からの進路を相談する','先生にもう一度相談する。週は進まない。','',true));
 if(c.route==='academic'&&!degree(s)?.failed){
   const open=openDeadlines(s).sort((a,b)=>a.due-b.due);
   for(const p of open){
     const record=evidence(m);
     const reason=p.lv>=3?'完成済み':p.lv===2&&!record?'博士で得た成果が筆頭論文として掲載されたら書き足せる。':'';
     const step=['初稿を書く','推敲する','実績を加える','完成'][p.lv];
     const lines=[planTopic(m,p)+'を書く。','初稿を読み返して、研究の狙いを絞ろう。',record?'「'+record.title+'」を研究計画と結びつけよう。':'いまの原稿でも応募できる。','業績も確認した。'];
     a.push({...menu('write:'+p.id,p.name+'　'+step,'申請書 '+(p.lv?'Lv.'+p.lv:'未着手')+'　'+date(p.due)+'の週末に提出。'+lines[p.lv],reason),info:p.lv>=3});
   }
 }
 a.push(menu('plan','進路と締切を確認する',label(s),'',true));
 return a;
}
function write(s,p){
 const m=s.m,record=evidence(m);
 if(!p||p.status!=='open'||p.open>m.w||p.due<m.w||p.lv>=3||p.lv===2&&!record||degree(s)?.failed)return;
 const lv=++p.lv,host=scene(s,p);
 let line=lv===1?host.draft:host.edit;
 if(lv===2&&p.kind==='faculty')line+='　この部分は、学生と最初に取り組む課題にしよう。';
 if(lv===3){
   const article=record.journal+'の筆頭論文「'+record.title+'」';
   p.publication=m.papers.indexOf(record);
   const n=current(m,state(s)).filter(other=>other!==p&&other.lv===3).length;
   line=[
     article+'を業績欄に加えた。掲載通知を受け取ったとき、何度も画面を開き直したっけ。',
     '先生が指を置いたのは、'+article+'の最後の段落。「この続き、ここでやれるんじゃない？」',
     article+'で担当した仕事を一行で書いた。これなら、新しい研究にもどう役立つか伝わりそうだ。',
     '業績欄に'+article+'を入れた。分野の違う先生にも読んでもらえるように、略語をほどいた。',
     article+'の図を一枚だけ選ぶとしたら……。一番説明に苦労した図に決めた。',
     '研究計画のすぐ横に'+article+'を置く。前の仕事から次の実験まで、ようやく話がつながった。',
     article+'で残った問いに下線を引いた。この問いをどこまで確かめたいか、最後にもう一文だけ足した。'
   ][n%7];
 }
 MX.gain(s,'energy',-5);MX.gain(s,'study',1);
 const q=MX.say(s,'me',line,'room',p.name+'　'+['','初稿','推敲','業績を追記'][lv]);
 q.changes=[G.levelChange('application',p.kind==='pd'?'申請書':'応募書類',lv-1,lv)];
}
const companyTopics=[
 [['使い方を初めての人に説明してみたい。','装置のログから不調をたどる仕組みを考えたい。'],
  ['現場の要望が食い違ったとき、どうしますか？','それぞれの作業を見せてもらいます','まず小さな試作品を一緒に触ってみます','現場の人の作業を見るところから始めよう。','一緒に触れる試作品を作ってみたい。']],
 [['作った順に何が変わったかを追いたい。','工程の違いを皆で見直す時間を作りたい。'],
  ['研究室で作れた材料を量産するには、何を確かめますか？','原料の違いを調べます','条件のばらつきに強い作り方を探します','原料が変わる前後で比較してみたい。','量産時に許される条件の幅を見つけたい。']],
 [['測り直すかどうかの判断を記録しておこう。','予想外のデータを皆に見せる場を作りたい。'],
  ['新しい材料を少ししかもらえなかったら、何から始めますか？','試料に負担の少ない測定から始めます','依頼者に一番知りたいことを確認します','最初の一回をどう測るか、チームと相談しよう。','測る前に依頼者の疑問を聞くことを大切にしよう。']]
];
// Each follow-up keeps the original two areas of expertise and the
// original draw. Re-applying changes the conversation, not the odds.
const followupInterviews={
 '葵精機':['前回の面接から、研究の進め方はどう変わりましたか？','途中の結果も人に話すようになりました','比較できる条件を先に決めています','途中経過を話すと、疑問に早く気づける。','比べる条件を決めてから始めよう。'],
 '鞍馬計器':['前回から、作業で迷う人を減らすためにどんな工夫をしましたか？','失敗した例と成功した例を並べます','一度自分で手順を最初から試します','違いが見える例を添えよう。','手順書だけで作業できるか試してみよう。'],
 '西都化学':['前回は再現性について伺いました。今なら、結果のばらつきをどう共有しますか？','分布を図にして示します','どこまでなら許容できるか相談します','ばらつきもまとめて図にしよう。','許容範囲をチームで確かめておこう。'],
 '鳴滝電工':['前回の面接以降、条件を見直すときに重視するようになったことは？','先行研究との条件の違いです','一度に変える条件は一つに絞ります','条件を文献と並べて見直そう。','何を変えたか、一つずつ記録しよう。'],
 '桜坂材料研':['前回から、予想と違う結果の扱い方は変わりましたか？','説明の候補を並べて検討します','迷っている点も含めて相談します','別の解釈を残しておこう。','答えを出す前に一度人に見せよう。'],
 '山科基礎研':['前回お会いしてから、研究の優先順位をどう決めていますか？','見通しを立てるための予備調査から始めます','最初に研究の目的を共有します','最初に小さく試す時間を取ろう。','何を知りたいのか先に話し合おう。'],
 [referral]:['前回伺った装置のトラブル、今なら予防に何を提案しますか？','作業前に手順を読み合わせます','正常時の記録と比較します','事前に読み合わせておこう。','正常な記録も残しておこう。']
};
function followupPrompt(name,visits){
 if(!visits)return;
 const row=followupInterviews[name];
 if(visits===1||!row)return row;
 const topic={'葵精機':'研究の進め方','鞍馬計器':'作業手順の工夫','西都化学':'ばらつきの伝え方','鳴滝電工':'条件の見直し方',
   '桜坂材料研':'予想外の結果の扱い方','山科基礎研':'研究の優先順位',[referral]:'不調の防ぎ方'}[name];
 return ['前回は'+topic+'を伺いましたね。その経験を後輩にどう伝えますか？',
   '自分の失敗を例にして一緒に考えます','後輩自身のやり方を聞いてから提案します',
   topic+'について、失敗したときの記録も次の人に渡そう。',topic+'を教える前に、相手の考えを聞こう。'];
}
function doAction(s,id){
 const [,key,arg]=id.split(':'),m=s.m,c=state(s),i=Number(arg);
 if((key==='interview'||key==='intern')&&missedCompanyReport(s))return;
 if(key==='plan')MX.say(s,'',summary(s),'room','博士課程の進路メモ');
 if(key==='reconsider')consultApril(s,true);
 if(key==='write')write(s,byId(c,arg));
 if(key==='intern'){
   if(!available(c,i))return;
   c.pending=i;
   MX.gain(s,'energy',-8);MX.say(s,'me',employers[i].diary[0],'classroom','インターン 1週目');
 }
 if(key==='complete'&&c.pending!==null){
   const f=employers[c.pending];
   c.interns.push(c.pending);c.pending=null;
   MX.gain(s,'energy',-6);MX.gain(s,f.skill,2);MX.say(s,'me',f.diary[1],'classroom','インターン 2週目');
 }
 if(key==='interview'){
   if(!available(c,i))return;
   const f=employers[i],first=c.attempts[i]===0,name=firmName(c,i);
   c.attempts[i]++;
   const repeat=followupPrompt(name,c.previousInterviews?.[name]);
   const [notes,alternative]=companyTopics[i],prompt=repeat||(name===referral?
     ['納品した装置の調子が悪いと連絡がありました。まず何を聞きますか？','直前に変えた条件を聞きます','記録を一緒に確認します','異変の前後を聞くことから始めたい。','記録から原因を絞ってみよう。']:
     first?f.interview:alternative);
   // The employer's hypothetical examples are shared. A personal account
   // of doctoral work should use the candidate's own methods.
   const theoryStory=!repeat&&m.lab==='theory'&&i===2&&first;
   const responses=strengths(s,firmSkills[i][first?0:1]);
   // The same employer can recruit in either round. Keep the interview's
   // round on its offer, even if the student reconsiders before March.
   const recruitment=aprilPlan(s)?.path==='company'?'april':'regular';
   c.interview={name,recruitment,notes:theoryStory?['計算をやり直す判断の根拠を残そう。',notes[1]]:first&&!repeat?notes:prompt.slice(3),responses,draw:MX.roll(s)*100,base:jobChance(s,i)};
   MX.gain(s,'energy',-6);
   MX.ask(s,'examiner',prompt[0],responses.map((fit,k)=>replyOption('answer:'+k,theoryStory&&!k?'再計算するか、模型を見直すか迷った話をする':prompt[k+1],fit)),'classroom',name+(recruitment==='april'?'　4月入社の面接':'　博士採用面接'));
 }
}
function choose(s,id){
 const [,task,arg,detail]=id.split(':'),m=s.m,c=state(s);
 if(task==='april')return chooseApril(s,arg);
 if((task==='answer'||task==='scout')&&missedCompanyReport(s)){
   delete c.interview;
   MX.say(s,'me',summary(s),'room','博士課程の進路メモ');
   return;
 }
 if(task==='route'&&!c.route){
   c.route=arg;
   (c.routes??={})[Math.max(5,m.y)]=arg;
   if(arg==='academic'){
     MX.say(s,'prof',m.y===4?'今度の学会で、ほかの先生にも話してみたら？　学振PDはこの年度の3月第2週に募集が始まるよ。':'公募の案内、今年もそろそろ来る頃だね。行きたいところごとに、応募書類を用意しよう。','room','アカデミアを目指す');
     MX.say(s,'prof','採用には博士号が必要だよ。業績欄に博士での仕事を加えるなら、筆頭論文が出てからにしよう。面接の前には、専門の違う人に研究の話をする練習もしておこうか。','room','応募の前に');
     academicWeek(s);
   }else MX.say(s,'prof',m.y===4?'インターンに行けなくても面接は受けられるよ。博士の間に考え抜いたこと、自分の言葉で話してみて。':'春の面接は5月の最終週まで。まだ受けていない会社には、年が明けてからも応募できるよ。','room','企業で働く');
 }
 if(task==='reply'){
   const p=byId(c,arg);
   if(p?.status!=='interview'||p.answer!=null||!['0','1'].includes(detail))return;
   p.answer=Number(detail);
   assessInterview(s,p);
   MX.gain(s,'talk',1);
   // An old save may already display a question from the previous edition.
   // Only tie the outcome to a particular proposal if it was actually shown.
   const wait=p.kind==='pd'?'結果は'+date(resultsOn(p))+'だ。':'結果は2週間後だ。';
   if(p.hostInterview){
     const [answer,note]=scene(s,p).answers[p.answer];
     p.followUp=note;
     const thought=p.kind==='faculty'?'「'+answer+'」と答えたら、今度は学生役の先生から「それはどうして？」。研究室の後輩の顔が浮かんだ。':
       p.kind==='pd'?'話しているうちに、移った先で何がしたいのか、自分でもはっきりしてきた。':
       '「'+answer+'」。そこから、先方の'+(m.lab==='theory'?'データと模型の比較':'実験')+'の話で盛り上がった。';
     const fit=p.responses?.[p.answer];
     const reflection=fit?.edge>0?'　'+fit.example+'まで、具体的に話せた。':fit?.edge<0?'　自分の研究でどうしたかも、もう少し話せばよかったな。':'';
     MX.say(s,'me',thought+reflection+'　'+wait,'room',p.name+'　面接を終えて');
   }else MX.say(s,'me','自分の考えを話してきた。'+wait,'room',p.name+'　面接を終えて');
 }
 if(task==='answer'&&c.interview&&['0','1'].includes(arg)){
   const {name,notes,draw,base,responses,recruitment}=c.interview;
   const fit=responses?.[Number(arg)];
   // Older save files had already made the decision when the question appeared.
   const ok=Number.isFinite(draw)?draw<(s.flags?.superEasy?100:Math.min(98,base+(fit?.edge||0))):!!c.interview.ok;
   delete c.interview;
   MX.gain(s,'talk',2);
   const followUp=notes?.[Number(arg)]||'';
   if(fit?.edge>0)MX.say(s,'examiner',fit.example+'、うちでの仕事にもつながりますね。具体的な話が聞けてよかったです。','classroom',name+'　面接の終わりに');
   if(responses)MLife.askCompany(s,name);
   if(fit?.edge<0)MX.say(s,'me','あのときの実験ノートを見せながら説明できたら、もう少し伝わったかな。','classroom',name+'　面接の帰り道');
   const mail=MX.selectionMail(s,name);
   if(ok)addOffer(s,'industry-'+name,name,'company',followUp,mail,recruitment);
   const line=ok?name+'から内定の連絡だ！':name+'は見送りか。話したことは次に生かそう。';
   MX.say(s,'me',line+(followUp?'　面接の帰りに書いたメモを開いた。「'+followUp+'」':''),'home',name+'　選考結果');
 }
 if(task==='scout'){
   if(arg==='yes'){
     addOffer(s,'scout','北山技術開発','company');
     MX.say(s,'me','担当の方に配属先を聞いてみたら、研究室でよく使う装置の開発チームだった。条件も確認して、正式に内定の連絡をいただいた。','room','企業からの内定');
   }else MX.say(s,'me','声をかけてもらったお礼を伝えて、今回はお断りした。','room','企業への返事');
 }
}
function calendar(s,w){
 const m=s.m,c=state(s),d=MX.cal[w],a=[];
 if(!c||!d||d.y<3)return a;
 if(m.y>=5&&m.y===d.y&&!degree(s)?.failed&&w===springDate(s))a.push('博士課程修了後の進路相談');
 if(w===MX.at(4,6,2)||d.y>5&&d.month===4&&d.week===1)a.push('博士課程の進路相談');
 const selected=c.routes?.[Math.max(5,d.y)]??(Math.max(5,d.y)===Math.max(5,m.y)?c.route:'');
 const plan=aprilPlan(s),late=plan?.path==='company'&&d.y===m.y&&w>=plan.w;
 if(late&&(w<m.w||interviewing(c))){
   if(w===plan.w)a.push('4月入社の企業を探す');
   if(d.month===3&&d.week===4)a.push('企業面接の最終週');
 }else if(selected==='company'&&d.y>=4&&(w<m.w||companySearch(s)&&interviewing(c))){
   const report=MX.at(d.y,11,3);
   const missed=d.y===m.y?missedCompanyReport(s):degree(s)?.history?.some(h=>h.w===report&&h.label==='D3発表会未発表');
   if(missed&&w>=report)return a;
   if(internSeason(d)&&(w<m.w||interning(c))&&d.month===7&&d.week===1)a.push('博士インターン開始');
   if(internSeason(d)&&(w<m.w||interning(c))&&d.month===12&&d.week===4)a.push('インターン開始の最終週');
   if(interviewSeason(d)&&d.y>5&&d.month===4&&d.week===1)a.push('春の企業面接開始');
   if(interviewSeason(d)&&d.month===1&&d.week===1)a.push(d.y>5?'冬の企業面接開始':'企業面接開始');
   if(interviewSeason(d)&&(d.month===5&&d.week===5||d.y>5&&d.month===3&&d.week===4))a.push(d.y>5&&d.month===5?'春の企業面接最終週':'企業面接の最終週');
 }
 if(selected==='academic'){
   const pd=c.posts.find(p=>p.kind==='pd')||MX.jsps(4);
   if(w===pd.open)a.push('学振PD募集開始');
   if(w===pd.due)a.push('学振PD締切');
   if(w===pd.result&&pd.status!=='skipped'&&!pd.closedAt)a.push('学振PD 採否通知');
 }
 for(const p of c.posts){
   // Openings are unknown until the announcement. Neither pending outcome
   // nor interview eligibility should be exposed through the calendar.
   if(p.closedAt){
     if(w===p.closedAt&&p.status!=='skipped'&&p.status!=='cancelled')a.push(p.name+(p.unfiledOnLeave?' 未提出':p.status==='unfiled'?' 応募見送り':p.status==='missedInterview'?' 面接欠席・選考終了':p.status==='rejected'?' 書類見送り':' 選考終了'));
     if(w>=p.closedAt)continue;
   }
   if(p.open>m.w||degree(s)?.failed&&w>=m.w)continue;
   if(p.kind!=='pd'&&w===p.open)a.push(p.name+' 公募開始');
   if(p.kind!=='pd'&&w===p.due)a.push(p.name+' 締切');
   if(p.sentOnLeave&&w===p.due)a.push(p.name+' 自動提出');
   if(p.status!=='skipped'&&p.lv&&w===p.due+4)a.push(p.name+' 書類選考・通過者面接');
   if(p.kind!=='pd'&&p.answer!=null&&w===resultsOn(p))a.push(p.name+' 結果');
 }
 return a;
}
// Use the same final record before and after changing route or academic year.
function invitationResult(p){
 if(p.status==='cancelled')return (p.answer!=null?'面接後、':'応募後、')+date(p.closedAt)+'の招待講演を欠席したため選考終了。';
 if(p.status==='revoked')return (p.revokedAt?date(p.revokedAt)+'の':'')+'招待講演の欠席により内定取り消し。';
}
// Past selections are read-only. They never enter this year's pool of offers.
function priorApplications(s){
 const m=s.m,c=state(s),rows=[];
 if(!c)return rows;
 for(let y=m.y-1;y>=5;y--){
   const lines=[];
   for(const p of c.posts.filter(p=>p.y===y)){
     const result=invitationResult(p)||{
       offered:'採用内定。学位要件を満たせず着任見送り。',
       rejected:p.kind==='pd'?'不採用。':p.outcome==='screened'?'書類選考で不採用。':'面接後に不採用。',
       withdrawn:'学位要件を満たせず応募取下げ。',
       unfiled:p.unfiledOnLeave?'療養中に締切を迎え、未提出。':'学位要件を満たせず提出見送り。',
       missedInterview:'療養のため面接を欠席し、選考終了。'
     }[p.status];
     if(result)lines.push(p.name+'　'+(p.sentOnLeave?'療養中に自動提出。':'')+result);
   }
   for(const name of c.priorCompanies?.[y]||[])lines.push(name+'　企業内定。在籍延長に伴い辞退。');
   if(lines.length)rows.push([MX.grade(y)+'の応募記録',lines.join('\n')]);
 }
 return rows;
}
function summary(s){
 const m=s.m,c=state(s);
 const lines=[],job=selected(s),closed=missedCompanyReport(s);
 // Retain applications and the original offer in the record. A spring
 // decision made before taking leave no longer implies a joining date.
 const finished=m.done||!!m.doc.outcome;
 if(m.recoveryEnding)lines.push('療養のため休学');
 if(job)lines.push((m.recoveryEnding?'休学前の内定先　':'春からの進路　')+job.label);
 else if(finished&&!m.recoveryEnding)lines.push('博士課程終了時の進路　未定');
 else if(!finished&&m.y>=5&&degree(s)?.passed&&!springRecord(s)&&m.w<=springDate(s))lines.push(date(springDate(s))+'に先生と春からの進路を相談する。');
 if(c?.missedInvitationWeek)lines.push('招待講演に穴をあけたため、今後は助教の公募に応募できない。');
 const plan=aprilPlan(s),canReopen=!finished&&aprilPhase(s)==='passed';
 const regularOpen=c?.route==='company'&&interviewSeason(m)&&interviewing(c);
 if(!finished&&plan?.path==='company'){
   const count=employers.reduce((n,e,i)=>n+Math.max(0,e.names.length-c.attempts[i]),0);
   lines.push('4月入社の企業面接　'+(count?'3月第4週まで。未応募 '+count+'社。':firmName(c,0)===referral?'未応募 1社。'+referral+'が追加募集中。3月第4週まで。':'今年度の面接はすべて終了。'));
   if(degree(s).retry)lines.push('2月第2週の再審査も受ける。');
   if(degree(s).failed){
     if(interviewing(c)||offers(s).some(o=>o.kind==='company'))lines.push('企業の内定を受けると単位取得退学になる。');
     else lines.push(m.y<7?'先生と来年度の準備を相談しよう。':'先生と春からの進路を相談しよう。');
   }
 }else if(canReopen&&!regularOpen)lines.push((c?.route==='company'?'企業の通常募集は終了。':'')+'「4月からの進路を相談する」で先生に相談すると、4月入社の追加募集に応募できる。');
 else if(!finished&&plan&&aprilPhase(s))lines.push(label(s)+'。進路は先生にもう一度相談できる。');
 for(const p of current(m,c)){
   if(degree(s)?.failed&&p.status==='offered')
     lines.push(p.name+'　'+date(resultsOn(p))+'に採用内定。学位要件を満たせず着任見送り。');
   if(p.kind==='pd'&&p.status==='skipped'&&!p.unfiledOnLeave)lines.push('学振PD　今回は応募せず。');
   if(p.sentOnLeave)lines.push(p.name+'　療養中の'+date(p.due)+'に自動提出。');
   const result=invitationResult(p);
   if(result)lines.push(p.name+'　'+result);
   // A completed rejection remains part of this year's record even if
   // the degree requirement later closes all outstanding applications.
   if(p.status==='rejected')lines.push(p.name+'　'+(p.closedAt?date(p.closedAt)+'に':'')+
     (p.answer!=null?'不採用':'書類見送り')+(p.closedAt?'。':''));
   if(p.status==='missedInterview')lines.push(p.name+'　書類通過。療養のため'+date(p.closedAt)+'の面接を欠席し、選考終了。');
   if(p.status==='withdrawn')lines.push(p.name+'　学位要件を満たせず応募取下げ・選考終了');
   if(p.unfiledOnLeave)lines.push(p.name+'　未提出。療養中の'+date(p.due)+'に締切を迎え、'+(p.lv?'原稿は手元に残った。':'初稿が間に合わなかった。'));
   else if(p.status==='unfiled')lines.push(p.name+'　学位要件を満たせず提出見送り（原稿 Lv.'+p.lv+'）');
 }
 if(m.doc.outcome?.declined){
   lines.push('辞退した内定先　'+offers(s).filter(o=>o.kind==='company').map(o=>o.label).join('、'));
   return lines.join('\n');
 }
 if(!c?.route&&(job||finished))return lines.join('\n');
 if(!c?.route)return [...lines,m.y>5?'先生と今年の進路を相談しよう。':'D2の6月第2週、先生に進路を相談する。'].join('\n');
 if(c.route==='company'&&(!plan||finished||degree(s).passed&&plan.path==='stay')){
   const end=m.y<=5?MX.at(5,5,5):MX.at(m.y,3,4);
   const left=employers.flatMap((e,i)=>e.names.slice(c.attempts[i]));
   if(finished)lines.push('企業就職　今年度の面接はすべて終了。');
   else if(closed)lines.push('今年度の企業面接はすべて終了。'+(m.y<7?'来年度は4月から応募できる。':'3月の面談で今後の進路を相談しよう。'));
   else if(!canReopen||regularOpen)lines.push(!left.length||m.w>end?'企業就職　今年度の面接はすべて終了。':'企業就職　'+(m.y<=5?'インターンはD2の7〜12月。面接はD2の1月からD3の5月末まで。':'面接は4〜5月と1〜3月。インターンは7〜12月。')+'未応募 '+left.length+'社。');
   lines.push('インターン　'+(c.interns.map(i=>employers[i].type).join('、')||'未参加')+(c.pending!=null?'（研修中）':''));
 }else if(c.route==='academic'&&!(plan&&degree(s).failed)){
   const pdClosed=c.posts.some(p=>p.kind==='pd'&&(p.closedAt||p.status==='skipped'||p.status==='unfiled'||p.status==='withdrawn'));
   const recruiting=!finished&&!degree(s)?.failed&&plan?.path!=='company'&&(!plan||!degree(s)?.passed);
   if(recruiting)lines.push('アカデミア　'+(m.y<=5&&!pdClosed?'学振PDはD2の3月第2週から執筆、D3の5月第4週末に提出、9月第4週に採否発表。':'')+openings(c)+'の公募は4〜12月。');
   if(!m.recoveryEnding||degree(s)?.failed||degree(s)?.passed)lines.push(degree(s)?.failed?'博士号が採用条件のため、今年度の採用は見送り。':degree(s)?.passed?'博士号の取得条件を満たした。':'研究機関への着任には、年度末までに博士号を取得する必要がある。');
   // The general recruiting guide can end while an individual call is
   // still open. Use the same deadlines as the writing menu.
   const open=finished?[]:openDeadlines(s);
   if(open.length&&m.y>=5)lines.push(recruiting?
     '週末の締切に合わせて自動提出。通常の公募は4週後に書類選考、面接の結果はさらに2週後。'+(evidence(m)?'博士での筆頭論文を業績欄に加えられる。':'博士で得た成果が筆頭論文として掲載されたら、推敲した原稿に加えられる。'):
     '受付中の公募は、初稿があれば締切の週末に自動提出。');
   // PD decisions are disclosed in September. The June interview date is
   // public, so give advice from the calendar, never the hidden outcome.
   const next=current(m,c).filter(p=>p.status==='sent'&&m.w<p.due+4).sort((a,b)=>a.due-b.due)[0];
   if(recruiting&&next)lines.push(next.name+'の面接に備えて、発表練習で研究の狙いを短く説明してみよう。');
   if(c.contact&&!c.forwarded)lines.push(c.contact+'で先生に進路を相談した。');
   for(const p of current(m,c)){
     if(p.status==='open'&&!open.includes(p)){
       if(p.lv)lines.push(p.name+(m.recoveryEnding?'　休学前の原稿 Lv.':'　未提出の原稿 Lv.')+p.lv);
       continue;
     }
     const note={open:(p.lv?'申請書 Lv.'+p.lv:'未着手')+'　'+date(p.due)+'締切',sent:p.kind==='pd'?(m.w>=p.due+4?date(resultsOn(p))+'の採否通知待ち':'申請中　'+date(resultsOn(p))+'採否発表'):'応募済み　'+date(p.due+4)+'書類選考・通過者面接',interview:'面接済み　'+date(resultsOn(p))+'結果'}[p.status];
     if(note&&!p.closedAt&&!degree(s)?.failed)lines.push(p.name+'　'+note);
   }
 }
 const all=offers(s),firms=all.filter(o=>o.kind==='company');
 const mixed=firms.length&&firms.length<all.length&&!degree(s).passed&&!closed;
 if(mixed||!firms.length&&plan?.path==='company'&&!finished)
   lines.push('企業の内定先　'+(firms.map(o=>o.label).join('、')||'なし'));
 for(const o of firms)if(c.questions?.[o.label])lines.push(o.label+MLife.offerNote(c,o.label));
 const jobs=mixed?all.filter(o=>o.kind!=='company'):all;
 if(plan&&!jobs.length)return lines.join('\n');
 const conditional=(jobs.length?jobs.some(o=>o.kind!=='company'):c.route==='academic')&&!degree(s)?.passed;
 if(closed){
   lines.push('D3発表会で報告できなかったため、今年度は単位取得退学での就職もできない。');
   if(!jobs.length)return lines.join('\n');
 }
 const head=closed?(finished?'今年度の辞退先':'今年度の辞退予定先'):m.recoveryEnding?'休学前に受けた内定':conditional?(degree(s)?.failed?'着任を見送った内定先':'博士号取得が条件の内定'):'採用・内定';
 lines.push(head+'　'+(jobs.map(o=>o.label).join('、')||'なし'));
 return lines.join('\n');
}
globalThis.DCareer={priorApplications,init,restore,selected,newOffers,decideSpring,missInvitation,credit,week,after,duringLeave,openDeadlines,interviewDeadline,actions,choose,doAction,calendar,summary,offers,validOffers,label,labText,destinationKey,consultApril,companySearch,aprilPlan,aprilHint};
})();

