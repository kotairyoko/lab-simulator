
'use strict';
globalThis.Awards=(()=>{
  const {list,earned,earnedAlbum}=Milestones;
  const byId=new Map(list.map(item=>[item.id,item]));
  const prefix='kotai-lab-b4.award.';
  const groups=['すべて','成長・歴代','研究室生活','研究','修士課程','発表・論文','博士後期課程'];
  const sum=items=>items.reduce((n,item)=>n+item.points,0);
  const cup='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12v4c0 4-2.5 7-6 7s-6-3-6-7zM6 6H2v1c0 3 2 5 5 5M18 6h4v1c0 3-2 5-5 5M12 15v5M8 21h8"/><path d="m10 9 1.3 1.3L14 7.6"/></svg>';
  const lock='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg>';

  // One key per accomplishment makes unlocks idempotent across simultaneous
  // tabs. The balance is computed, never incremented from a save's progress.
  function ledger(storage){
    const owned=new Set(),unsaved=new Set();
    function refresh(){
      let readable=true;
      for(const item of list){
        try{
          if(storage.getItem(prefix+item.id)==='1'){
            owned.add(item.id);unsaved.delete(item.id);
          }else if(!unsaved.has(item.id))owned.delete(item.id);
        }catch{readable=false;}
      }
      return readable;
    }
    function remember(id){
      try{
        if(storage.getItem(prefix+id)==='1'){unsaved.delete(id);return false;}
        storage.setItem(prefix+id,'1');
        if(storage.getItem(prefix+id)==='1')unsaved.delete(id);else unsaved.add(id);
      }catch{unsaved.add(id);}
      return true;
    }
    function retry(){for(const id of unsaved)remember(id);}
    function register(ids,skip){
      // Replacing a large slot can free space. Commit previous awards as soon
      // as play resumes, even if this new character has earned nothing yet.
      if(unsaved.size)retry();
      const fresh=[];
      for(const id of ids){
        if(owned.has(id)||skip?.(id))continue;
        owned.add(id);
        if(remember(id))fresh.push(byId.get(id));
      }
      return fresh;
    }
    // A pre-update D1 preset only lists the awards known at the time it
    // was saved. Exclude the preset's pre-PhD work under today's rules too.
    const inherited=new Map();
    function collect(s,debug=false){
      if(!s||debug)return [];
      const baseline=s.flags?.doctorBaseline,lab=s.m?.lab;
      if(!Array.isArray(baseline))return register(earned(s));
      if(!inherited.has(lab)&&['home','macro','beam'].includes(lab)&&globalThis.DTrial){
        const preset=DTrial(lab);
        inherited.set(lab,{ids:new Set(earned(preset)),stats:preset.stats});
      }
      const preset=inherited.get(lab);
      let repeated;
      return register(earned(s),id=>{
        if(!baseline.includes(id)&&!preset?.ids.has(id))return false;
        repeated??=Milestones.repeatedResearch(s,preset?.stats);
        return !repeated.has(id);
      });
    }
    function collectAlbum(entries){
      return register(earnedAlbum(entries));
    }
    refresh();
    // Keep temporary awards visible to the player, but never authorize an
    // unlock with them. A failed read must not fall back to a stale balance.
    const saved=id=>owned.has(id)&&!unsaved.has(id);
    return {owned,collect,collectAlbum,refresh,retry,saved,
      get savedTotal(){return sum(list.filter(item=>saved(item.id)));},
      get temporary(){return unsaved.size>0;},
      get total(){return sum([...owned].map(id=>byId.get(id)));}};
  }
  function create(){
    const $=id=>document.getElementById(id);
    let storage;
    try{storage=localStorage;}catch{}
    const book=ledger(storage);
    const account={
      total:()=>book.refresh()?book.savedTotal:null,
      has:id=>book.refresh()&&book.saved(id),
      get temporary(){return book.temporary;},
      retry(){book.retry();book.refresh();summary();}
    };
    const open=$('awards-open'),dialog=$('awards-dialog'),notice=$('award-notice');
    let group=0,mode='all',timer,latest=[];
    open.innerHTML=cup+'<span>実績</span><strong></strong>';
    function summary(){
      const points=book.total+' pt';
      open.querySelector('strong').textContent=points;
      open.setAttribute('aria-label','実績　'+book.owned.size+'件達成　'+points);
      open.title='実績　'+points;
    }
    const phrases=['','★','★★','★★★','★★★★'];
    function card(item){
      const done=book.owned.has(item.id);
      return '<li class="award-card'+(done?' is-earned':'')+'" data-difficulty="'+item.difficulty+'">'+
        '<div class="award-stamp">'+(done?cup:lock)+'</div>'+
        '<div class="award-details"><div class="award-line"><h3>'+(!done&&item.id.startsWith('theory-')&&!globalThis.MPerks?.owned('theory')?'？？？':item.title)+'</h3><b>'+item.points+' pt</b></div>'+
        (done?'<p>'+item.description+'</p>':'')+'<div class="award-rank"><span aria-label="難度 '+item.difficulty+'">'+phrases[item.difficulty]+'</span>'+
        (done?'獲得済み':'未達成')+(!group?'<small>'+item.group+'</small>':'')+'</div></div></li>';
    }
    function paintList(){
      const {left}=MPerks.balance(account);
      const all=group?list.filter(item=>item.group===groups[group]):list;
      const shown=all.filter(item=>mode==='all'||book.owned.has(item.id)===(mode==='done'));
      const found=all.filter(item=>book.owned.has(item.id)).length;
      $('awards-amount').innerHTML='<span>累計 '+book.total+' pt</span><span>利用可 '+(left===null||left<0?'要確認':left+' pt')+'</span>';
      $('awards-count').textContent=book.owned.size+' / '+list.length+' 件達成';
      $('awards-progress').max=list.length;
      $('awards-progress').value=book.owned.size;
      $('awards-filter-count').textContent=found+' / '+all.length+' 件達成';
      $('awards-unsaved').hidden=!book.temporary;
      dialog.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.group===group)));
      $('award-list').innerHTML=shown.length?shown.map(card).join(''):
        '<li class="award-empty">'+(mode==='done'?'まだ獲得した実績はありません。':'このカテゴリーの実績はすべて獲得しました。')+'</li>';
      $('awards-scroll').scrollTop=0;
    }
    function hide(){clearTimeout(timer);notice.hidden=true;open.classList.remove('new-award');latest=[];}
    function announce(fresh){
      clearTimeout(timer);
      latest.push(...fresh);
      open.classList.add('new-award');
      timer=setTimeout(hide,3800);
    }
    function show(){
      const newest=latest.at(-1);
      hide();book.refresh();book.retry();summary();
      group=newest?groups.indexOf(newest.group):0;
      mode=newest?'done':'all';
      $('awards-filter').value=mode;
      paintList();
      dialog.showModal();
      if(newest){
        const cards=Array.from($('award-list').children);
        cards.find(row=>row.querySelector('h3')?.textContent===newest.title)?.scrollIntoView({block:'nearest'});
      }
    }
    $('awards-groups').innerHTML=groups.map((name,i)=>'<button type="button" data-group="'+i+'">'+
      (name==='博士後期課程'?'博士<span>後期</span>課程':name)+'</button>').join('');
    $('awards-groups').addEventListener('click',e=>{
      const b=e.target.closest('[data-group]');if(!b)return;
      group=Number(b.dataset.group);paintList();
    });
    $('awards-filter').addEventListener('change',e=>{mode=e.target.value;paintList();});
    $('awards-close').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
    open.addEventListener('click',show);
    window.addEventListener('storage',e=>{
      if(e.key!==null&&!e.key.startsWith(prefix)&&!e.key.startsWith('mslab.unlock.'))return;
      book.refresh();summary();if(dialog.open)paintList();
    });
    summary();
    return {
      account,isOpen:()=>dialog.open,
      scan(slots,members){
        hide();
        for(const slot of slots)book.collect(slot.state);
        book.collectAlbum(members);
        book.retry();summary();
      },
      checkAlbum(members){
        const fresh=book.collectAlbum(members);
        if(fresh.length){summary();announce(fresh);}
      },
      check(s){
        const fresh=book.collect(s);
        if(fresh.length){summary();announce(fresh);}
      }
    };
  }
  return {ledger,create};
})();

