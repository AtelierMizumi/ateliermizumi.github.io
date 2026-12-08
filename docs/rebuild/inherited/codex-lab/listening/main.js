import { bindCompanion } from './companion.js';
import { bindNavigation } from './navigation.js';
import { bindPlayer } from './player.js';
import { bindEffects } from './preferences.js';
import { bindView } from './views.js';

const audio = document.querySelector('audio');
const dock = document.querySelector('.dock');
// Retry can call load() from a different URL within this same document.
audio.src = new URL(audio.getAttribute('src'), location.href).href;
bindPlayer(audio, dock);
bindEffects();
const present = bindCompanion(dock);
bindNavigation(main => {
  bindView(main);
  present(main);
});
