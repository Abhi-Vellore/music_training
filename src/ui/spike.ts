import type { Navigator, Screen } from './shell';
import { el } from './shell';
import { InputHub } from '../input/hub';
import { bindMediaSession } from '../input/media-session';
import { startAudio, audioReady } from '../audio/tone-setup';
import { playKick, playNote } from '../audio/synths';
import { setBpm, startTransport, stopTransport, transport } from '../audio/transport';

/**
 * The Phase 0 spike, as a screen you can run on the actual phone.
 *
 * The whole eyes-free design rests on one assumption that cannot be tested on a
 * laptop: that headphone buttons reach the app as drill input, with the screen
 * locked and the phone in a pocket. This records the evidence.
 *
 * Everything is written to localStorage the moment it happens, because the
 * interesting events occur while the screen is off and iOS may kill the page
 * before you look at it. The log is the deliverable, not the live view.
 */

const LOG_KEY = 'commute-music:spike-log';
const MAX_ENTRIES = 300;

type LogEntry = { t: number; kind: string; detail: string };

function readLog(): LogEntry[] {
  try {
    const raw = localStorage.getItem(LOG_KEY);
    return raw ? (JSON.parse(raw) as LogEntry[]) : [];
  } catch {
    return [];
  }
}

function appendLog(kind: string, detail: string): void {
  try {
    const entries = readLog();
    entries.push({ t: Date.now(), kind, detail });
    localStorage.setItem(LOG_KEY, JSON.stringify(entries.slice(-MAX_ENTRIES)));
  } catch {
    // A full or unavailable store shouldn't take the spike down.
  }
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // iOS Safari's own flag, which predates display-mode.
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function formatTime(t: number): string {
  return new Date(t).toLocaleTimeString(undefined, { hour12: false });
}

export function spikeScreen(): Screen {
  const hub = new InputHub();
  let media: { available: boolean; dispose: () => void } | null = null;
  let tickEvent: number | null = null;
  const teardown: Array<() => void> = [];

  return {
    async render(root: HTMLElement, nav: Navigator) {
      const heading = el('h1', 'screen-title', 'Phase 0 spike');
      const env = el('div', 'spike-env');
      const counters = el('div', 'spike-counters');
      const nextCount = el('div', 'spike-count');
      const prevCount = el('div', 'spike-count');
      const tickCount = el('div', 'spike-count');
      counters.append(nextCount, prevCount, tickCount);

      const hint = el(
        'p',
        'drill-hint',
        'Start, then lock the screen and pocket the phone. Press the headphone ' +
          'next and previous buttons a few times each. Come back and read the log.',
      );

      const logView = el('pre', 'spike-log');
      const startButton = el('button', 'primary-button', 'Start');
      const clearButton = el('button', 'ghost-button', 'Clear log');
      const back = el('button', 'ghost-button', 'Back');
      const controls = el('div', 'sandbox-controls');
      controls.append(startButton, clearButton, back);

      root.append(heading, env, counters, hint, logView, controls);

      let nextPresses = 0;
      let prevPresses = 0;
      let ticks = 0;

      const renderCounters = () => {
        nextCount.textContent = `next ${nextPresses}`;
        prevCount.textContent = `prev ${prevPresses}`;
        tickCount.textContent = `ticks ${ticks}`;
      };

      const renderLog = () => {
        const entries = readLog();
        logView.textContent = entries.length
          ? entries
              .slice(-60)
              .reverse()
              .map((e) => `${formatTime(e.t)}  ${e.kind.padEnd(12)} ${e.detail}`)
              .join('\n')
          : 'No events recorded yet.';
      };

      const renderEnv = () => {
        const audio = document.querySelector('audio');
        const rows: Array<[string, string]> = [
          ['installed PWA', isStandalone() ? 'yes' : 'no — add to home screen'],
          ['mediaSession API', 'mediaSession' in navigator ? 'present' : 'MISSING'],
          ['handlers bound', media?.available ? 'yes' : 'no'],
          ['audio started', audioReady() ? 'yes' : 'no'],
          ['keepalive element', audio ? (audio.paused ? 'PAUSED' : 'playing') : 'absent'],
          ['page', document.visibilityState],
        ];
        env.innerHTML = '';
        for (const [label, value] of rows) {
          const row = el('div', 'spike-row');
          row.append(el('span', 'spike-label', label), el('span', 'spike-value', value));
          env.append(row);
        }
      };

      const log = (kind: string, detail: string) => {
        appendLog(kind, detail);
        renderLog();
        renderEnv();
      };

      // Visibility transitions are what make the log interpretable: they mark
      // exactly when the phone went into the pocket.
      const onVisibility = () => log('visibility', document.visibilityState);
      document.addEventListener('visibilitychange', onVisibility);
      teardown.push(() => document.removeEventListener('visibilitychange', onVisibility));

      teardown.push(
        hub.onPrimary(() => {
          nextPresses++;
          renderCounters();
          log('nexttrack', `press ${nextPresses} while ${document.visibilityState}`);
        }),
      );
      teardown.push(
        hub.onSecondary(() => {
          prevPresses++;
          renderCounters();
          log('previoustrack', `press ${prevPresses} while ${document.visibilityState}`);
        }),
      );

      startButton.addEventListener('click', async () => {
        startButton.disabled = true;
        startButton.textContent = 'Running';

        await startAudio();
        log('audio', 'startAudio resolved');

        const audio = document.querySelector('audio');
        if (audio) {
          const onPause = () => log('keepalive', 'silent element PAUSED — session likely lost');
          const onPlay = () => log('keepalive', 'silent element playing');
          audio.addEventListener('pause', onPause);
          audio.addEventListener('play', onPlay);
          teardown.push(() => {
            audio.removeEventListener('pause', onPause);
            audio.removeEventListener('play', onPlay);
          });
        }

        media = bindMediaSession(hub);
        log('mediaSession', media.available ? 'handlers bound' : 'BINDING FAILED');

        // An audible pulse: if Tone.js audio dies when backgrounded, the tick
        // count stops advancing and you can hear exactly when it stopped.
        setBpm(90);
        const t = transport();
        tickEvent = t.scheduleRepeat((time: number) => {
          ticks++;
          playKick(time, ticks % 4 === 1);
          if (ticks % 4 === 1) playNote('A4', '16n', time);
          renderCounters();
          if (ticks % 8 === 0) log('tick', `${ticks} beats of audio survived`);
        }, '4n');
        startTransport();

        log('spike', `started, standalone=${isStandalone()}`);
      });

      clearButton.addEventListener('click', () => {
        localStorage.removeItem(LOG_KEY);
        nextPresses = 0;
        prevPresses = 0;
        ticks = 0;
        renderCounters();
        renderLog();
      });

      back.addEventListener('click', () => nav.back());

      renderCounters();
      renderLog();
      renderEnv();
      log('spike', `screen opened, standalone=${isStandalone()}`);
    },

    dispose() {
      if (tickEvent !== null) transport().clear(tickEvent);
      stopTransport();
      media?.dispose();
      for (const off of teardown) off();
      teardown.length = 0;
      hub.clear();
    },
  };
}
