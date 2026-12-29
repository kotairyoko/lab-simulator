
/* 大学院生活　修士の奨学金・就職・申請書と、進学後も共通の買い物・生活 */
(function(){
  'use strict';
  const yen=n=>n.toLocaleString('ja-JP')+'円';
  // Each employer has its own question, practical answer with an example,
  // discussion answer, positive feedback and a takeaway for a missed offer.
  const firms=[
    {type:'中小企業',rate:70,names:['洛北精密工房','鴨川電子計測','葵坂光学'],strong:'exp',
     field:'測定器の組み立てから出荷前の検査まで、一台ずつ担当する',
     interviews:[
       ['昨日まで動いていた装置の値が、今日はおかしい。最初に何を確かめますか？','昨日の実験ノートを開きます','前回から変えたところを一つずつ調べます。',
        '同じ記録を仲間と見比べて、見落としがないかを確かめます。','うちでも、昨日の記録が故障の原因を教えてくれるんです','昨日と今日の記録を並べて、最初にどこを見るかまで言えばよかった。'],
       ['後輩に初めて装置を任せるとき、何を伝えておきますか？','正常なときの記録を一緒に見ます','異変に気づけるよう、何と比べるかを伝えます。',
        'ひと通り説明してから、後輩に手順を自分の言葉で話してもらいます。','その教え方、うちの新人にも試してみたいなあ','教えたあと、後輩に一人で試してもらうところまで話したかったな。'],
       ['検査に時間がかかると相談されました。どこから見直しますか？','まず一台、作業を見せてもらいます','記録をつけて、どの工程で手が止まるかを探ります。',
        '担当の方に、どの作業で迷うことが多いか聞きます。','検査をしている人と一緒に考えてくれるのは助かります','検査を早くしても見落としが増えないか。そこまで考えておこう。']
     ]},
    {type:'大企業',rate:55,names:['京阪材料産業','星河電機','西嶺半導体'],strong:'talk',
     field:'開発と製造の担当者がチームを組み、新素材の量産に取り組む',
     interviews:[
       ['あなたの研究を、別の部署の人に説明するとしたら、どんな工夫をしますか？','比較する図を一枚だけ用意します','どこが違うか、まず目で見て分かるようにします。',
        'どこで話が伝わらなかったかを質問から探り、説明を変えます。','製造の人にも、その説明なら伝わりますよ','図を見せる前に「ここを見てください」って、ひと言添えればよかったな。'],
       ['チームで意見が分かれたら、どうしますか？','それぞれの案で何が起きるか、図に描きます','予想が食い違うところをみんなで確かめます。',
        'どんな結果なら皆が納得できるかを話し合い、実際に試します。','意見が分かれたら一緒に試す。開発の現場でも大事なんです','意見を聞いたあと、どうやって一つの案に絞るか。そこが抜けてたな。'],
       ['専門の違う人と一緒に仕事をするとき、どんなことに気をつけますか？','同じ言葉が同じ意味か、まず確かめます','例えば「精度」という言葉を、具体的な数字に置き換えて話します。',
        'お互いの説明を言い換えてみて、分かったつもりになっていないか確かめます。','その気配り、開発と製造の打ち合わせでぜひ生かしてください','専門用語を一つだけ選んで、相手の言葉で言い直してみよう。']
     ]},
    {type:'研究職',rate:45,names:['六花先端物性研','青嵐デバイス研','水晶橋基礎研'],strong:'analysis',
     field:'材料の性質を調べ、得られた結果から次の実験を提案する',
     interviews:[
       ['予想と違う結果が出たとき、次の測定はどう決めますか？','文献と自分のデータを並べます','条件の違いを探し、気になるものから順に確かめます。',
        '別の解釈を聞いて、どちらが正しいかを見分けられる条件で測ります。','予想が外れた先に、研究の種があるんですよね','結果が予想とずれたとき、何を最初に疑ったか。そこを話したかった。'],
       ['実験に使える時間が一日だけあるとしたら、何を優先しますか？','解釈を絞り込める測定を優先します','仮説によって結果が大きく違う条件を探します。',
        '共同研究者に、今いちばん判断に迷っている点を聞いて決めます。','限られた時間で何を測るか。うちも毎日その相談です','測りたいものを話すだけで時間切れか。後回しにする理由も整理しよう。'],
       ['一つだけ傾向から外れた測定値があります。そのデータ、どう扱いますか？','元の記録を調べて、同じ条件でもう一度測ります','何が起きたかを調べた経緯も含めて報告します。',
        'その一点も図に残し、似た例がないか周りに聞いてみます。','あの一点を気にしてくれる人を探していたんです','測り直しても同じ値だったらどうするか、もう一歩考えられたな。']
     ]}
  ];
  // Answers and their first-day callbacks share one source. The interviewer
  // has already scored the candidate. Neither choice consumes another draw.
  const questions=['失敗した試作はどう扱いますか？','学会発表の機会はありますか？'];
  const companyStories={
    洛北精密工房:[
      ['動かなかった一号機、今も研修で分解してもらっています。','研修の机に「一号機」と書かれた箱。面接で聞いたあの装置だ。ねじを一本ずつ外した。'],
      ['使い手の先生と一緒に、装置の工夫を発表します。','面接で聞いた共同発表の打ち合わせに出た。先生の原稿に、うちの組立図が載っていた。']],
    鴨川電子計測:[
      ['故障する直前の波形を残します。新人の目って、意外なところに気づくんですよ。','最初に渡されたのは、面接で聞いた故障直前の波形。端に小さな山を見つけた。'],
      ['春の計測の研究会は、新人が一つずつ実演を担当します。','面接で聞いた春の研究会。テーブルの前で、一人目のお客さんを待った。']],
    葵坂光学:[
      ['外した部品も捨てません。別の光学系で使えますから。','面接で聞いた部品棚を開けた。古いレンズに、ぴったりのホルダーが見つかった。'],
      ['まずは光学の支部会で、短い発表をしてみませんか。','面接で誘われた支部会に申し込んだ。五分の持ち時間に何を残すか、先輩と図を選んだ。']],
    京阪材料産業:[
      ['試作品と一緒に、作った日の炉の記録を保管します。','面接で聞いた炉の記録。試作品の番号をたどると、冷却の途中で一度だけ温度が上がっていた。'],
      ['製造部と開発部で一緒に予稿を書きます。','面接で聞いた予稿の打ち合わせ。製造の先輩が描いた工程図を一枚目にした。']],
    星河電機:[
      ['月に一度、うまくいかなかった試作だけを持ち寄る日があります。','面接で聞いた試作の持ち寄り会。「それ、うちでも困ってたよ」と隣の部署から声がかかった。'],
      ['社内の発表会で他部署の意見を聞いてから、学会に出します。','面接で聞いた社内発表会で質問が相次いだ。学会に持っていく図が一枚増えた。']],
    西嶺半導体:[
      ['良品と並べて断面を撮ります。同じ倍率で、です。','面接で聞いた二枚の断面写真を重ねると、端の一層だけ厚みが違った。'],
      ['特許の出願を済ませてから発表できます。','面接で聞いた出願が済んだ日、知財の方から「もう学会に出せますよ」と電話があった。']],
    六花先端物性研:[
      ['狙いと違う物質ができたら、別の用途がないかみんなで考えます。','面接で聞いた用途探しの会に出た。隣の班が探していたのは、まさにその物質だった。'],
      ['共同研究先の学生と、発表を分けて申し込むことがあります。','面接で聞いた共同研究先の学生と、二つの発表の題名を並べて考えた。']],
    青嵐デバイス研:[
      ['設計図の余白に、次に変えたいところを一つ書いて残します。','面接で聞いた設計図の余白に「角を丸くしたら？」と手書きの文字。次の試作に取り入れた。'],
      ['国際会議の前には、英語で質問し合う練習会があります。','面接で聞いた英語の練習会。聞き取れなかった質問を、先輩が今度はゆっくり繰り返してくれた。']],
    水晶橋基礎研:[
      ['予想と合わなかった条件も、次の人が検索できるように残します。','面接で教わった検索画面を開くと、五年前に同じことを考えた人がいた。さっそく連絡した。'],
      ['発表したい研究会を、自分で探して提案できます。','面接で聞いたとおり、小さな研究会を自分で選んだ。申込書の所属欄に初めて会社の名前を書いた。']],
    葵精機:[
      ['使いづらかったところを、お客さんに赤いテープで示してもらいます。','面接で聞いた赤いテープが、試作機のつまみに巻かれていた。手袋をして回すと、理由が分かった。'],
      ['展示会の実演も、技術発表も、作った人にお願いしています。','面接で聞いた実演の日。説明台に立つと、自分の作った部品を真っ先に指さす人がいた。']],
    鞍馬計器:[
      ['失敗を再現できる手順が分かったら、出荷前の検査に加えます。','面接で聞いた検査表に、自分の試作から見つけた確認項目を一行追加した。'],
      ['計測の研究会に、毎年交代で発表に出ています。','面接で聞いた研究会の当番表に自分の名前があった。去年の担当者が予稿を貸してくれた。']],
    西都化学:[
      ['うまくいった日も含めて、原料のロットをたどります。','面接で聞いた原料の台帳を開くと、二つの工場で同じ日にロットが切り替わっていた。'],
      ['工場の技術者にも入ってもらって、一緒にポスターを作ります。','面接で聞いたポスター作り。工場の技術者が持ってきた写真を真ん中に置いた。']],
    鳴滝電工:[
      ['作った順番は崩しません。途中で何が変わったか見たいので。','面接で聞いた試作品の列を前に、一つずつ製造時刻を読み上げた。'],
      ['同業の技術者が集まる分科会で、評価の方法を発表します。','面接で聞いた分科会で、同じ評価法を使う人と試料の固定方法について話し込んだ。']],
    桜坂材料研:[
      ['研究室ごとに見方が違うので、試料を半分に切って隣にも渡します。','面接で聞いた半分の試料。隣の研究室から、こちらで見落としていた小さなピークの図が届いた。'],
      ['大学との共同研究なら、まず両方のメンバーで発表練習をします。','面接で聞いた発表練習。画面の向こうの院生から、いちばん答えにくい質問が飛んできた。']],
    山科基礎研:[
      ['作る前の予想と並べて、次の研究テーマを探します。','面接で聞いた予想の紙を広げた。外れたところに丸をつけると、先輩が「そこ、続けてみる？」。'],
      ['基礎研究の成果は、若手が主役のシンポジウムにも出します。','面接で聞いた若手シンポジウム。壇上から客席を見ると、大学の頃の同期が手を振っていた。']],
    洛北計測:[
      ['納品後の修理で役立つので、最初の不具合も写真に残します。','面接で聞いた修理の写真帳を持って、先輩と初めて納品先を訪ねた。'],
      ['使ってくださる方の事例を、許可をいただいて研究会で紹介します。','面接で聞いた事例発表の準備が始まった。使い手の方と、どの写真なら載せられるか相談した。']]
  };
  function askCompany(s,name){
    if(!Object.hasOwn(companyStories,name))return;
    MX.ask(s,'examiner','最後に、こちらに何か質問はありますか？',
      questions.map((label,i)=>({id:'life:question:'+i,label,config:{name}})),'classroom',name+'　面接の終わりに');
  }
  function companyReply(s,name,i){
    if(!Object.hasOwn(companyStories,name)||!questions[i])return;
    const career=s.m.doc?.career||s.m.career;
    const answer=companyStories[name][i];
    const [reply,firstDay]=answer;
    (career.questions??={})[name]={question:questions[i],reply,firstDay};
    MX.say(s,'examiner',reply,'classroom',name+'　面接の終わりに');
  }
  function offerNote(c,name){
    const row=c.questions?.[name];
    return row?'\n'+row.question+'　「'+row.reply+'」':'';
  }
  // The research internship, its interview and the September choice use
  // the same assignment. Employers, interview odds and skills stay shared.
  const modeling={
    field:'材料の性質を計算し、実験で確かめる候補を絞り込む',
    interviews:[
      ['計算が予想と違ったら、まず何を確かめますか？','条件を絞って手計算と比べます','答えの分かる場合に戻って、式とプログラムを確かめます。',
       '違う解釈ができないか相談し、二つの予想が分かれる条件を探します。','予想が外れた先に、研究の種があるんですよね','何を確かめれば原因を絞れるか、もう少し具体的に話したかったな。'],
      ['計算機を一日だけ使えるなら、何を優先しますか？','仮説の違いが出る条件を先に試します','予想が大きく分かれるところに絞って計算します。',
       '実験チームが次の候補を決めるのに、どの結果が必要か聞いてみます。','その一日で何を決めたいか。うちも毎日その相談です','何を後回しにするか、理由も一緒に伝えたかったな。'],
      ['一つだけ傾向から外れた計算結果があります。どう扱いますか？','入力値と収束の記録を調べます','初期条件を変えても同じ解になるか確かめます。',
       'その一点も図に残して、別の解が出たことはないか周りに聞いてみます。','あの一点を気にしてくれる人を探していたんです','計算をやり直しても同じ値だったらどうするか、もう一歩考えられたな。']
    ]
  };
  const assignment=(m,f)=>m.lab==='theory'&&f.type==='研究職'?modeling:f;
  const theoryIntern=[
    '候補物質ごとに計算条件を並べた表を見せてもらった。来週の打ち合わせで、次にどの条件を試すか、自分も一案出していいんだって。',
    '圧力を変えて計算しようと提案したら、「その結果で、どの物質を作るか決められる？」と聞かれた。計算の先には、結晶を育てる人がいるんだ。'
  ];
  // Offers are an interview history. They remain on the record after the
  // September decision, but are no longer open choices.
  const allInterned=c=>firms.every((f,j)=>c.interns.includes(j)||c.pending===j);
  const allInterviewed=c=>firms.every((f,j)=>c.attempts[j]>=f.names.length);
  const firmFor=name=>firms.find(f=>f.names.includes(name));
  const staying=m=>!m.career.noDegreeJob&&!!(m.career.deferred||m.thesis?.failed||m.done&&!m.completed||m.career.route==='job'&&!m.career.company);
  function careerLabel(m){
    const c=m.career;
    if(m.recoveryEnding)return '療養のため休学';
    if(c.offerReview?.status==='choice')return '内定先へ返事';
    if(c.noDegreeJob)return '就職（修士号なし）';
    if(staying(m))return '来年度も修士課程';
    if(c.route==='phd')return '博士進学';
    if(c.route==='job')return c.company;
    return c.offers.length?'内定 '+c.offers.length+'社':'就活・申請';
  }
  function careerRecord(m){
    const c=m.career,records=[];
    const revoked=c.offerReview?.status==='revoked'?c.offerReview.name:'';
    if(m.recoveryEnding){
      records.push('療養のため休学');
      if(revoked)records.push('内定取り消し　'+revoked+'（修士号の取得が条件）');
      else if(c.company)records.push('休学前の内定先　'+c.company);
      if(c.route==='phd')records.push('休学前の希望進路　博士後期課程');
    }else if(c.offerReview?.status==='choice')records.push(c.company+'から修士号なしでも入社可能との連絡。返事を考えている。');
    else if(staying(m)){
      records.push('来年度も修士課程を継続');
      if(c.route==='phd')records.push('希望進路　博士後期課程');
      if(revoked)records.push('内定取り消し　'+revoked+'（修士号の取得が条件）');
      if(c.route==='job')records.push(c.company?(c.deferred||m.thesis?.failed?'修了時期の相談先　':'内定先　')+c.company:'就職活動を継続');
      if(c.deferred&&c.nextRun)records.push('来年度の測定計画　'+c.nextRun);
    }else if(c.route==='phd')records.push('博士後期課程に進学');
    else if(c.company)records.push('就職先　'+c.company+(c.noDegreeJob?'（修士号を取らずに入社）':''));
    if(c.beamPair){
      records.push((c.noDegreeJob?'研究室に残す測定案　':'比較条件　')+MEvents.beamPairLabel(c));
      if(c.beamDraft)records.push('施設利用申請書の下書き　'+c.beamDraft);
    }
    if(c.offers.length){
      records.push((c.route?'これまでの内定':'内定')+'　'+c.offers.length+'社');
      const others=c.offers.filter(name=>name!==c.company&&name!==revoked);
      if(others.length)records.push((c.route?'辞退　':'')+others.join('、'));
      for(const name of c.offers)if(c.questions?.[name])records.push(name+offerNote(c,name));
    }
    return records.join('\n');
  }
  function offerDescription(m,name){
    const c=m.career,f=firmFor(name);
    const day=MX.at(2,10,1);
    const date=m.w<day?'10月第1週に内定式。':m.w===day?'今週の内定式に出席する。':'内定式は終了。採用担当の方から個別に説明を受ける。';
    return (f?f.type+'　'+assignment(m,f).field+'。':'')+date+(c.offers.length>1?'ほかの内定は辞退する。':'')+offerNote(c,name);
  }
  const grants={
    grow:{name:'GROW',open:[1,2,3],due:[1,3,4],result:[2,6,4],rates:[0,50,80,100]},
    dc1:{name:'学振DC1',open:[1,3,2],due:[2,5,4],result:[2,9,4],rates:[0,0,20,40]}
  };
  const drafts=['未着手','初稿を書き終えた','推敲済み','業績を追記済み'];
  const dcAdvice=(lv=0,last=false,easy=false)=>lv>=2?'':easy?(lv?'初稿ができたので、このまま提出できる。':'初稿を書けば1週で応募できる。'):lv?'初稿だけでは採択されない。推敲にあと1週必要。':
    last?'今週は初稿まで。提出はできても採択されない。':'採択を目指すなら、初稿と推敲で最低2週。';
  // DC1 and DC2 both need a first draft and a revision. Count an
  // actual booking, never a possible facility visit, as a lost slot.
  function dcConflict(s,lv,due){
    if(lv||s.flags?.superEasy||s.m.w!==due-1)return '';
    const event=MX.reservedWeek(s,due);
    return event?'来週は'+event+'。空きは今週の1週だけ。参加を取り消さないと推敲できず、初稿で自動提出され、採択されない。':'';
  }
  const bookBonus={read:3,figure:2};
  const stock=[
    ['thMath','数学の専門書','book',4000,-1,'手計算の成功率＋7ポイント'],
    ['thField','場の理論の教科書','book',5600,-1,'計算のひらめきと網羅計算の発見率を上げる'],
    ['thMatter','物性理論の専門書','book',5300,-1,'文献調査の成功率＋6ポイント、文献読解力の成長を助ける'],
    ['thNum','数値計算の専門書','book',4800,-1,'数値計算の成功率＋7ポイント'],
    ['thCode','プログラミングの専門書','book',3500,-1,'数値計算の成功率＋4ポイント'],
    ['thMonitor','高性能モニター','general',6800,-1,'解析の成功率＋7ポイント'],
    ['thDual','デュアルモニター','general',10500,-1,'解析の成功率＋4ポイント、再解析時の図Lv.＋1'],
    ['thKeys','高性能キーボード','general',4200,-1,'計算作業の消費体力を2軽減'],
    ['thWS','高性能ワークステーション','instruments',30000,-1,'同時に実行できる数値計算＋1。学内計算機の混雑時も使用可'],
    ['thGPU','GPU搭載計算機','instruments',36000,-1,'3週以上の数値計算を1週短縮'],
    ['thBoard','大型ホワイトボード','general',6200,-1,'解析のひらめき率＋12ポイント'],
    ['thChalk','高級チョーク','general',1600,-1,'計算と解析でひらめきやすくなる'],
    ['read','英語論文の読み方','book',6000,4,'文献読解力（文献調査時） +'+bookBonus.read],
    ['reply','査読返信の実例集','book',8000,1,'軽微な修正（Minor）の返答と再投稿を1週で完了'],
    ['figure','物性データの図解法','book',10000,2,'図Lv.（解析・再解析時） +'+bookBonus.figure+'。同じ図に1回まで'],
    ['mug','保温マグ','general',4800,-1,'解析・論文執筆・査読対応時の体力消費 −2（査読の追加実験は対象外）'],
    ['recorder','小型レコーダー','general',8000,3,'学会の発表練習では想定質問と回答例、公聴会の通し練習では答え方のヒント。どちらも1回消費'],
    ['tools','精密工具セット','general',10000,4,'測定開始時の基本成功率 +10ポイント'],
    ['scope','デジタルマイクロスコープ','instruments',30000,-1,'試料の表面を拡大して確認できる。測定準備が成功しやすくなる'],
    ['logger','多チャンネルデータロガー','instruments',36000,-1,'温度や電圧の記録を自動化。測定中の体力消費が減る'],
    ['amp','低雑音プリアンプ','instruments',48000,-1,'微弱な信号を拾いやすくなり、難しい条件でも測定の成功率が上がる'],
    ['station','波形解析装置','instruments',60000,-1,'重なった信号を分けて調べられる。再解析で図の完成度が大きく上がる'],
    ['luxkit','先輩の実験工具一式','flea',18000,3,'測定時の基本成功率 +20ポイント、実験力 +2','この箱と一緒に何回出張したかなあ。下の段、開けてみ。ちっちゃいドライバー、これが意外と役に立つねん。'],
    ['pc','研究用パソコン','flea',20000,3,'解析・再解析時に図Lv. +2、解析力 +2','修論の図、全部こいつで描いてん。「最終版」って名前のファイル、十個くらいできたけどな。'],
    ['tablet','液晶ペンタブレット','flea',24000,3,'学会・修論・公聴会の発表資料の作成・改善時にスライドLv. +2、発表力 +2','学会前に概念図を描き直してな。電車の中でまで色塗ってたわ。替え芯も付けとくで。']
  ].map(([id,name,store,price,charges,desc,line])=>({id,name,store,price,charges,desc,line}));
  // Use the B4 effect text when the action is unchanged. Shop and bag
  // share these descriptions, including the current training adjustment.
  const labGoods={
    practice:'学力（院生ゼミ参加時） +1',
    kit:'実験力（試料準備時・測定終了時） +1',
    graphbook:'解析力（解析・再解析時） +1'
  };
  const priority={kit:'luxkit',tools:'luxkit',graphbook:'pc',figure:'pc','slides-guide':'tablet'};
  const chanceOnly=new Set(['thMath','thNum','thCode','thMonitor','tools']);
  const noEffect=(s,x)=>!!s.flags?.superEasy&&chanceOnly.has(x.id);
  // Equipment still counts towards the shop achievement. The beamline amp
  // also helps acquire a second direction independently of the success roll.
  const cappedDevice=(s,id)=>!!s.flags?.superEasy&&(id==='scope'||id==='amp'&&s.m.lab!=='beam');
  function description(s,x){
    if(cappedDevice(s,x.id))return '成功率はすでに100％。購入は装置の実績に反映されます';
    if(s.flags?.superEasy&&x.id==='amp')return '成功率はすでに100％。一度の施設実験で2方向を測りやすい';
    if(s.flags?.superEasy&&x.id==='thDual')return '成功率はすでに100％。再解析時の図Lv.＋1';
    if(s.flags?.superEasy&&x.id==='tools')return '成功率はすでに100％。この難易度では自動使用しません';
    if(x.id==='amp'&&s.m.lab==='beam')return '微弱な信号を拾いやすくなり、測定の成功率が上がる。一度の施設実験で2方向を測りやすい';
    if(x.id==='scope'&&s.m.lab==='macro')return '結晶の表面や形を細かく確認できる。試料合成と測定準備の成功率が上がる';
    if(x.useStats){
      const values=Object.entries(x.useStats).map(([key,range])=>{
        const [lo,hi]=range.map(n=>MX.advanced(s,key,n));
        return [G.names[key],'+'+lo+(hi===lo?'':'～+'+hi)];
      });
      return values.length===1?values[0].join('（使用時） '):values.map(v=>v.join(' ')).join('・')+'（使用時）';
    }
    let effect=labGoods[x.id]||x.desc;
    if(s.flags?.superEasy&&x.id==='luxkit')effect='成功率はすでに100％。測定時に実験力 +2';
    if(noEffect(s,x))return '成功率はすでに100％。この難易度では効果なし';
    if(x.id==='thMatter')effect='文献調査の成功率＋6ポイント。文献読解力の基本上昇量＋1。「英語論文の読み方」と併用可';
    if(x.id==='thMatter'&&s.flags?.superEasy)effect='文献調査で文献読解力＋3。「英語論文の読み方」と併用可';
    if(x.id==='thKeys'&&s.flags.hard)effect='計算作業の消費体力を2〜3軽減';
    if(x.id==='read'){
      const base=bookBonus.read;
      const actual=s.flags.superEasy?'+'+G.growth(s,base):s.flags.superHard?'+1〜+2':'+'+base;
      effect='文献読解力（文献調査時） '+actual;
      if(s.flags.superHard||s.flags.superEasy)effect+='（基本 +'+base+'、難易度補正後の目安）';
    }
    if(x.id==='reply')effect+='。文献読解力 +'+MX.advanced(s,'read',2);
    if(x.id==='slides-guide')effect='発表力（'+(s.m.doc?'学会資料':'学会・修論の本番資料')+'の作成・改善時） +1';
    // These items add to the action's total before rounding. Figure/slide
    // levels and success-rate bonuses are independent of skill growth.
    if((s.flags.superEasy||s.flags.superHard)&&['practice','kit','graphbook','slides-guide','luxkit','pc','tablet'].includes(x.id)){
      effect=effect.replace(/\+(\d+)$/,(_,base)=>s.flags.superEasy?
        '+'+G.growth(s,Number(base))+'（基本 +'+base+'）':
        '基本 +'+base+'（行動の上昇分と合計してから半減）');
    }
    if(x.id==='recorder'&&!s.m.doc)effect='発表練習・修論の通し練習で想定質問と回答例を確認できる';
    if(x.id==='thKeys'&&(s.flags.superHard||s.flags.superEasy))effect='計算作業の消費体力を'+MX.energyCost(s,2)+'軽減';
    if(x.id==='mug')effect='解析・論文執筆（'+(s.m.doc?'博論':'修論')+'を含む）・査読対応時の体力消費 '+(s.flags.hard?'−2～−3':'−'+MX.energyCost(s,2))+'（査読の追加実験は対象外）';
    if(x.id==='tweezers'){
      const reduction=s.flags.hard?'試料準備時は体力消費 −3、通常の実験では −2～−3':
        '試料準備と通常の実験で体力消費 −'+MX.energyCost(s,2);
      effect=reduction+'。実験は同条件で別試料の抵抗・磁化を測るときのみ。査読専用の追加実験は対象外';
    }
    if((x.id==='figure'||x.id==='pc')&&s.m.lab==='beam')effect+='。光電子分光の図は再解析時のみ';
    if(x.id==='read'&&s.m.lab==='theory')effect+='。「物性理論の専門書」と併用可';
    const other=priority[x.id];
    if(other&&has(s,other))effect+='。'+find(other).name+'の使用時は重複しません';
    return effect;
  }
  function usageLabel(item){
    if(item.charges>0)return (item.id==='reply'?'専用コマンド':'自動')+'・'+item.charges+'回';
    return item.passive||item.charges===-1?'常時':'持ち物で使う';
  }
  function toggleLabel(id,on){
    if(id==='reply')return on?'専用コマンドを非表示にする':'専用コマンドを表示する';
    return on?'自動使用を止める':'自動使用を再開';
  }
  const find=id=>stock.find(a=>a.id===id);
  const campus=()=>globalThis.Campus?.items||[];
  // The two shops share B4 inventory, while graduate books and equipment have
  // charges. A freshly bought four-use book is one book, not four items.
  function inventory(s){
    const counts={};
    for(const {id} of s.items||[])counts[id]=(counts[id]||0)+1;
    for(const [id,item] of Object.entries(s.m.life?.goods||{}))if(item.left)counts[id]=1;
    return counts;
  }
  const itemName=id=>(find(id)||campus().find(x=>x.id===id))?.name;
  // Campus items retain their original absolute week across graduation.
  // The academic sale calendar repeats each spring, but item dates do not.
  const inventoryWeek=s=>s.week+s.m.w-1;
  const ready=(s,item)=>(item.available??0)<=inventoryWeek(s);
  const monthKey=m=>m.y*100+m.month;
  const terms={job:'就職',phd:'博士進学',unsure:'悩んでいる'};
  const pick=(id,label,desc)=>({id:'life:'+id,label,desc:desc||''});
  const menu=(group,id,label,desc,disabled,free=false)=>({...pick(id,label,desc),group,disabled:disabled||undefined,free});
  function init(s){
    Object.assign(s.m,{
      career:{route:'',company:'',intent:'',offers:[],interns:[],attempts:[0,0,0],pending:null},
      loan:false,waiver:'',grow:'未申請',dc1:'未申請',
      life:{paid:0,receipt:0,decided:false,goods:{},flea:'',store:'book',applications:{grow:0,dc1:0},seenWeek:0}
    });
  }
  function has(s,id,week=s.m.w){
    const item=s.m.life?.goods?.[id];
    return !!item && item.left!==0 && item.from<=week && item.on;
  }
  function recorderNote(s,hearing=false){
    const item=s.m.life?.goods?.recorder;
    if(!item)return '小型レコーダーがあれば質疑の予習もできる。';
    const effect=hearing?'答え方のヒント':'想定質問と回答例';
    return '小型レコーダー　残り'+item.left+'回。'+(has(s,'recorder')?'1回使って'+effect+'を確認する。':
      item.left?'今回は使用しない。':'');
  }
  function use(s,id){
    if(!has(s,id))return false;
    const item=s.m.life.goods[id];
    if(item.left>0) item.left--;
    return true;
  }
  const useBook=(s,id)=>bookBonus[id]&&use(s,id)?bookBonus[id]:0;
  // Keep the interview weighting independent of the scholarship assessment.
  const credited=m=>globalThis.MEvents?.creditedTalks?.(m)||m.talks||[];
  function interviewBonus(m){
    const papers=m.papers||[],talks=credited(m);
    const first=papers.reduce((n,p)=>n+(p.first?({review:5,minor:5,major:5,accepted:15,published:20}[p.status]||0):0),0);
    const co=Math.min(12,papers.filter(p=>!p.first&&p.status==='published').length*6);
    const talk=Math.min(24,talks.reduce((n,t)=>n+(t.international?12:8),0));
    return Math.floor(Math.min(60,first+co+talk+(talks.some(t=>t.award)?8:0))/6);
  }
  // Compare authored results at the defense. Do not re-score when later papers appear.
  const publicationBonus={'PRL':3,'Phys. Rev. Lett.':3,'Nature Communications':5,'Science Advances':6,'Nature Physics':7,'Nature':10,'Science':10};
  function researchScore(m){
    let first=0,co=0,domestic=0,international=0,prize=0;
    for(const p of m.papers||[]){
      if(p.first){
        if(p.status==='published'||p.status==='accepted')
          first+=(p.status==='published'?9:7)+(publicationBonus[p.journal]||0)+MX.editorsBonus(p);
        else if(['review','minor','major'].includes(p.status))first+=2;
      }else if(p.status==='published')co=Math.min(12,co+3+MX.editorsBonus(p));
    }
    for(const t of credited(m)){
      if(t.international)international=6;
      else domestic=Math.min(6,domestic+2);
      if(t.award)prize=Math.min(9,prize+3);
    }
    const talk=domestic+international;
    return {first,co,talk,prize,total:Math.min(60,first+co+talk+prize)};
  }
  const seniorDefense=m=>MX.at(1,2,m.lab==='macro'?2:1);
  function waiverThesisAdvice(s){
    const m=s.m,t=m.thesis;
    if(m.y<2)return MEvents.thesisHint(s);
    if(m.w>=MEvents.deadlines(s).defense)return '今日は修論発表。図を指して、結論を支える根拠を説明しよう。';
    if(!t.submitted&&t.progress<4){
      if(MScience.thesisFigures(s).length<2)return MEvents.thesisBudget(s)?.text||MEvents.thesisHint(s);
      return '修論の図がそろった。提出までに残り'+(4-t.progress)+'章を書き上げよう。';
    }
    if(!t.slides||t.draft)return t.draft?'修論の図をスライドの構成案に入れて、発表資料を仕上げよう。':'修論の図を使って、発表資料を作ろう。';
    return MEvents.canRehearse(s)?'修論の図から、質問に答える練習をしよう。':'修論発表の流れを確認しよう。';
  }
  function waiverProgress(s){
    const m=s.m;
    if(m.done||!m.loan||m.doc||m.w<seniorDefense(m)||m.waiver||m.thesis?.failed||!defenseExpected(s))return null;
    // Reuse the actual ledger. Don't guess the defense mark or a result.
    const r=researchScore(m),papers=m.papers||[];
    // Attendance, credit and a remaining registration slot are different facts.
    const intl=(m.talks||[]).find(t=>t.international);
    const remaining=(m.meetings?.list||[]).filter(e=>e.day>m.w&&e.day<MX.at(2,2,1)&&
      (e.status==='present'||e.status==='open'&&e.invite>=m.w));
    const upcoming=remaining.find(e=>e.international);
    const domestic=remaining.find(e=>!e.international&&!e.fixed);
    const onward=domestic?(domestic.status==='present'?'次の'+domestic.name+'に向けて、資料に加えられる新しい結果があるか確認しよう。':domestic.name+'で発表できる新しい結果を整理しよう。'):'';
    const stage=r.total<10?'これから':r.total<25?'少しずつ蓄積':r.total<40?'順調に蓄積':'充実';
    const rating=(score,high)=>score>=high?'充実':score?'実績あり':'これから';
    const first=papers.some(p=>p.first&&['accepted','published'].includes(p.status))?rating(r.first,18):r.first?'査読中':'これから';
    const record='筆頭論文　'+first+'　／　共著　'+rating(r.co,6)+'\n学会発表　'+rating(r.talk,6)+'　／　受賞　'+rating(r.prize,6);
    const note=intl?'\n国際会議では発表済み。同じ成果でも国内と国際でそれぞれ1件として扱う。':'';
    const next=m.thesis?.submitted||m.w>=MX.at(2,12,1)?waiverThesisAdvice(s):
      papers.some(p=>p.first&&['minor','major'].includes(p.status))?'査読の返事が届いている。修正点を確認して再投稿しよう。':
      papers.some(p=>p.first&&p.status==='draft')?'書きかけの原稿がある。図と主張を確認して投稿しよう。':
      !r.first?'まずは筆頭論文を目指そう。手元の図で何が言えるか、先生に相談してみよう。':
      !r.talk&&!upcoming?onward||waiverThesisAdvice(s):
      !r.co?'共同研究や共著の依頼が来たら、引き受けてみよう。':
      r.total>=60?'業績は十分にそろった。修論の発表と質疑に力を入れよう。':
      !intl&&upcoming?(upcoming.status==='present'?'国際会議は申込済み。発表資料と英語の説明を確認しよう。':'新しい成果が出たら、国際会議での発表も考えてみよう。'):
      '次の筆頭論文に向けて、まだ発表していない結果を整理しよう。';
    return ['奨学金の返還免除　業績の目安・'+stage,record+note+'\n'+next+'\n最終審査には修論発表と質疑の評価も入る。'];
  }
  function exemption(s){
    const m=s.m;
    if(!m.loan || m.waiver || !m.thesis?.presented)return;
    const r=researchScore(m),def=Math.min(40,Math.max(0,Math.floor(m.thesis.score||0)));
    m.life.assessed=r;m.waiverScore=def+r.total;
    m.waiver=m.waiverScore>=70?'全額免除':m.waiverScore>=50?'半額免除':'免除なし';
    const [notice,reply]={
      '全額免除':['奨学金の返還は、全額免除に決まりました。おめでとう！','……全額ですか？　やったー！　ありがとうございます！'],
      '半額免除':['奨学金の返還は、半額免除に決まりました。おめでとう！','半分も免除になるんですね。ありがとうございます！　ほっとしました。'],
      '免除なし':['残念ですが、今回は返還免除の対象になりませんでした。','……そっか。帰ったら、返還の予定を確認しておこう。']
    }[m.waiver];
    const intro=MX.say(s,'prof','それでは、奨学金の返還免除審査の結果をお伝えします。','classroom','返還免除の審査');
    // Show the achievement only as the player advances to the result.
    if(m.waiver==='全額免除')MX.achieve(s,'loan-full',intro);
    MX.say(s,'prof',notice,'classroom','奨学金の返還免除').waiverResult=m.waiver;
    MX.say(s,'me',reply,'classroom','発表を終えて');
  }
  const defenseExpected=s=>globalThis.MEvents?.defenseExpected?.(s)??!s.m.thesis?.failed;
  function deposit(s){
    const m=s.m,l=m.life;
    if(m.fundingStopped||m.week!==1||!m.loan||l.receipt===monthKey(m)||l.paid>=24)return;
    l.receipt=monthKey(m);l.paid++;
    MX.gain(s,'money',2000);
    const message={
      1:'最初の奨学金が振り込まれた。生活費を取り分けると、手元には2,000円。これからは毎月初めに入るんだ。',
      12:'今月も生活費を引いて2,000円。通帳をさかのぼると、最初の振込がもう一年前のことだ。手元に残った分は一年で24,000円か。',
      23:'今月も、生活費を引いて2,000円。来月の振込で最後だ。',
      24:'最後の奨学金が振り込まれた。生活費を引いて月に2,000円。二年間で48,000円、ずいぶん助かったなあ。'
    }[l.paid];
    if(message)MX.say(s,'',message,'home','奨学金　'+l.paid+'回目の振込');
  }
  const eligible=m=>m.career.intent==='phd'||m.career.intent==='unsure';
  const published=(m,id)=>m.papers.some(p=>p.status==='published'&&(id==='grow'||p.first));
  // The September decision takes precedence over the player's M1 intentions.
  const firstDC2=m=>!m.doc&&m.career.route==='phd'&&!m.career.deferred&&!m.thesis.failed&&m.dc1!=='採択';
  const available=(m,g)=>m.w>=MX.at(...g.open)&&m.w<=MX.at(...g.due);
  function openDeadlines(m,easy=false,through=m.w){
    if(!eligible(m))return [];
    return Object.entries(grants).filter(([,g])=>MX.at(...g.open)<=through&&m.w<=MX.at(...g.due)).map(([id,g])=>({
      id:'life:grant:'+id,name:g.name,open:MX.at(...g.open),due:MX.at(...g.due),need:(easy||id==='grow'?1:2)-m.life.applications[id]
    }));
  }
  // A conference reserves the final writing slot. A possible trip does not
  // reserve it until departure is confirmed, so warn before both choices.
  function beamGrantGuide(lv,easy,meeting=true){
    if(lv>=2||easy&&lv)return '今の原稿で提出できるね。';
    if(easy)return meeting?'出張なら第2週、研究会なら第3週までに初稿を書いておこう。':'施設実験に出るなら今週中に初稿を書いておこう。';
    const stay=meeting?'研究会なら':'出張を見送れば';
    if(lv===1)return '施設実験なら今週中に推敲を済ませよう。'+stay+'来週も推敲に使えるよ。';
    return '施設実験なら今週中に書けるのは初稿まで。採択に必要な推敲が間に合わないよ。'+stay+'今週は初稿、来週は推敲に使えるね。';
  }
  function grantConflict(m,day,when,easy=false){
    if(day!==MX.at(...grants.dc1.due)||!eligible(m)||m.life.applications.dc1===3)return '';
    const lv=m.life.applications.dc1,draft=lv>0;
    if(when==='meeting'&&m.lab==='beam')return '　学振DC1の締切と同じ週だよ。'+beamGrantGuide(lv,easy);
    if(easy){
      if(when==='meeting')return '　学振DC1の締切と同じ週だよ。'+(draft?'今の原稿で提出できるね。':'第3週までに初稿を書けば提出できるよ。');
      if(when==='confirm')return draft?'　学振DC1は今の原稿で提出できるよ。':'　このまま出発すると、学振DC1は応募できないよ。';
    }
    if(when==='meeting')return '　学振DC1の締切と同じ週だよ。'+(lv>=2?'今の原稿で提出できるね。':
      draft?'参加するなら、第3週までに推敲を済ませよう。':'参加するなら今週は初稿、来週は推敲にあてよう。');
    if(when==='confirm')return draft?'　出発すると、学振DC1は今の原稿で提出になるよ。'+(m.life.applications.dc1===1?'初稿のままだと採択されないよ。':''):'　このまま出発すると、学振DC1は応募できないよ。';
    if(lv===1&&!easy)return '　来週末は学振DC1の締切だよ。今の初稿のままでは採択されないよ。推敲するなら出張を見送って、今週中に直そう。';
    return '　来週末は学振DC1の締切だよ。'+(draft?'出張中は申請書を直せないけど、大丈夫？':'応募するなら、今回は出張を見送って申請書を書く時間を取ろう。');
  }
  const dueMeeting=(m,due)=>m.meetings?.list.find(e=>e.day===due&&['present','listen'].includes(e.status));
  function deadlineText(s,id){
    const m=s.m;
    const g=grants[id],lv=m.life.applications[id],intro=g.name+'は今週末が締切。';
    const occupied=MX.committedWork(m);
    if(id==='dc1'&&s.flags?.superEasy){
      if(lv)return intro+'初稿はできている。このまま提出しよう。';
      return intro+(occupied?'今週は'+occupied+'で申請書を書けない。今回は応募できないな……。':'今週中に初稿を書けば間に合う。');
    }
    if(occupied)return intro+'今週は'+occupied+'で申請書を開けない。'+(lv?'準備しておいた原稿で提出だ。':'白紙のままでは提出できないな……。')+(id==='dc1'&&lv===1?'初稿のままでは採択されない。':'');
    if(id==='dc1'&&!lv)return intro+'今週中に初稿を書けば提出できるけど、推敲が間に合わない。初稿のままでは採択されない。';
    if(id==='dc1'&&lv===1)return intro+'初稿はできた。採択を目指すなら今週中に推敲しよう。';
    return intro+['まだ白紙だ。今週中に書けば間に合う。','初稿はできている。最後にもう一度、声に出して読んでみよう。',published(m,id)?'推敲は済んだ。掲載された論文も書き足しておこう。':'推敲は済んだ。この原稿で提出しよう。','論文の書誌情報まで確認できた。あとは提出を待つだけだ。'][lv];
  }
  function grantGuide(s){
    const m=s.m;
    if(m.doc||!eligible(m)||m.force)return '';
    for(const [id,g] of Object.entries(grants)){
      const due=MX.at(...g.due),lv=m.life.applications[id];
      if(lv===3||lv===2&&!published(m,id))continue;
      if(m.w===due)return deadlineText(s,id);
      if(id==='dc1'&&s.flags?.superEasy&&lv)continue;
      const meeting=dueMeeting(m,due);
      if(m.w===due-1&&meeting)
        return '来週は'+meeting.name+'。'+g.name+'の申請書を'+['書き始める','推敲する','仕上げる'][lv]+'なら今週が最後だ。'+(id==='dc1'&&!lv&&!s.flags?.superEasy?'採択を目指すなら、参加を取り消して推敲の時間も取ろう。':'');
      if(id==='dc1'&&m.lab==='beam'&&m.w===due-2&&lv<2)
        return '学振DC1の締切は5月第4週だ。'+beamGrantGuide(lv,s.flags?.superEasy,!!meeting||m.meetings?.list.some(e=>e.day===due&&e.status==='open'));
      if(meeting&&m.w===due-2&&lv===0)
        return g.name+'の締切は'+meeting.name+'の週だ。今から初稿を書いておけば、来週は推敲に使える。';
    }
    return '';
  }
  // The final beamtime has passed. Keep the student's intended career
  // without promising either employment or admission in the coming spring.
  function postponedChoices(c){
    return [...c.offers.map((name,i)=>pick('finish:'+i,name+'に修了時期を相談する','今年度の修了が難しいことを伝え、今後の応募について尋ねる。')),
      pick('finish:phd','修了後の博士進学を目指す','来年度の測定と修論を優先する。'),
      pick('finish:none','来年度に就職活動をやり直す','今年の応募先に事情を伝え、修論と並行して就職先を探す。')];
  }
  const postponePrompt=c=>'春からも研究室で一緒に続けよう。'+(c.offers.length?'内定先には私からも説明するよ。':'')+'修了した後のことは、今どう考えてる？';
  const postponeReply=c=>c.company?c.company+'に、修了が一年延びることを伝えます。緊張するので、先生にも同席していただけますか。':
    c.route==='phd'?'修論を仕上げたら、博士に進みたいです。来年の実験から、もう一度考えてきます。':'来年もう一度、就職先を探します。まずは次の施設実験の予定を押さえます。';
  const employerReply=c=>c.company+'の採用担当の方に、先生と一緒に電話した。「ご連絡ありがとうございます。修了の見通しが立った頃に、改めてご相談ください」';
  function contactEmployer(s){
    const m=s.m,c=m.career;
    if(!c.deferred||!c.company||c.called||m.w<MX.at(2,10,1))return;
    c.called=m.w;
    MX.say(s,'me',employerReply(c),'room','採用担当の方へ');
  }
  // The September decision can be queued after the October week has started.
  function meetEmployer(s){
    const m=s.m,c=m.career,day=MX.at(2,10,1);
    if(m.w<day||c.welcomeWeek||c.route!=='job'||!c.company||c.deferred||m.thesis.failed)return;
    c.welcomeWeek=m.w;
    if(m.w===day){
      MX.say(s,'me','「来春からお世話になります、'+s.player.name+'です！」\n'+c.company+'の名札を下げて、隣の人と交わした最初の会話は「修論、いつ締切ですか？」だった。','classroom','内定式');
    }else{
      MX.say(s,'me',c.company+'の採用担当の方が、内定式の資料を送ってくれた。電話で自己紹介をして、入社までに準備することを一つずつ確かめた。','room','内定先からの個別連絡');
    }
    MX.gain(s,'talk',2);
  }
  // September's chosen employer is the only offer still open. The early
  // beamtime call is preliminary. Save this answer before showing the scene,
  // so reloading any line cannot change the company's decision.
  function reviewOffer(s){
    const m=s.m,c=m.career,name=c.company;
    if(m.doc||m.done||m.y!==2||!m.thesis?.failed||!name||c.route!=='job'||c.offerReview)return;
    const research=firmFor(name)?.type==='研究職';
    const keep=!research&&MX.roll(s)<.5;
    c.offerReview={name,w:m.w,status:keep?'choice':'revoked'};
    MX.say(s,'prof',(c.called?'前に相談した':'内定先の')+name+'に、今年度は修了できないことを伝えよう。私も隣にいるからね。','room','内定先への連絡');
    MX.say(s,'me','お世話になっております。'+s.player.name+'です。'+(c.called?'先日ご相談した件ですが、':'')+'今年度は修士課程を修了できなくなりました。春からの採用について、ご相談させてください。','room',name+'に電話');
    if(!keep){
      c.company='';
      MX.say(s,'examiner','ご連絡ありがとうございます。'+(research?'研究職は':'この職種は')+'修士号の取得が条件ですので、残念ながら今回の内定は取り消しになります。','room',name+'の採用担当者');
      MX.say(s,'examiner','面接で聞いた研究のお話、覚えていますよ。ぜひ最後までやり遂げて、修士号を取ってください。応援しています。','room',name+'の採用担当者');
      MX.say(s,'me','「応援しています」って、電話を切る前にもう一度言ってくれた。……先生、来年こそ修論を発表して、修士号を取りたいです。','room','もう一年、研究室で');
      return;
    }
    MX.say(s,'examiner','実は、面接のときに話してくれたことを、配属先の人もよく覚えていてね。修士号がなくても、ぜひ春からうちに来てほしいんです。','room',name+'の採用担当者');
    MX.ask(s,'me','春から働く道も残った。あと一年かけて修士号を取る道もある。どう返事をしよう？',[
      pick('withoutDegree:work',name+'で働く','3月で修士課程を退学し、修士号を取らずに入社する。'),
      pick('withoutDegree:stay','内定を辞退して修士号を目指す','M3に進み、修論と就職活動にもう一年取り組む。')
    ],'room','内定先への返事');
  }
  const internships={
    theory:{actor:'prof',
      opening:'こんなに日程が埋まってるの？　計算機の予約表かと思ったら、もうインターンの予定なんやね。',
      advice:'研究室で身につけたこと、別の場所でどう使えるか見ておいで。長い計算なら、出かける前に流しておこうか。'},
    home:{actor:'azusa',
      opening:'何の予定表を見てるの？　……え、もうインターン？　最近、就活始まるの早くない？　ついこの前、入学式やったやん。',
      advice:'そら悩むよねえ。どんな仕事か、見に行ってから考えてもええんちゃう？　実験と重なりそうなら早めに相談してな。'},
    macro:{actor:'prof',
      opening:'夏の予定、もう決めてるの？　……えっ、インターン？　ついこの前、研究室の顔合わせをしたところやのに、もう就活か。',
      advice:'気になる会社なら、実際に見てくるとええよ。実験の予定は一緒に考えよう。日程が分かったら教えてな。'},
    beam:{actor:'prof',
      opening:'カレンダーに印、増えたね。次の出張の準備？　……えっ、もうインターン？　就活って、そんなに早く始まるの？',
      advice:'せっかくだし、気になるところは見ておいで。ビームタイムの日程は動かせないから、申し込む前に一緒にカレンダーを見ようね。'}
  };
  const theoryHandover='そう決めたんだね。3月までに、後輩が同じ結果を出せるように、模型と計算条件を一緒に整理しよう。使ったコードがあれば、それも残しておいてね。';
  function restoreDeadlines(s){
    const m=s.m,talk=internships[m.lab]||internships.home;
    restoreInterviewExample(s);
    for(const q of m.queue||[]){
      if(!m.doc&&q.title==='進路の最終決定'&&m.career)q.text=decisionPrompt(m.career);
      if(!m.doc&&q.title==='進路相談'&&q.text?.includes('GROWは2月第3週')&&m.w>=MX.at(...grants.grow.open)){
        const due=Object.keys(grants).find(id=>m.w===MX.at(...grants[id].due));
        q.text=(due?deadlineText(s,due)+'　':'')+intentReply(s);
      }
      if(q.title==='進路の最終決定'&&m.w>=MX.at(2,10,1))for(const o of q.choices||[]){
        if(/^life:finish:\d+$/.test(o.id))o.desc=offerDescription(m,m.career.offers[Number(o.id.split(':')[2])]);
      }
      if(m.lab==='theory'){
        if(q.title==='内定獲得'&&q.actor==='me'&&q.text?.includes('卒研の計算ノート'))q.text=q.text.replace('卒研の計算ノート','卒研の実験ノート');
        if(q.title==='研究室を離れる前に'&&q.actor==='prof'&&m.career?.noDegreeJob)q.text=theoryHandover;
        if(q.title==='インターン 1週目'&&q.text?.startsWith('試料の一覧を見せてもらった。'))q.text=theoryIntern[0];
        if(q.title==='インターン 2週目'&&q.text?.startsWith('測定を提案したら、'))q.text=theoryIntern[1];
      }
      if(q.actor==='kei'&&(q.title?.startsWith('学内フリマ')||q.title==='買い物'&&m.life?.shopping?.lastStore==='flea')){
        q.actor=fleaSeller(s);
        if(m.social?.met)m.social.met[q.actor]??=m.w;
      }
    }
    // A save can resume between the student's reply and the last line.
    const revise=text=>/^そら悩む/.test(text)?talk.advice:/^何の予定表/.test(text)?talk.opening:text;
    for(const q of m.queue||[])if(q.title==='もう就活？'){
      q.place='room';
      if(q.actor==='prof'||q.actor==='azusa'){
        q.actor=talk.actor;
        q.text=revise(q.text);
      }
    }
    if(!(m.storyRevision>=4))for(const scene of s.dialogueLog?.scenes||[]){
      if(scene.title!=='もう就活？')continue;
      for(const line of scene.lines||[])if(/^(何の予定表|そら悩む)/.test(line.text)){
        line.speaker=MX.who(s,talk.actor).name;
        line.text=revise(line.text);
      }
    }
    if(!m.doc&&m.lab==='beam'&&m.y===2&&m.w>=MX.at(2,9,1)&&!m.done){
      const c=m.career;
      if(!c.noDegreeJob&&!c.deferred&&MEvents.thesisBudget(s)?.closed)c.deferred=true;
      if(c.deferred)for(const q of m.queue||[]){
        if(q.title==='進路の最終決定')Object.assign(q,{text:postponePrompt(c),choices:postponedChoices(c),title:'修了後の進路相談'});
        if(q.title==='先生への報告')q.text=postponeReply(c);
        if(q.title==='内定式'&&c.company){c.called=m.w;Object.assign(q,{actor:'me',text:employerReply(c),title:'採用担当の方へ',place:'room'});}
        if(q.actor==='rin'&&q.title?.endsWith('　進学の決意'))Object.assign(q,{title:'同期からの連絡　春からも一緒',text:'春からも、お互いの実験の話、聞かせ合おうな。'});
      }
    }
    // A save can be paused on a pre-sale version of the order confirmation.
    if(m.doc&&(s.flags?.superEasy||Campus.currentSale(s)?.id==='instruments')){
      for(const q of m.queue||[]){
        const order=q.choices?.find(c=>c.id==='life:order:scope'||c.id==='life:order:amp');
        if(order)Object.assign(q,devicePrompt(s,order.id.split(':')[2]));
      }
    }
    if(s.flags?.superEasy)for(const q of m.queue||[]){
      if(!q.text)continue;
      if(q.title==='申請完了'&&q.text.includes('採択には届かない'))q.text='学振DC1の受付完了メールが来た。初稿で提出できた。あとは結果を待とう。';
      if(q.title==='学振DC2の締切'&&q.text.includes('これでは採択されない'))q.text='初稿で提出できた。あとは結果を待とう。';
      if(/学振DC[12]/.test(q.text))q.text=q.text.replace(dcAdvice(),dcAdvice(0,false,true)).replace(dcAdvice(1),dcAdvice(1,false,true))
        .replace('初稿のままだと採択されないよ。','').replace('採択を目指すなら、参加を取り消して推敲の時間も取ろう。','')
        .replace('第2週までに推敲も済ませよう。','第2週までに初稿を書こう。');
    }
    if(m.doc||!m.career||!eligible(m)||!m.life?.applications)return;
    for(const q of m.queue){
      if(q.title==='申請書の締切'){
        const id=Object.keys(grants).find(k=>m.w===MX.at(...grants[k].due));
        if(id)q.text=deadlineText(s,id);
      }
      if(q.actor==='prof'&&q.grantResult){
        const id=Object.keys(grants).find(k=>q.title===grants[k].name+'の結果');
        if(id)q.text=grantComment(m,id,q.grantResult==='採択');
      }
      if(m.lab==='beam'&&q.choices&&q.text?.includes('研究会なら第3週まで、施設実験なら今週中に申請書を仕上げておこう。'))
        q.text=q.text.replace('研究会なら第3週まで、施設実験なら今週中に申請書を仕上げておこう。',beamGrantGuide(m.life.applications.dc1,s.flags?.superEasy));
      if(!q.choices||q.text?.includes('学振DC1'))continue;
      if(q.choices.some(c=>c.id==='event:register:skip')){
        const day=m.meetings?.list.find(e=>e.invite===m.w)?.day;
        q.text+=grantConflict(m,day,'meeting',s.flags?.superEasy);
      }else if(q.choices.some(c=>c.id==='event:trip'))q.text+=grantConflict(m,m.w+1,'trip',s.flags?.superEasy);
      else if(q.choices.some(c=>c.id?.startsWith('event:beamConfirm:')))q.text+=grantConflict(m,m.w+1,'confirm',s.flags?.superEasy);
    }
  }
  function submit(s,id,onLeave=false){
    const m=s.m,g=grants[id],lv=m.life.applications[id];
    if(m[id]!=='未申請'||!eligible(m))return;
    if(lv>0){
      m[id]='申請中';
      const note=id==='dc1'&&lv===1?(s.flags?.superEasy?'初稿で提出できた。あとは結果を待とう。':'今回は初稿までで、採択には届かない。次は推敲の時間も取ろう。'):'よし、間に合った！　結果が届く'+MX.date(MX.at(...g.result))+'に、カレンダーに丸を付けておこう。';
      const notice=onLeave?MX.date(MX.at(...g.due))+'に、大学が'+g.name+'の申請書を自動で提出してくれていた。受付完了のメールも届いてる。':g.name+'の受付完了メールが来た。';
      MX.say(s,'me',onLeave&&m.stage==='letter'?notice:notice+note,'home','申請完了');
    }else{
      m[id]='未提出';
      MX.say(s,'',g.name+(onLeave?'は療養中に締切を迎えた。初稿がなかったため、大学からは提出できなかった。':'には応募しなかった。春から研究を続けるかどうかは、9月に先生ともう一度話そう。'),'home','応募期間終了');
    }
  }
  function duringLeave(s,missed){
    for(const [id,g] of Object.entries(grants))if(missed(MX.at(...g.due)))submit(s,id,true);
  }
  function after(s){
    if(s.m.doc)return;
    reviewOffer(s);
    for(const [id,g] of Object.entries(grants))if(s.m.w===MX.at(...g.due))submit(s,id);
  }
  function grantComment(m,id,ok){
    if(id==='dc1'){
      if(!ok)return '悔しいね。あの計画は大事に取っておいて。進学するなら、ほかに使える支援も一緒に探そう。';
      return m.life.applications.dc1===1?'おめでとう！　最初の三行で、研究の面白さが伝わったんやね。':
        'おめでとう！　書き直したあの一段落、ちゃんと伝わったんやね。';
    }
    if(m.lab==='theory')return ok?'おめでとう！　あの計画、まずはどの計算から始めようか。':
      '残念やったね。でも、あの模型、まずは一番簡単な場合から解いてみよう。';
    return ok?'おめでとう！　あの計画、最初に試すとしたらどの実験からにしようか。':
      '残念やったね。でも、申請書に書いたあの実験、やってみようよ。';
  }
  // The weekly scholarship check runs before the player can answer a delayed
  // consultation. On that reply, catch up the deadline, not the result rolls.
  function dueReminder(s,id){
    if(s.m.w===MX.at(...grants[id].due)&&!s.m.queue.some(q=>q.title==='申請書の締切'))
      MX.say(s,'',deadlineText(s,id),'room','申請書の締切');
  }
  function intentReply(s){
    const m=s.m,c=m.career;
    if(c.intent==='job')return 'それなら面接の練習、付き合うよ。まずは専門外の人にも伝わるように、研究の話を一分で。進学したくなったら9月にまた相談しよか。';
    const intro=c.intent==='phd'?'じゃあ、研究費の準備も始めよう。':'迷ってるうちは両方試してみようか。';
    if(m.w<MX.at(...grants.grow.open))return intro+'GROWは2月第3週、学振DC1は3月第2週から。内定があっても申請できるよ。';
    const notes=[];
    for(const g of Object.values(grants)){
      const due=MX.at(...g.due);
      if(m.w<MX.at(...g.open))notes.push(g.name+'は'+g.open[1]+'月第'+g.open[2]+'週からだよ。');
      else if(m.w<due){
        const [y,month,week]=g.due;
        const date=due===m.w+1?'来週末':(m.y===y?'':'M'+y+'の')+month+'月第'+week+'週の週末';
        notes.push(g.name+'は募集中で、締切は'+date+'だよ。');
      }
      else if(m.w>due)notes.push(g.name+'はもう受付が終わったよ。');
    }
    return notes.join('')+(m.fundingStopped?'申請はできるけど、採択されても支給は再開されないよ。':'内定があっても申請できるよ。');
  }
  function decisionPrompt(c){
    const d=MX.cal[c.intentWeek];
    const when=d?d.month+'月には、':'前に進路を相談したとき、';
    const last={job:when+'就職を考えてるって言ってたね。',phd:when+'博士に進みたいって話してくれたね。',unsure:when+'就職か進学か、ずいぶん一緒に悩んだね。'};
    return (last[c.intent]||'そろそろ進路を決めようか。')+(c.offers.length?'内定、おめでとう。会社で働く自分も想像できるようになったかな。':'いろいろ考えたと思う。')+'来年の春、どこで何をしていたい？';
  }
  function grantWeek(s){
    const m=s.m;
    if(firstDC2(m)&&m.w===MX.jsps(2).open){
      MX.say(s,'prof','学振DC2の募集が始まったよ。修論で残った疑問、博士でどう確かめたい？　'+dcAdvice(0,false,s.flags?.superEasy)+'締切はD1の5月第4週だよ。','room','学振DC2の申請');
    }
    if(!eligible(m))return;
    for(const [id,g] of Object.entries(grants)){
      const lv=m.life.applications[id];
      if(m.w===MX.at(...g.open)){
        const due=MX.date(MX.at(...g.due));
        MX.say(s,'prof',id==='dc1'
          ?'学振DC1も募集が始まったよ。'+dcAdvice(0,false,s.flags?.superEasy)+'学内の締切は'+due+'の週末。'+(m.lab==='beam'?(s.flags?.superEasy?'5月に出張するなら第2週までに初稿を書こう。':'5月に出張するなら第2週までに推敲も済ませよう。'):'春の研究会と重なるから、早めに一緒に読もう。')
          :'GROWの募集が始まったよ。もし来年も研究できるなら、何を確かめたい？　まずはそこを一行、書いてみようか。'+due+'の週末に大学で取りまとめるよ。','room',g.name+'の申請');
      }
      const due=MX.at(...g.due);
      if(m.w===due-1&&m.lab!=='beam'&&dueMeeting(m,due)){
        const warning=grantGuide(s);
        if(warning)MX.say(s,'me',warning,'room','研究会の前に');
      }
      dueReminder(s,id);
      if(MX.dueNow(m,MX.at(...g.result))&&m[id]==='申請中'){
        const ok=MX.roll(s)*100<(s.flags?.superEasy?100:g.rates[lv]);
        m[id]=ok?'採択':'不採択';
        const comment=grantComment(m,id,ok);
        MX.applicationResult(s,{name:g.name,week:MX.at(...g.result),grant:id,ok,comment});
      }
    }
  }
  function calendar(s,w){
    const at=MX.at,a=[];
    const sale=Campus.saleAt((w-1)%52,w>104);
    if(w>104)return sale?[sale.label]:[];
    if(w===1)a.push('奨学金の選択');
    if(firstDC2(s.m)&&w===MX.jsps(2).open)a.push('学振DC2 募集開始');
    if(s.m.loan&&(!s.m.fundingStopped||w<s.m.fundingStoppedAt)&&w>1&&Array.from({length:12},(_,i)=>at(w>52?2:1,i+1,1)).includes(w))a.push('奨学金入金');
    for(const [y,month,week,label] of [[1,6,4,'同期と就活の話'],[1,7,1,'インターン開始'],[1,12,4,'インターン開始の最終週'],[1,1,1,'面接開始'],[1,1,2,'進路相談'],[2,5,5,'面接最終週'],[2,9,4,'進路決定'],[2,10,1,'内定式（就職時）']])
      if(w===at(y,month,week)){
        const c=s.m.career;
        // Keep past milestones in the calendar; only count down to an action still available.
        if(w>=s.m.w&&label==='インターン開始の最終週'&&
          (allInterned(c)||w===s.m.w&&c.pending!=null))continue;
        if(w>=s.m.w&&label==='面接最終週'&&allInterviewed(c))continue;
        if((c.deferred||c.called)&&label==='進路決定')a.push('修了後の進路相談');
        else if((c.deferred||c.called)&&label.startsWith('内定式')){
          const name=c.company||c.offerReview?.name;
          if(name)a.push(name+'に修了時期を相談');
        }else if(label.startsWith('内定式')&&s.m.career.route){
          const name=c.company||c.offerReview?.name;
          if(name&&(!c.welcomeWeek||c.welcomeWeek===w))a.push(name+'の内定式');
        }else a.push(label);
      }
    if(w===s.m.career.welcomeWeek&&w>at(2,10,1))a.push('内定先からの個別連絡');
    if(w===s.m.career?.offerReview?.w)a.push('内定先への連絡');
    if(eligible(s.m))for(const [id,g] of Object.entries(grants)){
      if(w===at(...g.open))a.push(g.name+'募集開始');
      const due=at(...g.due);
      if(w===due-1&&s.m.w<=w&&s.m.life.applications[id]!==3&&dueMeeting(s.m,due))a.push(g.name+'執筆の最終週');
      if(w===due)a.push(g.name+'締切');
      // Through the deadline even an empty application can still be filed.
      const filed=['申請中','採択','不採択'].includes(s.m[id]);
      if(w===at(...g.result)&&(filed||s.m.w<=due&&s.m[id]==='未申請'))a.push(g.name+'結果');
    }
    if(sale)a.push(sale.label);
    if(s.m.loan&&w===at(2,2,s.m.lab==='macro'?2:1)&&defenseExpected(s))a.push('奨学金免除審査');
    return a;
  }
  // The seller is a graduate of this particular lab, even if another lab
  // shares the same university. The same person handles the purchase.
  const fleaSeller=s=>!s.m.lab||s.m.lab==='home'?'kei':MSocial.visitingAlum(s,1);
  function week(s){
    const m=s.m,l=m.life,c=m.career,w=m.w,at=MX.at;
    if(l.seenWeek===w)return;
    l.seenWeek=w;
    if(w===1&&!l.decided)MX.ask(s,'','修士課程の奨学金を利用しますか？　生活費を差し引いて毎月2,000円が手元に残ります。修了後に返還する貸与型です。',[
      pick('loan:yes','利用する','今月から修士2年の3月まで、毎月初めに振り込まれる。'),
      pick('loan:no','利用しない','手持ちのお金とバイト代でやりくりする。')
    ],'room','奨学金の案内');
    if(m.loan&&!m.doc&&w===seniorDefense(m)){
      MX.say(s,'me','先輩の修論発表が終わって、廊下で耳にした。奨学金には返還免除の制度があるらしい。','classroom','発表会の帰り道');
      MX.say(s,({theory:'thM',home:'mio',macro:'mD0',beam:'beamM'})[m.lab],'私も申請したところ。筆頭論文だけじゃなくて、共著や学会発表、受賞も書いたよ。今日の発表と質疑も審査に入るんだって。','classroom','奨学金の返還免除');
      MX.say(s,'me','自分の分も今から記録しておこう。「進路・申請」と、研究ノートの「進路・生活」で、今の業績を確認できるようにした。','room','業績のメモ');
    }
    if(!m.doc)deposit(s);
    // The market quotes the balance at the time the shelf opens. Settle
    // this month's grant before composing that line, including on D1 entry.
    else if(m.doc.funding&&m.week===1)globalThis.Doctor?.deposit?.(s);
    if(m.week===1){
      l.flea='';
      if((m.doc||w>=at(1,12,1)&&w<=at(2,11,1))&&MX.roll(s)<.05){
        const pool=stock.filter(x=>x.store==='flea'&&!l.goods[x.id]&&(m.lab!=='theory'||x.id!=='luxkit'));
        if(pool.length){
          // Over five more years a listing can return. Offer unseen equipment first.
          const fresh=m.doc?pool.filter(x=>!l.seenFlea?.[x.id]):[];
          const options=fresh.length?fresh:pool;
          const x=options[MX.int(s,0,options.length-1)];l.flea=x.id;
          const can=s.money>=x.price;
          const returning=m.doc&&l.seenFlea?.[x.id];
          (l.seenFlea??={})[x.id]=true;
          const seller=fleaSeller(s);
          if(m.social?.met)m.social.met[seller]??=m.w;
          MX.say(s,seller,returning?'こないだの'+x.name+'、また出してみたんや。まだ使えるし、よかったら見ていって。':x.line,'general','学内フリマ　'+x.name);
          MX.say(s,'','「'+x.name+'」が'+yen(x.price)+'で出ている。'+(can?'買うと残りは'+yen(s.money-x.price)+'か。':'あと'+yen(x.price-s.money)+'足りない。今月中にバイトで貯められるかな。')+'フリマで買えるのは今月末までだ。','general','今月限定の出品');
        }
      }
    }
    if(m.doc){
      if(w===at(3,4,4)){
        const first=stock.find(x=>x.store==='instruments'&&has(s,x.id));
        MX.say(s,'prof','これ、実験装置販売店のカタログ。去年までいた博士の子が、何を測りたくてどの機種を選んだか、余白に書き込んでてね。参考になると思うよ。','room','古いカタログ');
        MX.say(s,'me',(first?'この前買った'+first.name+'のページだ。':'')+'「ほんまに要る？　まず借りて試すこと」に赤で三重丸。あの先輩でも、こんなに迷ったんだ。','room','古いカタログ');
      }
      return;
    }
    reviewOffer(s);
    if(c.pending!==null&&!m.force)MX.force(s,'life:complete','インターン 2週目','インターン先で気づいたことを報告する。');
    if(w===at(1,6,4)){
      MX.say(s,'jun','学会の要旨、送った！　で、受信箱に戻ったら夏のインターンの案内がずらっと。みんな、どうする？','cafe','同期のグループチャット');
      MX.say(s,'rin','うちは行ってみよかな。2週間やから、7月から12月の第4週までに始めるんやって。先輩も「面接で現場の話ができたで」って言うてたし。','cafe','同期のグループチャット');
      const talk=internships[m.lab]||internships.home;
      MX.say(s,talk.actor,talk.opening,'room','もう就活？');
      MX.say(s,'me','そうなんです。まだM1って書くのにも慣れてないのに、もう「入社したら何がしたいですか」って。','room','もう就活？');
      MX.say(s,talk.actor,talk.advice,'room','もう就活？');
    }
    if(w===at(1,1,1))MX.say(s,'jun','あけましておめでとう！　年賀状より先に面接の案内が届いたよ。5月いっぱいまでか。予定を詰めても週に一社が限度かなあ。','home','面接が始まった');
    if(MX.dueNow(m,at(1,1,2))){
      const low=s.stats.study+s.stats.exp+s.stats.analysis+s.stats.read+s.stats.talk<265;
      MX.ask(s,'prof',(low?'会社で先輩に教わりながら、得意なことを見つけるのもいいと思うよ。就職も考えてみたらどうかな。':'実験を一つ終えると、次に知りたいことが二つ出てくるやろ。博士課程でじっくり取り組んでみる気はある？')+'決めるのは9月でいいから、今の気持ちを聞かせて。',[
        pick('intent:job','就職を考えています','今は就活に集中したいです。進学のための申請は見送ります。'),
        pick('intent:phd','博士課程に進みたいです','GROWや学振の申請について、教えていただけますか。'),
        pick('intent:unsure','まだ悩んでいます','申請書の準備と就活、どちらも進めてみたいです。')
      ],'room','指導教員との進路相談');
    }
    grantWeek(s);
    if(w===at(2,5,1)&&!allInterviewed(c))MX.say(s,'prof','面接の予定、もう確認した？　5月の第5週が最後やね。'+(c.offers.length?'ほかにも気になる会社があるなら、話を聞いてから決めたらええよ。':'就職を考えてるなら、今月のうちに面接を受けておこう。'),'room','面接は今月まで');
    if(MX.dueNow(m,at(2,9,4))&&c.deferred){
      MX.ask(s,'prof',postponePrompt(c),postponedChoices(c),'room','修了後の進路相談');
    }else if(MX.dueNow(m,at(2,9,4))){
      const choices=c.offers.map((name,i)=>pick('finish:'+i,name+'に就職する',offerDescription(m,name)));
      choices.push(pick('finish:phd','博士課程に進む',c.offers.length?'内定を辞退して、研究を続ける。':'研究を続ける。生活費のことも先生に相談しよう。'));
      if(!c.offers.length)choices.push(pick('finish:none','もう一年かけて就職先を探す','修論を提出して発表を終えても、修了は一年先になる。'));
      MX.ask(s,'prof',decisionPrompt(c),choices,'room','進路の最終決定');
    }
    if(MX.dueNow(m,at(2,10,1))){
      if(c.deferred)contactEmployer(s);
      else meetEmployer(s);
    }
  }
  function jobChance(s,i){
    if(s.flags?.superEasy)return 100;
    const skill=s.stats,c=s.m.career;
    const advantage=Math.max(0,Math.floor((skill.study+skill.talk-80)/8));
    return Math.min(95,firms[i].rate+(c.interns.includes(i)?10:0)+Math.min(12,advantage)+interviewBonus(s.m));
  }
  const sampleExample='条件をそろえて別の試料でも測った話';
  function measurementExample(p,data){
    if(p.kind!=='resist')return;
    // The project-wide verification flag also covers pressure and stress sweeps.
    // Require an A/B pair at the same conditions and precision for this answer.
    const runs=data.filter(d=>['A','B'].includes(d.sample)&&['resist','mag'].includes(d.mode)&&
      Number.isFinite(d.field)&&!d.sweep43&&(p.key!=='pressure'||Number.isFinite(d.pressure)));
    if(MScience.bothSamples({kind:p.kind,data:runs}))return sampleExample;
    if(p.key==='pressure'&&new Set(data.filter(d=>d.mode==='resist'&&Number.isFinite(d.pressure)).map(d=>d.pressure)).size>1)
      return '圧力を変えて電気抵抗を測った話';
    if(p.key==='piezo'&&new Set(data.filter(d=>d.mode==='mag'&&d.sweep43&&Number.isFinite(d.temperature)).map(d=>d.temperature)).size>1)
      return '温度ごとに応力を変えながら磁化を測った話';
  }
  function restoreInterviewExample(s){
    const m=s.m,c=m.career;
    if(!c||!m.projects)return;
    const open=c.interview?.examples;
    // A restored workshop task can still be open when this interview resumes.
    if(open?.talk&&c.interview.name==='星河電機'){
      const latest=credited(m).findLast(t=>t.plan||t.outcome);
      if(latest&&!latest.outcome&&open.talk===latest.name+'での質問を受けて検証した経験'){
        open.talk=workshopExample(latest);
        for(const q of m.queue||[])for(const option of q.choices||[])
          if(option.id==='life:answer:1:talk')option.label=open.talk+'を例に話す';
      }
    }
    const scenes=s.dialogueLog?.scenes||[];
    if(open?.specific!==sampleExample&&c.lastInterview?.topic!==sampleExample&&
       !scenes.some(q=>q.title==='内定獲得'&&q.lines?.some(line=>line.text?.includes(sampleExample))))return;
    const examples=m.projects.map(p=>measurementExample(p,(p.data||[]).filter(d=>d.w>0)));
    if(examples.includes(sampleExample))return;
    const topic=examples[m.active]||examples.find(Boolean)||'測定条件を決めた話';
    if(open?.specific===sampleExample)open.specific=topic;
    if(c.lastInterview?.topic===sampleExample)c.lastInterview.topic=topic;
    for(const q of m.queue||[]){
      for(const o of q.choices||[])if(o.id?.startsWith('life:answer:')&&o.desc?.includes(sampleExample))
        o.desc=o.desc.replace(sampleExample,topic);
      if(q.title==='内定獲得'&&q.text?.includes(sampleExample))q.text=q.text.replace(sampleExample,topic);
    }
    for(const scene of scenes)if(scene.title==='内定獲得')for(const line of scene.lines||[])
      if(line.text?.includes(sampleExample))line.text=line.text.replace(sampleExample,topic);
  }
  // Draw the two possible examples from work the student has already done.
  // The interview keeps only the chosen words, never a second copy of the data.
  function interviewExamples(m,i){
    const c=m.career,examples=[];
    if(c.interns.includes(i))examples.push(['インターンで配線の写真を図面と比べた','インターンで開発と製造の着眼点を比べた',m.lab==='theory'?'インターンで候補物質を絞る計算条件を提案した':'インターンで半年先を見据えた測定を考えた'][i]+'話');
    const revision=m.papers.some(p=>p.first&&p.supplementFigures?.length)&&'査読者の疑問に応じて補足図を作った話';
    if(i===2&&revision)examples.push(revision);
    const projects=[m.projects[m.active],...m.projects.filter((_,j)=>j!==m.active)];
    for(const p of projects){
      const data=p.data.filter(d=>d.w>0);
      if(p.key==='synth'){
        if(p.impurity)examples.push('X線回折の余分なピーク'+(p.composition?'から仕込みを変えた':p.heat?'から温度条件を見直した':'に気づいた')+'話');
        if(p.crystal)examples.push('育てた結晶をX線回折で確かめた話');
      }
      if(p.dev>=3){
        const device={piezo:'低温で歪みの伝わり方を確かめた',current:'通電による発熱を見積もった',pressure:'低温で圧力を確かめた'}[p.key];
        if(device)examples.push(device+'話');
      }
      if(p.kind==='arpes'&&data.length)examples.push('大型施設で交代しながら測定した話');
      if(!data.length)continue;
      if(p.kind==='theory')examples.push('「'+p.title+'」で計算条件を決めた話');
      if(p.kind==='nmr')examples.push('時間をかけてNMRの信号を積算した話');
      if(p.kind==='ac')examples.push('交流磁化率で超伝導を調べた話');
      const measurement=measurementExample(p,data);
      if(measurement)examples.push(measurement);
      if(p.checked)examples.push('気になったデータをもう一度検証した話');
      if(data.some(d=>d.mode==='mag'))examples.push('磁化を測ったときの話');
      if(data.some(d=>d.mode==='resist'))examples.push('電気抵抗を測ったときの話');
    }
    if(i!==2&&revision)examples.push(revision);
    const specific=examples.find(text=>text!==c.lastInterview?.topic)||examples[0]||'卒研の実験ノートの話';
    const venue=m.talks.at(-1)?.name||'ゼミ';
    return {specific,talk:venue+'でのやり取り'};
  }
  // Employers value different kinds of evidence. An actual experience can
  // outweigh the stylistic preference. Retain the five-point cap and one roll.
  const hiring={
    '洛北精密工房':['specific','装置の不調を記録から切り分ける力'],
    '鴨川電子計測':['talk','新人が一人で判断できるように教える力'],
    '葵坂光学':['specific','検査の手順を観察して見直す力'],
    '京阪材料産業':['talk','聞き手の反応に合わせて説明を変える力'],
    '星河電機':['talk','異なる意見から次の検証を考える力'],
    '西嶺半導体':['specific','専門用語を具体的な数値で説明する力'],
    '六花先端物性研':['specific','予想が外れた原因を検討する力'],
    '青嵐デバイス研':['talk','共同研究者と優先順位を決める力'],
    '水晶橋基礎研':['specific','外れ値も残して再現性を確かめる力']
  };
  const workshopExample=t=>t.name+'での質問を受け'+(t.outcome?'て検証した経験':'て次の条件を考えた経験');
  function interviewFit(s,i,name,examples){
    const m=s.m,work=m.projects.filter(p=>p.origin!=='b4'||m.lab==='home');
    const talks=credited(m),mentored=Object.values(m.social?.mentored||{}).some(n=>n>0);
    const discussed=talks.findLast(t=>t.plan||t.outcome);
    const shared=work.some(p=>p.experiments?.length),joint=m.papers.some(p=>!p.first&&p.status==='published');
    const trained=m.career.interns.includes(i);
    let practical=trained,dialogue=false;
    switch(name){
      case '洛北精密工房':
        practical||=work.some(p=>p.dev>=3||p.checked);
        if(!trained&&work.some(p=>p.retry==='noise')){examples.specific='測定中のノイズを調べた話';practical=true;}
        break;
      case '鴨川電子計測':
        if(mentored){examples.talk='後輩の研究相談でのやり取り';dialogue=true;}
        break;
      case '葵坂光学':
        practical||=work.some(p=>p.impurity||p.checked);
        break;
      case '京阪材料産業':
        dialogue=talks.some(t=>t.y>0);
        if(!trained&&work.some(p=>p.overlays?.length)){examples.specific='二つの結果を比較図にまとめた話';practical=true;}
        break;
      case '星河電機':
        if(discussed){
          examples.talk=workshopExample(discussed);
          dialogue=true;
        }
        break;
      case '西嶺半導体':
        practical||=work.some(p=>p.data.some(d=>d.w>0&&d.analyzed));
        if(mentored){examples.talk='後輩に研究の進め方を説明した経験';dialogue=true;}
        break;
      case '六花先端物性研':
        practical||=work.some(p=>p.reading||p.checked)||m.papers.some(p=>p.first&&p.supplementFigures?.length);
        if(discussed){examples.talk=discussed.name+'での質問から考えた検証方法';dialogue=true;}
        break;
      case '青嵐デバイス研':
        if(shared||joint){examples.talk=shared?'共同研究先と実験結果を共有した経験':'共著論文に参加した経験';dialogue=true;}
        break;
      case '水晶橋基礎研':
        if(work.some(p=>p.checked)){examples.specific='気になったデータをもう一度検証した話';practical=true;}
        else if(work.some(p=>p.verified))practical=true;
        break;
    }
    const [pref]=hiring[name];
    return {
      specific:Math.min(5,(pref==='specific'?2:0)+(s.stats[firms[i].strong]>=50?2:1)+(practical?2:0)),
      talk:Math.min(5,(pref==='talk'?2:0)+(s.stats.talk>=50?1:0)+Math.min(2,talks.length)+(dialogue?2:0))
    };
  }
  function interviewResult(s,style,ok){
    const m=s.m,c=m.career,{i,name,examples}=c.interview;
    const firm=firms[i],rows=assignment(m,firm).interviews,row=rows[firm.names.indexOf(name)]||rows[0];
    // An interview that was open in a previous version has no specific example.
    const topic=examples?.[style]||'研究の話';
    delete c.interview;
    const note=ok?row[4]:row[5];
    c.lastInterview={name,topic,note,ok};
    if(examples)askCompany(s,name);
    const mail=MX.selectionMail(s,name);
    if(ok){
      c.offers.push(name);
      const news=c.offers.length===1?'から内定の連絡だ！':'からも内定が来た。これで'+c.offers.length+'社だ。';
      const how=style==='talk'&&examples?topic+'の話':topic;
      const reactions=[
        '「'+note+'」って言ってくれたの、うれしかったな。'+how+'をしてよかった。',
        how+'で、面接の人がふっと笑ってくれたっけ。「'+note+'」って。',
        '「'+note+'」。'+how+'が、あんなに弾むと思わなかった。'
      ];
      MX.say(s,'me',name+news+'\n'+reactions[(c.offers.length-1)%reactions.length],'home','内定獲得');
      MX.achieve(s,'life-offer',mail);
    }else{
      const misses=Math.max(1,c.attempts.reduce((n,a)=>n+a,0)-c.offers.length);
      const reaction=['今回は見送りか……。','メールを読み返した。残念、通らなかった。','だめだった。悔しいな。'][(misses-1)%3];
      const final=m.w>=MX.at(2,5,5)||allInterviewed(c);
      const end=!final?'':c.offers.length?'今ある内定から進路を考えよう。':'これが最後の面接だった。9月の面談までに、博士進学のことも考えておこう。';
      MX.say(s,'me',reaction+note+(end?'\n'+end:''),'home',name+'の選考結果');
    }
  }
  function choose(s,id,config){
    const [,key,arg,style]=id.split(':'),m=s.m,l=m.life,c=m.career;
    if(key==='question')return companyReply(s,config?.name,Number(arg));
    if(key==='nextRun'&&c.deferred&&!c.nextRun){
      c.nextRunAxis=arg;
      c.nextRun=arg==='temperature'?'同じ方向で温度を変える':'温度をそろえて測定方向を変える';
      MX.say(s,'prof',c.nextRun+'んだね。じゃあ、先に比べたい二つの条件を表にしておこう。来年の申請書にも使えるから。','room','次のビームタイム');
      return;
    }
    if((arg==='scope'||arg==='amp')&&(key==='order'||key==='decline')){
      if(key==='order'&&m.doc&&l.store==='instruments'&&purchase(s,arg))return;
      // A declined order neither checks out an existing basket nor starts
      // a new trip. Only a paid purchase can commit the weekly action.
      if(!l.shopping)m.action=null;
      m.stage='plan';
      return;
    }
    if(key==='more'&&l.shopping){
      // Leave the original action open while the player browses. The weekly
      // queue will run its after-action hooks once, only on checkout.
      if(arg==='yes')m.stage='plan';
      else delete l.shopping;
      return;
    }
    if(key==='withoutDegree'&&c.offerReview?.status==='choice'&&c.company===c.offerReview.name){
      if(arg==='work'){
        c.noDegreeJob=true;
        c.deferred=false;
        c.offerReview.status='accepted';
        MX.say(s,'me','ありがとうございます。春からそちらで働きたいです。どうぞよろしくお願いします。','room',c.company+'に入社の返事');
        MX.say(s,'prof',m.lab==='theory'?theoryHandover:'そう決めたんだね。3月まで、後輩が実験を続けられるように、測定の記録を一緒にまとめよう。','room','研究室を離れる前に');
      }else if(arg==='stay'){
        c.offerReview.status='declined';
        c.declined=c.offers.filter(Boolean);
        c.company='';
        MX.say(s,'me','声をかけていただいて、本当にありがとうございます。もう一年かけて修士号を取りたいので、今回は内定を辞退させてください。','room','内定先への返事');
        MX.say(s,'examiner','そうですか。今度は、修論を仕上げたときのお話を聞かせてください。応援しています。','room',c.offerReview.name+'の採用担当者');
      }
      return;
    }
    if(key==='loan'&&!l.decided){
      l.decided=true;
      m.loan=arg==='yes';
      if(m.loan)deposit(s);
      else MX.say(s,'me','奨学金は利用しないことにした。バイトや本の特売をうまく使って、2年間やりくりしよう。','room','修士の家計');
    }
    if(key==='intent'){
      c.intent=arg;c.intentWeek=m.w;
      if(eligible(m))for(const id of Object.keys(grants))dueReminder(s,id);
      MX.say(s,'prof',intentReply(s),'room','進路相談');
    }
    if(key==='finish'&&!c.route){
      c.route=arg==='phd'?'phd':'job';
      c.company=c.offers[Number(arg)]||'';
      c.declined=c.offers.filter(name=>name!==c.company);
      MX.say(s,'me',c.deferred?postponeReply(c):arg==='phd'?'博士課程に進みます。次は、自分で立てた問いを突き詰めたいです。':c.company?'来春から'+c.company+'で働きます。修論、最後まできちんとまとめます。':'やっぱり企業で働きたいです。もう一年、就活を続けさせてください。','room','先生への報告');
      // A long absence can move both September's decision and October's call into this week.
      if(c.deferred)contactEmployer(s);
      else meetEmployer(s);
      globalThis.MSocial?.careerNews?.(s);
    }
    if(key==='answer' && c.interview && c.interview.i===Number(arg)){
      const {i,prob,fit}=c.interview;
      // A save already waiting for an answer keeps its old grading.
      const bonus=fit?.[style]??(style==='specific'?(s.stats[firms[i].strong]>=50?5:2):Math.min(5,Math.floor(credited(m).length*1.5)));
      const ok=MX.roll(s)*100<(s.flags?.superEasy?100:Math.min(98,prob+bonus));
      MX.gain(s,'talk',2);
      interviewResult(s,style,ok);
    }
  }
  function price(s,a){
    const {discounted,total,couponIndex:coupon}=Campus.shopQuote(s,a,inventoryWeek(s));
    return {coupon,total,note:(discounted?'特売25%引き　':'')+(coupon>=0?'券20%引き　':'')};
  }
  function scopeAdvice(s){
    const m=s.m,p=m.projects[m.active];
    if(!p)return '';
    if(p.origin==='b4'&&m.lab!=='home')return '卒研の試料は固体量子研にあります。今の研究室での試料準備に使いましょう。';
    if(p.kind==='arpes'){
      if(!MEvents.beamAhead(s))return '今の予定では、もう施設実験の準備に使う機会がありません。';
      if(p.prep>=6)return '今回の準備は完了済みです。次の試料を準備するときに使えます。';
      return '';
    }
    if(p.key==='synth'&&!p.crystal)return '';
    if(p.prep)return '今のテーマは準備済みです。別のテーマで試料を準備するときに使えます。';
    return '';
  }
  function devicePrompt(s,id){
    const x=find(id),{total,note}=price(s,x);
    const caution=cappedDevice(s,id)?description(s,x)+'。':id==='scope'?scopeAdvice(s):'';
    return {text:'「'+x.name+'」は'+(note?'特売価格で':'')+yen(total)+'です。'+caution+'\n今のうちに注文しますか？',
      choices:[pick('decline:'+id,'今回は見送る'),pick('order:'+id,'注文する','購入後の所持金　'+yen(s.money-total))]};
  }
  function finalShoppingWeek(m){
    const advancing=m.w===104&&m.career?.route==='phd'&&!m.career.noDegreeJob&&
      !staying(m)&&!m.failed?.length&&m.thesis?.submitted&&m.thesis.presented;
    return m.doc?m.month===3&&m.week===4&&(m.y===7||m.doc.degree?.passed):m.w>=104&&!advancing;
  }
  function offer(s,a){
    const m=s.m,{total,note}=price(s,a),last=finalShoppingWeek(m);
    const owned=a.store?m.life.goods[a.id]:a.passive&&s.items.some(x=>x.id===a.id);
    const disabled=owned?(owned.left===0?'購入済み・使い切り':'購入済み'):
      noEffect(s,a)?'この難易度では効果なし':last?'今週で終了するため購入できません':s.money<total?'あと'+yen(total-s.money)+'必要':'';
    const hint=last?'':a.store==='instruments'?'（翌週から常時）':a.charges>0?'（'+a.charges+'回・購入は一度限り）':a.charges===-1?'（常時）':'';
    const caution=!last&&a.id==='scope'&&!owned&&!cappedDevice(s,a.id)?scopeAdvice(s):'';
    const effect=description(s,a);
    const detail=(caution?caution+'　':'')+effect+(cappedDevice(s,a.id)?'':hint);
    return {...menu('shop','buy:'+a.id,(a.store==='flea'?'今月のフリマ　':'')+a.name+'　'+yen(total),detail+'　'+note+(!last&&s.money>=total?'購入後 '+yen(s.money-total):''),disabled),
      store:a.store||m.life.store,name:a.name,price:a.price,total,note:note.trim(),description:detail,
      ...(a.store==='instruments'||a.store==='flea'?{}:{effect,usage:a.id==='tools'&&noEffect(s,a)?'自動使用なし':usageLabel(a)})};
  }
  function equipment(s){
    return Object.entries(s.m.life.goods).flatMap(([id,item])=>{
      const x=find(id);
      if(!item.left||!x)return [];
      const pending=item.from>s.m.w,permanent=item.left===-1,paused=noEffect(s,x)||cappedDevice(s,id);
      return [{id,name:x.name,desc:description(s,x),kind:x.store==='instruments'?(s.m.lab==='theory'?'計算機器':'実験装置'):permanent?'持っている間の効果':'研究の道具',
        details:[permanent?'常時':'残り'+item.left+'回',paused?(permanent?'成功率上限':'自動使用なし'):pending?'翌週から':permanent?'効果発動中':item.on?(id==='reply'?'専用コマンド有効':'自動使用中'):'停止中'],
        toggle:pending||permanent||paused?'':toggleLabel(id,item.on)}];
    });
  }
  function bagText(s){
    const a=[],devices=[],ended=MX.finished(s);
    for(const [id,item] of Object.entries(s.m.life.goods)){
      if(!item.left)continue;
      const x=find(id);
      if(ended&&x){(x.store==='instruments'?devices:a).push(x.name+(item.left>0?'（残り'+item.left+'回）':''));continue;}
      if(x?.store==='instruments')devices.push(x.name+'（'+(cappedDevice(s,id)?'所持':has(s,id)?'常時':'翌週から')+'）　'+description(s,x)+'。');
      else if(x)a.push(x.name+'（'+(item.left===-1?'常時':'残り'+item.left+'回')+(noEffect(s,x)?'・効果なし':item.from>s.m.w?'・翌週から':item.on?'':'・停止中')+'）');
    }
    for(const id of new Set(s.items.map(x=>x.id))){
      const entry=campus().find(x=>x.id===id);
      if(!entry)continue;
      const matching=s.items.filter(x=>x.id===id),pending=matching.filter(x=>!ready(s,x)).length;
      a.push(entry.name+' ×'+matching.length+(!ended&&pending?'（翌週から ×'+pending+'）':''));
    }
    return [a.join('、'),devices.length?(s.m.lab==='theory'?'計算機器\n':'実験室の装置\n')+devices.join('\n'):''].filter(Boolean).join('\n\n')||'まだ持っていない。';
  }
  function shoppingActions(s){
    const sale=Campus.currentSale(s),l=s.m.life,books=l.store==='book',a=[
      menu('shop','store:book','本屋',sale?.id==='bookstore'?'今週は本の特売':'','',true),
      menu('shop','store:general','雑貨屋',sale?.id==='general'?'今週は雑貨屋の特売':'','',true)
    ];
    if(s.m.doc)a.push(menu('shop','store:instruments','実験装置販売店',sale?.id==='instruments'?'年に一度の特売':'測定機器・研究設備','',true));
    if(l.flea)a.push(offer(s,find(l.flea)));
    if(l.store!=='instruments'||s.m.doc){
      for(const x of stock)if(x.store===l.store&&(s.m.lab==='theory'?!['amp','scope','station','logger','tools'].includes(x.id):!x.id.startsWith('th')))a.push(offer(s,x));
    }
    if(books||l.store==='general'){
      for(const x of campus())if((s.m.lab!=='theory'||!['kit','tweezers','workshop'].includes(x.id))&&x.price&&(x.shared||(books?x.book:x.gear)))a.push(offer(s,x));
    }
    if(l.shopping)a.push(menu('shop','checkout','買い物を終える',''));
    return a;
  }
  function actions(s){
    const m=s.m,c=m.career,l=m.life,a=[],w=m.w,at=MX.at;
    if(l.shopping)return shoppingActions(s);
    if(w>=at(1,7,1)&&w<=at(1,12,5)){
      const clash=globalThis.MEvents?.blocked?.(s,w+1);
      firms.forEach((f,i)=>a.push(menu('career','intern:'+i,'インターン　'+f.type+'（2週）',
        assignment(m,f).field+'。同じ業種の面接で、この経験を話せそうだ。',c.interns.includes(i)?'体験済み':c.pending!==null?'参加中':w===at(1,12,5)?'今年の受付は12月第4週で終了':clash?'翌週は'+clash:'')));
    }
    if(w>=at(1,1,1)&&w<=at(2,5,5)){
      firms.forEach((f,i)=>{
        const name=f.names[c.attempts[i]];
        if(name)a.push(menu('career','interview:'+i,'面接　'+name,f.type+'　'+assignment(m,f).field+'。'+hiring[name][1]+'を重視。'+(c.interns.includes(i)?'インターンで見た現場を思い出そう。':'')));
      });
    }
    if(!m.doc&&eligible(m)&&!m.force)for(const [id,g] of Object.entries(grants)){
      if(!available(m,g))continue;
      const lv=l.applications[id],reason=lv===3?'完成済み':lv===2&&!published(m,id)?(id==='dc1'?'筆頭論文が掲載されたら書き加えよう。':'論文が掲載されたら書き加えよう。共著も記載できる。'):'';
      const due=at(...g.due),conflict=id==='dc1'&&dcConflict(s,lv,due);
      a.push({...menu('career','grant:'+id,g.name+'　'+['初稿を作る','推敲する','論文実績を加える','完成'][lv],
        (m.fundingStopped?'採択後も支給は再開されない。':'')+'進み具合　'+drafts[lv]+'。'+(id==='dc1'?conflict||dcAdvice(lv,w===due,s.flags?.superEasy):'')+MX.date(due)+'の週末に大学から自動提出。'+
        (lv!==3&&!conflict&&dueMeeting(m,due)?'研究会に参加するなら、前の週に仕上げよう。':''),reason),info:lv===3,scheduleConflict:!!conflict});
    }
    if(firstDC2(m)&&!m.force&&w>=MX.jsps(2).open){
      const lv=l.applications.dc2||0;
      const reason=lv===3?'完成済み':lv===2&&!published(m,'dc2')?'筆頭論文が掲載されたら書き加えよう。':'';
      a.push({...menu('career','grant:dc2','学振DC2　'+['申請書を書く','申請書を推敲する','筆頭論文を加える','完成'][lv],
        '申請書 '+(lv?'Lv.'+lv:'未着手')+'。'+dcAdvice(lv,false,s.flags?.superEasy)+(lv===3?'原稿は完成済み。':'進学後も続きを書ける。')+MX.date(MX.jsps(2).due)+'の週末に提出。',reason),info:lv===3});
    }
    if(c.deferred&&MEvents.beamPlanning(m)&&!c.beamDraft){
      if(!c.nextRun)a.push(menu('career','nextRun','来年度の施設実験を相談する','先生と次の測定方針を決める。週は進まない。','',true));
      else if(!c.beamPair)a.push(menu('career','beamPair','比較条件を決める',c.nextRun+'。二つの条件を選ぶ。週は進まない。','',true));
      else{
        a.push(menu('career','beamDraft','施設利用申請書の下書きを作る',MEvents.beamPairLabel(c)+'。この二枚で何を調べたいか、研究目的を書く。'));
        a.push(menu('career','beamEdit','比較条件を選び直す',c.nextRun+'。週は進まない。','',true));
      }
    }
    if(!m.doc)a.push(menu('career','plan','進路と締切を確認する',c.route?careerLabel(m):'内定'+c.offers.length+'社　就活・進学の予定を見直す。','',true));
    a.push(...shoppingActions(s));
    for(const [id,x] of Object.entries(l.goods))if(x.left>0&&x.from<=m.w){
      const item=find(id);if(noEffect(s,item))continue;
      a.push(menu('rest','toggle:'+id,item.name+'　'+toggleLabel(id,x.on),description(s,item)+'　残り'+x.left+'回','',true));
    }
    const usableItems=s.items.filter(x=>ready(s,x));
    for(const id of new Set(usableItems.map(x=>x.id))){
      const x=campus().find(t=>t.id===id);
      if(x&&(x.energy||x.useStats))a.push(menu('rest','consume:'+id,x.name+'を使う',description(s,x)+'　所持数'+usableItems.filter(it=>it.id===id).length,x.energy&&s.energy>=100?'体力は満タン':'',true));
    }
    for(const [id,name,info] of [['ito','書店','本の割引券'],['yu','喫茶店','雑貨の割引券'],['shiori','学習塾','']])
      a.push(menu('rest','work:'+id,name+'でバイト','週給'+yen(Campus.weeklyPay(s,id))+'。昇給や500円のボーナスあり。'+(id==='shiori'?'教えながら自分も復習できる。':info+'をもらえることもある。')));
    return a;
  }
  function purchase(s,arg){
    const m=s.m,l=m.life;
    const x=find(arg)||campus().find(t=>t.id===arg);
    if(!x||offer(s,x).disabled||(x.store==='flea'&&l.flea!==arg))return false;
    const {total,coupon}=price(s,x);
    MX.gain(s,'money',-total);
    if(coupon>=0)s.items.splice(coupon,1);
    if(x.store)l.goods[arg]={on:true,left:x.charges,from:m.w+1};
    else s.items.push({id:arg,available:inventoryWeek(s)+1});
    if(x.store==='flea'){
      l.flea='';MX.achieve(s,'life-flea');
    }
    const trip=l.shopping??={count:0,total:0};
    trip.count++;
    trip.total+=total;
    trip.lastStore=x.store||l.store;
    if(trip.count>1)m.action.label='買い物　'+trip.count+'点　'+yen(trip.total);
    const books=trip.lastStore==='book',flea=trip.lastStore==='flea',device=trip.lastStore==='instruments';
    const seller=device?'':flea?fleaSeller(s):books?'bookManager':'generalManager';
    const question=device?'「来週、研究室まで届けるよ。他にも買うかい？」':'他にも買うかい？';
    MX.ask(s,seller,question+'\n'+x.name+'を'+yen(total)+'で購入した。\n残りの所持金は'+yen(s.money)+'。',[
      pick('more:yes','はい'),pick('more:no','いいえ')
    ],books?'shop':'general',device?'実験装置販売店':'買い物');
    return true;
  }
  function doAction(s,id){
    const [,task,arg]=id.split(':'),m=s.m,l=m.life,c=m.career,i=Number(arg);
    if(task==='store'){l.store=arg;return;}
    if(task==='checkout'){delete l.shopping;return;}
    if(task==='toggle'){const x=l.goods[arg];if(x)x.on=!x.on;return;}
    if(task==='beamPair'||task==='beamEdit')return MEvents.planBeam(s);
    if(task==='beamDraft')return MEvents.draftBeam(s);
    if(task==='nextRun'&&c.deferred&&!c.nextRun){
      MX.ask(s,'prof','次のビームタイムで、最初に比べる二枚を決めておこうか。',[
       pick('nextRun:temperature','同じ方向で温度を変える'),pick('nextRun:direction','温度をそろえて測定方向を変える')],'room','来年度の実験計画');
      return;
    }
    if(task==='plan'){
      const plan=c.deferred?(c.route?'':'9月第4週に先生と修了後の進路を相談する。'):c.route?'':m.w<MX.at(1,1,1)?
        (c.pending!=null?'インターンに参加中。':allInterned(c)?'インターンは全業種を体験済み。':m.w<=MX.at(1,12,4)?'M1のインターンは2週間。7月から12月第4週までに始めよう。':'インターンの受付は終わった。')+
          '博士進学も考えているなら、1月第2週の進路相談で先生に伝えよう。':
        (m.w>MX.at(2,5,5)||allInterviewed(c))&&!c.offers.length?'面接は終了。M2の9月第4週に、博士進学か、もう一年かけて就職先を探すかを決める。':
        (allInterviewed(c)?'全社の面接は終了。':'')+'M2の9月第4週に、内定先への就職か博士進学かを決める。';
      MX.say(s,'',[plan,m.w<=MX.at(2,5,5)&&!allInterviewed(c)?'面接はM1の1月〜M2の5月第5週（1社1週）。':'',careerRecord(m)].filter(Boolean).join('\n'),'room','進路メモ');
      return;
    }
    if(task==='intern'){
      c.pending=i;
      MX.gain(s,'energy',-8);
      const firstWeek=['測定器のふたを閉める前に、担当の人が必ず一枚写真を撮ってた。理由は、出荷前の検査で分かるらしい。','開発と製造の合同会議に出た。同じグラフを見てるはずなのに、みんなが赤丸をつけた場所は見事にばらばらだ。',m.lab==='theory'?theoryIntern[0]:'試料の一覧を見せてもらった。来週の打ち合わせで、次に何を測るか、自分も一案出していいんだって。'];
      MX.say(s,'me',firstWeek[i],'classroom','インターン 1週目');
    }
    if(task==='complete'&&c.pending!==null){
      const j=c.pending;c.interns.push(j);c.pending=null;
      MX.gain(s,'energy',-6);MX.gain(s,firms[j].strong,2);
      MX.say(s,'me',['写真と図面を並べたら、線を一本つなぎ忘れていたことに気づけた。'+(m.lab==='theory'?'自分の計算機も、部品を交換するときは一枚撮っておこう。':'研究室の装置も、ふたを閉める前に一枚撮っておこう。'),'開発が見てたのは最高の一個。製造が気にしたのは、残りの百個のばらつき。赤丸の場所が違ったわけだ。',m.lab==='theory'?theoryIntern[1]:'測定を提案したら、「半年後には、何が分かっていそう？」と聞かれた。来週の測定の先まで、自分は考えてたかな。'][j],'classroom','インターン 2週目');
    }
    if(task==='interview'){
      const f=firms[i],name=f.names[c.attempts[i]++];
      const examples=interviewExamples(m,i);
      c.interview={i,name,prob:jobChance(s,i),fit:interviewFit(s,i,name,examples),examples};
      MX.gain(s,'energy',-6);
      const [question,answer,detail,discussion]=assignment(m,f).interviews[c.attempts[i]-1];
      MX.ask(s,'examiner',question,[pick('answer:'+i+':specific',answer,detail+'（'+examples.specific+'）'),
        pick('answer:'+i+':talk',examples.talk+'を例に話す',discussion)],'classroom',name+'　面接');
    }
    if(task==='grant'){
      const dc2=arg==='dc2',before=l.applications[arg]||0;
      if(dc2&&(!firstDC2(m)||m.w<MX.jsps(2).open||before>=3||before===2&&!published(m,arg)))return;
      const lv=l.applications[arg]=before+1,g=dc2?{name:'学振DC2'}:grants[arg];
      MX.gain(s,'energy',dc2?-7:-5);MX.gain(s,dc2?'read':'study',1);
      const pages=arg==='grow'?['','「今、一番知りたいことは？」。先生に聞かれて答えた言葉を、そのまま最初の一行にしてみた。','図を一枚入れたら、説明を半ページも削れた。空いたところに、実験がうまくいかなかった場合の案も書いておこう。','掲載された論文があると、計画のどこまで確かめてあるか、ずっと説明しやすい。さっそく書き足した。']:['','何が面白いのかを最初の三行で。いつものゼミのつもりで書いたら、専門用語だけで三行埋まってしまった。書き直そう。','昨日の原稿と並べてみた。ようやく「この研究をどうして自分がやるのか」が見えてきた気がする。','筆頭で出した論文を業績欄に書き込んだ。あのとき論文に書ききれなかった疑問が、今度の計画の出発点だ。'];
      const q=MX.say(s,'me',pages[lv],'room',g.name+'　'+['','初稿','推敲','業績を追記'][lv]);
      q.changes=[G.levelChange('grant','申請書',lv-1,lv)];
    }
    if(task==='buy'){
      if(cappedDevice(s,arg)||arg==='scope'&&scopeAdvice(s)){
        const prompt=devicePrompt(s,arg);
        MX.ask(s,'',prompt.text,prompt.choices,'general','実験装置販売店　注文の確認');
      }else purchase(s,arg);
      return;
    }
    if(task==='consume'){
      const x=campus().find(t=>t.id===arg),j=s.items.findIndex(t=>t.id===arg&&ready(s,t));
      if(!x||j<0||(!x.energy&&!x.useStats)||(x.energy&&s.energy>=100))return;
      s.items.splice(j,1);
      if(x.energy)MX.gain(s,'energy',x.energy);
      for(const [k,r] of Object.entries(x.useStats||{}))MX.gain(s,k,MX.int(s,...r));
      const detail=x.energy?(x.energy>12?'包み紙を開くと、渡してくれたときの顔が浮かんだ。大事に食べよう。':'ちょうど小腹が空いてたところだ。いただきます！'):'手を動かしてみたら、引っかかっていた箇所がすっと分かった。';
      MX.say(s,'me','「'+x.name+'」を取り出した。'+detail,'home','持ち物');
    }
    if(task==='work'){
      const {base,bonus,perk,raise}=Campus.workShift(s,arg,MX.roll);
      const job=Campus.workplaces[arg],meet=!s.flags['met_'+arg];
      if(meet)s.flags['firstMeeting_'+arg]={week:51+m.w,place:Campus.contacts.find(x=>x.id===arg).place};
      if(arg==='yu')s.flags.sharedCafeShift=true;
      s.flags['met_'+arg]=true;globalThis.MSocial?.see?.(s,arg);
      MX.bond(s,arg,2);MX.gain(s,'money',base+bonus);MX.gain(s,'energy',-10);
      if(perk){
        if(job.coupon)s.items.push({id:job.coupon,available:inventoryWeek(s)+1});
        else MX.gain(s,'study',MX.int(s,1,3));
      }
      const mate=Campus.contacts.find(x=>x.id===arg);
      const shifts={
        ito:[[job.together,'新刊を並べていたら、気になる本がまた一冊増えた。'],['この本、手書きの紹介カードをつけてから、よく売れるんよ。きみも一枚、書いてみいひん？','一行の紹介文に、論文のタイトルくらい悩んだ。'],['ねえ、児童書の棚に物理の絵本が入ったよ。あとで一緒に見よ。','絵本の実験、帰ったら試したくなってきた。']],
        yu:[[job.together,'昼の行列を二人でさばいた。エプロンにまでコーヒーの香りが移ってる。'],['今日の黒板、任せてもいい？　僕が描くとケーキがいつもおにぎりになるんだ。','黒板のケーキを指さして注文してくれた人がいた。描いたかいがあったな。'],['窓際のお客さん、いつものブレンドだよ。お水も一緒にお願いね。','常連さんの「いつもの」が、少しずつ分かるようになってきた。']],
        shiori:[[job.together,'黒板に放物線を何度も描いた。最後の一本はなかなかの出来だ。'],['授業が終わっても、あの子、さっきの問題にずっと挑戦してるね。少し待ってみる？','片付けていたら、教室の奥から「解けた！」って声が聞こえた。'],['次の問題、別の解き方もあるよね。二人で一つずつ黒板に書いてみようよ。','生徒が三つ目の解き方を見つけた。恐れ入りました。']]
      };
      const [line,closing]=shifts[arg][(m.timeline||[]).filter(x=>x.id===id).length%3];
      MX.say(s,arg,meet?mate.greeting:line,job.place,job.location);
      if(raise)MX.say(s,job.manager,raise,job.place,'昇給のお知らせ');
      const pay=bonus?'今週はボーナス'+yen(bonus)+'込みで'+yen(base+bonus)+'！':'今週のバイト代は'+yen(base)+'。';
      MX.say(s,'me',closing+'　'+pay+(perk?(job.coupon?(arg==='ito'?'本の割引券ももらった。':'向かいの雑貨屋の割引券ももらった。'):'教えているうちに、自分の復習にもなった。'):''),job.place,'バイトを終えて');
    }
  }
  // Retain drafts as history only if leave ended the run. On returning
  // from a temporary break, the usual application calendar still applies.
  function applicationNotes(m){
    const apps=m.life.applications,rows=[];
    if(m.fundingStopped)rows.push('GROW・学振は採択後も支給なし。');
    function grant(id,name,due){
      const lv=apps[id];
      if(m.recoveryEnding&&due>m.w){
        if(lv)rows.push(name+'　休学前の原稿 Lv.'+lv);
        return;
      }
      const status=id==='dc2'?(lv?'原稿 Lv.'+lv:'未着手')+'　':m[id]+(lv?'（'+drafts[lv]+'）':'')+'\n';
      const blank=m[id]==='未提出'&&!lv&&m.timeline.some(a=>a.id==='base:recovery'&&a.w===due);
      rows.push(name+'　'+status+MX.date(due)+'締切'+(blank?'（療養中に締切、初稿なし）':''));
    }
    for(const [id,g] of Object.entries(grants))grant(id,g.name,MX.at(...g.due));
    if(firstDC2(m)&&m.w>=MX.jsps(2).open)grant('dc2','学振DC2',MX.jsps(2).due);
    return rows.join('\n');
  }
  function scholarshipRecord(s,waiver){
    const m=s.m,l=m.life;
    if(!l.decided)return ['奨学金　選択前','入学時に利用を決める。'];
    if(!m.loan)return ['奨学金　利用なし','修士課程の奨学金は申し込まなかった。'];
    const stopped=l.paid<24&&m.fundingStoppedAt<=104;
    const state=l.paid>=24?'24回支給済み':stopped?'支給停止':m.doc?'支給終了':'利用中';
    const payments='毎月2,000円 × '+l.paid+'回 ＝ '+yen(l.paid*2000)+'（生活費差引後）';
    const review=waiver?'返還免除の審査結果　'+waiver:
      m.thesis?.failed?'修論発表ができなかったため、今回は審査なし。':
      m.done||m.doc?'返還免除　今回は審査なし。':
      m.w<seniorDefense(m)?'修了後に返還する貸与型。':
      !defenseExpected(s)?'今年度の発表は難しそうだ。発表を見送ると、返還免除の審査もない。':
      '修論発表のあとに、研究の成果と発表内容をもとに返還免除を審査。';
    return ['奨学金　'+state,[(stopped?MX.date(m.fundingStoppedAt)+'から支給停止。'+(m.done||m.doc?'':'受給済みの分は返還免除審査の対象。'):''),payments,review].filter(Boolean).join('\n')];
  }
  function masterHistory(s){
    const m=s.m;
    if(!m.doc||!m.life.decided)return [];
    const grants=[m.grow&&'GROW　'+m.grow,m.dc1&&'学振DC1　'+m.dc1].filter(Boolean);
    const rows=[scholarshipRecord(s,m.waiver)];
    if(grants.length)rows.push(['修士課程での申請',grants.join('\n')]);
    return rows;
  }
  function summary(s){
    const m=s.m,l=m.life,c=m.career;
    const bag=['持ち物と所持金　'+yen(s.money),bagText(s)+(!MX.finished(s)&&l.flea?'\n今月のフリマ　'+find(l.flea).name+'　'+yen(find(l.flea).price):'')];
    if(m.doc)return [bag];
    const waiver=m.waiver&&m.queue.findIndex(q=>q.waiverResult)>0?'':m.waiver;
    const d=MX.cal[c.intentWeek];
    const consultation=d?'M'+d.y+'の'+d.month+'月の希望':'進路相談での希望';
    const degree=m.recoveryEnding||c.route?'':c.deferred?'　M2の9月第4週に相談':'　M2の9月第4週に決定';
    return [
      ['進路'+degree,[careerRecord(m),consultation+'　'+(terms[c.intent]||'相談前'),
        'インターン　'+(c.interns.map(i=>firms[i].type).join('、')||'未参加'),
        !c.route&&!c.offers.length?'内定　なし':'',!m.recoveryEnding&&m.w<=MX.at(2,5,5)&&!allInterviewed(c)?'面接はM1の1月〜M2の5月第5週。':'',
        m.recoveryEnding?'':!c.route&&c.deferred?'先生と修了後の進路を相談しよう。':!c.route&&c.offers.length?'内定をもらっても、9月の面談で博士進学を選べる。':''].filter(Boolean).join('\n')],
      ...(c.lastInterview?[['直近の面接　'+c.lastInterview.name,c.lastInterview.topic+'\n'+(c.lastInterview.ok?'「'+c.lastInterview.note+'」':c.lastInterview.note)]]:[]),
      ['申請書',applicationNotes(m)],
      scholarshipRecord(s,waiver),
      bag
    ];
  }
  globalThis.MLife={recorderNote,finalShoppingWeek,masterHistory,askCompany,offerNote,init,week,deposit,inventory,inventoryWeek,equipment,itemName,description,careerLabel,careerRecord,staying,bagText,dcAdvice,dcConflict,openDeadlines,grantConflict,grantGuide,restoreDeadlines,duringLeave,allInterviewed,after,actions,choose,doAction,summary,use,useBook,has,exemption,calendar,researchScore,waiverProgress};
})();

