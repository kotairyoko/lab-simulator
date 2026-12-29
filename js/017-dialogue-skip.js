
'use strict';
globalThis.Reading = (() => {
  // Each conversation has its own entry, so two tabs can mark different lines
  // as read without replacing one another's progress or touching a save slot.
  const prefix='kotai-lab-b4.reading.';
  const settingKey=prefix+'enabled';
  const seenHere=new Set();
  let enabled=false;

  function refreshSetting() {
    try { enabled=localStorage.getItem(settingKey)==='on'; } catch {}
  }
  refreshSetting();

  function toggle() {
    enabled=!enabled;
    try { localStorage.setItem(settingKey,enabled?'on':'off'); } catch {}
  }

  function control() {
    return '<button type="button" class="reading-toggle" data-do="toggle-reading" aria-pressed="'+enabled+'" title="初めての会話、選択肢、結果では止まります">'+
      '<span>既読の会話を早送り</span><b aria-hidden="true">'+(enabled?'ON':'OFF')+'</b></button>';
  }

  function conversation(s) {
    const turn=s?.pending;
    if(!turn)return null;
    if(s.phase==='action'){
      const d=Turns.direction(s,turn);
      const subject=turn.id.startsWith('r:')?s.research.topic:
        turn.id.startsWith('campus:meet:')?s.flags.partner:turn.id==='campus:lounge'?turn.participants:'';
      return JSON.stringify(['action',turn.id,turn.title,subject,d.actor,d.actor==='self'?s.player.name:'',
        d.place,d.location,d.pose,d.line]);
    }
    const c=turn.choice;
    if(s.phase==='resolving' && c?.type==='campusOpening')return JSON.stringify(['campusOpening',c.key,c.text,s.player.name,c.partner]);
    if(s.phase==='resolving' && c?.type==='firstFigure')return JSON.stringify(['firstFigure',s.player.name,c.text]);
    if(s.phase==='resolving' && ['researchBeat','mentorAnswer'].includes(c?.type))return JSON.stringify([c.type,c.title,c.actor,c.partner,s.player.name,c.figure?.key,c.text]);
    if(s.phase==='resolving' && c?.type==='subReply'){
      const original=c.original, d=Turns.eventDirection(s,turn,c);
      return JSON.stringify(['subReply',original.type,original.key,c.title,original.text,d.partner,d.place,d.location,
        original.helper?.key,original.figure?.key,original.rawId,c.answerId,s.player.name,c.text]);
    }
    if(s.phase==='resolving' && c?.type==='paperGuide')return JSON.stringify(['paperGuide',c.text]);
    if(s.phase==='resolving' && c?.type==='fixedBeat'){
      if(c.figure || c.taFigure || c.lines?.length)return null;
      return JSON.stringify(['fixedBeat',c.event.key,c.week,c.text]);
    }
    if(s.phase!=='resolving'||c?.type!=='campus'||c.choices?.length!==1||c.applied||c.changes?.length||c.lines?.length)return null;
    const answer=c.choices[0];
    // Only acknowledgements are safe to forward. A sole remaining answer can
    // still be a decision (for example, declining dinner when short of cash).
    if(answer.id!=='help'&&!/^campus:event:(?:workMeet|walkMeet|pastExam|analysisIdea|linewidthIdea|t1tIdea|saturdaySnack|local|book|late)(?::|$)/.test(answer.id))return null;
    const d=Turns.eventDirection(s,turn,c);
    return JSON.stringify(['event',c.title,d.actor,d.place,d.location,d.pose,c.text,c.helper?.key,answer.id,answer.label]);
  }

  function remember(key) {
    if(!key||seenHere.has(key))return;
    seenHere.add(key);
    try { localStorage.setItem(prefix+key,'1'); } catch {}
  }

  function shouldSkip(key) {
    if(!enabled||!key)return false;
    if(seenHere.has(key))return true;
    try { return localStorage.getItem(prefix+key)==='1'; } catch {return false;}
  }

  return {settingKey,refreshSetting,toggle,control,conversation,remember,shouldSkip};
})();

