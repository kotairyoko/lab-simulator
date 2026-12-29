
// A manual comparison is a view of existing figures, not another measurement.
// Keep only project-local figure numbers and the selected scan in the save.
globalThis.MOverlay=(()=>{
  'use strict';
  const current=s=>s.m.projects[s.m.active];
  const limit=5;
  // The reader's reply and the plotted spectrum must refer to the same cut.
  const splitField=7;
  const names={resist:'電気抵抗',ac:'交流磁化率',mag:'磁化',arpes:'バンド分散',edc:'エネルギー分布曲線',spectrum:'NMRスペクトル',t1:'緩和率',
    t1fit:'回復曲線',chiLoss:'交流磁化率の虚部',t1t:'1/T₁T',splitT:'分裂幅',t1rate:'緩和率',knight:'ナイトシフト',linewidth:'線幅',slope:'スペクトルの微分'};
  const fields={field:'磁場',sample:'試料',direction:'測定方向',temperature:'温度',currentMA:'電流',pressure:'圧力',strain:'歪み',fixedRange:'記録レンジ'};
  function row(p,i,s,derivative=false){
    let f=p.figs[i];
    if(!f||f.phase||f.heatmap||f.dataIndices||/^(pair|phase):/.test(f.key)||!f.xlabel||!f.ylabel)return null;
    const d=p.data[f.data]||globalThis.MPaper?.sources(p,f)?.[0];
    if(!d||d.outside||d.unknownField||!names[d.mode])return null;
    if(d.beam44&&f.derived!=='edc')return null;
    // Old comparisons of dR/dT retain that observable after the two
    // source tiles have merged. Reconstruct it from the original samples.
    if(derivative){
      if(!f.resistanceDerivative||d.mode!=='resist')return null;
      f={...f,derived:'slope',originalSeries:null,points:AnalysisData.slopePoints(d.points),
        ylabel:'d(規格化抵抗)/dT (K⁻¹)'};
    }
    // B4 measurements first plotted in M1 retain their full scans in
    // the original notebook. Never pair raw magnetization with a fitted rate.
    const raw=d.w===0&&p.kind==='nmr'?s?.research?.raw?.[p.data.indexOf(d)]:null;
    const archive=raw&&(d.rawId==null||d.rawId===raw.id)?raw:null;
    // For spectra at several temperatures use the same cut as the phase
    // diagram at every temperature, even if the scan spacings differ.
    if(d.sweep43){
      const name=f.title.split('・')[0],group=['sweep43',d.sweepKind,f.derived||'single',f.xlabel,f.ylabel].join('|');
      if(d.scans&&(!f.derived||f.derived==='knightAxis')){
        const split=d.sweepKind==='splitting';
        const chart=MSweeps.chart(p,f,s);
        const lines=split?chart.series.filter((line,j)=>d.scans[j].field===splitField):
          [-5,5].map(currentMA=>chart.series[d.scans.findIndex(scan=>scan.currentMA===currentMA)]);
        if(lines.length!==(split?1:2)||lines.some(line=>!line))return null;
        return {i,f,d,name:name+(split?'（'+MScience.fieldLabel(splitField)+'）':'（±5 mA）'),group,lines,scans:new Map(),spectra:true};
      }
      return {i,f,d,name,group,lines:[{points:f.points,...(f.unresolved?.length?{unresolved:f.unresolved}:{})}],scans:new Map()};
    }
    const reference=d.referenceMHz??archive?.referenceMHz;
    const kind=f.derived||f.key?.split(':')[0];
    const name=kind==='slope'&&d.mode==='resist'?'電気抵抗の変化率':
      f.ylabel==='変化率'?'変化率':f.xlabel==='回復時間 (s)'?'回復曲線':names[kind]||names[d.mode];
    const record=d.temperatureScans?.length?d:archive;
    const lines=f.originalSeries?.length?f.originalSeries:
      !kind&&record?.temperatureScans?.length?AnalysisData.rawSeries(record):[{points:f.points}];
    if(lines.some(line=>!line.points?.length))return null;
    const scans=new Map();
    for(const line of lines){
      const k=line.temperatureK??Number(line.label?.match(/^([0-9.]+) K$/)?.[1]);
      if(Number.isFinite(k))scans.set(k,line);
    }
    // Multiple branches of K(T) are part of the same trace. Multiple
    // spectra or recovery scans must instead agree on a single temperature.
    if(lines.length>1&&!lines.every(l=>l.branch)&&scans.size!==lines.length)return null;
    const group=[d.mode,f.xlabel,f.ylabel,scans.size?'scan':'curve'].join('|');
    return {i,f,d,name,group,lines,scans,reference};
  }
  const sameMaterial=(a,b)=>globalThis.MDiscovery?.compatible?.(a,b)!==false;
  function compatible(rows){
    if(!rows.length||rows.length>limit||!rows.every(r=>r&&r.group===rows[0].group&&sameMaterial(r.d,rows[0].d)))return false;
    if(new Set(rows.map(r=>r.d)).size!==rows.length)return false;
    return !rows[0].scans.size||temperatures(rows).length>0;
  }
  function temperatures(rows){
    return [...rows[0].scans.keys()].filter(t=>rows.every(r=>r.scans.has(t))).sort((a,b)=>a-b);
  }
  function sources(p,s,derivative=false){
    return p.figs.map((f,i)=>row(p,i,s,derivative)).filter(Boolean);
  }
  function candidates(rows){
    const groups=new Map(),out=[];
    for(const r of rows){
      const others=groups.get(r.group)||[];
      others.push(r);groups.set(r.group,others);
    }
    for(const group of groups.values())for(const r of group)
      if(group.some(a=>a!==r&&compatible([r,a])))out.push(r);
    return out.sort((a,b)=>a.i-b.i);
  }
  // Several plots may come from a single analysis. Count measurements,
  // not plots, and point to a matching unanalysed run when one is available.
  function missingSource(p,rows){
    if(!rows.length)return 'このテーマで、別々の測定から同じ種類の図を2枚そろえよう。';
    const runs=new Set(rows.map(r=>r.d));
    const modes=new Set(rows.map(r=>r.d.mode));
    const pending=p.data.findIndex(d=>!d.analyzed&&!d.outside&&!d.unknownField&&
      !runs.has(d)&&rows.some(r=>r.d.mode===d.mode&&sameMaterial(r.d,d)));
    if(pending>=0)return '測定'+(pending+1)+'が未解析。先に解析して、同じ種類の図をそろえよう。';
    if(runs.size>modes.size)return '同じ物質で、縦軸と横軸がそろう図を2枚用意しよう。';
    if(modes.size>1)return '測定量が違う図は重ねられません。どちらかをもう一度測定・解析しよう。';
    const d=rows[0].d;
    if(d.beam44)return '同じ物質でもう一度測定・解析し、エネルギー分布の図を2枚そろえよう。';
    const what=d.mode==='t1'?'T₁':names[d.mode];
    return what+'をもう一度測定・解析しよう。別々の測定から同じ種類の図が2枚必要です。';
  }
  function actions(s){
    if(current(s)?.kind==='theory')return [];
    const p=current(s);
    if(!p)return [];
    const rows=sources(p,s);
    const disabled=candidates(rows).length?'':missingSource(p,rows);
    return [{id:'overlay:open',group:'analysis',free:true,commitWeeks:1,label:'比較図を作る',
      desc:disabled?'':'同じ軸の図を2〜'+limit+'枚重ねる。保存するまで週は進まない。',disabled}];
  }
  const unit={strain:'%',pressure:' GPa',currentMA:' mA',temperature:' K',field:' T'};
  function comparisonSettings(data){
    const keys=data[0].mode==='arpes'?['direction','temperature']:['sample','field','pressure','strain','currentMA','fixedRange'];
    const settings=data.map(d=>MScience.conditionKey(d).split('|').slice(1));
    const axes=keys.filter((k,i)=>new Set(settings.map(values=>values[i])).size>1);
    return {keys,settings,axes};
  }
  function conditionValue(k,v){
    if(k==='fixedRange')return v==='true'?'固定レンジ':'自動レンジ';
    return k==='sample'?'試料'+v:k==='direction'?v:k==='field'?MScience.fieldLabel(+v):v+unit[k];
  }
  // A saved title summarises the set of measurements, in sorted order.
  // Keep it intact for talks and citation history. The picker instead
  // attaches the actual conditions to each source, including repeat runs.
  function leadLabels(p,f){
    const data=f.sourceIndices.map(i=>p.data[i]);
    if(!data.length)return [];
    const sweep=data[0].sweep43;
    const {keys,settings,axes}=sweep?{}:comparisonSettings(data);
    const mixed=data.some(d=>!!d.fine!==!!data[0].fine);
    const grid=data.some(d=>d.refineGrid)&&data.every(d=>d.mode==='resist');
    return data.map((d,i)=>{
      const parts=sweep?[d.temperature+' K']:keys.flatMap((k,j)=>
        !settings[i][j]||k==='fixedRange'&&!axes.includes(k)&&!d.fixedRange?[]:[conditionValue(k,settings[i][j])]);
      const figure=p.figs[f.sourceFigures[i]];
      const angle=figure.angle??d.angle;
      if(figure.derived==='edc'&&Number.isFinite(angle))parts.push('放出角'+angle+'°');
      if(mixed)parts.push(d.fine?'高精度':'標準');
      if(grid&&figure.points?.length)parts.push(figure.points.length+'点');
      return '図'+(f.sourceFigures[i]+1)+(parts.length?'　'+parts.join('・'):'');
    });
  }
  // Titles in old notebooks are also citation keys. Render the source
  // figure and its actual settings together without rewriting those keys.
  function displayTitle(p,item,s){
    const ids=item?.sourceFigures||item?.ids;
    if(!p?.figs||!p.data||p.kind==='theory'||item?.theory||!Array.isArray(ids)||ids.length<2)return item?.title;
    const derivative=item.derivative??p.overlays?.[item.overlay]?.derivative;
    const rows=ids.map(i=>row(p,i,s,derivative));
    if(!compatible(rows))return item.title;
    const indices=rows.map(r=>p.data.indexOf(r.d));
    if(item.sourceIndices&&indices.some((i,j)=>item.sourceIndices[j]!==i))return item.title;
    const labels=leadLabels(p,{sourceFigures:ids,sourceIndices:indices});
    return rows[0].name+'の比較'+(item.temp!=null?'・'+item.temp+' K':'')+'　'+labels.join(' ／ ');
  }
  // Older saves embed the notebook title in dialogue, menu hints and
  // their logs. Only expand exact citations. Never guess between projects.
  function displayReference(s,text,project){
    if(!text?.includes('（図')||!s.m)return text;
    const titles=new Map();
    for(const p of project?[project]:s.m.projects||[]){
      if(p.kind==='theory')continue;
      for(const o of p.overlays||[]){
        if(!o.title||!text.includes(o.title))continue;
        const value=displayTitle(p,o,s);
        titles.set(o.title,titles.has(o.title)&&value!==titles.get(o.title)?o.title:value);
      }
    }
    for(const [key,value] of [...titles].sort((a,b)=>b[0].length-a[0].length)){
      if(value!==key)text=text.replaceAll(key,()=>value);
    }
    return text;
  }
  function leadPreview(p,f,s){
    const selection={ids:f.sourceFigures,title:f.title,temp:f.temp,tcCriterion:f.tcCriterion,derivative:p.overlays[f.overlay].derivative};
    const rows=selection.ids.map(i=>row(p,i,s,selection.derivative));
    if(!compatible(rows)||rows.some(r=>r.scans.size&&!r.scans.has(f.temp)))return;
    const graph=chartRows(p,selection,s,rows);
    if(!graph)return;
    const observable=graph.currentGroups?rows[0].f.title.split('・')[0]:rows[0].name;
    const name=observable+'の比較'+(f.temp!=null?'・'+f.temp+' K':'');
    const labels=leadLabels(p,f);
    // Use the rendered source identifiers. The stacked current sweeps sort
    // by temperature and draw the same sources once for each polarity.
    const bySource=new Map(f.sourceIndices.map((id,i)=>[id+1,labels[i]]));
    const legendLabels=graph.series.map(line=>{
      const label=bySource.get(line.sourceId);
      const branch={low:'低周波側',high:'高周波側',single:'単一'}[line.branch];
      return branch?label+'・'+branch:label;
    });
    return {name,graph,legendLabels};
  }
  function conditions(keys,settings,axes,precision){
    if(axes.length>1)return axes.map(k=>fields[k]).join('・')+'を変更';
    const fixed=keys.flatMap((k,i)=>{
      const v=settings[0][i];
      if(!v||axes.includes(k)||k==='fixedRange')return [];
      return [conditionValue(k,v)];
    });
    if(!axes.length)return [...fixed,precision||'同条件'].join('・');
    const k=axes[0],xs=[...new Set(settings.map(v=>v[keys.indexOf(k)]))].filter(Boolean);
    if(xs.length<2)return fields[k]+'の記録を確認';
    const varied=k==='sample'?'試料'+xs.sort().join('と'):k==='direction'?xs.join('／'):
      k==='fixedRange'?'固定・自動レンジ':fields[k]+' '+xs.sort((a,b)=>a-b).join('／')+unit[k];
    return [...fixed,varied].join('・');
  }
  // A denser grid at the same precision is a replication. Show the
  // actual counts in notebook order, including when the player reverses it.
  function gridCounts(rows){
    if(!rows.some(r=>r.d.refineGrid)||!rows.every(r=>r.d.mode==='resist'&&!r.f.derived&&r.f.points?.length))return;
    const counts=rows.map(r=>r.f.points.length);
    return new Set(counts).size>1?counts:null;
  }
  function gridPair(p,a,b){
    const pair=[row(p,a),row(p,b)];
    return compatible(pair)&&gridCounts(pair);
  }
  function precisionLabel(rows){
    const base=rows[0].d;
    if(rows.every(r=>MScience.samePrecision(base,r.d)))return '';
    return rows.some(r=>!!r.d.fine!==!!base.fine)?'標準と高精度':'測定点の刻みを変更';
  }
  const gridQuestion='温度の刻みを変えても、抵抗が変化する温度は同じかな。';
  function gridDetail(rows,counts,sampling){
    const points=sampling||rows.map((r,i)=>'図'+(r.i+1)+'は'+counts[i]+'点').join('、')+'。';
    if(rows.every(r=>r.d.noTransition))return points+(rows.length===2?'どちらにも':'どの図にも')+
      '転移は見えない。測定下限と検出感度を確かめよう。測定点を間引いても結論は変わらないかな。';
    return sampling||points+gridQuestion;
  }
  function describe(rows,temp){
    const precision=precisionLabel(rows);
    const sampling=precision?rows.map(({i,d,lines,scans})=>{
      const n=(scans.get(temp)||lines[0])?.points?.length;
      return '図'+(i+1)+'は'+(d.fine?'高精度':'標準')+(n?'（'+n+'点）':'');
    }).join('、')+'。共通の測定範囲で比べよう。':'';
    if(rows[0].d.sweep43){
      const ts=[...new Set(rows.map(r=>r.d.temperature))].sort((a,b)=>a-b);
      const title=rows[0].name+'の比較（図'+rows.map(r=>r.i+1).join('・')+'）　'+ts.join('／')+' K'+(precision?'・'+precision:'');
      const detail=precision?sampling:ts.length>1?'温度の違う測定を同じ軸で比べた。':'同じ温度で繰り返した測定を比べた。';
      return {ids:rows.map(r=>r.i),title,detail,...(ts.length>1?{comparison:{axis:'temperature',labels:ts.map(t=>t+' K')}}:{})};
    }
    const {keys,settings,axes}=comparisonSettings(rows.map(r=>r.d));
    const label=axes.map(k=>fields[k]).join('・');
    const counts=!axes.length&&gridCounts(rows);
    const detail=counts?gridDetail(rows,counts,precision==='標準と高精度'?sampling:''):precision?sampling:
      !axes.length?'同じ条件の測定を重ねた。差が出たところは、繰り返しても同じかな。':
      axes.length===1?label+'を変えると、どのあたりから差が出るだろう。':
      label+'が違う。どれが効いたのかを確かめるには、一つずつ変えてみよう。';
    const title=rows[0].name+'の比較'+(temp!=null?'・'+temp+' K':'')+'（図'+rows.map(r=>r.i+1).join('・')+'）　'+conditions(keys,settings,axes,precision)+(precision&&axes.length?'・'+precision:'')+
      (counts?'・'+counts.join('点／')+'点':'');
    const item={ids:rows.map(r=>r.i),temp,title,detail};
    if(rows[0].f.derived==='slope'&&rows[0].d.mode==='resist')item.derivative=true;
    // Use the venue's existing controlled-comparison questions only for
    // a single changing parameter, with all cited values actually known.
    const axis=axes[0],units={direction:'',temperature:' K',currentMA:' mA',strain:'%',fixedRange:'',...(rows[0].d.mode==='spectrum'?{field:' T'}:{})};
    if(axes.length===1&&axis in units&&rows[0].f.ylabel!=='変化率'){
      const values=[...new Set(settings.map(v=>v[keys.indexOf(axis)]))];
      if(values.every(Boolean))item.comparison={axis,labels:values.map(v=>axis==='fixedRange'?(v==='true'?'固定':'自動'):v+units[axis])};
    }
    return item;
  }
  // A manual overlay uses the source levels directly. No new analysis roll.
  function sumGrade(levels,label='元の図の合計 '){
    const lv=levels.reduce((sum,n)=>sum+n,0);
    return MScience.limitGrade({lv,levelReason:label+levels.join(' ＋ ')+' ＝ Lv.'+lv},15);
  }
  function grade(p,ids,expId=null){
    if(!ids||ids.length+Number(expId!=null)<2)return null;
    if(p?.kind==='theory')return MTheory.comparisonGrade(p,{ids,expId});
    const levels=ids.map(i=>p?.figs[i]?.lv);
    return levels.every(Number.isFinite)?sumGrade(levels):null;
  }
  // Map saved overlays to manuscript panels without creating extra raw data,
  // thesis figures or slide results. Recompute the caption and level from the
  // component figures until the manuscript takes its own snapshot.
  function paperFigures(p,s){
    if(p.kind==='theory')return MTheory.paperFigures(p);
    return (p.overlays||[]).flatMap(({ids,temp,derivative},overlay)=>{
      if(!Array.isArray(ids)||ids.length<2)return [];
      const rows=ids.map(i=>row(p,i,s,derivative));
      if(!compatible(rows)||rows.some(r=>r.scans.size&&!r.scans.has(temp)))return [];
      const {f,d}=rows[0],kind=MPaper.observable(f);
      return [{key:'overlay:'+overlay,overlay,title:describe(rows,temp).title,...(d.beam44?{beam44:true}:{}),
        ...grade(p,ids),
        mode:d.mode,ylabel:f.ylabel,temp,
        ...(d.mode==='resist'&&f.ylabel==='規格化抵抗'?{tcCriterion:MThermal.resistanceCriterion(p,rows,s)}:{}),
        derived:kind==='single'?undefined:kind,sourceFigures:[...ids],sourceIndices:rows.map(r=>p.data.indexOf(r.d))}];
    });
  }
  function chart(p,selection,s){
    if(p.kind==='theory'){
      // A name can recur after a second measurement. Keep the reference
      // from the manuscript and use a title only for legacy snapshots.
      const item=p.overlays[selection.overlay]||p.overlays.find(x=>x.title===selection.title)||selection;
      const rows=MTheory.overlayRows(p,item);
      if(!rows.length)return null;
      const thRows=rows.map(({label,points,output,experiment,ok,recheck,conditions,xlabel,ylabel,kind87,diagram,gapMap,branches,kF,discovery,specialName,measurementLimit,minimumT,fieldTc})=>
        ({label,points,output,experiment,ok,recheck,conditions,xlabel,ylabel,kind87,diagram,gapMap,branches,kF,discovery,specialName,measurementLimit,minimumT,fieldTc}));
      return {name:item.title,kind:'single',xLabel:rows[0].xlabel,yLabel:rows[0].ylabel,series:rows.map(d=>({label:d.label,points:d.points})),thRows};
    }
    const rows=selection.ids.map(i=>row(p,i,s,selection.derivative)),temp=selection.temp;
    if(!compatible(rows)||rows.some(r=>r.scans.size&&!r.scans.has(temp)))return null;
    return chartRows(p,selection,s,rows);
  }
  function chartRows(p,selection,s,rows){
    const temp=selection.temp;
    const first=rows[0].f;
    if(rows[0].spectra){
      if(rows[0].d.sweepKind==='current'){
        // Stacked traces render from the bottom up. Keep the same temperature
        // order on both polarities without changing the saved figure order.
        const ordered=rows.slice().sort((a,b)=>a.d.temperature-b.d.temperature||b.i-a.i);
        const temps=[...new Set(ordered.map(r=>r.d.temperature))];
        const series=[0,1].flatMap(j=>ordered.map(({lines,d,i})=>{
          const line=lines[j],temp=d.temperature+' K';
          const repeated=ordered.filter(r=>r.d.temperature===d.temperature).length>1;
          return {...line,label:temp+'・'+line.label+'（図'+(i+1)+'）',sourceId:p.data.indexOf(d)+1,
            rowLabel:repeated?temp+' 図'+(i+1):temp,colorIndex:temps.indexOf(d.temperature)};
        }));
        return {name:selection.title,kind:'single',xLabel:first.xlabel,yLabel:first.ylabel,series,
          currentGroups:true,stacked:true,compactLegend:true,annotations:[]};
      }
      const series=rows.flatMap(({lines,d,i})=>lines.map(l=>({...l,
        label:d.temperature+' K・'+l.label+'（図'+(i+1)+'）',rowLabel:d.temperature+' K 図'+(i+1),
        sourceId:p.data.indexOf(d)+1})));
      return {name:selection.title,kind:'single',xLabel:first.xlabel,yLabel:first.ylabel,series,
        stacked:true,compactLegend:true,annotations:[]};
    }
    const xLabel=first.xlabel;
    const counts=gridCounts(rows);
    const series=rows.flatMap(({i,d,f,lines,scans})=>(scans.size?[scans.get(temp)]:lines).map(l=>{
      const branch={low:'低周波側',high:'高周波側',single:'単一'}[l.branch];
      const angle=f.angle??d.angle;
      const cut=f.derived==='edc'&&Number.isFinite(angle)?'・放出角'+angle+'°':'';
      const label='図'+(i+1)+'　'+f.title.replace(/^[^・]+・/,'')+cut+(branch?'・'+branch:'')+(counts?'・'+l.points.length+'点':'');
      return {...l,label,sourceId:p.data.indexOf(d)+1};
    }));
    const branches=series.some(l=>l.branch)?{kind:'pair',comparisonCategory:'knight',sourceIds:rows.map(r=>p.data.indexOf(r.d)+1)}:{};
    const graph={name:selection.title,series,xLabel,yLabel:first.ylabel,...branches,
      pointsOnly:!!first.sweep43||series.some(l=>l.branch)||first.ylabel.includes('1/T₁'),
      recoveryFitVersion:series.every(l=>l.fitPoints?.length)?1:undefined};
    if(rows[0].d.mode==='resist'&&first.ylabel==='規格化抵抗'&&!selection.derivative){
      graph.tcCriterion=selection.tcCriterion||MThermal.resistanceCriterion(p,rows,s);
      if(series.length===1&&graph.tcCriterion==='peak')graph.resistanceDerivative=true;
      return graph;
    }
    const records=rows.map(({d,reference})=>({field:d.field??d.fieldT,referenceMHz:reference}));
    const scaled=AnalysisData.nmrComparison(graph,records);
    if(p.kind==='nmr'&&xLabel==='温度 (K)')return MSpectra.annotateTemperatures(p,scaled,rows.map(r=>p.data.indexOf(r.d)));
    if(scaled!==graph||xLabel!=='周波数 (MHz)'||new Set(records.map(d=>d.field)).size<2)return scaled;
    // Legacy frequency derivatives retain their offset axis in MHz.
    const refs=AnalysisData.fieldReferences(records);
    if(refs&&series.length===refs.length)return {...graph,xLabel:'基準周波数からの差 (MHz)',
      series:series.map((l,i)=>({...l,points:l.points.map(([x,y])=>[x-refs[i],y])}))};
    // Older single-sweep records can lack a reference. Keep their measured
    // midpoint alignment only if every trace resolves a doublet.
    const offset=first.ylabel.includes('強度')&&series.map(l=>{
      const peaks=AnalysisData.spectrumPeaks(l.points);
      return peaks.length===2?(peaks[0].x+peaks[1].x)/2:null;
    });
    if(!offset||!offset.every(Number.isFinite))return graph;
    return {...graph,xLabel:'二本の中心からの差 (MHz)',series:series.map((l,i)=>({...l,
      points:l.points.map(([x,y])=>[x-offset[i],y])}))};
  }
  // Read the traces at the selected temperature. Never infer a peak count
  // or an alignment rule from another scan at the same field.
  function peakInfo(p,selection,s){
    if(!selection?.ids?.length)return;
    const charted=chart(p,selection,s);
    if(!charted||!charted.yLabel?.includes('強度')||!(charted.xLabel===AnalysisData.frequencyRatio||charted.xLabel?.includes('MHz')))return;
    const counts=charted.series.map(v=>AnalysisData.spectrumPeaks(v.points).length);
    return {temp:selection.temp,counts,axis:charted.xLabel};
  }
  function same(a,b){
    return Array.isArray(a?.ids)&&!!a.derivative===!!b.derivative&&a.temp===b.temp&&a.ids.length===b.ids.length&&a.ids.every(i=>b.ids.includes(i));
  }
  function pageOf(pool,page=0){
    const size=5;
    page=Math.max(0,Math.min(page,Math.floor(Math.max(0,pool.length-1)/size)));
    const start=page*size,visible=pool.slice(start,start+size);
    function nav(config){
      const links=[];
      if(start>0)links.push({id:'overlay:prev',label:'前の5件',config:{...config,page:page-1}});
      if(start+size<pool.length)links.push({id:'overlay:next',label:'次の5件',config:{...config,page:page+1}});
      return links;
    }
    return {start,visible,page,nav};
  }
  function reuse(s,page=0){
    const p=current(s),saved=paperFigures(p,s),start=page*5;
    const choices=saved.slice(start,start+5).map(f=>({
      id:'overlay:edit:'+f.overlay,label:f.title,config:{ids:f.sourceFigures,temp:f.temp,derivative:p.overlays[f.overlay].derivative,expId:p.overlays[f.overlay].expId}
    }));
    if(page>0)choices.push({id:'overlay:reuse:prev',label:'前の5件',config:{page:page-1}});
    if(saved.length>start+5)choices.push({id:'overlay:reuse:next',label:'次の5件',config:{page:page+1}});
    choices.push({id:'overlay:reset',label:'最初から選ぶ',config:{}},{id:'overlay:cancel',label:'解析・文献に戻る'});
    MX.ask(s,'me','どの比較図をもとにしよう？　組み合わせを変えても、前の図はそのまま残しておける。',choices,'room','保存した比較図').overlayPick=true;
  }
  function pick(s,{ids=[],temp,page=0,derivative=false}={}){
    const p=current(s),rows=ids.map(i=>row(p,i,s,derivative));
    if(ids.length&&!compatible(rows))return;
    const temps=rows.length?temperatures(rows):[];
    if(!temps.includes(temp))temp=temps[0];
    const choices=[],add=(id,label,config,desc='')=>{
      if(derivative&&config?.ids?.length)config.derivative=true;
      choices.push({id:'overlay:'+id,label,config,desc});
    };
    const pool=candidates(sources(p,s,derivative)).filter(r=>!ids.length||ids.includes(r.i)||compatible([...rows,r]));
    const part=pageOf(pool,page);page=part.page;
    const chosen=ids.length?describe(rows,temp):null;
    const saved=chosen&&p.overlays?.some(v=>same(v,chosen));
    if(!ids.length&&!page&&p.overlays?.length)add('reuse','保存した比較図から選び直す',{page:0});
    if(ids.length>=2&&!saved)add('save','この比較図を保存する（1週）',{project:s.m.active,ids,temp});
    if(saved)add('cancel','解析・文献に戻る');
    const visible=part.visible;
    if(ids.length===1)visible.sort((a,b)=>Number(ids.includes(a.i))-Number(ids.includes(b.i)));
    const showGrid=pool.some(r=>r.d.mode==='resist'&&r.d.refineGrid);
    for(const {i,f,d} of visible){
      const remove=ids.includes(i);
      const points=showGrid&&d.mode==='resist'&&!f.derived&&f.points?.length?'測定点 '+f.points.length+'点':'';
      const next=remove?ids.filter(j=>j!==i):[...ids,i];
      // The filtered last page might contain only the first selected figure.
      add('pick:'+i,(remove?'選択中　':'')+'図'+(i+1)+'　'+f.title,
        {ids:next,temp,page:next.length===1?0:page},[points,remove?'もう一度選ぶと外す':''].filter(Boolean).join('　'));
    }
    choices.push(...part.nav({ids,temp,...(derivative?{derivative:true}:{})}));
    if(temps.length>1)for(const dir of [-1,1]){
      const t=temps[temps.indexOf(temp)+dir];if(t!=null)add('temp:'+dir,t+' Kで見る',{ids,temp:t,page});
    }
    if(ids.length)add('reset','選び直す',{});
    if(!saved)add('cancel','解析・文献に戻る');
    const msg=ids.length?'図'+ids.map(i=>i+1).join('・')+'を選択中。'+(saved?'この組み合わせは保存済み。図を入れ替えて、別の条件でも比べてみよう。':
      ids.length===1?'同じ軸で比べられる図を、あと1〜'+(limit-1)+'枚選ぼう。':chosen.detail):
      'どの図を重ねよう？　最初の1枚を選ぶと、同じ軸で比べられる図が残る。';
    const q=MX.ask(s,'me',msg,choices,'room','比較図を作る');
    q.overlayPick=true;
    if(chosen)q.comparison={project:s.m.active,manual:true,...chosen,title:ids.length===1?rows[0].f.title+(temp!=null?'・'+temp+' K':''):chosen.title};
  }
  function choose(s,id,config){
    if(id==='overlay:cancel')return;
    if(id.startsWith('overlay:reuse'))return reuse(s,config.page);
    if(current(s)?.kind==='theory'){
      if(id!=='overlay:save')return MTheory.pickComparison(s,config);
      return;
    }
    if(id!=='overlay:save')return pick(s,config);
    // A save is the only weekly action. Keep the menu and all previews free,
    // and never reserve a week for an invalid or already-saved selection.
    const m=s.m,p=current(s);
    if(m.stage!=='plan'||m.done||m.force||m.life?.shopping||!p||!Array.isArray(config?.ids))return;
    if(!config.ids.every(Number.isInteger)||(config.project!=null&&config.project!==m.active))return;
    const rows=config.ids.map(i=>row(p,i,s,config.derivative));
    if(rows.length<2||!compatible(rows)||p.overlays?.some(v=>same(v,config)))return;
    if(config.temp!=null&&!rows[0].scans.has(config.temp))return;
    const item=describe(rows,config.temp);
    if(!chart(p,item,s))return;
    MX.beginAction(s,'overlay:save','比較図を作る','analysis');
    (p.overlays??=[]).push(item);
    const q=MX.say(s,'me','比較図を研究ノートに残した。これで発表の主図や原稿の図に使える。','room','比較図を保存');
    q.plotGrade=grade(p,item.ids);
    q.comparison={project:s.m.active,manual:true,...item};q.plotResult=true;
  }
  // Only repair notebook captions, leaving already submitted editions intact.
  function restorePrecision(s){
    for(const p of s.m.projects){
      if(p.kind==='theory')continue;
      for(const saved of p.overlays||[]){
        const grid=saved.detail?.endsWith(gridQuestion);
        if(!(grid||saved.title?.includes('同条件'))||!Array.isArray(saved.ids)||saved.ids.length<2)continue;
        const rows=saved.ids.map(i=>row(p,i,s,saved.derivative));
        if(!rows.every(Boolean)||!compatible(rows))continue;
        if(grid){
          if(rows.every(r=>r.d.noTransition))saved.detail=describe(rows,saved.temp).detail;
        }else if(precisionLabel(rows)){
          const {title,detail}=describe(rows,saved.temp);
          Object.assign(saved,{title,detail});
        }
      }
    }
  }
  return {restorePrecision,displayReference,displayTitle,leadLabels,leadPreview,limit,splitField,pageOf,sumGrade,grade,gridPair,actions,doAction:s=>pick(s),choose,chart,peakInfo,paperFigures};
})();

