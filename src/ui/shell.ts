export type Screen = {
  render: (root: HTMLElement, nav: Navigator) => void | Promise<void>;
  /** Called before the next screen mounts. Must stop audio and free listeners. */
  dispose?: () => void;
};

export type Navigator = {
  go: (screen: Screen) => void;
  back: () => void;
};

/**
 * A stack, not a router. Four screens do not need URLs, and an offline PWA that
 * owns its own history is one fewer thing to get wrong on iOS.
 */
export function createShell(root: HTMLElement): Navigator {
  const stack: Screen[] = [];
  let current: Screen | null = null;

  const mount = (screen: Screen) => {
    current?.dispose?.();
    current = screen;
    root.innerHTML = '';
    void screen.render(root, nav);
  };

  const nav: Navigator = {
    go(screen) {
      if (current) stack.push(current);
      mount(screen);
    },
    back() {
      const previous = stack.pop();
      if (previous) mount(previous);
    },
  };

  return nav;
}

export function speak(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) return resolve();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.05;
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    // Safety net: iOS occasionally drops onend when backgrounded.
    const fallback = setTimeout(resolve, Math.max(2000, text.length * 90));
    utterance.onend = () => {
      clearTimeout(fallback);
      resolve();
    };
    speechSynthesis.speak(utterance);
  });
}

export function cancelSpeech(): void {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
