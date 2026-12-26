import { alpacaTrim } from './01-alpaca-trim.js';
import { sushiSlap } from './02-sushi-slap.js';
import { octopusSpin } from './03-octopus-spin.js';
import { frogChoir } from './04-frog-choir.js';
import { scoopTower } from './05-scoop-tower.js';
import { burritoDefuse } from './06-burrito-defuse.js';
import { bearSneak } from './07-bear-sneak.js';
import { grannyCart } from './08-granny-cart.js';
import { capybaraSpa } from './09-capybara-spa.js';
import { raccoonMagic } from './10-raccoon-magic.js';
import { toastCatch } from './11-toast-catch.js';
import { pigeonMail } from './12-pigeon-mail.js';
import { balloonPopstar } from './13-balloon-popstar.js';
import { noodleTug } from './14-noodle-tug.js';
import { chameleonHide } from './15-chameleon-hide.js';
import { djHamster } from './16-dj-hamster.js';
import { bossOctoWash } from './17-boss-octo-wash.js';
import { bossSneezeZilla } from './18-boss-sneeze-zilla.js';
import { bossRatingsFinale } from './19-boss-ratings-finale.js';

export const GAME_REGISTRY = {
  'alpaca-trim': alpacaTrim,
  'sushi-slap': sushiSlap,
  'octopus-spin': octopusSpin,
  'frog-choir': frogChoir,
  'scoop-tower': scoopTower,
  'burrito-defuse': burritoDefuse,
  'bear-sneak': bearSneak,
  'granny-cart': grannyCart,
  'capybara-spa': capybaraSpa,
  'raccoon-magic': raccoonMagic,
  'toast-catch': toastCatch,
  'pigeon-mail': pigeonMail,
  'balloon-popstar': balloonPopstar,
  'noodle-tug': noodleTug,
  'chameleon-hide': chameleonHide,
  'dj-hamster': djHamster,
  'boss-octo-wash': bossOctoWash,
  'boss-sneeze-zilla': bossSneezeZilla,
  'boss-ratings-finale': bossRatingsFinale,
};

export function getGameModule(id) {
  return GAME_REGISTRY[id] || alpacaTrim;
}
