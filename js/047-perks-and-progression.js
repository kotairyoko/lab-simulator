
'use strict';
/* Permanent unlocks live outside the three save slots. A replay always starts
   with a new object. Nothing writes to the source slot during a replay. */
globalThis.MPerks=(()=>{
 const entries=[
  ['theory',500,'物性理論研究室','円のいる研究室へ。卒研の記録か「みずき」を選んで、修士から博士まで理論に挑戦。','隠し研究室'],
  ['replay',500,'修士課程から再開','自分の主人公が大学院に進んだときの記録から、M1の春をもう一度。','進学'],
  ['transfer',300,'もう一つの進学先','卒研時の能力や研究記録を引き継いで、前回とは別の研究室でM1を始める。単独で使用可。','進学'],
  ['doctor',600,'博士課程から始める','自分の修了時の記録か、3研究室の「みずき」を選んでD1の春へ。セーブと実績に対応。','進学'],
  ['cash',100,'初期所持金を増やす','配属初日の所持金に5,000円を追加。','4回生'],
  ['toolbox',120,'先輩の置き土産','実験工作キットと試料用の先細ピンセットを持ってスタート。','4回生'],
  ['bookshelf',160,'研究室の本棚','『グラフ解析の実践書』と『研究発表の組み立て方』を引き継ぐ。','4回生'],
  ['freeRoute',200,'進路自由選択','6月の研究室見学で、学内の量子ビーム研や他大学のマクロ量子研も第一志望に選べる。','4回生'],
  ['boost',300,'初期能力の強化','配属時に5つの能力がそれぞれ10上がる。','4回生'],
  ['focus',200,'得意分野の強化','配属時、好きな能力を1つ選んで＋15。初期能力の強化と併用すると選んだ能力は＋25。','4回生'],
  ['reunion',250,'歴代メンバーとの再会','卒業・修了した歴代メンバーが、同じ研究室にOB・OGとして遊びに来る。','交流'],
  ['memories',150,'研究室の思い出','これまでのプレイで経験したサブイベントを、タイトル画面から何度でも再鑑賞。','交流'],
  ['doctorFund',300,'博士の研究支援費','D1の春に一度だけ、研究機器の購入に役立つ30,000円を受け取れる。','博士'],
  ['hard',500,'ハードモード','修士・博士課程で体力消費が1.25倍（端数切り上げ）。休むタイミングが大事になる。','挑戦'],
  ['superHard',500,'スーパーハードモード','能力の伸びは半分（端数切り捨て、最低1）、体力消費は1.5倍。博士号を取ると新たな難易度が開放可能に。','挑戦'],
  ['superEasy',500,'スーパーイージーモード','能力の伸びは3倍、体力消費は半分。研究、面接、申請、査読の成功率は100％。締切や提出条件は共通です。','特別な難易度'],
  ['copy',10,'セーブデータのコピー','タイトルで記録を別のセーブ枠に複製。開放後は何度でも使えます。ファイルへのバックアップは開放前も使えます。','セーブ'],
  ['special',300,'特別テーマ','固体量子研で「高圧下で探す超伝導の相図」を修士のテーマ候補に追加。博士の面談から直接選びたい場合は、D1開始時にもチェックしてください。','修士・博士']
 ];
 const key='mslab.unlock.';
 const owned=id=>{try{return localStorage.getItem(key+id)==='1'}catch{return false}};
 function purchases(){
  const ids=new Set();
  let spent=0;
  // An unreadable key could be an existing purchase. Fail closed.
  try{
   for(const [id,cost] of entries)if(localStorage.getItem(key+id)==='1'){
    ids.add(id);spent+=cost;
   }
   return {ids,spent};
  }catch{return {ids,spent:null}}
 }
 const spent=()=>purchases().spent;
 function balance(book){
  const total=book.total(),{ids,spent}=purchases();
  const left=Number.isFinite(total)&&spent!==null?total-spent:null;
  return {ids,total,left,spent};
 }
 function unlock(book,id){
  const p=entries.find(t=>t[0]===id);
  if(!p)return false;
  book.retry?.();
  const {ids,left}=balance(book);
  if(left===null||left<p[1]||ids.has(id)||id==='theory'&&!book.has?.('doc-degree')||id==='superEasy'&&!book.has?.('super-hard-doctor'))return false;
  try{localStorage.setItem(key+id,'1');return owned(id)}catch{return false}
 }
 function page(book,api){
  const {total,ids,left,spent}=balance(book);
  const error=left===null,shortfall=left<0;
  const degree=book.has?.('doc-degree');
  // A pre-93 purchase may have survived a failed award write. Preserve
  // access and explain how to recover the original achievement.
  const missingDegree=ids.has('theory')&&!degree;
  const retry=api.btn('perk-retry',error?'再確認':'実績を再保存','mx-btn');
  const warning=error?'保存した実績と特典を確認できません。ブラウザの保存設定を確認してください。':
    book.temporary?'一部の実績が未保存です。このタブを閉じずに、ブラウザの空きを確保して再保存してください。':
    missingDegree?'理論研は開放済みですが、博士号の実績を確認できません。空きを確保し、学位授与式前の記録があれば授与式をもう一度進めてください。':
    shortfall?'使用済みの'+spent+' ptに対して、保存済みの実績が不足しています。実績を達成した記録を開き直してください。':'';
  const cards=entries.map(([id,c,n,d,tag])=>{
   const done=ids.has(id);
   if(id==='superEasy'&&!done&&!book.has?.('super-hard-doctor'))
     return '<article class="perk-card"><div class="perk-heading"><small>'+tag+'</small><h3>'+n+'</h3></div><p>'+d+'</p><div class="perk-foot"><b>'+c+' pt</b><span>スーパーハードで博士号を取得し、実績を保存すると開放できます。</span></div></article>';
   if(id==='theory'&&!done&&!degree)return '<article class="perk-card"><div class="perk-heading"><small>隠し特典</small><h3>？？？？研究室</h3></div><p>いずれかの研究室で博士号を取得し、実績を保存すると、もう一つの進学先が現れます。</p><div class="perk-foot">500 pt　実績「学位記を手に」が必要</div></article>';
   return '<article class="perk-card'+(done?' is-owned':'')+'"><div class="perk-heading"><small>'+tag+'</small><h3>'+n+'</h3></div><p>'+d+'</p>'+
     '<div class="perk-foot">'+(done?'<b>✓ 開放済み</b>':'<b>'+c+' pt</b>')+
     (done?'':error||shortfall?'<span>保存状態を確認してください</span>':left<c?'<span>あと '+(c-left)+' pt</span>':api.btn('perk-buy',c+' ptで開放','mx-btn',id))+'</div></article>';
  }).join('');
  return '<section class="mx mx-unlock perk-page"><div class="mx-page"><div class="mx-bar"><h2>特典開放</h2>'+api.btn('title','タイトルへ','btn soft')+'</div>'+
    '<div class="perk-balance"><span>使えるポイント <strong>'+(error||shortfall?'要確認':left+' pt')+'</strong></span>'+
    (error?'':'<span>'+(book.temporary?'保存済み':'累計')+' '+total+' pt　｜　開放済み '+ids.size+' / '+entries.length+'</span>')+'</div>'+
    (warning?'<div class="perk-warning" role="status"><span>'+warning+'</span>'+(error||book.temporary?retry:'')+'</div>':'')+
    '<p class="perk-guide">開放した特典は3枠共通で、何度でも使えます。開始時期や初期能力は「はじめから」「作り直す」で選べます。難易度は開始時と進学時に選べます。特別テーマは修士と博士の面談で選べます。交流の特典はプレイ中の記録にも反映されます。</p>'+
    '<div class="perk-grid">'+cards+'</div></div></section>';
 }
 const hasChoice=()=>owned('theory')||owned('replay')||owned('transfer')||owned('doctor');
 const modes=['hard','superHard','superEasy'];
 const stageIds={b4:['cash','toolbox','bookshelf','freeRoute','boost','focus',...modes,'special'],master:[...modes,'special'],doctor:['doctorFund',...modes,'special']};
 // B4 and M1 can use a single hard-mode checkbox. At D1 an unchecked
 // box would be ambiguous: the player can inherit M2 or return to normal.
 // An imported graduation record carries its own difficulty even when
 // this browser has no corresponding unlock. It can only be kept or reset.
 const importedMode=flags=>modes.some(id=>flags?.[id]&&!owned(id));
 const modeSelector=(stage,flags)=>owned('superHard')||owned('superEasy')||stage==='doctor'&&owned('hard')||
   stage!=='b4'&&importedMode(flags);
 const modeName=flags=>entries.find(([id])=>modes.includes(id)&&flags?.[id])?.[2]||'通常モード';
 function difficulty(stage,flags,lab){
  if(!modeSelector(stage,flags))return '';
  const options=entries.filter(([id])=>modes.includes(id)&&owned(id));
  const selected=options.find(([id])=>flags[id])?.[0];
  const inherit=!selected&&(stage==='doctor'||stage==='master'&&importedMode(flags));
  const radio=(id,n,d,checked)=>'<label class="mx-label"><input type="radio" name="perk" value="'+id+'"'+(checked?' checked':'')+'><span>'+n+(d?'<small>'+d+'</small>':'')+'</span></label>';
  return '<fieldset class="perk-choices"><legend>難易度</legend>'+
   (inherit?radio('inherit','前の難易度を引き継ぐ',lab?modeName(flags)+'で進学する。':'修了時の設定を継続。用意された主人公のみずきは通常モード。',true):'')+
   radio('normal',inherit?'通常モードで進学する':'通常モード','',!inherit&&!selected)+options.map(([id,c,n,d])=>radio(id,n,d,id===selected)).join('')+'</fieldset>';
 }
 function setDifficulty(s,use){
  const mode=modes.find(id=>use.has(id));
  if(!mode&&!use.has('normal'))return;
  for(const id of modes)delete s.flags[id];
  if(mode)s.flags[mode]=true;
 }
 function settings(stage='b4',lab,flags={}){
  const selectable=modeSelector(stage,flags);
  const boxes=entries.filter(([id])=>stageIds[stage].includes(id)&&owned(id)&&
    (!modes.includes(id)||!selectable)&&(id!=='special'||!lab||lab==='home')).map(([id,c,n,d])=>
    '<label class="mx-label"><input type="checkbox" name="perk" value="'+id+'"'+(stage!=='doctor'&&flags[id]?' checked':'')+'><span>'+n+'<small>'+d+'</small></span></label>'+
    (id==='focus'?'<label class="focus-choice">強化する能力<select id="focus-stat">'+Object.entries(G.names).map(([k,name])=>'<option value="'+k+'">'+name+' ＋15</option>').join('')+'</select></label>':'')).join('');
  return difficulty(stage,flags,lab)+(boxes?'<fieldset class="perk-choices"><legend>使う特典</legend>'+boxes+'</fieldset>':'');
 }
 function selected(stage,flags){
  const checked=globalThis.document?.querySelectorAll('input[name=perk]:checked')||[];
  const selectable=modeSelector(stage,flags);
  return new Set([...checked].map(el=>el.value).filter(id=>{
    if(id==='normal')return selectable;
    return stageIds[stage].includes(id)&&owned(id);
  }));
 }
 // Presets share their simulated cohort. Identify each new protagonist separately,
 // but preserve that identity when continuing a record or copying a save.
 let nextId=0;
 function identify(s){
  s.flags.alumniSeed=globalThis.crypto?.randomUUID?.()||[Date.now(),s.seed,++nextId].join('-');
 }
 function apply(s){
  identify(s);
  const use=selected('b4');
  for(const id of use){
   if(modes.includes(id)||id==='normal')continue;
   if(id==='cash')s.money+=5000;
   else if(id==='boost')for(const k in G.names)G.add(s,k,10);
   else if(id==='focus'){
    const key=document.querySelector('#focus-stat')?.value;
    if(Object.hasOwn(G.names,key))G.add(s,key,15);
   }
   else if(id==='toolbox'||id==='bookshelf'){
    if(id==='toolbox'){
      const note=globalThis.LabAlumni?.inheritance?.();
      if(note)s.flags.inheritedTool=note;
    }
    const items=id==='toolbox'?['kit','tweezers']:['graphbook','slides-guide'];
    for(const item of items)if(!s.items.some(it=>it.id===item))s.items.push({id:item,available:0});
   }else s.flags[id]=true;
  }
  setDifficulty(s,use);
  s.flags.initialStats={...s.stats};
 }
 function archive(s,num,commit=()=>true,previous){
  if(!MX.eligible(s))return false;
  try{return replaceRecord('mslab.b4.'+num,s,commit,previous)}catch{return false}
 }
 function archives(){
  return [1,2,3].flatMap(n=>{
   try{
    const key='mslab.b4.'+n,raw=localStorage.getItem(key),s=(globalThis.LabSave||JSON).parse(raw);
    return validGraduate(s)?[{n,s,key,raw}]:[];
   }catch{return []}
  });
 }
 const routes={home:'home',nov:'macro',feb:'beam'};
 const validGraduate=s=>MX.eligible(s)&&typeof s.player?.name==='string'&&s.stats&&s.bonds&&
   Array.isArray(s.history)&&Array.isArray(s.research?.graphs)&&Array.isArray(s.research?.raw);
 function recordText(r){
  const {s}=r,theme=Research.summary(s).theme;
  return [r.current?'現行':'控え',modeName(s.flags),theme||'卒研の記録','図'+s.research.graphs.length+'枚',s.flags.b4Date].filter(Boolean).join('　');
 }
 function graduates(slots){
  const list=archives();
  for(const {number:n,state:s,temporary,key,raw} of slots){
   if(temporary||!validGraduate(s)||list.some(r=>r.n===n&&r.s.seed===s.seed&&r.s.player.name===s.player.name&&
     r.s.route===s.route&&r.s.flags.alumniSeed===s.flags.alumniSeed&&r.s.research.topic===s.research.topic))continue;
   list.push({n,s,current:true,key,raw});
  }
  return list;
 }
 const branchId=r=>(r.current?'current-':'archive-')+r.n;
 function theoryMenu(api,slots,num,list=graduates(slots)){
  const start=(id,title,hint)=>api.btn('theory-play','<b>M1</b><span><strong>'+api.esc(title)+'</strong><small>'+api.esc(hint)+'</small></span><i aria-hidden="true">›</i>','start-choice',id);
  return '<section class="mx mx-unlock"><div class="mx-page"><div class="mx-bar"><h2>物性理論研究室</h2>'+api.btn('start-back','戻る','btn soft')+'</div><p class="mx-lead">セーブ '+num+' で修士1年の4月から始めます。卒研の実験力は計算力に引き継がれます。</p>'+
   '<h3>自分の卒研から</h3>'+(list.map(r=>start(branchId(r),r.s.player.name+'　／　セーブ '+r.n,recordText(r)+'　卒研の記録・能力・人間関係を引き継ぐ')).join('')||'<p>大学院に合格した卒業時の記録があると選べます。</p>')+
   '<h3>用意された主人公で</h3>'+start('preset','みずき','固体量子研で卒研を終えたところ。ここからの実績が残ります。')+'</div></section>';
 }
 // Prepare without changing the source. M1 options are applied to the copy
 // before initializing the lab so the very first interview sees them.
 function candidate(mode,id,slots,list){
  if(!owned(mode))return null;
  if(mode==='replay'){
   const r=(list||archives()).find(r=>String(r.n)===id);
   return r?{copy:JSON.parse(JSON.stringify(r.s)),lab:routes[r.s.route],origin:r}:null;
  }
  if(mode==='theory'&&id==='preset'){
   const copy=MTrial();
   copy.flags.doctorBaseline=Milestones.earned(copy);
   copy.seed=Math.floor(Math.random()*4294967296);
   identify(copy);
   copy.flags.transferFrom=copy.route;
   return {copy,lab:'theory'};
  }
  if(!['theory','transfer'].includes(mode))return null;
  const r=(list||graduates(slots)).find(row=>mode==='theory'?id===branchId(row):id.startsWith(branchId(row)+'-'));
  if(!r)return null;
  const copy=JSON.parse(JSON.stringify(r.s));
  copy.flags.transferFrom=copy.route;
  if(mode==='transfer'){
   const route=id.split('-')[2];
   if(!Object.hasOwn(routes,route)||copy.route===route||id!==branchId(r)+'-'+route)return null;
   copy.route=route;
  }
  return {copy,lab:mode==='theory'?'theory':routes[copy.route],source:r.current?r.n:null,origin:r};
 }
 function masterSettings(s,lab=routes[s.route]){
  return settings('master',lab,s.flags);
 }
 function startMaster(draft,custom=false){
  if(!draft)return null;
  const {copy,lab=routes[copy.route]}=draft;
  if(custom){
   const use=selected('master',copy.flags);
   setDifficulty(copy,use);
   if(!modeSelector('master',copy.flags)&&owned('hard')&&!use.has('hard'))delete copy.flags.hard;
   if(owned('special')&&lab==='home'){
    if(use.has('special'))copy.flags.special=true;
    else delete copy.flags.special;
   }
  }
  return MX.start(copy,lab)?copy:null;
 }
 const theoryStart=(id,slots)=>startMaster(candidate('theory',id,slots));
 const transferStart=(id,slots)=>startMaster(candidate('transfer',id,slots));
 function transferMenu(api,slots,num,list=graduates(slots)){
  return '<section class="mx mx-unlock"><div class="mx-page"><div class="mx-bar"><h2>もう一つの進学先</h2>'+api.btn('start-back','戻る','btn soft')+'</div>'+
   '<p class="mx-lead">卒研の記録を引き継ぎ、M1の4月からセーブ '+num+' で始めます。進学先を選ぶと開始します。</p>'+
   (list.length?list.map(r=>'<h3>'+api.esc(r.s.player.name)+'　<small>セーブ '+r.n+(r.current?' の卒業時':' の進学時')+'</small></h3>'+
    '<p>'+api.esc(recordText(r))+'<br>元の進学先　'+MX.labs[routes[r.s.route]]+'</p>'+
    Object.entries(routes).filter(([route])=>route!==r.s.route).map(([route,lab])=>
     api.btn('transfer-play','<b>M1</b><span><strong>'+MX.labs[lab]+'</strong><small>'+({home:'卒研をした研究室へ',macro:'他大学の研究室へ',beam:'学内の別の研究室へ'})[lab]+'</small></span><i aria-hidden="true">›</i>','start-choice',branchId(r)+'-'+route)).join('')).join(''):
    '<p class="start-empty">院試に合格して4回生を卒業すると、ここで別の進学先を選べます。</p>')+'</div></section>';
 }
 // Retain the last M2 graduation in each slot, before enrolling or replacing
 // the main save. Replays do not themselves create a new source.
 function replaceMaster(s,num,commit,previous){
  if(!MX.doctoralEligible(s))return commit();
  return replaceRecord('mslab.m2.'+num,s,commit,previous);
 }
 function replaceRecord(key,s,commit,old=localStorage.getItem(key)){
  // Keep the main slot intact if there is no room for the graduation archive.
  // If the second write fails, roll back only our own staging write.
  const staged=LabSave.write(key,JSON.stringify(s),old);
  try{return commit()}catch(error){
   if(old!==staged&&localStorage.getItem(key)===staged){
    if(old===null)localStorage.removeItem(key);else localStorage.setItem(key,old);
   }
   throw error;
  }
 }
 function masters(slots){
  return slots.flatMap(({number:n,state,temporary,key,raw})=>{
   const list=[],id='m2-'+n;
   if(!temporary&&MX.doctoralEligible(state))list.push({n,s:state,current:true,id,key,raw});
   try{
    const archiveKey='mslab.m2.'+n,text=localStorage.getItem(archiveKey),s=(globalThis.LabSave||JSON).parse(text);
    if(MX.doctoralEligible(s)&&s.m.v===1&&s.player&&s.flags&&s.research&&Array.isArray(s.m.projects)&&Object.hasOwn(MX.labs,s.m.lab)&&
       (!list.length||text!==raw&&JSON.stringify(s)!==JSON.stringify(state))){
     list.push({n,s,key:archiveKey,raw:text,id:list.length?'archive-'+id:id});
    }
   }catch{}
   return list;
  });
 }
 function enrollDoctor(s,preset=false){
  if(!MX.doctoralEligible(s))return false;
  const perks=selected('doctor',s.flags),fund=perks.has('doctorFund');
  MX.recordMasterMode(s); // Includes M2 saves from before the difficulty snapshot.
  setDifficulty(s,perks);
  if(s.m.lab==='home'&&perks.has('special'))s.flags.special=true;
  else delete s.flags.special; // D1 has its own selection, independent of the M1 interview.
  if(!MX.doctorate(s))return false;
  if(fund){
   MX.gain(s,'money',30000);
   MX.say(s,'me','研究支援費の3万円が振り込まれた。あの装置、今度こそ見積もりを取ってみよう。','room','春の研究支援費');
  }
  // A supplied character's B4 and master's accomplishments belong to them.
  // Only achievements earned through play should enter the shared ledger.
  if(preset){
    s.flags.doctorStartStats={...s.stats};
    s.flags.doctorBaseline=Milestones.earned(s);
  }
  return true;
 }
 function doctorStart(id,slots,list){
  if(!owned('doctor'))return null;
  const preset=['home','macro','beam'].includes(id);
  const original=preset?MSpectra.doctoralPreset(DTrial(id)):(list||masters(slots)).find(r=>r.id===id)?.s;
  if(!original)return null;
  const copy=MX.refreshText(preset?original:JSON.parse(JSON.stringify(original)));
  copy.seed=Math.floor(Math.random()*4294967296);
  if(preset)identify(copy);
  return enrollDoctor(copy,preset)?copy:null;
 }
 function menu(api,num,list=owned('replay')?archives():[]){
  const start=(grade,name,desc,action,id='')=>api.btn(action,'<b>'+grade+'</b><span><strong>'+name+'</strong><small>'+desc+'</small></span><i aria-hidden="true">›</i>','start-choice',id);
  return '<section class="mx mx-unlock"><div class="mx-page"><div class="mx-bar"><h2>セーブ '+num+'　開始時期</h2>'+api.btn('title','戻る','btn soft')+'</div>'+
   start('B4','4回生から始める','新しい主人公を作り、固体量子研に配属される日から。','start-b4')+
   (owned('theory')?start('M1','物性理論研究室へ','円と同じ研究室で、理論計算から新しい現象を予言しよう。','start-theory'):'')+
   (owned('transfer')?start('M1','もう一つの進学先','卒研の記録を選び、前回とは別の研究室へ。','start-transfer'):'')+
   (owned('replay')?(list.length?list.map(({n,s})=>start('M1','修士課程から再開','セーブ '+n+'　'+api.esc(s.player.name)+' ／ '+({home:'固体量子研（継続）',nov:'マクロ量子研（他大学）',feb:'量子ビーム研（学内）'})[s.route]+'<br>'+api.esc(recordText({s})),'replay',n)).join(''):'<p class="start-empty">修士課程から再開するには、4回生で卒業し、大学院へ進んでください。</p>'):'')+
   (owned('doctor')?start('D1','博士課程から始める','修士修了時の記録を選ぶか、3つの研究室から選んで始める。','start-doctor'):'')+'</div></section>';
 }
 function doctorMenu(api,slots,num,list=masters(slots)){
  const imported=list.find(({s})=>importedMode(s.flags));
  return '<section class="mx mx-unlock mx-trial"><div class="mx-page"><div class="mx-bar"><h2>博士課程から始める</h2>'+api.btn('start-back','戻る','btn soft')+'</div>'+
   '<p class="mx-lead">D1・4月 第1週から、セーブ '+num+' に記録します。主人公を選ぶと始まります。</p>'+settings('doctor',undefined,imported?.s.flags)+
   '<h3>自分の主人公で続ける</h3>'+
   (list.length?list.map(({n,s,id,current})=>api.btn('doctor-play','<b>'+n+'</b><span><strong>'+api.esc(s.player.name)+' ／ '+MX.labs[s.m.lab]+'</strong><small>セーブ '+n+' の修了時（'+(current?'現行':'控え')+'）　'+api.esc(s.m.thesis.title||s.m.projects[s.m.active]?.title)+'　'+modeName(s.flags)+'</small></span><i aria-hidden="true">›</i>','start-choice',id)).join(''):'<p>博士進学を決めて修士を修了すると、ここから自分の研究を引き継げます。</p>')+
   '<h3>みずきの研究を引き継ぐ</h3><p>選んだ研究室で博士課程へ。ここから達成した実績が記録されます。</p>'+labCards(api,'doctor-play')+'</div></section>';
 }
 function labCards(api,action){
  return '<p>みずきは固体量子研で卒研をしました。修士で選んだ研究室で博士課程に進み、恋人とのお付き合いも続いています。</p><div class="trial-labs">'+[
   ['home','新物質のNMRと低温相','学振DC1','room','flask'],
   ['macro','新物質合成','GROW','macroLab','plot'],
   ['beam','光電子分光で追う電子の分散','GROW','beamLab','users']
  ].map(([id,line,grant,art,ic])=>'<button class="trial-lab" data-do="'+action+'" data-id="'+id+'"><canvas data-scene="'+art+'" aria-hidden="true"></canvas><strong>'+api.icon(ic)+MX.labs[id]+'</strong><span>'+({home:'卒研から継続',macro:'修士から他大学へ',beam:'修士から学内の別の研究室へ'})[id]+'<br>修論　'+line+'<br>'+grant+' 採択<br>恋人　'+(id==='macro'?'森 悠':'伊藤 灯')+'</span></button>').join('')+'</div>';
 }
 return {candidate,startMaster,masterSettings,modeName,theoryMenu,theoryStart,owned,spent,balance,page,unlock,settings,apply,archive,archives,graduates,transferMenu,transferStart,menu,hasChoice,replaceMaster,masters,enrollDoctor,doctorStart,doctorMenu,labCards};
})();

