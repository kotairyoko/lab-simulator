
// One experiment at fixed temperature, with the field, current or load swept
// within the run. Only capture() knows the model. Every result, including the
// temperature dependence, is extracted from the saved experimental points.
globalThis.MSweeps=(()=>{
  'use strict';
  const transition=7;
  const temperatures=Object.freeze([2,4,6,8]);
  const controls={
    splitting:[[1,3,5,7],[1,2,3,4,5,6,7]],
    current:[[-5,-1,0,1,5],[-10,-5,-2,-1,0,1,2,5,10]],
    piezo:[[-.5,-.1,0,.1,.5],[-.5,-.3,-.2,-.1,0,.1,.2,.3,.5]]
  };
  const round=(n,k=6)=>Number(n.toFixed(k));
  const signed=n=>n>0?'+'+n:String(n);
  const enabled=p=>Object.hasOwn(controls,p.key);
  const learned=(s,k)=>!!globalThis.LabIdeas?.has(s,k);
  function capture(p,config,w){
    if(!enabled(p))return;
    const kind=p.key,temperature=temperatures.includes(+config.temperature)?+config.temperature:2;
    const fine=!!config.fine,values=controls[kind][Number(fine)];
    const piezo=kind==='piezo',current=kind==='current';
    const d={...config,sweep43:true,sweepKind:kind,w,prep:p.prep,fine,temperature,
      mode:piezo?'mag':'spectrum',title:(piezo?'一軸応力と磁化':current?'電流印加NMR':'磁場を変えたNMR')+'・'+temperature+' K'+(fine?'（高精度）':'')};
    // A new run never inherits the old single-setting dial of this theme.
    for(const k of ['field','strain','currentMA','sample','pressure'])delete d[k];
    const order=Math.sqrt(Math.max(0,(transition-temperature)/(transition-2)));
    if(piezo){
      // The piezo controls strain, but the quoted calibration is applied
      // uniaxial stress in GPa. Positive values denote tension.
      const zero=.04+.003*temperature;
      d.xlabel='一軸応力 σ (GPa)';d.ylabel='磁化 M (a.u.)';
      d.points=values.map(v=>[v,round(zero+.56*order*Math.abs(v))]);
      d.observation='同じ温度で、引っ張ったときと縮めたときの磁化を測った。';
      return d;
    }
    if(current)d.field=7;
    d.material=current?'af':'nematic';
    d.xlabel='周波数 (MHz)';d.ylabel='信号強度 (a.u.)';
    const noise=MSpectra.acquisitionNoise(p,w);
    // The current sweep is a rigid translation within a run. A new run
    // has its own noise trace, even at the same nominal temperature.
    const background=current?Array.from({length:121},noise):null;
    d.scans=values.map(v=>{
      const field=current?d.field:v,ref=round(5.84*field);
      // Domains: constant separation on the Knight-shift scale, so both
      // separation and broadening scale with field on a frequency axis.
      // In the current sweep both resonances move together, with no change
      // in their FWHM. Identical translation preserves the individual widths.
      const center=1.003*ref+(current?.008*order*v:0);
      const half=order*(current?.085:.0028*ref),width=current?.014:.00065*ref;
      const span=current?.16:.005*ref;
      const points=Array.from({length:121},(_,i)=>{
        const x=(i-60)*span/60;
        const line=delta=>Math.exp(-((x-delta)**2)/width**2);
        const signal=half?line(half)+.86*line(-half):line(0);
        const scatter=(fine?.0009:.002)*(current?background[i]:noise());
        return [round(center+x,8),round(.025+signal+scatter,5)];
      });
      return {temperatureK:temperature,field,referenceMHz:ref,points,
        ...(current?{currentMA:v,label:signed(v)+' mA'}:{label:field+' T'})};
    });
    d.points=d.scans.find(row=>current?row.currentMA===0:row.field===7).points;
    d.observation=current?'電流を反転した。無通電のときとピーク位置を比べてみよう。':
      '磁場を変えて、同じ温度のスペクトルをそろえた。';
    return d;
  }
  // The individual runs retain absolute frequencies. Compare different
  // magnets in a rotating frame and convert to K only after the insight.
  function spectrum(d,knight=false){
    const field=d.sweepKind==='splitting';
    const xLabel=knight?'ナイトシフト K (%)':field?'基準周波数からの差 (MHz)':d.xlabel;
    const series=d.scans.map(({label,referenceMHz:ref,points})=>({label,
      points:!field?points:points.map(([f,y])=>[round(knight?100*(f-ref)/ref:f-ref,7),y])}));
    return {name:d.title,xLabel,yLabel:d.ylabel,series,kind:'single',stacked:!knight,compactLegend:true,annotations:[]};
  }
  function raw(d){
    if(!d?.sweep43)return;
    return d.scans?spectrum(d):{name:d.title,xLabel:d.xlabel,yLabel:d.ylabel,pointsOnly:true,
      series:[{label:d.temperature+' K',points:d.points}],annotations:[]};
  }
  function chart(p,f,s){
    if(!f?.sweep43)return;
    const d=p.data[f.data];
    if(d?.scans&&(!f.derived||f.derived==='knightAxis')){
      const graph=spectrum(d,!!f.derived);
      graph.name=f.title;
      if(!f.derived)graph.annotations=AnalysisData.spectrumAnnotations(graph);
      return graph;
    }
    return {name:f.title,xLabel:f.xlabel,yLabel:f.ylabel,kind:f.phase?'phase':f.derived||'single',
      pointsOnly:true,series:f.originalSeries||[{label:f.phase?f.condition:d.temperature+' K',points:f.points,
        ...(f.unresolved?.length?{unresolved:f.unresolved}:{})}],annotations:[]};
  }
  function splitPoints(d){
    const points=[],unresolved=[];
    for(const row of d.scans){
      const peaks=AnalysisData.spectrumPeaks(row.points);
      if(peaks.length>1)points.push([row.field,round(peaks.at(-1).x-peaks[0].x,5)]);
      else if(peaks.length===1)unresolved.push(row.field);
    }
    return {points,unresolved};
  }
  // All three panels come from the same scans. Only the width plot stores
  // unresolved fields, so use the original peak classification for each.
  function splittingReview(d){
    if(!d?.scans?.length)return '元のスペクトルに戻って、線幅と分解能を確かめた。';
    const {points,unresolved}=splitPoints(d);
    if(unresolved.length===d.scans.length)
      return 'どの磁場でも共鳴線は一本に見えた。線幅と分解能を確かめて、分裂幅は「未分離」と記した。';
    if(points.length===d.scans.length)
      return '磁場ごとに基準周波数を確認して、ピークの間隔を読み直した。';
    return (points.length?'二本に分けて読めた磁場だけで、ピークの間隔を読み直した。':'線幅と分解能を確かめた。')+
      (unresolved.length?'一本に見えた磁場では「未分離」と記した。':'');
  }
  function lineShape(scan){
    if(!scan?.points?.length)return;
    const peaks=AnalysisData.spectrumPeaks(scan.points);
    if(!peaks.length)return;
    // Measure the right peak on its own, without counting a domain gap
    // as a change in linewidth. Use the midpoint to separate the peaks.
    const center=(peaks[0].x+peaks.at(-1).x)/2,split=peaks.length>1;
    const line=split?scan.points.filter(([x])=>x>=center):scan.points;
    return {scan,center,split,width:AnalysisData.spectrumLinewidth(line)};
  }
  function currentPoints(d,width=false){
    const rows=d.scans.flatMap(row=>{
      const shape=lineShape(row);
      const value=width?shape?.width:shape?.center;
      return Number.isFinite(value)?[[row.currentMA,value]]:[];
    });
    const ref=width?0:rows.find(([i])=>i===0)?.[1];
    return Number.isFinite(ref)?rows.map(([i,value])=>[i,round(1000*(value-ref),2)]):[];
  }
  // Conjugate loads share the same magnitude. Subtract the measured
  // zero-load signal and average +/- before taking a slope through zero.
  function absolute(points){
    const zero=points.find(([x])=>x===0)?.[1];
    if(!Number.isFinite(zero))return [];
    return points.flatMap(([x,y])=>{
      if(x<0)return [];
      const opposite=points.find(([a])=>a===-x)?.[1];
      return Number.isFinite(opposite)?[[x,round((y+opposite)/2-zero)]]:[];
    });
  }
  function coefficient(points){
    const pts=absolute(points),xx=pts.reduce((sum,[x])=>sum+x*x,0);
    return xx>0?round(pts.reduce((sum,[x,y])=>sum+x*y,0)/xx,5):null;
  }
  function batch(s,p,d,i){
    if(!d?.sweep43||d.sweepKind!==p.key)return [];
    const plots=[];
    function add(derived,title,xlabel,ylabel,points,observation,unresolved){
      if(!points?.length&&!unresolved?.length)return;
      plots.push({sweep43:true,sweepKind:p.key,mode:d.mode,data:i,key:'sweep43:'+i+':'+(derived||'single'),
        ...(derived?{derived}:{}),xlabel,ylabel,points,observation,...(unresolved?.length?{unresolved}:{}),
        title:title+'・測定'+(i+1)+'・'+d.temperature+' K'+(d.fine?'（高精度）':'')});
    }
    if(p.key==='piezo'){
      const pts=absolute(d.points);
      add(null,'磁化の一軸応力依存性',d.xlabel,d.ylabel,d.points,
        coefficient(d.points)>0?'引っ張っても縮めても、磁化が増えた。プラスが引張、マイナスが圧縮だ。':'引っ張っても縮めても、磁化はほとんど動かない。');
      if(learned(s,'absStrain'))add('absStrain','磁化の増加分と一軸応力の絶対値','一軸応力の絶対値 |σ| (GPa)','磁化の増加分 ΔM (a.u.)',pts,
        '荷重ゼロでの磁化を引き、同じ大きさの引張と圧縮で平均した。傾きを温度ごとに比べてみよう。');
      return plots;
    }
    const lines=spectrum(d),split=d.scans.some(r=>AnalysisData.spectrumPeaks(r.points).length>1);
    add(null,'NMRスペクトル',lines.xLabel,lines.yLabel,lines.series[0].points,
      split?'二本の共鳴線が見えた。ピークの位置を矢印で示した。':'どの条件でも共鳴線は一本に見える。');
    if(p.key==='splitting'){
      const {points,unresolved}=splitPoints(d);
      add('splitH','分裂幅の磁場依存性','磁場 (T)','分裂幅 Δf (MHz)',points,
        unresolved.length?splitNote:'磁場を強くすると、二つのピークの間隔が広がった。',unresolved);
      if(learned(s,'knightAxis')){
        const k=spectrum(d,true);
        add('knightAxis','ナイトシフトで重ねたスペクトル',k.xLabel,k.yLabel,k.series[0].points,
          '基準周波数からのずれを基準周波数で割ったら、違う磁場のスペクトルが重なった。');
      }
    }else{
      const values=currentPoints(d);
      add('currentShift','ピーク周波数シフトの電流依存性','電流 I (mA)','シフト δf (kHz)',values,
        values.some(([,v])=>v!==0)?'無通電を基準にすると、電流を反転したときにピークの移動方向も反転した。':
        '無通電のピーク位置と比べても、電流による移動は見分けられない。');
      if(learned(s,'currentWidth'))add('currentWidth','線幅の電流依存性','電流 I (mA)','半値全幅 (kHz)',currentPoints(d,true),
        (split?'高周波側のピークの':'ピークの')+'半値全幅を比べた。電流を変えても、幅はほとんど変わらない。');
    }
    return plots;
  }
  const splitNote='一本に見える条件は「未分離」とした。分解能より小さな分裂があるかもしれない。';
  const summaries={
    splitting:['分裂幅の温度依存性','分裂幅 Δf (MHz)','7 T','同じ7 Tで、二本に分かれたピークの間隔を比べた。'],
    current:['周波数シフトの温度依存性','シフト δf (kHz)','±5 mA','各温度で、+5 mAと−5 mAでのピーク位置の差を半分にした。'],
    piezo:['一軸応力に対する磁化の増加率の温度依存性','ΔM / |σ| (a.u./GPa)','磁化の増加率','引張と圧縮をそろえ、応力の大きさに対する磁化の増加分の傾きを求めた。']
  };
  // Use identical reference settings for a phase plot, a manuscript
  // argument, and the post-publication check with a younger student.
  function profile(p,d){
    if(!d?.sweep43||d.sweepKind!==p.key||!d.analyzed||d.outside||!temperatures.includes(d.temperature))return;
    if(p.key!=='piezo'&&!d.scans?.every(r=>r.temperatureK===d.temperature&&r.points?.length))return;
    let value,points,xLabel,yLabel;
    if(p.key==='piezo'){
      points=d.points;
      if(!points?.some(([x])=>x===.5)||!points.some(([x])=>x===-.5))return;
      value=coefficient(points);xLabel=d.xlabel;yLabel=d.ylabel;
    }else if(p.key==='splitting'){
      const split=splitPoints(d);
      value=split.unresolved.includes(7)?null:split.points.find(([x])=>x===7)?.[1];
      if(value===undefined||split.points.length+split.unresolved.length<3)return;
      return {value,...split,xLabel:'磁場 (T)',yLabel:'分裂幅 Δf (MHz)'};
    }else{
      if(!d.scans.every(r=>r.field===7))return;
      points=currentPoints(d);
      const at=a=>points.find(([v])=>a===v)?.[1];
      value=round((at(5)-at(-5))/2,2);
      xLabel='電流 I (mA)';yLabel='シフト δf (kHz)';
    }
    if(Number.isFinite(value)&&points.length>=3&&points.every(row=>row.every(Number.isFinite)))
      return {value,points,xLabel,yLabel};
  }
  function phase(s,p){
    if(!enabled(p))return null;
    const map=new Map();
    p.data.forEach((d,i)=>{
      const old=map.get(d.temperature);
      if(old&&(!d.fine||old.d.fine))return;
      const measured=profile(p,d);
      if(measured)map.set(d.temperature,{d,i,value:measured.value});
    });
    if(map.size<3)return null;
    const rows=[...map.values()].sort((a,b)=>a.d.temperature-b.d.temperature);
    const unresolved=rows.filter(r=>r.value===null).map(r=>r.d.temperature);
    const [title,ylabel,condition,observation]=summaries[p.key];
    return {sweep43:true,sweepKind:p.key,key:'phase:sweep43:'+p.key,phase:true,mode:rows[0].d.mode,title,ylabel,condition,
      xlabel:'温度 (K)',observation:unresolved.length?'同じ7 Tで比べた。'+splitNote:observation,
      dataIndices:rows.map(r=>r.i),conditionCount:rows.length,measured:Math.max(...rows.map(r=>r.d.w)),
      ...(unresolved.length?{unresolved}:{}),points:rows.filter(r=>r.value!==null).map(({d,value})=>[d.temperature,value])};
  }
  // Older sweeps encoded an unresolved doublet as zero. Preserve indices,
  // figure levels and the set of measurements saved with each slide.
  function restoreSplitting(m){
    function update(f){
      if(!f?.points?.some(([,y])=>y===0))return;
      f.unresolved=f.points.filter(([,y])=>y===0).map(([x])=>x);
      f.points=f.points.filter(([,y])=>y!==0);
      if(f.sweep43)f.observation=(f.phase?'同じ7 Tで比べた。':'')+splitNote;
    }
    for(const [i,p] of m.projects.entries())if(p.key==='splitting'){
      for(const f of p.figs)if(f.sweep43&&(f.derived==='splitH'||f.phase))update(f);
      const saved=[p.slideFocus,...(m.meetings?.list||[]).filter(e=>e.project===i).flatMap(e=>[e.focus,e.fixed?.focus])];
      for(const a of saved)if(a?.sweepKind==='splitting'&&a.mode==='phase')a.edition?.series?.forEach(update);
      for(const q of m.queue||[])if(q.figure?.project===i){
        const f=p.figs[q.figure.index];
        if(!f?.unresolved?.length)continue;
        if(q.batch43&&q.text?.includes('分裂幅をゼロ'))q.text=f.observation;
        q.figure.edition?.series?.forEach(update);
      }
      for(const paper of m.papers||[])if(paper.project===i&&paper.finding?.sweep43&&paper.finding.indices?.length){
        const a=paper.finding;
        if(!a.detail?.includes('未分離')&&a.indices.some(j=>p.figs.some(f=>f.data===j&&f.unresolved?.includes(7)))){
          const result=globalThis.MDiscovery?.evidence?.(p,a.indices);
          if(result?.detail?.includes('未分離'))Object.assign(a,{text:result.text,detail:result.detail});
        }
      }
    }
  }
  // The earlier resistance vs strain (%) series is a different experiment.
  // Only relabel calibrated stress sweeps, including their saved paper titles.
  function restoreStress(m){
    const rename=f=>{
      if(!f?.title||!f.sweep43||f.sweepKind!=='piezo')return;
      f.title=f.title.replace('歪みと磁化','一軸応力と磁化')
        .replace('磁化の歪み依存性','磁化の一軸応力依存性')
        .replace('磁化の増加分と歪みの絶対値','磁化の増加分と一軸応力の絶対値')
        .replace('歪みで生じる磁化の温度依存性',summaries.piezo[0]);
    };
    for(const p of m.projects)if(p.key==='piezo'){
      p.data.forEach(rename);p.figs.forEach(rename);
      for(const a of m.papers||[])if(m.projects[a.project]===p)a.figures?.forEach(rename);
    }
  }
  return {temperatures,transition,enabled,capture,raw,batch,chart,phase,coefficient,profile,lineShape,currentPoints,splittingReview,restoreStress,restoreSplitting};
})();

