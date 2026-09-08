import './style.css';
import { requestPersistence } from './storage/sketches';

requestPersistence();

const app = document.querySelector<HTMLDivElement>('#app')!;

app.innerHTML = `
  <main id="launch">
    <button id="walk-mode" type="button" class="mode-button">Walk</button>
    <button id="train-mode" type="button" class="mode-button">Train</button>
  </main>
`;

document.querySelector<HTMLButtonElement>('#walk-mode')!.addEventListener('click', () => {
  // TODO: mount walk mode (Phase 1 — phrase counting drill)
});

document.querySelector<HTMLButtonElement>('#train-mode')!.addEventListener('click', () => {
  // TODO: mount train mode (Phase 2 — sequencer sandbox)
});
