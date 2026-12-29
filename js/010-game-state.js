
'use strict';
globalThis.G = (() => {
  const names = {study:'学力', exp:'実験力', analysis:'解析力', read:'文献読解力', talk:'発表力'};
  const clip = (n,min,max) => Math.min(max, Math.max(min,n));
  // The master edition uses real weekly indices throughout, including saved
  // actions, grant dates, seasonal scenes and both weeks of an extended task.
  const calendarRows=[4,5,6,7,8,9,10,11,12,1,2,3].flatMap((month,index)=>
    Array.from({length:[5,7,8,12].includes(month)?5:4},(_,k)=>({month,index,week:k+1})));
  const monthWeek=w=>calendarRows[clip(w,0,51)];
  const date=w=>w>=52?'翌年4月':monthWeek(w).month+'月 第'+monthWeek(w).week+'週';
  const roll = s => {s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0;return s.seed/4294967296;};
  const int = (s,min,max) => min+Math.floor(roll(s)*(max-min+1));
  // Scale the usual positive gain and real energy cost once, after applying equipment.
  const growth=(s,n)=>n<=0?n:s.flags?.superEasy?n*3:s.flags?.superHard?Math.max(1,Math.floor(n/2)):n;
  const effort=(s,n)=>s.flags?.superEasy?Math.ceil(n/2):s.flags?.superHard?Math.ceil(n*1.5):n;
  function add(s,key,n){
    if(!(key in names))return '';
    const old=s.stats[key]; s.stats[key]=clip(old+growth(s,n),0,999);
    return names[key]+(s.stats[key]-old>=0?' ＋':' ')+(s.stats[key]-old);
  }
  function energy(s,n){const old=s.energy;s.energy=clip(s.energy+(n<0?-effort(s,-n):n),0,100);return '体力 '+(s.energy-old>=0?'＋':'')+(s.energy-old);}
  function assist(s,key){
    const candidates=Campus.present(s).filter(m=>!String(m.year).includes('4回') && !String(m.year).includes('B4') && !String(m.year).includes('同期'));
    if(!candidates.length)return '';
    const m=candidates[int(s,0,candidates.length-1)];
    if(roll(s)>Math.min(.82,.12+(s.bonds[m.id]||0)*.012))return '';
    const gain=(m.stats[key]||0)>=65?int(s,3,4):int(s,1,2);
    const helper={id:m.id,key,gain};
    // Preserve earned help on a busy week without interrupting the next scene.
    if(!s.pending?.sideScene && !busyWeek(s) && !s.pending?.postQueue?.length &&
       queueSub(s,{title:'先輩が教えてくれたコツ',text:'あ、そこ、最初はちょっと難しいよね。一緒に見てみよか。',actor:m.id,place:key==='exp'?'lab':'room',pose:'focus',helper,choices:[{id:'help',label:'先輩に教わる'}]}))return '';
    const lines=applyHelp(s,helper);
    return s.pending?.acceptingSub?lines[0]:lines.join('　');
  }
  function offerPaperAdvice(s) {
    const close=Campus.present(s).filter(m=>/^[MD]/.test(m.year) && s.bonds[m.id]>=Research.coachingBond);
    if(!close.length)return;
    const bond=Math.max(...close.map(m=>s.bonds[m.id]));
    const chance=Math.min(.8,.35+(bond-Research.coachingBond)*.01);
    if(roll(s)>=chance)return;
    const nearest=close.filter(m=>s.bonds[m.id]===bond);
    const mentor=nearest[int(s,0,nearest.length-1)];
    const advice={
      mio:'この図、何テスラで測ったんやろ。図の説明に書いてなかったら、実験方法のところも見てみよ。',
      kei:'この二つの論文、同じ量を違う方法で求めてるね。それぞれの図の横に、使った式を書いてみよう。',
      tsumugi:'ほら、図の隅に試料の向きが描いてある。きみが測ったときと、磁場の向きは同じかな？',
      ritsu:'このピークの位置、どうやって決めたんやろ。本文にフィットのこと、書いてへんかな？',
      chihiro:'この相図の線、端まで点があるわけやないんよ。実際に測ったのはどこまでやろ？',
      haru:'この考察、どこまでがデータから分かることで、どこからが著者の解釈やろ？　色を分けて線を引いてみよか。'
    };
    const opening=s.research.paperReturned?'書き直すんやね。':
      s.research.edits?'考察を練り直してるんやね。':'初稿、進んでる？　参考文献、ちょっと見せて。';
    const gain=2+Number(mentor.stats.read>=70)+Number(mentor.stats.read>=80)+int(s,0,1);
    queueSub(s,{key:'paperAdvice',title:'先輩と読み返す参考文献',actor:mentor.id,place:'room',pose:'focus',
      text:opening+advice[mentor.id],helper:{id:mentor.id,key:'read',gain},choices:[{id:'help',label:'一緒に文献を読む'}]});
  }
  function applyHelp(s,helper){
    const member=Campus.members.find(m=>m.id===helper.id);
    if(s.pending?.id?.startsWith('r:'))globalThis.MPaper?.helped?.(s,s.research,helper.id,helper.key==='exp'?'measure':helper.key);
    return [Campus.familiarName(member.id)+'にコツを教わった。',add(s,helper.key,helper.gain),Campus.bond(s,member.id,1)];
  }
  const schedule={0:'配属・顔合わせ',21:'院試（本学・夏）',23:'自由期間のはじまり',27:'卒研テーマ相談',31:'秋の研究室レク',34:'院試（他大学・秋）',37:'卒研中間発表',38:'年末の成果相談',44:'卒論発表・提出受付',47:'院試（本学・冬）',50:'日本物理学会',51:'卒業式'};
  function calendar(w,s){
    const v=[];if(schedule[w]&&(![21,34,47].includes(w)||(!s.route&&WeekEvents.wantsExam(s,w)))&&(!(w===50)||s.flags.conference))v.push(w===51&&!s.flags.delivered?'卒論の最終提出期限・年度末面談':schedule[w]);
    if(w===WeekEvents.springRecreationWeek(s))v.push('春の研究室レク');
    if(w===WeekEvents.weeks.taPresentation)v.push('4回生の論文紹介');
    if(w===WeekEvents.weeks.retake && s.flags.defenseRetry)v.push('卒論の資料作成・再発表');
    const sale=typeof Campus!=='undefined'&&Campus.saleAt(w);
    if(sale)v.push(sale.name+'の特売');
    if(w===WeekEvents.weeks.firstChoice && s.flags.freeRoute)v.push('研究室見学・第一志望の選択');
    if([14,33].includes(w))v.push('集中講義');
    const seasonal=Seasonal.title(w,s);
    if(seasonal)v.push(seasonal);
    const r=s.research, thesisPending=!r?.thesis&&!s.flags.delivered;
    if(w===43 && thesisPending && (s.week<42 || r?.graphs.length>=2))v.push('発表前に卒論を仕上げる場合の執筆開始期限');
    if(w===49 && !thesisPending && !r?.submitted && (r?.graphs.length>=3||r?.paper))v.push('年度内に論文を投稿する場合の執筆・推敲開始期限');
    if(w===50 && thesisPending)v.push('卒論の執筆開始期限');
    return v;
  }
  function fresh(player,seed){
    const s={schema:1,rosterVersion:2,seed:(seed??(Math.random()*4294967296))>>>0,week:0,player,
      stats:{study:15,exp:7,analysis:6,read:7,talk:6},energy:100,money:3500,
      items:[],bonds:{},flags:{springRecreationWeek:WeekEvents.weeks.recreationSpring},route:'',examLog:[],themeChosen:false,
      research:Research.init(),seminarGains:{},history:[],phase:'intro',intro:0,pending:null,receipt:null};
    s.cohortSeed=s.seed;
    Campus.roster.forEach(m=>{s.bonds[m.id]=m.id==='prof'?10:0;});return s;
  }
  function groups(s){
    if(s.phase==='shopping')return ['shop'];
    const study=WeekEvents.nextExam(s)?['study']:[];
    return s.week<27 ? [...study,'labEarly','work','shop','rest'] : ['research',...study,'work','shop','rest'];
  }
  function options(s,group,styled=false){
    if(!groups(s).includes(group))return [];
    return group==='research'?[...Research.options(s,s.week,styled),...Campus.options(s,'labSocial')]:Campus.options(s,group);
  }
  function find(s,group,id,styled){
    if(group==='research' && id.startsWith('r:measure:config:')){
      return groups(s).includes(group) ? Research.measurementCommand(s,id,styled) : undefined;
    }
    if(group==='research' && id.startsWith('r:pair:')){
      return groups(s).includes(group) ? Research.comparisonCommand(s,id,s.week,styled) : undefined;
    }
    return options(s,group,styled).find(o=>o.id===id);
  }
  function itemCounts(s){
    const counts=Object.create(null);
    for(const {id} of s.items || [])counts[id]=(counts[id]||0)+1;
    return counts;
  }
  function snapshot(s){
    const {slides=0,retakeSlides=0,paper=0,edits=0}=s.research||{};
    const levels={slides,retakeSlides,paper,edits,taSlide:s.flags?.taSlide||0};
    return {stats:{...s.stats},energy:s.energy,money:s.money,bonds:{...s.bonds},itemCounts:itemCounts(s),levels};
  }
  // Keep the finished level in the scene itself. A later edit or a change of
  // research topic must not alter previous receipts in the dialogue log.
  function levelChange(key,label,before,after){
    return {key:'level:'+key,label,delta:after-(before||0),after};
  }
  function figureBonusChange(previous,tier){
    return levelChange('figureBonus','すべての図Lv',previous,tier);
  }
  function levelText(c){
    if(!c.key?.startsWith('level:')||!Number.isFinite(c.after)||!Number.isFinite(c.delta))return '';
    // Show the common increment, not the cumulative tier or the sum across figures.
    if(c.key==='level:figureBonus')return '+'+c.delta;
    const before=c.after-c.delta;
    return (before>0&&c.delta!==0?'Lv.'+before+' → ':'')+'Lv.'+c.after;
  }
  function changes(before,s){
    if(!before)return [];
    const list=[];
    function track(key,label,initial,after){
      const delta=after-initial;
      if(Number.isFinite(delta)&&delta!==0)list.push({key,label,delta,after});
    }
    // These are separate decks. A re-presentation does not upgrade the
    // regular slides, and a post-talk reflection does not create a new deck.
    const prior=before.levels,r=s.research;
    if(prior&&r){
      if(r.slides>prior.slides)list.push(levelChange('slides','発表スライド',prior.slides,r.slides));
      if(r.retakeSlides>prior.retakeSlides)list.push(levelChange('slides','卒論再発表スライド',prior.retakeSlides,r.retakeSlides));
      if(s.flags?.taSlide>prior.taSlide)list.push(levelChange('slides','論文紹介スライド',prior.taSlide,s.flags.taSlide));
      // Completed drafts can keep the same grade. An outline or a returned
      // manuscript does not count as a completed edit.
      if(r.edits>prior.edits&&r.paper>0)list.push(levelChange('paper','論文原稿',prior.paper,r.paper));
    }
    for(const [key,label] of Object.entries(names))track(key,label,before.stats[key],s.stats[key]);
    track('energy','体力',before.energy,s.energy);
    track('money','所持金',before.money,s.money);
    for(const [id,value] of Object.entries(s.bonds)){
      const person=Campus.roster.find(m=>m.id===id)||Campus.contacts.find(m=>m.id===id);
      if(person)track('bond:'+id,person.name+'との親密度',before.bonds[id]||0,value);
    }
    if(before.itemCounts){
      const counts=itemCounts(s);
      for(const {id,name} of Campus.items){
        const initial=before.itemCounts[id]||0;
        if(counts[id]>initial)track('item:'+id,name,initial,counts[id]);
      }
    }
    return list;
  }
  function studyPartner(week){
    const id=['rin','sora','jun'][week%3];
    return Campus.members.find(member=>member.id===id);
  }
  function commandActor(s,id,week) {
    const [,command,who]=id.split(':');
    if (id.startsWith('campus:')) {
      if (command==='study'||command==='teach')return studyPartner(week).id;
      if (command==='job' && Campus.hasMet(s,who))return who;
      if (['visit','circle','taSlide','help','consult','meet'].includes(command))return who;
      if (command==='teacherLab')return Campus.facultyPartner(s);
    }
    return 'self';
  }
  function queueSub(s,event){
    if(!s.pending?.acceptingSub)return false;
    s.pending.postQueue.push({...event,type:'campus',week:s.week});return true;
  }
  // Use the week being resolved, including the second half of a writing command.
  function presentationWeek(s){
    const w=WeekEvents.weeks;
    return (s.week===w.taPresentation && (s.flags.taSlide || s.pending?.id==='campus:taSlide:haru')) || s.week===w.midterm || s.week===w.thesis ||
      (s.week===w.retake && s.flags.defenseRetry) ||
      (s.week===w.conference && s.flags.conference);
  }
  function busyWeek(s){
    return presentationWeek(s) || WeekEvents.nextExam(s)?.week===s.week ||
      s.week===WeekEvents.weeks.review || s.week===WeekEvents.weeks.graduation;
  }
  function offerDiversion(s){
    const p=s.pending;
    if(p.sideScene||!['research','labEarly'].includes(p.group)||p.weeks!==1||busyWeek(s)||!Campus.divert(s,p.id))return;
    const senior=Campus.present(s).find(m=>/^[MD]/.test(m.year))||Campus.members[0];
    p.sideScene=true;
    p.choice={type:'divert',week:p.start,actor:senior.id,place:'room',pose:'wink',title:'大部屋からのお誘い',
      text:'カードゲーム、あと一人足りひんねん。今から一緒にやらへん？',
      choices:[{id:'stay',label:'予定どおり進める'},{id:'join',label:'先輩たちと遊ぶ'}]};
    s.phase='resolving';
  }
  function start(s,group,id,paperFigures,styled=false){
    const more=s.phase==='shopping' && group==='shop' && s.pending?.group==='shop' && s.pending.purchases>0;
    if((s.phase!=='week'&&!more)||s.week>=52||(s.week>=27&&!s.themeChosen))return false;
    if(typeof id!=='string' || id==='r:compare')return false;
    const style=styled===true && group==='research' && Research.styleInfo(s,id);
    const opt=find(s,group,id,Boolean(style));
    if(!opt||opt.disabled||s.week+(opt.weeks||1)>52)return false;
    if(id==='r:paper' && (!Array.isArray(paperFigures) || Research.paperPreview(s,paperFigures).reason))return false;
    if(more){
      // No new weekly rolls, late arrivals or weariness for another item.
      s.pending.id=id;
      s.pending.title=opt.label;
      s.phase='action';
      return true;
    }
    s.pending={timeline:2,group,id,originalId:id,start:s.week,weeks:opt.weeks||1,title:opt.label,
      actor:commandActor(s,id,s.week),step:0,lines:[],postQueue:[],fixedQueue:null};
    s.pending.strain=strainAfter(s,group,id);
    if(s.research.topic==='nmr' && (id.startsWith('r:measure:') || id==='campus:teacherLab'))s.pending.fixedNmrFields=true;
    if(id==='campus:lounge'){
      s.pending.participants=Campus.loungeParticipants(s);
      s.pending.actor=s.pending.participants[0]||'self';
      s.pending.loungeTopic=Campus.chooseLoungeTopic(s,s.pending.actor);
    }
    if(style){
      s.pending.researchStyle=true;
      s.pending.title+='（'+s.player.personality+'）';
      if(style.actor)s.pending.researchPartner=style.actor;
    }
    if(id==='r:paper' || id.startsWith('r:submit:'))s.pending.figureRules=6;
    if(id==='r:paper')s.pending.paperFigures=paperFigures.slice();
    const late=Campus.lateEvent(s,id,group);
    if(late){
      s.pending.sideScene=true;
      s.pending.choice={...late,type:'campus',beforeAction:true,week:s.week};
      s.phase='resolving';
    }else{
      s.phase='action';
      offerDiversion(s);
    }
    return true;
  }
  function record(p,lines,title){
    if(title)p.lines.push(title);
    p.lines.push(...lines);
  }
  // Every third seminar, one classmate gains an extra point. The two draws
  // also preserve the sequence of events in saves from the earlier peer notes.
  function peerUpdate(s){
    if(s.week%3!==1)return;
    const peers=Campus.members.filter(m=>m.year.startsWith('4回'));
    const {id}=peers[int(s,0,peers.length-1)];
    const practice=s.week<23?['study','read','study']:s.week<27?['read','analysis']:
      ['analysis',id==='nagi'?'analysis':'exp','read','talk'];
    const key=practice[int(s,0,practice.length-1)];
    const gains=s.seminarGains[id]??={};
    gains[key]=(gains[key]||0)+1;
  }
  function closeWeek(s){
    peerUpdate(s);s.pending.step++;s.week++;
  }
  function pendingFixed(s){
    const p=s.pending;
    if(p.fixedQueue===null){
      p.fixedQueue=p.strain===3 && s.week===WeekEvents.weeks.graduation && !p.diverted?[]:WeekEvents.forWeek(s,s.week);
      p.seasonalVersion=Seasonal.calendarVersion;
    }
    return p.fixedQueue;
  }
  function publicationDue(s){
    const sub=s.research.submission;
    return sub?.notified && sub.report?.verdict==='accepted' && !sub.cakeCelebrated &&
      s.week>=sub.week+sub.report.delay+2;
  }
  function nextLabel(s){
    const p=s.pending;
    if(p.resumeAction)return '予定の行動へ';
    if(p.postQueue.length || publicationDue(s))return '次へ';
    if(pendingFixed(s).length)return '今週の行事へ';
    if(p.afterTalkGuide)return '先生と論文の話をする';
    const completed=p.step+(p.closedWeek?0:1);
    if(completed<p.weeks)return '執筆の続きを進める';
    if(p.strain && !p.diverted)return '次へ';
    const nextWeek=p.start+p.weeks;
    if(nextWeek===WeekEvents.weeks.retake && s.flags.defenseRetry)return '再発表の資料作成へ';
    if(nextWeek>=52)return '一年の記録へ';
    return nextWeek>=27&&!s.themeChosen?'テーマ相談へ':'次の週へ';
  }
  function makeReceipt(s,kind,fields){
    const p=s.pending;
    s.receipt={kind,group:p.group,id:p.id,originalId:p.originalId,week:s.week,weeks:1,title:p.title,
      actor:p.actor,changes:[],lines:[],...fields,nextLabel:nextLabel(s)};
    if(kind==='main' && p.participants){
      s.receipt.participants=p.participants.slice();
      if(p.loungeTopic)s.receipt.loungeTopic=p.loungeTopic;
    }
    if(kind==='main' && p.researchStyle){
      s.receipt.researchStyle=true;
      if(p.researchPartner)s.receipt.researchPartner=p.researchPartner;
    }
    s.phase='receipt';
  }
  // Resolve milestones after the result that earned them. A saved queue
  // contains the dialogue itself, so reopening it cannot award a second bonus.
  function queueInsights(s,before,previousReading){
    const insight=Research.talkInsight(s,before.stats.talk);
    const reading=previousReading===undefined?null:Research.readingInsight(s,previousReading);
    for(const message of [insight,reading]){
      if(!message)continue;
      s.pending.postQueue.unshift({type:'researchBeat',key:message===reading?'readingInsight':'talkInsight',
        week:s.week,actor:'self',place:'room',pose:'joy',...message,choices:[{id:'continue',label:'次へ'}]});
    }
  }
  const firstFigureLine='初めての図ができた！　これで発表のスライドも作れるぞ。';
  // These scenes comment on the result already recorded. They neither roll
  // for a new outcome nor spend a week, and carry only references to plots.
  function queueFindings(s,rawBefore,figureIndices){
    const p=s.pending,r=s.research,queue=p.postQueue;
    const mentor=queue.find(event=>event.helper)?.actor ||
      Campus.present(s).find(m=>/^[MD]/.test(m.year))?.id || 'mio';
    function discuss(title,actor,words,place,visual){
      if(!words)return;
      queue.unshift(...words.map((text,i)=>({
        type:'researchBeat',week:s.week,title,actor:i?'self':actor,partner:actor,
        place,pose:i?'joy':'focus',text,...(typeof visual==='function'?visual(i):visual),choices:[{id:'continue',label:'次へ'}]
      })));
    }
    if(!rawBefore && r.raw.length && r.raw[0].nmrMode){
      const raw=r.raw[0],recovery=raw.nmrMode==='t1';
      const scan=recovery?raw.survey:raw.temperatureScans?.at(-1);
      const peak=scan && AnalysisData.spectrumPeaks(scan.points)[0];
      const found=peak ? scan.temperatureK+' Kのデータ、'+peak.x.toFixed(3)+' MHzのあたりに山があるやろ？　' : 'ここに山が出たね。';
      const signal=Research.sampleLabel(r,raw.sample,'の')+'NMR信号やで。';
      discuss('初めてのNMR信号',mentor,recovery ?
        ['磁化の回復を測る前に、周波数を掃引したよね。'+found+'これが'+signal,
         'やった！　あのピークに周波数を合わせると、磁化が戻っていく様子がこんなにきれいに見えるんですね。'] :
        [found+'これが探してた'+signal,'見えました！　温度を下げたときの形も見てみます。'],
        'lab',i=>i===0 && recovery && scan?{rawId:raw.id,survey:true}:{rawId:raw.id});
    }
    for(const index of figureIndices){
      const graph=r.graphs[index],figure={index,key:graph.key};
      if(r.topic==='nmr' && !s.flags.nmrGridAdvice && s.week<WeekEvents.weeks.thesis &&
         (graph.kind==='single'||graph.kind==='t1rate') && !r.raw.some(d=>d.fine)){
        const raw=r.raw.find(d=>d.id===graph.sourceIds?.[0]);
        const mode=graph.kind==='t1rate'?'t1rate':raw?.nmrMode==='spectrum'?'spectrum':null;
        const range=raw&&mode&&AnalysisData.measuredTransition(graph,mode,raw)?.temperatureRange;
        if(range){
          const change=mode==='spectrum'?'ピークが分かれた':'1/T₁が下がり始めた';
          discuss('点と点のあいだ',mentor,[
            change+'のは'+range[0]+' Kと'+range[1]+' Kの間やね。もう少し絞りたかったら、測定精度を「高精度」にしてみ。低温の測定点が増えるよ。',
            'なるほど。磁場は'+Research.fieldOf(raw)+' Tのままにして、この間を測ってみたいです。'
          ],'room',{figure});
          s.flags.nmrGridAdvice=true;
        }
      }
      if(graph.kind==='pair')discuss('重ねて見えたこと',mentor,Research.comparisonDialogue(r,graph),'room',{figure});
      if(graph.kind!=='phase')continue;
      const broad=graph.phaseSources?.find(row=>row.temperatureRange);
      const methods=new Set(graph.phaseSources?.map(row=>row.method));
      const evidence=[methods.has('spectrum')?'スペクトルの分裂':'',methods.has('t1rate')?'1/T₁の低下':''].filter(Boolean).join('や');
      const rangeReply=broad?.fine ?
        (broad.method==='t1rate'?'同じ磁場でスペクトルが分裂する温度と比べてみたいです。':'同じ磁場で1/T₁が下がる温度と比べてみたいです。') :
        'このあたりをもっと細かく測ってみたいです。';
      const step=graph.rangeChecks?.find(c=>c.status==='absent');
      const limit=graph.series?.find(row=>row.measurementLimit)?.points.at(-1);
      const peakShown=graph.temperatureCriterion==='onset' && s.flags.analysisIdea &&
        graph.sourceIds?.some(id=>{
          const single=r.graphs.find(g=>g.key==='single:'+id);
          return single && AnalysisData.usesPeak(single) && Research.figureAnnotations(single).some(p=>p.label==='Tc');
        });
      const words=step ?
        [step.fieldT+' Tで見えていた段差、相図では印を変えたんやね。どうして？',
         'レンジを固定したら消えたので、切り替えの影響を疑っています。測定記録は残して、転移温度の点と区別しました。'] :
        limit ? [limit[0]+' Tの点だけ、印を変えたのはどうして？',
          limit[1]+' Kまで冷やしても抵抗が残りました。ここは転移温度と区別して、測定した最低温度を示しました。'] :
        graph.temperatureCriterion==='onset' ?
        !peakShown ? Research.phaseOnsetDialogue :
        ['抵抗の図の矢印と、相図の点が少しずれてるね。温度の読み方を変えたの？',
         'はい。矢印は dR/dT のピークです。相図では、どの磁場でも抵抗が下がり始める温度を使いました。'] :
        broad ? [broad.fieldT+' Tの転移は'+broad.temperatureRange.join('～')+' Kの間やね。相図にはどの温度を載せたの？',
          '転移を挟む二つの測定温度の真ん中です。'+rangeReply] :
          ['相図ができたね。転移温度は何を手がかりに決めたの？',
           (evidence||'測定結果')+'から、転移が起きる温度を読み取りました。'];
      discuss(Research.sampleLabel(r,graph.sample,'の')+'相図ができた！','prof',words,'room',{figure});
    }
    const help=queue.find(event=>event.helper?.key==='analysis');
    if(help){
      const index=figureIndices[0];
      if(index!==undefined)help.figure={index,key:r.graphs[index].key};
      else help.reply='解析がうまくいかなくて……。どこから見直したらいいですか？';
    }
  }
  function firstFigureMessage(s){
    const {thesis,conference,graduation}=WeekEvents.weeks;
    if(s.week<thesis || (s.flags.conference && s.week<conference))return firstFigureLine;
    if(s.week===thesis && !s.research.slides)return '初めての図ができた！　スライドまでは間に合わなかったけど、この図は先生に見てもらおう。';
    if(s.week>=graduation-2)return '初めての図ができた！　ここまでに分かったことを、先生と一緒に確かめよう。';
    return s.research.graphs.length>=2?'初めての解析で、卒論に使える図がそろった！':
      '初めての図ができた！　これで卒論に載せる図が一枚。あと一枚だ！';
  }
  function queueFirstFigure(s){
    s.pending.postQueue.unshift({type:'firstFigure',week:s.week,actor:'self',pose:'joy',place:'room',
      title:'初めての図',text:firstFigureMessage(s),
      choices:[{id:'continue',label:'次へ'}]});
  }
  function restoreFirstFigure(s){
    const r=s.receipt, p=s.pending;
    for(const scene of [p.choice,...p.postQueue]){
      if(scene?.type!=='firstFigure' || scene.text!==firstFigureLine)continue;
      scene.text=firstFigureMessage(s);
      const last=s.dialogueLog?.scenes?.at(-1);
      if(scene===p.choice && last?.title===scene.title && last.week===scene.week){
        for(const line of last.lines)if(line.text===firstFigureLine)line.text=scene.text;
      }
    }
    if(s.phase!=='receipt' || r?.kind!=='main' || !r.lines?.includes(firstFigureLine))return;
    // Only migrate a first figure whose result is still on screen.
    r.lines=r.lines.filter(line=>line!==firstFigureLine);
    p.lines=p.lines.filter(line=>line!==firstFigureLine);
    const last=s.dialogueLog?.scenes?.at(-1);
    if(last?.week===r.week && last.title===r.title)last.lines=last.lines.filter(line=>line.text!==firstFigureLine);
    queueFirstFigure(s);
    r.nextLabel=nextLabel(s);
  }
  function paperGuidePage(s,week,page,advice) {
    if(advice.thesisFirst) return {type:'paperGuide',key:'paperGuide',title:'卒論と投稿の予定',
      actor:'prof',place:'room',location:'研究室・原稿相談',week,page:0,guideVersion:6,thesisFirst:true,
      text:'図が3枚そろったね。'+(advice.spoken||advice.text),
      reply:'はい。まずは卒論のこと、相談させてください。',choices:[{id:'continue',label:'卒論の予定を確認する'}]};
    if(week===WeekEvents.weeks.conference && s.flags.conference)return {
      type:'paperGuide',key:'paperGuide',title:'先生と考える、初めての論文',actor:'prof',place:'room',
      location:'研究室・原稿相談',week,page:0,guideVersion:6,text:'図が3枚そろったね。'+advice.text,
      reply:'次に何をするか、ノートにまとめておきます。',choices:[{id:'continue',label:'研究ノートに書き留める'}]};
    const text=page===0 ? 'そろそろ、論文の話もしようか。'+advice.text : advice.ready
      ? 'たとえば、同じ試料の図を磁場の弱い順に並べてみよう。読んでいる人が、どこで何が変わったかを追いやすくなるよ。'
      : s.research.topic==='nmr'
        ? 'たとえば、ナイトシフトの変化を見せたいなら、その根拠になったスペクトルも添えてみよう。ピークの動きが分かるやろ？'
        : 'たとえば、磁場を変えて測った抵抗のグラフのあとに、相図を置いてみよう。転移温度がどう動くか、ひと目で分かるよ。';
    const label=page===1?'研究ノートに書き留める':advice.ready?'図の並べ方を聞く':'図の見せ方を聞く';
    const reply=advice.ready ? null : page===0?'図の順番で迷ってるんです。どれから見せると分かりやすいですか？':'そっか。まず、机に全部並べてみます。';
    return {type:'paperGuide',key:'paperGuide',title:'先生と考える、初めての論文',
      actor:'prof',place:'room',location:'研究室・原稿相談',week,page,guideVersion:6,text,reply,choices:[{id:'continue',label}]};
  }
  // Leave the guide unseen until the next lab visit. Submission can happen
  // after a command, or immediately before it without using up the week.
  function thesisOccasion(s){
    const {thesis,retake}=WeekEvents.weeks;
    if(s.week<thesis)return false;
    if(s.week===thesis || (s.week===retake && (s.flags.defenseRetry || s.flags.defenseRetaken)))return true;
    if(!s.flags.thesisDeferred && WeekEvents.submission(s,s.week))return true;
    if(s.pending.lines.includes('卒業論文の提出'))return true;
    const previous=s.history.at(-1);
    return previous?.week===s.week && previous.title==='卒業論文の提出';
  }
  function queuePaperGuide(s) {
    if(s.flags.paperGuideShown || s.research.graphs.length<3 || s.research.submitted ||
      s.pending.start+s.pending.weeks>=52 || thesisOccasion(s))return;
    if(presentationWeek(s)){
      s.pending.afterTalkGuide=true;
      return;
    }
    addPaperGuidePages(s);
  }
  function addPaperGuidePages(s){
    const nextWeek=s.pending.start+s.pending.weeks;
    const advice=Research.manuscriptAdvice(s,nextWeek);
    s.flags.paperGuideShown=true;
    const pages=advice.thesisFirst || (s.week===WeekEvents.weeks.conference && s.flags.conference)?[0]:[0,1];
    s.pending.postQueue.unshift(...pages.map(page=>paperGuidePage(s,s.week,page,advice)));
  }
  function restorePaperGuide(s) {
    const p=s.pending;
    const deadline=Research.thesisDeadline(s,p.start+p.weeks);
    const old=event=>event?.type==='paperGuide' && (event.guideVersion!==6 || (deadline && !event.thesisFirst));
    const reply=p.choice?.type==='subReply', open=reply?p.choice.original:p.choice;
    // Move an unopened guide in an older save, but never restart a conversation.
    const defer=thesisOccasion(s);
    if((defer || presentationWeek(s)) && !p.closedWeek && open?.type!=='paperGuide' &&
      (defer && p.afterTalkGuide || p.postQueue.some(e=>e.type==='paperGuide' && e.page===0))){
      p.postQueue=p.postQueue.filter(e=>e.type!=='paperGuide');
      if(defer)delete p.afterTalkGuide;
      else p.afterTalkGuide=true;
      delete s.flags.paperGuideShown;
      if(s.phase==='receipt' && s.receipt)s.receipt.nextLabel=nextLabel(s);
    }
    const active=old(open), count=p.postQueue.filter(old).length+Number(active);
    if(!count)return;
    const advice=Research.manuscriptAdvice(s,p.start+p.weeks);
    // The original four-page guide had no page indices. Its last two pages
    // and the middle page of the later three-page guide have been retired.
    let originalPage=4-count;
    const first=active?open:p.postQueue.find(old);
    const refresh=event=>{
      if(!old(event))return [event];
      if(advice.thesisFirst)return event===first?[paperGuidePage(s,event.week??s.week,0,advice)]:[];
      const page=event.guideVersion>=2 ? event.page : event.page===undefined ? [0,1][originalPage++] : [0,null,1][event.page];
      return page==null?[]:[paperGuidePage(s,event.week??s.week,page,advice)];
    };
    if(active){
      const revised=refresh(open)[0];
      if(reply && revised){
        p.choice.original=revised;
        p.choice.text=revised.reply ?? Campus.replyLine(s,revised,revised.choices[0]);
      } else p.choice=revised;
    }
    p.postQueue=p.postQueue.flatMap(refresh);
    if(active && !p.choice){
      delete p.choice;
      showRemaining(s);
    }
  }
  // If the old figure combination or journal is no longer eligible, give back
  // the first unspent week. Any completed first-week events stay on the calendar.
  function checkSavedManuscript(s) {
    const p=s.pending;
    if(!p || s.phase!=='action' || p.figureRules===6 || (p.id!=='r:paper' && !p.id.startsWith('r:submit:')))return false;
    const command=Research.options(s,p.start).find(o=>o.id===p.id);
    let reason=command?.disabled || '';
    if(!reason && p.id==='r:paper'){
      const keys=Research.committedPaperFigures(s.research,p.paperFigures);
      reason=Research.paperPreview(s,keys).reason;
    }
    p.figureRules=6;
    if(!reason)return false;
    const title='先生と原稿を見直す';
    const lines=[reason,'今週の行動を選び直せます。'];
    s.history.push({week:s.week,title,lines});
    s.pending=null;
    s.receipt={kind:'main',group:'research',id:'paper-check',title,week:s.week,weeks:1,
      actor:'prof',lines,changes:[],nextLabel:'今週の行動へ'};
    s.phase='receipt';
    return true;
  }
  // Older versions allowed these analyses before the individual figures existed.
  function restoreAnalysis(s){
    const p=s.pending;
    const pair=p?.id?.startsWith('r:pair:'), knight=p?.id?.startsWith('r:knight:'), rate=p?.id?.startsWith('r:t1rate:');
    if(!pair && !knight && !rate)return false;
    const c=p.choice, returningToLab=c?.type==='subReply' && c.original?.type==='divert' && c.answerId==='stay';
    if(s.phase!=='action' && !(s.phase==='resolving' && (c?.type==='divert' || returningToLab)))return false;
    const command=pair?Research.comparisonCommand(s,p.id,p.start,p.researchStyle):Research.options(s,p.start).find(o=>o.id===p.id);
    if(command && !command.disabled)return false;
    const title=pair?'比較する測定を確認':knight?'解析するスペクトルを確認':'フィットする回復曲線を確認';
    const lines=[command?.disabled || '解析する測定を選び直そう。','今週の行動を選び直せます。'];
    s.pending=null;
    s.receipt={kind:'main',group:'research',id:pair?'comparison-check':knight?'knight-check':'t1-check',title,week:s.week,weeks:1,
      actor:'self',lines,changes:[],nextLabel:'今週の行動へ'};
    s.phase='receipt';
    return true;
  }
  // B4 and the graduate labs share one spring. A separate draw keeps the
  // conversation from changing admissions, experiments or publication rolls.
  function springGrant(s,week){
    const date=monthWeek(week%52),flags=s.flags;
    if(![3,4].includes(date.month)||week===0||week%52===51||
        week-(flags.labGrantWeek??-52)<42)return;
    const rng={seed:Math.imul((s.cohortSeed??s.seed)^0x544132,0x45d9f3b)^Math.imul(week+1,0x9e3779b9)};
    if(roll(rng)>=.115)return;
    const lines=[
      ['今日、先生なんか機嫌良さそうやな。','大型研究費が採択されたらしいで。締切の前、何回も申請書を書き直してはったもんな。','先生も大変なんやな……。'],
      ['先生、さっきから装置のカタログ広げて、うれしそうやな。','大型研究費が通ったんやって。ずっと欲しかった装置、やっと買えるらしいで。','あの申請書、こんなところで自分の実験につながってるんやな。'],
      ['今日、先生が一人ずつに「ありがとう」って。何かあったん？','みんなの予備実験の図を載せた申請書、採択されたんやって。大型の研究費やで。','あの図、役に立ったんや。先生、ずっと結果を待ってはったんやろな。']
    ];
    const i=flags.labGrantCount||0;
    flags.labGrantWeek=week;flags.labGrantCount=i+1;
    return lines[i%lines.length];
  }
  // Short conversations, saved with the action that prompted them. Never
  // advance the experiment RNG or displace an earned or scheduled event.
  function labConversation(s,rawBefore){
    const p=s.pending,f=s.flags,w=s.week,r=s.research;
    if(!['labEarly','research'].includes(p.group)||p.diverted||p.strain||p.weeks!==1||
       busyWeek(s)||thesisOccasion(s)||publicationDue(s))return;
    const seniors=Campus.present(s).filter(m=>/^[MD]/.test(m.year)&&(!p.participants||p.participants.includes(m.id)));
    const partner=p.postQueue.find(e=>e.helper)?.actor||p.researchPartner||p.actor;
    const senior=p.id==='campus:teacherLab'?Campus.roster.find(m=>m.id===p.actor):
      seniors.find(m=>m.id===partner)||seniors[0];
    if(!senior)return;
    function say(key,title,place,lines){
      const beats=lines.map((text,i)=>({type:'researchBeat',key,week:w,title,place,text,
        actor:i%2?senior.id:'self',partner:i%2?'self':senior.id,
        pose:i===0?'normal':i===1?'focus':'joy',choices:[{id:'continue',label:'次へ'}]}));
      f[key]=true;
      f.b4LabStoryWeek=w;
      // Let the player see the signal itself before naming its file.
      const before=p.postQueue.findIndex(e=>e.type!=='researchBeat');
      p.postQueue.splice(before<0?p.postQueue.length:before,0,...beats);
    }
    if(w>=WeekEvents.weeks.theme&&r.raw.length>rawBefore&&!f.b4FileName){
      const item=r.raw.at(-1);
      const method=item.nmrMode==='t1'?'T1':item.nmrMode?'spec':'R';
      const sample=Research.sampleLabel(r,item.sample)?item.sample+'_':'';
      const name=String(item.id).padStart(2,'0')+'_'+sample+Research.fieldOf(item)+'T_'+method+'.dat';
      return say('b4FileName','データに名前をつける','lab',[
        'よし、保存しよう。ファイル名は……「成功.dat」っと。',
        '次も成功したらどうするん？　「'+name+'」なら、最初の数字でノートの測定番号と照らし合わせられるよ。',
        'ファイル名にもこだわりがあるんやな。……危うく次は「成功2.dat」にするところやった。'
      ]);
    }
    if(p.sideScene||p.postQueue.length||w-(f.b4LabStoryWeek??-4)<4||
       !/^(?:campus:(?:visit|help|circle|lounge|seminar)|r:(?:single|pair|prep|slides|literature))(?::|$)/.test(p.id)||
       pendingFixed(s).length)return;
    const chance=roll({seed:Math.imul((s.cohortSeed??s.seed)^0x714b,0x45d9f3b)^Math.imul(w+1,0x9e3779b9)});
    if(!f.b4Logbook&&chance<.46)return say('b4Logbook','先輩の実験ノート','room',[
      '先輩、このデータ、ファイル名は「降温」ですけど、ノートには「昇温」って……。',
      '時刻順に見ると、2 K、3 K、4 K。あっ、上がってる！　ファイル名だけ前のままや。名前の間違い、ノートに追記しとこ。',
      'ノート、ちゃんと取っとくの大事やな。温度順に並べたグラフだけ見てたら、気づかへんかった。'
    ]);
    if(chance>(f.b4Logbook ? .30 : .68))return;
    const lab=/^(?:campus:(?:visit|help)|r:prep)/.test(p.id);
    if(lab&&!f.b4Screws)return say('b4Screws','ねじ箱の仕切り','lab',[
      '先輩、このねじ、見た目は同じなのに途中で引っかかるんです。',
      'そこで止めて正解。ミリねじにインチねじが混じってる。二本並べて、ねじ山をかみ合わせてみて。',
      'ほんまや、少しずつずれてく！　だから箱まで分けてあるんですね。'
    ]);
    if(!f.b4Chalk&&(f.b4Print||w%2===0))return say('b4Chalk','黒板のすみっこ','room',[
      'ここ、「消さないで」って囲ってあるんですけど、誰の式か知りません？',
      '……あっ、これ先月の勉強会で書いたやつや。「消していいよ」って書くの、忘れてたわ。'
    ]);
    if(!f.b4Print)return say('b4Print','コピー機の前で','room',[
      '先輩、この図、二本の線のうちどっちが試料Aでしたっけ？',
      '赤いほうが……あっ、白黒で刷ったら両方とも同じ灰色や。片方を破線にしよか。'
    ]);
  }
  function queueAfterAction(s){
    const p=s.pending;
    // Keep an earned confession or a requested date even on an eventful week.
    // Milestones, advice already earned and scheduled events are independent.
    const date=p.id.startsWith('campus:meet:')||Campus.classmateConfession(s,p.id);
    if(p.id!=='defense:slides' && !p.diverted && (date || (!busyWeek(s) && !p.sideScene && !p.postQueue.length))){
      const event=Campus.event(s,p.id,p.group);
      if(event)p.postQueue.push({...event,type:'campus',week:s.week});
      else if(['labEarly','research'].includes(p.group)&&p.weeks===1&&
        p.id!=='campus:lecture'&&!p.id.startsWith('r:submit')&&!p.strain){
        const peer=Campus.present(s).find(a=>/^[MD]/.test(a.year));
        const scene=peer&&springGrant(s,s.week);
        if(scene)scene.forEach((text,i)=>p.postQueue.push({type:'researchBeat',title:'先生の笑顔のわけ',
          week:s.week,actor:i===1?peer.id:'self',partner:i===1?'self':peer.id,
          place:'room',pose:i===1?'joy':'normal',text,choices:[{id:'continue',label:'次へ'}]}));
      }
    }
  }
  // A visit spends one main action. Roll for a possible side story only
  // after the last transaction, using the cash that actually remains.
  function checkout(s){
    const p=s.pending;
    if(s.phase!=='shopping'||p?.group!=='shop'||!p.purchases)return false;
    queueAfterAction(s);
    showRemaining(s);
    return true;
  }
  function advance(s){
    const p=s.pending;
    if(s.phase!=='action'||!p)return false;
    if(restoreAnalysis(s) || checkSavedManuscript(s))return true;
    if(p.weeks>1&&p.step===0){
      // If a deadline falls mid-command, finish the first week's obligations before the
      // second week can produce a manuscript. The same command stays reserved throughout.
      const firstWeekEvents=pendingFixed(s);
      // Read together between the outline and the final assessment. The normal
      // subevent receipt records the gain once, even across a save and reload.
      if(p.id==='r:paper'){
        p.acceptingSub=true;
        offerPaperAdvice(s);
        delete p.acceptingSub;
      }
      const mail=s.research.submission;
      const replyDue=mail?.report && !mail.notified && s.week>=mail.week+mail.report.delay;
      if(firstWeekEvents.length || p.postQueue.length || replyDue || publicationDue(s)){
        const lines=[p.id==='r:paper' && s.research.paper?'原稿を読み返し、図の順番と書き直したい箇所に印をつけた。':
          '測定ノートを見返して、どの順番で図を見せるか決めた。'];
        record(p,lines);
        makeReceipt(s,'main',{progress:true,lines});return true;
      }
      closeWeek(s);p.fixedQueue=null;
    }
    const before=snapshot(s),rawBefore=s.research.raw.length;
    const previousAdvice=p.group==='study'?WeekEvents.examAdvice(s):'';
    const previousReading=p.id==='r:literature' ? (s.research.figureReadingTier ?? Number(s.research.reading>=3)) : undefined;
    const previousLevels=s.research.graphs.map(graph=>graph.level);
    const editsBefore=s.research.edits,returnedBefore=s.research.paperReturned;
    p.acceptingSub=true;
    const forced=p.id==='defense:slides';
    const result=forced?WeekEvents.prepareRetry(s):p.diverted?Campus.resolve(s,'divert'):
      p.id.startsWith('r:')?Research.run(s,p.id,p.start,p.paperFigures,p.researchStyle):Campus.run(s,p.id);
    const paperCompleted=p.id==='r:paper' && (s.research.edits>editsBefore || (s.research.paperReturned && !returnedBefore));
    delete p.acceptingSub;
    const lines=[].concat(result||[]).filter(Boolean);
    const idea=globalThis.LabIdeas?.threshold(s,undefined,before.stats.read);
    if(idea)lines.push('ひらめき！　'+idea);
    if(Seasonal.isExamStudy(s,p.id)){
      const motivation=Seasonal.studyMotivation(s);
      if(motivation){
        delete s.flags.lorentzMotivated;
        lines.push(p.id==='campus:lecture'?'ローレンツ祭で見た実験、今日の講義の式で説明できるんだ！':'ローレンツ祭で見た実験を思い出した。あれ、いつか自分でもやってみたいな。よし、もう一問！',add(s,'study',motivation));
      }
      const peer=studyPartner(s.week);
      const advice=WeekEvents.examAdvice(s);
      if(peer && advice && advice!==previousAdvice)lines.push(peer.name+'「'+advice+'」');
    }
    // Keep the first meeting and the manager's reward. Put a repeat
    // conversation in the shift summary when the week is already full.
    if(p.group==='work' && (p.postQueue.length>1 || p.sideScene || busyWeek(s))){
      p.postQueue=p.postQueue.filter(e=>{
        const answer=e.choices?.[0]?.id;
        const regular=answer?.startsWith('campus:event:workMeet:') && Campus.hasMet(s,e.actor);
        const payday=(busyWeek(s) || p.sideScene) && /^campus:event:job(?:Bonus|Perk|Both):/.test(answer);
        if(!regular && !payday)return true;
        if(payday)lines.push((Campus.managers.find(m=>m.id===e.actor)?.name||'店長')+'「'+e.text+'」');
        lines.push(...Campus.resolve(s,answer));return false;
      });
    }
    record(p,lines);
    if(p.group==='shop'){
      // The cashier also shows the receipt. Save the charged purchase with
      // its question so returning to the game never charges for it twice.
      const item=Campus.items.find(x=>'campus:buy:'+x.id===p.id);
      const store=Campus.stores.find(x=>x.id===p.store&&Campus.stockedAt(x.id,item)) ||
                  Campus.stores.find(x=>Campus.stockedAt(x.id,item));
      p.store=store.id;
      p.purchases=(p.purchases||0)+1;
      if(p.purchases>1)p.title='買い物（'+p.purchases+'点）';
      p.choice={type:'shopMore',kind:'main',id:p.id,applied:true,week:s.week,title:'買い物',
        actor:store.id==='bookstore'?'bookManager':'generalManager',place:store.place,pose:'joy',
        text:'他にも買うかい？',lines:[...lines,'残りの所持金は'+s.money.toLocaleString('ja-JP')+'円。'],
        changes:changes(before,s),choices:[{id:'yes',label:'はい'},{id:'no',label:'いいえ'}]};
      s.phase='resolving';
      return true;
    }
    queueAfterAction(s);
    const graphs=s.research.graphs;
    const figureIndices=graphs.slice(previousLevels.length).map((_,offset)=>previousLevels.length+offset);
    if(paperCompleted)s.flags.paperGuideShown=true;
    if(figureIndices.length || (p.group==='research' && !forced && !p.diverted && p.id!=='r:paper'))queuePaperGuide(s);
    if(p.group==='research' && !p.diverted && !forced){
      queueFindings(s,rawBefore,figureIndices);
      const followup=WeekEvents.planFollowup(s);
      if(followup)p.postQueue.push(followup);
    }
    if(!previousLevels.length && figureIndices.length)queueFirstFigure(s);
    queueInsights(s,before,previousReading);
    labConversation(s,rawBefore);
    // The campus cat can wait. Leave priority with a senior's conversation,
    // field work, scheduled presentations and earned research discoveries.
    if(s.week>=5&&!s.flags.campusCat&&['labEarly','research'].includes(p.group)&&!p.diverted&&
        !p.sideScene&&!p.postQueue.length&&!p.strain&&p.weeks===1&&!busyWeek(s)&&!pendingFixed(s).length&&
        !thesisOccasion(s)&&!publicationDue(s)&&p.id!=='campus:lecture'&&!p.id.startsWith('r:submit')){
      const peer=Campus.present(s).find(a=>/^[MD]/.test(a.year));
      if(peer)p.postQueue.push({type:'campus',week:s.week,key:'campusCat',pet:'schro',actor:peer.id,place:'courtyard',location:'大学構内・中庭',title:'中庭のシュレ',
        text:'あ、シュレや。いつも構内を歩いてる三毛猫。うちではシュレって呼んでるけど、別の研究室では違う名前で呼ばれてるらしいよ。',
        reply:'シュレ。……あ、こっち向いた！　しっぽの先だけ黒いんやね。',
        choices:[{id:'campus:event:catHello',label:'しゃがんで、シュレに声をかける'}]});
    }
    // Leave priority with fixed dates, discoveries and the campus cat.
    // In autumn a short exchange can follow one routine lab conversation.
    const brief=p.postQueue.length===1&&p.postQueue[0].type==='campus'&&
      !p.postQueue[0].opening&&!p.postQueue[0].pet&&p.postQueue[0].actor!=='azusa';
    if(['study','labEarly','research'].includes(p.group)&&!p.diverted&&!p.sideScene&&
        !p.strain&&p.weeks===1&&(!p.postQueue.length||brief&&s.week>=30)&&!p.afterTalkGuide&&
        !busyWeek(s)&&!thesisOccasion(s)&&!publicationDue(s)&&!pendingFixed(s).length)
      globalThis.LabFaculty?.b4(s);
    const upgradedFigures=previousLevels.flatMap((previous,index)=>graphs[index].level>previous?[{index,previous}]:[]);
    const resultChanges=changes(before,s);
    if(previousReading!==undefined && upgradedFigures.length){
      const tier=Research.readingTier(s.research);
      if(tier>previousReading)resultChanges.unshift(figureBonusChange(previousReading,tier));
    }
    const paperReturned=paperCompleted && s.research.paperReturned;
    makeReceipt(s,'main',{paperCompleted,paperReturned,upgradedFigures,figureIndices,figureIndex:figureIndices[0]??null,actor:paperCompleted?'prof':p.actor,week:p.progressWeek??p.start,weeks:p.progressWeek?1:p.weeks,
      lines,changes:resultChanges,rawId:s.research.raw.length>rawBefore?s.research.raw.length:0});
    return true;
  }
  // Count choices, not calendar pages. An uninterrupted two-week manuscript
  // only counts once. An automatic retake and free item use aren't choices.
  function strainAfter(s,group,id){
    if(s.energy>10 || group==='rest' || id==='campus:lounge')return 0;
    return Math.min(3,(s.flags.strain||0)+1);
  }
  const breakWeeks=12;
  function recoveryScene(s,key,title,actor,text,label,extra={}){
    const place=actor==='prof'?'room':actor==='counselor'?'classroom':'home';
    const location=place==='room'?'研究室・先生の部屋':place==='classroom'?'学生相談室':'自宅';
    s.pending.choice={type:'recovery',key,week:s.week,title,actor,text,place,location,
      pose:actor==='self'?'worry':'normal',choices:[{id:'continue',label}],...extra};
    s.phase='resolving';
  }
  function checkStrain(s){
    const p=s.pending;
    if(p.strain===undefined || p.step+1<p.weeks)return false;
    const count=p.diverted?0:p.strain;
    delete p.strain;
    s.flags.strain=count;
    if(!count)return false;
    if(count<3){
      if(s.week===WeekEvents.weeks.graduation || s.energy>10){s.flags.strain=0;return false;}
      recoveryScene(s,'tired','帰り道で','self',count===1?
        'あれ、いつもの道やのに足が重い。ちょっと体がやばいかも……。':
        '今週も無理しちゃったな……。もう頭が回らない。そろそろ休んだ方がいい。',
        '次へ',{place:'river',location:'鴨川のほとり'});
    }else{
      const before=snapshot(s);
      s.flags.strain=0;
      s.energy=0;
      for(const key of Object.keys(names))add(s,key,-Math.ceil(s.stats[key]*.3));
      const last=s.week===WeekEvents.weeks.graduation;
      recoveryScene(s,'exhausted','何も手につかない','self',
        'ノートを開いても、同じ行ばかり読んでる。好きだったことも、今は何もしたくない……。誰かに話してみよう。',
        last?'先生に会いに行く':'翌週、学生相談室へ',{changes:changes(before,s)});
    }
    return true;
  }
  function yearEndMeeting(s){
    s.flags.recoveryEnding=true;
    s.flags.graduated=false;
    recoveryScene(s,'yearEndMeeting','先生とふたりで','prof',
      '顔を見せに来てくれてありがとう。今すぐに答えを出さなくても大丈夫ですよ。将来のことは、ゆっくり一緒に考えましょう。','先生に返事をする');
  }
  function recoveryNext(s,c){
    const p=s.pending, last=WeekEvents.weeks.graduation;
    record(p,[c.text,...(c.changes||[]).map(v=>v.label+' '+(v.delta>0?'＋':'')+v.delta)],c.title);
    switch(c.key){
      case 'tired':showRemaining(s);break;
      case 'exhausted': {
        s.history.push({week:p.start,title:p.title,lines:p.lines.slice()});
        if(s.week<last)closeWeek(s);
        s.pending={timeline:2,id:'home-break',group:'rest',start:s.week,weeks:0,step:0,
          title:'ひと休み',actor:'self',lines:[],fixedQueue:[],postQueue:[]};
        if(p.start+p.weeks-1>=last){yearEndMeeting(s);break;}
        recoveryScene(s,'consult','学生相談室へ','self',
          'ここ何週間か、休まずに頑張ったら何とかなるって思ってて……。今は朝、布団から出るのもしんどいんです。',
          '話を聞いてもらう',{partner:'counselor',place:'classroom',location:'学生相談室'});
        break;
      }
      case 'consult':
        recoveryScene(s,'counsel','ひと息つく時間','counselor',
          '話してくれてありがとう。しばらくは、ゆっくり休んだ方がいいですね。大学のことは先生にも相談して、ご実家で過ごしてみませんか？',
          s.week===last?'いったん実家へ帰る':'実家で12週間休む');
        break;
      case 'counsel': {
        const from=s.week, until=Math.min(from+breakWeeks,last);
        // Skip appointments, not time. No grades, gifts, talks or deadlines
        // can be earned during the break, while the cohort keeps progressing.
        while(s.week<until)closeWeek(s);
        p.weeks=s.week-from;
        const w=WeekEvents.weeks;
        if(from<=w.entrance && s.week>w.entrance && !s.route)s.flags.missedSummerExam=true;
        if(from<=w.conference && s.week>w.conference && s.flags.conference)s.flags.missedConference=true;
        if((from<=w.thesis && s.week>w.thesis) || (s.flags.defenseRetry && s.week>w.retake)){
          s.flags.defenseAbsent=true;
          delete s.flags.defenseRetry;
        }
        const ending=from+breakWeeks>last;
        const before=snapshot(s);
        if(!ending)s.energy=100;
        const text=from===last?'実家に着いたところで、先生から「年度末に一度お話ししませんか」って連絡が来た。少しだけ、顔を出してみよう。':
          ending?'実家で休んでいるうちに、もう年度末だ。先生から「少しお話ししませんか」って連絡が来た。会いに行ってみよう。':
          '実家に戻って12週間。よく寝て、ご飯を食べて、散歩して。久しぶりに、研究室のみんなに会いたくなった。';
        recoveryScene(s,'homecoming',ending?'年度末の便り':'12週間ぶりの朝','self',text,
          ending?'先生に会いに行く':'大学に戻る',{ending,location:'実家',pose:'rest',changes:changes(before,s)});
        break;
      }
      case 'homecoming': {
        if(c.ending){yearEndMeeting(s);break;}
        const w=WeekEvents.weeks;
        const next=WeekEvents.nextExam(s);
        const missed=[w.entrance,w.fallExam,w.winterExam].some(week=>week>=p.start && week<s.week);
        let text='おかえり。まずは、今のペースでできそうなことから始めましょう。';
        if(s.flags.defenseAbsent)text+='発表のことは私から教室に伝えておきました。卒論のことも一緒に考えましょう。';
        else if(!s.route && missed && next)text+='次の院試は'+date(next.week)+'です。受けるかどうか、相談しましょう。';
        else if(s.week>=w.theme&&!s.themeChosen)text+='卒研のテーマを一緒に決めましょうか。';
        recoveryScene(s,'welcomeBack','研究室に戻って','prof',text,s.week>=w.theme&&!s.themeChosen?'テーマの相談へ':'今週の行動へ');
        break;
      }
      case 'yearEndMeeting':
        recoveryScene(s,'takeTime','これからのこと','self',
          'ありがとうございます。今はもう少し休んで、また先生に話を聞いてもらいに来ます。','一年の記録へ',
          {place:'room',location:'研究室・先生の部屋',partner:'prof',pose:'normal'});
        break;
      case 'takeTime':
      case 'welcomeBack':
        s.history.push({week:p.start,title:p.weeks?'実家での休養':'先生との面談',lines:p.lines.slice()});
        s.pending=null;
        if(c.key==='takeTime'){s.week=52;s.phase='end';}
        else returnToCalendar(s);
        break;
    }
  }
  function returnToCalendar(s){
    if(s.week>=52){
      s.flags.graduated=Boolean(s.flags.delivered && !s.flags.recoveryEnding);
      if(s.flags.graduated&&s.route)s.flags.firstNotebook=WeekEvents.firstNotebook(s);
      s.phase='end';
    }
    else if(s.week===WeekEvents.weeks.retake && s.flags.defenseRetry){
      s.pending={timeline:2,group:'research',id:'defense:slides',originalId:'defense:slides',actor:'prof',start:s.week,weeks:1,step:0,
        title:'卒論再発表のスライド作成',lines:[],postQueue:[],fixedQueue:null};
      s.phase='action';
    } else s.phase=s.week>=27&&!s.themeChosen?'theme':'week';
  }
  function presentFixed(s,event,beats) {
    const p=s.pending;
    s.phase='resolving';
    if(beats.length){
      const [beat,...remaining]=beats;
      p.choice={type:'fixedBeat',title:event.key==='exam'?'大学院入試':event.title,week:event.week,
        actor:'self',choices:[{id:'continue',label:'次へ'}],...beat,event,remaining};
      return;
    }
    if(event.choices.length===1 && !['defenseFigure','slideFigure'].includes(event.key)){
      const before=snapshot(s);
      event.lines=WeekEvents.apply(s,event,event.choices[0].id);
      event.changes=changes(before,s);event.applied=true;
      queueInsights(s,before);
      record(p,event.lines,event.title);
    }
    p.choice=event;
  }
  function queuePublication(s){
    const sub=s.research.submission,queue=s.pending.postQueue;
    const selected=MPaper.selectEditorsChoice(s,sub);
    sub.cakeCelebrated=true;
    const scene={type:'researchBeat',week:s.week,place:'room',pose:'joy',
      choices:[{id:'continue',label:'次へ'}]};
    if(selected){
      queue.push({...scene,title:'Editors’ Choice',actor:'prof',listenerPose:'joy',
        text:'卒研の論文が出たよ。ほら、Editors’ Choice って書いてあるやろ？　編集部のおすすめに選ばれたんよ。おめでとう！'},
        {...scene,title:'初めての筆頭論文',actor:'self',partner:'prof',
          text:'えっ、これ、自分の論文ですか？　……ほんまや！　やった、みんなにも見せてきます！'});
    }
    queue.push({...scene,key:'paperCake',cake:true,title:'論文ケーキ',actor:'self',partner:'rin',
      text:'初めての筆頭論文が'+sub.journal+'に載りました！　'+(s.money<500?'みんなが足りない分を出してくれたおかげで、こんな大きなケーキを買えました！':'みんなで食べようと思って、ケーキを買ってきました。')},
      {...scene,key:'shareCake',cake:true,title:'みんなでお祝い',actor:'rin',
        text:selected?'初めての論文で選ばれたんや！　すごいなあ。ケーキと一緒に、画面のそのマークも写真に入れよ！':'おめでとう！　あ、まだ切らんといて。論文とケーキ、並べて写真撮ろ！'});
    const who=s.flags.partner;
    if(Campus.partnerOf(s)){
      const text={
        rin:'さっきはみんなでお祝いしたけど、これはうちから。二枚のクッキーを合わせたら、ほら、ハートになんねん。',
        ito:'初めての論文、掲載おめでとう！　このクッキーの本、開いてみて。著者のところ、きみの名前にしといたんよ。',
        yu:'掲載おめでとう！　今日のクッキーは特別だよ。お店で焼く前に、最初の一枚にきみの名前を入れてみたんだ。',
        shiori:'論文、載ったんだね。おめでとう！　ほら、流れ星のクッキー。ひとつ願いがかなったから、次のお願いを考えようよ。',
        gaku:'掲載おめでとう！　このクッキー、包み紙の裏に今日の日付を書いておいたよ。初めての論文が出た日、覚えておきたいから。'
      }[who];
      queue.push({...scene,key:'paperGift',title:'恋人からのお祝い',actor:who,place:who==='gaku'?'river':'cafe',text});
    }
    const printed=MPaper.copyMenu?.(s,sub);
    if(printed)queue.push({...scene,...printed,key:'printedCopy',actor:'self'});
    sub.readerQuestion=MPaper.readerQuestion(sub.journal,s.research.topic==='nmr'?'nmr':'resist');
    if(sub.readerQuestion)queue.push({...scene,title:'掲載論文への問い合わせ',actor:'self',
      text:sub.journal+'に載った卒研の論文を読んだ人から、メールが届いた。\n「'+sub.readerQuestion+'」'});
  }
  // Apply each reward only when its scene leaves the queue. A saved dialogue
  // already carries its changes, including a gift waiting for the next week.
  function publicationChanges(s,event){
    const before=snapshot(s);
    if(event.key==='paperCake')s.money=Math.max(0,s.money-500);
    if(event.key==='shareCake'){
      energy(s,20);
      for(const person of Campus.roster)if(person.id!=='nagi')Campus.bond(s,person.id,2);
    }
    if(event.key==='paperGift')event.lines=[Campus.gift(s,'christmas-cookie-'+event.actor)];
    event.changes=changes(before,s);
    for(const c of event.changes)if(c.key.startsWith('bond:'))c.cakeBond=true;
  }
  function showRemaining(s){
    const p=s.pending;
    if(p.postQueue.length){
      const event=p.postQueue.shift();
      if(['paperCake','shareCake','paperGift'].includes(event.key))publicationChanges(s,event);
      p.choice=event.opening ? {type:'campusOpening',key:event.key,week:event.week,title:event.title,
        actor:'self',partner:event.actor,attendees:event.attendees,place:event.place,location:event.location,
        text:event.opening,event,choices:[{id:'continue',label:event.openingLabel||'次へ'}]} : event;
      s.phase='resolving';return;
    }
    if(globalThis.MPaper?.b4Notice && s.research.submission){
      const notice=MPaper.b4Notice(s);
      if(notice){
        p.choice={type:'researchBeat',week:s.week,title:'編集部からのメール',actor:'prof',place:'room',text:notice,
          choices:[{id:'continue',label:'研究ノートに記録'}]};
        s.phase='resolving';return;
      }
      if(publicationDue(s)){
        queuePublication(s);
        return showRemaining(s);
      }
    }
    const fixed=pendingFixed(s);
    while(fixed.length){
      const event=WeekEvents.refresh(s,fixed.shift());
      if(!event)continue;
      presentFixed(s,event,WeekEvents.leadIn(s,event));return;
    }
    if(p.afterTalkGuide){
      delete p.afterTalkGuide;
      // On the conference date the last week cannot fit another lab tutorial.
      if(s.week===WeekEvents.weeks.conference){
        addPaperGuidePages(s);
        showRemaining(s);return;
      }
      p.choice={type:'paperGuideTiming',key:'paperGuideTiming',week:s.week,title:'先生から論文の話',
        actor:'prof',place:'room',location:'研究室・原稿相談',
        text:'図が3枚そろったね。論文にするならどうまとめるか、今、少し話そうか？　次に研究室に来たときでもいいよ。',
        choices:[{id:'later',label:'次に研究室で聞く'},{id:'now',label:'今、先生に聞く'}]};
      s.phase='resolving';return;
    }
    if(checkStrain(s))return;
    // Older saves awaiting a scheduled decision already advanced the calendar.
    if(p.closedWeek)delete p.closedWeek;
    else closeWeek(s);
    if(p.step<p.weeks){
      p.progressWeek=s.week;p.fixedQueue=null;s.phase='action';return;
    }
    s.history.push({week:p.start,title:p.title,lines:p.lines.slice()});
    s.pending=null;returnToCalendar(s);
  }
  function choose(s,id){
    const p=s.pending, current=p?.choice;
    if(s.phase!=='resolving'||!current)return false;
    const selected=current.choices.find(choice=>choice.id===id);
    if(!selected)return false;
    if(current.type==='shopMore'){
      delete p.choice;
      s.phase='shopping';
      return id==='yes'||checkout(s);
    }
    if(current.type==='recovery'){recoveryNext(s,current);return true;}
    if(current.type==='campusOpening'){p.choice=current.event;return true;}
    if(current.key==='conferenceRegistration'){
      if(id!=='submit'){
        if(!current.selectedTitleId)current.choices.unshift({id:'submit',label:current.submitLabel});
        current.selectedTitleId=id;
        return true;
      }
      if(!current.choices.some(choice=>choice.id!=='submit' && choice.id===current.selectedTitleId))return false;
    }
    if(['campus','divert','paperGuide'].includes(current.type)){
      p.choice={type:'subReply',week:current.week??s.week,title:current.title,
        actor:'self',text:current.reply ?? Campus.replyLine(s,current,selected),original:current,answerId:id,
        choices:[{id:'continue',label:'次へ'}]};
      return true;
    }
    const reply=current.type==='subReply' || current.type==='mentorAnswer';
    const c=reply?current.original:current;
    if(reply)id=current.answerId;
    if(current.type==='subReply' && c.helper && c.key!=='paperAdvice'){
      const text=c.helper.key==='analysis'?Research.mentorHint(s.research.graphs[c.figure?.index]) :
        c.helper.key==='exp'?'試料の番号と装置の設定、ノートと見比べてみて。前の人の設定が残ってることもあるからね。' :
        c.helper.key==='talk'?'この図で何を確かめたかったのか、最初にひと言添えてみて。それから軸と凡例を説明すると伝わるよ。':null;
      if(text){
        p.choice={...current,type:'mentorAnswer',actor:c.actor,pose:'focus',place:c.place,figure:c.figure,text};
        return true;
      }
    }
    delete p.choice;
    if(c.type==='researchBeat'){
      if(c.key==='printedCopy')MPaper.giveCopy(s,s.research.submission,id.split(':')[1],selected.config);
      const speaker=c.actor==='self'?'自分':Campus.actorName(s,c.actor);
      record(p,[speaker+'「'+c.text+'」',...(c.lines||[])]);
      showRemaining(s);return true;
    }
    if(c.type==='firstFigure'){
      record(p,['自分「'+c.text+'」']);
      showRemaining(s);return true;
    }
    if(c.type==='paperGuideTiming'){
      record(p,[c.text,id==='now'?'自分「今、お願いします。」':'自分「次に研究室に来たときにお願いします。」'],c.title);
      // Leaving the guide unseen lets the normal lab-only trigger pick it up.
      if(id==='now')addPaperGuidePages(s);
      showRemaining(s);return true;
    }
    if(c.type==='paperGuide'){
      record(p,[c.text],c.title);
      showRemaining(s);return true;
    }
    if(c.type==='talkQuestion'){
      const next=WeekEvents.answerTalk(c,selected);
      record(p,[c.text,selected.label],c.title);
      presentFixed(s,c.event,next);
      return true;
    }
    if(c.type==='fixedBeat'){presentFixed(s,c.event,c.remaining);return true;}
    if(c.type==='divert'){
      if(id==='join'){
        p.id='campus:divert';p.title='先輩たちと遊ぶ';p.diverted=true;p.actor=c.actor;
        delete p.researchStyle;delete p.researchPartner;
      }
      s.phase='action';return true;
    }
    if(c.applied){showRemaining(s);return true;}
    const before=snapshot(s);
    const result=c.type==='fixed'?WeekEvents.apply(s,c,id):c.coaching?Research.acceptAdvice(s,c,id):c.helper?applyHelp(s,c.helper):Campus.resolve(s,id);
    const lines=[].concat(result||[]).filter(Boolean);
    record(p,lines,c.title);
    queueInsights(s,before);
    if(c.key==='invite' && id==='yes'){
      p.choice=WeekEvents.conferenceRegistration(s,c.week);
      return true;
    }
    if(c.key==='defenseFigure' || c.key==='slideFigure'){
      // Build the talk and its question from the slide the player just selected.
      p.fixedQueue.unshift({key:c.talk || 'presentation',week:c.week});
      showRemaining(s);
      return true;
    }
    const actor=(c.key==='rec'||c.key==='season-moonview')?id:c.actor;
    const title=c.key==='conferenceRegistration'?'日本物理学会・申込完了':c.title;
    if(c.beforeAction)p.resumeAction=true;
    makeReceipt(s,c.type==='fixed'?'fixed':'sub',{week:c.week,title,event:c,actor,answerId:id,lines,changes:changes(before,s)});
    return true;
  }
  function next(s){
    if(s.phase==='theme-result'){s.phase='theme-reaction';return true;}
    if(s.phase==='theme-reaction' || s.phase==='theme-decided'){s.phase='week';return true;}
    if(s.phase!=='receipt')return false;
    // A batch has one roll, one cost, and one saved cursor. Moving to the
    // next graph must not run any side event or advance the calendar.
    const receipt=s.receipt;
    if(receipt?.kind==='main' && receipt.figureIndices?.length>(receipt.figureCursor||0)+1){
      receipt.figureCursor=(receipt.figureCursor||0)+1;
      receipt.figureIndex=receipt.figureIndices[receipt.figureCursor];
      return true;
    }
    s.receipt=null;
    if(s.pending?.resumeAction){
      delete s.pending.resumeAction;
      s.phase='action';
    }else if(s.pending)showRemaining(s);else returnToCalendar(s);
    return true;
  }
  function canHandIn(s){
    return s.phase==='week' && s.week>WeekEvents.weeks.thesis && s.week<=WeekEvents.weeks.graduation &&
      s.research.thesis && !s.flags.delivered;
  }
  function handIn(s){
    if(!canHandIn(s))return false;
    const event=WeekEvents.submission(s,s.week);
    const before=snapshot(s);
    const lines=WeekEvents.apply(s,event,'submit');
    s.history.push({week:s.week,title:'卒業論文の提出',lines});
    s.receipt={kind:'fixed',week:s.week,weeks:1,group:'research',id:'hand-in',title:'卒業論文の提出',
      actor:'prof',event,lines,changes:changes(before,s),nextLabel:'今週の行動へ'};
    s.phase='receipt';
    return true;
  }
  // Earlier versions could queue a joint seminar or a tardiness call during a break.
  const savedSeminar=event=>event?.choices?.some(({id})=>id.startsWith('campus:event:theory')||id==='campus:event:late');
  function restoreRestWeek(s){
    const p=s.pending;
    if(p.group!=='rest')return s;
    // A pending confession from an older save may predate the current intimacy threshold.
    const obsolete=event=>savedSeminar(event) || (event?.choices?.some(({id})=>id.startsWith('campus:event:date:')) && !Campus.canDate(s,event.actor));
    const queued=p.postQueue.some(obsolete);
    if(queued)p.postQueue=p.postQueue.filter(event=>!obsolete(event));
    const open=p.choice?.type==='subReply' ? p.choice.original : p.choice;
    if(s.phase==='resolving'&&obsolete(open)){
      delete p.choice;
      showRemaining(s);
    } else if(queued&&s.phase==='receipt'&&s.receipt){
      s.receipt.nextLabel=nextLabel(s);
    }
    return s;
  }
  const giftText=name=>'「'+name+'」を受け取った。';
  function itemNotice(text,changes){
    return changes.some(c=>c.key?.startsWith('item:') && text===giftText(c.label));
  }
  // Old saves can reopen on a gift or purchase. Match only this scene's
  // receipt to items acquired this week, without applying the event again.
  function restoreItemChanges(s){
    const scene=s.phase==='receipt'?s.receipt:
      s.phase==='resolving' && s.pending?.choice?.applied?s.pending.choice:null;
    if(!Array.isArray(scene?.lines) || !Array.isArray(scene.changes) || scene.changes.some(c=>c.key?.startsWith('item:')))return;
    const counts=itemCounts(s);
    for(const {id,name} of Campus.items){
      if(!counts[id])continue;
      const notices=scene.lines.filter(line=>line===giftText(name) ||
        (scene.id==='campus:buy:'+id && typeof line==='string' && line.startsWith(name+'を') && line.endsWith('で購入した。'))).length;
      if(!notices)continue;
      const fresh=s.items.filter(item=>item.id===id && item.available===scene.week+1).length;
      if(fresh)scene.changes.push({key:'item:'+id,label:name,delta:Math.min(fresh,notices),after:counts[id]});
    }
  }
  // Only unconsumed gifts with a known dating timeline can be upgraded.
  // Keep an open result and its matching log entry in sync on the first load.
  function restorePartnerGifts(s){
    if(!s.flags.partner)return;
    for(const item of s.items){
      const id=Seasonal.legacySweetId(s,item);
      if(!id || id===item.id)continue;
      const before=Campus.items.find(entry=>entry.id===item.id);
      const after=Campus.items.find(entry=>entry.id===id);
      if(!after)continue;
      item.id=id;
      const oldText=giftText(before.name),newText=giftText(after.name);
      for(const entry of [s.pending,s.pending?.choice,s.receipt,...s.history,...(s.dialogueLog?.scenes||[])]){
        if(!entry || (entry.week!==item.available-1 && entry!==s.pending))continue;
        for(const change of entry.changes||[]){
          if(change.key==='item:'+before.id)Object.assign(change,{key:'item:'+id,label:after.name});
        }
        entry.lines?.forEach((line,i)=>{
          if(line===oldText)entry.lines[i]=newText;
          else if(line?.text===oldText)line.text=newText;
        });
      }
    }
  }
  function restore(s){
    if(!s)return s;
    Campus.restoreRosterNames(s);
    s.cohortSeed??=s.seed;
    s.seminarGains??={};
    delete s.peerNotes;
    // Runs that already passed May W2 on the old calendar keep their June bowling date.
    // A saved May W2 result may have built an empty event queue before the update.
    if(s.flags.springRecreationWeek===undefined){
      const may=WeekEvents.weeks.recreationSpring;
      const p=s.pending;
      const dinnerTitle='今日、ごはん行かへん？';
      const mayDinner=s.week===may && (s.flags.partyWeek===may || p?.lines?.includes(dinnerTitle) ||
        [p?.choice,s.receipt?.event,...(p?.postQueue||[])].some(event=>event?.title===dinnerTitle));
      s.flags.springRecreationWeek=s.week>may || mayDinner?9:may;
      if(s.week===may && !mayDinner && p?.timeline===2 && !p.closedWeek && Array.isArray(p.fixedQueue)){
        const bowling=WeekEvents.forWeek(s,may).find(e=>e.key==='rec');
        p.fixedQueue.push(bowling);
        if(s.phase==='receipt' && s.receipt)s.receipt.nextLabel=nextLabel(s);
      }
    }
    WeekEvents.restoreExamScenes(s);
    s.items??=[];
    restorePartnerGifts(s);
    restoreItemChanges(s);
    // Saved B4 practice scenes include both the invitation and its reply.
    const outing=s.pending?.outing;
    if(outing?.scene&&s.pending.id==='campus:meet:'+outing.who+':rehearsal')outing.scene.place='river';
    for(const scene of [s.pending?.choice,s.receipt?.event,...(s.pending?.postQueue||[])]){
      const event=scene?.type==='subReply'?scene.original:scene;
      if(event?.choices?.some(c=>c.id?.startsWith('campus:event:rehearse:')))event.place='river';
    }
    for(const person of Campus.roster)s.bonds[person.id]??=person.id==='prof'?10:0;
    const research=s.research;
    const corrections=Research.syncResistanceFigures(s);
    Research.restoreStoryText(s,firstFigureLine,corrections);
    Research.restoreFigureLevels(research);
    WeekEvents.restoreSlideFigures(s);
    WeekEvents.restoreDefense(s);
    WeekEvents.restoreConference(s);
    if(s.pending?.id==='r:submit' && (s.phase==='action'||s.pending.choice?.type==='divert')){
      s.pending=null;s.phase='week';
    }
    if(s.phase==='end'){s.flags.graduated=Boolean(s.flags.delivered && !s.flags.recoveryEnding);return s;}
    if(s.pending?.choice?.type==='recovery')return s;
    if(restoreAnalysis(s) || checkSavedManuscript(s))return s;
    const p=s.pending;
    // Earlier saves recorded a deferral only in the weekly journal.
    if(s.week>=WeekEvents.weeks.thesis && s.research.thesis && !s.flags.delivered && !s.flags.thesisDeferred){
      const declined='原稿は手元に置いた。次の週にも提出できる。';
      if(p?.lines?.includes(declined) || s.history.some(entry=>entry.lines?.includes(declined)))s.flags.thesisDeferred=true;
    }
    if(!p)return s;
    for(const entry of [p,s.receipt]){
      if(entry?.id==='campus:lecture' && entry.title==='今週の集中講義に出る')entry.title='集中講義に出る';
    }
    // An open wish in an older save may still have a stat hint in its button label.
    if(p.choice?.key==='season-tanabata' && !p.choice.applied){
      for(const choice of p.choice.choices || []){
        const wish=Seasonal.wishText(choice.id);
        if(wish)choice.label=wish;
      }
    }
    // Open recreations in older saves still have the pre-departure room and dialogue.
    for(const scene of [p.choice,s.receipt?.event]){
      if(scene?.key==='rec' && scene.week===WeekEvents.springRecreationWeek(s) && scene.place==='room'){
        const {place,location,text}=WeekEvents.refresh(s,scene);
        Object.assign(scene,{place,location,text});
      }
    }
    if(p.timeline===2){
      restorePaperGuide(s);
      if(!s.pending)return s;
      // A save at the analysis result can predate the tutorial.
      if(s.phase==='receipt' && s.receipt?.kind==='main' && !s.receipt.progress && p.group==='research' && !p.diverted && p.id!=='r:paper' && p.id!=='defense:slides' && !s.flags.paperGuideShown){
        queuePaperGuide(s);
        if(s.flags.paperGuideShown || p.afterTalkGuide)s.receipt.nextLabel=nextLabel(s);
      }
      restoreFirstFigure(s);
      const open=p.choice?.type==='fixedBeat'?p.choice.event:p.choice;
      if(s.phase==='resolving' && open && !open.applied && !open.missingSlides &&
        ['midterm','presentation','defenseFigure','conference'].includes(open.key) && !research.slides){
        const revised=WeekEvents.refresh(s,open);
        if(revised?.missingSlides)presentFixed(s,revised,WeekEvents.leadIn(s,revised));
      }
      // A saved week may already have handed out rewards from an earlier calendar.
      // Add newly introduced occasions without rebuilding previously consumed events.
      // An old save may already have built the July queue. Add the talk
      // once, without rewinding a Tanabata choice that is already on screen.
      if(s.week===WeekEvents.weeks.taPresentation && !p.closedWeek && Array.isArray(p.fixedQueue) &&
        !s.flags.taPresented && !s.flags.taObserved && open?.key!=='taPresentation' &&
        !p.fixedQueue.some(e=>e.key==='taPresentation')){
        p.fixedQueue.unshift({key:'taPresentation',week:s.week});
        if(s.phase==='receipt' && s.receipt)s.receipt.nextLabel=nextLabel(s);
      }
      const fromVersion=p.seasonalVersion??(p.includesSeasonal?1:0);
      if(fromVersion<Seasonal.calendarVersion && !p.closedWeek && Array.isArray(p.fixedQueue)){
        p.seasonalVersion=Seasonal.calendarVersion;
        if(Seasonal.versionAdded(s.week)>fromVersion){
          const seasonal=Seasonal.event(s,s.week);
          p.fixedQueue.push(seasonal);
          if(s.phase==='receipt' && s.receipt)s.receipt.nextLabel=nextLabel(s);
        }
      }
      if(s.flags.thesisDeferred && p.choice?.key==='submitThesis' && p.choice.week<WeekEvents.weeks.graduation){
        delete p.choice;showRemaining(s);
      }
      return s.pending?restoreRestWeek(s):s;
    }
    p.timeline=2;p.originalId=p.id;p.actor=commandActor(s,p.id,p.start);
    p.postQueue=[];p.fixedQueue=null;p.lines=p.lines||[];p.step=p.step||0;
    if(s.phase==='action'){offerDiversion(s);return s;}
    const c=p.choice;
    if(!c)return s;
    if(c.type==='divert'){
      c.week=p.start;c.actor=(Campus.present(s).find(m=>/^[MD]/.test(m.year))||Campus.members[0]).id;
      return s;
    }
    if(c.type==='campus'){
      c.week=p.start;
      if(p.group==='rest'&&savedSeminar(c)){
        delete p.choice;
        makeReceipt(s,'main',{lines:p.lines.slice(),changes:changes(p.before,s)});
      }
      return s;
    }
    // The former engine applied every other scheduled effect for this week before
    // saving a recreation/invitation choice. Preserve those effects and calendar position.
    const week=c.week??s.week-1;
    const active=WeekEvents.forWeek(s,week).find(item=>item.key===c.type);
    p.choice=active||{...c,type:'fixed',key:c.type,week,actor:c.type==='invite'?'prof':'mio'};
    p.fixedQueue=[];p.closedWeek=true;
    return s;
  }
  function topic(s,id){
    if(s.phase!=='theme'||!Research.themes().some(t=>t.id===id))return false;
    const line=Research.chooseTheme(s,id);
    s.themeChosen=true;
    s.phase=id==='own'?'theme-result':'theme-decided';
    s.history.push({week:s.week,title:'研究テーマ決定',lines:[line]});
    return line;
  }
  return {springGrant,levelChange,figureBonusChange,levelText,date,monthWeek,names,roll,int,add,energy,growth,effort,assist,calendar,fresh,groups,options,start,advance,choose,next,checkout,restore,queueSub,topic,canHandIn,handIn,studyPartner,snapshot,changes,itemNotice};
})();

