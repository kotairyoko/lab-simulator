
// ARPES panels use the recorded EDC and the same angle-resolved acquisition
// for both maps. Only the acquisition recipe belongs in a save or a paper.
globalThis.MBandView=(()=>{
  'use strict';
  const validRun=r=>r&&['Γ–X','Γ–M','X–M'].includes(r.direction)&&[20,77].includes(r.temperature)&&
    MBands.list.some(m=>m.id===r.material44);
  const isMap=f=>!!(f?.beam44&&f.heatmap&&Array.isArray(f.heatmap.runs));
  const signed=n=>String(n).replace('-','−');
  function edc(f){
    const points=f.edc||f.points;
    if(!Array.isArray(points)||!Number.isFinite(f.angle))return;
    const label='θ = '+signed(f.angle)+'°　'+f.direction+'　'+f.temperature+' K';
    return {name:f.title||'光電子のエネルギー分布',kind:'edc',annotations:[],
      xLabel:'E − EF (meV)',yLabel:'信号強度 (a.u.)',series:[{label,points}]};
  }
  const raw=d=>d?.beam44&&d.edc?edc(d):undefined;

  // Both the colour bar and raster use the same lightness-ordered palette.
  // Group neighbouring cells in one path per colour, even on a full map.
  const colors=['#0c1435','#111f4b','#142960','#173475','#173f84','#164a90','#12559a','#0b60a2',
    '#046ba7','#0676a8','#0a81a8','#0f8ca7','#1497a4','#1aa1a0','#22ab9a','#30b494',
    '#46bc8c','#61c584','#7ccc7c','#96d474','#aedb6d','#c4e269','#d9e86b','#ebed72',
    '#f6f17f','#fdf491','#fff7a8','#fffbbe','#ffffd6','#fffef0'];
  const label=(x,y,text,anchor='middle',size=16)=>
    '<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="'+anchor+'">'+text+'</text>';
  const kTicks=[-.4,-.2,0,.2,.4];
  const axis={'Γ–X':'kₓ','Γ–M':'kₓ = kᵧ','X–M':'kᵧ'};
  // The dots in the unwrapped angle plot correspond one to one to the same
  // kF positions on the pocket. Colour represents |Δ|, never photoemission
  // intensity. Use a common 0–24 meV scale for both superconductors.
  const gapColors=['#3888df','#409ada','#48aed9','#58c2d6','#69d6ca','#8be3c0',
    '#bfebac','#e9ec8f','#ffe26e','#ffc353','#ffa448','#fc8041','#f75f3e'];
  const gapColor=g=>gapColors[Math.min(12,Math.round(g/2))];
  function gapChart(f,thumb){
    const first=f.heatmap.runs[0],id=first.material44;
    if(!MBands.tc(id)||first.temperature!==20||f.material44!==id||f.temperature!==20)return '';
    const pocket=MBands.pocket(id),points=f.points;
    if(!Array.isArray(points)||points.length!==pocket.length||
       !points.every((p,i)=>p?.[0]===pocket[i][0]&&Number.isFinite(p[1])&&p[1]>=0&&p[1]<=25))return '';
    const name=id==='cuprate'?'M':'Γ',title='超伝導ギャップの角度依存性・'+name+'点の周り・20 K';
    const px=n=>+n.toFixed(2);
    const scale=92/pocket[0][1],xy=pocket.map(([,x,y])=>[px(126+x*scale),px(120-y*scale)]);
    const dot=(x,y,r,g)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+gapColor(g)+'" stroke="#143346" stroke-width="1.15"/>';
    const frame=(x,y,w,h,fill)=>'<rect class="plot-frame" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="#293e48" stroke-width="1.65"/>';
    let body=frame(16,10,220,220,'#0c1939');
    for(let i=1;i<xy.length;i++){
      const mean=(points[i-1][1]+points[i][1])/2;
      body+='<path d="M'+xy[i-1].join(' ')+'L'+xy[i].join(' ')+'" stroke="'+gapColor(mean)+'" stroke-width="7" stroke-linecap="round"/>';
    }
    body+=xy.slice(0,-1).map(([x,y],i)=>dot(x,y,thumb?7:5.8,points[i][1])).join('');
    if(!thumb){
      body+='<g fill="#e3fbff"><path d="M126 120h78m-78 0l55-55M162 120a36 36 0 0 0-10.54-25.46" fill="none" stroke="#b6d9ed" stroke-width="1.6"/>'+
        '<path d="M150 93l3 9 6-7zM206 120l-9-4v8z"/>'+label(118,139,name,'middle',19)+
        label(171,105,'φ','middle',20)+label(188,140,'+kₓ','middle',17)+'</g>'+
        label(258,37,name+'点の周り','start',20)+label(258,65,'20 K（Tc '+MBands.tc(id)+' K）','start',17)+
        label(258,98,'|Δ| (meV)','start',18);
      body+=gapColors.map((c,i)=>'<rect x="261" y="'+(218-i*9)+'" width="24" height="9.1" fill="'+c+'"/>').join('')+
        '<rect x="261" y="110" width="24" height="117" fill="none" stroke="#46606f"/>'+
        [0,6,12,18,24].map(v=>label(296,228-v*4.5,v,'start',17)).join('');
      const x=a=>px(65+330*a/360),y=g=>px(379-4.9*g);
      body+=frame(57,249,346,139,'#fff');
      for(const v of [0,6,12,18,24]){
        body+='<path d="M58 '+y(v)+'H402" stroke="#d9e4e5"/>'+label(50,y(v)+5,v,'end',17);
      }
      for(let a=0;a<=360;a+=45){
        body+='<path d="M'+x(a)+' 250V387" stroke="#e5ebed"/>'+label(x(a),409,a,'middle',16);
      }
      body+='<polyline points="'+points.map(([a,g])=>x(a)+','+y(g)).join(' ')+'" fill="none" stroke="#294f61" stroke-width="2"/>'+
        points.map(([a,g])=>dot(x(a),y(g),4.15,g)).join('')+
        label(230,436,'+kₓ からの角度 φ (°)','middle',18)+
        '<text transform="translate(20 318) rotate(-90)" font-size="18" text-anchor="middle">|Δ| (meV)</text>';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" class="mx-plot'+(thumb?' figure-thumbnail':'')+
      '" role="img" aria-label="'+title+'" viewBox="'+(thumb?'14 8 224 224':'0 0 420 448')+'"><title>'+title+'</title>'+
      '<desc>フェルミ面上の各点で、フェルミ準位を中心に対称化したスペクトルをフィット。'+
      (id==='cuprate'?'対角線上の4点でギャップがほぼゼロになる。':'正孔ポケットでは全方向で約9 meV。')+'</desc>'+
      '<g font-family="system-ui,sans-serif" fill="#244550">'+body+'</g></svg>';
  }
  const cache=new WeakMap();
  function chart(f,thumb=false){
    if(!isMap(f))return '';
    const runs=f.heatmap.runs,fs=f.derived==='fermi',diff=f.derived==='second',first=runs[0];
    const gap=f.derived==='gap';
    if(runs.length!==(fs||gap?3:1)||!runs.every(validRun)||runs.some(r=>r.temperature!==first.temperature||
        r.material44!==first.material44)||new Set(runs.map(r=>r.direction)).size!==runs.length)return '';
    if(gap)return gapChart(f,thumb);
    const key=JSON.stringify([f.derived,runs]);
    let entry=cache.get(f);
    if(entry?.key!==key){entry={key};cache.set(f,entry);}
    const form=thumb?'preview':'full';
    if(entry[form])return entry[form];
    const X=fs?71:76,Y=34,W=fs?300:340,H=fs?300:214;
    const center=X+W/2,mid=Y+H/2,end=X+W,base=Y+H,bar=end+18;
    // Reuse the raster for thumbnails and full-size views. Drop the dense
    // intensity matrix after rendering; keep only its axis ranges.
    if(!entry.raster){
      const {x,y,z}=fs?MBands.surface(runs):MBands.map(first,diff);
      entry.x=x;entry.y=y;
      entry.raster=MArpes.raster(X,Y,W,H,x.length,y.length,(u,v)=>
        z[y.length-1-Math.floor(v*y.length)][Math.floor(u*x.length)],colors);
    }
    const {x,y}=entry;
    const fraction=(values,v)=>(.5+(values.length-1)*(v-values[0])/(values.at(-1)-values[0]))/values.length;
    const sx=k=>+(X+W*fraction(x,k)).toFixed(2);
    const sy=e=>+(Y+H*(1-fraction(y,e))).toFixed(2);
    const xName=(fs?'kₓ':axis[first.direction])+' (Å⁻¹)',yName=fs?'kᵧ (Å⁻¹)':'E − EF (meV)';
    const title=(fs?'フェルミ面の強度分布':(diff?'光電子強度の二階微分':'バンド分散')+'・'+first.direction)+'・'+first.temperature+' K';
    const quantity=fs?'フェルミ準位から±6 meV':diff?'−∂²I/∂E²（正の部分）':'光電子強度';
    const cut=fs&&MBands.surfaceCut(first.material44);
    const width=bar+46,height=base+(fs?82:55);
    const view=thumb?[X-2,Y-2,W+4,H+4]:[0,0,width,height];
    // Matrix row 0 holds the lowest energy or kᵧ. On screen this is at
    // the bottom, not the top. Cell centres coincide with the saved grid.
    let body=entry.raster;
    if(!fs)body+='<path d="M'+X+' '+sy(0)+'H'+end+'" stroke="white" stroke-dasharray="5 4" stroke-width="1.35" opacity=".84"/>';
    body+='<rect class="plot-frame" x="'+X+'" y="'+Y+'" width="'+W+'" height="'+H+'" fill="none" stroke="#293e48" stroke-width="1.65"/>';
    if(!thumb){
      if(fs){
        const row=sy(cut.ky);
        body+='<g class="surface-cut" fill="#ff9951">'+
          '<path d="M'+X+' '+row+'H'+end+'" stroke="#ff9951" stroke-width="1.3" opacity=".85"/>'+
          '<path d="M'+X+' '+row+'l11 -6v12zM'+end+' '+row+'l-11 -6v12z" stroke="#493322" stroke-width=".8"/></g>'+
          label(center,base+71,'橙線の断面　'+cut.label,'middle',17);
      }
      // Connect the representative EDC to its own detector channel. Do
      // not mark it on the second derivative or stitched Fermi map.
      if(!fs&&!diff&&Number.isFinite(first.angle)){
        const k=sx(MBands.channelK(first));
        body+='<g fill="#9f4619">'+label(center,Y-11,'θ = '+first.angle+'°')+
          '<path d="M'+k+' '+Y+'v'+H+'" stroke="#ffab55" stroke-width="1.4" stroke-dasharray="3 4"/>'+
          '<path d="M'+(k-5)+' '+Y+'h10l-5 8z" fill="#ffab55"/></g>';
      }
      const yt=fs?kTicks:[-200,-150,-100,-50,0];
      const xt=kTicks.map(k=>sx(k)),ys=yt.map(v=>sy(v));
      const path=xt.map(u=>'M'+u+' '+Y+'v5M'+u+' '+base+'v-5').join('')+
        ys.map(v=>'M'+X+' '+v+'h5M'+end+' '+v+'h-5').join('');
      body+='<path d="'+path+'" stroke="#fff" stroke-width="1.35"/>'+
        xt.map((u,i)=>label(u,base+21,signed(kTicks[i]))).join('')+
        ys.map((v,i)=>label(X-8,v+5,signed(yt[i]),'end')).join('')+
        label(center,base+46,xName,'middle',18)+
        '<text transform="translate(19 '+mid+') rotate(-90)" font-size="18" text-anchor="middle">'+yName+'</text>'+
        label(X,Y-11,(fs?'3方位':first.direction)+'　'+first.temperature+' K','start',17)+label(end,Y-11,quantity,'end',16);
      const h=H-60,step=h/colors.length,top=Y+30;
      body+=label(bar+7,top-10,'強')+label(bar+7,top+h+21,diff?'0':'弱')+
        colors.map((c,i)=>'<rect x="'+bar+'" y="'+(top+h-(i+1)*step).toFixed(2)+'" width="14" height="'+(step+.35).toFixed(2)+'" fill="'+c+'"/>').join('')+
        '<rect x="'+bar+'" y="'+top+'" width="14" height="'+h+'" stroke="#41535b" stroke-width=".7" fill="none"/>';
    }
    entry[form]='<svg xmlns="http://www.w3.org/2000/svg" class="mx-plot'+(thumb?' figure-thumbnail':'')+
      '" role="img" aria-label="'+title+'" viewBox="'+view.join(' ')+'"><title>'+title+'</title>'+
      '<desc>'+xName+' / '+yName+' / '+quantity+'。明るいほど強い。'+(fs?'フェルミ準位近傍の強度を積分。断面は'+cut.label+'。':'白の破線はフェルミ準位。')+(!fs&&!diff&&Number.isFinite(first.angle)?'橙色の破線は代表角度での測定位置。':'')+'</desc>'+
      '<g font-family="system-ui,sans-serif" fill="#244550">'+body+'</g></svg>';
    return entry[form];
  }
  return {edc,raw,isMap,chart};
})();

