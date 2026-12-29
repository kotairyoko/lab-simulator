
// Transport, ZFC magnetometry and AC susceptibility share a temperature axis.
// The raw record is the source of the markers, the stacked panel and the phase
// boundary. Do not use a material's simulated critical temperature as a datum.
globalThis.MThermal=(()=>{
  'use strict';
  const round=(v,n=4)=>Number(v.toFixed(n));
  const finite=Number.isFinite;
  const inherited=p=>p.origin==='b4'||p.key==='b4'||p.key==='continue';
  const names={resist:'電気抵抗',mag:'磁化（ZFC）',ac:'交流磁化率'};
  const labels={resist:'規格化抵抗',mag:'規格化 M/H（ZFC）',ac:'χ′ (a.u.)'};
  const maxPoint=points=>points.reduce((a,b)=>a[1]>=b[1]?a:b);
  const sampleLabel=d=>d.crystal44?(d.sample==='B'?'別の結晶':'合成した結晶'):'試料'+(d.sample||'A');
  const tag=d=>d.pressure!=null?(d.sample==='B'?'試料B・':'')+d.pressure+' GPa':
    sampleLabel(d)+'・'+
    (!finite(d.field)?'磁場不明':d.field===.001?'1 mT':d.field+' T');
  const timeGrid=(center,high,extra)=>{
    // Both scans retain the plateaus. Only a resolved anomaly needs a
    // denser central grid; a null scan must not hint at a hidden onset.
    const lo=high?.1:.4,hi=7.2,grid=new Set([lo,hi]);
    for(let x=lo;x<hi;x+=high?.125:.25)grid.add(round(x));
    if(high&&finite(center)){
      for(let n=-20;n<=20;n++){
        const x=round(center+n*.03);
        if(x>lo&&x<hi)grid.add(x);
      }
    }
    const sorted=[...grid].sort((a,b)=>a-b);
    // Near-coincident values after a field change would amplify noise
    // catastrophically in a finite difference.
    const points=[];
    for(const x of sorted)if(!points.length||x-points.at(-1)>.019)points.push(x);
    if(points.at(-1)!==hi)points[points.length-1]=hi;
    return extra?points.flatMap((x,i)=>i?[round((points[i-1]+x)/2,5),x]:[x]):points;
  };
  function generate(p,d,n){
    const af=p.key==='magnet',B=d.sample==='B',h=d.field;
    const pressure=d.pressure,high=d.fine;
    const tn=4.2+(B?.12:0)-.54*h*h/(.75+h);
    const tc=pressure!=null?(pressure<1||pressure>2?null:3+2.1375*(1-4*(pressure-1.5)**2)):
      h>=2?null:p.key==='fieldpeak'?1.15+2.4*Math.exp(-((h-.6)**2)/.17)+(B?.07:0):AnalysisData.sampleTc(h,d.sample);
    // A refined comparison repeats the published temperatures, even when
    // sample B has a slightly different transition temperature.
    const source=p.data[d.gridSource];
    const center=af?tn:tc,grid=source?.refineGrid&&source.points?.length&&source.mode===d.mode&&source.field===d.field
      ?source.points.map(point=>point[0]):timeGrid(center,high,d.refineGrid);
    const width=(B?.09:.066)+.019*h;
    // The two channels of an AC measurement are sampled simultaneously.
    // Loss is concentrated near the onset of screening. A normal trace
    // retains the measured background, not a synthetic loss peak.
    if(d.mode==='ac')d.acQuadrature=[];
    d.points=grid.map((t,k)=>{
      const noise=Math.sin(k*1.9+n*2.34)*Math.cos(k*.83)*(high?.00075:.0023);
      let y;
      if(af){
        const u=t/tn;
        // Spin-disorder scattering decreases below TN, leaving residual
        // resistance. M/H has a cusp and a Curie-Weiss-like high-T flank.
        if(d.mode==='mag')y=u<1?.34+.66*u*u:(tn+1.4)/(t+1.4);
        else y=u<1?.15+.33*u+.31*u**4:.79+.04*(t-tn);
      }else{
        const normal=.86+.003*t*t+(B?.007:0)+(pressure||0)*.004;
        const step=tc==null?1:1/(1+Math.exp((tc-t)/width));
        if(d.mode==='resist')y=tc==null?normal:step*(1+.02*(t-tc));
        else y=tc==null?.009+.0007*t:step-1;
        if(d.mode==='ac'){
          const v=tc==null?0:(t-tc+.02)/(width*1.6);
          const loss=tc==null?0:.32*Math.exp(-.5*v*v)/(1+.3*h);
          d.acQuadrature.push(round(loss+.002+noise*.45,6));
        }
      }
      return [t,round(d.mode==='resist'?Math.max(0,y+noise):y+noise,6)];
    });
    if(!finite(center))d.noTransition=true;
    if(d.mode==='mag'){
      const scale=af?maxPoint(d.points)[1]:d.noTransition?1:Math.abs(d.points[0][1]);
      for(const point of d.points)point[1]=round(point[1]/scale,6);
      globalThis.MMagnetic?.capture(p,d,scale);
    }
  }
  function crossing(points,y){
    for(let i=1;i<points.length;i++){
      const [a,u]=points[i-1],[b,v]=points[i];
      if(u<y&&y<=v)return {x:a+(b-a)*(y-u)/(v-u),y};
    }
  }
  // In this idealised crystal the ZFC run records calibrated volume
  // magnetization in SI, not a trace rescaled to its 1st point. Infer
  // shielding from the measured normal-state background and applied H.
  function shielding(d){
    if(!d?.crystal44||d.mode!=='mag'||!(d.field>0)||d.points?.length<6)return;
    const H=d.field/(4*Math.PI*1e-7);
    const normal=d.points.slice(-5).reduce((sum,[,M])=>sum+M,0)/5;
    return d.points.map(([t,M])=>[t,round(100*(normal-M)/H,2)]);
  }
  function crystal(p,config,w){
    const mag=config.mode==='mag',tc=p.synthesisTc??3,hot=tc===50;
    const d={...config,thermal43:true,crystal44:true,w,prep:p.prep,synthesisTc:tc,
      xlabel:'温度 (K)',ylabel:mag?'磁化 M (A/m)':'規格化抵抗'};
    const H=d.field/(4*Math.PI*1e-7);
    const width=hot?.68:.076;
    const fraction=config.sample==='B'?.81:.85;
    const grid=timeGrid(hot?3:tc,true,config.refineGrid);
    // A broad survey and a denser set near the drop for either outcome.
    d.points=grid.map((v,j)=>{
      const t=hot?round(v<=3?tc+(v-3)*16:tc+(v-3)*7,3):v;
      const signal=1/(1+Math.exp((t-tc)/width));
      const noise=Math.sin(j*1.74+p.data.length*.31)*.0008;
      const y=mag?H*(.0015-fraction*signal+noise):
        Math.max(0,(1-signal)*(1+(t-tc)*(hot?.004:.026))+noise);
      return [t,round(y,mag?4:6)];
    });
    d.title=(mag?'磁化（ZFC）':'電気抵抗')+'・'+tag(d);
    const midpoint=mag?(d.points[0][1]+d.points.at(-1)[1])/2:.5;
    const at=crossing(d.points,midpoint);
    d.tc=at?round(at.x,2):null;
    d.observation=observation(p,d);
    return d;
  }
  function features(p,d){
    const pts=d.points;
    if(d.noTransition||d.outside||!pts?.length)return [];
    if(d.crystal44&&d.mode==='mag')return [];
    if(inherited(p)&&d.mode==='resist'){
      // Continue the B4 onset convention so the same field has the same Tc.
      const marks=AnalysisData.resistanceOnsets(pts);
      if(marks.length)return marks.map(v=>({...v,criterion:'onset',seriesIndex:0,
        label:v.label==='異常'&&p.rangeTest?'段差':v.label}));
    }
    const af=p.key==='magnet';
    let mark;
    if(af){
      // On cooling the resistance begins to turn down just above the
      // derivative maximum. Mark the visible kink (change in slope).
      const src=d.mode==='resist'?pts.slice(1,-1).map(([x,y],i)=>{
        const [a,u]=pts[i],[b,v]=pts[i+2];
        return [x,(y-u)/(x-a)-(v-y)/(b-x)];
      }):pts;
      if(!src.length)return [];
      const [x]=maxPoint(src),row=pts.find(r=>r[0]===x);
      if(row&&row!==pts[0]&&row!==pts.at(-1))mark={x,y:row[1]};
    }else mark=crossing(pts,d.mode==='resist'?.5:-.5);
    if(!mark)return [];
    const label=af?'TN':'Tc';
    return [{...mark,seriesIndex:0,label,note:label+' ≈ '+round(mark.x,2)+' K'}];
  }
  function observation(p,d){
    if(d.noTransition)return d.mode==='resist'?'冷やしても抵抗が残った。':
      '最低温度まで反磁性の立ち下がりは見えない。';
    if(!finite(d.tc))return 'この範囲では転移の位置を決められない。';
    const at=round(d.tc,2)+' K付近で';
    if(p.key==='magnet')return at+(d.mode==='mag'?'磁化に山が見える。':'抵抗の傾きが変わった。');
    if(d.mode==='mag'||d.mode==='ac')return at+'反磁性が現れた。';
    return at+(inherited(p)?'抵抗が下がり始めた。':'抵抗が急に落ちた。');
  }
  function capture(p,config,w,s){
    if(p.key==='synth'&&config.crystal44)return crystal(p,config,w);
    const mode=config.mode||(p.kind==='ac'?'ac':'resist'),pressure=p.key==='pressure';
    const field=pressure?0:mode==='mag'&&!(config.field>0)?(p.key==='magnet'?.1:.01):config.field??0;
    const d={...config,w,prep:p.prep,mode,field,fine:!!config.fine,sample:config.sample||'A',
      thermal43:true,xlabel:'温度 (K)',ylabel:labels[mode]};
    if(pressure){
      d.pressure=config.pressure??0;d.pressureModel=2;
    }
    const n=p.data.length;
    const b4=inherited(p)&&s?.research?.topic&&mode==='resist'
      ?Research.continuationTrace(s,d,n+w):null;
    if(b4){
      d.points=b4.points;
      if(b4.noTransition)d.noTransition=true;
      d.criterion='onset';
    }else generate(p,d,n);
    d.title=names[mode]+'・'+tag(d)+(p.rangeTest?(d.fixedRange?'・固定レンジ':'・自動レンジ'):'')+
      (d.refineGrid?'（追加測定）':d.fine?'（高精度）':'');
    const marks=features(p,d),crit=marks.find(v=>v.label==='Tc'||v.label==='TN');
    d.tc=crit?round(crit.x,3):null;
    const extra=marks.find(v=>v.label==='異常');
    if(extra)d.anomaly=round(extra.x,3);
    d.observation=observation(p,d);
    return d;
  }
  function batch(s,p,d,i){
    if(!d?.points?.length)return [];
    const sample='測定'+(i+1)+'・'+tag(d);
    const base={thermal43:true,mode:d.mode,data:i,points:d.points,xlabel:d.xlabel||'温度 (K)',
      ylabel:d.ylabel||labels[d.mode],title:d.title||names[d.mode]+'・'+sample,
      observation:d.observation||observation(p,d)};
    if(d.crystal44&&d.mode==='mag'){
      const points=shielding(d);
      if(!points)return [];
      Object.assign(base,{crystal44:true,points,ylabel:'超伝導体積分率の目安 (%)',
        title:'超伝導体積分率の温度依存性・'+tag(d),
        observation:'常伝導状態の磁化を差し引いて、−ΔM/H から遮蔽率を求めた。最低温度で約'+Math.round(points[0][1])+'％。反磁場を無視した体積分率の目安だ。'});
    }
    if(p.figs.some(f=>f.title===base.title&&f.data!==i))base.title+='（測定'+(i+1)+'）';
    if(d.mode==='resist'&&globalThis.LabIdeas?.has(s,'slope'))combine(base,d);
    if(d.mode!=='ac'||!globalThis.LabIdeas?.has(s,'chiLoss')||
       !d.acQuadrature||d.acQuadrature.length!==d.points.length)return [base];
    const points=d.points.map(([t],k)=>[t,d.acQuadrature[k]]);
    return [base,{...base,derived:'chiLoss',key:'chiLoss:'+(d.rawId??i+1),points,
      title:'交流磁化率の実部と虚部・'+sample,ylabel:'χ″ (a.u.)',
      observation:d.noTransition?'虚部にもはっきりした山はない。':'実部が変わるところで、虚部に山が出ている。'}];
  }
  // The primary series stays R(T). The derivative is drawn from the same
  // acquisition, so a comparison, reanalysis or paper still sees one result.
  function combine(f,d){
    if(f.resistanceDerivative||d.mode!=='resist'||!(d.points?.length>=3))return;
    f.resistanceDerivative=true;
    if(f.title&&!f.title.includes('温度微分'))f.title=/^(電気)?抵抗(の温度依存性)?/.test(f.title)?
      f.title.replace(/^(電気)?抵抗(の温度依存性)?/,'電気抵抗と温度微分'):f.title+'・温度微分';
  }
  // Tag the live comparison when it is built. A talk or submitted edition
  // can then retain the reading it had before the player learned dR/dT.
  function resistanceCriterion(p,rows,s){
    // Degree and manuscript builders can also work with just the project.
    const learned=s?LabIdeas.has(s,'slope'):rows.every(r=>r.f?.resistanceDerivative||
      p.figs?.some(f=>f.resistanceDerivative&&p.data[f.data]===r.d));
    return learned?'peak':'onset';
  }
  function syncResistance(s){
    const m=s.m;
    for(const [pi,p] of (m.projects||[]).entries()){
      if(p.kind!=='resist'||!p.figs?.length||!p.data?.length)continue;
      const base=new Map(),extra=[];
      for(const f of p.figs){
        if(f.phase||f.sourceIndices||f.dataIndices||f.key?.startsWith('pair:')||f.originalSeries?.length>1)continue;
        const key=/^(single|slope):([0-9]+)$/.exec(f.key);
        const i=f.data??(key?p.data.findIndex((d,n)=>d.w===0&&(d.rawId??n+1)===Number(key[2])):-1);
        const d=p.data[i];
        if(d?.mode!=='resist'||!(d.points?.length>=3))continue;
        if(f.derived==='slope'||key?.[1]==='slope'||f.ylabel==='変化率'){
          extra.push([f,i]);continue;
        }
        if(f.derived)continue;
        base.set(i,f);
        combine(f,d);
      }
      if(!extra.length)continue;
      const redirects=new Map();
      for(const [f,i] of extra){
        const d=p.data[i],original=base.get(i);
        if(!original){
          Object.assign(f,{data:i,points:d.points,ylabel:d.ylabel||labels.resist,title:d.title,mode:'resist'});
          delete f.derived;delete f.originalSeries;delete f.key;
          combine(f,d);base.set(i,f);
          continue;
        }
        if(f.lv>original.lv){
          original.lv=f.lv;original.levelReason=f.levelReason;
          if(f.outcome)original.outcome=f.outcome;
        }
        if(f.edits)original.edits=Math.max(f.edits,original.edits||0);
        redirects.set(f,original);
      }
      if(redirects.size)remapFigures(m,p,pi,redirects);
    }
  }
  // Legacy saves indexed *figures*, not measurements. Compact the notebook
  // once and translate its references without touching measurement numbers.
  function remapFigures(m,p,pi,redirects){
    const old=p.figs;
    p.figs=old.filter(f=>!redirects.has(f));
    const at=old.map(f=>p.figs.indexOf(redirects.get(f)||f));
    const index=i=>at[i]??i;
    const ids=a=>[...new Set(a.map(index))];
    const seen=new Set();
    function overlay(o){
      if(!Array.isArray(o?.ids)||seen.has(o))return;
      seen.add(o);
      if(p.kind==='resist'&&o.ids.length&&o.ids.every(i=>redirects.has(old[i])))o.derivative=true;
      o.ids=ids(o.ids);
    }
    const ref=r=>{
      if(!r||seen.has(r))return;
      seen.add(r);
      overlay(r.overlay);
      if(Number.isInteger(r.index))r.index=index(r.index);
      if(Array.isArray(r.sourceFigures))r.sourceFigures=r.sourceFigures.map(index);
      if(Array.isArray(r.panels))r.panels=r.panels.map(index);
    };
    if(m.selection?.[pi])m.selection[pi]=ids(m.selection[pi]);
    for(const k of ['nextLead','refine'])if(p[k]!=null)p[k]=index(p[k]);
    for(const o of p.overlays||[])overlay(o);
    const compact=marks=>marks.filter((v,i)=>!redirects.has(old[i]));
    if(Array.isArray(p.slideFigMarks))p.slideFigMarks=compact(p.slideFigMarks);
    if(p.slideFocus)ref(p.slideFocus);
    if(p.nextExperiment?.figure!=null)p.nextExperiment.figure=index(p.nextExperiment.figure);
    for(const a of m.papers||[])if(a.project===pi){
      for(const f of a.figures||[])ref(f);
      for(const f of a.supplementFigures||[])if(f.project===pi)ref(f);
      ref(a.finding);
    }
    for(const t of [m.thesis,m.doc?.degree]){
      if(!t)continue;
      if(t.project===pi)ref(t.evidence);
      for(const r of [t.figure,t.evidence,...(t.slideFigures||[]),...(t.submittedFigures||[])])
        if(r?.project===pi)ref(r);
    }
    for(const ev of [...(m.meetings?.list||[]),...(m.talks||[])]){
      if(ev.project!==pi)continue;
      ref(ev.focus);ref(ev.fixed?.focus);
      for(const deck of [ev,ev.fixed])if(Array.isArray(deck?.figMarks))deck.figMarks=compact(deck.figMarks);
    }
    if(m.doc?.paperFollow?.project===pi)ref(m.doc.paperFollow);
    const displayed=new Set(),results=[];
    for(const q of m.queue||[]){
      if(q.figure?.project===pi)ref(q.figure);
      if(q.comparison?.manual&&q.comparison.project===pi)overlay(q.comparison);
      if(q.batch43&&q.figure?.project===pi){
        const k=q.figure.index;
        if(displayed.has(k))m.queue=m.queue.filter(o=>o!==q);
        else results.push(q);
        displayed.add(k);
      }
      for(const c of q.choices||[]){
        if(pi===m.active&&c.id?.startsWith('overlay:'))overlay(c.config);
        if(c.id==='paper:done:'+pi){
          q.paperPickerVersion=0;
          if(c.config?.original)c.config.original=ids(c.config.original);
        }
        if(pi===m.active&&/^(sci:(lead|refine)|overlay:pick):\d+$/.test(c.id))
          c.id=c.id.replace(/\d+$/,k=>String(index(+k)));
      }
    }
    results.forEach((q,j)=>{
      if(q.title)q.title=q.title.replace(/　\d+／\d+$/,results.length>1?'　'+(j+1)+'／'+results.length:'');
    });
  }
  // One sample, probe and setting per phase diagram. Repeated scans do not
  // inflate its coverage and finer scans replace coarser ones in place.
  function phase(s,p){
    const groups=new Map(),pressure=p.key==='pressure',af=p.key==='magnet';
    const archive=p.key==='continue'?s.m.projects[0]:null;
    for(const q of archive?[archive,p]:[p]){
      q.data.forEach((d,i)=>{
        if(!d.analyzed||d.outside||d.unknownField||!names[d.mode]||q!==p&&d.w!==0)return;
        if(!d.thermal43&&!inherited(p)&&!pressure&&p.key!=='synth')return;
        if(pressure&&d.pressureModel!==2)return;
        const x=pressure?d.pressure:d.field;
        if(!finite(x))return;
        const raw=d.w===0?s.research?.raw?.[i]:null;
        const limit=d.noTransition||raw?.noTransition;
        if(!limit&&!finite(d.tc))return;
        const sample=d.sample||'A',mode=d.mode;
        const key='phase:'+sample+(mode==='resist'?'':'|'+mode)+(pressure?'|field='+d.field+'|P2':'')+
          (p.rangeTest?'|range='+Number(!!d.fixedRange):'');
        if(!groups.has(key))groups.set(key,{rows:new Map(),sample,mode});
        const rows=groups.get(key).rows,prior=rows.get(x);
        const rank=d.refineGrid?2:d.fine?1:0;
        // The continuation can cite its own run. Prefer it over a B4
        // point at equal resolution, keeping ties within a notebook stable.
        const local=q===p;
        if(!prior||rank>prior.rank||rank===prior.rank&&local&&!prior.local)
          rows.set(x,{x,i,d,local,limit,rank});
      });
    }
    const list=[];
    for(const [key,{rows,sample,mode}] of groups){
      if(rows.size<3)continue;
      const sorted=[...rows.values()].sort((a,b)=>a.x-b.x);
      if(archive&&!sorted.some(r=>r.local&&r.d.w>0))continue;
      if(p.key!=='synth'&&!sorted.some(r=>r.d.thermal43))continue;
      const points=sorted.filter(r=>!r.limit).map(({x,d})=>[x,d.tc]);
      if(!points.length)continue;
      const limits=sorted.filter(r=>r.limit).map(({x,d})=>[x,d.points[0][0]]);
      const anomaly=sorted.filter(r=>!r.limit&&finite(r.d.anomaly)).map(({x,d})=>[x,d.anomaly]);
      const prior=p.figs.find(f=>f.key===key);
      const fineFields=sorted.filter(r=>r.rank).map(r=>r.x);
      const refined=prior&&sorted.some(r=>r.rank&&(!prior.fineFields?.includes(r.x)||
        r.rank===2&&!prior.extraFields?.includes(r.x)));
      const dataIndices=sorted.filter(r=>r.local).map(r=>r.i);
      // Replacing a B4 source needs a new live diagram even if no field
      // or precision changed. Do not mutate a previously selected edition.
      const replaced=archive&&prior&&dataIndices.length>(prior.dataIndices?.length||0);
      if(prior&&((prior.points||[]).some(([x])=>!rows.has(x))||
        !refined&&!replaced&&prior.points.length+(prior.limits?.length||0)>=rows.size))continue;
      const originalSeries=[{label:af?'反強磁性転移':'超伝導転移',points}];
      if(anomaly.length)originalSeries.push({label:'高温側の異常',points:anomaly});
      if(limits.length)originalSeries.push({label:'転移なし（測定下限）',points:limits});
      const label=pressure?(sample==='B'?'試料B・':'')+'圧力–温度相図':'試料'+sample+'・'+names[mode]+'の磁場–温度相図';
      list.push({thermal43:true,phase:true,key,
        title:label+(p.rangeTest?(key.endsWith('|range=1')?'・固定レンジ':'・自動レンジ'):''),
        xlabel:pressure?'圧力 (GPa)':'磁場 (T)',
        ylabel:limits.length||anomaly.length?'温度 (K)':'転移温度 (K)',points,originalSeries,
        fineFields,extraFields:sorted.filter(r=>r.rank===2).map(r=>r.x),limits,refined:!!(refined||prior?.refined),
        dataIndices,...(archive?{conditionCount:rows.size,archiveIndices:sorted.filter(r=>!r.local).map(r=>r.i)}:{}),measured:Math.max(...sorted.map(r=>r.d.w)),
        observation:limits.length?limits.map(([x])=>x+(pressure?' GPa':' T')).join('、')+'の印は、転移が見えなかった測定の下限温度だ。':
          pressure?'圧力を変えたときの転移温度を並べた。':'磁場ごとに転移温度を並べた。'});
    }
    return list;
  }
  function chart(p,f,s){
    if(!f?.thermal43)return;
    if(f.phase)return {name:f.title,kind:'phase',xLabel:f.xlabel,yLabel:f.ylabel,series:f.originalSeries};
    const d=p.data[f.data];if(!d?.points?.length)return;
    if(f.crystal44&&d.mode==='mag')return {name:f.title,kind:'single',xLabel:f.xlabel,
      yLabel:f.ylabel,pointsOnly:true,series:[{label:tag(d),points:f.points}],annotations:[]};
    const annotations=features(p,d);
    const g={name:f.title,kind:'single',xLabel:d.xlabel,yLabel:d.ylabel,pointsOnly:true,
      series:[{label:tag(d),points:d.points}],annotations,noTransition:!!d.noTransition};
    if((f.derived||f.resistanceDerivative)&&f.points?.length){
      const points=f.resistanceDerivative?AnalysisData.slopePoints(d.points):f.points;
      const up={points,yLabel:f.resistanceDerivative||f.derived==='slope'?'dR/dT (K⁻¹)':f.ylabel,annotations:[]};
      if(annotations.length&&points.length){
        const [x,y]=maxPoint(points);
        up.annotations.push({seriesIndex:0,label:'ピーク',x,y,note:'ピーク '+x+' K'});
      }
      g.upperPanel=up;
    }
    return g;
  }
  return {sampleLabel,capture,batch,phase,chart,resistanceCriterion,syncResistance,remapFigures,combine};
})();

