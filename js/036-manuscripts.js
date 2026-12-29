
// Manuscripts, editorial decisions and published work. Dates are relative to M1 April week 1.
(function(){
'use strict';
const journals=[
  ['JPSJ',4,[0,0,0,0],'J. Phys. Soc. Jpn.'],['PRB',4,[0,0,0,0],'Phys. Rev. B'],
  ['PRL',7,[30,20,10,0],'Phys. Rev. Lett.'],['Nature Communications',10,[50,40,30,20]],
  ['Science Advances',12,[50,40,30,20]],['Nature Physics',14,[50,40,30,20]],
  ['Nature',17,[70,60,50,40]],['Science',17,[70,60,50,40]]
];
const journal=name=>journals.find(j=>j[0]===name||(j[3]&&j[3]===name));
const labels={draft:'執筆中',review:'査読中',major:'大幅修正',minor:'軽微な修正',accepted:'採択・掲載待ち',published:'掲載済み',rejected:'別誌を検討中'};
// Display the decision actually delivered, after any correction to the
// preliminary report. Keep the manuscript's workflow status separate.
const decisions={
  minor:{en:'Minor revision',ja:labels.minor},
  major:{en:'Major revision',ja:labels.major},
  accepted:{en:'Accepted',ja:'採択'},
  rejected:{en:'Rejected',ja:'不採択'},
  desk:{en:'Desk reject',ja:'外部査読前の不採択'}
};
function decision(value,desk=false){
  const code=value==='rejected'&&desk?'desk':value;
  if(Object.hasOwn(decisions,code))return {code,...decisions[code]};
}
function reviewScene(q,m){
  if(q.reviewVerdict)return decision(q.reviewVerdict);
  if(q.actor&&q.title?.endsWith('　共著')){
    // A pending older coauthor reply identified the paper in the dialogue.
    const p=m?.papers?.find(p=>!p.first&&p.journal+'　共著'===q.title&&
      jointAuthor(p)===q.actor&&q.text?.includes('「'+p.title+'」'));
    return p&&decision(p.status,p.report?.desk);
  }
  // Ver.38 stored a first-author reply as a speakerless scene with the
  // journal and verdict in the title. Read that scene without re-rolling it.
  if(q.actor||!q.title)return;
  const [name,label]=q.title.split('　');
  if(!label||!journal(name))return;
  const code=Object.keys(decisions).find(k=>decisions[k].en===label||labels[k]===label);
  if(code)return {...decision(code,q.text?.includes('外部査読に進めない')),title:name+'　編集部からのメール'};
}
// Saved progress 4 means a finished paper. Keep that marker for older games.
// A continued theme owns one set of figures, but the two manuscripts
// keep separate, stable paper indices (also used by the dissertation).
function manuscript(m,i){
  const prior=m.projects[i]?.priorManuscript;
  const next=m.papers.find((p,k)=>p.first&&p.project===i&&k!==prior);
  const original=m.papers[prior];
  if(original?.status==='rejected'&&(!next||activePaper(next)||m.projects[i].editOriginal))return original;
  return next;
}
const lead=(s,i)=>manuscript(s.m,i);
function revision(m,i){
  const pending=p=>p?.first&&p.project===i&&['major','minor'].includes(p.status);
  const selected=m.papers[m.projects[i]?.reviewFocus];
  return pending(selected)?selected:m.papers.find(pending);
}
function otherDraft(m,i){
  if(m.projects[i]?.priorManuscript==null)return;
  const current=manuscript(m,i);
  return m.papers.find(p=>p.first&&p.project===i&&p!==current&&['draft','rejected'].includes(p.status));
}
function editableProjects(m){
  return m.projects.map((_,i)=>i).filter(i=>{
    const p=manuscript(m,i);
    return !p||['draft','rejected'].includes(p.status);
  });
}
function editorIndex(m,editable=editableProjects(m)){
  return [m.paperFocus,m.active,...editable].find(i=>editable.includes(i));
}
// Returning to a previous notebook must not change the chosen doctoral
// project, its deadlines, or the editor of a different manuscript.
function returningAuthor(m,deliveredOnly=false){
  if(!m.doc||m.done)return;
  let preserve;
  for(const [i,t] of m.projects.entries()){
    if(t.priorManuscript!=null||t.doctoralContinuation||
       !(t.origin==='master'||t.origin==='b4'&&m.lab==='home'))continue;
    const delivered=m.lab==='theory'&&t.experiments?.some(d=>d?.w===m.w);
    if(deliveredOnly&&!delivered)continue;
    if(!t.data?.some(d=>d.analyzed&&d.w>104&&d.w<=m.w)&&
       !t.experiments?.some(d=>d?.w>104&&d.w<=m.w))continue;
    const p=manuscript(m,i);
    if(!activePaper(p)||p.followupPaper||doctoralEvidence(m,p))continue;
    // Preserve the previous writing target even before its first draft exists.
    // If no project was editable, let the usual ordering pick a new one.
    if(delivered&&preserve===undefined)preserve=editorIndex(m)??null;
    t.priorManuscript=m.papers.indexOf(p);
    if(m.selection)delete m.selection[i];
  }
  if(preserve!=null&&editorIndex(m)!==preserve)m.paperFocus=preserve;
}
function restoreSelection(m,i){
  delete m.selection[i];
  const next=manuscript(m,i);
  if(next?.savedSelection){
    m.selection[i]=next.savedSelection;
    delete next.savedSelection;
  }
}
const advisor=(s,i)=>i===0&&s.m.lab!=='home'?'homeProf':'prof';
const dist=(s,i)=>i===0&&s.m.lab!=='home';
const rr=s=>s.m?MX.roll(s):G.roll(s);
const date=(w,m)=>w<1?'4回生のとき':w>(m?MX.limit(m):364)?'次年度以降':MX.date(w);
const requestWeeks=8;
function requestTiming(m,arrives){
  const due=arrives||m.w+requestWeeks;
  const d=MX.cal[due];
  const late=due>MX.limit(m);
  const when=late&&d?'次年度の'+d.month+'月 第'+d.week+'週':MX.date(due);
  const note=!late?'':m.doc?'今年度で研究室を離れると、在学中に受け取れません。':
    '就職して修了する場合は在学中に受け取れません。博士課程に進めば受け取れます。';
  return (arrives?'依頼済み。'+when+'に受領予定。':'今依頼すると、受け取りは'+when+'（'+requestWeeks+'週後）です。')+note;
}
const mug=s=>globalThis.MLife?.use(s,'mug')?2:0;
const work=(s,n)=>MX.gain(s,'energy',-n+mug(s));
const boosted=s=>Boolean(globalThis.MLife?.has(s,'reply'));
// An older notebook can contain a different material under the same theme.
const compatible=(a,b)=>globalThis.MDiscovery?.compatible?.(a,b)!==false;
// A manuscript may cover a subset of the notebook. Never infer a discovery
// from an unselected trace, or let the next measurement rewrite a paper.
// A plot's provenance tells us which run was used, not which quantity
// the reader can see. Keep the two distinct, including legacy B4 keys.
function observable(f){
  if(f.derived)return f.derived;
  if(f.ylabel==='変化率')return 'slope';
  if(f.phase)return 'phase';
  const [k,sub]=f.key?.split(':')||[];
  const kind=k==='pair'?f.comparisonCategory||sub:k;
  return ['knight','linewidth','t1fit','t1rate','t1t','splitT','splitH','slope','phase'].includes(kind)?kind:'single';
}
// B4 and the new thermal series begin with a fit, whereas older graduate
// saves have a single figure whose y axis is already the relaxation rate.
const showsRate=(d,kind)=>kind==='t1rate'||(kind==='single'&&d.w!==0&&!(d.nmrThermalVersion>=4));
function phaseCount(f){
  if(f.key?.startsWith('phase:sweep43:'))return new Set([...(f.points||[]).map(pt=>pt[0]),...(f.unresolved||[])]).size;
  const axis=f.key?.startsWith('phase:current|')?'currentMA':'fieldT';
  return new Set((f.phaseSources||[]).map(v=>v[axis]).filter(Number.isFinite)).size;
}
// This two-panel figure includes the original resistance curve below
// the derivative. A derivative-only overlay does not include that curve.
function crystalPanels(t,f){
  const g=chart(t,f);
  return g.thermal43&&g.derived==='slope'&&t.data?.[g.data]?.crystal44;
}
function visibleIndices(t,figures){
  return [...new Set(figures.flatMap(f=>{
    const k=observable(chart(t,f));
    if(crystalPanels(t,f))return [chart(t,f).data];
    if(['splitH','currentShift','absStrain','phase','knightAxis'].includes(k))
      return sources(t,f).filter(d=>d.sweep43).map(d=>t.data.indexOf(d)).filter(i=>i>=0);
    // The representative energy curve is also a slice of the original
    // intensity map. A derivative or Fermi-level window alone cannot
    // establish how a peak moves in energy.
    if(k!=='single'&&k!=='t1rate'&&k!=='t1t'&&!(k==='edc'&&t.kind==='arpes'))return [];
    // A spectrum overlay may show a different temperature from the default scan.
    if(f.temp!=null&&f.mode==='spectrum')return [];
    return sources(t,f).filter(d=>d.mode!=='xrd'&&(d.mode!=='t1'||k==='t1t'||showsRate(d,k)))
      .map(d=>t.data.indexOf(d)).filter(i=>i>=0);
  }))];
}
function observation(t,figures){
  const indices=visibleIndices(t,figures);
  const finding=indices.length>=2&&globalThis.MDiscovery?.selection?.(t,indices);
  if(finding?.text&&finding.indices?.length&&finding.indices.every(i=>indices.includes(i)))return finding;
  return globalThis.MDiscovery?.thermal?.(t,figures)||null;
}
// Talk about the measurements available in this project rather than implying
// that the author collected a particular complementary data set.
function writing(t,step,projects,figures){
  if(t.kind==='theory'){
    const b=MTheory.bonuses(t,figures);
    return ['「'+t.title+'」。まだ説明できていないことを一つに絞り、この模型を選んだ理由を書いた。',
      '式を追う人が迷わないよう、どの相互作用を残して何を近似したか、記号の定義と一緒にまとめた。',
      b.agreement?'測定点に計算の線を重ね、再現できる特徴と、まだずれが残る領域を区別して書いた。':b.evidence?'異なる手法で共通に現れた特徴と、近似によって変わる部分を分けて議論した。':'計算した範囲で言えることを図から読み取り、次に確かめられる予言を結論に書いた。'][step-1];
  }
  const traces=figures.flatMap(f=>sources(t,f));
  const shown=figures.flatMap(f=>sources(t,f).map(d=>({d,kind:crystalPanels(t,f)?'single':observable(f)})));
  const controlled=axis=>shown.some(a=>shown.some(b=>a.kind===b.kind&&compatible(a.d,b.d)&&MScience.isControl(a.d,b.d,axis)&&
    (axis!=='currentMA'||a.d.currentMA===-b.d.currentMA)));
  const main=shown.length&&shown.every(row=>row.kind===shown[0].kind)?shown[0].kind:'';
  const sweep=traces.find(d=>d.sweep43);
  if(sweep&&t.key==='piezo')return [
    '結晶を引っ張るときと縮めるときで、磁化の変化は同じだろうか。一軸応力を変えた理由を書いた。',
    '引張を正、圧縮を負とした。応力と磁化のゼロ点をどう決めたか、図に添えた。',
    '同じ温度で同じ大きさの引張と圧縮を比べた。磁化がどこまで変化したかをまとめよう。'][step-1];
  if(sweep&&t.key==='current'&&main==='currentWidth'){
    const widths=traces.map(d=>MSweeps.currentPoints(d,true));
    const flat=widths.every(row=>row.length>=2&&row.every(pt=>pt[1]===row[0][1]));
    return [
      '電流を流すと共鳴線は広がるだろうか。各温度で線幅を比べる理由を書いた。',
      '同じ磁場と温度で電流を変えて、共鳴線の半値全幅を読み取った。',
      flat?'測定範囲では、電流による線幅の変化は見られなかった。ピーク位置の移動とは分けて考えよう。':
        '温度ごとに、線幅の変化を無通電での値と比べた。測定誤差を超えているかも確かめよう。'][step-1];
  }
  if(sweep&&t.key==='current'&&step===3&&shown.every(({d})=>d.sweepKind==='current')){
    const shifts=shown.filter(({kind})=>kind!=='currentWidth').map(({d})=>MSweeps.currentPoints(d));
    if(shifts.length&&shifts.every(p=>p.length&&p.every(([,v])=>v===0)))
      return 'ピーク位置を追った図では、電流を反転しても移動は見分けられなかった。どこまで小さなずれなら読めるかも書いた。';
  }
  if(sweep&&t.key==='current')return [
    '電流を逆向きに流すと、共鳴線はどう動くだろう。電流の向きと発熱に注目して書き始めた。',
    '同じ温度、同じ磁場で電流を反転した手順と、無通電での測定について書いた。',
    '電流の向きで反転する変化と、どちらでも共通の変化を区別して議論した。'][step-1];
  if(main==='linewidth'&&step===1)return 'スペクトルの広がりはどんな条件で変わるんだろう。線幅に注目した理由から書き始めた。';
  if(main==='knight'&&step===1)return '冷やすとナイトシフトは変わるだろうか。ピークの位置を追って確かめたかった。研究の狙いを序論にまとめた。';
  if(main==='slope')return ['傾きの変化から何が読み取れるか。微分した理由を最初に書いた。','測定点の間隔と、傾きを求めた手順を図の説明に添えた。','どのあたりで傾きが変わるか、ノイズと見分けられる範囲に絞って書いた。'][step-1];
  if(step===1&&t.kind==='ac'&&projects[0]?.kind==='nmr'&&projects.find(q=>q.key==='ac')===t)
    return '卒研ではNMRで反強磁性体を調べた。今度は別の試料だ。超伝導体が磁場を遮り始める温度を、交流磁化率でどう捉えるか。そこから序論を書き始めた。';
  if(step===1&&t.kind==='ac'&&projects.find(q=>q.key==='ac')!==t)
    return '磁場を強くすると、試料が磁場を遮り始める温度はどう変わるだろう。交流磁化率を測った理由から書き始めた。';
  const gap=t.kind==='arpes'&&figures.find(f=>f.beam44&&f.derived==='gap');
  if(gap){
    if(step===1)return 'フェルミ面上で向きを変えると、超伝導ギャップの大きさはどう変わるんだろう。角度に注目した理由を書いた。';
    if(step===3)return gap.material44==='iron'?
      'Γ点を囲む正孔ポケットでは、ギャップの大きさはほぼ一定だ。ほかのポケットと区別して書いた。':
      '対角線の近くでギャップが小さくなる。どこまでゼロに近いと言えるか、測定の分解能も書き添えた。';
  }
  const xrd=traces.find(d=>d.mode==='xrd');
  if(t.key==='synth'&&xrd){
    if(step===1)return '光ってる結晶を見つけた日のこと、覚えてる。何を作ろうとして、どうやって確かめたか。回折図から話を始めよう。';
    if(step===2)return xrd.run>1?'最初の結晶にあった36.8°のピーク。新しい結晶で消えたことが伝わるように、X線回折の図と合成の記録を並べた。':
      'X線回折の図で、どのピークを目印にしたかを書き添えた。これなら初めて見る人にも、どこを比べたか伝わるかな。';
  }
  if(t.key==='synth'&&step===3&&shown.some(({d,kind})=>kind==='single'&&d.synthesisTc===50&&!d.outside&&['resist','mag'].includes(d.mode))){
    const found=observation(t,figures);
    const curves=shown.filter(v=>v.kind==='single').map(v=>v.d);
    const paired=curves.some(d=>d.mode==='resist'&&curves.some(m=>m.mode==='mag'&&(m.field===d.field||MScience.crystalPair(m,d))&&m.sample===d.sample));
    const text='50 K付近に見えた変化は本当に超伝導の兆候だろうか。'+
      (paired?'同じ試料で抵抗と磁化が変わる温度を突き合わせた。':'試料の状態と測定条件を確かめて、図から言えることを絞った。');
    return found?{text:text+'　'+found.text,comparison:found}:text;
  }
  if(t.key==='splitting'&&traces.some(d=>d.material==='nematic'&&d.mode==='spectrum')){
    if(step===1)return '結晶の [100] と [010] で、磁化率に差が生じたら共鳴線はどう見えるだろう。ネマティック転移を調べる狙いを書いた。';
    if(step===2)return '磁場ごとに基準周波数が違う。二本に分かれたところでは、間隔を基準周波数で割るとナイトシフトの差が分かる。';
  }
  if(step===2&&t.key==='metal'&&traces.every(d=>d.mode==='mag'))
    return '磁化を測ったときの試料の向きと、ホルダーの信号をどう扱ったかを書き添えた。';
  if(t.key==='current'&&traces.length&&traces.every(d=>d.currentMA===0)){
    return ['電流を流す前の基準をどこまで正確に決められるか。測定の狙いを整理した。',
      '電流を流さずに測ったことと、磁場や温度を設定する手順を明記した。',
      '無通電のデータだけで言えることと、電流を流して検証したいことを分けて書いた。'][step-1];
  }
  if(t.key==='current'&&step===1&&traces.every(d=>d.mode==='t1'))
    return '電流を流すと緩和率はどうなる？　温度の変化と区別するには何が必要か、序論に書いた。';
  if(t.key==='current'&&step===3&&!controlled('currentMA'))
    return '電流の向きによる違いを論じるには、磁場をそろえ、大きさの等しい正負の電流で比べたい。今回の結論と今後の課題を分けた。';
  if(t.key==='piezo'&&step===3&&!controlled('strain'))
    return '歪みを変えたときの変化は、まだ比べられない。今の条件で転移温度をどう読んだか、図の説明に足した。';
  if(t.key==='pressure'&&step===3&&!controlled('pressure'))
    return '圧力の効果だけを取り出すには、試料と磁場をそろえたい。測った温度範囲と、転移の有無を判断する基準を書いた。';
  const found=step===3&&observation(t,figures);
  if(step===3&&!found){
    if(main==='linewidth')return '半値全幅を同じ基準で読み取って、線の広がりについて分かったことをまとめた。';
    if(main==='knight')return '同じピークを追えた温度範囲で、ナイトシフトの変化が誤差を超えるかどうかを書いた。';
    if(main==='t1fit')return 'どの時間域で測定とフィットがよく合っているか、残差を確認しながら説明した。';
    if(t.kind==='nmr')return '図ごとに読み取れる量を書き出した。条件ごとの違いは、同じ量を比べられるところまでにしよう。';
  }
  if(found){
    const text=found.text+'　'+(xrd?
      'この変化がどの相から来るのか、X線回折で絞り込めたところまで書いた。':
      'この結果を最初に書いて、比べた条件を図の説明に添えた。');
    return {text,comparison:found};
  }
  const prompts={
    pressure:['どの圧力で超伝導が現れるのか。常圧で分かっていることから書き始めた。','圧力の値だけ書いても、どの温度で決めたか分からない。圧力を校正した手順を足した。','圧力ごとに抵抗曲線を並べた。比べたデータの磁場が同じか、もう一度ノートをたどった。'],
    piezo:['同じ大きさの歪みでも、引っ張ったときと縮めたときで転移温度は変わるのだろうか。最初の段落に問いを書いた。','ピエゾにかけた電圧と、試料に伝わった歪みは別の量だ。歪みをどう見積もったか書き足した。','抵抗の変化のうち、歪みで説明できるのはどこまでか。試料の固定方法も含めて考察した。'],
    current:['共鳴線のずれは電流に比例するだろうか。発熱の影響をどう切り分けるかも書いた。','電流を流す時刻とエコーを取る時刻。文章だと分かりにくいので、時間順に図にした。','電流を反転して向きが変わる成分と、変わらない成分をどう区別できるか、測定条件に戻って考えた。'],
    magnet:['磁化と抵抗は、磁気転移のどんな側面を見ているんだろう。過去の報告を読み比べた。','磁場と結晶軸の向きは図だけでは伝わらない。測定配置が再現できるように書き直した。','どの温度を磁気転移の候補と考えたか、図を追いながら読めるように書き直した。'],
    synth:['どんな結晶を目指して、仕込みをどう変えたか。実験ノートの最初のページから話を組み立てた。','仕込み組成と実際に得た結晶の組成を混同していた。回折で何を確かめたのかも補った。','超伝導の兆候が結晶のどの相に由来するか。回折で見分けられる範囲に注意して書いた。'],
    metal:['電気抵抗がゼロになったら、結晶全体が超伝導になったと言えるかな。磁化にも注目する理由を書いた。','結晶に電流を流した向きと、磁場をかけた向きを試料の図に書き込んだ。','超伝導の始まりをどの信号から読み取ったか。判定の根拠を図のすぐ下に書き添えた。'],
    nmr:['この物質で、なぜ核の信号を見るのか。電子の状態と核が感じる磁場の関係から書いた。','測定核と磁場の向き、信号を拾った条件をノートから抜き出した。測定した本人しか分からない略語が多いなあ。','核が感じる局所的な変化から、電子の状態についてどこまで言えるのか。言い切りすぎたところを書き直した。'],
    arpes:['どの方向の電子の分散がまだ分かっていないのか。先行研究の測定範囲を確認して、序論をまとめた。','入射光の偏光と試料の向きを図にした。ビームタイム中のスケッチがこんなところで役に立った。','スペクトルからピークをどう拾って分散を描いたか。元の強度分布と対応するように説明を足した。'],
    ac:['抵抗が下がり始める温度と、磁場を遮り始める温度は同じ？　卒研で残った疑問を最初に書いた。','交流磁場の振幅と周波数を明記した。試料を入れないときの信号の扱いも書き足した。','反磁性の立ち上がりから、超伝導転移の温度と幅をどう読んだか。基準を図の説明に書いた。'],
    resist:['先行研究がどこまで測っていて、何がまだ分からないのか。そこを二文に絞ったら、実験の狙いが見えてきた。','電流の向きと電圧端子の位置を図にした。言葉だけで説明するよりずっと分かりやすい。','抵抗が下がり始める温度と、半分になる温度。どちらを使ったのか、図と本文で表現をそろえた。']
  };
  return (prompts[t.key]||prompts[t.kind]||prompts.resist)[step-1];
}
function rates(j,level){
  const d=Math.max(0,Math.min(3,level-j[1]));
  return {reject:j[2][d],major:[80,30,15,0][d],minor:[20,60,55,50][d],accept:[0,10,30,50][d]};
}
// Editors' Choice is drawn only when an article goes online, on a separate
// random stream shared by B4 and M. Opening the notebook never advances it.
function editorsChance(name,level){
  const j=journal(name);
  if(!j||!Number.isFinite(level)||level<j[1])return 0;
  return Math.min(80,20+10*(level-j[1]));
}
function selectEditorsChoice(s,p){
  if(typeof p.editorsChoice==='boolean')return p.editorsChoice;
  const chance=editorsChance(p.journal,p.lv??p.level??(s.research?.submission===p?s.research.paper:undefined));
  s.editorialRandom??={seed:Math.imul(s.seed^0x4c1d8e35,0x9e3779b1)>>>0};
  p.editorsChoice=G.roll(s.editorialRandom)<chance/100;
  return p.editorsChoice;
}
// The stored decision survives a save/load. It is not exposed in notebook text while pending.
function rollFirst(s,name,level) {
  if(s.flags?.superEasy)return {delay:4+Math.floor(rr(s)*9),desk:false,verdict:'accepted',ticket:rr(s)};
  const j=journal(name)||journals[0], r=rates(j,level);
  const reject=rr(s)*100<r.reject, desk=reject&&j[1]>=10&&rr(s)<.5;
  let verdict='rejected';
  if(!reject){
    const chance=rr(s)*100;
    verdict=chance<r.major?'major':chance<r.major+r.minor?'minor':'accepted';
  }
  return {delay:desk?1+Math.floor(rr(s)*2):4+Math.floor(rr(s)*9),desk,verdict,ticket:rr(s)};
}
// Resolve saved figures within this project only. M figures retain their data
// index. The B4 archive uses one-based source IDs, including comparison plots.
// Titles are the last resort for drafts saved before references were stored.
function chart(t,f){
  const charts=t.figs||t.graphs||[];
  if(Number.isInteger(f.data)||f.dataIndices||f.sourceIndices||f.sourceFigures||f.key||f.phase)return f;
  const title=f.title||f.name;
  return charts.find(g=>title&&(g.title||g.name)===title)||f;
}
function sources(t,f){
  const rows=t.data||t.raw||[],g=chart(t,f);
  if(Array.isArray(g.dataIndices))return [...new Set(g.dataIndices)].map(i=>rows[i]).filter(Boolean);
  if(Array.isArray(g.sourceIndices))return g.sourceIndices.map(i=>rows[i]).filter(Boolean);
  // A manual overlay number is never a raw measurement ID. Legacy drafts
  // that retained only component figure numbers can still name their runs.
  if(Array.isArray(g.sourceFigures))return g.sourceFigures.map(i=>rows[t.figs?.[i]?.data]).filter(Boolean);
  if(g.key?.startsWith('overlay:'))return [];
  if(Number.isInteger(g.data))return rows[g.data]?[rows[g.data]]:[];
  if(g.phase||g.key?.startsWith('phase:'))return [];
  const ids=g.sourceIds||g.key?.split(':').slice(1).filter(id=>/^\d+$/.test(id))||[];
  return ids.map(k=>{
    if(t.raw)return rows.find(d=>d.id===Number(k));
    const old=rows[Number(k)-1];
    // Never resolve the ID of a missing B4 row to a subsequent M1 acquisition.
    if(t.origin==='b4'&&(old?.w!==0||old.rawId!=null&&old.rawId!==Number(k)))
      return rows.find(d=>d.w===0&&d.rawId===Number(k));
    return old;
  }).filter(Boolean);
}
// Sources are labels only. Archive indices and NMR field estimates must not
// become extra local measurements for paper or doctoral eligibility.
const runNumbers=ids=>[...new Set(ids)].sort((a,b)=>a-b).join('・');
function sourceText(t,f){
  const g=chart(t,f),kind=observable(g),phase=kind==='phase';
  if(!phase&&!isComparison(g)&&!['fermi','gap'].includes(kind))return '';
  const archive=(g.archiveIndices||[]).map(i=>i+1),local=[];
  if(g.phaseSources?.length){
    for(const v of g.phaseSources){
      const ids=t.key==='continue'&&v.week===0?archive:local;
      if(Number.isInteger(v.sourceId))ids.push(v.sourceId);
      else if(Number.isInteger(v.source))ids.push(v.source+1);
    }
  }else if(g.sourceIds?.length){
    local.push(...g.sourceIds.filter(Number.isInteger));
  }else for(const d of sources(t,g))local.push(d.rawId??d.id??t.data.indexOf(d)+1);
  const parts=[];
  if(archive.length)parts.push('卒研の測定'+runNumbers(archive));
  else if(t.key==='continue'&&phase&&!g.phaseSources&&g.conditionCount>local.length)parts.push('卒研の測定');
  if(local.length)parts.push((parts.length?'続編の':'')+'測定'+runNumbers(local));
  return parts.length?parts.join('と')+'から作成':'';
}
// Carry the whole comparison into a talk or a thesis. The index is a
// component for older viewers; the chart and analysis use the full set,
// in the saved order and at the saved temperature, not today's selection.
function overlayRef(t,f,project,s){
  if(!t||!f||(!Array.isArray(f.sourceIndices)&&!Array.isArray(f.sourceFigures)))return;
  const sourceIndices=f.sourceIndices||f.sourceFigures.map(i=>t.figs[i]?.data);
  if(sourceIndices.length<(t.kind==='theory'?1:2)||sourceIndices.some(i=>!Number.isInteger(i)||!t.data[i]))return;
  const ids=sourceIndices.map((i,j)=>{
    const k=f.sourceFigures?.[j],saved=t.figs[k];
    if(saved&&(saved.data===i||saved.data==null&&sources(t,saved).includes(t.data[i])))return k;
    return t.figs.findIndex(g=>g.data===i&&!g.phase&&observable(g)===observable(f));
  });
  if(ids.includes(-1))return;
  const temp=f.temp;
  const edition=globalThis.MOverlay?.chart(t,{ids,temp,title:f.title,overlay:f.overlay,tcCriterion:f.tcCriterion,derivative:f.derived==='slope'&&t.kind==='resist'},s);
  return {project,index:ids[0],sourceIndices:[...sourceIndices],sourceFigures:ids,temp,...(edition?{edition}:{}),
    ...(t.kind==='theory'&&f.inquiry?{inquiry:{...f.inquiry}}:{})};
}
// Only analysed traces cited by these figures count. A current comparison
// changes one physical control while keeping the field and method fixed.
function nmrEvidence(t,figures){
  const shown=figures.flatMap(f=>sources(t,f).map(d=>({d,kind:observable(chart(t,f))})))
    .filter(({d,kind})=>d.analyzed&&kind!=='phase'&&(d.mode==='spectrum'&&kind!=='slope'||d.mode==='t1'&&(showsRate(d,kind)||kind==='t1t')));
  const rows=shown.map(v=>v.d);
  return {
    verified:rows.some(a=>a.mode==='spectrum'&&rows.some(b=>b.mode==='t1'&&compatible(a,b))),
    controlled:t.key==='current'&&shown.some(a=>Number.isFinite(a.d.field)&&(a.d.sweep43
      ? a.d.scans?.some(x=>x.currentMA>0&&a.d.scans.some(y=>x.currentMA===-y.currentMA))
      : shown.some(b=>!b.d.sweep43&&a.kind===b.kind&&compatible(a.d,b.d)&&MScience.isControl(a.d,b.d,'currentMA'))))
  };
}
// The visible curves in the paper are the evidence. Match A and B only
// at the same settings, never across methods, fields or projects. Raw B4
// traces have no "analyzed" flag, but their submitted charts record the IDs.
function comparison(t,figures=[],includeAc=false,guide){
  if(!t||!(t.kind==='resist'||includeAc&&t.kind==='ac'||t.raw&&t.topic!=='nmr'))return {};
  const pairs=new Map();
  let mismatch;
  for(const f of figures)for(const d of sources(t,f)){
    if(d.mode==='xrd')continue;
    const field=d.field??d.fieldT;
    if(!Number.isFinite(field)||!['A','B'].includes(d.sample)||(t.raw?d.analyzed===false:!d.analyzed))continue;
    const fixed=d.fixedRange??((t.rangeTest||t.topic==='own-easy')&&d.changed);
    const k=[observable(f),d.mode||d.method||'resist',field,d.pressure,d.strain,!!fixed,d.pressureModel,d.strainModel].join('|');
    const pair=pairs.get(k)||[];
    for(const match of pair){
      if(d.sample===match.sample||!compatible(d,match))continue;
      if(MScience.samePrecision(d,match)){
        if(guide&&t.kind==='ac')guide.control=[match,d];
        return {verified:true};
      }
      // Prefer the denser submitted trace regardless of figure order.
      // A later exact pair still takes precedence over any mismatch.
      const ref=MScience.precisionRank(d)>MScience.precisionRank(match)?d:match;
      if(!mismatch||MScience.precisionRank(ref)>MScience.precisionRank(mismatch))mismatch=ref;
    }
    pair.push(d);pairs.set(k,pair);
  }
  return {mismatch};
}
const precisionAdvice='試料AとBで測定精度が違うよ。再現性を示すなら、温度点の追加も含めて同じ精度の図を選ぼう。';
function verifies(t,figures){
  if(t?.kind==='arpes'&&t.data?.some(d=>d.beam44)){
    const listed=visibleIndices(t,figures).map(i=>t.data[i]).filter(d=>d?.beam44&&d.analyzed);
    return listed.some(a=>listed.some(b=>compatible(a,b)&&MScience.isControl(a,b,'map')));
  }
  return !!comparison(t,figures).verified;
}
// A repeated field sweep can reproduce a plotted point without sharing its
// measurement number. Match the recorded Tc (or lower limit), never just H.
function sameFieldPoint(a,b){
  if(!a.thermal43||!b.thermal43||a.mode!=='resist'||!compatible(a,b)||
     MScience.conditionKey(a)!==MScience.conditionKey(b)||!!a.fine!==!!b.fine||
     !!a.refineGrid!==!!b.refineGrid||!!a.noTransition!==!!b.noTransition)return false;
  if(!a.noTransition)return Number.isFinite(a.tc)&&a.tc===b.tc;
  const limit=a.points?.[0]?.[0];
  return Number.isFinite(limit)&&limit===b.points?.[0]?.[0];
}
// These two points grade the chosen manuscript. Referee requests and later
// checks use their own data and must not award points to an earlier draft.
function paperBonuses(t,figures,guide){
  if(t.kind==='theory')return MTheory.bonuses(t,figures);
  const panels=figures.map(f=>{
    const g=chart(t,f),kind=observable(g);
    const rows=sources(t,g).filter(d=>d.analyzed&&!d.outside&&!d.unknownField);
    return {g,kind,rows,pair:isComparison(g)};
  });
  const plots=panels.filter(x=>x.kind!=='phase');
  const phases=panels.filter(x=>x.kind==='phase');
  const traces=plots.flatMap(({kind,rows,g})=>rows.map(d=>({kind,d,g})));
  const result=(evidence,consistency)=>({evidence:!!evidence,consistency:!!consistency});
  // A summary cannot prove its own inputs. Require the actual runs, including
  // any higher precision replacements and points with no resolved transition.
  function coversPhase(phase,shown){
    const {g,rows}=phase;
    const size=g.conditionCount??(g.points?.length||0)+(g.limits?.length||0);
    if(guide){
      const missing=rows.filter(d=>!shown.has(d));
      const unknown=Math.max(0,size-rows.length);
      if(!guide.phase||unknown<guide.unknown||unknown===guide.unknown&&missing.length<guide.missing.length)
        Object.assign(guide,{phase:g,missing,unknown});
    }
    return rows.length>=Math.max(3,size)&&rows.every(d=>shown.has(d));
  }
  if(['splitting','current','piezo'].includes(t.key)){
    const data=traces.filter(({d})=>d.sweep43&&d.sweepKind===t.key);
    // Score what the reader can compare. A linewidth is not a frequency shift.
    // A selected δf(T) panel also displays shifts, but only count its points
    // backed by the corresponding selected spectra, not the whole notebook.
    const proof=t.key==='current'?data.filter(({kind,d})=>kind==='currentShift'||
      kind==='single'&&phases.some(({g,rows})=>g.sweepKind==='current'&&rows.includes(d)&&
        g.points?.some(([temp,shift])=>temp===d.temperature&&Number.isFinite(shift)))):data;
    const above=proof.some(({d})=>d.temperature>MSweeps.transition);
    const below=proof.some(({d})=>d.temperature<MSweeps.transition);
    if(guide&&t.key==='current')Object.assign(guide,{above,below});
    const inputs=new Set(data.filter(({kind})=>kind==='single'||kind==='knightAxis').map(({d})=>d));
    return result(above&&below,phases.some(x=>coversPhase(x,inputs)));
  }
  if(t.kind==='nmr'){
    const spectra=traces.filter(({d,kind})=>d.mode==='spectrum'&&kind!=='slope');
    const rates=traces.filter(({d,kind})=>d.mode==='t1'&&(kind==='t1t'||showsRate(d,kind)));
    const same=(a,b)=>a.d===b.d;
    const shift=spectra.some(a=>a.kind==='single'&&spectra.some(b=>b.kind==='knight'&&same(a,b)));
    const fit=traces.some(a=>a.d.mode==='t1'&&(a.kind==='t1fit'||a.kind==='single'&&!showsRate(a.d,a.kind))&&
      rates.some(b=>same(a,b)));
    return result(spectra.some(a=>rates.some(b=>compatible(a.d,b.d))),shift||fit);
  }
  if(t.kind==='arpes'){
    // An EDC is one angle. A Fermi map or a gap plot is not a dispersion.
    const bands=traces.filter(({d,kind})=>d.mode==='arpes'&&(kind==='single'||kind==='second'));
    const pair=bands.some(a=>bands.some(b=>compatible(a.d,b.d)&&MScience.isControl(a.d,b.d,'map')));
    const surface=plots.some(({g,kind})=>kind==='fermi'&&Number.isFinite(g.temperature)&&
      bands.some(({d})=>d.temperature===g.temperature&&d.material44===g.material44&&d.direction));
    return result(pair,surface);
  }
  if(t.key==='synth'){
    // Complementary probes support the paper even on different pieces.
    // Consistency also requires diffraction and a pair on one crystal.
    const probes=traces.filter(({g,kind})=>kind==='single'||crystalPanels(t,g)).map(({d})=>d);
    const resistance=probes.filter(d=>d.mode==='resist'),magnetization=probes.filter(d=>d.mode==='mag');
    const matched=resistance.some(r=>magnetization.some(m=>MScience.crystalPair(r,m)||
      (!r.crystal44&&!m.crystal44&&r.sample&&r.sample===m.sample&&r.field===m.field)));
    const phase=traces.some(({d})=>d.mode==='xrd'&&d.phaseOK);
    if(guide)guide.matchedCrystal=matched;
    return result(resistance.length&&magnetization.length,matched&&phase);
  }
  const pressure=t.key==='pressure';
  const evidence=pressure?panels.some(({rows})=>
    new Set(rows.filter(d=>d.mode==='resist'&&Number.isFinite(d.pressure)).map(d=>d.pressure)).size>=4):
    comparison(t,plots.map(x=>x.g),true,guide).verified;
  // Only comparisons of the measured quantities show the transition used
  // in the diagram. A derivative-only overlay or a single curve is insufficient.
  const comparisons=plots.filter(x=>x.pair&&x.kind==='single'&&x.rows.length>=2);
  const consistent=phases.some(phase=>{
    const shown=new Set();
    for(const {rows} of comparisons){
      const matched=new Set(rows.map(d=>phase.rows.find(a=>a===d||
        t.key==='fieldpeak'&&sameFieldPoint(a,d))).filter(Boolean));
      if(matched.size>=2)for(const d of matched)shown.add(d);
    }
    return coversPhase(phase,shown);
  });
  return result(evidence,consistent);
}
function manuscriptEvidence(t,p){
  if(t?.kind==='theory')return MTheory.bonuses(t,p.figures||[]).evidence;
  const extra=(p.supplementFigures||[]).filter(f=>f.project===p.project);
  const figs=[...(p.figures||[]),...extra];
  return t?.kind==='nmr'?nmrEvidence(t,figs).verified:verifies(t,figs);
}
// A project number is not a scientific condition. Preserve submitted
// sources across referee rounds, and distinguish a new article from the
// revised or resubmitted version of that same article.
const activePaper=p=>p?.first&&['review','major','minor','accepted','published'].includes(p.status);
const firstSent=a=>a.firstSent??a.sent??a.published??a.online??0;
// Either article can be the one resubmitted after rejection. The manuscript
// index fixes its identity, not its chronological priority at a new journal.
function earlierInNotebook(m,t,p){
  const original=m.papers?.[t.priorManuscript];
  if(!original)return;
  const other=p===original||p&&!p.followupPaper&&p.first&&(p.status==='rejected'||activePaper(p))?
    m.papers.find(a=>a.first&&a.followupPaper&&a.project===original.project):original;
  if(other===p||!activePaper(other)||m.projects[other.project]!==t)return;
  if(activePaper(p)&&(firstSent(other)>firstSent(p)||firstSent(other)===firstSent(p)&&other!==original))return;
  return other;
}
function priorTheory(m,t,draft){
  const used=new Set(),earlier=earlierInNotebook(m,t,draft);
  for(const paper of m.papers){
    const project=m.projects[paper.project];
    if(!activePaper(paper)||project?.kind!=='theory'||project.key!==t.key)continue;
    if(project===t&&paper!==earlier)continue;
    if(activePaper(draft)&&firstSent(paper)>firstSent(draft))continue;
    for(const f of paper.figures||[])for(const key of MTheory.resultKeys(project,f))used.add(key);
  }
  return used;
}
function duplicateTheory(m,t,figs,p){
  if(t?.kind!=='theory'||!figs?.length)return false;
  const used=priorTheory(m,t,p);
  if(!used.size)return false;
  const keys=figs.flatMap(f=>MTheory.resultKeys(t,f));
  return !!keys.length&&keys.every(k=>used.has(k));
}
const noveltyHint='別の論文に使った結果です。計算手法や精度を変えた新しい図か、新たな実験との比較を1枚以上加えよう。';
function existingTheoryKeys(m,t,p){
  const used=priorTheory(m,t,p);
  // Unpublished master's calculations can still be published. Running
  // the identical calculation again in D1 does not make a doctoral result.
  for(const project of m.projects){
    if(project.kind!=='theory'||project.key!==t.key)continue;
    for(const [data,d] of project.data.entries())if(d.w<=104)
      for(const key of MTheory.resultKeys(project,{data}))used.add(key);
    for(const d of project.experiments||[])if((d.w??project.request?.week)<=104)
      used.add(MTheory.experimentKey(project,d));
  }
  return used;
}
function newTheoryEvidence(m,t,p,until){
  const used=existingTheoryKeys(m,t,p);
  const inTime=w=>w>104&&w<=until;
  return !!p.figures?.some(f=>{
    const d=t.experiments?.[t.overlays?.[f.overlay]?.expId];
    if(d&&inTime(d.w??t.request?.week)&&!used.has(MTheory.experimentKey(t,d)))return true;
    return sources(t,f).some(a=>a.analyzed&&inTime(a.w)&&
      MTheory.resultKeys(t,{data:t.data.indexOf(a)}).some(key=>!used.has(key)));
  });
}
// Dissertation eligibility follows the issue date, independently of the
// measurement and submission dates. Old records may only have 'online'.
function doctoralPublication(m,p){
  if(!p?.first||p.status!=='published')return false;
  const w=p.published??p.online;
  return Number.isInteger(w)&&w<=m.w&&MX.cal[w]?.y>=3&&!duplicateResults(m,m.projects?.[p.project],p.figures,p);
}
// A first-author manuscript can be included while it is with a journal.
// This does not grant a publication credit, even after acceptance.
function pendingPublication(m,p){
  return activePaper(p)&&p.status!=='published'&&Number.isInteger(p.sent)&&p.sent<=m.w&&
    !duplicateResults(m,m.projects?.[p.project],p.figures,p);
}
// A continuation can have its own manuscript editor but still report the
// same study. Only filed first-author papers count, never an unrelated
// project with a similar name or a second copy of the present manuscript.
function relatedPapers(m,i,through=Infinity){
  const t=m.projects[i];
  if(!t||t.kind==='theory'||!(t.key==='continue'||t.origin==='b4'))return [];
  const study=MScience.thesisStudy(m,i);
  return (m.papers||[]).filter(a=>a.project!==i&&activePaper(a)&&m.projects[a.project]&&
    MScience.thesisStudy(m,a.project)===study&&firstSent(a)<=through);
}
function hasPriorPaper(m,i){
  return m.projects[i]?.priorManuscript!=null||relatedPapers(m,i).length>0;
}
function secondManuscript(m,i,p){
  const t=m.projects[i];
  if(t?.priorManuscript!=null)return !p||!!p.followupPaper;
  // A draft already in progress at promotion still needs unpublished
  // results, but does not become a doctoral follow-up when the player continues the study.
  if(p?.preDoctoralDraft||(p?.firstSent??p?.sent??Infinity)<=104)return false;
  return !!(t&&(m.doc||MScience.doctoral(t))&&relatedPapers(m,i).length);
}
// Retain the original integer format for local data. A foreign row needs
// both indices: run 0 in a new notebook is not run 0 of the B4 experiment.
function freezeRuns(m,t,rows){
  const ids=[];
  for(const d of new Set(rows)){
    const index=t.data.indexOf(d);
    if(index>=0)ids.push(index);
    else{
      const project=m.projects.findIndex(a=>a.data?.includes(d));
      if(project>=0)ids.push([project,m.projects[project].data.indexOf(d)]);
    }
  }
  return ids;
}
function readRuns(m,t,ids){
  return ids.map(id=>Array.isArray(id)?m.projects[id[0]]?.data?.[id[1]]:t.data[id]).filter(Boolean);
}
// Phase diagrams may cite raw B4 IDs instead of local measurement indices.
// They establish earlier conditions, never a new local doctoral acquisition.
function archiveRows(m,t,f){
  if(!f.phase&&!f.key?.startsWith('phase:')&&!f.phaseSources)return [];
  if(t.origin==='b4'&&f.sourceIds?.length)
    return sources(t,{sourceIds:f.sourceIds}).filter(d=>d.w===0);
  const root=m.projects[0];
  if(!root||root.origin!=='b4'||MScience.thesisStudy(m,m.projects.indexOf(t))!==0)return [];
  const ids=f.archiveIndices||f.phaseSources?.filter(v=>v.week===0).map(v=>v.source)||[];
  return ids.map(i=>root.data[i]).filter(d=>d?.w===0);
}
function publishedRuns(m,a,through){
  const t=m.projects[a.project];
  const extra=a.round&&(a.supplementSent??a.sent??0)<=through?
    a.supplementFigures?.filter(f=>f.project===a.project)||[]:[];
  return [...(a.figures||[]),...extra].flatMap(f=>[...experimentRows(t,f),...archiveRows(m,t,f)]);
}
function previousRuns(m,t,p){
  if(activePaper(p)&&Array.isArray(p.previousRunIds))return readRuns(m,t,p.previousRunIds);
  const prior=earlierInNotebook(m,t,p);
  const until=activePaper(p)?firstSent(p):m.w;
  const others=relatedPapers(m,p.project,until).filter(a=>
    !activePaper(p)||firstSent(a)!==until||a.project<p.project);
  if(prior)others.push(prior);
  return others.flatMap(a=>publishedRuns(m,a,until));
}
// A supplementary result can be sent after another paper's main text.
function supplementRuns(m,t,p){
  if(Array.isArray(p.supplementPreviousRunIds))return readRuns(m,t,p.supplementPreviousRunIds);
  const through=p.round?p.supplementSent??p.sent:m.w;
  const used=previousRuns(m,t,p);
  const others=relatedPapers(m,p.project,through);
  if(t.priorManuscript!=null)for(const a of m.papers){
    if(a===p||a.project!==p.project||!activePaper(a)||firstSent(a)>through)continue;
    if(p.round&&firstSent(a)===through&&m.papers.indexOf(a)>m.papers.indexOf(p))continue;
    others.push(a);
  }
  for(const a of others)used.push(...publishedRuns(m,a,through));
  return [...new Set(used)];
}
function experimentRows(t,f){
  if(!f.phaseSources||f.dataIndices)return sources(t,f);
  // Some NMR boundaries use B4 archive points with their own numbering.
  return [...new Set(f.phaseSources.filter(v=>v.week>0&&t.data[v.source]?.w===v.week).map(v=>t.data[v.source]))];
}
// A figure can contain data from multiple degrees. Use its own sources,
// including comparison panels and B4 points, not the date of analysis.
function sourceWeeks(t,f){
  const weeks=experimentRows(t,f).map(d=>d.w);
  if(f.archiveIndices?.length||f.phaseSources?.some(v=>v.week===0))weeks.push(0);
  const exp=t.experiments?.[t.overlays?.[f.overlay]?.expId];
  if(exp)weeks.push(exp.w??t.request?.week);
  if(!weeks.length&&f.measured!=null)weeks.push(f.measured);
  return weeks.filter(Number.isFinite);
}
function hasDoctoralMeasurement(m,p){
  const t=m.projects[p.project];
  if(!t||t.kind==='theory')return false;
  const until=activePaper(p)?p.sent??m.w:m.w;
  const measured=(f,last)=>sourceWeeks(t,f).some(w=>w>104&&w<=last&&w<=m.w);
  return p.figures?.some(f=>measured(f,until))||!!(p.round&&p.supplementFigures?.some(f=>
    f.project===p.project&&measured(f,p.supplementSent??until)));
}
// A legacy NMR placeholder (no specific observable or field) identifies
// its own row, but cannot establish the settings of another acquisition.
const sameSetting=(a,b)=>a===b||!(a.mode==='nmr'&&a.field==null&&a.fieldT==null)&&
  compatible(a,b)&&MScience.conditionKey(a)===MScience.conditionKey(b);
// Two views of one acquisition cannot demonstrate either precision or reproducibility.
function repeatKind(a,b){
  if(a===b||!a?.analyzed||!b?.analyzed||!sameSetting(a,b))return '';
  return !!a.fine===!!b.fine?'replication':'precision';
}
function newExperiment(t,f,used,submitted,after=104){
  const rows=experimentRows(t,f);
  // Keep eligibility for older phase diagrams saved without their sources.
  if(f.phase&&!rows.length)return f.measured>after&&f.measured<=submitted;
  return rows.some(d=>{
    if(!d.analyzed||!(d.w>after&&d.w<=submitted))return false;
    if(!used.some(a=>sameSetting(a,d)&&(a.fine||!d.fine)))return true;
    // Numbering a repeat differently adds no result. Showing its
    // reproducibility against a separate run on the same axes does.
    return isComparison(f)&&!used.includes(d)&&rows.some(a=>repeatKind(a,d)==='replication'&&a.w<=submitted);
  });
}
// A rejected first paper can still use an unpublished master's result.
// Count only the runs in the candidate figures, independently of their order.
function duplicateResults(m,t,figs,p){
  if(t?.kind==='theory')return duplicateTheory(m,t,figs,p);
  if(!t||!figs?.length||!hasPriorPaper(m,p.project))return false;
  const used=previousRuns(m,t,p);
  if(!used.length||!figs.some(f=>experimentRows(t,f).length))return false;
  const extra=activePaper(p)&&p.round?p.supplementFigures?.filter(f=>f.project===p.project)||[]:[];
  return !figs.some(f=>newExperiment(t,f,used,Infinity,-Infinity))&&
    !extra.some(f=>newExperiment(t,f,supplementRuns(m,t,p),Infinity,-Infinity));
}
const reuseHint='別の論文に使った測定結果だけです。原稿を推敲し、まだ報告していない結果を含む図を1枚以上選び直そう。';
// The submitted version determines the research period. Replotting an old
// trace, changing projects or receiving an old paper in D1 is not new work.
function doctoralEvidence(m,p){
  const t=m.projects[p?.project];
  if(!p?.first||!t||t.origin==='b4'&&m.lab!=='home')return false;
  const submitted=activePaper(p)?p.sent??Infinity:m.w;
  if(t.kind==='theory')return newTheoryEvidence(m,t,p,submitted);
  const used=previousRuns(m,t,p);
  const fresh=f=>newExperiment(t,f,used,submitted);
  if(p.figures?.some(fresh))return true;
  if(!p.round||!p.supplementFigures?.length)return false;
  // A pre-update copy of an already submitted article keeps its history,
  // but a scan claimed by the other main text cannot count twice for a degree.
  const taken=otherBeamCuts(m,t,p,true);
  const claimed=supplementRuns(m,t,p);
  return p.supplementFigures.some(f=>f.project===p.project&&newExperiment(t,f,claimed,p.supplementSent??submitted)&&
    (!taken.size||experimentRows(t,f).every(d=>!taken.has(beamKey(d)))));
}
// The new result must actually be in a version sent to a journal. Drafts,
// unsent additions and rejected manuscripts do not count as active submissions.
function doctoralSubmission(m,p){
  if(!activePaper(p))return false;
  if(!Number.isInteger(p.sent)||p.sent>m.w||!(MX.cal[p.sent]?.y>=3))return false;
  if(p.status==='published'&&!doctoralPublication(m,p))return false;
  return doctoralEvidence(m,p);
}
// Keep genuinely different analyses (e.g. a derivative and its raw curve).
// Repeating a measurement or changing its number cannot create a new panel.
const isComparison=f=>/^(pair|overlay):/.test(f.key);
// Legacy beam projects had a single curve per scan. In the new projects
// one scan yields several panels, all at the same temperature and cut.
const beamPanels=(t,figs)=>t.kind==='arpes'&&figs.some(f=>f.beam44||sources(t,f).some(d=>d.beam44));
function figureKey(t,f){
  if(t.kind==='theory'){
    const pieces=sources(t,f).map(MScience.conditionKey).sort();
    const exp=t.experiments?.[t.overlays?.[f.overlay]?.expId];
    if(exp)pieces.push(MTheory.experimentKey(t,exp));
    return pieces.join(';');
  }
  const g=chart(t,f),src=sources(t,g);
  // The phase check is an independent result, not an electrical measurement.
  // A second rendering of the same check is not another paper figure.
  if(src.some(d=>d.mode==='xrd'))return 'xrd';
  if(!src.length)return g.key||g.title||g.name;
  // A temperature dependence, fit or derivative can replace its spectrum
  // in the manuscript, but the same acquisition supplies only one result.
  // The gap and EF maps are different panels obtained from the same scans.
  // Keep both selectable without creating a fourth measurement condition.
  const view=g.beam44&&observable(g)==='gap'?'fermi':observable(g);
  const beam=src.some(d=>d.beam44)&&view!=='fermi';
  const kind=(isComparison(g)?'pair:':'')+(t.kind==='nmr'||beam?'single':view);
  return kind+'|'+[...new Set(src.map(d=>MScience.conditionKey(d)))].sort().join(';');
}
// Distinct views may share a page in the paper. They must not multiply
// the number of independent experimental conditions or their statistical weight.
function panelKey(t,f){
  return figureKey(t,f)+(t.kind==='nmr'||beamPanels(t,[f])?'|'+observable(chart(t,f)):'');
}
function distinct(t,figs,keyFor){
  const best=new Map();
  for(const f of figs){
    if(failedPhase(t,f))continue;
    const key=keyFor(t,f),old=best.get(key);
    if(!old||f.lv>old.lv)best.set(key,f);
  }
  return [...best.values()];
}
const independent=(t,figs=t.figs)=>distinct(t,figs,figureKey);
const panels=(t,figs)=>distinct(t,figs,panelKey);
function count(t,figs){
  if(t.kind!=='nmr'&&!beamPanels(t,figs))return independent(t,figs).length;
  const keys=new Set();
  for(const f of figs){
    if(observable(f)==='phase'){
      // A valid NMR phase diagram already contains at least three settings,
      // even if some of its points came from the previous project.
      const graph=f.phaseSources?f:t.figs.find(g=>g.key===f.key);
      const settings=f.conditionCount??(graph?phaseCount(graph):0);
      if(settings>=3||f.conditionCount>=3)return Math.max(3,settings,f.conditionCount||0);
      continue;
    }
    const src=sources(t,f);
    for(const d of src)keys.add(MScience.conditionKey(d));
    // A legacy panel without any stored provenance cannot be recovered.
    if(!src.length&&!f.key&&!Number.isInteger(f.data))keys.add(figureKey(t,f));
  }
  return keys.size;
}
// A B4-style spectrum, shift and complementary relaxation measurement
// remain a valid first manuscript. Top claims still require a third control.
// A shared reference is useful in two different comparisons. A stand-alone
// trace already shown in a comparison, or a subset of it, adds no new panel.
// The axes of a phase diagram or a derivative differ from the original trace.
function panelInfo(t,f){
  const g=chart(t,f),kind=observable(g);
  const rows=kind==='phase'?[]:sources(t,g).map(d=>MScience.conditionKey(d));
  const exp=t.experiments?.[t.overlays?.[g.overlay]?.expId];
  if(t.kind==='theory'&&exp)rows.push(MTheory.experimentKey(t,exp));
  return {kind,pair:isComparison(g),rows};
}
// An overlay shares the contribution of a cited panel, not other
// analyses (e.g. a change of observable or an independent phase map).
function comparisonLevels(t,f){
  if(!isComparison(f)&&!f.key?.startsWith('splitH:'))return;
  const rows=sources(t,f),kind=observable(f),levels=new Map();
  for(const [n,d] of rows.entries()){
    const i=t.data.indexOf(d);
    const panel=t.figs?.[f.sourceFigures?.[n]]||t.figs?.find(g=>!isComparison(g)&&
      observable(g)===(kind==='splitH'?'single':kind)&&sources(t,g).includes(d));
    if(!Number.isFinite(panel?.lv))return;
    const key=t.kind==='theory'?MTheory.conditionKey(d):kind+':'+i;
    levels.set(key,Math.max(levels.get(key)||0,panel.lv));
  }
  const exp=t.experiments?.[t.overlays?.[f.overlay]?.expId];
  if(exp&&t.kind==='theory')levels.set(MTheory.experimentKey(t,exp),5);
  return levels;
}
function figureAverage(t,figs){
  return Research.manuscriptAverage(figs,f=>comparisonLevels(t,f));
}
function overlap(a,b){
  if(a.kind!==b.kind||!a.rows.length||!b.rows.length||!a.pair&&!b.pair)return '';
  const includes=(large,small)=>small.rows.every(k=>large.rows.includes(k));
  if(a.pair!==b.pair)return (a.pair?includes(a,b):includes(b,a))?'同じ結果の単独図と比較図は一緒に載せられません。':'';
  // Repeats at one setting illustrate reproducibility, not a parameter sweep.
  if((new Set(a.rows).size===1)!==(new Set(b.rows).size===1))return '';
  return includes(a,b)||includes(b,a)?'比較する条件がもう一方の図にすべて含まれています。':'';
}
function conflict(t,figs){
  if(!figs.some(f=>isComparison(f)))return '';
  const info=figs.map(f=>panelInfo(t,f));
  for(let i=0;i<info.length;i++)for(let j=0;j<i;j++){
    const message=overlap(info[i],info[j]);
    if(message)return message;
  }
  return '';
}
const enoughPanels=(t,figs)=>figs.length>=3&&figs.length<=6&&count(t,figs)>=(t.kind==='nmr'||beamPanels(t,figs)?2:3);
const ready=(t,figs)=>enoughPanels(t,figs)&&(!beamPanels(t,figs)||panels(t,figs).length===figs.length)&&!conflict(t,figs);
function failedPhase(t,f){
  const d=t.data?.[f.data];
  return d?.mode==='xrd'&&d.phaseOK===false;
}
const isXrd=(t,f)=>t.data?.[f.data]?.mode==='xrd';
function duplicateDraft(t,p){
  // Preserve the right to submit an already completed pre-update manuscript,
  // including one whose original lab the player can no longer access.
  return p?.figures?.length>0&&(!enoughPanels(t,p.figures)||panels(t,p.figures).length<p.figures.length||
    !!(p.panelRules&&conflict(t,p.figures)));
}
const repeatSpectrum='共鳴線の形が再現するか、前回と同じ周波数刻みで積算を始めた。';
const repeatSpectrumDone='積算が終わった。同じ周波数刻みのスペクトルを重ねて、ピークの位置と幅を比べよう。';
const repeatAc='前回と同じ温度点で測り直した。二つの曲線を重ねて、反磁性の立ち上がりを比べよう。';
// Only the trace actually submitted can establish that the requested
// spacing was already used. Other runs at this field may be less dense.
function repeatedGrid(t,figures,run){
  if(!run?.refineGrid||run.sweep43||!['ac','nmr'].includes(t?.kind)||!figures?.length)return false;
  const original=figures.flatMap(f=>sources(t,f)).find(d=>(d.nmrMode||d.mode||d.method)===run.mode);
  if(!original?.refineGrid||original.sweep43||MScience.conditionKey(original)!==MScience.conditionKey(run))return false;
  // While planning, the two refined settings determine the grid. Once
  // measured, also check the actual coordinates, not the signal values.
  if(!run.points?.length||!original.points?.length)return true;
  return original.points.length===run.points.length&&original.points.every(([x],i)=>x===run.points[i][0]);
}
// Freeze the conditions of the submitted figures, not the current controls.
function reviewTarget(t,figures=[]){
  if(!t)return;
  const data=t.data||t.raw||[],refs=figures.flatMap(f=>sources(t,f));
  // A request to test another crystal concerns a transport or magnetization
  // curve, even if the diffraction result is Figure 1.
  const pool=(refs.length?refs:data).filter(d=>d.mode!=='xrd');
  const mode=d=>d.nmrMode||d.mode||d.method;
  const precision=comparison(t,figures).mismatch;
  const chosen=precision||pool.find(d=>mode(d)==='spectrum')||pool[0];
  if(!chosen)return;
  if(chosen.sweep43)return {sweep43:true,sweepKind:chosen.sweepKind,mode:chosen.mode,temperature:chosen.temperature,fine:true};
  const currentMA=t.key==='current'?chosen.currentMA??[-4,0,4][data.indexOf(chosen)%3]:undefined;
  const target={mode:mode(chosen),field:chosen.field??chosen.fieldT,pressure:chosen.pressure,strain:chosen.strain,sample:chosen.sample,currentMA};
  if(chosen.crystal44)target.crystal44=true;
  if(chosen.noTransition)target.noTransition=true;
  // A stacked derivative or loss panel is compared to the same analysis
  // on the new sample. Do not silently replace it with the raw-only panel.
  const stacked=target.mode==='resist'?'slope':target.mode==='ac'?'chiLoss':'';
  if(stacked){
    const panels=figures.filter(f=>sources(t,f).includes(chosen)).map(f=>observable(chart(t,f)));
    if(panels.includes(stacked)&&!panels.includes('single'))target.derived=stacked;
  }
  if(refs.some(d=>d.mode==='xrd'&&d.phaseOK!==false))target.hasXrd=true;
  if(precision)target.precisionMismatch=true;
  if(t.kind==='resist'){
    target.fine=!!chosen.fine;
    if(chosen.refineGrid){
      target.refineGrid=true;
      if(chosen.thermal43&&data.includes(chosen))target.gridSource=data.indexOf(chosen);
    }
  }
  // Compare the grid with the exact submitted trace, never an unrelated later sweep.
  if(t.kind==='ac'||t.kind==='nmr')target.refineGrid=!!chosen.fine||t.origin==='b4'||t.key==='continue';
  if(t.kind==='arpes'){
    target.conditions=[...new Set(pool.map(beamKey).filter(Boolean))];
    if(chosen.beam44){target.beam44=true;target.material44=chosen.material44;}
  }
  if(t.rangeTest)target.fixedRange=!!(chosen.fixedRange??chosen.changed);
  return target;
}
// Recover the settings omitted by older paper records only when the original
// submitted trace still matches. Never use a different sample's range.
function requestedTarget(t,p){
  const saved=p.reviewTarget;
  if(saved?.sweep43)return saved;
  if(saved?.mode==='xrd')return reviewTarget(t,p.figures);
  if(t.kind==='arpes'&&!saved?.conditions){
    const atReview=Number.isInteger(p.dataAtReview)?{...t,data:t.data.slice(0,p.dataAtReview)}:t;
    const original=reviewTarget(atReview,p.figures);
    return {...original,...saved,conditions:original?.conditions||[]};
  }
  if(!saved)return reviewTarget(t,p.figures);
  if(t.kind==='resist'&&saved.fine!=null&&(!t.rangeTest||saved.fixedRange!=null)){
    if(!saved.precisionMismatch&&comparison(t,p.figures).mismatch)return reviewTarget(t,p.figures);
    // Old targets kept the precision flag but omitted the extra temperature points.
    // Recover only from an identified submitted curve, never from the latest run.
    if(saved.refineGrid==null&&p.figures?.some(f=>sources(t,f).length)){
      const trace=reviewTarget(t,p.figures);
      if(trace?.refineGrid&&['mode','field','pressure','strain','sample','fine','fixedRange'].every(k=>saved[k]===trace[k]))
        return {...trace,...saved,refineGrid:true};
    }
    return saved;
  }
  if((t.kind==='ac'||t.kind==='nmr')&&saved.refineGrid!=null)return saved;
  const trace=reviewTarget(t,p.figures);
  if(!trace||['mode','field','pressure','strain','sample','currentMA'].some(k=>saved[k]!=null&&saved[k]!==trace[k]))return saved;
  return {...trace,...saved};
}
// The same cut taken at the same temperature counts as a replicate, not a
// response to a request for a different cut. Handle legacy title-only scans.
function beamKey(d){
  const key=MScience.conditionKey({mode:'arpes',direction:d.direction,temperature:d.temperature,title:d.title});
  const [,axis,temp]=key.split('|');
  return axis&&temp?key:'';
}
function eligibleMap(target,d){
  const key=beamKey(d);
  return !!key&&!target?.conditions?.includes(key)&&
    (!target?.beam44||d.beam44&&d.material44===target.material44);
}
// A beam-time slot belongs to one material. Other manuscripts may use
// different panels of an identical cut. Check the underlying direction and
// temperature, including supplements prepared while both papers are in review.
function otherBeamCuts(m,t,p,submittedOnly=false){
  const used=new Map();
  if(!m||t.kind!=='arpes'||!p.figures?.length)return used;
  for(const a of m.papers){
    if(a===p||a.project!==p.project||!activePaper(a))continue;
    const extra=(a.supplementFigures||[]).filter(f=>f.project===p.project);
    const panels=[...(a.figures||[])];
    if(!submittedOnly||a.round&&firstSent(a)<firstSent(p))panels.push(...extra);
    // An explicit choice reserves that cut even before it has been plotted.
    // A packet of several scans does not reserve all of its alternatives.
    if(!submittedOnly&&!extra.length&&a.status==='major'&&!a.experiment&&a.revisionData?.length===1)
      panels.push({data:a.revisionData[0].data});
    for(const f of panels)for(const d of experimentRows(t,f)){
      const key=beamKey(d);
      if(key)used.set(key,a);
    }
  }
  return used;
}
function otherMaps(t,p,rows,m){
  const target=requestedTarget(t,p),used=otherBeamCuts(m,t,p);
  return rows.filter(d=>eligibleMap(target,d)&&!used.has(beamKey(d)));
}
// A second article may be submitted after S1 was selected, including in
// pre-update saves. Recheck at the final handoff and keep a playable route
// to answer the referee if no independent cut is left in the notebook.
function cutConflict(m,t,p,extra){
  if(p.kind!=='arpes'||!p.first)return false;
  const used=otherBeamCuts(m,t,p);
  return !!used.size&&((p.supplementFigures||[]).some(f=>f.project===p.project&&
    experimentRows(t,f).some(d=>used.has(beamKey(d))))||!!extra&&used.has(beamKey(extra.d)));
}
function noIndependentCut(m,t,p){
  if(!requestedBeam(p))return false;
  return !otherMaps(t,p,t.data,m).length&&otherMaps(t,p,t.data).length>0;
}
function changeSupplement(s,p,d){
  const m=s.m,t=m.projects[p.project];
  for(const key of ['revisionData','supplementFigures','conclusion','claim','discussion','analysisTable','reusedBeam'])delete p[key];
  p.verified=manuscriptEvidence(t,p);
  p.answer=false;
  if(d){
    p.reusedBeam=t.data.indexOf(d);
    recordSupplement(p,t,[d]);
    log(p,m.w,'ほかの原稿と重ならない測定に変更');
    MX.say(s,'prof','「'+d.title+'」ならほかの原稿と条件が重ならないね。このデータで補足図を作り直そう。','room','補足図を選び直す');
  }else{
    p.experiment=false;p.analysis=true;p.singleFollowup=true;
    p.comment='別の原稿と測定条件が重なるため、背景の引き方によるピーク位置の違いを調べ、比較できる範囲を示そう。';
    log(p,m.w,'補足図の代わりに元データを追加解析');
    MX.say(s,'prof','この条件は別の原稿で報告するから、ここでは元の分散に戻ろう。背景を変えても同じピークを追える範囲を、誤差と一緒に示せるかな？','room','追加解析で確かめる');
  }
  orderBeam(s);
}
const requestedBeam=p=>p.first&&p.experiment&&p.kind==='arpes'&&p.status==='major';
// A second paper can be under review in the same notebook. The facility
// checks every requested manuscript, irrespective of the open reply editor.
function beamReviews(m,i){
  const t=m.projects[i];
  if(t?.kind!=='arpes')return [];
  return m.papers.filter(p=>requestedBeam(p)&&p.project===i).map(p=>{
    const target=requestedTarget(t,p);
    const used=otherBeamCuts(m,t,p);
    const accepts=(direction,temperature)=>!used.has(beamKey({direction,temperature}))&&eligibleMap(target,{direction,temperature,
      beam44:MBeam.temps.includes(temperature),material44:t.material44||'simple'});
    const temperatures=axis=>MBeam.temps.filter(k=>accepts(axis,k));
    const reservedBy=(direction,temperature)=>{
      const key=beamKey({direction,temperature});
      return target?.conditions?.includes(key)?p:used.get(key);
    };
    return {paper:p,accepts,temperatures,reservedBy};
  });
}
function beamRepeat(s,i,d){
  const reviews=beamReviews(s.m,i),[,axis,t]=beamKey(d).split('|');
  return !!(axis&&t&&reviews.length&&!reviews.some(r=>r.accepts(axis,+t)));
}
function unusedMap(t,p,m){
  if(p.kind!=='arpes'||!p.experiment||!p.first)return;
  const candidates=otherMaps(t,p,t.data.slice(0,p.dataAtReview),m);
  return candidates.find(d=>d.analyzed)||candidates.find(d=>d.cut)||candidates[0];
}
function recordSupplement(p,t,data){
  p.revisionData??=[];
  for(const d of data){
    const index=t.data.indexOf(d);
    if(index<0||p.revisionData.some(v=>v.data===index))continue;
    p.revisionData.push({data:index,title:d.title,w:d.w,mode:d.mode,field:d.field,sample:d.sample});
  }
  p.verified=manuscriptEvidence(t,p);
  p.experiment=false;
  p.accumulating=false;delete p.nmrStart;
}
// Older manuscripts only logged receipt of the measurement. Recover its source
// once, before later measurements of the same sample can be mistaken for it.
function recoverSupplement(p,t){
  if(p.singleFollowup||p.analysisTable||p.revisionData?.length||!Number.isInteger(p.dataAtReview))return;
  const receipt=p.history?.find(line=>/追加実験が完了|卒研の先生から追加データを受領|施設で追加データを取得/.test(line));
  if(!receipt)return;
  const candidates=t.data.slice(p.dataAtReview).filter(d=>d.mode!=='xrd');
  const byDate=candidates.filter(d=>receipt.startsWith(date(d.w)));
  const data=byDate.length?byDate:candidates;
  const target=p.reviewTarget||reviewTarget(t,p.figures);
  const matched=data.find(d=>p.kind==='resist'?d.sample&&d.sample!==target?.sample:
    d.fine&&(!target?.mode||target.mode===d.mode));
  const source=p.kind==='arpes'?otherMaps(t,p,data.filter(d=>d.w===data[0]?.w)):[matched||data[0]];
  if(source[0])recordSupplement(p,t,source);
}
// A chart must belong to this request. A chart of the same name, a phase
// diagram, and data from another project cannot stand in for this measurement.
function followUp(s,p){
  if(!p?.first||p.status!=='major'||p.experiment)return;
  const t=s.m.projects[p.project];
  recoverSupplement(p,t);
  if(!p.revisionData?.length)return;
  const sources=p.revisionData.map(v=>v.data).filter(i=>Number.isInteger(i)&&t.data[i]&&t.data[i].mode!=='xrd'&&
    (i>=(p.dataAtReview??0)||p.kind==='arpes'&&i===p.reusedBeam));
  if(!sources.length)return;
  const saved=p.supplementFigures?.[0];
  // A fit has waiting time on its x axis. A reviewer asking for the
  // temperature dependence needs the rate plot from *this* recovery series.
  // Keep the original single-plot rates in older graduate saves eligible.
  const chart=i=>{
    if(!t.data[i].analyzed)return;
    const choices=t.figs.filter(f=>!f.phase&&f.data===i&&
      (!t.data[i].beam44||!f.derived)&&
      (t.data[i].mode!=='t1'||showsRate(t.data[i],observable(f))));
    if(saved?.project===p.project&&saved.data===i&&choices.includes(t.figs[saved.index]))return t.figs[saved.index];
    return choices.find(f=>observable(f)===p.reviewTarget?.derived)||choices[0];
  };
  // A facility trip can yield two maps. Use one already analyzed by the
  // player, or continue the half-finished map instead of repeating that work.
  const data=saved&&sources.includes(saved.data)&&chart(saved.data)?saved.data:
    sources.find(i=>chart(i))??sources.find(i=>t.data[i].cut)??sources[0];
  const d=t.data[data],f=chart(data),index=t.figs.indexOf(f);
  const attached=saved?.project===p.project&&saved.data===data&&saved.index===index;
  const step=!f?'plot':!attached?'compare':!p.conclusion?'conclusion':!p.discussion?'discuss':'done';
  const fit=!f&&d.mode==='t1'&&d.analyzed&&t.figs.find(g=>g.data===data&&observable(g)==='t1fit');
  return {step,d,f,data,index,fit};
}
// A second acquisition at an already reported setting can be presented
// as a reproducibility check only if both independent traces are shown.
function repeatPanel(s,t,p,extra){
  if(!extra?.f||p.round||extra.d.beam44||p.supplementFigures?.[0]?.sourceIndices)return;
  const used=supplementRuns(s.m,t,p);
  if(used.includes(extra.d))return;
  const match=d=>d.analyzed&&sameSetting(d,extra.d)&&!!d.fine===!!extra.d.fine;
  if(!used.some(match))return;
  // A matching paper can be in the other notebook. Build an overlay only
  // from two actual local traces with matching axes, never a foreign index.
  for(const d of new Set([...used,...t.data])){
    if(d===extra.d||!match(d))continue;
    const data=t.data.indexOf(d);
    if(data<0)continue;
    const j=t.figs.findIndex(g=>!g.phase&&g.data===data&&observable(g)===observable(extra.f));
    if(j<0)continue;
    const f={title:'再現性の比較・'+extra.f.title,key:'pair:repeat:'+data+':'+extra.data,
      sourceIndices:[data,extra.data],sourceFigures:[j,extra.index]};
    if(overlayRef(t,f,p.project,s)?.edition)return f;
  }
}
function supplementNotice(s,t,p,extra){
  const f=p.supplementFigures?.[0];
  if(!f||f.project!==p.project||!t||t.kind==='theory')return;
  const rows=experimentRows(t,f).filter(d=>d.analyzed&&d.w>104&&d.w<=(p.supplementSent??s.m.w));
  if(!rows.length)return;
  const used=supplementRuns(s.m,t,p);
  if(!isComparison(f)&&rows.every(d=>used.some(a=>sameSetting(a,d)&&!!a.fine===!!d.fine))){
    const other=relatedPapers(s.m,p.project).length?'同じ研究の別の論文':p.followupPaper?'前報':'第2報';
    const hint=repeatPanel(s,t,p,extra)?'再投稿前に2回分を重ねて再現性を示そう。':'';
    return '補足図 S1 は博士課程で測定した結果だが、'+other+'と同じ条件・精度のため、単独では新規成果に数えない。'+hint;
  }
  if(!p.round)return '博士課程で測定した結果を補足図 S1 に追加した。まだ再投稿していない。';
}
function reasoning(t,d,repeat=false){
  // Keep the two possible interpretations tied to the observable in Fig. S1.
  // Neither interpretation changes the editorial lottery.
  if(d.sweepKind==='piezo')return {
    question:'引張と圧縮で、どのような比較ができた？',
    keep:['応力の符号と磁化の関係を示す','同じ温度で引張と圧縮の両方を測り直しました。','同じ大きさの応力を対応させて磁化を比べました。'],
    revise:['応力の校正に伴う誤差も示す','応力のゼロ点にずれがあると、引張と圧縮で差が出ます。','試料への応力の伝わり方も確認が必要です。']
  };
  if(d.sweepKind==='current')return {
    question:'電流の向きによる違いをどう説明する？',
    keep:['正負の電流で測った共鳴線を比較する','無通電の測定を基準にしました。','同じ温度、同じ磁場で電流だけを反転して測りました。'],
    revise:['電流が作る磁場の影響も考慮する','電流が作る磁場も、電流を反転すると向きが変わります。','線幅とピーク位置を分けて検討する必要があります。']
  };
  if(d.sweepKind==='splitting')return {
    question:'磁場を変えた測定から何が言えそう？',
    keep:['磁場ごとに分裂の有無を示す','一定温度で磁場を変えて共鳴線の形を比べました。','異なる磁場で二本の線を見分けられるか確認しました。'],
    revise:['線幅で制限される分解能も示す','一本に見える場合でも、幅より小さな分裂は否定できません。','磁場が弱いところほど小さな分裂の判定が難しくなります。']
  };
  if(d.beam44)return {
    question:'追加の分散を見て、バンドの対応をどこまで主張できるかな？',
    keep:['追えた範囲で分散の特徴を比較する','同じエネルギー基準で、強度の尾根が見える範囲を比べました。','元のスペクトルでピークを確認した範囲に限って比較しました。'],
    revise:['同じバンドと断定せず、観測した分散を報告する','強度の強弱は光の偏光でも変わり、別のバンドを拾う可能性があります。','同じバンドを連続して追えるか、中間の方位でも測定が必要です。']
  };
  if(t.kind==='arpes')return {
    question:'測定条件を変えたとき、どこまで同じバンドだと言えそう？',
    keep:['同じバンドを追えていると考える','波数を変えると、どちらも谷の底から両側へエネルギーが上がります。','どちらもフェルミ準位の下にバンドの底が見えています。'],
    revise:['同じバンドと断定せず、分散の形を報告する','分散の形が似ていても、別のバンドが重なっている可能性があります。','谷の底のエネルギーだけでは、同じバンドかどうか区別できません。']
  };
  if(t.kind==='nmr'&&d.mode==='t1')return {
    question:'各温度で回復曲線を取り直してみて、1/T₁ の変化をどう説明する？',
    keep:['緩和率の温度変化を前の結果と併せて示す','同じ磁場で測り直し、各温度の回復曲線から 1/T₁ を求めました。','前の測定と温度が重なるところで、同じ式を使って緩和時間を比べられます。'],
    revise:['転移温度の断定を避け、緩和率の変化を報告する','測定した温度と温度の間で、どこから変化したかまでは決められません。','回復曲線のフィットの誤差も考えると、変化が始まる温度を一点に絞るのは難しいです。']
  };
  if(t.kind==='nmr'&&(d.material==='s'||![...(d.temperatureScans||d.originalSeries||[]),d].some(scan=>
    scan.points?.length&&AnalysisData.spectrumPeaks(scan.points).length===2)))return {
    question:'共鳴線の位置と幅、測り直した図からどこまで言えそう？',
    keep:['一本の共鳴線としてピークの位置を追う',repeat?'同じ周波数刻みで測り直しても、ピークは一つずつ追えました。':'周波数を細かく刻んでも、ピークは一つずつ追えました。','同じ基準周波数で、各温度のピークの位置を比較できます。'],
    revise:['ピーク位置に加えて線幅の不確かさも示す','ピークが一本に見えても、線幅より小さな構造までは見分けられません。','線の形が変わると、どこを中心とするかで読み取る位置も変わります。']
  };
  if(t.kind==='nmr')return {
    question:repeat?'同じ周波数刻みで測り直して、共鳴線の形は再現した？':'周波数の刻みを細かくしたら、共鳴線の形はどう見えた？',
    keep:['共鳴線に二つのピークがあると書く',repeat?'同じ周波数刻みで測り直した図でも、二つの山の間に谷が見えます。':'細かく測った点をたどると、二つの山の間に谷が見えます。','それぞれの山をいくつもの測定点で追えるので、偶然の跳ね上がりとは考えにくいです。'],
    revise:['二つの山の起源については断定を避ける','ピークが二つ見えても、別々の相から来たとは限りません。','この磁場での線の形だけでは、分裂の原因までは絞れません。']
  };
  if(d.noTransition&&t.key!=='pressure'&&['ac','resist'].includes(t.kind)){
    const signal=d.mode==='resist'?'抵抗の急な低下':'反磁性の立ち上がり';
    return {
      question:d.field+' Tで測り直した結果から、どこまで言えるかな？',
      keep:['測定範囲では転移を確認できなかったと書く','最低温度まで'+signal+'は見られませんでした。','同じ磁場で測り直しても、転移を示す変化は見えませんでした。'],
      revise:['転移がないと断定せず、測定の限界を示す','測定下限より低い温度での変化は判断できません。','信号のばらつきより小さな変化を見落とす可能性があります。']
    };
  }
  if(t.kind==='ac')return {
    question:repeat?'同じ温度点で測り直して、反磁性の立ち上がりは再現した？':'温度を細かく刻み直して、反磁性の立ち上がりをどう読む？',
    keep:['低温で反磁性が現れると結論づける',repeat?'同じ温度点で測り直しても、冷却に伴って実部が負の側へ変わりました。':'測定点を増やすと、冷却に伴って実部が負の側へ変わる様子を追えました。','低温側では複数の点で負の信号が続いています。'],
    revise:['転移温度には幅を持たせる','実部が下がり始める温度と、変化の中点は少し違います。','高温側のどこを背景に取るかで、立ち上がりの位置が動きます。']
  };
  if(t.key==='pressure'&&d.noTransition)return {
    question:d.pressure+' GPaで別の試料を測ってみて、どこまで言えそう？',
    keep:['測定範囲では転移を確認できなかったと書く','最低温度まで冷やしても、抵抗は有限のままでした。','この圧力では、超伝導転移と判断できる急な抵抗低下は見えませんでした。'],
    revise:['超伝導がないという断定を避け、測定の下限を示す','もっと低い温度で転移する可能性は残っています。','温度範囲を明記して、この範囲で観測できる変化に限って議論します。']
  };
  if(d.crystal44&&d.mode==='mag')return {
    question:'別の結晶でも低温で遮蔽率が大きくなったね。体積分率をどこまで見積もれるかな？',
    keep:['遮蔽率の増加が再現したと書く','同じ弱い磁場で、どちらの結晶にも大きな反磁性が現れました。','常伝導状態の磁化を差し引いても、低温で大きな信号が残りました。'],
    revise:['体積分率は目安だと明記する','結晶の形による反磁場の影響を無視しています。','試料表面を流れる遮蔽電流の影響もあり得ます。']
  };
  const magnetic=t.key==='magnet',mag=d.mode==='mag';
  const feature=magnetic?(mag?'磁化のピーク':'抵抗の折れ曲がり'):(mag?'反磁性の立ち上がり':'抵抗の落ち込み');
  const sign=magnetic?(mag?'山の両側で磁化が小さくなっています。':'異常の前後で抵抗の傾きが変わっています。'):
    (mag?'低温側では磁化が負で、温めるとゼロに近づきます。':'冷やすと抵抗がほぼゼロまで下がります。');
  return {
    question:'別の試料で測った'+feature+'、最初の図と比べてどうかな？',
    keep:[feature+'は再現したと書く','両方の試料で、'+sign,'同じ磁場で測ると、二つの試料のほぼ同じ温度域に変化が見えます。'],
    revise:['再現したのは変化の傾向までと書く','二つの試料だけで、試料ごとのばらつきの大きさまでは決められません。',magnetic?'異常の形が似ていても、転移温度が一致するかは誤差を含めて考える必要があります。':'転移の始まりと中点のどちらを使うかで、試料間の差の見積もりが変わります。']
  };
}
function reviewReasoning(t,p,d){
  return reasoning(t,d,repeatedGrid(t,p.figures,d));
}
function discuss(s,p,extra){
  const i=p.project,r=reviewReasoning(s.m.projects[i],p,extra.d);
  const prompt=extra.step==='conclusion';
  const options=prompt?['keep','revise'].map(k=>({
    id:'paper:conclusion:'+i+':'+k,label:k==='keep'?'元の結論を維持する':'結論を修正する',desc:r[k][0]+'。'
  })):r[p.conclusion].slice(1).map((label,k)=>({id:'paper:discuss:'+i+':'+k,label}));
  MX.ask(s,advisor(s,i),prompt?'補足図 S1、これで原稿と見比べられるね。'+r.question:
    '「'+r[p.conclusion][0]+'」か。そう考えた理由も査読者に伝えよう。どう説明する？',options,'room','補足図 S1 の考察');
  const panel=p.supplementFigures?.[0];
  s.m.queue.at(-1).figure=overlayRef(s.m.projects[i],panel,i,s)||{project:i,index:extra.index};
}
function details(report,kind,verified,t,target,figures){
  let value=report.verdict,task='',note='';
  if(value==='major'){
    if(kind==='resist'&&verified){
      if(report.ticket<.5)task='analysis';else value='minor';
    }else task=report.ticket<.4?'experiment':report.ticket<.8?'analysis':'both';
  }
  // The beamline offers six distinct settings. A manuscript using all
  // of them cannot be asked for a seventh cut of this material.
  if(value==='major'&&target?.beam44&&MEvents.beamDirections.every(dir=>
    MEvents.beamTemps.every(temp=>target.conditions.includes(beamKey({direction:dir,temperature:temp})))))task='analysis';
  const onlyRelaxation=kind==='nmr'&&target?.mode==='t1';
  const field=target?.mode==='mag'&&!(target.field>0)?'1 mTで':
    Number.isFinite(target?.field)?(globalThis.MScience?.fieldLabel?.(target.field)??target.field+' T')+'で':'';
  const magnet=t?.key==='magnet';
  if(value==='accepted')note='ご投稿の論文を採択いたします。オンライン掲載は2週間後を予定しています。';
  if(value==='rejected')note=report.desk?'編集部で検討した結果、今回は外部査読に進めないこととなりました。':'査読報告を踏まえて検討しましたが、残念ながら本誌での掲載は見送ります。';
  if(value==='minor'){
    const small={nmr:'測定核と磁場の向きを図の説明にも追記してください。',arpes:'波数の原点と測定方向が分かるよう、図に対称点を示してください。',ac:'図中の信号が交流磁化率の実部か虚部か、説明に明記してください。'};
    note=target?.sweepKind==='piezo'?'引張と圧縮の符号を図の説明に明記してください。':kind==='resist'&&!verified?(target?.precisionMismatch?
      '試料AとBで測定精度が異なります。精度の違いを踏まえ、再現性についてどこまで言えるか考察してください。':
      '同じ条件で測った別試料との比較が示されていません。再現性についてどこまで言えるか、考察に明記してください。'):
      small[kind]||'図と本文で使う記号を統一し、主な結論を要旨にも明記してください。';
  }
  if(value==='major'){
    const add={
      nmr:field+(onlyRelaxation?'回復曲線を高精度で再測定し、各温度でフィットした結果から 1/T₁ の温度依存性を示してください。':'周波数の刻みを細かくしてスペクトルを再測定し、共鳴線の形を詳しく示してください。'),
      arpes:'別の測定条件でも同じバンドを追えますか。追加の分散データを示してください。',
      resist:target?.precisionMismatch?
        (target.hasXrd?'目的相の回折ピークを確認しました。':'')+'試料AとBで測定精度が異なります。'+field+'両試料の精度をそろえ、再現性を示してください。':
        target?.hasXrd?
        '目的相の回折ピークを確認しました。別の結晶でも'+field+(target.mode==='mag'?'磁化の低下':'抵抗の低下')+'が再現するか、同じ条件で測定した結果を示してください。':
        t?.key==='pressure'?'同じ圧力と磁場で別の試料も測定し、抵抗曲線の再現性を示してください。':
        '同じ条件で別の試料も測り、'+(magnet?'磁気転移に伴う異常':'超伝導転移')+'が再現するか示してください。',
      ac:'転移付近を細かい温度刻みで測り、反磁性の立ち上がりを示してください。'
    };
    const study={
      nmr:onlyRelaxation?'回復曲線のフィット範囲を変え、緩和時間の不確かさを評価してください。':'共鳴線の幅を考慮すると、ピークの位置はどの程度の精度で決まりますか。',
      arpes:'背景の引き方によってピーク位置がどれだけ変わるか、見積もりを示してください。',
      resist:t?.key==='pressure'?'転移の判定基準と測定の下限温度を示し、各圧力で転移の有無をどこまで判断できるか議論してください。':
        verified?'試料ごとに同じ基準で転移温度を求め、その差が誤差の範囲内か議論してください。':'転移温度の決め方を変えると、結論は変わりますか。判定基準による違いを見積もってください。',
      ac:'背景信号の差し引き方が、転移温度の決定に及ぼす影響を評価してください。'
    };
    if(target?.noTransition&&t?.key!=='pressure'&&['resist','ac'].includes(kind)){
      add[kind]=kind==='ac'?field+'低温まで交流磁化率を細かく測り、反磁性の有無を確かめてください。':
        field+'別の試料でも同じ条件で測定し、最低温度までの曲線を比較してください。';
      study[kind]='測定下限と信号のばらつきを示し、転移の有無をどこまで判断できるか議論してください。';
    }
    if(repeatedGrid(t,figures,target)){
      if(kind==='ac')add.ac=field+'交流磁化率を前回と同じ温度点で測り直し、'+
        (target.noTransition?'低温の信号に再現性があるか確かめてください。':'反磁性の立ち上がりの再現性を示してください。');
      else if(!onlyRelaxation)add.nmr=field+'スペクトルを前回と同じ周波数刻みで測り直し、共鳴線の形の再現性を示してください。';
    }
    if(target?.sweep43){
      const axis={piezo:'一軸応力',current:'電流',splitting:'磁場'}[target.sweepKind];
      add[kind]=target.temperature+' Kで'+axis+'を変えた高精度の測定を追加し、再現性を示してください。';
      if(target.sweepKind==='piezo')study[kind]='応力のゼロ点が磁化の増加分の見積もりに及ぼす影響を示してください。';
    }
    note=(task==='analysis'?'':add[kind]||'追加の測定で、報告された特徴を確かめてください。')+
         (task==='both'?'　また、':'')+
         (task==='experiment'?'':study[kind]||'解析範囲を変えたときの誤差を評価してください。');
  }
  if(t?.kind==='theory'){
    if(value==='major'){task='analysis';note='近似の妥当性を確認し、計算条件を変えたときの不確かさを追記してください。';}
    if(value==='minor')note='模型に含めた相互作用と各図の単位の定義を明記してください。';
  }
  return {value,task,note};
}
function b4Result(s){
  const r=s.research,sub=r?.submission;
  if(!sub?.report||s.week<sub.week+sub.report.delay)return null;
  const kind=r.topic==='nmr'?'nmr':'resist',figs=sub.figures||r.paperEdition?.figures;
  return details(sub.report,kind,verifies(r,figs),r,reviewTarget(r,figs),figs);
}
function b4Notice(s){
  const sub=s.research?.submission;
  const result=b4Result(s);
  if(!result||sub.notified)return '';
  sub.notified=true;
  const prefix=sub.journal+'から返事が来たよ。';
  if(result.value==='accepted')return prefix+'採択やって！　卒研でここまで来たね。おめでとう。';
  if(result.value==='rejected')return prefix+'「'+result.note+'」やって。残念やけど、次はどの雑誌に合うか、一緒に考えよう。';
  return prefix+(result.value==='major'?'大きな修正が必要みたいやね。':'直すところは少なそうやね。')+'査読者のコメント、今のうちに読んでおこうか。\n「'+result.note+'」';
}
function newPaper(s,i) {
  const t=s.m.projects[i];
  const p={title:t.title,project:i,first:true,progress:0,edits:0,lv:0,status:'draft',journal:'',blocked:[],ceiling:20,history:[]};
  if(t.priorManuscript!=null)p.followupPaper=true;
  if(secondManuscript(s.m,i,p))p.title+='・第2報';
  s.m.papers.push(p);
  return p;
}
function log(p,w,text){p.history.push(date(w)+'　'+text);}
// Never reconstruct past skill bonuses from today's stats. For pre-45
// graduate drafts with a preserved panel list only the net gain is known.
function levelReason(p){
  if(!p?.lv)return '';
  if(p.levelReason)return p.levelReason;
  if(!p.first)return p.lv>=4&&p.lv<=7?'共著論文は共同研究への参加時に Lv.4〜7 から抽選':'';
  if((p.panelRules||p.gradeVersion===22)&&p.figures?.length&&p.figures.every(f=>Number.isFinite(f.lv))){
    const average=p.figures.reduce((sum,f)=>sum+f.lv,0)/p.figures.length;
    const base=MScience.figureFloor(average);
    if(p.lv>=base)return '図'+p.figures.length+'枚の平均 '+Number(average.toFixed(2))+' → Lv.'+base+
      (p.lv>base?'　執筆時の加点 +'+(p.lv-base):'')+'（旧記録）';
  }
  return '';
}
function announceLevel(q,p){
  const reason=levelReason(p);
  if(reason)q.paperLevelReason='論文 Lv.'+p.lv+'　'+reason;
}
function queueFirst(s,p,j,w,report){
  const t=s.m.projects[p.project];
  if(p.first&&t&&t.kind!=='theory'&&hasPriorPaper(s.m,p.project))
    p.previousRunIds=freezeRuns(s.m,t,previousRuns(s.m,t,p));
  else delete p.previousRunIds;
  if(p.first)freezePairs(s,t,p);
  p.journal=j[0];p.status='review';p.sent=w;
  delete p.revisionRequest;
  if(p.first)p.firstSent=w;
  delete p.supplementPreviousRunIds;delete p.supplementSent;
  p.verified=manuscriptEvidence(t,p);p.kind=t?.kind||'joint';
  p.reviewTarget=reviewTarget(t,p.figures);
  p.report=report||rollFirst(s,j[0],p.lv);p.due=w+p.report.delay;
  // A promotion can change difficulty while the manuscript is under review.
  p.guaranteedFirst=!report&&!!s.flags?.superEasy;
  p.round=0;
  log(p,w,j[0]+'に投稿　Lv.'+p.lv);
}
function resubmit(s,p){
  if(p.first)freezePairs(s,s.m.projects[p.project],p);
  if(p.first&&p.status==='major')p.revisionRequest??=p.comment;
  if(p.first)p.firstSent??=p.sent;
  if(p.first)p.verified=manuscriptEvidence(s.m.projects[p.project],p);
  if(p.first&&!p.round&&p.supplementFigures?.length){
    const t=s.m.projects[p.project];
    p.supplementPreviousRunIds=freezeRuns(s.m,t,supplementRuns(s.m,t,p));
    p.supplementSent=s.m.w;
  }
  p.status='review';p.round=(p.round||0)+1;p.sent=s.m.w;
  p.report={delay:MX.int(s,4,12),desk:false,verdict:rr(s)<.7||p.round>=2||s.flags?.superEasy?'accepted':'minor',ticket:0};
  p.due=p.sent+p.report.delay;
  log(p,p.sent,'修正版を再投稿（'+p.round+'回目）');
}
function init(s){
  const m=s.m,r=s.research||{},sub=r.submission;
  m.papers=[];m.selection={};
  for(const [i,d] of (m.projects[0]?.data||[]).entries()){
    if(d.w===0&&r.raw?.[i]?.id!=null)d.rawId=r.raw[i].id;
  }
  if(!r.paper&&!r.submitted)return;
  const p=newPaper(s,0);
  p.progress=4;p.lv=sub?.level||r.paper||4;p.edits=Math.min(2,Math.max(0,(r.edits||1)-1));
  const reason=sub?.levelReason||r.paperEdition?.levelReason;
  if(reason)p.levelReason=reason;
  p.figures=(sub?.figures||r.paperEdition?.figures||[]).map(g=>({title:g.name||g.title||g.key,lv:g.level||g.lv,key:g.key,sourceIds:g.sourceIds}));
  if(r.submitted){
    const w=Number.isFinite(sub?.week)?sub.week-51:0;
    queueFirst(s,p,journal(sub?.journal||r.journal)||journals[0],w,sub?.report);
    p.notified=!!sub?.notified;
    if(sub?.cakeCelebrated){
      p.cakeCelebrated=true;
      if(sub.readerQuestion)p.readerQuestion=sub.readerQuestion;
      // Already published in B4, including older saves from before this award.
      p.editorsChoice=sub.editorsChoice===true;
    }
  }
}
function orderBeam(s){
  const p=s.m.papers.find(requestedBeam);
  s.m.beamRequest=p?.project??null;
}
const jointAuthor=p=>p.who==='量子ビーム研の先輩'?'beamD':p.who||'prof';
const juniorPaper=p=>p.junior||p.title?.endsWith('との共同研究');
// A coauthor can have left the group between submission and publication.
const jointPlace=(s,p)=>MSocial.members(s).some(a=>a.id===jointAuthor(p))?'room':'home';
function juniorThanks(p){
  return {
    solve:'先輩と測定記録を並べて気づいた違い、最初の図にしました。',
    show:'先輩と試した確認の手順、写真を添えて説明しました。',
    read:'先輩が教えてくれた論文、引用しました。条件の違いも表にしましたよ。'
  }[p.advice]||'先輩と見比べた図、原稿に入れましたよ。';
}
function partnerReply(m,p,value){
  const n=m.papers.filter(x=>!x.first&&x!==p&&x.who===p.who&&x.sent!=null&&x.sent<p.sent).length;
  const first='「'+p.title+'」の返事が来たよ。';
  if(juniorPaper(p))return '先輩、「'+p.title+'」の件です。'+(value==='accepted'?'採択です！　相談に乗ってくれて、ありがとうございました！':
    value==='major'?'もう少し確かめたい点があるそうです。調べてから、結果をお見せしますね。':'図の説明を直して送りますね。あと少しです！');
  if(value==='accepted')return first+[
    '採択やって！　あのとき一緒に頑張った甲斐があったね。',
    p.round?'通ったよ！　修正のときに書き足したところ、査読者も納得してくれたみたい。':'そのまま採択やって！　うれしくて、さっきから何回もメールを読み返してる。',
    '採択されたよ。次のゼミでみんなにも報告しよう。'
  ][n%3];
  if(value==='major')return first+(n%2?'追加で確かめてほしいって。手元のデータを洗い直して、また連絡するね。':'もう少し検証してほしいって。こっちで対応して、修正版を回すね。');
  if(p.round)return first+'前の修正は通ったよ。あと凡例に測定条件を足して、もう一度送っておくね。';
  return first+(n%2?'あと少しやね。図の説明を直したら、もう一度送っておくよ。':'図と文章を少し直せばよさそう。こっちで返しておくね。');
}
// A later minor edit can replace the referee's first question. Pair that
// question with the actual reply, even after the player changes projects.
function acceptedRevision(s,p,t){
  if(!p.round||!p.revisionRequest||!t)return;
  const f=p.supplementFigures?.[0],lead='最初の指摘、覚えてる？\n「'+p.revisionRequest+'」';
  if(f?.project===p.project&&p.discussion){
    const outcome=p.conclusion==='revise'?'結論を見直した理由':'結論を支える根拠';
    const q=MX.say(s,advisor(s,p.project),lead+'\n補足図 S1 をもう一度見ようか。返答書の「'+p.discussion+'」っていう一文、'+outcome+'が伝わるね。','room','採択までの道のり');
    const panel=overlayRef(t,f,p.project,s);
    if(panel)q.figure=panel;
    else if(t.figs[f.index]?.data===f.data){
      q.figure={project:p.project,index:f.index};
      const edition=mutableEdition(s,t,f);
      if(edition)q.figure.edition=edition;
    }
    q.plotVersion='補足図 S1';
  }else if(p.analysisTable){
    MX.say(s,advisor(s,p.project),lead+'\n「'+analysisTopic(s,p)+'」の表、作ってよかったね。条件を変えるとどれだけ結果が動くか、一目で分かるようになったよ。','room','採択までの道のり');
  }
}
function deliver(s,p){
  const m=s.m,t=m.projects[p.project];
  if(p.first){
    p.reviewTarget=requestedTarget(t,p);
    // Rebuild evidence for older submissions that saved a project-wide flag.
    p.verified=manuscriptEvidence(t,p);
  }
  // Resolve the original comments once. A revision may receive one specific
  // follow-up. Older saves can already have a further minor decision queued.
  if(p.report.verdict==='minor'&&p.round>=2)p.report.verdict='accepted';
  const result=details(p.report,p.kind,p.verified,t,p.reviewTarget,p.figures);
  if(result.value==='minor'&&p.round===1){
    result.note=p.supplementFigures?.length?'追加の図で疑問が解けました。本文にも補足図 S1 を参照する一文を入れてください。':
      p.first?'前回の指摘には十分お答えいただきました。最後に、図中の記号の単位をキャプションにも補ってください。':
      '修正内容を確認しました。最後に、図の凡例に測定条件を追記してください。';
  }
  const {value,task}=result;
  const late=value==='accepted'&&p.due>0&&p.due<m.w;
  const note=late?'ご投稿の論文を採択いたします。オンライン掲載'+(p.due+2<=m.w?'日':'予定日')+'は'+date(p.due+2,m)+'です。':result.note;
  if(p.first&&value==='major')p.revisionRequest=note;
  p.status=value;p.comment=note;log(p,p.due,p.journal+'　'+labels[value]);
  if(value==='rejected'){
    p.blocked.push(p.journal);
    p.ceiling=Math.min(p.ceiling,journal(p.journal)[1]);
  }else if(value==='accepted'){
    p.accepted=p.due;
    p.online=p.due+2;
  }else if(!p.first){
    p.partnerDue=p.due+(value==='major'?4:2);
  }else{
    p.experiment=['both','experiment'].includes(task);
    // Keep a real first-author request even after resubmission changes
    // the report. Pure theory has a convergence check, never a remeasurement.
    if(p.experiment||p.kind==='theory'&&value==='major')
      p.reviewLesson={week:p.due,request:note};
    p.analysis=['both','analysis'].includes(task);
    p.singleFollowup=task==='analysis';
    p.answer=false;
    p.arrives=0;
    p.dataAtReview=m.projects[p.project].data.length;
    if(p.kind==='arpes'&&p.experiment)orderBeam(s);
  }
  if(p.notified){delete p.notified;return;}
  const verdict=decision(value,p.report.desk)?.code;
  const old=p.due<1?'卒業前に届いたメールを開いた。\n':late?date(p.due,m)+'に届いていたメールを開いた。\n':'';
  if(!p.first){
    MX.say(s,jointAuthor(p),partnerReply(m,p,value),jointPlace(s,p),p.journal+'　共著').reviewVerdict=verdict;
    return;
  }
  const tail=value==='rejected'?(p.report.desk?'次はこの分野の人によく読まれる雑誌を探してみよう。':'査読者の指摘を読み直して、別の雑誌に出す前に直せるところを探そう。'):
    value==='accepted'?(p.round?'あの返答書、何度も書き直してよかった。':'えっ、このまま通った？　もう一度メールを読み返した。'):
    p.experiment&&dist(s,p.project)?'追加の測定は、卒研の先生に条件を添えてお願いしよう。':
    noIndependentCut(m,t,p)?'まだ使っていない条件を測るか、元の分散の追加解析で答えよう。':
    p.experiment&&p.kind==='arpes'?(unusedMap(t,p,m)?'原稿に載せなかった測定に、条件の違うものがある。見比べてみよう。':MEvents.beamAhead(s)?'次のビームタイムで測れるよう、みんなに相談しよう。':'今年度の施設実験は終了した。追加測定の引き継ぎを先生に相談しよう。'):
    p.experiment?'実験ノートを開いて、前の測定条件を確かめよう。':
    p.analysis?'まずは同じデータで解析の条件を変えてみよう。':'本文を直して、変更した箇所を返答書にまとめよう。';
  MX.say(s,'me',old+'「'+p.title+'」への返事'+(late?'。':'が届いた。')+'\n「'+note+'」\n'+tail,'room',p.journal+'　編集部からのメール').reviewVerdict=verdict;
  if(value==='accepted')acceptedRevision(s,p,t);
}
// Paper dates and the sender stay unchanged during the trip. The actual
// lab party is queued by MX for the player's return, unlike a mailed photo.
function travelMail(s,first){
  if(!s.m.queue?.length||!globalThis.MOverseas?.away(s))return;
  for(const q of s.m.queue.slice(first)){
    if(q.paperMail||q.cake&&q.place==='room')continue;
    // On load only the old paper scenes qualify, never the travel dialogue.
    if(first===undefined&&!q.reviewVerdict&&!q.editorsChoice&&!q.cake&&
       !/^(共著論文の投稿|掲載論文への問い合わせ|(共著|筆頭)論文が掲載された！|卒研の研究室からメール)$|　(共著|編集部からのメール|追加実験)$/.test(q.title))continue;
    q.place='lab';q.paperMail=true;
    if(q.editorsChoice&&q.actor==='me')q.text=q.text.replace('今日のゼミで報告しよう。','帰ったらゼミで報告しよう。');
  }
}
// The issue date belongs to the journal, even if the student is on leave.
// Process only scheduled decisions and publications during a calendar jump.
// A revised paper, new submission or measurement must wait for the return.
function throughDeadline(s,from,due){
  for(let w=from;w<=due;w++)for(const p of s.m.papers)editorialUpdate(s,p,w);
}
// The final venue and the published work determine the reader's question.
// No editorial, research or celebration draws are consumed here.
function readerQuestion(name,kind){
  const theory=kind==='theory',joint=kind==='joint';
  const methods={
    nmr:'私たちも同じ物質で測定しています。磁場の強さなど、図に使った測定条件を教えていただけますか？',
    arpes:'私たちの分散図と重ねてみたいです。測定した方向や温度を教えていただけますか？',
    ac:'私たちも交流磁化率を測っています。どの磁場で測定したデータか教えていただけますか？',
    resist:'同じ物質の試料を測ってみたいです。図に用いた試料と測定条件を教えていただけますか？',
    theory:'同じ模型を私たちの手法でも解いてみたいです。計算手法と精度を教えていただけますか？'
  };
  const question={
    JPSJ:methods[kind]||'私たちの研究室でも同じ現象を追っています。条件をそろえて結果を比べてみませんか？',
    PRB:theory?'別の模型で似た結果が出ました。計算手法と精度を教えていただけますか？':
      joint?'私たちの模型でこの結果を説明できそうです。比較に使える数値データはありますか？':
      'この結果を計算で再現したいと思っています。図の数値と比較するため、測定条件を共有いただけますか？',
    PRL:theory?'この予言を実験で検証したいです。最初に測るなら何がよいでしょうか？':
      'この結論をほかの物質でも確かめたいです。どの測定条件をそろえればよいでしょうか？',
    'Nature Communications':'分野の異なるメンバーで論文を読みました。図の元になったデータは、どのような条件で得られたのでしょうか？',
    'Science Advances':'別の物質群でも調べたいです。比較の基準にしたいので、図の条件を教えていただけますか？',
    'Nature Physics':'この現象が現れたときの条件を、次の研究会で議論しませんか？　まずは図の条件を伺いたいです。',
    Nature:theory?'私たちの試料で予言を確かめられるかもしれません。実験の計画を一緒に立てませんか？':
      '国際共同研究で、複数の手法からこの現象を調べる計画です。最初の打ち合わせでお話しいただけませんか？',
    Science:'材料と物理の合同セミナーでこの論文を紹介します。図を正確に説明したいので、データを取った条件を教えていただけますか？'
  };
  return question[journal(name)?.[0]];
}
// The free reply stays in the paper menu until sent. Keep the publication
// scene passive when it arrives on a trip, during leave or in a forced week.
// Saved choices use the manuscript index, not the currently open notebook.
const canReply=p=>p?.first&&p.status==='published'&&!!p.readerQuestion&&!p.readerReply;
function replyFigures(p){
  return [...(p.figures||[]),...(p.supplementFigures||[]).filter(f=>f.project===p.project)].filter(f=>f?.title);
}
// B4 manuscript entries keep the original key and measurement IDs. Their
// published panels live in the undergraduate submission, not in the working
// notebook where the same key can acquire another panel after reanalysis.
function inherited(t,f){
  return t.origin==='b4'&&f.key&&f.sourceIds?.length&&f.data==null&&
    !f.dataIndices&&!f.sourceIndices&&!f.phaseEdition&&!f.resistanceEdition;
}
const sameB4Runs=(f,g)=>g?.key===f.key&&g.sourceIds?.length===f.sourceIds.length&&
  g.sourceIds.every((id,i)=>id===f.sourceIds[i]);
// A comparison first written up after graduation has no B4 manuscript.
// Use the archived B4 sweeps with this manuscript's caption and grade.
// Do not copy points from the working graduate notebook on a later reply.
function graduatePair(s,t,f){
  if(!inherited(t,f)||!f.key.startsWith('pair:')||f.sourceIds.length<2)return;
  const g=s.research?.graphs?.find(v=>v.kind==='pair'&&sameB4Runs(f,v));
  if(!g||g.name!==f.title||!g.xLabel||!g.yLabel||f.ylabel&&g.yLabel!==f.ylabel||
     !(g.series?.length>1)||!g.series.every(r=>r.points?.length))return;
  const rows=sources(t,f);
  if(rows.length!==f.sourceIds.length||!rows.every((r,i)=>r.w===0&&r.rawId===f.sourceIds[i]))return;
  const probes=rows.map(r=>[readerMethod(t,r.mode),rowConditions(t,[r],f)]);
  return {...g,name:f.title,level:f.lv,lv:f.lv,probes};
}
function freezePairs(s,t,p){
  if(t?.origin!=='b4'||!p.panelRules)return;
  for(const f of p.figures||[]){
    if(f.pairEdition)continue;
    const pair=graduatePair(s,t,f);
    if(!pair)continue;
    // Later reanalysis, including in-place changes to a legend or point,
    // must not silently rewrite either the panel or the cited settings.
    f.sourceIds=f.sourceIds.slice();
    f.pairEdition=JSON.parse(JSON.stringify(pair));
  }
}
function b4Edition(s,t,f){
  if(!inherited(t,f))return;
  const r=s.research,sameRuns=g=>sameB4Runs(f,g);
  if(f.pairEdition?.series?.length&&sameRuns(f.pairEdition))return f.pairEdition;
  // Older M1 manuscripts can be replayed only when the original comparison
  // and all its B4 measurement IDs survive. Otherwise retain the warning.
  if(!r?.submission&&!r?.paperEdition&&f.key.startsWith('pair:'))return graduatePair(s,t,f);
  if(r?.submission)return r.submission.figures?.find(g=>g.key===f.key&&g.series?.length&&(!g.sourceIds||sameRuns(g)));
  // A B4 draft submitted in graduate school keeps the captions and levels,
  // but shares the immutable sweeps with the undergraduate notebook.
  const saved=r?.paperEdition?.figures?.find(g=>sameRuns(g)&&g.name===f.title&&g.level===f.lv);
  if(!saved)return;
  if(saved.series?.length)return saved;
  if(!r.graphs||saved.kind==='phase')return;
  const source=r.graphs.find(g=>g.key===saved.key)||r.archivedSlopes?.[saved.key];
  if(!sameRuns(source)||source.kind!==saved.kind||!source.series?.length)return;
  return {...saved,series:source.series};
}
function attachmentTitle(s,t,f){
  if(inherited(t,f)&&!b4Edition(s,t,f)){
    const live=t.figs[figureIndex(t,f)];
    if(live)return live.title+'（研究ノートの最新版）';
  }
  return f.title;
}
const phaseCondition=(axis,v)=>axis==='電流 (mA)'?v.currentMA+' mA':v.fieldT+' T';
// Notebook phases are live figures. A manuscript needs its own coordinates,
// including unresolved points, lower limits and any inherited B4 fields.
function phaseEdition(t,f,s){
  const series=f.originalSeries?.length?f.originalSeries:[{label:f.condition||f.title,points:f.points,unresolved:f.unresolved}];
  if(!series.some(v=>v.points?.length||v.unresolved?.length))return;
  const rows=sources(t,f).concat((f.archiveIndices||[]).map(i=>s.m.projects[0]?.data[i]).filter(Boolean));
  const conditions=f.phaseSources?.length?[...new Set(f.phaseSources.map(v=>
    phaseCondition(f.xlabel,v)))].join(' ／ '):rowConditions(t,rows,f);
  const nmr=f.phaseSources?{phaseSources:f.phaseSources,temperatureCriterion:'nmr-transition',pointsOnly:true}:{};
  return JSON.parse(JSON.stringify({name:f.title,kind:'phase',xLabel:f.xlabel,yLabel:f.ylabel,series,conditions,lv:f.lv,...nmr}));
}
// R(T) and R(T) with its derivative share an acquisition. Preserve the
// submitted panel and labels, referencing its immutable samples only once.
function resistanceRun(t,f){
  if(!Number.isInteger(f.data)||f.sourceFigures||f.sourceIndices||f.dataIndices||f.overlay!=null||
     observable(f)!=='single'||f.mode&&f.mode!=='resist')return;
  const d=t.data?.[f.data];
  if(d?.mode==='resist'&&d.thermal43&&d.points?.length&&(!f.ylabel||f.ylabel===d.ylabel))return d;
}
function freezeResistance(s,t,f,stored){
  if(!resistanceRun(t,f))return;
  const g=MThermal.chart(t,f,s);
  if(!g)return;
  const {series,upperPanel,...header}=g;
  const {points,...trace}=series[0];
  stored.resistanceEdition={...header,series:[trace]};
  if(upperPanel){
    const {points,...panel}=upperPanel;
    stored.resistanceEdition.upperPanel=panel;
  }
}
function savedResistance(s,t,f){
  const d=resistanceRun(t,f);
  if(!d)return;
  const g=f.resistanceEdition;
  if(!g)return MThermal.chart(t,{...f,thermal43:true,points:d.points,
    resistanceDerivative:f.resistanceDerivative||f.title?.includes('温度微分')},s);
  return {...g,series:[{...g.series[0],points:d.points}],
    ...(g.upperPanel?{upperPanel:{...g.upperPanel,points:AnalysisData.slopePoints(d.points)}}:{})};
}
// These notebook figures can change in place. Keep the displayed panel
// in sync with its own level, even if another figure takes over its slot.
function mutableEdition(s,t,f){
  if(f?.phase)return savedPhase(s,t,f);
  if(f?.derived==='mh')return globalThis.MMagnetic?.edition(t,f);
  if(!f||!resistanceRun(t,f))return;
  const graph=savedResistance(s,t,f);
  if(graph)return {...graph,lv:f.lv};
}
function figureIndex(t,f){
  const i=t.figs.findIndex(g=>(!f.key?g.title===f.title:g.key===f.key)&&(f.data==null||f.data===g.data));
  if(i>=0||!resistanceRun(t,f))return i;
  return t.figs.findIndex(g=>g.data===f.data&&resistanceRun(t,g));
}
function savedPhase(s,t,f){
  if(!f.phase)return;
  if(f.phaseEdition)return f.phaseEdition;
  if(f.points?.length)return phaseEdition(t,f,s);
  const live=t.figs[figureIndex(t,f)];
  // Pre-145 manuscripts kept the indices, not the values. Replay only the
  // cited measurements. Do not borrow a later, finer acquisition.
  const rows=sources(t,f);
  if(rows.length>=3&&rows.length===f.dataIndices?.length&&(!f.conditionCount||rows.length===f.conditionCount)){
    const old={...t,figs:[],data:rows};
    const restored=f.sweep43?MSweeps.phase(s,old):MThermal.phase(s,old).find(g=>g.key===f.key);
    if(restored&&restored.dataIndices.length===rows.length&&!restored.archiveIndices?.length)return phaseEdition(old,restored,s);
  }
  if(!live)return;
  const graph=phaseEdition(t,live,s);
  if(!graph)return;
  const included=live.dataIndices||experimentRows(t,live).map(d=>t.data.indexOf(d));
  if(included.length&&included.length===f.dataIndices?.length&&included.every(i=>f.dataIndices.includes(i))&&
     live.measured===f.measured&&!live.archiveIndices?.length&&!live.phaseSources?.some(v=>!v.week))return graph;
  return {...graph,name:live.title+'（研究ノートの最新版）',latest:true};
}
function readerFields(t,d,f){
  if(t.key==='splitting'&&d.scans?.length){
    // An overlay shows a single field only for spectra, not for Δf(H).
    const fixed=f?.phase?f.phaseEdition?.series?.[0]?.label||f.condition:
      f?.key?.startsWith('overlay:')&&['single','knightAxis'].includes(observable(f))&&MScience.fieldLabel(MOverlay.splitField);
    const fields=[...new Set(d.scans.map(v=>v.field).filter(Number.isFinite).map(MScience.fieldLabel))];
    if(fixed&&fields.includes(fixed))return fixed;
    return fields.join('、');
  }
  return Number.isFinite(d.field)?MScience.fieldLabel(d.field):'';
}
function readerRange(d,f){
  // Report the actual acquisition, not the current setting in the lab.
  const range=(values,name,unit,showCount=false)=>{
    const xs=values.filter(Number.isFinite);
    if(!xs.length)return '';
    const lo=Math.min(...xs),hi=Math.max(...xs);
    return name+' '+lo+(hi===lo?'':'〜'+hi)+unit+(showCount?'（'+xs.length+'点）':'');
  };
  if(d.mode==='xrd')return range((d.points||[]).map(p=>p[0]),'回折角 2θ','°',true);
  if(d.sweepKind==='piezo')return range((d.points||[]).map(p=>p[0]),'一軸応力',' GPa');
  if(d.sweepKind==='current'){
    const currents=(d.scans||[]).map(row=>row.currentMA);
    const cut=f?.phase||f&&isComparison(f)&&['single','knightAxis'].includes(observable(f));
    if(cut&&currents.includes(-5)&&currents.includes(5))return '電流 ±5 mA';
    return range(currents,'電流',' mA');
  }
  return '';
}
function rowConditions(t,rows,f){
  const facts=rows.map(d=>{
    if(t.kind==='theory')return [TheoryData.methods[d.method],d.fine?'高精度':'標準',d.strainStudy?'面内ひずみ0.3％':''].filter(Boolean).join('・');
    return [d.sample||d.crystal44?MThermal.sampleLabel(d):'',d.direction,Number.isFinite(d.temperature)?d.temperature+' K':'',
      readerFields(t,d,f),readerRange(d,f),
      t.rangeTest&&d.mode==='resist'?((d.fixedRange??d.changed)?'固定レンジ':'自動レンジ'):'',
      Number.isFinite(d.pressure)?d.pressure+' GPa':'',Number.isFinite(d.currentMA)?d.currentMA+' mA':''].filter(Boolean).join('・');
  });
  return [...new Set(facts.filter(Boolean))].join(' ／ ')||(t.kind==='theory'?'模型と近似の選び方':'測定条件と解析の手順');
}
function readerIntent(t,p){
  if(p.readerIntent)return p.readerIntent;
  const name=journal(p.journal)?.[0];
  if(t.kind==='theory'&&['PRL','Nature'].includes(name))return 'verify';
  if(name==='Science')return 'seminar';
  if(name==='Nature Communications')return 'analysis';
  if(name==='Nature Physics')return 'requirements';
  if(name==='Science Advances'||name==='PRL')return 'material';
  if(name==='Nature')return 'joint';
  return name==='PRB'||t.kind==='theory'?'model':'sample';
}
const probes={
  orders:['中性子回折で波数 q = 0.4π/a 付近を測る','中性子回折で、教えてもらった波数の近くに磁気ピークが見えました。'],
  gap:['NMRで低温の緩和率 1/T₁ を測る','NMRで測ると、低温で緩和率がぐっと下がりました。'],
  topology:['ARPESでΓ点付近の分散を測る','ARPESでΓ点の両側にバンドが見えました。'],
  multipole:['9 Kの前後でNQRの線の分裂を調べる','9 K付近でNQRの線が二つに分かれました。'],
  predict:['合成した試料を冷やして電気抵抗の低下を調べる','試料を冷やしたら、抵抗が急に下がりました。'],
  highTc:['50 Kの前後でナイトシフトを測る','50 K付近でナイトシフトが変わり始めました。'],
  response:['電流を反転してNMR周波数の変化を調べる','電流の向きを変えると共鳴線のずれも反転しました。'],
  photo:['ARPESでフェルミ準位付近の分散を測る','ARPESで弱いバンドを追えました。'],
  state:['転移温度の上下で励起スペクトルを測る','転移温度より低温で励起のピークが見えました。'],
  compound:['組成を変えて超伝導転移を調べる','組成を変えると転移温度も変わりました。'],
  pressSC:['圧力を変えて転移温度を測る','圧力を変えると超伝導のドームが見えました。']
};
function readerMethod(t,mode){
  if(t.kind==='theory')return '';
  return {resist:'電気抵抗',mag:t.key==='piezo'?'磁化':'磁化（ZFC）',ac:'交流磁化率',
    spectrum:'NMRスペクトル',t1:'T₁',t1rate:'T₁',arpes:'ARPES',xrd:'X線回折'}[mode]||'その他の測定';
}
function readerDetails(s,t,p,f){
  const groups=new Map();
  function add(method,conditions){
    if(!groups.has(method))groups.set(method,new Set());
    for(const entry of conditions.split(' ／ '))groups.get(method).add(entry);
  }
  for(const g of f?[f]:replyFigures(p)){
    if(g.pairEdition?.probes?.length&&sameB4Runs(g,g.pairEdition)){
      for(const [method,conditions] of g.pairEdition.probes)add(method,conditions);
      continue;
    }
    const phase=savedPhase(s,t,g);
    // Only recover the cited B4 rows for the reply. They must not count as
    // new local measurements towards a second paper or a doctoral degree.
    const rows=inherited(t,g)&&(g.phase||g.key.startsWith('phase:'))?
      archiveRows(s.m,t,g):sources(t,g);
    // Retain archived conditions, except when the cited in-run sweeps
    // give the actual range or the fixed cut used on a temperature plot.
    const sweep=rows.some(d=>d.sweep43||t.key==='splitting'&&d.scans?.length);
    if(phase?.phaseSources?.length&&!sweep){
      // Even two transitions at the same field can come from different
      // probes. Group the saved points before deduplicating their fields.
      for(const v of phase.phaseSources)add(readerMethod(t,v.method),phaseCondition(phase.xLabel,v));
    }else if(phase?.conditions&&!sweep){
      add(readerMethod(t,(rows[0]||g).mode),phase.conditions);
    }else if(rows.length&&isComparison(g)&&Number.isFinite(g.temp)&&
        rows.every(d=>d.mode===rows[0].mode&&['spectrum','t1'].includes(d.mode))){
      // The plotted temperature belongs to the saved comparison, not to
      // every measurement in the paper or to today's overlay selection.
      const settings=rowConditions(t,rows,g).replaceAll(' ／ ','、');
      add(readerMethod(t,rows[0].mode),g.temp+' Kで比較（'+settings+'）');
    }else if(rows.length){
      for(const d of rows)add(readerMethod(t,d.mode),rowConditions(t,[d],phase?{...g,phaseEdition:phase}:g));
    }else add(readerMethod(t,g.mode),rowConditions(t,[]));
  }
  return Array.from(groups,([method,values])=>
    (groups.size>1?method+'　':'')+[...values].join(' ／ ')).join('\n')||rowConditions(t,[]);
}
function meetingWeek(s){
  const m=s.m;
  for(let w=m.w+1;w<=MX.limit(m);w++){
    if(!MX.reservedWeek(s,w)&&!MX.calendar(s,w).length)return w;
  }
}
function meetingDate(s){
  const w=meetingWeek(s);
  return w?MX.date(w):'';
}
const awaitingDate=r=>r?.intent==='joint'&&!r.held&&!r.meetingWeek;
function setMeeting(s,p,w){
  const r=p.readerReply;
  r.meetingWeek=w;r.conditions=MX.date(w);
  log(p,s.m.w,'国際共同研究の打ち合わせを'+r.conditions+'に設定');
}
function offerMeeting(s,n,choice){
  const m=s.m,p=m.papers[n],r=p?.readerReply;
  if(!awaitingDate(r)||m.done)return;
  if(choice==='later'){
    MX.say(s,'me','予定が分かったら「論文」から候補日を確認しよう。','room','日程を調整中');
    return;
  }
  const w=meetingWeek(s);
  if(!w)return;
  if(Number(choice)===w){
    setMeeting(s,p,w);
    MX.say(s,'me',r.conditions+'に決まった。あの論文の続き、どんな実験ができるか楽しみだ。','room','打ち合わせの日程が決まった');
    return;
  }
  r.offered=m.w;
  const id='paper:schedule:'+n+':';
  MX.ask(s,'me','「'+p.title+'」の読者からメールだ。オンラインで共同研究の打ち合わせ、'+MX.date(w)+'はどうですかって。',[
    {id:id+w,label:'この日でお願いする',desc:'予定表に追加します。短い打ち合わせなので、いつもどおり行動できます。'},
    {id:id+'later',label:'あとで決める',desc:'「論文」から候補日を確認できます。'}
  ],'room','共同研究の候補日');
}
// Only a call shown to the player counts. A leave can skip the promised
// date, and graduation can postpone finding a new one until the next term.
function jointMeeting(s,p){
  const m=s.m,r=p.readerReply,w=r?.meetingWeek;
  if(r?.intent!=='joint'||r.held||m.w<=r.week)return;
  if(awaitingDate(r)){
    if(!r.offered&&!m.queue.some(q=>q.title==='共同研究の候補日'))offerMeeting(s,m.papers.indexOf(p));
    return;
  }
  if(!Number.isInteger(w)||w<=r.week||w>m.w)return;
  if(w<m.w){
    delete r.meetingWeek;delete r.offered;
    const next=meetingWeek(s);
    if(next)setMeeting(s,p,next);
    else r.conditions='日程は改めて相談';
    MX.say(s,'me','「'+p.title+'」の打ち合わせ、'+MX.date(w)+'は参加できなかった。'+
      (next?r.conditions+'に振り替えてもらえた。':'都合のつく日を改めて相談しよう。'),'room','共同研究の日程変更');
    return;
  }
  r.held=w;
  log(p,w,'国際共同研究の打ち合わせで次の実験計画を相談');
  MX.say(s,'me','「'+p.title+'」を読んで連絡をくれた人たちと、オンラインで話した。次は同じ条件で、別々の手法から調べることになった。','home','国際共同研究の打ち合わせ');
}
function jointGreeting(m,r){
  if(r.held)return '共同研究の打ち合わせで、次の実験計画がまとまりました。';
  if(r.meetingWeek>m.w)return (r.meetingWeek===m.w+1?'来週':MX.date(r.meetingWeek))+'の共同研究の打ち合わせ、楽しみにしています。';
  return '共同研究の打ち合わせ、都合のいい日をまた相談しましょう。';
}
function readerConditions(s,t,p,f){
  const intent=readerIntent(t,p);
  if(intent==='verify'&&probes[t.key])return probes[t.key][0];
  if(intent==='joint')return meetingDate(s)||'日程は改めて相談';
  const info=readerDetails(s,t,p,f);
  const method={nmr:'磁場の強さなどの測定条件',arpes:'測定方向と温度',ac:'交流磁化率の測定条件',resist:'試料と測定条件'};
  const purpose={sample:method[t.kind],model:t.kind==='theory'?'計算手法と精度':'計算と比較するための測定条件',
    analysis:'解析に用いたデータの条件',material:'別の物質で比較したい条件',
    requirements:'現象が現れる条件',seminar:'合同セミナーで紹介する図の条件'}[intent];
  return purpose?purpose+'（'+info+'）':info;
}
function replyText(s,t,p,f){
  if(readerIntent(t,p)==='joint'){
    const date=meetingDate(s);
    return (date?'打ち合わせの候補日　'+date:'日程は改めて相談しよう。')+'\n研究内容の補足　'+readerDetails(s,t,p,f);
  }
  return (f?'「'+attachmentTitle(s,t,f)+'」に条件を書き添えよう。\n':'')+readerConditions(s,t,p,f);
}
function replyLabel(s,t,p){
  return readerIntent(t,p)==='joint'?meetingDate(s)?'参加できる日を伝える':'日程を相談する':'条件だけ伝える';
}
function previewAttachment(s,q,p,t,f){
  const index=figureIndex(t,f),edition=b4Edition(s,t,f)||mutableEdition(s,t,f);
  const latest=edition?.latest||(!edition&&index>=0&&inherited(t,f));
  if(edition){
    q.figure={project:p.project,index,edition};
  }else if(index>=0&&!f.phase&&f.derived!=='mh')q.figure={project:p.project,index};
  else if(Number.isInteger(f.overlay)&&t.overlays?.[f.overlay])q.comparison={...t.overlays[f.overlay],project:p.project,manual:true};
  else if(f.sourceFigures?.length)q.figure=overlayRef(t,f,p.project,s);
  if(latest)q.text+='\n掲載時の図を復元できないため、研究ノートの最新版と明記して送ります。';
  q.plotVersion=latest?'研究ノートの最新版':'掲載時';
  q.versionLv=latest?(edition?.lv??t.figs[index]?.lv):f.lv;
  if(!q.figure&&!q.comparison){
    q.choices[0].disabled='この図の元データが見つかりません。';
    q.text+='\n図を復元できないので、別の図を選び直そう。';
  }
}
function readerPaper(m,p){
  const series=m.papers.filter(a=>a.first&&a.project===p.project&&a.status==='published');
  const number=series.indexOf(p)+1;
  const report=number&&series.length>1&&!/第\d+報/.test(p.title)?'（第'+number+'報）':'';
  return p.journal+'「'+p.title+'」'+report;
}
function replyMenu(s,n,mode='open',k){
  const m=s.m,p=m.papers[n],t=m.projects[p?.project];
  if(!canReply(p)||!t||!Number.isInteger(n)||m.done||m.stage!=='plan'||m.force)return;
  const figs=replyFigures(p),f=figs[k];
  const choice=(value,label,desc='')=>({id:'paper:reader:'+n+':'+value,label,desc});
  const later=choice('later','後で返す','「論文」からいつでも開けます。');
  const back=choice('open','戻る');
  const tag=readerPaper(m,p);
  if(mode==='open'){
    const options=[choice('pick','図を1枚添える','この論文で使った図から選ぶ。'),choice('conditions',replyLabel(s,t,p),replyText(s,t,p)),later];
    if(!figs.length)options[0].disabled='原稿の図が保存されていません。';
    MX.ask(s,'me',tag+'を読んだ方からだ。\n「'+p.readerQuestion+'」\nどう返事をしよう？',options,'room','読者への返信');
  }else if(mode==='pick'){
    if(!figs.length)return;
    const verify=readerIntent(t,p)==='verify'&&TheoryData.topics[t.key]?.checks[0];
    const options=figs.map((g,j)=>choice('preview:'+j,g.title,readerIntent(t,p)==='joint'?replyText(s,t,p,g):readerConditions(s,t,p,g)));
    const best=verify?figs.findIndex(g=>t.figs[figureIndex(t,g)]?.output===verify):-1;
    if(best>0)options.unshift(...options.splice(best,1));
    MX.ask(s,'me','どの図がいちばん伝わるかな。',options.concat(back),'room','返信に添える図');
  }else if(mode==='preview'&&f){
    const q=MX.ask(s,'me',replyText(s,t,p,f),[choice('send:'+k,'この図を添えて返す'),choice('pick','別の図を見る'),later],'room','添付する図を確認');
    previewAttachment(s,q,p,t,f);
  }else if(mode==='later'){
    MX.say(s,'me','あとで落ち着いて書こう。メールは「論文」から読み返せる。','room','返信を保留');
  }else if(mode==='conditions'||mode==='send'&&f){
    const phase=mode==='send'&&savedPhase(s,t,f);
    if(mode==='send'&&f.phase&&!phase)return;
    const figure=mode==='send'?phase?.name||attachmentTitle(s,t,f):'',conditions=readerConditions(s,t,p,figure?f:null);
    if(phase)f.phaseEdition=phase;
    p.readerIntent=readerIntent(t,p);
    p.readerReply={week:m.w,intent:p.readerIntent,conditions,...(figure?{figure,index:k}:{})};
    if(p.readerIntent==='joint'){
      const w=meetingWeek(s),date=w&&MX.date(w),info=readerDetails(s,t,p,figure?f:null);
      if(w)p.readerReply.meetingWeek=w;
      p.readerReply.research=info;
      log(p,m.w,figure?'読者への返信に「'+figure+'」を添付':'共同研究の打ち合わせについて返信');
      const reply=date?date+'に参加できると伝えた。':'都合のつく日を改めて相談することにした。';
      MX.say(s,'me',(figure?'「'+figure+'」を添えて、':'')+reply+'\n研究内容の補足　'+info,'room','読者に返信した');
      return;
    }
    log(p,m.w,figure?'読者への返信に「'+figure+'」を添付':'読者に条件を返信');
    const reply=p.readerIntent==='verify'?'まずは「'+conditions+'」のがおすすめだと伝えた。':conditions+'について書いて返事をした。';
    MX.say(s,'me',(figure?'「'+figure+'」を添えて、':'')+reply+'どんな研究をしている人なんだろう。','room','読者に返信した');
  }
}
// These simulated reader traces are dialogue props. Never put them in
// the player's notebook, award research credit, or draw from a gameplay RNG.
function readerTrace(name,yLabel){
  if(!name)return name;
  if(yLabel?.startsWith('χ″'))return name.replace('交流磁化率の実部と虚部','添付図の虚部 χ″ を比較');
  if(yLabel?.includes('抵抗'))return name.replace('電気抵抗と温度微分','添付図の電気抵抗を比較');
  return name;
}
function readerResult(s,t,p,r,focus){
  if(!r.figure||!['verify','sample','model','material'].includes(r.intent))return;
  const f=replyFigures(p)[r.index];
  if(!f||f.sourceFigures?.length||f.overlay!=null)return;
  const g=t.figs[figureIndex(t,f)],archived=b4Edition(s,t,f);
  const phase=archived?.kind==='phase'?archived:savedPhase(s,t,f);
  const edition=archived||phase||savedResistance(s,t,f);
  // A reader comparison needs a single unambiguous trace from that panel.
  if(archived&&(archived.series.length!==1||archived.series[0].unresolved?.length))return;
  // A verification reply asks for one specific experiment, even if
  // the author enclosed another panel for context.
  if(r.intent==='verify'&&(!g?.output||g.output!==TheoryData.topics[t.key]?.checks[0]))return;
  if(f.phase&&(!phase||phase.series.length!==1||phase.series[0].unresolved?.length))return;
  if(!edition&&(!g||g.heatmap||g.gapMap||g.branches?.length||g.originalSeries?.length>1||g.unresolved?.length))return;
  if(t.kind==='theory'&&!['chi','mag','sq','spin','heat','knight','t1','nqr','cp','excitation','tcP'].includes(g?.output))return;
  const xLabel=edition?.xLabel||g.xlabel,yLabel=edition?.yLabel||g.ylabel;
  const axis={'温度 (K)':['低温','K'],'磁場 (T)':['低磁場','T'],'圧力 (GPa)':['低圧','GPa'],
    '波数 q (π/a)':['低波数','π/a'],'エネルギー (meV)':['低エネルギー','meV']}[xLabel];
  const pts=edition?.series[0].points||g.originalSeries?.[0]?.points||g.points;
  if(!axis||!yLabel||!pts||pts.length<3||pts.some(([x,y],i)=>!Number.isFinite(x)||!Number.isFinite(y)||i&&x<pts[i-1][0]))return;
  const [region,unit]=axis,lo=pts[0][0],width=pts.at(-1)[0]-lo;
  if(!(width>0))return;
  const scale=Math.max(...pts.map(v=>Math.abs(v[1])));
  if(!(scale>0))return;
  const model=r.intent==='model'||r.intent==='material'&&t.kind==='theory';
  const cut=lo+width*.4;
  const end=Math.max(2,pts.filter(([x])=>x<=cut).length);
  const points=focus==='zoom'?pts.slice(0,end):pts;
  const weight=([x])=>Math.max(0,(cut-x)/(cut-lo));
  // For a response that vanishes at zero, preserve that limit. For
  // resistance include a possible small residual contribution instead.
  const source=archived?sources(t,f)[0]:t.data[g?.data??f.data];
  const delta=v=>weight(v)*(source?.mode==='resist'&&!phase?scale*.055:Math.abs(v[1])*.26);
  // A reader's new measurement has an instrumental limit even when
  // the enclosed calculation extends to absolute zero.
  const measured=t.kind==='theory'&&!model;
  const lowT=measured&&xLabel==='温度 (K)'?TheoryData.minimumProbeT(g.output):-Infinity;
  const floor=measured&&g.output==='tcP'?TheoryData.minimumT:0;
  const comparable=points.filter(([x,y])=>x>=lowT&&(!floor||y>=floor));
  if(!comparable.length)return;
  const peak=comparable.reduce((a,v)=>delta(v)>delta(a)?v:a);
  if(delta(peak)<scale*1e-6)return;
  // Model a smaller superconducting fraction. The measured trace retains
  // the tiny negative fluctuations from background subtraction near zero.
  const shielding=yLabel==='超伝導体積分率の目安 (%)';
  const reader=factor=>points.filter(([x])=>x>=lowT).map(v=>{
    const y=shielding?Math.max(0,v[1]-delta(v)*factor):v[1]+delta(v)*factor;
    return [v[0],floor&&y<floor?null:y];
  });
  const series=[{label:'添付した図',points},{label:model?'読者の計算':r.intent==='material'?'別の物質':'読者の測定',points:reader(1)}];
  if(focus==='compare')series.push({label:model?'別の模型':'別試料',points:reader(.28)});
  // The overlay uses just one trace of a two-panel attachment. Name
  // the trace being compared, leaving the original attachment unchanged.
  const caption=readerTrace(r.figure,yLabel);
  const graph={name:caption,kind:'single',xLabel,yLabel,series,annotations:[]};
  if(measured){
    graph.theoryComparison=true;
    series.forEach((row,i)=>{
      Object.assign(row,{output:g.output,xlabel:xLabel,ylabel:yLabel,kind87:g.kind87,experiment:i>0});
      if(floor&&i)Object.assign(row,{minimumT:floor,diagram:'pressureTc'});
    });
  }
  const at=Number(peak[0].toPrecision(3))+' '+unit;
  const detail=focus==='zoom'?'「'+at+'のあたりがいちばん離れていますね。ここをもう少し細かく調べてみます！」':
    '「'+(model?'模型を替える':'別の試料で測る')+'と、同じところの差が小さくなりました。理由を絞り込めそうですね」';
  // Keep relative amplitudes: normalizing the reader's data separately
  // would hide the difference that prompted this conversation.
  const baseline=yLabel==='規格化 M/H（ZFC）'&&pts[0][1]===-1?
    '　全曲線を添付図の最低温度（'+lo+' K）の |M/H| で規格化':
    yLabel==='規格化 M/H（ZFC）'&&t.key==='magnet'?'　全曲線を添付図の M/H の最大値で規格化':'';
  return {graph,detail,region,model,caption:caption+baseline};
}
function readerFollowup(s,n,key){
  const m=s.m,p=m.papers[n],r=p?.readerReply;
  if(!r||r.met!==m.w||r.focus||!['zoom','compare','later'].includes(key))return;
  r.focus=key;
  if(key==='later')return;
  const result=readerResult(s,m.projects[p.project],p,r,key);
  if(!result)return;
  const q=MX.say(s,'',readerPaper(m,p)+'\n'+result.detail,'classroom',key==='zoom'?result.region+'域を拡大':result.model?'二つの模型':'別試料での測定');
  q.readerChart=result.graph;q.readerCaption=result.caption;
  // Finish this conversation before the next reader or the conference Q&A.
  m.queue.unshift(m.queue.pop());
  log(p,m.w,q.title+'　'+r.figure);
}
function readerEncounter(s,e){
  const m=s.m;
  if(e.summer)return;
  for(const [n,p] of m.papers.entries()){
    const r=p.readerReply,t=m.projects[p.project];
    if(!r||!t||r.met||!(r.week<m.w))continue;
    r.intent??=readerIntent(t,p);
    const subject=r.figure?'送ってくれた「'+r.figure+'」':r.intent==='verify'?'実験の相談':r.intent==='joint'?'打ち合わせの日程':r.conditions;
    const result=readerResult(s,t,p,r);
    const line={
      verify:probes[t.key]?.[1]||'教えてもらった方法で測定してみました。',
      model:t.kind==='theory'?'私たちの模型で計算してみました。':'測定条件をそろえて計算してみました。',
      sample:'私たちの試料でも測定してみました。',material:t.kind==='theory'?'別の物質でも計算してみました。':'別の物質でも測ってみました。',
      seminar:'合同セミナーで紹介したら、学生から質問がたくさん出たんです。',
      analysis:'条件の違いが分かって、私たちのデータも整理できました。',
      requirements:'現象が現れた条件を手がかりに、候補を絞れそうです。',
      joint:jointGreeting(m,r)
    }[r.intent];
    const text=readerPaper(m,p)+'\n「論文を読んでメールした者です。'+subject+'の件、ありがとうございました。'+line;
    const title='メールの向こうの研究者';
    if(result){
      const choice=(k,label)=>({id:'paper:meet:'+n+':'+k,label});
      const q=MX.ask(s,'',text+'重ねると、'+result.region+'側だけ少しずれるんです。一緒に見ませんか？」',[
        choice('zoom',result.region+'域を拡大する'),choice('compare',result.model?'別の模型と比べる':'別試料と比べる'),
        choice('later','お礼を言って会場に戻る')],'classroom',title);
      q.readerChart=result.graph;q.readerCaption=result.caption;
    }else MX.say(s,'',text+'」','classroom',title);
    r.met=m.w;r.event=e.name;
    log(p,m.w,e.name+(result?'で読者と結果を比較':'で読者と再会'));
  }
}
// A short acknowledgement belongs to the research that led to this
// paper. A roster entry or a high friendship score is not a contribution.
const printTitle='初めての筆頭論文を手に';
const thanks={
  experiment:['実験を担当した','あのとき測ったデータ、こうして論文になったんだね。一緒に考えたところ、もう一度読んでみよう。'],
  prep:['準備を手伝ってくれた','あのときは、準備だけで一日が終わりそうだったよね。そこから始まって、ついにここまで来たんだ。'],
  measure:['測定を手伝ってくれた','あの日の測定、ノートを開いたら今でも思い出せそう。論文と一緒に、あのページをもう一度見たいな。'],
  analysis:['解析の相談に乗ってくれた','図にすると、あのとき一緒に考えたところがよく分かるね。もらった一部、大事にするよ。'],
  theory:['計算手法を一緒に考えた','あのとき黒板の前で、どの計算から始めようかって話したよね。方法のところから読んでもいい？'],
  practice:['発表練習を聞いてくれた','最初のところ、声に出して読んでみたくなるね。あの発表練習のときの声が聞こえてくるみたい。'],
  draft:['原稿を見てくれた','ありがとう。初稿のときも、ここに君の名前があったよね。雑誌に載ったのを見ると、やっぱりうれしいね。']
};
function helped(s,t,id,kind){
  if(!t||!id||!Object.hasOwn(thanks,kind)||s.research?.submission?.cakeCelebrated||
     s.m?.papers?.some(p=>p.first&&p.status==='published'))return;
  const list=t.printHelpers??=[];
  if(!list.some(a=>a.kind===kind&&a.id===id)){
    list.push({kind,id,when:s.m?MX.date(s.m.w):'B4　'+G.date(s.week)});
  }
}
function copyMenu(s,p){
  const m=s.m,b4=!m||p.project===0,t=m?m.projects[p.project]:s.research;
  if(!t||p.printedCopy||!(p.figures?.length||!m&&s.research?.paperFigures?.length))return;
  const rows=[],people=new Set();
  const contacts=m&&t.kind==='theory'?MTheory.copyContacts(s,p):[];
  function add(id,kind,when,words,overlay){
    if(rows.length>=3+contacts.length||!id||!Object.hasOwn(thanks,kind))return;
    const person=m?MSocial.person(s,id):null;
    const name=m?person?.name:Campus.actorName(s,id);
    if(!name||people.has(name))return;
    people.add(name);
    const say=thanks[kind][1];
    const reply=words||(m&&MSocial.isJunior(s,id)?
       (kind==='practice'?'先輩、練習のときに聞いたところ、ここですね。今度は私の発表も聞いてください！':'先輩、ありがとうございます！　一緒に見たところ、もう一度ゆっくり読みますね。'):say);
    rows.push({id,kind,when,label:thanks[kind][0]+name+'に渡す',reply,...(overlay!=null?{overlay}:{})});
  }
  for(const {id,when,overlay,confirmation} of contacts){
    const familiar=id==='rin'&&Campus.hasMet(s,id);
    const reply=overlay!=null?(familiar?'ここ、この点！　うちが測ったデータと計算の線が重なったとき、うれしかったなあ。':'この点、覚えています。計算の線と重なったとき、本当にうれしかったです。'):
      confirmation?(familiar?'予想どおりの結果が出て、早く知らせたくてな。今度は一緒に著者欄に並んでるんやね！':'実験で確かめられた日のこと、思い出しますね。こうして一緒に名前が載って、うれしいです。'):
      familiar?'測ったデータと計算、二人で見比べたなあ。どこまで分かったか、一緒に読み返そか。':'測った結果と計算を並べて、じっくり考えましたね。大切にします。';
    add(id,'experiment',when,reply,overlay);
  }
  const helpers=[...(t.printHelpers||[])];
  if(m&&b4)helpers.push(...(s.research?.printHelpers||[]));
  // Leave a place for a rehearsal partner even when several lab mates helped.
  const partner=m?.partner;
  const practice=partner&&helpers.find(a=>a.kind==='practice'&&a.id===partner);
  if(practice)add(partner,'practice',practice.when);
  for(const {id,kind,when} of helpers){
    const actor=m&&id==='prof'&&b4?'homeProf':id;
    if(m&&actor!==m.partner&&actor!=='homeProf'&&!MSocial.members(s).some(a=>a.id===MSocial.person(s,actor)?.id))continue;
    add(actor,kind,when);
  }
  if(b4&&s.flags.partnerRehearsal==='practiced'&&s.flags.partner&&(!m||s.flags.partner===m.partner))
    add(s.flags.partner,'practice','卒研の発表練習');
  // Older manuscripts need no invented helper. The supervisor reviewed the draft.
  add(m?advisor(s,p.project):'prof','draft');
  const prefix=m?'paper:copy:'+m.papers.indexOf(p)+':':'copy:';
  const choices=rows.map(r=>({id:prefix+r.id,label:r.label,desc:r.when||'',config:{...r}}));
  choices.push({id:prefix+'keep',label:'記念に自分の研究ノートに挟む'});
  const paper=m&&p.title?'「'+p.title+'」。':'。';
  return {title:printTitle,text:'初めて自分が筆頭で書いた論文'+paper+'印刷したら、一部余った。……誰に渡そうかな。',choices};
}
function offerCopy(s,p){
  const menu=copyMenu(s,p);
  if(menu)MX.ask(s,'me',menu.text,menu.choices,'room',menu.title);
}
function giveCopy(s,p,id,r){
  if(!p||p.printedCopy||id!=='keep'&&id!==r?.id)return;
  p.printedCopy={id,...(r?.when?{when:r.when}:{})};
  const keep=id==='keep',actor=keep?(s.m?'me':'self'):id;
  const text=keep?'最初のページに、今日の日付を入れた。このノートを開くたび、今日のことを思い出せそうだ。':r.reply;
  const place=!keep&&id===(s.m?.partner||s.flags.partner)?'cafe':r?.kind==='experiment'?'classroom':'room';
  if(s.m){
    const m=s.m;
    const q=MX.say(s,actor,text,place,printTitle);
    const plot=r?.kind==='experiment'&&m.projects[p.project]?.overlays?.[r.overlay];
    if(plot)q.comparison={project:p.project,title:plot.title,ids:[...plot.ids],expId:plot.expId,theory:true};
    m.queue.unshift(m.queue.pop());
    log(p,m.w,keep?'初めての筆頭論文をノートに挟んだ':MSocial.person(s,id).name+'に論文を手渡した');
  }else s.pending.postQueue.unshift({type:'researchBeat',place,actor,text,week:s.week,title:printTitle,choices:[{id:'continue',label:'次へ'}]});
}
function editorialUpdate(s,p,through){
  const m=s.m;
  if(p.status==='review'&&through>=p.due)deliver(s,p);
  if(p.status==='accepted'&&through>=p.online){
    p.status='published';p.published=p.online;
    const selected=selectEditorsChoice(s,p);
    log(p,p.online,p.journal+'　掲載'+(selected?'　編集部のおすすめに選出':''));
    // A paper already celebrated before graduation still earns its publication credit.
    if(!p.cakeCelebrated){
      const author=p.first?'me':jointAuthor(p);
      const count=p.first?m.papers.filter(x=>x.first&&x.status==='published').length:0;
      const note=count===1?'著者欄、いちばん前に名前があるね。ここまでよく頑張ったなあ。おめでとう！':
        count?'おめでとう！　また一つ、みんなに読んでもらえるね。':[
          '一緒にやった仕事が形になったね。論文リストに入れておいてね。',
          'さっき別刷りの代わりにリンクを送ったよ。図、きれいに出てるね。',
          '一緒に見てたあの図、ちゃんと誌面に出てるね。なんか不思議やなあ。',
          '著者欄に並んでる名前を見たら、みんなで相談した日のことを思い出したよ。'
        ][(m.papers.filter(x=>!x.first&&x.status==='published').length-1)%4];
      const junior=!p.first&&juniorPaper(p);
      const published='「'+p.title+'」が'+p.journal+(junior?'に載りました！':'に載ったよ。');
      const speaker=p.first?advisor(s,p.project):author;
      const facility=MSocial.atBeamline(m);
      const place=facility?'lab':p.first?'room':jointPlace(s,p);
      if(facility)MX.say(s,'me','測定の合間にスマホを開くと、研究室から連絡が来ていた。','lab','施設に届いたメッセージ');
      if(selected){
        const previous=m.papers.filter(x=>x!==p&&x.status==='published'&&x.first===p.first&&x.editorsChoice).length;
        const again=previous>0;
        // Vary these without consuming research, celebration or publication draws.
        const cheers=[
          ['しかも、Editors’ Choice やって！　一緒に頑張った論文が選ばれるって、うれしいなあ。','やった！　あの図、いろんな人に見てもらえるんや。うれしいなあ。'],
          ['ちょっと、目次開いてみて。うちらの論文、Editors’ Choice に入ってる！','ほんまや、また選ばれてる！　先にみんなに知らせてもいいですか？'],
          ['今朝からお祝いのメールが届くと思ったら、Editors’ Choice やったよ！','うわ、気づいてなかった！　今日のゼミで報告しよう。'],
          ['Editors’ Choice の欄に、見覚えのあるタイトルがあると思ったら……私たちのやった！','あのとき一緒に図を見直してよかった。記念にこのページ、保存しとこ。']
        ];
        const [coNews,coReaction]=cheers[previous%cheers.length];
        const news=p.first?'ほら、題名の横に Editors’ Choice ってあるやろ？　編集部のおすすめに選ばれたんよ。おめでとう！':
          junior?'先輩、題名の横、見てください。Editors’ Choice です！　一緒に見直した図、覚えてますか？':coNews;
        const reaction=p.first?
          (again?'やった、また選ばれた！　何回見ても、このマークはうれしいなあ。':
            'えっ、ほんまですか？　……あっ、星がついてる！　うわあ、うれしい。画面、保存しとこ。'):
          coReaction;
        const announcement=MX.say(s,speaker,published+news,place,'Editors’ Choice');
        announcement.editorsChoice=true;
        if(!p.first)announceLevel(announcement,p);
        MX.say(s,'me',reaction,place,p.first?'筆頭論文が掲載された！':'共著論文が掲載された！').editorsChoice=true;
      }else{
        const announcement=MX.say(s,speaker,published+(junior?'先輩の隣に名前が並んでます。ありがとうございました！':note),place,p.first?'筆頭論文が掲載された！':'共著論文が掲載された！');
        if(!p.first)announceLevel(announcement,p);
      }
      MSocial.paperCake(s,author,count,selected,count===1?m.papers.indexOf(p):-1);
      if(count===1&&!facility&&!globalThis.MOverseas?.away(s))offerCopy(s,p);
      const question=readerQuestion(p.journal,p.first?m.projects[p.project]?.kind||p.kind:'joint');
      if(question){
        p.readerQuestion=question;
        if(p.first)p.readerIntent=readerIntent(m.projects[p.project]||p,p);
        // Coauthor mail goes to the corresponding lab. Keep its question
        // in the paper record, without staging another visit or interrupting a trip.
        if(p.first)MX.say(s,'me',p.journal+'に載った論文を読んだ人から、メールが届いた。\n「'+question+'」\n「論文」から返事を書ける。',facility?'lab':'room','掲載論文への問い合わせ');
      }
    }
    if(p.first)globalThis.MOverseas?.visitPublication?.(s,p);
    MX.achieve(s,p.first?'first-published':'co-published');
    if(p.first&&journal(p.journal)[1]===17)MX.achieve(s,'top-publication');
  }
}
function week(s){
  const m=s.m,firstNotice=m.queue?.length??0;
  returningAuthor(m);
  // Catch up in journal order before the return week's actions. A review
  // decision during leave may itself schedule an earlier online issue.
  // Preserve manuscript indices for the first-copy menu and saved drafts.
  if(m.absentSince!=null&&m.absentSince<m.w)throughDeadline(s,m.absentSince,m.w-1);
  for(const p of m.papers){
    jointMeeting(s,p);
    if(p.status==='draft'&&!p.first&&m.w>=p.autoSubmit){
      queueFirst(s,p,journals[p.partnerJournal],m.w);
      const thanks=p.who==='量子ビーム研の先輩'?[
        '一緒に取ったデータ、図にして原稿に入れたよ。ありがとう！',
        'あのシフトの実験ノート、角度の記録が残ってて助かったよ。',
        '施設で一緒に見てたデータ、ようやく原稿になったよ。'
      ][m.papers.filter(x=>x!==p&&x.who===p.who&&x.sent!=null).length%3]:'この前の議論、原稿をまとめるのにすごく助かったよ。ありがとう！';
      MX.say(s,jointAuthor(p),'「'+p.title+'」を'+p.journal+(juniorPaper(p)?'に出しました！　'+juniorThanks(p):'に出したよ。'+thanks),jointPlace(s,p),'共著論文の投稿');
    }
    editorialUpdate(s,p,m.w);
    if(!p.first&&['major','minor'].includes(p.status)&&m.w>=p.partnerDue)resubmit(s,p);
    if(p.status==='major'&&p.experiment){
      const t=m.projects[p.project];
      p.reviewTarget=requestedTarget(t,p);
      if(p.arrives&&m.w>=p.arrives){
        const received=MScience.supplement(s,t,p.reviewTarget);
        recordSupplement(p,t,[received]);
        p.arrives=0;
        log(p,m.w,'卒研の先生から追加データを受領');
        MX.say(s,advisor(s,p.project),'お待たせ。「'+p.title+'」の追加測定が終わったよ。データと条件を送るね。そっちで解析して、前の図と比べられるように補足図を作ってくれる？','room','卒研の研究室からメール').measurements=MScience.measurementRef(s,t,received);
      }else if(p.kind==='arpes'&&t.data.length>p.dataAtReview){
        const rows=t.data.slice(p.dataAtReview),maps=otherMaps(t,p,rows,m);
        if(!maps.length){
          orderBeam(s);
          if(p.checkedMaps!==t.data.length){
            p.checkedMaps=t.data.length;
            MX.say(s,'prof',otherMaps(t,p,rows).length?'この方向と温度は別の原稿で使っているね。まだ使っていない条件を探そう。':'今回は原稿と同じ方向・温度で再現性を見たんだね。査読者には、方向か温度の違うデータを示そう。','lab',p.journal+'　追加実験');
          }
          continue;
        }
        recordSupplement(p,t,maps);orderBeam(s);
        log(p,m.w,'施設で追加データを取得');
        MX.say(s,'prof','今回のビームタイムで、査読者が気にしていたところを測れたね。分散を描いたら、補足図にして前の結果と見比べよう。','lab',p.journal+'　追加実験');
      }
    }
  }
  travelMail(s,firstNotice);
  // Give a second opportunity after the player has settled into the new lab.
  if(!m.doc&&!m.gradPaperNotice&&(m.y===1&&m.month===7&&m.week===3||m.y===2&&m.month===4&&m.week===3)){
    const t=m.projects[0],paper=lead(s,0);
    if(t?.origin==='b4'&&t.data.some(d=>d.w===0)&&(!paper||paper.status==='draft')&&ready(t,recommended(t,s))){
      m.gradPaperNotice=m.w;
      const how='「論文」で卒研の図を見直せるよ。別の原稿が開いたら「執筆対象を変更」から卒研を選んでね。';
      const invite=m.lab==='beam'?'今度、昼休みにでも研究室においで。':m.lab==='macro'?'今度、画面を共有して話そうか。':'';
      MX.say(s,advisor(s,0),invite+(paper?.progress===4?'卒研の原稿、初稿までできていたね。投稿に向けて、今の目で読み直してみない？　'+how:paper?'卒研の原稿、途中で止まってたね。今の研究が一段落したら、続きを一緒に見ようか。'+how:
       '卒論のときに見せてくれた「'+t.title+'」、今読んでもおもしろいな。修士のうちに論文にまとめてみない？　'+how),'room','卒研ノートを開いて');
      if(m.loan&&!m.fundingStopped)MX.say(s,'me','奨学金の返還免除の審査でも、修論発表までにまとめた研究の成果を見てもらえるんだっけ。あの図、今ならもっと分かりやすく説明できそうだ。','room','卒研ノートを開いて');
    }
  }
  if(m.w===2){
    const t=m.projects[0],p=lead(s,0),who=advisor(s,0);
    const hello={theory:'理論研の黒板、もう使い慣れた？　今日は卒研の話でね。',home:'',beam:'おっ、寄ってくれたんや。量子ビーム研にはもう慣れた？　',macro:'新しい大学にはもう慣れた？　今日は卒研のことで連絡したんよ。'}[m.lab];
    if(p){
      const speech={draft:'卒研の原稿、ここまで書けてたんやね。続きから仕上げよう。',review:'卒研の論文は'+p.journal+'で査読中。返事を待つ間、修士の研究を進めよう。',major:'査読者はどこに引っかかったんやろう。手元のデータで答えられるところから、分けてみようか。',minor:'卒研の論文、少し直せば再投稿できるね。',rejected:'卒研の論文、残念やったね。次はどの雑誌の読者に届けたい？'};
      if(speech[p.status])MX.say(s,who,hello+speech[p.status],'room','卒研の論文相談');
    }else if(t&&ready(t,recommended(t))){
      MX.ask(s,who,hello+'卒論の図、あれで話が一つできそうやね。論文にするなら、もう少し確かめておきたいことはある？',[
        {id:'paper:intro:draft',label:'今の図でまとめる',desc:'卒研の図を原稿用に選ぶ'},
        {id:'paper:intro:check',label:'もう一度確かめてから書きたい',desc:dist(s,0)?'手元のデータを再解析':'追加測定や再解析を進める'},
        {id:'paper:intro:later',label:'修士の研究を優先する',desc:'卒研の論文は後からでも書ける。'}
      ],'room','卒研の論文相談');
    }
  }
}
// Include legacy facility titles when counting or identifying automatic reports.
const beamReportNumber=title=>Number(title?.match(/^(?:共同測定による)?電子構造の解析・第(\d+)報$/)?.[1])||0;
function collab(s,title,who,advice,visit){
  const report=beamReportNumber(title);
  if(report)title='電子構造の解析・第'+report+'報';
  if(!title||s.m.papers.some(p=>p.title===title||report&&beamReportNumber(p.title)===report||visit&&p.beamVisit===visit))return false;
  // A facility visit produces an automatic report. Other collaborations
  // leave two more weeks for the lead author to assemble the manuscript.
  const autoSubmit=s.m.w+(visit?MX.int(s,2,4):MX.int(s,4,6));
  s.m.papers.push({first:false,title,who:who||'prof',journal:'',status:'draft',lv:MX.int(s,4,7),project:-1,autoSubmit,partnerJournal:MX.int(s,0,1),history:[date(s.m.w)+'　共同研究に参加']});
  if(visit)s.m.papers.at(-1).beamVisit=visit;
  if(advice)s.m.papers.at(-1).advice=advice;
  return true;
}
// Ordinary figures keep their notebook index. Negative indices refer to
// overlays, so that analysing another scan never moves a manual selection.
const poolFor=(t,s)=>t.overlays?.length?t.figs.concat(globalThis.MOverlay?.paperFigures(t,s)||[]):t.figs;
const figId=(t,f)=>Number.isInteger(f.overlay)?-1-f.overlay:t.figs.indexOf(f);
const figLabel=id=>id<0?'比較図'+(-id):'図'+(id+1);
// A derivative scores higher, but cannot on its own show a peak moving.
// In a suggested trio only, try the original maps from those same runs.
// Preserve the selected conditions and keep the highest scoring valid pair.
function includeDispersions(t,trio,pool){
  if(trio.length!==3||!trio.some(f=>f.derived==='second')||verifies(t,trio))return trio;
  let options=[trio];
  for(const [i,f] of trio.entries()){
    if(f.derived!=='second'||!f.beam44||isComparison(f))continue;
    const band=pool.find(g=>g.beam44&&!g.derived&&!isComparison(g)&&g.data===f.data);
    if(band)options.push(...options.map(row=>row.map((g,j)=>j===i?band:g)));
  }
  let best=trio,score=-1;
  for(const row of options.slice(1)){
    if(!ready(t,row)||!verifies(t,row))continue;
    const level=figureAverage(t,row).average;
    if(level>score){best=row;score=level;}
  }
  return best;
}
function recommended(t,s,pool=poolFor(t,s)){
  const batch=beamPanels(t,pool),multi=t.kind==='nmr'||batch;
  const order=figs=>(batch?includeDispersions(t,figs,pool):figs).sort((a,b)=>Number(isXrd(t,b))-Number(isXrd(t,a)));
  // A lower-level new result or a reproducibility overlay can be the only
  // valid addition to a second manuscript. Check before collapsing repeats.
  const i=s?.m?s.m.projects.indexOf(t):-1;
  if(i>=0&&hasPriorPaper(s.m,i)){
    const p=manuscript(s.m,i);
    if(!p||p.followupPaper||relatedPapers(s.m,i).length){
      const ranked=pool.slice().sort((a,b)=>b.lv-a.lv);
      for(const f of ranked){
        if(followupBlock(s.m,i,p,[f]))continue;
        for(let j=0;j<ranked.length;j++){
          const a=ranked[j];
          if(a===f||conflict(t,[f,a]))continue;
          for(const b of ranked.slice(j+1)){
            if(b===f)continue;
            const trio=[f,a,b];
            if(ready(t,trio)&&panels(t,trio).length===3)return order(trio);
          }
        }
      }
    }
  }
  const rank=(a,b)=>b.lv-a.lv||(batch?Number(!!a.derived)-Number(!!b.derived):0);
  // At equal level prefer a full dispersion over a single-angle slice.
  const best=independent(t,batch?pool.slice().sort(rank):pool).sort(rank);
  if(!best.some(isComparison)){
    const top=best.slice(0,3);
    if(multi&&top.length<3)top.push(...panels(t,pool).filter(f=>!top.includes(f)).sort(rank).slice(0,3-top.length));
    return order(top);
  }
  // The strongest comparison can block two singles. Try a different trio
  // before saying a new measurement is necessary.
  const eligible=panels(t,pool).sort(rank),info=eligible.map(f=>panelInfo(t,f));
  const components=new Map(eligible.map(f=>[f,comparisonLevels(t,f)]));
  const totalLevel=trio=>3*Research.manuscriptAverage(trio,f=>components.get(f)).average;
  let result=[],score=-1,hasThree=false;
  for(let i=0;i<eligible.length;i++){
    const a=eligible[i];
    if(score>=3*a.lv)break;
    if(!result.length)result=[a];
    for(let j=i+1;j<eligible.length;j++){
      const b=eligible[j];
      if(score>=a.lv+2*b.lv)break;
      if(overlap(info[i],info[j]))continue;
      if(result.length<2)result=[a,b];
      for(let k=j+1;k<eligible.length;k++){
        const c=eligible[k];
        if(a.lv+b.lv+c.lv<=score)break;
        if(overlap(info[k],info[i])||overlap(info[k],info[j]))continue;
        const trio=[a,b,c];
        const n=multi?count(t,trio):3;
        if(n<2||hasThree&&n<3)continue;
        const total=totalLevel(trio);
        if(n>=3){
          if(total>score){hasThree=true;score=total;result=trio;}
          if(total===a.lv+b.lv+c.lv)break;
        }else if(result.length<3||total>totalLevel(result))result=trio;
      }
    }
  }
  return order(result);
}
// A draft can predate the notebook selection field (including an imported
// B4 draft). Match only its actual panels, in manuscript order.
function selected(s,i,pool=poolFor(s.m.projects[i],s)){
  const t=s.m.projects[i],pick=s.m.selection?.[i];
  if(Array.isArray(pick))return panels(t,pick.map(k=>k<0?pool.find(f=>f.overlay===-1-k):t.figs[k]).filter(Boolean));
  const old=lead(s,i)?.figures||[];
  const matched=old.map(g=>pool.find(f=>g.key?g.key===f.key:g.title&&g.title===f.title)||
    (t.kind==='resist'&&pool.find(f=>f.resistanceDerivative&&
      (g.key?.startsWith('slope:')&&g.key.replace('slope:','single:')===f.key||
       Number.isInteger(g.data)&&g.data===f.data&&!g.phase&&!g.sourceIndices))));
  return panels(t,matched.filter(Boolean));
}
// Advice may consider a possible paper. These plots are never committed.
function previewFigures(s,i,pool=poolFor(s.m.projects[i],s)){
  const figs=selected(s,i,pool);
  return figs.length||s.m.selection?.[i]?figs:recommended(s.m.projects[i],s,pool);
}
function writingDeadline(m,second,editing){
  if(second)return '';
  const ending=m.doc?m.w>=260&&m.w%52===0&&(m.doc.degree?.passed||m.y>=7):
    m.w===104&&!(m.career.route==='phd'&&!m.career.noDegreeJob&&m.thesis.submitted&&m.thesis.presented);
  if(!ending)return '';
  return '在籍は残り1週です。'+(editing?'推敲':'初稿の執筆')+'には2週かかるため、今週始めても完成できません。';
}
function writingPlan(s,i,figs){
  const p=lead(s,i),n=p?.progress||0,editing=n===4;
  const second=editing?!!p.revising:n>0;
  const confirmed=s.m.selection?.[i];
  const resume=second&&confirmed?.length===figs.length&&ready(s.m.projects[i],figs)&&!followupBlock(s.m,i,p,figs);
  const key=editing?'polish':'write';
  const label=editing?(second?'推敲を仕上げる':'原稿を推敲')+'　Lv.'+p.lv:
    second?'初稿を仕上げる':'論文を書く';
  return {p,editing,second,resume,key,label,warning:writingDeadline(s.m,second,editing)};
}
function polishBlock(t,p,figs,preview){
  if(p?.progress!==4||p.revising||duplicateDraft(t,p)||draftChanged(t,p,figs)||
    !manuscriptEvidence(t,p)&&verifies(t,figs))return '';
  if(preview.level<p.lv)return 'いまの原稿の方がよくまとまっています。図を入れ替えてみよう。';
  if(p.edits>=2&&preview.level<=p.lv)return 'この内容は推敲済みです。図を入れ替えるか、再解析や文献調査を進めよう。';
  return '';
}
// NMR boundaries carry source records in the notebook, but row indices and
// a frozen edition in the manuscript. Compare both in the same coordinate system.
function samePhase(t,f,g){
  if(f.key!==g.key||f.measured!==g.measured)return false;
  const rows=v=>[...new Set(v.dataIndices??experimentRows(t,v).map(d=>t.data.indexOf(d)))].sort((a,b)=>a-b);
  if(rows(f).join()!==rows(g).join())return false;
  const refs=v=>v.phaseSources??v.phaseEdition?.phaseSources;
  const signature=a=>a.map(x=>JSON.stringify([x.week,x.source,x.method,x.branch,x.fieldT,x.fine,
    x.temperatureK,x.temperatureRange,x.limitK])).sort().join('|');
  if(refs(f)&&refs(g))return signature(refs(f))===signature(refs(g));
  return !(f.archiveIndices&&g.archiveIndices&&f.archiveIndices.join()!==g.archiveIndices.join());
}
function draftChanged(t,p,figs){
  return p.figures?.length&&(figs.length!==p.figures.length||figs.some((f,i)=>{
    const old=chart(t,p.figures[i]);
    if(f.phase&&old.phase)return !samePhase(t,f,old);
    return !!f.phase!==!!old.phase||f.data!==old.data||panelKey(t,f)!==panelKey(t,old)||
      f.sourceIndices&&(f.temp!==old.temp||f.sourceIndices.join()!==old.sourceIndices?.join()||f.sourceFigures?.join()!==old.sourceFigures?.join());
  }));
}
// The preview includes the guaranteed writing gains, never a random event.
function estimate(s,t,figs,p){
  const editing=p?.progress===4,final=editing?p.revising:!!p?.progress;
  const draft={...s,stats:{...s.stats}};
  if(!final)MX.gain(draft,'read',1);
  MX.gain(draft,'analysis',2);
  const info=MScience.paperAssessment(draft,t,editing?Math.min(2,(p.edits||0)+1):0,figs,p);
  if(!info.level)return {level:0,text:'',tip:''};
  const tips={read:'先行研究を読んで考察を深めよう。',analysis:'データを再解析してみよう。',exp:t.kind==='theory'?'別の条件でも計算してみよう。':'別の条件でも実験を重ねよう。',talk:'発表練習で説明を磨こう。'};
  const headline=(editing?'推敲後':'初稿')+'の見込み Lv.'+info.level;
  const text='図の平均 Lv.'+Number(info.average.toFixed(1))+'　'+headline;
  return {...info,text,headline,tip:tips[info.needs[0]]||''};
}
// Early graduate diagrams saved their plotted values but no source indices.
// Recover an entire edition only when every field has one unambiguous source.
function restoreFieldPhase(t,f){
  const sample=/^phase:([AB])$/.exec(f.key)?.[1];
  if(!sample||!f.points?.length||!Array.isArray(f.fineFields)||!Number.isFinite(f.measured))return;
  const indices=[];
  for(const [field,value,limit] of [...f.points,...(f.limits||[]).map(([x,y])=>[x,y,true])]){
    if(!Number.isFinite(field)||!Number.isFinite(value))return;
    const matching=t.data.filter(d=>d.analyzed&&!d.outside&&!d.unknownField&&d.w<=f.measured&&
      d.mode==='resist'&&d.sample===sample&&d.field===field&&!!d.noTransition===!!limit&&
      !!(d.fine||d.refineGrid)===f.fineFields.includes(field)&&!!d.refineGrid===!!f.extraFields?.includes(field)&&
      (limit?d.points?.[0]?.[0]===value:Number.isFinite(d.tc)&&Number(d.tc.toFixed(3))===value));
    if(matching.length!==1)return;
    indices.push(t.data.indexOf(matching[0]));
  }
  if(new Set(indices).size===indices.length&&indices.length>=3)f.dataIndices=indices;
}
// Revalue only frozen, valid, unsent drafts from the graduate years.
// A prior submission, editorial decision or B4 result is never rerolled.
// Update the in-progress request and any paused reply, without rerolling
// a review, changing a chosen answer, or rewriting the read dialogue log.
function restoreGridRequest(m,t,p){
  if(!p.first||p.status!=='major'||!t||!['ac','nmr'].includes(p.kind)||p.singleFollowup)return;
  const target=requestedTarget(t,p);
  if(!repeatedGrid(t,p.figures,target)||target.mode==='t1')return;
  const d=t.data[p.revisionData?.[0]?.data];
  const old=d&&reasoning(t,d),now=d&&reviewReasoning(t,p,d);
  const before=p.report&&details(p.report,p.kind,p.verified,t,target).note;
  const after=before&&details(p.report,p.kind,p.verified,t,target,p.figures).note;
  if(before&&before!==after){
    if(p.comment===before)p.comment=after;
    if(p.revisionRequest===before)p.revisionRequest=after;
    if(p.reviewLesson?.request===before)p.reviewLesson.request=after;
  }
  if(old&&p.discussion===old.keep[1])p.discussion=now.keep[1];
  for(const q of m.queue||[]){
    if(before&&q.text?.includes('「'+p.title+'」への返事が届いた。'))q.text=q.text.replace(before,after);
    if(q.title==='査読対応の追加測定'&&p.accumulating&&m.action?.id==='paper:measure:'+p.project&&revision(m,p.project)===p)
      q.text=repeatSpectrum+' 続きは来週だ。';
    if(q.title==='追加実験'&&q.measurements?.project===p.project&&d&&!d.noTransition&&
       q.measurements.indices?.includes(p.revisionData[0].data)&&repeatedGrid(t,p.figures,d))
      q.text=p.kind==='ac'?repeatAc:repeatSpectrumDone;
    if(!old||q.title!=='補足図 S1 の考察'||revision(m,p.project)!==p)continue;
    for(const c of q.choices||[]){
      if(c.id==='paper:conclusion:'+p.project+':keep')q.text=q.text.replace(old.question,now.question);
      if(c.id==='paper:discuss:'+p.project+':0'&&c.label===old.keep[1])c.label=now.keep[1];
    }
  }
}
function restore(s){
  const m=s.m;
  returningAuthor(m);
  travelMail(s);
  for(const p of m.papers){
    restoreGridRequest(m,m.projects[p.project],p);
    const r=p.readerReply;
    if(r?.intent==='joint'&&r.conditions?.startsWith('共同研究の打ち合わせ候補日（')){
      r.research=r.conditions.slice('共同研究の打ち合わせ候補日（'.length,-1);
      r.conditions='日程について返信済み';
    }
    if(r?.intent==='joint'&&!r.meetingWeek&&r.conditions){
      const w=MX.cal.findIndex((d,i)=>d&&i>r.week&&MX.date(i)===r.conditions);
      if(w>0)r.meetingWeek=w;
    }
    // Before v148 the return week could mark a skipped call as completed.
    // Only correct a date explicitly covered by the recovery log.
    if(r?.intent==='joint'&&r.held&&r.held===r.meetingWeek&&
       m.timeline?.some(a=>a.id==='base:recovery'&&a.w===r.held)){
      const missed=date(r.held)+'　国際共同研究の打ち合わせで次の実験計画を相談';
      p.history=p.history.filter(line=>line!==missed);
      delete r.held;delete r.meetingWeek;delete r.offered;
      r.conditions='日程は改めて相談';
    }
  }
  // Saves made during publication can still have a copied draft breakdown.
  for(const [i,q] of (m.queue||[]).entries()){
    // Older reader conversations could put experimental points at 0 K.
    if(q.readerChart&&q.readerCaption){
      const caption=readerTrace(q.readerCaption,q.readerChart.yLabel);
      if(caption!==q.readerCaption)q.readerChart.name=q.readerCaption=caption;
    }
    if(q.readerChart&&!q.readerChart.theoryComparison&&m.lab==='theory'){
      const p=m.papers.find(a=>a.readerReply?.intent==='verify'&&a.readerReply.met===m.w&&a.readerReply.figure===q.readerCaption);
      const t=p&&m.projects[p.project],r=p?.readerReply;
      if(t&&r){
        const result=readerResult(s,t,p,r,r.focus);
        if(result){q.readerChart=result.graph;if(r.focus)q.text=result.detail;}
      }
    }
    if(q.title==='読者への返信'||q.title==='返信に添える図'){
      for(const c of q.choices||[]){
        const [,type,n,action,k]=c.id.split(':');
        const p=m.papers[n],t=m.projects[p?.project];
        if(type!=='reader'||!t||readerIntent(t,p)!=='joint')continue;
        if(action==='conditions')Object.assign(c,{label:replyLabel(s,t,p),desc:replyText(s,t,p)});
        if(action==='preview')c.desc=replyText(s,t,p,replyFigures(p)[k]);
      }
    }
    if(q.title==='添付する図を確認'){
      const [,type,n,send,k]=q.choices?.[0]?.id?.split(':')||[];
      const p=m.papers[n],t=m.projects[p?.project],f=p&&replyFigures(p)[k];
      if(type==='reader'&&send==='send'&&t&&f){
        if(!q.plotVersion){
          q.plotVersion=q.figure?.edition?.latest?'研究ノートの最新版':'掲載時';
          if(!q.figure?.edition?.latest)q.versionLv=f.lv;
        }
        if(!q.figure?.edition&&(f.phase||f.derived==='mh'||resistanceRun(t,f)||
           inherited(t,f)&&f.key.startsWith('pair:')&&b4Edition(s,t,f))){
          delete q.figure;delete q.choices[0].disabled;
          q.text=replyText(s,t,p,f);
          previewAttachment(s,q,p,t,f);
        }else if(readerIntent(t,p)==='joint'&&q.text.includes('共同研究の打ち合わせ候補日（'))q.text=replyText(s,t,p,f);
      }
    }
    if(q.title==='筆頭論文が掲載された！'||q.title==='Editors’ Choice'&&m.queue[i+1]?.title==='筆頭論文が掲載された！')delete q.paperLevelReason;
  }
  m.selection??={};
  if(m.lab==='theory'){
    TheoryData.restoreDiscoveries(m);
    MTheory.restore?.(s);
  }
  for(const t of m.projects||[])if(t.key==='fieldpeak'){
    for(const f of t.figs)if(f.phase&&!f.dataIndices)restoreFieldPhase(t,f);
  }
  for(const p of m.papers||[]){
    if(!p.first||p.status!=='draft'||p.progress!==4||p.sent!=null)continue;
    if(p.panelRules&&!p.sharedPanelScore&&p.figures?.filter(isComparison).length>1&&!m.done){
      const t=m.projects[p.project];
      if(t&&figureAverage(t,p.figures).adjusted){
        const grade=MScience.paperAssessment(s,t,p.edits||0,p.figures,p);
        if(grade.level&&grade.level<p.lv){
          p.lv=grade.level;p.levelReason=grade.levelReason;
          if(p.history)log(p,m.w,'比較図の共通部分を確認　Lv.'+p.lv);
        }
        p.sharedPanelScore=true;
      }
    }
    if(p.panelRules||p.gradeVersion)continue;
    const t=m.projects[p.project],figs=p.figures;
    if(!t||!figs?.length||!p.history?.some(x=>/初稿完成|原稿を推敲/.test(x)))continue;
    if(!ready(t,figs)||panels(t,figs).length!==figs.length||!figs.every(f=>Number.isFinite(f.lv)))continue;
    const min=MScience.figureFloor(figureAverage(t,figs).average);
    if(min>p.lv){
      p.lv=min;p.gradeVersion=22;delete p.levelReason;
      log(p,m.w,'原稿の図を確認　Lv.'+p.lv);
    }
  }
  // Resume an older figure picker with today's duplicate checks and overlays.
  const q=m.queue?.[0],done=q?.choices?.find(o=>o.id?.startsWith('paper:done:'));
  if(done&&(!q.studyNovelty||!q.bidirectionalNovelty||!q.experimentalNovelty||q.paperPickerVersion!==54||!q.sharedPanelScore||!q.sourceAdvice||m.projects[q.project]?.key==='fieldpeak'||
    !q.crystalAdvice&&m.projects[q.project]?.key==='synth'||
    !q.gridAdvice&&m.projects[q.project]?.data?.some(d=>d.refineGrid&&d.sample)||
    !q.shiftAdvice&&m.projects[q.project]?.key==='current'||
    !q.sweepAdvice&&m.projects[q.project]?.figs.some(f=>f.sweep43&&f.phase))){
    const i=Number(done.id.split(':')[2]);
    if(!m.projects[i])return;
    const page=q.choices.find(o=>o.label==='前の図を見る');
    const rest=m.queue.slice(1);
    m.queue=[];
    pickFigures(s,i,page?Number(page.id.split(':')[3])+1:0,done.config?.original);
    m.queue.push(...rest);
  }
}
// Measure elapsed weeks from the submission action. The first review arrives
// at +4, and its arrival week is already available for the author's reply.
// With the examples book that same action also submits the revision.
function issueWeeks(s,level,j){
  if(s.flags?.superEasy||rates(j,level).accept>0)return 6;
  return boosted(s)?10:11;
}
// Reports and publication can arrive during a trip. Only work done by the
// author must move to another week. The calendar can include an invitation
// that the player has not yet accepted.
function issueTiming(s,weeks,post=s.m.w,plan){
  if(weeks===6)return {online:post+6};
  function available(w){
    const due=plan&&DDegree.deadlines(s).due;
    while(plan&&w<=due?!plan.open.includes(w):MX.reservedWeek(s,w))w++;
    return w;
  }
  const reply=available(post+4);
  const resubmit=weeks===10?reply:available(reply+1);
  return {reply,resubmit,online:resubmit+6};
}
// Do not assume a result for an unannounced review or ignore pending
// analysis. A free change of review focus can expose a second manuscript
// without spending this week's action. Retain its paper index for the alert.
function revisionAction(s,p){
  const m=s.m,i=p.project,t=m.projects[i];
  if(!t||!p.first||!['major','minor'].includes(p.status)||
     p.experiment||p.analysis||p.singleFollowup||p.arrives)return;
  const extra=followUp(s,p);
  if(cutConflict(m,t,p,extra)||extra&&extra.step!=='done')return;
  const cmd=p.answer?'resubmit':p.status==='minor'&&boosted(s)?'quick':directReply(s,p,extra)?'direct':'answer';
  const review=m.papers.indexOf(p);
  if(review<0)return;
  const switchReview=revision(m,i)!==p?'paper:switchReview:'+i+':'+review:undefined;
  return {cmd,id:'paper:'+cmd+':'+i,review,switchReview};
}
// Use the same draft and journal gates as the submission buttons. Do not
// infer a future verdict from the saved report, or count a disabled journal.
function issuePlan(s,draft){
  const drafts=(draft?[draft]:s.m.papers).filter(p=>p.first&&p.progress>0&&
    ['draft','rejected'].includes(p.status));
  let best;
  for(const original of drafts){
    const t=s.m.projects[original.project],draftWeeks=original.progress===4?0:1;
    let p=original;
    if(draftWeeks){
      // Use the confirmed panels and the same guaranteed gains as the
      // writing command. Never change the manuscript or choose new panels.
      if(!t||manuscript(s.m,p.project)!==original)continue;
      const figures=selected(s,p.project);
      if(!writingPlan(s,p.project,figures).resume)continue;
      const {level}=estimate(s,t,figures,p);
      if(!level)continue;
      p={...original,progress:4,panelRules:22,figures,lv:level};
    }
    const repair=duplicateDraft(t,p);
    for(const j of journals){
      if(submissionBlock(s,p,j,repair))continue;
      const weeks=issueWeeks(s,p.lv,j);
      if(!best||weeks+draftWeeks<best.weeks+best.draftWeeks||
         weeks+draftWeeks===best.weeks+best.draftWeeks&&draftWeeks<best.draftWeeks)
        best={weeks,draftWeeks,journal:j[0],project:p.project};
      if(weeks===6&&!draftWeeks)return best;
    }
  }
  // Without a submittable manuscript there is only a conditional lower bound.
  return best||{weeks:6,blocked:drafts.length>0};
}
function forecast(s,level,j,t,timing){
  const guaranteed=!!s.flags?.superEasy;
  const weeks=issueWeeks(s,level,j),earliest=timing.online;
  const left=MX.limit(s.m)-s.m.w;
  if(earliest>MX.limit(s.m))return '最短でも掲載は次年度。今のうちに投稿を済ませておこう。';
  if(guaranteed)return '初回査読で受理。掲載は最短6週後の'+date(earliest)+'。'+(left<14?'査読期間によっては次年度になる。':'査読に4〜12週、受理から掲載まで2週。');
  const route=weeks===6?'初回受理なら、':weeks===10?'軽微な修正に実例集で返答し、その週に再投稿すれば、':
    timing.resubmit===timing.reply+1?'軽微な修正に返答し、翌週に再投稿すれば、':
    '軽微な修正に返答し、予定の空く'+date(timing.resubmit)+'に再投稿すれば、';
  return route+'掲載は早くて'+date(earliest)+'。'+(left<18?'査読が長引くと次年度になることもある。':t.kind==='theory'?'今なら計算条件を変えて確かめる時間もある。':'今なら追加測定の時間も取りやすい。');
}
// Only the local, first-author response is run on the player's instrument.
// Preview the same settings used on confirmation without editing an old save.
function measurementBlock(s,p){
  if(MScience.machineBusy(s,p))return '今月の装置の予約はいっぱいだ。来月に測ろう。';
  if(p.kind==='nmr'&&!p.accumulating&&s.m.w>=MX.limit(s.m))return s.m.doc?'年度末までに積算を終えられない。':'修了式までに積算を終えられない。';
  return '';
}
function localRequest(s,p){
  return p?.first&&['major','minor'].includes(p.status)&&p.experiment&&!p.arrives&&
    !dist(s,p.project)&&!['arpes','theory'].includes(p.kind);
}
// Use the submitted request, including reconstructed legacy settings, on
// the experiment screen, in the deadline forecast and when actually measuring.
function reviewRun(m,p){
  const t=m.projects[p?.project];
  if(!t||!localRequest({m},p))return;
  const config=MScience.supplementSettings(t,requestedTarget(t,p));
  return {config,weeks:p.kind==='nmr'&&!p.accumulating?2:1};
}
function localMeasurement(s,p){
  return localRequest(s,p)&&!measurementBlock(s,p);
}
// A review is bound to the submitted notebook, even while another one is
// open. Expose the actual next operation without drawing or recording data.
function reviewWork(s,id){
  const match=/^paper:(measure|plot):(0|[1-9]\d*)$/.exec(id);
  if(!match)return;
  const m=s.m,i=Number(match[2]),t=m.projects[i],paper=revision(m,i);
  if(!t||!paper)return;
  if(match[1]==='measure'){
    if(!localMeasurement(s,paper))return;
    const {config,weeks}=reviewRun(m,paper);
    return {i,paper,run:{config,weeks,
      repeat:MScience.thesisRepeat(s,i,config)}};
  }
  const extra=followUp(s,paper);
  if(extra?.step==='plot'&&!extra.fit)return {i,paper,d:extra.d};
}
// An on-site acquisition can satisfy a request only after the report and
// with the same settings as a dedicated run. No inferred legacy boundary.
function usableData(s,p){
  if(!localRequest(s,p)||p.status!=='major'||p.accumulating||
     !Number.isInteger(p.dataAtReview)||p.dataAtReview<0)return [];
  const m=s.m,t=m.projects[p.project];
  if(!t||p.dataAtReview>=t.data.length)return [];
  const target=requestedTarget(t,p);
  if(!target)return [];
  const config=MScience.supplementSettings(t,target),key=MScience.conditionKey(config);
  const used=new Set();
  for(const other of m.papers){
    if(other.project!==p.project)continue;
    for(const row of other.revisionData||[])used.add(t.data[row.data]);
    for(const f of [...(other.figures||[]),...(other.supplementFigures||[])])
      for(const d of sources(t,f))used.add(d);
  }
  return t.data.flatMap((d,n)=>{
    if(n<p.dataAtReview||used.has(d)||!d||!(d.w>0)||d.w>m.w||d.w<(p.reviewLesson?.week??p.due??0)||
       d.outside||d.unknownField||d.mode==='xrd'||MScience.conditionKey(d)!==key||
       !MScience.samePrecision(d,config)||
       !!d.crystal44!==!!config.crystal44||d.sweepKind!==config.sweepKind)return [];
    return [n];
  });
}
function measurementPlan(s,id){
  const m=s?.m;
  if(!m||m.done||m.force||m.queue.length||m.stage!=='plan'||typeof id!=='string')return null;
  const match=/^paper:measure:(0|[1-9]\d*)$/.exec(id);
  if(!match)return null;
  const i=Number(match[1]),t=m.projects[i],p=revision(m,i);
  if(!t||!localMeasurement(s,p))return null;
  return reviewSettings(t,p);
}
function precisionNote(s,t,x){
  const m=s.m,i=m.projects.indexOf(t);
  if(i<0)return '';
  // Multiple manuscripts can be under review. Prefer the open one.
  const current=revision(m,i);
  if(!current&&!m.papers.some(a=>a.experiment))return '';
  let acNote='';
  for(const a of new Set([current,...m.papers])){
    if(!a?.experiment||MScience.thesisStudy(m,a.project)!==MScience.thesisStudy(m,i))continue;
    const required=reviewRun(m,a)?.config;
    if(!required)continue;
    if(a.project===i&&a.kind==='ac'&&required.sample&&x.mode==='ac'){
      const target=reviewSettings(t,a).facts.join('・');
      if(MScience.conditionKey(x)===MScience.conditionKey(required)&&MScience.samePrecision(x,required))
        return '査読に必要な条件と一致しています（'+target+'）。';
      acNote||='査読に必要な条件は「'+target+'」です。'+(required.refineGrid?'「論文」の査読対応から測定しましょう。':'');
      continue;
    }
    if(MScience.conditionKey(x)!==MScience.conditionKey(required))continue;
    const same=a.project===i,place='「論文」の査読対応';
    if(!same)return '査読中の「'+a.title+'」とは別のノートです。補足図用の測定は'+place+'から始めましょう。';
    if(a.accumulating)return '査読用の積算は前半が完了しています。後半は'+place+'から続けましょう。';
    if(MScience.samePrecision(x,required))continue;
    const normal=MScience.gridSize(t,x),needed=MScience.gridSize(t,required);
    if(normal&&needed&&normal!==needed){
      const unit=x.mode==='t1'?'待ち時間':'周波数';
      return '各温度の'+unit+'はこの設定で'+normal+'点、査読では'+needed+'点です。'+place+'から測定しましょう。';
    }
    const precision=required.refineGrid?'温度点を追加した高精度':required.fine?'高精度':'標準精度';
    return '査読には'+precision+'の測定が必要です。'+place+'で条件を確認しましょう。';
  }
  return acNote;
}
function reviewSettings(t,p){
  const x=MScience.supplementSettings(t,requestedTarget(t,p));
  const nmr=p.kind==='nmr',pending=nmr&&!!p.accumulating;
  const label=nmr?(x.mode==='t1'?'核スピン格子緩和率 1/T₁':'NMRスペクトル'):
    p.kind==='ac'?'交流磁化率':x.mode==='mag'?'磁化':'電気抵抗';
  const facts=[];
  if((p.kind==='resist'||p.kind==='ac')&&x.sample)facts.push('試料'+x.sample);
  if(x.sweep43)facts.push(x.temperature+' K');
  else facts.push('磁場 '+MScience.fieldLabel(x.field));
  if(x.pressure!=null)facts.push('圧力 '+x.pressure+' GPa');
  if(x.strain!=null)facts.push('歪み '+x.strain+'%');
  if(x.currentMA!=null)facts.push('電流 '+(x.currentMA>0?'+':'')+x.currentMA+' mA');
  if(t.rangeTest)facts.push(x.fixedRange?'固定レンジ':'自動レンジ');
  const repeat=repeatedGrid(t,p.figures,x);
  facts.push(repeat?'高精度（前回と同じ'+(x.mode==='spectrum'?'周波数刻み':x.mode==='t1'?'待ち時間':'温度点')+'）':
    x.refineGrid?(x.mode==='spectrum'?'高精度（周波数の刻みを細かく）':x.mode==='t1'?'高精度（待ち時間の刻みを細かく）':'高精度（温度点を追加）'):x.fine?'高精度':'標準');
  const count=MScience.gridSize(t,x);
  if(count){
    const normal=MScience.gridSize(t,{...x,fine:true,refineGrid:false});
    facts.push('各温度で'+(x.mode==='t1'?'待ち時間':'周波数')+count+'点'+
      (count!==normal?'（通常の高精度は'+normal+'点）':''));
  }
  return {label,facts,pending,weeks:nmr&&!pending?2:1};
}
// A prepared author can finish the response in the week of submission.
// The same supplement and discussion are required on both routes.
function directReply(s,p,extra){
  if(p.status!=='major'||!p.first||p.answer||p.experiment||p.analysis||p.singleFollowup||
     p.arrives||!(s.stats.study>=90))return '';
  if(extra)return extra.step==='done'?'「'+p.discussion+'」と、補足図 S1 を引いて答えた。':'';
  // Older replies keep the ordinary route even if the table is no longer
  // identifiable. A missing experimental trace never counts as a table.
  if(p.revisionData?.length||!p.analysisTable)return '';
  return analysisTopic(s,p)+'の表から、結論をどこまで絞れるかを書き出した。';
}
function analysisTopic(s,p){
  const lowerLimit=p.reviewTarget?.noTransition&&s.m.projects[p.project]?.key!=='pressure'&&['ac','resist'].includes(p.kind);
  const topic=lowerLimit?'測定下限と低温の信号のばらつき':p.reviewTarget?.sweepKind==='piezo'?'印加応力と磁化の増加分':{arpes:'背景の引き方とピーク位置',ac:'背景の差し引き方と転移温度',
    nmr:p.reviewTarget?.mode==='t1'?'フィット範囲と緩和時間':'線幅とピーク位置',
    resist:s.m.projects[p.project]?.key==='pressure'?'各圧力での測定範囲と転移の有無':p.verified?'試料ごとの転移温度と誤差':'判定基準と転移温度'}[p.kind];
  return topic||(p.kind==='theory'?'計算条件による結果の違い':'解析条件による結果の違い');
}
// Use the B4 reading thresholds directly. This check applies only to a
// fresh submission (including a new venue), never to a referee response.
const readingFor=j=>Research.paperReadFloors[j[1]-1];
function experimentHint(m,i){
  const t=m.projects[i];
  // Recommend a specific comparison only if the player can make that
  // overlay and it will be eligible as doctoral evidence.
  if(t?.kind==='resist'&&t.data?.some(d=>d.refineGrid&&d.w>104&&d.analyzed)){
    const used=previousRuns(m,t,{first:true,project:i});
    for(let b=t.figs.length-1;b>=0;b--){
      const d=t.data[t.figs[b].data];
      if(!d?.refineGrid||!d.analyzed||d.w<=104||d.w>m.w||used.includes(d))continue;
      for(const [a,f] of t.figs.entries()){
        const ref=t.data[f.data];
        if(!ref?.analyzed||!used.includes(ref)||!sameSetting(ref,d)||!!ref.fine!==!!d.fine)continue;
        const counts=MOverlay.gridPair(t,a,b);
        if(!counts)continue;
        const saved=t.overlays?.findIndex(o=>!o.derivative&&o.ids?.length===2&&o.ids.includes(a)&&o.ids.includes(b));
        const pair='図'+(a+1)+'（'+counts[0]+'点）と図'+(b+1)+'（'+counts[1]+'点）';
        return '高精度のまま測定点を増やした図だけでは、新規成果に数えない。'+
          (saved>=0?pair+'を重ねた比較図'+(saved+1)+'を選ぼう。':'「解析・文献」の「比較図を作る」で'+pair+'を重ねて、再現性を示そう。');
      }
    }
  }
  return '前報と異なる条件で測るか、標準から高精度に変えて測ろう。同じ条件と精度なら、別々の測定を重ねて再現性を示そう。';
}
function followupBlock(m,i,p,figures){
  const t=m.projects[i];
  if(!t||!hasPriorPaper(m,i))return '';
  if(!secondManuscript(m,i,p)){
    if(!duplicateResults(m,t,figures,p||{first:true,project:i}))return '';
    if(t.kind==='theory')return noveltyHint;
    if(t.priorManuscript==null)return '同じ研究の前報と測定条件・精度が重なっています。'+experimentHint(m,i);
    return reuseHint;
  }
  if(doctoralEvidence(m,{first:true,project:i,figures}))return '';
  return '第2報には博士課程で新しく得た結果を含む図を1枚以上加えよう。'+
    (m.projects[i].kind==='theory'?'修士で計算した物理量は、計算範囲だけを変えても同じ結果になる。別の手法か精度を試そう。':experimentHint(m,i));
}
function submissionBlock(s,p,j,repair){
  const missingResult=followupBlock(s.m,p.project,p,p.figures);
  if(missingResult)return missingResult;
  if(repair)return '同じ条件の図が重なっている。図を選び直して推敲しよう';
  if(duplicateTheory(s.m,s.m.projects[p.project],p.figures,p))return noveltyHint;
  if(p.blocked?.includes(j[0]))return 'この原稿は却下済み';
  if(j[1]>p.ceiling)return '前の投稿先より上位です';
  const missing=[];
  if(p.lv<j[1])missing.push('論文Lvがあと'+(j[1]-p.lv));
  if(s.stats.read<readingFor(j))missing.push('文献読解力があと'+(readingFor(j)-s.stats.read));
  return missing.length?missing.join('、')+'必要です。':'';
}
// Forecast the stored manuscript, not the current notebook or a selection
// that is still being edited. Use the same assessment as the actual report.
function predictionOptions(s,draft){
  const t=s.m.projects[draft?.project];
  if(t?.kind!=='theory'||draft.sent||draft.status!=='draft'||draft.progress!==4||!draft.figures?.length)return;
  const repair=duplicateDraft(t,draft);
  if(repair)return;
  const {level}=MScience.paperAssessment(s,{...t,confirmed:true},draft.edits||0,draft.figures);
  if(!level)return;
  const projected={...draft,lv:level};
  const added=[],reading=[];
  for(const j of journals){
    if(!submissionBlock(s,draft,j,repair))continue;
    if(!submissionBlock(s,projected,j,repair))added.push(j[0]);
    else if(j[1]>draft.lv&&j[1]<=level&&s.stats.read<readingFor(j)&&
      !submissionBlock({...s,stats:{...s.stats,read:readingFor(j)}},projected,j,repair)){
      reading.push({name:j[0],gap:readingFor(j)-s.stats.read});
    }
  }
  return {level,added,reading};
}
// Suggest actual traces acquired on this project. Do not change the selected
// panels, draft or submission eligibility when offering a better comparison.
function pendingPair(t,figs){
  const axis={pressure:'pressure',piezo:'strain',current:'currentMA'}[t.key];
  if(!axis||!figs.length)return;
  const evidence=MScience.themeEvidence(t,figs);
  if(evidence?.axis&&!evidence.partial)return;
  const used=new Set(figs.flatMap(f=>sources(t,f)));
  const plotted=new Set(t.figs.filter(f=>!f.phase&&!f.derived).map(f=>t.data[f.data]));
  const raw=t.data.filter(d=>!d.outside&&!d.unknownField&&Number.isFinite(d[axis])&&Number.isFinite(d.field)&&
    (axis==='currentMA'?d.mode==='spectrum':d.mode==='resist'&&d.sample));
  let best;
  for(const a of raw)for(const b of raw){
    if(a.analyzed||b.analyzed&&!used.has(b)&&!plotted.has(b)||a[axis]===b[axis]||a.field!==b.field||a.sample!==b.sample||
       !!a.fixedRange!==!!b.fixedRange||!MDiscovery.compatible(a,b))continue;
    if(axis==='currentMA'&&(a.currentMA!==-b.currentMA||a.material!==b.material||
      !a.temperatureScans?.some(x=>b.temperatureScans?.some(y=>y.temperatureK===x.temperatureK))))continue;
    const continuing=t.paperPair?.includes(t.data.indexOf(a))&&t.paperPair.includes(t.data.indexOf(b));
    const score=Number(!!continuing)*16+Number(used.has(b))*8+Number(!!a.fine===!!b.fine)*4+Number(!!a.fine)*2+Number(!!b.analyzed);
    if(best&&score<=best.score)continue;
    const pair=[a,b].sort((x,y)=>x[axis]-y[axis]),todo=pair.filter(x=>!x.analyzed);
    const unit={pressure:' GPa',strain:'％',currentMA:' mA'}[axis];
    const what=axis==='currentMA'?'電流を反転したスペクトル':axis==='pressure'?'圧力の違い':'歪みの違い';
    const indices=pair.map(d=>t.data.indexOf(d));
    const label=pair.map((d,j)=>'測定'+(indices[j]+1)+'（'+d[axis]+unit+'）').join('と');
    best={score,indices,next:t.data.indexOf(todo[0]),text:a.field+' Tで'+what+'を比べられる未解析データが'+todo.length+'件ある。'+label+'を使おう。'};
  }
  return best;
}
function actions(s){
  const m=s.m,a=[];
  const add=(id,label,desc,disabled,free=false)=>a.push({id:'paper:'+id,group:'paper',label,desc,disabled:disabled||undefined,free});
  // Reports from other projects stay accessible while a different experiment is running.
  for(const p of m.papers){
    if(!p.first||!['major','minor'].includes(p.status))continue;
    const i=p.project,tag=p.journal+'「'+p.title+'」';
    if(revision(m,i)!==p){
      add('switchReview:'+i+':'+m.papers.indexOf(p),'査読対応を切り替える',tag+'への返答を進める。','',true);
      continue;
    }
    const t=m.projects[i],extra=followUp(s,p);
    const conflictCut=cutConflict(m,t,p,extra);
    if(conflictCut||noIndependentCut(m,t,p)){
      const d=conflictCut&&p.status==='major'&&otherMaps(t,p,t.data,m)[0];
      add('replaceCut:'+i,d?'補足図のデータを選び直す':'追加解析で査読に答える',tag+'　別の原稿と測定条件が重なる。'+
        (d?'「'+d.title+'」に変更する。':'元の分散を読み直し、ピーク位置の誤差を表にまとめる。'),'',true);
      if(conflictCut)continue;
    }
    if(p.experiment){
      if(p.arrives)add('waiting:'+i,'追加実験の結果を待つ',tag+'　'+requestTiming(m,p.arrives),'その間に別の研究を進めよう');
      else if(dist(s,i))add('request:'+i,'卒研の先生に追加実験をお願いする',tag+'　'+requestTiming(m));
      else if(p.kind==='arpes'){
        const available=unusedMap(m.projects[i],p,m);
        if(available)add('reuse:'+i,'別条件のデータを補足図に使う',tag+'　原稿に使わなかった「'+available.title+'」で比較できる。','',true);
        else if(!MEvents.beamAhead(s))add('waiting:'+i,'追加測定を次年度へ引き継ぐ',tag+'　別条件のデータが必要。','今年度の施設実験は終了。');
        else add('waiting:'+i,'追加測定には施設実験が必要',tag+'　次の施設実験で方向か温度を変えよう。','研究室の準備を進めよう');
      }
      else{
        const matches=usableData(s,p);
        for(const n of matches){
          const d=t.data[n];
          add('useData:'+i+':'+n+':'+m.papers.indexOf(p),'測定'+(n+1)+'を査読対応に使う',
            tag+'　査読後に測った「'+d.title+'」が条件に合う。'+(d.analyzed?'解析済み。':'次に解析が必要。')+'選択では週が進みません。','',true);
        }
        add('measure:'+i,(matches.length?'改めて測定する':'査読対応の追加実験')+(p.kind==='nmr'?(p.accumulating?'　後半 2／2':'　前半 1／2'):''),tag+'　'+p.comment,
          measurementBlock(s,p));
      }
    }
    if(p.analysis)add('analyze:'+i,'査読対応の追加解析',tag+'　'+(p.experiment||extra?'元のデータで解析条件を変え、誤差を見積もる。':p.comment));
    if(extra?.step==='plot'){
      const phase=p.kind==='arpes'&&!extra.d.beam44?(extra.d.cut?'　後半 2／2':'　前半 1／2'):'';
      const label=extra.fit?'追加測定の 1/T₁ を温度に対して描く':extra.d.recoveryScans?.length?
        '追加測定を解析して 1/T₁ を求める':'追加測定を解析して図にする'+phase;
      add('plot:'+i,label,tag+'　'+extra.d.title+'を解析し、補足図に使う。');
      continue;
    }
    if(p.experiment||p.analysis)continue;
    const pair=repeatPanel(s,t,p,extra);
    if(pair)add('repeat:'+i,'補足図 S1 に2回分を重ねて再現性を示す',
      tag+'　別の原稿と同じ条件・精度です。追加測定だけでは新しい成果に数えません。図'+(pair.sourceFigures[0]+1)+'と図'+(extra.index+1)+'を比較して考察します。');
    if(extra&&extra.step!=='done'){
      const assembling=extra.step==='compare';
      add('compare:'+i,assembling?'補足図 S1 を作って考察する':'補足図 S1 の考察を続ける',
        tag+'　図'+(extra.index+1)+'「'+extra.f.title+'」を元の結果と比べ、結論を見直す。','',!assembling);
      continue;
    }
    if(p.singleFollowup)add('compare:'+i,'追加解析の結果を補足資料にまとめる',tag+'　解析の手順と誤差の見積もりを原稿に添える。');
    else if(!p.answer){
      const major=p.status==='major',ready=directReply(s,p,extra);
      add('answer:'+i,'査読者への返答を書く',tag+'　'+(major?'関連論文を読み直し、返答を練る。再投稿は翌週以降。':'')+p.comment);
      if(ready)add('direct:'+i,'根拠を添えて今週中に再投稿',tag+'　'+(extra?'補足図 S1 の考察':'解析結果の表')+'をもとに返答を書き、修正版と一緒に送る。');
      if(p.status==='minor'&&boosted(s))add('quick:'+i,'実例集で返答し、修正版を再投稿',tag+'　実例集を1回使用。1週で完了。再査読は4〜12週。');
    }else add('resubmit:'+i,'修正版を再投稿する',tag+'　査読者への返答書と修正した原稿を一緒に送る。');
  }
  function withMail(){
    for(const [n,p] of m.papers.entries())if(awaitingDate(p.readerReply)&&meetingWeek(s))
      add('schedule:'+n,'共同研究の打ち合わせ日を決める',p.journal+'「'+p.title+'」　候補日を確認します。週は進みません。','',true);
    for(const [n,p] of m.papers.entries())if(canReply(p)){
      const joint=m.projects[p.project]&&readerIntent(m.projects[p.project],p)==='joint';
      const options=(replyFigures(p).length?'図を添えるか、':'')+(joint?'打ち合わせの日程を相談する。':'条件を伝える。');
      add('reader:'+n,'読者のメールに返信する',readerPaper(m,p)+'　'+options+'週は進みません。','',true);
    }
    return a;
  }
  const editable=editableProjects(m);
  if(!editable.length){
    if(!a.length){
      const review=m.papers.some(p=>p.status==='review');
      const done=m.papers.every(p=>p.status==='published');
      const text=done?'出していた論文は全部載った。研究ノートで振り返ってみよう。':
        review?'今の原稿は手を離れた。返事を待つ間に、次の研究を考えよう。':
        m.papers.some(p=>p.status==='accepted')?'掲載日が楽しみだ。研究ノートで予定を確かめておこう。':
        '共著の原稿は筆頭著者がまとめている。次の研究を考えておこう。';
      add(done?'published':'pending',done?'すべての論文が掲載済み':'論文の状況',text,'論文の記録は研究ノートへ',true);
    }
    return withMail();
  }
  const i=editorIndex(m,editable);
  const t=m.projects[i],pool=poolFor(t,s),chosen=selected(s,i,pool);
  const {p,editing,second,resume,key,label,warning}=writingPlan(s,i,chosen);
  const other=otherDraft(m,i);
  if(other)add('switchDraft:'+i,'執筆中の原稿を切り替える','「'+other.title+'」を開く。選んだ図は原稿ごとに残る。','',true);
  // Even an invalid older selection must be repairable when enough plots exist.
  const figs=ready(t,chosen)?chosen:recommended(t,s,pool);
  for(const k of editable)if(k!==i){
    const a=lead(s,k),status=a?stageLabel(a):'未着手';
    add('focus:'+k,'執筆対象を変更　'+(m.projects[k].origin==='b4'&&!m.projects[k].doctoralContinuation?'卒研・':'')+m.projects[k].title,
      status+'　論文の対象だけを切り替える。今の研究テーマはそのまま。','',true);
  }
  const pair=pendingPair(t,figs);
  if(pair&&m.active===i)add('prepare:'+i,'比較に使う測定'+(pair.next+1)+'を解析対象にする',pair.text+'　解析後に執筆や推敲で図を選べる。今の原稿もそのまま使える。','',true);
  else if(pair)add('guide:'+i,'比較に使える未解析データ',pair.text,'「解析・文献」でこのテーマに切り替えると選べる。');
  const available=panels(t,pool).length,enough=ready(t,figs),repair=duplicateDraft(t,p);
  const changed=editing&&draftChanged(t,p,chosen);
  const hasXrd=figs.some(f=>isXrd(t,f));
  const isSweep=pool.some(f=>f.sweep43);
  const beam=beamPanels(t,pool);
  const reason=enough?followupBlock(m,i,p,pool):conflict(t,figs)||(t.key==='synth'&&t.crystal&&!hasXrd?
    '手元の結晶でX線回折を測り、電気抵抗と磁化の図をそろえよう。':beam?
    (count(t,pool)<2?'別の方位か温度でも測定・解析しよう。原稿には図が3枚以上必要だよ。':'方位か温度が異なる2条件以上から、図を3〜6枚選ぼう。'):
    isSweep&&t.kind==='nmr'&&count(t,pool)<2?
    '別の温度でも測定し、2温度以上から図を3枚選ぼう。':
    t.kind==='nmr'&&count(t,pool)<2?
    (dist(s,i)?'卒研の記録で磁場や測定法の異なる結果を探そう。':'磁場や測定法を変えた結果も加えよう。')+'原稿には2条件以上、図が3枚必要だよ。':
    t.kind==='theory'?(available<3?'計算データを解析して、あと'+(3-available)+'枚の図を作ろう。':
      '同じ計算や比較図の元データが重ならないよう、異なる図を3〜6枚選ぼう。'):
    available>=3&&figs.length<3?'比較図と元の図は重ねて使えません。別の条件で測定するか、他の解析を試そう。':
    available>=3&&isSweep&&t.kind==='nmr'?'2温度以上から、図を3〜6枚選ぼう':
    available>=3?t.kind==='nmr'?'磁場や測定法などが異なる2条件以上から、図を3〜6枚選ぼう':'異なる図を3〜6枚選ぼう':
    t.kind==='nmr'?'別の解析や測定で、あと'+(3-available)+'枚の図を作ろう':
    (available<t.figs.length?'同じ条件の測定は1枚にまとめよう。':'')+
    (hasXrd?'X線回折の図に加え、抵抗や磁化の図をあと'+(3-available)+'枚用意しよう':
    (dist(s,i)?'卒研データを別の方法で解析して、':'測定条件を変えて、')+'あと'+(3-available)+'枚の図を作ろう'));
  const pairGuide=preparedFigures(t,chosen);
  const preview=resume?estimate(s,t,chosen,p):null;
  const desc=resume?'図'+chosen.length+'枚。後半。今週で'+(editing?'推敲':'初稿')+'が完成。'+preview.text:
    second?'図を確認して、残り1週を仕上げよう。':
    editing?'原稿の図を確認して推敲する。完了まで計2週。':'図を3〜6枚選んでから執筆する。初稿まで計2週。';
  add(key+':'+i,label,(warning?warning+'　':'')+(p?.title||t.title+(secondManuscript(m,i,p)?'・第2報':''))+'　'+desc+(pairGuide?'　'+pairGuide:''),reason,!resume);
  if(editing){
    for(let idx=0;idx<journals.length;idx++){
      const j=journals[idx];
      const disabled=submissionBlock(s,p,j,repair);
      const timing=!disabled&&issueTiming(s,issueWeeks(s,p.lv,j));
      const desc=disabled?'':(p.revising?'推敲前の原稿で投稿。':changed?'差し替え前の原稿で投稿。':'')+forecast(s,p.lv,j,t,timing);
      add('submit:'+i+':'+idx,j[0]+' に投稿',desc,disabled);
      if(!disabled)a.at(-1).earliestIssue=timing.online;
    }
  }
  return withMail();
}
function preparedFigures(t,figs){
  if(t.paperPair?.length!==2)return '';
  const ids=t.paperPair.map(i=>t.figs.findIndex(f=>f.data===i&&!f.phase&&!f.derived));
  if(ids.includes(-1)||ids.every(i=>figs.includes(t.figs[i])))return '';
  return '比較用に解析した図'+(ids[0]+1)+'と図'+(ids[1]+1)+'を選べる。';
}
// Advice uses only the edited project's notebook. Suggest a saved panel before
// proposing a new measurement and never count the suggestion in the preview.
function figureAdvice(s,t,figs,pool=poolFor(t,s)){
  if(!figs.length)return '';
  const sweep=pool.some(f=>f.sweep43);
  const thermal=['resist','ac'].includes(t.kind)&&t.key!=='synth'&&t.key!=='piezo';
  const nmr=t.kind==='nmr'&&!['current','splitting'].includes(t.key);
  const beam=beamPanels(t,pool);
  const synth=t.key==='synth';
  if(!thermal&&!sweep&&!nmr&&!beam&&!synth)return '';
  const guide={},credit=paperBonuses(t,figs,guide);
  const hasPhase=figs.some(f=>observable(f)==='phase');
  const dual=['metal','magnet'].includes(t.key);
  const label=f=>(Number.isInteger(f.overlay)?'':'ノート')+figLabel(figId(t,f));
  const picked=new Set(figs.map(f=>figId(t,f)));
  const free=pool.filter(f=>!picked.has(figId(t,f))&&!failedPhase(t,f));
  const add=(f,what)=>{
    const text=label(f)+(what?'（'+what+'）':'');
    // An overlay can replace a single but cannot be submitted alongside it.
    const blocked=figs.filter(g=>panelKey(t,g)===panelKey(t,f)||conflict(t,[g,f]));
    if(blocked.length)return blocked.map(label).join('・')+'を外して、'+text+'を使おう。';
    if(figs.length>=6)return '図を1枚外して、'+text+'を入れてみよう。';
    return text+'を入れてみよう。';
  };
  const improves=key=>free.find(f=>paperBonuses(t,[...figs,f])[key]);
  function matchingPair(options,match,prefix=''){
    for(let i=0;i<options.length;i++)for(let j=i+1;j<options.length;j++){
      const a=options[i],b=options[j];
      if(!match(a,b)||conflict(t,[a,b]))continue;
      const needed=[a,b].filter(g=>!picked.has(figId(t,g)));
      const remove=figs.length+needed.length-6;
      return (remove>0?'先に図を'+remove+'枚外して、':'')+prefix+label(a)+'と'+label(b);
    }
  }
  const pending=fn=>{
    const i=t.data.findIndex(d=>!d.analyzed&&!d.outside&&!d.unknownField&&fn(d));
    return i<0?'':'測定'+(i+1)+'は実験済みだ。まず手元のデータを解析しよう。';
  };

  // The cross-probe comparison is a separate limit, even with both bonuses.
  // Explain it early, including when one of the traces is inside an overlay.
  if(dual&&!MScience.themeEvidence(t,figs)?.axis){
    const prefix='Lv.17以上を目指すなら、同じ試料・同じ磁場で抵抗と磁化を比べよう。';
    const partner=free.find(f=>MScience.themeEvidence(t,[...figs,f])?.axis);
    if(partner){
      const d=sources(t,partner)[0];
      return prefix+add(partner,isComparison(partner)?'':'試料'+d.sample+'・'+MScience.fieldLabel(d.field)+'の'+(d.mode==='mag'?'磁化':'抵抗'));
    }
    const probes=t.figs.filter(f=>!f.phase&&observable(f)==='single');
    if(MScience.themeEvidence(t,probes)?.axis){
      const pair=matchingPair(probes,(a,b)=>MScience.themeEvidence(t,[a,b])?.axis);
      return prefix+(pair?pair+'が使えるよ。':'両方の図がノートにあるよ。');
    }
    return prefix+(pending(d=>['mag','resist'].includes(d.mode))||MScience.probeGuide(t)?.text||'');
  }
  if(credit.evidence&&credit.consistency&&figs.length>=3){
    if(synth)return 'X線回折で確かめた結晶について、抵抗と磁化の結果を説明できるね。';
    if(dual)return '抵抗と磁化の対応、試料を変えたときの再現性、相図の根拠まで示せるね。';
    if(beam)return '方位や温度を変えた分散と、フェルミ面の対応を説明できそうだ。';
    if(sweep)return '転移の前後で何が変わるか、温度依存性を元の測定から説明できるね。';
    if(nmr)return 'スペクトルと緩和率の両方から、何が分かったか書けそうだ。';
    return '相図の各点を、比較図のどこから読み取ったか示せるね。';
  }
  if(synth){
    if(credit.evidence&&!guide.matchedCrystal){
      const prefix='抵抗と磁化は別の結晶で測ったので、測定の裏付けは＋1。一貫性には目的相のX線回折図と、同じ結晶の抵抗と磁化が必要だ。';
      const partner=free.find(f=>{
        const next={};
        paperBonuses(t,[...figs,f],next);
        return next.matchedCrystal;
      });
      return prefix+(partner?add(partner):'');
    }
    const partner=improves(credit.evidence?'consistency':'evidence');
    if(credit.evidence)return partner?add(partner,'X線回折'):'結晶の相を確認したX線回折図を添えよう。';
    const precision=comparison(t,figs).mismatch?'試料AとBの再現性は同じ精度で比べよう。':'';
    if(partner)return precision+add(partner,sources(t,partner)[0]?.mode==='mag'?'磁化':'電気抵抗');
    return precision+'合成した結晶の抵抗と磁化を組み合わせよう。';
  }
  if((thermal||sweep)&&hasPhase&&credit.consistency&&figs.length<3)
    return '一貫性 +1　'+(sweep?'温度依存性と各温度の元の図がそろったね。':'相図と、その根拠になる比較図がそろったね。');

  if(sweep){
    const summary=t.figs.find(f=>f.sweep43&&f.phase);
    const what=t.key==='piezo'?'磁化の一軸応力依存性':'スペクトル';
    if(!credit.evidence){
      // Summary points count toward eligibility. Only the other panels
      // can independently establish a comparison across the transition.
      if(t.key==='current'){
        const tip=hasPhase?'測定の裏付けには、まとめ図に加えて転移温度の上下で元のスペクトルか周波数シフトの図を示そう。':
          '測定の裏付けには、転移温度の上下で周波数シフトの電流依存性を示そう。';
        const shift=improves('evidence');
        if(shift)return tip+add(shift,sources(t,shift).map(d=>d.temperature+' K').join('・'));
        const pair=matchingPair(free.filter(f=>['currentShift','single'].includes(observable(f))),(a,b)=>paperBonuses(t,[...figs,a,b]).evidence,'低温側と8 Kの');
        if(pair)return tip+pair+'を並べよう。';
        const need=d=>d.sweepKind==='current'&&(d.temperature>MSweeps.transition?!guide.above:!guide.below);
        const high=t.data.some(d=>d.sweepKind==='current'&&d.temperature>MSweeps.transition);
        const low=t.data.some(d=>d.sweepKind==='current'&&d.temperature<MSweeps.transition);
        if(!high||!low)return tip+(!high?'8 K':'低温側')+'でも測定しよう。';
        return tip+(pending(need)||(guide.above?'低温側':guide.below?'8 K':'低温側と8 K')+'のシフトの図を選ぼう。');
      }
      const tip=hasPhase?'測定の裏付けには、まとめ図に加えて転移温度の上下で測った図を載せよう。':'転移の前後を比べよう。';
      const other=improves('evidence');
      if(other){
        const temps=[...new Set(sources(t,other).filter(d=>Number.isFinite(d.temperature)).map(d=>d.temperature+' K'))];
        return tip+add(other,temps.join('・'));
      }
      if(figs.some(f=>f.sweep43&&!f.phase)){
        const above=figs.some(f=>!f.phase&&sources(t,f).some(d=>d.temperature>MSweeps.transition));
        return tip+(pending(d=>d.sweep43&&(d.temperature>MSweeps.transition)!==above)||
          (above?'低温':'8 K')+'の'+what+'も欲しいね。');
      }
      if(hasPhase){
        const pair=matchingPair(free.filter(f=>f.sweep43&&observable(f)==='single'),(a,b)=>paperBonuses(t,[a,b]).evidence);
        return tip+(pair?pair+'を並べよう。':'');
      }
    }
    if(summary&&!hasPhase){
      paperBonuses(t,[...figs,summary],guide);
      if(!guide.missing?.length)return '各温度の図がそろったね。'+add(summary,'温度依存性の図');
    }
    if(guide.missing?.length){
      const combined=free.find(f=>isComparison(f)&&paperBonuses(t,[...figs,guide.phase,f]).consistency);
      if(combined)return add(combined,what)+(hasPhase?'':label(summary)+'と並べてみよう。');
      const temps=guide.missing.map(d=>d.temperature+' K（測定'+(t.data.indexOf(d)+1)+'）');
      return (hasPhase?'一貫性を示すには、まとめ図の元になった':'ノートにある')+temps.join('・')+'の'+what+'も、単独図か比較図で示そう。';
    }
    if(!summary){
      const temperatures=new Set(t.data.filter(d=>d.sweep43&&d.analyzed).map(d=>d.temperature));
      return pending(d=>d.sweep43&&!temperatures.has(d.temperature))||'3つの温度で測定・解析すると、温度依存性が見えてくるよ。';
    }
  }
  if(thermal&&hasPhase&&!credit.consistency){
    const overlay=free.find(f=>isComparison(f)&&paperBonuses(t,[...figs,f]).consistency);
    if(overlay)return add(overlay,'相図の元データ');
    if(guide.unknown&&t.key==='continue'){
      const old=guide.phase.archiveIndices?.map(i=>s.m.projects[0].data[i]).filter(Boolean);
      const fields=old?.map(d=>d.field+' T').join('・');
      const fine=old?.some(d=>d.fine);
      return 'この相図には卒研の測定も入っている。続編で'+(fields||'同じ磁場')+'のデータを'+(fine?'高精度で':'')+'そろえよう。';
    }
    if(!guide.missing?.length)return '相図の元になった測定を特定できない。実験ノートを確認しよう。';
    if(!figs.some(isComparison)&&!guide.unknown){
      const ids=runNumbers(guide.missing.map(d=>t.data.indexOf(d)+1));
      return '相図の元になった測定'+ids+'を重ねた比較図を入れよう。';
    }
    const labels=guide.missing.map(d=>{
      const data=t.data.indexOf(d),i=t.figs.findIndex(f=>f.data===data&&observable(f)==='single');
      const axis=t.key==='pressure'?d.pressure+' GPa':MScience.fieldLabel(d.field);
      const mark=d.refineGrid?'追加測定':d.fine?'高精度':'標準';
      return '測定'+(data+1)+(i<0?'':'のノート'+figLabel(i))+'（'+axis+'・'+mark+(d.noTransition?'・転移なし':'')+'）';
    });
    const sample=t.key==='pressure'?'':'試料'+guide.missing[0].sample+'の';
    return '相図の根拠には、'+sample+labels.join('、')+'も必要だ。元の測定をそろえた比較図を使おう。';
  }
  if(figs.length<3)return '';
  if(beam){
    const shown=figs.filter(f=>['single','second'].includes(observable(chart(t,f))))
      .flatMap(f=>sources(t,f)).filter(d=>d.beam44&&d.analyzed);
    if(!credit.evidence){
      const f=improves('evidence');
      if(f)return '同じ温度か同じ方位の分散を比べよう。'+add(f,'バンド分散');
      const bands=free.filter(g=>['single','second'].includes(observable(g))&&!isComparison(g));
      const pair=matchingPair(bands,(a,b)=>paperBonuses(t,[a,b]).evidence);
      if(pair)return '同じ温度か同じ方位の分散を比べよう。'+pair+'が使えるよ。';
      const run=pending(d=>d.beam44&&shown.some(ref=>compatible(ref,d)&&MScience.isControl(ref,d,'map')));
      if(run)return run;
      const pairRun=pending(d=>d.beam44&&t.data.some(ref=>ref.beam44&&compatible(ref,d)&&MScience.isControl(ref,d,'map')));
      if(pairRun)return pairRun;
      return '同じ温度で方位を変えるか、同じ方位で温度を変えたバンド分散を2枚並べよう。';
    }
    const f=improves('consistency');
    if(f)return add(f,(f.temperature??t.data[f.data]?.temperature)+' Kの'+(observable(f)==='fermi'?'フェルミ面':'分散図'));
    // A complete map and a dispersion at a second temperature can both be
    // in the notebook, with neither panel useful by itself. At six panels,
    // suggest only swaps that keep the existing dispersion comparison.
    const bands=free.filter(g=>['single','second'].includes(observable(g)));
    for(const map of free.filter(g=>observable(g)==='fermi')){
      const band=bands.find(g=>paperBonuses(t,[g,map]).consistency);
      if(!band)continue;
      const pair=label(band)+'と'+label(map);
      const tip='を入れると、'+map.temperature+' Kの分散とフェルミ面を見比べられるよ。';
      const remove=Math.max(0,figs.length+2-6);
      const swaps=remove===0?[[]]:remove===1?figs.map(g=>[g]):figs.flatMap((g,i)=>figs.slice(i+1).map(h=>[g,h]));
      for(const drop of swaps){
        const draft=[...figs.filter(g=>!drop.includes(g)),band,map];
        if(!ready(t,draft)||!paperBonuses(t,draft).evidence)continue;
        return (drop.length?drop.map(label).join('と')+'を外して、':'')+pair+tip;
      }
    }
    // Prefer cuts that complete a usable map, with priority to a dispersion
    // already in this manuscript. Keep repeats available in the analysis menu.
    const shownAt=x=>shown.some(d=>d.temperature===x.t&&d.material44===t.material44);
    const maps=MBeam.temps.map(temp=>MBeam.coverage(t,temp)).filter(x=>x.pending.length)
      .sort((a,b)=>a.missing.length-b.missing.length||Number(shownAt(b))-Number(shownAt(a))||a.pending.length-b.pending.length);
    const plan=maps[0];
    if(plan){
      const names=plan.pending.join('、');
      if(!plan.missing.length)return names+'を解析すれば、'+plan.t+' Kの3方位がそろうよ。'+
        (shownAt(plan)?'原稿の分散とフェルミ面を比べよう。':'同じ温度の分散とフェルミ面を並べよう。');
      return names+'を解析しよう。'+plan.t+' Kでまだ測っていない'+plan.missing.join('、')+
        (MEvents.beamAhead(s)?'は次の施設実験で測れるね。':'は後輩に引き継ごう。');
    }
    if(!MEvents.beamAhead(s))return '施設実験は終了した。手元の分散を整理して、足りない方位を後輩に伝えよう。';
    return '分散と同じ温度で3方位をそろえると、フェルミ面と見比べられるよ。';
  }
  if(nmr){
    const f=improves(credit.evidence?'consistency':'evidence');
    if(f){
      const which={knight:'ナイトシフト',t1rate:'1/T₁',t1t:'1/(T₁T)',t1fit:'回復曲線',linewidth:'線幅'}[observable(f)]
        ||(sources(t,f)[0]?.mode==='spectrum'?'スペクトル':'緩和率');
      return (credit.evidence?'同じ測定の図を並べよう。':'スペクトルと緩和率を見比べよう。')+add(f,which);
    }
    if(!credit.evidence){
      const hasSpectrum=figs.some(g=>!g.phase&&sources(t,g).some(d=>d.mode==='spectrum'));
      const hasRate=figs.some(g=>['t1rate','t1t'].includes(observable(g)));
      return pending(d=>d.mode==='spectrum'&&!hasSpectrum||d.mode==='t1'&&!hasRate)||
        'スペクトルから得た図と、緩和率か1/(T₁T)の図を組み合わせよう。';
    }
    return '同じ測定のスペクトルとナイトシフト、または回復曲線と緩和率の図を並べよう。';
  }
  if(thermal&&!credit.evidence){
    const f=improves('evidence');
    if(t.key==='pressure'){
      if(f)return add(f,'圧力4点以上');
      const pressures=new Set(t.data.filter(d=>d.analyzed).map(d=>d.pressure));
      return pending(d=>Number.isFinite(d.pressure)&&!pressures.has(d.pressure))||'4点以上の圧力をまとめた相図か比較図を入れてみよう。';
    }
    if(f)return '試料AとBを同じ条件で比べられるよ。'+add(f);
    if(comparison(t,figs,true).mismatch)return precisionAdvice;
    return '試料AとBを、同じ測定量・磁場・精度で比べられる組み合わせを探そう。';
  }
  if(thermal){
    const phase=improves('consistency')||t.figs.find(f=>observable(f)==='phase');
    if(phase){
      const runs=sourceText(t,phase).replace(/から作成$/,'')||'元の測定';
      return label(phase)+'の相図と、'+runs+'を重ねた比較図を並べよう。';
    }
    return t.key==='pressure'?'3つ以上の圧力で解析すると相図ができるよ。':'試料と測定量をそろえて、3つ以上の磁場で解析すると相図ができるよ。';
  }
  return '';
}
function pickFigures(s,i,page=0,original=s.m.selection[i]?.slice()??null){
  const t=s.m.projects[i],pool=poolFor(t,s),figs=selected(s,i,pool);
  const ids=figs.map(f=>figId(t,f));
  const info=figs.map(f=>panelInfo(t,f));
  s.m.selection[i]=ids;
  const stride=5;
  page=Math.max(0,Math.min(page,Math.ceil(pool.length/stride)-1));
  const offset=page*stride;
  const opts=pool.slice(offset,offset+stride).map(f=>{
    const k=figId(t,f),remove=ids.includes(k),item=panelInfo(t,f);
    let disabled=failedPhase(t,f)?'別の相が混ざっている。合成の記録に残そう。':undefined;
    if(!remove&&!disabled){
      const same=figs.findIndex(g=>panelKey(t,g)===panelKey(t,f));
      const other=info.findIndex(g=>overlap(g,item));
      if(same>=0){
        const precision=!!t.data[figs[same].data]?.fine!==!!t.data[f.data]?.fine;
        const label=figLabel(ids[same]);
        disabled=label+'と'+(precision?'精度だけが違う。':'同じ条件。')+'差し替えるには先に'+label+'を外そう。';
      }else if(other>=0)disabled=overlap(info[other],item)+'先に'+figLabel(ids[other])+'を外そう。';
      else if(ids.length>=6)disabled='6枚までです';
    }
    return {id:'paper:toggle:'+i+':'+k,label:(remove?'選択中　':'')+figLabel(k)+'　'+f.title+'　Lv.'+f.lv,disabled};
  });
  if(page)opts.push({id:'paper:page:'+i+':'+(page-1),label:'前の図を見る'});
  if(offset+stride<pool.length)opts.push({id:'paper:page:'+i+':'+(page+1),label:'次の図を見る'});
  const plan=writingPlan(s,i,figs);
  const verb=plan.editing?'推敲':'執筆';
  const sweep=figs.some(f=>f.sweep43),beam=beamPanels(t,pool);
  const preview=ready(t,figs)?estimate(s,t,figs,plan.p):null;
  const invalid=conflict(t,figs)||(ids.length<3?'3枚以上選んでください':ids.length>6?'6枚まで選べます':
    !preview?(beam?'方位か温度が異なる2条件以上が必要です':sweep?'異なる2温度以上が必要です':
    t.kind==='nmr'?'磁場や測定法などが異なる2条件が必要です':'異なる条件の図を3枚以上選んでください'):
    followupBlock(s.m,i,plan.p,figs)||polishBlock(t,plan.p,figs,preview));
  opts.unshift({id:'paper:done:'+i,...(plan.warning?{desc:plan.warning}:{}),label:'この図で'+verb+'する（'+(plan.second?'残り1週':'2週')+'）',disabled:invalid||undefined});
  const nmr=t.kind==='nmr'&&nmrEvidence(t,figs);
  const note=ids.length<3?'あと'+(3-ids.length)+'枚は欲しいな。':
    t.key==='current'&&!nmr.controlled?'電流の影響を比べたい。同じ測定法と磁場で、電流だけ変えた図があるかな？':
    nmr?.verified?'共鳴線と緩和の両方から分かることを整理しよう。':
    comparison(t,figs).mismatch?precisionAdvice:
    figs.some(f=>isXrd(t,f))?(verifies(t,figs)?'回折図で目的相を示して、試料AとBで再現性を確かめたことも書けるね。':'回折図で結晶の相を示そう。物性の再現性は別の試料を同じ条件で測ると比べられるよ。'):
    verifies(t,figs)?'同じ条件で測った試料AとBを比べられるね。':
    verifies(t,t.figs)?'同じ条件で測った試料AとBの図も選べば、再現性を示せそうだ。':
    'この順番で結論までたどり着けるかな？';
  const hint=preview?MScience.paperHint?.(s,t,figs,pool):
    beam&&ids.length>=3?'同じ測定を別の図にしても、測定条件は一つ。方位か温度の違う図を加えよう。':
    t.kind==='nmr'&&ids.length>=3&&sweep?'温度を変えて測った図も選ぼう。':
    t.kind==='nmr'&&ids.length>=3?'同じ測定の別の見方は一緒に載せられるよ。磁場や測定法を変えた図も選ぼう。':'';
  const help=conflict(t,figs)||hint||(ids.length<3&&figureAdvice(s,t,figs,pool))||preparedFigures(t,figs)||note;
  const fields=t.kind==='nmr'?[...new Set(figs.flatMap(f=>sources(t,f)).map(d=>d.field??d.fieldT).filter(Number.isFinite))]:[];
  const novelty=preview&&duplicateTheory(s.m,t,figs,plan.p)?'\nこのままでは投稿できません。'+noveltyHint:'';
  const fieldNote=fields.length>1?'\n磁場が異なります（'+fields.sort((a,b)=>a-b).map(MScience.fieldLabel).join('、')+'）。転移温度の違いも考察しよう。':'';
  const summary=figs.some(f=>f.sweep43&&f.phase);
  const selection='「'+t.title+'」に使う図　'+ids.length+' / 6枚'+(beam||t.kind==='nmr'?'（'+(summary?'まとめ図を含めて':'')+count(t,figs)+'条件）':'');
  let byline='';
  if(preview&&t.kind==='theory'&&TheoryData.topics[t.key]?.initial){
    const credit=MTheory.confirmationFor(s.m,t,figs,plan.p);
    const cited=MTheory.previousAuthors(s.m,{first:true,project:i,figures:figs});
    const names=[...new Set([...(credit?.coauthors||[]),...cited])];
    if(names.length)byline='\n'+(credit?'予言を確かめた実験結果を本文に引用します。':'比較図に実験データを使います。')+'実験協力・共著　'+names.join('、');
  }
  // The scientific claim is tied to its actual runs, not just the theme.
  // Changing panels may move the maximum or switch the observable.
  let reconsider='';
  if(preview&&t.arguments?.length&&t.kind!=='theory'){
    const now=MScience.argument(t,figs);
    if(now?.reason&&!now.verified){
      const before=t.arguments.at(-1).summary?.split('　')[0];
      const conditions=now.result.labels?.join('、');
      const subject=(now.result.peakLabel?'転移温度が最も高いのは'+now.result.peakLabel:now.result.title)+(conditions?'（'+conditions+'）':'');
      reconsider='\n'+(before?'前に検討したのは「'+before+'」。':'')+'今回の図で示すのは「'+subject+'」。'+
        (i===s.m.active?'':'このテーマに切り替え、')+'解析の「結論の裏付けを検討」で、今回の条件を確かめられる。';
    }
  }
  const q=MX.ask(s,'me',(plan.warning?plan.warning+'\n':'')+selection+(preview?'　'+preview.text:'')+'\n'+help+reconsider+fieldNote+novelty+byline,opts,'room','原稿に使う図');
  // Keep the selection made before opening the picker so Back is reversible
  // across pages and even after a save/reload. The current order is the one
  // used for the draft, including comparisons with negative figure ids.
  q.paperPickerVersion=54;q.studyNovelty=true;q.sourceAdvice=true;q.sharedPanelScore=true;q.experimentalNovelty=true;q.bidirectionalNovelty=true;
  if(t.data?.some(d=>d.refineGrid&&d.sample))q.gridAdvice=true;
  if(t.key==='synth')q.crystalAdvice=true;
  if(sweep||pool.some(f=>f.sweep43))q.sweepAdvice=true;
  if(t.key==='current')q.shiftAdvice=true;
  if(t.kind==='theory'){q.thPickerVersion=88;q.theoryByline=true;}
  q.paperLevel=preview?.level;
  q.paperEditing=plan.editing;
  q.paperWeeks=plan.second?1:2;
  if(preview?.levelReason){
    q.paperHeadline=selection+'　'+preview.headline;
    q.paperLevelReason=preview.levelReason;
  }
  q.project=i;
  const config={original,page};
  for(let pos=0;pos<ids.length;pos++)for(const step of [-1,1]){
    if(pos+step<0||pos+step>=ids.length)continue;
    opts.push({id:'paper:move:'+i+':'+pos+':'+step,label:step<0?'前へ':'後へ'});
  }
  opts.push({id:'paper:cancel:'+i,label:'選択をやめて戻る'});
  for(const opt of opts)opt.config=config;
}
function choose(s,id,config={}){
  const [,key,index,k]=id.split(':'),m=s.m,i=Number(index);
  if(key==='schedule')return offerMeeting(s,i,k);
  if(key==='reader')return replyMenu(s,i,k,Number(id.split(':')[4]));
  if(key==='meet')return readerFollowup(s,i,k);
  if(key==='copy')return giveCopy(s,m.papers[i],k,config);
  if(key==='conclusion'||key==='discuss'){
    const p=revision(m,i);
    if(!p)return;
    const extra=followUp(s,p);
    if(!extra||key!==extra.step||p.analysis||cutConflict(m,m.projects[i],p,extra))return;
    if(key==='conclusion'){
      if(!['keep','revise'].includes(k))return;
      p.conclusion=k;
      discuss(s,p,followUp(s,p));
    }else if(k==='0'||k==='1'){
      const r=reviewReasoning(m.projects[i],p,extra.d)[p.conclusion];
      p.discussion=r[1+Number(k)];
      p.claim=r[0];
      log(p,m.w,'補足図 S1 をもとに'+(p.conclusion==='keep'?'結論を維持':'結論を修正'));
      const tail=p.answer?'返答書にも補足図の番号を書き足したね。これで再投稿できるよ。':'返答書にも補足図の番号を入れておこう。';
      MX.say(s,advisor(s,i),(p.conclusion==='keep'?'うん、どの観測からそう言えるかが伝わるね。':'そうやね。今回の測定で言えるところまでに絞ったほうが正確やね。')+tail,'room','補足資料が完成');
    }
  }else if(key==='intro'){
    if(index==='later'){
      MX.say(s,advisor(s,0),'うん、まずは今の研究を進めよう。卒研の図は、測定条件が分かるように整理しておいてね。','room','卒研の論文相談');
    }else{
      m.paperFocus=0;
      MX.say(s,advisor(s,0),index==='draft'?'卒研の図を並べてみて。どの一枚をいちばん見せたい？　そこから書き始めると、序論も書きやすいよ。':dist(s,0)?'卒研のデータを違う方法で解析してみよう。前と同じ結論が言えるかな？':'もう一度条件を変えて確かめたいところはあるかな。卒研のテーマに戻って、検証しよう。','room','卒研の論文相談');
    }
  }else if(key==='done'){
    const t=m.projects[i];
    if(!t||m.stage!=='plan'||m.force||m.done||m.life?.shopping)return;
    const figs=selected(s,i),plan=writingPlan(s,i,figs);
    if(!m.selection[i]||figs.length!==m.selection[i].length||!ready(t,figs))return;
    if(plan.p&&!['draft','rejected'].includes(plan.p.status))return;
    if(followupBlock(m,i,plan.p,figs)||polishBlock(t,plan.p,figs,estimate(s,t,figs,plan.p)))return;
    // Only this confirmation pays for week one, even after reloading a picker.
    const action='paper:'+plan.key+':'+i;
    MX.beginAction(s,action,plan.label,'paper');
    writeDraft(s,i,plan,figs);
  }
  else if(key==='page')pickFigures(s,i,Number(k),config.original);
  else if(key==='cancel'){
    if(Array.isArray(config.original))m.selection[i]=config.original.slice();
    else delete m.selection[i];
  }else if(key==='move'){
    const list=m.selection[i],pos=Number(k),step=Number(id.split(':')[4]),other=pos+step;
    if(Number.isInteger(pos)&&Math.abs(step)===1&&list?.[pos]!=null&&list[other]!=null)
      [list[pos],list[other]]=[list[other],list[pos]];
    pickFigures(s,i,config.page,config.original);
  }
  else if(key==='toggle'){
    const t=m.projects[i],pool=poolFor(t,s),list=m.selection[i],num=Number(k),pos=list.indexOf(num);
    const index=pool.findIndex(f=>figId(t,f)===num);
    if(pos>=0)list.splice(pos,1);
    else if(list.length<6&&index>=0){
      const choice=[...selected(s,i,pool),pool[index]];
      if(!conflict(t,choice)&&panels(t,choice).length===choice.length)list.push(num);
    }
    pickFigures(s,i,Math.floor(index/5),config.original);
  }
}
const analysisMethods={
  t1t:'各温度で求めた 1/T₁ をその温度で割った。1/T₁ と 1/(T₁T) を見分けられるよう、単位も添えた。',
  splitT:'二つのピークを見分けられた温度で、周波数の差を読んだ。一本に見えるときの扱いも書いた。',
  splitH:'同じ温度で測った共鳴線の分裂幅を磁場ごとに並べた。基準周波数で割ると、ナイトシフトの差として比較できる。',
  knightAxis:'周波数のずれを基準周波数で割った。磁場を変えたときの重なりを図で示そう。',
  currentWidth:'ピーク位置と線幅は別々に読んだ。分裂した場合は高周波側のピークの半値全幅を測った。',
  absStrain:'荷重ゼロの磁化を引き、引張と圧縮を応力の絶対値でそろえた。',
  currentShift:'温度と磁場をそろえ、共鳴周波数が電流とともにどう動くかを図にした。発熱の影響を確かめる方法も書いた。',
  chiLoss:'交流磁化率の虚部 χ″ はエネルギーの損失を表す。ピークの位置と、実部から転移を読む基準を区別して書いた。',
  mh:'磁場ごとにゼロ磁場冷却から測った磁化を、共通の温度で補間した。一定温度で磁場を掃引した結果とは区別して書いた。',
  gap:'20 Kのスペクトルをフェルミ準位のまわりで対称化した。フェルミ面に沿って、超伝導ギャップの大きさを角度ごとに示した。',
  edc:'代表の角度を一つ選び、その角度で検出した光電子の強度をエネルギーごとに示した。',
  second:'エネルギー方向に2階微分して、弱いバンドの見え方を調べた。強調された線が元の強度図でも追えるか、一つずつ確かめた。',
  intensity:'光電子の強度を色で示した。どの方向の分散か分かるよう、波数の軸に結晶方位を添えた。',
  fermi:'Γ–X と Γ–M の測定点をもとに、四回対称性を仮定してフェルミ面を補間した。実際に測った範囲を図に明記した。',
  bandBottom:'同じ結晶方位で分散をフィットし、バンドの底がどこにあるかを温度ごとに比べた。'
};
function writingScene(s,t,i,figs,step){
  const story=writing(t,step,s.m.projects,figs);
  const q=MX.say(s,'me',story.text||story,'room',(step<=2?'初稿　前半':'初稿　後半')+'　'+t.title);
  const xrd=figs.find(f=>isXrd(t,f));
  if(xrd&&step===2)q.figure={project:i,index:t.figs.indexOf(xrd)};
  const nmr=t.kind==='nmr'&&step===2&&figs.find(f=>!isComparison(f)&&(f.derived||f.phaseSources));
  if(nmr){
    q.figure={project:i,index:t.figs.indexOf(nmr)};
    q.text=({knight:'ピークのずれを何と比べたか、基準周波数を明記した。',
      linewidth:'ピークの半分の高さで、どこからどこまでを線幅としたのか、図に説明を添えた。',
      slope:'微分したときにノイズが目立つ。元の信号からどう傾きを出したかも書いておこう。',
      t1fit:'フィットに使った式と、どの時間まで測ったかを書き添えた。',
      t1rate:'各温度で回復曲線をどう当てはめて、緩和率を求めたかを書いた。'
    })[nmr.derived]||'相図の点を一つずつたどって、どの変化を転移の目印にしたかを書き添えた。';
  }
  if(step===2&&!xrd){
    const result=figs.find(f=>f.beam44&&f.derived==='gap')||figs.find(f=>f.beam44&&f.derived==='fermi')||
      figs.find(f=>!isComparison(f)&&analysisMethods[observable(f)]);
    if(result){
      q.figure={project:i,index:t.figs.indexOf(result)};
      if(observable(result)==='splitH'&&result.unresolved?.length){
        const resolved=result.points?.some(([,y])=>Number.isFinite(y));
        const temp=t.data[result.data]?.temperature;
        q.text=(Number.isFinite(temp)?temp+' Kでは':'')+(resolved?
          '二本に分けて読めた磁場だけ分裂幅を示し、残りは未分離と記した。':
          '測定したすべての磁場で共鳴線は未分離だった。分裂幅は数値で示さず、線幅と分解能について書いた。');
      }else q.text=result.beam44&&result.derived==='fermi'?
        '同じ温度で測った3方位のデータをそろえた。フェルミ準位付近で集めた角度ごとの強度を、どう一枚のマップにしたかを書いた。':
        analysisMethods[observable(result)];
    }
  }
  if(story.comparison)q.comparison={project:i,...story.comparison};
}
function writeDraft(s,i,plan,figs){
  const m=s.m,t=m.projects[i],p=plan.p||newPaper(s,i),who=advisor(s,i);
  const first=!plan.editing,final=plan.second;
  work(s,6);
  if(!final)MX.gain(s,'read',1);
  if(first){
    // Retain every research-specific scene, pairing two sections per week.
    if(!final){writingScene(s,t,i,figs,1);writingScene(s,t,i,figs,2);}
    else if(p.progress<3)writingScene(s,t,i,figs,3);
    p.progress=final?4:2;
  }else if(!final){
    p.revising=true;
    MX.say(s,'me','図と本文を読み比べて、説明の足りないところに印をつけた。次は考察と要旨を直そう。','room','推敲　前半');
  }else{
    delete p.revising;
    p.edits=Math.min(2,(p.edits||0)+1);
  }
  if(final){
    MX.gain(s,'analysis',2);
    p.panelRules=22;p.sharedPanelScore=true;
    const assessment=MScience.paperAssessment(s,t,p.edits,figs,p);
    const previous=first?0:p.lv;
    p.lv=assessment.level;p.levelReason=assessment.levelReason;
    p.figures=figs.map(({title,lv,data,key,phase,sourceIds,ylabel,mode,measured,derived,resistanceDerivative,tcCriterion,phaseSources,conditionCount,overlay,sourceIndices,sourceFigures,dataIndices,archiveIndices,temp,comparisonCategory,sweep43,sweepKind,beam44,temperature,material44})=>({
      title,lv,data,key,phase,sourceIds,ylabel,mode,measured,derived,comparisonCategory,
      ...(resistanceDerivative?{resistanceDerivative:true}:{}),...(tcCriterion?{tcCriterion}:{}),
      ...(sweep43?{sweep43,sweepKind}:{}),...(beam44?{beam44,temperature,material44}:{}),
      ...(dataIndices?{dataIndices:[...dataIndices]}:phaseSources?
        {dataIndices:experimentRows(t,{phaseSources}).map(d=>t.data.indexOf(d))}:{}),
      ...((phase||phaseSources)&&t.key==='continue'?{archiveIndices:archiveRows(s.m,t,{phase,phaseSources,archiveIndices}).map(d=>s.m.projects[0].data.indexOf(d))}:{}),
      ...(sourceIndices?{overlay,sourceIndices:[...sourceIndices],sourceFigures:sourceFigures?.slice(),temp}:{}),
      ...(phaseSources?{conditionCount:phaseCount({key,phaseSources})}:conditionCount?{conditionCount}:{})
    }));
    for(const [j,f] of figs.entries()){
      if(f.phase)p.figures[j].phaseEdition=phaseEdition(t,f,s);
      else if(f.derived==='mh')p.figures[j].mhEdition=MMagnetic.edition(t,f);
      else freezeResistance(s,t,f,p.figures[j]);
    }
    freezePairs(s,t,p);
    if(t.kind==='theory'){
      MTheory.signDraft(m,p);
      for(const f of p.figures){
        const note=t.overlays[f.overlay]?.inquiry;
        if(note)f.inquiry={...note};
      }
      if(p.figures.some(f=>f.inquiry))MX.say(s,'me','実験と合わなかった点も図に残し、共同研究先と考えた検証方法を考察に書き込んだ。','room','比較図の考察');
    }
    const proof=p.lv===20?MScience.argument(t,figs):null;
    p.finding=proof?.result||observation(t,figs);
    if(proof?.verified)p.supportNote='「'+t.data[proof.support].title+'」で'+proof.reason+'を確認。';
    else if(p.lv===20)p.supportNote=t.kind==='theory'?'掲載図から理論の検証と一貫性を確認。':'掲載図から測定の裏付けと一貫性を確認。';
    else delete p.supportNote;
    t.edits=p.edits;
    log(p,m.w,(first?'初稿完成':'原稿を推敲')+'　Lv.'+p.lv);
    const line=MX.say(s,who,(first?'初稿、最後まで書けたね。お疲れさま。':p.edits===1?'最初に結論を持ってきたら、要旨がぐっと読みやすくなったね。':'図だけ追っても話が通るようになったね。')+(p.lv<4?'先行研究の図と並べてみて。違いを自分の言葉で説明できたら、もう一度原稿を直してみようか。':s.stats.read<readingFor(journals[0])?'投稿する前に、引用した論文をもう少し読み込んでおこうか。':'どんな人に読んでほしい？　投稿先を一緒に考えようか。'),'room',first?'初稿完成':'原稿を更新');
    line.paperLevelReason=p.levelReason;
    line.changes=[G.levelChange('paper','論文原稿',previous,p.lv)];
    if(first&&t.kind==='arpes')MBeam.afterDraft(s,p);
  }
}
function doAction(s,id){
  const [,key,index,k]=id.split(':'),m=s.m,i=Number(index),t=m.projects[i];
  if(key==='schedule')return offerMeeting(s,i);
  if(key==='reader')return replyMenu(s,i);
  if(!t)return;
  if(key==='focus'){
    const previous=editorIndex(m);
    if(m.doc&&previous!=null&&i!==previous)m.previousPaperFocus=previous;
    m.paperFocus=i;
    return;
  }
  if(key==='switchReview'){
    const a=m.papers[Number(k)];
    if(a?.first&&a.project===i&&['major','minor'].includes(a.status))t.reviewFocus=Number(k);
    return;
  }
  if(key==='switchDraft'){
    const a=otherDraft(m,i);
    if(a){
      if(m.selection[i])manuscript(m,i).savedSelection=m.selection[i];
      t.editOriginal=m.papers[t.priorManuscript]===a;
      restoreSelection(m,i);
    }
    return;
  }
  if(key==='prepare'&&m.active===i){
    const pair=pendingPair(t,previewFigures(s,i));
    if(pair){t.pick=pair.next;t.paperPair=pair.indices;}
    return;
  }
  if(key==='write'||key==='polish'){
    const figs=selected(s,i),plan=writingPlan(s,i,figs);
    if(plan.key!==key||plan.p&&!['draft','rejected'].includes(plan.p.status))return;
    if(!plan.resume&&!ready(t,figs)&&!ready(t,recommended(t,s)))return;
    if(followupBlock(m,i,plan.p,plan.resume?figs:poolFor(t,s)))return;
    if(plan.resume)writeDraft(s,i,plan,figs);
    else pickFigures(s,i);
    return;
  }
  const p=key==='submit'?lead(s,i):revision(m,i);
  if(!p)return;
  const who=advisor(s,i);
  if(key==='submit'){
    const j=journals[Number(k)];
    if(!j||!['draft','rejected'].includes(p.status)||p.progress!==4||submissionBlock(s,p,j,duplicateDraft(t,p)))return;
    work(s,4);
    delete p.revising;
    queueFirst(s,p,j,m.w);
    // A master's draft may be sent after promotion. Leave a slot for new
    // doctoral work if this first submission only used earlier results.
    if(t.doctoralContinuation&&t.priorManuscript==null&&!doctoralEvidence(m,p))
      t.priorManuscript=m.papers.indexOf(p);
    if(t.priorManuscript!=null){delete t.editOriginal;restoreSelection(m,i);}
    delete m.paperFocus;
    delete m.previousPaperFocus;
    announceLevel(MX.say(s,'me','「'+p.title+'」の受付メールが来た。'+(p.blocked.length?'今度はどうかな。原稿番号も新しくなった。':j[1]>=10?'まずは編集部が目を通すんだ。査読に回るといいな。':'原稿番号が付いてる。送信ボタンを押すとき、ちょっと手が震えた。'),'room',p.journal+'　投稿完了'),p);
    if(m.doc)MX.achieve(s,'doctor-submission');
    else MX.achieve(s,'master-submission');
    return;
  }
  if(!['major','minor'].includes(p.status))return;
  p.reviewTarget=requestedTarget(t,p);
  const extra=followUp(s,p);
  const conflictCut=cutConflict(m,t,p,extra);
  if(key==='replaceCut'){
    if(conflictCut||noIndependentCut(m,t,p))changeSupplement(s,p,conflictCut&&p.status==='major'&&otherMaps(t,p,t.data,m)[0]);
    return;
  }
  if(conflictCut)return;
  if(key==='useData'){
    const n=Number(k);
    if(id!=='paper:useData:'+i+':'+n+':'+m.papers.indexOf(p)||!usableData(s,p).includes(n))return;
    const d=t.data[n];
    recordSupplement(p,t,[d]);
    log(p,m.w,'測定'+(n+1)+'を査読対応のデータに選択');
    const next=followUp(s,p);
    MX.say(s,'prof','測定'+(n+1)+'「'+d.title+'」なら査読者の求める条件に合っているね。'+
      (next?.fit?'回復曲線から緩和率の温度依存性を描こう。':next?.f?'この図を原稿と比べよう。':'このデータを解析して、原稿と比べよう。'),
      'room','査読対応のデータを選択');
    return;
  }
  if(key==='reuse'&&p.status==='major'){
    const d=unusedMap(t,p,m);
    if(!d)return;
    p.reusedBeam=t.data.indexOf(d);
    recordSupplement(p,t,[d]);orderBeam(s);
    log(p,m.w,'未掲載の別条件データを補足図に選択');
    MX.say(s,'prof','前のビームタイムで測った「'+d.title+'」なら条件が違うね。'+(d.analyzed?'この図を原稿と比べよう。':'分散を描いて原稿と比べよう。'),'room','別条件のデータ');
  }else if(key==='request'&&p.experiment&&!p.arrives&&dist(s,i)){
    work(s,4);p.arrives=m.w+requestWeeks;log(p,m.w,'追加実験を依頼');
    MX.say(s,who,'前の測定条件も書いてくれて助かったよ。こっちで測っておくね。8週間ほどでデータを送れそうやから、その間に前のデータを見直しておいて。','room','卒研の研究室に追加実験を依頼');
  }else if(key==='measure'&&localMeasurement(s,p)){
    if(p.kind==='nmr'&&!p.accumulating){
      // Freeze defaults as well: a measurement on another week must not
      // shift the current polarity or field halfway through accumulation.
      p.reviewTarget=reviewRun(m,p).config;
      p.accumulating=true;p.nmrStart=m.w;MX.gain(s,'exp',2);MX.gain(s,'energy',m.doc&&MLife.has(s,'logger')?-3:-6);
      const aim=p.reviewTarget?.sweep43?'条件をそろえて、スペクトルを高精度で取り直そう。':p.reviewTarget?.mode==='t1'?'待ち時間を変えながら、各温度で回復曲線を取り直そう。':
        repeatedGrid(t,p.figures,p.reviewTarget)?repeatSpectrum:'共鳴線の形をもう少し細かく見たい。周波数の刻みを小さくして、積算を始めた。';
      MX.say(s,'me',aim+' 続きは来週だ。','lab','査読対応の追加測定');
      return;
    }
    const extra=MScience.supplement(s,t,requestedTarget(t,p));
    recordSupplement(p,t,[extra]);MX.gain(s,'exp',4);MX.gain(s,'energy',m.doc&&MLife.has(s,'logger')?-5:-8);
    log(p,m.w,'追加実験が完了');
    MX.say(s,'me',extra.sweepKind==='piezo'?'引張と圧縮で、磁化を測り直した。前の測定と比べよう。':
      extra.noTransition&&t.key!=='pressure'&&['ac','resist'].includes(p.kind)?'同じ磁場で測り直した。最低温度までの変化を前の図と比べよう。':t.key==='pressure'?'別の試料でも圧力と磁場をそろえて測れた。最低温度まで、抵抗の変化を比べよう。':
      p.kind==='resist'?'別の試料も、最初と同じ条件で測れた。転移の位置と幅をそれぞれ比べてみよう。':
      extra.mode==='t1'?'積算が終わった。まず回復曲線をフィットして、その結果から 1/T₁ の温度依存性を描こう。':
      repeatedGrid(t,p.figures,extra)?(p.kind==='ac'?repeatAc:repeatSpectrumDone):
      p.kind==='ac'?'温度刻みを細かくして、反磁性の立ち上がりを追えた。前のデータと重ねてみよう。':'積算が終わった。細かく測ったスペクトルを前の図に重ねて、ピークの位置と幅を見直そう。','lab','追加実験').measurements=MScience.measurementRef(s,t,extra);
  }else if(key==='plot'&&extra?.step==='plot'){
    if(extra.fit){
      // The active project and the notebook's chosen trace may both have
      // changed since the first half of the review experiment.
      const f=MSpectra.rateFromFit(extra.d,extra.data,extra.fit);
      if(!f){
        MX.say(s,'me','回復曲線のフィット結果を確認しよう。緩和時間を読み取れない温度がある。','room','記録を見直す');
        return;
      }
      if(!MScience.gradeFigure(s,t,f,MScience.grade(s,t,extra.d)))return;
      t.figs.push(f);
      t.verified=nmrEvidence(t,t.figs).verified;
      MScience.result(s,t,f);
      return;
    }
    const pick=t.pick;
    // Some old saves marked a trace as analyzed without retaining its chart.
    // Only this exact trace is eligible for redrawing.
    if(extra.d.analyzed)extra.d.analyzed=false;
    MScience.analyze(s,t,extra.d);
    if(pick!==extra.data&&t.data[pick]&&!t.data[pick].analyzed)t.pick=pick;
  }else if(key==='analyze'&&p.analysis){
    p.analysis=false;work(s,6);MX.gain(s,'analysis',3);log(p,m.w,'追加解析が完了');
    MX.say(s,'me',p.reviewTarget?.sweepKind==='piezo'?'応力のゼロ点を少しずらして磁化の増加分を読み直した。どこまで変わるか表にしておこう。':
      p.reviewTarget?.noTransition&&t.key!=='pressure'&&['ac','resist'].includes(p.kind)?'低温の信号がどれくらいばらつくか見積もった。測定下限と一緒に原稿に書こう。':t.key==='pressure'?'各圧力で、どこまで冷やしたかを表にした。抵抗が下がったかどうかも、同じ基準でもう一度確かめた。':
      ({arpes:'背景を変えても追えるピークと、位置が定まらないピークを分けた。分散の図に誤差を示そう。',ac:'背景信号を引く前後で、反磁性が現れる温度を読み比べた。差を本文に書き添えよう。',nmr:'フィットする範囲を少しずつ変えて、値がどれくらい動くか見積もった。この幅も返答に書こう。',resist:p.verified?'全試料で判定の基準をそろえた。試料ごとの差が誤差より大きいか、表にすると読み取りやすい。':'判定基準を変えて転移温度を読み直した。基準によって変わる幅も書き添えよう。'})[p.kind]||'解析手順を変えて得た結果の違いを、本文に書き足した。','room','追加解析');
  }else if(extra&&(extra.step!=='done'||key==='repeat')){
    const pair=key==='repeat'&&repeatPanel(s,t,p,extra);
    if(key!=='compare'&&!pair||p.analysis||!extra.f)return;
    if(extra.step==='compare'||pair){
      const {data,index:figIndex,f}=extra;
      p.supplementFigures=[{project:i,index:figIndex,data,title:f.title,lv:f.lv,...pair,...(f.derived?{derived:f.derived}:{}),...(f.resistanceDerivative?{resistanceDerivative:true}:{})}];
      if(!pair)freezeResistance(s,t,f,p.supplementFigures[0]);
      p.verified=manuscriptEvidence(t,p);
      p.singleFollowup=false;
      delete p.conclusion;delete p.discussion;delete p.claim;
      work(s,5);MX.gain(s,'analysis',2);
      log(p,m.w,(pair?'図'+(pair.sourceFigures[0]+1)+'と':'')+'図'+(figIndex+1)+'を補足図 S1 として原稿に追加');
    }
    discuss(s,p,followUp(s,p));
  }else if(key==='compare'&&p.singleFollowup&&!p.analysis&&!p.experiment){
    p.singleFollowup=false;p.analysisTable=true;work(s,5);MX.gain(s,'analysis',2);
    MX.say(s,'me','「'+analysisTopic(s,p)+'」の表ができた。どれくらいの違いが出るか、これなら査読者にも伝わりそうだ。','room','補足資料が完成');
  }else if(!p.analysis&&!p.experiment&&!p.singleFollowup){
    if(key==='answer'&&!p.answer){
      const major=p.status==='major';
      p.answer=true;work(s,5);MX.gain(s,'read',major?4:2);
      if(major)MX.gain(s,'study',2);
      const response=extra?'補足図 S1 と、そこから何が言えるかを書いた段落に印をつけたね。これで査読者も変更箇所をたどれるよ。':'査読者の疑問にまず答えて、それから直したページと行番号。これなら変更箇所をすぐ探せるね。';
      MX.say(s,who,(major?'前の論文と測定条件がどう違うか、よく読み込んだね。':'')+response+'修正版を送ろうか。','room','返答書が完成');
    }else if(key==='direct'){
      const reason=directReply(s,p,extra);
      if(!reason)return;
      work(s,8);MX.gain(s,'read',2);p.answer=true;
      log(p,m.w,'補足資料に沿って返答書を作成');
      resubmit(s,p);
      MX.say(s,'me',reason+'　これなら、どこを見てそう考えたか伝わると思う。返答書と修正版を一緒に送った。','room',p.journal+'　再投稿');
    }else if((key==='resubmit'&&p.answer)||(key==='quick'&&!p.answer&&p.status==='minor'&&boosted(s)&&MLife.use(s,'reply'))){
      resubmit(s,p);work(s,4);
      if(key==='quick')MX.gain(s,'read',2);
      MX.say(s,'me',(key==='quick'?'実例集を参考に、コメントの下に一つずつ回答を添えた。':'')+'修正原稿と返答書を送信。送った直後にもう一度添付ファイルを開いてしまった。……うん、ちゃんと最新版だ。','room',p.journal+'　再投稿');
    }
  }
}
// Read the stored draft (including the pre-polish edition), never a proposed
// selection. Reuse journal checks and degree rules without committing edits.
function doctoralDesk(s){
  const m=s.m,current=editorIndex(m),requirements=DDegree.candidates(s);
  const drafts=m.papers.filter(p=>p.first&&['draft','rejected'].includes(p.status));
  const evidence=new Set(drafts.filter(p=>doctoralEvidence(m,p)));
  const ready=new Set(drafts.filter(p=>p.progress===4&&issuePlan(s,p).journal));
  const describe=p=>!p?'未着手':[stageLabel(p),evidence.has(p)?'博士の新規成果を含む':
    p.progress===4?'博士の新規成果なし':'',ready.has(p)?'投稿可能':''].filter(Boolean).join('　');
  const active=manuscript(m,current);
  return {requirements,current,title:active?.title||m.projects[current]?.title,status:describe(active),
    previous:m.previousPaperFocus,publicationNote:DDegree.publicationNote(s,true),
    fresh:[...ready].filter(p=>evidence.has(p)).length,
    label(id){
      const [,key,i]=id.split(':');
      const p=key==='switchDraft'?otherDraft(m,+i):manuscript(m,+i);
      return p?describe(p):'';
    }};
}
function stageLabel(p,detail=false){
  if(p.status!=='draft'||!p.first)return p.revising?'推敲中　あと1週':labels[p.status]||p.status;
  if(p.revising)return '推敲中・未投稿'+(detail?'　あと1週':'');
  if(p.progress===4)return '原稿完成・未投稿';
  return detail?'初稿　あと'+(p.progress?1:2)+'週':'初稿執筆中';
}
function summary(s){
  const ended=MX.finished(s);
  if(ended&&!s.m.papers.length)return [['論文の記録','原稿・投稿の記録はありません。']];
  if(!s.m.papers.length)return [['論文・投稿予定','同じテーマの図を3〜6枚選ぼう。初稿は2週。書き上げたら「投稿先を選ぶ」で雑誌を確認できる。推敲には2週かかる。']];
  return s.m.papers.map(p=>{
    const extra=ended?null:followUp(s,p);
    const stage=ended&&p.revising?'推敲途中・未投稿':stageLabel(p,!ended);
    const lines=[stage+(p.journal?'　'+p.journal:'')+(p.lv?'　Lv.'+p.lv:'')];
    const reason=levelReason(p);
    // Older editions did not store contributors for reused measurements.
    // Credit the plotted source without changing a submitted record.
    const prior=s.m.lab==='theory'?MTheory.previousAuthors(s.m,p):[];
    const names=[...new Set([...(p.coauthors||[]),...prior])];
    if(names.length)lines.push('実験協力・共著　'+names.join('、'));
    if(reason)lines.push('Lv.の内訳　'+reason);
    if(!ended&&p.status==='review')lines.push('査読の返事は投稿から4〜12週後が目安。'+(!p.round&&!(p.guaranteedFirst??s.flags?.superEasy)&&journal(p.journal)?.[1]>=10?'査読に進まないときは、編集部から早めに連絡が来ることもある。':''));
    if(['major','minor'].includes(p.status))lines.push(p.first?p.comment:'筆頭著者が修正中です。');
    if(ended&&s.m.doc&&p.first){
      if(doctoralSubmission(s.m,p))lines.push('博士課程の新規成果を含む投稿。');
      if(doctoralPublication(s.m,p))lines.push(MX.date(p.published??p.online)+' 掲載。');
    }else if(s.m.doc&&p.first){
      const project=s.m.projects[p.project],theory=project?.kind==='theory';
      const contribution=theory?'博士で得た新しい計算結果や実験との比較':'博士課程で測定した成果';
      if(doctoralSubmission(s.m,p))lines.push(contribution+'を投稿済み。博論に必要な投稿条件を満たしている。');
      else if(p.figures?.length){
        const supplement=supplementNotice(s,project,p,extra);
        const fresh=doctoralEvidence(s.m,p);
        if(supplement)lines.push(supplement);
        else if(!fresh&&hasDoctoralMeasurement(s.m,p)){
          if(hasPriorPaper(s.m,p.project)){
            lines.push('博士課程で測定した図を含む。前報と同じ条件で精度も上がっていないため、単独では博士の新規成果に数えない。'+
              (activePaper(p)?'':experimentHint(s.m,p.project)));
          }else lines.push('博士課程での測定を含むが、博士の新規成果には数えない。');
        }else if(duplicateResults(s.m,project,p.figures,p))lines.push(activePaper(p)?
          '前の論文と同じ結果だけのため、博士の新規成果には数えない。別の研究テーマで新しい成果を投稿しよう。':theory?noveltyHint:reuseHint);
        else if(!fresh)lines.push(theory?
          '博士で得た新しい計算結果や追試を含む比較図は入っていない。':s.m.lab==='theory'&&project?.origin==='b4'?'卒研の図だけでは、博士課程の新しい研究成果には数えられない。':'博士進学後に測定したデータの図は含まれていない。');
        else if(p.status==='rejected')lines.push(contribution+'を含む。別誌に投稿すれば博論の投稿条件を満たせる。');
        else if(p.status==='draft')lines.push((theory?contribution:'博士課程で測定した結果')+'を含む。投稿すれば博論の投稿条件を満たせる。');
      }
      if(doctoralPublication(s.m,p))lines.push(MX.date(p.published??p.online)+' 掲載。'+DDegree.publicationNote(s,true));
      else if(pendingPublication(s.m,p))lines.push(DDegree.publicationNote(s,false));
      else if(p.status==='published'&&(p.published??p.online)<MX.at(3,4,1))lines.push('博士進学前の掲載のため、公表論文の対象外。');
    }
    if(p.arrives)lines.push(ended?'追加データ　依頼済み':'追加データ　'+requestTiming(s.m,p.arrives));
    if(p.status==='accepted')lines.push('掲載予定　'+date(p.online,s.m));
    if(p.blocked?.length)lines.push('掲載見送り　'+p.blocked.join('・')+(!ended&&p.status==='rejected'?'。ほかの投稿先を検討しよう。':''));
    if(p.revisionData?.length)lines.push('査読対応で追加したデータ　'+p.revisionData.map(v=>v.title).join(' ／ '));
    if(p.figures?.length)lines.push('原稿の図　'+p.figures.map(f=>f.title+' Lv.'+f.lv).join(' ／ '));
    if(p.finding){
      // Both standalone messages include the unplotted settings. Print
      // their common note once here, also for previously saved drafts.
      const {text,detail}=p.finding;
      const tail=detail?.match(/残りの[^。]+。$/)?.[0];
      const lead=tail&&text.endsWith(tail)?text.slice(0,-tail.length):text;
      lines.push('本文で示した結果　'+lead+(detail?'　'+detail:''));
    }
    if(extra?.step==='plot')lines.push('補足図の準備　「'+extra.d.title+'」'+(extra.fit?'のフィット結果から 1/T₁ の温度依存性を描こう。':'を解析しよう。'));
    if(extra?.step==='compare')lines.push('補足図の準備　図'+(extra.index+1)+'「'+extra.f.title+'」を原稿に添えよう。');
    for(const [i,f] of (p.supplementFigures||[]).entries())lines.push('補足図 S'+(i+1)+'　図'+(f.index+1)+'「'+f.title+'」 Lv.'+f.lv);
    if(p.conclusion)lines.push((p.conclusion==='keep'?'元の結論を維持':'結論を修正')+(p.claim?'　'+p.claim+'。':''));
    if(p.supportNote)lines.push('結論の裏付け　'+p.supportNote);
    if(p.readerQuestion)lines.push('読者からの問い合わせ　'+p.readerQuestion);
    if(canReply(p))lines.push(ended?'未返信のまま終了。':'未返信　「論文」から返事を書けます。');
    if(p.readerReply){
      const r=p.readerReply;
      lines.push((r.intent==='joint'?'打ち合わせの日程　':'返信した条件　')+r.conditions+(r.figure?'　添付図　'+r.figure:''));
      if(r.research)lines.push('研究内容の補足　'+r.research);
      if(awaitingDate(r))lines.push(ended?'共同研究の打ち合わせ　日程未定のまま終了':'共同研究の打ち合わせ　調整中');
      if(r.intent==='joint'&&r.meetingWeek)lines.push('共同研究の打ち合わせ　'+(r.held?'実施済み':ended?'未実施':'予定'));
    }
    if(p.discussion)lines.push('考察　'+p.discussion);
    for(const f of p.figures||[])if(f.inquiry)lines.push('比較図の考察　'+f.inquiry.spot+'（'+f.inquiry.lens+'）　'+f.inquiry.plan+(f.inquiry.result?'　検証結果　'+f.inquiry.result:''));
    lines.push(...p.history);
    return [(p.first?'筆頭':'共著')+'　'+p.title,lines.join('\n'),p.status==='published'&&p.editorsChoice?'editorsChoice':''];
  });
}
globalThis.MPaper={returningAuthor,doctoralDesk,b4Edition,repeatKind,sourceWeeks,hasPriorPaper,secondManuscript,followupBlock,precisionNote,reviewRun,reviewWork,helped,copyMenu,giveCopy,offerCopy,mutableEdition,savedPhase,phaseEdition,requestTiming,throughDeadline,issuePlan,issueTiming,revisionAction,existingTheoryKeys,manuscript,revision,figureAverage,sourceText,figureAdvice,paperBonuses,levelReason,decision,reviewScene,overlayRef,pendingPair,readingFor,predictionOptions,estimate,restore,observable,visibleIndices,panels,ready,conflict,poolFor,recommended,selected,previewFigures,doctoralEvidence,doctoralSubmission,doctoralPublication,pendingPublication,sources,independent,verifies,nmrEvidence,init,week,actions,measurementPlan,reviewSettings,beamReviews,doAction,choose,stageLabel,summary,beamReportNumber,collab,rollFirst,b4Notice,b4Result,beamRepeat,journals,rates,editorsChance,selectEditorsChoice,readerQuestion,readerEncounter};
})();

