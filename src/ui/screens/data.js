import { h, toast } from '../dom.js';
import { header } from './common.js';
import { exportProgress, importProgress, resetProgress } from '../../trainer/progress.js';
import { attempts, addAttempt, clearHistory } from '../../trainer/history.js';

export function dataScreen(root) {
  root.append(header('Your data', { backTo: 'settings' }));
  const main = h('main');
  root.append(main);
  main.append(h('p', { style: { color: 'var(--muted)' } }, 'Everything stays on this device. Export a backup to move your progress to another phone or browser.'));

  const file = h('input', { type: 'file', accept: 'application/json', style: { display: 'none' }, onchange: async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (data.app !== 'earmap') throw new Error('Not an Earmap backup');
      importProgress(data.progress);
      await clearHistory();
      for (const a of data.history || []) {
        const { id, t, ...rest } = a;
        await addAttempt({ ...rest, t });
      }
      toast(`Imported ${data.history?.length || 0} answers`);
    } catch (err) {
      toast(`Couldn’t import: ${err.message}`);
    }
  } });

  main.append(h('div.panel',
    h('div.row', h('span.lbl', 'Export backup', h('span.hint', 'Progress and full answer history (JSON)')),
      h('button.btn.ghost', { onclick: async () => {
        const data = { app: 'earmap', version: 1, exported: new Date().toISOString(), progress: exportProgress(), history: await attempts() };
        const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
        const a = h('a', { href: URL.createObjectURL(blob), download: `earmap-backup-${new Date().toISOString().slice(0, 10)}.json` });
        document.body.append(a);
        a.click();
        a.remove();
      } }, 'Export')),
    h('div.row', h('span.lbl', 'Import backup', h('span.hint', 'Replaces what’s on this device')),
      h('button.btn.ghost', { onclick: () => file.click() }, 'Import')),
    h('div.row', h('span.lbl', 'Reset everything', h('span.hint', 'Levels, weights and history')),
      h('button.btn.ghost', { style: { color: 'var(--bad)' }, onclick: async () => {
        if (!confirm('Delete all your Earmap progress on this device? This can’t be undone.')) return;
        resetProgress();
        await clearHistory();
        toast('Progress reset');
      } }, 'Reset')),
    file));
}
