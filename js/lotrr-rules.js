(function () {
  "use strict";

  const CRAFTS_FULL = {
    "beast-craft": "Speak with and comprehend beasts (info about nearby places and creatures within the last day). As an action, spend 1 Craft slot and target a beast within 30 ft (INT ≤ 3): contest your Wisdom (Animal Handling) vs its Wisdom (Insight). If you win, it is charmed for 24 hours. A magical success on a CR 1/8 or lower beast charms it permanently! (+1 additional beast at 5th level, +2 at 9th.)",
    "hand-craft": "During a Fellowship Phase, spend 1 Craft slot and choose a non-magical item you hold (requiring tool proficiency; 2 items if you have tool Expertise). Armour/Shield gains a Reward (+1 AC at 5th); Weapon gains a Reward (+1 hit/dmg at 5th, magical on a magical success); any other item grants a Blessing die on a related skill (or becomes a Marvellous Artefact on a magical success). Slot stays committed until the next Fellowship Phase.",
    "leech-craft": "As an action, spend 1 Craft slot and tend a creature within 5 ft. Make a DC 10 Intelligence (Medicine) check (spend 1 healer’s kit use to treat the d20 as a 10). On a success, the target regains hit points equal to your check result minus 10 (min 1 HP). At 5th level, you can instead cure 1 disease or neutralise 1 poison.",
    "rune-craft": "Read and write runic inscriptions. At the end of a short/long rest, spend 1 Craft slot + Intelligence (Old Lore) check to identify a magic item (DC 10 Marvellous Artefact, DC 15 Wondrous Item, DC 20 Famous Weapon/Armour). In a Fellowship Phase, inscribe runes onto 1 non-magical item (2 at 5th) for +1 to saving throws—or a Bane against Evil Men, Orcs, Spiders, Trolls, Undead, or Wolves (doubling Reward effects against that foe!).",
    "song-craft": "As an action, spend 1 Craft slot and contest your Charisma (Performance) vs the Intelligence (Riddle) of each creature within 30 ft that can hear you. For each target you beat (or willing ally), until end of next turn: (a) suppress charmed/frightened, (b) make it indifferent to allies with Disadvantage perceiving others, or (c) add 1d4 to friendly attacks/saves or subtract 1d4 from hostile ones. At 5th level, extend as a Bonus Action up to 1 minute.",
    "speech-craft": "You know Sindarin and Quenya and have Advantage on Charisma checks interacting with Elves. As an action, spend 1 Craft slot on a non-Elf/Wizard creature within 30 ft: either contest Intimidation to Frighten it for 1 minute, OR contest Intimidation/Persuasion vs Insight to issue a 1-word command (Fall!, Flee!, Halt!) it must obey on its next turn. (+1 target at 5th level, +2 at 9th.)",
    "weapon-craft": "Choose one weapon type (gain proficiency). If it is finesse or ranged, you may use your INT, WIS, or CHA modifier instead of STR/DEX for attack and damage rolls. When you hit with it, spend 1 Craft slot to add extra weapon damage dice equal to your Proficiency Bonus.",
    "wood-craft": "You may substitute Intelligence (Nature) for any Wisdom (Explore) or Wisdom (Hunting) check. Spend 1 hour + 1 Craft slot to roll Nature/Explore/Hunting vs the current Journey terrain DC (Disadvantage in autumn/winter). On success (affecting check − DC creatures, min 1): +5 Stealth for 1 hr (+10 at 5th), +5 Passive Perception for 8 hrs (+10 at 5th), or forage that many lbs of food & gallons of water (magical success restores 1 HP per lb eaten during a rest!)."
  };

  const FIGHTING_STYLES = [
    { id:"archery", name:"Archery", desc:"Gain a +2 bonus to attack rolls you make with ranged weapons (bows, great bows, slings, thrown weapons)." },
    { id:"defence", name:"Defence", desc:"While you are wearing any armour, gain a +1 bonus to your Armour Class automatically." },
    { id:"duelling", name:"Duelling", desc:"When wielding a melee weapon in one hand and no other weapons (a shield is allowed!), gain a +2 bonus to damage rolls with that weapon." },
    { id:"great-weapon", name:"Great Weapon Fighting", desc:"With a two-handed or versatile melee weapon held in two hands, treat any damage die roll of 4 or less as a 5." },
    { id:"protection", name:"Protection", desc:"Reaction (must wield a shield or finesse weapon): when a creature you can see hits you or an ally within 5 ft, add your Proficiency Bonus to AC against that attack." },
    { id:"two-weapon", name:"Two-Weapon Fighting", desc:"When engaging in two-weapon fighting, add your ability modifier to the damage of your Bonus Action off-hand attack." }
  ];

  const REWARDS = [
    { id:"close-fitting", name:"Close-fitting", target:"Armor", desc:"While wearing this armour, any critical hit against you becomes a normal hit (preventing doubled enemy damage dice)." },
    { id:"cunning-make", name:"Cunning-make", target:"Armor", desc:"Armour weighs half as much. Removes Disadvantage on Journey fatigue saves if present; otherwise increases maximum DEX bonus to AC by +1." },
    { id:"fell", name:"Fell", target:"Weapon", desc:"When you score a critical hit with this weapon, roll two additional weapon damage dice and add them to the extra damage (or apply to one recoverable piece of ammunition)." },
    { id:"grievous", name:"Grievous", target:"Weapon", desc:"Balanced for heavy impact: gain a +1 bonus to every damage roll with this weapon." },
    { id:"keen", name:"Keen", target:"Weapon", desc:"Honed razor-sharp: attacks with this weapon score a critical hit on a d20 roll of 19 or 20!" },
    { id:"reinforced", name:"Reinforced", target:"Shield", desc:"Metal-rimmed or iron-bossed: grants an extra +1 AC while held (+3 AC total with a shield!)." }
  ];

  const SUBCLASSES = {
    captain: {
      label: "Captain Title",
      options: [
        { id:"chieftain", name:"Chieftain",
          lvl3:[{ title:"Challenge", desc:"Bonus action (1/short or long rest): mark a foe within 10 ft for 1 min—gain Advantage on melee attacks vs it; target makes Wisdom (Insight) check (DC 8 + Prof + CHA) or has Disadvantage attacking others." }],
          lvl7:[{ title:"Pursuer of Foes", desc:"Creatures provoke opportunity attacks even if they Disengage; hitting with an opportunity attack drops target’s speed to 0." }] },
        { id:"thane", name:"Thane",
          lvl3:[{ title:"Bright Blade", desc:"Bonus action (1/short or long rest): imbue a melee weapon for 1 min—add CHA mod to attack rolls (min +1), and hitting grants the next ally’s attack Advantage." }],
          lvl7:[{ title:"Tireless Leader", desc:"You and friendly creatures within 10 ft suffer Exhaustion as if it were 1 level lower." }] }
      ]
    },
    champion: {
      label: "Champion Way",
      options: [
        { id:"sharp-shooter", name:"Sharp-Shooter",
          lvl3:[{ title:"Bonus Proficiency (Perception)", desc:"Gain proficiency in Perception (or Expertise if already proficient)." },{ title:"Mighty Shot", desc:"Once per turn on a ranged attack, roll the weapon’s damage die and subtract it from the attack roll; on a hit, deal +2 extra weapon damage dice." }],
          lvl7:[{ title:"True Shot", desc:"Once per turn, forgo one ranged Attack action attack to make your next ranged hit this turn an automatic critical hit." }] },
        { id:"slayer", name:"Slayer",
          lvl3:[{ title:"Sterner Than Steel", desc:"Your hit point maximum increases by +3, plus +1 each Champion level." },{ title:"Battle-Fury", desc:"Attack recklessly on your first turn attack: Advantage on STR melee attacks, +half Prof bonus damage, resistance to B/P/S damage until next turn (enemies gain Adv vs you)." }],
          lvl7:[{ title:"War-Hardened", desc:"Advantage on Initiative, STR checks, and STR saves; cannot be surprised while conscious." }] }
      ]
    },
    messenger: {
      label: "Messenger Path",
      options: [
        { id:"counsellor", name:"Counsellor",
          lvl3:[{ title:"Bonus Proficiencies", desc:"Gain proficiency (or Expertise) in two of Deception, Insight, Intimidation, Performance, Persuasion, Riddle." },{ title:"Words of Guard and Guiding", desc:"Bonus action to make a CHA check or Help; Help range extends to 30 ft." }],
          lvl7:[{ title:"A Dangerous Gift", desc:"Advantage on INT (Riddle) and WIS (Insight) checks; reroll 1 failed Interaction check per council." }] },
        { id:"herald", name:"Herald",
          lvl3:[{ title:"Forth to Battle", desc:"Gain proficiency with medium armour, shields, and martial weapons; add CHA mod to Initiative." },{ title:"Fighting Style (Herald)", desc:"Choose Archery, Defence, Duelling, or Two-Weapon Fighting." }],
          lvl7:[{ title:"Extra Attack", desc:"Attack twice whenever you take the Attack action on your turn." }] }
      ]
    },
    scholar: {
      label: "Scholar Tradition",
      options: [
        { id:"healing", name:"Healing",
          lvl3:[{ title:"Bonus Proficiencies", desc:"Gain proficiency (or Expertise) in Medicine and with the herbalism kit." },{ title:"Wise Leechcraft", desc:"Add WIS mod (min +1) to Medicine checks, Hands of a Healer healing, and extra Rhymes of Lore uses for Medicine (auto-max Lore die)." }],
          lvl7:[{ title:"A Cure for Weariness", desc:"During a short rest, reduce a creature’s Exhaustion level by 1 (WIS mod uses / Long Rest)." }] },
        { id:"lore", name:"Lore",
          lvl3:[{ title:"Bonus Proficiencies", desc:"Gain proficiency (or Expertise) in Old Lore and with calligrapher’s supplies." },{ title:"Lore-Master", desc:"Creatures rolling your Lore die may reroll it and keep either result." }],
          lvl7:[{ title:"Words of Command", desc:"Obtain a magical success when rolling a Lore die on a non-Medicine skill check (INT mod uses / Long Rest)." }] }
      ]
    },
    "treasure-hunter": {
      label: "Treasure Hunter Speciality",
      options: [
        { id:"burglar", name:"Burglar",
          lvl3:[{ title:"Clever-Handed", desc:"Use Cunning Action bonus action to make a Sleight of Hand check or Use an Object." },{ title:"Tree-Climber", desc:"Climbing costs no extra movement; add DEX mod to Athletics climb/jump checks and running jump distance." }],
          lvl7:[{ title:"Quiet-Footed", desc:"Advantage on Sleight of Hand and Stealth checks if you move ≤ half speed on that turn." }] },
        { id:"spy", name:"Spy",
          lvl3:[{ title:"Cunning Eye", desc:"Add INT mod to Insight and Perception checks; use Cunning Action to take the Search action." },{ title:"Weak Spot", desc:"Bonus action: Investigation or Perception vs target Stealth within 30 ft to unlock Sneak Attack against it for 1 min." }],
          lvl7:[{ title:"Sharp-Eyed", desc:"Advantage on Investigation and Perception checks if you move ≤ half speed on that turn." }] }
      ]
    },
    warden: {
      label: "Warden Oath",
      options: [
        { id:"forayer", name:"Forayer",
          lvl3:[{ title:"Bonus Proficiency (Stealth)", desc:"Gain Stealth proficiency (or Expertise if already proficient / in Warded Lands)." },{ title:"Ambusher", desc:"Add WIS mod to Initiative; Advantage vs creatures that haven’t acted yet; Sneak Attack (1d6, 2d6 at 7th)." }],
          lvl7:[{ title:"Harrier", desc:"Take the Hide action as a bonus action on your turn." }] },
        { id:"hunter", name:"Hunter",
          lvl3:[{ title:"Bonus Proficiency (Hunting)", desc:"Gain Hunting proficiency (or Expertise if already proficient / tracking Favoured Foes)." },{ title:"Hunter’s Prey", desc:"Choose Foe-Hammer (+1 weapon die vs wounded foes), Goblin-Cleaver (extra attack vs adjacent foe), or Troll-Killer (extra attack vs Large+ foe)." }],
          lvl7:[{ title:"Defensive Tactics", desc:"Choose Multiattack Defence (+Prof AC after 1st hit/miss), Stout Resistance (extra save prof), or Swift to Fly (bonus action Disengage)." }] }
      ]
    }
  };

  const CALLING_LEVELS = {
    captain: {
      2:{choices:["fightingStyle","craftOrVirtue"],features:[{title:"Fighting Style",desc:"Adopt a martial Fighting Style."}]},
      3:{choices:["subclass","reward"],features:[{title:"Valiant",desc:"Add half your proficiency bonus (rounded down) to saving throws you aren’t proficient in."}]},
      4:{choices:["virtue"],features:[]},
      5:{choices:["reward"],features:[{title:"Extra Attack",desc:"Attack twice whenever you take the Attack action on your turn."}]},
      6:{choices:["craftOrVirtue"],features:[{title:"Aura of Valour",desc:"You and friendly creatures within 10 ft add your CHA mod to melee weapon damage rolls while conscious and not frightened."}]},
      7:{choices:["subclassFeature","reward"],features:[]},
      8:{choices:["virtue"],features:[]},
      9:{choices:["reward"],features:[]},
      10:{choices:["craftOrVirtue"],features:[{title:"Aura of Courage",desc:"You and friendly creatures within 10 ft cannot be frightened while conscious."}]}
    },
    champion: {
      2:{choices:["craftOrVirtue"],features:[]},
      3:{choices:["subclass","reward"],features:[]},
      4:{choices:["virtue"],features:[]},
      5:{choices:["reward"],features:[{title:"Extra Attack",desc:"Attack twice whenever you take the Attack action on your turn."}]},
      6:{choices:["craftOrVirtue"],features:[]},
      7:{choices:["subclassFeature","reward"],features:[]},
      8:{choices:["virtue"],features:[]},
      9:{choices:["reward"],features:[{title:"Indomitable",desc:"You become immune to being charmed or frightened."}]},
      10:{choices:[],features:[{title:"Extra Attack (2)",desc:"Attack three times whenever you take the Attack action on your turn."}]}
    },
    messenger: {
      2:{choices:["craftOrVirtue"],features:[{title:"Sneak Attack (1d6)",desc:"Once per turn, +1d6 damage with finesse or ranged weapons with Advantage or an ally within 5 ft."}]},
      3:{choices:["subclass","reward"],features:[{title:"Errand Runner",desc:"Add half your proficiency bonus (rounded down) to ability checks without proficiency."}]},
      4:{choices:["virtue"],features:[]},
      5:{choices:["reward"],features:[{title:"Uncanny Dodge",desc:"Reaction: halve damage of an attack from an attacker you can see."},{title:"Sneak Attack (2d6)",desc:"Sneak Attack increases to 2d6."}]},
      6:{choices:["craftOrVirtue"],features:[{title:"Tireless and Swift (+10 ft)",desc:"Speed bonus increases to +10 ft (while not in heavy armour)."}]},
      7:{choices:["subclassFeature","reward"],features:[]},
      8:{choices:["virtue"],features:[]},
      9:{choices:["reward"],features:[{title:"Sneak Attack (3d6)",desc:"Sneak Attack increases to 3d6."}]},
      10:{choices:["craftOrVirtue"],features:[{title:"Tireless and Swift (+15 ft)",desc:"Speed bonus increases to +15 ft; Short Rest reduces Exhaustion by 1."}]}
    },
    scholar: {
      2:{choices:[],features:[{title:"Cunning Mind",desc:"Bonus action in combat to make an INT/WIS check or Help."},{title:"Hands of a Healer (d6)",desc:"On Short Rest, up to 2× Prof allies spending Hit Dice regain extra +1d6 HP per Hit Die spent."}]},
      3:{choices:["subclass","craft","expertise2","reward"],features:[{title:"Craft Slots (2)",desc:"Gain a 2nd Craft slot and learn a new Craft."}]},
      4:{choices:["virtue"],features:[]},
      5:{choices:["craft","reward"],features:[{title:"Rhymes of Lore (d8) & Unending Rhymes",desc:"Lore die becomes d8; regain uses on Short or Long Rest. Craft slots become 3."}]},
      6:{choices:["virtue"],features:[]},
      7:{choices:["subclassFeature","craft","reward"],features:[{title:"Craft Slots (4)",desc:"Gain a 4th Craft slot and learn a new Craft."}]},
      8:{choices:["virtue"],features:[]},
      9:{choices:["craft","reward"],features:[{title:"Hands of a Healer (d8) & Craft Slots (5)",desc:"Healing die becomes d8; Craft slots become 5."}]},
      10:{choices:["expertise2"],features:[{title:"Rhymes of Lore (d10) & Unfailing Rhymes",desc:"Lore die becomes d10; if a roll aided by your Lore die fails, target keeps the Lore die."}]}
    },
    "treasure-hunter": {
      2:{choices:[],features:[{title:"Cunning Action",desc:"Dash, Disengage, or Hide as a Bonus Action each turn."}]},
      3:{choices:["subclass","reward"],features:[{title:"Sneak Attack (2d6)",desc:"Sneak Attack increases to 2d6."}]},
      4:{choices:["virtue"],features:[]},
      5:{choices:["reward"],features:[{title:"Uncanny Dodge",desc:"Reaction: halve damage of an attack from an attacker you can see."},{title:"Sneak Attack (3d6)",desc:"Sneak Attack increases to 3d6."}]},
      6:{choices:["craftOrVirtue"],features:[]},
      7:{choices:["subclassFeature","reward"],features:[{title:"Sneak Attack (4d6)",desc:"Sneak Attack increases to 4d6."}]},
      8:{choices:["virtue"],features:[]},
      9:{choices:["expertise2","reward"],features:[{title:"Sneak Attack (5d6)",desc:"Sneak Attack increases to 5d6."}]},
      10:{choices:[],features:[{title:"Reliable Talent",desc:"Treat any d20 roll of 9 or lower as a 10 on proficient ability checks."}]}
    },
    warden: {
      2:{choices:["fightingStyle","craftOrVirtue"],features:[]},
      3:{choices:["subclass","reward"],features:[{title:"Rumour of the Earth",desc:"Action (1/short or long rest): sense Favoured Foes within WIS mod miles (double in Warded Lands)."}]},
      4:{choices:["virtue"],features:[{title:"Warded Lands (+1)",desc:"Choose an additional Warded Land."}]},
      5:{choices:["reward"],features:[{title:"Extra Attack",desc:"Attack twice whenever you take the Attack action on your turn."}]},
      6:{choices:["craftOrVirtue"],features:[{title:"Shadow-Lore & Warded Lands (+1)",desc:"Choose an additional Favoured Foe and Warded Land."}]},
      7:{choices:["subclassFeature","reward"],features:[]},
      8:{choices:["virtue"],features:[{title:"Warded Lands (+1)",desc:"Choose an additional Warded Land."}]},
      9:{choices:["reward"],features:[{title:"Long Stride",desc:"+10 ft speed (not in heavy armour); difficult terrain costs no extra movement."}]},
      10:{choices:["craftOrVirtue"],features:[{title:"Shadow-Lore & Warded Lands (+1)",desc:"Choose an additional Favoured Foe and Warded Land."}]}
    }
  };

  window.LOTRR_RULES = { CRAFTS_FULL, FIGHTING_STYLES, REWARDS, SUBCLASSES, CALLING_LEVELS };
})();
