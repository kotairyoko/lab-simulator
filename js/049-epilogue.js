
// The archive and the live ending read the same story. No draws, clock or
// changes to the run, even when opening an ending from an older save.
globalThis.Epilogue=(()=>{
  'use strict';
  const short=(heading,text)=>({heading,paragraphs:[text]});
  function bachelor(s){
    const f=s.flags||{};
    if(!f.delivered||f.graduated===false)
      return short('一年先の卒業式','翌春も卒研を続け、今度は自分の手で卒論を提出した。一年遅れの卒業式には、先に卒業した同期が花を持って来てくれた。');
    if(s.route==='home')return short('机をひとつ移って','固体量子研の修士課程に進んだ。春に初めて後輩に聞かれたのは、去年の自分と同じ「この装置、どこから電源を入れるんですか？」だった。');
    if(s.route==='nov')return short('新しい大学の食堂で','他大学のマクロ量子研に進み、慣れない構内を歩き回った。最初に覚えた近道は、実験室から食堂へ抜ける道だった。');
    if(s.route==='feb')return short('初めての出張鞄','同じ大学の量子ビーム研に進んだ。初めての施設実験に出かける朝、鞄の中には新しい実験ノートと、先輩に勧められた夜食が入っていた。');
    return short('春からは作業着で','学部を卒業し、計測機器の会社に就職した。新人研修で渡されたテスターが卒研で使ったものと同じで、少しほっとした。');
  }
  function jobType(name){
    if(/材料研|基礎研|物性研|デバイス研/.test(name))return 'research';
    if(/京阪材料産業|星河電機|西嶺半導体|西都化学|鳴滝電工/.test(name))return 'production';
    return 'instruments';
  }
  function firstJob(name,career){
    return career?.questions?.[name]?.firstDay||{
      research:'入社後、初めて提案した実験が通った。その日の帰り道に、研究室の先生に短いメールを送った。',
      production:'製造現場で試作品のばらつきを調べることになった。試料に一つずつ番号を振る手際のよさに、先輩が驚いた。',
      instruments:'初めて納めた測定器が、数年後、母校の学生実験で使われていると知った。'
    }[jobType(name)];
  }
  function master(m){
    const c=m.career||{};
    if(c.noDegreeJob){
      const name=c.company||c.offerReview?.name||m.destination||'内定先';
      return short(m.lab==='theory'?'黒板から離れた春':'実験着を脱いだ春','修士課程を中退し、四月から'+name+'で働き始めた。'+firstJob(name,c));
    }
    if(!m.completed){
      const reason=c.offerReview?.status==='revoked'?'電話で聞いた「応援しています」という言葉を胸に、':
        c.offerReview?.status==='declined'?'内定を辞退して研究室に残り、':'';
      const again=m.lab==='beam'&&c.nextRun?'前年に立てた計画を手に、もう一度ビームラインへ向かった。':'';
      const phd=c.route==='phd';
      return short('三年目の修士号',again+reason+'M3で修士号を取得した。'+(phd?'翌春、念願の博士後期課程に進んだ。':
        '就職活動を経て、春から企業で働き始めた。面接でいちばん長く話したのは、最後の一年のことだった。'));
    }
    if(c.route==='phd')return short('今度は博士一年生','修士号を取得し、博士後期課程へ進んだ。'+({
      theory:'席に着いたら、円が黒板の半分を空けてくれていた。「修論の最後に書いた、今後の課題。今日からできるね」',
      macro:'四月の実験室で、新しい四回生に「私もここへ来たときは、どの引き出しも一度は開けたよ」と笑った。',
      beam:'最初の施設実験に向けて、自分がもらった持ち物リストに数行書き足し、後輩に渡した。'
    }[m.lab]||'自分で初めて立てた一年分の実験計画を先生に見せたら、「で、一番やりたいのはどれ？」と聞かれた。'));
    const name=c.company||m.destination||'内定先';
    return short('新しい職場で','修士号を取得し、'+name+'に就職した。'+firstJob(name,c));
  }
  // Use the project behind the doctorate, even if the player switched
  // projects between the hearing and graduation.
  function thesisProject(m){
    const d=m.doc.degree||{},ps=m.projects||[],papers=m.papers||[];
    const ref=d.result??d.publications?.[0]??d.publication;
    return ps[d.figure?.project]||ps[papers[ref]?.project]||ps[m.active]||{};
  }
  function researchMemory(m,p){
    if(p.kind==='theory'){
      if(p.confirmed)return '「'+p.title+'」。自分の計算の上に、届いたばかりの測定点を重ねた日のことは、今もよく覚えている。';
      if(p.request?.result==='negative')return '実験の点が、予想した曲線から外れた。博士の頃、そこに引いた赤い丸が、次の研究の出発点になった。';
      return '「'+p.title+'」。黒板いっぱいの式が最後に二行になった日、円と二人で、消す前に写真を撮った。';
    }
    const runs=p.data||[],figs=p.figs||[],selected=m.doc.degree?.figure;
    const lead=figs[selected?.index],run=runs[lead?.data];
    const mode=run?.mode||lead?.mode;
    const has=k=>runs.some(d=>d.mode===k);
    const across=(axis)=>runs.some(d=>d[axis]<0)&&runs.some(d=>d[axis]>0);
    const pressure=runs.filter(d=>Number.isFinite(d.pressure));
    // Use the hearing's own notebook. A proposal in it is not a measurement.
    if(p.key==='pressure'){
      const high=pressure.some(d=>d.pressure>0),zero=pressure.some(d=>d.pressure===0);
      if(high&&!zero){
        const at=run?.pressure>0?run.pressure:pressure[0].pressure;
        return '博士の頃、'+at+' GPaで測った抵抗の図に「圧力を戻したら？」と書いた。今でも、図の余白には次に確かめたいことを一つ残す。';
      }
      if(!high)return zero?'博士の頃に測った常圧の抵抗曲線を見て、圧力をかけたらどこが変わるだろう、と考えた日のことを思い出した。':'博士の頃、圧力の目盛りを何度も確かめた。今でも、図を見るとまず測定条件に目が行く。';
    }
    if(['metal','magnet','synth'].includes(p.key)&&!(p.synthesisTc===50&&p.synthRevealed)){
      if(has('resist')&&!has('mag'))return p.key==='magnet'?
        '博士の頃の抵抗曲線には、「磁化にも同じ温度で変化が出るだろうか」と書き込んだ。一枚の図から次の問いを探す癖は今も残っている。':
        '博士の頃、抵抗の図の横に「結晶全体で起きているのか。次は磁化も」と書いた。一つの測定でどこまで言えるか、今も考える。';
      if(has('mag')&&!has('resist'))return '博士の頃に描いた磁化の図。余白の「抵抗はどうなる？」という一行を見て、今も次に測りたいものが浮かぶ。';
      if(!has('mag')&&!has('resist')&&p.key!=='synth')return '博士課程で覚えた、物性の変化を別の角度から確かめる方法を考える習慣が今も役立っている。';
      if(p.key==='metal'&&has('mag')&&has('resist'))return '博士の頃、'+(mode==='mag'?'磁化の図の隣に抵抗の図':'抵抗の図の隣に磁化の図')+'を並べた。一つの測定でどこまで言えるか、考えるきっかけになった。';
    }
    if(p.key==='bandshift'&&![20,77].every(t=>runs.some(d=>d.temperature===t)))
      return '博士の頃のバンド分散図には「温度を変えるとどうなる？」と書いた。エネルギーの基準を丁寧に合わせる癖は、今も残っている。';
    if(p.key==='piezo'&&!runs.some(d=>d.sweepKind==='piezo')&&!across('strain'))return '博士の頃の磁化の図を思い出した。試料に力をかける向きまで図に描くと、実験の様子が伝わった。';
    if(p.key==='current'&&!runs.some(d=>d.sweepKind==='current')&&!across('currentMA'))return '電流の向きを変えたら、NMRのピークはどう動くか。博士の頃、測る前に予想をノートに描く習慣がついた。';
    if(['nmr','newnmr','continue'].includes(p.key)&&p.kind==='nmr'&&(mode==='t1'||has('t1')&&!has('spectrum')))return '博士の頃、磁化の戻り方を追った図を思い出した。今でも、曲線を当てはめる前に測定点を一つずつ眺める。';
    const memories={
      splitting:'手帳に貼ったのは、博士論文に載せたNMRスペクトル。「二本に見える」と「二本に分かれた」の違いを教わった図だ。',
      current:'電流の向きを反転してNMRのピークを見比べた頃から、対照実験を一つ入れるのが習慣だった。',
      pressure:'博士の頃、圧力をかけた試料と同じくらい、常圧の試料を丁寧に測ったことを思い出した。',
      ac:'交流磁化率のわずかな変化を追っていた頃から、温度を変えた時刻までノートに残していた。',
      nmr:'NMRのスペクトルを温度順に並べた博士の頃から、図を重ねて変化を探すのが好きだった。',
      newnmr:'新物質のNMRで覚えた、信号が見つからなかった範囲も記録する習慣が役に立った。',
      fieldpeak:p.fieldRiseNoticed?'「磁場をかけると転移温度が上がる？」と書き込んだ博士時代の相図を、新しい机にも飾った。':'机には博士時代の抵抗曲線を飾った。磁場を変えるたび、次の点がどこに来るか考えた頃の図だ。',
      piezo:'結晶を伸ばしたときと縮めたときの磁化を重ねて眺めた日から、軸の取り方には人一倍うるさかった。',
      bandshift:'博士の頃、20 Kと77 Kの電子バンドを何度も重ねた。今でも、図を二枚見比べるときは、まず目盛りをそろえる。',
      anisotropy:'初めて結晶の向きを任された施設実験を思い出した。測定の前に試料の向きをノートに描く癖は、今も残っている。',
      beam:'施設実験で夜明けに次の当番へ渡したノートのように、今でも最後の一行には「次に試すこと」を書く。',
      synth:p.synthesisTc===50&&p.synthRevealed?'50 K級の超伝導体を作ったときの炉の温度記録は、何度も読み返した。':'結晶を育てていた頃から、うまくいかなかった日の記録ほど丁寧に残していた。',
      magnet:'抵抗と磁化を同じ温度軸で見比べた頃から、違う測り方で同じ現象を確かめるのが好きだった。'
    };
    return memories[p.key]||(p.kind==='arpes'||m.lab==='beam'?'施設実験で身につけた、次の当番が読んですぐに動けるように記録を残す習慣が、新しい職場でも役に立った。':
      '研究室の先輩に教わった通り、実験ノートには次に試したいことを一行残した。');
  }
  // These are fictional career totals, not a forecast of real citations.
  // Diminishing returns prevent a single exceptionally high stat from
  // dominating. The publication count includes all papers already in print.
  function profile(s,kind,score){
    const m=s.m,stats=s.stats||{},papers=(m.papers||[]).filter(p=>p.status==='published');
    const skill=id=>Math.max(0,Number(stats[id])||0);
    const mastery=id=>skill(id)/(240+skill(id));
    const forte=['exp','analysis','read','talk','study'].reduce((a,b)=>skill(a)>=skill(b)?a:b);
    const ability=.24*mastery('exp')+.24*mastery('analysis')+.22*mastery('read')+.20*mastery('talk')+.10*mastery('study');
    const work=papers.reduce((n,p)=>n+(p.first?3:1)+(p.editorsChoice?1:0)+(p.first&&['Nature','Science'].includes(p.journal)?4:0),0);
    const invitations=(m.talks||[]).filter(t=>t.y>=3&&t.invited).length;
    const standing=ability+Math.min(.16,(work+invitations)/110);
    const years=38-Math.max(0,Math.min(2,(m.doc.outcome?.year||3)-3));
    const rate={faculty:1.05,pd:.92,postdoc:.84,research:.54,instruments:.14,production:.2,undecided:.46}[kind]??.5;
    // The original career thresholds still use standing. Only very strong
    // profiles approach the extra 13 papers per year (before the job factor).
    const strength=Math.min(1,standing/.80);
    const annual=.45+9.5*standing**1.5+13*strength**8;
    const total=Math.min(800,papers.length+Math.round(years*rate*annual));
    // The same 100-point assessment shown at graduation has 70% of the
    // influence factor. Keep the score's biggest gains near the top.
    const grade=(score??Graduation.doctoralAssessment(s).total)/100;
    const impact=.30*strength+.70*grade**4;
    const h=Math.min(300,total,Math.round(300*(total/800)**.7*impact));
    return {forte,standing,papers:total,h};
  }
  const turningPoint={
    exp:'三十代のある冬、夜になると消える雑音に悩まされた。建物の設備担当に運転時刻を聞きに行き、隣の部屋のポンプが動くたびに信号が揺れることを突き止めた。',
    analysis:'三十代の頃、解析から外していた測定開始直後の数点を調べ直した。試料を替えても残るずれを追ううちに、装置の温度計が追いつくまでの時間を見積もれるようになった。',
    read:'三十代の頃、古い論文の脚注に、自分と同じ失敗の記録を見つけた。思い切って連絡すると、返事には論文に載らなかった図が三枚も添えてあった。',
    talk:'三十代の研究会で、休憩時間に頼まれてもう一度図を描いた。紙コップをどけて隣の人が描き足した一本の線から、十年続く共同研究が始まった。',
    study:'三十代の頃、測定値の桁が合わず、教科書の最初の式から計算し直した。途中で見つけた単位の取り違えは、その後も新人に話す定番の失敗談になった。'
  };
  const theoryTurningPoint={
    exp:'三十代のある晩、計算が終わるのを待つ間に、極端に簡単な場合だけ手で解いた。朝、計算機の出した答えと符号が逆だった。以来、新しいプログラムには手で解ける例を一つ添えた。',
    analysis:'三十代の頃、飛び離れた一点が気になって、その近くだけ刻みを細かくした。拡大した図には、細いけれど確かに幅を持った相が現れた。',
    study:'三十代の頃、実験のグラフとちょうど二倍ずれた。単位胞あたりか、原子一個あたりか。単位の書き方一つで午後が丸ごと過ぎた話を、学生には何度もした。'
  };
  // Use the thesis notebook and completed milestones, never the last opened
  // project, a proposed experiment, or a conference application. The order
  // also resolves overlaps identically on every reload.
  // A later invitation, even one declined, replaces doc.overseas. Legacy
  // trips have just their start week, with four consecutive weeks reserved.
  const studiedAbroad=m=>m.doc.overseas?.status==='returned'||m.doc.visitsAbroad?.some(v=>
    v.completed??(v.start!==m.doc.overseas?.start&&m.w>v.start+3));
  function researchCareer(m,p,standing,first,job){
    const landmark=m.papers?.some(a=>a.first&&a.status==='published'&&(a.published??a.online)>104&&
      (a.published??a.online)<=m.w&&(a.lv>=18||['Nature','Science'].includes(a.journal)));
    if(landmark&&standing>=.50)return {
      heading:'図の外の一点',first,
      later:job+'四十代で研究室を持った。博士の頃の論文を読んだ学生に「この図、右端の先はどうなってるんですか」と聞かれた。答えは出なかった。それが五十代まで続く研究の始まりだった。',
      last:'定年の最終講義で、昔の図をスクリーンの左端に小さく映した。右側には、あの学生と、その教え子たちが見つけた相が広がっていた。「やっと全部、一枚に収まりました」'
    };
    const international=MEvents.creditedTalks(m).filter(t=>!t.repeat&&t.y>=3&&t.international);
    if(international.length>=2||international.some(t=>t.invited)||studiedAbroad(m))return {
      heading:'二つの時計',first,
      later:'四十代、海外の研究室と毎週、画面越しに議論するようになった。片方の朝がもう片方の夕方。五十代に始めた学生交換で、相手の国の朝ごはんまで詳しくなった。',
      last:'定年の日、壁の時計を二つ外していたら、画面の向こうから「一つ、残しておいて」。次の担当は、最初の交換留学生だった。二人で来週の予定を決めかけて、笑った。'
    };
    const taught=[3,4].every(y=>m.taYears?.[y]?.accepted&&m.taYears[y].seen?.includes(4));
    if(taught&&Object.values(m.social?.mentored||{}).some(n=>n>=2))return {
      heading:'いちばん後ろの席',first,
      later:job+'四十代で准教授になり、卒研生の輪読を受け持った。博士の頃にTAで座った、いちばん後ろの席。五十代には、質問したくてうずうずしていても、学生同士で答えを探すまで待てるようになった。',
      last:'定年を迎える三月、最後の輪読で学生が一枚の紙をくれた。余白にびっしり、みんなが一年かけて考えた質問が書いてある。一番下に小さく「先生、来週も来ていいですよ」。'
    };
    if(p.kind==='theory')return {
      heading:'消さずに残した一行',first,
      later:job+'四十代で准教授になった。毎週金曜、黒板のすみには実験家が持ち込んだ説明のつかない図が一枚。五十代、'+
        (standing>=.50?'教授になって研究室が移ったときも、その一角だけは空けておいた。':'何度も描き直した曲線が、たった二項の模型から出てきた。'),
      last:'定年の前日、黒板を拭いていると「その一行、消さんといてください」と声がした。振り向くと、チョークを持った院生がいた。「続き、書いてみてもいいですか」'
    };
    if(p.kind==='arpes'&&(p.data||[]).some(d=>d.w>104&&d.mode==='arpes'))return {
      heading:'夜明けのビームライン',first,
      later:'四十代に放射光施設の研究員になった。五十代に任された新しいビームラインで最初に試したのは、博士の頃、試料の向きを変えるたびに見失っていた、かすかなバンドだった。',
      last:'定年を迎える朝、最後の夜勤を終えて扉を開けた。朝の班の学生が駆けてくる。「さっきのバンド、反対側にも出てます！」。荷物を置いて、もう一度モニターの前に座った。'
    };
    if(['pressure','piezo','current'].includes(p.key)&&p.dev>=3)return {
      heading:'一号機のねじ穴',first,
      later:'四十代、大学の技術職員と、試料を取り付けたまま条件を変えられる装置を作った。五十代には各地の研究室に図面を送るようになった。届く写真は、どれも少しずつ形が違った。',
      last:'定年の日、教え子が持ってきたのは、ずいぶん小さくなった最新型だった。底に使わないねじ穴が二つ。「一号機の台にも載りますよ」。二人で古い台を探しに倉庫へ向かった。'
    };
  }
  // Each new story follows one object or question from the first job to
  // retirement. The four field stories require work in the thesis notebook.
  const academicStories={
    echo:{
      heading:'クッキー缶の銅線',
      start:job=>job+'になった春、荷ほどき中の机を見て、学生が聞いた。「先生、その缶、おやつですか？」「いや、コイルの材料」',
      turning:'三十代の冬、冷やすとNMR信号が消える結晶に出会った。もっと早くエコーを拾えないか。缶から太さの違う銅線を取り出しては、コイルを巻き直した。',
      later:'パルスの間隔を詰めると、低温でも信号が戻ってきた。四十代で学生と作った回路は、信号を拾い始めるまでの時間が自慢だった。五十代には、その学生の研究室から改良版が届いた。',
      last:'定年の日、卒業生から懐かしい缶を渡された。ずしりと重い。「今度は何ミリの線やろ」。ふたを開けると、ぎっしりクッキーが詰まっていた。'
    },
    polarization:{
      heading:'傾けて見る絵はがき',
      start:job=>job+'になってから、出張帰りの列車は一本遅い便を取るようになった。きっかけは、ある夜の「あと十分」だった。',
      turning:'「偏光を替えて、もう一枚だけ」。三十代最後のビームタイムも、残り十分。さっきまで何も見えなかった場所に細い弧が浮かび、途切れていたフェルミ面の輪郭がつながった。',
      later:'四十代から放射光施設で実習を受け持った。片方の画像だけを見せて、続きを予想してもらう。五十代になる頃には、二枚目を見せる前に「光の向き、変えられますか」と手が挙がるようになった。',
      last:'定年のお祝いに届いた絵はがきは、傾けるとあの二枚が切り替わる仕掛けだった。右へ、左へ。もう何百回も見たはずなのに、弧が現れるたびに口元がゆるむ。'
    },
    crystal:{
      heading:'七番の端っこ',
      start:job=>job+'として受け取った最初の試料箱。中には、七番と書いた包みが二つあった。',
      turning:'三十代の大半を費やした謎は、この二片から始まった。同じ結晶から切り出したのに、片方だけが超伝導になる。どっちが結晶の端だったか、誰も覚えていなかった。',
      later:'四十代には、顕微鏡の横にカメラを据えて、結晶を切る前に必ず写真を撮った。五十代、学生が組成の分布と転移温度を一枚の地図にした。超伝導になる細い帯は、結晶の縁に沿っていた。',
      last:'定年を祝う会で、大きなカステラに包丁を入れようとした教え子が手を止めた。「先生、切る前に写真！」。全員で一枚撮ってから、端っこをもらった。'
    },
    envelope:{
      heading:'金曜に開ける封筒',
      start:job=>job+'の頃に、実験仲間と約束をした。木曜までに予想を紙に書いて封をする。結果を見せてもらえるのは金曜だ。',
      turning:'「比熱の山は一つ」。三十代のある金曜、自信満々で封筒を開けたら、向こうのグラフには山が二つあった。二人とも、しばらく笑いが止まらなかった。',
      later:'四十代でようやく二つの転移を説明できる模型にたどり着いた。五十代、合同ゼミでは実験の学生も封筒を持ってきた。中身は、理論の学生が次にどんな近似をするかの予想だった。',
      last:'定年前の最後の金曜、古い相棒が封筒を差し出した。中には「来週も、こいつは金曜の昼にここへ来る」。一週間後、いつもの席に着くと、もう弁当が二つ置いてあった。'
    },
    airport:{
      heading:'欠航便の共同研究',
      start:job=>job+'の頃の思い出を一つだけ飾っている。空港のレストランの紙ナプキンだ。',
      turning:'三十代、雪で飛行機が飛ばず、空港で相席になったのは、ついさっき学会で激論を交わした相手だった。夜が明ける頃には、お互いが何を「転移温度」と呼んでいるのか、ようやく分かった。二通りの定義を書いたのが、あの紙ナプキンだ。',
      later:'四十代、二つの研究室で同じデータを別々に解析し、判定の仕方で相図がどれだけ変わるかを発表した。五十代には、相手の大学の冬学期に毎年一度、二人で講義をするようになった。',
      last:'定年記念の講演に、あの人が海を越えてやってきた。「今日は早く寝よう。明日の便は飛ぶからね」。そう言った二人がホテルに戻ったのは、朝食の始まる時刻だった。'
    },
    erratum:{
      heading:'式（7）のマイナス',
      start:job=>'あれは'+job+'になって何年目だったか。以来、メールの件名に自分の論文の題名があると、少し身構える。',
      turning:'三十代で出した論文の式（7）に、マイナスが一つ足りなかった。計算には正しい式を使っていたが、読者が同じ答えにたどり着けない。指摘してくれた大学院生に途中の式を送り、訂正を出した。',
      later:'その学生とは四十代に共著論文を書いた。互いの原稿を一行ずつ追う習慣は五十代まで続いた。「全部合いました」とだけ書かれたメールが、何よりうれしかった。',
      last:'定年講演の前夜、スライドが赤字一か所で戻ってきた。直されていたのは、二人が初めて会った年だ。'
    },
    pause:{
      heading:'待っている三分間',
      start:job=>job+'になって初めて進行を任されたゼミは、予定より二十分も早く終わった。',
      turning:'三十代の頃、卒研生に言われた。「質問を考えているうちに、先生が答えまで言っちゃうんです」。翌週から発表のあとに三分間、全員で黙って考えることにした。',
      later:'四十代のある日、その三分間に一人の学生が前のページへ戻り、グラフの軸を指さした。そこから始まった議論は五十代に入っても続き、ずっと信じてきた相図を描き替えることになった。',
      last:'定年の最終講義。話し終えると、満席の講義室がしんとした。少し不安になったところで、最前列の卒業生が腕時計を指さした。まだ、あと一分あった。'
    },
    poster:{
      heading:'床に広げたポスター',
      start:job=>'学会には必ず、折り畳みの座布団を持っていく。'+job+'の頃からの習慣だ。',
      turning:'三十代のある春、発表を聞き逃したという学生に駅の改札で呼び止められた。二人で隅のベンチに移り、足元に広げたポスターの四隅を鞄と靴で押さえた。気づいたら電車を二本逃していた。',
      later:'四十代で小さな研究会を始めた。撤収の時間を気にせずに済むよう、会場は翌朝まで借りた。五十代には、あの駅で会った学生が世話人を引き受けてくれた。',
      last:'定年の年も研究会に出かけた。会場の隅に一枚だけ、やけに低い位置に貼られたポスターがある。前であの人が座布団に座って待っていた。鞄から自分の一枚を出した。'
    },
    author:{
      heading:'著者欄の一行目',
      start:job=>job+'になって、一番よく通ったのは渡り廊下の先の工作室だった。',
      turning:'三十代、どうしても試料が割れると相談したら、技術職員が鉛筆で小さな切れ込みを描き足した。冷やしたときに、台のほうが少したわむ。次の試料は朝まで無事だった。',
      later:'四十代、二人でその仕組みを論文にした。筆頭著者は切れ込みを考えた本人だ。五十代には工作室の前に、論文を読んだ各地の学生から試作品が届くようになった。',
      last:'定年の挨拶に工作室を訪ねた。古い図面が額に入っている。「懐かしい。この図、私が描いたんでしたっけ」「先生が描いたのは、こっちの割れたやつです」'
    },
    textbook:{
      heading:'読者の演習とする',
      start:job=>job+'になって初めての引っ越し。段ボールを開けると、同じ教科書が二冊出てきた。',
      turning:'三十代、講義の準備中に「以下は読者の演習とする」の一行で手が止まった。学生時代の一冊には、同じところに大きく「あとで」と書いてあった。',
      later:'四十代に講義ノートを本にする話が来た。あの計算だけは一行も飛ばさずに書いた。五十代の改訂では、読者から届いた、もっと短くてきれいな別解も載せた。',
      last:'定年を迎えて本棚を整理していると、初版を抱えた学生が来た。「先生、もっと短くできます」。段ボールを一つ机代わりにして、第三版の打ち合わせが始まった。'
    }
  };
  function academicCareer(kind,label,standing,m,p,forte,recent){
    const classic=university(kind,label,standing,m,p);
    if(m.doc.career?.missedInvitationWeek&&kind!=='faculty')return classic;
    const runs=(p.data||[]).filter(d=>d.w>104&&d.w<=m.w);
    const talks=MEvents.creditedTalks(m).filter(t=>!t.repeat&&t.y>=3);
    const published=(m.papers||[]).filter(a=>a.status==='published'&&(a.published??a.online)>104&&(a.published??a.online)<=m.w);
    const theory=p.kind==='theory'||m.lab==='theory';
    const choices=[],others=[];
    const add=(key,match,shared=false)=>{
      if(match)choices.push(academicStories[key]);
      // A later-life experience is possible even if the student did not
      // already do it in graduate school. Never cross thesis disciplines.
      else if(shared)others.push(academicStories[key]);
    };
    add('echo',p.kind==='nmr'&&runs.some(d=>d.mode==='spectrum'||d.mode==='t1'));
    add('polarization',p.kind==='arpes'&&runs.some(d=>d.mode==='arpes')&&
      ((p.figs||[]).some(f=>f.derived==='fermi')||new Set(runs.map(d=>d.direction).filter(Boolean)).size>1));
    add('crystal',['resist','ac'].includes(p.kind)&&runs.some(d=>['resist','mag','ac','xrd'].includes(d.mode)));
    add('envelope',p.kind==='theory'&&(p.confirmed||p.reportedExperiments?.length||runs.some(d=>d.mode==='calc')));
    add('airport',studiedAbroad(m)||talks.some(t=>t.international&&(t.invited||t.award)),true);
    add('erratum',published.some(a=>a.first&&(a.round>0||a.editorsChoice)),true);
    add('pause',m.doc.degree?.history?.some(e=>e.label==='再審査　合格')||
      globalThis.MTA?.teachingYears(m)>0,true);
    add('poster',talks.length>=3||talks.some(t=>t.invited||t.award),true);
    if(!theory)add('author',published.some(a=>!a.first&&a.sent>104&&a.sent<=(a.published??a.online)),true);
    add('textbook',talks.some(t=>t.readingSubject)||forte==='read'&&published.some(a=>a.first),true);

    // Resolve multiple matches using completed work, without advancing the
    // game's random stream. The album is newest first. Exhaust unseen
    // candidates before reusing the one that appeared least recently.
    if(choices.length>1){
      choices.push(classic);
      const offset=(published.length+talks.length+['exp','analysis','read','talk','study'].indexOf(forte))%choices.length;
      choices.push(...choices.splice(0,offset));
    }else choices.push(classic);
    const pool=choices.concat(others);
    const age=story=>recent.indexOf(story.heading);
    const story=pool.find(b=>age(b)<0)||pool.reduce((a,b)=>age(a)>=age(b)?a:b);
    if(story===classic)return classic;
    const job=kind==='pd'?'学振PD':academicSite(label)+(kind==='faculty'?'の助教':'のポスドク');
    return {...story,first:researchMemory(m,p)+'　'+story.start(job)};
  }
  function academicSite(label){
    return label.replace(/\s*(助教|ポスドク)$/,'').replace(/・(.+)$/,'の$1グループ')||'新しい研究室';
  }
  function university(kind,label,standing,m,project){
    const missedInvitation=m.doc.career?.missedInvitationWeek;
    const site=academicSite(label);
    const first={
      faculty:'博士号を取得し、'+(site||'新しい研究室')+'の助教になった。着任初日、廊下で「先生」と呼ばれ、後ろを振り返ってしまった。',
      pd:'博士号を取得し、学振PDとして受入先に移った。申請書で何度も直した模式図を、今度は'+(project.kind==='theory'?'黒板':'装置')+'の前に広げた。',
      postdoc:'博士号を取得し、'+(site||'新しい研究室')+'でポスドクとして働き始めた。新しい机に置いた最初の一枚は、博士論文に載せきれなかった図だった。'
    }[kind];
    // A missed invited talk closed the faculty recruitment route. The
    // fellowship can still lead to a permanent research position.
    if(missedInvitation&&kind!=='faculty')return {
      heading:'世話人からの手紙',first,
      later:'四十代に研究所の常勤研究員となった。五十代には若手の研究会で世話人を務め、初めて講演を頼む相手には、必ず一度電話で話を聞いた。',
      last:'定年を迎えた春、かつて講演を依頼した若手から手紙が届いた。「今度は、私たちの研究会でお話しいただけませんか」。その日のうちに返事を書き、手帳に大きな丸をつけた。'
    };
    const job=kind==='faculty'?'':'任期のある研究職を経て大学の助教になり、';
    const career=researchCareer(m,project,standing,first,job);
    if(career)return career;
    if(standing>=.50)return {
      heading:'最後の講義の一枚目',first,
      later:job+'四十代で准教授となり、やがて教授として研究室を持った。五十代に始めた合同ゼミには、いつしか自分の教え子が、さらにその学生を連れて来るようになった。',
      last:'定年の最終講義で、最初に映したのは卒研の頃のノートだった。「先生、ここ、計算が一桁違いますよ」と前の席から声がして、思わず笑った。最後の講義まで、ちゃんとゼミになった。'
    };
    if(standing>=.33)return {
      heading:'研究室の合鍵',first,
      later:job+'四十代に准教授へ昇進した。学生が一人で装置を扱えるようになると、次の春はその学生に新人の指導を任せた。五十代には他大学からも学生が習いに来た。',
      last:'定年退職の日、実験室の鍵を返す前にもう一度だけ扉を開けた。最初の教え子が作った測定手順書に、今年の四回生が新しい図を貼っていた。'
    };
    return {
      heading:'予約表のすみの名前',first,
      later:'四十代で大学の共同利用施設に移り、測定の相談窓口を引き受けた。五十代には年に一度、若手向けの実習を開くようになった。',
      last:'定年を迎えた三月、施設の予約表に懐かしい名前を見つけた。第一回の実習で会った学生が、今度は自分の研究室の学生を連れて測定に来ていた。'
    };
  }
  function company(kind,name,standing,p,career){
    const first='博士号を取得し、'+(name||'企業の開発部門')+'に就職した。'+(career?.questions?.[name]?.firstDay||'');
    if(kind==='research')return {
      heading:'会社と大学を行き来した試料',
      first:first+'最初の担当は、新しい材料の性能をどう測れば、別の工場でも同じ結果が出るかを調べる仕事だった。',
      later:(standing>=.45?'四十代で研究チームを率いるようになった。':'四十代で大学との共同研究を担当した。')+'大学と会社で同じ試料を測り合ううちに、結果の食い違いから新しい評価法が生まれた。五十代にはその手法を使った論文が海外からも届いた。',
      last:'定年退職の際に贈られたのは、小さな額に入った一枚の伝票だった。最初の試料を大学へ送ったときの控えを、共同研究者が大事に取っておいてくれた。'
    };
    if(kind==='production')return {
      heading:'十個目の試作品',
      first:first+'最初の試作で一番よくできた一個を見せると、先輩に「あと九個は？」と聞かれた。',
      later:'四十代、試作品を作った順に並べると、炉を止めた翌朝だけ特性がずれることに気づいた。現場と一緒に立ち上げの手順を改め、五十代には海外の工場にも教えに行った。',
      last:'定年の日、後任が十個の試作品を机に並べた。「今日の分、全部です」。一つずつ手に取って、最後の引き継ぎを終えた。'
    };
    if(p.kind==='arpes')return {
      heading:'午前二時の引き継ぎ',first:first+'最初の出張先は、博士の頃に泊まり込んだ実験施設だった。',
      later:'四十代、交代のたびに測定条件を一から読み上げる様子を見て、結晶の向きと温度の履歴を一画面で追えるようにした。五十代には、海外の施設からも「うちの装置にも付けたい」と声がかかった。',
      last:'定年の朝、午前二時に届いたメールを開いた。添付の写真には、画面の前で引き継ぎを済ませた学生が二人。片方はもう、椅子の上で眠っていた。'
    };
    if(p.kind==='nmr')return {
      heading:'信号のない場所',first:first+'微弱な信号を拾う受信機の開発に加わった。',
      later:'四十代、納品先の学生に「探したけど何も出なかった場所も、画面に残せませんか」と頼まれた。測定した範囲に薄く色を付けてみた。五十代に出した新型機にも、その機能は残った。',
      last:'定年の日、かつての学生が一枚のスペクトルを送ってくれた。「白いままの隙間が気になって、測ってみました」。そこに小さなピークが一本、立っていた。'
    };
    if(p.key==='synth')return {
      heading:'炉の前の椅子',first:first+'最初に担当したのは、結晶を育てる電気炉の温度制御だった。',
      later:'四十代、同じ設定でも炉によって結晶の出来が違うと相談された。試料のすぐそばに温度計を足し、冷め方の違いを調べた。五十代には、そのときの記録が社内の研修教材になった。',
      last:'定年を迎え、久しぶりに試験室をのぞいた。炉の前には、背もたれの傷まで見覚えのある椅子があった。若手が隣にもう一脚運んできた。「ちょうど今から、開けるところです」'
    };
    if(p.key==='piezo'||p.key==='pressure')return {
      heading:'力を抜いたあとで',first:first+'小さな試料に力をかける装置の設計を引き継いだ。',
      later:'四十代に開発した装置の検査では、力をかけていく途中と、元に戻す途中の両方を記録した。五十代、後輩が検査票にもう一つ欄を足した。「全部戻して、10分後」。',
      last:'定年の日、後任に最後の検査を任せた。片づけようとすると、「あと10分、ありますよ」。二人でコーヒーをいれて、値が落ち着くのを待った。'
    };
    return {
      heading:'卒研生が使うつまみ',
      first:first+'計測器の開発を任され、納品先の大学に通って学生の手元を観察した。',
      later:'四十代に手がけた新型機は、手袋をしたままでも隣のつまみを回してしまわないよう、間隔を少し広げた。五十代、改良を重ねたその機種が母校にも入った。',
      last:'定年を前に母校を訪ねると、学生が手袋をしたまま、画面から目を離さずに装置を操作していた。「これ、使いやすいやろ」。口に出すのは、ちょっと照れくさかった。'
    };
  }
  function laterJob(academic){
    return {
      heading:'少し遅い辞令',
      first:'博士号を取った三月、就職先はまだ決まっていなかった。夏、学会で知り合った人から公募の知らせが届き、秋から共同利用施設の研究員として働き始めた。',
      later:academic?'四十代に施設の研究グループを任された。五十代には利用者と共同で新しい装置を立ち上げ、完成後の最初の実験を若手のチームに託した。':
        '四十代で施設の技術職員になり、装置の整備と利用者の相談を引き受けた。五十代には、新しく来た人に館内を案内するのが楽しみになった。',
      last:'定年の日、昔の自分によく似た若い利用者に声をかけられた。「この先のこと、相談してもいいですか」。片づけかけた椅子を一つ戻し、二人で求人票を広げた。'
    };
  }
  function doctor(s,{score,recent=[]}){
    const m=s.m,o=m.doc.outcome||{},offer=o.offer||{},label=offer.label||'';
    if(!o.degree){
      if(o.withdraw||offer.kind==='company')
        return short('春からは企業へ','博士課程を単位取得退学し、'+(label||'内定先')+'に就職した。'+firstJob(label,m.doc.career));
      return short('いったん大学を離れて','博士号を取得せず、進路が決まらないまま研究室を離れた。しばらくして機器の保守を手がける会社に就職し、今は各地の実験室を訪ねている。');
    }
    const kind=offer.kind==='company'?jobType(label):offer.kind||'undecided';
    const {forte,standing,papers,h}=profile(s,kind,score);
    const project=thesisProject(m);
    const bio=offer.kind==='company'?company(kind,label,standing,project,m.doc.career):
      ['faculty','postdoc','pd'].includes(kind)?academicCareer(kind,label,standing,m,project,forte,recent):laterJob(standing>=.45);
    const homecoming=m.partner&&m.social?.engagement?.id===m.partner?{
      rin:'家に着くと、奏恵が引き出しから大福を二つ出した。「今日はお疲れさん。明日は、何時まで寝よっか」',
      ito:'帰宅すると、二人の本棚の一番上に、あの春からずっと並んでいた博士論文が目に入った。',
      yu:'翌朝、いつものコーヒーを二人で飲みながら、今度はどこへ出かけようかと地図を広げた。',
      shiori:'その夕方、二人で鴨川沿いを遠回りして帰った。明日の手帳は、二人とも空白にしておいた。',
      gaku:'帰り道、二人で写真を撮った。昔と同じように少しぶれたけれど、今度は撮り直さなかった。'
    }[m.partner]:'';
    const turning=bio.turning||(project.kind==='theory'&&theoryTurningPoint[forte])||turningPoint[forte];
    const first=bio.start?bio.first:bio.first+researchMemory(m,project);
    return {heading:bio.heading,paragraphs:[first,turning,bio.later,bio.last+(homecoming||'')],papers,h};
  }
  function make(s,context={}){
    const m=s.m;
    if(m?.recoveryEnding||!m&&s.flags?.recoveryEnding)
      return short('久しぶりの昼ごはん','しばらく休んだある日、研究室の仲間から「ごはんだけでもどう？」と連絡が来た。久しぶりに集まって、次は桜の頃に会おうと約束した。');
    if(!m)return bachelor(s);
    return m.doc?doctor(s,context):master(m);
  }
  return {make};
})();

