import './style.css';
import { createShell } from './ui/shell';
import { homeScreen } from './ui/home';
import { requestPersistence } from './storage/songs';

void requestPersistence();

const root = document.querySelector<HTMLDivElement>('#app')!;
const nav = createShell(root);
nav.go(homeScreen());
