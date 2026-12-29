
'use strict';
(()=>{
// The original single-save key is already the first numbered slot.
const slots=[1,2,3].map(number=>({number,key:'kotai-lab-master.'+number,raw:null,state:null,temporary:false}));
// A failed save can outlive its slot if another tab changes the stored record.
// Keep these branches local to this tab and never retry onto the changed slot.
const recoveries=[];
let importRequest=0;
let activeSlot=null,masterPage='',copying=null,enrollment=null;
// Keep the exact records behind the displayed start buttons, including their
// raw value. A later read by slot number might select a different graduate.
let entrySources=[],entryBackup=null;
function sourceChanged(origin){
 if(!origin)return false;
 try{if(localStorage.getItem(origin.key)===origin.raw)return false}catch{}
 s=null;activeSlot=null;nav('title');
 toast('進学元の記録または控えを確認できません。最新の記録を選び直してください。');
 return true;
}
const $=(sel)=>document.querySelector(sel), el=$('#app'), notice=$('#notice');
const openLogButton=$('#open-log'), logDialog=$('#conversation-dialog');
const sound=LabSound.create();
const awards=Awards.create();
// The dialog also retries pending awards when opened.
$('#awards-dialog').addEventListener('close',()=>{if(screen==='perks')render();});
const alumni=LabAlumni.create();
const memories=LabMemories.create();
let albumWarning=false;
function keepScenes(state){
 if(state&&!LabMemories.collect(state)&&!albumWarning){
   albumWarning=true;
   toast('思い出を保存できませんでした。ブラウザの空き容量を確認してください。');
 }
}
let alumniOrigin=null,alumniRow=null;
let displayedScene=null;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function decodeSave(raw){
 try{
   const a=(globalThis.LabSave||JSON).parse(raw);
   if(a?.schema!==1||!Number.isInteger(a.week)||a.week<0||a.week>52||typeof a.player?.name!=='string'||
      typeof a.phase!=='string'||!a.stats||!a.research||!a.flags||!a.bonds||!Array.isArray(a.history))return null;
   if(a.week===0 && (a.phase==='intro'||a.phase==='week') && !a.history?.length && a.energy===85) a.energy=100;
   if(a.phase==='master'){
     if(a.m?.v!==1||!Number.isInteger(a.m.w)||a.m.w<1||a.m.w>364||(a.m.w>104?!a.m.doc?.degree||!a.m.doc.career||!a.m.doc.funding:!!a.m.doc)||!Array.isArray(a.m.queue)||!Array.isArray(a.m.projects)||!Array.isArray(a.m.timeline))return null;
     return MX.refreshText(a);
   }
   return G.restore(a);
 }catch{return null;}
}
function refreshSlot(record){
 let raw;
 try{raw=localStorage.getItem(record.key);}catch{return false;}
 if(raw===record.raw)return false;
 if(record.temporary&&record.state){
   recoveries.push({number:record.number,state:record.state,imported:true,recovery:true});
 }
 record.raw=raw;
 delete record.pendingMaster;
 record.state=decodeSave(raw);
 record.temporary=false;
 return true;
}
let s=null, screen='title', tab='self', group='',category='',focusMember='',toastTimer;
let paperSelection=[];
let measurementDraft=null;
const infoTrail=[];
const masterTrail=[];
function masterInfo(page){
 if(page==='rest:bag')return 'bag';
 if(page==='status'||page==='roster'||page==='friends')return 'status';
 if(page.startsWith('member:'))return 'member';
 if(page.startsWith('notes'))return 'notes';
 if(page==='calendar'||/^year[1-7]$/.test(page))return 'calendar';
 return '';
}
function restoreConditions(values){
 if(!values||!el.querySelector('#mx-measurement'))return;
 const setup=MScience.measurementSetup(s,values);
 updateMasterFields(setup);
 for(const field of setup.controls){
   const idx=field.options.findIndex(o=>o.value===values[field.key]);
   const key='[data-measure-field="'+field.key+'"]';
   const select=el.querySelector('select'+key),radio=el.querySelector('input'+key+'[value="'+idx+'"]');
   if(select&&idx>=0)select.selectedIndex=idx;
   else if(radio)radio.checked=true;
 }
 markMeasurements(values);
 el.querySelector('#mx-measure-summary').innerHTML=MView.measurementSummary(MScience.measurementPlan(s,values),!!s.m.doc);
}
function openInfo(next,button,id){
 if(!['status','member','notebook','bag','calendar'].includes(screen))infoTrail.length=0;
 infoTrail.push({screen,scroll:window.scrollY??0,button,id});
 nav(next);
}
const sample={name:'',...Art.defaultStudent,personality:'好奇心旺盛',origin:'京都府'};
let draft={...sample};
const backgrounds=['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県','中国','韓国','台湾','インド','アメリカ','イギリス','ドイツ','フランス','オーストラリア','その他'];
const labels={study:'院試勉強',labEarly:'研究室に行く',research:'研究室',work:'バイト',shop:'買い物',rest:'休養'};
const icons={study:'book',labEarly:'flask',research:'flask',work:'case',shop:'bag',rest:'cup',notebook:'note',status:'users',calendar:'cal',bag:'bag'};
const paths={
 plot:'M3 3v18h18 M6 17l5-6 4 2 6-8 M6 15a1.4 1.4 0 1 0 .01 0 M11 9a1.4 1.4 0 1 0 .01 0 M15 11a1.4 1.4 0 1 0 .01 0 M21 3a1.4 1.4 0 1 0 .01 0',
 talk:'M3 4h18v13H3z M1 4h22 M12 17v3m-4 2 4-2 4 2 M7 13l3-4 4 3 3-5',
 thesis:'M6 3h9l4 4v4 M15 3v5h4 M6 3v18h5 M9 8h3 M9 12h5 M13 21l1-4 6-6 3 3-6 6-4 1 M18 13l3 3',
 book:'M3 5c4-1 6 0 9 2 3-2 5-3 9-2v14c-4-1-6 0-9 2-3-2-5-3-9-2z M12 7v14',flask:'M9 3h6m-5 0v6L4 19q-.6 2 2 2h12q2 0 2-2l-6-10V3 M7 15h10',case:'M3 8h18v12H3z M8 8V5h8v3 M3 12q9 5 18 0 M12 13v3',bag:'M4 8h16l1 13H3z M8 9V7a4 4 0 1 1 8 0v2',cup:'M3 9h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6z M17 10h2q4 0 2 4-1 2-4 2 M6 3v3m5-3v3',note:'M5 3h14v18H5z M8 3v18m3-12h5m-5 4h5',users:'M15 9a3 3 0 1 0-6 0 3 3 0 1 0 6 0 M5 21v-2c0-6 14-6 14 0v2 M18 5a3 3 0 0 1 0 6M20 14q3 1 3 5',cal:'M3 6h18v15H3z M7 3v6m10-6v6 M3 11h18m-14 4h2m3 0h2'};
const icon=k=>'<svg class="cmdicon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(paths[k]||paths.note)+'"/></svg>';
const btn=(act,label,cl='btn',id='',off=false)=>'<button type="button" class="'+cl+'" data-do="'+act+'" data-id="'+esc(id)+'"'+(off?' disabled':'')+'>'+label+'</button>';
const primary=(a,l,id)=>btn(a,l,'btn primary',id);
function toast(text){notice.textContent=text;notice.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>notice.classList.remove('show'),3200);}
function slotChanged(){
 if(!activeSlot||!refreshSlot(activeSlot))return false;
 s=activeSlot.state;
 nav('title');
 toast('別のタブでセーブされました。最新のデータを選び直してください。');
 return true;
}
function unsavedSlot(){
 if(activeSlot && activeSlot.temporary)return activeSlot;
 if(copying?.from.recovery)return copying.from;
 if(screen==='title'||screen==='perks'||screen==='backups'||copying)return recoveries[0]||slots.find(slot=>slot.temporary);
}
function showSaveStatus(){
 const slot=unsavedSlot();
 const banner=$('#save-warning');
 banner.hidden=!slot;
 const retry=$('#retry-save');
 retry.hidden=!!(slot?.recovery&&copying);
 retry.textContent=slot?.recovery?'別の枠に保存':'もう一度保存';
 if(slot?.recovery){
   const state=slot.state;
   const when=(state.m?MX.date(state.m.w):G.date(state.week))+' · '+MPerks.modeName(state.flags);
   $('#save-warning-text').textContent='別のタブでセーブ'+slot.number+'が変わりました。'+state.player.name+'（'+when+'）の未保存分はこのタブにだけ残っています。閉じる前にファイルに退避するか、別の枠に保存してください。';
   return;
 }
 if(slot?.pendingMaster?.expected!==undefined){
   try{
     if(localStorage.getItem('mslab.m2.'+slot.number)!==slot.pendingMaster.expected){
       $('#save-warning-text').textContent='修了時の控えが別のタブで変わったため、上書きを中止しました。今の進行をファイルに退避してから、別の枠へ読み込んでください。';
       return;
     }
   }catch{}
 }
 if(slot)$('#save-warning-text').textContent=(slot.pendingMaster?'修士修了時の記録を保護しています。':'')+'セーブ'+slot.number+'（'+MPerks.modeName(slot.state?.flags)+'）の進行を保存できませんでした。閉じる前にファイルに退避するか、空きを確保して再保存してください。';
}
function commitSlot(slot,state){
 slot.raw=MPerks.replaceMaster(slot.pendingMaster?.state,slot.number,()=>
   LabSave.write(slot.key,JSON.stringify(state),slot.raw),slot.pendingMaster?.expected);
 slot.state=state;
 delete slot.pendingMaster;
 slot.temporary=false;
 return true;
}
function writeSlot(slot){
 try{
   commitSlot(slot,slot.state);
 }catch{
   slot.temporary=true;
 }
 showSaveStatus();
 return !slot.temporary;
}
function finishCopy(message){
 nav('title');
 toast(message);
}
function startCopy(id){
 if(!MPerks.owned('copy'))return toast('「特典開放」でセーブデータのコピーを10 ptで開放できます。');
 const from=slots.find(slot=>slot.number===Number(id));
 if(!from?.state||from.raw===null||from.temporary)return;
 chooseDestination(from);
}
function chooseDestination(from){
 s=null;activeSlot=null;
 if(from.imported)slots.forEach(refreshSlot);
 copying={from,to:null,snapshot:new Map(slots.map(slot=>[slot,slot.raw]))};
 nav('copy');
}
const changedCopy='セーブデータが更新されました。記録を確認し、保存先を選び直してください。';
function graduationBackup(slot,b4=false){
 if(!(b4?MX.eligible(slot.state):MX.doctoralEligible(slot.state)))return null;
 const key=(b4?'mslab.b4.':'mslab.m2.')+slot.number,raw=localStorage.getItem(key);
 return {key,raw,state:decodeSave(raw)};
}
function backupNote(b4=false){
 try{
   entryBackup=graduationBackup(activeSlot,b4);
   if(!entryBackup||entryBackup.raw===null||entryBackup.raw===activeSlot.raw)return '';
   return '<p class="graduation-backup">'+(b4?'この枠で現行の卒研から進学すると、':'この枠で始めると、')+
     Hub.archiveNotice(entryBackup,activeSlot.state,ui,b4)+'</p>';
 }catch{return '<p>進学時の控えを読み込めません。保存設定を確認してください。</p>'}
}
function copyTo(id,confirmed){
 const {from,to,snapshot}=copying;
 if(!from.imported&&!MPerks.owned('copy'))return finishCopy('コピーの特典を確認できませんでした。');
 const target=slots.find(slot=>slot.number===Number(id));
 if(!target||target===from||target.temporary||from.temporary||(confirmed&&target!==to))return;
 if(from.recovery&&(target.number===from.number||!recoveries.includes(from)))return;
 const raw=from.recovery?JSON.stringify(from.state):from.imported?from.raw:snapshot.get(from),old=snapshot.get(target);
 let stored=raw;
 if(!confirmed&&old!==null){
   try{copying.backup=graduationBackup(target)}
   catch{return finishCopy('修了時の控えを確認できないため、上書きを中止しました。')}
   copying.to=target;
   nav('copy-confirm');
   return;
 }
 // Make a separate playthrough even when both saved strings already match.
 const state=decodeSave(raw);
 if(!state)return finishCopy('コピー元の記録を読み込めませんでした。');
 try{
   const backup=copying.backup;
   if((!from.imported&&localStorage.getItem(from.key)!==raw)||localStorage.getItem(target.key)!==old||
      (backup&&localStorage.getItem(backup.key)!==backup.raw))return finishCopy(changedCopy);
   // Replace the in-memory record only after both saves have succeeded.
   MPerks.replaceMaster(target.state,target.number,()=>{
     if(from.imported)stored=LabSave.write(target.key,raw,old);
     else{
       if(localStorage.getItem(from.key)!==raw||localStorage.getItem(target.key)!==old)throw Error('Save changed');
       localStorage.setItem(target.key,raw);
     }
   },backup?.raw);
 }catch{
   return finishCopy((from.imported?'読み込めませんでした。':'コピーできませんでした。')+'ブラウザの保存設定と空き容量を確認してください。');
 }
 target.raw=stored;
 target.state=state;
 if(from.recovery){
   recoveries.splice(recoveries.indexOf(from),1);
   return finishCopy('未保存の進行をセーブ'+target.number+'に保存しました。');
 }
 finishCopy((from.imported?'ファイルをセーブ'+target.number+'に読み込みました。':'セーブ'+from.number+'をセーブ'+target.number+'にコピーしました。'));
}
function compactLegacySlots(){
 let count=0,saved=0;
 for(const slot of slots){
   if(slot.temporary)continue;
   for(const key of [slot.key,'mslab.b4.'+slot.number,'mslab.m2.'+slot.number]){
     try{
       const raw=localStorage.getItem(key);
       if(!raw||!raw.startsWith('{')||!decodeSave(raw))continue;
       const packed=LabSave.write(key,raw,raw);
       if(packed===raw)continue;
       if(key===slot.key)refreshSlot(slot);
       count++;saved+=raw.length-packed.length;
     }catch{
       toast('圧縮できない記録がありました。次に進む前に保存状態をご確認ください。');return;
     }
   }
 }
 toast(count?count+'件を圧縮し、'+saved.toLocaleString('ja-JP')+'文字分の空きを作りました。':'追加で圧縮できる旧形式の記録はありません。');
}
function exportSlot(slot){
 if(!slot?.state)return;
 try{
   const blob=new Blob([LabSave.backup(slot.state)],{type:'application/json'});
   const a=document.createElement('a'),url=URL.createObjectURL(blob);
   a.href=url;
   a.download='Lab_save'+slot.number+'_'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'.json';
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 }catch{toast('ファイルを作成できませんでした。ブラウザの設定を確認してください。')}
}
function exportCurrentSlot(id){
 const slot=slots.find(r=>r.number===Number(id));
 if(!slot)return;
 // The storage notification can arrive after the click. Do not export a
 // different protagonist from the one on the button, or a stale snapshot.
 try{
   if(localStorage.getItem(slot.key)!==slot.raw){
     render();
     return toast('セーブデータが更新されました。書き出す記録を選び直してください。');
   }
 }catch{return toast('最新の記録を確認できません。ブラウザの保存設定を確認してください。')}
 exportSlot(slot);
}
$('#backup-now').addEventListener('click',()=>exportSlot(unsavedSlot()));
$('#backup-input').addEventListener('change',async e=>{
 const file=e.target.files?.[0];e.target.value='';
 const request=++importRequest;
 if(!file||screen!=='backups')return;
 try{
   if(file.size>64*1024*1024)throw Error();
   const contents=await file.text();
   if(request!==importRequest||screen!=='backups')return;
   const raw=LabSave.readBackup(contents),state=decodeSave(raw);
   if(!state)throw Error();
   chooseDestination({raw,state,imported:true});
 }catch{
   if(request===importRequest&&screen==='backups')toast('読み込めませんでした。このゲームで書き出したセーブファイルを選んでください。');
 }
});
function save(){
 if(slotChanged())return false;
 if(MX.eligible(s))s.flags.b4Date??=new Date().toLocaleDateString('ja-JP');
 const previous=activeSlot.state;
 if(previous!==s&&MX.doctoralEligible(previous)){
   activeSlot.pendingMaster={state:previous,expected:entryBackup?.raw};
   entryBackup=null;
 }
 activeSlot.state=s;
 if(writeSlot(activeSlot))keepScenes(s);
 return true;
}
$('#retry-save').addEventListener('click',()=>{
 const slot=unsavedSlot();
 if(!slot)return;
 if(slot.recovery){
   if(!copying)chooseDestination(slot);
   return;
 }
 if(refreshSlot(slot)){
   if(slot===activeSlot)s=slot.state;
   nav('title');
   toast('別のタブでセーブされました。最新のデータを選び直してください。');
   return;
 }
 if(writeSlot(slot)){
   if(screen==='perks')scanRecords();
   if(copying)nav('title');else render();
   if(!slot.pendingMaster)toast('セーブ'+slot.number+'（'+MPerks.modeName(slot.state?.flags)+'）に保存しました。');
 }
});
function readKey(){return Reading.conversation(s);}
// Only repeatable, previously seen lines can be advanced automatically.
// Keep prompts, research results, figures and all deadline notices visible.
function repeatLine(){
 const m=s?.m,q=m?.queue[0];
 if(!q||q.changes?.length||q.choices?.length||q.figure||q.measurements||q.comparison||q.diffraction||m.stage!=='acting'||q.actor!=='me')return null;
 if(!/^(?:base:|life:work:|sci:(?:read|prep|slides|improve)$)/.test(m.action?.id))return null;
 return JSON.stringify(['masters',m.lab,m.action.id,q.place,q.title,q.text]);
}
function nav(a){
 if(screen==='backups')importRequest++;
 if(a==='master'&&!masterPage){
  masterTrail.length=0;
  let advanced=false;
  while(Reading.shouldSkip(repeatLine())&&MX.respond(s,''))advanced=true;
  if(advanced&&!save())return;
 }
 while((a==='action'||a==='event')&&a===phase()&&Reading.shouldSkip(readKey())){
   // Keep previously read lines in this playthrough even when fast-forwarding them.
   displayedScene=null;
   Turns[a](s,ui);
   if(displayedScene)DialogueLog.record(s,displayedScene);
   const advanced=a==='action'?G.advance(s):G.choose(s,s.pending.choice.choices[0].id);
   if(!advanced)break;
   if(!save())return;
   a=phase();
 }
 if(a==='master'&&!masterPage&&s&&activeSlot&&!activeSlot.temporary&&
    globalThis.LabMargins?.offer(s,alumni.members)&&!save())return;
 if((a==='week'||a==='master'&&!masterPage)&&s&&activeSlot&&
    (s.flags.alumniVisit||MPerks.owned('reunion'))&&LabMemories.visit(s,alumni.members)){
   if(!save())return;
   a='reunion';
 }
 screen=a;render();window.scrollTo({top:0,behavior:'instant'});el.focus?.({preventScroll:true});
}
function phase(){
 if(!s)return 'title';
 if(s.phase==='shopping'){group='shop';category=s.pending.store;return 'group';}
 if(s.phase==='week' && s.itemInsight)return 'item-insight';
 if(s.phase==='theme' && proposedTheme())return 'theme-check';
 return s.phase==='resolving'?'event':s.phase;
}
function heading(k,text,withDate=false){
 const badge=withDate && s && !s.m?Hub.yearBadge(s.week):'';
 return '<div class="panel-head"><span class="eyebrow">'+badge+esc(k)+'</span><h2>'+esc(text)+'</h2></div>';
}
function back(label='戻る',a='home'){return btn(a,label,'btn back');}
const ui={esc,btn,primary,icon,labels,icons,epilogue:state=>alumni.ending(state,false,activeSlot?.temporary),masterBonus:state=>MPerks.masterSettings(state)+backupNote(true),doctoralBonus:lab=>MPerks.settings('doctor',lab,s.flags)+backupNote(),yearBadge:Hub.yearBadge,readingControl:()=>Reading.control(),logScene(scene){displayedScene=scene;}};
function selectField(key,label,values){return '<label class="field">'+label+'<select data-field="'+key+'">'+values.map(v=>'<option '+(draft[key]===v?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>';}
const expressionLabels={normal:'通常',wink:'ウインク',joy:'喜び',focus:'集中',worry:'困り顔',rest:'休息'};
function characterEditor(restyling=false){
 const options=Object.entries(expressionLabels).map(([id,label])=>
   '<label><input type="radio" name="preview-expression" value="'+id+'"'+(id==='normal'?' checked':'')+'><span>'+label+'</span></label>'
 ).join('');
 const portrait='<aside class="profile-preview"><canvas class="avatar avatar-large" data-person="draft" data-pose="normal" role="img" aria-label="主人公の立ち絵・通常"></canvas>'+
   '<strong id="nameview">'+esc(draft.name||'新しい4回生')+'</strong><p id="traitview">'+esc(Campus.personalities[draft.personality]?.description)+'</p>'+
   '<fieldset class="expression-picker"><legend>表情プレビュー</legend><div>'+options+'</div></fieldset></aside>';
 const selectedEye=Art.eyeNames.includes(draft.eyeShape)?draft.eyeShape:'標準';
 const eyePicker='<fieldset class="expression-picker eye-picker"><legend>目の形</legend><div>'+Art.eyeNames.map(shape=>
   '<label><input type="radio" name="eye-shape" data-field="eyeShape" value="'+shape+'"'+(selectedEye===shape?' checked':'')+'>'+
   '<span><canvas width="180" height="76" data-eye="'+shape+'" aria-hidden="true"></canvas>'+shape+'</span></label>'
 ).join('')+'</div></fieldset>';
 const hairField=selectField('hair','髪型',Art.hairNames);
 const outfitField=selectField('outfit','服装',Art.outfitNames);
 if(restyling)return '<section class="panel create-pane">'+heading('ステータス','見た目を変える',true)+'<div class="character-grid">'+portrait+
   '<div class="stack">'+eyePicker+'<div class="grid2">'+hairField+outfitField+'</div><div class="actions">'+back('戻る','appearance-cancel')+primary('appearance-apply','この姿にする')+'</div></div></div></section>';
 return '<section class="panel create-pane">'+heading('セーブ '+activeSlot.number+'　4月・配属前','主人公を決める')+'<div class="character-grid">'+portrait+
   '<div class="stack"><label class="field">名前<input data-field="name" autocomplete="off" maxlength="14" placeholder="研究室で呼ばれる名前" value="'+esc(draft.name)+'"></label>'+eyePicker+'<div class="grid2">'+
   selectField('gender','性別',['指定しない','女性','男性'])+selectField('origin','出身地',backgrounds)+hairField+
   selectField('color','髪色',['黒','こげ茶','赤茶','明るい茶','金','青','ピンク'])+outfitField+
   selectField('glasses','眼鏡',['なし','赤縁','黒縁'])+selectField('personality','性格',Object.keys(Campus.personalities))+'</div>'+MPerks.settings()+'<div class="actions">'+back('タイトルへ','title')+primary('enroll','この姿で配属')+'</div></div></div></section>';
}
function tutorialNotes(rows){
 return '<dl class="tutorial-notes">'+rows.map(([label,description])=>
   '<div><dt>'+esc(label)+'</dt><dd>'+esc(description)+'</dd></div>').join('')+'</dl>';
}
const introScenes={
 arrival:{title:'今日からここが自分の席',scene:'room',actor:'mio',pose:'wink',
   line:'あ、今日からやね。M1の朝岸です。窓際のあの机、空けといたよ。顔合わせまで、ちょっと実験室のぞいてみる？',
   next:'lab',button:'先輩と実験室へ'},
 lab:{title:'実験室のモニター',scene:'lab',actor:'mio',pose:'focus',
   line:'この線、試料を冷やしながら電気抵抗を測ってるんよ。……そろそろかな。ちょっと見てて。',
   next:'monitor',button:'モニターを見る'},
 monitor:{next:'surprise'},
 surprise:{title:'初めて見る超伝導',scene:'lab',actor:'self',partner:'mio',pose:'joy',
   line:'あっ、急に落ちた！　……これ、もうゼロですか？',next:'transition',button:'次へ'},
 transition:{title:'初めて見る超伝導',scene:'lab',actor:'mio',pose:'wink',
   line:'うん。今のところが超伝導転移。何回見ても、ここでちょっとほっとするんよね。',next:'lookingForward',button:'次へ'},
 lookingForward:{title:'初めて見る超伝導',scene:'lab',actor:'self',partner:'mio',pose:'joy',
   line:'教科書で見たグラフだ。自分で測ったら、もっとドキドキするんだろうな。',next:'meeting',button:'顔合わせへ'},
 meeting:{title:'研究室の顔合わせ',scene:'room',actor:'prof',pose:'normal',location:'学生部屋・顔合わせ',
   line:'固体量子研へようこそ。石川です。火曜の午後は、理論の皆さんと合同ゼミです。うちの院試は8月の第4週ですから、早めに過去問を見ておくといいですよ。',
   notes:[['進路・院試勉強','解けた問題も、誰かに説明してみると案外難しいものです。'],
     ['研究室・実験見学','実験を見てみたい人は、気軽に先輩に声をかけてください。']],
   next:'staff',button:'次へ'},
 staff:{title:'助教の固体量子先生',scene:'room',actor:'azusa',pose:'wink',location:'学生部屋・顔合わせ',
   line:'助教の固体量子です。測定室の奥にいることが多いので、見かけたら声をかけてね。今年の4回生を担当するTAの酒林さん、自己紹介をお願い。',
   next:'ta',button:'次へ'},
 ta:{title:'4回生担当のTA（ティーチングアシスタント）',scene:'room',actor:'haru',pose:'joy',location:'学生部屋・顔合わせ',
   line:'D1の酒林俊輔です。今年は僕がみんなのTAです。実験のことでも院試のことでも、気軽に聞きに来てな。まずは僕と一緒に論文を読もか。',
   notes:[['研究室・論文紹介','3回に分けて読んだら、気になった図をスライドにまとめよう。作るのに1週空けといてな。'],
     ['7月第1週','ゼミで論文を紹介してもらうよ。まずは図を一枚、自分の言葉で説明できたら十分やで。']],
   next:'alone',button:'自分の席に戻る'},
 alone:{title:'自分の席でひと息',scene:'room',actor:'self',pose:'normal',location:'顔合わせの後・自分の席',
   line:'ふう。名前、一度には覚えきれないな。……あ、机の引き出しに去年の過去問が入ってる。誰の字だろう。',
   button:'研究生活を始める'}
};
function currentIntro(){
 // The original save format numbered arrival, the lab visit and the meeting 0–2.
 const key=['arrival','lab','meeting'][s.intro]||s.intro;
 return Object.hasOwn(introScenes,key)?key:'arrival';
}
function intro(){
 const key=currentIntro();
 if(key==='monitor')return Monitor.scene(s,ui);
 const i=introScenes[key];
 return Turns.story(s,ui,{week:0,dateLabel:'4月・配属初日',title:i.title,scene:i.scene,
   actor:i.actor,partner:i.partner,pose:i.pose,text:i.line,
   location:i.location||(i.scene==='lab'?'低温実験室':'学生部屋'),
   detail:i.notes?tutorialNotes(i.notes):'',logNotes:i.notes,advance:i.button==='次へ',controls:primary('intro-next',i.button)});
}
function shell(content,overview=false){return Hub.shell(s,content,ui,overview);}
const researchGroups = {exp:['実験','flask'],analysis:['解析・文献','plot'],conference:['発表・ゼミ','talk'],thesis:['卒業論文','thesis']};
function categoryOf(id){
 if(id==='r:prep'||id.startsWith('r:measure:')||id==='campus:teacherLab')return 'exp';
 if(id==='r:compare'||/^r:(single|pair|slope|analysis|knight|t1rate|linewidth|t1t|splitT|splitH|literature)/.test(id))return 'analysis';
 if(id==='campus:seminar'||id==='campus:seminarStyle'||id==='r:slides'||id==='campus:lecture')return 'conference';
 if(id==='r:thesis')return 'thesis';
 if(id==='r:paper'||id.startsWith('r:submit:'))return 'paper';
 return 'social';
}
function gainLine(text){
 if(!text)return '';
 return '<span class="gain-preview">'+text.split('　').filter(Boolean).map(v=>'<span>'+esc(v)+'</span>').join('　')+'</span>';
}
function usesResearchStyle(){
 return group==='research' && s.research.usePersonalStyle===true;
}
function approachControl(id){
 const info=Research.styleInfo(s,id);
 if(!info)return '';
 return Views.researchApproach({action:'research-style',key:s.player.personality,on:usesResearchStyle(),
   note:info.detail,method:id==='r:literature'?'':info.label});
}
function optionButton(o,showGains=true){
 const reason=o.disabled||(s.week+(o.weeks||1)>52?'年度内に終えられません':'');
 const opener='<button type="button" class="option pick-select'+(group==='research'?' research-option':'')+'" data-do="pick" data-id="'+esc(o.id)+'"'+(reason?' disabled':'')+'>';
 const title='<span class="option-title"'+Campus.rankAttr(/^campus:(visit|help):/.test(o.id)?o.id.split(':')[2]:undefined)+'>'+esc(o.label)+'</span>';
 const lock=reason?'<small class="availability">'+esc(reason)+'</small>':'';
 if(group==='research'){
   const chance=o.chance?'<strong class="research-chance">'+esc(o.chance)+'</strong>':'';
   const method=usesResearchStyle() && Research.styleInfo(s,o.id);
   const data=(o.facts||[]).map(fact=>'<span>'+esc(fact)+'</span>').join('');
   return opener+title+'<span class="research-cost">'+chance+'<b>所要 '+(o.weeks||1)+'週</b></span>'+
     (method?'<span class="research-choice-note">'+esc(method.label)+'</span>':'')+
     (data?'<span class="research-data">'+data+'</span>':'')+lock+'</button>';
 }
 const facts=[...(o.chance?[o.chance]:[]),...(o.facts||[]),(o.weeks||1)+'週'];
 return opener+title+(showGains?gainLine(o.gains):'')+'<span class="option-facts">'+facts.map(esc).join(' · ')+'</span>'+lock+'</button>';
}
function researchRate(option){
 const [value,note='']=(option.chance||'').split('（');
 return {value,note:note.replace(/）$/,'')};
}
function rateHeading(value){
 if(value?.startsWith('成功率 '))return '<span>成功率</span><strong>'+esc(value.slice(4))+'</strong>';
 return '<span>'+esc(value||'測定と解析の見通し')+'</span>';
}
// Each check answers "what if I changed just this setting?". Keep the
// original inputs alive so using arrow keys doesn't drop keyboard focus.
function markMeasurements(values){
 const model=screen==='master'?MScience:Research;
 for(const field of model.measurementSetup(s,screen==='master'?values:undefined)?.controls||[]){
   const controls=el.querySelectorAll('[data-measure-field="'+field.key+'"]');
   const select=controls[0]?.tagName==='SELECT'?controls[0]:null;
   field.options.forEach(({value,label},i)=>{
     const blocked=screen==='master'&&field.key==='field'&&values.mode==='mag'&&value===0;
     const done=!blocked&&model.measurementCount(s,{...values,[field.key]:value})>0;
     if(select){
       select.options[i].disabled=blocked;
       select.options[i].textContent=label+(done?'　✓':'');
       if(values[field.key]===value)select.classList.toggle('measured',done);
     }else{
       controls[i].classList.toggle('measured',done);
       controls[i].setAttribute('aria-label',label+(done?'、測定済み':''));
     }
   });
 }
}
// Read the live form, preserving focus when a single condition changes.
function updateMasterFields(setup){
 const fields=setup?.controls.find(f=>f.key==='field');
 if(!fields)return;
 const select=el.querySelector('select[data-measure-field="field"]');
 if(!select)return;
 const i=select.selectedIndex;
 if(fields.options.length!==select.options.length){
   select.innerHTML=fields.options.map(({label},k)=>'<option value="'+k+'">'+esc(label)+'</option>').join('');
   select.selectedIndex=Math.max(0,Math.min(i,fields.options.length-1));
 }else fields.options.forEach((o,k)=>{select.options[k].textContent=o.label;select.options[k].disabled=false;});
}
function masterSelection(changed){
 let setup=MScience.measurementSetup(s);
 if(!setup||!el.querySelector('#mx-measurement'))return null;
 const modeControl=setup.controls.find(f=>f.key==='mode');
 if(modeControl){
   const radio=el.querySelector('input[data-measure-field="mode"]:checked');
   const mode=radio&&modeControl.options[Number(radio.value)]?.value;
   if(mode)setup=MScience.measurementSetup(s,{mode});
   if(changed==='mode')updateMasterFields(setup);
 }
 const values={...setup.defaults};
 for(const field of setup.controls){
   const key='[data-measure-field="'+field.key+'"]';
   const input=el.querySelector('select'+key+',input'+key+':checked');
   const choice=input&&field.options[Number(input.value)];
   if(!choice)return null;
   values[field.key]=choice.value;
 }
 return values;
}
function measurementSummary(option,count){
 const rate=researchRate(option);
 const badge=count?'<b class="measure-complete">✓ 測定済み'+(count>1?'（'+count+'回）':'')+'</b>':'<b class="measure-new">未測定</b>';
 const range=option.settings.rangeTest?'<small>'+(option.settings.fixedRange?'固定レンジで確認':'自動レンジ')+'</small>':'';
 return '<div class="measure-summary-data"><div class="measure-rate">'+rateHeading(rate.value)+'<small>所要 '+esc(option.weeks)+'週</small>'+badge+'</div>'+
   range+(option.sampleHint?'<div class="research-choice-facts">'+esc(option.sampleHint)+'</div>':'')+'</div>';
}
function measurementChoices(){
 const plan=WeekEvents.researchPlan(s);
 const mentor=Research.measureAdvice(s);
 const choices=[];
 for(const [key,label,target] of [['plan','中間発表で相談した条件',plan],['mentor','先輩と相談した条件',mentor]]){
   if(!target?.settings || target.done)continue;
   const command=Research.measurementCommand(s,target.settings);
   if(!command || command.disabled)continue;
   const same=choices.find(c=>c.command.id===command.id);
   if(same)same.label='中間発表と先輩への相談で決めた条件';
   else choices.push({key,label,command});
 }
 return choices;
}
function conditionPresets(choices,selected){
 if(!choices.length)return '';
 return '<div class="experiment-presets" role="group" aria-label="相談した条件を呼び出す">'+choices.map(({key,label,command})=>
   '<button type="button" data-do="recall-settings" data-id="'+key+'" data-command="'+esc(command.id)+'" aria-pressed="'+(command.id===selected)+'">'+
   '<b>'+label+'</b><span>'+esc(command.settings.label)+(Research.measurementCount(s,command.settings)?'　✓ 測定済み':'')+'</span></button>').join('')+'</div>';
}
function showMeasurement(values){
 // A pre-update preset may refer to a second specimen. Leaving that exact
 // preset restores the current specimen without exposing a sample selector.
 if(s.research.topic==='nmr' && values.sample==='B' && !Research.measurementCommand(s,values)){
   values={...values,sample:Research.measurementSetup(s).defaults.sample};
 }
 measurementDraft={game:s,week:s.week,values:{...values}};
 const option=Research.measurementCommand(s,values,usesResearchStyle());
 const count=Research.measurementCount(s,option.settings);
 markMeasurements(values);
 el.querySelector('#measurement-summary').innerHTML=measurementSummary(option,count);
 const button=el.querySelector('.research-menu [data-do="pick"]');
 button.dataset.id=option.id;
 button.textContent=count?'この条件で再測定する':'この条件で測定する';
 button.disabled=Boolean(option.disabled);
 for(const preset of el.querySelectorAll('[data-do="recall-settings"]'))preset.setAttribute('aria-pressed',String(preset.dataset.command===option.id));
}
function measurementMenu(joint){
 const setup=Research.measurementSetup(s), presets=measurementChoices();
 if(measurementDraft?.game!==s || measurementDraft.week!==s.week){
   const plan=presets.find(c=>c.key==='plan');
   measurementDraft={game:s,week:s.week,values:{...(plan?.command.settings||setup.defaults)}};
 }
 const values=measurementDraft.values;
 const option=Research.measurementCommand(s,values,usesResearchStyle());
 const count=Research.measurementCount(s,option.settings);
 const fields=setup.controls.map(field=>Views.measurementControl(field,values[field.key])).join('');
 const previous=back('研究室の行動へ','research-back');
 return shell('<section class="panel research-menu"><header class="notebook-heading">'+heading('実験','測定条件を決める')+previous+'</header>'+approachControl(option.id)+
   conditionPresets(presets,option.id)+'<div class="measure-grid">'+fields+'</div>'+
   '<div class="measure-summary" id="measurement-summary" role="status" aria-atomic="true">'+measurementSummary(option,count)+'</div>'+
   '<div class="actions measure-commit">'+btn('pick',count?'この条件で再測定する':'この条件で測定する','btn primary',option.id,Boolean(option.disabled))+'</div>'+(joint?'<div class="option-list">'+optionButton(joint)+'</div>':'')+'</section>');
}
function groupedResearchOptions(options){
 const renderChoices=list=>Hub.researchChoices(list,{esc,btn,preview:o=>o.outputs?'':Views.researchPreview(s,o),action:'pick',analysis:category==='analysis',inlineRates:true});
 if(category!=='analysis')return renderChoices(options);
 const measurements=options.filter(o=>o.outputs?.length && !o.disabled);
 const primary=measurements.find(o=>o.outputs.includes('single'))||measurements[0];
 const others=measurements.filter(o=>o!==primary);
 const support=options.filter(o=>!o.outputs && (!o.disabled||o.id==='r:analysis'));
 return (primary?renderChoices([primary]):'')+
   (others.length?'<details class="research-backlog"><summary>ほかの測定を解析（'+others.length+'件）</summary>'+renderChoices(others)+'</details>':'')+
   renderChoices(support);
}
function paperDeadlineNotice(journals=false){
 if(s.research.submitted)return '';
 const weeks=52-s.week;
 const thesisOwed=!s.research.thesis && !s.flags.delivered;
 const notes=[];
 if(s.research.paper && !thesisOwed && weeks<=3){
   return '<p class="note"><strong>年度末までの予定</strong>　'+esc(Research.manuscriptAdvice(s).text)+'</p>';
 }
 if(thesisOwed && weeks>=2 && weeks<=4){
   if(journals && weeks===2)notes.push('今週投稿すると、卒論の執筆に必要な2週間を確保できません。');
   if(!journals)notes.push(weeks===4?'卒論にも2週間必要です。今から論文を書くと、年度内の投稿には間に合いません。':
     '今から論文を書くと、卒論の執筆に必要な2週間を確保できません。');
 }
 if(journals){
   if(weeks===1)notes.push('今年度の投稿は今週までです。');
 }else if(weeks===1)notes.push('今年度はあと1週間。執筆や推敲には2週間必要です。');
 else if(weeks===2 && !thesisOwed)notes.push('今から書き始めると、年度内にできるのは原稿の完成までです。');
 else if(!notes.length)notes.push('執筆・推敲は各2週間、投稿は1週間。年度内の投稿を目指すなら、'+(weeks===3?'今週が書き始める最後の機会です。':'3月第2週までに書き始めましょう。'));
 return notes.length?'<p class="note"><strong>年度末までの予定</strong>　'+notes.join('')+'</p>':'';
}
function paperMenu(all){
 const r=s.research;
 const hasManuscript=r.paper>0;
 const journals=category==='journals' && hasManuscript;
 const writing=all.find(o=>o.id==='r:paper');
 const publication=r.submitted?Views.submissionStatus(s):null;
 const state=publication?esc(publication.summary)+'　'+esc(publication.hint):r.paper?'現在の原稿　論文 Lv.'+r.paper:
   writing.disabled?esc(writing.disabled):'執筆に使う図を3〜6枚選べます。';
 const edition=r.paperEdition && !r.submitted ?
   '投稿には原稿の図を使います。図を差し替えるなら、先に推敲してください。':'';
 const choices=r.submitted ? btn('submitted-paper','<span class="option-title">'+(publication.note?'編集部の返事と原稿を見る':'投稿した原稿を見る')+'</span><span class="research-data">'+esc(r.journal||'投稿先')+'　論文 Lv.'+esc(r.paper)+'</span>','option research-option'):
   journals?all.filter(o=>o.id.startsWith('r:submit:')).map(o=>optionButton(o)).join(''):
   optionButton(writing)+
   btn('category','<span class="option-title">投稿先を選ぶ</span>'+
     (hasManuscript?'<span class="research-data">投稿に1週間</span>':'<small class="availability">先に論文を書き上げてください。</small>'),
     'option research-option','journals',!hasManuscript);
 const previous=journals?btn('category','論文に戻る','btn back','paper'):back('研究室の行動へ','research-back');
 return shell('<section class="panel"><header class="notebook-heading">'+heading('研究室',journals?'投稿先を選ぶ':'論文')+previous+'</header>'+
   '<p class="note">'+state+(journals?'　文献読解力 '+s.stats.read:'')+(edition?'　'+edition:'')+'</p>'+
   Views.levelReason((r.submission||r.paperEdition)?.levelReason)+paperDeadlineNotice(journals)+'<div class="option-list">'+choices+'</div><div class="actions">'+previous+'</div></section>');
}
function shoppingPage(options){
 const store=Campus.stores.find(candidate=>candidate.id===category);
 if(!store)return Hub.week(s,ui,'shop');
 const offers=options.flatMap(o=>{
   const item=Campus.items.find(x=>'campus:buy:'+x.id===o.id);
   if(!Campus.stockedAt(store.id,item))return [];
   return [{id:o.id,name:item.name,description:o.desc,price:item.price,total:o.purchase.total,
     note:o.purchase.discounts.join('・'),disabled:o.disabled}];
 });
 const notice=(s.week===WeekEvents.weeks.graduation?'<p class="note">今年度の最終週です。今買った品は年度内には使えません。</p>':'')+
   (store.id==='bookstore'&&WeekEvents.nextExam(s)?.week===s.week?
    '<p class="exam-book-thought">'+esc(s.player.name)+'「今週は院試だ。今から参考書を買っても、試験までに読む時間はなさそうだな……」</p>':'');
 return Hub.storePage(s,ui,store.id,offers,notice);
}
const b4Lab=()=>s.week<WeekEvents.weeks.theme?'labEarly':'research';
function labRows(all){
 if(group==='labEarly'){
   const rows=[['lab:exp','実験見学','flask','先輩を訪ねる']];
   const ta=Campus.taPlan(s);
   if(ta.time>0||ta.remaining)rows.push(['lab:circle',ta.time>0?'論文紹介':'論文輪読','book',ta.status]);
   if(all.some(o=>o.id==='campus:lecture'))rows.push(['lab:lecture','集中講義','note','講義に出る']);
   return rows;
 }
 const r=s.research,unread=r.raw.filter(d=>!r.graphs.some(g=>g.key==='single:'+d.id)).length;
 const additional=all.filter(o=>!o.disabled && o.outputs?.length && !o.outputs.includes('single')).length;
 return [
  ['lab:exp','実験','flask',r.prepared?'測定条件を選ぶ':'測定準備'],
  ['lab:analysis','解析・文献','plot',unread?'未解析 '+unread+'件':additional?'追加解析 '+additional+'件':'作図済み '+r.graphs.length+'枚'],
  ['lab:paper','論文','book',r.submitted?Views.submissionStatus(s).label:'執筆・投稿'],
  ['lab:conference','発表・ゼミ','talk','資料 Lv.'+r.slides],
  ['lab:thesis','卒業論文','thesis',s.flags.delivered?'提出済み':r.thesis?'執筆済み':'執筆・提出']
 ];
}
// Keep the old simulation categories for costs, fatigue and story triggers.
// A meeting is still an outing, even though its button has moved to 交流.
function actualGroup(id){
 if(group==='social')return id.startsWith('campus:meet:')?'rest':b4Lab();
 return group;
}
function socialChoices(){
 const lab=G.options(s,b4Lab()).filter(o=>/^campus:(lounge|visit:|consult:|help:)/.test(o.id));
 const friends=G.options(s,'rest').filter(o=>o.id.startsWith('campus:meet:'));
 const partner=o=>o.id.split(':')[2]===s.flags.partner;
 return [...lab,...friends.filter(o=>!partner(o)),...friends.filter(partner)];
}
function choicePanel(title,list,previous,lead=''){
 const choices=list.map(o=>{
   const actor=/^campus:(visit|help|consult|meet):/.test(o.id)?o.id.split(':')[2]:undefined;
   const name=(actor&&actor===s.flags.partner?'恋人の':'')+o.label;
   const detail=[...(o.facts||[]),o.gains].filter(Boolean).map(esc).join('　');
   return btn('pick','<strong><span'+Campus.rankAttr(actor)+'>'+esc(name)+'</span><i>'+(o.weeks||1)+'週間</i></strong>'+
     (detail?'<span>'+detail+'</span>':'')+(o.disabled?'<small>'+esc(o.disabled)+'</small>':''),
     'mx-btn mx-action',o.id,!!o.disabled);
 }).join('');
 return shell('<div class="mx"><section class="mx-page"><div class="mx-bar"><h2>'+esc(title)+'</h2>'+previous+'</div>'+lead+
   (choices?'<div class="mx-options">'+choices+'</div>':'')+'</section></div>');
}
function undergraduatePresentations(list){
 const choices=rows=>'<div class="option-list">'+rows.map(o=>optionButton(o)).join('')+'</div>';
 const day=WeekEvents.weeks.conference,booked=s.flags.conference&&s.week<=day;
 const meetings=booked?Hub.meetingCard(esc,{date:G.date(day),name:'日本物理学会',role:'発表',topic:s.flags.conferenceTitle,
   status:s.research.slides&&!s.research.retakeSlides?'発表資料あり':'発表資料を準備しよう。'}):
   '<p class="meetings-empty">参加予定の会議はありません。</p>';
 return Hub.presentationMenu(ui,{slides:s.research.slides,count:booked?1:0,lecture:list.some(o=>o.id==='campus:lecture'),
   talk:choices(list.filter(o=>o.id==='r:slides')),seminar:choices(list.filter(o=>o.id!=='r:slides')),meetings});
}
function groupPage(){
 const all=G.options(s,group,usesResearchStyle());
 if(group==='shop')return shoppingPage(all);
 if(group==='rest'&&!category)return Hub.week(s,ui,'rest');
 if(group==='rest'||group==='work'){
   return choicePanel(group==='work'?'バイト':'休養',all.filter(o=>!o.id.startsWith('campus:meet:')),btn('group','戻る','btn back','rest'));
 }
 if(group==='social')return choicePanel('交流',socialChoices(),back());
 if(group==='study'){
   const studyAdvice=WeekEvents.examAdvice(s),peer=studyAdvice?G.studyPartner(s.week):null;
   if(peer)ui.logScene({menuLine:true,week:s.week,title:'院試勉強',lines:[{speaker:peer.name,text:studyAdvice}]});
   const notice=all.length?(peer?'同期の'+esc(peer.name)+'「'+esc(studyAdvice)+'」':''):
     s.route?'進学先　'+({home:'固体量子研（本学）',nov:'マクロ量子研（他大学）',feb:'量子ビーム研（本学）'})[s.route]:'今年度の院試はすべて終わった。';
   return choicePanel(all.length?'進路・院試勉強':'進路',all,back(),(notice?'<p class="note">'+notice+'</p>':'')+
     (s.examLog||[]).map(x=>'<p class="note">'+esc(G.date(x.week))+'　'+(x.success?'合格':'不合格')+'</p>').join(''));
 }
 if(!category)return Hub.week(s,ui,'lab',labRows(all));
 const previous=back('研究室の行動へ','research-back');
 if(group==='labEarly'){
   if(category==='circle'){
     const ta=Campus.taPlan(s);
     const note='<p class="note"><b>TA　酒林 俊輔</b>　'+(ta.time>0?'7月第1週に発表':'輪読の続き')+'<br>'+esc(ta.hint)+'</p>';
     const preview=ta.slide?'<figure class="end-figure"><figcaption><span>論文紹介　スライド Lv.1</span><strong>'+esc(Campus.taFigure.name)+'</strong></figcaption>'+Views.chart(Campus.taFigure)+'</figure>':'';
     return choicePanel(ta.time>0?'論文紹介':'論文輪読',all.filter(o=>/^campus:(circle|taSlide):/.test(o.id)),previous,note+preview);
   }
   const prefix={exp:'campus:visit:',lecture:'campus:lecture'}[category];
   return choicePanel(({exp:'実験見学',lecture:'集中講義'})[category],all.filter(o=>o.id.startsWith(prefix)),previous);
 }
 if(category==='paper'||category==='journals')return paperMenu(all);
 const list=all.filter(o=>categoryOf(o.id)===category);
 if(category==='exp'&&s.research.prepared)return measurementMenu(list.find(o=>o.id==='campus:teacherLab'));
 if(category==='exp'||category==='analysis'){
   const options=category==='exp'?list.filter(o=>o.id==='r:prep'||o.id==='campus:teacherLab'):list;
   return shell('<section class="panel research-menu"><header class="notebook-heading">'+heading('研究室',researchGroups[category][0])+previous+'</header>'+
     approachControl(category==='exp'?'r:prep':'r:literature')+groupedResearchOptions(options)+'</section>');
 }
 return shell('<section class="panel"><header class="notebook-heading">'+heading('研究室',researchGroups[category][0])+previous+'</header>'+
   (category==='conference'?undergraduatePresentations(list):'<div class="option-list">'+list.map(o=>optionButton(o)).join('')+'</div>')+
   (category==='thesis'&&G.canHandIn(s)?'<div class="actions">'+primary('hand-in','卒論を提出する')+'</div>':'')+
   '<div class="actions">'+previous+'</div></section>');
}
function comparisonPicker(){
 const nmr=s.research.topic==='nmr';
 const rows=Research.comparisonSources(s);
 const choices=rows.map(({item,kind,graph})=>{
   const waiting=nmr && !rows.some(row=>row.kind===kind && row.item.id!==item.id);
   const tesla=Research.fieldOf(item), field=item.fieldLabel||(tesla===0?'ゼロ磁場':tesla+' T');
   const sample=Research.sampleLabel(s.research,item.sample);
   const recorded=(item.label||'').replace(/（測定\d+）$/u,'');
   const details=[recorded,recorded.includes(sample)?'':sample,recorded.includes(field)?'':field].filter(Boolean);
   const quantity={knight:'ナイトシフト K(T)',t1rate:'1/T₁(T)',single:'単独図'}[kind];
   const preview=nmr?'<span class="research-preview research-preview-plot">'+Views.chart(graph,true)+'</span>':Views.researchPreview(s,{id:'r:single:'+item.id,preview:graph});
   return '<label class="comparison-source"><input name="comparison-source" type="checkbox" data-kind="'+kind+'"'+(waiting?' disabled data-waiting="1"':'')+' value="'+esc(item.id)+'">'+
     '<span class="comparison-source-copy"><span class="comparison-source-title"><strong>測定'+esc(item.id)+'</strong>'+
     '<span>'+quantity+' '+Views.levelBadge(graph.level)+'</span></span><small>'+
     esc(details.join('・'))+(waiting?'　同じ種類の解析図がもう1件必要です。':'')+'</small></span>'+preview+'</label>';
 }).join('');
 const legend=nmr?'K(T) 同士、または1/T₁(T) 同士で2〜5件を選ぶ':'個別に解析した測定から2〜5件を選ぶ';
 return '<section class="panel comparison-picker"><header class="notebook-heading">'+heading('データ解析','比較図を作る',true)+back('データ解析に戻る','comparison-cancel')+'</header>'+
   approachControl('r:compare')+'<h3 class="research-rate-heading" id="comparison-rate"></h3>'+
   '<fieldset><legend>'+legend+'</legend><div class="comparison-sources">'+choices+'</div></fieldset>'+
   '<div class="comparison-review"><div id="comparison-status" role="status" aria-atomic="true"></div><div class="actions">'+
   back('データ解析に戻る','comparison-cancel')+btn('comparison-commit','比較する','btn primary','',true)+'</div></div></section>';
}
function updateComparison(){
 const sources=Array.from(el.querySelectorAll('input[name="comparison-source"]'));
 const ids=sources.filter(input=>input.checked).map(input=>Number(input.value));
 const count=ids.length, option=Research.comparisonOption(s,ids,s.week,usesResearchStyle());
 const selectedKind=sources.find(input=>input.checked)?.dataset?.kind;
 for(const input of sources)input.disabled=Boolean(input.dataset?.waiting) || (!input.checked && (count>=5 || Boolean(selectedKind && input.dataset.kind!==selectedKind)));
 const rate=researchRate(option);
 el.querySelector('#comparison-rate').innerHTML=rateHeading(rate.value)+(rate.note?'<small>'+esc(rate.note)+'</small>':'');
 const status=el.querySelector('#comparison-status');
 status.innerHTML='<div class="comparison-result"><div class="comparison-facts"><strong>'+count+'件選択中</strong>'+
   (option.level?'<span>比較図の基準 '+Views.levelBadge(option.level)+'</span>':'')+
   '<span>所要 '+esc(option.weeks)+'週</span></div>'+(count>=2 && !option.disabled?Views.researchPreview(s,option):'')+'</div>'+
   (option.disabled?'<p>'+esc(count<2?'あと'+(2-count)+'件選ぶと比較できます。':option.disabled)+'</p>':
     count===5?'<p>別の測定を選ぶには、チェックを1件外してください。</p>':'');
 el.querySelector('[data-do="comparison-commit"]').disabled=Boolean(option.disabled);
 return option;
}
function paperPicker(){
 const graphs=s.research.graphs, preview=Research.paperPreview(s,paperSelection);
 const count=paperSelection.length;
 const choices=graphs.map((graph,index)=>{
   const pos=paperSelection.indexOf(graph.key);
   const label='ノート図'+(index+1);
   const blocked=pos<0 && (Research.paperConflict(s,[...paperSelection,graph.key]) || (count>=6?'6枚を選択済み':''));
   const sourceIds=graph.sourceIds || String(graph.key || '').split(':').slice(1).filter(id=>/^\d+$/.test(id)).map(Number);
   const conditions=graph.kind==='phase' || graph.key?.startsWith('single:')?[]:sourceIds.map(id=>s.research.raw.find(raw=>raw.id===id)?.label?.replace(/（測定\d+）$/u,''))
     .filter(label=>label && !graph.name.includes(label));
   const detail=[Views.figureType(graph),...new Set(conditions)].join(' · ');
   return '<button type="button" class="paper-figure" data-do="paper-toggle" data-id="'+index+'" aria-pressed="'+(pos>=0)+'"'+
     (blocked?' disabled':'')+'><span class="paper-figure-top"><span>'+label+'</span>'+Views.levelBadge(graph.level)+'</span>'+
     Views.chart(graph,true)+'<strong>'+esc(graph.name)+'</strong><span class="paper-figure-detail">'+esc(detail)+'</span><span class="paper-figure-action">'+
     (blocked?esc(blocked):pos<0?'＋ 選ぶ':'✓ 原稿の図'+(pos+1))+'</span></button>';
 }).join('');
 const ordered=paperSelection.map((key,pos)=>{
   const index=graphs.findIndex(g=>g.key===key), graph=graphs[index];
   const move=(step,caption,disabled)=>'<button type="button" class="paper-move" data-do="paper-move" data-id="'+index+'" data-step="'+step+
     '" aria-label="原稿の図'+(pos+1)+'を'+caption+'"'+(disabled?' disabled':'')+'>'+caption+'</button>';
   return '<li><span class="paper-position">図'+(pos+1)+'</span><span class="paper-name">'+esc(graph.name)+
     '<small>ノート図'+(index+1)+' · Lv.'+esc(graph.level)+'</small></span><span class="paper-moves">'+
     move(-1,'前へ',pos===0)+move(1,'後へ',pos===count-1)+'</span></li>';
 }).join('');
 const level=preview.valid?(preview.allLow?'差し戻しの見込み':'論文 Lv.'+preview.level):count<3?'あと'+(3-count)+'枚':'組み合わせを確認';
 const reason=count>=3?preview.reason:'';
 const draft=s.research.paper?'推敲':'執筆';
 return '<section class="panel paper-picker"><header class="notebook-heading">'+heading(draft+' · 2週間','論文に載せる図を選ぶ',true)+back('選択をやめて戻る','paper-cancel')+'</header>'+paperDeadlineNotice()+
   (s.research.paper?'<p class="note">推敲には最新の図を使います。今の原稿は、書き直しが終わるまでそのままです。</p>':'')+
   '<p>研究ノートから図を3〜6枚選んでください。並び順はあとで変えられます。</p>'+
   '<div class="paper-columns"><section class="paper-source"><h3>研究ノートの図</h3>'+
   '<button type="button" data-do="paper-review" class="paper-mobile-status">選択 '+count+'枚 · '+esc(level)+'<span>原稿順を確認</span></button><div class="paper-grid">'+choices+
   '</div></section><section class="paper-draft" id="paper-order"><h3 tabindex="-1">原稿の図 <small>'+count+' / 6枚</small></h3>'+
   (ordered?'<ol class="paper-order">'+ordered+'</ol>':'<p class="paper-empty">選んだ図がここに並びます。</p>')+
   '<div class="paper-level-preview" aria-live="polite"><strong>'+(preview.valid && !preview.allLow?'完成予定　':'')+esc(level)+'</strong>'+
   Views.levelReason(preview.levelReason)+
   (preview.seriesLabel?'<p>'+esc(preview.seriesLabel)+'</p>':preview.seriesNote?'<p>'+esc(preview.seriesNote)+'</p>':'')+
   (preview.nextHint?'<p class="paper-reading-limit">'+esc(preview.nextHint)+'</p>':'')+'</div>'+
   (reason?'<p class="availability">'+esc(reason)+'</p>':'')+
   '<div class="actions">'+btn('paper-commit','この図で'+draft+'する（2週）','btn primary','',!preview.valid||Boolean(reason))+
   back('選択をやめて戻る','paper-cancel')+'</div></section></div></section>';
}
function editPaperSelection(button){
 if(screen!=='paper-picker'||s.phase!=='week')return;
 const index=Number(button.dataset.id), key=s.research.graphs[index]?.key;
 if(!key)return;
 const pos=paperSelection.indexOf(key), action=button.dataset.do;
 if(action==='paper-toggle'){
   if(pos>=0)paperSelection.splice(pos,1);
   else if(paperSelection.length<6 && !Research.paperConflict(s,[...paperSelection,key]))paperSelection.push(key);
 }else{
   const step=Number(button.dataset.step), next=pos+step;
   if(pos<0 || Math.abs(step)!==1 || next<0 || next>=paperSelection.length)return;
   [paperSelection[pos],paperSelection[next]]=[paperSelection[next],paperSelection[pos]];
 }
 render();
 const buttons=Array.from(el.querySelectorAll('button[data-id="'+index+'"]'));
 const same=buttons.find(b=>b.dataset.do===action && b.dataset.step===button.dataset.step && !b.disabled);
 (same||buttons.find(b=>!b.disabled))?.focus({preventScroll:true});
}
function perform(id){
 if(screen!=='group'||(s.phase!=='week'&&!(s.phase==='shopping'&&group==='shop')))return;
 if(id==='r:compare'){
   if(group==='research' && category==='analysis' && G.options(s,group,usesResearchStyle()).some(o=>o.id===id && !o.disabled))nav('comparison-picker');
   return;
 }
 if(id==='r:paper'){
   paperSelection=Research.previousPaperFigures(s);
   nav('paper-picker');return;
 }
 if(group==='shop' && !Campus.stockedAt(category,Campus.items.find(item=>'campus:buy:'+item.id===id)))return;
 const styled=usesResearchStyle() && Boolean(Research.styleInfo(s,id));
 if(!G.start(s,actualGroup(id),id,undefined,styled)){
   toast('今週は予定が合いません。ほかの行動を選んでください。');nav('group');return;
 }
 if(group==='shop'){
   s.pending.store=category;
   if(s.phase==='action')G.advance(s);
 }
 if(save())nav(phase());
}
const themeGuide=[
 {title:'半年かけて、何を調べよう？',actor:'prof',
   line:'卒研のテーマを三つ考えてきたよ。先輩が測定方法を確かめてくれたテーマなら、早めにデータが取れると思う。手探りで進める研究も、苦労するぶん腕は上がるよ。',
   notes:[['自分で提案する','春に見たデータで、何か気になったことはある？　そこから一緒にテーマを考えてもええよ。']],
   button:'酒林さんに研究の進め方を聞く'},
 {title:'最初のグラフができるまで',actor:'haru',
   line:'春に見た、抵抗がすとんと落ちるグラフ、覚えてる？　今度は自分で測ったデータを、あんなふうに図にしてみよか。',
   notes:[['実験と解析','まずは実験の準備やね。何を変えて測るか決めたら、測定して、データを解析してみよう。気になるところは高精度で測り直せるで。'],
     ['比較図','たとえば磁場だけ変えて、同じ種類のグラフを重ねてみる。どこが変わったか、見つけやすくなるで。'],
     ['行き詰まったら','どの論文を参考にするか、僕と一緒に探そか。先輩の実験を手伝ったり、先生に相談したりするのもええよ。火曜のゼミの準備も忘れずに。']],
   button:'発表と卒論の予定を聞く'},
 {title:'発表と卒論の予定',actor:'haru',
   line:'12月に中間発表、2月上旬に卒論発表があるよ。中間発表は研究の途中でええんよ。そこまでに何を確かめたか、みんなに聞かせてな。',
   notes:[['発表資料','図が1枚できたら、スライドに載せて僕に説明してみて。言葉に詰まったところ、一緒に考えよか。'],
     ['卒論を書く','中間発表が終わったら、図を2枚そろえて書き始めよう。執筆には続けて2週間、空けといてな。'],
     ['卒論を提出する','2月の卒論発表の週から、先生に原稿を渡せるで。提出まで済ませて、ようやく卒業やからね。']],
   button:'テーマの候補を見る'}
];
function theme(){
 const page=s.themeGuideStep??0,guide=themeGuide[page];
 if(guide){
   const controls=primary('theme-guide-next',guide.button)+(page<themeGuide.length-1?
     btn('theme-guide-skip','説明を飛ばして選ぶ','tutorial-skip'):'');
   const exam=WeekEvents.nextExam(s);
   const late=s.week>WeekEvents.weeks.midterm;
   let line=guide.line,notes=guide.notes;
   if(page===1&&s.flags.taPresented)line='7月の論文紹介で、図を自分の言葉で説明したやろ？　今度は自分で測ったデータで、あれをやってみよか。';
   if(page===1&&exam)line+='　'+(exam.week===WeekEvents.weeks.fallExam?'秋':'冬')+'の院試のことも一緒に考えよな。';
   if(late && page===2){
     line='2月上旬に卒論発表があるよ。そこから逆算して、今から何ができるか一緒に考えよか。';
     notes=notes.map(([label,text])=>[label,text.replace('中間発表が終わったら、','')]);
   }
   const title=page===0&&s.week>27?'卒研で、何を調べよう？':guide.title;
   return Turns.story(s,ui,{week:s.week,title,scene:'room',actor:guide.actor,
     text:line,detail:tutorialNotes(notes),logNotes:notes,
     controls,location:'研究室・テーマ面談'});
 }
 const topics=Research.themes();
 const controls='<div class="option-list theme-options">'+topics.map(t=>btn('theme-pick','<span class="option-title">'+esc(t.title)+'<small>'+esc(themeDifficulty[t.difficulty])+'</small></span><span class="option-desc">'+esc(t.desc)+'</span>','option',t.id)).join('')+'</div>';
 return Turns.story(s,ui,{week:s.week,title:'卒業研究のテーマを決める',scene:'room',actor:'prof',
   text:'この中で、特に気になるのはどれかな？　自分で考えたテーマでもええよ。',controls,location:'研究室・テーマ面談'});
}
const themeDifficulty=['先生と相談','易しい','標準','難しい'];
const themeQuestions={
 resist:'測定方法は先輩が教えてくれるよ。別の試料でも超伝導になるか、きみの手で確かめてみる？',
 double:'転移が二段に見えるのは、試料のせいやろか。それとも測り方かな。一つずつ条件を変えて、原因を探ってみる？',
 nmr:'この物質、まだどの周波数に信号が出るか分かってへんのよ。最初のピークを探すところから、挑戦してみる？'
};
function proposedTheme(){
 return Research.themes().find(t=>t.id===s.themeCandidate && t.id!=='own');
}
function themeCheck(){
 const t=proposedTheme();
 const notes=[['研究テーマ',t.title],['難易度',themeDifficulty[t.difficulty]]];
 return Turns.story(s,ui,{title:'テーマを確認',scene:'room',location:'研究室・テーマ面談',actor:'prof',pose:'focus',
   text:themeQuestions[t.id],detail:tutorialNotes(notes),logNotes:notes,
   controls:back('選び直す','theme-reselect')+primary('theme-set','このテーマに決める',t.id)});
}
function themeResult(){
 const {theme,difficulty}=Research.summary(s);
 if(s.phase==='theme-decided'){
   return Turns.story(s,ui,{title:'卒研テーマ「'+theme+'」',scene:'room',location:'研究室・テーマ面談',
     actor:'prof',text:Research.professorThemeLine+'。',
     controls:primary('theme-result-next','今週の行動へ',s.phase)});
 }
 const easy=s.research.topic==='own-easy';
 const professor=s.phase==='theme-result';
 const finding=easy?'この段差、測定器のレンジを切り替えた時刻とぴったり合うね。':
   'ほら、別の試料でも同じ温度に小さな肩が出てる。何が起きてるのか、まだ誰にも分からへん。';
 const assessment=easy?'設定を変えて測り比べれば確かめられるよ。':'難題やけど、一緒に追いかけてみよか。';
 const reaction=easy?'測定器の設定がグラフに出るんですね。まずはレンジを固定して、あの段差が消えるか確かめたいです。':
   '別の試料にも出てたんですね！　まずは自分の手でもう一度測って、あの小さな肩がまた見えるか確かめたいです。';
 return Turns.story(s,ui,{title:'自主テーマの相談',scene:'room',location:'研究室・テーマ面談',
   actor:professor?'prof':'self',partner:professor?undefined:'prof',
   pose:professor?'focus':easy?'focus':'joy',text:professor?
     finding+assessment:reaction,
   detail:professor?tutorialNotes([['研究テーマ',theme],['難易度',difficulty]]):'',
   logNotes:professor?[['研究テーマ',theme]]:[],
   controls:primary('theme-result-next',professor?'先生に返事をする':'今週の行動へ',s.phase)});
}
function confirmTheme(id){
 if(!G.topic(s,id))return;
 delete s.themeCandidate;
 DialogueLog.reply(s,Research.themes().find(t=>t.id===id).title);
 if(!save())return;
 nav(phase());
}
// All M1 routes share this guard. Do not change the live B4 state or slot
// when its graduation copy cannot be saved.
function beginMaster(draft,custom){
 if(sourceChanged(draft.origin))return;
 // Leave the perk screen retryable even when the quota runs out on write 2.
 const same=draft.source===activeSlot.number;
 if((same||MX.doctoralEligible(activeSlot.state))&&sourceChanged(entryBackup))return;
 const copy=MPerks.startMaster(same?{...draft,copy:JSON.parse(JSON.stringify(draft.copy))}:draft,custom);
 if(!copy){toast('卒研の記録を確認してください。');return}
 if(same&&!MPerks.archive(activeSlot.state,activeSlot.number,()=>commitSlot(activeSlot,copy),entryBackup?.raw)){
  toast('卒研の控えとM1の記録を保存できませんでした。空き容量を確保するか、別の空き枠から始めてください。');return;
 }
 enrollment=null;s=copy;masterPage='';
 if(same){entryBackup=null;keepScenes(s)}else if(!save())return;
 nav('master');
}
function end(){
 const r=Research.summary(s),recovering=s.flags.recoveryEnding,graduated=Boolean(s.flags.delivered && !recovering);
 const chosen=WeekEvents.representativeFigure(s);
 const figure=chosen || WeekEvents.leadingFigure(s.research);
 const review=WeekEvents.retrospective(s);
 const card=(ref,caption)=>{
   const graph=WeekEvents.projectedFigure(s,ref);
   if(!graph)return '';
   const finding=Research.shoulderFinding(graph);
   const detail=graph.kind==='phase'?' · '+WeekEvents.phaseSummary(graph):'';
   return '<figure class="end-figure"><figcaption><span>'+caption+' · 図'+(ref.index+1)+detail+' · Lv.'+graph.level+
     '</span><strong>'+esc(graph.name)+'</strong></figcaption>'+Views.chart(graph)+(finding?'<p>'+esc(finding.text)+'</p>':'')+'</figure>';
 };
 const first=card(figure,chosen ? (s.flags.defenseEdition?'卒論発表で選んだ一枚':'研究ノートの最新版'):'研究ノートから');
 const figureCard=review?'<div class="end-comparison">'+first+card(review.latest,review.latestLabel)+'</div>':first;
 const partner=Campus.partnerOf(s);
 const memories=[];
 if(r.theme)memories.push('卒研テーマ「'+r.theme+'」');
 if(s.flags.themeReview)memories.push('卒論発表での講評「'+s.flags.themeReview+'」');
 if(partner)memories.push(partner.name+'と交際'+(s.flags.partnerRehearsal==='practiced'?'。卒論発表の練習を一緒にした。':'。'));
 const degree=recovering?'自分のペースで':graduated?({home:'固体量子研で修士へ',nov:'他大学のマクロ量子研へ',feb:'学内の量子ビーム研へ'}[s.route]||'学部卒業'):'卒業延期';
 const closing=recovering?'先生に「また来ます」と伝えて、研究室を出た。帰り道、桜が一輪だけ咲いていた。':graduated?({
   home:'4月からは大学院生だ。次はどんな研究をしよう。',
   nov:'卒研のノートをかばんにしまった。4月からは別の大学か。次のノートには、どんな実験を書くんやろ。',
   feb:'4月からも、くぐる門は同じ。今度は量子ビーム研の扉を開ける。初めての放射光実験、楽しみだな。'
 }[s.route]||'机を片づけて、同期と一緒に研究室を出た。'):
   '卒論の提出が間に合わなかった。'+(s.route?'4月の大学院進学も見送りになった。':'')+'先生と、これからの予定を相談しよう。';
 return '<section class="story panel">'+(graduated?Graduation.photo(s,ui):'<div class="story-art"><canvas class="scene" data-scene="room"></canvas></div>')+'<div class="story-body">'+
   heading(graduated?'3月末・卒業式':'3月末・年度末',degree,true)+'<p>'+esc(s.player.name)+'の一年の研究記録</p>'+
   '<div class="end-stats"><span>測定データ <b>'+r.data.length+'</b></span><span>グラフ <b>'+r.graphs.length+'</b></span><span>卒論 <b>'+(s.flags.delivered?'提出済み':'未提出')+'</b></span><span>物理学会 <b>'+(s.flags.conferenceProxy?'先生が代理発表':s.flags.conference&&!s.flags.missedConference?'本人が発表':'―')+'</b></span><span>論文 <b>'+(r.submitted?esc(Views.submissionStatus(s).summary):'―')+'</b></span></div>'+
   (recovering?'':Graduation.assessmentHtml(Graduation.b4Assessment(s))+Graduation.growth(s,ui))+(memories.length?'<ul class="end-memories">'+memories.map(line=>'<li>'+esc(line)+'</li>').join('')+'</ul>':'')+
   figureCard+'<p>'+esc(closing)+'</p>'+(ui.epilogue?.(s)||'')+(MX.eligible(s)?(ui.masterBonus?.(s)||'')+'<div class="actions">'+primary('admit','大学院へ進む　M1 4月 第1週')+'</div>':'')+'<div class="actions">'+primary('end-note','研究ノートを開く')+btn('end-members','みんなの近況を見る','btn soft')+btn('title','タイトルへ','btn soft')+'</div></div></section>';
}
function info(){
 const fromList=screen==='member' && infoTrail.at(-1)?.screen==='status';
 const content=screen==='status'?Views.status(s,tab):screen==='member'?Views.member(s,focusMember,fromList?tab:'members'):screen==='bag'?Views.bag(s):screen==='calendar'?Views.calendar(s,false):Views.notebook(s);
 const cur=screen==='member'?'人物詳細':({status:'ステータス',bag:'持ち物',calendar:'年間予定',notebook:'研究ノート'})[screen];
 const returnButton=back(fromList?({contacts:'友人・恋愛の一覧へ',members:'メンバー一覧へ',self:'自分のプロフィールへ'})[tab]:'戻る','info-back');
 const title=heading(s.phase==='end'?'年度の記録':G.date(s.week),cur,true);
 const header='<header class="notebook-heading">'+title+returnButton+'</header>';
 return '<section class="panel info-pane">'+header+content+'<div class="actions">'+returnButton+'</div></section>';
}
function paint(){
 const grad=screen==='master'||screen==='reunion'&&s.m;
 const week=screen==='title'?0:grad?(s.m.w-1)%52:(displayedScene?.week??s?.week??0);
 document.querySelectorAll('[data-scene]').forEach(c=>Art.scene(c,c.dataset.scene,week,grad?s.m.lab:undefined));
 document.querySelectorAll('canvas[data-person]').forEach(c=>{
   const k=c.dataset.person;
   const person=k==='default-student'?Art.defaultStudent:k==='draft'?draft:Art.person(s,k);
   if(!person)return;
   if(c.dataset.cutout==='true'||c.classList.contains('actor-sprite'))Art.standee(c,person,c.dataset.pose,c.dataset.facing);
   else Art.avatar(c,person,c.dataset.pose);
 });
 if(screen==='create'||screen==='appearance'){
   const key=[draft.gender,draft.hair,draft.color].join('/');
   el.querySelectorAll('canvas[data-eye]').forEach(c=>{
     if(c.dataset.look===key)return;
     c.dataset.look=key;
     Art.eyePreview(c,draft,c.dataset.eye);
   });
 }
 if(screen==='alumni')alumni.paint(el);
 if(screen==='memory')memories.paint(el);
 if(screen==='master'||screen==='reunion'&&s.m)MView.paint(s);
 if(screen==='notebook'||(screen==='master'&&masterPage.startsWith('notes')))Views.renderGraphs?.(el,s);
 if(screen==='end'&&!s.flags.recoveryEnding)Graduation.paint(s);
}
// A completed save can also become permanent through the retry banner.
// Register its alumni entry before deciding which points are available.
function scanRecords(){
 slots.forEach(refreshSlot);
 const count=alumni.scan(slots);
 for(const slot of slots)if(!slot.temporary)keepScenes(slot.state);
 awards.scan(slots,alumni.members);
 return count;
}
function render(){
 displayedScene=null;
 entrySources=[];
 let h='';switch(screen){
 case 'perks':h=MPerks.page(awards.account,ui);break;
 case 'master-perks':{
   const {copy,lab}=enrollment;
   h='<section class="mx mx-unlock"><div class="mx-page"><div class="mx-bar"><h2>修士課程の特典</h2>'+btn('master-back','戻る','btn soft')+'</div>'+
     '<p class="mx-lead">'+esc(copy.player.name)+'　／　'+MX.labs[lab]+'　／　セーブ '+activeSlot.number+'　／　引継元 '+MPerks.modeName(copy.flags)+'</p>'+
     MPerks.masterSettings(copy,lab)+'<div class="actions">'+primary('master-enroll','M1の4月から始める')+'</div></div></section>';break;
 }
 case 'start-point':
   if(MPerks.owned('replay'))entrySources=MPerks.archives();
   h=MPerks.menu(ui,activeSlot.number,entrySources);break;
 case 'theory-start':case 'transfer-start':
   entrySources=MPerks.graduates(slots);
   h=(screen==='theory-start'?MPerks.theoryMenu:MPerks.transferMenu)(ui,slots,activeSlot.number,entrySources);break;
 case 'memories':h=memories.list(ui);break;
 case 'memory':h=memories.scene(ui);break;
 case 'reunion':h=Turns.reunion(s,ui);break;
 case 'doctor-start':
   entrySources=MPerks.masters(slots);
   h=MPerks.doctorMenu(ui,slots,activeSlot.number,entrySources);break;
 case 'master':h=MView.view(s,{...ui,fromPage:masterTrail.at(-1)?.page},masterPage);break;
 case 'title':{
   copying=null;enrollment=null;entryBackup=null;masterPage='';
   h=Hub.title(slots,ui,scanRecords());break;
 }
 case 'alumni':h=alumni.page();break;
 case 'backups':slots.forEach(refreshSlot);h=Hub.backups(slots,ui,recoveries);break;
 case 'copy':case 'copy-confirm':h=Hub.copyMenu(slots,ui,copying);break;
 case 'replace':{
   const name=activeSlot.state?.player.name;
   h='<section class="panel confirm-card">'+heading('セーブ '+activeSlot.number+(activeSlot.state?' · '+MPerks.modeName(activeSlot.state.flags):''),'この枠で新しく始めますか？')+
     '<p>新しいゲームを始めると、'+(name?'「'+esc(name)+'」の記録':'この枠の記録')+'が上書きされます。<br>このブラウザに保存した実績とポイントは残ります。</p>'+backupNote(!!MX.eligible(s))+'<div class="actions">'+back('タイトルへ','title')+primary('create','新しく始める')+'</div></section>';break;
 }
 case 'create':case 'appearance':h=characterEditor(screen==='appearance');break;
 case 'intro':h=intro();break;case 'week':h=Hub.week(s,ui);break;case 'group':h=groupPage();break;
 case 'theme':h=theme();break;case 'theme-check':h=themeCheck();break;
 case 'theme-decided':case 'theme-result':case 'theme-reaction':h=themeResult();break;
 case 'comparison-picker':h=comparisonPicker();break;
 case 'paper-picker':h=paperPicker();break;
 case 'item-insight':{
   const {title,text,lines}=s.itemInsight;
   h=Turns.story(s,ui,{title,text,scene:'home',pose:'joy',location:'持ち物を整理中',advance:true,
     detail:lines.map(line=>'<p>'+esc(line)+'</p>').join(''),
     logNotes:lines.map(line=>['',line]),controls:primary('next','持ち物に戻る')});
   break;
 }
 case 'action':h=Turns.action(s,ui);break;
 case 'event':h=Turns.event(s,ui);break;
 case 'receipt':h=Turns.receipt(s,ui);break;
 case 'end':h=end();break;default:h=info();}
 if(displayedScene && DialogueLog.record(s,displayedScene) && !save())return;
 const edition=$('.edition');
 edition.textContent=screen==='title'||screen==='alumni'?'':s?.m?.doc?'博士後期課程編':s?.m?'修士編':'';
 edition.hidden=!edition.textContent;
 openLogButton.hidden=!s || ['title','alumni','create','replace','start-point','doctor-start','transfer-start','theory-start','master-perks'].includes(screen);
 if(openLogButton.hidden && logDialog.open)logDialog.close();
 el.innerHTML=h;document.body.dataset.screen=screen;showSaveStatus();
 sound.scene(screen,s,screen==='intro' && currentIntro()==='monitor',screen==='master'&&!!masterInfo(masterPage));
 if(s && activeSlot && !openLogButton.hidden)awards.check(s);
 if(screen==='alumni'||(screen==='end'||screen==='master'&&s?.m?.done))
   awards.checkAlbum(alumni.members);
 if(screen==='comparison-picker')updateComparison();
 if(screen==='group' && el.querySelector('#measurement-summary'))markMeasurements(measurementDraft.values);
 if(screen==='master' && el.querySelector('#mx-measurement'))markMeasurements(masterSelection());
 paint();
 // A click queued during a slow save/render predates the new buttons.
 if(lastPress&&!lastPress.replaced){
   lastPress.replaced=true;
   lastPress.ready=globalThis.performance?.now?.()??lastPress.time;
 }
}
openLogButton.addEventListener('click',()=>{
 if(openLogButton.hidden||slotChanged()||!s||logDialog.open)return;
 const current=screen==='reunion'?LabMemories.visitRecord(s,s.flags.alumniVisit.line+1):null;
 logDialog.innerHTML=DialogueLog.view(s,ui,current);
 logDialog.showModal();
 logDialog.scrollTop=0;
});
logDialog.addEventListener('click',e=>{
 if(e.target.closest('[data-do="log-back"]'))logDialog.close();
});
el.addEventListener('change',e=>{
 if(screen==='master'&&s?.m?.lab==='theory'&&e.target.name?.startsWith('th-')){MTheory.change(s,el);return;}
 const input=e.target;
 if(screen==='memories'&&input.id==='memory-lab'){
   memories.filter(input.value);render();el.querySelector('#memory-lab').focus();return;
 }
 if(screen==='create'&&input.id==='focus-stat'){
   el.querySelector('input[name="perk"][value="focus"]').checked=true;
   return;
 }
 if(input.hasAttribute('data-slope-temperature'))return Views.inspectFigure(input);
 if(input.dataset.measureField && screen==='master' && masterPage==='research' && !slotChanged()){
   const values=masterSelection(input.dataset.measureField);
   if(!values)return;
   const plan=MScience.measurementPlan(s,values);
   if(!plan)return;
   markMeasurements(values);
   el.querySelector('#mx-measure-summary').innerHTML=MView.measurementSummary(plan,!!s.m.doc);
   return;
 }
 if(input.dataset.measureField && screen==='group' && group==='research' && category==='exp' && !slotChanged()){
   const field=Research.measurementSetup(s).controls.find(field=>field.key===input.dataset.measureField);
   const choice=field?.options[Number(input.value)];
   if(!choice || measurementDraft?.game!==s)return;
   showMeasurement({...measurementDraft.values,[field.key]:choice.value});
   return;
 }
 if(screen==='comparison-picker' && e.target.name==='comparison-source' && !slotChanged())updateComparison();
});
el.addEventListener('input',e=>{
 if(screen!=='create'&&screen!=='appearance')return;
 const input=e.target;
 if(input.name==='preview-expression' && Object.hasOwn(expressionLabels,input.value)){
   const portrait=el.querySelector('canvas[data-person="draft"]');
   portrait.dataset.pose=input.value;
   portrait.setAttribute('aria-label','主人公の立ち絵・'+expressionLabels[input.value]);
   Art.avatar(portrait,draft,input.value);
   return;
 }
 const k=input.dataset.field;if(!k)return;
 draft[k]=input.value;
 el.querySelector('#nameview').textContent=draft.name||'新しい4回生';
 el.querySelector('#traitview').textContent=Campus.personalities[draft.personality]?.description||'';
 paint();
});
// A double click can land on a different button when the next scene
// replaces the first. Keep rapid dialogue advancement, but don't let the
// same gesture answer a question or confirm an action on the new screen.
let lastPress;
function carriedClick(e,button){
 if(!(e.detail>0)||!Number.isFinite(e.timeStamp)){lastPress=null;return false;}
 const previous=lastPress;
 lastPress={x:e.clientX,y:e.clientY,time:e.timeStamp};
 if(!previous?.replaced||!button)return false;
 const radius=e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents?22:10;
 if(Math.hypot(e.clientX-previous.x,e.clientY-previous.y)>radius)return false;
 if(e.detail===1&&e.timeStamp-previous.ready>320)return false;
 const {do:action,id}=button.dataset;
 if(['action-advance','next','intro-next','theme-guide-next','memory-next','reunion-next'].includes(action))return false;
 if(action==='mx-reply'&&!id)return false;
 if(action==='event-choice'&&id==='continue'&&canAdvanceEvent())return false;
 // Keep the guard for the rest of this burst, including a third tap.
 lastPress.replaced=true;
 lastPress.ready=e.timeStamp;
 return true;
}
el.addEventListener('click',e=>{
 if(dialogOpen()||e.defaultPrevented||screen!=='title'&&slotChanged())return;
 const graphControl=e.target.closest('[data-fit-zoom],[data-fit-focus]');
 if(graphControl)return Views.inspectFigure(graphControl);
 if(e.target.closest('.slope-picker label'))return;
 const b=e.target.closest('button[data-do]');
 if(carriedClick(e,b)){e.preventDefault();return;}
 if(!b){
   if(e.target.closest('[data-advance-surface]')&&!e.target.closest('summary,details,a,input,select,textarea,label,[contenteditable="true"]'))advanceScene();
   return;
 }
 if(b.disabled)return;
 const a=b.dataset.do,id=b.dataset.id;
 if(a==='reunion-next'){
   if(screen==='reunion')advanceScene();
   return;
 }
 if(a==='reunion-ask'){
   if(screen==='reunion'&&LabMemories.askVisitor(s,id)&&save())nav('reunion');
   return;
 }
 if(a.startsWith('memory-')){
   if(a==='memory-open'){
     if(screen!=='title'||!MPerks.owned('memories'))return;
     for(const {s:state} of [...MPerks.archives(),...MPerks.masters(slots)])keepScenes(state);
     memories.open();nav('memories');return;
   }
   if(!['memories','memory'].includes(screen))return;
   const fromScene=screen==='memory';
   const next=memories.command(a,id);
   nav(next);
   if(fromScene&&next==='memories')window.scrollTo({top:memories.scroll,behavior:'instant'});
   return;
 }
 if(a.startsWith('alumni-')){
   // The M2 graduation page can contain a selected D1 perk and a long
   // research record. A visit to the album must not reset either choice.
   if(screen!=='alumni'){
     alumniOrigin={scroll:window.scrollY??0,perks:new Set([...el.querySelectorAll('input[name=perk]:checked')].map(p=>p.value))};
     alumniRow=null;
   }else if(a==='alumni-profile'||a==='alumni-select'){
     alumniRow={action:a,id,scroll:window.scrollY??0};
   }
   const next=alumni.command(a.slice(7),id);
   if(next==='ending'){masterPage='';nav(phase());}
   else nav(next);
   if(next!=='alumni'&&alumniOrigin){
     if(next==='ending')for(const input of el.querySelectorAll('input[name=perk]'))input.checked=alumniOrigin.perks.has(input.value);
     el.querySelector(next==='ending'?'.alum-save button':'.alumni-link')?.focus?.({preventScroll:true});
     window.scrollTo({top:alumniOrigin.scroll,behavior:'instant'});
     alumniOrigin=alumniRow=null;
   }else if((a==='alumni-list'||a==='alumni-choose')&&alumniRow){
     el.querySelector('[data-do="'+alumniRow.action+'"][data-id="'+alumniRow.id+'"]')?.focus?.({preventScroll:true});
     window.scrollTo({top:alumniRow.scroll,behavior:'instant'});
   }
   return;
 }
 switch(a){
 case 'admit':{
   if(screen!=='end'||!MX.eligible(s))break;
   beginMaster({copy:JSON.parse(JSON.stringify(s)),source:activeSlot.number},true);
   break;
 }
 case 'perks':if(screen==='title')nav('perks');break;
 case 'perk-retry':
   if(screen==='perks'){
     awards.account.retry();
     render();
     if(!awards.account.temporary&&MPerks.balance(awards.account).left!==null)toast('保存済みの実績を確認しました。');
   }
   break;
 case 'perk-buy':
   if(screen==='perks'){
     const unlocked=MPerks.unlock(awards.account,id);
     toast(unlocked?'特典を開放しました。':'ポイントと保存状態を確認してください。');
     render();
   }
   break;
 case 'start-b4':if(screen==='start-point')nav('create');break;
 case 'start-doctor':if(screen==='start-point'&&MPerks.owned('doctor'))nav('doctor-start');break;
 case 'start-transfer':if(screen==='start-point'&&MPerks.owned('transfer'))nav('transfer-start');break;
 case 'start-theory':if(screen==='start-point'&&MPerks.owned('theory'))nav('theory-start');break;
 case 'start-back':if(screen==='theory-start'||screen==='doctor-start'||screen==='transfer-start')nav('start-point');break;
 case 'replay':case 'theory-play':case 'transfer-play':{
   const mode=a.split('-')[0];
   if(screen!==(mode==='replay'?'start-point':mode+'-start')||!activeSlot)break;
   const draft=MPerks.candidate(mode,id,slots,entrySources);
   if(!draft){toast('卒研の記録を確認してください。');break;}
   if(MPerks.masterSettings(draft.copy,draft.lab)){
    if(sourceChanged(draft.origin))break;
    enrollment={...draft,back:screen};nav('master-perks');
   }else beginMaster(draft,false);
   break;
 }
 case 'master-back':{
   if(screen!=='master-perks'||!enrollment)break;
   const back=enrollment.back;enrollment=null;nav(back);break;
 }
 case 'master-enroll':
   if(screen==='master-perks'&&enrollment)beginMaster(enrollment,true);
   break;
 case 'doctor-play':{
   if(screen!=='doctor-start'||!activeSlot)break;
   const origin=entrySources.find(r=>r.id===id);
   if(sourceChanged(origin)||MX.doctoralEligible(activeSlot.state)&&sourceChanged(entryBackup))break;
   const copy=MPerks.doctorStart(id,slots,entrySources);
   if(!copy){toast('進学時の記録を選び直してください。');break;}
   s=copy;masterPage='';if(save())nav('master');
   break;
 }
 case 'mx-doctorate':{
   if(screen!=='master'||!MX.doctoralEligible(s))break;
   // Leave the M2 record in the source slot until the new D1 save succeeds.
   if(sourceChanged(entryBackup))break;
   const copy=JSON.parse(JSON.stringify(s));
   if(!MPerks.enrollDoctor(copy))break;
   s=copy;
   if(save()){masterPage='';nav('master')}
   break;
 }
 case 'presentation-section':{
   const menu=b.closest('.presentation-menu');
   if(!menu)break;
   for(const tab of menu.querySelectorAll('[data-do="presentation-section"]'))tab.setAttribute('aria-pressed',String(tab===b));
   for(const panel of menu.querySelectorAll('.presentation-part'))panel.hidden=panel.id!==b.getAttribute('aria-controls');
   break;
 }
 case 'mx-back':{
   if(screen!=='master')break;
   const origin=masterTrail.pop();
   masterPage=origin?.page||(masterPage==='rest:bag'?'rest':'');
   nav('master');
   if(origin){
     restoreConditions(origin.values);
     el.querySelector('[data-do="mx-go"][data-id="'+origin.id+'"]')?.focus?.({preventScroll:true});
     window.scrollTo({top:origin.scroll,behavior:'instant'});
   }
   break;
 }
 case 'mx-go':
   if(screen!=='master')break;
   if(masterInfo(id)){
     const previous=masterInfo(masterPage);
     if(!previous)masterTrail.length=0;
     if(previous!==masterInfo(id)){
       const values=masterPage==='research'?masterSelection():null;
       masterTrail.push({page:masterPage,scroll:window.scrollY??0,id,values});
     }
   }
   if(id==='title'){s=null;activeSlot=null;nav('title');break;}
   if(['shop:bookstore','shop:general','shop:instruments'].includes(id)){
     const key=id==='shop:bookstore'?'book':id.slice(5);
     if(!MX.act(s,'life:store:'+key)||!save())break;
   }
   masterPage=id;nav('master');break;
 case 'mx-reply':masterAdvance(id);break;
 case 'mx-style':
   if(screen==='master'&&['research','analysis'].includes(masterPage)&&!s.m.queue.length&&s.m.stage==='plan'){
     const values=masterSelection();
     s.m.styleOn=id==='personal';
     if(!save())break;
     render();
     restoreConditions(values);
     el.querySelector('[data-do="mx-style"][data-id="'+id+'"]')?.focus({preventScroll:true});
   }break;
 case 'mx-probe':
   if(screen==='master'&&masterPage==='research'&&s.m.stage==='plan'&&!s.m.queue.length){
     const tip=/^seminar(?::\d+)?$/.test(id)?globalThis.LabSeminar?.tip(s,Number(id.split(':')[1]||0)):MView.measurementTip(s);
     if(tip?.config&&MScience.measurementPlan(s,tip.config))restoreConditions(tip.config);
   }break;
 case 'mx-measure':
   if(screen==='master'&&masterPage==='research'&&!s.m.queue.length){
     const values=masterSelection();
     if(values&&MX.act(s,'sci:measure',values)&&save()){masterPage='';nav('master')}
   }break;
 case 'mx-use':
   if(screen==='master'&&s.m&&!s.m.queue.length){
     const action=MX.actions(s).find(o=>o.id===id);
     if(action&&MX.act(s,id)&&save()){
       if(!action.free||s.m.queue.length)masterPage='';
       else if(id.startsWith('paper:prepare:'))masterPage='analysis';
       nav('master');
     }
   }break;
 case 'toggle-reading':{
   Reading.toggle();render();el.querySelector('[data-do="toggle-reading"]')?.focus?.({preventScroll:true});break;
 }
 case 'title':s=null;activeSlot=null;nav('title');break;
 case 'backups':if(screen==='title'){activeSlot=null;s=null;nav('backups')}break;
 case 'save-compact':if(screen==='backups'){compactLegacySlots();render()}break;
 case 'save-import':if(screen==='backups'){importRequest++;$('#backup-input').click()}break;
 case 'save-export':if(screen==='backups')exportCurrentSlot(id);break;
 case 'save-recover':if(screen==='backups'&&recoveries[id])chooseDestination(recoveries[id]);break;
 case 'slot-copy':if(screen==='title')startCopy(id);break;
 case 'slot-target':if(screen==='copy')copyTo(id,false);break;
 case 'slot-reselect':
   if(screen==='copy-confirm'){copying.to=copying.backup=null;nav('copy')}
   break;
 case 'slot-confirm':if(screen==='copy-confirm')copyTo(id,true);break;
 case 'slot-open':case 'slot-new':{
   if(screen!=='title')break;
   activeSlot=slots.find(record=>record.number===Number(id));
   if(!activeSlot)break;
   refreshSlot(activeSlot);s=activeSlot.state;
   if(a==='slot-open'&&s){sound.remember(s);nav(phase());break;}
   draft={...sample};
   nav(s||activeSlot.raw!==null?'replace':MPerks.hasChoice()?'start-point':'create');break;
 }
 case 'create':if(screen==='replace'){draft={...sample};nav(MPerks.hasChoice()?'start-point':'create');}break;
 case 'appearance-open':
   if(s?.m){
     if(screen!=='master'||masterPage!=='status'||s.m.stage!=='plan'||s.m.force||s.m.done||s.m.queue.length||s.m.life.shopping)break;
   }else if(screen!=='status'||s?.phase!=='week'||tab!=='self')break;
   draft={...s.player,eyeShape:Art.eyeNames.includes(s.player.eyeShape)?s.player.eyeShape:'標準',
     hair:s.player.hair||s.player.hairStyle||s.player.hairstyle||'ボブ',
     outfit:s.player.outfit||s.player.clothes||s.player.clothing||'カーディガン'};
   nav('appearance');break;
 case 'appearance-cancel':if(screen==='appearance')nav(s.m?'master':'status');break;
 case 'appearance-apply':
   if(screen!=='appearance'||!Art.hairNames.includes(draft.hair)||!Art.outfitNames.includes(draft.outfit)||!Art.eyeNames.includes(draft.eyeShape))break;
   s.player.hair=draft.hair;s.player.outfit=draft.outfit;s.player.eyeShape=draft.eyeShape;
   if(save())nav(s.m?'master':'status');break;
 case 'enroll':
   if(screen!=='create')break;
   if(!draft.name.trim()){toast('主人公の名前を入力してください。');el.querySelector('input').focus();break;}
   if(MX.doctoralEligible(activeSlot.state)&&sourceChanged(entryBackup))break;
   s=G.fresh({...draft,name:draft.name.trim()});MPerks.apply(s);if(save())nav('intro');break;
 case 'home':nav(phase());break;case 'intro-next':advanceIntro();break;
 case 'group':{
   const [root,leaf='']=id.split(':');
   if(!s||s.phase!=='week'&&!(s.phase==='shopping'&&root==='shop'))break;
   if(id==='rest:bag'){openInfo('bag',a,id);break;}
   group=root==='lab'?b4Lab():root==='career'?'study':id==='rest:work'?'work':root;
   category=leaf;
   nav('group');
   if(id==='lab:exp')el.querySelector('.measure-commit')?.closest('.research-menu')?.scrollIntoView({block:'nearest',behavior:'instant'});
   break;
 }
 case 'checkout':
   if(screen==='group'&&G.checkout(s)&&save())nav(phase());break;
 case 'recall-settings':{
   if(screen!=='group'||group!=='research'||category!=='exp'||s.phase!=='week')break;
   const entry=measurementChoices().find(c=>c.key===id);
   if(!entry)break;
   const values=entry.command.settings;
   for(const field of Research.measurementSetup(s).controls){
     const idx=field.options.findIndex(o=>o.value===values[field.key]);
     for(const control of el.querySelectorAll('[data-measure-field="'+field.key+'"]')){
       if(control.tagName==='SELECT')control.value=String(idx);
       else control.checked=Number(control.value)===idx;
     }
   }
   showMeasurement(values);
   break;
 }
 case 'research-style':{
   if(group!=='research' || s.phase!=='week' || !['group','comparison-picker'].includes(screen) || !['usual','personal'].includes(id))break;
   const enabled=id==='personal';
   if(enabled===usesResearchStyle())break;
   if(enabled)s.research.usePersonalStyle=true;
   else delete s.research.usePersonalStyle;
   if(!save())break;
   if(screen==='comparison-picker'){
     // Rebuild just the switch so checked comparison sources survive.
     el.querySelector('.research-approach').outerHTML=approachControl('r:compare');
     updateComparison();
   }else render();
   el.querySelector('[data-do="research-style"][data-id="'+id+'"]')?.focus({preventScroll:true});
   break;
 }
 case 'stores':if(screen==='group' && group==='shop'){category='';nav('group');}break;
 case 'research-back':category='';nav('group');break;
 case 'hand-in':if((screen==='week'||screen==='group'&&category==='thesis') && G.handIn(s) && save())nav(phase());break;
 case 'category':
   category=id;nav('group');
   if(id==='exp')el.querySelector('.measure-commit')?.closest('.research-menu')?.scrollIntoView({block:'nearest',behavior:'instant'});
   break;
 case 'pick':perform(id);break;
 case 'comparison-cancel':
   if(screen==='comparison-picker'){
     nav('group');el.querySelector('[data-do="pick"][data-id="r:compare"]')?.focus();
   }break;
 case 'comparison-commit':{
   if(screen!=='comparison-picker'||s.phase!=='week')break;
   const option=updateComparison();
   if(option.disabled)break;
   if(G.start(s,'research',option.id,undefined,usesResearchStyle())){if(save())nav(phase());}
   else toast('選んだ測定を確認してください。');
   break;
 }
 case 'paper-toggle':case 'paper-move':editPaperSelection(b);break;
 case 'paper-review':
   if(screen==='paper-picker'||(screen==='master'&&s.m.queue[0]?.paperPickerVersion)){const heading=el.querySelector('#paper-order h3');heading.scrollIntoView({block:'start'});heading.focus({preventScroll:true});}break;
 case 'paper-cancel':if(screen==='paper-picker')nav('group');break;
 case 'paper-commit':
   if(screen!=='paper-picker'||s.phase!=='week')break;
   if(G.start(s,'research','r:paper',paperSelection.slice())){
     if(save())nav(phase());
   }else{toast('選んだ図を確認してください。');render();}
   break;
 case 'action-advance':case 'next':advanceScene();break;
 case 'event-choice':{
   if(screen!=='event')break;
   const read=readKey();
   const event=s.pending.choice;
   const answer=event.key!=='conferenceRegistration' && (event.choices.length>1 || event.key==='defenseFigure') &&
     event.choices.find(choice=>choice.id===id);
   if(G.choose(s,id)){
     if(answer && s.pending?.choice?.type!=='subReply')DialogueLog.reply(s,answer.label);
     Reading.remember(read);if(save())nav(phase());
   }
   break;
 }
 case 'theme-guide-next':case 'theme-guide-skip':{
   if(s?.phase!=='theme'||screen!=='theme')break;
   s.themeGuideStep=a==='theme-guide-skip'?themeGuide.length:Math.min(themeGuide.length,(s.themeGuideStep??0)+1);
   if(save())nav('theme');break;
 }
 case 'theme-pick':{
   if(screen!=='theme' || s.phase!=='theme')break;
   if(id==='own')confirmTheme(id);
   else if(Research.themes().some(t=>t.id===id)){
     s.themeCandidate=id;
     if(save())nav(phase());
   }
   break;
 }
 case 'theme-reselect':{
   if(screen!=='theme-check' || s.phase!=='theme')break;
   const previous=s.themeCandidate;
   delete s.themeCandidate;
   DialogueLog.reply(s,'選び直す');
   if(save()){
     nav(phase());
     el.querySelector('[data-do="theme-pick"][data-id="'+previous+'"]')?.focus({preventScroll:true});
   }
   break;
 }
 case 'theme-set':{
   if(screen==='theme-check' && s.phase==='theme' && id===s.themeCandidate)confirmTheme(id);
   break;
 }
 case 'theme-result-next':{
   if(id===screen && screen===s.phase && ['theme-decided','theme-result','theme-reaction'].includes(screen) && G.next(s) && save())nav(phase());
   break;
 }
 case 'end-members':tab='members';openInfo('status',a);break;
 case 'status':tab='self';openInfo('status',a);break;
 case 'status-self':tab='self';nav('status');break;case 'status-members':tab='members';nav('status');break;case 'status-contacts':tab='contacts';nav('status');break;
 case 'member':focusMember=id;openInfo('member',a,id);break;
 case 'submitted-paper':{
   if(screen!=='group'||!s.research.submitted)break;
   openInfo('notebook',a);
   const edition=el.querySelector('#submitted-paper');
   if(edition){
     if(edition.tagName==='DETAILS')edition.open=true;
     (edition.querySelector('summary')||edition).focus({preventScroll:true});
     edition.scrollIntoView({block:'start'});
   }
   break;
 }
 case 'end-note':case 'notebook':case 'bag':case 'calendar':
   openInfo(a==='end-note'?'notebook':a,a);break;
 case 'info-back':{
   const origin=infoTrail.pop();
   nav(origin?.screen||phase());
   if(origin){
     const target='[data-do="'+origin.button+'"]'+(origin.id?'[data-id="'+origin.id+'"]':'');
     el.querySelector(target)?.focus({preventScroll:true});
     window.scrollTo({top:origin.scroll,behavior:'instant'});
   }break;
 }
 case 'use':if(s.phase==='week'){
   const before=G.snapshot(s);
   const feedback=Campus.use(s,id);
   const changes=G.changes(before,s);
   if(changes.length)DialogueLog.record(s,{week:s.week,title:'持ち物を使う',lines:[{text:feedback[0]}],changes});
   const insight=Research.talkInsight(s,before.stats.talk);
   if(insight)s.itemInsight=insight;
   if(save()){
     if(insight)nav('item-insight');else render();
     toast(feedback.join('　'));
   }
 }break;}
});
function masterAdvance(id){
 if(screen!=='master'||!s?.m||masterPage||slotChanged())return;
 const line=repeatLine();
 const q=s.m.queue[0];
 // A weekly suggestion shares its choices with the manual lead picker.
 // Only the latter has a presentation menu to return to on cancel.
 const lead=/^sci:(lead|overlayLead):/;
 const selectingLead=lead.test(id)||(q?.actor==='me'&&q.choices?.some(c=>lead.test(c.id)));
 const selecting=s.m.stage==='plan'&&(selectingLead||q?.comparison?.manual||q?.overlayPick||q?.choices?.some(c=>/^sci:((refine|pick|nmrPick|slopePick):|arpes:pick-)/.test(c.id)));
 if(MX.respond(s,id)){
   const target=q?.scheduleCheck;
   if(id==='base:prepare'&&['research','analysis'].includes(target?.destination)&&!s.m.queue.length&&
      s.m.stage==='plan'&&s.m.active===target.project)masterPage=target.destination;
   else if(id==='base:prepare'&&target?.destination==='paper'&&!s.m.queue.length&&s.m.stage==='plan'&&
      MPaper.revision(s.m,target.project)===s.m.papers[target.pick]&&MPaper.measurementPlan(s,'paper:measure:'+target.project))
     masterPage='paper:measure:'+target.project;
   else if(/^(degree:(set:|confirm:publication|back)|event:main:)/.test(id)&&!s.m.queue.length&&s.m.stage==='plan')masterPage='thesis';
   else if(/^seminar:(back|end)$/.test(id)&&!s.m.queue.length&&s.m.stage==='plan')masterPage='analysis';
   else if(q?.title==='持ち物'&&!s.m.queue.length&&s.m.stage==='plan')masterPage='rest:bag';
   else if((id==='life:decline:scope'||id==='life:decline:amp')&&!s.m.queue.length&&s.m.stage==='plan')masterPage='shop:instruments';
   else if(selecting&&!s.m.queue.length&&s.m.stage==='plan')masterPage=selectingLead?'conference':'analysis';
   else if(/^paper:(done|cancel):/.test(id)&&!s.m.queue.length&&s.m.stage==='plan')masterPage='paper';
   Reading.remember(line);
   if(!save())return;
   const next=s.m.queue[0];
   if((q?.paperPickerVersion&&next?.paperPickerVersion)||(q?.overlayPick&&next?.overlayPick)||(q?.thesisPick&&next?.thesisPick)){
     const y=window.scrollY;
     render();
     const focus=el.querySelector('[data-do="mx-reply"][data-id="'+id+'"]:not(:disabled)');
     (focus||el.querySelector('[data-figure-picker] h2'))?.focus?.({preventScroll:true});
     if(/^(paper:page:|overlay:(next|prev)$)/.test(id))
       el.querySelector('[data-figure-picker]')?.scrollIntoView?.({block:'start'});
     else window.scrollTo({top:y,behavior:'instant'});
   }else{
     nav('master');
     if(id==='base:prepare'&&target?.destination==='analysis'&&masterPage==='analysis')
       el.querySelector('#analysis-raw')?.scrollIntoView?.({block:'center',behavior:'instant'});
     if(selecting&&masterPage==='analysis'){
       const section={refine:'refine',pick:'raw',nmrPick:'derive',slopePick:'derive'}[id.split(':')[1]];
       if(section)el.querySelector('#analysis-'+section)?.scrollIntoView?.({block:'center',behavior:'instant'});
     }
   }
 }
}
function dialogOpen(){return sound.isOpen()||awards.isOpen()||logDialog.open;}
function canAdvanceEvent(){
 return screen==='event'&&s?.phase==='resolving'&&Turns.canAdvance(s.pending?.choice);
}
function canAdvanceIntro(){
 return screen==='intro'&&s?.phase==='intro'&&(currentIntro()==='monitor'||introScenes[currentIntro()]?.button==='次へ');
}
function advanceIntro(){
 if(s?.phase!=='intro'||screen!=='intro')return;
 const next=introScenes[currentIntro()].next;
 if(next)s.intro=next;else s.phase='week';
 if(save())nav(phase());
}
function advanceScene(){
 if(canAdvanceIntro()){advanceIntro();return;}
 if(screen==='reunion'){
   const visit=s.flags.alumniVisit;
   if(!visit||visit.line===1&&visit.questions)return;
   if(visit.line+1===visit.item.lines.length)LabMemories.finish(s);
   else visit.line++;
   if(save())nav(s.flags.alumniVisit?'reunion':phase());
   return;
 }
 if(screen==='memory'){
   el.querySelector('button[data-do="memory-next"]').click();
   return;
 }
 if(screen==='master'){
   if(!masterPage&&s.m.queue[0]&&!s.m.queue[0].choices?.length)masterAdvance('');
   return;
 }
 if(screen==='item-insight' && s.itemInsight){
   delete s.itemInsight;
   if(save())nav('bag');
   return;
 }
 if(screen==='action' && s.phase==='action'){
   const read=readKey();
   if(!G.advance(s))return;
   Reading.remember(read);
 }
 else if(canAdvanceEvent()){
   const read=readKey();
   if(!G.choose(s,'continue'))return;
   Reading.remember(read);
 }
 else if(screen==='receipt' && s.phase==='receipt')G.next(s);
 else return;
 if(save())nav(phase());
}
document.addEventListener('keydown',e=>{
 if(dialogOpen()||e.defaultPrevented||e.isComposing||e.keyCode===229||e.altKey||e.ctrlKey||e.metaKey||!['Enter',' '].includes(e.key))return;
 if(e.repeat){
   if(e.target.closest?.('button[data-do]'))e.preventDefault();
   return;
 }
 if(e.target.isContentEditable||e.target.closest?.('button,a,input,select,textarea,summary,[contenteditable="true"]'))return;
 const graduate=screen==='master'&&!masterPage&&s?.m?.queue[0]&&!s.m.queue[0].choices?.length;
 if(!graduate&&!canAdvanceIntro()&&!canAdvanceEvent()&&!['action','receipt','item-insight','memory','reunion'].includes(screen))return;
 if(slotChanged())return;
 e.preventDefault();advanceScene();
});
window.addEventListener('storage',e=>{
 if(copying&&(e.key===null||slots.some(slot=>slot.key===e.key)))return finishCopy(changedCopy);
 if(screen==='perks'&&(e.key===null||e.key?.startsWith('mslab.unlock.')||e.key?.startsWith('kotai-lab-b4.award.')))return render();
 if(screen==='backups'&&(e.key===null||slots.some(slot=>slot.key===e.key)))return render();
 if(e.key===null||e.key===Reading.settingKey){
   Reading.refreshSetting();
   if(['title','week','group','master'].includes(screen)){render();return;}
 }
 if(screen==='title'&&(e.key===null||e.key===LabAlumni.key||e.key?.startsWith('mslab.unlock.')||slots.some(record=>record.key===e.key)))render();
});
render();
})();

