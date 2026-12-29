
// Keep the lock-in's two channels and the scale of each ZFC trace at
// acquisition. Neither can be inferred from a normalized curve in old saves.
globalThis.MMagnetic=(()=>{
  'use strict';
  const rounded=x=>Number(x.toFixed(7));
  const dc=p=>['metal','magnet','synth'].includes(p.key);
  function capture(p,d,zfcScale){
    if(d.mode==='ac'&&p.kind==='ac'&&Number.isFinite(d.tc)){
      // Simulated out-of-phase channel. The common temperatures are the
      // abscissas of the in-phase trace, including fine/reviewer scans.
      const width=.10+.025*d.field,amplitude=.32/(1+.3*d.field);
      d.acQuadrature=d.points.map(([t],i)=>{
        const x=(t-d.tc)/width;
        const background=.002*(1+.45*Math.cos(3.2*i+p.data.length))*(d.fine?.4:1);
        return rounded(amplitude*Math.exp(-.5*x*x)+background);
      });
    }else if(dc(p)&&d.mode==='mag'&&!d.outside&&d.field>0&&Number.isFinite(zfcScale)&&zfcScale>0){
      // Calibrated response in one common arbitrary unit. Store one factor
      // instead of duplicating M(T): undo normalization, then multiply by
      // field and susceptibility scale. The magnetic sample saturates; the
      // superconducting grains screen less at larger applied fields.
      const response=p.key==='magnet'?1/Math.hypot(1,d.field/1.2):1/(1+(d.field/.18)**2);
      d.momentScale=d.field*zfcScale*response;
    }
  }
  function lossSource(p){
    return p.data.findLastIndex((d,i)=>d.mode==='ac'&&d.analyzed&&d.points?.length>1&&
      d.acQuadrature?.length===d.points.length&&d.acQuadrature.every(Number.isFinite)&&
      !p.figs.some(f=>f.derived==='chiLoss'&&f.data===i));
  }
  function loss(p,i){
    const d=p.data[i],points=d.points.map(([t],k)=>[t,d.acQuadrature[k]]);
    const peak=points.reduce((a,b)=>a[1]>b[1]?a:b);
    const observation=d.outside||peak===points[0]||peak===points.at(-1)?
      'この範囲では損失の山を捉えきれない。温度範囲を広げて、実部と一緒に見てみよう。':
      'χ″の山は'+Number(peak[0].toFixed(2))+' K付近だ。交流磁場による損失が大きい温度を、χ′が変化する温度と比べてみよう。';
    return {mode:'ac',derived:'chiLoss',key:'chiLoss:'+(i+1),data:i,
      title:'交流磁化率の虚部 χ″・'+MScience.fieldLabel(d.field)+'（測定'+(i+1)+'）',
      xlabel:'温度 (K)',ylabel:'χ″ (a.u.)',points,originalSeries:[{label:'χ″',points}],observation};
  }
  function moment(d,t){
    const i=d.points.findIndex(pt=>pt[0]>=t);
    if(i<0)return NaN;
    const [x,y]=d.points[i];
    if(x===t)return y*d.momentScale;
    if(i===0)return NaN;
    const [prev,v]=d.points[i-1];
    return (v+(y-v)*(t-prev)/(x-prev))*d.momentScale;
  }
  // A finite overlap begins at the lower endpoint of at least one scan.
  // Look for the largest set of fields sharing an interval, retaining
  // finer sweeps where possible and never extrapolating narrow scans.
  function bestGroup(rows){
    let best;
    for(const lo of new Set(rows.map(r=>r.lo))){
      const byField=new Map();
      for(const r of rows){
        if(r.lo>lo||r.hi<=lo)continue;
        const prior=byField.get(r.d.field);
        if(!prior||r.resolution>prior.resolution)byField.set(r.d.field,r);
      }
      if(byField.size<3)continue;
      const selected=[...byField.values()].sort((a,b)=>a.d.field-b.d.field);
      const min=Math.max(...selected.map(r=>r.lo)),max=Math.min(...selected.map(r=>r.hi));
      const resolution=selected.reduce((a,r)=>a+r.resolution,0);
      if(!best||selected.length>best.selected.length||selected.length===best.selected.length&&
        (resolution>best.resolution||resolution===best.resolution&&max-min>best.max-best.min))
        best={selected,min,max,resolution};
    }
    return best;
  }
  function magneticSource(p){
    const groups=new Map();
    p.data.forEach((d,i)=>{
      if(!d.analyzed||d.mode!=='mag'||!d.sample||d.unknownField||d.outside||!Number.isFinite(d.field)||d.field<=0||
         !(d.momentScale>0)||!Number.isFinite(d.momentScale)||!(d.points?.length>1))return;
      if(!groups.has(d.sample))groups.set(d.sample,[]);
      groups.get(d.sample).push({d,i,lo:d.points[0][0],hi:d.points.at(-1)[0],
        resolution:d.refineGrid?2:d.fine?1:0});
    });
    for(const [sample,rows] of groups){
      const group=bestGroup(rows);
      if(!group)continue;
      const key='mh:'+sample,prior=p.figs.find(f=>f.key===key);
      if(prior&&prior.points.length>=group.selected.length&&prior.resolution>=group.resolution)continue;
      return {...group,key,prior,sample};
    }
  }
  function magnetic({selected,min,max,resolution,key,sample}){
    // On a broad sweep, center the isotherms on the observed feature, not
    // on the middle of the instrument window (especially for 50 K samples).
    const features=selected.map(({d})=>d.points.reduce((a,b)=>
      d.points[0][1]<0?(Math.abs(a[1]+.5)<Math.abs(b[1]+.5)?a:b):(a[1]>b[1]?a:b))[0]).sort((a,b)=>a-b);
    const feature=features[Math.floor(features.length/2)];
    const mid=Math.min(max-.15*(max-min),Math.max(min+.15*(max-min),feature));
    const temperatures=[min+(mid-min)*.4,mid,mid+(max-mid)*.6].map(t=>Number(t.toFixed(max-min>.1?2:6)));
    const series=[...new Set(temperatures)].filter(t=>t>=min&&t<=max).map(t=>({
      label:t+' K',temperatureK:t,points:selected.map(({d})=>[d.field,rounded(moment(d,t))])
    }));
    if(!series.length||series.some(line=>line.points.some(([,m])=>!Number.isFinite(m))))return;
    return {mode:'mag',derived:'mh',key,resolution,dataIndices:selected.map(r=>r.i),
      measured:Math.max(...selected.map(r=>r.d.w)),title:'磁化の磁場依存性 M(H)・試料'+sample,
      xlabel:'磁場 (T)',ylabel:'磁化 M (a.u.)',points:series[0].points,originalSeries:series,
      observation:'試料'+sample+'の各磁場でゼロ磁場冷却後の磁化を測り、共通の温度で補間した。温度をそろえると、磁場に対する応答はどう変わるかな。'};
  }
  // Pre-147 papers retained the exact scans used for each isotherm.
  // Recompute solely from those scans. An unrelated later acquisition
  // could change the common temperature range as well as the field count.
  function recover(p,f){
    if(!f.dataIndices?.every(i=>p.data[i]))return;
    const row=magneticSource({...p,figs:[],data:f.dataIndices.map(i=>p.data[i])});
    if(row?.key===f.key&&row.selected.length===f.dataIndices.length)return magnetic(row);
  }
  function edition(p,f){
    if(f?.derived!=='mh')return;
    if(f.mhEdition)return f.mhEdition;
    const src=f.originalSeries?f:recover(p,f);
    if(!src)return;
    return {name:f.title,kind:'mh',xLabel:src.xlabel,yLabel:src.ylabel,lv:f.lv,
      series:JSON.parse(JSON.stringify(src.originalSeries))};
  }
  // M(H) is interpolated at common temperatures, which may move when a
  // new trace is included. Show both sets of temperatures before updating.
  function change(a,b){
    if(a?.kind!=='mh'||b?.kind!=='mh'||JSON.stringify(a.series)===JSON.stringify(b.series))return '';
    const temps=g=>g.series.map(v=>v.label).join('・');
    const fields=g=>g.series[0].points.length;
    return 'M(H) の磁場は'+fields(a)+'点から'+fields(b)+'点。'+
      (temps(a)===temps(b)?'温度は同じ。':'比較温度も '+temps(a)+' から '+temps(b)+' に変わる。');
  }
  function actions(s,p,ana){
    if(p.kind==='ac'){
      const i=lossSource(p);
      if(i>=0)ana('magnetic:chiLoss','交流磁化率の虚部を描く','測定'+(i+1)+'・'+MScience.fieldLabel(p.data[i].field)+'　損失のピークを実部と比べる。');
      else if(p.data.some(d=>d.mode==='ac'&&d.analyzed&&!d.acQuadrature)&&!p.figs.some(f=>f.derived==='chiLoss'))
        ana('magnetic:chiLoss','交流磁化率の虚部を描く','実部と虚部を同じ温度で比べる。','以前の記録には実部しか残っていない。交流磁化率をもう一度測って解析しよう。');
    }
    if(!dc(p)||!p.data.some(d=>d.mode==='mag'&&d.analyzed))return;
    const row=magneticSource(p);
    if(row)ana('magnetic:mh','磁化の磁場依存性を'+(row.prior?'更新する':'描く'),
      '試料'+row.sample+'・'+row.selected.length+'通りの磁場で、温度をそろえて M(H) を比べる。');
    else if(p.key!=='synth'&&!p.figs.some(f=>f.derived==='mh')){
      const legacy=p.data.some(d=>d.mode==='mag'&&d.analyzed&&!d.momentScale&&!d.outside);
      ana('magnetic:mh','磁化の磁場依存性を描く','ゼロ磁場冷却後の磁化を同じ温度で読み取る。',
        (legacy?'以前の規格化した記録には磁化の大きさが残っていない。':'')+
        '同じ試料を3通り以上の磁場で測定・解析しよう。温度範囲が重ならないときは標準測定を試そう。');
    }
  }
  function derive(s,p,kind,grade){
    let f,base,prior;
    if(kind==='chiLoss'&&p.kind==='ac'){
      const i=lossSource(p);
      if(i<0)return;
      f=loss(p,i);base=MScience.gradeDetails(s,p,p.data[i]);
    }else if(kind==='mh'&&dc(p)){
      const row=magneticSource(p);
      if(!row)return;
      f=magnetic(row);prior=row.prior;
      if(!f)return;
      const values=row.selected.map(({d})=>grade(s,p,d));
      base=MScience.combinedGrade(values,1);
    }else return;
    if(!MScience.gradeFigure(s,p,f,base))return;
    if(prior){
      MScience.updatedPlot(prior,f);
      p.figs[p.figs.indexOf(prior)]=f;
    }else p.figs.push(f);
    MScience.result(s,p,f);
  }
  return {capture,actions,derive,edition,change};
})();

