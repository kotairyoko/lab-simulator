
'use strict';
globalThis.Hub = (() => {
  const navItems = [
    ['status','能力・メンバー','users'], ['notebook','研究ノート','note'],
    ['calendar','年間予定','cal']
  ];

  function art(mode='room',lab) {
    const label=lab==='beam'||lab==='macro'?MX.labs[lab]+(mode==='room'?'の居室':'の実験室'):
      mode==='room'?'午後の光が差し込む研究室の学生部屋':'低温測定の実験室';
    return '<canvas class="hub-paint" data-scene="'+mode+'" role="img" aria-label="'+
      label+'"></canvas>';
  }

  function imageButton(api,action,icon,label,kind,id='') {
    return api.btn(action,api.icon(icon)+'<span>'+api.esc(label)+'</span>',kind,id);
  }

  function monthWeek(s) {
    return G.monthWeek(s.week);
  }

  function semester(s) {
    if(s.week<18)return '前期・院試準備';
    if(s.week<23)return s.route?'夏休み・進学先の確認':'夏休み・院試準備';
    if(s.week<27)return '夏休み・自由期間';
    return '後期・卒業研究';
  }

  // Date labels use the displayed week; a restored receipt can precede the live game clock.
  function yearBadge(week=0,year='B4') {
    const {month}=G.monthWeek(week%52);
    const season=month<3 || month===12?'winter':month<6?'spring':month<9?'summer':'autumn';
    const grade=/^(M[12]|D[1-5])$/.test(year)?year:'B4';
    return '<b class="hub-year-badge '+season+'" aria-label="'+(grade==='B4'?'学部4回生':(grade.startsWith('D')?'博士':'修士')+grade[1]+'年')+'">'+grade+'</b>';
  }

  function calendarHud(s,subtitle) {
    const d=s.m || monthWeek(s);
    const badge=s.m?yearBadge(s.m.w-1,MX.grade(s.m.y)):yearBadge(s.week);
    const label=subtitle??(s.m?MX.labs[s.m.lab]:semester(s));
    return '<div class="hub-date">'+badge+'<div class="hub-date-line"><b>'+d.month+'</b><span>月</span>'+
      '<strong>第'+d.week+'週</strong></div><span class="hub-season">'+
      String(label).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</span></div>';
  }

  function weeklyStats(s,api) {
    const values=[['体力',s.energy],...Object.entries(G.names).map(([key,label])=>[label,s.stats[key]])];
    return '<dl class="hub-summary" aria-label="今週の能力">'+values.map(([label,value],i)=>
      '<div><dt>'+api.esc(label)+'</dt><dd>'+api.esc(value)+(i?Views.skillRank(value):'')+'</dd></div>').join('')+'</dl>';
  }

  function playerHud(s,api) {
    const stamina=Math.max(0,Math.min(100,Math.round(Number(s.energy)||0)));
    const mode=stamina<=25?'low':stamina<50?'medium':'normal';
    const skills=Object.entries(G.names).map(([key,label])=>
      '<div class="hub-skill"><dt>'+api.esc(label)+'</dt><dd>'+api.esc(s.stats[key])+Views.skillRank(s.stats[key])+'</dd></div>'
    ).join('');
    const year=s.m?MX.grade(s.m.y):'4回生';
    return '<section class="hub-player" aria-label="主人公の状態"><div class="hub-person-row"><strong'+Campus.rankAttr('self',year)+'>'+api.esc(s.player.name)+'</strong><span>'+year+'</span></div>'+
      '<div class="hub-energy-line"><span>体力</span><b>'+stamina+'<small> / 100</small></b></div>'+
      '<div class="hub-energy hub-energy-'+mode+'" aria-hidden="true"><i style="width:'+stamina+'%"></i></div>'+
      '<div class="hub-wallet"><span>所持金</span><b>¥'+api.esc(s.money.toLocaleString('ja-JP'))+'</b></div>'+
      '<dl class="hub-skills" aria-label="現在の能力">'+skills+'</dl></section>';
  }

  // B4 weeks are zero-based. Both graduate calendars begin at week 1.
  function calendarCard(s,api) {
    const now=s.m?.w??s.week, last=s.m?MX.limit(s.m):51;
    for(let w=now;w<=last;w++) {
      const entries=s.m?MX.calendar(s,w):G.calendar(w,s);
      if(!entries.length)continue;
      const label=entries.join('・');
      const date=s.m?MX.date(w).replace(/^[MD]\d　/,''):G.date(w);
      const when=label.includes('期限')?date:w===now?'今週':w===now+1?'来週':date;
      return imageButton(api,s.m?'mx-go':'calendar','cal',when+'　'+label,'hub-notice-button',s.m?'calendar':'');
    }
    return s.m?imageButton(api,'mx-go','cal','今週　自由行動','hub-notice-button','calendar'):'';
  }

  function nav(api,graduate=false) {
    const target=(action,icon,label)=>imageButton(api,graduate?'mx-go':action,icon,label,'hub-dock-button',graduate?action:'');
    return '<nav class="hub-dock" aria-label="ゲームメニュー">'+
      navItems.map(([action,label,icon])=>target(graduate&&action==='notebook'?'notes':action,icon,label)).join('')+
      api.readingControl()+api.btn(graduate?'mx-go':'title','タイトルへ','hub-home-button',graduate?'title':'')+'</nav>';
  }

  function slotInfo(record) {
    const s=record.state, number=record.number, occupied=!!s||record.raw!==null;
    const name=s?.player.name||(occupied?'読み込めない記録':'未使用');
    let detail=s?(s.phase==='end'?(s.flags?.recoveryEnding?'自分のペースで':s.flags?.delivered?'卒業の記録':'4回生の記録'):G.date(s.week)):'';
    if(s?.m)detail=s.m.done?(s.m.recoveryEnding?'自分のペースで':s.m.doc?MX.grade(s.m.y)+'・'+(s.m.doc.outcome?.degree?'博士号取得':s.m.doc.outcome?.withdraw?'単位取得退学':'進路未定'):s.m.completed?'修了の記録':s.m.career?.noDegreeJob?'M2・就職（修士号なし）':'M3・来年こそ'):MX.date(s.m.w);
    if(s)detail+=' · '+MPerks.modeName(s.flags);
    if(record.temporary)detail+=' · 未保存';
    return {s,number,occupied,name,detail};
  }

  function slotButton(record,api,action,command,disabled=false,id=record.number) {
    const {number,name,detail}=slotInfo(record);
    const label='セーブ '+number+'　'+name+(detail?'　'+detail:'')+'　'+action;
    const lines=detail.split(' · ').map(t=>'<span style="display:inline-block;max-width:100%">'+api.esc(t.replace(/モード$/,''))+'</span>');
    return '<button type="button" class="save-open" data-do="'+command+'" data-id="'+id+'" aria-label="'+api.esc(label)+'"'+(disabled?' disabled':'')+'>'+
      '<span class="save-number" style="color:inherit" aria-hidden="true">'+String(number).padStart(2,'0')+'</span><span class="save-player"><strong>'+api.esc(name)+'</strong>'+
      (detail?'<small style="color:inherit">'+lines.join('<wbr> ')+'</small>':'')+'</span><span class="save-action" style="color:inherit">'+action+'</span></button>';
  }

  function titleCover(menu) {
    return '<section class="hub-cover" aria-label="ゲームタイトル">'+art()+'<div class="hub-cover-shade"></div><div class="spring-light" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div><canvas class="mx-cast far actor-sprite" role="img" aria-label="主人公" data-person="default-student" data-pose="study" data-facing="right"></canvas><canvas class="mx-cast actor-sprite" role="img" aria-label="固体量子" data-person="azusa" data-pose="joy" data-facing="left"></canvas>'+
      '<div class="hub-title-content">'+
      '<h1>固体量子研へ<br><em>ようこそ！<svg class="title-orbit" aria-hidden="true" viewBox="0 0 96 90"><g stroke="currentColor" stroke-width="3" fill="none"><ellipse cx="46" cy="43" rx="39" ry="14" transform="rotate(-33 46 43)"/><ellipse cx="46" cy="43" rx="39" ry="14" transform="rotate(49 46 43)"/></g><circle cx="46" cy="43" r="6.5" fill="#fff"/><circle cx="16" cy="54" r="5" fill="#fdb594"/><path d="M75 4Q76 15 86 16Q76 17 75 28Q74 17 64 16Q74 15 75 4" fill="#edfc79"/></svg></em></h1>'+
      '<div class="save-menu">'+menu+'</div></div></section>';
  }

  function recordTopic(s){
    if(!s)return '';
    if(s.m)return s.m.thesis?.title||s.m.projects[s.m.active]?.title||'';
    try{return Research.summary(s).theme}catch{return ''}
  }
  function archiveNotice(previous,next,api,b4=false){
    const topic=recordTopic(next);
    const incoming=api.esc(next.player.name+'（'+MPerks.modeName(next.flags)+'）'+(topic?'「'+topic+'」':''));
    if(previous.raw===null)return '修了時の控えに'+incoming+'を保存します。';
    const oldTopic=recordTopic(previous.state);
    const current=api.esc(previous.state?previous.state.player.name+'（'+MPerks.modeName(previous.state.flags)+'）'+(oldTopic?'「'+oldTopic+'」':''):'読み込めない記録');
    const label=(b4?'卒研':'修了時')+'の控え';
    return (current===incoming?label+'を同じ名前・テーマの現行記録で更新します。':label+'は'+current+'から'+incoming+'に替わります。')+
      '前の控えを残すには別の枠を選んでください。';
  }
  function copyMenu(slots,api,{from,to,backup}) {
    function summary(record,label) {
      const {s,number,name,detail}=slotInfo(record);
      // Keep the archived thesis title for graduation backups. A running
      // save can have switched projects since the thesis was submitted.
      const lab=s?.m?MX.labs[s.m.lab]:'固体量子研';
      const current=s?.m?s.m.projects?.[s.m.active]?.title:recordTopic(s);
      const topic=s?lab+'　／　'+(current||'テーマ未選択'):'';
      return '<div class="copy-summary"><b>'+label+'</b><div><strong>'+(record.imported?'':('セーブ '+number+'　'))+api.esc(name)+'</strong>'+
        (detail?'<small>'+api.esc(detail)+'</small>':'')+(topic?'<small>'+api.esc(topic)+'</small>':'')+'</div></div>';
    }
    const cancel=api.btn('title','キャンセル','copy-cancel');
    const source=summary(from,from.recovery?'未保存分':from.imported?'読込元':'コピー元');
    if(to)return titleCover('<h2>セーブ '+to.number+' を上書きしますか？</h2><div class="copy-card">'+source+summary(to,'今の記録')+
      '<p class="copy-alert">'+(backup?archiveNotice(backup,to.state,api)+'卒研の控えは変わりません。':'今の記録は元に戻せません。進学時の控えは変わりません。')+
      '</p><div class="copy-actions">'+cancel+api.btn('slot-reselect','別の枠を選ぶ','copy-cancel')+
      api.btn('slot-confirm',from.recovery?'上書きして保存':from.imported?'上書きして読み込む':'上書きしてコピー','copy-accept',to.number)+'</div></div>');
    const rows=slots.filter(slot=>slot!==from&&(!from.recovery||slot.number!==from.number)).map(slot=>{
      const used=slot.raw!==null||slot.temporary;
      const action=slot.temporary?'保存待ち':used?'上書き確認':from.recovery?'ここに保存':from.imported?'ここに読込':'ここにコピー';
      return '<li class="save-row'+(used?' is-recorded':' is-primary')+'">'+slotButton(slot,api,action,'slot-target',slot.temporary)+'</li>';
    }).join('');
    return titleCover('<h2>'+(from.recovery?'未保存分の保存先':from.imported?'ファイルの保存先':'コピー先を選ぶ')+'</h2><div class="copy-card">'+source+'<ol>'+rows+'</ol>'+
      '<p>'+(from.imported?'この端末で取得済みの実績や特典は残ります。読み込んだ記録から実績を再判定します。':'コピー元の記録はそのまま残ります。')+'博士進学が決まった修了記録を上書きすると、その枠の修了時の控えも更新します。</p><div class="copy-actions">'+cancel+'</div></div>');
  }

  function backups(slots,api,recoveries=[]){
    const pending=recoveries.map((slot,i)=>
      '<li class="save-row is-recorded">'+slotButton(slot,api,'別の枠へ','save-recover',false,i)+'</li>').join('');
    const rows=slots.filter(slot=>slot.state).map(slot=>
      '<li class="save-row is-recorded">'+slotButton(slot,api,'書き出す','save-export')+'</li>').join('');
    return titleCover('<h2>セーブの引っ越し</h2><div class="copy-card">'+
      (pending?'<p>このタブだけに残る未保存分です。選ぶとファイルへの退避や別の枠への保存ができます。</p><ol>'+pending+'</ol>':'')+
      '<p>1枠ずつファイルに保存します。実績・購入済みの特典・思い出・進学時の控えは元の端末に残ります。</p><p>移行先では、セーブから確認できる実績を再判定します。購入済みの特典は引き継がれません。</p>'+
      (rows?'<ol>'+rows+'</ol>':'')+
      '<div class="copy-actions">'+api.btn('title','戻る','copy-cancel')+api.btn('save-import','ファイルを読み込む','copy-accept')+'</div>'+
      '<p>自分で書き出したファイルを選び、名前と保存先を確認してください。</p>'+
      '<div class="copy-actions">'+api.btn('save-compact','旧セーブと進学時の控えを圧縮','copy-cancel')+'</div>'+
      '<p>通常の保存は自動で圧縮します。未保存の枠はまとめて圧縮する対象から外れます。</p></div>');
  }
  function title(slots, api, members=null) {
    const gallery=globalThis.MPerks?.owned('memories');
    const recommended=slots.find(r=>r.state)||slots.find(r=>r.raw===null);
    const buttons=slots.map(record=>{
      const {s,number,occupied,name}=slotInfo(record);
      const action=s?'つづきから':occupied?'作り直す':'はじめから';
      const copy=s&&!record.temporary&&record.raw!==null&&globalThis.MPerks?.owned('copy')?'<button type="button" data-do="slot-copy" data-id="'+number+'" class="save-reset save-copy" aria-label="セーブ '+number+'・'+api.esc(name)+'をコピー">コピー</button>':'';
      const reset=s&&!record.temporary?'<button type="button" data-do="slot-new" data-id="'+number+'" class="save-reset" aria-label="セーブ '+number+'・'+api.esc(name)+'の記録を作り直す">作り直す</button>':'';
      return '<li class="save-row'+(occupied?' is-recorded':'')+(record===recommended?' is-primary':'')+'">'+
        slotButton(record,api,action,s?'slot-open':'slot-new')+copy+reset+'</li>';
    }).join('');
    return titleCover('<h2>セーブデータ</h2><ol>'+buttons+'</ol>'+
      '<div class="mx-start chapter-start'+(gallery?' with-memories':'')+'">'+
      '<button class="title-tool perk-link" data-do="perks"><svg viewBox="0 0 24 24" aria-hidden="true" width="19" height="19" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="none"><path d="M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9c-3-9-11-5-6-1 1 .8 3 1 6 1s5-.2 6-1c5-4-3-8-6 1z"/></svg>特典開放</button>'+
      '<button class="title-tool alumni-link" data-do="alumni-open"><svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20" stroke="currentColor" stroke-width="1.7" fill="none"><path d="M3 3h18v18H3zM2 8h3m-3 8h3m3 1c0-5 10-5 10 0"/><circle cx="13" cy="9" r="3"/></svg>歴代メンバー'+(members==null?'':'<small>'+members+'/10</small>')+'</button>'+
      (gallery?'<button class="title-tool memory-link" data-do="memory-open">'+api.icon('book')+'研究室の思い出</button>':'')+
      '<a class="defense-link" href="./Bakusoku_Hakase_60s.html">'+
        '<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8" aria-hidden="true"><path d="M10 2h4m-2 0v3m6 2 1.6-1.6"/><circle cx="12" cy="13.5" r="8.5"/><path stroke="none" fill="currentColor" d="m13.8 7.2-6 7.3h3.6l-1 5.3 6-7.4h-3.7z"/></svg>'+
        '<span><strong>爆速！博士号</strong> <span>60秒ディフェンス編</span></span>'+
        '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10h13m-5-5 5 5-5 5"/></svg>'+
      '</a>'+'</div>'+'<div class="slot-tools">'+api.readingControl()+api.btn('backups','セーブの引っ越し','backup-open')+'</div>');
  }

  function crowd(s,api) {
    const people=s.m?MSocial.present(s):Campus.present(s);
    return '<div class="hub-people"><span>在室</span><div class="hub-people-list">'+people.map(m=>
      '<button type="button" class="hub-person" data-do="'+(s.m?'mx-go':'member')+'" data-id="'+api.esc((s.m?'member:':'')+m.id)+'" aria-label="'+api.esc(m.name+'（'+m.year+'）のプロフィール')+'" title="'+api.esc(m.name+'（'+m.year+'）')+'">'+
      '<canvas '+(s.m?'data-mface':'data-person')+'="'+api.esc(m.id)+'" aria-hidden="true"></canvas><span'+Campus.rankAttr(m.id,m.year)+'>'+api.esc(Campus.shortName(m))+'</span></button>').join('')+'</div></div>';
  }

  function milestones(s) {
    const w=WeekEvents.weeks;
    const goals=[];
    const exam=WeekEvents.nextExam(s);
    if(s.week<=w.taPresentation)goals.push({week:w.taPresentation,name:'論文紹介',type:'taPresentation'});
    if(exam)goals.push({week:exam.week,name:exam.short,type:'exam'});
    if(s.week>=w.free && s.week<w.theme)goals.push({week:w.theme,name:'卒研開始',type:'theme'});
    if(s.week>=w.theme){
      if(s.week<=w.midterm)goals.push({week:w.midterm,name:'中間発表',type:'midterm'});
      if(s.week<=w.thesis)goals.push({week:w.thesis,name:'卒論発表',type:'thesis'});
      if(s.flags.defenseRetry && s.week<=w.retake)goals.push({week:w.retake,name:'卒論再発表',type:'retake'});
      if(s.flags.conference && s.week<=w.conference)goals.push({week:w.conference,name:'物理学会',type:'conference'});
      if(s.week>w.thesis){
        goals.push({week:w.graduation,name:s.flags.delivered?'卒業式':'卒論提出期限',type:'yearEnd'});
      }
    }
    return goals.sort((a,b)=>a.week-b.week);
  }

  function deadlineBoard(s,goals,api) {
    if(!goals.length)return '';
    const items=goals.map(({week,name})=>{
      const left=week-(s.m?.w??s.week);
      const time=left?'あと<b>'+left+'</b>週':'<b>今週</b>';
      return '<div class="hub-deadline"><dt>'+api.esc(name)+(left?'まで':'')+'</dt><dd>'+time+'</dd></div>';
    });
    return '<dl class="hub-goals" aria-label="主な予定までの残り週数">'+items.join('')+'</dl>';
  }

  function slideReminder(s,goals) {
    const r=s.research;
    if(!r || r.slides)return '';
    const talk=goals.find(g=>['midterm','thesis','conference'].includes(g.type));
    if(!talk)return '';
    const [steps,plan]=r.graphs.length
      ? [1,'図はそろってる。今週こそスライドにまとめよう。']
      : r.raw.length ? [2,'まずはデータを解析して、スライドに載せる図を作ろう。']
      : r.prepared ? [3,'測定の準備はできた。今週はデータを取りたいな。']
      : [4,'測定も解析もこれからや。今週は測定の準備をしよう。'];
    const available=talk.week-s.week+1;
    if(available>steps+1)return '';
    const name=talk.type==='conference'?'学会発表':talk.name;
    if(available<steps){
      if(talk.type==='thesis')return '卒論発表の資料、間に合いそうにない……。';
      return name+'のスライド、今からじゃ間に合いそうにない……。';
    }
    const when=available===1?'今週は'+name+'！　':available===2?'来週は'+name+'だ。':name+'が近づいてきた。';
    if(talk.type==='conference' && r.retakeSlides)return when+'再発表の資料は途中経過だけだ。学会用にスライドを作ろう。';
    return when+plan;
  }

  function examLine(exam,left,brief) {
    const name=exam.week===WeekEvents.weeks.entrance?'院試':exam.week===WeekEvents.weeks.fallExam?'秋の院試':'冬の院試';
    if(left===0)return name+'本番！　今週、最後の復習をやっておこう。';
    const line=(left===1?'来週':'再来週')+'は'+name+'か。';
    if(brief)return line;
    return line+(left===1?'過去問で間違えたところを、もう一度見直そう。':'一度、本番と同じ時間で過去問を解いてみようかな。');
  }

  // Detailed scheduling stays in the notebook. A thought should leave
  // room for another event, especially around the winter entrance exam.
  function thesisReminder(s) {
    const plan=Research.thesisDeadline(s);
    if(!plan)return '';
    const r=s.research, w=WeekEvents.weeks;
    if(s.week>=w.conference-2 || (s.week>w.retake && s.energy<=10))return plan;
    if(s.flags.nextYearPlan)return '来年度のこと、先生と話せてよかった。忘れないうちにメモしておこう。';
    if(Research.thesisTooLate(s))return '卒論、今年の締め切りには間に合わない……。先生と来年度のことを相談しよう。';
    if(r.graphs.length>=2)return '図はそろった。2週間で卒論を書き上げて、先生に提出しよう。';
    const figures=r.graphs.length?'卒論の図はあと一枚。'+(Research.options(s).some(o=>!o.disabled&&o.outputs?.length)?'手元のデータを解析しよう。':'もう一度測定しよう。'):
      r.raw.length?'まずはデータを解析して、卒論に載せる図を作ろう。':
      r.prepared?'急いで測定しないと、卒論の図がそろわない。':'卒論の図をそろえるために、まずは測定の準備や。';
    return figures+'書くのに2週間は残しておこう。';
  }

  // Only suggest actions available in this notebook. A new analysis method
  // can add a plot to an old measurement without another trip to the lab.
  function researchThought(s) {
    const r=s.research, week=s.week, w=WeekEvents.weeks;
    if(!r.topic||week<w.theme||week>w.graduation)return '';
    const options=Research.options(s).filter(o=>!o.disabled);
    const can=id=>options.some(o=>o.id==='r:'+id);
    const remaining=w.graduation-week+1;
    const journal=options.some(o=>o.id.startsWith('r:submit:'));
    if(week>=w.graduation-2&&journal)return '今の原稿なら投稿できる。年度内に出すなら、投稿先を決めよう。';
    if(week===w.graduation)return '';
    const setup=Research.measurementSetup(s);
    if(!setup)return '';
    if(can('prep'))return '最初は測定準備や。試料と装置を確かめておこう。';
    const mayMeasure=remaining>=2&&r.prepared;
    if(!r.raw.length)return mayMeasure?(setup.nmr?'準備ができた。まずはスペクトルを測定して、信号を探そう。':
      '準備ができた。まずは磁場をかけずに電気抵抗を測定してみよう。'):'';
    if(can('thesis'))return week===w.review&&s.flags.b4MidtermGiven?'中間発表の質疑を覚えてるうちに、卒論を書き始めよう。':
      '卒論の図はそろった。今から2週間で書き上げよう。';
    const analysis=options.find(o=>o.outputs?.includes('single'))||options.find(o=>o.outputs?.length);
    if(analysis){
      if(!r.graphs.length)return '最初のデータ、図にしたら何が見えるかな。まずは解析してみよう。';
      const id=analysis.id.split(':')[2];
      return analysis.outputs.includes('single')?'測定'+id+'を解析して、前の図と見比べてみよう。':
        '測定'+id+'のデータで、覚えたばかりの解析を試してみよう。';
    }
    if(!r.submitted&&journal)return '論文がまとまった。どの雑誌に投稿しようかな。';
    if(r.paper&&!r.submitted){
      const keys=Research.previousPaperFigures(s);
      if(r.paper>=4&&keys.length>=3&&!Research.paperConflict(s,keys)){
        if(s.stats.read<Research.paperReadFloors[3]&&can('literature'))
          return '投稿前に文献調査をして、先行研究との違いを整理しておこう。';
        if(Research.reviewingTalk(s)&&can('slides'))return '投稿の前に発表を振り返ろう。質疑で出た疑問、今の図で説明できるかな。';
        if(can('literature'))return '文献調査で、ほかの人の解析方法を調べてみよう。';
      }
      if(can('paper')){
        const draft=Research.paperPreview(s,keys);
        if(!draft.reason&&draft.level>r.paper)return '論文を推敲しよう。結論を支える図はどれかな。';
      }
    }
    // Don't treat the two derived graphs of one NMR run as a control.
    const rows=Research.comparisonSources(s);
    const field=Research.fieldOf;
    const fixed=a=>!!(a.rangeTest&&(a.fixedRange??a.changed));
    const same=(a,b)=>a.sample===b.sample&&field(a)===field(b)&&!!a.fine===!!b.fine;
    const source=rows.find(row=>!row.item.noTransition)||rows[0];
    const first=source?.item;
    const nmr=setup.nmr;
    if(first&&mayMeasure){
      const f=field(first),sameField=setup.fields.includes(f);
      const matched=rows.some(({item:a})=>rows.some(({item:b})=>nmr?
        a.nmrMode!==b.nmrMode&&field(a)===field(b)&&a.sample===b.sample:setup.rangeTest?
        same(a,b)&&fixed(a)!==fixed(b):field(a)===field(b)&&!!a.fine===!!b.fine&&a.sample!==b.sample));
      if(first.noTransition&&!rows.some(({item:b})=>b.sample===first.sample&&field(b)<f))
        return '最低温度でも抵抗が残ってる。同じ試料で磁場を弱くして測定してみよう。';
      if(!matched&&sameField){
        if(nmr)return first.nmrMode==='t1'?'同じ'+f+' Tでスペクトルも測定したら、緩和率と比べられそうや。':
          '同じ'+f+' TでT₁も測定してみよう。緩和率はどの温度で変わるんやろ。';
        if(setup.rangeTest&&!fixed(first))return '測定'+first.id+'と同じ条件でもう一度測定しよう。今度はレンジが固定される。段差は残るかな。';
        if(!setup.rangeTest){
          const sample=first.sample==='A'?'B':'A';
          return '磁場と精度は測定'+first.id+'にそろえて、試料'+sample+'を測定しよう。'+
            (r.topic==='double'&&first.sample==='A'?'こっちも二段になるかな。':'試料だけ替えたら、どう変わるかな。');
        }
      }
    }
    const pair=r.graphs.some(g=>g.kind==='pair');
    const overlay=WeekEvents.researchPlan(s);
    if(can('compare')&&!pair){
      for(const a of rows)for(const b of rows){
        if(a.item.id>=b.item.id||a.kind!==b.kind)continue;
        const x=a.item,y=b.item;
        if(nmr?field(x)===field(y)||x.sample!==y.sample:
            Number(x.sample!==y.sample)+Number(field(x)!==field(y))+Number(fixed(x)!==fixed(y))!==1||!!x.fine!==!!y.fine)continue;
        const key='r:pair:'+(nmr?a.kind+':':'')+x.id+':'+y.id;
        const comparison=Research.comparisonCommand(s,key);
        if(!comparison||comparison.disabled)continue;
        return '測定'+x.id+'と測定'+y.id+'の'+(nmr?(a.kind==='knight'?'ナイトシフト':'緩和率'):'曲線')+'を重ねて、比較図を作ってみよう。';
      }
    }
    if(!r.submitted&&!r.paper&&can('paper')&&Research.manuscriptAdvice(s).ready)
      return 'いちばん見せたい図はどれやろ。図を3枚以上選んで、論文を書いてみよう。';
    if(mayMeasure&&overlay?.settings&&!overlay.done&&overlay.weeks<=remaining){
      const cmd=Research.measurementCommand(s,overlay.settings);
      if(cmd&&!cmd.disabled)return '中間発表で話した続きや。'+cmd.settings.label+'で測定しよう。';
    }
    if(first&&mayMeasure&&!r.submitted){
      const fields=new Set(rows.filter(({item:b,kind})=>first.sample===b.sample&&source.kind===kind&&fixed(first)===fixed(b)).map(({item})=>field(item)));
      const next=setup.fields.find(f=>!fields.has(f));
      if(next!==undefined&&fields.size<3){
        const subject=nmr?(first.nmrMode==='t1'?'T₁':'スペクトル'):'試料'+first.sample+'の電気抵抗';
        return subject+'を'+next+' Tで測定してみよう。'+(fields.size===2?'三つの磁場で見比べたいな。':'磁場を変えると、どこが変わるかな。');
      }
    }
    if((week<w.thesis||s.flags.conference&&week<w.conference)&&can('slides')&&r.slides<3)
      return r.slides?'発表資料を磨こう。どの図から話すと伝わるかな。':'気になる結果が出た。スライドにまとめて、みんなに見せたいな。';
    if(!r.submitted&&r.graphs.length>=3&&can('literature'))
      return '文献調査で、先行研究の図と自分の結果を見比べてみよう。';
    return '';
  }

  function weeklyLine(s,goals,research) {
    const w=WeekEvents.weeks, week=s.week;
    const nearest=goals[0], left=nearest?nearest.week-week:Infinity;
    const lines=[];
    const deadline=thesisReminder(s);
    const slides=slideReminder(s,goals);
    const exam=WeekEvents.nextExam(s);
    const examDue=nearest?.type==='exam' && (left===0 || left<=2 && s.stats.study<=exam.cutoff+10);
    const winterExam=goals.some(g=>g.type==='exam'&&g.week===w.winterExam);
    const seasonal=Seasonal.preview(s);
    // A close thesis deadline already includes the plan for an accepted talk.
    const finalPlan=deadline && (week>=w.conference-2 || (week>w.retake && s.flags.strain===2 && s.energy<=10));
    if(finalPlan){
      lines.push(deadline);
    } else if(examDue || slides){
      if(examDue)lines.push(examLine(nearest,left,slides || deadline || seasonal));
      if(slides)lines.push(slides);
    } else if(week===w.graduation){
      lines.push(s.flags.delivered?(researchThought(s)||'卒論も出せたし、今日はみんなで写真を撮りたいな。'):
        research.thesis?'いよいよ卒論の締め切りだ。今日こそ先生に原稿を渡そう。':'卒論、間に合わなかったな……。先生とこれからのことを相談しよう。');
    } else if(week===w.retake&&s.flags.defenseRetry){
      lines.push('今日は卒論の再発表だ。今までやったことを、落ち着いて話そう。');
    } else if(week===w.fallExam+1 && !s.route && WeekEvents.wantsExam(s,w.fallExam)){
      lines.push(s.examLog?.some(e=>e.week===w.fallExam)?'悔しいな……。冬の院試に向けて、今のうちに解けなかった問題を振り返ろう。':'冬は院試がある。自分のペースで準備しよう。');
    } else if(nearest?.type==='midterm' && research.slides && left<=1){
      lines.push(left===0?'今週は中間発表だ。何を測って、何がわかったか、自分の言葉で話そう。':
        '来週は中間発表だ。'+(s.energy>25&&researchThought(s)||'最初の一枚、声に出して練習してみよう。'));
    } else if(week===w.thesis){
      lines.push(research.thesis?'今週は卒論発表！　終わったら先生に原稿を渡そう。':'いよいよ卒論発表だ。どんな質問が来るかな。');
    } else if(nearest?.type==='thesis' && (left===1 || (left===3 && !research.thesis))){
      if(research.thesis)lines.push('来週は卒論発表だ。'+(s.energy>25&&researchThought(s)||'原稿も書けたし、発表が終わったら先生に渡そう。'));
      else if(left===1 && research.graphs.length>=2)lines.push('来週は卒論発表か。今から書けば、発表までに原稿も仕上がる！');
      else if(!deadline){
        const next=research.graphs.length<2&&s.energy>25&&researchThought(s);
        lines.push(research.graphs.length>=2?'図もそろったし、2週間かけて卒論を書き上げよう。':
          (research.graphs.length?'卒論の図はあと一枚。':'卒論に載せる図がほしいな。')+(next||''));
      }
    } else if(nearest?.type==='conference' && left<=1){
      lines.push(left===0?'今週はいよいよ物理学会だ。どんな質問が来るか、楽しみだな。':
        '来週は学会発表だ。'+(s.energy>25&&researchThought(s)||'図の説明を通しで練習しておこう。'));
    } else if(nearest?.type==='taPresentation' && (week===0 || week===6 || left<=4)){
      const ta=Campus.taPlan(s);
      if(ta.slide && !left)lines.push('今日は初めての論文紹介や。……ちょっと緊張するな。');
      else if(!ta.slide && !left && ta.remaining)lines.push('スライドが間に合わなかった。今日は同期の発表をよく聞いておこう。');
      else if(!ta.slide && ta.time===ta.needed)lines.push('今週'+(ta.remaining?'、酒林さんと論文を読めば':'スライドを作れば')+'、論文紹介に間に合う！');
      else if(!ta.slide && ta.time>=ta.needed)lines.push(week===0?'「研究室」の「論文紹介」で、酒林さんと論文を読んでみよう。':ta.hint);
      else if(ta.slide && left===1)lines.push('来週は論文紹介。研究ノートでスライドを見直そう。');
    } else if(week===WeekEvents.springRecreationWeek(s) || week===w.recreationFall){
      lines.push(week===WeekEvents.springRecreationWeek(s)?'今週は初めての研究室レクや！　みんなと仲良くなれるかな。':'今週は秋のレクだ！　終わったらみんなでごはんやね。');
    } else if(Campus.lecture(week)){
      lines.push(week<w.theme?'集中講義だ。教科書でつまずいたところ、先生に質問してみようかな。':'集中講義だ。自分の研究にも使えそうな話が聞けるかな。');
    } else if(week===(exam?.week===w.fallExam?w.fallExam-2:w.fallExam) &&
              s.energy>25 && research.graphs.length && research.slides<5){
      // Leave the autumn entrance exam and last-minute slide reminders first.
      lines.push(research.slides?
        'もう一枚図を増やして春の学会を目指すか、今のスライドで中間発表の説明を磨くか。':
        '図を増やせば春の学会も狙えそう。先に中間発表のスライドを作れば、説明を練り直す時間が取れるな。');
    } else if(week===w.theme){
      lines.push('いよいよ卒研が始まる！　まずは測定準備からやね。');
    } else if(week===w.free){
      lines.push(s.route?'院試が終わった！　卒研が始まるまでのひと月、何しようかな。':s.examLog?.some(e=>e.week===w.entrance)?'院試、悔しかったな……。少し休んで、秋に受ける大学の過去問を見てみよう。':winterExam?'量子ビーム研の院試は冬。9月に過去問を探そう。':'秋の院試までまだ時間はある。まずは過去問を探そうかな。');
    }
    if(deadline && !finalPlan)lines.push(deadline);
    if(!deadline && week>w.thesis && week<w.graduation && !s.flags.delivered && (!s.flags.thesisDeferred || week===w.graduation-1)){
      if(research.thesis)lines.push('卒論は書き上がった。忘れずに先生に提出しよう。');
      else if(!lines.length&&s.energy>25)lines.push(research.graphs.length>=2?'卒論に使う図はそろった。そろそろ書き始めよう。':'卒論に載せる図を2枚そろえたいな。'+researchThought(s));
    }
    // The first-choice route can move the exam from summer to autumn or winter.
    // Keep spare study weeks before it conflicts with slides or thesis writing.
    if(!lines.length && s.energy>25 && exam && week>=w.taPresentation+1 && exam.week-week<=9 &&
       week!==w.theme-2 && week!==w.theme-1 &&
       (exam.cutoff-s.stats.study)>=Math.max(1,(exam.week-week-3)*2))
      lines.push('院試の過去問、まだ手が止まるところがあるな。同期と一緒に解いてみよう。');
    if(!lines.length&&week>=w.theme&&s.energy>25){
      const hint=researchThought(s);
      if(hint)lines.push(hint);
    }
    if(!lines.length&&s.energy<=25)lines.push(week<w.theme?'眠い……。今週はゆっくり休もうかな。':
      '眠い……。こんな調子じゃ、配線を間違えそうだ。少し休もうかな。');
    if(seasonal)lines.push(seasonal);
    if(!lines.length){
      if(week===w.theme-2)lines.push(s.route?'夏休みもあと少しか。卒研が始まる前に、先輩に実験の話を聞いてみたいな。':winterExam?'冬の院試の過去問、卒研が始まる前に一度解いてみようかな。':s.flags.missedSummerExam?'秋に受ける大学の過去問、どこから手をつけよう。':'秋に受ける大学の過去問、夏の院試とどう違うんやろ。');
      else if(week===w.theme-1){
        const visited=s.history?.some(h=>h.week<week && Campus.members.some(m=>h.title===m.name+'を訪ねる'));
        lines.push(visited?'来週から卒研だ。先輩に見せてもらったあの実験、今度は自分でやってみたいな。':
          '来週から卒研だ。どんな実験ができるんやろ。先生に聞きたいこと、メモしとこ。');
      }
      else if(week<w.theme)lines.push(['先輩、今日は何を測ってるんやろ。ちょっと見に行こうかな。','同期が解いてたあの問題、自分でも解いてみたいな。','次のゼミで質問したいところ、ノートに書き出しておこう。','今週はバイトに入ろうかな。参考書代も貯めておきたいし。'][week%4]);
      else if(!s.research.raw.length)lines.push(s.research.prepared?
        ['まず一度、測定条件を先生と決めた通りにそろえてみよう。','測定の準備はできた。最初のデータ、どんな形になるかな。','最初に試す条件、実験ノートの一番上に書いておこう。','最初の測定、どの条件から試してみようかな。'][week%4]:
        ['実験ノート、まだ真っ白や。まずは準備の手順から書いてみよう。','最初の測定、何から準備しよう。先輩に聞いてみようかな。','装置の準備、最初は先輩と一緒にやってみよう。','実験の準備に取りかかろう。必要なもの、全部そろってるかな。'][week%4]);
      else lines.push(['研究ノートを読み返してみよう。何か見落としてないかな。','このデータ、先輩ならどこに注目するかな。','次のゼミで聞かれそうなこと、今のうちに調べておこう。','同じ測定をした人の論文、探してみようかな。'][week%4]);
    }
    if(s.flags.strain===2 && s.energy<=10){
      // The March plan already accounts for recovery before writing.
      if(G.canHandIn(s))return 'まず卒論を提出しよう。提出しても週は進まないし、今週は家で休もう。';
      if(!finalPlan)return '今週こそ休もう。このままじゃ、しばらく大学に通えなくなりそうだ。';
    }
    return lines.join('　');
  }

  // Keep research and deadline reminders. A sale is a short aside in the
  // same speech bubble, recorded once with the rest of the week's line.
  function saleAside(s){
    const sale=Campus.currentSale(s);
    if(!sale)return '';
    if(sale.id==='instruments')return 'あっ、今週は実験装置販売店の特売だ！　年に一度のチャンスだな。';
    const week=s.m?(s.m.w-1)%52:s.week;
    const lines=sale.id==='bookstore'?[
      'そうだ、今週は本屋の特売日だ。','あっ、今週は本屋の特売だ！',
      'そういえば、本屋の特売は今週だったな。','あ、今週は本屋の新春特売だ。'
    ]:[
      'そうだ、今週は雑貨屋の特売日だ。','あっ、今週は雑貨屋の特売だ！',
      '雑貨屋の特売、今週だったな。','そういえば、今週は雑貨屋の特売だ。'
    ];
    return lines[sale.weeks.indexOf(week)];
  }
  function playerThought(s,text,api,record,suggestion='') {
    if(record)text=[text,saleAside(s)].filter(Boolean).join('　');
    if(record)api.logScene?.({menuLine:true,week:s.m?51+s.m.w:s.week,title:'今週のひと言',lines:[{speaker:s.player.name,text}]});
    const name=api.esc(s.player.name||'主人公');
    return '<div class="hub-thought"><canvas class="hub-standee" width="400" height="460" data-person="self" data-cutout="true" data-pose="normal" data-facing="right" role="img" aria-label="'+name+'"></canvas>'+
      '<blockquote class="hub-speech" aria-label="'+name+'のひと言"><p>'+api.esc(text)+'</p>'+suggestion+'</blockquote></div>';
  }

  function branchThought(page){
    if(page==='shop')return 'どのお店に寄ろうかな。';
    if(page==='rest')return 'のんびりするのもいいし、バイトに入るのもいいな。';
    return '';
  }
  function stage(s,api,{branch="",overview=false,recordThought=false,research,goals,thought,suggestion,backdrop}={}) {
    goals??=milestones(s);
    // Keep the recovery advice visible where the player can rest or eat.
    if(!s.m && branch==='rest' && s.energy<=10 && s.week>WeekEvents.weeks.retake)thought ||= thesisReminder(s);
    thought=thought||branchThought(branch)||weeklyLine(s,goals,research||Research.summary(s));
    const mode=backdrop||(branch&&branch!=='lab'||recordThought||(!s.m&&s.week<27)?'room':'lab');
    return '<section class="hub-stage'+(overview?' hub-overview':'')+(recordThought||branch?' hub-week-top':'')+'">'+art(mode,s.m?.lab)+'<div class="hub-stage-tint"></div>'+
      '<div class="hub-week-strip">'+calendarHud(s)+deadlineBoard(s,goals,api)+'</div>'+(recordThought||branch?weeklyStats(s,api):'')+
      playerThought(s,thought,api,recordThought,suggestion)+(overview?'':playerHud(s,api))+'</section>';
  }

  // One navigation tree for B4 and both graduate years. Only the underlying
  // action IDs differ. Browsing a category never starts a weekly action.
  function mainRows(s,{lab,career,flea}){
    const sale=Campus.currentSale(s);
    const shopNote=sale?[sale.id==='instruments'?'装置の特売':sale.name+'の特売',flea?'フリマ':''].filter(Boolean).join('・'):
      flea?'フリマ開催中':s.m?.doc?'本屋・雑貨屋・装置':'本屋・雑貨屋';
    return [
      ['lab','研究室','flask',lab],['career','進路','case',career],
      ['social','交流','users',s.m?'同期・先輩・後輩':'居室・先輩・友人'],
      ['shop','買い物','bag',shopNote],
      ['rest','生活','cup','休養・バイト・持ち物']
    ];
  }
  function branchRows(page,{sale,flea=false,instruments=false}={}){
    if(page==='rest')return [
      ['rest:break','休養','cup','家で休む・外出','green'],
      ['rest:work','バイト','case','働く場所を選ぶ','cyan'],
      ['rest:bag','持ち物','bag','確認・使用','orange']
    ];
    if(page==='shop')return [
      ['shop:bookstore','本屋','book',sale?.id==='bookstore'?'本の特売日':'参考書・文具','orange'],
      ['shop:general','雑貨屋','bag',sale?.id==='general'?'雑貨の特売日':'実験用品・日用品','green'],
      ...(instruments?[['shop:instruments','実験装置販売店','flask',sale?.id==='instruments'?'年に一度の特売':'研究用の測定機器','cyan']]:[]),
      ...(flea?[['shop:flea','フリマ','users','今月の掘り出し物','purple']]:[])
    ];
    return [];
  }
  function commands(ui,heading,rows,shortcut,after='',action='group'){
    return '<section class="hub-console"><div class="hub-console-head"><h2>'+ui.esc(heading)+'</h2>'+shortcut+
      '</div><div class="hub-commands" style="--options:'+rows.length+'">'+rows.map(([id,title,ic,sub,tone],i)=>
        '<button type="button" class="hub-command hub-tone-'+(tone||['green','cyan','purple','orange','pink'][i%5])+
        '" data-do="'+action+'" data-id="'+ui.esc(id)+'"><span class="hub-command-icon">'+ui.icon(ic)+'</span><strong>'+
        ui.esc(title)+'</strong><small>'+ui.esc(sub)+'</small></button>').join('')+'</div>'+after+'</section>';
  }
  function week(s,api,page='',labRows=[]){
    const research=Research.summary(s),late=s.week>=WeekEvents.weeks.theme;
    const main=!page,shopping=s.phase==='shopping';
    const career=WeekEvents.nextExam(s)?'院試勉強':s.route?'進学先を確認':'院試の結果';
    const rows=main?mainRows(s,{lab:late?'実験・解析・発表':s.week<=WeekEvents.weeks.taPresentation?'実験見学・論文紹介':Campus.taPlan(s).remaining?'実験見学・輪読':'実験見学',career}):
       page==='lab'?labRows:branchRows(page,{sale:Campus.currentSale(s)});
    const heading=({lab:'研究室',shop:'買い物',rest:'生活'})[page]||'今週の行動';
    const shortcut=main?calendarCard(s,api):shopping?api.btn('checkout','買い物を終える','hub-notice-button'):api.btn('home','今週の行動に戻る','hub-notice-button');
    const submit=main&&G.canHandIn(s)?'<div class="actions">'+api.primary('hand-in','卒論を提出 <small>（週を消費しない）</small>')+'</div>':'';
    return '<div class="hub-home">'+stage(s,api,{overview:true,recordThought:main,research,branch:page})+
      '<div class="hub-lab-info">'+(main||page==='lab'?crowd(s,api):'')+
      (page==='shop'||page==='rest'?'<p class="hub-theme"><span>所持金</span> '+yen(s.money)+'</p>':
       research.theme?'<p class="hub-theme"><span>卒研テーマ</span> '+api.esc(research.theme)+'</p>':'')+'</div>'+
      commands(api,heading,rows,shortcut,submit)+(shopping?'':nav(api))+'</div>';
  }
  const yen=value=>value.toLocaleString('ja-JP')+'円';
  function instrumentArt(id){
    const face='<rect x="4" y="16" width="64" height="36" rx="4" fill="#dae6ed"/><path fill="#859db0" d="M8 50h8v6H8zm48 0h8v6h-8z"/>';
    const socket='<circle r="3" fill="#142e49" stroke="#ab673a" stroke-width="2"/>';
    const art={
      scope:'<path d="M9 51h54v5H9zM48 7h5v44h-5z" fill="#8da8b7"/><rect x="23" y="12" width="35" height="9" rx="3" fill="#e3eff4"/><rect x="17" y="4" width="17" height="26" rx="3" fill="#92d1d5"/><path fill="#c1cedb" d="M20 30h11v6H20zM14 46h24v5H14z"/><path d="M20 35h11l6 11H14Z" fill="#81f9ed" opacity=".55"/><circle cx="52" cy="17" r="6" fill="#f9ab60"/>',
      logger:face+'<rect x="9" y="21" width="54" height="26" rx="2" fill="#314f66"/>'+[15,25,35,45,55].map(x=>'<path d="M'+x+' 25v5" stroke="#69eacb" stroke-width="4"/><g transform="translate('+x+' 39)">'+socket+'</g>').join(''),
      amp:face+'<rect x="9" y="20" width="54" height="26" rx="2" fill="#477790"/><g transform="translate(17 33)">'+socket+'</g><g transform="translate(55 33)">'+socket+'</g><circle cx="36" cy="33" r="10" fill="#112a3b" stroke="#c4d5e1"/><path d="M36 33l4-7" stroke="#fff" stroke-width="2"/><circle cx="14" cy="24" r="2" fill="#79ff90"/>',
      station:face+'<rect x="8" y="20" width="40" height="28" rx="2" fill="#112a3b"/><path d="M10 34h36M28 22v24" stroke="#3e6679"/><path d="M9 37h7l5-9 5 14 5-19 4 13 5-3h6" stroke="#71f7d0" stroke-width="2" fill="none"/><circle cx="57" cy="28" r="6" fill="#42637b"/><g transform="translate(57 42)">'+socket+'</g>'
    };
    return '<svg viewBox="0 0 72 60" aria-hidden="true">'+(art[id.split(':').pop()]||face)+'</svg>';
  }
  function storePage(s,ui,storeId,offers,notice=''){
    const m=s.m,shopping=m?m.life.shopping:s.phase==='shopping';
    const store=storeId==='instruments'?{id:'instruments',name:'実験装置販売店'}:Campus.stores.find(x=>x.id===storeId)||{id:'flea',name:'学内フリマ'};
    const pick=m?'mx-use':'pick';
    const sale=Campus.currentSale(s);
    if(sale?.id===storeId){
      const message=storeId==='bookstore'?'本の特売日　書籍が25%引き':
        storeId==='general'?'雑貨屋の特売日　実験用品・日用品が25%引き':'年に一度の特売日　測定機器が25%引き';
      notice+='<p class="store-discount">'+message+'</p>';
    }
    const controls='<div class="shop-controls">'+(m?
      '<button type="button" class="btn back" data-do="mx-go" data-id="shop">お店を選び直す</button>':
      '<button type="button" class="btn back" data-do="stores">お店を選び直す</button>')+
      (shopping?'<button type="button" class="btn primary" data-do="'+(m?'mx-use':'checkout')+'" data-id="life:checkout">買い物を終える</button>':'')+'</div>';
    const date=m?yearBadge(m.w-1,MX.grade(m.y))+m.month+'月 第'+m.week+'週':yearBadge(s.week)+ui.esc(G.date(s.week));
    if(m&&MLife.finalShoppingWeek(m)){
      notice+='<p class="store-usage">今週が最終週です。購入した品を使える週がないため、買い物はできません。</p>';
    }else if(m&&['bookstore','general'].includes(storeId)){
      notice+='<p class="store-usage">購入した品は翌週から使えます。回数制の品は再購入できません。</p>';
    }
    const products=offers.map(({id,name,description,effect,usage,price,total,note,disabled})=>
      '<button type="button" class="store-product" data-do="'+pick+'" data-id="'+ui.esc(id)+'"'+(disabled?' disabled':'')+'>'+
      (storeId==='instruments'?instrumentArt(id):'')+'<span class="product-main"><strong>'+ui.esc(name)+
      (usage?'<span class="product-usage">'+ui.esc(usage)+'</span>':'')+'</strong><span>'+ui.esc(effect||description)+'</span></span>'+
      '<span class="product-price">'+(total<price?'<del>'+yen(price)+'</del> ':'')+yen(total)+'</span>'+
      (note?'<span class="price-detail">'+ui.esc(note)+'</span>':'')+
      (disabled?'<small>'+ui.esc(disabled)+'</small>':'')+'</button>').join('');
    return '<section class="store-scene store-'+store.id+'"><header class="store-heading"><div><p>'+date+
      ' ・ 買い物</p><h1>'+store.name+'</h1></div>'+controls+'</header>'+
      '<div class="store-counter"><div class="store-wallet"><strong>商品を選ぶ</strong><span>所持金 '+yen(s.money)+'</span></div>'+
      notice+'<div class="store-products">'+products+controls+'</div></div></section>';
  }
  function shell(s,content,api,overview=false,settings={}) {
    return '<div class="hub-room-menu">'+stage(s,api,{overview,...settings})+
      '<div class="hub-submenu">'+content+'</div>'+nav(api,!!s.m)+'</div>';
  }
  // B4 and graduate students share the same three destinations. Switching
  // between them only changes what is visible, never a weekly action.
  function presentationMenu({icon,esc},{slides,talkNote,lecture,talk,seminar,meetings,count}){
    const parts=[
      ['talk','発表','talk',talkNote||'資料 Lv.'+slides,talk],
      ['seminar','ゼミ','book',lecture?'集中講義あり':'ゼミ・講義',seminar],
      ['meetings','参加予定会議','cal',count?count+'件の予定':'予定なし',meetings]
    ];
    const buttons=parts.map(([id,name,symbol,note],i)=>
      '<button type="button" data-do="presentation-section" data-id="'+id+'" id="choose-'+id+'" aria-pressed="'+(i===0)+
      '" aria-controls="section-'+id+'">'+icon(symbol)+'<strong>'+name+'</strong><small>'+esc(note)+'</small></button>').join('');
    const panels=parts.map(([id,,,,content],i)=>
      '<section id="section-'+id+'" class="presentation-part" aria-labelledby="choose-'+id+'"'+(i?' hidden':'')+'>'+content+'</section>').join('');
    return '<div class="presentation-menu"><div class="presentation-switch" role="group" aria-label="発表・ゼミのメニュー">'+buttons+'</div>'+panels+'</div>';
  }
  function meetingCard(esc,{date,name,role,topic,status,action}){
    return '<article class="meeting-entry"><header><span>'+esc(date)+'</span><b>'+esc(role)+'</b></header><h3>'+esc(name)+'</h3>'+
      (topic?'<p>'+esc(topic)+'</p>':'')+(status?'<p class="meeting-status">'+esc(status)+'</p>':'')+(action||'')+'</article>';
  }
  function researchChoices(options,{esc,btn,preview,action,analysis,inlineRates=false}){
   const groups=new Map(),done=[],locked=[];
   for(const option of options){
     if(analysis && option.disabled){
       (option.disabled==='解析済み'?done:locked).push(option);
       continue;
     }
     const [value,explanation='']=(option.chance||'').split('（');
     const rate={value,note:explanation.replace(/）$/,'')};
     if(!groups.has(rate.value))groups.set(rate.value,{value:rate.value,available:false,entries:[]});
     const group=groups.get(rate.value);
     if(!option.disabled)group.available=true;
     group.entries.push({option,note:rate.note});
   }
   const rank=value=>['成功率 低','成功率 中','成功率 高','成功率 100％'].indexOf(value);
   const ordered=[...groups.values()].sort((a,b)=>Number(b.available)-Number(a.available) || rank(b.value)-rank(a.value));
   const available=ordered.map(({value,entries},index)=>{
     const choices=entries.sort((a,b)=>Boolean(a.option.disabled)-Boolean(b.option.disabled)).map(({option,note})=>{
       const facts=(option.facts||[]).map(fact=>'<span>'+esc(fact)+'</span>').join('');
       const copy='<span class="research-choice-copy"><span class="research-choice-heading"><strong>'+esc(option.label)+'</strong>'+
         '<small>'+(inlineRates&&value?esc(value)+'　':'')+(option.free&&!option.commitWeeks?'週を消費しない':'所要 '+esc(option.commitWeeks||option.weeks||1)+'週')+'</small></span><span class="research-choice-facts">'+facts+'</span>'+
         (note?'<span class="research-choice-note">'+esc(note)+'</span>':'')+
         (option.disabled?'<small class="availability">'+esc(option.disabled)+'</small>':'')+'</span>';
       return btn(action,copy+preview(option),'option pick-select research-option research-choice',option.id,Boolean(option.disabled));
     }).join('');
     if(inlineRates)return '<div class="research-choices">'+choices+'</div>';
     return '<section class="research-rate-group" aria-labelledby="research-rate-'+index+'"><h3 class="research-rate-heading" id="research-rate-'+index+'">'+
       (value.startsWith('成功率 ')?'<span>成功率</span><strong>'+esc(value.slice(4))+'</strong>':'<span>'+esc(value||'測定と解析の見通し')+'</span>')+'</h3><div class="research-choices">'+choices+'</div></section>';
   }).join('');
   const fold=(label,list)=>list.length?
     '<details class="analysis-inactive"><summary>'+label+'（'+list.length+'件）</summary><ul>'+
     list.map(o=>'<li><strong>'+esc(o.label)+'</strong>'+(label==='解析済み'?'':'<small>'+esc(o.disabled)+'</small>')+'</li>').join('')+
     '</ul></details>':'';
   return available+fold('まだできない解析',locked)+fold('解析済み',done);
  }
  return {week,shell,title,backups,copyMenu,archiveNotice,commands,presentationMenu,meetingCard,researchChoices,stage,nav,crowd,mainRows,branchRows,branchThought,storePage,yearBadge,calendarHud,calendarCard,weeklyStats,playerThought,art};
})();

