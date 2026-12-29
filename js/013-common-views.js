
(function (host) {
  'use strict';

  const statOrder = ['study', 'exp', 'analysis', 'read', 'talk'];
  const defaultNames = {study: '学力', exp: '実験力', analysis: '解析力', read: '文献読解力', talk: '発表力'};
  const traceStyles = [
    {color:'#087665', dash:'', marker:'M0 -3.6a3.6 3.6 0 1 1 0 7.2a3.6 3.6 0 1 1 0 -7.2'},
    {color:'#c15032', dash:'9 4', marker:'M-3.4 -3.4h6.8v6.8h-6.8z'},
    {color:'#5260a2', dash:'2 4', marker:'M0 -4.2l4.2 7.2h-8.4z'},
    {color:'#88620f', dash:'11 3 2 3', marker:'M0 -4.3l4.3 4.3L0 4.3l-4.3 -4.3z'},
    {color:'#714184', dash:'6 3', marker:'M-4 -2.8h8L0 4.3z'},
    {color:'#226592', dash:'2 4 7 4', marker:'M-4 0l2-3.5h4L4 0l-2 3.5h-4z'},
    {color:'#983c61', dash:'12 5', marker:'M-1.5 -4h3v2.5H4v3h-2.5V4h-3V1.5H-4v-3h2.5z'},
    {color:'#1b5786', dash:'7 3 2 3', marker:'M-3.5 -4L4 0l-7.5 4z'},
    {color:'#606b16', dash:'3 3', marker:'M3.5 -4L-4 0l7.5 4z'},
    {color:'#a04512', dash:'14 3 2 3', marker:'M-4 -2h8v4h-8z'},
    {color:'#2a3c52', dash:'', marker:'M-2 -4h4v8h-4z'}
  ];
  const escapes = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};

  function esc(content) {
    return String(content ?? '').replace(/[&<>"']/g, character => escapes[character]);
  }

  function number(value) {
    return Number.isFinite(Number(value)) ? Number(value) : 0;
  }

  function date(week) {
    const safeWeek = Math.min(51, Math.max(0, week));
    return host.G.date(safeWeek);
  }

  function tags(labels) {
    return labels.filter(Boolean).map(label => '<span class="chip">' + esc(label) + '</span>').join(' ');
  }

  function portrait(id,graduate=false) {
    return '<canvas width="144" height="160" aria-hidden="true" class="avatar" '+(graduate?'data-mface':'data-person')+'="' + esc(id) + '"></canvas>';
  }

  function tabs(selected,graduate=false) {
    const destinations={self:'status',members:'roster',contacts:'friends'};
    return '<div class="tabs" aria-label="ステータスの表示対象">' +
      [['self', '自分'], ['members', '研究室メンバー'], ['contacts', '友人・恋愛']].map(([key, label]) => {
        const active = selected === key;
        return '<button type="button" class="btn ' + (active ? 'active' : 'soft') +
          (graduate?'" data-do="mx-go" data-id="'+destinations[key]:'" data-do="status-'+key)+'" aria-pressed="'+active+'">'+label+'</button>';
      }).join('') + '</div>';
  }

  // Display grades are independent of the mechanics (e.g. reading tiers cap at 7).
  const skillRanks=['G','F','E','D','C','B','A','S','SS'];
  const skillRange=i=>i===skillRanks.length-1?30*i+'以上':(30*i)+'〜'+(30*i+29);
  function skillRank(value) {
    const i=Math.min(skillRanks.length-1,Math.max(0,Math.floor(number(value)/30)));
    const rank=skillRanks[i];
    return '<span class="skill-rank" data-grade="'+rank+'" aria-label="ランク'+rank+'" title="'+rank+'（'+skillRange(i)+'）">'+rank+'</span>';
  }
  // The same ranges can be opened on touch screens without a hover.
  const skillGuide='<details class="skill-guide"><summary>能力ランクの目安</summary><ul>'+
    skillRanks.map((rank,i)=>'<li><span class="rank-sample" data-grade="'+rank+'">'+rank+'</span> '+skillRange(i)+'</li>').join('')+
    '</ul></details>';
  // Keep the same meter across school years, including skills beyond 100.
  function statScale(stats) {
    return Math.ceil(Math.max(100,...Object.values(stats||{}).map(number))/100)*100;
  }
  // This is a read-only projection of the current character and research topic.
  // Only experimental notebooks require a successful literature search to unlock a tier.
  function skillEffects(s,graduate) {
    const R=host.Research, science=host.MScience, a=s.stats, m=graduate?s.m:null;
    const project=m?.projects[m.active];
    const effects=Object.fromEntries(statOrder.map(k=>[k,{bonuses:[],notes:[]}]));
    const add=(key,label,n)=>{if(n>0)effects[key].bonuses.push(label+'＋'+n);};
    const note=(key,text)=>effects[key].notes.push(text);
    const tier=R.skillTier(a.read);
    const fig=m?science.figureBonuses(s,project):null;
    const theory=project?.kind==='theory', certain=!!s.flags?.superEasy;
    if(theory){
      add('read','計算データLv.',fig.read);
      note('read','計算開始時の文献読解力30ごとにデータLv.＋1');
    }else if(!fig?.facility){
      const earned=fig?.read??R.readingTier(s.research);
      add('read','解析時の図Lv.',earned);
      if(earned<tier)note('read','次の文献調査に成功すると図Lv.＋'+tier);
      else if(!earned)note('read','文献読解力30以上で文献調査に成功すると図Lv.＋1');
    }
    if(m){
      if(!theory&&!certain){
        note('study','追加検証の成功率が上がる');
        if(project.key==='synth')note('study','試料合成にも有利');
      }
      if(a.study>=90)note('study','大幅修正で必要な検討が済めば、返答と再投稿を1週で行える場合あり');
      else if(theory)note('study','学力90で大幅修正の返答と再投稿をまとめられる場合あり');
      if(!theory&&a.study>=100)note('study','結論を検討するときにヒント');
      if(m.doc&&a.study>=120)note('study','公聴会で部分正解以上の回答に加点');
      if(theory){
        note('exp',certain?'計算の成功率は100％':'計算の成功率が上がる');
      }else if(fig.facility){
        note('exp',certain?'試料準備・測定の成功率は100％。試料準備の大成功率が上がる':'試料準備の成功率・大成功率が上がる');
        note('analysis','施設実験の図は試料準備Lv.＋1が基本');
      }else{
        note('exp',(project.key==='synth'?'試料合成・':'')+'実験準備・測定の成功率'+(certain?'は100％':'が上がる'));
      }
      add('read','再解析の伸び',fig.improve);
      if(theory){
        if(!fig.improve)note('read','文献読解力60以上で再解析の伸び＋1');
      }else if(fig.improve<Math.floor(tier/2))note('read','次の文献調査に成功すると再解析の伸び＋'+Math.floor(tier/2));
      else if(!fig.improve&&(fig.facility||fig.read))note('read','文献読解力60以上で文献調査に成功すると再解析の伸び＋1');
    }else{
      note('study','大学院入試の合否に影響');
      note('exp',certain?'実験準備・測定の成功率は100％':'実験準備・測定の成功率が上がる');
      if(!certain&&s.research.reading>0)note('read','文献調査の成果で解析の成功率アップ');
    }
    note('analysis',certain?'解析の成功率は100％。大成功率が上がる':'解析の成功率・大成功率が上がる');
    const first=Math.min(graduate?9:4,R.slideGain(s,0)-1);
    add('talk','スライド初期Lv.',first);
    add('talk','スライド改善',R.slideGain(s,1)-1);
    add('talk','論文評価',R.paperTalkBonus(s));
    if(!first)note('talk','発表力30でスライド初期Lv.＋1');
    if(a.talk<200)note('talk',a.talk<100?'発表力100で論文評価＋1、200で＋2':'発表力200で論文評価＋2');
    if(!graduate&&s.week<=host.WeekEvents.weeks.taPresentation)note('talk','前期の論文紹介はLv.1固定');
    if(m?.doc&&a.talk>=150)note('talk',a.talk>=300?'国内・国際会議の招待講演の候補':'国内の招待講演の候補');
    return effects;
  }

  function statsPanel(s,graduate) {
    const stats=s.stats,scale=statScale(stats),effects=skillEffects(s,graduate);
    return '<section class="skill-summary"><h3>能力とボーナス</h3><div class="stats">' + statOrder.map(key => {
      const score=number(stats?.[key]), width=Math.max(0,100*score/scale);
      const label=host.G.names?.[key]||defaultNames[key];
      const {bonuses,notes}=effects[key];
      return '<div class="stat" data-skill="'+key+'"><div class="skill-score"><div><span>'+esc(label)+
        '</span><strong class="value">'+esc(score)+'</strong>'+skillRank(score)+'</div>'+
        '<div aria-hidden="true" class="meter"><i style="display:block;width:'+width+'%"></i></div></div>'+
        '<div class="skill-effects">'+bonuses.map(t=>'<span class="skill-bonus">'+esc(t)+'</span>').join('')+
        notes.map(t=>'<span class="skill-note">'+esc(t)+'</span>').join('')+'</div></div>';
    }).join('')+'</div>'+
      '<p class="skill-caption">加点は上限適用前の値です。スライドの加点は研究発表用です。</p>'+skillGuide+'</section>';
  }

  // A character keeps the skill from their own field after graduation.
  function memberSkill(person,key) {
    if(key==='exp'&&(person.lab||person.formerLab)==='theory')return '計算力';
    return host.G.names[key] || key;
  }
  function memberAbilities(p,person=p) {
    const scale=statScale(p.stats);
    return '<section class="member-abilities"><h3>'+(p.gains?'能力と成長':'能力')+'</h3><dl>'+
      Object.entries(p.stats).map(([key,score])=>{
        const gain=p.gains?.[key]||0;
        return '<dt'+(key===p.focus?' class="member-focus"':'')+'>'+esc(memberSkill(person,key))+'</dt>'+
          '<dd'+(gain>0?' class="with-gain"':'')+'>'+
          '<span class="member-meter" aria-hidden="true"><i style="width:'+Math.max(0,100*score/scale)+'%"></i></span>'+
          '<span class="member-value"><b>'+esc(score)+'</b>'+skillRank(score)+'</span>'+(gain>0?'<span class="member-gain">＋'+esc(gain)+'</span>':'')+'</dd>';
      }).join('')+'</dl>'+(p.gains?'<p class="meta">「＋」は修士進学後に伸びた分です。</p>':'')+skillGuide+'</section>';
  }

  function memberFooter(s,p,stats=p.stats) {
    const best=Object.keys(stats).reduce((a,b)=>stats[a]>=stats[b]?a:b);
    return '<div class="member-footer"><span>親密度 <strong>'+intimacy(s,p.id)+'</strong> / 100</span>'+
      '<span class="member-strength">得意　'+esc(memberSkill(p,best))+'</span></div>';
  }

  function relationship(s, id) {
    if (s.flags?.partner === id) return '交際中';
    const score=intimacy(s,id);
    return score>=50?'親友':score>=25?'仲の良い友人':score>=10?'友人':'知り合い';
  }

  function intimacy(s, id) {
    return Math.min(100, Math.max(0, number(s.bonds?.[id])));
  }

  // Only the friends screen prioritizes partners. Weekly dialogue keeps
  // its existing choices and order, independent of the profile display.
  function closeFriends(s,people){
    const partner=s.m?.partner||s.flags?.partner;
    const rank=p=>p.id===partner?0:!partner&&s.flags?.['asked_'+p.id]?2:1;
    return [...people].sort((a,b)=>rank(a)-rank(b)||intimacy(s,b.id)-intimacy(s,a.id));
  }

  const yearOver=s=>s.phase==='end'||s.week>=52;
  function contactCards(s) {
    const known=closeFriends(s,host.Campus.knownContacts(s));
    if(!known.length)return tabs('contacts')+'<p class="note">'+(yearOver(s)?'今年はバイトや散歩での出会いはありませんでした。':'バイトや散歩で出会った人が、ここに加わります。')+'</p>';
    return tabs('contacts') + '<div class="card-grid">' + known.map(person=>host.Campus.profile(s,person)).map(p =>
      '<button type="button" class="action-card member-card" data-do="member" data-id="' + esc(p.id) + '">' +
      '<div class="row">' + portrait(p.id) + '<div><span class="meta">' + esc((p.place||'固体量子研')+' · '+p.gender) + '</span>' +
      '<div class="cardtitle">' + esc(p.name) + '</div></div></div><div>' + tags([relationship(s,p.id)]) + '</div>' +
      memberFooter(s,p)+'</button>'
    ).join('') + '</div>';
  }

  function contactMemory(s,p,stage) {
    const f=s.flags, history=s.history || [];
    let first=f['firstMeeting_'+p.id];
    // Old saves recorded the encounter inside the week's results.
    if(!first){
      const entry=history.find(h=>h.lines?.includes('「休養」から'+p.name+'を誘えるようになった。') || h.lines?.includes(p.name+'と連絡先を交換した。'));
      if(entry)first={week:entry.week,place:entry.lines.some(line=>line.includes('河原のベンチで'))?'鴨川の河原':p.place};
    }
    const memories=[];
    if(first)memories.push(date(first.week)+'、'+first.place+'で初めて話した。');
    if(stage==='交際中')memories.push((Number.isInteger(f.partnerSince)?date(f.partnerSince)+'、':'')+'帰り道にお互いの気持ちを伝えた。');
    else if(f['asked_'+p.id])memories.push('帰り道に、これからも友人でいようと伝えた。');
    if(stage==='交際中' && f.partnerRehearsal==='practiced')memories.push('卒論発表の練習にも付き合ってくれた。');
    const last=f['outings_'+p.id]?.last;
    if(f.valentineFrom===p.id){
      const chocolate={rin:'しましまのチョコ',ito:'本のように開く箱のチョコ',yu:'コーヒー豆のチョコ',shiori:'二人で半分にした三角のチョコ',gaku:'鴨川のサギに似たチョコ'}[p.id];
      const returned=f.whiteDayTo===p.id || history.some(h=>h.lines?.includes('ホワイトデー'));
      memories.push('バレンタインにもらったのは、'+chocolate+'。'+(returned?'ホワイトデーにはお返しを渡した。':''));
    }else if(!last && f['lastBreak_'+p.id]){
      const pause=f['lastBreak_'+p.id];
      memories.push(date(pause.week)+'、バイトのあとで。'+pause.text);
    }
    if(last){
      const place={river:'鴨川の河原',cafe:'喫茶店',shop:'書店'}[last.place];
      memories.push(date(last.week)+'、'+(place?place+'でのひととき。':'')+last.result);
    }else{
      const outing=history.find(h=>h.title===p.name+'を誘う' && h.lines?.some(line=>line.startsWith(p.name+'との親密度')));
      if(outing)memories.push(date(outing.week)+'、二人で出かけた。'+outing.lines[0]);
    }
    return memories.join('　') || (p.id==='rin'?'同じ春に固体量子研に配属された同期。':'今年、知り合った人。');
  }

  function contactNote(s, p) {
    const score = intimacy(s, p.id);
    const stage = relationship(s, p.id);
    const threshold = host.Campus.dateThreshold(p.id);
    let hint;
    if (yearOver(s)) {
      hint = contactMemory(s,p,stage);
    } else if (stage === '交際中') {
      hint = '一緒に帰ったあの日から、二人で付き合うようになりました。';
      if (!s.flags.partnerRehearsal && s.week < 44) hint += '12〜1月には卒論発表の練習に付き合ってもらえます。';
      if (s.flags.partnerRehearsal === 'practiced') hint += '卒論発表の練習にも付き合ってくれました。';
      if (s.flags.partnerRehearsal === 'cheered' && s.week<44) hint += '1月末までは卒論発表の練習を頼めます。';
    } else if (s.flags?.['asked_'+p.id]) {
      hint = '帰り道に、これからも友達でいようと話した。';
    } else if (s.flags?.partner) {
      hint = '今度の休みに、また遊びに誘ってみよう。';
    } else {
      hint = score>=threshold ? '今度二人で会えたら、帰り道に気持ちを伝えてみようかな。' : '今度の休み、どこかに誘ってみようかな。';
    }
    return '<p class="note">'+esc(hint)+'</p>';
  }

  function contactProfile(s,p) {
    const score=intimacy(s,p.id),stage=relationship(s,p.id);
    return tabs('contacts') + '<div class="panel-head"><div class="row">' + portrait(p.id) +
      '<div><p class="meta">' + esc(p.place+' · '+p.gender) + '</p><h2>' + esc(p.name) + '</h2><div>' + tags([stage]) +
      '</div></div></div></div><div class="stat"><p>親密度 <strong class="value">' + score + '</strong> / 100</p>' +
      '<div class="meter" aria-hidden="true"><i style="display:block;width:' + score + '%"></i></div></div>'+
      contactNote(s,p)+'<p class="member-news">'+esc(p.update)+'</p>'+memberAbilities(p);
  }

  function selfStatus(s,graduate=false) {
    const p=s.player||{},m=graduate?s.m:null;
    const partner=host.Campus.partnerOf(s);
    const year=m?host.MX.grade(m.y):'4回生';
    const editable=m?m.stage==='plan'&&!m.done&&!m.queue.length&&!m.force&&!m.life?.shopping:s.phase==='week';
    const link=m?'mx-go" data-id="member:':'member" data-id="';
    return tabs('self',graduate)+'<div class="panel-head"><div class="row">'+
      portrait('self')+'<div><p class="meta">'+esc(m?host.MX.labs[m.lab]+'　'+year:year)+'</p>'+
      '<h2'+host.Campus.rankAttr('self',year)+'>'+esc(p.name)+'</h2><div>'+
      tags([p.personality,p.origin && p.origin+'出身'])+'</div></div></div>'+
      (editable?'<button type="button" class="btn soft" data-do="appearance-open">見た目を変える</button>':'')+'</div>'+
      (host.Campus.personalities[p.personality]?'<p class="note">'+esc(host.Campus.personalities[p.personality].description)+'</p>':'')+
      statsPanel(s,graduate)+'<div class="row" style="display:flex;gap:1rem;flex-wrap:wrap"><p>体力 <strong class="value">'+
      esc(s.energy)+'</strong> / 100</p><p>所持金 <strong class="value">'+
      number(s.money).toLocaleString('ja-JP')+'</strong> 円</p></div>'+
      (partner?'<button type="button" class="btn soft" data-do="'+link+esc(partner.id)+'">'+
        (m?.social.engagement?.id===partner.id?'婚約中':'交際中')+'　'+esc(partner.name)+'</button>':'');
  }

  function status(s, tab = 'self') {
    if (tab === 'contacts') return contactCards(s);
    const membersView = ['members', 'status-members', '研究室メンバー'].includes(tab);
    if (!membersView) return selfStatus(s);
    const here = new Set(!yearOver(s) ? host.Campus.present(s).map(p => p.id) : []);
    return tabs('members') +
      '<div class="card-grid">' + host.Campus.roster.map(person=>host.Campus.profile(s,person)).map(p =>
      '<button type="button" class="action-card member-card" data-do="member" data-id="' + esc(p.id) + '">' +
        '<div class="row">' + portrait(p.id) + '<div><span class="meta">' + esc(p.year) + '</span><div class="cardtitle"'+host.Campus.rankAttr(p.id)+'>' +
        esc(p.name) + '</div></div></div><div class="row">' + tags([p.personality,s.flags.partner===p.id&&'交際中', here.has(p.id) ? '今週在室' : '']) +
        '</div>'+memberFooter(s,p)+'</button>'
    ).join('') + '</div>';
  }

  function member(s, id, from='members') {
    const contact = host.Campus.contacts.find(person => person.id === id);
    if (contact) return host.Campus.hasMet(s,id)?contactProfile(s, host.Campus.profile(s,contact)):contactCards(s);
    const person = host.Campus.roster.find(person => person.id === id);
    if (!person) return status(s, 'members');
    const p = host.Campus.profile(s,person);
    const here = !yearOver(s) && host.Campus.present(s).some(person => person.id === id);
    const guidance = !yearOver(s) && id==='haru' && s.week<=WeekEvents.weeks.taPresentation ?
      '<p class="note">'+esc(Campus.taPlan(s).hint)+'</p>' : !yearOver(s) && /^[MD]/.test(p.year) ? '<p class="note">'+
      (intimacy(s,id)>=host.Research.coachingBond?'研究のことを気軽に相談できるようになった。今度、気になっている論文も一緒に読んでもらおう。':'もう少し話してみたい。今度、実験を手伝ってみようかな。')+'</p>' : '';
    let description=p.blurb;
    if(yearOver(s)){
      if(id==='prof')description='研究テーマから卒論まで、一緒に考えてくれた先生。';
      if(s.flags.facultyLab && id===host.Campus.facultyPartner(s))description+='実験室で一緒にノートを開いた。';
      if(s.flags['mentor_'+id])description+=id==='mio'?'秋、初めての測定に付き合ってくれた。':'初めて作った比較図を一緒に見てくれた。';
    }
    const partner=s.flags.partner===id;
    return tabs(partner&&from==='contacts'?'contacts':'members') + '<div class="panel-head"><div class="row">' + portrait(id) +
      '<div><p class="meta">' + esc(p.year) + '</p><h2'+host.Campus.rankAttr(id)+'>' + esc(p.name) + '</h2><div>' +
      tags([p.personality, p.gender, p.hometown && p.hometown + '出身', partner&&'交際中', here ? '今週在室' : '']) + '</div></div></div></div>' +
      (description ? '<p>' + esc(description) + '</p>' : '') + '<p>親密度 <strong class="value">' +
      intimacy(s,id) + '</strong> / 100</p><p class="member-news">'+esc(p.update)+'</p>'+memberAbilities(p)+guidance+(partner?contactNote(s,p):'');
  }

  // Graduate students keep the people they actually know, at their current
  // grade and affiliation. A TA may meet a student before the October intake.
  function gradStatus(s,page='status',from='') {
    if(page==='status')return selfStatus(s,true);
    const m=s.m, social=host.MSocial;
    const colleagues=social.members(s), pupils=host.MTA?.pupils(s)||[], friends=social.friends(s);
    const seats=new Set(m.done?[]:social.present(s).map(p=>p.id));
    const contacts=new Set(host.Campus.knownContacts(s).map(p=>p.id));
    const contact=p=>contacts.has(p.id);
    const labName=lab=>host.MX.labs[lab]||(lab==='theory'?'理論研':'');
    const affiliation=p=>p.degree?p.degree+'修了　'+(p.year==='研究員'?'アカデミア':'企業')+'（'+p.year+'）':
      [p.year==='助教'&&p.formerLab&&!p.lab?'他研究室':labName(p.lab),p.year].filter(Boolean).join('　');
    function labels(p,detail=false){
      const stage=m.partner===p.id?(m.social.engagement?.id===p.id?'婚約中':'交際中'):contact(p)?relationship(s,p.id):'';
      return tags([p.personality,detail&&p.gender,detail&&p.hometown&&p.hometown+'出身',
        detail&&p.formerLab&&labName(p.formerLab)+'出身',seats.has(p.id)&&'今週在室',pupils.some(x=>x.id===p.id)&&'TA担当',stage]);
    }
    function cards(list){
      return '<div class="card-grid">'+list.map(p=>{
        const profile=social.profile(s,p.id);
        return '<button type="button" class="action-card member-card" data-do="mx-go" data-id="member:'+esc(p.id)+'">'+
          '<div class="row">'+portrait(p.id,true)+'<div><span class="meta">'+esc(affiliation(p))+'</span>'+
          '<div class="cardtitle"'+host.Campus.rankAttr(p.id,p.year)+'>'+esc(p.name)+'</div></div></div>'+
          '<div>'+labels(p)+'</div>'+(profile?memberFooter(s,p,profile.stats):'')+'</button>';
      }).join('')+'</div>';
    }
    const id=page.startsWith('member:')?page.slice(7):'';
    const who=id&&[...colleagues,...pupils,...friends].find(p=>p.id===id);
    const tab=tabs(page==='friends'||friends.includes(who)||m.partner===id&&from==='friends'?'contacts':'members',true);
    if(who){
      const profile=social.profile(s,id);
      const engaged=m.social.engagement;
      return tab+'<div class="panel-head"><div class="row">'+portrait(id,true)+'<div><p class="meta">'+
        esc(affiliation(who))+'</p><h2'+host.Campus.rankAttr(id,who.year)+'>'+esc(who.name)+'</h2><div>'+
        labels(who,true)+'</div></div></div></div><p>親密度 <strong class="value">'+intimacy(s,id)+'</strong> / 100</p>'+
        (engaged?.id===id?'<p class="note">'+esc(host.MX.date(engaged.w))+'に婚約した。</p>':'')+
        (profile?'<p class="member-news">'+esc(profile.update)+'</p>'+memberAbilities(profile,who):'');
    }
    if(page==='friends'){
      const candidates=closeFriends(s,[...colleagues,...friends].filter(contact));
      const others=friends.filter(p=>!host.Campus.romanceCandidates.some(c=>c.id===p.id));
      const familiar=others.filter(p=>!p.degree);
      // friends excludes current lab members, but includes Kanae once she
      // leaves for a research position, even if the player stays at home.
      const rin=friends.find(p=>p.id==='rin');
      if(rin&&m.partner!=='rin')familiar.unshift(rin);
      const alumni=['博士','修士'].map(degree=>{
        const list=others.filter(p=>p.degree===degree);
        return list.length?'<h3 class="alumni-heading">'+degree+'修了生</h3>'+cards(list):'';
      }).join('');
      return tab+(candidates.length?'<h3>友人・恋愛</h3>'+cards(candidates):'')+
        '<h3 class="friends-heading">ほかの研究室と学外の友人</h3>'+cards(familiar)+alumni;
    }
    const notes=social.summary(s).map(([title,text])=>'<p class="member-news"><strong>'+esc(title)+
      '</strong><br>'+esc(text).replaceAll('\n','<br>')+'</p>').join('');
    return tab+cards(colleagues)+(pupils.length?'<h3>TAで担当する4回生　前期の輪読</h3>'+cards(pupils):'')+notes;
  }

  function bag(s) {
    const grad = s.m && host.MLife;
    const equipment = grad ? grad.equipment(s) : [];
    const now = grad ? grad.inventoryWeek(s) : s.week;
    const grouped = new Map();
    for (const item of s.items || []) {
      if (!grouped.has(item.id)) grouped.set(item.id, {ready: 0, pending: 0});
      const counts = grouped.get(item.id);
      if (number(item.available) <= now) counts.ready++;
      else counts.pending++;
    }
    if (!grouped.size && !equipment.length) return '<p class="note">まだ何も持っていません。</p>';
    return '<p class="muted">持ち物の使用で週は進みません。</p><div class="card-grid">' + [...grouped].map(([id, counts]) => {
      const item = host.Campus.items.find(entry => entry.id === id);
      const passive = !!item?.passive, coupon = !!item?.coupon;
      const full = host.Campus.fullEnergyItem(s,item);
      const pieces = [];
      if (counts.ready) pieces.push(coupon ? '会計で使える券 '+counts.ready+'枚' : (passive ? '効果発動中' : full ? '体力満タン' : '使用可能') + ' ×' + counts.ready);
      if (counts.pending) pieces.push((coupon ? '受取分 '+counts.pending+'枚' : '受取分 ×' + counts.pending)+(grad?'（翌週から）':''));
      const description = grad && item ? grad.description(s,item) : host.Campus.itemDescription(s,item);
      const use = grad ? 'data-do="mx-use" data-id="life:consume:' : 'data-do="use" data-id="';
      return '<article class="item-card"><p class="meta">' + (coupon ? '買い物で使う割引券' : passive ? '持っている間の効果' : '消耗品') +
        '</p><h3>' + esc(item?.name || id) + '</h3><p>' + esc(description || '') + '</p>' +
        '<div>' + tags(pieces) + '</div>' + (!passive && !coupon && item ? '<button type="button" class="btn soft" ' + use +
        esc(id) + '"' + (counts.ready && !full ? '' : ' disabled') + '>使う</button>' : '') + '</article>';
    }).join('') + equipment.map(x =>
      '<article class="item-card"><p class="meta">'+esc(x.kind)+'</p><h3>'+esc(x.name)+'</h3><p>'+esc(x.desc)+'</p>'+
      '<div>'+tags(x.details)+'</div>'+(x.toggle?'<button type="button" class="btn soft" data-do="mx-use" data-id="life:toggle:'+
      esc(x.id)+'">'+esc(x.toggle)+'</button>':'')+'</article>'
    ).join('') + '</div>';
  }

  function formatter(step) {
    const decimals = Math.max(0, Math.min(6, -Math.floor(Math.log10(step))));
    return value => {
      if (Math.abs(value) >= 100000 || (value !== 0 && Math.abs(value) < .00001)) return value.toExponential(1);
      return Number(value.toFixed(decimals + 1)).toLocaleString('ja-JP', {maximumFractionDigits: decimals + 1});
    };
  }

  function axis(min, max, count) {
    if (max <= min) {
      const margin = Math.abs(min) * .12 || 1;
      min -= margin;
      max += margin;
    }
    const unit = (max - min) / count;
    const magnitude = 10 ** Math.floor(Math.log10(unit));
    const step = [1, 2, 2.5, 5, 10].find(n => n * magnitude >= unit * (1 - 1e-10)) * magnitude;
    const lo = Math.floor(min / step + 1e-10) * step;
    const hi = Math.ceil(max / step - 1e-10) * step;
    const ticks = Array.from({length: Math.round((hi - lo) / step) + 1}, (_, index) => lo + index * step);
    return {lo, hi, ticks, print: formatter(step)};
  }

  // Keep tick labels and all stored coordinates in their physical units.
  // Only the map to screen pixels uses log10, including the peak arrows.
  function logAxis(min,max){
    const lower=Math.log10(min),upper=Math.log10(max);
    const padding=Math.max(.05,.04*(upper-lower));
    const start=lower-padding,end=upper+padding;
    const lo=10**start,hi=10**end;
    const factors=end-start<2.5?[1,2,5]:[1];
    const stride=Math.max(1,Math.ceil((end-start)/7));
    const ticks=[];
    for(let power=Math.floor(start);power<=end;power++){
      if(power%stride)continue;
      for(const factor of factors){
        const tick=factor*10**power;
        if(tick>=lo && tick<=hi)ticks.push(tick);
      }
    }
    if(ticks.length<2){
      const close=axis(lo,hi,4);
      return {lo,hi,log:true,ticks:close.ticks.filter(v=>v>=lo && v<=hi),print:close.print};
    }
    const print=value=>{
      const [base,power]=value.toExponential().split('e');
      if(Number(power)>=-2 && Number(power)<=3)return String(Number(value.toPrecision(3)));
      const exponent=String(Number(power)).replace(/[-0-9]/g,c=>c==='-'?'⁻':'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
      const n=Number(Number(base).toPrecision(3));
      return (n===1?'':n+'×')+'10'+exponent;
    };
    return {lo,hi,log:true,ticks,print};
  }

  function fraction(scale,value){
    const {lo,hi}=scale;
    return scale.log ? (Math.log10(value)-Math.log10(lo))/(Math.log10(hi)-Math.log10(lo)) : (value-lo)/(hi-lo);
  }

  function rawFigure(raw) {
    const scans=raw.temperatureScans?.length && host.AnalysisData?.rawSeries(raw);
    return {name:raw.label, xLabel:raw.xLabel, yLabel:raw.yLabel, rawRecovery:raw.nmrMode==='t1',
      rawMeasurement:true, noTransition:!!raw.noTransition,
      pointsOnly:raw.id === 1 && raw.yLabel === '規格化抵抗',
      series:scans || [{label:raw.label, points:raw.points}]};
  }

  function measurementLabel(label, id) {
    if (!id) return label;
    const name = '測定' + id;
    const condition = String(label || '').replace(/[（(]測定\s*\d+[）)]$/u, '').trim();
    return condition && condition !== name ? name + '　' + condition : name;
  }

  function traceStyle(index){
    return {...traceStyles[Math.max(0,index)%traceStyles.length]};
  }
  function legendEntry(label,swatch,caption=esc(label)){
    return '<span class="figure-legend-entry" title="' + esc(label) + '"><svg aria-hidden="true" focusable="false" viewBox="0 0 30 12">' +
      swatch + '</svg><span>' + caption + '</span></span>';
  }
  function traceMarker(style, x, y, scale=1) {
    return '<path d="' + style.marker + '" transform="translate(' + x + ' ' + y +
      ') scale('+scale+')" fill="' + style.color + '" stroke="#fff" stroke-width=".72"/>';
  }

  // Use the same closed axes on the full plot, thumbnail and each inset.
  function frame(left,top,right,bottom){
    return '<rect class="plot-frame" x="'+left+'" y="'+top+'" width="'+(right-left)+'" height="'+(bottom-top)+
      '" fill="none" stroke="#293e48" stroke-width="1.65"/>';
  }

  function recoveryMarker(style,x,y,scale) {
    return '<path d="'+style.marker+'" transform="translate('+x+' '+y+') scale('+scale+
      ')" fill="#fff" stroke="'+style.color+'" stroke-width="1.7"/>';
  }

  function fitTable(series) {
    const rows=series.map(({label,fit,index})=>'<tr data-fit-series="'+index+'"><th scope="row">'+esc(label)+'</th><td>'+
      Number(fit.mInfinity.toPrecision(4))+'</td><td>'+Number(fit.t1.toPrecision(3))+'</td><td>'+
      Number(fit.rate.toPrecision(3))+'</td></tr>').join('');
    return '<details class="recovery-fit-values"><summary>フィットで求めた値</summary><table><thead>'+
      '<tr><th scope="col">系列</th><th scope="col">M(∞)</th><th scope="col">T₁ (s)</th><th scope="col">1/T₁ (s⁻¹)</th>'+
      '</tr></thead><tbody>'+rows+'</tbody></table><small>M(∞) の単位は元の磁化と同じです。</small></details>';
  }

  function annotationNote(mark) {
    // Only format the simple temperature label. Keep fitted positions,
    // significant digits in custom notes, and the plot itself intact.
    if(Number.isFinite(mark.x)&&mark.note===mark.label+' '+mark.x+' K')
      return mark.label+' '+Number(mark.x.toPrecision(12))+' K';
    if(mark.note)return mark.note;
    if(mark.label.includes('ピーク'))return mark.label+' '+mark.x.toFixed(3)+' MHz';
    return mark.label+(mark.criterion==='onset'?'（オンセット） ':'（dR/dTピーク） ')+Number(mark.x.toFixed(2))+' K';
  }

  function figureArrows(marks, series, px, py, combined, stacked=false, transitionKind="") {
    const groups=[];
    for(const mark of marks){
      const x=px(mark.x), y=py(mark.y,mark.seriesIndex);
      // One arrow suffices for experimentally indistinguishable positions on screen.
      const overlap=groups.find(g=>g.label===mark.label && Math.abs(g.x-x)<2 && Math.abs(g.y-y)<2);
      const caption=series.find(s=>s.index===mark.seriesIndex).label+' · '+annotationNote(mark);
      if(overlap){overlap.captions.push(caption);continue;}
      groups.push({x,y,label:mark.label,color:series.find(s=>s.index===mark.seriesIndex).style.color,captions:[caption]});
    }
    const overlay=transitionKind && series.length>1;
    // Other fields can already be split above this field's TN. Keep the
    // label clear of their upper branch while pointing at this field's data.
    const shifts=overlay && transitionKind==='knight' ? series.flatMap(line=>
      line.points.map(([x,y])=>({x:px(x),y:py(y,line.index)}))) : [];
    const crowdedPeaks=overlay && transitionKind==='t1rate' && groups.filter(g=>g.label==='ピーク').length>1;
    const occupied=[];
    return groups.map(g=>{
      const {x,y,label}=g;
      const ink=g.captions.length>1?'#263d4a':g.color;
      const peak=label.includes('ピーク');
      const end=y-(stacked?2.5:5.5);
      const head=end-(stacked?5:7);
      const top=shifts.reduce((y,v)=>Math.abs(v.x-x)<14?Math.min(y,v.y-9):y,
        end-(stacked?11:peak?16:overlay?18:22));
      const shortLabel=peak && label!=='ピーク'?label.replace('ピーク',''):label;
      const transition=transitionKind && ['Tc','TN'].includes(shortLabel);
      const text=transition?'T<tspan dy="3.5" font-size="11">'+shortLabel[1]+'</tspan>':esc(shortLabel);
      const width=transition?18:['Tc','TN'].includes(shortLabel)?20:shortLabel.length*14+2;
      let annotation='';
      // Labels for nearby arrows use opposite sides. Exact values remain in the legend.
      // Keep the rising resistance points to the right of a transition visible.
      const skip=stacked || (peak && (groups.length>4 || crowdedPeaks));
      const rightFirst=transitionKind?!peak:!combined && peak;
      const labelSides=skip?[]:rightFirst?[1,-1]:[-1,1];
      // On a logarithmic temperature axis several fields can be only a
      // few pixels apart. Center the transition symbols above their shafts.
      if(transition && overlay)labelSides.unshift(0);
      // A neighbouring coherence peak can sit almost directly above the
      // other field's Tc. Spread close Tc labels and reserve the top row.
      const near=transition&&overlay&&groups.find(v=>v!==g&&v.label===label&&Math.abs(v.x-x)<21&&Math.abs(v.y-y)<17);
      const offset=near?(x<near.x?-1:1)*(22-Math.abs(near.x-x))/2:0;
      for(const side of labelSides){
        const start=side===0?x+offset-width/2:x+(side>0?5:-5-width);
        const row=side===0?top-(near?19:11):top;
        const crossesArrow=groups.some(other=>other!==g && other.x>start-2 && other.x<start+width+2 &&
          row+4>other.y-(other.label==='ピーク'?24:30) && row-10<other.y);
        if(start<71 || start+width>(transitionKind?456:466) || crossesArrow ||
           occupied.some(p=>p.x<start+width+2 && p.x+p.w+2>start && Math.abs(p.y-row)<15))continue;
        occupied.push({x:start,w:width,y:row});
        const pos=side===0?'text-anchor="middle" x="'+(x+offset)+'"':'x="'+start+'"';
        annotation='<text '+pos+' y="'+(row+4)+'" fill="'+ink+'" class="graph-annotation-label">'+text+'</text>';
        break;
      }
      return '<g class="graph-arrow" aria-hidden="true"><title>'+esc(g.captions.join('、'))+'</title>'+
        '<path d="M'+x+' '+top+'V'+head+'" stroke="#fff" stroke-width="4.5"/><path d="M'+x+' '+top+'V'+head+
        '" stroke="'+ink+'" stroke-width="2"/><path d="M'+(x-4.5)+' '+(head-1)+'h9L'+x+' '+end+'Z" fill="'+ink+'" stroke="#fff" stroke-width=".65"/>'+annotation+'</g>';
    }).join('');
  }

  // The first view is deliberately short. Preserve every acquisition and
  // every fitted point in the remaining view, grouped by original index.
  function thermalOverview(graph) {
    if(graph.subset || !(graph.series?.length>=7) || graph.kind==='pair' || graph.spectrumSlopes ||
       !['周波数 (MHz)','回復時間 (s)'].includes(graph.xLabel))return;
    const scans=graph.series;
    const temperatures=scans.map(s=>s.temperatureK ?? (/^[\d.]+ K$/.test(s.label)?parseFloat(s.label):null));
    if(!temperatures.every(Number.isFinite))return;
    const chosen=new Set([0,scans.length-1]);
    // Highlight measured features only. Raw sweeps have no known transition.
    for(const t of (graph.focusTemperatures || []).filter(Number.isFinite).slice(0,2)){
      const distance=i=>Math.abs(temperatures[i]-t);
      chosen.add(temperatures.reduce((k,_,i)=>distance(i)<distance(k)?i:k,0));
    }
    while(chosen.size<5){
      const gaps=[...chosen].sort((a,b)=>a-b);
      let start=0,gap=0;
      for(let j=1;j<gaps.length;j++){
        const width=gaps[j]-gaps[j-1];
        if(width>gap){gap=width;start=gaps[j-1];}
      }
      chosen.add(start+Math.floor(gap/2));
    }
    return [true,false].map(selected=>{
      const indices=scans.map((_,i)=>i).filter(i=>chosen.has(i)===selected);
      const annotations=graph.annotations?.filter(m=>indices.includes(m.seriesIndex))
        .map(m=>({...m,seriesIndex:indices.indexOf(m.seriesIndex)}));
      return {...graph,series:indices.map(i=>scans[i]),subset:true,annotations,
        stacked:graph.stacked ?? (graph.xLabel==='周波数 (MHz)')};
    });
  }

  function relaxationKind(graph,kind=graph.kind||graph.key?.split(':')[0]) {
    // Graduate overlays and older saved figures may identify the quantity only by its axes.
    const temperatureAxis=graph.xLabel==='温度 (K)';
    const normalizedRate=temperatureAxis && (kind==='t1t'||graph.comparisonCategory==='t1t'||
      /^1\/(?:T[₁1]\s*T|\(T[₁1]\s*T\))(?:\s|\(|$)/u.test(graph.yLabel));
    const ratePlot=temperatureAxis && !normalizedRate &&
      (kind==='t1rate'||graph.comparisonCategory==='t1rate'||/^1\/T[₁1](?:\s|\(|$)/u.test(graph.yLabel));
    return normalizedRate?'t1t':ratePlot?'t1rate':'';
  }

  function chart(graph, thumbnail = false, shortTime = false, focusIndex = null) {
    const overview=!shortTime && focusIndex===null && thermalOverview(graph);
    if(overview){
      const [main,other]=overview;
      const first=chart(main,thumbnail);
      if(thumbnail)return first;
      return first+'<details class="plot-series"><summary>ほかの温度も見る（'+other.series.length+'本）</summary>'+chart(other)+'</details>';
    }
    // An inspired analysis is a new figure, but its two panels share the
    // same acquired temperatures. Leave the stored derivative untouched.
    if(graph.kind==='slope' && graph.resistanceTrace?.length){
      graph={...graph,kind:'single',yLabel:'規格化抵抗',resistanceDerivative:true,
        upperPanel:{yLabel:'dR/dT (K⁻¹)',points:graph.series?.[0]?.points},
        series:[{label:graph.resistanceLabel||'抵抗',points:graph.resistanceTrace}]};
    }
    const kind = graph.kind || graph.key?.split(':')[0];
    const comparison = kind === 'pair';
    const ids = graph.sourceIds?.length ? graph.sourceIds : String(graph.key || '').split(':').slice(1);
    const validPoint=p=>Array.isArray(p) && p.length===2 && p.every(Number.isFinite);
    // Keep unverified steps out of the physical phase-boundary data.
    const traces=[...(graph.series || [])];
    const checks=kind==='phase' && Array.isArray(graph.rangeChecks) ? graph.rangeChecks : [];
    for(const status of ['absent','unverified']){
      const points=checks.filter(c=>c.status===status).map(c=>[c.fieldT,c.temperatureK]);
      if(points.length)traces.push({rangeStatus:status,points,
        label:status==='absent'?'自動の段差（固定で消失）':'自動の段差（固定で未検証）'});
    }
    let series = traces.map((s, i) => {
      const id = comparison && (s.sourceId || ids[i] || s.label?.match(/[（(]測定\s*(\d+)[）)]$/u)?.[1]);
      const label = measurementLabel(s.label, id) || '系列' + (i + 1);
      const sourceIndex=focusIndex ?? (graph.currentGroups?s.colorIndex:graph.comparisonCategory?ids.indexOf(id):i);
      const style=traceStyle(sourceIndex);
      if(s.rangeStatus==='absent')Object.assign(style,{color:'#a73639',
        marker:'M-4 -2.4L-2.4 -4 0 -1.6 2.4 -4 4 -2.4 1.6 0 4 2.4 2.4 4 0 1.6 -2.4 4 -4 2.4 -1.6 0Z'});
      if(s.rangeStatus==='unverified')Object.assign(style,traceStyles[2]);
      if(kind==='phase' && label.includes('測定下限'))Object.assign(style,{color:'#a74836',marker:traceStyles[4].marker});
      // Use the same symbol for a transition even if the other one was unresolved.
      if(kind==='phase' && s.branch==='af')Object.assign(style,traceStyles[0]);
      if(kind==='phase' && s.branch==='sc')Object.assign(style,traceStyles[1]);
      if(kind==='phase' && s.branch==='limit')Object.assign(style,{color:traceStyles[2].color,marker:traceStyles[4].marker});
      const branch={low:'低',high:'高',single:'単'}[s.branch];
      if(graph.comparisonCategory==='knight' && s.branch==='single')style.marker=traceStyles[0].marker;
      if(graph.comparisonCategory==='knight' && s.branch==='low')style.marker=traceStyles[4].marker;
      if(graph.comparisonCategory==='knight' && s.branch==='high')style.marker=traceStyles[2].marker;
      const shortLabel=id?'測定'+id+(graph.comparisonCategory && branch?'・'+branch:''):label;
      return {index:i,label,shortLabel,style,branch:s.branch,added:s.added,addedUnresolved:s.addedUnresolved,unresolved:(s.unresolved||[]).filter(Number.isFinite),
        points:(s.points || []).filter(validPoint),fitPoints:(s.fitPoints || []).filter(validPoint),fit:s.fit};
    }).filter(s => s.points.length||s.unresolved.length);
    if (!series.length) return '';
    const recoveryFit=graph.recoveryFitVersion>=1 && series.every(s=>s.fitPoints.length>1);
    const temperatureAxis=graph.xLabel==='温度 (K)';
    const relaxation=relaxationKind(graph,kind),normalizedRate=relaxation==='t1t',ratePlot=relaxation==='t1rate';
    const transitionKind=relaxation||(temperatureAxis&&graph.yLabel==='ナイトシフト K (%)'?'knight':'');
    const rawRecovery=!recoveryFit && (graph.rawRecovery || graph.xLabel==='回復時間 (s)');
    const logX=!!(ratePlot || rawRecovery);
    const logY=ratePlot || recoveryFit;
    const plottable=([x,y])=>(!logX || x>0) && (!logY || y>0);
    let skipped=false;
    if(logX || logY){
      // Filter only the displayed logarithmic coordinate. In particular,
      // M(t) may be negative and the fitted recovery may start at t = 0.
      for(const line of series){
        skipped ||= line.points.some(p=>!plottable(p));
        line.points=line.points.filter(plottable);
        line.fitPoints=line.fitPoints.filter(plottable);
      }
      series=series.filter(s=>s.points.length || (recoveryFit && s.fitPoints.length));
      if(!series.length)return thumbnail?'':'<p class="recovery-fit-key">対数軸に表示できる正の測定値がありません。</p>';
    }
    const slopePicker=graph.spectrumSlopes && series.length>1;
    const multiple=series.length>1 && !slopePicker;
    const upper=graph.upperPanel;
    // B4 comparisons store the Tc criterion, including in old slide editions.
    // Different measurements can use different temperature grids. Differentiate
    // each trace independently before finding the common scale of the upper panel.
    const showSlopes=!upper && temperatureAxis && graph.yLabel==='規格化抵抗' &&
      (multiple || comparison || graph.resistanceDerivative) && host.AnalysisData.usesPeak(graph);
    const slopes=showSlopes ? series.map(({points,style})=>({style,points:host.Research.slopePoints(points)})) : [];
    const derivative=upper?.points?.filter(validPoint) ?? slopes.flatMap(s=>s.points);
    const combined=derivative.length>0;
    const upperLabel=upper?.yLabel||'dR/dT (K⁻¹)';
    const upperMarks=combined && !thumbnail ? (upper?.annotations||[]).filter(m=>Number.isFinite(m.x)&&Number.isFinite(m.y))
      .map(m=>({...m,seriesIndex:0})) : [];
    const spectrum=/周波数.*\(MHz\)/.test(graph.xLabel)||graph.xLabel===host.AnalysisData.frequencyRatio;
    const stacked=multiple && !comparison && !recoveryFit && !rawRecovery &&
      !!(graph.stacked ?? (spectrum && series.length>=3 && traces.every(r=>Number.isFinite(r.temperatureK)||/ K$/.test(r.label))));
    const marks=thumbnail||(!spectrum && graph.noTransition)||(!kind && graph.rawMeasurement)?[]:(graph.annotations ?? (spectrum
      ? host.AnalysisData?.spectrumAnnotations?.(graph) : host.Research?.figureAnnotations?.(graph)) ?? [])
      .filter(mark=>Number.isFinite(mark.x) && Number.isFinite(mark.y) && plottable([mark.x,mark.y]) && series.some(s=>s.index===mark.seriesIndex))
      .map(mark=>mark.label==='異常' && traces[mark.seriesIndex]?.label?.includes('自動レンジ') ?
        {...mark,label:'段差'} : mark);
    const points = series.flatMap(s => recoveryFit ? s.points.concat(s.fitPoints) : s.points);
    // An unresolved NMR doublet is a categorical observation. Keep it
    // aligned with its field or temperature, outside the numerical axis.
    const unresolved=series.filter(s=>s.unresolved.length);
    const onlyUnresolved=!!unresolved.length&&!points.length;
    const xx = points.map(p => p[0]).concat(derivative.map(p=>p[0]),unresolved.flatMap(s=>s.unresolved));
    const currentAxis=graph.xLabel==='電流 (mA)';
    const ranges=kind==='phase' && graph.temperatureCriterion==='nmr-transition'
      ? (graph.phaseSources || []).flatMap(row=>{
          const r=row.temperatureRange,x=currentAxis?row.currentMA:row.fieldT;
          if(!validPoint(r)||r[0]>=r[1]||row.limitK!=null)return [];
          const line=series.find(s=>(!s.branch||s.branch===row.branch)&&
            s.points.some(([field,t])=>field===x&&r[0]<=t&&t<=r[1]));
          return line?[{...row,line}]:[];
        })
      : [];
    const yy = points.map(p => p[1]).concat(ranges.flatMap(row=>row.temperatureRange));
    if(onlyUnresolved)yy.push(0,1); // No numerical axis or y ticks are drawn.
    // Show the full-scale change even in a normal-state scan. Zooming a
    // narrow background to fill the frame can look like another transition.
    if(graph.noTransition && temperatureAxis){
      if(graph.yLabel==='規格化抵抗')yy.push(0,1);
      if(/^(χ′|規格化 M\/H)/.test(graph.yLabel))yy.push(-1,0);
    }
    const minX=Math.min(...xx);
    // Expand the first few time constants of the fastest relaxation. Keep the
    // same vertical scale and measured points as in the full-time plot.
    const maxTime=Math.max(...xx);
    const rates=recoveryFit ? series.map(s=>s.fit?.rate).filter(rate=>Number.isFinite(rate) && rate>0) : [];
    // A raw recovery has no fit yet. Zoom to the shortest acquired sweep,
    // without estimating T1 or introducing any new points.
    const shortest=rawRecovery && multiple ? Math.min(...series.map(s=>s.points.at(-1)?.[0]??Infinity)) : 0;
    const shortAxis=rates.length ? axis(0,Math.min(3/Math.max(...rates),maxTime*.4),5) :
      shortest>minX && shortest<maxTime/2 ? logAxis(minX,shortest) : null;
    const x = shortTime && shortAxis ? shortAxis : logX ? logAxis(minX,maxTime) : axis(minX, maxTime, 5);
    const thermalPlot=['knight','linewidth','t1rate','t1t','splitT'].includes(kind) || Boolean(graph.comparisonCategory);
    if(!logX && thermalPlot && minX===1.5 && x.lo<1.5){
      x.lo=1.5;
      x.ticks=[1.5,...x.ticks.filter(t=>t>1.5)];
    }
    const ymin=Math.min(...yy), ymax=Math.max(...yy,...marks.map(mark=>mark.y));
    // The same quantity can arrive as a single figure, a stored slide or an
    // overlay. Keep the physical percentages and map 0 to the top, like ZFC M.
    const shielding=graph.yLabel==='超伝導体積分率の目安 (%)';
    const y = shielding ? {lo:100,hi:0,ticks:[0,25,50,75,100],print:String} :
      logY ? logAxis(ymin,ymax) : axis(ymin,ymax,4);
    // Keep edge markers clear of all four spines. For a spectrum stack
    // only the vertical origin changes, never the relative intensities.
    // A temperature and figure number share the right margin. Leave room
    // for longer figure numbers without shrinking the labels on small screens.
    const rowSpace=stacked && !thumbnail && !graph.currentGroups
      ? Math.max(79,...traces.map(row=>16+10*(row.rowLabel?.length||0))) : 79;
    const left=stacked?38:70, right=stacked?480-rowSpace:457, derivativeTop=16, derivativeBottom=118;
    const laneHeight=unresolved.length*21;
    const frameTop=combined?derivativeBottom+19:16+(onlyUnresolved?0:laneHeight);
    const currentGroups=stacked && graph.currentGroups;
    const groupSpace=currentGroups?(thumbnail?5:23):0;
    const bottom=frameTop+(onlyUnresolved?laneHeight+34:stacked && !thumbnail?Math.max(190,series.length*(marks.length?36:29)+8):171)+2*groupSpace;
    const top=frameTop+(!marks.length?8:transitionKind && multiple?54:36);
    const yLabelCenter=(frameTop+bottom)/2;
    const inset=recoveryFit?0:8;
    const px = v => left + inset + fraction(x,v) * (right - left - inset*2);
    const rowHeight=(bottom-frameTop-8-2*groupSpace)/series.length;
    const foot=currentGroups&&!thumbnail?12:5;
    const baseline=i=>bottom-foot-series.findIndex(s=>s.index===i)*rowHeight-(i>=series.length/2?groupSpace:0);
    const py = stacked ? (v,i)=>baseline(i)-(v-ymin)/(ymax-ymin||1)*(rowHeight-(thumbnail?1:marks.length?16:4)):
      v => bottom - 8 - fraction(y,v) * (bottom - 8 - top);
    const phaseDiagram = kind==='phase';
    const pointsOnly = recoveryFit || graph.pointsOnly || phaseDiagram || combined || thermalPlot;
    // With widely separated T₁ values, highlighting alone leaves intermediate
    // sweeps compressed into a few pixels in both the full and short views.
    const separate=!thumbnail && !shortTime && multiple && rates.length>1 &&
      Math.max(...rates)>50*Math.min(...rates);
    const unseparated=(x,y,color)=>'<path d="M-4 -4L4 4M-4 4L4 -4" transform="translate('+x+' '+y+')" fill="none" stroke="'+color+'" stroke-width="2.4" stroke-linecap="round"/>';
    // For a lead card the key is placed beside the plot on small screens.
    // Build it from these same traces so fit, branch and point symbols match.
    const legendLabels=thumbnail?.legendLabels;
    const legendRows=legendLabels&&stacked?[...series].reverse():series;
    const entries=legendRows.map(({index,label,shortLabel,style,fit,points,fitPoints,unresolved}) => {
      const text=esc(thumbnail?shortLabel:label);
      const caption=phaseDiagram?text.replace(/^T([Nc])(?=（| )/,'T<sub>$1</sub>'):text;
      const dash = multiple && style.dash ? ' stroke-dasharray="' + style.dash + '"' : '';
      let swatch = recoveryFit ? recoveryMarker(style,15,6,1) : pointsOnly ? traceMarker(style,15,6) :
        '<path d="M1 6h28" fill="none" stroke="' + style.color + '" stroke-width="2.8"' + dash + '/>';
      if (multiple && !pointsOnly) swatch += traceMarker(style, 15, 6);
      if(legendLabels){
        if(currentGroups&&index<series.length/2)return '';
        const key=legendLabels[index]||label;
        if(stacked)swatch='<path d="M1 6h28" stroke="'+style.color+'" stroke-width="2.8"/>';
        if(!unresolved.length)return legendEntry(key,swatch);
        if(!points.length)return legendEntry(key+'・未分離',unseparated(15,6,style.color));
        return legendEntry(key+'（×は未分離）',traceMarker(style,8,6,.85)+unseparated(23,6,style.color));
      }
      const notes=graph.compactLegend?[]:marks.filter(mark=>mark.seriesIndex===index).map(annotationNote);
      if(index===0)notes.push(...upperMarks.map(annotationNote));
      const entry=(points.length?legendEntry(label,swatch,caption+
        (notes.length?'<span class="figure-temperatures">'+esc(notes.join(' ／ '))+'</span>':'')):'')+
        (unresolved.length?legendEntry(label+'・未分離',unseparated(15,6,style.color),caption+'・未分離'):'');
      if(!recoveryFit || thumbnail || !multiple)return entry;
      const detail=Number.isFinite(fit?.t1)?' · T₁ = '+Number(fit.t1.toPrecision(3))+' s':'';
      const scan=separate?' data-fit-scan="'+esc(JSON.stringify([points,fitPoints]))+'"':'';
      return '<button type="button" data-fit-focus="'+index+'" data-fit-detail="'+esc(label+detail)+'"'+scan+' aria-pressed="false">'+entry+'</button>';
    }).join('');
    let legend='<span class="figure-legend meta" role="group" aria-label="凡例">'+entries+'</span>';
    if(stacked && (graph.compactLegend || !marks.length))legend='';
    else if(!thumbnail && (stacked || series.length>5)){
      const label=recoveryFit?'回復曲線を選ぶ':stacked && marks.length?'ピーク位置を確認':'測定条件を見る';
      legend='<details class="plot-series"><summary>'+label+'</summary>'+legend+'</details>';
    }
    function ticksX(v,from,to){
      const xPos=px(v);
      return '<line x1="'+xPos+'" x2="'+xPos+'" y1="'+from+'" y2="'+to+'"/>'+
        '<path d="M'+xPos+' '+from+'v5M'+xPos+' '+to+'v-5" stroke="#293e48" stroke-width="1.35"/>';
    }
    const xTicks = x.ticks.map(v => {
      const xPos = px(v);
      return ticksX(v,frameTop,bottom)+(combined?ticksX(v,derivativeTop,derivativeBottom):'')+
        '<text stroke="none" x="' + xPos + '" y="'+(bottom+20)+'" text-anchor="middle">' + esc(thermalPlot && v===1.5 ? '1.5' : x.print(v)) + '</text>';
    }).join('');
    function yGrid(scale,toY) {
      return scale.ticks.map(v=>{
        const yPos=toY(v);
        return '<line x1="'+left+'" x2="'+right+'" y1="'+yPos+'" y2="'+yPos+'"/>'+
          '<path d="M'+left+' '+yPos+'h5M'+right+' '+yPos+'h-5" stroke="#293e48" stroke-width="1.35"/>'+
          '<text stroke="none" x="'+(left-7)+'" y="'+(yPos+4)+'" text-anchor="end"'+
            (scale.print(v).length>5?' textLength="39" lengthAdjust="spacingAndGlyphs"':'')+'>'+esc(scale.print(v))+'</text>';
      }).join('');
    }
    const divider=currentGroups?'<path class="current-divider" d="M'+left+' '+yLabelCenter+'H'+right+'" stroke="#899fa6" stroke-width="1.2"/>':'';
    let yTicks;
    if(currentGroups){
      const cx=(right+480)/2;
      yTicks=divider+'<g text-anchor="middle" stroke="none" font-size="16" font-weight="600">'+
        ['+5 mA','−5 mA'].map((label,i)=>'<text class="current-heading" x="'+cx+'" y="'+((i?yLabelCenter:frameTop)+17)+
          '" font-weight="750" fill="#193e45">'+label+'</text>').join('')+
        series.map(s=>'<text class="spectrum-row" fill="'+s.style.color+'" x="'+cx+'" y="'+(baseline(s.index)-rowHeight*.4+5)+
          '"'+(traces[s.index].rowLabel.includes('図')?' font-size="13"':'')+'><title>'+esc(s.label)+'</title>'+esc(traces[s.index].rowLabel)+'</text>').join('')+'</g>';
    }else yTicks=onlyUnresolved?'':stacked ? series.map(s=>{
      const short=traces[s.index].rowLabel;
      const position=short?'text-anchor="middle" x="'+(right+480)/2+'"':'x="'+(right+6)+'"';
      return '<text class="spectrum-row" stroke="none" fill="'+s.style.color+'" '+position+
        ' y="'+(baseline(s.index)-rowHeight*.22+4)+'">'+(short?'<title>'+esc(s.label)+'</title>'+esc(short):esc(s.label))+'</text>';
    }).join('') : yGrid(y,py);
    let derivativePanel='';
    if(combined){
      const values=derivative.map(p=>p[1]);
      if(graph.noTransition)values.push(0,upperLabel.includes('χ')?.32:3);
      const scale=axis(Math.min(...values),Math.max(...values),3);
      const toY=v=>derivativeBottom-7-(v-scale.lo)/(scale.hi-scale.lo)*(derivativeBottom-derivativeTop-(upperMarks.length?42:14));
      yTicks+=yGrid(scale,toY);
      const upperClass=upperLabel.includes('χ')?'ac-loss':'resistance-derivative';
      const upperPoints=slopes.length>1 ? slopes.map(({style,points})=>points.map(([t,v])=>
        traceMarker(style,px(t).toFixed(2),toY(v).toFixed(2),points.length>28?.88:1.08)).join('')).join('') :
        derivative.map(([t,v])=>'<circle cx="'+px(t).toFixed(2)+'" cy="'+toY(v).toFixed(2)+'" r="'+(derivative.length>55?2.9:3.7)+'"/>').join('');
      derivativePanel='<g class="'+upperClass+'" fill="'+traceStyles[2].color+'">'+frame(left,derivativeTop,right,derivativeBottom)+upperPoints+
        (thumbnail?'':'<text transform="translate(17 '+((derivativeTop+derivativeBottom)/2)+') rotate(-90)" text-anchor="middle" font-size="16">'+esc(upperLabel)+'</text>')+'</g>'+
        figureArrows(upperMarks,[{index:0,style:traceStyles[2],label:upperLabel}],px,toY,true);
    }
    const coords=(points,i)=>points.map(p=>px(p[0]).toFixed(2)+','+py(p[1],i).toFixed(2)).join(' ');
    const fits = recoveryFit ? series.map(s=>{
      let curve=s.fitPoints;
      if(shortTime && curve.at(-1)?.[0]>x.hi){
        curve=curve.filter(p=>p[0]<x.hi);
        const endpoint=Math.exp(-x.hi*s.fit?.rate);
        if(Number.isFinite(endpoint) && endpoint>0)curve.push([x.hi,endpoint]);
      }
      return '<polyline class="recovery-fit-line" data-fit-series="'+s.index+'" fill="none" stroke="'+s.style.color+
        '" stroke-width="1.65" stroke-linejoin="round" points="'+coords(curve)+'"/>';
    }).join('') : '';
    const rangeText=row=>(currentAxis?row.currentMA+' mA：':row.fieldT+' T：')+
      (row.line.branch==='af'?'TN ':row.line.branch==='sc'?'Tc ':'')+row.temperatureRange.join('～')+' K';
    const bars=ranges.map(row=>{
      const xpos=px(currentAxis?row.currentMA:row.fieldT), yLow=py(row.temperatureRange[0]), yHigh=py(row.temperatureRange[1]);
      return '<g class="phase-temperature-range"><title>'+esc(rangeText(row))+'</title><path fill="none" stroke="'+
        row.line.style.color+'" stroke-width="1.8" d="M'+xpos+' '+yLow+'V'+yHigh+
        'm-4 0h8M'+(xpos-4)+' '+yLow+'h8"/></g>';
    }).join('');
    const newPoint=(x,y)=>'<circle class="hearing-new-point" cx="'+x+'" cy="'+y+'" r="8.5" fill="none" stroke="#ba431e" stroke-width="2"><title>新しい結果</title></circle>';
    const unresolvedMarks=unresolved.map((s,i)=>{
      const y=(onlyUnresolved?frameTop+27:15)+21*i;
      return '<g class="unresolved-doublet" fill="'+s.style.color+'"><title>'+esc(s.label)+'・未分離</title>'+
        (thumbnail?'':'<text x="62" y="'+(y+5)+'" text-anchor="end" font-size="15">未分離</text>')+
        s.unresolved.map(v=>unseparated(px(v),y,s.style.color)+(s.addedUnresolved?.includes(v)?newPoint(px(v),y):'')).join('')+'</g>';
    }).join('');
    const lines = fits + bars + unresolvedMarks + series.map((s, i) => {
      const {style} = s, color = style.color;
      if(recoveryFit)return '<g class="recovery-measured-points" data-fit-series="'+s.index+'">'+s.points.filter(p=>p[0]<=x.hi).map(p=>
        recoveryMarker(style,px(p[0]).toFixed(2),py(p[1]).toFixed(2),multiple ? .81 : 1.03)).join('')+'</g>';
      if(slopePicker)return thumbnail && i ? '' :
        '<polyline data-sweep="'+i+'" display="'+(i?'none':'inline')+'" fill="none" stroke="'+series[0].style.color+
        '" stroke-width="2.8" stroke-linejoin="round" points="'+coords(s.points)+'"/>';
      if(stacked)return '<polyline class="spectrum-trace" fill="none" stroke="'+color+'" stroke-width="'+(thumbnail?1.45:2.05)+
        '" stroke-linejoin="round" points="'+coords(s.points,s.index)+'"/>';
      const visible=rawRecovery && shortTime?s.points.filter(p=>p[0]<=x.hi):s.points;
      const radius=phaseDiagram?5.2:visible.length>55?3:visible.length>30?3.6:4.5;
      const circles = multiple || (!pointsOnly && (spectrum || kind==='edc' || visible.length>125)) ? '' : visible.map(p =>
        '<circle cx="' + px(p[0]) + '" cy="' + py(p[1]) + '" r="' + radius + '" fill="' + color + '" stroke="#fff" stroke-width=".65"/>').join('');
      // Stagger markers so closely overlapping traces can still be identified.
      const stride = pointsOnly ? 1 : Math.max(1, Math.floor(visible.length / 5));
      const offset = Math.floor(i * stride / series.length);
      // Keep each plateau reading visible even when several temperatures overlap.
      // Use the full sweep's end so zooming never marks a truncated rise as a plateau.
      const tailStart=rawRecovery ? s.points.at(-1)[0]*.4 : Infinity;
      const markers = multiple ? visible.filter((p,j) => j % stride === offset || p[0]>=tailStart).map(p =>
        traceMarker(style, px(p[0]).toFixed(2), py(p[1]).toFixed(2),rawRecovery?.76:phaseDiagram?1.5:visible.length>28?1.08:1.32)).join('') : circles;
      const highlighted=markers+(s.added||[]).map(([a,b])=>newPoint(px(a),py(b))).join('');
      // On B4 resistance maps with unresolved transitions, only the
      // confirmed Tc points form a boundary. Limits stay as separate marks.
      if(phaseDiagram && graph.temperatureCriterion==='onset' && s.index===0 && visible.length>1 &&
         traces.some(row=>row.measurementLimit))
        return '<polyline class="phase-tc" fill="none" stroke="'+color+'" stroke-width="1.8" points="'+coords(visible)+'"/>'+highlighted;
      if (pointsOnly) return highlighted;
      const dash = multiple && style.dash ? ' stroke-dasharray="' + style.dash + '"' : '';
      const line='<polyline fill="none" stroke="' + color + '" stroke-width="2.8"' + dash + ' stroke-linejoin="round" points="' + coords(visible) + '"/>';
      return line + highlighted;
    }).join('');
    if (thumbnail) {
      const preview = '<svg class="figure-thumbnail" viewBox="'+(stacked?'29 8 381 ':'52 8 415 ')+(bottom+7)+'" aria-hidden="true" focusable="false">' +
        frame(left,frameTop,right,bottom) + divider + derivativePanel + lines + '</svg>';
      if(legendLabels)return {plot:preview,legend:entries};
      return comparison ? '<span class="comparison-preview">' + preview + legend + '</span>' : preview;
    }
    const yLabel=normalizedRate?'1/(T₁T) (s⁻¹ K⁻¹)':graph.yLabel==='規格化抵抗'?'規格化抵抗（無次元）':graph.yLabel;
    const scaleNote=graph.xLabel===host.AnalysisData.frequencyRatio?'f₀ は各磁場の基準周波数。横軸の 1 が基準です。':
      yLabel===host.AnalysisData.linewidthRatio?'各磁場で、半値全幅をその磁場の基準周波数 f₀ で割った値です。':
      normalizedRate?'緩和率 1/T₁ を測定温度 T で割った値。1/T₁ が T に比例すると、点は水平に並びます。':
      ratePlot?'温度 T と緩和率 1/T₁ を両対数表示。':rawRecovery?'回復時間は対数表示。':logY?'縦軸は対数表示。':
      currentGroups?'上段＋5 mA、下段−5 mA。色は温度別。':
      stacked?'各スペクトルは縦にずらして表示。':'';
    const refs=transitionKind?[...new Set(marks.filter(m=>['Tc','TN'].includes(m.label)).map(m=>m.label))]:[];
    const referenceNote=refs.length?'矢印の'+refs.join('・')+'は転移温度の参考値。':'';
    const fitKey=scaleNote||referenceNote?'<p class="recovery-fit-key">'+scaleNote+referenceNote+
      (recoveryFit?'記号は実測点、実線は exp(−t/T₁) のフィット。':'')+
      (skipped?(rawRecovery?'回復時間が0以下の点は省略しています。':'0以下の値は図から省略しています。'):'')+'</p>':'';
    const midpoint=ranges.every(({fieldT,currentMA,line,temperatureRange:[a,b]})=>
      line.points.some(([x,y])=>x===(currentAxis?currentMA:fieldT)&&Math.abs(y-(a+b)/2)<.0001));
    const phaseKey=ranges.length ? '今回の測定から絞れた範囲を表示。縦棒は転移を挟む測定温度の範囲、点は'+(midpoint?'その中点。':'各測定から見積もった転移温度。')
      : phaseDiagram && graph.temperatureCriterion==='onset' ? '相図の点は、抵抗が高温側から下がり始めるオンセット温度。' : '';
    const stepKey=(checks.some(c=>c.status==='absent')?'×は固定レンジで再現しなかった段差。':'')+
      (checks.some(c=>c.status==='unverified')?'▲は固定レンジでの確認が必要な段差。':'');
    const rangeKey=phaseKey?'<p class="phase-range-key">'+phaseKey+stepKey+'</p>':'';
    const fittedValues=recoveryFit && series.every(s=>s.fit && [s.fit.mInfinity,s.fit.t1,s.fit.rate].every(Number.isFinite)) ? fitTable(series) : '';
    const svg='<svg class="graph" style="display:block;width:100%;height:auto;background:#fff;color:#1d3537" viewBox="0 0 480 '+(bottom+55)+'" aria-label="' +
      esc(graph.name) + '" role="img"'+(logX?' data-x-scale="log"':'')+(logY?' data-y-scale="log"':'')+'><title>' + esc(graph.name) + '</title><desc>' +
      esc([graph.xLabel,scaleNote,referenceNote,shielding?'縦軸は上が0％、下が100％':'',combined?'上段は'+(upperLabel.includes('χ')?'':'規格化抵抗の温度変化率 ')+upperLabel:'',combined?'下段は'+yLabel:yLabel,...ranges.map(rangeText)].filter(Boolean).join(' / ')) + '</desc><g font-family="system-ui,sans-serif" font-size="14" fill="#385253">' +
      '<g stroke="#e7ecef" stroke-width=".8" style="paint-order:stroke"><g>' + xTicks + yTicks + '</g></g>' +
      derivativePanel+frame(left,frameTop,right,bottom)+lines+
      figureArrows(marks,series,px,py,combined,stacked,transitionKind)+
      '<text x="' + ((left + right) / 2) + '" y="'+(bottom+45)+'" text-anchor="middle" font-size="17">' + esc(graph.xLabel) +
      '</text><text x="0" y="0" transform="translate(17 '+yLabelCenter+') rotate(-90)" text-anchor="middle" font-size="16">' +
      (onlyUnresolved?'':esc(yLabel)) + '</text></g></svg>';
    if(shortTime || focusIndex!==null)return svg;
    if(slopePicker){
      const choices=series.map((s,i)=>'<option value="'+i+'">'+esc(s.label)+'</option>').join('');
      return '<div class="slope-picker"><label>表示する条件<select data-slope-temperature>'+choices+'</select></label>'+svg+'</div>';
    }
    if(recoveryFit || (rawRecovery && shortAxis)){
      const zoom=shortAxis && shortAxis.hi<x.hi;
      const button=zoom?'<button type="button" data-fit-zoom aria-pressed="false">短時間を拡大</button>':'';
      const plots='<div class="fit-plots">'+svg+(zoom?'<div class="fit-inset" hidden>'+chart(graph,false,true)+'</div>':'')+'</div>';
      const individual=separate?'<div class="fit-isolated" hidden></div>':'';
      const info=multiple && recoveryFit?'<output aria-live="polite">'+fitHint(separate)+'</output>':'';
      return '<div class="fit-inspector"><div class="fit-tools">'+button+info+'</div>'+plots+individual+fitKey+legend+fittedValues+'</div>';
    }
    return svg + fitKey + rangeKey + legend;
  }

  const fitHint=separate=>separate?'凡例を押すと個別表示':'凡例を押すと系列を強調';

  // View-local changes never edit the notebook, submitted figures or a past talk.
  function inspectFigure(control) {
    if(control.hasAttribute('data-slope-temperature')){
      for(const line of control.closest('.slope-picker').querySelectorAll('[data-sweep]')){
        line.setAttribute('display',line.dataset.sweep===control.value?'inline':'none');
      }
      return;
    }
    const panel=control.closest('.fit-inspector');
    const on=control.getAttribute('aria-pressed')!=='true';
    if(control.hasAttribute('data-fit-zoom')){
      const selected=panel.querySelector('[data-fit-scan][aria-pressed="true"]');
      if(selected)return inspectFigure(selected);
      control.setAttribute('aria-pressed',String(on));
      control.textContent=on?'全時間に戻す':'短時間を拡大';
      panel.querySelector('.fit-plots > svg').style.display=on?'none':'block';
      panel.querySelector('.fit-inset').hidden=!on;
      return;
    }
    for(const entry of panel.querySelectorAll('[data-fit-focus]'))entry.setAttribute('aria-pressed',String(on && entry===control));
    for(const line of panel.querySelectorAll('[data-fit-series]')){
      const chosen=line.dataset.fitSeries===control.dataset.fitFocus;
      line.classList.toggle('fit-highlight',on && chosen);
      line.classList.toggle('fit-faded',on && !chosen);
      if(on && chosen && line.ownerSVGElement)line.parentNode.append(line);
    }
    const individual=panel.querySelector('.fit-isolated');
    if(individual){
      const zoom=panel.querySelector('[data-fit-zoom]');
      panel.querySelector('.fit-plots').hidden=on;
      individual.hidden=!on;
      if(zoom)zoom.textContent=on?'全系列に戻す':zoom.getAttribute('aria-pressed')==='true'?'全時間に戻す':'短時間を拡大';
      if(on){
        const [points,fitPoints]=JSON.parse(control.dataset.fitScan);
        individual.innerHTML=chart({name:control.dataset.fitDetail,xLabel:'回復時間 (s)',yLabel:'[M(∞) − M(t)] / M(∞)',
          recoveryFitVersion:1,series:[{points,fitPoints}]},false,false,Number(control.dataset.fitFocus));
      }else individual.replaceChildren();
    }
    panel.querySelector('output').textContent=on?control.dataset.fitDetail:fitHint(!!individual);
  }

  // The left side of each instrument drawing identifies the method; the right
  // side shows the setting this command changes, before any data is collected.
  const resistanceCircuit =
    '<rect x="7" y="23" width="45" height="9" rx="2" fill="#edc876" stroke="#8e672e"/>' +
    '<path d="M20 26V10h4m12 0h4v16M12 28v16h12m12 0h12V28"/>' +
    '<g fill="#fff"><circle cx="30" cy="10" r="6.5"/><circle cx="30" cy="44" r="6.5"/></g>' +
    '<g fill="currentColor" stroke="none" font-family="system-ui,sans-serif" font-size="9" font-weight="750" text-anchor="middle">' +
    '<text x="30" y="13">V</text><text x="30" y="47">I</text></g>';
  const nmrCoil =
    '<path d="M16 8h29v7H16z" fill="#dbe7f6"/><path d="M16 39h29v7H16z" fill="#efdad0"/>' +
    '<rect x="8" y="24" width="44" height="7" rx="3.5" fill="#edc876" stroke="#8e672e"/>' +
    '<path d="M6 18h9c4 0 5 18 8 18s-2-17 1-17 5 17 8 17-2-17 1-17 5 17 8 17-2-17 1-17h10"/>';
  const settingsGlyphs = {
    prep:'<path d="M15 4v15m-6-6 6 6 6-6M5 22v6h20v-6"/>',
    initial:'<path d="M5 24h21m-5-4 5 4-5 4M7 18V7m6 11v-6m6 6V7m6 11v-6"/>',
    repeat:'<path d="M5 15a10 10 0 0 1 17-7l3 3m0-7v7h-7M25 17a10 10 0 0 1-17 7l-3-3m0 7v-7h7"/>',
    field:'<path d="M5 6h7v12a3 3 0 0 0 6 0V6h7v12a10 10 0 0 1-20 0ZM5 11h7m6 0h7"/>',
    sample:'<path d="m4 12 8-5 8 5-8 5Zm8 5v6l-8-5v-6m15 2 8 5-8 5-6-4m6 4v5l8-5v-5"/>',
    fine:'<circle cx="12" cy="13" r="9"/><path d="m19 20 7 7M8 11v4m4-5v6m4-5v4"/>',
    range:'<path d="M4 23a11 11 0 1 1 22 0ZM15 21l7-8M7 18l2 1m4-8 1 2m6 0-1 2"/>',
    spectrum:'<path d="M3 25h25M4 23h6c4 0 4-16 6-16s2 16 6 16h5"/>',
    t1:'<path d="M3 5v20h25M5 23C9 12 14 8 27 8"/>'
  };

  function previewBox(kind, description, picture, caption) {
    return '<span class="research-preview research-preview-' + kind + '" role="img" aria-label="' + esc(description) +
      '">' + picture + '<span class="research-preview-caption">' + esc(caption) + '</span></span>';
  }

  function measurementPreview(s, o, mode) {
    const nmr = s.research.topic === 'nmr';
    const settings = o.settings || {};
    const sample = '試料' + (settings.sample || 'A');
    const captions = {
      prep:'装置を準備', initial:nmr ? '周波数掃引' : '温度掃引', repeat:'同じ設定',
      field:Number.isFinite(settings.fieldT) ? settings.fieldT.toFixed(1) + ' T' : '磁場を変更',
      sample, fine:'細かい温度刻み', range:settings.changed ? '固定レンジ' : '自動レンジ'
    };
    const glyph=mode==='config'?(nmr?settings.method:'initial'):mode;
    const caption=mode==='config'?(nmr?(settings.method==='t1'?'飽和回復':'スペクトル'):'温度掃引'):captions[mode];
    if (!settingsGlyphs[glyph]) return '';
    const svg = '<svg aria-hidden="true" focusable="false" viewBox="0 0 100 54"><g fill="none" stroke="currentColor" ' +
      'stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' + (nmr ? nmrCoil : resistanceCircuit) +
      '<path d="M60 6v42" stroke="#c1d2db" stroke-width="1"/>' +
      '<g transform="translate(64 11)" stroke-width="2.15">' + settingsGlyphs[glyph] + '</g></g></svg>';
    const method = nmr ? 'NMRコイルと試料の模式図' : '電流源と電圧計をつないだ四端子抵抗測定の模式図';
    return previewBox('instrument', [method, caption, settings.label].filter(Boolean).join('、'), svg, caption);
  }

  function pendingPreview(compare) {
    const picture = compare ?
      '<rect x="27" y="8" width="30" height="32" rx="3"/><rect x="39" y="15" width="30" height="32" rx="3" fill="#fafcfb"/>' +
      '<path d="m45 25 2 2 4-5m4 4h8m-18 9 2 2 4-5m4 4h8"/>' :
      '<path d="M27 12v30h48M37 15v4m9-4v4m9-4v4m9-4v4" />';
    const svg = '<svg aria-hidden="true" focusable="false" viewBox="0 0 100 54"><g stroke="currentColor" stroke-width="2.2" ' +
      'fill="none" stroke-linecap="round" stroke-linejoin="round">' + picture + '</g></svg>';
    const label = compare ? '測定を選択' : '測定データ待ち';
    return previewBox('pending', label, svg, label);
  }

  function researchPreview(s, o) {
    const [prefix, action, ...args] = String(o.id).split(':');
    if (prefix !== 'r') return '';
    if (action === 'prep' || action === 'measure') return measurementPreview(s, o, action === 'prep' ? 'prep' : args[0]);
    if (action === 'compare' || action === 'analysis') return pendingPreview(action === 'compare');
    if (!['single', 'pair', 'slope','knight','t1rate','linewidth','t1t','splitT','splitH'].includes(action)) return '';
    const sources = args.map(id => s.research.raw.find(item => item.id === Number(id))).filter(Boolean);
    const first = sources[0];
    if (!first) return pendingPreview(action === 'pair');
    const comparing = action === 'pair' && sources.length > 1;
    const derived=action==='pair' && (args[0]==='knight' || args[0]==='t1rate');
    if(derived && !o.preview)return pendingPreview(true);
    if(action==='splitH')return previewBox('plot','比較するスペクトルの一例',chart(rawFigure(first),true),'測定'+first.id+'ほか');
    if(action==='t1t'){
      const rate=s.research.graphs.find(g=>g.key==='t1rate:'+first.id);
      return rate?previewBox('plot',rate.name,chart(rate,true),'測定'+first.id+'の緩和率'):pendingPreview(false);
    }
    const graph = o.preview || (comparing ? {kind:'pair', sourceIds:sources.map(raw => raw.id),
      xLabel:first.xLabel, yLabel:first.yLabel, tcCriterion:s.flags?.analysisIdea?'peak':'onset',
      series:sources.map(raw => ({label:raw.label, points:raw.points}))} : rawFigure(first));
    const picture = chart(graph, true);
    if (!picture) return pendingPreview(false);
    const caption = comparing ? sources.length + '件の比較' : '測定' + first.id + 'のデータ';
    const description = [o.preview?.name || '取得した測定データ', ...sources.map(raw => measurementLabel(raw.label, raw.id)), graph.xLabel, graph.yLabel];
    return previewBox('plot', description.filter(Boolean).join('、'), picture, caption);
  }

  // Keep the explanation usable in a compact dialogue and in the notebook.
  // Each applied term stays together on narrow screens. Older records may
  // carry only a total, in which case there is no breakdown to display.
  function levelReason(text) {
    if(!text || typeof text!=='string')return '';
    const terms=text.split('　').filter(Boolean).map(entry=>
      '<span class="level-term">'+esc(entry).replace(/([+−-]\d+|Lv\.\d+)$/,'<b>$1</b>')+'</span>');
    return '<span class="level-reason"><span class="level-label">Lv.の内訳</span>'+terms.join(' ')+'</span>';
  }

  function levelBadge(level) {
    const rank=Number(level);
    const valid=Number.isSafeInteger(rank) && rank>=1;
    return '<span class="figure-level'+(valid && rank>10?' figure-level-high':'')+'" data-figure-level="'+(valid?rank:0)+'" role="img" aria-label="図のレベル '+(valid?rank:'不明')+'">Lv.<b>'+(valid?rank:'―')+'</b></span>';
  }

  function figureType(graph) {
    if(graph.kind==='phase'){
      const runs=(graph.sourceIds||[]).filter(Number.isInteger).sort((a,b)=>a-b);
      return '相図 · '+graph.conditionCount+'条件'+(runs.length?' · 測定'+runs.join('・')+'から作成':'');
    }
    if(graph.kind==='knight')return '単独図（ナイトシフトの温度依存性）';
    if(graph.kind==='linewidth')return '単独図（スペクトル線幅の温度依存性）';
    if(graph.kind==='t1rate')return '単独図（1/T1の温度依存性）';
    if(graph.kind==='t1t')return '単独図（1/(T₁T)の温度依存性）';
    if(graph.resistanceTrace)return '電気抵抗と温度微分';
    if(graph.kind==='splitT')return '単独図（分裂幅の温度依存性）';
    if(graph.kind==='splitH')return '分裂幅の磁場依存性 · '+graph.sourceIds.length+'磁場';
    if(graph.kind==='pair' || graph.key?.startsWith('pair:')) {
      const count = graph.sourceIds?.length || graph.series?.length || String(graph.key || '').split(':').length - 1;
      const quantity={knight:'ナイトシフト K(T)・',t1rate:'1/T₁(T)・'}[graph.comparisonCategory] || '';
      return count ? '比較図（' + quantity + count + '件の測定）' : '比較図';
    }
    if(graph.key?.startsWith('slope:'))return '単独図（変化率）';
    return '単独図';
  }

  function figureCard(graph,index,caption='',observation='') {
    const finding=Research.shoulderFinding(graph);
    return '<article class="item-card figure-card"><header class="figure-card-head"><div><p class="meta">図 '+(index+1)+' · '+esc(figureType(graph))+
      (caption?' · '+esc(caption):'')+'</p><h3>'+esc(graph.name)+'</h3></div>'+levelBadge(graph.level)+'</header>'+levelReason(graph.levelReason)+chart(graph)+
      (observation?'<p class="observation-note">'+esc(observation)+'</p>':'')+
      (graph.anomalyNote?'<p class="observation-note"><strong>異常を発見</strong>　'+esc(graph.anomalyNote)+'</p>':'')+
      (finding?'<p class="observation-note">'+esc(finding.text)+'</p>':'')+'</article>';
  }

  // The decision is sampled on submission. Never reveal it before the
  // editor's email, even if the player opens the notebook during that week.
  function submissionStatus(s) {
    const r=s.research, sub=r.submission;
    const journal=sub?.journal||r.journal||'論文';
    const report=sub?.notified ? host.MPaper?.b4Result?.(s) : null;
    const status=sub?.cakeCelebrated?'published':report?.value;
    const label=({major:'大幅修正',minor:'軽微な修正',rejected:'不採択',accepted:'採択・掲載待ち',
      published:'掲載済み'})[status]||(sub?.report?'返事待ち':'投稿済み');
    const next=s.route?'進学したら、':'先生と相談して、';
    const hint=({
      major:next+'査読者の指摘を一つずつ検討しよう。',
      minor:next+'原稿を直して返答書をまとめよう。',
      rejected:next+'次の投稿先を考えよう。',
      accepted:'採択の連絡が来た。オンラインでの掲載が楽しみだ。',
      published:'論文が掲載された。著者欄に自分の名前がある！'
    })[status]||'原稿を投稿した。編集部からの連絡を待とう。';
    const distinction=status==='published'&&sub.editorsChoice?'　★ Editors’ Choice':'';
    return {label, summary:journal+'　'+label+distinction, hint, note:status==='published'?'':report?.note||''};
  }

  function notebook(s) {
    const r = host.Research.summary(s);
    const publication=r.submitted?submissionStatus(s):null;
    const nmr=s.research.topic==='nmr';
    let next = '';
    const actionWeek=s.pending ? s.pending.start+s.pending.weeks : s.week;
    const deadline=Research.thesisDeadline(s,actionWeek);
    const plan=WeekEvents.researchPlan(s);
    const mentor=Research.measureAdvice(s);
    const available=s.phase==='end'?0:Math.max(0,52-actionWeek-(deadline && !r.thesis?2:0));
    const future=[];
    const deferPlan=plan && !plan.done && plan.weeks>available;
    if(deferPlan)future.push(plan.first?(available===1&&!s.pending?'今週できるのは'+plan.first+'まで。再測定の結果を解析し、':plan.first+'と解析を済ませ、')+plan.task:plan.task);
    if(mentor && available<2)future.push(mentor.task);
    const advice=!deadline && available>=2 ? mentor : null;
    const afterTalk=s.week>WeekEvents.weeks.thesis;
    const ready=r.thesis && !s.flags.delivered;
    const reminder=afterTalk?'卒論は書き上がった。今週の行動を選ぶ前に、先生に提出できる。提出しても今週の予定はそのままだ。':
      '卒論は書き上がった。発表が終わったら先生に渡そう。';
    if (s.phase === 'end') next = '一年間の測定と、そこから作った図をまとめました。';
    else if (s.week<=WeekEvents.weeks.taPresentation && !s.flags.taPresented && !s.flags.taObserved) next = '7月第1週の論文紹介　'+Campus.taPlan(s).hint;
    else if (s.week < 27 || !r.theme) next = '10月にテーマを決めたら、ここに測定の記録を残そう。';
    else if (deadline) next=deadline;
    else if (ready && afterTalk) next=reminder;
    else if (r.graphs.length >= 3 || r.paper || r.submitted) {
      next=publication?.hint||Research.manuscriptAdvice(s,actionWeek).text;
      if(ready)next+=' '+reminder;
    }
    else if (s.flags.delivered) next=s.flags.conference && s.week<=WeekEvents.weeks.conference?
      '卒論を提出した。学会で一番伝えたいことを、もう一度整理しておこう。':
      '卒論を提出した。最初の測定からここまで、ずいぶんいろんなことを試したなあ。';
    else if (ready) next=reminder;
    else if (!r.data.length) next = !s.research.prepared ? 'まずは装置を準備しよう。' :
      nmr ? '準備ができた。磁場と測定精度を決めて、最初のNMR信号を探そう。' : '準備ができた。試料と測定条件を決めて、最初のデータを取ろう。';
    else if (!r.graphs.length) next = 'データが取れた。まずはグラフにしてみよう。';
    else if (r.graphs.length === 1) next = (r.slides?'':'この図で発表の準備を始めよう。')+'卒論にはもう1枚必要だ。次は何を比べてみよう？';
    else next = '卒論に使える図がそろった。どちらを先に見せると伝わるかな？';
    // A single analysis can produce several figures. Keep comparisons and
    // phase diagrams with their own entries below the individual runs.
    const figureNumbers=new Map();
    r.graphs.forEach((g,i)=>{
      if(g.sourceIds?.length>1 || ['pair','phase'].includes(g.kind))return;
      const id=g.sourceIds?.[0] ?? Number(g.key?.match(/^single:(\d+)$/)?.[1]);
      if(!Number.isInteger(id))return;
      if(!figureNumbers.has(id))figureNumbers.set(id,[]);
      figureNumbers.get(id).push(i+1);
    });
    let phaseGuide='';
    if(nmr && !plan && !deadline && !advice && r.graphs.length && !r.graphs.some(g=>g.kind==='phase') && s.phase!=='end' && !s.flags.delivered){
      phaseGuide='磁場を変えると、転移温度はどれくらい動くだろう。';
    }
    const records = r.data.map((label, i) => {
      const raw = s.research.raw[i], note = Research.shoulderNote(raw);
      const figures = figureNumbers.get(raw.id);
      return '<li><details class="measurement-record" data-raw-id="'+esc(raw.id)+'"><summary><span class="measurement-row"><span>' +
        esc(measurementLabel(label, raw.id)) + '</span><small>' +
        (figures ? '図' + figures.join('・') : '未解析') + '</small></span></summary>' +
        '<div class="raw-data-plot"></div>'+(note ? '<p class="observation-note">' + esc(note) + '</p>' : '') + '</details></li>';
    }).join('');
    const chosen = WeekEvents.representativeFigure(s);
    const defense=chosen && s.flags.defenseEdition;
    const defenseEdition=defense?'<details class="note"><summary><b>卒論発表で選んだ一枚（図'+(chosen.index+1)+'）</b></summary>'+
      figureCard(defense,chosen.index,'卒論発表時',defense.observation)+'</details>':
      chosen?'<p class="note">卒論発表に使った図は、現在の版のみ残っています。</p>':'';
    const submission=s.research.submission;
    const draft=s.research.paperEdition;
    const manuscript = (submission || draft)?.figures?.map(g=>g.key) || s.research.paperFigures || [];
    let submittedEdition='';
    if(submission){
      const charts=submission.figures||[];
      const figures=charts.map((g,i)=>figureCard(g,i,'投稿版',g.observation)).join('');
      submittedEdition='<details class="note" id="submitted-paper"><summary><b>投稿した論文の図（'+charts.length+'枚）</b></summary>'+
        '<p>'+esc(date(submission.week))+' 投稿 · '+esc(publication?.summary||submission.journal)+' · 原稿 Lv.'+esc(submission.level||r.paper)+'</p>'+levelReason(submission.levelReason)+
        (publication?.note?'<p><b>編集部からのメール</b>　'+esc(publication.note)+'</p>':'')+
        '<div class="card-grid">'+figures+'</div></details>';
    }else if(draft){
      const figures=Research.manuscriptFigures(s.research).filter(Boolean);
      const version=draft.week===null?'原稿に使った図':date(draft.week)+'に完成した原稿の図';
      submittedEdition='<details class="note"><summary><b>原稿に載せた図（'+figures.length+'枚）</b></summary>'+
        '<p>'+esc(version)+' · 原稿 Lv.'+esc(draft.level)+'</p>'+levelReason(draft.levelReason)+
        '<div class="card-grid">'+figures.map((g,i)=>figureCard(g,i,'原稿版',g.observation)).join('')+'</div></details>';
    }else if(r.submitted){
      submittedEdition='<p class="note" tabindex="-1" id="submitted-paper">投稿時の図は、現在の版のみ残っています。</p>';
    }
    const graphs = r.graphs.map((graph,i) => {
      const labels = [];
      if(chosen?.index===i)labels.push('卒論発表の代表図の最新版');
      const position=manuscript.indexOf(graph.key);
      if(position>=0 && submission)labels.push('投稿図'+(position+1)+'の最新版');
      else if(position>=0 && r.paper && !r.submitted)labels.push('原稿図'+(position+1)+'の最新版');
      return figureCard(graph,i,labels.join(' · '),graph.observation);
    }).join('');
    const methods=[];
    const knows=(key,flag)=>host.LabIdeas?.has(s,key)??s.flags?.[flag];
    if(!nmr && knows('slope','analysisIdea'))methods.push('抵抗と温度微分 dR/dT を上下に並べて作図。');
    if(nmr && knows('linewidth','linewidthIdea'))methods.push('スペクトルから半値全幅の温度依存性も作図。');
    if(nmr && knows('t1t','t1tIdea'))methods.push('緩和率を温度で割って、1/(T₁T) も作図。');
    const taDeck=s.flags.taSlide===1?'<details class="note"><summary><b>前期の論文紹介　スライド Lv.1'+(s.flags.taPresented?'　発表済み':'')+'</b></summary>'+
      '<figure class="end-figure"><figcaption><span>輪読の論文より</span><strong>'+esc(Campus.taFigure.name)+'</strong></figcaption>'+
      chart(Campus.taFigure)+'</figure></details>':'';
    const techniques=methods.length?'<details class="note"><summary>身につけた解析・作図のコツ</summary>'+
      methods.map(t=>'<p>'+esc(t)+'</p>').join('')+'</details>':'';
    const made = [];
    if (s.research.retakeSlides) made.push('卒論再発表専用スライド Lv.1');
    if (r.slides) made.push('スライド Lv.' + r.slides);
    if (s.flags?.delivered) made.push('卒論 提出済');
    else if (r.thesis) made.push('卒論 完成・未提出');
    if (r.paper) made.push('論文原稿 Lv.' + r.paper);
    if (publication) made.push(publication.summary);
    const months = new Map();
    for (const entry of (s.history || []).slice().reverse()) {
      const month = host.G.monthWeek(entry.week).index;
      if (!months.has(month)) months.set(month, []);
      const lines = (entry.lines || []).filter(v => typeof v === 'string');
      const title = entry.title || lines.shift() || '';
      months.get(month).push('<details class="schedule-row"><summary>' + esc(date(entry.week)) + (title ? '　' + esc(title) : '') +
        '</summary>' + (lines.length ? '<ul>' + lines.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>' : '') + '</details>');
    }
    const log = Array.from(months, ([month, entries], index) =>
      '<details class="note notebook-month"' + (index === 0 ? ' open' : '') + '><summary><b>' +
      ((month + 3) % 12 + 1) + '月</b>（' + entries.length + '件）</summary><div class="timeline">' +
      entries.join('') + '</div></details>').join('');
    const later=future.length?'<div class="notebook-target"><b>今後の研究課題</b>'+
      future.map(task=>'<p>'+esc(task)+'</p>').join('')+'</div>':'';
    const fixedPlan=plan && !deferPlan?
      '<div class="notebook-target"><b>中間発表で決めたこと'+(plan.done?'　✓ 確認済み':available===1 && !s.pending?'　今週できる':'')+'</b><p>'+esc(plan.text)+'</p></div>':'';
    const thought='<p>'+esc(next)+'</p>';
    const priority=deadline || (ready && afterTalk);
    return '<div class="stack"><div><p class="meta">卒業研究</p><h2>' + esc(r.theme || 'テーマ選定前') +
      '</h2>'+(priority?thought+fixedPlan:fixedPlan+thought)+(phaseGuide?'<p>'+esc(phaseGuide)+'</p>':'')+
      (advice?'<p class="measure-advice">'+esc(advice.text)+'</p>':'')+later+'<div>'+tags(made)+'</div></div>' +
      taDeck+techniques+(records ? '<details class="note"><summary>測定データ（全' + r.data.length + '件）</summary>' +
        '<p>測定名を押すと、元のデータを確認できます。</p>'+
        '<ul class="measurement-list">' + records + '</ul></details>' : '') +
      defenseEdition+submittedEdition+
      (graphs ? '<div><h3>解析した図</h3><div class="card-grid">' + graphs + '</div></div>' : '') +
      (log ? '<div><h3>週間記録</h3><div class="timeline">' + log + '</div></div>' : '') + '</div>';
  }

  function calendar(s, compact = false) {
    const start = Math.max(0, s.week);
    if (start >= 52) return '<p class="note">この年度の日程は終了しました。</p>';
    const end = compact ? Math.min(52, start + 5) : 52;
    let result = '';
    let monthRows = [];
    let monthHead = -1;
    function closeMonth() {
      if (!monthRows.length) return;
      const month = host.G.monthWeek(monthHead).index + 4;
      const normalized = month > 12 ? month - 12 : month;
      if (compact) result += monthRows.join('');
      else result += '<details class="note"' + (monthHead < start + 4 ? ' open' : '') + '><summary><b>' +
        normalized + '月</b></summary><div class="timeline">' + monthRows.join('') + '</div></details>';
      monthRows = [];
    }
    for (let w = start; w < end; w++) {
      if (monthHead < 0 || host.G.monthWeek(w).index !== host.G.monthWeek(monthHead).index) { closeMonth(); monthHead = w; }
      const entries = host.G.calendar(w, s) || [];
      const day = esc(date(w));
      const label = entries.length ? entries.map(esc).join('・') : '通常週';
      monthRows.push('<div class="schedule-row"><span class="meta">' + day +
        (w === start ? ' · 今週' : '') + '</span><div>' + label + '</div></div>');
    }
    closeMonth();
    return '<div class="timeline">' + result + '</div>';
  }

  function renderGraphs(root,s) {
    for(const row of root.querySelectorAll('details[data-raw-id]')){
      row.ontoggle=()=>{
        const plot=row.querySelector('.raw-data-plot');
        if(!row.open || plot.firstChild)return;
        const raw=s.research.raw.find(item=>String(item.id)===row.dataset.rawId);
        if(raw)plot.innerHTML=chart(rawFigure(raw)) || '<p>この測定には表示できる測定点がありません。</p>';
      };
    }
  }
function measurementControl(field,selection){
 const key=esc(field.key), label=esc(field.label);
 const choices=field.options;
 if(['fieldT','field','pressure'].includes(field.key)){
   const options=choices.map(({value,label},index)=>'<option value="'+index+'"'+(value===selection?' selected':'')+'>'+esc(label)+'</option>').join('');
   return '<label class="measure-field"><span>'+label+'</span><select data-measure-field="'+key+'">'+options+'</select></label>';
 }

 return '<fieldset class="measure-field"><legend>'+label+'</legend><div class="measure-options">'+choices.map(({value,label},index)=>
   '<label><input type="radio" name="measure-'+key+'" data-measure-field="'+key+'" value="'+index+'"'+(value===selection?' checked':'')+'>'+
   '<span>'+esc(label)+'</span></label>').join('')+'</div></fieldset>';
}
  // Describe only the selected approach. Other active advice still applies in either mode.
  function researchApproach({action,key,on,note,method='',extra=''}) {
    const description=on?note:'いつもの手順で進める。性格による追加効果はない。';
    const toggle=(id,label,pressed)=>'<button type="button" data-do="'+action+'" data-id="'+id+'" aria-pressed="'+Boolean(pressed)+'">'+esc(label)+'</button>';
    return '<div class="research-approach"><div class="approach-row"><strong id="approach-title">研究の進め方</strong>'+
      '<div class="approach-switch" role="group" aria-labelledby="approach-title" aria-describedby="approach-effect">'+
      toggle('usual','いつも通り',!on)+toggle('personal','性格を活かす（'+key+'）',on)+'</div></div>'+
      '<p id="approach-effect" aria-live="polite" aria-atomic="true"><b>'+esc(on?method||key:'いつも通り')+'</b>'+esc(description)+
      (extra?'　'+esc(extra):'')+'</p></div>';
  }
  function precisionHint(mode){
    if(mode==='spectrum')return '近いピークを見分けやすい分、標準より測定が難しい。';
    if(mode==='t1')return '低温での回復の変化を詳しく追える分、標準より測定が難しい。';
    return '細かな変化を拾える分、標準より測定が難しい。';
  }
  host.Views = {skillRank,skillGuide,researchApproach,relaxationKind,submissionStatus,precisionHint,measurementControl,status, gradStatus, member, bag, notebook, calendar, renderGraphs, chart, traceStyle, legendEntry, inspectFigure, rawFigure, levelBadge, levelReason, figureType, figureCard, researchPreview};
})(globalThis);

