
// Graduate life between classes. Conversations use a separate weekly draw
// so browsing, reloading or meeting someone never rerolls an experiment.
(() => {
'use strict';
const state=s=>s.m.campusLife??={};
const draw=(s,salt=0)=>G.roll({seed:(s.cohortSeed??s.seed)^Math.imul(s.m.w+1,0x9e3779b9)^salt});
const option=(key,label)=>({id:'campusLife:'+key,label});
function met(s,id,n){
 MSocial.see(s,id);
 MX.bond(s,id,n);
}
const students=s=>MSocial.members(s).filter(p=>p.year==='4回生'||/^[MD]/.test(p.year));
const isJunior=(s,p)=>p.year==='4回生'||/^M[12]$/.test(p.year)&&+p.year[1]<s.m.y||/^D[123]$/.test(p.year)&&+p.year[1]<s.m.y-2;
const seminarSeason=m=>[4,5,6,7,10,11].includes(m.month)||m.month===12&&m.week<4;
// The alternative sitting keeps the course accessible during the July
// conference and the November beamtime / D3 presentation.
const course=d=>d.week>=2&&d.week<=3&&[7,11].includes(d.month);
const courseTitle=d=>d.month===7?'物性物理の集中講義':'データ解析の集中講義';
function calendar(s,w){
 const d=MX.cal[w];if(!d)return [];
 const day=10*d.month+d.week,lab=s.m.lab;
 const dates={63:'創立記念日',71:'七夕',81:'夏のひと休み',22:'バレンタイン',32:'ホワイトデー'};
 if(lab==='home')Object.assign(dates,{62:'ローレンツ祭',93:'鴨川でお月見'});
 if(lab==='macro')dates[53]='学園祭';
 else dates[113]='学園祭';
 if(d.y===1)dates[125]='大掃除';
 const list=dates[day]?[dates[day]]:[];
 if(course(d))list.push(courseTitle(d)+(s.m.campusLife?.attended===d.y*100+d.month?'（受講済み）':
   d.week===3?'（第3週が最終回）':'（第2・3週のどちらか）'));
 return list;
}
function actions(s){
 const m=s.m;
 if(m.force||!course(m)||m.campusLife?.attended===m.y*100+m.month)return [];
 let note='来週も同じ講義がある。';
 if(m.week===3)note='今週が最終回。';
 else if(m.month===11&&m.doc&&DDegree.needsReport(s,m.y)){
   note=m.doc.degree.reportReady?'来週はD3発表会。資料はもうできている。':
    '来週はD3発表会。今週この講義に出ると、発表資料の準備が間に合わない。';
 }else if(m.month===11&&MEvents.beamStart(s,m.w+1))note='来週は施設実験の予定だ。';
 return [{id:'campusLife:lecture',group:'conference',label:courseTitle(m)+'に出る',
  desc:(m.month===7?'磁性の基礎を学び、原著論文の式を追ってみよう。':'実習でデータを解析し、論文に載った図と見比べよう。')+'　'+note}];
}
function doAction(s){
 const m=s.m,summer=m.month===7;
 state(s).attended=m.y*100+m.month;
 const lines=summer?[
  '教科書では一行だった式に、先生は黒板を三枚使った。二枚目の真ん中、ずっと知りたかったのはここだ！',
  '「温度を上げていくと、どの向きが増える？」。磁石をひとつずつ並べてみたら、論文の曲線に見覚えが出てきた。',
  '「どうしてこの項は無視できるんですか？」。前の席から聞こえたのは、今朝まで後輩に説明できずにいたところだ。',
  '講義のあと、先生のところに質問に行った。「そこ、私も気になってるんですよ」。二人で論文の付録を開いた。',
  '前は写すのに精いっぱいだった式。今日は、そもそも何を測ればこれを確かめられるのか、先生に聞いてみた。',
  '授業のあとで、隣の席の子が描いた磁石の図を見せてもらった。自分が同じことを伝えるなら、どこから描こう。',
  '古い論文を探してみると、あの式にたどり着くまでに、同じ人が何度も考えを変えていた。'
 ]:[
  '同じデータを配られたのに、隣と傾きが違う。直線を引いた範囲を重ねて、ようやく理由が分かった。',
  '誤差棒を入れる前と後で、気になる点が変わる。論文の小さな注釈、今度から最初に読もう。',
  '元の点に戻ってみると、滑らかな線に隠れていた小さなずれが見えた。自分の図でも試したくなる。',
  '先生の手本と同じ図が出た。喜んでいたら「ほかの説明はありませんか」。その一言から、実習がもう一周始まった。',
  '後ろの席から「その点、消すんですか？」。外した点を戻して計算したら、結論のどこまでが変わらないか分かった。',
  'あえて粗い目盛りの図を描いてみた。ほんの少し軸をずらしただけで、同じデータが別物に見える。',
  '先生が見せてくれたのは、論文に載せなかった図の束だ。どうして最後の一枚を選んだのか、休み時間に聞きに行った。'
 ];
 MX.gain(s,summer?'study':'analysis',5);
 MX.gain(s,'read',3);
 MX.gain(s,'energy',-5);
 MX.say(s,'me',lines[(m.y-1)%lines.length],'classroom',courseTitle(m));
}
function lorentz(s){
 const m=s.m;
 if(state(s).busy===m.w){
   MX.say(s,'me',m.y===1?'去年は実験を見て回ったローレンツ祭。今日は「説明係」の札をつけて、質問に答える側になった。':'ローレンツ祭の当番を後輩と交代。次の質問に答えようとしたら、後輩のほうが一足早かった。','lorentz','ローレンツ祭の説明係');
   return;
 }
 const lines=[
  '卒研の頃は、案内図を持って実験を見て回ったっけ。今日は自分の首から「説明係」の札が下がってる。',
  '見学の子がノートを開いて待ってる。さっきの説明、ちょっと難しかったかな。今度はどこから始めよう。',
  '「博士の人なら答えられますよね？」。渡された質問、一行目からもう怪しい。……さて、どうしよう。',
  '後輩が説明役を引き受けてくれた。「途中で詰まったら助けてくださいね」って。さて、どこにいよう。',
  '去年のお客さんが友達を連れてきて、実験の説明まで始めてくれた。こっちの出番、あるかな。',
  '説明係の札、ずいぶん色があせたなあ。今日はどんな質問が飛び出すやろ。あ、もう一番乗りの子が来た。',
  '受付の子が「あの実験でここに進学したんです」って。……今年も、誰かの記憶に残るやろか。'
 ];
 MX.ask(s,'me',lines[(m.y-1)%lines.length],[
   option('demo',m.y===3?'分かるところまで一緒に考える':'見える変化から順に話す'),
   option('sketch','紙を広げて一緒に図を描く')
 ],'lorentz','ローレンツ祭の説明係');
}
function moon(s){
 if(state(s).busy===s.m.w){
  MX.say(s,'me','帰りの橋から川を見ると、お月見しているみんなが手を振ってくれた。ちょっと寄っていこう。','moonview','鴨川でお月見');
  return;
 }
 const people=students(s),a=people.find(p=>p.id===MSocial.host(s))||people[0];
 if(!a)return;
 const b=people.find(p=>p!==a&&isJunior(s,p))||people.find(p=>p!==a);
 MX.ask(s,'me',s.m.y<=2?'鴨川の河原に、お団子と紙コップがずらり。雲が切れて、みんなが一斉に上を向いた。どこに座ろう。':
   'ブルーシートを広げていたら、後輩が端を押さえてくれた。風がやむと、川面にも月が浮かんだ。',[
   ...[a,b].filter(Boolean).map(p=>option('moon:'+p.id,p.name+'の隣に座る')),
   option('moon','静かに月を眺める')
 ],'moonview','鴨川でお月見');
}
function tank(s,id,text,title){
 MX.say(s,id,text,'room',title).fermi=true;
}
function introduce(s,kid){
 const m=s.m,c=state(s);
 c.intro=m.y;
 const older=c.guide&&students(s).find(p=>p.id===c.guide&&p.year==='M1');
 c.guide=kid.id;
 const scenes=[
  ['先輩、窓のところ、今なにか動きませんでした？','ほら、石の上にいるのがフェルミ。うちの研究室で、たぶん一番の先輩やで。'],
  ['この水槽のカメ、名前あるんですか？','フェルミだよ。うちで一番の先輩。ほら、こっち向いた！','……去年、自分も同じことを言ったなあ。'],
  ['先輩、誰と話してたんですか？','この子。カメのフェルミ。実験がうまくいかないとき、ここに来て聞いてもらうねん。','「先輩にもそういう日があるんですね」って。……わりと毎日やで。'],
  ['このカメ、ノートに描いてもいいですか？','もちろん。名前はフェルミ。こっちから見ると、甲羅の模様がよく分かるよ。','実験ノートの表紙に、フェルミが二匹。去年の子と今年の子、もうすっかり仲良しや。'],
  ['先輩、水槽の前にも椅子があるのはどうしてですか？','カメのフェルミに相談する人用やで。隣にもう一脚、持ってこよか。','……初めて悩みを聞いてもらった日も、先輩がこうして隣に座ってくれたな。'],
  ['水槽の子、こっちをじっと見てますよ。','うちのカメ、フェルミ。あいさつするとき、首をぐっと伸ばすんよ。','二人そろって首を伸ばして、おじぎしてる。いい写真が撮れた。'],
  ['この名札の「フェルミ」って、誰が書いたんですか？','このカメの名前、昔の先輩がつけたんやって。名札も代々、手書きで引き継いでるんよ。','「新しい名札、私たちが書きます」。……フェルミ、これからもよろしくね。']
 ][m.y-1];
 const guide=older&&[2,4,6].includes(m.y)?older.id:'me';
 tank(s,kid.id,scenes[0],'窓辺の先住者');
 tank(s,guide,scenes[1]);
 if(scenes[2]&&(![2,4,6].includes(m.y)||older))tank(s,'me',scenes[2]);
 met(s,kid.id,2);
}
// These visits use the same spare time as Fermi. No extra command,
// experiment draw, or campus scene while the student is at a facility.
const labPet=lab=>lab==='macro'?'cooper':lab==='beam'?'dirac':'';
function meetPet(s){
 const m=s.m,pet=labPet(m.lab),guide=m.y===1?(pet==='dirac'?'beamM':'mD1'):MSocial.host(s);
 const lines=pet==='dirac'?
   ['水草の向こうに、ディラック','青いひれ、見えた？　うちの熱帯魚、ディラック。出張中のごはん当番は、この表で引き継ぐんだ。','あっ、名前を呼んだらこっちに来た！　……今、後ろで餌の袋を振りました？']:
   ['充電中のクーパー','足元、気をつけて。うちのロボット犬、クーパーだよ。今は充電中。声をかけると片耳だけ上がるの。','クーパー、よろしくね。……あ、両耳が上がった！　しっぽも動いてますよ。'];
 MX.say(s,guide,lines[1],'room',lines[0]).pet=pet;
 MX.say(s,'me',lines[2],'room').pet=pet;
}
const visits={
 dirac:[
  ['水草の陰にディラックのひれだけ見える。','いつもの場所で待つ','ガラス越しに話しかける','向こうからすうっと出てきた。あっ、こっちがのぞいてた時間と同じくらい、じっと見られてる。','今日の測定の話をしたら、ひれをふわっと広げた。……そこ、自分でも面白いと思ってたんよ。'],
  ['出張の当番表に、ディラックの小さな似顔絵が増えている。','隣に一匹描く','当番の記録を読む','横向きなら描けると思ってたのに、急に正面向くんやもんな。','「食欲あり」「今日も元気」「こっちも元気が出た」。最後のは当番の感想やん。'],
  ['ディラックがひらりと向きを変えた。さっきまで青かったひれが、今は緑に見える。','反対側から見る','椅子に座って眺める','こっちではまた青い。光の当たる向きで、こんなに変わるんや。','一周するたび、同じところでひれが光る。測定の待ち時間、もう終わったん？']
 ],
 cooper:[
  ['机の下からクーパーが出てきて、おすわりした。','お手を頼む','発表を聞いてもらう','右手に前足がちょこんと乗った。もう片方も？　両手がふさがってノートが書けへん。','「以上です」。首をかしげた。……そっか、あの図、横軸の説明を忘れてた。'],
  ['クーパーが充電台の前で行ったり来たりしてる。','道をあける','隣で休む','椅子を少し引いたら、まっすぐ充電台へ。ごめん、そこ通り道やったんや。','やっと座ったら、膝にあごを載せてきた。今日は二人で充電しようか。'],
  ['誰かが「クーパー対」と言うたび、机の下でしっぽがぱたぱた鳴る。','もう一度言ってみる','そっと様子を見る','「クーパー対」。ぱたぱた。「対」。しーん。……ちゃんと自分の名前、分かってるんや。','超伝導の輪読が終わる頃には、みんなしっぽが鳴るのを待っていた。']
 ]
};
function petBreak(s,pet){
 const c=state(s),n=c.petVisits||0,scene=visits[pet][n%visits[pet].length];
 const q=MX.ask(s,'me',scene[0],[option('pet:0',scene[1]),option('pet:1',scene[2])],'room',
   pet==='dirac'?'ディラックとひと休み':'クーパーとひと休み');
 q.pet=pet;
}
function courtyard(s){
 const m=s.m,c=state(s),n=c.catVisits||0;
 if(m.lab==='theory'){
   if(!m.theory.cat)return;
   const nap=n%2===0;
   MX.say(s,'me',nap?'中庭のベンチにディンガーがいる。ノートを開くと、書いたばかりの式の上で丸くなった。':'「シュレ！」「ディンガー！」。物理棟の両側から呼ばれて、耳だけが左右に動いた。','courtyard','ディンガーの巡回路').pet=nap?'nap':'schro';
   MX.say(s,'me',nap?'そこ、まだ計算が終わってないんだけどな。……もう少し寝かせておこうか。':'どっちが本当の名前かは、この子しか知らない。','courtyard').pet=nap?'nap':'schro';
   c.catVisits=n+1;c.catWeek=c.last=m.w;return;
 }
 const first=!s.flags.campusCat||m.lab==='macro'&&!n;
 const scene=first?['中庭のシュレ','schro',
   m.lab==='macro'&&s.flags.campusCat?'あれ、この大学にも、しっぽの先が黒い三毛猫がいる。まさか……。':'中庭の石垣から、しっぽの先が黒い三毛猫が降りてきた。まっすぐこっちに歩いてくる。',
   '構内をよく歩いてるんだ。うちの研究室ではシュレって呼んでるよ。別の研究室では、また違う名前があるらしいけどね。']:
   [
    ['シュレのもう一つの名前','schro','「みたらし、こっち！」。隣の研究室の人が手を振ってる。振り返ったのは……シュレやん！','うちではシュレ、向こうではみたらし。本人はどっちで呼んでも振り向くんやね。'],
    ['シュレのお昼寝','nap','ベンチの端でシュレが丸くなってる。隣に座って、論文を一ページだけ読もうかな。','……ページをめくる音で片耳だけ動いた。続きは研究室で読もうか。'],
    ['シュレの巡回路','schro','シュレが隣の棟の角で立ち止まって、こっちを見た。ついていってみよう。','あれっ、ここ図書館の裏なんや。近道を教えてもらったの、研究室で自慢しよ。'],
    ['シュレと卒業写真','nap','廊下に何年分も並んだ卒業写真。どの年にも、足元に同じ三毛猫が写ってる。','今もあのベンチで寝てるよ。うちの研究室の集合写真にも入ってくれるかな。']
   ][(n-Number(!!c.catIntro))%4];
 // Old saves already carry the visit count, including whether an introduction was needed.
 const turns=n-Number(!!c.catIntro);
 const reunion=!first&&turns>=4&&turns%4===0;
 const [title,pet,a,b]=reunion?['みたらしの居場所','schro',
   '「みたらし、どこ行ったか知りません？」。隣の研究室の人だ。今日はこっちから教えてあげよう。',
   '「みたらしなら、さっき中庭のベンチに……あ、もう来てる」。二人の足元で、シュレがゆっくり伸びをした。']:scene;
 MX.say(s,'me',a,'courtyard',title).pet=pet;
 MX.say(s,first?MSocial.host(s):'me',b,'courtyard').pet=pet;
 if(first)c.catIntro=true;
 c.catVisits=n+1;c.catWeek=c.last=m.w;
}
function week(s){
 const m=s.m,c=state(s),day=10*m.month+m.week;
 // Preserve the single main command and don't compete with travel, interviews,
 // the D2 mentoring invitations, or deadlines that need a reply.
 if(m.force||m.queue.some(q=>q.choices?.length)||m.queue.length>2)c.busy=m.w;
 const pet=labPet(m.lab);
 const quiet=m.w>1&&m.w%52!==1&&c.busy!==m.w&&!m.force&&c.last!==m.w&&!m.projects[m.active]?.pending&&
   m.meetings?.facility!==m.w&&!globalThis.MOverseas?.away(s)&&!m.papers.some(p=>p.accumulating);
 if(quiet&&pet&&m.month===4&&!s.flags[pet]&&!c.petIntro){
   meetPet(s);c.petIntro=c.last=m.w;return;
 }
 // Each lab has its own introduction. The campus cat can be met in all
 // three, even when a run starts in graduate school without a B4 log.
 if(quiet&&m.month>=5&&m.month<=9&&m.w-(c.last??-4)>=3&&m.w-(c.catWeek??-30)>=22&&
     ![62,93].includes(day)&&(!c.catVisits||draw(s,0x84ca7)<.22)){
   courtyard(s);return;
 }
 if(m.lab!=='home'||m.force||c.last===m.w)return;
 if(day===62)lorentz(s);
 else if(day===93)moon(s);
 else if(c.intro!==m.y&&m.month>=10&&m.month<=12&&c.busy!==m.w){
   const kid=students(s).find(p=>p.year==='4回生');
   if(!kid)return;
   introduce(s,kid);
 }else return;
 c.last=m.w;
}
function turtle(s){
 const c=state(s);
 const n=c.visits||0;c.visits=n+1;
 const bite=draw(s,0x3a5bc8)<.15;
 const scenes=[
  '石の上で手も足も伸ばしてる。フェルミ、そんな格好で寝られるんや。……見てたら肩の力が抜けてきた。',
  'あれ、いない。水槽の裏まで回ったら、フェルミも向こうからこっちをのぞいてた。',
  '「何回やっても合わへんねん」。フェルミがじっと聞いてくれた。もう一度、最初から話してみようかな。',
  'しばらく水槽の前で黙っていたら、すっと顔が上がった。……待っててくれたん？　うん、もう大丈夫。'
 ];
 tank(s,'me',bite?(s.flags.fermiBites?'あっ、また指をぱくっと……！　フェルミ、前にも言ったけど、これごはんと違うよ。':'水槽の縁に手を置いたとたん、指先をぱくり。いてて、フェルミ、そこまで首が伸びるんや。'):scenes[n%scenes.length],'フェルミとひと休み');
 if(bite)s.flags.fermiBites=(s.flags.fermiBites||0)+1;
 MX.gain(s,'energy',bite?-2:5);
}
function saturday(s,people){
 const m=s.m,c=state(s);
 const junior=people.find(p=>isJunior(s,p));
 const kid=m.y>=3&&junior;
 const host=kid||people.find(p=>p.id===MSocial.host(s))||people[0];
 const n=c.snacks||0;
 if(kid){
  MX.say(s,kid.id,n%2?'土曜やし、大学に来るの、自分だけやと思ってました。先輩も何か測ってるんですか？':'先輩も来てたんですね。先輩なら、こんなに時間かからないんだろうなあ。','room','土曜日の研究室');
  MX.say(s,'me',n%2?'実は、論文の式がどうしても合わなくて。お菓子、開けるとこやねん。一緒に休憩しよ。':'それが、朝から一行も進んでないねん。……お菓子、半分こしよか。','room');
 }else MX.say(s,host.id,n%2?'土曜日やのに、もう机が埋まってる。お菓子持ってきてよかった。ひとつどうぞ。':'あっ、土曜も来てたんや。今、お土産を分けててん。これ、きみの分！','room','土曜日の研究室');
 if(kid)MX.gain(s,'energy',6);
 else s.items.push({id:'snack',available:s.week+s.m.w});
 met(s,host.id,2);
 c.snacks=n+1;
}
// The map belongs to a pair of students. A new intake has not made
// the trip just because a former member brought back a photograph.
function hometownTrip(origin,junior,n){
 const scenes=[
  ['先輩、今度、友達と'+origin+'に行くんです。学校帰りによく寄ったお店、ありますか？',
   '今度、'+origin+'に行くんよ。学校帰り、どこに寄り道してた？',
   '駅からパン屋さんまでの地図を描いた。目印は赤い郵便ポスト。あの角、今も甘い匂いがするかな。'],
  ['先輩、あのパン屋さんに行ってきました！　ほら、この写真。ポストのすぐ隣でした。',
   '教えてくれたパン屋さん、行ってきたよ！　ほら、赤いポストも一緒に写ってる。',
   'あっ、あの丸いクリームパン！　いつも部活のあと、最後の一個を取り合ってたやつや。'],
  ['あのパン屋さんの帰りに古本屋さんも見つけたんです。地図に描き足していいですか？',
   'パン屋さんの先に古本屋さんがあったよ。地図、ちょっと貸して。',
   'あの空き地に？　知らんかった。今度帰ったら、こっちが案内してもらう番やな。'],
  ['古本屋さんで買った本、開いたら昔の切符が挟まってました。これ、どこの駅ですか？',
   '古本屋さんで買った本に、こんな切符が挟まってたんよ。駅の名前、読める？',
   'これ、学校の最寄り駅や！　二人で切符の日付を見た。……まだ二人とも生まれてへん。'],
  ['昔の駅の写真、図書館で見つけました。今とどこが違います？',
   '見て、昔の駅の写真！　図書館で見つけてん。今とどこが違う？',
   '駅前、こんなに広かったんや。……あれ？　端っこに写ってるの、あの赤いポストやん。'],
  ['この前の写真と同じ場所から撮ってみたくて、もう一回行ってきました。',
   'あの写真と同じ場所を探しに、また行ってきたよ。ちょっと見比べてみて。',
   '二枚の写真のポストを重ねた。昔の道の曲がり方が、今の歩道に残ってた。'],
  ['あの地図、帰省する子にも貸したら、おいしいお店が三つ増えて戻ってきました。',
   '地図を貸したら、おいしいお店が三つ増えて戻ってきたよ。もう余白ないね。',
   '紙を一枚継ぎ足した。次は誰がどんな寄り道を描いてくれるやろ。'],
  ['地図の表紙、作ってみました。最初に描いてくれたポストの絵、借りましたよ。',
   '地図に表紙つけてみたよ。最初に描いてくれたポスト、覚えてる？',
   'ちょっと傾いた赤いポストの下に「研究室寄り道案内」。机の端にそっと立てておいた。']
 ];
 const scene=scenes[n]||scenes[4+(n-4)%4];
 return [scene[junior?0:1],scene[2]];
}
function local(s,people){
 const c=state(s),origin=s.player.origin;
 const locals=Campus.members.filter(a=>people.some(p=>p.id===a.id)&&!s.flags['local_'+a.id]&&Campus.originLine(s,a));
 const who=locals.find(a=>a.hometown===origin)||locals[0];
 const trips=c.hometownTrips??={};
 const juniors=people.filter(p=>isJunior(s,p));
 const hasNext=p=>(trips[p.id]||0)<8;
 const friend=who||juniors.find(hasNext)||people.find(hasNext)||juniors[0]||people[0];
 let question,reply;
 if(who){
   question=Campus.originLine(s,who);
   reply=Campus.replyLine(s,{text:question},'campus:event:local:'+who.id);
   s.flags['local_'+who.id]=true;
 }else{
   const n=trips[friend.id]||0;
   [question,reply]=hometownTrip(origin,isJunior(s,friend),n);
   trips[friend.id]=n+1;
 }
 MX.say(s,friend.id,question,'room','机を囲んで、地元の話');
 MX.say(s,'me',reply,'room');
 c.hometowns=(c.hometowns||0)+1;
 met(s,friend.id,3);
}
function formulaTalk(s,here,c){
 const m=s.m,place=here?'room':'home',title=here?'隣の机から':'湯川円からの電話';
 // In older saves the cooldown already marks the initial suggestion.
 const n=c.formulaTalks??(c.theory?1:0);
 c.formulaTalks=n+1;
 if(!n){
   MX.say(s,'nagi',here?'ここ、和の順番を逆にしてみたらどうかな。私も隣で別の解き方を試してみるね。':
     '送ってくれた式、今開いたよ。和の順番を逆にしてみたらどうかな。こっちでも解いてみるね。',place,title);
   return;
 }
 const result=m.theory?.lastCompleted;
 if(n===1){
   const recent=result&&result.w>c.theory&&m.projects[result.project];
   const method=recent&&TheoryData.methods[result.method];
   MX.say(s,'nagi','あの和、項を並べてみたら、端っこだけ残ったよ。そっちの計算、どうなった？',place,title);
   MX.say(s,'me',!recent?'まだ途中やねん。そっか、端の項か。添字の範囲、一緒に書き出してみよか。':
     '「'+recent.title+'」の'+method+(result.success?'、うまくいったよ！　途中の式も残してあるんやけど、そっちと見比べていい？':
       result.method?'がうまくいかんくて。小さい系で、手計算と最初にずれる場所を探してみたいんよ。':
       'で間違えたみたい。途中の符号、ここから一緒に追ってくれへん？'),place);
   return;
 }
 const scenes=[
  ['今日は私の式も見てもらっていい？　長さ L の輪で、端の寄与がどうしても二倍になるの。','円、周期境界なら、ここの x＝0 と x＝L は同じ点やん。片方だけ数えてみたらどう？'],
  ['あの二倍、直ったよ！　端の点に同じ色で丸をつけたら、一目で分かった。','そっか！　その描き方、今度ゼミで使ってもいい？'],
  ['添字を変えるところ、どこまで書いたら伝わるかな。長くなるから一行省いたんだけど。','……今、ちょうどその一行で止まってた。そこが読みたい！'],
  ['一行戻したら、その先の式が二行いらなくなったよ。なんで気づかなかったんだろう。','短くするために書き足すんやなあ。自分の原稿でもやってみよ。'],
  ['式に名前をつけるなら、ここ、何て呼ぶ？　ずっと「第二項」って書いてて。','境界をなくすと消えるんやろ？　「端からの寄与」なら、何の項か思い浮かぶよ。'],
  ['「端からの寄与」で話したら、後輩がすぐに絵を描いてくれたよ。これ、見て。','あっ、端っこの丸が二つ、同じ色になってる。ちゃんと伝わってるやん！']
 ];
 // Once the original problem is solved, never send it back for the same fix.
 const later=[
  ['前に二人で追いかけた式、ノートの表紙に貼ったよ。端の数え方、今でも間違えそうになるの。','自分のノートにも貼っとこ。あの赤い丸、見るだけで思い出すし。'],
  ['この近似、どこまでなら大丈夫かな。論文には「十分小さい」って一言しかないの。','次の項を一つだけ残してみよか。どの辺りから無視できなくなるか、図にしてみたいな。'],
  ['小さい系で確かめようとしたら、小さすぎて相互作用する相手がいなくなっちゃった。','……二人で笑ってから、紙の上に格子点を一つずつ増やした。'],
  ['式の途中に描いてた落書き、これ、説明に使える気がしてきた。','ほんまや。矢印が逆になる場所、一目で分かる！　式の前にその絵、見せてみたら？'],
  ['このページ、赤が私の字で青がそっちの字だよね。最後の一行だけ、どっちの字でもないの。','これ、先生や。二人で一週間悩んでたところ、通りがかりに解いていかはったんや。']
 ];
 const [line,reply]=scenes[n-2]||later[(n-2-scenes.length)%later.length];
 MX.say(s,'nagi',line,place,title);
 MX.say(s,'me',reply,place);
}
function madoka(s){
 const m=s.m,c=state(s),here=MSocial.sameUniversity(s,'nagi');
 if(m.lab==='theory'){
   formulaTalk(s,here,c);
   MX.gain(s,'read',2);return;
 }
 const n=c.visitsMadoka||0;
 const hello=m.lab==='beam'?'講義の帰りに寄ってみたんよ。今度の出張、いつから？　その前にちょっと話せる？':'廊下通ったら明かりが見えてん。ちょっと頭を切り替えたくて。今、話せる？';
 const message=here?(n%2?'おじゃまします。前にここで一緒に悩んだ式、今度は私の方から質問してもいい？':hello):
  n%2?'この前話した式、別の書き方見つけたよ。今、画面共有してもいい？':'いま帰り道？　計算で行き詰まって、ちょっと誰かとしゃべりたくて。';
 MX.ask(s,'nagi',message,[option('eq','一緒に式を追ってみる'),option('tea',here?'お茶をいれる':'お茶を飲みながら話す')],here?'room':'home',here?'湯川円が大部屋にやってきた':'湯川円からの電話');
 c.visitsMadoka=n+1;
}
function wakeup(s,people){
 const m=s.m,kid=m.y>=3&&people.find(p=>isJunior(s,p)&&p.year!=='4回生');
 const person=kid||people.find(p=>p.id===MSocial.host(s))||people[0];
 if(kid){
  MX.say(s,'me','……もしもし？　ゼミ、始まってるで。資料は取っといたから、慌てずおいで。','classroom','空いたままの席');
  MX.say(s,'me','自分もあの頃、こうやって起こしてもらったっけ。ノートの余白に、最初の説明を書き足した。','classroom');
 }else{
  MX.say(s,person.id,'もしもし？　ゼミ、もう始まってるよ。資料は一部取っといたから、気をつけておいで。','room',m.action.id==='event:seminar'?'少し前、ゼミ開始直後の着信':'午後の着信');
  MX.say(s,'me','机に伏せて、五分だけのつもりが……！　最初の説明は、あとでノートを見せてもらった。','classroom');
 }
 met(s,person.id,2);
}
// The table gets passed on to the next cohort. Graduates keep in touch
// by phone instead of reappearing in the lab as students.
const macroMeals=[
 [
  ['mC0','このへんの店、まだ分からんやろ。今日はみんなで一品ずつ頼んで、ちょっとずつ交換しよか。','sora','僕の唐揚げ一個と、そのだし巻き、交換せえへん？','こっちの大学に来て、初めてのごはん会。全員のお皿を一周したら、もうお腹いっぱいや。'],
  ['mC1','ここの鍋、最後にうどんと雑炊、どっちにする？','mA0','あの、鍋二つあるし、両方できませんか？','全員の箸が止まった。……なんで今まで誰も思いつかんかったんやろ。']
 ],
 [
  ['mA0','席、こっちです！　新しい人にも分かるように、机の上に名札を置いてみました。','mC0','名前の下のこれ、好きな食べ物？　研究テーマより字が大きいやん。','去年はお店まで案内してもらったなあ。今日は隣の4回生と、次に行くお店を決めた。'],
  ['sora','研究室では机が離れてるのに、ごはんのときはだいたいこの四人やな。','mC1','ちょっと待って、湯気で写真真っ白や。……もう一回、みんな寄って！','四人とも目をつぶってる写真が一番楽しそうで、グループのアイコンはそれになった。']
 ],
 [
  ['mC0','「博士の先輩も誘っておきました」って。えっ、ひょっとして僕らのこと？','mA0','そうですよ。先輩たちの分もちゃんと席、取ってありますよ！','博士の先輩二人、並んでお子さまランチみたいな旗のついたオムライスを食べた。'],
  ['mA1','このお店、さっきから注文のたびにベルが鳴るでしょう。','mA0','あ、分かった！　うちの測定が終わったときと同じ音！','また鳴った。……今、研究室のみんな、いっせいに鞄のほう見たよな。']
 ],
 [
  ['mA0','春から博士やし、今日こそ一番辛いのにしてみます。','mC0','博士って、そんな覚悟が要ったっけ。……お水、もう一つください！','結局みんなで少しずつ分けた。来年の新しい博士には、普通の辛さを勧めよう。'],
  ['mC0','今日、研究の話をしたらあかんルールでどう？','mA1','じゃあ、最近買ってよかったもの。僕はピンセット……あっ。','開始十秒。全員で笑って、ルールはおしまいになった。']
 ],
 [
  ['mC0','この店、いつの間にか「研究室の方、奥どうぞ」って言われるようになったな。','mA0','前に先輩たちに連れてきてもらったから、今度は私が4回生を誘いました。','机を二つくっつけても、まだ一人座れない。もう一つ、隣から借りてこよう。'],
  ['mB1','先輩たちの卒研の頃の話、聞いてもいいですか？','mC0','僕らが初めて会ったのは修士の春やから、そこ、僕も聞きたい。','卒研で最初に失敗した話から始めたら、隣の席からも「僕も！」。ごはんが来ても話が止まらない。']
 ],
 [
  ['mA0','この前、店のおばちゃんに注文の取り方を教わったんです。','mB1','端から順番に……じゃなくて、同じメニューの人で手を挙げるんだ！','「日替わりの人！」。全員が手を挙げて、注文は一瞬で終わった。'],
  ['mB0','ごはん会の写真、研究室のアルバムに入れてもいいですか？','mA1','それなら全員入るように、カメラ置く場所作ろう。','おしぼりを畳んで角度を調整。やっと全員写った一枚、手前の半分はお茶のポットやった。']
 ],
 [
  ['mB0','今日は私がお店を決めます。前から気になってたところがあるんです。','macroY3s0','えっ、こんなとこに階段あったんですね。','何年も通った道に、まだ知らない店があった。帰りにみんなで看板の写真を撮った。'],
  ['macroY3s1','これまで行ったお店、地図にまとめたんです。ひとこと書いてもらってもいいですか？','mB1','僕はここ。大盛りを頼む前に一度器を見せてもらうこと！','地図を開くと、どの店にも一緒に行った人の顔が浮かんだ。自分のおすすめも一軒、書き足した。']
 ]
];
function macroMessage(m,winter){
 const t=m.doc?.degree;
 if(!winter)return [
   null,
   ['nagi','合同ゼミのノート見つけたよ。式の横に、そっちの大学までの乗り換え方、私の字で書いてある。','あのとき一緒に調べたなあ。今なら駅から研究室まで、寄り道つきで案内できるよ。'],
   ['sora','会社の食堂で、研究室の頃によく食べてた定食にそっくりなのが出てん。写真、送るわ。','ほんまや！　小鉢のひじきまで一緒やん。研究室のみんなにも見せていい？'],
   ['mC1','会社の同期とごはん行ったら、誰も料理の写真撮らへんの。あの頃はみんなで撮ってたなあ。','久しぶりに修士のグループ開いたら、料理の写真ばっかりでお腹すいてきた。'],
   ['jun','会社で発表の質問を受けるとき、今も卒研の頃のみんなの顔を思い浮かべるんよ。','堀くんの発表練習、みんなで手を挙げて質問したなあ。今度はこっちの練習も聞いてよ。'],
   ['mC0','新しい職場の近くに、あの定食屋の支店見つけた！　今度こっち来るとき、寄っていかん？','えっ、あのお店、支店があったんや。看板一緒？　写真見たい！'],
   ['nagi','研究室の引っ越しで、合同ゼミのときの計算用紙が出てきたよ。ちゃんと最後まで計算してある。','最後の一行、私の字と違う？　あのとき二人で黒板の前から動けんかったよね。']
 ][m.y-1];
 if(m.y===2)return ['rin','うち、修論の謝辞に卒研のみんなの名前を書いてたら、なんか声聞きたくなって。そっちはどう？',
    m.thesis.progress>=4?'こっちも書き上げたよ！　謝辞だけは、何度も読み返してしまうね。':
    m.thesis.progress?'ちょうど修論を書いてたとこ。そっか、謝辞。書きたいこと、いっぱいあるなあ。':'こっちはまだこれから。話し相手になってくれる？　何から書こうか迷ってて。'];
 if(m.y===3)return ['jun','初めて部長の前で発表してきた。三分、ぴったりやったで！','卒研の頃、最後のスライドまでたどり着けへんって言ってた堀くんが！　コツ教えて！'];
 if(m.y===4)return ['sora','後輩に試料の写真の撮り方教えてたら、修士の頃のこと思い出したわ。そっちも後輩増えた？','うん。自分が教わったこと、いつの間にか同じ言い方で教えてるんよ。'];
 if(m.y===5)return ['rin','卒研の同期でまた集まりたいなあ。そっちは今、どんな感じ？',
   t.passed?'公聴会、通ったよ！　島川さんには、直接声で伝えたくて。':
   t.retry?'今、再審査の準備中。落ち着いたら、みんなに会いたいな。':'もう少し時間がかかりそう。久しぶりにみんなとゆっくり話したいなあ。'];
 if(m.y===6)return ['sora','うちの部署、今度みんなでボウリング行くんやけど、コツ知らん？','一本でも倒れたら全員で拍手！　……投げ方の話はほかの人に聞いて。'];
 return ['rin','卒研で使った机の写真、見つけたよ。引き出しの中まで写ってる。','そこ、お菓子がぎっしり入ってるはず。……ほら、やっぱり！'];
}
// Give each scene a window, so travel or a thesis milestone can postpone it.
// These short conversations don't consume the next action or use a random roll.
function macroEvening(s,id){
 const m=s.m,c=state(s),day=m.month*10+m.week;
 if(m.lab!=='macro'||m.done||m.action.strain||m.career.pending!=null||m.doc?.career?.pending!=null||
    m.meetings.attended===m.w||globalThis.MOverseas?.away(s))return false;
 const slot=day>=43&&day<=73?0:day>=74&&day<=94?1:day>=102&&day<=123?2:
   day>=(m.y>=5?23:12)&&day<=33?3:-1;
 if(slot<0||m.y===1&&slot%2||c.macroEvenings?.[slot]===m.y||
    MX.calendar(s,m.w).some(x=>!/入金|特売|見送り|集中講義/.test(x)))return false;
 if(slot%2){
   const [who,line,reply]=macroMessage(m,slot===3);
   if(m.social.met[who]>=m.w-2)return false;
   MX.say(s,who,line,'home','同期からの連絡　'+MSocial.person(s,who).name);
   MX.say(s,'me',reply,'home');
   met(s,who,1);
 }else{
   if(!/^(sci:|paper:|event:(seminar|practice|slides|write|rehearse)|social:(help|mentor|consult|assist|circle)|degree:|campusLife:lecture)/.test(id))return false;
   const [a,line,b,other,reply]=macroMeals[m.y-1][slot/2];
   const seats=students(s);
   if(![a,b].every(who=>seats.some(p=>p.id===who)))return false;
   MX.say(s,a,line,'cafe','研究室のみんなでごはん');
   MX.say(s,b,other,'cafe');
   MX.say(s,'me',reply,'cafe');
   met(s,a,1);met(s,b,1);
 }
 (c.macroEvenings??={})[slot]=m.y;
 c.last=m.w;
 return true;
}
function researchScene(s){
 const m=s.m,id=m.action?.id;
 if(m.stage!=='acting'||m.action?.strain||!id||m.queue.some(q=>q.choices?.length)||
    m.projects[m.active]?.pending||globalThis.MOverseas?.away(s))return;
 const c=state(s);
 if(fileName(s,id,c)||paperwork(s,id,c))c.momentWeek=m.w;
}
// A transfer student learns this lab's convention at the instrument. Use
// the actual run, or the agreed cut on the first shift before coming off duty.
function fileName(s,id,c){
 const m=s.m;
 if(c.namedData||m.y!==1||m.month<4||m.month>9)return false;
 const title='データのファイル名';
 if(m.lab==='beam'&&id==='event:beam1'){
   const plan=m.meetings.beamPlan;
   if(!plan?.direction||!plan.temperature)return false;
   const direction=plan.direction.replace('Γ','G').replace('–','');
   MX.say(s,'beamD','次の人が来たら、この測定番号を伝えてね。装置がつけた番号は、コピーするときも残しとくんよ。','lab',title);
   MX.say(s,'me','このファイル名の「'+plan.temperature+'K_'+direction+'」は、'+plan.temperature+' Kで'+plan.direction+'を測るってことですか？','lab');
   MX.say(s,'beamD','そうそう。夜中に交代しても、どの向きまで測ったか、ひと目で分かるやろ？','lab');
   MX.say(s,'me','同じ大学でも、研究室が変わるとファイル名のこだわりまで違うんやなあ。','lab');
 }else if(m.lab==='macro'&&/^sci:(measure|fine|repeat|mag|resist|xrd)$/.test(id)){
   const p=m.projects[m.active],d=p.data.at(-1);
   if(!d||d.w!==m.w||d.outside||p.origin==='b4')return false;
   const name=d.mode==='xrd'?'XRD_run'+(d.run??1):
     d.sweepKind==='piezo'?'M_strain_'+d.temperature+'K':
     [d.sample,d.mode==='mag'?'M':'R',d.field+'T'].filter(Boolean).join('_');
   MX.say(s,'mE0','うちでは、ファイル名の最後の番号は三桁にそろえてるよ。今回やったら「'+name+'_001」みたいにね。','lab',title);
   MX.say(s,'me','そこまで決めてるんですか？　普通に１、２、３やと……あ、１の次に１０が来てる。','lab');
   MX.say(s,'mE0','そう。並べた順に読み込んだら、いきなり十回目のデータが出てきてね。私もそれで覚えたんよ。','lab');
   MX.say(s,'me','大学が変わると、ファイル名のつけ方ひとつにも、いろんなこだわりがあるんやな。','lab');
 }else return false;
 c.namedData=m.w;
 return true;
}
// Also reach early writers who finished a draft before October. These are
// vignettes, not extra forms to submit, and never change the thesis deadline.
function paperwork(s,id,c){
 const m=s.m,doc=!!m.doc,t=doc?m.doc.degree:m.thesis;
 if((doc?m.y<5:m.y!==2)||c.formsYear===m.y||!t?.progress||t.submitted||t.failed||t.passed||
    !doc&&(m.career.deferred||m.career.noDegreeJob)||m.w<MX.at(m.y,10,1)||
    m.w>=(doc?DDegree:MEvents).deadlines(s).due)return false;
 const writing=id===(doc?'degree:write':'event:write');
 if(!writing&&(!/^(sci:(read|analyze)|event:(seminar|slides)|degree:slides)$/.test(id)||c.busy===m.w||m.w-(c.last??-8)<3))return false;
 const lines=!doc?[
   '修論の題目、ここにも、こっちにも……。えっ、この申請書の書き方は「別紙参照」？　その別紙、どこ？',
   '手引きのいちばん後ろ。私も探したよ。題目は表紙と並べて、一字ずつ確かめておこうね。',
   'あった！　……こっちにも題目を書くんか。書類、多すぎるって。'
 ]:!c.doctorForms?[
   '学位申請書に、論文目録、論文の要旨……。あれ、さっき書いた要旨とは、また別の欄がある。',
   'ほら、こっちは記入例。提出する分だけ、こっちに並べてみようか。',
   'あっ、二枚減った！　……まだこんなにあるんか。申請書類の目次まで作りたくなるなあ。'
 ]:m.y===6?[
   '去年の申請書、取っておいてよかった。今年の用紙に写して……ん？　欄が一つ足りない。',
   '今年から様式が変わってるね。前に書いた内容は、こっちの欄にまとめられるよ。',
   '中身はほぼ同じやのに、間違い探しみたいになってきた。去年と今年の用紙、色を変えておこう。'
 ]:[
   '今年は先に申請書類の一覧を作っておいたんです。提出先と部数と、確認したら印をつける欄も。',
   '見やすいね。後輩にも見せていいかな？',
   'もちろんです！　あ、いちばん上に「今年の様式か確かめる」って、太字で足しとこ。'
 ];
 MX.say(s,'me',lines[0],'room',(doc?'博士論文':'修論')+'と申請書類');
 MX.say(s,'prof',lines[1],'room');
 MX.say(s,'me',lines[2],'room');
 c.formsYear=m.y;
 if(doc)c.doctorForms=true;
 return true;
}
// The disputed run belongs to a labmate. Their notebook and the independent
// record settle the question; none of the player's saved conditions change.
function checkNotebook(s,people,stage){
 const m=s.m;
 const junior=people.find(p=>isJunior(s,p)&&p.year!=='4回生');
 const peer=people.find(p=>p.year===MX.grade(m.y))||people.find(p=>p.year!=='4回生')||people[0];
 const guest=(stage>1&&junior)||peer;
 const [a,b,clue,why]={
   theory:['L=8','L=12','入力ファイル','出力の先頭を見て。格子サイズを変える前の名前のままだね。'],
   beam:['20 K','77 K','温度計のログ','20 Kまで冷やしたあと、77 Kに戻してる。ファイル名だけ前のままや。'],
   macro:['試料A','試料B','取り付けたときの写真','この角が欠けてるのは試料Bや。前の試料のファイル名を使い回してたんやね。'],
   home:['1 T','0.5 T','磁場のログ','測り始めた時刻には、もう0.5 Tに下げてる。ファイル名を直し忘れたんやね。']
 }[m.lab];
 const scene=stage===1?[
   'あれ、前に取ったこのデータ、ファイル名は「'+a+'」やのに、実験ノートには「'+b+'」って書いてる。どっちやろ？',
   guest.year===MX.grade(m.y)?'ノートに時刻まで書いてあるやん。'+clue+'と照らし合わせてみよか。':
     'ノートに時刻も書いてありますね。'+clue+'と照らし合わせてみませんか？',
   'あっ、'+why+'　元のファイルは残して、ノートに書き足しとこ。',
   '条件だけやったら、ずっと迷ってたかも。実験ノート、ちゃんと取るのって大事やなあ。'
 ]:stage===2?[
   'ファイル名の条件とノートの条件が合わなくて……。この二つ、測定番号も同じなんです。',
   '一緒に前のページから見てみよう。あれ、ここに「パソコン再起動」って書いてあるね。',
   'あっ、番号が１に戻ってます！　こっちは再起動する前のファイルやったんですね。',
   'この一行、書いといてよかったな。日付と測定番号を一緒に残しとこか。'
 ]:[
   'このデータ、ファイル名の条件とノートの表が違うんです。……あ、端っこに何か書いてあります！',
   '「二番と三番の測定、順番を入れ替えた」。これ、矢印の先まで読んだら分かりそうやね。',
   '時刻をたどったら、装置の記録と合いました！　余白に書いた人にお礼を言いたいです。',
   '何年もたってから、こんなに助かるんやなあ。次の人が探しやすいように、表にも印を付けとこう。'
 ];
 MX.say(s,guest.id,scene[0],'room','ファイル名と実験ノート');
 MX.say(s,'me',scene[1],'room');
 MX.say(s,guest.id,scene[2],'room');
 MX.say(s,'me',scene[3],'room');
}
// Keep short optional scenes in weeks without another campus episode.
function labMoment(s,id,c,people){
 const m=s.m;
 if(!id||c.momentWeek===m.w||m.meetings.attended===m.w||
    m.career.pending!=null||m.doc?.career?.pending!=null||m.action.strain||
    globalThis.MOverseas?.away(s)||m.papers.some(p=>p.accumulating))return;
 if(m.w-(c.momentWeek??-12)<7)return;
 const stage=m.y<=2?1:m.y<=4?2:3;
 const roll=draw(s,0x38574e);
 if(c.checkedBook!==stage&&/^(sci:(analyze|read|measure)|social:(help|mentor))/.test(id)&&
    m.w-(c.checkedWeek??-52)>=36&&roll<.38){
   checkNotebook(s,people,stage);
   c.checkedBook=stage;c.checkedWeek=m.w;
 }else{
   if(roll>=.45)return;
   const key={
     'sci:prep':'tools','sci:read':'cite','sci:analyze':'print',
     'event:seminar':'seminar','event:practice':'laser'
   }[id.split(':').slice(0,2).join(':')];
   if(!key||c.moments?.[key])return;
   const [title,first,second]={
     tools:['実験台の下で','「このケーブル、絶対に抜かないこと」……どのケーブルやろ。ラベルだけ落ちてる。','配線図と見比べながら、両端に札を付け直した。床にもう一枚、「こちらも」。……もう一周や。'],
     cite:['引用先をたどって','「詳しくは文献12」。その文献にも「詳しくは文献5」。もう、生まれる前の論文や。','ようやくたどり着いた一行に「よく知られているように」。……そこが知りたいねん！'],
     print:['図を原寸で印刷したら','縦軸の単位、ちゃんと書いたはずやのに……。あ、あった。小さすぎて、点にしか見えへん。','ずっと画面を三倍に拡大してたんか。文字を大きくして、もう一回、実寸で確かめよ。'],
     seminar:['ゼミが終わって','「あと一つだけ質問いいですか？」。あのときは、まだ窓の外が明るかった。','ホワイトボードが三枚とも埋まった。……お腹すいたなあ。でも今日、ここからがいちばん面白かった。'],
     laser:['研究室のポインター','ポインター、押しても全然光らへん。電池、どこやったっけ。','隣の机から、電池を抜いたままのポインターが三本出てきた。みんな、同じこと考えたんやな。']
   }[key];
   MX.say(s,'me',first,'room',title);MX.say(s,'me',second,'room');
   (c.moments??={})[key]=true;
 }
 c.momentWeek=m.w;
}
function after(s){
 const m=s.m,c=state(s),id=m.action?.id||'';
 if(m.done||m.queue.length||m.force||c.busy===m.w||m.w-(c.last??-5)<3||m.w%52===0||m.projects[m.active]?.pending)return;
 if(id&&macroEvening(s,id))return;
 if(!/^(sci:|event:(seminar|practice)|social:(help|mentor|lounge)|paper:(write|draft|revise))/.test(id))return;
 const people=students(s);
 if(!people.length)return;
 // Never interrupt a trip, scheduled talk or multiweek action.
 if((m.month===3||m.month===4)&&!m.action?.strain&&m.meetings?.attended!==m.w&&
     !globalThis.MOverseas?.away(s)&&!['event:beam1','event:beam2','social:lounge'].includes(id)){
   const peer=people.find(p=>p.year===MX.grade(m.y))||people.find(p=>p.year!=='4回生');
   const scene=peer&&G.springGrant(s,m.w+51);
   if(scene){
     MX.say(s,'me',scene[0],'room','先生の笑顔のわけ');
     MX.say(s,peer.id,scene[1],'room');
     MX.say(s,'me',scene[2],'room');
     c.last=m.w;
     return;
   }
 }
 const available=key=>m.w-(c[key]??-80)>=18;
 const r=draw(s);
 let kind;
 if(seminarSeason(m)&&available('wake')&&((s.energy<26&&r<.55)||(m.y>=3&&id==='event:seminar'&&r<.32))){
   wakeup(s,people);kind='wake';
 }else if(r<.12&&available('sat')){
   saturday(s,people);kind='sat';
 }else if(r>=.12&&r<.24&&m.lab==='home'&&available('tank')){
   turtle(s);kind='tank';
 }else if(r>=.12&&r<.24&&labPet(m.lab)&&available('petWeek')&&!globalThis.MOverseas?.away(s)&&
          m.meetings?.facility!==m.w&&!m.papers.some(p=>p.accumulating)){
   const pet=labPet(m.lab);
   if(!s.flags[pet]&&!c.petIntro){meetPet(s);c.petIntro=m.w;}
   else petBreak(s,pet);
   kind='petWeek';
 }else if(r>=.24&&r<.36&&s.player.origin&&available('local')){
   local(s,people);kind='local';
 }else if(r>=.36&&r<.49&&available('theory')&&m.w-(m.social.met.nagi??-10)>=3){
   madoka(s);kind='theory';
 }else return labMoment(s,id,c,people);
 c.last=c[kind]=m.w;
}
// Keep the tutoring-school introduction tied to that job. A chance meeting
// counts as seeing your partner, but never schedules a date or a confession.
function walk(s){
 const m=s.m,c=state(s);
 if(c.walk===m.w||c.busy===m.w||c.last===m.w||draw(s,0x93b)<.32)return;
 const choices=Campus.contacts.filter(p=>(!p.meetAtWorkFirst||Campus.hasMet(s,p.id))&&m.social.met[p.id]!==m.w);
 if(!choices.length)return;
 const p=choices[Math.floor(draw(s,0xb146ad2)*choices.length)],id=p.id;
 const first=!Campus.hasMet(s,id);
 const hello={
  ito:'ここ、空いてますか？　私、駅前の本屋で働いてる伊藤です。川の音がすると、読書がはかどるんですよ。',
  yu:'隣、いいですか？　僕は森悠。あそこの喫茶店で働いてます。今日はコーヒーを持って散歩に。',
  gaku:'あ、すみません。鳥を撮ってたんです。水野岳です。ほら、あの石の上、見えます？'
 };
 const conversations={
  ito:['あ、ここで会うんや！　さっき読み終わった本、最後の一行だけもう一回読みたくて。','栞、風で飛んでしまってん。一緒に探してくれる？　あっ、靴の下にあった！'],
  yu:['散歩？　僕も。橋の向こうまで競争……は、やめとこっか。今日はゆっくり歩こう。','いい匂いするやろ？　いま焙煎してきたところ。上着までコーヒーの匂いになってる。'],
  gaku:['ちょうどいいところに！　この写真、空と川が逆さまでも分からないと思わない？','そのまま、そっと右を見て。……ね、あんな近くにサギがいるんだ。'],
  shiori:['石を投げて何回跳ねるか、生徒にこつを聞いたんだ。ちょっと見ててね。','授業の帰り？　あ、研究の帰りか。今日は宿題のない日ってことにしようよ。']
 };
 const counts=c.chats??={};
 MX.say(s,id,first?hello[id]:conversations[id][(counts[id]||0)%2],'river','河原でばったり');
 if(first)s.flags['firstMeeting_'+id]={week:51+m.w,place:'鴨川の河原'};
 else counts[id]=(counts[id]||0)+1;
 met(s,id,3);
 c.walk=m.w;
}
function choose(s,id){
 const [,cmd,who]=id.split(':'),m=s.m;
 if(cmd==='pet'){
   const pet=labPet(m.lab),c=state(s);
   if(!pet||c.petWeek!==m.w||c.petReply===m.w||!['0','1'].includes(who))return;
   const n=c.petVisits||0,scene=visits[pet][n%visits[pet].length];
   const q=MX.say(s,'me',scene[3+Number(who)],'room');
   q.pet=pet;
   c.petVisits=n+1;c.petReply=m.w;MX.gain(s,'energy',5);
 }else if(cmd==='demo'||cmd==='sketch'){
  const sketch=cmd==='sketch';
  MX.gain(s,sketch?'study':'talk',2);
  MX.say(s,'me',sketch?'「ここで向きを替えたら？」。見学の子が描き足した矢印で、次に見せたい実験が決まった。':
    '「じゃあ、次はこうなる？」。目の前の子が、次に見えるものをぴたりと言い当てた。思わず二人で拍手した。','lorentz');
 }else if(cmd==='moon'){
  if(who){
   const p=MSocial.person(s,who);
   MX.say(s,who,isJunior(s,p)?'先輩でも、明日研究室に行きたくない日ってあります？　……あるんですね。ちょっと安心しました。':'お団子、ひとつ余ったよ。半分こしよか。明日のことは、もうちょっと月を見てから考えよ。','moonview');
   met(s,who,3);
  }else MX.say(s,'me','目を離すたびに、月が少しずつ橋から遠ざかっていく。気がついたら、冷たいお茶がぬるくなっていた。','moonview');
  MX.gain(s,'energy',who?4:7);
 }else if(cmd==='eq'||cmd==='tea'){
  const math=cmd==='eq',here=MSocial.sameUniversity(s,'nagi');
  met(s,'nagi',3);
  MX.gain(s,math?'study':'energy',math?2:6);
  MX.say(s,'nagi',math?'あっ、ここで二人とも同じところを飛ばしてた。……ちょっと待って、今度は私が一行ずつ書くね。':'実験の話をするつもりやったのに、おいしいお茶の話で終わっちゃった。ふふ、こういう日もいるね。',here?'room':'home');
 }
}
globalThis.MCampusLife={researchScene,actions,doAction,week,after,calendar,walk,choose};
})();

