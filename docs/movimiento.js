import assemble from './assets/moments/letters-assemble/moment.js';
import * as motion from './assets/moments/lib.js';

const section = document.querySelector('[data-moment="letters-assemble"]');
const original = section.querySelector('h2').textContent;
const still = matchMedia('(prefers-reduced-motion: reduce), (max-width: 639px)');
let animation;
function update() {
  animation?.destroy();
  section.querySelector('h2').textContent = original;
  if (!still.matches) animation = assemble(section, { spread: 0.5 }, motion);
  else animation = null;
}
still.addEventListener('change', update);
update();
