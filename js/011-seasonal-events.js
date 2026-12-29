
'use strict';
globalThis.Seasonal = (() => {
  const moonviewWeek=24;
  const dates = {
    9: ['lorentz', '物理教室のオープンラボ「ローレンツ祭」', () => '物理教室の廊下にローレンツ祭のポスターが出てる。ほかの研究室の実験も見てみたいな。', 3],
    11: ['foundation', '創立記念日', () => 'あれ、講義棟がやけに静かやな。ちょっと早く着きすぎたかな。'],
    12: ['application', '大学院入試の願書提出', () => '今週は院試の出願や。願書の写真、ちゃんと貼ったよな……？', 3],
    13: ['tanabata', '七夕の短冊', () => '大部屋に笹が飾ってある。何色の短冊にしようかな。', 2],
    18: ['summer', '夏休みのはじまり', () => 'もう八月か。学内の自転車置き場も今日は空いてるな。'],
    [moonviewWeek]: ['moonview', '院試お疲れさま飲み会', () => '今夜は研究室のみんなと鴨川でお月見や。晴れるといいな。', 2],
    33: ['festival', '学園祭', () => '中庭からギターの音がする。そうか、今日は学園祭や！'],
    38: ['christmas', 'クリスマス', s => partner(s) ? '今日はクリスマス。待ち合わせまで、なんだかそわそわするな。' : '今日はクリスマス。奏恵がケーキを予約してくれたんやって。'],
    40: ['newyear', '新年のごあいさつ', s => s.research.thesis ? '年が明けた。卒論の図、発表ではどう見せようかな。' : '新しい手帳に、まずは卒論発表の日を書き込んどこ。'],
    45: ['valentine', 'バレンタインデー', () => '売店の入口、チョコでいっぱいや。もうそんな時期か。'],
    49: ['whiteday', 'ホワイトデー', s => s.flags.valentineFrom ? 'あのチョコのお返し、今日渡せるといいな。' : '売店のホワイトデーコーナー、帰りに寄ってみよ。']
  };

  const wishes = {
    study:'院試の問題が解けますように',
    exp:'自分の手でいいデータが取れますように',
    analysis:'グラフの小さな変化に気づけますように',
    read:'難しい論文も読み解けますように',
    talk:'自分の研究をうまく話せますように'
  };
  function wishText(key) {
    return Object.hasOwn(wishes,key) ? wishes[key] : '';
  }

  // Only the solid-state lab is at this outing. Its adviser also joins the scene.
  const moonviewReplies = {
    mio:'「川はずっと流れてるのに、月は動かへんね」　遥先輩と並んで、しばらく川面を眺めた。',
    kei:'「お団子、最後の一個やで。半分こしよか」　拓也先輩と分けたお団子は、きな粉がたっぷりだった。',
    haru:'「みんな、もうちょっと寄って！　月も入れるで！」　俊輔先輩のカメラに向かって、みんなで肩を寄せた。',
    tsumugi:'「今の月、描いてみたんやけど、どう？」　信彦先輩のスケッチに、月を横切る細い雲を描き足した。',
    ritsu:'「この川の音、うちのポンプにちょっと似てない？」　涼介先輩と耳を澄ませてみた。……たしかに似てる。',
    chihiro:'「こっちから撮ると、ちょうど橋の上に月が来るよ」　文孝先輩の隣でカメラを構えた。',
    azusa:'「きな粉とみたらし、一本ずつにしよか」　固体量子先生とお団子を一本ずつ交換した。',
    prof:'「今日は君らが主役やからね。さ、どうぞ」　先生がいちばん大きなお団子をお皿にのせてくれた。',
    rin:'「見て、このお団子。今日のお月さんみたいにまんまるやで」　奏恵と一緒にお団子を配った。',
    sora:'「ほら、川にも月が出たで」　幹彦が指さした先に、もう一つの月が揺れていた。',
    jun:'「あの過去問、一枚だけ逆さまにコピーしたの、実は僕なんだ」　勉強会の裏話に、智也と二人で笑った。'
  };

  function title(week, s) {
    if(s && dates[week]?.[0]==='application' && !WeekEvents.wantsExam(s,WeekEvents.weeks.entrance))return s.flags.firstChoice==='beam'?
      '本学の冬入試の募集要項を確認':'他大学の募集要項を確認';
    return dates[week]?.[1] || '';
  }

  const calendarVersion = 3;
  function versionAdded(week) {
    const entry=dates[week];
    return entry ? (entry[3] ?? 1) : 0;
  }

  function preview(s) {
    if(dates[s.week]?.[0]==='application'&&!WeekEvents.wantsExam(s,WeekEvents.weeks.entrance))return '今日は同期が夏の院試に出願する日。私も受験日程を確認しておこう。';
    return dates[s.week]?.[2](s) || '';
  }

  function isExamStudy(s,id) {
    return ['campus:study','campus:teach','campus:studyStyle'].includes(id) ||
      (id==='campus:lecture' && s.week===14);
  }
  function studyMotivation(s) {
    return s.flags.lorentzMotivated && !s.route && s.week<=WeekEvents.weeks.entrance ? 2 : 0;
  }

  function partner(s) {
    return Campus.partnerOf(s)?.id;
  }

  const holidayPlaces={gaku:'river',ito:'cafe',yu:'cafe',shiori:'classroom'};

  function closestFriend(s) {
    const students = Campus.members.filter(person => person.id !== 'nagi' || s.flags.theoryMet || s.bonds.nagi > 0);
    const contacts = Campus.contacts.filter(person => Campus.hasMet(s,person.id));
    // An exact tie favors the partner, or Rin, a classmate introduced in April.
    let best = partner(s) || 'rin';
    for (const person of [...students, ...contacts]) {
      if ((s.bonds[person.id] || 0) > (s.bonds[best] || 0)) best = person.id;
    }
    return best;
  }

  const kansaiSpeaker=id=>['ito','mio','tsumugi','kei','haru','rin','sora'].includes(id);
  const isSenior=id=>Campus.members.some(m=>m.id===id && /^[MD]/.test(m.year));
  function friendName(s,id) {
    return Campus.familiarName(id);
  }

  function leadIn(s, event) {
    const beat = (text,place,location) => ({text,place,location,actor:'self',pose:'normal'});
    switch (event.key) {
      case 'season-lorentz':
        return [
          {...beat('今日はローレンツ祭！　奏恵は光の実験、幹彦は宇宙線が見たいって。よし、順番に回ろう！','lorentz','物理教室・ローレンツ祭の受付'),title:'ローレンツ祭の案内図'},
          {...beat('あっ、スクリーンの縞が動いた！　鏡をほんのちょっと傾けただけやのに。','lab','光の実験室・干渉計の実演'),actor:'rin',pose:'joy'},
          beat('ここは理論の研究室か。画面のつまみで温度を下げると……おお、ばらばらやったスピンの向きがそろってきた！','classroom','理論の研究室・シミュレーション体験'),
          {...beat('あ、また光った！　粒子が二枚の検出器を通るたびに光るんやって。ここにも宇宙線が飛んできてるんやな。','lab','宇宙線の研究室・検出器の実演'),actor:'sora'}
        ];
      case 'season-application':
        if(!WeekEvents.wantsExam(s,WeekEvents.weeks.entrance))return [
          {...beat('僕の願書、書き忘れがないか見てくれる？　そっちの募集要項も一緒に確認しよう。','room','大部屋・進学先の資料'),actor:'jun'}
        ];
        return [
          {...beat('院試の願書、もう書いた？　僕、自分の名前まで何回も見直しちゃったよ。一緒に出しに行かない？','room','大部屋・書類の最終確認'),actor:'jun'},
          beat('写真、よし。記入漏れもなし。……うん、全部そろってる。智也、お待たせ！','room','大部屋・出発前')
        ];
      case 'season-foundation':
        return [{...beat('ふう、一限に間に合った！　今日は前の方に座ろうかな。','classroom','朝の講義棟・教室の前'),title:'一限の前'}];
      case 'season-moonview':
        return [beat('今夜は鴨川で院試のお疲れさま会や。先生の差し入れ、こんなにあるんや！　お団子の箱、一つ持っていこ。','room','出発前の大部屋')];
      case 'season-festival': {
        const who = event.actor;
        const turn=s.pending, outing=turn?.outing;
        if(outing && turn.start===event.week && turn.id==='campus:meet:'+outing.who){
          if(outing.who===who){
            const invites={
              rin:'あ、学園祭の屋台まだ開いてるやん。たこ焼き、二人で一舟どう？',
              ito:'あ、中庭から音楽が聞こえる。帰る前に学園祭ものぞいていかへん？　ほら、あっちに屋台が出てる。',
              yu:'あの音、学園祭だね。まだ時間ある？　模擬店のメニュー、ちょっと見ていこうよ。',
              shiori:'聞こえた？　大学の方、にぎやかだね。せっかくだから一緒に屋台をのぞいていこうよ。',
              gaku:'あそこに学園祭の旗が見えるよ。帰りに寄ってみようか。屋台の明かり、写真に撮りたいな。'
            };
            return [{...beat(invites[who], 'festival', '学園祭・正門の手前'),actor:who,pose:'joy'}];
          }
          const atGate=!kansaiSpeaker(who)
            ? 'あ、こっち！　これから屋台を見て回るんだ。一緒に行かない？'
            : 'あ、こっちこっち！　ちょうど屋台の方に行くとこやねん。一緒に回らへん？';
          return [beat(friendName(s,outing.who)+'と別れて、学園祭に寄ってみた。あ、正門の前で'+friendName(s,who)+'が手を振ってる！','festival','学園祭・正門前'),
            {...beat(atGate,'festival','学園祭・正門前'),actor:who,pose:'joy'}];
        }
        const work = Campus.workplaces[who];
        const place = work?.place || (who === 'gaku' ? 'river' : who === 'nagi' ? 'festival' : 'room');
        const location = work?.location || (who === 'gaku' ? '鴨川の河原' : who === 'nagi' ? '学園祭・正門前' : '研究室の大部屋');
        const invite = who === 'gaku' ? '今日って学園祭だよね。川まで音楽が聞こえるよ。一緒に行ってみない？'
          : !kansaiSpeaker(who) ? 'そういえば、今日は学園祭だよね。このあと一緒にのぞいてみない？'
          : 'そういえば、今日は学園祭やね。今から一緒に屋台を見に行かへん？';
        return [{...beat(invite,place,location),actor:who,pose:'joy'}];
      }
      case 'season-christmas':
        if(partner(s) && s.flags.partnerSince===event.week){
          const name=friendName(s,partner(s));
          return [beat('同期とケーキを食べて、今度は'+name+'と待ち合わせ。付き合って最初のデートがクリスマスか。ちょっと緊張するな。','cafe','喫茶店の入口')];
        }
        return [beat(partner(s) ? '今日はクリスマス。あ、窓ぎわの席で'+friendName(s,partner(s))+'が手を振ってる！'
          : '今日はクリスマス。あ、もうみんな集まってる。ケーキ、大きいなあ！','cafe','喫茶店の入口')];
      case 'season-valentine':
        return [beat('今日はバレンタイン。あれ、'+friendName(s,event.actor)+'が小さな包みを持って、こっちに来る。',event.place,event.location)];
      case 'season-whiteday':
        return [s.flags.valentineFrom
          ? beat('今日はホワイトデー。よし、今なら渡せそうや。……'+
            (isSenior(event.actor)?'先輩、これ、この前のチョコのお返しです！':'はい、これ。この前のチョコ、ありがとう！'),event.place,event.location)
          : beat('帰りに売店に寄った。ホワイトデーのお菓子が、入口からずらっと並んでる。','shop','売店の入口')];
      default: return [];
    }
  }

  function event(s, week) {
    if (!dates[week]) return null;
    const name=dates[week][0], label=title(week,s);
    function scene(actor, place, location, text, pose = 'joy') {
      return {type:'fixed', key:'season-' + name, week, title:label, actor, place, location,
        text, pose, choices:[{id:'continue', label:'次へ'}]};
    }

    switch (name) {
      case 'lorentz':
        return scene('self','lorentz','物理教室・見学の帰り道','もうこんな時間か！　来年は自分も、あんなふうに実験を見せる側に回りたいな。よし、院試の勉強、もうひと頑張りしよう！');
      case 'application':
        if(!WeekEvents.wantsExam(s,WeekEvents.weeks.entrance))return scene('self','room','大部屋・院試の準備','智也の願書も、自分の受験日程も確認できた。試験の時期は違うけど、勉強会は一緒に続けよう！');
        return scene('self','classroom','物理教室・出願窓口','……出せた！　いざ出すと、急に緊張してきたな。智也、帰ったら次の勉強会の日、決めよう！');
      case 'foundation':
        return scene('self', 'classroom', '朝の講義室', 'あれ、授業に来たのに誰もおらんやん……。時間割、合ってるよな？　あっ、今日は創立記念日や！', 'worry');
      case 'tanabata':
        return {...scene('self', 'tanabata', '七夕の大部屋', '今日は七夕や。笹に「院試合格」と「今度こそ信号が出ますように」が並んでる。自分の短冊には、何を書こうかな。'),
          choices:Object.entries(wishes).map(([id,label]) => ({id,label}))};
      case 'summer':
        return scene('self','room','夏休みの大部屋',s.pending?.group==='study'
          ? '夏休みや！　頭を使ったあとの麦茶、おいしいなあ。今日つまずいたとこだけ、帰る前にもう一度見とこう。院試、頑張るぞ！'
          : '夏休みや！　まずは冷たい麦茶を一杯……ふう、生き返った。次の勉強会までに過去問をもう一年分解こう。院試、頑張るぞ！');
      case 'moonview': {
        const seats=Campus.roster.filter(person=>Object.hasOwn(moonviewReplies,person.id));
        const greeting=s.route==='home'?'合格おめでとう！　今夜はゆっくりできるな。':(!WeekEvents.wantsExam(s,WeekEvents.weeks.entrance)||s.flags.missedSummerExam)?'来てくれてうれしいわ。今夜はみんなでゆっくりしよな。':'院試、お疲れさま。今夜はゆっくり月を見よか。';
        return {...scene('mio','moonview','鴨川の河原・お月見',greeting+'　先生の差し入れのお団子、ここに置いとくで。みんな飲み物は持った？　どこに座る？'),
          attendees:seats.map(person=>person.id),
          choices:seats.map(person=>({id:person.id,label:person.name+'の隣で乾杯する'}))};
      }
      case 'festival': {
        const who=closestFriend(s);
        const line=kansaiSpeaker(who)
          ? 'あ、たこ焼き、今ちょうど焼けたとこや！　ひと舟買って半分こしよか。'
          : 'あ、たこ焼き、ちょうど焼きたてだよ！　ひと舟買って半分こしようか。';
        return scene(who, 'festival', '学園祭の模擬店通り', line);
      }
      case 'christmas': {
        const date = partner(s);
        const text = date === 'rin' ? 'メリークリスマス！　クッキー、半分こしよ。研究室やとすぐ誰かに見つかるから、今日はここで二人でな。'
          : date === 'ito' ? 'メリークリスマス。今日は二人でゆっくりしよ。あ、この包み、開けてみて。本みたいに見えるけど、中はクッキーやで。'
          : date === 'yu' ? 'メリークリスマス！　コーヒーに合うクッキーを焼いてきたんだ。こっちの包みはきみの分だよ。'
          : date === 'gaku' ? 'メリークリスマス！　包み紙の写真、どこか分かる？　初めて会った日の鴨川だよ。中はクッキー。二人で食べよう。'
          : date === 'shiori' ? 'メリークリスマス！　星のクッキー、焼いてきたよ。ちょっと傾いてる方が私の一押し。ほら、流れ星に見えない？'
          : 'メリークリスマス！　ケーキ切るで。いちご多めがええ人？　あ、このクッキーは明日のおやつに持って帰り。';
        return scene(date || 'rin', 'christmas', date ? 'クリスマスの喫茶店・二人の席' : 'クリスマスの喫茶店・同期のテーブル', text);
      }
      case 'newyear': {
        const plan = s.research.thesis ? '卒論は書けたし、次は発表や。どの図から見せようかな。'
          : s.pending?.id === 'r:thesis' ? 'あ、卒論の書き出し、いいのが浮かんだ。忘れんうちにメモしとこ！'
          : '発表まであとひと月か。よし、卒論頑張るぞ！';
        return scene('self', 'home', '元日の朝・自宅', 'あけましておめでとう！　同期のグループに、もうみんなから挨拶が来てる。' + plan);
      }
      case 'valentine': {
        const from = partner(s) || closestFriend(s);
        const text = from==='rin'&&partner(s)==='rin' ? 'ほら、ホワイトとビターのしましま。島川特製やで。……笑うとこやのに、そんなうれしそうにされたら照れるやん。'
          : from === 'ito' ? 'このチョコ、一冊の本みたいに開くんよ。最初の一粒、どれにする？　ハッピーバレンタイン。'
          : from === 'yu' ? 'コーヒー豆を一粒ずつチョコにくぐらせてみたんだ。最初のひとつ、きみに味見してほしくて。'
          : from === 'gaku' ? '鳥の形のチョコ、見つけたよ。ほら、この細い首、鴨川のサギに似てるでしょ。ハッピーバレンタイン！'
          : from === 'shiori' ? 'この四角いチョコ、対角線で割ると……ほら、三角形が二つ。半分どうぞ。ハッピーバレンタイン！'
          : kansaiSpeaker(from) ? '今日、バレンタインやろ？　はい、チョコどうぞ。こっちはビター、しましまの方はミルク味やで。'
          : '今日はバレンタインだね。はい、チョコどうぞ。こっちはビター、しましまの方はミルク味。';
        const location = holidayPlaces[from] || 'room';
        return scene(from, location, 'バレンタインの'+({river:'鴨川',cafe:'喫茶店',room:'大部屋',classroom:'学習塾'})[location], text);
      }
      case 'whiteday': {
        const from = s.flags.valentineFrom;
        if (!from) {
          return scene(partner(s) || closestFriend(s), 'shop', 'ホワイトデーのお菓子売り場',
            '見て、この箱のキャンディー、全部違う色だよ。半分ずつ分けようか。何色がいい？');
        }
        const text = from === 'ito' ? 'あ、クッキー！　この前のチョコ、覚えてくれてたんや。ありがとう。今日の読書のお供にするね。'
          : from === 'yu' ? 'これ、あのチョコのお返し？　ありがとう。次の休憩にコーヒーをいれて、一緒に食べようよ。'
          : from === 'gaku' ? 'あのサギのチョコのお返し？　ありがとう。そこのベンチで一緒に食べようか。'
          : from === 'shiori' ? 'あ、クッキー！　チョコのお返し？　ありがとう。授業が終わったら、一緒にお茶をいれて食べよう。'
          : kansaiSpeaker(from) ? 'えっ、あのチョコのお返し？　覚えてくれてたんや。ありがとう！　お茶いれよか。'
          : 'わっ、チョコのお返し？　覚えててくれたんだ。ありがとう！　お茶いれようか。';
        return scene(from, holidayPlaces[from] || 'room', 'ホワイトデーの休み時間', text);
      }
    }
  }

  // The giver and relationship at the time of the gift determine its effect.
  function sweetId(s, id, from) {
    return from && from===partner(s) ? id+'-'+from : id;
  }
  function legacySweetId(s, item) {
    const since=s.flags.partnerSince, week=item.available-1;
    if(!Number.isInteger(since) || since<0 || since>week || !Number.isInteger(item.available))return;
    const occasion=dates[week]?.[0];
    if(occasion==='christmas' && item.id==='christmas-cookie')return sweetId(s,item.id,s.flags.partner);
    if(occasion==='valentine' && item.id==='valentine-chocolate')return sweetId(s,item.id,s.flags.valentineFrom);
  }

  function apply(s, scene, id) {
    if (!scene.choices.some(choice=>choice.id===id)) return [];
    const who = scene.actor;
    switch (scene.key) {
      case 'season-lorentz': {
        s.flags.lorentzMotivated=true;
        const lines=[];
        if(G.roll(s)<.30)lines.push('最後に寄った研究室で、おやつをもらった。',Campus.gift(s,'snack'));
        return lines;
      }
      case 'season-application':
        if(!WeekEvents.wantsExam(s,WeekEvents.weeks.entrance))return ['手帳の'+G.date(WeekEvents.nextExam(s).week)+'に「院試本番」と書き込んだ。'];
        s.flags.entranceApplication=true;
        return ['手帳の8月第4週に「院試本番」と書き込んだ。'];
      case 'season-foundation': {
        const draw = G.int(s, 0, 9);
        if (draw < 3) return ['帰りに生協をのぞいたら、校章の焼き印入りのクッキーを配ってた。早起きしてよかったかも。', Campus.gift(s, 'anniversary-cookie')];
        if (draw < 6) return ['せっかく来たし、黒板ひとり占めや。昨日解けんかった院試の問題、式を大きく書いたら見通しがついた！', G.add(s, 'study', draw - 1)];
        return ['時計台の鐘が鳴った。いつもは教室の中で聞く音が、今日はやけに大きい。'];
      }
      case 'season-tanabata':
        s.flags.tanabataWish=id;
        return ['うん、今何か感じたかも','「'+wishText(id)+'」と書いた短冊が、笹の葉といっしょに揺れている。',G.add(s,id,3)];
      case 'season-summer':
        return [G.energy(s, 15)];
      case 'season-moonview':
        return [moonviewReplies[id],...Campus.groupBonds(s,id,scene.choices.map(choice=>choice.id)),G.energy(s,10)];
      case 'season-festival': {
        const lines = [friendName(s,who)+'とたこ焼きを分けて、中庭で演奏を聴きながらひと休みした。',
          G.energy(s, G.int(s, 12, 20)), Campus.bond(s, who, 2)];
        if (G.roll(s) < 0.4) lines.push('屋台のくじで、おやつが当たった！', Campus.gift(s, 'festival-treat'));
        return lines;
      }
      case 'season-christmas':
        return [Campus.gift(s, sweetId(s,'christmas-cookie',who)), Campus.bond(s, who, 2)];
      case 'season-valentine':
        s.flags.valentineFrom = who;
        return [Campus.gift(s, sweetId(s,'valentine-chocolate',who)), Campus.bond(s, who, 2)];
      case 'season-whiteday':
        if(s.flags.valentineFrom===who)s.flags.whiteDayTo=who;
        return [Campus.bond(s, who, 2)];
      default:
        return [];
    }
  }

  return {title, preview, event, leadIn, apply, legacySweetId, wishText, isExamStudy, studyMotivation, calendarVersion, versionAdded, moonviewWeek};
})();

