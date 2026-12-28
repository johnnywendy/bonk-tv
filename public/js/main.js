import { CAST_ROSTER, getCastMember } from './art/castData.js';
import { renderCastSVG, prewarmCastBitmaps } from './art/castIllustrator.js';
import { prewarmPropBitmaps } from './art/propSprites.js';
import { SCENES } from './art/sceneBackdrops.js';
import { soundEngine } from './audio/soundEngine.js';
import { SocketClient } from './net/socketClient.js';
import { StageHost } from './engine/stageHost.js';
import { DifficultyScaler } from './engine/difficultyScaler.js';
import { PartyHost } from './party/partyHost.js';
import { drawQRCode } from './ui/qrCode.js';
import { GAME_REGISTRY, getGameModule } from './games/registry.js';

prewarmCastBitmaps();
prewarmPropBitmaps();

const $ = (id) => document.getElementById(id);

const FALLBACK_RANDOM_NAMES = [
  'Captain Bonk', 'Disco Alpaca', 'Noodle Baron', 'Turbo Mochi',
  'Sussy Croak', 'Glitter Koko', 'Chaos Nibbles', 'Yuzu Ninja',
  'Ramen Goblin', 'Mega Tako', 'Espresso Pidge', 'Sneaky Camo',
];

const REBUILT_SHOWCASE = [
  {
    id: 'alpaca-trim',
    num: '#01',
    badge: '🔍 HYPER-ZOOM MACRO',
    note: 'Screen-filling Alfonso close-up, clipper-tracking eyes, flinching pink ears & bokeh vanity bulbs.',
  },
  {
    id: 'bear-sneak',
    num: '#07',
    badge: '👁️ FIRST-PERSON POV',
    note: 'Deep perspective kitchen table, foreground glass cookie jar, reaching gloved paw & rocking-chair Olga.',
  },
  {
    id: 'trapdoor-save',
    num: '#35',
    badge: '🏠 DOLLHOUSE CUTAWAY',
    note: 'Split-level Broadway stage above + exposed timber rigging cellar, unwinding brass springs & floor levers.',
  },
  {
    id: 'static-antenna',
    num: '#55',
    badge: '📺 1970s CURVED CRT',
    note: 'Full-bleed walnut CRT TV cabinet, curved glass reflections, rabbit ears, analog VU needle & slide-rule tuner.',
  },
  {
    id: 'unicycle-wire',
    num: '#38',
    badge: '🎢 3RD-PERSON CHASE',
    note: 'Vertigo big-top high-wire chase behind Rocco over sawdust rings, bunting valance & flaming balance pole.',
  },
  {
    id: 'sushi-memory',
    num: '#24',
    badge: '🍱 TABLETOP DIORAMA',
    note: '3/4 cedar sushi bar, ribbed izakaya lanterns, wooden geta board, ceramic bento saucers & POV chopsticks.',
  },
  {
    id: 'noodle-tug',
    num: '#14',
    badge: '🍜 TABLETOP DIORAMA',
    note: 'Midnight ramen yatai bar with golden kitchen pass-through, chochin lanterns, ajitama bowls & slurping noodle.',
  },
  {
    id: 'dressing-room-knock',
    num: '#34',
    badge: '👁️ FIRST-PERSON POV',
    note: 'Eye-level backstage corridor with warm sconces, spilling vanity light, brass star beat-rings & POV fist.',
  },
  {
    id: 'octopus-spin',
    num: '#03',
    badge: '🔍 HYPER-ZOOM MACRO',
    note: 'Full-bleed vintage BONK-O-MATIC 88 washer bezel, giant riveted convex glass porthole & overflowing soap suds.',
  },
  {
    id: 'laser-limbo',
    num: '#22',
    badge: '💎 3RD-PERSON CHASE',
    note: 'Obsidian & gold museum vault corridor chase toward vanishing-point diamond dome with wall-to-wall lasers.',
  },
  {
    id: 'claw-machine',
    num: '#27',
    badge: '🕹️ ARCADE CABINET',
    note: 'Neon-pink Japanese UFO Catcher hardware frame with acrylic glass glare, 3-prong claw, candy joystick & DROP deck.',
  },
  {
    id: 'alpacas-in-orbit',
    num: '#47',
    badge: '🚀 3RD-PERSON CHASE',
    note: 'Star-Fox octagonal orbital trench run toward ringed gas giant & CH 88 docking airlock with Arwing thrusters.',
  },
  {
    id: 'sushi-slap',
    num: '#02',
    badge: '🍣 TABLETOP DIORAMA',
    note: '3/4 angled curved kaiten sushi bar with recessed wooden conveyor track, lacquer plate & slamming overhead POV slap glove.',
  },
  {
    id: 'frog-choir',
    num: '#04',
    badge: '🎼 FIRST-PERSON POV',
    note: 'Conductor podium & sweeping baton in foreground facing moonlit terraced lily-pad opera amphitheater under crystal chandelier.',
  },
  {
    id: 'burrito-defuse',
    num: '#06',
    badge: '🔍 HYPER-ZOOM MACRO',
    note: 'Full-bleed steaming microwave mesh door with Olga reflected in glass, 7-segment LED clock & chunky tactile STOP plunger.',
  },
  {
    id: 'capybara-spa',
    num: '#09',
    badge: '♨️ DOLLHOUSE CUTAWAY',
    note: 'Cross-section hinoki cypress onsen tub revealing warm submerged water, Mt. Fuji twilight silhouette, sakura branch & citrus gantry.',
  },
  {
    id: 'scoop-tower',
    num: '#05',
    badge: '🍦 FIRST-PERSON POV',
    note: 'Worm’s-eye POV looking steeply up from foreground Shiba paws & giant waffle cone toward converging parlor ceiling & spinning fan.',
  },
  {
    id: 'granny-cart',
    num: '#08',
    badge: '🛒 3RD-PERSON CHASE',
    note: 'High-speed supermarket Aisle 88 rocket-cart chase flanked by 3D labeled cereal shelves, fluorescent bays & glowing EXIT arch.',
  },
  {
    id: 'raccoon-magic',
    num: '#10',
    badge: '🎩 TABLETOP DIORAMA',
    note: 'Grand parlor 3/4 velvet magician table with crimson drapes, marquee arch, brass candelabras & sculpted white gloves swapping hats.',
  },
  {
    id: 'chameleon-hide',
    num: '#15',
    badge: '📸 DSLR VIEWFINDER',
    note: 'Full-bleed paparazzi DSLR optical viewfinder with studio softboxes, live exposure telemetry, grounded Camo & 3D open paint cans.',
  },
  {
    id: 'toast-catch',
    num: '#11',
    badge: '🍞 DOLLHOUSE CUTAWAY',
    note: 'Rooftop kitchen skylight cutaway over sunset Tokyo Tower, chrome twin-slot volcano toaster & foreground Shiba waiter platter.',
  },
  {
    id: 'pigeon-mail',
    num: '#12',
    badge: '✉️ FIRST-PERSON POV',
    note: 'Golden-hour skyscraper rooftop POV with cast-iron postbox, foreshortened sky-depth mail fling & swirling rooftop pigeons.',
  },
  {
    id: 'balloon-popstar',
    num: '#13',
    badge: '🎈 HYPER-ZOOM MACRO',
    note: 'Full-bleed glittery star-studded balloon filling the studio frame with brass PSI dial gauge, red valve & POV pumping gloves.',
  },
  {
    id: 'dj-hamster',
    num: '#16',
    badge: '🎧 FIRST-PERSON POV',
    note: 'Foreshortened Technics turntable platter, sweeping tonearm, twin club LED equalizer stacks & POV paw scratching golden vinyl.',
  },
  {
    id: 'pizza-spin',
    num: '#20',
    badge: '🍕 FIRST-PERSON POV',
    note: 'Worm’s-eye POV staring up at a vaulted brick pizzeria ceiling & warm brass pendant while spinning flying dough with POV Tako tentacles.',
  },
  {
    id: 'photo-bomb',
    num: '#21',
    badge: '📷 PRESS CAMERA FRAME',
    note: 'Vintage Graflex press viewfinder framing CH 88 PREMIERE velvet carpet, paparazzi strobes, golden framing reticles & mechanical shutter.',
  },
  {
    id: 'pinata-whack',
    num: '#23',
    badge: '🪅 FIRST-PERSON POV',
    note: 'Festive twilight fiesta courtyard with scalloped papel picado, swinging tissue-fringe piñata & foreground wooden slugger bat.',
  },
  {
    id: 'ghost-flashlight',
    num: '#25',
    badge: '🔦 FIRST-PERSON POV',
    note: 'Converging 1-point perspective studio basement shelves illuminated by a foreground chrome flashlight barrel sweeping volumetric beam.',
  },
  {
    id: 'traffic-stop',
    num: '#26',
    badge: '🚦 SHIBUYA DIORAMA',
    note: '3/4 Shibuya neon crosswalk with overhead LED gantry, steel curb rail, wet asphalt reflections & foreground gloved STOP/GO paddles.',
  },
  {
    id: 'heckler-mute',
    num: '#29',
    badge: '🎭 DOLLHOUSE CUTAWAY',
    note: 'Diagonal opera-house cutaway linking Box Seat #88 balcony slab & crystal chandelier down to Alfonso’s spotlighted podium.',
  },
  {
    id: 'curtain-rope',
    num: '#30',
    badge: '🪢 DOLLHOUSE CUTAWAY',
    note: 'Exposed brick proscenium wall cutaway splitting spotlighted Broadway stage & Diva Koko from the backstage fly-rope pulley gallery.',
  },
  {
    id: 'cue-card-flip',
    num: '#31',
    badge: '🎥 FIRST-PERSON POV',
    note: 'Cue-card assistant POV peering past Studio Camera #1’s glass teleprompter hood & fanned foam-core cards at Alfonso’s live anchor desk.',
  },
  {
    id: 'prop-catch-backstage',
    num: '#32',
    badge: '🎬 BACKSTAGE CHASE',
    note: 'Converging soundstage corridor with industrial pendant cones, glowing STAGE 88 doors, swinging boom-mics & 3D rolling prop crates.',
  },
  {
    id: 'spotlight-follow',
    num: '#33',
    badge: '💡 CATWALK POV',
    note: 'High-angle iron catwalk follow-spot operator POV with pivoting Fresnel barrel, dusty volumetric beam, iris ticks & Broadway footlights.',
  },
  {
    id: 'stunt-cannon',
    num: '#36',
    badge: '🎪 BIG-TOP DIORAMA',
    note: '3/4 striped circus big-top arena with bunting, bleachers, Rocco peeking from chrome cannon, blazing pedestal hoop & splash pool.',
  },
  {
    id: 'plate-spinner',
    num: '#37',
    badge: '🍽️ VAUDEVILLE DIORAMA',
    note: '3/4 Broadway vaudeville stage apron with gold-trimmed STAGE 88 valance, rattling AC vent, segmented bamboo poles & brass floor sockets.',
  },
  {
    id: 'beaker-mix',
    num: '#39',
    badge: '🧪 LAB DIORAMA',
    note: '3/4 mad-scientist lab workbench with backlit test-tube formula rack, bubbling Bunsen Erlenmeyer flask, Dr. Squeaks & 4 pouring reagent beakers.',
  },
  {
    id: 'tesla-zap',
    num: '#40',
    badge: '⚡ FUSE CABINET',
    note: 'Hinged steel high-voltage fuse-box cabinet with riveted bevels, catenary braided cables, ceramic sockets & crackling bus-bar sparks.',
  },
  {
    id: 'shrink-ray',
    num: '#41',
    badge: '🔬 OPTICAL SCOPE',
    note: 'Riveted brass Shrink-O-Matic optical scope with etched green/gold reticle, digital scale LCD, Dr. Squeaks porthole & recessed calibration bar.',
  },
  {
    id: 'spring-shoes',
    num: '#42',
    badge: '🏗️ SCAFFOLD CUTAWAY',
    note: 'Multi-story soundstage scaffold cutaway with parallax catwalk trusses, bolted hydraulic jump pads & Rocco rocketing upward.',
  },
  {
    id: 'flying-meatballs',
    num: '#43',
    badge: '🍝 CHEF POV',
    note: 'First-person trattoria chef POV over a bubbling cast-iron marinara cauldron, blazing brick oven, Chef Tako & foreground wooden ladle.',
  },
  {
    id: 'soup-season',
    num: '#44',
    badge: '🍜 CAULDRON MACRO',
    note: 'Hyper-zoom macro angled down into a steaming cast-iron ramen cauldron with foreground brass pepper mill, swirling broth & bolted thermometer.',
  },
  {
    id: 'orchestra-gong',
    num: '#45',
    badge: '🥁 PERCUSSION POV',
    note: 'Percussionist POV behind a massive hammered-brass gong peering across a mahogany orchestra pit at spotlighted Maestra Bella with crimson mallet.',
  },
  {
    id: 'animal-drums',
    num: '#46',
    badge: '🔥 DRUMMER POV',
    note: 'Seated first-person drummer POV behind a foreshortened 4-piece chrome-lugged neon kit facing Shiba Banzai on riser with twin foreground sticks.',
  },
  {
    id: 'alien-translator',
    num: '#48',
    badge: '🛸 CONTROL BOOTH',
    note: 'Sound-engineer broadcast booth window & curved holographic decoder CRT with analog VU meter, rotary dial, studio mics & 4 backlit switches.',
  },
  {
    id: 'vaudeville-hook',
    num: '#49',
    badge: '🪝 STAGE PROSCENIUM',
    note: 'Ornate crimson velvet Broadway proscenium with marquee bulb crest, glowing footlights, brass shepherd’s hook & mahogany stage-manager console.',
  },
  {
    id: 'telethon-phones',
    num: '#50',
    badge: '☎️ PLEDGE DIORAMA',
    note: 'High-angle 3/4 stepped mahogany telethon pledge bank below gold Channel 88 LED tote board, Calico headset operator & ringing donor phones.',
  },
  {
    id: 'vet-bandaid',
    num: '#51',
    badge: '🩹 EXAM LAMP MACRO',
    note: 'Clinical hyper-zoom macro onto Banzai under articulated chrome exam lamp, clipboard checklist, stainless tray & nitrile-gloved bandage hand.',
  },
  {
    id: 'boomerang-fish',
    num: '#52',
    badge: '🐟 AUDITORIUM POV',
    note: 'Foreground woven fish-net hoop over gilded velvet Broadway balconies, chandelier spotlight & Z-scaling boomerang studio trout.',
  },
  {
    id: 'chorus-line',
    num: '#53',
    badge: '💃 BROADWAY DIORAMA',
    note: 'Diagonal 3/4 Broadway wing shot with Art-Deco sunburst arch, overhead beat par-cans, bolted gold star floor-plate & receding kickline.',
  },
  {
    id: 'pie-catapult',
    num: '#54',
    badge: '🥧 CATAPULT POV',
    note: 'First-person POV behind a riveted spring-loaded wooden pie catapult aiming across velvet seats at 4 gilded comedy booths.',
  },
  {
    id: 'rubber-chicken',
    num: '#56',
    badge: '🐔 CHOIR HIGHWAY',
    note: 'Pitched 3/4 neon rhythm highway descending from Maestra Bella’s podium flanked by pipe-organs onto 4 brass-trimmed rubber-chicken pedestals.',
  },
  {
    id: 'boss-octo-wash',
    num: '#17',
    badge: '🎥 BOSS VIEWFINDER',
    note: 'Wet CH-88 broadcast camera viewfinder peering into a 3/4 laundromat with fluffy lens suds, lunging suction tentacles & emergency breaker deck.',
  },
  {
    id: 'boss-sneeze-zilla',
    num: '#18',
    badge: '🍨 PARLOR CUTAWAY',
    note: '1950s retro soda-fountain parlor cutaway with scalloped awning, syrup shelf, flush marble counter, fluted sundae goblet & chrome cherry gantry.',
  },
  {
    id: 'boss-ratings-finale',
    num: '#19',
    badge: '📺 CONTROL ROOM',
    note: 'CH-88 Master Control switcher desk with analog VU meter, T-bar fader & studio glass overlooking Mikan, sparking cables & 1000% Applause-O-Meter.',
  },
  {
    id: 'boss-kaiju-studio',
    num: '#28',
    badge: '🦖 KAIJU CHASE',
    note: 'Low-angle 3rd-person soundstage runway looking up at 50-ft Kaiju Mikan, miniature studio dollies, overhead strobe boom-mics & hydraulic trophy lift.',
  },
  {
    id: 'boss-balcony-roast',
    num: '#57',
    badge: '🎭 PROSCENIUM BOSS',
    note: 'Ornate low-angle Broadway proscenium look-up with scalloped velvet swags, footlights, Rocket Mecha-Box #88, insult rockets & Applause Cannon.',
  },
  {
    id: 'boss-stunt-spectacular',
    num: '#58',
    badge: '🎪 STUNT-CAM CHASE',
    note: 'Continuous 3rd-person stunt-cam: foreshortened brass circus cannon sighting flaming fire-hoops, cloud-rush sky-dive & parachute custard pie drop.',
  },
  {
    id: 'boss-muppet-labs',
    num: '#59',
    badge: '🧪 SILO CUTAWAY',
    note: 'Subterranean reactor silo cutaway with bubbling mutagen vats, cantilevered Tesla coil arms, klaxon roof beacons & copper emergency abort console.',
  },
  {
    id: 'boss-grand-orchestra',
    num: '#60',
    badge: '🎼 CONDUCTOR POV',
    note: 'First-person conductor POV behind velvet sheet-music stand with gloved ivory baton, crystal sconces, pipe organs & crimson-arch Mega Gong.',
  },
  {
    id: 'slaparazzi-live',
    num: 'P01',
    badge: '📸 DSLR VIEWFINDER',
    note: 'Paparazzi DSLR viewfinder framing a stepped Hollywood premiere red carpet with bulb marquee, brass stanchions, rule-of-thirds AF zone & press pit.',
  },
  {
    id: 'bumper-studio',
    num: 'P02',
    badge: '🏝️ SKY-MESA DIORAMA',
    note: '3/4 floating rocky sky-island mesa with deep faceted crags, swaying vines, spinning timber boardwalk & grass-capped clouds-sea islands.',
  },
  {
    id: 'hex-drop-panic',
    num: 'P03',
    badge: '🌊 LAGOON DIORAMA',
    note: 'Tall 3D extruded hexagonal stone pillars rising from a foaming turquoise lagoon with palm-frond sandbars, swimming fish & Alfonso on his cedar raft.',
  },
  {
    id: 'shell-shocked-studio',
    num: 'P04',
    badge: '🧸 TOYBOX DIORAMA',
    note: 'Sunlit hardwood playroom floor with alphabet blocks, crayon & marbles surrounding a raised brass-riveted wooden toybox, 3D crates & armored toy tanks.',
  },
  {
    id: 'snowball-ramen',
    num: 'P05',
    badge: '🏔️ GLACIER DIORAMA',
    note: '3/4 floating alpine ice-cap summit with craggy dark-granite cliff skirt, crystalline icicles, ski slalom flags, pine groves & snowy valley foothills.',
  },
  {
    id: 'bomb-roulette',
    num: 'P06',
    badge: '🎪 CARNIVAL DIORAMA',
    note: 'Sunlit carnival midway with Ferris wheel & Big-Top tent skyline, striped booth awning, extruded terracotta plaza, 3D bullseye bumpers & festoon lights.',
  },
  {
    id: 'spotlight-tag-lava',
    num: 'P07',
    badge: '👑 CASTLE COURTYARD',
    note: '3/4 royal palace courtyard with crenellated castle wall, arched gate, flanking blue turrets, 3D stalked polka-dot toadstools, rose hedges & golden beam.',
  },
  {
    id: 'paths-of-peril-tv',
    num: 'P08',
    badge: '🏴‍☠️ PIRATE SANDBAR',
    note: 'Tropical lagoon cove with rocky islet, Jolly Roger galleon, foaming surf sandbar, beach starfish, swaying palms & 3D hinged pirate treasure chests.',
  },
  {
    id: 'look-away-camera',
    num: 'P09',
    badge: '🎥 STUDIO PROSCENIUM',
    note: 'Prime-time TV studio proscenium with Art-Deco sunburst wall, truss spotlights, overhead boom camera crane, perspective floor & LED contestant podiums.',
  },
  {
    id: 'sneak-n-snore-olga',
    num: 'P10',
    badge: '🍪 BAKERY PERSPECTIVE',
    note: '1-point perspective cream-and-mint bakery aisle converging to Grandma Olga behind her marble counter & cookie jar with awning, shelves & 3D hiding boxes.',
  },
  {
    id: 'fake-news',
    num: 'L01',
    badge: '📰 NEWSROOM DESK',
    note: 'CH 88 Action News studio with world-map globe, Alfonso behind a curved anchor desk, breaking ticker, glossy perspective floor & newsroom chyron console.',
  },
  {
    id: 'caption-chaos',
    num: 'L02',
    badge: '💬 SUNDAY COMIC',
    note: 'Tilted Sunday-comic panel framed on warm Ben-Day halftone newsprint with analog VU applause meter, empty speech bubble & BONK Sunday Funnies banner.',
  },
  {
    id: 'impostor-star',
    num: 'L03',
    badge: '🕵️ POLICE LINEUP',
    note: 'Noir detective observation room with CAM 02 HUD, 4’6”–6’0” height chart, swinging interrogation cage lamp, mugshot lineup & tactical dossier console.',
  },
  {
    id: 'pitch-tank',
    num: 'L04',
    badge: '💡 INFOMERCIAL STAGE',
    note: 'Late-night Home-Shopping sunburst set with wooden blueprint easel, revolving display turntable, Dr. Squeaks, AS SEEN ON CH 88 badge & blueprint pad.',
  },
  {
    id: 'majority-meltdown',
    num: 'L05',
    badge: '⚖️ 50/50 SPLIT STAGE',
    note: 'Electric Cyan-vs-Magenta split studio with glowing 50/50 neon sign, tilting 3D mechanical balance seesaw fulcrum & dual-tone perspective studio floor.',
  },
  {
    id: 'ydk-bonk',
    num: 'L06',
    badge: '📺 90s QUIZ CRT',
    note: 'Retro comedy-club walnut curved CRT monitor with rolling mechanical cash odometer, twin brass dials, Alfonso live feed & golden quiz-show console.',
  },
  {
    id: 'dis-or-dat',
    num: 'L07',
    badge: '⚙️ CONVEYOR SORTER',
    note: 'Industrial CH 88 Sort-O-Matic gantry with converging yellow-chevron conveyor belt, mystery crate, twin cyan/yellow mechanical chutes & coil springs.',
  },
  {
    id: 'gibberish-tv',
    num: 'L08',
    badge: '📡 GLITCH OSCILLOSCOPE',
    note: 'Smoking, sparking rabbit-ear walnut CRT television beaming SMPTE bars & a live green audio oscilloscope waveform above a phosphor decoder rack.',
  },
  {
    id: 'auction-doom',
    num: 'L09',
    badge: '🔨 AUCTION PROSCENIUM',
    note: 'Crimson velvet auction hall with scalloped valance, brass chandelier, swinging chained mystery crate over trapdoor & Banzai at his gavel podium.',
  },
  {
    id: 'bonk-attack',
    num: 'L10',
    badge: '⚡ TESLA FINALE',
    note: 'Grand Finale arena with twin crackling copper Tesla coils, plasma coronas, drifting confetti, brass split-flap marquee & black-and-gold perspective floor.',
  },
];
const REBUILT_BY_ID = Object.fromEntries(REBUILT_SHOWCASE.map((r) => [r.id, r]));

const state = {
  screen: 'title',
  catalog: [],
  partyGames: [],
  modes: {},
  ramps: {},
  partyPresets: {},
  speedTiers: [],
  mutators: {},
  randomNames: FALLBACK_RANDOM_NAMES,
  myCastId: localStorage.getItem('bonk_cast') || 'alpaca',
  myName: localStorage.getItem('bonk_name') || '',
  room: null,
  playerId: null,
  tvId: null,
  isTvHost: false,
  practiceMode: false,
  practiceGameId: null,
  practiceQueue: REBUILT_SHOWCASE.map((r) => r.id),
  practiceLevel: 1,
  practiceOverclock: 0,
  practiceMutator: 'none', // none | random | mutatorId
  arcadeTab: 'showcase', // showcase | micro | bonkparty | latenight
  arcadeFilter: 'all',
  arcadeSearch: '',
  feverBg: false,
  inPartySession: false,
  peekTimer: null,
};

const socket = new SocketClient();
const stageHost = new StageHost($('game-canvas'), {
  timerFill: $('timer-fill'),
  timerText: $('timer-text'),
  promptBanner: $('prompt-banner'),
});
const partyHost = new PartyHost(
  $('game-canvas'),
  {
    timerFill: $('timer-fill'),
    timerText: $('timer-text'),
    controlsLayer: $('party-controls-layer'),
    lateNightLayer: $('latenight-layer'),
    skipIntroBtn: $('btn-skip-intro'),
  },
  (action) => socket.send({ type: 'party_action', action }),
  () => socket.send({ type: 'party_skip_intro' })
);

// Animated Variety Studio Background Loop
const bgCanvas = $('studio-bg');
const bgCtx = bgCanvas.getContext('2d');
let bgT = 0;
function tickBg(ts) {
  bgT = ts * 0.001;
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (bgCanvas.width !== w || bgCanvas.height !== h) {
    bgCanvas.width = w;
    bgCanvas.height = h;
  }
  SCENES.drawVarietyStudio(bgCtx, w, h, bgT, { fever: state.feverBg });
  requestAnimationFrame(tickBg);
}
requestAnimationFrame(tickBg);

function showScreen(name) {
  state.screen = name;
  ['title', 'lobby', 'stage', 'gameover', 'arcade'].forEach((s) => {
    $(`screen-${s}`).classList.toggle('active', s === name);
  });
  document.body.classList.toggle('in-stage', name === 'stage');
  $('room-pill').classList.toggle('hidden', !state.room || state.room.isArcadeParty);
  if (state.room && !state.room.isArcadeParty) $('room-pill').textContent = `CH: ${state.room.code}`;
  if (name === 'lobby') {
    if (!soundEngine.musicActive || soundEngine.activeTheme?.id !== 'lobby') {
      soundEngine.startLobbyGroove();
    }
  } else if (name === 'title' || name === 'arcade') {
    soundEngine.stopGroove();
  }
}

if (typeof window !== 'undefined') window.__bonkSound = soundEngine;

function showError(targetId, msg) {
  const el = $(targetId);
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._hideT);
  el._hideT = setTimeout(() => el.classList.add('hidden'), 4000);
}

function showLobbyNotice(msg) {
  const el = $('lobby-notice');
  if (!el || !msg) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._hideT);
  el._hideT = setTimeout(() => el.classList.add('hidden'), 5200);
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function pickRandomName() {
  const list = state.randomNames?.length ? state.randomNames : FALLBACK_RANDOM_NAMES;
  return list[Math.floor(Math.random() * list.length)];
}

// Pre-Join Green Room Peek (GET /api/room/:code)
let roomPeekSeq = 0;
async function fetchRoomPeek(rawCode) {
  const reqId = ++roomPeekSeq;
  const code = String(rawCode || '').trim().toUpperCase();
  const card = $('room-peek-card');
  if (!card) return;
  if (code.length < 4) {
    card.classList.add('hidden');
    card.innerHTML = '';
    return;
  }
  try {
    const res = await fetch(`/api/room/${encodeURIComponent(code)}`);
    if (reqId !== roomPeekSeq) return;
    if (!res.ok) {
      card.classList.remove('hidden');
      card.innerHTML = `<div class="peek-empty">📡 Channel <strong>${escapeHtml(code)}</strong> not live yet — double-check the 4-letter code!</div>`;
      return;
    }
    const data = await res.json();
    if (reqId !== roomPeekSeq) return;
    const pills = (data.players || [])
      .map(
        (p) => `
        <div class="peek-player">
          <div class="peek-ava">${renderCastSVG(p.castId, 'happy', { badge: false })}</div>
          <span>${escapeHtml(p.name)}${p.isHost ? ' 👑' : p.isBot ? ' 🤖' : ''}</span>
        </div>`
      )
      .join('');

    card.classList.remove('hidden');
    card.innerHTML = `
      <div class="peek-head">
        <span class="peek-live">● LIVE IN CHANNEL ${escapeHtml(data.code)}</span>
        <span class="peek-mode">${data.modeIcon || '📺'} ${escapeHtml(data.modeName)} • ${data.playerCount}/${data.maxPlayers} STARS</span>
        ${data.hasTvScreen ? '<span class="peek-tv">📺 TV ON</span>' : ''}
      </div>
      <div class="peek-roster">${pills || '<span style="opacity:0.8;font-size:12px">TV Host waiting for first star to join!</span>'}</div>
      ${data.takenCastIds?.length ? `<div class="peek-taken">Claimed stars: ${data.takenCastIds.map((id) => getCastMember(id).name).join(', ')}</div>` : ''}
    `;
  } catch {
    if (reqId !== roomPeekSeq) return;
    card.classList.add('hidden');
  }
}

// Modes & Rules Guide Modal (All 7 Modes!)
function openModesGuide() {
  const list = $('modes-guide-list');
  list.innerHTML = Object.values(state.modes)
    .map(
      (m) => `
      <div class="guide-card ${m.group === 'bonkparty' ? 'guide-party' : m.group === 'latenight' ? 'guide-late' : ''}">
        <div class="guide-badge">${escapeHtml(m.badge || '')}</div>
        <h3>${m.icon || '📺'} ${escapeHtml(m.name)}</h3>
        <p><strong>How to Win:</strong> ${escapeHtml(m.howToWin)}</p>
        <p><strong>The Twist:</strong> ${escapeHtml(m.twist)}</p>
        <p><strong>Vibe:</strong> ${escapeHtml(m.scaling)}</p>
        <div class="mode-detail-meta">
          <span class="mode-pill-tag">⏱️ ${escapeHtml(m.length)}</span>
          <span class="mode-pill-tag">🎯 ${escapeHtml(m.bestFor)}</span>
        </div>
      </div>`
    )
    .join('');

  $('tiers-guide-list').innerHTML = (state.speedTiers || [])
    .map(
      (t) => `
      <div class="tier-chip" data-tier="${t.level}">
        <strong>${escapeHtml(t.label)} (${t.multiplier.toFixed(2)}×)</strong>
        <div>${escapeHtml(t.note)}</div>
      </div>`
    )
    .join('');

  $('modes-modal').classList.remove('hidden');
  soundEngine.pop(1.15);
}

// Custom Party Playlist Picker Modal
function openCustomGamesModal() {
  const room = state.room;
  if (!room) return;
  const pool = state.partyGames.filter((g) => g.mode === room.mode);
  const selected = new Set(room.customGameIds || []);
  $('custom-modal-title').textContent = room.mode === 'bonkparty' ? 'PICK SUPER BONK PARTY GAMES' : 'PICK LATE NIGHT BONK GAMES';

  const renderGrid = () => {
    $('custom-games-grid').innerHTML = pool
      .map(
        (g) => `
        <button class="arcade-item ${selected.has(g.id) ? 'custom-picked' : ''}" data-gid="${g.id}">
          <div class="ai-ava">${renderCastSVG(g.star, selected.has(g.id) ? 'hyped' : 'idle')}</div>
          <div>
            <strong>${selected.has(g.id) ? '✅ ' : ''}${escapeHtml(g.title)}</strong>
            <span class="ai-sub">${escapeHtml(g.tagline)}</span>
          </div>
        </button>`
      )
      .join('');
    $('custom-games-grid').querySelectorAll('.arcade-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.gid;
        if (selected.has(id)) selected.delete(id);
        else selected.add(id);
        soundEngine.pop(selected.has(id) ? 1.25 : 0.9);
        socket.send({ type: 'set_custom_games', gameIds: [...selected] });
        renderGrid();
      });
    });
  };
  renderGrid();
  $('custom-games-modal').classList.remove('hidden');
}

// Title Screen Interactive Cast Parade
function buildTitleParade() {
  const parade = $('title-cast-parade');
  const featured = ['alpaca', 'capybara', 'shiba', 'owl', 'goat', 'mouse', 'hippo', 'cockatoo'];
  parade.innerHTML = featured
    .map(
      (id) => `
      <div class="parade-star" data-cast="${id}" title="${getCastMember(id).name}">
        ${renderCastSVG(id, 'happy')}
      </div>`
    )
    .join('');

  parade.querySelectorAll('.parade-star').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.dataset.cast;
      const c = getCastMember(id);
      soundEngine.bark(id, true);
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
      const line = c.banter[Math.floor(Math.random() * c.banter.length)];
      $('title-banter').textContent = `${c.name} (${c.role}): "${line}"`;
      el.innerHTML = renderCastSVG(id, Math.random() > 0.4 ? 'hyped' : 'shocked');
      setTimeout(() => {
        el.innerHTML = renderCastSVG(id, 'happy');
      }, 950);
    });
  });
}

function spawnFlyingSticker({ name, castId, sticker }) {
  const layer = $('sticker-layer');
  const el = document.createElement('div');
  el.className = 'flying-sticker';
  el.style.left = `${10 + Math.random() * 64}%`;
  el.style.bottom = `${14 + Math.random() * 24}%`;
  el.innerHTML = `
    <div class="st-ava">${renderCastSVG(castId, 'hyped', { transparent: true, badge: false })}</div>
    <div>
      <div style="font-size:10px;opacity:0.7;font-family:'Space Grotesk',sans-serif">${escapeHtml(name)}</div>
      <div>${escapeHtml(sticker)}</div>
    </div>
  `;
  layer.appendChild(el);
  soundEngine.bark(castId, true);
  setTimeout(() => el.remove(), 2250);
}

function updateMyStickerButton() {
  const me = getCastMember(state.myCastId);
  ['btn-my-sticker', 'btn-lobby-my-sticker'].forEach((id) => {
    const btn = $(id);
    if (btn) {
      btn.dataset.sticker = me.sticker;
      btn.textContent = me.sticker;
    }
  });
}

// Render Redesigned Green Room / Waiting Room
function renderLobby() {
  const room = state.room;
  if (!room) return;
  const myActor = state.playerId || state.tvId;
  const isHost = room.hostId === myActor;
  const me = room.players.find((p) => p.id === state.playerId);

  if (me && me.castId !== state.myCastId) {
    state.myCastId = me.castId;
    localStorage.setItem('bonk_cast', me.castId);
    updateMyStickerButton();
  }

  const maxPlayers = room.maxPlayers || (room.mode === 'bonkparty' ? 4 : 8);
  $('lobby-code').textContent = room.code;
  $('lobby-tv-tag').classList.toggle('hidden', !state.isTvHost);
  $('lobby-tv-connected').classList.toggle('hidden', !room.hasTvScreen || state.isTvHost);
  $('cast-picker-panel').classList.toggle('hidden', state.isTvHost);
  $('lobby-name-editor').classList.toggle('hidden', state.isTvHost);
  $('lobby-count').textContent = String(room.players.length);
  const maxEl = $('lobby-max');
  if (maxEl) maxEl.textContent = String(maxPlayers);
  const fillBtn = $('btn-fill-bots');
  if (fillBtn) {
    fillBtn.textContent = `⚡ FILL TO ${maxPlayers}`;
    fillBtn.disabled = room.players.length >= maxPlayers;
  }
  const addBtn = $('btn-add-bot');
  if (addBtn) addBtn.disabled = room.players.length >= maxPlayers;

  // Sync stage name input cleanly when not actively focused
  const nameInp = $('lobby-name-input');
  if (me && nameInp && document.activeElement !== nameInp) {
    nameInp.value = me.name;
  }

  // Guest Ready-Up Toggle & Live X/Y Ready Counter
  const humans = room.players.filter((p) => !p.isBot);
  const readyHumans = humans.filter((p) => p.ready || p.id === room.hostId).length;
  $('lobby-ready-count').textContent = `${readyHumans}/${humans.length} READY`;
  const readyBtn = $('btn-ready-toggle');
  if (me && !isHost) {
    readyBtn.classList.remove('hidden');
    readyBtn.textContent = me.ready ? '✅ READY!' : '⬜ READY UP';
    readyBtn.classList.toggle('btn-yellow', me.ready);
    readyBtn.classList.toggle('btn-dark', !me.ready);
  } else {
    readyBtn.classList.add('hidden');
  }

  // QR Code
  const qrBox = $('lobby-qr');
  qrBox.innerHTML = '';
  const qrCanvas = document.createElement('canvas');
  qrCanvas.style.width = '100%';
  qrCanvas.style.height = '100%';
  qrBox.appendChild(qrCanvas);
  const joinUrl = `${location.origin}/?join=${room.code}`;
  try { drawQRCode(qrCanvas, joinUrl, '#12101A', '#FFFFFF'); } catch { /* ignore */ }

  // DYNAMIC 4-SEAT (Party) OR 8-SEAT (Blitz/Late Night) STUDIO WAITING STAGE!
  const seatsHtml = [];
  const slotCount = Math.max(maxPlayers, room.players.length);
  for (let i = 0; i < slotCount; i++) {
    const p = room.players[i];
    if (p) {
      const c = getCastMember(p.castId);
      const isPMe = p.id === state.playerId;
      const isPHost = p.id === room.hostId;
      const badge = isPHost ? '👑 HOST' : p.isBot ? '🤖 BOT' : p.ready ? '✅ READY' : 'LIVE';
      seatsHtml.push(`
        <div class="seat-card filled ${isPMe ? 'is-me' : ''} ${p.ready || isPHost ? 'is-ready' : ''}">
          <div class="rc-ava">${renderCastSVG(p.castId, p.ready || isPHost ? 'hyped' : 'happy')}</div>
          <div style="min-width:0;flex:1">
            <div class="rc-name">${escapeHtml(p.name)}</div>
            <div class="rc-role">${c.name} • <span class="seat-badge">${badge}</span></div>
          </div>
          ${isHost && p.isBot ? `<button class="btn btn-small btn-dark rm-bot" data-bot="${p.id}" style="padding:2px 6px;font-size:11px">✕</button>` : ''}
        </div>`);
    } else {
      seatsHtml.push(`
        <div class="seat-card empty">
          <div class="seat-empty-icon">🎙️</div>
          <div class="seat-empty-txt">OPEN SEAT</div>
        </div>`);
    }
  }
  const playersBox = $('lobby-players');
  playersBox.classList.toggle('seats-4', maxPlayers <= 4);
  playersBox.innerHTML = seatsHtml.join('');
  playersBox.querySelectorAll('.rm-bot').forEach((btn) => {
    btn.addEventListener('click', () => socket.send({ type: 'remove_bot', botId: btn.dataset.bot }));
  });

  // 7 Modes Grouped Clearly: Flagship Party Modes (Super BONK Party & Late Night BONK) + 5 Micro-Game Modes
  const allModes = Object.values(state.modes);
  const flagship = allModes.filter((m) => m.group === 'bonkparty' || m.group === 'latenight');
  const microModes = allModes.filter((m) => m.group === 'micro');

  const modeBox = $('mode-selector');
  modeBox.innerHTML = `
    <div class="mode-flagship-grid">
      ${flagship
        .map(
          (m) => `
          <button class="mode-card flagship ${m.group} ${room.mode === m.id ? 'active' : ''}" data-mode="${m.id}" ${isHost ? '' : 'disabled'}>
            <div class="mode-flag-badge">${escapeHtml(m.badge)}</div>
            <strong>${m.icon} ${escapeHtml(m.name)}</strong>
            <span>${escapeHtml(m.length)}</span>
          </button>`
        )
        .join('')}
    </div>
    <div class="mode-sub-label">⚡ BONK BLITZ • MICRO-BLITZ (60 STAGES • LVL 1–10)</div>
    <div class="mode-grid">
      ${microModes
        .map(
          (m) => `
          <button class="mode-card ${room.mode === m.id ? 'active' : ''}" data-mode="${m.id}" ${isHost ? '' : 'disabled'}>
            <strong>${m.icon || ''} ${escapeHtml(m.name)}</strong>
            <span>${escapeHtml(m.length)}</span>
          </button>`
        )
        .join('')}
    </div>
  `;

  if (isHost) {
    modeBox.querySelectorAll('.mode-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundEngine.pop(1.1);
        socket.send({ type: 'set_mode', mode: btn.dataset.mode });
      });
    });
  }

  // Active Mode Rules Spotlight
  const activeMode = state.modes[room.mode];
  if (activeMode) {
    $('mode-detail-box').innerHTML = `
      <div><strong>${activeMode.icon || '📺'} ${escapeHtml(activeMode.name)}:</strong> ${escapeHtml(activeMode.howToWin)}</div>
      <div style="margin-top:3px;opacity:0.92">${escapeHtml(activeMode.twist)}</div>
      <div class="mode-detail-meta">
        <span class="mode-pill-tag">${escapeHtml(activeMode.badge || '')}</span>
        <span class="mode-pill-tag">🎯 ${escapeHtml(activeMode.bestFor)}</span>
      </div>
    `;
  }

  // Toggle Ramp Picker (for micro-game modes) vs Party Preset Picker (for bonkparty / latenight)
  const isPartyMode = room.mode === 'bonkparty' || room.mode === 'latenight';
  $('ramp-section').classList.toggle('hidden', isPartyMode);
  $('party-preset-section').classList.toggle('hidden', !isPartyMode);

  if (!isPartyMode) {
    const rampBox = $('ramp-selector');
    rampBox.innerHTML = Object.values(state.ramps)
      .map(
        (r) => `
        <button class="ramp-btn ${(room.ramp || 'classic') === r.id ? 'active' : ''}" data-ramp="${r.id}" title="${escapeHtml(r.desc)}" ${isHost ? '' : 'disabled'}>
          ${escapeHtml(r.name)}
        </button>`
      )
      .join('');
    if (isHost) {
      rampBox.querySelectorAll('.ramp-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          soundEngine.pop(1.25);
          socket.send({ type: 'set_ramp', ramp: btn.dataset.ramp });
        });
      });
    }
  } else {
    const presets = state.partyPresets?.[room.mode] || {};
    $('party-preset-head').textContent = room.mode === 'bonkparty' ? 'PARTY LENGTH (10 PURE-PVP GAMES)' : 'LATE NIGHT FORMAT (10 JACKBOX/YDKJ GAMES)';
    const pBox = $('party-preset-selector');
    pBox.innerHTML = Object.values(presets)
      .map(
        (pr) => `
        <button class="ramp-btn ${(room.partyPreset || 'quick') === pr.id ? 'active' : ''}" data-preset="${pr.id}" title="${escapeHtml(pr.desc)}" ${isHost ? '' : 'disabled'}>
          ${escapeHtml(pr.name)}${pr.id === 'custom' && room.customGameIds?.length ? ` (${room.customGameIds.length})` : ''}
        </button>`
      )
      .join('');
    if (isHost) {
      pBox.querySelectorAll('.ramp-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          soundEngine.pop(1.2);
          if (btn.dataset.preset === 'custom') {
            openCustomGamesModal();
          } else {
            socket.send({ type: 'set_party_preset', preset: btn.dataset.preset });
          }
        });
      });
    }
  }

  const botBox = $('bot-difficulty-selector');
  if (botBox && state.botDifficulties) {
    botBox.innerHTML = Object.values(state.botDifficulties)
      .map(
        (bd) => `
        <button class="ramp-btn ${(room.botDifficulty || 'normal') === bd.id ? 'active' : ''}" data-botdiff="${bd.id}" title="${escapeHtml(bd.desc)}" ${isHost ? '' : 'disabled'}>
          ${escapeHtml(bd.name)}
        </button>`
      )
      .join('');
    if (isHost) {
      botBox.querySelectorAll('.ramp-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          soundEngine.pop(1.2);
          socket.send({ type: 'set_bot_difficulty', difficulty: btn.dataset.botdiff });
        });
      });
    }
  }

  $('host-controls').classList.toggle('hidden', !isHost);
  $('guest-wait').classList.toggle('hidden', isHost);

  // STRICT UNIQUE CAST PICKER WITH LIVE OWNERSHIP STATES!
  if (!state.isTvHost) {
    const cg = $('cast-grid');
    cg.innerHTML = CAST_ROSTER.map((c) => {
      const holder = room.players.find((p) => p.castId === c.id);
      const isMine = holder && holder.id === state.playerId;
      const isHumanTaken = holder && !holder.isBot && !isMine;
      const isBotHeld = holder && holder.isBot;

      const stateClass = isMine ? 'selected' : isHumanTaken ? 'cast-locked-human' : isBotHeld ? 'cast-held-bot' : 'cast-open';
      const expr = isMine ? 'hyped' : isHumanTaken ? 'smug' : 'idle';
      const badgeHtml = isMine
        ? '<div class="cast-own-badge badge-you">YOU ★</div>'
        : isHumanTaken
        ? `<div class="cast-own-badge badge-human">CLAIMED BY ${escapeHtml(holder.name.slice(0, 9))}</div>`
        : isBotHeld
        ? '<div class="cast-own-badge badge-bot">BOT • TAP TO CLAIM</div>'
        : '<div class="cast-own-badge badge-open">OPEN</div>';

      return `
        <button class="cast-card ${stateClass}" data-cast="${c.id}" data-locked="${isHumanTaken ? '1' : '0'}" data-owner="${isHumanTaken ? escapeHtml(holder.name) : ''}">
          ${badgeHtml}
          <div class="cc-ava">${renderCastSVG(c.id, expr)}</div>
          <strong>${c.name}</strong>
          <span>${c.role}</span>
        </button>`;
    }).join('');

    cg.querySelectorAll('.cast-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.cast;
        if (btn.dataset.locked === '1') {
          btn.classList.remove('shake-no');
          void btn.offsetWidth;
          btn.classList.add('shake-no');
          soundEngine.bonk();
          $('cast-banter-toast').textContent = `🚫 ${getCastMember(cid).name} is claimed by ${btn.dataset.owner}! Pick any open star or steal one from a Bot!`;
          return;
        }
        state.myCastId = cid;
        localStorage.setItem('bonk_cast', cid);
        soundEngine.bark(cid, true);
        const c = getCastMember(cid);
        $('cast-banter-toast').textContent = `${c.name}: "${c.banter[Math.floor(Math.random() * c.banter.length)]}"`;
        updateMyStickerButton();
        socket.send({ type: 'update_profile', castId: cid });
      });
    });
  }
}

function renderLiveStrip() {
  const strip = $('live-strip');
  if (state.practiceMode || !state.room) {
    strip.innerHTML = '';
    return;
  }
  const room = state.room;
  strip.innerHTML = room.players
    .map((p) => {
      const expr = p.eliminated ? 'shocked' : p.roundStatus === 'passed' ? 'hyped' : p.roundStatus === 'failed' ? 'shocked' : 'idle';
      const hasBomb = room.bombHolderId === p.id;
      const hearts = room.mode === 'knockout' ? (p.eliminated ? '💀' : '❤️'.repeat(p.lives)) : '';
      const screws = room.mode === 'latenight' ? ` 🔩${p.screwsLeft ?? 0}` : '';
      return `
        <div class="strip-chip ${p.roundStatus} ${hasBomb ? 'bomb' : ''}" style="opacity:${p.eliminated ? 0.55 : 1}">
          <div class="sc-ava">${renderCastSVG(p.castId, expr)}</div>
          <div class="sc-info">
            <div>${escapeHtml(p.name)} ${hasBomb ? '💣' : ''} ${hearts}</div>
            <div style="color:var(--yellow)">★ ${p.score}${screws} ${p.streak >= 2 ? `🔥${p.streak}` : ''}</div>
          </div>
        </div>`;
    })
    .join('');

  const me = room.players.find((p) => p.id === state.playerId);
  if ((state.isTvHost || (me && me.eliminated)) && !state.inPartySession) renderTvMonitor();
}

function renderTvMonitor() {
  const room = state.room;
  if (!room) return;
  $('tv-player-cards').innerHTML = room.players
    .map((p) => {
      const expr = p.eliminated ? 'shocked' : p.roundStatus === 'passed' ? 'hyped' : p.roundStatus === 'failed' ? 'shocked' : 'panic';
      const statusText = p.eliminated
        ? 'AUDIENCE 💀'
        : p.roundStatus === 'passed'
        ? 'CLEAR!! ★'
        : p.roundStatus === 'failed'
        ? 'BONKED!!'
        : `${p.roundProgress}%`;
      const hearts = room.mode === 'knockout' && !p.eliminated ? ` ${'❤️'.repeat(p.lives)}` : '';
      return `
        <div class="tv-pcard ${p.roundStatus}" style="opacity:${p.eliminated ? 0.55 : 1}">
          <div class="tv-ava">${renderCastSVG(p.castId, expr)}</div>
          <div style="font-family:'Bungee',sans-serif;font-size:14px;margin-top:4px">${escapeHtml(p.name)}${hearts}</div>
          <div style="font-size:12px;font-weight:800;color:var(--yellow)">${statusText} • ★ ${p.score}</div>
          <div class="tv-prog"><div class="tv-prog-fill" style="width:${p.roundProgress}%"></div></div>
        </div>`;
    })
    .join('');
}

function updateArcadeHeading() {
  if (state.arcadeTab === 'showcase') {
    $('arcade-heading').textContent = `✨ CALIBRATION BATCH 1 — ${REBUILT_SHOWCASE.length} REBUILT PERSPECTIVES`;
    return;
  }
  if (state.arcadeTab !== 'micro') return;
  const lvlStr = state.practiceOverclock > 0 ? `OC +${state.practiceOverclock} ⚡` : `LVL ${state.practiceLevel}`;
  const mutStr = state.practiceMutator && state.practiceMutator !== 'none'
    ? ` • ${state.practiceMutator === 'random' ? '🎲 RANDOM MUTATOR' : (state.mutators?.[state.practiceMutator]?.badge || state.practiceMutator)}`
    : '';
  $('arcade-heading').textContent = `60 MICRO-BLITZ STAGES (${lvlStr}${mutStr})`;
}

// Solo Practice Arcade — 4 Tabs (Rebuilt Showcase + 60 Micro-Blitz + 10 Super BONK Party + 10 Late Night BONK)
function renderArcade() {
  const grid = $('arcade-grid');
  const isShowcase = state.arcadeTab === 'showcase';
  const isMicro = state.arcadeTab === 'micro';
  document.querySelectorAll('.arcade-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.tab === state.arcadeTab);
  });
  $('arcade-micro-toolbar').classList.toggle('hidden', !isMicro);
  $('arcade-party-note').classList.toggle('hidden', isMicro);

  if (isShowcase) {
    updateArcadeHeading();
    $('arcade-party-note').textContent = `✨ ${REBUILT_SHOWCASE.length} Rebuilt Perspectives (Hyper-Zoom Macro, First-Person POV, Dollhouse Cutaway, Isometric Diorama, 3rd-Person Chase & Diegetic Hardware). Tap any card to jump straight in!`;
    const byId = Object.fromEntries((state.catalog || []).map((g) => [g.id, g]));
    const partyById = Object.fromEntries((state.partyGames || []).map((g) => [g.id, g]));
    state.practiceQueue = REBUILT_SHOWCASE.filter((r) => byId[r.id]).map((r) => r.id);
    grid.innerHTML = REBUILT_SHOWCASE.map((item) => {
      const pm = partyById[item.id];
      const g = byId[item.id] || (pm
        ? { id: pm.id, title: pm.title, star: pm.star, prompt: pm.controlsIcon || pm.category, control: pm.mode === 'latenight' ? 'late night' : 'party' }
        : { id: item.id, title: item.id, star: 'alpaca', prompt: 'PLAY!', control: 'micro' });
      return `
        <button class="arcade-item showcase-item ${pm ? (pm.mode === 'latenight' ? 'boss' : 'party-item') : ''}" data-gid="${g.id}" data-party="${pm ? '1' : ''}">
          <div class="ai-ava">${renderCastSVG(g.star, 'hyped')}</div>
          <div>
            <div class="ai-persp-badge">${escapeHtml(item.badge)}</div>
            <strong><span class="ai-num">${item.num}</span>${escapeHtml(g.title)}</strong>
            <div class="ai-meta-row">
              <span class="ai-prompt">${escapeHtml(g.prompt)}</span>
              <span class="ai-type">${escapeHtml(g.control)}</span>
            </div>
            <span class="ai-sub">${escapeHtml(item.note)}</span>
          </div>
        </button>`;
    }).join('');

    grid.querySelectorAll('.arcade-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.party === '1') {
          launchPractice(btn.dataset.gid, state.practiceLevel);
          return;
        }
        state.practiceQueue = REBUILT_SHOWCASE.filter((r) => byId[r.id]).map((r) => r.id);
        launchPractice(btn.dataset.gid, state.practiceLevel);
      });
    });
  } else if (isMicro) {
    document.querySelectorAll('#arcade-lvl-picker .lvl-pill').forEach((btn) => {
      const lvl = Number(btn.dataset.lvl) || 1;
      const oc = Number(btn.dataset.oc) || 0;
      btn.classList.toggle('active', lvl === state.practiceLevel && oc === (state.practiceOverclock || 0));
    });
    updateArcadeHeading();
    const q = (state.arcadeSearch || '').trim().toLowerCase();
    const indexed = state.catalog.map((g, idx) => ({ g, num: `#${String(idx + 1).padStart(2, '0')}` }));
    const list = indexed.filter(({ g, num }) => {
      if (state.arcadeFilter === 'boss' && !g.isBoss) return false;
      if (state.arcadeFilter === 'standard' && g.isBoss) return false;
      if (state.arcadeFilter === 'rebuilt' && !REBUILT_BY_ID[g.id]) return false;
      if (q) {
        const hay = `${num} ${g.id} ${g.title} ${g.prompt} ${g.control} ${g.subtitle} ${REBUILT_BY_ID[g.id]?.badge || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    state.practiceQueue = list.map((x) => x.g.id);
    grid.innerHTML = list
      .map(({ g, num }) => {
        const implemented = Boolean(GAME_REGISTRY[g.id]);
        const rb = REBUILT_BY_ID[g.id];
        return `
          <button class="arcade-item ${rb ? 'showcase-item' : g.isBoss ? 'boss' : ''}" data-gid="${g.id}" style="opacity:${implemented ? 1 : 0.55}">
            <div class="ai-ava">${renderCastSVG(g.star, g.isBoss ? 'shocked' : 'hyped')}</div>
            <div>
              ${rb ? `<div class="ai-persp-badge">${escapeHtml(rb.badge)}</div>` : ''}
              <strong><span class="ai-num">${num}</span>${escapeHtml(g.title)}</strong>
              <div class="ai-meta-row">
                <span class="ai-prompt">${escapeHtml(g.prompt)}</span>
                <span class="ai-type">${escapeHtml(g.control)}</span>
              </div>
              <span class="ai-sub">${escapeHtml(rb ? rb.note : g.subtitle)}</span>
            </div>
          </button>`;
      })
      .join('');

    grid.querySelectorAll('.arcade-item').forEach((btn) => {
      btn.addEventListener('click', () => launchPractice(btn.dataset.gid, state.practiceLevel));
    });
  } else {
    const mode = state.arcadeTab;
    const list = state.partyGames.filter((g) => g.mode === mode);
    $('arcade-heading').textContent = mode === 'bonkparty'
      ? '10 SUPER BONK PARTY!! PURE-PVP SHOWDOWNS'
      : '10 LATE NIGHT BONK!! SHOWDOWNS';
    $('arcade-party-note').textContent = mode === 'bonkparty'
      ? '🎲 10 curated 4-player PvP couch brawls & mind-games — zero filler, bright stages, phone-native controls!'
      : '🎙️ Tap any Jackbox or You Don’t Know Jack showdown to play immediately against 3 hilarious AI Bots!';

    grid.innerHTML = list
      .map(
        (g) => `
        <button class="arcade-item ${mode === 'latenight' ? 'boss' : 'party-item'}" data-pid="${g.id}">
          <div class="ai-ava">${renderCastSVG(g.star, 'hyped')}</div>
          <div>
            <strong>${escapeHtml(g.title)}</strong>
            <div class="ai-meta-row">
              <span class="ai-prompt">${escapeHtml(g.controlsIcon || g.category)}</span>
              <span class="ai-type">${escapeHtml(g.category)}</span>
            </div>
            <span class="ai-sub">${escapeHtml(g.tagline)}</span>
          </div>
        </button>`
      )
      .join('');

    grid.querySelectorAll('.arcade-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundEngine.unlock();
        soundEngine.airhorn();
        const name = $('input-name')?.value.trim().slice(0, 14) || state.myName || 'Star';
        socket.send({
          type: 'start_arcade_party',
          gameId: btn.dataset.pid,
          name,
          castId: state.myCastId,
        });
      });
    });
  }
}

function stepPracticeGame(delta) {
  const queue = state.practiceQueue?.length ? state.practiceQueue : state.catalog.map((g) => g.id);
  if (!queue.length) return;
  const curIdx = queue.indexOf(state.practiceGameId);
  const nextIdx = curIdx === -1 ? 0 : (curIdx + delta + queue.length) % queue.length;
  soundEngine.pop(delta > 0 ? 1.25 : 0.95);
  launchPractice(queue[nextIdx], state.practiceLevel, state.practiceOverclock, state.practiceMutator);
}

function resolvePracticeMutator(mutKey) {
  if (!mutKey || mutKey === 'none') return null;
  const list = Object.values(state.mutators || {}).filter((m) => m.practiceAllowed !== false);
  if (mutKey === 'random') {
    return list.length ? list[Math.floor(Math.random() * list.length)] : null;
  }
  return state.mutators?.[mutKey] || null;
}

function updateMutatorChip(mutator) {
  const el = $('hud-mutator');
  if (!el) return;
  if (!mutator) {
    el.classList.add('hidden');
    return;
  }
  el.textContent = mutator.badge || mutator.name || '⚡ MUTATOR';
  const cls = mutator.color === 'cyan'
    ? 'chip-cyan'
    : mutator.color === 'yellow' || mutator.color === 'gold'
      ? 'chip-yellow'
      : mutator.color === 'kaizo'
        ? 'chip-kaizo'
        : 'chip-magenta';
  el.className = `hud-chip ${cls}`;
}

function launchPractice(gameId, level = state.practiceLevel, overclock = state.practiceOverclock, mutKey = state.practiceMutator) {
  const meta = state.catalog.find((g) => g.id === gameId);
  if (!meta) {
    const partyMeta = (state.partyGames || []).find((g) => g.id === gameId);
    if (!partyMeta) return;
    soundEngine.unlock();
    const name = $('input-name')?.value.trim().slice(0, 14) || state.myName || 'Star';
    const sendStart = (tries = 0) => {
      if (socket.ws && socket.ws.readyState === WebSocket.OPEN) {
        socket.send({ type: 'start_arcade_party', gameId, name, castId: state.myCastId });
      } else if (tries < 25) {
        setTimeout(() => sendStart(tries + 1), 150);
      }
    };
    sendStart();
    return;
  }
  partyHost.stop();
  state.inPartySession = false;
  const lvl = Math.max(1, Math.min(10, Number(level) || 1));
  const oc = lvl >= 10 ? Math.max(0, Math.min(6, Number(overclock) || 0)) : 0;
  state.practiceLevel = lvl;
  state.practiceOverclock = oc;
  const mutator = resolvePracticeMutator(mutKey);

  const tier = state.speedTiers[lvl - 1] || DifficultyScaler.getTier(lvl);
  const gameDurationMs = DifficultyScaler.computeDurationMs(meta.baseDurationMs, lvl, meta.isBoss, meta.control);
  const simSpeed = DifficultyScaler.computeSimSpeed(oc, { control: meta.control, mutatorId: mutator?.id || null });
  const durationMs = Math.round(gameDurationMs / simSpeed);
  const rawIntro = meta.isBoss
    ? Math.max(1150, 1780 - (lvl - 1) * 55 - oc * 35)
    : Math.max(580, (tier.introMs || 1450) - oc * 42);
  const introMs = mutator?.introScale ? Math.max(540, Math.round(rawIntro * mutator.introScale)) : rawIntro;

  const mod = getGameModule(gameId);
  state.practiceMode = true;
  state.practiceGameId = gameId;
  state.feverBg = Boolean(meta.isBoss || lvl >= 7 || oc > 0 || mutator);
  showScreen('stage');
  $('tv-monitor').classList.add('hidden');
  $('stage-overlay').classList.add('hidden');
  $('btn-practice-exit').classList.remove('hidden');
  $('btn-practice-prev')?.classList.remove('hidden');
  $('btn-practice-next')?.classList.remove('hidden');
  const rb = REBUILT_BY_ID[gameId];
  $('hud-round').textContent = rb ? rb.badge.replace(/^[^\s]+\s*/, '') : meta.isBoss ? 'BOSS LAB' : meta.control.toUpperCase();
  $('hud-speed').textContent = oc > 0 ? `OC +${oc} 💀` : tier.badge;
  $('hud-speed').className = `hud-chip ${lvl >= 9 || oc > 0 ? 'chip-kaizo' : lvl >= 6 ? 'chip-magenta' : lvl >= 3 ? 'chip-yellow' : 'chip-cyan'}`;
  updateMutatorChip(mutator);
  $('hud-lives').classList.add('hidden');
  $('hud-score').textContent = oc > 0 ? `OC +${oc}` : `LVL ${lvl}/10`;
  renderLiveStrip();

  const musicMult = (tier.multiplier || 1) * simSpeed;
  const musicIntensity = (lvl >= 9 || oc > 0) ? 2 : (lvl >= 6 || meta.isBoss || mutator) ? 1 : 0;
  soundEngine.startGameGroove(gameId, meta, musicMult, musicIntensity);

  stageHost.setCastContext(state.myCastId, ['alpaca', 'capybara', 'shiba', 'owl', 'goat', 'mouse', 'hippo']);
  stageHost.start(mod, {
    meta,
    durationMs,
    gameDurationMs,
    simSpeed,
    overclock: oc,
    mutator,
    introMs,
    outroMs: 1050,
    difficulty: lvl,
    seed: Math.floor(Math.random() * 99999),
    mode: 'vs',
    speedBanner: meta.isBoss
      ? `🚨 BOSS SHOWDOWN • ${oc > 0 ? `OC +${oc}` : `LVL ${lvl}`} 🚨`
      : oc > 0
        ? `⚡ OVERCLOCK +${oc} (${simSpeed.toFixed(2)}×) ⚡`
        : lvl >= 9
          ? `💀 ${tier.label} 💀`
          : '',
    onProgress: () => {},
    onComplete: () => {},
    onOutroEnd: (won) => {
      if (!state.practiceMode || state.screen !== 'stage') return;
      soundEngine.stopGroove();
      const lvlTag = oc > 0 ? `OC +${oc}` : `LVL ${lvl}`;
      $('overlay-kicker').textContent = won ? `${lvlTag} CLEAR!!` : `${lvlTag} BONKED!!`;
      $('overlay-kicker').classList.toggle('boss', !won || lvl >= 9 || oc > 0);
      $('overlay-title').textContent = meta.title;
      $('overlay-sub').textContent = won
        ? oc > 0
          ? `OVERCLOCK +${oc} CONQUERED!! Try pushing even higher or adding a Mutator!`
          : lvl < 10
            ? `Crushed it! Ready to crank up to LVL ${lvl + 1}${lvl + 1 >= 9 ? ' 💀 KAIZO' : ''}?`
            : 'YOU CONQUERED LVL 10 MAX BONK!! Ready for OVERCLOCK +1 ⚡?'
        : 'Shake it off and try again!';
      $('overlay-cast-row').innerHTML = `
        <div class="ov-mini ${won ? 'passed' : 'failed'}">
          <div class="ov-ava">${renderCastSVG(meta.star, won ? 'hyped' : 'shocked')}</div>
          <span>${getCastMember(meta.star).name}</span>
        </div>`;
      const nextBtn = lvl < 10
        ? `<button id="btn-next-lvl" class="btn btn-small btn-magenta">⚡ TRY LVL ${lvl + 1}!</button>`
        : oc < 6
          ? `<button id="btn-next-oc" class="btn btn-small btn-magenta">⚡ TRY OC +${oc + 1}!</button>`
          : '';
      $('overlay-callouts').innerHTML = `
        <button id="btn-retry-prac" class="btn btn-small btn-yellow">🔁 RETRY ${lvlTag}</button>
        <button id="btn-step-next-prac" class="btn btn-small btn-mint">▶ NEXT GAME</button>
        ${nextBtn}
        <button id="btn-all-prac" class="btn btn-small btn-cyan">🕹️ SELECT GAME</button>
      `;
      $('stage-overlay').classList.remove('hidden');
      $('btn-retry-prac')?.addEventListener('click', () => launchPractice(gameId, lvl, oc, mutKey));
      $('btn-step-next-prac')?.addEventListener('click', () => stepPracticeGame(1));
      $('btn-next-lvl')?.addEventListener('click', () => launchPractice(gameId, lvl + 1, 0, mutKey));
      $('btn-next-oc')?.addEventListener('click', () => launchPractice(gameId, 10, oc + 1, mutKey));
      $('btn-all-prac')?.addEventListener('click', () => {
        stageHost.stop();
        state.practiceMode = false;
        renderArcade();
        showScreen('arcade');
      });
    },
  });
}

// =========================================================================
// SOCKET EVENT HANDLERS (Lobby + Micro-Games + Super BONK Party + Late Night)
// =========================================================================
socket.on('room_joined', (msg) => {
  state.room = msg.room;
  state.playerId = msg.playerId;
  state.tvId = msg.tvId;
  state.isTvHost = Boolean(msg.isTvHost);
  state.practiceMode = false;
  state.inPartySession = false;
  partyHost.stop();
  stageHost.stop();
  showScreen('lobby');
  renderLobby();
  if (msg.notice) showLobbyNotice(msg.notice);
  soundEngine.airhorn();
});

socket.on('arcade_party_joined', (msg) => {
  state.room = msg.room;
  state.playerId = msg.playerId;
  state.tvId = null;
  state.isTvHost = false;
  state.practiceMode = false;
  state.inPartySession = true;
});

socket.on('room_state', (msg) => {
  state.room = msg.room;
  if (state.room.phase === 'lobby') {
    stageHost.stop();
    partyHost.stop();
    state.inPartySession = false;
    showScreen('lobby');
    renderLobby();
  } else {
    renderLiveStrip();
  }
});

socket.on('cast_locked', (msg) => {
  soundEngine.bonk();
  showLobbyNotice(`🚫 ${getCastMember(msg.castId).name} is already claimed by ${msg.lockedBy}! Pick any open star.`);
});

socket.on('error_msg', (msg) => {
  if (state.screen === 'lobby') showError('lobby-error', msg.error);
  else if (state.screen === 'title') showError('title-error', msg.error);
  else {
    let toast = document.getElementById('global-error-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'global-error-toast';
      toast.className = 'error-banner';
      toast.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:9999;max-width:min(92vw,520px);';
      document.body.appendChild(toast);
    }
    toast.textContent = msg.error;
    toast.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toast.classList.add('hidden'), 4200);
  }
  soundEngine.bonk();
});

socket.on('sticker_bomb', (msg) => {
  spawnFlyingSticker(msg);
});

// MICRO-GAMES: Live-Scene Pre-Roll Intro -> Active Play -> Expressive Outro -> Results!
socket.on('round_start', (msg) => {
  state.room = msg.room;
  state.inPartySession = false;
  partyHost.stop();
  const oc = Number(msg.overclock) || 0;
  const simSpeed = Number(msg.simSpeed) || 1;
  const mutator = msg.mutator || null;
  state.feverBg = Boolean(msg.isBoss || (msg.speedTier?.level >= 7) || oc > 0 || mutator);
  showScreen('stage');
  $('stage-overlay').classList.add('hidden');
  $('btn-practice-exit').classList.add('hidden');
  $('btn-practice-prev')?.classList.add('hidden');
  $('btn-practice-next')?.classList.add('hidden');
  $('btn-skip-intro').classList.add('hidden');

  const endlessLike = state.room.mode === 'endless' || state.room.mode === 'knockout';
  $('hud-round').textContent = endlessLike ? `SEG ${msg.roundIndex}` : `SEG ${msg.roundIndex}/${msg.roundLimit}`;
  if (msg.speedTier) {
    $('hud-speed').textContent = msg.speedTier.badge;
    $('hud-speed').className = `hud-chip ${msg.speedTier.level >= 9 || oc > 0 ? 'chip-kaizo' : msg.speedTier.level >= 6 ? 'chip-magenta' : msg.speedTier.level >= 3 ? 'chip-yellow' : 'chip-cyan'}`;
  }
  updateMutatorChip(mutator);
  const me = state.room.players.find((p) => p.id === state.playerId);
  if (state.room.mode === 'coop' || state.room.mode === 'endless') {
    $('hud-lives').classList.remove('hidden');
    $('hud-lives').textContent = '❤️'.repeat(Math.max(0, state.room.teamLives)) || '💔';
  } else if (state.room.mode === 'knockout' && me) {
    $('hud-lives').classList.remove('hidden');
    $('hud-lives').textContent = me.eliminated ? '💀 OUT' : '❤️'.repeat(Math.max(0, me.lives));
  } else {
    $('hud-lives').classList.add('hidden');
  }
  $('hud-score').textContent = `★ ${me ? me.score : state.room.teamScore}`;

  if (msg.isBoss) soundEngine.bossAlarm();
  else if (msg.speedChanged || mutator) soundEngine.airhorn();
  if (msg.speedTier) {
    const musicMult = (msg.speedTier.multiplier || 1) * simSpeed;
    const musicIntensity = (msg.speedTier.level >= 9 || oc > 0) ? 2 : (msg.speedTier.level >= 6 || msg.isBoss || mutator) ? 1 : 0;
    soundEngine.startGameGroove(msg.game?.id, msg.game, musicMult, musicIntensity);
  }

  renderLiveStrip();

  const amSpectating = state.isTvHost || (me && me.eliminated);
  if (amSpectating) {
    $('tv-monitor').classList.remove('hidden');
    $('tv-game-title').textContent = `${msg.game.title} — ${msg.game.prompt}`;
    $('tv-game-sub').textContent =
      mutator
        ? `${mutator.banner} — ${mutator.desc}`
        : me && me.eliminated
          ? 'You’re cheering from the studio audience! Spam stickers below!'
          : msg.game.subtitle;
    renderTvMonitor();
    const introMs = msg.introMs || 1450;
    const dur = msg.durationMs;
    const startAt = performance.now() + introMs;
    const hideClock = mutator?.id === 'hidden_clock';
    const tickTvTimer = () => {
      if (!state.room || (state.room.phase !== 'playing' && state.room.phase !== 'intro')) return;
      const now = performance.now();
      if (now < startAt) {
        $('timer-fill').style.width = hideClock ? '48%' : '100%';
        $('timer-fill').classList.toggle('urgent', hideClock);
        $('timer-text').textContent = hideClock ? '???' : `3-2-1`;
      } else if (hideClock) {
        const glitchPct = 42 + Math.sin(now / 110) * 18;
        $('timer-fill').style.width = `${glitchPct.toFixed(1)}%`;
        $('timer-fill').classList.add('urgent');
        $('timer-text').textContent = '???';
      } else {
        const rem = Math.max(0, dur - (now - startAt));
        $('timer-fill').style.width = `${((rem / dur) * 100).toFixed(1)}%`;
        $('timer-fill').classList.toggle('urgent', rem < 1600);
        $('timer-text').textContent = `${(rem / 1000).toFixed(1)}s`;
      }
      requestAnimationFrame(tickTvTimer);
    };
    requestAnimationFrame(tickTvTimer);
    return;
  }

  $('tv-monitor').classList.add('hidden');
  const others = state.room.players.filter((p) => p.id !== state.playerId).map((p) => p.castId);
  stageHost.setCastContext(state.myCastId, others);
  const mod = getGameModule(msg.game.id);
  const speedBanner = msg.isBoss
    ? `🚨 BOSS SHOWDOWN • ${oc > 0 ? `OC +${oc}` : `LVL ${msg.difficulty}`} 🚨`
    : msg.speedChanged
      ? `⚡ ${oc > 0 ? `OVERCLOCK +${oc}!!` : `LEVEL UP!! ${msg.speedTier?.label || ''}`} ⚡`
      : oc > 0
        ? `⚡ OVERCLOCK +${oc} (${simSpeed.toFixed(2)}×) ⚡`
        : '';
  stageHost.start(mod, {
    meta: msg.game,
    durationMs: msg.durationMs,
    gameDurationMs: msg.gameDurationMs || null,
    simSpeed,
    overclock: oc,
    mutator,
    introMs: msg.introMs,
    outroMs: msg.outroMs || 1050,
    difficulty: msg.difficulty,
    seed: msg.seed,
    mode: state.room.mode,
    speedBanner,
    onProgress: (progress) => socket.send({ type: 'round_progress', progress }),
    onComplete: (passed, bonus) => socket.send({ type: 'round_submit', passed, bonus }),
  });
});

socket.on('round_outro', () => {
  stageHost.forceOutro();
});

socket.on('player_progress', (msg) => {
  if (!state.room) return;
  const p = state.room.players.find((pl) => pl.id === msg.playerId);
  if (p) {
    p.roundProgress = msg.progress;
    const me = state.room.players.find((pl) => pl.id === state.playerId);
    if (state.isTvHost || (me && me.eliminated)) renderTvMonitor();
  }
});

socket.on('player_locked', (msg) => {
  if (!state.room) return;
  state.room.bombHolderId = msg.bombHolderId;
  const p = state.room.players.find((pl) => pl.id === msg.playerId);
  if (p) {
    p.roundStatus = msg.passed ? 'passed' : 'failed';
    p.roundProgress = msg.passed ? 100 : p.roundProgress;
  }
  renderLiveStrip();
});

socket.on('round_result', (msg) => {
  state.room = msg.room;
  stageHost.stop();
  const me = state.room.players.find((p) => p.id === state.playerId);
  $('hud-score').textContent = `★ ${me ? me.score : state.room.teamScore}`;

  $('overlay-kicker').textContent = `RESULTS • ${msg.passCount}/${msg.totalActive} CLEARED`;
  $('overlay-kicker').classList.toggle('boss', msg.passCount === 0);
  $('overlay-title').textContent = msg.allPassed ? 'STUDIO SWEEP!!' : msg.passCount > 0 ? 'NICE CHAOS!!' : 'WIPEOUT!!';
  $('overlay-sub').textContent = 'Spam stickers below before the next channel!';
  $('overlay-cast-row').innerHTML = state.room.players
    .map(
      (p) => `
      <div class="ov-mini ${p.roundStatus}">
        <div class="ov-ava">${renderCastSVG(p.castId, p.roundStatus === 'passed' ? 'hyped' : 'shocked')}</div>
        <span>${escapeHtml(p.name)}</span>
        <span style="color:var(--yellow)">★ ${p.score}${state.room.mode === 'knockout' ? (p.eliminated ? ' 💀' : ` ❤️${p.lives}`) : ''}</span>
      </div>`
    )
    .join('');

  $('overlay-callouts').innerHTML = (msg.callouts || [])
    .map((c) => `<span class="callout-badge ${c.tone || ''}">${escapeHtml(c.text)}</span>`)
    .join('');

  $('stage-overlay').classList.remove('hidden');
  renderLiveStrip();
});

// =========================================================================
// SUPER BONK PARTY & LATE NIGHT BONK EVENTS
// =========================================================================
socket.on('party_intro', (msg) => {
  state.room = msg.room;
  state.inPartySession = true;
  state.feverBg = Boolean(msg.isFinale);
  stageHost.stop();
  showScreen('stage');
  $('tv-monitor').classList.add('hidden');
  $('stage-overlay').classList.add('hidden');
  $('btn-practice-exit').classList.toggle('hidden', !state.room.isArcadeParty);
  $('btn-practice-prev')?.classList.add('hidden');
  $('btn-practice-next')?.classList.add('hidden');
  updateMutatorChip(null);

  const isParty = msg.meta.mode === 'bonkparty';
  $('hud-round').textContent = `GAME ${msg.gameIdx + 1}/${msg.totalGames}`;
  $('hud-speed').textContent = isParty ? '🎲 SUPER BONK PARTY' : msg.isFinale ? '⚡ BONK ATTACK FINALE' : '🎙️ LATE NIGHT BONK';
  $('hud-speed').className = `hud-chip ${msg.isFinale ? 'chip-magenta' : isParty ? 'chip-mint' : 'chip-yellow'}`;
  $('hud-lives').classList.add('hidden');

  const me = state.room.players.find((p) => p.id === state.playerId);
  $('hud-score').textContent = `★ ${me ? me.score : 0}`;
  renderLiveStrip();

  const myActor = state.playerId || state.tvId;
  const isHost = state.room.hostId === myActor;
  partyHost.startIntro({
    room: state.room,
    meta: msg.meta,
    snap: msg.snap,
    introMs: msg.introMs,
    durationMs: msg.durationMs,
    myPlayerId: state.playerId,
    isTvHost: state.isTvHost,
    isHost,
  });
});

socket.on('party_play', (msg) => {
  if (msg.room) state.room = msg.room;
  partyHost.startPlay(msg);
});

socket.on('party_tick', (msg) => {
  if (state.room && msg.scores) {
    for (const p of state.room.players) {
      if (p.id in msg.scores) p.score = msg.scores[p.id];
    }
    const me = state.room.players.find((p) => p.id === state.playerId);
    if (me) $('hud-score').textContent = `★ ${me.score}`;
  }
  partyHost.onTick(msg);
});

socket.on('party_outro', (msg) => {
  state.room = msg.room;
  const me = state.room.players.find((p) => p.id === state.playerId);
  if (me) $('hud-score').textContent = `★ ${me.score}`;
  renderLiveStrip();
  partyHost.startOutro(msg);
});

socket.on('party_scoreboard', (msg) => {
  state.room = msg.room;
  partyHost.stop();
  $('overlay-kicker').textContent = msg.isHalftime ? '🎙️ HALFTIME STANDINGS SPOTLIGHT 🎙️' : `STANDINGS AFTER GAME ${msg.gameIdx + 1}/${msg.totalGames}`;
  $('overlay-kicker').classList.toggle('boss', Boolean(msg.isHalftime));
  $('overlay-title').textContent = msg.standings?.[0] ? `👑 ${msg.standings[0].name.toUpperCase()} LEADS!` : 'BROADCAST STANDINGS';
  $('overlay-sub').textContent = msg.nextGame ? `UP NEXT: ${msg.nextGame.title} — ${msg.nextGame.tagline}` : 'FINAL BONUS STARS INCOMING!!';

  $('overlay-cast-row').innerHTML = (msg.standings || [])
    .map(
      (s) => `
      <div class="ov-mini ${s.rank === 1 ? 'passed' : ''}">
        <div class="ov-ava">${renderCastSVG(s.castId, s.rank === 1 ? 'hyped' : 'happy')}</div>
        <span>#${s.rank} ${escapeHtml(s.name)}</span>
        <span style="color:var(--yellow)">★ ${s.score}${s.delta ? ` (${s.delta > 0 ? '+' : ''}${s.delta})` : ''}</span>
      </div>`
    )
    .join('');

  $('overlay-callouts').innerHTML = msg.isHalftime
    ? `<span class="callout-badge cyan">🔩 Trailing stars got a Comeback BONK SCREW recharge!</span>`
    : `<span class="callout-badge">Spam stickers below before next showtime!</span>`;

  $('stage-overlay').classList.remove('hidden');
  renderLiveStrip();
});

socket.on('party_bonus_stars', (msg) => {
  state.room = msg.room;
  partyHost.stop();
  soundEngine.bonusStar();
  soundEngine.cashRegister();
  $('overlay-kicker').textContent = '🌟 SUPER BONK PARTY BONUS STARS!! 🌟';
  $('overlay-kicker').classList.add('boss');
  $('overlay-title').textContent = 'PLOT TWIST!! +300 STARS!';
  $('overlay-sub').textContent = 'Mario Party-style Bonus Stars just shook up the podium!';
  $('overlay-cast-row').innerHTML = (msg.stars || [])
    .map(
      (st) => `
      <div class="ov-mini passed" style="min-width:140px">
        <div style="font-family:'Bungee',sans-serif;font-size:11px;color:var(--yellow)">${st.icon} ${escapeHtml(st.title)}</div>
        <div class="ov-ava">${renderCastSVG(st.castId, 'hyped')}</div>
        <span>${escapeHtml(st.winner)}</span>
        <span style="color:var(--mint)">+${st.bonus} PTS!</span>
      </div>`
    )
    .join('');
  $('overlay-callouts').innerHTML = `<span class="callout-badge">🏆 Calculating Final Channel 88 Champion…</span>`;
  $('stage-overlay').classList.remove('hidden');
  renderLiveStrip();
});

socket.on('match_gameover', (msg) => {
  state.room = msg.room;
  stageHost.stop();
  partyHost.stop();
  soundEngine.stopGroove();
  soundEngine.airhorn();
  soundEngine.crowdCheer();
  state.feverBg = false;
  showScreen('gameover');

  const top = msg.standings[0];
  $('gameover-headline').textContent = top ? `👑 ${top.name.toUpperCase()} WINS!!` : 'SHOW COMPLETE!';

  const order = [1, 0, 2];
  $('podium-row').innerHTML = order
    .map((idx) => msg.standings[idx])
    .filter(Boolean)
    .map(
      (s) => `
      <div class="podium-slot rank-${s.rank}">
        <div class="pod-rank">#${s.rank} ${s.rank === 1 ? '👑' : ''}</div>
        <div class="pod-ava">${renderCastSVG(s.castId, s.rank === 1 ? 'hyped' : 'happy')}</div>
        <div class="pod-name">${escapeHtml(s.name)}</div>
        <div class="pod-score">★ ${s.score.toLocaleString()}</div>
      </div>`
    )
    .join('');

  const rest = (msg.standings || []).slice(3);
  const fullEl = $('full-standings');
  if (fullEl) {
    fullEl.classList.toggle('hidden', rest.length === 0);
    fullEl.innerHTML = rest
      .map(
        (s) => `
        <div class="standing-row">
          <span class="st-rank">#${s.rank}</span>
          <div class="st-ava">${renderCastSVG(s.castId, 'happy', { badge: false })}</div>
          <span class="st-name">${escapeHtml(s.name)}</span>
          <span class="st-score">★ ${s.score.toLocaleString()}</span>
        </div>`
      )
      .join('');
  }

  $('awards-grid').innerHTML = (msg.awards || [])
    .map(
      (a) => `
      <div class="award-card">
        <div class="aw-title">${a.icon} ${escapeHtml(a.title)}</div>
        <div class="aw-winner">${escapeHtml(a.winner)}</div>
        <div class="aw-note">${escapeHtml(a.note)}</div>
      </div>`
    )
    .join('');

  const myActor = state.playerId || state.tvId;
  const isHost = state.room.hostId === myActor;
  const isSingle = Boolean(msg.isSingleArcade);
  $('btn-play-again').classList.toggle('hidden', !isHost || isSingle);
  $('btn-back-lobby').classList.toggle('hidden', !isHost || isSingle);
  $('btn-back-arcade-over').classList.toggle('hidden', !isSingle);
});

// =========================================================================
// UI EVENT WIRING
// =========================================================================
function wireUI() {
  $('input-name').value = state.myName;
  updateMyStickerButton();

  const saveName = (override) => {
    const val = (override !== undefined ? override : $('input-name').value).trim().slice(0, 14) || 'Star';
    state.myName = val;
    localStorage.setItem('bonk_name', val);
    $('input-name').value = val;
    if ($('lobby-name-input')) $('lobby-name-input').value = val;
    return val;
  };

  $('btn-title-random-name').addEventListener('click', () => {
    soundEngine.pop(1.3);
    saveName(pickRandomName());
  });

  // Live Pre-Join Room Peek while typing 4-letter code!
  $('input-code').addEventListener('input', () => {
    const val = $('input-code').value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    $('input-code').value = val;
    clearTimeout(state.peekTimer);
    if (val.length === 4) {
      state.peekTimer = setTimeout(() => fetchRoomPeek(val), 120);
    } else {
      $('room-peek-card').classList.add('hidden');
    }
  });

  $('btn-host-play').addEventListener('click', () => {
    soundEngine.unlock();
    socket.send({ type: 'create_room', name: saveName(), castId: state.myCastId, isTvHost: false });
  });

  $('btn-host-tv').addEventListener('click', () => {
    soundEngine.unlock();
    socket.send({ type: 'create_room', name: 'TV STUDIO', castId: 'calico', isTvHost: true });
  });

  $('btn-join').addEventListener('click', () => {
    soundEngine.unlock();
    const code = $('input-code').value.trim().toUpperCase();
    if (code.length < 4) return showError('title-error', 'Enter a 4-letter channel code!');
    socket.send({ type: 'join_room', code, name: saveName(), castId: state.myCastId, isTvHost: false });
  });

  // Green Room Live Stage Name Editor!
  const commitLobbyName = () => {
    const val = $('lobby-name-input').value.trim().slice(0, 14);
    if (!val) return;
    saveName(val);
    soundEngine.pop(1.2);
    socket.send({ type: 'update_profile', name: val });
    showLobbyNotice(`✨ Stage name updated to "${val}"!`);
  };
  $('btn-lobby-save-name').addEventListener('click', commitLobbyName);
  $('lobby-name-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') commitLobbyName();
  });
  $('btn-lobby-random-name').addEventListener('click', () => {
    const rnd = pickRandomName();
    saveName(rnd);
    soundEngine.pop(1.35);
    socket.send({ type: 'update_profile', name: rnd });
    showLobbyNotice(`🎲 Rolled stage name: "${rnd}"!`);
  });
  $('btn-ready-toggle').addEventListener('click', () => {
    soundEngine.pop(1.25);
    socket.send({ type: 'toggle_ready' });
  });

  $('btn-showcase')?.addEventListener('click', () => {
    soundEngine.unlock();
    soundEngine.pop(1.3);
    state.arcadeTab = 'showcase';
    renderArcade();
    showScreen('arcade');
  });

  $('btn-arcade').addEventListener('click', () => {
    soundEngine.unlock();
    soundEngine.pop(1.2);
    renderArcade();
    showScreen('arcade');
  });

  $('btn-modes-guide').addEventListener('click', openModesGuide);
  $('btn-lobby-guide').addEventListener('click', openModesGuide);
  $('btn-close-modes').addEventListener('click', () => $('modes-modal').classList.add('hidden'));
  $('modes-modal').addEventListener('click', (e) => {
    if (e.target === $('modes-modal')) $('modes-modal').classList.add('hidden');
  });

  $('btn-close-custom').addEventListener('click', () => $('custom-games-modal').classList.add('hidden'));
  $('custom-games-modal').addEventListener('click', (e) => {
    if (e.target === $('custom-games-modal')) $('custom-games-modal').classList.add('hidden');
  });

  $('btn-arcade-back').addEventListener('click', () => showScreen('title'));
  $('btn-practice-prev')?.addEventListener('click', () => stepPracticeGame(-1));
  $('btn-practice-next')?.addEventListener('click', () => stepPracticeGame(1));
  $('btn-practice-exit').addEventListener('click', () => {
    stageHost.stop();
    partyHost.stop();
    soundEngine.stopGroove();
    if (state.room?.isArcadeParty) {
      socket.send({ type: 'leave_room' });
      state.room = null;
    }
    state.practiceMode = false;
    state.inPartySession = false;
    state.feverBg = false;
    renderArcade();
    showScreen('arcade');
  });

  $('btn-back-arcade-over').addEventListener('click', () => {
    if (state.room?.isArcadeParty) {
      socket.send({ type: 'leave_room' });
      state.room = null;
    }
    state.inPartySession = false;
    renderArcade();
    showScreen('arcade');
  });

  $('btn-skip-intro').addEventListener('click', () => {
    soundEngine.pop(1.2);
    socket.send({ type: 'party_skip_intro' });
  });

  // Arcade 4-Tab Switcher
  document.querySelectorAll('.arcade-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.arcade-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      state.arcadeTab = tab.dataset.tab;
      soundEngine.pop(1.15);
      renderArcade();
    });
  });

  $('arcade-search')?.addEventListener('input', (e) => {
    state.arcadeSearch = e.target.value || '';
    renderArcade();
  });

  document.querySelectorAll('.arcade-filters .filter-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.arcade-filters .filter-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      state.arcadeFilter = pill.dataset.filter;
      renderArcade();
    });
  });

  document.querySelectorAll('.lvl-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.lvl-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      state.practiceLevel = Number(pill.dataset.lvl) || 1;
      state.practiceOverclock = Number(pill.dataset.oc) || 0;
      soundEngine.combo(state.practiceLevel + state.practiceOverclock);
      updateArcadeHeading();
    });
  });

  document.querySelectorAll('.mut-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.mut-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      state.practiceMutator = pill.dataset.mut || 'none';
      soundEngine.pop(state.practiceMutator === 'none' ? 0.9 : 1.3);
      updateArcadeHeading();
    });
  });

  $('btn-add-bot').addEventListener('click', () => {
    soundEngine.pop(1.1);
    socket.send({ type: 'add_bot' });
  });

  $('btn-fill-bots').addEventListener('click', () => {
    soundEngine.boing();
    socket.send({ type: 'fill_bots' });
  });

  $('btn-start-show').addEventListener('click', () => {
    soundEngine.airhorn();
    socket.send({ type: 'start_game' });
  });

  $('btn-copy-link').addEventListener('click', async () => {
    if (!state.room) return;
    const url = `${location.origin}/?join=${state.room.code}`;
    try { await navigator.clipboard.writeText(url); } catch { /* ignore */ }
    $('btn-copy-link').textContent = '✅ COPIED!';
    setTimeout(() => ($('btn-copy-link').textContent = '📋 COPY LINK'), 1600);
  });

  $('btn-leave').addEventListener('click', () => location.reload());
  $('btn-home').addEventListener('click', () => {
    if (state.practiceMode || state.room?.isArcadeParty) {
      stageHost.stop();
      partyHost.stop();
      soundEngine.stopGroove();
      if (state.room?.isArcadeParty) {
        socket.send({ type: 'leave_room' });
        state.room = null;
      }
      state.practiceMode = false;
      state.inPartySession = false;
      state.feverBg = false;
      showScreen('title');
    }
  });

  $('btn-play-again').addEventListener('click', () => socket.send({ type: 'start_game' }));
  $('btn-back-lobby').addEventListener('click', () => socket.send({ type: 'return_lobby' }));
  $('btn-go-title').addEventListener('click', () => location.reload());

  $('btn-mute').addEventListener('click', () => {
    const on = soundEngine.toggleMute();
    $('btn-mute').textContent = on ? '🔊' : '🔇';
  });

  document.querySelectorAll('.sticker-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sticker = btn.dataset.sticker;
      if (state.room) {
        socket.send({ type: 'send_sticker', sticker });
      } else {
        spawnFlyingSticker({ name: state.myName || 'YOU', castId: state.myCastId, sticker });
      }
    });
  });
}

// Boot
async function boot() {
  buildTitleParade();
  wireUI();
  socket.connect();

  try {
    const res = await fetch('/api/catalog');
    const data = await res.json();
    state.catalog = data.games || [];
    state.partyGames = data.partyGames || [];
    state.modes = data.modes || {};
    state.ramps = data.ramps || {};
    state.botDifficulties = data.botDifficulties || {};
    state.partyPresets = data.partyPresets || {};
    state.speedTiers = data.speedTiers || [];
    state.mutators = data.mutators || {};
    if (Array.isArray(data.randomNames) && data.randomNames.length) {
      state.randomNames = data.randomNames;
    }
    if (state.screen === 'arcade') renderArcade();
    else if (state.screen === 'lobby' && state.room) renderLobby();
  } catch { /* ignore */ }

  const params = new URLSearchParams(location.search);
  const joinCode = params.get('join');
  const practiceId = params.get('practice');
  const arcadeTab = params.get('arcade');
  const lvlParam = Number(params.get('lvl')) || 1;
  const ocParam = Number(params.get('oc')) || 0;
  const mutParam = params.get('mut') || 'none';

  if (practiceId) {
    setTimeout(() => launchPractice(practiceId, lvlParam, ocParam, mutParam), 120);
  } else if (arcadeTab && ['showcase', 'micro', 'bonkparty', 'latenight'].includes(arcadeTab)) {
    state.arcadeTab = arcadeTab;
    renderArcade();
    showScreen('arcade');
  } else if (joinCode) {
    const clean = joinCode.toUpperCase().slice(0, 4);
    $('input-code').value = clean;
    fetchRoomPeek(clean);
  }
}

boot();
