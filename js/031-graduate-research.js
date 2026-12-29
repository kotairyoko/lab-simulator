
// Graduate research. Each project keeps its own samples, figures and talk materials.
// All numerical curves are simulated teaching examples, separate from the archived B4 notebook.
(function(){
  'use strict';
  const topics = {
    splitting:['共鳴線の分裂を追うNMR','nmr',3,1,'磁場の強さを変えて、二本の共鳴線が離れていくのか確かめる。'],
    fieldpeak:['磁場で変わる超伝導相','resist',3,1,'磁場を少しずつ増やし、抵抗の落ちる温度を相図にまとめる。'],
    bandshift:['温度で動く電子バンド','arpes',3,2,'同じ方向を20 Kと77 Kで測り、スペクトルを比べる。'],
    anisotropy:['結晶方位と電子の分散','arpes',3,2,'温度をそろえ、結晶の向きによる分散の違いを調べる。'],
    pressure:['高圧下で探す超伝導の相図','resist',4,2,'圧力を変えて、転移温度がどう変わるのかを調べる。'],
    ac:['交流磁化率で調べる超伝導転移','ac',1,0,'卒研と同じ物質。磁場に対する応答を調べる。'],
    nmr:['超伝導体のNMR測定','nmr',2,0,'スペクトルと緩和時間から電子の状態を探る。'],
    newnmr:['新物質のNMRと低温相','nmr',3,1,'未知の共鳴線を探し、低温の異常を調べる。'],
    current:['電流印加NMRの開発','nmr',4,2,'回路を組み、測定のタイミングと発熱の影響を確かめる。'],
    metal:['超伝導体の抵抗と磁化','resist',1,0,'手元の試料で、抵抗ゼロと反磁性の対応を調べる。'],
    magnet:['磁性体の磁化と電気抵抗','resist',2,0,'磁化のピークと抵抗の傾きが変わる温度を比べる。'],
    synth:['新物質合成','resist',3,1,'合成とX線回折を繰り返し、できた結晶を測る。'],
    piezo:['ピエゾ歪み装置の開発','resist',4,2,'結晶を伸縮させながら磁化の変化を調べる。'],
    beam:['光電子分光で追う電子の分散','arpes',2,2,'結晶を割ってきれいな面を出す「へき開」を練習し、大型施設へ。']
  };
  // Only the introductory conversation calls the crystal the student's B4 sample.
  const firstMeeting=m=>m.lab==='home'&&!m.doc&&m.w===1;
  const firstNmrLabel='卒研試料のNMR';
  // The B4 NMR sample was antiferromagnetic. Only the first study of
  // each superconducting probe can reuse the B4 transport sample.
  const reusesSample=(m,key,project)=>m.projects[0]?.kind==='resist'&&m.projects.find(p=>p.key===key)===project;
  const acDescription='別の試料で、超伝導体が磁場を遮り始める温度を調べる。';
  const acOpening='今回は超伝導体の試料を新しく用意したよ。';
  const acOriginal='卒研の試料、まだ取ってあるよ。';
  const topicQuestion=m=>m.lab==='macro'?'手元の結晶ですぐ測るのも、自分で結晶を育てるところから始めるのもありやね。どれが気になる？':
    m.projects[0]?.kind==='nmr'?'別の物質でNMRを続ける？　それとも、新しい測定に挑戦してみる？':
    '同じ物質を別の方法で見る？　それとも物質を変えてみる？';
  const labOptions = s=>s.m.doc?({home:['splitting','pressure','current','newnmr','ac'],macro:['fieldpeak','piezo','synth','magnet','metal'],beam:['beam']}[s.m.lab]):
    s.m.lab==='beam'?['beam']:s.m.lab==='macro'?['metal','magnet','synth','piezo']:
    [...(s.m.projects[0].kind==='nmr'?['ac','newnmr','current']:['ac','nmr','newnmr','current']),...(s.flags?.special?['pressure']:[])];
  const current=s=>s.m.projects[s.m.active];
  const clamp=(lo,x,hi)=>Math.min(hi,Math.max(lo,x));
  const num=(v,n=4)=>Number(v.toFixed(n));
  const weakField=.001; // Store tesla, display the weak ZFC field in mT.
  const crystalField=mode=>mode==='mag'?weakField:0;
  const fieldLabel=b=>b===weakField?'1 mT':b+' T';
  const pressures=[0,.5,1,1.5,2],sweepTemps=[2,4,6,8],strains=[-.4,-.2,0,.2,.4]; // strains for a legacy review only
  const sweep=p=>['splitting','current','piezo'].includes(p.key);
  const thermal=p=>!sweep(p)&&p.key!=='synth'&&['resist','ac'].includes(p.kind);
  const dualProbe=p=>['metal','magnet','synth'].includes(p.key);
  const hasSamples=p=>!sweep(p)&&p.key!=='pressure'&&['resist','ac'].includes(p.kind);
  function fieldOptions(p,mode){
    if(sweep(p)||p.key==='pressure')return [];
    if(p.kind==='nmr')return MSpectra.material(p)==='s'?[.1,.5,2]:MSpectra.material(p)==='d'?[.1,5,10]:[1,3,5];
    if(p.key==='synth')return [crystalField(mode)];
    if(p.key==='magnet')return [mode==='mag'?.1:0,1,3,5];
    return [mode==='mag'?.01:0,.5,1,2];
  }
  const magAxis='規格化 M/H（ZFC）';
  const fiftyKelvin=p=>p?.key==='synth'&&p.synthesisTc===50;
  const cap=(s,p=s.m?.projects?.[s.m.active])=>Research.paperLimit(s.stats,{evidence:true,consistency:true},fiftyKelvin(p)).max;
  // A batch can be kept for next year, but diffraction needs a separate action.
  const lastBatch=m=>m.w===MX.limit(m);
  const handingOff=m=>m.doc&&(m.doc.degree?.passed||m.y>=7);
  function next(s){
    if(current(s)?.kind==='theory')return MTheory.hint(s,current(s))[2];
    if(s.m.lab==='beam'&&!MEvents.beamAhead(s))return '施設実験は終了。手元の測定記録を整理し、解析と引き継ぎを進めよう。';
    const p=current(s);
    if(p.key==='synth'&&!p.crystal&&lastBatch(s.m)){
      if(p.batch)return s.m.done?'合成条件を記録した。結晶の相はX線回折での確認が必要だ。':'手元の結晶をX線回折で確認しよう。';
      if(!s.m.done)return '今週合成するなら、条件を記録して次年度に引き継ごう。';
    }
    if(p.data.some(d=>!d.analyzed))return '手元の測定データを解析してみよう。';
    return p.figs.length<3?comparisonPlan(p):'比較の根拠を示す図をそろえ、結論と対応しているか確かめよう。';
  }
  // Link every reason in a high-level manuscript to the author's figure
  // selection. Raw measurements, a past project and old review reports do
  // not change a submitted paper.
  function argument(p,figs,preferredKey){
    if(p.kind==='theory')return null;
    if(!globalThis.MDiscovery?.claim||!globalThis.MPaper?.sources||!p.data?.length)return null;
    const indices=MPaper.visibleIndices(p,figs);
    const a=MDiscovery.claim(p,indices,preferredKey)||(!preferredKey&&MDiscovery.thermal(p,figs,true));
    if(!a)return null;
    if(!a.reason&&p.key==='synth'&&a.result.axis==='mode'&&a.result.indices.every(i=>p.data[i].crystal44&&p.data[i].sample==='A')){
      const support=figs.flatMap(f=>MPaper.sources(p,f)).find(d=>d.mode==='xrd'&&d.phaseOK);
      if(support){
        a.support=p.data.indexOf(support);a.key+='/xrd'+a.support;a.reason='合成した結晶の相を示す回折図';
      }
    }
    const recorded=p.arguments?.find(x=>x.key===a.key);
    const matched=!a.result.panels&&p.checked&&a.result.indices.every(i=>p.checkData?.includes(i));
    return {...a,verified:!!a.reason&&!!(recorded||matched)};
  }
  const comparisonPlan=p=>p.kind==='arpes'&&p.material44?'温度をそろえた別方位か、同じ方位の20 Kと77 Kの分散を並べよう。':({
    current:'電流を正負に振り、ピークの位置がどう変わるか比べよう。',
    pressure:'同じ試料、同じ磁場で圧力だけを変えた図を並べよう。',
    piezo:'圧縮と引っ張りで、磁化の増え方を比べよう。',
    metal:'同じ試料に同じ磁場をかけて、抵抗と磁化がそれぞれ半分まで変化する温度を比べよう。0.5 Tなら両方を測れるよ。',
    magnet:'同じ試料、同じ磁場で磁化のピークと抵抗の傾きが変わる温度を比べよう。',
    synth:'合成した結晶のX線回折と、低温での抵抗か磁化の図を並べよう。',
    fieldpeak:'試料をそろえ、磁場を変えた抵抗の図を比べよう。',
    splitting:'各温度に共通の7 Tでスペクトルを比べよう。二本を見分けられた温度で分裂幅を読もう。',
    bandshift:'同じ方向で温度だけ変えた分散を並べよう。',
    anisotropy:'温度をそろえて、方向の違う分散を比べよう。'
  })[p.key]||(p.kind==='arpes'?'温度か方向のどちらか一方を変えた分散を比べよう。':
    p.kind==='resist'?'試料をそろえて、磁場か測定法だけを変えた図を並べよう。':
    '同じ測定法で磁場だけを変えた図を並べよう。');
  // Use exactly the same physical tests for a manuscript, a submitted
  // thesis and a frozen talk. A measured null effect is a valid result.
  // Keys follow conditionKey: mode, sample, field, pressure, strain, current,
  // range (ARPES: mode, direction, temperature).
  const themeAxes={current:[5],pressure:[3],piezo:[4],metal:[0],magnet:[0],
    fieldpeak:[2],splitting:[2],beam:[1,2],anisotropy:[1],bandshift:[2]};
  function themeEvidence(p,figs,results){
    // Modern ARPES notebooks describe a material, not a prescribed comparison.
    // Retain the old topic on disk for archived talks and pre-map experiments.
    const axes=p.kind==='arpes'&&p.material44?themeAxes.beam:themeAxes[p.key];
    if(!axes&&p.key!=='synth')return null;
    let keys=[];
    if(results!=null){
      // Older decks with no recoverable condition list retain their rating.
      try{
        keys=JSON.parse(results).filter(k=>typeof k==='string'&&k.startsWith('curve:')).map(k=>k.slice(6));
      }catch{return null;}
      if(!keys.length)return null;
    }else{
      for(const f of figs||[]){
        const observable=globalThis.MPaper?.observable?.(f);
        const stacked=f.thermal43&&f.derived==='slope'&&p.data?.[f.data]?.crystal44;
        if(f.phase||f.ylabel==='変化率'||observable==='t1fit'||observable==='slope'&&!stacked)continue;
        if(p.key==='splitting'&&observable&&!['single','splitH','splitT'].includes(observable))continue;
        const trace=globalThis.MPaper?.sources?.(p,f)??[p.data?.[f.data]];
        for(const d of trace)if(d?.analyzed&&!d.outside){
          // Matching current polarities is meaningful only for the same observable.
          const tag=['knight','linewidth','t1t','splitT','splitH','currentShift'].includes(observable)?'|'+observable:'';
          keys.push(conditionKey(d)+tag+(d.pressureModel===2?'|P2':d.strainModel===2?'|S2':d.material==='nematic'?'|N2':''));
        }
      }
    }
    if(sweep(p)&&keys.some(k=>k.split('|')[1]==='sweep43'))
      return {axis:({current:'current',splitting:'field',piezo:'strain'})[p.key],partial:false,tip:'',subject:p.title};
    const rows=[...new Set(keys)].map(k=>k.split('|')).filter(r=>r[0]!=='mag'||Number(r[2])>0);
    const has=mode=>rows.some(r=>r[0]===mode);
    const dual=p.key==='metal'||p.key==='magnet';
    let axis=p.key==='synth'&&has('xrd')&&(has('resist')||has('mag'))?'structure':'';
    let reversed=false;
    if(axes)for(const k of axes){
      const seen=new Map();
      for(const a of rows){
        if(!a[k]||a[0]==='xrd')continue;
        if(dual&&!['mag','resist'].includes(a[0]))continue;
        if(p.kind==='arpes'?(a[0]!=='arpes'||!a[1]||!a[2]):(!a[2]||p.kind==='resist'&&!a[1]))continue;
        if(p.key==='splitting'&&a[0]!=='spectrum')continue;
        const group=a.map((v,i)=>i===k?'':v).join('|');
        const values=seen.get(group)||new Set();
        seen.set(group,values);values.add(a[k]);
        if(values.size<2)continue;
        axis=p.kind==='arpes'?(k===1?'direction':'temperature'):['mode','','field','pressure','strain','current'][k];
        // Reversing equal currents keeps the leading Joule heating even
        // in I. It does not establish that heating has vanished.
        if(k===5&&Number(a[k])!==0&&values.has(String(-Number(a[k]))))reversed=true;
      }
    }
    const partial=axis==='current'&&!reversed;
    const tip=!axis?comparisonPlan(p):partial?'発熱でも信号は動く。同じ磁場、同じ測定法で電流の大きさをそろえ、正負を反転した図も比べよう。':'';
    let subject=p.title;
    if(!axis&&dual)subject=(p.key==='metal'?'超伝導体':'磁性体')+'の'+(has('mag')&&has('resist')?'転移の探索':has('mag')?'磁化測定':'電気抵抗測定');
    if(!axis&&p.key==='current'&&rows.length&&rows.every(a=>Number(a[5])===0))subject='電流印加NMRの開発と無通電時の基礎測定';
    return {axis,partial,tip,subject};
  }
  // The same crystal and field link resistance to magnetization. Only the
  // sample changes in a reproducibility check. Suggest one missing run at a time.
  const dualBulk=p=>p.key==='metal'||p.key==='magnet';
  const commonProbeFields=p=>fieldOptions(p,'resist').filter(h=>fieldOptions(p,'mag').includes(h));
  function probeGuide(p){
    if(!dualBulk(p)||p.retry)return;
    const rows=p.data.filter(d=>!d.outside&&!d.unknownField&&['A','B'].includes(d.sample)&&
      ['resist','mag'].includes(d.mode)&&fieldOptions(p,d.mode).includes(d.field));
    const common=commonProbeFields(p);
    const usable=rows.filter(d=>common.includes(d.field));
    const pair=usable.find(d=>d.mode==='resist'&&usable.some(b=>b.mode==='mag'&&d.sample===b.sample&&d.field===b.field));
    const propose=(sample,mode,field,fine,text)=>({config:{sample,mode,field,fine:!!fine},text});
    if(!usable.length){
      const d=rows.at(-1),sample=d?.sample||'A',field=common[0];
      return propose(sample,'resist',field,d?.fine,'試料'+sample+'の抵抗と磁化を同じ磁場で比べたいな。まずは'+fieldLabel(field)+'で電気抵抗を測ろう。');
    }
    if(!pair){
      const d=usable.at(-1),mode=d.mode==='resist'?'mag':'resist';
      return propose(d.sample,mode,d.field,d.fine,'試料'+d.sample+'のまま、同じ'+fieldLabel(d.field)+'で'+names[mode]+'も測ろう。'+
        (d.noTransition?'こちらも測定下限まで転移が見えないかな？':'変化する温度はそろうかな？'));
    }
    const matched=rows.some(d=>rows.some(b=>d.sample!==b.sample&&sameSetting(d,b)));
    if(!matched){
      // The normal controls cannot repeat a denser overseas grid. Match an
      // existing domestic trace, or start a new domestic pair on sample A.
      const local=usable.filter(v=>v.mode==='resist'&&v.field===pair.field&&!v.refineGrid);
      if(!local.length)return propose('A','resist',pair.field,true,
        '追加測定と通常の高精度では温度点の数が違うよ。試料AとBを比べるなら、まず試料Aの電気抵抗を'+fieldLabel(pair.field)+'・高精度で測ろう。');
      const d=local.find(v=>v.fine)||local[0];
      const other=d.sample==='A'?'B':'A';
      const question='試料'+other+'でも'+(d.noTransition?'最低温度まで抵抗が残るかな。':'同じ変化が出るかな。');
      const lower=d.noTransition&&common.some(h=>h<d.field)?'転移を探すなら、磁場を弱めてみよう。':'';
      return propose(other,d.mode,d.field,d.fine,question+'試料'+d.sample+'に合わせて電気抵抗を'+fieldLabel(d.field)+'・'+(d.fine?'高精度':'標準精度')+'で測ろう。'+lower);
    }
    if(p.figs.some(f=>f.phase))return;
    const fields=new Set(rows.filter(d=>d.mode==='resist'&&d.sample===pair.sample).map(d=>d.field));
    if(fields.size>=3)return {text:'試料'+pair.sample+'の抵抗を3つの磁場で測れた。そろそろ解析して相図を描こう。'};
    const next=fieldOptions(p,'resist').find(h=>!fields.has(h));
    return propose(pair.sample,'resist',next,pair.fine,'今度は'+fieldLabel(next)+'で試料'+pair.sample+'の電気抵抗を測ろう。3つの磁場でデータがそろったら相図を描きたいな。');
  }
  function paperHint(s,p,figs,pool){
    if(p.kind==='theory'){
      const b=MTheory.bonuses(p,figs);
      return !b.evidence?'同じ物理量を異なる2手法で計算して比較図にすると、理論を検証できる。':!b.consistency?'もう一つの物理量も同じ理論で説明しよう。':'検証と一貫性の両方を示せている。';
    }
    if(figs.length<3)return '';
    const suggestion=globalThis.MPaper?.figureAdvice?.(s,p,figs,pool);
    if(suggestion)return suggestion;
    const theme=themeEvidence(p,figs);
    if(theme?.tip)return '原稿の図を見比べてみよう。'+theme.tip;
    const kinds=figs.map(f=>globalThis.MPaper?.observable?.(f));
    if(kinds.includes('linewidth')&&!kinds.includes('single')&&!kinds.includes('knight'))
      return '線幅から分かるのは信号の広がり。ピーク位置の変化も調べるなら、同じ条件のスペクトルかナイトシフトを載せよう。';
    const a=argument(p,figs);
    if(!a)return '何を変えると、どこに違いが出るだろう。'+comparisonPlan(p);
    if(!a.reason&&p.key==='synth')return '合成した結晶の回折図も添えて、どの相を測ったのか示そう。';
    if(a.result.sweep43&&!a.reason)return 'もう一つ温度を変えて測り、同じ条件で読み取った値を原稿に加えよう。';
    if(!a.reason)return (p.kind==='nmr'?'同じ条件のスペクトルと緩和率か、もう一つ条件を変えた図も添えよう。':
      p.kind==='arpes'?'比較に使ったどちらかと温度か方向が同じ、別の分散も添えよう。':
      p.kind==='ac'?'もう一つ磁場を変えて、同じ基準で転移を読めるか確かめよう。':
      '別試料を同じ精度で測った図か、もう一つ条件を変えた図も添えよう。');
    return '';
  }
  // The player is choosing how far the observation goes. Even a well
  // controlled null result can support a strong and precise conclusion.
  function questions(p,a){
    if(p.key==='synth'&&p.data[a.support]?.mode==='xrd')return [
      '抵抗がゼロになったら、結晶全体が超伝導だと言えるかな？','磁化から遮蔽率も見積もり、反磁場の影響に注意する',
      '抵抗がゼロなら超伝導の体積分率は100％とする','細い超伝導の経路がつながるだけでも抵抗はゼロになり得るよ。'];
    if(a.result.normalizedGap)return [
      '周波数差を比べるにはどうしよう？','図上の間隔に、各磁場の基準周波数を掛けて比べる',
      '図上で間隔の広いところほど、周波数差も大きいと考える','磁場ごとに横軸の1が何MHzか、確認してみよう。'];
    if(a.result.fieldLimits)return [
      '転移温度と測定下限をどう書き分けよう？',a.result.fieldLimits,
      '転移が見えない磁場では、最低測定温度を転移温度とする','測定した範囲で何が見えたかと、下限より低いところの予想は分けよう。'];
    if(a.result.bounded&&a.result.axis==='pressure')return [
      '転移が見えなかった圧力では、どう書こう？','その圧力と測定下限を明記し、測定範囲では未検出と記す',
      '転移が見えなかった圧力では転移温度をゼロとする','測った最低温度より下で何が起こるかは、まだ分からないね。'];
    if(a.result.bounded)return [
      '転移が見えなかった測定について、どこまで言えるかな？','磁場と測定下限を明記し、測った範囲での結果を述べる',
      'さらに低い温度でも転移は起きないと結論する','最低温度より下の状態は、この測定だけでは分からないね。'];
    if(a.result.sweep43)return ({
      splitting:['温度による分裂幅の変化を調べるとき、磁場はどうそろえた？','共通の7 Tで比べ、二本を見分けられない温度では未分離と記す','各温度で一番広く見えた間隔をそのまま比べる','磁場をそろえても、分解能より小さい分裂は見分けられないね。'],
      current:['温度ごとに電流の影響をどう見積もった？','±5 mAの周波数差の半分を比べ、発熱の影響も検討する','電流を反転したので発熱の影響はないとする','電流の向きで符号が変わる成分を取り出しても、試料の温度は確かめたいね。'],
      piezo:['温度ごとに磁化の増え方をどう比べた？','荷重ゼロの磁化を引き、圧縮と引っ張りで ΔM/|σ| を比べる','荷重をかけたときの磁化の最大値だけを比べる','荷重をかける前の磁化も温度で変わるかもしれないね。']
    })[p.key];
    const axis=a.result.axis;
    const field=p.kind==='nmr'?'磁場で動く量を、同じ測定法で比較する':'同じ基準で特徴が現れる温度を読み取る';
    return ({
      currentMA:['電流を変えると温度も変わり得るよね。そこはどう書く？','電流の向きと大きさを区別し、発熱の可能性も残す','電流を反転したので発熱は無視できるとする','発熱を確かめるには、試料の温度を知りたいね。'],
      pressure:['圧力を変えたら転移の幅まで変わったとする。何を比べよう？','同じ基準から求めた値と転移幅を併記する','一番高い温度を示す基準を圧力ごとに選ぶ','転移の幅まで書いておくと、読み方の影響も分かるね。'],
      strain:['電圧と試料にかかる歪み、どう区別した？','歪みの読みと測定履歴を条件ごとに示す','電圧の比を試料の歪みの比として使う','試料への伝わり方も考えると、歪みの記録が大事だね。'],
      direction:['隣の方向で同じバンドを追えているかな？','ピークの位置と分散を同じ温度で比べる','強度の差だけで別のバンドと判断する','光の当たり方でも強度は変わるから、位置をたどろう。'],
      temperature:['出張ごとにエネルギーの基準がずれていたら？','同じ方向で基準をそろえ、ピークの位置を比べる','強度が最大になる点を各温度の原点に置く','原点をピークに取ると、探していた変化まで消えてしまうね。'],
      mode:['この二つの測定で同じものが見えているのかな？','それぞれの特徴の温度と幅を示し、対応を議論する','二つの温度が近ければ起源も同じと書く','どの温度を拾ったか、測定ごとに分けておこう。']
    })[axis]||['磁場の影響を、この図からどこまで言える？',field,'測定していない磁場でも同じ傾向が続くと結論する','測った範囲と、その先の予想の境目をはっきりさせよう。'];
  }
  function draftCase(s,p,preferredKey){
    const i=s.m.projects.indexOf(p);
    if(i<0||p.figs.length<3||!globalThis.MPaper?.previewFigures)return;
    const lead=MPaper.manuscript(s.m,i);
    if(lead&&!['draft','rejected'].includes(lead.status))return;
    const figs=MPaper.previewFigures(s,i);
    if(!MPaper.ready(p,figs))return;
    return argument(p,figs,preferredKey);
  }
  function claimPrompt(s,p,a,question,hint){
    const extra=a.result.indices.includes(a.support)?'':'「'+p.data[a.support].title+'」も一緒に原稿に載せるんだね。';
    const clue=s.stats.study>=100||p.retryClaim===a.key?'　'+hint:'';
    return a.result.detail+'　'+extra+question+clue;
  }
  function interpret(s,p){
    const a=draftCase(s,p);
    if(!a?.reason||a.verified&&!a.alternative)return;
    costAnalysis(s);
    if(a.alternative){
      const b=a.alternative,d=p.data[a.result.indices[0]],t=p.data[b.result.indices[0]];
      const options=[
        {...choice('focusClaim:mode','抵抗と磁化が同じ温度で変わるか','試料'+d.sample+'・'+fieldLabel(d.field)+'で比べる'),config:{claimKey:a.key}},
        {...choice('focusClaim:field','磁場で転移が動くか','試料'+t.sample+'の'+(t.mode==='mag'?'磁化':'抵抗')+'を'+b.result.labels.join('、')+'で比べる'),config:{claimKey:b.key}}
      ];
      MX.ask(s,'prof','この図なら、二つの問いを追えるね。原稿でいちばん伝えたいのはどっちかな？',options,'room','原稿の主題を選ぶ');
    }else discussClaim(s,p,a);
  }
  function discussClaim(s,p,a,claimKey){
    if(!a?.reason)return;
    const [question,sound,weak,hint]=questions(p,a);
    const options=[choice('weigh:careful',sound),choice('weigh:overreach',weak)];
    if(claimKey)for(const c of options)c.config={claimKey};
    if(MX.roll(s)<.5)options.reverse();
    const q=MX.ask(s,'prof',claimPrompt(s,p,a,question,hint),options,'room','結論の裏付けを検討');
    q.comparison={project:s.m.active,...a.result};
  }
  function weigh(s,p,answer,claimKey){
    const a=draftCase(s,p,claimKey);
    if(!a?.reason||a.verified&&(!claimKey||p.arguments?.some(x=>x.key===a.key)))return;
    const [,sound,,hint]=questions(p,a);
    if(answer!=='careful'){
      p.retryClaim=a.key;
      MX.say(s,'prof',hint+'　次にこの図を開くときに、そこからもう一度考えてみよう。','room','結論は少し保留');
      return;
    }
    delete p.retryClaim;
    p.arguments??=[];
    if(!p.arguments.length){MX.gain(s,'read',5);MX.gain(s,'study',3);MX.gain(s,'analysis',3);}
    p.arguments.push({key:a.key,summary:a.result.title+'　'+sound+'。'});
    MX.say(s,'me',a.result.text+'　'+a.reason+'も示せる。これなら、どこまで言えるか自分の言葉で書けそうだ。','room','原稿に残す一文');
  }
  // Once a student enters graduate school, existing high-quality figures
  // set the base level. Skills add to that result and never lower it.
  const figureFloor=average=>Math.round(average);
  function paperAssessment(s,p=current(s),edits=p.edits||0,figures=null,manuscript=null){
    const selected=figures?(globalThis.MPaper?.panels?.(p,figures)??figures):
      globalThis.MPaper?.recommended?.(p,s)??[...p.figs].sort((a,b)=>b.lv-a.lv).slice(0,3);
    if(selected.length<3||selected.length>6||globalThis.MPaper&&!MPaper.ready(p,selected))return {level:0};
    // Display the mean of the panels the player actually chose. Count each
    // acquisition only once when judging the strength of the science.
    const {average,adjusted}=globalThis.MPaper?.figureAverage?.(p,selected)??
      {average:selected.reduce((sum,f)=>sum+f.lv,0)/selected.length};
    const base=figureFloor(average);
    const bonuses=globalThis.MPaper?.paperBonuses?.(p,selected)||{evidence:false,consistency:false};
    const {evidence,consistency}=bonuses;
    // Saved projects can retain an older theme weight. Always use the current table.
    const bonus=p.kind==='theory'?p.bonus:p.kind==='arpes'?2:topics[p.key]?.[3]||0;
    // The same terms drive both the score and its explanation. A saved
    // manuscript will keep these values even if skills or plots change.
    const terms=[
      ['発表力',Research.paperTalkBonus(s)],
      [p.kind==='theory'?'理論の検証':'測定の裏付け',Number(!!evidence)],
      ...(p.kind==='theory'?[['実験との整合性',Number(!!bonuses.agreement)],['理論予言の実証',MTheory.confirmationFor(s.m,p,selected,manuscript)?2:0]]:[]),
      ['一貫性',Number(!!consistency)],
      ['研究テーマ',bonus],
      ['推敲',Math.min(2,edits)]
    ];
    const quality=terms.reduce((n,[,value])=>n+value,base);
    // The journal's reading requirement is independent of the manuscript.
    // Even the exceptional 50 K figures cannot bypass either evidence test.
    const gate=Research.paperLimit(s.stats,bonuses,fiftyKelvin(p));
    if(p.kind==='theory'&&gate.reason)gate.reason=gate.reason.replace('測定の裏付け','理論の検証');
    const theme=quality>16?themeEvidence(p,selected):null;
    const thematic=theme&&!theme.axis?16:theme?.partial?18:20;
    const grade=Math.min(quality,gate.max,Math.max(base,thematic));
    const limited=grade<gate.max&&grade<quality;
    const limit=limited?(grade>thematic?'図の平均を保証':thematic===16?'比較条件':'正負の電流の比較'):gate.reason;
    const needs=quality>=20&&!limited?gate.needs:[];
    const reasons=['図'+selected.length+'枚の平均 '+Number(average.toFixed(2))+' → Lv.'+base];
    if(adjusted)reasons.push('比較図で共通の元図は使用回数で配分');
    for(const [name,value] of terms)if(value)reasons.push(name+' +'+value);
    if(quality>grade)reasons.push('合計 Lv.'+quality+' → 上限 Lv.'+grade+'（'+limit+'）');
    return {level:grade,average,needs,evidence,consistency,levelReason:reasons.join('　')};
  }
  function level(...args){
    return paperAssessment(...args).level;
  }
  function project(key,title,kind,difficulty,bonus,origin='master'){
    return {key,title,kind,difficulty,bonus,origin,comparisonReady:true,prep:0,dev:0,data:[],figs:[],verified:false,reading:0,slides:0,slideTitle:'',miss:0,checked:false};
  }
  const inherited=p=>p.origin==='b4'||p.key==='continue';
  // For a continuing experiment the same criterion (the fitted high-side
  // onset) must apply on both sides of graduation. A range switch is never
  // interpreted as a second transition. Leave incomplete traces unresolved.
  function extractOnsets(d,rangeTest){
    if(d.thermal43||d.mode!=='resist'||d.criterion==='onset')return;
    const marks=AnalysisData.resistanceOnsets(d.points);
    const onset=label=>marks.find(x=>x.label===label)?.x;
    const tc=onset('Tc'), anomaly=onset('異常');
    d.tc=Number.isFinite(tc)?num(tc,3):null;
    if(!rangeTest&&Number.isFinite(anomaly))d.anomaly=num(anomaly,3);
    d.criterion='onset';
  }
  // Old 0 T magnetisation curves have no usable measuring field. Keep
  // the acquired points, but don't silently assign a fictional 1 mT to them.
  function restoreMagnetometry(p){
    const task=p.nextExperiment;
    const base=p.data[task?.base];
    if(task&&!task.done&&base?.mode==='resist'&&base.field===0&&!base.crystal44&&task.axis==='mode'){
      task.axis='field';task.plan='試料'+base.sample+'の電気抵抗を、0 Tとは別の磁場で測る。';
    }
    for(const d of p.data){
      if(d.sweep43||d.mode!=='mag'||d.field!==0)continue;
      delete d.field;d.unknownField=true;
      d.title=d.title?.replace('・0 T','・測定磁場不明')||'磁化（測定磁場不明）';
      d.ylabel='磁化（旧記録・相対値）';
      d.observation='この記録では測定時の磁場が分からない。比較するなら、磁場をそろえて測り直そう。';
      if(task&&!task.done&&base===d)delete p.nextExperiment;
    }
    for(const f of p.figs){
      const d=p.data[f.data];
      if(!d?.unknownField)continue;
      const old=f.title;
      f.title=old?.replace('・0 T','・測定磁場不明')||d.title;
      f.ylabel=d.ylabel;f.observation=d.observation;
      if(old&&p.slideTitle===old)p.slideTitle=f.title;
      if(old&&p.slideFocus?.title===old){
        p.slideFocus.title=f.title;
        delete p.slideFocus.field;delete p.slideFocus.comparison;
      }
    }
  }
  // Migrate notes exactly once. They belong to the continued study, so changing
  // labs or starting a different project cannot spend the old experiment's tips.
  function importNotes(s,src){
    // Legacy doctorate starts already completed their master's research.
    // Do not give them another round of forgotten undergraduate bonuses.
    if(src.notesFromB4||s.m.doc||s.m.completed)return;
    src.notesFromB4=true;
    const r=s.research,home=s.m.lab==='home';
    const p=home?s.m.projects.find(q=>q.key==='continue')||src:src;
    for(const [k,v] of Object.entries(r.retryAdvice||{})){
      if(!home&&!['analysis','read'].includes(k))continue;
      (p.tips??={})[k]??={who:v.from,bonus:v.bonus};
    }
    if(r.advice){
      const {target,from,bonus}=r.advice;
      if(['analysis','read'].includes(target)||home&&['measure','prep'].includes(target))
        (p.tips??={})[target]??={who:from,bonus};
      else if(home&&Research.measureAdvice(s))p.originalPlan=true;
    }
    for(const k of Research.readingIdeas(r).reverse()){
      if(home||k==='analysis')Research.rememberIdea(p,k);
    }
  }
  function moveNotes(src,p){
    for(const k of ['tips','originalPlan','readingIdea','otherIdeas']){
      if(src[k]!=null){p[k]=src[k];delete src[k];}
    }
  }
  function originalTip(s,p,c){
    if(!p.originalPlan||!c||p.pending)return null;
    const raw=s.research.raw.find(d=>d.id===s.research.advice?.rawId);
    return Research.plannedAdvice(s,'measure',{method:c.mode,sample:c.sample??raw?.sample??'A',
      fieldT:c.field,fine:!!c.fine,fixedRange:!!c.fixedRange});
  }
  // Older saves carry the original B4 trace alongside a shorter M1 copy.
  // A save made immediately after the old continuation choice can still
  // contain an empty D1 notebook. Only remove an unused final slot. Once
  // any work refers to it, its figure and paper indices must remain intact.
  function restoreContinuation(s){
    const m=s.m;
    if(!m?.doc||m.w!==105||m.lab==='theory'||m.action||m.force||m.done)return;
    const k=m.projects.length-1,extra=m.projects[k],i=extra?.parent,p=m.projects[i];
    if(!Number.isInteger(i)||i>=k||!p||locked(s,p)||m.active!==k||
      extra.origin!=='doctor'||extra.kind!==p.kind||!extra.title?.startsWith('発展研究・')||
      extra.data.length||extra.figs.length||extra.overlays?.length||extra.pending||extra.slides||m.slides||
      m.projects.slice(0,k).some(doctoral)||m.papers.some(a=>a.project===k)||
      m.talks?.some(a=>a.project===k)||m.meetings?.list.some(e=>e.project===k)||
      m.selection?.[k]||m.queue.some(q=>q.figure?.project===k||q.project===k||q.paperPickerVersion))return;
    m.projects.pop();
    moveNotes(extra,p);
    m.active=i;m.slideProject=null;
    continueDoctor(s,i);
    for(const q of m.queue)if(q.title==='修論のその先')
      q.text=q.text.replace('修論のデータと原稿は前のノートに残して、続きは新しい一冊にしよう。','修論の図と新しい結果を、同じノートで見比べていこう。');
  }
  function restoreMeasurements(s){
    restoreContinuation(s);
    const active=s.m.projects?.[s.m.active];
    for(const q of s.m.queue||[]){
      if(q.title==='修論のその先'&&active?.kind==='nmr'&&sweep(active))
        q.text=q.text.replace('共鳴線と緩和率、次はどっちから攻めてみる？',nmrNext(active));
      if(q.title==='研究テーマ'&&active?.key==='synth'&&q.text?.startsWith('自分で育てた結晶、低温まで測れたね。同じ結晶で'))
        q.text=synthesisOffer(active);
    }
    if(s.m.doc)MOverseas.restoreReply(s.m);
    if(s.m.lab==='beam')MBeam.restoreSurface(s);
    // Keep a saved overseas choice and its exact cut, updating just the
    // suggested comparison partner for an old two-variable prompt.
    const trip=s.m?.doc?.overseas,plan=trip?.plan;
    if(trip?.revisit&&plan?.base?.mode==='arpes'&&plan.choices?.[1]?.[1]?.endsWith('今回の基準と比べよう。')){
      const p=s.m.projects[trip.project],next=plan.choices[1][2];
      if(p&&next&&!isControl(plan.base,next,'map')){
        const desc=plan.choices[1][1]=beamVisitComparison(p,plan.base,plan.choices[0][2],next);
        for(const q of s.m.queue||[])for(const c of q.choices||[])if(c.id==='travel:second')c.desc=desc;
      }
    }
    for(const project of s.m?.projects||[]){
      // Pre-176 visits marked even fixed-temperature sweeps as denser grids.
      // Their controls and spectrum points depend only on fine.
      for(const d of project.data||[])if(d.sweep43&&d.refineGrid)delete d.refineGrid;
      if(project.rangeTest)for(const f of project.figs||[]){
        if(f.phase&&f.thermal43&&/\|range=[01]$/.test(f.key)&&!f.title.includes('レンジ'))
          f.title+=f.key.endsWith('|range=1')?'・固定レンジ':'・自動レンジ';
      }
    }
    globalThis.LabSeminar?.restore(s);
    globalThis.MSweeps?.restoreStress?.(s.m);
    globalThis.MSweeps?.restoreSplitting?.(s.m);
    // Older saves can be paused on a suggestion triggered by B4 figures.
    // Keep the dialogue slot so a forced week can still resume normally.
    for(const q of s.m?.queue||[]){
      if(q.actor==='prof'&&s.m.projects[0]?.kind==='nmr'){
        const ac=q.choices?.find(c=>c.id==='sci:start:ac');
        if(ac?.desc)ac.desc=ac.desc.replace(topics.ac[4],acDescription);
        if(ac&&firstMeeting(s.m)&&q.choices.some(c=>c.id==='sci:start:continue'))q.text=topicQuestion(s.m);
        if(q.title==='テーマ決定'&&q.text?.includes(acOriginal))q.text=q.text.replace(acOriginal,acOpening);
      }
      // A save may be paused on either line of the original M1 meeting.
      if(firstMeeting(s.m)&&q.actor==='prof'){
        if(q.title==='研究テーマ'&&q.choices?.some(c=>c.id==='sci:start:continue')){
          const nmr=q.choices.find(c=>c.id==='sci:start:nmr');
          if(nmr)nmr.label=firstNmrLabel;
        }
        if(q.title==='テーマ決定'&&q.text?.startsWith('「'+topics.nmr[0]+'」'))
          q.text=q.text.replace(topics.nmr[0],firstNmrLabel);
      }
      if(s.m.doc&&q.choices&&!s.m.projects.some(doctoral)){
        for(const c of q.choices)if(c.id?.startsWith('sci:extend:')){
          const k=Number(c.id.split(':')[2]);
          if(s.m.projects[k])Object.assign(c,continueChoice(s.m,k));
        }
        if(q.text?.includes('修論の続きを新しいノートで始めよう。'))
          q.text=q.text.replace('修論の続きを新しいノートで始めよう。','修論と同じ物質で研究を続けよう。');
      }
      if(q.choices)clarifyPressure(s.m,q.choices);
      // Convert the old multi-page offer in place, without touching other events.
      if(s.m.lab==='beam'&&q.choices){
        const m=s.m;
        if(m.doc&&!m.projects.some(doctoral)&&q.choices.some(c=>['sci:challenge','sci:start:bandshift','sci:start:anisotropy'].includes(c.id))){
          enterDoctor(s,q);
          continue;
        }
        // A save in the former introductory catalogue keeps its assigned
        // sample and preparation. It never creates a second notebook.
        if(q.choices.some(c=>/^sci:(swap|catalog):/.test(c.id))||q.title==='測定する物質'){
          const p=m.projects[m.beamProject]||current(s);
          q.title='最初の試料';
          q.text='まずは'+(MBeam.named(p)?.name||'手元の試料')+'で、同じ温度の3方位を測ってフェルミ面を描いてみよう。';
          delete q.choices;
          continue;
        }
        if(q.title==='次の物質を選ぶ'||q.choices.some(c=>c.id==='sci:start:beam')){
          if(topicMilestone(s)==='surface')MBeam.menu(s,current(s),q);
          else{
            q.title='試料の相談';
            q.text='今の試料の測定記録を見ながら、次の実験の計画を立てよう。';
            delete q.choices;
          }
          continue;
        }
      }
      if(q.choices?.some(c=>c.id==='sci:weigh:careful')&&q.comparison){
        // Preserve the chosen panels, answer order, and RNG of an unfinished discussion.
        const project=s.m.projects[q.comparison?.project],key=q.choices[0].config?.claimKey;
        let a=project&&draftCase(s,project,key);
        if(a?.alternative){
          // The older discussion may already be about the field trend.
          const match=[a,a.alternative].find(c=>c.result.axis===q.comparison.axis&&q.comparison.indices?.every(i=>c.result.indices.includes(i)));
          if(match){
            a=match;
            for(const c of q.choices)c.config={claimKey:a.key};
          }
        }
        if(a?.reason&&(a.result.bounded||a.result.indices.length===3||a.result.sweep43&&project.key==='splitting'||a.result.normalizedGap)&&
           (q.comparison.indices?.every(i=>a.result.indices.includes(i))||
            a.result.axis===q.comparison.axis&&['fieldpeak','pressure'].includes(project.key))){
          const [question,sound,weak,hint]=questions(project,a);
          q.text=claimPrompt(s,project,a,question,hint);
          q.comparison={project:q.comparison.project,...a.result};
          for(const c of q.choices)c.label=c.id==='sci:weigh:careful'?sound:weak;
        }
      }
      if(q.title==='発表資料'&&q.figure&&!q.comparison){
        const f=s.m.projects[q.figure.project]?.figs[q.figure.index];
        if(f?.discovery?.text&&q.text==='「'+f.title+'」。'+f.discovery.text)
          q.text='「'+f.title+'」。'+slideIntro;
      }
      if(!q.choices?.some(c=>c.id==='sci:stay')||!q.choices.some(c=>c.id?.startsWith('sci:start:')||c.id==='sci:nextStudy'))continue;
      if(topicMilestone(s))current(s).topicDiscussed=true;
      else{
        q.title='研究の相談';
        q.text='次はどの条件を変えて測ってみようか。前の結果を一緒に見てみよう。';
        delete q.choices;
      }
    }
    for(const project of s.m?.projects||[])for(const f of project.figs||[]){
      if(!f.anomaly?.includes('傾きがいちばん大きい'))continue;
      const corrected=sparseObservation(f);
      if(!corrected)continue;
      for(const q of s.m.queue||[])if(q.title==='解析大成功　気になる異常'&&q.text?.includes(f.anomaly))
        q.text=q.text.replace(f.anomaly,corrected);
      f.anomaly=corrected;
    }
    // Ver.44 already recorded the angular windows. Append to the notebook
    // without shifting manuscript/slide references or spending another week.
    for(const project of s.m?.projects||[]){
      if(project.kind==='ac')project.verified=acVerified(project);
      if(project.kind!=='arpes')continue;
      project.verified=beamVerified(project);
      for(const f of project.figs||[])if(f.derived==='second')gradeSecond(project,f);
      if(!project.material44)continue;
      const surface=project.figs.find(f=>f.beam44&&f.derived==='fermi'&&f.temperature===20);
      if(!surface||project.figs.some(f=>f.derived==='gap'))continue;
      const d=project.data[surface.dataIndices?.[0]];
      const gap=d&&MBeam.gap(project,d);
      if(gap)project.figs.push({...gap,...startGrade(surface.lv,'保存済みのフェルミ面と同じ')});
    }
    const p=s.m?.projects?.[0],r=s.research;
    if(s.m){
      s.m.figureReadingTier??=readingTier(s);
      MSpectra.restoreJointPhases(s.m);
      // Older notebooks already have the points, but no condition bonus.
      // Only upgrade live graduate figures, never copies in papers or slides.
      for(const project of s.m.projects||[])for(const f of project.figs||[]){
        if(!f.phase||f.measured===0||f.extraConditions||!f.lv)continue;
        const extra=phaseConditions(f)-3;
        if(extra<=0)continue;
        f.levelReason||='以前の相図 Lv.'+f.lv;
        limitGrade(addPhaseBonus(f,extra),figureLimit(project,f));
        f.extraConditions=extra;
      }
    }
    if(!p||p.origin!=='b4'||!r)return;
    importNotes(s,p);
    if(r.topic==='own-easy')p.rangeTest=true;
    for(const [i,d] of p.data.entries()){
      if(d.w!==0||!r.raw?.[i])continue;
      const source=r.raw[i];
      d.rawId??=source.id;
      if(!d.points?.length&&source.points?.length)d.points=source.points;
      if(p.kind==='resist')d.sample??=source.sample;
      if(source.noTransition)d.noTransition=true;
      if(p.kind==='nmr'&&Number.isFinite(source.transitionK))d.tn??=source.transitionK;
      if(d.rawId===source.id&&source.referenceMHz>0)d.referenceMHz??=source.referenceMHz;
      d.fine??=source.fine;
      d.field=Research.fieldOf(source);
      d.mode=p.kind==='nmr'?(source.nmrMode||source.method||AnalysisData.measurementType(source)):'resist';
      if(p.rangeTest)d.fixedRange=!!(source.fixedRange??source.changed);
    }
    // Save files made before graduate derivatives existed only retained
    // the undergraduate key. Recover the row by its real ID, never by position.
    for(const f of p.figs){
      const match=/^(knight|linewidth|slope|t1rate|t1t|splitT):(\d+)$/.exec(f.key);
      if(!match||Number.isInteger(f.data))continue;
      const i=p.data.findIndex(d=>d.w===0&&d.rawId===Number(match[2]));
      const old=r.graphs?.find(g=>g.key===f.key);
      if(i<0||!old?.series?.length)continue;
      f.derived=match[1];f.data=i;f.mode=p.data[i].mode;
      f.originalSeries??=old.series;
    }
    // Earlier graduate saves could contain a completed dR/dT study without
    // the B4 insight flag. Retain that knowledge, but not from an NMR slope.
    if(!s.flags?.analysisIdea&&s.m.projects.some(q=>q.kind==='resist'&&
      q.figs?.some(f=>f.resistanceDerivative&&f.data!=null||f.derived==='slope'||f.key?.startsWith('slope:')||f.ylabel==='変化率')))Research.inspire(s);
    for(const q of s.m.projects.filter(inherited)){
      if(r.topic==='own-easy')q.rangeTest=true;
      if(q.kind==='resist')for(const d of q.data)extractOnsets(d,q.rangeTest);
    }
    if(LabIdeas.has(s,'slope'))MThermal.syncResistance(s);
    if(p.kind==='resist')p.verified=bothSamples(p);
    for(const row of [...s.m.projects,...(s.m.papers||[])]){
      if(row.pending||row.accumulating)row.nmrStart??=s.m.w-1;
    }
    for(const q of s.m.projects){
      if(q.kind==='nmr')q.verified=!!globalThis.MPaper?.nmrEvidence?.(q,q.figs).verified;
      if(dualProbe(q))restoreMagnetometry(q);
      for(const d of q.data)checkRange(q,d);
      for(const f of q.figs){
        if(q.data[f.data]?.outside)f.observation=q.data[f.data].observation;
        if(f.discovery?.indices?.some(i=>q.data[i]?.outside||q.data[i]?.unknownField))delete f.discovery;
        if(f.discovery?.axis==='sample'&&f.discovery.indices?.some(i=>q.data[i]?.refineGrid)){
          const updated=globalThis.MDiscovery?.evidence(q,f.discovery.indices);
          if(updated?.axis==='sample')f.discovery=updated;
        }
        if(f.discovery?.axis==='pressure'&&f.discovery.text?.includes('間の条件')||
           q.key==='newnmr'&&f.discovery?.axis==='field'&&f.discovery.title==='磁場と共鳴線の間隔'&&!f.discovery.normalizedGap){
          const updated=globalThis.MDiscovery?.evidence(q,f.discovery.indices);
          if(updated&&(updated.axis==='pressure'||updated.normalizedGap))f.discovery=updated;
        }
        // Re-read legacy repeat notes on the same two or three measurements.
        if(f.discovery?.axis==='repeat'&&f.discovery.detail?.startsWith('代表角でのピーク位置は')&&q.data[f.data]?.beam44){
          const repeat=globalThis.MDiscovery?.evidence(q,f.discovery.indices);
          if(repeat)f.discovery=repeat;
        }
      }
      restorePhaseKeys(s,q);restoreInquiry(s.m,q);
      // Upgrade earlier notebooks in figure order, without retroactively
      // changing a slide deck, published manuscript or award.
      if(!q.comparisonReady&&globalThis.MDiscovery){
        for(const f of q.figs){
          if(f.sweep43||f.discovery||f.derived||!Number.isInteger(f.data)||!q.data[f.data]?.w)continue;
          const what=MDiscovery.compare(q,f);
          if(what)f.discovery=what;
        }
        q.comparisonReady=true;
      }
    }
  }
  function init(s){
    const r=s.research||{}, m=s.m;
    const title=globalThis.Research&&r.topic?Research.summary(s).theme:'';
    const p=project('b4',title||'卒業研究',r.topic==='nmr'?'nmr':'resist',2,0,'b4');
    p.prep=r.prepared?1:0;
    if(r.noticedFeature)p.noticedFeature=true;
    p.data=(r.raw||[]).map(d=>({w:0,title:d.label||'卒研の測定 '+d.id,sample:p.kind==='resist'?d.sample:undefined,
      field:d.fieldT,mode:d.nmrMode||d.method||'resist',points:d.points||[],xlabel:d.xLabel,ylabel:d.yLabel,fine:d.fine,
      analyzed:(r.graphs||[]).some(g=>g.key==='single:'+d.id)}));
    p.figs=(r.graphs||[]).map((g,i)=>({...(g.resistanceDerivative&&LabIdeas.has(s,'slope')?{resistanceDerivative:true}:{}),...(g.kind==='splitH'?{derived:'splitH',dataIndices:g.sourceIds.map(id=>r.raw.findIndex(d=>d.id===id))}:{}),...(g.kind==='pair'?{sourceIds:g.sourceIds,comparisonCategory:g.comparisonCategory}:{}),title:g.name||'卒研の図 '+(i+1),lv:clamp(1,g.level||1,15), ...(g.levelReason?{levelReason:g.levelReason+(g.level>15?'　引継ぎ上限 Lv.15':'')}:{}),points:g.series?.[0]?.points||[],originalSeries:g.kind==='splitH'||g.series?.length>1?g.series:undefined,xlabel:g.xLabel,ylabel:g.yLabel,observation:g.observation||'',...(g.anomalyNote?{anomaly:g.anomalyNote}:{}),key:g.key}));
    p.slides=r.slides||0;
    const flags=s.flags||{}, talks=flags.talkFigures||{};
    const lead=[flags.conferenceDeck?.lead,talks.conference?.key,flags.defenseFigure?.key,
      talks.midterm?.key,r.slideFigures?.[0]].find(key=>key&&p.figs.some(f=>f.key===key));
    p.slideTitle=(p.figs.find(f=>f.key===lead)||p.figs[0])?.title||'';
    p.reading=r.reading||0;
    m.figureReadingTier=Research.readingTier(r);
    m.projects=[p];m.active=0;m.slides=p.slides;m.slideTitle=p.slideTitle;m.slideProject=0;
    restoreMeasurements(s);
    if(m.lab==='beam')launch(s,'beam','dirac');
  }
  function open(s,i){
    const m=s.m;
    if(!m.projects[i])return;
    const was=current(s);
    if(m.slideProject===m.active){was.slides=m.slides;was.slideTitle=m.slideTitle||'';}
    m.active=i;
    m.slideProject=i;
    m.slides=current(s).slides||0;
    m.slideTitle=current(s).slideTitle||'';
    if(current(s).kind==='arpes')m.beamProject=i;
  }
  function launch(s,key,material){
    const m=s.m;
    const src=m.projects[0];
    if(key==='continue'){
      src.difficulty=src.kind==='nmr'?1:2;
      if(!s.research?.submitted){open(s,0);return;}
    }
    const t=key==='continue'?['卒研の続編・'+src.title,src.kind,src.difficulty,0]:topics[key];
    if(!t)return;
    const p=project(key,...t.slice(0,4),m.doc?'doctor':'master');
    const count=m.projects.filter(q=>q.key===key).length;
    if(p.kind==='arpes'){
      if(m.doc&&key==='beam')p.difficulty=3;
      // Only pre-v47 saved choices can start one of the old topic ids.
      const prepared=key==='bandshift'?'weyl':key==='anisotropy'?'chain':null;
      MBeam.assign(m,p,material||MBeam.remaining(m).find(t=>t.id===prepared)?.id);
    }else if(count)p.title+='（テーマ'+(count+1)+'）';
    if(key==='continue'){
      p.prep=src.prep;
      moveNotes(src,p);
      if(src.rangeTest)p.rangeTest=true;
    }
    m.projects.push(p);
    open(s,m.projects.length-1);
    if(m.doc)m.paperFocus=m.active;
  }
  // Keep the original notebook index: figures, presentations, papers and
  // thesis citations use it as their stable identity across degrees.
  const doctoral=p=>p?.origin==='doctor'||!!p?.doctoralContinuation;
  const latestStudy=m=>m.doc?m.projects.findLast(doctoral):m.projects.at(-1);
  const continueChoice=(m,k)=>choice('extend:'+k,m.lab==='beam'?'修論の物質を続ける':'修論のテーマを続ける',
    '「'+m.projects[k].title+'」のノートで、修士の図と博士で得る図を一緒に使える。');
  function clarifyPressure(m,choices){
    if(m.lab!=='home'||!m.doc||!m.projects.some(p=>p.key==='pressure'))return;
    for(const c of choices){
      if(c.id==='sci:start:pressure'){
        c.label='特別テーマ　'+topics.pressure[0]+'を新しく始める';
        c.desc='超難しい　新しいノートで図0枚から始める。前のノートと図は残る。';
      }
      if(c.id?.startsWith('sci:extend:')&&m.projects[Number(c.id.split(':')[2])]?.key==='pressure')
        c.label='修論の高圧テーマを続ける（図を引き継ぐ）';
    }
  }
  function enterDoctor(s,pending){
    if(s.m.lab==='theory')return MTheory.topicsMenu(s,true);
    const m=s.m;
    if(m.projects[0]?.origin==='b4')restorePhaseKeys(s,m.projects[0]);
    m.figureReadingTier??=readingTier(s);
    const i=[m.thesis?.project,m.active,m.beamProject,1,0].find(k=>m.projects[k]&&!locked(s,m.projects[k]));
    const subjects=m.thesis?.projects?.length?m.thesis.projects:[i];
    const choices=subjects.filter(k=>m.projects[k]&&!locked(s,m.projects[k])).map(k=>continueChoice(m,k));
    if(m.lab==='beam'){
      // Carry forward deferred choices. A new slot in D1 may also be the
      // first chance to act on a map or draft finished after M2's last trip.
      const prior=MBeam.offered(m)[0],a=prior?MBeam.candidate(s):MBeam.propose(s,m.projects[i]);
      for(const t of MBeam.offered(m))choices.push(choice('crystal:'+t.id,t.name+'に挑戦する',t.description));
      const text=prior?'修論の続きを進める？　前に話した物質も選べるよ。':
        a?'博士では、'+a.name+'の結晶も使えるよ。修論で気になったところを掘り下げるのもいいね。':
        MBeam.remaining(m).length?(MBeam.discussed(m,m.projects[i])?'修論の続きを進めよう。次の測定で、どこをもう少し詳しく見たい？':
          '修論の続きから始めよう。フェルミ面か論文の初稿ができたら、次の物質も相談しよう。'):
        'ひと通り測ったね。修論と同じ物質で研究を続けよう。今度はどこを詳しく見たい？';
      if(pending)Object.assign(pending,{text,choices,title:'博士課程の試料'});
      else MX.ask(s,'prof',text,choices,'lab','博士課程の試料');
      return;
    }
    if(m.lab==='home'&&s.flags?.special)
      choices.push(choice('start:pressure','特別テーマ　'+topics.pressure[0],'超難しい　'+topics.pressure[4]));
    choices.push(choice('challenge','新しいテーマに挑戦する',MX.labs[m.lab]+'で、別の物質や手法を試す。'));
    clarifyPressure(m,choices);
    MX.ask(s,'prof','修論の最後に書いた「今後の課題」、覚えてる？　あの続きを自分でやるのもいいし、前から気になってたこと、ここで始めてみてもいいよ。',choices,'lab','博士課程の研究テーマ');
  }
  function continueDoctor(s,i){
    const m=s.m,p=m.projects[i];
    if(!m.doc||!p||locked(s,p)||m.projects.some(doctoral))return;
    p.doctoralContinuation=true;
    // A submitted paper keeps all its figures and its own review history.
    // Only the editor changes to the next manuscript.
    const prior=m.papers.findIndex(a=>a.first&&a.project===i&&['review','major','minor','accepted','published'].includes(a.status));
    if(prior>=0){
      p.priorManuscript=prior;
      if(m.selection)delete m.selection[i];
    }
    delete p.writingHint;
    delete p.repeatHint;
    delete p.submissionDiscussed;
    if(p.kind!=='arpes')delete p.topicDiscussed;
    open(s,i);
    m.paperFocus=i;
    return p;
  }
  const nmrNext=p=>p.key==='current'?'電流の向きを反転すると、共鳴線はどう動くかな？　温度を変えて比べてみよう。':
    p.key==='splitting'?'二本の共鳴線の間隔は、温度によってどう変わるかな？':
    '共鳴線と緩和率、次はどっちから攻めてみる？';
  function extend(s,i){
    const p=continueDoctor(s,i);
    if(!p)return;
    const plan=p.kind==='arpes'?'今度はどの方向を、何ケルビンで測る？　次の出張までに絞っておこう。':
      p.kind==='nmr'?nmrNext(p):
      p.kind==='ac'?'反磁性が出始めるところ、磁場を変えて追いかけてみようか。':
      '修論の図を見返して、いちばん測定点の足りないところに印をつけてみよう。';
    MX.say(s,'prof',plan+'　修論の図と新しい結果を、同じノートで見比べていこう。','lab','修論のその先');
  }
  // One experiment per physical condition. Quality and retries do not
  // change the denominator. Count only measurements from this degree.
  function experimentOptions(p){
    const options=[];
    if(p.kind==='arpes'){
      for(const direction of MEvents.beamDirections)for(const temperature of MEvents.beamTemps)
        options.push({mode:'arpes',direction,temperature});
    }else if(sweep(p)){
      for(const temperature of sweepTemps)options.push({sweep43:true,mode:methods(p)[0],temperature});
    }else if(p.key==='pressure'){
      for(const pressure of pressures)options.push({field:0,mode:'resist',sample:'A',pressure});
    }else if(p.key==='synth'){
      for(const mode of methods(p))options.push(crystalSettings(mode));
    }else for(const mode of methods(p))for(const field of fieldOptions(p,mode))
      for(const sample of hasSamples(p)?['A','B']:[undefined])options.push({mode,field,sample});
    return options;
  }
  function experimentCoverage(p,m){
    const options=experimentOptions(p);
    // A Ver.44 resistance run already counts towards testing both probes.
    // Preserve its recorded field for the notebook, repeats and review.
    const identity=d=>p.key==='synth'&&d.crystal44&&d.mode==='resist'&&d.field===weakField?
      conditionKey({...d,field:0}):conditionKey(p.rangeTest?{...d,fixedRange:false}:d);
    const missing=new Set(options.map(identity)),total=missing.size;
    for(const d of p.data)if(!d.unknownField&&d.w>(m.doc?104:0)&&d.w<=m.w)missing.delete(identity(d));
    return {measured:total-missing.size,total};
  }
  function coveredMost(p,m){
    if(!p.data.length)return false;
    const {measured,total}=experimentCoverage(p,m);
    return total>0&&measured*2>=total;
  }
  function submittedHere(m,p,a){
    if(!a.first||a.project!==m.active||a.status==='draft')return false;
    if(a.sent!=null){
      if(a.sent<=(m.doc?104:0)||a.sent>m.w)return false;
    }else if(!['review','major','minor','accepted','published'].includes(a.status))return false;
    if(p.origin!=='b4')return true;
    // A continuation may reuse old figures. At least one of the submitted
    // traces (including those in a comparison) must be new graduate work.
    const graduate=w=>w>0&&w<=(a.sent??m.w);
    return a.figures?.some(f=>f.phase?graduate(f.measured):MPaper.sources(p,f).some(d=>graduate(d.w)));
  }
  function topicMilestone(s,p=current(s)){
    const m=s.m;
    if(!p||p.pending||m.w>=MX.limit(m))return '';
    // Each crystal has its own map and draft. A notebook reopened after
    // graduation can complete its first map even if D1 began in another.
    if(m.lab==='beam'){
      if(p.kind!=='arpes'||!MEvents.beamAhead(s)||!MBeam.remaining(m).length)return '';
      return MBeam.hasSurface(p)?'surface':'';
    }
    // In the other experimental labs only the latest study unlocks a topic.
    if(p!==latestStudy(m))return '';
    if(m.doc?!doctoral(p):p.origin!=='master'&&!(m.lab==='home'&&p.origin==='b4'))return '';
    if(m.papers.some(a=>submittedHere(m,p,a)))return 'paper';
    return coveredMost(p,m)?'measurements':'';
  }
  function offer(s,first=false,milestone=first?'':topicMilestone(s)){
    if(first&&s.m.lab==='beam')return s.m.doc?enterDoctor(s):undefined;
    if(!first){
      if(!milestone)return;
      const p=current(s);
      if(milestone==='surface')return MBeam.menu(s,p,null,'list');
      if(s.m.papers.some(a=>submittedHere(s.m,p,a)))p.submissionDiscussed=true;
      p.topicDiscussed=true;
    }
    const choices=labOptions(s).map(k=>({
      id:'sci:start:'+k,
      label:first&&firstMeeting(s.m)&&k==='nmr'?firstNmrLabel:(k==='pressure'&&s.flags?.special?'特別テーマ　':'')+topics[k][0],
      desc:['','易しい','標準','難しい','超難しい'][topics[k][2]]+'　'+
        (k==='ac'&&!reusesSample(s.m,k)?acDescription:topics[k][4])
    }));
    if(s.m.doc){
      choices.push(first?choice('reconsider','修論の続きも考えたい'):choice('stay','今のテーマを続ける'));
      clarifyPressure(s.m,choices);
      MX.ask(s,'prof','どれから始めたい？　前のノートも取ってあるから、途中の原稿や査読の返事はいつでも続きができるよ。',choices,'lab','新しい研究テーマ');
      return;
    }
    if(!first&&milestone==='measurements'&&current(s).key==='synth'){
      choices.unshift({id:'sci:stay',label:'今のテーマを続ける'});
      MX.ask(s,'prof',synthesisOffer(current(s)),choices,'lab','研究テーマ');
      return;
    }
    if(!first)choices.push({id:'sci:stay',label:'今のテーマを続ける'});
    if(first&&s.m.lab==='home')choices.push({id:'sci:start:continue',label:'やっぱり卒研を引き継ぐ'});
    const progress=milestone==='paper'?'論文も投稿できたね。':'いろんな条件で測れたね。';
    MX.ask(s,'prof',first?topicQuestion(s.m):s.m.lab==='beam'?'次のビームタイム、別の物質も持っていく？　今の試料で気になるところを詰めてもいいよ。':progress+'この先、もう少し掘り下げる？　新しいテーマを始めても、ここまでのデータは使えるよ。',choices,'lab','研究テーマ');
  }
  // Allocate a single shared-instrument closure per academic year.
  // Resolve it at the start of the month, never retroactively on load.
  const reserved=(m,owner)=>!!(owner?.pending||owner?.accumulating)&&owner.nmrStart===m.w-1;
  function machineBusy(s,owner){
    const m=s.m;
    return !!m&&['home','macro'].includes(m.lab)&&m.booked?.[m.y]===m.month&&!reserved(m,owner??current(s));
  }
  const usesSlot=new Set(['measure','repeat','mag','resist','t1','spectrum','fine','develop','calibrate','xrd']);
  function machineSchedule(s){
    const m=s.m;
    if(m.lab==='beam'||m.week!==1||m.month<5||m.month>10)return;
    m.booked??={};
    if(m.booked[m.y])return;
    // Old saves did not date a first half. Give them one continuation slot.
    // A paused acquisition keeps its data but cannot hold the machine forever.
    const continuing=[...m.projects,...m.papers].filter(p=>p.pending||p.accumulating);
    for(const p of continuing)p.nmrStart??=m.w-1;
    const held=continuing.some(p=>reserved(m,p));
    if(m.month<10 && (held||MX.roll(s)>=1/(11-m.month)))return;
    m.booked[m.y]=m.month;
    if(held){
      MX.say(s,'me','今月はもう空きがない。先週押さえたNMRの後半だけは、今週のうちに測っておこう。','lab','装置の予約表');
      return;
    }
    MX.say(s,'me','……あれ、月末まで全部名前が入ってる。今月はマシンタイムが埋まってるから、実験できないなあ。','lab','装置の予約表');
    const p=current(s),pending=p?.data.some(d=>!d.analyzed);
    MX.say(s,m.doc?'prof':m.lab==='home'?(m.y===1?'mio':'ritsu'):'mE0',
     pending?'この前のデータ、まだちゃんと見てなかったよね。先に図にしとくと、来月どこを測るか決めやすいよ。':
     p?.figs.length>=3?'来月の枠は押さえといたよ。今のうちに、手元の図を並べて原稿の流れを考えてみたら？':
     '来月の枠は取れたよ。今のうちに試料の準備と、読みかけの論文を片づけとこか。','room');
  }
  function synthesisOffer(p){
    return '自分で育てた結晶、低温まで測れたね。'+synthesisWriting(p)+'　別のテーマも相談できるよ。';
  }
  function synthesisWriting(p){
    const plotted=mode=>p.figs.some(f=>(f.mode||p.data[f.data]?.mode)===mode);
    const measured=mode=>plotted(mode)||p.data.some(d=>d.mode===mode);
    const r=plotted('resist'),g=plotted('mag');
    if(r&&g)return '抵抗と磁化の図を並べて、抵抗が下がり始める温度と反磁性が現れる温度を比べてみようか。';
    if(measured('resist')&&measured('mag'))return 'まずは'+(r?'磁化':g?'抵抗':'抵抗と磁化')+'のデータを解析しよう。図がそろったら、変化の始まる温度を比べてみようか。';
    if(measured('resist'))return (r?'抵抗の図ができたね。':'まずは抵抗の温度変化を図にしよう。')+'次は磁化を測って、結晶のどのくらいが超伝導になっているかも確かめよう。';
    if(measured('mag'))return (g?'磁化の図ができたね。':'まずは磁化の温度変化を図にしよう。')+'次は抵抗を測って、ゼロになる温度を探してみよう。';
    return 'まずは結晶の回折パターンを確認して、次にどの物性を測るか決めよう。';
  }
  function week(s){
    if(s.m.lab==='theory')return;
    machineSchedule(s);
    const m=s.m;
    if(m.lab==='home'&&current(s)?.wingCandidate)MSpectra.discussWing(s,current(s));
    if(m.w===1){
      if(m.lab==='home')MX.ask(s,'prof','卒論を書いてるとき、もう少し測ってみたかったところ、ある？　卒研を続けてもいいし、違う測定を覚えるのもいいと思うよ。',[
        {id:'sci:start:continue',label:'引き継ぐ',desc:(m.projects[0].kind==='nmr'?'使い慣れた装置で測定を続ける。':'')+(s.research?.submitted?'投稿済みの研究を発展させる。':'卒研の図を引き続き使える。')},
        {id:'sci:change',label:'変えたい',desc:'新しい測定法や物質を選ぶ。'}],'lab','修士の研究テーマ');
      else if(m.lab==='macro')offer(s,true);
      else MX.say(s,'prof','まずはトポロジカル絶縁体で、電子のエネルギーと波数の関係を見てみようか。角度分解光電子分光、略してARPESやね。最初の出張は5月第3週から2週間。それまでにへき開の練習をしよう。','lab','量子ビーム研');
      return;
    }
    const p=current(s);
    if(p?.inquiry&&!m.force)finishInquiry(s,p);
    // Suggest once per notebook and keep the thesis season clear. Players
    // who stay can still return to the same choice from either research menu.
    if(!p||p.submissionDiscussed||m.force||m.meetings?.facility===m.w)return;
    // D3 has a final spring and summer beam slot before writing starts in
    // September. A later year can also have new slots following a deferral.
    if(m.doc?m.doc.degree?.passed||m.y>=5&&(m.month<4||m.month>=9):m.w>=85)return;
    const milestone=topicMilestone(s);
    // Normally the proposal follows the map in the analysis results.
    // Catch up once for a save made before that prompt existed.
    if(milestone==='surface'&&!MBeam.discussed(m,p)&&MBeam.menu(s,p))return;
    if(m.lab==='beam'&&p.kind==='arpes'){
      // A save made between finishing and submitting a pre-114 draft.
      const draft=MPaper.manuscript(m,m.active);
      if(draft?.status==='draft'&&draft.progress===4&&!draft.sent&&MBeam.afterDraft(s,draft))return;
    }
    // Other labs still wait for a first-author submission.
    if(!m.papers.some(a=>submittedHere(m,p,a))){
      const beam=m.lab==='beam'&&p===latestStudy(m)&&!p.pending&&(m.doc?doctoral(p):p.origin==='master');
      if(!p.writingHint&&(milestone==='measurements'||beam&&coveredMost(p,m))){
        if(globalThis.MPaper&&MPaper.hasPriorPaper(m,m.active)){
          const figures=MPaper.recommended(p,s);
          const reason=MPaper.followupBlock(m,m.active,MPaper.manuscript(m,m.active),figures);
          if(reason||!MPaper.ready(p,figures)){
            if(reason&&!p.repeatHint&&p.data.some(d=>d.w>(doctoral(p)?104:0)&&d.analyzed)){
              p.repeatHint=true;
              MX.say(s,'prof','前報にない成果を加えよう。測定条件や精度を変えてみる？　同じ条件で測った図を重ねて、再現性を示すのもいいね。','room',doctoral(p)?'修論の先の測定':'前報の先の測定');
            }
            return;
          }
        }
        p.writingHint=true;
        const focus=p.key==='synth'?synthesisWriting(p):
          beam?'同じ方位で温度を変えた図を並べて、どのバンドを追うか決めようか。':
          p.kind==='nmr'?'一番見せたい変化が分かる図を選んで、比較に必要な条件を確認しようか。':
          'まずは結論を一行で書いて、それを支える図を選んでみようか。';
        MX.say(s,'prof','測定データもそろって来たね。そろそろ論文にまとめましょう。'+focus,'room','論文にまとめよう');
      }
      return;
    }
    if(!milestone||milestone==='surface')return;
    if(m.doc){
      p.submissionDiscussed=true;
      p.topicDiscussed=true;
      m.doc.nextStudy=true;
      const question=p.key==='synth'?'育てた結晶、ほかには何を測ってみたい？':p.kind==='arpes'?'次のビームタイム、どの結晶を持っていく？':
        sweep(p)?'もう一度測るなら、どの温度から始める？':p.kind==='nmr'?'もう一度測るなら、どの磁場から始める？':'次に装置が空いたら、何を測ろうか？';
      if(milestone==='paper')MX.say(s,'me','論文を投稿したら、ひと息つけると思ってた。なのに、結論の最後の一行がずっと気になってる。','room','論文の続き');
      MX.ask(s,'prof',question+'　ここまでの結果を、別の切り口で調べても面白そうやね。',[
        choice('stay','今のテーマを掘り下げる','別の研究は、あとで「実験」や「解析・文献」から相談できる。'),
        choice('nextStudy','新しいテーマを相談する','別の物質や測定法で何ができるか聞く。')
      ],'room','次の研究をどうする？');
    }else offer(s,false,milestone);
  }
  const topicLabel=p=>doctoral(p)?'博士':p.origin==='b4'?'卒研':'修士';
  const locked=(s,p)=>p.origin==='b4'&&s.m.lab!=='home';
  // Precision changes the resolution, not the physical condition. Keep each
  // trace for comparison, but only credit the strongest figure per condition.
  function conditionKey(d){
    if(d.theory)return MTheory.conditionKey(d);
    const mode=d.mode??d.nmrMode??d.method;
    if(d.sweep43)return [mode,'sweep43',d.temperature].join('|');
    if(mode==='arpes'){
      // Early facility saves kept the scan direction and temperature in the title.
      const old=d.title?.match(/(Γ–M|Γ–X|X–M)・([0-9.]+) K/);
      return [mode,d.direction??old?.[1],d.temperature??old?.[2]].join('|');
    }
    return [mode,d.sample,d.field??d.fieldT,d.pressure,d.strain,d.currentMA,!!d.fixedRange].join('|');
  }
  // Keep only unfinished runs. A different experiment must neither use nor
  // erase the time saved by the earlier setup. Old saves kept one NMR failure.
  function retryRuns(p){
    if(p.retryRuns)return p.retryRuns;
    return p.kind==='nmr'&&p.retry&&!p.pending&&p.lastConfig?.mode?[p.lastConfig]:[];
  }
  // The count of thesis results uses the physical condition alone. A
  // completed acquisition or a one-week retry must also match its grid.
  const precisionRank=d=>Number(!!d.fine)+2*Number(!d.sweep43&&!!d.refineGrid);
  const samePrecision=(a,b)=>precisionRank(a)===precisionRank(b);
  const sameRetry=(run,c)=>conditionKey(run)===conditionKey(c)&&samePrecision(run,c);
  function shortRetry(p,c){
    return retryRuns(p).some(run=>!c||sameRetry(run,c));
  }
  function updateRetries(p,c,ok){
    if(p.kind!=='nmr')return;
    const runs=retryRuns(p).filter(run=>!sameRetry(run,c));
    if(!ok)runs.push({...c});
    if(runs.length)p.retryRuns=runs;
    else delete p.retryRuns;
  }
  // The submitted B4 study and its continuation have separate paper editors,
  // but still study the same specimen. Never merge unrelated notebooks by name.
  function thesisStudy(m,i){
    const p=m.projects[i],root=m.projects[0];
    return p?.key==='continue'&&root?.origin==='b4'&&p.kind===root.kind?0:i;
  }
  // Match the study behind the result, not the notebook of the opening slide.
  // Unrelated specimens may have exactly the same experimental settings.
  function sameTopic(m,a,b){
    if(a===b)return true;
    const p=m.projects?.[a],q=m.projects?.[b];
    if(!p||!q)return false;
    if(p.kind==='theory'&&q.kind==='theory')
      return !!p.key&&p.key===q.key&&!!p.strainStudy===!!q.strainStudy;
    return thesisStudy(m,a)===thesisStudy(m,b);
  }
  // A thesis may combine the B4 notebook and its graduate continuation.
  // Use this identity without changing the student's D1 project selection.
  function thesisSubject(m,i){
    const t=m.thesis,ids=t?.projects?.length?t.projects:[t?.project];
    return !!m.projects[i]&&ids.some(j=>Number.isInteger(j)&&sameTopic(m,i,j));
  }
  const thesisKey=(m,i,d)=>thesisStudy(m,i)+'|'+conditionKey(d);
  function thesisRepeat(s,i,d,plotted=false){
    const m=s.m,key=thesisKey(m,i,d);
    return m.projects.some((p,j)=>!locked(s,p)&&thesisStudy(m,j)===thesisStudy(m,i)&&
      (plotted?thesisFigures(s,j).some(f=>thesisKey(m,j,p.data[f.data])===key):
        p.data.some(r=>r.w>0&&thesisKey(m,j,r)===key)));
  }
  // Deduplicate within the selection. A higher-level figure in a notebook
  // the player did not select must never displace a chosen figure.
  function thesisGroups(s,indices,through=Infinity){
    const m=s.m,best=new Map(),controls=new Map(),groups=new Map();
    for(const i of indices??m.projects.keys()){
      const p=m.projects[i];
      if(!p||locked(s,p))continue;
      for(const f of p.figs){
        if(f.phase||!Number.isInteger(f.data))continue;
        const d=p.data[f.data];
        if(!d?.analyzed||!(d.w>0)||d.w>through)continue;
        const key=thesisKey(m,i,d),old=best.get(key)?.f;
        if(!old||old.lv<f.lv||f.beam44&&!f.derived&&old.lv===f.lv)best.set(key,{i,f});
        // Keep the strongest A and B on each grid until we know which
        // grids both samples share. Precision never adds a thesis result.
        if(!['A','B'].includes(d.sample)||d.sweep43||!['ac','resist','mag'].includes(d.mode))continue;
        const control=thesisKey(m,i,{...d,sample:''}),rank=precisionRank(d);
        if(!controls.has(control))controls.set(control,new Map());
        const grids=controls.get(control);
        if(!grids.has(rank))grids.set(rank,{});
        const pair=grids.get(rank);
        if(!pair[d.sample]||pair[d.sample].f.lv<f.lv)pair[d.sample]={key,i,f};
      }
    }
    for(const grids of controls.values()){
      let chosen;
      for(const [rank,{A,B}] of grids){
        if(!A||!B)continue;
        const level=A.f.lv+B.f.lv;
        if(!chosen||level>chosen.level||level===chosen.level&&rank>chosen.rank)chosen={A,B,level,rank};
      }
      if(chosen){
        best.set(chosen.A.key,chosen.A);
        best.set(chosen.B.key,chosen.B);
      }
    }
    for(const {i,f} of best.values()){
      if(!groups.has(i))groups.set(i,[]);
      groups.get(i).push(f);
    }
    return groups;
  }
  function thesisFigures(s,index,through=Infinity){
    const indices=index==null?undefined:Array.isArray(index)?index:[index];
    return [...thesisGroups(s,indices,through).values()].flat();
  }
  // Use exactly the same study and condition as the thesis.
  // Preserve a repeat for verification; resolution alone is not a new result.
  function thesisNote(s,p,d){
    const m=s.m;
    if(!d||m.doc||m.y!==2||m.thesis?.submitted||m.thesis?.failed||m.career?.deferred||m.career?.noDegreeJob)return '';
    const n=thesisFigures(s).length;
    if(n>=2)return '';
    if(locked(s,p)||d.w===0)return '卒研のデータは修論の枚数に含まれません。';
    const key=conditionKey(d);
    const project=m.projects.indexOf(p);
    if(thesisRepeat(s,project,d,true))
      return '同じ条件の図があるため、修論の枚数は増えません。';
    if(d.w==null){
      const i=p.data.findIndex(raw=>raw.w>0&&!raw.analyzed&&conditionKey(raw)===key);
      if(i>=0)return '測定'+(i+1)+'と同じ条件です。未解析のデータがあるので、測り直しても修論では合わせて1枚です。';
      if(thesisRepeat(s,project,d))return '卒研の元テーマと続編で同じ条件のデータがあるため、修論では合わせて1枚です。';
    }
    return '修論の図・'+(n+1)+'枚目の候補';
  }
  // Inspect the actual weekly action, including a manual field selection
  // or an NMR retry, without consuming a roll or changing the defaults.
  function plannedMeasurement(s,action){
    if(!/^sci:(measure|repeat|mag|resist|t1|spectrum|fine)$/.test(action.id))return;
    const p=current(s),config=completeSettings(p,{...(p.pending||action.config||settings(p,action.id.split(':')[1]))});
    const repeat=thesisRepeat(s,s.m.active,config);
    return {config,repeat,weeks:p.kind==='nmr'&&!p.pending&&!shortRetry(p,config)?2:1};
  }
  // Stage names belong to the notebook. The weekly bubble needs a line of its own, without menu badges.
  const development={
    pressure:[
      {
        label:'セルの動作確認',
        plan:'まずは高圧セルのピストンが滑らかに動くか確かめよう。',
        issue:'あれ、ピストンが途中で引っかかる。少し斜めに入ってるのかな？',
        retry:'今度はピストンがまっすぐ入るように、セルを組み直してみよう。',
        done:'よし、ピストンが最後まで滑らかに動いた！　これなら圧力をかけられそうだ。'
      },
      {
        label:'圧力計の校正',
        plan:'圧力計の読みがどれくらいずれているか、基準の値と比べてみよう。',
        issue:'同じ圧力に戻したのに、さっきと値が違うな。どこでずれたんだろう？',
        retry:'基準点を取り直して、もう一度圧力計を校正しよう。',
        done:'圧力を上げても下げても、基準の値とよく合ってる。あとは冷やしたときだな。'
      },
      {
        label:'低温での圧力の確認',
        plan:'セルを冷やすと、圧力はどれくらい変わるんだろう？　標準試料の転移温度から調べてみよう。',
        calibrated:'圧力計の校正も済んだ。もう一度冷やして、標準試料の転移がはっきり見えるか確かめよう。',
        issue:'標準試料の転移がぼやけてるな。圧力が均一にかかっていないのかも。',
        retry:'圧力が均一にかかるように調整して、もう一度冷やしてみよう。',
        done:'標準試料の転移がはっきり見えた！　これで低温でも圧力がわかる。やっと装置が完成した！'
      }
    ],
    current:[
      {
        label:'電流源と試料回路の動作確認',
        plan:'電流源をつないで、試料に狙いどおりの電流が流れるか確かめよう。',
        issue:'電流が安定しないな。端子のどこかで接触が悪いのかな？',
        retry:'端子の接触を一つずつ確かめてから、もう一度電流を流してみよう。',
        done:'設定したとおりに電流が流れてる。向きを逆にしても安定してるな。'
      },
      {
        label:'測定パルスと通電の同期',
        plan:'電流が流れている間にNMRのパルスが出るように、タイミングを合わせよう。',
        issue:'あれ？　パルスが出る頃には、もう電流が切れてる。',
        retry:'少し早めにパルスを出してみよう。これで電流が流れている間に測れるかな？',
        done:'波形を重ねてみると、電流が安定している間にパルスが出てる。うまくいった！'
      },
      {
        label:'電流による発熱の見積もり',
        plan:'電流を流すと、試料の温度はどれくらい上がるんだろう？　温度計を見ながら試してみよう。',
        calibrated:'パルスの間隔を変えたから、繰り返し電流を流しても熱がこもらないか確かめよう。',
        issue:'同じ電流を流しても、毎回温度の上がり方が違う。まだ試料が冷え切ってないのかな？',
        retry:'試料が元の温度に戻るまで待ってから、もう一度電流を流してみよう。',
        done:'どのくらい温度が上がるか、ようやくつかめた。これで電流を流しながらNMRを測れるぞ！'
      }
    ],
    piezo:[
      {
        label:'歪みセルの組み立て',
        plan:'結晶にまっすぐ力がかかるように、試料台の向きをそろえて歪みセルを組み立てよう。',
        issue:'試料台が少し傾いてる。このまま引っ張ると結晶が割れそうだ。',
        retry:'試料台をいったん外して、傾かないように取り付け直そう。',
        done:'よし、試料台がまっすぐにそろった。これなら結晶をねじらずに引っ張れそうだ。'
      },
      {
        label:'歪みゲージの校正',
        plan:'セルを少しずつ動かして、実際に伸びた長さと歪みゲージの読みを比べてみよう。',
        issue:'電圧をかけていないのに、ゲージの値がふらつくな。配線のせいかな？',
        retry:'配線を見直して、ゲージの値が落ち着いたら校正をやり直そう。',
        done:'ゲージの読みから、どれくらい伸び縮みしたかわかるようになった。'
      },
      {
        label:'低温での歪み伝達の確認',
        plan:'冷やしても試料にちゃんと歪みが伝わるかな？　低温でセルを動かしてみよう。',
        calibrated:'今度はゲージの値を見ながら、低温で試料にどれくらい歪みが伝わるか調べよう。',
        issue:'冷やしたら、セルを動かしても試料にほとんど歪みが伝わらない。接着が甘かったのかな？',
        retry:'試料を貼り直して、低温でも歪みが伝わるか確かめよう。',
        done:'冷やしても、セルの動きに合わせて試料が伸び縮みしてる。ようやく装置が完成した！'
      }
    ]
  };
  const devSteps=p=>development[p.key]||[];
  const developmentStart={
    pressure:'試料の配線はこれでよし。次はいよいよ高圧セルを組んでみよう。',
    current:'コイルの準備ができた。次は試料に電流を流す回路を組もう。',
    piezo:'試料の準備ができた。次は、この小さな結晶を伸び縮みさせる装置を組もう。'
  };
  const calibrations={
    piezo:['引張と圧縮を往復して校正','同じ電圧でも、伸ばすときと縮めるときで歪みが違うんだ。ゲージの値を見ながら調整しよう。'],
    current:['通電による昇温を詳しく調べる','電流を切っても、温度が戻るまで少しかかるんだな。温度の記録をもとにパルスの間隔を決め直した。'],
    pressure:['低温で圧力計を再校正','冷やすと、室温で合わせた圧力から少しずれるんだな。低温での値に合わせて圧力計を校正し直した。']
  };
  const sameSetting=(a,b)=>samePrecision(a,b)&&(a.sweep43||b.sweep43?
    !!(a.sweep43&&b.sweep43&&a.temperature===b.temperature):
    !a.unknownField&&!b.unknownField&&a.field===b.field&&a.mode===b.mode&&
    a.pressure===b.pressure&&a.strain===b.strain&&a.currentMA===b.currentMA&&!!a.fixedRange===!!b.fixedRange);
  const alternateSample=(p,b)=>p.kind==='resist'&&p.data.some(a=>a.sample&&a.sample!==b.sample&&sameSetting(a,b));
  const bothSamples=p=>p.data.some(b=>b.sample==='B'&&alternateSample(p,b));
  const has=(s,id)=>MLife.has(s,id);
  const use=(s,id)=>MLife.use(s,id);
  const equipped=(s,id)=>!!s.m.doc&&has(s,id);
  // One note, at the bench, after the player has seen the old catalogue.
  // Use the instrument that actually helped this run. Do not roll an event
  // separately, or insert any extra pauses on subsequent measurements.
  function catalogue(s,id){
    const m=s.m;
    if(!equipped(s,id)||m.doc.catalogued||m.w<109)return;
    m.doc.catalogued=id;
    const note={
      amp:'小さい信号を拾えた。前の波形も隣に貼っておく',
      scope:'試料の表面に傷がないか、照明を横から当てて見てみる',
      logger:'温度も一緒に記録する。あとで何時のデータか迷わずに済む',
      station:'再解析する前の図も残す。信号の拾い方で違って見える'
    }[id];
    MX.say(s,'me','「'+note+'」と、カタログの余白に書き足した。先輩の赤い三重丸の、すぐ下に。','lab','カタログの余白');
    MX.say(s,'me','誰かに「これがいいよ」って言うの、意外と怖いな。……最後にもう一行。「迷ったら、うちのを使ってみて」。','lab','次にここを開く人へ');
  }
  const tired=s=>.6*Math.max(0,34-s.energy);
  const stylePoints=s=>s.m.styleOn?({'慎重':6,'マイペース':-4}[s.player?.personality]||0):0;
  const tip=(p,kind)=>p.tips?.[kind]?.bonus||0;
  const researchKind={analysis:'解析',read:'文献調査',prep:'準備',develop:'装置開発',measure:'測定',synth:'合成',check:'精査'};
  function styleInfo(s,page){
    const key=s.player?.personality;
    const note=Research.styleDescription(key,page==='research');
    return note?{key,note,on:!!s.m.styleOn}:null;
  }
  function applyStyle(s,kind){
    if(!s.m.styleOn)return;
    const key=s.player?.personality;
    if(key==='好奇心旺盛')MX.gain(s,['analysis','read','check'].includes(kind)?'exp':'analysis',2);
    if(key==='社交的'){
      const people=MSocial.members(s).filter(a=>/^[MD]/.test(a.year)||a.year==='B4');
      const a=people[s.m.w%people.length];
      if(!a)return;
      MX.bond(s,a.id,2);
      if(s.m.lastStudyPartner!==a.id){
        const line=['この前のノートも持ってきたよ。ちょっと見比べてみる？','一人で見てると、同じところで引っかかるんよね。交代してみよっか。','今のところ、もう一回聞いてもいい？　私も気になってて。'];
        MX.say(s,a.id,line[s.m.w%line.length],'lab','隣の席から');
        s.m.lastStudyPartner=a.id;
      }
    }
    MX.gain(s,'energy',key==='マイペース'?2:key==='社交的'?-1:-2);
  }
  function mentor(s,p,kind){
    if(s.m.doc||s.m.y>2||!s.m.social)return;
    const seniors=MSocial.members(s).filter(a=>a.year==='ポスドク'||/^D\d/.test(a.year)||s.m.y===1&&a.year==='M2');
    if(!seniors.length)return;
    const n=p.timesHelped?.[kind]||0;
    const r=MX.roll(s.m.helpRandom??={seed:(s.seed^0x3e69fa24)>>>0});
    if(n&&r>(s.m.y===1?.85:.75))return;
    const who=seniors[Math.floor(r*seniors.length)];
    (p.timesHelped??={})[kind]=n+1;
    (p.tips??={})[kind]??={who:who.id,bonus:(s.bonds[who.id]||0)>=40?12:8};
    const hints={
      prep:p.kind==='arpes'?'前の出張で撮った写真、ここにあるよ。結晶の向きと、取り付けたときの目印を一緒に確認しとこう。':'先にここだけ確かめると、全部やり直さずに済むよ。私も最初は何度もやったなあ。',
      develop:'前にうまくいったときの記録があるよ。今の装置とどこが違うか、一緒に見てみようか。',
      measure:p.kind==='arpes'?'次は本番の前に短いスキャンを一本取ろう。前のデータと比べる場所、印をつけとくね。':'次は最初の数点だけ取ったところで、前にうまくいった日の記録と比べてみよう。',
      analysis:p.kind==='nmr'?'まず一番きれいな信号だけで合わせてみよう。そのとき決めた値を出発点にすると、ずっと楽だよ。':'いきなり全部の点で合わせると、どこが変か見えにくいよ。ここを拡大して、もう一度やってみよう。',
      synth:'同じ原料を使ったときのノート、まだ残ってたよ。次の仕込みの前に比べてみる？',
      read:'最初から全部読まなくても大丈夫。まず、この図と説明を行き来してみて。どんな条件で測ったか見えてくるよ。',
      check:'先に、何と何を比べれば判断できるか、ノートの余白に書いてみようか。'
    };
    MX.say(s,who.id,n%2?'前のノート、貸してみて。……あ、ここまでは合ってるよ。続きを一緒に追ってみようか。':hints[kind],'lab','次の'+researchKind[kind]+'に向けて');
    MX.bond(s,who.id,1);
  }
  function consume(s,p,kind,config){
    if(kind==='measure'&&originalTip(s,p,config))delete p.originalPlan;
    else if(p.tips)delete p.tips[kind];
    Research.spendIdea(p,kind);
    applyStyle(s,kind);
  }
  const idea=(p,kind)=>Research.readingIdeas(p).includes(kind)?8:0;
  // The standard sweep uses the lowest field, sample A and normal spacing.
  // Conditions such as a stronger field, T1 or a fine grid retain their own costs.
  function baseline(s,p,config){
    const floor=.82-.10*p.difficulty;
    const practice=100*Research.experimentBase(floor,s.stats.exp,150);
    return clamp(42,Math.round(practice-tired(s)+Math.min(12,p.reading*2)+p.miss*12+
      (p.kind==='arpes'?p.prep*6:0)+(originalTip(s,p,config)?.bonus||tip(p,'measure'))+idea(p,'measure')+stylePoints(s)+
      (globalThis.MSocial?.jointBonus?.(s,p)||0)),98);
  }
  const rate=(s,p,config)=>s.flags?.superEasy?100:Math.min(100,baseline(s,p,config)+(has(s,'luxkit')?20:has(s,'tools')?10:0));
  function remedy(p){
    const noise=p.retry==='noise';
    return noise?'周辺機器を点検':p.kind==='nmr'?'積算条件を調整':'温度の安定を待つ';
  }
  function measurementRate(s,p=current(s),config){
    if(s.flags?.superEasy)return 100;
    if(Number.isFinite(config?.successRate))return config.successRate;
    const boost=equipped(s,'amp')?15:0;
    if(!config||p.kind==='arpes')return Math.min(100,rate(s,p)+boost);
    const base=Math.round(100*Research.measurementChance(rate(s,p,config)/100,{
      method:config.mode,sample:config.sample,fieldT:config.field??(config.mode==='spectrum'?1:0),fixedRange:config.fixedRange,fine:config.fine
    }));
    if(!p.retry)return Math.min(100,base+boost);
    // Scale assistance near the ceiling so an easier retry needn't become certain.
    const risk=100-base;
    return Math.min(100,base+boost+(config.care==='fix'?Math.min(14,Math.ceil(risk*.50)):
       config.care==='ask'?Math.min(8,Math.round(risk*.28)):0));
  }
  function preparationOdds(s,p,kind,misses,penalty=0){
    if(s.flags?.superEasy)return 1;
    const base=Research.experimentBase(.91-.065*p.difficulty,s.stats.exp,120);
    const raw=base-penalty+.14*(misses||0)+(tip(p,kind)-tired(s)+stylePoints(s))/100;
    return clamp(.27,raw,.98);
  }
  function prepChance(s,p){
    const chance=preparationOdds(s,p,'prep',p.prepMiss,p.kind==='arpes'?.045*p.prep:0);
    return Math.min(1,chance+(equipped(s,'scope')?.2:0));
  }
  const developmentChance=(s,p)=>preparationOdds(s,p,'develop',p.devMiss);
  const verificationRate=(s,p)=>s.flags?.superEasy?100:clamp(35,66+Math.floor(s.stats.study/6)+tip(p,'check')+stylePoints(s)-Math.round(tired(s)),96);
  const synthRate=(s,p)=>s.flags?.superEasy?100:clamp(20,30+Math.min(10,Math.floor(s.stats.exp/12))+Math.min(8,Math.floor(s.stats.study/12))+
    (p.reading?5:0)+(p.advice?5:0)+(p.impurity?10:0)+(p.composition?10:0)+(p.heat?10:0)+(equipped(s,'scope')?15:0)+
    tip(p,'synth')+idea(p,'synth')+stylePoints(s)-Math.round(tired(s)),98);
  function workRate(s,p,kind){
    if(s.flags?.superEasy)return 100;
    const practice=Research.workOdds(s.stats[kind],p.difficulty);
    const adjusted=practice.success*100-tired(s)+tip(p,kind)+idea(p,kind)+stylePoints(s);
    return clamp(27,Math.round(adjusted*10)/10+(p.kind==='theory'?(kind==='analysis'?7*MLife.has(s,'thMonitor')+4*MLife.has(s,'thDual'):6*MLife.has(s,'thMatter')):0),98);
  }
  function outcome(s,p,kind){
    // A separate saved stream keeps a replot from shuffling deadlines and review reports.
    const rng=s.m.workRandom??={seed:Math.imul(s.seed^0x92db10ad,0x9e3779b1)>>>0};
    const draw=MX.roll(rng),chance=workRate(s,p,kind)/100;
    const great=Research.workOdds(s.stats[kind],p.difficulty).great;
    consume(s,p,kind);
    return draw>=chance?'miss':draw>=chance*(1-great)?'great':'pass';
  }
  // Use the same tool once, when the quoted probability becomes binding.
  // A switch in the inventory during accumulation only affects the next run.
  function reserveTool(s){
    // The flea-market kit still grants experience at guaranteed success.
    return use(s,'luxkit')?'luxkit':!s.flags?.superEasy&&use(s,'tools')?'tools':'';
  }
  function gainExp(s,p,ok,facility,tool,config){
    p.miss=ok?0:p.miss+1;
    if(p.kind!=='nmr')consume(s,p,'measure',config);
    MSocial.finishJoint?.(s,p,ok);
    if(!ok)mentor(s,p,'measure');
    const extra=tool==='luxkit'?2:Number(MX.has(s,'kit'));
    const base=facility?MBeam.practiceGain(s,ok?MX.int(s,9,12):5):ok?MX.int(s,3,5)+Math.max(0,p.difficulty-2):2;
    MX.gain(s,'exp',base+extra);
  }
  // Reuse the undergraduate experiment for both a normal sweep and a
  // reviewer's follow-up. Only the new acquisition belongs to the M notebook.
  function continuedData(s,p,settings){
    const raw=Research.continuationTrace(s,settings,p.data.length+s.m.w);
    if(!raw)return null;
    const {sample,field,mode,fine}=settings;
    const tag=(sample?'試料'+sample+'・':'')+field+' T'+(p.rangeTest?(settings.fixedRange?'・固定レンジ':'・自動レンジ'):'')+(settings.refineGrid?'（精密・追加点あり）':fine?'（精密）':'');
    if(mode==='resist'){
      const d={...settings,w:s.m.w,prep:p.prep,title:'電気抵抗・'+tag,xlabel:raw.xLabel,ylabel:raw.yLabel,points:raw.points};
      extractOnsets(d,p.rangeTest);
      d.observation=p.rangeTest?(settings.fixedRange?'レンジを固定した。自動で切り替えたときの段差が残っているか、重ねてみよう。':'自動レンジで測った。転移の少し上の段差は、レンジを固定しても見えるかな。'):
        d.anomaly!=null?'転移の高温側にも変化がある。卒研の曲線と重ねて、二つの変化がどんなふうに動くか見てみよう。':
        'この曲線では高温側にはっきりした段差は見えない。試料や磁場を確かめて、前の測定と比べよう。';
      return d;
    }
    if(mode==='spectrum'){
      return {...settings,w:s.m.w,prep:p.prep,title:'NMRスペクトル・'+tag,xlabel:raw.xLabel,ylabel:raw.yLabel,
        points:raw.points,originalSeries:AnalysisData.rawSeries(raw),material:'af',tn:raw.transitionK,tc:raw.transitionK,
        referenceMHz:raw.referenceMHz,nmrThermalVersion:raw.nmrThermalVersion,
        observation:'卒研のスペクトルと同じ温度で比べよう。低温で共鳴線が分かれ始めるのは何ケルビンだろう。'};
    }
    return MSpectra.recovery({...settings,w:s.m.w,prep:p.prep,material:'af',tn:raw.transitionK,tc:raw.transitionK,
      title:'磁化回復曲線・'+tag},raw.temperatureScans);
  }
  // The dialogue keeps only notebook references. Showing raw data must not
  // unlock a thesis panel or change the next trace selected for analysis.
  function measurementRef(s,p,...runs){
    return {project:s.m.projects.indexOf(p),indices:runs.map(d=>p.data.indexOf(d))};
  }
  function result(s,p,f,text=f.observation,title=f.title,actor='me',place='room'){
    const q=MX.say(s,actor,text,place,title);
    q.figure=figureRef(s,p,f);
    q.plotResult=true;
    return q;
  }
  function record(s,p,settings){
    const beam=p.kind==='arpes'&&MBeam.capture(p,settings,s.m.w);
    const d=beam||(settings.sweep43?MSweeps.capture(p,settings,s.m.w):
      (thermal(p)||p.key==='synth'&&settings.crystal44)?MThermal.capture(p,settings,s.m.w,s):
      (inherited(p)&&continuedData(s,p,settings))||newData(p,settings,s.m.w));
    p.data.push(d);
    if(p.kind==='ac')p.verified=acVerified(p);
    else if(p.kind!=='nmr'&&p.kind!=='arpes')p.verified=hasSamples(p)&&p.kind==='resist'?bothSamples(p):new Set(p.data.map(conditionKey)).size>=2;
    return d;
  }
  function newData(p,settings,w){
    if(p.kind==='nmr')return MSpectra.capture(p,settings,w);
    const {mode,sample,field,fine}=settings;
    const n=p.data.length;
    const magnet=p.key==='magnet', ac=p.kind==='ac', arpes=p.kind==='arpes';
    const synth=p.key==='synth',tc0=synth?(p.synthesisTc??3):3,hot=tc0===50;
    const t=magnet?4.2+field*.16:tc0/(1+field*(hot?.026:.59))+(!synth&&sample==='B'?.07:0);
    const value=p.key==='piezo'?(settings.strain??strains[n%strains.length]):0;
    const pressure=p.key==='pressure'?(settings.pressure??p.pressure??pressures[n%pressures.length]):undefined;
    // Absence of a transition is a measured result, not a fitted Tc of zero.
    const normal=pressure!=null&&(pressure<1||pressure>2);
    const tc=normal?null:p.key==='fieldpeak'?1.15+2.4*Math.exp(-((field-.6)**2)/.17)+(sample==='B'?.07:0):
      t+(p.key==='piezo'?Math.abs(value)*1.2:pressure===undefined?0:2.1375*(1-4*(pressure-1.5)**2)/(1+field*.59));
    let xlabel='温度 (K)', ylabel='規格化抵抗', caption='電気抵抗', observation='冷やすと、ここで抵抗がすっと落ちる。磁場を変えたら、この段差はどちらに動くだろう。';
    let f=x=>1/(1+Math.exp(-(x-tc)/(hot?.55:.085)))*(1+(hot?.003:.03)*(x-tc));
    if(pressure!==undefined)observation='圧力は'+pressure+' GPa。抵抗が転移直前の半分になる温度を読んで、ほかの圧力でも同じ基準を使おう。';
    if(normal){
      f=x=>.83+.0025*x*x+.004*pressure+(sample==='B'?.003:0);
      observation=(pressure===0?'常圧では':pressure+' GPaでは')+(fine?'0.1':'0.4')+' Kまで冷やしても抵抗が残った。圧力を変えたときの曲線と比べてみよう。';
    }
    if(p.key==='fieldpeak')observation='規格化抵抗が0.5になる温度に印を付けた。磁場を変えたら、印はどちらへ動くかな。';
    if(p.key==='piezo')observation=value===0?'歪みをかけていないときの転移が基準になる。引っ張ったときと縮めたとき、どちらへ動くかな。':'結晶を'+(value<0?'縮めて':'引き伸ばして')+'測った曲線だ。歪みをかけていないときの転移と重ねてみたい。';
    if(p.key==='metal'||p.key==='synth')observation='抵抗の落ち始めから、ほぼゼロになるまで少し幅がある。磁化が変わるのはどのあたりかな。';
    if(magnet){f=x=>.12+.16*x+.07*Math.max(0,x-tc);observation='よく見ると、ここで抵抗の傾きが変わる。同じ磁場で磁化も調べて、ピークの位置と比べたい。';}
    if(dualProbe(p)&&!synth&&mode==='resist'&&field===0)
      observation=(magnet?'抵抗の傾きが変わる。':'抵抗がすっと落ちた。')+'磁化と比べるなら、今度は両方とも'+fieldLabel(commonProbeFields(p)[0])+'で測ってみよう。';
    if(ac||mode==='mag'){
      caption=ac?'交流磁化率':'磁化（ZFC）';ylabel=ac?'χ′ (a.u.)':magAxis;
      f=magnet?x=>1/(1+Math.abs(x-tc)*.55):x=>-1/(1+Math.exp((x-tc)/(hot?.57:.09)));
      observation=ac?'交流磁化率の実部が低温で負の側に振れた。反磁性が出始める温度を、卒研の結果と比べてみよう。':
        magnet?'温めると磁化にピークが出た。M/H の最大値を1にして、抵抗の折れ曲がりと温度を比べよう。':
        '低温で反磁性が見える。最低温度での M/H の絶対値を1にそろえたから、曲線の深さより、変化する温度を比べよう。';
    }
    if(p.rangeTest){
      const base=f;
      f=x=>base(x)+(!settings.fixedRange&&x>tc+.5 ? .08 : 0);
      observation=settings.fixedRange?'記録レンジを固定した。自動で切り替えたときの段差が、同じ温度に残っているか見比べよう。':'転移より少し高い温度にも段差がある。次は記録レンジを固定して確かめたい。';
    }
    if(arpes){
      caption='ARPESのバンド分散';xlabel='波数 (Å⁻¹)';ylabel='E − EＦ (meV)';
      const branch=['Γ–M','Γ–X','X–M'].indexOf(settings.direction);
      const cut=branch<0?n%3:branch,temp=settings.temperature??15;
      if(p.key==='bandshift'){
        f=x=>-90+1160*x*x+cut*1.5+14/(1+Math.exp((temp-36)/5));
        observation='この方向で、冷やすとバンドの底が動くかな。同じ波数の範囲で放物線を当てはめてみよう。';
      }else if(p.key==='anisotropy'){
        f=x=>-98+(920+cut*180)*x*x+cut*11+(temp-15)*.025;
        observation='向きをそろえた結晶を用意した甲斐があった。別の方向の分散も同じ温度で比べてみたい。';
      }else{
        f=x=>-75+1250*x*x+cut*4.5+(temp-15)*.04;
        observation='ピークを一つずつ拾うと、放物線みたいな形が見えてきた。底のエネルギーをほかの測定方向と比べよう。';
      }
    }
    // A wide sweep must catch a rare high-temperature transition, even
    // for a first ZFC run. Precision then zooms in on the same transition.
    const [low,high]=arpes?[-.21,.21]:normal?[fine?.1:.4,7.2]:
      hot?(fine?[Math.max(.1,tc-6),tc+6]:[.4,65]):fine?[Math.max(.1,tc-1.35),tc+1.35]:[.4,7.2];
    // A reviewer may ask for a finer grid even when the source already
    // used the fine scan. Keep both endpoints and halve the step again.
    const steps=settings.refineGrid?136:fine?68:hot?128:42;
    const points=Array.from({length:steps+1},(_,i)=>{
      const x=low+(high-low)*i/steps, noise=Math.sin(i*7.21+n*2.5)*Math.cos(i*.7)*(arpes?1.8:.012)*(fine?.4:1);
      return [num(x),num(f(x)+noise)];
    });
    // ZFC traces compare characteristic temperatures, not shielding fractions.
    // Normalize the observed M/H per sweep, not the hidden transition model.
    let zfcScale;
    if(mode==='mag'&&low<tc&&tc<high){
      const scale=magnet?Math.max(...points.map(v=>v[1])):Math.abs(points[0][1]);
      zfcScale=scale;
      if(scale>0)for(const point of points)point[1]=num(point[1]/scale);
    }
    const tag=pressure!==undefined?'試料'+sample+'・'+pressure+' GPa・'+field+' T':arpes?(settings.direction??['Γ–M','Γ–X','X–M'][n%3])+'・'+(settings.temperature??(15+15*(n%4)))+' K':(sample?'試料'+sample+'・':'')+fieldLabel(field)+(p.key==='piezo'?'・歪み'+value+'%':'');
    const d={...settings,w,pressure,strain:p.key==='piezo'?value:undefined,prep:p.prep,title:caption+'・'+tag+(p.rangeTest?(settings.fixedRange?'・固定レンジ':'・自動レンジ'):'')+(settings.refineGrid?'（精密・刻み半分）':fine?'（精密）':''),xlabel,ylabel,points,observation,tc:arpes?null:tc};
    if(pressure!=null){d.pressureModel=2;if(normal)d.noTransition=true;}
    if(p.key==='piezo')d.strainModel=2;
    if(synth){
      d.synthesisTc=tc0;
      if(hot)d.observation=num(tc,1)+' K付近で'+(mode==='mag'?'反磁性が出ている。抵抗の変化も確かめよう。':'抵抗が急に落ちた。磁化の測定でも確かめたい。');
    }
    checkRange(p,d);
    if(ac||mode==='mag')globalThis.MMagnetic?.capture(p,d,zfcScale);
    if(arpes)globalThis.MArpes?.capture(p,d,f);
    return d;
  }
  // A simulated transition is not a measurement if the sweep never reached
  // both sides of it. The original undergraduate onset is fitted separately.
  function checkRange(p,d){
    if(d.sweep43||d.thermal43)return;
    if(inherited(p)||!['resist','ac','mag'].includes(d.mode)||!Number.isFinite(d.tc)||!d.points?.length)return;
    const lo=d.points[0],hi=d.points.at(-1),mid=d.mode==='resist'?.5:-.5;
    if(lo[0]<d.tc&&d.tc<hi[0]&&(p.key==='magnet'||lo[1]<mid&&mid<hi[1]))return;
    d.outside=true;
    d.observation='この温度範囲では転移を捉えきれない。'+(d.fine?'磁場を変えて、転移の見える範囲を探そう。':'磁場はそのまま、高精度に切り替えて測り直そう。');
  }
  // A diffraction pattern documents phase identity. It is never a transport
  // baseline, even when its acquisition is the first entry in the notebook.
  const firstCurve=p=>p.data.find(d=>d.mode!=='xrd'&&!d.unknownField);
  // Compare zero-field transport and weak-field shielding on one crystal.
  // Keep their actual fields distinct in records, review and plotted labels.
  const crystalSettings=(mode,sample='A')=>({mode,sample,field:crystalField(mode),crystal44:true,fine:false});
  const crystalPair=(a,b)=>!!(a?.crystal44&&b?.crystal44&&a.sample&&a.mode!==b.mode&&
    [a,b].every(d=>d.mode==='mag'?d.field===weakField:d.mode==='resist'&&(d.field===0||d.field===weakField))&&
    conditionKey(a)===conditionKey({...b,mode:a.mode,field:a.field}));
  function settings(p,how){
    if(how==='measure'&&p.kind==='nmr'&&!p.pending&&shortRetry(p)){
      const last=retryRuns(p).at(-1);
      return !sweep(p)&&p.field!=null?{...last,field:p.field}:{...last};
    }
    const ref=firstCurve(p),n=p.data.filter(d=>d.mode!=='xrd').length;
    const available=methods(p),repeat=how==='repeat'&&ref;
    const mode=available.includes(how)?how:repeat?ref.mode:available[n%available.length];
    const fine=repeat?!!ref.fine:how==='fine';
    if(p.key==='synth')return crystalSettings(mode);
    if(sweep(p))return {temperature:sweepTemps[n%4],mode:available[0],fine,sweep43:true,sweepKind:p.key};
    if(p.key==='pressure')return {sample:'A',mode,fine,pressure:p.pressure??pressures[n%pressures.length],field:0};
    const fields=fieldOptions(p,mode);
    const field=repeat?ref.field:p.field??fields[Math.floor(n/available.length)%fields.length];
    return {mode,field,fine,...(hasSamples(p)?{sample:repeat&&ref.sample!=='B'?'B':'A'}:{})};
  }
  function completeSettings(p,c){
    if(p.key==='synth'&&c.field==null)Object.assign(c,crystalSettings(c.mode||'resist'));
    if(sweep(p)&&c.temperature!=null){c.sweep43=true;c.sweepKind=p.key;c.mode=methods(p)[0];}
    if(!c.sweep43&&p.key==='current')c.currentMA??=MSpectra.defaultCurrent(p.data.length);
    if(!c.sweep43&&p.key==='piezo')c.strain??=strains[p.data.length%strains.length];
    if(p.key==='pressure'){c.pressure??=p.pressure??pressures[p.data.length%pressures.length];c.sample='A';c.field=0;}
    if(p.rangeTest)c.fixedRange??=p.data.some(d=>d.field===c.field&&d.sample===c.sample&&!d.fixedRange);
    return c;
  }
  const names={resist:'電気抵抗',mag:'磁化',ac:'交流磁化率',spectrum:'スペクトル',t1:'T₁'};
  const methods=p=>sweep(p)?[p.key==='piezo'?'mag':'spectrum']:p.kind==='nmr'?['spectrum','t1']:dualProbe(p)?['resist','mag']:[p.kind];
  const canMeasure=(s,p)=>!!p&&!locked(s,p)&&p.kind!=='arpes'&&!!p.prep&&
    (p.key!=='synth'||p.crystal)&&devSteps(p).length<=p.dev;
  // The controls and the weekly action both use the same project-specific domains.
  // Defaults never consume a roll or change the active project.
  // Credit for a scientific question needs stricter matching than the
  // coverage/award key. A denser grid alone is not a new physical result.
  function trialMatch(t,d){
    if(!t?.target||!d||conditionKey(d)!==t.key)return false;
    // Synthesis chooses the probe. The facility's acquisition settings
    // cannot be selected locally, nor do they distinguish these probes.
    if(!t.precision||d.mode==='arpes'||t.target.crystal44)return true;
    return samePrecision(d,t.target);
  }
  function measurementSetup(s,values){
    const p=current(s);
    if(!canMeasure(s,p))return null;
    if(p.pending)return {controls:[],defaults:{...p.pending},pending:true};
    const goal=p.literature?.trial;
    const suggested=goal?.target&&!goal.done&&!p.retry&&!p.data.slice(goal.from).some(d=>trialMatch(goal,d))?goal.target:null;
    const last=suggested||p.lastConfig||p.data.at(-1),nmr=p.kind==='nmr';
    const defaults={},controls=[];
    const add=(key,label,domain,preferred,format=String)=>{
      const options=domain.map(value=>({value,label:format(value)}));
      defaults[key]=domain.includes(preferred)?preferred:domain[0];
      controls.push({key,label,options});
    };
    if(hasSamples(p)&&p.key!=='synth')add('sample','試料',['A','B'],last?.sample,v=>'試料'+v);
    if(methods(p).length>1)add('mode','測定量',methods(p),values?.mode??last?.mode,v=>names[v]);
    else defaults.mode=methods(p)[0];
    if(p.key!=='synth')add('fine','精度',[false,true],!!last?.fine,v=>v?'高':'標準');
    if(p.key==='synth'){
      const prior=p.data.filter(d=>d.crystal44);
      if(!suggested&&!p.retry&&!values?.mode&&prior.length&&prior.every(d=>d.mode===prior[0].mode))
        defaults.mode=prior[0].mode==='mag'?'resist':'mag';
      Object.assign(defaults,crystalSettings(defaults.mode));
    }
    else if(sweep(p)){
      defaults.sweep43=true;defaults.sweepKind=p.key;
      add('temperature','測定温度',sweepTemps,last?.temperature,v=>v+' K');
    }else if(p.key==='pressure'){
      defaults.sample='A';defaults.field=0;
      add('pressure','圧力',pressures,suggested?.pressure??p.pressure??last?.pressure,v=>v+' GPa');
    }else{
      const fields=fieldOptions(p,defaults.mode);
      add('field',p.kind==='ac'?'直流磁場':'磁場',fields,suggested?.field??p.field??last?.field,fieldLabel);
    }

    // A seminar note makes the range selectable. Its actual setting
    // belongs to the note's preset, never to another sample or field.
    const task=p.nextExperiment;
    const follow=p.rangeTest&&task&&!task.done&&['field','fixedRange'].includes(task.axis)&&p.data[task.base];
    if(p.rangeTest&&(follow||goal?.target&&!goal.done||globalThis.LabSeminar?.rangeTarget(p))){
      const at={...defaults,sample:values?.sample??defaults.sample,field:values?.field??defaults.field};
      const reference=suggested&&suggested.sample===at.sample&&suggested.field===at.field?suggested:
        follow&&follow.sample===at.sample&&!p.retry?(task.axis==='field'?follow:{fixedRange:!follow.fixedRange}):completeSettings(p,at);
      add('fixedRange','記録レンジ',[false,true],!!reference.fixedRange,v=>v?'固定':'自動');
    }
    if(p.retry)add('care','前回の測定を踏まえて',['fix','ask','plain'],'fix',k=>
      k==='fix'?remedy(p):k==='ask'?'一緒に確認':'通常どおり');
    return {defaults,controls,pending:false};
  }
  // Reuse the acquisition grids without drawing a trace or consuming RNG.
  // A field/current sweep is a different experiment, not a single spectrum.
  function gridSize(t,x){
    if(t.kind!=='nmr'||x.sweep43||!['spectrum','t1'].includes(x.mode))return;
    return (t.origin==='b4'||t.key==='continue'?Research.nmrSampling(x.mode,x.refineGrid):MSpectra.sampling(t,x)).count;
  }
  function gridNote(p,c){
    if(c.sweep43)return '';
    const d=p.data.findLast(x=>!!x.refineGrid!==!!c.refineGrid&&x.sample===c.sample&&
      sameSetting(x,{...c,refineGrid:x.refineGrid}));
    if(!d)return '';
    const before=gridSize(p,d),now=gridSize(p,c);
    if(before&&now&&before!==now){
      const unit=c.mode==='t1'?'待ち時間':'周波数';
      return '同じ磁場で測ったデータは各温度の'+unit+'が'+before+'点です。今回は'+now+'点です。';
    }
    return c.refineGrid?'前回より温度点を増やして測ります。':'同じ条件で温度点を増やした測定があります。今回は通常の点数です。';
  }
  function formSettings(p,config){
    completeSettings(p,config);
    const trial=p.literature?.trial;
    if(trial?.target?.refineGrid&&!trial.done&&config.fine&&conditionKey(config)===trial.key)
      config.refineGrid=true;
    return config;
  }
  function countRuns(p,c){
    return p.data.filter(d=>d.sample===c.sample&&sameSetting(d,c)).length;
  }
  // Option badges receive the raw form controls. Resolve implicit settings
  // exactly as the summary does, but never reinterpret a historical trace.
  function measurementCount(s,c){
    const p=current(s);
    return countRuns(p,c.w!=null||c.refineGrid!=null?c:formSettings(p,{...c}));
  }
  function describeConfig(c){
    if(c.crystal44)return '合成した結晶の'+names[c.mode]+'・'+fieldLabel(c.field);
    return [names[c.mode],c.sweep43?c.temperature+' K':c.pressure!=null?c.pressure+' GPa':
      [c.sample&&'試料'+c.sample,fieldLabel(c.field)].filter(Boolean).join('・'),
      c.fixedRange!=null&&(c.fixedRange?'固定レンジ':'自動レンジ'),c.refineGrid?(c.mode==='spectrum'?'高精度・周波数点を追加':c.mode==='t1'?'高精度・待ち時間の点を追加':'高精度・刻み半分'):c.fine?'高精度':'標準'].filter(Boolean).join('・');
  }
  function measurementPlan(s,values){
    const p=current(s),setup=measurementSetup(s,values);
    if(!setup)return null;
    const config={...setup.defaults};
    if(values!=null){
      if(typeof values!=='object'||Array.isArray(values)||Object.keys(values).some(k=>!(k in config)))return null;
      for(const k of Object.keys(values)){
        const control=setup.controls.find(x=>x.key===k);
        if(control?!control.options.some(o=>o.value===values[k]):config[k]!==values[k])return null;
        config[k]=values[k];
      }
    }
    formSettings(p,config);
    const trial=p.literature?.trial;
    const dc=!config.sweep43&&config.mode==='mag';
    const task=p.nextExperiment;
    const base=task&&!task.done&&p.data[task.base];
    const matches=base&&globalThis.MEvents?.paired?.(base,{...config,analyzed:true},task.axis);
    const rangeHint=matches&&task.axis==='field'&&!samePrecision(base,config)&&['ac','mag','resist'].includes(base.mode)?
      '測定精度が違うので、両方で測った温度範囲を比べよう。':'';
    const question=matches?task.event+'で出た問いを、この条件で確かめられる。'+rangeHint:
      base&&task.axis==='sample'&&!samePrecision(base,config)&&
        globalThis.MEvents?.paired?.(base,{...config,fine:base.fine,refineGrid:base.refineGrid,analyzed:true},task.axis)?
        task.event+'の再現性の確認には、試料'+base.sample+'と同じ'+(base.fine?'高精度':'標準精度')+'を選ぼう。':'';
    const retry=!setup.pending&&shortRetry(p,config);
    const weeks=p.kind==='nmr'&&!setup.pending&&!retry?2:1;
    const disabled=dc&&!(config.field>0)?'磁化の測定には磁場をかけよう。':
      machineBusy(s)?'今月の予約はいっぱい。来月の第1週から測定できる。':
     s.m.w+weeks>MX.limit(s.m)+1?'年度末までに積算を終えられない。':'';
    const count=countRuns(p,config);
    return {config,rate:measurementRate(s,p,config),certain:!!s.flags?.superEasy,weeks,disabled,count,
      gridNote:count||setup.pending?'':gridNote(p,config),
      priorAdvice:p.originalPlan?(originalTip(s,p,config)?'卒研で先輩と相談した条件だ。ノートの手順を試せる。':Research.measureAdvice(s)?.text):'',
      followup:[thesisNote(s,p,config),question,
        trialMatch(trial,config)&&!trial.done?'文献メモで選んだ条件。測定後は解析して図にしよう。':''].filter(Boolean).join('　'),
      label:describeConfig(config)+(config.care==='fix'?'・'+remedy(p):config.care==='ask'?'・二人で確認':''),
      advice:config.care==='fix'?'機器を確認してから測定する。':config.care==='ask'?'仲間と一緒に点検する。':'',
      pending:setup.pending,retry,alternate:alternateSample(p,config),
      reviewNote:setup.pending?'':globalThis.MPaper?.precisionNote?.(s,p,config),
      repeatedResult:p.data.some(d=>d.w>0&&d.analyzed&&conditionKey(d)===conditionKey(config))};
  }
  function supplementSettings(p,target){
    if(p.key==='synth'&&target?.crystal44)return {
      ...crystalSettings(target.mode,target.sample==='A'?'B':'A'),fine:!!target.fine,refineGrid:!!target.refineGrid,
      // A repeat of a submitted Ver.44 trace must match its original field.
      ...(target.mode==='resist'&&target.field===weakField?{field:weakField}:{})
    };
    if(sweep(p)&&(!target||target.sweep43||target.temperature!=null))return completeSettings(p,{temperature:target?.temperature??2,fine:true});
    if(p.key==='pressure')return {sample:target?.sample==='A'?'B':'A',mode:'resist',field:0,pressure:target?.pressure??1,fine:target?.fine??true,...(target?.refineGrid?{refineGrid:true}:{})};
    // Legacy reviewer requests name one field/current/load. Do not inherit
    // the new temperature defaults and silently change what is being tested.
    const setting=sweep(p)?{mode:p.key==='piezo'?'resist':'spectrum',field:p.key==='piezo'?0:7,fine:true}:
      settings(p,p.kind==='resist'?'repeat':'fine');
    if(p.key==='synth'&&target)delete setting.crystal44;
    if(target){
      // A reviewer asks about a measurement in the submitted paper, even
      // if the player has since selected another field, method or sample.
      for(const k of ['mode','field','pressure','strain','currentMA'])
        if(target[k]!=null)setting[k]=target[k];
      if(p.kind==='resist')setting.sample=target.sample==='B'?'A':'B';
      if(p.kind==='ac')setting.sample=target.sample||'A';
    }
    // Pre-ZFC review requests did not record a valid measuring field.
    if(setting.mode==='mag'&&(!(setting.field>0)||target&&!(target.field>0)))setting.field=fieldOptions(p,'mag')[0]??weakField;
    if(target?.refineGrid&&['nmr','ac','resist'].includes(p.kind))setting.refineGrid=true;
    if(p.kind==='resist'&&target?.fine!=null)setting.fine=!!target.fine;
    if(p.kind==='resist'&&target?.refineGrid&&Number.isInteger(target.gridSource))setting.gridSource=target.gridSource;
    if(p.rangeTest&&target?.fixedRange!=null)setting.fixedRange=target.fixedRange;
    return completeSettings(p,setting);
  }
  function supplement(s,p,target){
    return record(s,p,supplementSettings(p,target));
  }
  // Compare one physical variable at a time. Precision can differ; the
  // method, specimen and remaining physical conditions must agree.
  function isControl(a,b,axis){
    if(a?.sweep43||b?.sweep43)return !!(a?.sweep43&&b?.sweep43&&a.sweepKind===b.sweepKind&&
      (axis==='temperature'?a.temperature!==b.temperature:axis==='repeat'&&a.temperature===b.temperature));
    if(!a||!b||a.points&&b.points&&globalThis.MDiscovery?.compatible?.(a,b)===false)return false;
    if(axis==='repeat')return conditionKey(a)===conditionKey(b);
    if(axis==='map'){
      const [,u,t]=conditionKey(a).split('|'),[,v,r]=conditionKey(b).split('|');
      return a.mode==='arpes'&&b.mode==='arpes'&&u&&v&&t&&r&&((u===v)!==(t===r));
    }
    return Number.isFinite(a[axis])&&Number.isFinite(b[axis])&&a[axis]!==b[axis]&&
      conditionKey(a)===conditionKey({...b,[axis]:a[axis]});
  }
  // The index is fixed when the professor asks. Neither a project switch
  // nor changing the controls later should move the baseline.
  function inquiry(p,end=p.data.length){
    const anchor=end-1,d=p.data[anchor];
    if(d.sweep43){
      const reference=p.data.slice(0,anchor).findLastIndex(v=>v.sweep43&&v.temperature!==d.temperature);
      const fit=p.key==='current'?'正負で同じ大きさの電流を比べる':p.key==='piezo'?'引張と圧縮で磁化の増え方を比べる':
        reference<0?'7 Tで二本の共鳴線を見分けられるか確かめる':'各温度に共通の7 Tで比べ、二本を見分けられたときだけ間隔を読む';
      return {anchor,axis:'temperature',reference:reference<0?null:reference,
        finding:reference<0?'一つの温度で測り切れた':'違う温度の測定もそろった',fit,plan:'別の温度で同じ測定をする'};
    }
    const axis=p.kind==='arpes'?'map':({current:'currentMA',piezo:'strain',pressure:'pressure',splitting:'field',fieldpeak:'field'})[p.key]||'repeat';
    const earlier=p.data.slice(0,anchor);
    const match=earlier.findLastIndex(b=>isControl(d,b,axis));
    const repeated=earlier.findLastIndex(b=>isControl(d,b,'repeat'));
    const pair=match>=0&&axis!=='repeat',base=!pair&&repeated>=0;
    const what=d.mode==='t1'?'緩和率':d.mode==='spectrum'?'共鳴線':d.mode==='mag'?'磁化':p.kind==='ac'?'反磁性':p.kind==='arpes'?'バンドの分散':'抵抗';
    let finding=base?what+'を同じ条件で繰り返し測った':what+'の特徴を読み取る基準をそろえたい';
    let fit=base?'同じ条件の曲線を重ねて、ばらつきを見積もる':({
      t1:'回復曲線のフィット範囲を変え、緩和率を比べる',spectrum:'ピーク位置と線幅を別々に見積もる',
      arpes:'ピークを拾う範囲を変えて分散を描き直す',mag:'磁化の変化が大きい温度を傾きから探す',
      ac:'背景の引き方を変えて反磁性の出始めを比べる'
    })[d.mode]||'抵抗の傾きが変わる温度を別の方法で読み取る';
    let plan='「'+d.title+'」と同じ条件でもう一度測る';
    if(axis==='currentMA'){
      if(pair){
        const opposite=d.currentMA===-earlier[match].currentMA;
        const onOff=d.currentMA===0||earlier[match].currentMA===0;
        finding=opposite?'同じ磁場で電流の向きを反転して測れた':onOff?'同じ磁場で無通電と通電時のデータがそろった':'同じ磁場で電流の大きさを変えて測れた';
        fit=what+'を重ねて、電流の'+(opposite?'向き':onOff?'有無':'大きさ')+'による差が誤差を超えるか調べる';
      }else if(d.currentMA===0)finding='無通電の基準が取れた'+(base?'。同じ条件での再現性を調べられる':'');
      plan=d.field+' Tの'+names[d.mode]+'を、'+(d.currentMA===0?'電流を流して':'電流を逆向きにして、または無通電で')+'測る';
    }else if(axis==='strain'||axis==='pressure'){
      const name=axis==='strain'?'歪み':'圧力';
      if(pair){
        finding='同じ試料と磁場で'+name+'を変えたデータがそろった';
        fit=d.noTransition||earlier[match].noTransition?'最低温度と抵抗の値を並べ、どの圧力で転移が見えるか確かめる':'転移の始まりと中点の両方で、'+name+'による差を調べる';
      }else if(d[axis]===0)finding=(axis==='strain'?'歪みゼロ':'常圧')+'の基準が取れた'+(base?'。同じ条件での再現性を調べられる':'');
      if(d.noTransition&&!pair)fit='最低温度まで抵抗が残ることを記録から確かめる';
      plan='試料'+d.sample+'、'+d.field+' Tのまま、'+name+'を'+d[axis]+(axis==='strain'?'%':' GPa')+'から変えて測る';
    }else if(axis==='field'){
      if(pair){
        finding=what+'を違う磁場で比べられる';
        fit=d.mode==='spectrum'?(d.material==='s'?'ピーク位置の温度変化を比べる':'二本の共鳴線の間隔を比べる'):d.mode==='t1'?(d.material==='nematic'?'緩和率のピーク温度を比べる':'緩和率の下がり始めを比べる'):'同じ基準で読み取った転移温度を比べる';
      }
      plan='「'+d.title+'」から磁場だけを変える';
    }else if(axis==='map'){
      if(pair){
        const sameDirection=conditionKey(d).split('|')[1]===conditionKey(earlier[match]).split('|')[1];
        finding=(sameDirection?'測定方向':'温度')+'をそろえて'+(d.beam44?'光電子スペクトル':'分散')+'を比べられる';
        fit=d.beam44?(sameDirection?'同じ放出角で':'方位ごとの代表角で')+'ピークの位置を比べ、どのバンドか分散図で確かめる':
          '二つの分散を重ねて、バンドの底の位置を比べる';
      }
      plan='「'+d.title+'」から測定方向か温度のどちらかだけを変える';
    }
    return {anchor,axis,reference:pair?match:base?repeated:null,finding,fit,plan};
  }
  function prompt(q,c,finished=false){
    q.title='データを見比べて';
    q.text=c.finding+'ね。次はどうやって確かめてみようか？';
    q.choices=[
      {id:'sci:hypothesis:fit',label:'今あるデータで確かめる',desc:c.fit+'。'},
      {id:'sci:hypothesis:measure',label:'もう一度測って比べる',desc:c.plan+'。',...(finished?{disabled:'今年度の施設実験はこれで終了。'}:{})}
    ];
  }
  function found(s,p){
    globalThis.MSocial?.firstExperiment?.(s,p);
    const n=p.data.filter(d=>d.mode!=='xrd').length;
    if(!p.finding&&!p.checked&&n>=2&&(n===3||MX.roll(s)<.4)){
      p.inquiry=inquiry(p);p.finding=p.inquiry.finding;
      // A facility experiment can take place while the B4 notebook is active.
      s.m.inquiryProject=s.m.projects.indexOf(p);
      prompt(MX.say(s,'prof','','lab'),p.inquiry,p.kind==='arpes'&&!MEvents.beamAhead(s));
    }
  }
  // The acquisition note tells the player to fit the recovery traces.
  // Once fitted, read the same temperature interval as the phase diagram.
  function rateConclusion(p,index){
    const d=p.data[index],rate=p.figs.find(f=>f.data===index&&f.derived==='t1rate');
    if(d.material==='d'&&rate?.points?.length){
      // Give both findings only when this run actually supplied both
      // branches of the plotted phase diagram, not a different probe.
      const rows=p.figs.find(f=>f.phase&&f.phaseSources?.some(v=>v.source===index))?.phaseSources;
      const source=branch=>rows?.find(v=>v.source===index&&v.method==='t1rate'&&v.branch===branch);
      const af=source('af'),sc=source('sc');
      if(af?.temperatureRange&&sc){
        const peak=d.field+' Tでは'+af.temperatureRange.join('〜')+' Kに1/(T₁T)のピークがある。';
        if(Number.isFinite(sc.limitK))return peak+'磁気転移の兆候は残ってるけど、超伝導転移は'+sc.limitK+' Kまで見えないね。';
        if(sc.temperatureRange)return peak+'磁気転移の兆候に加えて、'+sc.temperatureRange.join('〜')+' Kには超伝導転移らしい変化も見えるね。';
      }
    }
    const boundary=rate?.points?.length&&d.material==='s'&&MSpectra.rateBoundary(rate.points,'s',d.fine);
    return boundary?.limitK?d.field+' Tでは'+boundary.limitK+' Kまで、1/(T₁T)に超伝導転移を示す変化は見えなかった。':
      boundary?.temperatureRange?d.field+' Tでは'+boundary.temperatureRange.join('〜')+' Kで1/(T₁T)に変化が見えた。':
      rate?.observation;
  }
  function refreshRateConclusion(m,p){
    if(p.checked&&p.checkData?.length===1&&p.conclusion&&(
      p.conclusion.includes('温度ごとに回復曲線をフィットしよう')||
      p.data[p.checkData[0]]?.material==='d'&&p.figs.some(f=>f.data===p.checkData[0]&&f.derived==='t1rate'&&f.observation===p.conclusion))){
      const index=p.checkData[0],updated=p.data[index]?.mode==='t1'&&rateConclusion(p,index);
      if(updated){
        for(const q of m.queue)if(q.title==='精査の結果'&&m.projects[q.measurements?.project]===p&&q.measurements.indices?.includes(index))
          q.text=q.text.replace(p.conclusion,updated);
        p.conclusion=updated;
      }
    }
  }
  function restoreInquiry(m,p){
    refreshRateConclusion(m,p);
    // An unresolved comparison saved before v147 can still show the old
    // band-minimum question even though the measured curves are EDCs.
    const c=p.inquiry;
    if(!p.checked&&c&&(
      c.axis==='map'&&p.data[c.anchor]?.beam44&&c.fit?.includes('バンドの底')||
      c.axis==='temperature'&&p.data[c.anchor]?.sweepKind==='splitting'&&c.fit==='磁場を変えて二本の間隔を比べる')){
      const fixed=inquiry(p,c.anchor+1);
      c.fit=fixed.fit;c.finding=p.finding=fixed.finding;
      if(m.projects[m.inquiryProject]===p){
        const q=m.queue.find(q=>q.choices?.some(v=>v.id==='sci:hypothesis:fit'));
        if(q)prompt(q,c,!!q.choices.find(v=>v.id==='sci:hypothesis:measure')?.disabled);
      }
    }
    if(!p.finding||p.inquiry||!p.data.length)return;
    const end=clamp(1,p.since||p.data.length,p.data.length);
    p.inquiry=inquiry(p,end);p.finding=p.inquiry.finding;
    if(p.checked){
      p.conclusion='精査の手順と、今回の結果から言える範囲を記録した。';
      return;
    }
    if(p.hypothesis)return;
    const q=m.queue.find(q=>q.choices?.some(c=>c.id==='sci:hypothesis:fit'));
    if(q){m.inquiryProject=m.projects.indexOf(p);prompt(q,p.inquiry);}
    else p.hypothesis='fit';
  }
  function checkEvidence(p){
    const c=p.inquiry;
    if(!c||!p.data[c.anchor])return null;
    if(p.hypothesis==='fit')return [c.anchor,c.reference].filter(i=>i!=null);
    // An unanalysed repeat is a pending candidate, never a reason to skip
    // a different matching run that has already been analysed.
    let pending=null;
    for(let i=p.since;i<p.data.length;i++){
      const d=p.data[i];
      if(!isControl(p.data[c.anchor],d,c.axis))continue;
      if(d.analyzed)return [c.anchor,i];
      pending??=[c.anchor,i];
    }
    return pending;
  }
  // The chosen test follows the measurements in this notebook. When the
  // analysis is complete, resolve it once without another turn or energy cost.
  function finishInquiry(s,p,reviewed){
    if(!p.inquiry||!p.hypothesis||p.checked)return;
    if(reviewed!=null&&reviewed===p.inquiry.anchor&&!checkEvidence(p)){
      // Retrying a failed fit is distinct from abandoning an explicit plan
      // to remeasure. The latter requires a deliberate change of plan.
      if(p.inquiry.retryFit)p.hypothesis='fit';
      else{
        const config={project:s.m.projects.indexOf(p),anchor:reviewed};
        MX.ask(s,'me','この図を読み直したら、手元のデータからでも確かめられそうだ。予定通り測り直そうか？',[
          {id:'sci:recheck:keep',label:'再測定の予定を残す',desc:p.inquiry.plan+'。',config},
          {id:'sci:recheck:fit',label:'方針を変更して今あるデータで確かめる',desc:p.inquiry.fit+'。',config}
        ],'lab','精査の方針');
        return;
      }
    }
    const evidence=checkEvidence(p);
    if(!evidence||!evidence.every(i=>p.data[i]?.analyzed))return;
    const rng=s.m.inquiryRandom??={seed:Math.imul(s.seed^0x178b50dd,0x9e3779b1)>>>0};
    p.checked=MX.roll(rng)*100<verificationRate(s,p);
    if(p.tips)delete p.tips.check;
    const fit=p.hypothesis==='fit',repeat=evidence.length===2&&isControl(...evidence.map(i=>p.data[i]),'repeat');
    const how=fit?'「'+p.inquiry.fit+'」という方針で、結果の確かさを調べた。':'「'+p.data[evidence[0]].title+'」と「'+p.data[evidence[1]].title+'」を重ねた。';
    p.conclusion=p.checked?(repeat?'同じ条件でどのくらいばらつくか、見積もれた。再現性を説明するときに使おう。':
      evidence.length===1?'解析方法を変えたときに、結果がどこまで確かか見積もれた。':
      '二つの結果を誤差も含めて比べた。違いを議論できる範囲をノートに書き込んだ。'):
      '今の精度では判断しにくい。条件を見直すか、別の解析を試してみよう。';
    if(!p.checked){p.inquiry.retryFit=fit;p.since=p.data.length;p.hypothesis='measure';mentor(s,p,'check');}
    else {p.checkData=evidence;p.checkedWeek=s.m.w;MX.gain(s,'read',4);MX.gain(s,'study',2);MX.achieve(s,'hypothesis');}
    const comparison=p.checked&&globalThis.MDiscovery?.evidence(p,evidence);
    if(comparison){
      p.conclusion=comparison.text+'　'+comparison.detail;
      const q=MX.say(s,'me',how+comparison.text,'lab','精査の結果');
      q.comparison={project:s.m.projects.indexOf(p),...comparison};q.plotResult=true;
    }else{
      if(p.checked&&!repeat&&evidence.length>1)p.conclusion='まずは測定記録を照らし合わせた。二つの図がそろったら、同じ基準で読み取った値を見比べよう。';
      if(p.checked&&evidence.length===1&&p.data[evidence[0]].analyzed){
        const d=p.data[evidence[0]];
        if(d.beam44){
          const peak=MBands.feature(d);
          if(peak){
            // Recheck the measured peak with two integration windows. The
            // representative angle does not determine the entire dispersion.
            const center=radius=>{
              let sum=0,weight=0;
              for(const [x,y] of d.edc)if(Math.abs(x-peak.y)<=radius){sum+=x*y;weight+=y;}
              return sum/weight;
            };
            const narrow=center(peak.tol),wide=center(2*peak.tol);
            const stable=Math.abs(narrow-wide)<=peak.tol;
            p.conclusion=d.direction+'・'+d.temperature+' K、放出角'+d.angle+'°では、'+
              (stable?'拾う範囲を変えても、ピークの中心は'+String(Math.round(narrow)).replace('-','−')+' meV付近で追えた。':
                '拾う範囲によってピークの中心が変わる。近くの山と重なっていないか、分散図で確かめよう。');
          }
          const other=p.data[evidence[0]-1];
          if(other?.beam44&&other.material44===d.material44&&other.direction!==d.direction&&other.temperature!==d.temperature)
            p.conclusion+='前の測定とは方位も温度も違う。この2本だけでは影響を分けられないから、次は温度をそろえてみよう。';
        }else if(d.mode==='t1'){
          p.conclusion=rateConclusion(p,evidence[0])||p.conclusion;
        }else p.conclusion=d.observation||p.conclusion;
      }
      MX.say(s,'me',how+p.conclusion,'lab','精査の結果').measurements=measurementRef(s,p,...evidence.map(i=>p.data[i]));
    }
  }
  // The next successful trip gets both directions, even after a switch of
  // samples or a deferred visit. Ver.50 kept only the project's miss count.
  function beamRecovery(m,p=m.projects[m.beamRequest??m.beamProject]){
    return m.meetings.beamRecovery??(p?.kind==='arpes'&&p.miss>0);
  }
  // Match the manuscript's actual evidence, even when a previous save
  // recorded two fields on the same specimen as independent verification.
  function acVerified(p,guide){
    return !!globalThis.MPaper?.paperBonuses?.(p,p.figs||[],guide).evidence;
  }
  function acSummary(p){
    const guide={};
    if(acVerified(p,guide)&&guide.control){
      const ids=guide.control.map(d=>p.figs.findIndex(f=>!f.phase&&MPaper.sources(p,f).includes(d))+1);
      const panels=ids.every(Boolean)?'ノートの図'+[...new Set(ids)].join('・')+'を':'両方の図を';
      return '同じ条件で試料AとBを比較できる。'+panels+'原稿に入れると、別試料での裏付けになる。';
    }
    const runs=p.data.filter(d=>d.mode==='ac'&&!d.outside&&!d.unknownField);
    if(!runs.length)return '';
    const ready=runs.filter(d=>d.analyzed);
    if(!ready.length)return 'まず交流磁化率のデータを解析しよう。';
    const fields=ready.some(a=>ready.some(b=>isControl(a,b,'field')));
    return (fields?'同じ試料で磁場依存を調べられる。':'')+
      '裏付けには、同じ磁場・精度で測った試料AとBの図をそろえよう。';
  }
  function beamVerified(p){
    // Acquiring another cut cannot change the evidence in existing figures.
    if(p.data.some(d=>d.beam44))return !!globalThis.MPaper?.verifies?.(p,p.figs);
    const scans=p.data.filter(d=>d.analyzed);
    return scans.some(a=>scans.some(b=>isControl(a,b,'map')));
  }
  function beamVisitComparison(p,base,repeat,next){
    const setting=d=>d.direction+'・'+d.temperature+' K';
    const measure=setting(next)+'を測り、';
    if(isControl(base,next,'map'))return measure+'今回の基準と比べよう。';
    // Domestic beamtime can leave a new cut differing in both parameters.
    // Match an actual run on this crystal, preferring the earlier visit.
    const ref=isControl(repeat,next,'map')?repeat:p.data.find(d=>
      d.beam44&&d.material44===p.material44&&isControl(d,next,'map'));
    if(!ref)return measure+'測った経路をノートに描き込もう。';
    const which=ref===repeat?'前回の':'ノートの';
    const change=ref.temperature===next.temperature?'方位':'温度';
    return measure+which+setting(ref)+'と比べよう。'+change+'だけが違うね。';
  }
  function facility(s){
    if(MEvents.thesisSeason(s.m))return;
    const m=s.m,mt=m.meetings,i=mt.beamTarget??m.beamRequest??m.beamProject,p=m.projects[i];
    if(!p||p.kind!=='arpes')return;
    const recovery=beamRecovery(m,p);
    const ok=measurementResult(s,p,mt.beamRate??measurementRate(s,p));
    mt.beamRecovery=!ok;
    gainExp(s,p,ok,true,mt.beamRate!=null?mt.beamTool:reserveTool(s));
    if(!ok){
      const again=MEvents.beamAhead(s);
      if(!p.noisy||again)MX.say(s,'prof',(p.noisy?'':'途中からスペクトルの形が変わってるね。この表面だと分散を追うのは厳しいなあ。')+
        (again?'次は2方位を続けて測れるように、シフトを組んでおくよ。':
          'どの時点までなら解析に使えるか、記録を見直して、次の担当者に伝えよう。'),'lab','施設実験');
      return;
    }
    const draw=MX.roll(s),count=recovery||draw>=(equipped(s,'amp')?.15:.5)?2:1;
    const plan=mt.beamPlan||{direction:MBeam.directions[p.data.length%3],temperature:20};
    const t=plan.temperature??20,first=plan.direction||'Γ–M';
    for(let j=0;j<count;j++){
      const direction=!j?first:MEvents.bonusDirection(p,first,t);
      record(s,p,{mode:'arpes',field:0,fine:p.prep>=4,direction,temperature:t});
    }
    const runs=p.data.slice(-count);
    const finish=runs[0].beam44?'放出角ごとのスペクトルと、フェルミ準位付近の角度マップがそろった。まずはこの角度の信号を見てみよう。':
      'スペクトルのマップを持ち帰れた！　まずは角度を波数に直そう。';
    MX.say(s,'me',t+' Kで'+runs[0].direction+'方向の測定が終わった。'+(count===2?(recovery?'予定どおり、':'交代まで少し時間があって、')+runs[1].direction+'方向も測れた！　':'')+finish,'lab','大型施設での共同測定').measurements=measurementRef(s,p,...runs);
    if(!recovery&&count===2&&draw<.5)catalogue(s,'amp');
    else catalogue(s,'logger');
    p.verified=beamVerified(p);
    p.prep=Math.min(2,p.prep);
    if(m.beamRequest!=null)m.beamRequest=null;
    p.visits=(p.visits||0)+1;
    if(p.visits===1||MX.roll(s)<.4){
      // Number reports across the whole record, including older master's drafts.
      const report=1+Math.max(0,...m.papers.map(a=>MPaper.beamReportNumber(a.title)));
      const visit='beam:'+m.projects.indexOf(p)+':'+m.w;
      const who=m.doc?MSocial.host(s):'量子ビーム研の先輩';
      if(MPaper.collab(s,'電子構造の解析・第'+report+'報',who,null,visit)&&m.doc)m.papers.at(-1).junior=true;
    }
    found(s,p);
  }
  // Keep these measurements in the active doctoral notebook. The host's
  // instrument is independent of a domestic beam reservation or prep reset.
  globalThis.MOverseas=(()=>{
    const title='海外共同実験';
    const trip=s=>s.m.doc?.overseas;
    const away=s=>{
      const t=trip(s);
      return !!t&&t.status==='away'&&s.m.w>=t.start&&s.m.w<t.start+4;
    };
    const labels=['現地で装置を調整','基準の測定','条件を変えて測定','結果の検討と帰国'];
    const visitLabels=['計算条件をそろえる','基準の計算','別の物理量を計算','共同セミナーと帰国'];
    const heading=(n,theory=false)=>(theory?'海外共同計算':title)+'　'+(n+1)+'／4';
    function calendar(s,w){
      const row=s.m.doc?.visitsAbroad?.find(r=>r.start<=w&&w<r.start+4);
      return row?[heading(w-row.start,row.theory)]:[];
    }
    function clear(s){
      const m=s.m,d=m.doc,p=current(s),w=m.w,c=d?.career;
      if(!d||m.y<3||m.done||m.stage!=='plan'||m.force||m.life?.shopping||c?.pending!=null||
        d.degree?.passed||m.queue.some(q=>q.choices?.length)||!doctoral(p)||s.energy<=10)return false;
      // A visit should not postpone a hand calculation, an incoming
      // experiment or a scheduled allocation for a different notebook.
      if(m.lab==='theory'&&(p.kind!=='theory'||!m.theory||m.theory.jobs.length||
        m.theory.application&&m.theory.application<w+4||
        m.projects.some(a=>a.request&&!a.request.result&&a.request.due<w+4)))return false;
      if(m.projects.some(x=>x.pending)||m.papers.some(x=>x.accumulating)||
         p.key==='synth'&&!p.crystal||devSteps(p).length>p.dev)return false;
      // Departure slots are after the summer colloquium or, in D1, after
      // the new-year greeting. Leave the October mentoring arc intact.
      const day=10*m.month+m.week;
      if(!(day>=73&&day<=91||day===11&&m.y===3))return false;
      for(let i=w;i<w+4;i++){
        const when=MX.cal[i];
        if(!when||when.y!==m.y||MEvents.thesisSeason(when)||MEvents.blocked(s,i))return false;
        if(i>w){
          const date=10*when.month+when.week;
          if(date===85&&m.y===4)return false;
          if(MEvents.calendar(s,i).some(label=>/申込|発表会|コロキ|大型施設実験/.test(label)))return false;
          if(Doctor.calendar(s,i).some(label=>!label.endsWith('入金'))||DDegree.calendar(s,i).length||DCareer.calendar(s,i).length)return false;
        }
      }
      // Announcements are hidden from the player until their opening week.
      // Don't silently use up a call, a submitted interview or a decision.
      if(c?.posts.some(x=>x.y===m.y&&x.status!=='cancelled'&&[x.open,x.due,x.lv&&x.due+4,x.lv&&x.result||x.answer!=null&&x.due+6].some(v=>v>=w&&v<w+4)))return false;
      return !m.meetings.list.some(e=>e.status==='present'&&e.day===w+4&&!MEvents.ready(m,e));
    }
    function proposal(p){
      const plan=(base,line,a,b)=>({base,line,choices:[a,b]});
      if(p.kind==='arpes'){
        const warm=['同じ方向で77 Kまで温める','温度でピークがどう変わるか調べる。',{temperature:77}];
        const axis=['20 KのままΓ–X方向を測る','結晶の向きによる分散の違いを調べる。',{direction:'Γ–X'}];
        return plan({mode:'arpes',field:0,direction:'Γ–M',temperature:20},'20 KでΓ–M方向を測った。基準に使った金のフェルミ端までくっきり見える。',
          ...(p.key==='bandshift'?[warm,axis]:[axis,warm]));
      }
      if(sweep(p)){
        const probe=p.key==='piezo'?'磁化':'スペクトル';
        return plan({mode:methods(p)[0],temperature:2},'低温の'+probe+'が取れた。',
          ['4 Kで測る','低温での変化を追う。',{temperature:4}],
          ['8 Kで測る','転移より上で同じ測定をする。',{temperature:8}]);
      }
      if(p.kind==='nmr'){
        const [lo,hi]=fieldOptions(p);
        return plan({mode:'spectrum',field:lo},lo+' Tで積算を終えた。共鳴線の裾まではっきり見える。',
          [hi+' Tでスペクトルを測る','磁場による線の形の変化を追う。',{field:hi}],
          [lo+' Tで緩和時間を測る','温度ごとの回復曲線を残し、1/T₁を調べる。',{mode:'t1'}]);
      }
      const sample={mode:'resist',field:0,sample:'A'};
      if(p.key==='pressure')return plan({...sample,pressure:0},'常圧では最低温度まで抵抗が残った。この試料のまま、加圧してみよう。',
        ['1.5 GPaまで加圧する','中間の圧力で転移温度を調べる。',{pressure:1.5}],
        ['2 GPaまで加圧する','高圧側で転移がどうなるか確かめる。',{pressure:2}]);
      const other=['同じ磁場で試料Bを測る','別の試料でも同じ変化が出るか確かめる。',{sample:'B'}];
      if(p.key==='magnet'||p.key==='metal')return plan({...sample,field:1},'試料Aに1 Tをかけて電気抵抗を測った。',
        ['試料Aを1 Tで磁化測定する','抵抗と磁化を比べる。',{mode:'mag'}],other);
      if(p.key==='synth')return plan(crystalSettings('resist'),'試料Aの電気抵抗をゼロ磁場で測った。変化の小さなところまで追えそうや。',
        ['試料Aを1 mTで磁化測定する','同じ結晶で、抵抗と磁化が変わる温度を比べる。',crystalSettings('mag')],other);
      const ac=p.kind==='ac';
      return plan(ac?{mode:'ac',sample:'A',field:0}:sample,ac?'直流磁場をかけずに交流磁化率を測った。低温での変化を細かく追えた。':'試料Aをゼロ磁場で測った。抵抗が変わるところだけ、温度の刻みを細かくしておいた。',
        ['0.5 Tで測る','磁場を変えて、転移の位置を比べる。',{field:.5}],
        ac?['2 Tで測る','強い磁場でも反磁性が残るか確かめる。',{field:2}]:other);
    }
    // A return is tied to the original notebook, not just the lab or the
    // last invitation. Do not substitute another crystal or strain setting.
    function previousPair(m,p,t){
      const v=m.doc.visitsAbroad?.findLast(r=>r.project===t.project&&r.start<t.start&&r.completed!==false);
      if(!v)return;
      const pair=visitData(p,v);
      if(pair.length!==2)return;
      if(p.kind==='theory'&&pair.some(d=>!d.theory||!!d.strainStudy!==!!p.strainStudy||
        ![1,2,3].includes(d.method)||!TheoryData.topics[p.key].items.includes(d.output)))return;
      if(p.kind==='arpes'&&pair.some(d=>!d.beam44||d.material44!==p.material44))return;
      // A legacy single-setting measurement cannot stand in for an
      // entire field/current sweep or a calibrated crystal measurement.
      if(sweep(p)&&pair.some(d=>!d.sweep43)||p.key==='synth'&&pair.some(d=>!d.crystal44))return;
      t.revisit={start:v.start,year:'D'+(MX.cal[v.start].y-2)};
      return pair;
    }
    function labSetting(d){
      if(d.mode==='arpes')return d.direction+'・'+d.temperature+' K';
      if(d.sweep43)return d.temperature+' Kの'+(d.sweepKind==='piezo'?'磁化':'スペクトル');
      if(d.pressure!=null)return d.pressure+' GPaの抵抗';
      return (d.sample?'試料'+d.sample+'・':'')+fieldLabel(d.field)+'の'+(d.mode==='t1'?'磁化回復曲線':names[d.mode])+
        (d.fixedRange!=null?(d.fixedRange?'（固定）':'（自動）'):'');
    }
    function returnPlan(p,[first,second]){
      // Copy settings only. Each new trace is acquired independently.
      const setup=d=>Object.fromEntries(['mode','temperature','direction','field','sample','pressure',
        'sweep43','sweepKind','crystal44','fixedRange'].filter(k=>d[k]!=null).map(k=>[k,d[k]]));
      const base=setup(first),repeat=setup(second),plan=proposal(p);
      const candidate=plan.choices.map(c=>({...base,...c[2]}));
      // Prefer the original alternative. If already covered at home,
      // look for another physical condition on the same instrument.
      if(p.kind==='arpes'){
        for(const temperature of [20,77])for(const direction of MBeam.directions)candidate.push({...base,direction,temperature});
      }else if(sweep(p)){
        for(const temperature of sweepTemps)candidate.push({...base,temperature});
      }else if(p.key==='pressure'){
        for(const pressure of pressures)candidate.push({...base,pressure});
      }else{
        const samples=hasSamples(p)||p.key==='synth'?['A','B']:[null];
        for(const mode of methods(p))for(const field of fieldOptions(p,mode))
          for(const sample of samples)
            candidate.push({...base,mode,field,...(sample?{sample}:{})});
      }
      const used=new Set(p.data.map(conditionKey)),other=candidate.filter(c=>
        conditionKey(c)!==conditionKey(first)&&conditionKey(c)!==conditionKey(second));
      const fresh=other.find(c=>!used.has(conditionKey(c)));
      const next=fresh||other[0];
      const desc=p.kind==='arpes'?beamVisitComparison(p,base,repeat,next):labSetting(next)+'を測り、今回の基準と比べよう。';
      return {base,line:plan.line,fresh:!!fresh,choices:[
        ['再現性を確かめる',labSetting(repeat)+'をもう一度。別の日も同じ特徴が見えるかな。',repeat],
        [fresh?'未測定の条件を試す':'別の条件で比較する',desc,next]
      ]};
    }
    function openRecord(s,p,t){
      const prior=t.revisit,d=visitData(p,prior)[1],f=visitFigures(p,prior)[1];
      const subject=t.theory?TheoryData.specs[d.output].title:labSetting(d);
      const q=MX.say(s,'me','「これ、覚えてる？」向こうの学生が開いたのは、'+prior.year+'のときに一緒に'+
        (t.theory?'計算した':'測った')+'「'+subject+'」の'+(f?'図':'データ')+'だ。今日はこの続きからだ！',
        t.theory?'room':'lab',heading(0,t.theory)+'　前回の研究ノート');
      if(t.theory)q.calculationVisit=true;
      if(f)q.figure=figureRef(s,p,f);
      else q.measurements=measurementRef(s,p,d);
    }
    function reserve(s,t){
      const n=s.m.w-t.start;
      if(t.theory)return MX.force(s,'travel:calculate',heading(n,true)+'　'+visitLabels[n],MX.date(t.start+3)+'まで海外の理論研究室で共同計算。');
      MX.force(s,'travel:experiment',heading(n)+'　'+labels[n],MX.date(t.start+3)+'まで現地で共同測定。');
    }
    // A new invitation replaces doc.overseas. Resolve each earlier visit by
    // its notebook and acquisition week, including pre-141 records.
    const visitData=(p,v)=>p.data.filter(d=>d.overseas&&d.w===v.start+3);
    const visitTitle=(v,part)=>'D'+(MX.cal[v.start].y-2)+'の'+(v.theory?'海外共同計算':title)+'　'+
      ['図を送信','海の向こうからの返事','掲載のお祝い','約束した再測定の比較'][part];
    function visitFigures(p,v,archive=false){
      // Some acquisitions produce several panels. Pick one representative
      // trace per run, in the same order as the original measurements.
      const pair=visitData(p,v);
      if(pair.length!==2)return [];
      return pair.map((d,i)=>{
        // Only the album may look through a later failed re-analysis.
        // A legacy sent title is scoped to the original acquisition.
        if(archive&&v.sentFigures&&!v.theory&&v.figureTitles?.[i]){
          const title=v.figureTitles[i];
          const found=p.figs.find(f=>p.data[f.data]===d&&!f.phase&&f.title===title);
          if(found)return found;
          // A derivative may have been learned since the original R(T) plot.
          return p.figs.find(f=>p.data[f.data]===d&&!f.phase&&f.resistanceDerivative&&
            f.title.replace('電気抵抗と温度微分','電気抵抗').replace('・温度微分','')===title);
        }
        const matches=f=>p.data[f.data]===d&&!f.phase&&f.outcome!=='miss';
        const focus=d.sweep43?({splitting:'splitH',current:'currentShift'})[p.key]:
          d.beam44?'edc':d.mode==='t1'?'t1rate':d.mode==='spectrum'?'knight':undefined;
        return p.figs.find(f=>matches(f)&&f.derived===focus)||p.figs.find(matches);
      });
    }
    function comment(p,d,figure){
      if(d.beam44)return d.temperature===77?
        '77 Kの図も届いたよ。金のフェルミ端でエネルギーの基準をそろえたら、20 Kの図と見比べやすいね。':
        'Γ–X方向も測ってよかったね。Γ–MとΓ–Xの経路を描き込んだ、あの日のノートも送るよ。';
      if(d.sweep43){
        const tip={current:figure.derived==='currentShift'&&figure.points.every(pt=>pt[1]===0)?
          'この温度では電流を反転してもずれが見えないね。2 Kの図と並べると、違いがよく分かるよ。':
          '電流の向きを変えたときのずれ、無通電の点を基準にするとよく分かるね。',
          splitting:figure.unresolved?.length?'一本に見えるところは未分離だね。線幅を調べると、どこまで小さな分裂幅を見分けられそうかな？':
            '磁場が同じ点どうしを見比べたよ。分裂幅を温度ごとに並べてみたくなるね。',
          piezo:'引っ張る前の磁化をそれぞれ引いてみたよ。圧縮した側とも比べてみて！'};
        return d.temperature+' Kの図、ありがとう！　'+tip[p.key];
      }
      if(d.mode==='t1')return 'あの晩、最後まで待った回復曲線がこの一点になるんだね。シフトの図と温度軸を合わせてみたよ。';
      if(d.mode==='spectrum')return '磁場を変えるたびに周波数の基準を取り直したよね。あのときの記録も図の横に並べてみたよ。';
      if(p.key==='pressure')return d.pressure+' GPaの図を常圧の図と並べて見てるよ。圧力計を何度も二人で読み直したの、覚えてる？';
      if(d.mode==='mag')return '同じ結晶で測った抵抗と磁化を並べたよ。温度計の取り付けを工夫した甲斐があったね。';
      if(d.sample==='B')return '試料Bの図も届いたよ！　あの日撮った結晶の写真に、どちらが試料Aか書き込んでおいたよ。';
      return d.field+' Tの図も届いたよ。ゼロ磁場のときと温度を下げる速さをそろえたから、細かいところまで比べられるね。';
    }
    // A visit can have several analysis panels per run. Only compare
    // the same observable and condition from the actual preceding visit.
    function priorVisitFigure(m,p,v){
      const prior=m.doc.visitsAbroad.findLast(r=>r.project===v.project&&r.start<v.start&&r.completed!==false);
      return prior&&visitFigures(p,prior)[1];
    }
    function previousFigure(m,p,v,f){
      if(v.theory||v.followUp?.goal!=='repeat'||!f)return;
      const before=priorVisitFigure(m,p,v);
      if(!before||before.derived!==f.derived||before.xlabel!==f.xlabel||before.ylabel!==f.ylabel||
        before.angle!==f.angle||conditionKey(p.data[before.data])!==conditionKey(p.data[f.data]))return;
      return before;
    }
    function visitQuantity(d,f){
      if(f.derived==='knight')return fieldLabel(d.field)+'のナイトシフト';
      if(f.derived==='t1rate')return fieldLabel(d.field)+'の1/T₁';
      if(f.derived==='splitH')return d.temperature+' Kの分裂幅';
      if(f.derived==='currentShift')return d.temperature+' Kのシフト';
      return labSetting(d);
    }
    function returnReply(v,d,f,before){
      const term=v.theory?TheoryData.specs[d.output].title:visitQuantity(d,f);
      const then=v.followUp.year+'の記録';
      const splitAdvice=()=>{
        const fields=g=>new Set((g?.points||[]).filter(([,y])=>Number.isFinite(y)).map(([x])=>x));
        const now=fields(f),prev=fields(before);
        if(!now.size)return before&&!prev.size?
          'どちらも未分離だね。同じ磁場で線幅を比べて、分解能より小さな分裂が隠れていないか考えよう。':
          '今回は未分離だね。線幅と分解能から、どこまで小さな分裂が隠れるか考えよう。';
        if(!before)return '二本に分けて読めた磁場と、そのときの線幅を確かめよう。';
        if(!prev.size)return '前回は未分離だったね。今回はどの磁場で二本に分かれたか、線幅と一緒に確かめよう。';
        const common=[...now].filter(h=>prev.has(h));
        if(!common.length)return '二本に分けて読めた磁場が違うね。両方の線幅と分解能を確かめよう。';
        if(f.unresolved?.length||before.unresolved?.length||common.length<Math.max(now.size,prev.size))
          return '同じ磁場で二本に分けて読めたところだけ、分裂幅を比べてみよう。未分離の印も残してね。';
        return v.followUp.goal==='repeat'?'同じ磁場での分裂幅を比べてみよう。':'同じ磁場のところで、二本の線の間隔を読み比べてみよう。';
      };
      if(v.followUp.goal==='repeat'){
        if(!v.theory&&!before)return '今回は'+term+'の図を送るね。'+then+'も同じ条件で解析できたら、再現性を確かめよう。';
        const focus=v.theory?'入力条件をそろえるところから、お互いの計算をたどってみよう。':
          f.derived==='knight'?(f.originalSeries?.length>1?'低温で分かれた二つのピークのシフトを、それぞれ比べてみよう。':'温度を下げたときのシフトの変化を比べてみよう。'):
          f.derived==='t1rate'?'同じ温度で緩和率を見比べよう。山の位置はどうかな？':
          f.derived==='splitH'?splitAdvice():
          f.derived==='currentShift'?'電流の向きでシフトがどう変わるか、比べてみよう。':
          d.mode==='arpes'?'同じ放出角でピークの位置を比べてみよう。':
          '軸の範囲をそろえたよ。どこまで同じ形になるか、一緒に見てみよう。';
        return term+'を'+then+'に重ねてみたよ。再現性が気になってたんだ。'+focus;
      }
      const next=v.theory?'この量には模型のどの項が効くか、次のセミナーで話そう！':
        d.mode==='arpes'?'測った経路を描き込んだら、分散を追える範囲が見えてきたよ。':
        d.sweepKind==='splitting'?splitAdvice():
        d.sweepKind==='current'?'電流を反転したときのずれ、温度を変えるとどうなるかな？':
        d.sweepKind==='piezo'?'圧縮と引っ張りで、温度による変化を見比べてみよう。':
        d.mode==='t1'?'シフトの図と温度軸をそろえてみよう。':
        f.derived==='knight'?'温度を下げたときにシフトがどう変わるか、見比べてみよう。':
        d.pressure!=null?'転移が見えなかった圧力も、測定下限を相図に書いておこう。':
        '同じ温度範囲を拡大して見比べよう。細かい違いまで追えそうだね。';
      return then+'の隣に、'+(v.followUp.goal==='extend'?'初めての条件で得た':'今回の')+term+'を並べたよ。'+next;
    }
    function restoreReply(m){
      for(const q of m.queue){
        if(!q.figure||q.visitRepeat||!q.title?.endsWith('海の向こうからの返事'))continue;
        const v=m.doc?.visitsAbroad?.find(r=>!r.theory&&r.followUp?.goal==='repeat'&&visitTitle(r,1)===q.title&&r.project===q.figure.project);
        if(!v||v.lateComparison)continue;
        const p=m.projects[v.project],f=p?.figs[q.figure.index];
        if(!f||visitFigures(p,v)[1]!==f)continue;
        const prev=previousFigure(m,p,v,f);
        if(prev)q.visitRepeat=[prev.data,f.data];
        q.text='もう返事が来た。「'+returnReply(v,p.data[f.data],f,prev)+'」';
      }
    }
    function delayedComparison(s,v){
      if(v.theory||v.followUp?.goal!=='repeat'||v.compared!==false)return;
      const p=s.m.projects[v.project],f=p&&visitFigures(p,v)[1];
      const before=f&&previousFigure(s.m,p,v,f);
      if(!before)return;
      v.compared=true;
      v.lateComparison=true;
      const q=MX.say(s,'me',v.followUp.year+'の解析もできたと伝えたら、図が届いた。「'+
        returnReply(v,p.data[f.data],f,before)+'」','room',visitTitle(v,3));
      q.figure=figureRef(s,p,f);
      q.visitRepeat=[before.data,f.data];
    }
    function sendVisitFigures(s,v){
      if(v.sentFigures)return delayedComparison(s,v);
      const p=s.m.projects[v.project];
      if(!p||!!v.theory!==(p.kind==='theory'))return;
      const figs=visitFigures(p,v);
      if(figs.length!==2||!figs.every(Boolean))return;
      v.sentFigures=true;
      const [one,two]=figs.map(f=>v.theory?TheoryData.specs[f.output].title:f.title.replace('・海外共同実験',''));
      const lines=v.theory?[
        '「'+one+'」と「'+two+'」。二枚そろった！　あのときの約束、覚えてるかな。現地で一緒に計算した学生にメールで送ってみた。',
        '返事だ。「最後の桁で悩んだのを覚えてる？　'+two+'の図に私の計算も重ねてみたよ。色を変えたのに、一方の線が見えないくらいぴったり！」'
      ]:[
        '「'+one+'」と「'+two+'」。二枚そろった！　約束どおり、一緒に測った学生に図を送った。',
        'もう返事が来た。「'+comment(p,p.data[figs[1].data],figs[1])+'」'
      ];
      if(!v.theory)v.figureTitles=figs.map(f=>f.title);
      const previous=previousFigure(s.m,p,v,figs[1]);
      if(!v.theory){
        // Freeze only the two outgoing plots. Later edits must not change the mail.
        v.sentPanels=figs.map((f,i)=>LabMemories.sentPanel(s,p,f,i?previous:null));
      }
      if(!v.theory&&v.followUp?.goal==='repeat')v.compared=!!previous;
      if(v.followUp){
        // A different temperature can still have common fields. Don't overlay it as a repeat.
        const compare=figs[1].derived==='splitH'&&v.followUp.goal!=='repeat'?priorVisitFigure(s.m,p,v):previous;
        lines[1]='もう返事が来た。「'+returnReply(v,p.data[figs[1].data],figs[1],compare)+'」';
      }
      lines.forEach((text,i)=>{
        const q=MX.say(s,'me',text,'room',visitTitle(v,i));
        q.figure=figureRef(s,p,figs[i]);
        if(i===1&&previous)q.visitRepeat=[previous.data,figs[i].data];
        if(i===1&&v.theory&&v.followUp?.goal==='repeat'){
          const before=s.m.doc.visitsAbroad.findLast(r=>r.project===v.project&&r.start<v.start&&r.completed!==false);
          const first=before&&visitData(p,before)[1];
          const indices=[p.data.indexOf(first),figs[i].data];
          const plot=MTheory.visitComparison(p,indices);
          if(plot){
            q.visitRepeat=indices;
            const [a,b]=plot.series;
            const traces=d=>JSON.stringify([d.points,d.branches]);
            if(traces(a)===traces(b))q.text='もう返事が来た。「'+two+'を'+v.followUp.year+'の記録に重ねてみたよ。入力からやり直しても、ぴったり重なったね！　これで再現性も確かめられたよ。」';
          }
        }
      });
    }
    function visitPublication(s,paper){
      const m=s.m,p=m.projects[paper.project],visits=m.doc?.visitsAbroad;
      if(!paper.first||!p||!visits?.length)return;
      const panels=[...(paper.figures||[]),...(paper.supplementFigures||[]).filter(f=>f.project===paper.project)];
      const data=new Set(panels.flatMap(f=>MPaper.sources(p,f)));
      for(const v of visits){
        if(v.project!==paper.project||v.publication)continue;
        const chosen=visitData(p,v).find(d=>data.has(d));
        if(!chosen)continue;
        // Publications run before the weekly notebook check. An older save
        // can already contain both figures when the acceptance goes online.
        sendVisitFigures(s,v);
        v.publication=paper.published;
        const text=v.theory?
          '海外で一緒に計算した学生からメールが来た。「'+paper.journal+'の論文、読んだよ！　'+TheoryData.specs[chosen.output].title+'の図、みんなで見たんだ。掲載おめでとう！　あの日の黒板の写真と一緒に、研究室に飾っておくね」':
          '海外で一緒に測った学生からメールが来た。「'+paper.journal+'に載ったね、おめでとう！　あの夜、二人して測定ログを開いたのが懐かしいな。今度は研究室のみんなで論文を開いたよ！」';
        MX.say(s,'me',text,'room',visitTitle(v,2));
      }
    }
    // One return visit per student. Keep it tied to the notebook opened
    // abroad, even after the next project or invitation has taken its place.
    const welcome='今度は、うちの研究室へ';
    const guestIdeas={
      theory:[
        '計算環境を案内する',
        '入力ファイルの横に、計算に使ったプログラムの版と、最初に確かめる小さな計算例を置いている。「うちの計算機でも、これならすぐ確かめられる！」',
        'あの小さな計算例、こっちでも付けるようにしたよ。今朝、新しく来た学生が一人で同じ答えを出せたんだ。'
      ],
      beam:[
        '試料の向きを決めるところを見せる',
        '試料ホルダーの写真に、結晶の向きと分光器のスリットの向きを描き込んだ。「あ、だから前の写真にも矢印が二本あったんだ！」',
        '今度のビームタイムから、うちでも写真に二本の矢印を入れてるよ。夜の交代のとき、説明がずいぶん楽になった。'
      ],
      macro:[
        '結晶を取り付けるところを見せる',
        '結晶を固定する前と後に一枚ずつ写真を撮る。「なるほど、取り付けたら裏に隠れる面も、後から確認できるんだ」',
        'うちでも結晶を付ける前に一枚撮るようにしたよ。昨日は、試料を外さずに向きを確かめられた！'
      ],
      nmr:[
        'プローブの調整を見せる',
        '同調を取ったときの波形に、周波数と温度を書き添えて保存する。「あのときも、冷やしたらずいぶんずれたよね」',
        'あの日から、同調を取り直すたびに波形も残してる。昨日の波形と比べたら、ずれにすぐ気づけたよ。'
      ],
      home:[
        '低温測定の配線を見せる',
        '装置の前で、配線の写真とノートの端子番号を照らし合わせた。「この番号、測定ファイルにも入れてあるんだね」',
        'うちでも配線の写真に端子番号を振って、測定ファイルに残し始めたよ。半年後の自分に感謝されそう！'
      ]
    };
    function hostWeek(s){
      const m=s.m,d=m.doc,r=d.guest;
      if(m.done||m.stage!=='plan'||m.force||m.absentSince!=null||d.career?.pending!=null||
         d.degree?.passed||MSocial.atBeamline(m)||m.meetings?.attended===m.w||
         m.queue.some(q=>q.choices?.length))return;
      if(r){
        if(!r.due||m.w<r.due||r.sent)return;
        const body=r.path==='notes'?r.kind==='theory'?
          'こっちでも、収束しなかった条件の隣に、次に何を変えたか書くようにしたよ。あのノートを見せてくれた後輩にも、お礼を伝えてね。':
          '今週から、うちのノートにも「次の人へ」の欄を作ったよ。交代した人が、そこに返事を書いてくれたんだ。後輩にもよろしく！':
          guestIdeas[r.kind][2];
        r.sent=m.w;
        MX.say(s,'me','研究室を案内したあの人からメールだ。\n「'+body+'」','room','海の向こうの研究室でも');
        return;
      }
      if(m.w>MX.limit(m)-6||m.exhaust>=2||m.theory?.jobs?.some(j=>j.method===0)||
         MEvents.blocked(s,m.w)||m.life?.shopping||m.projects.some(p=>p.pending)||
         m.papers.some(p=>p.accumulating)||DDegree.calendar(s,m.w).length||DCareer.calendar(s,m.w).length)return;
      const v=d.visitsAbroad?.findLast(v=>v.completed!==false&&m.w>=v.start+10&&
        m.projects[v.project]&&visitData(m.projects[v.project],v).length===2);
      if(!v)return;
      const p=m.projects[v.project],kind=m.lab==='home'&&p.kind==='nmr'?'nmr':m.lab;
      const student=MSocial.members(s).find(a=>a.year==='M1'||a.year==='M2');
      if(!guestIdeas[kind]||!student)return;
      d.guest={week:m.w,start:v.start,kind,junior:student.id};
      MX.say(s,'me','研究室のドアから、見覚えのある顔がのぞいた。海外で「'+p.title+'」を一緒に'+
        (v.theory?'計算した':'測った')+'学生だ！　「今度は私が来ちゃった。案内してくれる？」','room',welcome);
      MX.ask(s,'me',v.theory?'「あのときの計算、こっちではどうやって条件を残してるの？」':'「あのときの測定、こっちではどうやってるの？」',[
        {id:'travel:host:setup',label:guestIdeas[kind][0]},
        {id:'travel:host:notes',label:'後輩にノートを見せてもらう'},
        {id:'travel:host:pass',label:'今日はあいさつだけにする'}
      ],'room',welcome);
    }
    function showAround(s,path){
      const m=s.m,r=m.doc.guest;
      if(!r||r.week!==m.w||r.path||!['setup','notes','pass'].includes(path))return;
      r.path=path;
      const line=(id,text,place='room')=>{MX.say(s,id,text,place).side=welcome;};
      if(path==='pass'){line('me','今度はこっちの学食でご飯を食べよう、と話して手を振った。');return;}
      r.due=m.w+3;
      if(path==='setup')line('me',guestIdeas[r.kind][1],r.kind==='theory'?'room':'lab');
      else{
        line(r.junior,r.kind==='theory'?'ここ、収束しなかったときの記録です。隣に次の計算で変えた条件を書いてます。':
          'この「次の人へ」って欄、交代のときに書くんです。こっちは次に測った人からの返事です。');
        line('me','「その欄、うちのノートにも欲しいなあ」。二人でページをめくりながら、いつの間にか英語で盛り上がってる。');
      }
    }
    function week(s){
      const m=s.m,priorTrip=trip(s);
      if(away(s)){reserve(s,priorTrip);return;}
      if(!m.force)for(const v of m.doc?.visitsAbroad||[])if(!v.theory)sendVisitFigures(s,v);
      if(priorTrip?.y===m.y||!clear(s)){hostWeek(s);return;}
      // A separate draw keeps declining the invitation neutral for local
      // experiments. One invitation at most per academic year.
      const slot=m.y*10+(m.month===7?1:m.month===1?3:2);
      if(m.doc.lastTravelSlot===slot){hostWeek(s);return;}
      m.doc.lastTravelSlot=slot;
      const draw=MX.roll({seed:s.seed^Math.imul(m.w,0x9e3779b9)^0x62b7ac1});
      // The home lab has fewer open windows around its July presentation.
      const rate=m.month===1?.18:(m.y<=4?.27:.20)+(m.lab==='home'?.12:0);
      if(draw>=rate){hostWeek(s);return;}
      const p=current(s);
      const t=m.doc.overseas={start:m.w,y:m.y,project:m.active,status:'offered'};
      const previous=previousPair(m,p,t);
      if(p.kind==='theory'){
        t.theory=true;
        t.plan=MTheory.visitPlan(p,previous?.[1]);
        MX.ask(s,'prof','海外の理論グループから「'+p.title+'」を一緒に計算しないかって。今週から4週間、向こうの学生と同じ模型を使って、別の角度からも確かめられるよ。旅費は研究室で出すよ。',[
          {id:'travel:stay',label:'今回は研究室で進めます',desc:'今週は予定どおりに過ごす。'},
          {id:'travel:go',label:'海外で共同計算をします',desc:MX.date(m.w+3)+'までの4週間。「'+TheoryData.specs[t.plan.base].title+'」と、現地で選ぶもう1件の高精度データを持ち帰る。'}
        ],'room','先生からの提案　海外共同計算');
        return;
      }
      if(previous)t.plan=returnPlan(p,previous);
      const where=p.kind==='arpes'?'海外の放射光施設で、高分解能のビームラインが使えるんやけど、':
        p.kind==='nmr'?'海外の共同研究先で、感度のいいプローブが使えるんやけど、':
        '海外の共同研究先で、温度を細かく制御できる装置が使えるんやけど、';
      MX.ask(s,'prof',where+'「'+p.title+'」の試料、持って行ってみる？　今週から4週間、向こうの学生と一緒に測れるよ。旅費はこちらで出せるから。',[
        {id:'travel:stay',label:'今回は研究室で進めます',desc:'今週は予定どおりに過ごす。'},
        {id:'travel:go',label:'海外で実験してきます',desc:MX.date(m.w+3)+'までの4週間。現地で比較条件を選び、帰国後に解析する。'}
      ],'room','先生からの提案　海外実験');
    }
    function choose(s,id){
      const m=s.m,t=trip(s);
      if(id.startsWith('travel:host:'))return showAround(s,id.split(':')[2]);
      if(!t)return;
      if(t.status==='offered'&&t.start===m.w){
        if(id==='travel:stay'){
          t.status='declined';
          MX.say(s,'prof','うん、分かった。先方には私から返事しとくね。','room',t.theory?'海外共同計算の返事':'海外実験の返事');
        }else if(id==='travel:go'&&t.project===m.active&&clear(s)){
          t.status='away';
          (m.doc.visitsAbroad??=[]).push({start:m.w,project:m.active,completed:false,...(t.theory?{theory:true}:{})});
          reserve(s,t);
        }
      }else if(away(s)&&m.w===t.start+1&&t.compare==null){
        if(id==='travel:first'||id==='travel:second')t.compare=Number(id==='travel:second');
      }
    }
    function complete(m,t){
      const visit=m.doc.visitsAbroad?.find(v=>v.start===t.start&&v.project===t.project);
      if(!visit)return;
      visit.completed=true;
      if(t.revisit)visit.followUp={year:t.revisit.year,goal:!t.compare?'repeat':t.plan.fresh?'extend':'contrast'};
    }
    function doAction(s,id){
      if(!away(s)||id!==(trip(s).theory?'travel:calculate':'travel:experiment'))return;
      const m=s.m,t=trip(s),p=m.projects[t.project],n=m.w-t.start;
      if(t.last===m.w)return;
      t.last=m.w;
      if(t.theory){
        MTheory.visitWeek(s,p,t,n,heading(n,true));
        if(t.revisit&&n===0)openRecord(s,p,t);
        if(t.status==='returned')complete(m,t);
        return;
      }
      const plan=t.plan||proposal(p),label=heading(n);
      MX.gain(s,'exp',MBeam.practiceGain(s,4));effort(s,2);
      if(n===0){
        const more=m.doc.visitsAbroad.length>1;
        MX.say(s,'me',more?'英語での打ち合わせ、少し慣れてきた。今日は自分から、装置の前でノートを開いた。':
          '空港から電車を乗り継いで、ようやく研究室に着いた。用意してきた英語、最初の質問で全部飛んでもうた。','lab',label+'　到着');
        if(t.revisit)openRecord(s,p,t);
        else MX.say(s,'me','ノートに図を描いたら、隣の博士学生がペンを持ってきて、測りたい範囲に丸をつけてくれた。そこ！　まさにそこが見たいんよ。','lab','二人で立てた測定計画');
      }else if(n===1){
        MX.ask(s,'me',plan.line+(t.revisit?'　「前回と同じ条件でもう一度確かめる？　それとも、別の条件を試す？」':'　残りの時間で、何と比べよう？'),plan.choices.map(([label,desc],i)=>({id:i?'travel:second':'travel:first',label,desc})),'lab',label+'　基準の測定');
      }else if(n===2){
        const [labelText,,setting]=plan.choices[t.compare];
        const summary=t.revisit?labelText+'。'+labSetting(setting)+'だね':labelText;
        MX.say(s,'me','「'+summary+'」。交代の前に、二人で条件を読み合わせた。測定を始めた途端、昨日の説明に抜けがなかったか気になってきた。','lab',label+'　比較測定');
        MX.say(s,'me','夜中にログを開いたら、向こうの学生も同じファイルを見てた。「心配で寝られなくて」って。どこにいても一緒やなあ。','lab','深夜の測定ログ');
      }else{
        const before=p.data.length;
        for(const overrides of [{},plan.choices[t.compare][2]]){
          const config=completeSettings(p,{...plan.base,...overrides,fine:true,overseas:true});
          if(!config.sweep43)config.refineGrid=true;
          const d=record(s,p,config);
          d.title+='・'+title;
        }
        if(p.kind==='arpes')p.verified=beamVerified(p);
        if(p.pick==null)p.pick=before;
        t.status='returned';complete(m,t);
        MX.gain(s,'talk',3);
        const report=t.revisit?'前回の記録と今回のデータを並べて、'+(t.compare?'条件を変えた理由':'再現性をどう調べるか')+'を二人で説明した。':
          '最初の日に二人で描いた図の横に、今度は測ったデータを並べて説明できた。';
        MX.say(s,'me','最終日のミーティング。'+report+'拍手がうれしくて、ちょっと泣きそうになった。','lab',label+'　帰国前の報告');
        const crystal=p.data[before]?.crystal44&&Number.isFinite(p.data[before].tc)&&!p.synthRevealed;
        const reaction=crystal?crystalReaction(p,p.data[before])+'　':'';
        if(crystal)markNoticed(s,p,'synthRevealed');
        MX.say(s,'me',reaction+'高精度のデータを2件、研究ノートに保存した。帰ったら「解析・文献」で図にして、あの人にも送ろう。','lab','海外実験の成果').measurements=measurementRef(s,p,...p.data.slice(before));
        found(s,p);
      }
    }
    return {away,week,choose,doAction,calendar,visitData,visitTitle,visitFigures,previousFigure,restoreReply,sendVisitFigures,visitPublication};
  })();
  const waiting=p=>p.data[p.pick]&&!p.data[p.pick].analyzed?p.data[p.pick]:p.data.find(d=>!d.analyzed);
  const effort=(s,n)=>MX.gain(s,'energy',-n);
  const measuring=(s,n)=>effort(s,Math.max(1,n-(equipped(s,'logger')?3:0)));
  const costAnalysis=s=>effort(s,has(s,'mug')?2:4);
  function skill(s,pc=false){
    MX.gain(s,'analysis',MX.int(s,2,4)+(pc?2:Number(MX.has(s,'graphbook'))));
    costAnalysis(s);
  }
  function readingTier(s){
    // Older graduate saves already used the current score for new figures.
    return s.m?.figureReadingTier??Math.max(Research.readingTier(s.research||{}),Research.skillTier(s.stats.read));
  }
  function unlockReading(s,p,tier){
    const previous=readingTier(s);
    if(tier<=previous)return;
    s.m.figureReadingTier=tier;
    const gain=tier-previous;
    let improved=false;
    for(const project of s.m.projects){
      if(project.kind==='arpes'||project.kind==='theory')continue;
      const gains=new Map();
      for(const f of project.figs){
        if(f.key?.startsWith('pair:'))continue;
        const increase=Math.max(0,Math.min(gain,figureLimit(project,f)-f.lv));
        if(f.key)gains.set(f.key,increase);
        if(increase>0){
          f.levelReason||='以前の図 Lv.'+f.lv;
          addGrade(f,'文献読解力の成長',increase);improved=true;
        }
      }
      // B4 comparisons sum the component levels. Add their actual gains,
      // keeping previous analysis adjustments. Graduate overlays are live.
      for(const f of project.figs){
        if(!f.key?.startsWith('pair:')||f.lv>=15)continue;
        const parts=f.key.split(':').slice(1);
        const kind=f.comparisonCategory||parts.find(k=>!Number.isInteger(+k))||'single';
        const ids=f.sourceIds??parts.filter(k=>Number.isInteger(+k));
        const extra=ids.reduce((n,id)=>n+(gains.get(kind+':'+id)??gain),0);
        if(extra){
          f.levelReason||='以前の比較図 Lv.'+f.lv;
          limitGrade(addGrade(f,'元の図の上昇分',extra),15);
          improved=true;
        }
      }
    }
    if(!improved&&p.kind==='arpes'&&Math.floor(tier/2)===Math.floor(previous/2))return;
    const example=[
      'この論文、温度の順に色を変えてる。これなら変化を目で追いやすいな。',
      '条件の違う図を、同じ目盛りで並べてる。どこが変わったか、ひと目で分かるな。',
      '白黒で印刷しても見やすいと思ったら、点の形まで変えてあるんだ。',
      '図の隅に拡大図を入れると、全体の傾向も細かい違いも見せられるな。',
      '点が測定値で、実線が計算結果か。曲線のすぐそばに説明があると、迷わず読めるな。',
      '誤差棒を入れると、どこまでがばらつきで説明できるか見えてくるな。',
      'この図、測定条件を変えた理由まで伝わってくる。こういう一枚を描きたかったんだ。'
    ][tier-1];
    const scene=MX.say(s,'me',example,'room',improved?'研究ノートの図を見直した':'図の見せ方を学んだ');
    if(improved)scene.changes=[G.figureBonusChange(previous,tier)];
  }
  // Share the base contributions with the profile. Only replotting uses
  // the literature bonus for facility data, whose initial grade uses prep.
  function figureBonuses(s,p){
    // Calculations use the reading score at launch. Reanalysis uses the
    // same capped improvement tiers as in the experimental laboratories.
    if(p.kind==='theory')return {facility:false,read:Math.floor(s.stats.read/30),improve:Math.floor(Research.skillTier(s.stats.read)/2)};
    const facility=p.kind==='arpes', tier=readingTier(s);
    return {facility,read:facility?0:tier,improve:Math.floor(tier/2)};
  }
  // The lucky batch stays the same through repeated runs and peer review.
  // Only physical measurements expose it, not an XRD identification alone.
  const figureLimit=(p,f)=>p.synthesisTc===50&&f?.mode!=='xrd'?20:15;
  // Compute the displayed reasons at the same instant as the grade. Neither
  // later skill gains nor consumed equipment should change a past roll.
  const startGrade=(lv,label='基本')=>({lv,levelReason:label+' Lv.'+lv});
  function addGrade(record,label,delta){
    if(!delta)return record;
    record.levelReason+='　'+label+' '+(delta>0?'+':'−')+Math.abs(delta);
    record.lv+=delta;
    return record;
  }
  function limitGrade(record,limit){
    if(record.lv>limit){
      record.levelReason+='　上限 Lv.'+limit;
      record.lv=limit;
    }
    return record;
  }
  function keepGrade(record,previous){
    if(record.lv<previous){
      record.levelReason+='　前回の Lv.'+previous+' を維持';
      record.lv=previous;
    }
    return record;
  }
  // Match the actual dispersion from this run, including a later replot.
  // A separate improvement to the derivative must never be lost on reload.
  function gradeSecond(p,f,creating=false){
    if(!f?.beam44||f.derived!=='second'||!Number.isInteger(f.data))return;
    const band=p.figs.find(g=>g.beam44&&!g.derived&&g.data===f.data);
    if(!Number.isFinite(band?.lv))return;
    const score=addGrade(startGrade(band.lv,'元のバンド分散図'),'二階微分',1);
    limitGrade(score,figureLimit(p,f));
    if(creating||score.lv>f.lv||score.lv===f.lv&&!f.edits)Object.assign(f,score);
  }
  function syncDerivative(p,band){
    if(band.beam44&&!band.derived)gradeSecond(p,p.figs.find(g=>g.derived==='second'&&g.data===band.data));
  }
  function updatedPlot(previous,next){
    if(!previous)return next;
    if(previous.edits)next.edits=previous.edits;
    if(previous.book)next.book=true;
    return keepGrade(next,previous.lv);
  }
  // TN and Tc share a field. A measurement limit also documents one setting.
  function phaseConditions(f){
    return f.conditionCount??new Set([...(f.points||[]),...(f.limits||[])].map(([x])=>x)).size;
  }
  function addPhaseBonus(score,count){
    return addGrade(score,'追加'+count+'条件',3*count);
  }
  // Use the grade actually earned by this measurement, including equipment
  // and the analysis result. Never roll again or count an extra panel twice.
  function sourceLevel(s,p,i){
    const d=p?.data[i];
    if(!d)return;
    const id=d.w===0?(d.rawId??s.research?.raw?.[i]?.id):null;
    const source=p.figs.find(g=>!g.phase&&g.data===i&&(!g.derived||g.derived==='t1rate'))||
      (id!=null&&p.figs.find(g=>g.key==='single:'+id));
    return source?.lv??grade(s,p,d);
  }
  function phaseLevels(s,p,f,rows){
    const archive=s.m.projects[0];
    if(rows)return rows.map(([,d])=>{
      const i=p.data.indexOf(d);
      return i<0?sourceLevel(s,archive,archive.data.indexOf(d)):sourceLevel(s,p,i);
    });
    if(f.phaseSources?.length){
      // TN and Tc can come from different runs. Average those runs within
      // the field, then give the field the same weight as a single limit.
      const groups=new Map();
      for(const v of f.phaseSources){
        const axis=v.currentMA??v.fieldT;
        const group=groups.get(axis)||new Map();
        const q=p.key==='continue'&&v.week===0?archive:p;
        group.set((q===p?'local':'archive')+v.source,sourceLevel(s,q,v.source));
        groups.set(axis,group);
      }
      return [...groups.values()].map(g=>[...g.values()].reduce((a,b)=>a+b,0)/g.size);
    }
    return [...(f.dataIndices||[]).map(i=>sourceLevel(s,p,i)),
      ...(f.archiveIndices||[]).map(i=>sourceLevel(s,archive,i))];
  }
  function gradePhase(s,p,f,prior,base,rows){
    const limit=figureLimit(p,f);
    p.phaseCount=phaseConditions(f);
    const extra=Math.max(0,p.phaseCount-3);
    // Recompute an ordinary automatic diagram from its complete source set.
    // Carrying a provisional three-point average into the next four-point
    // diagram would reintroduce the order bias. Preserve rework and old saves.
    const added=Math.max(0,extra-(prior?.extraConditions||0));
    const protect=prior&&(prior.edits||prior.lv!==prior.autoPhaseLevel);
    const kept=protect&&limitGrade(addPhaseBonus(startGrade(prior.lv,f.sweep43?'前回のまとめ図':'前回の相図'),added),limit);
    const levels=phaseLevels(s,p,f,rows);
    const score=levels.length&&levels.every(Number.isFinite)?combinedGrade(levels):
      base==null?gradeDetails(s,p,{}):startGrade(base,'今回の図');
    addGrade(score,f.sweep43?'まとめ図':'相図',2);
    limitGrade(addPhaseBonus(score,extra),limit);
    if(base==null)gradeFigure(s,p,f,score);
    else Object.assign(f,score,{autoPhaseLevel:score.lv});
    if(kept&&kept.lv>f.lv)Object.assign(f,kept);
    if(prior&&prior!==f){
      if(protect)updatedPlot(prior,f);
      else if(prior.book)f.book=true;
    }
    if(extra)f.extraConditions=extra;
  }
  function gradeDetails(s,p,d){
    const bonus=figureBonuses(s,p);
    if(p.kind==='theory')return MTheory.dataGrade(p,d,bonus.read);
    if(bonus.facility){
      const prep=d.prep??0;
      return d.overseas?addGrade(startGrade(10,'海外共同実験'),'試料準備の半分',Math.floor(prep/2)):
        addGrade(startGrade(prep,'試料準備'),'解析',1);
    }
    const score=startGrade(1);
    addGrade(score,'文献読解力',bonus.read);
    if(d.fine)addGrade(score,'高精度',1);
    if(p.calibrated&&d.fine)addGrade(score,'装置の校正',1);
    if(d.overseas)addGrade(score,'海外共同実験',Math.max(2,10-score.lv));
    limitGrade(score,15);
    if(p.synthesisTc===50&&d.mode!=='xrd'){
      addGrade(score,'新物質の発見',10);
      limitGrade(score,20);
    }
    return score;
  }
  const grade=(s,p,d)=>gradeDetails(s,p,d).lv;
  function combinedGrade(values,addition=0,label='比較'){
    const mean=values.reduce((sum,v)=>sum+v,0)/values.length;
    const value=Math.round(mean);
    return addGrade({lv:value,levelReason:values.length+'件の平均 '+Number(mean.toFixed(2))+' → Lv.'+value},label,addition);
  }
  function figureItems(s,f,score,limit){
    const pc=has(s,'pc')&&score.lv<limit&&use(s,'pc');
    const book=!pc&&score.lv<limit&&!f.book&&MLife.useBook(s,'figure');
    if(book)f.book=true;
    if(pc||book)addGrade(score,pc?'研究用パソコン':'図解法の本',pc?2:book);
    limitGrade(score,limit);
    return pc;
  }
  // Keep the failed runs compact. All peaks in the plot, the comments and the
  // archived paper figure are derived from these same simulated scans.
  function diffraction(scan){
    const peaks=[[21.4,24],[28.8,57],[33.2,100],[40.6,44],[47.6,71],[53.2,27],[59.4,39],[64.8,17]];
    if(!scan.good)peaks.push([36.8,scan.extra],[50.2,scan.extra*.56]);
    const points=[];
    for(let i=0;i<=550;i++){
      const a=num(15+i/10,1);
      const y=2.3+Math.sin(5.3*a+scan.run)*.52+Math.cos(19*a)*.62+
        peaks.reduce((v,[pos,h])=>v+h*Math.exp(-.5*((a-pos)/.177)**2),0);
      points.push([a,num(y,2)]);
    }
    return points;
  }
  function xrd(s,p){
    const past=p.xrdRuns??=[],batch=p.batch||{good:p.crystal},good=!!batch.good;
    const scan={good,run:past.length+1,w:s.m.w,extra:good?0:Math.max(17,50-10*Number(!!p.composition)-9*Number(!!p.heat)-Math.min(12,past.length*4)),
       treatment:p.crystal?'保管していた結晶':[p.composition&&'仕込み組成を変更',p.heat&&'温度条件を変更'].filter(Boolean).join('・')||'初期条件'};
    past.push(scan);delete p.batch;p.crystal=good;skill(s);
    if(!good){
      p.impurity=true;
      const msg=scan.run===1?'36.8°に余分なピークがある。光ってたのに、別の相も混じってるのか。仕込みの比率と温度を見直そう。':
        !p.heat?'36.8°のピークがまだ残ってる。次は温度の履歴を比べてみよう。':
        !p.composition?'温度を見直しても、余分なピークが残った。今度は仕込みの比率を変えてみよう。':
        'また同じ場所に弱いピークがある。条件はノートに残したし、原料の混ざり方にも気をつけてもう一度やってみよう。';
      MX.say(s,'me',msg,'lab','X線回折').diffraction={project:s.m.projects.indexOf(p),index:past.length-1};
      mentor(s,p,'synth');
      return;
    }
    p.synthesisTc??=batch.tc0??3;
    p.prep=Math.max(1,p.prep||0); // The identified crystal is ready for either low-temperature probe.
    const previous=past.length>1;
    const d={mode:'xrd',phaseOK:true,run:scan.run,w:s.m.w,analyzed:true,
      title:previous?'X線回折・結晶ごとの比較':'X線回折・目的相の同定',
      xlabel:'回折角 2θ (°)',ylabel:'回折強度 (任意単位)',points:diffraction(scan),
      observation:previous?'前の結晶にあった36.8°のピークが消えた。狙っていた相のピークは残ってる！':'狙っていた相のピークがそろった。次はこの結晶で超伝導が見えるか確かめたい。'};
    const f={mode:'xrd',data:p.data.length,title:d.title,points:d.points,xlabel:d.xlabel,ylabel:d.ylabel,
       observation:d.observation,...gradeDetails(s,p,d)};
    p.data.push(d);p.figs.push(f);
    result(s,p,f,previous?'前の図と重ねてみて。あの余分なピーク、消えたね。ここまでの苦労が伝わるし、発表ではこの二つを一緒に見せようか。':'この位置、この強度。狙っていた相のピークがそろってるね。発表でも論文でも、どんな結晶を測ったのかをこの図で見せよう。','結晶ができた！','prof','lab');
    MX.achieve(s,'crystal');
  }
  function sparseObservation(f){
    if(f.sweepKind==='splitting'&&f.unresolved?.length)return f.observation;
    const pts=(f.points||f.originalSeries?.[0]?.points||[]).filter(a=>Number.isFinite(a[0])&&Number.isFinite(a[1]));
    if(pts.length>2&&new Set(pts.map(x=>x[0])).size>2)return '';
    const unit=(f.xlabel||'').match(/[（(]([^）)]+)[）)]/)?.[1];
    const tag=x=>Number(x.toPrecision(4))+(unit?' '+unit:'');
    const name=({splitT:'分裂幅',splitH:'分裂幅',knight:'ナイトシフト',linewidth:'線幅',t1rate:'1/T₁',t1t:'1/(T₁T)'})[f.derived]||
       (f.phase?'転移温度':f.mode==='resist'?'抵抗':f.mode==='mag'?'磁化':f.mode==='ac'?'交流磁化率':'値');
    if(!pts.length)return 'この図だけでは変化の向きは決められない。元のデータと照らし合わせよう。';
    if(pts.length===1)return name+'を読み取れたのは'+tag(pts[0][0])+'の一点。ほかの条件でも追えるかな。';
    const [a,b]=pts.slice().sort((a,b)=>unit==='K'?b[0]-a[0]:a[0]-b[0]);
    if(pts.length>2||a[0]===b[0])return '同じ条件の点を重ねて、まずはばらつきを確かめよう。';
    const delta=b[1]-a[1],split=name==='分裂幅';
    const change=delta===0?'は同じだ':split?(delta>0?'が広がった':'が狭まった'):delta>0?'が大きくなった':'が小さくなった';
    return tag(a[0])+'から'+tag(b[0])+(unit==='K'?'に冷やすと、':'に変えると、')+name+change+'。'+
      (f.derived==='splitT'?'別の磁場でも同じ二つの温度で比べてみよう。':'この二点の間でどう変わるか、もう少し細かく確かめたい。');
  }
  function anomaly(s,p,f){
    // Locate a feature on this actual plotted trace, including derived curves.
    const pts=(f.points||f.originalSeries?.[0]?.points||[]).filter(a=>Number.isFinite(a[0])&&Number.isFinite(a[1]));
    let x=null,strongest=-1;
    for(let i=1;i<pts.length;i++){
      const [x0,y0]=pts[i-1],[x1,y1]=pts[i];
      if(x0===x1)continue;
      const slope=Math.abs((y1-y0)/(x1-x0));
      if(slope>strongest){strongest=slope;x=(x1+x0)/2;}
    }
    const units=(f.xlabel||'').match(/[（(]([^）)]+)[）)]/);
    const at=x==null?'このあたり':Number(x.toPrecision(5))+(units?' '+units[1]:'')+'付近';
    const note=f.heatmap?'強度の高いところをたどると、輪郭が見えてきた。別の方位でも確かめたい。':
      p.data[f.data]?.noTransition?'最低温度まで転移が見えない。ほかの条件の図と見比べたい。':
      sparseObservation(f)||(f.phase?(f.sweep43?'温度ごとの値を追っていくと、':'相図の点を追っていくと、')+at+'が気になる。条件を細かく刻んで確かめたい。':
      strongest>0?at+'を挟む区間で傾きの絶対値がいちばん大きい。別の条件でも同じ変化が出るか確かめよう。':
        '測定条件を変えてもほとんど動かない。これも手がかりだ。誤差と比べておこう。');
    f.anomaly=note;
    MX.say(s,'me',note,'room','解析大成功');
    const d=p.data[f.data];
    if(!p.finding&&!p.checked&&!p.inquiry&&d&&d.mode!=='xrd'){
      p.inquiry=inquiry(p,f.data+1);p.finding=p.inquiry.finding;
      p.since=p.data.length;p.hypothesis='fit';
    }
  }
  function gradeFigure(s,p,f,value,primary=false){
    const result=outcome(s,p,'analysis');
    f.outcome=result;
    const old=f.lv||0;
    const score=typeof value==='number'?startGrade(value):value;
    if(primary&&p.kind==='arpes')skill(s);
    else skill(s,figureItems(s,f,score,figureLimit(p,f)));
    if(result==='miss'){
      if(primary&&(p.kind!=='arpes'||f.beam44))score.lv=0;
      else keepGrade(addGrade(score,'解析に苦戦',-1),old);
    }else if(result==='great')limitGrade(addGrade(score,'大成功',1),figureLimit(p,f));
    Object.assign(f,score);
    if(result==='miss'){
      const missed=MX.say(s,'me',f.lv?'うまく合わせきれなかった。ばらつきが大きいところは、あとで見直そう。':'無理に線を引くと、かえって誤解を招きそうだ。元データは残して、もう一度やろう。','room',f.lv?'解析に苦戦':'作図を見送り');
      if((!f.lv||primary)&&p.data[f.data])missed.measurements=measurementRef(s,p,p.data[f.data]);
      mentor(s,p,'analysis');
    }else if(result==='great'&&p.kind!=='theory'){
      anomaly(s,p,f);
    }
    return f.lv>0;
  }
  // A bookmark is local to a notebook. Reading the same passage again
  // connects a method from the paper to a check on the player's own data.
  const passages={
    nmr:[
      ['磁場の向き','図の小さな矢印、結晶のどの軸に磁場をかけたかを示してた。','向きが違えばシフトも変わる。磁場の大きさだけで図を並べていたら、見落とすところだった。'],
      ['線幅','半値幅を読む前に、ピークのすそで背景を決めてる。','背景の取り方を変えても低温の広がりが残るか、元のスペクトルで確かめられる。'],
      ['回復曲線','回復の速いところだけ、待ち時間が細かく刻んである。','最初の数点を外したとき、緩和時間がどこまで変わるか見てみよう。'],
      ['シフトの基準','周波数の原点に、基準試料の名前まで添えてある。','異なる磁場の図を比べるには、基準からのずれを基準周波数で割ればいい。'],
      ['緩和率','1/T₁の横に、1/T₁Tの図も載ってる。','温度に比例する緩和なら、温度で割った図で水平になる。どの温度から外れるかが手掛かりだ。']
    ],
    splitting:[
      ['二本の線','二つの山がはっきり分かれる手前の温度も載ってる。','一本と二本で合わせた残差を見れば、肩に見えた部分をどちらが説明するか調べられる。'],
      ['分解能','装置の分解能と高温の線幅が別々に書いてある。','二本に見え始めた温度を、そのまま転移温度とは言えないんだ。'],
      ['分裂幅','磁場ごとに二本のピークの間隔を読み取ってる。','シフトの差なら分裂幅は磁場に比例するはず。一定の内部磁場で説明できるかも比べよう。']
    ],
    current:[
      ['電流反転','正負の電流を交互に流して中心周波数を記録してる。','正負の差に残るのは電流に奇な成分だ。電流が作る磁場も反転することを忘れないようにしよう。'],
      ['ジュール発熱','無通電のスペクトルを温度ごとに載せてる。','通電時の変化を、温度を上げたときの変化だけで説明できるか確かめられる。'],
      ['パルスのタイミング','電流を切ってから測るまでの時間も図に入ってる。','試料が冷える時間を見積もらないと、電流を切った直後の図にも発熱の影響が残りそうだ。']
    ],
    arpes:[
      ['光の偏光','同じ波数でも偏光を変えたら、薄かったバンドがくっきり見える。','光電子の強度には行列要素が効く。暗い部分をすぐにギャップと呼ぶのは早い。'],
      ['エネルギーの原点','測定の前後に金のフェルミ端を測ってる。','原点のずれを見積もってから、温度でバンドが動いたかを比べよう。'],
      ['へき開面','へき開から測定開始までの時間が補足資料にあった。','表面の時間変化と温度変化を分けるには、最初の条件に戻した図が役立つ。'],
      ['フェルミ面','マップにはフェルミ準位付近の積分幅が添えてある。','幅を広げると近くのバンドも混じる。分散の図で交差位置を確かめよう。'],
      ['ギャップ','角度のゼロを結晶軸に合わせてる。','角度刻みより狭い谷は見落とし得る。測定点と補間した線を分けて読もう。']
    ],
    ac:[
      ['実部と虚部','実部が変わり始める温度と、虚部のピークに別々の印がある。','遮蔽の始まりと損失が一番大きいところは一致するとは限らない。'],
      ['周波数','試料を替えても同じ周波数と振幅で測ってる。','周波数だけを変えた図なら、応答の遅れが効いているかを調べられる。'],
      ['空コイル','空のコイルの信号も小さな図に残してる。','試料を入れる前からある傾きを引いたら、変化の始まりがもっと読みやすくなりそうだ。']
    ],
    piezo:[
      ['歪みの基準','磁化を比べる前に、温度ごとに歪みゲージのゼロ点を確かめてる。','電圧がゼロでも試料と台の熱収縮は違う。歪みの原点を確認しよう。'],
      ['伸びと縮み','歪みだけでなく力も測ってるんだ。引張と圧縮で一軸応力の大きさをそろえよう。','差と和に分ければ、応力の符号を変えても残る磁化の変化が分かる。'],
      ['荷重の往復','力をかける途中と戻す途中で、磁化の図の記号を変えてる。','戻したときのずれを見れば、同じ電圧が同じ歪みに対応するかを調べられる。']
    ],
    pressure:[
      ['圧力の校正','荷重とは別に、低温での圧力を標準試料で決めてる。','冷却で圧力が変わるなら、室温の値を使った相図と横軸がずれる。'],
      ['転移幅','圧力計に使う試料の転移幅まで載ってる。','圧力の分布が広がった可能性を調べてから、試料の転移幅を議論しよう。'],
      ['減圧過程','圧力を下げたときの点だけ、白抜きの丸だ。','上げたときと下げたときで同じ圧力の点を比べれば、履歴の影響が見えてくる。']
    ],
    growth:[
      ['仕込み','先行研究で結晶が育った条件を見つけた。','仕込みの組成と、取り出した結晶の組成は別の欄に記録しよう。'],
      ['温度履歴','最高温度の後、ゆっくり冷やす区間に印がついてる。','冷却速度の違いを調べるなら、仕込みの比はそろえておこう。'],
      ['回折線','強い回折線の間に、小さく別相の印もある。','一番強い線の位置だけで判断せず、弱い線まで照らし合わせよう。']
    ],
    synth:[
      ['同じ結晶','抵抗と磁化の図で同じ試料番号を使ってる。','抵抗がゼロでも、試料の一部だけが電流を運べる。反磁性の大きさも見よう。'],
      ['遮蔽体積分率','磁化のグラフの脇に結晶の寸法がある。','体積に換算するときは密度、遮蔽を見積もるときは試料の形も効く。'],
      ['別相の確認','結晶の回折図と磁化の図が並んでる。','弱い回折線の見落としがないか、超伝導を示す別相の可能性まで調べよう。']
    ],
    magnet:[
      ['抵抗の折れ曲がり','抵抗の傾きが変わる辺りだけ温度点が多い。','温度微分の山が測定の刻み方で動くか、磁化のピークと比べる前に確かめよう。'],
      ['磁気異方性','磁場をかける向きごとに磁化の図を分けてる。','同じ温度に現れる異常でも向きによって高さは違う。方位を添えて比較しよう。'],
      ['磁化のピーク','背景を引く前のデータも付録にあった。','磁化が大きいだけでは磁気秩序は決まらない。抵抗の異常と温度が合うか見よう。']
    ],
    resist:[
      ['転移の定義','抵抗が落ち始めた点と、ゼロになった点に別々の矢印がある。','同じ曲線でも基準で転移温度は変わる。相図に使った定義を書いておこう。'],
      ['測定電流','抵抗の図の説明に電流の値が書いてある。','断面積が違う試料なら、同じ電流でも電流密度が違う。'],
      ['温度の刻み','転移のすぐ近くだけ、隣の点との温度差が小さい。','変化率の山を比較するなら、温度刻みと平滑化の幅も確かめよう。'],
      ['ゼロ抵抗','低温側の拡大図には電圧計の雑音の幅も描いてある。','どこまで小さい抵抗が読めるのか、ゼロと判断した根拠を添えよう。'],
      ['磁場中の転移','磁場ごとに同じ温度範囲を拡大してる。','転移の幅が変わると中点と立ち上がりで相図の形が変わり得る。']
    ]
  };
  const uses={
    first:['初めて読む論文','まず図の説明から読んでみた。','分からない記号を一つずつ実験ノートに写した。'],
    prep:['測定の準備','次の測定までに、条件を絞っておきたい。','装置の前で迷わないよう、手順の横にメモした。'],
    compare:['手元のデータと比較','自分の測定条件を開いたまま読んでみた。','自分の図に足りなかった注記が一つ見つかった。'],
    draft:['論文の執筆','原稿の図に何を書き添えよう。','引用する箇所と、自分で示すところに線を引いた。'],
    review:['査読への返答','査読者に説明するつもりで、実験方法を読み直した。','返答には先行研究と条件が違うところも書いておこう。'],
    waiting:['査読中の再確認','返事が来る前に、質問されそうな図を見直した。','比較の根拠に使えそうな箇所に付箋を貼った。'],
    masters:['修論の執筆','修論を初めて読む人にも伝わるかな。','修論のどの図につなぐか、余白に書き込んだ。'],
    thesis:['博論の執筆','博論の考察で、先行研究とどこまで比べられるだろう。','自分の結果だけから言える範囲を、一文にしてみた。'],
    oral:['質疑の準備','この図の根拠を聞かれたら、どう答えよう。','予備スライドで指し示す場所を決めた。'],
    next:['次の実験の検討','論文の最後に残った疑問を持って読み返した。','次に一つだけ条件を変えるならどこか、メモを残した。']
  };
  function readingPlan(s,p){
    if(p.kind==='theory')return {purpose:'計算手法との相性と近似の限界を知る。',subject:TheoryData.specs[TheoryData.topics[p.key].items[p.reading%5]].title};
    const m=s.m,a=MPaper.manuscript(m,m.projects.indexOf(p)),t=m.doc?.degree;
    const defense=t?.submitted||!m.doc&&m.thesis?.submitted;
    const phase=a&&['major','minor'].includes(a.status)?'review':defense?'oral':
      t&&(t.progress||m.y>=5&&(m.month>=9||m.month<4))?'thesis':
      !m.doc&&m.y===2&&(m.month>=10||m.month<4)?'masters':
      a?.status==='draft'?'draft':a?.status==='review'?'waiting':
      a&&['accepted','published'].includes(a.status)?'next':!p.reading?'first':p.data.length?'compare':'prep';
    const key=p.key==='synth'&&!p.crystal?'growth':p.kind==='arpes'?'arpes':passages[p.key]?p.key:p.kind;
    const pool=passages[key]||passages.resist;
    const n=p.literature?.counts[key]||0,round=Math.floor(n/pool.length);
    const [subject,point,inference]=pool[n%pool.length];
    const [purpose,intro,close]=uses[phase];
    const lines=[intro+point,'前に印を付けた「'+subject+'」の箇所だ。'+inference,
      point+close,'図と補足資料を行き来して、ようやく分かった。'+inference,
      point+inference,intro+inference,'「'+subject+'」を説明するつもりで読み直した。'+point,
      inference+close,'「'+subject+'」の段落を自分の言葉でまとめた。'+inference];
    return {phase,key,purpose,subject,point,inference,text:lines[round%lines.length]};
  }
  function bookmark(s,p,plan,text){
    const book=p.literature??={counts:{},recent:[]};
    book.counts[plan.key]=(book.counts[plan.key]||0)+1;
    book.recent.unshift({week:s.m.w,purpose:plan.purpose,subject:plan.subject,text});
    book.recent.length=Math.min(3,book.recent.length);
  }
  function readPaper(s,p){
    // As in B4, passing a threshold during this search counts next time.
    s.m.figureReadingTier??=readingTier(s);
    const tier=Research.skillTier(s.stats.read);
    const result=outcome(s,p,'read');
    // The minimum matches teaching a junior. MX.gain applies the same reduction at 125 to both.
    MX.gain(s,'read',MX.int(s,...Research.readingRange)+MLife.useBook(s,'read'));
    MX.gain(s,'analysis',MX.int(s,1,2));effort(s,3);
    const plan=readingPlan(s,p);
    if(result==='miss'){
      const stop=['本文だけでは条件が分からない。次は補足資料の表から探そう。','式を追ううちに、図の記号の意味が分からなくなった。ここに付箋を貼っておこう。','二つの図の条件がどう違うんだろう。次の輪読で聞いてみよう。'];
      p.readingMiss=(p.readingMiss||0)+1;
      MX.say(s,'me','「'+plan.subject+'」で手が止まった。'+stop[(p.readingMiss-1)%stop.length],'room','読み切れなかった論文');
      mentor(s,p,'read');return;
    }
    const synth=p.key==='synth'&&!p.crystal;
    let line=synth&&!p.reading?'先行研究で結晶が育った条件を見つけた。次の仕込みで試してみよう。':plan.text;
    if(result==='great'){
      const experiment=!locked(s,p)&&!p.pending&&!(p.reading%2)&&!p.batch&&(p.kind!=='arpes'||MEvents.beamAhead(s));
      Research.rememberIdea(p,synth&&!p.batch?'synth':experiment?'measure':'analysis');
      if(!LabIdeas.next(s,p)){
        const action='次の'+researchKind[p.readingIdea]+'で試してみよう。';
        MX.say(s,'me',line+action,'room','文献調査大成功　'+(p.readingIdea==='analysis'?'新しい解析法':'新しい実験条件'));
      }
    }else MX.say(s,'me',line,'room','文献調査');
    bookmark(s,p,plan,line);
    p.reading++;
    unlockReading(s,p,tier);
    LabIdeas.show(s,result==='great'?'great':'read',p);
  }
  // One roll, one week and one set of consumables for all physical quantities
  // extracted from a run. Every card points to its own saved notebook figure.
  function analysisBundle(s,p,d){
    const i=p.data.indexOf(d);
    if(d.beam44)return MBeam.batch(s,p,d,i);
    if(d.sweep43)return MSweeps.batch(s,p,d,i);
    if(sweep(p))return []; // Old notebooks use individual field/current records.
    if(p.kind==='nmr')return MSpectra.batch(s,p,d,i);
    if((thermal(p)||p.key==='synth')&&d.w>0&&d.mode!=='xrd')return MThermal.batch(s,p,d,i);
    return [];
  }
  function collectPhases(s,p,d,base){
    if(d.beam44){
      const maps=[MBeam.surface(p,d,s),MBeam.gap(p,d)].filter(Boolean);
      for(const map of maps){
        const score=combinedGrade(map.dataIndices.map(i=>sourceLevel(s,p,i)),2,'3方位の解析');
        Object.assign(map,limitGrade(score,figureLimit(p,map)));
        p.figs.push(map);
      }
      return maps;
    }
    const options=d.sweep43?[MSweeps.phase(s,p)].filter(Boolean):
      p.kind==='nmr'?MSpectra.phaseOptions(s,p):thermal(p)||p.key==='synth'?MThermal.phase(s,p):[];
    const changes=[];
    for(const f of options){
      const index=p.figs.findIndex(g=>g.key===f.key),prior=p.figs[index];
      if(prior&&JSON.stringify([prior.points,prior.limits,prior.dataIndices,prior.phaseSources])===
        JSON.stringify([f.points,f.limits,f.dataIndices,f.phaseSources]))continue;
      gradePhase(s,p,f,prior,base);
      if(index>=0)p.figs[index]=f;
      else p.figs.push(f);
      changes.push(f);
    }
    if(p.kind==='nmr'&&changes.length)refreshRateConclusion(s.m,p);
    return changes;
  }
  // Old runs can still be analysed in the master's notebook after the
  // doctorate starts. A continuation and its source share a first reaction,
  // but a fresh sample under the same topic has an independent record.
  function markNoticed(s,p,key){
    p[key]=true;
    const projects=s.m.projects,parent=p.parent??projects.indexOf(p);
    if(parent<0||!projects[parent])return;
    projects[parent][key]=true;
    for(const other of projects)if(other.parent===parent)other[key]=true;
  }
  // Keep the observation in the notebook. On the first plot that resolves
  // a feature, let the player notice it while looking at that very figure.
  function firstInsight(p,d,figs){
    if(p.noticedFeature||d.noTransition||d.outside||d.unknownField||d.w===0)return;
    // The field-rise comparison and the first superconducting crystal have
    // dedicated scenes, triggered by their own evidence.
    if(p.key==='fieldpeak'||p.key==='synth')return;
    const plot=kind=>figs.find(f=>f.derived===kind);
    const main=figs[0];
    if(d.beam44){
      const band=figs.find(f=>f.heatmap&&!f.derived);
      if(!band)return;
      const dir=d.direction,cold=d.temperature===20,gamma=dir!=='X–M',axial=dir==='Γ–X';
      const {paired}=MBands.info(d,p);
      const line={
        dirac:gamma&&'あっ、Γ点のところ、きれいなＸ字だ！　交点は−90 meVくらい。これがディラック点か。',
        weyl:cold&&axial&&(paired?band.observation:'あれ、−40 meVあたりで左右に一つずつ、バンドが交わってる！　ワイル点の候補かな。奥行き方向も確かめたいな。'),
        cuprate:cold&&dir!=='Γ–M'&&band.observation,
        iron:axial&&'Γ点で山、X点で谷……同じ結晶に正孔と電子のポケットが両方あるのか！',
        simple:gamma&&'あっ、放物線の左右でフェルミ準位を横切ってる！　この二点、フェルミ面ではどんなふうにつながるんだろう。',
        chain:axial&&'鎖に沿うと、ほんの少し波数が変わっただけで、こんなに急に上がるんだ！　'+
          (MBands.cut(p,d.material44,d.temperature,'X–M').done?'鎖を横切るX–Mの緩やかな分散と全然違う。':'鎖を横切る向きはどうだろう。'),
        heavy:cold&&gamma&&(paired?band.observation:'あれ、急なバンドが平らなバンドに近づくと、ぶつかりそうで避けてる。ここで電子の性質が変わるのかな？'),
        rashba:gamma&&'えっ、谷の底が二つある！　Γ点の左右にずれてる。これがラシュバ分裂か。',
        flat:'えっ、−80 meVの線、端までたどってもほとんど水平だ！　ほかのバンドはあんなに曲がってるのに。',
        density:cold&&band.observation
      }[d.material44];
      if(line)return {target:band,text:line};
      // A complete warm-temperature data set is a discovery in its own
      // right. Do not describe the low-temperature phase from it.
      const surface=plot('fermi');
      if(surface&&surface.observation)return {target:surface,text:'おおっ、'+surface.observation};
      return;
    }
    if(d.sweep43){
      const split=plot('splitH'),shift=plot('currentShift');
      const at=(f,x)=>f?.points?.find(pt=>pt[0]===x)?.[1];
      if(p.key==='splitting'&&at(split,1)>0&&at(split,7)>at(split,1)){
        return {target:split,text:'同じ温度なのに、二本の間隔がこんなに違う！　1 Tで約'+num(at(split,1)*1000,1)+' kHz、7 Tで約'+num(at(split,7)*1000,1)+' kHz。磁場に比例してるのかな？'};
      }
      if(p.key==='current'&&at(shift,5)>0&&at(shift,-5)<0){
        return {target:shift,text:'えっ、＋5 mAなら高い方に'+num(at(shift,5),1)+' kHz、−5 mAなら低い方に'+num(-at(shift,-5),1)+' kHz！　電流を逆にしたらピークの動きも逆になった！'};
      }
      if(p.key==='piezo'&&at(main,-.5)>at(main,0)&&at(main,.5)>at(main,0)){
        return {target:main,text:'引っ張ると磁化が増えて……あれっ、縮めても増える！　応力の符号より、大きさが効いてるのかな？'};
      }
      return;
    }
    if(p.kind==='nmr'){
      const knight=plot('knight'),rate=plot('t1rate');
      if(d.material==='s'){
        const lo=knight?.points?.[0],hi=knight?.points?.at(-1);
        if(hi&&hi[1]-lo[1]>.03)return {target:knight,text:'一本のままのピーク、位置は動いてたんだ！　ナイトシフトが'+hi[0]+' Kで約'+num(hi[1],2)+'％から、'+lo[0]+' Kで約'+num(lo[1],2)+'％まで下がってる。'};
        if(rate?.points&&MSpectra.coherencePeak(rate.points))return {target:rate,text:'あっ、山がある！　'+rate.observation};
        return;
      }
      if(knight&&d.temperatureScans?.length){
        const scans=d.temperatureScans,lo=scans[0],hi=scans.at(-1);
        if(lo.temperatureK<hi.temperatureK&&AnalysisData.spectrumPeaks(lo.points).length===2&&AnalysisData.spectrumPeaks(hi.points).length===1)
          return {target:main,text:hi.temperatureK+' Kでは一本だったのに、'+lo.temperatureK+' Kだと二本だ！　'+
            (p.key==='newnmr'?'二本の真ん中の位置も、温度で動いてるのかな？':'低温で核にかかる磁場が二通りになったのかな？')};
      }
      if(rate?.points?.length>2){
        const pts=rate.points,top=pts.find(([t,y],i)=>i>0&&i+1<pts.length&&y>pts[i-1][1]&&y>pts[i+1][1]);
        if(top)return {target:rate,text:'あっ、'+top[0]+' Kあたりに1/T₁の山がある！　'+
          (p.key==='newnmr'?'この山の前後で、共鳴線の形も変わってるかな？':'磁気転移の近くでスピンの揺らぎが強くなったのかな？')};
      }
      return;
    }
    if(!d.thermal43||!(d.tc>0)||!d.points?.length)return;
    const at=num(d.tc,2)+' Kあたりで';
    if(p.key==='magnet')return {target:main,text:d.mode==='mag'?
      '冷やすほど磁化が大きくなると思ったら、'+at+'折り返してる！　反強磁性の転移かな？':
      'あっ、'+at+'抵抗の傾きが変わってる。磁化にも同じ温度で何か出てるかな？'};
    if(d.mode==='ac'&&d.points[0][1]<0)return {target:main,text:'あっ、'+at+'交流磁化率の実部が一気にマイナスに振れた！　超伝導になると、こんなに磁場を押し返すんだ。'};
    if(d.mode==='mag'&&d.points[0][1]<0)return {target:main,text:'おっ、'+at+'磁化がぐっとマイナスになった！　抵抗が落ちる温度と重なるかな？'};
    if(d.mode!=='resist')return;
    if(p.key==='pressure')return {target:main,text:'出た！　'+d.pressure+' GPaで、'+at+'抵抗が急に落ちてる。圧力を変えたら、この温度も動くかな？'};
    if(p.key==='metal')return {target:main,text:'すごい、'+at+'抵抗が落ちて、ほぼゼロだ！　試料全体が超伝導になったのか、磁化も見てみたいな。'};
    return {target:main,text:'あっ、'+at+'抵抗が落ち始めてる！　卒研の図と条件をそろえて見比べてみよう。'};
  }
  function presentAnalysis(s,p,d,figs,additional=false){
    const primary=(d.beam44&&figs.find(f=>!f.derived))||figs[0],i=p.data.indexOf(d);
    const graded=gradeFigure(s,p,primary,gradeDetails(s,p,d),true);
    if(!graded||primary.outcome==='miss'){
      if(!additional)p.pick=i;
      const last=s.m.queue.findLast(q=>q.title==='解析を見送り'||q.title==='作図を見送り'||q.title==='解析を保留');
      if(last)last.measurements=measurementRef(s,p,d);
      return;
    }
    d.analyzed=true;
    if(!additional)delete p.pick;
    for(const f of figs){
      f.lv=primary.lv;f.levelReason=primary.levelReason;f.outcome=primary.outcome;
      if(f.derived==='second')gradeSecond(p,f,true);
      if(d.overseas&&!f.title.includes('海外共同実験'))f.title+='・海外共同実験';
      f.batch43=true;
      p.figs.push(f);
      if(f.sweep43||f.derived&&f.derived!=='t1rate'||f.mode==='t1'&&f.derived!=='t1rate')continue;
      const discovery=globalThis.MDiscovery?.compare(p,f);
      if(!discovery)continue;
      f.discovery=discovery;
      if(!['repeat','sample'].includes(discovery.axis)&&!p.figs.some(g=>g!==f&&g.discovery?.axis===discovery.axis)){
        MX.gain(s,'read',4);MX.gain(s,'study',2);
      }
    }
    if(p.kind==='ac')p.verified=acVerified(p);
    if(p.kind==='nmr')p.verified=!!globalThis.MPaper?.nmrEvidence?.(p,p.figs).verified;
    if(d.beam44){
      // Only a successful, committed cut is evidence for the older panels.
      MBeam.refreshCuts(p,s);
      p.verified=beamVerified(p);
    }
    const output=[...figs,...collectPhases(s,p,d,primary.lv)];
    const insight=!additional&&firstInsight(p,d,output);
    for(const [j,f] of output.entries()){
      const label=(f.derived==='fermi'?'フェルミ面が完成':f.derived==='gap'?'ギャップ図が完成':f.phase?(f.sweep43?'温度依存性のまとめ図':'相図'):'解析結果')+(output.length>1?'　'+(j+1)+'／'+output.length:'');
      const q=result(s,p,f,f.observation||'測定'+(i+1)+'の結果を図にまとめた。',label);
      q.batch43=true;
      if(insight?.target===f){
        q.text=insight.text;
        q.feature79=true;
        markNoticed(s,p,'noticedFeature');
      }
    }
    if(!additional&&d.mode==='spectrum')MSpectra.discussWing(s,p,d);
    if(!additional&&d.mode==='t1')MSpectra.discussPrediction(s,p,figs.find(f=>f.derived==='t1rate'));
    if(!additional&&p.seminar)globalThis.LabSeminar?.follow(s,p,d,output);
    if(d.synthesisTc===50&&Number.isFinite(d.tc)&&!d.outside&&!p.synthRevealed){
      markNoticed(s,p,'synthRevealed');
      MX.say(s,'me','えっ、'+num(d.tc,1)+' K？　温度計の単位、合ってるよね。先生、ちょっとこの図を見てもらえますか？','lab','予想を超えた転移').figure=figureRef(s,p,primary);
      MX.say(s,'prof','自分で育てた結晶でこれが出たのか！　仕込みの記録を取っておいてね。別の結晶でも、抵抗と磁化を確かめよう。','lab');
    }
    analysisEvent(s,p,primary,true);
    if(d.overseas)sendOverseasFigures(s,p,d);
    // A review can finish the map while a different notebook is open.
    if(output.some(f=>f.beam44&&f.derived==='fermi')&&topicMilestone(s,p)==='surface')
      MBeam.menu(s,p);
  }
  // If a method is learned later, reuse the original run. Never duplicate
  // a fit, edit a submitted figure, or reroll the entire set of figures.
  function missingKind(s,p,d,i){
    if(d.analyzed&&d.beam44&&LabIdeas.has(s,'second')&&!p.figs.some(f=>f.data===i&&f.derived==='second'))return 'second';
    if(!d.analyzed||!d.w||d.mode==='xrd'||p.kind==='arpes'||sweep(p)&&!d.sweep43)return;
    const k=d.sweep43?({splitting:'knightAxis',current:'currentWidth',piezo:'absStrain'})[p.key]:
      d.mode==='t1'&&d.recoveryScans?.length?'t1t':d.mode==='spectrum'&&(d.temperatureScans?.length||d.originalSeries?.length)?'linewidth':
      d.mode==='ac'&&d.acQuadrature?'chiLoss':'';
    if(k&&LabIdeas.has(s,k)&&!p.figs.some(f=>(f.derived===k||f.key?.startsWith(k+':'))&&f.data===i))return k;
  }
  function revisit(s,p,i){
    const d=p.data[i];if(!d)return;
    const k=missingKind(s,p,d,i);if(!k)return;
    const bonus=analysisBundle(s,p,d).find(f=>f.derived===k);
    if(bonus)presentAnalysis(s,p,d,[bonus],true);
    else MX.say(s,'me','この記録からは値を決められなかった。もう一度測ってみよう。','room','解析を保留');
  }
  function analyze(s,p,d){
    if(!d||d.analyzed||!p.data.includes(d))return;
    const bundle=analysisBundle(s,p,d);
    if(bundle.length)return presentAnalysis(s,p,d,bundle);
    if(p.kind==='arpes'&&!d.cut){
      d.cut=true; p.pick=p.data.indexOf(d); skill(s);
      MX.say(s,'me','光電子が飛び出す角度を、結晶表面に平行な波数に換算した。次は波数ごとにピークの位置を拾って、分散を描こう。','lab','ARPES解析　1／2').measurements=measurementRef(s,p,d);return;
    }
    const i=p.data.indexOf(d);

    const archived=d.w===0&&d.mode==='t1'&&p.origin==='b4'?s.research?.raw?.[i]:null;
    const fit=d.mode==='t1'&&(d.recoveryScans?.length||archived?.temperatureScans?.length);
    const f=fit?MSpectra.initialFit(archived?{...d,recoveryScans:archived.temperatureScans}:d,i):{data:i,title:d.title,points:d.points,xlabel:d.xlabel,ylabel:d.ylabel,observation:d.observation};
    if(!f){MX.say(s,'me','回復曲線をうまく合わせられなかった。測定記録を見直そう。','room','解析を保留').measurements=measurementRef(s,p,d);return;}
    if(d.originalSeries)f.originalSeries=d.originalSeries;
    if(p.figs.some(g=>g.title===d.title))f.title+='（測定'+(i+1)+'）';
    if(!gradeFigure(s,p,f,gradeDetails(s,p,d),true)){p.pick=i;return;}
    d.analyzed=true;delete p.pick;
    if(d.mode==='resist'&&LabIdeas.has(s,'slope'))MThermal.combine(f,d);
    p.figs.push(f);
    const discovery=!fit&&globalThis.MDiscovery?.compare(p,f);
    if(discovery){
      f.discovery=discovery;
      // Following a new physical comparison back to the literature teaches
      // something once per axis. Replotting an old trace cannot farm it.
      if(!['repeat','sample'].includes(discovery.axis)&&!p.figs.some(g=>g!==f&&g.discovery?.axis===discovery.axis)){
        MX.gain(s,'read',4);MX.gain(s,'study',2);
      }
    }
    if(p.kind==='ac')p.verified=acVerified(p);
    if(p.kind==='nmr')p.verified=!!globalThis.MPaper?.nmrEvidence?.(p,p.figs).verified;
    if(p.kind==='arpes')p.verified=beamVerified(p);
    if(d.synthesisTc===50&&Number.isFinite(d.tc)&&!d.outside&&!p.synthRevealed){
      markNoticed(s,p,'synthRevealed');
      MX.say(s,'me','えっ、'+num(d.tc,1)+' K？　温度計の単位、合ってるよね。先生、ちょっとこの図を見てもらえますか？','room','予想を超えた転移');
      MX.say(s,'prof','自分で育てた結晶でこれが出たのか！　仕込みの記録を取っておいてね。別の結晶でも、抵抗と磁化の両方で確かめよう。','room','予想を超えた転移');
    }
    const reaction=discovery?.text||f.observation||'卒研の記録を読み直して、測定条件を図に添えた。';
    result(s,p,f,'「'+f.title+'」を図にした。'+reaction,p.kind==='arpes'?'ARPES解析　2／2':'図が完成');
    if(f.outcome!=='miss')analysisEvent(s,p,f,true);
    if(d.overseas)sendOverseasFigures(s,p,d);
  }
  function sendOverseasFigures(s,p,d){
    const visit=s.m.doc?.visitsAbroad?.find(v=>s.m.projects[v.project]===p&&v.start+3===d.w);
    if(!visit)return;
    MOverseas.sendVisitFigures(s,visit);
    // A follow-up can become comparable before both original panels
    // are ready. Do not wait for another week or issue any extra data.
    for(const later of s.m.doc.visitsAbroad)
      if(later.start>visit.start&&later.project===visit.project&&later.sentFigures&&later.compared===false)
        MOverseas.sendVisitFigures(s,later);
  }
  // Use the same centred difference as in the B4 notebook. A derivative is
  // another view of this sweep, not a second measurement for a degree.
  function resistanceSources(s,p){
    if(p.kind!=='resist'||!s.flags?.analysisIdea)return [];
    const used=new Set();
    for(const f of p.figs){
      if(!f.resistanceDerivative&&f.derived!=='slope'&&!f.key?.startsWith('slope:')&&f.ylabel!=='変化率')continue;
      if(Number.isInteger(f.data))used.add(f.data);
      else if(f.key)used.add(p.data.findIndex((d,i)=>d.w===0&&f.key.replace(/^single:/,'slope:')==='slope:'+(d.rawId??i+1)));
    }
    return p.data.flatMap((d,i)=>d.analyzed&&d.mode==='resist'&&d.points?.length>=3&&!used.has(i)?[i]:[]).reverse();
  }
  const slopeSource=(p,list)=>list.includes(p.slopeSource)?p.slopeSource:list[0];
  const slopeLabel=(p,i)=>'測定'+(i+1)+'・'+p.data[i].title.replace(/（測定\d+）$/,'');
  function pickResistance(s,p,page){
    const list=resistanceSources(s,p),rows=list.slice(page*5,page*5+5).map(i=>choice('slopePick:'+i,slopeLabel(p,i)));
    if(!list.length)return;
    if(page>0)rows.push(choice('slopePage:'+(page-1),'前の5件'));
    if((page+1)*5<list.length)rows.push(choice('slopePage:'+(page+1),'次の5件'));
    rows.push(choice('stay','そのままにする'));
    MX.ask(s,'me','どの抵抗曲線から変化率を求めようか。',rows);
  }
  function resistanceSlope(s,p,legacy=false){
    const list=resistanceSources(s,p),i=legacy?list.at(-1):slopeSource(p,list),d=p.data[i];
    if(!d)return;
    // Old saves can still contain this command in their queue.
    delete p.slopeSource;
    MThermal.syncResistance(s);
  }
  function reanalyze(s,p,f){
    if(!canImprove(p,f))return false;
    const before=f.lv;
    const target=gradeDetails(s,p,p.data[f.data]||{});
    f.edits=1;
    delete p.refine;
    const review=addGrade(startGrade(before,'前回'),'再解析',1);
    addGrade(review,'文献読解力',figureBonuses(s,p).improve);
    const score=target.lv>review.lv?target:review;
    if(f.aiPlan)addGrade(score,'AIの提案',4);
    if(p.kind==='theory'){
      if(has(s,'thDual'))addGrade(score,'デュアルモニター',1);
    }else if(equipped(s,'station'))addGrade(score,'波形解析装置',2);
    gradeFigure(s,p,f,limitGrade(score,figureLimit(p,f)));
    syncDerivative(p,f);
    if(f.aiPlan){delete f.aiPlan; f.ai=true;f.aiWeek=s.m.w;}
    return true;
  }
  function improve(s,p){
    const f=weak(p),before=f?.lv,plan=!!f?.aiPlan;
    if(!reanalyze(s,p,f))return;
    const focus=f.sweep43&&f.phase?'温度ごとに、まとめ図の値と元の測定結果を照らし合わせた。':f.sweep43?({
      splitting:p.key==='splitting'&&MSweeps.splittingReview(p.data[f.data]),
      current:'正負の電流で測った線を無通電の線と重ねて、中心と線幅を別々に読み直した。',
      piezo:'応力がゼロのときの磁化を確認して、引張と圧縮の測定点を一組ずつ見直した。'
    })[p.key]:p.data[f.data]?.noTransition?'転移の見えなかった範囲を図に書き添えた。':f.mode==='xrd'?'回折角の目盛りを合わせて、目的相に対応するピークを確認した。':f.phase?'相図の各点がどの測定に対応するか、ノートと突き合わせた。':p.kind==='arpes'?'分散から外れて見える点を、元のスペクトルまで戻って確かめた。':p.kind==='nmr'?'フィットの残差を見直した。きれいな曲線だけ見ていたら見落とすところだった。':p.kind==='ac'?'試料を入れる前に測った背景信号をもう一度確かめた。':'転移付近の点を拡大して、温度が安定した後の記録か確かめた。';
    const note=[focus,'ほかの図と目盛りをそろえたら、どこが違うか一目で分かるようになった。','どのくらいの差なら意味があるだろう。誤差を見積もって、図に書き添えた。','「これ、どうやって求めたの？」と聞かれたところを、図の説明に書き足した。'];
    const comment=note[p.figs.indexOf(f)%note.length];
    const advice=globalThis.MEvents?.revisionAdvice?.(s.m,p,p.slideResults)||'';
    result(s,p,f,'「'+f.title+'」を開き直した。'+(plan?'前に相談した通り、ピークの位置を一つずつ元のスペクトルと照らし合わせた。バンドの曲がり方が追いやすくなった！':comment)+advice,'再解析');
    if(before<14)catalogue(s,'station');
    if(!plan&&f.mode!=='xrd'&&f.outcome!=='miss')analysisEvent(s,p,f,false);
  }
  const canImprove=(p,f)=>!!f&&!f.edits&&f.lv<figureLimit(p,f);
  function weak(p){
    const selected=p.figs[p.refine];
    if(canImprove(p,selected))return selected;
    return p.figs.reduce((a,b)=>canImprove(p,b)&&(!a||b.lv<a.lv)?b:a,null);
  }
  const slideIntro='この一枚を見せる前に、何を知りたくて測ったのかを話そう。';
  function slides(s,preferred,index=s.m.active){
    const m=s.m,p=m.projects[index];
    const base=index===m.active&&m.slideProject===index?m.slides:p.slides||0;
    const growth=MX.slideGain(s,base);
    const bonus=base+growth<10&&use(s,'tablet');
    MX.gain(s,'talk',MX.int(s,2,4)+(bonus?2:Number(MX.has(s,'slides-guide'))));effort(s,4);
    const overlay=p.figs.includes(preferred)?null:p.overlays?.[p.nextOverlay];
    const best=p.figs.includes(preferred)?preferred:p.figs[overlay?.ids[0]??p.nextLead]||p.figs.at(-1);
    delete p.nextLead;delete p.nextOverlay;
    p.slides=Math.min(10,base+growth+(bonus?2:0));
    p.slideTitle=overlay?.title||best?.title||p.title;
    if(index===m.active){
      m.slides=p.slides;m.slideTitle=p.slideTitle;m.slideProject=index;
    }
    const previous=p.slideResults;
    if(globalThis.MEvents?.saveSlides)MEvents.saveSlides(p,best,overlay,s);
    else if(globalThis.MEvents?.slideResults)p.slideResults=MEvents.slideResults(p);
    const edit=['最初は軸から説明しよう。自分には見慣れた図でも、初めて見る人がほとんどだ。','言いたいことを一行で図の上に書いた。下の長い説明、もう要らないな。','後ろの席から見ると目盛りが読めない。文字を大きくして、図を一枚ずつに分けた。','突っ込まれそうな解析の手順は、質問されたときに出せるように後ろに置いた。'];
    const lead=overlay?'何をそろえて、何を変えたのか。まず凡例を指しながら説明しよう。':best?.mode==='xrd'?'まず回折ピークを示して、どの結晶を測ったのか説明しよう。':
       (base?edit[(base+s.m.w)%edit.length]:slideIntro);
    const advice=globalThis.MEvents?.revisionAdvice?.(m,p,previous,true)||'';
    const line=MX.say(s,'me','「'+p.slideTitle+'」を発表の中心にしよう。'+lead+advice,'room','発表資料');
    (line.changes??=[]).push(G.levelChange('slides','発表スライド',base,p.slides));
    if(overlay)line.comparison={project:index,manual:true,...overlay};
    else if(best)line.figure=figureRef(s,p,best);
  }
  function choice(id,label,desc=''){return{id:'sci:'+id,label,desc};}
  function actions(s){
    const m=s.m,p=current(s),out=[];
    if(!p)return out;
    const add=(id,label,desc,disabled='',group='research',free=false,details={})=>{
      if(usesSlot.has(id)&&machineBusy(s))disabled='今月の予約はいっぱい。来月の第1週から装置を使える。';
      if(p.kind==='nmr'&&!p.pending&&m.w>=MX.limit(m)&&['measure','spectrum','t1','fine'].includes(id)&&
         !shortRetry(p,settings(p,id)))disabled='年度末までに積算を終えられない。';
      const isMap=p.kind==='arpes'&&id==='analyze'&&waiting(p);
      const isPlot=!free&&/^(revisit:|derive:|magnetic:|arpes:|strainPhase$|analyze$|improve$|phase$|archive$)/.test(id);
      const kind=isPlot||isMap?'analysis':id;
      const chance=free||isMap&&!isMap.beam44&&!isMap.cut?undefined:kind==='prep'?Math.round(prepChance(s,p)*1000)/10:
        kind==='develop'?Math.round(developmentChance(s,p)*1000)/10:
        kind==='synth'?synthRate(s,p):
        kind==='read'||kind==='analysis'?workRate(s,p,kind):undefined;
      if(chance!=null&&tip(p,kind))desc+='　先輩の助言あり';
      if(chance!=null&&idea(p,kind))desc+='　文献のヒントあり';
      const option={...choice(id,label,desc),disabled,group,free,chance,...details};
      if(details.sourceLabel){
        option.methodDescription=desc;
        option.desc=details.sourceLabel+'　'+desc;
      }
      out.push(option);
    };
    const ana=(id,label,desc,disabled='',free=false,details)=>add(id,label,desc,disabled,'analysis',free,details);
    const free=(id,label,desc)=>add(id,label,desc,'','research',true);
    if(p.kind==='theory'){/* Theory calculations come from the job queue. */}else if(locked(s,p)){
      // The last ARPES material may belong to a previous degree.
      const inCourse=q=>m.doc?doctoral(q):q?.origin==='master';
      const target=inCourse(m.projects[m.beamProject])?m.beamProject:
        m.doc?m.projects.findLastIndex(inCourse):m.projects.findIndex(inCourse);
      if(target>=0)free('open:'+target,m.doc?'博士の研究に戻る':'修士の研究に戻る',
        '「'+m.projects[target].title+'」に戻る。卒研のデータは、あとで再解析したり論文にまとめたりできる。');
    }else if(p.kind==='arpes'){
      if(MEvents.beamAhead(s))add('prep','施設実験の準備','試料準備 Lv.'+p.prep+'／6　へき開や位置合わせを練習する。',p.prep>=6?'準備完了。次の出張で測定しよう。':'');
      add('training','模擬試料で実習','偏光と試料の向きによる信号の変化を確かめる。');
    }else if(p.key==='synth'&&!p.crystal){
      if(p.batch)add('xrd','X線回折で確認','回折ピークから結晶の相を調べる。目的相を確認できたら、その週に発表・論文用の図ができる。');
      else{
        add('synth','結晶を合成する',lastBatch(m)?
          (handingOff(m)?'今年度の最終週。合成条件を残して、X線回折は後輩に託そう。':'今年度の最終週。X線回折での確認は来年度の課題になる。'):
          '翌週以降にX線回折で結晶の出来を確かめよう。');
        if(!p.advice)add('advice',m.doc?'先生に結晶の育て方を聞く':'先輩に結晶の育て方を聞く','先輩の実験ノートを一緒に読み返す。');
        if(p.impurity&&!p.composition)add('composition','仕込み組成を見直す','回折結果を手がかりに、原料の比率を変える。');
        if(p.impurity&&!p.heat)add('heat','温度条件を変える','不純物が生じやすい温度を見直す。');
      }
    }else if(!p.prep){
      add('prep','測定の準備',p.kind==='nmr'?'コイルと試料をセットし、共鳴周波数を確かめる。':p.kind==='ac'?'検出コイルを取り付け、バックグラウンドを測る。':'試料を取り付け、接触と温度の読みを点検する。');
    }else if(devSteps(p).length>p.dev){
      const step=devSteps(p)[p.dev];
      const plan=p.devMiss?step.retry:(p.calibrated&&step.calibrated)||step.plan;
      add('develop','装置開発　'+(p.dev+1)+'／'+devSteps(p).length,plan,'','research',false,{thought:plan});
      if(p.dev===2&&!p.calibrated)add('calibrate',calibrations[p.key][0],'完成を1週延ばし、装置の癖を調べる。高精度測定の図がより精密になる。');
    }else{
      const config=p.pending||settings(p,'measure');
      const main=names[config.mode]||'信号';
      const duration=c=>p.pending?'　後半。積算を仕上げる。':shortRetry(p,c)?'　再実験は1週。':'　前半。完了まで計2週。';
      add('measure',main+'を測定',describeConfig(config)+(p.kind==='nmr'?duration(config):'　標準測定。'));
      if(!p.pending&&!sweep(p)&&p.key!=='pressure'&&p.key!=='synth'){
        if(p.kind==='nmr'){
          const mode=config.mode==='spectrum'?'t1':'spectrum',other=settings(p,mode);
          add(mode,mode==='t1'?'1/T₁を測定':'NMRスペクトルを測定',other.field+' T'+duration(other));
        }
        if(p.kind==='resist'&&firstCurve(p))add('repeat','別の試料で検証','最初の測定と磁場を合わせて再現性を確認。');
        if(dualProbe(p))add(config.mode==='mag'?'resist':'mag',config.mode==='mag'?'電気抵抗を測定':'磁化を測定','同じ物質を別の手法で調べる。');
        add('fine','精密測定','測定点を増やして、細かな変化を捉える。'+(p.kind==='nmr'?duration(settings(p,'fine')):''));
        if(p.key==='pressure')free('pressure','圧力を選ぶ','現在 '+(p.pressure==null?'自動':p.pressure+' GPa')+'。圧力を変えて相図を作ろう。');
        free('field','磁場を選ぶ','現在 '+(p.field==null?'自動':fieldLabel(p.field))+'。次の測定に使う磁場を指定する。');
      }
    }
    // Pre-v13 saves have an identified crystal, but no saved diffraction pattern.
    if(p.key==='synth'&&p.crystal&&!p.data.some(d=>d.mode==='xrd'))
      add('xrd','手元の結晶でX線回折を測る','育てた結晶を測り、発表や論文に使える回折図を残す。');
    const reading=readingPlan(s,p);
    ana('read','文献調査',p.key==='synth'&&!p.crystal&&!p.reading?'先行研究で結晶が育った条件を調べる。':reading.purpose+'　「'+reading.subject+'」を調べる。');
    const candidates=m.lab==='beam'&&p.kind==='arpes'&&MEvents.beamAhead(s)?MBeam.offered(m):[];
    if(m.lab!=='theory'&&(m.lab==='beam'?candidates.length:topicMilestone(s))){
      const offered=candidates[0];
      free('new',p.kind==='arpes'?'次の物質を相談する':'新しい研究を先生に相談',
        candidates.length>1?'先生から提案された'+candidates.length+'種類の物質から選ぶ。':offered?'先生が紹介してくれた'+offered.name+'の話を聞く。':'別の物質や測定法に挑戦する。現在の記録は残る。');
    }
    m.projects.forEach((q,i)=>{
      if(i===m.active||out.some(o=>o.id==='sci:open:'+i))return;
      const waiting=q.data.filter(d=>!d.analyzed).length;
      free('open:'+i,'切替　'+topicLabel(q)+'・'+q.title,
        '測定'+q.data.length+'件'+(waiting?'（未解析'+waiting+'件）':'')+'、図'+q.figs.length+'枚。');
    });
    const d=waiting(p),f=weak(p);
    ana('analyze','データを解析する',d?'測定'+(p.data.indexOf(d)+1)+'　'+d.title+(d.beam44?'':p.kind==='arpes'?'　試料準備 Lv.'+(d.prep??0)+(d.cut?'　後半 2／2':'　前半 1／2'):''):'未解析のデータなし',!d?'測定後に作図できる。':'');
    const credit=thesisNote(s,p,d);
    if(credit)out.at(-1).desc+='　'+credit;
    if(p.data.filter(x=>!x.analyzed).length>1)ana('select','測定を変更','未解析の測定から選ぶ。','',true);
    const claim=p.kind==='theory'?null:draftCase(s,p);
    if(claim?.reason&&(!claim.verified||claim.alternative))ana('interpret','結論の裏付けを検討',claim.alternative?
      '抵抗と磁化の対応か、磁場による変化か。原稿の主題を選んで先生と話し合う。':
      claim.result.title+'。原稿に使う図を並べ、先生と解釈を話し合う。論文の加点は掲載図で決まる。');
    if(f){
      const figureIndex=p.figs.indexOf(f);
      ana('improve','この図を再解析する','各図1回まで　図'+(figureIndex+1)+'　'+f.title+'　Lv.'+f.lv+(f.aiPlan?'　ノートに残した提案を試す。':''),
        '',false,{figureIndex});
      if(p.figs.filter(v=>canImprove(p,v)).length>1)ana('selectFig','対象の図を変更','Lv.を上げたい図を選ぶ。','',true);
    }
    const missing=p.data.findLastIndex((row,i)=>missingKind(s,p,row,i));
    if(missing>=0)ana('revisit:'+missing,'ひらめきを試す','測定'+(missing+1)+'　'+p.data[missing].title);
    if(p.kind==='arpes')globalThis.MArpes?.actions(s,p,ana);
    if(dualProbe(p))globalThis.MMagnetic?.actions(s,p,ana);

    if(p.figs.length>1||p.overlays?.length)ana('selectLead','発表の主図を選ぶ','今の候補　'+(p.overlays?.[p.nextOverlay]||p.figs[p.nextLead]||p.figs.at(-1)).title+'。選んだ後で発表資料を作ろう。','',true);
    // Each unfixed registration uses that project's own editable deck.
    // Do not switch the current experiment, thesis or next beamtime target.
    const booked=new Set();
    for(const e of (m.meetings?.list||[]).filter(e=>e.status==='present'&&!e.fixed&&e.day>m.w).sort((a,b)=>a.day-b.day)){
      const i=e.project,q=m.projects[i];
      if(i===m.active||booked.has(i)||!q?.figs.length)continue;
      booked.add(i);
      const target={deckFor:i,meeting:e.name,day:e.day};
      const lead=q.overlays?.[q.nextOverlay]||q.figs[q.nextLead]||q.figs.at(-1);
      if(q.figs.length>1||q.overlays?.length)add('selectLead:'+i,'発表の主図を選ぶ','今の候補　'+lead.title,'','conference',true,target);
      add('updateSlides:'+i,q.slides?'発表資料を更新する':'発表資料を作成する','主図　'+lead.title,'','conference',false,target);
    }
    const reviewing=globalThis.MEvents?.reviewingTalk?.(s);
    if(reviewing)ana('slides','発表を振り返る','質問や助言を整理して、次の発表に生かそう。');
    if(!reviewing||p.figs.length)ana(reviewing?'updateSlides':'slides',reviewing||m.slides>=10?'発表資料を更新する':'発表資料を作成・改善','現在のスライドLv.'+m.slides+'／10。'+(p.figs.length?'主図　'+(p.overlays?.[p.nextOverlay]||p.figs[p.nextLead]||p.figs.at(-1)).title:'伝えたいことを整理する。'),p.figs.length?'':'まず解析して図を1枚用意しよう。');
    if(m.lab==='theory')for(const a of out){
      if(a.id.startsWith('sci:open:')&&m.projects[+a.id.split(':')[2]]?.kind==='theory')a.desc=a.desc.replace('測定','計算');
      if(p.kind!=='theory')continue;
      if(a.id==='sci:select')a.label='解析するデータを変更';
      if(a.id==='sci:analyze'||a.id==='sci:select'){
        a.desc=a.desc.replaceAll('測定','計算');if(a.disabled)a.disabled='計算結果が届くと解析できます。';
      }
    }
    return out;
  }
  function phaseCandidates(s,p,strainAxis=false){
    const groups=new Map(), press=p.key==='pressure';
    // A sequel to an already submitted B4 manuscript has its own project.
    // Reference archived data without copying them into its new measurements.
    const archived=p.key==='continue'?s.m.projects[0].data.filter(d=>d.w===0):[];
    for(const d of [...archived,...p.data]){
      if(!d.analyzed||d.mode==='mag'||d.outside||!Number.isFinite(d.tc)&&!(press&&d.noTransition))continue;
      const x=strainAxis?d.strain:press?d.pressure:d.field;
      if(!Number.isFinite(x))continue;
      const key=[d.sample,press||strainAxis?d.field:d.mode,strainAxis?'':d.strain,d.currentMA,!!d.fixedRange,d.pressureModel,d.strainModel].join('|');
      if(!groups.has(key))groups.set(key,new Map());
      const group=groups.get(key),old=group.get(x);
      if(!old||(!old.fine&&d.fine))group.set(x,d);
    }
    const candidates=[];
    for(const group of [...groups.values()].sort((a,b)=>b.size-a.size)){
      if(group.size<3)break;
      const rows=[...group].sort((a,b)=>a[0]-b[0]);
      if(archived.length&&!rows.some(([,d])=>d.w>0))continue;
      const d=rows[0][1],sample=d.sample;
      // Each diagram varies one axis. Keep every other control fixed,
      // including the specimen. Simple resistivity retains the B4 key.
      const keys=['phase:'+(sample||d.mode)],labels=[sample?'試料'+sample:'交流磁化率'];
      if(press||strainAxis){keys.push('field='+d.field);labels.push(d.field+' T');}
      if(d.pressureModel===2)keys.push('P2');
      if(d.strainModel===2)keys.push('S2');
      if(strainAxis)keys.push('vary=strain');
      if(!strainAxis&&d.strain!=null){keys.push('strain='+d.strain);labels.push('歪み'+(d.strain>0?'+':'')+d.strain+'%');}
      if(p.rangeTest){keys.push('range='+Number(!!d.fixedRange));labels.push(d.fixedRange?'固定レンジ':'自動レンジ');}
      const key=keys.join('|'),label=labels.join('・');
      const title=label+'の'+(press?'圧力':strainAxis?'歪み':'磁場')+'–温度相図';
      const points=rows.filter(([,r])=>Number.isFinite(r.tc)).map(([x,r])=>[x,num(r.tc,3)]);
      if(!points.length)continue;
      // These limits are not Tc values. Keep them in a second marker series.
      const limits=rows.filter(([,r])=>r.noTransition).map(([x,r])=>[x,r.points[0][0]]);
      const dataIndices=(press||strainAxis)?rows.map(([,r])=>p.data.indexOf(r)):undefined;
      const anomaly=rows.filter(([,r])=>Number.isFinite(r.anomaly)).map(([x,r])=>[x,r.anomaly]);
      const fineFields=rows.filter(([,r])=>r.fine).map(([x])=>x);
      candidates.push({key,label,title,sample,rows,points,limits,dataIndices,anomaly,fineFields,measured:Math.max(...rows.map(([,r])=>r.w||0))});
    }
    return candidates;
  }
  function restorePhaseKeys(s,p){
    // Older B4 imports kept the dots but not how each one was measured.
    // Recover only a matching edition. A later graduate revision is its
    // own measurement record, even if it has the same number of fields.
    if(p.origin==='b4')for(const f of p.figs){
      if(!f.key?.startsWith('phase:')||f.phase||f.phaseSources)continue;
      const g=s.research?.graphs?.find(g=>g.key===f.key);
      if(!g||JSON.stringify(f.points)!==JSON.stringify(g.series?.[0]?.points))continue;
      if(p.kind==='nmr'&&g.phaseSources)f.phaseSources=g.phaseSources.map(v=>({...v,week:0}));
      if(p.kind==='resist'){
        if(!f.dataIndices&&g.sourceIds?.length){
          const indices=g.sourceIds.map(id=>p.data.findIndex(d=>d.w===0&&d.rawId===id));
          if(!indices.includes(-1))f.dataIndices=indices;
        }
        if(f.fineFields)continue;
        const fields=(g.sourceIds||[]).flatMap((id,i)=>
          s.research.raw.find(d=>d.id===id)?.fine&&f.points[i]?[f.points[i][0]]:[]);
        if(fields.length)f.fineFields=fields;
      }
    }
    // The original unkeyed graduate plot may be a subset of a longer run.
    // Never guess its specimen when two groups fit the same saved curve.
    const old=p.figs.filter(f=>f.phase&&(!f.key||(p.rangeTest&&/^phase:[AB]$/.test(f.key))));
    if(!old.length)return;
    const candidates=phaseCandidates(s,p);
    for(const f of old){
      if(!f.points?.length)continue;
      const matches=candidates.filter(c=>(!f.key||c.key.startsWith(f.key+'|'))&&
        f.points.every(([x,y])=>c.points.some(([u,v])=>u===x&&v===y)));
      if(matches.length===1){
        f.key=matches[0].key;f.title=matches[0].title;
      }else if(!f.title?.endsWith('（条件未特定）')){
        f.title=(f.title||'相図')+'（条件未特定）';
      }
    }
  }
  function phaseSeries(s,p,strainAxis=false){
    for(const candidate of phaseCandidates(s,p,strainAxis)){
      const prior=p.figs.find(f=>f.key===candidate.key);
      if(prior?.points.some(([x])=>!candidate.points.some(([now])=>x===now)))continue;
      const oldXs=new Set([...(prior?.points||[]),...(prior?.limits||[])].map(([x])=>x));
      const refined=candidate.fineFields.some(x=>!prior?.fineFields?.includes(x)&&oldXs.has(x));
      if(refined||candidate.points.length+candidate.limits.length>oldXs.size)return {...candidate,prior,refined};
    }
    return null;
  }
  function measurementResult(s,p,chance){
    if(s.flags?.superEasy)chance=100;
    // Use the same weekly roll to tell a story without taking a second
    // chance away from a player with a limited facility booking.
    const draw=MX.roll(s)*100, ok=draw<chance;
    p.noisy=false;
    if(p.noiseFixed&&p.noiseFailed)return ok;
    const sound=p.kind==='arpes'?'バンドが見えない。画面全体に縞が走ってる。':p.kind==='nmr'?'パルスを切っても、同じところにピークが立ってる。':p.kind==='ac'?'コイルの信号より、周期的な揺れのほうが大きい。':'値が上下に振れて、温度を変えても違いが分からない。';
    if(!ok&&!p.noiseFailed&&draw>=chance+(100-chance)*.3){
      p.noisy=true;p.noiseFailed=true;
      MX.say(s,'me',sound+'　ノイズを追っているうちに、もうこんな時間。今日はデータを残せなかった。','lab','ノイズに埋もれた信号');
      MX.say(s,'prof','どんなときにノイズが出たかも、実験ノートに残しておこう。次は周りの機器を一つずつ確かめようか。'+
        (p.kind==='nmr'?'同じ条件なら、1週で測り直せるよ。':''),'lab','実験ノートに残したこと');
    }else if(ok&&!p.noiseFixed&&draw<chance*.13){
      p.noiseFixed=true;p.noiseFixedWeek=s.m.w;
      MX.say(s,'me',sound+'　先生、ちょっと見てもらえますか？','lab','ノイズが消えない');
      MX.say(s,'prof',p.kind==='arpes'?'モニターの電源を変えたの、いつから？　ちょっと元に戻してみよう。':'この信号線、電源ケーブルとずっと並んでるね。ちょっと離してみようか。','lab','先生が来てくれた');
      MX.say(s,'me','あっ、消えた！　先生が来てまだ五分。朝からずっと悩んでたのに……。','lab','静かになった波形');
    }
    return ok;
  }
  const figureRef=(s,p,f)=>({project:s.m.projects.indexOf(p),index:p.figs.indexOf(f)});
  function noticeFieldRise(s,p,f){
    if(p.key!=='fieldpeak'||p.fieldRiseNoticed||!f?.points?.length)return;
    // Compare the measured midpoints, not the model or the lower limits at 2 T.
    // An older save may first revisit the result through its phase diagram.
    const run=p.data[f.data],sample=f.phase?f.key?.split(/[|:]/)[1]:run?.sample;
    if(!sample)return;
    const rows=p.data.filter(d=>d.analyzed&&d.mode==='resist'&&d.sample===sample&&
      !d.unknownField&&!d.outside&&!d.noTransition&&Number.isFinite(d.field)&&Number.isFinite(d.tc)&&d.tc>0&&
      (!f.phase||f.points.some(([h,t])=>h===d.field&&t===num(d.tc,3)))).sort((a,b)=>a.field-b.field);
    for(const low of rows){
      const high=rows.find(d=>(f.phase||low===run||d===run)&&d.field>low.field&&d.tc>low.tc+.05);
      if(!high)continue;
      markNoticed(s,p,'fieldRiseNoticed');
      MX.say(s,'me','えっ、試料'+sample+'の抵抗が落ちるの、'+fieldLabel(low.field)+'だと'+num(low.tc,2)+' Kで、'+
        fieldLabel(high.field)+'だと'+num(high.tc,2)+' K！？　磁場を強くしたら、超伝導の転移温度が上がってる！','room','予想と逆だ！');
      return;
    }
  }
  // One draw on a finished analysis only. Do not advance experiment/review RNG.
  function analysisEvent(s,p,f,initial){
    noticeFieldRise(s,p,f);
    finishInquiry(s,p,initial?undefined:f?.data);
    if(!f||!f.points?.length||p.aiConsulted&&p.theoryConsulted)return;
    const m=s.m;
    m.analysisRandom??={seed:Math.imul(s.seed^0x7fc342d1,0x9e3779b1)>>>0};
    const draw=MX.roll(m.analysisRandom);
    if(draw>=.15){
      if(draw<.25&&!p.theoryConsulted&&m.social){
        p.theoryConsulted=true;
        MX.say(s,'me','図と論文を見比べていたら、式の途中で引っかかった。理論研の円に聞いてみよう。','room','式の途中で');
        MSocial.analysisAdvice(s);
      }
      return;
    }
    if(f.lv>=figureLimit(p,f)||p.aiConsulted)return;
    const d=p.data[f.data],beam=p.kind==='arpes'&&initial;
    const hint=f.crystal44?'遮蔽率を求めるとき、背景の磁化をどの温度で見積もったか示しましょう。':f.sweep43?({
      splitting:f.phase?'どの温度でも同じ磁場の分裂幅を比べていますか？　分裂が見えないときの扱いも添えましょう。':
        '磁場ごとに基準周波数を確認しましょう。二本に分けて読めるときはピークの間隔を、一本に見えるときは線幅と分解能を比べてみましょう。',
      current:f.phase?'各温度で、同じ大きさの正負の電流を比較しているか確認しましょう。':
        '電流を反転したとき、共鳴線の中心と幅がそれぞれどう変わるか確かめてみましょう。',
      piezo:f.phase?'応力の大きさに対する磁化の増加分の傾きを、温度ごとに同じ方法で求めましたか？':
        '同じ大きさの引張と圧縮で、磁化が荷重ゼロの値からどれだけ変わるか比べてみましょう。'
    })[p.key]:f.phase||f.key?.startsWith('phase:')?'各点の転移温度は同じ基準で読み取りましたか？　元の曲線と見比べてみてください。':
      p.kind==='arpes'?'波数ごとのピーク位置に印を付けると、バンドの曲がり方を追いやすくなります。':
      f.xlabel==='周波数 (MHz)'?'ピークを見比べるときは、周波数の目盛りと基準をそろえてみてください。':
      f.ylabel?.includes('1/T₁')?'低温で緩和率がどう変わるか、対数軸の図と見比べてみてください。':
      d?.mode==='mag'?'温度を上げるとどこから曲線が曲がるか、測定点の間隔を確認してみましょう。':
      '線だけでは見落としやすいところがあります。元の測定点に印を付けて、傾きが変わるところを確かめてみましょう。';
    MX.say(s,'me','「'+f.title+'」、もう少し分かりやすくならないかな。データは載せずに、作図のコツをAIに聞いてみよう。','room','もうひと工夫');
    MX.say(s,'',hint,'room','AIからの提案');
    // ARPES starts at the preparation level + 1, adjusted for the outcome. Save the suggestion
    // on this exact figure for the next time it is reanalysed.
    if(beam){f.aiPlan=true;if(!canImprove(p,p.figs[p.refine]))p.refine=p.figs.indexOf(f);}
    else {
      const first=m.queue.findLast(q=>q.plotResult&&q.figure?.project===m.projects.indexOf(p)&&q.figure.index===p.figs.indexOf(f));
      f.levelReason||='以前の図 Lv.'+f.lv;
      if(first)first.plotGrade={lv:f.lv,levelReason:f.levelReason};
      limitGrade(addGrade(f,'AIの提案',4),figureLimit(p,f));f.ai=true;f.aiWeek=m.w;
      syncDerivative(p,f);
    }
    p.aiConsulted=true;
    const followup=MX.say(s,'me',beam?'元のスペクトルに印をつけたら、追いたいところが見えた！　次はこの図を再解析して、分散を描き直そう。':'元の測定点まで戻って確かめた。……これ、すごくいい図になった！　次のゼミはこの一枚から始めよう。','room',beam?'次の再解析へ':'見せたくなる一枚');
    followup.figure=figureRef(s,p,f);
    if(!beam)followup.showFigureGrade=true;
  }
  function crystalReaction(p,d){
    const signal=d.mode==='mag'?'反磁性が出てる！':'抵抗がゼロになった！';
    if(!Number.isFinite(d.tc))return '測定できた。温度を横軸にして、変化の様子を見てみよう。';
    const at=Math.round(d.tc*10)/10+' K';
    if(!p.synthRevealed)return signal+'　やったー、超伝導だ！　転移温度は'+at+'くらいか。'+(d.synthesisTc===50?'……これは大発見だ！':'');
    if(p.data.some(a=>a!==d&&a.crystal44&&a.mode===d.mode))return 'もう一度測っても、'+at+'くらいで同じ変化が見える！';
    if(p.data.some(a=>a!==d&&a.crystal44&&a.mode!==d.mode))return signal+'　こっちも'+at+'くらいだ！　抵抗と磁化、それぞれの図で比べてみよう。';
    return signal+'　転移温度は今回も'+at+'くらいだ。';
  }
  // The measurement card keeps the exact run title and settings.
  function measurementReaction(p,d,other){
    if(d.crystal44)return crystalReaction(p,d);
    if(d.sweep43){
      const at=d.temperature+' Kで';
      if(p.key==='piezo')return at+'一軸応力を変えながら磁化を測れた。引っ張ったときと縮めたときで、どう違うかな？';
      if(p.key==='current')return at+'電流を逆にしたときの信号も取れた。電流を流さないときとピークの位置を比べよう。';
      return at+'磁場を変えながらスペクトルを測れた。共鳴線の形はどう変わったかな？';
    }
    const field=fieldLabel(d.field);
    if(d.mode==='t1')return field+'で磁化の回復を測れた。回復曲線をフィットして、温度ごとの1/T₁を求めよう。';
    if(d.mode==='spectrum')return field+'での積算が終わった。スペクトルを描いて、共鳴線の形を見てみよう。';
    const at=p.key==='pressure'?(d.pressure===0?'常圧で':d.pressure+' GPaで'):
      d.field===0?(d.mode==='ac'?'直流磁場をかけずに':'磁場をかけずに'):field+'で';
    const measured=at+(hasSamples(p)&&d.sample?'試料'+d.sample+'の':'')+names[d.mode]+'を測れた。';
    if(other)return measured+'試料を替えても同じ変化が見えるかな？　条件をそろえた曲線を重ねてみよう。';
    if(d.mode==='mag'){
      const paired=p.data.some(v=>v.mode==='resist'&&v.field===d.field&&v.sample===d.sample);
      if(paired)return measured+'同じ磁場で測った抵抗と見比べてみよう。';
      if(fieldOptions(p,'resist').includes(d.field))return measured+'次は同じ試料、同じ磁場で電気抵抗も測ってみよう。';
      return measured+'抵抗と比べるなら、両方を測れる磁場を選んでみよう。';
    }
    if(d.fine)return measured+'測定点を増やしたから、変化の大きいところを拡大してみよう。';
    return measured+(firstCurve(p)===d?'まずは温度を横軸にして図を描こう。':'前のデータと軸をそろえて比べてみよう。');
  }
  function measure(s,p,how,selected){
    const config=completeSettings(p,{...(p.pending||selected||settings(p,how))});
    if(!config.sweep43&&config.mode==='mag'&&!(config.field>0))return;
    const other=alternateSample(p,config);
    const chance=measurementRate(s,p,config);
    const {successRate,care,...lastConfig}=config;
    // Capture a Ver.50 failure before another run replaces the last settings.
    if(p.kind==='nmr'&&p.retry&&!p.retryRuns)p.retryRuns=retryRuns(p);
    const retrying=!p.pending&&shortRetry(p,config);
    p.lastConfig=lastConfig;
    if(selected){
      // Preserve old manual settings only until the next explicit selection.
      delete p.field;delete p.pressure;
    }
    if(!p.pending&&p.retry){
      if(care==='fix'){
        effort(s,3);
        MX.say(s,'me',p.retry==='noise'?'ノートに残した順に周りの機器を確かめた。余分な信号、前よりずっと小さい。':
          p.kind==='nmr'?'試しに取った波形を確認しながら、積算の条件を調整した。':'温度計の記録が平らになるのを待った。よし、ここから測ろう。','lab','前回の反省を生かして');
      }else if(care==='ask'){
        const peer=s.m.doc?MSocial.host(s):{macro:'sora',home:'rin',beam:'beamD'}[s.m.lab];
        MX.bond(s,peer,2);
        MX.say(s,peer,s.m.doc&&peer!=='rin'?(p.retry==='noise'?'先輩、これ、いつから出ていますか？　一緒にノートを見てみましょう。':p.kind==='nmr'?'前の波形、見せてもらえますか？　信号が出ていたところから確かめてみます。':'温度の記録は私が見ておきますね。準備ができたら教えてください。'):
          p.retry==='noise'?'これ、いつから出てた？　一緒にノートをさかのぼってみよう。':
          p.kind==='nmr'?'前の波形も見せてくれる？　信号が出ていたところから一緒に確かめよう。':
          '温度の記録は私が見ておくね。そっちの準備ができたら教えて。','lab','二人で点検');
      }
    }
    const tool=p.pending?p.reservedTool:reserveTool(s);
    if(p.kind==='nmr'&&!p.pending)consume(s,p,'measure',config);
    if(p.kind==='nmr'&&!p.pending&&!retrying){
      p.reservedTool=tool;
      p.pending={...config,successRate:chance};p.nmrStart=s.m.w;
      measuring(s,5);MX.gain(s,'exp',MX.int(s,2,3));
      MX.say(s,'me','温度が落ち着いた。'+(config.sweep43?(p.key==='current'?'電流':'磁場')+'を変えながら、':'')+(config.mode==='t1'?'回復曲線を取るため、待ち時間ごとにエコーを積算しよう。':'周波数を少しずつ振って、エコーを積算しよう。')+'続きは来週にしよう。','lab','NMR測定　1／2');return;
    }
    delete p.pending;delete p.nmrStart;delete p.reservedTool;
    const ok=measurementResult(s,p,chance);
    updateRetries(p,lastConfig,ok);
    measuring(s,(config.fine?8:6)-(other&&MX.has(s,'tweezers')?2:0));gainExp(s,p,ok,false,tool,config);
    if(!ok){
      p.retry=p.noisy?'noise':p.kind==='nmr'?'signal':'temp';
      if(!p.noisy)MX.say(s,'me',(care==='fix'?(p.kind==='nmr'?'波形は落ち着いたけど、信号がまだ弱い。誰かに前のデータも見てもらおう。':'途中でまた温度が動き出した。次は誰かと一緒に確かめてみよう。'):
        p.kind==='nmr'?'信号がノイズに埋もれてしまった。積算条件を見直してみよう。':'温度が動いていた。次は安定するまで待ってみよう。')+
        (p.kind==='nmr'?'　同じ条件なら、次は1週で測り直せるぞ。':''),'lab','測定を見直す');
      return;
    }
    const retry=p.retry;delete p.retry;
    const d=record(s,p,lastConfig);
    const plan=measurementReaction(p,d,other);
    const surprise=d.crystal44&&Number.isFinite(d.tc)&&d.synthesisTc===50&&!p.synthRevealed;
    if(d.crystal44&&Number.isFinite(d.tc))markNoticed(s,p,'synthRevealed');
    MX.say(s,'me',(retry&&care&&care!=='plain'?'今度は取れた！　':'')+plan,'lab',
      surprise?'予想を超えた転移':retrying?'NMR再実験　測定成功':p.kind==='nmr'?'NMR測定　2／2':'測定成功').measurements=measurementRef(s,p,d);
    if(surprise)MX.say(s,'prof','自分で育てた結晶で、そんなに高い温度で？　仕込みの記録、大事に残しておいてね。'+
      (d.mode==='mag'?'抵抗も測ってみよう。':'磁化も測ってみよう。'),'lab');
    if(equipped(s,'logger'))catalogue(s,'logger');
    else if(equipped(s,'amp')&&(!successRate||s.m.life.goods.amp.from<s.m.w))catalogue(s,'amp');
    found(s,p);
  }
  function prepare(s,p){
    if(locked(s,p)||p.prep>=(p.kind==='arpes'?6:1))return false;
    const chance=prepChance(s,p),draw=MX.roll(s),ok=draw<chance;
    const great=p.kind==='arpes'&&ok&&draw>=chance*(1-Research.workOdds(s.stats.exp,p.difficulty).great);
    consume(s,p,'prep');
    effort(s,MX.has(s,'tweezers')?3:5);
    MX.gain(s,'exp',MBeam.practiceGain(s,MX.int(s,2,4))+Number(MX.has(s,'kit')));
    if(ok){
      if(draw>=chance-.2)catalogue(s,'scope');
      const prev=p.prep;
      p.prep=Math.min(6,prev+(great?2:1));p.prepMiss=0;
      if(great)MX.say(s,'me',p.prep-prev===2?'あっ、きれいに決まった！　この調子で次の手順まで進められた。':'最後まで通して、もう一度確認できた。これで本番を迎えられる！','lab','準備大成功　Lv.'+prev+' → '+p.prep);
      return true;
    }
    p.prepMiss=(p.prepMiss||0)+1;
    const issue=p.kind==='arpes'?['へき開した面に段差が残ってる。次は割る向きを変えてみよう。','結晶の向きが、ノートに描いた図と合わない。もう一度、面を確かめよう。','角度の原点がずれてる。取り付け位置を見直そう。','先行研究の波数の取り方が違う。軸をそろえて見比べよう。','偏光を変えると、どのバンドが見やすくなるんだろう。もう少し調べよう。','試料交換の時間を入れ忘れた。測定の順番を組み直そう。'][p.prep]:
     p.kind==='nmr'?'試料がコイルの中心からずれてる。いったん巻き直そう。':p.kind==='ac'?'検出コイルのバランスが取れないなあ。巻き数をノートと照らし合わせよう。':'一本だけ接触が不安定だ。ここを付け直してから測ろう。';
    MX.say(s,'me',issue,'lab','準備のやり直し');
    mentor(s,p,'prep');
    return false;
  }
  function doAction(s,id,selected){
    const m=s.m,p=current(s),[,key,arg]=id.split(':');
    if(p.kind==='theory'){
      if(key==='read'||key==='analyze')return MTheory.work(s,p,key,waiting(p));
      if(key==='improve')return MTheory.improve(s,p,weak(p));
    }
    if(usesSlot.has(key)&&machineBusy(s))return;
    switch(key){
      case 'open': open(s,+arg);break;
      case 'new':if(m.lab==='beam')MBeam.menu(s,p,null,'list');else offer(s);break;
      case 'prep':{
        const before=p.prep;
        if(!prepare(s,p))break;
        const prepared=p.kind==='arpes'?[
          'へき開のこつが少しわかってきた。きれいな面が出るとうれしいな。',
          '測定する結晶面を確かめた。取り付ける向きもノートに描いておこう。',
          '角度の原点を合わせた。これで結晶のどの方向を見ているかわかる。',
          '先行研究のバンド分散を見ながら、今回測れる範囲を確かめた。',
          '偏光を変えると、どのバンドが見やすくなるか予想してみた。本番で確かめたいな。',
          'みんなで測定の順番を確認した。これで出張の準備はばっちりだ。'
        ][p.prep-1]:developmentStart[p.key]||'準備が整った。まずは基準の条件で測ろう。';
        const q=MX.say(s,'me',prepared,'lab','測定準備');
        if(p.kind==='arpes')(q.changes??=[]).push(G.levelChange('prep','試料準備',before,p.prep));
        break;
      }
      case 'training':
        MX.gain(s,'exp',MBeam.practiceGain(s,MX.int(s,3,5)));effort(s,5);MX.say(s,'me','同じバンドでも偏光を変えると見え方が変わる。強度が弱い理由を考えて、次の実験のメモに残した。','lab');break;
      case 'calibrate':
        if(p.dev===2&&!p.calibrated&&calibrations[p.key]){
          p.calibrated=true;MX.gain(s,'analysis',3);effort(s,5);
          MX.say(s,'me',calibrations[p.key][1],'lab','試作機の追加校正');
        }
        break;
      case 'develop':{
        const steps=devSteps(p),step=steps[p.dev];
        if(!p.prep||!step||locked(s,p))break;
        const ok=MX.roll(s)<developmentChance(s,p);
        consume(s,p,'develop');
        MX.gain(s,'exp',4);MX.gain(s,'analysis',1);effort(s,6);
        if(!ok){
          p.devMiss=(p.devMiss||0)+1;
          MX.say(s,'me',step.issue,'lab','装置開発　'+(p.dev+1)+'／'+steps.length+'・再調整');
          mentor(s,p,'develop');
          break;
        }
        p.devMiss=0;
        p.dev++;
        MX.say(s,'me',step.done,'lab','装置開発');
        if(p.dev===steps.length){
          MX.achieve(s,'instrument');
          p.built=s.m.w;
          const reaction={
            piezo:'引っ張ったときと縮めたときで、磁化はどんなふうに変わるんだろう？　早く測ってみたいな。',
            current:'最初のスペクトルが楽しみだな。電流の向きを逆にしたら、ピークはどっちに動くかな？',
            pressure:m.doc?'まずは常圧で電気抵抗を測ろう。圧力をかけたら、どんな変化が見えるかな？':'いよいよ測定だね。圧力をかける前と後で、抵抗の変化を比べてみようよ。'
          };
          MX.say(s,m.doc?'me':m.lab==='macro'?'sora':'rin',reaction[p.key],'lab','みんなで囲んだ試作機').device=p.key;
        }
        break;
      }
      case 'synth':
        p.batch={good:MX.roll(s)*100<synthRate(s,p)};
        if(p.batch.good){
          // One draw per good batch, as before. Split the ordinary 90%
          // evenly and keep that identity through diffraction and rechecks.
          const r=MX.roll(s);
          p.batch.tc0=r<.1?50:[1,2,3,4,1.5,2.5,3.5][Math.floor((r-.1)*7/.9)];
        }
        consume(s,p,'synth');MX.gain(s,'exp',4);effort(s,6);
        if(lastBatch(m)){
          MX.say(s,'me',handingOff(m)?'きれいに面が出た。試料の番号と仕込みの条件をノートに残した。X線回折は後輩にお願いしよう。':
            '今年度最後の結晶だ。試料の番号と仕込みの条件をノートに残した。X線回折でどんなピークが出るか、楽しみだな。','lab','試料合成');
          break;
        }
        MX.say(s,'me',p.impurity?(p.composition?'仕込みを見直した結晶、今度はどうかな。前の回折図も一緒に持っていこう。':p.heat?'温度を変えて育てた結晶を取り出した。あの余分なピーク、なくなってるかな。':'またきれいな結晶が出てきた。喜ぶのは回折図を見てからにしよう。'):'おっ、光ってる。きれいに面が出てるけど、欲しかった結晶かな。次はX線回折で確かめよう。','lab','試料合成');break;
      case 'xrd':xrd(s,p);break;
      case 'advice':case 'composition':case 'heat':
        p[key]=true;MX.gain(s,'exp',3);effort(s,3);
        MX.say(s,key==='advice'?(m.doc?'prof':'sora'):'me',({advice:'古い実験ノートも見てみようや。失敗した条件もちゃんと書いてある。',composition:'余分なピークから、原料の比率を見直した。',heat:'温度の履歴を回折結果と見比べた。'})[key],'lab','合成の改善');break;
      case 'pressure':MX.ask(s,'me','次からの圧力を選ぼう。',[choice('press:auto','自動で変える'),...pressures.map(v=>choice('press:'+v,v+' GPa'))],'lab');break;
      case 'field':
        MX.ask(s,'me','次はどの磁場で測ろうか。',[choice('set:auto','自動で変える'),...fieldOptions(p).map(v=>choice('set:'+v,fieldLabel(v)))],'lab');break;
      case 'measure':case 'repeat':case 'mag':case 'resist':case 't1':case 'spectrum':case 'fine':measure(s,p,key,selected);break;
      case 'interpret':interpret(s,p);break;
      case 'read':readPaper(s,p);break;
      case 'analyze':analyze(s,p,waiting(p));break;
      case 'revisit':revisit(s,p,+arg);break;
      case 'improve':improve(s,p);break;
      case 'slides':if(globalThis.MEvents?.reviewingTalk?.(s))MEvents.reflect(s);else slides(s);break;
      case 'updateSlides':slides(s,undefined,arg==null?m.active:+arg);break;
      case 'magnetic':globalThis.MMagnetic?.derive(s,p,arg,grade);break;
      case 'arpes':globalThis.MArpes?.derive(s,p,arg,grade);break;
      case 'derive':
        if(p.kind==='resist'&&arg==='slope')resistanceSlope(s,p);
        else if(p.kind==='nmr')MSpectra.derive(s,p,arg,grade);
        break;
      case 'slopeSource':pickResistance(s,p,0);break;
      case 'nmrSource':MSpectra.pick(s,p,0);break;
      case 'selectLead':pick(s,arg==null?p:m.projects[+arg],'lead',0);break;
      case 'select':case 'selectFig':pick(s,p,key==='selectFig',0);break;
      case 'strainPhase':case 'phase':{
        const strainAxis=key==='strainPhase';
        if(strainAxis&&p.key!=='piezo')return;
        const phase=phaseSeries(s,p,strainAxis);
        if(!phase)return;
        const {points,anomaly,sample,prior}=phase;
        const press=p.key==='pressure', xlabel=press?'圧力 (GPa)':strainAxis?'歪み (%)':'磁場 (T)';
        const f=prior||{title:phase.title,key:phase.key,xlabel,ylabel:'転移温度 (K)'};
        if(!prior)p.figs.push(f);
        f.phase=true;f.points=points;f.measured=phase.measured;
        f.fineFields=phase.fineFields;
        if(phase.dataIndices)f.dataIndices=phase.dataIndices;
        if(phase.limits.length){
          f.limits=phase.limits;
          f.originalSeries=[{label:'超伝導転移',points},{label:'転移なし（測定下限）',points:f.limits}];
          f.ylabel='温度 (K)';
          f.observation=f.limits.map(([x])=>x+' GPa').join('、')+'では転移が見えなかった。示した点は測定の下限温度。';
        }
        if(phase.refined)f.refined=true;
        if(inherited(p)){
          f.ylabel=anomaly.length?'温度 (K)':'転移温度 (K)';
          f.observation='試料'+sample+'の抵抗が下がり始める温度を、卒研と同じ基準で読み取った。';
          if(anomaly.length)f.originalSeries=[{label:'試料'+sample+'のTc（オンセット）',points},
            {label:'試料'+sample+'の異常温度（オンセット）',points:anomaly}];
          else delete f.originalSeries;
        }
        gradePhase(s,p,f,prior,undefined,phase.rows);
        const high=Math.max(...points.map(([,t])=>t));
        const peaks=points.filter(([,t])=>t===high);
        const note=strainAxis?(points.some(([x,t])=>x>0&&points.some(([u,v])=>u===-x&&v===t))?
          '同じだけ縮めても伸ばしても、転移温度がそろうんだ。歪みの大きさで整理してみよう。':'歪みの大きさと向きに注目して、転移温度を並べた。'):
          press&&phase.limits.length?'転移が見えたのは'+points.map(([x])=>x+' GPa').join('と')+'。ほかの圧力では、測定の下限まで抵抗が残った。':
          peaks.length===points.length?'この範囲では、転移温度に差は見えなかった。':
          press?'測った中で転移温度が一番高かったのは'+peaks.map(([x])=>x+' GPa').join('と')+'だった。':
          '磁場を変えたときの転移温度の動きが見えてきた。';
        result(s,p,f,phase.label+'で'+(points.length+phase.limits.length)+'条件を比べた。'+note,'相図が完成');
        if(f.outcome!=='miss')noticeFieldRise(s,p,f);
        break;}
      case 'archive':resistanceSlope(s,p,true);break;
    }
  }
  function pick(s,p,fig,page){
    const lead=fig==='lead';
    const pool=(fig?p.figs:p.data).map((d,i)=>({d,i})).filter(({d})=>fig?lead||canImprove(p,d):!d.analyzed);
    if(lead&&p.overlays?.length)pool.unshift(...p.overlays.map((d,i)=>({d,i,overlay:true})).reverse());
    const selected=lead?null:fig?weak(p):waiting(p);
    const advice=lead?globalThis.MEvents?.leadAdvice?.(s.m,p):null;
    const rows=pool.slice(page*5,page*5+5).map(({d,i,overlay})=>overlay?choice('overlayLead:'+i,d.title,advice?.(d,true)||'保存した比較図'):
      choice((lead?'lead:':fig?'refine:':'pick:')+i,(lead?'':fig?'図':p.kind==='theory'?'計算':'測定')+(i+1)+'　'+d.title,
        [fig?'図Lv.'+d.lv:p.kind==='theory'?'データLv.'+d.lv+MTheory.dataTags(p,d,s.m):'',d===selected?'選択中':'',!fig&&thesisNote(s,p,d),advice?.(d)].filter(Boolean).join('　')));
    if(page>0)rows.push(choice('page:'+(lead?'lead':Number(fig))+':'+(page-1),'前の5件'));
    if((page+1)*5<pool.length)rows.push(choice('page:'+(lead?'lead':Number(fig))+':'+(page+1),'次の5件'));
    rows.push(choice('stay','そのままにする'));
    const previous=lead&&p!==current(s);
    if(previous)for(const row of rows)row.config={deckFor:s.m.projects.indexOf(p)};
    MX.ask(s,'me',lead?(previous?'「'+p.title+'」の発表で、最初に見せたい図はどれ？':'次に作る発表資料で、最初に見せたい図はどれ？'):fig?'どの図を見直そう？　再解析できるのは、図ごとに1回だけだ。':p.kind==='theory'?'どの計算結果から図を作ろう？':'次はどの測定から図を作ろう？',rows);
  }
  function choose(s,id,config){
    const m=s.m,p=m.projects[config?.deckFor]||current(s),[,key,arg,sub]=id.split(':');
    switch(key){
      case 'wing':MSpectra.answerWing(s,arg,config);break;
      case 'prediction':MSpectra.answerPrediction(s,arg);break;
      case 'arpes':globalThis.MArpes?.choose(s,p,arg);break;
      case 'crystal':{
        if(m.lab!=='beam'||!arg||!MEvents.beamAhead(s))break;
        const a=MBeam.offered(m).find(v=>v.id===arg);
        if(!a)break;
        launch(s,'beam',a.id);
        m.paperFocus=config?.draftProject??m.active;
        MX.say(s,'prof','じゃあ、'+a.name+'でいこう。まずはへき開の練習やね。測定する面を一緒に確認しよう。','lab','試料が決まった');
        break;
      }
      case 'reconsider':enterDoctor(s);break;
      case 'slopePage':pickResistance(s,p,+arg);break;
      case 'slopePick':if(resistanceSources(s,p).includes(+arg))p.slopeSource=+arg;break;
      case 'nmrPage':MSpectra.pick(s,p,+arg);break;
      case 'nmrPick':p.nmrSource=+arg;break;
      case 'extend':extend(s,+arg);break;
      case 'nextStudy':offer(s);break;
      case 'challenge':case 'change':offer(s,true);break;
      case 'start':
        if(arg==='beam')break;
        launch(s,arg);
        const opening={
          splitting:'同じ温度で磁場を変えてみよう。周波数で見た二本の間隔と、ナイトシフトで見た間隔はどう違うかな？',
          fieldpeak:'磁場をかけたら転移温度は下がる、って思うよね。とりあえず三点、測ってみてくれる？',
          bandshift:'同じ方向で温度だけ変えてみよう。エネルギーの基準がずれてないかも確かめてね。',
          anisotropy:'次の出張で、同じ温度のまま二方向を測ってみよう。割る前に結晶軸を図に描いておいてね。',
          continue:p.kind==='nmr'?'コイルを巻くのも慣れたもんやね。今度は磁場を変えて、共鳴線と緩和率の両方を追ってみよう。':'卒論を開いてみて。もう一つ条件を足せるなら、どの図に足したい？',
          nmr:reusesSample(m,'nmr',current(s))?'今度は同じ結晶を核の側から見てみようか。まず共鳴線を探そう。':'結晶が変わると共鳴線の位置も変わるよ。まずは信号を探そう。',
          newnmr:'新しい物質やから、まず共鳴線がどこに出るか、文献を手がかりに探そう。',
          current:'電流を流したら試料も温まるよね。通電のタイミングと温度、その両方が分かるように組もう。',
          ac:(reusesSample(m,'ac',current(s))?acOriginal:acOpening)+'コイルに入れる前に、空のときの信号も測っておこうか。',
          magnet:'まず試料Aに1 Tかけて、抵抗と磁化を測ってみよう。磁化の山と抵抗の折れ曲がりは同じ温度にあるかな？',
          metal:'抵抗が落ちるあたり、磁化はどうなってるやろう。試料Aに0.5 Tかけて、両方を測ってみよう。',
          synth:'結晶ができたらまずX線回折。きれいな形のものほど、違う相やったりするんよ。',
          piezo:'電圧をかけても試料が同じだけ伸びるとは限らないよ。歪みがどれだけ伝わるか、そこから確かめよう。',
          beam:'次の出張までに、割れやすい面を見ておこう。測りたい方向が決まったら先輩に伝えてね。',
          pressure:'まず常圧で一本測ろう。圧力を変えるときは磁場をそろえてね。'
        };
        const title=arg==='nmr'&&firstMeeting(m)?firstNmrLabel:current(s).title;
        MX.say(s,'prof','「'+title+'」でいこう。'+opening[arg],'lab','テーマ決定');break;
      case 'focusClaim':discussClaim(s,p,draftCase(s,p,config.claimKey),config.claimKey);break;
      case 'weigh':weigh(s,p,arg,config?.claimKey);break;
      case 'recheck':{
        const target=m.projects[config?.project];
        if(arg==='fit'&&target?.hypothesis==='measure'&&!target.checked&&target.inquiry?.anchor===config.anchor){
          target.hypothesis='fit';
          finishInquiry(s,target);
        }
        break;}
      case 'hypothesis':{
        const target=m.projects[m.inquiryProject]||p;
        target.hypothesis=arg;target.since=target.data.length;
        delete m.inquiryProject;
        finishInquiry(s,target);
        break;}
      case 'press':p.pressure=arg==='auto'?null:Number(arg);break;
      case 'set':p.field=arg==='auto'?null:Number(arg);break;
      case 'refine':if(canImprove(p,p.figs[+arg]))p.refine=+arg;break;
      case 'pick':p.pick=Number(arg);break;
      case 'lead':if(p.figs[+arg]){p.nextLead=+arg;delete p.nextOverlay;}break;
      case 'overlayLead':if(p.overlays?.[+arg]){p.nextOverlay=+arg;delete p.nextLead;}break;
      case 'page':pick(s,p,arg==='lead'?'lead':Boolean(+arg),+sub);break;
    }
  }
  function paperOutlook(s,p){
    const i=s.m.projects.indexOf(p);
    const figs=globalThis.MPaper?.previewFigures?MPaper.previewFigures(s,i):p.figs;
    if(figs.length<3)return '原稿の図をあと'+(3-figs.length)+'枚選ぼう。'+
      (figs.length<p.figs.length&&!s.m.selection?.[i]?'同じ条件の図や、比較図と元の図は重ねずに選ぼう。':'');
    if(globalThis.MPaper&&!MPaper.ready(p,figs))return MPaper.conflict(p,figs)||'別の測定条件の図も選んでみよう。';
    const manuscript=MPaper.manuscript(s.m,i);
    if(manuscript&&manuscript.status!=='draft'&&manuscript.status!=='rejected')return '投稿時の論文 Lv.'+manuscript.lv;
    return globalThis.MPaper?.estimate?.(s,p,figs,manuscript).text||'推敲前の論文目安 Lv.'+level(s,p,0,figs);
  }
  function summary(s){
    if(current(s)?.kind==='theory')return MTheory.summary(s);
    const m=s.m,ended=MX.finished(s);
    const outlook=ended?[]:[...(machineBusy(s)?[['装置の予約','今月は満席。来月の第1週に測定を再開できる。']]:[]),['研究の見通し','次に試したいこと　'+next(s)+'\n論文にまとめるときは、同じテーマの図を3〜6枚選ぼう。']];
    return [...outlook,...m.projects.map((p,i)=>[(i===m.active&&!ended?'研究中　':'')+topicLabel(p)+'・'+p.title,[
        '測定'+p.data.length+'件（未解析'+p.data.filter(d=>!d.analyzed).length+'件）　図'+p.figs.length+'枚　スライドLv.'+(m.active===i?m.slides:p.slides),
        ended?(p.pending?'NMR積算は前半まで記録。':p.kind==='arpes'?'試料準備 Lv.'+p.prep+'／6':p.key==='synth'&&p.batch&&!p.crystal?'結晶を保管中。X線回折は未実施。':''):
        locked(s,p)?'査読で追加実験を求められたら、固体量子研の先生に相談しよう。':p.kind==='arpes'?'試料準備 Lv.'+p.prep+'／6':p.key==='synth'&&!p.crystal?(p.batch?(m.done?'結晶を保管中。X線回折は未実施。':'X線回折で結晶を確認しよう。'):'目的の結晶を育成中。'):p.pending?'NMR積算の前半を記録済み。'+(reserved(m,p)?'今週の枠で続きを測ろう。':'装置が空いたら続きを測ろう。'):'',
        ...retryRuns(p).map(c=>(ended?'再実験の条件　':'再実験は1週　')+describeConfig(c)),
        ...(m.doc?.visitsAbroad||[]).filter(v=>v.project===i).map(v=>MX.date(v.start)+' ～ '+MX.date(v.start+3)+'　海外共同実験'),
        p.built?MX.date(p.built)+'　装置完成。'+(ended?(p.calibrated?'追加校正済み。':''):p.calibrated?'追加校正を済ませた。高精度測定で生かそう。':devSteps(p).map(step=>step.label).join('・')+'。'):'',
        p.nextExperiment?(p.nextExperiment.done?'学会後に確認済み　':'学会での宿題　')+p.nextExperiment.plan:'',
        ended?'':paperOutlook(s,p),
        p.arguments?.length?'解釈の記録　'+p.arguments.at(-1).summary:'',
        m.social?.nagiPrediction?.project===i&&m.social.nagiPrediction.note?'円の予言　'+m.social.nagiPrediction.note:'',
        !ended&&p.originalPlan?Research.measureAdvice(s)?.text:'',
        !ended&&p.readingIdea?'文献で見つけた工夫を次の'+Research.readingIdeas(p).map(k=>researchKind[k]).join('・')+'で試せる。':'',
        p.inquiry?(p.checked?'精査の結果　':'気づき　')+p.finding+'。'+(p.conclusion||'')+
          (p.checked?'':ended?'検証は未完了。':p.hypothesis==='measure'&&!checkEvidence(p)?p.inquiry.plan+'。':'関連するデータを解析したら、結果を確かめよう。'):'',
        ended?'':p.kind==='ac'?acSummary(p):
        p.kind==='resist'?(globalThis.MPaper?.verifies?.(p,p.figs)?'同じ条件で解析した別試料の図あり。原稿でも比較しよう。':''):
          p.kind==='nmr'&&p.verified?'スペクトルと緩和率を解析済み。原稿にも両方の図を入れてみよう。':
          (p.kind==='arpes'?beamVerified(p):p.verified)?'独立した測定による裏付けあり。':'',
        ended?'':themeEvidence(p,p.figs)?.tip||'',
        p.figs.map((f,j)=>(j+1)+'. '+f.title+'　Lv.'+f.lv+(f.anomaly?'　'+f.anomaly:'')).join('\n')
      ].filter(Boolean).join('\n')])];
  }
  function plot(s,fig){return {points:fig.points||[],xlabel:fig.xlabel||'測定条件',ylabel:fig.ylabel||'信号'};}
  globalThis.MScience={precisionRank,samePrecision,gridSize,thesisStudy,sameTopic,thesisSubject,thesisKey,thesisGroups,thesisRepeat,plannedMeasurement,pressureOptions:()=>pressures.slice(),doctoral,continueDoctor,topicLabel,waiting,outcome,trialMatch,readingPlan,canImprove,experimentOptions,commonProbeFields,probeGuide,bothSamples,experimentCoverage,measurementRef,result,readingTier,figureBonuses,figureItems,reanalyze,reserveTool,workRate,prepChance,grade,gradeDetails,combinedGrade,addGrade,keepGrade,updatedPlot,limitGrade,gradeFigure,gradePhase,styleInfo,themeEvidence,fieldLabel,weakField,paperHint,argument,enterDoctor,diffraction,isControl,crystalPair,conditionKey,shortRetry,retryRuns,beamRecovery,measurementPlan,measurementSetup,measurementCount,measurementRate,supplementSettings,restoreMeasurements,analyze,machineBusy,init,week,actions,doAction,choose,summary,cap,level,figureFloor,paperAssessment,facility,slides,supplement,plot,open,next,thesisFigures};
})();

