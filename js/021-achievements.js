
'use strict';
globalThis.Milestones=(()=>{
  // IDs are permanent across playthroughs. Keep point accounting outside the
  // simulation so opening a save never changes the random sequence or calendar.
  const life='研究室生活', lab='研究', papers='発表・論文', growth='成長・歴代';
  const points=[0,10,20,40,80];
  const list=[];
  const rows=value=>Array.isArray(value)?value:[];
  const checks=new Map(),albumChecks=new Map();
  let additions=false;
  function add(group,id,difficulty,title,description,check){
    list.push(Object.freeze({id,title,description,group,difficulty,points:points[difficulty],added:additions}));
    checks.set(id,check);
  }

  add(life,'first-week',1,'はじめの一週間','配属後、最初の週の行動を終える。',
    ({s})=>s.week>0);
  add(life,'past-exam',1,'先輩からのバトン','先輩から院試の過去問と解答を受け取る。',({f})=>f.pastExam);
  add(life,'fermi',1,'甲羅のある先輩','研究室のカメ、フェルミを紹介してもらう。',({f})=>Number.isInteger(f.fermiWeek));
  add(life,'saturday',2,'土曜日のごほうび','土曜の研究室で先輩にお菓子をもらう。',
    ({f})=>f.saturdaySnacks>0 || Number.isInteger(f.saturdaySnackWeek));
  add(life,'tanabata',1,'笹の葉に託して','七夕の短冊に願いを書く。',({f})=>f.tanabataWish);
  add(life,'admission',2,'自分の番号、あった！','大学院入試に合格する。',
    ({s})=>['home','nov','feb'].includes(s.route) || rows(s.examLog).some(e=>e?.success));
  add(life,'friends',3,'研究室の外にも仲間がいる','同じ主人公で、バイトや休日に出会える友人4人全員と知り合う。',
    ({f})=>['ito','yu','shiori','gaku'].every(id=>f['met_'+id] || f['asked_'+id] || f.partner===id));
  add(life,'partner',2,'ふたりの記念日','友人とお付き合いを始める。',({f})=>f.partner);
  add(life,'rehearsal',3,'いちばん近い聞き手','恋人と卒論発表の練習をする。',({f})=>f.partnerRehearsal==='practiced');
  add(life,'graduate',2,'四月に座ったあの席で','卒論を提出し、卒業を迎える。',
    ({s,f})=>(s.phase==='end'||s.m) && f.delivered && f.graduated!==false && !f.recoveryEnding);

  add(lab,'measurement',1,'自分で測った！','卒業研究で初めて測定データを得る。',({r})=>r.raw?.length);
  add(lab,'figure',1,'図1、完成','データを解析し、初めて研究ノートに図を載せる。',({r})=>r.graphs?.length);
  add(lab,'transfer',2,'明日も測れるね','先輩から頼まれたヘリウムのトランスファーを手伝う。',({f})=>f.transferRequest);
  add(lab,'own-theme',2,'あの日の疑問を卒研に','自分で提案したテーマで最初の図を作る。',
    ({r})=>['own-easy','own-hard'].includes(r.topic) && r.graphs?.length);
  add(lab,'comparison',2,'重ねて見えてきたもの','卒研か大学院で、複数の図を重ねた比較図を保存する。',
    ({kinds,projects})=>kinds.has('pair')||kinds.has('overlay')||projects.some(p=>stacked(p,2)));
  // Each diagram already groups one sample. Do not pool specimens or
  // count detection limits, multiple branches at one field, or other axes.
  function threeFields(points){
    return new Set(rows(points).filter(a=>Number.isFinite(a?.[0])&&Number.isFinite(a[1])).map(a=>a[0])).size>=3;
  }
  function fieldDiagram(g){
    if(!g?.key?.startsWith('phase:')||g.xlabel!=='磁場 (T)')return false;
    if(threeFields(g.points))return true;
    return threeFields(rows(g.originalSeries).filter(r=>r.branch==='af'||r.branch==='sc').flatMap(r=>rows(r.points)));
  }
  add(lab,'phase',3,'点を集めて相図に','同じ試料で3通り以上の磁場の転移点を集め、磁場–温度相図を作る。',
    ({graphs,projects})=>graphs.some(g=>(g?.kind==='phase'||g?.key?.startsWith('phase:'))&&
      // Legacy B4 records may only carry the original diagram marker.
      (!g.series&&!g.points||threeFields(g.series?.[0]?.points??g.points)))||
      projects.some(p=>rows(p?.figs).some(fieldDiagram)));
  function nmrPair(p,since){
    if(p?.kind!=='nmr')return false;
    const figs=rows(p.figs).filter(f=>f?.derived==='knight'||f?.derived==='t1rate');
    return new Set(figs.map(f=>f.derived)).size===2&&
      (since==null||figs.some(f=>p.data?.[f.data]?.w>=since));
  }
  add(lab,'nmr',3,'二つの窓から','卒研か大学院の同じテーマで、ナイトシフトと1/T₁の温度依存性を両方とも図にする。',
    ({kinds,projects})=>kinds.has('knight')&&kinds.has('t1rate')||projects.some(p=>nmrPair(p)));

  add(papers,'slides',2,'この一枚を見てください','卒研の発表スライドをLv.3以上に仕上げる。',({r})=>r.slides>=3);
  add(papers,'thesis',2,'先生、できました！','書き上げた卒論を先生に提出する。',({f})=>f.delivered);
  // The registration flag is set months before the talk. Use the result recorded
  // only after the actual talk, whether it is in this turn or in the journal.
  add(papers,'conference',3,'学会の演台に立って','日本物理学会で自分の研究を発表する。',({s,f})=>{
    if(f.conferenceProxy)return false;
    if(f.conferenceDeck)return true;
    const title='日本物理学会での発表';
    return rows(s.pending?.lines).includes(title) || rows(s.history).some(entry=>entry?.title===title || rows(entry?.lines).includes(title));
  });
  add(papers,'draft',3,'図から始まる物語','卒研の成果を論文にまとめ、初稿を書き上げる。',({r})=>r.paper>0 || r.submitted);

  // Match the destination, not the strength of the manuscript. For example
  // submitting a level-6 manuscript to PRB does not also unlock PRL.
  const shortNames={'J. Phys. Soc. Jpn.':'JPSJ','Phys. Rev. B':'PRB','Phys. Rev. Lett.':'PRL'};
  // A declined paper is still a submission. Include earlier destinations,
  // even after a change of journal. Never use the result of a pending review.
  function destinations(r,first){
    const names=new Set();
    const record=name=>{if(typeof name==='string'&&name)names.add(shortNames[name]||name);};
    if(r.submitted)record(r.submission?.journal||r.journal);
    for(const p of first){
      if(['review','minor','major','accepted','published','rejected'].includes(p.status))record(p.journal);
      for(const name of rows(p.blocked))record(name);
      for(const line of rows(p.history)){
        if(typeof line==='string')record(line.match(/(?:^|　)([^　]+)に投稿　Lv\.\d+$/)?.[1]);
      }
    }
    return names;
  }
  function journal(id,difficulty,title,...names){
    const keys=names.map(n=>shortNames[n]||n);
    add(papers,id,difficulty,title,keys.join(' または ')+' に筆頭著者として投稿する。',
      ({sent})=>keys.some(k=>sent.has(k)));
  }
  journal('submit-jpsj-prb',3,'投稿受付メールが届いた','J. Phys. Soc. Jpn.','Phys. Rev. B');
  journal('submit-prl',4,'短い手紙に発見を込めて','Phys. Rev. Lett.');
  journal('submit-ncomms',4,'小さな信号、大きな発見','Nature Communications');
  journal('submit-nphys-sciadv',4,'分野を超えて','Nature Physics','Science Advances');
  journal('submit-nature-science',4,'あの日のデータを世界に','Nature','Science');

  const grad='修士課程';
  const masterAwards=[
   ['instrument',3,'自作の装置で測ろう','電流印加NMRかピエゾ歪み装置の開発を、最終段階まで終える。'],
   ['crystal',3,'自分で育てた結晶','合成した結晶をX線回折で調べ、目的の相を確認する。'],
   ['hypothesis',2,'見逃さなかった兆候','予想外の特徴を追加検証する。'],
   ['master-submission',2,'修士の論文投稿','修士課程で筆頭論文を投稿する。'],
   ['first-published',3,'自分の名前が一番前に','筆頭論文が掲載される。'],
   ['co-published',2,'みんなで書いた一本','共同研究で共著論文が掲載される。'],
   ['top-publication',4,'世界に届いた研究','NatureかScienceに筆頭で掲載される。'],
   ['grant-grow',3,'研究の芽','GROWに採択される。'],
   ['grant-dc1',4,'研究を続けよう','学振DC1に採択される。'],
   ['life-offer',2,'春からよろしくお願いします','面接を経て内定を得る。'],
   ['life-flea',2,'先輩からのお下がり','フリマの出品を購入する。'],
   ['masters-defense',3,'最後の一礼','修論発表を終える。'],
   ['masters-perfect',3,'質疑まで、満点','修論発表で資料・発表・質疑を合わせて満点を取る。'],
   ['masters-award',3,'表彰式で呼ばれて','学会・研究会の発表や夏の学校のポスターで賞を受ける。'],
   ['masters-international',3,'世界の研究者の前で','国際会議で発表する。'],
   ['ms-mentor',2,'今度は教える側に','後輩の研究を手伝う。'],
   ['loan-full',3,'奨学金、全額免除！','奨学金の返還が全額免除になった。']
  ];
  // Many of the original master's badges are also available in the PhD.
  const sharedGroups={instrument:lab,crystal:lab,hypothesis:lab,'first-published':papers,
    'co-published':papers,'top-publication':papers,'masters-award':papers,
    'masters-international':papers,'life-flea':life,'ms-mentor':life};
  for(const [id,d,title,desc] of masterAwards)add(sharedGroups[id]||grad,id,d,title,desc,
    ({m,r})=>!!m.badges?.[id]||id==='first-published'&&r.submission?.cakeCelebrated);
  add(grad,'no-loan',3,'自力で駆け抜けた修士課程','修士の奨学金を利用せずに修了する。',({s})=>s.m?.completed&&s.m.loan===false&&s.m.life?.decided&&s.m.life.paid===0);
  add(grad,'degree',3,'修士号を手に','修士論文を提出し、修論発表を経て修士号を取得する。',({s})=>s.m?.completed);
  add(grad,'phd',3,'次の問いへ','博士後期課程への進学を決めて修士課程を修了する。',({s})=>s.m?.completed&&s.m.career?.route==='phd');
  // A legacy doctoral save alone cannot tell us which mode was used in M2.
  const masterIn=mode=>({m,f})=>m.completed&&(m.masterMode!=null?m.masterMode===mode:!m.doc&&f[mode]);
  add(grad,'hard-grad',4,'限られた体力で','ハードモードで修士課程を修了する。',masterIn('hard'));

  const doctoral='博士後期課程';
  for(const [id,d,title,desc] of [
    ['engaged',3,'ふたりの約束','博士課程で大切な人と婚約する。'],
    ['doctor-invited',3,'届いた招待状','国内の招待講演で登壇する。'],
    ['doctor-invited-international',4,'海の向こうの聴衆','国際会議に招かれて講演する。'],
    ['doc-question',2,'二人の実験ノート','後輩の疑問をきっかけに追加測定を行い、一緒に図を見比べる。'],
    ['doctor-submission',2,'問いの続き','博士課程で筆頭論文を投稿する。'],
    ['doctoral-defense',3,'今度は壇上から','博士論文の審査に合格する。'],
    ['grant-dc2',4,'もう一度書いた計画','学振DC2に採択される。'],
    ['doctoral-pd',4,'新しい受入先','博士号を取得し、学振PDに採用される。'],
    ['doctoral-postdoc',3,'新天地で研究を','博士号を取得し、ポスドクに採用される。'],
    ['doctoral-faculty',4,'春から助教','博士号を取得し、助教に採用される。'],
    ['doctoral-company',3,'研究室の外へ','博士課程で企業から内定を受ける。']
  ])add(doctoral,id,d,title,desc,({s})=>!!s.m?.badges?.[id]);
  add(doctoral,'doc-chair',3,'モニターの前の椅子','かつて相談に乗った後輩と、もう一度同じ画面を囲む。',({s})=>!!s.m?.social?.chair?.returned);
  add(doctoral,'doc-gear',2,'研究室に届いた箱','実験装置販売店で測定機器を購入する。',({s})=>!!s.m?.doc&&['scope','logger','amp','station'].some(k=>s.m.life?.goods?.[k]));
  add(doctoral,'doc-degree',4,'学位記を手に','博士号を取得する。',({s})=>s.m?.doc?.outcome?.degree);
  // Additional goals use the existing notebook, event and publication records.
  // A saved choice or a future editorial decision is not a completed action.
  add(life,'reading-circle',2,'最後の一段落まで','4回生のうちに、先輩との輪読を全3回終える。',
    ({f})=>f.circlePages>=3);
  add(life,'two-mentors',2,'先輩二人の教え','夏の院試までに遥先輩と拓也先輩をそれぞれ2回訪ね、卒研で測定準備と比較図の助言を受ける。',
    ({f})=>f.mentor_mio && f.mentor_kei);
  add(life,'fermi-bite',2,'その指はごはんじゃない','研究室のカメ、フェルミに指先を噛まれる。',
    ({f})=>f.fermiBites>0);
  add(life,'white-day',2,'一か月越しのお返し','4回生のホワイトデーに、チョコをくれた人にお返しする。',
    ({f})=>f.valentineFrom && f.whiteDayTo===f.valentineFrom);
  add(life,'faculty-lab',1,'今日は先生と二人で','卒研で先生の誘いを受け、一緒に実験に取り組む。',({f})=>f.facultyLab);

  add(lab,'literature-notes',2,'付箋だらけの論文','卒研の文献調査を3回成功させる。',({r})=>r.reading>=3);
  add(lab,'slope',2,'傾きに注目','卒研で微分の図を作る。抵抗と温度微分を並べた図も対象。',
    ({kinds,graphs})=>kinds.has('slope')||graphs.some(g=>g?.resistanceDerivative));
  add(lab,'linewidth',3,'ピークの幅にも理由がある','卒研のNMRスペクトルから線幅の温度依存性を図にする。',
    ({kinds})=>kinds.has('linewidth'));
  add(lab,'fixed-range',4,'消えた段差','卒研で固定レンジの測定結果を解析し、自動レンジで見えた段差が消えることを相図で確かめる。',
    ({graphs})=>graphs.some(g=>rows(g?.rangeChecks).some(c=>c?.status==='absent')));
  add(papers,'talk-review',1,'あの質問、今なら','卒論発表の後で、発表を振り返る。',({r})=>r.talkReviews>0);

  add(papers,'editors-choice',3,'編集部のお墨付き','掲載された筆頭論文がEditors’ Choiceに選ばれる。',
    ({published,r})=>(r.submission?.cakeCelebrated && r.submission.editorsChoice) || published.some(p=>p.editorsChoice));
  add(papers,'revision',2,'ご指摘ありがとうございます','大学院で筆頭論文の査読に答え、修正版を再投稿する。',
    ({first})=>first.some(p=>revised(p,1)));
  add(papers,'second-journal',4,'この論文の居場所','リジェクトされた筆頭論文を別の雑誌に掲載する。',
    ({published})=>published.some(p=>p.journal && rows(p.blocked).some(j=>j && j!==p.journal)));
  add(papers,'three-papers',4,'いつものケーキ屋さん','一度のプレイで筆頭論文が3本掲載される。',
    ({published})=>published.length>=3);
  // A rejected manuscript can be edited before its next submission. For
  // earlier attempts, the sent level is preserved only in the history.
  add(papers,'paper-twenty',4,'図と結論がつながるとき','大学院でLv.20の筆頭論文を投稿する。',
    ({first})=>first.some(p=>(p.lv===20 && p.journal && ['review','major','minor','accepted','published'].includes(p.status)) ||
      rows(p.history).some(line=>typeof line==='string' && line.endsWith('に投稿　Lv.20'))));
  add(papers,'xrd-talk',3,'まずはこの回折ピークから','マクロ量子研でX線回折の図を主役にして学会や研究会で発表する。',
    ({m})=>m.lab==='macro' && rows(m.talks).some(t=>t?.mode==='xrd'));

  // Limit comparison goals to a single notebook. Unanalysed repeats and
  // changing two conditions at once cannot establish the requested evidence.
  function compared(projects,key,axis){
    return projects.some(p=>{
      if(p?.key!==key)return false;
      // From v43 each sweep acquires both signs and zero in one run.
      const analyzed=rows(p.data).filter(d=>d?.analyzed && d.mode);
      if(analyzed.some(d=>{
        if(!d.sweep43 || d.sweepKind!==key)return false;
        const values=key==='current'?rows(d.scans).map(scan=>scan?.currentMA):rows(d.points).map(point=>point?.[0]);
        return values.includes(0) && values.some(x=>x>0 && values.includes(-x));
      }))return true;
      const data=analyzed.filter(d=>!d.sweep43 && Number.isFinite(d.field??d.fieldT));
      for(let i=1;i<data.length;i++)for(let j=0;j<i;j++){
        if(globalThis.MScience?.isControl?.(data[i],data[j],axis))return true;
      }
      return false;
    });
  }
  add(lab,'pressure-phase',4,'圧力をかけた先に','固体量子研で圧力を変えて測定し、圧力と温度の相図を作る。',
    ({projects})=>projects.some(p=>p?.key==='pressure' && rows(p.figs).some(g=>g?.phase)));
  add(lab,'current-contrast',3,'電流だけを変えて','電流印加NMRで正負の電流と無通電のスペクトルを比較する。',
    ({projects})=>compared(projects,'current','currentMA'));
  add(lab,'strain-contrast',3,'結晶を伸ばしてみたら','ピエゾ歪み装置で引張と圧縮を加え、磁化の変化を解析する。',
    ({projects})=>compared(projects,'piezo','strain'));
  add(lab,'beam-double',2,'交代までにもう一枚','量子ビーム研で一度の施設実験から2枚のマップを持ち帰る。',
    ({projects,start=1})=>projects.some(p=>{
      if(p?.kind!=='arpes')return false;
      const weeks=new Set();
      for(const d of rows(p.data)){
        if(d?.mode!=='arpes' || !(d.w>=start))continue;
        if(weeks.has(d.w))return true;
        weeks.add(d.w);
      }
      return false;
    }));
  add(lab,'beam-crystal',3,'へき開の達人','量子ビーム研で試料準備Lv.6のときに測定したデータを解析し、分散を描く。',
    ({projects})=>projects.some(p=>p?.kind==='arpes' && rows(p.data).some(d=>d?.mode==='arpes' && d.prep>=6 && d.analyzed)));

  add(grad,'thesis-practice',2,'ベルが鳴る前に','修論発表の通し練習をする。',({m})=>m.thesis?.rehearsed);
  add(grad,'multiple-offers',3,'春の行き先を選べる日','修士課程で2社以上から内定を得る。',
    ({m})=>new Set(rows(m.career?.offers).filter(Boolean)).size>=2);
  add(life,'gold-capsule',3,'金色のカプセルの絵','修士課程か博士課程で謎の研究合宿のチラシが届く。',
    ({m})=>m.social?.flyer||m.social?.doctorFlyer);
  add(grad,'meet-maeno',1,'ノートの最後のページ','大学院で研究室を移り、学会や研究会で固体量子研の前野進吾と知り合う。',
    ({m})=>m.social?.metMaeno);
  add(life,'recreation-date',2,'みんなに紹介します','大学院の研究室のレクに恋人と参加する。',({m})=>m.social?.recreationDate);
  add(lab,'ai-figure',3,'試してみたら、見えてきた','大学院のデータ解析でAIの提案を図に反映する。',
    ({projects})=>projects.some(p=>rows(p?.figs).some(g=>g?.ai)));
  add(lab,'argument',3,'どこまで言える？','大学院で結論の裏付けを先生と検討し、解釈をノートに残す。',
    ({projects})=>projects.some(p=>rows(p?.arguments).some(a=>a?.key)));

  add(doctoral,'doc-reunion',1,'大盛り、まだ無料ですか','D1の秋に定食屋で文孝先輩と再会する。',
    ({doc})=>doc.stories?.reunion);
  add(doctoral,'doc-second-look',2,'先輩も間違える','D2で後輩への説明を一緒に考え直し、その後の報告を聞く。',
    ({doc})=>doc.stories?.secondLook);
  add(doctoral,'doc-checklist',2,'次に先生がいなくても','D2で共有フォルダのトラブルに対応し、後輩が作った手順書を見る。',
    ({doc})=>doc.stories?.list);
  add(doctoral,'doc-contact',2,'休憩時間も学会のうち','博士課程でアカデミアを志望し、学会や研究会で他の先生に進路を話す。',
    ({doc})=>doc.career?.contact);
  add(doctoral,'doc-application',4,'業績欄に書ける一行','博士課程で出した筆頭論文を業績欄に加え、公募の申請書をLv.3まで仕上げる。',
    ({doc})=>rows(doc.career?.posts).some(p=>p?.lv>=3 && Number.isInteger(p.publication) && p.publication>=0));
  add(doctoral,'doc-report',2,'今日はD3発表会','D3発表会で研究の進み具合を報告する。',({doc})=>doc.degree?.presented);
  add(doctoral,'doc-retry',4,'今度こそ伝わった','公聴会の後に発表資料を作成・推敲するか、予備スライドを追加・変更し、博士論文の再審査に合格する。',
    ({doc})=>doc.degree?.revised && doc.degree.passed);
  add(doctoral,'doc-industry',4,'博士号を持って会社へ','博士号を取得し、企業への就職を決める。',
    ({doc})=>doc.outcome?.degree && doc.outcome.offer?.kind==='company');
  add(doctoral,'doc-outing',3,'婚約して最初の休日','婚約後、二人で出かける。',({m})=>m.social?.engagement?.outing);
  add(doctoral,'doc-two-projects',4,'二冊のノート、二つの結論','異なる2テーマで、博士課程で新たに得た成果を含む筆頭論文がそれぞれ掲載される。修士からの継続テーマも対象。',
    ({m,published})=>{
      if(!m.doc||published.length<2)return false;
      // The first choice in D1 does not determine when this paper's results
      // were obtained. A second notebook can also describe the same study.
      let firstStudy;
      for(const p of published){
        if(firstStudy!=null&&MScience.sameTopic(m,firstStudy,p.project))continue;
        if(!MPaper.doctoralSubmission(m,p))continue;
        if(firstStudy!=null)return true;
        firstStudy=p.project;
      }
      return false;
    });
  add(doctoral,'doc-challenge',2,'白紙のノートをもう一冊','博士課程で新しいテーマに挑戦し、最初のデータを解析する。',
    ({m,projects})=>projects.some((p,i)=>p?.origin==='doctor'&&p.parent==null&&
      !projects.some((q,j)=>j<i&&q&&MScience.sameTopic(m,i,j))&&rows(p.data).some(d=>d?.analyzed)));

  // Saved figures, never the current selection, count toward these goals.
  function stacked(p,count){
    return rows(p?.overlays).some(o=>{
      const ids=rows(o?.ids);
      if(!ids.length||!ids.every(i=>Number.isInteger(i)&&p.figs?.[i]))return false;
      // Theory stores the experimental series separately. Index 0 and a
      // negative experimental result are both valid plotted measurements.
      const exp=p.kind==='theory'&&Number.isInteger(o.expId)&&p.experiments?.[o.expId];
      const measured=exp?.experiment&&exp.points?.length&&ids.every(i=>globalThis.TheoryData?.matches(p.figs[i],exp));
      return new Set(ids).size+Number(!!measured)>=count;
    });
  }
  function revised(p,n){
    return p.round>=n||rows(p.history).some(l=>typeof l==='string'&&l.endsWith('修正版を再投稿（'+n+'回目）'));
  }
  function plot(p,kind){
    return rows(p.figs).some(f=>f?.derived===kind);
  }
  const hasTheme=(key,check)=>({projects})=>projects.some(p=>p?.key===key&&check(p));
  const beam=check=>({projects})=>projects.some(p=>p?.kind==='arpes'&&check(rows(p.figs)));
  const mapAt=(f,kind,t)=>f?.derived===kind&&f.beam44&&f.material44&&f.temperature===t;
  const ta=(m,y,event)=>m.taYears?.[y]?.accepted&&rows(m.taYears[y].seen).includes(event);

  // Ver.82. New items remain in the regular categories after the update.
  additions=true;
  add(life,'dirac',1,'水草の向こうから','量子ビーム研で熱帯魚のディラックに出会う。',({f})=>!!f.dirac);
  add(life,'cooper',1,'しっぽの充電は満タン','マクロ量子研でロボット犬のクーパーに出会う。',({f})=>!!f.cooper);
  add(life,'campus-cat',1,'研究室ごとに違う名前','大学の構内で猫のシュレに出会う。',({f})=>!!f.campusCat);
  add(life,'ta-july',1,'後ろの席で、うなずいてくれた','4回生の7月、自分で準備したスライドで論文紹介をする。',
    ({f})=>f.taPresented);
  add(life,'first-filename',1,'「成功2.dat」の前に','卒研で測定データを取り、先輩にファイル名の付け方を教わる。',
    ({f})=>f.b4FileName);
  add(life,'logbook',2,'時刻まで書いてあった','ファイル名と実験ノートの食い違いを、研究室の仲間と確かめる。',
    ({f,campus})=>f.b4Logbook||[1,2,3].includes(campus.checkedBook));
  add(life,'new-filename',1,'研究室が変われば','マクロ量子研か量子ビーム研に移り、測定番号の付け方を教わる。',
    ({m,campus})=>['macro','beam'].includes(m.lab)&&campus.namedData>0);
  add(life,'lab-moments',2,'今週も、いつもの研究室','大学院で、配線・引用文献・印刷・ゼミ・ポインターにまつわる小話を3種類見る。',
    ({campus})=>['tools','cite','print','seminar','laser'].filter(k=>campus.moments?.[k]).length>=3);

  add(lab,'quiet-signal',2,'先生が来て五分','大学院の測定中、先生と一緒にノイズの原因を突き止める。',
    ({projects})=>projects.some(p=>p?.noiseFixed));
  add(lab,'five-curves',3,'凡例の置き場に悩む','5件の結果を重ねた比較図を保存する。',
    ({graphs,projects})=>graphs.some(g=>/^pair:/.test(g?.key)&&new Set(rows(g.sourceIds)).size===5)||
      projects.some(p=>stacked(p,5)));
  add(lab,'nmr-dynamics',3,'静かな線、揺らぐスピン','大学院の同じNMR研究で、線幅と1/(T₁T)の温度依存性を両方とも図にする。',
    // A graduate may continue in the original B4 notebook. Its archived
    // measurements are week 0, even if a new graph was made after admission.
    ({m,projects})=>{
      const plots=new Map();
      for(const [i,p] of projects.entries()){
        if(p?.kind!=='nmr')continue;
        const study=globalThis.MScience?.thesisStudy(m,i)??i,seen=plots.get(study)||new Set();
        for(const f of rows(p.figs)){
          if(f?.derived!=='linewidth'&&f?.derived!=='t1t')continue;
          if(p.origin==='b4'&&!(p.data?.[f.data]?.w>0))continue;
          seen.add(f.derived);
          if(seen.size===2)return true;
        }
        plots.set(study,seen);
      }
      return false;
    });
  add(lab,'ac-loss',2,'遅れて応える磁化','交流磁化率の測定から、虚部の温度依存性を図にする。',
    hasTheme('ac',p=>plot(p,'chiLoss')));
  add(lab,'split-phase',3,'二本の線が重なるまで','分裂NMRを3温度以上で解析し、7 Tでの分裂幅を温度に対して描く。',
    hasTheme('splitting',p=>rows(p.figs).some(f=>f?.phase&&f.sweepKind==='splitting'&&f.conditionCount>=3)));
  add(lab,'current-width',3,'動いたのは中心だけ？','同じ電流印加NMR測定から、ピークのシフトと線幅の電流依存性を描く。',
    hasTheme('current',p=>rows(p.figs).some(f=>f?.derived==='currentWidth'&&Number.isInteger(f.data)&&
      p.figs.some(g=>g?.derived==='currentShift'&&g.data===f.data))));
  add(lab,'absolute-strain',3,'引いても、押しても','引張と圧縮での磁化を比べ、応力の絶対値に対して磁化の増加分を描く。',
    hasTheme('piezo',p=>plot(p,'absStrain')));
  function cleaned(scans){
    const failed=scans.findIndex(x=>x?.good===false);
    return failed>=0&&scans.slice(failed+1).some(x=>x?.good);
  }
  add(lab,'clean-crystal',3,'消えた36.8度のピーク','合成をやり直し、X線回折で不純物のピークが消えたことを確認する。',
    hasTheme('synth',p=>cleaned(rows(p.xrdRuns))));
  add(lab,'crystal-fifty',4,'温度計をもう一度見た','合成した50 K級の結晶で電気抵抗と磁化の両方を測り、解析する。',
    hasTheme('synth',p=>['resist','mag'].every(mode=>rows(p.data).some(d=>d?.mode===mode&&
      d.crystal44&&d.synthesisTc===50&&d.analyzed&&!d.outside))));
  add(lab,'field-rise',3,'磁場を上げると、上がる？','磁場を強めると抵抗が落ち始める温度が上がることに、測定結果から気づく。',
    hasTheme('fieldpeak',p=>p.fieldRiseNoticed));
  add(lab,'fermi-surface',2,'三方向がつながった','量子ビーム研で3方向の測定をつなぎ、フェルミ面マップを作る。',
    beam(figs=>figs.some(f=>mapAt(f,'fermi',20)||mapAt(f,'fermi',77))));
  add(lab,'gap-map',3,'フェルミ面を一周','20 Kの光電子スペクトルから、超伝導ギャップの角度依存性を描く。',
    beam(figs=>figs.some(f=>mapAt(f,'gap',20))));
  add(lab,'two-surfaces',4,'同じ結晶、二つの地図','同じテーマ・同じ物質で20 Kと77 Kのフェルミ面マップをそろえる。',
    beam(figs=>figs.some(f=>mapAt(f,'fermi',20)&&figs.some(g=>mapAt(g,'fermi',77)&&g.material44===f.material44))));

  add(papers,'summer-poster',2,'ポスターの前で待ち合わせ','物性若手夏の学校でポスター発表をする。',
    ({talks})=>talks.some(t=>t?.name==='物性若手夏の学校'));
  add(papers,'perfect-talk',4,'最後の質問まで','大学院で学会や研究会の発表評価が30点満点になる。',
    ({talks})=>talks.some(t=>t?.y>0&&t.score===30));
  add(papers,'supplement',3,'もう一枚は補足図へ','査読で求められた検証を補足図 S1 にまとめ、考察を添えて筆頭論文を再投稿する。',
    ({first})=>first.some(p=>rows(p.supplementFigures).length&&p.discussion&&revised(p,1)));
  add(papers,'two-revisions',3,'二通目の返答書','同じ投稿先へ、筆頭論文の修正版を2回送る。',
    ({first})=>first.some(p=>revised(p,2)));
  add(papers,'morita-width',2,'二つの結晶を一枚に','森田幹彦と結晶ごとの転移幅を比較し、解析結果を共有する。',
    ({m})=>m.social?.sample===3);

  add(grad,'intern',2,'名札を返す日','修士課程で企業のインターンを最後まで経験する。',
    ({m})=>rows(m.career?.interns).some(i=>Number.isInteger(i)&&i>=0));
  add(grad,'mixed-thesis',3,'別々の問いを一冊に','二つ以上の研究テーマを主題に選び、修士論文を提出する。',
    ({m,projects})=>{
      if(!m.thesis?.submitted)return false;
      const subjects=rows(m.thesis.projects).filter(i=>Number.isInteger(i)&&projects[i]);
      return subjects.some(i=>!MScience.sameTopic(m,subjects[0],i));
    });
  add(grad,'masters-job',3,'白衣をたたんで入社式へ','企業への就職を決め、修士号を取得する。',
    ({m})=>m.completed&&m.career?.route==='job'&&m.career.company&&!m.career.noDegreeJob);
  add(life,'forms',1,'別紙はどこへ？','修論か博士論文の執筆中に、先生と学位申請の書類を確認する。',
    ({campus})=>campus.formsYear===2||campus.doctorForms);

  add(doctoral,'ta-talk',2,'今度は後ろの席から','博士課程でTAを引き受け、担当する4回生の論文紹介を見届ける。',
    ({m})=>ta(m,3,4)||ta(m,4,4));
  add(doctoral,'ta-twice',3,'二度目の春も教室で','D1・D2の両方でTAを務め、二学年の卒論発表を見届ける。',
    ({m})=>globalThis.MTA?.teachingYears(m)===2);
  add(doctoral,'abroad-pair',3,'海を越えた二枚の図','一度の海外共同実験または海外共同計算で持ち帰った2件のデータを両方とも解析する。',
    ({projects})=>projects.some(p=>{
      const weeks=new Set();
      for(const d of rows(p?.data)){
        if(!d?.overseas||!d.analyzed||!Number.isInteger(d.w))continue;
        if(weeks.has(d.w))return true;
        weeks.add(d.w);
      }
      return false;
    }));
  add(doctoral,'doc-extension',3,'「今後の課題」の続き','博士課程で以前のテーマを発展させ、新たに測定・計算したデータを解析する。',
    ({m,projects})=>{
      return projects.some((p,i)=>{
        if(!p)return false;
        const continued=p.doctoralContinuation||p.origin==='doctor'&&Number.isInteger(p.parent)&&p.parent>=0;
        const resumed=m.doc&&MScience.thesisSubject(m,i);
        return (continued||resumed)&&rows(p.data).some(d=>d?.analyzed&&!d.outside&&d.w>104&&(m.w==null||d.w<=m.w));
      });
    });
  add(doctoral,'doc-evidence',3,'その結論の根拠は？','博士論文の公聴会か再審査で、根拠まで示して質問に答え、合格する。',
    ({doc})=>doc.degree?.passed&&doc.degree.hearingMark?.answer===2);
  add(doctoral,'hard-doctor',4,'最後の一週まで','ハードモードで博士号を取得する。',
    ({f,doc})=>f.hard&&doc.outcome?.degree);

  const abilities=['study','exp','analysis','read','talk'];
  add(growth,'first-b',2,'得意なことが一つ','主人公の能力のどれかをB以上に伸ばす。博士編から始めた場合は、開始時にB未満の能力が対象。',
    ({s})=>abilities.some(k=>s.stats?.[k]>=150));
  add(growth,'first-ss',3,'これは任せて','主人公の能力のどれかがSSになる。',
    ({s})=>abilities.some(k=>s.stats?.[k]>=240));
  add(growth,'all-b',4,'測って、読んで、伝えて','一人の主人公で5つの能力をすべてB以上にする。',
    ({s})=>abilities.every(k=>s.stats?.[k]>=150));

  // Only the saved roster counts. No award for a replacement preview, a
  // trial character or a failed write. Keep these checks out of per-turn play.
  function album(id,difficulty,title,description,check){
    add(growth,id,difficulty,title,description,()=>false);
    albumChecks.set(id,check);
  }
  album('album-first',1,'最初の一人','主人公の記録を歴代メンバーに初めて残す。',a=>a.length>0);
  album('album-labs',3,'実験系の3研究室','実験系の3研究室それぞれで大学院生活を送った主人公を歴代メンバーにそろえる。',
    a=>['固体量子研','マクロ量子研','量子ビーム研'].every(lab=>a.some(r=>r.level>=2&&r.lab===lab)));
  album('album-full',4,'十人十色の研究生活','歴代メンバーに10人の記録を残す。',a=>a.length>=10);
  album('album-century',4,'百本目の論文','博士号を取得し、後日談で生涯論文数が100本以上になった主人公を歴代メンバーに残す。',
    a=>a.some(r=>r.level===3&&r.story?.papers>=100));
  add(lab,'theory-proof',4,'黒板から実験室へ','計算で予言した現象を共同研究先が実験で確認した。',({s})=>s.m?.theory?.confirmed);
  add(lab,'theory-finding',3,'相図の余白に','網羅計算で発見した現象を図にした。',({s})=>s.m?.theory?.plotted);
  add(life,'theory-dinger',2,'猫の名は','構内の猫の、もう一つの呼び名を知る。',({s})=>s.m?.theory?.cat);
  // New records use observable results. Visiting the album never rerolls a career.
  add(life,'super-hard-b4',3,'休むのも研究のうち','スーパーハードモードで卒論を提出し、学部を卒業する。',
    ({s,f})=>f.superHard&&!s.m&&s.phase==='end'&&f.delivered&&f.graduated!==false&&!f.recoveryEnding);
  add(grad,'super-hard-master',4,'少しずつ、二年分','スーパーハードモードで修士号を取得する。',
    masterIn('superHard'));
  add(doctoral,'super-hard-doctor',4,'一歩ずつ、博士まで','スーパーハードモードで博士号を取得する。スーパーイージーモードの開放条件。',
    ({f,doc})=>f.superHard&&doc.outcome?.degree);
  add(doctoral,'super-easy-doctor',2,'もう一度、春から','スーパーイージーモードで博士号を取得する。',
    ({f,doc})=>f.superEasy&&doc.outcome?.degree);

  const theoryProject=test=>({m,projects})=>m.lab==='theory'&&projects.some(p=>p?.kind==='theory'&&test(p));
  add(lab,'theory-hand',1,'チョーク一本で','理論研で初めて手計算に成功する。',theoryProject(p=>p.byHand));
  add(lab,'theory-wide',2,'計算機の長い夜','高精度の網羅計算で基本データを得る。',
    theoryProject(p=>rows(p.data).some(d=>d?.wide&&d.fine&&!d.discovery)));
  add(lab,'theory-methods',3,'四通りの解き方','理論研で一つのテーマに四つの手法をすべて使い、計算に成功する。',
    theoryProject(p=>[0,1,2,3].every(id=>rows(p.data).some(d=>d?.method===id))));
  add(lab,'theory-overlay',2,'点と線の出会い','理論研で実験データと計算結果を重ねた比較図を保存する。',
    theoryProject(p=>rows(p.overlays).some(o=>o?.theory&&o.expId!=null&&o.ids?.length)));
  add(lab,'theory-report',3,'この図、見てください！','実験系から届いたデータを再現し、共同研究先に説明に行く。',
    theoryProject(p=>p.reportedExperiments?.length));
  add(lab,'theory-parallel',3,'二つの計算が走る朝','理論研で数値計算を2件以上同時に進める。',
    ({m})=>m.lab==='theory'&&(m.theory?.parallelRun||rows(m.theory?.jobs).filter(j=>
      j?.method>0&&j.success!==false&&(j.start??0)<=m.w&&j.end>=m.w).length>=2));
  add(papers,'theory-four',4,'黒板四枚分の問い','理論研の基本テーマのうち4テーマ以上で筆頭論文が掲載される。',
    ({m,published,projects})=>m.lab==='theory'&&new Set(published.map(a=>projects[a.project]?.key)
      .filter(k=>['orders','gap','topology','multipole','predict'].includes(k))).size>=4);
  add(doctoral,'theory-doctor',4,'最後の式を書き終えて','物性理論研で博士号を取得する。',
    ({m,doc})=>m.lab==='theory'&&doc.outcome?.degree);
  add(doctoral,'doc-extra-year',4,'もう一年の答え','D4以降に博士号を取得する。',
    ({doc})=>doc.outcome?.degree&&doc.outcome.year>=4);
  add(doctoral,'doc-april',3,'四月からの社員証','4月入社の追加募集で得た内定を受け、単位取得退学で企業に就職する。',
    ({doc})=>doc.outcome?.withdraw&&doc.outcome.offer?.kind==='company'&&doc.outcome.offer.recruitment==='april');

  album('album-four-labs',4,'四つの研究室の同窓会','理論研を含む4研究室の大学院生を歴代メンバーにそろえる。',
    a=>['固体量子研','量子ビーム研','マクロ量子研','物性理論研'].every(lab=>a.some(r=>r.level>=2&&r.lab===lab)));
  const careerRecord=(key,min)=>a=>a.some(r=>r.level===3&&r.story?.[key]>=min);
  album('album-300',3,'研究業績は別冊に','生涯論文数が300本以上の博士を歴代メンバーに残す。',careerRecord('papers',300));
  album('album-500',4,'共著者たちとの半世紀','生涯論文数が500本以上の博士を歴代メンバーに残す。',careerRecord('papers',500));
  album('album-800',4,'八百本目の校正刷り','生涯論文数が800本に達した博士を歴代メンバーに残す。',careerRecord('papers',800));
  album('album-h100',3,'百本の論文が百回ずつ','h-indexが100以上の博士を歴代メンバーに残す。',careerRecord('h',100));
  album('album-h300',4,'世代を越えて読まれる研究','h-indexが300に達した博士を歴代メンバーに残す。',careerRecord('h',300));
  function earnedAlbum(members){
    const unique=[...new Map(rows(members).filter(r=>r?.id).map(r=>[r.id,r])).values()];
    return [...albumChecks].filter(([,check])=>check(unique)).map(([id])=>id);
  }

  function earned(s){
    if(!s?.m && (!s?.flags || !s.research))return [];
    const r=s.research||{},m=s.m||{},graphs=rows(r.graphs);
    const kinds=new Set(graphs.map(g=>g?.kind || g?.key?.split?.(':')[0]).filter(Boolean));
    const first=rows(m.papers).filter(p=>p?.first);
    const context={s,f:s.flags||{},r,kinds,graphs,m,doc:m.doc||{},projects:rows(m.projects),
      campus:m.campusLife||{},talks:rows(m.talks),sent:destinations(r,first),
      first,published:first.filter(p=>p.status==='published')};
    return list.filter(item=>checks.get(item.id)(context)).map(item=>item.id);
  }
  // The supplied students bring B4 comparisons but no saved overlays.
  // Credit their player's own notebook and papers independently of that
  // prehistory, including when opening a save made before this distinction.
  function repeatedResearch(s,presetStats){
    const m=s.m,ids=new Set();
    if(!m)return ids;
    if(rows(m.projects).some(p=>stacked(p,2)))ids.add('comparison');
    const start=m.lab==='theory'?1:105;
    if(rows(m.projects).some(p=>nmrPair(p,start)))ids.add('nmr');
    const initial=s.flags?.doctorStartStats??presetStats;
    if(initial&&abilities.some(k=>Number.isFinite(initial[k])&&initial[k]<150&&s.stats?.[k]>=150))
      ids.add('first-b');
    // A prepared student can repeat an achievement. For older saves,
    // require a post-start scene or a measurement made by this player.
    const afterStart=title=>m.w>=start&&rows(m.queue).some(q=>q.title===title)||
      rows(s.dialogueLog?.scenes).some(q=>q.week>=51+start&&q.title===title);
    if(m.social?.recreationDateWeek>=start||m.social?.recreationDate&&afterStart('ふたりで研究室レクへ'))
      ids.add('recreation-date');
    for(const p of rows(m.projects)){
      // The macro preset already owns a pure crystal. Count a second
      // attempt only from the player's own diffraction log, in run order.
      if(p?.key==='synth'&&p.origin==='doctor'){
        const scans=rows(p.xrdRuns).filter(x=>x?.w>=start&&x.treatment!=='保管していた結晶');
        if(scans.some(x=>x.good))ids.add('crystal');
        if(cleaned(scans))ids.add('clean-crystal');
      }
      if(p?.checked&&(p.checkedWeek>=start||p.checkedWeek==null&&
        rows(p.checkData).some(i=>p.data?.[i]?.w>=start)))ids.add('hypothesis');
      // A new measurement on an inherited project alone does not date its fix.
      if(p?.noiseFixed&&(p.noiseFixedWeek>=start||p.noiseFixedWeek==null&&
        rows(p.data).length&&p.data.every(d=>d?.w>=start)))ids.add('quiet-signal');
    }
    if(afterStart('静かになった波形'))ids.add('quiet-signal');
    for(const p of rows(m.projects))for(const g of rows(p?.figs)){
      if(g?.ai&&(g.aiWeek??p.data?.[g.data]?.w)>=start)ids.add('ai-figure');
      if(g?.measured>=start&&fieldDiagram(g))ids.add('phase');
    }
    // In a pre-144 save an older measurement could have been reanalysed
    // in D1. This scene only runs when the suggestion is actually applied.
    if(!ids.has('ai-figure')&&afterStart('見せたくなる一枚'))ids.add('ai-figure');
    // Completed talks and maps are timestamped, including in older saves.
    // A booking or one new map alongside the preset's pair cannot qualify.
    const talks=rows(m.talks).filter(t=>t?.w>=start);
    if(talks.some(t=>t.international))ids.add('masters-international');
    if(talks.some(t=>t.award))ids.add('masters-award');
    if(checks.get('summer-poster')({talks}))ids.add('summer-poster');
    if(checks.get('xrd-talk')({m:{lab:m.lab,talks}}))ids.add('xrd-talk');
    if(checks.get('beam-double')({projects:rows(m.projects),start}))ids.add('beam-double');
    const recent=rows(m.papers).filter(p=>p?.sent>=start);
    const first=recent.filter(p=>p.first),published=first.filter(p=>p.status==='published');
    const sent=destinations({},first);
    for(const id of ['submit-jpsj-prb','submit-prl','revision','two-revisions','second-journal','editors-choice'])
      if(checks.get(id)({first,published,sent,r:{}}))ids.add(id);
    for(const p of recent)if(p.status==='published'&&p.published>=start)
      ids.add(p.first?'first-published':'co-published');
    return ids;
  }
  return {list:Object.freeze(list),earned,earnedAlbum,repeatedResearch};
})();

