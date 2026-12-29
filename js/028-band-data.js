
// Simulated ARPES datasets. Energies are in meV relative to the chemical
// potential. These are fictional square-zone teaching models, not material fits.
globalThis.MBands=(()=>{
  'use strict';
  const list=[
    ['dirac','トポロジカル絶縁体','Γ点の近くで、表面のバンドが直線的に交わる。'],
    ['weyl','交替磁性体','磁気転移は50 K。Γ–X方向でワイル点の候補を探す。'],
    ['cuprate','銅酸化物高温超伝導体','超伝導転移は65 K。20 Kの3方位でギャップの角度依存性を調べる。'],
    ['simple','単純金属','放物線を描くバンドと、丸いフェルミ面を比べる。'],
    ['chain','擬一次元導体','原子の鎖に沿う方向と、鎖を横切る方向を比べる。'],
    ['heavy','重い電子系','45 K付近で目立ち始める電子の混成を追う。'],
    ['iron','鉄系超伝導体','超伝導転移は35 K。20 Kの3方位で正孔ポケットのギャップを調べる。'],
    ['rashba','極性半導体','ラシュバ効果で二つに分かれたバンドを追う。'],
    ['flat','平坦バンド金属','リープ格子で、波数を変えても動かないバンドを探す。'],
    ['density','電荷密度波物質','60 Kで周期が変わる。折り返されたバンドを探す。']
  ].map(([id,name,description])=>({id,name,description}));
  const tc=m=>m==='cuprate'?65:m==='iron'?35:undefined;
  const ids=new Set(list.map(t=>t.id));
  const dirs=['Γ–M','Γ–X','X–M'];
  const axis=(n,a,b)=>Array.from({length:n},(_,i)=>+(a+(b-a)*i/(n-1)).toFixed(6));
  const dk=3,ks=axis(120*dk+1,-.45,.45),grid=axis(121,-.45,.45),es=axis(116,-200,30);
  // Along Γ–M the horizontal coordinate is kx = ky; along X–M it is ky.
  const path=(dir,k)=>dir==='Γ–M'?[k,k]:dir==='Γ–X'?[k,0]:[.45,k];
  const sq=x=>x*x;
  const round=x=>Math.round(x*10000)/10000;
  // [pole energy, relative spectral weight, extra broadening].
  // The superconducting occupied and empty branches share unit total weight.
  function sc(e,g,w=1){
    if(!g)return [[e,w]];
    const r=Math.hypot(e,g),u=(1+e/r)/2;
    return [[-r,w*(1-u)],[r,w*u]];
  }
  function poles(m,t,x,y){
    const a=sq(Math.sin(Math.PI*x/.9)),b=sq(Math.sin(Math.PI*y/.9)),u=a+b;
    const cx=1-2*a,cy=1-2*b;
    // Include a deeper valence band when the Fermi pocket lies outside
    // the cut. The same band must appear in all projections and EDCs.
    const valence=[-142+73*a-42*b,.28+.39*a,4];
    switch(m){
      case 'dirac':{
        const v=194*Math.sqrt(u);
        return [[-88+v,1],[-88-v,.85],valence];
      }
      case 'weyl':{
        // A plane through a pair of nodes. Out-of-plane dispersion and
        // chirality cannot be established by this plane alone.
        const r=Math.hypot(210*(a-.5),125*Math.sqrt(b),t<50?0:33);
        return [[-43+28*b+r,1],[-43+28*b-r,.94],valence];
      }
      case 'cuprate':{
        const e=-116*(cx+cy)+60*cx*cy+46;
        return sc(e,t<tc(m)?12*(cx-cy):0);
      }
      case 'chain':return [[-88+230*a+27*b,1],[-162+66*b+9*a,.34+.28*a,3]];
      case 'heavy':{
        const c=-155+270*u,f=-21+2*u,mid=(c+f)/2;
        const v=t<45?17:4,r=Math.hypot((c-f)/2,v),mix=(c-f)/(2*r);
        const w=t<45?.62:.12;
        return [[mid-r,((1-mix)+w*(1+mix))/2,t<45?0:5],
          [mid+r,((1+mix)+w*(1-mix))/2,t<45?0:5],valence];
      }
      case 'iron':{
        const g=t<tc(m)?9:0;
        return [...sc(84-210*u,g),...sc(-70+220*(1-a)+370*b,g),
          ...sc(-70+220*(1-b)+370*a,g),valence];
      }
      case 'rashba':{
        const e=-54+228*u,v=96*Math.sqrt(Math.max(0,a*(1-a)+b*(1-b)));
        return [[e-v,1],[e+v,.87],valence];
      }
      case 'flat':{
        const e=-78+4*cx*cy,v=142*Math.sqrt(Math.max(0,2-u));
        return [[e+v,1],[e,.8],[e-v,1],valence];
      }
      case 'density':{
        const e=-132+180*a+177*b;
        if(t>=60)return [[e,1],valence];
        const diff=180*(a-.5),r=Math.hypot(diff,28),mid=e-diff;
        return [[mid-r,.59-.41*diff/r],[mid+r,.59+.41*diff/r],valence];
      }
      default:return [[-128+246*u,1],valence];
    }
  }
  // A short reproducible measurement record replaces thousands of saved
  // pixels. The simulated counting noise is a function of bin and exposure.
  function metadata(d){
    const {material44,direction,temperature,angle,fine,seed}=d;
    return {beam44:true,material44,direction,temperature,angle,fine:!!fine,seed};
  }
  const noise=(s,i,j)=>{
    let v=(s|0)^Math.imul(i+1,0x1f123bb5)^Math.imul(j+1,0x52e69713);
    v=Math.imul(v^(v>>>16),0x7feb352d);
    return ((v^(v>>>15))>>>0)/4294967296-.5;
  };
  const width=d=>(d.fine?4.4:6.4)+.027*d.temperature;
  // Convolution with a finite experimental resolution is approximated by
  // effective widths. Occupation and spectral width are independent factors.
  const occupation=(t,e)=>1/(1+Math.exp(e/Math.hypot(t*.08617,2.15)));
  const populations={20:es.map(e=>occupation(20,e)),77:es.map(e=>occupation(77,e))};
  function spectral(rows,e,w){
    let value=0;
    for(let l=0;l<rows.length;l++){
      const pole=rows[l],gamma=w+(pole[2]||0)+.017*Math.abs(pole[0]);
      value+=pole[1]*w*gamma/(sq(e-pole[0])+gamma*gamma);
    }
    return value;
  }
  function spectrum(d,i){
    const [x,y]=path(d.direction,ks[i]);
    return traceAt(d,x,y,i);
  }
  const matrixElement=(x,y)=>.9+.09*Math.sin(7*x+4*y);
  function traceAt(d,x,y,i){
    const w=width(d),t=d.temperature;
    const rows=poles(d.material44,t,x,y);
    const matrix=matrixElement(x,y);
    return es.map((e,j)=>{
      const occ=populations[t]?.[j]??occupation(t,e);
      const photo=matrix*spectral(rows,e,w)*occ;
      const scatter=(.17+Math.sqrt(photo))*(d.fine?.023:.054)*noise(d.seed,i,j);
      return Math.round(Math.max(0,photo+.009+.023*occ+scatter)*100000)/100000;
    });
  }
  // Apply a narrow binomial filter before taking the negative second
  // difference along energy only. Positive ridges mark local concavity.
  function derivative(trace){
    const smooth=trace.map((_,i)=>{
      const v=j=>trace[Math.max(0,Math.min(j,trace.length-1))];
      return (v(i-3)+6*v(i-2)+15*v(i-1)+20*v(i)+15*v(i+1)+6*v(i+2)+v(i+3))/64;
    });
    return smooth.map((v,i)=>!i||i===smooth.length-1?0:Math.max(0,(2*v-smooth[i-1]-smooth[i+1])/4));
  }
  function scaled(x,y,z){
    const peak=Math.max(...z.map(row=>Math.max(...row)))||1;
    for(const row of z)for(let i=0;i<row.length;i++)row[i]=round(row[i]/peak);
    return {x:x.slice(),y:y.slice(),z};
  }
  function map(d,second=false){
    if(!d||!ids.has(d.material44)||!dirs.includes(d.direction))return;
    const cols=ks.map((_,i)=>second?derivative(spectrum(d,i)):spectrum(d,i));
    return scaled(ks,es,es.map((_,j)=>cols.map(col=>col[j])));
  }
  // Each exposure includes one adjacent two-angle scan in addition to the
  // symmetry cut. Stitch the overlapping windows, not just three line cuts.
  function angularRuns(runs){
    if(!Array.isArray(runs)||runs.length!==3)return;
    const ds=dirs.map(dir=>runs.find(d=>d?.direction===dir));
    if(ds.every(d=>d&&ids.has(d.material44)&&d.material44===ds[0].material44&&d.temperature===ds[0].temperature))return ds;
  }
  // Fix the section before varying the energy window. The corner pocket
  // and the cuprate's near-nodal arcs both miss the central cut.
  function surfaceCut(material){
    const ky=material==='flat'?.30:material==='cuprate'?.195:0;
    return {ky,label:'kᵧ = '+(ky===.30?'0.30':ky)+' Å⁻¹'};
  }
  function surface(runs,narrow=false){
    const ds=angularRuns(runs);
    if(!ds)return;
    const {material44:m,temperature:t}=ds[0];
    const patches=ds.map((d,n)=>({center:(n-1)*.3,seed:d.seed,width:width(d),fine:d.fine}));
    const window=(narrow?[-2,0,2]:[-6,-4,-2,0,2,4,6]).map(e=>[e,occupation(t,e)]);
    const z=grid.map((y,j)=>grid.map((x,i)=>{
      const rows=poles(m,t,x,y);
      let val=0,sum=0;
      for(const p of patches){
        const a=Math.min(1,(.17-Math.abs(x-p.center))/.04);
        if(a<=0)continue;
        let flux=0;
        for(const [e,occ] of window)flux+=occ*spectral(rows,e,p.width);
        const scatter=(p.fine?.01:.025)*noise(p.seed,i,j);
        val+=a*(flux/(window.length/2)+scatter);sum+=a;
      }
      return Math.max(0,val/sum);
    }));
    return scaled(grid,grid,z);
  }
  // Sample the hole pocket in its own coordinates, centred on M (cuprate)
  // or Γ (iron). Locate kF from the underlying ungapped dispersion of this
  // teaching model, independent of whether a 77 K exposure has been taken.
  function pocket(m){
    if(!tc(m))return;
    const center=m==='cuprate' ? .45 : 0;
    return axis(41,0,360).map(deg=>{
      const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
      let lo=0,hi=.45/Math.max(Math.abs(c),Math.abs(s));
      for(let i=0;i<32;i++){
        const k=(lo+hi)/2;
        if(poles(m,77,center+k*c,center+k*s)[0][0]>0)lo=k;
        else hi=k;
      }
      return [deg,lo*c,lo*s];
    });
  }
  // Estimate |Δ| from the symmetrised EDC at kF.
  // Reflection about EF removes the Fermi cutoff for a symmetric pair of poles.
  // Fit both broadened peaks together; simply finding the brightest pixel
  // would merge the peaks at small gaps. The sign is not measured here.
  function gap(runs){
    const ds=angularRuns(runs);
    if(!ds||ds[0].temperature!==20||!tc(ds[0].material44))return;
    const m=ds[0].material44,zero=es.indexOf(0);
    const fold=k=>m==='cuprate'?k+(k>0?-.45:.45):k;
    const points=[];
    for(const [deg,u,v] of pocket(m)){
      if(deg===360){points.push([deg,points[0][1]]);break;}
      const x=fold(u),y=fold(v);
      // Each window includes energy scans. The nearest window covers kF
      // even in the overlap; keep its own counting noise and resolution.
      const d=ds[x<-.15?0:x>.15?2:1],w=width(d);
      const trace=traceAt(d,x,y,ks.length+deg),matrix=matrixElement(x,y);
      const signal=Array.from({length:16},(_,j)=>(trace[zero-j]+trace[zero+j]-2*.009-.023)/matrix);
      let best=Infinity,fit=0;
      for(let g=0;g<=25;g+=.25){
        const pair=sc(0,g);
        const loss=signal.reduce((sum,z,j)=>sum+sq(z-spectral(pair,es[zero+j],w)),0);
        if(loss<best){best=loss;fit=g;}
      }
      points.push([deg,fit]);
    }
    return points;
  }
  const maxIndex=a=>a.reduce((best,v,i)=>v>a[best]?i:best,0);
  // Fixed channel per material and direction, shared across temperatures.
  // This also keeps differences in the EDCs distinct from a change of angle.
  function channel(m,dir){
    let best=-Infinity,slot=60;
    for(let i=65;i<=112;i+=2){
      const [x,y]=path(dir,ks[i*dk]);
      let score=0;
      for(const t of [20,77]){
        const rows=poles(m,t,x,y);
        for(const [e,w] of rows)score+=w*Math.exp(-sq((e+72)/45));
      }
      if(score>best){slot=i;best=score;}
    }
    return slot*dk;
  }
  function capture(p,settings,w){
    const material44=ids.has(p.material44)?p.material44:'dirac';
    const direction=dirs.includes(settings.direction)?settings.direction:dirs[0];
    const temperature=settings.temperature===77?77:20;
    const slot=channel(material44,direction);
    // Near EF for a 21.2 eV source and a nominal 4.5 eV work function.
    const radius=Math.hypot(...path(direction,ks[slot]));
    const angle=Math.round(Math.asin(radius/(.5123*Math.sqrt(16.7)))*18000/Math.PI)/100;
    const seed=((w||0)*9871+(p.data?.length||0)*113+dirs.indexOf(direction)*37+temperature)>>>0;
    const d={...settings,mode:'arpes',beam44:true,material44,temperature,direction,angle,seed,w,
      field:0,prep:p.prep??0,fine:!!settings.fine,title:'光電子スペクトル・'+direction+'・'+temperature+' K',
      xlabel:'波数 (Å⁻¹)',ylabel:'E − EF (meV)',observation:'放出角を変えながら測った。ここでは '+angle+'° のスペクトルを見てみよう。'};
    const trace=spectrum(d,slot);
    d.edc=es.map((e,j)=>[e,trace[j]]);
    // A compact representative ridge for old overlays and discussion.
    // Never extrapolate peaks out of the observed energy window.
    d.points=[];
    for(let i=0;i<ks.length;i+=dk*(d.fine?2:3)){
      const line=spectrum(d,i),j=maxIndex(line);
      if(j>0&&j<es.length-1&&line[j]>.085)d.points.push([ks[i],es[j]]);
    }
    return d;
  }
  function feature(d){
    if(!d?.edc?.length)return;
    const peak=d.edc[maxIndex(d.edc.map(v=>v[1]))];
    return {name:'代表角でのピーク位置',y:peak[0],tol:width(d),unit:'meV',digits:1};
  }
  // A later repeat is pending even when the original already supports a
  // comparison. Never let a repeat obscure an analysed, usable exposure.
  function cut(project,id,t,dir){
    let pending=-1;
    const rows=project?.data||[];
    for(let i=0;i<rows.length;i++){
      const r=rows[i];
      if(!r.beam44||r.outside||r.unknownField||r.direction!==dir||r.material44!==id||r.temperature!==t)continue;
      if(r.analyzed)return {done:true,index:i};
      if(pending<0)pending=i;
    }
    return {done:false,index:pending};
  }
  function info(d,project,more=true){
    const t=d.temperature,dir=d.direction,j=dirs.indexOf(dir);
    const at=(temp,along=dir)=>cut(project,d.material44,temp,along);
    const seen=(temp,along)=>at(temp,along).done;
    function next(temp,along,comparison){
      const {done,index}=at(temp,along);
      if(done)return comparison;
      const name=along+'・'+temp+' K';
      if(index>=0)return '測定'+(index+1)+'の'+name+'を解析して比べよう。';
      return more?'次の施設実験で'+name+'も測ってみよう。':name+'は未測定だ。後輩に引き継ごう。';
    }
    const gamma=()=>['Γ–X','Γ–M'].find(a=>seen(t,a))||
      ['Γ–X','Γ–M'].find(a=>at(t,a).index>=0)||'Γ–X';
    const other=t===20?77:20,paired=seen(other);
    const counterpart=comparison=>next(other,dir,comparison);
    let band,second,fermi;
    switch(d.material44){
      case 'dirac':
        band=j===2?'端のX–Mでは、曲がったバンドが見える。'+
          next(t,gamma(),gamma()+'で見えたΓ点の直線的な交差は、こちらにはない。'):
          'Γ点の約−90 meVで、直線的なバンドが交わる。ここがディラック点だ。';
        second=j===2?'X点の近くで、バンドが山の形に曲がっている。':'交点から上下に伸びる、X字形の分散がくっきりした。';
        fermi='Γ点を囲む小さな輪が見えた。ディラック点より高いエネルギーで円錐を切った断面だ。';
        break;
      case 'weyl':{
        const cold=t<50;
        band=j===1?(paired?(cold?'77 Kで離れていた二本が、20 Kでは左右の約−40 meVで交わる。ワイル点の候補かな。奥行き方向も確かめたいな。':
          '20 Kで二本が交わった約−40 meVのところに、77 Kではすき間がある。50 Kの磁気転移を挟んで分散が変わるんだ。'):
          cold?'左右の約−40 meVに交点がある。ワイル点かどうか、奥行き方向の分散も確かめたいな。':
          '交差しそうなところで、上下の枝が離れてる。磁気転移の50 Kを下回ると、ここはどうなるだろう。')+
            (paired?'':counterpart()):
          seen(t,'Γ–X')?(j===2?'ゾーンの端では二本のバンドが離れている。':'この方向では二本の分散が重なって見える。')+
            (cold?'Γ–Xで見た交点と見比べよう。':'Γ–Xで見たすき間と見比べよう。'):
          (j===2?'ゾーンの端では二本のバンドが離れている。':'この方向では二本の分散が重なって見える。')+next(t,'Γ–X');
        second=j===1?(cold?'二つの交点がはっきりした。この断面だけでは、ワイル点だと断定できない。':'二本の間のすき間が、二階微分でも残っている。'):
          '信号の重なりを見分けやすい。'+counterpart('20 Kと77 Kの同じ方位を並べてみよう。');
        fermi=cold?'Γ点を挟んで二つの小さな輪が現れた。Γ–Xで見えた交点のすぐ上を切っている。':
          'Γ点の両側に強度が集まってる。20 Kで輪の大きさはどう変わるかな。';
        break;
      }
      case 'cuprate':{
        const cold=t<tc(d.material44);
        if(j===0){
          band='対角線上ではバンドがフェルミ準位まで伸びている。'+(seen(t,'X–M')?
            (cold?'X–Mで見たすき間は、こちらでは見えない。':'X–Mと同じく、ここでもフェルミ準位に届く。'):next(t,'X–M'));
          second='斜めに走る分散の先端を、フェルミ準位の近くまで追える。';
        }else if(j===1){
          band=cold?(seen(77)?'Γ–Xでは77 Kでもフェルミ準位に届いていなかったね。このすき間だけで超伝導ギャップとは言えない。'+
            next(77,'X–M','同じ77 Kでフェルミ準位を横切るのはX–Mの方だ。'):
            'Γ–Xのバンドの先がフェルミ準位に届いていない。77 Kでも届かないのかな？　X–Mとの違いも気になる。'+next(77,dir)):
            'Γ–Xでは77 Kでもバンドの先端はフェルミ準位の下にある。'+next(77,'X–M','同じ77 Kでフェルミ準位を横切ったX–Mと違うね。');
          second='X点近くの平らな部分が見える。Γ–Xの先端とフェルミ準位の差だけでギャップの大きさは決められない。';
        }else{
          band=cold?(seen(77)?'X–Mで77 Kにフェルミ準位を横切っていた位置に、20 Kではすき間が開いた。超伝導ギャップかな。':
            'X–Mのバンドの先がフェルミ準位に届かない。ギャップが開いたのかな？　'+next(77,dir)):
            'X–Mでは77 Kでフェルミ準位を横切る。'+next(20,dir,'20 Kでは同じ位置にすき間がある。');
          second=cold?'X–Mの曲がり方を追えた。'+next(77,dir,'77 Kでフェルミ準位を横切る位置で、20 Kの枝がどう曲がるか、元のスペクトルでも確かめよう。'):
            'フェルミ準位を横切る位置を元の強度でも確かめよう。';
        }
        fermi=cold?'対角線の近くに強度が残り、X点の近くでは弱くなった。超伝導ギャップの方向依存性が見えてきた。':
          'M点を囲む大きな輪郭がつながった。20 Kで3方位をそろえたら、ギャップを角度ごとに調べてみよう。';
        break;
      }
      case 'simple':
        band=j===2?'ゾーンの端ではフェルミ準位に届くバンドは見えなかった。':'Γ点に底を持つ、放物線に近いバンドだ。両側でフェルミ準位を横切ってる。';
        second=j===2?'X点のそばでバンドが上向きに膨らんでいる。':'下の方を走る弱いバンドも見分けられるようになった。';
        fermi='Γ点を囲む、ほぼ丸い電子ポケットだ。分散がフェルミ準位に届いた位置と重なる。';
        break;
      case 'chain':
        band=['対角線に沿うと、エネルギーが急に変わるバンドと、緩やかなバンドがある。','鎖に沿うと、わずかな波数の変化でバンドがぐっと上がる。','鎖を横切る方向では、バンドの動きはかなり緩やかだ。'][j];
        second='分散の傾きが見やすくなった。'+(seen(t,'Γ–X')&&seen(t,'X–M')?
          '鎖に沿うΓ–Xの方が、鎖を横切るX–Mより急だ。':'鎖に沿うΓ–Xと直角のX–Mで傾きを比べたい。');
        fermi='ほぼ平行な二本の線が見える。　少し波打っているのは、隣の鎖にも電子が移れるからだ。';
        break;
      case 'heavy':
        band=j===2?'ゾーンの端でもフェルミ準位のすぐ下に、平らなバンドがある。':
          paired?(t<45?'77 Kでは急な分散が目立っていた。20 Kでは平らなバンドの近くで曲がる。混成の手がかりかな。':
            '20 Kで平らなバンドの近くを曲がっていた分散が、77 Kではまっすぐに近い。混成の見え方が違うね。'):
          (t<45?'急なバンドが平らなバンドに近づいたところで曲がってる。電子が混成したのかな。':
          '急な分散が目立つ。冷やすとフェルミ準位のそばに何か出てくるかな。')+counterpart();
        second=j===2?'平らなバンドと深い分散が見える。'+next(t,gamma(),gamma()+'では傾きの違う二本の枝を追える。'):'急な分散と緩やかな分散が近づくところを、元の強度でも見直そう。';
        fermi='Γ点のまわりに輪ができた。重い電子の手がかりは、輪の大きさに加えて分散の傾きにもある。';
        break;
      case 'iron':
        band=['Γ点の両側に、下がっていく枝が見える。','Γ点のまわりでは山形、X点のまわりでは谷形のバンドだ。','X点に底がある。電子ポケットを通る方向だ。'][j];
        if(paired&&j!==2)band+='Γ点の近くで77 Kの枝がフェルミ準位を横切った位置に、20 Kではすき間が見える。';
        second=j===2?'X点のまわりの谷形の分散を追える。'+next(t,gamma(),'Γ点を通る'+gamma()+'の山形の分散と対照的だ。'):
          'Γ点を囲む正孔ポケットの枝を追えた。'+next(t===20?77:20,dir,'77 Kと20 Kで、フェルミ準位に一番近いところの強度が違う。');
        fermi='中央に正孔ポケット、辺の中央に電子ポケットが見えた。'+(t<tc(d.material44)?
          '正孔ポケットの周りでギャップを調べてみよう。':'超伝導転移は35 Kだ。20 Kでも3方位をそろえて、ギャップを調べたいな。');
        break;
      case 'rashba':
        band=j===2?'この方向ではフェルミ準位近くの信号が弱い。'+next(t,gamma(),gamma()+'で見えたΓ点の両側の谷は、ここには現れない。'):'谷の底がΓ点の左右にずれている。ラシュバ分裂の特徴だ。';
        second=j===2?'X点から離れると、エネルギーが下がっていく。':'二本の放物線がΓ点で重なり、そこから左右に分かれていく。';
        fermi='Γ点を中心に大小二つの輪ができた。分裂した二本のバンドに対応している。';
        break;
      case 'flat':
        band='−80 meVのあたりに、波数を変えてもほとんど動かないバンドがある。';
        second='平らなバンドのわずかな曲がりまで見えてきた。';
        fermi='四隅の像をつなぐと、M点のまわりに一つの輪ができる。平坦なバンドはもっと低いエネルギーにあったね。';
        break;
      case 'density':{
        const cold=t<60;
        if(j===1){
          // The raw dispersion and derivative require the same opposite-temperature cut.
          band=paired?(cold?'77 Kでは見えなかった薄い枝が、20 KのΓ–Xに現れた。バンドの折り返しかな。':
            '20 Kで見た薄い枝が、77 Kでは見えない。60 Kの転移に伴う折り返しの手がかりだ。'):
            (cold?'Γ–Xには薄い枝も見える。バンドの折り返しかな。':'60 Kの転移より高い温度だ。')+counterpart();
          second=(cold?'弱い枝も追える。':'この分散を比較の基準にしよう。')+
            counterpart('20 Kで現れた薄い枝は、77 Kの同じ範囲には見えない。');
        }else{
          const axial=next(t,'Γ–X',cold?'Γ–Xで見た薄い枝と、この方向の分散を見比べよう。':
            'Γ–Xの元の強度も見て、転移より高い温度での分散を確かめよう。');
          if(!cold)band='60 Kの転移より高い温度だ。'+counterpart('同じ方位の20 Kと77 Kで、強度の違いを調べよう。');
          else if(j===2)band='X–Mにも強度が見える。'+counterpart('77 Kより20 Kで強くなった。')+
            '折り返しを確かめるにはΓ–Xが手がかりだ。';
          else band='Γ–Mの深いバンドだけでは、折り返しかどうか分からない。'+axial;
          second=axial;
        }
        fermi=cold?'大きな輪郭が組み替わって、小さなポケットが現れた。電荷密度波による再構成の手がかりだ。':
          'Γ点を囲む一つの大きな輪が見える。低温でこの輪はどう変わるんだろう。';
      }
    }
    return {band,second,fermi,paired};
  }
  const channelK=d=>ks[channel(d.material44,d.direction)];
  // Test each branch on the actual cut. A bright tail near EF, or a
  // change of the strongest peak between branches, is not a crossing.
  function hasFermiCrossing(d){
    if(!d.beam44||!ids.has(d.material44)||!dirs.includes(d.direction))return;
    let signs=[];
    for(const k of ks){
      const rows=poles(d.material44,d.temperature,...path(d.direction,k));
      // At a node the two superconducting branches collapse to a single
      // normal-state pole. Indices either side need not be the same band.
      if(signs.length!==rows.length)signs=new Array(rows.length);
      for(const [j,[energy,weight]] of rows.entries()){
        if(!weight||!energy)continue;
        const sign=Math.sign(energy);
        if(signs[j]&&signs[j]!==sign)return true;
        signs[j]=sign;
      }
    }
    return false;
  }
  return {list,tc,capture,metadata,map,surface,surfaceCut,pocket,gap,feature,info,cut,channelK,hasFermiCrossing};
})();

