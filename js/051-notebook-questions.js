
'use strict';
// One page can travel with its author's alumni record. It is never an item
// in the new student's research inventory, even if the two topics coincide.
globalThis.LabMargins=(()=>{
 const questions={
  gapNodes:['フェルミ面上で、ギャップが最も小さいのはどの方向？',
    '対角線に沿った45°と、そこから90°おきの方向','縦横の軸に沿った0°と、そこから90°おきの方向',
    '色はギャップの大きさ。下の角度依存性で谷の位置を読もう。','対角線上の四つの谷に印を付けた。節の近くをもっと細かく測りたい。'],
  gapFull:['正孔ポケットを一周すると、ギャップはどこまで小さくなる？',
    'どの方向でも約9 meVで、ほぼ一定','45°ごとにゼロになる',
    '角度ごとの値は、縦軸のどの目盛りの近くに集まっているかな。','どの方向でも有限のギャップが見える。このポケット以外でも確かめてみたい。'],
  diffraction:['目的相のピークを残して、不純物の信号が減ったと分かるのはどこ？',
    '36.8°の余分なピークが消え、33.2°の主ピークは残る','33.2°の主ピークが前回も今回も高い',
    '主ピークだけでは別の相が混じっているか分からない。縦の目印の左右を見てみよう。','36.8°の印に丸を付けた。合成条件を変えた前後で、どのピークが消えたかが決め手だ。'],
  shift:['電流で反転するシフトの温度変化を、どう比べよう？',
    '各温度で＋5 mAと−5 mAの周波数差を半分にする','各温度で正負の電流を流したときの周波数を平均する',
    '平均すると、電流の向きで符号が変わる成分は消えてしまう。','正負の差から、電流の向きを反転すると符号が変わる成分を取り出した。電流がつくる磁場にも注意しよう。'],
  stress:['一軸応力で磁化がどれだけ増えるか、温度ごとにどう比べる？',
    '荷重ゼロの値を引き、引張と圧縮で応力の絶対値に対する傾きを比べる','各温度で磁化が最大の点だけを比べる',
    '荷重ゼロの磁化も温度とともに変わりそうだ。','引張と圧縮で応力の大きさをそろえ、磁化の増加分の傾きを比べる手順を記した。'],
  splitSeries:['二本の間隔が温度でどう変わるか、どの磁場で比べよう？',
    '各温度で測った同じ7 Tを使う','各温度で一番間隔が広い点を選ぶ',
    '磁場の違いも分裂幅に効くかもしれない。','磁場を7 Tにそろえた。線を見分けられない温度では未分離と書いておこう。'],
  width:['一本に見える線も、磁場を変えると幅が変わるのかな？',
    '同じ温度で、各磁場の線幅を同じ単位と基準で比べる','ピークの本数だけを比べる',
    '一本のままでも、裾が広がっているかもしれない。','各磁場で半値幅を読み、基準周波数に対する比も比べることにした。'],
  currentLines:['電流を逆にすると、共鳴線の位置と幅はそれぞれどうなる？',
    '正負の電流と無通電で、中心位置と線幅を別々に比べる','一番高い信号の強さだけを比べる',
    '強さだけでは共鳴線がずれたのか、広がったのか分からない。','無通電を真ん中に置き、正負のデータを見比べた。中心と幅を分けて追ってみよう。'],
  split:['一本に見えた共鳴線。分裂は本当に消えた？',
    '線幅と分解能から、見分けられる間隔を見積もる','ピークの本数だけで分裂の有無を決める',
    '近い二本は重なって一本に見えることもある。','一本に見えるところには「未分離」と書いた。測定温度を変えて、どこまで二本を見分けられるか確かめよう。'],
  peaks:['肩に見える小さな山も、別のサイトの信号かな？',
    '磁場を変えて肩と主ピークの動きを比べる','一番高いピークの位置だけを追う',
    '主ピークだけを追うと、肩との間隔は分からない。','同じ裾に見えても、別の動きがあれば手がかりになる。二つの位置を追う手順を書き込んだ。'],
  temperatureLines:['冷やすと、共鳴線の形はどこから変わるかな？',
    '隣り合う温度の線を順に比べ、ピークの位置と幅を追う','全温度の信号を足し合わせてから、ピークを探す',
    '温度の違う線を重ねて足すと、変化が始まる場所が分からなくなる。','温度ごとにピークの位置と幅を書き込んだ。変化の大きいところは、もっと細かく刻んで測りたい。'],
  knight:['共鳴線が二本に分かれたら、ナイトシフトをどう追う？',
    '低周波側と高周波側のピークを別々に追う','強い方のピークだけを各温度で追う',
    '二本の強さが途中で入れ替わったら、どちらを追っていたか分かるかな。','低周波側と高周波側に別々の印を付けた。二本の間隔と中心の動きを見比べよう。'],
  recovery:['磁化の回復曲線から T₁ を決めるとき、どの時間域が大事かな？',
    '回復の途中、特に待ち時間が T₁ に近いところを細かく測る','回復しきった後の長い待ち時間だけを細かく測る',
    '回復しきった後は、T₁ が違っても磁化の値はほとんど同じになる。','長時間側で平衡磁化を確かめ、回復の途中で測定点とフィット線が合っているかを見直した。'],
  rate:['1/T₁の磁場依存性を調べるには、どの値を比べよう？',
    '温度をそろえて、磁場の強さを変えたときの1/T₁','磁場ごとに、測った温度すべての1/T₁を平均した値',
    '温度が変わるだけでも緩和率は変わる。横軸の同じ位置を見てみよう。','温度をそろえて1/T₁を読み取った。今度は違う強さの磁場でも同じ温度の値を比べよう。'],
  t1t:['1/(T₁T)の磁場依存性は、どうやって比べよう？',
    '同じ温度の1/(T₁T)を、磁場ごとに読み取る','各磁場で測ったすべての温度の1/(T₁T)を平均する',
    '温度による変化と磁場による変化を分けたい。同じ温度の点はどれかな。','同じ温度で1/(T₁T)を比べよう。手元に1/T₁の図があれば、各点の値をその温度 T（K）で割ればいい。'],
  crystal:['この結晶の抵抗が下がった。超伝導になった体積の割合をどう見積もる？',
    '同じ結晶に1 mTをかけ、反磁性の大きさを調べる','0 Tで抵抗がどれだけ下がったかだけで決める',
    '電流の通り道が一本つながるだけでも抵抗はゼロになり得るよ。','先輩の結晶とは別に、自分で合成した一つの結晶で0 Tの抵抗と1 mTの磁化を測って比べよう。'],
  fieldTc:['磁場で抵抗の落ち方が変わった。転移温度をどう比べよう？',
    '同じ試料で抵抗の落ち方を同じ基準で読み取る','各磁場で一番低い温度の抵抗だけを比べる',
    '最低温度で同じ抵抗になっても、下がり始める温度は違うかもしれない。','磁場ごとに抵抗が落ちる温度を読み取ってみよう。転移が見えないときは、測定下限も書き添えよう。'],
  weakField:['0 Tで抵抗が下がった。同じ結晶で反磁性を確かめるには？',
    '弱い磁場をかけて、磁化の温度変化を調べる','0 Tの抵抗をもう一度測って、反磁性の大きさを求める',
    '電流の通り道がつながると抵抗はゼロになり得る。磁場を遮る応答は何で測れるかな。','0 Tの抵抗図の隣に「磁化は0.01 T」とメモした。弱い磁場をかけて、それを遮る向きの磁化が現れるか確かめよう。'],
  transport:['抵抗が下がるとき、結晶全体が超伝導なのかな？',
    '同じ結晶の反磁性と比熱も調べる','抵抗測定だけをもっと細かい温度刻みで繰り返す',
    '電流が通る道が一本つながれば、抵抗はゼロになり得る。','抵抗だけでは結晶のどれだけが超伝導かは決まらない。磁化と比熱を重ねる場所を空けておいた。'],
  transportLimit:['最低温度でも抵抗が残った。この磁場で超伝導の兆候をどう探そう？',
    '同じ結晶、同じ磁場で反磁性が現れるか調べる','抵抗が残ったので、もっと低温でも超伝導は起きないと判断する',
    '測定下限より低い温度でどうなるかは、まだ分からない。','抵抗を測った温度範囲と磁場を書き留めた。同じ条件で磁化も調べてみよう。'],
  phasePressure:['この圧力相図の下向きの三角印は、どういう意味かな？',
    '測定できた最低温度まで超伝導転移が見られなかった','三角印の温度で超伝導転移が起きた',
    '凡例を見てみよう。転移が見えた点と、どこまで冷やしたかを示す印があるよ。','下向きの三角印の横に「測定下限」と書き込んだ。もっと低温で超伝導になる可能性は残っている。'],
  pressureLimit:['常圧で抵抗がゼロにならなかった。この結果から何が言える？',
    '測定した温度範囲ではゼロ抵抗を確認できなかった','この物質は常圧では絶対に超伝導にならない',
    'グラフの左端より低い温度での抵抗は分かるかな。','常圧で調べた温度範囲を図に書き込んだ。測定下限より低い温度でどうなるかは、まだ分からない。'],
  compressedLimit:['この圧力で抵抗が残った。どこまで言えるかな？',
    '測定した温度範囲ではゼロ抵抗を確認できなかった','この圧力ではどれほど冷やしても超伝導にならない',
    '最低温度より先のデータはあるかな。','圧力と測定下限をセットで書き留めた。もっと低温のことはまだ分からない。'],
  pressureTc:['抵抗の落ち方が圧力によって違うとき、転移温度をどう比べる？',
    '各圧力で転移直前の抵抗の半分になる温度を読む','圧力ごとに落ち始めと中点のうち、はっきり見える方を使う',
    '読み取る基準を変えるだけでも転移温度はずれてしまう。','抵抗が転移直前の半分になる温度を使うと書いた。転移の見えた圧力ではこの基準でそろえよう。'],
  phaseSingle:['転移点が一つだけのとき、相境界をどう追おう？',
    '転移が見えた条件の近くでも温度を変えて測る','今ある一点から直線を引いて相境界を決める',
    '一点を通る線は何本も引ける。','先輩の転移点の近くに、次に試してみたい条件を書き込んだ。'],
  phase:['相境界の点と点の間に、別の相が隠れていないかな？',
    '点の間隔が広い場所で条件を細かく刻む','点を滑らかな曲線で結んで曲率を調べる',
    '線をどう引いても、間に測定点が増えるわけじゃない。','点のない場所にはいくつも境界が描ける。次に埋めたいすき間を先輩の図に丸で囲んだ。'],
  magnet:['信号の変化は本当に試料から来たのかな？',
    '試料を外し、同じ条件で背景を測る','試料を付けたまま信号を何度も平均する',
    '平均しても、試料を支える部品の信号は残る。','装置とホルダーの寄与を別に見積もれば、試料の応答を切り分けられる。測る順番を書き添えた。'],
  band:['この分散だけでフェルミ面の形を決められる？',
    '別の方位でもフェルミ準位付近の強度を調べる','同じ方位のピークを精密に追って全体の形を決める',
    '一つの断面に合う輪郭は、ほかにも描けそうだ。','一本の断面から面全体は決まらない。次に通す線を一本、先輩の図の隣に描き足した。'],
  fermi:['この輪郭は、バンドがフェルミ準位を横切る位置と合うかな？',
    '同じ温度の3方位の分散で、フェルミ準位と交わる位置を比べる','温度を変えて、マップでいちばん明るい点だけを比べる',
    '濃いところだけが輪郭とは限らない。分散図のエネルギーがゼロのところを見よう。','Γ–M、Γ–X、X–Mの経路を描き込んだ。同じ温度で測った分散図の交点と、輪郭がその経路を横切る場所を比べよう。'],
  edc:['このピークがどのバンドに対応するか、どう確かめよう？',
    '放出角と方位を確認して、分散図でピークの続きをたどる','最も強いピークをバンドの底とみなす',
    '一つの放出角で強度が最大でも、バンドの底とは限らない。','放出角と方位を図の横に書いた。分散図に戻って、このピークがどこへ続くかたどろう。'],
  arpes:['薄いところは、本当にバンドがないのかな？',
    '偏光を変えて同じ波数の信号を比べる','今の強度にしきい値を決めて有無を分ける',
    '光電子の出やすさは偏光にも左右される。','偏光を変えて強度が戻れば、暗い部分にもバンドがある。見え方と電子状態を分けて考えよう。'],
  gap:['ギャップの小さなところに、本当に節がある？',
    'フェルミ面に沿って最小値付近を細かく計算する','フェルミ面上の平均値を高精度で求める',
    '平均を取ると、狭い範囲にある節を見落とす。','刻みを半分にして最小値を追えば、深い谷と節を区別する手がかりになる。次の計算条件を書き残した。'],
  order:['このピークの位置、計算の刻みを変えても動かない？',
    '波数の刻みを半分にしてピーク位置を比べる','同じ点を滑らかな補間曲線でつなぐ',
    '点の間をなめらかに描くだけでは位置の精度は確かめられない。','刻みを変えても動かない波数を探せばいい。回折の図と比べる前に確かめたいことが一つ増えた。'],
  calc:['この結果は、近似の取り方にどれくらい敏感だろう？',
    '同じ模型と条件で計算手法だけを変える','計算手法と模型のパラメータを同時に変える',
    '二つ変えてしまうと、どちらが効いたか分からない。','まず手法だけを変えて、両方に残る特徴を探そう。先輩と同じ条件を一つずつ枠で囲んだ。'],
  repeat:['別の試料でも同じ変化が見えるかな？',
    '測定条件をそろえて試料だけを替える','同じ試料で測定回数を増やす',
    '同じ試料の繰り返しは測定の安定性を見るのに向いている。','測定の再現性と試料ごとの差は別々に確認しよう。二つの手順を書き分けた。']
 };
 const text=x=>typeof x==='string'?x.slice(0,100):'';
 const pair=v=>Array.isArray(v)&&Number.isFinite(v[0])&&Number.isFinite(v[1]);
 const marks=rows=>rows==null||Array.isArray(rows)&&rows.every(r=>Number.isFinite(r?.x)&&Number.isFinite(r.y));
 const hasTheory=(key,output)=>{
   const t=globalThis.TheoryData?.topics[key];
   return !!t?.items?.includes(output)||!!t?.discoveries?.some(d=>d[1]===output);
 };
 function valid(page){
   if(!page||!Object.hasOwn(questions,page.kind)||!text(page.title))return false;
   if(page.runs){
     const runs=page.runs;
     return Array.isArray(runs)&&runs.length===(['gap','fermi'].includes(page.derived)?3:1)&&
      new Set(runs.map(r=>r?.direction)).size===runs.length&&
      runs.every(r=>Number.isFinite(r?.angle)&&Number.isFinite(r?.seed)&&['Γ–M','Γ–X','X–M'].includes(r.direction)&&
        [20,77].includes(r.temperature)&&r.temperature===runs[0].temperature&&r.material44===runs[0].material44&&MBands.list.some(t=>t.id===r.material44))&&
      (page.derived!=='gap'||runs[0].temperature===20&&!!MBands.tc(runs[0].material44));
   }
   if(page.xrd)return Array.isArray(page.xrd)&&page.xrd.length===2&&page.xrd.every((r,i)=>
     Number.isInteger(r?.run)&&Number.isFinite(r.extra)&&r.good===!!i);
   if(!marks(page.annotations)||!marks(page.upperPanel?.annotations))return false;
   if(page.upperPanel&&(!page.series||typeof page.upperPanel.yLabel!=='string'||!Array.isArray(page.upperPanel.points)||
      !page.upperPanel.points.length||page.upperPanel.points.length>600||!page.upperPanel.points.every(pair)))return false;
   if(page.series)return Array.isArray(page.series)&&page.series.length>0&&page.series.length<=64&&
     page.series.every(r=>typeof r?.label==='string'&&Array.isArray(r.points)&&r.points.length>0&&r.points.length<=600&&r.points.every(pair)&&
       (page.derived!=='t1fit'||r.fit?.rate>0&&Number.isFinite(r.fit.rate)))&&
     (!page.phaseSources||Array.isArray(page.phaseSources)&&page.phaseSources.every(r=>r&&typeof r==='object'));
   if(page.model)return hasTheory(page.model.key,page.model.output);
   return Array.isArray(page.points)&&page.points.length<=200&&page.points.every(pair)&&
    (page.points.length>0||page.missing?.length)&&Array.isArray(page.missing)&&page.missing.every(Number.isFinite);
 }
 // Before v145 angle maps travelled as ARPES exposures only, and
 // temperature summaries shared a marker with phase diagrams.
 const isLimit=r=>r.branch==='limit'||r.label?.includes('測定下限');
 const phaseCurves=page=>page.series||[{points:page.points}];
 function kindOf(page){
   if(page.derived==='fermi'&&page.runs)return 'fermi';
   if(page.kind==='rate'&&(page.derived==='t1t'||!page.derived&&/^1\/\(?T₁T/.test(page.y)))return 't1t';
   if(page.kind==='arpes'&&page.derived==='edc'&&Number.isFinite(page.angle))return 'edc';
   if(page.derived==='gap'&&page.runs)return page.runs[0].material44==='cuprate'?'gapNodes':'gapFull';
   if(page.derived==='t1fit'||page.x==='回復時間 (s)')return 'recovery';
   if(page.kind==='transport'){
     if(page.topic==='synth'&&page.field===0)return 'crystal';
     if(page.topic==='fieldpeak')return 'fieldTc';
     if(page.topic==='pressure'||Number.isFinite(page.pressure))
       return !page.noTransition?'pressureTc':page.pressure===0?'pressureLimit':'compressedLimit';
     if(page.noTransition)return 'transportLimit';
     if(page.field===0&&page.topic==='metal')return 'weakField';
   }
   if(page.derived==='knight'&&page.series?.some(r=>r.branch==='low'))return 'knight';
   if(page.kind==='phase'){
     if(page.title==='周波数シフトの温度依存性')return 'shift';
     if(page.title==='一軸応力に対する磁化の増加率の温度依存性')return 'stress';
     if(page.title==='分裂幅の温度依存性')return 'splitSeries';
     if(page.x==='圧力 (GPa)'&&page.series?.some(isLimit))return 'phasePressure';
     if(!phaseCurves(page).some(r=>!isLimit(r)&&r.points.length>=2))return 'phaseSingle';
     if(page.x==='圧力 (GPa)'&&page.topic==='pressure')return 'pressureTc';
   }
   return page.kind;
 }
 // The quiz reads the archived curve, not the junior's newer measurements.
 // Keep existing question keys so that old alumni records remain selectable.
 function sweepQuestion(page){
   const pts=page.points;
   if(!pts?.length||page.missing?.length)return;
   const flat=pts.length>1&&pts.every(r=>r[1]===pts[0][1]);
   if(page.derived==='currentWidth'){
     const prompt='電流の向きや大きさを変えると、ピークの半値全幅はどうなる？';
     return flat?[prompt,'測った範囲では、無通電のときと同じ幅に見える','電流を強くするほど幅が広がる',
       '0 mAの点と正負の電流の点で、縦軸の値を読もう。',
       '半値全幅はどの電流でも'+pts[0][1]+' kHzだった。温度を変えても同じかな。']:
       [prompt,'無通電と正負の電流で半値全幅を比べる','ピークの中心位置だけを比べる',
       'ピークの位置と広がりは別々に読もう。','幅を比べるときは温度をそろえよう。'];
   }
   if(page.derived==='currentShift'){
     const prompt='無通電を基準にすると、正負の電流でピーク位置はどうなる？';
     const reverses=pts.some(([i,v])=>i>0&&pts.some(([j,w])=>j===-i&&v*w<0));
     if(flat&&pts[0][1]===0)return [prompt,'測った範囲ではピークの移動を見分けられない','電流を逆にするとシフトの符号も反転する',
       '0 mAからどれだけずれたか、縦軸を読もう。','シフトはどの電流でも0 kHzと読める。温度を変えて、移動が見えるか調べよう。'];
     if(reverses)return [prompt,'電流を逆にするとシフトの符号も反転する','正負どちらの電流でも同じ方向にずれる',
       '大きさの同じ正負の電流で、0 mAからのずれの向きを比べよう。','電流を反転するとピークの移動方向も反転した。温度を変えて比べよう。'];
     return [prompt,'0 mAからのずれを正負の電流で比べる','線幅だけを比べる',
       '横軸で電流の向きを、縦軸でピーク位置のずれを読もう。','無通電の位置を基準に、正負の電流でシフトを読み取った。'];
   }
   if(page.derived==='splitH'&&page.topic==='splitting'){
     const rising=pts.length>1&&pts.slice(1).every(([x,y],i)=>x>pts[i][0]&&y>pts[i][1]);
     if(rising)return ['磁場を強くすると、二本の共鳴線の間隔はどうなる？',
       '測った範囲では、磁場が強いほど広くなる','測った範囲では、磁場が強いほど狭くなる',
       '低磁場と高磁場で、縦軸の分裂幅を読み比べよう。','この温度では磁場が強いほど分裂幅が大きかった。温度を変えたときも、同じ磁場で比べよう。'];
     return ['分裂幅の磁場依存性は、どこから読み取れる？','温度をそろえて磁場ごとのピーク間隔を比べる','ピークの高さだけを比べる',
       '二本の位置の差が分裂幅だよ。','各磁場で間隔を読み取った。二本を見分けられないときは未分離と記そう。'];
   }
 }
 function question(page){
   const sweep=sweepQuestion(page);
   if(sweep)return sweep;
   const kind=kindOf(page);
   if(page.topic==='fieldpeak'){
     if(kind==='fieldTc'&&page.noTransition){
       const lo=Math.min(...phaseCurves(page).flatMap(r=>r.points.map(([t])=>t)));
       if(Number.isFinite(lo))return ['最低温度でも抵抗が残った。この磁場でどこまで言えるかな？',
         lo+' Kまで冷やした範囲では超伝導転移は見えなかった','もっと低温でも超伝導にはならない',
         '横軸の左端は何 Kかな。その先のデータもある？',lo+' Kまで転移は見えなかった。さらに低温でどうなるかは、この図だけでは分からない。'];
     }
     if(page.kind==='phase'){
       // Compare measured transitions only. A lower-limit marker is not a Tc.
       const points=phaseCurves(page).filter(r=>!isLimit(r)).flatMap(r=>r.points).sort((a,b)=>b[1]-a[1]);
       if(points.length>1&&points[0][1]>points[1][1]){
         const [[field,tc],[other]]=points;
         return ['測った中で、転移温度が最も高いのは何 T？',field+' T',other+' T',
           '測定下限の印を除いて、縦軸の値がいちばん高い点から横軸を読もう。',
           field+' Tの点に丸を付けた。転移温度は約'+Number(tc.toFixed(2))+' K。測った中ではここがいちばん高い。'];
       }
     }
   }
   return questions[kind];
 }
 // An older alumni record may contain only one of the plotted traces.
 // Keep its stored title intact for matching the author of a past visit.
 function caption(page){
   const title=text(page.title);
   if(!page.upperPanel){
     if(page.derived==='chiLoss')return title.replace('実部と虚部','虚部 χ″');
     if(page.derived==='mh'&&!page.series)return title+'（1系列・温度の記録なし）';
     if(page.mode==='resist'||page.kind==='transport')return title.replace(/と温度微分|・温度微分/,'');
   }
   return title;
 }
 function snapshot(p,f,s){
   const title=text(f.title),d=p.data?.[f.data];
   if(!title)return;
   if(p.kind==='theory'){
     if(!hasTheory(p.key,f.output))return;
     const kind=['gap','angular'].includes(f.output)?'gap':f.output==='sq'?'order':'calc';
     return {title,kind,model:{key:p.key,output:f.output,method:f.method,model:f.model,parameter:f.parameter,
       fine:!!f.fine,wide:!!f.wide,strainStudy:!!f.strainStudy,specialName:f.specialName}};
   }
   const x=text(f.xlabel||d?.xlabel),y=text(f.ylabel||d?.ylabel);
   const source={topic:p.key,derived:f.derived,mode:f.mode||d?.mode,material:f.material44||d?.material44||d?.material,
     label:text(f.condition),noTransition:!!d?.noTransition,sample:d?.sample,field:d?.field,pressure:d?.pressure};
   if(f.mode==='xrd'){
     const scan=p.xrdRuns?.find(r=>r.good&&r.run===d?.run);
     const prev=scan&&p.xrdRuns.findLast(r=>!r.good&&r.run<scan.run);
     if(prev)return {...source,title,kind:'diffraction',xrd:[prev,scan].map(({good,extra,run})=>({good,extra,run}))};
   }
   if(d?.scans&&f.sweep43&&(!f.derived||f.derived==='knightAxis')){
     const graph=MSweeps.chart(p,f);
     const kind=p.key==='current'?'currentLines':graph.series.some(r=>AnalysisData.spectrumPeaks(r.points).length>1)?'peaks':'width';
     return {...source,title,kind,x,y,stacked:graph.stacked,series:graph.series.map(r=>({label:r.label,points:r.points}))};
   }
   if(source.mode==='spectrum'&&!f.derived&&!f.phase){
     const scans=f.originalSeries||(d?.temperatureScans?.length?AnalysisData.rawSeries(d):s&&MSpectra.chart(s,f)?.series);
     const series=(scans||[]).map(r=>({label:text(r.label),temperatureK:r.temperatureK,points:r.points}));
     const page={...source,title,kind:'width',x,y,stacked:true,series};
     if(valid(page)){
       if(series.length>1&&series.every(r=>Number.isFinite(r.temperatureK)))page.kind='temperatureLines';
       else if(series.some(r=>AnalysisData.spectrumPeaks(r.points).length>1))page.kind='peaks';
       return page;
     }
   }
   if(['knight','t1fit'].includes(f.derived)&&f.originalSeries?.length){
     const series=f.originalSeries.map(({label,points,branch,temperatureK,fit})=>({
       label:text(label),points,branch,temperatureK,
       ...(fit?{fit:{rate:fit.rate,t1:fit.t1,mInfinity:fit.mInfinity}}:{})
     }));
     const page={...source,title,kind:f.derived==='t1fit'?'recovery':'repeat',x,y,series};
     if(valid(page)){page.kind=kindOf(page);return page;}
   }
   let kind='repeat';
   const missing=(f.unresolved||[]).filter(Number.isFinite);
   if(missing.length)kind='split';
   else if(p.kind==='arpes')kind=f.derived==='edc'||f.derived==='second'||f.phase||/マップ|フェルミ面|エネルギー分布/.test(title)?'arpes':'band';
   else if(f.phase&&f.sweep43)kind=({current:'shift',piezo:'stress',splitting:'splitSeries'})[f.sweepKind]||'repeat';
   else if(f.phase||/相図/.test(title))kind='phase';
   else if(f.derived==='t1fit'||x==='回復時間 (s)')kind='recovery';
   else if(/1\/T|緩和率/.test(y+title))kind='rate';
   else if(/スペクトル|共鳴線/.test(title))kind=AnalysisData.spectrumPeaks(f.points||[]).length>1?'peaks':'width';
   else if(/磁化|磁化率/.test(title)||d?.mode==='mag')kind='magnet';
   else if(p.key!=='magnet'&&/抵抗/.test(title))kind='transport';
   if(f.derived==='mh'){
     const g=MMagnetic.edition(p,f);
     if(g?.series?.length)return {...source,title,kind,x:g.xLabel,y:g.yLabel,series:g.series};
   }
   if(f.resistanceDerivative||f.derived==='chiLoss'){
     const g=MThermal.chart(p,f,s);
     if(g?.upperPanel)return {...source,title,kind,x:g.xLabel,y:g.yLabel,series:g.series,
       upperPanel:g.upperPanel,annotations:g.annotations};
     // Older resistance figures are tagged before they use the thermal renderer.
     if(f.resistanceDerivative&&d?.points?.length>=3)return {...source,title,kind,x,y,
       series:[{label:text(d.title),points:d.points}],upperPanel:{yLabel:'dR/dT (K⁻¹)',points:AnalysisData.slopePoints(d.points)}};
   }
   if(f.beam44&&f.derived==='edc'&&Number.isFinite(f.angle))
     Object.assign(source,{angle:f.angle,direction:f.direction,temperature:f.temperature});
   if(MBandView.isMap(f)){
     const page={...source,title,kind:f.derived?'arpes':'band',runs:f.heatmap.runs.map(MBands.metadata)};
     if(f.derived==='gap'){
       Object.assign(page,{material44:f.material44,temperature:f.temperature,points:f.points});
       page.kind=kindOf(page);
     }
     if(valid(page))return page;
   }
   if(kind==='phase'){
     const ref=p.data?.[f.dataIndices?.[0]??f.phaseSources?.[0]?.source];
     const rows=f.originalSeries?.length?f.originalSeries:[{label:'転移温度',points:f.points}];
     const series=rows.filter(r=>r.points?.length).map(({label,branch,points})=>({label:text(label),branch,points}));
     if(f.limits?.length&&!series.some(isLimit))series.push({label:'転移なし（測定下限）',points:f.limits});
     const page={...source,title,kind,x,y,series,sample:ref?.sample||source.sample,phaseKey:text(f.key),
       mode:ref?.mode||source.mode,material:ref?.material||source.material,
       phaseSources:f.phaseSources?.map(({branch,fieldT,currentMA,method,temperatureRange,limitK})=>
         ({branch,fieldT,currentMA,method,temperatureRange,limitK}))};
     if(valid(page))return page;
   }
   let points=(f.points||[]).filter(pair);
   if(points.length>200)points=Array.from({length:200},(_,i)=>points[Math.round(i*(points.length-1)/199)]);
   if(!points.length&&!missing.length)return;
   return {...source,title,kind,x,y,points:points.map(([a,b])=>[a,b]),missing};
 }
 function candidates(m,s){
   const pages=[],seen=new Set();
   for(const p of [m.projects[m.active],...m.projects.slice().reverse()]){
     if(!p||p.origin==='b4'&&m.lab!=='home')continue;
     for(const f of [...p.figs].reverse()){
       const page=snapshot(p,f,s);
       if(!page||seen.has(page.kind))continue;
       seen.add(page.kind);
       if(['split','gap','gapNodes','gapFull','band','order'].includes(page.kind))pages.unshift(page);else pages.push(page);
     }
   }
   return pages.slice(0,3);
 }
 const choice=(id,label,desc='')=>({id:'margin:'+id,label,desc});
 const leavePrompt='最終ページに図を一枚貼って、まだ気になることを残そう。後輩ならどこに目をつけるかな。';
 function leave(s){
   const m=s.m,pages=candidates(m,s);
   if(!pages.length)return false;
   const h=m.doc.handover;
   h.candidates=pages;
   MX.ask(s,'me',leavePrompt,[
     ...pages.map((a,i)=>choice('leave:'+i,describe(a),caption(a))),
     choice('close','今回はノートだけ託す')
   ],'room','ノートの余白');
   return true;
 }
 function describe(page){return valid(page)?question(page)[0]:'';}
 function plot(page){
   if(!valid(page))return '';
   if(page.runs){
     const {runs,derived}=page;
     const f={beam44:true,derived,heatmap:{runs},material44:runs[0].material44,temperature:runs[0].temperature};
     if(derived==='gap')f.points=Array.isArray(page.points)&&page.points.length===41&&page.points.every(pair)?page.points:MBands.gap(runs);
     return '<div class="mx-chart">'+MBandView.chart(f)+'</div>';
   }
   if(kindOf(page)==='edc')return '<div class="mx-chart">'+Views.chart(MBandView.edc(page))+'</div>';
   if(page.xrd)return MView.xrdChart({xrdRuns:page.xrd},page.xrd[1]);
   if(page.series){
     const select=page.kind==='temperatureLines',fit=page.derived==='t1fit';
     // Recreate the 65 display samples from the archived exponential fit.
     // Only the measured points and fitted parameters belong in the save.
     const series=fit?page.series.map(r=>({...r,fitPoints:Array.from({length:65},(_,i)=>{
       const t=r.points.at(-1)[0]*i/64;
       return [t,Math.exp(-t*r.fit.rate)];
     })})):page.series;
     return '<div class="mx-chart">'+Views.chart({name:caption(page),kind:page.kind==='phase'?'phase':page.derived||'single',
       xLabel:page.x,yLabel:page.y,stacked:page.stacked,compactLegend:true,series,
       upperPanel:page.upperPanel,noTransition:page.noTransition,
       spectrumSlopes:select,annotations:select?[]:page.annotations,recoveryFitVersion:fit?1:undefined,
       pointsOnly:fit||page.derived==='knight'||!!page.phaseSources||!!page.upperPanel,phaseSources:page.phaseSources,
       temperatureCriterion:page.phaseSources?'nmr-transition':undefined})+'</div>';
   }
   if(page.model){
     const a=page.model;
     const f=TheoryData.sample({key:a.key,strainStudy:!!a.strainStudy},a.output,{
       method:a.method,fine:a.fine,model:a.model,parameter:a.parameter,wide:a.wide,specialName:a.specialName});
     return TheoryData.chart([f]);
   }
   return '<div class="mx-chart">'+Views.chart({name:caption(page),kind:['phase','split','shift','stress','splitSeries'].includes(page.kind)?'phase':'single',noTransition:page.noTransition,
     xLabel:text(page.x),yLabel:text(page.y),series:[{points:page.points,unresolved:page.missing,label:text(page.label)||'先輩の記録'}]})+'</div>';
 }
 // Offer the newest matching page at most once, at the first free moment
 // after joining a lab. Copies and continuations keep the same cohort.
 function offer(s,book){
   const m=s.m;
   if(!m||m.done||m.margin||m.force||m.stage!=='plan'||m.queue.length||m.life?.shopping||
       m.w>8&&!(m.doc&&m.w>=105&&m.w<=112)||m.projects[m.active]?.pending)return false;
   const r=book.find(r=>r.lab===MX.labs[m.lab]&&r.result==='博士号取得'&&valid(r.margin)&&
     r.lineage!==JSON.stringify([s.flags.alumniSeed??s.cohortSeed??s.seed,s.player.name,s.route]));
   if(!r)return false;
   const name=text(r.player.name);
   m.margin={name,author:r.lineage,page:r.margin,opened:m.w,before:m.projects.map(p=>p.figs.length)};
   const q=MX.ask(s,'me',name+'先輩のノートだ。最後のページに小さな「？」がある。\n「'+describe(r.margin)+'」',[
     choice('open','図を見て考える','週は進みません。'),
     choice('later','あとで読み返す','「解析・文献」から開けます。'),
     choice('skip','そっと棚に戻す','この主人公では読み返しません。')
   ],'lab','先輩のノート');
   q.margin=r.margin;
   return true;
 }
 const pending=s=>s.m.margin&&!s.m.margin.done&&!s.m.margin.skipped&&valid(s.m.margin.page);
 // Match the observable, not a translated plot title or an unrelated
 // measurement from the same project. Pre-145 pages lack some metadata.
 function matches(page,p,f,d){
   const kind=kindOf(page);
   if(page.model)return p.kind==='theory'&&page.model.key===p.key&&page.model.output===f.output&&
     !f.experiment&&!f.comparison&&!!f.points?.length;
   if(p.kind==='theory'||page.topic&&page.topic!==p.key)return false;
   const material=page.runs?.[0].material44||page.material;
   const data=d||p.data?.[f.dataIndices?.[0]??f.phaseSources?.[0]?.source];
   if(material&&!f.sweep43&&material!==(f.material44||data?.material44||data?.material))return false;
   if(p.kind==='arpes'){
     if(kind==='fermi')return f.derived==='fermi'&&f.heatmap?.runs?.length===3;
     if(kind==='gapNodes'||kind==='gapFull')return f.derived==='gap'&&f.points?.length===41;
     if(kind==='band')return !f.derived&&!f.phase||f.derived==='fermi';
     if(kind==='edc')return f.derived==='edc'&&f.beam44;
     return kind==='arpes'&&f.derived===page.derived;
   }
   if(kind==='diffraction')return f.mode==='xrd';
   if(kind==='shift'||kind==='currentLines')return p.key==='current'&&f.sweep43&&(f.phase||f.derived==='currentShift');
   if(kind==='stress')return p.key==='piezo'&&f.sweep43&&f.phase;
   // Field scans of the splitting are comparable even when only one
   // generation can resolve the peaks. Do not convert a missing width to 0.
   if(page.derived==='splitH'&&p.key==='splitting'&&f.derived==='splitH')
     return !!(f.sweep43&&(f.points?.length||f.unresolved?.length));
   if(['split','splitSeries'].includes(kind)||['width','peaks'].includes(kind)&&p.key==='splitting')
     return p.key==='splitting'&&f.sweep43&&(f.phase||f.derived==='splitH')&&(f.points?.length||f.unresolved?.length);
   if(page.kind==='phase')return f.phase&&!f.sweep43&&(!page.x||page.x===f.xlabel);
   if(page.kind==='transport'&&!f.phase&&!f.derived&&!page.derived&&['mag','ac','resist'].includes(f.mode||d?.mode))return true;
   if(f.phase||f.sweep43&&f.derived!==page.derived||page.mode&&page.mode!==(f.mode||d?.mode))return false;
   if(kind==='t1t'&&['t1rate','t1t'].includes(f.derived))return true;
   if(page.derived!==f.derived)return false;
   if(['width','peaks','temperatureLines'].includes(kind)&&!f.derived&&(f.mode||d?.mode)==='spectrum')return true;
   if(page.derived==='knight')return true;
   const newer=snapshot(p,f);
   return newer&&kindOf(newer)===kind&&(page.topic||page.mode||page.y===newer.y);
 }
 // The answer determines which measurements directly test the question.
 // Other conditions can still be sent, with a comparison label and reply.
 function crystalMatch(p,d){
   // Sample letters start over on each playthrough. A matching pair must
   // belong to the junior's own synthesis project, including the same sample.
   const local=r=>r?.crystal44&&r.w>0&&!r.outside&&r.sample&&Number.isFinite(r.synthesisTc)&&
     (p.synthesisTc==null||p.synthesisTc===r.synthesisTc);
   const mag=d?.mode==='mag'&&d.field===MScience.weakField;
   const resist=d?.mode==='resist'&&d.field===0;
   if(!local(d)||!mag&&!resist)return {priority:1,crystal:'unknown',tag:'結晶と測定条件を確認'};
   const both=p.data.some(r=>local(r)&&r.synthesisTc===d.synthesisTc&&
     (mag?r.mode==='resist'&&r.field===0:r.mode==='mag'&&r.field===MScience.weakField)&&MScience.crystalPair(d,r));
   if(both)return {priority:mag?4:3,crystal:'both',tag:'自分の結晶で抵抗（0 T）と超伝導体積分率（1 mT）を比較'};
   return mag?{priority:2,crystal:'mag',tag:'先輩とは別の結晶・磁化（1 mT）を測定。抵抗（0 T）は未測定'}:
     {priority:2,crystal:'resist',tag:'先輩とは別の結晶・抵抗（0 T）を測定。磁化（1 mT）は未測定'};
 }
 function relevance(page,p,f,d){
   if(kindOf(page)==='fermi')return page.runs[0].temperature===f.temperature?
     {priority:4,tag:'同じ温度の3方位の分散と輪郭を比較'}:{priority:1,interim:true,tag:'途中経過・温度が異なる'};
   if(page.kind==='band'&&page.runs?.length===1){
     const cut=page.runs[0];
     if(f.temperature!==cut.temperature)return {priority:1,interim:true,tag:'途中経過・温度が異なる'};
     if(f.derived==='fermi')return {priority:4,tag:'同じ温度の3方位からフェルミ面を確認'};
     if(f.direction===cut.direction)return {priority:2,interim:true,tag:'途中経過・同じ方位で再現性を確認'};
     return {priority:3,tag:'温度をそろえて別の方位を確認'};
   }
   if(kindOf(page)==='edc'&&page.direction===f.direction&&page.temperature===f.temperature&&page.angle===f.angle)
     return {priority:2,tag:'同じ方位と放出角でピークを比較'};
   if(page.kind==='transport'){
     const sample=page.sample??page.title.match(/試料([AB])/)?.[1];
     const field=page.field??Number(page.title.match(/([\d.]+) T/)?.[1]);
     const mag=['mag','ac'].includes(f.mode||d?.mode);
     if(p.key==='synth')return crystalMatch(p,d);
     if(field===0&&mag&&p.key==='metal'&&sample&&sample===d?.sample&&d.field===.01&&page.pressure===d.pressure)
       return {priority:4,weak:true,tag:'同じ試料の抵抗（0 T）と磁化（0.01 T）で反磁性を確認'};
     if(!sample||sample!==d?.sample||!Number.isFinite(field)||field!==d.field||page.pressure!==d.pressure)
       return {priority:sample&&sample===d?.sample&&mag?2:1,tag:'条件を変えた比較'};
     return mag?{priority:4,tag:'同じ試料・同じ磁場で反磁性を確認'}:{priority:3,tag:'同じ条件の抵抗を比較'};
   }
   if(page.kind==='rate'&&Number.isFinite(page.field)&&Number.isFinite(d?.field)){
     const same=page.field===d.field;
     if(kindOf(page)==='t1t'){
       const convert=f.derived==='t1rate';
       return {priority:(same?1:3)+Number(!convert),
         tag:(convert?'1/T₁を温度 T（K）で割って':'1/(T₁T)で')+(same?'再現性を確認':page.field+' Tと'+d.field+' Tを比較')};
     }
     return {priority:same?1:2,tag:same?'同じ磁場で再現性を確認':'同じ温度で'+page.field+' Tと'+d.field+' Tを比較'};
   }
   if(page.kind==='phase'&&f.phase&&!f.sweep43){
     const newer=snapshot(p,f);
     const methods=a=>[...new Set(a?.map(r=>r.method))].sort().join(',');
     if(!page.phaseKey||page.phaseKey!==newer?.phaseKey||page.mode!==newer.mode||
        page.sample!==newer.sample||methods(page.phaseSources)!==methods(newer.phaseSources))
       return {priority:1,tag:'試料や測定方法を比べる'};
     const curves=phaseCurves(page),xs=curves.flatMap(r=>r.points.map(([x])=>x));
     const added=phaseCurves(newer).some(r=>!isLimit(r)&&r.points.some(([x])=>
       x>Math.min(...xs)&&x<Math.max(...xs)&&!xs.includes(x)));
     return {priority:added?3:2,tag:added?'同じ条件の相境界に新しい点':'同じ条件の相図を比較',added};
   }
   return {priority:0,tag:''};
 }
 function followups(s){
   const m=s.m,a=m.margin,rows=[];
   if(!a?.done||a.sent||a.skipped||!valid(a.page))return rows;
   m.projects.forEach((p,project)=>p.figs.forEach((f,index)=>{
     const d=p.data?.[f.data],w=f.measured??d?.w??f.w;
     if(!(w>=a.opened&&w<=m.w)||w===a.opened&&index<(a.before?.[project]||0)||!matches(a.page,p,f,d))return;
     const match=relevance(a.page,p,f,d);
     if(match.interim&&a.beamProgress)return;
     rows.push({project,index,f,d,w,...match});
   }));
   return rows.sort((x,y)=>y.priority-x.priority||y.w-x.w||y.index-x.index);
 }
 function reply(page,{f,d,priority,added,weak,crystal}){
   const kind=kindOf(page),pts=f.points||[];
   if(page.model){
     if(kind==='gap'&&pts.length){
       const low=Math.min(...pts.map(r=>Math.abs(r[1])));
       return (low<1e-6?'ギャップがゼロになる点を拾えたね。':'今回の計算点ではギャップが残ったんやね。')+
         (f.fine?'細かく刻んだ谷のあたり、私の図にも印を付けておくね。':'谷の近くを細かく刻むと、最小値は変わるかな？');
     }
     if(kind==='order')return '私の図と並べて、ピークがどの波数にあるか比べてみたよ。'+(f.fine?'細かく計算したところが頼りになるね。':'山の頂上のあたりだけ、刻みを細かくしてみようか。');
     return page.model.method===f.method?'同じ手法で計算したんやね。今度は手法だけ変えて、どこまで同じ結果になるか見てみたいな。':
       '別の手法で試してくれたんやね。模型の条件をそろえたところから、二つの計算に共通する特徴を探そう。';
   }
   if(f.sweepKind==='splitting'&&(f.phase||f.derived==='splitH')){
     const first=pts.find(r=>r[1]>0);
     if(!first)return 'この範囲では未分離やね。線幅から分解能の限界を考えたら、どこまで小さな分裂なら隠れるか分かるよ。一本と決めつけずに残してくれてありがとう。';
     return (f.phase?first[0]+' K、7 T':d.temperature+' K、'+first[0]+' T')+'で二本に分かれたね！　'+
       (f.unresolved?.length?'未分離の条件にも印があるから、どこで見分けられなくなるか追えるよ。':'今度は二本の間隔と線幅を比べてみよう。');
   }
   if(kind==='recovery')return '温度ごとに回復の速さを比べられるね。待ち時間が T₁ に近いところで、点とフィット線がよく合うか見てみよう。';
   if(page.derived==='knight')return f.originalSeries?.some(r=>r.branch==='low')?
     '分かれた二本を両方追えたね！　間隔と中心の位置がそれぞれどう変わるか比べよう。':'今回は一本に見えるね。線幅も一緒に比べてみよう。';
   // A linewidth curve is FWHM vs temperature, not intensity vs frequency.
   if(f.derived==='linewidth'){
     const scans=(d?.temperatureScans||[]).filter(r=>Number.isFinite(r.temperatureK)&&r.points?.length)
       .map(r=>({t:r.temperatureK,n:AnalysisData.spectrumPeaks(r.points).length})).sort((a,b)=>a.t-b.t);
     const two=scans.filter(r=>r.n>1);
     const last=two.at(-1),above=last&&scans.find(r=>r.t>last.t&&r.n===1);
     const thanks='線幅の図、ありがとう。';
     if(above)return thanks+above.t+' Kでは一本だけど、'+last.t+' Kでは二本に分かれているね。二本の間隔と線幅の温度変化を比べてみよう。';
     if(last)return thanks+last.t+' Kでは二本に分かれているね。二本の間隔と線幅を比べてみよう。';
     if(scans.length&&scans.every(r=>r.n===1))return thanks+'どの温度でも一本に見えるね。線幅と分解能から、どこまで小さな分裂が隠れるか考えてみよう。';
     return thanks+'線幅だけではピークの本数は決められないね。元のスペクトルと一緒に見てみよう。';
   }
   if(kind==='width'||kind==='peaks'||kind==='temperatureLines'){
     const split=(f.originalSeries||d?.temperatureScans||[f]).some(r=>AnalysisData.spectrumPeaks(r.points||[]).length>1);
     return split?'二本に分かれて見えるね！　どの温度で見分けられるようになるか、線幅と一緒に追ってみよう。':
       '今回は一本に見えるね。分解能の限界より小さい分裂が隠れているかもしれないから、線幅も残しておこう。';
   }
   if(f.derived==='gap'){
     const low=pts.reduce((a,b)=>a[1]<b[1]?a:b);
     return '今回の最小値は'+low[0]+'°で'+low[1]+' meVやね。'+(kind==='gapNodes'?'私の図の対角線の谷と比べてみて。':'私の図でも正孔ポケットを一周してギャップが残ったよ。');
   }
   if(kind==='edc')return (priority===2?'同じ放出角で比べられるね。':'測った条件をそれぞれ確かめよう。')+
     '今度の図は'+f.direction+'、'+f.temperature+' K、放出角'+f.angle+'°やね。この角度のピークを分散図でも追ってみよう。';
   if(kind==='fermi')return priority===1?
     f.temperature+' Kの輪郭も見せてくれてありがとう。私の図と同じ'+page.runs[0].temperature+' Kの3方位がそろったら、そのマップも送ってな。':
     f.temperature+' Kでそろったね！　Γ–M、Γ–X、X–Mの分散がフェルミ準位を横切る位置と、マップの輪郭を見比べてみよう。';
   if(kind==='band'){
     const cut=page.runs?.[0];
     if(cut&&priority===1)return '今回は'+f.temperature+' Kやね。温度の影響を切り分けるために、私と同じ'+cut.temperature+' Kで'+cut.direction+'とは別の方位も見せてな。';
     if(cut&&priority===2)return cut.direction+'を測り直してくれたんやね。これで再現性を比べられるよ。フェルミ面の形を知るには、'+cut.temperature+' Kでもう一方位測って送ってな。';
     if(f.derived==='fermi')return '断面から面に広がったね！　私が測った線をその上に描いて、輪郭と交わるところを確かめよう。';
     if(cut)return cut.temperature+' Kで'+cut.direction+'と'+f.direction+'を比べられるね。フェルミ準位付近の強度を見比べて、ほかの方位も含めて輪郭がつながるか確かめよう。';
     return '分散を追ってくれたんやね。フェルミ準位を横切る点をほかの方位でも集めてみよう。';
   }
   if(kind==='arpes')return '私の図と並べて、信号の薄い場所を見直したよ。測る向きを変えるとどう見えるかな？';
   if(kind==='diffraction')return '今回の結晶では36.8°の余分なピークが見えないね。私の前の結晶と比べるとよく分かるよ。';
   if(kind==='shift'||kind==='currentLines')return pts.some(r=>r[1]!==0)?'正負の電流を比べると、シフトが見えてくるね。無通電の位置も一緒に記録しておこう。':'今回はシフトを見分けられなかったんやね。正負の差と線幅の両方を残しておこう。';
   if(kind==='stress')return pts.some(r=>r[1]>0)?'引張と圧縮をそろえたら、磁化が増える温度が見えたね。私の図と傾きを比べてみよう。':'この温度範囲では磁化の増加を見分けにくいね。荷重ゼロの値も残しておこう。';
   if(kind==='t1t')return (f.derived==='t1rate'?'送ってくれた1/T₁を各点の温度 T（K）で割ると、私の図と同じ1/(T₁T)になるよ。':'1/(T₁T)の図がそろったね。')+
     (page.field===d?.field?'同じ磁場での再現性を確かめよう。':'温度をそろえて、磁場による違いを比べよう。');
   if(kind==='rate'&&Number.isFinite(page.field)&&Number.isFinite(d?.field))
     return page.field===d.field?'同じ磁場やね。まず再現性を見て、磁場依存性は強さを変えた図と比べよう。':
       page.field+' Tと'+d.field+' Tの図がそろったね。同じ温度で1/T₁を比べてみよう。';
   if(page.kind==='phase'){
     if(kind==='phasePressure')return '転移温度と測定下限の印を分けて読もう。下向きの三角印を通るように相境界を引かないようにね。';
     if(added)return '私の図で空いていたところに点が増えたね！　その条件に印を付けておくよ。';
     if(priority===1)return '試料や測定方法を確かめながら二つの相図を並べてみよう。どんな傾向が共通していて、どこが違うかな？';
     return '同じ条件の相図を並べてみたよ。相境界の位置はどれくらい重なるかな？';
   }
   if(page.kind==='transport'){
     if(crystal==='both')return '自分で合成した一つの結晶で、0 Tの抵抗と1 mTの磁化を測ったんやね。抵抗が下がった温度で、反磁性も見えたかな？';
     if(crystal==='mag')return '私のとは別の結晶で、1 mTの磁化から超伝導体積分率を調べたんやね。その結晶で0 Tの抵抗も測って、反磁性が現れる温度と比べてみよう。';
     if(crystal==='resist')return '私のとは別の結晶で0 Tの抵抗を測ったんやね。その結晶で1 mTの磁化も測って、超伝導体積分率を調べてみよう。';
     if(crystal||kind==='crystal')return '私の結晶とは分けて考えよう。どの結晶で何を測ったか、記録を確かめてから抵抗と磁化を比べてみよう。';
     if(weak)return '同じ試料で、抵抗は0 T、磁化は0.01 Tやね。弱い磁場をかけると、それを遮る反磁性を調べられるんだ。'+
       (d.noTransition?'今回の測定範囲では立ち下がりが見えないね。':'反磁性が現れる温度と抵抗が落ちる温度を比べてみよう。');
     if(page.topic==='pressure')return d?.noTransition?'どの圧力でどこまで冷やしたか、図と一緒に残しておこう。もっと低温で転移する可能性もあるね。':
       '圧力ごとに同じ基準で転移温度を読もう。転移が見えなかったところは測定下限を書いておこうね。';
     if(priority<3)return '条件を変えて比べてくれたんやね。試料や磁場をそろえたときにも、同じ変化が見えるかな？';
     if(priority===4)return '同じ試料と磁場で磁化を測ってくれたんやね。'+(d?.noTransition?
       'この範囲では反磁性の立ち下がりが見えないね。測定下限も確かめておこう。':'反磁性が現れる温度を、私の抵抗の図と比べてみよう。');
   }
   if(d?.noTransition)return '今回は測定範囲に転移が見えなかったんやね。どこまで調べたかも図と一緒に残しておこう。';
   return '「'+f.title+'」、受け取ったよ。'+(f.observation?text(f.observation)+'　':'')+'私の図と並べて、次に変える条件を一緒に考えよう。';
 }
 function actions(s){
   if(pending(s))return [{id:'margin:open',group:'analysis',label:'先輩のノートを開く',free:true,
     desc:s.m.margin.name+'先輩　'+describe(s.m.margin.page)+'　週は進みません。'}];
   return followups(s).length?[{id:'margin:send',group:'analysis',label:'先輩に続きを送る',free:true,
     desc:s.m.margin.name+'先輩の問いに、自分の図を一枚添えて返事をします。週は進みません。'}]:[];
 }
 function follow(s,id){
   const a=s.m.margin,rows=followups(s);
   if(!rows.length)return;
   const [,cmd,x,y]=id.split(':'),later=choice('later','今は送らない','あとで選び直せます。');
   if(cmd==='send'){
     const start=Number(x)||0,choices=rows.slice(start,start+4).map(({f,project,index,tag})=>
       choice('pick:'+project+':'+index,f.title,['図 '+(index+1),tag,f.condition].filter(Boolean).join('　')));
     if(start>0)choices.push(choice('send:'+(start-4),'前の図へ'));
     if(start+4<rows.length)choices.push(choice('send:'+(start+4),'次の図へ'));
     choices.push(later);
     MX.ask(s,'me','「'+describe(a.page)+'」\n'+a.name+'先輩の問いに、今度は自分の図を添えよう。どの一枚にしようか。',choices,'lab','先輩に続きを送る').margin=a.page;
     return;
   }
   const row=rows.find(r=>r.project===Number(x)&&r.index===Number(y));
   if(!row)return;
   const {f,project,index}=row;
   if(cmd==='pick'){
     const note=!row.interim?'送れるのは一度だけだ。':kindOf(a.page)==='fermi'?
       'これは途中経過。'+a.page.runs[0].temperature+' Kの3方位でフェルミ面を描いたら、もう一度送れる。':
       'これは途中経過。温度をそろえた別方位の分散か、フェルミ面ができたら、もう一度送れる。';
     MX.ask(s,'me','先輩の「'+caption(a.page)+'」と見比べてもらおう。'+note,[
       choice('confirm:'+project+':'+index,'この図を送る'),choice('send','選び直す'),later
     ],'lab','先輩に続きを送る').figure={project,index};
   }else if(cmd==='confirm'){
     const message={project,index,title:f.title,w:s.m.w,reply:reply(a.page,row)};
     if(row.interim)a.beamProgress=message;
     else a.sent=message;
     MX.say(s,'',a.name+'先輩から返事が届いた。\n「'+message.reply+'」','room','先輩からの返事');
   }
 }
 function choose(s,id){
   const m=s.m,a=m.margin,h=m.doc?.handover,cmd=id.split(':')[1];
   if(cmd==='leave'||cmd==='close'){
     if(!h?.candidates)return;
     const page=cmd==='leave'&&h.candidates[Number(id.split(':')[2])];
     delete h.candidates;
     if(!valid(page))return;
     h.margin=page;
     MX.say(s,'me','「'+describe(page)+'」と書いた。いつか、この続きを読ませてもらえるかな。','room','最後のページの「？」').margin=page;
     return;
   }
   if(['send','pick','confirm'].includes(cmd))return follow(s,id);
   if(!pending(s))return;
   const [prompt,answer,other,hint,ending]=question(a.page);
   if(cmd==='skip'){a.skipped=true;return;}
   if(cmd==='open'){
     const choices=[choice('solve',answer),choice('try',other)];
     if((a.page.title.length+a.name.length)%2)choices.reverse();
     choices.push(choice('later','いったん閉じる','あとで考え直せます。'));
     MX.ask(s,'me','「'+prompt+'」\n先輩が残した図から、どうやって次の一歩を決めよう。',choices,'lab','ノートの余白に答える').margin=a.page;
   }else if(cmd==='try'){
     MX.say(s,'me',hint+'　もう少し考えてみよう。あとで解析のときに読み返そう。','lab','もう一つの見方');
   }else if(cmd==='solve'){
     a.done=m.w;
     MX.say(s,'me',ending,'lab','余白に書いた返事');
     MX.say(s,'','ノートの写真を送ると、'+a.name+'先輩から短い返事が届いた。「あのページ、見つけてくれたんやね。次にそっちへ行ったら、続きの話を聞かせてな」\n同じ問いに関わる図ができたら、「解析・文献」から先輩に続きを送ろう。','room','先輩からの返事');
   }
 }
 // A save can be paused on either side of the handover. Update only the
 // displayed prompts, preserving the choice IDs, their order and progress.
 function restore(s){
   const m=s.m,a=m.margin,h=m.doc?.handover;
   if(!a&&!h)return;
   // Older saves can contain the same handover prompt in the queue and the log.
   if(h){
     const trimPrompt=row=>{
       if(row?.text?.startsWith(leavePrompt+'\n歴代メンバー'))row.text=leavePrompt;
     };
     for(const q of m.queue||[])if(q.title==='ノートの余白')trimPrompt(q);
     for(const scene of s.dialogueLog?.scenes||[]){
       if(scene.title==='ノートの余白')for(const row of scene.lines||[])trimPrompt(row);
     }
   }
   for(const q of m.queue||[]){
     if(!q.choices?.some(c=>c.id?.startsWith('margin:')))continue;
     if(h?.candidates)for(const c of q.choices){
       if(!c.id?.startsWith('margin:leave:'))continue;
       const page=h.candidates[c.id.split(':')[2]];
       if(valid(page)&&sweepQuestion(page))c.label=describe(page);
     }
     if(!valid(a?.page))continue;
     const quiz=sweepQuestion(a.page);
     if(quiz){
       const [prompt,answer,other]=quiz;
       if(q.choices.some(c=>c.id==='margin:solve')){
         q.text='「'+prompt+'」\n先輩が残した図から、どうやって次の一歩を決めよう。';
         for(const c of q.choices){
           if(c.id==='margin:solve')c.label=answer;
           if(c.id==='margin:try')c.label=other;
         }
       }else if(q.margin&&q.text?.includes('「'+questions.repeat[0]+'」')){
         q.text=q.text.replace('「'+questions.repeat[0]+'」','「'+prompt+'」');
       }
     }
     for(const c of q.choices){
       if(!c.id?.startsWith('margin:pick:'))continue;
       const [,,project,index]=c.id.split(':'),p=m.projects[project],f=p?.figs[index];
       if(p?.key!=='synth'||a.page.kind!=='transport'||!f)continue;
       const {tag}=crystalMatch(p,p.data[f.data]);
       c.desc=['図 '+(Number(index)+1),tag,f.condition].filter(Boolean).join('　');
     }
   }
 }
 const hint=page=>valid(page)?question(page)[3]:'';
 return {leave,restore,describe,caption,plot,offer,actions,choose,hint,doAction:choose};
})();

