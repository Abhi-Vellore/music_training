import './style.css';
import { createShell } from './ui/shell';
import { homeScreen } from './ui/home';
import { requestPersistence } from './storage/songs';
import { registerSW } from 'virtual:pwa-register';

// Offline support. If registration is interrupted it simply retries on the next load.
registerSW({ immediate: true, onRegisterError: (e) => console.warn('Offline cache not ready yet', e) });

void requestPersistence();

const root = document.querySelector<HTMLDivElement>('#app')!;
const nav = createShell(root);
nav.go(homeScreen());
