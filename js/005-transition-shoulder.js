
'use strict';
globalThis.Shoulder = (() => {
  // Fix the recurrence pattern at acquisition, so later choices probe the same scenario.
  function observe(s, mode, sample) {
    const r = s.research;
    if (r.topic !== 'resist') return null;
    if (mode === 'initial' && !r.raw.length) {
      r.shoulderPattern = ['transient', 'sampleA', 'both'][G.int(s, 0, 2)];
    }
    if (!r.shoulderPattern) return null;
    const firstSample=r.raw[0]?.sample || sample;
    const visible = mode === 'initial' || r.shoulderPattern === 'both' ||
      (r.shoulderPattern === 'sampleA' && sample === firstSample);
    return {mode, visible};
  }

  function note(item) {
    if (!item?.shoulder) return '';
    const {mode, visible} = item.shoulder;
    if (mode === 'initial') return '試料'+item.sample+'の転移の高温側、'+shoulderTemperature(item.shoulder)+'付近で曲線の傾きがいったん緩んだ。';
    const feature = visible ? '小さな肩が見えた。' : '小さな肩は見分けられなかった。';
    if (mode === 'repeat') return '直前と同じ条件でもう一度測った。今回は' + feature;
    if (mode === 'fine') return '転移付近の測定点を増やした。細かい温度刻みで見ると、' + feature;
    return '試料' + item.sample + 'を' + (item.fieldLabel || (item.changed ? '0.3 T' : 'ゼロ磁場')) + 'で測ると、' + feature;
  }

  function shoulderTemperature(observation) {
    return (observation.temperatureK ?? 3.4).toFixed(1)+' K';
  }

  function notice(s, item, lines) {
    const seniors=Campus.present(s).filter(person=>/^[MD]/.test(person.year));
    const speaker=seniors.find(person=>person.id==='mio') || seniors[0];
    const text = 'ここ、気にならへん？　抵抗がすとんと落ちる少し手前、'+shoulderTemperature(item.shoulder)+'あたりに小さな肩があるやろ。もう一度測っても、同じ形になるかな？';
    const queued = G.queueSub?.(s, {actor:speaker.id, place:'lab', title:'転移の手前に、小さな肩', text,
      pose:'focus', applied:true, rawId:item.id, choices:[{id:'shoulder-seen', label:'気になる温度を覚えておく'}]});
    if (!queued) lines.push(speaker.name+'「' + text + '」');
  }

  // Keep source IDs and observed features with the figure, never the hidden scenario.
  function attach(graph, ...sources) {
    if (!sources.every(item => item?.shoulder)) return;
    graph.shoulderSources = sources.map(item => ({
      id:item.id, sample:item.sample, changed:item.changed, fieldT:Research.fieldOf(item), fine:item.fine,
      mode:item.shoulder.mode, visible:item.shoulder.visible, temperatureK:item.shoulder.temperatureK
    }));
  }

  function finding(graph) {
    const sources = graph?.shoulderSources || [];
    const [a] = sources;
    if (!a) return null;
    function result(kind, question, answer) {
      return {kind, text:answer, question, answer};
    }
    if (sources.length === 1) {
      if (graph.key.startsWith('slope:')) {
        return result('slope', '抵抗の変化率で見ると、肩の位置には何が見えますか？',
          a.visible ? '大きなピークの高温側に、もう一つ小さな山が見えました。'
            : '転移に伴う大きな山は見えましたが、肩にあたる小さな山は見分けられませんでした。');
      }
      if (a.mode === 'initial') return result('initial', '最初の一枚で、どこが気になりましたか？',
        '試料'+a.sample+'の転移の高温側、'+shoulderTemperature(a)+'付近に小さな肩が見えました。');
      const context = a.mode === 'fine' ? '温度の刻みを細かくしたこの測定' : '試料' + a.sample + 'のこの測定';
      return result(a.mode, a.mode === 'fine' ? '測定点を増やすと、肩の形はどこまで見えましたか？' :
        '今回の曲線では、転移の手前の肩は見えますか？',
        context + (a.visible ? 'では、抵抗が下がる手前に小さな肩が見えました。' : 'では、転移の手前に肩は見分けられませんでした。'));
    }

    const visible = sources.filter(item => item.visible);
    const absent = sources.filter(item => !item.visible);
    const measurements = items => items.map(item => '測定'+item.id).join('・');
    const count = sources.length+'本';
    let comparison;
    if (!absent.length) comparison = count+'すべての曲線で、転移の高温側に小さな肩が見えました。';
    else if (!visible.length) comparison = count+'とも、肩は見分けられませんでした。';
    else comparison = measurements(visible)+'では肩が見えましたが、'+measurements(absent)+'では見分けられませんでした。';

    const changes = Research.comparisonChanges(sources);
    if (changes.length > 1) return result('mixed', count+'の曲線で肩の見え方を比べるとき、測定条件の違いをどう扱いましたか？',
      comparison + '複数の条件が違うので、次は一つずつ変えて確かめたいです。');
    if (changes[0]==='sample') return result('sample', '試料AとBの曲線を'+count+'重ねましたね。肩はどの測定で見えましたか？', comparison);
    if (changes[0]==='field') return result('field', '磁場を変えた'+count+'の曲線では、肩はどう見えましたか？', comparison);
    if (changes[0]==='fine') return result('fine', '温度刻みの違う'+count+'の曲線を重ねると、肩はどう見えましたか？', comparison);
    return result('repeat', '同じ条件で'+sources.length+'回測ったんですね。肩は毎回見えましたか？', comparison);
  }
  return {observe, note, notice, attach, finding};
})();

