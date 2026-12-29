
(() => {
  'use strict';

  const makeMember = (id, name, year, gender, personality, hometown, skills, blurb, task) => ({
    id, name, year, gender, personality, hometown, blurb, task,
    stats: Object.fromEntries(['study', 'exp', 'analysis', 'read', 'talk'].map((key, i) => [key, skills[i]])),
  });
  const members = [
    makeMember('mio','朝岸 遥','M1','女性','好奇心旺盛','滋賀県',[69,72,51,56,48],'抵抗を測っていると、真っ先に画面をのぞきに来る先輩。新しく来た学生を実験室に案内してくれる。','電気抵抗を測定中'),
    makeMember('tsumugi','沢田 信彦','M1','男性','慎重','和歌山県',[58,62,55,74,53],'試料の小さな違いをスケッチで残す。顕微鏡をのぞくと、何が見えたか聞いてくれる。','試料の端子を観察中'),
    makeMember('kei','山川 拓也','M2','男性','慎重','兵庫県',[99,69,94,77,65],'解析担当の頼れる先輩。図の違和感にはすぐ気づく。','測定データを解析中'),
    makeMember('ritsu','山川 涼介','M2','男性','マイペース','愛知県',[62,100,87,77,69],'NMR担当。周波数を少しずつ変えて、ノイズに埋もれたピークを探すのが好き。','NMRの信号を確認中'),
    makeMember('haru','酒林 俊輔','D1','男性','社交的','韓国',[97,115,84,78,130],'4回生担当のTA。論文の読み方から実験、発表の練習まで、隣に椅子を引いて付き合ってくれる。','低温実験の準備中'),
    makeMember('chihiro','松木 文孝','D3','男性','好奇心旺盛','長野県',[108,130,167,203,147],'博士論文を執筆中。異なる条件で測った図を並べ、次に何を確かめるか一緒に考える。','相図と文献を照合中'),
    makeMember('rin','島川 奏恵','4回生','女性','マイペース','大阪府',[14,9,6,6,7],'机の引き出しにお菓子を常備。測定を何度も繰り返す粘り強さがある。','試料を整理中'),
    makeMember('sora','森田 幹彦','4回生','男性','好奇心旺盛','京都府',[17,7,7,10,6],'考えついたら黒板へ。新しい論文を真っ先に見つけてくる。','文献とグラフを照合中'),
    makeMember('jun','堀 智也','4回生','男性','社交的','福岡県',[15,6,7,6,10],'院試勉強会の発起人。発表練習の聞き手を頼むと喜ぶ。','発表用の図を作成中'),
    makeMember('nagi','湯川 円','4回生・理論','女性','慎重','奈良県',[52,5,10,9,7],'前期合同ゼミで出会う理論の同期。計算用紙を惜しまない。','合同ゼミの式を検算中'),
  ];
  const professor={id:'prof',name:'石川 俊次',year:'教授',personality:'聞き上手',stats:{study:482,exp:459,analysis:513,read:541,talk:505},
    blurb:'研究テーマ選びから卒論まで相談に乗ってくれる先生。学生が考え込んでも、言葉が出てくるまで待ってくれる。'};
  const faculty = [
    {id:'azusa',name:'固体量子',year:'助教',personality:'観察好き',stats:{study:289,exp:337,analysis:311,read:292,talk:271},blurb:'測定室で学生と並んでノートを開く先生。条件を一つずつ変える実験の進め方を教えてくれる。'},
    professor
  ];
  const roster = [...members,...faculty];
  const byId = Object.fromEntries(roster.map(person => [person.id, person]));
  function rankAttr(id,yearOverride) {
    const year = yearOverride ?? byId[id]?.year ?? '';
    const rank = (id==='self' && yearOverride==null) || /^(4回|B4)/.test(year) ? 'undergrad' : year.startsWith('M') ? 'master' :
      year.startsWith('D') ? 'doctor' : year==='ポスドク' ? 'postdoc' : /^(助教|講師|准教授|教授)$/.test(year) ? 'faculty' : '';
    return rank ? ' data-rank="'+rank+'"' : '';
  }
  function speakerName(name,s) {
    // Only older faculty lines need this substitution. Player names are literal.
    if(name===s?.player?.name)return name;
    return name==='指導教員'||name==='教授' ? professor.name : name;
  }
  function speakerId(s,name) {
    if(name===s.player.name)return 'self';
    if(speakerName(name)===professor.name)return professor.id;
    return faculty.find(p=>p.year===name)?.id || roster.find(p=>p.name===name)?.id;
  }
  const neighbors = {京都:['滋賀','大阪','兵庫','奈良'],滋賀:['京都'],大阪:['京都','兵庫','奈良','和歌山'],兵庫:['京都','大阪'],奈良:['京都','大阪','和歌山'],和歌山:['大阪','奈良']};
  const regionalLines = {大阪:'大阪なん？　よく行くのはキタとミナミ、どっち？',京都:'京都なん？　よく乗ってた電車、もしかして一緒かも。',滋賀:'滋賀なん？　自分も。琵琶湖のどっち側？',兵庫:'兵庫出身なん？　兵庫も広いけど、どの辺？',奈良:'奈良なんや。実家に帰るとき、どの電車に乗るん？',和歌山:'和歌山やったん？　地元で好きな場所、どこ？'};
  const localTitle='机を囲んで・地元の話';
  const nearbyChats={
    mio:['滋賀の隣やね。帰りの電車から何が見えたら「もうすぐ家や」って思う？　私は琵琶湖やな。','うちは駅前の商店街の看板です。見えたら、そろそろ降りる支度をします。'],
    kei:['兵庫の隣やったんや。手土産って毎回迷わへん？　日持ちするおいしいもの、何か知ってる？','実家の近くの焼き菓子、おいしくて日持ちもしますよ。地図で見てみます？'],
    rin:['大阪とお隣やん。地元でお好み焼き頼んだら、自分でソース塗る？　うちの近所はハケが置いてあるねん。','うん、ハケで塗るの楽しいよね。奏恵はどのくらい塗る？'],
    sora:['京都のお隣なんや。子どもの頃、遠足で京都来たことある？　地元の子がどこ行ってたか、聞いてみたくて。','うん、京都に来たことあるよ。幹彦の学校はどこに行ってた？'],
    nagi:['奈良も近いね。実家に帰るとき、一駅だけ寄り道するならどこがいいかな。','地図を開こっか。駅から歩いて行けて、ゆっくりできるところがいいね。']
  };
  const cleanOrigin = name => String(name ?? '').replace(/^(日本[／/・ ]?)/,'').replace(/[都道府県]$/,'');
  const workFriend = [
    {id:'ito',stats:{選書力:38,読解力:44,接客力:37},name:'伊藤 灯',gender:'女性',place:'書店',second:'おすすめの本の話で盛り上がった',first:'休憩室で自己紹介をした',
      greeting:'お疲れさま。伊藤です。休憩中？　隣、座ってもいい？',again:'お疲れさま。さっきの棚に、きみが好きそうな本が入ってたよ。'},
    {id:'yu',stats:{接客力:42,調理力:36,観察力:41},name:'森 悠',gender:'男性',place:'喫茶店',second:'シフトのあとで近況を話した',first:'コーヒーを飲みながら自己紹介をした',
      greeting:'森です。今日はお疲れさま！　休憩に一杯いれようか。',again:'今日も忙しかったね。休憩のあいだ、少し話していかない？'},
    {id:'shiori',stats:{学力:55,指導力:38,説明力:42},name:'野々村 栞',gender:'女性',place:'学習塾',meetAtWorkFirst:true,second:'今日の授業でうまくいったことを話し合った',first:'授業のあとで自己紹介をした',
      greeting:'お疲れさま！　数学担当の野々村栞です。大学の授業が終わったら、ここで教えてるの。栞って呼んでね。',again:'今日、式の横に絵を描いてみたら「あ、そういうことか！」って。そっちの授業はどうだった？'},
  ];
  const contacts = [...workFriend, {id:'gaku',stats:{体力:59,観察力:35,行動力:45},name:'水野 岳',gender:'男性',place:'鴨川の河原'}];
  // Rin is already in the cohort. Keep outside encounters, part-time jobs
  // and their achievement independent of the people one can invite.
  const romanceCandidates=[byId.rin,...contacts];
  const romanceThreshold=30;
  const dateThreshold=id=>id==='rin'?81:romanceThreshold;
  const partnerOf=s=>romanceCandidates.find(p=>p.id===(s.m?s.m.partner:s.flags?.partner));
  // Being a classmate is enough to talk, but not to appear in the outing
  // menu or the friends tab. Old meeting flags must not reveal this route.
  function knownContacts(s) {
    const partner=s.m?s.m.partner:s.flags.partner;
    return romanceCandidates.filter(p=>p.id===partner || (p.id!=='rin'&&hasMet(s,p.id)));
  }
  const rinConfession='うち、帰る時間、わざと合わせててん。最初は、帰り道にもうちょっと話したいだけやと思ってたんやけど。……好きやねん。うちと付き合ってくれへん？';
  function hasMet(s,id) {
    return id==='rin'||Boolean(s.flags['met_'+id] || s.flags['asked_'+id] || s.flags.partner===id);
  }
  function canDate(s,id) {
    return romanceCandidates.some(p=>p.id===id)&&hasMet(s,id)&&!s.flags.partner&&!s.m?.partner&&
      !s.flags['asked_'+id]&&s.bonds[id]>=dateThreshold(id);
  }
  // A river encounter can precede a shift together, or be their only meeting place.
  function sharedCafeShift(s){
    const f=s.flags;
    return !!(f.firstMeeting_yu?.place==='喫茶店'||f.lastBreak_yu||f.sharedCafeShift||
      s.m?.timeline?.some(x=>x.id==='life:work:yu'));
  }
  function yuConfession(s){
    if(sharedCafeShift(s))return 'シフト表で君の名前を探すようになって、やっと気づいたんだ。僕、君が好きだ。付き合ってくれる？';
    if(s.flags.firstMeeting_yu?.place==='鴨川の河原')return 'あの河原のベンチ、通るたびに君がいないかなって探してた。……僕、君が好きだ。付き合ってくれる？';
    return 'おいしいコーヒーがいれられると、真っ先に君に飲んでほしくて。僕と付き合ってくれる？';
  }
  const outing = (place,line,result) => ({place,line,result});
  const outings = {
    rin:{
      friends:[
        outing('cafe','ここのプリン、固めやねんて。なあ、スプーン立つか試してみてええ？','奏恵がそっと手を離した。二秒だけ立ったスプーンを、二人で見届けた。'),
        outing('river','あそこのベンチまで、研究の話せんと歩けると思う？','三歩目で「あ、そういえば」と言ってしまった。奏恵に笑われた。'),
        outing('cafe','引き出しのお菓子、いっつも二つずつ買うてるの、気づいてた？','奏恵が袋から小さな飴を二つ出した。よく見ると、片方はいつも選んでいる味だった。')
      ],
      friendSeasons:{
        spring:outing('river','あの飛び石、今日は向こうまで行けそうやな。','川の真ん中で立ち止まって、奏恵と桜の花びらを目で追った。'),
        summer:outing('cafe','かき氷って、最後のひと口がいっちゃん甘いんよね。','奏恵とシロップの色が違う二つの舌を見せ合って笑った。'),
        autumn:outing('river','焼き芋、半分こしよ。熱いうちにな。','湯気を逃がしながら二人で川べりを歩いた。'),
        winter:outing('cafe','今日はぜんざいにしよ。お餅、何個入ってると思う？','奏恵と器をのぞき込んだら、白玉が五つずつ入っていた。'),
        march:outing('river','四月のうちらが今のノート見たら、びっくりするやろな。','奏恵と、この一年でいちばん焦った日の話をした。')
      },
      friendDays:[
        outing('cafe','今週の新作やって。食べたら感想、せーので言おうな。','二人そろって「懐かしい味」。何に似ていたのか、帰り道にも思い出せなかった。'),
        outing('river','今日だけ、ちょっと遠回りせえへん？','橋を一つ過ぎたところで、もう少し先まで行くことにした。')
      ],
      spring:outing('river','今日は時間、合わせんでも一緒に帰れるな。','奏恵の手が触れた。今度はそのまま手をつないで歩いた。'),
      summer:outing('cafe','同じ味、二つ買うてしもた。……半分こする理由、なくなってもうたな。','二人でアイスをひと口ずつ交換した。やっぱり同じ味だった。'),
      autumn:outing('river','寒くなってきたなあ。そっちのポケット、片方空いてる？','片方のポケットに二人分の手を入れたまま、ゆっくり歩いた。'),
      winter:outing('cafe','今日は二人で座れる席、取っといたよ。こっち、おいで。','窓が曇るたび、奏恵が指で二人の似顔絵を描き足した。'),
      march:outing('river','来年の今頃も、ここで待ち合わせしよっか。','奏恵と橋の上で、小指を結んだ。'),
      marchAfter:outing('cafe','こないだの約束、もう来年の手帳に書いたで。','真っ白なページに、一つだけ二人の予定が入っていた。'),
      everyday:[
        outing('river','今日の帰り道、どっちが長いか知ってる？','奏恵と顔を見合わせて、遠いほうの橋を選んだ。'),
        outing('cafe','これ、最後の一個。今日はそっちにあげる。','最後のクッキーを二つに割って、大きいほうを奏恵のお皿に戻した。'),
        outing('river','研究室で目が合うたとき、笑いそうになるの、うちだけ？','実は同じことを考えていた。今度は二人とも笑ってしまった。')
      ]
    },
    ito:{
      friends:[
        outing('shop','好きな本、一冊だけ選んでくれる？　私も一冊選ぶから、あとで交換しよ。','灯が選んだ短編集を借りた。今度会ったら、好きな一編を教え合う約束をした。'),
        outing('river','この前すすめてくれた本、読み終わったよ。あの場面、どう読んだ？','同じ場面なのに、灯と自分では読み方がまるで違った。話しているうちに、もう一度読みたくなった。'),
        outing('cafe','あの短編集、最後の場面だけ読み返してん。灯りを消したの、出ていく人やと思ってたけど……残った人かもしれへん。きみはどう？','同じ一行を指さして、二通りの読み方を小さな読書ノートに並べた。「また意見が分かれたら、ここに書こ」と灯が笑った。'),
      ],
      friendSeasons:{
        spring:outing('river','土手で読んだら、この話の春の匂いって分かるかな。ノート、持ってきたで。','灯は若草、自分は雨上がりの土を思い浮かべた。思い浮かべた匂いを、二人で読書ノートに書き込んだ。'),
        summer:outing('shop','夏やし、怪談でも読まへん？どこでぞっとしたか、あとでページ番号だけ見せ合お。','灯の印は扉が開く前、自分の印は開いたあとだった。ノートに並んだ番号を見て、もう一度、扉が開く場面を読み返した。'),
        autumn:outing('shop','秋の選書フェア、うちらのノートにある短編集も並ぶんよ。この二通りの読み方、そのままお客さんに聞いてみよか。','「最後に部屋にいたのは誰？」と小さなカードに書いた。答えを伏せたまま、灯が短編集の棚に差した。'),
        winter:outing('cafe','手袋のままやとページがめくれへん。温まるまで、一行ずつ交代で読まへん？','灯が声に出すと、目で追っていたときとは違うところで間が空いた。読書ノートを開いて、灯が一息ついたところに鉛筆で印をつけた。'),
        march:outing('shop','春のフェアでこの短編集を並べるんよ。今なら、誰にすすめたい？','灯と一枚ずつ、まだ会ったことのない読者に宛てて推薦文を書いた。短編集の前に二枚のカードが並んだ。')
      },
      friendDays:[
        outing('cafe','今日は題名を隠して読んでみよ。読んだあと、自分やったら何てつける？','ノートを開くと、灯は通りの名前、自分は主人公の口癖を書いていた。どちらを表紙にしたいかで話が弾んだ。'),
        outing('shop','出だしの一行だけで選ぶならどれ？　同じ本を選んだら、じゃんけんで先に読む方を決めよ。','二人とも本棚の端の一冊を取った。じゃんけんに勝った灯に、本と読書ノートを渡した。'),
        outing('river','朗読したら誰のせりふか分かるかな。このページ、地の文を飛ばして交代で読んでみよ。','灯が途中で吹き出した。おじいさんのせりふだと思っていたのは孫の方だった。'),
        outing('cafe','この人、このあとどこへ行くと思う？　本を閉じて、続きの一行を書いてみよ。','灯の続きではバスに間に合い、自分の続きでは乗り遅れた。両方の切符の絵をノートに描いた。')
      ],
      spring:outing('river','桜の花びら、ページの間に入ってた。一枚ずつ、しおりにしよか。','持ってきた文庫には、それぞれ違う形の花びらが挟まった。'),
      summer:outing('shop','雨がやむまで、ここで本でも見てこか。背表紙だけでいちばん涼しそうな本、どれ？','怪談集と雪国の旅行記を選んで、どちらが涼しいか二人で笑った。'),
      autumn:outing('shop','秋の選書フェア、私が書いた紹介文がひとつだけあるよ。どれだと思う？','見覚えのある言い回しが、いつもと同じ灯の声に聞こえた。'),
      winter:outing('cafe','窓際空いてる。手、温まったら、こないだのお話の続き聞かせて。','湯気の向こうで灯が続きを待ってくれた。冷たい指がゆっくり温まった。'),
      march:outing('river','春の本を並べたら、一年前に読んだ本がまた届いてん。今読み返したら、どう思うかな。','二人で最初の一ページを読み返した。去年とは違う一文が心に残った。'),
      marchAfter:outing('cafe','こないだ読み返した本、今度は最後の一行から開いてみたんよ。最初のページ、どう見える？','ラストを知ったあとでは、冒頭の何気ない一言まで別の意味に聞こえた。灯の文庫に二枚目のしおりを挟んだ。'),
      everyday:[
        outing('shop','この本、帯の一行だけ考えてくれへん？　私は結末のこと書きそうになる。','紙片の表と裏に二人の推薦文を書いた。灯がそれを大事そうに財布にしまった。'),
        outing('river','ほら、あの雲。あれに題名をつけるとしたら？　せーので言お。','雲ひとつにも違う名前がついた。次の雲が流れてくるまで、二人で土手に座った。'),
        outing('cafe','聞いて聞いて。今日、あらすじだけで、お客さんが探してる本が分かってん！','お客さんの言葉をまねる灯の顔が、働いているときよりずっと得意そうだった。'),
        outing('cafe','ここから先、二人で一ページずつ交代で読もか。気になるところで止めてええよ。','何度も同じページで手が止まった。しおりを挟むのも忘れて、灯と話し込んだ。'),
      ],
    },
    yu:{
      friends:[
        outing('cafe','ちょうど新しい豆が二種類入ったんだ。飲み比べてみない？','悠が二つのカップを並べてくれた。右のカップを指さすと、悠が豆の名前を教えてくれた。'),
        outing('river','ここから川沿いに帰ると、少し遠回りなんだ。一緒なら、ちょうどよさそう。','シフトの失敗談を交換しながら歩いたら、帰り道があっという間だった。'),
        outing('cafe','前に気に入ってくれた豆でいれたよ。僕、苦いとか酸っぱいとかばっかり書いちゃうんだ。一口目、何を思い出す？','「こんがり焼けたパンの端」と言ったら、悠が豆の袋のラベルに書き写した。次の味見用に、白いラベルを一枚もらった。'),
      ],
      friendSeasons:{
        spring:outing('river','土手のベンチ空いてるよ。新しい豆でいれたコーヒー、水筒に入れてきたんだ。ここで飲んだら、桜の香りがするかも。','ふたに注いで一口飲んだ。今日は味を言葉にする前に、二人で川の風をいっぱい吸い込んだ。'),
        summer:outing('cafe','同じ豆で、急冷と水出しのアイスコーヒーを作ったんだ。どっちがどっちか、ラベルを伏せて当ててみて。','氷を鳴らしながら、二つのカップから一口ずつ飲んだ。答え合わせのあと、悠がラベルに抽出時間も書き足した。'),
        autumn:outing('cafe','焼きりんごに合わせるならどの豆かな。あの「パンの端」と、もう少し軽いのと、二ついれてみたよ。','りんごを食べる前と後で、気に入ったカップが入れ替わった。悠が味見ラベルの端に小さなりんごを描いた。'),
        winter:outing('river','寒いね。ふたを開けた瞬間の匂い、冷めるまで覚えていられるかな。僕、ラベル持ってるよ。','水筒のふたを交代で持った。湯気が消えるころ、悠が「最初の一口は手まで温かかった」と書いた。'),
        march:outing('cafe','新しく入る子にも豆の違いが伝わるようにしたいんだ。僕らの味見ラベル、どれがいちばん分かりやすい？','「こんがり焼けたパンの端」のラベルを見本に貼った。悠が隣に、新人さんが自分の言葉で書ける欄を空けた。')
      },
      friendDays:[
        outing('cafe','今日は僕がお客さん。酸っぱいのはちょっと苦手です、って言ったら、どのラベルの豆をすすめる？','「それならこちらです」と豆を選んで見せると、悠がカウンター越しに拍手してくれた。'),
        outing('shop','コーヒーの写真集、湯気までおいしそう。きみなら、この一杯にどんな味見ラベルをつける？','想像で書いてから撮影地を見た。小さな旅をしたみたいだと悠が笑った。'),
        outing('river','川沿いで飲むのとカウンターで飲むの、同じ豆なのに違う気がするんだ。今日は外の席に一票かな。','橋の下でひと休みした。悠はラベルに味を書くかわりに、ベンチの横を通った犬の絵を描いた。'),
        outing('cafe','最後の一口って、最初と味が変わるね。ラベルの表と裏、一口目と最後で書き分けてみようか。','表には香ばしい匂い、裏には舌に残った甘さを書いた。悠が読み比べながら残りを飲み干した。')
      ],
      spring:outing('cafe','桜の時期だけのメニューができたよ。一口目、どんな味がする？','「甘い！　あ、あとから桜の香りがする」と言うと、悠は満足そうにうなずいた。'),
      summer:outing('river','今日は水出しを持ってきたよ。橋の下に日陰があるから、そこで飲もう。','橋の下を通る風を感じながら、悠が冷やしておいたコーヒーを分け合った。'),
      autumn:outing('river','あの焼き芋屋さん、まだいるかな。半分こなら、晩ごはんまでにお腹も空くよ。','河原で焼き芋を二つに割った。湯気がふわっと立ちのぼった。'),
      winter:outing('cafe','ここの席、いちばん暖かいんだ。はい、これ。カップで手を温めて。','両手でカップを包んだ。悠が窓の外の小さな雪を指さした。'),
      march:outing('cafe','春のメニュー、一緒に考えてほしいな。去年と同じ味もひとつだけ残したいんだ。','いつもの一杯を春のメニューに残した。名前は二人で決めた。'),
      marchAfter:outing('cafe','この前二人で名前をつけた一杯、さっき初めて注文が入ったよ。','お客さんがメニューを指さすたびに、悠とこっそり目を合わせた。'),
      everyday:[
        outing('cafe','ミルクの模様、何に見える？　猫のつもりだったんだけど。','耳の片方が消えかけた猫を、飲んでしまう前に二人で写真に撮った。'),
        outing('river','ここ、声がよく響くんだ。向こう岸の鳥がびっくりしないくらいで、呼んでみて。','川の音に負けそうな声で名前を呼び合った。返事だけははっきり聞こえた。'),
        outing('shop','お店に置く雑誌、一緒に選んでくれる？　きみが手を伸ばす棚、見てみたい。','二人で選んだ旅の雑誌に、いつか行きたい店をひとつ見つけた。'),
        outing('cafe','コーヒーをいれる音だけで、あとどのくらいか分かるかな？　目、閉じてみて。','最後の一滴だと思って目を開けたら、悠がもうカップを差し出していた。'),
      ],
    },
    shiori:{
      friends:[
        outing('cafe','この紙ナプキン、正方形だ。折るだけで真ん中に星ができるの、知ってる？','折り目に沿って星が浮かんだ。次は自分が手を動かして、栞にもう一つ作った。'),
        outing('river','塾の近道、こっち。……あ、カモが寝てる。ここで見てたら、近道した意味なくなっちゃうね。','二人で手すりにもたれた。カモが顔を上げるまで待ってから、ゆっくり歩いた。'),
        outing('cafe','こないだの紙の星、教室でもやってみたよ。「カモも折れる？」って聞かれて困っちゃった。あの河原の子に似せてみない？','星とカモの折り方を一枚の紙に描いた。栞が「生徒に渡す前に、次の問題も試してみて」とその紙を二つに折った。'),
      ],
      friendSeasons:{
        spring:outing('river','この花、花びらが五枚あるね。折り紙の星と同じ形、道を歩きながらあと一つ見つかるかな？','欄干の飾りに小さな星を見つけた。栞の出題用の紙に、正解の場所を内緒で描いた。'),
        summer:outing('cafe','夏期講習の一問、解いてみて。折った紙を一回だけ切って開くと、どんな形の花火が上がるでしょう？','予想を描いてから紙を開いた。星形の穴から栞の顔がのぞいて、二人とも笑った。'),
        autumn:outing('river','今日の問題は落ち葉です。葉っぱを半分に折ったら、ぎざぎざまでぴったり重なると思う？','重ならなかった端をなぞった。栞が「ここは本物を見ないと分からないね」と葉の絵を問題用紙に足した。'),
        winter:outing('cafe','紙で雪の結晶を作りたいのに、何回折っても四角っぽいの。生徒に出す前に一緒に考えて。','角度を三等分するように折り直した。紙を開いたら六本の枝が伸びて、栞が窓にかざした。'),
        march:outing('cafe','春から塾に来る子向けに、一枚目の問題を選んでるの。星とカモなら、どっちから折ってみたい？','星を表に、カモを裏に印刷することにした。答えの横に、困ったら先生に聞いてね、と二人で書き添えた。')
      },
      friendDays:[
        outing('river','今日は私が解く番にして。ここの飛び石で、小学生に出せそうな問題、ひとつ作ってみて。','片足で二つ進んで一つ戻る。栞が指で石をたどりながら、問題の続きをせがんだ。'),
        outing('cafe','折り方の図、文字を手で隠しても分かる？　迷ったところで手を止めてほしいの。','矢印が一本、紙の下に隠れていた。栞が点線に直すと、次は最後までカモを折れた。'),
        outing('shop','算数の本、答えのページが面白いんだ。ほら、違う折り方で同じ形を作った子がいる。','二人で別々の手順をたどった。できあがった紙を重ねると角がぴたりと合った。'),
        outing('cafe','今日の問題、私もまだ一つしか解き方を思いつかないの。この四角、別の切り方で半分にできる？','対角線のほかに、真ん中を通るぎざぎざの線を描いた。切り分けた二枚が重なると栞が目を丸くした。')
      ],
      spring:outing('river','桜の花びら、五枚ついたまま落ちてた。ほら、手を出して。','栞がそっと手のひらに花を移した。風が来る前に、二人で一枚写真を撮った。'),
      summer:outing('cafe','かき氷、半分こしよ。レモンといちご、真ん中で混ぜたら何味になるかな。','端から食べ進んで、溶けかけた真ん中にせーのでスプーンを入れた。'),
      autumn:outing('river','落ち葉を踏む音、ここだけ違うよ。ちょっと歩いてみて。','足音をそろえて並木を抜けた。栞が楽しそうに引き返して、もう一度同じところを踏んだ。'),
      winter:outing('cafe','手、冷たそう。焼きたてのたい焼き、どっちから食べる派？','頭から派としっぽから派だった。半分に割ると、二人ともちょうど好きな方をもらえた。'),
      march:outing('river','初めて塾で挨拶したとき、覚えてる？　実は私も、最初になんて声かけようか迷ってた。','あの日お互いに考えていたことを、初めて答え合わせした。'),
      marchAfter:outing('cafe','この前、初めて挨拶した日の話をしたでしょ。あのとき渡しそびれた問題、解いてみる？','問題用紙の隅に小さく「今度、一緒に帰ろう」と書いてあった。答えの欄に「今日も一緒に帰ろう」と書いた。'),
      everyday:[
        outing('shop','次の休みに何作ろう。二人ともまだ食べたことない料理、この本から探してみない？','二人同時に指さしたのは、同じ料理だった。買い出しの分担を決めて、材料をメモした。'),
        outing('river','今日はこっちの岸を歩こ。いつも向こうから見てるベンチ、座ってみたくて。','川越しに見慣れた帰り道を眺めた。栞が隣で足を伸ばした。'),
        outing('cafe','紙と鉛筆、一本ずつあるよ。交代で線を一本ずつ描いたら、何ができるかな？','栞は家を描いていたつもりだったらしい。屋根にタイヤを描き足すと、二人で笑ってしまった。'),
      ],
    },
    gaku:{
      friends:[
        outing('river','ほら、あの飛び石の端。じっと待ってると、サギが片脚を下ろすんだ。','岳の隣でしゃがんで待った。鳥が動いた瞬間、二人して「あっ」と声が出た。'),
        outing('cafe','この前の写真、現像できたよ。同じ橋なのに、朝と夕方でこんなに違うんだ。','テーブルに小さな写真を並べた。好きな一枚を指すと、岳がその裏に日付を書いてくれた。'),
        outing('river','日付を書いた橋の写真、ここから撮ったんだ。今日はきみが立つ場所を決めてみて。同じ橋に見えるかな。','飛び石の高さまでしゃがんでシャッターを切った。岳が撮った写真と今日の一枚を並べて、小さなアルバムを作ることにした。'),
      ],
      friendSeasons:{
        spring:outing('river','アルバムの橋、欄干のすき間をよく見て。今日はそこが桜色なんだ。','手前の欄干をあえて残した。いつもの橋の向こうにだけ、桜が細長く写った。'),
        summer:outing('river','今日は夕立のあとが撮りどきだよ。前と同じ橋が、道の水たまりにも一つできてる。','靴先が入らないように二人で一歩下がった。逆さに写った橋の写真を、どっち向きにアルバムに入れるかでひとしきり悩んだ。'),
        autumn:outing('river','今日は水面が葉っぱで隠れそうだ。あのアルバム、橋の写真で赤いページが作れるね。','流れる葉が橋の影を抜けるのを待った。岳が現像用のメモに「ここだけ赤」と書き留めた。'),
        winter:outing('cafe','寒いから、今日は窓越しに橋を撮ろう。アルバムで見たら、どっちが窓の外か分かるかな。','外の橋に喫茶店の明かりが重なった。岳がガラスの反射を消さずに一枚残した。'),
        march:outing('cafe','橋のアルバム、表紙がまだ白いんだ。どの写真なら、中を開いてみたくなる？','二人であの飛び石からの一枚を表紙にした。次を撮りに行けるように、最後のポケットは空けておいた。')
      },
      friendDays:[
        outing('river','今日は橋を写さないで、ここがどこか当てられる写真を撮ってみよう。アルバムに一枚だけ、なぞなぞを入れようよ。','飛び石に落ちる欄干の影を撮った。岳が一目で答えを当てて、もう一問とカメラを返した。'),
        outing('cafe','写真の順番、入れ替えてみて。一日が始まるようにも、終わるようにも見えるんだ。','暗い方を最後に置いたら、橋の明かりが帰り道を照らしているように見えた。'),
        outing('river','今日は数えてから撮ってみよう。橋の上、十秒のあいだに自転車が何台通ると思う？','二人が待ち構えた十秒間だけ、だれも通らなかった。空っぽの橋もいいね、と岳が一枚撮った。'),
        outing('cafe','この二枚、同じところで撮ったのに片方が狭く見えるね。紙の枠を動かして比べてみよう。','余白を少し隠すだけで橋がぐっと近づいた。選んだ枠を写真の横に挟んだ。')
      ],
      spring:outing('river','あ、桜が川を流れてきた。カメラしまおうかな。橋の向こうまで一緒に追いかけよう。','花びらを見失うまで川沿いを歩いた。岳のカメラは最後まで肩にかかったままだった。'),
      summer:outing('river','橋の下、風があるよ。ラムネ飲む？　瓶のビー玉越しに見ると川が逆さなんだ。','空になった瓶を二人でのぞいた。逆さの橋を渡っていく自転車が見えた。'),
      autumn:outing('river','同じ場所から一枚ずつ撮ってみよう。何を撮るかは、あとで見せ合ってのお楽しみ。','岳は色づいた木を、自分は足元の落ち葉を撮った。二枚並べると、ちょうど一枚の景色になった。'),
      winter:outing('cafe','写真に題をつけてるんだけど、この一枚だけ浮かばなくて。きみなら何てつける？','提案した題を口に出してみて、岳はうなずいた。写真の下に鉛筆で二人の名前を書いた。'),
      march:outing('river','去年の春もここで撮ったんだ。今年の一枚には、僕らも写ってみようか。','タイマーを押した岳が駆け戻ってきた。少しぶれたけど、二人とも笑っていた。'),
      marchAfter:outing('cafe','この前の写真、二枚焼いてきたよ。ちょっとぶれてるけど、僕はこれが好きだな。','岳と一枚ずつ写真を分けた。裏には撮った日と、二人が笑っていた理由を書いた。'),
      everyday:[
        outing('river','今日はカメラを持ってこなかったんだ。写真に残したくなるもの、一つずつ覚えて帰ろう。','帰り道で答え合わせをした。二人とも、犬が飛び石を渡りそびれた瞬間を覚えていた。'),
        outing('cafe','窓際、きれいな影が落ちてる。こっちに手を出してみて。','カップの隣に影絵の鳥が二羽並んだ。岳がまじめな顔で鳴きまねをした。'),
        outing('river','あのサギ、どっちに飛ぶと思う？　せーので指さそう。','二人が正反対を指さす中、サギはゆっくりこちらに歩いてきた。岳がカメラを下ろして笑った。'),
      ],
    }
  };
  function outingSeason(week) {
    if(week<9)return 'spring';
    if(week<23)return 'summer';
    if(week<35)return 'autumn';
    return week<48?'winter':'march';
  }
  function outingScene(s,who,id=s.pending?.id) {
    const previous=s.pending?.outing;
    if(previous?.who===who)return previous.scene;
    if(id==='campus:meet:'+who+':rehearsal')return {
      place:'river',line:'あのベンチ、空いてるよ。卒論発表の練習、あそこでしようか。'+rehearsalInvitation(s,who),
      reply:rehearsalReply(s,who)
    };
    const set=outings[who];
    const visits=s.flags['outings_'+who] || {};
    const season=outingSeason(s.week);
    if(s.flags.partner!==who){
      const count=visits.friends||0;
      if(count===1&&who==='yu'&&!sharedCafeShift(s))return {...set.friends[1],result:'悠と好きな店を教え合いながら歩いたら、帰り道があっという間だった。'};
      if(count<2)return set.friends[count];
      // Older saves may have repeated the first two outings. Introduce the keepsake once.
      if(visits.friendDay===undefined)return set.friends[2];
      if(visits.friendSeason!==season)return set.friendSeasons[season];
      return set.friendDays[visits.friendDay%set.friendDays.length];
    }
    const sameSeason=visits.season===season?visits.inSeason:0;
    if(!sameSeason)return set[season];
    if(season==='march' && sameSeason===1)return set.marchAfter;
    return set.everyday[(visits.everyday||0)%set.everyday.length];
  }
  function rememberOuting(s,who,scene) {
    if(s.pending)s.pending.outing={who,scene};
    const visits=s.flags['outings_'+who] ||= {};
    visits.last={week:s.week,place:scene.place,result:scene.result};
    const season=outingSeason(s.week);
    if(s.flags.partner!==who){
      visits.friends=(visits.friends||0)+1;
      if(visits.friends>2){
        if(visits.friendDay===undefined)visits.friendDay=0;
        else if(visits.friendSeason!==season)visits.friendSeason=season;
        else visits.friendDay++;
      }
      return;
    }
    visits.inSeason=(visits.season===season?visits.inSeason:0)+1;
    visits.season=season;
    if(outings[who].everyday.includes(scene))visits.everyday=(visits.everyday||0)+1;
  }
  function partnerFarewell(s) {
    const who=s.flags.partner;
    if(!outings[who])return null;
    const ito=who==='ito', name=actorName(s,who), graduated=Boolean(s.flags.delivered);
    const practice=s.flags.partnerRehearsal==='practiced';
    const stays=s.route==='home'||s.route==='feb';
    let line;
    if(who==='rin')line=!graduated?'今日は一緒に帰ろ。続きのことは、またゆっくり考えよ。':
      s.route==='home'?'四月からも同じ大部屋やね。机、隣やったらええなあ。':
      stays?'四月からは、ここの橋で待ち合わせやね。たまには、そっちの研究室の話も聞かせてな。':
      '春から帰る時間が違っても、会う日くらいは今までみたいに、ゆっくり歩こな。';
    else if(who==='shiori')line=!graduated?'ここに座ろっか。話したくなるまで、一緒に川を見てよう。':
      stays?'卒業おめでとう！　私ね、春からもこうして一緒に帰れるの、すごくうれしい。':
      s.route?'卒業おめでとう！　今度の大学の近くで、お気に入りの場所を見つけたら教えて。休みの日に一緒に行こうね。':
      '卒業おめでとう！　初めて塾から一緒に帰った日、覚えてる？　今日もあの道、二人で歩こう。';
    else if(who==='gaku')line=!graduated?'今日はゆっくり帰ろうか。河原で一息ついてから、この先の話を聞かせて。':
      stays?'卒業おめでとう。来年もこの橋で一枚撮ろうよ。今度はタイマーで、二人でさ。':
      s.route?'卒業おめでとう。新しい大学で好きな景色を見つけたら教えて。次はそこにカメラを持っていくよ。':
      '卒業おめでとう。今まで撮った写真、持ってきたよ。これからも二人で撮ったのを足していこう。';
    else if(!graduated)line=ito?'今日はここでひと息つこか。卒論の続き、書けたらまた読ませてな。':
      '今日は席を二つ空けてあるよ。これからのこと、話したくなったらちゃんと聞くから。';
    else if(stays)line=ito?'卒業おめでとう。春からも本屋のぞきに来てな。おもしろそうな本、もう見つけてあるんよ。':
      '卒業おめでとう！　春からも、研究の帰りに顔見せてよ。ほら、いつもの席、空いてるよ。';
    else if(s.route)line=ito?'卒業おめでとう。今度の大学のそばに本屋さんがあったら、連れてってな。一緒に棚をのぞきたいわ。':
      '卒業おめでとう！　新しい大学の近くでも、二人の行きつけの喫茶店を探そうよ。';
    else line=ito?'卒業おめでとう。この先どんな毎日になっても、ええ本見つけたら、また貸しっこしよ。':
      '卒業おめでとう！　次に会うときも飲み物は任せて。きみの新しい話が聞きたいな。';
    const memory=practice?'あれだけ練習に付き合ったから、発表の出だし、今でも言えるよ。':'';
    return {who,name,place:who==='yu'?'cafe':'river',location:who==='yu'?(sharedCafeShift(s)?'バイト先の喫茶店':'悠のいる喫茶店'):'帰り道・鴨川の河原',title:graduated?'卒業式のあと、二人で':'年度末、二人で',line:memory+line};
  }
  function graduationFarewells(s,week){
    if(week!==WeekEvents.weeks.graduation || !s.flags.delivered)return [];
    // Preserve roster order on a tie, so reopening the scene never changes the speaker.
    const senior=members.filter(isSenior).sort((a,b)=>(s.bonds[b.id]||0)-(s.bonds[a.id]||0))[0];
    const line={
      mio:s.flags.mentor_mio?'あの測定席、最初は座るだけで緊張してたやろ。今はもう、きみのほうが画面をのぞき込むの早いもんな。卒業おめでとう！':
        !s.research.raw.some(r=>r.yLabel==='規格化抵抗'&&!r.noTransition)?'初めて自分のデータが出たときのこと、覚えてる？　あのときの図、ずっと大事にしいや。卒業おめでとう！':
        '初めて抵抗がすとんと落ちたとき、みんなで画面に顔近づけてたなあ。もう一年か。卒業おめでとう！',
      tsumugi:'今日の大部屋、ノートに描いてみたんだ。ほら、この椅子がきみの席。卒業のお祝いに、このページをどうぞ。',
      kei:s.flags.mentor_kei?'並べたグラフの違いを、きみが指でなぞって教えてくれた日、覚えてる？　あのとき、もう立派な研究仲間やなって思ったよ。':
        '卒業おめでとう。研究ノートはとっときや。何年かして開くと、当時の自分がちゃんと考えた跡が見えて、おもろいで。',
      ritsu:s.research.topic==='nmr' && s.research.raw.length?'卒業おめでとう。どれだけ実験しても、最初に信号が見えたときのことって忘れへんよな。きみはどの測定が一番うれしかった？':
        '卒業おめでとう！　ほら、今日はもう時計見んでええよ。実験の時間を気にせず、ゆっくりしゃべろ。',
      haru:s.flags.taPresented?'7月の論文紹介、覚えてる？　あのとき、きみが自分の言葉で質問に答えてるのを見て、僕もようやく肩の力が抜けたんよ。卒業おめでとう！':'卒業おめでとう。あのな、誰かの発表を聞いてて「あ、伝わった」って思う瞬間、こっちもうれしいんよ。きみの発表でもそうやった。',
      chihiro:'実はね、きみの図を見て、僕も博士論文の図を一枚描き直したんだ。いい刺激になったよ。卒業おめでとう。'
    }[senior.id];
    const scene=(key,actor,title,location,text)=>({type:'fixed',key,week,title,actor,place:'room',location,text,pose:'joy',
      choices:[{id:'continue',label:'次へ'}]});
    const turtle=s.flags.fermiBites?'今日は指を出さずに、ここから手を振っとこ。フェルミ、あのときはびっくりしたけど、会いに来るのが毎回楽しみやったよ。':
      Number.isInteger(s.flags.fermiWeek)?'フェルミ、今日も日なたぼっこか。実験の合間にここに来ると、ほっとしたなあ。ありがとね。':
        'あ、水槽に「フェルミ」って名札がついてる。最後にこっち向いてくれた！　元気でな、フェルミ。';
    return [
      scene('seniorFarewell',senior.id,'卒業式のあと、'+familiarName(senior.id)+'と','研究室の大部屋',line),
      scene('fermiFarewell','self','フェルミにもごあいさつ','学生部屋・窓辺の水槽',turtle)
    ];
  }
  const visits = {
    mio:['lab','ちょうどこれからやで。こっちに来たら、画面が見やすいよ。','温度を変えながら、抵抗の値がどう動くかを見た'],
    tsumugi:['lab','ここ、試料の銀色の点が四つ見える？　どの端子につないだか、忘れんうちに描いておくんよ。','試料の端子を見ながら、配線の図を描いた'],
    kei:['room','グラフを重ねているところ。どこが違うか、一緒に見てみよか。','二つのグラフを重ね、違いを探した'],
    ritsu:['lab','今の周波数やと信号はこのくらい。少しずらすと、山のてっぺんが見えてくるよ。','周波数を変えながらNMRの信号を探した'],
    haru:['lab','測定の前に、温度の記録から見てみよか。ここに座ったら画面がよく見えるで。','測定前の温度の記録を確認した'],
    chihiro:['room','別の日に測った点も同じ線にのるかな。ここの三点、ノートと一緒に確かめてくれる？','相図の三つの点を測定記録と照らし合わせた']
  };
  const visitFollowUps={
    mio:[
      ['今日はこっち座ってみる？　抵抗が下がり始めたら教えてな。','測定席に座り、抵抗が下がり始める温度を読み取った'],
      ['お、ちょうどええとこに来た。前と比べて、抵抗の落ち方どう？','前回の記録を開き、抵抗が下がる様子を見比べた']
    ],
    tsumugi:[
      ['この向きで試料を描いたら、右上の端子はどれになる？','配線図と実物を見比べ、端子の位置を確かめた'],
      ['試料を裏返すと、どっちが右か分からんようになるんよ。図にも目印つけとこ。','試料の向きが分かるように配線図に目印を描き込んだ']
    ],
    kei:[
      ['この二つ、重ねてみてくれる？　低温のとこがちょっと気になってて。','低温のところで二つのグラフがどう違うか調べた'],
      ['ぱっと見は一緒やろ？　横軸をぐっと広げてみよか。','横軸を拡大して、重なって見えた部分を確かめた']
    ],
    ritsu:[
      ['前に信号が見えたあたりから探してみよう。今度はどっちにずらしてみる？','前回の周波数を手がかりに、NMRの信号を探した'],
      ['今、山を通り過ぎたかも。ちょっと戻してみてくれる？','周波数を少し戻して、信号が最も強くなるところを探った']
    ],
    haru:[
      ['まだちょっと温度が動いてるなあ。どのくらいで落ち着くか、前の記録見てみよか。','温度が落ち着くまでの時間を記録から調べた'],
      ['そろそろ測れそう？　直近の温度、ちょっと読み上げてみて。','測定を始める前に、温度のふらつきを確認した']
    ],
    chihiro:[
      ['この三点だけ、少し離れてるんだ。測った日が同じかどうか、見てくれる？','相図から気になる三点を拾い、測った日を調べた'],
      ['この三つ、相図に書き込む前に、ノートと読み合わせしようか。','測定ノートを読み合わせ、相図に三点を書き込んだ']
    ]
  };
  function visitDialogue(s,who,week=s.week){
    const title=byId[who].name+'を訪ねる';
    const count=(s.history||[]).filter(h=>h.title===title && h.week<week).length;
    if(!count)return visits[who];
    const choices=visitFollowUps[who];
    return [visits[who][0],...choices[(count-1)%choices.length]];
  }
  const snackEnergy = 12;
  const snack = (id,name) => ({id,name,energy:snackEnergy,desc:'体力（使用時） +'+snackEnergy,passive:false});
  const partnerSweets = {
    rin:['奏恵の半分こクッキー','奏恵のしましまチョコ'],
    ito:['本仕立てのクッキー','本仕立てのチョコ'],
    yu:['喫茶店の手焼きクッキー','コーヒー豆のチョコ'],
    shiori:['流れ星のクッキー','三角のチョコ'],
    gaku:['鴨川の思い出クッキー','鴨川のサギのチョコ']
  };
  function partnerSnack(id,from,name) {
    const energy=snackEnergy*2;
    return {id:id+'-'+from,name,energy,passive:false,
      desc:familiarName(from)+'からの贈り物。体力 ＋'+energy};
  }
  const stores = [
    {id:'bookstore',name:'本屋',place:'shop',selection:'参考書・演習書・文具・おやつ'},
    {id:'general',name:'雑貨屋',place:'general',selection:'実験グッズ・生活用品・文具・おやつ'}
  ];
  const managers = [
    {id:'bookManager',name:'書店の店長'},
    {id:'generalManager',name:'雑貨屋の店主',hair:'ボブ',color:'黒',outfit:'エプロン',glasses:'赤縁',gender:'女性'},
    {id:'cafeManager',name:'喫茶店の店長'},
    {id:'tutorManager',name:'学習塾の教室長'}
  ];
  const workplaces = {
    ito:{
      place:'shop',location:'アルバイト先の書店',manager:'bookManager',coupon:'book-coupon',
      solo:'今日は新刊の棚を整えてから、レジに入ろう。',together:'新刊が届いたよ。私が箱を開けるから、一緒に棚に並べようか。',
      bonus:'新刊の売り場、閉店までにきれいに整ったね。今週はボーナスを500円つけるよ。',
      perkTitle:'書店のスタッフ割引',perkLine:'次に読みたい本、もう見つかった？　うちで使える本の割引券、一枚どうぞ。'
    },
    yu:{
      place:'cafe',location:'アルバイト先の喫茶店',manager:'cafeManager',coupon:'goods-coupon',
      solo:'今日のシフトは喫茶店。黒板のおすすめを確認して、カウンターに入ろう。',together:'今日のおすすめは深煎りだよ。僕が豆を挽くから、カップを並べてもらえる？',
      bonus:'お昼の混雑、よく乗り切ってくれたね。今週はボーナスで500円上乗せしておくよ。',
      perkTitle:'商店街の雑貨屋から',perkLine:'お向かいの雑貨屋さんが、うちのスタッフに割引券をくれたんだ。きみも一枚持っていって。'
    },
    shiori:{
      place:'classroom',location:'学習塾の教室',manager:'tutorManager',
      solo:'今日は高校生に数学を教える日。まず例題を板書して、どこで手が止まるか見てみよう。',together:'そっちのクラスも二次関数？　私がグラフのプリントを持ってくるね。',
      bonus:'振り替えで来た子の質問にも答えてくれて、助かったよ。今週はボーナスを500円つけておいたよ。',
      perkTitle:'授業のあとの黒板',perkLine:'今日の二次関数、どうして平方完成するのか、もう一度説明してくれる？　私が生徒役ね。'
    }
  };
  const startingPay=2500, jobBonus=500, payStep=1000, raiseChance=.10;
  // Per workplace, carried by the same student through B4, M and D.
  const weeklyPay=(s,id)=>startingPay+payStep*(s.flags.payroll?.raises[id]??0);
  function workShift(s,id,roll){
    const base=weeklyPay(s,id);
    const bonus=roll(s)<jobBonusChance(s.energy)?jobBonus:0;
    const perk=roll(s)<.2;
    // This week's rate is fixed before the manager announces a raise.
    // Keep promotions independent of encounters, experiments and academic events.
    const payroll=s.flags.payroll??={seed:(s.seed^0x529c37ad)>>>0,raises:{}};
    let raise='';
    if(roll(payroll)<raiseChance){
      payroll.raises[id]=(payroll.raises[id]??0)+1;
      const praise={
        ito:'さっきのお客さん、探してた本が見つかって喜んではったよ。',
        yu:'注文が重なっても、ちゃんと客席まで見てくれてたね。',
        shiori:'さっきの子、帰りに「今日、初めて自分で解けた」って言ってたよ。'
      };
      raise=praise[id]+'　次のシフトから、週給を'+payStep.toLocaleString('ja-JP')+'円上げて'+weeklyPay(s,id).toLocaleString('ja-JP')+'円にするよ。';
    }
    return {base,bonus,perk,raise};
  }
  const jobBonusChance=energy=>.20*Math.min(1,energy/30);
  const shopGoods = [
    {id:'notes',name:'院試の要点ノート',price:1600,book:true,desc:'学力（使用時） +3～+5',passive:false,useStats:{study:[3,5]}},
    {...snack('snack','研究室のおやつ'),price:400,shared:true},
    {id:'kit',name:'実験工作キット',price:3200,gear:true,desc:'実験力（実験時） +1',passive:true},
    {id:'practice',name:'物理の演習問題集',price:2700,book:true,desc:'学力（院試勉強・ゼミ準備時） +1',passive:true},
    {id:'graphbook',name:'グラフ解析の実践書',price:2900,book:true,desc:'解析力（解析時） +1',passive:true},
    {id:'workshop',name:'実験工作の練習セット',price:1500,gear:true,desc:'実験力（使用時） +2～+4',passive:false,useStats:{exp:[2,4]}},
    {id:'error-drill',name:'誤差解析の演習ドリル',price:1700,book:true,desc:'解析力（使用時） +2～+4',useStats:{analysis:[2,4]}},
    {id:'oral-drill',name:'口頭試問の一問一答',price:1400,book:true,desc:'学力 +2・発表力 +1（使用時）',useStats:{study:[2,2],talk:[1,1]}},
    {id:'slides-guide',name:'研究発表の組み立て方',price:2600,book:true,desc:'発表力（発表資料の作成・改善時） +1',passive:true},
    {id:'tweezers',name:'試料用の先細ピンセット',price:1900,gear:true,desc:'測定準備・別試料の測定で体力消費 −2',passive:true},
    {id:'sleep-mask',name:'お昼寝アイマスク',price:1800,gear:true,desc:'家で休むと体力回復量 +5',passive:true},
    {id:'graph-pad',name:'方眼メモパッド',price:850,shared:true,desc:'解析力 +1・発表力 +1（使用時）',useStats:{analysis:[1,1],talk:[1,1]}},
  ];
  function stockedAt(store,item) {
    if(item?.price===undefined || !stores.some(s=>s.id===store))return false;
    return item.shared===true || (store==='bookstore' ? item.book===true : item.gear===true);
  }
  const items = [
    ...shopGoods,
    {id:'book-coupon',name:'本の割引券',coupon:true,desc:'本屋で本を買うと、会計時に1枚使って20%引き。特売日には特売価格からさらに割引。'},
    {id:'goods-coupon',name:'雑貨の割引券',coupon:true,desc:'雑貨屋で実験グッズや生活用品を買うと、会計時に1枚使って20%引き。特売日には特売価格からさらに割引。'},
    snack('anniversary-cookie','創立記念クッキー'),
    snack('festival-treat','屋台のおやつ'),
    snack('christmas-cookie','クリスマスクッキー'),
    snack('valentine-chocolate','バレンタインチョコレート'),
    ...Object.entries(partnerSweets).flatMap(([from,[cookie,chocolate]])=>[
      partnerSnack('christmas-cookie',from,cookie),partnerSnack('valentine-chocolate',from,chocolate)
    ]),
  ];
  const goodsById = Object.fromEntries(items.map(item => [item.id, item]));
  // All stores use the same zero-based 52-week academic calendar.
  const promotions = [
    {id:'bookstore',name:'本屋',label:'本の特売',weeks:[5,20,32,41]},     // 5/2, 8/3, 11/2, 1/2
    {id:'general',name:'雑貨屋',label:'雑貨屋の特売',weeks:[2,15,29,36]}, // 4/3, 7/3, 10/3, 12/2
    {id:'instruments',name:'実験装置販売店',label:'実験装置販売店の特売',weeks:[43],doctoral:true} // 1/4
  ];
  const saleWeeks=promotions[0].weeks;
  const sale=week=>saleWeeks.includes(week);
  function saleAt(week,doctoral=false){
    return promotions.find(p=>(!p.doctoral||doctoral)&&p.weeks.includes(week));
  }
  const currentSale=s=>s.m?saleAt((s.m.w-1)%52,!!s.m.doc):saleAt(s.week);
  const readyIndex = (s,id,now=s.week) => s.items.findIndex(item => item.id===id && (item.available??0)<=now);
  // Identify the product, not its shelf. Snacks, shared stationery and
  // flea-market offers stay at their own price and never consume coupons.
  function shopQuote(s,item,now=s.week) {
    const store=item.book||item.store==='book'?'bookstore':item.gear?'general':item.store;
    const discounted=!!store&&currentSale(s)?.id===store;
    const couponId=store==='bookstore'?'book-coupon':store==='general'?'goods-coupon':null;
    const couponIndex=couponId?readyIndex(s,couponId,now):-1;
    const total=Math.round(item.price*(discounted?75:100)*(couponIndex>=0?80:100)/10000);
    return {discounted,couponId,couponIndex,total};
  }
  function quote(s,id) {
    const item=goodsById[id];
    if(item?.price===undefined)return null;
    const {discounted,couponId,couponIndex,total}=shopQuote(s,item);
    const discounts=[];
    if(discounted)discounts.push('特売25%引き');
    if(couponIndex>=0)discounts.push(goodsById[couponId].name+'1枚で'+(discounted?'さらに':'')+'20%引き');
    return {total,discounts,couponIndex};
  }
  const price = (s,id) => quote(s,id)?.total??null;
  const has = (s,id) => readyIndex(s,id)>=0;
  const hasAny = (s,id) => s.items.some(item => item.id===id);
  const lecture = w => w===14 || w===33;
  function isSenior(member){return member.year[0] === 'M' || member.year[0] === 'D';}
  const classmates=members.filter(person=>person.year==='4回生');
  const seniorPairs=[['mio','tsumugi'],['kei','ritsu'],['haru','chihiro']];
  const receivesPastExam=s=>!s.flags.pastExam && s.week>=9 && s.week<=21;
  // Tracks are split at October. Profiles are derived from the save, never
  // written back to the shared roster (three slots and the October trial coexist).
  // April centre and spread per skill. A person's position on the scale
  // stays fixed, so strengths and weaknesses diverge smoothly with seniority.
  const bands={
    M1:[60,8],M2:[80,13],D1:[100,18],D2:[125,25],D3:[150,32],
    ポスドク:[200,21],助教:[300,25],准教授:[400,32],教授:[500,40]
  };
  const nextRank={M1:'M2',M2:'D1',D1:'D2',D2:'D3'};
  const level=(rank,aptitude)=>Math.round(bands[rank][0]+bands[rank][1]*aptitude);
  const position=(rank,n)=>(n-bands[rank][0])/bands[rank][1];
  function annual(rank,aptitude){
    if(rank==='D3')return Math.round(25+4*aptitude);
    return level(nextRank[rank],aptitude)-level(rank,aptitude);
  }
  const career={level,position,annual};
  const growthTracks={
    // Order: academic, experiment, analysis, reading, presentation.
    // Before October, undergraduates spend most of their time on the exam.
    rin:    [[30,5,3,4,4],[4,27,20,13,15]],
    sora:   [[29,4,5,7,3],[4,19,24,16,14]],
    jun:    [[31,5,4,4,6],[4,21,19,13,21]],
    nagi:   [[14,1,9,8,4],[7,2,26,19,15]],
    azusa:  [[1,3,2,1,2],[1,2,2,2,2]],
    prof:   [[1,1,1,2,1],[1,1,2,1,2]],
    ito:    [[6,7,5],[7,6,6]],
    yu:     [[7,6,6],[5,7,8]],
    shiori: [[5,6,7],[6,8,8]],
    gaku:   [[6,6,5],[8,5,7]]
  };
  // Each entry follows the person's own work through spring, exam season,
  // September, the first measurements, the winter talks, and the end of term.
  const updates={
    rin:['合同ゼミの演習を解き直している','同期と過去問の答え合わせ','実験ノートを用意した','同じ試料をもう一度測っている','測定ごとのばらつきを図にした','卒研で使った手順を後輩向けにまとめている'],
    sora:['合同ゼミで気になった論文を探している','過去問の別解を黒板で説明中','卒研に向けて論文を読んでいる','測定データと先行研究を照合中','比較図の解釈を先生と相談中','卒研で残った疑問をノートにまとめた'],
    jun:['院試の勉強会の仲間を集めている','面接練習の相手を募集中','秋からの実験当番を調整中','測定条件を図に書き込んでいる','同期を集めて発表の練習中','発表で聞かれた質問を整理している'],
    nagi:['合同ゼミの式を検算している','院試の統計力学の問題を解説中','秋から扱う模型を勉強中','模型のパラメータを変えて数値計算中','理論曲線を実験グループの結果と照合中','卒論の付録に計算の導出をまとめた'],
    mio:['抵抗測定の配線を確認中','磁場を変えて抵抗を測定中','測定結果の整理を進めている','4回生と抵抗の生データを確認中','転移温度を相図にまとめている','来年度の測定計画を相談中'],
    tsumugi:['試料の端子を観察中','試料ごとの違いを記録中','顕微鏡の写真と論文を照合中','4回生に試料の扱いを教えている','試料の形と測定結果の関係を整理中','実験ノートに試料の図を描き足した'],
    kei:['解析手順を見直している','新しい解析方法を検討中','修論の図を整理し始めた','追加測定の結果を解析中','修論の考察を推敲中','解析の手順を後輩に引き継いでいる'],
    ritsu:['NMRの信号を探している','周波数を少しずつ変えて測定中','ピーク位置の温度変化を確認中','修論に向けて追加の測定中','修論のスペクトルを整理中','装置の使い方を後輩に説明中'],
    haru:['低温実験の準備中','温度を変えて長時間の測定中','研究発表の準備中','低温実験の相談に乗っている','後輩の発表練習に付き合っている','来年度の発表に向けて議論中'],
    chihiro:['相図と文献を照合中','博士論文の図を整理中','博士論文の章立てを相談中','博士論文の考察を執筆中','博士論文の発表準備中','後輩と次の研究課題を話し合っている'],
    azusa:['合同ゼミの演習問題を準備中','測定条件を一つずつ検討中','卒研のための試料を準備中','4回生と実験手順を確認中','中間発表の図を添削中','共同研究の結果を論文にまとめている'],
    prof:['新しい研究テーマを考えている','院生と論文を読み合わせている','卒研テーマの候補を整理中','卒研の進捗を一人ずつ聞いている','卒論と修論の原稿を確認中','研究室の一年を振り返っている'],
    ito:['新入生向けの本を並べている','参考書の棚を担当中','読書の秋に向けて選書中','新刊の紹介文を考えている','冬休みに読みたい本を特集中','新生活の本を揃えている'],
    yu:['喫茶店で接客を練習中','アイスコーヒーを淹れている','秋の新メニューを試作中','常連さんの好みを覚えた','冬限定のドリンクを考案中','後輩にコーヒーの淹れ方を教えている'],
    shiori:['新学期の授業を準備中','夏期講習で数学を担当中','模試の解説を準備中','生徒ごとの苦手な単元を整理中','入試問題を解説中','春期講習のプリントを作成中'],
    gaku:['鴨川沿いを散策中','朝の涼しい時間に運動中','鴨川の景色を写真に収めている','紅葉の色づきを観察中','冬の散歩コースを開拓中','春の気配を探しに河原へ出ている']
  };
  function profile(s,person){
    const {id,stats:initial}=person;
    const week=Math.min(52,Math.max(0,s.week));
    const phase=week<13?0:week<23?1:week<27?2:week<35?3:week<44?4:5;
    const [spring,fall]=growthTracks[id]||[];
    const stats={};
    let code=s.cohortSeed??0;
    for(const letter of id)code=Math.imul(code ^ letter.charCodeAt(0),16777619);
    Object.entries(initial).forEach(([key,base],i)=>{
      // Spread gains across weeks without drawing extra numbers from event RNG.
      code=(Math.imul(code,1664525)+1013904223)>>>0;
      const variation=.90+code/4294967296*.20;
      const offset=(code&65535)/65536;
      if(!spring){
        const rank=person.year;
        stats[key]=base+Math.floor(annual(rank,position(rank,base))*week/52+offset);
        return;
      }
      const term=key==='study' && person.year?.startsWith('4回') ? 23:27;
      const progress=spring[i]*Math.min(week/term,1)+fall[i]*Math.max(0,week-27)/25;
      stats[key]=base+Math.floor(progress*variation+offset)+(s.seminarGains?.[id]?.[key]||0);
    });
    return {...person,stats,initial,update:updates[id][phase]};
  }
  function present(s) {
    const w=s.week;
    const seniors=seniorPairs.map((_,i)=>{
      const group=(i+w)%seniorPairs.length;
      const index=Math.floor((w+group)/(group+1))%2;
      return byId[seniorPairs[group][index]];
    });
    const peers=classmates.filter((m,i)=> (w + i) % 4 !== 2);
    if (w < 23 && w % 3 === 1) peers.push(byId.nagi);
    return [...seniors,...peers].map(person=>profile(s,person));
  }
  function loungeParticipants(s) {
    const available=present(s).map(person=>person.id);
    const roll=G.roll(s);
    const count=Math.min(available.length,roll<.6?1:roll<.9?2:3);
    const participants=[];
    while(participants.length<count){
      const index=G.int(s,0,available.length-1);
      participants.push(available.splice(index,1)[0]);
    }
    return participants;
  }
  const loungeChats={
    tea:{opening:'お茶いれたとこ。そこの湯のみ、使っていいよ。ちょっとひと息つこ。',
      replies:['あ、そのお茶いい香り。もう一杯もらっていい？','机、少し空けるね。ここにお茶置けるよ。'],self:'ありがとう。あったかいお茶、ちょうど飲みたかった！'},
    lunch:{opening:'食堂の黒板、見た？　今日の日替わり、名前だけじゃどんな料理か分からへんかった。',
      replies:['お昼に食べたよ。コロッケかと思ったら、中はグラタン！','そうやったんや。今度は早めにお昼行こかな。'],self:'気になるなあ。明日のお昼、一緒に見に行こっか。'},
    bird:{opening:'窓から見えるあの鳥、さっきからずっと同じ枝にいるんよ。ほら、見える？',
      replies:['いたいた。あんな細い枝で、ようバランス取れるなあ。','あ、もう一羽来た。あの枝、人気やね。'],self:'ほんとだ！　毎日あの木の下を通ってるのに、気づかなかった。'},
    mug:{opening:'流しの横、同じ白いマグカップが三つもある。ひっくり返すと底に持ち主の名前が書いてあるんよ。',
      replies:['あ、この薄い字は自分のや。消える前に書いとこ。','取っ手に色つきのシール貼ったら、表からでも分かるで。'],self:'ほんとだ、裏返して初めて分かった。自分のにも目印つけとこ。'},
    map:{opening:'休憩中に散歩道の地図描いててん。ここの小道を抜けると、鴨川に出られるらしいよ。',
      replies:['そこ、角にパン屋さんがある道や。行ったことあるよ。','橋の手前に座れるとこもあるで。ここに丸つけよ。'],self:'へえ、この道つながってるんや。帰りにちょっと歩いてみようかな。'},
    magnet:{opening:'あれ、ホワイトボードの磁石、昨日より増えてる。よく見たらお土産のご当地マグネットや。',
      replies:['この魚の形、旅先の駅で見たやつや。','端っこに貼ってあるのもそうやで。並べたら旅行の記録みたいやな。'],self:'あ、ほんとだ。自分が行ったことある所のもある！'},
    sketch:{hosts:['tsumugi','chihiro'],opening:'ノートの端にフェルミを描いてみたんよ。甲羅の模様、もうちょっと細かかったかな。',
      replies:['あ、その首を伸ばしてる感じ、そっくり！','今度は正面からも描いてみて。目が合うと面白い顔するねん。'],self:'うまい！　ちょっと首をかしげてるのがフェルミらしいね。'},
    music:{hosts:['ritsu','haru','sora'],opening:'さっき廊下で聞いた曲が頭から離れへんねん。鼻歌だけで曲名当てられる？',
      replies:['最後のとこ、もう一回！　そこ、聞き覚えがある。','あ、分かった。食堂で昼にかかってた曲や！'],self:'そのメロディー、聞いたことある。もう一回歌ってくれる？'}
  };
  // The same chat can be hosted by a classmate or a senior.
  const loungeToSenior={
    tea:'ありがとうございます。ちょうど温かいお茶が飲みたかったんです！',
    lunch:'気になりますね。明日のお昼、一緒に見に行きませんか？',
    bird:'あ、いました！　毎日あの木の下を通ってるのに、気づきませんでした。',
    mug:'ほんとですね。自分のにも目印をつけておきます。',
    map:'へえ、この道、鴨川までつながってるんですね。帰りに歩いてみます！',
    magnet:'あ、ここ、行ったことあります！　これもお土産なんですね。',
    sketch:'そっくりですね！　ちょっと首をかしげてるのがフェルミらしいです。',
    music:'そのメロディー、聞き覚えがあります。もう一回歌ってもらえますか？'
  };
  const legacyLoungeTopics=['tea','lunch','bird'];
  function loungeChat(turn) {
    const topic=turn.loungeTopic || legacyLoungeTopics[(turn.start??turn.week??0)%3];
    const chat=loungeChats[topic] || loungeChats.tea;
    const host=byId[turn.participants?.[0]];
    return host && isSenior(host) && loungeToSenior[topic]?{...chat,self:loungeToSenior[topic]}:chat;
  }
  function chooseLoungeTopic(s,lead) {
    const recent=s.flags.recentLoungeTopics || [];
    const candidates=Object.keys(loungeChats).filter(id=>
      !recent.includes(id) && (!loungeChats[id].hosts || loungeChats[id].hosts.includes(lead)) &&
      (id!=='sketch' || Number.isInteger(s.flags.fermiWeek)));
    const topic=rollFrom(s,candidates);
    s.flags.recentLoungeTopics=[...recent,topic].slice(-3);
    return topic;
  }
  function actorName(s,id) {
    return byId[id]?.name || contacts.find(p=>p.id===id)?.name || '先輩';
  }
  function bond(s,id,n) {
    // Dates, chance encounters, rehearsals and holidays all pass through here.
    if(contacts.some(p=>p.id===id))s.flags['lastMet_'+id]=s.week;
    const old=s.bonds[id] || 0;
    s.bonds[id]=Math.max(0,Math.min(100,old+n));
    return actorName(s,id)+'との親密度 '+(s.bonds[id]>=old?'＋':'−')+Math.abs(s.bonds[id]-old);
  }
  // The conversation partner is part of the group and receives just one, larger gain.
  function groupBonds(s,lead,attendees) {
    const ids=new Set([lead,...attendees]);
    const lines=[];
    for(const id of ids){
      if(!byId[id] || (s.bonds[id]||0)>=100)continue;
      lines.push(bond(s,id,id===lead?G.int(s,4,7):G.int(s,1,2)));
    }
    return lines;
  }
  // In narration, use the same names as the conversation by the river.
  // Menus, saved action titles and bond changes still use full names.
  function familiarName(id) {
    const member=byId[id];
    if(!member)return contacts.find(p=>p.id===id)?.name.split(' ')[1] || '先輩';
    const given=member.name.split(' ').at(-1);
    return isSenior(member)?given+'先輩':given;
  }
  // Both M2 students are 山川. Use their given names even in the small presence strip.
  function shortName(member) {
    const [surname,given]=member.name.split(' ');
    return surname==='山川'?given:surname;
  }
  // Names are display text. Saved IDs still identify the same mentor, classmate and teacher.
  const formerRoster={
    mio:'朝倉 澪',tsumugi:'三浦 紬',kei:'桂 圭',ritsu:'片岡 律',haru:'朴 春',chihiro:'峰岸 千尋',
    rin:'上原 凛',sora:'白井 空',jun:'藤野 潤',nagi:'奈良 なぎ',prof:'篠森 修一',azusa:'高瀬 梓'
  };
  function restoreRosterNames(s) {
    if(s.rosterVersion===2)return;
    const aliases=new Map();
    for(const [id,old] of Object.entries(formerRoster)){
      const member=byId[id], [family,given]=old.split(' ');
      aliases.set(old,member.name);
      if(isSenior(member)){
        aliases.set(family+'先輩',familiarName(id));
        aliases.set(given+'先輩',familiarName(id));
      }
    }
    const names=new RegExp([...aliases.keys()].join('|'),'g');
    const nicknames={凛:'奏恵',潤:'智也',なぎ:'円'};
    function update(text) {
      // These introductions are the only dialogues interpolating the player's own name.
      if(!text || text===s.player.name)return text;
      const intro=s.player.name+'です。';
      if(s.player.name && (text.startsWith(intro) || text.includes('。'+intro) || text.includes('　'+intro)))return text;
      return text.replace(names,key=>aliases.get(key))
        .replace(/朝倉(?=です|さん)/g,'朝岸').replace(/篠森(?=です|先生|教授)/g,'石川')
        .replace(/高瀬(?=です|先生|助教)/g,'固体量子')
        .replace(/凛|潤|つ?なぎ(?=[とはがをのに、も])/g,key=>nicknames[key]||key)
        // 空 also means empty or sky. Limit the replacement to phrases for the classmate.
        .replace(/(^|[、。　「]|正門の前で)空(?=と|、|も|が指さ|が手を|が小さな|は宇宙線|の学校|の隣|に途中式|に近似|に力と|に境界条件)/g,'$1幹彦');
    }
    function visit(record) {
      if(!record || typeof record!=='object')return;
      for(const key of ['title','speaker','text','label','reply','nextLabel']){
        if(typeof record[key]==='string')record[key]=update(record[key]);
      }
      for(const key of ['choice','event','original'])visit(record[key]);
      for(const key of ['lines','changes','choices','remaining','fixedQueue','postQueue','scenes']){
        const rows=record[key];
        if(!Array.isArray(rows))continue;
        rows.forEach((row,i)=>{if(typeof row==='string')rows[i]=update(row);else visit(row);});
      }
    }
    s.history.forEach(visit);
    [s.pending,s.receipt,s.itemInsight,s.dialogueLog].forEach(visit);
    s.rosterVersion=2;
  }
  function otherNames(lead,attendees) {
    return attendees.filter(id=>id!==lead).map(familiarName).join('、');
  }
  function gift(s,id) {
    const item=goodsById[id];
    s.items.push({id,available:s.week+1});
    return '「'+item.name+'」を受け取った。';
  }
  function gainText(label, min, max = min) {
    if (max <= 0) return '';
    const number = value => '+' + value.toLocaleString('ja-JP');
    return label + ' ' + number(min) + (min === max ? '' : '～' + number(max));
  }
  const ranges={
    study:[3,5], teach:[2,4], teachTalk:[1,2], studyBond:[1,2],
    visit:[1,2], visitBond:[1,3], circleBond:[2,3], help:[1,3], helpBond:[2,5],
    lecture:[4,6], lectureRead:[2,4], seminar:[2,4], seminarExtra:[1,3],
    sleep:[35,45], lounge:[8,14], out:[18,26], meet:[15,22], meetBond:[4,7],
    teacher:[2,4],
  };
  const withBook=(s,range)=>range.map(x=>x+Number(has(s,'practice')));
  const sleepRange=s=>ranges.sleep.map(n=>n+(has(s,'sleep-mask')?5:0));
  const within=(cap,current,range)=>range.map(x=>Math.max(0,Math.min(x,cap-current)));
  const gainBond=(s,id,range)=>gainText('親密度',...within(100,s.bonds[id]||0,range));
  const gainEnergy=(s,range)=>gainText('体力',...within(100,s.energy,range));
  const gainStat=(s,id,range,note='')=>gainText(G.names[id]+note,...within(999,s.stats[id],range.map(n=>G.growth(s,n))));
  // The bonus is applied before difficulty rounding. Odd and even rolls
  // can yield different net gains with the same permanent study aid.
  const passiveSkillItems=new Set(['kit','practice','graphbook','slides-guide']);
  function itemDescription(s,item){
    if(item?.id==='tweezers')return item.desc.replace('−2','−'+(G.effort(s,6)-G.effort(s,4)));
    if(item?.passive&&passiveSkillItems.has(item.id)){
      const label=item.desc.replace(/ \+1$/,'');
      const bonus=[2,3].map(base=>G.growth(s,base+1)-G.growth(s,base));
      return gainText(label,Math.min(...bonus),Math.max(...bonus));
    }
    if(!item?.useStats)return item?.desc;
    const gains=Object.entries(item.useStats);
    const note=gains.length===1?'（使用時）':'';
    return gains.map(([key,range])=>gainStat(s,key,range,note)||G.names[key]+'（上限）').join('・')+
      (note?'':'（使用時）');
  }
  const studyPreview=(s,range)=>gainStat(s,'study',range.map(n=>n+Seasonal.studyMotivation(s)));
  const opt=(id,label,gainList,disabled='',facts=[])=>{
    // Preview what the student will practise, not the random roll or a
    // relationship threshold. Only actual costs and pay are shown up front.
    const gains=gainList.filter(Boolean).map(note=>
      id.startsWith('buy:')||id.startsWith('job:')?note:
      note.replace(/（成功時）|（失敗時）|（時々）/g,'').replace(/ [+-]\d+(?:～[+-]\d+)?$/,'').replace(/.*との親密度|親密度/g,'交流').replace(/^体力$/,'体力回復')
    ).filter((note,i,arr)=>arr.indexOf(note)===i).join('　');
    return {id:'campus:'+id,label,desc:gains,gains,disabled,facts,weeks:1};
  };
  const personalities={
    '好奇心旺盛':{
      description:'「条件を変えたらどうなる？」が口癖。実験と解析を行き来しながら、両方の腕を磨く。',
      theory:['theoryQ','「その仮定を外したらどうなる？」'],
      studyStyle:{label:'問題の条件を一つ変えて解く',line:'元の答えは出た。ここで磁場を逆向きにしたら、同じ答えになるかな？',
        result:'二つの答えを見比べて、どの項の符号が変わるかを確かめた。',stats:{study:[2,3],analysis:[1,2]},cost:7},
      seminarStyle:{label:'仮定を一つ外して式を比べる',line:'黒板の式では抵抗を無視している。小さな抵抗があったら、予想はどう変わるだろう？',
        result:'抵抗のある回路とない回路の応答を並べ、近似が成り立つ条件を説明できた。',stats:{study:[1,2],analysis:[2,3]},cost:6}
    },
    '慎重':{
      description:'検算もゼミの予行練習も欠かさない。実験や解析でも手順を見直し、ミスを減らせる。',
      theory:['theoryNote','追えなくなった一行に印を付ける'],
      studyStyle:{label:'解答を伏せて検算する',line:'答えは合ったけど、この符号は本当に正しいかな。まず単位から確かめよう。',
        result:'解答を見ずに単位と符号を確かめ、たまたま答えだけ合っていた一問を解き直した。',stats:{study:[4,4]},cost:6},
      seminarStyle:{label:'時間を計って通し練習する',line:'説明が長くなるのはどこだろう。時計を置いて、黒板の前で一度しゃべってみよう。',
        result:'長くなりがちな説明を整理した。今度は最後の式まで時間内に話せた。',stats:{study:[2,2],talk:[3,3]},cost:6}
    },
    '社交的':{
      description:'同期と問題を出し合ったり、ゼミの練習をしたりするのが得意。研究を通じて先輩とも打ち解けやすい。',
      theory:['theoryLunch','理論の同期を明日のお昼に誘う'],
      studyStyle:{label:'同期と予想問題を出し合う',line:'一問ずつ作って交換しない？　どこを間違えそうか、解いたあとで答え合わせしよう。',
        result:'同期と問題を交換し、間違えやすい箇所を互いに解説した。',stats:{study:[2,3],talk:[1,1]},bond:[2,3],cost:7},
      seminarStyle:{label:'同期に質問役を頼む',line:'最後まで聞いて、いちばん疑問に思ったところを質問してくれる？',
        result:'同期に「この記号、何だっけ？」と聞かれた。説明を一文足して、もう一度聞いてもらった。',stats:{study:[1,2],talk:[1,2]},bond:[2,3],cost:6}
    },
    'マイペース':{
      description:'勉強も研究も、一度に一つずつじっくりと。無理をせずに進めるから、疲れがたまりにくい。',
      theory:['theoryTime','板書を写して、自分の速さで考える'],
      studyStyle:{label:'一題に絞ってじっくり考える',line:'今週はこの一題。途中で解答を開かず、自分が納得できるところまで考えてみよう。',
        result:'納得いくまで考えて、途中式の横に解き方のメモを残した。',stats:{study:[2,3]},cost:2},
      seminarStyle:{label:'一題だけ黒板で説明してみる',line:'あれもこれも話すと長くなるな。例題を一つ選んで、そこだけ声に出してみよう。',
        result:'一題の説明をゆっくり声に出した。話の流れが決まり、準備を早めに切り上げた。',stats:{study:[2,3],talk:[1,1]},cost:2}
    }
  };
  function styleEffects(s,action){
    return Object.entries(action.stats).map(([key,range])=>[key,key==='study'?withBook(s,range):range]);
  }
  function styleOption(s,command){
    const action=personalities[s.player.personality]?.[command];
    if(!action)return null;
    const gains=styleEffects(s,action).map(([key,range])=>
      key==='study' && Seasonal.isExamStudy(s,'campus:'+command) ? studyPreview(s,range) : gainStat(s,key,range));
    if(action.bond)gains.push(gainBond(s,G.studyPartner(s.week).id,action.bond));
    return opt(command,action.label,gains,'',['自分らしいやり方で取り組む']);
  }
  // Before staff roles were introduced, every saved invitation came from the professor.
  const facultyPartner=s=>s.flags.teacherOffer==='azusa'?'azusa':'prof';
  const jointExperimentLabel=teacher=>teacher.year+'と一緒に実験する';
  const rehearsalSeason=week=>week>=35 && week<WeekEvents.weeks.thesis;
  function canRequestRehearsal(s,who){
    return s.flags.partner===who && s.flags.partnerRehearsal==='cheered' &&
      rehearsalSeason(s.week) && s.flags.partnerRehearsalWeek!==s.week;
  }
  const consultations={
    azusa:{place:'lab', location:'実験室・測定卓', skills:['exp','analysis'], topics:[
      ['これ、私の実験ノート。来週、同じ測定をお願いって言われたら、何が書いてあると助かる？','試料の名前と、測った順番ですかね。あ、装置の設定も図にしてあるんですね。','測定ノートに、試料・設定・測定順を記録する欄を作った。'],
      ['測定ノートとファイルを並べてみよっか。画面のこの一点、どんな条件で測ったか、すぐに分かる？','あ、この行です。測った順番をたどると、どの値を比べればいいか分かります。','測定点をノートの条件と照合し、図に使う列と単位を確認した。'],
      ['同じ測定をもう一度やるなら、どこに点を増やしたい？　図を指さしてみて。','この辺りです。ここの曲がり方、もう少し細かく見てみたいんです。','次に詳しく測る範囲を決めて、図に印をつけた。']
    ]},
    prof:{place:'room', location:'研究室・教授の机', skills:['read','talk'], topics:[
      ['この論文の図、君のテーマに近いね。自分で測るなら、どこから手をつける？','まずはこの論文と同じ条件で測ってみたいです。それから条件を一つずつ変えて、違いを確かめます。','先生と論文を読み、最初の実験で確かめたいことを決めた。'],
      ['お、よく似た図が載ってるね。この値と君のデータ、そのまま比べてええんかな？','あ、測った条件が同じかどうか、まだ見てませんでした。実験方法のところ、読み直してみます。','論文に書かれた条件を読み取り、手元のデータとの比べ方を先生に説明した。'],
      ['この図で、いちばん見てほしいのはどこ？　僕が初めて見るつもりで、説明してみて。','ここです。論文の図を隣に並べてもいいですか？　そのほうが違いが分かりやすいので。','自分の図を先行研究の図と並べ、結果と解釈を順に説明した。']
    ]}
  };
  function consultation(s,id){
    const consult=consultations[id];
    if(id==='prof' && Research.thesisTooLate(s)){
      const followUp=s.flags.nextYearPlan;
      const step=s.research.graphs.length>=2?'図を並べて考察を書くところ':
        s.research.raw.length?'データを見直して、卒論に使う図を作るところ':'測定の計画を立てるところ';
      return {place:consult.place,location:'教員室・来年度の卒論相談',nextYear:true,
        line:followUp?'前に決めた計画を見直そうか。来年度の最初のゼミでは、どこまで進める？':
          '今年度の卒論提出にはもう間に合わないね。来年度の提出に向けて、今から一緒に段取りを決めようか。',
        reply:followUp?'まずは前に決めたところまで進めて、最初のゼミで報告します。':'はい。まずは'+step+'からやります。定期的に進み具合を見てもらえますか？',
        result:followUp?'来年度のゼミで報告する内容を先生と確認した。':'来年度は'+step+'から始めることにした。先生と卒論の進め方を相談できた。'};
    }
    const stage=s.research.graphs.length?2:s.research.raw.length?1:0;
    const [line,reply,result]=consult.topics[stage];
    return {place:consult.place,location:consult.location,line,reply,result};
  }
  function teacherTask(s){
    const active=globalThis.Research?.options(s).filter(o=>!o.disabled);
    return ['r:measure:fine','r:measure:field','r:measure:repeat','r:measure:initial','r:prep']
      .map(key=>active?.find(o=>o.id===key)).find(Boolean);
  }
  // A teaching example from the journal club. It is never a player's measurement.
  const taFigure={
    name:'磁場をかけると抵抗の落ち込みはどう動く？',xLabel:'温度 (K)',yLabel:'電気抵抗 (mΩ)',
    series:[
      {label:'0 T',points:[[1.5,0],[2,0],[2.2,0],[2.4,0],[2.6,0],[2.8,0],[2.9,.02],[3,.42],[3.1,.82],[3.2,.85],[3.4,.87],[3.6,.89],[3.8,.91],[4,.93]]},
      {label:'1 T（結晶面に垂直）',points:[[1.5,0],[2,0],[2.1,.02],[2.2,.42],[2.3,.81],[2.4,.84],[2.6,.86],[2.8,.88],[3,.90],[3.2,.92],[3.4,.94],[3.6,.96],[3.8,.98],[4,1]]}
    ]
  };
  const readingCircle=[
    {title:'図を読む',read:[2,3],line:'まずこの図を見てみ。記号の色は何を表してるんやろ？',
      reply:'あっ、図の説明に書いてあります。色によって磁場の強さが違うんですね。',result:'軸と凡例を確かめて、図から分かったことを一文にまとめた。'},
    {title:'測定条件を比べる',read:[2,4],line:'同じ物質の論文を二つ持ってきたよ。磁場をかけた向きは一緒かな？',
      reply:'片方は結晶の面に垂直で、もう片方は平行です。ここを見落としてました！',result:'実験方法を読み比べると、同じ物質でも磁場をかけた向きが違っていた。'},
    {title:'考察をたどる',read:[3,4],line:'今日は考察を読もう。著者が「可能性がある」って書いたの、どうしてやと思う？',
      reply:'この結果には別の説明もありそうです。二つの説を見分ける測定を考えてみます。',result:'輪読を終えた。データから言えることと、これから確かめたい仮説を書き分けた。'}
  ];
  function taPlan(s) {
    const count=s.flags.circlePages||0, remaining=readingCircle.length-count;
    const time=WeekEvents.weeks.taPresentation-s.week+1;
    const slide=s.flags.taSlide===1;
    const needed=slide?0:remaining+1;
    const status=slide?'スライド Lv.1 完成':remaining?'輪読 '+count+'／'+readingCircle.length:'スライド作成';
    const hint=time<=0?'9月まで、酒林さんと輪読を続けられる。':
      slide?'発表の準備ができた。7月第1週にこの図をみんなに見せよう。':
      time<needed?'発表には間に合わないけど、輪読は9月まで続けられる。':
      remaining?'酒林さんと論文をあと'+remaining+'回読んで、スライドを1週で作ろう。':
      time===1?'今週スライドを作れば、発表に間に合う！':'論文を読み終えた。次はスライドにまとめよう。';
    return {count,remaining,time,slide,needed,status,hint};
  }
  function options(s,group) {
    const out=[];
    const team=present(s);
    if (group==='study') {
      const peer=G.studyPartner(s.week), lock=s.route?'進学先が決まりました':'';
      const friend=gainBond(s,peer.id,ranges.studyBond);
      out.push(opt('study','同期と演習問題を解く',[studyPreview(s,withBook(s,ranges.study)),friend],lock),
        opt('teach','同期に解き方を説明する',[studyPreview(s,withBook(s,ranges.teach)),gainStat(s,'talk',ranges.teachTalk),friend],lock));
      const special=styleOption(s,'studyStyle');
      if(special&&!lock)out.push(special);
    }
    if (group==='labEarly') {
      for (const m of team.filter(isSenior)) {
        out.push(opt('visit:'+m.id,m.name+'を訪ねる',[gainStat(s,'exp',ranges.visit),gainBond(s,m.id,ranges.visitBond)],'',[m.year+'・'+m.task]));
      }
      // TA sessions have a standing appointment, independent of drop-in hours.
      const {count:page,remaining,time,slide}=taPlan(s);
      if(readingCircle[page]){
        out.push(opt('circle:haru:'+page,'酒林さんと論文を読む（'+(page+1)+'/'+readingCircle.length+'）',
          [gainStat(s,'read',readingCircle[page].read),gainBond(s,'haru',ranges.circleBond)],'',
          [readingCircle[page].title]));
      }
      if(time>0 && !slide){
        out.push(opt('taSlide:haru','論文紹介のスライドを作る',
          [gainStat(s,'talk',[2,2]),gainBond(s,'haru',[2,2])],
          remaining?'あと'+remaining+'回、酒林さんと論文を読もう':'',['発表練習用　Lv.1']));
      }
    }
    if (group==='labEarly'||group==='labSocial') {
      out.push(opt('lounge','居室でくつろぐ',[gainEnergy(s,ranges.lounge)],'',['在室中のメンバーとおしゃべり。何人か集まることも']));
    }
    if (group==='study'||group==='labEarly'||group==='labSocial') {
      if (lecture(s.week)) {
        const main=Seasonal.isExamStudy(s,'campus:lecture') ? studyPreview(s,ranges.lecture) : gainStat(s,'analysis',ranges.lecture);
        out.push(opt('lecture','集中講義に出る',[main,gainStat(s,'read',ranges.lectureRead)]));
      }
    }
    if (group==='work') {
      for (const p of workFriend) {
        out.push(opt('job:'+p.id,p.place+'のバイト',[gainText('週給',weeklyPay(s,p.id))+'円']));
      }
    }
    if (group==='shop') {
      for (const item of shopGoods) {
        const purchase=quote(s,item.id), already=item.passive && hasAny(s,item.id);
        const option=opt('buy:'+item.id,item.name,[itemDescription(s,item)],already?'すでに持っています':s.money<purchase.total?'所持金が足りません':'',
          ['¥'+purchase.total.toLocaleString('ja-JP'),...purchase.discounts]);
        out.push({...option,purchase});
      }
    }
    if (group==='rest') {
      out.push(opt('sleep','家で休む',[gainEnergy(s,sleepRange(s))]),opt('out','遊びに出る',[gainEnergy(s,ranges.out)]));
      for (const p of knownContacts(s)) {
        const meet=opt('meet:'+p.id,p.name+'を誘う',[gainEnergy(s,ranges.meet),gainBond(s,p.id,ranges.meetBond)],s.money<300?'所持金が足りません':'',['¥300']);
        out.push(meet);
        if(canRequestRehearsal(s,p.id))out.push(opt('meet:'+p.id+':rehearsal',p.name+'に卒論発表の練習を頼む',[
          gainStat(s,'talk',[2,2]),gainEnergy(s,ranges.meet),gainBond(s,p.id,ranges.meetBond.map(n=>n+1))
        ],meet.disabled,meet.facts));
      }
    }
    if (group==='labSocial') {
      if(s.flags.teacherOffer && !s.flags.facultyLab) {
        const task=teacherTask(s);
        const jointRange=success=>{
          const range=Research.experimentRange(s,task.id==='r:prep'?'prep':'measure',success);
          return range.map((x,i)=>x+ranges.teacher[i]);
        };
        const gains=task ? (task.id==='r:prep'?[gainStat(s,'exp',jointRange(true))]:
          [gainStat(s,'exp',jointRange(true),'（成功時）'),gainStat(s,'exp',jointRange(false),'（失敗時）')])
          : [gainStat(s,'exp',ranges.teacher),gainStat(s,'analysis',[2,2])];
        const teacher=byId[facultyPartner(s)];
        gains.push(teacher.name+'との親密度 +3');
        const joint=opt('teacherLab',jointExperimentLabel(teacher),gains,'',task?[task.label,...task.facts]:['先生と次の測定条件を決める']);
        if(task){
          const [,kind,mode]=task.id.split(':');
          joint.chance=Research.rate(s,'exp',kind,mode,ranges.teacher);
        }
        out.push(joint);
      }
      out.push(opt('seminar','ゼミ準備',[gainStat(s,'study',withBook(s,ranges.seminar)),
        gainText('文献読解力または解析力（時々）',...ranges.seminarExtra),
        G.monthWeek(s.week).week===2?gainStat(s,'talk',ranges.seminarExtra):'']));
      if(G.monthWeek(s.week).week===2){
        const special=styleOption(s,'seminarStyle');
        if(special)out.push(special);
      }
      for (const person of faculty) {
        const gains=consultations[person.id].skills.map(skill=>gainStat(s,skill,[1,2]));
        const name=person.name.split(' ')[0]+person.year;
        const label=person.id==='prof' && Research.thesisTooLate(s)?name+'に来年度の卒論を相談する':name+'に相談する';
        out.push(opt('consult:'+person.id,label,[...gains,gainBond(s,person.id,[1,3])]));
      }
      for (const m of team.filter(m=>m.id!=='nagi')) {
        out.push(opt('help:'+m.id,m.name+'の手伝い',[gainStat(s,'exp',ranges.help),gainBond(s,m.id,ranges.helpBond)],'',[m.year+'・'+m.task]));
      }
    }
    return out;
  }
  function meetup(s,p,fromWork) {
    const flags=s.flags;
    const first=!hasMet(s,p.id);
    if(first && p.meetAtWorkFirst && !fromWork)return [];
    if(first)flags['firstMeeting_'+p.id]={week:s.week,place:fromWork?p.place:'鴨川の河原'};
    flags['met_'+p.id]=true;
    const live=fromWork?(first?p.first+'。':breakScene(s,p.id)[2]):
      (first?'河原のベンチで、初対面なのに話が弾んだ。':'散歩中に'+familiarName(p.id)+'に会い、近況を話した。');
    if(!fromWork && !first)flags['riverChats_'+p.id]=(flags['riverChats_'+p.id]||0)+1;
    if(fromWork && !first){
      flags['breaks_'+p.id]=(flags['breaks_'+p.id]||0)+1;
      flags['lastBreak_'+p.id]={week:s.week,text:live};
    }
    return [live,bond(s,p.id,G.int(s,first?2:1,4)),...(first?[p.name+'と連絡先を交換した。']:[])];
  }
  // A turn queues the meeting after its main result. Standalone actions still resolve it immediately.
  function afterAction(s,logs,actor,place,title,text,response,key,pose='normal',figure){
    const answer=choice(key+':'+actor,response);
    const event={type:'campus',week:s.week,title,text,actor,place,pose,choices:[answer]};
    if(key==='workMeet')event.location=workplaces[actor].location;
    if(figure)event.figure=figure;
    if(!G.queueSub?.(s,event))logs.push(...resolve(s,answer.id));
  }
  // The method and its answer travel together through a mid-conversation save.
  function discussMethod(s,logs,actor,place){
    const key=LabIdeas.reserve(s);
    if(!key)return;
    const [question,answer,event]={
      slope:['隣の点との抵抗差を、温度の差で割ってみよう。どこで抵抗がいちばん急に変わるかな？','傾きをノートに書き込む','analysisIdea'],
      linewidth:['ピークの半分の高さに、横線を引いてみて。両端の間隔は、冷やすとどうなるかな？','半値全幅に注目する','linewidthIdea'],
      t1t:['緩和率が温度に比例しているか、調べてみようか。1/T₁をそのときの温度で割ったらどうなる？','温度で割ってみる','t1tIdea']
    }[key];
    afterAction(s,logs,actor,place,consultations[actor]?'先生とグラフを見ながら':'手伝いのあと、グラフを見ながら',question,answer,event,'focus');
  }
  function mentorMilestone(s,milestone,logs) {
    const preparation=milestone==='prep';
    const who=preparation?'mio':'kei';
    if(s.week<WeekEvents.weeks.theme || s.flags['mentor_'+who])return false;
    if(preparation){
      if(!s.research.prepared || s.research.raw.length)return false;
    }else if(milestone!=='pair' || s.research.graphs.filter(graph=>graph.key?.startsWith('pair:')).length!==1){
      return false;
    }
    // Completed visits survive in old saves. Even a high group bond alone is not a shared memory.
    const visits=(s.history||[]).filter(entry=>entry.week<=WeekEvents.weeks.entrance && entry.title===byId[who].name+'を訪ねる');
    if(new Set(visits.map(entry=>entry.week)).size<2)return false;
    if(preparation){
      afterAction(s,logs,who,'lab','今度は自分の番',
        '前期に何度も測定を見に来てくれたやろ。ほら、今日はきみがこの席や。始める前に、自分の試料と測定条件を画面で確かめてみよか。',
        '測定席に座る','mentor','wink');
    }else{
      const graphs=s.research.graphs;
      const index=graphs.findIndex(graph=>graph.key?.startsWith('pair:'));
      const count=graphs[index].sourceIds?.length || graphs[index].series?.length || graphs[index].key.split(':').length-1;
      afterAction(s,logs,who,'room','初めての比較図',
        '前期、うちの机でグラフを見比べたん、覚えてる？　今日はきみの図やな。この'+count+'本のグラフ、どこで差が出るか指さしてみて。',
        '気になったところを指さす','mentor','focus',{index,key:graphs[index].key});
    }
    return true;
  }
  // Pick lines from completed visits so reloading a scene never spends a random roll.
  const shiftTalk={
    ito:{
      seasons:{spring:'新入生向けの本、入り口に集めよっか。去年の自分にすすめたいの、どれ？',summer:'夏の文庫フェアやって。涼しそうな表紙、窓際にずらっと並べてみよか。',autumn:'読書の秋やね。新刊の紹介カード、今度は二人で書いてみない？',winter:'贈り物の包み方、覚えてる？　今日だけリボンを選んでもらえるんよ。',march:'春の教科書、もう届いたんや。時間割と照らし合わせて並べよっか。'},
      partner:['今日は一緒のシフトやね。帰りにちょっと寄り道してもええ？','あ、今日も会えた。レジから見えたから、こっそり手、振っててん。','隣の棚、お願いしてもええ？　お互いのおすすめ、あとで当てっこしよ。'],
      regular:['お取り寄せの本、届いてるよ。伝票の名前、読み上げてくれる？','この本、新装版と前の版で表紙が全然違うね。並べて置いてみよか。','今朝、お客さんに「青くて分厚い本」って聞かれてん。一緒に探してくれへん？','今日は児童書の棚から。子どものころ、何回も読んだ本ってある？'],
      afterDate:{spring:'レジで文庫を開くたび、挟んだ桜が出てきそうになるんよ。きみのしおり、まだある？',summer:'あ、あの怪談集！　やっぱり雪国の旅行記のほうが涼しそうやと思わへん？',autumn:'あの紹介文、私が書いたってどうして分かったん？　気になって、さっきも読み返してきてん。',winter:'こないだ窓際で聞いた話、まだ続きある？　閉店したらゆっくり聞きたいな。',march:'この前一緒に読んだ一ページ、今朝も開いてしもた。きみが立ち止まったとこ、教えて。'},
      memory:'この前の短編集、また入荷したよ。私たちみたいに、誰かと交換して読んでほしいなあ。'
    },
    yu:{
      seasons:{spring:'窓際に座ると桜が見えるんだ。今のうちに、あのガラスを磨いておこう。',summer:'今日はアイスコーヒーがよく出そうだね。氷、もう一袋取ってこようか？',autumn:'栗のケーキが今日からなんだ。黒板、ちょっと描き足してくれる？',winter:'外、寒かったね。ホットの注文が続きそうだし、カップを温めておこうか。',march:'卒業のお祝いで予約が入ってるんだ。窓際のテーブル、くっつけるの手伝って。'},
      partner:['今日は一緒のシフトだね。終わったら、少し遠回りして帰らない？','おはよう。きみのエプロン、僕のと隣どうしで掛けといたよ。','忙しくなる前にちょっとだけ。次のお休み、二人で行きたいお店があるんだ。'],
      regular:['黒板の字、通りから読めるかな？　そっちから見てくれる？','二番テーブルのお客さん、いつもの席だね。お水、僕が持っていくよ。','ミルの音、少し変わったと思わない？　今朝、店長が手入れしてくれたんだ。','このカップ、ちょっと重いでしょ。二つずつ運んだほうがいいよ。'],
      afterDate:{spring:'桜のドリンク、今日もよく出てるよ。飲んだときのきみの顔、思い出しちゃうな。',summer:'今日はこの豆で水出しを仕込むよ。橋の下で一緒に飲んだのと同じ豆だよ。',autumn:'この香ばしい匂い、二人で食べた焼き芋にちょっと似てない？',winter:'あの席、今日は日が差してるね。この前は二人で雪を見てたのに。',march:'ほら、黒板見て。一緒に決めた名前、ちょっと大きめに書いちゃった。'},
      memory:'前に飲み比べたとき、右のカップを選んだでしょ。今日のおすすめ、あの豆だよ。'
    },
    shiori:{
      seasons:{spring:'新しいクラス、ちょっと緊張するね。最初の自己紹介、どうしよう？',summer:'夏期講習、朝からみんな元気だね。こっちも負けてられないな。',autumn:'文化祭の準備で遅れる子がいるんだ。後からでも分かるように、今日の問題をここに書いておこう。',winter:'手袋をしたままの子がいるね。教室、もう少し暖かくしようか。',march:'今日で最後の授業の子がいるの。宿題の代わりに、春休みに解けるパズルを考えたよ。'},
      partner:['今日の帰り、川のほう通っていかない？　ちょっとだけ二人で歩きたいな。','同じ時間に授業が終わるね。片づけが早く済んだほうが、入り口で待ってよっか。','ねえ、休み時間に次のお出かけの相談してもいい？　行きたいところが二つあるの。'],
      regular:['この図、最後列からも見える？　もうちょっと大きく描いたほうがいいかな。','小テストの最後の問題、ちょっと難しすぎるかな？　授業前に解いてみてくれる？','今日は証明の穴埋めから始めるよ。どこを空欄にすると考えたくなるかな？','さっき生徒が別解を見つけたんだ。ちょっとこのノート見て。おもしろいよ。'],
      afterDate:{spring:'手のひらの桜の写真、休み時間に送るね。花びらが五枚、ちゃんと写ってたよ。',summer:'かき氷のシロップで割合の問題を作ったの。レモンといちご、覚えてる？',autumn:'窓の下にも落ち葉があるね。あの並木みたいにいい音がするかな？',winter:'今日の問題、たい焼きを二つに分ける話にしようかな。私たちならすぐに分けられるね。',march:'この教室だったね、初めて挨拶したの。あのとき、思い切って声かけてよかった。'},
      memory:'前にナプキンで折った星、覚えてる？　今日は授業で角度の話に使ってみるね。'
    }
  };
  function shiftLine(s,who,week,together){
    const job=workplaces[who], talk=shiftTalk[who];
    const title=workFriend.find(person=>person.id===who).place+'のバイト';
    const previous=(s.history||[]).filter(entry=>entry.week<week && entry.title===title);
    const last=previous.at(-1)?.week??-1, n=previous.length;
    if(!together)return [job.solo,'シフト表に名前を確認した。荷物を置いて、みんなにあいさつしよう。','いつもより少し早く着いた。今のうちに今日の予定を確認しておこう。'][n%3];
    const visits=s.flags['outings_'+who];
    if(visits?.friends===1 && visits.last?.week>last && !visits.season)return talk.memory;
    const dating=s.flags.partner===who;
    if(dating && visits?.season && visits.last?.week>last &&
      outings[who][visits.season]?.result===visits.last.result)return talk.afterDate[visits.season];
    if(dating && last<(s.flags.partnerSince??0))return talk.partner[0];
    if(last<0 || outingSeason(last)!==outingSeason(week))return talk.seasons[outingSeason(week)];
    const lines=dating?[talk.regular[0],talk.partner[1],talk.regular[1],talk.partner[2],talk.regular[2],job.together,talk.regular[3],talk.partner[0]]:[job.together,...talk.regular];
    const sinceDating=dating?previous.filter(shift=>shift.week>=(s.flags.partnerSince??0)).length:0;
    return lines[(dating?sinceDating+lines.length-1:n)%lines.length];
  }
  const breakTalk={
    ito:[
      ['休憩室に試し読みの本が来てるよ。最初の一行だけ、読んでみて。','ほんとに一行だけ？　もう続きが気になってるんだけど。','灯と二人で、続きの展開を予想した。'],
      ['今日いちばん売れたの何やと思う？　ヒントは、レジのすぐそば。','えっ、ずっとそこにいたのに……。あの小さな料理の本？','灯と売れ筋の本を見ながら、今度の棚の並べ方を考えた。'],
      ['本のカバー、折り目がぴしっとそろうとうれしくない？','わかる！　最後にすっと表紙を入れる瞬間が好き。','灯と紙の端をそろえて、きれいにカバーを掛ける練習をした。'],
      ['「本屋さんの本」ばっかり集めた棚ってどうかな。','いいね。本屋が舞台の小説、一冊思い出したよ。','灯と本屋が出てくる物語を挙げていった。']
    ],
    yu:[
      ['お疲れさま。今なら窓際、二人分空いてるよ。','座ろう！　今日はずいぶん歩き回ったね。','悠と窓際でひと息ついた。通りを行く人をしばらく眺めた。'],
      ['この香り、何に似てると思う？　豆の袋にはチョコって書いてあるんだ。','うーん……焼きたてのパンにも似てるかも。','悠が豆の袋に二人の感想を書き込んだ。'],
      ['さっきの子、ココアの泡で立派なひげができてたね。','見た見た。お父さんにもおそろいのひげができてたよ。','悠と今日のお客さんの話で笑い合った。'],
      ['今日の店内の曲、閉店しても頭の中でずっと流れてるんだ。','もしかしてこれ？　さっきから口ずさんでたよね。','悠が口ずさむメロディーに合わせて、机の端でリズムを取った。']
    ],
    shiori:[
      ['今日の授業で一番盛り上がったの、私が計算を間違えたところだったよ。','みんな、ちゃんと聞いてたんだね。どこで気づいてくれたの？','栞が生徒のまねをして、二人で吹き出した。'],
      ['この別解、式が二行で済むんだよ。すごくない？','ほんとだ！　ここで先にくくるんだね。','栞と二通りの解き方を黒板に並べた。'],
      ['初めて手を挙げた子がいたの。何て言ってくれたと思う？','気になる！　授業中、いい顔してたのはそのせい？','栞がうれしそうに授業の様子を話してくれた。'],
      ['このプリント、裏側が真っ黒になるくらい計算してくれたんだ。','一回消した跡まで見えるね。ここ、何回も挑戦したんだなあ。','栞と答案の隅まで読み、返すときの一言を考えた。']
    ]
  };
  function breakScene(s,who){
    const shifts=s.flags['breaks_'+who]||0;
    return breakTalk[who][shifts%breakTalk[who].length];
  }
  const riverTalk={
    ito:[
      ['本を読んでたら、しおりが風で飛んでもうて。そっちに来てへん？','あ、足元にあるよ。何の本を読んでたの？'],
      ['この小説、最初の場面が鴨川なんよ。どの橋のことやろ。','ちょっと読んでみて。ここから見える橋かも。'],
      ['川の音を聞きながら本を読むと、同じところを何回も読んでしまうんよ。','わかる。気がついたら川のほうを見てるよね。']
    ],
    yu:[
      ['コーヒーを持ってきたんだ。カップ、もう一つあるよ。','いい香り！　じゃあ、隣に座ってもいい？'],
      ['あの橋まで歩かない？　向こう岸に小さな喫茶店を見つけたんだ。','行こう！　どんなお店か気になるな。'],
      ['あそこに座ると、川の音とギターの音がちょうど重なるんだ。','ほんとだ。次の曲もここで聴いていこうよ。']
    ],
    shiori:[
      ['さっきから飛び石を数えてるんだけど、渡るたびに一つずれちゃうの。','じゃあ、今度は二人で数えてみようか。'],
      ['あの橋、こっちから見ると三角形がいっぱいだね。いくつ見える？','えっ、大きい三角形も数えるの？　紙とペン、貸して！'],
      ['授業の準備でずっと座ってたから、少し歩きたくなって。一緒に行かない？','うん、行こう。今度はどんな問題を出すの？']
    ],
    gaku:[
      ['この前、ここで撮った鳥の写真、見ていかない？','見たい！　どんなふうに撮れたの？'],
      ['ほら、あのサギ。さっきからずっと片足で立ってるんだ。','あっ、今、足を入れ替えたよ！　撮れた？'],
      ['水面に映った雲を撮ってみたんだ。どっちが空か分かる？','うーん……あっ、こっちに小さな波がある！']
    ]
  };
  function riverScene(s,who){
    const scenes=riverTalk[who], index=(s.flags['riverChats_'+who]||0)%scenes.length;
    const [line,reply]=scenes[index];
    // Untimed encounters from older saves get a neutral opening. No extra rolls.
    const last=s.flags['lastMet_'+who];
    if(Number.isInteger(last) && s.week-last>=4 && s.flags.partner!==who)return ['あ、久しぶり！　'+line,reply];
    if(last===s.week-1 && index===0)return ['先週も会ったね！　'+line,reply];
    return [line,reply];
  }
  function encounter(s,logs,p,atWork){
    const first=!hasMet(s,p.id);
    const place=atWork?workplaces[p.id].place:'river';
    const line=atWork?(first?p.greeting:breakScene(s,p.id)[0])
      :!first?riverScene(s,p.id)[0]
      :p.id==='gaku'?'あの、鳥が飛ぶところ、見えました？　僕、水野岳です。ここでよく写真を撮ってるんです。'
      :p.id==='yu'?'すみません、ここ、座ってもいいですか？　コーヒーを飲みながら川を眺めたくて。'
      :'隣、空いてますか？　このベンチ、川がよく見えますね。';
    afterAction(s,logs,p.id,place,atWork?'シフトを終えたあとで':'河原のベンチで',line,first?'自己紹介する':'近況を話す',atWork?'workMeet':'walkMeet','wink');
  }
  // Each exercise has a matching opening, result and reaction, even after a reload.
  const exercises={
    rin:[
      ['この問題、一緒に解こか。ホワイトボードに書くね。','とホワイトボードに途中式を書き出した。二人で考えると、詰まっていたところが解けた。','あ、そっちの解き方でも同じ答えになるんや！'],
      ['ここ、右向きを正にしたんやけど、なんで最後だけ逆になるんやろ？','と力の向きを矢印で描き、符号が逆になった行を見つけた。','あっ、ここで座標の向きが変わってたんや！'],
      ['この波、端まで来たらどう跳ね返るんやった？　まず絵で描いてみよ。','と反射した波を描き、端を固定した場合と自由にした場合を比べた。','絵で見たら分かるね。端っこの動きが全然違う。'],
      ['大問一つ、時間を計ってみいひん？　よーい、始め！','と制限時間を決めて演習した。後回しにした小問も最後に解けた。','ふう、ぎりぎり！　見直す時間も欲しいなあ。']
    ],
    sora:[
      ['この磁性の問題、最後の一行が気になるな。ここ、どう読んだ？','と磁性の問題を解いた。説明し合ううちに、読み飛ばしていた条件に気づいた。','なるほど、あの条件はここで使うんやね。'],
      ['計算の前に、温度を上げたらどうなるか予想してみようよ。','と高温での振る舞いを予想してから、計算結果と照らし合わせた。','うん、ちゃんと予想した形になった！'],
      ['この電場、全部積分する必要あるかな。対称性が使えそうなんだけど。','と電荷を対にして、打ち消し合う電場の成分を探した。','この向きだけ残るんだ。ずいぶん式が短くなったね。'],
      ['この図の面積って、何を表すんだろう？　軸の単位から考えようか。','とグラフの面積を求めた。計算結果の単位も確かめた。','よし、積分する前に単位を確認しておいてよかった。']
    ],
    jun:[
      ['答えは合ったんだけど、途中式が違うんだ。そっちの解き方、聞かせてくれる？','に解き方を説明しているうちに、自分の考えも整理できた。','そっか、そこを先に計算したんだ。今度はそのやり方で解いてみるよ。'],
      ['僕が計算するから、途中でおかしいところがあったら止めてね。','の計算を追っていると、積分範囲の間違いに気づいた。','助かった。そこ、一人でやると毎回間違うんだよね。'],
      ['振り子の問題だ。糸の長さを変えたら、周期は何倍になると思う？','と振り子の運動方程式を立て、周期がどう変わるか求めた。','長さを四倍にして、やっと周期が二倍か。'],
      ['一回、答えを代入して確認しよう。最初の条件も満たしてるかな？','と解を元の式に戻し、初期条件を一つずつ確かめた。','よし、これで自信を持って次に進めるね。']
    ]
  };
  const explanations=[
    ['あれっ、ここからどうやって次の式になるの？　ちょっと教えて！','に途中式を一行ずつ説明した。質問に答えるうちに、自分が省略していた仮定にも気づいた。','ああ、そういうことか！　やっと式がつながった。ありがとう！'],
    ['この近似、どこまで使えるの？　式だけだと、いまいち分からなくて。','に近似の条件を説明した。具体的な数を入れて、誤差の大きさも確かめた。','どれだけ小さければいいか、数字で見ると分かりやすいね。'],
    ['ここでエネルギーが保存するのはどうして？　この力は仕事をしないの？','に力と速度の向きを図で示し、仕事がゼロになる理由を説明した。','ああ、直角だからか！　矢印を描くと一目で分かるね。'],
    ['この定数、どうやって決めた？　問題文のどこを使ったか教えて。','に境界条件の使い方を説明し、両端での値を一緒に確かめた。','両端の条件がどっちも要るんだね。やっと分かった！']
  ];
  function studyExchange(s,cmd,week){
    const peer=G.studyPartner(week);
    const teaching=cmd==='teach';
    const label=teaching?'同期に解き方を説明する':'同期と演習問題を解く';
    const pool=teaching?explanations:exercises[peer.id];
    const count=(s.history||[]).filter(entry=>entry.title===label && entry.week<week &&
      (teaching||G.studyPartner(entry.week).id===peer.id)).length;
    return pool[count%pool.length];
  }
  function run(s,id) {
    const [,cmd,who]=id.split(':');
    const f=s.flags;
    const logs=[];
    const restLine=lines=>lines[(s.history||[]).filter(h=>h.title===s.pending?.title && h.week<s.week).length%lines.length];
    switch(cmd) {
      case 'study':
      case 'teach': {
        const peer=G.studyPartner(s.week);
        const teaching=cmd==='teach';
        logs.push(familiarName(peer.id)+studyExchange(s,cmd,s.week)[1],
          G.add(s,'study',G.int(s,...withBook(s,teaching?ranges.teach:ranges.study))));
        if(teaching)logs.push(G.add(s,'talk',G.int(s,...ranges.teachTalk)));
        logs.push(bond(s,peer.id,G.int(s,...ranges.studyBond)),G.energy(s,-7));
        break;
      }
      case 'lounge': {
        const participants=s.pending?.participants ?? loungeParticipants(s);
        const names=participants.map(familiarName);
        logs.push(names.length?names.join('、')+'と居室でおしゃべりして過ごした。':'静かな居室で、ゆっくりお茶を飲んだ。',
          G.energy(s,G.int(s,...ranges.lounge)),...groupBonds(s,participants[0],participants));
        break;
      }
      case 'circle': {
        const page=f.circlePages||0;
        logs.push(readingCircle[page].result,G.add(s,'read',G.int(s,...readingCircle[page].read)),
          bond(s,who,G.int(s,...ranges.circleBond)),G.energy(s,-5));
        f.circlePages=page+1;
        if(who==='haru'){
          f.taReadWithHaru=(f.taReadWithHaru||0)+1;
          if(page===readingCircle.length-1)logs.push('論文の余白に、小さく「ここ、まだ分からん」と書き込んである。あとでもう一度読んでみよう。');
        }
        if(f.circlePages===readingCircle.length && s.week<WeekEvents.weeks.taPresentation){
          logs.push('次は「研究室」の「論文紹介」で、発表用のスライドを作ろう。');
        }
        break;
      }
      case 'taSlide': {
        const plan=taPlan(s);
        if(plan.slide || plan.remaining || plan.time<=0)break;
        f.taSlide=1;
        logs.push('論文紹介のスライドが完成した。図を大きく配置して、凡例に磁場の向きも書き添えた。',
          plan.time===1?'よし、発表に間に合った！':'7月第1週の発表まで、研究ノートで見返せる。',
          G.add(s,'talk',2),bond(s,'haru',2),G.energy(s,-5));
        break;
      }
      case 'visit': {
        logs.push(familiarName(who)+'と'+visitDialogue(s,who)[2]+'。',G.add(s,'exp',G.int(s,...ranges.visit)),bond(s,who,G.int(s,...ranges.visitBond)),G.energy(s,-4));
        if (receivesPastExam(s)) {
          afterAction(s,logs,who,'room','先輩から院試の過去問','これ、去年の院試の問題と、うちらで作った解答。同期のみんなで使ってな。','お礼を言って受け取る','pastExam','wink');
        }
        break;
      }
      case 'job': {
        const p=workFriend.find(v=>v.id===who);
        const job=workplaces[who],manager=managers.find(m=>m.id===job.manager);
        // A familiar coworker greets us on shift even if there is no break scene.
        if(hasMet(s,who)){
          f['lastMet_'+who]=s.week;
          if(who==='yu')f.sharedCafeShift=true;
        }
        const {base,bonus,perk,raise}=workShift(s,who,G.roll);
        s.money+=base;
        logs.push(p.place+'のバイトを終え、週給'+base.toLocaleString('ja-JP')+'円を受け取った。',G.energy(s,-10));
        // One conversation per shift even when several rewards coincide.
        if(bonus||perk||raise){
          const title=raise?'昇給のお知らせ':bonus?manager.name+'からのボーナス':job.perkTitle;
          const line=[bonus&&job.bonus,perk&&job.perkLine,raise].filter(Boolean).join('　');
          const action=perk?(job.coupon?'割引券を受け取る':'黒板でもう一度説明する'):'お礼を言う';
          const key=perk?(bonus?'jobBoth':'jobPerk'):bonus?'jobBonus':'jobRaise';
          afterAction(s,logs,manager.id,job.place,title,line,action,key,perk&&!raise?(job.coupon?'wink':'focus'):'joy');
        }
        if (G.roll(s)<(f['met_'+who]?.5:.72)) encounter(s,logs,p,true);
        break;
      }
      case 'buy': {
        const item=goodsById[who];
        const purchase=quote(s,who);
        if (!purchase || s.money<purchase.total || (item.passive&&hasAny(s,who))) return ['この品物は購入できません。'];
        s.money-=purchase.total;
        if(purchase.couponIndex>=0)s.items.splice(purchase.couponIndex,1);
        s.items.push({id:who,available:s.week+1});
        const detail=purchase.discounts.length?'（'+purchase.discounts.join('・')+'）':'';
        logs.push(item.name+'を'+purchase.total.toLocaleString('ja-JP')+'円'+detail+'で購入した。');
        break;
      }
      case 'sleep':logs.push(restLine(['目覚ましをかけずにぐっすり眠った。','布団の中で伸びをした。もう少し寝ていよう。','ひと眠りしたら、肩のこりも少し楽になった。']),G.energy(s,G.int(s,...sleepRange(s)))); break;
      case 'out': {
        logs.push(restLine(['川べりを歩いて、気分転換できた。','鴨川の流れを眺めていたら、ずいぶん時間がたっていた。','河原でサギが魚を狙っていた。つい立ち止まって見入ってしまった。']),G.energy(s,G.int(s,...ranges.out)));
        if(G.roll(s)<.68){
          const walkers=contacts.filter(p=>!p.meetAtWorkFirst || hasMet(s,p.id));
          encounter(s,logs,walkers[G.int(s,0,walkers.length-1)],false);
        }
        break;
      }
      case 'meet':{
        // An outing already committed in v110 can still finish on reload.
        if(who==='rin'&&f.partner!==who&&s.pending?.id!==id)return [];
        if(!hasMet(s,who)||s.money<300)return ['今回は出かけられなかった。'];
        if(id.endsWith(':rehearsal')){
          if(!canRequestRehearsal(s,who))return [];
          if(s.pending)s.pending.outing={who,scene:outingScene(s,who,id)};
          s.money-=300;
          const closeness=G.int(s,...ranges.meetBond)+1;
          logs.push(...practice(s,who,closeness),G.energy(s,G.int(s,...ranges.meet)));
          break;
        }
        const scene=outingScene(s,who,id);
        rememberOuting(s,who,scene);
        s.money-=300;
        logs.push(scene.result,bond(s,who,G.int(s,...ranges.meetBond)),G.energy(s,G.int(s,...ranges.meet)));
        break;
      }
      case 'consult': {
        const consult=consultation(s,who);
        logs.push(consult.result,...consultations[who].skills.map(skill=>G.add(s,skill,G.int(s,1,2))),
          bond(s,who,G.int(s,1,3)),G.energy(s,-5));
        if(consult.nextYear){f.nextYearPlan=true;break;}
        discussMethod(s,logs,who,consult.place);
        break;
      }
      case 'help': {
        const m=byId[who];
        logs.push(familiarName(who)+'と、試料の番号を一つずつ読み合わせた。二人でやると確認が早い。',G.add(s,'exp',G.int(s,...ranges.help)),bond(s,who,G.int(s,...ranges.helpBond)),G.energy(s,-6));
        discussMethod(s,logs,who,'lab');
        if(!isSenior(m)) f['helped_'+who]=true;
        break;
      }
      case 'studyStyle':
      case 'seminarStyle': {
        const action=personalities[s.player.personality][cmd];
        logs.push(action.result);
        for(const [key,[low,high]] of styleEffects(s,action))logs.push(G.add(s,key,low===high?low:G.int(s,low,high)));
        if(action.bond)logs.push(bond(s,G.studyPartner(s.week).id,G.int(s,...action.bond)));
        logs.push(G.energy(s,-action.cost));
        break;
      }
      case 'seminar': {
        logs.push('火曜午後のゼミに向け、途中式をノートに書き出した。',G.add(s,'study',G.int(s,...withBook(s,ranges.seminar))),G.energy(s,-5));
        const x=G.roll(s);
        if(x<.34) logs.push('参考文献までたどった。',G.add(s,'read',G.int(s,...ranges.seminarExtra)));
        else if(x<.64) logs.push(s.research.raw.length?'例題を自分のデータにあてはめられた。':'先行研究の図に、例題の解き方を当てはめてみた。',G.add(s,'analysis',G.int(s,...ranges.seminarExtra)));
        if(G.monthWeek(s.week).week===2)logs.push('今週は発表当番。準備しておいた式を黒板で説明できた。',G.add(s,'talk',G.int(s,...ranges.seminarExtra)));
        break;
      }
      case 'teacherLab': {
        f.facultyLab=true;
        logs.push(bond(s,facultyPartner(s),3));
        const task=teacherTask(s);
        logs.push('先生と実験ノートを開き、今日の測定条件を書き込んだ。',G.add(s,'exp',G.int(s,...ranges.teacher)));
        if(task) logs.push(...globalThis.Research.run(s,task.id));
        else logs.push('次にどの条件を変えるか、先生と相談した。',G.add(s,'analysis',2));
        discussMethod(s,logs,facultyPartner(s),'lab');
        break;
      }
      case 'lecture': {
        logs.push(s.week===14?'三日間の集中講義を受けた。黒板にずらっと並んだ式から、あの実験結果を説明できるんだ！':'集中講義で二つのグラフを見比べた。どちらの仮説が実験に合うか、見分け方が分かった。',G.add(s,s.week===14?'study':'analysis',G.int(s,...ranges.lecture)),G.add(s,'read',G.int(s,...ranges.lectureRead)),G.energy(s,-7));
        break;
      }
      default: throw new Error('Unknown campus action: '+id);
    }
    return logs.filter(Boolean);
  }
  function use(s,id) {
    const item=goodsById[id];
    if(!item)return ['その品物は見つからない。'];
    if(item.coupon)return [item.desc];
    if(item.passive)return ['これは持っているだけで役に立つ。'];
    const idx=readyIndex(s,id);
    if(idx<0)return ['今は使えるものがない。'];
    if(fullEnergyItem(s,item))return ['体力は満タンだ。'+item.name+'は取っておこう。'];
    s.items.splice(idx,1);
    const effects=item.energy?[G.energy(s,item.energy)]:Object.entries(item.useStats).map(([skill,[low,high]])=>
      G.add(s,skill,low===high?low:G.int(s,low,high)));
    return [item.name+(item.energy?'を食べた。':'を使った。'),...effects];
  }
  const fullEnergyItem=(s,item)=>Boolean(item?.energy && s.energy>=100);
  const choice=(id,label)=>({id:'campus:event:'+id,label});
  function offer(actor,place,title,text,choices) { return {actor,place,title,text,choices}; }
  function handMeDown(s){
    // The main action is already spent when the senior hands the book over.
    const exam=WeekEvents.nextExam(s);
    return exam && s.week<exam.week ? 'notes' : 'error-drill';
  }
  const campusReplies={
    theoryPair:'うん。ゼミが終わったら、黒板で一緒にこの式を追ってみよう。',
    theoryAsk:'うーん、途中で分からなくなった。一つ前の行から一緒に確かめてもいい？',
    theoryQ:'その仮定を外したら、この式はどうなるんだろう？',
    theoryNote:'ここまでは追えたんだけど、その次が分からなくて。この行に印をつけておこう。',
    theoryLunch:'明日のお昼、一緒にどう？　食べながらさっきの式の話もしようよ。',
    theoryTime:'先に板書を写してもいい？　手元で一行ずつ計算してみたいんだ。',
    theoryShare:'見学したとき、温度が下がる途中で抵抗がすっと落ちたんだ。思わず画面に顔を近づけたよ。',
    theoryReview:'このグラフ、一緒に見ようよ。式のどこがこの曲がり方に表れるんだろう。',
    late:'もう始まってた？　教えてくれてありがとう、すぐ行く！',
    transfer:'はい、手伝います。何から始めたらいいですか？',
    teacher:'この辺りの変化をもう少し見たいです。先生、次の測定をご一緒してもいいですか？',
    practice:'いいよ、最初から聞かせて。気になったところは最後にまとめて聞くね。',
    party:'行きます！　ちょうどお腹すいてたんです。',
    pastExam:'解答まであるんですね。ありがとうございます、同期にも声をかけます。',
    date:'うれしい。実は、ずっと好きだったんだ。これからも一緒にいよう。',
    friends:'伝えてくれてありがとう。これからも友達として仲良くしたいな。',
    cheer:'ありがとう。今日はもう少し自分で練習してみるよ。当日、応援してくれるとうれしいな。',
  };
  const declineReplies={
    transfer:'すみません、今日はここで失礼します。また手が要るときは声をかけてください。',
    teacher:'今日は自分で少し考えてみます。声をかけてくださって、ありがとうございます。',
    practice:'ごめん、今日は時間が取れなくて。今度ゆっくり聞かせて。',
    party:'すみません、今日は先に帰ります。また誘ってください！',
  };
  const workReplies={
    bookManager:{bonus:'ありがとうございます！　閉店までに新刊を並べ終えられてよかったです。',perk:'ありがとうございます。次に読みたい本、休憩のときに探してみます。'},
    cafeManager:{bonus:'ありがとうございます。あの混み方にはびっくりしました。',perk:'お向かいのお店で使えるんですね。ありがとうございます、今度寄ってみます。'},
    tutorManager:{bonus:'ありがとうございます。授業のあとも質問してくれて、うれしかったです。',perk:'はい。平方完成すると頂点が見えるところを、黒板で説明してみます。'},
  };
  const adviceReplies={
    mio:'図の説明に磁場の強さが書いてあります。向きは実験方法の方に載っていたんですね。',
    kei:'同じ名前の値でも、決め方が違うんですね。二つの式を並べてみます。',
    tsumugi:'私の試料と同じ向きか、図の注釈も読んでみます。',
    ritsu:'あ、ここです。ピークをどうフィットしたか、本文に書いてありますね。',
    chihiro:'あっ、線はここまで続いてますけど、実際に測った点は手前で途切れてますね。',
    haru:'この一文までは図から読み取れます。次の文で初めて著者の解釈が入ってますね。',
  };
  const helpReplies={
    study:'ありがとうございます。ここの途中式を一緒に見ていただけますか？',
    exp:'お願いします。先輩は作業を始めるとき、まずどこを確かめますか？',
    analysis:'お願いします。先輩なら、このグラフのどこから見ますか？',
    read:'ありがとうございます。図と本文を照らし合わせながら読んでみたいです。',
    talk:'お願いします。最初の図をどう説明するか、聞いていただけますか？',
  };
  function meetingReply(s,who,work,first){
    if(first){
      const intro=s.player?.name?s.player.name+'です。':'はじめまして。';
      if(work){
        if(who==='ito')return 'どうぞ、空いてます。'+intro+'よろしくお願いします。';
        if(who==='yu')return intro+'コーヒー、いただいてもいいですか？';
        if(who==='shiori')return intro+'栞さん、よろしくお願いします。授業のこと、いろいろ話せたらうれしいです。';
        return intro+'今日からよろしくお願いします。';
      }
      return who==='gaku'?'あ、今飛んでいった鳥ですか？　'+intro+'ここでよく撮ってるんですね。':
        'どうぞ、空いてますよ。'+intro+'この景色が好きで、つい長居しちゃうんです。';
    }
    if(!work)return who==='gaku'?'見たい！　どんなふうに撮れたの？':'うん、一緒に歩こう。今日はどうしてた？';
    return {ito:'覚えててくれたんだ。ありがとう、どんな本か教えて！',
      yu:'うん、少し休もう。今日は注文が途切れなかったね。',
      shiori:'こっちは先にグラフを描いてみたんだ。栞はどんな絵を描いたの？'}[who];
  }
  function localReply(s,who,question){
    const member=byId[who],origin=s.player?.origin;
    if(!member || !origin)return '帰省の話をしていると、地元の景色を思い出しますね。';
    if(cleanOrigin(origin)!==cleanOrigin(member.hometown)){
      const chat=nearbyChats[who];
      if(chat && question===chat[0])return chat[1];
      return isSenior(member)?'地図、開きますね。'+origin+'に帰るときは、この路線を使います。':
        '地図で見ると、この線だよ。'+origin+'に帰るとき、途中まで一緒かもね。';
    }
    return {mio:'琵琶湖の地図だと、こっち側です。先輩のご実家はどの辺りですか？',
      kei:'実家は地図でいうとこの辺りです。先輩の地元と近いですか？',
      tsumugi:'和歌山やと海の方へもよく行きました。先輩はどこが好きですか？',
      ritsu:'愛知のこの辺りです。先輩も帰省は名古屋経由ですか？',
      chihiro:'冬に帰ると、駅から見える山が真っ白なんです。先輩の地元はどうですか？',
      haru:'ちょっと地図を開きますね。実家はこの辺りなんです。先輩はどちらですか？',
      rin:'どっちかというとキタかな。梅田で待ち合わせると、まず出口の話になるよね。',
      sora:'よく乗ってたのは、この線だよ。もしかして同じ駅で降りてたかな？',
      jun:'福岡のこの辺だよ。もしかして、来たことある？',
      nagi:'奈良に帰るときはこの線だよ。今度、途中まで一緒に帰れたらいいね。'}[who];
  }
  function rehearsalInvitation(s,partner){
    const ito=partner==='ito', hasFigure=s.research.graphs.length>0;
    const hasSlides=hasFigure && s.research.slides>0;
    if(partner==='rin')return 'うち、初めて聞く人のつもりで聞くわ。最初に何が知りたかったんか、そこから話してみて。';
    return partner==='shiori'?(hasSlides?'最初の図、私に説明してみて。数学の授業のときみたいに、途中で質問してもいい？':
        'どんな疑問から始まった研究なの？　そこから教えてくれると、私もついていけそう。'):
        partner==='gaku'?(hasSlides?'そのスライド、図だけ先に見せて。何が伝わったか僕が話すから、言いたかったことと比べてみよう。':
        hasFigure?'ノートの図、一枚見せてもらっていい？　どこが面白いか、説明してみてよ。':
        'きみが一番面白いと思ってるのはどんなところ？　まず、そこが聞きたいな。'):hasSlides
        ? (ito?'そのスライド、私にも見せて。最初の一枚から話してくれたら、どこが気になったか伝えるよ。'
          :'スライドを見せながら、最初の一分だけ話してみる？　僕が時間を計るよ。')
        : (ito?'どんなことを調べてるか、私にも聞かせて。発表の最初に話すつもりで、ひとことだけでも。'
          :'一分だけ計るから、どんな研究をしてるか僕に話してみない？');
  }
  function practice(s,who,closeness){
    s.flags.partnerRehearsal='practiced';
    const slides=s.research.graphs.length && s.research.slides;
    s.flags.partnerRehearsalStage=slides?'slides':s.research.graphs.length?'figure':'intro';
    const note={
      rin:'奏恵に「最初に知りたかったんは何やった？」と聞かれた。その問いを冒頭に置くと、続きがすらすら出てきた。',
      shiori:slides?'栞に「この図、最初に見るのはどこ？」と聞かれた。まず、図のどこを見てほしいか伝えることにした。':
        '研究を始めたきっかけを話すと、栞が「それで何が分かったの？」と身を乗り出した。',
      gaku:s.research.graphs.length?'岳が'+(slides?'スライド':'ノート')+'の図を指さした。そこから結果を紹介すると、話の順番がすっと決まった。':
        '岳に「それに興味を持ったきっかけは？」と聞かれた。初めて不思議に思ったときの話から始めると、研究の動機が自分の言葉になった。',
      ito:slides?'灯に「今のひと言、最初に聞きたかったな」と言われた。説明の順番を入れ替えると、ぐっと話しやすくなった。':
        '「そのたとえ、最初に聞きたかったな」と灯が言った。たとえ話から始めると、ぐっと話しやすくなった。',
      yu:'悠が聞き手になって時間を計ってくれた。最初の一言をゆっくり話せるようになった。'
    }[who];
    return [note,G.add(s,'talk',2),bond(s,who,closeness)];
  }
  function rehearsalReply(s,who){
    if(who==='rin')return 'うん。まず、研究を始めたときの疑問から聞いてくれる？';
    if(who==='gaku' && s.research?.graphs.length && !s.research.slides)
      return 'うん。この図、まだノートにしかないんだけど、見ながら聞いてくれる？';
    if(!s.research?.slides || !s.research.graphs.length)return {
      ito:'ありがとう。うまく伝わるか、一つたとえ話をしてみてもいい？',
      yu:'ありがとう。一分たったら教えてね。',
      shiori:'うん。最初に、何が不思議だったかを話すね。',
      gaku:'うん、最初に面白いと思ったところから話してみるよ。'
    }[who];
    return {ito:'ありがとう。まず一枚目から話すね。どこが気になったか聞かせて。',
      yu:'うん、時計をお願い。最初の一分、聞いてもらえる？',
      shiori:'うん、最初の図から話すね。分かりにくかったら、途中でも聞いて。',
      gaku:'じゃあ、まずこの図だけ見てみて。何が目に入ったか知りたいな。'}[who];
  }
  function replyLine(s,scene,selected){
    const answer=typeof selected==='string'?scene.choices?.find(c=>c.id===selected)||{id:selected}:selected;
    if(!answer)return '';
    const id=answer.id,[,,key,who]=id.split(':');
    if(scene.type==='paperGuide')return scene.page===0 || answer.label==='図の並べ方を聞く'?
      '伝えたい結果を決めたら、図はどんな順に並べるといいですか？':
      '比べたい図が続けて見られると分かりやすいですね。ノートに順番を書いてみます。';
    if(scene.type==='divert')return id==='join'?'楽しそう！　ぜひ混ぜてください！':'誘ってくださってありがとうございます。今日は予定していた作業を進めます。';
    if(scene.type && scene.type!=='campus')return '';
    if(id==='help')return (scene.key==='paperAdvice' && adviceReplies[scene.actor]) || helpReplies[scene.helper?.key] || 'ありがとうございます。ぜひ一緒に見てください。';
    if(id==='shoulder-seen')return 'ほんとだ、抵抗が落ちる少し手前ですね。次に見比べられるように印をつけておきます。';
    if(scene.coaching){
      if(s.week>=51)return '次に試す条件も、ここに書いときます。';
      if(id==='repeat')return 'まずは同じ条件でもう一度測って、同じ形が出るか確かめたいです。';
      if(id==='fine')return '測定点を増やして、この辺りを詳しく見たいです。';
      if(id==='field')return '試料はそのままで、磁場だけ変えてみます。';
      if(id==='t1')return '同じ試料と磁場で、今度は磁化の回復を測ってみます。';
      if(id==='spectrum')return '同じ磁場でスペクトルも取って、ピークが分かれる温度を探してみます。';
      return {prep:'はい。次はどこから始めればいいか、ノートに書いておきます。',
        measure:'今日の設定を見返して、次に確かめるところを一つ書いておきます。',
        read:'この図で何を比べたのか、そこから一緒に見てもらえますか？',
        analysis:'元のデータと並べてみます。次にどの範囲を使うか、一緒に見てもらえますか？'}[scene.coaching] || '次に試すことを、今のうちに書いておきます。';
    }
    if(key==='party' && byId[who] && !isSenior(byId[who]))return '行こ行こ！　食べながら話の続き聞かせて。';
    if(key==='teacher'){
      if(s.week>=51)return 'はい。春のノートから読み返してみます。';
      if(!s.research.raw.length)return s.research.prepared?'はい。最初の測定条件を一緒に確認してもらえますか？':'お願いします。準備の手順を一つずつ教えてください。';
    }
    if(campusReplies[key])return campusReplies[key];
    switch(key){
      case 'madokaChat':return madokaTopics[who].reply;
      case 'book':
        return handMeDown(s)==='notes'?'ありがとうございます。次の勉強会で、同期と一緒に解いてみます。':
          'ありがとうございます。測定値のばらつきって、図にするときにいつも迷うんです。読んでみますね。';
      case 'later':{
        const invitation=scene.choices?.map(c=>c.id.split(':')[2]).find(key=>declineReplies[key]);
        // A dinner invitation can offer only the trip home when funds are low.
        if((invitation==='party' || answer.label?.includes('先に帰る')) && byId[scene.actor]?.year.startsWith('4回'))
          return '今日は先に帰るね。また今度、一緒に行こう！';
        if(invitation)return declineReplies[invitation];
        if(answer.label?.includes('先に帰る') || /ごはん|飲み会/.test(scene.title))return declineReplies.party;
        break;
      }
      case 'jobRaise':return 'ありがとうございます！　次のシフトも頑張ります。';
      case 'jobBonus':return workReplies[who]?.bonus || 'ありがとうございます。また次のシフトも頑張ります。';
      case 'jobBoth':case 'jobPerk':
        return (key==='jobBoth' && who==='tutorManager'?'ありがとうございます！　':'')+(workReplies[who]?.perk || 'ありがとうございます。');
      case 'workMeet':
        if(breakTalk[who] && scene.text===breakScene(s,who)[0])return breakScene(s,who)[1];
        return meetingReply(s,who,true,answer.label==='自己紹介する');
      case 'walkMeet':{
        if(answer.label!=='自己紹介する' && riverTalk[who]){
          const [line,reply]=riverScene(s,who);
          if(scene.text===line)return reply;
        }
        return meetingReply(s,who,false,answer.label==='自己紹介する') || '今日は会えてよかったです。';
      }
      case 'analysisIdea':
        if(!s.research.raw.length)return consultations[who] || (byId[who] && isSenior(byId[who]))?'隣り合う点の傾きを見るんですね。測定できたら、この方法を試してみます。':'隣り合う点の傾きを見るんだね。測定できたら試してみるよ。';
        if(consultations[who])return '縦軸の差を横軸の差で割るんですね。自分の測定でも傾きを図にしてみます。';
        return byId[who] && isSenior(byId[who])?'隣り合う点を結んだ線の傾きですね。自分のデータでも試してみます。':'隣り合う点を結んだ線の傾きか。自分のデータでも試してみるね。';
      case 't1tIdea':
        return consultations[who] || isSenior(byId[who])?'比例していれば、水平になりますね。':'比例していれば、水平になるね。';
      case 'linewidthIdea':
        if(who==='self')return '横軸を温度、縦軸を半値全幅にしてみよう。ピークが分かれたところは、いちばん外側の二点で測ろう。';
        return consultations[who] || isSenior(byId[who])?'両端の周波数の差が線幅ですね。温度ごとに並べて図にしてみます。':
          '両端の周波数の差が線幅だね。温度ごとに並べてみるよ。';
      case 'mentor':return who==='mio'?'今日はこの席なんですね。まず試料名と測定条件を確かめます。':'ここで線の間隔がどうなっているか気になります。少し拡大して見てもいいですか？';
      case 'local':return localReply(s,who,scene.text);
      case 'rehearse':return rehearsalReply(s,who) || 'ありがとう。発表の最初のところ、聞いてくれる？';
    }
    return byId[scene.actor]?.year?.startsWith('4回')?'うん、分かった。':'はい、分かりました。';
  }
  function originLine(s,m) {
    const a=cleanOrigin(s.player.origin), b=cleanOrigin(m.hometown);
    if (!a||!b) return '';
    if(a===b)return regionalLines[a] || ('同じ'+m.hometown+'出身なんや！　どの辺？');
    return neighbors[a]?.includes(b)?nearbyChats[m.id]?.[0]||'':'';
  }
  function rollFrom(s,list) { return list[G.int(s,0,list.length-1)]; }
  const fermiScenes=[
    ['フェルミ、石の上で何してるん？　あ、後ろ足を片方ずつ伸ばしてる。そんなにのんびりでええんや。','……ふう。フェルミを見てたら、自分も肩の力が抜けてきた。','水槽の前でひと息ついた。フェルミはまだ、のんびり足を伸ばしている。'],
    ['窓に夕日が当たって、水が天井に映ってる。フェルミ、その光を見てるん？','きれいやな。椅子をここまで持ってきてよかった。','日が沈むまで、フェルミの隣で揺れる光を眺めた。'],
    ['フェルミの甲羅、こうして見ると一枚ずつ模様が違うな。ちょっとノートに描いてみよかな。','あ、描き終わるまでこっち向いててくれた。モデルさん、おおきに。','ノートの余白にフェルミが一匹。小さなスケッチを眺めて、思わず頬がゆるんだ。'],
    ['今日はフェルミに、今週やったことを聞いてもらおかな。ええと、まずは……。','おっ、そこでうなずいてくれるん？　最後まで聞いてくれてありがとうな。','フェルミ相手に話していたら、頭の中まで少しすっきりした。'],
    ['あれ、いつもの石の上におらへん。……あ、向こうから泳いできた！','水の中やとこんなに速いんや。もう一周する？','窓辺でフェルミの小さな水泳大会を応援した。']
  ];
  const madokaTopics={
    notes:{label:'円の計算用紙を見せてもらう',reply:'もちろん！　その紙の束、全部手計算？　ちょっと見せてほしいな。',
      result:'円が広げた計算用紙で机がいっぱいになった。二人で式を追ううちに、苦手だった積分の解き方が分かった。',skill:'study'},
    theme:{label:'お互いの卒研の話をする',reply:'ちょうど円の研究のこと、聞いてみたかったんだ。そっちは何を計算してるの？',
      result:'円の描いた模型の絵の隣に、自分の実験の絵を描いた。絵があると、初めて聞く話もすっと頭に入ってくる。',skill:'talk'},
    figure:{label:'研究ノートの図を見せる',reply:'うん、ちょっとこの図、見てもらえる？　円ならどこが気になるかなって。',
      result:'「ここ、もう少し拡大したらどうなる？」円に言われて見直すと、気になる点が一つ見つかった。',skill:'analysis'},
    tea:{label:'お茶をいれて雑談する',reply:'いいよ、今お茶いれるね。そういえば、理論の部屋っておやつ置いてる？',
      result:'お互いの研究室のおすすめのおやつを教え合った。今度は一つずつ持ち寄って食べようと約束した。'},
    snack:{label:'この前のおやつの話をする',reply:'この前教えてくれたお菓子、食べてみたよ。あれ、ほんとに手が止まらないね。',
      result:'「やろ？　うちの研究室では一日もたへんのよ」二人で笑っていたら、肩の力が抜けた。'}
  };
  // Keep her schedule and small rewards independent from experiment success rolls.
  function madokaRoll(s){
    const rng={seed:s.cohortSeed^Math.imul(s.week+1,0x9e3779b9)};
    return {chance:G.roll(rng),energy:G.int(rng,3,5),bond:G.int(rng,2,4)};
  }
  function madokaVisit(s){
    const f=s.flags;
    const subject=s.week<WeekEvents.weeks.theme?'notes':s.research.graphs.length?'figure':'theme';
    const text=!f.theoryMet?'こんにちは、理論の湯川円です。こっちの研究室の人と話してみたくて。今、ちょっといい？':
      !Number.isInteger(f.madokaWeek)?'おじゃましまーす。計算に詰まって、ちょっと息抜きに来てん。今、しゃべっていってもいい？':
      'また来ちゃった。ずっと机に向かってたら、誰かとしゃべりたくなって。隣、空いてる？';
    return {key:'madokaVisit',title:'円が大部屋にやってきた',actor:'nagi',place:'room',pose:'normal',text,
      choices:[subject,f.madokaTea?'snack':'tea'].map(topic=>choice('madokaChat:'+topic,madokaTopics[topic].label))};
  }
  const saturdayCount=f=>f.saturdaySnacks??(Number.isInteger(f.saturdaySnackWeek)?1:0);
  const saturdayScenes=[
    ['土曜日だし、今日は静かかな。……あれ、先輩たち、こんなに来てる！',
      'おっ、土曜に来て偉いね。ちょうどお菓子を開けたとこやねん。ひとつどうぞ。',
      'ありがとうございます！　あとで休憩するときにいただきます。'],
    ['あれ、土曜日なのにホワイトボードが式でいっぱいや。今日は何の相談かな？',
      '計算の符号が合わへんから、みんなで見直しててん。土曜に来て偉いなあ。休憩しよか、お菓子あるで。',
      'いただきます！　マイナス一個、つい忘れちゃうんですよね。'],
    ['土曜の大部屋から笑い声がする。あ、机の真ん中にお菓子の山！',
      '今日はお土産が重なってん。土曜も頑張ってるきみの分、取っといたで。',
      'わあ、ありがとうございます！　このお菓子、前から食べてみたかったんです。'],
    ['今日は土曜日。ドアを開けたら、先輩たちが一斉にこっちを向いた。何やろ？',
      'ちょうど一個余ってて、じゃんけんするとこやったんよ。せっかく来たし、きみにあげよ。',
      'ちょうどいいところに来ちゃいましたね。ありがとうございます！']
  ];
  function inLab(id) {
    return !id.startsWith('campus:') || /^(campus:)(visit|circle|taSlide|help|consult|seminar|seminarStyle|lecture)(:|$)/.test(id);
  }
  const hasSeminar=w=>(w<18 && w!==11) || (w>=27 && w<WeekEvents.weeks.thesis && ![37,38,39,40].includes(w));
  function lateEvent(s,id,group){
    if(group==='rest'||id==='defense:slides'||id.startsWith('campus:meet:'))return null;
    const w=s.week,seminarWeek=hasSeminar(w);
    if(seminarWeek && w<18 && (w===1||w===12||(!s.flags.theoryMet&&w%5===2)))return null;
    const summerStudy=group==='study' && w>=18 && w<WeekEvents.weeks.entrance && !s.route;
    if((seminarWeek||summerStudy) && s.energy<26 && w%3===1 && G.roll(s)<.54) {
      if(summerStudy)return {...offer('jun','room','同期からの着信','院試の勉強会、始めてるで。今日はみんなで過去問の続きやる約束やったやろ？',[
        choice('lateStudy','過去問を持って合流する')]),reply:'あっ、もうそんな時間？　過去問持ってすぐ行く！'};
      return offer('jun','room','火曜日、午後の着信','もしもし？　もうゼミ始まってるで。今日の資料、きみの分も取っとくわ。',[
        choice('late','ゼミ室へ急ぐ')]);
    }
    return null;
  }
  function classmateConfession(s,id) {
    if(!canDate(s,'rin'))return false;
    if(id==='campus:help:rin')return true;
    if(id==='campus:lounge')return !!s.pending?.participants?.includes('rin');
    const cmd=id.split(':')[1];
    const together=cmd==='study'||cmd==='teach'||
      (['studyStyle','seminarStyle'].includes(cmd)&&personalities[s.player.personality]?.[cmd]?.bond);
    return !!together&&id.startsWith('campus:')&&G.studyPartner(s.week).id==='rin';
  }
  function event(s,id,group) {
    const f=s.flags;
    const w=s.week;
    const parts=id.split(':');
    const outing=id.startsWith('campus:meet:')&&(parts[2]!=='rin'||s.pending?.id===id);
    const suitor=outing?parts[2]:classmateConfession(s,id)?'rin':'';
    if(suitor&&canDate(s,suitor)) {
      const confession={
        rin:rinConfession,
        ito:'もうちょっと一緒に歩かへん？　……あのな、好きやねん。よかったら、私と付き合ってほしい。',
        yu:yuConfession(s),
        shiori:'帰り道、いつも短く感じちゃうんだ。……あのね、好きなの。私と付き合ってくれる？',
        gaku:'さっきから、どう切り出そうかって、そればっかり考えてた。……きみのことが好きだ。付き合ってほしい。'
      };
      return offer(suitor,'river','二人で歩いた帰り道',confession[suitor],[
        choice('date:'+suitor,'自分も好きだと伝える'),choice('friends:'+suitor,'友達として仲良くしたい')]);
    }
    const partner=f.partner;
    const withPartner=id==='campus:meet:'+partner;
    const resting=group==='rest'||(group===undefined&&['sleep','out','meet'].includes(parts[1]));
    if(partner && rehearsalSeason(w) && !f.partnerRehearsal && (!resting||withPartner)) {
      const when=w<40?'2月の卒論発表':'来月の卒論発表';
      const invitation=rehearsalInvitation(s,partner);
      const answers=[choice('rehearse:'+partner,'発表の出だしを聞いてもらう')];
      answers.push(choice('cheer:'+partner,'今日は応援だけお願いする'));
      return offer(partner,'river','卒論発表、練習してみる？',when+'、ここでちょっと練習していく？　'+invitation,answers);
    }
    // An outing can lead to a date. The rest of this pool assumes time spent on campus.
    // The year-end review and Christmas already follow this week's action.
    if(resting || w===WeekEvents.weeks.review)return null;
    const team=present(s);
    const seniors=team.filter(isSenior);
    const speaker=seniors.find(m=>m.id===parts[2])||seniors[0]||byId.mio;
    const seminarWeek=hasSeminar(w);
    if(seminarWeek && w<18 && (w===1||w===12||(!f.theoryMet&&w%5===2))){
      const special=personalities[s.player.personality]?.theory;
      if(f.theoryMet)return offer('nagi','room','火曜午後・合同ゼミのあと','抵抗がゼロになる瞬間って、画面で見るとどんな感じ？',[
        choice('theoryShare','見学したときの話をする'),choice('theoryReview','一緒にグラフを見返す')]);
      return offer('nagi','room','前期・理論グループとの合同ゼミ','さっき黒板でフーリエ変換したところ、追えた？　ここ、一行だけ一緒に見てくれへん？',[
        choice('theoryPair','ゼミのあとで一緒に式を追う'),choice('theoryAsk','一つ前の行に戻ってもらう'),...(special?[choice(special[0],special[1])]:[])]);
    }
    if(inLab(id)&&w>=28 && !f.transferRequest && (G.roll(s)<.12 || (w%8===7&&w<46))){
      return offer(speaker.id,'lab','帰り際、先輩からの頼みごと','今日、ヘリウムのトランスファー、手伝ってもらえる？',[
        choice('transfer:'+speaker.id,'トランスファーを手伝う'),choice('later','今日は切り上げる')]);
    }
    if(inLab(id)&&w>=28&&!f.teacherOffer&&!f.facultyLab && (G.roll(s)<.10||w===34)) {
      const teacher=w%2===1?'azusa':'prof';
      const text=w>=51?'もう年度末だね。一緒にノートを開いて、今年いちばん勉強になったことを振り返ってみようか。':
        !s.research.raw.length?(s.research.prepared?'準備ができたね。最初の測定は、一緒に条件を確かめながら進めようか。':
          '最初の測定、装置の準備から一緒にやってみようか。'):
        teacher==='azusa'?'この結果で気になるところに印を付けてみようか。次の測定、隣で一緒に見てもいい？':
          'この測定、もう少し細かく見たいところはどこ？　今度一緒に実験しようか。';
      return offer(teacher,'lab',byId[teacher].year+'から声がかかった',text,[
        choice('teacher:'+teacher,w>=51?'一年を振り返る':'一緒に実験する'),choice('later','今日は見送る')]);
    }
    // Leave student-room encounters for weeks without another queued conversation.
    const roomVisit=(group==='labEarly'||group==='research') && !s.pending?.postQueue?.length &&
      id!=='campus:lecture' && !id.startsWith('r:submit');
    if(roomVisit && !Number.isInteger(f.fermiWeek) && seniors.length && G.roll(s)<.4){
      return {key:'fermi',actor:speaker.id,place:'room',location:'学生部屋・窓辺の水槽',title:'窓辺の先住者',
        text:'あ、その石の上、見てみ。うちの研究室のカメで、名前はフェルミ。……ほら、こっち向いたで。',
        reply:'フェルミ、よろしくね。……あ、ほんとだ。こっち見てる！',
        choices:[choice('fermiHello','フェルミにあいさつする')]};
    }
    // Keep the room encounter's draw and spacing so skipping the scene
    // doesn't reroll other events. Only actual visits count for the reward.
    const beforeResearch=w<WeekEvents.weeks.theme;
    const lastVisit=(beforeResearch?f.roomDrawWeek:undefined)??f.saturdaySnackWeek??-4;
    if(roomVisit && seniors.length>=2 && w-lastVisit>=4 && G.roll(s)<.14){
      const host=rollFrom(s,seniors);
      if(beforeResearch){f.roomDrawWeek=w;return null;}
      const visits=saturdayCount(f);
      const [opening,text,reply]=saturdayScenes[visits?1+(visits-1)%(saturdayScenes.length-1):0];
      return {key:'saturdaySnack',title:'土曜日の研究室',place:'room',location:'土曜の学生部屋',
        opening,text,reply,openingLabel:'先輩にあいさつする',actor:host.id,pose:'joy',attendees:seniors.map(m=>m.id),
        choices:[choice('saturdaySnack','お礼を言って受け取る')]};
    }
    const inLounge=id==='campus:lounge';
    const socialTeam=inLounge?(s.pending?.participants||[]).map(id=>byId[id]).filter(Boolean):team;
    const socialVisit=inLab(id) || (inLounge && socialTeam.length>0);
    if(socialVisit&&w>1) {
      const recentLocal=Number.isFinite(f.localWeek)?w-f.localWeek<4:
        s.history?.some(entry=>w-entry.week<4 && entry.lines?.includes(localTitle));
      const locals=recentLocal?[]:socialTeam.filter(p=>originLine(s,p)&&!f['local_'+p.id]);
      const local=locals.find(p=>cleanOrigin(s.player.origin)===cleanOrigin(p.hometown))||locals[0];
      if(local && G.roll(s)<.32) return offer(local.id,'room',localTitle,originLine(s,local),[
        choice('local:'+local.id,'地元の話をする')]);
    }
    if(inLab(id)&&w>=30&&w%4===2 && G.roll(s)<.5) {
      const peer=rollFrom(s,team.filter(person=>person.year==='4回生'));
      return offer(peer.id,'room','大部屋の発表練習','今度使うスライド、ちょっと見てくれへん？',[
        choice('practice:'+peer.id,'話を最後まで聞く'),choice('later','次の機会にする')]);
    }
    const nearGroupOuting=[WeekEvents.springRecreationWeek(s),Seasonal.moonviewWeek,WeekEvents.weeks.recreationFall]
      .some(week=>w===week || w===week-1);
    if(socialVisit && w>2 && !nearGroupOuting && !(inLounge && Seasonal.title(w)) && (!f.partyWeek || w-f.partyWeek>=4) && G.roll(s)<.17) {
      const host=inLounge?socialTeam[0]:speaker;
      const attendees=socialTeam.map(m=>m.id);
      const choices=s.money>=500?[choice('party:'+host.id,host.name+'の隣に座る　¥500')]:[];
      choices.push(choice('later','今日は先に帰る'));
      const withOthers=attendees.some(id=>id!==host.id);
      const line=inLounge?'そろそろごはんの時間やね。このまま'+(withOthers?'みんなで':'二人で')+'食べに行かへん？　今日の定食、500円やで。':
        f.partyWeek?'あの喫茶店、まだ定食あるって。今日も500円やし、みんなでどう？':
        'このあと、みんなであの喫茶店に行くんよ。500円の定食、食べに行かへん？';
      return {...offer(host.id,'room','今日、ごはん行かへん？',line,choices),attendees};
    }
    if(inLab(id)&&!f.bookGift&&w>3&&G.roll(s)<.10) {
      const line=handMeDown(s)==='notes'?'院試の勉強に使った要点ノート、よかったらどうぞ。余白に解き方も書いてあるよ。':
        '測定を始めた頃に使った誤差解析のドリル、よかったらどうぞ。誤差棒の描き方を練習したページに、付箋を残しといたよ。';
      return offer(speaker.id,'room','机に置かれたお下がり',line,[
        choice('book:'+speaker.id,'お礼を言って受け取る')]);
    }
    if(roomVisit && Number.isInteger(f.fermiWeek) && w-f.fermiWeek>=3 && G.roll(s)<.22){
      const bite=G.roll(s)<.15;
      const sceneIndex=(f.fermiQuietVisits||0)%fermiScenes.length;
      const scene=fermiScenes[sceneIndex];
      const anotherBite=(f.fermiBites||0)%2;
      return {key:'fermi',actor:'self',place:'room',location:'学生部屋・窓辺の水槽',title:'帰る前に、フェルミのところへ',
        pose:bite?'worry':'rest',
        text:bite?(anotherBite?'あっ、また指をぱくっと！　フェルミ、そこまで首が伸びるんや……。':'あ、フェルミが水槽の縁まで来てる。……いたっ！　指先、ぱくっとやられた！'):scene[0],
        reply:bite?(anotherBite?'よし、今度こそガラス越しにあいさつしよう。':'びっくりした。次はちょっと離れたところから眺めよう。'):scene[1],
        choices:[choice(bite?'fermiBite':'fermiRest:'+sceneIndex,bite?'そっと手を引く':'もう少し眺める')]};
    }
    // A drop-in only fills a quiet week. She may already be here for the joint seminar.
    if(roomVisit && (f.theoryMet || w>=18) && !team.some(m=>m.id==='nagi') &&
       w-(f.madokaWeek??-6)>=6 && madokaRoll(s).chance<.28)return madokaVisit(s);
    return null;
  }
  function resolve(s,id) {
    const parts=id.split(':');
    const [cmd,who]=parts.slice(2);
    const f=s.flags;
    if(id==='divert' || id==='campus:event:divert'){
      const team=present(s),p=team.find(isSenior)||byId.mio,attendees=team.map(m=>m.id);
      return [familiarName(p.id)+'と組んで、'+otherNames(p.id,attendees)+'とカードゲームをした。予定していた作業は次の週に持ち越した。',
        ...groupBonds(s,p.id,attendees),G.energy(s,5)];
    }
    if(cmd?.startsWith('theory')){
      f.theoryMet=true;
      if(cmd==='theoryLunch'){
        const peers=present(s).filter(m=>!isSenior(m)).map(m=>m.id);
        return ['翌日、円とお昼を食べながら、昨日の式の続きを話した。'+otherNames('nagi',peers)+'も同じテーブルを囲んだ。',
          G.add(s,'talk',G.int(s,1,3)),...groupBonds(s,'nagi',peers)];
      }
      const answer={
        theoryQ:['円と仮定を一つずつ外してみた。どの項が消えるのか、やっと分かった。','read'],
        theoryNote:['円のノートと見比べて、どこでつまずいたか分かった。','analysis'],
        theoryTime:['大部屋の隅でゆっくり計算し直した。前のページで出てきた記号の意味も分かった。','study'],
        theoryShare:['抵抗が一気に下がったところを身ぶりで伝えると、円が目を輝かせた。','talk'],
        theoryReview:['黒板の式とグラフを見比べて、抵抗が急に下がるところを二人で考えた。','analysis'],
        theoryPair:['円と二人で、黒板の計算を一行ずつ確かめた。「そこ、実は自分も気になっててん」','study'],
        theoryAsk:['円が省略された途中式を書き足してくれた。これで次の行につながった！','study'],
      }[cmd];
      return [answer[0],G.add(s,answer[1],G.int(s,1,3)),bond(s,'nagi',G.int(s,2,4))];
    }
    switch(cmd) {
      case 'madokaChat':{
        const topic=madokaTopics[who];
        if(!topic || f.madokaWeek===s.week)return [];
        f.theoryMet=true;
        f.madokaWeek=s.week;
        if(!topic.skill)f.madokaTea=who==='tea';
        const reward=madokaRoll(s);
        return [topic.result,topic.skill?G.add(s,topic.skill,1):G.energy(s,reward.energy),bond(s,'nagi',reward.bond)];
      }
      case 'saturdaySnack':
        if(f.saturdaySnackWeek===s.week)return [];
        f.saturdaySnacks=saturdayCount(f)+1;
        f.saturdaySnackWeek=s.week;
        return [gift(s,'snack')];
      case 'catHello':
        if(f.campusCat)return [];
        f.campusCat=true;
        return ['シュレはひと声鳴くと、隣の棟に向かって歩いていった。'];
      case 'fermiHello':case 'fermiRest':case 'fermiBite':{
        if(f.fermiWeek===s.week)return [];
        f.fermiWeek=s.week;
        if(cmd==='fermiBite'){
          f.fermiBites=(f.fermiBites||0)+1;
          return ['フェルミに指先を噛まれて、少しひりひりする。',G.energy(s,-G.int(s,2,4))];
        }
        if(cmd==='fermiRest')f.fermiQuietVisits=(f.fermiQuietVisits||0)+1;
        const line=cmd==='fermiHello'?'先輩と並んで、しばらくフェルミの日なたぼっこを眺めた。':(fermiScenes[who]||fermiScenes[0])[2];
        return [line,G.energy(s,G.int(s,4,8))];
      }
      case 'jobRaise':{
        const worker=workFriend.find(p=>workplaces[p.id].manager===who);
        return worker?[worker.place+'のバイト、次から週給'+weeklyPay(s,worker.id).toLocaleString('ja-JP')+'円だ！']:[];
      }
      case 'jobBoth':return [...resolve(s,'campus:event:jobBonus:'+who),...resolve(s,'campus:event:jobPerk:'+who)];
      case 'jobBonus': {
        const manager=managers.find(m=>m.id===who);
        s.money+=jobBonus;
        return [(manager?.name||'店長')+'からボーナス'+jobBonus+'円を受け取った。'];
      }
      case 'jobPerk': {
        const job=Object.values(workplaces).find(j=>j.manager===who);
        if(!job)return [];
        if(job.coupon)return [gift(s,job.coupon)];
        return ['平方完成した式とグラフを黒板に並べた。頂点を読み取る仕組みが、自分でもよく分かった。',G.add(s,'study',G.int(s,1,3))];
      }
      case 'workMeet':case 'walkMeet':{
        const person=(cmd==='workMeet'?workFriend:contacts).find(p=>p.id===who);
        return person?meetup(s,person,cmd==='workMeet'):[];
      }
      case 'pastExam':
        if(f.pastExam)return [];
        f.pastExam=true;
        return ['解答付きの過去問を受け取り、同期と一年分を解いた。',G.add(s,'study',10)];
      case 'analysisIdea':
      case 'linewidthIdea':
      case 't1tIdea': {
        // Prior NMR saves can still be waiting on the old derivative prompt.
        const key=cmd==='t1tIdea'?'t1t':cmd==='linewidthIdea'?'linewidth':
          s.research.topic==='nmr'?LabIdeas.next(s):'slope';
        const learned=LabIdeas.accept(s,key);
        return learned?[learned]:[];
      }
      case 'mentor': {
        if((who!=='mio' && who!=='kei') || f['mentor_'+who])return [];
        f['mentor_'+who]=true;
        const preparation=who==='mio';
        const line=preparation?'遥先輩が椅子を引いてくれた。試料名と測定条件を自分で読み上げ、ノートの最初のページに記入した。':
          '図の一点を指して、自分の言葉で説明した。拓也先輩と一緒に、線を見比べて気づいたことを図の横に書き添えた。';
        return [line,G.add(s,preparation?'exp':'analysis',2),bond(s,who,2)];
      }
      case 'transfer':
        f.transferRequest=true;
        return ['先輩とヘリウムのトランスファーを終えた。',byId[who].name+'「これで明日からも測定続けられる。」',
          bond(s,who,G.int(s,3,5)),G.add(s,'exp',1),G.energy(s,-3)];
      case 'teacher':{
        if(s.week>=51)return ['先生と一年分のノートを読み返し、印象に残ったことを最後のページに書いた。'];
        f.teacherOffer=who==='azusa'?'azusa':'prof';
        const teacher=byId[f.teacherOffer];
        return [teacher.name.split(' ')[0]+'先生と一緒に実験する約束をした。'];
      }
      case 'local':
        f['local_'+who]=true; f.localWeek=s.week;
        return ['帰省の話から、地元のお店や学校の話になった。',bond(s,who,G.int(s,2,4))];
      case 'practice':
        return ['図を指しながら質問した。相手に伝える順番を考えるヒントになった。',bond(s,who,G.int(s,2,4)),G.add(s,'talk',2)];
      case 'party':{
        if(s.money<500)return ['今夜は帰宅した。'];
        s.money-=500; f.partyWeek=s.week;
        const attendees=s.pending?.id==='campus:lounge'?s.pending.participants:present(s).map(m=>m.id);
        const seat=familiarName(who);
        return [seat+'の隣に座った。'+(attendees.length>1?'みんなの話が面白くて、食べ終わったあともなかなか席を立てなかった。':'二人で定食を食べながら、さっきの話の続きをした。'),
          ...groupBonds(s,who,attendees)];
      }
      case 'book':
        if(f.bookGift)return [];
        f.bookGift=true;
        return [gift(s,handMeDown(s)),bond(s,who,1)];
      case 'rehearse':
      case 'cheer':{
        if(f.partner!==who || f.partnerRehearsal==='practiced')return [];
        const encouraged=f.partnerRehearsal==='cheered';
        if(cmd==='cheer'){
          if(encouraged)return [];
          f.partnerRehearsal='cheered'; f.partnerRehearsalWeek=s.week;
          const logs=[familiarName(who)+'が「当日、応援してるよ」と言ってくれた。',bond(s,who,1)];
          if(rehearsalSeason(s.week+1))logs.push('「1月末までなら、いつでも練習に付き合うよ。準備できたら声かけてね」');
          return logs;
        }
        if(encouraged && !canRequestRehearsal(s,who))return [];
        return practice(s,who,encouraged?1:2);
      }
      case 'date':
        if(!canDate(s,who))return [];
        f.partner=who; f.partnerSince=s.week; f['asked_'+who]=true;
        return [familiarName(who)+'と付き合うことになった。帰り道、二人で少し遠回りした。',bond(s,who,5)];
      case 'friends':
        if(!canDate(s,who))return [];
        f['asked_'+who]=true;
        return ['自分の気持ちを伝えた。'+familiarName(who)+'とは、これからもいい友達でいられそうだ。',bond(s,who,1)];
      case 'lateStudy':
        return ['最初の一問には遅れたけれど、同期が解き方を教えてくれた。',G.energy(s,-3)];
      case 'late':
        return ['最初の説明を聞き逃した。同期にノートを見せてもらい、なんとか追いついた。',G.energy(s,-3)];
      case 'later':
        return ['みんなにあいさつをして、今日はそのまま帰った。'];
      default:
        return [];
    }
  }
  function divert(s,id) {
    return inLab(id) && s.week>=3 && !id.startsWith('campus:taSlide:') && id!=='campus:lecture' && !/thesis|paper|submit/i.test(id) && s.week!==43 && s.week!==WeekEvents.weeks.review && G.roll(s)<.055;
  }
  globalThis.Campus={
    personalities,consultation,readingCircle,taPlan,taFigure,
    members,roster,profile,career,professor,shortName,familiarName,restoreRosterNames,visits,visitDialogue,facultyPartner,rankAttr,speakerId,speakerName,items,contacts,romanceCandidates,knownContacts,partnerOf,dateThreshold,hasMet,canDate,classmateConfession,rinConfession,yuConfession,romanceThreshold,present,loungeParticipants,loungeChat,chooseLoungeTopic,options,run,use,fullEnergyItem,event,lateEvent,resolve,divert,graduationFarewells,
    stores,stockedAt,itemDescription,managers,workplaces,weeklyPay,workShift,shiftLine,studyExchange,sale,saleWeeks,saleAt,currentSale,shopQuote,price,has,gift,mentorMilestone,actorName,bond,groupBonds,lecture,originLine,gainText,outingScene,partnerFarewell,replyLine,
  };
})();

