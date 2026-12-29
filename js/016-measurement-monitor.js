
'use strict';
globalThis.Monitor = (() => {
  // Acquisition order follows cooling: the high-temperature sample arrives first.
  // Each part has its own duration so the transition is much faster than either sweep.
  const sweeps = [
    {start:0.35, duration:1.48, points:[[438,55],[419,56],[400,59],[380,61],[362,63],[342,65],[323,68],[304,70],[284,72],[265,75],[246,78],[228,80],[209,83],[190,85],[179,87]]},
    {start:1.83, duration:0.22, points:[[179,87],[176,90],[173,104],[170,138],[167,165],[163,175],[158,176]]},
    {start:2.05, duration:0.73, points:[[158,176],[140,176],[122,176],[104,176],[86,176],[67,176],[52,176]]}
  ];

  function trace() {
    return sweeps.map(({start,duration,points},index) => {
      let distance=0;
      const lengths=points.map(([x,y],i)=>{
        if(i)distance+=Math.hypot(x-points[i-1][0],y-points[i-1][1]);
        return distance;
      });
      return points.map(([x,y],i)=>{
        if(index>0 && i===0)return '';
        const arrival=(start+duration*lengths[i]/distance).toFixed(3);
        return '<circle class="monitor-sample" cx="'+x+'" cy="'+y+'" r="2.6" style="--arrive:'+arrival+'s"/>';
      }).join('');
    }).join('');
  }

  function graph() {
    return '<svg class="monitor-plot" viewBox="0 0 470 226" role="img" aria-labelledby="resistance-plot-title resistance-plot-desc">'+
      '<title id="resistance-plot-title">冷却中の試料の電気抵抗</title>'+
      '<desc id="resistance-plot-desc">横軸は温度。測定点は高温側の右から低温側の左へ進み、転移温度で抵抗が急にゼロまで落ちる。その後も抵抗はゼロのまま。</desc>'+
      '<defs><pattern id="resistance-grid" width="38" height="26" patternUnits="userSpaceOnUse" x="45" y="46"><path d="M0 0H38 M0 0V26" fill="none" stroke="#304950" stroke-width="1"/></pattern></defs>'+
      '<rect x="45" y="33" width="402" height="143" fill="url(#resistance-grid)"/>'+
      '<path d="M45 32V176H448" fill="none" stroke="#a4c1bf" stroke-width="1.5"/>'+
      '<g class="monitor-axis"><text x="11" y="24">電気抵抗</text><text x="35" y="181" text-anchor="end">0</text>'+
      '<text x="45" y="207">低温</text><text x="243" y="213" text-anchor="middle">温度</text><text x="448" y="207" text-anchor="end">高温</text></g>'+
      '<g aria-hidden="true">'+trace()+'</g></svg>';
  }

  function focusLines() {
    // Long triangular strokes stay at the frame edges around the instrument.
    const rays=Array.from({length:86},(_,i)=>{
      const angle=2*Math.PI*i/86;
      const tip=0.38+((i*37)%23)/75;
      const width=0.003+((i*11)%7)*0.0017;
      const point=(a,r)=>[(500+810*r*Math.cos(a)).toFixed(1),(180+317*r*Math.sin(a)).toFixed(1)].join(',');
      return '<path d="M'+point(angle-width,1)+' L'+point(angle,tip)+' L'+point(angle+width,1)+'Z" opacity="'+(i%4===0?'.72':'.42')+'"/>';
    }).join('');
    return '<svg class="monitor-rays" viewBox="0 0 1000 360" preserveAspectRatio="none" aria-hidden="true" focusable="false">'+rays+'</svg>';
  }

  const plot=graph(), rays=focusLines();
  function scene(s,ui){
    const title='測定モニターをのぞく',speaker=Campus.actorName(s,'mio');
    const cooling='温度を少しずつ下げていくよ。右から順に、点が増えていくやろ？';
    const transition='すとんと落ちたやろ？';
    ui.logScene?.({week:0,title,lines:[{speaker,text:cooling},{speaker,text:transition}]});
    return '<section class="turn-stage ts-story ts-mint monitor-scene" data-stage="monitor-cut-in">'+
      '<header class="ts-heading"><div class="ts-heading-text"><div class="ts-strap">'+(ui.yearBadge?.(0)||'')+'<time>4月・配属初日</time></div>'+
      '<h1>'+title+'</h1></div><span class="ts-location">低温実験室</span></header>'+
      '<div class="monitor-stage">'+rays+'<div class="monitor-unit"><div class="monitor-display">'+
      '<div class="monitor-strip"><strong>抵抗測定</strong><span>高温から低温へ</span></div>'+plot+'</div>'+
      '<div class="monitor-foot" aria-hidden="true"><i></i><b></b></div></div></div>'+
      '<div class="ts-message" data-advance-surface><div class="ts-nametag" data-rank="master">'+speaker+'</div><div class="ts-caption">'+
      '<div class="monitor-comment"><p class="monitor-wait" aria-hidden="true">'+cooling+'</p>'+
      '<p class="monitor-observed">'+transition+'</p></div>'+
      '<div class="ts-controls">'+ui.primary('intro-next','次へ')+'</div></div></div></section>';
  }
  return {scene};
})();

