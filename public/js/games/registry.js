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
import { pizzaSpin } from './20-pizza-spin.js';
import { photoBomb } from './21-photo-bomb.js';
import { laserLimbo } from './22-laser-limbo.js';
import { pinataWhack } from './23-pinata-whack.js';
import { sushiMemory } from './24-sushi-memory.js';
import { ghostFlashlight } from './25-ghost-flashlight.js';
import { trafficStop } from './26-traffic-stop.js';
import { clawMachine } from './27-claw-machine.js';
import { bossKaijuStudio } from './28-boss-kaiju-studio.js';

// Wave C — Backstage & Balcony Chaos
import { hecklerMute } from './29-heckler-mute.js';
import { curtainRope } from './30-curtain-rope.js';
import { cueCardFlip } from './31-cue-card-flip.js';
import { propCatchBackstage } from './32-prop-catch-backstage.js';
import { spotlightFollow } from './33-spotlight-follow.js';
import { dressingRoomKnock } from './34-dressing-room-knock.js';
import { trapdoorSave } from './35-trapdoor-save.js';

// Wave D — Daredevil Stunts & Channel 88 Labs
import { stuntCannon } from './36-stunt-cannon.js';
import { plateSpinner } from './37-plate-spinner.js';
import { unicycleWire } from './38-unicycle-wire.js';
import { beakerMix } from './39-beaker-mix.js';
import { teslaZap } from './40-tesla-zap.js';
import { shrinkRay } from './41-shrink-ray.js';
import { springShoes } from './42-spring-shoes.js';

// Wave E — Wild Kitchen, Orchestra Pit & Sci-Fi Spoofs
import { flyingMeatballs } from './43-flying-meatballs.js';
import { soupSeason } from './44-soup-season.js';
import { orchestraGong } from './45-orchestra-gong.js';
import { animalDrums } from './46-animal-drums.js';
import { alpacasInOrbit } from './47-alpacas-in-orbit.js';
import { alienTranslator } from './48-alien-translator.js';
import { vaudevilleHook } from './49-vaudeville-hook.js';

// Wave F — Telethon, Vet Hospital & Live Variety Mayhem
import { telethonPhones } from './50-telethon-phones.js';
import { vetBandaid } from './51-vet-bandaid.js';
import { boomerangFish } from './52-boomerang-fish.js';
import { chorusLine } from './53-chorus-line.js';
import { pieCatapult } from './54-pie-catapult.js';
import { staticAntenna } from './55-static-antenna.js';
import { rubberChicken } from './56-rubber-chicken.js';

// Bosses 5–8 — Multi-Phase Theatrical Boss Showdowns
import { bossBalconyRoast } from './57-boss-balcony-roast.js';
import { bossStuntSpectacular } from './58-boss-stunt-spectacular.js';
import { bossMuppetLabs } from './59-boss-muppet-labs.js';
import { bossGrandOrchestra } from './60-boss-grand-orchestra.js';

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
  'pizza-spin': pizzaSpin,
  'photo-bomb': photoBomb,
  'laser-limbo': laserLimbo,
  'pinata-whack': pinataWhack,
  'sushi-memory': sushiMemory,
  'ghost-flashlight': ghostFlashlight,
  'traffic-stop': trafficStop,
  'claw-machine': clawMachine,
  'boss-octo-wash': bossOctoWash,
  'boss-sneeze-zilla': bossSneezeZilla,
  'boss-ratings-finale': bossRatingsFinale,
  'boss-kaiju-studio': bossKaijuStudio,

  // Wave C
  'heckler-mute': hecklerMute,
  'curtain-rope': curtainRope,
  'cue-card-flip': cueCardFlip,
  'prop-catch-backstage': propCatchBackstage,
  'spotlight-follow': spotlightFollow,
  'dressing-room-knock': dressingRoomKnock,
  'trapdoor-save': trapdoorSave,

  // Wave D
  'stunt-cannon': stuntCannon,
  'plate-spinner': plateSpinner,
  'unicycle-wire': unicycleWire,
  'beaker-mix': beakerMix,
  'tesla-zap': teslaZap,
  'shrink-ray': shrinkRay,
  'spring-shoes': springShoes,

  // Wave E
  'flying-meatballs': flyingMeatballs,
  'soup-season': soupSeason,
  'orchestra-gong': orchestraGong,
  'animal-drums': animalDrums,
  'alpacas-in-orbit': alpacasInOrbit,
  'alien-translator': alienTranslator,
  'vaudeville-hook': vaudevilleHook,

  // Wave F
  'telethon-phones': telethonPhones,
  'vet-bandaid': vetBandaid,
  'boomerang-fish': boomerangFish,
  'chorus-line': chorusLine,
  'pie-catapult': pieCatapult,
  'static-antenna': staticAntenna,
  'rubber-chicken': rubberChicken,

  // Bosses 5–8
  'boss-balcony-roast': bossBalconyRoast,
  'boss-stunt-spectacular': bossStuntSpectacular,
  'boss-muppet-labs': bossMuppetLabs,
  'boss-grand-orchestra': bossGrandOrchestra,
};

export function getGameModule(id) {
  return GAME_REGISTRY[id] || alpacaTrim;
}
