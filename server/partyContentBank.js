'use strict';

/**
 * BONK TV!! v3 — Deep, Hand-Written, Genuinely Funny Late Night Comedy & Trivia Content Bank
 * Zero stubs, zero filler:
 *  - 48 Fake News at 11 prompts
 *  - 36 Caption Chaos illustrated comic panels
 *  - 32 Spot the Chameleon impostor prompt pairs
 *  - 48 You Don't Know BONK twisted trivia questions
 *  - 22 DisOrDat category pairs x 7 items (154 items)
 *  - 36 Gibberish Broadcast phonetic rhyme puzzles
 *  - 26 Studio Pitch Tank crises + invention bot pitches
 *  - 16 Herd Bonk + 26 Split the Studio dilemmas
 *  - 20 Bonk Attack Finale matching decks
 *  - 18 Auction of Doom mystery crates
 */

const FAKE_NEWS_PROMPTS = [
  { q: 'In 2019, a man in Florida was arrested after trying to pay for fast food using a live ____.', a: 'alligator', lies: ['raccoon', 'goldfish', 'ukulele', 'parking meter', 'pigeon', 'bowling ball'] },
  { q: 'Before settling on "Google", the founders briefly named their search engine ____.', a: 'BackRub', lies: ['Findy', 'InfoFrog', 'MegaPeek', 'BrainSoup', 'ClickZilla', 'PageSniffer'] },
  { q: 'In Switzerland, it is technically illegal to own just one ____ because they get lonely.', a: 'guinea pig', lies: ['goldfish', 'alpaca', 'garden gnome', 'cuckoo clock', 'hamster', 'fondue pot'] },
  { q: 'The official national animal of Scotland is the ____.', a: 'unicorn', lies: ['angry goose', 'bagpipe ferret', 'haggis badger', 'moss dragon', 'kilt otter', 'thistle bear'] },
  { q: 'Wombat poop is famous among biologists for being shaped like ____.', a: 'cubes', lies: ['tiny stars', 'pretzels', 'bowling pins', 'croissants', 'triangles', 'mushrooms'] },
  { q: 'In 1998, a town in Alaska elected a cat named Stubbs to serve as its honorary ____.', a: 'mayor', lies: ['fire chief', 'tax collector', 'weather anchor', 'snowplow inspector', 'judge', 'librarian'] },
  { q: 'Astronauts on the International Space Station cannot cry normally because tears ____.', a: 'blob on their eyes', lies: ['turn into ice', 'fly backwards', 'fizz like soda', 'glow neon blue', 'vanish instantly', 'whistle softly'] },
  { q: 'Nintendo started in 1889 in Kyoto as a company making handmade ____.', a: 'playing cards', lies: ['wooden clogs', 'ramen bowls', 'kite string', 'umbrella handles', 'paper fans', 'teapots'] },
  { q: 'An octopus has three hearts, blue blood, and ____ brains.', a: 'nine', lies: ['zero', 'sixteen', 'fourteen', 'two tiny', 'forty', 'six'] },
  { q: 'In Japan, KFC is famously a wildly popular traditional dinner for ____.', a: 'Christmas', lies: ['tax day', 'first snow', 'cherry blossoms', 'leap day', 'graduation', 'full moons'] },
  { q: 'Cleopatra lived closer in time to the invention of the ____ than to the building of the Great Pyramid.', a: 'iPhone', lies: ['microwave', 'skateboard', 'velcro shoe', 'disco ball', 'rollercoaster', 'toaster'] },
  { q: 'A group of flamingos is officially called a ____.', a: 'flamboyance', lies: ['disco', 'shrimp squad', 'pinkstorm', 'confetti', 'tango', 'flutter'] },
  { q: 'Bubble wrap was originally invented in 1957 to be sold as textured ____.', a: 'wallpaper', lies: ['shoe insoles', 'space blankets', 'wrestling mats', 'car seats', 'raincoats', 'dog beds'] },
  { q: 'The inventor of the Pringles can had part of his ashes buried inside a ____.', a: 'Pringles can', lies: ['giant bowling ball', 'soda machine', 'silver toaster', 'vinyl record', 'arcade cabinet', 'piano bench'] },
  { q: 'Sea otters hold hands while sleeping in the ocean so they don’t ____.', a: 'drift apart', lies: ['lose their clams', 'roll upside down', 'get tickled', 'snore too loud', 'sink to kelp', 'forget their names'] },
  { q: 'The shortest war in recorded history lasted only ____ minutes.', a: '38', lies: ['12', '95', '4', '67', '114', '21'] },
  { q: 'Oxford University is older than the ____ Empire.', a: 'Aztec', lies: ['Roman', 'Ottoman', 'Viking', 'Mongol', 'Byzantine', 'Incan'] },
  { q: 'A bolt of lightning is five times hotter than the surface of the ____.', a: 'sun', lies: ['pizza oven', 'volcano core', 'microwave burrito', 'Earth’s crust', 'welding torch', 'engine block'] },
  { q: 'In 2013, a stray dog in Russia learned how to commute daily by riding the ____.', a: 'subway', lies: ['ferry boat', 'ski lift', 'escalator', 'ice cream truck', 'monorail', 'golf cart'] },
  { q: 'Bananas are botanically classified as berries, while ____ are NOT.', a: 'strawberries', lies: ['watermelons', 'tomatoes', 'eggplants', 'kiwis', 'avocados', 'cucumbers'] },
  { q: 'In 1974, a British man legally changed his middle name to ____ to win a radio bet.', a: 'Bacon Double Cheeseburger', lies: ['Mega Ultra Duck', 'Sir Wigglesworth', 'Turbo Flamingo', 'Free WiFi', 'Captain Noodle', 'Laser Pants'] },
  { q: 'Pigeons can actually recognize all 26 letters of the English alphabet and distinguish paintings by ____.', a: 'Monet and Picasso', lies: ['cats and dogs', 'Alfonso and Mochi', 'robots and chefs', 'Da Vinci and Banksy', 'toddlers and pros', 'trucks and boats'] },
  { q: 'The dot above a lowercase "i" or "j" has an official name: a ____.', a: 'tittle', lies: ['bop', 'sprinkle', 'nibblet', 'pipkin', 'boop', 'zinger'] },
  { q: 'Cows have best friends and measurably get stressed when they are ____.', a: 'separated', lies: ['sung opera', 'shown mirrors', 'fed apples', 'wearing hats', 'near ducks', 'given decaf'] },
  { q: 'Honey never spoils; archaeologists have found edible pots of honey in ancient Egyptian tombs over ____ years old.', a: '3,000', lies: ['400', '9,500', '850', '12,000', '1,100', '6,200'] },
  { q: 'In 2008, Norway knighted a king penguin named Nils Olav and promoted him to ____.', a: 'Brigadier', lies: ['Admiral of Snow', 'Lord of Herring', 'Royal DJ', 'Duke of Wobble', 'Grand Chef', 'Baron of Ice'] },
  { q: 'Sloths can hold their breath underwater longer than ____.', a: 'dolphins', lies: ['whales', 'seals', 'goldfish', 'penguins', 'turtles', 'frogs'] },
  { q: 'The world’s oldest known recipe written on a clay tablet is for making ____.', a: 'beer', lies: ['onion soup', 'flatbread', 'garlic noodles', 'honey cake', 'cheese dip', 'pickled figs'] },
  { q: 'Sharks as a species have existed on Earth longer than ____.', a: 'trees', lies: ['rocks', 'jellyfish', 'oceans', 'spiders', 'sand', 'volcanoes'] },
  { q: 'In 1999, NASA lost a $125 million Mars orbiter because two engineering teams mixed up ____.', a: 'metric and imperial units', lies: ['left and right', 'AM and PM', 'red and green wires', 'Earth and Mars time', 'kilobytes and bits', 'north and south'] },
  { q: 'Koalas have fingerprints so similar to humans that they have occasionally confused ____.', a: 'crime scene investigators', lies: ['smartphones', 'passport scanners', 'bank vaults', 'zoo turnstiles', 'piano teachers', 'magicians'] },
  { q: 'During World War II, the British military built fake inflatable ____ to fool enemy spy planes.', a: 'tanks', lies: ['castles', 'sheep flocks', 'submarines', 'airports', 'bridges', 'train stations'] },
  { q: 'The scientific term for "brain freeze" after eating ice cream too fast is sphenopalatine ____.', a: 'ganglioneuralgia', lies: ['frostbonkitis', 'craniumzapper', 'gelatospasm', 'cerebralslush', 'polarheadache', 'mintoshock'] },
  { q: 'In Denmark, if you are still unmarried on your 25th birthday, friends traditionally cover you in ____.', a: 'cinnamon', lies: ['confetti', 'glitter glue', 'whipped cream', 'oatmeal', 'mustard', 'marshmallow fluff'] },
  { q: 'Before alarm clocks existed, people in industrial Britain paid a "knocker-upper" to wake them by ____.', a: 'shooting dried peas at windows', lies: ['ringing cowbells', 'playing kazoo', 'tapping roof tiles', 'yelling limericks', 'banging soup pots', 'throwing pine cones'] },
  { q: 'A single cloud of average cumulus size weighs roughly as much as ____.', a: '100 elephants', lies: ['two bicycles', 'one city bus', 'twelve whales', 'five suitcases', 'a cruise ship', 'ten thousand feathers'] },
  { q: 'The original name of the iconic Pac-Man arcade game in Japan was ____.', a: 'Puck-Man', lies: ['Chomp-Boy', 'Munch-King', 'Dot-Gobbler', 'Pizza-Ghost', 'Yum-Man', 'Snack-Orb'] },
  { q: 'A jiffy is an actual unit of time in physics equal to the time it takes light to travel ____.', a: 'one centimeter', lies: ['around the moon', 'across a room', 'one mile', 'through a blink', 'ten meters', 'across a toaster'] },
  { q: 'In 1932, the Australian military famously lost a real operation against thousands of ____.', a: 'emus', lies: ['kangaroos', 'drop bears', 'pelicans', 'wombats', 'cockatoos', 'dingoes'] },
  { q: 'The Eiffel Tower actually grows up to 6 inches taller during ____.', a: 'summer heat', lies: ['full moons', 'rainstorms', 'Bastille Day', 'high tide', 'winter frost', 'wind gusts'] },
  { q: 'Capuchin monkeys have been observed washing their hands and feet in ____ to impress mates.', a: 'urine', lies: ['mango juice', 'mud puddles', 'rainwater', 'crushed berries', 'coconut milk', 'flower petals'] },
  { q: 'The fear of long words is ironically named hippopotomonstrosesquippedaliophobia, while anatidaephobia is the fictional fear of being watched by a ____.', a: 'duck', lies: ['squirrel', 'alpaca', 'pigeon', 'seagull', 'lawn flamingo', 'goldfish'] },
  { q: 'In 1966, the Beatles considered naming their album Revolver "____" before changing their minds.', a: 'Abracadabra', lies: ['Spinny Thing', 'Tea Time', 'Yellow Walrus', 'Four Guys Loud', 'Submarine Disco', 'Pepperoni'] },
  { q: 'Peanuts aren’t nuts—they’re legumes—and they can be used as an ingredient in manufacturing ____.', a: 'dynamite', lies: ['car tires', 'bowling pins', 'guitar strings', 'toothpaste', 'glow sticks', 'neon signs'] },
  { q: 'An average human spends roughly six months of their entire life waiting for ____.', a: 'red lights to turn green', lies: ['toast to pop', 'microwaves to beep', 'water to boil', 'elevators to arrive', 'Wi-Fi to reconnect', 'ads to skip'] },
  { q: 'In 2015, a Japanese zoo had to apologize after a clever penguin kept escaping to visit a nearby ____.', a: 'fish market', lies: ['karaoke bar', 'ramen shop', 'arcade', 'train station', 'bakery', 'hot spring'] },
  { q: 'The world’s loudest animal relative to its size is the water boatman, which makes noise by rubbing its ____.', a: 'body like a violin', lies: ['knees together', 'antennae on rocks', 'wings underwater', 'teeth in bubbles', 'shell on lilypads', 'tail like a whip'] },
  { q: 'Before erasers were invented in 1770, people erased pencil marks using moistened ____.', a: 'bread', lies: ['potatoes', 'cheese rinds', 'felt hats', 'chalk dust', 'soap bars', 'dried kelp'] },
];

const CAPTION_CHAOS_PANELS = [
  { scene: 'newsroom', castA: 'alpaca', castB: 'calico', exprA: 'panic', exprB: 'shocked', setup: 'Alfonso accidentally ate the live teleprompter script.', botLines: ['BREAKING: IT TASTED LIKE RATINGS!!', 'READ MY STOMACH, WE’RE LIVE!!', 'THIS JUST IN: NEEDS MORE SALT!', 'MIKAN, DON’T LOOK AT THE BUDGET!', 'I AM THE NEWS NOW!!', 'SWALLOWED THE WEATHER REPORT!'] },
  { scene: 'sushi', castA: 'octopus', castB: 'capybara', exprA: 'panic', exprB: 'idle', setup: 'Chef Tako dropped all 8 pans while Mochi didn’t even blink.', botLines: ['Eight arms and ZERO grip strength.', 'Stay calm. Be the fallen salmon.', 'Order up… from the floor!', 'This is fine. Pass the soy sauce.', 'My culinary degree is weeping.', 'Five-second rule applies to sushi!'] },
  { scene: 'kitchen', castA: 'bear', castB: 'shiba', exprA: 'smug', exprB: 'shocked', setup: 'Grandma Olga caught Banzai skateboarding inside the pantry.', botLines: ['DO A KICKFLIP OUT OF MY KITCHEN!!', 'Grandma, I was testing floor grip!', 'No cookies until you respect gravity!', 'Hold my oatmeal, watch this grind!', 'Your sweater is judging my soul.', 'I thought this was the half-pipe!'] },
  { scene: 'redcarpet', castA: 'cockatoo', castB: 'pigeon', exprA: 'hyped', exprB: 'panic', setup: 'Pidge accidentally photobombed Koko’s $50,000 red carpet reveal.', botLines: ['SPECIAL DELIVERY OF PURE SHADE!', 'SECURITY! REMOVE THIS COURIER!', 'I JUST NEEDED A SIGNATURE, MA’AM!', 'MY CREST IS LARGER THAN YOUR ROUTE!', 'SIX ESPRESSOS AND ZERO REGRETS!', 'SIGN HERE OR I DROP THE PARCEL!'] },
  { scene: 'popstage', castA: 'hamster', castB: 'frog', exprA: 'hyped', exprB: 'smug', setup: 'Detective Croak crashed DJ Nibbles’ rave to inspect the bass.', botLines: ['Sir, this drop is legally suspicious.', 'WIKI-WIKI-WARRANT DENIED!!', 'I smell an unauthorized airhorn.', 'Arrest the beat, not the hamster!', 'Nobody leaves until I find the funk.', 'Check the subwoofer for clues!'] },
  { scene: 'onsen', castA: 'capybara', castB: 'alpaca', exprA: 'happy', exprB: 'shocked', setup: 'Alfonso fell fully suited into Mochi’s steaming yuzu hot spring.', botLines: ['Live report: my suit is now soup.', 'Welcome to enlightenment, Alfonso.', 'THE MICROPHONE IS WATERPROOF?!', 'Put a yuzu on it and chill.', 'Breaking: my wool weighs 90 pounds!', 'Best ratings dip of the season!'] },
  { scene: 'studio', castA: 'raccoon', castB: 'calico', exprA: 'smug', exprB: 'panic', setup: 'Houdini made the entire Channel 88 studio budget disappear.', botLines: ['TA-DA!! Now we pay in exposure!', 'BRING BACK THE LIGHTING RIG!!', 'Check behind your ear—it’s a coupon!', 'Abracadabra, we’re cancelled!', 'Don’t worry, I kept the smoke machine.', 'For my next trick: running away!'] },
  { scene: 'rooftop', castA: 'chameleon', castB: 'pigeon', exprA: 'smug', exprB: 'shocked', setup: 'Camo insists nobody can see him standing directly in front of Pidge.', botLines: ['I am literally just a neon brick.', 'DUDE YOU ARE HOLDING MY MAILBAG!', 'Stealth level: neon plaid.', 'Why is that wall blinking at me?!', 'You saw nothing. Fly along.', 'My invisibility subscription expired.'] },
  { scene: 'parlor', castA: 'shiba', castB: 'bear', exprA: 'hyped', exprB: 'happy', setup: 'Olga ordered a 14-scoop sundae "just as a light afternoon snack."', botLines: ['Grandma, that’s a structural hazard!', 'Eat up, you look like a toothpick!', 'If it leans, I’m ollieing off it!', 'Needs at least nine more cherries.', 'Brain freeze speedrun world record!', 'This counts as dairy AND cardio!'] },
  { scene: 'laundromat', castA: 'octopus', castB: 'raccoon', exprA: 'panic', exprB: 'smug', setup: 'Houdini accidentally teleported Chef Tako into Spin Cycle #4.', botLines: ['USE DELICATE CYCLE, YOU MONSTER!', 'And for my next illusion: clean ink!', 'MY APRON IS SHIRK—SHRINKING!!', 'Don’t forget the fabric softener!', 'Eight arms, zero quarters left!', 'This is NOT what I meant by rinse!'] },
  { scene: 'crosswalk', castA: 'frog', castB: 'shiba', exprA: 'smug', exprB: 'panic', setup: 'Detective Croak pulled Banzai over for excessive radicalness.', botLines: ['License, registration, and sick flips.', 'Officer, gravity started it!', 'You were doing 40 in a chill zone.', 'Is kickflipping a felony now?!', 'That backwards cap is probable cause.', 'I plead the fifth and a half-pipe!'] },
  { scene: 'arcade', castA: 'alpaca', castB: 'hamster', exprA: 'shocked', exprB: 'hyped', setup: 'Alfonso got stuck inside the studio plushie crane machine.', botLines: ['STOP INSERTING QUARTERS, NIBBLES!', 'JACKPOT!! RARE ANCHOR PLUSHIE!', 'I AM A JOURNALIST, NOT A PRIZE!', 'Drop the claw! Grab his tie!', 'This glass is surprisingly soundproof!', 'Three tries left—I’m winning Alfonso!'] },
  { scene: 'newsroom', castA: 'calico', castB: 'cockatoo', exprA: 'panic', exprB: 'smug', setup: 'Koko hijacked the weather map to promote her new single.', botLines: ['100% CHANCE OF ME SLAYING!!', 'KOKO, SHOW THE ACTUAL RAINFALL!', 'Cold front moving in on my haters!', 'Ratings just hit 9000%—keep rolling!', 'Today’s forecast: pure glitter!', 'I don’t do drizzle, darling!'] },
  { scene: 'kitchen', castA: 'capybara', castB: 'octopus', exprA: 'happy', exprB: 'panic', setup: 'The microwave burrito hit 00:01 and nobody wants to open the door.', botLines: ['Cut the red cheese wire, Mochi!', 'Let it explode. Embrace destiny.', 'IT’S GLOWING THROUGH THE GLASS!!', 'That’s just extra flavor radiation.', 'Call the bomb squad AND a waiter!', 'Pass the salsa, we ride at dawn!'] },
  { scene: 'studio', castA: 'bear', castB: 'raccoon', exprA: 'hyped', exprB: 'shocked', setup: 'Olga casually bench-pressed Houdini’s magic cabinet with him inside.', botLines: ['Light warm-up before bingo!', 'WAIT—THE SECRET TRAPDOOR IS STUCK!', 'Do you even lift, little bandit?', 'TA-DA? MORE LIKE HELP-DA!!', 'Grandma gains wait for nobody!', 'Put me down, my top hat is spinning!'] },
  { scene: 'popstage', castA: 'cockatoo', castB: 'hamster', exprA: 'hyped', exprB: 'hyped', setup: 'Koko and Nibbles turned the studio fire alarm into a remix.', botLines: ['WHOA THIS SIREN GOES HARD!!', 'EVERYBODY SCREAM IN C-MAJOR!', 'THE SPRINKLERS ARE MY BACKUP DANCERS!', 'Drop the extinguisher AND the bass!', 'Mikan is yelling—sample that too!', 'Best concert in evacuation history!'] },
  { scene: 'onsen', castA: 'frog', castB: 'chameleon', exprA: 'smug', exprB: 'panic', setup: 'Camo tried to spy on Croak in the hot spring using a snorkel.', botLines: ['Your bubbles are spelling "GUILTY."', 'Blub blub… I am merely a frog.', 'Nice try, lizard. Drop the magnifying glass.', 'Stealth bathhouse mission compromised!', 'That snorkel has your name on it.', 'Nothing to see here, just neon kelp!'] },
  { scene: 'rooftop', castA: 'pigeon', castB: 'alpaca', exprA: 'hyped', exprB: 'panic', setup: 'Pidge delivered Alfonso’s coffee via supersonic dive-bomb.', botLines: ['SIGN FOR YOUR LATTE MID-AIR!!', 'MY HAIR IS NOW 40% ESPRESSO!', 'FIVE-STAR DELIVERY OR ELSE!!', 'WHO ORDERED TURBULENCE?!', 'Foam art survived at Mach 2!', 'Tip me in breadcrumbs, anchor-man!'] },
  { scene: 'sushi', castA: 'shiba', castB: 'octopus', exprA: 'hyped', exprB: 'shocked', setup: 'Banzai tried to grind his skateboard across the sushi conveyor belt.', botLines: ['NO SKATING ON THE SALMON LANE!!', 'Watch this spicy tuna kickflip!', 'MY WASABI TOWER!!', 'Order up: one gnarly wipeout!', 'Health inspector is gonna bonk us!', 'Extra soy sauce for speed!!'] },
  { scene: 'redcarpet', castA: 'raccoon', castB: 'frog', exprA: 'smug', exprB: 'shocked', setup: 'Houdini pulled Detective Croak’s own badge out of Croak’s fedora.', botLines: ['Hey! When did you lift my badge?!', 'Relax, I left a shiny nickel inside.', 'That’s obstruction of fabulousness!', 'Abracadabra—I’m the detective now!', 'Check your pockets, I swapped your tie!', 'Case status: thoroughly bamboozled.'] },
  { scene: 'parlor', castA: 'calico', castB: 'capybara', exprA: 'panic', exprB: 'happy', setup: 'Mikan’s live ratings crashed, so Mochi offered her a tiny yuzu.', botLines: ['WE’RE LOSING PRIME TIME, MOCHI!!', 'Hold this citrus. Feel the breeze.', 'CAN THIS YUZU FIX SPONSORSHIP?!', 'Yes. Silently. With vibes.', 'Why am I suddenly feeling calmer?!', 'Ratings up 400% from pure zen!'] },
  { scene: 'laundromat', castA: 'alpaca', castB: 'bear', exprA: 'shocked', exprB: 'happy', setup: 'Alfonso accidentally washed his red tie with his white wool.', botLines: ['I’M COTTON CANDY PINK BEFORE LIVE TV!', 'Nonsense! You look positively darling!', 'EVERYBODY WILL CALL ME BUBBLEGUM!', 'Here, wear this knit sweater instead!', 'BREAKING NEWS: FASHION EMERGENCY!', 'Pink is the new prime-time power move!'] },
  { scene: 'museum', castA: 'chameleon', castB: 'raccoon', exprA: 'panic', exprB: 'smug', setup: 'Camo and Houdini accidentally tried to heist the exact same trophy.', botLines: ['Hey! I called dibs on this laser beam!', 'Great spies think alike—now duck!', 'Wait, isn’t that Mikan’s Emmy?!', 'We’re just… dusting it aggressively!', 'Your cape tripped alarm #7!', 'Smile for the security camera!'] },
  { scene: 'crosswalk', castA: 'bear', castB: 'pigeon', exprA: 'happy', exprB: 'panic', setup: 'Olga stopped all of Tokyo rush hour for 3 tiny ducklings.', botLines: ['NOBODY HONKS AT GRANDMA’S DUCKS!', 'MA’AM I HAVE 47 EXPRESS PARCELS!', 'Wait your turn or get the knitting needles!', 'Flying over them! Coo-coo-zoom!', 'Ducklings have the right-of-way forever!', 'Even the ambulance is clapping!'] },
  { scene: 'studio', castA: 'hamster', castB: 'alpaca', exprA: 'hyped', exprB: 'shocked', setup: 'Nibbles replaced Alfonso’s serious news intro with 200 BPM dubstep.', botLines: ['WIKI-WIKI-BREAKING NEWS!!', 'TURN IT DOWN, MY DESK IS VIBRATING!', 'THE GRANDMAS LOVE THIS DROP!!', 'THIS JUST IN: WUB-WUB-WUB!!', 'MY TIE IS LEVITATING FROM THE BASS!', 'Channel 88 just went platinum!'] },
  { scene: 'kitchen', castA: 'octopus', castB: 'cockatoo', exprA: 'panic', exprB: 'smug', setup: 'Koko demanded a 5-star gourmet meal in 45 seconds.', botLines: ['I HAVE EIGHT ARMS, NOT A TIME MACHINE!', 'Make it sparkle, darling, I’m starving!', 'Here’s toast with edible glitter!', 'Does this pasta match my feathers?', 'Chef Tako is officially retiring!', 'Add more drama to the marinara!'] },
  { scene: 'newsroom', castA: 'frog', castB: 'alpaca', exprA: 'smug', exprB: 'shocked', setup: 'Croak interrupted the 11 o’clock news to accuse the studio plant.', botLines: ['That fern knows what it did.', 'Croak, it’s literally plastic!!', 'Quiet, Alfonso—it’s sweating!', 'BREAKING: FICUS REFUSES TO COMMENT!', 'Put handcuffs on the flowerpot!', 'This is why we lost the Peabody.'] },
  { scene: 'rooftop', castA: 'shiba', castB: 'chameleon', exprA: 'hyped', exprB: 'panic', setup: 'Banzai convinced Camo to try a rooftop skateboard jump.', botLines: ['TRUST THE RAMPS, CAMO!!', 'I AM BLENDING INTO PURE REGRET!', '360-DEGREE INVISIBLE OLLIE!!', 'Tell Mikan I quit mid-air!!', 'Aim for the foam pit—probably!', 'My tail was NOT built for this!'] },
  { scene: 'arcade', castA: 'bear', castB: 'calico', exprA: 'hyped', exprB: 'shocked', setup: 'Grandma Olga shattered the studio high score on Mega Mallet.', botLines: ['YOU BROKE THE ARCADE CABINET!!', 'Just warming up my knitting wrists!', 'That machine cost four episodes!', 'Put another token in, sweetheart!', 'NEW RECORD: 999,999 BONKS!', 'Mikan, call the repair llama!'] },
  { scene: 'parlor', castA: 'pigeon', castB: 'hamster', exprA: 'hyped', exprB: 'hyped', setup: 'Pidge and Nibbles discovered triple-shot espresso ice cream.', botLines: ['I CAN HEAR NEXT TUESDAY!!', 'SQUEAK-SQUEAK-HYPERDRIVE!!', 'WHO NEEDS WINGS WHEN YOU VIBRATE?!', 'DROP THE SPOON AND DROP THE BEAT!', 'Somebody hide the studio keys!', 'We just unlocked color #14!'] },
  { scene: 'onsen', castA: 'cockatoo', castB: 'capybara', exprA: 'panic', exprB: 'idle', setup: 'Koko’s diva crest deflated in the bathhouse steam.', botLines: ['MY VOLUME!! MY ARCHITECTURAL HAIR!!', 'Flat hair. Full peace.', 'FETCH SEVEN HAIRDRYERS IMMEDIATELY!', 'Try a warm towel and a nap.', 'THE PAPARAZZI CANNOT SEE THIS!', 'You look wonderfully aerodynamic.'] },
  { scene: 'museum', castA: 'alpaca', castB: 'frog', exprA: 'shocked', exprB: 'smug', setup: 'Alfonso accidentally tripped the laser grid reaching for a donut.', botLines: ['IT WAS GLAZED, CROAK!! GLAZED!!', 'Classic pastry felony, Alfonso.', 'Can we blur my face on the security tape?', 'Hands up, drop the sprinkles!', 'Breaking news: worth every siren!', 'No donut left behind!'] },
  { scene: 'sushi', castA: 'raccoon', castB: 'octopus', exprA: 'smug', exprB: 'panic', setup: 'Houdini turned Chef Tako’s giant salmon roll into a bouquet of rabbits.', botLines: ['CUSTOMERS ORDERED TUNA, NOT BUNNIES!', 'Relax—they’re 100% gluten free!', 'PUT THE FISH BACK RIGHT NOW!!', 'Tip your magician on the way out!', 'Why is my sushi hopping away?!', 'Five stars for table-side entertainment!'] },
  { scene: 'popstage', castA: 'calico', castB: 'shiba', exprA: 'panic', exprB: 'hyped', setup: 'Banzai launched off the drum riser during Mikan’s live acceptance speech.', botLines: ['BANZAI, GET OFF MY TROPHY!!', 'SHOUTOUT TO GRAVITY!! WOO!!', 'SECURITY, CATCH THAT SHIBA!', 'Best awards show stunt ever!!', 'CUT TO COMMERCIAL!! CUT NOW!!', 'I’m thanking my skateboard first!'] },
  { scene: 'laundromat', castA: 'chameleon', castB: 'capybara', exprA: 'shocked', exprB: 'happy', setup: 'Camo tried to camouflage against spinning polka-dot laundry.', botLines: ['MY EYES ARE SPINNING IN PLAID!!', 'Become the spin cycle, friend.', 'I’M STUCK ON NEON ARGYLE!!', 'Have a warm sock and breathe.', 'Too many patterns! System overload!', 'Best disguise you’ve worn all week.'] },
  { scene: 'redcarpet', castA: 'bear', castB: 'alpaca', exprA: 'happy', exprB: 'hyped', setup: 'Olga and Alfonso showed up wearing matching neon sequined jumpsuits.', botLines: ['WHO WORE IT BETTER, CHANNEL 88?!', 'Grandma knitted both in twenty minutes!', 'THE CAMERAS CAN’T HANDLE THIS SHINE!', 'Matching sequins = double ratings!', 'Move over Koko, new icons arrived!', 'Blinding Tokyo since 11 PM!'] },
];

const CHAMELEON_PROMPTS = [
  // type: 'dial' (1-10), 'point' (pick a player), 'word' (1-word reaction)
  { type: 'dial', real: 'How many pizzas could you eat alone in one week? (1–10)', fake: 'Pick any number between 1 and 10 and look confident!' },
  { type: 'dial', real: 'How likely are you to survive a zombie apocalypse? (1–10)', fake: 'Pick a bold number 1–10 so nobody suspects you!' },
  { type: 'dial', real: 'Rate how loud you sing in the shower (1 = mute, 10 = opera diva)', fake: 'Dial in any number 1–10 and act totally natural!' },
  { type: 'dial', real: 'How many alarm clocks do you need to wake up? (1–10)', fake: 'Pick any number 1–10 like you know the question!' },
  { type: 'dial', real: 'Rate pineapple on pizza from 1 (crime) to 10 (masterpiece)', fake: 'Pick a spicy number 1–10 and defend it!' },
  { type: 'dial', real: 'How well can you keep a huge secret? (1–10)', fake: 'Pick a sneaky number 1–10 and keep a straight face!' },
  { type: 'dial', real: 'How many stray cats would you adopt if allowed? (1–10)', fake: 'Pick a cute number 1–10 without blinking!' },
  { type: 'dial', real: 'How brave are you around giant spiders? (1–10)', fake: 'Dial a number 1–10 and pretend you read the prompt!' },
  { type: 'dial', real: 'Rate your dance moves at a wedding (1–10)', fake: 'Choose any number 1–10 and nod proudly!' },
  { type: 'dial', real: 'How spicy do you order your ramen? (1–10)', fake: 'Pick any number 1–10 like a culinary expert!' },
  { type: 'dial', real: 'How often do you talk to your pets like humans? (1–10)', fake: 'Pick a number 1–10 and smile mysteriously!' },
  { type: 'point', real: 'Point at the player most likely to accidentally become famous on TV!', fake: 'Pick ANY player in the room and act totally sure!' },
  { type: 'point', real: 'Point at the player most likely to survive on a deserted island!', fake: 'Pick ANY player quickly before anyone notices!' },
  { type: 'point', real: 'Point at the player most likely to adopt 12 raccoons!', fake: 'Point at ANY player like it’s the obvious answer!' },
  { type: 'point', real: 'Point at the player who would be the funniest game show host!', fake: 'Pick ANY player and look smug about it!' },
  { type: 'point', real: 'Point at the player most likely to forget where they parked!', fake: 'Pick ANY player and nod knowingly!' },
  { type: 'point', real: 'Point at the player who secretly eats dessert first!', fake: 'Point at ANY player with 100% conviction!' },
  { type: 'point', real: 'Point at the player most likely to challenge a goose to a duel!', fake: 'Pick ANY player and giggle like you get the joke!' },
  { type: 'point', real: 'Point at the player who would survive a haunted house first!', fake: 'Pick ANY player—blend in with the crowd!' },
  { type: 'point', real: 'Point at the player most likely to win a hot-dog eating contest!', fake: 'Point at ANY player and hope it matches!' },
  { type: 'point', real: 'Point at the player who is secretly a supervillain!', fake: 'Point at ANY player and squint dramatically!' },
  { type: 'word', real: 'Type ONE word describing your favorite midnight snack!', fake: 'Type ONE random food or snack word and bluff hard!', botWords: ['RAMEN', 'PIZZA', 'TACO', 'COOKIE', 'NOODLES', 'CHIPS', 'SUSHI', 'WAFFLE'] },
  { type: 'word', real: 'Type ONE word for the best animal to ride into battle!', fake: 'Type ONE random animal name and act serious!', botWords: ['ALPACA', 'BEAR', 'SHARK', 'EAGLE', 'CAPYBARA', 'TIGER', 'MOOSE', 'PIGEON'] },
  { type: 'word', real: 'Type ONE word describing the weather on Mars!', fake: 'Type ONE weather/vibe word and hope it fits!', botWords: ['DUSTY', 'FREEZING', 'WINDY', 'RED', 'SPICY', 'CRISP', 'DRY', 'WILD'] },
  { type: 'word', real: 'Type ONE word for something you NEVER want to drop in a pool!', fake: 'Type ONE everyday object and act horrified!', botWords: ['PHONE', 'TOASTER', 'PIZZA', 'LAPTOP', 'BURRITO', 'GUITAR', 'WALLET', 'CAT'] },
  { type: 'word', real: 'Type ONE word for the ultimate superpower!', fake: 'Type ONE cool verb or noun and own it!', botWords: ['FLIGHT', 'INVISIBLE', 'LASERS', 'TELEPORT', 'SPEED', 'TIME', 'STRENGTH', 'BONK'] },
  { type: 'word', real: 'Type ONE word for what you’d buy first with $10 million!', fake: 'Type ONE expensive thing and act rich!', botWords: ['ISLAND', 'MANSION', 'JET', 'YACHT', 'RAMEN', 'CASTLE', 'ROBOT', 'STUDIO'] },
  { type: 'word', real: 'Type ONE word for the funniest sound effect!', fake: 'Type ONE loud cartoon noise!', botWords: ['BONK', 'BOING', 'SPLAT', 'HONK', 'ZAP', 'KABOOM', 'SQUEAK', 'WHOOSH'] },
  { type: 'word', real: 'Type ONE word for a terrible pizza topping!', fake: 'Type ONE weird kitchen item!', botWords: ['GUMMIES', 'PICKLES', 'CEREAL', 'TOOTHPASTE', 'TUNA', 'ICE', 'GRAPES', 'GLITTER'] },
  { type: 'word', real: 'Type ONE word for something you find inside a couch cushion!', fake: 'Type ONE tiny lost object!', botWords: ['PENNIES', 'REMOTE', 'CRUMBS', 'SOCK', 'POPCORN', 'KEYS', 'LEGO', 'LINT'] },
  { type: 'word', real: 'Type ONE word for a great name for a pet goldfish!', fake: 'Type ONE silly pet name!', botWords: ['BUBBLES', 'SIR', 'NUGGET', 'SUSHI', 'BLUB', 'GOLDIE', 'KEVIN', 'SPLASH'] },
  { type: 'word', real: 'Type ONE word describing Channel 88’s studio vibes!', fake: 'Type ONE energetic adjective!', botWords: ['CHAOTIC', 'NEON', 'LOUD', 'BONKERS', 'ELECTRIC', 'WILD', 'CRISPY', 'TURBO'] },
];

const YDK_BONK_QUESTIONS = [
  { cat: '“No, I Don’t Mean the Rock Band”', q: 'Which planet in our solar system spins clockwise (backwards compared to almost every other planet)?', opts: ['Venus', 'Mars', 'Jupiter', 'Neptune'], ans: 0, quip: 'Venus spins backwards AND a day there is longer than its year. Relatable!' },
  { cat: '“Alfonso’s Haircut Budget”', q: 'Which chemical element gets its symbol "Au" from the Latin word for shining dawn?', opts: ['Silver', 'Gold', 'Aluminum', 'Argon'], ans: 1, quip: 'Au yeah! Gold—just like Channel 88’s totally real ratings trophies.' },
  { cat: '“Do Not Feed Chef Tako”', q: 'How many hearts does an octopus actually have pumping its blue blood?', opts: ['One giant heart', 'Two', 'Three', 'Eight—one per arm'], ans: 2, quip: 'Three hearts! Still not enough to survive spin cycle #4.' },
  { cat: '“Grandma Olga’s Bench Press”', q: 'Which mammal is capable of true sustained powered flight (not just gliding)?', opts: ['Flying squirrel', 'Sugar glider', 'Bat', 'Very determined alpaca'], ans: 2, quip: 'Bats! Everything else is just falling with style.' },
  { cat: '“Lawsuit Waiting to Happen”', q: 'In which country was the game of golf officially invented in the 15th century?', opts: ['Ireland', 'Scotland', 'England', 'Canada'], ans: 1, quip: 'Scotland—also home to unicorns and aggressive bagpipes.' },
  { cat: '“Things You Shouldn’t Microwave”', q: 'What is the hardest naturally occurring mineral on the Mohs scale?', opts: ['Quartz', 'Titanium', 'Diamond', 'Day-old baguette'], ans: 2, quip: 'Diamond scores a 10! Day-old baguette is a close 9.8.' },
  { cat: '“Mochi’s Nap Schedule”', q: 'Which animal sleeps up to 20 hours a day while clinging to eucalyptus trees?', opts: ['Koala', 'Capybara', 'Red Panda', 'Meerkat'], ans: 0, quip: 'Koalas sleep 18–22 hours a day. Mochi calls them amateurs.' },
  { cat: '“Banzai’s Physics Grade”', q: 'Approximately how long does it take sunlight to travel from the Sun to Earth?', opts: ['8 seconds', '8 minutes', '8 hours', 'Instant Wi-Fi'], ans: 1, quip: 'About 8 minutes and 20 seconds—so the sunset you see is technically a rerun!' },
  { cat: '“Suspicious Detective Work”', q: 'What famous fictional detective lived at 221B Baker Street in London?', opts: ['Hercule Poirot', 'Sherlock Holmes', 'Inspector Clouseau', 'Detective Croak'], ans: 1, quip: 'Elementary! Detective Croak still claims Sherlock copied his hat.' },
  { cat: '“Koko’s High Notes”', q: 'On a standard full-size piano, how many total keys (white + black) are there?', opts: ['64', '76', '88', '104'], ans: 2, quip: '88 keys—same number as BONK TV Channel 88! Coincidence? No!' },
  { cat: '“Spicy Food Regrets”', q: 'Which scale measures the spiciness (capsaicin heat) of chili peppers?', opts: ['Richter Scale', 'Scoville Scale', 'Beaufort Scale', 'Alfonso Scream Scale'], ans: 1, quip: 'Scoville! A Carolina Reaper hits over 1.6 million SHU.' },
  { cat: '“Totally Normal Geography”', q: 'Which continent contains the largest desert in the entire world?', opts: ['Africa', 'Asia', 'Antarctica', 'Australia'], ans: 2, quip: 'Antarctica is a polar desert! Cold plot twist!' },
  { cat: '“Houdini’s Tax Audit”', q: 'What is the only U.S. state whose name is typed using only ONE row of a QWERTY keyboard?', opts: ['Ohio', 'Alaska', 'Utah', 'Maine'], ans: 1, quip: 'ALASKA—all on the middle row! Go ahead, look down at your keyboard.' },
  { cat: '“Nibbles’ 3 AM Playlist”', q: 'Which famous classical composer wrote his Ninth Symphony while completely deaf?', opts: ['Mozart', 'Beethoven', 'Bach', 'Vivaldi'], ans: 1, quip: 'Beethoven! Pure legendary bass-drop energy.' },
  { cat: '“Pidge’s GPS Disaster”', q: 'Which river is widely recognized as the longest in South America (and largest by volume in the world)?', opts: ['Nile', 'Amazon', 'Orinoco', 'Danube'], ans: 1, quip: 'The Amazon—moves more water than the next seven rivers combined!' },
  { cat: '“Forbidden Salad Facts”', q: 'Which of these is botanically a BERRY?', opts: ['Strawberry', 'Raspberry', 'Banana', 'Blackberry'], ans: 2, quip: 'Bananas are berries and strawberries aren’t. Botany is drunk.' },
  { cat: '“Camo’s Fashion Advice”', q: 'What color is a polar bear’s actual SKIN underneath its translucent white fur?', opts: ['Pink', 'Black', 'Blue-gray', 'Neon plaid'], ans: 1, quip: 'Jet black skin to soak up sunlight! Nature’s ultimate thermal onesie.' },
  { cat: '“Channel 88 Legal Disclaimer”', q: 'In chess, which piece is the ONLY one allowed to jump over other pieces?', opts: ['Rook', 'Bishop', 'Knight', 'Queen'], ans: 2, quip: 'The Knight—hopping around in an L-shape like Banzai on a ramp.' },
  { cat: '“Ancient Meme History”', q: 'Which civilization built the ancient mountaintop city of Machu Picchu?', opts: ['Maya', 'Aztec', 'Inca', 'Olmec'], ans: 2, quip: 'The Inca in the 15th century—and yes, real alpacas live there!' },
  { cat: '“Mikan’s Budget Cuts”', q: 'What is the smallest country in the entire world by land area?', opts: ['Monaco', 'Vatican City', 'San Marino', 'Liechtenstein'], ans: 1, quip: 'Vatican City—roughly 0.19 square miles!' },
  { cat: '“Bone-Chilling Trivia”', q: 'Where in the human body is the smallest bone (the stapes) located?', opts: ['Pinky toe', 'Nose tip', 'Middle ear', 'Thumb'], ans: 2, quip: 'Inside your middle ear! Smaller than a grain of rice.' },
  { cat: '“Video Game Archaeology”', q: 'What was Mario’s original name when he debuted in Donkey Kong (1981)?', opts: ['Plumber Joe', 'Jumpman', 'Red Cap', 'Pixel Pete'], ans: 1, quip: 'Jumpman! Also he was a carpenter before switching to plumbing.' },
  { cat: '“Outer Space Shenanigans”', q: 'Which moon of Saturn is famous for having liquid methane lakes and a thick orange atmosphere?', opts: ['Europa', 'Titan', 'Phobos', 'Io'], ans: 1, quip: 'Titan—largest moon of Saturn and a terrible beach vacation.' },
  { cat: '“Kitchen Catastrophes”', q: 'What spice comes from the dried stigmas of the Crocus sativus flower and is the most expensive by weight?', opts: ['Cardamom', 'Vanilla', 'Saffron', 'Star Anise'], ans: 2, quip: 'Saffron! Takes around 75,000 flowers for a single pound.' },
  { cat: '“Noodle Science 101”', q: 'At sea level, what temperature does pure water boil at in Celsius?', opts: ['90°C', '100°C', '112°C', '212°C'], ans: 1, quip: '100°C (212°F)! Perfect for Mochi’s deluxe ramen broth.' },
  { cat: '“Sportsball Confusion”', q: 'How many players from ONE team are on a standard soccer (football) pitch during play?', opts: ['9', '10', '11', '12'], ans: 2, quip: 'Eleven players—ten outfielders plus one very stressed goalkeeper.' },
  { cat: '“Don’t Touch That Button”', q: 'What does the "HTTP" at the start of a web address stand for?', opts: ['HyperText Transfer Protocol', 'High Tech Typing Portal', 'Hyper Terminal Text Path', 'Hot Toast Transport Process'], ans: 0, quip: 'HyperText Transfer Protocol—though Hot Toast Transport sounds delicious.' },
  { cat: '“Dino-Sized Drama”', q: 'During which geological period did Tyrannosaurus rex actually live?', opts: ['Triassic', 'Jurassic', 'Cretaceous', 'Disco Era'], ans: 2, quip: 'The Late Cretaceous! Jurassic Park lied to our childhoods.' },
  { cat: '“Ocean Oddities”', q: 'What is the largest species of shark alive today (and it mostly eats tiny plankton)?', opts: ['Great White', 'Whale Shark', 'Hammerhead', 'Megalodon'], ans: 1, quip: 'The Whale Shark—gentle 40-foot polka-dotted ocean vacuum!' },
  { cat: '“Bookworm Showdown”', q: 'Who wrote the classic sci-fi novel "Frankenstein" at just 18 years old?', opts: ['Jane Austen', 'Mary Shelley', 'Emily Brontë', 'H.G. Wells'], ans: 1, quip: 'Mary Shelley! Invented modern sci-fi on a rainy summer dare.' },
  { cat: '“Currency Chaos”', q: 'What is the official currency of Japan?', opts: ['Won', 'Yuan', 'Yen', 'Baht'], ans: 2, quip: 'The Yen! BONK TV pays its cast strictly in yen and snacks.' },
  { cat: '“Cartoon Physics”', q: 'Which gas makes up roughly 78% of the air you are breathing right now?', opts: ['Oxygen', 'Carbon Dioxide', 'Nitrogen', 'Helium'], ans: 2, quip: 'Nitrogen! Oxygen is only about 21%.' },
  { cat: '“Paint Misbehavin’”', q: 'Which artist painted "The Starry Night" in 1889?', opts: ['Claude Monet', 'Vincent van Gogh', 'Salvador Dalí', 'Pablo Picasso'], ans: 1, quip: 'Vincent van Gogh—pure swirling masterpiece energy.' },
  { cat: '“Midnight Snack Lore”', q: 'Which country is the birthplace of the croissant’s direct ancestor, the kipferl?', opts: ['France', 'Austria', 'Italy', 'Belgium'], ans: 1, quip: 'Austria! French bakers later perfected the buttery puff-pastry twist.' },
  { cat: '“Bird Law 101”', q: 'Which bird is the ONLY one known to fly effortlessly backwards?', opts: ['Kingfisher', 'Hummingbird', 'Swift', 'Caffeinated Pidge'], ans: 1, quip: 'Hummingbirds—flapping up to 80 times per second!' },
  { cat: '“Movie Magic”', q: 'Which 1995 film was the first feature-length movie created entirely with CGI?', opts: ['Shrek', 'Toy Story', 'A Bug’s Life', 'Monsters, Inc.'], ans: 1, quip: 'Toy Story! To infinity and BONK beyond!' },
  { cat: '“Mythology Mayhem”', q: 'In Greek mythology, who is the winged horse born from Medusa’s blood?', opts: ['Cerberus', 'Pegasus', 'Chiron', 'Griffin'], ans: 1, quip: 'Pegasus—way cooler than paying airline baggage fees.' },
  { cat: '“Weather Report Gone Wrong”', q: 'What instrument measures atmospheric pressure to forecast storms?', opts: ['Anemometer', 'Barometer', 'Hygrometer', 'Seismograph'], ans: 1, quip: 'A barometer! Dropping pressure means grab an umbrella.' },
  { cat: '“Tiny Tech Trivia”', q: 'How many bits are in a single standard byte?', opts: ['4', '8', '16', '32'], ans: 1, quip: '8 bits = 1 byte! Half a byte is literally called a "nibble" (hi Nibbles!).' },
  { cat: '“Olympic Glory”', q: 'How many interlocking rings appear on the official Olympic flag?', opts: ['4', '5', '6', '7'], ans: 1, quip: 'Five rings—blue, yellow, black, green, and red!' },
  { cat: '“Sweet Tooth Science”', q: 'Chocolate is made from the roasted seeds (beans) of which tropical tree?', opts: ['Coffee', 'Cacao', 'Carob', 'Cinnamon'], ans: 1, quip: 'Cacao! Grandma Olga considers it an essential food group.' },
  { cat: '“Animal Kingdom Weirdos”', q: 'What color is a giraffe’s famously long 18-inch tongue?', opts: ['Bright pink', 'Purple-black', 'Neon yellow', 'Spotted brown'], ans: 1, quip: 'Dark purple-black to protect it from sunburn while snacking!' },
  { cat: '“Board Game Drama”', q: 'In standard Monopoly, which property sits directly after "GO" on the board?', opts: ['Boardwalk', 'Mediterranean Avenue', 'Baltic Avenue', 'Reading Railroad'], ans: 1, quip: 'Mediterranean Avenue—humble brown-tile greatness.' },
  { cat: '“Space Race Recall”', q: 'Who was the second human being to walk on the Moon?', opts: ['Michael Collins', 'Buzz Aldrin', 'Yuri Gagarin', 'Alan Shepard'], ans: 1, quip: 'Buzz Aldrin—20 minutes after Neil Armstrong!' },
  { cat: '“Music Nerd Alert”', q: 'Which instrument has four strings and is tuned G–D–A–E from lowest to highest?', opts: ['Viola', 'Cello', 'Violin', 'Ukulele'], ans: 2, quip: 'The violin! Also the world’s tiniest instrument when you get BONKED.' },
  { cat: '“World Landmarks”', q: 'In which city would you find the famous leaning bell tower of Piazza dei Miracoli?', opts: ['Venice', 'Pisa', 'Milan', 'Naples'], ans: 1, quip: 'Pisa! Still leaning at nearly 4 degrees after 800 years.' },
  { cat: '“Fastest Critters”', q: 'What is the fastest bird in the world when diving for prey (over 200 mph)?', opts: ['Golden Eagle', 'Peregrine Falcon', 'Ostrich', 'Albatross'], ans: 1, quip: 'Peregrine Falcon—over 240 mph in a stoop dive!' },
  { cat: '“BONK TV Bonus Round”', q: 'Which blood type is known as the "universal red-cell donor" in emergencies?', opts: ['AB Positive', 'O Negative', 'A Positive', 'B Negative'], ans: 1, quip: 'O Negative! True hero status.' },
];

const DIS_OR_DAT_PAIRS = [
  { left: 'REAL PASTA SHAPE', right: 'MADE-UP ANIME ATTACK', items: [
    { text: 'Strozzapreti', side: 0 }, { text: 'Hyper Bonk Barrage', side: 1 }, { text: 'Mafaldine', side: 0 },
    { text: 'Crimson Noodle Slash', side: 1 }, { text: 'Cavatappi', side: 0 }, { text: 'Ultra Yuzu Beam', side: 1 }, { text: 'Orecchiette', side: 0 },
  ] },
  { left: 'REAL ANIMAL FACT', right: 'ALFONSO’S FEVER DREAM', items: [
    { text: 'Sharks have no bones', side: 0 }, { text: 'Pigeons invented jazz', side: 1 }, { text: 'Otters have armpit pockets', side: 0 },
    { text: 'Frogs pay local taxes', side: 1 }, { text: 'Squirrels plant thousands of trees', side: 0 }, { text: 'Capybaras glow in moonlight', side: 1 }, { text: 'Cows have regional accents', side: 0 },
  ] },
  { left: 'ACTUAL POKÉMON', right: 'FANCY FRENCH CHEESE', items: [
    { text: 'Roquefort', side: 1 }, { text: 'Bidoof', side: 0 }, { text: 'Camembert', side: 1 },
    { text: 'Trubbish', side: 0 }, { text: 'Reblochon', side: 1 }, { text: 'Wooper', side: 0 }, { text: 'Comté', side: 1 },
  ] },
  { left: 'IKEA PRODUCT NAME', right: 'NORDIC METAL BAND', items: [
    { text: 'KALLAX', side: 0 }, { text: 'Amon Amarth', side: 1 }, { text: 'POÄNG', side: 0 },
    { text: 'Finntroll', side: 1 }, { text: 'BLÅHAJ', side: 0 }, { text: 'Ensiferum', side: 1 }, { text: 'MALM', side: 0 },
  ] },
  { left: 'REAL U.S. TOWN', right: 'FAKE COUNTRY SONG', items: [
    { text: 'Boring, Oregon', side: 0 }, { text: 'My Tractor Left Me', side: 1 }, { text: 'Toad Suck, Arkansas', side: 0 },
    { text: 'Gravy on My Boots', side: 1 }, { text: 'Chicken, Alaska', side: 0 }, { text: 'Honky Tonk Alpaca', side: 1 }, { text: 'Zzyzx, California', side: 0 },
  ] },
  { left: 'SCIENTIFIC BONE', right: 'ITALIAN OPERA TERM', items: [
    { text: 'Clavicle', side: 0 }, { text: 'Crescendo', side: 1 }, { text: 'Scapula', side: 0 },
    { text: 'Staccato', side: 1 }, { text: 'Patella', side: 0 }, { text: 'Falsetto', side: 1 }, { text: 'Metatarsal', side: 0 },
  ] },
  { left: 'REAL CLOUD TYPE', right: 'WIZARD SPELL', items: [
    { text: 'Cumulonimbus', side: 0 }, { text: 'Expelliarmus', side: 1 }, { text: 'Altostratus', side: 0 },
    { text: 'Abracabonkus', side: 1 }, { text: 'Cirrocumulus', side: 0 }, { text: 'Wingardium', side: 1 }, { text: 'Nimbostratus', side: 0 },
  ] },
  { left: 'TOKYO TRAIN STATION', right: 'RAMEN TOPPING', items: [
    { text: 'Shinjuku', side: 0 }, { text: 'Narutomaki', side: 1 }, { text: 'Ikebukuro', side: 0 },
    { text: 'Menma', side: 1 }, { text: 'Akihabara', side: 0 }, { text: 'Chashu', side: 1 }, { text: 'Shibuya', side: 0 },
  ] },
  { left: 'REAL FRUIT', right: 'FAKE SCI-FI PLANET', items: [
    { text: 'Rambutan', side: 0 }, { text: 'Zorgon-9', side: 1 }, { text: 'Jabuticaba', side: 0 },
    { text: 'Nebulox Prime', side: 1 }, { text: 'Cherimoya', side: 0 }, { text: 'Kryptoblob', side: 1 }, { text: 'Durian', side: 0 },
  ] },
  { left: 'OLYMPIC SPORT', right: 'MADE-UP SCHOOL GYM GAME', items: [
    { text: 'Curling', side: 0 }, { text: 'Extreme Scooter Joust', side: 1 }, { text: 'Dressage', side: 0 },
    { text: 'Dodge-Noodle', side: 1 }, { text: 'Modern Pentathlon', side: 0 }, { text: 'Parachute Bonkball', side: 1 }, { text: 'Skeleton', side: 0 },
  ] },
  { left: 'REAL DINOSAUR', right: 'PHARMACY MEDICINE', items: [
    { text: 'Ankylosaurus', side: 0 }, { text: 'Ibuprofen', side: 1 }, { text: 'Pachycephalosaurus', side: 0 },
    { text: 'Loratadine', side: 1 }, { text: 'Parasaurolophus', side: 0 }, { text: 'Omeprazole', side: 1 }, { text: 'Deinonychus', side: 0 },
  ] },
  { left: 'ACTUAL BOARD GAME', right: '90s BOY BAND ALBUM', items: [
    { text: 'Ticket to Ride', side: 0 }, { text: 'Millennium', side: 1 }, { text: 'Carcassonne', side: 0 },
    { text: 'No Strings Attached', side: 1 }, { text: 'Catan', side: 0 }, { text: 'Black & Blue', side: 1 }, { text: 'Azul', side: 0 },
  ] },
  { left: 'REAL PHOBIA', right: 'GREEK SANDWICH', items: [
    { text: 'Arachnophobia', side: 0 }, { text: 'Souvlaki', side: 1 }, { text: 'Claustrophobia', side: 0 },
    { text: 'Spanakopita', side: 1 }, { text: 'Acrophobia', side: 0 }, { text: 'Gyro', side: 1 }, { text: 'Trypophobia', side: 0 },
  ] },
  { left: 'PROGRAMMING LANGUAGE', right: 'EXOTIC COFFEE DRINK', items: [
    { text: 'Kotlin', side: 0 }, { text: 'Cortado', side: 1 }, { text: 'Haskell', side: 0 },
    { text: 'Affogato', side: 1 }, { text: 'Elixir', side: 0 }, { text: 'Macchiato', side: 1 }, { text: 'Rust', side: 0 },
  ] },
  { left: 'REAL DOG BREED', right: 'FANCY MUSTARD', items: [
    { text: 'Schipperke', side: 0 }, { text: 'Dijon', side: 1 }, { text: 'Komondor', side: 0 },
    { text: 'Karashi', side: 1 }, { text: 'Basenji', side: 0 }, { text: 'Kasundi', side: 1 }, { text: 'Papillon', side: 0 },
  ] },
  { left: 'MOON OF JUPITER', right: 'LUXURY PERFUME', items: [
    { text: 'Ganymede', side: 0 }, { text: 'Chanel No. 5', side: 1 }, { text: 'Callisto', side: 0 },
    { text: 'Sauvage', side: 1 }, { text: 'Europa', side: 0 }, { text: 'J’adore', side: 1 }, { text: 'Io', side: 0 },
  ] },
  { left: 'REAL MUSICAL INSTRUMENT', right: 'CAR ENGINE PART', items: [
    { text: 'Theremin', side: 0 }, { text: 'Carburetor', side: 1 }, { text: 'Hurdy-Gurdy', side: 0 },
    { text: 'Alternator', side: 1 }, { text: 'Ocarina', side: 0 }, { text: 'Catalytic Converter', side: 1 }, { text: 'Balalaika', side: 0 },
  ] },
  { left: 'REAL SPICE', right: 'FANTASY ELF NAME', items: [
    { text: 'Fenugreek', side: 0 }, { text: 'Legolas', side: 1 }, { text: 'Asafoetida', side: 0 },
    { text: 'Galadriel', side: 1 }, { text: 'Sumac', side: 0 }, { text: 'Thranduil', side: 1 }, { text: 'Turmeric', side: 0 },
  ] },
  { left: 'JAPANESE SNACK', right: 'KARATE MOVE', items: [
    { text: 'Pocky', side: 0 }, { text: 'Mawashi Geri', side: 1 }, { text: 'Taiyaki', side: 0 },
    { text: 'Gyaku Zuki', side: 1 }, { text: 'Daifuku', side: 0 }, { text: 'Age Uke', side: 1 }, { text: 'Senbei', side: 0 },
  ] },
  { left: 'REAL VOLCANO', right: 'ENERGY DRINK FLAVOR', items: [
    { text: 'Krakatoa', side: 0 }, { text: 'Arctic Neon Blast', side: 1 }, { text: 'Vesuvius', side: 0 },
    { text: 'Turbo Citrus Surge', side: 1 }, { text: 'Eyjafjallajökull', side: 0 }, { text: 'Cosmic Berry Voltage', side: 1 }, { text: 'Kilimanjaro', side: 0 },
  ] },
  { left: 'CLASSIC ARCADE GAME', right: 'BONK TV FAKE SHOW', items: [
    { text: 'Galaga', side: 0 }, { text: 'Alpaca Judge Judy', side: 1 }, { text: 'Dig Dug', side: 0 },
    { text: 'Extreme Laundry Chef', side: 1 }, { text: 'Centipede', side: 0 }, { text: 'Grandma’s Turbo Bingo', side: 1 }, { text: 'Joust', side: 0 },
  ] },
  { left: 'REAL CONSTELLATION', right: 'SHAMPOO BRAND', items: [
    { text: 'Cassiopeia', side: 0 }, { text: 'Pantene', side: 1 }, { text: 'Orion', side: 0 },
    { text: 'Garnier', side: 1 }, { text: 'Andromeda', side: 0 }, { text: 'Herbal Essences', side: 1 }, { text: 'Draco', side: 0 },
  ] },
];

const GIBBERISH_PUZZLES = [
  { gib: 'BROKE RING NEWS', clue: 'Alfonso’s favorite TV phrase!', ans: 'breaking news', hints: ['B_EA_ING  N_WS', 'Two words: live TV headline!'], decoys: ['baking stews', 'barking shoes', 'braking cruise'] },
  { gib: 'SURE PHER MARIO BROTH', clue: 'Iconic video game plumbers!', ans: 'super mario bros', hints: ['S_PER  M_RIO  B_OS', 'Nintendo mustache legends!'], decoys: ['soup or mayo broth', 'super narrow roads', 'supper merry boats'] },
  { gib: 'PEA NUT BUTTER CHILLY TIME', clue: 'Classic sandwich & meme!', ans: 'peanut butter jelly time', hints: ['P_ANUT  B_TTER  J_LLY  T_ME', 'Dancing banana anthem!'], decoys: ['peanut batter chili lime', 'pea nut butler silly mime', 'pennant better deli sign'] },
  { gib: 'EYES CREAM SAND WITCH', clue: 'Frozen summer dessert!', ans: 'ice cream sandwich', hints: ['I_E  C_EAM  S_NDWICH', 'Cold chocolate wafer treat!'], decoys: ['nice team stand rich', 'mice dream land ditch', 'rice steam hand stitch'] },
  { gib: 'ROAR IN TWENTIES', clue: 'Jazz age decade!', ans: 'roaring twenties', hints: ['R_ARING  T_ENTIES', '1920s flappers & jazz!'], decoys: ['pouring pennies', 'boring vent ease', 'soaring twenties'] },
  { gib: 'MAY THE FORK BE WITH SHOE', clue: 'Famous sci-fi movie line!', ans: 'may the force be with you', hints: ['M_Y  THE  F_RCE  BE  W_TH  Y_U', 'Jedi classic greeting!'], decoys: ['make the fort be with glue', 'pay the horse to leave zoo', 'say the porch is bright blue'] },
  { gib: 'WHEEL OF FOUR CHIN', clue: 'Spinning letter game show!', ans: 'wheel of fortune', hints: ['W_EEL  OF  F_RTUNE', 'Buy a vowel!!'], decoys: ['seal of orchard', 'meal of portions', 'feel of torture'] },
  { gib: 'PIE RAT SOFT THE CARIBBEAN', clue: 'Swashbuckling movie series!', ans: 'pirates of the caribbean', hints: ['P_RATES  OF  THE  C_RIBBEAN', 'Captain Jack Sparrow!'], decoys: ['pie rats on the caravan', 'private soft blue cardigan', 'pilots of the caribou'] },
  { gib: 'SINK OWE DAY MAYO', clue: 'Festive May holiday!', ans: 'cinco de mayo', hints: ['C_NCO  DE  M_YO', 'May 5th celebration!'], decoys: ['sink or pay mayo', 'think of the halo', 'single day patio'] },
  { gib: 'COUCH POOH TATE TOE', clue: 'Lazy TV binge-watcher!', ans: 'couch potato', hints: ['C_UCH  P_TATO', 'Stuck to the sofa!'], decoys: ['pouch tomato', 'grouch tornado', 'crouch volcano'] },
  { gib: 'HAPPY BIRTH DAY TO SHOE', clue: 'Song with cake candles!', ans: 'happy birthday to you', hints: ['H_PPY  B_RTHDAY  TO  Y_U', 'Make a wish!'], decoys: ['snappy earth clay for two', 'pappy bird bay to zoo', 'clappy shirt gray to glue'] },
  { gib: 'CHEEZE BURR GRR', clue: 'Classic diner order!', ans: 'cheeseburger', hints: ['CH__SEB_RGER', 'Beef patty + melted cheddar!'], decoys: ['sneeze worker', 'please lurker', 'freeze surfer'] },
  { gib: 'JUG ASS SICK PARK', clue: 'Dinosaur theme park movie!', ans: 'jurassic park', hints: ['J_RASSIC  P_RK', 'T-Rex broke the fence!'], decoys: ['just ask sick shark', 'your plastic bark', 'huge classic dark'] },
  { gib: 'MOW NAH LEASE UH', clue: 'World’s most famous painting!', ans: 'mona lisa', hints: ['M_NA  L_SA', 'Mysterious Louvre smile!'], decoys: ['moan a pizza', 'phone a visa', 'cone of freezer'] },
  { gib: 'SPIDER MAN FAR FROM FOAM', clue: 'Web-slinging superhero sequel!', ans: 'spider man far from home', hints: ['SP_DER  M_N  F_R  FR_M  H_ME', 'Peter Parker in Europe!'], decoys: ['wider van car from Rome', 'cider pan jar of gnome', 'glider fan bar of chrome'] },
  { gib: 'BACK TWO THE FEW CHAIR', clue: 'Time-traveling DeLorean movie!', ans: 'back to the future', hints: ['B_CK  TO  THE  F_TURE', '88 miles per hour!'], decoys: ['pack two blue sutures', 'snack to the butcher', 'track through the pasture'] },
  { gib: 'CHICK IN SCOOP FOR THE MOLE', clue: 'Cozy broth & book title!', ans: 'chicken soup for the soul', hints: ['CH_CKEN  S_UP  FOR  THE  S_UL', 'Classic feel-good phrase!'], decoys: ['noodle scoop for the mole', 'tickle loop for the bowl', 'pickle hoop for the troll'] },
  { gib: 'ROCK PAY PURR SCISSORS', clue: 'Classic hand tie-breaker!', ans: 'rock paper scissors', hints: ['R_CK  P_PER  SC_SSORS', 'Shoot on three!'], decoys: ['sock caper wizards', 'lock taper lizards', 'clock vapor blizzards'] },
  { gib: 'GHOST BUS TURDS', clue: 'Who ya gonna call?!', ans: 'ghostbusters', hints: ['GH_STB_STERS', 'Proton packs ready!'], decoys: ['toast mustards', 'roast dusters', 'coast clusters'] },
  { gib: 'HOT DAWG ON A BUN', clue: 'Ballpark classic snack!', ans: 'hot dog on a bun', hints: ['H_T  D_G  ON  A  B_N', 'Add mustard!'], decoys: ['got frog on the run', 'not fog in the sun', 'pot log for the fun'] },
  { gib: 'SATURDAY NIGHT DIVE', clue: 'Famous NYC sketch comedy show!', ans: 'saturday night live', hints: ['S_TURDAY  N_GHT  L_VE', 'Live from New York!'], decoys: ['scatter day bright hive', 'matter way flight five', 'platter bay right drive'] },
  { gib: 'PIZZA THE LIVE VERY', clue: 'Knock knock—dinner is here!', ans: 'pizza delivery', hints: ['P_ZZA  D_LIVERY', '30 minutes or free!'], decoys: ['piece of the livery', 'pleaser the shivery', 'feaster the slippery'] },
  { gib: 'MICROWAVE POP HORN', clue: 'Movie night snack!', ans: 'microwave popcorn', hints: ['M_CROWAVE  P_PCORN', 'Don’t burn the bag!'], decoys: ['my crow gave top thorn', 'micro wave mop horn', 'bike row cave shop morn'] },
  { gib: 'ROLLER COAST HER', clue: 'Screaming theme park ride!', ans: 'roller coaster', hints: ['R_LLER  C_ASTER', 'Hands in the air!'], decoys: ['polar toaster', 'stroller poster', 'bowler roaster'] },
  { gib: 'CARE EYE OAKY BITE', clue: 'Singing badly with friends!', ans: 'karaoke night', hints: ['K_RAOKE  N_GHT', 'Grab the mic!'], decoys: ['carry oakie kite', 'scary okie bright', 'berry pokey bite'] },
  { gib: 'CARRY OAKY KNIGHT', clue: 'Singing songs with a mic!', ans: 'karaoke night', hints: ['K_RAOKE  N_GHT', 'Channel 88 afterparty!'], decoys: ['dairy smokey flight', 'fairy jokey sight', 'hairy pokey light'] },
  { gib: 'CHOCK LIT CHIP COOK KNEE', clue: 'Grandma Olga’s prized bake!', ans: 'chocolate chip cookie', hints: ['CH_COLATE  CH_P  C_OKIE', 'Warm from the oven!'], decoys: ['chalk lit ship rookie', 'clock bit flip bookie', 'block kit clip spooky'] },
  { gib: 'CRANE KEYS', clue: 'Slurped ice cream way too fast!', ans: 'brain freeze', hints: ['BR_IN  FR_EZE', 'Ouch, cold forehead!'], decoys: ['train sneeze', 'plain cheese', 'grain breeze'] },
  { gib: 'TRAIN SNEEZE', clue: 'Slurped a slushie too fast!', ans: 'brain freeze', hints: ['BR_IN  FR_EZE', 'Ouch, my forehead!'], decoys: ['plain cheese', 'crane keys', 'rainy trees'] },
  { gib: 'SUE SHE CONVEYOR BELT', clue: 'Spinning Japanese restaurant!', ans: 'sushi conveyor belt', hints: ['S_SHI  C_NVEYOR  B_LT', 'Kaiten-zushi!'], decoys: ['shoe key surveyor felt', 'blue pea purveyor melt', 'two tea betrayer welt'] },
  { gib: 'VIDDY OH GAME CON SOLE', clue: 'Plugs into your TV!', ans: 'video game console', hints: ['V_DEO  G_ME  C_NSOLE', 'Grab a controller!'], decoys: ['giddy flame trombone', 'bitty frame corn bowl', 'witty name stone hole'] },
  { gib: 'TRICK CORE TREAT', clue: 'October 31st doorbell chant!', ans: 'trick or treat', hints: ['TR_CK  OR  TR_AT', 'Fill the candy bucket!'], decoys: ['brick floor seat', 'slick pour feet', 'quick boar meat'] },
  { gib: 'DANCE SING QUEEN', clue: 'Iconic ABBA disco hit!', ans: 'dancing queen', hints: ['D_NCING  QU_EN', 'Young and sweet!'], decoys: ['prancing bean', 'glancing screen', 'chancing green'] },
  { gib: 'FORTUNE COOK KEY', clue: 'Crack it open after takeout!', ans: 'fortune cookie', hints: ['F_RTUNE  C_OKIE', 'Paper slip inside!'], decoys: ['four tune rookie', 'porch june spooky', 'torch moon bookie'] },
  { gib: 'PAJAMA CLIPS', clue: 'Three scoops + cherries in a boat!', ans: 'banana split', hints: ['B_NANA  SPL_T', 'Classic diner sundae!'], decoys: ['bandana flip', 'cabana slip', 'savanna grit'] },
  { gib: 'BANDANA FLIP', clue: 'Three-scoop diner sundae!', ans: 'banana split', hints: ['B_NANA  SPL_T', 'Served in a boat dish!'], decoys: ['pajama clip', 'cabana grip', 'lasagna strip'] },
];

const PITCH_TANK_CRISES = [
  { star: 'alpaca', crisis: 'Alfonso’s wool afro grows 6 inches every time he gets nervous on live TV!', botPitches: [
    { name: 'SHEAR-O-MATIC HELMET', slogan: 'Trims your panic in 0.4 seconds!' },
    { name: 'ANTI-FRIZZ ANCHOR CAP', slogan: 'Rated #1 by dramatic llamas!' },
    { name: 'WOOL VACUUM 9000', slogan: 'Turns stress into cozy socks!' },
    { name: 'TELEPROMPTER CLIPPERS', slogan: 'Read the news, lose the fluff!' },
  ] },
  { star: 'octopus', crisis: 'Chef Tako keeps accidentally slapping himself with his 7th tentacle while cooking!', botPitches: [
    { name: 'OCTO-MITTEN PRO', slogan: 'Foam-padded culinary safety!' },
    { name: 'SPATULA LEASH', slogan: 'Keep all eight arms on task!' },
    { name: 'TENTACLE TRAFFIC CONE', slogan: 'Yield to the marinara!' },
    { name: 'SOY-SAUCE MAGNET', slogan: 'Catches flying sushi mid-air!' },
  ] },
  { star: 'pigeon', crisis: 'Pidge drinks 6 espressos a shift and keeps delivering packages into orbit!', botPitches: [
    { name: 'DECAF PARACHUTE', slogan: 'Gentle landings for jittery birds!' },
    { name: 'BREADCRUMB ANCHOR', slogan: 'Keeps couriers below Mach 2!' },
    { name: 'TURBO MAIL-BRAKE', slogan: 'Stop on a dime, save the mug!' },
    { name: 'ESPRESSO DAMPENER', slogan: 'Turns zoomies into smooth cruise!' },
  ] },
  { star: 'capybara', crisis: 'Mochi fell asleep in the ramen bath and now the yuzu won’t stay balanced!', botPitches: [
    { name: 'YUZU GYRO-HAT', slogan: 'Self-leveling citrus tech!' },
    { name: 'SNOOZE FLOATIE', slogan: 'Sleep safely in rich tonkotsu!' },
    { name: 'CITRUS VELCRO', slogan: 'Zero-effort fruit equilibrium!' },
    { name: 'STEAM ALARM DUCK', slogan: 'Quacks gently before naptime ends!' },
  ] },
  { star: 'bear', crisis: 'Grandma Olga’s microwave burritos keep detonating at 00:01!', botPitches: [
    { name: 'BURRITO BLAST SHIELD', slogan: 'Contains 100% of molten salsa!' },
    { name: 'AUTO-STOPPING SPATULA', slogan: 'Pushes pause at 00:02!' },
    { name: 'KNIT HEAT COZY', slogan: 'Grandma-approved Kevlar yarn!' },
    { name: 'SALSA DEFUSER KIT', slogan: 'Cut the cilantro wire safely!' },
  ] },
  { star: 'cockatoo', crisis: 'Koko’s paparazzi spotlight isn’t bright enough to be seen from space!', botPitches: [
    { name: 'SOLAR GLITTER CANNON', slogan: 'Blinds satellites with style!' },
    { name: 'ORBITAL DISCO CREST', slogan: 'Shine brighter than the moon!' },
    { name: 'MEGA-FLASH UMBRELLA', slogan: 'Your good side, 24/7!' },
    { name: 'DIVA DRONE SWARM', slogan: 'Twelve angles of pure slay!' },
  ] },
  { star: 'shiba', crisis: 'Banzai keeps kickflipping straight through the Channel 88 drywall!', botPitches: [
    { name: 'BOUNCY STUDIO WALLS', slogan: 'Rubberized for maximum rad!' },
    { name: 'SKATE-STOPPER TOAST', slogan: 'Distracts Shibas with butter!' },
    { name: 'INFLATABLE HALF-PIPE', slogan: 'Safe tricks, zero repair bills!' },
    { name: 'VELCRO GRIP SHOES', slogan: 'Sticks to ramps, not drywalls!' },
  ] },
  { star: 'frog', crisis: 'Detective Croak lost his magnifying glass and now suspects his own hat!', botPitches: [
    { name: 'FEDORA TRACKER 3000', slogan: 'Proves your own hat is innocent!' },
    { name: 'CLUE-FINDER GOGGLES', slogan: 'Highlights snacks AND suspects!' },
    { name: 'NOIR VOICE BOX', slogan: 'Adds rain sounds to every hunch!' },
    { name: 'SUS-O-METER BADGE', slogan: 'Beeps whenever Houdini enters!' },
  ] },
  { star: 'raccoon', crisis: 'Houdini’s magic top hat won’t stop spitting out angry studio rabbits!', botPitches: [
    { name: 'BUNNY VELVET LID', slogan: 'Locks rabbits safely in act two!' },
    { name: 'CARROT REDIRECT CHUTE', slogan: 'Turns chaos into petting zoos!' },
    { name: 'MAGICAL ZIPPER HAT', slogan: 'Ta-da only when YOU want!' },
    { name: 'RABBIT VAC-PACK', slogan: 'Fluffy containment on a budget!' },
  ] },
  { star: 'hamster', crisis: 'Nibbles’ DJ turntable spun so fast it launched the studio speakers!', botPitches: [
    { name: 'BASS-BOLT CLAMPS', slogan: 'Anchors woofers up to 300 BPM!' },
    { name: 'HAMSTER WHEEL BATTERY', slogan: 'Run faster, drop harder!' },
    { name: 'CHEESE-PROOF MIXER', slogan: 'Zero crumbs in the crossfader!' },
    { name: 'SUNGLASSES STRAP', slogan: 'Shades stay on through the drop!' },
  ] },
  { star: 'chameleon', crisis: 'Camo accidentally camouflaged as plaid wallpaper and forgot where he is!', botPitches: [
    { name: 'NEON FIND-MY-LIZARD', slogan: 'Pings invisible spies loudly!' },
    { name: 'SOLID-COLOR PONCHO', slogan: 'Resets plaid panic instantly!' },
    { name: 'SPY GLOW-COLLAR', slogan: 'Stealthy… until lunch break!' },
    { name: 'WALLPAPER DE-BLENDER', slogan: 'Peels chameleons off curtains!' },
  ] },
  { star: 'calico', crisis: 'Director Mikan’s ratings chart dropped 2% and she’s about to go Kaiju!', botPitches: [
    { name: 'INSTANT APPLAUSE RAY', slogan: '1000% studio hype on demand!' },
    { name: 'KAIJU CATNIP CANNON', slogan: 'Calms giant directors in 3 seconds!' },
    { name: 'GOLDEN CLAPPERBOARD', slogan: 'Auto-edits every blooper into gold!' },
    { name: 'RATINGS BOOSTER MUG', slogan: 'Contains espresso + pure drama!' },
  ] },
  { star: 'alpaca', crisis: 'Channel 88’s weather green-screen turned Alfonso’s suit completely invisible!', botPitches: [
    { name: 'POLKA-DOT BACKUP TIE', slogan: 'Never vanish during storm watch!' },
    { name: 'CHROMA-PROOF BLAZER', slogan: 'Anti-green, pro-glamour!' },
    { name: 'HOLO-TUXEDO PROJECTOR', slogan: 'Instant crisp anchors anywhere!' },
    { name: 'FLOATING HEAD MODE', slogan: 'Turn glitches into style!' },
  ] },
  { star: 'bear', crisis: 'Grandma Olga’s shopping cart hits 75 MPH in the produce aisle!', botPitches: [
    { name: 'FRUIT-DODGE BUMPER', slogan: 'Bounces watermelons back to shelves!' },
    { name: 'COUPON PARACHUTE', slogan: 'Saves 20% AND stops momentum!' },
    { name: 'TURBO BASKET WING', slogan: 'Downforce for grocery drift!' },
    { name: 'KNITTED AIRBAGS', slogan: 'Softest crash in aisle five!' },
  ] },
  { star: 'shiba', crisis: 'Banzai’s volcano toaster fires breakfast straight into the ceiling fan!', botPitches: [
    { name: 'TOAST CATCHER NET', slogan: 'Buttered landings guaranteed!' },
    { name: 'CEILING PLATE MAGNET', slogan: 'Catches flying rye mid-spin!' },
    { name: 'JAM-SEEKING HELMET', slogan: 'Catch brunch with your head!' },
    { name: 'TOASTER MUFFLER', slogan: 'Turns launchpads back into kitchens!' },
  ] },
  { star: 'octopus', crisis: 'Chef Tako’s giant pizza dough floated out the studio window!', botPitches: [
    { name: 'CRUST BOOMERANG', slogan: 'Always spins back to the oven!' },
    { name: 'MOZZARELLA GRAPPLE', slogan: 'Reel runaway pies right home!' },
    { name: 'GRAVITY APRON', slogan: 'Keeps pepperoni grounded!' },
    { name: 'SKY-OVEN DRONE', slogan: 'Bakes flying dough mid-air!' },
  ] },
  { star: 'capybara', crisis: 'A 10-foot ramen noodle tangled every cast star in the breakroom!', botPitches: [
    { name: 'CHOPSTICK CHAINSAW', slogan: 'Cuts mega-noodles safely!' },
    { name: 'BROTH DETANGLER', slogan: 'Slurp freely without knots!' },
    { name: 'TURBO SLURP STRAW', slogan: 'Clears 10 feet in 2 seconds!' },
    { name: 'NOODLE SPOOL REEL', slogan: 'Wind up lunch for later!' },
  ] },
  { star: 'cockatoo', crisis: 'Koko’s concert balloon popped mid-chorus and blew away the wig rack!', botPitches: [
    { name: 'KEVLAR PARTY BALLOON', slogan: 'Unpoppable glam acoustics!' },
    { name: 'WIG-LOCK HAIRPIN', slogan: 'Survives Category 5 encore!' },
    { name: 'AUTO-CONFETTI SHIELD', slogan: 'Turns pops into planned pyro!' },
    { name: 'GLITTER PRESSURE GAUGE', slogan: 'Always stops in the gold zone!' },
  ] },
  { star: 'frog', crisis: 'The studio basement is haunted by tiny TV Gremlins stealing Wi-Fi!', botPitches: [
    { name: 'WI-FI FLASHLIGHT ZAPPER', slogan: '5 bars of pure ghost-busting!' },
    { name: 'GREMLIN MOUSETRAP', slogan: 'Baited with free streaming trials!' },
    { name: 'ROUTER FORCEFIELD', slogan: 'Zero lag, zero poltergeists!' },
    { name: 'STATIC VACUUM', slogan: 'Sucks gremlins back into VHS!' },
  ] },
  { star: 'pigeon', crisis: 'Pidge got lost inside the studio air vents carrying Mikan’s lunch!', botPitches: [
    { name: 'VENT GPS BEACON', slogan: 'Turn left at the sushi aroma!' },
    { name: 'HOT-LUNCH JETPACK', slogan: 'Zooms straight through ductwork!' },
    { name: 'CRUMB TRAIL DISPENSER', slogan: 'Never lose your way back!' },
    { name: 'AIR-VENT PERISCOPE', slogan: 'Spot Mikan before she spots you!' },
  ] },
  { star: 'raccoon', crisis: 'Houdini accidentally sawed the studio couch in half and lost the glue!', botPitches: [
    { name: 'MEGA DUCT-TAPE WAND', slogan: 'Fixes furniture with sparkles!' },
    { name: 'MODULAR MAGIC SOFA', slogan: 'Now it’s TWO stylish chairs!' },
    { name: 'INSTANT VELVET STAPLE', slogan: 'Nobody sits on the seam!' },
    { name: 'RABBIT-POWERED BRIDGE', slogan: 'Fluffy cushion support!' },
  ] },
  { star: 'hamster', crisis: 'Nibbles’ cheek pouches are overstuffed with studio SD cards!', botPitches: [
    { name: 'CHEEK-USB DOCK', slogan: 'Direct-upload straight from hamster!' },
    { name: 'SUNFLOWER SEED CLOUD', slogan: 'Infinite snackable storage!' },
    { name: 'DJ FANNY PACK', slogan: 'Saves cheeks for emergency snacks!' },
    { name: 'CHEEK EJECT BUTTON', slogan: 'Pops SD cards cleanly on beat!' },
  ] },
  { star: 'chameleon', crisis: 'Camo can’t stop matching the flashing disco floor during serious interviews!', botPitches: [
    { name: 'MATTE-GRAY SPY SUIT', slogan: 'Zero disco reflection!' },
    { name: 'ANTI-STROBE SHADES', slogan: 'Keeps lizard skin calm!' },
    { name: 'COLOR-LOCK DIAL', slogan: 'Stay classy navy blue on air!' },
    { name: 'MOOD-RING OVERRIDE', slogan: 'Turn neon panic into chic!' },
  ] },
  { star: 'calico', crisis: 'The studio applause sign broke and the live audience forgot when to clap!', botPitches: [
    { name: 'GIANT FOAM CLAPPER', slogan: 'Claps with the power of 400 fans!' },
    { name: 'CHEER-O-TRON MEGAPHONE', slogan: 'Polite nudges at 110 decibels!' },
    { name: 'CONFETTI PROMPT CANNON', slogan: 'Nothing says clap like glitter!' },
    { name: 'AUTO-STANDING OVATION', slogan: 'Spring-loaded studio chairs!' },
  ] },
  { star: 'alpaca', crisis: 'Alfonso’s pepper allergy threatens to blow the studio roof clean off!', botPitches: [
    { name: 'SNEEZE SILENCER CONE', slogan: 'Turns hurricanes into gentle breezes!' },
    { name: 'PEPPER-SEEKING VACUUM', slogan: 'Intercepts spice mid-air!' },
    { name: 'NOSE-CLIP OF STEEL', slogan: 'Guaranteed zero-sneeze broadcasts!' },
    { name: 'ACHOO WIND TURBINE', slogan: 'Powers Channel 88 for a week!' },
  ] },
  { star: 'shiba', crisis: 'Banzai challenged the vending machine to a tug-of-war and is losing!', botPitches: [
    { name: 'SNACK-WINCH 5000', slogan: 'Frees stuck chips with honor!' },
    { name: 'GRIPPY PAW BOOTS', slogan: 'Maximum traction on linoleum!' },
    { name: 'LASER COIL UNJAMMER', slogan: 'Drops two bags, zero tilt!' },
    { name: 'GRANDMA OLGA CALL BUTTON', slogan: 'One tap summons backup muscle!' },
  ] },
];

const HERD_QUESTIONS = [
  { q: 'Best late-night comfort food?', opts: ['Ramen', 'Pizza', 'Tacos', 'Ice Cream'] },
  { q: 'Which superpower would you pick first?', opts: ['Flight', 'Invisibility', 'Teleport', 'Time Freeze'] },
  { q: 'Worst thing to forget on vacation?', opts: ['Phone Charger', 'Toothbrush', 'Underwear', 'Wallet'] },
  { q: 'Best animal sidekick on Channel 88?', opts: ['Alfonso', 'Mochi', 'Banzai', 'Olga'] },
  { q: 'Ideal weekend morning vibe?', opts: ['Sleep till noon', 'Pancakes & coffee', 'Video games', 'Outdoor adventure'] },
  { q: 'Which ice cream flavor wins every time?', opts: ['Chocolate', 'Cookies & Cream', 'Strawberry', 'Mint Chip'] },
  { q: 'Best movie theater snack?', opts: ['Buttered Popcorn', 'Nachos', 'Gummy Bears', 'Chocolate Bites'] },
  { q: 'Scariest household chore?', opts: ['Folding Laundry', 'Doing Dishes', 'Cleaning Bathroom', 'Taking Out Trash'] },
  { q: 'Pick the ultimate arcade game!', opts: ['Claw Machine', 'Air Hockey', 'Racing Sim', 'Skee-Ball'] },
  { q: 'Best season of the entire year?', opts: ['Spring', 'Summer', 'Autumn', 'Winter'] },
  { q: 'What wakes you up fastest?', opts: ['Coffee', 'Loud Music', 'Cold Water', 'Pure Panic'] },
  { q: 'Which pizza topping belongs on EVERY pie?', opts: ['Pepperoni', 'Extra Cheese', 'Mushrooms', 'Sausage'] },
  { q: 'Best road trip seat?', opts: ['Driver', 'DJ Shotgun', 'Window Napper', 'Snack Backseat'] },
  { q: 'Most chaotic pet to own?', opts: ['Raccoon', 'Cockatoo', 'Alpaca', 'Octopus'] },
  { q: 'Best day of the week?', opts: ['Friday', 'Saturday', 'Sunday', 'Payday'] },
  { q: 'Ultimate cartoon sound effect?', opts: ['BONK!', 'BOING!', 'SPLAT!', 'HONK!'] },
];

const SPLIT_DILEMMAS = [
  { q: 'Would you rather ONLY eat sweet food forever OR ONLY eat savory food forever?', left: 'SWEET FOREVER 🍩', right: 'SAVORY FOREVER 🍜' },
  { q: 'Would you rather fight 1 horse-sized duck OR 100 duck-sized horses?', left: '1 GIANT DUCK 🦆', right: '100 TINY HORSES 🐴' },
  { q: 'Would you rather give up music for a year OR give up movies/TV for a year?', left: 'NO MUSIC 🔇', right: 'NO TV/MOVIES 📺' },
  { q: 'Pineapple on pizza: culinary genius OR illegal felony?', left: 'DELICIOUS!! 🍍', right: 'ARREST THEM!! 🚔' },
  { q: 'Is a hot dog technically a sandwich?', left: 'YES, SANDWICH 🌭', right: 'ABSOLUTELY NOT ❌' },
  { q: 'Would you rather have permanent clown shoes OR permanent oven mitts?', left: 'CLOWN SHOES 🤡', right: 'OVEN MITTS 🧤' },
  { q: 'Would you rather travel 100 years into the past OR 100 years into the future?', left: '100 YRS PAST ⏳', right: '100 YRS FUTURE 🚀' },
  { q: 'Toilet paper roll: hangs OVER the top OR UNDER the bottom?', left: 'OVER TOP 🧻', right: 'UNDER BOTTOM 🔄' },
  { q: 'Would you rather live in a treehouse mansion OR an underwater glass dome?', left: 'TREEHOUSE 🌳', right: 'UNDERWATER 🐠' },
  { q: 'Would you rather speak every human language OR talk to all animals?', left: 'ALL LANGUAGES 🗣️', right: 'TALK TO ANIMALS 🐾' },
  { q: 'Cereal first, then milk — OR chaotic milk first, then cereal?', left: 'CEREAL FIRST 🥣', right: 'MILK FIRST 🥛' },
  { q: 'Would you rather have free flights forever OR free restaurant food forever?', left: 'FREE FLIGHTS ✈️', right: 'FREE FOOD 🍔' },
  { q: 'Would you rather only whisper forever OR only shout forever?', left: 'WHISPER ONLY 🤫', right: 'SHOUT ONLY 📢' },
  { q: 'Best way to eat cookies: crunchy crisp OR gooey soft?', left: 'CRUNCHY CRISP 🍪', right: 'GOOEY SOFT 🫠' },
  { q: 'Would you rather never wait in traffic again OR never wait in any line again?', left: 'ZERO TRAFFIC 🚗', right: 'ZERO LINES 🎢' },
  { q: 'Would you rather be famous as a meme OR rich in total secrecy?', left: 'FAMOUS MEME 📸', right: 'SECRETLY RICH 💰' },
  { q: 'Shower preference: wake-up morning shower OR cozy bedtime shower?', left: 'MORNING SHOWER ☀️', right: 'NIGHT SHOWER 🌙' },
  { q: 'Would you rather sneeze confetti OR burp soap bubbles?', left: 'CONFETTI SNEEZE 🎉', right: 'BUBBLE BURPS 🫧' },
  { q: 'Do you bite straight into string cheese OR peel it strip by strip?', left: 'PEEL STRIPS 🧀', right: 'CHAOTIC BITE 😬' },
  { q: 'Would you rather have a rewind-10-seconds button OR a pause-time button?', left: 'REWIND 10s ⏪', right: 'PAUSE TIME ⏸️' },
  { q: 'Vacation style: tropical beach hammock OR snowy mountain cabin?', left: 'BEACH HAMMOCK 🏖️', right: 'SNOW CABIN 🏔️' },
  { q: 'Would you rather always feel slightly too warm OR slightly too chilly?', left: 'TOO WARM 🔥', right: 'TOO CHILLY ❄️' },
  { q: 'Are there more WHEELS or more DOORS in the entire world?', left: 'MORE WHEELS 🛞', right: 'MORE DOORS 🚪' },
  { q: 'Would you rather host a chaotic late-night TV show OR star in an action movie?', left: 'TV HOST 🎙️', right: 'ACTION STAR 💥' },
  { q: 'Cats OR Dogs—pick one side and start a couch debate!', left: 'TEAM CATS 🐱', right: 'TEAM DOGS 🐶' },
  { q: 'Would you rather have unlimited Wi-Fi anywhere OR never need sleep again?', left: 'INFINITE WI-FI 📶', right: 'NO SLEEP NEEDED ⚡' },
];

const BONK_ATTACK_DECKS = [
  { theme: 'MATCH THE ANIMAL TO ITS CHANNEL 88 CAST STAR!', matches: [
    ['ALPACA', 'ALFONSO'], ['CAPYBARA', 'MOCHI'], ['SHIBA INU', 'BANZAI'], ['TREE FROG', 'CROAK'],
    ['COCKATOO', 'KOKO'], ['GRIZZLY BEAR', 'OLGA'], ['RACCOON', 'HOUDINI'], ['HAMSTER', 'NIBBLES'],
  ], decoys: [
    ['ALPACA', 'MOCHI'], ['CAPYBARA', 'OLGA'], ['SHIBA INU', 'CROAK'], ['OCTOPUS', 'KOKO'],
    ['PIGEON', 'BANZAI'], ['CALICO CAT', 'HOUDINI'], ['CHAMELEON', 'NIBBLES'], ['BEAR', 'ALFONSO'],
  ] },
  { theme: 'MATCH THE COUNTRY TO ITS CAPITAL CITY!', matches: [
    ['JAPAN', 'TOKYO'], ['FRANCE', 'PARIS'], ['ITALY', 'ROME'], ['EGYPT', 'CAIRO'],
    ['SPAIN', 'MADRID'], ['GREECE', 'ATHENS'], ['PERU', 'LIMA'], ['SOUTH KOREA', 'SEOUL'],
  ], decoys: [
    ['JAPAN', 'KYOTO'], ['AUSTRALIA', 'SYDNEY'], ['BRAZIL', 'RIO'], ['CANADA', 'TORONTO'],
    ['ITALY', 'VENICE'], ['SPAIN', 'BARCELONA'], ['GERMANY', 'MUNICH'], ['USA', 'NEW YORK'],
  ] },
  { theme: 'MATCH THE SUPERHERO TO THEIR SECRET IDENTITY!', matches: [
    ['BATMAN', 'BRUCE WAYNE'], ['SPIDER-MAN', 'PETER PARKER'], ['SUPERMAN', 'CLARK KENT'], ['IRON MAN', 'TONY STARK'],
    ['WONDER WOMAN', 'DIANA PRINCE'], ['BLACK PANTHER', 'T’CHALLA'], ['HULK', 'BRUCE BANNER'], ['FLASH', 'BARRY ALLEN'],
  ], decoys: [
    ['BATMAN', 'TONY STARK'], ['SPIDER-MAN', 'CLARK KENT'], ['IRON MAN', 'BRUCE WAYNE'], ['THOR', 'STEVE ROGERS'],
    ['SUPERMAN', 'PETER PARKER'], ['HULK', 'BARRY ALLEN'], ['AQUAMAN', 'DIANA PRINCE'], ['FLASH', 'BRUCE BANNER'],
  ] },
  { theme: 'MATCH THE FOOD TO ITS COUNTRY OF ORIGIN!', matches: [
    ['SUSHI', 'JAPAN'], ['PIZZA', 'ITALY'], ['TACOS', 'MEXICO'], ['CROISSANT', 'AUSTRIA/FRANCE'],
    ['KIMCHI', 'KOREA'], ['POUTINE', 'CANADA'], ['PAELLA', 'SPAIN'], ['PAD THAI', 'THAILAND'],
  ], decoys: [
    ['SUSHI', 'BRAZIL'], ['TACOS', 'SWEDEN'], ['KIMCHI', 'ITALY'], ['POUTINE', 'EGYPT'],
    ['PIZZA', 'NORWAY'], ['PAELLA', 'JAPAN'], ['PAD THAI', 'PERU'], ['CURRY', 'ICELAND'],
  ] },
  { theme: 'MATCH THE CLASSIC VIDEO GAME TO ITS HERO!', matches: [
    ['ZELDA', 'LINK'], ['METROID', 'SAMUS'], ['SONIC', 'TAILS'], ['HALO', 'MASTER CHIEF'],
    ['TOMB RAIDER', 'LARA CROFT'], ['GOD OF WAR', 'KRATOS'], ['POKÉMON', 'PIKACHU'], ['DONKEY KONG', 'DIDDY KONG'],
  ], decoys: [
    ['ZELDA', 'MARIO'], ['METROID', 'KIRBY'], ['HALO', 'SONIC'], ['POKÉMON', 'KRATOS'],
    ['TOMB RAIDER', 'SAMUS'], ['GOD OF WAR', 'LINK'], ['PAC-MAN', 'PIKACHU'], ['SONIC', 'BOWSER'],
  ] },
  { theme: 'MATCH THE PLANET TO ITS FAMOUS TRAIT!', matches: [
    ['SATURN', 'GIANT RINGS'], ['MARS', 'RED PLANET'], ['JUPITER', 'GREAT RED SPOT'], ['MERCURY', 'CLOSEST TO SUN'],
    ['NEPTUNE', 'WINDIEST BLUE'], ['VENUS', 'HOTTEST PLANET'], ['EARTH', 'OUR HOME'], ['URANUS', 'TILTED SIDEWAYS'],
  ], decoys: [
    ['MARS', 'GIANT RINGS'], ['MERCURY', 'COLDEST ICE'], ['JUPITER', 'SMALLEST ROCK'], ['VENUS', 'ONLY WITH LIFE'],
    ['NEPTUNE', 'CLOSEST TO SUN'], ['SATURN', 'RED DESERT'], ['EARTH', 'GAS GIANT'], ['URANUS', 'HOTTEST PLANET'],
  ] },
  { theme: 'MATCH THE MUSICAL INSTRUMENT TO ITS FAMILY!', matches: [
    ['TRUMPET', 'BRASS'], ['VIOLIN', 'STRINGS'], ['FLUTE', 'WOODWIND'], ['TIMPANI', 'PERCUSSION'],
    ['CELLO', 'STRINGS'], ['TUBA', 'BRASS'], ['CLARINET', 'WOODWIND'], ['MARIMBA', 'PERCUSSION'],
  ], decoys: [
    ['TRUMPET', 'STRINGS'], ['VIOLIN', 'BRASS'], ['FLUTE', 'PERCUSSION'], ['TUBA', 'WOODWIND'],
    ['CELLO', 'PERCUSSION'], ['CLARINET', 'BRASS'], ['DRUMS', 'STRINGS'], ['SAXOPHONE', 'STRINGS'],
  ] },
  { theme: 'MATCH THE ELEMENT SYMBOL TO THE REAL ELEMENT!', matches: [
    ['Au', 'GOLD'], ['Fe', 'IRON'], ['O', 'OXYGEN'], ['Na', 'SODIUM'],
    ['Ag', 'SILVER'], ['He', 'HELIUM'], ['C', 'CARBON'], ['K', 'POTASSIUM'],
  ], decoys: [
    ['Au', 'SILVER'], ['Fe', 'FLUORINE'], ['Na', 'NITROGEN'], ['Ag', 'ARGON'],
    ['K', 'KRYPTON'], ['He', 'HYDROGEN'], ['C', 'COPPER'], ['Pb', 'PEANUT BUTTER'],
  ] },
  { theme: 'MATCH THE FAMOUS DUO THAT BELONGS TOGETHER!', matches: [
    ['PEANUT BUTTER', 'JELLY'], ['TOM', 'JERRY'], ['MACARONI', 'CHEESE'], ['BATMAN', 'ROBIN'],
    ['SALT', 'PEPPER'], ['SHERLOCK', 'WATSON'], ['MARIO', 'LUIGI'], ['SHREK', 'DONKEY'],
  ], decoys: [
    ['PEANUT BUTTER', 'KETCHUP'], ['TOM', 'LUIGI'], ['BATMAN', 'DONKEY'], ['SHERLOCK', 'JERRY'],
    ['MARIO', 'ROBIN'], ['SALT', 'JELLY'], ['SHREK', 'WATSON'], ['MACARONI', 'PEPPER'],
  ] },
  { theme: 'MATCH THE SPORT TO ITS EQUIPMENT!', matches: [
    ['TENNIS', 'RACKET'], ['BASEBALL', 'BAT'], ['HOCKEY', 'PUCK'], ['BADMINTON', 'SHUTTLECOCK'],
    ['GOLF', 'PUTTER'], ['BOWLING', 'PINS'], ['ARCHERY', 'QUIVER'], ['CURLING', 'BROOM'],
  ], decoys: [
    ['TENNIS', 'PUCK'], ['HOCKEY', 'SHUTTLECOCK'], ['GOLF', 'PINS'], ['BOWLING', 'RACKET'],
    ['BASEBALL', 'BROOM'], ['ARCHERY', 'PUTTER'], ['SOCCER', 'BAT'], ['CURLING', 'QUIVER'],
  ] },
  { theme: 'MATCH THE BABY ANIMAL TO ITS GROWN-UP!', matches: [
    ['JOEY', 'KANGAROO'], ['TADPOLE', 'FROG'], ['FOAL', 'HORSE'], ['CYGNET', 'SWAN'],
    ['CALF', 'WHALE'], ['PUP', 'SEAL'], ['KITTEN', 'CAT'], ['CUB', 'BEAR'],
  ], decoys: [
    ['JOEY', 'FROG'], ['TADPOLE', 'HORSE'], ['CYGNET', 'BEAR'], ['FOAL', 'SEAL'],
    ['CALF', 'FROG'], ['PUP', 'SWAN'], ['CUB', 'KANGAROO'], ['KITTEN', 'WHALE'],
  ] },
  { theme: 'MATCH THE FAMOUS INVENTOR TO THEIR INVENTION!', matches: [
    ['WRIGHT BROS', 'AIRPLANE'], ['BELL', 'TELEPHONE'], ['GUTENBERG', 'PRINTING PRESS'], ['EDISON', 'PHONOGRAPH'],
    ['BERNERS-LEE', 'WORLD WIDE WEB'], ['MARCONI', 'RADIO'], ['TESLA', 'AC MOTOR'], ['DA VINCI', 'SKETCHED HELICOPTER'],
  ], decoys: [
    ['WRIGHT BROS', 'TELEPHONE'], ['BELL', 'AIRPLANE'], ['GUTENBERG', 'RADIO'], ['EDISON', 'WORLD WIDE WEB'],
    ['TESLA', 'PRINTING PRESS'], ['MARCONI', 'AIRPLANE'], ['NEWTON', 'TELEVISION'], ['EINSTEIN', 'TOASTER'],
  ] },
  { theme: 'MATCH THE MOVIE TO ITS ICONIC QUOTE!', matches: [
    ['STAR WARS', 'I AM YOUR FATHER'], ['TOY STORY', 'TO INFINITY AND BEYOND'], ['JAWS', 'NEED A BIGGER BOAT'], ['WIZARD OF OZ', 'NO PLACE LIKE HOME'],
    ['LION KING', 'HAKUNA MATATA'], ['TERMINATOR', 'I’LL BE BACK'], ['FINDING NEMO', 'JUST KEEP SWIMMING'], ['FROZEN', 'LET IT GO'],
  ], decoys: [
    ['STAR WARS', 'HAKUNA MATATA'], ['TOY STORY', 'NEED A BIGGER BOAT'], ['JAWS', 'LET IT GO'], ['FROZEN', 'I’LL BE BACK'],
    ['LION KING', 'JUST KEEP SWIMMING'], ['TERMINATOR', 'NO PLACE LIKE HOME'], ['FINDING NEMO', 'I AM YOUR FATHER'], ['SHREK', 'TO INFINITY'],
  ] },
  { theme: 'MATCH THE ANIMAL TO ITS COLLECTIVE GROUP NAME!', matches: [
    ['CROWS', 'MURDER'], ['LIONS', 'PRIDE'], ['FLAMINGOS', 'FLAMBOYANCE'], ['WOLVES', 'PACK'],
    ['OWLS', 'PARLIAMENT'], ['BEES', 'SWARM'], ['WHALES', 'POD'], ['FISH', 'SCHOOL'],
  ], decoys: [
    ['CROWS', 'PRIDE'], ['LIONS', 'SCHOOL'], ['FLAMINGOS', 'PACK'], ['OWLS', 'POD'],
    ['WOLVES', 'SWARM'], ['BEES', 'PARLIAMENT'], ['WHALES', 'MURDER'], ['FISH', 'FLAMBOYANCE'],
  ] },
  { theme: 'MATCH THE COLOR MIX TO ITS RESULT!', matches: [
    ['RED + YELLOW', 'ORANGE'], ['BLUE + YELLOW', 'GREEN'], ['RED + BLUE', 'PURPLE'], ['RED + WHITE', 'PINK'],
    ['BLACK + WHITE', 'GRAY'], ['BLUE + GREEN', 'TEAL'], ['RED + GREEN (LIGHT)', 'YELLOW'], ['ALL LIGHT COLORS', 'WHITE'],
  ], decoys: [
    ['RED + YELLOW', 'PURPLE'], ['BLUE + YELLOW', 'ORANGE'], ['RED + BLUE', 'GREEN'], ['RED + WHITE', 'GRAY'],
    ['BLACK + WHITE', 'PINK'], ['YELLOW + PURPLE', 'CYAN'], ['BLUE + WHITE', 'BROWN'], ['GREEN + RED (PAINT)', 'NEON BLUE'],
  ] },
  { theme: 'MATCH THE PHOBIA TO WHAT IT FEARS!', matches: [
    ['ARACHNO', 'SPIDERS'], ['CLAUSTRO', 'TIGHT SPACES'], ['ACRO', 'HEIGHTS'], ['HYDRO', 'WATER'],
    ['NYCTO', 'DARKNESS'], ['COULRO', 'CLOWNS'], ['CYNOPHOBIA', 'DOGS'], ['AERO', 'FLYING'],
  ], decoys: [
    ['ARACHNO', 'HEIGHTS'], ['CLAUSTRO', 'WATER'], ['ACRO', 'CLOWNS'], ['HYDRO', 'SPIDERS'],
    ['NYCTO', 'FLYING'], ['COULRO', 'DARKNESS'], ['AERO', 'DOGS'], ['OPHIO', 'TIGHT SPACES'],
  ] },
  { theme: 'MATCH THE SHAPE TO ITS NUMBER OF SIDES!', matches: [
    ['TRIANGLE', '3 SIDES'], ['PENTAGON', '5 SIDES'], ['HEXAGON', '6 SIDES'], ['OCTAGON', '8 SIDES'],
    ['DECAGON', '10 SIDES'], ['HEPTAGON', '7 SIDES'], ['NONAGON', '9 SIDES'], ['DODECAGON', '12 SIDES'],
  ], decoys: [
    ['PENTAGON', '6 SIDES'], ['HEXAGON', '8 SIDES'], ['OCTAGON', '10 SIDES'], ['DECAGON', '12 SIDES'],
    ['TRIANGLE', '4 SIDES'], ['NONAGON', '7 SIDES'], ['HEPTAGON', '9 SIDES'], ['SQUARE', '5 SIDES'],
  ] },
  { theme: 'MATCH THE WORLD LANDMARK TO ITS COUNTRY!', matches: [
    ['EIFFEL TOWER', 'FRANCE'], ['COLOSSEUM', 'ITALY'], ['TAJ MAHAL', 'INDIA'], ['MOUNT FUJI', 'JAPAN'],
    ['GREAT WALL', 'CHINA'], ['BIG BEN', 'UK'], ['PETRA', 'JORDAN'], ['SYDNEY OPERA', 'AUSTRALIA'],
  ], decoys: [
    ['EIFFEL TOWER', 'ITALY'], ['TAJ MAHAL', 'EGYPT'], ['MOUNT FUJI', 'KOREA'], ['COLOSSEUM', 'GREECE'],
    ['BIG BEN', 'FRANCE'], ['GREAT WALL', 'JAPAN'], ['PETRA', 'PERU'], ['SYDNEY OPERA', 'CANADA'],
  ] },
  { theme: 'MATCH THE MYTHICAL CREATURE TO ITS TRAIT!', matches: [
    ['PHOENIX', 'RISES FROM ASHES'], ['MEDUSA', 'SNAKE HAIR'], ['PEGASUS', 'WINGED HORSE'], ['MINOTAUR', 'LABYRINTH BULL'],
    ['KRAKEN', 'GIANT SEA MONSTER'], ['CENTAUR', 'HALF HORSE'], ['CERBERUS', 'THREE-HEADED DOG'], ['UNICORN', 'SINGLE HORN'],
  ], decoys: [
    ['PHOENIX', 'SNAKE HAIR'], ['MEDUSA', 'WINGED HORSE'], ['PEGASUS', 'THREE HEADS'], ['KRAKEN', 'RISES FROM ASHES'],
    ['MINOTAUR', 'SINGLE HORN'], ['CENTAUR', 'SEA MONSTER'], ['CERBERUS', 'HALF FISH'], ['UNICORN', 'LABYRINTH BULL'],
  ] },
  { theme: 'MATCH THE BONK TV MICRO-GAME TO ITS PROMPT!', matches: [
    ['ALPACA TRIM', 'SHAVE IT!'], ['RUNAWAY SUSHI', 'SLAP IT!'], ['BURRITO DEFUSE', 'STOP AT 01!'], ['BENTO MEMORY', 'COPY ORDER!'],
    ['TURBO CART', 'DODGE!'], ['HAT TRICK', 'FIND BUNNY!'], ['NOODLE TUG', 'SLURP WAR!'], ['PLUSHIE CRANE', 'AIM & DROP!'],
  ], decoys: [
    ['ALPACA TRIM', 'SLURP WAR!'], ['RUNAWAY SUSHI', 'SHAVE IT!'], ['BURRITO DEFUSE', 'FIND BUNNY!'], ['BENTO MEMORY', 'DODGE!'],
    ['TURBO CART', 'COPY ORDER!'], ['HAT TRICK', 'STOP AT 01!'], ['NOODLE TUG', 'AIM & DROP!'], ['PLUSHIE CRANE', 'SLAP IT!'],
  ] },
];

const AUCTION_CRATES = [
  { hint: 'Smells faintly of sushi and ocean trivia…', title: 'CHEF TAKO’S SEAFOOD CRATE', q: 'Which ocean is the deepest and largest on Earth?', opts: ['Atlantic', 'Pacific', 'Indian', 'Arctic'], ans: 1, reward: 450 },
  { hint: 'Vibrating at 180 BPM inside!', title: 'NIBBLES’ GOLDEN VINYL CRATE', q: 'How many beats are in a standard measure of 4/4 pop music?', opts: ['2', '3', '4', '6'], ans: 2, reward: 400 },
  { hint: 'Covered in neon glitter and diva fingerprints…', title: 'KOKO’S VIP BACKSTAGE CRATE', q: 'Which pop icon released the mega-hit album "Thriller"?', opts: ['Prince', 'Michael Jackson', 'Madonna', 'Elton John'], ans: 1, reward: 420 },
  { hint: 'Warm, crunchy, and guarded by a bear!', title: 'OLGA’S GOLDEN COOKIE VAULT', q: 'What ingredient makes bread dough rise by producing carbon dioxide?', opts: ['Yeast', 'Salt', 'Butter', 'Vanilla'], ans: 0, reward: 400 },
  { hint: 'Ticking suspiciously like a game show clock…', title: 'ALFONSO’S BREAKING NEWS CRATE', q: 'How many degrees are in a full circle?', opts: ['180°', '270°', '360°', '420°'], ans: 2, reward: 380 },
  { hint: 'Warning: may contain invisible lizards!', title: 'CAMO’S TOP-SECRET CRATE', q: 'Which primary colors of LIGHT mix on a TV screen (RGB)?', opts: ['Red, Yellow, Blue', 'Red, Green, Blue', 'Cyan, Magenta, Yellow', 'Orange, Mint, Plum'], ans: 1, reward: 450 },
  { hint: 'Covered in skateboard stickers!', title: 'BANZAI’S MEGA-RAMP CRATE', q: 'What force pulls a falling skateboard back toward Earth?', opts: ['Magnetism', 'Gravity', 'Friction', 'Static'], ans: 1, reward: 380 },
  { hint: 'Smells like calming yuzu steam…', title: 'MOCHI’S ZEN ONSEN CRATE', q: 'What is the capital city of Japan?', opts: ['Osaka', 'Kyoto', 'Tokyo', 'Sapporo'], ans: 2, reward: 400 },
  { hint: 'Rabbits keep peeking out the lid!', title: 'HOUDINI’S MYSTERY BOX', q: 'How many cards are in a standard playing deck (excluding Jokers)?', opts: ['48', '50', '52', '54'], ans: 2, reward: 420 },
  { hint: 'Marked "CONFIDENTIAL CLUE #88"', title: 'DETECTIVE CROAK’S EVIDENCE CRATE', q: 'What geometric shape has exactly 8 sides (like a stop sign)?', opts: ['Hexagon', 'Heptagon', 'Octagon', 'Nonagon'], ans: 2, reward: 400 },
  { hint: 'Buzzing with six shots of espresso!', title: 'PIDGE’S AIRMAIL CRATE', q: 'Which continent has the most countries?', opts: ['Asia', 'Europe', 'Africa', 'South America'], ans: 2, reward: 480 },
  { hint: 'Stamped with Mikan’s golden clapperboard!', title: 'DIRECTOR MIKAN’S RATING VAULT', q: 'What prestigious annual awards honor achievements in television?', opts: ['Oscars', 'Grammys', 'Emmys', 'Tonys'], ans: 2, reward: 450 },
  { hint: 'Freezing cold—handle with mittens!', title: 'ARCTIC STUDIO CRATE', q: 'At what temperature Fahrenheit does fresh water freeze?', opts: ['0°F', '24°F', '32°F', '40°F'], ans: 2, reward: 420 },
  { hint: 'Glows bright yellow in the dark!', title: 'HIGH-VOLTAGE CRATE', q: 'What unit is used to measure electrical resistance?', opts: ['Volt', 'Watt', 'Ohm', 'Amp'], ans: 2, reward: 500 },
  { hint: 'Rattles like ancient dinosaur fossils!', title: 'MUSEUM VAULT CRATE', q: 'Which dinosaur name literally means "three-horned face"?', opts: ['Stegosaurus', 'Triceratops', 'Velociraptor', 'Brachiosaurus'], ans: 1, reward: 420 },
  { hint: 'Smells like buttered movie popcorn!', title: 'MIDNIGHT CINEMA CRATE', q: 'Who directed both "Jurassic Park" and "E.T."?', opts: ['George Lucas', 'Steven Spielberg', 'James Cameron', 'Christopher Nolan'], ans: 1, reward: 440 },
  { hint: 'Emits mysterious space radio signals…', title: 'CHANNEL 88 SATELLITE CRATE', q: 'Which planet is famous for its Giant Red Spot storm?', opts: ['Saturn', 'Jupiter', 'Mars', 'Neptune'], ans: 1, reward: 420 },
  { hint: 'Handle with care: pure comedic gold!', title: 'THE GOLDEN BONK CRATE', q: 'How many minutes are in 3 and a half hours?', opts: ['180', '195', '210', '225'], ans: 2, reward: 460 },
];

module.exports = {
  FAKE_NEWS_PROMPTS,
  CAPTION_CHAOS_PANELS,
  CHAMELEON_PROMPTS,
  YDK_BONK_QUESTIONS,
  DIS_OR_DAT_PAIRS,
  GIBBERISH_PUZZLES,
  PITCH_TANK_CRISES,
  HERD_QUESTIONS,
  SPLIT_DILEMMAS,
  BONK_ATTACK_DECKS,
  AUCTION_CRATES,
};
