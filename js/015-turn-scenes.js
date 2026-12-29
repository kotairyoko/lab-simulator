
/* Scene direction and UI for a single committed week. Rendering is side-effect free. */
(() => {
  'use strict';

  const places = {
    courtyard:'大学構内・中庭',room: '研究室の大部屋', lab: '低温実験室', theory:'物性理論研の居室', shop: '書店', general: '雑貨屋',
    home: '自宅', cafe: '喫茶店', river: '鴨川の河原', classroom: '講義室', conferenceHall: 'ホテルの大会議場', conferenceFoyer: 'ホテルのホワイエ', lorentz:'物理教室・ローレンツ祭'
  };
  const colors = { study: 'sun', research: 'mint', labEarly: 'mint', work: 'lilac', shop: 'apricot', rest: 'sky' };
  const companions = () => [...Campus.roster, ...(Campus.contacts || []), ...(Campus.managers || [])];
  function person(s, id) {
    if(s.m)return MX.who(s,id);
    if (id === 'examiner'||id==='counselor'||id==='alumniGuest') return Art.person(s,id);
    if (id === 'self') return {id, name:s.player.name || '主人公', role:'4回生'};
    const p = companions().find(x => x.id === id);
    return p && {id:p.id, name:p.name, role:p.year || (p.place ? p.place+'の知人' : '')};
  }

  const researchLines = {
    '好奇心旺盛': {
      prep:'どんな信号が出るんやろ。測る前に、予想をノートに描いとこ。',
      measure:'予想した形と、どこまで合うかな？',
      single:'測った順に点を打ったら、何か見えてくるかも。',
      pair:'条件を変えても、ぴったり重なるところってあるんやろか？',
      slope:'この辺、急に傾きが変わってない？　元のデータと見比べてみよう。',
      literature:'この図、どうやって測ったんやろ。うちの装置でも試せるかな？'
    },
    '慎重': {
      prep:'試料の番号はノートと合ってる。あとは配線を一本ずつ確かめよう。',
      measure:'念のため、ノートの設定ともう一度見比べておこう。',
      single:'この列、単位は何だっけ。グラフを描く前に確かめておこう。',
      pair:'この色はどの測定だっけ。凡例とファイル名を一つずつ照らし合わせよう。',
      slope:'測定点の間隔、途中で変わってないかな。傾きを出す前に確認しよう。',
      literature:'この値、どんな条件で測ったんだろう。図の説明と本文を読み比べてみよう。'
    },
    '社交的': {
      prep:'先輩、配線図を見てもらえますか？　こっちで端子の名前を読み上げますね。',
      measure:'先輩、ここで一緒に見てもらえますか？',
      single:'先輩、このデータで最初に気になったのはどこですか？',
      pair:'先輩、この凡例でどれがどの条件か分かりますか？',
      slope:'先輩、ここが一番急に変わってるように見えませんか？',
      literature:'先輩、この図をどう読んだか、ちょっと聞いてもらえますか？'
    },
    'マイペース': {
      prep:'まずは机を片づけて、と。使うものから順番に出していこう。',
      measure:'気になるところを一つに絞って、と。',
      single:'気になるところを一つ、ノートに残せたらええな。',
      pair:'全部いっぺんに見ると目が回りそう。気になるところから見比べよ。',
      slope:'傾きを出す前に、元のグラフをゆっくり眺めてみよう。',
      literature:'今日はこの図を一枚、じっくり読もう。分からない言葉は余白に書いとこ。'
    }
  };

  function direction(s, turn) {
    const base = ordinaryDirection(s,turn);
    if(turn.researchStyle!==true || turn.diverted || Number.isInteger(turn.progressWeek))return base;
    const [family,act] = turn.id.split(':');
    const derived = ['knight','t1rate','linewidth','t1t','splitT','splitH'].includes(act);
    const line = family==='r' && researchLines[s.player.personality]?.[derived?'single':act];
    if(!line)return base;
    const opening=act==='measure' || derived ? base.line+'　':'';
    const partner=turn.researchPartner || Research.styleInfo(s,turn.id)?.actor;
    return {...base,actor:'self',partner,line:opening+line};
  }

  function ordinaryDirection(s, turn) {
    const [family, act, ...params] = String(turn.diverted?'campus:divert':(turn.id || '')).split(':');
    const param = params[0];
    const start = Number.isFinite(turn.start) ? turn.start : turn.week;
    const pose = family==='r' ? (['prep','measure'].includes(act)?'research':'study') :
      ({study:'study',teach:'study',studyStyle:'study',seminar:'study',seminarStyle:'study',lecture:'study',circle:'study',taSlide:'study',visit:'research',help:'research',teacherLab:'research',job:'work',sleep:'rest',out:'happy',meet:'happy',divert:'happy'})[act] || 'idle';
    const scene = (place, line, actor='self', location=places[place]) => ({place, location, line, actor:turn.actor || actor, pose});
    const vary = lines => lines[(start || 0) % lines.length];
    if(turn.id==='defense:slides')return scene('room','再発表の準備をしようか。最初の一枚で、何を知りたくてこの実験をしたのか伝えよう。','prof');
    if (Number.isInteger(turn.progressWeek)) {
      return scene('room',act==='thesis'?'先週そろえた図を見ながら、卒論の考察を仕上げよう。':'先週決めた図の順番で、結論まで話がつながるかな。声に出して読んでみよう。');
    }
    if (family === 'r') {
      if(act==='slides' && Research.reviewingTalk(s,start)){
        const lines=[
          '発表のあとに聞かれたこと、図を見せながらなら、もう少しうまく答えられたかも。',
          'あの質問、測った条件が伝わってなかったのかな。図を直して、もう一度説明してみよう。',
          '「このデータから、どこまで言えるの？」って聞かれたら、今ならどう答えるかな。'
        ];
        return scene('room',lines[(s.research.talkReviews||0)%lines.length]);
      }
      if(act==='pair' && (param==='knight' || param==='t1rate')){
        return scene('room',param==='knight'?'ナイトシフトの温度変化、重ねてみると違いが分かるかな？':'1/T₁が下がり始める温度、測定ごとに違うのかな？');
      }
      if(act==='single' && s.research?.raw.find(raw=>raw.id===Number(param))?.nmrMode==='t1'){
        return scene('room','磁化はどこまで戻るかな。回復曲線をフィットして、M(∞)とT₁を求めよう。');
      }
      if(act==='slides' && s.flags.taPresented && !s.research.slides){
        return scene('room','酒林さんと練習したときみたいに、まずは図を大きく。今度は、自分で測ったデータだ。');
      }
      const first = {
        prep: scene('lab','試料はここ、配線図はこっち。よし、準備を始めよう。'),
        literature: scene('room','同じ現象を調べた人は、何と比べて確かめたんだろう？'),
        single: scene('room','数字のままだと分かりにくいな。グラフにしてみよう。'),
        pair: scene('room',params.length+'本の曲線を重ねてみよう。どこから差が出るかな？'),
        slope: scene('room','どこで一番急に変わるんだろう。隣り合う点から傾きを出してみよう。'),
        knight: scene('room','ピークの位置、基準周波数からどれくらいずれてるかな？'),
        linewidth: scene('room','ピークの高さが半分になるのはこの辺か。冷やすと線幅はどうなるかな？'),
        t1rate: scene('room','温度ごとにT₁の逆数を取ってみよう。冷やすとどう変わるかな？'),
        t1t: scene('room','1/T₁を温度で割ってみよう。元の図と比べるとどう違うかな？'),
        splitT: scene('room','冷やすと二本に分かれた。この間隔を温度ごとに測ってみよう。'),
        splitH: scene('room','温度をそろえて、磁場の違うスペクトルを並べてみよう。'),
        analysis: scene('room','測定記録を開こう。データをグラフにすると、何が見えるかな。'),
        slides: scene('room','この図を見た人に、一番伝えたいのは何だろう。'),
        thesis: scene('room','いよいよ卒論だ。何を測って、何が分かったのか。まずは図を並べてみよう。'),
        paper: scene('room',s.research?.paper ? 'ここの考察、ちょっと飛躍してないかな。図を見ながら書き直そう。':'どの図から見せたら、一番伝わるかな。順番に並べてみよう。'),
        submit: scene('room','原稿も図もそろった。あとは投稿ボタンを押すだけか……よし！')
      };
      if (act === 'measure') {
        if(param==='config'){
          const settings=Research.measurementCommand(s,turn.id)?.settings;
          if(settings){
            const field=settings.fieldT?'磁場は'+settings.fieldT+' T':'今回は磁場をかけずにいこう';
            const range=settings.rangeTest?(settings.fixedRange?'レンジは固定で。':'レンジは自動で。'):'';
            const method=settings.method==='spectrum'?
              (settings.fine?'低温側を細かく測って、ピークの動きを追おう。':'周波数を変えながら、共鳴ピークを探そう。'):
              settings.method==='t1'?
                (settings.fine?'低温側の測定点を増やして、磁化の戻り方を見よう。':'待ち時間を変えて、磁化がどこまで戻るか確かめよう。'):
                (settings.fine?'温度を細かく刻んで、抵抗の変化を追おう。':'冷やしながら抵抗の変化を見てみよう。');
            return scene('lab',Research.sampleLabel(s.research,settings.sample,'、')+field+'。'+range+method);
          }
        }
        const lines = {
          initial:s.research.topic==='nmr'?'いよいよ最初の測定だ。どこに共鳴ピークが出るかな？':'いよいよ最初の測定だ。まずは試料Aから。',
          repeat:'前回と同じ条件でもう一度。あの変化は再現するかな。',
          field:'今度は磁場を変えてみよう。前と同じところで変化が出るかな？',
          range:'磁場はそのままで、記録レンジだけ変えよう。あの段差、また出るかな？',
          sample:'今度は別の試料。条件をそろえて比べてみよう。',
          fine:'前回気になった範囲を、今日はもう少し細かく測ってみよう。'
        };
        if(s.research.shoulderPattern){
          if(param==='repeat')return scene('lab','試料も設定も前回のまま。あの肩が、同じ条件でもう一度見えるか確かめよう。');
          if(param==='fine')return scene('lab','転移の手前を細かく測ったら、あの肩がもっとはっきり見えるかな？');
          if(param==='sample')return scene('lab','試料だけ替えてみよう。こっちでも同じ温度に肩が出るかな？');
        }
        return scene('lab', lines[param] || lines.initial);
      }
      return first[act] || scene('room','研究ノートを開いて、今週の作業を始めよう。');
    }
    if (act==='studyStyle' || act==='seminarStyle'){
      const action=Campus.personalities[s.player.personality][act];
      const d=scene('room',action.line);
      if(action.bond)d.partner=G.studyPartner(start).id;
      return d;
    }
    if (act === 'study' || act === 'teach') {
      const fellow=G.studyPartner(start||0).id;
      return scene('room',Campus.studyExchange(s,act,start||0)[0],fellow);
    }
    if (act === 'circle') {
      const page=Campus.readingCircle[params[1]];
      return {...scene('room',page.line,param,'ゼミ室・論文輪読'),taFigure:params[1]==='0',replies:[{actor:'self',text:page.reply}]};
    }
    if (act==='taSlide') {
      return {...scene('room','図から言えることと、著者の考えは分けて話そか。この図のどこを見てほしい？',param,'ゼミ室・発表練習'),taFigure:true,
        replies:[{actor:'self',text:'抵抗が落ちる温度の違いです。図を大きくして、磁場の向きも書いておきます。'}]};
    }
    if (act === 'visit') {
      const [place,line]=Campus.visitDialogue(s,param,start);
      return scene(place,line,param);
    }
    if (act === 'lounge') {
      const attendees=turn.participants || [];
      if(!attendees.length)return scene('room','今日は静かだ。窓際の椅子で少し休もう。');
      const chat=Campus.loungeChat(turn);
      const replies=attendees.length===1 ? [{actor:'self',text:chat.self}] :
        attendees.slice(1).map((id,i)=>({actor:id,text:chat.replies[i]}));
      return {...scene('room',chat.opening,attendees[0]),pose:'happy',attendees,replies};
    }
    if (act === 'help') return scene('lab',vary(['来てくれて助かった！　試料の番号を読むから、ノートと合ってるか見てくれる？','ちょっと手、貸してもらえる？　こっちで作業する間、記録をお願いしたいんやけど。','そっちから画面、見える？　今の値を読んでもらえると助かるな。']),param);
    if (act === 'consult') {
      const consult=Campus.consultation(s,param);
      return {...scene(consult.place,consult.line,param,consult.location),pose:'focus',replies:[{actor:'self',text:consult.reply}]};
    }
    if (act === 'teacherLab') return scene('lab',s.research.prepared?'今日は何を確かめたい？　そこから測定条件を決めようか。':
      'まずは一緒に準備しようか。試料はどこに取り付けたらいいと思う？',Campus.facultyPartner(s));
    if (act === 'seminar') return scene('room','この式、ゼミで聞かれたらどう説明しよう。途中の計算も書いておこう。');
    if (act === 'lecture') return scene('classroom','今日は集中講義だ。せっかくだし、前の方に座ろう。');
    if (act === 'job') {
      const job=Campus.workplaces[param];
      if(job)return scene(job.place,Campus.shiftLine(s,param,start,turn.actor===param),'self',job.location);
    }
    if (act === 'buy') {const item=Campus.items.find(x=>x.id===param);
      const shop=Campus.stores.find(store=>store.id===(turn.store||s.pending?.store)) ||
        Campus.stores.find(store=>Campus.stockedAt(store.id,item));
      return scene(shop?.place || 'shop',item?'あった、'+item.name+'！　これにしよう。':'レジに並ぼう。');}
    if (act === 'sleep') return scene('home',vary(['明日は目覚ましをかけずに、好きなだけ寝よう。','今日はここまで。お茶でもいれよう。','ああ、やっとひと息つける。今日は家でのんびりしよう。']));
    if (act === 'out') return scene('river',vary(['鴨川まで歩こうかな。ちょっと風に当たりたい気分だ。','いつもと反対の岸を歩いてみよう。向こうへ渡るなら、飛び石かな。','今日は時間もあるし、鴨川沿いにもう一つ先の橋まで行ってみよう。']));
    if (act === 'meet') {
      // Keep an already-resolved outing from an earlier save at its original location.
      if(!s.pending?.outing && turn.lines?.some(line=>line.includes('河原のベンチで飲み物')))
        return scene('river','今日はありがとう。',param);
      const outing=Campus.outingScene(s,param,turn.id);
      const base=scene(outing.place,outing.line,param);
      return outing.reply?{...base,replies:[{actor:'self',text:outing.reply}]}:base;
    }
    if (act === 'divert') return scene('room','みんなそろったし、さっそく始めよか。');
    const legacy = {study:'room',labEarly:'lab',research:'lab',work:'cafe',shop:'shop',rest:'home'};
    return scene(legacy[turn.group]||'room','さて、そろそろ始めよう。');
  }

  function eventDirection(s,p,c) {
    if(c.type==='subReply'){
      const prior=eventDirection(s,p,c.original);
      return {...prior,actor:'self',partner:prior.actor==='self'?prior.partner:prior.actor,pose:c.pose||'normal'};
    }
    const eventPose=c.pose || (c.type==='divert'||/お下がり|過去問/.test(c.title)?'wink':/遅刻|着信/.test(c.title)?'worry':
      /レク|帰り道|飲み会|ごはん|地元/.test(c.title)?'joy':/ゼミ|発表|実験|頼みごと|先生/.test(c.title)?'focus':'normal');
    if(c.place && c.actor) {
      const workplace=p?.group==='work' && Campus.workplaces[p.id?.split(':')[2]];
      const location=c.location || (workplace?.place===c.place ? workplace.location : places[c.place]);
      return {place:c.place,location,actor:c.actor,partner:c.partner,pose:eventPose,cake:c.cake,written:c.written,attendees:c.attendees,pet:c.pet,fermi:c.key==='fermi'||c.key==='fermiFarewell'};
    }
    const orig=direction(s,p);
    const scene=(place,actor,location=places[place])=>({place:c.place||place,location:c.location||places[c.place]||location,actor:c.actor||actor,pose:eventPose});
    const raw=c.choices?.[0]?.id || '';
    const [, , code, uid]=raw.split(':');
    if(c.type==='invite') return scene('room','prof');
    if(c.type==='rec') return scene('room','self',p.start===WeekEvents.springRecreationWeek(s)?'春の研究室レク':'秋の研究室レク');
    if(c.type==='divert') return scene('room',(Campus.present(s).find(m=>/^[MD]/.test(m.year))||{}).id || 'mio');
    if(code?.startsWith('theory')) return scene('room','nagi','合同ゼミの教室');
    if(code==='teacher') return scene('lab',uid||'prof');
    if(code==='transfer') return scene('lab',uid);
    if(code==='date') return scene('river',uid);
    if(code==='party'||c.title?.includes('ごはん')) return scene('room',uid || 'self');
    if(code==='local'||code==='practice'||code==='book') return scene('room',uid);
    if(code==='late') return scene('room','jun','ゼミ室');
    return {...orig,actor:c.actor||orig.actor,pose:eventPose};
  }

  function heading(api,week,weeks,title,location,dateLabel) {
    const {esc}=api;
    const date=dateLabel || (G.date(week)+(weeks>1?' 〜 '+G.date(week+weeks-1):''));
    const badge='<span class="ts-location"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>'+esc(location)+'</span>';
    return '<header class="ts-heading"><div class="ts-heading-text"><div class="ts-strap">'+(api.yearBadge?.(week)||'')+'<time>'+esc(date)+'</time></div><h1>'+esc(title)+'</h1></div>'+
      badge+'</header>';
  }
  function standee(api,s,id,side,pose,speaking,backRow=false,suit=false) {
    const p=person(s,id);if(!p)return '';
    const facing=side==='left'?'right':side==='right'||side==='center'?'left':'front';
    const roleClass=speaking?'ts-speaker':'ts-listener';
    const key=s.m?'data-mactor="'+api.esc(id==='self'?'me':id)+'" data-pose="'+api.esc(pose)+'"':
      'data-pose="'+api.esc(pose)+'" data-person="'+api.esc(id)+'"';
    return '<div class="ts-sprite ts-sprite-'+side+' '+roleClass+'"><canvas data-cutout="true" '+(suit?'data-suit="true" ':'')+(backRow?'data-back-row="true" ':'')+'class="actor-sprite" data-facing="'+facing+'" '+key+' role="img" aria-label="'+api.esc(p.name)+'"></canvas></div>';
  }
  // Keep the speaker pair in front. The group shares the same baseline (or
  // table edge), with a second, partially occluded row only for large outings.
  function groupArt(api,s,guests,dining) {
    if(!guests.length && !dining)return '';
    const back=guests.length>6?Math.ceil(guests.length/2):0;
    const poses=['normal','joy','normal','wink','joy','normal'];
    const tilt=[-3,2,-1,3,-2,1];
    const seats=guests.map((id,i)=>{
      const far=i<back;
      const j=far?i:i-back, count=far?back:guests.length-back;
      const gap=Math.min(18,(back?42:44)/Math.max(1,count-1));
      const x=50+(j-(count-1)/2)*gap+(back ? (far ? -0.7 : 0.7) : 0);
      const scale=[1,.94,1.04,.97,1.02,.95][j%6];
      const width=Math.min(24,gap*(back?1.46:1.37))*scale*(far ? .95 : 1);
      const side=((j%2===0 && j<count-1) || count===1)?'left':'right';
      const style='--seat-x:'+x+'%;--seat-w:'+width.toFixed(2)+'%;--lean:'+tilt[i%6]+'deg';
      return '<div class="ts-seat'+(far?' ts-seat-back':'')+'" style="'+style+'">'+
        standee(api,s,id,side,poses[i%poses.length],false,far)+'</div>';
    }).join('');
    const group=seats?'<div class="ts-guests" role="group" aria-label="一緒に過ごす研究室メンバー">'+seats+'</div>':'';
    if(!dining)return group;
    // A setting per guest along the far edge and two closer to the camera.
    const settings=guests.map((_,i)=>{
      const gap=Math.min(19,55/guests.length);
      const x=50+(i-(guests.length-1)/2)*gap;
      return '<img src="assets/lunch.svg" alt="" style="left:'+x+'%;width:'+gap+'%">';
    }).join('');
    return group+'<div class="ts-table" aria-hidden="true">'+settings+
      '<img class="ts-dish-left" src="assets/lunch.svg" alt=""><img class="ts-dish-right" src="assets/lunch.svg" alt=""></div>';
  }

  const celebrationCake=name=>'<div class="ts-table" aria-hidden="true"></div>'+
    '<div class="ts-celebration-cake"><img src="assets/paper-cake.svg" alt="助教採用のお祝いのケーキ"><span>'+name+'先生</span></div>';
  const petDescriptions={
    dirac:'量子ビーム研の熱帯魚、ディラック',
    cooper:'マクロ量子研のロボット犬、クーパー',
    schro:'構内を歩く三毛猫、シュレ',
    nap:'日なたで丸くなるシュレ'
  };
  const petArt=key=>Object.hasOwn(petDescriptions,key)?
    '<div role="img" class="ts-pet pet-'+key+'" aria-label="'+petDescriptions[key]+'"></div>':'';
  function locationArt(api,s,d,mode) {
    const other=d.actor==='self'?d.partner:d.actor;
    const partner=other && person(s,other);
    const guests=[...new Set(d.attendees || [])].filter(id=>id!=='self' && id!==other && person(s,id));
    // Keep both visitors in their seats as the conversation changes hands.
    const pair=d.suitedPair||d.labPair;
    const trio=pair&&['self',...pair].map((id,i)=>
      standee(api,s,id,['left','center','right'][i],d.actor===id?d.pose:d.listenerPose,d.actor===id,false,!!d.suitedPair&&i>0)).join('');
    const gathering=groupArt(api,s,guests,d.dining);
    return '<div '+(['action','receipt'].includes(mode)?'data-advance-surface ':'')+'class="ts-field ts-field-'+mode+(d.promise?' mx-promise':'')+(trio?' ts-has-partner ts-trio':partner?' ts-has-partner':'')+(gathering?' ts-group-scene':'')+(d.dining?' ts-dining':'')+(d.celebrationCake?' ts-party':'')+(guests.length>6?' ts-crowd':'')+'">'+
      '<canvas class="ts-backdrop" data-scene="'+api.esc(d.place)+'" aria-hidden="true"></canvas><div class="ts-light" aria-hidden="true"></div>'+
      (trio||gathering+standee(api,s,'self',partner||d.fermi||d.pet?'left':'solo',partner && d.actor!=='self'?(d.listenerPose||'normal'):(d.pose||'normal'),!partner||d.actor==='self')+
      (partner?standee(api,s,other,'right',d.actor==='self'?'normal':(d.pose||'idle'),d.actor!=='self'):''))+
      petArt(d.pet)+(d.fermi?'<div class="ts-fermi-tank"><img src="assets/fermi.webp" alt="石の上でくつろぐ研究室のカメ、フェルミ"></div>':'')+
      (d.celebrationCake?celebrationCake(api.esc(person(s,d.celebrationCake)?.name?.split(' ')[0]||'')):d.cake?'<img class="paper-cake" src="assets/paper-cake.svg" alt="いちごの論文ケーキ">':'')+
      (d.written?examDesk:'')+(d.effects||'')+'</div>';
  }
  const examDesk='<svg class="ts-exam-desk" aria-label="机の上の答案用紙と鉛筆" role="img" viewBox="0 0 240 72">'+
    '<path d="M0 0H207L240 63V72H0Z" fill="#ad8058"/><path d="M0 0H207L240 63H0Z" fill="#d7b38c"/>'+
    '<path d="M25 11L139 6L155 50L36 57Z" fill="#fffdf3" stroke="#a99d8d"/><path d="M38 20L101 17M40 27L131 23M42 34L134 30M44 41L136 37" fill="none" stroke="#afbdc0" stroke-width="1.5"/>'+
    '<path d="M156 42L184 9L188 12L160 45Z" fill="#315c62"/><path d="M156 42L160 45L152 49Z" fill="#eac999"/><path d="M154 46L155 47L152 49Z" fill="#374348"/></svg>';
  function recordNarration(s,text) {
    const quoted=/^([^「」]+)「([\s\S]+)」$/.exec(text);
    if(quoted){
      const [,speaker,speech]=quoted;
      if(speaker==='自分')return {speaker:s.player.name||'主人公',text:speech};
      const name=Campus.speakerName(speaker);
      const member=companions().find(p=>p.name===name);
      if(member)return {speaker:name,actor:member.id,text:speech};
    }
    return {speaker:'',text};
  }
  function tone(group){return colors[group] || 'mint';}
  function action(s,api) {
    const p=s.pending, d=direction(s,p);
    const continued=Number.isInteger(p.progressWeek);
    const week=continued?p.progressWeek:p.start;
    const speaker=person(s,d.actor)?.name||'研究室';
    const replies=(d.replies || []).map(({actor,text})=>({actor,speaker:person(s,actor).name,text}));
    // The second week of a B4 manuscript has no weekly menu.
    if(!continued&&p.weeks===2){
      const sale=Campus.saleAt(week+1);
      if(sale)replies.push({actor:'self',speaker:s.player.name,text:'来週は'+sale.name+'の特売か。こっちに2週間かかるし、今回は寄れそうにないな。'});
    }
    const spoken=replies.map(({actor,speaker,text})=>'<p><strong'+Campus.rankAttr(actor)+'>'+api.esc(speaker)+'</strong>「'+api.esc(text)+'」</p>').join('');
    api.logScene?.({week,title:p.title,lines:[{speaker,actor:d.actor,text:d.line},...replies]});
    return '<section data-stage="main-dialogue" class="turn-stage ts-action ts-'+tone(p.group)+'">'+heading(api,week,continued?1:p.weeks,p.title,d.location)+(d.taFigure?presentationStage(s,api,d,d,'action'):locationArt(api,s,d,'action'))+
      '<div class="ts-message"><div class="ts-nametag"'+Campus.rankAttr(d.actor)+'>'+api.esc(speaker)+'</div><div class="ts-caption"><p data-advance-surface>'+api.esc(d.line)+'</p>'+
      (spoken?'<div class="ts-event-notes" data-advance-surface>'+spoken+'</div>':'')+
      '<div class="ts-controls">'+api.btn('action-advance','進める <span class="ts-play" aria-hidden="true"></span>','ts-go')+'</div></div></div></section>';
  }
  function presentationStage(s,api,event,direction,mode='event') {
    const field=locationArt(api,s,direction,mode);
    const ref=event.figure;
    const raw=event.rawId && s.research.raw.find(item=>item.id===event.rawId);
    let graph, caption;
    if(event.taFigure){
      graph=Campus.taFigure;
      caption=mode==='action'?'輪読の論文より':'論文紹介　スライド Lv.1';
    } else if(ref){
      graph=WeekEvents.projectedFigure(s,ref);
      if(!graph || graph.key!==ref.key)return field;
      caption=(event.editionLabel || '研究ノート')+'・図'+(ref.index+1)+' · Lv.'+graph.level;
    } else if(event.survey && raw?.survey){
      const {temperatureK,points}=raw.survey;
      graph={name:AnalysisData.nmrCondition(raw)+'・周波数掃引',xLabel:'周波数 (MHz)',yLabel:'信号強度 (a.u.)',
        series:[{label:temperatureK+' K',points}]};
      caption='測定前の簡易掃引';
    } else if(raw){
      graph=Views.rawFigure(raw);
      caption='測定データ';
    } else return field;
    const slide=Views.chart(graph);
    if (!slide) return field;
    return '<div class="ts-presentation">'+field+'<figure class="ts-projection"><figcaption><span>'+caption+'</span><strong>'+
      api.esc(graph.name)+'</strong></figcaption>'+slide+'</figure></div>';
  }
  function figureChoices(s,api,options) {
    const groups=new Map([['単独図',[]],['比較図',[]],['相図',[]]]);
    for(const choice of options){
      const ref=choice.figure, graph=WeekEvents.projectedFigure(s,ref);
      if(!graph || graph.key!==ref.key)continue;
      const category=graph.kind==='phase'?'相図':graph.kind==='pair'?'比較図':'単独図';
      const focus=choice.fromPlan || choice.forTitle;
      const version=ref.edition?'準備済み':choice.replace?'差し替えて発表':'準備済み';
      const count=graph.kind==='phase'?'・'+WeekEvents.phaseFields(graph).length+'磁場':'';
      const status='<span class="ts-figure-flags">'+(choice.forTitle?'<strong>演題に使った図</strong>':'')+
        (choice.fromPlan?'<strong>★ 中間発表の続き</strong>':'')+
        (choice.replace?'<b>NEW</b>':'')+'<span>'+version+count+'</span></span>';
      const title='<span class="ts-figure-title">図'+(ref.index+1)+'　'+api.esc(graph.name)+'</span>';
      const body=Views.chart(graph,true)+'<span class="ts-figure-copy">'+title+status+Views.levelBadge(graph.level)+'</span>';
      const html=api.btn('event-choice',body,'ts-figure-option'+(focus?' ts-figure-focus':''),choice.id);
      groups.get(category).push({focus,html});
    }
    const prioritized=items=>Number(items.some(item=>item.focus));
    return [...groups].filter(([,items])=>items.length).sort((a,b)=>prioritized(b[1])-prioritized(a[1]))
      .map(([title,items])=>'<section class="ts-figure-group"><h2>'+title+'</h2><div class="ts-figure-options">'+
        items.sort((a,b)=>Number(!!b.focus)-Number(!!a.focus)).map(item=>item.html).join('')+'</div></section>').join('');
  }
  function conferenceRegistration(s,api,c) {
    const {esc}=api;
    const candidates=c.choices.filter(choice=>choice.id!=='submit');
    const hasSelection=candidates.some(choice=>choice.id===c.selectedTitleId);
    const titles=candidates.map(choice=>'<button type="button" data-do="event-choice" data-id="'+esc(choice.id)+
      '" aria-pressed="'+(choice.id===c.selectedTitleId)+'" class="conference-title"><span><small>'+esc(choice.source)+
      '</small><strong>'+esc(choice.label)+'</strong></span></button>').join('');
    api.logScene?.({week:c.week,title:c.title,lines:[{text:c.text}]});
    return '<section data-stage="conference-registration" class="turn-stage ts-annual">'+heading(api,c.week,1,c.title,c.location)+
      '<div class="ts-recap-body conference-form"><dl><div><dt>発表者</dt><dd>'+esc(s.player.name)+'</dd></div>'+
      '<div><dt>発表日</dt><dd>'+esc(G.date(WeekEvents.weeks.conference))+'</dd></div></dl>'+
      '<fieldset><legend>'+esc(c.text)+'</legend>'+titles+'</fieldset><div class="ts-controls">'+
      api.btn('event-choice',esc(c.submitLabel),'ts-go','submit',!hasSelection)+'</div></div></section>';
  }
  // Shared by the visible surface, keyboard handler and repeated-click guard.
  // A single remaining decision is still a decision, even if every other option vanished.
  function canAdvance(c){
    const a=c?.choices;
    if(a?.length!==1||a[0].disabled||a[0].id!=='continue'||
       ['defenseFigure','slideFigure','conferenceRegistration'].includes(c.key))return false;
    if(c.type==='fixed')return c.applied===true&&a[0].label==='次へ';
    return ['fixedBeat','subReply','firstFigure','researchBeat','mentorAnswer','campusOpening','recovery'].includes(c.type);
  }
  function event(s,api) {
    const p=s.pending,c=p.choice;
    if(c.key==='conferenceRegistration')return conferenceRegistration(s,api,c);
    const d=eventDirection(s,p,c);
    const isReply=c.type==='subReply', source=isReply?c.original:c;
    const week=Number.isInteger(c.week)?c.week:(Number.isInteger(p.eventWeek)?p.eventWeek:Math.max(p.start,Math.min(s.week,p.start+p.weeks-1)));
    const isBeat=c.type==='fixedBeat';
    const fixed=isBeat||c.type==='talkQuestion'||c.type==='recovery'||c.type==='fixed'||c.type==='invite'||c.type==='rec', pre=source.type==='divert'||source.beforeAction;
    const story=c.type==='firstFigure' || c.type==='researchBeat';
    const stage=isReply?'sub-reply':fixed?'fixed-dialogue':pre?'before-action':'sub-dialogue';
    const speaker=person(s,d.actor)?.name||s.player.name||'主人公';
    const options=c.choices || [];
    const changes=c.changes || [];
    const notes=stripCovered(c.lines || [],changes).filter(line=>line!==c.text);
    const narration=notes.map(text=>recordNarration(s,text));
    const side=['campus','campusOpening','divert','invite','rec'].includes(source.type)||
      /^b4(FileName|Logbook|Screws|Chalk|Print|Faculty)$/.test(source.key)||source.key?.startsWith?.('season-');
    api.logScene?.({week,title:c.title,lines:[{speaker,actor:d.actor,text:c.text},...narration],changes,
      ...(side?{side:c.title,place:source.place||'room',pet:source.pet}:{})});
    const noteMarkup=notes.map((line,i)=>{
      if(G.itemNotice(line,changes))return '';
      const spoken=narration[i];
      if((c.key==='presentation' || c.event?.key==='presentation' || c.key==='conference' || c.event?.key==='conference') && spoken.speaker){
        return '<div class="ts-defense-reply"><strong'+Campus.rankAttr(spoken.actor||Campus.speakerId(s,spoken.speaker))+'>'+api.esc(spoken.speaker)+'</strong><p>'+api.esc(spoken.text)+'</p></div>';
      }
      const highlight=c.key==='readingInsight' || c.key==='talkInsight';
      return (highlight?'<p class="ts-insight">':'<p>')+api.esc(line)+'</p>';
    }).join('');
    const controls=['defenseFigure','slideFigure'].includes(c.key) ? figureChoices(s,api,options) : options.length===1
      ? '<div class="ts-controls">'+api.btn('event-choice',api.esc(options[0].label)+' <span class="ts-play" aria-hidden="true"></span>','ts-go',options[0].id)+'</div>'
      : '<div class="ts-choices'+(c.key==='season-tanabata'?' ts-wishes':'')+'">'+options.map(v=>api.btn('event-choice','<span'+Campus.rankAttr(v.id)+'>'+api.esc(v.label)+'</span>','ts-choice',v.id)).join('')+'</div>';
    const mail=c.type==='researchBeat'&&c.title==='編集部からのメール'&&globalThis.MPaper?.b4Result?.(s);
    const review=mail&&MPaper.decision(mail.value,s.research.submission.report.desk);
    return eventFrame(api,{stage,week,title:c.title,location:d.location,review,
      advance:canAdvance(c),
      tone:story?'mint':fixed?'annual':pre?'apricot':'lilac',
      field:presentationStage(s,api,source,d),speaker,rank:Campus.rankAttr(d.actor),text:c.text,
      details:(noteMarkup?'<div class="ts-event-notes">'+noteMarkup+'</div>':'')+
        (changes.length?changeTiles(api,changes,d.actor):''),controls});
  }

  // One set of dates, portraits, message panels and advance targets for every year.
  function eventFrame(api,{stage,week,title,location,dateLabel,tone,advance,field,speaker,rank,text,details='',controls,review}){
    const verdict=review?'<div class="ts-review" data-verdict="'+api.esc(review.code)+'"><strong lang="en">'+
      api.esc(review.en)+'</strong><span>'+api.esc(review.ja)+'</span></div>':'';
    return '<section '+(advance?'data-advance-surface ':'')+'data-stage="'+stage+'" class="turn-stage ts-event ts-'+tone+'">'+
      heading(api,week,1,title,location,dateLabel)+field+
      '<div class="ts-message"><div class="ts-nametag"'+rank+'>'+api.esc(speaker)+'</div><div class="ts-caption">'+verdict+'<p>'+api.esc(text)+'</p>'+
      details+controls+'</div></div></section>';
  }

  // Reunion is a live side event. Use the same two-person stage in all
  // three chapters, even when the guest was loaded from an older save.
  function reunion(s,api) {
    const {item,line,caption,questions}=s.flags.alumniVisit;
    const choosing=line===1&&questions;
    const {speaker,text}=item.lines[line],guest=line%2===0;
    const m=s.m,year=m?MX.grade(m.y):'B4',week=m?m.w-1:s.week;
    const frame={...api,yearBadge:w=>Hub.yearBadge(w,year)};
    const field=locationArt(frame,s,{
      place:m?.lab==='theory'?'theory':'room',actor:guest?'alumniGuest':'self',partner:'alumniGuest',
      pose:guest?'joy':line===1?'focus':'normal',listenerPose:'normal'
    },'event');
    const next=line===item.lines.length-1?'今週の行動へ':'次へ';
    return eventFrame(frame,{stage:'sub-dialogue',tone:'lilac',advance:!choosing,week,
      dateLabel:m?MX.date(m.w).replace(/^[MD]\d　/,''):undefined,
      title:'歴代メンバーとの再会',location:item.lab,field,speaker,text,
      rank:guest?'':Campus.rankAttr('self',year),
      details:guest&&caption?'<div class="ts-event-notes"><p>OB・OG　'+api.esc(caption)+'</p></div>':'',
      controls:choosing?'<div class="ts-choices">'+questions.map(([label],i)=>
        api.btn('reunion-ask','<span>'+api.esc(label)+'</span>','ts-choice',i)).join('')+'</div>':
       '<div class="ts-controls">'+api.btn('reunion-next',next+' <span class="ts-play" aria-hidden="true"></span>','ts-go')+'</div>'});
  }

  function oldChanges(lines) {
    const known={...G.names,energy:'体力'};
    const result=new Map();
    for(const [key,label] of Object.entries(known)){
      const delta=lines.reduce((n,line)=>{
        const m=String(line).trim().match(/^(.+?)\s*[+＋−\-]\s*(\d+)$/u);
        if(!m||m[1].trim()!==label)return n;
        return n+(String(line).match(/[+＋]/)?1:-1)*Number(m[2]);
      },0);
      if(delta)result.set(key,{key,label,delta});
    }
    return [...result.values()];
  }
  function stripCovered(lines,changes) {
    const labels=new Set(changes.map(c=>c.label));
    const bonds=changes.filter(x=>typeof x.key==='string'&&x.key.startsWith('bond:')).map(x=>x.key.slice(5));
    const people=new Set(companions().filter(x=>bonds.includes(x.id)).map(x=>x.name+'との親密度'));
    return lines.filter(value=>{
      const m=String(value).trim().match(/^(.+?)\s*[+＋−\-]\s*(\d+)$/u);
      // A weekly result may combine several actions, including changes that
      // cancel each other out. Keep stat changes in the UI, out of the speech.
      if(!m)return true;
      const name=m[1].trim();
      return Number(m[2])!==0&&!labels.has(name)&&!people.has(name)&&
        !name.endsWith('との親密度')&&name!=='体力'&&!Object.values(G.names).includes(name);
    });
  }
  function changeTiles(api,changes,actor,s) {
    const esc=api.esc;
    // Preserve individual deltas (including the cap at 100) in the save
    // and history, while keeping a crowded lab's celebration on one screen.
    const visible=changes.filter(c=>!c.cakeBond&&Number.isFinite(c.delta)&&(c.delta!==0||G.levelText(c)));
    if(changes.some(c=>c.cakeBond))visible.push({key:'cakeGroup',label:'研究室全員の親密度',delta:2});
    const leadKey='bond:'+actor;
    const groupBonds=visible.filter(c=>c.key.startsWith('bond:'));
    const lead=groupBonds.length>1 && groupBonds.find(c=>c.key===leadKey);
    const ordered=lead?[lead,...visible.filter(c=>c!==lead)]:visible;
    return '<ul class="ts-changes" aria-label="この場面での変化">'+ordered.map((c,i)=>{
      const level=G.levelText(c),money=c.key==='money';
      const direction=c.delta>0?'ts-up':c.delta<0?'ts-down':'ts-same';
      const amount=level||(c.delta>0?'＋':'−')+Math.abs(c.delta).toLocaleString('ja-JP')+(money?'円':'');
      return '<li class="ts-delta '+direction+(level?' ts-level':'')+(c.key.startsWith('item:')?' ts-item':'')+(c===lead?' ts-lead-bond':'')+'" style="--ts-i:'+Math.min(i,6)+'"><span'+Campus.rankAttr(c.key.startsWith('bond:')?c.key.slice(5):undefined,s?.m&&c.key.startsWith('bond:')?MX.who(s,c.key.slice(5))?.year:undefined)+'>'+esc(c.label)+'</span><strong>'+esc(amount)+'</strong></li>';
    }).join('')+'</ul>';
  }
  function resultSpeech(s,id,week){
    const action=String(id||'').split(':')[1];
    switch(action){
      case 'study':case 'teach':return Campus.studyExchange(s,action,week)[2];
      case 'visit':return '気になることがあったら、またいつでも聞きに来てな。';
      case 'help':return 'ありがとう！　一緒に確認してもらえて助かったよ。';
      case 'teacherLab':return '気づいたことは、忘れないうちにノートに残しておこうね。';
      default:return '';
    }
  }
  // Both courses use the same expandable result card. Graduate plots can
  // include a measured intensity map or a fitted curve with its own controls.
  function resultPlot(api,caption,title,preview,chart,level,expanded=false,reason){
    if(!preview||!chart)return '';
    return '<details class="ts-result-plot"'+(expanded?' open':'')+'><summary><span class="ts-plot-thumbnail" aria-hidden="true">'+preview+'</span>'+
      '<span class="ts-plot-title"><small>'+api.esc(caption)+'</small><strong>'+api.esc(title)+'</strong>'+
      '<span class="ts-plot-toggle"><span>図を拡大</span><span>図をたたむ</span></span></span>'+
      (level?Views.levelBadge(level):'')+'</summary><div class="ts-plot-detail">'+
      (expanded?Views.levelReason(reason):'')+chart+'</div></details>'+(expanded?'':Views.levelReason(reason));
  }
  function receipt(s,api) {
    const r=s.receipt, kind=r.kind, main=kind==='main'||!kind;
    const d=r.event ? eventDirection(s,s.pending||r,r.event) : direction(s,r);
    const lines=(r.lines||[]).filter(v=>typeof v==='string'&&v.length);
    const changes=Array.isArray(r.changes)?r.changes:oldChanges(lines);
    const invited=r.event?.choices?.some(option=>option.id?.startsWith('campus:event:party:'));
    // Receipts from older saves carry the payment but not the selected option.
    const dining=invited && changes.some(c=>c.key==='money' && c.delta<0) &&
      (!r.answerId || r.answerId.startsWith('campus:event:party:'));
    if(dining)Object.assign(d,{dining:true,place:'cafe',location:'大学近くの喫茶店',pose:'joy'});
    const title=dining?(d.attendees?.length>1?'みんなでごはん':'二人でごはん'):r.title;
    const transfer=kind==='sub' && r.event?.choices?.some(choice=>choice.id==='campus:event:transfer:'+r.actor);
    const quoteActor=main && !r.progress && r.id==='r:paper'?'prof':transfer?r.actor:null;
    const speakerName=quoteActor && person(s,quoteActor)?.name;
    const quote=speakerName && lines.find(line=>recordNarration(s,line).speaker===speakerName);
    const narrative=stripCovered(lines,changes).filter(line=>line!==quote);
    // Existing B4 receipts used the first sentence to carry the level. Keep
    // the sentence intact on older saves which have no separate level tile.
    if(narrative.length&&main&&(r.id==='r:slides'||r.id==='r:paper')&&changes.some(G.levelText))
      narrative[0]=narrative[0].replace(/　(?:スライド |論文 )?Lv\.\d+(?: → Lv\.\d+)?$/,'');
    const raw=main && r.rawId && s.research?.raw?.find(x=>x.id===r.rawId);
    const added=(r.figureIndices ?? [r.figureIndex]).filter(index=>Number.isInteger(index) && s.research.graphs[index]);
    const cursor=Math.min(r.figureCursor||0,Math.max(0,added.length-1));
    const batch=added.length>1;
    const more=cursor+1<added.length;
    function plot(graph,caption,level){
      const finding=level && Research.shoulderFinding(graph);
      return resultPlot(api,caption,graph.name,Views.chart(graph,true),Views.chart(graph)+
        (finding?'<p class="observation-note">'+api.esc(finding.text)+'</p>':''),level,!!raw || !!added.length,level&&graph.levelReason);
    }
    const figureCards=added.slice(cursor,cursor+1).map(index=>{
      const graph=s.research.graphs[index];
      return plot(graph,(batch?(cursor+1)+' / '+added.length+'　':'')+'図 '+(index+1)+' · '+Views.figureType(graph)+' · 研究ノートに追加',graph.level);
    }).join('');
    const upgrades=(r.upgradedFigures || []).map(({index,previous})=>{
      const graph=s.research.graphs[index];
      if(!graph)return '';
      if(graph.kind==='phase')return '<li class="phase-update">'+plot(graph,'図 '+(index+1)+' · 相図 · 更新前 Lv.'+previous,graph.level)+'</li>';
      return '<li><span>図 '+(index+1)+'　'+api.esc(graph.name)+'</span><span class="figure-upgrade-levels">Lv.'+
        api.esc(previous)+' <span aria-hidden="true">→</span> '+Views.levelBadge(graph.level)+'</span></li>';
    }).join('');
    const next=more?'次の図へ':r.nextLabel || (s.pending?'進める':s.week>=52?'今年の記録へ':s.week===27?'教授との面談へ':'次の週へ');
    const handIn=r.event?.key==='submitThesis';
    const failed=handIn ? !s.flags.delivered && r.week===WeekEvents.weeks.graduation :
      lines.some(line=>/不合格|調整が残った|測定時間が終了|解析条件が定まら(?:なかった|ず)|遅刻してしまった/.test(line));
    const passed=handIn ? s.flags.delivered :
      lines.some(line=>!/不合格/.test(line)&&/合格！|原稿、完成|投稿受付メール|測定成功|卒論提出！/.test(line));
    const reaction=failed||r.paperReturned?'worry':passed?'joy':null;
    const pose=reaction || (!main?d.pose:r.id?.startsWith('campus:sleep')?'rest':r.answerId?.startsWith('campus:event:pastExam')?'wink':'normal');
    const displayed=narrative.filter(line=>!G.itemNotice(line,changes));
    const current=cursor>0 && s.research.graphs[added[cursor]];
    const lead=current?current.kind==='phase'?'磁場ごとの結果をまとめて、相図ができた！':
      current.observation || current.name+'を図にした。':displayed[0] || '';
    const events=displayed.slice(1);
    const visibleNotes=events.filter(line=>!added.some(index=>line.startsWith('図'+(index+1)+'「'+s.research.graphs[index].name+'」Lv.')));
    const newMethod=/^campus:event:(?:analysisIdea|linewidthIdea|t1tIdea)(?::|$)/.test(r.answerId);
    const isDiscovery=line=>/^ひらめき！|新しい解析|選べるようになった|解析ができるようになった|重ねて比べられるようになった/.test(line) ||
      (added.length && line.startsWith('これで')) || (newMethod && line===lead);
    const discoveries=visibleNotes.filter(isDiscovery);
    const remaining=visibleNotes.filter(line=>!discoveries.includes(line) && !(batch&&line.includes('相図ができた！')));
    const actor=quote?quoteActor:r.actor || d.actor;
    const participant=person(s,actor);
    const showQuote=main && !r.progress && participant && actor!=='self' && !failed && !passed && !lines.some(line=>line.includes('「'));
    const wishReaction=r.event?.key==='season-tanabata' && actor==='self';
    const speech=quote?recordNarration(s,quote).text:wishReaction ? lead : showQuote ? resultSpeech(s,r.id,r.week) : '';
    // Match a pre-update receipt's original log entry on reload.
    api.logScene?.({week:r.week+(r.weeks||1)-1,title:r.answerId?title:r.title,changes,lines:[
      ...(speech?[{speaker:participant.name,actor:participant.id,text:speech}]:[]),
      ...(wishReaction?events:narrative).map(text=>recordNarration(s,text))
    ]});
    // This receipt always has one destination, independent of the next button's caption.
    const caption=speech ? '<div class="ts-recap-dialog"><strong'+Campus.rankAttr(actor)+'>'+api.esc(participant.name)+'</strong><p data-advance-surface>'+api.esc(speech)+'</p></div>' : '';
    const hue=kind==='sub'?'lilac':kind==='fixed'?'annual':tone(r.group);
    const stage=kind==='fixed'?'fixed-result':kind==='sub'?'sub-result':kind==='main'?'main-result':'week-result';
    const nextButton=api.btn('next',api.esc(next)+' <span class="ts-play" aria-hidden="true"></span>','ts-go');
    const dataResult=Boolean(raw || figureCards || upgrades);
    // A literature search can improve a whole notebook. Show its bonus
    // with the skill gains before the potentially long list of figures.
    const rewards=!more&&changes.length?changeTiles(api,changes,actor):'';
    const upgradeList=!more&&upgrades?'<ul class="figure-upgrades" aria-label="レベルが上がった図">'+upgrades+'</ul>':'';
    function resultLine(text,leadLine=false){
      if(text.startsWith('論文の内訳　'))return Views.levelReason(text.slice('論文の内訳　'.length));
      const spoken=['midterm','taPresentation'].includes(r.event?.key) && recordNarration(s,text);
      if(spoken?.speaker)return '<div class="ts-recap-dialog" data-advance-surface><strong'+Campus.rankAttr(spoken.actor||Campus.speakerId(s,spoken.speaker))+'>'+
        api.esc(spoken.speaker)+'</strong><p>'+api.esc(spoken.text)+'</p></div>';
      if(isDiscovery(text)){
        return '<p class="ts-insight" data-advance-surface>'+api.esc(text)+'</p>';
      }
      return (leadLine?'<p class="ts-result-lead" data-advance-surface>':'<p>')+api.esc(text)+'</p>';
    }
    return '<section data-stage="'+stage+'" class="turn-stage ts-receipt ts-'+hue+(dataResult?' ts-data-result':'')+'">'+
      heading(api,r.week,r.weeks,title,d.location)+
      '<div class="ts-recap-scene">'+locationArt(api,s,{...d,actor,pose,listenerPose:dining?'normal':reaction},'receipt')+'</div><div class="ts-recap-body"'+(!lead?' data-advance-surface':'')+'>'+caption+
      (wishReaction||!lead?'':resultLine(lead,true))+(more?'':discoveries.map(line=>resultLine(line)).join(''))+
      (raw?plot(Views.rawFigure(raw),'取得した測定データ'):'')+figureCards+
      (r.id==='r:literature'?rewards+upgradeList:upgradeList+rewards)+
      (!more&&remaining.length?'<div class="ts-result-notes">'+remaining.map(x=>resultLine(x)).join('')+'</div>':'')+
      '<div class="ts-controls">'+nextButton+'</div></div></section>';
  }
  function story(s,api,settings) {
    const place=settings.scene || 'room';
    const d={place,actor:settings.actor||'self',partner:settings.partner,pose:settings.pose||(place==='lab'?'research':'idle'),location:settings.location||places[place]||places.room};
    const week=settings.week??s.week;
    const speaker=settings.speaker || person(s,d.actor)?.name || '研究室';
    api.logScene?.({week,title:settings.title,lines:[{speaker,actor:d.actor,text:settings.text},
      ...(settings.logNotes||[]).map(([label,description])=>({speaker,actor:d.actor,text:label+'　'+description}))]});
    return '<section '+(settings.advance?'data-advance-surface ':'')+'class="turn-stage ts-story ts-mint">'+heading(api,week,1,settings.title,d.location,settings.dateLabel)+locationArt(api,s,d,'story')+
      '<div class="ts-message"><div class="ts-nametag"'+Campus.rankAttr(d.actor)+'>'+api.esc(speaker)+'</div><div class="ts-caption"><p>'+api.esc(settings.text)+'</p>'+
      (settings.detail?'<div class="ts-story-detail">'+settings.detail+'</div>':'')+'<div class="ts-controls">'+settings.controls+'</div></div></div></section>';
  }
  globalThis.Turns={action,event,canAdvance,reunion,receipt,resultPlot,story,direction,eventDirection,eventFrame,locationArt,petArt,changeTiles,places};
})();

