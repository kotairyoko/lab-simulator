
'use strict';
globalThis.DialogueLog = (() => {
  function record(s, scene) {
    if (!Number.isInteger(scene?.week) || !Array.isArray(scene.lines)) return false;
    const lines = scene.lines
      .filter(line => typeof line?.text === 'string' && line.text.trim())
      // An extra ID is only needed if a cast member shares the player's name.
      .map(({speaker, text, actor}) => ({speaker: speaker || '', text,
        ...(actor && actor!=='self' && actor!=='me' && speaker===s.player.name ? {actor} : {})}));
    const changes = (scene.changes || []).filter(c => Number.isFinite(c.delta) && (c.delta !== 0 || G.levelText(c)))
      .map(({key, label, delta, after}) => ({key, label, delta, after}));
    if (!lines.length && !changes.length) return false;

    // Prior versions only kept weekly results. Save their boundary before adding the first scene.
    const log = s.dialogueLog ??= {legacyCount: s.history.length, scenes: []};
    const title = scene.title || '';
    const matches = old => old?.week === scene.week && old.title === title && old.lines.length === lines.length &&
      lines.every((line, i) => Campus.speakerName(line.speaker,s) === Campus.speakerName(old.lines[i].speaker,s) && line.text === old.lines[i].text);
    // Revisiting the weekly menus can show the same monologue or advice several times.
    const previous = scene.menuLine ? log.scenes.find(matches) : log.scenes.at(-1);
    if (matches(previous)) {
      // A resumed, previously displayed line may now supply an unambiguous ID.
      let refreshed=false;
      lines.forEach((line,i)=>{
        if(line.actor&&!previous.lines[i].actor){previous.lines[i].actor=line.actor;refreshed=true}
      });
      // An old save reopened on a result can still supply the original deltas.
      const withItems = changes.some(c => c.key?.startsWith('item:')) &&
        JSON.stringify(previous.changes) === JSON.stringify(changes.filter(c => !c.key?.startsWith('item:')));
      if (changes.length && (!previous.changes || withItems)) {
        previous.changes = changes;
        return true;
      }
      if (JSON.stringify(previous.changes || []) === JSON.stringify(changes)) return refreshed;
    }
    const entry = {week: scene.week, title, lines};
    if (scene.side) {
      entry.side = scene.side;
      entry.place = scene.place || 'room';
      if (scene.pet) entry.pet = scene.pet;
      if (scene.visitor) entry.visitor = scene.visitor;
    }
    if (changes.length) entry.changes = changes;
    log.scenes.push(entry);
    return true;
  }

  function reply(s, text) {
    const scene = s.dialogueLog?.scenes.at(-1);
    if (!scene || scene.reply || typeof text !== 'string' || !text.trim()) return false;
    scene.reply = text;
    return true;
  }

  function sYearLabel(){return "4回生　";}
  function renderWeekGroups(entries, renderEntry, openLatest) {
    const weeks = new Map();
    for (const entry of entries) {
      if (!weeks.has(entry.week)) weeks.set(entry.week, []);
      weeks.get(entry.week).push(entry);
    }
    return Array.from(weeks.keys()).sort((a, b) => b - a).map((week, i) =>
      '<details class="dialogue-log-week"' + (openLatest && i === 0 ? ' open' : '') + '><summary>' +
        (week>=52 ? MX.date(week-51) : (sYearLabel()+G.date(week))) + '</summary><div class="dialogue-log-scenes">' +
        weeks.get(week).map(renderEntry).join('') + '</div></details>'
    ).join('');
  }

  function view(s, ui, current) {
    const {esc} = ui;
    const citation=text=>globalThis.MOverlay?.displayReference(s,text)??text;
    const log = s.dialogueLog;
    const history = s.history.slice(0, log?.legacyCount ?? s.history.length);
    function scene(entry) {
      const rank = (speaker,actor) => Campus.rankAttr(actor||Campus.speakerId(s,speaker),entry.week>=52
        ? globalThis.MSocial?.speakerYear?.(s,speaker,Math.floor(entry.week/52),actor) : undefined);
      const lines = entry.lines.filter(({text}) => !G.itemNotice(text,entry.changes || [])).map(({speaker, text, actor}) =>
        '<div class="dialogue-log-line">' + (speaker ? '<strong'+rank(speaker,actor)+'>' + esc(entry.visitor?speaker:Campus.speakerName(speaker,s)) + '</strong>' : '') +
        '<p>' + esc(citation(text)) + '</p></div>'
      ).join('');
      const choice = entry.reply ? '<div class="dialogue-log-line dialogue-log-choice"><strong>選んだ答え</strong>' +
        '<p>' + esc(citation(entry.reply)) + '</p></div>' : '';
      const changes = (entry.changes || []).map(change => {
        const {key, label, delta, after} = change;
        const level = G.levelText(change);
        if (level) {
          const tone = delta > 0 ? 'gain' : delta < 0 ? 'loss' : '';
          return '<div><dt>' + esc(label) + '</dt><dd class="' + tone + '">' + esc(level) + '</dd></div>';
        }
        const unit = key === 'money' ? '円' : '';
        const amount = (delta > 0 ? '＋' : '−') + Math.abs(delta).toLocaleString('ja-JP') + unit;
        const total = Number.isFinite(after) ? '<small>（' + after.toLocaleString('ja-JP') + unit + '）</small>' : '';
        const itemClass = key?.startsWith('item:') ? ' class="dialogue-log-item"' : '';
        return '<div' + itemClass + '><dt>' + esc(label) + '</dt><dd class="' + (delta > 0 ? 'gain' : 'loss') + '">' +
          amount + total + '</dd></div>';
      }).join('');
      return '<article class="dialogue-log-scene"><h2>' + esc(entry.title) + '</h2>' + lines + choice +
        (changes ? '<dl class="dialogue-log-changes" aria-label="この場面での変化">' + changes + '</dl>' : '') + '</article>';
    }
    function weeklyRecord(entry) {
      return '<article class="dialogue-log-scene"><h3>' + esc(entry.title) + '</h3>' +
        (entry.lines || []).filter(line => typeof line === 'string').map(line => '<p>' + esc(line) + '</p>').join('') +
        '</article>';
    }
    const entries = log?.scenes || [];
    const scenes = renderWeekGroups(current ? [...entries,current] : entries, scene, true);
    const previous = history.length ? '<section class="dialogue-log-previous"><h2>以前のセーブの週間記録</h2>' +
      '<p>会話ログを付け始める前の週は、保存されていた行動と結果を読めます。</p>' +
      renderWeekGroups(history, weeklyRecord, !scenes) + '</section>' : '';
    return '<section class="dialogue-log"><header class="dialogue-log-header"><h1 id="conversation-title">会話ログ</h1>' +
      ui.btn('log-back', '戻る', 'btn dialogue-log-back') + '</header>' +
      '<div class="dialogue-log-body">' + scenes + previous +
      (!scenes && !previous ? '<p>会話が始まると、ここで読み返せます。</p>' : '') + '</div></section>';
  }
  return {record, reply, view};
})();

