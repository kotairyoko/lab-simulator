
// Teaching is a sequence of short conversations, never a second main action.
// Store the appointment on the graduate save, across the M2 / D1 boundary.
globalThis.MTA=(()=>{
 'use strict';
 const years=[3,4];
 const eligible=(m,y)=>years.includes(y)&&(y!==3||!!m.doc||
   (m.career?.route==='phd'&&m.thesis?.submitted&&m.thesis?.presented));
 const events=[
   [4,2,'輪読　図を読む'],[5,1,'輪読　条件をそろえる'],[5,5,'輪読　考察をたどる'],
   [6,3,'論文紹介の練習'],[7,1,'4回生の論文紹介'],[10,3,'最初の実験ノート'],
   [12,1,'後輩のひとこと'],[3,1,'卒論発表のあとで']
 ];
 const sessionName=(m,event)=>event[0]===10&&m.lab==='theory'?'最初の計算ノート':
   m.lab==='macro'&&event[0]===10?'春からの実験ノートを見直す':event[2];
 const active=(m,y=m.y)=>m.taYears?.[y]?.accepted?m.taYears[y]:null;
 // February attendance and the March conversation are separate events.
 function witnessed(m,y=m.y){
   const t=active(m,y);
   if(!t)return false;
   if(typeof t.witnessed==='boolean')return t.witnessed;
   // A save made before attendance was recorded can still carry the actual
   // February action, including recovery. A March conversation proves nothing.
   if(!globalThis.MX?.juniorTalk)return false;
   const day=MX.juniorTalk(m,y);
   const action=m.timeline?.find(a=>a?.w===day);
   if(action)return !!action.id&&!['base:recovery','travel:experiment','travel:calculate'].includes(action.id);
   return m.w===day&&!!m.queue?.some(q=>q.title==='卒論発表会');
 }
 const teachingYears=m=>years.filter(y=>witnessed(m,y)).length;
 function calendar(s,w){
   const m=s.m,d=MX.cal[w];
   if(!d||m.recoveryEnding&&w>m.w)return [];
   if(w%52===0&&eligible(m,d.y+1))return [MX.grade(d.y+1)+'のTAの相談'];
   const t=active(m,d.y);
   if(!t)return [];
   const day=events.find(([a,b])=>d.month===a&&d.week===b);
   return day?['TA　'+sessionName(m,day)]:[];
 }
 function offer(s,y){
   const m=s.m;
   if(m.taYears?.[y]||!eligible(m,y))return;
   const again=!!active(m,y-1),spring=m.y===y;
   const when=spring?'この春から':'4月から';
   const lead=again?'今年の4回生、卒論のときにずいぶん頼もしくなってたね。'+when+'もTAをお願いできるかな？':
    when+'、4回生のTAをやってみない？　ティーチングアシスタントのことね。';
   (m.taYears??={})[y]={asked:m.w};
   MX.ask(s,'prof',lead+(m.lab==='macro'?'　4月から実験が始まるから、卒研の相談に乗ってほしいんだ。7月の論文紹介に向けて、一緒に論文も読んであげてね。':'　前期は一緒に論文を読んで、7月の論文紹介まで。秋からは卒研の相談に乗ってほしいんだ。'),[
     {id:'ta:yes:'+y,label:again?'次の学年も担当します':'やってみます',desc:'輪読や発表練習に付き合う。自分の研究も毎週続けられる。'},
     {id:'ta:no:'+y,label:'今回は見送ります',desc:'自分の研究に集中する。'}
   ],'room',MX.grade(y)+'のTAの相談');
 }
 function appointment(s,y,yes){
   const m=s.m,t=m.taYears?.[y];
   if(!t||t.asked!==m.w||t.accepted!==undefined)return;
   t.accepted=yes;
   if(!yes){
     MX.say(s,'prof','うん、分かった。ほかの人にも声をかけとくね。','room','TAの相談');
     return;
   }
   t.student=m.lab+'Y'+y+'s0';
   t.seen=[];
   t.witnessed=false;
   const thought=active(m,y-1)?'去年の自分用のメモを読み返した。「質問したら、返事があるまで待つ」。赤で二回も囲んである。':
      s.flags.taPresented?'4回生の7月。緊張して、最初の一言が出るまでずっと酒林さんの方を見てたなあ。今度は自分が、見守る側になるんか。':
      s.flags.taObserved?'自分が4回生のときは、論文紹介に間に合わなかった。終わってから声をかけてくれた酒林さん、うれしかったな。':
      'TAか。4回生のころ、何でも知ってるように見えた酒林さん。あの頃の酒林さんもD1やったんや。';
   MX.say(s,'me',thought,'room','教わった側から');
 }
 function study(s,t,skill,n=1){
   const team=s.m.social.teamGains??={};
   const gains=team[t.student]??={};
   gains[skill]=(gains[skill]||0)+2;
   MSocial.see(s,t.student);MX.bond(s,t.student,3);
   MX.gain(s,'energy',-2);
   MX.gain(s,skill,n);
 }
 const theme={
   theory:['このパラメータ、単位と定義を一緒に残しておこうか。','最初の式と、計算を始めた条件を書いておきます。'],
   home:['磁場の向き、ここに描いといたら半年後の自分にも分かるかな？','写真の端に結晶の向きも描き込みました。あ、前の試料も同じ向きか確認してきます。'],
   macro:['この「一個目」って、どの結晶やっけ？　来年の人がこの箱を開けても、すぐ選べるかな。','あ、合成した日と、切り出した場所も要りますね。残りの結晶と一緒に写真を撮ってきます。'],
   beam:['この二枚、同じところを測ったんやっけ？　ファイル名だけやと分かりにくいな。','測った向きと、試料の写真を並べておきます。出張に行ってない人にも、これなら伝わるかな。']
 };
 function session(s,t,i){
   const m=s.m,k=t.student,previous=active(m,m.y-1);
   const name=MSocial.person(s,k).name.split(' ')[0];
   const title='TA　'+sessionName(m,events[i]);
   const place=i===4?'classroom':i===5?'lab':'room';
   const say=(id,line)=>MX.say(s,id,line,place,title);
   const ask=(line,answers)=>{
     t.pending={w:m.w,i};
     return MX.ask(s,'me',line,answers.map(([key,label])=>({id:'ta:guide:'+key,label})),place,title);
   };
   const graph=q=>{
     const fig=Campus.taFigure;
     if(fig)q.figure={edition:fig};
   };
   switch(i){
    case 0:{
     const readTogether=previous?.seen.includes(0);
     say(k,(m.lab==='macro'?'':name+'です。')+(readTogether?'去年の先輩から聞きました。最初の一枚は、英語を全部訳さなくても読めるって。':'論文、最初の一文だけで三十分かかって……。今週、ここまでしか読めてません。'));
     say('me',readTogether?'じゃあ、今日は図から読んでみよか。線を一本選ぶとしたら、どれが気になる？':'まずこの図を見てみ。記号の色は何を表してるんやろ？');
     graph(say(k,readTogether?'この線です。いちばん右から抵抗が落ち始めてる。これが磁場をかけてないときや！':'あっ、図の説明に書いてあります。色によって磁場の強さが違うんですね。'));
     say('me',readTogether?'指さすところが、去年の子と違う。面白いな。同じ図からでも、こんなに話が変わるんや。':s.flags.taReadWithHaru>=3?'……今の、酒林さんと同じ聞き方やった。しかも返ってきたの、あのときの自分と同じ答えや。':'ああ、酒林さんもこんなふうに、相手が読めるところを探してたんかな。');
     study(s,t,'read');break;
    }
    case 1:
     say(k,'同じ物質なのに、こっちの論文はもっと強い磁場をかけても超伝導が残ってます。どうしてですか？');
     ask(previous?'すぐに答えたら、そこで終わってしまうな。どこから一緒に見よう。':'しまった。昨日の夜、そこ飛ばして読んだ。ええと、どこに書いてあったっけ。',[
       ['draw','二つの実験の配置を並べて描いてみる'],['methods','実験方法の段落を、一緒に読み直す']]);break;
    case 2:
     say(k,t.method==='draw'?'あの絵、ゼミで使ってもいいですか？　磁場の向きが違うって、一目で分かるから。':'実験方法にあった「面に平行に」ってところ、線を引きました。もう一方は面に垂直でした。');
     say('me','ええね。じゃあ、考察にある「可能性がある」って、どうして言い切らへんのやろ？');
     say(k,'あっ、試料も別々だ。向きだけ変えて測り直したらどうなるか、聞いてみたいです。');
     say('me',previous?'お、今の一言、発表の最後に取っとこか。':'そこまで考えてなかった。……その疑問、最後の一枚に書いといてくれる？');
     study(s,t,'study');break;
    case 3:
     say(k,m.meetings.lastMissedSession===m.w?'先輩、私も途中で手が止まっちゃって。まだ下書きなんですけど、今のうちに見てもらえますか？':previous&&m.meetings.lastSession===m.w?'先輩、さっきのコロキ、最初の図に戻ったところでやっと分かりました。私も一枚目、もう一回使っていいですか？':previous?'最後に最初の図をもう一度出したら、何を知りたかったか思い出してもらえるかな。先輩ならどうします？':'原稿を読んでたら、自分でもどこを説明してるか分からなくなっちゃって。発表、あと二週間ですよね。');
     ask('机の上に、何度も書き直した原稿。自分もあのとき、こんなに細かい字で書いてたな。',[
       ['first','最初の一言だけ、一緒に決める'],['point','図を指しながら、原稿を閉じて話してみる']]);break;
    case 4:
     say('me',previous?.seen.includes(4)?'発表が始まった。昨年と同じ席。今日は口を挟まず、一番後ろで聞いてみよう。':'4回生の論文紹介。発表する本人より、こっちの手が汗でびっしょりや。');
     graph(say(k,t.practice==='first'?'「二つの論文、結果が食い違ってると思いました。まず、片方の実験を見てください」':'「ここを見てください。磁場を強くすると、抵抗が落ち始めるところが左に移ります」'));
     say('prof','なるほど。じゃあ、磁場の向きの違いだけで説明できそうかな？');
     say(k,'まだ分かりません。試料も違うので、同じ結晶を回して、両方の向きで測りたいです。');
     say('me',s.flags.taPresented?'自分の論文紹介が終わったとき、酒林さんが後ろで大きくうなずいてくれてた。気づいたら、同じことしてた。':'こっちを見ずに、ちゃんと自分の言葉で答えた。よし。……あとで、今の答え、よかったよって伝えよう。');
     study(s,t,'talk',2);break;
    case 5:
     say(k,m.lab==='macro'?'春に作った結晶をもう一度測りたいんですけど、ノートを見ても、どれがどれだか……。':'卒研のノート、一日目だけ見てもらえませんか？　何をどこまで残せばいいのか迷って。');
     say('me',theme[m.lab][0]);say(k,theme[m.lab][1]);
     study(s,t,'exp');break;
    case 6:{
     // The B4 archive is always present, even before the first calculation.
     const projects=[m.projects[m.active],...m.projects.slice().reverse()];
     const p=projects.find(a=>a&&a.origin!=='b4'&&(a.figs?.length||a.experiments?.length));
     const seminar=t.seen.includes(0)||t.seen.includes(1);
     if(!p){
       t.reviewed='article';
       graph(say(k,seminar?'先輩、春に一緒に読んだ論文、もう一回開いてもいいですか？':'先輩、この論文の図、一緒に見てもらえませんか？'));
       say('me','磁場をかけたら、抵抗が落ちる温度が下がってる。どこを転移温度にしたんやろ。');
       say(k,'下がり始めと、ゼロになるところで違いますね。本文に決め方が書いてないか、私も探します！');
     }else if(p.kind==='theory'&&p.figs.length){
       t.reviewed='calculation';
       const q=say(k,'先輩、この図をもう一度計算するとしたら、どんな条件を入れたらいいですか？');
       q.figure={project:m.projects.indexOf(p),index:p.figs.length-1};
       say('me','式は書いてあるけど、この図だけやと、どの値を使ったかまでは分からへんな。');
       say(k,'入力ファイルと計算ノートを見比べませんか？　パラメータの単位も一緒に書いておきましょうよ。');
     }else if(p.kind==='theory'){
       t.reviewed='shared';
       const q=say(k,'実験の人から届いたこの図、計算と比べるときにどんな条件をそろえるんですか？');
       q.thPreview={project:m.projects.indexOf(p),ids:[],expId:p.experiments.length-1};
       say('me','まず測定条件を確認しようか。図の説明だけで足りるかな。');
       say(k,'一緒に届いたメールも見てみましょうよ。足りないところは聞いてみたいです。');
     }else{
       t.reviewed='measurement';
       say(k,'先輩、この図の測定条件って、どうやって確認するんですか？');
       say('me',previous?'ちょうど発表で聞かれそうやなって、見直してたとこ。':'ちょうど、図にどこまで書こうか迷っててん。');
       say(k,!t.seen.includes(1)?'その日のノート、見せてもらってもいいですか？　ファイルと見比べてみましょうよ。':t.method==='draw'?'配置、二つ並べて描きましょうよ。春に一緒にやったみたいに。紙、取ってきます！':'じゃあ、測った日のノート、一緒に読みませんか？　春の輪読で、条件を一つずつ比べたみたいに。');
     }
     say('me','隣に椅子を持ってきてくれた。今日はどっちがTAか分からんなあ。');
     study(s,t,'analysis',2);break;
    }
    case 7:
     if(!witnessed(m)){
       say(k,'先輩、卒論発表、無事に終わりました！　最後の質問、少し考えてから自分の言葉で答えられました。');
       say('me','お疲れさま。どんな質問が出たん？　発表で使った図も、よかったら見せてな。');
       study(s,t,'talk');break;
     }
     say(k,previous?'来年の4回生に、春の論文、渡してもいいですか？　聞きたいこと、余白にいっぱい書いてあるんです。':t.seen.includes(4)?'卒論のとき、一番後ろに先輩がいるの、見えました。7月のときと同じ席でしたね。':'卒論発表で質問されたとき、一番後ろで先輩がうなずいてくれて、ほっとしました。');
     say('me',previous?'もちろん。来年その子が何を聞くか、あとで教えてな。':t.seen.includes(4)?'そこまで見えてたんか。最初の頃は、原稿から顔を上げるのも大変やったのになあ。':'あの質問、自分の言葉でちゃんと答えてたやん。聞いててうれしかったで。');
     say('me',previous?'酒林さんに教わったことが、もう一つ下の代にも伝わっていく。あの論文、来年はどんな書き込みが増えるんやろ。':s.flags.taReadWithHaru>=3?'卒研のファイルに、酒林さんと読んだ論文が残ってた。余白にある「ここ、まだ分からん」。これ、自分の字やと思ってたけど、酒林さんの字や。':'あの子が帰ったあとも、机の上の図を見ながら考えてた。4回生のとき、いつも遅くまで残ってた酒林さん。あの人も、誰かに聞かれたことを調べてたんかな。');
     study(s,t,'talk');break;
   }
 }
 function week(s){
   const m=s.m;
   if(m.w%52===0)offer(s,m.y+1);
   // The direct doctoral start and pre-TA graduation saves skip the March question.
   if(m.doc&&m.month===4&&m.week===1)offer(s,m.y);
   const t=active(m);
   if(!t||!m.doc)return;
   const i=events.findIndex(([a,b])=>m.month===a&&m.week===b);
   if(i<0||t.seen.includes(i))return;
   t.seen.push(i);
   session(s,t,i);
 }
 function choose(s,id){
   const m=s.m,[,cmd,key]=id.split(':');
   if(cmd==='yes'||cmd==='no')return appointment(s,Number(key),cmd==='yes');
   const t=active(m);
   if(cmd!=='guide'||t?.pending?.w!==m.w)return;
   const i=t.pending.i;
   if(i===1&&['draw','methods'].includes(key)){
     t.method=key;
     MX.say(s,'me',key==='draw'?'こっちが結晶の面やろ。磁場を矢印で入れてくれる？':'ごめん、自分も見落としてた。どっちの論文も、実験方法のとこに戻ってみよか。','room','二つの論文');
     MX.say(s,t.student,key==='draw'?'あっ、矢印が直角になる。横から見たらひと目で分かりますね。':'ここです！　試料の名前ばっかり見てて、向きが違うのに気づきませんでした。','room','二つの論文');
     study(s,t,key==='draw'?'analysis':'read');
   }else if(i===3&&['first','point'].includes(key)){
     t.practice=key;
     MX.say(s,t.student,key==='first'?'「結果が食い違ってると思いました」……これ、思ったことをそのまま言ってもいいんですね。':'えっと、この線が……あれ、原稿を見ない方が、話しやすい！','classroom','論文紹介の練習');
     MX.say(s,'me',key==='first'?'うん。続きが聞きたくなった。もう一回、そこから始めてみよ。':'今のや。図を指して、どこを見てほしいか教えてあげて。','classroom','論文紹介の練習');
     study(s,t,'talk');
   }else return;
   delete t.pending;
 }
 function notes(s){
   const m=s.m;
   return years.flatMap(y=>{
     const t=active(m,y);
     if(!t||m.recoveryEnding&&y>m.y)return [];
     const who=MSocial.person(s,t.student);
     // A break can skip several sessions without adding them to the attendance log.
     const next=events.find(([month,week],i)=>!t.seen.includes(i)&&MX.at(y,month,week)>m.w);
     const missed=events.filter(([month,week],i)=>!t.seen.includes(i)&&
       m.timeline?.some(a=>a?.id==='base:recovery'&&a.w===MX.at(y,month,week)));
     const last=events.findLast((_,i)=>t.seen.includes(i));
     const day=MX.juniorTalk(m,y);
     const absent=m.timeline?.some(a=>a?.id==='base:recovery'&&a.w===day);
     const attendance=witnessed(m,y)?'卒論発表を見届けた。':day>m.w?'':(
       (last&&!next&&!t.seen.includes(7)?last[0]+'月まで担当。':'')+
       (absent?'卒論発表は療養のため欠席。':'卒論発表は未参加。')+
       (t.seen.includes(7)?'3月に後輩から発表の報告を聞いた。':''));
     const info=[attendance,next&&('次回　'+next[0]+'月 第'+next[1]+'週　'+sessionName(m,next))].filter(Boolean).join('\n');
     const absences=missed.map(day=>day[0]+'月第'+day[1]+'週の'+(day===events[7]?'振り返り':sessionName(m,day)));
     const memory=t.seen.includes(6)?({
       article:'論文に載った図を二人で読み直した。',
       calculation:'自分の計算図と入力条件を二人で見直した。',
       shared:'共同研究先から届いた図の測定条件を二人で確認した。'
     }[t.reviewed]||'今度は自分の図を二人で見直した。'):t.seen.includes(4)?'質問に、自分の言葉で答えてくれた。':'';
     return [[MX.grade(y)+'　4回生のTA'+(who&&t.seen.length?'　'+who.name:''),[info,absences.length?'療養で欠席　'+absences.join('、'):'',memory].filter(Boolean).join('\n')]];
   });
 }
 // Spring class participants in October-entry labs have a teaching roster
 // until their research desks are assigned. They are not yet lab coworkers.
 function pupils(s){
   const m=s.m,t=active(m);
   return t?.seen.includes(0)&&m.lab!=='macro'&&m.month>=4&&m.month<10?[MSocial.person(s,t.student)]:[];
 }
 return {week,choose,calendar,active,pupils,notes,witnessed,teachingYears};
})();

