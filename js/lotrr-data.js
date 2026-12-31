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

  const WEAPONS = {
    "Axe":{name:"Axe",category:"Weapon",qty:1,load:3,damage:"1d6",ability:"str",range:"5 ft.",properties:"Simple, Versatile (1d8)"},
    "Dagger":{name:"Dagger",category:"Weapon",qty:1,load:1,damage:"1d4",ability:"dex",range:"20/60",properties:"Simple, Finesse, Light, Thrown"},
    "Hatchet":{name:"Hatchet",category:"Weapon",qty:1,load:2,damage:"1d6",ability:"str",range:"20/60",properties:"Simple, Light, Thrown"},
    "Spear":{name:"Spear",category:"Weapon",qty:1,load:3,damage:"1d6",ability:"str",range:"20/60",properties:"Simple, Thrown, Versatile (1d8)"},
    "Short Spear":{name:"Short Spear",category:"Weapon",qty:1,load:2,damage:"1d6",ability:"str",range:"30/120",properties:"Simple, Thrown"},
    "Staff":{name:"Staff",category:"Weapon",qty:1,load:2,damage:"1d4",ability:"str",range:"5 ft.",properties:"Simple, Versatile (1d6)"},
    "Bow":{name:"Bow",category:"Weapon",qty:1,load:2,damage:"1d6",ability:"dex",range:"80/320",properties:"Simple, Ammunition, Two-Handed"},
    "Battle Axe":{name:"Battle Axe",category:"Weapon",qty:1,load:4,damage:"1d8",ability:"str",range:"5 ft.",properties:"Martial, Heavy, Versatile (1d10)"},
    "Great Axe":{name:"Great Axe",category:"Weapon",qty:1,load:7,damage:"1d12",ability:"str",range:"5 ft.",properties:"Martial, Heavy, Two-Handed"},
    "Heavy Hammer":{name:"Heavy Hammer",category:"Weapon",qty:1,load:4,damage:"1d8",ability:"str",range:"5 ft.",properties:"Martial, Heavy, Versatile (1d10)"},
    "Mattock":{name:"Mattock",category:"Weapon",qty:1,load:10,damage:"1d12",ability:"str",range:"5 ft.",properties:"Martial, Heavy, Two-Handed"},
    "Great Spear":{name:"Great Spear",category:"Weapon",qty:1,load:6,damage:"1d10",ability:"str",range:"10 ft.",properties:"Martial, Heavy, Reach, Two-Handed"},
    "Sword":{name:"Sword",category:"Weapon",qty:1,load:2,damage:"1d6",ability:"dex",range:"5 ft.",properties:"Martial, Finesse, Versatile (1d8)"},
    "Long Sword":{name:"Long Sword",category:"Weapon",qty:1,load:3,damage:"1d8",ability:"str",range:"5 ft.",properties:"Martial, Heavy, Versatile (1d10)"},
    "Short Sword":{name:"Short Sword",category:"Weapon",qty:1,load:2,damage:"1d6",ability:"dex",range:"5 ft.",properties:"Martial, Finesse, Light"},
    "Great Bow":{name:"Great Bow",category:"Weapon",qty:1,load:3,damage:"1d8",ability:"dex",range:"150/600",properties:"Martial, Ammunition, Heavy, Two-Handed"}
  };

  const ARMOURS = {
    "Leather shirt":{name:"Leather shirt",category:"Armor",qty:1,load:8,acBase:11,maxDex:4,properties:"Light Armour"},
    "Leather corslet":{name:"Leather corslet",category:"Armor",qty:1,load:10,acBase:12,maxDex:3,properties:"Light Armour"},
    "Hide armour":{name:"Hide armour",category:"Armor",qty:1,load:12,acBase:12,maxDex:2,properties:"Medium Armour"},
    "Mail-shirt":{name:"Mail-shirt",category:"Armor",qty:1,load:20,acBase:13,maxDex:2,properties:"Medium Armour"},
    "Scale Armour":{name:"Scale Armour",category:"Armor",qty:1,load:40,acBase:14,maxDex:2,properties:"Medium Armour, Stealth/Fatigue Disadvantage"},
    "Ring-mail":{name:"Ring-mail",category:"Armor",qty:1,load:50,acBase:15,maxDex:0,properties:"Heavy Armour, Stealth/Fatigue Disadvantage"},
    "Coat of Mail":{name:"Coat of Mail",category:"Armor",qty:1,load:55,acBase:16,maxDex:0,properties:"Heavy Armour, Stealth/Fatigue Disadvantage"},
    "Mail Hauberk":{name:"Mail Hauberk",category:"Armor",qty:1,load:60,acBase:17,maxDex:0,properties:"Heavy Armour, Stealth/Fatigue Disadvantage"},
    "Shield":{name:"Shield",category:"Shield",qty:1,load:6,acBase:2,properties:"+2 AC"}
  };

  const STARTING_PACKS = {
    Frugal:[
      {name:"Backpack, Bedroll, Mess Kit, Tinderbox, Waterskin",category:"Gear",qty:1,load:20},
      {name:"Rations (Days)",category:"Consumable",qty:10,load:2},
      {name:"Belt Pouch (10 silver pennies)",category:"Gear",qty:1,load:0.5}
    ],
    Common:[
      {name:"Backpack, Bedroll, Mess Kit, Tinderbox, Waterskin, Hempen Rope (50 ft.)",category:"Gear",qty:1,load:30},
      {name:"Torches",category:"Consumable",qty:10,load:1},
      {name:"Rations (Days)",category:"Consumable",qty:10,load:2},
      {name:"Belt Pouch (15 silver pennies)",category:"Gear",qty:1,load:0.5}
    ],
    Prosperous:[
      {name:"Backpack, Bedroll, Mess Kit, Tinderbox, Waterskin, Silk Rope (50 ft.), Tent",category:"Gear",qty:1,load:44},
      {name:"Hooded Lantern & Oil Flasks",category:"Gear",qty:3,load:1.5},
      {name:"Cram Rations (Days)",category:"Consumable",qty:10,load:1},
      {name:"Belt Pouch (20 silver pennies)",category:"Gear",qty:1,load:0.5}
    ]
  };

  const CULTURES = [
    {
      id:"bardings",name:"Bardings",summary:"Northmen of noble blood from rebuilt Dale and Esgaroth.",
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
        {name:"Dragon Stories",skills:["explore","oldLore"],tools:["Musical instrument of choice"],features:"Eager, Proud"},
        {name:"By Hammer and Anvil",skills:["insight","intimidation"],tools:["Smith’s tools"],features:"Proud, Wilful"},
        {name:"Healing Hands",skills:["medicine","travel"],tools:["Herbalism kit","Water vehicles"],features:"Bold, Generous"},
        {name:"Gifted Senses",skills:["investigation","perception"],tools:["Brewer’s supplies","Cook’s utensils"],features:"Generous, Wilful"},
        {name:"A Patient Hunter",skills:["hunting","nature"],tools:["Leatherworker’s tools","Woodcarver’s tools"],features:"Bold, Fierce"},
        {name:"Wordweaver",skills:["deception","riddle"],tools:["Gaming set of choice"],features:"Eager, Fair-spoken"}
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
        {id:"erebor",name:"Dwarf of Erebor",asi:{cha:1},desc:"+1 CHA, Wrights of the Mountain (double artisan/Old Lore on craftwork), Dalish.",skills:[],languages:"Dalish"},
        {id:"blue-mountains",name:"Dwarf of the Blue Mountains",asi:{int:1},desc:"+1 INT, proficiency in Old Lore and a musical instrument.",skills:["oldLore"]},
        {id:"iron-hills",name:"Dwarf of the Iron Hills",asi:{str:1},desc:"+1 STR, proficiency with all armour and shields.",skills:[],armorProfs:"All armour, shields"},
        {id:"wandering",name:"Wandering Dwarf",asi:{wis:1},desc:"+1 WIS, proficiency in Travel.",skills:["travel"]}
      ],
      backgrounds:[
        {name:"Bitter Exile",skills:["explore","oldLore"],tools:["Musical instrument of choice"],features:"Fierce, Proud"},
        {name:"Eloquent Orator",skills:["persuasion","riddle"],tools:["Calligrapher’s supplies"],features:"Cunning, Lordly"},
        {name:"Far Trader",skills:["deception","travel"],tools:["Land vehicles"],features:"Cunning, Proud"},
        {name:"The Grief of Azanulbizar",skills:["hunting","intimidation"],tools:["Smith’s tools"],features:"Fierce, Stern"},
        {name:"A Life of Toil",skills:["athletics","perception"],tools:["Mason’s tools"],features:"Secretive, Wilful"},
        {name:"A Penetrating Gaze",skills:["insight","investigation"],tools:["Pipes"],features:"Wary, Wilful"}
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
        {title:"Elves of Lindon Heritage",desc:"+1 DEX, +1 INT, Elven-lore skill choice (Nature, Old Lore, or Performance), and Shipwrights & Singers tool."}
      ],
      subcultures:[{id:"lindon",name:"Elves of Lindon",asi:{dex:1,int:1},desc:"+1 DEX, +1 INT, Elven-lore skill choice, Shipwrights & Singers tool.",skills:[]}],
      backgrounds:[
        {name:"The Call of the Sea",skills:["nature","oldLore"],tools:["Musical instrument of choice"],features:"Patient, Subtle"},
        {name:"Maker of Ships",skills:["acrobatics","athletics"],tools:["Carpenter’s tools"],features:"Eager, Lordly"},
        {name:"A Merchant Family",skills:["persuasion","travel"],tools:["Water vehicles"],features:"Fair-spoken, Lordly"},
        {name:"Sky-Watcher",skills:["explore","nature"],tools:["Navigator’s tools"],features:"Patient, Wary"},
        {name:"Tower Guard",skills:["investigation","stealth"],tools:["Cartographer’s tools"],features:"Subtle, Wary"},
        {name:"Visitor to the Mountains",skills:["insight","oldLore"],tools:["Jeweller’s tools","Smith’s tools"],features:"Fair-spoken, Inquisitive"}
      ]
    },
    {
      id:"hobbits",name:"Hobbits of the Shire",summary:"Quiet-footed folk whose stubborn resilience against the Shadow surprises even the Wise.",
      quote:"…he wished to go and see the great mountains, and hear the pine-trees and the waterfalls, and explore the caves, and wear a sword instead of a walking-stick.",
      lore:"Hobbits are a small and merry folk fond of peace, good tilled earth, and a quiet life. Yet since Mr Bilbo Baggins returned from Erebor, strange tales have stirred a few adventurous spirits to slip away down the Road. Surprisingly tough and hard to dismay, Hobbits carry short swords and hunting bows with uncanny precision.",
      asi:{dex:2},anyAsi:0,age:"25–60",size:"Small",speed:25,living:"Common",
      skills:["stealth"],skillChoices:null,weaponProfs:"Short sword, Bow",startingVirtue:false,shadowAdv:["int","wis","cha"],languages:"Westron",
      names:["Belladonna","Daisy","Eglantine","Marigold","Miri","Pearl","Primrose","Rosamunda","Bingo","Bungo","Folco","Meriadoc","Odo","Pippin","Robin","Tobold"],
      traits:[
        {title:"Hobbit Elusiveness",desc:"Proficiency in Stealth."},
        {title:"Hobbit-sense",desc:"Advantage on all INT, WIS, and CHA saving throws against Shadow."},
        {title:"Pipe-weed Lore",desc:"Proficiency with pipes."},
        {title:"Unobtrusive",desc:"Move through the space of any creature larger than you."}
      ],
      subcultures:[
        {id:"fallohide",name:"Fallohide",asi:{cha:1},desc:"+1 CHA; bold and skilled in language and song (calligrapher’s, cartographer’s, or instrument).",toolChoice:["Calligrapher’s supplies","Cartographer’s tools","Musical instrument"]},
        {id:"harfoot",name:"Harfoot",asi:{wis:1},desc:"+1 WIS; nimble hands and friendly with Dwarves (herbalism, mason’s, or weaver’s).",toolChoice:["Herbalism kit","Mason’s tools","Weaver’s tools"]},
        {id:"stoor",name:"Stoor",asi:{con:1},desc:"+1 CON; heavier build, riverside dwellers (carpenter’s, water vehicles, or woodcarver’s).",toolChoice:["Carpenter’s tools","Water vehicles","Woodcarver’s tools"]}
      ],
      backgrounds:[
        {name:"Bucklander",skills:["hunting","perception"],tools:["Carpenter’s tools","Water vehicles"],features:"Rustic, Wary"},
        {name:"On Patrol",skills:["investigation","travel"],tools:["Brewer’s supplies"],features:"Inquisitive, Wary"},
        {name:"Restless Farmer",skills:["animalHandling","nature"],tools:["Cook’s utensils","Herbalism kit"],features:"Faithful, Rustic"},
        {name:"Too Many Paths to Tread",skills:["athletics","explore"],tools:["Mason’s tools"],features:"Eager, Merry"},
        {name:"Tookish Blood",skills:["deception","riddle"],tools:["Potter’s tools"],features:"Eager, Honourable"},
        {name:"Witty Gentlehobbit",skills:["insight","persuasion"],tools:["Gaming set of choice"],features:"Fair-spoken, Merry"}
      ]
    },
    {
      id:"bree",name:"Men of Bree",summary:"Plain-spoken crossroads dwellers who keep watch around Bree-hill.",
      quote:"“…four miles along the Road you’ll come upon a village, Bree under Bree-hill, with doors looking westward.”",
      lore:"Descendants of the first Men to dwell in Eriador, the Men of Bree live at an ancient crossroads where travellers from every quarter still pass through The Prancing Pony. Stocky, cheerful, and shrewd beneath a simple manner, Bree-folk favour practical simple weapons and know how to keep an eye on strange folk.",
      asi:{wis:1,cha:1},anyAsi:0,age:"18–40",size:"Medium",speed:30,living:"Common",
      skills:["insight"],skillChoices:null,weaponProfs:"Simple weapons",startingVirtue:true,shadowAdv:[],languages:"Westron",
      names:["Daisy","Fern","Flora","Lily","Myrtle","Poppy","Rose","Alfred","Bill","Bob","Carl","Giles","Nob","Oswald","Perry","Tom"],
      traits:[
        {title:"Pipe-weed Lore",desc:"Proficiency with pipes."},
        {title:"See Through a Brick Wall in Time",desc:"Proficiency in Insight."},
        {title:"Starting Virtue",desc:"Gain one common or Bree cultural virtue at 1st level."}
      ],
      subcultures:[],
      backgrounds:[
        {name:"Crossroads of the North",skills:["explore","persuasion"],tools:["Cobbler’s tools","Leatherworker’s tools","Weaver’s tools"],features:"Faithful, Generous"},
        {name:"Forest-Dweller",skills:["nature","stealth"],tools:["Herbalism kit"],features:"Cunning, Rustic"},
        {name:"Gate-Warden",skills:["intimidation","perception"],tools:["Carpenter’s tools","Woodcarver’s tools"],features:"Inquisitive, Patient"},
        {name:"No Longer Free from Care and Fear",skills:["deception","investigation"],tools:["Gaming set","Musical instrument"],features:"Inquisitive, Rustic"},
        {name:"Off with Dwarves",skills:["animalHandling","travel"],tools:["Land vehicles"],features:"Fair-spoken, Faithful"},
        {name:"Up the Greenway",skills:["oldLore","riddle"],tools:["Mason’s tools","Potter’s tools","Smith’s tools"],features:"Fair-spoken, True-hearted"}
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
        {name:"Counsellor",skills:["insight","riddle"],tools:["Pipes"],features:"Secretive, Subtle"},
        {name:"Far-Reaching Herald",skills:["athletics","travel"],tools:["Land vehicles"],features:"Bold, True-hearted"},
        {name:"Hunter of Orcs",skills:["hunting","stealth"],tools:["Leatherworker’s tools","Woodcarver’s tools"],features:"Bold, Stern"},
        {name:"Keeper of Lore",skills:["investigation","oldLore"],tools:["Calligrapher’s supplies"],features:"Honourable, True-hearted"},
        {name:"Protector of the Land",skills:["nature","medicine"],tools:["Herbalism kit"],features:"Honourable, Subtle"},
        {name:"Watcher on the Border",skills:["explore","perception"],tools:["Cartographer’s tools"],features:"Secretive, Stern"}
      ]
    }
  ];

  const CALLINGS = [
    {
      id:"captain",name:"Captain",hitDie:10,shadowPath:"Lure of Power",summary:"A valiant fighter and leader of others.",
      saves:["con","cha"],armorProfs:"All armour, shields",weaponProfs:"Simple weapons, martial weapons",
      skillCount:2,skillPool:["animalHandling","athletics","insight","intimidation","persuasion","travel"],
      equipGroups:[
        {label:"Armour",options:[{label:"Ring-mail",items:["Ring-mail"]},{label:"Hide armour",items:["Hide armour"]}]},
        {label:"Weapons",options:[{label:"Long Sword + Shield",items:["Long Sword","Shield"]},{label:"Long Sword + Spear",items:["Long Sword","Spear"]}]},
        {label:"Ranged / Backup",options:[{label:"Bow + 20 Arrows",items:["Bow","Arrows (20)"]},{label:"Two Hatchets",items:["Hatchet","Hatchet"]}]}
      ],
      lvl1Features:[{title:"Leadership",desc:"Action: grant up to 2× Prof Bonus allies within 30 ft temporary HP equal to Captain level + CHA mod (1/short or long rest)."}]
    },
    {
      id:"champion",name:"Champion",hitDie:10,shadowPath:"Curse of Vengeance",summary:"A fierce warrior, skilled with weapons and armour.",
      saves:["str","con"],armorProfs:"All armour, shields",weaponProfs:"Simple weapons, martial weapons",
      skillCount:2,skillPool:["acrobatics","animalHandling","athletics","hunting","intimidation","perception"],
      equipGroups:[
        {label:"Armour & Bow",options:[{label:"Ring-mail",items:["Ring-mail"]},{label:"Hide armour",items:["Hide armour"]},{label:"Leather shirt + Great Bow + 20 Arrows",items:["Leather shirt","Great Bow","Arrows (20)"]}]},
        {label:"Melee Weapons",options:[{label:"Battle Axe + Shield",items:["Battle Axe","Shield"]},{label:"Long Sword + Dagger",items:["Long Sword","Dagger"]}]},
        {label:"Secondary",options:[{label:"Bow + 20 Arrows",items:["Bow","Arrows (20)"]},{label:"Spear + Dagger",items:["Spear","Dagger"]}]}
      ],
      lvl1Features:[
        {title:"Fighting Style",desc:"Choose Archery (+2 ranged hit), Defence (+1 AC in armour), Duelling (+2 melee dmg), Great Weapon Fighting, Protection, or Two-Weapon Fighting."},
        {title:"Surge of Vigour",desc:"Bonus action: Attack/Dash/Disengage/Dodge OR regain 1d8 + Champion level + CON mod HP (1/short or long rest)."}
      ]
    },
    {
      id:"messenger",name:"Messenger",hitDie:8,shadowPath:"Wandering-madness",summary:"Experienced traveller and advisor carrying tidings afar.",
      saves:["dex","cha"],armorProfs:"Light armour",weaponProfs:"Simple weapons, short swords, swords",
      skillCount:4,skillPool:["animalHandling","explore","hunting","insight","intimidation","oldLore","perception","performance","persuasion","riddle","stealth","travel"],
      equipGroups:[
        {label:"Primary Weapon",options:[{label:"Short Sword",items:["Short Sword"]},{label:"Sword",items:["Sword"]}]},
        {label:"Armour or Bow",options:[{label:"Leather shirt",items:["Leather shirt"]},{label:"Bow + 20 Arrows",items:["Bow","Arrows (20)"]}]},
        {label:"Sidearm",options:[{label:"Dagger",items:["Dagger"]},{label:"Staff",items:["Staff"]}]}
      ],
      lvl1Features:[
        {title:"Folk-Lore",desc:"Proficient and double proficiency in Old Lore checks about Free Peoples’ customs."},
        {title:"Tireless and Swift",desc:"+5 ft speed (not in heavy armour); add Messenger level to Journey fatigue saves."},
        {title:"Unarmoured Defence",desc:"While wearing no armour and no shield, AC = 10 + DEX + CHA."}
      ]
    },
    {
      id:"scholar",name:"Scholar",hitDie:8,shadowPath:"Lure of Secrets",summary:"Master of ancient lore, crafts, and healing arts.",
      saves:["int","wis"],armorProfs:"Light armour",weaponProfs:"Simple weapons",
      skillCount:3,skillPool:["animalHandling","insight","investigation","medicine","nature","oldLore","performance","riddle","travel"],
      equipGroups:[
        {label:"Armour or Bow",options:[{label:"Leather shirt",items:["Leather shirt"]},{label:"Bow + 20 Arrows",items:["Bow","Arrows (20)"]}]},
        {label:"Simple Weapon",options:[{label:"Staff",items:["Staff"]},{label:"Dagger",items:["Dagger"]}]}
      ],
      lvl1Features:[
        {title:"Crafts (1 Slot)",desc:"Learn 1 Craft; regain expended Craft slots on short or long rest."},
        {title:"Rhymes of Lore (d6)",desc:"Bonus action: grant ally within 30 ft a d6 Lore die (INT mod / Long Rest)."},
        {title:"Unarmoured Defence",desc:"While wearing no armour and no shield, AC = 10 + DEX + WIS."}
      ]
    },
    {
      id:"treasure-hunter",name:"Treasure Hunter",hitDie:8,shadowPath:"Dragon-sickness",summary:"Cunning adventurer seeking what was lost.",
      saves:["dex","int"],armorProfs:"Light armour",weaponProfs:"Simple weapons, short swords, swords",
      skillCount:4,skillPool:["acrobatics","athletics","deception","insight","investigation","oldLore","perception","persuasion","riddle","sleightOfHand","stealth","travel"],
      equipGroups:[
        {label:"Primary Weapon",options:[{label:"Short Sword",items:["Short Sword"]},{label:"Sword",items:["Sword"]}]},
        {label:"Secondary",options:[{label:"Bow + 20 Arrows",items:["Bow","Arrows (20)"]},{label:"Dagger",items:["Dagger"]}]},
        {label:"Armour",options:[{label:"Leather shirt + Dagger",items:["Leather shirt","Dagger"]}]}
      ],
      lvl1Features:[
        {title:"Expertise",desc:"Double proficiency bonus for two chosen skill or tool proficiencies."},
        {title:"Sneak Attack (1d6)",desc:"Once per turn, +1d6 damage with finesse/ranged weapon when you have advantage or an ally within 5 ft."}
      ]
    },
    {
      id:"warden",name:"Warden",hitDie:10,shadowPath:"Path of Despair",summary:"Protector of the wild blending martial prowess and lore of the land.",
      saves:["str","wis"],armorProfs:"Light armour, medium armour, shields",weaponProfs:"Simple weapons, martial weapons",
      skillCount:3,skillPool:["animalHandling","athletics","explore","hunting","insight","investigation","nature","perception","travel"],
      equipGroups:[
        {label:"Armour",options:[{label:"Hide armour",items:["Hide armour"]},{label:"Leather shirt",items:["Leather shirt"]}]},
        {label:"Primary Weapons",options:[{label:"Long Sword + Shield",items:["Long Sword","Shield"]},{label:"Great Spear + Dagger",items:["Great Spear","Dagger"]}]},
        {label:"Ranged / Backup",options:[{label:"Great Bow + 20 Arrows",items:["Great Bow","Arrows (20)"]},{label:"Two Short Spears",items:["Short Spear","Short Spear"]}]}
      ],
      lvl1Features:[
        {title:"Shadow-Lore",desc:"Choose a Favoured Foe: +WIS to damage & saves vs them, Adv on Hunting/Perception."},
        {title:"Warded Lands",desc:"Double prof on INT/WIS checks in Warded Land; cover multiple Journey roles without −5 penalty & Adv on fatigue saves."}
      ]
    }
  ];

  const COMMON_VIRTUES = [
    {id:"confidence",name:"Confidence",asi:["int","wis","cha"],desc:"+1 INT, WIS, or CHA; gain saving throw proficiency in INT, WIS, or CHA."},
    {id:"dour-handed",name:"Dour-Handed",asi:["str"],desc:"+1 STR; +1 bonus to weapon damage rolls using Strength."},
    {id:"hardiness",name:"Hardiness",asi:["con"],hpPerLevel:1,desc:"+1 CON; HP maximum increases by +1 per level."},
    {id:"mastery",name:"Mastery",asi:["str","dex","con","int","wis","cha"],desc:"+1 any ability; gain 1 skill/tool/weapon proficiency and Expertise in 1 proficient skill/tool."},
    {id:"nimbleness",name:"Nimbleness",asi:["dex"],acBonus:1,desc:"+1 DEX; +1 bonus to AC while not incapacitated or wielding a shield."},
    {id:"prowess",name:"Prowess",asi:["str","dex","con","int","wis","cha"],prowess:true,desc:"+2 to one ability score or +1 to two ability scores (max 20)."}
  ];

  const CULTURAL_VIRTUES = {
    bardings:[
      {id:"dragon-slayer",name:"Dragon-Slayer",asi:["str","dex"],desc:"+1 STR or DEX; Advantage on attack rolls against Large or larger creatures."},
      {id:"dwarf-friend",name:"Dwarf-Friend",asi:["cha"],desc:"+1 CHA; Expertise in Persuasion, Adv with Dwarves, +1 Fellowship rating."},
      {id:"fierce-shot",name:"Fierce Shot",asi:["str","dex"],desc:"+1 STR or DEX; use STR or DEX for ranged attacks/damage; +1d4 bonus dmg if moving ≤ half speed."},
      {id:"high-destiny",name:"High Destiny",asi:["con"],desc:"+1 CON; Advantage on Death saves, and regain 1 HP whenever stabilised."},
      {id:"stout-hearted-barding",name:"Stout-Hearted",asi:["wis","cha"],desc:"+1 WIS or CHA; Advantage on CHA saves and immune to frightened by non-undead."},
      {id:"language-of-birds",name:"The Language of Birds",asi:["int","wis"],desc:"+1 INT or WIS; speak with birds; Prof Bonus uses/Long Rest of Advantage outdoors."}
    ],
    bree:[
      {id:"bree-pony",name:"Bree-Pony",asi:["wis"],desc:"+1 WIS; loyal Bree-pony companion using your Proficiency Bonus."},
      {id:"defiance",name:"Defiance",asi:["con"],desc:"+1 CON; spend 1 Hit Die to heal yourself as a bonus action."},
      {id:"desperate-courage",name:"Desperate Courage",asi:["str","dex","con","int","wis","cha"],desc:"+1 any ability; gain Inspiration whenever you gain Shadow points."},
      {id:"friendly-familiar",name:"Friendly and Familiar",asi:["cha"],desc:"+1 CHA; +1 Fellowship, Expertise in Insight, Adv on first Persuasion check."},
      {id:"news-from-bree",name:"Strange as News from Bree",asi:["int","wis"],desc:"+1 INT or WIS; Investigation prof (or Expertise) + Fellowship Phase rumour."},
      {id:"art-of-smoking",name:"The Art of Smoking",asi:["int","wis","cha"],desc:"+1 INT, WIS, or CHA; Expertise with pipes; use pipe for Inspiration Prof Bonus/Long Rest."}
    ]
  };

  const CRAFTS = [
    {id:"beast-craft",name:"Beast-Craft",desc:"Speak with beasts; spend 1 craft slot to charm a beast via Animal Handling."},
    {id:"hand-craft",name:"Hand-Craft",desc:"Upgrade non-magical gear with a Reward or Blessing die during a Fellowship Phase."},
    {id:"leech-craft",name:"Leech-Craft",desc:"Spend 1 craft slot (DC 10 Medicine) to heal (check − 10) HP, or cure disease/poison at 5th level."},
    {id:"rune-craft",name:"Rune-Craft",desc:"Read/write runes, identify magic items, or inscribe +1 save / Bane runes in Fellowship Phase."},
    {id:"song-craft",name:"Song-Craft",desc:"Use Performance vs Riddle within 30 ft to suppress fear/charm, pacify foes, or grant ±1d4."},
    {id:"speech-craft",name:"Speech-Craft",desc:"Advantage interacting with Elves; frighten or issue a 1-word command via Intimidation/Persuasion."},
    {id:"weapon-craft",name:"Weapon-Craft",desc:"Use INT/WIS/CHA on a finesse/ranged weapon; spend 1 craft slot on a hit for +Prof bonus damage dice."},
    {id:"wood-craft",name:"Wood-Craft",desc:"Use Nature for Explore/Hunting; spend 1 hr + slot for +5 Stealth, +5 Passive Perception, or foraging."}
  ];

  window.LOTRR_DATA = {SKILLS,WEAPONS,ARMOURS,STARTING_PACKS,CULTURES,CALLINGS,COMMON_VIRTUES,CULTURAL_VIRTUES,CRAFTS};
})();
