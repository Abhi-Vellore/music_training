import './style.css';
import { createShell } from './ui/shell';
import { composeScreen } from './ui/compose';
import { requestPersistence } from './storage/sketches';

void requestPersistence();

const root = document.querySelector<HTMLDivElement>('#app')!;
const nav = createShell(root);
nav.go(composeScreen());
