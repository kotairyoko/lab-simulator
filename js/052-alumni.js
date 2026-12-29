
'use strict';
// Store the portrait, story and at most one selected notebook page.
 // No raw runs, save slots or unlockable starting points belong in the album.
globalThis.LabAlumni=(()=>{
 const limit=10,key='kotai-lab.members.v1';
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const isEnding=s=>s?.phase==='end'&&!s.m||s?.phase==='master'&&s.m?.done;
 const continuing=s=>!!(MX.eligible(s)||MX.doctoralEligible(s));
 const button=(doWhat,label,index='',kind='')=>'<button type="button" class="alum-btn '+kind+'" data-do="alumni-'+doWhat+'" data-id="'+index+'">'+label+'</button>';
 const rank=s=>s.m?.doc?3:s.m?2:1;
 function outcome(s){
   const m=s.m;
   if(m?.recoveryEnding||!m&&s.flags.recoveryEnding)return ['研究をひと休み',''];
   if(!m){
     const next={home:'固体量子研',nov:'マクロ量子研',feb:'量子ビーム研'};
     return (!s.flags.delivered||s.flags.graduated===false)?['卒業延期','']:['学部卒業',MX.eligible(s)?next[s.route]+'へ進学':''];
   }
   if(m.doc){
     const o=m.doc.outcome;
     return [o?.degree?'博士号取得':o?.withdraw?'単位取得退学':'博士課程を終えて',o?.offer?.label||m.destination||'進路未定'];
   }
   if(m.career.noDegreeJob)return ['修士課程を中退',m.destination||m.career.company||'企業就職'];
   if(!m.completed)return ['修了延期','M3へ'];
   return ['修士課程修了',MX.doctoralEligible(s)?'博士後期課程へ進学':m.destination||''];
 }
 // The album stores a dedication, never an inventory or a perk entitlement.
 const toolName='試料用の先細ピンセット';
 const notes={tip:'この先だけは曲げんといてな。',touch:'試料はそっと。力を抜いた方が、うまくつかめるよ。'};
 function keepsake(note){
   return Object.hasOwn(notes,note)?{item:'tweezers',name:toolName,note,text:notes[note]}:null;
 }
 const toolChoice=r=>keepsake(r.keepsake?.note)?.note||(r.keptTool?'keep':'');
 const toolText=r=>keepsake(r.keepsake?.note)?.text||'自分で持ち帰る';
 function withTool(record,source){
   const r={...record};
   delete r.keepsake;delete r.keptTool;
   const gift=keepsake(source.keepsake?.note);
   if(gift)r.keepsake=gift;
   else if(source.keptTool)r.keptTool=true;
   return r;
 }
 function interview(s){
   const m=s.m,c=m?.doc?.career||m?.career;
   if(!c?.questions||m.recoveryEnding)return;
   const offer=m.doc?.outcome?.offer;
   const name=m.doc?(offer?.kind==='company'||m.doc.outcome?.withdraw?offer?.label:null):
     c.noDegreeJob?c.company||c.offerReview?.name||m.destination:
     m.completed&&c.route!=='phd'?c.company||m.destination:null;
   return name&&c.questions[name]?.firstDay;
 }
 const differs=(a,b,part)=>part==='tool'?!!toolChoice(b)&&
   (a.keepsake?.note||'keep')!==toolChoice(b):part==='job'?
   a.story.paragraphs[0]!==b.story.paragraphs[0]:
   !!b.margin&&JSON.stringify(a.margin)!==JSON.stringify(b.margin);
 function inheritance(){
   // Snapshot on starting the new game. Replacing a graduate in the album
   // must not change the inscription on a case already in someone's drawer.
   const donor=read().entries.find(r=>r.keepsake?.item==='tweezers'&&keepsake(r.keepsake.note));
   return donor?{name:donor.player.name,text:notes[donor.keepsake.note]}:null;
 }
 function entry(s,book){
   const m=s.m,level=rank(s),o=m?.doc?.outcome;
   const [result,destination]=outcome(s);
   const lab=MX.labs[m?.lab]||'固体量子研';
   const grade=m?MX.grade(m.y):'B4';
   const thesis=m?.doc?m.doc.degree?.title:m?.thesis?.title;
   const title=thesis||m?.projects?.[m.active]?.title||(!m?Research.summary(s).theme:'');
   const player={...s.player};
   const stats=Object.fromEntries(Object.keys(G.names).map(k=>[k,s.stats[k]||0]));
   const score=(m?m.recoveryEnding:s.flags.recoveryEnding)?null:
     o?Graduation.doctoralAssessment(s).total:m?m.score??null:Graduation.b4Assessment(s).total;
   const lineage=JSON.stringify([s.flags?.alumniSeed??s.cohortSeed??s.seed,player.name,s.route]);
   // The same ending in a copied slot is one record. Different career choices
   // (even with no more random rolls) must remain separately visible.
   // Identify the ending by the game's choices, independent of copy edits
   // or future adjustments to the fictional career statistics.
   const destKey=level===3&&globalThis.DCareer?.destinationKey?DCareer.destinationKey(destination):destination;
   const id=JSON.stringify([lineage,level,grade,lab,result,destKey,s.seed,title,Object.values(stats),
     score,m?.partner||s.flags?.partner,m?.social?.engagement?.id,Object.keys(player).sort().map(k=>[k,player[k]])]);
   // A completed alumnus keeps the original text and career figures. For a
   // new finish, prefer stories that aren't already in this album.
   // Reverse questions consume no draws. Two copies can end with the same
   // ID yet have a different first day, even in pre-152 albums.
   const saved=book.entries.find(r=>r.id===id)?.story,firstDay=interview(s);
   const story=saved&&(!firstDay||saved.paragraphs[0]?.includes(firstDay))?saved:Epilogue.make(s,{
     score,recent:book.entries.map(r=>r.story.heading)
   });
   const page=o?.degree&&m.doc.handover?.margin;
   const margin=globalThis.LabMargins?.describe(page)?{margin:page}:{};
   const gift=keepsake(s.flags?.toolNote);
   const tool=gift?{keepsake:gift}:s.flags?.toolNote==='keep'?{keptTool:true}:{};
   return {id,lineage,level,ongoing:continuing(s),grade,lab,result,destination,player,stats,title,score,story,...margin,...tool};
 }
 function valid(r){
   return r&&typeof r.id==='string'&&typeof r.player?.name==='string'&&typeof r.story?.heading==='string'&&
     Array.isArray(r.story.paragraphs)&&r.story.paragraphs.every(t=>typeof t==='string')&&r.stats;
 }
 function read(){
   try{
     const raw=localStorage.getItem(key);
     const entries=raw===null?[]:JSON.parse(raw);
     if(!Array.isArray(entries)||entries.length>limit||!entries.every(valid))throw Error();
     if(globalThis.DCareer?.labText)for(const r of entries)if(r.level===3){
       r.destination=DCareer.labText(r.destination);
       r.story.paragraphs=r.story.paragraphs.map(DCareer.labText);
     }
     return {raw,entries};
   }catch{return {error:'歴代メンバーを読み込めません。ブラウザの保存設定を確認してください。',entries:[]};}
 }
 const recorded=(book,r)=>book.entries.some(a=>a.id===r.id);
 // The theory transfer keeps the B4 exam route. Compare actual labs too,
 // without changing the identities of records saved by previous versions.
 const follows=(later,earlier)=>earlier.ongoing&&later.level>earlier.level&&
   later.lineage===earlier.lineage&&(earlier.level===1?
     earlier.destination===later.lab+'へ進学':earlier.lab===later.lab);
 const advanced=(book,r)=>book.entries.some(a=>follows(a,r));
 function priorIndex(book,r){
   // A doctoral finish supersedes its own M2 before any older B4 snapshot.
   const master=book.entries.findIndex(a=>a.level===2&&follows(r,a));
   return master>=0?master:book.entries.findIndex(a=>follows(r,a));
 }
 // A replacement is a single write against the list the player actually saw.
 function store(book,r,replace=-1,change=''){
   if(book.error||advanced(book,r))return book;
   const previous=book.entries.find(a=>a.id===r.id);
   // A copied playthrough may differ only in its last page. Title scans
   // fill an empty page but must never overwrite a deliberate choice.
   if(previous){
     if(change==='tool')r=withTool(previous,r);
     else if(change==='job')r={...previous,story:r.story};
     else if(r.margin&&(change==='question'||!globalThis.LabMargins?.describe(previous.margin)))r={...previous,margin:r.margin};
     else return book;
   }
   const earlier=priorIndex(book,r);
   if(!previous&&earlier>=0&&toolChoice(book.entries[earlier]))r=withTool(r,book.entries[earlier]);
   const remove=previous?book.entries.indexOf(previous):earlier>=0?earlier:replace;
   if(remove<0&&book.entries.length===limit)return book;
   const entries=[r,...book.entries.filter((_,i)=>i!==remove)];
   try{
     if(localStorage.getItem(key)!==book.raw)return {...read(),error:'別の画面で歴代メンバーが更新されました。もう一度選んでください。'};
     const raw=JSON.stringify(entries);
     localStorage.setItem(key,raw);
     return {raw,entries};
   }catch{return {...book,error:'歴代メンバーに保存できませんでした。ブラウザの空き容量と保存設定を確認してください。'};}
 }
 function portrait(i){
   return '<canvas class="alum-face" width="240" height="270" data-alum="'+i+'" aria-hidden="true"></canvas>';
 }
 function story(r){
   const st=r.story;
   const metrics=Number.isInteger(st.papers)&&Number.isInteger(st.h)?
     '<div class="alum-life"><dl><div><dt>生涯論文数</dt><dd>'+st.papers+'<small> 本</small></dd></div>'+
     '<div><dt>h-index</dt><dd>'+st.h+'</dd></div></dl><p>在学中の能力と研究実績から描いた、ゲーム内での生涯の記録です。</p></div>':'';
   return '<section class="alum-story"><div class="alum-kicker">'+esc(r.player.name)+'のその後</div>'+
     '<h2>'+esc(st.heading)+'</h2>'+st.paragraphs.map(t=>'<p>'+esc(t)+'</p>').join('')+metrics+'</section>';
 }
 const badge=r=>'<span class="alum-lab">'+esc(r.lab)+'　'+esc(r.grade)+'</span>';
 const goal=r=>esc([r.result,r.destination].filter(Boolean).join('　／　'));
 function summary(r){
   const parts=[];
   if(r.score!=null)parts.push('総合評価 '+esc(r.score)+'点');
   if(Number.isInteger(r.story.papers)&&Number.isInteger(r.story.h))parts.push('生涯論文数 '+r.story.papers+'本','h-index '+r.story.h);
   return parts.length?'<span class="alum-rating"><span>'+parts.join('</span><span>')+'</span></span>':'';
 }
  function questionWarning(r){
    const question=globalThis.LabMargins?.describe(r.margin);
    if(!question)return '';
    return '<div class="alum-question-warning"><b>次の代への問いも一覧から外れます</b><p>「'+
      esc(question)+'」<br>'+esc(LabMargins.caption(r.margin))+'</p>'+
      '今後の新入生には、この先輩からこの問いは届きません。すでに受け取ったノートは手元に残ります。</div>';
  }
  function card(r,i,pick=false){
   return '<button type="button" class="alum-card" data-do="alumni-'+(pick?'select':'profile')+'" data-id="'+i+'">'+
     portrait(i)+'<span class="alum-card-text">'+badge(r)+'<strong>'+esc(r.player.name)+'</strong>'+
      (globalThis.LabMargins?.describe(r.margin)?'<span class="alum-question-mark">後輩への問いあり</span>':'')+
      '<span class="alum-goal">'+goal(r)+'</span>'+
     summary(r)+(pick&&r.title?'<span class="alum-topic">'+esc(r.title)+'</span>':'')+'</span>'+
     '<span class="alum-more" aria-hidden="true">›</span></button>';
 }
 function profile(r,i){
   return '<article class="alum-profile"><header>'+portrait(i)+'<div>'+badge(r)+'<h2>'+esc(r.player.name)+'</h2><p>'+goal(r)+'</p></div></header>'+
     (r.title?'<p class="alum-thesis"><b>研究の記録</b>　'+esc(r.title)+'</p>':'')+
     (keepsake(r.keepsake?.note)?'<p class="alum-thesis"><b>後輩に残したもの</b>　'+toolName+'<br>「'+notes[r.keepsake.note]+'」</p>':'')+
     (globalThis.LabMargins?.describe(r.margin)?'<p class="alum-thesis"><b>次の代への問い</b>　'+esc(LabMargins.describe(r.margin))+'<br>'+esc(LabMargins.caption(r.margin))+'</p>':'')+
     '<dl class="alum-ability">'+(r.score!=null?'<div><dt>総合評価</dt><dd>'+esc(r.score)+'<small> / 100</small></dd></div>':'')+
     Object.entries(G.names).map(([k,name])=>'<div><dt>'+esc(r.lab===MX.labs.theory&&k==='exp'?'計算力':name)+'</dt><dd>'+esc(r.stats[k])+Views.skillRank(r.stats[k])+'</dd></div>').join('')+
     '</dl>'+Views.skillGuide+story(r)+'</article>';
 }
 function create(){
   let book={entries:[]},pending=null,mode='list',index=-1,fromTitle=true,feedback='';
   function scan(slots){
     book=read();pending=null;
     // A full book can still have room for an update to the same character.
     for(const slot of slots){
       if(book.error)break;
       if(!slot.temporary&&isEnding(slot.state)&&!continuing(slot.state)){
         try{book=store(book,entry(slot.state,book));}catch{/* An incomplete legacy save should not block the title. */}
       }
     }
     return book.error?null:book.entries.length;
   }
   function ending(s,trial,temporary){
     book=read();
     const r=entry(s,book);
     pending=trial||temporary?null:r;
     let note='',action='';
     if(trial)note='体験プレイの記録は歴代メンバーに残りません。';
     else if(temporary)note='セーブに成功すると、歴代メンバーに記録を残せます。';
     else{
       if(!r.ongoing)book=store(book,r);
       const prior=book.entries.find(a=>a.id===r.id);
       if(book.error){
         note=book.error;action=button('add','もう一度試す');
       }else if(prior&&['tool','job','question'].some(part=>differs(prior,r,part))){
         const tool=differs(prior,r,'tool'),job=differs(prior,r,'job'),question=differs(prior,r,'question');
         note=question?'同じ主人公の別の問いが残っています。後輩に託すのは一人につき一つです。':
           '同じ主人公の別の選択が歴代メンバーに残っています。';
         if(tool)note+='　今の記録は「'+toolText(prior)+'」です。';
         action=(question?button('question','後輩に残す問いを選ぶ'):'')+
           (tool?button('tool','ピンセットの引き継ぎを選ぶ'):'')+
           (job?button('job','歴代メンバーに残す後日談を選ぶ'):'')+button('open','歴代メンバーを見る');
       }else if(recorded(book,r)||advanced(book,r)){
         note=recorded(book,r)?'歴代メンバーに記録しました。':'進学後の記録が歴代メンバーに残っています。';
         action=button('open','歴代メンバーを見る');
       }else if(book.entries.length>=limit&&priorIndex(book,r)<0){
         note='歴代メンバーは10人です。新しく残すには、入れ替える人を1人選んでください。';
         action=button('add','入れ替える人を選ぶ');
       }else{
         note='ここで記録を残しても、進学できます。同じ進学先で続きを遊ぶと、その後の記録で更新されます。';
         action=button('add','ここまでを歴代メンバーに残す');
       }
     }
     return '<div class="alum-after">'+story(r)+'<div class="alum-save"><span>'+esc(note)+'</span>'+action+'</div></div>';
   }
   function command(action,id){
     if(action==='close')return fromTitle?'title':'ending';
     if((action==='tool'||action==='job')&&pending&&recorded(book,pending)){
       fromTitle=false;index=book.entries.findIndex(a=>a.id===pending.id);
       if(!differs(book.entries[index],pending,action))return 'ending';
       mode=action;feedback='';
     }else if((mode==='tool'||mode==='job')&&pending&&[ 'use-'+mode,'keep-'+mode ].includes(action)){
       const use=action==='use-'+mode,old=book;
       book=use?store(book,pending,-1,mode):read();
       const chosen=book.entries.find(a=>a.id===pending.id);
       feedback=book.error||(!chosen||!use&&old.raw!==book.raw?'別の画面で歴代メンバーが更新されました。もう一度選んでください。':
         mode==='tool'?'ピンセットの記録を「'+toolText(chosen)+'」にしました。':
         '歴代メンバーに残した後日談　'+chosen.story.paragraphs[0]);
       mode='list';
     }else if(action==='question'&&pending?.margin&&recorded(book,pending)){
       fromTitle=false;index=book.entries.findIndex(a=>a.id===pending.id);
       mode='question';feedback='';
     }else if(mode==='question'&&pending?.margin&&['use-question','keep-question'].includes(action)){
       const use=action==='use-question',before=book;
       book=use?store(book,pending,-1,'question'):read();
       const stale=!use&&before.raw!==book.raw;
       if(stale||book.error){
         // Re-resolve by identity. Another tab may have changed the list order.
         feedback=book.error||'別の画面で歴代メンバーが更新されました。最新の記録を確認してください。';
         if(book.error)book=read();
         const conflict=before.raw!==book.raw;
         index=book.entries.findIndex(a=>a.id===pending.id);
         mode=conflict&&index>=0&&globalThis.LabMargins?.describe(book.entries[index].margin)&&
           differs(book.entries[index],pending,'question')?'question':'list';
         if(mode==='question')feedback='別の画面で歴代メンバーが更新されました。もう一度選んでください。';
       }else{
         mode='list';
         feedback=use?'今回の問いを後輩に託しました。':'前に託した問いを残しました。';
       }
     }else if(action==='open'){
       fromTitle=!pending;
       book=read();mode='list';feedback='';
     }else if(action==='add'&&pending){
       fromTitle=false;feedback='';book=store(read(),pending);
       mode=recorded(book,pending)||advanced(book,pending)||book.error?'list':'choose';
       if(recorded(book,pending))feedback=pending.player.name+'の記録を残しました。';
       else if(advanced(book,pending))feedback='進学後の記録が歴代メンバーに残っています。';
     }else if(action==='list'){mode='list';feedback='';book=read();}
     else if(action==='choose'&&pending){mode='choose';feedback='';book=read();}
     else if((action==='profile'&&mode==='list'||action==='select'&&mode==='choose')&&book.entries[+id]){
       index=+id;mode=action==='profile'?'detail':'confirm';
     }else if(action==='replace'&&mode==='confirm'&&pending&&book.entries[index]){
       const out=book.entries[index].player.name;
       book=store(book,pending,index);
       if(book.error){feedback=book.error;book=read();mode=book.error||book.entries.length<limit?'list':'choose';}
       else{feedback=out+'の記録を外し、'+pending.player.name+'の記録を残しました。';mode='list';}
     }
     // A second tab may have registered this ending while the picker was open.
     if(mode==='choose'&&(recorded(book,pending)||advanced(book,pending))){
       mode='list';feedback='別の画面で記録が更新されました。入れ替えは不要です。';
     }
     return 'alumni';
   }
   function page(){
     const back=button('close',fromTitle?'タイトルへ':'エンディングへ');
     const pick=mode==='choose',r=book.entries[index];
     const heading=mode==='tool'?'ピンセットの引き継ぎ':mode==='job'?'歴代メンバーに残す後日談':mode==='question'?'後輩に残す問いを選ぶ':mode==='confirm'?'入れ替えの確認':pick?'入れ替える人を選ぶ':'歴代メンバー';
     const warning=book.error||feedback;
     let content='';
     if(mode==='tool'||mode==='job'){
       const tool=mode==='tool';
       content='<div class="alum-confirm"><h2>'+esc(r.player.name)+'の記録</h2><p>'+
         (tool?'次の新入生に渡す一言を選べます。持ち帰ると、この先輩からは届きません。':'修了画面では、それぞれの面接に沿った後日談が読めます。')+
         'どちらを選んでも、セーブと歴代メンバーの人数は変わりません。</p>'+
         [r,pending].map((row,i)=>'<div class="alum-thesis"><b>'+(i?'今回の選択':'現在の記録')+'</b><p>'+
           esc(tool?toolText(row):row.story.paragraphs[0])+'</p>'+
           button((i?'use-':'keep-')+mode,i?'今回の選択に替える':'現在の記録を残す')+'</div>').join('')+'</div>';
     }else if(mode==='question'){
       content='<div class="alum-confirm"><h2>'+esc(r.player.name)+'の最後のページ</h2><p>後輩に届く問いと図を選んでください。二つのセーブと、歴代メンバーの人数は変わりません。</p>'+
         [r.margin,pending.margin].map((page,i)=>'<div class="alum-thesis"><b>'+esc(LabMargins.describe(page))+'</b><p>'+esc(LabMargins.caption(page))+'</p>'+
          button(i?'use-question':'keep-question',i?'今回の問いに替える':'前の問いを残す')+'</div>').join('')+'</div>';
     }else if(mode==='confirm'){
       content='<div class="alum-confirm"><h2>'+esc(r.player.name)+'の記録を外しますか？</h2><p>歴代メンバーから外すと、この後日談は一覧から消えます。セーブデータと実績は残ります。</p>'+
         '<div class="alum-swap">'+[r,pending].map((x,i)=>'<div>'+portrait(i?'new':index)+'<div><small>'+(i?'新しく残す人':'外す人')+'</small><strong>'+esc(x.player.name)+'</strong>'+badge(x)+'<p>'+goal(x)+'</p>'+summary(x)+
           (x.title?'<span class="alum-topic">'+esc(x.title)+'</span>':'')+'</div></div>').join('')+'</div>'+
         questionWarning(r)+
         '<div class="alum-actions">'+button('choose','選び直す')+button('replace','入れ替えを確定する','','alum-danger')+'</div></div>';
     }else if(mode==='detail'){
       content=profile(r,index)+'<div class="alum-actions">'+button('list','一覧へ戻る')+'</div>';
     }else{
       const intro=pick?esc(pending.player.name)+'を新しく登録します。一覧から外す人を選んでください。':
         'このブラウザに、新しい順で10人まで残せます。セーブを作り直しても、ここに残した記録は消えません。';
       content='<p class="alum-intro">'+intro+'</p>'+
        (book.entries.length?'<div class="alum-grid">'+book.entries.map((a,i)=>card(a,i,pick)).join('')+'</div>':
         book.error?'':'<div class="alum-empty"><canvas data-scene="room" aria-hidden="true"></canvas><div><h2>最初の一人を待っています</h2><p>最後まで遊ぶと、ここに主人公の姿とその後の物語が残ります。</p></div></div>')+
        (pick?'<div class="alum-actions">'+button('close','入れ替えずに戻る')+'</div>':'');
     }
     return '<section class="alum-book"><header class="alum-header"><h1>'+heading+(mode==='list'?'<small>'+book.entries.length+' / '+limit+'人</small>':'')+'</h1>'+
       (mode==='detail'?button('list','一覧へ戻る'):back)+'</header>'+
       (warning?'<p class="alum-message" role="status">'+esc(warning)+'</p>':'')+content+'</section>';
   }
   function paint(el){
     el.querySelectorAll('[data-alum]').forEach(c=>{
       const r=c.dataset.alum==='new'?pending:book.entries[+c.dataset.alum];
       if(r)Art.avatar(c,r.player,'normal');
     });
   }
   return {scan,ending,command,page,paint,get members(){return book.entries;}};
 }
 return {create,key,inheritance,keepsake};
})();

