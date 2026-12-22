// A bare interface for testing the game's logic: plain boxes, no styling to speak of.
// The real interface is src/ui/index.ts; open the page with ?ui=basic to use this one.
import type { UiDeps } from './types';

export function mountUi({ game, input, root }: UiDeps): void {
  const el = (tag: string, css: string, parent: HTMLElement = root) => {
    const e = document.createElement(tag);
    e.style.cssText = 'position:absolute;pointer-events:auto;background:#fffdf6;border:2px solid #14213a;border-radius:10px;padding:8px 12px;font:15px system-ui;max-width:520px;' + css;
    parent.append(e);
    return e;
  };
  const prompt = el('button', 'left:50%;bottom:90px;transform:translateX(-50%);');
  const box = el('div', 'left:50%;bottom:20px;transform:translateX(-50%);min-width:320px;');
  const log = el('div', 'right:12px;top:12px;white-space:pre-line;');
  const perf = el('div', 'left:12px;bottom:12px;font:12px ui-monospace,monospace;');
  prompt.hidden = box.hidden = true;
  prompt.dataset.test = 'prompt';
  box.dataset.test = 'box';
  log.dataset.test = 'log';
  prompt.onclick = () => game.interact();
  input.on('menu', () => game.toggleMenu());

  game.events.on('prompt', (p) => {
    prompt.hidden = !p;
    if (p) prompt.textContent = `E · ${p.text}`;
  });
  game.events.on('perf', (p) => (perf.textContent = `${p.fps} fps · ${p.calls} calls · ${Math.round(p.triangles / 1000)}k tris · ${p.quality}`));
  game.events.on('note', (n) => (log.textContent = `${n.title}: ${n.text}\n` + log.textContent));
  game.events.on('rewards', (rs) => {
    for (const r of rs) log.textContent = `${r.kind}${'amount' in r ? ' +' + r.amount : ''}${'quest' in r ? ' ' + r.quest.title : ''}${'badge' in r ? ' ' + r.badge.title : ''}\n` + log.textContent;
  });
  game.events.on('dialogue', (d) => {
    box.hidden = !d;
    if (!d) return;
    box.textContent = `${d.name}: ${d.lines[d.index]} `;
    const b = document.createElement('button');
    b.textContent = d.index + 1 < d.lines.length ? 'Next' : 'Close';
    b.dataset.test = 'next';
    b.onclick = () => game.advanceDialogue();
    box.append(b);
  });
  let key = '';
  game.events.on('station', (r) => {
    box.hidden = !r;
    if (!r) { key = ''; return; }
    const check = r.station.checks[r.checkIndex];
    const k = [r.phase, r.checkIndex, r.right.join(), r.sim?.readout().map((x) => x.value).join('|') ?? '', r.sim?.solved].join('~');
    if (k === key) return;
    key = k;
    box.textContent = '';
    const line = (t: string) => { const p = document.createElement('p'); p.style.margin = '4px 0'; p.textContent = t; box.append(p); };
    const btn = (t: string, fn: () => void, test: string, off = false) => { const b = document.createElement('button'); b.textContent = t; b.disabled = off; b.dataset.test = test; b.onclick = fn; box.append(b, ' '); };
    line(`${r.station.title} [${r.phase}]`);
    if (r.phase === 'question') { line(r.station.tryIt); btn('Start', () => game.stationNext(), 'next'); }
    if (r.phase === 'try' && r.sim) {
      for (const x of r.sim.readout()) line(`${x.label}: ${x.value}`);
      for (const c of r.sim.controls()) btn(c.label, c.run, 'sim-' + c.id, c.disabled);
      btn('Continue', () => game.stationNext(), 'next', !r.sim.solved);
    }
    if (r.phase === 'explain') { r.station.explain.forEach(line); btn('To the questions', () => game.stationNext(), 'next'); }
    if (r.phase === 'check') {
      line(check.prompt);
      if (check.kind === 'mcq') check.options.forEach((o, i) => btn(o, () => { const res = game.answerCheck(i); if (res) line((res.correct ? 'Correct. ' : 'Not quite. ') + res.feedback); }, 'opt-' + i));
      else { const inp = document.createElement('input'); inp.dataset.test = 'answer'; box.append(inp, ` ${check.unit} `); btn('Check', () => { const res = game.answerCheck(inp.value); if (res) line((res.correct ? 'Correct. ' : 'Not quite. ') + res.feedback); }, 'mark'); }
      btn('Next', () => game.checkNext(), 'next', !r.right[r.checkIndex]);
    }
    if (r.phase === 'stamp') { line(r.repeat ? 'Station done again.' : 'Stamp added to your passport!'); btn('Back to the campus', () => game.stationNext(), 'next'); }
    btn('Leave', () => game.leaveStation(), 'leave');
  });
}
