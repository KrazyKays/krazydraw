// debug en premier : il doit écouter les erreurs avant le démarrage du jeu.
import './debug';

const version = document.querySelector('#version');
if (version) version.textContent = `Version ${__APP_VERSION__}`;
