(function () {
  "use strict";

  const FIGHTING_STYLES = [
    { id:"archery", name:"Archery", desc:"Gain a +2 bonus to attack rolls you make with ranged weapons." },
    { id:"defence", name:"Defence", desc:"While you are wearing armour, gain a +1 bonus to AC." },
    { id:"duelling", name:"Duelling", desc:"When wielding a melee weapon in one hand and no other weapons, gain a +2 bonus to damage rolls with that weapon." },
    { id:"great-weapon", name:"Great Weapon Fighting", desc:"With a two-handed or versatile melee weapon wielded in two hands, treat any roll of 4 or less on a damage die as a 5." },
    { id:"protection", name:"Protection", desc:"Reaction (with shield or finesse weapon): add your proficiency bonus to AC against an attack hitting you or an ally within 5 ft." },
    { id:"two-weapon", name:"Two-Weapon Fighting", desc:"When engaging in two-weapon fighting, add your ability modifier to the damage of the second attack." }
  ];

  const REWARDS = [
    { id:"close-fitting", name:"Close-fitting", target:"Armor", desc:"While wearing this armour, any critical hit against you becomes a normal hit." },
    { id:"cunning-make", name:"Cunning-make", target:"Armor", desc:"Armour is half weight; removes fatigue disadvantage (or raises max DEX bonus to AC by +1)." },
    { id:"fell", name:"Fell", target:"Weapon", desc:"When you score a critical hit with this weapon, roll two additional weapon damage dice." },
    { id:"grievous", name:"Grievous", target:"Weapon", desc:"Gain a +1 bonus to damage rolls with this weapon." },
    { id:"keen", name:"Keen", target:"Weapon", desc:"Attacks with this weapon score a critical hit on a d20 roll of 19–20." },
    { id:"reinforced", name:"Reinforced", target:"Shield", desc:"While holding this shield, gain an extra +1 bonus to AC (+3 total)." }
  ];

  const SUBCLASSES = {
    captain: {
      label: "Captain Title",
      options: [
        {
          id:"chieftain", name:"Chieftain",
          lvl3:[{ title:"Challenge", desc:"Bonus action (1/short or long rest): mark a foe within 10 ft for 1 min—gain Advantage on melee attacks vs it; target makes Wisdom (Insight) check (DC 8 + Prof + CHA) or has Disadvantage attacking others." }],
          lvl7:[{ title:"Pursuer of Foes", desc:"Creatures provoke opportunity attacks even if they Disengage; hitting with an opportunity attack drops target’s speed to 0." }]
        },
        {
          id:"thane", name:"Thane",
          lvl3:[{ title:"Bright Blade", desc:"Bonus action (1/short or long rest): imbue a melee weapon for 1 min—add CHA mod to attack rolls (min +1), and hitting grants the next ally’s attack Advantage." }],
          lvl7:[{ title:"Tireless Leader", desc:"You and friendly creatures within 10 ft suffer Exhaustion as if it were 1 level lower." }]
        }
      ]
    },
    champion: {
      label: "Champion Way",
      options: [
        {
          id:"sharp-shooter", name:"Sharp-Shooter",
          lvl3:[
            { title:"Bonus Proficiency (Perception)", desc:"Gain proficiency in Perception (or Expertise if already proficient)." },
            { title:"Mighty Shot", desc:"Once per turn on a ranged attack, roll the weapon’s damage die and subtract it from the attack roll; on a hit, deal +2 extra weapon damage dice." }
          ],
          lvl7:[{ title:"True Shot", desc:"Once per turn, forgo one ranged Attack action attack to make your next ranged hit this turn an automatic critical hit." }]
        },
        {
          id:"slayer", name:"Slayer",
          lvl3:[
            { title:"Sterner Than Steel", desc:"Your hit point maximum increases by +3, plus +1 each Champion level." },
            { title:"Battle-Fury", desc:"Attack recklessly on your first turn attack: Advantage on STR melee attacks, +half Prof bonus damage, resistance to B/P/S damage until next turn (enemies gain Adv vs you)." }
          ],
          lvl7:[{ title:"War-Hardened", desc:"Advantage on Initiative, STR checks, and STR saves; cannot be surprised while conscious." }]
        }
      ]
    },
    messenger: {
      label: "Messenger Path",
      options: [
        {
          id:"counsellor", name:"Counsellor",
          lvl3:[
            { title:"Bonus Proficiencies", desc:"Gain proficiency (or Expertise) in two of Deception, Insight, Intimidation, Performance, Persuasion, Riddle." },
            { title:"Words of Guard and Guiding", desc:"Bonus action to make a CHA check or Help; Help range extends to 30 ft." }
          ],
          lvl7:[{ title:"A Dangerous Gift", desc:"Advantage on INT (Riddle) and WIS (Insight) checks; reroll 1 failed Interaction check per council." }]
        },
        {
          id:"herald", name:"Herald",
          lvl3:[
            { title:"Forth to Battle", desc:"Gain proficiency with medium armour, shields, and martial weapons; add CHA mod to Initiative." },
            { title:"Fighting Style (Herald)", desc:"Choose Archery, Defence, Duelling, or Two-Weapon Fighting." }
          ],
          lvl7:[{ title:"Extra Attack", desc:"Attack twice whenever you take the Attack action on your turn." }]
        }
      ]
    },
    scholar: {
      label: "Scholar Tradition",
      options: [
        {
          id:"healing", name:"Healing",
          lvl3:[
            { title:"Bonus Proficiencies (Medicine & Herbalism)", desc:"Gain proficiency (or Expertise) in Medicine and with the herbalism kit." },
            { title:"Wise Leechcraft", desc:"Add WIS mod (min +1) to Medicine checks, Hands of a Healer healing, and extra Rhymes of Lore uses for Medicine (which automatically take max Lore die)." }
          ],
          lvl7:[{ title:"A Cure for Weariness", desc:"During a short rest, reduce a creature’s Exhaustion level by 1 (WIS mod uses / Long Rest)." }]
        },
        {
          id:"lore", name:"Lore",
          lvl3:[
            { title:"Bonus Proficiencies (Old Lore & Calligrapher)", desc:"Gain proficiency (or Expertise) in Old Lore and with calligrapher’s supplies." },
            { title:"Lore-Master", desc:"Creatures rolling your Lore die may reroll it and keep either result." }
          ],
          lvl7:[{ title:"Words of Command", desc:"Obtain a magical success when rolling a Lore die on a non-Medicine skill check (INT mod uses / Long Rest)." }]
        }
      ]
    },
    "treasure-hunter": {
      label: "Treasure Hunter Speciality",
      options: [
        {
          id:"burglar", name:"Burglar",
          lvl3:[
            { title:"Clever-Handed", desc:"Use Cunning Action bonus action to make a Sleight of Hand check or Use an Object." },
            { title:"Tree-Climber", desc:"Climbing costs no extra movement; add DEX mod to Athletics climb/jump checks and running jump distance." }
          ],
          lvl7:[{ title:"Quiet-Footed", desc:"Advantage on Sleight of Hand and Stealth checks if you move ≤ half speed on that turn." }]
        },
        {
          id:"spy", name:"Spy",
          lvl3:[
            { title:"Cunning Eye", desc:"Add INT mod to Insight and Perception checks; use Cunning Action to take the Search action." },
            { title:"Weak Spot", desc:"Bonus action: Investigation or Perception vs target Stealth within 30 ft to unlock Sneak Attack against it for 1 min." }
          ],
          lvl7:[{ title:"Sharp-Eyed", desc:"Advantage on Investigation and Perception checks if you move ≤ half speed on that turn." }]
        }
      ]
    },
    warden: {
      label: "Warden Oath",
      options: [
        {
          id:"forayer", name:"Forayer",
          lvl3:[
            { title:"Bonus Proficiency (Stealth)", desc:"Gain Stealth proficiency (or Expertise if already proficient / in Warded Lands)." },
            { title:"Ambusher", desc:"Add WIS mod to Initiative; Advantage vs creatures that haven’t acted yet; Sneak Attack (1d6, 2d6 at 7th)." }
          ],
          lvl7:[{ title:"Harrier", desc:"Take the Hide action as a bonus action on your turn." }]
        },
        {
          id:"hunter", name:"Hunter",
          lvl3:[
            { title:"Bonus Proficiency (Hunting)", desc:"Gain Hunting proficiency (or Expertise if already proficient / tracking Favoured Foes)." },
            { title:"Hunter’s Prey", desc:"Choose Foe-Hammer (+1 weapon die vs wounded foes), Goblin-Cleaver (extra attack vs adjacent foe), or Troll-Killer (extra attack vs Large+ foe)." }
          ],
          lvl7:[{ title:"Defensive Tactics", desc:"Choose Multiattack Defence (+Prof AC after 1st hit/miss), Stout Resistance (extra save prof), or Swift to Fly (bonus action Disengage)." }]
        }
      ]
    }
  };

  // Level 2-10 progression entries per calling
  const CALLING_LEVELS = {
    captain: {
      2: { choices:["fightingStyle","craftOrVirtue"], features:[{ title:"Fighting Style", desc:"Adopt a martial Fighting Style." }] },
      3: { choices:["subclass","reward"], features:[{ title:"Valiant", desc:"Add half your proficiency bonus (rounded down) to saving throws you aren’t proficient in." }] },
      4: { choices:["virtue"], features:[] },
      5: { choices:["reward"], features:[{ title:"Extra Attack", desc:"Attack twice whenever you take the Attack action on your turn." }] },
      6: { choices:["craftOrVirtue"], features:[{ title:"Aura of Valour", desc:"You and friendly creatures within 10 ft add your CHA mod to melee weapon damage rolls while you are conscious and not frightened." }] },
      7: { choices:["subclassFeature","reward"], features:[] },
      8: { choices:["virtue"], features:[] },
      9: { choices:["reward"], features:[] },
      10: { choices:["craftOrVirtue"], features:[{ title:"Aura of Courage", desc:"You and friendly creatures within 10 ft cannot be frightened while you are conscious." }] }
    },
    champion: {
      2: { choices:["craftOrVirtue"], features:[] },
      3: { choices:["subclass","reward"], features:[] },
      4: { choices:["virtue"], features:[] },
      5: { choices:["reward"], features:[{ title:"Extra Attack", desc:"Attack twice whenever you take the Attack action on your turn." }] },
      6: { choices:["craftOrVirtue"], features:[] },
      7: { choices:["subclassFeature","reward"], features:[] },
      8: { choices:["virtue"], features:[] },
      9: { choices:["reward"], features:[{ title:"Indomitable", desc:"You become immune to being charmed or frightened." }] },
      10: { choices:[], features:[{ title:"Extra Attack (2)", desc:"Attack three times whenever you take the Attack action on your turn." }] }
    },
    messenger: {
      2: { choices:["craftOrVirtue"], features:[{ title:"Sneak Attack (1d6)", desc:"Once per turn, deal +1d6 damage with finesse or ranged weapons with Advantage or an ally within 5 ft." }] },
      3: { choices:["subclass","reward"], features:[{ title:"Errand Runner", desc:"Add half your proficiency bonus (rounded down) to ability checks without proficiency." }] },
      4: { choices:["virtue"], features:[] },
      5: { choices:["reward"], features:[{ title:"Uncanny Dodge", desc:"Reaction: halve the damage of an attack that hits you from an attacker you can see." },{ title:"Sneak Attack (2d6)", desc:"Sneak Attack extra damage increases to 2d6." }] },
      6: { choices:["craftOrVirtue"], features:[{ title:"Tireless and Swift (+10 ft)", desc:"Speed bonus increases to +10 ft (while not in heavy armour)." }] },
      7: { choices:["subclassFeature","reward"], features:[] },
      8: { choices:["virtue"], features:[] },
      9: { choices:["reward"], features:[{ title:"Sneak Attack (3d6)", desc:"Sneak Attack extra damage increases to 3d6." }] },
      10: { choices:["craftOrVirtue"], features:[{ title:"Tireless and Swift (+15 ft)", desc:"Speed bonus increases to +15 ft; finishing a Short Rest reduces your Exhaustion by 1." }] }
    },
    scholar: {
      2: { choices:[], features:[{ title:"Cunning Mind", desc:"Bonus action in combat to make an INT/WIS check or take the Help action." },{ title:"Hands of a Healer (d6)", desc:"During a short rest, up to 2× Prof Bonus allies who spend Hit Dice regain an extra +1d6 HP per Hit Die spent." }] },
      3: { choices:["subclass","craft","expertise2","reward"], features:[{ title:"Craft Slots (2)", desc:"Gain a 2nd Craft slot and learn a new Craft." }] },
      4: { choices:["virtue"], features:[] },
      5: { choices:["craft","reward"], features:[{ title:"Rhymes of Lore (d8) & Unending Rhymes", desc:"Lore die becomes d8; regain Rhymes of Lore uses on a short or long rest. Craft slots increase to 3." }] },
      6: { choices:["virtue"], features:[] },
      7: { choices:["subclassFeature","craft","reward"], features:[{ title:"Craft Slots (4)", desc:"Gain a 4th Craft slot and learn a new Craft." }] },
      8: { choices:["virtue"], features:[] },
      9: { choices:["craft","reward"], features:[{ title:"Hands of a Healer (d8) & Craft Slots (5)", desc:"Healing die increases to d8; Craft slots increase to 5." }] },
      10: { choices:["expertise2"], features:[{ title:"Rhymes of Lore (d10) & Unfailing Rhymes", desc:"Lore die becomes d10; if a roll aided by your Lore die fails, the target keeps the Lore die." }] }
    },
    "treasure-hunter": {
      2: { choices:[], features:[{ title:"Cunning Action", desc:"Take Dash, Disengage, or Hide as a Bonus Action on each of your turns." }] },
      3: { choices:["subclass","reward"], features:[{ title:"Sneak Attack (2d6)", desc:"Sneak Attack extra damage increases to 2d6." }] },
      4: { choices:["virtue"], features:[] },
      5: { choices:["reward"], features:[{ title:"Uncanny Dodge", desc:"Reaction: halve the damage of an attack from an attacker you can see." },{ title:"Sneak Attack (3d6)", desc:"Sneak Attack extra damage increases to 3d6." }] },
      6: { choices:["craftOrVirtue"], features:[] },
      7: { choices:["subclassFeature","reward"], features:[{ title:"Sneak Attack (4d6)", desc:"Sneak Attack extra damage increases to 4d6." }] },
      8: { choices:["virtue"], features:[] },
      9: { choices:["expertise2","reward"], features:[{ title:"Sneak Attack (5d6)", desc:"Sneak Attack extra damage increases to 5d6." }] },
      10: { choices:[], features:[{ title:"Reliable Talent", desc:"Treat any d20 roll of 9 or lower as a 10 on proficient ability checks." }] }
    },
    warden: {
      2: { choices:["fightingStyle","craftOrVirtue"], features:[] },
      3: { choices:["subclass","reward"], features:[{ title:"Rumour of the Earth", desc:"Action (1/short or long rest): sense Favoured Foes within WIS mod miles (double in Warded Lands)." }] },
      4: { choices:["virtue"], features:[{ title:"Warded Lands (+1)", desc:"Choose an additional Warded Land." }] },
      5: { choices:["reward"], features:[{ title:"Extra Attack", desc:"Attack twice whenever you take the Attack action on your turn." }] },
      6: { choices:["craftOrVirtue"], features:[{ title:"Shadow-Lore & Warded Lands (+1)", desc:"Choose an additional Favoured Foe and Warded Land." }] },
      7: { choices:["subclassFeature","reward"], features:[] },
      8: { choices:["virtue"], features:[{ title:"Warded Lands (+1)", desc:"Choose an additional Warded Land." }] },
      9: { choices:["reward"], features:[{ title:"Long Stride", desc:"+10 ft speed (not in heavy armour); difficult terrain costs no extra movement." }] },
      10: { choices:["craftOrVirtue"], features:[{ title:"Shadow-Lore & Warded Lands (+1)", desc:"Choose an additional Favoured Foe and Warded Land." }] }
    }
  };

  window.LOTRR_RULES = { FIGHTING_STYLES, REWARDS, SUBCLASSES, CALLING_LEVELS };
})();
