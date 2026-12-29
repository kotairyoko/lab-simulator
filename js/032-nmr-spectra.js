
// Graduate NMR notebook. New traces are recorded at acquisition time. Only
// the recorded sweeps and fits may supply points to the derived plots.
globalThis.MSpectra=(()=>{
  'use strict';
  const round=(n,places=4)=>Number(n.toFixed(places));
  // A temperature sweep records all temperatures in one experiment. Precision
  // changes the sampling around the anomaly; repeating a delay grid does not.
  const sortedGrid=rows=>[...new Set(rows.filter(v=>v>0).map(v=>round(v,2)))].sort((a,b)=>a-b);
  const currents=Object.freeze([10,4,0,-4,-10]);
  const currentSequence=[-4,0,4,-10,10];
  const defaultCurrent=n=>currentSequence[n%currentSequence.length];
  function material(p){
    if(p.key==='splitting')return 'nematic';
    if(p.material)return p.material;
    if(p.key==='newnmr')return 'd';
    if(p.key==='nmr'&&p.origin!=='b4')return 's';
    return 'af';
  }
  function temperatures(p,fine,{mode,field=0}=p){
    const id=material(p),{tn,scTc}=transitions(p,field);
    if(id==='nematic')return [2,4,6,8];
    if(id==='af')return AnalysisData.afTemperatures(fine,field);
    if(id==='s'){
      if(!scTc)return fine?[.4,.6,.8,1,1.2,1.4,1.6,1.8,2,2.2,2.5,3,3.5,4,5,6]:[.4,.8,1.2,1.6,2,2.5,3,4,5,6];
      // For relaxation stop near 0.18 Tc, before the recovery is too slow.
      // Both precisions sample a peak below Tc and a dip on its warm side.
      if(mode==='t1'){
        const fractions=fine?[.18,.23,.29,.36,.58,.70,.80,.85,.90,.97,1.02,1.22]:[.18,.3,.62,.76,.90,1.04,1.22];
        // Common temperatures allow exact overlays with the normal state.
        return sortedGrid([...fractions.map(u=>scTc*u),1.2,4,...(fine?[4.5,5]:[]),6]);
      }
      // 0.1 T and 0.5 T both lie between 2.5 and 3 K. One actual
      // scan at 2.8 K distinguishes the two brackets at standard precision.
      return sortedGrid([.4,.8,1.2,1.6,2,2.5,2.8,3,4,5,6,...(fine?[.72,.82,.90,.96,1,1.04,1.10,1.18]:[]).map(u=>scTc*u)]);
    }
    // The new material has two transitions. Include the low-temperature
    // region even at standard precision, and a paramagnetic baseline.
    const base=[.1,.3,.5,.7,1,1.5,2,3,4,5,6,8,10];
    if(!fine)return base;
    return sortedGrid([...base,tn-.4,tn-.15,tn,tn+.15,tn+.4,
      ...(scTc?[.8,.95,1,1.08].map(u=>u*scTc):[])]);
  }
  function gridLabel(p,config){
    return config.fine?'転移付近を細かく測る':'温度を変えて測る';
  }
  function transitions(p,field){
    switch(material(p)){
      case 'nematic':return {tn:6,scTc:null};
      case 's':return {tn:null,scTc:AnalysisData.sampleTc(field)};
      case 'd':return {tn:round(4-.2*field),scTc:field>=10?null:round(1-field/10)};
      default:return {tn:round(Math.max(2,6-.4*field)),scTc:null};
    }
  }
  // Use the transitions recorded with this run, including explicit nulls
  // when a field suppresses superconductivity. Older runs may only have H.
  function transitionMarks(p,d,points,seriesIndex,logLog){
    if(!d||d.outside||d.noTransition||d.unknownField||d.sweep43)return [];
    const id=d.material||material(p), field=d.field??d.fieldT;
    if(!['s','d','af'].includes(id))return [];
    const model=Number.isFinite(field)?transitions({material:id},field):{};
    // A missing Tc in a legacy save refers to the former linear field law.
    const fallback=id==='s'&&!d.sharedTc&&Number.isFinite(field)?(field>=2?null:round(3*(1-field/2))):model.scTc;
    const tc=d.scTc!==undefined?d.scTc:id==='s'?d.tc??fallback:model.scTc;
    const tn=d.tn!==undefined?d.tn:d.transitionK??d.tc??model.tn;
    const marks=[];
    if(id!=='af'&&tc>0)marks.push(AnalysisData.transitionMark(points,seriesIndex,round(tc,3),'Tc',logLog));
    if(id!=='s'&&tn>0)marks.push(AnalysisData.transitionMark(points,seriesIndex,tn,'TN',logLog));
    return marks.filter(Boolean);
  }
  function recovery(d,scans){
    return {...d,nmrThermalVersion:5,recoveryScans:scans,points:scans[0].points,
      xlabel:'回復時間 (s)',ylabel:'磁化 M(t) (a.u.)',
      observation:'待ち時間を変えながら、磁化が戻っていく様子を記録した。温度ごとに回復曲線をフィットしよう。'};
  }
  // Phenomenological rates only determine the synthetic recovery traces.
  // The plotted rates are independently fitted from those traces.
  function rateModel({material:id,tn,scTc},t){
    if(id==='nematic')return .45*t+4*Math.exp(-(((t-tn)/1.25)**2));
    if(id==='af')return 6.5*(t>=tn?.78+.22*Math.exp(-(((t-tn)/1.7)**2)):.05+.95*(t/tn)**5);
    const u=scTc?t/scTc:Infinity;
    if(id==='s'){
      if(u>=1)return 1.2*t;
      // Match the normal-state rate at Tc. Below it, a finite coherence
      // enhancement gives way to exponential suppression without a floor.
      const activated=Math.exp(-1.76*(1/u-1));
      const coherence=1.55*Math.exp(-(((u-.90)/.09)**2))*(1-u**24);
      return 1.2*scTc*(activated+coherence);
    }
    const af=1+2*Math.exp(-(((t-tn)/.55)**2));
    return .85*t*af*(u>=1?1:u*u);
  }
  // Draw only while acquiring. The stored samples remain the source of
  // every fit and plot, and collecting noise never advances the game RNG.
  function acquisitionNoise(p,w){
    let seed=Math.imul((p.data?.length||0)+1,0x9e3779b1)^Math.imul(w||0,0x85ebca6b);
    return ()=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/2147483648-1;
    };
  }
  function sampling(p,{mode,fine,refineGrid}){
    if(mode==='t1'){
      const delays=AnalysisData.recoveryGrid(15,refineGrid);
      return {delays,count:delays.length};
    }
    const steps=material(p)==='nematic'?(refineGrid?240:fine?160:96):(refineGrid?160:fine?96:64);
    return {count:steps+1};
  }
  function capture(p,settings,w){
    const noise=acquisitionNoise(p,w);
    const {field,mode,fine,refineGrid}=settings;
    const currentMA=p.key==='current'?(settings.currentMA??defaultCurrent(p.data.length)):undefined;
    const id=material(p),{tn,scTc}=transitions(p,field);
    const d={...settings,w,prep:p.prep,currentMA,material:id,nmrThermalVersion:5,tn,scTc,tc:tn??scTc};
    if(id==='s')d.sharedTc=true;
    if(id==='s'&&!scTc)d.noTransition=true;
    const grid=temperatures(d,fine);
    d.title=(mode==='t1'?'磁化回復曲線':'NMRスペクトル')+'・'+condition(d)+(refineGrid?'（精密・追加点あり）':fine?'（精密）':'');
    const {delays,count}=sampling(p,settings);
    if(mode==='t1'){
      return recovery(d,grid.map(temperatureK=>{
        const m=.9+.5/(1+temperatureK),rate=rateModel(d,temperatureK);
        const points=delays.map(delay=>{
          const x=round(delay/rate,7);
          return [x,round(m*(-Math.expm1(-x*rate))+.0006*noise(),6)];
        });
        return {temperatureK,points};
      }));
    }
    d.xlabel='周波数 (MHz)';d.ylabel='信号強度 (a.u.)';
    // The current-induced displacement is odd in I, 8 kHz/mA for both peaks.
    const ref=d.referenceMHz=round(5.84*field,5),center=ref*1.003+(currentMA||0)*.008;
    const nematic=id==='nematic';
    // The two domains differ in Knight shift, not by a fixed internal
    // field. A small residual anisotropy at onset is only resolved when
    // the separation in MHz exceeds the field-independent linewidth.
    // Use a narrower frequency sweep at weak fields. At 0.1 T, a shift
    // of 0.2% is only 1.17 kHz; a single fixed MHz step would skip it.
    const scale=id==='s'?Math.min(1,ref/16):id==='d'?Math.min(1,ref/22):1;
    const half=nematic?ref*.0033:.12*scale;
    const steps=count-1;
    const span=nematic?.04+ref*.003:id==='s'?.12*scale+ref*.002:.38*scale;
    // In pre-43 notebooks a single current sweep was stored as separate
    // records. Match the translated peak shapes of the archived currents,
    // varying only their background, so a resumed sweep stays calibrated.
    d.temperatureScans=grid.map((temperatureK,i)=>{
      const baseline=currentMA==null?0:noise()*.0002;
      const t=temperatureK;
      const gap=tn?half*Math.sqrt(Math.max(0,1-t/tn)):0;
      const delta=nematic&&t<=tn?Math.hypot(gap,ref*.00024):gap;
      const sc=scTc&&t<scTc?1-(t/scTc)**2:0;
      const peak=center+ref*((id==='af' ? .00042*(t-grid[0])/grid.at(-1) : 0)-.002*sc);
      const intrinsic=nematic?.0064:scale*((id==='s'?.019:.027)+.009*delta/half);
      // Model an additional Gaussian field distribution below Tc. Broaden
      // each resonance before sampling, independently of magnetic splitting.
      const width=sc?Math.hypot(intrinsic,.025*sc*scale):intrinsic;
      const points=Array.from({length:steps+1},(_,j)=>{
        const x=round(center+span*(2*j/steps-1),6);
        const line=u=>Math.exp(-(((x-peak+u)/width)**2));
        const scatter=baseline+(currentMA==null?noise():Math.sin(4.1*j+i))*(fine?.0008:.002);
        return [x,round(.06+(tn?line(-delta)+.85*line(delta):line(0))+scatter,6)];
      });
      return {temperatureK,points};
    });
    d.points=d.temperatureScans[0].points;
    d.observation=nematic?'8 Kでは一本だった線が、4 Kでは二本に分かれた。6 Kの線も、弱い磁場と強い磁場で比べてみよう。':
      p.key==='current'?'電流を反転すると、ピークは逆向きに動くかな。まず無通電のときの位置を基準にしよう。':
      d.noTransition?'低温まで一本の共鳴線がほぼ同じ位置に見える。':
      id==='s'?'共鳴線は一本のままだ。温度ごとのピーク位置を拾って、ナイトシフトを比べてみよう。':
      id==='d'?'二本の間隔だけでなく、中心の位置にも注目してみよう。もっとも低温のところはどうだろう。':
      '低温で共鳴線が二本に分かれた。磁場を変えると、この二本の間隔はどう変わるだろう。';
    return d;
  }
  const kindNames={knight:'ナイトシフトの温度依存性',linewidth:'スペクトル線幅の温度依存性',
    splitT:'分裂幅の温度依存性',splitH:'分裂幅の磁場依存性',currentShift:'中心周波数の電流依存性',t1t:'1/(T₁T)の温度依存性',
    slope:'スペクトルの微分',t1fit:'磁化回復のフィット',t1rate:'1/T₁の温度依存性'};
  const labels={knight:'ナイトシフトを求める',linewidth:'線幅を求める',slope:'スペクトルを微分する',
    splitT:'分裂幅を温度に対して描く',t1t:'緩和率を温度で割る　1/(T₁T)',
    t1fit:'回復曲線をフィットする',t1rate:'緩和率を温度に対して描く'};
  const condition=d=>d.field+' T'+(d.currentMA!=null?'・'+(d.currentMA>0?'+':'')+d.currentMA+' mA':'');
  function rawOf(s,p,i,includePending=false){
    const d=p.data[i];
    if(!d||(!d.analyzed&&!includePending)||d.outside||d.unknownField||!(d.field>0)||!['spectrum','t1'].includes(d.mode))return;
    if(d.w===0&&p.origin==='b4'){
      const raw=s.research?.raw?.[i];
      if(raw&&(d.rawId==null||raw.id===d.rawId)&&AnalysisData.measurementType(raw)===d.mode)return raw;
      return;
    }
    const lines=d.mode==='t1'?d.recoveryScans:d.temperatureScans||d.originalSeries;
    return {nmrMode:d.mode,label:d.title,conditionLabel:condition(d),fine:d.fine,points:d.points,
      referenceMHz:d.referenceMHz,temperatureScans:lines,nmrThermalVersion:d.nmrThermalVersion};
  }
  // Cache peak extraction for immutable scans, since rebuilding the command
  // menu should not fit every notebook entry on each redraw.
  const measuredLines=new WeakMap();
  function spectralRows(raw){
    return AnalysisData.scans(raw).map(({temperatureK,points})=>{
      if(!measuredLines.has(points))measuredLines.set(points,AnalysisData.spectrumPeaks(points));
      const peaks=measuredLines.get(points);
      if(!peaks.length)return;
      const lo=peaks[0].x,hi=peaks.at(-1).x;
      return {temperatureK,center:(lo+hi)/2,split:peaks.length===2?hi-lo:null};
    }).filter(Boolean).sort((a,b)=>a.temperatureK-b.temperatureK);
  }
  function measuredRates(p,d,i,raw){
    const key='t1rate:'+(d.w===0?raw.id:i+1);
    const rate=p.figs.find(f=>f.key===key);
    return rate?.points||rate?.originalSeries?.[0]?.points||(d.w!==0&&d.xlabel==='温度 (K)'?d.points:null);
  }
  function methods(s,p){
    const list=[];
    for(let i=p.data.length-1;i>=0;i--){
      const d=p.data[i],raw=rawOf(s,p,i);
      if(!raw)continue;
      const options=[];
      const offer=k=>{
        if(!p.figs.some(f=>f.derived===k&&f.data===i || d.w===0&&f.key===k+':'+raw.id))options.push(k);
      };
      const scans=AnalysisData.scans(raw);
      if(d.mode==='spectrum'){
        if(!AnalysisData.derivedReason(raw))offer('knight');
        if(scans.length>=2)offer('linewidth');
        if(spectralRows(raw).filter(r=>r.split>0).length>=2)offer('splitT');
        if((scans.length||d.points?.length>=4)&&!(i===0&&p.archiveChecked))offer('slope');
      }else{
        const rates=measuredRates(p,d,i,raw);
        if(rates?.length>=2)offer('t1t');
        if(scans.length<2){
          if(options.length)list.push({i,d,raw,options,rates});
          continue;
        }
        const fit=p.figs.find(f=>f.data===i&&f.derived==='t1fit');
        if(d.w===0||fit) {
          if(d.w===0||d.nmrThermalVersion>=4||!p.figs.some(f=>f.data===i&&!f.derived&&f.xlabel==='温度 (K)'))offer('t1rate');
        }else if(d.xlabel==='温度 (K)')offer('t1fit'); // legacy rate-only notebook
        if(options.length)list.push({i,d,raw,options,fit,rates});
        continue;
      }
      if(options.length)list.push({i,d,raw,options});
    }
    return list;
  }
  // Keep primary analyses reachable after deriving 1/T₁. Also offer its
  // normalization directly until the player selects a specific acquisition.
  const chosen=(p,options)=>options.find(row=>row.i===p.nmrSource)||
    options.find(row=>row.options.some(k=>k!=='t1t'))||options[0];
  const normSource=(p,options)=>options.find(row=>row.i===p.nmrSource)||
    options.find(row=>row.options.includes('t1t'));
  const tag=({d,i})=>(d.overseas?'海外共同実験・':'')+'測定'+(i+1)+'・'+condition(d)+(d.fine?'（精密）':'');
  function pick(s,p,page){
    const list=methods(s,p);
    const selected=chosen(p,list);
    const opts=list.slice(5*page,5*page+5).map(row=>({id:'sci:nmrPick:'+row.i,label:tag(row)+'・'+(row.d.mode==='spectrum'?'スペクトル':'緩和'),
      desc:(row===selected?'選択中　':'')+row.options.map(k=>labels[k]).join('、')}));
    if(page)opts.push({id:'sci:nmrPage:'+(page-1),label:'前の5件'});
    if(5*page+5<list.length)opts.push({id:'sci:nmrPage:'+(page+1),label:'次の5件'});
    opts.push({id:'sci:stay',label:'そのままにする'});
    MX.ask(s,'me','どの測定から新しい図を作ろう？　元データを選んだら、解析方法を決めよう。',opts);
  }
  function initialFit(d,i){
    return build({d,i,raw:{nmrMode:'t1',id:d.rawId,points:d.points,temperatureScans:d.recoveryScans,label:d.title}},'t1fit');
  }
  function rateFromFit(d,i,fit){
    if(!fit||fit.derived!=='t1fit'||fit.data!==i)return;
    return build({d,i,fit,raw:{nmrMode:'t1',points:d.points,conditionLabel:condition(d),temperatureScans:d.recoveryScans,label:d.title}},'t1rate');
  }
  // A coherence peak is a local maximum above the warm 1/T₁ ∝ T
  // baseline. Its height need not exceed the warmest measured rate.
  function coherencePeak(points,normalized=false){
    if(points.length<4)return;
    const [warm,rate]=points.at(-1);
    return points.find(([t,r],i)=>i>0&&i<points.length-1&&r>points[i-1][1]&&
      r>points[i+1][1]&&(normalized?r>1.25*rate:r/t>1.25*rate/warm));
  }
  function relaxationNote(points){
    const peak=coherencePeak(points);
    if(!peak)return points[0][0]>=1.5?'高精度でもっと低温まで測ってみよう。':'';
    const prefix=peak[0]+' Kで1/T₁がいったん増えた。コヒーレンスピークかな？';
    // Only describe activation if the measured low-temperature rates
    // actually give a consistent slope in ln(1/T₁) versus 1/T.
    const tail=points.slice(0,4);
    if(tail.at(-1)[0]<peak[0]&&tail.at(-1)[1]>10*tail[0][1]){
      const slopes=tail.slice(1).map(([t,r],i)=>Math.log(r/tail[i][1])/(1/tail[i][0]-1/t));
      if(Math.min(...slopes)>.9*Math.max(...slopes))return prefix+'　さらに冷やすと、1/T₁が指数関数的に小さくなった。';
    }
    return prefix+'　もっと低温での変化も見てみたい。';
  }
  function build({i,d,raw,fit,rates},kind){
    let graph;
    if(kind==='t1t'){
      // Pass the same measured rate trace to the undergraduate analysis.
      const id=d.w===0?raw.id:i+1;
      graph=AnalysisData.temperatureFigure({...raw,id},kind,{key:'t1rate:'+id,series:[{points:rates}]});
    }else if(kind==='slope'){
      const series=AnalysisData.rawSeries(raw).map(line=>({...line,points:AnalysisData.slopePoints(line.points)}))
        .filter(line=>line.points.length);
      graph={series,xLabel:'周波数 (MHz)',yLabel:'dI/df (a.u./MHz)',
        observation:(series.length>1?'温度ごとに':'')+'信号を周波数で微分した。符号の変わるところを、元のピークの位置と見比べよう。'};
    }else if(kind==='t1fit'){
      // Keep a legible selection for dense acquisitions, including both ends.
      const scans=raw.temperatureScans||[];
      const subset=d.nmrThermalVersion>=5||raw.nmrThermalVersion>=5||scans.length<=17?scans:Array.from({length:11},(_,j)=>scans[Math.round(j*(scans.length-1)/10)]);
      graph=AnalysisData.recoveryFigure({...raw,temperatureScans:subset});
      if(graph&&subset.length<scans.length)graph.observation+='温度を変えて測った'+scans.length+'本のうち、代表的な11本を図に載せた。';
    }else if(kind==='t1rate'){
      const single=fit?{recoveryFitVersion:1,recoveryFits:fit.originalSeries.map(line=>({temperatureK:line.temperatureK,...line.fit}))}:
        d.w===0?AnalysisData.recoveryFigure(raw):null;
      graph=AnalysisData.temperatureFigure(raw,kind,single);
      if(graph&&d.material==='s'){
        const note=relaxationNote(graph.series[0].points);
        if(note)graph.observation=note;
      }
      if(graph&&d.material==='d'&&!d.fine&&graph.series[0].points[0][0]>=1.5)graph.observation+='最低温度は1.5 Kだ。高精度でもっと低温まで追ってみよう。';
    }else graph=AnalysisData.temperatureFigure(raw,kind);
    if(!graph?.series?.length)return;
    if(d.material==='s'&&kind==='linewidth'){
      const widths=graph.series[0].points,cold=widths[0],warm=widths.at(-1);
      const describe=([t,w])=>t+' Kで'+(w*1000).toFixed(1)+' kHz';
      const trend=cold[1]>warm[1]*1.08?'冷やすと、一本のまま幅が広がってる！':d.noTransition?'冷やしても幅はほとんど変わらない。':
        'もっと低温まで測ったら、幅はどうなるだろう。';
      graph={...graph,observation:'ピークの高さの半分で左右の周波数を読んだ。半値全幅は'+describe(warm)+'、'+describe(cold)+'。'+trend};
    }
    if(d.material==='nematic'&&kind==='knight'){
      graph.observation+=' [100]と[010]の磁化率に差が出るネマティック転移なら、同じ温度で二本の間隔を基準周波数で割ると、磁場を変えても重なるはずだ。';
    }
    return {derived:kind,mode:d.mode,data:i,title:kindNames[kind]+'・'+tag({i,d}),
      key:kind+':'+(d.w===0?raw.id:i+1),points:graph.series[0].points,originalSeries:graph.series,
      xlabel:graph.xLabel,ylabel:graph.yLabel,observation:graph.observation};
  }
  // The first two panels come from the same measured traces. Compute the
  // optional third panel from the fit or spectrum, not the model parameters.
  // This routine is side-effect free so one attempt gets one success roll.
  function batch(s,p,d,i=p.data.indexOf(d)){
    const raw=rawOf(s,p,i,true);
    if(!raw||!['spectrum','t1'].includes(d.mode))return [];
    const ctx={i,d,raw}, learned=k=>globalThis.LabIdeas?.has(s,k);
    if(d.mode==='t1'){
      // An early graduate save can contain only the rate vs temperature.
      // Keep that plot; without timed scans there is no fit to reconstruct.
      if(!raw.temperatureScans?.length&&d.xlabel==='温度 (K)'){
        const base={data:i,mode:'t1',title:d.title,points:d.points,xlabel:d.xlabel,ylabel:d.ylabel,observation:d.observation};
        return [base,learned('t1t')&&build({...ctx,rates:d.points},'t1t')].filter(Boolean);
      }
      const fit=build(ctx,'t1fit');
      if(!fit)return [];
      const rate=build({...ctx,fit},'t1rate');
      if(!rate)return [fit];
      const norm=learned('t1t')&&build({...ctx,rates:rate.points},'t1t');
      return [fit,rate,norm].filter(Boolean);
    }
    const spectrum={data:i,mode:'spectrum',title:'NMRスペクトル・'+tag(ctx),points:d.points,
      xlabel:d.xlabel,ylabel:d.ylabel,observation:d.observation};
    if(d.originalSeries?.length)spectrum.originalSeries=d.originalSeries;
    return [spectrum,build(ctx,'knight'),learned('linewidth')&&build(ctx,'linewidth')].filter(Boolean);
  }
  const estimates=new WeakMap();
  // Infer the boundaries solely from recorded peaks and fitted rates. A
  // superconducting onset is bracketed, never extrapolated below the bath.
  function scRange(points,spectrum,raw,id){
    const rows=points.map(scan=>{
      if(!spectrum)return [scan[0],scan[1]/scan[0]];
      const peaks=AnalysisData.spectrumPeaks(scan.points);
      if(!peaks.length)return null;
      return [scan.temperatureK,peaks.reduce((a,b)=>a+b.x,0)/peaks.length/raw.referenceMHz];
    }).filter(Boolean).sort((a,b)=>a[0]-b[0]);
    if(rows.length<4)return;
    const base=rows.slice(-3).reduce((a,b)=>a+b[1],0)/3;
    const signal=v=>spectrum?base-v>.00008:v<base*.96||(id==='s'&&v>base*1.04);
    if(!signal(rows[0][1])){
      // A normal trace taken to low T is useful evidence, but its lowest
      // temperature is an upper bound, not a measured transition. Do not
      // infer such a bound from a truncated, sparse or failed sweep.
      const cold=rows.slice(0,3);
      const resolution=spectrum?.00008:.04*base;
      return cold[0][0]<=.5&&cold.every(([,v])=>Math.abs(v-base)<resolution)?
        {limitK:cold[0][0]}:undefined;
    }
    const j=rows.findIndex(([,v])=>!signal(v));
    if(j<1||j===rows.length-1)return;
    const lo=rows[j-1][0],hi=rows[j][0];
    return {temperatureK:round((lo+hi)/2),temperatureRange:[lo,hi]};
  }
  function rateBoundary(points,id,fine){
    if(id==='s')return scRange(points,false,null,id);
    if(id==='nematic'){
      // Require a resolved maximum with observations on both sides.
      const j=points.reduce((best,[,r],i)=>r>points[best][1]?i:best,0);
      if(j<1||j>=points.length-1||points[j][1]<=1.1*Math.max(points[j-1][1],points[j+1][1]))return;
      return {temperatureK:points[j][0],temperatureRange:[points[j-1][0],points[j+1][0]]};
    }
    if(id==='af')return AnalysisData.measuredTransition({series:[{points}]},'t1rate',{nmrThermalVersion:4,fine});
    // In the two-stage sample use the peak of 1/T1T for the magnetic anomaly.
    const ys=points.map(([t,r])=>r/t);
    const j=ys.indexOf(Math.max(...ys));
    if(j<1||j>=points.length-1||ys[j]<1.35*ys.at(-1))return;
    const lo=points[j-1][0],hi=points[j+1][0];
    return {temperatureK:points[j][0],temperatureRange:[lo,hi]};
  }
  function transition(p,i,raw,branch){
    const d=p.data[i],spectrum=d.mode==='spectrum',method=spectrum?'spectrum':'t1rate';
    const points=spectrum?raw.temperatureScans:measuredRates(p,d,i,raw);
    if(!points?.length)return;
    const id=d.material||'af';
    let result;
    if(branch==='sc'){
      result=scRange(points,spectrum,raw,id);
    }else if(spectrum){
      // Even a standard nematic sweep resolves the low-temperature
      // doublets well enough to extrapolate the squared splitting.
      if(!estimates.has(points)){
        const graph={series:AnalysisData.rawSeries(raw)};
        if(id==='nematic'){
          const onset=AnalysisData.spectrumTransition(graph);
          estimates.set(points,Number.isFinite(onset)?{temperatureK:round(onset,1)}:null);
        }else estimates.set(points,AnalysisData.measuredTransition(graph,method,raw));
      }
      result=estimates.get(points);
    }else result=rateBoundary(points,id,d.fine);
    return result&&{...result,fieldT:d.field,method,branch,fine:!!d.fine,source:i,week:d.w};
  }
  // The two onsets share a field axis, but not necessarily the most precise
  // source. Keep both measured estimates and distinguish a bound from a Tc.
  const phaseYLabel=limits=>limits?.length?'温度 (K)':'転移温度 (K)';
  function jointPhase(key,prefix,sources){
    const fields=[...new Set(sources.map(v=>v.fieldT))].sort((a,b)=>a-b);
    const points=branch=>sources.filter(v=>v.branch===branch&&v.limitK==null).map(v=>[v.fieldT,v.temperatureK]);
    const limits=sources.filter(v=>v.branch==='sc'&&v.limitK!=null).map(v=>[v.fieldT,v.limitK]);
    const originalSeries=[
      {branch:'af',label:'TN（反強磁性）',points:points('af')},
      {branch:'sc',label:'Tc（超伝導）',points:points('sc')},
      {branch:'limit',label:'Tc 未検出（測定下限）',points:limits}
    ].filter(v=>v.points.length);
    if(fields.length<3||!originalSeries.some(v=>v.branch!=='limit'))return;
    const describe=v=>{
      if(v.limitK!=null)return v.limitK+' Kまで超伝導転移は見えず、測定下限を表示';
      const sc=v.branch==='sc',spectrum=v.method==='spectrum';
      const marker=sc?(spectrum?'共鳴位置の変化':'1/(T₁T)の変化'):(spectrum?'共鳴線の分裂':'1/(T₁T)のピーク');
      return (sc?'Tc':'TN')+' '+(v.temperatureRange?.join('〜')||round(v.temperatureK,2))+' K（'+marker+'）';
    };
    const observation=fields.map(h=>h+' Tでは'+sources.filter(v=>v.fieldT===h).map(describe).join('、')+'。').join('');
    return {key,phase:true,conditionCount:fields.length,phaseSources:sources,originalSeries,
      title:prefix+'反強磁性と超伝導の磁場–温度相図',xlabel:'磁場 (T)',ylabel:phaseYLabel(limits),
      points:originalSeries[0].points,limits,measured:Math.max(...sources.map(v=>v.week)),observation};
  }

  // Older notebooks have one figure per branch. Merge only measured rows from
  // the same material and sample. Submitted papers and slide editions are frozen.
  function restoreJointPhases(m){
    for(const [pi,p] of (m.projects||[]).entries()){
      if(p.kind!=='nmr'||!p.figs?.length)continue;
      for(const f of p.figs)if(f.phaseSources&&f.limits?.length&&f.ylabel==='転移温度 (K)')f.ylabel=phaseYLabel(f.limits);
      if(material(p)!=='d')continue;
      const redirects=new Map();
      for(const af of p.figs){
        if(!af.phase||!/^phase:[AB]$/.test(af.key))continue;
        const sc=p.figs.find(f=>f.phase&&f.key===af.key+'|sc');
        if(!sc||!af.phaseSources?.length||!sc.phaseSources?.length)continue;
        const rows=[...af.phaseSources,...sc.phaseSources].sort((a,b)=>a.fieldT-b.fieldT);
        if(rows.some(v=>p.data[v.source]?.material!=='d')||
           !af.phaseSources.every(v=>v.branch==='af')||!sc.phaseSources.every(v=>v.branch==='sc'))continue;
        const key=af.key+'|afsc';
        if(p.figs.some(f=>f.key===key))continue;
        const joined=jointPhase(key,af.key==='phase:B'?'試料B・':'',rows);
        if(!joined)continue;
        for(const q of m.queue||[]){
          if(q.figure?.project!==pi)continue;
          const f=p.figs[q.figure.index];
          if(f!==af&&f!==sc)continue;
          if(q.text===f.observation)q.text=joined.observation;
          if(q.title===f.title)q.title=joined.title;
        }
        if(sc.lv>af.lv){
          af.lv=sc.lv;
          af.levelReason=sc.levelReason;
          if(sc.outcome)af.outcome=sc.outcome;
        }
        for(const flag of ['ai','book','refined'])if(sc[flag])af[flag]=true;
        if(sc.edits)af.edits=Math.max(af.edits||0,sc.edits);
        Object.assign(af,joined);
        p.phaseCount=joined.conditionCount;
        redirects.set(sc,af);
      }
      if(redirects.size)MThermal.remapFigures(m,p,pi,redirects);
    }
  }

  function phaseOptions(s,p,byCurrent=false){
    if(byCurrent&&p.key!=='current')return [];
    const groups=new Map(),sequel=p.key==='continue';
    const rank=v=>4*Number(!v.temperatureRange)+2*Number(!!v.fine)+Number(v.method==='spectrum');
    const better=(a,b)=>{
      if(a.limitK!=null||b.limitK!=null){
        if(a.limitK==null)return true;
        if(b.limitK==null)return false;
        return a.limitK<b.limitK||a.limitK===b.limitK&&a.fine&&!b.fine;
      }
      if(a.temperatureRange&&b.temperatureRange){
        const width=v=>round(v.temperatureRange[1]-v.temperatureRange[0]);
        if(width(a)!==width(b))return width(a)<width(b);
      }
      return rank(a)>rank(b);
    };
    for(const q of sequel?[s.m.projects[0],p]:[p]){
      q.data.forEach((d,i)=>{
        if(q!==p&&d.w!==0)return;
        const raw=rawOf(s,q,i);
        if(!raw)return;
        const current=d.currentMA;
        if(p.key==='current'&&!Number.isFinite(current))return;
        // Legacy records retain the model and peaks that were actually saved.
        const id=d.material||'af';
        for(const branch of id==='d'?['af','sc']:id==='s'?['sc']:id==='nematic'?['nematic']:['af']){
          const point=transition(q,i,raw,branch);
          if(!point)continue;
          const sample=raw.sample||d.sample||'A';
          // Across currents never compare different fields or different
          // probes. Keep the actual field attached to each recorded point.
          const joint=id==='d'&&!byCurrent;
          const key=byCurrent?'phase:current|field='+d.field+'|'+d.mode:
            'phase:'+sample+(current!=null?'|current='+current:'')+(joint?'|afsc':branch==='sc'?'|sc':branch==='nematic'?'|nematic':'');
          if(!groups.has(key))groups.set(key,{key,current,sample,branch,id,rows:new Map()});
          if(byCurrent)point.currentMA=current;
          const x=byCurrent?current:joint?branch+':'+d.field:d.field;
          const {rows}=groups.get(key),prior=rows.get(x);
          if(!prior||better(point,prior))rows.set(x,point);
        }
      });
    }
    const list=[];
    for(const {key,rows,current,sample,branch,id} of groups.values()){
      const axis=v=>byCurrent?v.currentMA:v.fieldT;
      const sources=[...rows.values()].sort((a,b)=>axis(a)-axis(b));
      if(sources.length<3||sequel&&!sources.some(v=>v.week>0))continue;
      const prior=p.figs.find(f=>f.key===key);
      const prefix=byCurrent?sources[0].fieldT+' T・'+(sources[0].method==='spectrum'?'スペクトル':'緩和率')+'・':
        current!=null?current+' mA・':sample!=='A'?'試料'+sample+'・':'';
      if(id==='d'&&!byCurrent){
        const previous=prior?.phaseSources||[];
        const match=v=>rows.get(v.branch+':'+v.fieldT);
        if(previous.some(v=>!match(v)))continue;
        const refined=previous.some(v=>better(match(v),v));
        if(prior&&!refined&&previous.length===sources.length)continue;
        const f=jointPhase(key,prefix,sources);
        if(f)list.push({...f,refined:!!(refined||prior?.refined)});
        continue;
      }
      const points=sources.filter(v=>v.limitK==null).map(v=>[axis(v),v.temperatureK]);
      if(!points.length)continue;
      const limits=sources.filter(v=>v.limitK!=null).map(v=>[axis(v),v.limitK]);
      if(prior&&[...prior.points,...(prior.limits||[])].some(([field])=>!rows.has(field)))continue;
      const refined=prior?.phaseSources?.some(v=>rows.has(axis(v))&&better(rows.get(axis(v)),v))||
        (!prior?.phaseSources&&prior?.points.some(([field,t])=>rows.get(field)?.fine&&rows.get(field).temperatureK!==t));
      if(prior&&prior.points.length===points.length&&(prior.limits?.length||0)===limits.length&&!refined)continue;
      const marker=v=>branch==='sc'?(v.method==='spectrum'?'共鳴位置の変化':'1/(T₁T)の変化'):
        v.method==='spectrum'?(id==='nematic'?'分裂幅の二乗を外挿':'共鳴線の分裂'):id==='nematic'?'1/T₁のピーク':id==='d'?'1/(T₁T)のピーク':'緩和率の低下';
      const note=sources.map(v=>axis(v)+(byCurrent?' mAでは':' Tでは')+(v.limitK!=null?
        v.limitK+' Kまで超伝導転移は見えず、測定下限を表示':
        (v.temperatureRange?.join('〜')||round(v.temperatureK,2))+' K（' +marker(v)+'）')).join('、')+'。';
      const name=branch==='sc'?'超伝導転移の候補':id==='d'?'反強磁性転移':id==='nematic'?'ネマティック転移の候補':'NMR';
      list.push({key,phase:true,phaseSources:sources,refined:!!(refined||prior?.refined),
        ...(limits.length?{limits,originalSeries:[{label:'超伝導転移',points},{label:'転移なし（測定下限）',points:limits}]}:{}),
        ...(byCurrent?{dataIndices:sources.map(v=>v.source)}:{}),
        title:prefix+(byCurrent?'電流–温度相図':name+'の磁場–温度相図'),points,
        xlabel:byCurrent?'電流 (mA)':'磁場 (T)',ylabel:phaseYLabel(limits),measured:Math.max(...sources.map(v=>v.week)),observation:note});
    }
    return list;
  }
  function sweepNote(byCurrent,series,p,scans){
    const {temperatureK,points}=series;
    if(byCurrent){
      // Estimate the slope of the measured centers. Do not read the
      // simulator's coefficient or assume every current was measured.
      const note='磁場と温度をそろえて、共鳴線の中心周波数を電流に対して描いた。';
      const [x0,f0]=points[0],[xn,fn]=points.at(-1),slope=(fn-f0)/(xn-x0);
      if(Math.abs(slope)>.0001&&points.every(([x,f])=>Math.abs(f-f0-slope*(x-x0))<.0005))
        return note+'ほぼ直線だ！　傾きはおよそ'+round(slope*1000,2)+' kHz/mA。発熱の影響も確かめたい。';
      return note+'電流を反転したときに、位置がどう変わるか見てみよう。';
    }
    const note='同じ温度で二本を見分けられた磁場を三つ以上そろえて、ピークの間隔を比べた。';
    const dk=points.map(([h,df])=>100*df/p.data[scans.get(temperatureK).get(h).i].referenceMHz);
    if(Math.max(...dk)-Math.min(...dk)<.005&&Math.min(...dk)>0)
      return note+temperatureK+' Kで基準周波数で割ると、どの磁場でもナイトシフトの差は約'+round(dk[0],2)+'％だ。';
    return note;
  }
  // Group only analysed spectra recorded in this project. Neither a
  // duplicate field nor an unresolved peak counts as a splitting.
  function sweepOptions(s,p,byCurrent){
    if(byCurrent&&p.key!=='current')return [];
    const kind=byCurrent?'currentShift':'splitH',groups=new Map(),list=[];
    p.data.forEach((d,i)=>{
      if(d.mode!=='spectrum'||p.key==='current'&&!Number.isFinite(d.currentMA))return;
      const raw=rawOf(s,p,i);
      if(!raw)return;
      const fixed=byCurrent?d.field:d.currentMA,axis=byCurrent?d.currentMA:d.field;
      const key=[kind,d.material||'af',raw.sample||'A',fixed].join('|');
      if(!groups.has(key))groups.set(key,{fixed,nematic:d.material==='nematic',scans:new Map()});
      const {scans}=groups.get(key);
      for(const {temperatureK,split,center} of spectralRows(raw)){
        if(!byCurrent&&!split)continue;
        if(!scans.has(temperatureK))scans.set(temperatureK,new Map());
        const rows=scans.get(temperatureK),prev=rows.get(axis);
        if(!prev||d.fine&&!p.data[prev.i].fine)rows.set(axis,{i,y:byCurrent?center:split});
      }
    });
    for(const [key,{fixed,nematic,scans}] of groups){
      const temps=[...scans.keys()].filter(t=>scans.get(t).size>=3).sort((a,b)=>a-b);
      if(!temps.length)continue;
      // A full field comparison is still required to make the figure.
      // At the nematic onset only the high-field doublet is resolved.
      const partialOnset=nematic&&!byCurrent&&scans.get(6)?.size===2;
      if(partialOnset)temps.push(6);
      const used=new Set(),originalSeries=[];
      // Current sweeps translate together. Plot the coldest scan with
      // maximum coverage instead of stacking nearly identical traces.
      if(byCurrent)temps.sort((a,b)=>scans.get(b).size-scans.get(a).size||a-b);
      for(const temperatureK of byCurrent?temps.slice(0,1):temps){
        const points=[...scans.get(temperatureK)].sort(([a],[b])=>a-b).map(([x,{i,y}])=>{
          used.add(i);
          return [x,y];
        });
        originalSeries.push({label:temperatureK+' K',temperatureK,points});
      }
      const dataIndices=[...used].sort((a,b)=>a-b);
      const existing=p.figs.find(f=>f.key===key||(!byCurrent&&f.key?.startsWith('splitH:')&&
        f.dataIndices?.every(i=>p.data[i]?.w===0&&used.has(i))));
      if(existing&&existing.dataIndices?.length===dataIndices.length&&existing.dataIndices.every(i=>used.has(i)))continue;
      const tag=byCurrent?'・'+fixed+' T・'+temps[0]+' K':fixed==null?'':'・'+fixed+' mA';
      const observation=sweepNote(byCurrent,originalSeries[0],p,scans)+
        (partialOnset?' 6 Kでは高磁場の二点だけで分裂が見えた。':'');
      list.push({key:existing?.key||key,derived:kind,mode:'spectrum',title:kindNames[kind]+tag,
        points:originalSeries[0].points,originalSeries,dataIndices,observation,
        measured:Math.max(...dataIndices.map(i=>p.data[i].w)),
        ...(byCurrent?{temp:temps[0],xlabel:'電流 (mA)',ylabel:'中心周波数 (MHz)'}:
          {xlabel:'磁場 (T)',ylabel:'分裂幅 Δf (MHz)'})});
    }
    return list;
  }
  function actions(s,p,ana){
    const list=methods(s,p),row=chosen(p,list);
    if(list.length>1)ana('nmrSource','元データを変更','選択中　'+tag(row),'',true);
    if(row)for(const k of row.options)
      ana('derive:'+k,labels[k],kindNames[k],'',false,{sourceLabel:tag(row),sourceMode:row.d.mode==='spectrum'?'スペクトル':'緩和'});
    const rate=normSource(p,list);
    if(rate&&rate!==row&&rate.options.includes('t1t'))ana('derive:t1t',labels.t1t,tag(rate)+'　'+kindNames.t1t);
    const hasSpectra=p.data.some(d=>d.mode==='spectrum'&&d.analyzed&&!d.outside&&!d.unknownField);
    if(hasSpectra)for(const byCurrent of [false,true]){
      if(byCurrent&&p.key!=='current')continue;
      const f=sweepOptions(s,p,byCurrent)[0];
      if(!f){
        const kind=byCurrent?'currentShift':'splitH';
        if(material(p)!=='s'&&!p.figs.some(g=>g.derived===kind))ana('derive:'+kind,kindNames[kind]+'を作る',
          byCurrent?'電流で共鳴線がどちらに動くか調べる。':'磁場で二本の間隔がどう変わるか調べる。',
          byCurrent?'同じ磁場で電流を3通り以上変えてスペクトルを測り、解析しよう。':
            (p.key==='current'?'電流をそろえて、':'')+'同じ温度で二本のピークが見える磁場を3通り以上そろえよう。');
        continue;
      }
      const old=p.figs.some(g=>g.key===f.key);
      ana('derive:'+f.derived,f.title+(old?'を更新する':'を作る'),
        '測定'+f.dataIndices.map(i=>i+1).join('・')+'。'+(byCurrent?'磁場と温度をそろえ、共鳴線の中心を追う。':'同じ温度で、共鳴線の間隔を比べる。'));
    }
    const currentPhase=phaseOptions(s,p,true)[0];
    if(currentPhase)ana('derive:currentPhase',currentPhase.title+(p.figs.some(f=>f.key===currentPhase.key)?'を更新する':'を作る'),
      '磁場をそろえ、電流を変えた'+currentPhase.points.length+'条件の転移温度を比べる。');
    else if(p.key==='current'&&p.data.some(d=>d.analyzed)&&!p.figs.some(g=>g.key?.startsWith('phase:current|')))
      ana('derive:currentPhase','電流–温度相図を作る','電流で転移温度がどう変わるか調べる。',
        '磁場と測定法をそろえ、電流を3通り以上変えて転移を挟む温度まで測定・解析しよう。');
    const phase=phaseOptions(s,p)[0];
    if(phase){
      const prior=p.figs.find(f=>f.key===phase.key);
      const note=phase.key.endsWith('|afsc')?'反強磁性と超伝導の転移温度を一枚にまとめる。':
        prior?.points.length===phase.points.length?'測定の精度が上がった点を差し替える。':'変化の始まる温度を比べる。';
      ana('derive:phase',phase.title+(prior?'を更新する':'を作る'),(phase.conditionCount??phase.phaseSources.length)+'通りの磁場で、'+note);
    }
    else if(p.data.some(d=>d.analyzed)&&!p.figs.some(f=>(f.phase||f.key?.startsWith('phase:'))&&!f.key?.startsWith('phase:current|')))
      ana('derive:phase','磁場–温度相図を作る',material(p)==='nematic'?'共鳴線の分裂か、緩和率のピークを追う。':material(p)==='s'?'共鳴位置や緩和率が変わる温度を追う。':material(p)==='d'?'反強磁性と超伝導の転移温度を別の記号で一枚にまとめる。':'共鳴線の分裂か、緩和率の低下を追う。','磁場を3通り以上に変えて、転移を挟む温度まで測定・解析しよう。'+(p.key==='current'?'電流はそろえよう。':''));
  }
  function derive(s,p,kind,grade){
    const phase=kind==='phase'||kind==='currentPhase';
    const sweep=kind==='splitH'||kind==='currentShift';
    const row=!phase&&!sweep&&(kind==='t1t'?normSource:chosen)(p,methods(s,p));
    if(!phase&&!sweep&&!row?.options.includes(kind))return;
    const f=phase?phaseOptions(s,p,kind==='currentPhase')[0]:
      sweep?sweepOptions(s,p,kind==='currentShift')[0]:build(row,kind);
    if(!f){
      MX.say(s,'me','この測定からは値を決められなかった。測定範囲と信号の強さを見直そう。','room','記録を見直す');
      return;
    }
    const old=(phase||sweep)&&p.figs.find(g=>g.key===f.key);
    if(phase)MScience.gradePhase(s,p,f,old);
    else{
      const score=sweep?MScience.combinedGrade(f.dataIndices.map(i=>grade(s,p,p.data[i])),1):
        MScience.gradeDetails(s,p,row.d);
      if(!MScience.gradeFigure(s,p,f,MScience.limitGrade(score,15)))return;
      if(old)MScience.updatedPlot(old,f);
    }
    if(old)p.figs[p.figs.indexOf(old)]=f;
    else p.figs.push(f);
    if(kind==='t1rate'){
      const discovery=globalThis.MDiscovery?.compare(p,f);
      if(discovery)f.discovery=discovery;
      p.verified=!!globalThis.MPaper?.nmrEvidence?.(p,p.figs).verified;
    }
    MScience.result(s,p,f);
  }
  // Every completed temperature plot uses the same measurement reference.
  // IDs on overlay lines are one-based, notebook and saved panel indices zero-based.
  function annotateTemperatures(p,graph,indices=[]){
    const {series,xLabel,yLabel}=graph;
    if(p?.kind!=='nmr'||xLabel!=='温度 (K)'||!series?.length||graph.suppressTc||graph.noTransition)return graph;
    const record=(i,j)=>p.data[series[i].sourceId!=null?series[i].sourceId-1:indices[j]];
    if(graph.kind==='knight'||graph.comparisonCategory==='knight'||yLabel==='ナイトシフト K (%)'){
      const annotations=AnalysisData.knightMarks(series,(points,i,j)=>transitionMarks(p,record(i,j),points,i,false));
      return {...graph,annotations};
    }
    const rate=Views.relaxationKind(graph);
    if(!rate)return graph;
    const annotations=series.flatMap(({points},i)=>{
      const d=record(i,i);
      if(!d||d.noTransition||d.outside||!points?.length)return [];
      const marks=transitionMarks(p,d,points,i,rate==='t1rate');
      // The measured coherence peak and the transition are distinct.
      if((d.material||material(p))==='s'){
        const local=coherencePeak(points,rate==='t1t');
        if(local){
          const [x,y]=local;
          marks.push({x,y,seriesIndex:i,label:'ピーク',note:'コヒーレンスピーク '+x+' K'});
        }
      }
      return marks;
    });
    return {...graph,annotations};
  }
  function chart(s,f){
    if(f.derived==='slope'&&(f.mode==='resist'||f.ylabel?.includes('抵抗')))return;
    if(f.phaseSources)return {kind:'phase',name:f.title,xLabel:f.xlabel,yLabel:f.ylabel,pointsOnly:true,
      series:f.originalSeries||[{points:f.points,label:'転移温度'}],temperatureCriterion:'nmr-transition',phaseSources:f.phaseSources};
    if(f.derived){
      const series=f.originalSeries, fit=f.derived==='t1fit';
      const rates=fit&&series?.filter(row=>Number.isFinite(row.temperatureK)&&row.fit?.rate>0)
        .map(row=>[row.temperatureK,row.fit.rate]);
      const peak=rates?.length?coherencePeak(rates):null;
      const graph={kind:f.derived,name:f.title,xLabel:f.xlabel,yLabel:f.ylabel,series,
        pointsOnly:f.derived!=='slope',spectrumSlopes:f.derived==='slope',recoveryFitVersion:fit?1:undefined,
        ...(peak?{focusTemperatures:[peak[0]]}:{})};
      if(f.xlabel!=='温度 (K)')return graph;
      const project=s?.m?.projects?.find(q=>q.figs?.includes(f));
      return annotateTemperatures(project,graph,[f.data]);
    }
    if(f.xlabel==='周波数 (MHz)'&&Number.isInteger(f.data)){
      const project=s.m.projects.find(q=>q.figs.includes(f)),d=project?.data[f.data];
      if(!d||d.sweep43)return;
      const raw=rawOf(s,project,f.data);
      if(!raw?.temperatureScans?.length)return;
      const focusTemperatures=[];
      if(raw.nmrThermalVersion>=5&&raw.temperatureScans.length>5){
        const rows=spectralRows(raw);
        const last=rows.findLast(row=>row.split>0);
        if(last)focusTemperatures.push(last.temperatureK);
        if(['s','d'].includes(d.material)){
          const change=scRange(raw.temperatureScans,true,raw,d.material);
          if(change?.temperatureRange)focusTemperatures.push(change.temperatureRange[0]);
        }
      }
      return {kind:'single',name:f.title,xLabel:f.xlabel,yLabel:f.ylabel,series:AnalysisData.rawSeries(raw),focusTemperatures};
    }
  }
  // Only the built-in D1 scenario contains a pre-recorded M2 notebook.
  // Refresh this template before starting a new game, never a player's save.
  function doctoralPreset(s){
    const p=s.m.projects.find(q=>q.key==='newnmr'&&q.origin==='master');
    if(!p||p.data.some(d=>d.nmrThermalVersion))return s;
    for(const [i,d] of p.data.entries()){
      const f=p.figs.find(g=>g.data===i);
      if(!f)continue;
      const measured=capture(p,{mode:d.mode,field:d.field,fine:!!d.fine},d.w);
      Object.assign(d,measured);
      delete f.discovery;
      if(d.mode==='spectrum'){
        Object.assign(f,{points:d.points,observation:d.observation});
      }else{
        const fit=initialFit(d,i);
        fit.lv=f.lv;
        p.figs.push(fit);
        Object.assign(f,rateFromFit(d,i,fit));
      }
    }
    for(const f of p.figs){
      if(f.derived==='t1fit')continue;
      const finding=MDiscovery.compare(p,f);
      if(finding)f.discovery=finding;
    }
    for(const paper of s.m.papers.filter(t=>t.project===s.m.projects.indexOf(p)&&t.first)){
      for(const panel of paper.figures){
        const f=p.figs.find(g=>g.data===panel.data);
        if(f?.derived==='t1rate')Object.assign(panel,{key:f.key,derived:f.derived,title:f.title});
      }
      paper.finding=MDiscovery.selection(p,paper.figures.map(f=>f.data));
    }
    return s;
  }
  // The two questions use different windows on a single fitted curve.
  // Keep only the figure reference in the queue. Neither answer adds data.
  function predictionPlot(m,{project,index,mode}){
    const p=m.projects[project],f=p?.figs[index],d=p?.data[f?.data];
    if(f?.derived!=='t1rate'||!d?.analyzed||d.outside||d.unknownField||!d.w||
       !['s','d'].includes(d.material)||!f.points?.every(([t,r])=>t>0&&r>0))return;
    const rows=f.points,boundary=scRange(rows,false,null,d.material);
    if(!boundary?.temperatureRange)return;
    const j=rows.findIndex(([t])=>t===boundary.temperatureRange[1]);
    if(j<2||j+1>=rows.length)return;
    if(!mode)return {name:f.title,kind:'t1rate',pointsOnly:true,xLabel:f.xlabel,yLabel:f.ylabel,
      series:[{label:'測定'+(f.data+1),points:rows}],annotations:[]};
    const low=mode==='low',points=low?rows.slice(0,3):rows.slice(Math.max(0,j-4),j+2);
    return {name:(low?'低温側の3点':'超伝導転移の前後')+'　'+d.field+' T',kind:'t1rate',pointsOnly:true,
      xLabel:f.xlabel,yLabel:f.ylabel,series:[{label:'測定'+(f.data+1),points}],annotations:[]};
  }
  function discussPrediction(s,p,f){
    const m=s.m;
    if(m.lab!=='home'||!m.social||m.social.nagiPrediction||!f)return;
    const cfg={project:m.projects.indexOf(p),index:p.figs.indexOf(f)};
    if(!predictionPlot(m,cfg))return;
    const remote=!MSocial.sameUniversity(s,'nagi'),place=remote?'home':'room';
    m.social.nagiPrediction={...cfg,place};
    const intro=MX.say(s,'me',remote?'円から黒板の写真が届いた。式の横に、手描きのグラフがある。':
      '円が黒板の写真を見せに来た。式の横に、手描きのグラフがある。',place,'黒板の隅の予言');
    const q=MX.ask(s,'nagi','この模型だと、転移のすぐ下では山ができずに、低温では1/T₁が温度の3乗で下がるはずなんよ。そっちの図、ちょっと見せてくれる？',[
      {id:'sci:prediction:low',label:'低温の傾きを見る',desc:'両対数で、低温側の3点を見てみよう。'},
      {id:'sci:prediction:peak',label:'転移直下を拡大する',desc:'転移を境に緩和率がいったん増えるか見よう。'}
    ],place,'円の予言を確かめる');
    intro.nagiIntro=true;q.nagiPlot=cfg;
  }
  function answerPrediction(s,mode){
    const ref=s.m.social?.nagiPrediction;
    if(!ref||ref.mode||!['low','peak'].includes(mode))return;
    const plot=predictionPlot(s.m,{...ref,mode});
    if(!plot)return;
    const pts=plot.series[0].points;
    let result,next;
    if(mode==='low'){
      const [t1,y1]=pts[0],[t2,y2]=pts.at(-1);
      const slope=Math.log(y2/y1)/Math.log(t2/t1);
      const matches=Math.abs(slope-3)<.3;
      result=t1+' Kと'+t2+' Kの両端で傾きを見積もると、約'+slope.toFixed(1)+'だ。'+
        (matches?'この範囲なら3乗に近いね。':'3乗の予想とはずいぶん違うね。');
      next=matches?'ほんまや。もう少し上の温度でも、この傾きが続くかな？':
        'そっか。もっと冷やすほど傾きが大きくなるなら、指数関数で下がる模型も試してみようかな。';
    }else{
      const peak=coherencePeak(pts);
      result=peak?peak[0]+' Kに山があるよ。冷やすといったん増えて、そこから下がってる。':
        pts[0][0]+'〜'+pts.at(-1)[0]+' Kを拡大したよ。この間の測定点には、はっきりした山は見えないね。';
      next=peak?'あ、こんなに大きいんや。磁場を変えても、転移のすぐ下に山が出るかな？':
        '予想と合ってるね。でも、小さい山なら点と点の間に隠れるかも。どの温度を細かく測ったら分かるかな？';
    }
    Object.assign(ref,{mode,note:plot.name+'　'+result+'　'+next});
    MSocial.see(s,'nagi');
    const focus=MX.say(s,'me',result,ref.place,'測定点を拡大すると');
    focus.side='黒板の隅の予言';
    focus.nagiPlot={project:ref.project,index:ref.index,mode};
    MX.say(s,'nagi',next,ref.place,'黒板に書き足す問い');
  }
  // Find a small, non-repeating bump on the flank of an actual resonance.
  // Keep only references to the two acquired scans in the event and save.
  function compareWings(p,d){
    if(d.mode!=='spectrum'||!d.temperatureScans?.length||d.sweep43||!d.analyzed)return;
    const i=p.data.indexOf(d);
    const j=p.data.findLastIndex((a,k)=>i!==k&&a.analyzed&&a.mode==='spectrum'&&a.temperatureScans?.length&&
      MScience.conditionKey(a)===MScience.conditionKey(d)&&!!a.fine===!!d.fine&&!!a.refineGrid===!!d.refineGrid);
    if(j<0)return;
    let best;
    for(const scan of d.temperatureScans){
      const a=scan.points,b=p.data[j].temperatureScans.find(v=>v.temperatureK===scan.temperatureK)?.points;
      if(!b||b.length!==a.length||a.some(([x],k)=>x!==b[k][0]))continue;
      const ys=a.map(r=>r[1]),base=Math.min(...ys),height=Math.max(...ys)-base;
      if(!(height>0))continue;
      const reach=Math.ceil(a.length*.065);
      for(let k=3;k<a.length-3;k++){
        // Only discuss the foot of the line, not arbitrarily distant baseline noise.
        if(ys[k]>base+.04*height||Math.max(...ys.slice(Math.max(0,k-reach),k+reach+1))<base+.05*height)continue;
        const prominence=pts=>pts[k][1]-Math.max(pts[k-1][1],pts[k+1][1]);
        const ap=prominence(a),bp=prominence(b);
        if((ap>0)===(bp>0))continue;
        const score=Math.max(ap,bp)/height;
        if(!best||score>best.score)best={score,indices:ap>0?[i,j]:[j,i],t:scan.temperatureK,k,x:a[k][0]};
      }
    }
    return best;
  }
  function discussWing(s,p,d){
    const m=s.m;
    if(m.lab!=='home'||p?.kind!=='nmr'||p.wingDiscussed)return;
    if(d&&!p.wingCandidate)p.wingCandidate=compareWings(p,d);
    if(!p.wingCandidate)return;
    const kid=globalThis.MSocial?.junior?.(s);
    if(!kid)return;
    const {indices,t,k,x}=p.wingCandidate,project=m.projects.indexOf(p);
    const cfg={project,indices,t,k,x,student:kid.id};
    const q=MX.ask(s,kid.id,'先輩、この肩もピークですか？　測定'+(indices[0]+1)+'の'+x+' MHzのあたりです。新しいサイトがあるのかなと思って。',[
      {id:'sci:wing:both',label:'同じ条件で測った2本を重ねる',config:cfg},
      {id:'sci:wing:zoom',label:'同じ周波数の周りを拡大する',config:cfg}
    ],'room','共鳴線の裾に、小さな山');
    q.wingPlot={...cfg,mode:'one'};
    p.wingDiscussed=true;delete p.wingCandidate;
  }
  function wingPlot(m,{project,indices,t,k,mode}){
    const p=m.projects[project],first=p?.data[indices[0]];
    if(!first)return;
    const series=[];
    for(const i of mode==='one'?indices.slice(0,1):indices){
      const points=p.data[i]?.temperatureScans?.find(row=>row.temperatureK===t)?.points;
      if(!points?.[k])return;
      series.push({label:'測定'+(i+1),points:mode==='zoom'?points.slice(k-2,k+3):points});
    }
    const [x,y]=series[0].points[mode==='zoom'?2:k];
    return {name:condition(first)+'・'+t+' K'+(mode==='zoom'?'　裾の拡大':'　NMRスペクトル'),
      xLabel:first.xlabel,yLabel:first.ylabel,series,annotations:[{x,y,label:'ここ',seriesIndex:0}]};
  }
  function answerWing(s,mode,cfg){
    const [a,b]=cfg.indices.map(i=>i+1);
    const zoom=mode==='zoom';
    const q=MX.say(s,'me',zoom?'同じ周波数を拡大してみよう。測定'+a+'には小さな山があるけど、測定'+b+'では周りの点より高くないね。':
      '重ねると、大きなピークは同じところに残ってるね。裾にある小さな山のほうはどうかな？','room','二つの測定を比べる');
    q.wingPlot={...cfg,mode};
    MX.say(s,cfg.student,zoom?'ここだけで別のサイトとは言えませんね。全体を見ても、主なピークの位置はそろってます。':
      'あっ、拡大すると小さな山が見えるのは測定'+a+'だけです。もう一本あると決めるのは早かったですね。','room','共鳴線とノイズ').wingPlot={...cfg,mode:zoom?'both':'zoom'};
  }
  return {predictionPlot,discussPrediction,answerPrediction,wingPlot,discussWing,answerWing,batch,phaseOptions,restoreJointPhases,currents,condition,coherencePeak,defaultCurrent,doctoralPreset,rateBoundary,material,temperatures,transitions,transitionMarks,annotateTemperatures,gridLabel,acquisitionNoise,sampling,capture,recovery,initialFit,rateFromFit,actions,pick,derive,chart};
})();

