
// Beamline analyses use the actual cut, not a second visit to the facility.
// Keep the peak energies rather than a raster in every save. The intensity
// line shape is reconstructed on display with a temperature-dependent cutoff.
globalThis.MArpes=(()=>{
  'use strict';
  const cuts=['Γ–M','Γ–X','X–M'];
  const round=(x,n=3)=>Number(x.toFixed(n));
  const valid=pts=>Array.isArray(pts)&&pts.length>=5&&pts.every((pt,i)=>
    Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite)&&(!i||pt[0]>pts[i-1][0]));
  function capture(p,d,dispersion){
    if(p.kind!=='arpes'||!valid(d.points)||typeof dispersion!=='function')return;
    // The existing peak plot only covers |k| <= .21. Store the outer detector
    // channels too, otherwise a pocket crossing EF outside that plot is lost.
    d.outerChannels=[];
    for(let i=-72;i<=72;i++){
      const k=i/200;
      if(k>=d.points[0][0]&&k<=d.points.at(-1)[0])continue;
      d.outerChannels.push([k,round(dispersion(k),4)]);
    }
  }
  // E(k) = a k² + b k + c. Fit the measured dispersion, including small
  // left/right asymmetries. Do not estimate a minimum from a truncated arm.
  function fit(pts){
    const avg=fn=>pts.reduce((v,[k,e])=>v+fn(k,e),0)/pts.length;
    const k=avg(x=>x),q=avg(x=>x*x),e=avg((x,y)=>y);
    const kk=q-k*k,kq=avg(x=>x*x*x)-k*q,qq=avg(x=>x**4)-q*q;
    const ke=avg((x,y)=>x*y)-k*e,qe=avg((x,y)=>x*x*y)-q*e;
    const det=kk*qq-kq*kq;
    if(!(det>0))return null;
    const a=(kk*qe-kq*ke)/det,b=(qq*ke-kq*qe)/det,c=e-a*q-b*k;
    const vertex=-b/(2*a),bottom=c-b*b/(4*a),curve=x=>a*x*x+b*x+c;
    if(!(a>0&&vertex>pts[0][0]&&vertex<pts.at(-1)[0]&&Number.isFinite(bottom)))return null;
    const rms=Math.sqrt(avg((x,y)=>(y-curve(x))**2));
    if(Math.min(pts[0][1],pts.at(-1)[1])-bottom<=3*rms)return null;
    return {bottom,curve};
  }
  // Use the same fit for the thesis robustness check as for the notebook.
  function bottomCheck(pts){
    if(!valid(pts))return;
    const trim=Math.max(1,Math.floor(pts.length/6)),inner=pts.slice(trim,-trim);
    if(!valid(inner))return;
    const a=fit(pts),b=fit(inner);
    if(a&&b)return {full:a.bottom,limited:b.bottom,inner};
  }
  // Use only acquired channels for the measurement preview. Preparing a
  // publication map (including legacy extrapolation) remains a separate task.
  function measuredMap(d){
    if(d.beam44)return; // Only the EDC is available before analysis.
    if(d.mode!=='arpes'||!valid(d.points)||!valid(d.outerChannels))return;
    const [,dir,t]=MScience.conditionKey(d).split('|');
    if(!cuts.includes(dir)||!(+t>0))return;
    return {derived:'intensity',points:wide({d}),heatmap:{dir,temp:+t,fine:!!d.fine}};
  }
  function cutsOf(p){
    return p.data.flatMap((d,i)=>{
      if(d.beam44||d.mode!=='arpes'||!d.analyzed||!valid(d.points))return [];
      const [,dir,t]=MScience.conditionKey(d).split('|');
      const model=fit(d.points);
      if(!model||!cuts.includes(dir)||!(+t>0))return [];
      return [{d,i,dir,temp:+t,model}];
    });
  }
  // Older notebooks have the narrow peak plot only. Make the model-based
  // extrapolation explicit; never backfill old acquisitions as measurements.
  function wide(r){
    const {d,model}=r;
    const pts=d.points.slice();
    if(valid(d.outerChannels))pts.push(...d.outerChannels);
    else for(let i=-72;i<=72;i++){
      const k=i/200;
      if(k<d.points[0][0]||k>d.points.at(-1)[0])pts.push([k,round(model.curve(k),4)]);
    }
    return pts.sort((a,b)=>a[0]-b[0]);
  }
  function crossing(r){
    const ps=wide(r),values=[];
    for(let i=1;i<ps.length;i++){
      const [k,e]=ps[i-1],[x,y]=ps[i];
      if(e<0&&y>=0||e>=0&&y<0)values.push(k-e*(x-k)/(y-e));
    }
    return values.length===2&&values[0]<0&&values[1]>0?values:null;
  }
  const kindNames={map:'二次元強度マップ',fermi:'フェルミ面',bottom:'バンド底の温度依存性'};
  function options(p){
    const out={map:[],fermi:[],bottom:[]},rows=cutsOf(p);
    const best=new Map();
    for(const r of rows){
      const key=r.dir+'|'+r.temp,old=best.get(key);
      if(!old||!old.d.outerChannels&&r.d.outerChannels||
        !!old.d.outerChannels===!!r.d.outerChannels&&(r.d.prep||0)>(old.d.prep||0))best.set(key,r);
      if(!p.figs.some(f=>f.derived==='intensity'&&f.data===r.i))
        out.map.unshift({id:'map-'+r.i,label:'測定'+(r.i+1)+'　'+r.dir+'・'+r.temp+' K',rows:[r]});
    }
    for(const temp of new Set(rows.map(r=>r.temp))){
      const pair=[best.get('Γ–X|'+temp),best.get('Γ–M|'+temp)];
      if(!pair.every(r=>r&&crossing(r)))continue;
      if(!p.figs.some(f=>f.key==='arpes:fermi-'+temp))
        out.fermi.push({id:'fermi-'+temp,label:temp+' K・Γ–X と Γ–M',rows:pair});
    }
    cuts.forEach((dir,i)=>{
      const group=[...best.values()].filter(r=>r.dir===dir).sort((a,b)=>a.temp-b.temp);
      if(group.length<2)return;
      // Keep a published or presented series intact when a new T is added.
      const id='bottom-'+i+'-'+group.map(r=>r.temp).join('-');
      if(!p.figs.some(f=>f.key==='arpes:'+id))
        out.bottom.push({id,label:dir+'・'+group.map(r=>r.temp).join('、')+' K',rows:group});
    });
    return out;
  }
  function actions(s,p,ana){
    if(p.kind!=='arpes'||!p.data.some(d=>!d.beam44&&d.analyzed))return;
    const all=options(p);
    for(const [k,group] of Object.entries(all)){
      const name=kindNames[k],row=group.find(g=>g.id===p.arpesChoice?.[k])||group[0];
      if(group.length>1)ana('arpes:source-'+k,name+'のデータを選ぶ','選択中　'+row.label,'',true);
      if(row)ana('arpes:'+row.id,name+'を描く',row.label+'。'+({
        map:'波数とエネルギーごとの光電子強度を色で表す。',
        fermi:'フェルミ準位を横切る位置から、Γ点の周りの輪郭を推定する。',
        bottom:'各温度で分散に放物線を当てはめ、底の位置を比べる。'
      })[k]);
      else if(k!=='map'&&!p.figs.some(f=>f.derived===(k==='fermi'?'fermi':'bandBottom')))
        ana('arpes:'+k,name+'を描く',k==='fermi'?'Γ点から伸びる二方向のデータを使う。':'結晶方位をそろえて温度を変える。',
          k==='fermi'?'同じ温度でΓ–XとΓ–Mの分散を描こう。':'同じ方向で2通り以上の温度の分散を描こう。');
    }
  }
  function choose(s,p,arg){
    const [action,k,n]=arg.split('-');
    if(!Object.hasOwn(kindNames,k)||p.kind!=='arpes')return;
    const group=options(p)[k];
    if(action==='pick'){
      if(group[+n])(p.arpesChoice??={})[k]=group[+n].id;
      return;
    }
    const start=Number(n)||0;
    const items=group.slice(start,start+5).map((r,i)=>({id:'sci:arpes:pick-'+k+'-'+(start+i),label:r.label}));
    if(start>0)items.push({id:'sci:arpes:source-'+k+'-'+(start-5),label:'前の5件'});
    if(start+5<group.length)items.push({id:'sci:arpes:source-'+k+'-'+(start+5),label:'次の5件'});
    items.push({id:'sci:stay',label:'そのままにする'});
    MX.ask(s,'me',kindNames[k]+'にはどのデータを使おうか。',items);
  }
  function build(kind,row){
    const rows=row.rows,r=rows[0],temp=r.temp,estimated=rows.some(x=>!valid(x.d.outerChannels));
    const f={mode:'arpes',key:'arpes:'+row.id,measured:Math.max(...rows.map(x=>x.d.w||0))};
    if(kind==='map'){
      return {...f,data:r.i,derived:'intensity',title:'二次元強度マップ・'+row.label,
        xlabel:'波数 (Å⁻¹)',ylabel:'E − E_F (meV)',points:wide(r),
        heatmap:{temp,dir:r.dir,fine:!!r.d.fine,estimated},
        observation:'明るい帯をたどると、分散を描いたときに拾ったピークと重なった。破線はフェルミ準位だ。'+
          (estimated?'以前の記録なので、測定範囲の外は放物線で外挿している。':'')};
    }
    f.dataIndices=rows.map(x=>x.i);
    if(kind==='fermi'){
      const [x,m]=rows.map(crossing),diag=m.map(v=>v/Math.SQRT2);
      const points=[...x.map(k=>[round(k,5),0]),...diag.map(k=>[round(k,5),round(k,5)])];
      return {...f,derived:'fermi',points,title:'フェルミ面の推定・'+temp+' K',
        xlabel:'kₓ (Å⁻¹)',ylabel:'kᵧ (Å⁻¹)',heatmap:{temp,estimated},
        observation:'Γ–XとΓ–Mでフェルミ準位を横切る位置を求めた。'+(estimated?'古い記録の交点は外挿値だ。':'')+
          '面内の四回対称性を仮定して、測っていない方向を補間した。別の方向でもこの輪郭を確かめたい。'};
    }
    const points=rows.map(x=>[x.temp,round(x.model.bottom,2)]);
    const delta=round(points.at(-1)[1]-points[0][1],2);
    return {...f,derived:'bandBottom',points,title:'バンド底の温度依存性・'+row.label,
      xlabel:'温度 (K)',ylabel:'バンド底 E − E_F (meV)',originalSeries:[{label:r.dir,points}],
      observation:r.dir+'の分散に放物線を当てはめた。'+points[0][0]+' Kと'+points.at(-1)[0]+' Kを比べると、'+
        (Math.abs(delta)<1?'バンド底の差は1 meV未満だ。誤差の範囲も確かめよう。':
        '高温のほうが約'+Math.abs(delta).toFixed(1)+' meV'+(delta>0?'浅い。':'深い。')+'ほかの方向でも同じかな。')};
  }
  function derive(s,p,arg,grade){
    if(p.kind!=='arpes')return;
    const k=arg.split('-')[0];
    if(k==='source')return choose(s,p,arg);
    const row=options(p)[k]?.find(x=>x.id===arg);
    if(!row)return;
    const f=build(k,row),base=MScience.combinedGrade(row.rows.map(r=>grade(s,p,r.d)));
    if(!MScience.gradeFigure(s,p,f,base,true))return;
    p.figs.push(f);
    MScience.result(s,p,f);
  }

  // Quantise a continuous intensity scale into compact SVG runs. Each colour
  // is a single path so opening a long notebook does not create a DOM node
  // for every detector pixel. All coordinates come from finite saved points.
  const palette=['#101936','#142552','#19376a','#154b7d','#105f88','#067489','#07898b',
    '#149c8b','#26b087','#4bc07c','#77cf71','#a5dc67','#cee56b','#f0e97c','#fff4a7','#fffdd9'];
  function raster(x,y,width,height,n,m,intensity,colors=palette){
    const paths=colors.map(()=>[]),max=colors.length-1;
    for(let i=0;i<n;i++){
      let last=-1,start=0;
      for(let j=0;j<=m;j++){
        const value=j===m?-1:Math.min(max,Math.max(0,Math.round(max*intensity((i+.5)/n,(j+.5)/m))));
        if(value!==last){
          if(last>0)paths[last].push('M'+i+' '+start+'v'+(j-start));
          last=value;start=j;
        }
      }
    }
    return '<svg x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'" viewBox="0 0 '+n+' '+m+'" preserveAspectRatio="none" shape-rendering="crispEdges">'+
      '<rect width="'+n+'" height="'+m+'" fill="'+colors[0]+'"/><g transform="translate(.5,0)" stroke-width="1.03" fill="none">'+
      paths.map((row,i)=>row.length?'<path stroke="'+colors[i]+'" d="'+row.join('')+'"/>':'').join('')+'</g></svg>';
  }
  const isMap=f=>f?.beam44?!!globalThis.MBandView?.isMap(f):!!f?.heatmap&&['fermi','intensity'].includes(f.derived);
  const label=(x,y,t,anchor='middle',color='#18384a')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+color+'">'+t+'</text>';
  function scale(x,y,h){
    return label(x+6,y-6,'強')+palette.map((c,i)=>'<rect x="'+x+'" y="'+(y+h*(15-i)/16)+'" width="12" height="'+(h/16+.3)+'" fill="'+c+'"/>').join('')+
      label(x+6,y+h+14,'弱');
  }
  function chart(f,thumb=false){
    if(f?.beam44)return globalThis.MBandView?.chart(f,thumb)||'';
    if(!isMap(f))return '';
    const h=f.heatmap,T=h.temp,ps=f.points,fs=f.derived==='fermi';
    if(!(T>0&&Number.isFinite(T))||!Array.isArray(ps)||!ps.every(q=>q.length===2&&q.every(Number.isFinite))||
       (fs?ps.length!==4:!valid(ps)||!cuts.includes(h.dir)))return '';
    const title=(fs?'フェルミ面の推定':'ARPES二次元強度マップ・'+h.dir)+'・'+T+' K';
    let body='';
    const ticks=[-.3,-.15,0,.15,.3],num=x=>String(x).replace('-','−');
    if(!fs){
      const w=thumb?96:180,m=thumb?68:124;
      const mu=[],gamma=(h.fine?3.3:4.5)+T*.025;
      for(let i=0,j=1;i<w;i++){
        const k=.72*((i+.5)/w-.5);
        while(j<ps.length-1&&ps[j][0]<k)j++;
        const [u,v]=ps[j-1],[x,y]=ps[j];
        mu.push(v+(k-u)*(y-v)/(x-u));
      }
      // Spectral width in meV. A Fermi factor suppresses unoccupied states.
      body=raster(42,23,288,168,w,m,(u,v)=>{
        const E=20-140*v,dE=E-mu[Math.floor(u*w)];
        return Math.sqrt(1/(1+Math.exp(E/(.08617*T)))/(1+(dE/gamma)**2));
      });
      body+='<path d="M42 47H330" stroke="#fff" stroke-dasharray="4 3" opacity=".8"/>'+
        label(42,15,'E − E_F (meV)','start')+label(330,15,h.dir+'　'+T+' K','end')+scale(346,42,128)+
        ticks.map(k=>label(186+k*400,207,num(k))).join('')+
        [0,-30,-60,-90,-120].map(E=>label(36,51-E*1.2,num(E),'end')).join('')+
        label(186,225,'波数 k (Å⁻¹)');
    }else{
      // Fourfold angular interpolation between two measured cuts through Γ.
      // X–M is a zone-edge cut, never used as a radial cut through Γ.
      const d=ps.map(([x,y])=>Math.hypot(x,y)),kx=(d[0]+d[1])/2,km=(d[2]+d[3])/2;
      const n=thumb?92:168;
      body=raster(48,21,180,180,n,n,(u,v)=>{
        const x=.72*(u-.5),y=.72*(.5-v),r2=x*x+y*y;
        const weight=r2?4*x*x*y*y/(r2*r2):0;
        const kF=kx+(km-kx)*weight;
        return 1/(1+((Math.sqrt(r2)-kF)/.012)**2);
      });
      body+='<path d="M48 111H228M48 201L228 21" stroke="#d9f6ff" opacity=".66" stroke-dasharray="3 3"/>'+
        label(138,103,'Γ','middle','#fff')+label(48,15,'kᵧ (Å⁻¹)','start')+label(228,15,T+' K','end')+
        ticks.map(k=>label(138+250*k,217,num(k))+label(42,115-250*k,num(k),'end')).join('')+
        label(138,234,'kₓ (Å⁻¹)')+
        ps.map(([x,y])=>'<circle cx="'+round(138+x*250)+'" cy="'+round(111-y*250)+'" r="4.8" fill="#fff" stroke="#081433" stroke-width="1.7"/>').join('')+
        label(243,41,'E = E_F','start')+label(243,67,'○ '+(h.estimated?'推定を含む':'交点'),'start')+
        label(243,90,'Γ–X','start')+label(243,107,kx.toFixed(3)+' Å⁻¹','start')+
        label(243,130,'Γ–M','start')+label(243,147,km.toFixed(3)+' Å⁻¹','start')+
        label(243,175,'四回対称を仮定','start')+label(243,192,'方向間は補間','start')+scale(346,42,106);
    }
    body+='<rect class="plot-frame" '+(fs?'x="48" y="21" width="180" height="180"':'x="42" y="23" width="288" height="168"')+
      ' fill="none" stroke="#293e48" stroke-width="1.65"/>';
    return '<svg xmlns="http://www.w3.org/2000/svg" class="mx-plot'+(thumb?' figure-thumbnail':'')+'" role="img" aria-label="'+title+'" viewBox="0 0 378 238">'+
      '<title>'+title+'</title><g font-size="12">'+body+'</g></svg>';
  }
  return {capture,actions,choose,derive,isMap,chart,measuredMap,raster,bottomCheck};
})();

