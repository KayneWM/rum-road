/* ==========================================================================
   RUM ROAD: PROLOGUE AT DIVIDE JUNCTION
   All story content lives here. game.js is the engine and should not need
   editing to add scenes.

   HOW THE EVENING WORKS
   - The player has CONFIG.visitsBeforeNight stops. Going to a location from
     Main Street (the hub) spends one.
   - Each location has a "home" node. The home node's choices marked sub:true
     are its actions. The player gets CONFIG.maxSub of them per stop. After
     that they may leave, or spend another stop to stay for maxSub more.
   - Choices marked free:true (shopping) never count against the limit.
   - Every action has an id and once:true, so it vanishes once taken.
   - Follow-up scenes inside an action (pay Magee, study Kolb, etc.) are part
     of that action and do not count again.
   - An action that needs a clue, item or flag simply does not appear until
     the player has it. That is how one location pays off another.

   NODE FIELDS
     location   small header label
     title      big heading
     text       array of paragraphs (or function(state) returning an array).
                Prefix a paragraph with ">" for read-aloud (italic block)
                or "!" for a typed note. Use _words_ for italics and
                **words** for emphasis.
     home       id of the location this node is the home page of
     hub        true on Main Street (clears "where the player is")
     effects    run when the node is entered (see EFFECTS)
     sanCheck   { pass: 0, fail: '1d2', note: '...' } rolled vs current SAN
     redirect   function(state) -> node id, to bounce the player elsewhere
     time       overrides the clock label
     end        true = show end-of-prologue summary
     choices    array (or function(state) returning an array) of:
       { label, goto, cost (cents), requires, once, id, effects, check, tag,
         sub, free }

   REQUIRES  { clue:'id' | item:'id' | flag:'id' | notFlag:'id' |
               notClue:'id' | visited:'loc' | notVisited:'loc' | cash:cents }
               (several keys in one object must all be true)
   EFFECTS   { san:-1 } { cash:-50 } { clue:'id' } { item:'id' }
             { dropItem:'id' } { flag:'id' } { note:'text' }
             { arrive:'loc' } { stay:true }   (used by the engine and the hub)
   CHECK     { skill:'Spot Hidden', hard:true, pass:'nodeId', fail:'nodeId' }
   ========================================================================== */

const CONFIG = { startSan: 65, maxSan: 65, startCash: 1500, visitsBeforeNight: 3, maxSub: 2 };

const SKILLS = {
  'Spot Hidden': 55, 'Listen': 50, 'Psychology': 45, 'Persuade': 45,
  'Stealth': 40, 'Luck': 50
};

/* Locations listed on Main Street. A location only appears while it still
   has at least one action the player could take. */
const LOCS = [
  { home: 'depot',  label: 'The depot and telegraph office' },
  { home: 'dh',     label: 'The Divide House, where the piano is playing' },
  { home: 'store',  label: 'The general store and post counter' },
  { home: 'bunk',   label: 'The section house, bunkhouse and stockyard' },
  { home: 'livery', label: 'The livery barn' },
  { home: 'hotel',  label: 'The Railhead Hotel' },
  { home: 'lockup', label: 'The lock-up, where the deputy keeps her office' },
  { home: 'edge',   label: 'The north edge of town, by the water tower' }
];

const CLUES = {
  /* ---- Depot */
  kolb_knew:   { t: 'Kolb knew me before I spoke', w: 'Depot',
                 d: 'The telegraph agent, Ezra Kolb, greeted me as one of "Mr. Pryce\'s people" before I gave a name or a reason. He never asked for either.' },
  kolb_wire:   { t: 'A crumpled wire in Kolb\'s wastebasket', w: 'Depot',
                 d: 'Pencilled on a yellow form: CLAY STEERS FOUR ELEVEN W FAIR. Not the railroad\'s language.' },
  cahill:      { t: 'Bryce "The Ghost-Slinger" Cahill', w: 'Depot',
                 d: 'Texas gunman, about 40, tall, pale-eyed, soft-spoken, left-handed, gray duster. The Great Northern pays $1,000 for him, dead or alive.' },
  crew_freight:{ t: 'Six parcels waiting for the chalet crew', w: 'Depot',
                 d: 'Held in the express office, none collected: J. Kral\'s transit and level, A. Pell\'s chisels, W. Pardee\'s parcel from Amarillo, E. Sorensen\'s boots, D. Kittredge\'s overcoat and L. Brannigan\'s fiddle. A man who orders boots by mail does not walk away from them.' },
  milk_cans:   { t: 'Sealed milk cans for a dairy with no cows', w: 'Depot',
                 d: 'The express room holds milk cans wired shut and chalked HIGH LINE DAIRY, BROWNING. Nothing in them sloshes like milk.' },
  /* ---- Divide House */
  strangers:   { t: 'Two men hunting a grey rider', w: 'Divide House',
                 d: 'Red Magee says two road-worn strangers asked in the tavern about a Texan on a pale horse, and whether "the Road" was still running south of here.' },
  maggie_road: { t: 'Maggie Doyle knows what the Road is', w: 'Divide House',
                 d: 'When I said "Road rye," Maggie went still, then smiled too quickly. She kept her hands busy and told me to drink my coffee.' },
  stampede:    { t: 'The herd bolted from a light', w: 'Divide House',
                 d: 'A drover says the herd stampeded three nights back, at Birch Creek, from a single low, pale light drifting north against the wind.' },
  /* ---- General store */
  kral_order:  { t: 'An uncollected order for J. Kral', w: 'General Store',
                 d: 'A crate of supplies has sat behind the counter for weeks, marked for "J. Kral, foreman, chalet crew." The crew never came through town to collect it, and letters are held for five more men: Pell, Pardee, Sorensen, Kittredge and Brannigan.' },
  clay_wed:    { t: 'The freighters\' day names: Clay is Wednesday', w: 'General Store',
                 d: 'Teamsters use Abe, Bess, Clay, Dora, Eli, Fay and Gus for Monday through Sunday on their tally slips. Clay is Wednesday: today.' },
  old_light:   { t: 'Old Hobe has seen the light too', w: 'General Store',
                 d: 'An old-timer has seen a low pale light twice this month, going north toward the mountains, always alone. He says never to follow it.' },
  crate_slip:  { t: 'Kral\'s crate is untouched and the crew is a week late', w: 'General Store',
                 d: 'The packing slip inside J. Kral\'s crate reads "HOLD. Crew returning by Sept. 1. Winter supply to follow." The powder tin is still sealed. The crew is a week overdue.' },
  /* ---- Bunkhouse and stockyard */
  roadrye:     { t: '"Road rye"', w: 'Bunkhouse',
                 d: 'The bunkhouse crew\'s bootleg whiskey has a name: Road rye. It comes from something the town calls "the Road."' },
  hushed:      { t: 'A hand hushed mid-word', w: 'Bunkhouse',
                 d: 'A section hand began a sentence about "the Road," and his friend silenced him with an elbow. Nobody would say more.' },
  slate:       { t: 'The slate by the bunkhouse door', w: 'Bunkhouse',
                 d: '"Beef 9, Hogs 11" in chalk, rewritten each evening. The section hands read it before they speak to anyone.' },
  cattle_north:{ t: 'The cattle all face north', w: 'Stockyard',
                 d: 'Six hundred head penned for the night, and every one of them stands with its head turned north, toward the mountains, silent.' },
  ferrari_road:{ t: '"Is the Road open?"', w: 'Bunkhouse',
                 d: 'The section foreman, Dominic Ferrari, asked this of two men off a handcar. They nodded. Nobody in earshot reacted at all.' },
  tin_slip:    { t: 'A slip in a tobacco tin', w: 'Bunkhouse',
                 d: 'One of the handcar men passed Ferrari a tin. Inside: "Dora, 2 str, 9, Gull. Fair."' },
  /* ---- Livery */
  bay_gelding: { t: 'Kral\u2019s bay came back alone', w: 'Livery',
                 d: 'A tall bay branded J-K, the chalet foreman\u2019s horse, walked in from the north four days ago, saddled, riderless and frosted, with a cut length of rope still tied to the saddle horn.' },
  horses_kolb: { t: 'The horses shy from Ezra Kolb', w: 'Livery',
                 d: 'The hostler says every horse backs into its stall when the telegraph agent walks past, worst on the mornings after a heavy crate has gone through his express room. Something comes off those crates onto him.' },
  strangers_gone:{ t: 'The two strangers left their horses and went southeast', w: 'Livery',
                 d: 'The men hunting the grey rider paid a week\u2019s board in advance, then went out the back one night on foot, with packs and rifles, southeast along the tracks. Their horses are still in the stalls.' },
  livery_frost:{ t: 'Frost inside the barred north door', w: 'Livery',
                 d: 'A crust of white rime lines the sill of the livery\'s north doors, on the inside, where no wind reaches. A candle flame leaned away from the door and went out.' },
  maggie_pail: { t: 'Maggie\u2019s pail is marked RR', w: 'Livery',
                 d: 'From the hayloft I watched Maggie carry a covered pail to the section house and come back with an empty one. The lid had a small RR chalked on it.' },
  /* ---- Railhead Hotel */
  register_kral:{ t: 'J. Kral\'s rooms are still held', w: 'Railhead Hotel',
                 d: 'The register shows six men of the chalet crew signed in during June: J. Kral, A. Pell, W. Pardee, E. Sorensen, D. Kittredge and L. Brannigan. "Back by Sept. 1. Hold rooms." In red pencil beside it: "Held. Unclaimed."' },
  kral_coats:  { t: 'The crew left their winter coats behind', w: 'Railhead Hotel',
                 d: 'Greta Lindqvist keeps the chalet crew\'s six winter coats in her storeroom, each with a name pinned in the collar. They meant to be home before the snow and left them to collect on the way down.' },
  kolb_newcomer:{ t: 'Kolb came in late July and signs himself "K."', w: 'Railhead Hotel',
                 d: 'Mrs. Lindqvist says Ezra Kolb came in on a freight with no luggage and has never eaten in town. He signs for his own freight with a single letter: K.' },
  stage_short: { t: 'The Barr pay house has shut its doors', w: 'Railhead Hotel',
                 d: 'Two drummers say the railway\u2019s pay house in Barr closed on the third and its clerk went home to Spokane, leaving the ledger with a storekeeper there.' },
  /* ---- Lock-up */
  burkett_cahill:{ t: 'A pale-eyed man rode north from Barr', w: 'Lock-up',
                 d: 'Deputy Burkett says a man fitting the poster bought tobacco in Barr in early August, paid in silver, and rode north.' },
  road_north:  { t: 'The Road leaves by the siding, and not all come back', w: 'Lock-up',
                 d: 'A prisoner, loosened by Road rye, says the Road is a night route: by handcar from the southeast siding, over the water, and north across the line. The pay is good. Some who go do not come back, and nobody goes looking.' },
  fines_paid:  { t: 'Every whiskey arrest is paid off by dawn', w: 'Lock-up',
                 d: 'The deputy\'s ledger shows page after page of liquor arrests, each marked "Fine paid. Released 6 a.m.," each paid in cash by the same hand: M. Doyle.' },
  /* ---- North edge */
  silent_pines:{ t: 'Not a sound from the pines', w: 'North Edge',
                 d: 'Past the last building, the wind tears at the town but the trees do not stir. No owls, no insects, no night birds.' },
  ice_groan:   { t: 'A sound like a rifle on a frozen lake', w: 'North Edge',
                 d: 'From far up the dark slope came a crack like a rifle shot on a frozen lake, twice. There is no lake there, and it is September.' },
  pale_path:   { t: 'An unlit handcar running southeast', w: 'Water Tower',
                 d: 'From the top of the tower I watched a handcar leave the siding southeast of town and pump away down the line with no lantern.' },
  prints_north:{ t: 'Frost-rimmed prints that start in mid-pasture', w: 'North Edge',
                 d: 'My torch found boot prints rimmed in white that begin in open ground, with nothing leading to them, and go into the pines. Nothing comes back.' },
  /* ---- Night */
  pale_light:  { t: 'A single pale light drifting north', w: 'Night',
                 d: 'One soft, sourceless light drifted low toward the mountains, against the wind, where no road or trail runs. Something cold settled in my stomach.' },
  eleven_wagon:{ t: 'Kolb waits at the siding', w: 'Night',
                 d: 'At eleven, section hands shifted milk cans at the southeast siding. Kolb stood apart with an unlit lantern, checking his watch, waiting for something that never came.' }
};

const ITEMS = {
  pryce_note: { t: 'Note from Mr. Pryce', d: 'Pressed into your hand by the porter. Pryce will see you at the Divide House at nine tomorrow morning.' },
  telegram:   { t: 'Pryce\'s telegram', d: 'Summons you to Divide Junction. Train fare and board paid by the railway.' },
  poster:     { t: 'Cahill reward poster', d: '$1,000 REWARD. Dead or alive.' },
  bottle:     { t: 'Quart of Road rye', d: 'Bought from the bunkhouse crew. Harsh, clear, and illegal.' },
  torch:      { t: 'Electric torch', d: 'A nickel-plated pocket torch with a fresh battery.' },
  gloves:     { t: 'Wool-lined gloves', d: 'Good against the cold.' },
  candles:    { t: 'Candles and matches', d: 'A dozen candle ends and a box of safety matches.' },
  knife:      { t: 'Barlow knife', d: 'A plain folding knife.' }
};

/* helpers used by story text */
const has = (s, id) => s.clues.includes(id);
const hasItem = (s, id) => s.items.includes(id);
const nStops = s => s.stops;
/* where the player is sleeping tonight (flags set on the lodging scene) */
const curtainLabel = s => s.flags.lodge_hotel ? 'Let the curtain fall' : s.flags.lodge_bunk ? 'Let the curtain fall and lie back down' : 'Go back to the bench';
const bedLabel = s => s.flags.lodge_depot ? 'Go back to the bench' : 'Go back to bed';

const STORY = {
  start: 'title',
  nodes: {

    /* ------------------------------------------------------------ TITLE */
    title: {
      location: 'Rum Road', title: 'Prologue: Divide Junction',
      time: 'Dusk',
      text: [
        '>Montana, September 1920. The war is two years over, the whole country has gone dry, and a telegram has called you to the end of the line.',
        'You will spend this evening in Divide Junction.',
        '!Manage your Sanity and your money. You have three stops before night falls. At each stop there is time for two things. To do more in the same place, you must spend another stop. Choose with care, because no one can do everything. Once tonight, you may push a failed roll and try it again at no penalty. The notebook on the right fills as you learn, and what it holds can unlock new things to say or do.'
      ],
      choices: [
        { label: 'Step off the train', goto: 'arrival' }
      ]
    },

    /* ------------------------------------------------------- PUSH A ROLL */
    push: {
      location: s => ((s.pending && STORY.nodes[s.pending.from]) || {}).location || '',
      title: 'The Roll Fails',
      text: ['!You may push this roll. You get one push for the whole evening. It is a free reroll, with no penalty if it fails again. Once it is spent, it is gone for every check that follows.'],
      choices: s => [
        { label: 'Push the roll and try again', push: true, tag: 'your one push' },
        { label: 'Let it stand', goto: s.pending ? s.pending.check.fail : 'hub' }
      ]
    },

    /* ---------------------------------------------------------- ARRIVAL */
    arrival: {
      location: 'Divide Junction, Montana', title: 'The Platform', time: 'Dusk',
      effects: [{ item: 'telegram' }, { item: 'pryce_note' }],
      text: [
        '>As you descend from the relative warmth of the train\'s cabin onto the platform, your coat snaps in a sudden gust. The wind barrels from across the vast Montana landscape, hurling itself upon the settlement nearby.',
        '>Shielding your face, you take a moment to observe your surroundings. Divide Junction is little more than an outpost: a depot, a water tower, and a handful of weather-worn buildings scattered like forlorn dice.',
        '>Northward and veering towards the setting sun, the Lewis Range rises like a jagged wall, stone shoulders rimmed with new snow, so vast and so near that the eye cannot find their edge. Clouds drag along the summits in tattered banners, the last of daylight dripping copper through them.',
        '>To the northeast, the low prairies run unfettered, tawny and gold, rippling like a gentle sea.',
        '>Directly north beyond the town, a dark pine forest stretches for miles, standing in silent wait.',
        '>The cold cuts through your coat, a promise of snow beneath the scent of woodsmoke. Beside you, the locomotive gives one long, lonely cry, making ready for its departure. The desolate moment is softened by the twinkling of piano keys from town, and you take a stride in that direction.',
        'A porter presses a folded slip into your hand as he passes with the mail sack. It is from Mr. Alden Pryce of the Great Northern: _"Will see you at the Divide House, nine tomorrow. Make your own arrangements tonight."_',
        'You have perhaps an hour before full dark. Divide Junction is small enough to walk, and a stranger who knows nothing of a town will do well to learn something of it before morning.'
      ],
      choices: [
        { label: 'Walk into town', goto: 'hub' }
      ]
    },

    /* -------------------------------------------------------------- HUB */
    hub: {
      hub: true,
      location: 'Divide Junction',
      title: 'Main Street',
      redirect: s => (nStops(s) >= 2 && !s.flags.interlude) ? 'interlude' : null,
      text: s => {
        const n = nStops(s);
        if (n === 0) return [
          'Mud, stumps and cinders. The town sits in a clearing beside the tracks with the mountains crowding close behind, and the wind finds every gap between the buildings. Lamps are being lit along the boardwalk. Half the shutters are already up for winter.',
          'Ravens work the mud behind the stockyard. A stray dog watches you from under the boardwalk. From somewhere a piano, a raised voice, and the lowing of cattle.',
          'You have time for three stops before full dark. Where will you go first?'
        ];
        if (n === 1) return [
          'The light is going. Lamps bloom along the boardwalk, and the smell of coal smoke thickens. Somewhere behind you, a door bangs in the wind.',
          'One stop made. There is time for two more, and a cold night ahead.'
        ];
        if (n === 2) return [
          'Full lamplight now. The wind has steadied, and the boardwalks have emptied of all but the hardiest. Your breath shows.',
          'One more stop, and then you must find a bed.'
        ];
        return [
          'Night has come. The last stores are closing, and the wind is rising again, pulling at your sleeves and whistling down the tracks.',
          'It is time to find a place to sleep.'
        ];
      },
      choices: s => {
        const out = [];
        if (nStops(s) < CONFIG.visitsBeforeNight) {
          LOCS.forEach(l => {
            if (window.locHasContent(l.home)) {
              out.push({ label: l.label, goto: l.home, effects: [{ arrive: l.home }],
                         tag: 'stop ' + (nStops(s) + 1) + ' of ' + CONFIG.visitsBeforeNight });
            }
          });
        }
        if (nStops(s) >= 1) out.push({ label: 'Enough for tonight. Find a bed.', goto: 'lodging' });
        return out;
      }
    },

    /* -------------------------------------------------- INTERLUDE (light) */
    interlude: {
      location: 'Between Buildings', title: 'The Wind Drops', time: 'Lamplight',
      effects: [{ flag: 'interlude' }, { clue: 'pale_light' }],
      sanCheck: { pass: 0, fail: '1d2', note: 'Something wrong with the dark.' },
      text: [
        'You are crossing the mud between buildings when the wind drops, all at once. It does not fade. It stops, as if a hand had been laid over the world\'s mouth.',
        'In the silence you can hear your own boots, a horse shifting in the livery, a lamp-chimney ticking as it cools. The pines to the north are perfectly still.',
        'Then, low to the north, where no road or trail runs, a single pale light. It is not a lantern. It has no flame, and it does not flicker. It drifts toward the mountains, against the wind, unhurried, the way a man walks who knows every step, and sinks behind the pines.',
        'The wind returns. A dog somewhere begins to howl, and is shouted down.'
      ],
      choices: [
        { label: 'Shake it off and go on', goto: 'hub' }
      ]
    },

    /* ================================================================ DEPOT */
    depot: {
      home: 'depot',
      location: 'Great Northern Depot', title: 'The Depot',
      text: s => {
        const p = [
          'A plank depot with a long wooden platform, a ticket window, a baggage room and an express office, all of it smelling of coal and creosote. The water tower looms over it like a gallows. A single lamp burns in the window, and from inside comes the dry chatter of the telegraph sounder.',
          'Behind the ticket window, a thin man in a green eyeshade works the key. By the door, a board of notices and a timetable curl in the wind.'
        ];
        if (hasItem(s, 'poster')) p.push('The reward poster you took is folded in your coat.');
        return p;
      },
      choices: s => [
        { label: 'Speak to the agent at the window', goto: 'kolb_talk', sub: true, id: 'kolb_talk', once: true },
        { label: 'Read the notice board', goto: 'board', sub: true, id: 'board', once: true },
        { label: 'Glance at the wastebasket behind the counter', goto: 'wire', requires: { flag: 'kolb_busy' }, sub: true, once: true, id: 'wire',
          check: { skill: 'Spot Hidden', pass: 'wire_ok', fail: 'wire_fail' } },
        { label: 'Poke through the unclaimed baggage in the corner', goto: 'baggage', sub: true, once: true, id: 'baggage',
          check: { skill: 'Luck', pass: 'baggage_ok', fail: 'baggage_fail' } },
        { label: 'Look in at the express office', goto: 'express', sub: true, once: true, id: 'express',
          check: { skill: 'Spot Hidden', pass: 'express_ok', fail: 'express_fail' } },
        { label: 'Back to the street', goto: 'hub' }
      ]
    },

    baggage_ok: {
      location: 'Great Northern Depot', title: 'Unclaimed',
      effects: [{ cash: 200, note: 'You pocket what you find.' }],
      text: [
        'A pile of forgotten luggage sits behind the stove: a hatbox, a carpetbag with a broken clasp, a stiff canvas coat hung over a trunk. Nobody is watching. You turn out the coat pockets for the look of the thing, and your fingers close on two crumpled dollar bills and a pocketknife with no blade.',
        'Whoever owned it is long gone. The money is yours now.'
      ],
      choices: [{ label: 'Go back to the depot floor', goto: 'depot' }]
    },
    baggage_fail: {
      location: 'Great Northern Depot', title: 'Unclaimed',
      text: [
        'A pile of forgotten luggage sits behind the stove: a hatbox full of dead moths, a carpetbag, a canvas coat stiff with old rain. You go through what is not tied shut and find nothing of use. A railroad man is very polite about the fact that he is watching you do it.'
      ],
      choices: [{ label: 'Go back to the depot floor', goto: 'depot' }]
    },

    kolb_talk: {
      location: 'Great Northern Depot', title: 'Ezra Kolb',
      effects: [{ flag: 'kolb_busy' }],
      text: [
        'The agent looks up before you reach the window. His face is narrow and colorless, with eyes the shade of old ice.',
        '_"Evening. You\'ll be some of Mr. Pryce\'s people, then. Cold one. Tracks are good as far as Browning and no further."_ He offers a hand through the wicket to shake, and it is cold as a creek stone.',
        '"Ezra Kolb," he says. "Anything you need wired, you come to me. Anything you need to hear, I\'ll let you know."',
        'The sounder begins to chatter behind him. He half turns and takes up a pencil, and his hands seem to know the message before his ears do.'
      ],
      choices: [
        { label: 'Study him as he works', goto: 'kolb_read', check: { skill: 'Psychology', pass: 'kolb_read_ok', fail: 'kolb_read_fail' }, id: 'kolb_read', once: true },
        { label: 'Step away from the window', goto: 'depot' }
      ]
    },
    kolb_read_ok: {
      location: 'Great Northern Depot', title: 'Something Off',
      effects: [{ clue: 'kolb_knew' }],
      text: [
        'It comes to you slowly. You never gave him a name. You never said the word "Pryce." He asked nothing of you at all, not where you came from and not what you wanted, as if he had no questions because he already had the answers.',
        'When he glances up and catches you looking, his face is blank and friendly. The pencil keeps moving.'
      ],
      choices: [{ label: 'Step away from the window', goto: 'depot' }]
    },
    kolb_read_fail: {
      location: 'Great Northern Depot', title: 'A Tired Railroad Man',
      text: [
        'A tired railroad man at the end of a long shift, with cold hands and a long wire to send. You can make nothing more of him.',
        'When he glances up, you look away first.'
      ],
      choices: [{ label: 'Step away from the window', goto: 'depot' }]
    },

    board: {
      location: 'Great Northern Depot', title: 'The Notice Board',
      effects: [{ item: 'poster' }, { clue: 'cahill' }, { flag: 'board_read' }],
      text: [
        'The board is a patchwork of curling paper: a winter timetable taking effect the fifteenth, a warning about fires on the open range, a hand-lettered notice about a lost bay gelding branded J-K.',
        'In the middle, newer than the rest and pinned with four nails, is a poster:',
        '!$1,000 REWARD. DEAD OR ALIVE. BRYCE "THE GHOST-SLINGER" CAHILL. Gunman and hired killer, about 40, out of Texas. Tall, spare, pale-eyed, soft-spoken, LEFT-HANDED. Gray duster, ten-gallon hat. Believed in the Glacier County district since early August. Delivered to Mr. Alden Pryce, Great Northern Railway, Divide Junction.',
        'There is no photograph. You pull the nails and fold the poster into your coat. No one stops you.'
      ],
      choices: [{ label: 'Go back to the depot floor', goto: 'depot' }]
    },

    wire_ok: {
      location: 'Great Northern Depot', title: 'Yellow Paper',
      effects: [{ clue: 'kolb_wire' }],
      text: [
        'With Kolb\'s back turned, you lean against the counter as if to read the timetable, and your eye falls on the wastebasket. A yellow telegraph form lies crumpled on top, the pencil still glossy.',
        'A quick hand, and it is in your sleeve. Later, under a lamp, you smooth it out:',
        '!CLAY STEERS FOUR ELEVEN W FAIR',
        'It is not railroad language, and it is not the language of any cattle contract you have ever seen.'
      ],
      choices: [{ label: 'Go back to the depot floor', goto: 'depot' }]
    },
    wire_fail: {
      location: 'Great Northern Depot', title: 'Caught Looking',
      effects: [{ flag: 'kolb_watchful' }],
      text: [
        'Your eyes find the wastebasket, and find only scraps: a torn ticket stub, a twist of waxed paper, ash.',
        'The sounder falls silent behind you. _"Dropped something, friend?"_ Kolb has turned in his chair, the green shade hiding his eyes.',
        '_"No,"_ you say. He smiles and turns back to the key.'
      ],
      choices: [{ label: 'Go back to the depot floor', goto: 'depot' }]
    },

    express_ok: {
      location: 'Great Northern Depot', title: 'The Express Room',
      effects: [{ clue: 'milk_cans' }, { clue: 'crew_freight' }],
      text: [
        'The express room door stands ajar, and the clerk has gone to the privy. A dozen milk cans wait on a hand truck, each wired shut with a lead seal, each chalked HIGH LINE DAIRY, BROWNING.',
        'You have not seen a cow in town that was not bound for the slaughterhouse. You tip a can with your boot. Whatever is inside is thinner than milk, and it smells, very faintly, of rye.',
        'On the wall hangs a board of HOLD FOR PICKUP slips, most of them curled and dated before the first of September. Six are for the chalet crew, in the clerk\'s pencil:',
        '!J. KRAL: transit and level, repaired, Spokane. A. PELL: box of chisels and rasps, Barre, Vt. W. PARDEE: parcel, Amarillo, Tex. E. SORENSEN: boots, Sears Roebuck, Chicago. D. KITTREDGE: overcoat, Montgomery Ward. L. BRANNIGAN: fiddle in a case, Great Falls.',
        'Every one is uncollected. A man who orders boots by mail does not walk away from them.'
      ],
      choices: [{ label: 'Go back to the depot floor', goto: 'depot' }]
    },
    express_fail: {
      location: 'Great Northern Depot', title: 'The Express Room',
      text: [
        'The express room door is locked, and the chalked freight on the hand truck is half hidden in the dark. A clerk watches you through the wicket until you give it up.'
      ],
      choices: [{ label: 'Go back to the depot floor', goto: 'depot' }]
    },

    /* ======================================================== DIVIDE HOUSE */
    dh: {
      home: 'dh',
      location: 'The Divide House', title: 'The Divide House',
      text: s => {
        const p = [
          'Log and plank, with a long bar, a pool table, a potbellied stove roaring in the corner and a piano in the front window. A painted sign over the bar reads SOFT DRINKS · CAFE · COFFEE 5¢. Legally, this is a soft-drink parlor and cafe. The room smells of coffee, wet wool and something else, sharper, that the sign does not mention.',
          'A broad woman in a white apron polishes glasses at the bar and watches the door. Near a curtained door at the back, a heavy-set man with a flattened nose leans against the wall with his arms folded.'
        ];
        if (has(s, 'roadrye')) p.push('You have heard a name tonight that nobody will say aloud here. You wonder who will flinch if you do.');
        return p;
      },
      choices: s => [
        { label: 'Order coffee (5¢)', goto: 'dh_coffee', cost: 5, sub: true, id: 'coffee', once: true },
        { label: 'Eat supper: stew and biscuits (50¢)', goto: 'dh_supper', cost: 50, sub: true, id: 'supper', once: true },
        { label: 'Talk with Maggie Doyle at the bar', goto: 'maggie', sub: true, id: 'maggie', once: true },
        { label: 'Ask Maggie about the Road', goto: 'maggie_road', requires: { clue: 'roadrye' }, sub: true, id: 'maggie_road', once: true,
          check: { skill: 'Psychology', pass: 'maggie_ok', fail: 'maggie_fail' }, tag: 'from your notebook' },
        { label: 'Talk with the man by the back room', goto: 'magee', sub: true, id: 'magee', once: true },
        { label: 'Sit by the piano and listen to the drovers', goto: 'piano', sub: true, id: 'piano', once: true },
        { label: 'Back to the street', goto: 'hub' }
      ]
    },
    dh_coffee: {
      location: 'The Divide House', title: 'Coffee',
      effects: [{ san: +1, note: 'Hot coffee steadies you.' }],
      text: ['It is black, strong and scalding. You wrap both hands around the mug and feel the cold leave your fingers. For a moment, Divide Junction seems only a small town at the end of a line.'],
      choices: [{ label: 'Look around the room', goto: 'dh' }]
    },
    dh_supper: {
      location: 'The Divide House', title: 'Supper',
      effects: [{ san: +2, note: 'A hot meal puts heart in you.' }],
      text: [
        'The cook, a vast woman named Big Jo Haskell, brings it herself: venison stew, a biscuit the size of a saucer and a tin mug of coffee.',
        '_"Eat,"_ she says. _"Herd\'s late and the boys will want something stronger than this before they\'re through. I\'d rather you ate before they get here."_',
        'She does not explain, and you do not ask.'
      ],
      choices: [{ label: 'Look around the room', goto: 'dh' }]
    },
    maggie: {
      location: 'The Divide House', title: 'Maggie Doyle',
      text: [
        'Maggie Doyle is a former saloonkeeper who kept her business through Prohibition, and she looks at you the way a woman looks at a horse she is thinking of buying.',
        '_"Mr. Pryce\'s people, I\'ll wager. He\'s taken the back room for nine tomorrow. Paid in advance, and he\'s not slept, by the look of him. Won\'t tell you what it\'s about, and I won\'t ask."_ She slides a rag along the bar. _"Town\'s closing for winter. Tourists gone, shutters going up. Half the men you\'ll meet are waiting on the afternoon train and the rest are waiting on the snow."_',
        'You ask what a tired traveler can get to drink. _"Coffee. Soda pop. Near beer, if you must, at a dime."_ She does not blink. _"Nothing stronger in the house. It is the law."_',
        'Her eyes flick for just a second to the curtained door at the back of the room, and back.'
      ],
      choices: [{ label: 'Step away', goto: 'dh' }]
    },
    maggie_ok: {
      location: 'The Divide House', title: 'Maggie Doyle',
      effects: [{ clue: 'maggie_road' }],
      text: [
        'You lower your voice. _"Somebody at the bunkhouse said the name. Road rye."_',
        'Maggie\'s hands stop. It lasts less than a heartbeat. Then she smiles and the rag goes on moving. _"Never heard of it. Drink your coffee."_',
        'You have met enough liars to know one. She knows exactly what the Road is, and she would like you to stop asking.'
      ],
      choices: [{ label: 'Step away', goto: 'dh' }]
    },
    maggie_fail: {
      location: 'The Divide House', title: 'Maggie Doyle',
      text: [
        'You lower your voice. _"Somebody at the bunkhouse said the name. Road rye."_',
        '_"Bunkhouse men say a great many things,"_ says Maggie, unruffled, and moves down the bar to see to another customer. You cannot tell whether she is lying, or bored.'
      ],
      choices: [{ label: 'Step away', goto: 'dh' }]
    },
    magee: {
      location: 'The Divide House', title: 'Red Magee',
      text: [
        'The man by the back door has a boxer\'s nose and a gentleman\'s shirt. He looks at you without warmth, then without interest.',
        '_"Name\'s Magee. Back room\'s not open."_ That is the whole of the conversation, unless you give him some reason to extend it.'
      ],
      choices: s => [
        { label: 'Slip him a dollar ($1.00)', goto: 'magee_tell', cost: 100, id: 'magee_pay', once: true, effects: [{ flag: 'magee_paid' }] },
        { label: 'Offer him the bottle of Road rye', goto: 'magee_tell', requires: { item: 'bottle' }, id: 'magee_bottle', once: true, effects: [{ dropItem: 'bottle' }, { flag: 'magee_paid' }], tag: 'from your belongings' },
        { label: 'Mention the Road', goto: 'magee_tell', requires: { clue: 'roadrye' }, id: 'magee_road', once: true, effects: [{ flag: 'magee_paid' }], tag: 'from your notebook' },
        { label: 'Step away', goto: 'dh' }
      ]
    },
    magee_tell: {
      location: 'The Divide House', title: 'Red Magee',
      effects: [{ clue: 'strangers' }],
      text: s => [
        'Magee glances at the door, then at the curtain, and turns his shoulder to the room. His voice drops to a rumble.',
        '_"Two fellers in here last week. Strangers, good boots. Asked had a grey rider come through, a Texas man on a pale horse. Asked was the Road still running south of here."_ He scratches his jaw. _"Didn\'t care for the looks of them. Didn\'t care for how they asked."_',
        '_"Don\'t tell Maggie I said a word."_'
      ],
      choices: [{ label: 'Step away', goto: 'dh' }]
    },
    piano: {
      location: 'The Divide House', title: 'The Piano',
      effects: [{ clue: 'stampede' }],
      text: [
        'A railroader with a cigar in the corner of his mouth is playing _Beautiful Ohio_ with more spirit than skill. Three drovers on the bench below the window, gray with trail dust, nurse their coffee and look out at the dark.',
        'You sit near them. The youngest, a gangling boy with a bandaged thumb, is talking in a low voice: _"...I tell you it wasn\'t the thunder. Three nights back at Birch Creek, the whole herd went at once. There was a little light, low down, going north right into the wind. Every steer in the bunch turned and ran from it. Lost a day rounding them."_',
        'The older men say nothing. One of them crosses himself with the hand holding the cup.'
      ],
      choices: [{ label: 'Look around the room', goto: 'dh' }]
    },

    /* ======================================================= GENERAL STORE */
    store: {
      home: 'store',
      location: 'The General Store', title: 'The General Store',
      text: [
        'Groceries, canned goods, tools, rope, lamp oil, blankets and boots, fishing tackle and ammunition, stacked to the rafters in no order you can discern. Behind a brass-grilled counter, pigeonholes for the mail stand beside a scale and a cash drawer. The storekeeper, a bald man with sleeve garters, is counting canned peaches by lamplight.',
        'An old man in a buffalo coat sits by the stove, whittling and watching the door.'
      ],
      choices: s => {
        const out = [];
        const allBought = ['b_torch', 'b_gloves', 'b_candles', 'b_knife'].every(id => s.flags['done_' + id]);
        // Shopping is free (does not use up one of the two actions). Remove free:true to make it count.
        if (!allBought) out.push({ label: 'Browse the shelves', goto: 'shop', free: true });
        out.push(
          { label: 'Ask the storekeeper about the chalet crew', goto: 'store_crew', sub: true, id: 'store_crew', once: true },
          { label: 'Show him the crumpled wire', goto: 'store_code', requires: { clue: 'kolb_wire' }, sub: true, id: 'store_code', once: true, tag: 'from your notebook' },
          { label: 'Pry open the crate marked for J. Kral', goto: 'crate', requires: { item: 'knife', clue: 'kral_order' }, sub: true, id: 'crate', once: true,
            check: { skill: 'Stealth', pass: 'crate_ok', fail: 'crate_fail' }, tag: 'from your belongings' },
          { label: 'Sit by the stove with the old man', goto: 'oldtimer', sub: true, id: 'oldtimer', once: true },
          { label: 'Ask the old man about the light', goto: 'oldtimer_light', requires: { clue: 'pale_light' }, sub: true, id: 'oldtimer_light', once: true, tag: 'from your notebook' },
          { label: 'Back to the street', goto: 'hub' }
        );
        return out;
      }
    },
    shop: {
      location: 'The General Store', title: 'Supplies',
      text: s => ['The shelves hold what you would expect, and the prices are high for a town at the end of the line. The storekeeper watches you add up in your head. You have ' + fmt(s.cash) + '.'],
      choices: s => [
        { label: 'An electric torch, $1.25', goto: 'shop', cost: 125, id: 'b_torch', once: true, effects: [{ item: 'torch' }, { note: 'You buy the torch.' }] },
        { label: 'Wool-lined gloves, 75¢', goto: 'shop', cost: 75, id: 'b_gloves', once: true, effects: [{ item: 'gloves' }, { note: 'You buy the gloves.' }] },
        { label: 'Candles and matches, 15¢', goto: 'shop', cost: 15, id: 'b_candles', once: true, effects: [{ item: 'candles' }, { note: 'You buy candles and matches.' }] },
        { label: 'A Barlow knife, 50¢', goto: 'shop', cost: 50, id: 'b_knife', once: true, effects: [{ item: 'knife' }, { note: 'You buy the knife.' }] },
        { label: 'Step back from the shelves', goto: 'store' }
      ]
    },
    store_crew: {
      location: 'The General Store', title: 'The Chalet Crew',
      effects: [{ clue: 'kral_order' }],
      text: [
        'The storekeeper stops counting. _"The chalet boys? Been expecting them a fortnight. Their foreman, Mr. Kral, left a standing order: lamp oil, flour, a keg of nails, and some blasting powder for the last of the stonework. Crate\'s been sitting back there since the twenty-fifth of August."_ He nods at a box in the corner with a tag on it.',
        '_"They always came through here on their way south. Not this time. Company says they drew their pay at Barr. So where are they? I\'d like to know myself. Mr. Kral owes me for the freight."_',
        'The tag on the crate reads: J. KRAL, FOREMAN. CHALET CREW. HOLD.',
        'He sees you looking at the mail pigeonholes behind him. _"Letters for the lot of them, held since August. Mr. Kral. Pell, the mason. Pardee, Sorensen, Kittredge, Brannigan. Pardee gets one from Texas every second week, in a woman\'s hand. She will be wondering."_'
      ],
      choices: [{ label: 'Go back to the counter', goto: 'store' }]
    },
    store_code: {
      location: 'The General Store', title: 'Clay',
      effects: [{ clue: 'clay_wed' }],
      text: [
        'You flatten the yellow form on the counter. The storekeeper glances at it, then again, and his eyebrows climb.',
        '_"Clay steers four eleven W fair. Where\'d you get that?"_ He does not wait for an answer. _"That\'s freighters\' tally talk. Teamsters scratch it on their order slips: Abe, Bess, Clay, Dora, Eli, Fay, Gus. Monday to Sunday. So \'Clay\' is Wednesday. Today."_',
        '_"The rest I couldn\'t tell you. Four of something at eleven o\'clock, at some place he calls W. Fair going, maybe."_ He pushes the form back and does not look at you. _"I would not make a habit of reading other men\'s mail."_'
      ],
      choices: [{ label: 'Go back to the counter', goto: 'store' }]
    },
    crate_ok: {
      location: 'The General Store', title: 'Kral\'s Crate',
      effects: [{ clue: 'crate_slip' }],
      text: [
        'The storekeeper turns to the window to fetch a lamp chimney, and the knife finds the lid seam in two strokes. Under the straw: lamp oil, flour, a keg of nails, and a round tin of blasting powder with its paper seal unbroken.',
        'Tucked under the tin is the packing slip, in a blunt carpenter\'s hand: _HOLD. Crew returning by Sept. 1. Winter supply to follow._',
        'It is the eighth. You press the lid back down with your palm and are leaning on the counter when he turns around.'
      ],
      choices: [{ label: 'Go back to the counter', goto: 'store' }]
    },
    crate_fail: {
      location: 'The General Store', title: 'Caught at the Crate',
      text: [
        'The lid gives a shriek of nails, and the storekeeper is at your elbow before the sound has finished. He does not shout.',
        '_"That is another man\'s property, friend, paid for and waiting. Put it back the way you found it, and we will not mention it to the deputy."_ You close the crate. He watches you until you have gone back to the counter.'
      ],
      choices: [{ label: 'Go back to the counter', goto: 'store' }]
    },
    oldtimer: {
      location: 'The General Store', title: 'The Old Man by the Stove',
      text: [
        'He says his name is Hobe Prentiss and that he has watched the weather turn on this valley for forty years.',
        '_"Geese went south a week early. Horses\' coats came in thick by the first of August. You mark me, a Chinook\'s coming, and after it the real cold."_ He turns a piece of pine in his hands and a horse begins to emerge. _"And every horse in the livery is standing with its tail to the north. They do not like to face it. I never seen a horse not like to face a direction."_'
      ],
      choices: [{ label: 'Go back to the counter', goto: 'store' }]
    },
    oldtimer_light: {
      location: 'The General Store', title: 'Old Hobe',
      effects: [{ clue: 'old_light' }],
      text: [
        'The knife stops. Hobe studies you for a long moment.',
        '_"You saw it, did you? Going up north."_ He nods slowly. _"Twice this month I seen it. Once from right here, through that window. Just the one. It goes slow, and the wind don\'t move it. Don\'t you follow it. Lights that lead you off a trail always lead somewhere, and it ain\'t home."_',
        'He goes back to whittling, and does not speak again.'
      ],
      choices: [{ label: 'Go back to the counter', goto: 'store' }]
    },

    /* ================================================ BUNKHOUSE & STOCKYARD */
    bunk: {
      home: 'bunk',
      location: 'Section House and Stockyard', title: 'The Bunkhouse',
      text: [
        'The far end of town smells of cattle, coal smoke and spilled whiskey. The last herd has just come in: some six hundred head, gray with dust, jammed in the stockyard pens and bawling in the last light. Cowboys, thin and sunburnt, sit their horses along the fence, and a crew of section hands lingers by the bunkhouse steps, sleeves rolled, watching them.',
        'A scuffle has just ended. A man with a split lip is being walked toward the lock-up by a woman deputy with a tin star and a tired face. A swarthy man in a foreman\'s cap, wiping his hands on a rag, has the look of someone who would like it all to be over.'
      ],
      choices: s => [
        { label: 'Watch the herd in the pens', goto: 'herd', sub: true, id: 'herd', once: true },
        { label: 'Read the chalk slate by the bunkhouse door', goto: 'slate', check: { skill: 'Spot Hidden', pass: 'slate_ok', fail: 'slate_fail' }, sub: true, id: 'slate', once: true },
        { label: 'Listen near the bunkhouse door', goto: 'overhear', check: { skill: 'Listen', pass: 'overhear_ok', fail: 'overhear_fail' }, sub: true, id: 'overhear', once: true },
        { label: 'Ask the crew about the whiskey. Buy a quart ($5.00)', goto: 'buy_rye', cost: 500, sub: true, id: 'buy_rye', once: true, effects: [{ item: 'bottle' }, { clue: 'roadrye' }] },
        { label: 'Wait where the siding meets the tracks', goto: 'handcar', sub: true, id: 'handcar', once: true },
        { label: 'Back to the street', goto: 'hub' }
      ]
    },
    herd: {
      location: 'Stockyard', title: 'The Herd',
      sanCheck: { pass: 0, fail: '1', note: 'The cattle\'s silence unsettles you.' },
      effects: [{ clue: 'cattle_north' }],
      text: [
        'At the fence rail you watch the last of the herd crowd into the pens. The bawling dies slowly, in waves, until the pens go nearly quiet.',
        'Then you notice it. Every steer in the yard is standing with its head turned north, toward the mountains behind the black line of the pines. Six hundred animals, and not one is chewing or shifting. They are staring at something beyond the town that you cannot see.',
        'A drover beside you spits. _"Been like that since Birch Creek,"_ he says. _"Don\'t put your hand near them. They\'ll go off like powder."_'
      ],
      choices: [{ label: 'Step away from the fence', goto: 'bunk' }]
    },
    slate_ok: {
      location: 'Section House', title: 'Beef 9, Hogs 11',
      effects: [{ clue: 'slate' }],
      text: [
        'A chalk slate hangs on a nail by the door, the numbers in a hard square hand: _BEEF 9, HOGS 11._ They look like a market price, and a poor one. Hogs are not sold at Divide Junction.',
        'You linger, pretending to tie your boot. Three section hands in turn come out, glance at the slate, and only then nod to the men outside. One of them rubs out a digit with his thumb and writes it again.'
      ],
      choices: [{ label: 'Step away from the door', goto: 'bunk' }]
    },
    slate_fail: {
      location: 'Section House', title: 'The Slate',
      text: ['Chalked numbers, half-smudged: beef and hogs. A market price, you suppose, though you cannot say why a bunkhouse cares. You are conscious of a hand at the window behind you, and step away.'],
      choices: [{ label: 'Step away from the door', goto: 'bunk' }]
    },
    overhear_ok: {
      location: 'Section House', title: 'Road Rye',
      effects: [{ clue: 'roadrye' }],
      text: [
        'You find a place near the window, a little out of the lamplight, and look as though you are waiting for someone. Inside, voices rise and fall: cowboys haggling, crew men laughing.',
        '_"...Five dollars a quart, and you\'ll not get it cheaper. That\'s Road rye. You won\'t find better this side of the line."_',
        '_"What road?"_ says a cowboy.',
        'A burst of laughter. Somebody shushes the speaker, sharply. The cowboy never gets his answer.'
      ],
      choices: [{ label: 'Step away from the door', goto: 'bunk' }]
    },
    overhear_fail: {
      location: 'Section House', title: 'Raised Voices',
      effects: [{ clue: 'hushed' }],
      text: [
        'You find a place near the window and pick out what you can: money, a price, a laugh. You catch the start of a sentence, _"...it\'s off the Road, so it\'ll be..."_ and a chair scrapes. An elbow, a hiss, and the talk changes to weather.',
        'You did not hear what the Road is. You are certain you were not meant to.'
      ],
      choices: [{ label: 'Step away from the door', goto: 'bunk' }]
    },
    buy_rye: {
      location: 'Section House', title: 'The Crew\'s Stock',
      text: [
        'A section hand, a pockmarked man with a gold tooth, hears your question and looks you over. _"Five dollars."_ The quart comes from under the bunk in a flour sack, clear as water.',
        '_"Road rye,"_ he says. _"Best on the line. You didn\'t get it from me."_',
        'He pockets the money, and the bottle is cold in your hand.'
      ],
      choices: [{ label: 'Step away from the bunkhouse', goto: 'bunk' }]
    },
    handcar: {
      location: 'The Siding', title: 'The Handcar',
      text: [
        'Dusk thickens. You wait at the edge of the yard where the siding joins the main line, and the wind brings a faint rhythmic squeal from down the track: iron on iron.',
        'A section handcar comes up the line, two men pumping the beam, a lantern dark on the box. One is lean, with a drooping mustache, and the other is younger, with a bandaged hand. The foreman in the cap walks out to meet them as the brake squeals.',
        'He speaks low and short. You are some twenty paces away, and you have time to watch only one thing closely before they notice you.'
      ],
      choices: [
        { label: 'Listen to what the foreman says', goto: 'ferrari', check: { skill: 'Listen', pass: 'ferrari_ok', fail: 'ferrari_fail' }, id: 'ferrari', once: true },
        { label: 'Watch the lean man\'s hands', goto: 'tin', check: { skill: 'Spot Hidden', hard: true, pass: 'tin_ok', fail: 'tin_fail' }, id: 'tin', once: true },
        { label: 'Step away before they notice you', goto: 'bunk' }
      ]
    },
    ferrari_ok: {
      location: 'The Siding', title: 'Is the Road Open?',
      effects: [{ clue: 'ferrari_road' }],
      text: [
        'The wind shifts and carries his voice to you for one sentence.',
        '_"Is the Road open?"_ asks the foreman, Ferrari, as the lean man steps down.',
        'The lean man nods once. Nobody near the bunkhouse turns a head, and nobody speaks. The cowboys on the fence go on talking about the price of beef. It is as if nothing has been said.',
        'You slip away before anyone looks your way.'
      ],
      choices: [{ label: 'Go back to the yard', goto: 'bunk' }]
    },
    ferrari_fail: {
      location: 'The Siding', title: 'The Handcar',
      text: [
        'The wind swallows every word. You see the foreman speak, and the lean man nod, and the younger man look over his shoulder at the dark mountains. Then Ferrari turns and walks away with a spring in his step, as if a weight had been lifted.',
        'By the time you have given it up, the handcar crew has gone.'
      ],
      choices: [{ label: 'Go back to the yard', goto: 'bunk' }]
    },
    tin_ok: {
      location: 'The Siding', title: 'A Small Tin',
      effects: [{ clue: 'tin_slip' }],
      text: [
        'You keep your eyes on the lean man\'s hands, and that is how you catch it. As Ferrari claps his shoulder, a flat tobacco tin passes from one palm to another so smoothly that it might have been a handshake.',
        'Ferrari thumbs it open in the lee of the bunkhouse and reads the slip inside, moving his lips: _Dora, 2 str, 9, Gull. Fair._ He closes the tin and slips it into his cap.'
      ],
      choices: [{ label: 'Go back to the yard', goto: 'bunk' }]
    },
    tin_fail: {
      location: 'The Siding', title: 'The Handcar',
      text: ['The men are clumsy with cold, and their hands are in and out of their pockets constantly. You cannot tell whether anything passes between them, or whether you have begun to see what you expect to see.'],
      choices: [{ label: 'Go back to the yard', goto: 'bunk' }]
    },

    /* =============================================================== LIVERY */
    livery: {
      home: 'livery',
      location: 'The Livery Barn', title: 'The Livery',
      text: [
        'The livery is a long plank barn at the edge of the mud, warm with hay and horse, lit by one lantern on a nail. A dozen horses stand in their stalls. Every one has turned her rump to the north wall and her head to the door, ears back, and none of them is eating.',
        'A lean old man in a sheepskin coat forks hay down the aisle and watches you the way a man watches a stranger near his animals. At the far end, a pair of big double doors is closed and barred.'
      ],
      choices: s => [
        { label: 'Talk with the hostler', goto: 'hostler', sub: true, id: 'hostler', once: true },
        { label: 'Look over the horses in the stalls', goto: 'horses', requires: { notClue: 'bay_gelding' }, sub: true, id: 'horses', once: true,
          check: { skill: 'Spot Hidden', pass: 'horses_ok', fail: 'horses_fail' } },
        { label: 'Climb to the hayloft and watch the street', goto: 'loft', sub: true, id: 'loft', once: true,
          check: { skill: 'Spot Hidden', pass: 'loft_ok', fail: 'loft_fail' } },
        { label: 'Ask about the lost bay gelding on the depot board', goto: 'bay_ask', requires: { flag: 'board_read', notClue: 'bay_gelding' }, sub: true, id: 'bay_ask', once: true, tag: 'from the notice board' },
        { label: 'Ask whether the two strangers stabled horses here', goto: 'strangers_ask', requires: { clue: 'strangers' }, sub: true, id: 'strangers_ask', once: true, tag: 'from your notebook' },
        { label: 'Share your bottle of Road rye with the hostler', goto: 'hostler_drink', requires: { item: 'bottle' }, sub: true, id: 'hostler_drink', once: true, effects: [{ dropItem: 'bottle' }], tag: 'from your belongings' },
        { label: 'Light a candle at the barred north doors', goto: 'candle', requires: { item: 'candles' }, sub: true, id: 'candle', once: true, tag: 'from your belongings' },
        { label: 'Back to the street', goto: 'hub' }
      ]
    },
    hostler: {
      location: 'The Livery Barn', title: 'Walt Nystrom',
      text: [
        'Walt Nystrom is sixty if he is a day, with a pitchfork he never quite sets down.',
        '_"Horses know. That\'s all I\'ll say. You could put a saddle on the best one in this barn and offer me a gold piece to take her north of the tracks, and I\'d hand the money back."_',
        'He nods at the row. _"Look at them. Every one has turned her rump to that wall since the first of the month. Forty years with stock, and I never seen the like."_',
        'He eyes your coat, and adds a little wistfully: _"Cold night. A man could use something stronger than coffee, if a man was offered."_'
      ],
      choices: [{ label: 'Step back into the aisle', goto: 'livery' }]
    },
    horses_ok: {
      location: 'The Livery Barn', title: 'The Last Stall',
      effects: [{ clue: 'bay_gelding' }],
      text: [
        'You walk the row with the lantern. Most of the horses roll an eye and shy from the light. The last stall holds a tall bay gelding with a burned J-K on its flank and a strip of saddle-gall. His saddle hangs on the rail beside him, a cut length of hemp rope still knotted to the horn. His coat is matted, and where you touch him the hair stands in stiff white tufts, cold as a bottle from a cellar, though the barn is warm.',
        'Nystrom calls from the end of the aisle. _"That one\'s Kral\'s. Came in four days back from the north, no rider. Don\'t stand behind him."_'
      ],
      choices: [{ label: 'Step back into the aisle', goto: 'livery' }]
    },
    horses_fail: {
      location: 'The Livery Barn', title: 'Nervous Horses',
      text: [
        'The horses roll their eyes as you pass, and one lashes out at the boards. _"Keep your hands to yourself,"_ Nystrom calls from the end of the aisle. You cannot see anything to set one animal apart from the next.'
      ],
      choices: [{ label: 'Step back into the aisle', goto: 'livery' }]
    },
    bay_ask: {
      location: 'The Livery Barn', title: 'Kral\'s Bay',
      effects: [{ clue: 'bay_gelding' }],
      text: [
        'You mention the notice on the depot board. Nystrom grunts. _"That bay. Aye, he\'s here."_ He leads you to the last stall, where a tall bay gelding stands with its head low, a J-K burned into its flank.',
        '_"Kral\'s horse. The chalet crew\'s foreman. Walked in from the north four days ago, saddled, no rider, reins broke, and a hank of cut rope tied to the horn."_ He lowers his voice. _"He was white with frost to the withers at two in the afternoon, and it was seventy degrees. Took till dark to thaw. I never wrote that notice. I don\'t know who did."_'
      ],
      choices: [{ label: 'Step back into the aisle', goto: 'livery' }]
    },
    strangers_ask: {
      location: 'The Livery Barn', title: 'Two Strangers',
      effects: [{ clue: 'strangers_gone' }],
      text: [
        'Nystrom spits into the straw. _"Them. Two bays, good stock. Paid a week\'s board in advance, cash, and never asked a question about the price. Sunday night they went out the back in the dark, on foot, with packs and rifles, southeast along the tracks."_',
        '_"Horses are still here, eating their heads off. A man who leaves a horse like that is either rich or not planning to need one."_'
      ],
      choices: [{ label: 'Step back into the aisle', goto: 'livery' }]
    },
    hostler_drink: {
      location: 'The Livery Barn', title: 'Nystrom\'s Tongue',
      effects: [{ clue: 'horses_kolb' }],
      text: [
        'You set the bottle on an upturned bucket. Nystrom looks at it for a long moment, then at the door, and pulls the cork with his teeth. _"Road rye. Been a year since I tasted honest Road rye."_',
        'After the second pull, his tongue loosens. _"One thing I\'ll tell you for it. Every horse in this barn goes to the back of her stall when Ezra Kolb walks past that door. Every last one, and worst the mornings after some heavy crate\'s gone through his express room. Dog won\'t cross the tracks in front of the depot, neither. Make of that what you like."_'
      ],
      choices: [{ label: 'Step back into the aisle', goto: 'livery' }]
    },
    candle: {
      location: 'The Livery Barn', title: 'The North Doors',
      sanCheck: { pass: 0, fail: '1', note: 'The cold at the door is wrong.' },
      effects: [{ clue: 'livery_frost' }],
      text: [
        'You wedge a candle into the slot by the bar and touch a match to it. The flame stands tall for a moment. Then it leans away from the doors, flattens, and goes out, as though something on the far side had drawn a long breath.',
        'In the dark your hand finds the sill. It is furred with rime, cold enough to burn, on the inside of a door barred against the outside. Behind you, a dozen horses stamp and blow.'
      ],
      choices: [{ label: 'Step back into the aisle', goto: 'livery' }]
    },
    loft_ok: {
      location: 'The Livery Barn', title: 'The Hayloft',
      effects: [{ san: +1, note: 'A quiet hour in the clover hay steadies you.' }, { clue: 'maggie_pail' }],
      text: [
        'You climb the ladder and lie in the hay where the slats give onto the street. The loft is warm and smells of clover. For a little while, Divide Junction is only lamps and mud.',
        'Below, Maggie Doyle hurries across from the Divide House with a covered pail, knocks twice at the section house door, is handed an empty pail through a crack, and hurries back. As she passes under the lamp you see a small _RR_ chalked on the lid. She does not look up. The whole thing takes less than a minute.'
      ],
      choices: [{ label: 'Climb down', goto: 'livery' }]
    },
    loft_fail: {
      location: 'The Livery Barn', title: 'The Hayloft',
      effects: [{ san: +1, note: 'A short sleep in the hay steadies you.' }],
      text: [
        'You find a warm nest in the hay, and the next thing you know, half an hour has gone. Whatever passed in the street while you were dozing, you missed it.'
      ],
      choices: [{ label: 'Climb down', goto: 'livery' }]
    },

    /* =========================================================== RAILHEAD HOTEL */
    hotel: {
      home: 'hotel',
      location: 'The Railhead Hotel', title: 'The Railhead Hotel',
      text: [
        'Two stories of painted clapboard beside the tracks. The lobby has a potbellied stove, a dining room beyond a glass door, and a desk with a brass bell and a heavy ledger. Dust sheets are already over half the furniture.',
        'Greta Lindqvist, a stout woman with a ring of keys at her belt, sorts mail at the desk. Two drummers in checked suits argue over a newspaper by the stove.'
      ],
      choices: s => [
        { label: 'Speak with Mrs. Lindqvist at the desk', goto: 'teague', sub: true, id: 'teague', once: true },
        { label: 'Turn the register around while she is busy', goto: 'register', sub: true, id: 'register', once: true,
          check: { skill: 'Spot Hidden', pass: 'register_ok', fail: 'register_fail' } },
        { label: 'Sit by the stove and listen to the drummers', goto: 'drummers', sub: true, id: 'drummers', once: true,
          check: { skill: 'Listen', pass: 'drummers_ok', fail: 'drummers_fail' } },
        { label: 'Ask Mrs. Lindqvist about the chalet crew', goto: 'teague_kral', requires: { clue: 'kral_order' }, sub: true, id: 'teague_kral', once: true, tag: 'from your notebook' },
        { label: 'Ask Mrs. Lindqvist about Ezra Kolb', goto: 'teague_kolb', requires: { clue: 'kolb_knew' }, sub: true, id: 'teague_kolb', once: true, tag: 'from your notebook' },
        { label: 'Back to the street', goto: 'hub' }
      ]
    },
    teague: {
      location: 'The Railhead Hotel', title: 'Greta Lindqvist',
      text: [
        'Greta Lindqvist looks up over her spectacles. _"We close the fifteenth. Season\'s done, and I won\'t heat twelve rooms for commercial men who pay in promises."_',
        'She tilts her head. _"You\'ll be Mr. Pryce\'s. He has the corner room since Monday. Hasn\'t slept in the bed. I know, because I make it up."_ She goes back to her sorting. _"I keep books and I keep my eyes open. It is a small town, and not much gets past me."_'
      ],
      choices: [{ label: 'Step away from the desk', goto: 'hotel' }]
    },
    register_ok: {
      location: 'The Railhead Hotel', title: 'The Register',
      effects: [{ clue: 'register_kral' }],
      text: [
        'While Mrs. Lindqvist is busy with a telegram boy, you turn the ledger to the lamp. The June page is in a blunt carpenter\'s hand: _J. Kral, Chalet Crew. Rms 3 and 4. Back by Sept. 1. Hold rooms._ Under it, five more names in five different hands: _A. Pell. W. Pardee. E. Sorensen. D. Kittredge. L. Brannigan._',
        'In red pencil beside it, in Lindqvist\'s hand: _Held. Unclaimed._'
      ],
      choices: [{ label: 'Step away from the desk', goto: 'hotel' }]
    },
    register_fail: {
      location: 'The Railhead Hotel', title: 'The Register',
      text: [
        'Lindqvist\'s hand comes down flat on the ledger before you have read a line. _"That is not a public document."_ She slides it under the desk and goes back to her mail.'
      ],
      choices: [{ label: 'Step away from the desk', goto: 'hotel' }]
    },
    drummers_ok: {
      location: 'The Railhead Hotel', title: 'Commercial Men',
      effects: [{ clue: 'stage_short' }],
      text: [
        'You sit near the stove with a week-old paper and let your ears work.',
        '_"...shut. The railway pay house at Barr, shut on the third."_ _"Clerk gone?"_ _"Back to Spokane. Left his ledger with the storekeeper. I wanted a draft cashed, and that fellow says he just holds the book."_'
      ],
      choices: [{ label: 'Step away from the stove', goto: 'hotel' }]
    },
    drummers_fail: {
      location: 'The Railhead Hotel', title: 'Commercial Men',
      text: [
        'The drummers\' talk is sample cases, commissions and a railroad that cannot be trusted. You give it up.'
      ],
      choices: [{ label: 'Step away from the stove', goto: 'hotel' }]
    },
    teague_kral: {
      location: 'The Railhead Hotel', title: 'Greta Lindqvist',
      effects: [{ clue: 'kral_coats' }],
      text: [
        'You ask about the chalet crew. Greta Lindqvist\'s face changes. _"J. Kral and his boys. Good men, and regular as a clock. They left their winter coats in my storeroom in June, to be collected on the way down. They meant to be home before snow."_',
        'She shakes her head. _"They were to come down by the first. Nobody has come down. I haven\'t let those rooms, and I haven\'t sent for the company, and I don\'t know why I haven\'t."_',
        'She takes you through to the storeroom. Six heavy coats hang on pegs, and in every collar a name is pinned on a card: Kral, Pell, Pardee, Sorensen, Kittredge, Brannigan.'
      ],
      choices: [{ label: 'Step away from the desk', goto: 'hotel' }]
    },
    teague_kolb: {
      location: 'The Railhead Hotel', title: 'Greta Lindqvist',
      effects: [{ clue: 'kolb_newcomer' }],
      text: [
        'You say Kolb\'s name. The keys at her belt stop jingling. _"The telegraph man? Came in on a freight the last week in July. No trunk, no bag. Railroad says old Mr. Dawes retired. I knew Mr. Dawes thirty years, and he never once spoke of retiring."_',
        'She lowers her voice. _"Kolb has never taken a meal in my dining room, never a room, never so much as a glass of water. I have watched. Nobody does that. Nobody."_',
        '_"And when the express boy brings him a crate, he signs with one letter. K. Like he has no more name than that."_'
      ],
      choices: [{ label: 'Step away from the desk', goto: 'hotel' }]
    },

    /* ================================================================ LOCK-UP */
    lockup: {
      home: 'lockup',
      location: 'The Lock-up', title: 'The Lock-up',
      text: [
        'A squat log building with a single barred window and a stove too small for it. The deputy\'s desk stands just inside, with a ledger, a coffee pot and a shotgun in a rack. In the one cell, the man with the split lip sits on a cot with his hat over his eyes.',
        'The deputy, a tired woman with a tin star, is pouring coffee. She looks up without enthusiasm.'
      ],
      choices: s => [
        { label: 'Speak to the deputy', goto: 'burkett', sub: true, id: 'burkett', once: true },
        { label: 'Talk to the man in the cell', goto: 'prisoner', sub: true, id: 'prisoner', once: true },
        { label: 'Look over the deputy\'s ledger while she stokes the stove', goto: 'ledger', sub: true, id: 'ledger', once: true,
          check: { skill: 'Spot Hidden', pass: 'ledger_ok', fail: 'ledger_fail' } },
        { label: 'Show the deputy the reward poster', goto: 'burkett_cahill', requires: { item: 'poster' }, sub: true, id: 'burkett_cahill', once: true, tag: 'from your belongings' },
        { label: 'Slip the prisoner your bottle of Road rye', goto: 'prisoner_bottle', requires: { item: 'bottle' }, sub: true, id: 'prisoner_bottle', once: true,
          effects: [{ dropItem: 'bottle' }], check: { skill: 'Stealth', pass: 'prisoner_tell', fail: 'prisoner_caught' }, tag: 'from your belongings' },
        { label: 'Back to the street', goto: 'hub' }
      ]
    },
    burkett: {
      location: 'The Lock-up', title: 'Deputy Burkett',
      text: [
        'The deputy is Lyla Burkett, and she is plainly tired. _"Fight over whiskey. It\'s always whiskey. Montana\'s dry and every man in town is thirsty."_ She sets down the pot.',
        '_"County pays me for one man\'s worth of trouble,"_ she says. _"You\'ve come to help with the other?"_'
      ],
      choices: [{ label: 'Step away from the desk', goto: 'lockup' }]
    },
    burkett_cahill: {
      location: 'The Lock-up', title: 'Deputy Burkett',
      effects: [{ clue: 'burkett_cahill' }],
      text: [
        'She reads the poster, then reads it again. _"Cahill. I know the name. I don\'t know the face. Nobody does."_',
        '_"Man fitting that description bought a twist of tobacco at Barr in early August. Paid in silver dollars. Kept the reins in his left hand, so the fellow at the store told me. He rode north and he did not come back."_ She gives the poster back. _"A thousand dollars is a great deal of money. It is not enough. I would not go hunting him, friend."_'
      ],
      choices: [{ label: 'Step away from the desk', goto: 'lockup' }]
    },
    prisoner: {
      location: 'The Lock-up', title: 'The Man in the Cell',
      text: [
        'The man in the cell does not lift his hat. _"Don\'t know you. Don\'t want to. They\'ll turn me out at dawn, soon as the fine\'s paid, same as always."_',
        'He tips the hat back with one finger and eyes your coat. _"Unless you are carrying something that warms the bones. Then maybe I remember my manners."_'
      ],
      choices: [{ label: 'Step away from the bars', goto: 'lockup' }]
    },
    prisoner_tell: {
      location: 'The Lock-up', title: 'Loosened Tongue',
      effects: [{ clue: 'road_north' }],
      text: [
        'Burkett turns to the stove, and the bottle passes through the bars and vanishes into the man\'s shirt as though it had never been. He does not drink yet. He only closes his eyes. _"Road rye. God bless Ferrari\'s boys."_',
        'He pulls a long breath and keeps his voice under the stove\'s ticking. _"You want to know what the Road is, you won\'t hear it from Burkett. It starts at the southeast siding, after dark. Handcar down the line, boat over the water, and then north, clear to Canada. Nights the weather\'s right, a man can walk a load across and come home rich. Best pay in the county."_',
        'He looks at the dark window. _"Some of the boys that go don\'t come home. Nobody goes looking. Nobody says their names after."_'
      ],
      choices: [{ label: 'Step away from the bars', goto: 'lockup' }]
    },
    prisoner_caught: {
      location: 'The Lock-up', title: 'Caught Out',
      text: [
        'Burkett turns at the wrong moment, and her hand is on the bottle before it has cleared your coat. _"I\'ll have that."_ She sets it on the high shelf, out of reach of everyone.',
        '_"Don\'t insult me, friend. Don\'t insult the county."_ She does not arrest you. The man in the cell turns his face to the wall.'
      ],
      choices: [{ label: 'Step away from the bars', goto: 'lockup' }]
    },
    ledger_ok: {
      location: 'The Lock-up', title: 'The Ledger',
      effects: [{ clue: 'fines_paid' }],
      text: [
        'Burkett goes to the stove with her back to you. You turn the ledger toward the lamp. Page after page tells the same story: disorderly, possession, fighting, and beside each, in neat copperplate: _Fine paid. Released 6 a.m._',
        'The fines have been paid in cash, at dawn, by the same hand. Every line ends with the same signature: _M. Doyle_.'
      ],
      choices: [{ label: 'Step away from the desk', goto: 'lockup' }]
    },
    ledger_fail: {
      location: 'The Lock-up', title: 'The Ledger',
      text: [
        'The ledger is upside down, and before you have turned it, Burkett\'s chair creaks behind you. She closes the book without a word and sets the coffee pot on top of it.'
      ],
      choices: [{ label: 'Step away from the desk', goto: 'lockup' }]
    },

    /* ================================================================== EDGE */
    edge: {
      home: 'edge',
      location: 'North Edge of Town', title: 'The North Edge',
      text: [
        'The boardwalk ends at the last building, a blacksmith\'s shed shuttered for the night, and the town ends with it. Beyond lies a strip of stump-dotted pasture, and then the black wall of the pines. The water tower rises on your right, its iron ladder bolted to one leg and running up into the dark.',
        'The wind is loud here, and it is the only sound.'
      ],
      choices: s => [
        { label: 'Stand at the last building and look at the pines', goto: 'edge_look', sub: true, id: 'edge_look', once: true },
        { label: 'Close your eyes and listen to what is under the wind', goto: 'edge_listen', sub: true, id: 'edge_listen', once: true,
          check: { skill: 'Listen', pass: 'edge_listen_ok', fail: 'edge_listen_fail' } },
        { label: 'Climb the water tower ladder', goto: 'tower', requires: { item: 'gloves' }, sub: true, id: 'tower', once: true, tag: 'from your belongings' },
        { label: 'Sweep the treeline with your torch', goto: 'edge_torch', requires: { item: 'torch' }, sub: true, id: 'edge_torch', once: true,
          check: { skill: 'Spot Hidden', pass: 'torch_ok', fail: 'torch_fail' }, tag: 'from your belongings' },
        { label: 'Back to the street', goto: 'hub' }
      ]
    },
    edge_look: {
      location: 'North Edge of Town', title: 'The Pines',
      effects: [{ clue: 'silent_pines' }],
      text: [
        'You stand at the last building and look at the trees. It takes a while to work out what is wrong. In a forest at dusk there should be owls, a nighthawk, the tick of insects. There is nothing at all.',
        'The wind tears at your coat and whips dust off the cinders, and yet the trees a hundred yards away do not move. Not a branch.'
      ],
      choices: [{ label: 'Turn back to the tower', goto: 'edge' }]
    },
    edge_listen_ok: {
      location: 'North Edge of Town', title: 'Under the Wind',
      effects: [{ clue: 'ice_groan' }],
      text: [
        'You close your eyes and let the wind go through you, and listen beneath it. Far off, up the dark slope, a flat, hard crack rolls down, like a rifle shot on a frozen lake. It comes twice, and then is still.',
        'There is no lake on that slope. It is the eighth of September.'
      ],
      choices: [{ label: 'Turn back to the tower', goto: 'edge' }]
    },
    edge_listen_fail: {
      location: 'North Edge of Town', title: 'Under the Wind',
      text: [
        'The wind is too loud, and you hear nothing but the wind. You cannot shake the feeling that you are being listened to in return.'
      ],
      choices: [{ label: 'Turn back to the tower', goto: 'edge' }]
    },
    tower: {
      location: 'The Water Tower', title: 'From the Tower',
      effects: [{ clue: 'pale_path' }],
      text: [
        'The rungs are so cold that bare skin would stick to them, and you are glad of the gloves. You climb to the platform, where the wind is a living thing, and look back over Divide Junction laid out like a child\'s toy: the depot lamp, the yards, the stove smoke flattened along the tracks.',
        'Southeast of town, in the last red light, two men roll a handcar out of the siding, load it with something that takes both of them to lift, and pump away down the line. They light no lantern. Nobody has mentioned a train, or a handcar.'
      ],
      choices: [{ label: 'Climb down', goto: 'edge' }]
    },
    torch_ok: {
      location: 'North Edge of Town', title: 'Prints',
      sanCheck: { pass: 0, fail: '1', note: 'The torch dies when you point it at the trees.' },
      effects: [{ clue: 'prints_north' }],
      text: s => [
        'You click the torch on and sweep the beam across the last of the pasture: frost-stiff grass, cinders, a dead gopher. Then, crisp and deep in the hard ground, a line of boot prints rimmed in white.',
        'They do not come from the town. They simply begin, in the middle of open ground, and lead straight into the pines.',
        'You follow them to the edge of the trees. The torch dims as you point it between the trunks, flickers, and dwindles to a red thread. You do not go in.'
      ],
      choices: [{ label: 'Go back to the tower', goto: 'edge' }]
    },
    torch_fail: {
      location: 'North Edge of Town', title: 'Nothing Plain',
      text: [
        'You sweep the beam over stiff grass and cinders and find nothing you can put a name to. The battery is fine. You are simply not seeing it.'
      ],
      choices: [{ label: 'Go back to the tower', goto: 'edge' }]
    },

    /* ----------------------------------------------------------- LODGING */
    lodging: {
      location: 'Divide Junction', title: 'A Bed for the Night', time: 'Night',
      text: s => [
        'It is full night, and you are tired through to the bone. Pryce has left the matter of a bed to you, and the wind is not inclined to wait.',
        'You count your money. You have ' + fmt(s.cash) + '.'
      ],
      choices: s => [
        { label: 'A room at the Railhead Hotel ($1.25)', goto: 'night', cost: 125, effects: [{ flag: 'lodge_hotel' }], tag: 'private room' },
        { label: 'A cot at the section house (50¢)', goto: 'night', cost: 50, effects: [{ flag: 'lodge_bunk' }], tag: 'shared, drafty' },
        { label: 'A bench in the depot waiting room (free)', goto: 'night', effects: [{ flag: 'lodge_depot' }], tag: 'free, and watched' }
      ]
    },

    /* -------------------------------------------------------------- NIGHT */
    night: {
      location: 'Divide Junction', title: 'The Long Night', time: 'Night',
      text: s => {
        const p = [];
        if (s.flags.lodge_hotel) p.push('The Railhead Hotel is twelve rooms over a lobby and dining room, plain but clean. The summer guests have gone and the hotel closes within the week. The keeper, a stout woman named Greta Lindqvist with a ring of keys at her belt, shows you up by lamplight and asks nothing. _"Mr. Pryce\'s people,"_ she says. It is not a question. The walls are thin and the wind talks in them.');
        else if (s.flags.lodge_bunk) p.push('The section house cot smells of coal smoke, whiskey and unwashed wool. Rough men snore in the dark, and the wind finds every crack. Someone has left a lantern on the table turned down to a coal, and nobody speaks to you. In the corner, a man sleeps with his boots on and a bottle under the blanket.');
        else p.push('The depot waiting room is cold, and the bench is hard as a rail. Through the wicket you see the green-shaded lamp burn all night and the sounder chattering to itself. Kolb does not sleep. Once, you wake to find his eyes on you across the empty room, pale as water.');
        p.push('The wind rises as the hours go. Sleep does not come quickly.');
        if (has(s, 'clay_wed') && has(s, 'kolb_wire')) p.push('You turn the yellow form over in your mind. _Clay_, Wednesday. _Eleven_, tonight. _W_, a place, perhaps, though not one you know. The Road touches this town at the siding. You take out your watch. It is a little before eleven.');
        return p;
      },
      choices: s => [
        { label: 'Look out into the night', goto: 'window', id: 'window', once: true },
        { label: 'Slip out and watch the southeast siding', goto: 'eleven', requires: { clue: 'clay_wed' }, check: { skill: 'Stealth', pass: 'eleven_ok', fail: 'eleven_fail' }, id: 'eleven', once: true, tag: 'from your notebook' },
        { label: 'Try to sleep', goto: 'sleep', check: { skill: 'Luck', pass: 'sleep_ok', fail: 'sleep_fail' } }
      ]
    },
    window: {
      location: 'Divide Junction', title: 'The Window', time: 'Night',
      effects: [{ clue: 'pale_light' }],
      sanCheck: { pass: 0, fail: '1', note: 'You have no wish to see it again.' },
      text: s => [
        (s.flags.lodge_hotel ? 'You lift the edge of the curtain and look out.' : s.flags.lodge_bunk ? 'You ease up beside the cot, push aside the flour-sack curtain on the one small window and look out.' : 'You get up from the bench, step to the depot window and wipe a clear patch in the frosted glass. Kolb does not look up.') + ' The town is black. The yard lamps are out and the tracks shine like two wet knives.',
        has(s, 'pale_light')
          ? 'Far to the north, the pale light again, alone. It is a little farther on than before, as though it has somewhere to be. Down in the stockyard, six hundred cattle begin to bawl at once and stop, as though a door had closed. The light lingers on the pines, and goes out.'
          : 'Far to the north, one low pale light. It has no flame, and it does not flicker. It drifts toward the mountains, against the wind, and sinks behind the pines. In the stockyard six hundred cattle begin to bawl at once and stop, as though a door had closed.'
      ],
      choices: s => [{ label: curtainLabel(s), goto: 'night' }]
    },
    eleven_ok: {
      location: 'The Southeast Siding', title: 'Eleven O\'Clock', time: 'Night',
      effects: [{ clue: 'eleven_wagon' }],
      text: s => [
        'You slip out before eleven and pick your way southeast along the tracks, keeping to the lee of the water tower and the stacked cordwood.',
        'Just past the last lamp, section hands are setting milk cans down beside the handcar, ready for a later run. Nobody speaks above a whisper. The foreman, Ferrari, counts them on his fingers.',
        'Apart from them stands Ezra Kolb, an unlit lantern in his hand. He is not watching the cans. He looks north, checks his watch, and looks north again. Whatever he expects at eleven does not come.',
        s.flags.lodge_depot ? 'You are back on the bench before the wind changes. Through the wicket, Kolb\'s pencil keeps moving.' : 'You are back in your bed before the wind changes.'
      ],
      choices: s => [{ label: bedLabel(s), goto: 'night' }]
    },
    eleven_fail: {
      location: 'The Southeast Siding', title: 'Caught Out', time: 'Night',
      text: s => [
        'You are barely out of the lamplight when a gravel-flat voice says, _"Evening."_',
        'Red Magee, from the Divide House, stands against the cordwood with his hands in his pockets. _"Cold night for walking. I\'d take you back, if I was you. Town gets rough around eleven."_',
        'He does not lay a hand on you. He does not need to. He walks you all the way back to ' + (s.flags.lodge_depot ? 'the depot door' : 'your door') + ', and waits until it closes.'
      ],
      choices: s => [{ label: bedLabel(s), goto: 'night' }]
    },

    sleep_ok: {
      location: 'Divide Junction', title: 'Sleep', time: 'Night',
      effects: [{ flag: 'slept_well' }, { san: +2, note: 'Against the odds, you sleep soundly.' }],
      text: ['Somewhere past midnight the wind eases, and sleep takes you all at once, deep and dreamless, as though the night had decided to be kind.'],
      choices: [{ label: 'Wake before dawn', goto: 'morning' }]
    },
    sleep_fail: {
      location: 'Divide Junction', title: 'Sleep', time: 'Night',
      text: ['You doze in snatches and wake every time to the wind in the walls. Once you are certain that something has walked past the window. It has not. By the small hours you have stopped pretending.'],
      choices: [{ label: 'Wait for dawn', goto: 'morning' }]
    },

    /* ------------------------------------------------------------ MORNING */
    morning: {
      location: 'Divide Junction', title: 'Thursday, September 9th', time: 'Before dawn',
      end: true,
      text: s => [
        (s.flags.slept_well ? 'You wake before dawn to the sound of the wind in the eaves, rested, and the better for it.' : 'You sleep badly, and wake before dawn to the sound of the wind in the eaves.') + ' It has risen in the night, and there is a taste of iron in it. To the west, the first Chinook clouds are banked against the peaks like a far-off range, with a sullen red glow under them.',
        'By nine you will be sitting in the back room of the Divide House, across a table from Mr. Alden Pryce.',
        s.clues.length >= 6
          ? 'You know far more than you expected to at the end of your first evening, and you are not comforted by it.'
          : 'You know little enough, but you have begun.'
      ],
      choices: [
        { label: 'Begin again', goto: 'title', restart: true }
      ]
    }
  }
};

/* money helper */
function fmt(cents){ return '$' + (cents/100).toFixed(2); }
