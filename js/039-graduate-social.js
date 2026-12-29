
// Friends and life in the graduate labs. All mutable memories live in the save.
(function () {
'use strict';
const names = {
  home:'固体量子研', macro:'マクロ量子研', beam:'量子ビーム研', theory:'理論研'
};
const crystalTitle='結晶ごとに異なる超伝導転移の幅';
const visitors=['ito','yu','shiori','gaku'];
const styles=[
  ['ひとつ結び','こげ茶','デニムジャケット','まん丸','なし'],
  ['アップバング','黒','シャツ','切れ長','黒縁'],
  ['おだんご','赤茶','ケーブルニット','たれ目','黒縁'],
  ['ミディアム','青','ボーダー長袖','標準','なし'],
  ['三つ編み','黒','ニットベスト','つり目','なし'],
  ['ボブ','金','Tシャツ','まん丸','赤縁'],
  ['ショート','明るい茶','ブルゾン','標準','黒縁'],
  ['ロング','こげ茶','カーディガン','切れ長','赤縁'],
  ['アップバング','赤茶','パーカー','たれ目','なし'],
  ['ひとつ結び','黒','ラガーシャツ','つり目','なし'],
  ['ショート','青','ニットベスト','たれ目','赤縁'],
  ['ミディアム','こげ茶','サロペット','まん丸','なし']
];
// Entry grade, next April's grade; graduates never occupy a seat in the lab.
const book={};
function add(lab,id,name,a,b,gender='男性',style=0,outfit) {
  let [hair,color,clothes,eyeShape,glasses]=styles[style%styles.length];
  if(style>=styles.length) color=['赤茶','青','明るい茶','こげ茶','黒','金'][style%6];
  const look={id,hair,color,outfit:outfit||clothes,eyeShape,glasses,gender};
  book[id]={lab,id,name,a,b,look};
}
function cohort(lab,prefix,people,a,b,start) {
  people.split('、').forEach((v,i)=>{
    const girl=v.startsWith('*');
    add(lab,prefix+i,v.replace('*',''),a,Array.isArray(b)?b[i]:b,girl?'女性':'男性',start+i);
  });
}
const B='4回生',company='会社員',academic='研究員',postdoc='ポスドク';
add('home','maeno','前野 進吾','M1','M2','男性',1);
cohort('home','hA','*吉岡 澪、岸本 悠人、*大塚 和花',B,'M1',0);
cohort('home','hB','*白川 花、坂井 拓、平井 一真','',B,4);
cohort('macro','mA','*藤井 玲、藤田 篤志、*石田 綾、久米 裕樹、大橋 惇、*丸山 千夏',B,['M1','M1','M1','M1','卒業生','卒業生'],0);
cohort('macro','mB','*有村 美桜、竹内 航、北野 瑞希、*本多 あかり、*小関 愛、山根 岳人','',B,12);
cohort('macro','mC','木下 航平、*柿本 日和','M1','M2',6);
cohort('macro','mD','中尾 琢磨、*内山 茜、村井 祐、原田 修','M2',['D1','D1',company,company],8);
cohort('macro','mE','*芝田 久美、小西 陸','D1','D2',12);
cohort('macro','mF','柴田 壮太','D2','D3',14);
cohort('macro','mG','*岩井 玲奈、浦田 達也','D3',[academic,company],15);
add('macro','macroPD','瀬戸 直樹',postdoc,postdoc,'男性',18,'シャツ');
// Keep Higuchi's historic ID so ties, logs and unfinished collaborations survive.
add('macro','mAssoc2','樋口 幸太',postdoc,'助教','男性',11,'シャツ');
add('macro','mAsst','門田 健介','助教','助教','男性',1,'白衣');
add('macro','mAsst2','泉 仁美','助教','助教','女性',7,'白衣');
add('macro','mAssoc','清水 美緒','准教授','准教授','女性',2,'テーラードジャケット');
add('macro','macroProf','南 亮一','教授','教授','男性',6,'テーラードジャケット');
add('beam','beamA','星野 佳奈',B,'M1','女性',7);
add('beam','beamB','河北 夏樹','',B,'男性',8);
add('beam','beamM','鏡 直人','M2',company,'男性',3);
add('beam','beamD','晴海 凛','D2','D3','女性',4);
add('beam','beamPD','進藤 真帆',postdoc,postdoc,'女性',14,'カーディガン');
add('beam','beamProf','千葉 優子','教授','教授','女性',0,'白衣');
// The incoming M1 never overlapped with the previous spring's graduates.
// They meet at the lab visit or the flea market, never as current members.
add('macro','macroAlum','望月 直哉',company,company,'男性',10,'シャツ');
add('beam','beamAlum','小野 健太',company,company,'男性',7,'シャツ');
add('theory','theoryProf','柏木 理一','教授','教授','男性',5,'テーラードジャケット');
add('theory','thAssist','小宮 咲','助教','助教','女性',2);
add('theory','thM','高瀬 千尋','M2',company,'女性',7);
add('theory','thD','遠山 拓海','D1','D2','男性',8);
add('theory','thAlum','三上 博',company,company,'男性',3);
cohort('theory','tA','*広瀬 彩、山内 悠',B,'M1',1);
cohort('theory','tB','荻野 守、*市川 友','',B,5);
const graduateVisitors={
  theory:['thAlum','thM'],
  home:['kei','tsumugi'],macro:['macroAlum','mD2'],beam:['beamAlum','beamM']
};
function visitingAlum(s,year=s.m.y){
  return graduateVisitors[s.m.lab][year-1];
}
const grades={
  mio:['M2','D1'],tsumugi:['M2','会社員'],kei:['会社員','会社員'],ritsu:['D1','D2'],
  haru:['D2','D3'],chihiro:[company,company],rin:['M1','M2'],sora:['M1','M2'],jun:['M1','M2'],
  nagi:['M1','M2'],prof:['教授','教授'],azusa:['助教','助教']
};
// Successive cohorts have permanent identifiers. A person met in April
// retains their portrait, advice and bonds when their grade changes.
const intakes={
  theory:['*佐藤 琴、川原 直','杉本 大、*平田 蘭','*島田 唯、長田 周','河野 宗、*瀧本 陽','*上田 史、小野 誠'],
  home:['*岡本 光、河合 優、*橋本 柚','宮田 航、*長谷 佳穂、小山 直','*川村 芽衣、西村 玲央、松田 諒','*永田 梨沙、岡野 晃、*安井 晴','片山 啓、*福永 由佳、*安藤 楓'],
  macro:['桐谷 涼、*黒木 響、*小池 千尋、木村 光太、原 結人、*石原 風花','*井上 彩、渡辺 夏生、柏木 遼、*有本 紬、*川島 唯、倉本 智','岡崎 智樹、*杉山 真、近藤 凌、*古田 明音、柴山 響、*松井 葵','*新井 麻衣、尾崎 惇、渡部 俊、*松下 茉莉、山内 裕介、*田辺 茜','久保 拓未、田中 大地、*菊田 光、*高山 和、*平岡 愛美、青木 広'],
  beam:['*石井 海','若林 純','*西田 紗希','吉田 徹','*村瀬 美月']
};
for(const [lab,cohorts] of Object.entries(intakes))cohorts.forEach((row,n)=>{
  row.split('、').forEach((v,i)=>{
    const id=lab+'Y'+(n+3)+'s'+i;
    add(lab,id,v.replace('*',''),'','',v.startsWith('*')?'女性':'男性',i+3*n+2);
    book[id].intake=n+3;book[id].seat=i;
  });
});
// Paths are fixed by character and cohort. Looking at a profile, loading
// a save or reading an old conversation never rerolls anyone's career.
const researchCareers=new Set(['haru','mio','rin','nagi','maeno','mE0','mD1','mA1','beamA']);
const isAlumnus=year=>[company,academic,'卒業生'].includes(year);
const track=[B,'M1','M2','D1','D2','D3'];
function doctoralPath(id,r){
  if(!r||r.b==='M2')return !['jun','sora','mC1'].includes(id);
  const intake=r.intake??(r.a===B?1:2);
  const seat=r.seat??(Number(id.slice(-1))||0);
  // Preserve the two named student hosts and the D1 mentoring story.
  // For new intakes, alternate one/two of three at home, two of four
  // at macro, and one person every other year in the single-seat lab.
  if(r.lab==='beam')return intake<=2||intake%2===1;
  if(r.lab==='macro')return seat<2;
  return seat===0||seat===1&&intake>=3&&intake%2===0;
}
function gradeAt(id,y){
  if(id==='beamPD'&&y>=4)return '助教';
  const r=book[id];
  if(y<=2)return r?(y===1?r.a:r.b):grades[id]?.[y-1];
  const next=r?.b||grades[id]?.[1];
  let age;
  if(r?.intake||next===B){
    age=y-(r?.intake||2);
    if(age<0)return '';
    const seat=r.seat??Number(id.slice(-1));
    if(age>0&&r.lab==='macro'&&seat>=4)return '卒業生';
  }else{
    if(!track.includes(next))return next;
    age=track.indexOf(next)+y-2;
  }
  if(age>2&&!doctoralPath(id,r))return company;
  return track[age]||(researchCareers.has(id)?academic:company);
}
const movedPostdoc=(id,year)=>book[id]?.a===postdoc&&year==='助教';
function affiliation(id,y,year,lab){
  if(movedPostdoc(id,year))return {lab:'',formerLab:lab};
  if(!isAlumnus(year))return {lab};
  if(year==='卒業生')return {lab:''};
  let last=y-1;
  while(last>0&&isAlumnus(gradeAt(id,last)))last--;
  const finalYear=last?gradeAt(id,last):Campus.roster.find(p=>p.id===id)?.year;
  return {lab:'',formerLab:lab,degree:finalYear==='D3'?'博士':'修士'};
}
// The log must use the rank at the time the conversation took place.
const bySpeaker=new Map(Object.entries(book).map(([id,p])=>[p.name,id]));
// A recorded conversation outlives both the speaker's lab membership and
// the save slot. Resolve the permanent cast, independently of today's roster.
function speakerLook(name,actor){
  const id=actor||bySpeaker.get(name)||Campus.roster.find(p=>p.name===name)?.id||
    Campus.contacts.find(p=>p.name===name)?.id||Campus.managers.find(p=>p.name===name)?.id;
  if(!id)return;
  return book[id]?.look?{...book[id].look}:Art.person(null,id);
}
function speakerYear(s,name,y,actor){
  const id=actor || Campus.speakerId(s,name) || bySpeaker.get(name);
  return id==='self'?MX.grade(y):gradeAt(id,y);
}
function host(s){
  if(s.m.lab==='theory')return s.m.y<=3?'thD':s.m.y<=5?'nagi':s.m.y===6?'tA0':'tB0';
  const m=s.m;
  if(m.y<3)return m.lab==='home'?'rin':m.lab==='macro'?'sora':'beamD';
  if(m.lab==='home'&&m.y<=5)return 'rin';
  const pair={home:['hA0','hB0'],macro:['mA0','mB0'],beam:['beamA','beamB']}[m.lab];
  return pair[m.y===7?1:0];
}
function otherHost(s,guest){
  const lead=host(s);
  if(lead!==guest)return lead;
  return members(s).find(p=>p.id!==guest&&(p.year===B||/^[MD]/.test(p.year)))?.id||'prof';
}
function person(s,id) {
  const m=s.m;
  if(id==='prof'&&m.lab!=='home') id=m.lab+'Prof';
  if(id==='homeProf') id='prof';
  if(id==='量子ビーム研の先輩')id='beamD';
  if(id==='me'||id==='self')return {...s.player,id:'self',year:m.y>2?'D'+(m.y-2):'M'+m.y,lab:m.lab,look:{...s.player,id:'self'}};
  const rec=book[id];
  if(rec){
    if(id==='maeno'&&m.lab==='home')return null;
    const year=gradeAt(id,m.y);
    if(!year)return null;
    return {...rec.look,id,name:rec.name,year,...affiliation(id,m.y,year,rec.lab),look:{...rec.look}};
  }
  const old=Art.person(s,id);
  if(!old)return null;
  const year=gradeAt(id,m.y)||old.place||old.role||old.year||'友人';
  const lab=id==='sora'?'macro':id==='nagi'?'theory':grades[id]?'home':'';
  const place=affiliation(id,m.y,year,lab);
  return {...old,year,...place,look:{...old,year,lab:place.lab}};
}
// Profiles are projections, like Campus.profile. They never advance the game
// RNG or write back to the shared roster, even when a save is open mid-scene.
const interests={
  macroPD:'exp',mAssoc2:'read',beamPD:'analysis',
  rin:'analysis',sora:'exp',jun:'talk',nagi:'read',maeno:'read',beamD:'analysis',
  mio:'exp',ritsu:'exp',tsumugi:'read',haru:'talk',azusa:'exp',prof:'read',mE0:'exp',
  ito:'選書力',yu:'調理力',shiori:'指導力',gaku:'観察力'
};
// Only undergraduates retain the two-term entrance-exam / thesis track.
// At matriculation the four familiar classmates keep their individual B4
// results, including every extra seminar point, plus a one-time adjustment.
const undergraduate=[15,8,7,6,8];
const training={
  spring:[30,5,4,6,4],fall:[4,22,20,15,18],
  faculty:[2,3,3,3,3],outside:[8,9,7]
};
const admission={
  rin:[10,20,23,35,34],sora:[10,43,26,29,29],
  jun:[5,20,28,34,37],nagi:[6,25,23,37,26]
};
// A stable personal offset and a permutation of five strengths. No draws
// from the event RNG, and no reroll when viewing a profile or advancing a year.
function aptitudes(code,keys,focus){
  const draw=()=>((code=(Math.imul(code,1664525)+1013904223)>>>0)/4294967296);
  const rest=keys.filter(k=>k!==focus);
  for(let i=rest.length-1;i>0;i--){
    const j=Math.floor(draw()*(i+1));
    [rest[i],rest[j]]=[rest[j],rest[i]];
  }
  const bias=(draw()-.5)*1.2;
  return Object.fromEntries([...rest,focus].map((key,i)=>[key,bias+[-1.25,-.55,-.1,.5,1.4][i]]));
}
const studies={
  study:['ゼミで出た問題を解き直している','後輩の質問をきっかけに教科書を読み直している'],
  exp:['測定前の手順を写真に残している','装置の調整を隣の席の人と練習している'],
  analysis:['解析の途中式をノートにまとめている','別の方法でも同じ結果が出るか確かめている'],
  read:['気になる論文の引用先をたどっている','論文ごとの条件を表にまとめている'],
  talk:['発表の最初の一枚を描き直している','質疑で使えそうな図を選んでいる']
};
function activity(s,p,focus){
  const m=s.m,t=m.social,id=p.id;
  if(id==='beamPD'){
    if(p.year==='助教')return m.y===4&&m.month>=4&&m.month<7?'新しい研究室で学生と初めてのビームタイムを計画中':'研究室の学生とバンド分散の図を見ながら次の測定を相談中';
    if(t.beamTransfer)return '春の異動に向けて、次の担当者と解析ノートを読み合わせている';
    return m.month>=4&&m.month<=9?'測定角度と結晶方位を照らし合わせている':'フェルミ面の図をもとに次の測定方向を検討中';
  }
  if(id==='mAssoc2'){
    if(p.year==='助教')return m.y===2&&m.month>=4&&m.month<=6?'新しい研究室で、学生と初めての輪読の準備中':'研究室の学生と先行研究の実験条件を比較中';
    return t.macroTransfer?'次の担当者に、参考文献を整理したファイルを引き継いでいる':'磁化の測定条件を論文ごとに付箋に書き出している';
  }
  if(id==='macroPD')return m.month>=4&&m.month<=9?'端子を付ける前の試料を顕微鏡で撮影中':'ひずみを戻したときの磁化を調べている';
  if(visitors.includes(id))return ({
    ito:'手書きの推薦文で本を紹介している',yu:'新しい豆でコーヒーを試し淹れしている',
    shiori:'同じ問題を二通りに解く授業を準備中',gaku:'季節ごとに鴨川の写真を並べている'
  })[id];
  if(p.degree){
    if(p.formerLab==='theory')return p.year===academic?
      '新しい研究室で、学生の頃に使った模型に別の相互作用を加えている':
      '学生時代に書いた計算コードを参考に、職場のデータ解析を自動化している';
    const personal={
      chihiro:'開発部の後輩に、博論に載せなかった図を見せながら測定の失敗談を話している',
      haru:'大学で研究を続けながら、今年も4回生と一緒に論文を読んでいる',
      kei:'会社の若手を集めて、測定データの解析勉強会を開いている',
      ritsu:'企業の研究所で、微弱な信号を拾うために測定条件を詰めている',
      mio:'研究会で知り合った他大学のチームと、新しい試料の測定を計画中',
      tsumugi:'試作した部品の表面を、顕微鏡の写真とスケッチで記録している',
      sora:'工場の試作品を比べ、条件の違いを記録している',
      jun:'社内発表の持ち時間に収まるよう、スライドを絞り込んでいる'
    };
    if(personal[id])return personal[id];
    const updates=p.year===academic?[
      '新しい研究室で、共同実験の計画を立てている','国際会議で受けた質問をきっかけに追加解析を進めている',
      '次の研究費の申請に向けて、予備実験の結果をまとめている','学生と一緒に、研究会で発表する図を選んでいる'
    ]:[
      '開発チームで、試作品ごとのデータのばらつきを調べている','学生時代に書いた解析コードを参考に、検査作業を自動化している',
      '新製品の評価試験に向けて、測定手順を見直している','社内報告会に向けて、専門の違う同僚と発表練習をしている'
    ];
    return updates[(id.charCodeAt(id.length-1)+Math.floor((m.w-1)/13))%updates.length];
  }
  if(t.chair?.first===id&&t.chair.echo)return '4回生と二人で実験記録を見比べている';
  if(t.chair?.first===id&&t.chair.found)return '実験ノートに自分で考えた確認欄を作っている';
  if(t.mentored[id])return p.year==='M1'?'教わった手順を引き継ぎノートに整理中':
    t.mentored[id]>1?'共同研究の図を見返している':'一緒に確かめたことをノートに記録中';
  if(t.reports[id])return latest(m,id);
  if(p.year===B&&m.taYears?.[m.y]?.student===id&&m.month>=4&&m.month<=6)
    return m.month<6?'前期の輪読で、二つの論文の測定条件を読み比べている':'7月の論文紹介に向けて発表を練習中';
  if(p.year===B)return m.month>=4&&m.month<=8?'院試に向けて演習中':
    m.month<4?'卒研の図を整理している':p.lab==='theory'?'先輩の計算ノートを参考に式を導き直している':'先輩の実験ノートを参考に測定を練習中';
  if(p.year==='M2'&&[12,1,2].includes(m.month))return '修論の図と説明を見直している';
  if(!/^[MD]/.test(p.year))return m.month>9||m.month<4?'学生と発表資料を検討中':'研究の進め方を学生と相談中';
  if(p.lab==='theory'&&focus==='exp')return m.month>=4&&m.month<=9?'手計算の答えと数値解を照らし合わせている':'格子を大きくしても同じ結果が出るか検証中';
  return studies[focus][m.month>=4&&m.month<=9?0:1];
}
function profile(s,id){
  const m=s.m,t=m?.social;
  if(!t)return null;
  const who=person(s,id);
  if(!who||who.year==='卒業生')return null;
  id=who.id;
  const outside=visitors.includes(id),newcomer=book[id];
  const former=(outside?Campus.contacts:Campus.roster).find(a=>a.id===id);
  if(!former&&!newcomer)return null;
  const years=Array.from({length:m.y},(_,i)=>gradeAt(id,i+1));
  const grade=years.find(Boolean);
  const keys=outside?Object.keys(former.stats):Object.keys(G.names);
  const elapsed=Math.min(m.y*52,Math.max(0,m.w-1+Number(!!m.done)));
  // Skills earned before an introduction belong to the starting profile,
  // not to the green gains shown in the friends list. Stored campus weeks
  // begin at B4 week 0, whereas graduate weeks start at M1 week 1.
  const metWeek=outside?(s.flags['firstMeeting_'+id]?.week??0)-51:id==='maeno'?t.maenoWeek:
    newcomer?.a===company?t.met[id]:0;
  const prior=Math.min(elapsed,Math.max(0,(metWeek||1)-1));
  const late=grade===B&&newcomer?.lab!=='macro'&&m.taYears?.[newcomer?.intake]?.student!==id;
  const firstTerm=MX.at(1,10,1)-1;
  // Keep individual seminar points separate from the annual growth curve:
  // they neither multiply each April nor disappear when a role changes.
  const inherited=former&&Campus.profile({week:52,cohortSeed:s.cohortSeed},former).stats;
  let code=s.cohortSeed||0;
  for(const c of id)code=Math.imul(code^c.charCodeAt(0),16777619)>>>0;
  const focus=interests[id]||keys[code%keys.length];
  const initial={},stats={},gains={};
  const {level,position,annual}=Campus.career;
  const strengths=outside?{}:aptitudes(code,keys,focus);
  keys.forEach((key,i)=>{
    code=(Math.imul(code,1664525)+1013904223)>>>0;
    const factor=.9+.2*code/4294967296;
    const offset=(code&65535)/65536;
    const progress=n=>Math.floor(n*factor*(focus===key?1.2:1)+offset);
    const start=late?training.spring[i]:0;
    let base=inherited?.[key];
    let aptitude=strengths[key];
    if(outside){
      const value=w=>base+progress(training.outside[i]*w/52);
      initial[key]=value(prior);
      gains[key]=value(elapsed)-initial[key];
      return;
    }
    if(admission[id]){
      base+=admission[id][i];
      // A theory student keeps a smaller experimental component, even at D3.
      const positionAtEntry=position('M1',base);
      aptitude=Math.max(key===focus?1.4:-2.5,Math.min(2.5,positionAtEntry));
    }else if(former&&track.includes(grade)){
      aptitude=position(grade,base);
    }else if(grade===B){
      base=undergraduate[i]+start+code%7-3+(key===focus?4:0);
    }else if(!former){
      // The two new company employees have just completed their M2 year.
      base=level(grade===company?'D1':grade,aptitude);
    }
    // Integrate from the person's own entry year. Crossing a rank never
    // replaces interaction bonuses, which are accumulated separately below.
    function valueAt(w){
      let value=base,other=0;
      for(let j=0;j<years.length&&j*52<=w;j++){
        const rank=years[j],weeks=Math.min(52,w-j*52);
        if(!rank)continue;
        if(rank===B){
          const spring=late?0:training.spring[i]*Math.min(weeks/firstTerm,1);
          value+=progress(spring+training.fall[i]*Math.max(0,weeks-firstTerm)/(52-firstTerm));
        }else if(track.includes(rank)){
          if(years[j-1]===B)value=Math.max(value,level('M1',aptitude));
          value+=Math.floor(annual(rank,aptitude)*weeks/52+offset);
        }else{
          if(rank!==years[j-1]&&(rank===academic||years[j-1]===postdoc&&rank==='助教')){
            value=Math.max(value,level(rank===academic?postdoc:rank,aptitude));
          }
          other+=training.faculty[i]*weeks/52;
        }
      }
      return value+progress(other);
    }
    const atMeeting=valueAt(prior);
    initial[key]=atMeeting+(former?s.seminarGains?.[id]?.[key]||0:0);
    gains[key]=valueAt(elapsed)-atMeeting;
  });
  const add=(key,n)=>{gains[key]+=n};
  if(outside){
    add(focus,Math.min(6,t.dates[id]||0));
  }else{
    const chats=(t.chat[id]||0)+(t.followUps?.[id]??Number(!!t.requests[id]));
    add(focus,Math.min(6,chats));
    if(id==='nagi')add('analysis',Math.min(4,t.theoryVisits||0));
    if(id==='sora'&&t.sample){add('exp',2);add('analysis',t.sample-1);}
    // Both milestones are automatic by the end of M2. D1 clears old news,
    // including in earlier saves, but it doesn't undo the skills they earned.
    if(id==='jun'&&(m.y>2||t.reports.jun))add('talk',m.y<=2&&t.reports.jun==='学会の前日練習'?1:3);
    if(id==='rin'&&(m.y>2||t.reports.rin)){
      add('read',2);if(m.y>2||t.reports.rin!=='初投稿')add('analysis',2);
    }
    // Track which advice the player gave. For older saves only the number
    // of mentoring sessions is known, so count unclassified sessions once.
    if(t.chair?.first===id){
      if(t.chair.found)add('analysis',2);
      if(t.chair.echo)add('talk',2);
    }
    const lessons=t.lessons?.[id]||{};
    const old=Math.max(0,(t.mentored[id]||0)-Object.values(lessons).reduce((a,b)=>a+b,0));
    add('exp',Math.min(8,old+2*(lessons.show||0)));
    add('analysis',Math.min(8,2*(lessons.solve||0)));
    add('read',Math.min(8,2*(lessons.read||0)));
    for(const [key,n] of Object.entries(t.teamGains?.[id]||{}))add(key,n);
    for(const [key,n] of Object.entries(globalThis.Doctor?.labGains?.(s,id)||{}))add(key,n);
    const papers=(m.papers||[]).filter(p=>!p.first&&p.status==='published'&&
      (p.who===id||id==='beamD'&&p.who==='量子ビーム研の先輩'));
    add('read',Math.min(4,papers.length));
  }
  for(const key of keys)stats[key]=initial[key]+gains[key];
  return {initial,stats,gains,focus,update:activity(s,who,focus)};
}
function friends(s){
  const m=s.m;
  const known=new Set(['rin','jun','sora','nagi',...(m.social.metMaeno?['maeno']:[]),
    ...visitors.filter(id=>Campus.hasMet(s,id)||m.partner===id)]);
  // The undergraduate cohort remains acquainted even after a lab change.
  // Later cohorts only appear if the player actually shared their lab.
  for(const p of Campus.members)known.add(p.id);
  for(const r of Object.values(book)){
    if(r.lab!==m.lab||r.id==='maeno')continue;
    if(r.a===company&&m.social.met[r.id]==null&&!s.bonds[r.id])continue;
    const year=gradeAt(r.id,m.y);
    if(isAlumnus(year)||movedPostdoc(r.id,year))known.add(r.id);
  }
  return [...known].map(id=>person(s,id)).filter(p=>p&&p.lab!==m.lab&&p.year!=='卒業生');
}
function members(s){
  const m=s.m;
  return [...Object.keys(grades).filter(k=>k!=='prof'||m.lab==='home'),...Object.keys(book)]
    .map(id=>person(s,id)).filter(p=>p&&p.lab===m.lab&&!isAlumnus(p.year)
       && (p.year!==B||m.lab==='macro'||m.month>=10||m.month<4));
}
function junior(s) {
  return members(s).find(x=>x.year===B)|| (s.m.y>=2?members(s).find(x=>x.year==='M1'):null);
}
// Keep named story beats tied to their original cohort. The optional
// consultation follows the player's recent work and unfinished discussions.
function consultees(s){
  const {m}=s,t=m.social;
  const firstWeek=m.week===1&&m.month===(m.lab==='macro'?4:10);
  const rank=p=>{
    const n=t.mentored[p.id]||0;
    if(firstWeek&&p.year===B&&!n)return -1;
    if(t.followStudent===p.id)return 0;
    if(n===1)return 1;
    if(!n)return p.year===B?2:3;
    return 4+n;
  };
  // Continue an existing project after the pupil advances to M2 or D1.
  return members(s).filter(p=>p.year===B||m.y>=2&&p.year==='M1'||
    isJunior(s,p.id)&&(t.followStudent===p.id||t.mentored[p.id]))
    .sort((a,b)=>rank(a)-rank(b)||(t.lastLesson?.[a.id]||0)-(t.lastLesson?.[b.id]||0));
}
function isJunior(s,id){
  const year=person(s,id)?.year,rec=book[id];
  return year===B||s.m.y>=2&&year==='M1'||s.m.y>2&&!!(rec?.intake||rec?.a===B||rec?.b===B)&&/^[MD]/.test(year);
}
function init(s){
  const m=s.m;
  s.flags ||= {}; s.items ||= []; s.bonds ||= {};
  m.partner=s.flags.partner||'';
  m.social={
    met: {},dates:{},chat:{},reports:{},mentored:{},requests:{},upcoming:[],metMaeno:false,
    previousTalks:m.talks?.length||0, gap:0
  };
  // The B4 farewell is a meeting, even though it doesn't change any bonds.
  if(m.partner){
    s.flags['met_'+m.partner]=true;
    m.social.met[m.partner]=0;
  }
}
const visitTitle='働き始めた先輩がやって来た';
const reunionTitle='見覚えのある二人';
const suitRemark='堀のスーツ姿、なんか新鮮やな。';
const reunionText=text=>text==='白衣やと分からへんかったけど、'+suitRemark?suitRemark:text;
const reunion='待ち合わせの喫茶店で、スーツ姿の二人が手を振ってる。……あっ、堀と森田や！';
function visitLine(s){
  const {lab,y}=s.m;
  const hello={
    theory:y===1?'この春までここにいた三上です。この黒板、まだ同じ式が残ってる！':'高瀬です。あの計算ノート、今も使ってくれてる？',
    home:'出張帰りに寄ってみたよ。ここの大部屋、懐かしいなあ。',
    macro:y===1?'この春までマクロ量子研にいた望月です。ここ、僕が結晶の写真をずらっと貼ってた机や。':'久しぶり！　あの炉、まだ元気に動いてる？　去年は毎朝、温度を見に来てたなあ。',
    beam:y===1?'この春まで量子ビーム研にいた小野です。出張帰りについここに寄ってしまうんや。':'久しぶり！　ビームタイムの予定、今年もあのカレンダーに書いてるんやね。'
  };
  if(lab==='theory'&&y===2)return hello[lab]+'修論発表の前に、この本の質問を一つずつ練習したんだ。よかったら使ってね。';
  return hello[lab]+(y===1?'会社でも聞かれるねん。「その誤差、どうやって出したん？」って。学生の頃にお世話になったこの本、使ってみて。':'引っ越しの荷物からこれが出てきてね。まだ新品だから、次の実験に使ってよ。');
}
// Old visit rewards have already been applied, even if the player saved
// before the greeting. Keep the original speaker and meet off campus.
function restoreVisits(s){
  const {m}=s,history=s.dialogueLog?.scenes||[],cafeTitle='卒研の先輩と喫茶店で';
  let lastVisit;
  for(const scene of [...history,...m.queue]){
    const line=scene.lines?.[0]||scene;
    if(scene.title===visitTitle&&m.lab!=='home'&&
       (['kei','tsumugi'].includes(scene.actor)||['山川 拓也','沢田 信彦'].includes(line.speaker))){
      scene.title=cafeTitle;
      if(!scene.lines)scene.place='cafe';
      line.text='出張帰りにここで会えてよかった。'+line.text.replace(/^.*?(?=会社でも聞かれるねん|引っ越しの荷物から)/,'');
    }
    if(scene.title===cafeTitle)lastVisit=scene.week??51+m.w;
    if(scene.lines){
      for(const item of scene.lines)item.text=reunionText(item.text);
    }else scene.text=reunionText(scene.text);
    if(scene.title===reunionTitle&&line.text!==reunion){
      line.text=reunion;
      if(scene.lines)line.speaker=s.player.name;
      else Object.assign(scene,{actor:'me',place:'cafe'});
    }
  }
  for(const q of m.queue){
    if(lastVisit===51+m.w&&!q.actor&&/^「(誤差解析の演習ドリル|実験工作の練習セット)」を受け取った/.test(q.text))q.place='cafe';
    if(m.y===4&&m.month===8&&m.week===5&&(q.title===reunionTitle||q.text===suitRemark||
       /^(こっちに出張やって|大学の頃と同じ調子で|卒研の頃と同じ調子で)/.test(q.text))){
      q.place='cafe';q.side=reunionTitle;
    }
  }
}
const restFromMentoring='今週は相談を断って休む';
const theoryCircleEnd='三回かけて最後まで読んだ。余白に書いた近似、どこまで外せるかな。次の計算で試してみよう。';
// Older beam saves may start halfway through a transfer scene. Only the
// opening line has a title. Keep the dialogue archive and past rewards intact.
function restore(s){
  const m=s.m;
  const t=m?.social;
  if(t&&m.doc&&m.y>=3)doctoralNews(m);
  if(m?.lab==='theory')for(const q of m.queue||[]){
    if(q.title==='最後の一段落まで'&&q.text?.includes('次にやってみたい実験のメモ'))q.text=theoryCircleEnd;
  }
  if(m?.action?.id==='social:mentor')for(const q of m.queue||[]){
    const later=q.choices?.find(c=>c.id==='social:later');
    if(later)later.label=restFromMentoring;
    // A save can also be inside the reply, before checkStrain runs.
    if(q.actor==='me'&&q.text?.startsWith('ごめん、今日はちょっと休ませて。'))deferMentoring(m);
  }
  const id=m?.partner;
  // A previous save can be paused on a partner's research update, before
  // choosing an action for that week. Do not replay a date or grant a bonus.
  if(id==='rin'&&t?.met&&t.met[id]!==m.w&&t.reports?.[id]&&m.queue?.some(q=>
    q.actor===id&&q.title===newsScene(s,id,t.reports[id]).title))see(s,id);
  // Old saves tracked every contact in met. Recover an actual date only
  // from the partner's outing scene, never from a message or rehearsal.
  const pendingDate=id&&m.queue?.find(q=>q.title==='ふたりの休日'&&q.actor===id);
  if(pendingDate){
    if(t?.dates?.[id]&&t.lastDate?.[id]==null)(t.lastDate??={})[id]=m.w;
    if(m.y===3&&/^(博士になった記念|博士になっても|博士って聞いて想像)/.test(pendingDate.text))
      pendingDate.text=doctoralDates[id][0];
    const seen=t?.engagement?.talked;
    if(seen?.hearing&&!seen.submitted&&beforeHearing(m.doc?.degree)&&
        (pendingDate.text===rehearsalLines[id]||pendingDate.text?.startsWith('公聴会、お疲れさん。どんな質問'))){
      pendingDate.text=filingLines[id];
      seen.submitted=true;delete seen.hearing;
    }
  }
  if(id&&t?.dates?.[id]&&t.lastDate?.[id]==null){
    const log=s.dialogueLog?.scenes?.findLast(scene=>scene.title==='ふたりの休日'&&
      scene.lines?.[0]?.speaker===person(s,id)?.name&&scene.week>51&&scene.week<=51+m.w);
    if(log)(t.lastDate??={})[id]=log.week-51;
  }
  // Ver.90 did not count the walk after the master's ceremony. Require
  // the actual scene (pending or recorded), not just a completed degree.
  if(id&&t?.met&&m.w>=104&&(t.met[id]??0)<104){
    const walk='修了式の帰り道';
    const met=m.w===104&&m.queue?.some(q=>q.title===walk&&q.actor===id)||
      s.dialogueLog?.scenes?.some(q=>q.week===155&&q.title===walk&&q.lines?.[0]?.speaker===person(s,id)?.name);
    if(met){
      // A warning already issued after graduation must not repeat on load.
      const warned=(t.met[id]??0)+(t.nextWarning||10)-10;
      t.met[id]=104;
      t.gap=sinceContact(m);
      t.nextWarning=Math.max(0,warned-104)+10;
      if(t.gap<t.nextWarning)delete t.pendingDistance;
    }
  }
  if(t?.valentineFrom&&t.valentineYear==null){
    const date=51+MX.at(m.y,2,2);
    if(s.dialogueLog?.scenes?.some(q=>q.week===date&&q.title==='バレンタイン')||
       s.items?.some(a=>a.id?.startsWith('valentine-chocolate')&&a.available===date+1))
      t.valentineYear=m.y;
    else t.valentineFrom='';
  }
  if(m?.lab==='beam'||m?.lab==='macro'){
    // Pending messages and the replay log include the gift notice in the
    // original string. Replace only the old narration; never issue the gift.
    const previous='こっちの大学でも、創立記念日にクッキーがもらえるんや。校章の形、ちょっと食べるのが惜しいな。';
    for(const scene of [...(m.queue||[]),...(s.dialogueLog?.scenes||[])]){
      if(scene.title!=='創立記念日')continue;
      for(const line of [scene,...(scene.lines||[])])
        if(line.text?.startsWith(previous))line.text=anniversary[m.lab]+line.text.slice(previous.length);
    }
  }
  if(m?.queue){
    // Ver.87 kept these unanswered scenes with an empty body. Repair in
    // place so loading never queues a second greeting or spends a week.
    if(m.lab==='theory')for(const q of m.queue){
      if(!q.text&&q.title==='10月の大部屋'&&m.y===1)q.text=theoryArrival;
      if(q.actor==='jun'&&q.title?.endsWith('　内定')&&q.text)
        q.text=q.text.replace('計算が収束せんかった日の話','装置が動かんかった日の話');
      if(!q.text&&q.title==='理論研　新年度の顔合わせ')Object.assign(q,{actor:'nagi',text:theoryWelcome});
      for(const c of q.choices||[]){
        if(c.id==='social:faculty'&&q.title==='研究室での一週間')c.desc=theoryAdvice;
        if(c.id==='social:wish:exp')c.label=theoryWish;
      }
    }
    restoreVisits(s);
    // A publication can be celebrated later, including after a trip.
    for(const scene of [...m.queue,...(m.returnParty||[]),...(s.dialogueLog?.scenes||[])]){
      if(scene.title!=='論文ケーキ')continue;
      for(const line of [scene,...(scene.lines||[])])
        if(line.text?.includes('筆頭論文'))line.text=line.text.replace(/筆頭論文、(?:今日|これ)で/,'筆頭論文、今回で').replace(/(?:今日|これ)で筆頭論文が/,'今回で筆頭論文が');
    }
    if(id&&here(s,id)&&t){
      const quiz=recreations.find(r=>r.key==='quiz'),name=label(s,id);
      for(const scene of [...m.queue,...(s.dialogueLog?.scenes||[])]){
        if(scene.title==='研究室レク　'+quiz.name)for(const line of [scene,...(scene.lines||[])])
          if(line.text===quiz.rounds[0].reply)line.text=quiz.rounds[0].localReply;
        // The old teammate route named the partner but did not mark the date.
        // Require a recorded relationship at that time. Never replay rewards.
        if(scene.title!==name+'とペアに'||!(scene.actor===id||scene.lines?.[0]?.speaker===name))continue;
        const w=m.queue.includes(scene)?m.w:scene.week-51,d=MX.cal[w];
        if(d?.week===1&&(d.month===6||d.month===11)&&w<=m.w&&
          s.flags?.partnerSince>0&&s.flags.partnerSince<51+w&&w>(t.recreationDateWeek||0)){
          t.recreationDate=true;t.recreationDateWeek=w;
        }
      }
    }
    // Don't replay an obsolete October aside or its follow-up on resume.
    if(m.lab==='macro'&&m.month===10&&m.week===1)
      m.queue=m.queue.filter(q=>q.title!=='10月の大部屋'&&
        !(m.y===1&&q.actor==='me'&&q.text?.startsWith('自分も最初は、先輩に「ちょっといいですか」')));
    // Move a pre-Ver.63 invitation behind the upcoming action selection.
    // New invitations already hold a validated choice and resume as-is.
    const oldInvite=q=>!q.beforeAction&&q.choices?.some(c=>c.id==='social:hangout');
    if(m.stage==='plan'&&m.queue.some(oldInvite)){
      m.queue=m.queue.filter(q=>!oldInvite(q));
      if(t?.invitedYear===m.y)delete t.invitedYear;
      if(t&&!secondWeek(m))t.hangoutWeek=m.w;
    }
    reconcileProposal(s);
    // Older saves could prewrite the classmate's news before the player made a choice.
    for(const q of m.queue){
      // An old faculty picker could still offer Higuchi's former desk.
      if(m.lab==='macro'&&q.choices){
        if(q.choices.some(c=>/^social:(consult|joint):mAssoc2$/.test(c.id))){
          q.title='先生の机へ';q.text='誰のところへ相談に行こう。';
          q.choices=members(s).filter(staff).map(p=>choice('teacher:'+p.id,p.name+'　'+p.year,facultyAdvice(p.id)[2]));
          q.choices.push(choice('plans','戻る'));
        }else if(q.choices.some(c=>c.id==='social:teacher:mAssoc2'))
          q.choices=q.choices.filter(c=>c.id!=='social:teacher:mAssoc2');
        // A postponed choice can also be held by the M1/M2 hangout prompt.
        if(/^social:(consult|joint):mAssoc2$/.test(q.beforeAction?.item?.id)){
          q.beforeAction.item=choice('faculty','先生に相談する');
          const back=q.choices.find(c=>c.id==='social:stay');
          if(back)back.desc='先生を選び直す';
        }
        const pair=q.choices.find(c=>c.id==='social:teammate:mAssoc2');
        if(pair){
          if(m.y===1)pair.label=person(s,'mAssoc2').name+'　'+postdoc;
          else q.choices=q.choices.filter(c=>c!==pair);
        }
      }
      // Pre-74 saves could pause at the invitation or any pair selection
      // page. Keep the roster page, and never replay an answered event.
      if(!q.recreation&&q.place==='bowling'&&q.choices){
        if(q.choices.some(c=>c.id==='social:bowl'))Object.assign(q,recreationInvite(s));
        else if(q.choices.some(c=>c.id?.startsWith('social:teammate:'))){
          const r=recreation(m);
          Object.assign(q,{text:'誰とペアを組もうかな。',place:r.place,title:r.name+'　ペア決め',recreation:r.key});
        }
      }
      if(q.recreation&&q.choices?.some(c=>c.id==='social:bowl')){
        const pass=q.choices.find(c=>c.id==='social:pass');
        if(pass&&!pass.config)Object.assign(pass,leaveRecreation());
      }
      if(q.recreation==='rally'&&q.text?.startsWith('お題は「水の中の空」。制限時間、')&&q.choices?.some(c=>c.id==='social:bowl'))
        q.text=recreationInvite(s).text;
      // Older saves wrote this scene before the facility invitation was answered.
      if(m.lab==='beam'&&q.title==='ビームタイムの準備の合間に'){
        q.title='学園祭から届いた動画';q.place='festival';
      }
      // A save can be waiting on the message itself during the second shift.
      if(atBeamline(m)&&/^講義棟で立ち話　/.test(q.title))
        Object.assign(q,newsScene(s,q.actor,q.title.split('　')[1]));
      // Preserve the exact recorded reply, including greetings after a late decision.
      if(q.actor==='rin'&&q.title?.endsWith('　進学の決意')&&m.career?.route){
        const log=q===m.queue[0]?s.dialogueLog?.scenes:null;
        const recorded=entry=>entry?.week===51+m.w&&entry.title===q.title&&entry.lines?.length===1&&
          !entry.reply&&!entry.changes?.length&&entry.lines[0]?.speaker===label(s,'rin')?
          entry.lines[0].text:null;
        const last=recorded(log?.at(-1)), late=m.w>MX.at(2,9,4);
        if(!q.text)q.text=last||(late?careerGreeting:'')+careerLine(m);
        else if(late&&last===careerGreeting+q.text)q.text=last;
        else if(late&&last===q.text&&recorded(log?.at(-2))===careerGreeting+q.text){
          // Only the adjacent duplicate created by the old loader, at the open scene.
          q.text=careerGreeting+q.text;
          log.pop();
        }else if(!(m.storyRevision>=7)&&!t?.careerShared&&!last&&!q.text.startsWith(careerGreeting)&&
          !q.text.startsWith('うちも博士に進むことにした！　')&&!q.text.startsWith('就職先、決めたんやね。')&&
          !q.text.startsWith('うちは博士に進むことにした。')){
          // A legacy line could be queued before the player decided.
          q.text=(late?careerGreeting:'')+careerLine(m);
        }
      }
      if(q.actor==='jun'&&q.text?.includes('大会で負けた話と実験の失敗'))q.text=highlights['内定'];
      // A prior save can be paused after an obsolete follow-up was selected.
      // Keep the original action, dialogue history, and rewards intact.
      const stale=careerTopics[q.actor];
      if(m.y>=3&&stale&&q.title==='この前の話の続き'&&q.text===highlights[stale]){
        const key=t.reports[q.actor];
        q.text=highlights[key]||docChats[q.actor][0];
        if(key)t.requests[q.actor]=key;
      }
      if(q.actor==='yu'&&q.choices?.some(c=>c.id==='social:date:yu'))q.text=Campus.yuConfession(s);
      if(q.actor==='beamM'&&q.title==='量子ビーム研　新年度の顔合わせ')
        q.text=q.text.replace('4月は先生も入れて4人','こちらがポスドクの進藤さん。4月は先生も入れて5人');
    }
    if(m.y===2&&m.month===9&&m.week===4&&!m.career?.route&&m.queue.some(q=>q.choices?.some(c=>c.id==='life:finish:phd'))){
      m.queue=m.queue.filter(q=>!(q.actor==='rin'&&q.title?.endsWith('　進学の決意')));
    }
  }
  if(m?.lab!=='beam')return false;
  const pending=!!m.social?.shiftSwap;
  if(pending)delete m.social.shiftSwap;
  const queue=m.queue.filter(q=>q.title
    ? !['当番表の空白','机の上の当番表','先週のお返し'].includes(q.title)
    : !/^(先輩と二人で無事に終えた。帰り道、休んだ当番の子|先輩と一緒に代わりの当番を務めた|「もう一人、来てくれたよ。来週のぶん|何とかなった……。来週の予定に書き込んで)/.test(q.text));
  if(queue.length===m.queue.length)return pending;
  m.queue=queue;
  return true;
}
function see(s,id){
  if(!id)return;
  const t=s.m.social;
  t.met[id]=s.m.w;
  if(visitors.includes(id))s.flags['met_'+id]=true;
  if(s.m.partner===id){t.gap=0;t.nextWarning=10;delete t.pendingDistance;}
}
function sinceContact(m){
  const last=m.social.met[m.partner]??0;
  // Recovery takes calendar time but offers no chance to get in touch.
  // Keep the date itself intact for other events and the relationship log.
  const paused=(m.timeline||[]).filter(a=>a.id==='base:recovery'&&a.w>last&&a.w<m.w).length;
  return Math.max(0,m.w-last-paused);
}
// Calls still count towards staying in touch. Only an outing marks a date.
function lastDate(m){
  const w=m.social.lastDate?.[m.partner];
  return w==null?'':m.w===w?'今週はデートした。':'前回のデートから'+(m.w-w)+'週。';
}
function recreationBonds(s,lead,n){
  for(const {id} of members(s))MX.bond(s,id,id===lead?n:1);
}
function gift(s,item){
  s.items.push({id:item,available:s.week+s.m.w});
  return '「'+(Campus.items.find(x=>x.id===item)?.name||'おやつ')+'」を受け取った。';
}
const choice=(id,label,desc='')=>({id:'social:'+id,label,desc});
const here=(s,id)=>person(s,id)?.lab===s.m.lab;
// The theory and beam groups are on the undergraduate campus. Alumni and
// people who have moved on to other jobs no longer hold a desk there.
function sameUniversity(s,id){
  const lab=person(s,id)?.lab;
  return !!lab&&(lab==='macro')===(s.m.lab==='macro');
}
const peerPlace=(s,id)=>here(s,id)?'room':sameUniversity(s,id)?'classroom':'home';
const label=(s,id)=>person(s,id)?.name||'友人';
const fullName=(s,id)=>label(s,id).replace(' ','');
const atBeamline=m=>m.lab==='beam'&&(m.meetings?.facility===m.w||['event:beam1','event:beam2'].includes(m.force?.id));
function newsScene(s,id,key){
  if(atBeamline(s.m))return {place:'lab',title:'施設に届いたメッセージ　'+key};
  const place=peerPlace(s,id);
  return {place,title:(place==='room'?'隣の机から':place==='classroom'?'講義棟で立ち話':'同期からの連絡')+'　'+key};
}
function news(s,id,key,text){
  const t=s.m.social;
  t.reports[id]=key;
  const {place,title}=newsScene(s,id,key);
  // A classmate's direct message or conversation is contact, not an outing.
  const partner=id===s.m.partner,last=t.lastDate?.[id];
  const missDate=partner&&id==='rin'&&last!=null&&s.m.w-last>=10&&sinceContact(s.m)>=10;
  if(partner)see(s,id);
  MX.say(s,id,text,place,title);
  if(missDate)MX.say(s,id,'そういえば、最近ゆっくりデートしてへんね。今度の休み、二人で出かけへん？',place);
}
// Keep campus stories off travel weeks. The one invitation that takes a
// full week is optional, and is offered before choosing the week's action.
const labFriend=m=>({theory:'nagi',home:'rin',macro:'sora',beam:m.y===1?'beamM':'beamA'})[m.lab];
const senior=m=>({theory:'thD',home:'ritsu',macro:'mE0',beam:'beamD'})[m.lab];
// Publication celebrations are a scene, never a weekly action. Use a separate
// sequence so seeing a cake cannot change a review, experiment or award.
function paperCake(s,author,count=0,selected=false,paperIndex=-1){
  const m=s.m,mine=author==='me';
  if(!mine){
    m.cakeRandom??={seed:Math.imul(s.seed^0x51ed270b,0x9e3779b1)>>>0};
    if(MX.roll(m.cakeRandom)>=1/3)return;
  }
  const friend=mine?(m.y>2?host(s):labFriend(m)):author;
  const authorId=mine?'me':person(s,author)?.id;
  const remote=!mine&&!members(s).some(a=>a.id===authorId);
  const guest=mine?friend:'me',again=!!m.cakeHosts?.[author];
  let line,reply;
  if(mine&&count===1){
    const issue=m.papers?.[paperIndex]?.published;
    const when=issue!=null&&m.timeline?.some(a=>a.id==='base:recovery'&&a.w===issue)?'休んでいる間に':'今日';
    line='みなさーん、ちょっといいですか？　'+when+'、初めての筆頭論文が出ました。というわけで……論文ケーキ、買ってきました！';
    reply='おめでとう！　あっ、切るのちょっと待って。論文の１ページ目、印刷してくる。並べて写真撮ろうよ！';
  }else if(mine&&count%2===0){
    line='筆頭論文、今回で'+count+'本目です！　ケーキを買いに行ったら、お店の人に「また論文ですか？」って。';
    reply='もう覚えられてるんや！　おめでとう。お皿、出してくるね。';
  }else if(mine){
    line='お茶にしませんか？　今回で筆頭論文が'+count+'本になりました。いつものお店で、論文ケーキを買ってきました！';
    reply='おめでとう！　今日はこっちでコーヒーいれるよ。主役は一番大きいの取ってね。';
  }else{
    const seen=m.cakeHosts??={};
    seen[author]=true;
    if(remote){
      line=again?'今回も研究室に論文ケーキを買ってきたよ。ほら、写真！　今度はお皿に並べてみた。':'見て、この写真！　うちでは論文が出ると、筆頭が研究室にケーキを買ってくるんよ。今日は自分の番！';
      reply=again?'おめでとう！　論文の横にちゃんとフォークまで並んでる。今度はその場にいたいなあ。':'おめでとう！　論文とケーキ、並べるといい写真になるなあ。';
    }else{
      line=again?'また論文ケーキ、買ってきました！　'+(m.lab==='theory'?'ゼミ中':'実験中')+'の人の分は冷蔵庫に入れておきますね。':'みなさん、ひと休みしませんか？　今日は自分が筆頭なので、論文ケーキを買ってきました。';
      const peer=['rin','sora','nagi'].includes(author)||isJunior(s,author);
      if(peer&&!again)line='論文が出たら、筆頭がみんなにケーキを買ってくるんやって。今日は自分の番やから、いちごのケーキ買ってきたよ。';
      reply=peer?'おめでとう！　じゃあ、お茶いれるね。コーヒーの人、何人いる？':
        again?'おめでとうございます！　'+(m.lab==='theory'?'黒板の前':'実験室')+'のみんなにも声かけてきますね。':'おめでとうございます！　お茶いれますね。コーヒーの人、いますか？';
    }
  }
  if(mine&&(friend==='beamA'||isJunior(s,friend))){
    reply=count===1?'おめでとうございます！　先輩、論文とケーキを並べて写真を撮ってもいいですか？':'先輩、また載ったんですね！　おめでとうございます。お皿、出しますね。';
  }
  if(mine&&selected){
    if(friend==='beamA'||isJunior(s,friend))reply='先輩、おめでとうございます！　あのマークも写るように、ケーキを画面の横に置いていいですか？';
    else reply=count===1?'初めての筆頭で、いきなり編集部のおすすめやん！　おめでとう。今日は一番大きいの取ってな。':
      'おめでとう！　そのマークも一緒に写真に残そうよ。ほら、ケーキ、もうちょい画面に寄せて！';
  }
  if(!mine&&remote&&isAlumnus(person(s,author)?.year)){
    line='論文、やっと出たね。離れていても、お祝いはやっぱり論文ケーキで！　写真、そっちにも送るね。';
    reply='おめでとう！　写真を見たら、久しぶりにみんなで食べたくなってきた。';
  }
  if(!mine&&isJunior(s,author)&&!remote){
    line=again?'先輩、今日もお茶だけお願いしていいですか？　ケーキ、買ってきました！':'先輩、論文ケーキ買ってきました！　今日は自分が切り分ける番ですね。';
    reply='おめでとう！　あの図、最初に見せてもらった日を思い出すなあ。お茶いれるね。';
  }
  const facility=atBeamline(m)&&!globalThis.MOverseas?.away(s);
  const place=remote?(facility?'lab':'home'):'room';
  const cake=MX.say(s,author,line,place,'論文ケーキ');
  const party=MX.say(s,guest,reply,place,remote?'届いた写真':'みんなでお祝い');
  cake.cake=party.cake=friend;
  // At the beamline the publication is announced now. The entire party,
  // including a labmate's cake, stays together until the next week on campus.
  if(facility&&!remote){
    cake.text=cake.text.replace('今日、初めての','出張中に、初めての');
    cake.facilityReturn=true;
    (m.returnParty??=[]).push(...m.queue.splice(-2));
  }
  if(!mine)return;
  cake.cakeAction='buy';
  party.cakeAction='share';
  party.cakePartner=m.partner;
  party.cakeNumber=count;
  // Overseas parties are moved into returnParty by the travel calendar.
  if(facility||globalThis.MOverseas?.away(s)){
    if(count===1&&paperIndex>=0)party.firstPaper=paperIndex;
  }else{
    cakeReward(s,cake);
    cakeReward(s,party);
  }
}
function returnCake(s,q){
  s.m.queue.push(q);
  cakeReward(s,q);
  if(q.cakeNumber===1){
    // Pre-150 trips stored the order of the parties but not the paper.
    // The list is in drafting order, so use the earliest publication.
    const published=a=>a?.first&&a.status==='published'&&!a.cakeCelebrated;
    const p=q.firstPaper!=null?s.m.papers[q.firstPaper]:s.m.papers.filter(published)
      .sort((a,b)=>(a.published??a.online)-(b.published??b.online))[0];
    if(published(p))globalThis.MPaper?.offerCopy?.(s,p);
  }
}
function cakeReward(s,q){
  const action=q.cakeAction;
  delete q.cakeAction;
  if(action==='buy'){
    if(s.money<500)q.text+='　足りなかった分、みんなで出してくれてありがとう！';
    MX.sceneReward(s,q,()=>MX.gain(s,'money',-500));
    return;
  }
  if(action!=='share')return;
  MX.sceneReward(s,q,()=>{
    MX.gain(s,'energy',20);
    for(const member of members(s))MX.bond(s,member.id,2);
  });
  for(const change of q.changes)if(change.key.startsWith('bond:'))change.cakeBond=true;
  const partner=q.cakePartner;
  if(!partner||partner!==s.m.partner)return;
  const message={
    ito:'クッキーの本の背表紙、見てみて。きみの論文のタイトル、入れといたんよ。',
    yu:'原稿を直してたとき、よく頼んでたコーヒー、覚えてる？　あれに合うクッキーを焼いてきたよ。',
    shiori:'一番大きな流れ星、見つけた？　きみの分だけ、星のしっぽをうんと長くしてみたよ。',
    rin:'引き出しのいちばん奥に隠しててん。二枚合わせたらハートになるクッキー。ほら、半分こしよ。',
    gaku:'この包み紙、今日の鴨川の写真だよ。開けると、中にお祝いのクッキーが入ってるんだ。'
  }[partner];
  if(!message)return;
  see(s,partner);
  const title=s.m.social.engagement?.id===partner?'婚約者からのお祝い':'恋人からのお祝い';
  const place=partner==='gaku'?'river':'cafe';
  const greeting=q.cakeNumber===1?'初めての筆頭論文、おめでとう！　':'論文掲載、おめでとう！　';
  MX.say(s,partner,greeting+message,place,title);
  const received=MX.say(s,'','',place,'お祝いのクッキー');
  MX.sceneReward(s,received,()=>{received.text=gift(s,'christmas-cookie-'+partner);});
}
// Only the week immediately following the first half is reserved. An
// unfinished manuscript or a paused acquisition can stay open for months.
function secondWeek(m){
  const previous=m.w-1;
  if(m.projects.some(p=>p.pending&&p.nmrStart===previous)||
     m.papers.some(p=>p.accumulating&&p.nmrStart===previous))return true;
  const last=m.timeline?.at(-1);
  if(last?.w!==previous||!last.id)return false;
  const [group,task,index]=last.id.split(':');
  // Older ARPES data still use a two-step analysis.
  const unfinished=d=>d?.cut&&!d.analyzed;
  if(group==='sci'&&task==='analyze'){
    const t=m.projects[m.active];
    return t?.kind==='arpes'&&unfinished(t.data[t.pick]);
  }
  if(group!=='paper')return false;
  const p=task==='plot'?MPaper.revision(m,Number(index)):MPaper.manuscript(m,Number(index));
  if(task==='write')return p?.progress>0&&p.progress<4;
  if(task==='polish')return !!p?.revising;
  return task==='plot'&&p?.kind==='arpes'&&p.revisionData?.some(r=>unfinished(m.projects[index].data[r.data]));
}
function campusStories(s,day){
  const m=s.m,t=m.social,peer=labFriend(m),sen=senior(m);
  if(m.force||m.career.pending!=null)return;
  if(m.y===1&&day===43){
    MX.say(s,'me','朝の七時。今日は一番乗りやろ。……あれ、大部屋の電気、もうついてる。','room','早起きしたつもりが');
    MX.say(s,'prof','おはよう。今ちょうどコーヒーをいれたところ。二杯目やけどね。','room');
    MX.bond(s,m.lab==='home'?'prof':m.lab+'Prof',2);
  }
  if(m.lab!=='beam'&&m.y===1&&day===62){
    MX.say(s,sen,'今日のヘリウムトランスファー、当番の子が熱出したって。代わりに一緒に入ってくれへん？','lab','当番表の空白');
    MX.say(s,'me','先輩と二人で無事に終えた。帰り道、休んだ当番の子から「ありがとう、今度は代わるね」と連絡が来た。まずはお大事に！','lab');
    MX.bond(s,sen,3);MX.gain(s,'exp',1);
  }
  if(m.lab!=='beam'&&m.y===2&&day===62){
    MX.say(s,'me','……待って。今日、ヘリウムの当番、自分やった！　実験室にいる同期に慌てて連絡した。','home','机の上の当番表');
    MX.say(s,peer,'大丈夫、もうひとり来てくれたよ。代わりに来週の当番、お願いできる？','lab');
    MX.say(s,'me','何とかなった……。来週の予定に書き込んで、今度は前の日にも通知が来るようにした。','home');
    MX.bond(s,peer,2);
    t.shiftSwap=true;
  }
  if(m.lab!=='beam'&&t.shiftSwap&&m.y===2&&day===63){
    t.shiftSwap=false;
    MX.say(s,'me','今週はちゃんと覚えてた。代わってもらった当番を終えて、同期に「ありがとう、無事終了！」と送った。','lab','先週のお返し');
    MX.gain(s,'exp',1);
  }
  if(m.y===1&&(day===103||day===112||day===122)&&!t.souvenir){
    t.souvenir=true;
    MX.say(s,sen,'出張のお土産、机に置いといたよ。箱のほうは捨てんといて。試料のケースがぴったり入るねん。','room','お土産の使い道');
    MX.say(s,'me','お菓子を一つ取ったら、空き箱にはもう先輩の名前が書いてあった。'+gift(s,'snack'),'room');
    MX.bond(s,sen,2);
  }
  if(t.invitedYear!==m.y&&(m.y===1?[85,91,94]:[75,82,85]).includes(day)&&!secondWeek(m)){
    t.hangoutWeek=m.w;
  }
}
// A free picker only commits on its last choice. Browsing, toggling figures,
// changing projects and going back must leave the invitation available.
function commitsWeek(id){
  const [group,cmd,opt]=id.split(':');
  if(group==='paper')return cmd==='done';
  if(group==='overlay')return cmd==='save';
  if(group==='event')return cmd==='writeMain'&&(opt==='confirm'||/^\d+$/.test(opt));
  return group==='social'&&['advise','consult','joint','assist','circle'].includes(cmd);
}
function offerHangout(s,item,reply=false){
  const m=s.m,t=m.social;
  if(t?.hangoutWeek!==m.w||m.y>2||t.invitedYear===m.y||m.stage!=='plan'||
     m.done||m.force||m.life?.shopping||m.career.pending!=null||secondWeek(m))return false;
  if(reply&&!commitsWeek(item.id))return false;
  delete t.hangoutWeek;
  t.invitedWeek=m.w;
  t.invitedYear=m.y;
  const q=MX.ask(s,labFriend(m),m.y===1?'ボードゲーム持ち寄ったら、机いっぱいになってさ。今週、毎晩やっても全部は無理かも。最後まで付き合う？':m.lab==='beam'?'先輩、今週の卓球大会、出ませんか？　対戦表を作ってたら、みんなダブルスまでやるって言い出して……。':'今週、みんなで卓球の総当たり戦やるんやって。対戦表、なぜかダブルスまであるけど……出る？',[
    choice('stay','今回は見送る',item.label),
    choice('hangout','みんなと最後まで遊ぶ','今週はみんなと遊んで過ごす')
  ],'room','大部屋からのお誘い');
  // Store data, not a callback, so the exact measurement or picker selection
  // survives the automatic save made while answering this invitation.
  q.beforeAction={item,reply};
  return true;
}
function labNights(s){
  const m=s.m,t=m.social,id=m.action?.id||'',p=m.projects[m.active];
  const beam=id==='event:beam1';
  if(!t.returned&&m.w>=6&&m.w<85&&(beam||(/^sci:(measure|spectrum|fine|t1|mag|resist|repeat)$/.test(id)&&(p.pending||p.data.at(-1)?.w===m.w)))){
    t.returned=true;
    MX.say(s,'me',beam?'宿舎に着いて靴を脱いだところで、さっきの分散が気になりだした。……やっぱり、もう一回見てこよう。':'家に帰って靴を脱いだら、最後に見たグラフが頭に浮かんだ。あそこ、ほんまにあの形やった？　……鞄を持ち直した。','home','ただいま、の五分後');
    MX.say(s,senior(m),beam?'あれ、もう交代の時間？　……ああ、気になって戻ってきたのね。ここ、私も気になってた。':'あれ、さっき「お先に」って言ってなかった？　……わかる。気になるよなあ。','lab');
    MX.say(s,'me','実験ノートを開き直して、気になったところに丸をつけた。今度こそ、お先に失礼します。','lab');
    MX.bond(s,senior(m),2);
    return;
  }
  if(!t.ramen&&m.w>=19&&m.w<86&&/^(sci:|paper:|event:practice|event:seminar|social:help)/.test(id)){
    t.ramen=true;
    MX.ask(s,senior(m),m.lab==='home'?'時計、見てみ。今出たら駅前のラーメン屋、ぎりぎり間に合うで。今日はおごるし、行かへん？':m.lab==='beam'?'まだいたんだ。ちょうどラーメン食べに行こうと思ってたの。一緒にどう？　今日は私のおごり！':'おなか鳴ったの、聞こえた？　……そっちも？　駅前のラーメン屋、閉まる前に行こう。今日はおごるよ。',[
      choice('pass','今日はまっすぐ帰ります'),choice('ramen','ぜひ！　今、片付けます')
    ],'room','最後まで残った二人');
  }
}
// A doctoral offer belongs to a particular spring. Never reuse an offer
// declined at the master's graduation or an expired post after an extension.
function proposalReason(s){
  const m=s.m,d=m.doc,id=m.partner;
  if(!d||m.y<3||m.done||!Campus.romanceCandidates.some(p=>p.id===id)||m.social.engagement||(s.bonds[id]||0)<80)return '';
  if(m.y<=5&&['dc1','dc2'].includes(d.funding?.award))return '学振に通ったときも';
  const job=globalThis.DCareer?.validOffers(s)[0];
  if(!job)return '';
  return job.kind==='pd'?'学振PDの内定をもらったときも':'内定の知らせを受け取ったときも';
}
// A conditional offer can expire later in the same turn. Keep the scene
// and its place in the conversation, but don't offer an impossible answer.
function reconcileProposal(s){
  for(const q of s.m.queue){
    if(!q.choices?.some(c=>c.id?.startsWith('social:propose:'))||proposalReason(s))continue;
    delete q.choices;
    q.text='これからのことは、春からの予定が決まったら、改めて二人で話そう。';
    q.title='今はこのままで';
  }
}
function askProposal(s,again=false){
  const m=s.m,t=m.social,id=m.partner,reason=proposalReason(s);
  if(!reason||(!again&&t.proposalDeferred===id)||t.proposalWeek===m.w)return false;
  const name=Campus.familiarName(id);
  t.proposalWeek=m.w;
  const thought=again?'ずっと考えていた。やっぱり、これからも'+name+'と一緒に暮らしたい。':
    reason+(m.lab==='theory'?'、計算がどうしても合わなくて落ち込んだときも、':'、実験でへこんだときも、')+'真っ先に話したくなるのは'+name+'だ。これからのこと、二人で決めていけたらな。';
  MX.ask(s,'me',thought,[choice('propose:'+id,name+'にプロポーズする'),choice('waitProposal:'+id,'もう少し、二人の時間を重ねたい')],'home','ふたりのこれから');
  return true;
}
const promises={
  ito:['shop','帰りに寄る本屋で、いつも二人ぶんの本を探してる。いつか家に帰ったら、同じ本棚に並んでたらいいな。……結婚してください。',
    '……うん。私も、きみと結婚したい。なあ、本棚はちょっと大きいのにしよ。これから二人で選ぶ本もあるし。',
    'きみの好きな本と私の好きな本、同じ棚に並べたら、これだけ重なるんやね。二冊ずつ、置いとこか。'],
  yu:['cafe','毎朝、二人でコーヒーを飲みたい。寝坊した日は、駅まで一緒に走ってさ。……悠、結婚してください。',
    'うん。僕と結婚してください。……あれ、僕のほうから言おうと思って、ずっと練習してたから。',
    'あの日、緊張してミルクを入れ忘れたの、気づいた？　今日のは大丈夫。ちゃんと二人ぶんあるよ。'],
  shiori:['cafe','いつも帰り道で「今日どうだった？」って聞いてくれるよね。これからは家で、栞の一日の話も聞きたい。結婚してください。',
    'はい。……私ね、帰り道が短く感じる日は、わざとゆっくり歩いてたの。これからは家で続きを話せるんだね。',
    '今日は遠回りして帰ろっか。結婚しても、こうやって二人で歩くのは続けたいな。'],
  rin:['river','帰り道、奏恵と別れるところで、いつももう少し一緒にいたいなって思うんよ。これからは、二人で同じ家に帰ろう。結婚してください。',
    '……うん。うちな、今日もわざとゆっくり歩いてた。これからは家に着いてからも話せるんやね。よろしくお願いします。',
    '台所の引き出し、一つだけうちにくれへん？　何入れるか、もう分かってるやろ。'],
  gaku:['river','この先どこに住んでも、岳とこうやって散歩したい。何年たっても、同じ鳥を見て二人で立ち止まりたい。結婚してください。',
    '……うん、結婚しよう。今日のこと、写真に残したいのに、手、震えてる。二人でシャッター押してくれる？',
    'あの日の写真、ちょっとぶれてるけど、これが好きだな。二人とも、笑いすぎて目が開いてない。']
};
function answerProposal(s,id,accept){
  const m=s.m,t=m.social;
  if(id!==m.partner||t.proposalWeek!==m.w||!proposalReason(s))return;
  if(!accept){
    t.proposalDeferred=id;
    MX.say(s,'me','焦らずに、ちゃんと自分の言葉で伝えられるときにしよう。','home','今はこのままで');
    return;
  }
  delete t.proposalDeferred;
  t.engagement={id,w:m.w};
  const [place,question,reply]=promises[id],name=Campus.familiarName(id);
  see(s,id);MX.bond(s,id,5);
  MX.say(s,'me',question,place,'プロポーズ').promise=id;
  MX.say(s,id,reply,place).promise=id;
  MX.say(s,'me',name+'と婚約した。何度も練習した言葉より、返事を聞いたあとの「ありがとう」のほうが、ずっと声が震えた。',place,'ふたりの約束').promise=id;
  MX.achieve(s,'engaged');
  // The people around the table are still in the lab this year.
  const lead=otherHost(s,id),second=members(s).find(p=>p.id!==lead&&p.id!==id&&(p.year===B||/^[MD]/.test(p.year)));
  MX.say(s,'me',(here(s,id)?'みんな、ちょっといい？　二人から報告があります。':'みんな、ちょっといい？　……実は、')+name+'と婚約しました！','room','大部屋での報告');
  MX.say(s,lead,isJunior(s,lead)?'わあ、おめでとうございます！　先輩、さっきからずっとにこにこしてたの、それだったんですね！':
    'えっ、おめでとう！　今日、何回もこっち見ては黙るし、なんか相談かなって思ってたわ。','room');
  if(second)MX.say(s,second.id,t.recreationDate?'おめでとうございます！　次のレク、お二人で来てくださいね。みんなでお祝いしたいです！':
    'おめでとうございます！　今日はこっちがケーキを買ってくる番ですね。お二人の分、取っておきます！','room');
  if(here(s,id))MX.say(s,id,'みんな、ありがとう！　記念に一枚、撮ってもええ？　うちら真ん中で、みんなも一緒に！','room');
  else MX.say(s,'me','「おめでとう！」の声が大部屋じゅうから飛んできた。みんなで撮った写真を'+name+'に送ったら、すぐに「いい顔してるね」って返ってきた。','room');
}
const helpLines={
  prep:[
    '取り付けたところを一枚撮っておこうか。次に同じ向きで付けるとき、写真があると迷わないよ。',
    '準備の順番、ノートのここに書いてるよ。途中で呼ばれても、どこまで済んだか分かるでしょ。',
    '試料の名前だけじゃなくて、大きさと向きも描いておこう。絵にすると違いがよく分かるよ。'
  ],
  measure:[
    '測定を始めた時刻、ファイルにも残るよ。装置の記録と見比べるときに便利なんだ。',
    '設定した値と実際に出てた値、両方残しておくといいよ。後から聞かれるのは大抵そっちだから。',
    'いつもと違ったところ、覚えてるうちに一緒に書き出そうか。次の測定で確かめられるかも。'
  ],
  analysis:[
    'ここの点だけ、元のデータから手で追ってみようか。途中の計算が合ってるか、すぐ分かるよ。',
    '横軸を広げてみるとどう？　全体を見たときには気づかないこと、案外あるよ。',
    'どこまでが測った値で、どこからが計算で求めた値か、図の横にメモしておくといいよ。'
  ],
  talk:[
    'この一枚で何を覚えて帰ってほしい？　今言ってくれた一言、見出しにしてみようよ。',
    '図を出したら、ひと呼吸置いてみて。初めて見る人が軸を読む時間、意外とかかるんだ。',
    '一枚前の最後に、次の図で答えたい問いを入れてみたらどうかな。話がつながりそうだよ。'
  ]
};
// Match a tip to the figure just shown, including reanalysis of an older
// figure. Keep the rotation independent of the assistance and outcome RNG.
const figureAdvice={
 splitting:[
   '同じ温度のまま磁場を変えたんだね。両端のスペクトルから見比べようか。',
   '一本に見えるところも、二本の間隔が狭くて見分けられないだけかもしれないよ。'
 ],
 current:[
   'プラスとマイナス、同じ大きさの電流で比べてみよう。流していないときの線が目印になるね。',
   '電流で試料が熱くなったら、電流の向きを逆にしたときはどうなると思う？'
 ],
 piezo:[
   '引っ張ったときと縮めたとき、同じ大きさの力で比べてみよう。',
   '力をかける前の磁化はどのくらい？　そこからの変化を温度ごとに比べてみたいね。'
 ],
 split:[
   '二本の間隔を基準周波数で割ってみようか。磁場を変えた図も、同じ目盛りで比べられるよ。',
   '二本を分けて読めない温度は、空けておこう。分裂幅がゼロと決まったわけじゃないからね。',
   '二本の真ん中はどっちに動いてる？　間隔とは別に、中心の位置も追ってみたいな。',
   '同じ温度のスペクトルを横に置こうか。二本に分けた根拠、見せられると強いよ。'
 ],
 spectrum:[
   '縦軸をそろえた図と、ピークの高さをそろえた図、両方見てみよう。裾の違いも気になるな。',
   'この肩、隣の温度のスペクトルでも見える？　一つずつ順番に重ねてみよか。',
   '共鳴線の端まで測れてるかな。面積を比べる前に、左右のすそを見てみよう。',
   '周波数の基準、ノートのどこに書いたっけ。小さなずれを追うときほど気になるんよ。',
   '線の高さだけで信号が減ったとは言えないよ。幅も一緒に見てみよう。'
 ],
 shift:[
   '線が太くなる温度で、中心の読み方を変えたらどうなるかな。そこだけ元の図に戻ってみよ。',
   'ピークの位置と線の重心、どちらで追ったか図の横に書いておこう。',
   '磁場の安定性で説明できるずれはどのくらい？　目盛りの脇に印を付けてみよう。'
 ],
 t1:[
   '待ち時間の短いところ、残差に偏りはない？　そこにもう一つの成分が見えることもあるよ。',
   'いちばん長く待った点、十分に回復してる？　緩和が遅い温度ほど確かめたいね。',
   '回復曲線を一つだけ添えてみよう。どんな信号からこの値を出したか伝わるよ。',
   '縦軸は緩和時間かな、緩和率かな。速くなると上に行くのか、一度声に出してみて。'
 ],
 phase:[
   '相図のこの一点、元の図のどこから読んだ？　両方並べたら説明しやすいよ。',
   '測れなかったところは空けておこう。境界をどこまで引けるかは、そのあとやね。',
   '点の大きさと読み取りの幅、どっちが大きいかな。迷ったところだけでも幅を入れてみて。'
 ],
 resist:[
   '落ち始めとゼロになるところ、同じ温度になるかな。まず一つの曲線で見比べてみよう。',
   '測定電流は同じだった？　低温の差を解釈する前に、そこだけ確認しとこ。',
   '抵抗が下がる前の部分も見せよう。どこから変わったか、初めて見る人にも分かるよ。',
   '試料の形で抵抗の大きさは変わるよね。比べたいのは高さかな、変わる温度かな。'
 ],
 slope:[
   '微分すると細かい揺れも目立つよね。同じ温度で、元の抵抗曲線がどうなってるか見てみよう。',
   '変化率のピークと変化の始まり、両方に印を付けると違いが伝わりそう。'
 ],
 mag:[
   '冷やしたときと温めたときの区別、凡例に入れようか。あとで見返すと助かるよ。',
   '試料ホルダーからの信号はどれくらいだろう。小さな変化ほど背景が気になるね。',
   'かけた磁場と結晶の向き、図の隅に小さな絵で描いてみようか。'
 ],
 ac:[
   '交流磁場の振幅と周波数、図にも残しておこう。同じ条件で測り直せるようにね。',
   '信号が動き始める前の部分を少し広めに見せて。どこで変わったか、一緒に探そう。'
 ],
 edc:[
   '今の角度のすぐ隣の曲線を並べてみよう。山がどう動くか追えそう？',
   '縦軸は光電子の強度やね。温度を変えたら、ピークの幅も変わるかな。'
 ],
 second:[
   '二階微分でくっきり見えた線、元の強度分布のどこを通ってる？',
   '細かいノイズも目立つから、少しずつ角度を変えて同じ線を追ってみよう。'
 ],
 fermi:[
   '測定した3方向をこの面に重ねてみよか。分散と見比べやすくなるよ。',
   'フェルミ準位の周り、どのくらいの幅で強度を足してる？　そこも書き添えておこう。'
 ],
 arpes:[
   '強度が薄いところでも、隣の波数まで続いて見えないかな。色の範囲を変えてみよう。',
   'この切り出し方向、ブリルアンゾーンの絵に描ける？　ほかの人も迷わなくなるよ。',
   '温度でバンドの位置を比べるなら、まずフェルミ準位の基準を見直そう。',
   'ピーク位置をマップに重ねて、どこまで同じバンドとして追えるか見てみようか。',
   'ピークが消えたように見えるところ、偏光を変えたらどうなるやろ。次の出張で確かめたいね。'
 ],
 xrd:[
   'いちばん高いピーク以外も合ってる？　弱いピークの位置が手がかりになることもあるよ。',
   '余分な線を探すなら、縦軸を広げた図も一枚あると見やすいよ。'
 ]
};
function helpText(m,p,kind,n){
 const t=m.social,ref=m.queue.findLast(q=>q.figure?.project===m.active)?.figure;
 const f=ref?p.figs[ref.index]:null,d=f&&p.data[f.data];
 const type=f?.beam44&&f.derived?f.derived:f?.phase?'phase':f?.sweep43?f.sweepKind:/^split/.test(f?.derived)?'split':
   ['knight','linewidth'].includes(f?.derived)?'shift':f?.derived==='slope'?'slope':d?.mode||f?.mode;
 const pool=kind==='analysis'&&figureAdvice[type];
 const key=pool?'figure-'+type:kind,counts=t.adviceCount??={};
 const seen=counts[key]||0;
 counts[key]=seen+1;
 if(pool&&type==='resist'&&seen===0){
   if(p.key==='magnet')return '抵抗の傾きが変わる温度と、磁化の山の位置、比べてみたいね。';
   if(d?.noTransition||d?.outside||d?.tc===null)return 'いちばん低い温度でも、抵抗はどれくらい残ってた？　そこも大事な結果やね。';
 }
 if(pool&&seen<pool.length)return pool[seen];
 if(!pool&&n<helpLines[kind].length)return helpLines[kind][n];
 const short={
   prep:['向き、写真にも残しとこ。','次の人に手順を書いとこうか。','試料名、もう一度確認しよ。'],
   measure:['時刻も残しておこう。','設定値と実測値、合ってる？','いつもと違うところ、あった？'],
   analysis:['この点、元の記録と比べた？','二つの図、目盛りをそろえよう。','単位もそろってるね。','この範囲だけ拡大してみよ。','凡例、ここなら重ならへんよ。','図の横に気づいたことも書いとこ。'],
   talk:['最初の一言、聞かせて。','この図で少し間を取ろう。','後ろの席からも読めるかな？']
 }[kind];
 return short[n%short.length];
}
// Keep B4's G.assist odds and growth bands, but use the current lab roster
// and the member's skills at the time of the action, including previous work.
function researchHelp(s){
  if(s.m.lab==='theory')return;
  const m=s.m,t=m.social,id=m.action?.id,p=m.projects[id?.startsWith('sci:updateSlides:')?+id.split(':')[2]:m.active];
  if(!t||!id||!p||m.stage!=='acting'||m.force||!m.queue.length||t.helpWeek===m.w)return;
  const kind=id==='sci:prep'?'prep':
    /^sci:(measure|spectrum|t1|fine|repeat|mag|resist)$/.test(id)?'measure':
    /^sci:(analyze|improve|derive:[^:]+|phase)$/.test(id)?'analysis':
    /^sci:updateSlides(?::\d+)?$/.test(id)||/^(sci|event|degree):slides$/.test(id)?'talk':'';
  // Failure coaching is a separate promise for the next attempt. A two-part
  // measurement or ARPES analysis gets just one draw, after the second part.
  if(!kind||p.tips?.[kind]||kind==='measure'&&p.pending||
     id==='sci:analyze'&&p.kind==='arpes'&&p.data[p.pick]?.cut)return;
  const key=kind==='prep'||kind==='measure'?'exp':kind;
  const group=members(s),seniors=group.filter(a=>track.indexOf(a.year)>m.y||a.year===postdoc);
  const candidates=seniors.length?seniors:group.filter(a=>staff(a)||
    (track.indexOf(a.year)===m.y&&profile(s,a.id)?.stats[key]>=65));
  if(!candidates.length)return;
  t.helpWeek=m.w;
  // Do not move an experiment, a review or the next coaching roll.
  const rng=t.helpRandom??={seed:Math.imul(s.seed^0xad6f3217,0x9e3779b1)>>>0};
  const who=candidates[MX.int(rng,0,candidates.length-1)];
  if(MX.roll(rng)>Math.min(.82,.12+(s.bonds[who.id]||0)*.012))return;
  const skilled=profile(s,who.id).stats[key]>=65;
  const points=skilled?MX.int(rng,3,4):MX.int(rng,1,2);
  G.add(s,key,key==='exp'?MBeam.practiceGain(s,points):points);
  MX.bond(s,who.id,1);
  globalThis.MPaper?.helped?.(s,p,who.id,kind);
  const counts=t.helpCount??={},n=counts[kind]||0;
  counts[kind]=n+1;
  const title=who.year===postdoc?'ポスドクが教えてくれたコツ':staff(who)?'先生のひと工夫':seniors.length?'先輩が教えてくれたコツ':'同期と相談';
  MX.say(s,who.id,helpText(m,p,kind,n),key==='exp'?'lab':'room',title);
}
// Seeing each other resets the gap, not the memory of what was said last time.
const invitations={
  ito:[
    'きみに貸そうと思ってよけといた本、もう三冊になってん。今度、手渡しできるかな。',
    '今日、お客さんに「大事な人と読みたい本」って聞かれてな。きみやったら何を選ぶ？　今度一緒に探そ。',
    '新刊、最後の一行がずるいねん。誰かに言いたいけど、きみが読むまで我慢するわ。いつ渡せる？',
    '閉店してから、ちょっと遠回りして帰りたい気分。隣、空いてるで。'
  ],
  yu:[
    'この前、一緒に飲んだ豆がまた入ったよ。次の休み、一杯だけでも飲みに来ない？',
    '新しいケーキを試作したんだけど、味見する人が一人足りないなあ。いつなら空いてる？',
    'いつもの席から、ちょうど夕焼けが見えたよ。今度、二人で見たいな。',
    'たまには誰かがいれてくれたコーヒーが飲みたいな。今度はそっちがバリスタ、どう？'
  ],
  shiori:[
    'この前会ったときの話、生徒にしたら「それ、ずいぶん前ですね」って言われちゃった。そろそろ顔が見たいな。',
    '授業で出した問題、生徒がびっくりするような解き方をしてね。今度、紙とペン持って会おうよ。',
    '今日は丸つけが早く終わったよ。久しぶりに、帰りに待ち合わせできる日ないかな？',
    '休みの日まで赤ペンを持ち歩いてるの、そろそろ笑いに来てくれませんか。'
  ],
  rin:['おやつ、二つ買うてん。帰りにちょっと会えへん？','今日の空、すごい色やで。橋のとこ、歩きに行こ。','今週は二人でゆっくりしゃべりたいなあ。いつもの席、空いてるかな。','あの店、今月だけ栗のプリン出してるんやって。二人で食べに行かへん？'],
  gaku:[
    '写真を整理してたら、最後に一緒に歩いた日の河原、今と草の色が全然違った。今度はいつ会えるかな。',
    'この前教えたかった路地、いい光が入る時間が分かったよ。今度、一緒に歩こう。',
    '今度の休み、カメラを置いて出かけようと思うんだ。手が空くから、手をつないで歩けるよ。',
    '写真を一枚、焼いてみた。画面で見るのと全然違うから、直接見せたいな。'
  ]
};
const sharedInvitations=[
  '電話で話そうとしたら、話したいことが多すぎて。今度、ご飯でも食べながら聞いてくれる？',
  '予定、半日も空けなくていいよ。お昼だけでも、一緒に食べようよ。',
  '「今度の休み」って言ってたの、何回か過ぎちゃったね。今度こそ、どこか行かない？',
  '帰り道に面白いもの見つけたよ。どこかは、次に会う日までのお楽しみ。'
];
const engagedInvitations={
  ito:['二人の本棚、同じ本が何冊あるんやろ。今度、うちの本のリスト持ってくな。','きみの実験ノート、何冊分の場所を空けといたらええ？　今度会うとき、教えてな。'],
  yu:['二人で使うカップ、今度一緒に選びに行かない？','朝ごはんに出したいパン、二種類焼いてみたよ。一緒に食べ比べようよ。'],
  shiori:['休みが重なる日、手帳に丸をつけてみたよ。二人で暮らす話、少しずつ進めたいな。','二人の机、並べるのと向かい合わせ、どっちがいい？　今度、間取りを描いてみようよ。'],
  rin:['二人の台所、どんなのがええかな。ちょっと一緒に見に行かへん？','今度の休み、二人の家で使うお皿、探しに行こ。','机、向かい合わせと横並び、どっちがええかな。一緒に家具屋さん行かへん？'],
  gaku:['二人の部屋に飾る写真、そろそろ選びたいな。今度、一緒にアルバムを開こうよ。','窓辺に机を置いたら、朝はどんな光が入るかな。今度、二人で部屋を見に行こう。']
};
const sharedPlans=[
  '一緒に暮らしたら、どんな休日にしようか。まずは今度の休み、二人で過ごしたいな。',
  '引っ越しの相談は一日お休み。久しぶりに、二人でぶらぶら歩かない？',
  '二人の家で最初に作るご飯、何にする？　今度会ったときに決めようよ。'
];
const missingYou=[
  '少しでも会いたいな。帰り道に待ち合わせるだけでもいいから。',
  '「落ち着いたら」って、いつになるかな。次に会う日だけでも決めておきたいよ。',
  '忙しいのは分かるよ。分かるけど、たまにはそっちからも誘ってほしいな。',
  '今週も予定が合わなかったね。そろそろ顔を見て話したいな。',
  'やっと会えたら何を話そうって、考えてばかり。次に会えるのはいつかな。',
  '元気でいる？　短い時間でも、隣に座って話がしたいよ。'
];
const researchQuestions={
  ito:'なあ、私と研究、どっちが大事なん？',
  yu:'ねえ、僕と研究、どっちが大事なの？',
  shiori:'ねえ、私と研究どっちが大事なの？',
  rin:'なあ、うちと研究、どっちが大事なん？',
  gaku:'僕と研究、どっちが大事なの？'
};
function reunionMessage(s){
  const m=s.m;
  const t=m.social,id=m.partner,engaged=t.engagement?.id===id,late=t.gap>=20;
  const counts=t.invitationCounts??={},key=id+(late?':late':engaged?':engaged':':dating');
  const n=counts[key]||0;counts[key]=n+1;
  if(late){
    const lines=id==='rin'&&m.lab==='home'&&m.y<=5?[
      '最近、顔を合わせても研究の話ばっかりやね。今度の休み、二人だけで出かけへん？',
      '大部屋で「お疲れさん」だけ言うて帰るの、ちょっと寂しいな。明日は一緒に帰ろ。',
      'あの店の窓際の席、覚えてる？　久しぶりに、向かいに座ってゆっくり話したいなあ。',
      '隣におっても、二人きりの時間ってなかなか取れへんね。お昼、外で食べよか。',
      '引き出しにチョコが二つ。ひとつ、ずっと取ってあるんよ。一緒に食べよ。'
    ]:[...missingYou];
    // One slot per rotation, fixed across reloads without consuming a
    // roll used by the next experiment, review, or relationship event.
    const slot=t.researchQuestionSlot??=MX.int({seed:Math.imul(s.seed,0x45d9f3b)},0,lines.length);
    if(researchQuestions[id])lines.splice(slot,0,researchQuestions[id]);
    return lines[n%lines.length];
  }
  const personal=(engaged?engagedInvitations:invitations)[id]||[];
  const common=engaged?sharedPlans:sharedInvitations;
  const lines=common.flatMap((text,i)=>personal[i]?[personal[i],text]:[text]);
  return lines[n%lines.length];
}
function after(s){
  const m=s.m,t=m.social;
  // A real reading gain can spark one idea even outside a literature search.
  LabIdeas.show(s,'threshold');
  // The player can back out of beamtime until the last confirmation.
  if(t.festivalWeek===m.w){
    delete t.festivalWeek;
    if(m.action?.id==='event:beam1'||m.meetings.facility===m.w+1){
      MX.say(s,host(s),m.y>2?'学祭の動画が届きました！　磁石が浮いたところ、もう一度みんなで見ませんか？':'学祭の動画が届いた！　浮いた磁石より後ろで跳び上がってる先生のほうが目立つね。','lab','施設の休憩室で');
    }else{
      MX.say(s,'me','研究室に残ったおかげで、今年は学祭をのぞけた。磁石が浮いた瞬間の歓声、施設のみんなにも聞かせてあげよう。','festival','学園祭　超伝導の実演');
    }
  }
  if(((m.talks?.length||0)>t.previousTalks||m.meetings?.attended===m.w)&&m.lab!=='home'&&!t.metMaeno){
    t.metMaeno=true;t.maenoWeek=m.w;
    // Shimakawa speaks directly to us in both introductions. Merely
    // attending the same conference on a later date is not a visit.
    see(s,'rin');
    const poster=m.talks?.at(-1);
    if(poster?.w===m.w&&poster.posterPeer==='maeno'){
      MX.say(s,'rin','あれ、もう二人で話してたん？　前野くんを紹介しようと思って来たのに。','classroom','休憩時間、ポスターの前で');
      MX.say(s,'maeno','うん。ポスターを見てたら、続きが気になって、つい声をかけちゃった。','classroom');
    }else{
      MX.say(s,'rin',m.y>2?'あっ、こっちこっち！　修士の頃に隣の席やった前野くん。二人は初めてやんな？':'あっ、こっちこっち！　紹介するわ。うちの研究室で隣の席の前野くん。二人は初めてやんな？','classroom','休憩時間、ポスターの前で');
      MX.say(s,'maeno','前野進吾です。卒研のノート、読ませてもらいました。最後のページに「次に測りたいこと」ってありましたよね。あれ、詳しく聞いてもいいですか？','classroom');
    }
    MX.bond(s,'maeno',4);
  }
  t.previousTalks=m.talks?.length||0;
  labNights(s);
  if(m.partner)t.gap=sinceContact(m);
  // Wait for an ordinary evening at home, including after a date or interview.
  // On the last playable week give the couple a chance before the exit scene.
  const last=m.y>=5&&m.w%52===0;
  if(m.doc&&(last||(!m.force&&m.meetings?.attended!==m.w&&s.flags.partnerSince!==51+m.w))&&askProposal(s))return;
  // The walk after the ceremony is still part of this week.
  if(m.w===104&&!m.career.noDegreeJob&&!MX.masterShortfalls(m).length)return;
  if(m.partner&&t.gap>=(t.nextWarning||10)&&t.returnGreeting!==m.w){
    t.pendingDistance=m.w;
    distanceAfterPractice(s);
  }
}
// A rehearsal can still be accepted this evening, including after picking
// a backup slide. Wait for that choice before deciding the two never met.
function distanceAfterPractice(s){
  const m=s.m,t=m.social;
  if(!m.partner||t.pendingDistance!==m.w)return;
  if(m.queue.some(q=>q.choices?.some(c=>/^event:(backup|partner):/.test(c.id))))return;
  delete t.pendingDistance;
  t.nextWarning=t.gap+10;
  MX.bond(s,m.partner,-5);
  const message=reunionMessage(s);
  MX.say(s,m.partner,message,'home','久しぶりのメッセージ');
}
// Use the current roster for names, ranks and artwork. A small lab can
// speak individually, while in the larger lab each table introduces itself.
function visitFirst(s,id){
  const m=s.m,idx=m.queue.findIndex(q=>q.welcomeGroup&&q.actor===id);
  if(m.w!==1||idx<0||m.social.tourGuide)return;
  const [first]=m.queue.splice(idx,1);
  m.queue.unshift(first);
  m.social.tourGuide=id;
}
function firstExperiment(s,p){
  const m=s.m,id=m.social?.tourGuide;
  if(!id||m.social.tourFollowed||m.y!==1||p.origin!=='master'||!members(s).some(a=>a.id===id))return;
  const text={
    beamD:'あのとき結晶の端に印をつけたやろ？　この方位のデータと写真、同じページに貼っとこう。夜中の交代でも迷わへんよ。',
    beamPD:'4月に見せた青いノート、覚えてる？　測定条件の隣、右のページに「次の人に確かめてほしいこと」を一つ、書いてみて。',
    mD0:'4月に見た測定室の予約表、今日のところに名前があるね。最初のデータ、測った時刻とファイル名もノートに書いておこう。',
    mE0:'最初に試料棚を見に来たときのラベル、覚えてる？　このデータから、どの結晶を測ったかたどれるようにしよう。'
  }[id];
  if(!text)return;
  m.social.tourFollowed=m.w;
  globalThis.MPaper?.helped?.(s,p,id,'measure');
  MX.say(s,id,text,'lab','4月の案内役と、初めての測定');
}
function firstTour(s){
  const lab=s.m.lab,roster=members(s);
  const meet=(speaker,group,title,line)=>{
    const ids=roster.filter(p=>group.includes(p.year)||group.includes(p.id)).map(p=>p.id);
    const q=MX.say(s,speaker,line,'room',title);
    q.welcomeGroup=ids;
    if(speaker==='beamM'||speaker==='sora'){
      q.text+='　どっちから見に行く？';
      q.tour=true;
      q.choices=(lab==='beam'?[['beamD','結晶の取り付け台へ','晴海先輩に方位の見分け方を聞く'],['beamPD','出張のノートを見に行く','進藤さんに施設での交代の仕方を聞く']]:
        [['mD0','測定室から回る','中尾先輩に装置の使い方を聞く'],['mE0','試料棚から回る','芝田先輩に結晶の管理を教わる']])
        .map(([id,label,desc])=>({id:'social:tour:'+id,label,desc}));
    }
    ids.forEach(id=>see(s,id));
  };
  if(lab==='beam'){
    meet('beamM',['beamM'],names[lab]+'　新年度の顔合わせ','M2の鏡です。学食ですれ違ってたかもね。4月は先生も入れて5人。10月にもうひとり来るよ。まずは僕と、結晶を割ってきれいな面を出す練習から始めよう。');
    meet('beamD',['beamD'],'方位を見失わないように','D2の晴海です。この結晶の端の、小さな印が見える？　取り付ける前に、向きが分かる写真を撮るの。施設で夜中に迷ったら、私を起こしてね。');
    meet('beamPD',['beamPD'],'出張用の青いノート','ポスドクの進藤です。青いノートの左が測定条件、右が交代の人への伝言。ほら、私の字、明け方になるほど斜めでしょ。今度は一緒に書いてみようか。');
    meet('beamProf',['beamProf'],'最初のビームタイム','教授の千葉です。ビームが使える時間はみんなで分け合います。出張までに、どの向きのどんなバンドが見たいか、一枚の絵にして持ってきてね。');
    return;
  }
  meet('sora',['M1'],names[lab]+'　新年度の顔合わせ','あっ、こっちこっち！　二人で大学を移って、また机が隣やで。向かいは木下くんと柿本さん。同じM1やって。みんなで座席表に名前、書いとこか。');
  meet('mA0',[B],'4月、新しい4回生','藤井です。私たち4回生は6人です。実験ノート、張り切って三冊も買ってきちゃいました。最初のページ、先輩は何を書きましたか？');
  meet('mD0',['M2'],'測定室の鍵と予約表','M2の中尾です。内山さんと僕が測定室を案内するよ。抵抗計の横の箱、村井くんと原田くんが作ったんだ。配線が分からなかったら、この四人の誰かに聞いてね。');
  meet('mE0',['D1','D2','D3'],'博士の先輩と試料棚','D1の芝田です。小西くんと私が試料棚の当番。似た名前の柴田さんはD2だよ。奥の岩井さんと浦田さんは、結晶を一目見ただけで育てた人まで当てるんだ。');
  meet('macroPD',['macroPD'],'歪み装置のそばで','ポスドクの瀬戸です。ちょうど今、結晶を貼るところ。冷やす前にどっち向きに引っ張るか、顕微鏡で一緒に見てみようか。');
  meet('mAssoc2',['mAssoc2'],'付箋だらけの論文集','僕もポスドクの樋口です。赤い付箋は合成条件、青いのは測定方法。探している論文がなければ、一緒に引用をたどってみよう。');
  meet('mAssoc',['助教','准教授'],'実験と解析の相談','准教授の清水です。試料作りは門田先生、低温の測定は泉先生が相談に乗ってくれます。私には、最初に描いた図を見せてね。軸の取り方から一緒に考えましょう。');
  meet('macroProf',['macroProf'],'研究室をひと回り','教授の南です。顔と名前、いっぺんには覚えられないよね。今日の座席表に、相談したいことをひとつ書き足してみて。そこから始めようか。');
}
const theoryWish='計算がきちんと収束しますように';
const theoryArrival='大部屋の黒板に、見慣れない字で式が並んでる。今日から新しい4回生もここを使うんや。';
const theoryWelcome='今日から私たちもM2やね。広瀬さんと山内くん、二人ともノート持って待ってるよ。最初の輪読、何を読もうか？';
const theoryAdvice='柏木先生に模型の近似、小宮先生に計算の収束を相談する';
function welcome(s){
  const {y,lab}=s.m;
  const who={theory:'nagi',home:y===1?'mio':'rin',macro:'sora',beam:'beamA'}[lab];
  const line=y===1?'おかえり！　島川さんに堀くん、これで新M1が三人そろったね。机はそのままやし、名札の「4回生」だけ貼り替えよっか。':{
    theory:theoryWelcome,
    home:'朝岸さんの名札、もう「D1」に替わってる。あ、沢田さんの机に残ってたお菓子、みんなで食べてええんやって。',
    macro:'去年、名前を書き込んだ座席表覚えてる？　今年の4回生用に、今度は写真も入れよか。',
    beam:'星野です。今日からM1になりました。去年、鏡さんが担当してた実験の予約表、今度は私が引き継ぎます。'
  }[lab];
  MX.say(s,who,line,'room',names[lab]+'　新年度の顔合わせ');
  if(lab==='macro'){
    const id=junior(s).id;
    MX.say(s,id,label(s,id)+'です。座席表の写真、私が撮ります！　カメラ、持ってきてるんです。','room','4月、新しい4回生');
  }
}
// Keep the March reply tied to the February sender, even if the player
// starts a relationship in between. Each pair is one small exchange.
const winterLetters={
  ito:[
    ['開いてみて。今日はしおりの代わりに、薄い板チョコを挟んでん。','お返し、ありがとう。クッキーの間の紙に、続きのお話が書いてある！'],
    ['チョコの包み紙に、好きな一行ずつ書いといた。どれから読む？','きみが選んだ一行、ええなあ。お返しのリボンと一緒に取っとくね。'],
    ['今日は難しい字はお休み。はい、ひらがなで「おつかれさま」のチョコ。','お返しが「ありがとう」の五文字や！　どこから食べよかな。'],
    ['二人で選んだ本、文庫になってたよ。今日は一緒にチョコも買ってきた。','お返しのしおり、さっそく使ってる。次に会ったとき、どこまで読んだか当ててな。'],
    ['このチョコ、本棚みたいに並べると絵がつながるんよ。ほら、小さな本屋さん。','今のお店の絵、描いてくれたんやね。お返しの箱、ずっと飾っとくわ。']
  ],
  yu:[
    ['チョコを一口食べてから、こっちを飲んでみて。コーヒーの味、変わった？','お返しのクッキー、今度お店で出したいくらいコーヒーに合うよ。'],
    ['今日は一杯、君にいれてもらおうかな。僕はチョコを切り分ける係ね。','ありがとう。君がいれてくれた一杯、次は僕がまねしてみるね。'],
    ['今日はホットミルクに溶かして飲めるチョコ。ほら、手もあったまるよ。','お返しのマグカップ、両手で包むとちょうどいいね。さっきからずっと持ってる。'],
    ['お店の閉店後に試作したチョコ。味見しすぎて、僕の分はもうないんだ。','僕の分、多めに入れてくれたんだね。お返し、もう半分食べちゃった。'],
    ['豆を選ぶより、チョコの箱を選ぶほうが時間かかっちゃった。君の好きな色、これだよね？','お返しの缶、僕のエプロンと同じ色だ。よく覚えてたね。ありがとう。']
  ],
  shiori:[
    ['チョコの箱、振ってみて。音だけで何個入ってるか、当てられる？','お返しの箱、音で数えようとして何度も振っちゃった。割れてなくてよかった！'],
    ['生徒に教わったレシピで作ったの。先生、ちゃんとできてるかな？','お返しに花丸、ありがとう。もらうの、いつ以来だろう。'],
    ['最近、説明する側ばっかりでしょ。今日は聞く役、私に貸して。チョコ食べながらでいいから。','お返しのメモ、ありがとう。次は私の話、ちょっと長くなるかも。'],
    ['このチョコ、きれいに六角形に割れるんだって。……あれ？　一個だけ五角形。','お返し、星形にしたのね。五角形の話、覚えててくれたんだ。'],
    ['今日は採点、もう終わり。チョコの数も数えずに、二人で食べちゃおうか。','お返し、ありがとう。一緒に食べる分、ちゃんと残してあるからね。']
  ],
  rin:[
    ['ビターとミルクで、今年は縞が三本。いちばん細いとこ、折らんようにな。','お返し、ありがとう。こっちにも縞が入ってるやん！'],
    ['論文一段落したら一粒な。今日は先に二つ食べてええよ。','二つずつ包んでくれたんやね。一緒にお茶にしよ。'],
    ['今年は箱にもちょっと仕掛けがあんねん。底、開けてみて。','お返しの箱の底に手紙って。うちのまねしたな？'],
    ['こんなに何回も渡してるのに、なんで毎年どきどきすんねやろ。','ありがとう。うちも渡すとき、同じ顔してたんかな。'],
    ['今年のしましまチョコ、一本ずつ違う味やねん。端から食べてな。','これ、最後の一個はちゃんと半分こやで。']
  ],
  gaku:[
    ['この丸いチョコ、月みたいでしょ。ほら、川にももう一つ映ってる。','お返しの写真、よく撮れたね。月のほうにピントが合ってる。'],
    ['チョコを持ったまま、ちょっとこっち向いて。……いい顔！　今度は僕の番ね。','お返しに僕の写真が入ってた。自分の笑った顔、見ると照れるなあ。'],
    ['今日はカメラ、置いてきたよ。チョコが溶ける前に、ゆっくり一緒に食べたくて。','お返し、ありがとう。二人で食べ終わるまで座ってた石、帰りにまた見てきた。'],
    ['チョコの箱に小さな足跡、見える？　今朝、河原にあったのを描いてみた。','お返しのカード、足跡の先にサギがいる！　答え合わせ、できたね。'],
    ['今年のチョコは二段重ね。下の段は、僕が選んだ鴨川の写真を入れたよ。','お返しのアルバム、最後の一枚だけ空いてたね。今度、二人で撮ろう。']
  ]
};
// Two outings per year. The calendar, invitation and replies all read the
// same slot, even when a player starts in D1 or reloads during team selection.
const recreations=[
  {
    key:'rally',name:'鴨川フォトラリー',place:'river',action:'お題を探す',
    faculty:'水面の方を撮ったんだね。なるほど、橋の上から撮ることしか考えてなかったよ。',
    teammate:'あ、今！　川に映った雲の中を、魚が泳いでいきました！',
    rounds:[
      {intro:'最初のお題は「空飛ぶもの」。鳥を撮ったペアはもう三組もいるよ。どうする？',
       play:'飛び石を跳ぶ瞬間を連写した。二人の靴が一緒に宙に浮いたのは、たった一枚。',
       photo:'サギが飛び立った。全員が一斉にカメラを構えたところを、後ろから一枚。',
       date:'二人で飛んでみる？　タイマー、十秒にして。',reply:'跳ぶのが早すぎた。着地して笑い転げる二人の写真に、なぜか一番票が集まった。'},
      {intro:'お題は「水の中の空」。制限時間は1時間。',
       play:'橋の下で風がやむのを待った。水面の青空を、自転車が一台、すうっと横切った。',
       photo:'水面に並んだみんなの顔。上下をひっくり返して送ったら、しばらく誰も気づかなかった。',
       date:'そっちからのぞいてみて。ほら、雲の上に二人が立ってる。',reply:'画面の中で手をつないだところに、カモが一羽泳いできた。'},
      {intro:'今日のお題は「もう一つの橋」。橋は一つしかないのに、ってみんな悩んでます。',
       play:'橋の影をたどったら、川底の石の上にもう一本の橋が架かっていた。',
       photo:'みんなで腕を伸ばして橋を作った。真ん中の二人、指先がぎりぎり届いてない。',
       date:'手でアーチを作ろう。ほら、向こうの橋と並んだよ。',reply:'二人で作った小さな橋。指の隙間から、みんながこっちに手を振っていた。'}
    ]
  },
  {
    key:'drawing',name:'お絵描き伝言ゲーム',place:'classroom',action:'絵をつなぐ',
    faculty:'あれ、私の描いたカメ、どこでメロンパンになったのかな。',
    teammate:'その丸、甲羅だったんですか？　ずっとパン屋さんの絵だと思ってました。',
    rounds:[
      {intro:'前の人の絵を十秒だけ見て、次の人に描いて渡すよ。文字は禁止ね。……矢印は文字に入る？',
       play:'カメの甲羅に線を一本足したら、次の人の紙には焼きたてのメロンパンが描かれていた。',
       photo:'答え合わせの瞬間を撮った。最初と最後の絵を持った二人だけ、まだ首をかしげている。',
       date:'その絵、分かるよ。カメでしょ？　この足、いつもノートの端に描いてるもん。',reply:'二人の間だけは正確に伝わった。次の人のところで、カメは宇宙船になった。'},
      {intro:'今回は利き手と反対の手で描いてください。先生、早くもペンが震えてます！',
       play:'最後の答えは「土星」。最初のお題は「浮いている磁石」。惜しいような、遠いような。',
       photo:'全員の絵を黒板に並べて撮った。途中で一枚だけ、妙に上手な猫がいる。',
       date:'その丸、もしかして磁石？　……あ、答えはまだ言わないで！',reply:'紙の隅に小さく描いた磁石まで、ちゃんと次の紙に写ってた。'},
      {intro:'今日は最後の人が絵に題名をつけます。さて、最初のお題まで戻れるでしょうか。',
       play:'「実験帰りの学生」が「月面に着陸した人」になった。リュックの形は合ってる。',
       photo:'一枚ずつ掲げてもらって、順番に撮った。指で送ると、絵が少しずつ変わっていく。',
       date:'最後の一枚、題名は「帰り道」。ほら、二人で歩いてる。',reply:'最初の絵は確かに一人だった。いつの間にか、隣にもう一人増えてた。'}
    ]
  },
  {
    key:'bowling',name:'ペアボウリング',place:'bowling',action:'交代で投げる',
    faculty:'あの一本、真ん中を狙うとうまくいかないね。君はどうやって倒したの？',
    teammate:'今の見ました？　二人そろって同じところに一本ずつ残ってる！',
    rounds:[
      {intro:'一投ずつ交代ね。一本だけ残したら、あとは相方にお任せ。……さっそく一本残してもうた。',play:'最後の一本がゆらゆら、こてん。点数を見る前にハイタッチした。',photo:'ボールが曲がった瞬間、後ろで応援していた全員が同じ方向に傾いた。いい一枚！',
       date:'一本残しても、きっと倒してくれるよね？　……あ、二本だ。',reply:'二本まとめてスペア！　二人分の名前が並んだスコア表を、そっと鞄にしまった。'},
      {intro:'練習でストライク出てもた！　あの一投、本番に取っときたかったなあ。',play:'二人そろってガター。目を合わせた途端に吹き出した。次の一投で、まさかのストライク！',photo:'投げた本人より、後ろで応援してた後輩のほうが高く跳んでいた。',
       date:'隣のレーン、盛り上がってるね。声の大きさなら、こっちも負けないよ。',reply:'いつの間にか全員が両方のレーンを応援していた。声、ちょっと枯れたかも。'}
    ]
  },
  {
    key:'board',name:'喫茶店でボードゲーム',place:'cafe',action:'すごろくに挑む',
    faculty:'「論文が採択された。三マス進む」。このマス、もう少し増やそうか。',
    teammate:'やっとゴールかと思ったら「追加実験でもう一周」って、誰ですか、これ書いたの！',
    rounds:[
      {intro:'みんなで作った研究室すごろく、完成！　「試料が割れて一回休み」が三つもあるんやけど……。',play:'「装置が空いた。もう一度振る」で追いついた。ゴール直前、全員そろって査読の返事待ち。',photo:'「再実験」のマスに六人分のコマがぎゅうぎゅう。記念に上から撮っておいた。',date:'「論文が出たら隣の人にケーキをおごる」。……ねえ、隣ってこっちだよね？',reply:'お店の人が持ってきてくれたケーキに、フォークが二本添えてあった。'},
      {intro:'すごろくの新しいマス、もう見ました？　「先生につかまって立ち話。一回休み」です。',play:'「近道を見つけた」で進んだ先に、また先生がいた。今度は全員で一回休み。',photo:'優勝したペアよりも、最後の一投を見守る先生のほうがずっと真剣な顔をしていた。',date:'二人のコマ、色が似てるね。こっちに小さい旗を立てておこうか。',reply:'小さな旗がゴールにたどり着いたとき、ちょうどコーヒーのおかわりが来た。'}
    ]
  },
  {
    key:'tower',name:'紙タワー選手権',place:'room',action:'タワーを組み立てる',
    faculty:'細く巻くと丈夫になるんだね。もう一段、試してもいいかな？',
    teammate:'そっと手を離してください。……立った！　今のうちに高さを測りましょう！',
    rounds:[
      {intro:'コピー用紙十枚、テープなし。手を離して十秒立ってたら記録になります。……誰か、エアコン止めて！',play:'紙を三角に折って、交互に積み上げた。十秒を数える間、大部屋から話し声が消えた。',photo:'崩れる直前の一枚に、定規の目盛りまでくっきり。写真判定で優勝が決まった。',date:'こっちの柱は任せて。そっちはてっぺんに載せる小さな旗、お願いね。',reply:'完成した塔は二番目の高さ。旗の分まで測るかどうかで、ずいぶん議論が続いた。'},
      {intro:'今年は塔のてっぺんに消しゴムを載せます。先生、そんな大きいの持ってこんといてください！',play:'柱を一本増やして、消しゴムを載せた。十秒後、拍手の振動で机ごと揺れて、塔が倒れた。',photo:'目線を机の高さに合わせて撮った。紙の街に、先生の顔がひょっこりのぞいてる。',date:'ここ、二人で一緒に折ったらまっすぐになるかも。せーの。',reply:'折り目の真ん中が少しずれた。けど、そこがちょうど消しゴムの収まる場所になった。'}
    ]
  },
  {
    key:'quiz',name:'研究室クイズ大会',place:'classroom',action:'早押しに挑戦する',
    faculty:'二人で相談してるうちに押されちゃったね。次は私が押すから、答えは頼んだよ。',
    teammate:'問題を読み終わる前に押しちゃいました。続き、何だと思います？',
    rounds:[
      {intro:'最初の問題です。「先生がゼミで一番よく言う言葉は？」……先生、自分で押しちゃだめですよ！',play:'「ちょっといい？」で正解！　直後に先生が「ちょっといい？」と手を挙げて、全員が笑い出した。',photo:'早押しの瞬間、手はボタンに、目は相方に。どのペアも同じで面白い。',date:'あ、その口癖、家でまねしてたでしょ。分かった、押すよ！',reply:'うちの研究室のクイズで、いちばん速く答えたのは、研究室の外から来た人だった。',localReply:'毎日隣で聞いてるだけあって、先生より先に押してたな。'},
      {intro:'今日の早押しは音当てです。毎日聞いてるはずなんですよ、このピッ、ピッ、って音。',play:'装置の起動音かと思ったら、大部屋の電子レンジ。毎日聞いてるのに！',photo:'音を聞くために全員で片耳をスピーカーに向けている。写真だけ見ると、変な体操みたいだ。',date:'これ、電話してるときに向こうでよく鳴ってる音だ。お昼ごはんの頃！',reply:'電子レンジ、正解。電話の向こうの音まで覚えてくれてたんや。'}
    ]
  }
];
const board=recreations.find(r=>r.key==='board');
const theoryBoard={...board,
  teammate:'ゴールかと思ったら「別の手法でもう一周」って、誰ですか、これ書いたの！',
  rounds:[{...board.rounds[0],
    intro:'研究室すごろく、完成！　「計算が収束せず一回休み」が三つもあるんやけど……。',
    play:'「計算機が空いた。もう一度振る」で追いついた。ゴール直前、全員そろって査読の返事待ち。',
    photo:'「符号を間違えて最初に戻る」のマスに六人分のコマがぎゅうぎゅう。記念に上から撮っておいた。'
  },board.rounds[1]]
};
function recreation(d){
  const r=recreations[((d.y-1)%3)*2+Number(d.month===11)];
  return d.lab==='theory'&&r===board?theoryBoard:r;
}
const recreationTitle=d=>'研究室レク　'+recreation(d).name;
const recRound=m=>recreation(m).rounds[Math.floor((m.y-1)/3)];
function recLine(s,actor,text,title){
  const r=recreation(s.m);
  const q=MX.say(s,actor,text,r.place,title||recreationTitle(s.m));
  q.recreation=r.key;
  return q;
}
const earlyRest=12;
function leaveRecreation(){
  return {...choice('pass','今日は早めに帰る','体力を'+earlyRest+'回復'),config:{leaveRecreation:true}};
}
function recreationInvite(s){
  const m=s.m,t=m.social,p=m.partner,lead=otherHost(s,p),r=recreation(m);
  // Retain the original action id for old saves and the same rewards.
  const choices=[choice('bowl',(junior(s)?'後輩':'研究室の仲間')+'と'+r.action),
    choice('pair','ペアを指名する'),choice('photo','みんなの写真を撮る')];
  let text=recRound(m).intro;
  if(r.key==='board')text=text.replace('完成！','あとひとマス！')+(m.y===5?'　今年も一つ、空けてありますよ。':'');
  if(p){
    choices.push(choice('withPartner',(t.engagement?.id===p?'婚約者の':'恋人の')+label(s,p)+(here(s,p)?'とペアを組む':'を誘って参加する')));
    text+=here(s,p)?'　今日は二人でペアを組んだら？':isJunior(s,lead)?'　先輩、よかったらお二人でどうですか？':
      t.recreationDate?'　また二人で参加する？':'　いつも話してるあの人も誘ってみたら？';
  }
  choices.push(leaveRecreation());
  return {actor:lead,text,choices,place:r.place,title:recreationTitle(m),recreation:r.key};
}
function recreationDate(s){
  const m=s.m,t=m.social,p=m.partner;
  if(!p)return;
  const again=t.recreationDate,round=recRound(m);
  t.recreationDate=true;t.recreationDateWeek=m.w;see(s,p);
  if(here(s,p))recreationBonds(s,p,5);
  else{MX.bond(s,p,5);recreationBonds(s,host(s),2);}
  MX.gain(s,'energy',12);
  if(!again){
    const greeting={ito:'話に聞いてた人ばっかりや！　やっと顔と名前がつながったわ。',
      yu:m.y>2?'いつも話に出てくる後輩、あの人かな。僕、ちょっと挨拶してくるね。':'いつも君が話してくれる先輩、あの人かな。僕、ちょっと挨拶してくるね。',
      shiori:'はじめまして！　……ああ、緊張した。教室で初めて授業した日みたい。',
      rin:here(s,p)?'いつも同じ部屋におるのに、ペア組むってなると、なんか照れるなあ。':'みんなの話、よう聞いてんねん。今日はうちも混ぜてな！',
      gaku:'みんな、いい顔してるね。帰る前に僕が記念写真撮ろうか？'};
    recLine(s,p,greeting[p]||'いつも話に聞いてたみんなに、やっと会えたね。','ふたりで研究室レクへ');
  }
  recLine(s,p,round.date,again?'ふたりで研究室レクへ':'');
  if(offerBoardSquare(s,'date',p))return;
  recLine(s,'me',here(s,p)&&round.localReply||round.reply);
}
// Only use events already witnessed in this course. Never inspect a
// queued calculation's draw, forthcoming mail or another lab's B4 data.
function boardSquares(s){
  const m=s.m,first=m.y===2?1:105,choices=[];
  const scenes=(s.dialogueLog?.scenes||[]).filter(q=>q.week>=51+first&&q.week<51+m.w);
  const seen=(title,words)=>scenes.findLast(q=>title.test(q.title)&&(!words||q.lines.some(l=>words.test(l.text))))?.week-51;
  const last=matches=>m.timeline.findLast(a=>a.w>=first&&a.w<m.w&&matches.test(a.id))?.w;
  function add(w,key,caption,reaction,teacher=false){
    if(w>=first&&w<m.w)choices.push({key,caption,reaction,teacher,w});
  }
  if(m.lab==='theory'){
    add(seen(/・計算失敗$/,/符号を間違えた/),'sign','マイナスを落とした。括弧の前まで戻る','そこ、赤で囲んでおいたはずなのに。すごろくでも見落とすんや……。');
    add(seen(/・計算失敗$/,/添字が一つ/),'index','添字が一つずれた。一マス戻る','こっちのコマまで一つずれてた。コードの方はもう見直しましたよ。');
    add(seen(/^計算機の順番待ち$/),'queue','計算機が満員。一回休み','一回で空くなら、すごろくの計算機を借りたいね。',true);
    add(seen(/^計算のひらめき$/),'insight','二つの項が消えた。二マス進む','あの式、黒板いっぱいに書いたのに、残ったのはたった一行だったね。',true);
    add(m.projects.flatMap(p=>p.data||[]).filter(d=>d.output&&d.method>0&&d.w<m.w).sort((a,b)=>b.w-a.w)[0]?.w,
      'machine','計算機が空いた。もう一度振る','次のジョブ、もう用意してます。……あ、こっちはサイコロか。');
    add(seen(/・計算成功$/),'solved','計算が通った。二マス進む','あのときも、結果を二度見したな。……ほんまに進んでいいんですよね？');
  }else if(m.lab==='beam'){
    add(seen(/^施設実験　1\/2$/),'shift','ビームタイムだ。次の人と交代','あのときは測定の引き継ぎ、今日はサイコロの引き継ぎ。はい、次の方どうぞ。');
    add(last(/^event:beam2$/),'beam','施設実験を終えて研究室に戻る','せっかくゴールの手前まで来たのに、研究室はスタートの隣だよ。',true);
  }else{
    add(seen(/^測定を見直す$/,/温度が動/),'temp','温度が安定せず一回休み','あれ、私が温度計をじっと見てた日のことですよね。ここでも待つんですか！');
    add(seen(/^測定を見直す$/,/ノイズに埋もれ|信号がまだ弱い/),'noise','信号が小さい。もう一度積算','サイコロも二回振って足せばいいのかな？　……だめ？',true);
    add(seen(/^NMR測定　1／2$/),'nmr','エコーを積算中。一回休み','あのときは次の週まで待ったのに。こっちはコーヒーが冷める前に順番が来るな。');
    add(seen(/^結晶ができた！$/),'crystal','結晶が育った。三マス進む','あの結晶、ほんの数ミリだったよね。今日はずいぶん大きく育ったね。',true);
    add(seen(/^測定成功$/,/磁化/),'mag','磁化が測れた。矢印の向きに進む','矢印、反対にも描いてあるよ。磁場の向きはどっちかな？',true);
    add(seen(/^測定成功$/,/抵抗/),'resist','抵抗が測れた。一マス進む','この一マス、あの日の配線にかかった時間を考えたら、もう一つ欲しいな。');
  }
  const labCount=choices.length;
  add(seen(/^筆頭論文が掲載された！/),'paper','筆頭論文が掲載された。みんなで一休み','あの論文、何度も読み返したね。今日はゆっくりケーキを選ぼうか。',true);
  add(seen(/^TA　4回生の論文紹介$/),'ta','後輩が質問に答えた。二人で進む','あの日は最後列で見てたけど、今日は隣で一緒に進めるんや。');
  add(last(/^life:work:yu$/),'coffee','喫茶店でアルバイト。一回休み','今日はお客さんのはずなのに、注文を取りに立ちそうになった。');
  add(last(/^sci:read$/),'read','参考文献をたどって一マス戻る','あの論文からたどると、最後はまた最初の論文に戻ってくるんだよね。',true);
  add(last(/^base:sleep$/),'sleep','ゆっくり寝た。もう一度振る','一回休みかと思ったら、もう一回振れるのか。これ、いいルールだね。',true);
  // Offer a real choice even for old saves without a log. The player's
  // arrival and the present-day café gathering are common to every run.
  const ranked=a=>a.sort((a,b)=>b.w-a.w);
  const options=[...ranked(choices.slice(0,labCount)),...ranked(choices.slice(labCount))];
  options.push({key:'spring',caption:(m.y===2?'修士課程':'博士課程')+'に進学。スタートからもう一周',
    reaction:'入学した日のこと、思い出しました。……先生、もう一周したら今度こそゴールですよね？'},
    {key:'cafe',caption:'みんなで喫茶店へ。コーヒーが来るまで一回休み',
      reaction:'ちょうど来たよ、私のコーヒー。これで次の番、振ってもいいよね？',teacher:true});
  return options.slice(0,3);
}
function offerBoardSquare(s,mode,guest){
  const m=s.m;
  if(recreation(m).key!=='board')return false;
  const old=m.y===5&&m.social.boardPhotos?.[MX.at(2,11,1)]?.caption;
  const intro=old?'修士のときの写真に「'+old+'」って書いてある。懐かしいなあ。':'盤の隅に、鉛筆と真っ白なマスが一つ。';
  const options=boardSquares(s).map(a=>({...choice('board:'+a.key,a.caption,a.w?MX.date(a.w)+'の出来事':''),config:{mode,guest}}));
  MX.ask(s,'me',intro+'　自分の研究室生活をすごろくにするなら、何を書こう？',options,'cafe','研究室すごろく　最後のひとマス').recreation='board';
  return true;
}
function finishBoard(s,key,{mode,guest}={}){
  const m=s.m,r=recreation(m);
  if(r.key!=='board'||m.social.boardPhotos?.[m.w])return;
  const square=boardSquares(s).find(a=>a.key===key);
  if(!square)return;
  const {caption,reaction,teacher}=square,round=recRound(m);
  recLine(s,'me','「'+caption+'」っと。……あっ、今書いたマスに'+(teacher?'先生の':'自分の')+'コマが止まった！');
  recLine(s,teacher?'prof':'me',reaction);
  if(mode==='date'){
    recLine(s,'me',round.reply);
  }else if(mode==='pair'){
    recLine(s,guest,staff(person(s,guest))?r.faculty:r.teammate,label(s,guest)+'とペアに');
  }else recLine(s,'me',mode==='photo'?round.photo:round.play);
  const shot=recLine(s,'me','みんなで盤を囲んで、はい、チーズ！　写真の余白に、今日のひとマスを書き込んだ。\n「'+caption+'」','研究室すごろく　記念写真');
  shot.photoGuests=[...new Set([guest,person(s,'prof').id,otherHost(s,guest)])].slice(0,3);
  (m.social.boardPhotos??={})[m.w]={caption,guests:shot.photoGuests};
}
function grantWish(s,where){
  const t=s.m.social,key=t.wish;
  if(!key)return;
  MX.gain(s,key,key==='energy'?20:2);
  t.wish='';
  if(!where)return; // The regular August scene has its own dialogue and rest.
  const echo={
    analysis:'見過ごしてた小さなずれに気づいた。もう一度、そこを拡大してみよう。',
    read:'あの論文の一番難しかったところ、今日はすんなり読めた。',
    study:'途中で止まってた式、最後まで自分で解けた！',
    exp:s.m.lab==='theory'?'初期値を変えても同じ答えに収束した。':'何度も調整して、ようやく信号が安定した。',
    talk:'自分の研究の話、今日は緊張せずに話せた。',
    energy:'朝まで一度も目が覚めなかった。よく寝たなあ。'
  };
  MX.say(s,'me',echo[key]+(where==='abroad'?'　七夕の願い、こんな遠くまで届いたんや。':'　そういえば、七夕の短冊に書いた通りや。'),
    where==='abroad'?'lab':'room','七夕の願い');
}
// Macro students already start experiments in April. A new M1 there
// is also arriving that day, so only the lab introductions play.
function intakeRoom(s){
  const {lab,y}=s.m;
  const arrival={
    theory:theoryArrival,
    home:'あれ、今日は大部屋に人がいっぱいいるな。……そうか、もう新しいB4が来る季節か。',
    beam:'今日は大部屋がにぎやかだな。……そうか、新しいB4が来る日か。'
  };
  if(y===1){
    MX.say(s,'me',arrival[lab],'room','10月の大部屋');
    MX.say(s,'me','自分も最初は、先輩に「ちょっといいですか」って声をかけるだけで緊張してたっけ。……懐かしいな。','room');
    return;
  }
  const thought=[
    '去年は先輩にいろいろ聞いてた子が、今はB4にノートの書き方を教えてる。もう一年か。',
    'B4の頃は、博士の先輩って何でも知ってると思ってたなあ。',
    'あ、B4の子が立ったまま話を聞いてる。椅子、持っていってあげよう。',
    'B4の机にまっさらなノートが一冊。自分は卒研から数えて、もう何冊目だろう。',
    lab==='theory'?'B4の子に計算のコツを聞かれた。最初に間違えた符号、引き継ぎノートに書いておこう。':'B4の子に実験のコツを聞かれた。そうだ、あの失敗のことも引き継ぎノートに書いておこう。',
    'B4の机を囲んで、みんなで一枚のグラフをのぞき込んでる。この光景、やっぱり好きだな。'
  ];
  const intro=lab==='macro'?'新しいB4がそろって、大部屋が一気ににぎやかになったな。':'大部屋がにぎやかだな。';
  MX.say(s,'me',intro+thought[y-2],'room',lab==='macro'?'4月の大部屋':'10月の大部屋');
}
// The first piece of advice may come from a scheduled greeting or a
// consultation the player chose before the new class visited the desk.
function newcomerAside(s){
  const {y,lab,social}=s.m;
  if(y!==1||lab==='home'||social.newcomerAside)return;
  social.newcomerAside=true;
  MX.say(s,'me','……まあ、私もこの研究室では新人やけどね。','lab');
}
const anniversary={theory:'創立記念日。休みの研究室の黒板には、先週の計算が残っていた。',
  home:'創立記念日のクッキーが回ってきた。去年は授業が休みって気づかずに講義室まで行ったっけ。',
  beam:'研究室は変わっても、創立記念日のクッキーは去年と同じや。見慣れた校章、なんかほっとするなあ。',
  macro:'えっ、創立記念日、前の大学と同じ日なんや！　クッキーもあるんやね。……あ、焼き印の校章が違う。'
};
function seasonal(s){
  const {m}=s, {lab,y,month:mm,week:w,partner:p}=m,t=m.social;
  const lead=host(s);
  const date=mm*10+w;
  if(lab==='macro'?y>=2&&date===41:date===101)intakeRoom(s);
  if((y===2||y===1&&lab==='home')&&date===41)welcome(s);
  if(y<=2&&date===101&&lab!=='macro'){
    const id=junior(s).id;
    const ask=y===1?'実験ノートって、失敗したところも黒で書いていいんですか？':
      lab==='theory'?'計算に使った初期値って、毎回ノートに残したほうがいいですか？':
      lab==='beam'?'測定を交代するとき、次の人に何を伝えたらいいですか？':'試料の向きって、図で描いておいたほうがいいですか？';
    const answer=y===1?'うん。むしろそこを残しておくと、来年の自分が助かるよ。':
      lab==='theory'?'うん。入力ファイルの名前も書いておくと、あとで同じところから始められるよ。':
      lab==='beam'?'今の条件と、次に見てほしいところ。手が離せないときは、この欄に印をつけとくといいよ。':'うん。写真に矢印を一本入れておくと、後から見ても迷わないよ。';
    MX.say(s,id,label(s,id)+'です。'+ask,'lab','10月、新しい4回生');
    MX.say(s,'me',answer,'lab');
    newcomerAside(s);
    MX.bond(s,id,2);
  }
  if(y<=2&&date===(lab==='macro'?42:102)){
    const kid=junior(s);
    const question=y===1?'先輩、あとで実験ノートを見てもらえますか？　昨日と同じ手順のはずなのに、結果が違うんです。':
      lab==='theory'?'初期値を変えたら、別の答えに収束したんです。両方の入力ファイル、見てもらえますか？':
      lab==='macro'?'先輩、昨日と同じ試料を使ったのに、グラフの形が変わっちゃって……。どこを見直したらいいですか？':
      lab==='beam'?'交代の記録、書いてみました。次の人にちゃんと伝わるか、ちょっと読んでもらえますか？':
      '写真に矢印を入れてみたんですけど、昨日の写真と向きが逆なんです。ちょっと見てもらえますか？';
    MX.say(s,kid.id,question,'lab','後輩からの相談');
    if(y===1&&lab==='macro'){
      MX.say(s,'me','ええよ。昨日と今日のページを並べて、装置の設定から一つずつ見てみよか。','lab');
      newcomerAside(s);
    }
    const last=y===2&&members(s).find(p=>{
      if(p.year!=='M1'||!t.mentored[p.id])return false;
      if(t.firstLesson?.[p.id])return t.firstLesson[p.id]===1;
      return m.timeline.some(row=>row.w<=52&&row.id==='social:mentor');
    });
    if(last){
      MX.say(s,last.id,'それ、去年の私のノートも見てみる？　先輩と一緒に確認したときの記録、ここに残ってるよ。','lab','今度は教える側に');
      MX.say(s,'me','去年、隣で一緒に悩んでた子が、今は自分から後輩に声をかけてる。なんか、うれしいな。','lab');
    }
  }
  if(date===61||date===111){
    MX.say(s,'me',WeekEvents.recreationOpening,'room','研究室レク');
    m.queue.push(recreationInvite(s));
  }
  if(date===63){
    MX.say(s,'',(y>2?'創立記念日のクッキー。箱の底に、卒業生からの手書きのメッセージが入っていた。':y===1?anniversary[lab]:'「来年もこの味、覚えてるかな」。袋に印刷された校章を、記念に一枚撮った。')+gift(s,'anniversary-cookie'),'room','創立記念日');
  }
  if(date===71){
    MX.ask(s,lead,y>2&&isJunior(s,lead)?'先輩、短冊が一枚余ったんですけど、何か書きませんか？':y===1?'短冊の「データがほしい」、誰の字か分からへん。全員同じこと書くから。君は？':'去年の短冊、実験ノートのしおりにしてた。今、ここに書くなら？',
      [choice('wish:exp',lab==='theory'?theoryWish:'安定した信号がほしい'),choice('wish:analysis','データの違いを見抜きたい'),choice('wish:read','英語の論文をすらすら読みたい'),
       choice('wish:study','難しい式を自分の力で解きたい'),choice('wish:talk','緊張せずに話したい'),choice('wish:energy','朝までぐっすり寝たい')],'tanabata','笹の葉に願いを');
  }
  if(date===81){
    const key=t.wish||'energy';
    MX.gain(s,'energy',18);
    grantWish(s);
    const signal=lab==='theory'?'昨日は行ったり来たりしていた値が、今朝はぴたりと収束してる。短冊の願い、届いたかな。':lab==='beam'?'次のビームタイムの準備、今朝はすんなり進んだ。あとは短冊に書いた通りの信号が出ますように。':'ひと晩おいたら信号がずいぶん静かになってる。短冊の願い、届いたかな。';
    const echo={analysis:'図を重ねて、しばらく眺めていたら……あっ、ずれ始めるのはここだ。七夕の短冊、机に飾っとこうかな。',read:'電車で論文を読んでいたら、辞書を引かずに一段落読めた。短冊に書いた通りや。',study:'ずっと飛ばしていた式、ようやく次の行までつながった！　短冊の願い、かなったかも。'};
    MX.say(s,'me',echo[key]||(key==='exp'?signal:key==='talk'?'帰省したら、家族じゅうに研究の説明をする羽目に。七夕の願い、こんな形でかなうとは。':'目覚ましをかけずに寝て、目が覚めたら昼を過ぎていた。今日はこのまま夏休み。'),'home','夏のひと休み');
  }
  // The festival still takes place, but a student giving the November
  // report (including a later attempt) is in the lecture hall instead.
  if(date===(lab==='macro'?53:113)&&(lab==='macro'||!m.doc||!DDegree.calendar(s,m.w).includes('D3発表会'))){
    if(lab==='beam'&&!MEvents.thesisSeason(m)){
      t.festivalWeek=m.w;
    }else MX.ask(s,lead, y>2?'次の実演、どちらが担当しますか？　向こうの屋台、今なら並ばずに買えそうですよ。':y===1?'次のお客さん、小学生やって。磁石が浮くところ、前で見てもらおうよ。':'去年ここで見てくれた子、今年は友達を連れて来てくれたんだって。今度は誰が説明する？',
      [choice('demo','磁気浮上を実演する'),choice('booth','後輩に任せて屋台を回る')],'festival','学園祭　超伝導の実演');
  }
  if(date===124){
    // In M2 the existing cake / thesis choice already marks the visit and bond.
    if(y!==2){see(s,p||lead);MX.bond(s,p||lead,p?4:2);}
    if(p){
      const line=y===1?{
        ito:'ほら、小さな本みたいやろ？　ページをめくると、一枚ずつクッキーが入ってるんよ。',
        yu:'お店で焼いたクッキー、きみの分を包んできたよ。次の休憩にコーヒーと一緒にどうぞ。',
        shiori:'流れ星のクッキー、焼いてきたよ。食べる前にお願いごと、ひとつ考えてね。',
        rin:'お菓子の引き出し、今日は空っぽやで。最後の二枚、ここに持ってきたから。',
        gaku:'包み紙の写真、今朝の鴨川なんだ。クッキーを食べ終わったら、裏も見てね。'
      }[p]:{
        ito:'この本、好きなところから開いてな。どのページにも、おいしい休憩が挟んであるよ。',
        yu:'クッキーは一枚ずつ包んでおいたよ。コーヒーが冷めないうちに、手を休めてね。',
        shiori:'流れ星、一つだけ大きく焼いたよ。あなたの願いごと、かないますように！',
        rin:'半分こクッキー、今年は一枚ずつにメッセージ書いたで。',
        gaku:'クッキーの包み紙、冬の鴨川にしてみたよ。ひと段落したら、一緒に散歩しよう。'
      }[p];
      const winter=[
        '待ち合わせの時間、実験ノートに書いたの？　じゃあ、今日のクッキーの感想もそこに書いてね。',
        '来年のクリスマス、どこにいるか分からないけど……このクッキー、同じの買ってこようね。',
        '何時までなら大丈夫？　……そっか。じゃあクッキー一枚の時間だけ、ここで一緒に。',
        '今日は横で食べててもいい？　そしたら、もうちょっと一緒にいられるから。',
        'クッキー、覚えてる？　最初に一緒に食べたときのこと、さっき思い出して笑っちゃった。'
      ];
      const firstWinter=y===7&&t.docChristmas!==p;
      const greeting=firstWinter?'このクッキー、こっちの半分は一緒に、残りの半分は明日の休憩にね。':winter[y-3]||line;
      if(y!==2)MX.say(s,p,'メリークリスマス！　'+greeting,'christmas','クリスマスの待ち合わせ');
      else MX.say(s,'me','もうひとつ、小さな包みに'+Campus.familiarName(p)+'からのメモがついていた。「'+line+'」','christmas');
      if(y>2)t.docChristmas=p;
      MX.say(s,'',gift(s,'christmas-cookie-'+p),'christmas');
    }else MX.say(s,'', (y===1?'ケーキを人数分に分けた。最後の一切れがいちばん大きい。':'')+'机に置いてあった小さな包みには、一人ずつ名前が書いてあった。'+gift(s,'christmas-cookie'),'christmas',y!==2?'大部屋のクリスマス':'');
  }
  if(y===1&&date===125){
    if(lab==='theory'){
      MX.say(s,lead,'この紙、裏も表も式でびっしりなんやけど、端っこに「ここから先は裏へ」って……。','room','大掃除の難問');
      MX.say(s,'me','あ、この字、自分のだ。……どっちが表やったっけ。','room');
    }else{
      MX.say(s,lead,'引き出しの奥の、試料名だけ書いてある空箱。これ捨てていいやつ？　それとも……ものすごく小さい試料が入ってる？','room','大掃除の難問');
      MX.say(s,'me','……入れた本人に聞くしかない。あ、この字、自分のだ。','room');
    }
  }
  if(y>2&&date===11){
    MX.gain(s,'energy',15);
    MX.say(s,'me',y>=5?'あけましておめでとう、の下に「寝た？」って一行。みんな、ありがとう。':y===3?'年賀状に研究室のみんなの写真。新年早々、笑わせてくれるなあ。':'年賀状の隅に、手書きで「今年もご飯行こな」。さっそく返事しとこ。','home','元日の連絡');
  }
  if(y===1&&date===11){
    MX.gain(s,'energy',15);
    MX.say(s,'me','実験ノートの年号、また去年のまま書いてしまった。新しい年、最初の訂正印。','room','初書き');
  }
  if(date===22){
    const from=p||members(s).filter(a=>/^[MD]/.test(a.year)||a.year===B)
      .reduce((best,a)=>(s.bonds[a.id]||0)>(s.bonds[best]||0)?a.id:best,lead);
    t.valentineFrom=from;
    t.valentineYear=y;
    see(s,from);MX.bond(s,from,p?3:2);
    const line=(y===1?{
      ito:'この表紙、開けてみて。目次の代わりにチョコの味が書いてあるんよ。',
      yu:'中のコーヒー豆、僕が選んだんだ。かじると、ふわっと香りが広がるよ。',
      shiori:'三角のチョコ、二つ並べると正方形になるの。ほら、ぴったり！',
      rin:p==='rin'?'しましまチョコ、今日は二人分。こっちの端、持ってな。':null,
      gaku:'これ、鴨川のサギにそっくりでしょ。首が折れる前に写真、撮っておこうか。'
    }:{
      ito:'文庫本やと思った？　開けたらチョコやで。今日は好きなだけ、ゆっくり読んでな。',
      yu:'今日はカフェイン控えめの豆にしたんだ。チョコを食べて、今夜はよく眠れますように。',
      shiori:'三角のチョコ、大きい方はあなたの分。今日はちょっとだけ、おまけね。',
      rin:p==='rin'?'ホワイトとビター、交互に重ねてん。うちの手作り、今年は何段か当ててみて。':null,
      gaku:'チョコのサギ、今度は二羽並んでるよ。川でこんなふうに撮れたらいいなあ。'
    })[from]||(isJunior(s,from)?'先輩、いつもありがとうございます。これ、休憩のときにどうぞ！':'今日はバレンタインだね。はい、チョコどうぞ。休憩のときにでも食べてね。');
    const place=p?'cafe':'room';
    MX.say(s,from,(p===from&&winterLetters[from]?.[y-3]?.[0])||line,place,'バレンタイン');
    MX.say(s,'',gift(s,'valentine-chocolate'+(p?'-'+p:'')),place,'2月の差し入れ');
  }
  if(date===32){
    // The partner may have changed since February, or the player was away.
    const from=t.valentineYear===y?t.valentineFrom:'';
    if(from){
      const line=(y===1?{
        ito:'さっきはお返し、ありがとう。クッキーの箱に挟んであったメモ、しおりにしてもええ？',
        yu:'さっきのお返し、ありがとう。今、クッキーに合う豆を選んでるところ。次は一緒に飲もうね。',
        shiori:'さっきはありがとう。丸いクッキーに「三角のお返し」って書いてあって、ふふってなっちゃった。',
        rin:p==='rin'?'お返し、ありがとう。大事にしすぎて食べそびれんように、今から半分こしよ。':null,
        gaku:'お返し、ありがとう。あのサギの写真と一緒に、今日のクッキーもアルバムに入れとくよ。'
      }:{
        ito:'さっきはありがとう。お返しの箱を開けたら、春の香りがしたよ。桜、待ち遠しいなあ。',
        yu:'お返し、ありがとう！　桜のクッキー、一枚残しておいたよ。次は二人で食べようね。',
        shiori:'お返しのクッキー、ありがとう。桜の花びら、五枚並べてから食べたよ。写真、送るね。',
        rin:p==='rin'?'桜のクッキー、どこで見つけたん？　今度、うちも一緒に行きたいな。':null,
        gaku:'桜のクッキー、ありがとう。さっきの写真、見てくれた？　川岸のつぼみも、もうこんな色だよ。'
      })[from]||(isJunior(s,from)?'先輩、さっきはチョコのお返し、ありがとうございました！　さっそくいただきます。':'さっきはチョコのお返し、ありがとう。お茶をいれて、さっそくいただきます！');
      MX.say(s,from,(p===from&&winterLetters[from]?.[y-3]?.[1])||line,'home','ホワイトデーのメッセージ');
      see(s,from);MX.bond(s,from,2);
    }
  }
}
const careerGreeting='もう体調は大丈夫？　無理せんといてな。';
function careerLine(m){
  if(m.career.deferred)return '春からも、研究の話、聞かせ合おうな。今度、申請書を出す前にお互いのを読み合わへん？';
  if(m.career.route==='phd')return 'うちも博士に進むことにした！　'+({
    theory:'春からも一緒に学食に行こな。',
    home:'春からも隣の机、よろしくな。',
    beam:'春からも学食でお昼食べよな。',
    macro:'今度の学会で、お互いどんな研究するか話そうな。'
  })[m.lab];
  if(m.career.company)return '就職先、決めたんやね。おめでとう！　うちは博士に進むよ。会社の話もまた聞かせてな。';
  return 'うちは博士に進むことにした。今度、就活の話もゆっくり聞かせてな。';
}
// Life queues this reply after the player's September decision, not at week start.
function careerNews(s){
  const m=s.m;
  if(m.w<MX.at(2,9,4)||m.y!==2||!m.career.route||m.social.careerShared)return;
  m.social.careerShared=true;
  news(s,'rin',m.career.deferred?'春からも一緒':'進学の決意',(m.w>MX.at(2,9,4)?careerGreeting:'')+careerLine(m));
}
// The appointment and handover happen once, even after a student's absence.
function macroAppointment(s){
  const {m}=s,t=m.social;
  if(m.y!==1||m.lab!=='macro'||t.macroTransfer==='farewell'||m.w<MX.at(1,1,2))return;
  if(m.w>=MX.at(1,3,2)){
    if(!t.macroTransfer)MX.say(s,'me','樋口さん、4月から別の研究室で助教になるんや。机の上に段ボールが積んである。','room','引っ越しの支度');
    t.macroTransfer='farewell';
    MX.say(s,'mAssoc2','このファイル、ここに置いていくね。青い付箋は、僕が読んでも分からなかったところ。','room','樋口さんの引き継ぎ');
    MX.say(s,'me','えっ、青がいちばん多いじゃないですか！　分かったら連絡しますね。','room');
    MX.say(s,'mAssoc2','ぜひ。新しい研究室の学生と、こっちでも考えてみるよ。','room');
    return;
  }
  if(t.macroTransfer)return;
  t.macroTransfer='offer';
  const guests=['mAssoc2','macroPD','mAssoc','macroProf','sora','mC0'];
  const say=(actor,text,cake=false)=>{
    const q=MX.say(s,actor,text,'room',cake?'樋口さんのお祝い会':'樋口さんからの報告');
    q.appointmentParty={guests,honoree:'mAssoc2',cake};
  };
  say('mAssoc2','みんな、ちょっといいかな。4月から別の研究室で、助教に採用されることが決まりました！');
  say('macroProf','おお、樋口さん、おめでとう！　今日はみんなでお祝いしよう。');
  say('macroPD','ケーキ、切るよ。あれ、樋口先生、さっきから何回もプレートを読み返してるね。',true);
  say('mAssoc2','「樋口先生」って、まだ自分のことやと思えなくて。……ちょっと写真撮っていい？',true);
  say('me','私も撮ります！　樋口先生、ケーキを持ってこっち向いてください。おめでとうございます！',true);
}
// The whole beam group is in the room. A D1 on the January trip joins
// by video; the announcement still happens in January and never costs a turn.
function beamCelebration(s,remote=false){
  const m=s.m,t=m.social;
  if(m.lab!=='beam'||m.y!==3||t.beamTransfer||m.w<MX.at(3,1,2)||m.w>=MX.at(3,3,3))return;
  t.beamTransfer='offer';
  const guests=members(s).map(p=>p.id);
  const say=(actor,text,cake=false)=>{
    const q=MX.say(s,actor,text,'room',cake?'進藤さんのお祝い会':'春からは助教に');
    q.beamParty={guests,remote,cake};
  };
  if(remote)MX.say(s,'me','研究室からビデオ通話だ。みんな、進藤さんの机の前に集まってる。','lab','研究室からの着信');
  say('beamPD','みなさん、ちょっといいですか？　このたび、4月から別の研究室で助教に採用されることが決まりました！');
  say('beamProf','進藤さん、おめでとう！　今日はみんなでお祝いしましょう。ケーキは私が買ってきますね。');
  say('beamA','先生、おかえりなさい！　あっ、ケーキのプレートに「進藤先生」って書いてある！',true);
  say('me',remote?'こっちもマグカップを用意しました。進藤先生、おめでとうございます！　乾杯！':'それではみなさん、グラスを持って……進藤先生、おめでとうございます！　乾杯！',true);
  say('beamPD','みんな、ありがとう！　あっ、切る前に写真を撮らせて。「進藤先生」って書いてあるところ、家族に見せたくて。',true);
  say('beamPD','そうだ、あの青いノート。3月までに一緒に見直そうね。次のビームタイムは、みんなに任せるんだから。',true);
}
// Career news is shared by every lab, including theory, where the separate
// experimental mentoring story does not run. Reconcile old doctoral saves
// and weeks missed through absence without replaying scenes or rewards.
const newTopics={
  3:{rin:'同じ春、博士一年目',jun:'会社での初発表',sora:'材料メーカーの春'},
  4:{rin:'公募の話',jun:'新しい後輩',sora:'試作品の評価'},
  5:{rin:'論文の束',jun:'発表前夜',sora:'再現性の話'},
  6:{rin:'研究員の春',jun:'初めての出張指導',sora:'工場見学'},
  7:{rin:'新しい共同研究',jun:'後輩の発表',sora:'試作品のその後'}
};
const careerTopics={rin:'進学の決意',jun:'内定',sora:'修了後の進路'};
function doctoralNews(m){
  const t=m.social,current=m.y===3&&m.w<MX.at(3,4,3)?{}:newTopics[m.y];
  if(!current)return;
  for(const [id,key] of Object.entries(careerTopics)){
    if(t.reports[id]===key&&t.requests[id]!==key)(t.masterMail??={})[id]=key;
    if(current[id])t.reports[id]=current[id];
    else delete t.reports[id];
  }
}
// B4's two doctoral mentors are now alumni. A chair by the monitor
// and a graph with three stray points tie their stories to the new intake.
// Scheduled story beats don't cost a research week or draw from the game RNG.
function doctoralStories(s,day){
  const {m}=s,t=m.social,y=m.y,d=t.chair??={};
  const say=(who,line,title='',place='room')=>MX.say(s,who,line,place,title);
  if(m.lab==='beam'&&y===3){
    beamCelebration(s);
    const farewell=m.w>=MX.at(3,3,3);
    if(farewell&&t.beamTransfer!=='farewell'){
      if(!t.beamTransfer)say('me','進藤さんは四月から別の研究室の助教だ。引っ越しの箱の上に、見慣れた青いノートが載っている。');
      t.beamTransfer='farewell';
      say('beamPD','青いノートはここに置いていくね。最後のページに、もう一度測りたかったところ、描いといたよ。','最後の引き継ぎ');
      say('me','ここ、気になってたんです。この線、隣のバンドとつながってるのかなって。次の実験で確かめます！');
      say('beamPD','じゃあ、結果が出たら私にも送ってね。新しい研究室のメールアドレス、もうできたんだ。');
    }
  }
  const first=d.first;
  if(day===43){
    const words=[
      '座席表の自分の名前に「D1」。……4回生のときの俊輔先輩、まだD1やったんか。',
      '去年の4回生が、机の上に新しいノートを積んでる。表紙に「修士・一冊目」って、でっかい字で。',
      '「D3」。卒研の頃、文孝先輩の机に貼ってあったのと同じ札だ。あの人、こんなに早く春が来たんかな。',
      '新しい座席表に自分の名前を探した。あった。去年と同じ、窓から二つ目。……よし、始めよう。',
      'この机も今年で最後だ。引き出しの中に、次の人が使えるように新しいノートを一冊入れた。'
    ];
    say('me',words[y-3],'新しい座席表');
    if(y===3){
      say('rin','うち、後輩に「博士の人って、実験の結果だいたい予想つくんですか？」って聞かれた。ついてたら、昨日ちゃんと寝てるわ。',m.lab==='home'?'隣の机から':m.lab==='beam'?'講義棟で立ち話':'同期からのメッセージ',peerPlace(s,'rin'));
    }
  }
  if(y===4&&day===85){
    const atCafe=(actor,text,title='')=>{say(actor,text,title,'cafe').side=reunionTitle;};
    atCafe('me',reunion,reunionTitle);
    atCafe('jun','こっちに出張やって言ったら、森田もちょうど近くにおるって。これ、営業先で評判のお菓子。');
    atCafe('sora',suitRemark);
    atCafe('me','卒研の頃と同じ調子で話していたら、お茶がすっかり冷めていた。'+gift(s,'snack'));
    MX.bond(s,'jun',3);MX.bond(s,'sora',3);
  }
  // Introduce the new student before their first mentoring action is available.
  if(day===(m.lab==='macro'?41:101)){
    const kid=junior(s);
    if(kid?.year===B&&m.taYears?.[y]?.student===kid.id&&m.month===10){
      say(kid.id,'先輩、今日からここで卒研です。春の輪読で使ったノート、続きのページから使ってもいいですか？','輪読から卒業研究へ','lab');
      say('me','もちろん。7月に「確かめてみたい」って言ってたこと、最初のページに残しとこか。','','lab');
      MX.bond(s,kid.id,2);
    }else if(kid?.year===B){
      const questions=['先輩、ここの椅子、使ってもいいですか？','実験ノート、先輩たちのも見せてもらえるんですか？','この机の前の人、付箋を一枚残してくれてました。「困ったら隣へ」って。','初めて測ったデータって、みんなどこに保存してますか？','このノート、使っていいんですか？　ありがとうございます！'];
      say(kid.id,label(s,kid.id)+'です。'+questions[y-3],'新しい4回生','lab');
      say('me',['どうぞ。画面が見えるところまで、ぐっと寄せてな。','もちろん。字が読めんとこは聞いてな。たぶん、あるから。','あ、隣って自分か。いつでもどうぞ。','ここに自分の名前のフォルダを作ろう。もう一か所にも忘れずにな。','うん。最初のページ、日付と今日やったことで埋めてみよか。'][y-3],'','lab');
      MX.bond(s,kid.id,2);
    }
  }
  if(y===3&&day===102&&!first){
    const who=junior(s).id;
    d.first=who;
    const observation={
      home:'昨日と同じ温度に戻したのに、ここの三点だけずれてるんです。',
      macro:'同じ試料なのに、昨日は見えなかった小さい山があるんです。',
      beam:'昨日と同じ向きのはずなのに、ここの線、今日は二本に見えるんです。'
    }[m.lab];
    say(who,'先輩、ちょっといいですか？　'+observation,'モニターの前の椅子','lab');
    MX.ask(s,'me','ノートを開くと、隣でじっと返事を待っている。……困った。自分も初めて見る。',[
      choice('chair:honest','「ごめん、今は分からん。一緒に見よか」'),
      choice('chair:notes','椅子を引いて、昨日の記録から一緒に読む')
    ],'lab','後輩の目に映る自分');
  }
  if(y===3&&day===114&&first&&d.reply){
    const clue={home:'設定温度に着いてから測るまでの時間、三点だけ短かったです。',macro:'昨日と今日で、試料を載せた台が違ってました。',beam:'昨日の図、一枚だけ、隣の角度のデータを開いてました。'}[m.lab];
    say(first,clue+'ノートの余白に、今度確かめることも書きました。','余白のメモ','lab');
    say('me','ほんまや。ここ、見落としてた。……これ、うちの記録にも一欄足してええ？','','lab');
    d.found=true;
    MX.bond(s,first,3);MX.gain(s,'analysis',2);
  }
  if(y===3&&day===122&&first&&d.reply){
    const visited=(s.history||[]).some(h=>h.title==='酒林 俊輔を訪ねる');
    say('me',visited?'俊輔先輩、4回生のとき「ここに座ったら画面がよく見えるで」って椅子を引いてくれたの、覚えてます？':'俊輔先輩、4回生の頃、先輩の周りにいつも椅子が集まってたの、ふと思い出して。','久しぶりの通話','home');
    say('haru','あの、座るとギイって鳴るやつ？　覚えてるで。あれ引いて、ノート見せてもろてる間に、必死で考えてたんよ。','','home');
    say('me','えっ。ずっと、何聞かれても答えられる人やと思ってました。','','home');
    say('haru','あはは。君ら帰ったあと、夜中に論文探して、朝いちばんに「昨日のあれやけど」って。……覚えある？','','home');
    say('me','……先週の自分の話みたいや。','','home');
    d.called=true;MX.bond(s,'haru',3);
  }
  if(y===4&&day===102&&first&&d.reply){
    const kid=junior(s).id;
    say(kid,'すみません。昨日と同じように測ったつもりなんですけど……。','ひとつ隣の席から','lab');
    say(first,d.reply==='honest'?'うーん、ごめん、今は分からん。一緒に見よか。':'そこの椅子、こっちに寄せて。昨日の記録から一緒に読もか。','','lab');
    say('me','……今の、去年の自分と同じやん。','','lab');
    say(first,'先輩、去年ああ言ってくれて、ほっとしたんですよ。てっきり怒られると思ってたから。','','lab');
    d.echo=true;MX.bond(s,first,4);MX.gain(s,'talk',2);
  }
  if(y===5&&day===103){
    const kid=junior(s).id;
    say(kid,'先輩、実験がうまくいかんかった図って、どうしてますか？　ノートに貼ると失敗ばっかりで……。','三つの点','room');
    say('me','4回生の頃、'+(m.lab==='home'?'':'固体量子研の')+'文孝先輩が相図を眺めててな。線からちょっと外れた三つの点、ずいぶん長いこと気にしてた。……あれ、どうなったんやろ。聞いてみよか。');
    say('chihiro','あの三点？　覚えてるよ。測定がおかしいのか、僕の引いた線がおかしいのか。博士論文の締切ぎりぎりまで決められなくて。','その晩、文孝先輩からの返信','home');
    say('chihiro','最後に役に立ったの、やり直す前の図なんだよ。捨てなくてよかった。','','home');
    say('me','ノートをしまいかけて、さっきの子に「明日、消す前の図も見せて」と送った。','','home');
    d.threePoints=true;
  }
  if(y===5&&day===122&&first&&d.echo){
    say(first,'先輩、今、何か困ってません？　さっきから同じところ、ずっと拡大したり戻したりしてますよ。','空いた椅子');
    say('me','……ばれた？　ちょっとここ、見てくれる？');
    say(first,'はい。あ、椅子、持ってきますね。');
    say('me','ギイ、と音がした。今度は、自分が相談する番か。');
    MX.bond(s,first,5);MX.gain(s,'energy',10);d.returned=true;
  }
  if(y===6&&day===102&&first&&d.echo){
    say(first,'D1になって初めて教えるゼミ、準備してたら徹夜しそうで。先輩、あの頃どうしてました？','ノートの貸し借り');
    say('me','同じやったよ。あした一緒に練習しよか。自分も、一回聞いてほしい話があるんよ。');
  }
  if(y===7&&day===102&&first&&d.echo){
    say(first,'いまの4回生に、最初に作った記録の表を渡しときました。書く欄、あの頃の倍になってますよ。','引き継がれた表');
    say('me','あ、また増えてる。今度は自分が教わらなあかんなあ。');
  }
}
function memory(s){
  const d=s.m.social?.chair;
  if(!d?.first||!d.reply)return '';
  const who=label(s,d.first).split(' ')[0]+'さん';
  return d.returned?'4回生の'+who+'に椅子を引いたあの日。二年後、悩んでいる自分の隣に椅子を持ってきたのは、'+who+'だった。':
    d.echo?who+'が、去年の自分と同じ言葉で、4回生に声をかけていた。':
    d.called?'何でも知っていると思っていた俊輔先輩も、みんなが帰ってから論文を探していた。':who+'と初めて二人で首をひねった実験ノート。';
}
function week(s){
  const m=s.m, t=m.social;
  if(m.absentSince!=null&&m.partner&&t.returnGreeting!==m.w){
    t.returnGreeting=m.w;
    const together=here(s,m.partner);
    MX.say(s,m.partner,together?'おかえり。今日は一緒に帰ろうか。':'おかえり。今日はもう、ゆっくりしてね。また声が聞けたらうれしいな。',together?'room':'home','復帰の日に');
  }
  const day=m.month*10+m.week;
  if(m.y>=3){
    doctoralNews(m);
    if(day===41){t.valentineFrom='';delete t.valentineYear;}
  }
  seasonal(s);
  macroAppointment(s);
  if(m.lab!=='theory'){if(m.y<=2)campusStories(s,day);else doctoralStories(s,day);}
  if(m.y===1){
    if(day===73&&m.lab==='theory')news(s,'sora','試料合成に成功','やっとできた！　回折のピークが全部そろったよ。構造が決まったら、バンド計算の相談に乗ってくれへん？');
    else if(day===73)news(s,'sora','試料合成に成功','やっとできた！　回折のピーク、全部そろったよ。気になる結晶が二つあるんや。'+
      (m.lab==='macro'?'時間があれば一緒に調べてくれへん？':'今度、こっちの大学で一緒に測ってくれへん？'));
    if(day===73&&m.lab!=='theory')t.sample=1;
    if(day===91)news(s,'jun','学会の前日練習','発表練習したら、最後のスライドまでたどりつかんかった。思い切って図を二枚減らしてみる。');
    if(day===93)news(s,'jun','学生優秀発表賞','賞状もらえた！　消した図を予備に回したら、質疑でちょうどそこを聞かれたんよ。');
    if(day===114)news(s,'rin','初投稿','投稿ボタン、押してきた！　先生も横で見守ってくれてたのに、一回ログインし直しになって、二人でずっこけたわ。');
    if(day===13)news(s,'rin','査読の返事','図をもう一枚、同じ条件で比べてほしいんやって。あのとき測っておいて助かったわ。');
    if(day===33)news(s,'rin','論文採択','さっき採択のメール来た！　読み間違えてへんか不安で、何回も一行目読んでる。');
  }else if(m.y===2){
    if(day===43){
      news(s,'rin','初めての掲載','掲載されたよ！　自分の名前、検索したらちゃんと出てくるんやね。');
      paperCake(s,'rin');
    }
    if(day===54)news(s,'jun','内定','第一希望から連絡きたよ。面接でいちばん盛り上がったの、装置が動かんかった日の話やった。');
    if(day===103)news(s,'sora','修了後の進路','春から材料メーカーで働くことになった。試料の写真、面接で見せたら説明が止まらんくなってさ。');
  }
  if(day===52&&m.y===1&&!s.flags.met_gaku){
    s.flags.firstMeeting_gaku={week:51+m.w,place:'鴨川の河原'};
    see(s,'gaku');MX.bond(s,'gaku',3);
    MX.say(s,'gaku','あっ、一歩だけ待ってください。……撮れた！　驚かせてごめんなさい、水野岳です。足元の水面に、雲とサギがちょうど並んでたんです。見ます？','river','鴨川の飛び石で');
  }
  t.upcoming=t.upcoming.filter(o=>{
    if(o.w>m.w)return true;
    const msgs={
      read:m.lab==='theory'?'参考文献、付録の式まで追ってみました。あの項を省いていい条件が書いてあったんです。':'参考文献、ちゃんと条件の表まで見ました。本文だけじゃ気づかないところに、試料の違いが書いてあったんです。',
      show:'教わった順に、条件の欄を一つずつ見直しました。先輩、最後の確認だけお願いします！',
      solve:'ノートの前のページを見返したら、違うところを自分で見つけられました。次の人のために、チェック欄を作ってみました。'
    };
    const present=members(s).some(x=>x.id===o.id);
    const msg=!present?'卒業前に相談したときのメモ、引き継ぎノートにも写しておきました。ありがとうございました！':
      t.mentored[o.id]>=2?'あの比較の図、原稿の最初に持ってきました。条件をそろえた理由も書きましたよ。':msgs[o.kind];
    MX.say(s,o.id,msg,present?'lab':'home','後輩からの報告');
    MX.gain(s,o.kind==='show'?'energy':o.kind==='read'?'analysis':'exp',o.kind==='show'?7:1);
    return false;
  });
  if(m.y<=2&&(day===82||day===123)&&t.visit!==m.y&&MX.roll(s)<.58){
    const alumni=visitingAlum(s);
    t.visit=m.y;
    const present=gift(s,m.y===1?'error-drill':m.lab==='theory'?'oral-drill':'workshop');
    MX.say(s,alumni,visitLine(s),'room',visitTitle);
    if(t.met[alumni]==null)see(s,alumni);
    MX.say(s,'',present,'room');MX.bond(s,alumni,3);
  }
  // One invitation per course. Checking for a new doctoral invitation
  // must not change the random sequence for experiments and other events.
  const flyer=m.doc?'doctorFlyer':'flyer';
  const eligible=m.doc?m.doc.career?.pending==null&&!globalThis.MOverseas?.away(s):m.w>6&&m.w<86;
  if(eligible&&!m.force&&!t[flyer]&&MX.roll(m.doc?{seed:s.seed^Math.imul(m.w,0x85ebca6b)}:s)<.007){
    const again=m.doc&&t.flyer;
    t[flyer]=true;
    const text=again?'この金色のカプセルの絵、見覚えがある。修士のときにも机に置いてあった「夢の一夜の研究合宿」のチラシや。今回も参加無料か。……行ってみる？':
      '机の上に「夢の一夜の研究合宿、参加無料！」と書かれたチラシが置いてある。差出人の名前の代わりに、金色のカプセルの絵が一つ。……行ってみる？';
    MX.ask(s,'',text,[choice('camp','参加してカプセルを開ける'),choice('pass','そっと机に戻す')],'room','謎のチラシ');
  }
}
const chats={
 mAssoc2:['あ、この付箋？　同じ結晶の論文でも、どの向きに磁場をかけたか余白に書いてあるよ。','先生に「この図、見覚えある」って言われてね。探したら、僕が生まれる前の論文に載ってたよ。'],
 macroPD:['試料を貼るときだけ息を止めてるんだって。自分では気づかなかったなあ。','こっちの写真、試料の端が少し浮いてるでしょ。貼り直して、もう一度測ってみようと思って。','ひずみを戻しても、磁化が少し残るんだ。装置のほうがちゃんと元に戻ってるか、確かめないとね。'],
 beamPD:['出張の夜食って何を持っていく？　私、前にお箸を忘れて、売店が開くまでカップ麺を眺めてたの。','このバンド、ここで途切れて見えるよね。光の偏光を変えたら、続きが見えるかな。','同じ角度をもう一度測るか、別の方位に移るか。残り二十分って言われると、いつも迷うの。'],
 rin:['長い実験のとき、引き出しにお菓子入れとくんよ。うちの分と、手伝ってくれる誰かの分。','「転移温度、どこで決めましたか」って聞かれたらどう説明する？　図の上に印つけてみて。','印刷したら赤と緑が同じ灰色になった。丸と三角、使い分けることにしよか。'],
 jun:['発表練習で、まず最後の一言だけ聞いてくれる？　聴いた人にこれだけ持って帰ってほしいんよ。','「いい質問ですね」って、考える時間が少し増える気がする。今のうちに返事、三通り考えよ。','グラフを説明するとき、右手にペン、左手にマイク。スライドは誰が送るんやろ……。'],
 sora:['試料につけた名前は覚えてるのに、どの箱にしまったか忘れた。写真、撮っといてよかったよ。','炉から出したときの顔、写ってるやろ。結晶が育つと、僕の笑顔も大きくなるんや。','図の凡例を短くしたいんやけど、条件をどこまで省略できるかな。一緒に見て。'],
 maeno:['前に見せてもらったグラフ、縦軸の範囲を変えてみたんです。小さな肩、見えますか？','石川先生が、卒業するまでにこのノートを使い切ってみろって。今ちょうど半分です。'],
 beamD:['今回の出張の荷物、開けた順としまった順を書いておこう。次に忘れ物をするの、たぶん私だから。','ずっと測定室にいると外のお天気がわからないね。休憩がてら、空を見てこようか。','強度の濃淡を変えたら、すっと一本線が見えてくる。元のデータにもちゃんとあるか、見てみよう。']
};
const docChats={
  mAssoc2:['学生と読んでる論文にね、僕が青い付箋を貼ったところの答えが書いてあったんだ。あとで送るよ。','「先生、ここが分かりません」って聞かれてさ。二人で式を追ったら、本文の符号が逆やったんよ。','学生が発表するのを客席で聞くほうが、自分で話すよりずっと緊張するね。'],
  macroPD:['この小さい結晶、電極を付けるだけで朝が終わった。でも一回で全部ついたよ。ちょっと見ていかない？','うちの実験ノート、接着剤を混ぜた日の天気まで書いてあるよ。梅雨の時期に限って固まり方が違ってね。'],
  beamPD:['新しい研究室で、学生に「先生」って呼ばれたんだ。思わず後ろを振り向いちゃったよ。','あの青いノート、そろそろ二冊目かな。こっちでも使い始めたよ。色まで同じの、買っちゃった。','今度の学会で会えそう？　新しく測った図、見ながら話したいな。'],
  rin:['発表の朝ってさ、決まって新しい説明を思いつくんよ。昨日のうちに思いついてほしかったなあ。','今になって、初めての論文を読み返すの、ちょっと勇気いるわ。よくこんな図で通ったなあ。','「分からんかったらいつでも聞いて」って送ったあと、分からんかったらどうしようって考えてた。'],
  jun:['入社して初めての報告会、また時間が足りんかった。何年たっても、最後のスライドが遠いなあ。','会社でもな、発表練習に付き合ってくれる同期ができたんよ。そっちはどう？','「最近うまくいってますか」って聞かれたら、どこから話す？　こっちは一時間はかかりそう。'],
  sora:['会社で最初に役に立ったの、試料の箱に何を書くか決めとくことやった。覚えてる？　僕の机の上。','学生の頃の試料の写真、今見てもどれがどれか分かるで。思ったよりちゃんと記録してたんやな。','仕事でも同じ条件でもういっぺんって言われると、ちょっと緊張する。'],
  maeno:['他の分野の人が、自分の図を全然違う順番で読んでて。面白くて、横で聞いてたんです。','卒研で使ってたノート、見返したら、まだ気になることがいくつも残ってました。'],
  beamD:['実験の荷造り、懐かしいな。あの頃は鞄を開けただけで、何の測定か分かったんだよね。','あの施設、食堂のメニュー変わったのかな。実験がうまくいくと、いつも同じの食べてたなあ。']
};
const highlights={
 '公募の話':'先輩たち、いつの間に応募書類を書いてたんやろ。何をやりたいか、一行目でもう止まってる。',
 '新しい後輩':'うちにも新人さんが来てね。ちゃんと説明しようと思うと、自分がどこで分かってないか分かるんよ。',
 '試作品の評価':'試作品ができるたびに、学生の頃の測定ノート、もう一回見たくなるんよ。あの頃の僕、ちゃんとメモしてたかな。',
 '論文の束':'博士論文のために印刷した文献、机に積み上げてみたら隣の人が見えんようになった。',
 '発表前夜':'発表の前の晩、カラオケで練習してた子、おったやろ。あれ、今も出張先でたまにやるんよ。',
 '再現性の話':'同じ試料を二つって言われると、前のほうが良かったらどうしよって思う。これ、学生の頃から変わらんな。',
 '同じ春、博士一年目':'「質問ある？」って聞く役が回ってきた。こっちがいちばん聞きたいこと、ぎょうさんあるのにな。',
 '材料メーカーの春':'社内の人、良い試料が一個できても、次に「で、あと何個できそう？」って聞いてくるんよ。',
 '会社での初発表':'初めての社内発表、持ち時間三分やって。学会のスライド、最初の一枚で終わってまうなあ。',
 '研究員の春':'今日、新しい机に引き出しがついてないって気づいてん。お菓子、どこにしまおかな。',
 '初めての出張指導':'新人と出張してきたんよ。発表は三分でって言ったら、ほんまに三分ぴったり。こつを教えてもらったわ。',
 '工場見学':'大学生が工場見学に来てな。結晶を何個作るか聞かれたんやけど、僕も入社するまで想像つかへんかったわ。',
 '新しい共同研究':'今度の共同研究、うちが最初に提案したんよ。研究員になってから集めた図、やっと人に見せられるわ。',
 '後輩の発表':'後輩が発表しとるの見てたら、時間内に終わるか気になってなあ。昔、うちの先輩もこんな気持ちやったんかな。',
 '試作品のその後':'最初の年に試作してた材料、やっと製品になるんや。仕様書を開いたら、僕が測った値が載ってた。',
 '初投稿':'雑誌の候補を三つ並べて、読んでくれそうな人の名前を横に書いたんよ。誰に届けたいか、決めやすかったわ。',
 '査読の返事':'いちばん厳しい質問、答えを書いてたら本文に足したくなってきた。そこ、読者も引っかかるよね。',
 '論文採択':'いま「おめでとう」のメールが共著の先生から順番に届いてる。やっとほんまやって思えてきた。',
 '初めての掲載':'リンク、お母さんに送ったら「名前は読めた」って。今度帰ったら図を見せようかな。',
 '学生優秀発表賞':'質疑で分からんかった質問は、あとで相手のポスターまで聞きに行ったよ。今度の実験に使えそうなんだ。',
 '進学の決意':'博士に進んだら、一度は自分で提案したテーマを最後まで追ってみたいな。',
 '内定':'最終面接で「最近悔しかったこと」って聞かれてさ。大会で負けた話も浮かんだけど、実験の失敗にしてよかったわ。そこから話が弾んでん。',
 '試料合成に成功':'きれいな面が一つでも出てると、写真撮るだけで一日終わるんや。二つの試料、一緒に測ってみよう。',
 '転移幅の比較':'この前測った二つ、同じ温度の目盛りで見比べてみたいな。図ができたら見せてくれへん？',
 '共著の原稿':'送ってくれた図、試料の写真と並べてみたよ。本文にも測定条件を書いとくね。',
 '共著の査読':'あの図、初めて見る人にも伝わるかな。査読の返事が来るまで、ちょっとそわそわするなあ。',
 '共著の修正':'査読者のコメント、一つずつ読み直してる。修正したら、もう一度原稿を送るね。',
 '共著の採択':'あの二つの結晶、測ってみてよかったわ。校正が来たら図も一緒に確認しよか。',
 '共著の掲載':'あの結晶の写真、論文と並べてみたよ。違いが分からんって二人で首をかしげてたの、懐かしいな。',
 '修了後の進路':'結晶を一つ作るのと、同じのを百個作るのって、考えることが全然違うらしい。春から楽しみや。'
};
function analysisAdvice(s){
    const t=s.m.social,id='nagi',n=t.theoryVisits||0;
    const lines=[
      ['この式、急に出てきたように見えるよね。後ろの引用、もう一つさかのぼってみよっか。','元の論文に、途中の計算が一ページ丸ごと載っていた。円と一緒に追うと、あっさり読めた。'],
      ['この二本、同じ文字を別の意味で使ってるよ。記号をそろえて、余白に書いてみようか。','別々の式に見えてたのに、記号をそろえたら同じことを言ってた。論文の端に小さな対応表を作った。'],
      ['この近似、どこまで使えるかな。脚注の小さい字、そこに大事なことが書いてあるよ。','測った温度の範囲と、計算が成り立つ範囲をノートに並べた。次から脚注も飛ばさずに読もう。']
    ][n%3];
    t.theoryVisits=n+1;see(s,id);
    if(s.m.lab==='theory'&&s.m.projects[s.m.active]?.kind==='theory')MTheory.discuss(s);
    const place=peerPlace(s,id);
    MX.say(s,id,lines[0],place,place==='home'?'円と通話しながら解析':'理論研の円に相談');
    MX.say(s,'me',lines[1],place);
    MX.gain(s,'read',3);MX.gain(s,'study',1);MX.bond(s,id,4);
}
function crystalProgress(m){
  const paper=m.papers?.find(p=>!p.first&&p.who==='sora'&&p.title===crystalTitle);
  if(paper){
    const journal=paper.journal||'投稿先';
    const byStatus={
      draft:['共著の原稿','図と解析を共有した。森田が原稿をまとめている。'],
      review:['共著の査読',journal+'に'+(paper.round?'再投稿':'投稿')+'した。査読の返事を待っている。'],
      major:['共著の修正','追加の検証を求められた。森田が査読の指摘に対応している。'],
      minor:['共著の修正','森田が査読の指摘をもとに原稿を直している。'],
      accepted:['共著の採択',journal+'に採択された。掲載を待っている。'],
      published:['共著の掲載','「'+crystalTitle+'」が'+journal+'に掲載された。']
    };
    if(byStatus[paper.status])return byStatus[paper.status];
  }
  return [null,['試料合成に成功',m.y>2?'森田が修士の頃に測った結晶の記録を、通話で見比べよう。':
      m.lab==='macro'?'測定の相談が届いた。森田の結晶を一緒に調べよう。':'森田から測定の相談が届いた。マクロ量子研を訪ねて二つの結晶を比べよう。'],
    ['転移幅の比較',m.y>2||m.lab!=='macro'?'測定済み。解析結果を図にまとめて森田に送ろう。':'測定済み。次は解析結果を伝えよう。'],['共著の原稿','図と解析を共有した。']][m.social.sample];
}
function latest(m,id){
  const key=m.social.reports[id];
  return id==='sora'&&key==='試料合成に成功' ? crystalProgress(m)?.[0]||key : key;
}
// Keep a single shared lesson per person and year. No extra roll and no
// recurring bonus for repeatedly opening the same contact card.
const tips={
  mAssoc2:['参考文献の図は、キャプションも一緒に保存しておくといいよ。測定条件がそこにしか書いてないこともあるからね。','同じ記号でも論文によって定義が違うことがあるよ。式の前後も見てみよう。'],
  macroPD:['試料にひずみをかける前と、ゼロに戻したあと。両方の値をノートに残しておくと、ずれに気づきやすいよ。','端子を付けたら、配線も一緒に写真に残しておこう。次に向きを変えるとき、助かるよ。'],
  beamPD:['バンドが二本に見えたところ、元の強度曲線にも山が二つあるか見てみようか。','測定の最初と最後に同じ角度で撮った図、重ねてみて。少しずつずれたところが分かるよ。'],
  rin:['前に比べた二枚のグラフ、目盛りをそろえたら違うところがすぐ分かったんよ。いっぺん試してみて。','測定順に色をつけてみたら、少しずつずれてることに気づいてん。何か変やなって思ったら、おすすめやで。'],
  sora:['結晶の写真、定規も一緒に写すとええよ。後で大きさを知りたいとき、いちいち箱を開けんで済むし。','うまくいかんかったときの記録も残しとこ。僕、前と同じ失敗をしそうになって、ノートに助けられたんよ。'],
  jun:['図を出したら、一回だけ客席を見るんよ。次の話に移っていいか、顔を見てると案外分かるで。','質疑のとき、一回だけ相手の質問を言い直してみて。自分も落ち着くし、聞き違いにも気づけるで。'],
  nagi:['式の両辺で単位が合うか、最初に見るとええよ。それだけで読み落とした記号に気づくことがあるんよ。','この式をどこまで使っていいかって、意外と図の説明に書いてあるんよ。本文と行ったり来たりしてみよっか。'],
  maeno:['新しい論文を探すとき、気に入った一報を誰が引用したかも見てます。意外なところにつながってて。','同じ記号でも定義が違うことがあって。先に表にしておくと、そのあと読み比べるのが楽ですよ。'],
  beamD:['色の目盛り、同じ値にそろえてから並べてみてね。別々に調整すると、強度の差が見えなくなることがあるから。','弱い信号は、隣の角度のデータにも続きがあるか見てみよう。一本だけ眺めてると、なかなか分からないよね。']
};
function canShare(s,id){
  if(!tips[id]||s.m.social.shared?.[id]===s.m.y||(s.bonds[id]||0)<12)return false;
  // Let a classmate finish their news before inviting a new topic.
  const update=latest(s.m,id);
  if(update&&highlights[update]&&s.m.social.requests[id]!==update)return false;
  const p=profile(s,id);
  return p&&(p.gains[p.focus]>=5||p.stats[p.focus]>=55);
}
const crystalTips=[
  '格子定数、論文に二通り出てない？　模型で使うなら、どの温度で決めた値かも見とくとええよ。',
  '結晶の絵に単位胞を描いてみて。模型で隣って呼んでる原子がどれか、僕も知りたいんよ。'
];
// Share the current research question, even if the player has changed
// projects since the last call. These conversations replace a small-talk
// line and use exactly the same weekly gain and random stream.
const peerQuestions={
  orders:'二つの秩序のエネルギーが近いとき、どっちが実現するか',
  gap:'超伝導ギャップの節を、どの測定で見分けるか',
  topology:'表面に由来するバンドと結晶内部のバンドをどう見分けるか',
  multipole:'磁化率に異常が出なくても、四極子の秩序をどう見つけるか',
  predict:'計算で転移温度が高くなる組成の結晶を、実際に作れるか',
  highTc:'50 K付近の緩和率とナイトシフトの変化を同じ模型で説明できるか',
  response:'電流を逆にしたとき、周波数シフトのどの成分が反転するか',
  photo:'計算したバンドが、実験で通った波数の経路でどう見えるか',
  state:'超伝導になると、励起スペクトルの山がどう変わるか',
  compound:'置換量を変えると、なぜ転移温度が下がるのか',
  pressSC:'圧力で磁気秩序が弱くなるところと、超伝導が現れるところが重なるか',
  splitting:'磁場を変えると二本の共鳴線の間隔がどう変わるか',
  current:'電流で共鳴線が動いたとき、発熱の影響をどう見分けるか',
  nmr:'共鳴線の位置と緩和率の変化が、同じ温度で起こるか',
  newnmr:'低温で共鳴線が増えたら、別の核サイトの信号とどう見分けるか',
  ac:'交流磁化率の変化から転移温度をどこで読み取るか',
  pressure:'圧力だけを変えたとき、抵抗が落ちる温度がどう動くか',
  metal:'抵抗がゼロになる温度と反磁性が現れる温度がそろうか',
  magnet:'磁化のピークと抵抗の傾きの変化が同じ温度で起こるか',
  fieldpeak:'磁場とともに抵抗の落ちる温度がどう動くか',
  synth:'育てた結晶が狙った構造か、回折図のどこで判断するか',
  piezo:'引っ張るときと圧縮するときで、磁化の変化に差があるか',
  resist:'試料が変わっても抵抗の異常が同じ温度で出るか',
  arpes:'バンドが見えなくなったところで、光の当て方の影響をどう見分けるか',
  bandshift:'同じ方向で温度だけ変えたとき、バンドがどれだけ動くか',
  anisotropy:'温度をそろえたとき、結晶の向きで分散がどう変わるか'
};
function peerResearch(s,id,n,place){
  const m=s.m,p=m.projects?.[m.active];
  const question=p&&(peerQuestions[p.key]||peerQuestions[p.kind]);
  if(n<2||!question||![2,4].includes(n%5))return false;
  const turn=(Math.floor(n/5)*2+Number(n%5===4))%4;
  const fig=p.figs?.at(-1),name=fig?.specialName||fig?.title;
  let ask,reply;
  if(turn===0){
    ask={
      sora:p.kind==='theory'?'「'+p.title+'」の模型に入れる格子定数、結晶のどの長さやろ？　単位胞の絵を描きながら聞いてもええ？':
        '「'+p.title+'」、僕なら試料の違いが気になるなあ。いちばん確かめたいのはどこ？',
      rin:'「'+p.title+'」の話、うちにも聞かせて。何と何を比べたら、答えに近づくんやろ？',
      jun:'「'+p.title+'」、もし発表の最初に一つだけ問いを出すなら、どう言う？',
      nagi:'「'+p.title+'」で、論文を読んでもまだ気になってること、ある？　一緒に考えよか。'
    }[id]||'「'+p.title+'」は今どこが気になってる？';
    reply=(id==='sora'&&p.kind==='theory'?'まず隣の原子までの距離と、結晶が繰り返す長さを区別してみよう。':'')+question+'。そこを確かめたいんだ。';
  }else if(turn===1){
    ask=name?'「'+name+'」の図、どこから見ると分かりやすい？':'「'+p.title+'」の最初の一枚、どんな図にしたい？';
    // The last panel may show a different observable than the main question.
    reply=!name?'「'+question+'」を考えたいから、まずは何を横軸にするか、ノートに下書きしてみるよ。':
      /緩和率|1\/T/.test(name)?'まず低温側を見てほしい。緩和率の下がり方を比べたいから、縦軸と横軸を対数にした図も用意しようかな。':
      /磁化/.test(name)&&p.kind!=='theory'?'どちら向きに磁場をかけたか、先に説明しようかな。結晶の絵に矢印を描けば伝わりそう。':
      /回折/.test(name)?'まずピークの位置だね。計算した位置に目印を付けて、余分なピークがないか一緒に見てほしい。':
      /ARPES|バンド分散/.test(name)?'この図が結晶のどの向きに対応してるか、波数空間の地図に測定経路を描いてみるよ。':
      'まず軸と単位かな。比べたい条件に印を付けてから、どこに注目してほしいかを説明してみるよ。';
  }else if(turn===2){
    ask='「'+p.title+'」で、今の説明が正しいか確かめるなら、何を変えてみる？';
    reply=p.kind==='theory'?'同じ条件で計算手法だけ変えてみたい。近似のせいで現れる特徴かもしれないから。':
      p.kind==='arpes'?'温度と向きを固定して、まず同じ波数の経路をもう一度たどってみたい。':
      '一度、最初と同じ条件に戻したいな。時間がたつだけで変わる分を見ておきたい。';
  }else{
    ask='もし後輩が明日から「'+p.title+'」を引き継ぐとしたら、何をいちばんに伝える？';
    reply='「'+question+'」って、最初に迷ったところから話そうかな。うまくいった手順だけ残しても、何のためか分からないもんね。';
  }
  MX.say(s,id,ask,place,'研究の続きを相談');
  const q=MX.say(s,'me',reply,place);
  if(turn===1&&name)q.figure={project:m.active,index:p.figs.length-1};
  return true;
}
function exchange(s,id){
  const t=s.m.social,share=canShare(s,id);
  MX.gain(s,interests[id],share?3:2);MX.gain(s,'energy',10);MX.bond(s,id,4);
  if(share){
    (t.shared??={})[id]=s.m.y;
    const advice=id==='sora'&&s.m.lab==='theory'?crystalTips:tips[id];
    MX.say(s,id,advice[(s.m.y-1)%advice.length],peerPlace(s,id),'最近覚えたコツ');
  }
  see(s,id);
}
function peer(s,id){
  const t=s.m.social, key=latest(s.m,id), n=t.chat[id]||0;
  const place=peerPlace(s,id);
  const follow=key&&highlights[key]&&t.requests[id]!==key;
  if(!follow&&peerResearch(s,id,n,place)){
    exchange(s,id);t.chat[id]=n+1;
    if(id==='rin')offerDate(s,id,place==='home'?'home':'river');
    return;
  }
  if(id==='nagi'){
    const lines=[
      place==='home'?'写真、届いた？　こっちの黒板、式でいっぱいでね。最後の一行を書くのに椅子持ってきたんよ。':'黒板が一面、式で埋まっててね。最後の一行だけ、手が届かんくらい上に書いてあった。',
      '午前中ずっと計算して、答えはゼロ。……でも、ゼロになる理由がやっと分かったんよ。',
      s.m.lab==='theory'?'この前のゼミの図、もう一回見せてくれへん？　黒板の式と並べてみたいねん。':
      place==='home'?'今度、ゼミで使った図を画面で見せてくれへん？　実際にどんな形のデータが出るのか見てみたい。':'そっちのゼミ、今度のぞきに行ってもいい？　実際にどんな形のデータが出るのか見てみたい。'
    ];
    const alumni=isAlumnus(person(s,id).year);
    const current=alumni?['今の職場、廊下にも黒板があってね。昼ごはんに行くつもりが、気づいたら計算してた。',s.m.lab==='theory'?'久しぶりに学生の頃のノートを見たら、余白に二人で書いた式が残ってたんよ。':'久しぶりに学生の頃のノート見たら、余白にそっちの実験の絵が描いてあったんよ。','送ってくれた図、今開いたよ。画面、ちょっと大きくしてくれる？']:lines;
    MX.say(s,id,current[n%current.length],place,alumni?'研究員になった円と通話':'理論研の円とひと休み');
    exchange(s,id);t.chat[id]=n+1;
    return;
  }
  const lines=(id==='beamPD'||id==='mAssoc2'?movedPostdoc(id,person(s,id).year):s.m.y>2)?docChats[id]:chats[id];
  const text=follow&&s.m.lab==='theory'&&key==='試料合成に成功'?
    '結晶の構造が決まったよ。計算でどんなバンドが出そうか、今度一緒に考えてくれへん？':
    follow?highlights[key]:lines[n%lines.length];
  MX.say(s,id,text,place,follow?'この前の話の続き':place==='room'?'休憩室のひとこま':place==='classroom'?'講義棟で待ち合わせ':'ノートを広げて通話');
  exchange(s,id);
  if(follow){
    const counts=t.followUps??={};
    counts[id]=(counts[id]??Number(!!t.requests[id]))+1;
    t.requests[id]=key;
  }else t.chat[id]=n+1;
  if(id==='rin')offerDate(s,id,place==='home'?'home':'river');
}
// Invitations are browsable until a study session is chosen. Only the final
// answer takes this week's action. The queue itself survives a mid-menu save.
function reserveWeek(s,id,title){
  const m=s.m;
  if(m.stage!=='plan'||m.force||m.life?.shopping)return false;
  MX.beginAction(s,'social:'+id,title,'social');
  return true;
}
const staff=p=>['助教','准教授','教授'].includes(p.year);
const facultyNotes={
  theoryProf:['analysis','talk','模型の近似','この式から相互作用を一つ外すなら、どれを選ぶ？　外しても残るものは何やろ。','まず遠くの相手との結合を切ってみます。それでも同じ秩序が出るか、図を並べてみたいです。'],
  thAssist:['exp','read','計算の収束','最後の桁が動かなくなったね。初期値を変えても、同じ答えにたどり着くかな？','初期値は一つしか試してませんでした。論文の条件を読み直して、違うところからも計算してみます。'],
  prof:['read','talk','論文の読み方','この論文の結論、どの図が決め手やと思う？　その図を抜いたら、どこまで言えるやろ。','二枚目かな……。一枚目だけだと、別の解釈もできそうです。'],
  azusa:['exp','analysis','測定の記録','一年後に同じ図を描くとしたら、ノートのどこを見る？','あ、ファイル名だけだと足りない。どの列を使ったかも残します。'],
  macroProf:['study','talk','研究の狙い','その予想が外れたら、次は何を調べようか。','試料の違いでも同じことが起きるのか、確かめたいです。'],
  mAsst:['exp','read','試料の履歴','論文のこの試料、うちのと何が違うか探してみて。','作り方が補足資料に載ってました。ここ、読み飛ばしてました。'],
  mAsst2:['analysis','exp','図の見比べ方','同じグラフに載せる前に、一つだけ確かめて。縦軸の単位は？','あっ、こっちは試料の重さで割ってあるんですね。'],
  mAssoc:['analysis','study','結果の解釈','この線を引かなくても、境目がここだって言える？','点だけで見ると、もっと幅がありますね。幅ごと示してみます。'],
  beamProf:['exp','analysis','施設での時間配分','もし時間が半分しかなかったら、どの方向を残しますか？','予想がいちばんはっきり分かれる方向から測りたいです。']
};
// Keep the roster and the consultation in sync, including visiting faculty.
const facultyAdvice=id=>facultyNotes[id]||facultyNotes.prof;
function canPlan(s,p){
  const m=s.m;
  if(m.lab==='theory'||!p||p.kind==='theory'||p.pending||(p.origin==='b4'&&m.lab!=='home'))return false;
  if(m.social.joint&&m.projects[m.social.joint.project]?.pending)return false;
  if(p.kind==='arpes')return MEvents.beamAhead(s)&&m.w<MX.at(MX.cal[MX.limit(m)].y,2,3);
  return m.w+(p.kind==='nmr'?2:1)<=MX.limit(m);
}
function jointBonus(s,p){
  const joint=s.m.social?.joint;
  return joint&&p&&s.m.projects[joint.project]===p?8:0;
}
function finishJoint(s,p,ok){
  if(!jointBonus(s,p))return;
  const t=s.m.social,{teacher}=t.joint;
  delete t.joint;
  globalThis.MPaper?.helped?.(s,p,teacher,'measure');
  MX.bond(s,teacher,3);MX.gain(s,'exp',2);see(s,teacher);
  const prompt=ok?'今のデータ、最初に見たときと印象は変わった？　忘れないうちに一言書いておこう。':
    'どこまでは順調だった？　私の記録と、そっちのノートを並べてみようか。';
  // Honor a measurement already booked with Higuchi on a pre-79 save.
  if(teacher==='mAssoc2')MX.say(s,teacher,prompt,s.m.y===1?'lab':'home',s.m.y===1?'樋口さんと測定':'樋口先生と実験ノートを共有');
  else MX.say(s,teacher,prompt,'lab','先生と並んで測定');
  if(!t.jointDone&&s.m.doc&&teacher!=='mAssoc2')MX.say(s,'me','先生のノートにも、丸で囲んだ「？」がいくつもある。見覚えのあるところに、同じ印があった。','lab');
  t.jointDone=(t.jointDone||0)+1;
}
// Keep the first two conversations specific to the teacher. Later ones
// refer to visible work only, never a pending verdict or an unreported run.
function consultProgress(s,id,p,topic){
  const m=s.m,calc=p.kind==='theory',last=m.theory?.lastCompleted;
  const failed=calc?last?.project===m.active&&last.success===false:p.retry||p.miss>0;
  const paper=m.papers.find(a=>a.first&&a.project===m.active&&['major','minor','review'].includes(a.status));
  const fig=p.figs.at(-1),name=fig?.specialName||fig?.title;
  const question=peerQuestions[p.key]||peerQuestions[p.kind]||'何が決まれば予想を確かめられるか';
  const followUps=m.social.consultFollowUps??={},prior=followUps[id];
  const context=failed?'retry':paper?paper.status:name?'figure':'plan';
  const round=prior?.project===m.active&&prior.context===context?(prior.round+1)%4:0;
  followUps[id]={project:m.active,context,round};
  let lines,show=false;
  if(failed){
    const change=calc?(last.method?'最初の入力と途中の値を並べて、どこで見積もりから外れるか調べます。':'符号を落としたところまで戻って、簡単な極限で式を確かめます。'):
      p.kind==='arpes'?'基準にする方向を決めて、短い時間でまず信号を見ます。':
      p.retry==='noise'?'周りの機器を一つずつ確認して、余分な信号の出どころを探します。':
      p.kind==='nmr'?'波形をもう一度見て、信号が一番強くなる条件から試します。':'温度が落ち着くまでの時間を記録します。';
    lines=[
      ['前の'+(calc?'計算':'測定')+'、うまくいかなかったね。次は何から確かめる？',change],
      ['一度にいくつも条件を変えると、何が効いたか迷いそうだね。最初に戻せる？','はい。前の条件を別のページに写して、変えるところだけ丸で囲みます。'],
      ['途中でおかしいと気づくために、目印を決めておこうか。',change],
      ['次にうまくいったら、今日の記録はどうする？','失敗したときの条件も残します。何が違ったか見比べたいので。']
    ];
  }else if(paper){
    const waiting=paper.status==='review';
    lines=[
      [waiting?'「'+paper.journal+'」に送った原稿、自分が査読者ならどこを質問する？':'査読者が一番気にしているのはどこだと思う？','「'+question+'」という問いに、どの図で答えたかをはっきりさせます。'],
      ['査読者に「別の説明もできるのでは」と聞かれたらどうする？','両方の説明で予想が分かれる条件を探して、手元のデータと照らします。'],
      ['査読で「再現できる手順を書いて」と言われたら、何を補う？',calc?'近似を置いた式と、どこまで精度を確かめたかを示します。':'試料の準備から測定の順序まで、ノートを見て補います。'],
      ['返事を書くとき、査読者にどこを読み直してほしい？','結論の根拠を示した段落です。原稿の該当箇所も引用します。']
    ];
  }else if(name){
    show=true;
    lines=[
      ['「'+name+'」から、説明を一つだけ残すなら？','まず図を指して、どこで何が変わるかを言います。理由はその後にします。'],
      ['「'+name+'」と比べる図をもう一枚用意するなら？',calc?'同じ模型を別の手法で解いた図です。近似に左右される部分を見たいです。':'条件を一つだけ変えた図です。軸の範囲もそろえてみます。'],
      ['この図の細かい違い、どこまで信用できるかな？',calc?'精度を上げたときにも残るかを確かめます。':'同じ条件で繰り返したときのばらつきと比べます。'],
      ['この図を初めて見る人はどこで迷うと思う？','何を固定して何を変えたか、図だけでも読めるように書き込みます。']
    ];
  }else{
    lines=[
      ['「'+p.title+'」で、まだ気になるのはどこ？','「'+question+'」です。まず、違いが出そうな条件を絞ります。'],
      ['最初の図、どんな形になると思う？','予想を二通り描きました。違いが大きいところから確かめたいです。'],
      ['この研究で、先に手本にしたい図はある？','文献を探して、同じ物理量をどう比べているか見てみます。'],
      ['もし予想と逆の結果が出たら、どこに戻る？',calc?'模型の仮定を一つずつ外して、どれが結果を左右するか調べます。':
        p.kind==='arpes'?'測った方位を結晶の図に書き込んで、狙った経路と照らします。':'試料の履歴と測定条件から、予想を立てたときと違う点を探します。']
    ];
  }
  const [ask,answer]=lines[round];
  const q=MX.say(s,id,(round===0?'この前の話、試してみた？　':'')+ask,'room',topic+'を相談');
  if(show)q.figure={project:m.active,index:p.figs.length-1};
  MX.say(s,'me',answer,'room');
}
function consult(s,id,plan){
  const m=s.m,t=m.social,p=m.projects[m.active],who=members(s).find(x=>x.id===id&&staff(x));
  if(!who||plan&&!canPlan(s,p))return;
  const [first,second,topic,prompt,reply]=facultyAdvice(id);
  const name=who.name.split(' ')[0]+'先生';
  if(!reserveWeek(s,(plan?'joint:':'consult:')+id,name+'と'+(plan?'測定の打ち合わせ':topic+'の相談')))return;
  MX.gain(s,'energy',-3);MX.bond(s,id,3);see(s,id);
  if(plan){
    t.joint={teacher:id,project:m.active};
    MX.gain(s,'exp',2);MX.gain(s,'study',1);
    MX.say(s,id,p.kind==='arpes'?'このテーマで次に施設に行くときは、同じ時間帯に入りますね。どの方向から測るか、現地でもう一度確認しましょう。':'次にこのテーマで測るとき、一緒にやってみよう。私が記録を取るから、条件は自分で決めてみて。','room','「'+p.title+'」の測定計画');
    MX.say(s,'me','先生とノートを広げて、測定中に気をつけるところに付箋を貼った。','room');
  }else{
    const counts=t.consults??={};
    const turns=counts[id]||0;
    counts[id]=turns+1;
    MX.gain(s,first,3);MX.gain(s,second,2);
    if(turns>=2&&p)consultProgress(s,id,p,topic);
    else{
      MX.say(s,id,turns?'この前の話、誰かに説明してみた？　どこで質問が出そうかな。':prompt,'room',topic+'を相談');
      MX.say(s,'me',turns?'そこ、実は自分でも迷ってます。二通り考えてきたので、聞いてもらえますか？':reply,'room');
    }
  }
  LabIdeas.show(s,'consult',p);
}
const teamTasks={
  calculation:['計算記録の整理','入力ファイルと出力の時刻を照らし合わせたら、どの条件で計算したか分かりました！'],
  exp:['測定記録の整理','写真とノートの日付を照らし合わせたら、どの試料だったか分かりました！'],
  study:['式の確認','こことここの符号、ようやく合いました。途中の一行って大事ですね。'],
  analysis:['データの整理','同じ目盛りで並べたら、今まで見落としてた差が見えますね。'],
  read:['参考文献探し','引用を一つずつたどったら、元の図が出てきました！'],
  talk:['発表の練習','今の質問、本番でも聞かれそうです。予備のスライドに入れておきます。']
};
const teamTask=(s,key)=>teamTasks[s.m.lab==='theory'&&key==='exp'?'calculation':key];
function workTogether(s,id,key){
  const team=s.m.social.teamGains??={};
  const gains=team[id]??={};
  gains[key]=(gains[key]||0)+2;
  MX.bond(s,id,4);see(s,id);
}
function assist(s,id){
  const p=members(s).find(x=>x.id===id&&!staff(x));
  if(!p)return;
  const key=profile(s,id).focus,[task,line]=teamTask(s,key);
  if(!reserveWeek(s,'assist:'+id,p.name+'の手伝い　'+task))return;
  workTogether(s,id,key);
  const follow=isJunior(s,id);
  if(follow)s.m.social.followStudent=id;
  MX.gain(s,key,3);MX.gain(s,'exp',1);MX.gain(s,'energy',-5);
  const again=s.m.social.teamGains[id][key]>2;
  const reply=id==='macroPD'?(again?'前の写真、残しておいてよかったね。電極の間隔、今度はもう少し広く取れそうだね。':'この写真と測定ノート、同じ順番に並べてくれたんだ。どこに端子を付けたか、すぐ分かるね。'):
    id==='mAssoc2'?(again?'この二報、磁場の向きが違うんだね。一緒に探してくれた最初の論文も見直してみよう。':'元の図までたどれたね。試料を切り出した向き、ここに書いてあったんだ！'):
    id==='beamPD'?(again?'前に並べてくれた図に、今度はピーク位置も重ねてみたよ。ここ、一緒に見てくれる？':'角度の順に並べてくれたんだね。ほら、右の山がだんだん左の山に近づいてる。'):
    again?'前に一緒にやったところ、今度は一人でできました。でも、続きがちょっと難しくて。ここ、見てもらえますか？':line;
  MX.say(s,id,reply,key==='exp'?'lab':'room',task);
  MX.say(s,'me',again?'前に一緒に書いたメモに、細かい字で続きがびっしり。ここから先は、自分も考え込んでしまった。':'気づいたことを二人分、ノートの同じページに書き込んだ。自分の研究にも使えそうだ。','room');
  LabIdeas.show(s,'help');
  const next=MX.cal[s.m.w+1];
  if(follow&&next&&s.m.w<MX.limit(s.m)&&!isAlumnus(gradeAt(id,next.y)))
    MX.say(s,id,'先輩、今度、実験ノートも見てもらえませんか？　ちょっと気になるところがあって。','room');
}
// Keep a half-read paper across promotions. If a participant graduates,
// another student can pick up the annotated copy without resetting progress.
function circle(s){
  const m=s.m,t=m.social;
  const n=t.pages||(m.doc?3:0);
  if(n>=(m.doc?6:3))return null;
  const lead=n>=3,page=n%3;
  const students=members(s).filter(p=>track.includes(p.year));
  const who=students.find(p=>p.id===t.reader)||(lead?
    students.find(p=>p.year==='M1')||junior(s):students.find(p=>p.year.startsWith('D')))||students[0];
  if(!who)return null;
  return {n,page,lead,who,name:(lead?'輪読の進行役を務める':'論文を輪読する')+'　'+(page+1)+'／3'};
}
function readTogether(s){
  const r=circle(s);
  if(!r||!reserveWeek(s,'circle',r.name))return;
  const {page,lead,who}=r,t=s.m.social;
  const topic={theory:'模型と近似の選び方',home:'超伝導転移の幅',macro:'結晶の向きによる応答の違い',beam:'光の偏光とバンドの見え方'}[s.m.lab];
  if(t.reader&&who.id!==t.reader)MX.say(s,'me','前のメンバーが残してくれた、付箋だらけの論文。続きから一緒に読もう。','room');
  const [a,b]=(lead?[
    ['「'+topic+'」の論文、最初にどこが気になった？','この図です。説明を読んでも、どうしてこの二つを比べたのか分からなくて。'],
    ['この前の二つの図、条件の違いを書き出してみたんやけど……。','あっ、もう一つあります。図の下の、小さい字のところです。'],
    ['最後の一段落、どう思う？　実は、ここだけまだ納得できてないんよ。','先輩もですか？　私もそこに「？」付けてました。二人で次の'+(s.m.lab==='theory'?'計算':'実験')+'、考えませんか。']
  ]:[
    ['今回は「'+topic+'」の論文。本文を隠して、図だけで話してみようか。','一枚目は読めます。でも、どうしてここで二枚目を出したんでしょう。'],
    ['この前の二枚目の図、実験方法にヒントがあったよ。','この条件だけ変えたんですね。図の横に書き込んでおきます。'],
    ['最後の段落、著者と同じ結論になった？','半分だけです。残りは、自分ならもう一つ条件を変えて確かめたいです。']
  ])[page];
  MX.say(s,lead?'me':who.id,a,'room',r.name);
  MX.say(s,lead?who.id:'me',b,'room');
  workTogether(s,who.id,lead?'analysis':'read');
  MX.gain(s,'read',3);MX.gain(s,lead?'talk':'study',page===2?4:2);MX.gain(s,'energy',-4);
  t.pages=r.n+1;
  if(page===2){
    delete t.reader;
    LabIdeas.show(s,'circle');
    MX.say(s,'me',lead?'教える側のつもりで来たのに、持ち帰る宿題は自分のほうが多い。次に確かめたいことが、三つもできた。':
      s.m.lab==='theory'?theoryCircleEnd:
      '三回かけて最後まで読んだ。論文の余白は、次にやってみたい実験のメモでいっぱいだ。','room','最後の一段落まで');
  }else t.reader=who.id;
}
function collaborator(s,id){
  return label(s,id).split(' ')[0]+(person(s,id)?.year===postdoc?'さん':'先生');
}
function plans(s){
  const r=circle(s),m=s.m,j=m.social.joint;
  const note=m.lab==='theory'?theoryAdvice:j?collaborator(s,j.teacher)+'と「'+m.projects[j.project].title+'」の測定を約束中':
    canPlan(s,m.projects[m.active])?'個別相談・次の測定の打ち合わせ':'個別相談';
  const opts=[choice('faculty','先生に相談する',note),choice('team','研究を手伝う','研究室の仲間を選ぶ')];
  if(consultees(s).length>1)opts.push(choice('pupils','後輩を選んで相談に乗る','実験ノートを一緒に見直す'));
  if(r)opts.push(choice('circle',r.name,r.who.name+'と読む　1週間'));
  opts.push(choice('back','戻る'));
  MX.ask(s,'me','今週は誰と研究を進めよう。',opts,'room','研究室での一週間');
}
function rosterMenu(s,kind,start=0){
  const faculty=kind==='faculty',pair=kind==='pair',pupils=kind==='pupils';
  const people=pupils?consultees(s):members(s).filter(x=>pair||staff(x)===faculty);
  const options=people.slice(start,start+6).map(p=>{
    if(pupils){
      const n=s.m.social.mentored[p.id]||0;
      const note=n>1?'共同研究の振り返り':n?'前回の続きから':s.m.social.followStudent===p.id?'手伝った研究の相談':'初めての相談';
      return choice('advise:'+p.id,p.name+'　'+p.year,note+'　1週間');
    }
    const tag=faculty?'teacher':pair?'teammate':'assist';
    const note=faculty?facultyAdvice(p.id)[2]:pair?'':teamTask(s,profile(s,p.id).focus)[0]+'　1週間';
    return choice(tag+':'+p.id,p.name+'　'+p.year,note);
  });
  if(start+6<people.length)options.push(choice(kind+':'+(start+6),'次のメンバーを見る'));
  if(start)options.push(choice(kind+':'+(start-6),'前のメンバーを見る'));
  if(!pair)options.push(choice('plans','戻る'));
  if(pupils)return MX.ask(s,'me','今週は誰と実験ノートを開こう。',options,'room','後輩からの相談');
  if(pair){
    const r=recreation(s.m);
    MX.ask(s,'me','誰とペアを組もうかな。',options,r.place,r.name+'　ペア決め').recreation=r.key;
    return;
  }
  MX.ask(s,'me',faculty?'誰のところへ相談に行こう。':'今週は誰の研究を手伝おう。',options,'room',faculty?'先生の机へ':'研究の手伝い');
}
function teacherMenu(s,id){
  const m=s.m,p=m.projects[m.active],t=m.social;
  const opts=[choice('consult:'+id,facultyAdvice(id)[2]+'を相談する','1週間')];
  if(canPlan(s,p)&&t.joint?.project!==m.active){
    const hint=t.joint?'前の約束を変更する。':'';
    opts.push(choice('joint:'+id,'次の測定を一緒に計画する',hint+'「'+p.title+'」の次の測定を手伝ってもらう。打ち合わせは1週間'));
  }
  opts.push(choice('faculty','戻る'));
  MX.ask(s,'me',label(s,id).split(' ')[0]+'先生に、何を相談しよう。',opts,'room','個別相談');
}
// A short game is part of a lounge break, independent of the full-week
// invitation. Previewing the room must never consume a random number.
function gameGuest(s,people){
  const m=s.m,t=m.social;
  if(m.y<2||m.force||t.gameWeek!=null&&m.w-t.gameWeek<5||t.hangoutWeek===m.w||t.invitedWeek===m.w)return;
  const kids=people.filter(p=>p.year===B);
  if(!kids.length)return;
  const rng={seed:Math.imul((s.cohortSeed??s.seed)^0x7649,0x45d9f3b)^Math.imul(m.w,0x9e3779b9)};
  if(G.roll(rng)>=.28)return;
  return kids[(t.gamesHosted||0)%kids.length];
}
// The weekly portrait strip shows the same people the player will meet.
function present(s){
  const people=members(s).filter(x=>!staff(x));
  const n=s.m.social.breaks||0;
  const seats=Array.from({length:Math.min(3,people.length)},(_,j)=>people[(n+j)%people.length]);
  const guest=gameGuest(s,people);
  if(guest&&!seats.includes(guest))seats[seats.length-1]=guest;
  return seats;
}
function lounge(s){
  const t=s.m.social,n=t.breaks||0,seats=present(s);
  const guest=gameGuest(s,members(s));
  const tag=s.m.lab==='theory'?'ジョブ番号':'試料番号';
  const lines=['冷蔵庫のプリン、誰のか分かります？　名前の代わりに'+tag+'が書いてあるんですけど。','この椅子だけやけに静かでしょう。朝、みんなで車輪の髪の毛を取ったんです。','お湯、もう一杯分ありますよ。マグカップ、どれですか？','このパズル、あと一つで解けそうで……。ちょっとだけ、一緒に考えてもらえます？'];
  t.breaks=n+1;
  MX.gain(s,'energy',14);
  for(const p of seats){MX.bond(s,p.id,2);see(s,p.id);}
  if(guest){
    const i=t.gamesHosted||0;
    const [invite,reply,finish]=[
      ['今ちょっと休憩せえへん？　みんなでカードゲームしよう。あと一人、入ってくれへん？',
       'いいんですか？　実は、前からちょっと混ざりたかったんです。','あかん、強い……。最後の一枚まで、全部読まれてたわ。'],
      ['みんなで一緒にゲームせえへん？　お題を絵だけで伝えるやつ。',
       'やります！　先輩、この丸に毛が生えた絵は……ウニですか？','ごめん、これ、太陽のつもりやってん。'],
      ['みんなでトランプしよう。ちょうど二人ずつで組めるし、一緒にどう？',
       'はい！　先輩、手札、鏡みたいに窓に映ってますよ。','あっ……。席替えから始めよか。']
    ][i%3];
    t.gameWeek=s.m.w;t.gamesHosted=i+1;
    MX.say(s,'me',guest.name.split(' ')[0]+'さん、'+invite,'room','4回生を誘って');
    MX.say(s,guest.id,reply,'room');
    MX.say(s,'me',finish,'room');
  }else MX.say(s,seats[0].id,lines[n%lines.length],'room','居室でひと休み');
  const options=seats.map(p=>({...choice('dinner:'+p.id,p.name+'の隣に座る','日替わり定食　500円'),disabled:s.money<500?'所持金が足りない':''}));
  options.push(choice('back','今日はここで帰る'));
  MX.ask(s,seats.at(-1).id,'このあと、いつもの喫茶店に行きませんか？　定食、まだ間に合うって。',options,'room','夕飯のお誘い');
}
function actions(s){
  const {m}=s,t=m.social,res=[];
  function act(id,a,b,disabled){res.push({...choice(id,a,b),disabled,group:'social'});}
  if(t.sample&&t.sample<3){
    const graduated=m.y>2,local=here(s,'sora');
    if(t.sample===1)act('sample',graduated?'森田と測定記録を見直す':'森田の結晶を調べる',
      graduated?'通話で修士の頃のデータと写真を照らし合わせる':local?'測定条件と試料の写真を比べる':'マクロ量子研を訪ねて、二つの結晶を一緒に測る');
    else act('sample',local?'森田に解析結果を伝える':'森田に解析結果を送る','比較した結果を一枚の図にまとめる');
  }
  const pupils=consultees(s),jr=pupils[0];
  if(jr)act('mentor',label(s,jr.id)+'の相談に乗る',t.mentored[jr.id]>=2?'共同研究を一緒に振り返る':t.mentored[jr.id]?'前回の続きから、結果を見比べる':'一緒に原因を探す・教える・文献を紹介');
  if(!t.helped?.[m.y])act('help',m.y>2?'後輩と論文の図を仕上げる':'先輩の追加解析を手伝う','図を一枚作って共同研究に参加');
  const contactsByLab={theory:[],home:[],macro:['macroPD','mAssoc2'],beam:['beamD','beamPD']};
  for(const id of ['rin','jun','sora','nagi',...(t.metMaeno?['maeno']:[]),...contactsByLab[m.lab]]){
    const p=person(s,id);
    const topic=({exp:m.lab==='theory'?'計算':'測定',analysis:'解析',read:'論文を読むとき',talk:'発表'})[interests[id]];
    const hint=canShare(s,id)?'　'+topic+'のコツを聞けそう':'';
    act('peer:'+id,p.name+(here(s,id)?'と話す':sameUniversity(s,id)?'と学内で会う':'に連絡する'),[names[p.lab]||p.year,latest(m,id)||(p.lab?p.year:'')].filter(Boolean).join('　')+hint);
  }
  const canRead=(t.pages||0)<(m.doc?6:3);
  const options=['先生に相談','仲間の手伝い',pupils.length>1&&'後輩を指名',canRead&&'論文輪読'].filter(Boolean).join('・');
  res.push({...choice('plans','一緒に研究する',options),free:true,group:'social'});
  act('lounge','居室でくつろぐ',m.y>=2&&members(s).some(p=>p.year===B)?
    '仲間とひと休み。たまには4回生も誘ってゲームでもしようかな。':'仲間とひと休み。帰りに喫茶店の定食にも誘われる。');
  const contacts=Campus.knownContacts(s).map(p=>p.id);
  contacts.sort((a,b)=>Number(a===m.partner)-Number(b===m.partner));
  for(const id of contacts){
    const partner=m.partner===id;
    if(partner&&t.proposalDeferred===id&&t.proposalWeek!==m.w&&proposalReason(s))
      res.push({...choice('revisit:'+id,'ふたりのこれからを考える',Campus.familiarName(id)+'へのプロポーズを考える。'),group:'social',free:true});
    const role=partner?(t.engagement?.id===id?'婚約者の':'恋人の'):'';
    const rehearsal=partner&&MEvents.partnerTarget(s);
    if(rehearsal)act('practice',role+label(s,id)+'と発表練習','鴨川で'+rehearsal.name+'の出だしを聞いてもらう。交通費 300円',s.money<300?'所持金が足りない':undefined);
    const date=partner&&lastDate(m);
    act('meet:'+id,role+label(s,id)+({rin:'と甘いものを食べに行く',ito:'と本屋を巡る',yu:'と喫茶店へ行く',shiori:'とお茶をする',gaku:'と鴨川を歩く'}[id]||'と出かける'),'交通費 300円'+(date?'　'+date:''),s.money<300?'所持金が足りない':undefined);
  }
  return res;
}
const dates={
 ito:['この本のしおり、実験の写真を使えないかな。きみのグラフでいちばん好きな色、教えて。','今日は背表紙だけで、相手のための一冊を選ばへん？　あらすじを見たら負けね。','文庫本の日焼けしたとこ、卒業のころにはこんな色やったかな。私たちが最初に読んだ一冊やで。','前の読書ノート、続き書いてきたよ。今度は、主人公が大学院生のお話。'],
 yu:['カップを温める時間だけで、コーヒーの冷め方、変わると思う？　二ついれたから試してみよう。','今日は味見のあと、きみのほうが豆の名前を先に当てたね。少し悔しいな。','カウンターから見てると、原稿が進む日はコーヒーを飲むのも忘れちゃうみたいだね。今日はゆっくり飲んで。','豆の袋に書くラベル、もう少し大きくしてみた。きみのノートの図の文字みたいにね。'],
 shiori:['今度、生徒に「実験って、答えがないのにどうやって丸をつけるの？」って聞かれたら、何て言おう。','答えが合った子に解き方を聞いてみたら、私のよりずっと短かったの。ちょっとこの紙でやってみて。','折り紙のカモ、できたよ。ノートのどのページに座らせておこうかな。','今日は最初の一言、私が言うね。お疲れさま。次の一言は、そっちの番。'],
 rin:['ここの席からやと、ケーキの棚がよう見えるな。どれにしよ。','実験ノートと同じ色の手帳、見つけてん。そっちは楽しい予定だけ書こかな。','ここ、前は何のお店やったっけ。テーブルの傷だけ覚えてるわ。','今週、思わず笑うてしもたこと、ひとつずつ話そ。うちからな。'],
 gaku:['春に撮った川の写真と同じ場所に立ってみて。ほら、岸の線がすこし変わった。','あ、動かないで。今ちょうど、影と影の間にサギが入った！','今日は君が撮ってみて。僕、いつも写真のこっち側だから。','現像した写真、日付がないのにどの週か思い出せるんだ。川の色と、君の話してたこと。']
};
const doctoralDates={
  ito:['博士課程に進んでも、本屋で迷う時間は変わらへんな。もう一周しよか。','この本のあとがき、先に読んでみて。先生たちが迷ったこと、そこに全部書いてあるよ。','きみが教えた子が、いつか本を書くかもなあ。そのとき、うちで平積みにしたいな。','今日は棚のいちばん下だけ見てみよ。しゃがんでみると、見慣れたお店も新鮮やで。','新しい手帳、最初の予定は私との約束にしてもええ？'],
  yu:['博士課程に進んでも、最初の一口は砂糖を入れずに飲むんだね。いつもの、持ってきたよ。','後輩にコーヒーのいれ方を教えてたら、僕のほうが緊張しちゃって。君もそんなときある？','君の話、前より後輩の名前が増えたね。声の調子で、気にかけてるのが分かるよ。','豆の産地だけ見てたら、行ってみたい場所がずいぶん増えたね。今日は地図も開こうか。','忙しい朝も、君と一杯ずつ飲む時間は残しておきたいな。'],
  shiori:['「博士って何でも知ってるの？」って生徒に聞かれたの。あなたなら、どう答える？','私も授業のあとで調べ直すこと、いっぱいあるよ。次に会ったとき、一緒に答え合わせするの。','あなたが後輩の話をするとき、ちょっとだけ私の授業の声に似てる気がする。','今日は生徒におすすめのお店、教えてもらったの。先生も知らないこと、まだまだあるね。','来年の時間割、ちょっとずつ決まってきたよ。二人でゆっくりできる曜日、どこかな。'],
  rin:['博士課程の一年目やね。今日は二人で、何もしない時間も予定に入れような。','この先のこと考えてたら、お茶すっかり冷めてしもた。もう一杯、頼もか。','この一年、忙しくなりそうやね。しんどいときほど、ちゃんと半分こやで。','同じ季節が来ても、去年とは違うとこ、いっぱいあるよな。','この席で何杯お茶飲んだやろ。まだまだ話し足りひんね。'],
  gaku:['博士課程に進んだ記念に一枚、撮っていい？　その、ちょっと照れた顔のままで。','あの子、親鳥と同じ場所から飛ぶね。見て覚えたのかな。','見て。君が水面を眺めてる間に、後ろからカモが三羽もついてきてた。','写真を撮らずに歩くのもいいね。あの鳥がどこまで飛んでいくか、最後まで見られた。','同じ場所からの写真、何枚もあるのにね。君が隣にいると、今日も撮りたくなる。']
};
// Keep one seasonal outing for friends and one for partners. Becoming a
// couple in the middle of the season should feel different on the next date.
const seasonDays={
  ito:[
    ['春の新刊、表紙だけで一冊選ぶならどれ？','桜のしおり、二つ入りやって。ひとつずつ使おか。'],
    ['涼しいとこで読みたいなあ。冷房の下、空いてるよ。','夏の文庫、二人で一冊にせえへん？　読み終わるまで隣におれるし。'],
    ['秋の夜長に読むなら、続きが気になる本はあかんよね。','日が暮れるの、早なったね。もう一軒だけ一緒に寄ってくれる？'],
    ['手袋したままやと一気に三ページめくれてしまうんよ。','手、冷たいなあ。本の袋は私が持つから、こっちの手、貸して。']
  ],
  yu:[
    ['春限定のケーキ、名前だけで何味か当ててみて。','桜が見える席、空いたよ。今日はゆっくり二人で飲もう。'],
    ['アイスコーヒーの氷もコーヒーで作ってみたよ。最後の一口、どう？','外、暑かったでしょ。君の分、氷が溶けないように今いれたところ。'],
    ['栗とりんご、コーヒーに合わせるならどっちが好き？','夕暮れの窓に、僕ら二人並んで映ってる。あ、今笑った。'],
    ['凍えそうだね。カップ、いつもより長めに温めておいたよ。','冷えた手を温めるとき、二人とも同じようにカップを抱えるんだね。']
  ],
  shiori:[
    ['新しいクラス、みんな名前を覚えてくれてね。私もがんばらなきゃ。','桜、少し残ってるかな。帰りは二人で川沿いを歩こうよ。'],
    ['氷が溶けたら水面はどうなる？　授業の前にここで試そうかな。','冷たいもの半分ずつにしよう。私の好きな味、もう分かるよね？'],
    ['落ち葉を並べてみたら、同じ色のが一枚もなかったの。','今日の夕焼け、きれいだね。隣で一緒に見られてよかった。'],
    ['受験生に緊張しないこつを聞かれてね。何て答える？','外が寒いの、今日はちょっとうれしいかも。もう少しここで話していけるね。']
  ],
  rin:[
    ['桜味とよもぎ味、どっちにする？　あ、また同じの選んだ。','桜の花びら、髪に付いてる。……もうちょっと、そのままでいて。'],
    ['氷が溶けたら、クリームソーダってどんな色やろ。','グラスに水滴で絵描いてみて。うち、何の絵か当てるわ。'],
    ['この時期だけ、栗のケーキがあるねんて。','落ち葉の上、二人で歩いた音、録っといたらよかったなあ。'],
    ['寒かったやろ？　こっち、ストーブの近くやで。','手、まだ冷たいやん。ほら、こっち貸してみ。']
  ],
  gaku:[
    ['花びらが流れていく速さ、場所によって違うね。','桜の下で一枚撮ろうよ。タイマー、僕が走って戻れるくらいにしてね。'],
    ['日陰に移動しようか。鳥もみんな橋の下にいるよ。','日が長いから、もう少しだけ一緒に歩けるね。'],
    ['夕方の空、川に映るとちょっと色が違って見えるんだ。','ここに並んでみて。二人の影だけ、向こう岸まで届きそうだよ。'],
    ['冬の朝の川、湯気が立つことがあるんだ。今度写真を見せるよ。','手袋を外すの、面倒になっちゃった。今日は君と歩くことにする。']
  ]
};
// Keep the promise made at the proposal, then turn it into shared decisions.
const together={
  ito:['一緒に使う本棚、もう一段いるなあ。きみの実験ノート、あんなに分厚いとは思わへんかった。','間取り図、ここに丸つけたんよ。本に日が当たらへん壁、ちゃんとあるやろ？','式の席札、しおりにしよか。みんなに一行ずつ、違う言葉を書いて渡したいな。','引っ越しの箱に「すぐ読む本」って書いたら、三箱になってしもた。きみのは何箱？','あのときの本、まだ二冊ともあるよ。開いたら、線引いたとこ、全然ちがってん。'],
  yu:['二人の台所に置くなら、どのミルにしよう。朝、君が寝てても起こさないやつがいいな。','駅から少し歩く部屋も見てみない？　帰り道に、遅くまで開いてるパン屋があったんだ。','式のあと、みんなに渡すコーヒー、一緒に選ぼうよ。二人の名前でブレンドを作ってみたいんだ。','このカップ、持っていこう。おそろいじゃないけど、並ぶと僕らの朝って感じがする。','引っ越したら、最初の日は僕が朝ごはん作るよ。フライパン、いちばん上に入れとこう。'],
  shiori:['二人の机、向かい合わせと横並び、どっちがいい？　私、たぶん横からのぞき込んじゃうけど。','間取り図に帰り道まで書いちゃった。夜道が明るいところがいいね。','結婚式の招待状、赤ペンで直してたら笑われちゃった。職業病かなあ。','食卓に時間割を貼ろうよ。二人とも早く帰れる日には、ちょっと手の込んだご飯を作ろう。','引っ越しの段ボールから、初めて一緒に行ったお店のレシートが出てきたよ。今日、寄っていこうか。'],
  rin:['台所のお菓子の引き出し、二人の好きなもん、半分ずつ入れよ。','玄関の鍵置くところ、忘れんように決めとこな。','朝早い方が、お茶二人分いれるの、どう？','二人の机、隣同士にしよか。椅子だけはええの買おな。','食卓の椅子、もう一脚あったら友達もいつでも呼べるね。'],
  gaku:['新しい部屋の窓から空が見えるといいな。二人で最初の朝を撮りたいんだ。','この川の近くに住めたら、散歩のたびに同じ橋から一枚撮ろう。季節のアルバムができるよ。','式の写真は人に頼もうね。僕、君の隣でちゃんと笑ってたいから。','家に飾る写真、どれがいい？　僕はね、あの日のちょっとぶれた一枚。','引っ越し先を決めたら、二人の通り道を歩いてみよう。遠回りしても寄りたい場所、探しとこうよ。']
};
const beforeHearing=t=>t?.submitted&&!t.passed&&!t.failed&&!t.retry&&!t.hadQuestion;
const filingLines={
  ito:'博論、提出できたんやね。なあ、いちばん最後のページ、誰にお礼書いたん？',
  yu:'博士論文、提出したんだね。今日くらい、コーヒーが冷める前に二人で飲めそうだ。',
  shiori:'博士論文、提出できたのね！　あんな長い文章、最初に何から書いたの？',
  rin:'博論出したんやね。いつも開いてたページ、今度うちにも見せてな。',
  gaku:'提出した博士論文、どんな表紙？　中の図も、今度ゆっくり見せてよ。'
};
const rehearsalLines={
  ito:'公聴会、私も聞きに行ってええ？　いつも二人で話してるときと、どんなふうに声が変わるんやろ。',
  yu:'公聴会の朝は何時に起きる？　僕にできるのは、いつもの味にいれることくらいだけど。',
  shiori:'公聴会の最初の一分、私に向かって話してみて。初めて聞く人の役なら任せて。',
  rin:'公聴会の練習、うちが審査員役やってみよか？　最初の図から聞かせて。',
  gaku:'公聴会で最初に見せる図、こっちのベンチからでも読めるかな？　ちょっと試してみようよ。'
};
const workPlace=offer=>offer?.kind==='pd'?'学振PDの受入先':offer?.label?.replace(/\s+(ポスドク|助教)$/,'');
// Each outing can pick up one thread. Read the current record rather than
// replaying queued news that may have changed since the previous date.
function engagedNews(s,id){
  const m=s.m,r=m.social.engagement,d=m.doc;
  if(!d)return;
  const seen=r.talked??={},t=d.degree||{},c=d.career||{};
  const once=(key,lines)=>{seen[key]=true;return lines[id];};
  // A resubmission after an extension has its own submission and hearing.
  if(m.y>=5&&seen.degreeYear!==m.y){
    if(seen.degreeYear!=null)for(const k of ['submitted','hearing','retry','delay'])delete seen[k];
    seen.degreeYear=m.y;
  }
  // The hearing is over, but the degree itself is conferred in March.
  if(t.passed&&!seen.passed)return once('passed',{
    ito:'審査、通ったんやね。おめでとう！　きみの博士論文、私にも一冊もらってええ？',
    yu:'審査合格、おめでとう。今朝から何度も時計を見てたよ。今日は閉店まで、ゆっくり話そう。',
    shiori:'審査に通ったのね！　おめでとう。最後の質問に何て答えたのか、帰り道で聞かせて。',
    rin:'審査、通ったんやね！　お疲れさん。どんな質問が出たん？　うち、そこがいちばん気になっててん。',
    gaku:'審査、通ったんだね！　その顔、写真に撮るのも忘れて見てたよ。おめでとう。'
  });
  if(t.failed&&!seen.delay)return once('delay',{
    ito:'今年は学位、難しいんやね。今日は店じまいまで隣におって。続きのことは、一緒に考えよ。',
    yu:'今年は学位に届かなかったんだね。話したいことからでいいよ。僕のシフト、今日はもう終わったから。',
    shiori:'今年の審査のこと、話してくれてありがとう。これからどうしたいか、私にも一緒に考えさせてね。',
    rin:'今年はしんどかったね。これからのこと、決める前にちゃんと寝よな。',
    gaku:'今年は学位、難しいんだね。今日はカメラを置いてきたよ。少し歩こうか。'
  });
  if(t.retry&&!seen.retry&&!t.hadQuestion)return once('retry',{
    ito:'再審査の準備、うちも手伝うよ。まず、いちばん見せたい図から話してみてくれる？',
    yu:'再審査の準備、ここでしようか。聞かれそうなことを一つ考えてみよう。僕が読み上げるから。',
    shiori:'再審査の練習、つきあうよ。最初の一枚、どんなふうに話し始めたい？',
    rin:'再審査、今度はどの図から見せるん？　うち、初めて聞く人の役するわ。',
    gaku:'再審査で使う図、一緒に選ぼうか。どんなところを見てほしいか、僕に教えてよ。'
  });
  if(t.retry&&!seen.retry)return once('retry',{
    ito:'再審査までに、もう一回聞かせて。私、気になったとこ、遠慮せんと聞いてもええ？',
    yu:'再審査の準備、ここでしようか。困った質問を紙に書いてみて。僕が読み上げるから。',
    shiori:'再審査の練習、つきあうよ。一度詰まったところから、ゆっくり話してみて。',
    rin:'再審査の前に、もう一回聞かせて。分かりにくいとこがあったら、うちが手を挙げるから。',
    gaku:'再審査で見せたい図、どれ？　最初にどこを見てほしいか、指さしてみて。'
  });
  // 'presented' refers to the D3 progress talk, not the hearing. Use
  // the short interval before the defense for filing and rehearsal, even
  // if there is a new job offer to discuss as well.
  if(beforeHearing(t)){
    if(!seen.submitted)return once('submitted',filingLines);
    if(t.presented&&!seen.hearing)return once('hearing',rehearsalLines);
  }
  // A D2 offer stays current through D3. After an extension, the new
  // application year has its own offers. A stale conditional offer is gone.
  const offers=(globalThis.DCareer?.offers(s)||[]).filter(o=>!t.failed||o.kind==='company'&&t.presented);
  const job=offers[0],year=Math.max(5,m.y),chosen=globalThis.DCareer?.selected?.(s);
  if(chosen&&r.chosenJob!==chosen.label){
    r.chosenJob=chosen.label;
    const place=workPlace(chosen);
    return {
      ito:'「'+place+'」に決めたんやね。帰りに二人で寄れそうな本屋さん、探しとこか。',
      yu:'「'+place+'」に決めたんだね。今度の休み、一緒に通勤の道を歩いてみようか。',
      shiori:'「'+place+'」に決めたのね。四月の予定、二人の手帳を並べて考えようよ。',
      rin:'「'+place+'」に決めたんやね。今度の休み、二人で下見に行こか。',
      gaku:'「'+place+'」に決めたんだね。春になったら、初出勤の日の写真を撮らせてよ。'
    }[id];
  }
  if(r.workTalk&&!r.workYear)r.workYear=Math.max(5,MX.cal[r.w]?.y||year);
  if(!chosen&&job&&r.workYear!==year){
    const offer=workPlace(job);
    const otherYear=!!r.workYear;
    r.workTalk=true;r.workYear=year;
    if(otherYear)return {
      ito:'今度は「'+offer+'」が候補なんやね。前に買った地図、もう一回開こか。',
      yu:'「'+offer+'」の話、聞かせてよ。前に二人で考えた暮らし方、今ならどう思う？',
      shiori:'「'+offer+'」のこと、私の手帳にも書いていい？　春からの予定、もう一度見直そうよ。',
      rin:'今度は「'+offer+'」かあ。そこやと二人とも通いやすいの、どのあたりかな。',
      gaku:'今度の候補は「'+offer+'」か。駅から歩いたら、どんな景色が見えるかな。'
    }[id];
    return {
      ito:'「'+offer+'」に決めたら、どの駅が二人に便利かな。地図の本、持ってくるね。',
      yu:'「'+offer+'」も候補なんだね。僕の勤め先も含めて、二人の通勤時間を調べてみようか。',
      shiori:'「'+offer+'」から塾までの電車、調べてみたよ。途中で待ち合わせできそうな駅があるの。',
      rin:'「'+offer+'」の近く、おいしいお店あるかな。まずは地図、見せて。',
      gaku:'「'+offer+'」の近くって、どんな街だろう。二人で歩きに行ってみない？'
    }[id];
  }
  if(!t.failed&&!t.passed&&!t.retry){
    if(t.progress>0&&t.progress<4&&!seen.writing)return once('writing',{
      ito:'博士論文、もう書き始めたんやね。まえがきより先にあとがき読みたいって言うたら、怒る？',
      yu:'博士論文、どこまで書けた？　このテーブル、今日はノートを広げっぱなしでいいよ。',
      shiori:'書きかけの博士論文、今いちばん読んでほしいのはどこ？　そこから教えてほしいな。',
      rin:'博士論文書いてると、ごはんの時間忘れるやろ。今日はここで一緒に食べよ。',
      gaku:'博士論文の図、並べる順番で悩んだら声をかけて。写真展のときは床いっぱいに並べたんだ。'
    });
  }
  if(!chosen&&offers.length>1&&!seen.options)return once('options',{
    ito:'内定、いくつもあるんやね。条件を抜きにしたら、一番わくわくするのはどの話？',
    yu:'内定先ごとに、帰ってきたらどんな話をしてくれるかなって考えてた。僕にも迷う理由が分かってきたよ。',
    shiori:'内定先で迷ってる？　一緒に書き出そうよ。仕事のことと、二人の暮らしで大事にしたいこと。',
    rin:'内定、いくつももらったんやね。どこで何したいか、聞かせてくれへん？',
    gaku:'内定先、いくつかあるんだね。休みの日に二人でその街を歩いてみるのはどう？'
  });
  if(t.failed||t.retry||t.passed)return;
  if(m.y>5&&!seen.extension)return once('extension',{
    ito:'新しい年度の手帳、二人分あるよ。続きから書けるように、前の手帳と同じのにしたんよ。',
    yu:'もう一年、研究を続けるんだね。今度は途中でひと息つく時間も、二人で決めておこうか。',
    shiori:'もう一年続けるって決めたんだね。春からの予定、私の時間割も一緒に並べて考えようよ。',
    rin:'もう一年、続けるんやね。今年のカレンダーにも、二人の予定書いとこうな。',
    gaku:'研究を続けるんだね。来年、またこの場所でどんな話をしてるかな。今の二人も撮っておこうか。'
  });
  const papers=m.papers.filter(p=>p.first&&p.sent>104&&p.sent<=m.w);
  // Acceptance is only current until publication. Other manuscripts may
  // still be in review, and their order in the save is not a priority.
  // Use the manuscript's identity across reloads and reordering. An older
  // publication must not take the place of the paper we just talked about.
  const identity=p=>JSON.stringify([p.project,p.sent,p.journal,p.title]);
  const accepted=papers.filter(p=>p.status==='accepted').sort((a,b)=>(b.accepted||b.sent)-(a.accepted||a.sent)||b.sent-a.sent)[0];
  if(!seen.accepted&&accepted){
    seen.acceptedPaper=identity(accepted);
    // Only the acceptance we actually discussed gets a follow-up.
    if(seen.publication)seen.awaitingIssue=seen.acceptedPaper;
    return once('accepted',{
      ito:'論文の採択、おめでとう！　掲載されたら、本棚のいちばんええ場所、空けとこな。',
      yu:'論文の採択、おめでとう。今日は豆を選んでおいたよ。いい知らせが来た日に開けようと思ってたんだ。',
      shiori:'論文、採択されたんだね。おめでとう！　どの図にいちばん時間がかかったの？',
      rin:'採択、おめでとう！　メール、読み返すたびににやけてるで。',
      gaku:'論文の採択、おめでとう。載ったら教えてね。どの図が一番気に入ってるか、僕が当てるよ。'
    });
  }
  const issued=p=>p.published||p.online||p.accepted||p.sent;
  const waiting=seen.acceptedPaper?papers.find(p=>identity(p)===seen.acceptedPaper):seen.accepted&&accepted;
  const published=waiting?.status==='accepted'?null:papers.filter(p=>p.status==='published'&&issued(p)<=m.w&&
    (p===waiting||!r.w||issued(p)>=r.w)).sort((a,b)=>Number(b===waiting)-Number(a===waiting)||issued(b)-issued(a)||b.sent-a.sent)[0];
  if(published&&published===waiting&&seen.awaitingIssue===identity(published)){
    delete seen.awaitingIssue;
    const where=(published.journal||'雑誌')+'に載った';
    return {
      ito:where+'んやね！　約束してた本棚の場所、ちゃんと空けてあるよ。',
      yu:where+'んだね。採択の日に開けた豆、また買ってきたよ。一緒に飲もう。',
      shiori:where+'んだね。あのとき話してた図、今度は私にも読めるかな。',
      rin:where+'んや！　メールを何回も読み返してた、あの論文やんな。',
      gaku:where+'んだね。約束どおり当ててみるよ。君が一番気に入ってるの、この図でしょ？'
    }[id];
  }
  if(published&&!seen.publication){
    const source=published.journal||'雑誌';
    return once('publication',{
      ito:source+'に載ったんやね。著者のいちばん上にきみの名前があるの、何回見てもうれしいわ。',
      yu:source+'に論文が載ったんだね。おめでとう！　今日の一杯は、その原稿を書いてたときと同じ豆だよ。',
      shiori:source+'に載った論文、最初にあなたの名前を探しちゃった。おめでとう。今度は図の読み方も教えて。',
      rin:source+'に載ったんやね。あの図、何回も一緒に見たから、すぐ分かったで。',
      gaku:source+'に載ったんだね。おめでとう！　'+(waiting===published?'約束どおり当ててみるよ。君のお気に入りは、この図かな？':'君の名前のところだけ、つい拡大して見ちゃったよ。')
    });
  }
  if(!seen.revision&&papers.some(p=>['major','minor'].includes(p.status)&&!p.answer))return once('revision',{
    ito:'査読の返事、書き出しで詰まってる？　ほんまは何て言いたいんか、私にだけこっそり教えて。',
    yu:'査読で聞かれたこと、まだ考えてる？　話してるうちに答えが見つかるかもしれないよ。',
    shiori:'査読のコメント、ひとつずつ読もうか。私も添削のとき、何が伝わらなかったか知りたくて。',
    rin:'査読の返事、うちが一回読むよ。読み手が引っかかったとこ、一緒に探そ。',
    gaku:'査読でどんなことを聞かれたの？　僕も写真を見てもらうと、自分じゃ気づかないことが多くてさ。'
  });
  if(!seen.review&&papers.some(p=>p.status==='review'&&(!p.round||!seen.revision)))return once('review',{
    ito:'投稿した論文、返事待ちなんやね。今日はメールの代わりに、この短編に付き合ってくれへん？',
    yu:'論文の返事、気になるよね。コーヒーをいれてる間だけ、二人とも携帯を伏せておこうか。',
    shiori:'投稿した論文の話、私にも分かるように一分でお願い。……ううん、やっぱり時間は気にせず聞きたいな。',
    rin:'査読の返事、気になるよね。お茶飲んでる間だけ、携帯伏せとこか。',
    gaku:'論文の返事を待ってる間に、夕日が沈んじゃうよ。今日は一緒に眺めてよう。'
  });
  if(!job&&c.route==='company'&&c.attempts?.some(n=>n>0)&&!c.interview&&!seen.interview)return once('interview',{
    ito:'面接で何を聞かれたん？　次に聞かれたらこう答えたい、っていうのがあったら、私が聞き役するで。',
    yu:'面接、お疲れさま。帰りに飲む分も持っていって。今日は話をするより、ゆっくりしたいかな？',
    shiori:'面接でうまく言えなかったこと、今ならどう話す？　何度でも付き合うよ。',
    rin:'面接お疲れさん。今なら答えられそうな質問、うちがもう一回聞いたろか？',
    gaku:'面接、お疲れさま。今日はもう、僕の隣で川を眺めてるだけでもいいよ。'
  });
  if(!job&&c.route==='company'&&c.interns?.length&&!seen.interview&&!seen.intern)return once('intern',{
    ito:'インターン、どうやった？　帰りにうちの店で会社の本を探してた子も、今ごろ働いてるんかな。',
    yu:'インターンに行ってみてどうだった？　僕は最初に店を任された日のこと、まだ覚えてるよ。',
    shiori:'インターンでいちばん面白かったこと、教えて。生徒に働くってどんな感じか聞かれたの。',
    rin:'インターン、どうやった？　どんな人と一緒に働きたいと思った？',
    gaku:'インターン先の通勤路、どんなところだった？　君が毎日見るかもしれない景色、気になるんだ。'
  });
  if(!job&&c.route==='academic'&&c.posts?.some(p=>p.y===m.y&&['sent','interview'].includes(p.status))&&!seen.application)return once('application',{
    ito:'公募に出したんやね。きみがこれからやりたい研究のとこ、私にも読ませてくれへん？',
    yu:'公募の書類、出したんだね。次にどんな研究をしたいか、僕にも話してよ。',
    shiori:'公募に応募したんだね。面接の練習なら、私もいろいろ質問していい？',
    rin:'応募した先でやってみたいこと、うちにも聞かせてな。',
    gaku:'応募した研究室の近く、歩けそうな川はあるかな。地図、ちょっと見せて。'
  });
  const talk=m.talks.find(a=>a.award&&a.w>104&&a.w>=r.w&&a.w<=m.w&&a.w>=m.w-8);
  if(talk&&!seen.award)return once('award',{
    ito:'「'+talk.award+'」やって！　私、こっそり手帳に書いといたんよ。おめでとう。',
    yu:'「'+talk.award+'」、おめでとう！　本番でいちばん気持ちよく話せたのはどのあたり？',
    shiori:'「'+talk.award+'」って、すごいね。今度、私の授業の出だしも聞いてみてくれる？',
    rin:'「'+talk.award+'」、おめでとう！　今日はちょっとええお菓子、買うて帰ろ。',
    gaku:'「'+talk.award+'」、おめでとう！　記念に一枚いい？　うん、今のままがいい。'
  });
  if([d.paperFollow,d.question].some(a=>a?.stage==='done'&&a.end>=r.w&&a.end<=m.w)&&!seen.junior)return once('junior',{
    ito:'後輩と一緒に図を見てた話、続きが気になっててん。最後は二人でどんな話したん？',
    yu:'後輩と図を見比べたんだね。教えてるつもりで、自分のほうが教わること、僕もあるよ。',
    shiori:'後輩と図を見たときのこと、楽しそうに話すね。生徒と一緒に問題を解いてるとき、私もそんな顔してるかな。',
    rin:'後輩と一緒に図を描いたんやね。今度は教える側かあ。',
    gaku:'後輩と図を見直したんだね。同じものを見ても、僕と君とで目が行くところ、いつも違うものね。'
  });
  const project=m.projects[m.active];
  if(!papers.length&&project?.title&&project.data?.some(x=>x.analyzed&&x.w>104&&x.w<=m.w)&&!seen.fig)return once('fig',{
    ito:'「'+project.title+'」の図、見せてくれる？　この前より、きみの話についていけると思うんよ。',
    yu:'「'+project.title+'」のグラフ、紙ナプキンの裏に描いてよ。どこが面白かったの？',
    shiori:'「'+project.title+'」の図、まず横軸から教えて。知らないことを教えてもらうの、久しぶりで楽しみ。',
    rin:'「'+project.title+'」って、どこがいちばん気になったん？　そこから聞きたいな。',
    gaku:'「'+project.title+'」の図、見てみたいな。君が気に入ったところ、僕にも分かるかな。'
  });
}
// Return to the result of each decision, without planning it all over again.
const sharedDays={
  ito:[
    '二人の本棚に一段だけ、まだ読んでへん本の棚、作ってん。きみの分の場所もあるで。',
    'このしおり、席札の試作品。私の名前ときみの名前、試しに隣に並べてみたんよ。',
    '電車で読むなら、これがええよ。あ、最後の章は家で読んでな。きっと泣いてしまうから。',
    'きみが選んだ本の帯、私が書くとしたら何て書くかな。「うちの大事な人のおすすめです」。……恥ずかし！',
    '私が持ってたほうの本に、きみが昔くれたメモ、挟まってたよ。ほら、待ち合わせの時間。',
    'もう閉店の音楽やね。きみが本を選ぶの待ってたら、私まで帰りたくなくなってしまうわ。'
  ],
  yu:[
    '静かなミル、見つけたよ。でも先に起きたほうが豆をひいてたら、香りで目が覚めるかもね。',
    '二人のブレンド、試してみたんだ。ちょっと苦い？　僕は、君が半分ミルクを足すところまで考えてたよ。',
    'あのパン屋さんで、朝の焼き上がりの時間も聞いてきた。早起きして一緒に行こうよ。',
    '君がカップを選ぶ前に、今日の気分を当ててみようか。……ふふ、自信があったんだけどな。',
    'いつも僕がいれてるから、たまには君のコーヒーが飲んでみたいな。僕はパンを焼く係。',
    '閉店のお知らせをしたら、君まで立ち上がるんだもんな。もう少し待っててよ。一緒に帰ろう。'
  ],
  shiori:[
    '机、横に並べたらこれくらいかな。赤ペンがそっちまで転がったら、拾ってね。',
    '二人の時間割、日曜の朝は空けておいたの。何もしない時間がほしかったんだ。',
    '夜道の下見に行かない？　途中の街灯のところ、今でも小さな花屋さんが開いてるの。',
    '生徒に「先生、最近よく笑いますね」って言われちゃった。そんなに顔に出てるかな。',
    '今日の帰り道は、先に手をつないだほうが道を決めるの。……はい、私の勝ち。',
    'ノートの端に書いてくれた絵、切り取って手帳に貼ったの。次のページにも描いてほしいな。'
  ],
  rin:[
    '今日はパン、二つ買うてきたよ。大きい方、そっちにあげる。',
    '台所に置くカレンダー、二人の休みがひと目で分かるようにしよ。',
    '家に帰って最初に聞きたい話、もう決めたで。今日いちばん楽しかったこと。',
    'そのマグカップ、うちのと並べたら、ちょうど絵がつながるねん。',
    '同じ家に帰るようになっても、ときどきここで待ち合わせしよな。',
    'どっちが先に寝ても、最後の一個はちゃんと半分残しとくから。'
  ],
  gaku:[
    '同じ橋から撮った二枚、見て。君の背中、どっちも左端にちょっと写ってる。そっちばかり見てたみたい。',
    'あの写真、額に入れてみたよ。僕は少し傾いてるほうが、あの日の感じが出てて好きだな。',
    '部屋の窓からこんなふうに朝日が入ったら、僕のほうが先に目を覚ましそうだ。君はもう少し寝てていいよ。',
    '飛び石を渡ってるとき、いつも君が半歩先で手を出してくれるよね。今日は僕から。',
    'あの鳥、向こう岸で待ってるみたい。僕たちが渡ると、またこっちに戻ってくるんだろうな。',
    '写真の裏に二人で一言ずつ書いてみようよ。何年かたったら、そっちばかり読み返しそうだ。'
  ]
};
// The five household decisions are a sequence, not recurring errands.
// Only ordinary dates rotate once the shared plans have been made.
function engagedDate(s,id,cycle){
  const m=s.m,r=m.social.engagement;
  const news=engagedNews(s,id);
  if(news)return news;
  const n=r.trips||0;
  r.trips=n+1;
  if(n<together[id].length)return together[id][n];
  if(m.y>=4&&r.yearOuting!==m.y){
    r.yearOuting=m.y;
    return doctoralDates[id][m.y-3];
  }
  const season=Math.floor((m.month+9)%12/3);
  if(!r.seasons?.[season]){
    (r.seasons??={})[season]=true;
    return seasonDays[id][season][1];
  }
  const cursor=r.dayOut||0;
  r.dayOut=cursor+1;
  const days=sharedDays[id].flatMap((date,i)=>[date,cycle[i]]);
  return days[cursor%days.length];
}
function engagementEnding(s,offer){
  const m=s.m,id=m.partner,passed=m.doc.degree.passed;
  const job=workPlace(offer);
  if(!passed&&!job)return {
    ito:'今日までのこと、私も覚えてるで。次のページ、二人でゆっくり考えよか。',
    yu:'今日はお疲れさま。明日の朝は、ゆっくり二人でコーヒーをいれようよ。',
    shiori:'春からのことは、明日一緒に考えよう。今日は手をつないで、ゆっくり帰りたいな。',
    rin:'これからも、急がんと決めていこ。今日は二人でゆっくり帰ろ。',
    gaku:'この川を初めて一緒に歩いたときのこと、覚えてる？　またここから、二人で歩こう。'
  }[id];
  const congratulations=passed?'博士号、おめでとう！　':'';
  return congratulations+({
    ito:m.social.engagement.w===m.w?'二人の本棚の一番上、きみのために空けとくね。':passed?'本棚の一番上の段、きみの博士論文のために空けといたで。':'あの本棚の一番上、きみの実験ノートのために空けといたで。',
    yu:'明日の朝の一杯は僕に任せて。お湯が沸くまで、少しだけ寝坊してていいからね。',
    shiori:'今日は遠回りしよっか。手帳を開く前に、もう少しだけ手をつないで歩きたいな。',
    rin:'帰りに大福、二つ買お。二人の家の、あの引き出しに入れる分。',
    gaku:m.social.engagement.w===m.w?'もう一枚撮ろうよ。今度はちゃんと笑えるかな。':'今日は二人でシャッターを押そう。あの日の、ちょっとぶれた一枚と並べて飾りたいんだ。'
  }[id])+(job?{
    ito:'「'+job+'」への通勤に読む本も、選んであるんよ。',
    yu:'「'+job+'」への初出勤の日も、二人で飲む時間を残しておこうね。',
    shiori:'「'+job+'」に通うようになっても、帰りに待ち合わせようね。',
    rin:'「'+job+'」まで、何時に出たら間に合うか、一緒に調べよっか。',
    gaku:'今度は「'+job+'」までの道を歩こうよ。'
  }[id]:'');
}
function outing(s,id){
  const m=s.m,t=m.social,n=t.dates[id]||0,p=m.partner===id;
  const place=id==='ito'?'shop':id==='gaku'?'river':'cafe';
  const other={
    ito:['この本の最後の一行、きみがどんな顔して読むのか見たいねん。読み終わるまで隣におってもええ？','二人で一冊ずつ選んで、次に会うまで交換しよか。私のは……あかん、顔に出そう。'],
    yu:['君と来ると、ついお店の人の動きを見ちゃうな。今日はお客さんなのにね。','おかわり、どうする？　僕はあと一杯ぶん、話の続きが聞きたいんだけど。'],
    shiori:['さっきの子に「先生、今日は楽しそうですね」って言われたの。そんなに顔に出てたかな。','塾の帰りにね、ここに寄ろうって何度も思ったの。ケーキが二種類あるから、半分ずつ食べよ。'],
    rin:['今日はお菓子持ってくるの忘れてん。……うそ。ほら、二人分。','うちが先に着いて、そっちが入ってくるとこ見るの、好きやねん。'],
    gaku:['あの二羽、同じ石を狙ってる。……おっと、先に乗ったのは君か。','さっき撮ったの、見て。いつもより低いところからだと、川が海みたいに広く見えるんだ。']
  };
  const spring={rin:'四月からも、たまにはこの席で待ち合わせしよな。',ito:'四月になっても、読んだ本の話、いちばんに聞かせてな。',yu:'春の新しいブレンド、最初の一杯は君に飲んでほしいんだ。',shiori:'四月になったら、お互いの一週間の予定、またここで書き込もうね。',gaku:'春になったら、同じ場所でまた一枚撮ろう。今度は僕も一緒に写りたい。'};
  const cycle=[...dates[id],...(p?other[id]:[])];
  if(m.lab==='theory'&&id==='ito')cycle[0]='この本のしおり、きみのノートの式を使えないかな。いちばん好きな一行を選んでくれへん？';
  if(m.lab==='theory'&&id==='shiori')cycle[0]='生徒に「答えが分からない問題を、どうやって答え合わせするの？」って聞かれたの。きみなら何て答える？';
  const special=p&&m.y>2&&t.holidayYear!==m.y;
  // An outing with another friend in March must not use the partner's one-off line.
  const lastSpring=p&&m.y===2&&m.month===3&&t.springPartner!==id;
  const recalled=lastSpring&&t.spring&&s.dialogueLog?.scenes?.some(scene=>scene.lines?.some(line=>line.text===spring[id]));
  const engaged=p&&t.engagement?.id===id;
  const justEngaged=engaged&&!t.engagement.outing;
  const season=Math.floor((m.month+9)%12/3),key=id+(p?'Partner':'Friend');
  // December to February is one winter; March starts the spring of the next year.
  const marker=(m.y+Number(m.month===3))+'-'+season;
  const seasonal=t.seasonDays?.[key]!==marker;
  const seasonKey=key+season;
  const recurring=seasonal&&t.lastSeasonLine?.[seasonKey]===seasonDays[id][season][+p];
  let text;
  if(justEngaged&&!m.doc?.degree?.submitted&&!m.doc?.degree?.failed){text=promises[id][3];t.engagement.outing=true;}
  else if(engaged){text=engagedDate(s,id,cycle);t.engagement.outing=true;}
  else if(special){text=doctoralDates[id][m.y-3];t.holidayYear=m.y;}
  else if(lastSpring&&!recalled)text=spring[id];
  else{
    (t.seasonDays??={})[key]=marker;
    if(seasonal&&!recurring)text=seasonDays[id][season][+p];
    else{
      const cursor=(t.dateCursor??={})[key]??n;
      text=cycle[cursor%cycle.length];t.dateCursor[key]=cursor+1;
    }
    if(seasonal)(t.lastSeasonLine??={})[seasonKey]=text;
  }
  if(lastSpring)t.springPartner=id;
  t.dates[id]=n+1;
  if(p)(t.lastDate??={})[id]=m.w;
  see(s,id);MX.gain(s,'money',-300);MX.gain(s,'energy',18);MX.bond(s,id,6);
  MX.say(s,id,text,place,p?'ふたりの休日':'休日の寄り道');
  offerDate(s,id,place);
  if(p&&n%3===2)MX.say(s,'me',n%6===2?'もう帰りの時間か。駅まで、ちょっと遠回りしていこうか。':'別れ際に次の約束をした。帰り道に、何度もカレンダーを開いてしまう。',place);
}
function offerDate(s,id,place){
  if(!Campus.canDate(s,id))return;
  const rin=place==='home'?'あ、ちょっと待って。……用事がなくても声、聞きたいって思うんよ。うち、ずっと好きやってん。付き合ってくれへん？':Campus.rinConfession;
  MX.ask(s,id,({rin,ito:'本の話なら何時間でもできるのに、これだけ言うのにずいぶんかかってしまった。きみが好きやねん。付き合ってくれへん？',yu:Campus.yuConfession(s),shiori:'生徒には、答えを急がなくていいよって言うんだけど……。私、あなたのことが好き。恋人になってくれませんか？',gaku:'一人で撮ってても、次は君と見たいなって思うんだ。僕と付き合ってほしい。'})[id],
    [choice('date:'+id,'自分も同じ気持ちだよ'),choice('friend:'+id,'これからも友達でいたい')],place,place==='home'?'通話を切る前に':'帰り道に');
}
function startMentoring(s,j){
  if(!j)return;
  const count=s.m.social.mentored[j.id]||0;
  MX.ask(s,j.id,mentorQuestion(s,j.id,count),[choice('solve:'+j.id,'記録を並べて原因を探す'),choice('show:'+j.id,'確認の手順を見せる'),choice('read:'+j.id,'手がかりになる論文を紹介'),choice('later',restFromMentoring)],'lab',count?'後輩と実験記録を囲んで':'教わる側から、教える側へ');
}
// Keep a student's question, control variable and eventual paper together.
const studentProjects={
  cutoff:['基底エネルギーの収束','打ち切り次数','計算したエネルギーが、打ち切り次数を増やしても微妙に動きます。'],
  size:['有限系の励起ギャップ','格子の大きさ','クラスターを一つ大きくしたら、励起の山が動いたんです。'],
  contacts:['電気抵抗測定の再現性','電圧端子の間隔','試料を付け替えたら、同じ温度でも抵抗の値が違うんです。'],
  field:['磁場の向きとNMRスペクトルの分裂','磁場の向き','同じ磁場のはずなのに、今度はピークが二本に分かれて見えます。'],
  rf:['励起パルスの強度とNMR信号','パルスの強さ','前はきれいに出てたエコーが、同じ温度でほとんど見えなくて……。'],
  ac:['交流磁場の振幅と超伝導転移の幅','交流磁場の振幅','交流磁化率が下がり始めるところ、前よりなだらかに見えるんです。'],
  current:['測定電流による抵抗転移の変化','測定電流','同じ試料なのに、抵抗がゼロになる温度が前の記録と違うんです。'],
  cooling:['冷却速度と結晶の大きさ','冷却速度','同じ原料を使ったのに、今度は小さい結晶ばかりなんです。'],
  diffraction:['粉末の配向と回折強度','粉末の詰め方','回折ピークの位置はぴったり合うのに、強度の比が合いません。'],
  pressure:['加圧下での転移温度の変化','試料にかかる圧力','高圧セルの測定で、標準試料の転移温度まで変わってるんです。'],
  axis:['磁化の異方性と試料の方位','結晶の向き','前と同じ試料を測ったら、磁化の値がずいぶん小さくなりました。'],
  anneal:['熱処理による残留抵抗の変化','熱処理の時間','同じ結晶から切り出したのに、低温の抵抗に差があるんです。'],
  angle:['試料の角度とスペクトル強度','取り付けた角度','前は見えていたバンドが見えません。試料を載せ替えてからみたいで……。'],
  polarization:['光の偏光方向とバンドの見え方','光の偏光方向','同じ位置を測ったはずなのに、片方のバンドだけ薄くなっています。'],
  energy:['光子エネルギーによる分散の変化','光子エネルギー','前のビームタイムと同じ方向で切ったのに、バンドの底がずれて見えます。']
};
const studentThemes={
  theory:['cutoff','size'],
  home:['contacts','field','rf','ac','current'],
  macro:['cooling','diffraction','pressure','axis','anneal','current','contacts','ac'],
  beam:['angle','polarization','energy']
};
function studentTheme(s,id){
  const rec=book[id],t=s.m.social;
  if(t.studentThemes?.[id])return t.studentThemes[id];
  // Old saves already in progress used one topic per lab.
  if(t.mentored[id])return s.m.lab==='beam'?'angle':'contacts';
  const topics=studentThemes[s.m.lab],intake=rec?.intake??(rec?.b===B?2:1);
  const seat=rec?.seat??(Number(id.slice(-1))||0);
  return topics[(intake-1+seat)%topics.length];
}
function mentorTitle(s,id){
  return studentProjects[studentTheme(s,id)][0]+'　'+label(s,id)+'との共同研究';
}
function mentorQuestion(s,id,n){
  const [,control,question]=studentProjects[studentTheme(s,id)];
  if(!n)return '先輩、'+question+'　どこから見直したらいいですか？';
  if(n===1)return control+'だけを変えた記録を集めてみたんです。前の結果と一緒に見てもらえますか？';
  if(n===2){
    const paper=s.m.papers.find(p=>p.who===id&&p.title===mentorTitle(s,id));
    if(paper?.status==='published')return 'あの論文を読んだ人から、同じように測ってみたいってメールが来たんです！　手順、どう説明しましょう？';
    if(paper?.status==='draft')return 'このままだと、同じ測定をしても結果が違った理由が伝わらなくて。原稿のここ、一緒に見てもらえますか？';
    return '今度は私が先に説明してみていいですか？　どの数値を残しておけば、後から見ても分かるか考えたんです。';
  }
  return [
    s.m.lab==='theory'?'引き継ぎ用に模型の式と入力例をまとめました。これだけで同じ計算ができますか？':'実験の引き継ぎメモ、書いてみました。これを見て、同じ条件を再現できそうですか？',
    '先輩、次の人に説明するつもりで図を描いたんです。これだけ見て、何を'+(s.m.lab==='theory'?'計算した':'測った')+'か分かりますか？',
    '「これ変だな」って思ったとき、先輩なら最初にどこを見ますか？',
    'うまくいった日のメモが一行しかなくて。どこからたどればいいですかね……。'
  ][(n-3)%4];
}
// The coaching bonus is consumed by the next B4 action. The memory survives
// it and can resurface once, when the player takes time to mentor a student.
function passOnAdvice(s,id){
  const t=s.m.social;
  if(!s.m.doc||t.passedAdvice)return;
  const advice=s.flags.firstMentorAdvice||Object.values(s.research?.retryAdvice||{})[0];
  const tip={
    prep:'次にどこから始めるか、ノートに印を付けとこか。',
    measure:'次に何から確かめるか、設定を見ながら決めとこか。',
    analysis:'どこまでを解析に使うかで、結果が変わるね。元のデータを見ながら一緒に考えよか。',
    read:'気になった図の説明から読んで、本文に戻ってみよか。'
  }[advice?.target];
  const senior=advice?.from&&Campus.familiarName(advice.from);
  t.passedAdvice={id,w:s.m.w,from:advice?.from||''};
  if(tip&&senior){
    const question={
      prep:'次の準備、途中で時間が来たら、どこまでやったか忘れそうで……。',
      measure:s.m.lab==='theory'?'次の計算、どの条件から確かめよう……。見直すところが多すぎて。':'次の測定、何から確かめよう……。見直すところが多すぎて。',
      analysis:'解析に使う範囲で、結果が違うんです。ここ、どうしたらいいですか？',
      read:'この論文、一ページ目から難しくて。読むのに何日かかるかな……。'
    }[advice.target];
    MX.say(s,id,question,'lab','あのときの先輩');
    MX.say(s,'me',tip,'lab');
    MX.say(s,id,'先輩って、なんでそんなにすぐ、次にやることが分かるんですか？','lab');
    MX.say(s,'me','……あれ？　ちょっと待って。これ、4回生のときに'+(s.m.lab==='home'?'':'固体量子研の')+senior+'に言われたことや。ほら、ここに書いてある。','lab');
    MX.say(s,id,'ほんとだ、今の先輩と同じ言い方だ。……私も、書いといていいですか？','lab');
  }else{
    MX.say(s,id,'先輩って、なんでそんなにすぐ、次にやることが分かるんですか？','lab','あのときの先輩');
    MX.say(s,'me',s.flags.retriedWithMentor?'4回生のときに失敗してな。先輩が一緒に考えてくれたんよ。':'すぐやと思った？　さっきノートをめくりながら、ずっと考えてたんよ。','lab');
    MX.say(s,id,'そうなんですか？　先輩なら、見ただけで分かるんやと思ってました。','lab');
  }
  MX.say(s,'me','……あのときの先輩も、こんなふうに迷いながら、隣に座ってくれてたんかな。','lab');
}
function mentorReply(s,id,n,cmd){
  const clue=studentProjects[studentTheme(s,id)][1];
  if(n===1)return {
    solve:'あ、前の記録と'+clue+'が違います！　先輩、ここ、もう一度確かめてみます。',
    show:'最初に設定を確かめて、次に'+clue+'を比べるんですね。次は自分でもやってみます。',
    read:'この論文の実験方法のところですね。自分たちとの違い、明日までに探しておきます。'
  }[cmd];
  if(n===2)return {
    solve:clue+'ごとに図を分けると、違いがはっきり出ますね。',
    show:'教わった順に確認したら、どこで差がついたか分かりました。',
    read:'あの論文と条件を並べたら、違いが見えてきました。'
  }[cmd]+'先輩、一緒に論文にしませんか？　最初の原稿、自分で書いてみたいです。';
  return {
    solve:[s.m.lab==='theory'?'入力ファイルと出力を並べてみます。初期値まで書いておくと、追いかけやすいですね。':'写真と時刻も並べてみます。同じ「午前中」でも、ずいぶん違いますね。','うまくいかなかったほうの記録も、ちゃんと残しておいてよかったです。','記録を一行ずつ読み上げると、自分が飛ばしてたところに気づきますね。'],
    show:['なるほど、最初にそこを見るんですね。次に誰かに教えるとき、まねしてみます！','今のところ、もう一回いいですか？　手元の写真も撮っておきたいです。','今度は私がやるので、ちょっと見ててください。あ、そこ、さっきと逆ですね。'],
    read:['ここの図、引用してもいいですね。自分たちとの違いが伝わりそうです。',s.m.lab==='theory'?'この論文、補足資料に反復計算の手順があるんですね。本文しか見てませんでした。':'この論文、補足資料に手順の写真があるんですね。本文しか見てませんでした。','この人たちも同じところで悩んでたんだ。続き、読んでみます。']
  }[cmd][(n-3)%3];
}
function deferMentoring(m){
  // Both the direct command and the student picker reserve a week before
  // the reply. Declining is rest and must not count as a mentoring visit.
  if(m.action?.id==='social:mentor')Object.assign(m.action,{id:'social:mentorRest',label:restFromMentoring,strain:0});
}
function doAction(s,action){
  const [,cmd,id]=action.split(':'),m=s.m,t=m.social;
  if(cmd==='plans')return plans(s);
  if(cmd==='lounge')return lounge(s);
  if(cmd==='revisit'&&id===m.partner&&t.proposalDeferred===id){askProposal(s,true);return;}
  if(cmd==='hangout'){
    MX.say(s,'me',m.y===1?'「あと一回」が、月曜から金曜まで続いた。金曜の夜にようやく勝てた！　で、今週の実験ノートは……日付しか書いてない。':'予選で負けたのに、審判と応援で最終日まで皆勤。今週の研究報告、まさか対戦表を見せるわけにもいかんよなあ。','room','気づけば金曜日');
    for(const member of members(s))if(/^[MD]/.test(member.year)||member.year===B){
      MX.bond(s,member.id,3);
      if(member.id===m.partner)see(s,member.id);
    }
    MX.gain(s,'energy',20);return;
  }
  if(cmd==='meet'){
    if(id==='rin'&&m.partner!==id)return;
    return outing(s,id);
  }
  if(cmd==='practice')return MEvents.partnerPractice(s,true);
  if(cmd==='peer')return peer(s,id);
  if(cmd==='mentor')return startMentoring(s,consultees(s)[0]);
  if(cmd==='sample'){
    const remote=m.y>2,local=here(s,'sora');
    if(t.sample===1){
      const question='同じ日に作った二つの結晶。この写真の左と右、見た目で違いが分かる？';
      MX.say(s,'sora',remote?'修士の頃に作った結晶、二つあったやろ？　先生から当時のデータ届いたで。今、画面見えてる？':
        local?question:'来てくれてありがとう！　'+question,
        remote?'home':'lab',remote?'森田と通話　修士の頃のデータ':local?'森田との共同研究':'マクロ量子研を訪ねて');
      MX.say(s,'me',remote?'うん。写真やとそっくりやけど、転移の幅が違うなあ。同じ目盛りで描き直して送るわ。':'写真だけだと分からないけど、測ったら転移の幅が違う。条件をそろえた図で比べよう。',remote?'home':'lab');
      MX.gain(s,'exp',3);t.sample=2;
    }else if(t.sample===2){
      MX.say(s,'sora',remote?'仕事帰りにメール見たで。これ、横軸そろえたら一目で分かるなあ！　あの写真と並べて、僕が原稿書いてみるわ。':
        (local?'':'送ってくれた図、今見たで。')+'横軸をそろえると、こんなに違うんやな。解析ありがとう！　試料の写真と並べて論文にしよう。',
        local?'room':'home',local?'実験ノートを共有':'森田からの返信');
      MX.gain(s,'analysis',3);t.sample=3;
      MPaper.collab(s,crystalTitle,'sora');
    }else return;
    MX.gain(s,'energy',-6);MX.bond(s,'sora',5);
  }
  if(cmd==='help'){
    if(m.y>2){
      const student=members(s).find(p=>p.year==='M2')||junior(s);
      const field={
        theory:['相互作用と基底状態','ギャップの異方性','励起と有限サイズ','転移温度の圧力変化','模型の相図'],
        home:['磁場と共鳴線幅','低温での抵抗変化','共鳴周波数と温度','試料による転移幅の違い','磁場方向と緩和率'],
        macro:['結晶の方位と磁化','回折ピークと格子定数','結晶成長と試料組成','焼成条件と結晶性','圧力下の磁気転移'],
        beam:['低温でのバンド分散','電子状態と測定面','フェルミ面と試料方位','偏光による強度の変化','温度変化とスペクトル幅']
      }[m.lab][m.y-3];
      const title=field+'　'+label(s,student.id)+'との共同研究';
      MX.say(s,student.id,'「'+field+'」の図、重ねて描いたら違いが出ました！　先輩、この一枚を最初に持ってきてもいいですか？','room','後輩と作る論文');
      MX.say(s,'me','うん。見比べるところ、矢印を一本だけ入れてみよか。……よし、これで先生に見せに行こう。','room');
      MX.bond(s,student.id,5);MX.gain(s,'energy',-6);MX.gain(s,'analysis',3);
      (t.helped||={})[m.y]=true;
      MPaper.collab(s,title,student.id);
      LabIdeas.show(s,'help');
      return;
    }
    const who=m.lab==='theory'?'thD':m.lab==='beam'?'beamD':m.lab==='home'?'ritsu':'mE0';
    const topics={theory:['基底状態の相図','磁化率のサイズ依存性'],home:['磁場ごとのNMR線幅','磁場中のスペクトルの温度変化'],macro:['焼成温度ごとの回折図形','磁化に現れる試料依存性'],beam:['電子状態の角度依存性','フェルミ面の温度変化']};
    const title=topics[m.lab][m.y-1];
    MX.say(s,who,'「'+title+'」の図、助かったよ。図の読み方を説明してくれたところ、原稿にも加えておくね。','room','先輩との共同研究');
    MX.bond(s,who,5);MX.gain(s,'energy',-6);MX.gain(s,'analysis',3);
    (t.helped||={})[m.y]=true;
    MPaper.collab(s,title,who);
    LabIdeas.show(s,'help');
  }
}
function choose(s,action,config){
  const [,cmd,id]=action.split(':'),m=s.m,t=m.social;
  const hostId=host(s);
  // The Tanabata and festival questions are addressed directly by the
  // current host. Answering counts as contact, not an outing.
  if(hostId===m.partner&&['wish','demo','booth'].includes(cmd))see(s,hostId);
  switch(cmd){
    case 'back':break;
    case 'plans':plans(s);break;
    case 'pupils':case 'team':case 'faculty':case 'pair':rosterMenu(s,cmd,Number(id)||0);break;
    case 'advise':{
      const j=consultees(s).find(p=>p.id===id);
      if(j&&reserveWeek(s,'mentor',j.name+'の相談に乗る'))startMentoring(s,j);
      break;
    }
    case 'teacher':teacherMenu(s,id);break;
    case 'consult':case 'joint':consult(s,id,cmd==='joint');break;
    case 'circle':readTogether(s);break;
    case 'assist':assist(s,id);break;
    case 'dinner':
      if(s.money>=500&&m.action?.id==='social:lounge'){
        MX.gain(s,'money',-500);MX.gain(s,'energy',12);MX.bond(s,id,4);see(s,id);
        const dinners=['ここの定食、ごはんの大盛りも同じ値段なんですよ。……あ、もう大盛りにしてる！','今日の小鉢、おいしいですね。来週もこれがいいなあ。','お店の人、注文する前に人数分のお茶を用意してくれてたんですね。窓から見えてたのかな。'];
        MX.say(s,id,dinners[(t.meals||0)%dinners.length],'cafe','喫茶店の日替わり定食');
        t.meals=(t.meals||0)+1;
      }
      break;
    case 'propose':case 'waitProposal':answerProposal(s,id,cmd==='propose');break;
    case 'chair': {
      const d=t.chair;
      if(!d?.first||d.reply)return;
      d.reply=id;
      const honest=id==='honest';
      MX.say(s,'me',honest?'ごめん、今は分からん。一緒に見よか。':'そこの椅子、こっちに寄せて。昨日の記録から一緒に読もか。','lab');
      MX.say(s,d.first,honest?'え、先輩もですか？　……ちょっと安心しました。実は、もう一個聞きたいことがあって。':'えっと、昨日は……あ、この辺、写真も撮ってました。取ってきます！','lab');
      MX.say(s,'me','椅子をもう一脚、隣に寄せた。こんなふうに二人で画面をのぞき込むの、前にもあったな。','lab');
      MX.bond(s,d.first,3);MX.gain(s,honest?'talk':'read',1);
      break;
    }
    case 'stay':MX.say(s,labFriend(m),'了解！　ひと段落したら、また声かけるね。','room');break;
    case 'hangout':
      if(!m.force&&m.stage==='plan')MX.force(s,'social:hangout',m.y===1?'研究室のみんなとボードゲーム':'研究室の卓球大会','みんなと遊ぶ一週間');
      break;
    case 'ramen':
      MX.say(s,senior(m),m.lab==='home'?'あったまるなあ。今日はもう研究の話はやめとこ。……で、あのグラフやけど。':'いただきます！　今日はもう研究の話は禁止。……あ、そうだ、さっき見せてくれた図なんだけど。','cafe','閉店間際のラーメン屋');
      MX.say(s,'me','結局、替え玉が来るまでずっとその話をしていた。ごちそうさまでした！','cafe');
      MX.gain(s,'energy',12);MX.bond(s,senior(m),4);break;
    case 'pass':
      // The dinner and camp invitations also use social:pass.
      if(config?.leaveRecreation){
        MX.gain(s,'energy',earlyRest);
        MX.say(s,'me','今日は帰ろう','home',recreationTitle(m));
      }
      break;
    case 'withPartner':recreationDate(s);break;
    case 'board':finishBoard(s,id,config);break;
    case 'date':
    case 'friend':{
      if(m.partner||id==='rin'&&!Campus.canDate(s,id))return;
      const place=id==='rin'&&m.action?.id==='social:peer:rin'&&peerPlace(s,id)==='home'?'home':'river';
      s.flags['asked_'+id]=true;
      if(cmd==='date'){
        s.flags.partner=m.partner=id;
        s.flags.partnerSince=52+m.w-1;
        see(s,id);MX.bond(s,id,5);
        if(id==='rin')MX.say(s,id,'ほんまに？　……ああ、よかった。ほな、次の休みはデートやね。',place);
        MX.say(s,'me',fullName(s,id)+'と付き合うことになった。次の休日に、ふたりで出かける予定を入れた。',place,'これからも隣に');
      }else MX.say(s,id,id==='rin'?'そっか。ちゃんと聞いてくれて、ありがとう。これからも、ええ友達でおってな。':'ちゃんと聞いてくれてありがとう。これからも一緒に遊ぼうね。',place);
      break;
    }
    case 'teammate': {
      if(!members(s).some(p=>p.id===id))break;
      if(id===m.partner){recreationDate(s);break;}
      see(s,id);recreationBonds(s,id,5);MX.gain(s,'energy',12);
      const r=recreation(m);
      if(offerBoardSquare(s,'pair',id))break;
      recLine(s,id,staff(person(s,id))?r.faculty:r.teammate,label(s,id)+'とペアに');
      break;
    }
    case 'bowl':
    case 'photo': {
      const kid=junior(s)?.id||hostId,round=recRound(m);
      recreationBonds(s,kid,4);
      MX.gain(s,cmd==='bowl'?'energy':'talk',cmd==='bowl'?12:2);
      if(offerBoardSquare(s,cmd,kid))break;
      recLine(s,'me',cmd==='bowl'?round.play:round.photo);
      break;
    }
    case 'wish':t.wish=id;break;
    case 'demo':
      MX.gain(s,'talk',3);MX.say(s,'me','磁石は宙に浮いてるのに、傾けても落ちないね。磁石と超伝導体の間、紙を一枚通してみる？','lorentz','磁気浮上の実演');break;
    case 'booth':
      MX.gain(s,'energy',10);MX.say(s,'','行列の先に最後のひとつ。'+gift(s,'festival-treat'),'festival');break;
    case 'camp': {
      const win=MX.roll(s)<.5;
      MX.say(s,'','ガラガラ、ころん。金色のカプセルの中に、折り畳まれた時間割が入っていた。','classroom','一夜の研究合宿');
      for(const key of ['study','exp','analysis','read','talk'])MX.gain(s,key,win?10:-10);
      if(!win)MX.gain(s,'energy',100);
      MX.say(s,'me',win?(m.lab==='theory'?'計算':'実験')+'、解析、発表、全部を一晩で！？　朝にはノートが一冊埋まっていた。':'「自由時間」の次も「自由時間」。目が覚めたら、昨日考えていたことをすっかり忘れていた……。',win?'lab':'home',win?'大当たりの時間割':'よく寝た朝');
      break;
    }
    case 'later':deferMentoring(m);MX.gain(s,'energy',12);MX.say(s,'me','ごめん、今日はちょっと休ませて。次に声をかけてくれたら、一緒にノートを見よう。','lab');break;
    case 'solve':
    case 'show':
    case 'read': {
      (t.studentThemes??={})[id]??=studentTheme(s,id);
      const n=t.mentored[id]=(t.mentored[id]||0)+1;
      if(t.followStudent===id)delete t.followStudent;
      (t.lastLesson??={})[id]=m.w;
      if(n===1)(t.firstLesson??={})[id]=m.y;
      const lessons=(t.lessons??={})[id]??={};
      lessons[cmd]=(lessons[cmd]||0)+1;
      MX.gain(s,{solve:'exp',show:'talk',read:'read'}[cmd],3);
      MX.gain(s,'energy',-5);MX.bond(s,id,5);
      MX.say(s,id,mentorReply(s,id,n,cmd),'lab','後輩の実験ノート');
      if(n===1){
        newcomerAside(s);
        passOnAdvice(s,id);
      }
      if(n===1&&m.w<MX.limit(m)-1)t.upcoming.push({id,kind:cmd,w:m.w+2});
      if(n===2){
        if(MPaper.collab(s,mentorTitle(s,id),id,cmd)){
          MX.say(s,'me','うん。筆頭は'+label(s,id).split(' ')[0]+'さんやな。こっちは比較の図を仕上げるわ。書けたところから、お互いに見せ合おう。','lab','二人で書く一本');
        }
        MX.achieve(s,'ms-mentor');
      }
      break;
    }
  }
}
// Prefer a collaboration the player chose over an automatic facility paper.
function collaborationMemory(s){
  const articles=(s.m.papers||[]).filter(p=>!p.first&&p.status==='published'&&p.who&&p.title);
  const facility=p=>!!(p.beamVisit||MPaper.beamReportNumber(p.title));
  const p=articles.find(p=>!facility(p))||articles[0];
  if(!p)return '';
  if(p.who==='sora'&&p.title===crystalTitle)return '森田と二つの結晶の転移幅を比べた図が、二人の名前の並ぶ論文に載った。';
  if(facility(p)&&!['beamD','量子ビーム研の先輩'].includes(p.who))return label(s,p.who).split(' ')[0]+'さんと交代で記録したデータが、電子の分散を追う論文になった。';
  if(facility(p))return '晴海先輩と交代で測ったデータが、電子の分散を追う論文になった。';
  if(p.title.endsWith('との共同研究'))return label(s,p.who).split(' ')[0]+'さんと測定記録を見比べた日が、「'+p.title.split('　')[0]+'」の論文につながった。';
  const mentor={ritsu:'涼介先輩',beamD:'晴海先輩',mE0:'芝田先輩'}[p.who];
  return mentor?mentor+'に頼まれて描いた「'+p.title+'」の図が、共著論文に載った。':'「'+p.title+'」の著者欄に、自分の名前も並んだ。';
}
function summary(s){
  const m=s.m,t=m.social, result=[];
  if(t.joint)result.push(['共同実験の約束',collaborator(s,t.joint.teacher)+'と「'+m.projects[t.joint.project].title+'」の次の測定に取り組む。']);
  if(t.reader)result.push(['論文輪読',t.pages%3+'回を終えた。「一緒に研究する」で続きが読める。']);
  if(memory(s))result.push(['モニターの前の椅子',memory(s)]);
  for(const [w,photo] of Object.entries(t.boardPhotos||{}))
    if(photo?.caption&&MX.cal[w])result.push([MX.grade(MX.cal[w].y)+'　すごろくの記念写真','「'+photo.caption+'」']);
  if(t.passedAdvice?.from)result.push(['あのときの先輩','4回生のときに'+Campus.familiarName(t.passedAdvice.from)+'から教わったことを、今度は'+label(s,t.passedAdvice.id).split(' ')[0]+'さんとノートに書き留めた。']);
  if(m.partner){
    const gap=sinceContact(m);
    const engaged=t.engagement?.id===m.partner;
    const pause=gap<m.w-(t.met[m.partner]??0)?'（療養期間を除く）':'';
    result.push([(engaged?'婚約者　':'恋人　')+label(s,m.partner),(engaged?MX.date(t.engagement.w)+'に婚約。':'')+(gap?'最後に交流してから '+gap+'週'+pause+'。':'今週は交流した。')+lastDate(m)]);
  }
  if(Object.keys(t.reports).length)result.push(['同期からの便り',Object.keys(t.reports).map(id=>label(s,id)+'　'+latest(m,id)).join('\n')]);
  if(t.masterMail)result.push(['修士の思い出　進路が決まった頃の便り',Object.entries(t.masterMail)
    .map(([id,key])=>label(s,id)+'「'+highlights[key]+'」').join('\n')]);
  const progress=crystalProgress(m);
  if(progress)result.push(['森田との共同研究',progress[1]]);
  if(Object.keys(t.mentored).length)result.push([m.lab==='theory'?'後輩との計算':'後輩との実験',Object.entries(t.mentored).map(([id,n])=>label(s,id)+'　相談 '+n+'回'+(n>=2?'　共著に参加':'')).join('\n')]);
  return result;
}
globalThis.MSocial={atBeamline,isJunior,commitsWeek,reunionTitle,reunionText,reconcileProposal,firstTour,visitFirst,firstExperiment,recreationTitle,offerHangout,visitingAlum,sameUniversity,beamCelebration,grantWish,engagementEnding,speakerLook,speakerYear,jointBonus,finishJoint,host,junior,memory,init,restore,paperCake,returnCake,careerNews,collaborationMemory,analysisAdvice,researchHelp,week,after,actions,doAction,choose,summary,person,members,present,profile,friends,see,distanceAfterPractice};
})();

