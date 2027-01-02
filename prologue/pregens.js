/* ==========================================================================
   PRE-GENERATED INVESTIGATORS
   Everything that depends on who you play lives here. Load after story.js.
     PREGENS  id, name, role, law (asked about the badge on arrival), cash (starting money, in cents), skills
   CUSTOM   settings for the "Make your own" investigator (classes, skills, points)
     add()    puts extra choices into an existing scene
     who:     on a choice's requires, the id (or list of ids) that can see it
   ========================================================================== */
const PREGENS = {
  mary:  { name: 'Mary Spotted Elk', role: 'Former Agency police officer', cash: 800, item: 'own_letter', skills: { 'Luck': 50, 'Spot Hidden': 70, 'Listen': 70, 'Stealth': 55 } },
  nell:  { name: 'Dr. Eleanor "Nell" Hartigan', role: 'Range doctor', cash: 1900, item: 'own_bag', skills: { 'Luck': 45, 'Psychology': 65, 'Spot Hidden': 65, 'Persuade': 55 } },
  rourke:{ name: 'Jack "Dutch" Rourke', role: 'Gunslinger for hire', cash: 1200, item: 'own_colts', skills: { 'Luck': 55, 'Listen': 60 } },
  cora:  { name: 'Cora Bell', role: 'Railway detective', cash: 1600, item: 'own_credential', skills: { 'Luck': 50, 'Spot Hidden': 65, 'Persuade': 55 } },
  annie: { name: 'Annie Lindqvist', role: 'Cowgirl marksman', cash: 900, item: 'own_winchester', skills: { 'Luck': 45, 'Spot Hidden': 70 } },
  wake:  { name: 'Thomas Wake', role: 'Glacier County deputy', law: true, cash: 1000, item: 'own_star', skills: { 'Luck': 70 } },
  frank: { name: 'Frank Delacroix', role: 'Federal Prohibition officer', law: true, cash: 1400, item: 'own_commission', skills: { 'Luck': 55, 'Psychology': 55 } },
  ace:   { name: 'Silas "Ace" McCallum', role: 'Cowboy gambler', cash: 1300, item: 'own_deck', skills: { 'Luck': 50, 'Psychology': 60 } }
};

/* Each pre-gen's own item (goes into the notebook's Belongings on arrival). */
Object.assign(ITEMS, {
  own_letter:     { t: 'Dismissal letter from the Agency', d: 'A folded letter on Blackfeet Agency paper, thanking you for your service as an Agency police officer and regretting that the position has been discontinued. You have read it often enough to know it by heart.' },
  own_bag:        { t: 'Doctor\'s bag', d: 'Black cowhide, scarred by ten years of range roads. Forceps, carbolic, sutures, dressings, a little morphine, and the stethoscope your father gave you.' },
  own_colts:      { t: 'Paired Colt revolvers', d: 'A matched pair of .45 Colts in cross-draw holsters, the bluing worn silver at the edges. You are known for using both.' },
  own_credential: { t: 'Department of State credential', d: 'Special Agents\' Division, No. 0214, issued June 4, 1920, with the Chief Special Agent\'s signature. It opens doors that a Pinkerton card never did.' },
  own_winchester: { t: 'Winchester Model 94 carbine', d: 'The prize rifle from the Choteau rodeo, its stock worn smooth and its sights set true. You have not missed with it in a long while.' },
  own_star:       { t: 'Deputy\'s star and oath card', d: 'A tin star from the Glacier County sheriff\'s office and the card you signed when you were sworn. It still looks new.' },
  own_commission: { t: 'Treasury commission', d: 'A commission from the Treasury Department\'s Prohibition Unit in a leather folder, with your photograph and a raised seal.' },
  own_deck:       { t: 'Deck of cards', d: 'A worn Bicycle deck with one corner nicked on the ace of spades. It has sat in your breast pocket through more rooms than you would care to remember.' }
});

/* ---- "Make your own": what the form asks for ----
   Only some of these skills are ever rolled in the prologue. The rest are there
   so the form does not give the game away. Background (class) decides which
   pre-generated investigators' scenes a custom character can also use (see the
   `cls` option of scene() below). */
const CUSTOM = {
  pool: 315, min: 15, max: 75, step: 5,
  classes: [
    { group: 'Investigators & Street Smarts', list: [
      ['Private Investigator', 'Hired to find what other people would rather keep hidden.'],
      ['Police Detective', 'A shield, a notebook and a long habit of asking the second question.'],
      ['Journalist', 'You follow a story where it leads, and you remember every word.'] ] },
    { group: 'Academics & Occultists', list: [
      ['Professor', 'Lecture halls, footnotes and a mind that will not leave a puzzle alone.'],
      ['Antiquarian / Archaeologist', 'Old things, old places, and a feeling for what was buried on purpose.'],
      ['Occultist', 'You have read the books that the library keeps behind the desk.'] ] },
    { group: 'Support & Socialites', list: [
      ['Doctor of Medicine', 'You have sat with the sick and the frightened, and you notice what bodies give away.'] ] }
  ],
  law: ['Police Detective'],                    /* classes that carry a badge */
  cash: {                                       /* starting money by background, in cents */
    'Doctor of Medicine': 1900, 'Professor': 1700, 'Antiquarian / Archaeologist': 1500,
    'Private Investigator': 1400, 'Police Detective': 1200, 'Journalist': 1100, 'Occultist': 1000
  },
  skills: [
    ['Spot Hidden', 'The small detail everyone else walks past'],
    ['Listen',      'The conversation at the next table'],
    ['Psychology',  'Knowing when someone is lying, or frightened'],
    ['Persuade',    'Bringing a stranger round to your side'],
    ['Stealth',     'Moving through a place unseen and unheard'],
    ['Library Use', 'Records, archives and old newspapers'],
    ['Ride',        'Staying in the saddle on a bad horse']
  ]
};
const CLS = { police: ['Police Detective'], doctor: ['Doctor of Medicine'], pi: ['Private Investigator'] };

/* ---- clues only one investigator can find ---- */
Object.assign(CLUES, {
  mary_joseph: { who: 'mary', w: 'Stockyard', t: 'Joseph Many Guns was turned back at the gate', d: 'His last haul to the chalet camp was the last day of August. The camp was packing, the foreman would not let him past, and one watchman stayed behind.' },
  mary_tracks: { who: 'mary', w: 'North Edge', t: 'Heavy loads have been coming down, not going up', d: 'Deep wheel and sidecar ruts run from the southeast siding to the wagon road. The loaded tracks come in toward town.' },
  mary_bench:  { who: 'mary', w: 'Stockyard', t: 'The animals are facing the chalet bench', d: 'Not simply north. Every head points to one place, the bench where the chalet is rising, ground my people kept from use.' },
  mary_police: { who: 'mary', w: 'Lock-up', t: 'Crates by night through Barr', d: 'Burkett says there are too few officers to watch Barr, and that heavy crates go through it after dark.' },
  mary_bay:    { who: 'mary', w: 'Livery', t: 'Limestone grit in the bay\'s hooves', d: 'Pale grit packed hard under the shoes. This horse came down off the high limestone, not off the prairie.' },
  mary_light:  { who: 'mary', w: 'Night', t: 'The light moves against the wind', d: 'Marsh fire drifts with the air. A lantern bobs with a walker. This did neither.' },
  doc_wrists:  { who: 'nell', w: 'Lock-up', t: 'Rope burns on the prisoner', d: 'His palms and wrists are raw from hauling. Bottles in straw do not weigh that much.' },
  doc_hand:    { who: 'nell', w: 'Siding', t: 'Frostbite in a warm week', d: 'The young handcar man\'s fingers are frostbitten. He got it lifting a small crate marked with a spiral.' },
  doc_kolb:    { who: 'nell', w: 'Depot', t: 'Kolb\'s calm is an act', d: 'His pulse was racing under a still face, and his fingertips are nipped white.' },
  doc_crane:   { who: 'nell', w: 'Depot', t: 'Dr. Crane\'s recent patients', d: 'Crane has been stitching men with burns and rope scars who give false names and pay cash.' },
  doc_drover:  { who: 'nell', w: 'Divide House', t: 'Where the light went', d: 'Once his thumb was dressed, the drover drew it: the light was headed for the high bench above St. Mary.' },
  pardee_cousin:{ who: ['rourke', 'wake', 'annie'], cls: CLS.police, w: 'Depot, Store or Hotel', t: 'Walt Pardee is Cahill\'s cousin', d: 'Pardee, of Amarillo, is on the chalet crew. In my line of work it is well known that Bryce Cahill has a cousin by that name. Someone got Cahill up here, and a cousin on the crew is how.' },
  gun_cahill:  { who: 'rourke', w: 'Depot', t: 'How Cahill works', d: 'Cahill takes the high ground, gives one warning, and never works without a lead or a connection. Someone got him up here. Someone who knew how to reach him.' },
  gun_strangers:{ who: 'rourke', w: 'Divide House', t: 'The strangers were hired guns', d: 'Magee says they wore their holsters low and were hunting a Texan on a pale horse. Road men, sent after someone.' },
  cora_waybill:{ who: 'cora', w: 'Depot', t: 'RR waybills to Chicago', d: 'Company waybills for curio crates, shipper H. Wren, each with a small "RR" in the corner. Some have a spiral too.' },
  annie_rope:  { who: 'annie', w: 'Livery', t: 'The bay broke loose from a tie', d: 'The reins snapped against a fixed knot. Someone tied that horse up and never came back for it.' },
  annie_range: { who: 'annie', w: 'Night', t: 'The light is far off and large', d: 'Judging it like a long shot: it is miles out, headed for the high bench, and far bigger than any lamp.' },
  ace_cards:   { who: 'ace', w: 'Divide House', t: 'Talk at the card table', d: 'Fallon says a handcar went up the line unlit two nights ago. A cattle buyer says Road whiskey just got cheap: more is coming.' },
  wake_wed:    { who: 'wake', w: 'Lock-up', t: 'Wednesdays at the southeast siding', d: 'Burkett admits she has been advised to stay away from the southeast siding on Wednesday nights. Today is Wednesday.' },
  fed_cans:    { who: 'frank', w: 'Depot', t: 'An empty crate marked with a spiral', d: 'Rye in the milk cans. Behind them, an empty curio crate marked RR with a spiral beside it. Whatever it held was not whiskey.' },
  fed_maggie:  { who: 'frank', w: 'Divide House', t: 'Maggie\'s supplier', d: 'Faced with my commission, Maggie said the Rudd outfit fills her back room, and asked me to leave her living alone.' }
});

/* ---- helpers ---- */
function add(id, list) {
  const n = STORY.nodes[id], old = n.choices;
  n.choices = s => {
    const base = (typeof old === 'function' ? old(s) : old || []).slice();
    base.splice(base.length - 1, 0, ...list);   // keep "step away" last
    return base;
  };
}
/* one extra scene plus the choice that leads to it
   who      the pre-gen id who sees it
   o.cls    (optional) custom-character classes that may also use it
   o.clsLabel / o.textCls   (optional) wording for the custom version */
function scene(from, nodeId, who, label, o) {
  const extra = Object.assign({}, o.action ? { sub: true } : {}, o.show ? { effects: [{ flag: 'badge_out' }], tag: 'your badge becomes known' } : {});
  const base = { goto: nodeId, id: nodeId, once: true };
  const list = [Object.assign({ label }, base, extra, { requires: Object.assign({ who }, o.requires) })];
  if (o.cls) {
    list.push(Object.assign({ label: o.clsLabel || label }, base, extra, { requires: Object.assign({ cls: o.cls }, o.requires) }));
    (o.clues || []).forEach(c => { if (CLUES[c] && CLUES[c].who) CLUES[c].cls = o.cls; });
  }
  add(from, list);
  const back = o.back || 'Go on', to = o.to || from;
  STORY.nodes[nodeId] = { location: o.location, title: o.title, time: o.time,
    effects: (o.clues || []).map(c => ({ clue: c })),
    text: o.textCls ? (s => s.pregen === 'custom' ? o.textCls : o.text) : o.text,
    choices: typeof back === 'function' ? (s => [{ label: back(s), goto: to }]) : [{ label: back, goto: to }] };
}

/* ---- choosing who you are ---- */
STORY.nodes.title.choices = [{ label: 'Choose your investigator', goto: 'choose' }];
STORY.nodes.choose = {
  location: 'Rum Road', title: 'Who stepped off the train?', time: 'Dusk',
  text: ['Play the investigator you will bring to the table. Who you are changes what you can do tonight.'],
  choices: Object.keys(PREGENS).map(id => ({ label: PREGENS[id].name + ', ' + PREGENS[id].role, goto: 'arrival', effects: [{ pregen: id }, { item: PREGENS[id].item }] }))
    .concat([{ label: 'Make your own investigator', goto: 'create', tag: 'your own' }])
};
STORY.nodes.create = {
  location: 'Rum Road', title: 'Make Your Own Investigator', time: 'Dusk',
  form: true,
  text: ['Give your investigator a name, a background and a few strengths. A background may open doors tonight that a stranger would find shut.'],
  choices: [{ label: 'Back to the list of investigators', goto: 'choose' }]
};
STORY.nodes.arrival.choices = s => [{ label: 'Walk into town', goto: (window.investigator(s) || {}).law ? 'badge' : 'hub' }];
STORY.nodes.badge = {
  location: 'Divide Junction, Montana', title: 'Your Badge', time: 'Dusk',
  text: ['A town on the take notices a badge. Worn openly, it will shut some mouths for the night. In your pocket, it can come out when you choose, and once shown it stays known.'],
  choices: [
    { label: 'Pin it where it shows', goto: 'hub', effects: [{ flag: 'badge_out' }, { flag: 'badge_pinned' }] },
    { label: 'Keep it in your pocket', goto: 'hub' }
  ]
};

/* A visible badge shuts these choices for everyone who wears one. */
['bunk:buy_rye', 'magee:magee_pay', 'magee:magee_bottle', 'magee:magee_road', 'lockup:prisoner_bottle', 'dh:maggie_road', 'livery:hostler_drink'].forEach(k => {
  const [node, cid] = k.split(':'), n = STORY.nodes[node], old = n.choices;
  n.choices = s => (typeof old === 'function' ? old(s) : old).map(c =>
    c.id === cid ? Object.assign({}, c, { requires: Object.assign({}, c.requires, { notFlag: 'badge_out' }) }) : c);
});
const dhText = STORY.nodes.dh.text;
STORY.nodes.dh.text = s => !s.flags.badge_out ? dhText(s) : dhText(s).concat(s.flags.badge_pinned
  ? 'Talk drops as your badge catches the lamplight. It does not entirely start up again.'
  : 'Word has got round town that you carry a badge. Talk drops as you come in, and does not entirely start up again.');

/* ================================================================ MARY */
scene('bunk', 'm_joseph', 'mary', 'Greet the hauler watering his mules', { action: true, clues: ['mary_joseph'], location: 'Stockyard', title: 'Joseph Many Guns', back: 'Leave him to his mules',
  text: ['He is about fifty-five, grave and dry-humored, and he hauls for the Great Northern. He looks you over, then asks after people you both know in Browning. Only then does he talk about work.',
    '_"Took my last load up the end of August. Season closed, camp packing. That foreman met me at the gate. Would not let me past, and me hauling for him all summer. One watchman was staying on. I left the crates and came down."_',
    '_"You are going up there."_ It is not a question. _"That ground was let alone for a long time. Go carefully."_'] });
scene('edge', 'm_tracks', 'mary', 'Read the ground where the boardwalk ends', { action: true, clues: ['mary_tracks'], location: 'North Edge of Town', title: 'What the Ground Says', back: 'Turn back to the tower',
  text: ['You crouch with the last light low across the dirt, where shadows show the most. Boot prints go out toward the siding in pairs, and fewer come back.',
    'Beside them run wheel and sidecar ruts, shallow going out, deep coming in. Whatever comes up from the siding at night is heavy.'] });
scene('herd', 'm_herd', 'mary', 'Take a sight line along their heads', { clues: ['mary_bench'], location: 'Stockyard', title: 'One Place', back: 'Step away from the fence', to: 'bunk',
  text: ['You stand behind one steer, then another, and line up each head against the skyline. The lines do not run side by side. They meet.',
    'They meet on the high bench above St. Mary Lake. Your people left that ground alone for generations. The railroad is building a hotel on it.'] });
scene('burkett', 'm_burkett', 'mary', 'Talk to him as one officer to another', { cls: CLS.police, clsLabel: 'Talk to him as one officer to another', textCls: ['You tell him you carry a detective\'s shield. She pours a second cup without being asked.', '_"Then you know how thin the law runs out here. Nobody can watch Barr. Crates go through it after dark, heavy ones. And a pale, left-handed Texan bought tobacco there in August and rode north. Nobody on either side of the line wants to be the one to stop him."_'], clues: ['mary_police', 'burkett_cahill'], location: 'The Lock-up', title: 'Shop Talk', back: 'Step away from the desk', to: 'lockup',
  text: ['You tell him you wore the Agency police badge at Browning. She pours a second cup without being asked.',
    '_"Then you know how few there are to watch Barr. Crates go through there after dark, heavy ones. And a pale, left-handed Texan bought tobacco there in August and rode north. Nobody on either side of the line wants to be the one to stop him."_'] });
scene('livery', 'm_bay', 'mary', 'Check the feet of the riderless bay', { action: true, clues: ['mary_bay', 'bay_gelding'], location: 'The Livery Barn', title: 'The Bay\'s Hooves', back: 'Step back into the aisle',
  text: ['You speak to the bay softly until he lets you lift a foot. The barn is warm, but the hair on his legs is stiff and cold.',
    'Packed under the shoe is pale limestone grit. The prairie did not give him that. He came down from the high bench, where the chalet crew has been working.'] });
scene('window', 'm_light', 'mary', 'Check the light against the wind', { clues: ['mary_light'], location: 'Divide Junction', title: 'Against the Wind', time: 'Night', back: curtainLabel, to: 'night',
  text: ['You watch the smoke from the section house stovepipe, then the light. The smoke lies flat toward the south. The light goes north, steadily, into the teeth of it.'] });

/* ================================================================ NELL */
scene('lockup', 'n_lip', 'nell', 'Offer to stitch the prisoner\'s split lip', { cls: CLS.doctor, action: true, clues: ['doc_wrists', 'road_north'], location: 'The Lock-up', title: 'Three Stitches', back: 'Pack your bag',
  text: ['Burkett is glad to have it done for free. You clean the lip and turn the man\'s hands to the lamp. Palms torn, wrists burned by rope.',
    'A patient will tell a doctor what he will not tell a deputy. _"It\'s the Road, Doc. Southeast siding after dark, handcar, boat, then north. Loads got heavier this month. Some of the fellows that go don\'t come back."_'] });
scene('handcar', 'n_hand', 'nell', 'Ask to see the young man\'s bandaged hand', { cls: CLS.doctor, clues: ['doc_hand'], location: 'The Siding', title: 'White Fingers', back: 'Tie off the dressing', to: 'handcar',
  text: ['You hold up your bag. He hesitates, then the ache wins and he unwinds the rag. The first two fingers are white and blistered. It is frostbite, after a week of mild afternoons.',
    '_"Little crate. Had a curly mark on it,"_ he says, drawing a spiral in the air. His partner tells him to shut his mouth.'] });
scene('kolb_talk', 'n_pulse', 'nell', 'Hold the handshake and find his pulse', { cls: CLS.doctor, clues: ['doc_kolb'], location: 'Great Northern Depot', title: 'Under the Wrist', back: 'Let go of his hand', to: 'kolb_talk',
  text: ['Two fingers slide to his wrist, an old habit. His face is perfectly still. His pulse is galloping. The tips of his fingers are nipped white.',
    'He takes his hand back a little too quickly.'] });
scene('depot', 'n_crane', 'nell', 'Call on Dr. Crane in the first-aid room', { cls: CLS.doctor, action: true, clues: ['doc_crane'], location: 'Great Northern Depot', title: 'A Colleague', back: 'Go back to the depot floor',
  text: ['Dr. Amelia Crane is packing gauze between calls, and brightens at the sight of another physician.',
    '_"Burns and rope scars, three or four men this month. Not one gave a name I believed. All paid cash."_ She snaps her bag shut. _"If you go north, take more dressings than you think you need."_'] });
scene('piano', 'n_thumb', 'nell', 'Change the drover\'s dirty thumb bandage', { cls: CLS.doctor, clues: ['doc_drover'], location: 'The Divide House', title: 'The Drover\'s Thumb', back: 'Look around the room', to: 'dh',
  text: ['While you dress the thumb, the boy forgets to be careful. With his good hand he draws the skyline in spilled coffee, then a line climbing it.',
    '_"Right up there. Onto that flat shelf above St. Mary, Doc, all by itself. Wasn\'t any lantern."_'] });

/* ============================================================== OTHERS */
scene('board', 'r_cahill', 'rourke', 'Think about how you would work, in his boots', { clues: ['gun_cahill'], location: 'Great Northern Depot', title: 'Professional Courtesy', back: 'Go back to the depot floor', to: 'depot',
  text: ['You have heard of Cahill the way men in your trade hear of one another. He likes height. He gives one warning. He does not shoot for nothing, and he does not dig for gold. If he is here, someone got him here. Someone who knew how to reach him.'] });
scene('magee', 'r_magee', 'rourke', 'Let him see how you wear your gun', { clues: ['gun_strangers', 'strangers'], location: 'The Divide House', title: 'Two of a Kind', back: 'Step away', to: 'dh',
  text: ['Magee\'s eyes drop to your holster and come up friendlier. _"Had two fellers in last week wore theirs like that. Wanted a grey rider, a Texan. Didn\'t ask was he well. Asked where he sleeps."_'] });
scene('depot', 'c_waybill', 'cora', 'Show your company card and ask for the waybills', { cls: CLS.pi, clsLabel: 'Show your license and ask about the waybills', textCls: ['The express clerk reads _Private Investigator_ and frowns. You add that Mr. Pryce of the Great Northern sent for you, and he stands a little straighter. He gives you the book and the room.', 'Sealed milk cans for a dairy in Browning, smelling faintly of rye. And a run of waybills for curio crates, shipper H. Wren, each marked _RR_. Beside a few, someone has drawn a spiral.'], action: true, clues: ['cora_waybill', 'milk_cans'], location: 'Great Northern Depot', title: 'Company Business', back: 'Go back to the depot floor',
  text: ['The express clerk reads _Great Northern, Special Agent_ and stands a little straighter. He gives you the book and the room.',
    'Sealed milk cans for a dairy in Browning, smelling faintly of rye. And a run of waybills for curio crates, shipper H. Wren, each marked _RR_. Beside a few, someone has drawn a spiral.'] });
scene('hotel', 'c_register', 'cora', 'Tell Mrs. Lindqvist you are on railway business', { cls: CLS.pi, clsLabel: 'Tell Mrs. Lindqvist you are here on Mr. Pryce\'s business', action: true, clues: ['register_kral', 'kral_coats'], location: 'The Railhead Hotel', title: 'The Books', back: 'Step away from the desk',
  text: ['She turns the ledger around herself. _"Rooms three and four. J. Kral, A. Pell, W. Pardee, E. Sorensen, D. Kittredge, L. Brannigan. Back by the first. Held, unclaimed. Their winter coats are still in my storeroom."_'] });
scene('livery', 'a_bay', 'annie', 'Go into the stall and settle the riderless bay', { action: true, clues: ['annie_rope', 'bay_gelding'], location: 'The Livery Barn', title: 'Easy, Now', back: 'Step back into the aisle',
  text: ['You have gentled worse. The bay lets you run a hand down his neck and look over the tack hung beside him. The reins are snapped short against a hard knot.',
    'He was tied somewhere, and something frightened him enough to break free. Nobody came to untie him.'] });
scene('window', 'a_range', 'annie', 'Judge the distance as you would for a shot', { clues: ['annie_range'], location: 'Divide Junction', title: 'Long Range', time: 'Night', back: curtainLabel, to: 'night',
  text: ['You line the light up with the window frame and hold still. It is miles off, headed for the high bench, and to show that large at that range it would have to be as big as a barn door.'] });
scene('dh', 'ace_game', 'ace', 'Sit in on the card game in the back', { action: true, clues: ['ace_cards', 'roadrye'], location: 'The Divide House', title: 'Five-Card Draw', back: 'Cash in and stand up',
  text: ['You lose two small hands on purpose and everyone loves you. Tess Fallon says a handcar went up the line unlit two nights ago. _"Road business,"_ she says, and shuts her mouth.',
    'The cattle buyer grumbles happily that Road rye has come down in price this week. Somebody has plenty on the way.'] });
scene('maggie', 'ace_read', 'ace', 'Raise her a question about "road rye"', { clues: ['maggie_road'], location: 'The Divide House', title: 'Her Tell', back: 'Step away', to: 'dh',
  text: ['You drop the words lightly and watch the rag, not the face. It stops for half a beat. She knows what the Road is, and she knows you saw.'] });
scene('lockup', 'w_badge', 'wake', 'Show Burkett your deputy\'s badge', { cls: CLS.police, clsLabel: 'Show Burkett your detective\'s badge', textCls: ['Burkett looks at the badge, and at the city stamped on it. She slides the ledger across: liquor arrests, each fine paid at dawn by _M. Doyle_.', '_"Since we are in the same line. I\'ve been advised to stay clear of the southeast siding Wednesday nights. I take the advice."_'], action: true, show: true, clues: ['wake_wed', 'fines_paid'], location: 'The Lock-up', title: 'Brother Officer', back: 'Step away from the desk',
  text: ['Burkett looks at the badge, and at how new it is. She slides the ledger across: liquor arrests, each fine paid at dawn by _M. Doyle_.',
    '_"Since you\'ll be learning the job. I\'ve been advised to stay clear of the southeast siding Wednesday nights. I take the advice."_'] });
scene('hostler', 'w_hostler', 'wake', 'Show your badge and ask about strange horses', { cls: CLS.police, clsLabel: 'Show your badge and ask about strange horses', show: true, clues: ['strangers_gone'], location: 'The Livery Barn', title: 'County Business', back: 'Step back into the aisle', to: 'livery',
  text: ['Nystrom squints at the badge and shrugs. _"Two strangers. Paid a week ahead, then walked out southeast along the tracks at night with packs and rifles. Horses are still here."_'] });
scene('depot', 'f_cans', 'frank', 'Show your commission and have a milk can opened', { action: true, show: true, clues: ['fed_cans', 'milk_cans'], location: 'Great Northern Depot', title: 'Federal Business', back: 'Go back to the depot floor',
  text: ['The clerk reads the card twice and fetches a pry bar. Rye, and plenty of it. Behind the cans sits an empty curio crate, packed with straw that is stiff with frost. On the lid: _RR_, and beside it a spiral.',
    'By the time you straighten up, the boy who sweeps the platform is running for town.'] });
scene('maggie', 'f_maggie', 'frank', 'Lay your commission on the bar', { show: true, clues: ['fed_maggie', 'maggie_road'], location: 'The Divide House', title: 'Cards on the Bar', back: 'Put it away', to: 'dh',
  text: ['Maggie reads it without touching it. The piano stops. _"The Rudd outfit fills my back room, and it all comes up the Road. That\'s all you get, and I\'ve a living to make."_'] });


/* ---- recognition: some investigators know the name Pardee ----
   Anyone who travels in rough company knows Bryce Cahill has a cousin called
   Walt Pardee. When one of them reads the crew's names, they place it. */
function recognize(nodeId) {
  const n = STORY.nodes[nodeId], old = n.text;
  n.effects = (n.effects || []).concat([{ clue: 'pardee_cousin', if: { who: ['rourke', 'wake', 'annie'], cls: CLS.police } }]);
  const full = {
    rourke: 'Pardee, of Amarillo. You know the name, and it takes a moment to place it. A quiet young man who went north for steady wages, and a cousin on his mother\'s side to Bryce Cahill. You heard it across a poker table in the Panhandle, years ago.',
    wake:   'Pardee, Amarillo, Texas. You read the wanted circulars on the sheriff\'s wall until you could recite them, and Cahill\'s bulletin lists one known kin: a cousin, W. Pardee, of Amarillo. Your mouth goes dry.',
    annie:  'Pardee. On the rodeo circuit you hear about everyone. A Walt Pardee of Amarillo used to ride broncs at the Fort Worth show, and bragged about his cousin Bryce, the one the law wanted. It is not a common name.',
    police: 'Pardee, Amarillo. You handled a circular once that listed Cahill\'s known kin: a cousin, W. Pardee, of Amarillo. It is not a common name.'
  };
  const echo = 'Pardee again. Cahill\'s cousin.';
  n.text = s => {
    const base = (typeof old === 'function' ? old(s) : old).slice();
    const key = s.pregen === 'custom' ? (s.custom && CLS.police.includes(s.custom.cls) ? 'police' : null) : (full[s.pregen] ? s.pregen : null);
    if (!key) return base;
    return base.concat(s.fresh.includes('pardee_cousin') ? full[key] : echo);
  };
}
['express_ok', 'store_crew', 'register_ok', 'teague_kral'].forEach(recognize);


/* ---- a line of arrival text just for each pre-gen (custom characters skip it) ---- */
const ARRIVE = {
  mary:  'In your coat pocket the Agency\'s dismissal letter crackles when you move, and you wonder whether this town will see a badge in you, or only the woman who lost one.',
  nell:  'You shift the doctor\'s bag to your other hand, its weight a comfort, and hope that whatever waits at the end of this line needs a physician more than it needs a coroner.',
  rourke:'Your hands drift to the worn butts of the paired Colts, a habit from a hundred towns that looked just like this one, and you wonder who is paying to keep this one quiet.',
  cora:  'You run a thumb over the credential in your breast pocket. A railroad that sends for a detective by telegram has already decided it has a problem it would rather not name.',
  annie: 'You settle the Winchester\'s strap on your shoulder and judge the distances without meaning to: the water tower, the tree line, the black shoulder of the ridge. It is a rodeo habit, and depending on how things go, a useful one here as well.',
  wake:  'The tin star is so new that it has not yet taken the shape of your pocket, and you hope nobody in town asks how it feels to wear a badge that has never been tested.',
  frank: 'You have spent years learning how a town smells when it is hiding something, and Divide Junction has that feel. You keep your commission where no one can see it.',
  ace:   'You tap the deck in your breast pocket, wondering how many in this town play cards for the money and how many play them for the talking.'
};
(function () {
  const n = STORY.nodes.arrival, old = n.text, at = 'The desolate moment';
  n.text = s => {
    const base = (typeof old === 'function' ? old(s) : old).slice();
    const line = ARRIVE[s.pregen];              // undefined for a custom character
    if (!line) return base;
    const i = base.findIndex(p => p.includes(at));
    base.splice(i < 0 ? base.length : i + 1, 0, '>' + line);
    return base;
  };
})();
