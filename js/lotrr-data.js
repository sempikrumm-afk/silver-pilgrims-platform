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
        {name:"Dragon Stories",skills:["explore","oldLore"],tools:["Musical instrument of choice"],features:"Eager, Proud",lore:"Your family told many tales of Smaug the Dragon, from its arrival long ago to its death at the hand of your lord, King Bard. After his victory your family reclaimed their ancestral home in Dale. But now, the only dragons in Dale grace the painted signs of inns, and so you have left your home in search of adventure."},
        {name:"By Hammer and Anvil",skills:["insight","intimidation"],tools:["Smith’s tools"],features:"Proud, Wilful",lore:"Your parents paid richly for a Dwarf-smith to take you as an apprentice in his forge, and you worked hard under his severe discipline to prove that your craft could reach his people’s high standards. In the long hours at the anvil, you learnt that only by putting your heart into your work can you succeed in creating a masterpiece."},
        {name:"Healing Hands",skills:["medicine","travel"],tools:["Herbalism kit","Water vehicles"],features:"Bold, Generous",lore:"You have long served on a trading boat from Esgaroth, first leaving the Long Lake when you were very young. Once, staying for months in a distant town in Dorwinion, you fell victim to a foreign sickness and were succoured by a lady speaking a strange tongue who saved your life and taught you to save others."},
        {name:"Gifted Senses",skills:["investigation","perception"],tools:["Brewer’s supplies","Cook’s utensils"],features:"Generous, Wilful",lore:"You are the first to notice when things are out of place, or just don’t smell or sound right. Others have learned to pay attention to your intuition, and invite you to help them since you may see something they missed. Little did you realise how far from home this would carry you."},
        {name:"A Patient Hunter",skills:["hunting","nature"],tools:["Leatherworker’s tools","Woodcarver’s tools"],features:"Bold, Fierce",lore:"Faithful to your ancestors’ heritage, your family never embraced the ways of the merchants of Esgaroth, and your father spent long days hunting. Though hunting bore little fruit during the Desolation of Smaug, the land is blooming again with every new spring."},
        {name:"Wordweaver",skills:["deception","riddle"],tools:["Gaming set of choice"],features:"Eager, Fair-spoken",lore:"King Bard earned his throne by a feat deemed unthinkable by most, yet it is the deed of the witty halfling who crossed words with Smaug the Golden in his lair that fired your imagination. You look forward to your chance to win renown with your cunning."}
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
        {id:"erebor",name:"Dwarf of Erebor",asi:{cha:1},quote:"“…with the death of Smaug, the kingdom lives again and riches flow down the river, as in the songs of old.”",lore:"For many long years, the Dwarves were denied the Lonely Mountain, as the Dragon made it its lair. But with the death of Smaug, the kingdom lives again. You gain Wrights of the Mountain (extra artisan tool + double prof on craftwork/Old Lore) and Dalish.",desc:"+1 CHA, Wrights of the Mountain, Dalish.",skills:[],toolChoice:["Jeweller’s tools","Mason’s tools","Smith’s tools"],languages:"Dalish"},
        {id:"blue-mountains",name:"Dwarf of the Blue Mountains",asi:{int:1},quote:"“…more likely to be scholars or musicians than miners.”",lore:"The folk who now inhabit the ancient Blue Mountains west of the Shire are more likely to be scholars or musicians than miners, keeping songs of old halls alive. You gain proficiency in Old Lore and with a musical instrument of your choice.",desc:"+1 INT, Old Lore, and a musical instrument.",skills:["oldLore"],toolFixed:"Musical instrument of choice"},
        {id:"iron-hills",name:"Dwarf of the Iron Hills",asi:{str:1},quote:"“…stout warriors armed with mattocks and iron-shod mail from the eastern mines.”",lore:"Your family has worked in the mines beneath the Iron Hills for generations, earning a living by chasing veins of the ore for which those mountains are named. You gain proficiency with all armour and shields.",desc:"+1 STR, proficiency with all armour and shields.",skills:[],armorProfs:"All armour, shields"},
        {id:"wandering",name:"Wandering Dwarf",asi:{wis:1},quote:"“…seeking to restore their place in the world and glory to their lost kingdom.”",lore:"Those Dwarves who didn’t go east to Erebor and the Iron Hills or west to the Blue Mountains carve out a living as wandering craftsmen and traders. With no forge of their own, they take work where they can find it, always looking north toward lost halls.",desc:"+1 WIS, proficiency in Travel.",skills:["travel"]}
      ],
      backgrounds:[
        {name:"Bitter Exile",skills:["explore","oldLore"],tools:["Musical instrument of choice"],features:"Fierce, Proud",lore:"Your ancestors fled their home in the far North, and you grew up hearing stories of lost Dwarf-halls fallen to Orc-kind or burnt to cinders by Dragons. It is your ambition to return to those mountains and set things right."},
        {name:"Eloquent Orator",skills:["persuasion","riddle"],tools:["Calligrapher’s supplies"],features:"Cunning, Lordly",lore:"The hardships endured by your folk during two ages of the world have inspired many songs. Yet the words that come easier to your lips are those recounting feats of great cunning, seeking the fall of your adversaries by ingenuity."},
        {name:"Far Trader",skills:["deception","travel"],tools:["Land vehicles"],features:"Cunning, Proud",lore:"By the reckoning of the Dwarves, you were only a stripling when you left home to follow your kin along the trading roads. You have seen many places eager to trade for Dwarven handiwork, and your heart burns to see more."},
        {name:"The Grief of Azanulbizar",skills:["hunting","intimidation"],tools:["Smith’s tools"],features:"Fierce, Stern",lore:"A great war was fought between the Dwarves and the Orcs of the Misty Mountains about 170 years ago. The elders of most Dwarves remember the horrors of that war, and you have vowed to mete out justice to all Orc-kind."},
        {name:"A Life of Toil",skills:["athletics","perception"],tools:["Mason’s tools"],features:"Secretive, Wilful",lore:"Your ancestors crafted wondrous things out of shining stones and precious metals, while you laboured hard in mines for far less noble ore. You toil patiently, peering into the gloom with eyes hungry for the gleam of gems and gold."},
        {name:"A Penetrating Gaze",skills:["insight","investigation"],tools:["Pipes"],features:"Wary, Wilful",lore:"Your elder sibling instructed you to judge others by their deeds, not their words. In time you learned to trust your instincts above all else; thieves and liars do not dare meet your eyes, as you seem able to lay bare their plots."}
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
        {name:"The Call of the Sea",skills:["nature","oldLore"],tools:["Musical instrument of choice"],features:"Patient, Subtle",lore:"No Elf could live by the Sea and not be moved by it. The crashing of waves is a second heartbeat to you; yet you do not want to depart Middle-earth yet, for you feel some purpose remains to fulfil before you sail away."},
        {name:"Maker of Ships",skills:["acrobatics","athletics"],tools:["Carpenter’s tools"],features:"Eager, Lordly",lore:"You studied your craft under the expert shipbuilders of Círdan; though the long firth of Lune stirs your heart, you feel the world is wide and it is time to go where no ship can take you."},
        {name:"A Merchant Family",skills:["persuasion","travel"],tools:["Water vehicles"],features:"Fair-spoken, Lordly",lore:"Elven ships still sometimes sail to Dol Amroth and Pelargir to trade with Men of Gondor. With Corsairs growing bolder and ships sailing south less often, you have decided to travel elsewhere by land."},
        {name:"Sky-Watcher",skills:["explore","nature"],tools:["Navigator’s tools"],features:"Patient, Wary",lore:"Aboard ship you studied the skies and can detect a storm brewing hundreds of miles away. Now at home in the Havens, you notice strange movements in the air coming from the south-east, where lies Mordor."},
        {name:"Tower Guard",skills:["investigation","stealth"],tools:["Cartographer’s tools"],features:"Subtle, Wary",lore:"Your folk guards the Tower Hills lest the Enemy benefit from great secrets hidden there. By Mithrandir’s advice you keep a secret watch on the Shire’s border, and a quiet fondness for Hobbits has grown in your heart."},
        {name:"Visitor to the Mountains",skills:["insight","oldLore"],tools:["Jeweller’s tools","Smith’s tools"],features:"Fair-spoken, Inquisitive",lore:"Drawn to the Blue Mountains and its folk, a few Dwarves taught you enough to appreciate their craft and love for fair objects. Now you wonder what else you might learn in distant lands."}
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
        {id:"fallohide",name:"Fallohide",asi:{cha:1},quote:"“…a northerly branch, taller and slimmer, more adventurous and bold than most.”",lore:"Originally a northerly branch, Fallohides were bold and adventurous, possessing more skill in language and song than any other craft. Many great Hobbit families—such as the Tooks and Brandybucks—carry Fallohide blood.",desc:"+1 CHA; calligrapher’s supplies, cartographer’s tools, or musical instrument.",toolChoice:["Calligrapher’s supplies","Cartographer’s tools","Musical instrument of choice"]},
        {id:"harfoot",name:"Harfoot",asi:{wis:1},quote:"“…browner of skin, smaller and shorter, neat-handed and fond of cosy Hobbit-holes.”",lore:"Harfoots were the most numerous branch of Hobbits, friendly with Dwarves in ancient times, sharing their love of living underground and possessing neat and nimble hands.",desc:"+1 WIS; herbalism kit, mason’s tools, or weaver’s tools.",toolChoice:["Herbalism kit","Mason’s tools","Weaver’s tools"]},
        {id:"stoor",name:"Stoor",asi:{con:1},quote:"“…broader and heavier in build, fond of boats, swimming, and wide riverbanks.”",lore:"Heavier in build than most Hobbits, Stoors favoured riversides like the Brandywine and were more familiar with Men than most Hobbits, even wearing boots in muddy weather.",desc:"+1 CON; carpenter’s tools, water vehicles, or woodcarver’s tools.",toolChoice:["Carpenter’s tools","Water vehicles","Woodcarver’s tools"]}
      ],
      backgrounds:[
        {name:"Bucklander",skills:["hunting","perception"],tools:["Carpenter’s tools","Water vehicles"],features:"Rustic, Wary",lore:"Your parents belong to the folk of Buckland, brought up on the ‘wrong side of the Brandywine River’. Members of your family have always displayed a certain queerness of character and an unusual fighting spirit."},
        {name:"On Patrol",skills:["investigation","travel"],tools:["Brewer’s supplies"],features:"Inquisitive, Wary",lore:"Your aunt was a Shirriff, and often brought you along when she went ‘beating the bounds’ to watch the Shire’s borders for Outsiders—more often than not ending at The Ivy Bush over deep mugs of beer and tall tales."},
        {name:"Restless Farmer",skills:["animalHandling","nature"],tools:["Cook’s utensils","Herbalism kit"],features:"Faithful, Rustic",lore:"Born into a farming family in the Southfarthing where the best pipe-weed grows, you learned early from farmhands and traders. Your closeness to the earth awakens a desire to sleep in the fields beneath a canopy of stars."},
        {name:"Too Many Paths to Tread",skills:["athletics","explore"],tools:["Mason’s tools"],features:"Eager, Merry",lore:"You were supposed to take your father’s place in his Hardbottle workshop at age 33, but wanderlust took you away for months. Though neighbours were outraged when you gave it up, your father secretly dreamed of going to see Elves."},
        {name:"Tookish Blood",skills:["deception","riddle"],tools:["Potter’s tools"],features:"Eager, Honourable",lore:"From an honourable family of Marish potters, something Tookish stirred in your blood the night you spotted Dwarves around a bright campfire. Since then you have shunned well-trodden paths hoping to meet wayfarers."},
        {name:"Witty Gentlehobbit",skills:["insight","persuasion"],tools:["Gaming set of choice"],features:"Fair-spoken, Merry",lore:"You come from landed Westfarthing gentry in Michel Delving. Rumour says your great-grandfather saw a giant Tree-man on the North Moors—rumours you cheerfully dispel with your quick humour."}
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
        {name:"Crossroads of the North",skills:["explore","persuasion"],tools:["Cobbler’s tools","Leatherworker’s tools","Weaver’s tools"],features:"Faithful, Generous",lore:"Your family has run a tailoring business in Bree forever, serving Bree-landers and wanderers alike. Working in the shop awakened a deep desire to follow the Road and see where all those strangers come from."},
        {name:"Forest-Dweller",skills:["nature","stealth"],tools:["Herbalism kit"],features:"Cunning, Rustic",lore:"Your kin dwell in the Chetwood east of Bree near the Midgewater Marshes. As a child you learned safe foraging near old whispering trees—and on quiet nights you could hear Elves singing in the wind."},
        {name:"Gate-Warden",skills:["intimidation","perception"],tools:["Carpenter’s tools","Woodcarver’s tools"],features:"Inquisitive, Patient",lore:"Great care is taken in Bree-land to keep out anyone who would make trouble. Alongside woodworking you served as a gate-warden, spending many cold nights on watch under the stars."},
        {name:"No Longer Free from Care and Fear",skills:["deception","investigation"],tools:["Gaming set of choice","Musical instrument of choice"],features:"Inquisitive, Rustic",lore:"Years ago you realised Bree-land is a small island surrounded by unseen foes. Having listened to the stories Rangers tell when they trust somebody, you know a Shadow is returning."},
        {name:"Off with Dwarves",skills:["animalHandling","travel"],tools:["Land vehicles"],features:"Fair-spoken, Faithful",lore:"Dwarven travellers passing through Bree toward the Blue Mountains hired you to care for their ponies. Earning their grudging respect left you with a wanderlust that won’t let you sit idle."},
        {name:"Up the Greenway",skills:["oldLore","riddle"],tools:["Mason’s tools","Potter’s tools","Smith’s tools"],features:"Fair-spoken, True-hearted",lore:"Your grandfather travelled up the Greenway from the South across the Gap of Rohan and Tharbad, leaving you tales of fierce southern kings and distant lands."}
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
        {name:"Counsellor",skills:["insight","riddle"],tools:["Pipes"],features:"Secretive, Subtle",lore:"Taught that the Enemy thrives upon secrecy and deception, you have learned to unravel twisted words and recognise honesty across Men, Elves, and Dwarves alike."},
        {name:"Far-Reaching Herald",skills:["athletics","travel"],tools:["Land vehicles"],features:"Bold, True-hearted",lore:"You wandered the far corners of the Northern Realm before you were fourteen, becoming a trusted carrier of tidings among the scattered Rangers of Eriador."},
        {name:"Hunter of Orcs",skills:["hunting","stealth"],tools:["Leatherworker’s tools","Woodcarver’s tools"],features:"Bold, Stern",lore:"Orcs raid the lone-lands from mountain lairs. You guard isolated farms and push them back to their holes, determined to break the endless cycle."},
        {name:"Keeper of Lore",skills:["investigation","oldLore"],tools:["Calligrapher’s supplies"],features:"Honourable, True-hearted",lore:"You carry the obscure memory of lost Arnor to every hearth you visit, earning Elrond’s favour to study within the Last Homely House in Rivendell."},
        {name:"Protector of the Land",skills:["nature","medicine"],tools:["Herbalism kit"],features:"Honourable, Subtle",lore:"Long ago your people were lords of great kingdoms; now only the land itself remains. Keep the wild lands safe, and they will shelter you in turn."},
        {name:"Watcher on the Border",skills:["explore","perception"],tools:["Cartographer’s tools"],features:"Secretive, Stern",lore:"Drawn to maps and the edges of settled realms, you watch for servants of the Shadow—and see quiet courage in the simple folk along the borders."}
      ]
    }
  ];

  const CALLINGS = [
    {
      id:"captain",name:"Captain",hitDie:10,shadowPath:"Lure of Power",summary:"A valiant fighter and leader of others.",
      saves:["con","cha"],armorProfs:"All armour, shields",weaponProfs:"Simple weapons, martial weapons",
      skillCount:2,skillPool:["animalHandling","athletics","insight","intimidation","persuasion","travel"],
      toolCount:0,toolPool:[],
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
      toolCount:0,toolPool:[],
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
      toolCount:1,toolPool:ALL_TOOLS,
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
      toolCount:2,toolPool:["Calligrapher’s supplies","Cartographer’s tools","Herbalism kit","Musical instrument of choice","Navigator’s tools","Pipes"],
      equipGroups:[
        {label:"Armour or Bow",options:[{label:"Leather shirt",items:["Leather shirt"]},{label:"Bow + 20 Arrows",items:["Bow","Arrows (20)"]}]},
        {label:"Simple Weapon",options:[{label:"Staff + Healer’s kit",items:["Staff","Healer’s kit"]},{label:"Dagger + Healer’s kit",items:["Dagger","Healer’s kit"]}]}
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
      toolCount:1,toolPool:["Cartographer’s tools","Gaming set of choice","Thieves’ tools"],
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
      toolCount:0,toolPool:[],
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

  window.LOTRR_DATA = {SKILLS,INSTRUMENTS,GAMING_SETS,ALL_TOOLS,WEAPONS,ARMOURS,STARTING_PACKS,CULTURES,CALLINGS,COMMON_VIRTUES,CULTURAL_VIRTUES,CRAFTS};
})();
