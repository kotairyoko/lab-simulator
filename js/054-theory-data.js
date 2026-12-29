
// Illustrative model data for the theory route. Labels, conditions and source
// IDs are saved with each calculation so earlier notebooks remain reproducible.
globalThis.TheoryData=(()=>{
'use strict';
const topics={};
function topic(key,title,bonus,fit,items,lab,request,checks,discovery,clue){
 topics[key]={key,title,bonus,fit,items:items.split(' '),lab,request,checks:checks.split(' '),discoveries:[discovery.split('/')],clue,initial:Object.keys(topics).length<5};
}
topic('orders','競合する磁気秩序の安定性',0,'○◎◎○','ground chi mag sq spin','beam','中性子回折で磁気構造を調べる','sq chi mag spin',
 '未知の磁気構造/texture','二つの磁気構造のエネルギーが拮抗しています。散乱のピークが立つ波数を確かめられませんか？');
topic('gap','超伝導ギャップ構造',0,'◎◎○△','angular dosSC heat knight t1','home','NMRと比熱で超伝導状態を検証する','t1 knight heat',
 '複数の超伝導相の競合/scPhase','ギャップに節があるなら低温の緩和率に特徴が出るはずです。NMRで温度変化を追えませんか？');
topic('topology','トポロジカル物質の電子状態',0,'◎○△◎','band dos fs berry topPhase','beam','ARPESで電子状態を観測する','band fs',
 'Z₂指数で捉えたトポロジカル相転移/index','Γ点の周りで表面バンドがフェルミ準位を横切るはずです。ARPESで分散とフェルミ面を一緒に確かめられませんか？');
topic('multipole','未知の相転移の正体（多極子）',0,'○◎◎○','nqr multi order chi cp','home','NQRの線の分裂から秩序状態を検証する','nqr chi cp',
 '新しい多極子秩序/quadrupole','秩序が電場勾配に結合するなら、転移点でNQR周波数が変わるはずです。等価だったサイトを追ってもらえますか？');
topic('predict','新超伝導体の予言',2,'○○△◎','stability band fs dos tc','macro','新物質を合成して超伝導を探す','tc',
 '圧力による超伝導転移温度の大幅な上昇/tcP','この物質、計算結果を見ると超伝導になる可能性があるんです。');
topic('highTc','50 K級超伝導の発現機構',2,'○◎○◎','band fs knight gap t1','home','50 K付近で変化するNMR信号','knight t1',
 '50 K級超伝導の上部臨界磁場/upperCritical','ちょっとこの図、見てくれる？　50 Kあたりから緩和率がぐっと下がるんよ。ナイトシフトの変化も、同じギャップで説明できそうかな？');
topic('response','電流応答の正体',1,'◎◎△○','band spinFS current angularM shiftJ','home','電流反転で向きが変わるNMRの周波数シフト','shiftJ angularM',
 '非相反応答の増幅/angularM','面白いデータが出たよ。電流を逆にしたら、NMRの線も反対に動いたんよ。これ、発熱だけでは説明しにくいよね。どう思う？');
topic('photo','ARPESのバンド構造の計算',1,'△○○◎','band dos fs edc angular','beam','ARPESで見えた分散','band fs edc',
 'バンド反転/topPhase','この弱い分散、表面から来ているのか、計算したバンドと照合してもらえませんか？');
topic('state','超伝導状態の解明',1,'◎◎○○','gap dosSC heat dynamic excitation','beam','低温で現れる励起スペクトルのピーク','excitation heat',
 '共鳴モードの出現/dynamic','転移をまたいで励起スペクトルを測ったら、低温で鋭い山が出ました。どんな対称性なら出ますか？');
topic('compound','新物質の超伝導',1,'○○○◎','band fs dos tc gap','macro','新しい結晶の超伝導','tc',
 '超伝導と反強磁性の相図/afsc','置換量を変えたら転移温度が大きく下がるんだ。状態密度に手がかりがないかな。');
topic('pressSC','圧力で現れる超伝導の正体',1,'○○○◎','bandP gap dosP pt tcP','macro','磁気秩序の消失と超伝導ドーム','tcP pt',
 '二つ目の超伝導ドーム/tcP','圧力を上げると磁気秩序が消える手前で超伝導になる。この二つ、同じ模型で説明できる？');
const T='温度 (K)',E='エネルギー (meV)',P='圧力 (GPa)',K='波数 k (π/a)',H='磁場 (T)',A='角度 (°)',tc='Tc (K)',q='波数 q (π/a)';
const peaks=(v,w)=>Math.exp(-(v*v)/(w*w));
const {cos,sin,abs,sqrt,tanh,max,PI}=Math;
// The two peak centres in 03-2 set the bulk band edges in 03-1.
const valence=-8,conduction=17,inversion=.36;
const period=5,orderingQ=2/period; // q in units of π/a
// Hold the predicted wavevector fixed even if diffraction finds a different period.
const spinCut='q = '+orderingQ+' π/a',spinSetting='2 K、'+spinCut;
// The competing phases cross at 5 T. Both thermodynamics and NMR use this line.
const gapTc=h=>max(0,8-h,.6*(10-h));
const zeroTc=gapTc(0),nmrTc=gapTc(1);
const specs={};
// [quantity, horizontal axis, vertical axis, lower, upper, model, observation]
function curve(id,title,x,y,a,b,fn,note,kind='line'){specs[id]={title,x,y,a,b,fn,note,kind}}
curve('ground','基底状態エネルギーの相互作用依存性','相互作用比 J₂/J₁','E₀/J₁',0,1,x=>x-1,'J₂/J₁ = 0.5 で二つの候補が交差する。左では候補A、右では候補Bの方が安定だ。');
const susceptibility=(x,theta=8)=>x<9?.44+(16/17-.44)*x/9:(16/17)*(9+theta)/(x+theta);
const magnetization=(x,width=.6)=>.56*tanh(x/5)+.22*(1+tanh((x-6)/width));
curve('chi','磁化率の温度依存性',T,'χ (任意単位)',0,30,susceptibility,'磁化率の山と秩序の発達を照らし合わせたい。');
curve('mag','磁化曲線',H,'M (μB/サイト)',0,12,magnetization,'中間磁場に小さな段差が残る。');
curve('sq','磁気構造因子',q,'S(q)',0,2,x=>peaks(x-orderingQ,.12)+peaks(x-(2-orderingQ),.12)+.12,'二つの極大が選ぶ波数を回折で確かめよう。');
curve('spin','スピン励起スペクトル',E,'S(q, ω) (任意単位)',0,12,x=>peaks(x-3,.6)+.54*peaks(x-8,1.4),spinSetting+'で見ると、低い励起と幅の広い高エネルギー側の山がある。');
const gapTitle='超伝導ギャップの波数依存性',gapAngle='フェルミ面上の角度 φ (°)';
curve('angular',gapTitle,gapAngle,'|Δ| (meV)',0,360,x=>1.45*abs(cos(x*PI/90)),'フェルミ面上で、対角線方向の4か所に節がある。');
curve('gap',gapTitle,gapAngle,'|Δ| (meV)',0,360,x=>1.3+.48*cos(x*PI/45),'フェルミ面に沿ってギャップの大きさが変わる。四回対称で、節はない。');
curve('dosSC','準粒子状態密度',E,'N(E) / N₀',-4,4,x=>abs(x)<1.3?.62*abs(x):1+.45*peaks(abs(x)-1.32,.56),'低エネルギーの状態密度がV字形を示す。');
curve('heat','電子比熱の温度依存性',T,'Cₑ / γTc',.1,16,x=>x<zeroTc?.6*x/zeroTc+1.5*(max(0,x-3)/(zeroTc-3))**2:x/zeroTc,'転移の下で電子比熱が急に減っていく。');
curve('knight','ナイトシフトの温度依存性',T,'K (%)',.2,16,x=>.12+.17*Math.min(1,x/nmrTc)**1.4,'転移より低温でシフトが減少する。');
curve('t1','核磁気緩和率 1/T₁ の温度依存性',T,'1/T₁ (s⁻¹)',.5,16,x=>x*Math.min(1,x/nmrTc)**2,'低温で緩和率が温度のほぼ3乗で減る。','log');
curve('band','バンド構造',K,E,-1,1,x=>-26*cos(PI*x)-5,'フェルミ準位を横切る位置を原点からたどれる。');
curve('dos','状態密度',E,'N(E) (1/eV)',-40,40,x=>.38+peaks(x-valence,9)+.6*peaks(x-conduction,5),'フェルミ準位の近くに鋭い山がある。');
curve('fs','フェルミ面','kₓ (π/a)','kᵧ (π/a)',0,2*PI,x=>.65+.1*cos(4*x),'閉じた面の対称性と曲率を読み取れる。','polar');
curve('berry','ベリー曲率',K,'Ω (a²)',-1,1,x=>4*(peaks(x-inversion,.13)-peaks(x+inversion,.13)),'符号が逆の鋭い極大と極小が対になっている。');
curve('edge','表面・端状態',K,E,-1,1,x=>18*sin(PI*x),'表面バンドがギャップを横切る。');
curve('cef','結晶場準位',H,'準位エネルギー (meV)',0,10,x=>sqrt(1+.4*x*x),'磁場に応じて準位間隔が広がる。');
curve('multi','電気四極子感受率の温度依存性',T,'χQ (任意単位)',0,25,x=>8/(abs(x-9)+1.3),'9 K付近で電気四極子の揺らぎが強まる。');
curve('order','秩序変数の温度依存性',T,'|Q| / Q₀',0,20,x=>x<=9?1-.4*(x/9)**2:0,'9 Kで秩序変数が不連続に変化する。一次転移に対応する跳びだ。');
curve('nqr','NQRの分裂幅の温度依存性',T,'Δν (kHz)',0,20,x=>60*specs.order.fn(x),'9 Kで共鳴線が二つに分かれる。低温での分裂幅は約60 kHzだ。');
curve('cp','比熱の温度依存性',T,'C (任意単位)',0,24,x=>.03*x+1.5*peaks(x-9,1.2),'磁化率に見えにくい転移も比熱には表れる。');
curve('stability','結晶構造の安定性','格子体積 V/V₀','相対エネルギー (meV)',.85,1.15,x=>480*(x-1)**2,'体積に対するエネルギー極小が見つかった。');
const pressureComposition=.25; // On both the ordinary and the high-precision composition grids.
curve('tc','超伝導転移温度の推定','置換量 x',tc,0,1,x=>8*peaks(x-.48,.26),'中間組成に転移温度の高い候補がある。');
curve('spinchi','スピン感受率',q,'χₛ (任意単位)',0,2,x=>.3+peaks(x-1,.19),'反強磁性的な揺らぎが顕著だ。');
curve('tParam','超伝導転移温度のパラメータ依存性','相互作用 U/t',tc,0,4,x=>51*peaks(x-2.7,1.1),'ある相互作用の強さで転移温度が最大になる。');
curve('spinFS','フェルミ面上のスピン構造','kₓ (π/a)','kᵧ (π/a)',0,2*PI,x=>.67+.13*cos(2*x),'波数の反対側でスピンが逆を向く。','spin');
curve('current','電流誘起磁化','電流密度 (A/cm²)','M (任意単位)',-10,10,x=>.08*x,'電流の符号とともに磁化が反転する。');
// The current sweep follows the 45° axis. Rotating it through 180°
// reverses the odd component. Only the discovery adds an even term.
const currentProjection=x=>cos((x-45)*PI/180);
curve('angularM','NMR周波数シフトの角度依存性','電流の方位角 (°)','Δν (kHz)',0,360,x=>specs.shiftJ.fn(currentProjection(x)),'電流反転で符号が変わる奇成分を取り出した。180°離れた2点の差の半分が、この角度での奇成分だ。');
curve('internal','電流誘起内部磁場','電流密度 (A/cm²)','内部磁場 (mT)',-10,10,x=>.34*x,'電流に比例する内部磁場が現れる。');
curve('shiftJ','NMR周波数シフトの電流密度依存性','電流密度 (A/cm²)','Δν (kHz)',-10,10,x=>10*specs.internal.fn(x),'電流反転で符号が変わる奇成分だけを示した。正負の電流でのシフトの差を2で割った値だ。');
const photoCut='Γ点 k = (0, 0)';
curve('spectral','スペクトル関数',E,'A(k, ω) (任意単位)',-30,30,(x,center=-7)=>1/(1+((x-center)/3)**2),'ピークの幅から寿命の効果を見積もりたい。');
curve('edc','ARPESのエネルギー分布曲線（EDC）',E,'光電子強度 (任意単位)',-30,10,(x,center)=>specs.spectral.fn(x,center)/(1+Math.exp(x/.86)),'Γ点の電子バンドの底と、光電子強度のピークを比べてみよう。');
curve('dynamic','非弾性中性子散乱スペクトル',E,'散乱強度 (任意単位)',0,10,x=>x*peaks(x-3,1.1),'約3 meVに幅の広い散乱ピークが現れる。');
curve('excitation','超伝導状態の励起スペクトル',E,'強度 (任意単位)',0,10,x=>peaks(x-3,.45)+.36*peaks(x-6,1.6),'約3 meVに鋭いピークがある。準粒子状態密度が立ち上がるエネルギーと比べてみよう。');
// At fixed filling, uniformly rescaling a band's energy leaves the number
// of states unchanged. Its Fermi-level DOS scales inversely with its width.
const pressureDOS=x=>.48+peaks(x-2.1,.5);
const pressureWidth=x=>60*.48/pressureDOS(x);
curve('bandP','バンド幅の圧力依存性',P,'バンド幅 W (meV)',0,5,pressureWidth,'2.1 GPaでバンド幅が最小になり、フェルミ準位の状態密度は最大になる。');
// Retired pressure-area panel for existing notebooks and comparisons only.
curve('fsP','フェルミ面の圧力依存性',P,'断面積 (π/a)²',0,5,x=>.36*pressureDOS(x)**2,'フェルミ面の断面積は状態密度と同じく2.1 GPa付近で最大になる。');
curve('dosP','状態密度の圧力依存性',P,'N(0) (1/eV)',0,5,pressureDOS,'2.1 GPa付近で状態密度が最大になる。');
curve('magP','磁気秩序の圧力依存性',P,'TN (K)',0,5,x=>13*max(0,1-x/2.6)**.65,'圧力とともに磁気転移温度が下がる。');
const optimalPressure=2.65;
curve('tcP','超伝導転移温度の圧力依存性',P,tc,0,5,x=>5*max(0,1-((x-optimalPressure)/1.6)**2),'超伝導のドームが現れた。');
curve('pt','圧力–温度相図',P,T,0,5,x=>specs.magP.fn(x),'圧力をかけると磁気転移温度が下がり、超伝導のドームが現れる。');
curve('tcX','超伝導転移温度の組成依存性','置換量 x',tc,0,1,x=>15*peaks(x-.52,.22),'組成を振ると転移温度が急に増す領域があった。');
curve('ht','磁場－温度相図',H,'転移温度 (K)',0,12,x=>9*sqrt(max(0,1-(x/12)**2)),'相境界をたどると強磁場で曲がっている。');
curve('exchange','相互作用－磁場相図','相互作用比 J₂/J₁',H,0,1,x=>4+8*abs(x-.5),'競合の最も強い点で臨界磁場が下がる。');
curve('texture','磁気構造の模式図','位置 (格子単位)','スピン成分',0,10,x=>sin(2*PI*x/period),'スピン成分が正弦波状に変化する。周期は格子間隔の5倍だ。','texture');
curve('scPhase','超伝導相図',H,tc,0,10,gapTc,'低温に超伝導領域が広がる。');
curve('upperCritical','超伝導相図',T,H,0,50,x=>80*(1-(x/50)**2)/(1+(x/50)**2),'ゼロ磁場の転移温度は50 K。温度を上げると上部臨界磁場が下がる。');
// Invert the same scaled Hc2(T) used for the phase diagram, including
// method and precision corrections. The experiment uses scale 1.
function highTcAtOneTesla(size){
 const phase=specs.upperCritical,h0=size*phase.fn(0);
 return round(phase.b*sqrt((h0-1)/(h0+1)));
}
curve('afsc','超伝導と反強磁性の相図','置換量 x',T,0,1,x=>14*max(0,1-(x/.52)**2),'置換量を増やすと反強磁性が弱まり、超伝導が現れる。二つの相境界が交わる。');
curve('gap3d','超伝導ギャップの三次元構造','kₓ (π/a)','kᵧ (π/a)',0,2*PI,x=>.82*abs(cos(2*x)),'節の方向でギャップが消える。','surface');
curve('topPhase','トポロジカル相図','質量項 m/t','ギャップ (meV)',-1,1,x=>20*abs(x),'m/t が負の側がトポロジカル相、正の側が自明相。境界でギャップが閉じる。');
curve('arc','フェルミアーク','kₓ (π/a)','kᵧ (π/a)',-.55,.55,x=>.36-.88*x*x,'開いた弧の両端を追える。');
curve('index','トポロジカル不変量の変化','質量項 m/t','Z₂ 指数 ν₀',-1,1,x=>x<0?1:0,'負の側はトポロジカル相（ν₀ = 1）、正の側は自明相（ν₀ = 0）。ギャップが閉じる境界では指数を定義できない。');
curve('quadrupole','多極子秩序の模式図','位置 (格子単位)','四極子成分',0,8,x=>cos(PI*x),'隣のサイトで四極子成分の符号が入れ替わる。横長が＋1、縦長が−1に対応する。','texture');
curve('efg','電場勾配の温度依存性',T,'Vzz (10²¹ V/m²)',0,20,x=>1+.3*sqrt(max(0,1-x/9)),'転移に伴って電場勾配の主値が変わった。');

const methods=['手計算','平均場近似','厳密対角化','第一原理計算'];
const fingerprint=d=>[d.output,d.conditions,d.xlabel,d.ylabel,d.kind87].join('|');
const matches=(a,b)=>!!a&&!!b&&a.output&&fingerprint(a)===fingerprint(b);
const round=x=>+x.toFixed(6)+0; // Normalize -0 to match a JSON save round trip.
// Illustrative signatures of discoveries that share axes with an ordinary
// calculation or another phase boundary. Keep the same units for comparisons.
const signatures={
 '磁化の符号反転':{
   output:'current',at:[-5,5],caption:'電流密度 ±5 A/cm² で磁化の符号が反転',
   note:'電流の向きはそのままでも、大きさを増すと磁化がいったんゼロになり、逆を向いた。',
   value:x=>.08*x*(1-(x/5)**2)/(1+(x/6)**2)
 },
 '非相反応答の増幅':{
   output:'angularM',at:[45,225],caption:'45° と 225° のシフトの絶対値に差',
   note:'奇成分に加えて、電流を反転しても符号の変わらない偶成分を含む全応答を見た。45°と225°でシフトの絶対値に差がある。',
   value:(x,y)=>y+.72*currentProjection(x)**2
 },
 '共鳴モードの出現':{
   output:'dynamic',at:[1.875],caption:'約1.9 meV に現れた鋭い共鳴ピーク',
   note:'幅の広い山の低エネルギー側に、鋭いピークがもう一本現れた。超伝導状態での共鳴かもしれない。',
   value:(x,y)=>.6*y+2.6*x*peaks(x-1.875,.25)
 },
 '二つ目の超伝導ドーム':{
   output:'tcP',at:[.6],caption:'約0.6 GPa にも超伝導領域',
   note:'高圧側のドームから離れた低圧側にも、超伝導を示す圧力域が見えてきた。',
   value:(x,y)=>y+1.7*max(0,1-((x-.6)/.3)**2)
 },
 '複数の超伝導相の競合':{
   output:'scPhase',at:[5],caption:'5 T 付近で相境界の傾きが変化',
   note:'転移温度が下がる途中で傾きが変わる。磁場の強さで優勢な超伝導相が入れ替わるようだ。',
   value:gapTc
 },
 '時間反転対称性を破る超伝導':{
   output:'scPhase',at:[0],caption:'ゼロ磁場での対称性の破れは 4.5 K から',
   note:'ゼロ磁場では超伝導に入った後、さらに温度を下げると二つの成分に位相差が生まれた。図はこの低温相の境界だ。',
   value:x=>4.5*max(0,1-(x/6)**2)
 }
};
const signature=(output,name)=>Object.hasOwn(signatures,name)&&signatures[name].output===output?signatures[name]:null;
const edgeCandidate=d=>d.experiment&&d.output==='edge'&&d.ok===false;
const measuredTitles={tc:'超伝導転移温度の置換量依存性',band:'ARPESのバンド分散',sq:'中性子回折の磁気散乱強度',magP:'磁気転移温度の圧力依存性'};
const plotTitle=d=>edgeCandidate(d)?'表面状態の候補':d.experiment&&measuredTitles[d.output]||specs[d.output]?.title||d.title;
// Two curves can share the same axes and settings but describe different
// components of the response. Keep them comparable and label each trace.
function scope(d){
 if(d.output==='angularM'||d.output==='shiftJ')
   return d.output==='angularM'&&(d.discovery||d.specialName||d.recheck)?'全応答':'奇成分';
 if(!d.experiment&&(d.output==='pt'||d.output==='tcP')&&d.conditions?.startsWith('pressSC /'))
   return d.combinedDomes?'両ドーム':d.discovery||d.specialName?'低圧側を含む':'高圧側のドームのみ';
 return '';
}
function captionScope(d){
 const part=scope(d);
 if(!part)return;
 const suffix='［'+part+'］',name=specs[d.output].title;
 if(d.title&&!d.title.includes(suffix))d.title=d.title.replace(name,name+suffix);
 if(!d.experiment){
   if(part==='高圧側のドームのみ')d.observation=d.output==='pt'?
     '加圧で磁気転移温度が下がる。超伝導の境界は高圧側のドームだけを描いた。':'高圧側の超伝導ドームに注目して、転移温度を圧力に対して描いた。';
   else if(part==='奇成分')d.observation=specs[d.output].note;
   else if(part==='全応答')d.observation=signatures['非相反応答の増幅'].note;
 }
}
const edgeNote='分散は見えたが、バルクのバンドと区別できず、表面由来かは未確認。';
// Each branch is part of the same figure. A second branch must never count
// as an extra calculation, paper panel, or selection in the comparison picker.
function grid(a,b,n,fn){
 return Array.from({length:n+1},(_,i)=>{
   const x=a+(b-a)*i/n;
   return [round(x),round(fn(x,i))];
 });
}
function diagram(key,output){
 if(key==='orders'&&output==='sq')return 'diffraction';
 if(key==='orders'&&['mag','chi'].includes(output))return 'magneticResponse';
 if(key==='gap'&&output==='scPhase')return 'competingPhases';
 if(key==='gap'&&['knight','t1'].includes(output))return 'gapNmr';
 if(key==='state'&&output==='dosSC')return 'nodelessDOS';
 if(key==='pressSC'&&output==='tcP')return 'pressureTc';
 if(key==='orders'&&['ground','texture'].includes(output))return output;
 if(output==='heat')return 'specificHeat';
 if(output==='dynamic')return 'neutron';
 if(output==='angularM')return 'currentAngle';
 if(output==='shiftJ')return 'currentSweep';
 if(key==='predict'&&output==='tcP')return 'fixedComposition';
 if(output==='topPhase'||output==='index')return 'transition';
 if(key==='multipole'&&output==='chi')return 'vanVleck';
 if(key==='multipole'&&['multi','order','nqr','cp'].includes(output))return 'quadrupolar';
 if(key==='highTc'&&['knight','t1'].includes(output))return 'nmr50';
 if(key==='pressSC'&&output==='pt')return 'pressurePhase';
 if(output==='gap'||output==='angular')return 'gapMap';
 if(key==='highTc'&&output==='upperCritical')return 'highField';
 if(key==='compound'&&['afsc','tc'].includes(output))return output;
 if(key==='pressSC'&&output==='bandP')return 'width';
 if(key==='pressSC'&&['dosP','fsP'].includes(output))return 'pressure';
 if(key==='topology'&&['band','fs','dos'].includes(output))return 'topology';
 if(key==='photo'&&output==='edc')return 'lattice';
 if(['band','fs','spinFS'].includes(output))return key==='response'?'spinBands':'lattice';
 if(output==='dos')return 'lattice';
}
// Γ–X–M–Γ in units of π/a. Use the same dispersion for the cuts
// and for all zero-energy contours, including the four M-point arcs.
const endK=2+Math.SQRT2;
function latticeBands(p,output,n,size,experiment,scatter){
 const key=p.key,spin=key==='response';
 const [t1,t2]=({predict:[12,14],highTc:[14,13],photo:[12,13],compound:[15,13.5]})[key]||[12,14];
 const scale=size*(p.strainStudy?1.06:1);
 function energy(x,y,i){
   const s=cos(PI*x)+cos(PI*y);
   if(spin){
     const split=4.5*Math.hypot(sin(PI*x),sin(PI*y));
     return 12*scale*(2-s)-14+(i?-split:split);
   }
   // The two X-point saddle energies set the centres of the DOS peaks.
   if(key==='highTc')return (i?-5:6)-(i?t2:t1)*scale*s;
   return i?valence-t2*scale*s:conduction-t1*scale*s;
 }
 // 08-4 follows the electron pocket at the first Γ point of 08-1.
 // Centre a sample on the band minimum without changing the grid size.
 const cutEnergy=key==='photo'?round(energy(0,0,0)*scatter(0)):undefined;
 if(output==='edc'){
   const {a,b,fn}=specs.edc;
   const near=Math.round((cutEnergy-a)*n/(b-a));
   const points=Array.from({length:n+1},(_,i)=>{
     const x=i===near?cutEnergy:round(a+(b-a)*i/n);
     return [x,round(fn(x,cutEnergy)*size*scatter(i))];
   });
   return {points,cutEnergy,observation:photoCut+' では、電子バンドの底に対応するピークがフェルミ準位の約'+abs(cutEnergy).toFixed(2)+' meV下にある。'};
 }
 function root(fn,hi){
   let lo=0;
   const negative=fn(lo)<0;
   for(let k=0;k<38;k++){
     const mid=(lo+hi)/2;
     if((fn(mid)<0)===negative)lo=mid;else hi=mid;
   }
   return (lo+hi)/2;
 }
 if(output==='band'){
   const parts=[[0,1,t=>[t,0]],[1,2,t=>[1,t]],[2,endK,t=>[1-t,1-t]]];
   const cut=i=>parts.flatMap(([a,b,xy],j)=>{
     const fn=t=>energy(...xy(t),i),steps=experiment?12:n/2;
     const ts=Array.from({length:steps+1},(_,k)=>k/steps);
     if(fn(0)*fn(1)<0)ts.push(root(fn,1));
     return ts.sort((u,v)=>u-v).slice(j?1:0).map((t,k)=>[round(a+(b-a)*t),round(fn(t)*scatter(k+j*steps))]);
   });
   if(experiment&&key==='photo'){
     const occupied=i=>cut(i).filter(([,e])=>e<=0);
     return {cutEnergy,points:occupied(0),branches:[occupied(1)],observation:'フェルミ準位以下に二つのバンドの分散が見える。'};
   }
   return {cutEnergy,points:cut(0),branches:[cut(1)],observation:spin?'Γ点から離れるとスピン軌道相互作用でバンドが分裂する。':
     key==='highTc'?'Γ点とM点の周りに異なるフェルミ面ができる。':'X点の鞍点は −8 meV と +17 meV。状態密度の二つの山に対応する。'};
 }
 const contour=(i,corner=false)=>{
   const count=corner?n/4:n;
   return Array.from({length:count+1},(_,j)=>{
     const a=2*PI*(!corner&&j===n?0:j)/n,u=cos(a),v=sin(a);
     const e=r=>corner?energy(1-r*u,1-r*v,i):energy(r*u,r*v,i);
     const r=root(e,1/max(abs(u),abs(v)))*(j%(n/4)?scatter(j):1);
     return [round(corner?1-r*u:r*u),round(corner?1-r*v:r*v)];
   });
 };
 const points=contour(0);
 if(spin)return {points,branches:[contour(1)],observation:'分裂した二つのフェルミ面でスピンの巻き方が逆になる。'};
 const arc=contour(1,true);
 const branches=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b])=>arc.map(([x,y])=>[x*a,y*b]));
 return {points,branches,observation:'Γ点を囲む電子ポケットと、隣のゾーンにつながるM点の正孔ポケットがある。'};
}
const measurementScatter=(experiment,replication)=>i=>experiment?1+.027*sin(i*67.25+(replication?1.6:0)):1;
// Include the model's actual boundaries and extrema even on the sparse
// experimental grid. Keep the measured and calculated curves on the same axes.
function anchoredGrid(a,b,n,anchors,fn){
 const xs=new Set(grid(a,b,n,()=>0).map(([x])=>x));
 for(const x of anchors)if(x>=a&&x<=b)xs.add(round(x));
 return [...xs].sort((x,y)=>x-y).map((x,i)=>[x,round(fn(x,i))]);
}
// Clean single-sheet angular average of E/sqrt(E²-Δ²) for the same
// fourfold gap as 09-1. The variable change removes the moving edge singularity.
function nodelessDOS(n,scale){
 const lo=round(scale*specs.gap.fn(45)),hi=round(scale*specs.gap.fn(0));
 const steps=64;
 function density(x){
   const e=abs(x);
   if(e<=lo)return 0;
   const m=Math.min(1,(e-lo)/(hi-lo));
   let sum=0;
   for(let j=0;j<steps;j++){
     const u=(j+.5)*PI/(2*steps),v=m*sin(u)**2;
     const gap=lo+(hi-lo)*v;
     const jacobian=sqrt(m/(1-v))*cos(u);
     sum+=e*jacobian/sqrt((e-gap)*(e+gap));
   }
   return sum/steps;
 }
 const points=anchoredGrid(-4,4,n,[-hi,-lo-.01,-lo,lo,lo+.01,hi],density);
 return {points,observation:'フェルミ面上の最小ギャップは約'+lo.toFixed(2)+' meV。内側には準粒子の状態がない。'};
}
function shapedPlot(type,p,output,n,size,experiment,ok,config,feature){
 const scatter=measurementScatter(experiment,config.replication);
 if(type==='lattice'||type==='spinBands')return output==='dos'?null:latticeBands(p,output,n,size,experiment,scatter);
 const spec=specs[output];
 if(type==='magneticResponse'&&!experiment){
   // Vary the saturation moment, step width and high-temperature tail.
   // All methods retain the same 6 T crossover and single peak at 9 K.
   const mag=output==='mag',scale=size*(p.strainStudy?1.07:1);
   return {points:anchoredGrid(spec.a,spec.b,n,[mag?6:9],x=>
     scale*(mag?magnetization(x,.6*size):susceptibility(x,8*size)))};
 }
 if(type==='nodelessDOS')return nodelessDOS(n,size*(p.strainStudy?1.07:1));
 if(type==='diffraction'){
   const intens=x=>experiment&&!ok?.15+.92*peaks(x-1,.22):spec.fn(x);
   return {points:anchoredGrid(0,2,n,[orderingQ,2-orderingQ],(x,i)=>size*intens(x)*scatter(i))};
 }
 if(type==='competingPhases'){
   const tcLine=feature?.value||gapTc;
   return {points:anchoredGrid(0,10,n,[1,5],tcLine)};
 }
 if(type==='gapNmr'){
   const fn=experiment&&!ok?(output==='t1'?x=>x:()=>.29):spec.fn;
   return {points:anchoredGrid(spec.a,spec.b,n,[nmrTc],(x,i)=>fn(x)*size*scatter(i)),
     observation:'1 Tでの超伝導転移は'+nmrTc+' K。'+spec.note};
 }
 if(type==='fixedComposition'){
   // Use the same model, method and scale as the ambient-pressure x sweep.
   const ambient=specs.tc.fn(pressureComposition);
   const scale=size*(p.strainStudy?1.07:1);
   const points=anchoredGrid(spec.a,spec.b,n,[optimalPressure],(x,i)=>(ambient+spec.fn(x))*scale*scatter(i));
   return {points,observation:'置換量 x = '+pressureComposition+' の試料で、常圧の転移温度が加圧により大きく上昇した。'};
 }
 if(type==='currentAngle'||type==='currentSweep'){
   const angle=type==='currentAngle';
   // Match opposite directions in pairs, including the simulated angular
   // calibration error. Strain cannot create a false nonreciprocal signal.
   const anchors=angle?[45,135,225,315]:[-1,1];
   return {points:anchoredGrid(spec.a,spec.b,n,anchors,x=>{
     const base=spec.fn(x),response=feature?feature.value(x,base):base;
     const strain=p.strainStudy?1.07+(angle?.045*cos(2*x*PI/180):0):1;
     const noise=angle?scatter(abs(x%180-45)):scatter(abs(x)-1);
     return response*size*strain*noise;
   })};
 }
 if(type==='pressureTc'){
   const anchors=[1.05,optimalPressure,4.25];
   if(feature)anchors.push(.3,.6,.9);
   const points=anchoredGrid(spec.a,spec.b,n,anchors,(x,i)=>{
     const base=spec.fn(x);
     const y=feature?feature.value(x,base):base;
     return y*size*(p.strainStudy?1.07:1)*scatter(i);
   });
   return {points};
 }
 if(type==='gapMap'){
   // Keep the angular samples for quantitative overlays. The same contour
   // recipe as the FS panel attaches each sample to its momentum in the BZ.
   const key=p.key,pressed=key==='pressSC',isotropic=key==='photo';
   const gapMap={key,size,strainStudy:!!p.strainStudy,replication:!!config.replication};
   const amplitude=size*(p.strainStudy?1.07:1)*(key==='highTc'?6:pressed?.5:1);
   const count=experiment&&key==='gap'?24:n;
   const points=grid(0,360,count,(x,i)=>{
     const base=isotropic?1.45:experiment&&!ok?.8:spec.fn(x);
     return amplitude*base*scatter(i%count);
   });
   const observation=isotropic?'フェルミ面を一周してもギャップは一定で、節はない。':
     pressed?'超伝導転移温度が最大になる'+optimalPressure+' GPaで、フェルミ面上のギャップには四回対称の異方性がある。':spec.note;
   return {points,gapMap,observation};
 }
 if(p.strainStudy)size*=1.07;
 if(type==='vanVleck'){
   // Finite low-T limit and zero slope at T=0, smooth across TQ.
   return {points:grid(0,30,n,(x,i)=>(.15+8.4/Math.hypot(12,x))*size*scatter(i)),observation:'9 Kをまたいでも異常は見えず、低温では磁化率がほぼ一定になる。'};
 }
 if(type==='quadrupolar'){
   const y=(x,i)=>spec.fn(x)*size*scatter(i);
   const low=grid(0,9,n/2,y),high=grid(9,spec.b,n/2,y);
   if(output==='order'||output==='nqr'){
     high[0][1]=0;
     if(experiment&&!ok)for(const point of low)point[1]=0;
   }else high.shift();
   return {points:low.concat(high)};
 }
 if(type==='nmr50'){
   const knight=output==='knight',fieldTc=highTcAtOneTesla(size);
   const y=(x,i)=>{
     const u=Math.min(1,x/fieldTc);
     const v=knight?.095+.185*u**1.6:x*(.02+.98*u**2);
     return v*size*scatter(i);
   };
   // Keep a 50 K normal-state reference and the original point count.
   const low=grid(5,fieldTc,n/2,y),high=grid(50,100,n/2-1,(x,i)=>y(x,i+low.length));
   return {points:low.concat(high),fieldTc,
     observation:'1 Tでは約'+fieldTc.toFixed(2)+' Kから'+(knight?'ナイトシフトが下がり始める。':'緩和率が急に下がる。')};
 }
 if(type==='highField'){
   const fieldTc=highTcAtOneTesla(size);
   return {points:anchoredGrid(0,spec.b,n,[fieldTc],(x,i)=>size*spec.fn(x)*scatter(i)),fieldTc};
 }
 if(type==='pressurePhase'){
   // Both boundaries use the same model and sampling as the single curves.
   const boundary=(k,a,b)=>{
     const series=sample(p,k,config,experiment,ok).points;
     if(experiment&&k==='tcP')return series;
     const points=series.filter(([x])=>(a>0?x>a:x>=a)&&x<b);
     if(a>0)points.unshift([round(a),0]);
     return [...points,[round(b),0]];
   };
   return {points:boundary('magP',0,2.6),branches:[boundary('tcP',round(optimalPressure-1.6),round(optimalPressure+1.6))]};
 }
 if(type==='afsc'||type==='tc'){
   const sc=grid(0,1,n,(x,i)=>specs.tc.fn(x)*size*scatter(i));
   return type==='tc'?{points:sc}:{points:grid(0,.52,n,(x,i)=>spec.fn(x)*size*scatter(i)),branches:[sc]};
 }
 if(type==='transition'){
   if(output==='index')return {points:[[-1,1],[0,1]],branches:[[[0,0],[1,0]]]};
   return {points:grid(-1,1,n,x=>size*spec.fn(x))};
 }
 if(type==='pressure'||type==='width'){
   const f=x=>spec.fn(x)*(output==='bandP'?1/size:output==='fsP'?size**2:size);
   return {points:[...grid(0,2.1,n/2,f),...grid(2.1,5,n/2,f).slice(1)]};
 }
 if(type==='ground'){
   const branch=fn=>grid(0,1,n,(x,i)=>fn(x)*size*scatter(i));
   return {points:branch(specs.ground.fn),branches:[branch(x=>-x)]};
 }
 if(type==='texture')return {points:grid(0,10,120,specs.texture.fn)};
 if(type==='specificHeat'){
   // Linear up to 3 K, then join smoothly to the superconducting side
   // of the jump at 8 K. Sample both limits at Tc.
   const below=grid(0,zeroTc,n/2,(x,i)=>size*(i===n/2?2.1:spec.fn(x))*scatter(i));
   const above=grid(zeroTc,16,n/2,(x,i)=>size*spec.fn(x)*scatter(n/2+i));
   return {points:[...below,...above],observation:zeroTc+' Kで電子比熱が跳ぶ。超伝導転移に伴う変化だ。'};
 }
 if(type!=='topology'||output==='dos')return null;
 // An illustrative inverted pair with an avoided crossing near the
 // Berry-curvature extrema. The surface cone connects the two bulk edges.
 const mid=(conduction+valence)/2,half=(conduction-valence)/2;
 const q0=inversion*size*(experiment&&!ok?1.45:1);
 const velocity=half/q0,kF=round(mid/velocity);
 const value=kF.toFixed(3)+' π/a';
 if(output==='fs'){
   // The k_y=0 cut of this sixfold contour is exactly the E=0 cut of 03-1.
   const points=Array.from({length:n+1},(_,i)=>{
     const a=i===n?0:2*PI*i/n,r=kF*(1+.085*(1-cos(6*a)))*(i%(n/2)?scatter(i):1);
     return [round(r*cos(a)),round(r*sin(a))];
   });
   return {points,kF,observation:'Γ点を囲む六回対称のフェルミ面。kᵧ = 0 での交点は kₓ = ±'+value+'。'};
 }
 const bulk=sign=>{
   const energy=(k,i)=>{
     const m=(17+21*k*k)*(k*k-q0*q0)/(k*k+q0*q0);
     return (mid+sign*Math.hypot(half,m))*scatter(i);
   };
   // Include both band extrema explicitly, even at standard precision.
   return [...grid(-1,-q0,n/4,energy).slice(0,-1),...grid(-q0,q0,n/2,energy),
     ...grid(q0,1,n/4,energy).slice(1)];
 };
 const surface=sign=>{
   const y=(k,i)=>(mid+sign*velocity*k)*scatter(i);
   if(experiment)return grid(-sign*q0,-sign*kF,n/4,(k,i)=>i===n/4?0:y(k,i));
   return [[-q0,y(-q0)],[-kF,sign===1?0:2*mid],[0,mid],[kF,sign===1?2*mid:0],[q0,y(q0)]]
     .map(([x,v])=>[round(x),round(v)]);
 };
 // The simulated photoemission experiment samples occupied states only.
 const branches=experiment?[surface(1),surface(-1)]:[bulk(1),surface(1),surface(-1)];
 return {points:bulk(-1),branches,kF,observation:experiment?'フェルミ準位での交点は kₓ = ±'+value+'。':
   '状態密度の二つの山に対応するバンド端の間で、表面バンドが交差する。フェルミ準位を横切るのは kₓ = ±'+value+'。'};
}
// The request verdict concerns the primary prediction. The other laboratory
// can still observe a transition or a smooth susceptibility in the same sample.
function supportingResult(d){
 if(!d?.experiment||d.ok!==false||d.recheck)return '';
 if(d.conditions?.startsWith('orders /')){
   if(d.output==='spin')return '回折ピークの波数は予想と違う。でも、'+spinCut+'にそろえると励起の山はどちらも3 meV付近だね。強度の規格化も確かめよう。';
   if(d.output==='chi')return '磁化率の山は同じ温度にある。高さは違うね。磁気構造の周期は回折の結果と照らし合わせよう。';
   if(d.output==='mag')return '磁化の段差が現れる磁場は近いけど、磁化の大きさには差がある。回折で見えた周期も考えよう。';
 }
 if(d.conditions?.startsWith('gap /')&&d.output==='heat')
   return 'ゼロ磁場の比熱は8 Kで跳んだ。ギャップに節があるかは比熱の跳びだけでは決められない。';
 if(!d.conditions?.startsWith('multipole /'))return '';
 if(d.output==='chi')return '9 Kをまたいでも磁化率は滑らかだ。NQRの分裂が見えなかった理由を考えよう。';
 if(d.output==='cp')return '比熱には9 Kで山がある。NQRの分裂は見えず、秩序の種類までは決まらなかった。';
 return '';
}
// An undetected transition has a temperature bound. An unresolved
// doublet has no numerical splitting. Keep every sampled x in both cases.
// The first pressure survey stops at 2 K. The follow-up uses a ³He
// cryostat. Apply the same limits to the Tc curve and both phase boundaries.
const floors={predict:.4,compound:.4,pressSC:2};
const minimumProbeT=output=>({heat:.4,cp:.4,nqr:.4,order:.4,chi:1.8,t1:.5,knight:.2})[output]??.1;
const minimumT=floors.predict;
function markLimits(d){
 if(!d.experiment)return d;
 // Keep zero-temperature theory intact. Drop unattainable readings from
 // legacy experiments as well as from freshly generated data.
 if(d.xlabel===T){
   const floor=minimumProbeT(d.output);
   if(d.points.some(([x])=>x<floor))d.points=d.points.filter(([x])=>x>=floor);
 }
 if(d.measurementLimit)return d;
 const key=d.conditions?.split(' / ')[0];
 if(!d.recheck&&d.ok===false&&d.output==='tc'&&key==='predict'){
   d.measurementLimit='upper';
   d.points=d.points.map(([x])=>[x,minimumT]);
   d.observation='0.4 Kまで冷やしたが、測定範囲で転移は見えなかった。それより低温での転移は否定できない。';
 }else if(!d.recheck&&d.ok===false&&d.output==='nqr'&&key==='multipole'){
   d.measurementLimit='unresolved';
   d.points=d.points.map(([x])=>[x,null]);
   d.observation='共鳴線は一本に見えた。分裂が小さくて見分けられなかった可能性もある。';
 }else if((d.output==='tc'&&['predict','compound'].includes(key))||
          (key==='pressSC'&&['tcP','pt'].includes(d.output))){
   // A confirmed dome need not be visible at every composition or pressure.
   // Preserve x and distinguish an upper limit from a measured temperature.
   d.minimumT=d.recheck?minimumT:floors[key];
   for(const series of [d.points,...(d.branches||[])])
     for(const point of series)if(point[1]<d.minimumT)point[1]=null;
 }
 return d;
}
function sample(p,output,config={},experiment=false,ok=true){
 const spec=specs[output],{kind,a,b}=spec;
 const discovery=config.discovery||config.specialName||config.recheck;
 // A follow-up measures the indicated feature at finer resolution.
 // A null result still contains the ordinary background of that observable.
 const feature=signature(output,experiment?(ok&&config.recheck):discovery);
 const isPolar=['polar','spin','surface'].includes(kind);
 const n=kind==='texture'?b:experiment?(config.recheck?80:20):config.fine?96:48;
 const method=config.method??1,model=config.model||0;
 const size=(experiment?1:1+[.037,-.023,.013,.006][method]*(config.fine?.5:1)+.024*model+.1*(config.parameter||0));
 const diagramType=diagram(p.key,output);
 const shape=diagramType&&shapedPlot(diagramType,p,output,n,size,experiment,ok,config,feature);
 const points=shape?.points||[];
 if(!shape)for(let i=0;i<=n;i++){
  const x=a+(b-a)*i/n;
  let y=spec.fn(x);
  if(feature)y=feature.value(x,y);
  // Positive energy transfer at 2 K. Use the finite limit at zero energy.
  if(output==='dynamic')y=x?y/(-Math.expm1(-x/.172)):.172*(feature?.6:1)*peaks(3,1.1);
  // The doctoral continuation uses a second, strained sample. Apply the
  // same simulated shift to the partner's measurements and the calculation.
  if(p.strainStudy){
    if(output==='band'||output==='bandP')y+=3.2;
    else if(isPolar)y*=1+.07*cos(2*x);
    else y*=1.07+.045*cos(2*PI*(x-a)/(b-a));
  }
  // A method-dependent scale preserves extrema, unlike a modulation in x.
  if(kind!=='texture'&&output!=='index')y*=size;
  if(experiment){
   if(!ok&&!config.recheck)y=output==='tc'?0:output==='t1'?x:output==='order'?0:output==='band'?y+18:output==='sq'?.15+.92*peaks(x-1,.22):y*.55;
   y*=1+.027*sin(i*67.25+(config.replication?1.6:0));
  }
  points.push(isPolar?[round(y*cos(x)),round(y*sin(x))]:[round(x),round(y)]);
 }
 const label=experiment?(config.recheck?'追加測定・'+(ok?'確認':'未確認'):config.replication?'追試・別試料':'実験値'):methods[method]+'・'+(config.fine?'高精度':'標準')+(model?'・拡張模型':'')+(config.parameter?'・結合1.1倍':'');
 const strain=p.strainStudy?'　面内ひずみ0.3％':'';
 const legend=(feature?discovery+' ／ '+label:label)+strain;
 const setting=output==='spin'?spinSetting:output==='edc'&&p.key==='photo'?photoCut:diagramType==='fixedComposition'?'x = '+pressureComposition:
   diagramType==='currentAngle'?'|J| = 1 A/cm²':diagramType==='currentSweep'?'正方向 45°':'';
 const conditions=p.key+' / '+(setting||(p.key==='pressSC'&&output==='gap'?optimalPressure+' GPa':p.key==='gap'&&output==='heat'?'0 T':output==='knight'||output==='t1'?'1 T':output==='band'?(p.key==='topology'?'X–Γ–X':'Γ–X–M–Γ'):output==='sq'||output==='dynamic'?'2 K':'基準条件'))+strain;
 const series={output,experiment,ok,conditions,recheck:config.recheck};
 const observation=edgeCandidate(series)?edgeNote:experiment&&!ok?supportingResult(series)||'予言した特徴は観測できなかった。':feature?feature.note:
   shape?.observation||(output==='dos'?'−8 meV と +17 meV 付近に状態密度の山がある。':spec.note);
 const row=markLimits({theory:true,mode:'calc',output,conditions,kind87:kind,points,xlabel:spec.x,ylabel:spec.y,observation,
  ...(shape?.fieldTc?{fieldTc:shape.fieldTc}:{}),
  ...(shape?.cutEnergy!=null?{cutEnergy:shape.cutEnergy}:{}),
  ...(diagramType?{diagram:diagramType}:{}),...(shape?.gapMap?{gapMap:shape.gapMap}:{}),...(shape?.branches?{branches:shape.branches}:{}),...(shape?.kF?{kF:shape.kF}:{}),
  title:(feature?discovery+'　':'')+plotTitle(series)+'（'+label+strain+'）',label:legend,experiment,ok,...config,...(p.strainStudy?{strainStudy:true}:{}),...(feature?{signature88:true}:{})});
 captionScope(row);
 return row;
}
// Scope selects how many quantities to compute. A curve has the same
// physical meaning at either scope. Keep the job settings and its history.
const compactLegend=text=>text.replace(/・(?:限定|網羅的?)(?=$|）|　面内ひずみ| ／ )|（(?:限定|網羅的?)）/g,'');
function restoreCaptions(m){
 if(m.theory?.captions139)return;
 // The slide lead, manuscript, and selection menus can reference the
 // same title. Rewrite only captions copied from a generated figure.
 const titles=new Map([
   ['特徴的な表面状態',topics.topology.discoveries[0][0]],
   ['対形成を強める磁気揺らぎ',topics.highTc.discoveries[0][0]]
 ]);
 for(const p of m.projects)if(p.kind==='theory'){
   for(const f of [...p.data,...p.figs]){
     if(f.label)f.label=compactLegend(f.label);
     if(!f.title)continue;
     const title=compactLegend(f.title);
     if(title!==f.title)titles.set(f.title,title);
   }
   for(const o of p.overlays||[])if(o.detail)o.detail=compactLegend(o.detail);
 }
 if(titles.size){
   const seen=new WeakSet();
   function sync(obj){
     if(!obj||typeof obj!=='object'||seen.has(obj))return;
     seen.add(obj);
     for(const key of Object.keys(obj)){
       if(key==='points'||key==='branches'||key==='fitPoints')continue;
       const v=obj[key];
       if(typeof v==='string'){
         if(titles.has(v))obj[key]=titles.get(v);
         else if(/限定|網羅|特徴的な表面状態|対形成を強める磁気揺らぎ/.test(v)){
           for(const [old,title] of titles)if(v.includes(old))obj[key]=obj[key].replaceAll(old,title);
         }
       }else if(typeof v==='object')sync(v);
     }
   }
   sync(m);
 }
 if(m.theory)m.theory.compactCaptions=m.theory.captions139=true;
}
// Upgrade just the original simulated curves, never skill/level, order,
// manuscript snapshots or the random stream used by the next turn.
function restoreDiscoveries(m){
 const priorRules=!m.theory?.captions139;
 restoreCaptions(m);
 for(const p of m.projects){
   if(p.kind!=='theory')continue;
   // Keep all indices, including retired panels used in old comparisons.
   // Only refresh the generated plot in the active research notebook.
   for(const d of [...p.data,...p.figs,...(p.experiments||[])]){
     if((d.output==='excitation'&&d.observation==='ギャップ端の近くに鋭い励起が現れる。')||
        (d.output==='quadrupole'&&d.observation==='隣のサイトで長軸が入れ替わる。'))d.observation=specs[d.output].note;
     if(p.key==='orders'&&d.output==='spin'&&d.conditions?.startsWith('orders / 基準条件')){
       d.conditions=d.conditions.replace('基準条件',spinSetting);
       d.observation=supportingResult(d)||specs.spin.note;
     }
     const type=diagram(p.key,d.output);
     if(!d.theory||!type||type==='magneticResponse'&&d.experiment)continue;
     captionScope(d);
     const missingFieldTc=(type==='nmr50'||type==='highField')&&d.fieldTc==null;
     const missingCut=p.key==='photo'&&['band','edc'].includes(d.output)&&d.cutEnergy==null;
     if(d.diagram===type&&!missingFieldTc&&!missingCut&&!(priorRules&&(
        type==='pressurePhase'||(p.key==='gap'&&d.output==='heat')||supportingResult(d))))continue;
     const {method,model,parameter,fine,wide,replication,discovery,specialName,recheck}=d;
     const fresh=sample({...p,strainStudy:!!d.strainStudy},d.output,{method,model,parameter,fine,wide,replication,discovery,specialName,recheck},!!d.experiment,d.ok!==false);
     if(['dynamic','angularM'].includes(d.output)&&d.title)d.title=d.title.replace(/動的スピン感受率|電流応答の角度依存性/,specs[d.output].title);
     if(d.output==='bandP'&&d.title)d.title=d.title.replace('バンド構造の圧力依存性','バンド幅の圧力依存性');
     if(fresh.gapMap&&d.title)d.title=d.title.replace(/超伝導ギャップ(?:構造|の角度依存性)/,gapTitle);
     for(const k of ['diagram','gapMap','points','branches','kF','fieldTc','cutEnergy','observation','conditions','xlabel','ylabel']){
       if(fresh[k]!==undefined&&!(k==='points'&&d.output==='dos'))d[k]=fresh[k];
     }
     captionScope(d);
   }
   for(const d of p.experiments||[]){
     // Former phase diagrams clipped off the pressures outside the dome.
     if(d.diagram==='pressurePhase'&&!d.minimumT){
       const tc=p.experiments.find(e=>e.output==='tcP'&&!e.recheck&&e.w===d.w&&!!e.strainStudy===!!d.strainStudy);
       if(tc)d.branches=[tc.points.map(point=>[...point])];
     }
     markLimits(d);
   }
   for(const d of p.data){
     if(d.signature88||!signature(d.output,d.discovery))continue;
     const {points,title,label,observation}=sample(p,d.output,{discovery:d.discovery,method:d.method,model:d.model,parameter:d.parameter,fine:d.fine,wide:d.wide});
     const plot={points,title,label,observation,signature88:true};
     Object.assign(d,plot);
     for(const f of p.figs)if(p.data[f.data]===d&&f.output===d.output)Object.assign(f,plot);
   }
 }
}
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
// The contour for each pocket contains (kx, ky, |Δ|). For pockets crossing
// the zone edge the local angle is measured about M, with fourfold symmetry.
function gapContours(d){
 const model=d.gapMap,n=d.points.length-1;
 if(['highTc','photo','compound'].includes(model.key)){
   const scatter=measurementScatter(d.experiment,model.replication);
   const fs=latticeBands(model,'fs',n,model.size,d.experiment,scatter);
   return [fs.points,...fs.branches].map(ring=>ring.map(([x,y],i)=>[x,y,d.points[i][1]]));
 }
 // Without a separate band calculation use one model pocket around Γ.
 const warp={gap:0,state:-.12,pressSC:.065}[model.key]||0;
 return [d.points.map(([angle,value],i)=>{
   const a=i===n?0:angle*PI/180,r=.68*(1+warp*cos(4*a));
   return [round(r*cos(a)),round(r*sin(a)),value];
 })];
}
const gapPalette=['#302878','#235bb9','#1088b0','#20b7a3','#a5d994','#f5d959','#f79c3c','#e45925','#ab1939'];
function gapColor(x){
 const u=Math.min(1,max(0,x))*(gapPalette.length-1),i=Math.min(gapPalette.length-2,Math.floor(u));
 const channel=(j,k)=>parseInt(gapPalette[j].slice(k,k+2),16);
 return '#'+[1,3,5].map(k=>Math.round(channel(i,k)*(1-u+i)+channel(i+1,k)*(u-i)).toString(16).padStart(2,'0')).join('');
}
function gapCeiling(rows){
 const peak=max(...rows.flatMap(d=>d.points.map(p=>p[1])));
 const target=({highTc:12,pressSC:1,gap:1.6,photo:1.6})[rows[0].gapMap.key]||2;
 return peak<=target?target:Math.ceil(peak*2)/2;
}
function gapPlot(d,thumbnail,limit){
 const rings=gapContours(d),key=d.gapMap.key;
 const X=x=>+(163+103*x).toFixed(2),Y=y=>+(119-103*y).toFixed(2);
 const text=(x,y,s,align='middle',weight=400)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" font-size="14" font-weight="'+weight+'" fill="#163950">'+esc(s)+'</text>';
 const dot=(x,y,c)=>'<circle cx="'+x+'" cy="'+y+'" r="4.4" fill="'+c+'" stroke="#172d44" stroke-width="1.3"/>';
 const pos=([x,y])=>X(x)+' '+Y(y);
 const vals=d.points.map(p=>p[1]),lo=Math.min(...vals),hi=max(...vals);
 const range=lo===hi?hi.toFixed(2):lo.toFixed(2)+'～'+hi.toFixed(2);
 const desc='フェルミ面上の色は超伝導ギャップの大きさ。'+range+' meV。'+(!lo?'白丸は節。':'');
 let body='<rect width="390" height="275" fill="white"/><rect x="60" y="16" width="206" height="206" fill="#f8fbfd"/>'+
   '<path d="M60 119h206 M163 16v206" stroke="#b9cbd6" fill="none"/>';
 for(const v of [-1,-.5,0,.5,1]){
   body+=text(X(v),240,v)+text(52,Y(v)+5,v,'end')+
     '<path d="M'+X(v)+' 222v-5 M60 '+Y(v)+'h5" stroke="#435b6b"/>';
 }
 body+=text(163,263,'kₓ (π/a)')+'<g transform="translate(16 119) rotate(-90)">'+text(0,0,'kᵧ (π/a)')+'</g>';
 for(const ring of rings){
   body+='<path d="M'+ring.map(pos).join(' L')+'" fill="none" stroke="#29445c" stroke-width="'+(d.experiment?1.7:9)+'" stroke-linejoin="round"/>';
   if(d.experiment){
     for(const [x,y,v] of ring.slice(0,ring===rings[0]?-1:undefined))body+=dot(X(x),Y(y),gapColor(v/limit));
     continue;
   }
   for(let i=1;i<ring.length;i++){
     const a=ring[i-1],b=ring[i],color=gapColor((a[2]+b[2])/(2*limit));
     body+='<path d="M'+pos(a)+' L'+pos(b)+'" stroke="'+color+'" stroke-width="7.5" stroke-linecap="round"/>';
   }
   for(const [x,y,v] of ring)if(v===0)body+=dot(X(x),Y(y),'white');
 }
 // Trim the round caps on M-centred pockets at the zone boundary.
 body+='<path d="M54 16H60V222H54Z M266 16H272V222H266Z M60 10H266V16H60Z M60 222H266V228H60Z" fill="white"/>'+
   '<rect x="60" y="16" width="206" height="206" stroke="#203747" stroke-width="1.55" fill="none"/>'+
   text(163,112,'Γ','middle',700)+text(253,112,'X','middle',700)+text(253,34,'M','middle',700);
 body+=text(327,27,'|Δ(k)|','middle',700)+text(327,44,'(meV)');
 for(let i=0;i<64;i++)body+='<rect x="300" y="'+(55+i*2.25)+'" width="17" height="2.5" fill="'+gapColor(1-i/63)+'"/>';
 body+='<rect x="300" y="55" width="17" height="144" fill="none" stroke="#324e61"/>';
 for(let i=0;i<=4;i++)body+=text(324,204-36*i,round(limit*i/4),'start');
 if(!lo)body+=dot(309,219,'white')+text(322,224,'節','start');
 if(key==='pressSC')body+=text(328,224,optimalPressure+' GPa');
 const svg='<svg class="th-plot th-gap-map" viewBox="0 0 390 275" role="img" aria-label="'+gapTitle+'"><desc>'+desc+'</desc>'+body+'</svg>';
 if(thumbnail)return svg;
 return '<div class="th-chart">'+svg+'<div><span>フェルミ面上の |Δ(k)|　'+range+' meV</span><span>'+esc(d.label||d.title)+'</span></div></div>';
}
// One supplementary check of an unconfirmed prediction. These are working
// plots in the notebook, not extra basic data, discoveries or experiments.
// Lines are calculations/limits. Dots are the partner's archived measurements.
function diagnostic(calc,exp,lens,figure){
 if(!calc?.points?.length||!exp?.points?.length||exp.ok!==false||![0,1,2].includes(lens))return;
 const raw=calc.points,obs=exp.points;
 const row=(label,points,experiment=false)=>({label,points,experiment});
 const measured=(label,points=obs)=>row(label,points,true);
 const plot=(title,xlabel,ylabel,result,...rows)=>({title,result,rows:rows.map(r=>({title,xlabel,ylabel,...r}))});
 const transform=(points,f)=>points.map(([x,y])=>[x,round(f(y,x))]);
 const high=points=>max(...points.map(a=>a[1]));
 const limit=(label,a,b,y)=>row(label,[[a,y],[b,y]]);
 switch(exp.output){
 case 'sq':{
   // Test the competing five-site and two-site periods at the same 2 K.
   const original=row('計算・5格子周期',raw),experiment=measured('回折・2 K');
   if(lens===0){
     const w=Math.hypot(.12,.11);
     return plot('回折ピークの分解能',q,'強度（任意単位）','分解能を入れても二つの山は分かれます。中央の回折ピークは幅だけでは説明できません。',
       original,row('装置の分解能を含む',grid(0,2,96,x=>.12+.12/w*(peaks(x-orderingQ,w)+peaks(x-2+orderingQ,w)))),experiment);
   }
   if(lens===1)return plot('交換相互作用と回折ピーク',q,'強度（任意単位）','相互作用比を変えて2格子周期を選ぶと、回折ピークの波数を説明できます。強度の検証は残ります。',
     original,row('次近接相互作用を変更・2格子周期',grid(0,2,96,x=>.12+peaks(x-1,.14))),experiment);
   return plot('組成の異なる結晶の回折',q,'強度（任意単位）','組成の違う結晶でも、2 Kのピークは同じ波数に出ました。強度には差が残ります。',
     experiment,measured('別組成・2 K',transform(obs,y=>.78*y)));
 }
 case 't1':{
   if(lens===0){
     const t=raw[0][0],r=raw[0][1],observed=obs[0][1];
     const recovery=(rate,n)=>grid(-1,3.5,n,x=>1-Math.exp(-rate*10**x)).map(([x,y])=>[round(10**x),y]);
     const data=plot(t+' Kの磁化回復','待ち時間 (s)','回復率','長い待ち時間まで追うと、計算より早く磁化が戻ります。遅い回復を見逃しただけとは考えにくいです。',
       row('予測した緩和率から計算',recovery(r,72)),measured('回復曲線・1 T',recovery(observed,18)));
     for(const d of data.rows)d.kind87='log';
     return data;
   }
   const below=([x])=>x<=nmrTc;
   if(lens===1){
     const low=raw.filter(below);
     const data=plot('ギャップの節と低温の緩和率',T,'1/T₁ (s⁻¹)','線状の節を点状に替えると、緩和率はさらに急に下がります。実測の緩やかな低下は残ります。',
       row('線状の節・T³',low),row('点状の節・T⁵',transform(low,(y,x)=>y*(x/nmrTc)**2)),measured('実験値・1 T',obs.filter(below)));
     for(const d of data.rows)d.kind87='log';
     return data;
   }
   const residual=obs.filter(below).map(([x,y])=>[x,round(y/x)]);
   return plot('残留抵抗と低温の緩和',T,'1/T₁T (s⁻¹ K⁻¹)','残留抵抗が小さい試料では、低温に残る緩和が弱まりました。不純物散乱の寄与を疑う手がかりです。',
     measured('初めの結晶・1 T',residual),measured('残留抵抗の小さい結晶・1 T',transform(residual,(y,x)=>y*(.23+.77*(x/nmrTc)**2))));
 }
 case 'knight':{
   if(lens===0){
     const change=points=>transform(points,y=>y-points.at(-1)[1]);
     return plot('シフトの変化と中心位置の誤差',T,'ΔK（％）','予測したシフトの低下は、線の中心位置の誤差よりも大きく、測定精度だけでは差が埋まりません。',
       row('計算・16 K基準',change(raw)),limit('中心位置の誤差の下端',.2,16,-.02),measured('測定・16 K基準',change(obs)));
   }
   if(lens===1)return plot('軌道成分を引いたシフト',T,'K（スピン成分、％）','一定の軌道成分を引いても低温の傾きは変わらず、予測したスピン成分の低下は見えません。',
     row('計算・軌道成分 0.10％',transform(raw,y=>y-.1)),measured('測定・同じ成分を差し引く',transform(obs,y=>y-.1)));
   const tcScale=obs.map(([x,y])=>[round(x/nmrTc),y]);
   return plot('転移温度を基準にしたシフト','温度 T/Tc','K（％）','磁場の向きをそろえ、各試料の転移温度で比べました。どちらも低温でほぼ一定です。',
     measured('初めの結晶・1 T',tcScale),measured('別の結晶・1 T',transform(tcScale,y=>y+.018)));
 }
 case 'band':
 case 'edge':
 case 'fs':{
   const fs=exp.output==='fs',axis='フェルミ波数 (π/a)';
   const k=calc.kF,r=exp.kF;
   if(!(r>0&&k>0)){
     // Older notebooks can contain only the surface candidate.
     const adjusted=lens===0?transform(raw,y=>y+4):lens===1?transform(raw,y=>y+9):transform(obs,y=>y+2);
     return plot('表面状態の候補を見直す',K,E,[
       'エネルギー分解能の範囲だけ動かしても、分散のずれが残ります。表面由来とは断定できません。',
       '化学ポテンシャルをずらすと交点が動きました。表面由来かはまだ分かりません。',
       '別のへき開面でも似た分散が見えますが、表面とバルクは区別できません。'][lens],
       row('当初の予測',raw),row(['分解能の上端','化学ポテンシャルを変更','別のへき開面'][lens],adjusted,lens===2),measured('測定した分散'));
   }
   if(!fs&&lens===0){
     const bulk=[...obs].sort((a,b)=>a[0]-b[0]),resolution=4,clear=[],unresolved=[];
     for(const [x,y] of exp.branches?.at(-1)||[]){
       // Interpolate only between neighbouring bulk samples, never extrapolate.
       const hi=bulk.findIndex(([k])=>k>=x);
       if(hi<0||hi===0&&bulk[hi][0]!==x)continue;
       const [k,e]=bulk[hi],[u,v]=bulk[hi-1]||bulk[hi];
       const energy=k===x?e:v+(e-v)*(x-u)/(k-u);
       const diff=abs(energy-y);
       if(diff<resolution)unresolved.push([x]); // Categorical marker. No measured splitting.
       else clear.push([x,round(diff)]);
     }
     const xs=[...clear,...unresolved].map(([x])=>x);
     if(!xs.length)return;
     const result='同じ波数のバルクの測定点がないところは、両隣の点から線形補間しました。'+
       (unresolved.length?'間隔が分解能の4 meV未満なら二つのピークを区別できません。':'')+
       (clear.length?'分離できる点でも表面由来かの確認は残ります。':'');
     return plot('バルクと表面の候補の間隔',K,'エネルギー差 (meV)',result,
       ...(clear.length?[measured('同じ波数での間隔（バルクを線形補間）',clear)]:[]),
       limit('エネルギー分解能',Math.min(...xs),max(...xs),resolution),
       ...(unresolved.length?[{...measured('4 meV 未満',unresolved),measurementLimit:'unresolved'}]:[]));
   }
   if(fs&&lens===0)return plot('フェルミ波数の誤差','フェルミ面上の角度 (°)',axis,'輪郭の幅を考慮しても、実験のフェルミ面の方が大きいです。分解能以外の要因が残ります。',
     row('計算',raw.map(([x,y],i)=>[round(i*360/(raw.length-1)),round(Math.hypot(x,y))])),
     measured('測定',obs.map(([x,y],i)=>[round(i*360/(obs.length-1)),round(Math.hypot(x,y))])),
     row('測定値から波数分解能を引いた下端',obs.map(([x,y],i)=>[round(i*360/(obs.length-1)),round(Math.hypot(x,y)-.012)])));
   if(lens===1){
     const mid=(conduction+valence)/2;
     if(!fs)return plot('化学ポテンシャルと交点','化学ポテンシャルの変化 (meV)',axis,
       '化学ポテンシャルを下げると交点が外に動き、フェルミ面も広がります。大きさだけでは起源は決まりません。',
       row('表面バンドの模型',grid(-4,2,30,x=>k*(1-x/mid))),limit('実測した交点の絶対値',-4,2,r));
     return plot('フェルミ面積と分散の交点','正孔数の比',axis,'正孔数を増やすと面積も交点の位置も変わります。実測の交点に合わせるには、元の計算より大きな面積が必要です。',
       row('面積に比例する正孔数を仮定',grid(.5,3,32,x=>k*sqrt(x))),limit('実験から得たフェルミ波数',.5,3,r));
   }
   if(fs)return plot('組成とフェルミ面の輪郭','フェルミ面上の角度 (°)',axis,'光子エネルギーをそろえて比べると、組成によって輪郭が少し変わりました。計算との差は残ります。',
     ...[1,.91].map((scale,j)=>measured(j?'組成の違う結晶':'初めの結晶',obs.map(([x,y],i)=>[round(i*360/(obs.length-1)),round(scale*Math.hypot(x,y))]))));
   const near=exp.branches?.at(-1)||obs;
   return plot('同じ波数でへき開面を比較',K,E,'へき開面でピークが少し動きます。表面付近の状態に敏感ですが、これだけで表面バンドとは決められません。',
     measured('初めのへき開面',near),measured('別のへき開面',transform(near,y=>y-1.5)));
 }
 case 'nqr':{
   const split=high(raw),x='中心からのずれ (kHz)',y='強度（規格化）';
   const lines=(width,delta=0,n=96)=>{
     const shape=u=>Math.exp(-4*Math.LN2*(u/width)**2);
     const points=grid(-150,150,n,f=>shape(f-delta/2)+shape(f+delta/2));
     const norm=high(points);
     return transform(points,v=>v/norm);
   };
   const source=(figure?'図'+figure+'の':'')+methods[calc.method??1];
   if(lens===0)return plot('予想した分裂と転移直上の線幅',x,y,source+'では分裂幅を約'+Math.round(split)+' kHzと予想しました。転移直上の線幅（100 kHz）で重ねると山は一つで、分裂を否定できません。',
     measured('転移直上の線・半値全幅 100 kHz',lines(100,0,30)),row('同じ線幅で低温の二本を重ねた予測',lines(100,split)));
   if(lens===1)return plot('電場勾配との結合を見直す',T,'周波数のずれ (kHz)','結合を弱めるとサイト間の差は小さくなります。二本を見分けられなくても秩序は残り得ます。',
     ...[1,-1].flatMap(sign=>[1,1/3].map(g=>row((sign>0?'サイトA':'サイトB')+(g===1?'・元の結合':'・結合を1/3に変更'),transform(raw,y=>sign*y*g/2)))));
   return plot('同じ温度で結晶の線幅を比較',x,y,'ひずみの小さい結晶で線幅が狭まりました。どちらも一本に見えるので、分裂の有無は決められません。',
     measured('初めの結晶・2 K',lines(110,0,30)),measured('ひずみの小さい結晶・2 K',lines(76,0,30)));
 }
 case 'tc':{
   // The theory grid is denser than the list of synthesized compounds.
   const peak=raw.reduce((a,b)=>a[1]>b[1]?a:b)[0];
   const candidate=obs.reduce((a,b)=>abs(a[0]-peak)<=abs(b[0]-peak)?a:b)[0];
   if(lens===0)return plot('超伝導を探した温度範囲','置換量 x','温度 (K)','予想した転移温度の高い組成では十分低温まで測れていました。測定下限より低い転移は否定できません。',
     row('予測した転移温度',raw),measured('試料の最低到達温度',transform(obs,()=>minimumT)));
   if(lens===1)return plot('結晶構造と対形成の強さ','置換量 x',T,'実際の結晶構造で対形成が弱まり、予測温度は下がります。転移が見えない理由はまだ残ります。',
     row('元の結晶構造',raw),row('実測構造で再計算',transform(raw,(y,x)=>y*(.28+.12*x))),limit('測定下限',0,1,minimumT));
   const resistance=r=>grid(minimumT,10,24,x=>r+(1-r)*(x/10)**2);
   return plot('合成ロットを変えた抵抗測定',T,'R(T) / R(10 K)','同じ相と組成の別ロットでも抵抗は残りました。試料を替えても、測定範囲では転移を確認できません。',
     measured('初めのロット・x = '+candidate.toFixed(2),resistance(.82)),measured('別ロット・x = '+candidate.toFixed(2),resistance(.68)));
 }
 }
}
function chart(list,thumbnail=false,sharedScale){
 const rows=list.filter(d=>d?.points?.length);
 if(!rows.length)return '';
 // Handed-over samples share axes only. Never draw a companion sample
 // as an additional series or include it in the legend and evidence.
 const domain=sharedScale?.every(d=>d?.points?.length)?sharedScale:rows;
 const mapped=rows.every(d=>d.gapMap);
 if(mapped&&rows.length===1)return gapPlot(rows[0],thumbnail,gapCeiling(domain));
 const a=rows[0],xy=domain.flatMap(d=>[d.points,...(d.branches||[])].flat()),log=a.kind87==='log',polar=['polar','spin','surface'].includes(a.kind87);
 const topo=a.diagram==='topology',band=topo&&a.output==='band',fs=topo&&a.output==='fs';
 const lattice=['spinBands','lattice'].includes(a.diagram),path=lattice&&a.output==='band';
 const pressurePhase=a.diagram==='pressurePhase',afsc=a.diagram==='afsc'||pressurePhase,transition=a.diagram==='transition';
 const pockets=lattice&&(path||polar);
 const ground=a.diagram==='ground',multiple=rows.length>1,accent='#bb4722';
 const unresolved=rows.filter(d=>d.measurementLimit==='unresolved'),lane=unresolved.length*21;
 const bounded=d=>d.measurementLimit==='upper'||d.minimumT&&[d.points,...(d.branches||[])].some(series=>series.some(([,y])=>y==null));
 const noWidth=unresolved.length===rows.length,upper=rows.filter(bounded);
 // Only the displayed axis changes. Keep the observable and its matching key
 // identical for calculations, experimental points and old manuscript copies.
 const tcLimit=a.ylabel===tc&&(upper.length>0||rows.some(d=>d.label==='測定下限'));
 const noTransition=tcLimit?upper.filter(d=>d.measurementLimit==='upper'||d.points.every(([,y])=>y==null))
   .map(d=>(d.label||d.title)+'　測定範囲内では超伝導転移を確認できず'):[];
 const limitLabel=d=>d.measurementLimit==='upper'?'測定範囲で転移なし（測定下限 0.4 K）':d.measurementLimit==='unresolved'?'未分離':
   bounded(d)?'転移なし（測定下限 '+d.minimumT+' K まで）':'';
 const legendBox=multiple||lane>0||upper.length>0||a.diagram==='nmr50';
 const extent=fs?Math.ceil(12*max(...xy.map(([x,y])=>Math.hypot(x,y))))/10:1;
 const trans=v=>log?Math.log10(Math.max(v,.00001)):v;
 const range=i=>{
   if(i&&noWidth)return [0,1]; // No numerical axis or ticks in this case.
   const all=xy.filter(r=>r[i]!=null).map(r=>trans(r[i]));
   if(i&&a.output==='quadrupole')return [-1.25,1.25];
   const limits=domain.filter(bounded);
   if(i&&limits.length)all.push(0,...limits.map(d=>(d.minimumT??minimumT)*1.25));
   let lo=Math.min(...all),hi=Math.max(...all);
   if(polar)return [-extent,extent];
   if(path&&!i)return [0,endK];
   if(a.diagram==='gapMap'&&i)return [0,max(.1,hi*1.15)];
   if(transition&&a.output==='index'&&i)return [-.25,1.25];
   if(a.diagram==='highField'&&!i)return [-1,54];
   if(band&&i)return [-40,40];
   if(log)return [Math.floor(lo),Math.ceil(hi)];
   const extra=(hi-lo||1)*(i?.09:.035);
   return [lo-extra,hi+extra]};
 const [xl,xh]=range(0),[yl,yh]=range(1);
 const w=polar?206:305,l=polar?99:67,h=noWidth?50:206,t=16,height=h+69+lane;
 const X=v=>l+w*(trans(v)-xl)/(xh-xl),Y=v=>t+h*(yh-trans(v))/(yh-yl);
 const line=(x,y,u,v,c='#435b6b',weight=1)=>'<path d="M'+x+' '+y+' L'+u+' '+v+'" fill="none" stroke="'+c+'" stroke-width="'+weight+'"/>';
 const label=(x,y,z,align='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" fill="#163950">'+esc(z)+'</text>';
 const tag=(x,y,z,color='#163950')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+color+'" font-size="13" font-weight="700" stroke="white" stroke-width="3" paint-order="stroke">'+esc(z)+'</text>';
 const guide=(x,y,u,v)=>'<path d="M'+x+' '+y+' L'+u+' '+v+'" stroke="#8da1b0" stroke-dasharray="4 4"/>';
 const dot=(x,y,color)=>'<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="4.3" fill="'+color+'" stroke="white" stroke-width="1.4"/>';
 const tick=v=>+v.toPrecision(3);
 function ticks(min,max,dim){
  if(path&&!dim)return [[0,'Γ'],[1,'X'],[2,'M'],[endK,'Γ']].map(([v,name])=>label(X(v),t+h+18,name)).join('');
  if(transition&&a.output==='index'&&dim)return [0,1].map(v=>label(l-6,Y(v)+4,v,'end')).join('');
  const n=Math.pow(10,Math.floor(Math.log10((max-min)/4)));
  const step=log?1:([1,2,2.5,5,10].find(v=>v*n>=(max-min)/5)||10)*n;
  let out='';
  for(let i=Math.ceil(min/step);i<=Math.floor(max/step);i++){
   const v=tick(log?10**i:i*step);
   out+=dim?line(l,Y(v),l+5,Y(v))+line(l+w,Y(v),l+w-5,Y(v))+label(l-6,Y(v)+4,v,'end'):
     line(X(v),t,X(v),t+5)+line(X(v),t+h,X(v),t+h-5)+label(X(v),t+h+lane+18,v);
  }return out;
 }
 const cutLabel=a.cutEnergy!=null?photoCut+(path?'　EDCの位置':'　電子バンド'):'';
 const spectrum=a.output==='spin'?(a.conditions?.split(' / ')[1]?.split('　')[0]||spinSetting).replace('基準条件',spinSetting):'';
 const spinOverlay=multiple&&a.kind87==='spin';
 const axisTitle=[plotTitle(a),cutLabel,spectrum,...rows.map(limitLabel),...noTransition].filter(Boolean).join('　');
 let g='<svg class="th-plot" viewBox="0 0 390 '+height+'" role="img" aria-label="'+esc(axisTitle)+'"><rect width="390" height="'+height+'" fill="white"/><g font-size="13">'+
  ticks(xl,xh,false)+(noWidth?'':ticks(yl,yh,true))+label(l+w/2,height-13,path?'波数経路':a.xlabel)+
  (noWidth?label(l+w/2,t+h/2+4,'どの温度でも共鳴線を分離できず'):'<g transform="translate(16 119) rotate(-90)">'+label(0,0,tcLimit?T:a.output==='magP'?'TN (K)':a.ylabel)+'</g>')+'</g>';
 if(!log&&yl<0&&yh>0)g+=line(l,Y(0),l+w,Y(0),'#cad6de');
 let legend='',marks='',cutMarks='';
 const captions=new Set(),twoMeasurements=rows.filter(d=>d.experiment).length===2;
 // The two limiting values share a nominal transition temperature.
 // Keep the original points and label this pair just once on overlays.
 if(a.output==='heat'||a.output==='nqr'){
   const jump=rows.find(d=>d.experiment&&!d.measurementLimit);
   const i=jump?.points.findIndex(([x,y],k,points)=>k>0&&points[k-1][0]===x&&points[k-1][1]!==y);
   if(i>0){
     const [x,low]=jump.points[i-1],high=jump.points[i][1],u=X(x);
     marks+=line(u+5,Y(low),u+13,Y(low))+tag(u+36,Y(low)+4,'低温側');
     const v=Y(high)+(a.output==='heat'?19:-18);
     marks+=line(u-4,Y(high),u-17,v)+tag(u-39,v+4,'高温側');
   }
 }
 const tint=(x,u,color)=>'<rect x="'+x+'" y="'+t+'" width="'+(u-x)+'" height="'+h+'" fill="'+color+'" opacity=".08"/>';
 if(transition){
   g+=tint(l,X(0),'#00877b')+tint(X(0),l+w,'#6381a5')+guide(X(0),t,X(0),t+h);
   const at=a.output==='index'?Y(.5):t+31;
   marks+=tag(X(-.45),at,'トポロジカル相','#006555')+tag(X(.45),at,'自明相','#344c65');
   if(a.output==='index')for(const v of [0,1])marks+='<circle cx="'+X(0)+'" cy="'+Y(v)+'" r="4" stroke="#166393" stroke-width="2" fill="white"/>';
 }
 if(!noWidth&&(a.diagram==='quadrupolar'||a.diagram==='vanVleck')){
   g+=guide(X(9),t,X(9),t+h);
   marks+=tag(X(9)+18,t+h-29,'9 K');
 }
 if(a.diagram==='pressure'||a.diagram==='width'){
   g+=guide(X(2.1),t,X(2.1),t+h);
   marks+=tag(X(2.1),a.diagram==='width'?t+20:t+h-9,'2.1');
 }
 if(a.diagram==='highField'){
   marks+=tag(X(15),Y(25),'超伝導相','#006555')+tag(X(39),Y(63),'常伝導相');
   marks+=dot(50,0,'#087665')+tag(X(46),Y(18),'50 K','#087665');
 }
 if(a.diagram==='nmr50'&&a.fieldTc&&rows.every(d=>d.fieldTc===a.fieldTc)){
   const x=X(a.fieldTc);
   g+=guide(x,t,x,t+h);
   marks+=tag(x-31,t+h-12,a.fieldTc.toFixed(2)+' K');
 }
 if(pressurePhase){
   marks+=tag(X(.65),Y(5.8),'反強磁性','#166393')+tag(X(2.85),Y(2.2),'超伝導',accent);
 }else if(afsc){
   marks+=tag(X(.15),Y(8),'反強磁性','#166393')+tag(X(.55),Y(3),'超伝導',accent);
 }
 if(path){
   for(const k of [1,2])g+=guide(X(k),t,X(k),t+h);
   g+=guide(l,Y(0),l+w,Y(0));
   marks+='<text x="'+(l-45)+'" y="'+(Y(0)+4)+'" font-size="13" fill="#36556b">E<tspan dy="3" font-size="10">F</tspan></text>';
   if(!multiple&&!a.experiment)for(const [i,points] of [a.points,...a.branches].entries()){
     for(const [x,y]of points)if(!y)marks+=dot(x,0,i?accent:'#166393');
   }
 }
 if(lattice&&polar){
   g+=line(X(0),t,X(0),t+h,'#cad6de');
   marks+=tag(X(0),Y(0)-7,'Γ')+tag(l+w-13,t+18,'M')+tag(l+w-13,Y(0)-7,'X');
 }
 if(ground){
   g+=guide(X(.5),Y(-.5),X(.5),t+h);
   marks+=tag(X(.5),t+h-9,'0.5')+tag(X(.27),t+35,'候補B',multiple?'#163950':accent)+tag(X(.73),t+35,'候補A',multiple?'#163950':'#166393');
 }
 if(topo||a.diagram==='lattice'&&a.output==='dos'){
   if(!fs){
     for(const energy of [valence,conduction]){
       const text=energy<0?'−'+abs(energy):'+'+energy;
       if(band){
         g+=guide(l,Y(energy),l+w,Y(energy));
         marks+=tag(l+21,Y(energy)+4,text);
       }else{
         g+=guide(X(energy),t,X(energy),t+h);
         marks+=tag(X(energy),t-3,text);
       }
     }
     if(!band)g+=line(X(0),t,X(0),t+h,'#8199a8');
     const ex=band?l+w-26:X(0)+7,ey=band?Y(0)-4:t+h-9;
     marks+='<text x="'+ex+'" y="'+ey+'" font-weight="700" font-size="13" fill="#36556b">E<tspan dy="3" font-size="10">F</tspan></text>';
   }else{
     g+=line(X(0),t,X(0),t+h,'#cad6de');
     marks+=tag(X(0),Y(0)-6,'Γ');
   }
   if(!multiple&&a.kF){
     for(const k of [-a.kF,a.kF])marks+=dot(k,0,'#087665');
   }
 }
 rows.forEach((d,j)=>{
   const style=multiple?Views.traceStyle(j):{color:d.experiment&&!pressurePhase?'#c34e2a':'#166393'};
   const color=style.color;
   const dash=style.dash&&!d.experiment&&d.kind87!=='texture'?' stroke-dasharray="'+style.dash+'"':'';
   const coords=(u,v)=>X(u).toFixed(2)+' '+Y(v).toFixed(2);
   const trace=(points,c=color,weight=2.35)=>'<path d="M'+points.map(([x,y])=>coords(x,y)).join(' L')+'" fill="none" stroke="'+c+'" stroke-width="'+weight+'" stroke-linejoin="round"'+dash+'/>';
   const pointColor=branch=>afsc&&branch&&!multiple?accent:color;
   if(d.measurementLimit||bounded(d)){
     const bound=bounded(d);
     const y=bound?Y(d.minimumT??minimumT)-5:t+h+11+unresolved.indexOf(d)*21;
     for(const [branch,series] of [d.points,...(d.branches||[])].entries()){
       const limited=d.measurementLimit?series:series.filter(([,v])=>v==null);
       if(!limited.length)continue;
       const phase=pressurePhase?(branch?'超伝導':'反強磁性'):'';
       const dense=d.diagram==='pressureTc'||pressurePhase&&branch;
       const arrow=dense?'M0 -5V5M-1.5 2L0 5L1.5 2':'M0 -5V5M-4 1L0 5L4 1';
       const marker=(x,y)=>'<path d="'+(bound?arrow:'M-4 -4L4 4M-4 4L4 -4')+'" transform="translate('+x+' '+y+')" fill="none" stroke="' +pointColor(branch)+'" stroke-width="'+(dense?1.2:2)+'" stroke-linecap="round"/>';
       const caption=(d.label||d.title)+'　'+phase+limitLabel(d);
       g+='<g class="'+(bound?'temperature-limit':'unresolved-doublet')+'"><title>'+esc(caption)+'</title>';
       if(!bound)g+=tag(l-32,y+4,'未分離',color);
       // The two sides of the calculated jump share a temperature at 9 K.
       for(const x of new Set(limited.map(pt=>pt[0])))g+=marker(X(x),y);
       g+='</g>';
       if(!thumbnail)legend+=Views.legendEntry(caption,marker(15,6));
     }
     if(d.measurementLimit)return;
   }
   if(d.experiment){
    for(const [branch,points] of [d.points,...(d.branches||[])].entries()){
      const r=twoMeasurements&&j===0?5.2:3.6;
      const style=' fill="'+pointColor(branch)+'" stroke="white" stroke-width=".8"/>';
      g+=points.filter(([,y])=>y!=null).map(([x,y])=>(afsc&&branch?
       '<rect x="'+(X(x)-r)+'" y="'+(Y(y)-r)+'" width="'+(2*r)+'" height="'+(2*r)+'"':
       '<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="'+r+'"')+style).join('');
    }
   }else if(d.kind87==='surface'){
     for(let k=-6;k<=6;k++){
      const theta=k*PI/14;
      g+='<path d="M'+d.points.map(([x,y])=>coords(x*cos(theta),.42*y*cos(theta)+.65*sin(theta)*Math.hypot(x,y))).join(' L')+'" stroke="'+color+'" stroke-width="1.4" fill="none"'+dash+'/>';
     }
     g+=line(X(0),Y(0),X(.28),Y(.85),'#263947')+label(X(.34),Y(.82),'kz');
   }else if(d.kind87==='texture'){
    if(d.diagram==='texture')g+=trace(d.points);
    for(const [x,y]of d.points){
     if(d.diagram==='texture'){
       if(!Number.isInteger(x))continue;
       if(!y){g+=dot(x,0,color);continue;}
     }
     if(d.output==='quadrupole')g+='<ellipse cx="'+X(x)+'" cy="'+Y(y)+'" rx="'+(y>0?13:5)+'" ry="'+(y>0?5:13)+'" fill="'+(y>0?color:'#d57246')+'"/>';
     else g+=line(X(x),Y(0),X(x),Y(y),color,2)+line(X(x)-4,Y(y)+Math.sign(y)*7,X(x),Y(y),color,2)+line(X(x)+4,Y(y)+Math.sign(y)*7,X(x),Y(y),color,2);
    }
   }else{
    if(!multiple&&(afsc||d.diagram==='highField')){
      const under=(points,color)=>'<path d="M'+coords(points[0][0],0)+' L'+points.map(([x,y])=>coords(x,y)).join(' L')+' L'+coords(points.at(-1)[0],0)+' Z" fill="'+color+'" opacity=".10"/>';
      g+=under(d.points,color);
      if(afsc)for(const points of d.branches)g+=under(points,accent);
    }
    g+=trace(d.points);
    for(const [i,points] of (d.branches||[]).entries()){
      const surface=band&&i>0;
      g+=trace(points,!multiple&&(ground||surface||pockets||afsc)?accent:color,surface?2.9:2.35);
    }
    if(ground&&!multiple)marks+=dot(.5,d.points[(d.points.length-1)/2][1],'#163950');
    // Both helicities follow the same sin(k) spin field for all methods.
    // Draw one set on the first contour pair, above all the other traces.
    if(d.kind87==='spin'&&!j)[d.points,...(d.branches||[])].forEach((ring,k)=>{
      const c=multiple?'#142e45':k?accent:color;
      marks+='<g class="spin-arrows"><title>'+(k?'−分枝':'＋分枝')+'</title>';
      for(let i=0;i<12;i++){
        const [x,y]=ring[Math.round(i*(ring.length-1)/12)];
        const norm=(k?-1:1)*Math.hypot(sin(PI*x),sin(PI*y))||1;
        const u=sin(PI*y)/norm,v=sin(PI*x)/norm,px=X(x)+u*13,py=Y(y)+v*13;
        marks+=line(X(x),Y(y),px,py,c,2)+line(px,py,px-6*u+4*v,py-6*v-4*u,c,2)+line(px,py,px-6*u-4*v,py-6*v+4*u,c,2);
      }
      marks+='</g>';
    });
   }
   if(d.cutEnergy!=null){
     const point=path?d.points[0]:d.points.find(([x])=>x===d.cutEnergy);
     if(point){
       const cx=X(point[0]),cy=Y(point[1]),stroke=multiple?color:'#087665';
       cutMarks+='<circle cx="'+cx+'" cy="'+cy+'" r="6" fill="none" stroke="'+stroke+'" stroke-width="2.2"/>';
       if(!multiple&&!thumbnail){
         const shift=path?1:-1;
         cutMarks+=line(cx+5*shift,cy+5,cx+17*shift,cy+17,stroke,1.6)+tag(cx+31*shift,cy+24,path?'EDC':'Γ',stroke);
       }
     }
   }
   const feature=signature(d.output,d.discovery||d.specialName);
   if(feature){
     captions.add(feature.caption);
     for(const x of feature.at){
       const [u,v]=d.points.reduce((a,b)=>abs(a[0]-x)<abs(b[0]-x)?a:b);
       const cx=X(u),cy=Y(v);
       marks+='<circle cx="'+cx+'" cy="'+cy+'" r="5.4" fill="none" stroke="white" stroke-width="4"/>'+
         '<circle cx="'+cx+'" cy="'+cy+'" r="5.4" fill="none" stroke="#ad450b" stroke-width="2.4"/>';
     }
   }
   if(thumbnail)return;
   const qualifier=d.experiment&&d.output==='edge'?(edgeCandidate(d)?'　表面状態の候補（未確認）':'　表面由来を確認'):'';
   const part=scope(d);
   const nmr=d.diagram==='nmr50'?'　1 T'+(multiple&&d.fieldTc?'（約'+d.fieldTc.toFixed(2)+' K）':''):'';
   const cut=d.cutEnergy==null?'':'　'+d.cutEnergy.toFixed(2).replace('-','−')+' meV';
   const legendLabel=(d.label||d.title)+qualifier+(part?'　'+part:'')+nmr+cut;
   if(pressurePhase&&d.experiment){
     legend+='<span><span style="color:'+color+'">● 反強磁性</span>　<span style="color:'+pointColor(1)+'">■ 超伝導</span>　'+esc(legendLabel)+'</span>';
   }else if(multiple){
     const swatch=d.experiment?'<circle cx="15" cy="6" r="3.6" fill="'+color+'"/>':
       '<path d="M1 6h28" fill="none" stroke="'+color+'" stroke-width="2.8"'+dash+'/>';
     legend+=Views.legendEntry(legendLabel,swatch);
   }else if((band||ground||pockets||afsc)&&!d.experiment){
     const [one,two]=ground?['候補A','候補B']:band?['バルク','表面']:afsc?['反強磁性','超伝導']:a.diagram==='spinBands'?['＋分枝','−分枝']:['電子型','正孔型'];
     legend+='<span><span style="color:'+color+'">━ '+one+'</span>　<span style="color:'+accent+'">━ '+two+'</span>　'+esc(legendLabel)+'</span>';
   }else legend+='<span style="color:'+color+'">'+(d.experiment?'● ':'━ ')+esc(legendLabel)+'</span>';
 });
 g+=marks+'<rect x="'+l+'" y="'+t+'" width="'+w+'" height="'+h+'" fill="none" stroke="#203747" stroke-width="1.55"/>'+cutMarks+'</svg>';
 if(thumbnail)return g;
 if(legendBox)legend='<span class="figure-legend meta" role="group" aria-label="凡例">'+legend+'</span>';
 const magnet=a.conditions?.match(/^gap \/ ([01] T)(?:$|　)/)?.[1];
 const setting=['fixedComposition','currentAngle','currentSweep'].includes(a.diagram)?a.conditions?.split(' / ')[1]?.split('　')[0]:'';
 const components=rows.map(scope);
 const responseNote=components.includes('全応答')?'全応答は奇成分と偶成分の和。電流反転前後のシフトの差の半分が奇成分、和の半分が偶成分。':
   components.includes('奇成分')?'電流を反転すると符号が変わる奇成分のみ。反転前後のシフトの差の半分を示す。':'';
 const notes=(cutLabel?'<span style="color:#087665">○　'+cutLabel+'</span>':'')+
   (spinOverlay?'<span>内側が＋分枝、外側が−分枝。矢印は最初の計算でのスピンの向き。どの条件でも巻き方は同じ。</span>':'')+
   (spectrum?'<span>'+esc(spectrum)+'</span>':'')+
   noTransition.map(note=>'<span>'+esc(note)+'</span>').join('')+
   (responseNote?'<span>'+responseNote+'</span>':'')+(setting?'<span>'+esc(setting)+'</span>':'')+(magnet?'<span>磁場　'+magnet+'</span>':'')+(!multiple&&a.kF?'<span style="color:#087665">●　kᵧ = 0 での交点　kₓ = ±'+a.kF.toFixed(3)+' π/a</span>':'')+
   (a.diagram==='nmr50'?'<span>ゼロ磁場での転移温度は50 K。</span>':'')+
   (a.conditions?.startsWith('state /')&&['dosSC','heat'].includes(a.output)?'<span>準粒子状態密度はギャップが開くバンドを示す。この模型の電子比熱は、常伝導のままの別のバンドの寄与も含む試料全体の値。</span>':'')+
   [...captions].map(text=>'<span class="th-signature">○ '+esc(text)+'</span>').join('')+
   (rows.some(edgeCandidate)?'<span class="th-signature">'+edgeNote+'</span>':'')+
   (rows.some(d=>d.experiment&&d.output==='tParam')?'<span class="th-signature">実験点の横軸は、各試料の測定条件を模型の相互作用比 U/t に換算した推定値。縦軸は実測した Tc。</span>':'');
 // Keep the ordinary line/point overlay and common legend for quantitative
 // comparisons, with each full map available on a shared colour scale.
 const maps=mapped?'<details><summary>各条件のフェルミ面を見る</summary>'+rows.map(d=>gapPlot(d,false,gapCeiling(rows))).join('')+'</details>':'';
 return '<div class="th-chart">'+g+'<div>'+notes+legend+maps+'</div></div>';
}
return {restoreDiscoveries,spinCut,spinSetting,minimumProbeT,minimumT,diagnostic,supportingResult,topics,specs,methods,sample,chart,matches,esc,plotTitle,gapContours};
})();

