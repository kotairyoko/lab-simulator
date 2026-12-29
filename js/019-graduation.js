
'use strict';
globalThis.Graduation = (() => {
  // Back row, then front row from the wings inward. Coordinates are measured
  // on a 1000 × 440 print, so the same shot fits narrow phones and desktops.
  const seating=[
    // id, expression, centre, top, width, lean
    ['mio',    'joy',    130, 93, 172,  3],
    ['kei',    'normal', 277, 77, 171, -2],
    ['haru',   'joy',    425, 66, 169,  2],
    ['ritsu',  'normal', 575, 80, 166, -1],
    ['chihiro','joy',    724, 65, 174, -2],
    ['tsumugi','wink',   870, 91, 174, -4],
    ['azusa',  'normal',  71,231, 184,  2],
    ['prof',   'joy',    929,227, 190, -2],
    ['jun',    'joy',    211,234, 184,  3],
    ['nagi',   'normal', 788,243, 178, -1],
    ['rin',    'wink',   351,241, 178,  1],
    ['sora',   'joy',    649,232, 184, -2],
    ['self',   'normal', 500,221, 194, -1]
  ];

  function photo(s,api){
    if(!s.flags.delivered)return '';
    const name=api.esc(s.player.name);
    return '<figure class="grad-picture">'+
      '<div class="grad-print"><canvas data-scene="room" aria-hidden="true"></canvas>'+
      '<canvas id="graduation-group" width="1600" height="704" role="img" aria-label="卒業式の日、'+name+'を囲んで研究室の先生、先輩、同期と撮った集合写真"></canvas></div>'+
      '<figcaption><span>固体量子研</span>卒業の日、いつもの大部屋で</figcaption></figure>';
  }

  function growth(s,api){
    if(!s.flags.delivered)return '';
    // Earlier saves did not record the perks chosen at creation.
    const initial=s.flags.initialStats||G.fresh(s.player,0).stats;
    const rows=Object.entries(G.names).map(([key,label])=>{
      const from=initial[key], to=s.stats[key], change=to-from;
      return '<tr><th scope="row">'+api.esc(label)+'</th><td>'+from+'</td><td>'+to+'</td>'+
        '<td><strong>'+(change>0?'＋':'')+change+'</strong></td></tr>';
    }).join('');
    return '<table class="grad-growth"><caption>'+api.esc(s.player.name)+'の一年間の成長</caption>'+
      '<thead><tr><th scope="col">能力</th><th scope="col">4月</th><th scope="col">3月</th><th scope="col">伸び</th></tr></thead>'+
      '<tbody>'+rows+'</tbody></table>';
  }

  // Small sakura corsages on the graduates' lapels.
  function corsage(ctx,x,y){
    ctx.save();
    ctx.translate(x,y);
    ctx.fillStyle='#af3758';
    ctx.beginPath();
    ctx.moveTo(-5,2);ctx.lineTo(-10,24);ctx.lineTo(-5,20);ctx.lineTo(-2,24);
    ctx.lineTo(1,5);ctx.lineTo(4,20);ctx.lineTo(7,16);ctx.lineTo(12,19);
    ctx.lineTo(6,2);ctx.fill();
    ctx.lineWidth=1;ctx.strokeStyle='#b6405c';
    for(let i=0;i<5;i++){
      ctx.rotate(Math.PI*2/5);
      ctx.beginPath();ctx.moveTo(0,0);
      ctx.bezierCurveTo(-9,-5,-6,-13,-1,-11);
      ctx.lineTo(0,-9);ctx.lineTo(1,-11);
      ctx.bezierCurveTo(6,-13,9,-5,0,0);
      ctx.fillStyle='#ffdee5';ctx.fill();ctx.stroke();
    }
    ctx.beginPath();ctx.arc(0,0,3.8,0,2*Math.PI);
    ctx.fillStyle='#f6bf5d';ctx.fill();ctx.stroke();ctx.restore();
  }

  async function paint(s){
    if(!s?.flags?.delivered)return;
    const canvas=document.getElementById('graduation-group');
    const ctx=canvas?.getContext('2d');
    if(!ctx)return;
    // Use exactly the same portraits as in conversations. Extend the jackets
    // behind heads, keeping the back row grounded in every gap between people.
    const people=await Promise.all(seating.map(async ([id,pose,x,top,width,angle])=>{
      const actor=Art.person(s,id);
      const sprite=document.createElement('canvas');
      sprite.dataset.backRow='true';
      if(!await Art.standee(sprite,actor,pose,x>500?'left':'right'))return null;
      return {sprite,actor,x,top,width,angle};
    }));
    if(!canvas.isConnected)return;
    ctx.save();
    ctx.setTransform(canvas.width/1000,0,0,canvas.height/440,0,0);
    ctx.clearRect(0,0,1000,440);
    ctx.imageSmoothingQuality='high';
    for(const {sprite,actor,x,top,width,angle} of people.filter(Boolean)){
      ctx.save();
      ctx.translate(x,top+width*.55);
      ctx.rotate(angle*Math.PI/180);
      ctx.shadowColor='rgba(37,26,51,.23)';
      ctx.shadowBlur=7;
      ctx.shadowOffsetY=3;
      ctx.drawImage(sprite,-width/2,-width*.55,width,width*sprite.height/sprite.width);
      if(actor.id==='self' || actor.year?.startsWith('4回')){
        ctx.shadowBlur=2;ctx.shadowOffsetY=1;
        corsage(ctx,width*(x>500?-.19:.19),width*.39);
      }
      ctx.restore();
    }
    ctx.restore();
  }
  // These summaries are read-only. They never affect eligibility, funding, or RNG.
  const bounded=(n,cap)=>Math.min(cap,Math.max(0,Math.round(Number(n)||0)));
  function assessment(rows,hint,legacy=false){
    const items=rows.map(([label,points,cap,note])=>({label,points:bounded(points,cap),cap,note}));
    return {items,total:items.reduce((sum,i)=>sum+i.points,0),hint,legacy};
  }
  function b4Assessment(s){
    const f=s.flags,r=s.research,mark=f.b4DefenseMark;
    const spoke=!!(mark||f.defenseQuestions?.length||f.themeReview);
    const legacy=spoke&&mark?.answer==null;
    const level=spoke?bounded(mark?.level??Math.max(r.slides||0,r.retakeSlides||0),5):0;
    const slides=2*level,qa=legacy?slides:bounded(mark?.answer,10);
    const thesis=(f.delivered?15:0)+(spoke?5:0)+slides+qa;
    const raw=Research.analyzedMeasurements(s);
    const range=a=>!!(a.rangeTest&&(a.fixedRange??a.changed));
    const field=Research.fieldOf;
    const conditions=new Set(raw.map(a=>[a.sample,field(a),a.nmrMode||'R',range(a)].join('|')));
    // Credit a controlled null result too, even when there is no Tc to extract.
    // Use the axes in the comparison figure, including precision and the actual range.
    const controlled=new Set();
    for(let i=0;i<raw.length;i++)for(let j=0;j<i;j++){
      const a=raw[i],b=raw[j];
      if(a.nmrMode!==b.nmrMode)continue;
      const changes=Research.comparisonChanges([a,b]);
      if(changes.length===1 && (!a.nmrMode || changes[0]==='field'))controlled.add(changes[0]);
    }
    const fields=controlled.has('field');
    const nmr=raw.some(a=>a.nmrMode==='spectrum'&&raw.some(b=>b.nmrMode==='t1'&&a.sample===b.sample&&field(a)===field(b)));
    const contrast=controlled.has('sample')||controlled.has('range');
    const control=nmr?'同じ磁場でスペクトルとT₁':contrast?'試料またはレンジを変えて検証':fields?'磁場を変えて検証':'';
    const extra=r.graphs.some(g=>/^(pair|phase|linewidth|t1t|overlay|slope):/.test(g.key)||g.resistanceDerivative);
    const science=5*Math.min(3,conditions.size)+(control?10:0)+(extra?5:0);
    const mid=f.b4MidtermGiven??!!f.talkFigures?.midterm;
    const talk=!!(f.conferenceDeck&&!f.conferenceProxy);
    const sent=!!(r.submitted||r.submission);
    return assessment([
      ['卒論と質疑',thesis,40,'提出 '+(f.delivered?15:0)+' ・ 発表 '+(spoke?5:0)+' ・ 資料 '+slides+' ・ '+(legacy?'資料から換算 ': '応答 ')+qa],
      ['実験と解析',science,30,'解析した条件 '+conditions.size+'通り（各5点、上限15点） ・ '+(control?control+' 10':'対照測定 0')+' ・ 比較図や追加解析 '+(extra?5:0)],
      ['中間発表と学会',(mid?5:0)+(talk?10:0),15,'中間発表 '+(mid?5:0)+' ・ 自分での学会発表 '+(talk?10:0)],
      ['論文',sent?15:r.paper?5:0,15,sent?'原稿をまとめて投稿した。':r.paper?'原稿を完成させた。':'原稿はまだ完成していない。']
    ],!control&&raw.length?(r.topic==='nmr'?'同じ磁場でスペクトルと緩和率を調べると、二つの変化がどこで起きたか比べられる。':'同じ試料で磁場を変えると、気になった変化がどう動くか追える。'):!extra&&conditions.size>1?'複数の測定を一枚に重ねると、違いを自分の言葉で説明しやすくなる。':'',legacy);
  }
  function masterAssessment(s){
    const m=s.m,t=m.thesis,r=MX.masterResults(m);
    const archived='この記録には採点時の内訳が残っていません。';
    const mark=t.defenseMark||MEvents.defenseMark(t);
    const defense=!t.presented&&!t.score?'修論発表を終えていないため、発表点はありません。':
      mark && mark.total===t.score && [mark.support,mark.quality,mark.discussion,mark.slides,
        mark.delivery,mark.first,mark.second].every(Number.isFinite)?
      ['研究の裏付け '+mark.support+'/10、図の質 '+mark.quality+'/5、考察 '+mark.discussion+'/5',
       '発表資料 '+mark.slides+'/4、発表力と練習 '+mark.delivery+'/4',
       '質疑応答 '+(mark.first+mark.second)+'/12（1問目'+mark.first+'点、2問目'+mark.second+'点）'].join('\n'):archived;
    const ceiling=(value,cap)=>value>cap?value+'点 → 上限の'+cap+'点':value+'点';
    function publications(row,first){
      const parts=[
        row.published&&'掲載 '+row.published+'本×'+(first?12:3)+'点',
        row.venue&&'掲載誌加点 '+row.venue+'点',
        row.accepted&&'採択済み未掲載 '+row.accepted+'本×'+(first?8:2)+'点',
        row.review&&'査読・修正中 '+row.review+'本×'+(first?2:1)+'点',
        row.choice&&'Editors’ Choice '+row.choice+'点'
      ].filter(Boolean);
      return (first?'筆頭':'共著')+'　'+(parts.length?parts.join(' ＋ ')+' ＝ ':'')+
        (first?row.points+'点':ceiling(row.points,9))+'。';
    }
    const papers=[publications(r.lead,true),publications(r.joint,false),
      r.papers>30?'筆頭と共著の合計 '+ceiling(r.papers,30)+'。':'',
      r.lead.venue?'筆頭論文は投稿に必要なLvが4から3上がるごとに、掲載時に1点加算されます。':'',
      !r.papers?'筆頭は掲載12点から、採択済み未掲載8点、査読・修正中2点。共著は順に3点、2点、1点で計9点まで。':''
    ].filter(Boolean).join('\n');
    const credits=[r.domestic&&'国内'+r.domestic+'件×2点',r.international&&'国際'+r.international+'件×4点',
      r.awards&&'受賞'+r.awards+'件×1点'].filter(Boolean);
    const talks=[credits.length?credits.join(' ＋ ')+' ＝ '+ceiling(r.talks,20)+'。':'発表は国内で2点、国際で4点。受賞するとさらに1点です。',
      r.b4?'卒研での発表 '+r.b4+'件を含みます。':'',
      '同じ成果は国内と国際でそれぞれ最初の発表だけを採点します。'+(r.repeats?'再発表 '+r.repeats+'件は対象外です。':'')
    ].filter(Boolean).join('\n');
    const grants='GROW '+r.grow+'/3、学振DC1 '+r.dc1+'/7（採択時に加点）';
    // A saved result is authoritative, even if an older record is missing
    // individual publications, questions or presentation identifiers.
    const row=(label,key,cap,note)=>{
      const points=m.grades?.[key]??r.grades[key];
      return [label,points,cap,points===r.grades[key]?note:archived];
    };
    const result=assessment([
      row('修論発表と質疑','defense',40,defense),
      row('論文','papers',30,papers),
      row('学会発表・受賞','presentations',20,talks),
      row('GROW・学振DC1','grants',10,grants)
    ],m.loan?'奨学金の返還免除は、研究業績の総合評価とは別の基準で審査されます。':'');
    result.master=true;
    if(Number.isFinite(m.score)&&result.total!==m.score){
      result.total=m.score;
      result.totalOnly=true;
    }
    return result;
  }
  function doctoralTalks(m){
    // Attendance and invitations are a record of all talks actually given.
    // Count each result once per audience, independently of the award.
    const talks=(m.talks||[]).filter(t=>t.y>=3);
    const international=talks.filter(t=>t.international).length;
    const invited=talks.filter(t=>t.invited),abroad=invited.filter(t=>t.international).length;
    const awards=talks.filter(t=>t.award).length;
    const badges=new Map();
    let count=0,intl=0,prizes=0,prior=0;
    for(const group of MEvents.talkGroups(m)){
      if(!(group[0].y>=3)){
        for(const t of group)if(t.y>=3){
          badges.set(t,'修士以前に発表済み');
          prior++;
        }
        continue;
      }
      count++;
      const main=group[0];
      const prize=group.find(t=>t.award);
      if(main.international)intl++;
      if(prize)prizes++;
      for(const t of group){
        const tag=['成果'+count];
        if(t===main)tag.push(t.international?'国際4点':'国内3点');
        if(t===prize)tag.push('受賞＋1点');
        badges.set(t,tag.join('・'));
      }
    }
    const points=3*count+intl+prizes;
    const note=[
      '博士課程での発表 '+talks.length+'件（国内 '+(talks.length-international)+'件、国際 '+international+'件）。'+
        (invited.length?'うち招待講演 '+invited.length+'件（国内 '+(invited.length-abroad)+'件、国際 '+abroad+'件）。':'')+'受賞 '+awards+'件。',
      prior?'修士以前に発表した成果の再発表 '+prior+'件は採点対象外。':'',
      '博士課程で初めて発表した成果 '+count+'件を採点。',
        (count?'国内 '+(count-intl)+'件×3点 ＋ 国際 '+intl+'件×4点 ＋ 受賞 '+prizes+'件×1点 ＝ '+points+'点'+(points>15?'（上限15点）':'')+'。':''),
      talks.length?'同じ成果は国内と国際で各1件まで。受賞も同じ成果につき国内・国際で各1回まで加点。':''
    ].filter(Boolean).join('\n');
    // Stored talks and their repeat flags remain unchanged on reload.
    return {talks,awards,invitations:invited.length,points,note,badges};
  }
  function doctoralAssessment(s,presentations=doctoralTalks(s.m)){
    const m=s.m,d=m.doc,t=d.degree,h=t.hearingMark;
    const legacy=!h&&!!t.passed;
    const slides=bounded(h?.slides??t.slides,10);
    const answer=legacy?slides:5*bounded(h?.answer,2);
    const thesis=(t.presented?5:0)+(t.submitted?5:0)+slides+answer+(t.passed?10:0);
    const papers=m.papers.filter(p=>Number.isInteger(p.sent)&&p.sent>104&&p.sent<=m.w);
    const leads=papers.filter(p=>p.first);
    const published=leads.filter(p=>MPaper.doctoralPublication(m,p)).length;
    const accepted=leads.filter(p=>p.status==='accepted').length;
    const review=leads.filter(p=>['review','major','minor'].includes(p.status)).length;
    const joint=papers.filter(p=>!p.first&&p.status==='published').length;
    const fresh=leads.some(p=>MPaper.doctoralSubmission(m,p));
    const production=Math.min(30,15*published+8*accepted+3*review+Math.min(6,2*joint))+(fresh?5:0);
    const teaching=globalThis.MTA?.teachingYears(m)??0;
    const lab=Object.values(d.labRequests||{}).filter(a=>a.stage==='done'||a.stage==='returned').length;
    return assessment([
      ['博士論文と公聴会',thesis,40,'D3発表 '+(t.presented?5:0)+' ・ 提出 '+(t.submitted?5:0)+' ・ 資料 '+slides+' ・ '+(legacy?'資料から換算 ':'応答 ')+answer+' ・ 合格 '+(t.passed?10:0)],
      ['論文',production,35,'博士課程で投稿・再投稿した筆頭論文は掲載 '+published+'本、採択済み未掲載 '+accepted+'本、査読・修正中 '+review+'本。共著掲載 '+joint+'本。博士の新規成果を含む投稿 '+(fresh?5:0)+'点。'],
      ['学会発表',presentations.points,15,presentations.note],
      ['研究室への貢献',5*(teaching+lab)+(d.handover?5:0),10,'卒論発表まで担当したTA '+teaching+'年 ・ D2で引き受けて終えた仕事 '+lab+'件 ・ 実験ノートの引き継ぎ '+(d.handover?5:0)+'点']
    ],'',legacy);
  }
  function assessmentHtml(a){
    if(a.totalOnly)return '<section class="grad-assessment"><h2>研究業績　総合評価 <span>'+a.total+' / 100</span></h2>'+
      '<details><summary>配点を見る</summary><p>'+a.items.map(i=>i.label+' '+i.cap+'点').join('、')+'。</p>'+
      '<p>採点時の内訳を復元できないため、保存された総合点と配点を表示しています。</p></details></section>';
    const phd=a.items[0].label==='博士論文と公聴会';
    return '<section class="grad-assessment"><h2>研究業績　総合評価 <span>'+a.total+' / 100</span></h2>'+
      a.items.map(i=>'<div><b>'+i.label+'</b><span>'+i.points+' / '+i.cap+'</span><i aria-hidden="true" style="--earned:'+100*i.points/i.cap+'%"></i></div>').join('')+
      (a.master?'<details class="master-breakdown">':'<details>')+'<summary>点数の内訳を見る</summary>'+a.items.map(i=>'<p><b>'+i.label+'</b><br>'+i.note.replaceAll('\n','<br>')+'</p>').join('')+
      (phd?'<p>筆頭は掲載15点、採択8点、査読・修正中3点のいずれか。共著掲載は各2点で最大6点。合計30点までに、博士の新規成果を含む投稿で5点を加算。研究室への貢献は各5点。</p>':'')+
      (a.legacy?'<p>質疑の得点が記録されていないため、保存されている資料のレベルで応答点を換算しました。</p>':'')+
      '</details>'+(a.hint?'<p>'+a.hint+'</p>':'')+'</section>';
  }
  return {b4Assessment,masterAssessment,doctoralTalks,doctoralAssessment,assessmentHtml,photo,growth,paint,album:(s,api)=>photo(s,api)+growth(s,api)};
})();

