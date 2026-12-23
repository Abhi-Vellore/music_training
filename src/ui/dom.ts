type Child = Node | string | number | null | undefined | false;

type Props = {
  class?: string;
  text?: string;
  title?: string;
  hidden?: boolean;
  disabled?: boolean;
  style?: string;
  type?: string;
  value?: string;
  attrs?: Record<string, string>;
  data?: Record<string, string>;
  on?: Partial<Record<keyof HTMLElementEventMap, (e: Event) => void>>;
  onclick?: (e: MouseEvent) => void;
};

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (props.class) node.className = props.class;
  if (props.text !== undefined) node.textContent = props.text;
  if (props.title) node.title = props.title;
  if (props.hidden) node.hidden = true;
  if (props.style) node.setAttribute('style', props.style);
  if (props.type) node.setAttribute('type', props.type);
  if (props.disabled) (node as HTMLButtonElement).disabled = true;
  if (props.value !== undefined) (node as HTMLInputElement).value = props.value;
  for (const [k, v] of Object.entries(props.attrs ?? {})) node.setAttribute(k, v);
  for (const [k, v] of Object.entries(props.data ?? {})) node.dataset[k] = v;
  for (const [k, fn] of Object.entries(props.on ?? {})) node.addEventListener(k, fn as EventListener);
  if (props.onclick) node.addEventListener('click', props.onclick as EventListener);
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    node.append(typeof c === 'number' ? String(c) : c);
  }
  return node;
}

export function clear(node: HTMLElement, ...children: Child[]): void {
  node.replaceChildren();
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    node.append(typeof c === 'number' ? String(c) : c);
  }
}
