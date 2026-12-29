
// The doctoral years share one clock with M1 and M2. Applications, grant
// payments and the annual decision are serializable, even during a reply.
globalThis.Doctor=(()=>{
 'use strict';
 const names={grow:'GROW',dc1:'学振DC1',dc2:'学振DC2'};
 const amount={grow:3000,dc1:5000,dc2:5000};
 const yen=n=>n.toLocaleString('ja-JP')+'円';
 const dc2=(y,lv=0)=>({id:'dc2',y,...MX.jsps(y),lv,status:''});
 const grow=y=>({id:'grow',y,open:MX.at(y,2,3),due:MX.at(y,3,4),result:MX.at(y+1,6,4),lv:0,status:''});
 function init(s){
  const m=s.m,d=m.doc;
  const award=m.dc1==='採択'?'dc1':m.grow==='採択'?'grow':'';
  // Leave the existing grant action indices intact for pending choices.
  d.funding={award,paid:0,sum:0,last:0,rounds:[
   grow(3),dc2(3),grow(4),dc2(2,m.life?.applications?.dc2||0)
  ]};
  MX.say(s,'me','修了式の写真を机に飾った。名札の「M2」を「D1」に書き替える。何度も見てきたあの一文字が、今日は自分の名前の横にある。','room','博士後期課程の春');
 }
 function allowed(f,id){
  return f.award!=='dc1'&&f.award!=='dc2'&&!(id==='grow'&&f.award==='grow');
 }
 // Selection closes applications in September. The paying program only
 // changes at the start of the next academic year, including on old saves.
 function dc2Schedule(m){
  const f=m.doc?.funding;
  if(f?.award!=='dc2')return;
  const r=f.rounds.find(a=>a.id==='dc2'&&a.status==='採択');
  if(!r)return;
  const year=(MX.cal[r.result]?.y??r.y+1)+1;
  const previous=r.previousAward??(m.grow==='採択'||f.rounds.some(a=>a.id==='grow'&&a.status==='採択'&&a.result<r.result)?'grow':'');
  return {start:MX.at(year,4,1),label:MX.grade(year)+'の4月第1週',previous};
 }
 function stipendAt(m,w=m.w){
  const dc=dc2Schedule(m);
  return dc&&w<dc.start?dc.previous:m.doc?.funding?.award;
 }
 function dc2Notice(dc){
  return (dc.previous==='grow'?'3月分まではGROWの支給が続く。':'')+
    dc.label+'からは学振DC2で、毎月'+yen(amount.dc2)+'もらえるんだ。';
 }
 function openDeadlines(m,easy=false,through=m.w){
  const f=m.doc.funding;
  return f.rounds.flatMap((r,i)=>allowed(f,r.id)&&!r.status&&through>=r.open&&m.w<=r.due?
   [{id:'doc:grant:'+i,name:names[r.id],open:r.open,due:r.due,need:(easy||r.id==='grow'?1:2)-r.lv}]:[]);
 }
 const canCite=(s,id)=>s.m.papers.some(p=>p.status==='published'&&(id==='grow'||p.first));
 function calendar(s,w){
  const m=s.m,f=m.doc.funding,out=[];
  const {y,month,week}=MX.cal[w];
  if(!m.fundingStopped&&week===1&&y<=5&&w>=m.w){
   const id=stipendAt(m,w);
   if(id)out.push(names[id]+' 入金');
  }
  if(month===4&&week===1)out.push(y===3?'博士後期課程へ':MX.grade(y)+'の春');
  if(month===3&&week===4&&y>=5)out.push(y===m.y&&m.doc.degree.passed?'学位授与式':'年度末の進路面談');
  for(const r of f.rounds){
   if(!allowed(f,r.id)&&!r.status)continue;
   if(w===r.open)out.push(names[r.id]+' 募集開始');
   if(w===r.due)out.push(names[r.id]+' 申請締切');
   if(w===r.result&&(r.lv||r.status)&&r.status!=='見送り')out.push(names[r.id]+' 採否通知');
  }
  return out;
 }
 function deposit(s){
  const m=s.m,f=m.doc.funding,id=stipendAt(m);
  if(!m.fundingStopped&&m.week===1&&m.y<=5&&id&&f.last!==m.w){
   const n=amount[id];
   MX.gain(s,'money',n);f.sum+=n;f.paid++;f.last=m.w;
   if(f.source!==id||m.w===MX.at(5,3,1)){
    const note=m.y===5&&m.month===3?'今月で最後の振込だ。通帳をめくると、実験に明け暮れてた月のことまで思い出す。':
     id==='dc2'&&dc2Schedule(m)?.start===m.w?'学振DC2の初めての振込だ。今月から毎月'+yen(n)+'。秋に採択の知らせを見た日のこと、今でもよく覚えてる。':
     '毎月初めに手元に残るのは'+yen(n)+'。'+(m.dc1==='採択'&&m.grow==='採択'?'GROWは辞退して、学振にお世話になる。':'これなら、欲しかった測定器にも手が届くかもしれない。');
    MX.say(s,'me',note,'home',names[id]+'の振込');
    f.source=id;
   }
  }
 }
 function week(s){
  const m=s.m,d=m.doc,f=d.funding;
  deposit(s);
  invitation(s);
  for(const r of f.rounds){
   const name=names[r.id];
   if(MX.dueNow(m,r.result)&&r.status==='申請中'){
    const rate=(r.id==='grow'?[0,50,80,100]:[0,0,20,40])[r.lv];
    const ok=MX.roll(s)*100<(s.flags?.superEasy?100:rate);
    r.status=ok?'採択':'不採択';
    if(ok&&r.id==='dc2')r.previousAward=f.award;
    if(ok)f.award=r.id;
    const comment=ok?(r.lv===1?'おめでとう！　何を明らかにしたいのか、初稿からよく伝わっていたね。':'おめでとう！　あの図、一緒に直した甲斐があったね。'):
      m.lab==='theory'?'残念やったね。あの計算、まずはどの条件で試してみようか。':'残念やったね。申請書に書いた実験、どこから始められるか一緒に考えよう。';
    MX.applicationResult(s,{name,week:r.result,grant:r.id,ok,comment});
    if(ok){
     const note=m.fundingStopped?'支給はないけど、自分で考えた研究計画が認められたのは、やっぱりうれしい。':
       r.id==='dc2'?dc2Notice(dc2Schedule(m)):'来月から、毎月'+yen(amount[r.id])+'。もう少し研究に時間を使えるぞ。';
     MX.say(s,'me',note,'home','採択通知').grantResult=r.status;
    }
   }
   if(!allowed(f,r.id)||r.status)continue;
   if(m.w===r.open)MX.say(s,'prof',name+'の募集が始まったよ。今度は、博士に入ってから自分で確かめたことを書き出してみよか。'+(r.id==='dc2'?MLife.dcAdvice(0,false,s.flags?.superEasy):'')+'締切は'+MX.date(r.due)+'。','room','申請書の相談');
   if(m.w===r.due-(m.lab==='beam'&&r.id==='dc2'?2:1))MX.say(s,'me',name+'の締切は'+MX.date(r.due)+'。'+(r.lv>=3?'原稿は完成。締切の週末に自動提出される。追加の作業は必要ない。':
     r.lv===2&&!canCite(s,r.id)?'推敲済みの原稿が締切の週末に自動提出される。':
     r.id==='dc2'?MLife.dcConflict(s,r.lv,r.due)||MLife.dcAdvice(r.lv,false,s.flags?.superEasy)+'出張に出るなら、その前に原稿を仕上げておこう。':r.lv?'最後にもう一度、読み直しておこう。':'応募するなら、今のうちに書き始めよう。'),'room','申請締切が近い');
  }
  interlude(s);
  if(m.lab!=='theory')labWeek(s);
 }
 // These conversations fit in a quiet week. They do not book an experiment,
 // roll a success check, replace the player's action, or invent paper evidence.
 // The speaker and replies survive a save even partway through a conversation.
 const lesson={
  theory:{
   slip:'「ちゃんと収束したなら、それが一番安定な解やね」。さっき、そう言い切ってしまった。',
   clue:'別の初期条件で、もっとエネルギーの低い解に落ち着くことがある。収束と安定性は別の話だ。',
   method:'初期条件を幾つか変えて、同じ温度での自由エネルギーを比較',
   reply:'小さい磁化から始めたら、別の解が出ました。先に見つけた方より、自由エネルギーが低いんです。'
  },
  home:{
   slip:'「NMRのピークが低くなったら、信号が減ったってことやで」。さっき、そう言い切ってしまった。',
   clue:'幅が広がっただけでも、山のてっぺんは低くなる。面積も比べんと。',
   method:'両端が見えるところまで範囲を広げて、測定条件をそろえて積分',
   reply:'冷やすとピークが半分くらいになったんですけど、面積はほとんど同じでした。幅が広がってたんです。'
  },
  macro:{
   slip:'「抵抗が小さい方がきれいな結晶やで」。別の形の試料やのに、そう答えてしまった。',
   clue:'断面積が大きくても、電圧端子の間が短くても、抵抗は小さくなる。',
   method:'試料の寸法と電圧端子の間隔から抵抗率を計算',
   reply:'低温の抵抗は二倍も違ったのに、抵抗率に直したら、誤差の範囲で重なりました。'
  },
  beam:{
   slip:'「この方向にはバンドがないね」。さっき、光電子の図を一枚見ただけでそう言ってしまった。',
   clue:'偏光と軌道の対称性の組み合わせで、光電子の強度がぐっと弱くなることがある。',
   method:'前の実験で偏光だけ変えて撮った二枚を比較',
   reply:'もう一方の偏光の図に、うっすら線がありました。同じ方向でも、こんなに見え方が変わるんですね。'
  }
 };
 // These are the junior's illustrations, separate from the player's
 // measurements, journal submissions, grades and roll sequence.
 const drafts={
  nmr:{
   issue:'二つの試料で同じ幅の共鳴線が見えた、と書きました。でも、片方だけ周波数の刻みが粗いんです。',
   find:'同じ温度と磁場で、細かく測った記録が両方ともあるかな。まず周波数の刻みをそろえて見てみよう。',
   sentence:'試料Aでは、2 K、1 Tで測った共鳴線の半値全幅は約0.10 MHzだった。',
   title:'周波数の刻みをそろえたスペクトル　2 K、1 T',x:'中心からのずれ (MHz)',y:'規格化強度',labels:['試料A','試料B'],
   curves:[[-.125,.01,.02],[-.1,.06,.1],[-.075,.21,.26],[-.05,.50,.55],[-.025,.84,.86],[0,1,1],[.025,.84,.86],[.05,.5,.55],[.075,.21,.26],[.1,.06,.1],[.125,.01,.02]]
  },
  home:{
   issue:'試料を替えても同じ温度で抵抗が下がるって書いたんです。あ、片方だけ磁場をかけた図ですね。',
   find:'両方ともゼロ磁場で測った記録、ノートにないかな。温度の目盛りもそろえて重ねてみよう。',
   sentence:'ゼロ磁場の試料Aでは、3 K付近で抵抗が急に下がる。',
   title:'ゼロ磁場での抵抗',x:'温度 (K)',y:'規格化抵抗',labels:['試料A','試料B'],
   curves:[[2.5,0,0],[2.8,.03,.01],[2.9,.17,.10],[3,.51,.42],[3.1,.89,.85],[3.2,.98,.97],[3.5,1,1]]
  },
  macro:{
   issue:'別の結晶でも反磁性が出たって書いたんです。でも二つ目の結晶だけ、磁場の向きが違ってて。',
   find:'磁場をどちらも c 軸にかけた図、残ってるかな。磁場の大きさもそろえよう。',
   sentence:'結晶Aでは、c 軸方向に 1 mT をかけて冷やすと、低温で反磁性を示した。',
   title:'磁化率　1 mT、磁場は c 軸方向',x:'温度 (K)',y:'磁化率 (a.u.)',labels:['結晶A','結晶B'],
   curves:[[1,-.85,-.78],[1.5,-.83,-.76],[2,-.8,-.72],[2.3,-.69,-.64],[2.5,-.45,-.38],[2.7,-.09,-.07],[3,0,0],[3.5,0,0]]
  },
  beam:{
   issue:'温度でピークが動いたと書きました。……あれ、77 Kの図だけ、別の波数のスペクトルです。',
   find:'同じ方位で同じ波数の図を探そう。両方ともフェルミ準位をゼロに合わせてね。',
   sentence:'20 Kでは、Γ点のスペクトルに −40 meV 付近のピークが見られる。',
   title:'Γ点での光電子スペクトル',x:'エネルギー (meV)',y:'強度 (a.u.)',labels:['20 K','77 K'],
   curves:[[-80,.04,.06],[-60,.12,.13],[-50,.49,.24],[-40,1,.58],[-30,.52,.89],[-20,.13,.47],[-10,.05,.18],[0,.02,.03]]
  },
  theory:{
   issue:'相互作用を強くするとギャップが大きくなりました。あ、途中で波数の分割数も変えてますね。',
   find:'分割数をそろえた計算を探そう。粗い格子と細かい格子、それぞれで同じ傾向か見てみよう。',
   sentence:'波数を64分割した範囲では、相互作用を強くするとギャップが大きくなった。',
   title:'波数の分割数を変えた計算',x:'相互作用 U/t',y:'ギャップ Δ/t',labels:['64分割','128分割'],
   curves:[[1,.02,.01],[1.5,.05,.04],[2,.1,.08],[2.5,.16,.15],[3,.25,.23],[3.5,.35,.34]]
  }
 };
 function mentorDraft(s,h){
  const m=s.m,w=m.w,r=h.draftAdvice;
  if(!drafts[m.lab]||r?.reported||MSocial.atBeamline?.(m)||globalThis.MOverseas?.away(s))return;
  if(r){
   if(!r.approach||w<r.due)return;
   const a=drafts[r.topic||m.lab];
   h.last=r.reported=w;
   const local=MSocial.members(s).some(p=>p.id===r.who);
   MSocial.see(s,r.who);
   const title='後輩からの採択報告',plot=r.approach==='match';
   const line='先輩、論文が通りました！　'+(plot?'あの日、一緒に探した記録です。条件をそろえて描き直した図、見てください。':'要旨の最後、こう直しました。\n「'+a.sentence+'」');
   const q=local?MX.say(s,r.who,line,'room',title):MX.say(s,'me',r.name+'さんからメールだ。\n'+line,'home',title);
   if(plot)q.juniorPlot={kind:'single',name:a.title,xLabel:a.x,yLabel:a.y,annotations:[],
     series:a.labels.map((label,i)=>({label,points:a.curves.map(v=>[v[0],v[i+1]])}))};
   MX.say(s,'me',plot?'あの図、ずいぶん見やすくなったなあ。あのときの査読者さんにも、ちょっと見せたいな。':'この一文なら、図のどこを見たらいいかすぐ分かる。自分の原稿も、もう一回読み直してみよう。',q.place);
   return;
  }
  if(w>MX.limit(m)-13||w<MX.at(3,6,1))return;
  const p=m.papers.find(p=>p.first&&(p.reviewLesson?.request?p.reviewLesson.week<w:
    p.revisionRequest&&(p.experiment||p.revisionData?.length||p.kind==='theory')));
  if(!p)return;
  const people=MSocial.members(s);
  const pupil=people.find(p=>p.year===(w>=MX.at(m.y,12,1)?'M1':'M2'))||people.find(p=>p.year==='M1');
  if(!pupil)return;
  h.last=w;
  const topic=m.lab==='home'&&p.kind==='nmr'?'nmr':m.lab,a=drafts[topic];
  h.draftAdvice={who:pupil.id,name:pupil.name,topic};
  MSocial.see(s,pupil.id);
  MX.say(s,pupil.id,'先輩、投稿ボタン、押していいですか？　最後に、ここの図だけ見てもらえますか。','room','投稿ボタンの前で');
  MX.say(s,pupil.id,a.issue);
  MX.say(s,'me','自分の「'+p.title+'」に来た査読コメントを思い出した。\n「'+(p.reviewLesson?.request||p.revisionRequest)+'」');
  const options=[{id:'doc:story:match',label:'条件をそろえた図を一緒に探そう'},{id:'doc:story:limit',label:'今の図から言える範囲に結論を絞ろう'}];
  h.pending=options.map(o=>o.id);
  MX.ask(s,'me','あのとき、先に誰かに読んでもらえばよかったな。どう伝えよう？',options,'room','後輩の原稿');
 }
 function interlude(s){
  const m=s.m,d=m.doc,y=m.y,w=m.w;
  if(y<3||y>5||m.queue.length||m.force||m.exhaust>=2||d.career?.pending!=null)return;
  const h=d.stories??={};
  if(h.last&&w-h.last<3)return;
  // Degree and career notices are queued by their modules after this one.
  if(DDegree.calendar(s,w).length||DCareer.calendar(s,w).length)return;
  const scene=(key,a,b,c,e)=>{
   if(h[key]||w<MX.at(y,a,b)||w>MX.at(y,c,e))return false;
   h.last=h[key]=w;
   return true;
  };
  const say=(id,text,title='',place='room')=>MX.say(s,id,text,place,title);
  const opt=(id,label)=>({id:'doc:story:'+id,label});
  const ask=(text,title,options)=>{
   h.pending=options.map(o=>o.id);
   MX.ask(s,'me',text,options,'room',title);
  };
  if(y===3&&scene('reunion',9,1,11,2)){
   say('me',(m.lab==='macro'?'久しぶりに母校の最寄り駅で降りて、いつもの定食屋へ。':'駅前の定食屋。')+'後ろから「ここ、まだ大盛り無料？」って、聞き覚えのある声がした。……文孝先輩！','券売機の前で','cafe');
   say('chihiro','このお店、僕の博論の謝辞に入れたかったくらい。晩ごはんの間だけは、博士、やめようかなって言えたから。','','cafe');
   say('me','えっ、あの頃ですか？　毎朝いちばんに来て、黒板に式、書いてはりましたよね。','','cafe');
   say('chihiro','うん。朝になったら、昨日できなかったところ、もう一行だけやってみたくなるんだよ。……そっちは？　ごはん食べながらでよかったら、聞くよ。','','cafe');
   MX.gain(s,'energy',8);MX.bond(s,'chihiro',4);
   return;
  }
  // The first student of the player's D1 cohort stays for a doctorate in
  // every lab. Resolve them in the current roster, never a graduated student.
  const pupil=h.pupil||m.social?.chair?.first||m.lab+'Y3s0';
  const student=()=>MSocial.members(s).find(p=>p.id===pupil&&p.year===(y===4?'M1':'M2'));
  if(y===4){
   const ex=lesson[m.lab];
   if(student()&&scene('slip',4,2,5,5)){
    h.pupil=pupil;
    say('me',ex.slip,'言い切ったあとで');
    say(pupil,'ありがとうございます！　さっそくゼミのスライドに書きますね。');
    ask('待って、今の説明、途中を飛ばしてる。あの子、もうノートに書いてるやん。','書きかけの一行',[
     opt('correct','すぐに声をかけて、一緒に考え直す'),opt('source','論文を開いて、見落とした条件を一緒に読む')
    ]);
    return;
   }
   if(h.reply&&student()&&scene('secondLook',7,2,8,1)){
    say(pupil,ex.reply,'教えた側の宿題','lab');
    say('me',h.reply==='source'?'あの論文の図、もう一回見せてくれる？　自分のゼミの説明も直しときたい。':'うわ、最初の説明のままやったら、結論まで違ってたかも。あの日、二人で考え直しといてよかったなあ。','','lab');
    say(pupil,'先輩、ここ、自分で説明してもいいですか？　どうして最初はそう思ったか、そこから話したいです。','','lab');
    MX.gain(s,'analysis',3);MX.gain(s,'read',2);MX.bond(s,pupil,3);
    return;
   }
   if(scene('classmates',8,2,9,4)){
    say('jun','同じ班で学生実験やってた二人、結婚するって！　披露宴で流す写真、あの頃のやつ、何か持っとらん？','同期のグループに一通','home');
    say('me','「おめでとう！」って送った。次々に届く近況。転勤、後輩ができた話、新居の写真。自分の机、今年も同じ場所やな。','','home');
    say('jun','あ、あった！　この写真の端っこ、後輩に黒板の式を説明しとるの、きみやろ？','','home');
    say('me','ほんまや。説明、下手やったなあ。……今なら、あの子にどこが分からんかったか、先に聞くやろな。','','home');
    MX.bond(s,'jun',3);MX.gain(s,'talk',2);
    return;
   }
   // A conference and a facility trip can occupy the entire autumn window.
   // Give an ongoing mentorship two more weeks before the winter follow-up.
   if(student()&&scene('away',9,3,h.pupil?11:10,h.pupil?2:4)){
    h.pupil=pupil;
    say(pupil,'先輩、共有フォルダが空っぽです。先生、今朝から出張で……。','大部屋が静かになった');
    ask('自分もつい、いつも先生が座ってる方を見た。……今、みんなが見てるのは、こっちか。','先生が戻るまで',[
     opt('divide','みんなで端末と保存先を分担して確かめる'),opt('call','まず情報担当の方に状況を伝える')
    ]);
    return;
   }
   if(scene('mail',11,2,12,3)){
    const talk=m.talks.findLast(t=>t.plan&&t.w<=w-3&&t.name);
    if(talk){
     say('','「'+talk.name+'で質問した者です。先日、同じところで悩んでいる学生に会いまして。あれから、いかがですか？」','あの日の質問の続き');
     say('me','手帳をめくった。「'+talk.plan+'」'+(talk.outcome?'　あれから作った「'+talk.outcome+'」の図、先生にも見てもらおう。':'　まだ答えは出てない。どの条件をそろえるか、悩んでるところまで書いてみた。'));
     say('','「丁寧なお返事、ありがとう。うちで輪読した論文を送ります。付録の、測り方を比べた表が面白いですよ」','届いた別刷り');
     h.talkWeek=talk.w;
    }else{
     say('nagi','ゼミで読んだ論文、面白かったから送るね。本文の結論と、付録の最後の段落、一緒に読んでみて。','理論の同期から');
     say('me','あっ、この近似を外したら、話が変わるんか。本文だけ読んでたら気づかへんかった。今度のゼミ、付録から始めようかな。');
     MX.bond(s,'nagi',3);
    }
    MX.gain(s,'study',3);MX.gain(s,'read',5);
    return;
   }
   if(h.recovery&&student()&&scene('list',1,2,2,4)){
    say(pupil,'あのときのこと、一枚にまとめました。最初に何を確かめるか、次は誰に頼むか。これ、入口に貼っていいですか？','大部屋の新しい貼り紙');
    say('me',h.recovery==='call'?'連絡先、いちばん上に書いてくれたんや。あのとき、すぐには番号が出てこんかったもんなあ。':'誰か一人に全部聞かんで済むようにしたんや。これなら、今度は自分が出張中でも大丈夫やね。');
    MX.bond(s,pupil,3);MX.gain(s,'energy',6);
    return;
   }
  }
  if(y===5&&d.career.route==='company'&&scene('work',7,3,9,1)){
   const hired=DCareer.offers(s).some(v=>v.kind==='company');
   say('sora',hired?'内定おめでとう。そっち、入社までにやっておきたいこと、ある？':'会社で博士でやってたことがどう役に立つか、うちの開発の人にも聞いてみたよ。','材料メーカーの休み時間','home');
   say('sora','「実験した本人がおらんくても、次の人が続きから始められる記録を残せる人、ありがたい」やって。自分の机の中、思わず見てもうたわ。','','home');
   say('me','去年のデータの場所、後輩に聞かれてから探すことが多い。フォルダを開いたら最初に読む一枚、書いてみた。','最初に読んでください');
   MX.gain(s,'analysis',3);MX.bond(s,'sora',4);
   return;
  }
  if(y===5&&student()&&scene('decision',8,2,12,2)){
   say(pupil,'先生に、博士に進みたいって話してきました。先輩にも、今日のうちに言いたくて。','進路相談の帰り道');
   say('me','うれしいなあ。でも、ちょっと意外。自分が悩んでるとこ、あんなに近くで見てたのに。');
   say(pupil,h.secondLook?'あのとき「ごめん、さっきの、もう一回考えよ」って言ってくれたでしょう。博士になってからも、考え直していいんだって。あれで、もう少し続けてみたくなったんです。':'先輩も迷うんだ、って知って、ちょっと安心したんです。答えが分かるまで、自分で追いかけたいことができました。');
   say('me','……そっか。じゃあ今日は、その話、聞かせてもらおか。');
   MX.bond(s,pupil,5);MX.gain(s,'energy',8);
   return;
  }
  mentorDraft(s,h);
 }
 function replyStory(s,id){
  const m=s.m,h=m.doc.stories;
  if(!h?.pending?.includes(id)||h.last!==m.w)return;
  delete h.pending;
  const option=id.split(':')[2];
  if(option==='match'||option==='limit'){
   const r=h.draftAdvice;
   if(!r||r.approach)return;
   r.approach=option;r.due=m.w+8;
   const match=option==='match';
   const advice=MX.say(s,'me',match?drafts[r.topic||m.lab].find:'この図だけで、確かに言えるのはどこまでやろう。要旨の最後を一文、書き直してみよう。');
   advice.side='投稿ボタンの前で';
   MX.say(s,r.who,match?'そういえば、前のゼミで使わなかった図があるんです。探してみます！':'比べるところは次の課題にして、この図の条件をちゃんと書いてみます。');
   return;
  }
  if(option==='correct'||option==='source'){
   h.reply=option;
   const ex=lesson[m.lab],insight=s.stats.study>=100;
   MX.say(s,'me','ごめん、さっきの、もう一回考えよ。'+(option==='source'?'この論文、ここの一行が大事やった。':'')+(insight?ex.clue:'自分でも引っかかってるところがあるんよ。'),'room','さっきの説明');
   if(!insight)MX.say(s,h.pupil,'あ、この解説の図だと……。'+ex.clue+'ここ、見落としてたんですね。');
   MX.say(s,h.pupil,'じゃあ、'+ex.method+'してみます。結果が出たら、また聞いてください。');
   MX.gain(s,option==='source'?'read':'study',4);
   if(insight)MX.gain(s,'analysis',3);
  }else{
   h.recovery=option;
   MX.say(s,'me',option==='call'?'慌てて保存し直すの、いったん待ってな。状況をまとめて、担当の方に電話してみる。':'誰か、別の端末から同じところを見てくれる？　手元にある記録の確認はこっちでやる。','room','役割分担');
   MX.say(s,h.pupil,'データ、ありました！　接続が切れてただけでした。……先輩、こういうときも落ち着いてますね。');
   MX.say(s,'me','手、見てみ。まだ震えてる。');
   MX.gain(s,option==='call'?'talk':'exp',3);
  }
  MX.bond(s,h.pupil,4);
 }
 function submitDue(s,match,onLeave){
  const f=s.m.doc.funding;
  for(const r of f.rounds)if(match(r.due)&&allowed(f,r.id)&&!r.status){
   r.status=r.lv?'申請中':'見送り';
   const note=r.id==='dc2'&&r.lv===1?(s.flags?.superEasy?'初稿で提出できた。あとは結果を待とう。':'初稿で提出した。これでは採択されない。推敲まで時間を取っておきたかったな。'):(onLeave?'':'提出完了。')+MX.date(r.result)+'に結果が届く。';
   const receipt=onLeave?MX.date(r.due)+'に、大学が'+names[r.id]+'の申請書を自動で提出してくれていた。受付完了のメールも届いてる。':'';
   const blank=onLeave?'療養中に締切を迎えた。初稿がなかったため、大学からは提出できなかった。':'今回は応募を見送った。';
   const submitted=onLeave&&s.m.stage==='letter'?receipt:receipt+note;
   MX.say(s,'me',r.lv?submitted:blank,'room',names[r.id]+'の締切');
  }
 }
 function after(s){submitDue(s,w=>w===s.m.w,false);}
 function duringLeave(s,missed){submitDue(s,missed,true);}
 // A follow-up to the chair story. Only a new run on the agreed sample
 // notebook can answer the question. Never award evidence on accepting it.
 const limitQuestion='転移が見えなかったとき、どこまで温度を下げて確かめましたか？　同じ条件でもう一度見てみたいです。';
 const piezoQuestion='引張と圧縮で応力の大きさをそろえたとき、温度を変えても磁化の増え方は同じですか？';
 function juniorPlan(d){
  if(d.sweepKind==='piezo')return '温度を変えて応力を掃引し、磁化の増え方を比べる。同じ温度で再現性を確かめてもよい。';
  if(d.sweepKind==='splitting')return '同じ温度で測り直すか、温度を変えて7 Tでの分裂を比べる。';
  if(d.sweepKind==='current')return '同じ温度で測り直すか、温度を変えて±5 mAでのピーク位置の差を比べる。';
  if(d.mode==='t1'&&d.material==='s'&&d.noTransition)return '同じ磁場か、磁場を弱めてもう一度回復曲線を測り、1/T₁Tの温度変化を比べる。';
 }
 const cutPlan=d=>d.temperature+' Kのまま、'+d.direction+'とは別の方位で測定し、代表角のピークを比べる。';
 // Show the same observable that will be compared with the next run.
 // A later line-width or Knight-shift plot is not a frequency spectrum.
 function juniorPanel(p,base,fallback){
  const d=p.data[base];
  if(d?.mode!=='spectrum')return fallback;
  const derived={splitting:'splitH',current:'currentShift'}[d.sweepKind];
  const i=p.figs.findIndex(f=>!f.phase&&f.data===base&&(derived?f.derived===derived:!f.derived));
  return i<0?fallback:i;
 }
 function juniorQuestion(d,a){
  if(d.sweepKind==='splitting')return a.derived==='splitH'&&a.unresolved?.includes(7)?
    '7 Tでも未分離なんですね。この温度で測り直しても、一本にしか見えないんでしょうか？':
    '7 Tでの二本の間隔、温度を変えても同じくらいですか？';
  if(d.sweepKind==='current')return 'プラスとマイナスの5 mAで、ピーク位置の差は温度によって変わりますか？';
  if(d.mode==='t1'&&d.material==='s'&&d.noTransition)
    return 'どこまで温度を下げて転移を探したんですか？　磁場を弱めたら見えるでしょうか？';
  if(d.thermal43&&d.noTransition)return limitQuestion;
  return ({spectrum:'このピーク、線の幅が変わっただけでも、頂点がずれて見えませんか？',
   t1:globalThis.MPaper?.observable(a)==='t1fit'?'回復曲線の最初のほう、待ち時間をもっと細かく刻んだら、フィットの結果は変わりますか？':'この曲がり方、測る温度の間隔を変えたら、違って見えませんか？',
   arpes:'このピーク、温度をそろえて別の方向で測ったら、やっぱり同じ位置に見えますか？',
   resist:'この抵抗の曲がり方、同じ条件でも毎回こうなりますか？',
   mag:d.sweepKind==='piezo'?piezoQuestion:d.crystal44?'遮蔽率って、同じ結晶で測り直しても同じくらいになりますか？':'この磁化の曲がり方、磁場を変えても同じですか？',
   ac:'反磁性が出始めるところ、どこからとるかで少し変わりませんか？'})[d.mode];
 }
 const juniorIntro='先輩、去年教わった通りに、元の記録まで戻ってみたんですけど……。';
 function invitation(s){
  const m=s.m,who=m.social?.chair?.first,p=m.projects[m.active];
  if(m.y!==4||m.w<MX.at(4,4,4)||m.doc.question||!who||m.force||!MScience.doctoral(p)||p.pending||m.queue.some(q=>q.choices?.length))return;
  const last=p.figs.findLastIndex(f=>{
   const d=p.data[f.data];
   return !f.phase&&d?.analyzed&&(d.mode!=='arpes'||d.beam44)&&d.w>104&&!d.outside&&['spectrum','t1','ac','resist','mag','arpes'].includes(d.mode);
  });
  if(last<0)return;
  const index=juniorPanel(p,p.figs[last].data,last);
  const a=p.figs[index],d=p.data[a.data],detail=juniorQuestion(d,a);
  m.doc.question={who,project:m.active,base:a.data,stage:'asked',start:m.w};
  MX.say(s,who,juniorIntro+detail,'lab','ノートの余白に、もう一つ').figure={project:m.active,index};
  const options=[{id:'doc:plan',label:'一緒に測って確かめよう',desc:d.beam44?cutPlan(d):juniorPlan(d)||'同じ条件でもう一度測るか、条件を一つ変えて比べる。'}];
  if(MScience.actions(s).some(a=>a.id==='sci:new'&&!a.disabled))
   options.push({id:'doc:next',label:'別の切り口から攻めてみる',desc:'先生に新しいテーマを相談する。今のノートは残る。'});
  options.push({id:'doc:later',label:'今は目の前の研究を進める',desc:'この話は「解析・文献」から再開できる。'});
  MX.ask(s,'me','……そこ、自分でも気になったのに、最初の解釈で納得したことにしてた。どうしよう。',options,'room','後輩の問い');
 }
 function comparison(s,r=s.m.doc?.question,axis='direction'){
  const m=s.m;
  if(!r||r.stage!=='started'||m.y>5)return;
  const p=m.projects[r.project],d=p?.data[r.base];
  if(!d)return;
  for(let i=p.data.length-1;i>=r.firstNew;i--){
   const b=p.data[i];
   if(!b?.analyzed||b.w<r.start||b.outside||b.mode!==d.mode||!p.figs.some(f=>!f.phase&&f.data===i))continue;
   if(r.paper!=null&&p.key==='current'&&d.mode==='spectrum'&&d.currentMA){
     if(!DDegree.currentPair(p,d,[r.base,i]))continue;
     return {title:'電流を反転して比べる',indices:[r.base,i],project:r.project,reversed:true};
   }
   const result=globalThis.MDiscovery?.evidence(p,[r.base,i]);
   // Keep the junior's direction question separate from a published-paper
   // follow-up. A temperature comparison is useful, but cannot close it.
   if(r.paper==null&&d.beam44&&result?.axis!==axis)continue;
   if(result)return {...result,project:r.project};
   // A pre-v44 notebook challenge might be open, but its narrow scans
   // and the new angular windows cannot be compared directly. Keep the
   // old result intact. Two newly acquired cuts can answer it together.
   if(r.paper==null&&d.mode==='arpes'&&!d.beam44&&b.beam44){
     for(let j=r.firstNew;j<i;j++){
       const a=p.data[j];
       if(!a?.beam44||!a.analyzed||a.outside||a.w<r.start||!p.figs.some(f=>!f.phase&&f.data===j))continue;
       const fresh=globalThis.MDiscovery?.evidence(p,[j,i]);
       if(fresh?.axis==='direction')return {...fresh,project:r.project};
     }
   }
  }
 }
 const pastLastTrip=(s,p)=>p?.kind==='arpes'&&!MEvents.beamAhead(s);
 const mapQuestions={
  beamGap:'フェルミ面に沿って角度を変えるとき、刻みが粗いとギャップの谷を見落としませんか？',
  beamSurface:'フェルミ準位の近くで強度を足す幅を狭くしても、輪郭は同じところに見えますか？'
 };
 const peakQuestion='ここで追っているピーク、元の強度分布でも見分けられるんですか？';
 // Follow one trace in an actual published paper. A student's earlier
 // notebook invitation may still be open, with its own baseline and date.
 function paperInvitation(s){
  const m=s.m,doc=m.doc;
  if(m.y!==4||doc.paperFollow||m.w<MX.at(4,5,1)||m.queue.some(q=>q.cake))return false;
  const people=MSocial.members(s).filter(x=>x.year==='M1'||x.year==='M2');
  const who=(people.find(x=>x.id===m.social?.chair?.first)||people.find(x=>x.year==='M1')||people[0])?.id;
  if(!who)return false;
  for(let i=m.papers.length-1;i>=0;i--){
   const p=m.papers[i];
   if(!MPaper.doctoralPublication(m,p)||!MPaper.doctoralSubmission(m,p)||(p.published??p.online)>=m.w)continue;
   const focus=DDegree.discussion(m,{result:i},true),d=focus.data;
   if(!d||d.outside||!focus.ref||!d.points?.length)continue;
   const {project,index}=focus.ref,base=m.projects[project].data.indexOf(d);
   const doubt=({xrd:'目的相のピークは見えてますけど、超伝導もこの結晶から出てるって、どうやって確かめたんですか？',spectrum:focus.topic==='current'?focus.pair?'正負で測ったスペクトル、中心の動きと線の広がりはどう見分けたんですか？':'線が広がったのか、中心が動いたのか、どう見分けたんですか？　電流を逆にしたときも気になります。':'線の幅が変わっただけでも、似た形に見えたりしませんか？',
    t1:'待ち時間の長いところまで使うかどうかで、フィットの答えって変わりませんか？',
    arpes:d.beam44?mapQuestions[focus.topic]||peakQuestion:'このバンドの底、フィットする範囲を狭めたら、同じところに来ますか？',
    resist:focus.topic==='kink'?'温度の刻みを変えても、同じところで折れ曲がりますか？':'どこまで抵抗が下がったら転移と読むかで、結論は変わりませんか？',
    mag:'測る点の間隔が違っても、同じところに変化が見えますか？',
    ac:'温度の刻みを変えても、信号が変わるところは同じに見えますか？'})[d.mode]||'この図って、ほかの説明でも同じようになりませんか？';
   doc.paperFollow={paper:i,project,index,base,who,stage:'asked',asked:m.w};
   MX.say(s,who,'先輩、「'+p.title+'」を読んでて、ここが気になって。'+doubt,'lab','論文の、その先').figure=focus.ref;
   MX.say(s,'me','……いいところ突くなあ。実はそこ、投稿する前も迷ってたんよ。','lab','論文の、その先');
   askFollow(s);return true;
  }
  return false;
 }
 // Only offer measurements that can actually reach the comparison code.
 // Keep the originally discussed trace for reanalysis, even after changing target.
 function paperTraces(m,r){
  const p=m.projects[r.project],a=m.papers[r.paper],out=new Map();
  if(!p||!a)return out;
  for(const f of [...(a.figures||[]),...(a.round?a.supplementFigures||[]:[]).filter(v=>v.project===r.project)]){
   for(const d of MPaper.sources(p,f)){
    const i=p.data.indexOf(d);
    if(!MDiscovery.canCompare(p,i)||d.w<=104||d.w>(a.published??a.online))continue;
    const index=p.figs.findIndex(g=>!g.phase&&g.data===i);
    if(index>=0)out.set(i,index);
   }
  }
  return out;
 }
 // A consultation is free, but allow the weeks for acquisition, analysis
 // and sitting down together. A pair already in hand only needs the last step.
 function paperWindow(s,r=s.m.doc?.paperFollow,i=r?.base){
  const m=s.m,p=m.projects[r?.project],d=p?.data[i];
  if(!d||m.y>5)return false;
  if(r.start!=null&&comparison(s,{...r,base:i,stage:'started'}))return true;
  const reverse=p.key==='current'&&d.mode==='spectrum'&&d.currentMA;
  const pending=reverse?DDegree.pendingReverse(p,d):r.start!=null&&p.data.find((b,j)=>
   j>=r.firstNew&&b.w>=r.start&&!b.analyzed&&!b.outside&&b.mode===d.mode&&
   (d.mode!=='arpes'||!!d.beam44===!!b.beam44));
  if(d.mode==='arpes'&&!d.beam44&&!pending)return false;
  if(!pending&&pastLastTrip(s,p))return false;
  const inProgress=p.pending&&p.pending.mode===d.mode&&(!reverse||
   p.pending.field===d.field&&p.pending.currentMA===-d.currentMA);
  const retry=p.kind==='nmr'&&MScience.retryRuns(p).some(c=>c.mode===d.mode&&
    (reverse?c.field===d.field&&c.currentMA===-d.currentMA:
      d.sweep43?c.sweep43&&c.temperature!==d.temperature:!c.sweep43));
  let acquisition=pending?0:p.kind==='nmr'?(inProgress?1:Number(!!p.pending)+(retry?1:2)):1;
  const end=MX.limit(m);
  // A booked meeting or an instrument closure in March can use up the
  // last opportunity to start a multi-week measurement.
  if(end-m.w>=6)return true;
  let remaining=2;
  for(let w=m.w;w<=end;w++){
   if((w===m.w&&m.force)||MEvents.blocked(s,w))continue;
   if(acquisition){
    if(m.booked?.[m.y]===MX.cal[w].month&&!inProgress)continue;
    acquisition--;
   }else if(!--remaining)return true;
  }
  return false;
 }
 function askFollow(s){
  const m=s.m,r=m.doc.paperFollow,p=m.projects[r.project],focus=DDegree.discussion(m,{result:r.paper},true);
  const choices=[];
  const traces=paperTraces(m,r),xrd=focus.mode==='xrd';
  if(traces.has(r.base)&&!xrd&&paperWindow(s,r))choices.push(mapQuestions[focus.topic]?
   {id:'doc:paper:measure',label:'元の分散図に戻って追加測定する',desc:'別の問いとして、'+p.data[r.base].direction+'方向・'+p.data[r.base].temperature+' Kの代表角のピークを次の測定と比べる。'}:
   {id:'doc:paper:measure',label:'追加測定で確かめる',desc:focus.topic==='current'&&focus.data?.currentMA?'同じ磁場で電流だけを反転し、スペクトルを測定・解析して比べる。':'同じ条件で再測定するか、条件を一つ変えて測定・解析し、二人で図を比べる。'});
  if(xrd||!traces.has(r.base))for(const [i] of traces){
    if(!paperWindow(s,r,i))continue;
    const d=p.data[i];
    choices.push({id:'doc:paper:trace:'+i,label:(d.mode==='mag'?'磁化':d.mode==='resist'?'電気抵抗':d.title)+'の追加測定で確かめる',
     desc:'掲載した「'+d.title+'」を基準に、同じ条件で測るか、一つだけ条件を変えて比べる。'});
  }
  const short=traces.size&&!choices.length;
  choices.push({id:'doc:paper:analyze',label:'元のデータを別の方法で解析する',desc:focus.check+'　解析・文献で1週。'},
   {id:'doc:paper:later',label:'いったん保留する',desc:m.w>=MX.at(5,3,4)?'今週の行動を選ぶまでは「解析・文献」から再開できる。':'D3の3月第4週まで「解析・文献」から再開できる。'});
  const legacyMap=p.data[r.base]?.mode==='arpes'&&!p.data[r.base].beam44;
  return MX.ask(s,'me',short&&legacyMap?'前のビームタイムとは測り方が違うね。この論文で使った元データを一緒に見直そうか。':short?'今から測り直して二人で図を比べるには、時間が足りない。掲載したデータを一緒に読み直そうか。':xrd?(traces.size?'回折図は読み直せるよ。超伝導の再現性なら、一緒に載せた物性の図を使おう。どれから確かめる？':'まずは回折の元データに戻って、ピークの位置を確かめようか。'):'今なら、どうやって確かめる？',choices,'lab','掲載した図をもう一度');
 }
 function paperNote(s){
  const m=s.m,r=m.doc?.paperFollow;
  if(!r||r.stage==='asked')return '';
  const p=m.projects[r.project],d=p.data[r.base],name='「'+m.papers[r.paper].title+'」　';
  if(r.stage==='done')return name+r.result;
  if(MX.finished(s)&&m.y<=5)return name+(r.stage==='later'?'問いを後輩のノートに残した。':r.stage==='analyze'?'掲載データの再解析は未実施。':comparison(s,r)?'追加測定と解析まで完了。後輩との比較は未実施。':'追加測定の結果は後輩と比較できなかった。');
  if(m.y>5)return name+'後輩に聞かれたことを、次の人に引き継いだ。';
  if(r.stage==='later')return name+'「解析・文献」で後輩と相談を再開できる。';
  if(r.stage==='analyze')return name+DDegree.discussion(m,{result:r.paper},true).check;
  if(!MDiscovery.canCompare(p,r.base))return name+'「解析・文献」の「掲載論文の確かめ方を変える」で、別の図か元データの再解析を選ぼう。';
  if(comparison(s,r))return name+'比較する図がそろった。「解析・文献」で一緒に確認しよう。';
  if(!paperWindow(s,r)&&d.mode==='arpes'&&!d.beam44)return name+'前の測定と条件をそろえられない。「掲載論文の確かめ方を変える」で元データを見直そう。';
  if(!paperWindow(s,r))return name+'今からの追加測定は間に合わない。「解析・文献」で確かめ方を変えて、掲載図を読み直そう。';
  const unplotted=DDegree.pendingReverse(p,d);
  if(unplotted)return name+(m.active===r.project?'':'「'+p.title+'」に切り替えよう。')+'反転測定は済んでいる。「解析・文献」で測定'+(p.data.indexOf(unplotted)+1)+'を解析しよう。';
  if(p.key==='current'&&d.mode==='spectrum'&&d.currentMA)
   return name+(m.active===r.project?'':'「'+p.title+'」に切り替えよう。')+d.field+' Tのまま、'+(-d.currentMA>0?'+':'')+(-d.currentMA)+' mAでスペクトルを測って解析しよう。正負で同じ温度の線を比べたい。';
  const guide=(m.active===r.project?'':'「'+p.title+'」に切り替えよう。')+'「'+d.title+'」を再測定するか、条件を一つ変えて測定し、解析しよう。';
  return name+(pastLastTrip(s,p)?'持ち帰ったデータを解析しよう。別の解析に切り替えることもできる。':guide);
 }
 function paperActions(s){
  const m=s.m,r=m.doc?.paperFollow;
  if(!r||m.y>5||['done','asked'].includes(r.stage))return [];
  const actions=[];
  if(r.stage==='analyze'||comparison(s,r))actions.push({id:'doc:paper:review',group:'analysis',label:r.stage==='analyze'?'後輩と掲載データを再解析する':'後輩と論文の図と追加測定を比べる',desc:paperNote(s)+'　1週。'});
  actions.push({id:'doc:paper:reopen',group:'analysis',free:true,label:r.stage==='later'?'掲載論文の相談を再開する':'掲載論文の確かめ方を変える',desc:'後輩と相談する。週は進まない。'});
  return actions;
 }
 function paperReply(s,id){
  const m=s.m,r=m.doc.paperFollow;
  if(!r||m.y>5||r.stage==='done')return;
  let cmd=id.split(':')[2];
  if(cmd==='reopen')return askFollow(s);
  if(cmd==='trace'||cmd==='measure'){
   const i=cmd==='trace'?Number(id.split(':')[3]):r.base,idx=paperTraces(m,r).get(i);
   if(idx==null||!paperWindow(s,r,i))return askFollow(s);
   r.index=idx;r.base=i;cmd='measure';
   if(m.projects[r.project].data[i].beam44){
    const focus=DDegree.discussion(m,{result:r.paper},true);
    if(mapQuestions[focus.topic]){
     const p=m.projects[r.project],d=p.data[i];
     const band=p.figs.findIndex(f=>f.data===i&&f.beam44&&f.heatmap&&!f.derived);
     if(band>=0)r.index=band;
     const what=focus.topic==='beamGap'?'ギャップの谷は角度ごとのデータで調べよう。':'輪郭は積分幅を変えて調べよう。';
     MX.say(s,'me',what+'追加測定では、元の'+d.direction+'方向の分散に戻って、放出角'+d.angle+'°でいちばん強いピークの位置を比べてみよう。','lab','元の分散に戻って').figure={project:r.project,index:r.index};
    }
   }
  }
  if(cmd==='later'||cmd==='measure'||cmd==='analyze'){
   r.stage=cmd==='measure'?'started':cmd;
   if(cmd==='measure'&&r.start==null){
     const p=m.projects[r.project],pending=DDegree.pendingReverse(p,p.data[r.base]);
     r.firstNew=pending?p.data.indexOf(pending):p.data.length;r.start=pending?pending.w:m.w;
   }
   MX.say(s,'me',cmd==='later'?'いい質問やから、今すぐ答えたふりはしたくないな。ノートに残しておくわ。':paperNote(s),'room','論文の余白に');
   return;
  }
  const check=r.stage==='analyze',pair=comparison(s,r);
  if(cmd!=='review'||(!check&&!pair))return;
  const topic=DDegree.discussion(m,{result:r.paper},true);
  if(pair?.reversed){
   const p=m.projects[r.project];
   topic.data=p.data[r.base];
   topic.pair=DDegree.currentPair(p,topic.data,pair.indices,topic.ref.temp)||DDegree.currentPair(p,topic.data,pair.indices);
  }
  const mapPeak=!check&&mapQuestions[topic.topic];
  r.result=check||pair?.reversed?DDegree.verify(topic):(mapPeak?'元の分散図から選んだ代表角の光電子スペクトルを比べた。':'')+pair.text;
  r.method=check?'analyze':'measure';r.end=m.w;r.stage='done';
  MX.gain(s,'energy',-6);MX.gain(s,'analysis',3);MX.bond(s,r.who,4);
  const q=MX.say(s,'me',r.result,'lab',check?'掲載した図の読み直し':pair.title);
  if(check||pair?.reversed)q.figure=topic.ref;else q.comparison=pair;
  if(mapPeak)MX.say(s,r.who,topic.topic==='beamGap'?'このピークだけではギャップの最小値は決められませんね。谷のあたりの角度を細かく見てみます。':'一つの角度のピークと、マップ全体の輪郭は別ですね。積分幅を変えた図も見てみます。','lab','二人で図を囲んで');
  if(check&&topic.topic==='current'&&!topic.pair){
   const p=m.projects[r.project],article=m.papers[r.paper];
   const extra=DDegree.currentPair(p,topic.data);
   if(extra&&extra.indices.some(i=>p.data[i].w>(article.published??article.online))){
    MX.say(s,'me','こっちは掲載後の測定も使った比較。'+extra.field+' Tで±'+extra.ma+' mAの線がそろった。掲載図とは分けて、次の研究の記録に残そう。','lab','掲載後の追加測定');
    MX.say(s,r.who,'なるほど。論文に書けたところと、その後わかったことを分けて読まないといけませんね。','lab','電流を反転したら');
   }else MX.say(s,r.who,'線の幅と中心を別々に読むんですね。論文の図だけで何が言えるか、もう一度考えてみます。','lab','電流を反転したら');
  }else if(topic.topic==='current'&&topic.pair)MX.say(s,r.who,'向きを変えて、線幅と中心を別々に比べるんですね。発熱が同じなら、差を取ると見えやすくなりそうです。','lab','電流を反転したら');
  MX.say(s,r.who,'先輩でも、論文が出たあとに、こんなふうに迷うんですね。','lab','二人で図を囲んで');
  MX.say(s,'me','うん。四回生の頃は、博士の先輩なら何でもすぐ答えられると思ってたけどな。聞いてくれて助かったわ。','lab','二人で図を囲んで');
 }
 function temperaturePair(s){
  const r=s.m.doc?.question;
  if(r?.stage==='started'&&!r.temperatureCompared&&s.m.projects[r.project]?.data[r.base]?.beam44)
    return comparison(s,r,'temperature');
 }
 function questionNote(s){
  const m=s.m,r=m.doc?.question;
  if(!r||r.stage==='asked')return '';
  const p=m.projects[r.project],d=p?.data[r.base];
  if(!d)return '';
  if(r.stage==='done')return '「'+p.title+'」　'+r.result;
  if(MX.finished(s)&&m.y<=5)return '「'+d.title+'」　'+(comparison(s)?'解析まで完了。後輩との比較は未実施。':'気になった条件をノートに残した。後輩との比較は未実施。');
  if(m.y>5&&d.beam44){
    const other=globalThis.MBeam?.directions?.filter(v=>v!==d.direction).join('、');
    return '「'+d.title+'」　同じ温度で比べてみたかった別の方位'+(other?'は'+other:'')+'。';
  }
  if(m.y>5)return '「'+d.title+'」の記録と、次に試したかった条件をノートに残した。';
  if(comparison(s))return '「'+d.title+'」と比べられる図がそろった。「解析・文献」で後輩と見比べよう。';
  if(pastLastTrip(s,p)){
   const pending=r.stage==='started'&&p.data.slice(r.firstNew).some(b=>b.w>=r.start&&b.mode===d.mode&&!b.analyzed&&!b.outside);
   return pending?'持ち帰ったデータを解析して、「'+d.title+'」と比べられるか確かめよう。':
     '今年度の施設実験は終了。「'+d.title+'」で気になったことを後輩のノートに残しておこう。';
  }
  if(r.stage==='later')return '「'+d.title+'」をもう一度見てみたい。「解析・文献」で後輩と相談できる。';
  const source=m.active===r.project?'':'「実験」で「'+p.title+'」に切り替えよう。';
  const plan=juniorPlan(d);
  if(plan)return source+'「'+d.title+'」と比べよう。'+plan;
  if(d.mode==='arpes'&&!d.beam44)return source+'前の測定とは条件が違う。新しい測り方で温度をそろえて2方向の分散を測り、後輩と比べよう。';
  if(d.beam44){
   const pending=p.data.slice(r.firstNew).find(b=>b.beam44&&b.w>=r.start&&!b.outside&&!b.analyzed&&
     b.material44===d.material44&&b.direction!==d.direction&&b.temperature===d.temperature);
   if(pending)return source+'「'+pending.title+'」を解析して、'+d.direction+'と比べよう。';
   const extra=r.temperatureCompared?'温度による違いは調べた。方位による違いはまだ分からない。':temperaturePair(s)?'先に温度の違いを後輩と比べてもいい。':'';
   return source+extra+cutPlan(d);
  }
  return source+'「'+d.title+'」と同じ条件か、測定条件を一つだけ変えて同じ方法で測定し、解析しよう。';
 }
 function questionActions(s){
  const m=s.m,r=m.doc?.question;
  if(!r||m.y>5)return [];
  if(r.stage==='later'&&!pastLastTrip(s,m.projects[r.project]))return [{id:'doc:plan',label:'後輩と測定の相談をする',desc:questionNote(s),group:'analysis',free:true}];
  if(comparison(s))return [{id:'doc:compare',label:'後輩と二枚の図を見比べる',desc:'研究ノートを持ち寄って、前の解釈を検討し直す。',group:'analysis'}];
  if(temperaturePair(s))return [{id:'doc:temperature',label:'後輩と先に温度の違いを比べる',
    desc:'同じ方位で20 Kと77 Kを比較する。方位の違いは引き続き調べよう。週は進みません。',group:'analysis',free:true}];
  return [];
 }
 // Keep alternate controls playable. Explain both what these two runs
 // test and which part of the original question is still open.
 function juniorReply(p,base,result){
  const d=p.data[base],axis=result.axis;
  if(d.sweepKind==='splitting'){
   const unresolved=p.figs.some(f=>f.data===base&&f.derived==='splitH'&&f.unresolved?.includes(7));
   if(axis==='repeat')return unresolved?
     '同じ温度での見え方を確かめられました。分解能より小さい分裂の可能性も残りますね。':
     '同じ温度でのばらつきが分かりました。温度を変えたときの分裂幅も気になります。';
   if(result.indices.some(i=>MSweeps.profile(p,p.data[i])?.value===null))
     return '7 Tでそろえて、二本を見分けられない温度は未分離と書くんですね。分裂幅がゼロとは限りませんね。';
   return '磁場を7 Tにそろえれば、温度ごとに二本の間隔を比べられますね。';
  }
  if(d.sweepKind==='current')return axis==='repeat'?'同じ温度での再現性を確かめたんですね。温度を変えたときの違いも気になります。':
    '電流を反転したときの差を、温度ごとに比べればいいんですね。';
  if(d.sweepKind==='piezo'){
   if(axis!=='repeat')return '応力の大きさをそろえると、磁化の増え方が温度でどう変わるか比べられますね。';
   const traces=result.indices.map(i=>p.data[i].points);
   const same=traces[0].every(([x,y])=>traces.slice(1).every(points=>points.every(([u,v])=>u!==x||v===y)));
   return same?'同じ応力の点を重ねると、この精度では差は見えませんね。次は温度を変えてみます。':
     '同じ応力で測り直したときの差も分かりました。次は温度を変えてみます。';
  }
  if(d.sweep43||d.crystal44)return;
  if(['resist','mag','ac'].includes(d.mode)){
   const pair=result.indices.map(i=>p.data[i]),standard=pair.find(v=>!v.fine),fine=pair.find(v=>v.fine);
   const change={sample:'試料',field:'磁場',pressure:'圧力',fixedRange:'記録レンジ',strain:'歪み'}[axis];
   if(standard&&fine&&change){
    const target=axis==='sample'?'試料'+standard.sample:axis==='field'?MScience.fieldLabel(standard.field):
      axis==='pressure'?standard.pressure+' GPa':'標準で測った方';
    const floor=fine.points[0][0],depth=floor<standard.points[0][0]?floor+' Kまで':'';
    return change+'と測定精度が両方違うんですね。じゃあ、'+target+'も高精度で'+depth+'測って、比べ直してみます。';
   }
  }
  if(d.mode==='t1'&&d.noTransition&&axis==='repeat')
    return '同じ磁場でどこまで確かめたか、分かりました。弱い磁場でも探してみたいです。';
  if(d.mode==='mag'&&!d.noTransition){
   if(axis==='repeat')return 'まずは同じ条件での再現性ですね。磁場を変えたときの違いは、これからですね。';
   if(axis==='sample')return '磁場をそろえて試料を替えたんですね。磁場の影響を調べるときは、同じ試料で比べてみます。';
  }
  if(d.mode==='resist'||d.thermal43&&d.noTransition){
   const change={field:'磁場',sample:'試料',pressure:'圧力',fixedRange:'記録レンジ'}[axis];
   if(change)return '今回は'+change+'だけを変えて比べたんですね。同じ条件でどのくらいばらつくかは、次に確かめたいです。';
  }
 }
 function plan(s,id){
  const m=s.m,r=m.doc.question;
  if(!r)return;
  if(id==='doc:later'||id==='doc:next'){
   r.stage='later';
   if(id==='doc:next')MScience.doAction(s,'sci:new');
   return;
  }
  if(id==='doc:plan'){
   if(pastLastTrip(s,m.projects[r.project]))return;
   r.stage='started';r.firstNew=m.projects[r.project].data.length;r.start=m.w;
   MX.say(s,r.who,'じゃあ私、前の記録を一つずつ読み直してみます。次に測った図、できたら見せてください！','lab','二人の実験ノート');
   MX.say(s,'me',questionNote(s),'room','次の測定');
   return;
  }
  if(id==='doc:temperature'){
   const t=temperaturePair(s);
   if(!t)return;
   r.temperatureCompared=true;
   const d=m.projects[r.project].data[r.base];
   MX.say(s,'me','方位の違いはまだ分からないけど、先に'+d.direction+'で温度を変えたらどうなるか、二人で見てみよう。','lab','同じ方位で温度を変える');
   MX.say(s,'me',t.text,'lab',t.title).comparison=t;
   MX.say(s,r.who,'温度でどう変わるかは分かりました。私が気になったのは方位の違いなので、'+d.temperature+' Kの別方向の図も見たいです！','lab','二人の実験ノート');
   return;
  }
  const result=comparison(s);
  if(!result)return;
  r.stage='done';r.result=result.text;r.end=m.w;
  MX.gain(s,'energy',-6);MX.gain(s,'analysis',4);MX.gain(s,'talk',2);MX.bond(s,r.who,6);
  MX.say(s,'me',result.text,'lab',result.title).comparison=result;
  const reply=juniorReply(m.projects[r.project],r.base,result);
  MX.say(s,r.who,reply||(result.axis==='repeat'?'測り直す前の図、残しておいてよかったですね。ばらつきの話、これでできます。':'片方ずつ見てたときより、比べていいところと、まだ分からないところがはっきりしました。'),'lab','声に出してみると');
  const title=m.projects[r.project].title+'　'+(result.axis==='repeat'?'測定の再現性':result.title);
  if(MPaper.collab(s,title,r.who))MX.say(s,r.who,'私のデータも並べて、原稿を一度書いてみます。先輩、この比較のところ、一緒に書いてくれませんか？','room','後輩が筆頭の共同研究');
  MX.say(s,'me','去年は、答えられなかったらどうしようって思ってた。今は、あのとき聞いてくれてよかったって、本気で思う。','room','ノートの余白に残ったもの');
  MX.achieve(s,'doc-question');
 }
 // Lab work stays on the student's own schedule. Each entry pairs the
 // approach taken this week with what the other researcher tries later.
 const labJobs={
  drift:{
   from:[4,4],until:[7,5],year:'M1',title:'ずれたピーク',label:'後輩と測定記録をたどる',
   request:{
    home:'先輩、同じ温度で測ったはずのNMRのピーク、午前と午後で少しずれてます。どっちをゼミに出すか、一緒に考えてもらえませんか？',
    macro:'冷やしたときと温めたときで、磁化率の山がずれてるんです。これ、試料の性質だって言っていいんでしょうか？',
    beam:'朝と夜の光電子スペクトル、山の位置がほんの少し違うんです。これ、試料の表面が変わったんでしょうか？'
   },
   thought:{home:'あのNMRのピーク、午前と午後で何が変わったんやろ。',macro:'磁化率の山、冷やすときと温めるときでずれるのは何でやろ。',beam:'朝と夜で光電子の山がずれたんやった。どこから見直そうかな。'},
   scene:'片方にだけ、青い丸がついてる。……自分も、予想に近い方が正しい気がしてしまうな。まず何を確かめよう。',
   paths:[
    {label:'測った順にノートを読み直す',gain:{exp:4,study:2},skill:'exp',
     reply:{home:'あっ、午後の分、温度を変えてすぐ測り始めてる。試料まで冷えるのに、もう少しかかるかも。',macro:'温めるときだけ、急いで温度を上げてます。温度計と試料で、温まり方が違ったのかな。',beam:'夜の測定の前に、試料の位置を動かしてます。光の当たる場所も変わってたかもしれません。'},
     report:{home:'温度が落ち着いてからも少し待ったら、午前のピークに近づいていきました。待った時間もノートに残します。',macro:'同じ速さでゆっくり往復したら、ずれが小さくなったんです。もう少し速さを変えてみたいです。',beam:'試料の写真に光を当てた場所を書き込んでみました。これなら次の当番の人も同じところを探せそうです。'}},
    {label:'別の記録と重ねてずれを調べる',gain:{analysis:4,read:2},skill:'analysis',
     reply:{home:'基準試料のピークも同じ向きに動いてますね。磁場が少し変わってたのかな。',macro:'昔のノートにも、同じ試料をずっとゆっくり冷やした記録がありました。これも重ねていいですか？',beam:'前後に測った金のフェルミ端もずれてるんですね。先にエネルギーの基準をそろえます。'},
     report:{home:'基準との差を取ったら、二つのピークが重なりました。補正する前の図も一緒にゼミに持っていきます。',macro:'去年の図も、速さごとに色分けしたらきれいに並びました。今度は測る速さをそろえて比べます！',beam:'金を基準に合わせると、朝と夜の山が重なりました。試料が変わったって言い切らなくてよかったです。'}}
   ]
  },
  proposal:{
   from:[6,1],until:[9,4],title:'半分の時間で',label:'共同実験の計画を立てる',
   request:{
    home:'共同研究先から、使える時間が予定の半分やって連絡が来てね。NMRで何を優先するか、君やったらどう組む？　一度、案を出してくれへんかな。',
    macro:'共同実験、どうも予定の半分しか時間が取れそうにない。違う組成の結晶が六つあるんやけど、君ならどう絞る？',
    beam:'次の共同実験、ビームタイムが希望の半分なんです。どこを残したいか、測定の順番から考えてもらえますか？'
   },
   thought:'共同実験で使える時間が半分か。何を残すか、先生に相談されてたな。',
   scene:'全部に少しずつ時間を割ったら、どれも誤差が大きいままになりそうだ。共同研究先に、どっちの案を持っていこう。',
   paths:[
    {label:'仮説の分かれ目を一つに絞る',gain:{study:4,read:3},
     reply:{home:'二つの説で予想が違うのは転移のすぐ下か。そこに絞って、緩和時間をじっくり測ろう。',macro:'相図の境目を挟む二つの結晶に絞ります。ここで転移が消えるかどうかが知りたいんです。',beam:'二つの計算で予想が違うのは、この方向です。ここだけは時間をかけてバンドを追いたいです。'},
     report:'向こうの先生が、君の図を指して「それが知りたかったんです」って。次の打ち合わせは、君の言葉で話してくれる？'},
    {label:'短く一巡してから重点を決める',gain:{exp:4,analysis:3},
     reply:{home:'まず温度を変えながら、短い測定でピークの位置を追います。大きく動くところが分かったら、そこに時間を使います。',macro:'六つとも、まず同じ温度で抵抗率を比べます。それから、変化の大きな組成のあたりを詳しく見てみたいです。',beam:'まず粗く全体を撮ります。狙ってるバンドがはっきり見える方向を探して、残りの時間をそこに使います。'},
     report:'途中で何を見て計画を変えるか、あの表が役に立ちました。向こうの班も使いたいそうです。送っていいですか？'}
   ]
  },
  reading:{
   from:[8,4],until:[11,4],year:'M1',title:'引用の矢印',label:'後輩の輪読につき合う',
   request:{
    home:'輪読の論文に「ナイトシフトからスピンの成分を取り出した」って一行しかなくて。どうやって分けたんでしょう。',
    macro:'論文に「超伝導になった」って書いてあるんですけど、抵抗がゼロになった図しかないんです。結晶全体が、って意味ですか？',
    beam:'輪読の論文、バンドの傾きから電子の速さを出してますよね。図の横軸、放出角なんですけど、そのまま傾きを読んでいいんですか？'
   },
   thought:{home:'ナイトシフトからスピンの成分を取り出すところ、どう説明しよう。',macro:'抵抗がゼロってだけで、結晶全体が超伝導やって言えるかな。',beam:'光電子の放出角と電子の速さか。あの図、後輩と一緒に読んでみようかな。'},
   scene:'分かるよ、と言いかけて口を閉じた。去年の自分のスライドにも、説明を飛ばしてるところがあったっけ。',
   paths:[
    {label:'引用元まで戻って二人で読む',gain:{read:5,study:2},skill:'read',
     reply:{home:'こっちの論文には、磁化率に対してシフトを描いた図がありますね。切片をどう扱ったのか、ここに書いてある！',macro:'同じグループの前の論文には、磁化の測定もありました。でも同じ結晶かどうかまでは書いてないですね。',beam:'解析方法は、引用先の付録にまとめてありました。角度を運動量に直してから、傾きを読んでます。'},
     report:'輪読で、元の論文の図を出したら、そこだけで二十分も議論になりました。引用元まで読んでおいてよかったです！'},
    {label:'黒板を使って二人で説明し合う',gain:{talk:4,study:3},skill:'talk',
     reply:{home:'スピンの成分だけ温度で変わると仮定してたんですね。式を二つ並べると、どこで仮定したか見えます。',macro:'結晶を横切る細い道が一本あれば、抵抗がゼロでもおかしくないんですね。絵にすると分かりやすいなあ。',beam:'あ、角度のままじゃ速さの単位にならない。運動量に直すところから、もう一回、自分で書いてみます。'},
     report:'輪読で黒板を使ったら、途中で一年上の先輩に質問されて。あのとき交代で説明したところ、自分で答えられました！'}
   ]
  },
  rehearsal:{
   from:[10,3],until:[1,4],year:'4回生',title:'初めての質疑応答',label:'4回生の発表練習を聞く',
   request:'先輩、練習に付き合ってほしいです。質問されたら、全然分かってないのがばれそうで……。原稿は覚えたんですけど。',
   thought:'質問されるのが怖いって、4回生の子が練習相手を探してたな。',
   scene:'一枚目から結論まで、一息に読み切ってくれた。机の下で、原稿を握る手が小さく震えてる。',
   paths:[
    {label:'聞き手を交代して、質問してもらう',gain:{talk:5,study:2},skill:'talk',
     reply:'えっ、先輩も答えに詰まるんですか？　……あ、今の「どこまでは分かってるか」って返し方、まねしてもいいですか。',
     report:'昨日、初めてゼミで手を挙げました。話してる人が「ああ、そこ聞いてほしかった」って。質問するの、ちょっと楽しいです。'},
    {label:'一番怖い質問を一緒に考える',gain:{analysis:4,talk:3},skill:'analysis',
     reply:{home:'「この小さい山も信号ですか」って聞かれたら、一回分の図じゃ分からないです。積算の途中の記録、探してみます。',macro:'「試料に別の相が混じってませんか」が怖いです。粉末X線の図、もう一度、弱いピークまで見てみます。',beam:'「その線、本当に分散してますか」が怖いです。角度ごとのスペクトルも並べてみます。'},
     report:'練習のときに作った予備の図、結局、本編に入れたんです。自分がいちばん聞かれたくなかったところ、今はいちばん話したいです。'}
   ]
  },
  chair:{
   from:[12,2],until:[2,4],title:'先生の座っていた席',label:'研究打ち合わせの司会をする',
   request:{
    home:'次のグループ打ち合わせ、司会をやってみてくれへん？　最近、僕と発表者の二人でしゃべって終わってしまうんや。',
    macro:'次の打ち合わせ、君に進行を頼みたいんやけど、どうかな。いつも同じ人ばかり手を挙げてるのが気になってね。',
    beam:'グループの打ち合わせ、次は進行をお願いできますか。施設にまだ行っていない人の疑問も、聞いてみたいんです。'
   },
   thought:'先生に頼まれた司会、どうしたらみんなが話しやすくなるかな。',
   scene:'「何か質問は？」　誰もこっちを見ない。先生、いつもこの沈黙を待ってたんやな。',
   paths:[
    {label:'自分の分からなかったところを話す',gain:{talk:4,study:3},
     reply:'ごめん、ちょっと戻っていい？　最初の図から、どうして次の測定をやろうと思ったんか、そこで置いていかれてん。',
     report:'あのあとね、「博士の人も、最初の図に戻ってって言っていいんですね」って聞かれましたよ。今度のゼミでも、そうしてみようかな。'},
    {label:'隣同士で図を一枚読み解いてもらう',gain:{talk:3,analysis:4},
     reply:'ちょっと二人ずつで、今の図の気になるところに丸をつけてみてくれる？　……えっ、そこ？　どうしてそこを選んだん？',
     report:'この前みんなで丸をつけた図、発表した本人が持ってきてくれました。自分では気づかなかった疑問が三つもあったって。'}
   ]
  }
 };
 const labText=(s,text)=>typeof text==='string'?text:text[s.m.lab];
 const labEntries=s=>Object.entries(s.m?.doc?.labRequests||{}).filter(([key])=>Object.hasOwn(labJobs,key));
 const labEnd='D2の3月第4週まで';
 function labWeek(s){
  const m=s.m,d=m.doc,w=m.w;
  if(m.y<4||m.y>5)return;
  const entries=labEntries(s);
  if(m.y===5)for(const [,r] of entries)if(r.stage==='open')r.stage='expired';
  // A single notice (e.g. a coauthor update) can share the week. Never stack
  // another decision on an appointment or the ongoing research question.
  if(new Set(m.queue.map(q=>q.title)).size>1||m.queue.some(q=>q.choices?.length||!q.title)||
    m.force||m.exhaust>=2||d.career?.pending!=null||
    d.stories?.last===w||entries.some(([,r])=>r.asked===w||r.returned===w)||
    DDegree.calendar(s,w).length||DCareer.calendar(s,w).length)return;
  if(paperInvitation(s))return;
  if(m.y===4&&!entries.some(([,r])=>w-r.asked<4)){
   for(const [key,job] of Object.entries(labJobs)){
    if(d.labRequests?.[key]||w<MX.at(4,...job.from)||w>MX.at(4,...job.until))continue;
    const people=MSocial.members(s).filter(p=>p.year===(job.year||'教授'));
    const who=(key==='reading'&&people.length>1?people[1]:people[0])?.id;
    if(!who)continue;
    (d.labRequests??={})[key]={stage:'asked',asked:w,who};
    MX.ask(s,who,labText(s,job.request),[
     {id:'doc:request:'+key+':yes',label:job.year?'空いた週に一緒にやろう':'時間を見つけてやってみます',desc:'「解析・文献」から、都合のいい週に取り組める。'+labEnd+'・1週。'},
     {id:'doc:request:'+key+':no',label:job.year?'ごめん、今回は難しそう':'今回は見送らせてください',desc:'今週の予定はそのまま。'}
    ],'room',job.title);
    return;
   }
  }
  // A late-March session can get a reply in D3. The speaker must still
  // belong to this lab, even if the save has just crossed the year boundary.
  const due=entries.filter(([,r])=>r.stage==='done'&&w>=r.done+2&&MSocial.members(s).some(p=>p.id===r.who))
   .sort((a,b)=>a[1].done-b[1].done)[0];
  if(!due)return;
  const [key,r]=due;
  r.stage='returned';r.returned=w;
  MX.say(s,r.who,labText(s,labJobs[key].paths[r.path].report),'room',labJobs[key].title+'　その後');
  if(key==='chair')MX.say(s,'me','4回生のとき、博士の先輩はみんな答えを知ってると思ってた。あの人も、誰かが口を開いてくれて、ほっとしてたんかな。','room');
 }
 function labActions(s){
  if(s.m.y!==4)return [];
  return labEntries(s).filter(([,r])=>r.stage==='open').map(([key,r])=>{
   const job=labJobs[key],name=MSocial.person(s,r.who).name;
   return {id:'doc:lab:'+key,group:'analysis',label:job.label,
    desc:name+(job.year?'さんからの相談':'教授からの依頼')+'。'+labEnd+'・1週。'};
  });
 }
 function labHint(s){
  const actions=labActions(s);
  if(!actions.length)return null;
  const {w,doc}=s.m;
  const a=actions.find(a=>doc.labRequests[a.id.split(':')[2]].asked===w)||actions[Math.floor(w/5)%actions.length];
  return ['analysis',a.label,labText(s,labJobs[a.id.split(':')[2]].thought)];
 }
 function labNotes(s){
  return labEntries(s).filter(([,r])=>!['asked','declined'].includes(r.stage)).map(([key,r])=>{
   const job=labJobs[key],path=job.paths[r.path];
   const name=MSocial.person(s,r.who)?.name||'研究室';
   const note=path?path.label+'。'+(r.returned?'\n'+labText(s,path.report):''):
    r.stage==='interrupted'||r.stage==='open'&&s.m.recoveryEnding?'休学のため未実施。':
    r.stage==='expired'||s.m.y>4?'年度末で見送った。':labText(s,job.request)+'\n「解析・文献」で'+labEnd+'に1週。';
   return [name+'　'+job.title,note];
  });
 }
 function labGains(s,id){
  const gains={};
  for(const [key,r] of labEntries(s)){
   if(r.who!==id||!r.done)continue;
   const skill=labJobs[key].paths[r.path].skill;
   if(skill)gains[skill]=(gains[skill]||0)+3;
  }
  return gains;
 }
 function startLab(s,id){
  const key=id.split(':')[2],r=s.m.doc.labRequests?.[key],job=labJobs[key];
  if(s.m.y!==4||r?.stage!=='open')return;
  r.stage='working';
  const reminder=r.asked<s.m.w?labText(s,job.thought)+'　':'';
  MX.ask(s,'me',reminder+job.scene,job.paths.map((path,i)=>({id:'doc:approach:'+key+':'+i,label:path.label})),'room',job.title);
 }
 function labReply(s,id){
  const [,kind,key,choice]=id.split(':'),m=s.m,r=m.doc.labRequests?.[key],job=labJobs[key];
  if(!r||m.y!==4)return;
  if(kind==='request'){
   if(r.stage==='asked'&&m.w===r.asked)r.stage=choice==='yes'?'open':'declined';
   return;
  }
  const path=job.paths[choice];
  if(!path||r.stage!=='working'||m.action?.id!=='doc:lab:'+key)return;
  r.stage='done';r.done=m.w;r.path=Number(choice);
  MX.gain(s,'energy',-6);MX.bond(s,r.who,5);
  for(const [skill,n] of Object.entries(path.gain))MX.gain(s,skill,n);
  MX.say(s,job.year?r.who:'me',labText(s,path.reply),'room',job.title);
  if(!m.social.passedAdvice&&!m.social.mentorNudge){
    m.social.mentorNudge=m.w;
    MX.say(s,'prof','ありがとう。今度は後輩の実験ノートも一緒に見てくれる？　「交流」で相談に乗ってみて。君が4回生のとき、先輩に教わったことが役立つかもしれないね。','room','次は、後輩の隣で');
  }
  if(key==='rehearsal')MX.say(s,'me','自分も卒論発表の前、質問のことばっかり考えてたわ。今でも、新しいデータを見せるときは緊張するで。','room');
  if(key==='proposal')MX.say(s,r.who,'うん。じゃあ、この案で相談してみましょう。削るところを決めるのが、いちばんしんどいね。','room');
 }
 function actions(s){
  const m=s.m,f=m.doc.funding;
  const handover=m.y>=5&&m.month===3&&m.doc.degree.passed&&!m.doc.handover?
    [{id:'doc:handover',group:'analysis',label:'後輩に実験ノートを託す',desc:'図を選んで、次の代に確かめてほしい問いを残せる。1週。'}]:[];
  return handover.concat(questionActions(s),paperActions(s),labActions(s),f.rounds.flatMap((r,i)=>{
   if(!allowed(f,r.id)||m.w<r.open||m.w>r.due||r.status||r.lv>=3)return [];
   const only=r.lv===2&&!canCite(s,r.id);
   const conflict=r.id==='dc2'&&MLife.dcConflict(s,r.lv,r.due);
   return [{id:'doc:grant:'+i,scheduleConflict:!!conflict,group:'career',label:names[r.id]+'　'+['申請書を書く','申請書を推敲する',r.id==='grow'?'論文実績を加える':'筆頭論文を追記する'][r.lv],
    desc:(m.fundingStopped?'採択後も支給は再開されない。':'')+MX.date(r.due)+'の週末に提出。'+(r.lv?'現在 Lv.'+r.lv+'。':'研究の目的と方法をまとめる。')+(r.id==='dc2'?conflict||MLife.dcAdvice(r.lv,m.w===r.due,s.flags?.superEasy):''),
    disabled:only?(r.id==='grow'?'論文が掲載されたら、共著でも書き足せる。':'追記には出版済みの筆頭論文が必要。')+'今の原稿でも応募できる。':''}];
  }));
 }
 const handoverReply=[
   ['ここ、何度も同じところで測り直してる。先輩も、こんなに迷ってたんですか？',
    'ここ、何度も同じところで計算し直してる。先輩も、こんなに迷ってたんですか？'],
   ['この書き込み、二人で図を見直したときのですよね。ここから先、私も測ってみたいです。',
    'この書き込み、二人で図を見直したときのですよね。ここから先、私が解いてみたいです。']
 ];
 function doAction(s,id){
  if(id==='doc:handover'){
   const m=s.m,d=m.doc,follow=d.paperFollow||d.question;
   const junior=MSocial.members(s).filter(x=>['M1','M2','4回生'].includes(x.year));
   const who=junior.find(x=>x.id===follow?.who)?.id||junior[0]?.id;
   const title=m.papers[follow?.paper??d.degree.result]?.title||m.projects[m.active].title;
   d.handover={w:m.w,who,title};
   MX.say(s,'me','「'+title+'」の測定ノート、ここに置いとくね。図にしなかった分も、消さずに残してあるから。','lab','最後の引き継ぎ');
   if(who){
    MX.bond(s,who,3);
    const together=who===follow?.who&&follow.stage==='done';
    MX.say(s,who,handoverReply[together?1:0][m.lab==='theory'?1:0],'lab','最後の引き継ぎ');
   }
   if(!globalThis.LabMargins?.leave(s))MX.say(s,'me','四回生のとき、先輩のノートにあった小さな「？」にずいぶん助けられた。最後のページに、自分の「？」も一つ残した。','room','ノートの余白');
   return;
  }
  if(id.startsWith('doc:paper:'))return paperReply(s,id);
  if(id.startsWith('doc:lab:'))return startLab(s,id);
  if(id==='doc:compare'||id==='doc:plan'||id==='doc:temperature')return plan(s,id);
  const r=s.m.doc.funding.rounds[Number(id.split(':')[2])];
  if(!r||!allowed(s.m.doc.funding,r.id)||r.status||s.m.w<r.open||s.m.w>r.due||r.lv>=3||r.lv===2&&!canCite(s,r.id))return;
  MX.gain(s,'energy',-7);MX.gain(s,'read',1);
  const lv=++r.lv;
  const q=MX.say(s,'me',['何を明らかにしたいか、一文にするのが一番難しいな。','先輩の申請書を読み返して、最初の図を描き直した。少し伝わりやすくなったかな。',r.id==='grow'?'著者の名前を順番に書いていたら、みんなで最後の図を直した日のことを思い出した。':'論文の書誌情報を貼り付ける。自分の名前から始まる一行、何度見てもうれしい。'][lv-1],'room',names[r.id]+'の申請書');
  q.changes=[G.levelChange('grant','申請書',lv-1,lv)];
 }
 function funding(s){
  const m=s.m,f=m.doc.funding;
  const record=f.rounds.filter(r=>r.open<=m.w&&(r.status||allowed(f,r.id))).sort((a,b)=>a.open-b.open).map(r=>{
    const label=MX.grade(r.y)+'　'+names[r.id]+'　';
    if(m.recoveryEnding&&!r.status&&r.due>m.w)return r.lv?label+'休学前の原稿 Lv.'+r.lv:'';
    const blank=r.status==='見送り'&&!r.lv&&m.timeline.some(a=>a.id==='base:recovery'&&a.w===r.due);
    return label+(blank?'見送り（療養中に締切、初稿なし）':r.status||((r.lv?'原稿 Lv.'+r.lv:'未着手')+'　'+MX.date(r.due)+'締切'+(r.lv>=3?'・完成済み、締切の週末に自動提出':'')));
  }).filter(Boolean);
  const dc=dc2Schedule(m),id=stipendAt(m);
  // Awards may arrive after a suspension, or before the first payment.
  // The last actual deposit identifies the programme that was stopped.
  const paid=f.source||(f.paid?stipendAt(m,f.last||m.fundingStoppedAt):'');
  // A later leave cannot suspend a programme whose final instalment arrived.
  const lastMonth=paid==='grow'&&dc?.previous==='grow'?
    MX.at(MX.cal[dc.start].y-1,3,1):MX.at(5,3,1);
  const settled=paid&&f.last===lastMonth;
  const stopped=m.fundingStopped||m.recoveryEnding;
  const next=dc&&m.w<dc.start?'\n学振DC2　'+dc.label+'から月'+yen(amount.dc2):'';
  const unpaid=f.award&&f.award!==paid?'\n'+names[f.award]+'　採択・支給なし':'';
  const current=settled?names[paid]+'　支給終了'+(stopped?unpaid:next):
    stopped?((paid?names[paid]+'　支給停止':'療養による支給停止')+
    (m.fundingStoppedAt?'（'+MX.date(m.fundingStoppedAt)+'から）':'')+
    unpaid):
    next?(id?'GROW　月'+yen(amount.grow)+'（今年度の3月まで）':'現在の支給なし')+next:
    id?names[id]+(m.y>5||m.w>=MX.at(5,3,1)?'　支給終了':'　月'+yen(amount[id])+'（D3の3月まで）'):'現在の支給なし';
  // Derive the split from actual deposits, not from the award date.
  // GROW is the only programme that can switch to DC2.
  const totals=f.paid?['受給累計　'+yen(f.sum)]:[];
  if(dc?.previous==='grow'&&paid==='dc2'&&f.paid){
    const months=(amount.dc2*f.paid-f.sum)/(amount.dc2-amount.grow);
    if(Number.isInteger(months)&&months>0&&months<f.paid){
      totals.push('内訳　GROW '+months+'か月 '+yen(months*amount.grow)+' ／ 学振DC2 '+(f.paid-months)+'か月 '+yen((f.paid-months)*amount.dc2));
    }
  }
  if(settled&&m.fundingStoppedAt>f.last)totals.push('支給終了後、'+MX.date(m.fundingStoppedAt)+'から療養。');
  return [current,...totals,...record].join('\n');
 }
 // Decision ids are indexes into the complete offer list, even when some
 // rows cannot be accepted. Save files made in the middle of the interview
 // must be checked again before committing to an employer.
 function eligible(t,offer){
  return !!offer&&(!!t.passed||t.presented&&offer.kind==='company');
 }
 // D5 has no extension. Students who have completed the report can
 // still leave without accepting a job, even after an April interview.
 const declineFinal={id:'doc:decline',label:'内定を辞退し、進路を検討する',desc:'今年度で研究室を出る。四月からの進路は未定。'};
 function canDecline(s){
  const {m}=s,t=m.doc.degree;
  return m.y===7&&!t.passed&&t.presented&&DCareer.offers(s).some(o=>o.kind==='company');
 }
 function closeYear(s){
  const m=s.m,d=m.doc,t=d.degree,offers=DCareer.offers(s);
  // Most players decided in February. Recheck a last-week offer or a
  // cancellation, and preserve the original choice for older March saves.
  const selected=DCareer.selected(s);
  if(selected&&!DCareer.newOffers(s))return conclude(s,selected);
  const options=[];
  for(const [i,v] of offers.entries()){
   if(!eligible(t,v))continue;
   options.push({id:'doc:accept:'+i,label:v.label,desc:(t.passed?'博士号を取得して、この進路を選ぶ。':'単位取得退学で企業に就職する。博士号は取得しない。')+MLife.offerNote(d.career,v.label)});
  }
  const available=options.length,extend=!t.passed&&m.y<7;
  if(canDecline(s))options.push({...declineFinal});
  const unmet=!t.passed&&offers.some(v=>v.kind!=='company');
  if(!t.passed&&!t.presented&&offers.some(v=>v.kind==='company'))
   MX.say(s,'prof','単位取得退学で企業に就職するにも、D3発表会での報告が必要なんだ。今年度の内定は辞退することになるよ。','room','企業への返事');
  if(extend)options.push({id:'doc:extend',label:'D'+(m.y-1)+'で博士号を目指す',desc:(available?'今ある内定を辞退する。':'')+'研究と原稿を引き継ぐ。来年度の支給はない。'});
  if(unmet)MX.say(s,'prof','今年の研究職の内定は、年度内に博士号を取ることが条件だったね。'+(extend?'今回は見送りになるけど、来年度の公募にはまた応募できるよ。':'残念だけど、今回はその職に就くことはできないんだ。'),'room','着任の条件');
  const plan=DCareer.aprilPlan(s);
  if(extend&&!available&&plan?.path==='stay'){
   MX.say(s,'prof','春からはD'+(m.y-1)+'だね。今度の提出に向けて、四月にまた一緒に計画を立てよう。','room','三月の面談');
   return choose(s,'doc:extend');
  }
  if(extend&&plan?.path==='stay'&&available){
   options.unshift(options.pop());
   return MX.ask(s,'prof','D'+(m.y-1)+'に進むつもりだと聞いていたね。内定先に返事をする前に、今の気持ちを聞かせてもらえる？',options,'room','三月の面談');
  }
  if(options.length){
   const line=t.passed?'四月からのこと、もう決めた？　どこに行くか、聞かせてくれるかな。':!t.presented?'来年度のD3発表会は11月第3週だよ。今度はいつから準備を始めようか。':available&&extend?'今の内定を受けて研究室を出ることも、残って博士号を目指すこともできる。君はどうしたい？':available?'学位は間に合わなかったけど、発表は終えている。内定先への返事を決めよう。':'新しい年度も、あの研究の続きを一緒にやろうか。';
   MX.ask(s,'prof',line,options,'room',t.passed?'春からの進路':'三月の面談');
  }else{
   // The final year still has its promised meeting, even with no
   // available offer or extension. Do not offer a fictitious choice.
   if(!t.passed){
    MX.say(s,'prof','四月からのこと、少し話そうか。研究室でやってきたことで、これからも続けたいことはある？','room','三月の面談');
    MX.say(s,'me','まだ迷っています。でも、みんなで図を囲んで、どうしてこうなるのか考える時間が好きでした。','room','三月の面談');
    MX.say(s,'prof','じゃあ、そのとき自分で工夫したことを一つ書き出してみよう。研究室を出たあとも、相談においで。','room','三月の面談');
   }
   conclude(s,null);
  }
 }
 function restore(s){
  const m=s.m,d=m.doc;
  // Earlier saves could record a skipped round even for DC1 recipients.
  if(d?.funding?.award==='dc1')for(const r of d.funding.rounds)
   if(r.status==='見送り'&&m.timeline.some(a=>a.id==='base:recovery'&&a.w===r.due))r.status='';
  const question=d?.question;
  const cut=question&&m.projects[question.project]?.data[question.base];
  if(question?.stage==='asked'&&cut){
    const q=m.queue.find(q=>q.title==='ノートの余白に、もう一つ');
    if(q?.figure){
      const p=m.projects[question.project];
      q.figure.index=juniorPanel(p,question.base,q.figure.index);
      const a=p.figs[q.figure.index];
      if(a)q.text=juniorIntro+juniorQuestion(cut,a);
    }
  }
  if(cut?.beam44&&question.stage!=='done'){
   for(const q of m.queue){
    const plan=q.choices?.find(c=>c.id==='doc:plan');
    if(plan)plan.desc=cutPlan(cut);
    if(q.title==='次の測定'&&q.text?.includes('方向か温度を一つだけ'))q.text=questionNote(s);
   }
  }
  if(question?.stage==='asked'&&cut&&juniorPlan(cut)){
   for(const q of m.queue){
    const plan=q.choices?.find(c=>c.id==='doc:plan');
    if(plan)plan.desc=juniorPlan(cut);
   }
  }
  // Pre-92 saves can be paused in the farewell or already have it in
  // the log under the last weekly action. Repair text only, never replay.
  if(d?.outcome||d?.handover&&m.lab==='theory'){
   function repair(scene,line){
    if(d.outcome&&line.text?.startsWith('研究室の鍵を返したら、鍵束が急に軽くなった。'))scene.title='ふたりの帰り道';
    if(d.outcome&&line.text?.startsWith('来月の手帳を開いて、')&&line.text.endsWith('と会う日に丸をつけた。'))scene.title='三月、二人で';
    if(d.handover&&m.lab==='theory')for(const [old,now] of handoverReply){
     if(line.text===old){line.text=now;scene.title='最後の引き継ぎ';}
    }
   }
   for(const q of m.queue)repair(q,q);
   for(const scene of s.dialogueLog?.scenes||[]){
    if(scene.week===51+m.w||scene.week===51+d.handover?.w)for(const line of scene.lines)repair(scene,line);
   }
  }
  // Before v70, the last slot opened in D2. Retain any work already
  // done there, but never start an extra DC2 application in that year.
  const rounds=d?.funding?.rounds;
  if(rounds){
   // Update a paused notification without replaying the award or moving money.
   const dc=dc2Schedule(m);
   if(dc&&!m.fundingStopped&&m.w<dc.start)for(const q of m.queue)
    if(q.title==='採択通知'&&q.text?.includes('来月から、毎月'+yen(amount.dc2)))q.text=dc2Notice(dc);
   const old=rounds.findIndex(r=>r.id==='dc2'&&r.y===4);
   if(old>=0&&!rounds[old].lv&&!rounds[old].status)rounds.splice(old,1);
   if(m.w<=MX.jsps(2).due&&!rounds.some(r=>r.id==='dc2'&&r.y===2))
     rounds.push(dc2(2,m.life?.applications?.dc2||0));
  }
  // Older saves can offer XRD or an acquisition that no longer fits.
  const r=d?.paperFollow;
  if(r&&r.stage!=='done'){
   if(m.lab==='beam'&&r.stage==='asked'){
    const question=mapQuestions[DDegree.discussion(m,{result:r.paper},true).topic];
    if(question)for(const q of m.queue)if(q.title==='論文の、その先'&&q.text?.includes(peakQuestion))q.text=q.text.replace(peakQuestion,question);
   }
   const idx=m.queue.findIndex(q=>q.choices?.some(c=>
    c.id==='doc:paper:measure'&&(!paperWindow(s,r)||m.projects[r.project]?.data[r.base]?.mode==='xrd'||
     m.lab==='beam'&&c.label==='追加測定で確かめる'&&mapQuestions[DDegree.discussion(m,{result:r.paper},true).topic])||
    c.id?.startsWith('doc:paper:trace:')&&!paperWindow(s,r,Number(c.id.split(':')[3]))));
   if(idx>=0){askFollow(s);m.queue[idx]=m.queue.pop();}
  }
  if(!d||m.done||m.stage!=='decision'||d.extending||d.outcome)return;
  const i=m.queue.findIndex(q=>q.choices?.some(c=>c.id.startsWith('doc:accept:')));
  if(i<0)return;
  const offers=DCareer.offers(s);
  const choices=m.queue[i].choices;
  if(canDecline(s)&&!choices.some(c=>c.id===declineFinal.id))choices.push({...declineFinal});
  if(!choices.some(c=>c.id.startsWith('doc:accept:')&&!eligible(d.degree,offers[+c.id.split(':')[2]])))return;
  const tail=m.queue.splice(i);tail.shift();
  closeYear(s);m.queue.push(...tail);
 }
 // A supplied master's/doctoral character has no player-authored B4 note.
 // Refer to the B4 graph by key. A reanalysis in another lab may differ.
 function writeBack(s){
  const m=s.m,d=m.doc;
  if(!d.outcome?.degree||d.notebookReply||!s.flags.graduated||s.flags.doctorBaseline)return;
  const note=s.flags.firstNotebook||(s.flags.b4Date&&WeekEvents.firstNotebook(s));
  if(!note?.question||!s.research?.graphs?.some(g=>g.key===note.key))return;
  const kept=m.projects.some(p=>p.doctoralContinuation&&(p.origin==='b4'||p.key==='continue'));
  const line=kept?'その疑問、博士になった今日まで追いかけたよ。':
    m.lab==='theory'?'今は黒板の前で、あのときの逆をやってるよ。計算の答えを実験で確かめてもらうんだ。':
    m.lab==='beam'?'今は大きな施設で測ってるよ。最初に測った図と見比べる癖は、今も同じ。':
    m.lab==='macro'?'研究室は変わったけど、同じ条件で比べる大切さは、あの頃に教わったよ。':
    'テーマが変わっても、最初の一枚を何度も見返すのは変わらないよ。';
  const replies=[line,'その図、大事に取っておいて。博士になった日に、また開きたくなるから。'];
  const opening=s.research.firstEditions?.[note.key]?'最初の図と、':'最初の測定を、今の図で見返した。余白には、';
  const q=MX.ask(s,'me','帰り道、卒研ノートを開いた。'+opening+note.from+'。\n「'+note.question+'」\nあの頃の自分に、一言だけ返事を書こう。',
    replies.map((label,i)=>({id:'doc:notebook:'+i,label,config:{...note,reply:label}})),'river','卒研の自分へ');
  q.firstPlot=note.key;
 }
 function conclude(s,offer){
  const m=s.m,d=m.doc,t=d.degree;
  d.outcome={year:m.y-2,degree:!!t.passed,offer,withdraw:!t.passed&&!!offer,undecided:!offer};
  if(offer&&offer.kind!=='company')DCareer.credit(s,offer.kind);
  m.destination=offer?.label||'進路未定';
  MX.say(s,'me',t.passed?(offer?'学位記を大事にかばんにしまった。四月からは、新しい職場に自分の机があるんやな。':'四月からの予定は、まだ白紙だ。今日は、ここまで来られたことを喜ぼう。'):
   offer?'学位には届かなかった。それでも研究室で覚えたことを、春からの仕事に持っていこう。':'机を片づけた。五年間の実験ノートが、段ボール一箱にぎっしり詰まった。','room',t.passed?'研究室をあとに':offer?'単位取得退学':'博士課程の最終日');
  if(offer?.followUp)MX.say(s,'me',offer.followUp,'room','面接の日に話したこと');
  if(m.partner&&m.social?.engagement?.id===m.partner){
   MX.say(s,m.partner,MSocial.engagementEnding(s,offer),'river','ふたりの帰り道');
   MX.say(s,'me','研究室の鍵を返したら、鍵束が急に軽くなった。今度ここに、二人の家の鍵が増えるんやな。','river','ふたりの帰り道');
  }else if(m.partner){
   const invitation={
    ito:'今日の帰り、ちょっと本屋に寄ってもええ？　きみに渡す本、一冊だけ選んであるんよ。',
    yu:'カップ、二つ持ってきたよ。橋のところでコーヒーを飲みながら、今日の話を聞かせてくれる？',
    shiori:'今日は、どっちの道から帰る？　私はね、もう少し二人で歩いていたいな。',
    rin:'今日はゆっくり帰ろ。うち、ちょっと先の橋まで一緒に歩きたいねん。',
    gaku:'今日は僕も写りたいな。そこの石にカメラを置いて、タイマーで撮ろうよ。'
   }[m.partner];
   MX.say(s,m.partner,invitation,'river','三月、二人で');
   MX.say(s,'me','来月の手帳を開いて、'+Campus.familiarName(m.partner)+'と会う日に丸をつけた。','river','三月、二人で');
  }
  const note=MSocial.memory?.(s);
  if(!note&&!d.handover)MX.say(s,'me','ノートの最後のページに、後輩の字で「また相談に乗ってください」。返事を書く場所、少しだけ残してくれてる。','room','最後のページ');
  if(t.passed)writeBack(s);
 }
 function choose(s,id,config){
  const m=s.m,d=m.doc;
  if(id.startsWith('doc:notebook:')){
   if(!d.outcome?.degree||d.notebookReply||!config?.reply)return;
   d.notebookReply={...config,w:m.w};
   MX.say(s,'me','「'+config.reply+'」\n図の下の余白に書き足した。あのときの字と今の字が、一枚の紙に並んでる。','river','卒研の自分へ').firstPlot=config.key;
   return;
  }
  if(id.startsWith('doc:accept:')&&config?.springKey!=null)return DCareer.decideSpring(s,config.springKey);
  if(id.startsWith('doc:paper:'))return paperReply(s,id);
  if(id.startsWith('doc:request:')||id.startsWith('doc:approach:'))return labReply(s,id);
  if(id.startsWith('doc:story:'))return replyStory(s,id);
  if(['doc:plan','doc:next','doc:later'].includes(id))return plan(s,id);
  if(id==='doc:decline'||id==='doc:decline:confirm'||id==='doc:decline:back'){
   if(m.stage!=='decision'||d.outcome)return;
   if(!canDecline(s)||id==='doc:decline:back')return closeYear(s);
   if(id==='doc:decline'){
    const firms=DCareer.offers(s).filter(o=>o.kind==='company').map(o=>o.label).join('、');
    return MX.ask(s,'prof',firms+'の内定を辞退して、研究室を出てからも進路を考えるんだね。それでいいかな？',[
     {id:'doc:decline:back',label:'もう一度選び直す'},
     {id:'doc:decline:confirm',label:'内定を辞退する',desc:'進路未定で博士課程を終える。'}
    ],'room','内定への返事');
   }
   MX.say(s,'prof','分かった。研究室を出たあとも、相談においで。','room','三月の面談');
   conclude(s,null);
   d.outcome.declined=true;
   return;
  }
  if(id==='doc:extend'){
   d.extending=true;
   const plan=d.degree.progress?'今まで書いた章を見直そう。ここからまた始められる。':
     m.lab==='theory'?(m.projects.some(p=>p.kind==='theory'&&p.data.some(v=>v.w>104))?
       'まず、今までの計算結果を先生と一緒に見直そう。':'どの模型から考えるか、四月に先生と相談する日も決めた。'):
     m.projects.some(p=>p.data.some(v=>v.w>104))?'まず、今まで測ったデータを先生と一緒に見直そう。':'まずは何を測るか。四月に先生と相談する日も決めた。';
   MX.say(s,'me','来年の締切を手帳に書き込んだ。'+plan,'room','研究を続ける');
  }else if(id.startsWith('doc:accept:')){
   const offer=DCareer.offers(s)[Number(id.split(':')[2])];
   if(eligible(d.degree,offer))conclude(s,offer);
   else closeYear(s);
  }
 }
 return {init,deposit,stipendAt,restore,openDeadlines,questionNote,paperNote,paperWindow,labHint,labNotes,labGains,week,after,duringLeave,calendar,actions,doAction,choose,closeYear,funding};
})();

