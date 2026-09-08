import type { InputHub } from './hub';

export type MediaSessionBinding = {
  available: boolean;
  dispose: () => void;
};

/**
 * Headphone next/previous become the two drill answers. Metadata matters: iOS
 * will not surface transport controls for a session with no metadata at all.
 */
export function bindMediaSession(hub: InputHub): MediaSessionBinding {
  const session = navigator.mediaSession;
  if (!session) return { available: false, dispose: () => {} };

  session.metadata = new MediaMetadata({
    title: 'Commute Music — drill',
    artist: 'Next = beat · Previous = the 1',
    album: 'Training',
  });

  try {
    session.setActionHandler('nexttrack', () => hub.emitPrimary());
    session.setActionHandler('previoustrack', () => hub.emitSecondary());
    // Claimed so a stray press doesn't tear down the silent keepalive loop.
    session.setActionHandler('play', () => {});
    session.setActionHandler('pause', () => {});
  } catch {
    return { available: false, dispose: () => {} };
  }

  session.playbackState = 'playing';

  return {
    available: true,
    dispose: () => {
      try {
        session.setActionHandler('nexttrack', null);
        session.setActionHandler('previoustrack', null);
        session.setActionHandler('play', null);
        session.setActionHandler('pause', null);
      } catch {
        // Nothing to unwind.
      }
      session.playbackState = 'none';
    },
  };
}
