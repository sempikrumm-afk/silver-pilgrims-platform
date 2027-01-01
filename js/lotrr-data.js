(function () {
  "use strict";

  const SKILLS = [
    ["acrobatics","dex","Acrobatics"],["animalHandling","wis","Animal Handling"],
    ["athletics","str","Athletics"],["deception","cha","Deception"],
    ["explore","wis","Explore"],["hunting","wis","Hunting"],
    ["insight","wis","Insight"],["intimidation","cha","Intimidation"],
    ["investigation","int","Investigation"],["medicine","int","Medicine"],
    ["nature","int","Nature"],["oldLore","int","Old Lore"],
    ["perception","wis","Perception"],["performance","cha","Performance"],
    ["persuasion","cha","Persuasion"],["riddle","int","Riddle"],
    ["sleightOfHand","dex","Sleight of Hand"],["stealth","dex","Stealth"],
    ["travel","wis","Travel"]
  ];

  const SKILL_DESCS = {
    acrobatics:"Stay on your feet in tricky situations—balancing on narrow ledges, tumbling, dodging falls, and escaping grapples.",
    animalHandling:"Calm frightened ponies and horses, guide mounts over rough ground, and read the mood of beasts.",
    athletics:"Physical power and endurance: climbing cliffs, swimming rivers, leaping gaps, forcing doors, and grappling or shoving foes.",
    deception:"Bluff, disguise yourself, tell convincing falsehoods, and hide your true intentions from foes.",
    explore:"Find paths through trackless wilds, read terrain, avoid getting lost, and resolve Scout events during Journeys.",
    hunting:"Track creatures across the wild, set snares, forage food on the road, and resolve Hunter events during Journeys.",
    insight:"Read body language, sense hidden motives, and tell when someone in council or on the road is lying.",
    intimidation:"Overawe foes with grim presence, fierce bearing, or sharp threats.",
    investigation:"Search rooms for hidden catches, inspect runes and clues, and piece together mysteries.",
    medicine:"Tend wounds, diagnose poisons or Shadow-sickness, and stabilize dying companions (uses Intelligence in LOTR 5E).",
    nature:"Recall lore of beasts, plants, herbs, weather, and the seasons of Middle-earth.",
    oldLore:"Remember ancient songs, genealogies, forgotten kingdoms, and legends of the Elder Days.",
    perception:"Spot ambushers, distant riders, subtle sounds, and hidden dangers—also sets Passive Perception and Look-out Journey checks.",
    performance:"Move listeners with song, poetry, harp, or storytelling around the hearth.",
    persuasion:"Win trust in council, negotiate fairly, and rally wavering hearts with honest words.",
    riddle:"Speak in careful hints, solve ancient riddles, and match wits without giving away secrets.",
    sleightOfHand:"Pick locks or pockets quietly, palm small items, and perform nimble fingerwork.",
    stealth:"Slip unseen and unheard past Orc-patrols, watchtowers, and wild beasts.",
    travel:"Know Middle-earth’s roads, weather, and pace; used by the Company’s Guide for Journey Pathfinding checks."
  };

  const TOOL_DESCS = {
    "Brewer’s supplies":"Used to brew ales and meads, judge the quality of casks, and detect spoiled or poisoned drink.",
    "Calligrapher’s supplies":"Used for fine lettering, copying manuscripts, forging or verifying seals, and identifying scripts.",
    "Carpenter’s tools":"Used to build, reinforce, or repair timber structures, doors, carts, and wooden boats.",
    "Cartographer’s tools":"Used to read and draw maps; a Guide may also use Cartographer’s tools for Journey Pathfinding checks.",
    "Cobbler’s tools":"Used to mend boots and leather footwear for long marches—keeping travellers moving comfortably.",
    "Cook’s utensils":"Used to prepare hearty camp meals from road rations and judge whether unfamiliar food is safe. Bardings can prepare Cram rations during a Fellowship Phase.",
    "Glassblower’s tools":"Used to shape glass and inspect lenses, bottles, or fragile relics.",
    "Herbalism kit":"Used to identify healing plants, prepare remedies and poultices, and tend sickness or poison. Create Prof Bonus herbal remedies each Fellowship Phase.",
    "Jeweller’s tools":"Used to appraise gems, spot flaws or secret settings, and work gold, silver, and precious stones.",
    "Land vehicles":"Proficiency with driving, hitching, and steering carts, wagons, and pack-sleds over rough roads.",
    "Leatherworker’s tools":"Used to craft and repair hides, harnesses, quivers, scabbards, and leather armour.",
    "Mason’s tools":"Used to work stone, spot hidden stonework joints or weak walls, and judge ancient Dwarven or Númenórean ruins.",
    "Musical instrument of choice":"Used to play music (with Performance) to lift spirits in camp, earn hospitality, or pass tidings in song.",
    "Navigator’s tools":"Used to chart courses by stars and landmarks; a Guide may also use Navigator’s tools for Journey Pathfinding checks.",
    "Painter’s supplies":"Used to sketch landmarks, paint banners or shields, and capture likenesses from memory.",
    "Pipes":"Proficiency with smoking-pipes and Pipe-weed lore—spend 1 pipe-weed use and 1 hour smoking to gain Inspiration (1/Long Rest).",
    "Potter’s tools":"Used to shape clay vessels and identify the age and origin of pottery shards in ruins.",
    "Smith’s tools":"Used to forge, sharpen, and repair metal weapons, armour, horseshoes, and iron locks.",
    "Thieves’ tools":"Used to pick locks, disarm traps, and open delicate catches quietly without forcing them.",
    "Water vehicles":"Proficiency with rowing, steering, and sailing river-boats, skiffs, and Elven or Gondorian ships.",
    "Weaver’s tools":"Used to weave cloth, mend cloaks and sails, and inspect fine textiles.",
    "Woodcarver’s tools":"Used to carve wooden fittings, repair bows and arrows, and shape staves or small tokens.",
    "Gaming set of choice":"Proficiency with traditional tabletop games (Chess, Bowls, Darts, or Quoits)—useful for reading opponents and passing quiet evenings."
  };

  const INSTRUMENTS = ["Clarinet","Drum","Fiddle","Flute","Harp","Horn","Trumpet","Viol"];
  const GAMING_SETS = ["Chess","Bowls","Darts","Quoits"];
  const ALL_TOOLS = [
    "Brewer’s supplies","Calligrapher’s supplies","Carpenter’s tools","Cartographer’s tools",
    "Cobbler’s tools","Cook’s utensils","Glassblower’s tools","Herbalism kit","Jeweller’s tools",
    "Land vehicles","Leatherworker’s tools","Mason’s tools","Musical instrument of choice",
    "Navigator’s tools","Painter’s supplies","Pipes","Potter’s tools","Smith’s tools",
    "Thieves’ tools","Water vehicles","Weaver’s tools","Woodcarver’s tools","Gaming set of choice"
  ];

  const WEAPONS = {
    "Axe":{name:"Axe",category:"Weapon",cost:"5 s",qty:1,load:3,damage:"1d6",ability:"str",range:"5 ft.",properties:"Simple, Versatile (1d8)",desc:"A stout single-bladed woodman’s or traveller’s axe; deals 1d8 slashing when gripped in two hands."},
    "Club":{name:"Club",category:"Weapon",cost:"1 c",qty:1,load:2,damage:"1d4",ability:"str",range:"5 ft.",properties:"Simple, Light",desc:"A sturdy oaken cudgel or stout branch; light enough to wield in an off-hand."},
    "Great Club":{name:"Great Club",category:"Weapon",cost:"2 c",qty:1,load:10,damage:"1d8",ability:"str",range:"5 ft.",properties:"Simple, Two-Handed",desc:"A heavy two-handed bludgeon."},
    "Dagger":{name:"Dagger",category:"Weapon",cost:"2 s",qty:1,load:1,damage:"1d4",ability:"dex",range:"20/60",properties:"Simple, Finesse, Light, Thrown",desc:"A keen short blade suited for concealed carry, nimble thrusting, or throwing up to 60 ft."},
    "Hammer":{name:"Hammer",category:"Weapon",cost:"2 s",qty:1,load:3,damage:"1d6",ability:"str",range:"5 ft.",properties:"Simple",desc:"A balanced war-hammer or smith’s heavy mallet."},
    "Hatchet":{name:"Hatchet",category:"Weapon",cost:"5 s",qty:1,load:2,damage:"1d6",ability:"str",range:"20/60",properties:"Simple, Light, Thrown",desc:"A light hand-axe equally useful for clearing campwood or hurling at foes."},
    "Spear":{name:"Spear",category:"Weapon",cost:"1 s",qty:1,load:3,damage:"1d6",ability:"str",range:"20/60",properties:"Simple, Thrown, Versatile (1d8)",desc:"An ash-shafted spear; can be thrown or thrust with two hands for 1d8 piercing damage."},
    "Short Spear":{name:"Short Spear",category:"Weapon",cost:"5 c",qty:1,load:2,damage:"1d6",ability:"str",range:"30/120",properties:"Simple, Thrown",desc:"A lighter throwing javelin or hunting spear balanced for longer range."},
    "Staff":{name:"Staff",category:"Weapon",cost:"2 c",qty:1,load:2,damage:"1d4",ability:"str",range:"5 ft.",properties:"Simple, Versatile (1d6)",desc:"A shod walking-staff of seasoned ash; doubles as a traveller’s support and defensive quarterstaff."},
    "Bow":{name:"Bow",category:"Weapon",cost:"25 s",qty:1,load:2,damage:"1d6",ability:"dex",range:"80/320",properties:"Simple, Ammunition, Two-Handed",desc:"A trusty hunting bow carved of yew or horn, effective up to 320 ft."},
    "Sling":{name:"Sling",category:"Weapon",cost:"1 c",qty:1,load:0.5,damage:"1d4",ability:"dex",range:"30/120",properties:"Simple, Ammunition",desc:"A braided leather sling used by Hobbits and shepherds for stone-casting."},
    "Battle Axe":{name:"Battle Axe",category:"Weapon",cost:"10 s",qty:1,load:4,damage:"1d8",ability:"str",range:"5 ft.",properties:"Martial, Heavy, Versatile (1d10)",desc:"A broad-bladed Dwarven or Northman war-axe; deals 1d10 slashing when swung two-handed."},
    "Great Axe":{name:"Great Axe",category:"Weapon",cost:"30 s",qty:1,load:7,damage:"1d12",ability:"str",range:"5 ft.",properties:"Martial, Heavy, Two-Handed",desc:"A massive two-handed battle axe capable of cleaving Orc-shields in twain."},
    "Heavy Hammer":{name:"Heavy Hammer",category:"Weapon",cost:"10 s",qty:1,load:4,damage:"1d8",ability:"str",range:"5 ft.",properties:"Martial, Heavy, Versatile (1d10)",desc:"A crushing iron warhammer built to dent heavy mail."},
    "Mattock":{name:"Mattock",category:"Weapon",cost:"10 s",qty:1,load:10,damage:"1d12",ability:"str",range:"5 ft.",properties:"Martial, Heavy, Two-Handed",desc:"A fearsome Dwarven two-handed pick-headed war mattock."},
    "Great Spear":{name:"Great Spear",category:"Weapon",cost:"20 s",qty:1,load:6,damage:"1d10",ability:"str",range:"10 ft.",properties:"Martial, Heavy, Reach, Two-Handed",desc:"A long war-spear with 10 ft. reach, favoured by Elves and Gondorian guards."},
    "Sword":{name:"Sword",category:"Weapon",cost:"15 s",qty:1,load:2,damage:"1d6",ability:"dex",range:"5 ft.",properties:"Martial, Finesse, Versatile (1d8)",desc:"A well-balanced straight blade; nimble enough for Finesse or gripped two-handed for 1d8."},
    "Long Sword":{name:"Long Sword",category:"Weapon",cost:"20 s",qty:1,load:3,damage:"1d8",ability:"str",range:"5 ft.",properties:"Martial, Heavy, Versatile (1d10)",desc:"A knightly broadsword of Gondor or Arnor; deals 1d10 slashing in two hands."},
    "Short Sword":{name:"Short Sword",category:"Weapon",cost:"10 s",qty:1,load:2,damage:"1d6",ability:"dex",range:"5 ft.",properties:"Martial, Finesse, Light",desc:"A quick, close-quarters blade—Hobbits often carry one as a full sword of their measure."},
    "Great Bow":{name:"Great Bow",category:"Weapon",cost:"50 s",qty:1,load:3,damage:"1d8",ability:"dex",range:"150/600",properties:"Martial, Ammunition, Heavy, Two-Handed",desc:"A tall longbow of Dale, Lindon, or Gondor reaching up to 600 ft."}
  };

  const ARMOURS = {
    "Leather shirt":{name:"Leather shirt",category:"Armor",cost:"10 s",qty:1,load:8,acBase:11,maxDex:4,properties:"Light Armour",desc:"Supple cured hide offering light protection (AC 11 + DEX, max +4) without impeding stealth."},
    "Leather corslet":{name:"Leather corslet",category:"Armor",cost:"45 s",qty:1,load:10,acBase:12,maxDex:3,properties:"Light Armour",desc:"Reinforced boiled-leather jerkin (AC 12 + DEX, max +3)."},
    "Hide armour":{name:"Hide armour",category:"Armor",cost:"10 s",qty:1,load:12,acBase:12,maxDex:2,properties:"Medium Armour",desc:"Thick layered pelts and leather (AC 12 + DEX, max +2)."},
    "Mail-shirt":{name:"Mail-shirt",category:"Armor",cost:"50 s",qty:1,load:20,acBase:13,maxDex:2,properties:"Medium Armour",desc:"A flexible shirt of interlocking iron rings (AC 13 + DEX, max +2)."},
    "Scale Armour":{name:"Scale Armour",category:"Armor",cost:"50 s",qty:1,load:40,acBase:14,maxDex:2,properties:"Medium Armour, Stealth/Fatigue Disadvantage",desc:"Overlapping metal scales (AC 14 + DEX, max +2). Imposes Disadvantage on Stealth and Journey fatigue saves."},
    "Ring-mail":{name:"Ring-mail",category:"Armor",cost:"50 s",qty:1,load:50,acBase:15,maxDex:0,properties:"Heavy Armour, Stealth/Fatigue Disadvantage",desc:"Heavy leather sewn with thick iron rings (AC 15). Imposes Disadvantage on Stealth and Journey fatigue saves."},
    "Coat of Mail":{name:"Coat of Mail",category:"Armor",cost:"75 s",qty:1,load:55,acBase:16,maxDex:0,properties:"Heavy Armour, Stealth/Fatigue Disadvantage",desc:"A long knee-length hauberk of fine chain links (AC 16)."},
    "Mail Hauberk":{name:"Mail Hauberk",category:"Armor",cost:"20 g",qty:1,load:60,acBase:17,maxDex:0,properties:"Heavy Armour, Stealth/Fatigue Disadvantage",desc:"Masterwork full mail (AC 17) forged in the armouries of Erebor or Minas Tirith."},
    "Shield":{name:"Shield",category:"Shield",cost:"10 s",qty:1,load:6,acBase:2,properties:"+2 AC",desc:"A stout wood-and-iron shield granting +2 to Armour Class while held."}
  };

  const EXTRA_GEAR = {
    /* Core LOTR 5E Gear, Pipe-weeds, & Consumables */
    "Arrows (20)":{name:"Arrows (20)",category:"Consumable",cost:"1 s",qty:20,load:0.05,desc:"A quiver of 20 fletched war or hunting arrows."},
    "Backpack":{name:"Backpack",category:"Gear",cost:"2 s",qty:1,load:5,desc:"Sturdy leather-strapped travel pack."},
    "Barrel":{name:"Barrel",category:"Gear",cost:"2 s",qty:1,load:70,desc:"Large wooden cask for ale, water, or dry stores."},
    "Basket":{name:"Basket",category:"Gear",cost:"4 c",qty:1,load:2,desc:"Woven wicker basket for provisions or market wares."},
    "Bedroll":{name:"Bedroll",category:"Gear",cost:"1 s",qty:1,load:7,desc:"Rolled woollen blanket and waxed groundsheet."},
    "Bell":{name:"Bell",category:"Gear",cost:"1 s",qty:1,load:0,desc:"Small brass bell—useful for camp alarms or pony harness."},
    "Blanket":{name:"Blanket",category:"Gear",cost:"5 c",qty:1,load:3,desc:"Heavy woollen travel blanket."},
    "Block and tackle":{name:"Block and tackle",category:"Gear",cost:"1 s",qty:1,load:5,desc:"Set of pulleys allowing you to hoist four times the weight you can normally lift."},
    "Book":{name:"Book",category:"Gear",cost:"25 s",qty:1,load:5,desc:"Bound tome of chronicles, travel notes, or blank parchment."},
    "Bottle, glass":{name:"Bottle, glass",category:"Gear",cost:"2 s",qty:1,load:2,desc:"Thick blown-glass bottle with cork stopper."},
    "Bucket":{name:"Bucket",category:"Gear",cost:"1 c",qty:1,load:2,desc:"Coopers’ wooden pail for water or camp chores."},
    "Candles (10)":{name:"Candles (10)",category:"Consumable",cost:"1 c",qty:10,load:0,desc:"Each tallow candle sheds bright light 5 ft. (dim +5 ft.) for 1 hour."},
    "Case, map or scroll":{name:"Case, map or scroll",category:"Gear",cost:"1 s",qty:1,load:1,desc:"Sealed leather tube protecting maps and parchments from rain."},
    "Chain (10 ft)":{name:"Chain (10 ft)",category:"Gear",cost:"5 s",qty:1,load:10,desc:"Heavy iron chain with 10 HP; requires DC 20 Strength check to burst."},
    "Chalk (10 pieces)":{name:"Chalk (10 pieces)",category:"Consumable",cost:"1 c",qty:10,load:0,desc:"For marking stone passages and cavern junctions."},
    "Chest":{name:"Chest",category:"Gear",cost:"5 s",qty:1,load:25,desc:"Iron-bound wooden chest for valuables and stores."},
    "Climber’s kit":{name:"Climber’s kit",category:"Gear",cost:"25 s",qty:1,load:12,desc:"Pitons, boot-tips, gloves, and harness; anchor yourself so you can’t fall more than 25 ft."},
    "Clothes, common":{name:"Clothes, common",category:"Gear",cost:"5 c",qty:1,load:3,desc:"Simple tunic, trousers or skirt, and stout woollen hose."},
    "Clothes, fine":{name:"Clothes, fine",category:"Gear",cost:"15 s",qty:1,load:6,desc:"Tailored noble attire suited for audiences and councils."},
    "Traveller’s Clothes":{name:"Traveller’s Clothes",category:"Gear",cost:"2 s",qty:1,load:4,desc:"Weatherproof cloak, sturdy boots, and woollen tunic suited for the Road."},
    "Cram Rations":{name:"Cram Rations (1 day)",category:"Consumable",cost:"1 s",qty:1,load:1,desc:"Sustaining Dale biscuit that never spoils; counts as 2 lbs of normal food."},
    "Crowbar":{name:"Crowbar",category:"Gear",cost:"2 s",qty:1,load:5,desc:"Grants Advantage on Strength checks where leverage can be applied."},
    "Fishing tackle":{name:"Fishing tackle",category:"Gear",cost:"1 s",qty:1,load:4,desc:"Wooden rod, linen line, bone hooks, and lead sinkers."},
    "Flask or tankard":{name:"Flask or tankard",category:"Gear",cost:"1 c",qty:1,load:1,desc:"Pewter or horn drinking vessel."},
    "Grappling Hook":{name:"Grappling Hook",category:"Gear",cost:"2 s",qty:1,load:4,desc:"Iron hook tied to rope for scaling walls and crags."},
    "Herbalism kit":{name:"Herbalism kit",category:"Tool",cost:"5 s",qty:1,load:3,desc:"With proficiency, gather plants each Fellowship Phase and make herbal remedies equal to your proficiency bonus."},
    "Healer’s kit":{name:"Healer’s kit",category:"Gear",cost:"5 s",qty:1,load:3,desc:"10 uses: stabilize a dying companion at 0 HP without a Medicine check (or replace d20 with 10 on Leech-Craft)."},
    "Herbal Remedy (Athelas)":{name:"Herbal Remedy (Athelas)",category:"Consumable",cost:"—",qty:1,load:0.5,desc:"Consume as an action for Advantage on saves vs disease/poison for 1 hr, or gain Advantage on a Medicine check."},
    "Hourglass":{name:"Hourglass",category:"Gear",cost:"25 s",qty:1,load:1,desc:"Fine sand-glass for measuring watches and time underground."},
    "Ink (1 oz bottle)":{name:"Ink (1 oz bottle)",category:"Consumable",cost:"10 s",qty:1,load:0,desc:"Dark lampblack ink for maps, letters, and journals."},
    "Ink pen":{name:"Ink pen",category:"Gear",cost:"1 c",qty:1,load:0,desc:"Cut goose-quill or reed pen."},
    "Jug or pitcher":{name:"Jug or pitcher",category:"Gear",cost:"1 c",qty:1,load:4,desc:"Glazed stoneware jug."},
    "Ladder (10 ft)":{name:"Ladder (10 ft)",category:"Gear",cost:"1 c",qty:1,load:25,desc:"Sturdy wooden ladder."},
    "Lamp":{name:"Lamp",category:"Gear",cost:"5 c",qty:1,load:1,desc:"Open oil lamp (bright light 15 ft, dim +30 ft) for 6 hours per pint of oil."},
    "Lantern, bullseye":{name:"Lantern, bullseye",category:"Gear",cost:"10 s",qty:1,load:2,desc:"Casts bright light in a 60-ft cone (dim +60 ft) for 6 hours per pint of oil."},
    "Lantern, hooded":{name:"Lantern, hooded",category:"Gear",cost:"5 s",qty:1,load:2,desc:"Casts bright light 30 ft (dim +30 ft) for 6 hours per pint of oil; shutter dims to 5 ft."},
    "Lock":{name:"Lock",category:"Gear",cost:"10 s",qty:1,load:1,desc:"Iron padlock and key (DC 15 Thieves’ tools to pick)."},
    "Spyglass / Magnifying Glass":{name:"Magnifying Glass",category:"Gear",cost:"10 g",qty:1,load:0,desc:"Grants Advantage on Investigation checks inspecting tiny inscriptions or runes."},
    "Manacles":{name:"Manacles",category:"Gear",cost:"2 s",qty:1,load:6,desc:"Iron shackles and key (DC 20 STR or DC 15 Thieves’ tools/Dexterity to escape)."},
    "Mess kit":{name:"Mess kit",category:"Gear",cost:"2 c",qty:1,load:1,desc:"Tin bowl, spoon, knife, and small pan that nest together."},
    "Mirror, steel":{name:"Mirror, steel",category:"Gear",cost:"5 s",qty:1,load:0.5,desc:"Polished steel hand-mirror for peeking round corners."},
    "Oil (flask)":{name:"Oil (flask)",category:"Consumable",cost:"1 c",qty:1,load:1,desc:"Fuels a lantern for 6 hours or coats a 5-ft square for 5 fire dmg when lit."},
    "Parchment (1 sheet)":{name:"Parchment (1 sheet)",category:"Consumable",cost:"1 c",qty:1,load:0,desc:"Prepared sheepskin sheet for writing or sketching."},
    "Pick, miner’s":{name:"Pick, miner’s",category:"Gear",cost:"2 s",qty:1,load:10,desc:"Two-handed iron pick for breaking stone and clearing rubble."},
    "Pipe-weed (Longbottom Leaf, 10)":{name:"Pipe-weed (Longbottom Leaf)",category:"Consumable",cost:"3 s",qty:10,load:0.5,desc:"Finest Southfarthing leaf; spend 1 use and 1 hr smoking with a pipe to gain Heroic Inspiration (1/Long Rest)."},
    "Pipe-weed (Old Toby, 10)":{name:"Pipe-weed (Old Toby)",category:"Consumable",cost:"2 s",qty:10,load:0.5,desc:"Sweet Southfarthing leaf; spend 1 use and 1 hr smoking with a pipe to gain Heroic Inspiration (1/Long Rest)."},
    "Pipe-weed (Southern Star, 10)":{name:"Pipe-weed (Southern Star)",category:"Consumable",cost:"2 s",qty:10,load:0.5,desc:"Fragrant Southfarthing leaf; spend 1 use and 1 hr smoking with a pipe to gain Heroic Inspiration (1/Long Rest)."},
    "Pipe-weed (Southlinch, 10)":{name:"Pipe-weed (Southlinch)",category:"Consumable",cost:"1 s",qty:10,load:0.5,desc:"Bree-land pipe-weed; spend 1 use and 1 hr smoking with a pipe to gain Heroic Inspiration (1/Long Rest)."},
    "Pocket-handkerchief":{name:"Pocket-handkerchief",category:"Gear",cost:"1 c",qty:1,load:0,desc:"Essential Hobbit travelling comfort—never leave Bag End without one."},
    "Pole (10 ft)":{name:"Pole (10 ft)",category:"Gear",cost:"1 c",qty:1,load:7,desc:"Ash pole for testing traps, depths, and unstable floors."},
    "Pot or pan, iron":{name:"Pot or pan, iron",category:"Gear",cost:"2 s",qty:1,load:10,desc:"Cast-iron cooking pot for campfires."},
    "Pouch":{name:"Pouch",category:"Gear",cost:"5 c",qty:1,load:1,desc:"Leather belt pouch holding up to 300 coins or small gear."},
    "Quiver":{name:"Quiver",category:"Gear",cost:"1 s",qty:1,load:1,desc:"Leather quiver holding up to 20 arrows."},
    "Rations (1 day)":{name:"Rations (1 day)",category:"Consumable",cost:"5 c",qty:1,load:2,desc:"Dried meat, hard cheese, and travel bread for one day."},
    "Robes":{name:"Robes",category:"Gear",cost:"1 s",qty:1,load:4,desc:"Long woollen or linen scholar’s robes."},
    "Rope, hempen (50 ft)":{name:"Rope, hempen (50 ft)",category:"Gear",cost:"1 s",qty:1,load:10,desc:"Sturdy hemp rope with 2 HP; requires DC 17 Strength check to burst."},
    "Rope, silk (50 ft)":{name:"Rope, silk (50 ft)",category:"Gear",cost:"10 s",qty:1,load:5,desc:"Half the weight of hempen rope, woven strong for mountain passes."},
    "Sack":{name:"Sack",category:"Gear",cost:"1 c",qty:1,load:0.5,desc:"Coarse burlap sack holding up to 30 lb."},
    "Saddle":{name:"Saddle",category:"Gear",cost:"5 s",qty:1,load:15,desc:"Riding saddle and stirrups for pony or horse."},
    "Saddlebags":{name:"Saddlebags",category:"Gear",cost:"4 s",qty:1,load:8,desc:"Twin leather packs strapped behind the saddle."},
    "Scale, merchant’s":{name:"Scale, merchant’s",category:"Gear",cost:"5 s",qty:1,load:3,desc:"Small brass balance and weights for weighing coins and gems."},
    "Sealing wax":{name:"Sealing wax",category:"Consumable",cost:"5 c",qty:1,load:0,desc:"Red or green wax stick for sealing dispatches."},
    "Shovel":{name:"Shovel",category:"Gear",cost:"2 s",qty:1,load:5,desc:"Iron-bladed spade for trenching camps or clearing snow."},
    "Signal whistle":{name:"Signal whistle",category:"Gear",cost:"1 c",qty:1,load:0,desc:"Carries sharply across wind and hills."},
    "Signet ring":{name:"Signet ring",category:"Gear",cost:"5 s",qty:1,load:0,desc:"Carved metal ring bearing a personal or family mark."},
    "Soap":{name:"Soap",category:"Gear",cost:"1 c",qty:1,load:0,desc:"Cake of tallow-and-herb soap."},
    "Tent, two-person":{name:"Tent, two-person",category:"Gear",cost:"2 s",qty:1,load:20,desc:"Canvas shelter protecting two travellers from rain and mountain wind."},
    "Tinderbox":{name:"Tinderbox",category:"Gear",cost:"5 c",qty:1,load:1,desc:"Flint, steel, and charcloth for lighting fires and lanterns."},
    "Torches (10)":{name:"Torches (10)",category:"Consumable",cost:"1 c",qty:10,load:1,desc:"Each torch burns for 1 hour (bright 20 ft, dim +20 ft) and deals 1 fire dmg as an improvised weapon."},
    "Vial":{name:"Vial",category:"Gear",cost:"1 s",qty:1,load:0,desc:"Small glass or horn vial holding 4 oz."},
    "Waterskin":{name:"Waterskin",category:"Gear",cost:"2 c",qty:1,load:5,desc:"Holds 4 pints of fresh water."},
    "Whetstone":{name:"Whetstone",category:"Gear",cost:"1 c",qty:1,load:1,desc:"Fine honing stone for keeping blades keen."},

    /* Grounded 2014 5e Mundane Gear (priced in LOTR 5E silver/copper/gold) */
    "Ball bearings (1,000)":{name:"Ball bearings (1,000)",category:"Gear",cost:"1 s",qty:1,load:2,desc:"Action: scatter in a 10-ft square; creatures moving across must pass DC 10 DEX save or fall prone."},
    "Bit and bridle":{name:"Bit and bridle",category:"Gear",cost:"2 s",qty:1,load:1,desc:"Leather headgear and iron bit for guiding a mount."},
    "Caltrops (20)":{name:"Caltrops (20)",category:"Gear",cost:"1 s",qty:1,load:2,desc:"Action: cover a 5-ft square; DC 15 DEX save or stop moving, take 1 piercing dmg, and lose 10 ft speed until healed."},
    "Cart":{name:"Cart",category:"Gear",cost:"15 s",qty:1,load:200,desc:"Two-wheeled wooden cart drawn by a pony or draught horse."},
    "Feed (1 day, per mount)":{name:"Feed (1 day, per mount)",category:"Consumable",cost:"5 c",qty:1,load:10,desc:"Oats and hay for one pony or horse for a day."},
    "Hammer, utility":{name:"Hammer, utility",category:"Gear",cost:"1 s",qty:1,load:3,desc:"Stout iron mallet for driving pitons and tent stakes."},
    "Hunting trap":{name:"Hunting trap",category:"Gear",cost:"5 s",qty:1,load:25,desc:"Steel-jawed snare on a chain (DC 13 DEX save or 1d4 piercing + immobilized)."},
    "Pitons (10)":{name:"Pitons (10)",category:"Gear",cost:"5 c",qty:10,load:2.5,desc:"Iron climbing spikes driven into rock or timber."},
    "Portable ram":{name:"Portable ram",category:"Gear",cost:"4 s",qty:1,load:35,desc:"+4 bonus on STR checks to break down doors (and Advantage if an ally helps)."},
    "Sled":{name:"Sled",category:"Gear",cost:"20 s",qty:1,load:300,desc:"Wooden runner-sled for hauling heavy supplies across snow or mud."},
    "Spyglass (brass)":{name:"Spyglass (brass)",category:"Gear",cost:"50 g",qty:1,load:1,desc:"Rare polished-lens telescope magnifying distant sights to twice their size."},
    "Wagon":{name:"Wagon",category:"Gear",cost:"35 s",qty:1,load:400,desc:"Four-wheeled covered merchant wagon for long trade roads."},

    /* Mounts (Chapter 3) */
    "Pony":{name:"Pony",category:"Mount",cost:"12 s",qty:1,load:0,desc:"Sturdy Shire or Bree pony (Speed 40 ft., Capacity 225 lb, CON 13 [+1] for Journey fatigue saves)."},
    "Horse, draught":{name:"Horse, draught",category:"Mount",cost:"50 s",qty:1,load:0,desc:"Heavy pack/draught horse (Speed 40 ft., Capacity 540 lb, CON 13 [+1] for Journey fatigue saves)."},
    "Horse, riding":{name:"Horse, riding",category:"Mount",cost:"75 s",qty:1,load:0,desc:"Swift riding horse (Speed 60 ft., Capacity 480 lb, CON 12 [+1] for Journey fatigue saves)."},

    /* Tools, Instruments & Gaming Sets (Chapter 3 costs & weights) */
    "Brewer’s supplies":{name:"Brewer’s supplies",category:"Tool",cost:"20 s",qty:1,load:9,desc:TOOL_DESCS["Brewer’s supplies"]},
    "Calligrapher’s supplies":{name:"Calligrapher’s supplies",category:"Tool",cost:"10 s",qty:1,load:5,desc:TOOL_DESCS["Calligrapher’s supplies"]},
    "Carpenter’s tools":{name:"Carpenter’s tools",category:"Tool",cost:"8 s",qty:1,load:6,desc:TOOL_DESCS["Carpenter’s tools"]},
    "Cartographer’s tools":{name:"Cartographer’s tools",category:"Tool",cost:"15 s",qty:1,load:6,desc:TOOL_DESCS["Cartographer’s tools"]},
    "Cobbler’s tools":{name:"Cobbler’s tools",category:"Tool",cost:"5 s",qty:1,load:5,desc:TOOL_DESCS["Cobbler’s tools"]},
    "Cook’s utensils":{name:"Cook’s utensils",category:"Tool",cost:"1 s",qty:1,load:8,desc:TOOL_DESCS["Cook’s utensils"]},
    "Glassblower’s tools":{name:"Glassblower’s tools",category:"Tool",cost:"30 s",qty:1,load:5,desc:TOOL_DESCS["Glassblower’s tools"]},
    "Jeweller’s tools":{name:"Jeweller’s tools",category:"Tool",cost:"25 s",qty:1,load:2,desc:TOOL_DESCS["Jeweller’s tools"]},
    "Leatherworker’s tools":{name:"Leatherworker’s tools",category:"Tool",cost:"5 s",qty:1,load:5,desc:TOOL_DESCS["Leatherworker’s tools"]},
    "Mason’s tools":{name:"Mason’s tools",category:"Tool",cost:"10 s",qty:1,load:8,desc:TOOL_DESCS["Mason’s tools"]},
    "Navigator’s tools":{name:"Navigator’s tools",category:"Tool",cost:"25 s",qty:1,load:2,desc:TOOL_DESCS["Navigator’s tools"]},
    "Painter’s supplies":{name:"Painter’s supplies",category:"Tool",cost:"10 s",qty:1,load:5,desc:TOOL_DESCS["Painter’s supplies"]},
    "Pipe":{name:"Pipe (clay or wood)",category:"Tool",cost:"1 s",qty:1,load:0.5,desc:TOOL_DESCS["Pipes"]},
    "Potter’s tools":{name:"Potter’s tools",category:"Tool",cost:"10 s",qty:1,load:3,desc:TOOL_DESCS["Potter’s tools"]},
    "Smith’s tools":{name:"Smith’s tools",category:"Tool",cost:"20 s",qty:1,load:8,desc:TOOL_DESCS["Smith’s tools"]},
    "Thieves’ tools":{name:"Thieves’ tools",category:"Tool",cost:"25 s",qty:1,load:1,desc:TOOL_DESCS["Thieves’ tools"]},
    "Weaver’s tools":{name:"Weaver’s tools",category:"Tool",cost:"1 s",qty:1,load:5,desc:TOOL_DESCS["Weaver’s tools"]},
    "Woodcarver’s tools":{name:"Woodcarver’s tools",category:"Tool",cost:"1 s",qty:1,load:5,desc:TOOL_DESCS["Woodcarver’s tools"]},
    "Chess":{name:"Chess set",category:"Tool",cost:"1 s",qty:1,load:0.5,desc:"Traditional strategy board game."},
    "Bowls":{name:"Bowls set",category:"Tool",cost:"1 c",qty:1,load:8,desc:"Weighted wooden lawn bowls."},
    "Darts":{name:"Darts set",category:"Tool",cost:"3 c",qty:1,load:1.5,desc:"Tavern dartboard and feathered darts."},
    "Quoits":{name:"Quoits set",category:"Tool",cost:"2 c",qty:1,load:4,desc:"Iron-ring tossing game."},
    "Clarinet":{name:"Clarinet",category:"Tool",cost:"12 s",qty:1,load:2,desc:"Woodwind musical instrument."},
    "Drum":{name:"Drum",category:"Tool",cost:"6 s",qty:1,load:3,desc:"Hand or marching drum."},
    "Fiddle":{name:"Fiddle",category:"Tool",cost:"25 s",qty:1,load:1,desc:"Stringed folk fiddle favoured in Shire and Bree taverns."},
    "Flute":{name:"Flute",category:"Tool",cost:"2 s",qty:1,load:1,desc:"Carved wooden or bone flute."},
    "Harp":{name:"Harp",category:"Tool",cost:"30 s",qty:1,load:2,desc:"Graceful stringed harp of Elves or Dale."},
    "Horn":{name:"Horn",category:"Tool",cost:"3 s",qty:1,load:2,desc:"Curved blowing-horn for signals and marches."},
    "Trumpet":{name:"Trumpet",category:"Tool",cost:"35 s",qty:1,load:2,desc:"Brass clarion for muster and heraldry."},
    "Viol":{name:"Viol",category:"Tool",cost:"30 s",qty:1,load:1,desc:"Bowed six-string instrument."}
  };

  const STARTING_PACKS = {
    Frugal:[
      {name:"Frugal Traveller’s Pack",category:"Gear",qty:1,load:20,desc:"Includes Backpack, Bedroll, Mess Kit, Tinderbox, and Waterskin."},
      {name:"Rations (Days)",category:"Consumable",qty:10,load:2,desc:"10 days of plain dried journey provisions."},
      {name:"Belt Pouch (10 silver pennies)",category:"Gear",qty:1,load:0.5,desc:"10 silver pennies (1g equivalent) for road tolls and simple supplies."}
    ],
    Common:[
      {name:"Common Traveller’s Pack",category:"Gear",qty:1,load:30,desc:"Includes Backpack, Bedroll, Mess Kit, Tinderbox, Waterskin, and 50 ft. Hempen Rope."},
      {name:"Torches",category:"Consumable",qty:10,load:1,desc:"10 pitch-soaked torches (1 hr bright light 20 ft each)."},
      {name:"Rations (Days)",category:"Consumable",qty:10,load:2,desc:"10 days of hearty journey provisions."},
      {name:"Belt Pouch (15 silver pennies)",category:"Gear",qty:1,load:0.5,desc:"15 silver pennies for inns, ponies, and supplies."}
    ],
    Prosperous:[
      {name:"Prosperous Traveller’s Pack",category:"Gear",qty:1,load:44,desc:"Includes Backpack, Bedroll, Mess Kit, Tinderbox, Waterskin, 50 ft. Silk Rope, and Two-Person Tent."},
      {name:"Hooded Lantern & Oil Flasks",category:"Gear",qty:3,load:1.5,desc:"Shuttered brass lantern (30 ft bright) with 3 flasks of lamp oil."},
      {name:"Cram Rations (Days)",category:"Consumable",qty:10,load:1,desc:"10 days of Barding cram—never spoils and counts as double food."},
      {name:"Belt Pouch (20 silver pennies)",category:"Gear",qty:1,load:0.5,desc:"20 silver pennies (2g worth) for fine lodging and trade."}
    ]
  };

  const CULTURES = [
    {
      id:"bardings",name:"Men of Dale (Bardings)",summary:"Northmen of noble blood from rebuilt Dale and Esgaroth.",
      quote:"He was a descendant in long line of Girion, Lord of Dale, whose wife and child had escaped down the Running River from the ruin long ago.",
      lore:"The Bardings are Northmen of noble origins hailing from Wilderland, far off to the east. They rebuilt their city of Dale from its ashes after the slaying of Smaug and earned a new prosperity trading with Elves and Dwarves. Strong in body and fearless in spirit, they favour swords over axes and naturally favour the great bow after the example of King Bard.",
      asi:{str:1,cha:1},anyAsi:0,age:"18–40",size:"Medium",speed:30,living:"Prosperous",
      skills:["persuasion"],skillChoices:null,weaponProfs:"Great bow",startingVirtue:true,shadowAdv:[],languages:"Westron, Dalish",
      names:["Aldrif","Asfrid","Bera","Frida","Ingrith","Sigga","Thora","Arn","Erland","Hafgrim","Ingolf","Lifstan","Mord","Sigfast","Torwald"],
      traits:[
        {title:"Archers of Dale",desc:"Proficiency with the great bow."},
        {title:"Trading People",desc:"Proficiency in Persuasion."},
        {title:"Starting Virtue",desc:"Gain one common or Barding cultural virtue at 1st level."}
      ],
      subcultures:[],
      backgrounds:[
        {name:"Dragon Stories",skills:["explore","oldLore"],tools:["Musical instrument of choice"],features:"Eager, Proud",goodAt:"Scouting wild paths, recalling ancient legends, and lifting spirits in camp with music.",lore:"Your family told many tales of Smaug the Dragon, from its arrival long ago to its death at the hand of your lord, King Bard. After his victory your family reclaimed their ancestral home in Dale. But now, the only dragons in Dale grace the painted signs of inns, and so you have left your home in search of adventure."},
        {name:"By Hammer and Anvil",skills:["insight","intimidation"],tools:["Smith’s tools"],features:"Proud, Wilful",goodAt:"Reading people’s motives, standing firm in tense parleys, and forging or repairing arms and armour.",lore:"Your parents paid richly for a Dwarf-smith to take you as an apprentice in his forge, and you worked hard under his severe discipline to prove that your craft could reach his people’s high standards."},
        {name:"Healing Hands",skills:["medicine","travel"],tools:["Herbalism kit","Water vehicles"],features:"Bold, Generous",goodAt:"Tending wounds on the road, preparing herbal remedies, and guiding travel by road or boat.",lore:"You served on a trading boat from Esgaroth. Falling ill in distant Dorwinion, you were succoured by a lady who saved your life and taught you the healing arts."},
        {name:"Gifted Senses",skills:["investigation","perception"],tools:["Brewer’s supplies","Cook’s utensils"],features:"Generous, Wilful",goodAt:"Spotting ambushers, noticing hidden clues or odd details, and keeping the Company well-fed.",lore:"You are always the first to notice when things are out of place, or don’t smell or sound right. Others rely on your sharp intuition."},
        {name:"A Patient Hunter",skills:["hunting","nature"],tools:["Leatherworker’s tools","Woodcarver’s tools"],features:"Bold, Fierce",goodAt:"Tracking quarry, reading the wild, foraging food, and working leather or wood gear.",lore:"Faithful to your ancestors’ heritage, your family spent long days hunting in the recovering wilds beyond the Long Lake."},
        {name:"Wordweaver",skills:["deception","riddle"],tools:["Gaming set of choice"],features:"Eager, Fair-spoken",goodAt:"Solving riddles, bluffing out of tight spots, and matching wits in council or tavern games.",lore:"Fired by the tale of the witty halfling who crossed words with Smaug the Golden, you look forward to winning renown with your cunning."}
      ]
    },
    {
      id:"dwarves",name:"Dwarves of Durin’s Folk",summary:"Enduring artisans, delvers, and warriors of Erebor, Iron Hills, and Blue Mountains.",
      quote:"Only on the Road would travellers be found, most often Dwarves, hurrying along on business of their own, and with no help and few words to spare for strangers.",
      lore:"An ancient and proud folk, the Dwarves of Durin’s Folk have recovered much of their lost greatness beneath the Lonely Mountain, while many still cross Eriador along the East-West Road toward their halls in the Blue Mountains. Exceedingly strong and hard to break or corrupt, they wield axes, swords, and heavy two-handed mattocks.",
      asi:{con:2},anyAsi:0,age:"50–100",size:"Medium",speed:25,living:"Prosperous",
      skills:[],skillChoices:null,hpPerLevel:1,weaponProfs:"Battle axe, Great axe, Mattock",
      toolChoice:["Jeweller’s tools","Mason’s tools","Smith’s tools"],startingVirtue:false,shadowAdv:[],languages:"Westron, Khuzdul",
      names:["Adís","Dís","Frida","Kára","Nál","Tóra","Beli","Borin","Farin","Flói","Frár","Gróin","Lóni","Náli","Ónar","Regin"],
      traits:[
        {title:"Axes of the Dwarves",desc:"Proficiency with battle axe, great axe, and mattock."},
        {title:"Endurance of the Dwarves",desc:"HP maximum increases by +1 at 1st level and +1 every level."},
        {title:"Make Light of Burdens",desc:"Armour doesn’t impose disadvantage on fatigue saves; carrying capacity is doubled."}
      ],
      subcultures:[
        {id:"erebor",name:"Dwarf of Erebor",asi:{cha:1},quote:"“…with the death of Smaug, the kingdom lives again and riches flow down the river, as in the songs of old.”",lore:"For many long years, the Dwarves were denied the Lonely Mountain. With the death of Smaug, the kingdom under the Mountain lives again. Gain +1 CHA, Wrights of the Mountain (extra artisan tool + Expertise on craftwork/Old Lore), and Dalish.",desc:"+1 CHA, Wrights of the Mountain, Dalish.",skills:[],toolChoice:["Jeweller’s tools","Mason’s tools","Smith’s tools"],languages:"Dalish"},
        {id:"blue-mountains",name:"Dwarf of the Blue Mountains",asi:{int:1},quote:"“…more likely to be scholars or musicians than miners.”",lore:"The folk inhabiting the ancient Blue Mountains west of the Shire are scholars and musicians keeping songs of old halls alive. Gain +1 INT, Old Lore proficiency, and a musical instrument.",desc:"+1 INT, Old Lore, and a musical instrument.",skills:["oldLore"],toolFixed:"Musical instrument of choice"},
        {id:"iron-hills",name:"Dwarf of the Iron Hills",asi:{str:1},quote:"“…stout warriors armed with mattocks and iron-shod mail from the eastern mines.”",lore:"Your family worked the iron mines beneath the Iron Hills for generations. Gain +1 STR and proficiency with all armour and shields.",desc:"+1 STR, proficiency with all armour and shields.",skills:[],armorProfs:"All armour, shields"},
        {id:"wandering",name:"Wandering Dwarf",asi:{wis:1},quote:"“…seeking to restore their place in the world and glory to their lost kingdom.”",lore:"Without a hall of their own, wandering Dwarves earn their bread as travelling smiths and traders while looking north to lost kingdoms. Gain +1 WIS and Travel proficiency.",desc:"+1 WIS, proficiency in Travel.",skills:["travel"]}
      ],
      backgrounds:[
        {name:"Bitter Exile",skills:["explore","oldLore"],tools:["Musical instrument of choice"],features:"Fierce, Proud",goodAt:"Navigating wilderness routes, remembering Dwarf-history, and keeping old songs alive.",lore:"Your ancestors fled their home in the far North; you grew up hearing of lost halls and dream of setting things right."},
        {name:"Eloquent Orator",skills:["persuasion","riddle"],tools:["Calligrapher’s supplies"],features:"Cunning, Lordly",goodAt:"Speaking persuasively in council, trading clever riddles, and drafting fine letters or records.",lore:"The words that come easiest to your lips recount feats of great cunning, seeking the fall of foes through wit."},
        {name:"Far Trader",skills:["deception","travel"],tools:["Land vehicles"],features:"Cunning, Proud",goodAt:"Bargaining on long trade roads, driving wagons, and guiding long-distance journeys.",lore:"Only a stripling when you first followed your kin along the trade roads, your heart burns to see distant lands."},
        {name:"The Grief of Azanulbizar",skills:["hunting","intimidation"],tools:["Smith’s tools"],features:"Fierce, Stern",goodAt:"Tracking foes, cowing enemies with grim resolve, and maintaining weapons and mail.",lore:"Your elders remember the bitter War of the Dwarves and Orcs, and you have vowed to mete out justice to Orc-kind."},
        {name:"A Life of Toil",skills:["athletics","perception"],tools:["Mason’s tools"],features:"Secretive, Wilful",goodAt:"Physical feats and climbing, watching dark tunnels, and judging or working stonework.",lore:"You toil patiently in stone and gloom with eyes sharp for the gleam of gems and lost Dwarven craft."},
        {name:"A Penetrating Gaze",skills:["insight","investigation"],tools:["Pipes"],features:"Wary, Wilful",goodAt:"Seeing through lies, uncovering hidden details, and keeping quiet watch around a hearth.",lore:"Taught to judge others by deeds not words, liars do not dare meet your gaze."}
      ]
    },
    {
      id:"elves",name:"Elves of Lindon",summary:"Immortal mariners, lore-keepers, and singers of the Grey Havens.",
      quote:"‘Yes, it is Elves,’ said Frodo. ‘One can meet them sometimes in the Woody End.’",
      lore:"The Fair Folk of Eriador have dwelt in the Westlands since before the drowning of Beleriand. Ruled by Círdan the Shipwright along the Gulf of Lune, they are members of the Firstborn—immune to ageing and disease—who still walk the western shores and roads beyond the Tower Hills before sailing West. In battle they favour bows, spears, and keen blades.",
      asi:{wis:2},anyAsi:0,age:"100–500",size:"Medium",speed:30,living:"Frugal",
      skills:["perception"],skillChoices:{count:1,pool:["nature","oldLore","performance"]},
      toolChoice:["Carpenter’s tools","Water vehicles","Musical instrument of choice"],startingVirtue:false,shadowAdv:[],languages:"Westron, Sindarin",
      names:["Aranel","Calanril","Finduilas","Gilraen","Idril","Lothíriel","Morwen","Belegon","Edrahil","Galdor","Hallas","Ithildir","Mablin","Pelegorn"],
      traits:[
        {title:"Elvish Dreams",desc:"4 hours of meditation grants the benefit of 8 hours of sleep."},
        {title:"Elven-skill",desc:"When not miserable, gain a magical success on a proficient ability check (Prof Bonus / Long Rest)."},
        {title:"Immortal Folk",desc:"Immune to ageing and disease."},
        {title:"Keen Eyes of the Elves",desc:"Proficiency in Perception; dim light doesn’t impose disadvantage on sight Perception."},
        {title:"Elves of Lindon Heritage",desc:"+1 DEX, +1 INT, Elven-lore skill choice, and Shipwrights & Singers tool."}
      ],
      subcultures:[{id:"lindon",name:"Elves of Lindon",asi:{dex:1,int:1},desc:"+1 DEX, +1 INT, Elven-lore skill choice, Shipwrights & Singers tool.",skills:[]}],
      backgrounds:[
        {name:"The Call of the Sea",skills:["nature","oldLore"],skillChoices:{count:2,pool:["nature","oldLore","performance"]},tools:["Musical instrument of choice"],features:"Patient, Subtle",goodAt:"Lore of the natural world and Elder Days, and enchanting listeners with song (choose 2 of Nature, Old Lore, Performance).",lore:"The crashing of waves is a second heartbeat to you, yet you stay in Middle-earth until your purpose is fulfilled."},
        {name:"Maker of Ships",skills:["acrobatics","athletics"],tools:["Carpenter’s tools"],features:"Eager, Lordly",goodAt:"Nimble balance on rigging or narrow ledges, feats of strength, and building or repairing timber and boats.",lore:"Trained under Círdan’s shipbuilders, you now long to travel where no swan-ship can take you."},
        {name:"A Merchant Family",skills:["persuasion","travel"],tools:["Water vehicles"],features:"Fair-spoken, Lordly",goodAt:"Diplomatic trade, plotting long routes, and handling ships and river-craft.",lore:"Having traded with Dol Amroth and Pelargir, you now turn inland along the ancient roads."},
        {name:"Sky-Watcher",skills:["explore","nature"],tools:["Navigator’s tools"],features:"Patient, Wary",goodAt:"Pathfinding under open skies, reading weather and stars, and scouting ahead.",lore:"You studied the skies aboard Elven ships and now sense dark storms gathering in the south-east."},
        {name:"Tower Guard",skills:["investigation","stealth"],tools:["Cartographer’s tools"],features:"Subtle, Wary",goodAt:"Moving unseen on patrol, inspecting clues, and mapping borders and towers.",lore:"Guarding the Tower Hills by Mithrandir’s counsel, you have kept quiet watch over the Shire and grown fond of Hobbits."},
        {name:"Visitor to the Mountains",skills:["insight","oldLore"],tools:["Jeweller’s tools","Smith’s tools"],features:"Fair-spoken, Inquisitive",goodAt:"Reading intentions across cultures, recalling ancient craft-lore, and working stone or metal.",lore:"Drawn to the Blue Mountains, a few Dwarves taught you to admire their craft—whetting your curiosity for wider lands."}
      ]
    },
    {
      id:"hobbits",name:"Hobbits of the Shire",summary:"Quiet-footed folk whose stubborn resilience against the Shadow surprises even the Wise.",
      quote:"…he wished to go and see the great mountains, and hear the pine-trees and the waterfalls, and explore the caves, and wear a sword instead of a walking-stick.",
      lore:"Hobbits are a small and merry folk fond of peace, good tilled earth, and a quiet life. Yet since Mr Bilbo Baggins returned from Erebor, strange tales have stirred a few adventurous spirits to slip away down the Road. Surprisingly tough and hard to dismay, Hobbits carry short swords and hunting bows with uncanny precision.",
      asi:{dex:2},anyAsi:0,age:"25–60",size:"Small",speed:25,living:"Common",
      skills:["stealth"],skillChoices:null,weaponProfs:"",startingVirtue:false,shadowAdv:["int","wis","cha"],languages:"Westron",
      names:["Belladonna","Daisy","Eglantine","Marigold","Miri","Pearl","Primrose","Rosamunda","Bingo","Bungo","Folco","Meriadoc","Odo","Pippin","Robin","Tobold"],
      traits:[
        {title:"Hobbit Elusiveness",desc:"Proficiency in Stealth."},
        {title:"Hobbit-sense",desc:"Advantage on all INT, WIS, and CHA saving throws against Shadow."},
        {title:"Pipe-weed Lore",desc:"Proficiency with pipes."},
        {title:"Unobtrusive",desc:"Move through the space of any creature larger than you."}
      ],
      subcultures:[
        {id:"fallohide",name:"Fallohide",asi:{cha:1},quote:"“…a northerly branch, taller and slimmer, more adventurous and bold than most.”",lore:"Originally a northerly branch, Fallohides were bold and adventurous, possessing more skill in language and song than any other craft.",desc:"+1 CHA; calligrapher’s, cartographer’s, or musical instrument.",toolChoice:["Calligrapher’s supplies","Cartographer’s tools","Musical instrument of choice"]},
        {id:"harfoot",name:"Harfoot",asi:{wis:1},quote:"“…browner of skin, smaller and shorter, neat-handed and fond of cosy Hobbit-holes.”",lore:"Harfoots were friendly with Dwarves in ancient times, sharing their love of living underground and possessing neat and nimble hands.",desc:"+1 WIS; herbalism kit, mason’s tools, or weaver’s tools.",toolChoice:["Herbalism kit","Mason’s tools","Weaver’s tools"]},
        {id:"stoor",name:"Stoor",asi:{con:1},quote:"“…broader and heavier in build, fond of boats, swimming, and wide riverbanks.”",lore:"Heavier in build than most Hobbits, Stoors favoured riversides like the Brandywine and were more familiar with Men.",desc:"+1 CON; carpenter’s tools, water vehicles, or woodcarver’s tools.",toolChoice:["Carpenter’s tools","Water vehicles","Woodcarver’s tools"]}
      ],
      backgrounds:[
        {name:"Bucklander",skills:["hunting","perception"],tools:["Carpenter’s tools","Water vehicles"],features:"Rustic, Wary",goodAt:"Spotting trouble at the borders, foraging, and handling boats or woodwork along rivers.",lore:"Raised on the ‘wrong side of the Brandywine River’, your folk possess an unusual fighting spirit."},
        {name:"On Patrol",skills:["investigation","travel"],tools:["Brewer’s supplies"],features:"Inquisitive, Wary",goodAt:"Investigating strange tracks, knowing roads and bounds, and keeping watch at village inns.",lore:"Walking the bounds with a Shirriff aunt taught you to watch for Outsiders—and enjoy tales at The Ivy Bush."},
        {name:"Restless Farmer",skills:["animalHandling","nature"],tools:["Cook’s utensils","Herbalism kit"],features:"Faithful, Rustic",goodAt:"Handling ponies and beasts, reading weather and soil, and camp cooking or herb-lore.",lore:"Born to Southfarthing pipe-weed farming, your closeness to the earth awakens a longing to sleep beneath the stars."},
        {name:"Too Many Paths to Tread",skills:["athletics","explore"],tools:["Mason’s tools"],features:"Eager, Merry",goodAt:"Scouting wild paths, climbing and endurance on the road, and practical stonework.",lore:"You left a respectable Hardbottle mason’s workshop to follow wanderlust—perhaps even to ‘go and see Elves’."},
        {name:"Tookish Blood",skills:["deception","riddle"],tools:["Potter’s tools"],features:"Eager, Honourable",goodAt:"Clever misdirection, riddles and wordplay, and bold curiosity off the beaten track.",lore:"Since spotting Dwarves around a campfire, something Tookish in you shuns well-trodden paths for secret roads."},
        {name:"Witty Gentlehobbit",skills:["insight","persuasion"],tools:["Gaming set of choice"],features:"Fair-spoken, Merry",goodAt:"Reading people, smooth diplomacy in gentle company, and lively parlour games.",lore:"From landed Michel Delving gentry, you deflect whispers of your great-grandfather’s Tree-man tale with quick wit."}
      ]
    },
    {
      id:"bree",name:"Men of Bree",summary:"Plain-spoken crossroads dwellers who keep watch around Bree-hill.",
      quote:"“…four miles along the Road you’ll come upon a village, Bree under Bree-hill, with doors looking westward.”",
      lore:"Descendants of the first Men to dwell in Eriador, the Men of Bree live at an ancient crossroads where travellers from every quarter still pass through The Prancing Pony. Stocky, cheerful, and shrewd beneath a simple manner, Bree-folk favour practical simple weapons and know how to keep an eye on strange folk.",
      asi:{wis:1,cha:1},anyAsi:0,age:"18–40",size:"Medium",speed:30,living:"Common",
      skills:["insight"],skillChoices:null,weaponProfs:"",startingVirtue:true,shadowAdv:[],languages:"Westron",
      names:["Daisy","Fern","Flora","Lily","Myrtle","Poppy","Rose","Alfred","Bill","Bob","Carl","Giles","Nob","Oswald","Perry","Tom"],
      traits:[
        {title:"Pipe-weed Lore",desc:"Proficiency with pipes."},
        {title:"See Through a Brick Wall in Time",desc:"Proficiency in Insight."},
        {title:"Starting Virtue",desc:"Gain one common or Bree cultural virtue at 1st level."}
      ],
      subcultures:[],
      backgrounds:[
        {name:"Crossroads of the North",skills:["explore","persuasion"],tools:["Cobbler’s tools","Leatherworker’s tools","Weaver’s tools"],features:"Faithful, Generous",goodAt:"Welcoming strangers in parley, scouting local roads, and mending boots, packs, or cloaks.",lore:"Working in Bree’s family tailoring shop stirred your desire to follow the Road and see where strangers come from."},
        {name:"Forest-Dweller",skills:["nature","stealth"],tools:["Herbalism kit"],features:"Cunning, Rustic",goodAt:"Moving quietly through woods, knowing plants and wildlife, and gathering healing herbs.",lore:"Growing up near Chetwood, you learned wild foraging and heard Elves singing in the wind on quiet nights."},
        {name:"Gate-Warden",skills:["intimidation","perception"],tools:["Carpenter’s tools","Woodcarver’s tools"],features:"Inquisitive, Patient",goodAt:"Keeping sharp watch, turning away troublemakers, and carpentry or woodcraft.",lore:"Alongside woodworking you kept watch at Bree’s gates through cold starry nights."},
        {name:"No Longer Free from Care and Fear",skills:["deception","investigation"],tools:["Gaming set of choice","Musical instrument of choice"],features:"Inquisitive, Rustic",goodAt:"Picking up rumours, uncovering hidden threats, and blending into tavern crowds.",lore:"Listening to Rangers’ quiet tales taught you that Bree is an island surrounded by returning shadows."},
        {name:"Off with Dwarves",skills:["animalHandling","travel"],tools:["Land vehicles"],features:"Fair-spoken, Faithful",goodAt:"Caring for pack ponies, driving wagons, and keeping a Company moving on long journeys.",lore:"Caring for Dwarven ponies along the Road left you with an incurable wanderlust."},
        {name:"Up the Greenway",skills:["oldLore","riddle"],tools:["Mason’s tools","Potter’s tools","Smith’s tools"],features:"Fair-spoken, True-hearted",goodAt:"Recalling old southern tales, solving riddles, and practical craftwork.",lore:"Your grandfather came up the Greenway from the South across Tharbad, leaving you tales of old southern kings."}
      ]
    },
    {
      id:"rangers",name:"Rangers of the North",summary:"Watchful Dúnedain heirs of lost Arnor who patrol the Lone-lands.",
      quote:"…in the wild lands beyond Bree there were mysterious wanderers. The Bree-folk called them Rangers, and knew nothing of their origin.",
      lore:"The Rangers of the North are the last remnants in Eriador of the Dúnedain—noble Men of Westernesse whose kingdom of Arnor fell a thousand years ago. Tall, silent, and weathered in dark grey and green cloaks, they tirelessly patrol the Wild in secret to keep simple folk free from care and fear.",
      asi:{str:1,con:1,wis:1},anyAsi:1,age:"20–50",size:"Medium",speed:35,living:"Frugal",
      skills:[],skillChoices:{count:2,pool:["explore","hunting","oldLore","perception","stealth","travel"]},
      startingVirtue:false,shadowAdv:[],languages:"Westron, Sindarin",
      names:["Anwen","Finduilas","Gilraen","Idril","Ioreth","Morwen","Aragorn","Baranor","Damrod","Dírhael","Eradan","Halbarad","Iorlas","Ohtar"],
      traits:[
        {title:"Long Shanks",desc:"Base walking speed is 35 feet."},
        {title:"Wandering Folk",desc:"Proficiency in two of Explore, Hunting, Old Lore, Perception, Stealth, or Travel."}
      ],
      subcultures:[],
      backgrounds:[
        {name:"Counsellor",skills:["insight","riddle"],tools:["Pipes"],features:"Secretive, Subtle",goodAt:"Uncovering hidden truths, speaking in careful riddles, and judging character in council.",lore:"Trained to unravel lies and read honest hearts across Men, Elves, and Dwarves alike."},
        {name:"Far-Reaching Herald",skills:["athletics","travel"],tools:["Land vehicles"],features:"Bold, True-hearted",goodAt:"Forced marches, endurance across rough terrain, and guiding fast travel across regions.",lore:"You wandered the Northern Realm before age fourteen, carrying tidings among the scattered Rangers."},
        {name:"Hunter of Orcs",skills:["hunting","stealth"],tools:["Leatherworker’s tools","Woodcarver’s tools"],features:"Bold, Stern",goodAt:"Stalking enemies unseen, tracking Orc-bands, and maintaining bows, arrows, and leather gear.",lore:"You guard isolated farms from mountain Orc-raids, driving them back to their dark holes."},
        {name:"Keeper of Lore",skills:["investigation","oldLore"],tools:["Calligrapher’s supplies"],features:"Honourable, True-hearted",goodAt:"Deciphering ancient records of Arnor, investigating ruins, and preserving written lore.",lore:"You preserve the memory of lost Arnor, earning Elrond’s favour to study within Rivendell."},
        {name:"Protector of the Land",skills:["nature","medicine"],tools:["Herbalism kit"],features:"Honourable, Subtle",goodAt:"Wilderness craft, tending wounded companions with herbs, and guarding wild places.",lore:"Though Arnor’s kingdoms fell long ago, you keep the wild land itself safe and whole."},
        {name:"Watcher on the Border",skills:["explore","perception"],tools:["Cartographer’s tools"],features:"Secretive, Stern",goodAt:"Keeping sharp lookout on frontier patrols, scouting wild regions, and mapping terrain.",lore:"Drawn to maps and frontiers, you watch the borders and see quiet courage in simple folk."}
      ]
    }
  ];

  const CALLINGS = [
    {
      id:"captain",name:"Captain",hitDie:10,shadowPath:"Lure of Power",
      suggested:["str","cha","con"],
      quote:"He stood up, and seemed suddenly to grow taller. In his eyes gleamed a light, keen and commanding.",
      lore:"When the world is on the brink of ruin, Captains step forward to steady frightened hearts and hold the line. You lead not by fear or tyranny, but by example, courage, and trust.",
      summary:"A valiant fighter and leader of others.",
      saves:["con","cha"],armorProfs:"All armour, shields",weaponProfs:"Simple weapons, martial weapons",
      skillCount:2,skillPool:["animalHandling","athletics","insight","intimidation","persuasion","travel"],
      toolCount:0,toolPool:[],
      equipGroups:[
        {label:"Armour",options:[{label:"Ring-mail",items:["Ring-mail"]},{label:"Hide armour",items:["Hide armour"]}]},
        {label:"Primary Weapons",options:[{label:"Martial weapon + Shield",items:["@martial-melee:Long Sword","Shield"]},{label:"Martial + Simple weapon",items:["@martial-melee:Long Sword","@simple-melee:Spear"]}]},
        {label:"Ranged or Backup Weapons",options:[{label:"Bow + 20 Arrows",items:["Bow","Arrows (20)"]},{label:"Two simple weapons",items:["@simple-melee:Hatchet","@simple-melee:Hatchet"]}]}
      ],
      lvl1Features:[{title:"Leadership",desc:"Action: grant up to 2× Prof Bonus allies within 30 ft temporary HP equal to Captain level + CHA mod (1/short or long rest)."}]
    },
    {
      id:"champion",name:"Champion",hitDie:10,shadowPath:"Curse of Vengeance",
      suggested:["str","con","dex"],
      quote:"“War must be, while we defend our lives against a destroyer who would devour all…”",
      lore:"Champions meet the Shadow head-on with tempered steel and unyielding stamina. Whether as bow-masters of Dale or fierce axe-wielders from the Iron Hills, your road leads straight to battle.",
      summary:"A fierce warrior, skilled with weapons and armour.",
      saves:["str","con"],armorProfs:"All armour, shields",weaponProfs:"Simple weapons, martial weapons",
      skillCount:2,skillPool:["acrobatics","animalHandling","athletics","hunting","intimidation","perception"],
      toolCount:0,toolPool:[],
      equipGroups:[
        {label:"Armour & Great Bow",options:[{label:"Ring-mail",items:["Ring-mail"]},{label:"Hide armour",items:["Hide armour"]},{label:"Leather shirt + Great Bow + 20 Arrows",items:["Leather shirt","Great Bow","Arrows (20)"]}]},
        {label:"Melee Weapons",options:[{label:"Martial weapon + Shield",items:["@martial-melee:Battle Axe","Shield"]},{label:"Martial + Simple weapon",items:["@martial-melee:Long Sword","@simple-melee:Dagger"]}]},
        {label:"Ranged or Backup Weapons",options:[{label:"Bow + 20 Arrows",items:["Bow","Arrows (20)"]},{label:"Two simple weapons",items:["@simple-melee:Spear","@simple-melee:Dagger"]}]}
      ],
      lvl1Features:[
        {title:"Fighting Style",desc:"Choose Archery (+2 ranged hit), Defence (+1 AC in armour), Duelling (+2 melee dmg), Great Weapon Fighting, Protection, or Two-Weapon Fighting."},
        {title:"Surge of Vigour",desc:"Bonus action: Attack/Dash/Disengage/Dodge OR regain 1d8 + Champion level + CON mod HP (1/short or long rest)."}
      ]
    },
    {
      id:"messenger",name:"Messenger",hitDie:8,shadowPath:"Wandering-madness",
      suggested:["dex","cha","wis"],
      quote:"“Elrond is sending Elves, and they will get in touch with the Rangers, and maybe with Thranduil’s folk in Mirkwood.”",
      lore:"Bridging the lonely leagues between sundered realms, Messengers carry urgent warnings, tidings of hope, and wise counsel across wild roads faster than ordinary travellers can endure.",
      summary:"Experienced traveller and advisor carrying tidings afar.",
      saves:["dex","cha"],armorProfs:"Light armour",weaponProfs:"Simple weapons, short swords, swords",
      skillCount:4,skillPool:["animalHandling","explore","hunting","insight","intimidation","oldLore","perception","performance","persuasion","riddle","stealth","travel"],
      toolCount:1,toolPool:ALL_TOOLS,
      equipGroups:[
        {label:"Primary Blade",options:[{label:"Short Sword",items:["Short Sword"]},{label:"Sword",items:["Sword"]}]},
        {label:"Armour or Bow",options:[{label:"Leather shirt",items:["Leather shirt"]},{label:"Bow + 20 Arrows",items:["Bow","Arrows (20)"]}]},
        {label:"Travelling Weapon",options:[{label:"Any simple weapon",items:["@simple-melee:Dagger"]}]}
      ],
      lvl1Features:[
        {title:"Folk-Lore",desc:"Proficient and double proficiency in Old Lore checks about Free Peoples’ customs."},
        {title:"Tireless and Swift",desc:"+5 ft speed (not in heavy armour); add Messenger level to Journey fatigue saves."},
        {title:"Unarmoured Defence",desc:"While wearing no armour and no shield, AC = 10 + DEX + CHA."}
      ]
    },
    {
      id:"scholar",name:"Scholar",hitDie:8,shadowPath:"Lure of Secrets",
      suggested:["int","wis","dex"],
      quote:"“Speak no secrets! Here is a scholar in the Ancient Tongue.”",
      lore:"While common folk distrust book-learning, Scholars know that ancient songs, forgotten tongues, and healing herbs hold the keys to withstanding the Shadow without losing heart.",
      summary:"Master of ancient lore, crafts, and healing arts.",
      saves:["int","wis"],armorProfs:"Light armour",weaponProfs:"Simple weapons",
      skillCount:3,skillPool:["animalHandling","insight","investigation","medicine","nature","oldLore","performance","riddle","travel"],
      toolCount:2,toolPool:["Calligrapher’s supplies","Cartographer’s tools","Herbalism kit","Musical instrument of choice","Navigator’s tools","Pipes"],
      equipGroups:[
        {label:"Armour or Bow",options:[{label:"Leather shirt",items:["Leather shirt"]},{label:"Bow + 20 Arrows",items:["Bow","Arrows (20)"]}]},
        {label:"Healer’s Kit & Weapon",options:[{label:"Healer’s kit + Simple weapon",items:["@simple-melee:Staff","Healer’s kit"]}]}
      ],
      lvl1Features:[
        {title:"Crafts (1 Slot)",desc:"Learn 1 Craft; regain expended Craft slots on short or long rest."},
        {title:"Rhymes of Lore (d6)",desc:"Bonus action: grant ally within 30 ft a d6 Lore die (INT mod / Long Rest)."},
        {title:"Unarmoured Defence",desc:"While wearing no armour and no shield, AC = 10 + DEX + WIS."}
      ]
    },
    {
      id:"treasure-hunter",name:"Treasure Hunter",hitDie:8,shadowPath:"Dragon-sickness",
      suggested:["dex","int","cha"],
      quote:"Far over the Misty Mountains cold, To dungeons deep and caverns old…",
      lore:"Clever scouts, burglars, and spies who slip unseen past watchful foes to recover stolen heirlooms or uncover enemy plots—always wary of the lure of Dragon-sickness.",
      summary:"Cunning adventurer seeking what was lost.",
      saves:["dex","int"],armorProfs:"Light armour",weaponProfs:"Simple weapons, short swords, swords",
      skillCount:4,skillPool:["acrobatics","athletics","deception","insight","investigation","oldLore","perception","persuasion","riddle","sleightOfHand","stealth","travel"],
      toolCount:1,toolPool:["Cartographer’s tools","Gaming set of choice","Thieves’ tools"],
      equipGroups:[
        {label:"Primary Blade",options:[{label:"Short Sword",items:["Short Sword"]},{label:"Sword",items:["Sword"]}]},
        {label:"Ranged or Close Option",options:[{label:"Bow + 20 Arrows",items:["Bow","Arrows (20)"]},{label:"Any simple weapon",items:["@simple-melee:Dagger"]}]},
        {label:"Armour & Blade",options:[{label:"Leather shirt + Simple weapon",items:["Leather shirt","@simple-melee:Dagger"]}]}
      ],
      lvl1Features:[
        {title:"Expertise",desc:"Double proficiency bonus for two chosen skill or tool proficiencies."},
        {title:"Sneak Attack (1d6)",desc:"Once per turn, +1d6 damage with finesse/ranged weapon when you have advantage or an ally within 5 ft."}
      ]
    },
    {
      id:"warden",name:"Warden",hitDie:10,shadowPath:"Path of Despair",
      suggested:["dex","wis","con"],
      quote:"“Travellers scowl at us, and countrymen give us scornful names.”",
      lore:"Sworn to guard quiet borders from dangers outside the fence, Wardens blend martial skill with deep knowledge of the wild—bearing thankless watch in rain and frost.",
      summary:"Protector of the wild blending martial prowess and lore of the land.",
      saves:["str","wis"],armorProfs:"Light armour, medium armour, shields",weaponProfs:"Simple weapons, martial weapons",
      skillCount:3,skillPool:["animalHandling","athletics","explore","hunting","insight","investigation","nature","perception","travel"],
      toolCount:0,toolPool:[],
      equipGroups:[
        {label:"Armour",options:[{label:"Hide armour",items:["Hide armour"]},{label:"Leather shirt",items:["Leather shirt"]}]},
        {label:"Primary Weapons",options:[{label:"Martial weapon + Shield",items:["@martial:Long Sword","Shield"]},{label:"Martial + Simple weapon",items:["@martial-melee:Great Spear","@simple-melee:Dagger"]}]},
        {label:"Ranged or Throwing Gear",options:[{label:"Great Bow + 20 Arrows",items:["Great Bow","Arrows (20)"]},{label:"Two simple weapons",items:["@simple-melee:Short Spear","@simple-melee:Short Spear"]}]}
      ],
      lvl1Features:[
        {title:"Shadow-Lore",desc:"Choose a Favoured Foe: +WIS to damage & saves vs them, Adv on Hunting/Perception."},
        {title:"Warded Lands",desc:"Double prof on INT/WIS checks in Warded Land; cover multiple Journey roles without −5 penalty & Adv on fatigue saves."}
      ]
    }
  ];

  const COMMON_VIRTUES = [
    {id:"confidence",name:"Confidence",asi:["int","wis","cha"],desc:"+1 INT, WIS, or CHA (max 20); gain saving throw proficiency in INT, WIS, or CHA (your choice)."},
    {id:"dour-handed",name:"Dour-Handed",asi:["str"],desc:"+1 STR (max 20); +1 bonus to weapon damage rolls using Strength."},
    {id:"hardiness",name:"Hardiness",asi:["con"],hpPerLevel:1,desc:"+1 CON (max 20); HP maximum increases by your current level when gained, then +1 more each later level."},
    {id:"mastery",name:"Mastery",asi:["str","dex","con","int","wis","cha"],desc:"+1 any ability (max 20); gain proficiency in one skill, tool, or weapon of your choice, and gain Expertise in one skill or tool you are proficient in."},
    {id:"nimbleness",name:"Nimbleness",asi:["dex"],acBonus:1,desc:"+1 DEX (max 20); +1 bonus to AC while not incapacitated and not using a shield."},
    {id:"prowess",name:"Prowess",asi:["str","dex","con","int","wis","cha"],prowess:true,desc:"+2 to one ability score or +1 to two ability scores (maximum 20)."}
  ];

  const CULTURAL_VIRTUES = {
    bardings:[
      {id:"dragon-slayer",name:"Dragon-Slayer",asi:["str","dex"],desc:"+1 STR or DEX (max 20); Advantage on attack rolls against Large or larger creatures."},
      {id:"dwarf-friend",name:"Dwarf-Friend",asi:["cha"],desc:"+1 CHA (max 20); double proficiency (Expertise) on Persuasion, Advantage when dealing with Dwarves, Company Fellowship +1; with a friendly Dwarf within 5 ft (at least one of you not incapacitated), spend 1 Fellowship to impose Disadvantage on an attack against either of you."},
      {id:"fierce-shot",name:"Fierce Shot",asi:["str","dex"],desc:"+1 STR or DEX (max 20); ranged attacks use STR or DEX (same for attack and damage); if you moved no more than half speed this turn and hit, use a bonus action for +1d4 damage of the weapon’s type."},
      {id:"high-destiny",name:"High Destiny",asi:["con"],desc:"+1 CON (max 20); Advantage on Death saving throws, and regain 1 HP whenever you become stable."},
      {id:"stout-hearted-barding",name:"Stout-Hearted",asi:["wis","cha"],desc:"+1 WIS or CHA (max 20); Advantage on CHA saving throws, and cannot be frightened by non-undead."},
      {id:"language-of-birds",name:"The Language of Birds",asi:["int","wis"],desc:"+1 INT or WIS (max 20); talk with birds; magical success on bird-related Nature and Animal Handling checks; outdoors, gain Advantage on a check, attack, or save (Proficiency Bonus uses per Long Rest)."}
    ],
    dwarves:[
      {id:"baruk-khazad",name:"Baruk Khazâd!",asi:["str","cha"],desc:"+1 STR or CHA (max 20); bonus action: hostiles within 30 ft who can see and hear you make a CHA (Intimidation) check vs DC 8 + Prof + STR or CHA mod (your choice), or are frightened of you until the end of your next turn (attacks against them have Advantage). Once per short or long rest."},
      {id:"broken-spells",name:"Broken Spells",asi:["str","dex","con","int","wis","cha"],desc:"+1 any ability (max 20); pick three proficient skills or tools—checks made with them can be magical successes (Proficiency Bonus uses per Long Rest)."},
      {id:"dark-for-dark-business",name:"Dark for Dark Business",asi:["wis"],desc:"+1 WIS (max 20); no dim-light penalty to sight Perception; in dim light, darkness, or underground, gain Advantage on an ability check, attack roll, or saving throw (Proficiency Bonus uses per Long Rest)."},
      {id:"durins-way",name:"Durin’s Way",asi:["dex"],desc:"+1 DEX (max 20); with half or three-quarters cover, gain an extra +1 AC and +1 to DEX saving throws; being unseen gives attackers no Advantage against you."},
      {id:"stone-hard",name:"Stone-Hard",asi:["con"],desc:"+1 CON (max 20); when reduced to 0 HP but not killed outright, you may drop to 1 HP instead. Once per short or long rest."},
      {id:"untameable-spirit",name:"Untameable Spirit",asi:["int","wis"],desc:"+1 INT or WIS (max 20); immune to charmed; Advantage on INT saving throws."}
    ],
    elves:[
      {id:"against-the-unseen",name:"Against the Unseen",asi:["wis","cha"],desc:"+1 WIS or CHA (max 20); Advantage on CHA saving throws; cannot be frightened by Undead."},
      {id:"deadly-archery",name:"Deadly Archery",asi:["dex"],desc:"+1 DEX (max 20); bonus action (only if you have not moved this turn): Advantage on your next ranged attack this turn; speed becomes 0 until the end of your turn."},
      {id:"elbereth-gilthoniel",name:"Elbereth Gilthoniel!",asi:["int","wis","cha"],desc:"+1 INT, WIS, or CHA (max 20); while not Miserable, gain Advantage on an ability check, attack roll, or saving throw (Proficiency Bonus uses per Long Rest)."},
      {id:"elvish-spirit",name:"Elvish Spirit",asi:["con"],desc:"+1 CON (max 20); meditate 4+ hours to reduce Exhaustion by 1 and regain all HP (not usable with a long rest in the last 24 hours or at 0 HP). Once per long rest."},
      {id:"gleam-of-wrath",name:"Gleam of Wrath",asi:["str","dex"],desc:"+1 STR or DEX (max 20); bonus action: melee weapon sheds dim sunlight out to its reach until the start of your next turn and deals radiant damage. On a weapon critical, roll one damage die again as extra radiant."},
      {id:"memory-of-ancient-days",name:"Memory of Ancient Days",asi:["int","wis"],desc:"+1 INT or WIS (max 20); bonus to Journey pathfinding checks equal to INT mod (min +1). When you are the Journey Event target, roll as Border Land if in Wild Land, and as Wild Land if in Dark Land."}
    ],
    hobbits:[
      {id:"art-of-disappearing",name:"Art of Disappearing",asi:["dex"],desc:"+1 DEX (max 20); double proficiency (Expertise) on Stealth; you can hide when only lightly obscured."},
      {id:"brave-at-a-pinch",name:"Brave at a Pinch",asi:["str","dex","con","int","wis","cha"],desc:"+1 any ability (max 20); gain Heroic Inspiration when a hostile creature or harmful effect gives you a condition or Exhaustion, or when you drop to half HP or less."},
      {id:"small-folk",name:"Small Folk",asi:["dex"],desc:"+1 DEX (max 20); while not incapacitated, Medium or larger creatures cannot gain Advantage on attacks against you, and you do not provoke their opportunity attacks."},
      {id:"sure-at-the-mark",name:"Sure at the Mark",asi:["dex"],desc:"+1 DEX (max 20); proficient with improvised weapons; ranged improvised attacks use STR or DEX for attack and damage; bonus action for Advantage on your next ranged attack this turn (only if no reaction taken this turn, then no reactions until your next turn)."},
      {id:"three-is-company",name:"Three is Company",asi:["cha"],desc:"+1 CHA (max 20); Company Fellowship +1; when you or a companion you can see spends Fellowship, up to Proficiency Bonus companions who can see or hear you gain Heroic Inspiration."},
      {id:"tough-as-old-tree-roots",name:"Tough as Old Tree-Roots",asi:["con"],desc:"+1 CON (max 20); Hit Dice spent to heal give their maximum."}
    ],
    bree:[
      {id:"bree-pony",name:"Bree-Pony",asi:["wis"],desc:"+1 WIS (max 20); a loyal pony using your Proficiency Bonus (added to its ability scores, AC, checks, and saves) with Hit Dice = your level (min 2). Acts on your initiative at your direction (acts alone if you are absent or incapacitated), makes no opportunity attacks, and only takes Dash, Disengage, or Dodge unless you spend your action. Replaceable at Yule if it dies."},
      {id:"defiance",name:"Defiance",asi:["con"],desc:"+1 CON (max 20); bonus action: spend one Hit Die to heal yourself."},
      {id:"desperate-courage",name:"Desperate Courage",asi:["str","dex","con","int","wis","cha"],desc:"+1 any ability (max 20); gain Heroic Inspiration whenever you gain Shadow points."},
      {id:"friendly-familiar",name:"Friendly and Familiar",asi:["cha"],desc:"+1 CHA (max 20); Company Fellowship +1; double proficiency (Expertise) on Insight; Advantage on the first Persuasion check with Dwarves, Elves, Hobbits, and Men (not Dúnedain)."},
      {id:"news-from-bree",name:"Strange as News from Bree",asi:["int","wis"],desc:"+1 INT or WIS (max 20); Investigation proficiency (or Expertise if already proficient); gain a rumour each Fellowship Phase."},
      {id:"art-of-smoking",name:"The Art of Smoking",asi:["int","wis","cha"],desc:"+1 INT, WIS, or CHA (max 20); double proficiency (Expertise) on checks with pipes; gain Heroic Inspiration from your pipe Proficiency Bonus times per Long Rest (instead of once)."}
    ],
    rangers:[
      {id:"endurance-of-the-ranger",name:"Endurance of the Ranger",asi:["con"],lore:"They say that a Ranger with a clear trail to follow can never be weary. You hope the saying will prove true, as it will be your fate to often travel in haste, to seek distant lands on urgent errands or to relentlessly hunt your enemies.",quote:"“Hardy is the race of Elendil!”",desc:"+1 CON (max 20); you have Advantage on Constitution saving throws."},
      {id:"foresight-of-their-kindred",name:"Foresight of their Kindred",asi:["wis"],lore:"The Rangers of the North still possess a measure of the foresight that their ancestors possessed in full. In the Twilight of the Third Age, this gift manifests as a sense of watchfulness, and of fear, arising to warn a Ranger of a danger that has not yet come to pass.",quote:"“And I say to you: if you pass the doors of Moria, beware!”",desc:"+1 WIS (max 20); gain Foresight points = WIS mod (min 1). Spend 1 point after a d20 roll (before outcome) when you or a creature you can see makes a check, attack, or save to reroll and use the new result, or after a Journey Events roll to roll a d20 and choose which roll is used. Regain all on a Long Rest."},
      {id:"heir-of-arnor",name:"Heir of Arnor",asi:["str","dex","con","int","wis","cha"],lore:"The days of your folk have darkened, and not many of you remain; but ever the memory of the Kings is passed from generation to generation. An artefact going back to the days of Lost Arnor has been in your family’s possession for unbroken generations.",quote:"“Here is the ring of Barahir,” he said, “the token of our kinship from afar; and here also are the shards of Narsil.”",desc:"+1 any ability (max 20); with the Loremaster, use Chapter 7 rules to create a Wondrous Item or a Famous Weapon with one enchanted reward (a Famous Weapon can also take up to two non-enchanted Rewards)."},
      {id:"royalty-revealed",name:"Royalty Revealed",asi:["str","cha"],lore:"Your kin belong to a bloodline of kings, but they have learnt to hide from their enemies in the twilight years of their kingdom. Should you choose to reveal your heritage, your noble bearing will cause your allies to cast away their doubts.",quote:"Aragorn threw back his cloak… and the bright blade of Andúril shone like a sudden flame as he swept it out. “Elendil!” he cried.",desc:"+1 STR or CHA (max 20); bonus action: choose up to 2× Proficiency Bonus friendly creatures (including yourself) within 30 ft who can see or hear you. Until the end of your next turn, each gains Advantage on attack rolls and CHA (Intimidation) checks, immunity to frightened, and temporary HP = your STR or CHA mod (min 1) until depleted or rest. Once per short or long rest."},
      {id:"strength-of-will",name:"Strength of Will",asi:["wis","cha"],lore:"You have been raised in a land dotted with desolate ruins and burial mounds. You have heard the dead whisper with cold voices out of lonely barrows, while ghostly lights dance on haunted hills. When your will strengthens your heart, there is hardly anything in this world that can dismay you.",quote:"“Does he feel no fear?” muttered the Dwarf.",desc:"+1 WIS or CHA (max 20); Advantage on Charisma saving throws, plus a bonus to Charisma saving throws equal to your Wisdom modifier (min +1)."},
      {id:"ways-of-the-wild",name:"Ways of the Wild",asi:["wis"],lore:"The Rangers of the North roam ceaselessly, hunting for wicked things and guarding all frontiers. For you the Wild has become as familiar as the road that leads home is familiar to Hobbits, and the land itself may reveal useful tidings.",quote:"“Where sight fails the earth may bring us rumour,” said Aragorn. “The land must groan under their hated feet.”",desc:"+1 WIS (max 20); take multiple Journey roles without penalties; gain proficiency in Explore, Hunting, or Travel (or Expertise in one if already proficient in all three); obtain a magical success on a proficient Wisdom skill check (Proficiency Bonus uses per Long Rest)."}
    ]
  };

  const CRAFTS = [
    {id:"beast-craft",name:"Beast-Craft",desc:"Speak with beasts; spend 1 craft slot (Action, 30 ft) to contest Animal Handling vs Insight to charm a beast for 24 hr (permanently on magical success vs CR ≤ 1/8; Int ≥ 4 immune; +1 beast at 5th, +2 at 9th)."},
    {id:"hand-craft",name:"Hand-Craft",desc:"Fellowship Phase: spend 1 craft slot (while proficient with related tool; 2 items if Expertise) to upgrade armour/shield with a Reward (+1 AC at 5th), weapon with a Reward (+1 hit/dmg at 5th, magical on magical success), or other item with a Blessing die (Marvellous Artefact on magical success)."},
    {id:"leech-craft",name:"Leech-Craft",desc:"Action: spend 1 craft slot (5 ft) for DC 10 Medicine (Healer’s kit use = 10 on d20) to heal (check − 10, min 1) HP, or at 5th level cure 1 disease or neutralise 1 poison."},
    {id:"rune-craft",name:"Rune-Craft",desc:"Read/write runes; spend 1 slot at rest end (Old Lore DC 10/15/20) to identify magical items. Fellowship Phase: spend 1 slot (2 items at 5th) to inscribe +1 saving throw runes or Bane on a weapon/shield (doubles reward effects vs Bane)."},
    {id:"song-craft",name:"Song-Craft",desc:"Action: spend 1 slot (30 ft), Performance vs Riddle: suppress charmed/frightened, make foes indifferent, or apply ±1d4 to attacks & saves until end of next turn (extend up to 1 min via bonus action at 5th)."},
    {id:"speech-craft",name:"Speech-Craft",desc:"Advantage on CHA checks with Elves. Action: spend 1 slot (30 ft, non-Elf/Wizard) to frighten for 1 min (Intimidation contest) or issue a 1-word command like Fall/Flee/Halt (Intimidation/Persuasion vs Insight; +1 target at 5th, +2 at 9th)."},
    {id:"weapon-craft",name:"Weapon-Craft",desc:"Gain proficiency in a chosen weapon; if finesse or ranged, use INT, WIS, or CHA for attack and damage. On hit, spend 1 craft slot for extra weapon damage dice equal to Proficiency Bonus."},
    {id:"wood-craft",name:"Wood-Craft",desc:"Use INT (Nature) in place of WIS (Explore/Hunting). Spend 1 hr + 1 slot vs terrain DC (disadvantage in autumn/winter): grant (check − DC, min 1) creatures +5 Stealth (1 hr; +10 at 5th), +5 Passive Perception (8 hr; +10 at 5th), or forage food & water."}
  ];

  const SHADOW_PATHS = {
    "Curse of Vengeance":[
      {step:1,name:"Spiteful",desc:"You often repay real or imagined wrongs with vicious rudeness."},
      {step:2,name:"Brutal",desc:"You react violently to provocations and show little restraint."},
      {step:3,name:"Cruel",desc:"You don’t care if your actions cause pain and suffering, and are needlessly savage."},
      {step:4,name:"Murderous",desc:"You consider killing a natural way to achieve a goal or get your way."}
    ],
    "Dragon-Sickness":[
      {step:1,name:"Grasping",desc:"You seek to accumulate gold and precious items above all else."},
      {step:2,name:"Mistrustful",desc:"Even the good advice of friends appears to mask dubious intentions toward your hoard."},
      {step:3,name:"Deceitful",desc:"You feel no shame in misleading others with lies and stratagems for gain."},
      {step:4,name:"Thieving",desc:"Anything you desire can be yours—you just have to take it."}
    ],
    "Lure of Power":[
      {step:1,name:"Resentful",desc:"You become bitter and angry with those you ought to lead."},
      {step:2,name:"Arrogant",desc:"You underline your own importance, often belittling companions."},
      {step:3,name:"Overconfident",desc:"Overweening pride blinds you to your own limits and risks others."},
      {step:4,name:"Tyrannical",desc:"You go to any lengths to enforce your will; dissent is seen as betrayal."}
    ],
    "Lure of Secrets":[
      {step:1,name:"Haughty",desc:"You turn aside advice and offers of help from others."},
      {step:2,name:"Scornful",desc:"You treat others’ proposals with disdain and mock presumed inadequacy."},
      {step:3,name:"Scheming",desc:"You keep thoughts secret and only pretend to agree while following your own plans."},
      {step:4,name:"Traitorous",desc:"You cannot be trusted to keep your word and may betray friends for advantage."}
    ],
    "Path of Despair":[
      {step:1,name:"Troubled",desc:"A sense of disquiet makes it hard to read situations clearly or counsel others."},
      {step:2,name:"Wavering",desc:"Caution undermines action; you vacillate between choices."},
      {step:3,name:"Guilt-ridden",desc:"Remorse for past failures pushes you to refuse daring courses of action."},
      {step:4,name:"Fearful",desc:"Beset by dread, you cannot bring yourself to risk yourself or those you care for."}
    ],
    "Wandering-Madness":[
      {step:1,name:"Idle",desc:"Easily distracted, it takes a lot to stir you into action."},
      {step:2,name:"Forgetful",desc:"Often daydreaming and absent-minded, forgetting important things."},
      {step:3,name:"Uncaring",desc:"You lose touch with the world and struggle to feel compassion."},
      {step:4,name:"Cowardly",desc:"You care only for your own safety and flee when threats arise."}
    ]
  };

  const PATRONS = [
    {id:"prince-imrahil",name:"Prince Imrahil (Campaign Patron)",points:1,favours:["Captain","Champion"],benefit:"Spend 1 Fellowship point to roll an additional d20 after an attack roll (before the outcome is determined), and choose which d20 is used."},
    {id:"balin",name:"Balin, son of Fundin",points:1,favours:["Captain","Champion"],benefit:"Balin’s Counsel: spend 1 Fellowship point to roll an extra d20 after an attack roll (before outcome) and choose."},
    {id:"bilbo",name:"Bilbo Baggins",points:2,favours:["Scholar","Treasure Hunter"],benefit:"Bilbo’s Hospitality: Meet Patron raises Fellowship rating by +1 until the next Fellowship Phase."},
    {id:"cirdan",name:"Círdan the Shipwright",points:1,favours:["Messenger","Scholar"],benefit:"The Shipwright’s Foresight: spend 1 Fellowship point for an extra d20 after an ability check (before outcome); Meet Patron grants a rumour."},
    {id:"gandalf",name:"Gandalf the Grey",points:2,favours:["Captain","Messenger"],benefit:"Wisdom of the Grey Pilgrim: spend 1 Fellowship point for an extra d20 after a saving throw (before outcome) and choose."},
    {id:"gilraen",name:"Gilraen, daughter of Dírhael",points:0,favours:["Champion","Warden"],benefit:"Gilraen’s Folk: spend 1 Fellowship at journey start for a second d20 on Journey Events in old Arnor; Meet Patron grants a rumour."},
    {id:"goldberry-bombadil",name:"Lady Goldberry and Tom Bombadil",points:2,favours:["Treasure Hunter","Warden"],benefit:"Master of Wood, Water and Hill: spend all remaining Fellowship to call Tom or Goldberry’s aid in Tom’s country."}
  ];

  window.LOTRR_DATA = {
    SKILLS,SKILL_DESCS,TOOL_DESCS,INSTRUMENTS,GAMING_SETS,ALL_TOOLS,
    WEAPONS,ARMOURS,EXTRA_GEAR,STARTING_PACKS,CULTURES,CALLINGS,
    COMMON_VIRTUES,CULTURAL_VIRTUES,CRAFTS,SHADOW_PATHS,PATRONS
  };
})();
