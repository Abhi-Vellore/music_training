import { h, clear, icon } from './dom';
import type { Navigator, Screen } from './shell';
import { songEditor, type EditorHandle } from './editor';
import { deleteSong, getSong, saveSong } from '../storage/songs';
import { songToMidi } from '../song/midi';
import type { Song } from '../song/model';

export function songScreen(id: string): Screen {
  let editor: EditorHandle | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: Song | null = null;

  const flush = () => {
    clearTimeout(timer);
    if (pending) void saveSong(pending);
    pending = null;
  };
  // Leaving the app (switching away on a phone, closing the tab) saves immediately.
  const onHide = () => flush();

  return {
    async render(root: HTMLElement, nav: Navigator) {
      const song = await getSong(id);
      if (!song) {
        nav.back();
        return;
      }
      let current = song;
      const status = h('small', { class: 'muted', text: 'Saved' });
      const title = h('b', { text: song.title });

      const exportMidi = () => {
        const blob = new Blob([songToMidi(current)], { type: 'audio/midi' });
        const url = URL.createObjectURL(blob);
        const a = h('a', { attrs: { href: url, download: `${current.title.replace(/[^\w -]+/g, '') || 'song'}.mid` } });
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      };

      window.addEventListener('pagehide', onHide);
      document.addEventListener('visibilitychange', onHide);
      editor = songEditor({
        song,
        layers: ['melody', 'chords', 'bass', 'drums', 'form'],
        studio: true,
        onChange: (s) => {
          current = s;
          title.textContent = s.title;
          pending = s;
          status.textContent = 'Saving…';
          clearTimeout(timer);
          timer = setTimeout(() => {
            flush();
            status.textContent = 'Saved';
          }, 400);
        },
      });

      const menu = h(
        'div',
        { class: 'song-menu', hidden: true },
        h('button', { class: 'ghost-button', text: 'Export MIDI (for GarageBand, Logic, Ableton…)', onclick: exportMidi }),
        h('button', {
          class: 'ghost-button danger',
          text: 'Delete this song',
          onclick: async () => {
            if (!confirm(`Delete "${current.title}"? This can't be undone.`)) return;
            pending = null;
            clearTimeout(timer);
            await deleteSong(current.id);
            nav.back();
          },
        }),
      );

      clear(
        root,
        h(
          'header',
          { class: 'lesson-head' },
          h('button', { class: 'icon-button', attrs: { 'aria-label': 'Back to Studio' }, onclick: () => nav.back() }, icon('back')),
          h('div', { class: 'lesson-title' }, h('small', { text: 'Studio' }), title),
          status,
          h('button', { class: 'icon-button', attrs: { 'aria-label': 'Song menu' }, onclick: () => (menu.hidden = !menu.hidden) }, icon('menu')),
        ),
        menu,
        editor.el,
      );
    },
    dispose() {
      flush();
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onHide);
      editor?.dispose();
    },
  };
}
