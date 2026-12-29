
// Compare measurements on the player's figures. No hidden transition parameters,
// RNG draws or new copies of point arrays in the save.
globalThis.MDiscovery=(()=>{
  'use strict';
  const finite=Number.isFinite;
  const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
  const signed=x=>(x>0?'＋':'')+String(x).replace('-','−');
  const fmt=(x,d=2)=>x.toFixed(d).replace('-','−');
  // Archived measurements retain their original specimen and phase diagram.
  // Only compare runs on the same version of a changed research material.
  const compatible=(a,b)=>!!a&&!!b&&!!a.beam44===!!b.beam44&&(!a.beam44||a.material44===b.material44)&&
    !!a.crystal44===!!b.crystal44&&(a.pressureModel===2)===(b.pressureModel===2)&&
    !!a.sweep43===!!b.sweep43&&(a.strainModel===2)===(b.strainModel===2)&&(a.material==='nematic')===(b.material==='nematic');
  const names={field:'磁場',sample:'試料',pressure:'圧力',strain:'歪み',currentMA:'電流',
    direction:'測定方向',temperature:'温度',fixedRange:'記録レンジ',repeat:'再現性',mode:'抵抗と磁化'};
  function label(r,axis){
    const {sample,field,pressure,strain,currentMA,direction,temperature,fixedRange,mode}=r.c;
    return {field:MScience.fieldLabel(field),sample:'試料'+sample,pressure:pressure+' GPa',strain:signed(strain)+'%',
      currentMA:signed(currentMA)+' mA',direction,temperature:temperature+' K',fixedRange:fixedRange?'固定':'自動',
      mode:mode==='mag'?'磁化':'抵抗',repeat:'測定'+(r.i+1)}[axis];
  }
  function row(p,i){
    const d=p.data[i];
    if(!d?.analyzed||d.outside||!Number.isInteger(i))return null;
    const mode=d.mode??d.nmrMode??d.method;
    if(!['resist','mag','ac','spectrum','t1','arpes'].includes(mode))return null;
    const c={mode,field:d.field??d.fieldT,sample:d.sample,pressure:d.pressure,
      strain:d.strain,currentMA:d.currentMA,fixedRange:!!d.fixedRange};
    if(mode==='arpes'){
      const old=d.title?.match(/(Γ–M|Γ–X|X–M)・([0-9.]+) K/);
      c.direction=d.direction??old?.[1];
      c.temperature=d.temperature??Number(old?.[2]);
      if(!c.direction||!finite(c.temperature))return null;
    }else if(!finite(c.field)||mode==='mag'&&!(c.field>0))return null;
    if(['resist','mag'].includes(mode)&&!c.sample)return null;
    const required={current:'currentMA',pressure:'pressure',piezo:'strain'}[p.key];
    if(required&&!finite(c[required]))return null;
    // The undergraduate notebook also has recovery curves vs. time. Those
    // must never be plotted as relaxation rates vs. temperature.
    let points=d.points;
    if(mode==='t1'&&(d.w===0||/回復時間|待ち時間/.test(d.xlabel))){
      const fitted=p.figs?.find(f=>f.key==='t1rate:'+(d.rawId??i+1));
      if(fitted?.xlabel!=='温度 (K)')return null;
      points=fitted.points;
    }
    if(mode==='spectrum'&&d.temperatureScans?.length)c.scanT=d.temperatureScans[0].temperatureK;
    if(mode==='spectrum'&&(d.originalSeries||d.w===0)){
      const scans=d.originalSeries||p.figs?.find(f=>f.key==='single:'+(d.rawId??i+1))?.originalSeries;
      const cold=scans?.find(line=>line.points?.length);
      const t=cold?.temperatureK??Number(cold?.label?.match(/^([0-9.]+) K$/)?.[1]);
      if(!finite(t))return null;
      c.scanT=t;
      points=cold.points;
    }
    if(!Array.isArray(points)||points.length<3||!points.every((a,j)=>Array.isArray(a)&&a.length===2&&
      a.every(finite)&&(j===0||a[0]>points[j-1][0])))return null;
    return {d,c,points,i};
  }
  function difference(a,b){
    if(!compatible(a.d,b.d))return null;
    const keys=Object.keys({...a.c,...b.c}).filter(k=>a.c[k]!==b.c[k]);
    if(!keys.length)return 'repeat';
    if(keys.length===2&&MScience.crystalPair(a.d,b.d))return 'mode';
    if(keys.length!==1||!names[keys[0]])return null;
    const k=keys[0];
    if(a.c[k]==null||b.c[k]==null)return null;
    if(k==='mode'&&![a,b].every(r=>['mag','resist'].includes(r.c.mode)))return null;
    return k;
  }
  function crossing(points,target){
    if(points[0][1]>=target||points.at(-1)[1]<=target)return null;
    const hits=points.slice(1).flatMap(([x,y],i)=>{
      const [u,v]=points[i];
      return v<target&&y>=target?[u+(target-v)*(x-u)/(y-v)]:[];
    });
    return hits.length===1?hits[0]:null;
  }
  // Fit two straight arms of R(T) for the magnetic sample. Reject a nearly
  // straight line, a poor intersection, or a kink outside the sweep.
  function kink(points){
    const fit=ps=>{
      const x=mean(ps.map(p=>p[0])),y=mean(ps.map(p=>p[1]));
      const slope=mean(ps.map(([u,v])=>(u-x)*(v-y)))/mean(ps.map(([u])=>(u-x)**2));
      const b=y-slope*x;
      return {slope,b,error:ps.reduce((sum,[u,v])=>sum+(v-b-u*slope)**2,0)};
    };
    const base=fit(points),min=Math.max(4,Math.floor(points.length*.2));
    let best=null;
    for(let j=min;j<=points.length-min;j++){
      const a=fit(points.slice(0,j)),b=fit(points.slice(j));
      const t=(a.b-b.b)/(b.slope-a.slope),error=a.error+b.error;
      if(!finite(t)||t<points[j-3][0]||t>points[j+2][0]||error>=.65*base.error)continue;
      if(!best||error<best.error)best={t,error};
    }
    return best?.t;
  }
  // Fitting the bowl is less sensitive to a single noisy point than taking
  // its minimum. A positive curvature and a vertex within the scan are required.
  function band(points){
    const mx=mean(points.map(([x])=>x)),mz=mean(points.map(([x])=>x*x));
    const my=mean(points.map(([,y])=>y));
    const centered=points.map(([x,y])=>[x-mx,x*x-mz,y-my]);
    const cov=(i,j)=>mean(centered.map(v=>v[i]*v[j]));
    const xx=cov(0,0),zz=cov(1,1),xz=cov(0,1),xy=cov(0,2),zy=cov(1,2);
    const det=xx*zz-xz*xz;
    if(!(det>0))return null;
    const a=(zy*xx-xy*xz)/det,b=(xy*zz-zy*xz)/det,c=my-a*mz-b*mx,vertex=-b/(2*a);
    if(!(a>0&&vertex>points[0][0]&&vertex<points.at(-1)[0]))return null;
    const y=c-b*b/(4*a),rms=Math.sqrt(mean(points.map(([u,v])=>(v-(a*u*u+b*u+c))**2)));
    if(Math.min(points[0][1],points.at(-1)[1])-y<=3*rms)return null;
    return {y,rms};
  }
  function feature(p,r,axis){
    const {points,c}=r,mode=c.mode;
    const temp=(name,y,tol=.05)=>({name,y,tol,unit:'K',digits:2});
    if(mode==='arpes'){
      // A Dirac crossing or an avoided crossing cannot be represented
      // by a quadratic bottom. Use a real peak in the displayed EDC.
      if(r.d.beam44)return MBands.feature(r.d);
      const fit=band(points);
      return fit&&{name:'バンドの底',y:fit.y,tol:Math.max(.2,fit.rms),unit:'meV',digits:1};
    }
    if(mode==='spectrum'){
      const peaks=AnalysisData.spectrumPeaks(points);
      if(r.d.material==='s'&&peaks.length===1&&r.d.referenceMHz>0){
        const center=r.d.referenceMHz;
        return {name:'ナイトシフト',y:100*(peaks[0].x/center-1),center,
          unit:'%',digits:3,tol:Math.max(.002,(points[1][0]-points[0][0])/center*10)};
      }
      if(peaks.length!==2)return null;
      const [lo,hi]=peaks.map(x=>x.x);
      const center=(lo+hi)/2,current=axis==='currentMA';
      if(r.d.material==='nematic'&&r.d.referenceMHz>0&&axis==='field'){
        const deltaK=100*(hi-lo)/r.d.referenceMHz;
        return {name:'二本の間隔',y:hi-lo,center,deltaK,unit:'MHz',digits:3,
          tol:Math.max(.0002,(points[1][0]-points[0][0])*.6)};
      }
      return {name:current?'二本の中心周波数':'二本の間隔',y:current?center:hi-lo,center,
        unit:'MHz',digits:3,tol:Math.max(.002,(points[1][0]-points[0][0])*.6)};
    }
    if(mode==='t1'){
      if(r.d.material){
        const fit=MSpectra.rateBoundary(points,r.d.material,r.d.fine);
        // A resolved normal-state trace sets a bound, not a transition
        // at the lowest measured temperature. Reject incomplete fits.
        if(finite(fit?.limitK))return {limit:fit.limitK};
        const name=r.d.material==='d'?'1/T₁Tのピーク温度':r.d.material==='nematic'?'1/T₁のピーク温度':
          r.d.material==='s'?'1/T₁Tが変わる温度':'1/T₁が低下し始める温度';
        return fit?{...temp(name,fit.temperatureK,.15),digits:1,range:fit.temperatureRange}:null;
      }
      const name='1/T₁が低下し始める温度';
      if(p.origin!=='b4'&&p.key!=='continue')return temp(name,AnalysisData.rateTransition(points),.15);
      // Coarse B4 scans can span several kelvin between adjacent points.
      // Keep the interval used on the original phase diagram, not its midpoint.
      const fit=AnalysisData.measuredTransition({series:[{points}]},'t1',{nmrThermalVersion:3,fine:r.d.fine});
      if(!fit)return null;
      return {...temp(name,fit.temperatureK,.15),digits:1,range:fit.temperatureRange};
    }
    if(p.key==='magnet'){
      if(mode==='resist')return temp('抵抗の折れ曲がり',r.d.thermal43?r.d.tc:kink(points),.22);
      const [x,y]=points.reduce((a,b)=>a[1]>b[1]?a:b);
      if(y<=Math.max(points[0][1],points.at(-1)[1]))return null;
      return temp('磁化のピーク',x,.16);
    }
    if((['field','repeat','sample'].includes(axis)||axis==='mode'&&p.key==='metal')&&r.d.thermal43&&r.d.noTransition&&points.every(([,v])=>v>(mode==='resist'?.5:-.5))){
      return {limit:points[0][0]};
    }
    if(r.d.crystal44&&mode==='mag')return temp('磁化の変化の中点',crossing(points,(points[0][1]+points.at(-1)[1])/2));
    if(mode==='mag'||mode==='ac')return temp((mode==='mag'?'磁化（規格化 M/H）':'χ′')+'が−0.5になる温度',crossing(points,-.5));
    if(p.origin==='b4'||p.key==='continue'){
      // Keep the onset convention of the original phase diagram.
      const marks=AnalysisData.resistanceOnsets(points);
      return {...temp('抵抗の下がり始め',marks.find(m=>m.label==='Tc')?.x,.08),
        extra:marks.find(m=>m.label==='異常')?.x};
    }
    if(p.key==='pressure'&&r.d.noTransition&&points.every(([,y])=>y>.5)){
      // Bound a null result by the lowest measured temperature, never a
      // fictitious 0 K transition. Reject truncated or unresolved sweeps.
      return {limit:points[0][0]};
    }
    return {...temp('規格化抵抗が0.5になる温度',crossing(points,.5)),warm:crossing(points,.9)};
  }
  function pressureLimits(rows,out,axis){
    if(!out.every(v=>finite(v?.y)||finite(v?.limit)))return null;
    const labels=rows.map(r=>label(r,axis)),indices=rows.map(r=>r.i);
    const measured=labels.filter((_,i)=>finite(out[i].y));
    const absent=labels.filter((_,i)=>finite(out[i].limit));
    const detail=labels.map((l,i)=>l+'では'+(finite(out[i].limit)?
      out[i].limit+' Kまで転移なし':'規格化抵抗が0.5になるのは'+fmt(out[i].y)+' K')).join('、')+'。';
    const text=!measured.length?'どの曲線も最低温度まで抵抗が残ってる。圧力を変えて、抵抗がゼロになるところを探そう。':
      axis==='pressure'&&rows.length===3&&finite(out[1].y)&&measured.length===1?
        'あれ、'+labels[1]+'でだけ抵抗が落ちた！　圧力を上げすぎても超伝導は見えなくなるんだ。':
        measured.join('と')+'では抵抗が落ちた。'+absent.join('と')+'では最低温度まで抵抗が残ってる。';
    return {title:names[axis]+'と超伝導の有無',text,detail,indices,labels,axis,bounded:true};
  }
  // Use the same background-subtracted shielding estimate as the notebook.
  // The raw magnetisation is still needed in the separate resistance comparison.
  function shieldingCurves(p,rows){
    return rows.map(r=>p.figs?.find(f=>f.data===r.i&&f.crystal44&&f.mode==='mag'&&!f.phase)?.points);
  }
  function describe(p,rows,axis){
    if(axis==='repeat'&&rows.every(r=>r.d.crystal44&&r.c.mode==='mag')){
      const curves=shieldingCurves(p,rows);
      if(curves.every(v=>v?.length)){
        const cold=curves[0].find(([t])=>curves.every(a=>a.some(([x])=>x===t)));
        if(cold){
          const labels=rows.map(r=>label(r,axis)),indices=rows.map(r=>r.i);
          const values=curves.map(a=>a.find(([t])=>t===cold[0])[1]);
          const detail=cold[0]+' Kでの遮蔽率は'+values.map((v,i)=>labels[i]+'で約'+Math.round(v)+'％').join('、')+'。';
          const text=cold[0]+' Kで比べると、'+(values.every(v=>Math.round(v)===Math.round(values[0]))?
            'どの測定でも遮蔽率は約'+Math.round(values[0])+'％だった。':'遮蔽率に違いがある。')+'反磁場を無視した体積分率の目安だね。';
          return {title:'同じ結晶で遮蔽率を比べる',text,detail,indices,labels,axis,shielding:true};
        }
      }
    }
    const out=rows.map(r=>feature(p,r,axis));
    if(out.some(v=>finite(v?.limit))){
      if(p.key==='pressure')return pressureLimits(rows,out,axis);
      if(!out.every(v=>finite(v?.y)||finite(v?.limit)))return null;
      const labels=rows.map(r=>label(r,axis)),indices=rows.map(r=>r.i);
      // The overlap ends at the warmer of the two measurement floors.
      // Keep each actual bound in the detail, including when only one
      // field has a transition. Neither channel measures a zero-K Tc.
      if(axis==='mode'||rows.every(r=>r.c.mode==='t1')){
        const floor=Math.max(...rows.map(r=>r.points[0][0]));
        if(rows.some(r=>r.points.at(-1)[0]<=floor))return null;
        const both=out.every(v=>finite(v.limit));
        const detail=labels.map((l,i)=>l+'では'+(finite(out[i].limit)?
          out[i].limit+' Kまで転移なし':out[i].name+'は'+(out[i].range?.join('〜')||fmt(out[i].y))+' K')).join('、')+'。';
        if(axis==='mode'){
          const {sample,field}=rows[0].c;
          const text=both?floor+' Kまで冷やしても、抵抗は残り、磁化にも反磁性の立ち下がりは見えなかった。':
            labels[out.findIndex(v=>finite(v.y))]+'には変化が見えた。もう一方は測定下限まで転移を確認できなかった。';
          return {title:'抵抗と磁化の測定範囲',text,detail:'試料'+sample+'、'+MScience.fieldLabel(field)+'。'+detail,
            indices,labels,axis,bounded:true};
        }
        const text=both?(axis==='repeat'?'同じ磁場で測り直しても、':'どの磁場でも、')+floor+' Kまで1/T₁Tに超伝導転移を示す変化は見えなかった。':
          labels.filter((_,i)=>finite(out[i].y)).join('と')+'では1/T₁Tが変化した。'+
          labels.filter((_,i)=>finite(out[i].limit)).join('と')+'では測定下限まで転移を確認できなかった。';
        return {title:axis==='repeat'?'緩和測定の再現性と測定下限':'磁場と1/T₁Tの変化',text,detail,indices,labels,axis,bounded:true};
      }
      const absent=labels.filter((_,i)=>finite(out[i].limit)).join('と');
      const detail=labels.map((l,i)=>l+'では'+(finite(out[i].limit)?
        out[i].limit+' Kまで転移なし':out[i].name+'は'+fmt(out[i].y)+' K')).join('、')+'。';
      const where=axis==='field'?absent+'まで磁場を強くしたら、':
        axis==='repeat'&&out.every(v=>finite(v.limit))?'同じ条件で測り直しても、':absent+'では、';
      const text=where+'最低温度まで'+(rows[0].c.mode==='resist'?
        '抵抗が残った。':'反磁性が現れなかった。');
      const result={title:axis==='repeat'?'再測定と測定下限':names[axis]+'と超伝導の有無',text,detail,indices,labels,axis};
      if(axis==='field'){
        result.bounded=true;
        result.fieldLimits=labels.map((l,i)=>l+'では'+(finite(out[i].limit)?
          out[i].limit+' Kまで転移を確認できない':out[i].name+'は'+fmt(out[i].y)+' K')).join('。');
      }
      return result;
    }
    if(!out.every(v=>v&&finite(v.y)))return null;
    const vals=out.map(t=>t.y),first=vals[0],last=vals.at(-1),delta=last-first;
    const span=Math.max(...vals)-Math.min(...vals),tol=Math.max(...out.map(t=>t.tol));
    const labels=rows.map(r=>label(r,axis)),indices=rows.map(r=>r.i);
    const {name,unit,digits}=out[0],{mode,field,scanT}=rows[0].c;
    const shortName=mode==='t1'?(rows[0].d.material?name:'1/T₁の低下'):mode==='ac'?'反磁性の立ち上がり':
      mode==='mag'&&p.key!=='magnet'?'磁化の変化':mode==='resist'&&p.key!=='magnet'?'抵抗の転移':name;
    const up=delta>0,shift=up?'高温側':'低温側';
    const pairs=labels.map((l,i)=>l+'で'+(out[i].range?out[i].range.join('〜'):fmt(vals[i],digits))+' '+unit).join('、');
    let title=names[axis]+'と'+shortName,detail=(finite(scanT)?scanT+' Kの':'')+name+'は'+pairs+'。',text;
    const monotone=vals.length===2||vals[1]>=Math.min(first,last)-tol&&vals[1]<=Math.max(first,last)+tol;
    if(out.some(v=>v.range)){
      const [lo,hi]=out.map(v=>v.range||[v.y-v.tol,v.y+v.tol]).filter((_,i)=>i===0||i===out.length-1);
      text=rows[0].d.material==='nematic'&&span<=tol?'どの曲線でも、測定点の中で 1/T₁ が最大なのは'+first+' Kだ。共鳴線が分かれ始める温度と比べよう。':
        rows[0].d.material&&rows[0].d.material!=='af'?name+'を測定点の間に絞り込んだ。温度の間隔も考えて比べよう。':
        axis==='repeat'?'低下を捉えた温度域を前の記録に重ねた。次はこの範囲を細かく測ろう。':
        lo[1]>=hi[0]&&hi[1]>=lo[0]?'測定点の間が広くて、低下が始まる温度をまだ絞り込めない。間をもう少し測りたい！':
        labels[0]+'と'+labels.at(-1)+'で比べたら、1/T₁の下がり始めが'+shift+'に動いてる。';
    }else if(axis==='repeat'&&!rows[0].d.beam44){
      title='同じ条件でもう一度';
      text=span<=tol?(rows.length===3?'これで三回目。'+name+'は、どの測定でもほとんど同じだ！':
        '測り直しても、'+name+'はほぼ同じだ。二回分を並べて見せよう。'):
        '同じ条件のはずなのに、'+name+'が少しずれた。測定の記録を見比べよう。';
    }else if(axis==='mode'){
      const distinct=rows[0].c.field!==rows[1].c.field;
      title=distinct?'同じ結晶で抵抗と磁化を比べる':'同じ試料、同じ磁場で';
      detail=distinct?out.map((v,i)=>MScience.fieldLabel(rows[i].c.field)+'での'+v.name+'は'+fmt(v.y)+' K').join('、')+'。':
        '試料'+rows[0].c.sample+'、'+MScience.fieldLabel(field)+'。'+out.map(v=>v.name+'は'+fmt(v.y)+' K').join('、')+'。';
      text=p.key==='magnet'?(span<=tol?'磁化がピークになるあたりで、抵抗の傾きも変わってる！':'磁化のピークと抵抗の折れ曲がり、少し温度がずれてる。間を細かく測りたいな。'):
        span<=tol?'抵抗が半分になるあたりで、磁化も負の側に大きく振れてる。二つの測定がつながった！':'抵抗と磁化の変化が少しずれてる。どこから変わり始めるのかも比べよう。';
    }else if(axis==='fixedRange'){
      title='レンジを固定してみたら';
      text=finite(out[0].extra)&&!finite(out[1].extra)?
        '自動レンジで見えた高温側の段差、固定したら見えなくなった！　切り替わる温度を確認してみよう。':
        'レンジを切り替えたときの段差と、抵抗が落ち始めるところを分けて考えよう。';
    }else if(mode==='spectrum'){
      if(name==='ナイトシフト'){
        title='磁場とナイトシフト';
        text=(rows.length===3?'三つの磁場で':'二つの磁場で')+'同じ温度のピーク位置を比べた。'+
          (span<=tol?'シフトの差は、この精度では見分けにくい。':'シフトの違いが見える。もっと高温ではどうだろう。');
      }else if(axis==='currentMA'){
        title='電流と共鳴線の位置';
        const [a,b]=[rows[0].c.currentMA,rows.at(-1).c.currentMA];
        const slope=delta/(b-a);
        const linear=rows.length===3&&Math.abs(vals[1]-first-slope*(rows[1].c.currentMA-a))<tol;
        if(span>tol){
          detail+='両端の条件から求めた中心周波数の変化率は約'+fmt(1000*slope,1)+' kHz/mA。';
        }
        text=span<=tol?'電流を変えても、二本の中心はほとんど動かないな。':
          linear&&a===-b&&rows[1].c.currentMA===0?'電流を反転すると、無通電の位置を挟んで同じだけ逆にずれた！　シフトは電流に比例していそうだ。':
          linear?'三つの電流値で、共鳴線の中心がほぼ直線に沿って動いてる。発熱の影響も調べたい。':
          '電流を変えると二本の中心が動いた。通電で温度も変わっていないか、確かめておこう。';
      }else if(out.every(v=>finite(v.deltaK))){
        title='磁場とナイトシフトの差';
        const shifts=out.map(v=>v.deltaK);
        detail+='基準周波数で割ったナイトシフトの差 ΔK は順に'+shifts.map(x=>fmt(x,3)+' %').join('、')+'。';
        text=delta>tol&&monotone?'磁場を強くすると二本の間隔が広がってる！　'+
          (Math.max(...shifts)-Math.min(...shifts)<.02?'でも ΔK はほぼ同じだ。[100]と[010]の磁化率に差が出たのかな。':
            '基準周波数で割っても、差が残るか確かめよう。'):
          '二本の間隔を基準周波数で割って、[100]と[010]の違いを調べよう。';
      }else{
        title='磁場と共鳴線の間隔';
        // Only the graph is scaled by the reference of each field. Compare
        // adjacent spectra at their own resolutions, including a plateau.
        const refs=axis==='field'&&rows[0].d.xlabel==='周波数 (MHz)'&&rows[0].d.ylabel?.includes('強度')&&
          AnalysisData.fieldReferences(rows.map(r=>r.d));
        if(refs){
          const gaps=vals.map((v,i)=>v/refs[i]);
          detail+='横軸は磁場ごとの基準周波数で割った f/f₀。図上の間隔は順に'+gaps.map(v=>fmt(v,5)).join('、')+'。';
          const steps=gaps.slice(1).map((v,i)=>v-gaps[i]);
          const pattern=steps.every(d=>d<-.00001)?'図では磁場を強くするほど二本の間隔が狭くなるね。':
            steps.every(d=>d>.00001)?'図では磁場を強くするほど二本の間隔が広くなるね。':'図の横軸は磁場ごとの基準周波数で割ってあるね。';
          const changes=vals.slice(1).map((v,i)=>Math.abs(v-vals[i])<=Math.max(out[i].tol,out[i+1].tol)?
            labels[i]+'と'+labels[i+1]+'ではほぼ同じだ':labels[i]+'から'+labels[i+1]+'で'+(v>vals[i]?'広がった':'狭まった'));
          text=pattern+'MHzに戻して比べると、'+changes.join('。')+'。';
          return {title,text,detail,indices,labels,axis,normalizedGap:true};
        }
        text=span<=tol?(rows.length===3?
          labels[0]+'から'+labels[2]+'まで、元の周波数で見ると二本の間隔はどれも約'+fmt(mean(vals),3)+' MHzだ。':
          '元のスペクトルで測ると、磁場を変えても二本の間隔はほとんど変わってない。'):
          !monotone?'二本の間隔は磁場によって違う。変化が大きいところをもう少し細かく測ろう。':
          '磁場が強いほうで、二本の間隔が'+(up?'広がって':'狭まって')+'る！　同じ温度で比べるのが大事なんだ。';
      }
    }else if(mode==='arpes'&&rows[0].d.beam44){
      // Match resolved maxima in the measured EDCs, not the identity of
      // the highest sample. A broad peak may have several local maxima.
      const maxima=d=>{
        const height=Math.max(...d.edc.map(v=>v[1]));
        const peaks=[];
        for(const [x,y] of d.edc.filter(([,y],i,a)=>y>=height*.25&&y>a[i-1]?.[1]&&y>=a[i+1]?.[1]).sort((a,b)=>b[1]-a[1])){
          // Reject one-bin ripples in the valley between two resolved peaks.
          if(d.edc.some(([e,v])=>Math.abs(e-x)<=tol&&v>y))continue;
          if(!peaks.some(v=>Math.abs(v-x)<=2*tol))peaks.push(x);
        }
        return peaks.sort((a,b)=>a-b);
      };
      const exchanged=()=>{
        if(span<=2*tol||!rows.every(r=>r.d.angle===rows[0].d.angle))return false;
        const peaks=rows.map(r=>maxima(r.d)),a=peaks[0];
        return a.length>1&&peaks.every((b,j)=>a.length===b.length&&b.includes(vals[j])&&a.every((x,i)=>Math.abs(x-b[i])<=tol));
      };
      if(axis==='repeat'){
        title='同じ条件でもう一度';
        const d=rows[0].d;
        detail=d.direction+'・'+d.temperature+' K、放出角'+d.angle+'°。最も強いピークは'+
          rows.map((r,i)=>labels[i]+'（'+(r.d.fine?'精密':'標準')+'）で'+fmt(vals[i],digits)+' meV').join('、')+'。';
        text=exchanged()?'測り直しても、山の位置はほぼ同じだ。いちばん強い山が入れ替わったね。':
          span<=tol?'測り直しても、いちばん強いピークの位置はほぼ同じだ。':
          'いちばん強いピークの位置が違う。同じバンドを追っているか、分散も見比べよう。';
        return {title,text,detail,indices,labels,axis};
      }
      const fixed=axis==='temperature'?rows[0].c.direction+'・'+rows[0].d.angle+'°':rows[0].c.temperature+' K';
      title=fixed+'で比べた光電子スペクトル';
      detail=fixed+'。最も強いピークは'+rows.map((r,i)=>labels[i]+(axis==='direction'?'（'+r.d.angle+'°）':'')+'で'+fmt(vals[i],digits)+' meV').join('、')+'。';
      text=axis==='direction'?(span<=tol?
        '方位ごとに代表の角度を選ぶと、どのピークも近いエネルギーにある。分散の形も似ているかな？':
        '方位ごとに選んだ角度で、ピークの位置が違う。同じバンドを見ているか、分散をたどってみよう。'):
        exchanged()?'同じ角度で温度を変えても、山の位置はほぼ同じだ。いちばん強い山が入れ替わったね。':
        span<=tol?'同じ角度で温度を変えると、いちばん強いピークの位置はほぼ同じだ。形も見てみよう。':
        '同じ角度で温めると、いちばん強いピークが'+(up?'高':'低')+'エネルギー側に見える。金のフェルミ端も確認しよう。';
    }else if(mode==='arpes'){
      const fixed=axis==='temperature'?rows[0].c.direction+'方向':rows[0].c.temperature+' K';
      title=fixed+'で比べた分散';
      text=span<=tol?'曲線を重ねると底がほとんど同じ位置だ。小さな差が本物か、もう少し確かめたい。':
        p.key==='bandshift'&&axis==='temperature'?'同じ方向で温度を上げると、バンドの底が'+(up?'浅く':'深く')+'なった！　基準に使った金のスペクトルも確かめておこう。':
        axis==='direction'?'同じ温度なのに、'+labels[vals.indexOf(Math.min(...vals))]+'方向でバンドの底が低く見える。次はどこまで続くか追ってみよう。':
        '同じ方向で温度を変えたら、バンドの底が少し動いた。基準のエネルギーはそろっているかな。';
      detail=fixed+'で放物線を当てはめた。'+detail;
    }else if(axis==='sample'){
      title='二つの試料を並べて';
      if(!MScience.samePrecision(rows[0].d,rows[1].d)){
        text='試料AとB、磁場は同じだけど測定精度が違う。再現性を確かめるなら、次は精度もそろえよう。';
        detail+=rows.map(r=>'試料'+r.c.sample+'は'+(r.d.refineGrid?'高精度（温度点を追加）':r.d.fine?'高精度':'標準')).join('、')+'。';
      }else text=span<=tol?'試料を替えても、'+name+'はほとんど同じだ。ほかの磁場でも重なるかな。':
        '同じ磁場で比べると、'+labels[vals.indexOf(Math.max(...vals))]+'では'+shortName+'が少し高温側にある。別の磁場でも確かめよう。';
    }else if(axis==='strain'&&rows.length===3&&rows[1].c.strain===0&&vals[1]<Math.min(first,last)-tol){
      title='歪みゼロが谷になった';
      text='引っ張っても縮めても転移温度が上がってる！　'+
        (rows[0].c.strain===-rows[2].c.strain&&Math.abs(delta)<=tol?
          '歪みゼロを底に、左右対称のV字に見える。':'今度は歪みの大きさをそろえて比べよう。');
    }else if(axis==='strain'&&rows[0].c.strain===-rows.at(-1).c.strain&&Math.abs(delta)<=tol){
      title='圧縮と引っ張りを比べると';
      text=labels[0]+'と'+labels.at(-1)+'で転移温度がほぼ同じだ。歪みの大きさが効いているのかな。';
    }else if(span<=tol){
      text=names[axis]+'を変えても、'+name+'はほとんど同じだ。小さな違いはもう少し細かく測ってみよう。';
    }else if(axis==='pressure'&&!monotone&&vals[1]>first){
      title='圧力を上げていくと';
      text='あれ、圧力を上げ続けると転移温度が下がった！　この三つの中では'+labels[1]+'が一番高い。';
    }else if(p.key==='fieldpeak'&&axis==='field'&&vals.length===3&&vals[1]>Math.max(first,last)+tol){
      text='磁場を上げていくと、一度上がった転移温度がまた下がった！';
    }else if(axis==='pressure'){
      const recorded=new Set(p.data.filter(d=>d.sample===rows[0].c.sample&&d.field===rows[0].c.field).map(d=>d.pressure));
      const options=MScience.pressureOptions().filter(v=>!recorded.has(v));
      const between=options.find(v=>v>rows[0].c.pressure&&v<rows.at(-1).c.pressure);
      const next=options.find(v=>v>rows.at(-1).c.pressure);
      text='圧力を変えたら、'+name+'が'+(monotone?shift+'に動いた。':'途中で折り返した。')+
        (between!=null?'間の'+between+' GPaでも測ってみよう。':
         next!=null?next+' GPaで'+(monotone?'さらに'+(up?'上がる':'下がる'):'どう変わる')+'か確かめよう。':
         '同じ圧力で測り直して、再現性を確かめよう。');
    }else if(!monotone){
      text=names[axis]+'を変えたら、'+name+'が途中で折り返した。間の条件でも測っておこう。';
    }else if(axis==='strain'){
      title='結晶を伸び縮みさせると';
      text=rows.length===3&&rows[1].c.strain===0&&(first-vals[1])*(last-vals[1])<0?
        '歪みゼロを挟んで、引っ張ると'+shift+'、縮めると'+(up?'低温側':'高温側')+'に転移が動いた！':
        '歪みを'+labels[0]+'から'+labels.at(-1)+'に変えると、転移が'+shift+'に動いた。'+
        (rows.every(r=>r.c.strain!==0)?'歪みゼロの位置も確かめよう。':'逆向きにも試してみたい。');
    }else if(axis==='field'){
      text=rows.length===3?labels[0]+'から'+labels[2]+'まで並べると、'+shortName+'が'+shift+'に移るのがよく分かる！':
        '磁場を強くすると、'+shortName+'が'+shift+'に動いた。今度の発表ではこの曲線を重ねて見せよう。';
    }else text=names[axis]+'を変えたら、'+name+'が'+shift+'に動いた。間の条件でも測ってみよう。';
    if(['strain','pressure'].includes(axis)&&out.every(v=>finite(v.warm))){
      detail+='規格化抵抗が0.9になる温度は順に'+out.map(v=>fmt(v.warm)+' K').join('、')+'。';
    }
    return {title,text,detail,indices,labels,axis};
  }
  // Sweep rows are already controlled within a single acquisition. For
  // the next question compare the same quantity at distinct temperatures.
  // Only figure references go in saves. Read the values from the traces.
  function sweepRows(p,indices){
    return [...new Set(indices)].sort((a,b)=>a-b).flatMap(i=>{
      const d=p.data[i];
      const r=d?.sweep43&&MSweeps.profile(p,d);
      return r?[{i,d,...r}]:[];
    }).sort((a,b)=>a.d.temperature-b.d.temperature);
  }
  function sweepResult(p,rows){
    if(rows.length<2)return null;
    const temps=rows.map(r=>r.d.temperature),unique=new Set(temps);
    const repeat=unique.size===1;
    if(!repeat&&unique.size!==temps.length)return null;
    const [what,unit,digits]={
      splitting:['7 Tでの分裂幅','MHz',3],
      current:['±5 mAのピーク位置の差の半分','kHz',2],
      piezo:['応力の絶対値に対する磁化の増加率','a.u./GPa',3]
    }[p.key];
    const labels=rows.map(r=>repeat?'測定'+(r.i+1):r.d.temperature+' K');
    const detail=what+'は'+rows.map((r,i)=>labels[i]+'で'+(r.value===null?'未分離':fmt(r.value,digits)+' '+unit)).join('、')+'。';
    const values=rows.map(r=>r.value).filter(Number.isFinite),same=Math.max(...values)-Math.min(...values)<10**-digits;
    const text=values.length<rows.length?(values.length?'7 Tで二本に分かれたスペクトルと、一本にしか見えないスペクトルがあった。':'7 Tで二本のピークを見分けられなかった。'):
      repeat?temps[0]+' Kで測り直すと、'+what+'は'+(same?'ほぼ同じだった。':'前の測定と差がある。'):
      what+'は'+(same?'測った温度範囲ではほぼ一定だった。':
        values.every((v,i)=>!i||v<=values[i-1])?'温度を上げると小さくなった。':'温度によって違いが見える。');
    return {sweep43:true,title:what+'の'+(repeat?'再現性':'温度依存性'),text,detail,indices:rows.map(r=>r.i),labels,axis:repeat?'repeat':'temperature'};
  }
  function sweepClaim(p,indices){
    const rows=sweepRows(p,indices);
    if(rows.length<2)return null;
    const candidates=[];
    // Two temperatures establish the comparison. Require a third measured
    // temperature as support. Higher precision alone cannot substitute.
    for(let i=0;i<rows.length;i++)for(let k=rows.length-1;k>i;k--){
      if(rows[i].d.temperature===rows[k].d.temperature)continue;
      const add=set=>{
        const result=sweepResult(p,set);
        if(!result)return;
        const key='sweep43:'+p.key+':'+result.indices.join('/');
        candidates.push({result,key,...(set.length===3?{support:set[1].i,reason:'中間の温度での結果'}:{})});
      };
      for(let j=i+1;j<k;j++)add([rows[i],rows[j],rows[k]]);
      add([rows[i],rows[k]]);
    }
    return candidates.find(c=>c.reason&&p.arguments?.some(a=>a.key===c.key))||
      candidates.find(c=>c.reason)||candidates[0]||null;
  }
  function evidence(p,indices){
    if(!p?.data||!Array.isArray(indices)||indices.length<2||indices.length>3||new Set(indices).size!==indices.length)return null;
    if(indices.some(i=>p.data[i]?.sweep43)){
      const rows=sweepRows(p,indices);
      return rows.length===indices.length?sweepResult(p,rows):null;
    }
    const rows=indices.map(i=>row(p,i));
    if(!rows.every(Boolean))return null;
    const axis=difference(rows[0],rows[1]);
    if(!axis||rows.length===3&&(difference(rows[0],rows[2])!==axis||difference(rows[1],rows[2])!==axis))return null;
    rows.sort((a,b)=>axis==='repeat'?a.i-b.i:a.c[axis]>b.c[axis]?1:-1);
    return describe(p,rows,axis);
  }
  function compare(p,fig){
    if(!p?.data||!fig||fig.phase||fig.ylabel==='変化率')return null;
    if(fig.beam44&&fig.derived)return null;
    const focus=row(p,fig.data);
    if(!focus)return null;
    // The player can analyse data out of acquisition order. Prioritise
    // their last plotted condition; older figures never use future runs.
    const order=(p.figs||[]).indexOf(fig);
    const older=order<0?p.data.map((d,i)=>i):p.figs.slice(0,order).map(f=>f.data).filter(Number.isInteger);
    if(p.origin==='b4')older.unshift(...p.data.flatMap((d,i)=>d.w===0&&!older.includes(i)?[i]:[]));
    const candidates=[...new Set(older.reverse())].filter(i=>i!==fig.data).map(i=>row(p,i)).filter(Boolean);
    const groups=new Map();
    for(const r of candidates){
      const axis=difference(focus,r);
      if(!axis)continue;
      if(!groups.has(axis))groups.set(axis,[focus]);
      const group=groups.get(axis);
      if(group.length<3&&(axis==='repeat'||!group.some(v=>v.c[axis]===r.c[axis])))group.push(r);
    }
    const repeat=groups.get('repeat');
    if(repeat)return evidence(p,repeat.map(r=>r.i));
    for(const group of groups.values()){
      const result=evidence(p,group.map(r=>r.i));
      if(result)return result;
    }
    return null;
  }
  // Manuscripts can contain up to six independent figures, some with
  // multiple sources. Pick a coherent subset of the included runs only.
  function selection(p,indices){
    if(indices.some(i=>p.data[i]?.sweep43)){
      const result=sweepClaim(p,indices)?.result;
      if(result)return result;
    }
    // A manuscript's displayed finding should match the author's discussion.
    if(['metal','magnet','pressure','fieldpeak'].includes(p.key)){
      const a=claim(p,indices);
      if(a?.reason)return a.result;
    }
    const focus={piezo:'strain',pressure:'pressure',current:'currentMA',synth:'mode',metal:'mode',magnet:'mode',splitting:'field',fieldpeak:'field',bandshift:'temperature',anisotropy:'direction'}[p.key];
    const rows=[...new Set(indices)].map(i=>row(p,i)).filter(Boolean);
    const candidates=[];
    for(const [i,a] of rows.entries())for(let j=i+1;j<rows.length;j++){
      const b=rows[j],axis=difference(a,b);
      if(!axis)continue;
      const weight=axis===focus?10:axis==='repeat'?0:4;
      candidates.push({ids:[a.i,b.i],score:weight});
      for(const c of rows.slice(j+1)){
        if(difference(a,c)===axis&&difference(b,c)===axis)candidates.push({ids:[a.i,b.i,c.i],score:weight+1});
      }
    }
    for(const candidate of candidates.sort((a,b)=>b.score-a.score)){
      const result=evidence(p,candidate.ids);
      if(result)return result;
    }
    return null;
  }
  // Choose the three traces around a measured maximum, while reporting
  // the remaining visible settings (including any lower bounds) in words.
  // Separate samples / methods / material revisions never complete a sweep.
  function trend(p,rows,candidates,recorded){
    const axis=p.key==='pressure'?'pressure':'field';
    const groups=[];
    for(const r of rows){
      const value=feature(p,r,axis);
      if(!finite(value?.y)&&!finite(value?.limit))continue;
      let group=groups.find(g=>['repeat',axis].includes(difference(g[0].r,r)));
      if(!group){group=[];groups.push(group);}
      const prev=group.find(e=>e.r.c[axis]===r.c[axis]);
      if(!prev)group.push({r,value});
      else if(r.d.fine&&!prev.r.d.fine)Object.assign(prev,{r,value});
    }
    for(const group of groups.sort((a,b)=>b.length-a.length)){
      if(group.length<4)break;
      group.sort((a,b)=>a.r.c[axis]-b.r.c[axis]);
      const measured=group.filter(x=>finite(x.value.y));
      if(!measured.length)continue;
      const maximum=Math.max(...measured.map(x=>x.value.y));
      const top=measured.find(x=>x.value.y===maximum);
      // Prefer actual transitions on both sides. At the boundary include
      // the best observed transition, the other endpoint and a known bound.
      const k=measured.indexOf(top);
      const target=k>0&&k<measured.length-1?measured.slice(k-1,k+2):
        [...new Set([top,group[0],group.at(-1),...measured,...group])].slice(0,3);
      // A previous discussion stays on file but cannot stand in for a
      // different maximum when the author adds or replaces panels.
      const covers=c=>c.result.axis===axis&&target.every(x=>c.result.indices.includes(x.r.i));
      const a=recorded&&covers(recorded)?recorded:candidates.find(covers);
      if(!a||a.result.axis!==axis||!a.result.indices.every(i=>group.some(x=>x.r.i===i)))continue;
      const omitted=group.filter(x=>!a.result.indices.includes(x.r.i));
      const extra='残りの'+omitted.map(({r,value})=>label(r,axis)+'では'+
        (finite(value.limit)?value.limit+' Kまで転移なし':fmt(value.y)+' K')).join('、')+'。';
      const peaks=measured.filter(x=>maximum-x.value.y<=Math.max(x.value.tol,top.value.tol));
      const peak=peaks.map(x=>label(x.r,axis)).join('と');
      const summary=measured.length===1?'転移が見えたのは'+peak+'だけだ。':
        peaks.length===1?'原稿の'+group.length+'条件のうち、転移温度が一番高いのは'+peak+'の'+fmt(maximum)+' Kだ。':
        '転移温度は'+peak+'でほぼ同じ最高値を示した。';
      return {...a,result:{...a.result,text:summary+extra,detail:a.result.detail+extra,peakLabel:measured.length>1?peak:undefined}};
    }
  }
  // A claim is a physical comparison from the cited curves. A change in
  // precision, a different crystal alone or an unrelated trace cannot be
  // the main observation. A null result with proper controls is valid.
  function claim(p,indices,preferredKey){
    if(indices.some(i=>p.data[i]?.sweep43)){
      const found=sweepClaim(p,indices);
      if(found)return found;
    }
    const rows=[...new Set(indices)].sort((a,b)=>a-b).map(i=>row(p,i)).filter(Boolean);
    const primary={current:'currentMA',pressure:'pressure',piezo:'strain',bandshift:'temperature',anisotropy:'direction',
      splitting:'field',fieldpeak:'field'}[p.key];
    const candidates=[];
    for(let i=0;i<rows.length;i++)for(const b of rows.slice(i+1)){
      const a=rows[i],axis=difference(a,b);
      if(primary?axis!==primary:!['currentMA','pressure','strain','mode','field','direction','temperature'].includes(axis))continue;
      const result=evidence(p,[a.i,b.i]);
      if(!result)continue;
      const key=[a.i,b.i].join('/');
      const pair={result,key};
      let found=false;
      for(const c of rows){
        if(c===a||c===b)continue;
        // The repeated cut may match either endpoint. Check both before
        // comparing against just one end and calling it a third condition.
        const repeat=c.c.mode==='arpes'&&[a,b].some(ref=>difference(ref,c)==='repeat');
        let reason=repeat?'同じ方位・温度で再測定したときの再現性':'';
        if(!repeat)for(const ref of [a,b]){
          const change=difference(ref,c);
          if(change==='sample'&&!MScience.samePrecision(ref.d,c.d))continue;
          if(change&&change!=='fixedRange'&&change!=='repeat'&&evidence(p,[ref.i,c.i])){
            reason=change===axis?'条件をもう一段変えた記録':change==='sample'?'別の試料での再現性':
              change==='mode'?'抵抗と磁化の対応':names[change]+'に対する変化';
            break;
          }
          if(compatible(ref.d,c.d)&&['spectrum','t1'].includes(ref.c.mode)&&['spectrum','t1'].includes(c.c.mode)&&
            c.c.mode!==ref.c.mode&&c.c.field===ref.c.field&&c.c.currentMA===ref.c.currentMA&&
            finite(feature(p,c,'field')?.y)){
            reason='同じ条件での共鳴線と緩和率の対応';break;
          }
        }
        if(!reason)continue;
        found=true;
        // A third setting on the same axis is part of the observation.
        // Keep the old proof key, but read and plot all three in axis order.
        // Repeats and independent checks still support the original pair.
        const three=!repeat&&difference(a,c)===axis&&difference(b,c)===axis&&evidence(p,[a.i,b.i,c.i]);
        candidates.push({result:three||result,key:key+'/'+c.i,support:c.i,reason});
      }
      if(!found)candidates.push(pair);
    }
    // Preserve a verified comparison when the author adds a panel or
    // rearranges the figures. Discard it if any of its sources was removed.
    const recorded=candidates.find(c=>c.reason&&p.arguments?.some(x=>x.key===c.key));
    if(rows.length>3&&['pressure','fieldpeak'].includes(p.key)){
      const preferred=trend(p,rows,candidates,recorded);
      if(preferred)return preferred;
    }
    if(recorded)return recorded;
    if(['metal','magnet'].includes(p.key)){
      // The paired probes are the primary question of both projects. Offer
      // the field trend too when the manuscript can substantiate both.
      const options=candidates.filter(c=>c.reason);
      if(preferredKey)return options.find(c=>c.key===preferredKey)||null;
      const order=c=>[...c.result.indices,c.support].map(i=>{
        const d=p.data[i];
        return [d.mode==='resist'?0:1,d.sample,d.field].join('/');
      }).join('|');
      options.sort((a,b)=>b.result.indices.length-a.result.indices.length||order(a).localeCompare(order(b)));
      const pair=options.find(c=>c.result.axis==='mode'),fields=options.find(c=>c.result.axis==='field');
      if(pair&&fields)return {...pair,alternative:fields};
      if(pair||fields)return pair||fields;
    }
    return candidates.find(c=>c.reason&&c.result.indices.length===3)||
      candidates.find(c=>c.reason)||candidates[0]||null;
  }
  // Derived NMR panels have their own ordinates. Compare the same branch
  // at an actual common temperature and retain those exact panels for display.
  // A width is evidence about broadening, never a measure of the centre.
  function thermal(p,figures,proof=false){
    if(p.kind!=='nmr')return null;
    const axis=p.key==='current'?'currentMA':'field';
    // Resolve the exact plotted components of a saved overlay. Sharing a
    // reference curve across two comparisons must not count it twice.
    figures=[...new Set(figures.flatMap(f=>f.sourceFigures?.map(i=>p.figs[i]).filter(Boolean)||[f]))];
    const alternatives=[];
    for(const k of proof?['knight']:['knight','splitT','linewidth']){
      if(proof&&p.key==='splitting')continue;
      const candidates=figures.filter(f=>MPaper.observable(f)===k&&Number.isInteger(f.data)&&p.figs.includes(f));
      for(const base of candidates){
        const d=p.data[base.data];
        if(!d?.analyzed||d.outside)continue;
        const sorted=[base,...candidates.filter(f=>{
          const b=p.data[f.data];
          return b?.analyzed&&!b.outside&&compatible(d,b)&&MScience.isControl(d,b,axis);
        })].sort((a,b)=>p.data[a.data][axis]-p.data[b.data][axis]);
        const rows=sorted.filter((f,i)=>!i||p.data[f.data][axis]!==p.data[sorted[i-1].data][axis]).slice(0,3);
        if(rows.length<2)continue;
        const lines=rows.map(f=>f.originalSeries||[{points:f.points}]);
        const gap=k==='knight'&&d.material==='nematic';
        const common=(gap?['low']:['single','low','high',undefined]).map(branch=>lines.map(set=>set.find(l=>l.branch===branch)))
          .find(set=>set.every(l=>l?.points?.length)&&set[0].points.some(([x])=>set.every(l=>l.points.some(v=>v[0]===x))));
        if(!common)continue;
        const temp=common[0].points.find(([x])=>common.every(l=>l.points.some(v=>v[0]===x)))[0];
        const refs=k==='linewidth'&&AnalysisData.fieldReferences(rows.map(f=>p.data[f.data]));
        const values=common.map((l,i)=>{
          const y=l.points.find(([x])=>x===temp)[1];
          if(refs)return y/refs[i];
          return gap?lines[i].find(a=>a.branch==='high')?.points.find(([x])=>x===temp)?.[1]-y:y;
        });
        if(!values.every(finite))continue;
        const labels=rows.map(f=>label({c:p.data[f.data]},axis));
        const width=k==='linewidth',split=k==='splitT',unit=refs?'':width||split?'MHz':'%';
        const name=refs?AnalysisData.linewidthRatio:width?'半値全幅':split?'分裂幅':gap?'ナイトシフトの差 ΔK':'ナイトシフト';
        const branch=gap?'':{single:'単一ピークの',low:'低周波側の',high:'高周波側の'}[common[0].branch]||'';
        const near=Math.max(...values)-Math.min(...values)<.002;
        const text=refs?temp+' Kで、半値全幅をそれぞれの磁場の基準周波数で割ってみた。線の広がり方を比べてみよう。':
          temp+' Kで比べると、'+branch+name+'は'+(near?'ほとんど変わらない。':'条件によって差が見える。')+
          (width?'ピークの位置については、スペクトルも見てみたい。':axis==='currentMA'?'通電による温度変化の影響も確かめたい。':
           gap?'[100]と[010]の磁化率の差がどう変わるか、ほかの温度でも比べよう。':'ほかの温度でも同じ傾向が出るだろうか。');
        const indices=rows.map(f=>f.data),panels=rows.map(f=>p.figs.indexOf(f));
        const detail=temp+' Kの'+branch+name+'は'+labels.map((l,i)=>l+'で'+(refs?values[i].toPrecision(4):fmt(values[i],3)+' '+unit)).join('、')+'。';
        const result={title:names[axis]+'と'+name,text,detail,indices,panels,labels,axis};
        if(split&&d.material==='nematic'){
          const gaps=values.map((v,i)=>100*v/p.data[indices[i]].referenceMHz);
          if(gaps.every(finite)){
            result.detail+='ナイトシフトの差 ΔK は順に'+gaps.map(x=>fmt(x,3)+' %').join('、')+'。';
            if(!near&&Math.max(...gaps)-Math.min(...gaps)<.02)
              result.text=temp+' Kでは分裂幅が磁場で変わるのに、基準周波数で割るとほぼ同じ値になる！';
          }
        }
        if(!proof){alternatives.push(result);continue;}
        // The two endpoints define the contrast. The intermediate setting
        // supplies the control, independently of how the manuscript is ordered.
        const key=k+':'+indices.join('/');
        const support=indices.length===3?indices[1]:undefined;
        alternatives.push({result,key,support,reason:support==null?'':axis==='currentMA'?
          (p.data[support].currentMA===0?'無通電時の基準':'中間の電流値での結果'):'中間の磁場での結果'});
      }
    }
    return alternatives.find(x=>x.reason&&p.arguments?.some(v=>v.key===x.key))||
      alternatives.find(x=>x.reason||x.indices?.length===3)||alternatives[0]||null;
  }
  function series(p,discovery,s){
    if(discovery?.sweep43){
      const rows=sweepRows(p,discovery.indices);
      if(rows.length!==discovery.indices.length||!rows.length)return null;
      return {xLabel:rows[0].xLabel,yLabel:rows[0].yLabel,pointsOnly:true,
        series:rows.map((r,i)=>({label:discovery.labels[i],points:r.points,...(r.unresolved?.length?{unresolved:r.unresolved}:{})}))};
    }
    if(discovery?.panels){
      const figs=discovery.panels.map(i=>p.figs[i]);
      if(!figs.every(f=>f?.points?.length))return null;
      const series=figs.flatMap((f,i)=>(f.originalSeries||[{points:f.points}]).map(line=>{
        const branch={single:'単一',low:'低周波側',high:'高周波側'}[line.branch];
        return {...line,label:discovery.labels[i]+(branch?'・'+branch:''),sourceId:f.data+1};
      }));
      return AnalysisData.nmrComparison({series,xLabel:figs[0].xlabel,yLabel:figs[0].ylabel,pointsOnly:true},
        figs.map(f=>p.data[f.data]));
    }
    if(!discovery?.indices?.length||!discovery.labels||discovery.axis==='mode')return null;
    const rows=discovery.indices.map(i=>row(p,i));
    if(!rows.every(r=>r&&compatible(rows[0].d,r.d)))return null;
    const {d,c}=rows[0],centered=c.mode==='spectrum'&&discovery.axis==='field';
    if(d.beam44){
      if(!rows.every(r=>r.d.edc?.length))return null;
      return {xLabel:'E − EF (meV)',yLabel:'信号強度 (a.u.)',
        series:rows.map((r,i)=>({label:discovery.labels[i]+'・'+r.d.angle+'°',points:r.d.edc}))};
    }
    if(discovery.shielding){
      const curves=shieldingCurves(p,rows);
      if(!curves.every(v=>v?.length))return null;
      return {xLabel:'温度 (K)',yLabel:'超伝導体積分率の目安 (%)',
        series:curves.map((points,i)=>({label:discovery.labels[i],points}))};
    }
    if(centered){
      const plot=AnalysisData.nmrComparison({xLabel:d.xlabel,yLabel:d.ylabel,
        series:rows.map((r,i)=>({label:discovery.labels[i],points:r.points}))},rows.map(r=>r.d));
      if(plot.xLabel===AnalysisData.frequencyRatio)return plot;
    }
    const lines=rows.map((r,i)=>{
      const center=centered?feature(p,r,'field')?.center:0;
      if(!finite(center))return null;
      return {label:discovery.labels[i],points:centered?r.points.map(([x,y])=>[x-center,y]):r.points};
    });
    if(!lines.every(Boolean))return null;
    if(c.mode==='t1'){
      // Match the observable used by rateBoundary. Convert only the plotted
      // copy so that saved rates and legacy measurements remain untouched.
      if(rows.every(r=>['s','d'].includes(r.d.material))){
        if(!lines.every(l=>l.points.every(([t])=>t>0)))return null;
        return {series:lines.map(l=>({...l,points:l.points.map(([t,y])=>[t,y/t])})),
          xLabel:'温度 (K)',yLabel:'1/T₁T (s⁻¹ K⁻¹)',pointsOnly:true};
      }
      return {series:lines,xLabel:'温度 (K)',yLabel:'1/T₁ (s⁻¹)'};
    }
    const graph={series:lines,xLabel:centered?(d.material==='s'?'基準周波数からの差 (MHz)':'二本の中心からの差 (MHz)'):d.xlabel,yLabel:d.ylabel};
    if(c.mode==='resist'&&d.ylabel==='規格化抵抗')graph.tcCriterion=MThermal.resistanceCriterion(p,rows,s);
    return graph;
  }
  return {compatible,compare,evidence,selection,series,claim,thermal,crossing,canCompare:(p,i)=>p.data[i]?.sweep43?!!MSweeps.profile(p,p.data[i]):!!row(p,i)};
})();

