
'use strict';
globalThis.AnalysisData = (() => {
  // One transition for the same crystal, independent of the probe. A measured
  // midpoint, onset or bracket is still extracted from that run's own points.
  function sampleTc(field,sample='A'){
    return field>=2?null:3*(1-(field/2)**1.5)+(sample==='B'?.07:0);
  }
  // AF sweeps share their warm baseline across fields. The high precision
  // setting fills in points around the onset while retaining the common grid.
  function afTemperatures(fine,fieldT=1){
    const normal=[1.5,3,4,5,6,8,9,10];
    if(!fine)return normal;
    const tn=Math.max(2,6-.4*fieldT);
    return [...new Set([...normal,2,7,...[-.6,-.4,-.2,-.1,0,.1,.2,.4,.6].map(dt=>Number((tn+dt).toFixed(2)))])].sort((a,b)=>a-b);
  }
  // Delays in units of T1. Keep the original logarithmic rise through
  // 4.65 T1 (~99% recovery), then sample M(∞) out to 12 T1. A recheck
  // bisects each interval in log time on both sides of the join.
  function recoveryGrid(intervals,refineGrid=false) {
    const density=refineGrid?2:1, rise=intervals*density, tail=6*density;
    return Array.from({length:rise+tail+1},(_,i)=>i<=rise
      ? .012*Math.pow(4.65/.012,i/rise)
      : 4.65*Math.pow(12/4.65,(i-rise)/tail));
  }

  function measurementType(raw) {
    if (raw.nmrMode === 't1' || raw.method === 't1' || raw.xLabel === '回復時間 (s)') return 't1';
    return raw.nmrMode === 'spectrum' || raw.xLabel === '周波数 (MHz)' ? 'spectrum' : 'resistance';
  }

  function scans(raw) {
    return (raw.temperatureScans || []).filter(scan =>
      scan && Number.isFinite(scan.temperatureK) && scan.points?.length >= 3);
  }

  function rawSeries(raw) {
    const measured = scans(raw);
    return measured.length ? measured.map(scan => ({label:scan.temperatureK+' K', temperatureK:scan.temperatureK, points:scan.points}))
      : [{label:raw.label, points:raw.points}];
  }

  function derivedReason(raw) {
    const temperatures = new Set(scans(raw).map(scan => scan.temperatureK));
    if (temperatures.size < 2) return '温度ごとの元データが必要です。同じ条件で改めて測定してください。';
    if (measurementType(raw) === 'spectrum' && !(raw.referenceMHz > 0)) return '同じ磁場での基準周波数を記録した測定が必要です。';
    return '';
  }

  function spectralProfile(points) {
    const data=(points || []).filter(p=>Array.isArray(p) && p.length===2 && p.every(Number.isFinite))
      .slice().sort((a,b)=>a[0]-b[0]).filter(([x],i,sorted)=>!i || x>sorted[i-1][0]);
    if(data.length<3)return null;
    const last=data.length-1;
    const smooth=data.map(([,y],i)=>i && i<last ? (data[i-1][1]+4*y+data[i+1][1])/6 : y);
    const median=values=>{
      const ordered=values.slice().sort((a,b)=>a-b), middle=Math.floor(ordered.length/2);
      return ordered.length%2 ? ordered[middle] : (ordered[middle-1]+ordered[middle])/2;
    };
    const edge=Math.max(1,Math.floor(data.length*.12));
    const wings=[data.slice(0,edge),data.slice(-edge)].map(rows=>rows.map(([,y])=>y));
    const bases=wings.map(median);
    const noise=1.4826*median(wings.flatMap((ys,i)=>ys.map(y=>Math.abs(y-bases[i]))));
    const baseline=(bases[0]+bases[1])/2;
    const height=Math.max(...smooth)-baseline;
    if(!Number.isFinite(height) || height<=5*noise || height<=0)return null;
    return {data,smooth,last,baseline,noise,height};
  }

  // Locate resolved resonance maxima on the measured frequency sweep. A second
  // line needs a valley deeper than the noise measured in the two outer wings.
  function spectrumPeaks(points) {
    const profile=spectralProfile(points);
    if(!profile)return [];
    const {data,smooth,last,baseline,noise,height}=profile;
    const candidates=[];
    for(let i=1;i<last;i++){
      if(smooth[i]>=smooth[i-1] && smooth[i]>smooth[i+1] &&
         smooth[i]-baseline>=Math.max(5*noise,height*.12))candidates.push(i);
    }
    candidates.sort((a,b)=>smooth[b]-smooth[a]);
    if(!candidates.length)return [];
    const main=candidates[0], peaks=[main];
    const second=candidates.slice(1).find(i=>{
      const left=Math.min(i,main),right=Math.max(i,main);
      if(right-left<2)return false;
      const valley=Math.min(...smooth.slice(left+1,right));
      return smooth[i]-valley>=Math.max(4*noise,height*.065);
    });
    if(second!==undefined)peaks.push(second);
    return peaks.sort((a,b)=>a-b).map(i=>{
      const [xl,yl]=data[i-1], [xc,yc]=data[i], [xr,yr]=data[i+1];
      const slopeL=(smooth[i]-smooth[i-1])/(xc-xl), slopeR=(smooth[i+1]-smooth[i])/(xr-xc);
      const curve=(slopeR-slopeL)/(xr-xl);
      // Interpolate the peak frequency, then put the tip on the drawn polyline.
      const offset=curve<0 ? -(slopeL+curve*(xc-xl))/(2*curve) : 0;
      const x=Math.max(xl,Math.min(xr,xc+offset));
      const y=x<xc ? yc+(x-xc)*(yc-yl)/(xc-xl) : yc+(x-xc)*(yr-yc)/(xr-xc);
      return {x,y};
    });
  }

  function spectrumLinewidth(points) {
    const profile=spectralProfile(points);
    if(!profile)return null;
    const {data,baseline,last}=profile;
    const half=(Math.max(...data.map(([,intensity])=>intensity))+baseline)/2;
    if(data[0][1]>=half || data[last][1]>=half)return null;
    const left=data.findIndex(([,intensity])=>intensity>=half);
    if(left<=0)return null;
    let right=last-1;
    while(right>left && data[right][1]<half)right--;
    // Use the two outer crossings even when the split peaks enclose a valley.
    function cross([xa,ya],[xb,yb]){
      return xa+(half-ya)*(xb-xa)/(yb-ya);
    }
    const width=cross(data[right],data[right+1])-cross(data[left-1],data[left]);
    return Number.isFinite(width) && width>0 ? width : null;
  }

  // Acquired scans are immutable. Reopening the command menu reuses the widths.
  const linewidthFigures=new WeakMap();
  // Old acquisitions used two samples, so the plots must still distinguish them.
  const nmrCondition=raw=>raw.conditionLabel ?? '試料'+raw.sample+'・'+raw.fieldLabel;
  // Derived plots already identify the measured quantity. Keep the method
  // in the original measurement label, but omit it in the figure title.
  function compactThermalTitle(text) {
    return text.replace(/((?:1\/T[1₁]T?|ナイトシフト|スペクトル線幅|分裂幅)の温度依存性・(?:試料[^・]+・)?\d+(?:\.\d+)? T)・(?:(?:1\/)?T[1₁]|スペクトル)・/g,
      (_,prefix)=>prefix.replace('1/T1','1/T₁').replace(/\.0 T$/,' T')+'・');
  }

  function linewidthFigure(raw) {
    if(measurementType(raw)!=='spectrum')return null;
    if(linewidthFigures.has(raw))return linewidthFigures.get(raw);
    const widths=new Map(), measured=scans(raw);
    for(const scan of measured){
      const width=spectrumLinewidth(scan.points);
      if(width!==null)widths.set(scan.temperatureK,width);
    }
    const points=[...widths].sort(([a],[b])=>a-b);
    const figure=points.length<2 ? null : {
      name:compactThermalTitle('スペクトル線幅の温度依存性・'+raw.label),xLabel:'温度 (K)',yLabel:'半値全幅 (MHz)',
      pointsOnly:true,series:[{label:nmrCondition(raw),points}],
      observation:'各温度のスペクトルの両端から背景を求め、ピークの半分の高さで半値全幅を測った。分裂したスペクトルでは、いちばん外側の交点どうしの幅を示した。'
    };
    linewidthFigures.set(raw,figure);
    return figure;
  }

  // Each field has its own reference. Keep raw spectra and widths in MHz
  // for peak finding, later analyses, and comparisons at a single field.
  const frequencyRatio='周波数 / 基準周波数（f/f₀）';
  const linewidthRatio='規格化線幅 FWHM/f₀';
  function fieldReferences(records){
    if(records.length<2)return null;
    const fields=records.map(d=>d?.fieldT??d?.field);
    if(!fields.every(h=>Number.isFinite(h)&&h>0)||new Set(fields).size<2)return null;
    const refs=records.map(d=>d.referenceMHz);
    return refs.every(f=>Number.isFinite(f)&&f>0)?refs:null;
  }
  function nmrComparison(graph,records){
    const spectrum=graph.xLabel==='周波数 (MHz)'&&graph.yLabel?.includes('強度');
    const width=graph.xLabel==='温度 (K)'&&graph.yLabel==='半値全幅 (MHz)';
    if(!(spectrum||width)||graph.series?.length!==records.length)return graph;
    const refs=fieldReferences(records);
    if(!refs)return graph;
    const series=graph.series.map((line,i)=>({...line,points:line.points.map(([x,y])=>
      spectrum?[x/refs[i],y]:[x,y/refs[i]])}));
    // These traces share one temperature. Don't stack them like a T sweep.
    return {...graph,series,...(spectrum?{xLabel:frequencyRatio,stacked:false}:{yLabel:linewidthRatio})};
  }

  function spectrumAnnotations(graph) {
    if(!['single','pair'].includes(graph.kind || graph.key?.split(':')[0]) ||
       !['周波数 (MHz)',frequencyRatio,'基準周波数からの差 (MHz)','二本の中心からの差 (MHz)'].includes(graph.xLabel))return [];
    return (graph.series || []).flatMap((line,seriesIndex)=>{
      const peaks=spectrumPeaks(line.points);
      return peaks.map((peak,i)=>{
        const label=peaks.length===1?'ピーク':i?'高周波ピーク':'低周波ピーク';
        const mark={...peak,seriesIndex,label};
        if(graph.xLabel===frequencyRatio)mark.note=label+' f/f₀ = '+peak.x.toFixed(5);
        else if(graph.xLabel!=='周波数 (MHz)')mark.note=label+' Δf = '+peak.x.toFixed(3)+' MHz';
        return mark;
      });
    });
  }

  function recoveryPoints(points) {
    return (points || []).filter(p=>Array.isArray(p) && p.length===2 && p.every(Number.isFinite) && p[0]>=0)
      .slice().sort((a,b)=>a[0]-b[0]);
  }

  // For each candidate rate, the least-squares equilibrium magnetization is
  // linear in the measured signal. Fit in its original units, including late
  // points that fluctuate above the fitted plateau.
  function recoveryFit(points) {
    const data=recoveryPoints(points);
    const times=[...new Set(data.map(([t])=>t).filter(t=>t>0))];
    if(times.length<3)return null;
    const amplitudes=data.map(([,m])=>m);
    const scale=Math.max(...amplitudes.map(Math.abs));
    if(!scale)return null;
    const normalized=data.map(([t,m])=>[t,m/scale]);
    function trial(logRate){
      const rate=Math.exp(logRate);
      const shape=normalized.map(([t])=>-Math.expm1(-rate*t));
      let dot=0, norm=0;
      for(let i=0;i<shape.length;i++){
        dot+=normalized[i][1]*shape[i];
        norm+=shape[i]**2;
      }
      const amplitude=dot/norm;
      let sse=0;
      for(let i=0;i<shape.length;i++)sse+=(normalized[i][1]-amplitude*shape[i])**2;
      return {rate,amplitude,sse};
    }
    const start=times[0], end=times.at(-1);
    let low=Math.log(.001/end), high=Math.log(12/start);
    for(let i=0;i<56;i++){
      const third=(high-low)/3, left=low+third, right=high-third;
      if(trial(left).sse<trial(right).sse)high=right;
      else low=left;
    }
    const {rate,amplitude,sse}=trial((high+low)/2);
    const mean=normalized.reduce((sum,[,m])=>sum+m,0)/normalized.length;
    const scatter=normalized.reduce((sum,[,m])=>sum+(m-mean)**2,0);
    // A nearly straight initial rise or an already flat tail cannot establish
    // both parameters. Also require an increasing recovery to explain the data.
    if(!(amplitude>0 && rate*start<2.3 && rate*end>1.25 && sse<.35*scatter))return null;
    const mInfinity=amplitude*scale, t1=1/rate, rmse=scale*Math.sqrt(sse/data.length);
    if(![mInfinity,t1,rate,rmse].every(Number.isFinite))return null;
    return {mInfinity,t1,rate,rmse};
  }

  function recoveryRate(points) {
    return recoveryFit(points)?.rate ?? null;
  }

  function recoveryFigure(raw) {
    if(measurementType(raw)!=='t1')return null;
    const records=raw.temperatureScans?.length ? raw.temperatureScans :
      [{temperatureK:raw.temperatureK,points:raw.points}];
    const series=[], recoveryFits=[];
    for(const scan of records){
      if(!scan)continue;
      const fit=recoveryFit(scan.points);
      if(!fit)continue;
      const data=recoveryPoints(scan.points);
      const temperatureK=Number.isFinite(scan.temperatureK)?scan.temperatureK:null;
      const points=data.map(([t,m])=>[t,1-m/fit.mInfinity]);
      // Sample the fitted curve from zero through the longest measured delay.
      const end=data.at(-1)[0];
      const fitPoints=Array.from({length:65},(_,i)=>{
        const t=end*i/64;
        return [t,Math.exp(-t*fit.rate)];
      });
      const label=temperatureK===null ? '測定' : temperatureK+' K';
      recoveryFits.push({temperatureK,...fit});
      series.push({label,temperatureK,points,fitPoints,fit});
    }
    if(!series.length)return null;
    const skipped=records.length-series.length;
    return {name:'飽和回復のフィット・'+raw.label,xLabel:'回復時間 (s)',yLabel:'[M(∞) − M(t)] / M(∞)',
      pointsOnly:true,recoveryFitVersion:1,recoveryFits,series,
      observation:'回復曲線から M(∞) と T₁ を一緒に求めた。点は 1 − M(t)/M(∞)、線は exp(−t/T₁)。'+
        (skipped?'測定範囲から二つの値を決められなかった '+skipped+' 件は図から外した。':'')};
  }

  // B4 keeps the transition of each acquisition with its own plotted trace.
  // It is a reference on the chart, not a new point in the fit or phase diagram.
  function temperatureSeries(raw,points,label=nmrCondition(raw)) {
    const line={label,points};
    if(Number.isFinite(raw.transitionK)&&!raw.noTransition)line.transitionK=raw.transitionK;
    return line;
  }
  function relaxationTemperatureFigure(raw,single) {
    if(single?.recoveryFitVersion!==1 || !Array.isArray(single.recoveryFits))return null;
    const points=single.recoveryFits.filter(f=>Number.isFinite(f.temperatureK) && Number.isFinite(f.rate) && f.rate>0)
      .map(f=>[f.temperatureK,f.rate]).sort((a,b)=>a[0]-b[0]);
    if(new Set(points.map(([t])=>t)).size<2)return null;
    return {name:compactThermalTitle('1/T₁の温度依存性・'+raw.label),xLabel:'温度 (K)',yLabel:'1/T₁ (s⁻¹)',
      series:[temperatureSeries(raw,points)],pointsOnly:true,recoveryFitVersion:1,
      observation:'回復曲線の解析で求めた各温度の T₁ から、緩和率 1/T₁ を計算してプロットした。'};
  }

  function restoreRecoveryFigures(raw,single,rate) {
    if(measurementType(raw)!=='t1' || (!single && (!rate || rate.recoveryFitVersion===1)))return;
    const fitted=single?.recoveryFitVersion===1 ? single : recoveryFigure(raw);
    if(!fitted)return;
    if(single && single!==fitted)Object.assign(single,fitted);
    if(rate && rate.recoveryFitVersion!==1){
      const derived=relaxationTemperatureFigure(raw,fitted);
      if(derived)Object.assign(rate,derived);
    }
  }

  // Retain only resolved doublets. An unresolved line does not establish
  // a vanishing splitting. The original measurement arrays are immutable.
  const gaps=new WeakMap();
  function peakGaps(raw){
    if(measurementType(raw)!=='spectrum')return [];
    if(!gaps.has(raw)){
      const pairs=new Map();
      for(const {temperatureK:t,points} of scans(raw)){
        const [lo,hi]=spectrumPeaks(points);
        if(hi && hi.x>lo.x)pairs.set(t,hi.x-lo.x);
      }
      gaps.set(raw,[...pairs].sort(([a],[b])=>a-b));
    }
    return gaps.get(raw);
  }

  function temperatureFigure(raw,key,single) {
    if(key==='splitT'){
      const points=peakGaps(raw);
      if(points.length<2)return null;
      return {name:compactThermalTitle('分裂幅の温度依存性・'+raw.label),xLabel:'温度 (K)',yLabel:'分裂幅 Δf (MHz)',
        pointsOnly:true,series:[{label:nmrCondition(raw),points}],
        observation:'高周波側のピーク位置から低周波側のピーク位置を引いた。二本を区別できた温度だけに点を打った。'};
    }
    if(key==='t1t'){
      if(measurementType(raw)!=='t1' || single?.key!=='t1rate:'+raw.id || !single.series?.[0]?.points)return null;
      const points=single.series[0].points.filter(([t,rate])=>Number.isFinite(t)&&t>0&&Number.isFinite(rate)&&rate>0)
        .map(([t,rate])=>[t,rate/t]);
      if(new Set(points.map(([t])=>t)).size<2)return null;
      return {name:compactThermalTitle('1/T₁Tの温度依存性・'+raw.label),xLabel:'温度 (K)',yLabel:'1/T₁T (s⁻¹ K⁻¹)',
        pointsOnly:true,series:[temperatureSeries(raw,points)],
        observation:'各温度の緩和率 1/T₁ を、そのときの絶対温度 T で割った。元の緩和率の図と並べてみよう。'};
    }
    if(key==='linewidth')return linewidthFigure(raw);
    if(key==='t1rate')return measurementType(raw)==='t1' ? relaxationTemperatureFigure(raw,single) : null;
    if(key!=='knight' || measurementType(raw)!=='spectrum' || derivedReason(raw))return null;
    const curves={single:[],low:[],high:[]};
    const samples=scans(raw).slice().sort((a,b)=>a.temperatureK-b.temperatureK);
    const shift=x=>100*(x-raw.referenceMHz)/raw.referenceMHz;
    for(const scan of samples){
      const peaks=spectrumPeaks(scan.points);
      if(peaks.length===1)curves.single.push([scan.temperatureK,shift(peaks[0].x)]);
      if(peaks.length===2){
        curves.low.push([scan.temperatureK,shift(peaks[0].x)]);
        curves.high.push([scan.temperatureK,shift(peaks[1].x)]);
      }
    }
    const temperatures=new Set([...curves.single,...curves.low].map(([t])=>t));
    if(temperatures.size<2)return null;
    const split=curves.low.length>0;
    const labels={single:'単一ピーク',low:'低周波ピーク',high:'高周波ピーク'};
    const condition=nmrCondition(raw);
    const series=Object.entries(curves).filter(([,points])=>points.length).map(([branch,points])=>
      ({...temperatureSeries(raw,points,split?condition+'・'+labels[branch]:condition),branch}));
    const method='各温度の共鳴ピークと基準周波数 '+Number(raw.referenceMHz.toFixed(4))+
      ' MHz の差からナイトシフトを求めた。'+(split?'分裂が見えた温度では、低周波側と高周波側を別々の点で示した。':'');
    return {name:compactThermalTitle('ナイトシフトの温度依存性・'+raw.label),xLabel:'温度 (K)',yLabel:'ナイトシフト K (%)',
      series,pointsOnly:true,observation:method,peakAnalysisVersion:1};
  }

  function restoreKnightFigure(graph,raw) {
    if((graph.kind || graph.key?.split(':')[0])!=='knight' || graph.peakAnalysisVersion===1 || !raw)return;
    const updated=temperatureFigure(raw,'knight');
    if(updated)Object.assign(graph,updated);
  }

  // Peak separation squared extrapolates towards zero as the two lines merge.
  // A resolved doublet below and an observed single peak above are both required.
  function spectrumTransition(graph, rangeOnly=false) {
    const measured=(graph.series || []).map(line=>{
      // Older figures store the temperature only in the legend.
      const legend=String(line.label || "").match(/^(\d+(?:\.\d+)?) K$/);
      return {temperatureK:line.temperatureK ?? (legend?Number(legend[1]):null),points:line.points};
    }).filter(scan=>Number.isFinite(scan.temperatureK));
    const observed=measured.map(scan=>({t:scan.temperatureK,peaks:spectrumPeaks(scan.points)}))
      .sort((a,b)=>a.t-b.t);
    const split=observed.filter(row=>row.peaks.length===2).map(({t,peaks})=>[t,(peaks[1].x-peaks[0].x)**2]);
    if(!split.length)return null;
    const last=split.at(-1)[0], single=observed.find(row=>row.t>last && row.peaks.length===1);
    if(!single)return null;
    if(rangeOnly)return [last,single.t];
    const maxGap=Math.max(...split.map(([,gap])=>gap));
    const separated=split.filter(([,gap])=>gap>maxGap*.20);
    if(separated.length>=2){
      const meanT=separated.reduce((sum,[t])=>sum+t,0)/separated.length;
      const meanGap=separated.reduce((sum,[,gap])=>sum+gap,0)/separated.length;
      const span=separated.reduce((sum,[t])=>sum+(t-meanT)**2,0);
      const slope=separated.reduce((sum,[t,gap])=>sum+(t-meanT)*(gap-meanGap),0)/span;
      const onset=meanT-meanGap/slope;
      // Merged lines can already look single slightly below the transition.
      // With a dense grid, the first nominal singlet may lie just below
      // the onset. Allow half a step for the finite resolution of each
      // measured peak frequency, never more than 0.05 K in total.
      const spacing=single.t-last;
      if(slope<0 && onset>=last && onset<=single.t+spacing+Math.min(.05,.5*spacing))return onset;
    }
    return (last+single.t)/2;
  }

  // Estimate the intersection of the rising low-temperature branch with the
  // measured plateau. A monotonic trace without a plateau has no such onset.
  function rateTransition(points) {
    const rows=(points || []).filter(p=>p?.length===2 && p.every(Number.isFinite) && p[0]>0 && p[1]>0)
      .slice().sort((a,b)=>a[0]-b[0]);
    if(rows.length<5)return null;
    const peak=Math.max(...rows.map(([,rate])=>rate));
    const knee=rows.findIndex(([,rate])=>rate>=.96*peak);
    if(knee<2 || knee>=rows.length-1 || rows[0][1]>.65*peak)return null;
    const slopes=rows.slice(1).map(([t,rate],i)=>(rate-rows[i][1])/(t-rows[i][0]));
    const steep=Math.max(...slopes.slice(0,knee));
    const plateau=rows.slice(knee).some((row,i,tops)=>i>0 && row[1]>=.91*peak && tops[i-1][1]>=.91*peak &&
      Math.abs(slopes[knee+i-1])<.4*steep);
    if(!plateau || !(steep>0))return null;
    const cold=rows.slice(0,knee), [lastT,lastRate]=cold.at(-1), warmT=rows[knee][0];
    // Allow different shapes of suppression; determine the offset and amplitude
    // from the measured rates for each candidate power of temperature.
    let best=null;
    if(cold.length>=3)for(let power=1;power<=8;power+=.25){
      const xs=cold.map(([t])=>(t/lastT)**power);
      const meanX=xs.reduce((sum,v)=>sum+v,0)/xs.length;
      const meanR=cold.reduce((sum,[,rate])=>sum+rate,0)/cold.length;
      const amp=xs.reduce((sum,x,i)=>sum+(x-meanX)*(cold[i][1]-meanR),0)/xs.reduce((sum,x)=>sum+(x-meanX)**2,0);
      const base=meanR-amp*meanX;
      const onset=lastT*((peak-base)/amp)**(1/power);
      if(!(amp>0 && onset>=lastT && onset<=warmT+(warmT-lastT)*.3))continue;
      const error=xs.reduce((sum,x,i)=>sum+(base+amp*x-cold[i][1])**2,0);
      if(!best || error<best.error)best={onset,error};
    }
    return best?.onset ?? lastT+(warmT-lastT)*(.96*peak-lastRate)/(rows[knee][1]-lastRate);
  }

  function sampledRateRange(points,fine) {
    const rows=(points || []).filter(p=>p?.length===2 && p.every(Number.isFinite) && p[0]>0 && p[1]>0)
      .slice().sort((a,b)=>a[0]-b[0]);
    if(rows.length<5)return null;
    // Use the measured warm tail to distinguish suppressed relaxation from the
    // normal-state rate, even when the standard sweep jumps over the maximum.
    const tail=rows.slice(-3).map(([,rate])=>rate);
    const normal=tail.reduce((sum,v)=>sum+v,0)/tail.length;
    if(Math.max(...tail)-Math.min(...tail)>.1*normal || rows[0][1]>.65*normal)return null;
    // The finer sweep also resolves the rounded maximum near the transition.
    const threshold=fine ? .96*Math.max(...rows.map(([,rate])=>rate)) : .9*normal;
    const i=rows.findIndex(([,rate])=>rate>=threshold);
    return i>0 ? [rows[i-1][0],rows[i][0]] : null;
  }

  function measuredTransition(graph,method,raw) {
    const spectrum=method==='spectrum', rates=graph.series?.[0]?.points;
    const legacy=!(raw.nmrThermalVersion>=3);
    if(legacy || raw.fine){
      const fit=spectrum?spectrumTransition(graph):rateTransition(rates);
      if(Number.isFinite(fit))return {temperatureK:+fit.toFixed(legacy?2:1)};
      if(legacy)return null;
    }
    const range=spectrum?spectrumTransition(graph,true):sampledRateRange(rates,raw.fine);
    if(!range)return null;
    // The plotted point is only the midpoint of two measured temperatures.
    return {temperatureK:(range[0]+range[1])/2,temperatureRange:range};
  }

  // Identify the resolved resistance steps once for both the curve annotations
  // and the independent high-temperature onset fit used by the phase diagram.
  const resistanceProfiles=new WeakMap();
  function resistanceProfile(points) {
    if(resistanceProfiles.has(points))return resistanceProfiles.get(points);
    const p=(points || []).filter(row=>Array.isArray(row) && row.length===2 && row.every(Number.isFinite))
      .slice().sort((a,b)=>a[0]-b[0]).filter((row,i,sorted)=>!i || row[0]>sorted[i-1][0]);
    if(p.length<4)return null;
    function at(values,x) {
      const i=values.findIndex(row=>row[0]>=x);
      if(i<=0)return values[i===0 ? 0 : values.length-1][1];
      const [xa,ya]=values[i-1], [xb,yb]=values[i];
      return ya+(yb-ya)*(x-xa)/(xb-xa);
    }
    // An incomplete sweep which never crosses the middle cannot locate Tc.
    let mid=null;
    for(let i=1;i<p.length;i++){
      const [xa,ya]=p[i-1], [xb,yb]=p[i];
      if(ya<=.5 && yb>.5){mid=xa+(.5-ya)*(xb-xa)/(yb-ya);break;}
    }
    if(mid===null)return null;
    const halfWindow=.085;
    const slopes=p.slice(1).map(([xb],i)=>{
      const x=(p[i][0]+xb)/2, rise=at(p,x+halfWindow)-at(p,x-halfWindow);
      return {x,y:at(p,x),slope:rise/(2*halfWindow),rise};
    });
    const peaks=slopes.filter((a,i)=>i>0 && i<slopes.length-1 && a.slope>=slopes[i-1].slope && a.slope>slopes[i+1].slope);
    // On a broad first step the total R=0.5 crossing can sit close to
    // the upper transition. Anchor the lower derivative peak on its own rise.
    const lower=p.findIndex(row=>row[1]>=.27);
    const lowerX=lower>0 ? (p[lower-1][0]+p[lower][0])/2 : mid;
    const main=peaks.filter(a=>a.x>=lowerX-.18 && a.x<=Math.min(mid+.12,lowerX+.22))
      .sort((a,b)=>b.slope-a.slope)[0];
    if(!main)return null;
    const other=peaks.filter(a=>a.x>main.x+.21 && a.x>mid+.12 && a.rise>.06 && a.y>.52 &&
      slopes.some(m=>m.x>main.x && m.x<a.x && m.slope<.85*Math.min(a.slope,main.slope))).sort((a,b)=>b.slope-a.slope)[0];
    const valley=other && slopes.filter(a=>a.x>main.x && a.x<other.x).reduce((a,b)=>a.slope<=b.slope?a:b);
    const profile={p,at,main,other,valley};
    resistanceProfiles.set(points,profile);
    return profile;
  }
  function slopePoints(points) {
    const slopes=[];
    for(let i=1;i<points.length-1;i++){
      const [x0,y0]=points[i-1], [x1]=points[i], [x2,y2]=points[i+1];
      if(x2===x0)continue;
      const slope=(y2-y0)/(x2-x0);
      if(Number.isFinite(slope) && Number.isFinite(x1))slopes.push([x1,+slope.toFixed(4)]);
    }
    return slopes;
  }

  function resistancePeaks(points) {
    const profile=resistanceProfile(points);
    if(!profile)return [];
    if(profile.peakMarks)return profile.peakMarks;
    const {p,main,other,valley}=profile;
    const derivative=slopePoints(p);
    const maxima=[];
    for(let i=1;i<derivative.length-1;i++){
      const [x,slope]=derivative[i];
      if(slope>0 && slope>=derivative[i-1][1] && slope>derivative[i+1][1])maxima.push({x,slope,index:i+1});
    }
    const marks=[];
    for(const feature of [main,other].filter(Boolean)){
      const i=p.findIndex(row=>row[0]>=feature.x);
      const window=Math.max(.1,1.6*(p[i][0]-p[i-1][0]));
      const peak=maxima.filter(({x})=>Math.abs(x-feature.x)<=window &&
        (!valley || (feature===main ? x<valley.x : x>valley.x)))
        .sort((a,b)=>b.slope-a.slope || Math.abs(a.x-feature.x)-Math.abs(b.x-feature.x))[0];
      if(!peak)continue;
      const {index,x}=peak;
      marks.push({label:feature===main?'Tc':'異常',x,y:p[index][1],low:(x+p[index-1][0])/2,high:(x+p[index+1][0])/2});
    }
    profile.peakMarks=marks;
    return marks;
  }

  // The phase diagram keeps the 98% high-temperature edge of each fitted step.
  function resistanceOnsets(points) {
    const profile=resistanceProfile(points);
    if(!profile)return [];
    if(profile.onsets)return profile.onsets;
    const {p,at,main,other,valley}=profile;
    // Fit the two step heights together: overlapping drops need not have a
    // flat plateau between them. A gradual normal-state slope is fitted too.
    const centers=other ? [main.x,other.x] : [main.x];
    const edgeCount=Math.max(2,Math.floor(p.length*.06));
    const cold=p.slice(0,edgeCount).reduce((sum,row)=>sum+row[1],0)/edgeCount;
    const warm=p.slice(-edgeCount).reduce((sum,row)=>sum+row[1],0)/edgeCount;
    const stepHeight=valley ? at(p,valley.x)-cold : warm-cold;
    const width=(height,peak)=>Math.max(.012,Math.min(.22,height/(4*peak.slope)));
    const widths=[width(stepHeight,main)];
    if(other)widths.push(width(warm-cold-stepHeight,other));
    // Each coordinate is [center, width] for one step, followed by drift.
    const grid=centers.map(center=>{
      const i=p.findIndex(row=>row[0]>center);
      return p[i][0]-p[i-1][0];
    });
    const shape=centers.flatMap((center,i)=>[center,widths[i]]).concat(0);
    function fit() {
      const drift=shape.at(-1);
      if(Math.abs(drift)>.22 || centers.some((center,i)=>
        Math.abs(shape[2*i]-center)>Math.max(.115,grid[i]) || shape[2*i+1]<grid[i]/7 || shape[2*i+1]>.35) ||
        other && shape[2]-shape[0]<.13)return Infinity;
      let aa=0, ab=0, bb=0, ay=0, by=0, yy=0, aSum=0, bSum=0, ySum=0;
      for(const [x,y] of p){
        const normal=1+drift*(x-main.x);
        const a=normal/(1+Math.exp((shape[0]-x)/shape[1]));
        const b=other ? normal/(1+Math.exp((shape[2]-x)/shape[3])) : 0;
        aa+=a*a; ab+=a*b; bb+=b*b; ay+=a*y; by+=b*y; yy+=y*y;
        aSum+=a; bSum+=b; ySum+=y;
      }
      // Regress the residual level alongside the amplitudes; the cold
      // end of a fine scan can still sit inside the lower transition.
      const count=p.length;
      aa-=aSum*aSum/count; ab-=aSum*bSum/count; bb-=bSum*bSum/count;
      ay-=aSum*ySum/count; by-=bSum*ySum/count; yy-=ySum*ySum/count;
      if(aa<=0)return Infinity;
      // For fixed centers, widths and drift, the two amplitudes are linear.
      if(!other)return yy-ay*ay/aa;
      const det=aa*bb-ab*ab;
      if(det<=0)return Infinity;
      const heightA=(ay*bb-by*ab)/det, heightB=(by*aa-ay*ab)/det;
      return heightA>0 && heightB>0 ? yy-heightA*ay-heightB*by : Infinity;
    }
    for(let i=0;i<centers.length;i++)shape[2*i+1]=Math.max(widths[i],grid[i]/6);
    let best=fit();
    const steps=centers.flatMap(()=>[.09,.035]).concat(.04);
    for(let sweep=0;sweep<42;sweep++){
      let improved=false;
      for(let i=0;i<shape.length;i++){
        const start=shape[i];
        let winner=start;
        for(const delta of [-steps[i],steps[i]]){
          shape[i]=start+delta;
          const error=fit();
          if(error<best-1e-12){winner=shape[i];best=error;improved=true;}
        }
        shape[i]=winner;
      }
      if(!improved)for(let i=0;i<steps.length;i++)steps[i]*=.5;
      if(steps[0]<.0004)break;
    }
    if(!Number.isFinite(best))return [];
    const marks=[];
    for(let i=0;i<centers.length;i++){
      const x=shape[2*i]+Math.log(49)*shape[2*i+1];
      // A fitted onset outside the actual scan is not an observed onset.
      const right=p.findIndex(row=>row[0]>=x);
      if(right<1 || (other && i===0 && x>=shape[2]))continue;
      marks.push({label:i===0?'Tc':'異常',x,y:at(p,x),low:p[right-1][0],high:p[right][0]});
    }
    profile.onsets=marks;
    return marks;
  }

  // A prepared slide or manuscript can predate the discovery in the notebook.
  function usesPeak(graph) {
    return graph?.tcCriterion ? graph.tcCriterion==='peak' :
      !!graph?.resistanceDerivative || (graph?.kind || graph?.key?.split(':')[0])==='slope';
  }
  function resistanceMarks(points,graph) {
    return usesPeak(graph)?resistancePeaks(points):resistanceOnsets(points);
  }
  function resistanceAnnotations(graph) {
    if(graph.suppressTc || !graph.series?.length || graph.xLabel!=='温度 (K)' || graph.yLabel!=='規格化抵抗' ||
       !['single','pair'].includes(graph.kind || graph.key?.split(':')[0]))return [];
    return graph.series.flatMap((series,seriesIndex)=>resistanceMarks(series.points,graph)
      .map(mark=>({...mark,seriesIndex,criterion:usesPeak(graph)?'peak':'onset'})));
  }
  // Interpolate in display coordinates between adjacent temperatures. Never
  // extrapolate an arrow beyond the measured interval or alter the data.
  function transitionMark(points,seriesIndex,x,label,logLog=false) {
    if(!Number.isFinite(x)||x<=0||!Array.isArray(points))return null;
    let lo,hi;
    for(const point of points){
      if(!Array.isArray(point)||!Number.isFinite(point[0])||!Number.isFinite(point[1])||
         (logLog&&(point[0]<=0||point[1]<=0)))continue;
      if(point[0]<=x&&(!lo||point[0]>lo[0]))lo=point;
      if(point[0]>=x&&(!hi||point[0]<hi[0]))hi=point;
    }
    if(!lo||!hi)return null;
    let y=lo[1];
    if(lo[0]!==hi[0]){
      const f=logLog?Math.log(x/lo[0])/Math.log(hi[0]/lo[0]):(x-lo[0])/(hi[0]-lo[0]);
      y=logLog?lo[1]*(hi[1]/lo[1])**f:lo[1]+f*(hi[1]-lo[1]);
    }
    return {x,y,seriesIndex,label,note:label+' '+x+' K'};
  }
  // A split Knight shift has two low-temperature branches and one warm
  // branch. Place one downward arrow per transition and measurement, above
  // the upper measured shift. Interpolate across the split only for drawing.
  function knightMarks(series,annotate){
    const groups=new Map();
    series.forEach((line,i)=>{
      const id=line.sourceId??0;
      if(!groups.has(id))groups.set(id,{i,upper:new Map()});
      const {upper}=groups.get(id);
      for(const point of line.points||[]){
        if(!Array.isArray(point))continue;
        const [x,y]=point;
        if(!Number.isFinite(x)||!Number.isFinite(y))continue;
        if(!upper.has(x)||upper.get(x).y<y)upper.set(x,{x,y,i});
      }
    });
    return [...groups.values()].flatMap(({i,upper},j)=>{
      const samples=[...upper.values()];
      if(!samples.length)return [];
      return annotate(samples.map(({x,y})=>[x,y]),i,j).map(mark=>{
        const nearest=samples.reduce((a,b)=>Math.abs(a.x-mark.x)<=Math.abs(b.x-mark.x)?a:b);
        return {...mark,seriesIndex:nearest.i};
      });
    });
  }
  function figureAnnotations(graph) {
    const kind=graph.comparisonCategory||graph.kind||graph.key?.split(':')[0];
    if(!['knight','t1rate','t1t'].includes(kind))return resistanceAnnotations(graph);
    if(graph.suppressTc||graph.noTransition||graph.xLabel!=='温度 (K)')return [];
    const series=graph.series||[];
    const marks=(points,i)=>[transitionMark(points,i,series[i].transitionK,'TN',kind==='t1rate')].filter(Boolean);
    return kind==='knight'?knightMarks(series,marks):series.flatMap((line,i)=>marks(line.points,i));
  }
  return {sampleTc,frequencyRatio, linewidthRatio, fieldReferences, nmrComparison, afTemperatures, recoveryGrid, measurementType, nmrCondition, compactThermalTitle, scans, rawSeries, derivedReason, spectrumPeaks, peakGaps, spectrumLinewidth, spectrumAnnotations, recoveryFit, recoveryRate, recoveryFigure, restoreRecoveryFigures, temperatureFigure, restoreKnightFigure, spectrumTransition, rateTransition, measuredTransition, slopePoints, resistancePeaks, resistanceOnsets, usesPeak, resistanceMarks, resistanceAnnotations, transitionMark, knightMarks, figureAnnotations};
})();

