(function () {
  "use strict";

  const DATA = window.LOTRR_DATA || {};
  const RULES = window.LOTRR_RULES || {};

  const ABILITIES = [
    ["str","Strength","Body power, climbing, leaping, and melee weapons (Athletics, heavy blades & axes).","Resisting physical force: being pushed, knocked prone, restrained, grapples, or crushing traps."],
    ["dex","Dexterity","Agility, stealth, reflexes, and ranged accuracy (Acrobatics, Sleight of Hand, Stealth, AC, Initiative).","Dodging sudden hazards: falling rocks, breath weapons, ambushes, and keeping your footing."],
    ["con","Constitution","Stamina, grit, and endurance on the road (Hit Points, Forced March & Journey Fatigue saves).","Enduring hardship: Journey Fatigue saves, Forced Marches, poison, disease, and bitter cold."],
    ["int","Intelligence","Memory, crafts, and ancient lore (Investigation, Medicine, Nature, Old Lore, Riddle).","Resisting mental deception, cunning riddles, illusions, and certain Shadow temptations."],
    ["wis","Wisdom","Awareness, wildcraft, and resolve against Shadow (Explore, Hunting, Insight, Perception, Travel).","Standing firm against fear, Dread, Sorcery, enchantment, and Shadow corruption."],
    ["cha","Charisma","Bearing, song, leadership, and counsel (Deception, Intimidation, Performance, Persuasion).","Resisting despair, demoralisation, banishment, and Shadow tests targeting your spirit."]
  ];

  const SKILL_DESCS = {
    acrobatics:"Balance, tumbling, escapes, and nimble movement across tricky footing.",
    animalHandling:"Calming mounts, driving wagons, and reading beasts and ponies.",
    athletics:"Climbing, swimming, leaping chasms, and feats of physical strength.",
    deception:"Disguise, misleading talk, and hiding your true intentions.",
    explore:"Reading the wild, tracking paths, navigating unfamiliar lands, and Scout Journey events.",
    hunting:"Tracking game, foraging food on the road, setting snares, and Hunter Journey events.",
    insight:"Reading motives, sensing deceit, and judging whether someone is trustworthy.",
    intimidation:"Overawing foes with grim presence, threats, or sheer authority.",
    investigation:"Searching rooms for clues, inspecting runes, and deducing hidden mechanisms.",
    medicine:"Tending wounds, diagnosing poison or Shadow-sickness, and stabilizing the dying.",
    nature:"Lore of beasts, weather, herbs, and the seasons of Middle-earth.",
    oldLore:"Ancient songs, genealogies, forgotten kingdoms, and legends of Elder Days.",
    perception:"Spotting ambushers, distant movement, subtle sounds, and Look-out Journey events.",
    performance:"Song, harp, storytelling, and lifting hearts around the hearth.",
    persuasion:"Council, diplomacy, goodwill, and moving others with earnest counsel.",
    riddle:"Speaking in careful hints, solving ancient riddles, and clever conversation.",
    sleightOfHand:"Quiet pockets, quick fingers, concealing small objects, and delicate tricks.",
    stealth:"Moving unseen and unheard past watchers and Orc-scouts.",
    travel:"Knowing roads, pace, weather, and guiding the Company safely across leagues."
  };

  const COMBAT_ACTIONS = {
    "Attack":"Make one melee or ranged weapon attack (or more with Extra Attack). You may replace an attack with Grapple (seize a foe, dropping its speed to 0) or Shove (push 5 ft. or knock Prone) using contested Athletics.",
    "Dash":"Gain extra movement for the current turn equal to your current Speed (after any Exhaustion, Encumbrance, or Long Stride modifiers).",
    "Disengage":"Your movement doesn’t provoke Opportunity Attacks for the rest of this turn.",
    "Dodge":"Until the start of your next turn, attack rolls against you have Disadvantage (if you can see the attacker) and you make Dexterity saving throws with Advantage.",
    "Help":"Aid an ally, granting Advantage on their next ability check or on their next attack roll against a creature within 5 ft. of you before your next turn.",
    "Hide":"Make a Dexterity (Stealth) check while out of sight to attempt to hide from foes.",
    "Ready":"Prepare an action to use as a Reaction when a specific trigger you describe occurs before your next turn.",
    "Search":"Devote your attention to finding something hidden using Wisdom (Perception) or Intelligence (Investigation).",
    "Use an Object":"Interact with a second object on your turn, or use gear that requires an action (such as Athelas, a Healer’s kit, or lighting a lantern)."
  };

  const WEAPON_PROPS = {
    "simple":"Simple Weapon: Easy to handle; almost every hero has training with Simple weapons.",
    "martial":"Martial Weapon: Requires martial weapon training from your Calling or Culture.",
    "finesse":"Finesse: Choose Strength OR Dexterity for both Attack and Damage rolls.",
    "light":"Light: Small and balanced; allows a Bonus Action off-hand attack with another Light melee weapon.",
    "two-handed":"Two-Handed: Requires two hands to attack with.",
    "thrown":"Thrown: May be thrown at range using the same ability modifier as melee.",
    "versatile":"Versatile: Use in one hand or two hands (for the larger damage die in parentheses).",
    "heavy":"Heavy: Small creatures (Hobbits) have Disadvantage on attack rolls with Heavy weapons.",
    "reach":"Reach: Adds 5 ft to your melee reach.",
    "ammunition":"Ammunition: Requires arrows; drawing an arrow is part of the attack.",
    "keen":"Keen (Reward): Scores a Critical Hit on a d20 roll of 19 or 20.",
    "fell":"Fell (Reward): Roll two additional weapon damage dice on a Critical Hit.",
    "grievous":"Grievous (Reward): +1 bonus to damage rolls with this weapon.",
    "close-fitting":"Close-fitting (Reward): Any critical hit against you becomes a normal hit.",
    "cunning-make":"Cunning-make (Reward): Half weight; removes fatigue-save disadvantage (or raises max DEX bonus to AC by +1).",
    "reinforced":"Reinforced (Reward): Grants an extra +1 bonus to AC while holding this shield (+3 total).",
    "light armour":"Light Armour: Adds your Dexterity modifier (up to its cap) without imposing Stealth or fatigue-save penalties.",
    "medium armour":"Medium Armour: Adds your Dexterity modifier up to +2.",
    "heavy armour":"Heavy Armour: Fixed AC without Dexterity bonus; normally imposes Stealth and fatigue-save disadvantage.",
    "stealth/fatigue disadvantage":"Stealth / Fatigue Disadvantage: Imposes Disadvantage on Stealth checks and Journey fatigue saves (unless Dwarven Make Light of Burdens or Cunning-make applies)."
  };

  const CRAFT_ROLLS = {
    "beast-craft":{skill:"animalHandling",btn:"Roll Animal Handling"},
    "rune-craft":{skill:"oldLore",btn:"Roll Old Lore"},
    "song-craft":{skill:"performance",btn:"Roll Performance"},
    "speech-craft":{skill:"intimidation",btn:"Roll Intimidation"},
    "speech-persuade":{skill:"persuasion",btn:"Roll Persuasion"},
    "wood-craft":{skill:"nature",btn:"Roll Nature (INT)"}
  };

  const PROF_DESCS = {
    "all armour":"Proficiency with all light, medium, and heavy armour without penalty to attacks, saves, or movement.",
    "light armour":"Proficiency with light armour (such as leather shirts and leather corslets).",
    "medium armour":"Proficiency with medium armour (such as hide armour, mail-shirts, and scale armour).",
    "heavy armour":"Proficiency with heavy armour (such as ring-mail, coats of mail, and mail hauberks).",
    "shields":"Proficiency with shields, adding +2 AC (or +3 with Reinforced) while held.",
    "simple weapons":"Proficiency with all simple melee and ranged weapons (axes, clubs, daggers, spears, staves, bows, slings).",
    "martial weapons":"Proficiency with all martial weapons (battle axes, great axes, mattocks, great spears, swords, long swords, short swords, great bows).",
    "short sword":"Proficiency with short swords (1d6 Finesse, Light).",
    "short swords":"Proficiency with short swords (1d6 Finesse, Light).",
    "sword":"Proficiency with swords (1d6 Finesse, Versatile 1d8).",
    "swords":"Proficiency with swords (1d6 Finesse, Versatile 1d8).",
    "bow":"Proficiency with bows (1d6, 80/320 ft., Two-Handed).",
    "great bow":"Proficiency with great bows (1d8, 150/600 ft., Heavy, Two-Handed).",
    "battle axe":"Proficiency with battle axes (1d8, Versatile 1d10).",
    "great axe":"Proficiency with great axes (1d12, Heavy, Two-Handed).",
    "mattock":"Proficiency with Dwarven war mattocks (1d12, Heavy, Two-Handed).",
    "westron":"Westron (the Common Speech): Spoken across Eriador, the Shire, Bree, Gondor, Dale, and most Free Peoples.",
    "dalish":"Dalish: The northern Mannish tongue spoken by the Men of Dale and Esgaroth, understood by neighbouring Dwarves.",
    "khuzdul":"Khuzdul: The secret, ancient tongue of the Dwarves of Durin’s Folk, rarely taught to outsiders.",
    "sindarin":"Sindarin: The Grey-elven tongue spoken in Lindon, Rivendell, and by the Rangers of the North.",
    "brewer’s supplies":"Artisan tool proficiency: brewing ales, testing drink for spoilage or poison, and tavern-craft.",
    "calligrapher’s supplies":"Artisan tool proficiency: fine lettering, copying manuscripts, maps, and identifying scripts.",
    "carpenter’s tools":"Artisan tool proficiency: building or repairing woodwork, carts, doors, and boats.",
    "cartographer’s tools":"Adventuring tool proficiency: reading and drafting maps; may be used for Journey Pathfinding checks.",
    "cobbler’s tools":"Artisan tool proficiency: repairing boots and travel-gear for long roads.",
    "cook’s utensils":"Artisan tool proficiency: preparing hearty meals and preparing Cram rations (Bardings) during Fellowship Phases.",
    "glassblower’s tools":"Artisan tool proficiency: shaping and judging fine glasswork and lenses.",
    "herbalism kit":"Tool proficiency: identifying healing herbs and preparing Prof Bonus herbal remedies each Fellowship Phase.",
    "jeweller’s tools":"Artisan tool proficiency: appraising, cutting, and setting gems and precious metals.",
    "land vehicles":"Proficiency with driving and maintaining carts, wagons, and pack-sleds.",
    "leatherworker’s tools":"Artisan tool proficiency: crafting and repairing hides, harnesses, scabbards, and leather armour.",
    "mason’s tools":"Artisan tool proficiency: stonework, spotting hidden stonework joints, and judging ruins.",
    "navigator’s tools":"Adventuring tool proficiency: charting courses by stars and landmarks; may be used for Journey Pathfinding checks.",
    "painter’s supplies":"Artisan tool proficiency: painting, sketching landmarks, and heraldic emblems.",
    "pipes":"Proficiency with smoking-pipes and pipe-weed lore (spend 1 use + 1 hr to gain Inspiration, 1/Long Rest).",
    "potter’s tools":"Artisan tool proficiency: crafting clay vessels and identifying ancient pottery.",
    "smith’s tools":"Artisan tool proficiency: forging and repairing metalwork, weapons, and armour.",
    "thieves’ tools":"Tool proficiency: picking locks, disarming traps, and working delicate catches.",
    "water vehicles":"Proficiency with handling, rowing, and sailing river-boats and ships.",
    "weaver’s tools":"Artisan tool proficiency: weaving cloth, cloaks, and mending garments.",
    "woodcarver’s tools":"Artisan tool proficiency: carving wooden fittings, arrows, bows, and staves."
  };

  const EXHAUSTION_NOTES = [
    "No exhaustion penalties.",
    "Lvl 1: Disadvantage on ability checks.",
    "Lvl 2: Disadvantage on ability checks; Speed halved.",
    "Lvl 3: Disadvantage on checks, attacks, & saves; Speed halved.",
    "Lvl 4: HP maximum halved; Speed halved; Disadvantage.",
    "Lvl 5: Speed reduced to 0; HP max halved; Disadvantage.",
    "Lvl 6: Death."
  ];

  function mountSheet(opts) {
  const mountOpts = (opts && typeof opts === "object") ? opts : {};
  const STORE = mountOpts.store || window.SPStore;
  const themeRoot = mountOpts.rootEl || document.body;
  let disposed = false, pendingReqTimer = null;
  let currentChar = null, session = null, canEdit = false;
  let manageTab = "appearance", actionFilter = "all", invFilter = "all", featFilter = "all", bgSub = "journey", manageGearOpen = false;
  let saveTimer = null, pendingCtxRoll = null, pendingCritWeapon = null;

  function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function modOf(score){return Math.floor((Number(score||10)-10)/2);}
  function fmtMod(n){return (n>=0?"+":"")+n;}
  function profBonus(){return Math.ceil(Math.max(1,Number(currentChar.level||1))/4)+1;}

  function hasFeature(titleFrag){
    const re=new RegExp(titleFrag,"i");
    return (currentChar.sheet.features||[]).some(function(f){return re.test(f.title||"");}) ||
      (currentChar.sheet.fightingStyle && re.test(currentChar.sheet.fightingStyle));
  }
  function hasSaveProficiency(key){
    return Boolean(currentChar.sheet.savingThrows[key])||
      (currentChar.sheet.defensiveTactic==="stout"&&currentChar.sheet.stoutResistanceSave===key);
  }
  function callingSlug(){return String(currentChar.calling||"").toLowerCase().replace(/\s+/g,"-");}
  function normalizeWeaponName(value){
    return String(value||"").toLowerCase().replace(/[’']/g,"").replace(/\s+/g," ").trim().replace(/s\b/g,"");
  }
  function hasWeaponProficiency(weapon){
    if(!weapon||/^unarmed strike$/i.test(weapon.name||""))return true;
    const profs=String(currentChar.sheet.weaponProfs||"Simple Weapons").split(/[,·]+/).map(normalizeWeaponName);
    const name=normalizeWeaponName(weapon.name), properties=String(weapon.properties||"");
    if(profs.includes(name)||profs.includes(normalizeWeaponName("Weapon-Craft: "+weapon.name)))return true;
    if(/sword/i.test(name)&&profs.includes("sword"))return true;
    if(/\bsimple\b/i.test(properties)&&profs.includes("simple weapon"))return true;
    if(/\bmartial\b/i.test(properties)&&profs.includes("martial weapon"))return true;
    return profs.includes("all weapon");
  }
  function weaponCraftChoiceFor(weapon){
    const craft=(currentChar.sheet.crafts||[]).some(function(c){return c.id==="weapon-craft";});
    const choice=currentChar.sheet.weaponCraft||{};
    if(!craft||!weapon||normalizeWeaponName(choice.weaponName)!==normalizeWeaponName(weapon.name))return null;
    return choice;
  }
  function weaponAllowsCraftAbility(weapon){
    if(!weapon)return false;
    const props=weapon.properties||"";
    return /finesse|ranged/i.test(props)||(/\d+\s*\/\s*\d+/.test(weapon.range||"")&&!/thrown/i.test(props));
  }
  function weaponInfoByName(name){
    const target=normalizeWeaponName(name);
    const known=Object.keys(DATA.WEAPONS||{}).map(function(key){return DATA.WEAPONS[key];})
      .find(function(weapon){return normalizeWeaponName(weapon.name)===target;});
    return known||currentChar.sheet.inventory.find(function(weapon){return weapon.category==="Weapon"&&normalizeWeaponName(weapon.name)===target;})||null;
  }
  function hasUncannyDodge(){return (callingSlug()==="messenger"||callingSlug()==="treasure-hunter")&&Number(currentChar.level||1)>=5;}
  function weaponCraftFor(weapon){
    const choice=weaponCraftChoiceFor(weapon);
    return choice&&weaponAllowsCraftAbility(weapon)?choice:null;
  }

  function parseCostCopper(costStr){
    const m=String(costStr||"").trim().match(/^(\d+)\s*([gsc])$/i);
    if(!m)return null;
    const n=Number(m[1]), u=m[2].toLowerCase();
    return u==="g"?n*100:u==="s"?n*10:n;
  }
  function formatCopper(total){
    const t=Math.max(0,Math.floor(total));
    const g=Math.floor(t/100), s=Math.floor((t%100)/10), c=t%10;
    return [g?g+" g":"",s?s+" s":"",c?c+" c":""].filter(Boolean).join(" ")||"0 c";
  }

  function getShadowState(){
    const s=currentChar.sheet, wis=Math.max(1,Number(s.abilities.wis||10));
    const temp=Math.max(0,Number(s.shadow||0)), scars=Math.max(0,Number(s.shadowScars||0));
    const total=Math.min(wis,temp+scars);
    const misThreshold=Math.ceil(wis/2);
    return{
      temp:temp, scars:scars, total:total, wis:wis,
      miserableThreshold:misThreshold,
      isMiserable:total>=misThreshold,
      isAnguished:total>=wis
    };
  }

  function getEncumbranceState(){
    const s=currentChar.sheet, strScore=Math.max(1,Number(s.abilities.str||10));
    const isDwarf=/dwarves/i.test(currentChar.culture||"");
    const mult=isDwarf?2:1, enc1=5*strScore*mult, enc2=10*strScore*mult;
    const totalLoad=Math.round(s.inventory.reduce(function(sum,i){return sum+Number(i.load||0)*Number(i.qty||1);},0)*10)/10;
    return{
      totalLoad:totalLoad, strScore:strScore, isDwarf:isDwarf, enc1:enc1, enc2:enc2,
      level:totalLoad>enc2?2:totalLoad>enc1?1:0
    };
  }

  function ensureSheetDefaults(char){
    const starter=STORE.createStarterCharacter();
    char.sheet=Object.assign({},starter.sheet,char.sheet||{});
    char.sheet.abilities=Object.assign({},starter.sheet.abilities,char.sheet.abilities||{});
    char.sheet.savingThrows=Object.assign({},starter.sheet.savingThrows,char.sheet.savingThrows||{});
    char.sheet.skills=Object.assign({},starter.sheet.skills,char.sheet.skills||{});
    char.sheet.expertise=Array.isArray(char.sheet.expertise)?char.sheet.expertise:[];
    char.sheet.shadowAdvantages=Array.isArray(char.sheet.shadowAdvantages)?char.sheet.shadowAdvantages:[];
    char.sheet.inventory=Array.isArray(char.sheet.inventory)?char.sheet.inventory:[];
    char.sheet.customActions=Array.isArray(char.sheet.customActions)?char.sheet.customActions:[];
    char.sheet.features=Array.isArray(char.sheet.features)?char.sheet.features:[];
    char.sheet.crafts=Array.isArray(char.sheet.crafts)?char.sheet.crafts:[];
    char.sheet.shadowFlaws=Array.isArray(char.sheet.shadowFlaws)?char.sheet.shadowFlaws:[];
    char.sheet.shadowScars=Number(char.sheet.shadowScars||0);
    if(!char.sheet.coins||typeof char.sheet.coins!=="object"){
      const liv=char.standard_of_living||"Common";
      char.sheet.coins={g:0,s:liv==="Prosperous"?20:liv==="Frugal"?10:15,c:0};
    }else{
      char.sheet.coins={g:Number(char.sheet.coins.g||0),s:Number(char.sheet.coins.s||0),c:Number(char.sheet.coins.c||0)};
    }
    char.sheet.resourceUses=char.sheet.resourceUses&&typeof char.sheet.resourceUses==="object"?char.sheet.resourceUses:{};
    char.sheet.proficiencySources=char.sheet.proficiencySources&&typeof char.sheet.proficiencySources==="object"?char.sheet.proficiencySources:{};
    char.sheet.combatState=Object.assign({mightyShotUsed:false,trueShotReady:false,trueShotUsed:false,hunterPreyUsed:false,uncannyDodgeUsed:false,swiftToFlyUsed:false,multiattackAttacker:"",multiattackActive:false,durinsCover:false},char.sheet.combatState||{});
    if(!Array.isArray(char.sheet.combatState.multiattackAttackers)){
      char.sheet.combatState.multiattackAttackers=char.sheet.combatState.multiattackActive&&char.sheet.combatState.multiattackAttacker?[char.sheet.combatState.multiattackAttacker]:[];
    }
    char.sheet.weaponCraft=Object.assign({weaponName:"",ability:"int"},char.sheet.weaponCraft||{});
    if(!["int","wis","cha"].includes(char.sheet.weaponCraft.ability))char.sheet.weaponCraft.ability="int";
    char.sheet.mount=Object.assign({name:"",conMod:0,daysMounted:0},char.sheet.mount||{});
    char.sheet.deathSaves=Object.assign({successes:0,failures:0,stable:false},char.sheet.deathSaves||{});
    char.sheet.dutyBonuses=Object.assign({guide:0,scout:0,lookout:0,hunter:0},char.sheet.dutyBonuses||{});
    if(char.sheet.bgTheme==="shire-vellum")char.sheet.bgTheme="shire-hearth";
    char.sheet.bgTheme=char.sheet.bgTheme||"mirkwood-night";
    char.sheet.outlineTheme=char.sheet.outlineTheme||"lorien-gold";
    char.sheet.portraitFrame=char.sheet.portraitFrame||"silver-ring";
    char.sheet.portraitCrop=Object.assign({scale:1,x:50,y:50},char.sheet.portraitCrop||{});
    char.sheet.hitDie=char.sheet.hitDie||"1d8";
    // The creator used to save Tireless and Swift into the base speed, so it counted twice.
    if(char.calling==="Messenger"&&char.sheet.draftSnapshot){
      const culture=(DATA.CULTURES||[]).find(function(c){return c.name===char.culture;});
      if(culture&&Number(char.sheet.speed)===culture.speed+5)char.sheet.speed=culture.speed;
    }
    return char;
  }

  function computeAc(){
    const s=currentChar.sheet, cal=callingSlug();
    const defence=s.combatState||{}, situational=[];
    if(hasFeature("durin")&&defence.durinsCover)situational.push({value:1,label:"Durin’s Way (cover)"});
    if(s.defensiveTactic==="multiattack"&&defence.multiattackActive)situational.push({value:profBonus(),label:"Multiattack Defence vs "+(defence.multiattackAttackers||[]).join(", ")});
    const situationalBonus=situational.reduce(function(sum,x){return sum+x.value;},0);
    if(s.acOverride!=null&&s.acOverride!==""&&Number.isFinite(Number(s.acOverride))){
      const ac=Number(s.acOverride)+situationalBonus;
      return{ac:ac,note:"Manual override"+(situational.length?" + situational bonuses":""),breakdown:"Manual AC override: "+Number(s.acOverride)+(situational.length?" + "+situational.map(function(x){return x.value+" ("+x.label+")";}).join(" + "):"")+" = "+ac};
    }
    const dex=modOf(s.abilities.dex), armors=s.inventory.filter(function(i){return i.equipped&&i.category==="Armor";});
    const shields=s.inventory.filter(function(i){return i.equipped&&i.category==="Shield";});
    const shieldBonus=shields.reduce(function(sum,sh){
      const base=Number(sh.acBase||2)||2;
      const reinf=(sh.reward==="reinforced"||/reinforced/i.test(sh.properties||""))?1:0;
      return sum+base+reinf;
    },0);
    let ac=10+dex, parts=["10 (Unarmoured)",fmtMod(dex)+" (DEX)"];
    if(armors.length){
      const ar=armors[0], base=Number(ar.acBase||11), cunning=ar.reward==="cunning-make";
      const maxD=(ar.maxDex==null||ar.maxDex==="")?99:Number(ar.maxDex)+(cunning&&!/disadvantage/i.test(ar.properties||"")?1:0);
      const appDex=Math.min(dex,maxD);
      ac=base+appDex;
      parts=[base+" ("+ar.name+")",fmtMod(appDex)+" (DEX"+(maxD<99?", cap +"+maxD:"")+")"];
      if(hasFeature("defence")&&s.fightingStyle==="defence"){ac+=1;parts.push("+1 (Defence)");}
    }else if(!shields.length){
      if(cal==="messenger"){ac=10+dex+modOf(s.abilities.cha);parts=["10",fmtMod(dex)+" (DEX)",fmtMod(modOf(s.abilities.cha))+" (CHA Unarmoured)"];}
      else if(cal==="scholar"){ac=10+dex+modOf(s.abilities.wis);parts=["10",fmtMod(dex)+" (DEX)",fmtMod(modOf(s.abilities.wis))+" (WIS Unarmoured)"];}
    }
    if(shieldBonus){ac+=shieldBonus;parts.push("+"+shieldBonus+" (Shield)");}
    if(!shields.length&&hasFeature("nimbleness")){ac+=1;parts.push("+1 (Nimbleness)");}
    const weapons=s.inventory.filter(function(i){return i.equipped&&i.category==="Weapon";});
    if(!shields.length&&hasFeature("swordmaster")&&weapons.some(function(w){return /sword/i.test(w.name);})&&weapons.length===1){
      ac+=1;parts.push("+1 (Swordmaster)");
    }
    situational.forEach(function(x){ac+=x.value;parts.push("+"+x.value+" ("+x.label+")");});
    return{ac:ac,note:armors.length?armors[0].name+(shieldBonus?" + Shield":""):(cal==="messenger"||cal==="scholar")?"Unarmoured Def":"Unarmoured",breakdown:parts.join(" ")+" = "+ac};
  }

  function computeSneakDice(){
    const lvl=Math.max(1,Number(currentChar.level||1)), cal=callingSlug();
    if(cal==="treasure-hunter")return Math.ceil(lvl/2);
    if(cal==="messenger"&&lvl>=2)return lvl>=9?3:lvl>=5?2:1;
    if(cal==="warden"&&currentChar.sheet.subclass==="forayer"&&lvl>=3)return lvl>=7?2:1;
    return 0;
  }

  function computeSpeed(){
    const s=currentChar.sheet, cal=callingSlug(), lvl=Number(currentChar.level||1), exh=Number(s.exhaustion||0);
    const heavy=s.inventory.some(function(i){return i.equipped&&i.category==="Armor"&&/heavy/i.test(i.properties||"");});
    let base=Number(s.speed||25);
    if(cal==="messenger"&&!heavy)base+=(lvl>=10?15:lvl>=6?10:5);
    if(cal==="warden"&&lvl>=9&&!heavy)base+=10;
    const enc=getEncumbranceState();
    const afterEnc=Math.max(0,base-(enc.level===2?20:enc.level===1?10:0));
    const eff=exh>=5?0:exh>=2?Math.floor(afterEnc/2):afterEnc;
    return{base:base,eff:eff,encPenalty:enc.level===2?20:enc.level===1?10:0};
  }

  function maxHpNow(){
    const s=currentChar.sheet, raw=Number(s.maxHp||9);
    return Number(s.exhaustion||0)>=4?Math.max(1,Math.floor(raw/2)):raw;
  }
  function isDead(){const s=currentChar.sheet;return Number(s.currentHp||0)<=0&&Number((s.deathSaves||{}).failures||0)>=3;}
  function hitDiceTotal(){return Math.max(1,Number(currentChar.level||1));}
  function hitDiceLeft(){return Math.max(0,hitDiceTotal()-Number(currentChar.sheet.hitDiceSpent||0));}
  function spendHitDice(n){currentChar.sheet.hitDiceSpent=hitDiceTotal()-Math.max(0,hitDiceLeft()-n);}
  function showFallen(reason){openModal(currentChar.name+" Has Fallen","<p>"+esc(reason)+" Per the rules, "+esc(currentChar.name)+" is dead. The Loremaster may offer a dramatic alternative (capture, corruption, or a mournful departure).</p>");}
  function blockedBecauseDead(){
    if(!isDead())return false;
    openModal(currentChar.name+" Has Fallen","<p>Healing and rest have no effect on the dead. If the Loremaster rules otherwise, untick a Death Save failure first.</p>");
    return true;
  }

  function healHero(amount){
    if(blockedBecauseDead())return;
    const s=currentChar.sheet;
    s.currentHp=Math.min(maxHpNow(),Number(s.currentHp||0)+amount);
    queueSave();renderAll();
  }

  // Temporary HP is lost first. Damage at 0 HP costs Death Save failures (2 on a critical hit).
  function damageHero(amount,critical){
    if(isDead())return;
    const s=currentChar.sheet, ds=s.deathSaves, max=maxHpNow(), current=Math.min(max,Number(s.currentHp??max));
    let uncannyUsed=false;
    const uncannyToggle=document.getElementById("uncannyDodgeToggle");
    if(hasUncannyDodge()&&!s.combatState.uncannyDodgeUsed&&uncannyToggle&&uncannyToggle.checked){
      amount=Math.floor(amount/2);s.combatState.uncannyDodgeUsed=true;uncannyToggle.checked=false;uncannyUsed=true;
    }
    const temp=Number(s.tempHp||0), absorbed=Math.min(temp,amount), left=amount-absorbed;
    s.tempHp=temp-absorbed;
    let fallen="";
    if(left>0){
      if(current>0){
        s.currentHp=Math.max(0,current-left);
        if(s.currentHp===0){
          ds.successes=0;ds.failures=0;ds.stable=false;
          if(left-current>=max){ds.failures=3;fallen="The damage left over after reaching 0 HP equalled the Hit Point maximum.";}
        }
      }else{
        if(ds.stable){ds.successes=0;ds.failures=0;ds.stable=false;}
        ds.failures=left>=max?3:Math.min(3,ds.failures+(critical?2:1));
        if(ds.failures>=3)fallen=left>=max?"A single hit equalled the Hit Point maximum.":"Three Death Saving Throw failures.";
      }
    }
    if(absorbed)showRollToast("Temporary HP",absorbed,(uncannyUsed?"Uncanny Dodge halved the incoming attack. ":"")+"Absorbed "+absorbed+" of "+amount+" damage.");
    else if(uncannyUsed)showRollToast("Uncanny Dodge",amount,"Reaction spent; damage halved from the visible attacker.");
    queueSave();renderAll();
    if(fallen)showFallen(fallen);
  }

  // ----- Loremaster approval -----
  function isLoremaster(){return Boolean(session&&session.role==="lorekeeper");}
  async function freshCharacter(){return (await STORE.listCharacters()).find(function(c){return c.id===currentChar.id;});}
  function requestChange(patch,kind){
    currentChar.sheet.pendingChange={at:new Date().toISOString(),kind:kind,patch:patch,lines:SPChanges.summary(patch)};
    currentChar.sheet.lastDecision="";
    queueSave(); renderAll();
    openModal("Sent to your Loremaster","<p>Your change is saved as a request. Your sheet stays as it is until the Loremaster approves it.</p>");
  }
  function changeIsWaiting(){
    if(!currentChar.sheet.pendingChange)return false;
    openModal("Waiting for Approval","<p>One change is already waiting for the Loremaster. It needs an answer, or you can withdraw it, before you make another.</p>");
    return true;
  }
  function updateApprovedChoice(kind,mutate){
    if(!canEdit)return;
    if(changeIsWaiting()){renderAll();return;}
    const before=JSON.parse(JSON.stringify(currentChar));
    mutate(currentChar.sheet);
    if(isLoremaster()){queueSave();renderAll();return;}
    const patch=SPChanges.diff(before,currentChar);
    currentChar=before;
    if(!SPChanges.isEmpty(patch))requestChange(patch,kind);
  }
  function renderApproval(){
    const box=document.getElementById("approvalBanner"), pending=currentChar.sheet.pendingChange, note=currentChar.sheet.lastDecision||"";
    box.hidden=!pending&&!note;
    if(pending){
      box.innerHTML='<div><strong>'+esc(pending.kind)+' waiting for the Loremaster</strong><small class="muted">'+pending.lines.map(esc).join(" · ")+'</small></div>'+
        (isLoremaster()?'<button type="button" class="primary" data-approval="approve">Approve</button><button type="button" class="danger" data-approval="decline">Decline</button>':
          canEdit?'<button type="button" data-approval="withdraw">Withdraw request</button>':'');
    }else if(note){
      box.innerHTML='<strong>'+esc(note)+'</strong>'+(canEdit?'<button type="button" data-approval="dismiss">Dismiss</button>':'');
    }
  }
  async function answerChange(action){
    if(action!=="dismiss"){
      // Work from the newest copy so play since the request is kept.
      const fresh=await freshCharacter();
      if(disposed)return;
      if(fresh){currentChar=fresh;ensureSheetDefaults(currentChar);}
    }
    const pending=currentChar.sheet.pendingChange;
    if(action==="approve"&&isLoremaster()&&pending){SPChanges.apply(currentChar,pending.patch);currentChar.sheet.lastDecision="The Loremaster approved your "+pending.kind.toLowerCase()+".";}
    else if(action==="decline"&&isLoremaster()&&pending)currentChar.sheet.lastDecision="The Loremaster declined your "+pending.kind.toLowerCase()+".";
    else if(action==="dismiss")currentChar.sheet.lastDecision="";
    else if(action!=="withdraw")return renderAll();
    if(action!=="dismiss")delete currentChar.sheet.pendingChange;
    queueSave(); renderAll();
  }

  let savedRequest=""; // the request already stored on the server, if any
  function queueSave(){
    if(disposed||!canEdit)return;
    const statusEl=document.getElementById("saveStatus");
    if(statusEl)statusEl.textContent="Saving…";
    clearTimeout(saveTimer);
    saveTimer=setTimeout(async function(){
      if(disposed)return;
      try{
        // Don't overwrite the Loremaster's answer with an old copy of the sheet.
        const waiting=(currentChar.sheet.pendingChange||{}).at;
        if(waiting&&waiting===savedRequest&&!isLoremaster()){
          const fresh=await freshCharacter();
          if(disposed)return;
          if(fresh&&!(fresh.sheet||{}).pendingChange){
            currentChar=fresh;renderAll();const el=document.getElementById("saveStatus");if(el)el.textContent="Updated";
            openModal("Your Loremaster Answered","<p>Your sheet has been refreshed. Please repeat the last thing you did.</p>");return;
          }
        }
        currentChar.sheet.ac=computeAc().ac;await STORE.saveCharacter(currentChar);if(disposed)return;savedRequest=waiting||"";const el=document.getElementById("saveStatus");if(el)el.textContent="Saved";if(mountOpts.onCharacterSaved)mountOpts.onCharacterSaved(currentChar);}
      catch(_){if(!disposed){const el=document.getElementById("saveStatus");if(el)el.textContent="Save error";}}
    },350);
  }

  function initiativeBonus(){
    const a=currentChar.sheet.abilities, cal=callingSlug(), sub=currentChar.sheet.subclass, lvl=Number(currentChar.level||1);
    let bonus=modOf(a.dex);
    if(cal==="messenger"&&lvl>=3){
      bonus+=Math.floor(profBonus()/2);
      if(sub==="herald")bonus+=modOf(a.cha);
    }
    if(cal==="warden"&&sub==="forayer"&&lvl>=3)bonus+=modOf(a.wis);
    return bonus;
  }
  function initiativeSpec(){return{kind:"d20",label:"Initiative",bonus:initiativeBonus(),roll:"check",ability:"dex",initiative:true};}

  // Things only the player knows about the scene. Each switch applies the matching rule.
  let nextBoost=null;
  function situationOn(id){return Boolean((currentChar.sheet.situations||{})[id]);}
  function setSituation(id,on){const s=currentChar.sheet;s.situations=Object.assign({},s.situations);s.situations[id]=on;}
  function availableSituations(){
    const list=[], add=function(show,id,label,help){if(show)list.push({id:id,label:label,help:help});};
    add(hasFeature("dragon-slayer"),"largeFoe","Attacking a Large or bigger foe","Advantage on attack rolls.");
    add(hasFeature("battle-fury"),"battleFury","Battle-Fury (reckless)","Advantage and half Proficiency Bonus damage on Strength melee attacks. Foes have Advantage against you.");
    add(situationOn("challenge"),"challenge","Attacking my Challenged foe","Advantage on melee attacks. Switch off when the Challenge ends.");
    add(situationOn("brightBlade"),"brightBlade","Bright Blade is burning","Adds Charisma (min +1) to melee attack rolls. Switch off after 1 minute.");
    add(hasFeature("quiet-footed")||hasFeature("sharp-eyed"),"halfMove","Moved half speed or less",(hasFeature("quiet-footed")?"Advantage on Sleight of Hand and Stealth.":"Advantage on Investigation and Perception."));
    add(hasFeature("favoured foe"),"favouredFoe","Dealing with a Favoured Foe","Adds Wisdom to damage and to saves against their special abilities. Advantage on Hunting, Perception and Intelligence checks about them. Switch off for other rolls.");
    add(hasFeature("warded land"),"wardedLand","In, or about, a Warded Land","Doubles proficiency on Intelligence and Wisdom skill checks.");
    add((currentChar.sheet.crafts||[]).some(function(c){return c.id==="speech-craft";}),"withElves","Speaking with Elves","Advantage on Charisma checks.");
    add(hasFeature("dwarf-friend"),"withDwarves","Speaking with Dwarves","Advantage on Persuasion.");
    return list;
  }
  function activeSituation(id){return situationOn(id)&&availableSituations().some(function(x){return x.id===id;});}
  function meleeAttackBonus(){return activeSituation("brightBlade")?Math.max(1,modOf(currentChar.sheet.abilities.cha)):0;}
  function meleeDamageBonus(usesStrength){return auraOfValour()+(usesStrength&&activeSituation("battleFury")?Math.floor(profBonus()/2):0);}
  function favouredDamageBonus(){return activeSituation("favouredFoe")?Math.max(0,modOf(currentChar.sheet.abilities.wis)):0;}
  function situationModifiers(spec,adv){
    const type=spec.roll, melee=type==="attack"&&!spec.ranged;
    if(type==="attack"&&activeSituation("largeFoe"))adv.push("Dragon-Slayer");
    if(melee&&spec.ability==="str"&&activeSituation("battleFury"))adv.push("Battle-Fury");
    if(melee&&activeSituation("challenge"))adv.push("Challenge");
    if(type!=="check")return;
    if(activeSituation("halfMove")){
      if(hasFeature("quiet-footed")&&(spec.skill==="sleightOfHand"||spec.skill==="stealth"))adv.push("Quiet-Footed");
      if(hasFeature("sharp-eyed")&&(spec.skill==="investigation"||spec.skill==="perception"))adv.push("Sharp-Eyed");
    }
    if(activeSituation("favouredFoe")&&(spec.skill==="hunting"||spec.skill==="perception"||spec.ability==="int"))adv.push("Favoured Foe");
    if(activeSituation("withElves")&&spec.ability==="cha")adv.push("Speech-Craft");
    if(activeSituation("withDwarves")&&spec.skill==="persuasion")adv.push("Dwarf-Friend");
  }
  function renderSituations(){
    const bar=document.getElementById("situationBar"), list=canEdit?availableSituations():[];
    bar.hidden=!list.length;
    bar.innerHTML=list.length?'<strong>What&#8217;s happening?</strong>'+list.map(function(x){return '<label title="'+esc(x.help)+'"><input type="checkbox" data-situation="'+x.id+'"'+(situationOn(x.id)?' checked':'')+'> '+esc(x.label)+'<small class="muted">'+esc(x.help)+'</small></label>';}).join(""):"";
  }

  // Automatic Advantage / Disadvantage sources. spec.roll is "check", "save" or "attack".
  function rollModifiers(spec){
    const adv=[], dis=[], type=spec.roll, ab=spec.ability;
    if(!type)return{adv:adv,dis:dis};
    let exh=Number(currentChar.sheet.exhaustion||0);
    if(hasFeature("tireless leader"))exh=Math.max(0,exh-1);
    if(exh>=(type==="check"?1:3))dis.push("Exhaustion");
    if(getShadowState().isAnguished)dis.push("Anguished");
    const enc=getEncumbranceState().level;
    if(enc===2&&["str","dex","con"].includes(ab))dis.push("Heavily Encumbered");
    if(enc===1&&type==="check"&&["athletics","acrobatics"].includes(spec.skill))dis.push("Encumbered");
    if(spec.skill==="stealth"&&currentChar.sheet.inventory.some(function(i){return i.equipped&&i.category==="Armor"&&/stealth/i.test(i.properties||"");}))dis.push("Armour");
    if(spec.heavy&&/hobbit/i.test(currentChar.culture||""))dis.push("Heavy weapon");
    if(hasFeature("war-hardened")&&(spec.initiative||(type!=="attack"&&ab==="str")))adv.push("War-Hardened");
    const virtueSaves={cha:["Stout-Hearted","Against the Unseen","Strength of Will"],con:["Endurance of the Ranger"],int:["Untameable Spirit"]};
    if(type==="save")(virtueSaves[ab]||[]).forEach(function(name){if(hasFeature(name))adv.push(name);});
    if((spec.skill==="riddle"||spec.skill==="insight")&&hasFeature("a dangerous gift"))adv.push("A Dangerous Gift");
    situationModifiers(spec,adv);
    return{adv:adv,dis:dis};
  }

  // mode "auto" applies the sheet's modifiers; "adv"/"dis" add to them; "normal" ignores them.
  function resolveRollMode(spec,mode){
    if(spec.forced)return{mode:spec.forced,note:" · Foresight reroll"};
    const mods=rollModifiers(spec), override=mode==="normal";
    if(!override&&spec.roll&&nextBoost&&(!nextBoost.ranged||(spec.roll==="attack"&&spec.ranged))){mods.adv.push(nextBoost.name);nextBoost=null;}
    const adv=!override&&(mode==="adv"||mods.adv.length>0), dis=!override&&(mode==="dis"||mods.dis.length>0);
    const notes=[];
    if(override){if(mods.adv.length||mods.dis.length)notes.push("Sheet modifiers ignored");}
    else{
      if(mods.adv.length)notes.push("Advantage: "+mods.adv.join(", "));
      if(mods.dis.length)notes.push("Disadvantage: "+mods.dis.join(", "));
      if(adv&&dis)notes.push("they cancel, roll one die");
    }
    return{mode:adv===dis?"normal":adv?"adv":"dis",note:notes.length?" · "+notes.join(" · "):""};
  }

  // Limited-use abilities that can be chosen once the d20 is on the table.
  function afterRollOptions(spec,eff,handlers){
    if(!canEdit||!spec.roll)return [];
    const s=currentChar.sheet, out=[], h=handlers||{};
    const offer=function(show,id,max,label,run){
      const left=max-Number(s.resourceUses[id]||0);
      if(show&&left>0)out.push({label:label+" ("+left+" left)",run:function(){
        if(Number(s.resourceUses[id]||0)>=max)return;
        s.resourceUses[id]=Number(s.resourceUses[id]||0)+1;run();queueSave();renderAll();
      }});
    };
    const magic=function(name){return function(){
      const total=20+Number(spec.bonus||0);
      if(h.magicalSuccess)h.magicalSuccess(name,total);
      else showRollToast(spec.label,total,name+": magical success. It succeeds whatever the difficulty.","MAGICAL SUCCESS");
    }; };
    const reroll=h.reroll||function(){executeRoll(Object.assign({},spec,{forced:eff}),"auto");};
    offer(h.allowReroll!==false&&hasFeature("foresight of their"),"foresight",Math.max(1,modOf(s.abilities.wis)),"Foresight: reroll",reroll);
    offer(/elves/i.test(currentChar.culture||"")&&spec.proficient&&!getShadowState().isMiserable,"elvenSkill",profBonus(),"Elven-skill: magical success",magic("Elven-skill"));
    offer(hasFeature("ways of the wild")&&spec.proficient&&spec.ability==="wis","waysWild",profBonus(),"Ways of the Wild: magical success",magic("Ways of the Wild"));
    return out;
  }

  function startAttackRoll(spec){
    const sharpShooter=callingSlug()==="champion"&&currentChar.sheet.subclass==="sharp-shooter"&&Number(currentChar.level||1)>=3;
    const match=String(spec.weapon&&spec.weapon.damage||"1d6").match(/d(\d+)/i), sides=match?Number(match[1]):6;
    if(canEdit&&sharpShooter&&spec.roll==="attack"&&spec.ranged&&!currentChar.sheet.combatState.mightyShotUsed){
      openModal("Mighty Shot — "+spec.weapon.name,"<p>Roll one "+sides+"-sided weapon damage die and subtract it from this attack roll. On a hit, the damage roll gains two weapon damage dice. Once per turn.</p>",[
        {label:"Normal Attack",onClick:function(){executeRoll(spec,"auto");}},
        {label:"Use Mighty Shot",primary:true,onClick:function(){
          if(currentChar.sheet.combatState.mightyShotUsed)return;
          const die=Math.floor(Math.random()*sides)+1, shot=Object.assign({},spec,{bonus:Number(spec.bonus||0)-die,mightyShot:true,mightyDieRoll:die,mightyDieSides:sides});
          currentChar.sheet.combatState.mightyShotUsed=true;queueSave();executeRoll(shot,"auto");
        }}
      ]);
      return;
    }
    executeRoll(spec,"auto");
  }

  function resolveAttackHit(spec,naturalCrit){
    const s=currentChar.sheet, state=s.combatState, forcedCrit=Boolean(state.trueShotReady&&spec.ranged);
    const critical=Boolean(naturalCrit||forcedCrit), foeHammer=s.hunterPrey==="foe-hammer"&&!state.hunterPreyUsed;
    if(forcedCrit){state.trueShotReady=false;queueSave();}
    const wc=weaponCraftChoiceFor(spec.weapon), craftAvailable=wc&&Number(s.resourceUses.craftSlots||0)<Number(s.craftSlots||(callingSlug()==="scholar"?(Number(currentChar.level||1)>=9?5:Number(currentChar.level||1)>=7?4:Number(currentChar.level||1)>=5?3:Number(currentChar.level||1)>=3?2:1):0));
    let html="<p>Confirm the attack hit, then choose any applicable damage options.</p>";
    if(forcedCrit)html+='<p><strong>True Shot:</strong> This ranged hit is a critical hit.</p>';
    if(spec.mightyShot)html+='<p><strong>Mighty Shot:</strong> Its two extra weapon dice are included.</p>';
    if(foeHammer)html+='<label><input id="hitFoeHammer" type="checkbox"> Foe-Hammer: target is below its hit point maximum (+1 weapon die, once per turn)</label><br>';
    if(craftAvailable)html+='<label><input id="hitWeaponCraft" type="checkbox"> Weapon-Craft: spend 1 Craft slot (+Proficiency Bonus weapon dice)</label>';
    const sneak=Boolean(spec.sneakEligible&&document.getElementById("sneakToggle")&&document.getElementById("sneakToggle").checked);
    html+='<p class="muted">Damage will '+(critical?"double its damage dice for the critical hit.":"use a normal hit.")+(sneak?" Sneak Attack is included.":"")+'</p>';
    openModal(spec.weapon.name+" Hit",html,[
      {label:"Cancel"},
      {label:critical?"Roll Critical Damage":"Roll Damage",primary:true,onClick:function(){
        const useFoe=Boolean(foeHammer&&document.getElementById("hitFoeHammer").checked);
        const useCraft=Boolean(craftAvailable&&document.getElementById("hitWeaponCraft").checked);
        if(useCraft&&!spendCraftSlot())return false;
        let extra=(spec.mightyShot?2:0)+(useFoe?1:0)+(useCraft?profBonus():0);
        if(useFoe)state.hunterPreyUsed=true;
        pendingCritWeapon=null;
        executeRoll({kind:"damage",label:spec.weapon.name+" Damage",weaponName:spec.weapon.name,dice:spec.weapon.damage||"1d6",bonus:Number(spec.weapon.dmgBonus||0),sneak:sneak,crit:critical,fell:spec.weapon.fell,gwf:spec.weapon.gwf,extraWeaponDice:extra},"normal");
        queueSave();renderAll();
      }}
    ]);
  }

  function executeRoll(spec,mode){
    const shad=getShadowState();
    if(spec.kind==="d20"){
      const resolved=resolveRollMode(spec,mode), eff=resolved.mode;
      const r1=Math.floor(Math.random()*20)+1, r2=Math.floor(Math.random()*20)+1;
      const kept=eff==="adv"?Math.max(r1,r2):eff==="dis"?Math.min(r1,r2):r1;
      const critMin=(spec.weapon&&spec.weapon.keen)?19:20;
      const misFail=shad.isMiserable&&kept<=2;
      const isCrit=Boolean(spec.weapon&&kept>=critMin)&&!misFail, isFumble=kept===1||misFail;
      const reliable=Boolean(spec.proficient)&&callingSlug()==="treasure-hunter"&&Number(currentChar.level||1)>=10&&kept<10;
      const total=(reliable?10:kept)+Number(spec.bonus||0);
      const diceVis=eff==="normal"?[{sides:20,value:r1,kept:true,crit:isCrit}]:[{sides:20,value:r1,kept:r1===kept,crit:isCrit&&r1===kept},{sides:20,value:r2,kept:r2===kept,crit:isCrit&&r2===kept}];
      if(spec.mightyDieRoll)diceVis.unshift({sides:spec.mightyDieSides,value:spec.mightyDieRoll,kept:true});
      if(window.SPDice)SPDice.rollVisual(diceVis);
      pendingCritWeapon=isCrit?spec.weapon:null;
      let detail=(eff==="normal"?"d20 ("+r1+")":(eff==="adv"?"Advantage ["+r1+", "+r2+"] → "+kept:"Disadvantage ["+r1+", "+r2+"] → "+kept))+" "+fmtMod(Number(spec.bonus||0));
      if(spec.mightyDieRoll)detail="Mighty Shot d"+spec.mightyDieSides+" ("+spec.mightyDieRoll+") subtracted · "+detail;
      detail+=resolved.note+(reliable?" · Reliable Talent: d20 counts as 10":"");
      const tag=isCrit?"CRITICAL HIT!":misFail?"Miserable (1–2 Fail)":isFumble?"Nat 1":"";
      const options=afterRollOptions(spec,eff);
      const hitHtml=spec.roll==="attack"&&spec.weapon&&!isFumble?'<button type="button" class="primary" id="resolveAttackHitBtn">Hit — Roll Damage</button> ':"";
      const hunterChoice=currentChar.sheet.hunterPrey, hunterAvailable=spec.roll==="attack"&&spec.weapon&&!spec.hunterPreyExtra&&!currentChar.sheet.combatState.hunterPreyUsed;
      const hunterLabel=hunterChoice==="goblin-cleaver"?"Goblin-Cleaver: Attack an Adjacent Foe":hunterChoice==="troll-killer"?"Troll-Killer: Attack a Large+ Foe":"";
      const hunterHtml=hunterAvailable&&hunterLabel?'<button type="button" id="hunterPreyAttackBtn">'+esc(hunterLabel)+'</button> ':"";
      const extraHtml=hitHtml+hunterHtml+
        options.map(function(o,i){return '<button type="button" id="afterRoll'+i+'">'+esc(o.label)+'</button> ';}).join("");
      showRollToast(spec.label,total,detail,tag,extraHtml);
      options.forEach(function(o,i){document.getElementById("afterRoll"+i).addEventListener("click",o.run);});
      const resolveHitBtn=document.getElementById("resolveAttackHitBtn");
      if(resolveHitBtn)resolveHitBtn.addEventListener("click",function(){resolveAttackHit(spec,isCrit);});
      const hunterBtn=document.getElementById("hunterPreyAttackBtn");
      if(hunterBtn)hunterBtn.addEventListener("click",function(){
        const state=currentChar.sheet.combatState, prey=currentChar.sheet.hunterPrey;
        if(state.hunterPreyUsed)return;
        state.hunterPreyUsed=true;queueSave();renderAll();
        const copy=Object.assign({},spec,{label:prey==="goblin-cleaver"?"Goblin-Cleaver Extra Attack":"Troll-Killer Extra Attack",hunterPreyExtra:true});
        showRollToast(copy.label,0,prey==="goblin-cleaver"?"Make this attack against a different creature within 5 ft of the original target and within range.":"Make this attack against the same Large or larger creature.");
        startAttackRoll(copy);
      });
    }else if(spec.kind==="damage"){
      const useCrit=Boolean(spec.crit||(spec.weaponName&&pendingCritWeapon&&pendingCritWeapon.name===spec.weaponName));
      const fellBonus=(useCrit&&(spec.fell||(pendingCritWeapon&&pendingCritWeapon.fell)))?2:0;
      if(useCrit)pendingCritWeapon=null;
      const m=String(spec.dice||"1d6").trim().match(/^(\d+)d(\d+)$/i);
      const baseCount=m?Math.min(12,Number(m[1])):1, extraCount=Math.max(0,Number(spec.extraWeaponDice||0));
      const count=(useCrit?(baseCount+extraCount)*2:baseCount+extraCount)+fellBonus, sides=m?Math.min(100,Number(m[2])):6;
      const rolls=[], vis=[]; let gwfUp=0;
      for(let i=0;i<count;i++){
        let v=Math.floor(Math.random()*sides)+1;
        if(spec.gwf&&v<=4){v=5;gwfUp++;}
        rolls.push(v);vis.push({sides:sides,value:v,kept:true,crit:useCrit});
      }
      let sneakSum=0, sneakRolls=[];
      const sdCount=computeSneakDice();
      if(spec.sneak&&sdCount>0){
        const sd=sdCount*(useCrit?2:1);
        for(let i=0;i<sd;i++){const sv=Math.floor(Math.random()*6)+1;sneakRolls.push(sv);sneakSum+=sv;vis.push({sides:6,value:sv,kept:true,crit:useCrit});}
      }
      if(window.SPDice)SPDice.rollVisual(vis);
      const total=rolls.reduce(function(a,b){return a+b;},0)+Number(spec.bonus||0)+sneakSum;
      const detail=count+"d"+sides+" ["+rolls.join("+")+"] "+fmtMod(Number(spec.bonus||0))+(extraCount?" (includes "+extraCount+" extra weapon dice before critical doubling)":"")+(fellBonus?" (incl. +2 Fell dice)":"")+(gwfUp?" ("+gwfUp+(gwfUp===1?" die":" dice")+" raised to 5 by Great Weapon Fighting)":"")+(spec.sneak&&sdCount?" + Sneak ["+sneakRolls.join("+")+"]":"");
      showRollToast(spec.label+(useCrit?" (Critical)":""),total,detail,useCrit?"CRITICAL DMG!":"","");
    }
  }

  function showRollToast(title,total,breakdown,tagText,extraHtml){
    if(disposed)return;
    document.getElementById("rollTitle").innerHTML=esc(currentChar.name+" · "+title)+(tagText?'<span class="crit-tag">'+esc(tagText)+'</span>':'');
    document.getElementById("rollTotal").textContent=String(total);
    document.getElementById("rollBreakdown").textContent=breakdown;
    document.getElementById("rollExtraAction").innerHTML=extraHtml||"";
    document.getElementById("rollToast").hidden=false;
    STORE.postTableEvent("roll",{character:currentChar.name,title:title,total:total,breakdown:breakdown}).catch(function(){});
  }

  function openModal(title,htmlContent,actions){
    document.getElementById("modalTitle").textContent=title;
    document.getElementById("modalBody").innerHTML=htmlContent;
    const actBox=document.getElementById("modalActions"); actBox.replaceChildren();
    (actions||[{label:"Close",primary:true}]).forEach(function(a){
      const btn=document.createElement("button"); btn.type="button";
      if(a.primary)btn.className="primary"; if(a.danger)btn.className="danger";
      btn.textContent=a.label;
      btn.addEventListener("click",function(){if(!a.onClick||a.onClick()!==false)closeModal();});
      actBox.appendChild(btn);
    });
    document.getElementById("sheetModal").hidden=false;
  }
  function closeModal(){document.getElementById("sheetModal").hidden=true;}

  function errandBonus(){return callingSlug()==="messenger"&&Number(currentChar.level||1)>=3?Math.floor(profBonus()/2):0;}
  function isProficient(key){return Boolean(currentChar.sheet.skills[key])||currentChar.sheet.expertise.includes(key);}
  function skillBonusOf(key){
    const a=currentChar.sheet.abilities, sk=(DATA.SKILLS||[]).find(function(x){return x[0]===key;});
    if(!sk)return modOf(a.wis);
    const isExp=currentChar.sheet.expertise.includes(key);
    const doubled=isExp||(isProficient(key)&&((activeSituation("wardedLand")&&(sk[1]==="int"||sk[1]==="wis"))||
      (key==="stealth"&&currentChar.sheet.subclass==="forayer"&&activeSituation("wardedLand"))||
      (key==="hunting"&&currentChar.sheet.subclass==="hunter"&&activeSituation("favouredFoe"))));
    let bonus=modOf(a[sk[1]])+(doubled?profBonus()*2:isProficient(key)?profBonus():errandBonus());
    if((key==="insight"||key==="perception")&&hasFeature("cunning eye"))bonus+=Math.max(0,modOf(a.int));
    if(key==="medicine")bonus=SPLeechCraft.withWiseLeechcraft(bonus,hasFeature("wise leechcraft"),modOf(a.wis));
    return bonus;
  }
  // Captain 6th level: Charisma modifier on melee weapon damage.
  function auraOfValour(){return callingSlug()==="captain"&&Number(currentChar.level||1)>=6?Math.max(0,modOf(currentChar.sheet.abilities.cha)):0;}

  function craftSlotMax(){
    const s=currentChar.sheet, cal=callingSlug(), lvl=Number(currentChar.level||1);
    return Number(s.craftSlots||(cal==="scholar"?(lvl>=9?5:lvl>=7?4:lvl>=5?3:lvl>=3?2:1):0));
  }
  function canSpendCraftSlot(){return Number(currentChar.sheet.resourceUses.craftSlots||0)<craftSlotMax();}
  function spendCraftSlot(){
    if(!canSpendCraftSlot()){showRollToast("No Craft Slots",0,"All craft slots are expended — take a Short or Long Rest to recover them.");return false;}
    currentChar.sheet.resourceUses.craftSlots=Number(currentChar.sheet.resourceUses.craftSlots||0)+1;
    return true;
  }

  function openLeechCraftModal(useKit){
    if(!canEdit)return;
    if(blockedBecauseDead())return;
    const s=currentChar.sheet, kit=useKit?SPLeechCraft.findHealerKit(s.inventory):null;
    if(!SPLeechCraft.canUseAction({allowed:canEdit,confirmed:true,craftSlotAvailable:canSpendCraftSlot(),useKit:useKit,kitAvailable:Boolean(kit)})){
      if(useKit&&!kit)showRollToast("Leech-Craft",0,"You need a Healer’s kit. Add one in your inventory.");
      else showRollToast("No Craft Slots",0,"All craft slots are expended — take a Short or Long Rest to recover them.");
      return;
    }
    const hp=Number(s.currentHp||0), max=maxHpNow();
    const body='<p>This action heals <strong>'+esc(currentChar.name)+'</strong> (the open sheet) only. If you tend another nearby creature, cancel and apply the recorded result manually with the Loremaster.</p>'+
      '<p>Current HP: <strong>'+hp+' / '+max+'</strong></p>'+
      (useKit?'<p>Spend 1 Craft slot and 1 Healer’s Kit use. The d20 is replaced by 10; Medicine modifiers still apply.</p>':'<p>Spend 1 Craft slot and make a DC 10 Intelligence (Medicine) check.</p>');
    openModal(useKit?"Leech-Craft — Healer’s Kit":"Leech-Craft",body,[
      {label:"Cancel"},
      {label:useKit?"Spend Slot & Use Kit":"Spend Slot & Roll Medicine",primary:true,onClick:function(){closeModal();performLeechCraft(useKit);return false;}}
    ]);
  }

  function performLeechCraft(useKit){
    const s=currentChar.sheet;
    if(!canEdit)return false;
    if(blockedBecauseDead())return false;
    const kit=useKit?SPLeechCraft.findHealerKit(s.inventory):null;
    if(!SPLeechCraft.canUseAction({allowed:canEdit,confirmed:true,craftSlotAvailable:canSpendCraftSlot(),useKit:useKit,kitAvailable:Boolean(kit)})){
      if(useKit&&!kit)showRollToast("Leech-Craft",0,"You need a Healer’s kit. Add one in your inventory.");
      else showRollToast("No Craft Slots",0,"All craft slots are expended — take a Short or Long Rest to recover them.");
      return false;
    }
    rollLeechAttempt(useKit,null);
    return true;
  }

  function rollLeechAttempt(useKit,forcedMode){
    const med=skillBonusOf("medicine"), miserable=getShadowState().isMiserable, proficient=isProficient("medicine");
    const reliableTalent=SPLeechCraft.canUseReliableTalent(callingSlug(),currentChar.level,proficient);
    if(useKit){
      const result=SPLeechCraft.resolveCheck({useKit:true,medicineModifier:med,miserable:miserable});
      showLeechResult(true,result,{med:med,proficient:proficient,eff:"normal",baseDetail:"Healer’s Kit: d20 replaced by 10 "+fmtMod(med)+" = "+result.total+" vs DC 10"});
      return;
    }
    const spec={roll:"check",ability:"int",skill:"medicine",proficient:proficient};
    if(forcedMode)spec.forced=forcedMode;
    const mode=resolveRollMode(spec,"auto");
    const r1=Math.floor(Math.random()*20)+1, r2=Math.floor(Math.random()*20)+1;
    const rolled=mode.mode==="adv"?Math.max(r1,r2):mode.mode==="dis"?Math.min(r1,r2):r1;
    const result=SPLeechCraft.resolveCheck({d20:rolled,medicineModifier:med,miserable:miserable,reliableTalent:reliableTalent});
    if(window.SPDice)SPDice.rollVisual([{sides:20,value:rolled,kept:true}]);
    let baseDetail=(mode.mode==="normal"?"d20 ("+rolled+")":"d20 ["+r1+", "+r2+"] → "+rolled)+" "+fmtMod(med)+" = "+result.total+" vs DC 10"+mode.note;
    if(result.reliableTalent)baseDetail+=" · Reliable Talent: d20 counts as 10";
    showLeechResult(false,result,{med:med,proficient:proficient,eff:mode.mode,baseDetail:baseDetail});
  }

  function showLeechResult(useKit,result,info){
    let settled=false;
    const targetNote=result.success
      ? "Pending healing: "+result.healing+" HP for "+currentChar.name+" (open sheet). To heal another nearby creature, apply the rolled healing manually with Loremaster approval."
      : (result.failedByMiserable?"Failed by Miserable (d20 1–2).":"Check failed.");
    const pendingDetail=info.baseDetail+" · "+targetNote+" · Not applied yet; resources will be spent when the result is applied.";
    const leechSpec={label:useKit?"Leech-Craft (Healer’s Kit)":"Leech-Craft (Medicine)",bonus:info.med,roll:"check",ability:"int",skill:"medicine",proficient:info.proficient};
    const options=afterRollOptions(leechSpec,info.eff,{
      allowReroll:!useKit,
      reroll:function(){if(settled)return;rollLeechAttempt(false,info.eff);},
      magicalSuccess:function(name){
        if(settled)return;
        settled=true;
        const magicalResult=SPLeechCraft.resolveCheck({d20:result.rolledD20,useKit:useKit,medicineModifier:info.med,miserable:getShadowState().isMiserable,magicalSuccess:true});
        finalizeLeechCraft(useKit,magicalResult,{med:info.med,proficient:info.proficient,eff:info.eff,baseDetail:name+" — magical success: d20 counts as 20 "+fmtMod(info.med)+" = "+magicalResult.total+" vs DC 10"},"MAGICAL SUCCESS");
      }
    });
    const extraHtml='<button type="button" class="primary" id="leechApplyBtn">Apply Result</button> '+
      options.map(function(o,i){return '<button type="button" id="leechAfter'+i+'">'+esc(o.label)+'</button> ';}).join("");
    showRollToast(useKit?"Leech-Craft (Healer’s Kit)":"Leech-Craft (Medicine)",result.success?result.healing+" HP":"Failed",pendingDetail,result.failedByMiserable?"MISERABLE":"",extraHtml);
    const applyBtn=document.getElementById("leechApplyBtn");
    if(applyBtn)applyBtn.addEventListener("click",function(){if(settled)return;settled=true;finalizeLeechCraft(useKit,result,info,result.failedByMiserable?"MISERABLE":"");});
    options.forEach(function(o,i){const b=document.getElementById("leechAfter"+i);if(b)b.addEventListener("click",o.run);});
  }

  function finalizeLeechCraft(useKit,result,info,tagText){
    const s=currentChar.sheet;
    if(!canEdit)return false;
    if(blockedBecauseDead())return false;
    const committed=SPLeechCraft.commitAction({sheet:s,allowed:canEdit,craftSlotAvailable:canSpendCraftSlot(),useKit:useKit,healing:result.healing,effectiveMax:maxHpNow()});
    if(!committed.ok){
      if(committed.reason==="no-healer-kit"||committed.reason==="no-healer-kit-use")showRollToast("Leech-Craft",0,"You need a Healer’s kit with a use left. Add one in your inventory.");
      else if(committed.reason==="no-craft-slot")showRollToast("No Craft Slots",0,"All craft slots are expended — take a Short or Long Rest to recover them.");
      else showRollToast("Leech-Craft",0,"This action could not be completed.");
      return false;
    }
    const consumed=committed.kit;
    const targetNote=result.success
      ? "Open sheet: restored "+committed.applied+" HP (rolled healing "+result.healing+" HP). To heal another nearby creature, apply "+result.healing+" HP manually with Loremaster approval."
      : (result.failedByMiserable?"Failed by Miserable (d20 1–2). No HP restored.":"Failed. No HP restored.");
    const detail=info.baseDetail+(consumed?" · "+(consumed.left>0?consumed.left+" kit uses left":"kit used up"):"")+" · "+targetNote;
    showRollToast(useKit?"Leech-Craft (Healer’s Kit)":"Leech-Craft (Medicine)",result.success?result.healing+" HP":"Failed",detail,tagText||"","");
    queueSave();renderAll();
    return true;
  }

  function renderDeathSaves(){
    const panel=document.getElementById("deathSavesPanel"); if(!panel||!currentChar)return;
    const hpBox=panel.closest(".hp-box");
    const hpControls=hpBox?hpBox.querySelector("#hpControls"):null;
    const hpNumbers=hpBox?hpBox.querySelector("#hpNumbers"):null;
    const s=currentChar.sheet, ds=s.deathSaves||(s.deathSaves={successes:0,failures:0,stable:false});
    const down=Number(s.currentHp||0)<=0;
    if(hpBox)hpBox.classList.toggle("down",down&&!ds.stable&&ds.successes<3);
    const critWrap=document.getElementById("critHitWrap");
    if(critWrap){critWrap.hidden=!down;if(!down)document.getElementById("critHitToggle").checked=false;}
    if(!down){
      if(ds.successes||ds.failures||ds.stable){ds.successes=0;ds.failures=0;ds.stable=false;queueSave();}
      panel.hidden=true; panel.innerHTML="";
      if(hpControls)hpControls.hidden=false; if(hpNumbers)hpNumbers.hidden=false;
      return;
    }
    const highDest=hasFeature("high destiny");
    if(ds.successes>=3&&!ds.stable){
      ds.stable=true;
      if(highDest)s.currentHp=Math.min(Number(s.maxHp||9),Number(s.currentHp||0)+1);
      queueSave();
    }
    if(ds.stable){
      if(Number(s.currentHp||0)>0){
        ds.successes=0; ds.failures=0; ds.stable=false;
        queueSave();
      }
      panel.hidden=true; panel.innerHTML="";
      if(hpControls)hpControls.hidden=false; if(hpNumbers)hpNumbers.hidden=false;
      return;
    }
    if(hpControls)hpControls.hidden=false; if(hpNumbers)hpNumbers.hidden=true;
    panel.hidden=false;
    let checksS=""; for(let i=0;i<3;i++)checksS+='<input type="checkbox" data-ds="successes" '+(i<ds.successes?'checked':'')+'>';
    let checksF=""; for(let i=0;i<3;i++)checksF+='<input type="checkbox" data-ds="failures" '+(i<ds.failures?'checked':'')+'>';
    panel.innerHTML='<div style="margin-top:8px"><div class="block-head"><strong>Death Saving Throws</strong>'+(highDest?' · High Destiny: rolled with Advantage':'')+'</div>'+
      '<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center;margin-top:6px">'+
      '<div><small class="muted">Successes</small><div class="use-checks">'+checksS+'</div></div>'+
      '<div><small class="muted">Failures</small><div class="use-checks">'+checksF+'</div></div>'+
      (ds.failures>=3?'<strong style="color:var(--danger)">Fallen</strong>':canEdit?'<button type="button" class="primary" id="rollDeathSaveBtn">Roll Death Save</button>'+
        '<button type="button" id="stabilizeBtn">Stabilise</button>'+
        (hasFeature("stone-hard")&&!Number(s.resourceUses.stoneHard||0)?'<button type="button" id="stoneHardDeathBtn">Stone-Hard: Drop to 1 HP</button>':''):'')+
      '</div><p class="muted" style="margin-top:6px">At 0 HP, roll a d20 at the start of each turn: 10+ is a success, below 10 a failure; a Nat 20 regains 1 HP, a Nat 1 counts as 2 failures. 3 successes = stable; 3 failures = dead.</p></div>';
    if(!canEdit)return;
    panel.querySelectorAll("[data-ds]").forEach(function(cb){cb.addEventListener("change",function(){ds[cb.dataset.ds]=cb.parentElement.querySelectorAll("input:checked").length;queueSave();renderAll();if(isDead())showFallen("Three Death Saving Throw failures.");});});
    const rollBtn=document.getElementById("rollDeathSaveBtn");
    if(rollBtn)rollBtn.addEventListener("click",function(){
      const resolved=resolveRollMode({roll:"save"},highDest?"adv":"auto"), eff=resolved.mode;
      const r1=Math.floor(Math.random()*20)+1, r2=Math.floor(Math.random()*20)+1, kept=eff==="adv"?Math.max(r1,r2):eff==="dis"?Math.min(r1,r2):r1;
      if(window.SPDice)SPDice.rollVisual(eff!=="normal"?[{sides:20,value:r1,kept:r1===kept},{sides:20,value:r2,kept:r2===kept}]:[{sides:20,value:r1,kept:true}]);
      const tag=kept===20?"NAT 20!":kept===1?"NAT 1 (2 Failures)":kept>=10?"Success":"Failure";
      showRollToast("Death Saving Throw",kept,(eff==="adv"?"Advantage ["+r1+", "+r2+"] → ":eff==="dis"?"Disadvantage ["+r1+", "+r2+"] → ":"d20 ("+r1+") ")+tag+resolved.note,tag);
      if(kept===20){s.currentHp=Math.min(Number(s.maxHp||9),1);ds.successes=3;ds.stable=true;}
      else if(kept===1)ds.failures=Math.min(3,ds.failures+2);
      else if(kept>=10)ds.successes=Math.min(3,ds.successes+1);
      else ds.failures=Math.min(3,ds.failures+1);
      queueSave(); renderAll();
      if(ds.failures>=3)showFallen("Three Death Saving Throw failures.");
    });
    const stabBtn=document.getElementById("stabilizeBtn");
    if(stabBtn)stabBtn.addEventListener("click",function(){
      ds.stable=true;
      if(highDest)s.currentHp=Math.min(Number(s.maxHp||9),Number(s.currentHp||0)+1);
      showRollToast("Stabilised",0,""+currentChar.name+" is stable at 0 HP."+(highDest?" High Destiny regains 1 HP.":""));
      queueSave(); renderAll();
    });
    const shBtn=document.getElementById("stoneHardDeathBtn");
    if(shBtn)shBtn.addEventListener("click",function(){
      s.currentHp=1; s.resourceUses.stoneHard=1; ds.successes=0; ds.failures=0; ds.stable=false;
      showRollToast("Stone-Hard",1,"Dropped to 1 HP instead of dying (1/Rest).");
      queueSave(); renderAll();
    });
  }

  function craftFullDesc(cr){
    const rec=(DATA.CRAFTS||[]).find(function(x){return x.id===cr.id;});
    return (rec&&rec.desc)||(RULES.CRAFTS_FULL&&RULES.CRAFTS_FULL[cr.id])||cr.desc||"";
  }

  /* GUIDED LEVEL-UP WIZARD WITH UNCLIPPED PREVIEWS */
  function openLevelUpWizard(){
    if(!canEdit||changeIsWaiting())return;
    const curLvl=Number(currentChar.level||1);
    if(curLvl>=10){openModal("Maximum Heroic Level (10)","<p>Callings in <em>The Lord of the Rings Roleplaying</em> cap at Level 10.</p>");return;}
    const nextLvl=curLvl+1, cal=callingSlug(), s=currentChar.sheet;
    const prog=(RULES.CALLING_LEVELS&&RULES.CALLING_LEVELS[cal]&&RULES.CALLING_LEVELS[cal][nextLvl])||{choices:[],features:[]};
    const sides=Number((s.hitDie.match(/d(\d+)/)||[0,8])[1]), con=modOf(s.abilities.con);
    const dwarfBonus=/dwarves/i.test(currentChar.culture||"")?1:0;
    const hardBonus=hasFeature("hardiness")?1:0;
    const slayerBonus=(cal==="champion"&&s.subclass==="slayer")?1:0;
    const autoBonus=dwarfBonus+hardBonus+slayerBonus;
    const avgGain=Math.max(1,Math.floor(sides/2)+1+con+autoBonus);
    const curPb=profBonus(), nextPb=Math.ceil(nextLvl/4)+1;

    const takenFeatNames=new Set((s.features||[]).map(function(f){return (f.title||"").toLowerCase();}));
    const cultKey=Object.keys(DATA.CULTURAL_VIRTUES||{}).find(function(k){return (currentChar.culture||"").toLowerCase().includes(k.slice(0,4));});
    const allVirtues=(DATA.COMMON_VIRTUES||[]).concat((cultKey&&DATA.CULTURAL_VIRTUES[cultKey])||[]);
    const availVirtues=allVirtues.filter(function(v){return !takenFeatNames.has(("virtue: "+v.name).toLowerCase());});
    const availCrafts=(DATA.CRAFTS||[]).filter(function(cr){return !(s.crafts||[]).some(function(owned){return owned.id===cr.id;});});

    let html='<div class="lvl-box"><strong>Advancing from Level '+curLvl+' → Level '+nextLvl+' ('+esc(currentChar.calling)+')</strong>'+
      (nextPb>curPb?'<div class="muted" style="margin-top:4px;color:var(--accent-ink)">Proficiency Bonus increases: '+fmtMod(curPb)+' → <strong>'+fmtMod(nextPb)+'</strong></div>':'<div class="muted" style="margin-top:4px">Proficiency Bonus remains '+fmtMod(nextPb)+'.</div>')+'</div>';

    html+='<div class="lvl-box"><strong>1. Hit Points Increase</strong>'+
      '<p class="muted" style="margin:4px 0">Roll '+esc(s.hitDie)+' '+fmtMod(con)+' CON'+(autoBonus?' + '+autoBonus+' (Dwarf/Hardiness/Slayer)':'')+' or take the fixed average (+'+avgGain+').</p>'+
      '<div style="display:flex;gap:8px;align-items:center"><button type="button" id="wizRollHpBtn">Roll '+esc(s.hitDie)+'</button>'+
      '<input id="wizHpGain" type="number" min="1" value="'+avgGain+'" style="width:90px"> Max HP gained</div></div>';

    if(prog.features&&prog.features.length){
      html+='<div class="lvl-box"><strong>2. Automatic Level '+nextLvl+' Features</strong>'+
        prog.features.map(function(f){return '<div style="margin-top:6px"><strong>'+esc(f.title)+':</strong> <span class="muted">'+esc(f.desc)+'</span></div>';}).join("")+'</div>';
    }

    const ch=prog.choices||[];
    if(ch.includes("subclass")&&RULES.SUBCLASSES[cal]){
      const scObj=RULES.SUBCLASSES[cal];
      html+='<div class="lvl-box"><strong>Choose '+esc(scObj.label)+'</strong>'+
        '<select id="wizSubclassSel">'+scObj.options.map(function(o){return '<option value="'+o.id+'">'+esc(o.name)+'</option>';}).join("")+'</select>'+
        '<div id="wizSubPreview" class="muted" style="margin-top:8px"></div></div>';
    }
    if(ch.includes("subclassFeature")&&RULES.SUBCLASSES[cal]&&s.subclass){
      const picked=RULES.SUBCLASSES[cal].options.find(function(o){return o.id===s.subclass;});
      if(picked&&picked.lvl7)html+='<div class="lvl-box"><strong>'+esc(picked.name)+' Feature (Level 7)</strong>'+picked.lvl7.map(function(f){return '<div class="muted" style="margin-top:4px"><strong>'+esc(f.title)+':</strong> '+esc(f.desc)+'</div>';}).join("")+'</div>';
      if(cal==="warden"&&s.subclass==="hunter"){
        html+='<div class="lvl-box"><strong>Defensive Tactics</strong><label>Choose your level 7 tactic<select id="wizDefensiveTactic"><option value="multiattack">Multiattack Defence</option><option value="stout">Stout Resistance</option><option value="swift">Swift to Fly</option></select></label>'+
          '<div id="wizStoutSaveWrap" style="margin-top:7px"><label>Stout Resistance saving throw<select id="wizStoutSave"><option value="">Choose a save</option>'+ABILITIES.map(function(a){return '<option value="'+a[0]+'"'+(s.stoutResistanceSave===a[0]?" selected":"")+'>'+a[1]+'</option>';}).join("")+'</select></label></div><small id="wizDefensiveChoiceError" class="muted" style="color:var(--danger)"></small></div>';
      }
    }
    if(ch.includes("fightingStyle")){
      html+='<div class="lvl-box"><strong>Choose Fighting Style</strong>'+
        '<select id="wizStyleSel">'+(RULES.FIGHTING_STYLES||[]).map(function(fs){return '<option value="'+fs.id+'">'+esc(fs.name)+'</option>';}).join("")+'</select>'+
        '<div id="wizStyleDesc" class="muted" style="margin-top:8px"></div></div>';
    }
    if(cal==="warden"&&[6,10].includes(nextLvl)){
      html+='<div class="lvl-box"><strong>Additional Favoured Foe</strong><select id="wizFoeSel"><option>Beasts</option><option>Evil Men</option><option>Giants</option><option>Monstrosities</option><option>Orcs</option><option>Undead</option></select></div>';
    }
    if(cal==="warden"&&[4,6,8,10].includes(nextLvl)){
      html+='<div class="lvl-box"><strong>Additional Warded Land</strong><input id="wizLandIn" placeholder="e.g. Cardolan, Eregion, Rhudaur, Rohan"></div>';
    }
    if(ch.includes("craftOrVirtue")){
      html+='<div class="lvl-box"><strong>Choose Virtue OR Craft (+1 Craft Slot)</strong>'+
        '<select id="wizCvMode"><option value="virtue">Take a Virtue</option><option value="craft">Learn a Craft (+1 Craft Slot)</option></select></div>';
    }
    if(ch.includes("virtue")||ch.includes("craftOrVirtue")){
      html+='<div class="lvl-box" id="wizVirtueBox"><strong>Select Virtue</strong>'+
        '<select id="wizVirtueSel">'+availVirtues.map(function(v){return '<option value="'+v.id+'">'+esc(v.name)+'</option>';}).join("")+'</select>'+
        '<div id="wizVirtueDesc" class="muted" style="margin-top:8px"></div>'+
        '<div class="manage-grid" style="margin-top:8px"><label>Ability +1<select id="wizVAbi1"></select></label><label id="wizVAbi2Wrap" hidden>2nd Ability +1<select id="wizVAbi2"></select></label></div>'+
        '<div id="wizVirtueExtra" style="margin-top:8px"></div></div>';
    }
    if((ch.includes("craft")||ch.includes("craftOrVirtue"))&&availCrafts.length){
      html+='<div class="lvl-box" id="wizCraftBox" '+(ch.includes("craftOrVirtue")?'hidden':'')+'><strong>Learn a Craft (+1 Craft Slot)</strong>'+
        '<select id="wizCraftSel">'+availCrafts.map(function(cr){return '<option value="'+cr.id+'">'+esc(cr.name)+'</option>';}).join("")+'</select>'+
        '<div id="wizCraftDesc" class="muted" style="margin-top:8px"></div><div id="wizWeaponCraftConfig"></div><small id="wizCraftChoiceError" class="muted" style="color:var(--danger)"></small></div>';
    }
    if(ch.includes("expertise2")){
      const profSkills=(DATA.SKILLS||[]).filter(function(sk){return s.skills[sk[0]]&&!s.expertise.includes(sk[0]);});
      html+='<div class="lvl-box"><strong>Choose 2 Expertise Skills</strong><div class="manage-grid">'+
        '<select id="wizExp1">'+profSkills.map(function(sk){return '<option value="'+sk[0]+'">'+sk[2]+'</option>';}).join("")+'</select>'+
        '<select id="wizExp2">'+profSkills.map(function(sk,i){return '<option value="'+sk[0]+'"'+(i===1?' selected':'')+'>'+sk[2]+'</option>';}).join("")+'</select></div></div>';
    }
    if(ch.includes("reward")){
      const gear=s.inventory.filter(function(i){return ["Weapon","Armor","Shield"].includes(i.category);});
      html+='<div class="lvl-box"><strong>Choose a Reward (War Gear Upgrade)</strong>'+
        '<p class="muted" style="margin:3px 0 6px">Pick a piece of war gear in your inventory to upgrade permanently.</p>'+
        '<div class="manage-grid"><label>Reward<select id="wizRewardSel">'+(RULES.REWARDS||[]).map(function(r){return '<option value="'+r.id+'">'+esc(r.name)+' ('+r.target+')</option>';}).join("")+'</select></label>'+
        '<label>Apply to Item<select id="wizRewardItemSel">'+(gear.length?gear.map(function(g){return '<option value="'+esc(g.id)+'">'+esc(g.name)+' ('+g.category+')</option>';}).join(""):'<option value="">No eligible item yet</option>')+'</select></label></div>'+
        '<div id="wizRewardDesc" class="muted" style="margin-top:8px"></div></div>';
    }

    openModal("Level Up — "+currentChar.name+" (Level "+nextLvl+")", html, [
      {label:"Cancel"},
      {label:isLoremaster()?"Confirm Level "+nextLvl:"Ask Loremaster for Level "+nextLvl, primary:true, onClick:function(){
        const chosenCraft=document.getElementById("wizCraftSel");
        if(chosenCraft&&chosenCraft.value==="weapon-craft"&&document.getElementById("wizWeaponCraftWeapon")&&!document.getElementById("wizWeaponCraftWeapon").value){
          document.getElementById("wizCraftChoiceError").textContent="Choose a weapon type for Weapon-Craft.";
          return false;
        }
        if(document.getElementById("wizDefensiveTactic")&&document.getElementById("wizDefensiveTactic").value==="stout"&&!document.getElementById("wizStoutSave").value){
          document.getElementById("wizDefensiveChoiceError").textContent="Choose the saving throw proficiency from Stout Resistance.";
          return false;
        }
        const before=JSON.parse(JSON.stringify(currentChar));
        const hpGain=Math.max(1,Number(document.getElementById("wizHpGain").value||1));
        currentChar.level=nextLvl;
        s.maxHp=Number(s.maxHp||9)+hpGain; s.currentHp=Number(s.currentHp||0)+hpGain;
        (prog.features||[]).forEach(function(f){s.features.push({title:f.title,kind:"calling",desc:f.desc});});

        const subSel=document.getElementById("wizSubclassSel");
        if(subSel){
          s.subclass=subSel.value;
          if(cal==="warden"&&s.subclass==="hunter")s.hunterPrey=document.getElementById("wizHunterPrey").value;
          const obj=RULES.SUBCLASSES[cal].options.find(function(o){return o.id===s.subclass;});
          if(obj&&obj.lvl3)obj.lvl3.forEach(function(f){s.features.push({title:obj.name+": "+f.title,kind:"calling",desc:f.desc});});
          if(cal==="champion"&&s.subclass==="slayer"){s.maxHp+=3;s.currentHp+=3;}
          // "Already proficient" means the proficiency bonus is doubled instead.
          const grant=function(key,source){if(isProficient(key)){if(!s.expertise.includes(key))s.expertise.push(key);}else s.skills[key]=true;s.proficiencySources["skill:"+key]=source;};
          const addProf=function(field,name){const have=String(s[field]||"");if(!have.toLowerCase().includes(name.toLowerCase()))s[field]=[have,name].filter(Boolean).join(", ");};
          if(s.subclass==="sharp-shooter")grant("perception","Sharp-Shooter (Lv 3)");
          if(s.subclass==="forayer")grant("stealth","Forayer Oath (Lv 3)");
          if(s.subclass==="hunter")grant("hunting","Hunter Oath (Lv 3)");
          if(s.subclass==="healing"){grant("medicine","Healing Tradition (Lv 3)");addProf("toolLangs","Herbalism kit");}
          if(s.subclass==="lore"){grant("oldLore","Lore Tradition (Lv 3)");addProf("toolLangs","Calligrapher’s supplies");}
          if(s.subclass==="herald"){addProf("armorProfs","Medium Armour");addProf("armorProfs","Shields");addProf("weaponProfs","Martial Weapons");}
          if(s.subclass==="counsellor"){
            const first=document.getElementById("wizCouns1").value, second=document.getElementById("wizCouns2").value;
            grant(first,"Counsellor (Lv 3)"); if(second!==first)grant(second,"Counsellor (Lv 3)");
          }
        }
        if(ch.includes("subclassFeature")&&RULES.SUBCLASSES[cal]&&s.subclass){
          const obj=RULES.SUBCLASSES[cal].options.find(function(o){return o.id===s.subclass;});
          if(obj&&obj.lvl7)obj.lvl7.forEach(function(f){s.features.push({title:obj.name+": "+f.title,kind:"calling",desc:f.desc});});
          if(cal==="warden"&&s.subclass==="hunter"){
            s.defensiveTactic=document.getElementById("wizDefensiveTactic").value;
            if(s.defensiveTactic==="stout")s.stoutResistanceSave=document.getElementById("wizStoutSave").value;
          }
        }
        const stSel=document.getElementById("wizStyleSel");
        if(stSel){
          s.fightingStyle=stSel.value;
          const fs=RULES.FIGHTING_STYLES.find(function(x){return x.id===s.fightingStyle;});
          if(fs)s.features.push({title:"Fighting Style: "+fs.name,kind:"calling",desc:fs.desc});
        }
        const foeSel=document.getElementById("wizFoeSel");
        if(foeSel)s.features.push({title:"Favoured Foe: "+foeSel.value,kind:"calling",desc:"Add WIS mod to damage & saves vs "+foeSel.value+"."});
        const landIn=document.getElementById("wizLandIn");
        if(landIn&&landIn.value.trim())s.features.push({title:"Warded Land: "+landIn.value.trim(),kind:"calling",desc:"Double prof on INT/WIS checks and Adv on Journey fatigue saves in "+landIn.value.trim()+"."});

        const cvMode=document.getElementById("wizCvMode")?document.getElementById("wizCvMode").value:(ch.includes("virtue")?"virtue":"craft");
        if((ch.includes("virtue")||ch.includes("craftOrVirtue"))&&cvMode==="virtue"){
          const vSel=document.getElementById("wizVirtueSel"), v=allVirtues.find(function(x){return x.id===vSel.value;});
          if(v){
            const a1=document.getElementById("wizVAbi1").value;
            if(a1)s.abilities[a1]=Math.min(20,Number(s.abilities[a1]||10)+1);
            if(v.prowess){const a2=document.getElementById("wizVAbi2").value;if(a2)s.abilities[a2]=Math.min(20,Number(s.abilities[a2]||10)+1);}
            if(v.hpPerLevel){s.maxHp+=nextLvl;s.currentHp+=nextLvl;}
            let extraNote="";
            if(v.id==="confidence"){
              const extraSave=document.getElementById("wizConfSaveSel");
              if(extraSave){s.savingThrows[extraSave.value]=true;s.proficiencySources["save:"+extraSave.value]="Virtue: Confidence";extraNote=" (Chosen save: "+extraSave.value.toUpperCase()+")";}
            }else if(v.id==="mastery"){
              const mType=document.getElementById("wizMastTypeSel")?document.getElementById("wizMastTypeSel").value:"skill";
              const mNew=document.getElementById("wizMastNewSel")?document.getElementById("wizMastNewSel").value:"";
              const mExp=document.getElementById("wizMastExpSel")?document.getElementById("wizMastExpSel").value:"";
              if(mType==="skill"&&mNew){s.skills[mNew]=true;s.proficiencySources["skill:"+mNew]="Virtue: Mastery";}
              else if(mType==="tool"&&mNew){s.toolLangs=[s.toolLangs,mNew].filter(Boolean).join(", ");s.proficiencySources[mNew]="Virtue: Mastery";}
              else if(mType==="weapon"&&mNew){s.weaponProfs=[s.weaponProfs,mNew].filter(Boolean).join(", ");s.proficiencySources[mNew]="Virtue: Mastery";}
              if(mExp.startsWith("skill:")){const sk=mExp.slice(6);if(!s.expertise.includes(sk))s.expertise.push(sk);}
              else if(mExp.startsWith("tool:")){extraNote=" (Tool Expertise: "+mExp.slice(5)+")";}
            }else if(v.id==="broken-spells"){
              const b1=document.getElementById("wizBroken1")?.value, b2=document.getElementById("wizBroken2")?.value, b3=document.getElementById("wizBroken3")?.value;
              const picked=[b1,b2,b3].filter(Boolean);
              if(picked.length)extraNote=" (Chosen: "+picked.join(", ")+")";
            }else if(v.id==="ways-of-the-wild"){
              const wPick=document.getElementById("wizWaysSel")?.value||"explore";
              const allThree=["explore","hunting","travel"].every(function(k){return Boolean(s.skills[k]);});
              if(allThree){
                if(!s.expertise.includes(wPick))s.expertise.push(wPick);
                extraNote=" (Expertise: "+wPick+")";
              }else{
                s.skills[wPick]=true; s.proficiencySources["skill:"+wPick]="Virtue: Ways of the Wild";
                extraNote=" (Proficiency: "+wPick+")";
              }
            }else if(v.id==="dwarf-friend"){
              s.skills.persuasion=true; if(!s.expertise.includes("persuasion"))s.expertise.push("persuasion");
              s.proficiencySources["skill:persuasion"]="Virtue: Dwarf-Friend";
            }else if(v.id==="art-of-disappearing"){
              s.skills.stealth=true; if(!s.expertise.includes("stealth"))s.expertise.push("stealth");
              s.proficiencySources["skill:stealth"]="Virtue: Art of Disappearing";
            }else if(v.id==="friendly-familiar"){
              s.skills.insight=true; if(!s.expertise.includes("insight"))s.expertise.push("insight");
              s.proficiencySources["skill:insight"]="Virtue: Friendly and Familiar";
            }else if(v.id==="news-from-bree"){
              if(s.skills.investigation){if(!s.expertise.includes("investigation"))s.expertise.push("investigation");}
              else s.skills.investigation=true;
              s.proficiencySources["skill:investigation"]="Virtue: Strange as News from Bree";
            }
            s.features.push({title:"Virtue: "+v.name,kind:"virtue",desc:v.desc+extraNote});
          }
        }else if((ch.includes("craft")||ch.includes("craftOrVirtue"))&&document.getElementById("wizCraftSel")){
          const crId=document.getElementById("wizCraftSel").value, cr=DATA.CRAFTS.find(function(x){return x.id===crId;});
          if(cr){
            s.craftSlots=Number(s.craftSlots||0)+1;
            const fullDesc=craftFullDesc(cr);
            s.crafts.push({id:cr.id,name:cr.name,desc:fullDesc});
            s.features.push({title:"Craft: "+cr.name,kind:"calling",desc:fullDesc});
            if(cr.id==="weapon-craft"){
              const weaponName=document.getElementById("wizWeaponCraftWeapon").value;
              const abilitySelect=document.getElementById("wizWeaponCraftAbility");
              s.weaponCraft={weaponName:weaponName,ability:abilitySelect?abilitySelect.value:"int"};
              const existing=String(s.weaponProfs||"").split(/[,·]+/).map(function(x){return x.trim();}).filter(function(x){return x&&!/^Weapon-Craft:/i.test(x);}).join(", ");
              s.weaponProfs=[existing,"Weapon-Craft: "+weaponName].filter(Boolean).join(", ");
            }
          }
        }
        if(ch.includes("expertise2")){
          const e1=document.getElementById("wizExp1").value, e2=document.getElementById("wizExp2").value;
          if(e1&&!s.expertise.includes(e1))s.expertise.push(e1);
          if(e2&&!s.expertise.includes(e2))s.expertise.push(e2);
        }
        if(ch.includes("reward")&&document.getElementById("wizRewardItemSel").value){
          const rw=RULES.REWARDS.find(function(x){return x.id===document.getElementById("wizRewardSel").value;});
          const itm=s.inventory.find(function(x){return x.id===document.getElementById("wizRewardItemSel").value;});
          if(rw&&itm){
            itm.reward=rw.id; itm.properties=[itm.properties,rw.name].filter(Boolean).join(", ");
            if(rw.id==="cunning-make")itm.load=Math.round((Number(itm.load||0)/2)*10)/10;
            s.features.push({title:"Reward ("+itm.name+"): "+rw.name,kind:"virtue",desc:rw.desc});
          }
        }
        if(cal==="scholar"&&[3,5,7,9].includes(nextLvl)){s.craftSlots=Math.max(Number(s.craftSlots||1),nextLvl===3?2:nextLvl===5?3:nextLvl===7?4:5);}
        if(!isLoremaster()){
          // Keep the sheet as it was and send only the differences for approval.
          const patch=SPChanges.diff(before,currentChar);
          currentChar.level=before.level;
          Object.keys(s).forEach(function(k){delete s[k];}); Object.assign(s,before.sheet);
          pendingReqTimer=setTimeout(function(){if(!disposed)requestChange(patch,"Level "+nextLvl);},0);
          return;
        }
        queueSave(); renderAll();
      }}
    ]);

    document.getElementById("wizRollHpBtn").addEventListener("click",function(){
      const r=Math.floor(Math.random()*sides)+1;
      if(window.SPDice)SPDice.rollVisual([{sides:sides,value:r,kept:true}]);
      document.getElementById("wizHpGain").value=String(Math.max(1,r+con+autoBonus));
    });
    const subSel=document.getElementById("wizSubclassSel");
    if(subSel){
      const updSub=function(){
        const o=RULES.SUBCLASSES[cal].options.find(function(x){return x.id===subSel.value;});
        let html=o&&o.lvl3?o.lvl3.map(function(f){return "• <strong>"+esc(f.title)+":</strong> "+esc(f.desc);}).join("<br>"):"";
        if(o&&o.id==="counsellor"){
          const picks=["deception","insight","intimidation","performance","persuasion","riddle"];
          const select=function(id,chosen){return '<select id="'+id+'">'+picks.map(function(k){const sk=(DATA.SKILLS||[]).find(function(x){return x[0]===k;});return '<option value="'+k+'"'+(k===chosen?' selected':'')+'>'+esc(sk?sk[2]:k)+'</option>';}).join("")+'</select>';};
          html+='<div class="manage-grid" style="margin-top:8px"><label>First skill'+select("wizCouns1","insight")+'</label><label>Second skill'+select("wizCouns2","persuasion")+'</label></div>';
        }
        if(cal==="warden"&&o&&o.id==="hunter"){
          html+='<label style="display:block;margin-top:8px">Hunter’s Prey<select id="wizHunterPrey"><option value="foe-hammer">Foe-Hammer</option><option value="goblin-cleaver">Goblin-Cleaver</option><option value="troll-killer">Troll-Killer</option></select></label>';
        }
        document.getElementById("wizSubPreview").innerHTML=html;
      };
      subSel.addEventListener("change",updSub); updSub();
    }
    const defTactic=document.getElementById("wizDefensiveTactic");
    if(defTactic){
      defTactic.value=s.defensiveTactic||"multiattack";
      const showStout=function(){document.getElementById("wizStoutSaveWrap").hidden=defTactic.value!=="stout";};
      defTactic.addEventListener("change",showStout);showStout();
    }
    const stSel=document.getElementById("wizStyleSel");
    if(stSel){
      const updStyle=function(){const fs=RULES.FIGHTING_STYLES.find(function(x){return x.id===stSel.value;});document.getElementById("wizStyleDesc").textContent=fs?fs.desc:"";};
      stSel.addEventListener("change",updStyle); updStyle();
    }
    const cvMode=document.getElementById("wizCvMode");
    if(cvMode){
      cvMode.addEventListener("change",function(){
        const isV=this.value==="virtue";
        if(document.getElementById("wizVirtueBox"))document.getElementById("wizVirtueBox").hidden=!isV;
        if(document.getElementById("wizCraftBox"))document.getElementById("wizCraftBox").hidden=isV;
      });
    }
    const vSel=document.getElementById("wizVirtueSel");
    if(vSel){
      const updV=function(){
        const v=allVirtues.find(function(x){return x.id===vSel.value;}); if(!v)return;
        document.getElementById("wizVirtueDesc").innerHTML=(v.quote?'<em>'+esc(v.quote)+'</em><br>':'')+(v.lore?esc(v.lore)+'<br>':'')+'<strong>Mechanics:</strong> '+esc(v.desc);
        const aList=(v.asi&&v.asi.length)?v.asi:["str","dex","con","int","wis","cha"];
        document.getElementById("wizVAbi1").innerHTML=aList.map(function(k){return '<option value="'+k+'">'+k.toUpperCase()+'</option>';}).join("");
        document.getElementById("wizVAbi2Wrap").hidden=!v.prowess;
        if(v.prowess)document.getElementById("wizVAbi2").innerHTML=["str","dex","con","int","wis","cha"].map(function(k){return '<option value="'+k+'">'+k.toUpperCase()+'</option>';}).join("");
        const ex=document.getElementById("wizVirtueExtra");
        if(v.id==="confidence"){
          ex.innerHTML='<label>Saving Throw Proficiency<select id="wizConfSaveSel"><option value="int">INT</option><option value="wis">WIS</option><option value="cha">CHA</option></select></label>';
        }else if(v.id==="mastery"){
          const profSk=(DATA.SKILLS||[]).filter(function(sk){return s.skills[sk[0]];}).map(function(sk){return{val:"skill:"+sk[0],label:"Skill: "+sk[2]};});
          const profTl=String(s.toolLangs||"").split(/[,·]+/).map(function(x){return x.trim();}).filter(function(x){return x && !/westron|dalish|khuzdul|sindarin/i.test(x);}).map(function(t){return{val:"tool:"+t,label:"Tool: "+t};});
          const expChoices=profSk.concat(profTl);
          ex.innerHTML='<div class="manage-grid"><label>New Proficiency Type<select id="wizMastTypeSel"><option value="skill">Skill</option><option value="tool">Tool</option><option value="weapon">Weapon</option></select></label>'+
            '<label>New Proficiency<select id="wizMastNewSel"></select></label>'+
            '<label style="grid-column:1 / -1">Expertise (Proficient Skill or Tool)<select id="wizMastExpSel">'+expChoices.map(function(o){return '<option value="'+esc(o.val)+'">'+esc(o.label)+'</option>';}).join("")+'</select></label></div>';
          const fillMastNew=function(){
            const mt=document.getElementById("wizMastTypeSel").value;
            const list=mt==="skill"?(DATA.SKILLS||[]).map(function(sk){return{v:sk[0],l:sk[2]};}):mt==="tool"?(DATA.ALL_TOOLS||[]).map(function(t){return{v:t,l:t};}):Object.keys(DATA.WEAPONS||{}).map(function(w){return{v:w,l:w};});
            document.getElementById("wizMastNewSel").innerHTML=list.map(function(o){return '<option value="'+esc(o.v)+'">'+esc(o.l)+'</option>';}).join("");
          };
          document.getElementById("wizMastTypeSel").addEventListener("change",fillMastNew);
          fillMastNew();
        }else if(v.id==="broken-spells"){
          const profOpts=(DATA.SKILLS||[]).filter(function(sk){return s.skills[sk[0]];}).map(function(sk){return sk[2];})
            .concat(String(s.toolLangs||"").split(/[,·]+/).map(function(x){return x.trim();}).filter(function(x){return x && !/westron|dalish|khuzdul|sindarin/i.test(x);}));
          const optHtml=profOpts.map(function(p){return '<option>'+esc(p)+'</option>';}).join("");
          ex.innerHTML='<div class="manage-grid"><label>Magical Success Pick 1<select id="wizBroken1">'+optHtml+'</select></label><label>Pick 2<select id="wizBroken2">'+optHtml+'</select></label><label>Pick 3<select id="wizBroken3">'+optHtml+'</select></label></div>';
        }else if(v.id==="ways-of-the-wild"){
          const allThree=["explore","hunting","travel"].every(function(k){return Boolean(s.skills[k]);});
          ex.innerHTML='<label>'+(allThree?'All 3 proficient — choose Expertise':'Choose Proficiency (Explore, Hunting, or Travel)')+'<select id="wizWaysSel"><option value="explore">Explore</option><option value="hunting">Hunting</option><option value="travel">Travel</option></select></label>';
        }else ex.innerHTML="";
      };
      vSel.addEventListener("change",updV); updV();
    }
    const crSel=document.getElementById("wizCraftSel");
    if(crSel){
      const updCraft=function(){
        const cr=(DATA.CRAFTS||[]).find(function(x){return x.id===crSel.value;});
        document.getElementById("wizCraftDesc").textContent=cr?craftFullDesc(cr):"";
        const config=document.getElementById("wizWeaponCraftConfig");
        if(!config)return;
        if(!cr||cr.id!=="weapon-craft"){config.innerHTML="";return;}
        const weaponNames=Array.from(new Set(Object.keys(DATA.WEAPONS||{}).map(function(k){return DATA.WEAPONS[k].name;})
          .concat(currentChar.sheet.inventory.filter(function(i){return i.category==="Weapon";}).map(function(i){return i.name;})))).sort();
        config.innerHTML='<div class="manage-grid" style="margin-top:7px"><label>Weapon-Craft weapon<select id="wizWeaponCraftWeapon"><option value="">Choose a weapon type</option>'+weaponNames.map(function(name){return '<option value="'+esc(name)+'">'+esc(name)+'</option>';}).join("")+'</select></label><div id="wizWeaponCraftAbilityBox"></div></div>';
        const weaponSel=document.getElementById("wizWeaponCraftWeapon");
        const abilityBox=document.getElementById("wizWeaponCraftAbilityBox");
        const updateCraftAbility=function(){
          const picked=weaponInfoByName(weaponSel.value);
          abilityBox.innerHTML=weaponAllowsCraftAbility(picked)?'<label>Finesse / ranged ability<select id="wizWeaponCraftAbility">'+ABILITIES.filter(function(a){return ["int","wis","cha"].includes(a[0]);}).map(function(a){return '<option value="'+a[0]+'">'+a[1]+'</option>';}).join("")+'</select></label>':'';
        };
        weaponSel.addEventListener("change",updateCraftAbility);updateCraftAbility();
      };
      crSel.addEventListener("change",updCraft); updCraft();
    }
    const rSel=document.getElementById("wizRewardSel");
    if(rSel){const updR=function(){const rw=RULES.REWARDS.find(function(x){return x.id===rSel.value;});document.getElementById("wizRewardDesc").textContent=rw?rw.desc:"";};rSel.addEventListener("change",updR);updR();}
  }

  function renderCraftsAndAbilities(){
    const box=document.getElementById("craftsTabBody"), s=currentChar.sheet, cal=callingSlug(), lvl=Number(currentChar.level||1), pb=profBonus();
    const shad=getShadowState();
    const craftSlots=Number(s.craftSlots||(cal==="scholar"?(lvl>=9?5:lvl>=7?4:lvl>=5?3:lvl>=3?2:1):0));
    const usedSlots=Number(s.resourceUses.craftSlots||0);
    let html="";
    const isSharpShooter=cal==="champion"&&s.subclass==="sharp-shooter"&&lvl>=3;
    const isHunter=cal==="warden"&&s.subclass==="hunter"&&lvl>=3;
    const hasUncanny=(cal==="messenger"||cal==="treasure-hunter")&&lvl>=5;
    const combat=s.combatState;
    if(isSharpShooter||isHunter||hasUncanny){
      html+='<div class="block-head"><strong>Combat Turn</strong><span class="muted">Reset per-turn abilities at the start of your turn.</span></div>'+
        '<div class="resource-row"><span class="muted">Mighty Shot '+(combat.mightyShotUsed?"used":"ready")+' · Hunter’s Prey '+(combat.hunterPreyUsed?"used":"ready")+' · Uncanny Dodge '+(combat.uncannyDodgeUsed?"reaction spent":"reaction ready")+'</span>'+
        (canEdit?'<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" data-combat-action="start-turn">Start My Turn</button><button type="button" data-combat-action="end-turn">End My Turn</button></div>':'')+'</div>';
    }
    if(isHunter){
      html+='<div class="resource-row"><div><strong>Hunter’s Prey</strong><small class="muted" style="display:block">Choose the option granted by your Hunter subclass. Once-per-turn uses reset when you start your turn.</small></div>'+
        '<select data-combat-setting="hunterPrey" aria-label="Hunter’s Prey choice"><option value="">Choose Hunter’s Prey</option>'+
        '<option value="foe-hammer"'+(s.hunterPrey==="foe-hammer"?" selected":"")+'>Foe-Hammer</option><option value="goblin-cleaver"'+(s.hunterPrey==="goblin-cleaver"?" selected":"")+'>Goblin-Cleaver</option><option value="troll-killer"'+(s.hunterPrey==="troll-killer"?" selected":"")+'>Troll-Killer</option></select></div>';
      if(lvl>=7){
        html+='<div class="resource-row"><div><strong>Defensive Tactics</strong><small class="muted" style="display:block">Choose the level 7 Hunter tactic.</small></div>'+
          '<select data-combat-setting="defensiveTactic" aria-label="Defensive Tactics choice"><option value="">Choose a tactic</option>'+
          '<option value="multiattack"'+(s.defensiveTactic==="multiattack"?" selected":"")+'>Multiattack Defence</option><option value="stout"'+(s.defensiveTactic==="stout"?" selected":"")+'>Stout Resistance</option><option value="swift"'+(s.defensiveTactic==="swift"?" selected":"")+'>Swift to Fly</option></select></div>';
        if(s.defensiveTactic==="stout"){
          html+='<div class="resource-row"><label>Stout Resistance saving throw proficiency<select data-combat-setting="stoutResistanceSave"><option value="">Choose a save</option>'+ABILITIES.map(function(a){return '<option value="'+a[0]+'"'+(s.stoutResistanceSave===a[0]?" selected":"")+'>'+a[1]+'</option>';}).join("")+'</select></label></div>';
        }else if(s.defensiveTactic==="multiattack"){
          html+='<div class="resource-row"><div><strong>Multiattack Defence</strong><small class="muted" style="display:block">After a creature hits or misses you, add its name. Your AC gains +'+pb+' against each listed attacker’s later attacks until that attacker’s turn ends.</small></div>'+
            '<div style="display:flex;gap:6px;flex-wrap:wrap"><input data-combat-setting="multiattackAttacker" id="multiattackAttacker" value="'+esc((combat.multiattackAttackers||[]).join(", ")||combat.multiattackAttacker)+'" placeholder="Attacker name(s), comma-separated"><button type="button" data-combat-action="multiattack">Add Attacker</button>'+(combat.multiattackActive?'<button type="button" data-combat-action="end-attacker-turn">Clear Ended Attacker(s)</button>':'')+'</div></div>';
        }else if(s.defensiveTactic==="swift"){
          html+='<div class="resource-row"><div><strong>Swift to Fly</strong><small class="muted" style="display:block">Take Disengage as a bonus action on your turn.</small></div><button type="button" data-combat-action="swift"'+(combat.swiftToFlyUsed?" disabled":"")+'>'+(combat.swiftToFlyUsed?"Used this turn":"Use Bonus Action Disengage")+'</button></div>';
        }
      }
    }
    if(isSharpShooter&&lvl>=7){
      html+='<div class="resource-row"><div><strong>True Shot</strong><small class="muted" style="display:block">Forgo one ranged attack in your Attack action. Your next ranged hit this turn is a critical hit.</small></div>'+
        '<button type="button" data-combat-action="true-shot"'+(combat.trueShotUsed||combat.trueShotReady?" disabled":"")+'>'+(combat.trueShotReady?"True Shot Ready":"Forgo Attack: True Shot")+'</button></div>';
    }
    if(hasUncanny){
      html+='<div class="resource-row"><div><strong>Uncanny Dodge</strong><small class="muted" style="display:block">When a visible attacker hits you, use your reaction to halve that attack’s damage. Mark it on the HP controls.</small></div></div>';
    }
    if(hasFeature("durin")){
      html+='<div class="resource-row"><div><strong>Durin’s Way</strong><small class="muted" style="display:block">When you have half or three-quarters cover, toggle the extra +1 AC and Dexterity saves here. Unseen attackers do not gain advantage against you.</small></div>'+
        '<label><input type="checkbox" data-combat-setting="durinsCover"'+(combat.durinsCover?" checked":"")+'> Half / three-quarters cover</label></div>';
    }

    const activeCards=[];
    if(cal==="captain"){
      const thp=lvl+modOf(s.abilities.cha);
      activeCards.push({id:"leadership",title:"Leadership (1/Rest)",max:1,desc:"Action: grant up to "+(pb*2)+" allies within 30 ft "+Math.max(1,thp)+" Temporary HP.",btnLabel:"Grant Temp HP (+"+Math.max(1,thp)+")",onRun:function(){
        s.tempHp=Math.max(Number(s.tempHp||0),Math.max(1,thp)); s.resourceUses.leadership=1; queueSave(); renderAll();
      }});
    }
    if(cal==="champion"){
      const con=modOf(s.abilities.con);
      activeCards.push({id:"surge",title:"Surge of Vigour (1/Rest)",max:1,desc:"Bonus action: Attack/Dash/Disengage/Dodge OR regain 1d8 + "+lvl+" + "+con+" HP.",btnLabel:"Roll Heal",onRun:function(){
        if(Number(s.currentHp||0)<=0){showRollToast("Surge of Vigour",0,"You cannot take a bonus action at 0 HP.");return;}
        const r=Math.floor(Math.random()*8)+1, heal=Math.max(1,r+lvl+con);
        if(window.SPDice)SPDice.rollVisual([{sides:8,value:r,kept:true}]);
        s.currentHp=Math.min(maxHpNow(),Number(s.currentHp||0)+heal); s.resourceUses.surge=1;
        showRollToast("Surge of Vigour",heal,"1d8 ("+r+") + "+lvl+" + "+con+" CON"); queueSave(); renderAll();
      }});
    }
    if(cal==="scholar"){
      const die=lvl>=10?10:lvl>=5?8:6, wiseUses=hasFeature("wise leechcraft")?Math.max(1,modOf(s.abilities.wis)):0, uses=Math.max(1,modOf(s.abilities.int))+wiseUses;
      activeCards.push({id:"rhymes",title:"Rhymes of Lore (d"+die+")",max:uses,desc:"Bonus action: grant a creature within 30 ft a d"+die+" Lore die, used within 1 minute on a check, attack or save. Returns on a "+(lvl>=5?"Short or Long":"Long")+" Rest."+(wiseUses?" "+wiseUses+" of these uses are for Medicine only, at the die\u2019s maximum.":""),btnLabel:"Roll Lore Die (d"+die+")",onRun:function(){
        const r=Math.floor(Math.random()*die)+1;
        if(window.SPDice)SPDice.rollVisual([{sides:die,value:r,kept:true}]);
        s.resourceUses.rhymes=Math.min(uses,Number(s.resourceUses.rhymes||0)+1);
        showRollToast("Rhymes of Lore",r,"1d"+die+" Lore Die"); queueSave(); renderAll();
      }});
    }
    if(/elves/i.test(currentChar.culture||"")){
      activeCards.push({id:"elvenSkill",title:"Elven-skill (Magical Success)",max:pb,desc:shad.isMiserable?"Disabled while Miserable!":"Turn a proficient ability check into a magical success ("+pb+"/Long Rest)."});
    }
    if(hasFeature("foresight")){
      const fMax=Math.max(1,modOf(s.abilities.wis));
      activeCards.push({id:"foresight",title:"Foresight of their Kindred",max:fMax,desc:"Spend 1 point after a check, attack, save, or Journey Event d20 to reroll ("+fMax+"/Long Rest)."});
    }
    if(hasFeature("royalty revealed")){
      const rHp=Math.max(1,modOf(s.abilities.str),modOf(s.abilities.cha));
      activeCards.push({id:"royalty",title:"Royalty Revealed (1/Rest)",max:1,desc:"Bonus action: up to "+(pb*2)+" allies within 30 ft gain Adv on attacks & Intimidation, immunity to frightened, and "+rHp+" Temp HP until end of next turn.",btnLabel:"Grant Temp HP (+"+rHp+")",onRun:function(){
        s.tempHp=Math.max(Number(s.tempHp||0),rHp); s.resourceUses.royalty=1; queueSave(); renderAll();
      }});
    }
    if(hasFeature("challenge")){
      activeCards.push({id:"challenge",title:"Chieftain: Challenge (1/Rest)",max:1,desc:"Bonus action: mark a foe within 10 ft for 1 min — gain Advantage on melee attacks vs it; it makes a Wisdom (Insight) check DC "+(8+pb+Math.max(0,modOf(s.abilities.cha)))+" or has Disadvantage attacking others.",btnLabel:"Use Challenge",onRun:function(){s.resourceUses.challenge=1;setSituation("challenge",true);queueSave();renderAll();}});
    }
    if(hasFeature("bright blade")){
      activeCards.push({id:"brightBlade",title:"Thane: Bright Blade (1/Rest)",max:1,desc:"Bonus action: imbue a melee weapon for 1 min — add "+fmtMod(Math.max(1,modOf(s.abilities.cha)))+" to its attack rolls (min +1), and hitting grants the next ally's attack Advantage.",btnLabel:"Light the Blade",onRun:function(){s.resourceUses.brightBlade=1;setSituation("brightBlade",true);queueSave();renderAll();}});
    }
    if(hasFeature("rumour of the earth")){
      activeCards.push({id:"rumour",title:"Warden: Rumour of the Earth (1/Rest)",max:1,desc:"Action: sense your Favoured Foes within "+Math.max(1,modOf(s.abilities.wis))+" miles (doubled in Warded Lands).",btnLabel:"Mark Used",onRun:function(){s.resourceUses.rumour=1;queueSave();renderAll();}});
    }
    if(hasFeature("ways of the wild")){
      activeCards.push({id:"waysWild",title:"Ways of the Wild (Magical Success)",max:pb,desc:"Obtain a magical success on a proficient Wisdom skill check ("+pb+"/Long Rest)."});
    }
    if(hasFeature("language of birds")){
      activeCards.push({id:"birds",title:"The Language of Birds (Outdoors)",max:pb,desc:"Outdoors, gain Advantage on a check, attack roll, or saving throw ("+pb+"/Long Rest)."});
    }
    if(hasFeature("baruk khaz")){
      activeCards.push({id:"baruk",title:"Baruk Khazâd! (1/Rest)",max:1,desc:"Bonus action: hostiles within 30 ft make CHA (Intimidation) DC "+(8+pb+Math.max(modOf(s.abilities.str),modOf(s.abilities.cha)))+" or are frightened until end of your next turn."});
    }
    if(hasFeature("broken spells")){
      activeCards.push({id:"brokenSpells",title:"Broken Spells (Magical Success)",max:pb,desc:"Obtain a magical success with one of your three chosen skills or tools ("+pb+"/Long Rest)."});
    }
    if(hasFeature("dark for dark business")){
      activeCards.push({id:"darkBusiness",title:"Dark for Dark Business",max:pb,desc:"In dim light, darkness, or underground, gain Advantage on a check, attack, or save ("+pb+"/Long Rest)."});
    }
    if(hasFeature("stone-hard")){
      activeCards.push({id:"stoneHard",title:"Stone-Hard (1/Rest)",max:1,desc:"When reduced to 0 HP (not killed outright), drop to 1 HP instead."});
    }
    if(hasFeature("elbereth gilthoniel")){
      activeCards.push({id:"elbereth",title:"Elbereth Gilthoniel!",max:pb,desc:shad.isMiserable?"Disabled while Miserable!":"Gain Advantage on a check, attack, or save ("+pb+"/Long Rest)."});
    }
    if(hasFeature("elvish spirit")){
      activeCards.push({id:"elvishSpirit",title:"Elvish Spirit (1/Long Rest)",max:1,desc:"Meditate 4+ hours to reduce Exhaustion by 1 and regain all HP (unless Long Rest in last 24h or 0 HP)."});
    }
    if(hasFeature("defiance")){
      const sides=Number((s.hitDie.match(/d(\d+)/)||[0,8])[1]), con=modOf(s.abilities.con);
      activeCards.push({id:"defiance",title:"Defiance (Bonus Action)",max:0,desc:"Bonus action: spend 1 Hit Die ("+s.hitDie+fmtMod(con)+") to heal yourself.",btnLabel:"Spend Hit Die",onRun:function(){
        if(blockedBecauseDead())return;
        if(Number(s.currentHp||0)<=0){showRollToast("Defiance",0,"You cannot take a bonus action at 0 HP.");return;}
        if(!hitDiceLeft()){showRollToast("Defiance",0,"No Hit Dice left. A Long Rest restores some.");return;}
        spendHitDice(1);
        const r=hasFeature("tough as old tree")?sides:(Math.floor(Math.random()*sides)+1), heal=Math.max(1,r+con);
        if(window.SPDice)SPDice.rollVisual([{sides:sides,value:r,kept:true}]);
        s.currentHp=Math.min(maxHpNow(),Number(s.currentHp||0)+heal);
        showRollToast("Defiance (Hit Die Heal)",heal,"1d"+sides+" ("+r+") "+fmtMod(con)+" CON"); queueSave(); renderAll();
      }});
    }
    if(hasFeature("cure for weariness"))activeCards.push({id:"weariness",title:"A Cure for Weariness",max:Math.max(1,modOf(s.abilities.wis)),desc:"During a Short Rest, reduce a creature\u2019s Exhaustion by 1. Returns on a Long Rest."});
    if(hasFeature("words of command"))activeCards.push({id:"command",title:"Words of Command",max:Math.max(1,modOf(s.abilities.int)),desc:"A Lore die added to a non-Medicine skill check gives a magical success. Returns on a Long Rest."});
    // "Use on next roll" abilities.
    const arm=function(card,name,ranged,blocked){
      card.btnLabel=nextBoost&&nextBoost.name===name?"Ready for next roll":"Use on next roll";
      card.onRun=function(){
        if(blocked){showRollToast(name,0,blocked);return;}
        if(nextBoost){showRollToast(name,0,nextBoost.name+" is already waiting for your next roll.");return;}
        nextBoost={name:name,ranged:ranged};
        if(card.max)s.resourceUses[card.id]=Number(s.resourceUses[card.id]||0)+1;
        showRollToast(name,0,"Advantage on your next "+(ranged?"ranged attack":"roll")+"."); queueSave(); renderAll();
      };
    };
    activeCards.forEach(function(card){
      if(card.id==="elbereth")arm(card,"Elbereth Gilthoniel",false,shad.isMiserable?"You cannot call on Elbereth while Miserable.":"");
      if(card.id==="birds")arm(card,"Language of Birds",false,"");
      if(card.id==="darkBusiness")arm(card,"Dark for Dark Business",false,"");
    });
    [["deadlyArchery","deadly archery","Deadly Archery","Bonus action, only if you have not moved. Your speed is 0 for the rest of the turn."],
     ["sureMark","sure at the mark","Sure at the Mark","Bonus action, only if you have taken no reaction. No reactions until your next turn."]].forEach(function(a){
      if(!hasFeature(a[1]))return;
      const card={id:a[0],title:a[2],max:0,desc:a[3]}; arm(card,a[2],true,""); activeCards.push(card);
    });
    if(/pipe/i.test(s.toolLangs||"")){
      const pMax=hasFeature("art of smoking")?pb:1;
      activeCards.push({id:"pipeInsp",title:"Smoke Pipe for Inspiration",max:pMax,desc:"Spend 1 use of pipe-weed & 1 hour smoking to gain Heroic Inspiration ("+pMax+"/Long Rest).",btnLabel:"Smoke Pipe",onRun:function(){
        s.inspiration=true; s.resourceUses.pipeInsp=Math.min(pMax,Number(s.resourceUses.pipeInsp||0)+1);
        queueSave(); renderAll();
      }});
    }

    html+='<div class="block-head"><strong>Active Calling &amp; Cultural Abilities</strong></div>';
    if(!activeCards.length)html+='<p class="muted">No limited-use Calling or Cultural abilities yet. Level up to unlock more.</p>';
    activeCards.forEach(function(card){
      const curUsed=Number(s.resourceUses[card.id]||0);
      let useControl="";
      if(card.max===1){
        const isSpent=curUsed>=1;
        useControl='<button type="button" class="use-pill '+(isSpent?'is-spent':'is-available')+'" data-res-toggle="'+card.id+'" title="Click to toggle manually if needed">'+(isSpent?'Used · restores on Rest':'1 / 1 left')+'</button>';
      }else if(card.max>1){
        let checks=""; for(let i=0;i<card.max;i++)checks+='<input type="checkbox" data-res-id="'+card.id+'" '+(i<curUsed?'checked':'')+'>';
        useControl='<div class="use-checks">'+checks+'</div>';
      }
      html+='<div class="resource-row"><div><strong>'+esc(card.title)+'</strong><small class="muted" style="display:block">'+esc(card.desc)+'</small></div>'+
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">'+useControl+
        (card.btnLabel?'<button type="button" class="primary" data-run-res="'+card.id+'">'+esc(card.btnLabel)+'</button>':'')+'</div></div>';
    });

    html+='<div class="block-head"><strong>Shared Fellowship Pool</strong><button type="button" class="subtle-link" data-inspect="fellowshipPool">How it works ⓘ</button></div>';
    html+='<div class="resource-row" id="fellowshipPoolRow"><div><small class="muted" style="display:block">Shared by the whole Company (max 1 point per hero, +1 at landmarks via the Loremaster). Spend 1 to roll an extra d20 after a check, attack, or save and choose which d20 is used; spend 1 to hold onto Hope: treat a despair result as a success instead.</small></div>'+
      '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><strong style="font-size:18px" id="fellowshipPoolVal">…</strong>'+
      (canEdit?'<button type="button" id="poolSpendBtn" class="primary">Spend 1</button><button type="button" id="poolGainBtn">+1 (Landmark)</button>'+(isLoremaster()?'<button type="button" id="poolSyncBtn" hidden>Sync to Company</button>':''):'')+'</div></div>';

    html+='<div class="block-head"><strong>Companion &amp; Fellowship Phase Abilities</strong></div>';
    if(hasFeature("bree-pony")){
      const pb2=profBonus(), lvl2=Number(currentChar.level||1), hdCount=Math.max(2,lvl2);
      html+='<div class="resource-row"><div><strong>Bree-Pony Companion</strong><small class="muted" style="display:block">Uses your Proficiency Bonus ('+fmtMod(pb2)+') added to its ability scores, AC, checks, and saves; Hit Dice: '+hdCount+'d8. Acts on your initiative at your direction (or acts alone if you are absent or incapacitated); makes no opportunity attacks; only Dash/Disengage/Dodge unless you spend your action. Replaceable at Yule if it dies.</small></div>'+
        (canEdit?'<button type="button" class="primary" id="ponyActBtn">Pony Action (Dash/Disengage/Dodge)</button>':'')+'</div>';
    }
    if(hasFeature("heir of arnor")){
      html+='<div class="resource-row"><div><strong>Heir of Arnor — Heirloom Crafting</strong><small class="muted" style="display:block">With the Loremaster during a Fellowship Phase, use the Wondrous Item rules to create a Wondrous Item or a Famous Weapon with one enchanted Reward (a Famous Weapon may instead take up to two non-enchanted Rewards). Log the result as a custom item in Manage Equipment.</small></div></div>';
    }
    if(!hasFeature("bree-pony")&&!hasFeature("heir of arnor"))html+='<p class="muted">None yet — the Bree-Pony virtue and Heir of Arnor appear here once taken.</p>';

    html+='<div class="action-block"><div class="block-head"><strong>Crafts &amp; Craft Slots ('+Math.max(0,craftSlots-usedSlots)+' / '+craftSlots+' available)</strong></div>';
    if(craftSlots>0){
      let slotChecks=""; for(let i=0;i<craftSlots;i++)slotChecks+='<input type="checkbox" data-res-id="craftSlots" '+(i<usedSlots?'checked':'')+'>';
      html+='<div class="resource-row"><span><strong>Craft Slots Expended</strong> (reset on Short/Long Rest)</span><div class="use-checks">'+slotChecks+'</div></div>';
    }
    if(!s.crafts.length){
      html+='<p class="muted">No Crafts learned yet. Scholars start with Crafts at Level 1; other Callings can take Crafts at Levels 2, 6, or 10.</p>';
    }else{
      const weaponNames=Array.from(new Set(Object.keys(DATA.WEAPONS||{}).map(function(k){return DATA.WEAPONS[k].name;})
        .concat(s.inventory.filter(function(i){return i.category==="Weapon";}).map(function(i){return i.name;})))).sort();
      s.crafts.forEach(function(cr){
        let btns="",craftConfig="";
        if(cr.id==="leech-craft"){
          const hasKit=Boolean(SPLeechCraft.findHealerKit(s.inventory));
          btns='<button type="button" class="primary" data-craft-roll="leech-craft">Spend Slot &amp; Heal</button><button type="button" data-craft-kit="1"'+(hasKit?'':' disabled title="Add a Healer’s Kit to your inventory first"')+'>Healer&#8217;s Kit (=10)</button>';
        }
        else if(CRAFT_ROLLS[cr.id])btns='<button type="button" class="primary" data-craft-roll="'+cr.id+'">Spend Slot &amp; '+esc(CRAFT_ROLLS[cr.id].btn)+'</button>'+(cr.id==="speech-craft"?'<button type="button" class="primary" data-craft-roll="speech-persuade">Spend Slot &amp; Roll Persuasion</button>':"");
        else if(cr.id==="hand-craft")btns='<button type="button" data-craft-spend="hand-craft">Spend Slot (Fellowship Phase)</button>';
        else if(cr.id==="weapon-craft"){
          const craftLocked=Boolean(s.weaponCraft.weaponName);
          const craftedWeapon=weaponInfoByName(s.weaponCraft.weaponName);
          craftConfig='<div class="manage-grid" style="margin-top:7px"><label>Weapon-Craft weapon<select data-combat-setting="weaponCraftWeapon"'+(craftLocked?" disabled":"")+'><option value="">Choose a weapon type</option>'+weaponNames.map(function(name){return '<option value="'+esc(name)+'"'+(s.weaponCraft.weaponName===name?" selected":"")+'>'+esc(name)+'</option>';}).join("")+'</select></label>'+
            (craftLocked&&weaponAllowsCraftAbility(craftedWeapon)?'<label>Finesse / ranged ability<select data-combat-setting="weaponCraftAbility">'+ABILITIES.filter(function(a){return ["int","wis","cha"].includes(a[0]);}).map(function(a){return '<option value="'+a[0]+'"'+(s.weaponCraft.ability===a[0]?" selected":"")+'>'+a[1]+'</option>';}).join("")+'</select></label>':'')+'</div>'+
            '<small class="muted" style="display:block;margin-top:5px">Weapon-Craft grants proficiency in the chosen type. On a hit with a finesse or ranged weapon, use the selected ability for both attack and damage. The hit action offers the extra damage dice and Craft Slot.</small>';
        }
        html+='<div class="resource-row"><div><strong>'+esc(cr.name)+'</strong><small class="muted" style="display:block">'+esc(craftFullDesc(cr))+'</small></div>'+
          (btns?'<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">'+btns+'</div>':'')+(craftConfig||"")+'</div>';
      });
    }
    html+='</div>';
    box.innerHTML=html;

    box.querySelectorAll("[data-res-id]").forEach(function(cb){cb.addEventListener("change",function(){s.resourceUses[cb.dataset.resId]=cb.parentElement.querySelectorAll("input:checked").length;queueSave();});});
    box.querySelectorAll("[data-combat-setting]").forEach(function(input){input.addEventListener("change",function(){
      const key=input.dataset.combatSetting, value=input.type==="checkbox"?input.checked:input.value;
      if(["hunterPrey","defensiveTactic","stoutResistanceSave","weaponCraftWeapon","weaponCraftAbility"].includes(key)){
        updateApprovedChoice("Character combat choice",function(sheet){
          if(key==="hunterPrey")sheet.hunterPrey=value;
          else if(key==="defensiveTactic")sheet.defensiveTactic=value;
          else if(key==="stoutResistanceSave")sheet.stoutResistanceSave=value;
          else if(key==="weaponCraftAbility")sheet.weaponCraft.ability=value;
          else{
            const old=String(sheet.weaponProfs||"").split(/[,·]+/).map(function(x){return x.trim();}).filter(function(x){return x&&!/^Weapon-Craft:/i.test(x);}).join(", ");
            sheet.weaponCraft.weaponName=value;
            const extra=value?"Weapon-Craft: "+value:"";
            sheet.weaponProfs=[old,extra].filter(Boolean).join(", ");
          }
        });
        return;
      }
      else if(key==="multiattackAttacker"){s.combatState.multiattackAttacker=value;queueSave();return;}
      else if(key==="durinsCover")s.combatState.durinsCover=value;
      queueSave();renderAll();
    });});
    box.querySelectorAll("[data-combat-action]").forEach(function(btn){btn.addEventListener("click",function(){
      const state=s.combatState, action=btn.dataset.combatAction;
      if(action==="start-turn"){
        state.mightyShotUsed=false;state.trueShotReady=false;state.trueShotUsed=false;state.hunterPreyUsed=false;state.uncannyDodgeUsed=false;state.swiftToFlyUsed=false;state.multiattackAttacker="";state.multiattackAttackers=[];state.multiattackActive=false;
        const dodge=document.getElementById("uncannyDodgeToggle");if(dodge)dodge.checked=false;
        showRollToast("Turn Started",0,"Per-turn abilities and your reaction are ready.");
      }else if(action==="end-turn"){
        state.trueShotReady=false;
        showRollToast("Turn Ended",0,"True Shot no longer applies. Multiattack Defence remains against the named attacker until its turn ends.");
      }else if(action==="true-shot"){
        if(state.trueShotUsed)return;
        state.trueShotReady=true;state.trueShotUsed=true;
        showRollToast("True Shot Ready",0,"You forgo one ranged attack in your Attack action. Your next ranged hit this turn is a critical hit.");
      }else if(action==="multiattack"){
        const entered=String(document.getElementById("multiattackAttacker").value||"").split(",").map(function(x){return x.trim();}).filter(Boolean);
        if(!entered.length){showRollToast("Multiattack Defence",0,"Enter the name of an attacker that hit or missed you.");return;}
        const attackers=state.multiattackAttackers||[];
        entered.forEach(function(name){if(!attackers.some(function(old){return old.toLowerCase()===name.toLowerCase();}))attackers.push(name);});
        state.multiattackAttackers=attackers;state.multiattackAttacker=attackers.join(", ");state.multiattackActive=true;
        showRollToast("Multiattack Defence",profBonus(),"Your AC gains "+profBonus()+" against the listed attackers’ later attacks until each attacker’s turn ends.");
      }else if(action==="end-attacker-turn"){
        const ended=String(document.getElementById("multiattackAttacker").value||"").split(",").map(function(x){return x.trim().toLowerCase();}).filter(Boolean);
        if(!ended.length){showRollToast("Multiattack Defence",0,"Enter the name of the attacker whose turn ended.");return;}
        state.multiattackAttackers=(state.multiattackAttackers||[]).filter(function(name){return !ended.includes(name.toLowerCase());});
        state.multiattackAttacker=state.multiattackAttackers.join(", ");state.multiattackActive=state.multiattackAttackers.length>0;
        showRollToast("Multiattack Defence",state.multiattackActive?profBonus():0,state.multiattackActive?"Cleared the ended attacker; the AC bonus remains against: "+state.multiattackAttacker+".":"All tracked attacker turns ended; the AC bonus is cleared.");
      }else if(action==="swift"){
        if(state.swiftToFlyUsed)return;
        state.swiftToFlyUsed=true;
        showRollToast("Swift to Fly",0,"You use your bonus action to Disengage.");
      }
      queueSave();renderAll();
    });});
    box.querySelectorAll("[data-res-toggle]").forEach(function(btn){btn.addEventListener("click",function(){if(!canEdit)return;const id=btn.dataset.resToggle;s.resourceUses[id]=Number(s.resourceUses[id]||0)>=1?0:1;queueSave();renderAll();});});
    box.querySelectorAll("[data-run-res]").forEach(function(btn){btn.addEventListener("click",function(){const card=activeCards.find(function(c){return c.id===btn.dataset.runRes;});if(!card||!card.onRun||!canEdit)return;
      if(card.max&&Number(s.resourceUses[card.id]||0)>=card.max){showRollToast(card.title,0,"No uses left. Rest to get them back.");return;}
      card.onRun();});});
    const ponyBtn=document.getElementById("ponyActBtn");
    if(ponyBtn)ponyBtn.addEventListener("click",function(){
      executeRoll({kind:"d20",label:"Bree-Pony Initiative (acts on your turn)",bonus:pb2Safe()},"normal");
    });

    function pb2Safe(){return profBonus();}

    if(canEdit){
      let currentPoolVal=0;
      let activeHeroCount=0;
      STORE.getCampaignState().then(function(st){
        if(disposed)return;
        currentPoolVal=Number(st&&st.fellowshipPool||0);
        const poolEl=document.getElementById("fellowshipPoolVal");
        if(poolEl)poolEl.textContent=String(currentPoolVal);
      }).catch(function(){
        if(disposed)return;
        const poolEl=document.getElementById("fellowshipPoolVal");
        if(poolEl)poolEl.textContent="?";
      });
      const poolSync=document.getElementById("poolSyncBtn");
      if(poolSync&&isLoremaster()){
        STORE.listCharacters().then(function(list){
          if(disposed)return;
          const active=(list||[]).filter(function(c){return c&&c.is_active_company;}).length;
          activeHeroCount=active>0?active:(list||[]).length;
          if(activeHeroCount>0){
            poolSync.textContent="Sync to Company ("+activeHeroCount+")";
            poolSync.hidden=false;
          }
        }).catch(function(){});
        poolSync.addEventListener("click",function(){
          if(activeHeroCount<=0)return;
          const delta=activeHeroCount-currentPoolVal;
          STORE.updateFellowshipPool(delta,"Synced Fellowship Pool to "+activeHeroCount+" active heroes").then(function(st){
            if(disposed)return;
            const nextVal=Number(st&&st.fellowshipPool!=null?st.fellowshipPool:activeHeroCount);
            currentPoolVal=nextVal;
            const poolEl=document.getElementById("fellowshipPoolVal");
            if(poolEl)poolEl.textContent=String(nextVal);
            showRollToast("Fellowship Pool",nextVal,"Synced to "+activeHeroCount+" Company "+(activeHeroCount===1?"hero":"heroes")+".");
          }).catch(function(err){if(!disposed)showRollToast("Fellowship Pool","—",err.message);});
        });
      }
      const poolSpend=document.getElementById("poolSpendBtn");
      if(poolSpend)poolSpend.addEventListener("click",function(){
        if(currentPoolVal<=0){showRollToast("Fellowship Pool",0,"Pool is empty — ask the Loremaster to sync or grant +1 at a landmark.");return;}
        STORE.updateFellowshipPool(-1,currentChar.name+" spent a Fellowship point").then(function(st){
          if(disposed)return;
          const nextVal=Number(st&&st.fellowshipPool!=null?st.fellowshipPool:Math.max(0,currentPoolVal-1));
          currentPoolVal=nextVal;
          const poolEl=document.getElementById("fellowshipPoolVal");
          if(poolEl)poolEl.textContent=String(nextVal);
          showRollToast("Fellowship Point spent",nextVal,"Roll an extra d20 or hold onto Hope ("+nextVal+" remaining).");
        }).catch(function(err){if(!disposed)showRollToast("Fellowship Pool","—",err.message);});
      });
      const poolGain=document.getElementById("poolGainBtn");
      if(poolGain)poolGain.addEventListener("click",function(){
        STORE.updateFellowshipPool(1,currentChar.name+" added a Fellowship point").then(function(st){
          if(disposed)return;
          const nextVal=Number(st&&st.fellowshipPool!=null?st.fellowshipPool:currentPoolVal+1);
          currentPoolVal=nextVal;
          const poolEl=document.getElementById("fellowshipPoolVal");
          if(poolEl)poolEl.textContent=String(nextVal);
          showRollToast("Fellowship Pool",nextVal,"+1 added at landmark ("+nextVal+" in pool).");
        }).catch(function(err){if(!disposed)showRollToast("Fellowship Pool","—",err.message);});
      });
    }

    box.querySelectorAll("[data-craft-roll]").forEach(function(btn){
      btn.addEventListener("click",function(){
        if(btn.dataset.craftRoll==="leech-craft"){openLeechCraftModal(false);return;}
        const conf=CRAFT_ROLLS[btn.dataset.craftRoll]; if(!conf)return;
        if(!spendCraftSlot())return;
        executeRoll({kind:"d20",label:conf.btn+" (Craft)",bonus:skillBonusOf(conf.skill),roll:"check",skill:conf.skill,proficient:isProficient(conf.skill),ability:((DATA.SKILLS||[]).find(function(x){return x[0]===conf.skill;})||[])[1]},"auto");
        queueSave(); renderAll();
      });
    });
    box.querySelectorAll("[data-craft-spend]").forEach(function(btn){
      btn.addEventListener("click",function(){
        if(!spendCraftSlot())return;
        showRollToast("Hand-Craft",0,"Craft slot spent — apply a Reward or Blessing die during the Fellowship Phase.");
        queueSave(); renderAll();
      });
    });
    box.querySelectorAll("[data-craft-wpn]").forEach(function(btn){
      btn.addEventListener("click",function(){
        const w=s.inventory.find(function(i){return i.id===btn.dataset.craftWpn;}); if(!w)return;
        if(!spendCraftSlot())return;
        const m2=String(w.damage||"1d6").match(/d(\d+)/), sides2=m2?Number(m2[1]):6;
        const rolls2=[],vis2=[];
        for(let i=0;i<pb;i++){const v=Math.floor(Math.random()*sides2)+1;rolls2.push(v);vis2.push({sides:sides2,value:v,kept:true});}
        if(window.SPDice)SPDice.rollVisual(vis2);
        showRollToast("Weapon-Craft Extra Damage ("+w.name+")",rolls2.reduce(function(a,b){return a+b;},0),pb+"d"+sides2+" ["+rolls2.join("+")+"]");
        queueSave(); renderAll();
      });
    });
    box.querySelectorAll("[data-craft-kit]").forEach(function(btn){
      btn.addEventListener("click",function(){openLeechCraftModal(true);});
    });
  }

  function renderManageDrawerBody(){
    const box=document.getElementById("manageBody"), s=currentChar.sheet;
    document.getElementById("manageBackBtn").hidden=manageTab==="home";
    const row=function(action,label,help){return '<button type="button" class="menu-row" data-manage="'+action+'"><span>'+label+'</span><small class="muted">'+help+'</small></button>';};
    if(manageTab==="home"){
      const portrait=currentChar.portrait_url&&/^(https?:\/\/|data:image\/)/i.test(currentChar.portrait_url)?'<img src="'+esc(currentChar.portrait_url)+'" alt="" style="'+portraitStyleAttr(s.portraitCrop)+'">':esc((currentChar.name||"?").charAt(0).toUpperCase());
      box.innerHTML='<div class="menu-hero"><button type="button" class="menu-portrait" data-manage="portrait" title="Change portrait">'+portrait+'</button>'+
          '<div class="serif" style="font-size:22px">'+esc(currentChar.name)+' <button type="button" class="subtle-link" data-manage="settings" aria-label="Edit name">&#9998;</button></div>'+
          '<div class="muted">'+esc([currentChar.culture,currentChar.subculture].filter(Boolean).join(" · "))+'<br>Level '+Number(currentChar.level||1)+'</div></div>'+
        '<div class="menu-calling"><span class="menu-level">'+Number(currentChar.level||1)+'</span><div><strong>'+esc(currentChar.calling)+'</strong><div class="muted">'+esc(s.subclass?s.subclass.replace(/(^|-)(\w)/g,function(m,a,b){return (a?" ":"")+b.toUpperCase();}):currentChar.background||"")+'</div></div></div>'+
        '<button type="button" class="menu-wide" data-manage="appearance">Change Sheet Appearance</button>'+
        '<div class="menu-title">My Character</div>'+
        row("character","Manage Character &amp; Levels","Level up or change your choices")+
        row("settings","Character Settings","Name, portrait and Active Company")+
        '<div class="menu-title">Play</div>'+
        row("short","Short Rest",hitDiceLeft()+" of "+hitDiceTotal()+" Hit Dice left")+
        row("long","Long Rest","Only somewhere safe and sheltered")+
        row("gear","Add Equipment","Buy or add gear")+
        (isLoremaster()?'<div class="menu-title">Loremaster</div>'+row("override","Manual Changes","Level, HP, scores and proficiencies"):"");
    }else if(manageTab==="character"){
      const waiting=Boolean(s.pendingChange);
      box.innerHTML='<p class="muted">'+(isLoremaster()?"Your changes apply straight away.":"Level-ups and changes to choices go to your Loremaster for approval.")+(waiting?" <strong>One request is waiting now.</strong>":"")+'</p>'+
        (Number(currentChar.level||1)<10?row("level","Level Up","Go to level "+(Number(currentChar.level||1)+1)):'<p class="muted">Level 10 is the highest level.</p>')+
        (s.draftSnapshot?row("choices","Change My Choices","The same steps you used to create this hero"):'<p class="muted">This hero was not built in the character creator, so ask your Loremaster to change its choices.</p>');
    }else if(manageTab==="settings"){
      box.innerHTML='<div class="manage-grid"><label style="grid-column:1 / -1">Name<input data-m="name" value="'+esc(currentChar.name)+'"></label></div>'+
        '<button type="button" class="menu-wide" data-manage="portrait">Change Portrait</button>'+
        '<label style="display:block;margin-top:12px"><input type="checkbox" data-company'+(currentChar.is_active_company?" checked":"")+'> Active Company (joins the table roster)</label>';
    }else if(manageTab==="appearance"){
      const bgs=[["mirkwood-night","Mirkwood Night"],["fangorn-moss","Fangorn Moss"],["shire-hearth","Shire Hearth"],["bag-end-hearth","Bag End Hearth"],["rivendell-dusk","Rivendell Dusk"],["lothlorien-silverwood","Lothlórien Silverwood"],["moria-slate","Mines of Moria"],["pelargir-sea","Pelargir Sea"],["edoras-meadow","Edoras Meadow"],["citadel-marble","Citadel Marble"],["erebor-basalt","Erebor Basalt"],["mount-doom","Mount Doom Ember"]];
      const outs=[["lorien-gold","Lórien Gold"],["mithril-silver","Mithril Silver"],["elven-emerald","Elven Emerald"],["rohan-copper","Rohan Copper"],["numenorean-azure","Númenórean Azure"],["gondor-crimson","Gondor Crimson"],["shire-sage","Shire Sage"],["evenstar-lavender","Evenstar Lavender"],["sunlit-amber","Sunlit Amber"],["belfalas-teal","Belfalas Teal"],["mallorn-bronze","Mallorn Bronze"],["arnor-rosegold","Arnor Rose-Gold"],["ithilien-moss","Ithilien Moss"],["starlight-ivory","Starlight Ivory"]];
      box.innerHTML='<div class="manage-grid">'+
        '<label>Background<select data-s="bgTheme">'+bgs.map(function(b){return '<option value="'+b[0]+'"'+(s.bgTheme===b[0]?" selected":"")+'>'+b[1]+'</option>';}).join("")+'</select></label>'+
        '<label>Outline Color<select data-s="outlineTheme">'+outs.map(function(o){return '<option value="'+o[0]+'"'+(s.outlineTheme===o[0]?" selected":"")+'>'+o[1]+'</option>';}).join("")+'</select></label>'+
        '<label>Portrait Frame<select data-s="portraitFrame"><option value="silver-ring">Ring of Silver</option><option value="elven-leaf">Elven Leaf</option><option value="dwarven-knot">Dwarven Stone</option><option value="ranger-crest">Ranger Crest</option></select></label>'+
      '</div><p class="muted" style="margin-top:12px">Every box outline, filigree mark, and 3D dice set dynamically matches your chosen Background &amp; Outline Color.</p>';
      document.querySelector('#manageBody [data-s="portraitFrame"]').value=s.portraitFrame||"silver-ring";
    }else if(manageTab==="override"&&isLoremaster()){
      box.innerHTML=
        '<div class="lvl-box" style="display:flex;justify-content:space-between;align-items:center;gap:8px">'+
          '<div><strong>Level '+Number(currentChar.level||1)+'</strong><div class="muted">Proficiency '+fmtMod(profBonus())+' · Hit Die '+esc(s.hitDie)+'</div></div>'+
          '</div>'+
        '<div class="manage-grid">'+
          '<label>Level (Manual)<input data-m="level" type="number" min="1" max="10" value="' + Number(currentChar.level || 1) + '"></label>' +
          '<label>Hit Die<select data-s="hitDie">'+["1d6","1d8","1d10","1d12"].map(function(v){return '<option'+(s.hitDie===v?' selected':'')+'>'+v+'</option>';}).join("")+'</select></label>'+
          '<label>Max HP<input data-s="maxHp" type="number" min="1" value="' + Number(s.maxHp || 9) + '"></label>' +
          '<label>Base Speed (ft)<input data-s="speed" type="number" min="5" step="5" value="' + Number(s.speed || 25) + '"></label>' +
          '<label>AC Override<input data-s="acOverride" type="number" placeholder="Auto" value="' + esc(s.acOverride == null ? "" : s.acOverride) + '"></label>' +
          ABILITIES.map(function(p){return '<label>'+p[1]+'<input data-ab="'+p[0]+'" type="number" min="1" max="30" value="'+Number(s.abilities[p[0]]||10)+'"></label>';}).join("")+
        '</div><div class="menu-title">Origin &amp; Choices</div><div class="manage-grid">'+
        '<label>Heroic Culture<input data-m="culture" value="'+esc(currentChar.culture)+'"></label>'+
        '<label>Subculture<input data-m="subculture" value="'+esc(currentChar.subculture)+'"></label>'+
        '<label>Background<input data-m="background" value="'+esc(currentChar.background)+'"></label>'+
        '<label>Calling<input data-m="calling" value="'+esc(currentChar.calling)+'"></label>'+
        '<label>Calling Subclass<input data-s="subclass" value="'+esc(s.subclass||"")+'" placeholder="Unlocked at Level 3"></label>'+
        '<label>Fighting Style<select data-s="fightingStyle"><option value="">None</option>'+(RULES.FIGHTING_STYLES||[]).map(function(f){return '<option value="'+f.id+'"'+(s.fightingStyle===f.id?' selected':'')+'>'+esc(f.name)+'</option>';}).join("")+'</select></label>'+
        '<label>Standard of Living<select data-m="standard_of_living">'+["Frugal","Common","Prosperous","Rich"].map(function(v){return '<option'+(currentChar.standard_of_living===v?' selected':'')+'>'+v+'</option>';}).join("")+'</select></label>'+
        '<label>Armour Proficiencies<input data-s="armorProfs" value="'+esc(s.armorProfs||"Light Armour")+'"></label>'+
        '<label>Weapon Proficiencies<input data-s="weaponProfs" value="'+esc(s.weaponProfs||"Simple Weapons")+'"></label>'+
        '<label style="grid-column:1 / -1">Tools &amp; Languages<input data-s="toolLangs" value="'+esc(s.toolLangs||"Westron")+'"></label>'+
      '</div>';
    }
  }

  const GEAR_CATEGORIES=["Weapons & Ammunition","Armour & Shields","Camp & Light","Food & Pipe-weed","Packs & Containers","Climbing & Outdoors","Clothing & Writing","Tools","Music & Games","Mounts & Vehicles","Other Gear"];
  let gearCategory=GEAR_CATEGORIES[0];
  function gearCategoryOf(it){
    const n=String(it.name||"").toLowerCase();
    if(it.category==="Weapon"||/^arrows/.test(n))return GEAR_CATEGORIES[0];
    if(it.category==="Armor"||it.category==="Shield")return GEAR_CATEGORIES[1];
    if((DATA.INSTRUMENTS||[]).includes(it.name)||(DATA.GAMING_SETS||[]).some(function(g){return n===g.toLowerCase()+" set";}))return "Music & Games";
    if(it.category==="Tool")return "Tools";
    if(it.category==="Mount"||/saddle|bit and bridle|^cart|^wagon|^sled|^feed/.test(n))return "Mounts & Vehicles";
    if(/ration|pipe-weed|remedy/.test(n))return "Food & Pipe-weed";
    if(/backpack|barrel|basket|bottle, glass|bucket|^case|chest|flask or|jug|pouch|^sack|quiver|vial|waterskin/.test(n))return "Packs & Containers";
    if(/bedroll|blanket|candle|lamp|lantern|^oil|tinderbox|torches|tent|mess kit|pot or pan/.test(n))return "Camp & Light";
    if(/rope|chain|climber|crowbar|grappling|piton|ladder|^pole|shovel|^pick,|block and tackle|fishing|hunting trap|hammer, utility|portable ram|caltrops|whetstone|manacles|^lock/.test(n))return "Climbing & Outdoors";
    if(/clothes|robes|handkerchief|signet|soap|^ink|parchment|^book|chalk|sealing wax/.test(n))return "Clothing & Writing";
    return "Other Gear";
  }
  function gearCatalogue(){
    return [["W:",DATA.WEAPONS],["A:",DATA.ARMOURS],["E:",DATA.EXTRA_GEAR]].reduce(function(all,pair){
      Object.keys(pair[1]||{}).forEach(function(k){all.push({key:pair[0]+k,item:pair[1][k]});});
      return all;
    },[]);
  }
  function renderGearBrowser(){
    const box=document.getElementById("gearResults"); if(!box)return;
    const query=document.getElementById("gearSearch").value.trim().toLowerCase(), all=gearCatalogue(), scroll=box.scrollTop;
    document.getElementById("gearCats").innerHTML=GEAR_CATEGORIES.map(function(c){return '<button type="button" data-gear-cat="'+esc(c)+'" aria-pressed="'+(!query&&c===gearCategory)+'">'+esc(c)+'</button>';}).join("");
    // A search looks through every category; otherwise show the chosen one.
    const found=all.filter(function(g){return query?(g.item.name+" "+(g.item.properties||"")).toLowerCase().includes(query):gearCategoryOf(g.item)===gearCategory;})
      .sort(function(a,b){return a.item.name.localeCompare(b.item.name);});
    box.innerHTML=found.length?found.map(function(g){
      const it=g.item, weight=Math.round(Number(it.load||0)*Number(it.qty||1)*10)/10;
      const facts=[it.damage?it.damage+" damage":"",it.acBase?(it.category==="Shield"?"+"+it.acBase+" AC":"AC "+it.acBase):"",it.properties,weight+" lb",it.cost&&it.cost!=="—"?it.cost:""].filter(Boolean).join(" · ");
      return '<div class="inv-item"><div><strong>'+esc(it.name)+'</strong><small>'+esc(facts)+(it.desc?'<br>'+esc(it.desc):'')+'</small></div><div style="display:flex;gap:6px;flex-shrink:0">'+
        (parseCostCopper(it.cost)==null?'':'<button type="button" class="primary" data-gear-buy="'+esc(g.key)+'">Buy</button>')+
        '<button type="button" data-gear-add="'+esc(g.key)+'">Add free</button></div></div>';
    }).join(""):'<p class="muted">Nothing matches. Try another word, or use + Custom item.</p>';
    box.scrollTop=scroll;
  }

  function ensureShopControls(){
    if(!document.getElementById("coinPurseBar")){
      const invTab=document.getElementById("tab-inventory"), filterTabs=document.getElementById("invFilterTabs");
      const purse=document.createElement("div"); purse.id="coinPurseBar"; purse.className="lvl-box";
      purse.style.cssText="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 10px;padding:9px 12px";
      purse.innerHTML='<strong style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:var(--accent-ink)">Coin Purse (1g = 10s · 1s = 10c)</strong>'+
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">'+
        '<label style="display:flex;align-items:center;gap:4px;font-size:12px"><input id="coinG" type="number" min="0" style="width:62px;padding:4px 6px"> g</label>'+
        '<label style="display:flex;align-items:center;gap:4px;font-size:12px"><input id="coinS" type="number" min="0" style="width:62px;padding:4px 6px"> s</label>'+
        '<label style="display:flex;align-items:center;gap:4px;font-size:12px"><input id="coinC" type="number" min="0" style="width:62px;padding:4px 6px"> c</label></div>';
      invTab.insertBefore(purse, filterTabs);
      ["coinG","coinS","coinC"].forEach(function(id){
        document.getElementById(id).addEventListener("change",function(){
          if(!canEdit)return;
          currentChar.sheet.coins={
            g:Math.max(0,Math.floor(Number(document.getElementById("coinG").value||0))),
            s:Math.max(0,Math.floor(Number(document.getElementById("coinS").value||0))),
            c:Math.max(0,Math.floor(Number(document.getElementById("coinC").value||0)))
          };
          queueSave();
        });
      });
    }
  }

  function handleGearAdd(val,spendCoins){
    if(!canEdit||!val)return;
    const kind=val.slice(0,2), key=val.slice(2);
    let rec=null;
    if(kind==="W:"&&DATA.WEAPONS[key])rec=DATA.WEAPONS[key];
    else if(kind==="A:"&&DATA.ARMOURS[key])rec=DATA.ARMOURS[key];
    else if(kind==="E:"&&DATA.EXTRA_GEAR[key])rec=DATA.EXTRA_GEAR[key];
    const item=rec?Object.assign({id:"itm-"+Date.now(),equipped:false},rec):{id:"itm-"+Date.now(),name:key,category:"Gear",qty:1,load:1,equipped:false};
    if(spendCoins){
      const costCopper=parseCostCopper(item.cost);
      if(costCopper==null){openModal("Cannot Buy Item","<p><strong>"+esc(item.name)+"</strong> does not have a standard coin price (use <strong>+ Add (Free)</strong> if found or crafted).</p>");return;}
      const cObj=currentChar.sheet.coins||{g:0,s:0,c:0};
      const purse=Number(cObj.g||0)*100+Number(cObj.s||0)*10+Number(cObj.c||0);
      if(purse<costCopper){
        openModal("Not Enough Coins","<p><strong>"+esc(item.name)+"</strong> costs <strong>"+esc(item.cost)+"</strong>, and your purse holds <strong>"+formatCopper(purse)+"</strong>.</p>");
        return;
      }
      const rem=purse-costCopper;
      currentChar.sheet.coins={g:Math.floor(rem/100),s:Math.floor((rem%100)/10),c:rem%10};
    }
    currentChar.sheet.inventory.push(item);
    document.getElementById("gearStatus").textContent=(spendCoins?"Bought ":"Added ")+item.name+".";
    queueSave(); renderAll();
  }

  function renderProfChips(){
    const box=document.getElementById("profSummary"), s=currentChar.sheet;
    function chips(rawStr,fallback){
      const items=String(rawStr||fallback).split(/[,·]+/).map(function(x){return x.trim();}).filter(Boolean);
      return '<div class="prof-chips">'+items.map(function(item){
        return '<button type="button" class="prof-chip" data-inspect="profchip:'+esc(item)+'">'+esc(item)+'</button>';
      }).join("")+'</div>';
    }
    box.innerHTML=
      '<div class="prof-group"><span class="prof-group-label">Armour</span>'+chips(s.armorProfs,"Light Armour")+'</div>'+
      '<div class="prof-group"><span class="prof-group-label">Weapons</span>'+chips(s.weaponProfs,"Simple Weapons")+'</div>'+
      '<div class="prof-group"><span class="prof-group-label">Tools &amp; Languages</span>'+chips(s.toolLangs,"Westron")+'</div>';
  }

  function renderAll(){
    if(disposed||!currentChar)return;
    ensureSheetDefaults(currentChar);
    renderGearBrowser();
    ensureShopControls();
    const s=currentChar.sheet, pb=profBonus(), exh=Math.max(0,Math.min(6,Number(s.exhaustion||0)));
    const shad=getShadowState(), enc=getEncumbranceState();
    themeRoot.setAttribute("data-bg",s.bgTheme||"mirkwood-night");
    themeRoot.setAttribute("data-outline",s.outlineTheme||"lorien-gold");
    document.getElementById("portraitWrap").setAttribute("data-frame",s.portraitFrame||"silver-ring");
    document.getElementById("accessBadge").textContent=canEdit?"Owner / LM Editable":"View Only";
    document.getElementById("activeCompanyBadge").hidden=!currentChar.is_active_company;
    document.getElementById("levelUpHeaderBtn").hidden=!(canEdit&&Number(currentChar.level||1)<10);

    const pBox=document.getElementById("heroPortrait");
    if(currentChar.portrait_url&&(/^https?:\/\//i.test(currentChar.portrait_url)||/^data:image\//i.test(currentChar.portrait_url))){
      pBox.innerHTML='<img src="'+esc(currentChar.portrait_url)+'" alt="'+esc(currentChar.name)+'" style="'+portraitStyleAttr(s.portraitCrop)+'">';
    }else pBox.textContent=(currentChar.name||"?").trim().charAt(0).toUpperCase();

    document.getElementById("heroName").textContent=currentChar.name;
    document.getElementById("heroSubtitle").textContent=[currentChar.culture,currentChar.subculture,currentChar.background,currentChar.calling+(s.subclass?" ("+s.subclass+")":""),"Level "+Number(currentChar.level||1)].filter(Boolean).join(" · ");

    document.getElementById("profBonusVal").textContent=fmtMod(pb);
    document.getElementById("shortRestBtn").textContent="Short Rest ("+hitDiceLeft()+"/"+hitDiceTotal()+" Hit Dice)";
    const sp=computeSpeed();
    document.getElementById("speedVal").textContent=sp.eff+" ft.";
    document.getElementById("inspirationBtn").textContent=s.inspiration?"✦":"✧";
    document.getElementById("inspirationText").textContent=s.inspiration?"Inspired":"None";
    document.getElementById("initiativeBtn").textContent=fmtMod(initiativeBonus());

    const ac=computeAc();
    document.getElementById("acVal").textContent=String(ac.ac);
    document.getElementById("acNote").textContent=ac.note;

    const rawMax=Number(s.maxHp||9), effMax=exh>=4?Math.max(1,Math.floor(rawMax/2)):rawMax;
    document.getElementById("curHpVal").textContent=String(Number(s.currentHp??effMax));
    document.getElementById("maxHpVal").textContent=String(effMax);
    document.getElementById("tempHpVal").textContent=String(Number(s.tempHp||0));
    const uncannyWrap=document.getElementById("uncannyDodgeWrap");
    if(uncannyWrap)uncannyWrap.hidden=!canEdit||!hasUncannyDodge()||s.combatState.uncannyDodgeUsed;
    document.getElementById("exhaustionVal").textContent=exh+" / 6";
    document.getElementById("shadowVal").textContent=shad.total+(shad.scars?" ("+shad.scars+" scar)":"")+(shad.isAnguished?" · Anguished!":shad.isMiserable?" · Miserable":"");

    const statusBits=[];
    if(exh>0)statusBits.push(EXHAUSTION_NOTES[exh]||EXHAUSTION_NOTES[0]);
    if(shad.isAnguished)statusBits.push("Anguished: Disadvantage on checks, attacks & saves; 1–2 fails.");
    else if(shad.isMiserable)statusBits.push("Miserable: Fellowship −1; d20 rolls of 1–2 fail.");
    if(enc.level===2)statusBits.push("Heavily Encumbered: −20 ft speed; Disadv on STR/DEX/CON.");
    else if(enc.level===1)statusBits.push("Encumbered: −10 ft speed; Disadv on Athletics/Acrobatics/fatigue.");
    document.getElementById("exhaustionEffectText").textContent=statusBits.length?statusBits.join(" "):EXHAUSTION_NOTES[0];

    const abBox=document.getElementById("abilityCards"); abBox.replaceChildren();
    ABILITIES.forEach(function(pair){
      const key=pair[0], label=pair[1], score=Number(s.abilities[key]||10), m=modOf(score);
      const card=document.createElement("div"); card.className="stat-card carved"; card.dataset.inspect="ab:"+key;
      card.innerHTML='<span class="stat-label">'+label+'</span>'+
        '<button type="button" class="stat-mod" data-roll-spec=\''+esc(JSON.stringify({kind:"d20",label:label+" Check",bonus:m+errandBonus(),roll:"check",ability:key}))+'\'>'+fmtMod(m+errandBonus())+'</button>'+
        '<span class="stat-score">'+score+'</span>';
      abBox.appendChild(card);
    });

    const savesBox=document.getElementById("savesGrid"); savesBox.replaceChildren();
    const valiantBonus=(callingSlug()==="captain"&&Number(currentChar.level||1)>=3)?Math.floor(pb/2):0;
    const strWillBonus=hasFeature("strength of will")?Math.max(1,modOf(s.abilities.wis)):0;
    ABILITIES.forEach(function(pair){
      const key=pair[0], prof=hasSaveProficiency(key), extra=(key==="cha"?strWillBonus:0);
      const coverBonus=key==="dex"&&hasFeature("durin")&&s.combatState.durinsCover?1:0;
      const bonus=modOf(s.abilities[key])+(prof?pb:valiantBonus)+extra+favouredDamageBonus()+coverBonus;
      const pill=document.createElement("div"); pill.className="save-pill";
      pill.innerHTML='<span class="save-label" data-save-key="'+key+'" data-inspect="save:'+key+'"><span class="dot'+(prof?' prof':'')+'"></span>'+key.toUpperCase()+'</span>'+
        '<button type="button" class="save-roll-btn" data-roll-spec=\''+esc(JSON.stringify({kind:"d20",label:key.toUpperCase()+" Saving Throw",bonus:bonus,roll:"save",ability:key}))+'\'>'+fmtMod(bonus)+'</button>';
      savesBox.appendChild(pill);
    });
    const advBox=document.getElementById("shadowAdvList"); advBox.replaceChildren();
    (s.shadowAdvantages||[]).forEach(function(k){
      const div=document.createElement("div"); div.className="shadow-adv-item"; div.dataset.inspect="shadowAdv";
      div.innerHTML='<span class="adv-badge">A</span> on '+esc(k.toUpperCase())+' against Shadow';
      advBox.appendChild(div);
    });

    const skillsBox=document.getElementById("skillsList"); skillsBox.replaceChildren();
    const skillTotals={};
    (DATA.SKILLS||[]).forEach(function(sk){
      const key=sk[0], ab=sk[1], label=sk[2], isExp=s.expertise.includes(key), isProf=isProficient(key);
      const bonus=skillBonusOf(key);
      skillTotals[key]=bonus;
      const row=document.createElement("div"); row.className="skill-row";
      row.innerHTML='<button type="button" data-toggle-skill="'+key+'" style="padding:2px;border:0;box-shadow:none;background:transparent"><span class="dot'+(isExp?' exp':isProf?' prof':'')+'"></span></button>'+
        '<span class="skill-mod">'+ab.toUpperCase()+'</span>'+
        '<span class="skill-name" data-inspect="skill:'+key+'">'+label+'</span>'+
        '<button type="button" class="skill-btn" data-roll-spec=\''+esc(JSON.stringify({kind:"d20",label:label,bonus:bonus,roll:"check",ability:ab,skill:key,proficient:isProf}))+'\'>'+fmtMod(bonus)+'</button>';
      skillsBox.appendChild(row);
    });

    document.getElementById("sensesList").innerHTML=
      '<div class="sense-row" data-inspect="sense:perception"><strong>'+(10+skillTotals.perception)+'</strong><span>Passive Perception</span></div>'+
      '<div class="sense-row" data-inspect="sense:investigation"><strong>'+(10+skillTotals.investigation)+'</strong><span>Passive Investigation</span></div>'+
      '<div class="sense-row" data-inspect="sense:insight"><strong>'+(10+skillTotals.insight)+'</strong><span>Passive Insight</span></div>';

    renderProfChips();

    document.getElementById("actionsAttackBlock").hidden=!["all","attack"].includes(actionFilter);
    document.getElementById("actionsBonusBlock").hidden=!["all","bonus"].includes(actionFilter);
    document.getElementById("actionsReactionBlock").hidden=!["all","reaction"].includes(actionFilter);
    document.getElementById("actionsOtherBlock").hidden=!["all","other"].includes(actionFilter);

    const sd=computeSneakDice();
    document.getElementById("sneakWrap").hidden=sd===0;
    document.getElementById("sneakDiceLabel").textContent=sd+"d6";

    renderDeathSaves();
    renderSituations();
    renderApproval();

    const body=document.getElementById("actionsBody"); body.replaceChildren();
    const equippedWeapons=s.inventory.filter(function(i){return i.equipped&&i.category==="Weapon";});
    equippedWeapons.forEach(function(w){
      const isRanged=/\//.test(w.range||"")&&!/thrown/i.test(w.properties||"");
      const finesse=/finesse/i.test(w.properties||"");
      const strM=modOf(s.abilities.str), dexM=modOf(s.abilities.dex);
      const useDex=isRanged&&hasFeature("fierce shot")?dexM>=strM:Boolean(w.ability==="dex"||isRanged||(finesse&&dexM>strM));
      const weaponCraft=weaponCraftFor(w);
      const attackAbility=weaponCraft?weaponCraft.ability:(useDex?"dex":"str");
      const abMod=modOf(s.abilities[attackAbility]||10);
      const weaponProficient=hasWeaponProficiency(w);
      const hit=abMod+(weaponProficient?pb:0)+((isRanged&&s.fightingStyle==="archery")?2:0)+(isRanged?0:meleeAttackBonus());
      let dmgBonus=abMod+(w.reward==="grievous"?1:0);
      if(attackAbility==="str"&&hasFeature("dour-handed"))dmgBonus+=1;
      if(!isRanged)dmgBonus+=meleeDamageBonus(attackAbility==="str");
      dmgBonus+=favouredDamageBonus();
      if(!isRanged&&s.fightingStyle==="duelling"&&equippedWeapons.length===1)dmgBonus+=2;
      const wPayload={id:w.id,name:w.name,damage:w.damage||"1d6",dmgBonus:dmgBonus,keen:w.reward==="keen"||/keen/i.test(w.properties||""),fell:w.reward==="fell"||/fell/i.test(w.properties||""),gwf:s.fightingStyle==="great-weapon"&&!isRanged&&/two-handed|versatile/i.test(w.properties||""),properties:w.properties||"",range:w.range||""};
      const tr=document.createElement("tr");
      tr.innerHTML='<td><strong>'+esc(w.name)+'</strong></td><td>'+esc(w.range||"5 ft.")+'</td>'+
        '<td><button type="button" title="'+(weaponProficient?"Proficient with this weapon":"Not proficient; proficiency bonus is not included")+'" data-roll-spec=\''+esc(JSON.stringify({kind:"d20",label:w.name+" Attack",bonus:hit,weapon:wPayload,roll:"attack",ability:attackAbility,ranged:isRanged,sneakEligible:isRanged||finesse,heavy:/heavy/i.test(w.properties||"")}))+'\'>'+fmtMod(hit)+'</button></td>'+
        '<td><button type="button" data-roll-spec=\''+esc(JSON.stringify({kind:"damage",label:w.name+" Damage",weaponName:w.name,dice:w.damage||"1d6",bonus:dmgBonus,sneakEligible:true,fell:wPayload.fell,gwf:wPayload.gwf}))+'\'>'+esc((w.damage||"1d6")+fmtMod(dmgBonus))+'</button></td>'+
        '<td><span class="prop-link" data-inspect="props:'+esc(w.properties||"")+'">'+esc(w.properties||"Standard")+'</span></td>';
      body.appendChild(tr);
    });
    const uHit=modOf(s.abilities.str)+pb+meleeAttackBonus(), uDmg=Math.max(1,1+modOf(s.abilities.str))+meleeDamageBonus(true)+favouredDamageBonus();
    const uTr=document.createElement("tr");
    uTr.innerHTML='<td>Unarmed Strike</td><td>5 ft.</td>'+
      '<td><button type="button" data-roll-spec=\''+esc(JSON.stringify({kind:"d20",label:"Unarmed Strike",roll:"attack",ability:"str",bonus:uHit,weapon:{name:"Unarmed Strike",damage:"1d1",dmgBonus:uDmg-1}}))+'\'>'+fmtMod(uHit)+'</button></td>'+
      '<td><button type="button" data-roll-spec=\''+esc(JSON.stringify({kind:"damage",label:"Unarmed Strike Damage",weaponName:"Unarmed Strike",dice:"1d1",bonus:uDmg-1}))+'\'>'+uDmg+'</button></td>'+
      '<td class="muted">Bludgeoning / Grapple / Shove</td>';
    body.appendChild(uTr);

    const caBox=document.getElementById("customActionsList"); caBox.replaceChildren();
    s.customActions.forEach(function(ca){
      const row=document.createElement("div"); row.className="resource-row";
      let boxes=""; for(let u=0;u<Number(ca.maxUses||0);u++)boxes+='<input type="checkbox" data-use-ca="'+esc(ca.id)+'" '+(u<Number(ca.used||0)?"checked":"")+'>';
      row.innerHTML='<div><strong>'+esc(ca.name)+'</strong><small class="muted" style="display:block">'+esc(ca.desc||"")+'</small></div>'+
        '<div style="display:flex;align-items:center;gap:8px">'+(boxes?'<div class="use-checks">'+boxes+'</div>':'')+(canEdit?'<button type="button" class="danger" data-del-ca="'+esc(ca.id)+'" style="padding:3px 7px">✕</button>':'')+'</div>';
      caBox.appendChild(row);
    });

    const pillBox=document.getElementById("combatActionsPills"); pillBox.replaceChildren();
    Object.keys(COMBAT_ACTIONS).forEach(function(act){
      const b=document.createElement("button"); b.type="button"; b.className="combat-pill"; b.dataset.inspect="combat:"+act; b.textContent=act; pillBox.appendChild(b);
    });

    renderCraftsAndAbilities();

    document.getElementById("coinG").value=String(Number(s.coins.g||0));
    document.getElementById("coinS").value=String(Number(s.coins.s||0));
    document.getElementById("coinC").value=String(Number(s.coins.c||0));
    document.getElementById("coinG").disabled=!canEdit;
    document.getElementById("coinS").disabled=!canEdit;
    document.getElementById("coinC").disabled=!canEdit;

    document.getElementById("invCount").textContent=String(s.inventory.length);
    document.getElementById("livingVal").textContent=currentChar.standard_of_living||"Common";
    const invBox=document.getElementById("inventoryList"); invBox.replaceChildren();
    s.inventory.forEach(function(item){
      if(invFilter==="equipped"&&!item.equipped)return;
      if(invFilter==="weapons"&&item.category!=="Weapon")return;
      if(invFilter==="armor"&&!["Armor","Shield"].includes(item.category))return;
      if(invFilter==="gear"&&["Weapon","Armor","Shield"].includes(item.category))return;
      const row=document.createElement("div"); row.className="inv-item";
      const canEquip=["Weapon","Armor","Shield"].includes(item.category);
      row.innerHTML='<div class="inv-item-info" data-item-info="'+esc(item.id)+'"><strong>'+esc(item.name)+(Number(item.qty||1)>1?' ×'+Number(item.qty):'')+'</strong>'+
        '<small>'+esc(item.category)+' · Load '+Number(item.load||0)+(item.cost?' · '+esc(item.cost):'')+(item.damage?' · '+esc(item.damage):'')+(item.acBase?' · AC '+Number(item.acBase):'')+(item.properties?' · '+esc(item.properties):'')+(item.desc?'<br>'+esc(item.desc):'')+'</small></div>'+
        '<div>'+(canEquip?'<button type="button" class="'+(item.equipped?'primary':'')+'" data-equip-id="' + esc(item.id) + '" ' + (!canEdit ? 'disabled' : '') + '>' + (item.equipped ? 'Equipped' : 'Equip') + '</button>' : '') + '</div>';
      invBox.appendChild(row);
    });
    document.getElementById("totalLoadVal").textContent=enc.totalLoad+" lb"+(enc.level===2?" (Heavily Encumbered!)":enc.level===1?" (Encumbered)":"");

    const fBox=document.getElementById("featuresList"); fBox.replaceChildren();
    s.features.forEach(function(f,idx){
      const fk=f.kind||"calling"; if(featFilter!=="all"&&fk!==featFilter)return;
      const box=document.createElement("div"); box.className="inv-item";
      box.innerHTML='<div><strong>'+esc(f.title)+'</strong><small>'+esc(fk.toUpperCase())+' · '+esc(f.desc)+'</small></div>'+(isLoremaster()?'<button type="button" class="danger" data-del-feat="'+idx+'">✕</button>':'');
      fBox.appendChild(box);
    });

    document.getElementById("shadowPathInput").value=s.shadowPath||"";
    document.getElementById("bondsInput").value=s.bonds||"";
    document.getElementById("mountNameInput").value=s.mount.name||"";
    document.getElementById("mountConInput").value=Number(s.mount.conMod||0);
    document.getElementById("daysMountedInput").value=Number(s.mount.daysMounted||0);
    document.getElementById("dutyGuideInput").value=Number(s.dutyBonuses.guide||0);
    document.getElementById("dutyScoutInput").value=Number(s.dutyBonuses.scout||0);
    document.getElementById("dutyLookoutInput").value=Number(s.dutyBonuses.lookout||0);
    document.getElementById("dutyHunterInput").value=Number(s.dutyBonuses.hunter||0);
    document.getElementById("charNotesInput").value=s.notes||"";
    document.getElementById("manageToggleBtn").hidden=!canEdit;
    document.getElementById("addFeatBox").hidden=!isLoremaster();
  }

  function compressImageFile(file){
    return new Promise(function(resolve,reject){
      if(!file||!file.type.startsWith("image/")){reject(new Error("Choose a valid image file."));return;}
      const r=new FileReader();
      r.onerror=function(){reject(new Error("Could not read that file."));};
      r.onload=function(){
        const img=new Image();
        img.onerror=function(){reject(new Error("Could not open that image."));};
        img.onload=function(){
          const max=420,sc=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
          const cv=document.createElement("canvas"); cv.width=Math.max(1,Math.round(img.naturalWidth*sc)); cv.height=Math.max(1,Math.round(img.naturalHeight*sc));
          cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height); resolve(cv.toDataURL("image/jpeg",0.84));
        };
        img.src=String(r.result);
      };
      r.readAsDataURL(file);
    });
  }
  function portraitStyleAttr(crop){const sc=Number(crop&&crop.scale||1),tx=(50-Number(crop&&crop.x!=null?crop.x:50))*0.7,ty=(50-Number(crop&&crop.y!=null?crop.y:50))*0.7;return "transform:translate("+tx+"%,"+ty+"%) scale("+sc+")";}

  function openPortraitModal(){
    if(!canEdit||!currentChar)return;
    const s=currentChar.sheet, crop=Object.assign({scale:1,x:50,y:50},s.portraitCrop);
    let picked=null;
    const frames=[["silver-ring","Ring of Silver"],["elven-leaf","Elven Leaf"],["dwarven-knot","Dwarven Knot"],["ranger-crest","Ranger Crest"]];
    function range(id,label,min,max,step,val){return '<label style="display:block;margin-top:8px">'+label+'<input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+Number(val)+'" style="width:100%"></label>';}
    openModal("Portrait",
      '<label>Image<input type="file" id="pFile" accept="image/*"></label><div id="pMsg" class="muted"></div>'+
      '<label style="display:block;margin-top:8px">Frame<select id="pFrame">'+frames.map(function(f){return '<option value="'+f[0]+'"'+(s.portraitFrame===f[0]?' selected':'')+'>'+f[1]+'</option>';}).join("")+'</select></label>'+
      range("pScale","Zoom",1,3,0.05,crop.scale)+range("pX","Left / right",0,100,1,crop.x)+range("pY","Up / down",0,100,1,crop.y),
      [{label:"Remove image",danger:true,onClick:function(){currentChar.portrait_url="";queueSave();renderAll();}},
       {label:"Cancel"},
       {label:"Save",primary:true,onClick:function(){
         if(picked)currentChar.portrait_url=picked;
         s.portraitFrame=document.getElementById("pFrame").value;
         s.portraitCrop={scale:Number(document.getElementById("pScale").value),x:Number(document.getElementById("pX").value),y:Number(document.getElementById("pY").value)};
         queueSave();renderAll();
       }}]);
    document.getElementById("pFile").addEventListener("change",async function(e){
      const msg=document.getElementById("pMsg"); if(!e.target.files[0])return;
      try{picked=await compressImageFile(e.target.files[0]);msg.textContent="Image ready. Press Save.";}
      catch(err){msg.textContent=err.message;}
    });
  }

  function openItemModal(id){
    const item=currentChar.sheet.inventory.find(function(i){return i.id===id;}); if(!item)return;
    const facts=[["Category",item.category],["Cost",item.cost],["Quantity",item.qty||1],["Load",item.load||0],["Damage",item.damage],["Armour class",item.acBase],["Properties",item.properties]]
      .filter(function(f){return f[1]!=null&&f[1]!=="";}).map(function(f){return '<div><strong>'+f[0]+':</strong> '+esc(f[1])+'</div>';}).join("");
    const actions=[{label:"Close",primary:true}];
    if(canEdit)actions.unshift({label:"Remove item",danger:true,onClick:function(){
      if(!window.confirm("Remove "+item.name+"?"))return false;
      currentChar.sheet.inventory=currentChar.sheet.inventory.filter(function(i){return i.id!==id;});queueSave();renderAll();
    }});
    openModal(item.name,facts+(item.desc?'<p>'+esc(item.desc)+'</p>':''),actions);
  }

  function findProfSource(sources, name){
    if(!sources)return "";
    if(sources[name])return sources[name];
    const low=String(name||"").toLowerCase();
    const key=Object.keys(sources).find(function(k){return k.toLowerCase()===low;});
    return key?sources[key]:"";
  }

  function inspectStat(key){
    const s=currentChar.sheet, parts=String(key).split(":"), kind=parts[0], arg=parts.slice(1).join(":"), pb=profBonus();
    const exh=Math.max(0,Math.min(6,Number(s.exhaustion||0)));
    let title=kind.replace(/([A-Z])/g," $1").replace(/^./,function(c){return c.toUpperCase();}), body="";
    const ability=ABILITIES.find(function(a){return a[0]===arg;});
    const skill=(DATA.SKILLS||[]).find(function(k){return k[0]===arg;});
    const valiantBonus=(callingSlug()==="captain"&&Number(currentChar.level||1)>=3)?Math.floor(pb/2):0;
    const strWillBonus=hasFeature("strength of will")?Math.max(1,modOf(s.abilities.wis)):0;

    if(kind==="ab"&&ability){
      const sc=Number(s.abilities[arg]||10), m=modOf(sc), saveProf=hasSaveProficiency(arg);
      const extra=(arg==="cha"?strWillBonus:0);
      const coverBonus=arg==="dex"&&hasFeature("durin")&&s.combatState.durinsCover?1:0;
      const saveMod=m+(saveProf?pb:valiantBonus)+extra+coverBonus;
      title=ability[1];
      body='<p><strong>Ability Checks:</strong> '+esc(ability[2])+'</p>'+
        '<p><strong>Score:</strong> '+sc+' · <strong>Modifier:</strong> '+fmtMod(m)+' (click the modifier box on the card to roll an ability check).</p>'+
        '<p><strong>Saving Throw ('+arg.toUpperCase()+'):</strong> '+esc(ability[3])+' Your save bonus is <strong>'+fmtMod(saveMod)+'</strong>'+(saveProf?' (Proficient)':valiantBonus?' (Valiant: half proficiency)':'')+(extra?' + '+extra+' (Strength of Will)':'')+(coverBonus?' +1 (Durin’s Way cover)':'')+'.</p>';
    }else if(kind==="save"&&ability){
      const sc=Number(s.abilities[arg]||10), m=modOf(s.abilities[arg]), saveProf=hasSaveProficiency(arg);
      const extra=(arg==="cha"?strWillBonus:0);
      const coverBonus=arg==="dex"&&hasFeature("durin")&&s.combatState.durinsCover?1:0;
      const saveMod=m+(saveProf?pb:valiantBonus)+extra+coverBonus;
      const src=findProfSource(s.proficiencySources,"save:"+arg);
      const hasShadowAdv=(s.shadowAdvantages||[]).includes(arg);
      title=ability[1]+" Saving Throw";
      body='<p>'+esc(ability[3])+'</p>'+
        '<p><strong>Modifier:</strong> '+fmtMod(m)+(saveProf?' + '+pb+' Proficiency':valiantBonus?' + '+valiantBonus+' Valiant':'')+(extra?' + '+extra+' Strength of Will (WIS)':'')+(coverBonus?' +1 Durin’s Way':'')+' = <strong>'+fmtMod(saveMod)+'</strong>.</p>'+
        (src?'<p><strong>Source:</strong> '+esc(src)+'</p>':'')+
        (coverBonus?'<p><strong>Durin’s Way:</strong> Half or three-quarters cover adds +1 to Dexterity saves.</p>':'')+
        (hasShadowAdv?'<p><strong>Shadow Advantage:</strong> You have Advantage on '+arg.toUpperCase()+' saving throws against Shadow.</p>':'')+
        '<p class="muted">Click the '+fmtMod(saveMod)+' button next to '+arg.toUpperCase()+' to roll this saving throw (right-click for Advantage/Disadvantage).</p>';
    }else if(kind==="savingThrows"){
      const profList=ABILITIES.filter(function(a){return hasSaveProficiency(a[0]);}).map(function(a){return a[1];});
      title="Saving Throws";
      body='<p>Roll <strong>d20 + ability modifier</strong> (plus your Proficiency Bonus of '+fmtMod(pb)+' if proficient) to resist hazards, attacks, or Shadow effects.</p>'+
        '<p><strong>Proficient Saves:</strong> '+esc(profList.length?profList.join(", "):"None")+'.</p>'+
        (valiantBonus?'<p><strong>Valiant (Captain):</strong> Adds half proficiency ('+fmtMod(valiantBonus)+') to non-proficient saves.</p>':'')+
        (strWillBonus?'<p><strong>Strength of Will:</strong> Advantage and '+fmtMod(strWillBonus)+' (WIS) bonus on Charisma saving throws.</p>':'')+
        ((s.shadowAdvantages&&s.shadowAdvantages.length)?'<p><strong>Shadow Advantage:</strong> Advantage on '+esc(s.shadowAdvantages.join(", ").toUpperCase())+' saves against Shadow.</p>':'')+
        '<p class="muted">Click any save name (e.g. CON) for details, or click its number button to roll.</p>';
    }else if((kind==="skill"||kind==="sense")&&skill){
      const isExp=s.expertise.includes(arg), isProf=Boolean(s.skills[arg])||isExp;
      const errand=(callingSlug()==="messenger"&&Number(currentChar.level||1)>=3)?Math.floor(pb/2):0;
      const tot=modOf(s.abilities[skill[1]])+(isExp?pb*2:isProf?pb:errand);
      const src=findProfSource(s.proficiencySources,"skill:"+arg);
      title=(kind==="sense"?"Passive ":"")+skill[2];
      body='<p>'+esc(SKILL_DESCS[arg]||"")+'</p>'+
        '<p><strong>Governing Ability:</strong> '+esc(skill[1].toUpperCase())+' ('+fmtMod(modOf(s.abilities[skill[1]]))+')'+(isExp?' · <strong>Expertise:</strong> '+fmtMod(pb*2):isProf?' · <strong>Proficient:</strong> '+fmtMod(pb):errand?' · <strong>Errand Runner:</strong> '+fmtMod(errand):'')+' · <strong>Total:</strong> '+fmtMod(tot)+'.</p>'+
        (src?'<p><strong>Source:</strong> '+esc(src)+'</p>':'')+
        (kind==="sense"?'<p><strong>Passive Score:</strong> 10 + '+tot+' = <strong>'+(10+tot)+'</strong>. Used by the Lorekeeper when you aren’t actively rolling.</p>':'')+
        (kind==="sense"&&arg==="perception"&&/elves/i.test(currentChar.culture||"")?'<p><strong>Keen Eyes of the Elves:</strong> Dim light doesn’t impose Disadvantage on sight-based Perception checks.</p>':'');
    }else if(kind==="skillsOverview"){
      title="Skills (LOTR Roleplaying 5E)";
      body='<p>LOTR 5E uses 19 skills. Notably, <strong>Medicine</strong> and <strong>Old Lore</strong> use Intelligence, and Wilderness skills are split into <strong>Explore</strong>, <strong>Hunting</strong>, and <strong>Travel</strong> (Wisdom).</p>'+
        '<p>A filled circle marks <strong>Proficiency</strong> ('+fmtMod(pb)+'); a double-ring marks <strong>Expertise</strong> ('+fmtMod(pb*2)+'). Click any skill name for details, or click its modifier button to roll.</p>';
    }else if(kind==="sensesOverview"){
      title="Passive Senses";
      body='<p>Passive scores equal <strong>10 + your skill modifier</strong> and measure steady awareness without rolling:</p>'+
        '<ul><li><strong>Passive Perception:</strong> Noticing ambushes, distant movement, and hidden hazards.</li>'+
        '<li><strong>Passive Investigation:</strong> Spotting clues, hidden compartments, and odd details.</li>'+
        '<li><strong>Passive Insight:</strong> Sensing deceit or hidden motives in council.</li></ul>';
    }else if(kind==="combat"){
      title="Combat Action: "+arg;
      body='<p>'+esc(COMBAT_ACTIONS[arg]||"Standard 2014 5e combat action.")+'</p>';
    }else if(kind==="props"){
      title="Properties & Notes";
      const list=String(arg||"").split(",").map(function(x){return x.trim();}).filter(Boolean);
      const items=list.map(function(raw){
        const norm=raw.toLowerCase().replace(/\s*\([^)]*\)/g,"").trim();
        const desc=WEAPON_PROPS[norm];
        return desc?'<li>'+esc(desc)+'</li>':'<li><strong>'+esc(raw)+'</strong></li>';
      });
      body=items.length?'<ul>'+items.join("")+'</ul>':'<p>Standard weapon.</p>';
    }else if(kind==="profchip"){
      title=arg;
      const low=arg.toLowerCase();
      const src=findProfSource(s.proficiencySources,arg);
      let desc=PROF_DESCS[low];
      if(!desc){
        const wKey=Object.keys(DATA.WEAPONS||{}).find(function(k){return k.toLowerCase()===low;});
        const aKey=Object.keys(DATA.ARMOURS||{}).find(function(k){return k.toLowerCase()===low;});
        if(wKey)desc=DATA.WEAPONS[wKey].desc+" ("+DATA.WEAPONS[wKey].damage+", "+DATA.WEAPONS[wKey].properties+")";
        else if(aKey)desc=DATA.ARMOURS[aKey].desc;
        else if((DATA.INSTRUMENTS||[]).some(function(i){return i.toLowerCase()===low;}))desc="Musical instrument proficiency (used with Performance checks when playing "+arg+").";
        else if((DATA.GAMING_SETS||[]).some(function(g){return g.toLowerCase()===low;}))desc="Gaming set proficiency (used for games of skill and chance like "+arg+").";
        else desc="Proficiency granted by your Heroic Culture, Background, Calling, or Virtue.";
      }
      body='<p>'+esc(desc)+'</p>'+(src?'<p><strong>Source:</strong> '+esc(src)+'</p>':'');
    }else if(kind==="proficiencies"){
      title="Proficiencies & Training";
      body='<p>Lists the Armour, Weapons, Tools, and Languages your hero is trained in. Wearing armour you lack proficiency in imposes Disadvantage on STR/DEX checks, saves, and attacks. Click any individual chip above for details and its source.</p>';
    }else if(kind==="ac"){
      title="Armour Class";
      body='<p><strong>Calculation:</strong> '+esc(computeAc().breakdown)+'</p><p class="muted">Armour Class is the target number an enemy’s attack roll must meet or beat to hit you.</p>';
    }else if(kind==="speed"){
      const sp=computeSpeed();
      title="Walking Speed";
      body='<p><strong>Base Speed:</strong> '+sp.base+' ft. · <strong>Current Effective Speed:</strong> '+sp.eff+' ft.</p>'+
        (sp.encPenalty?'<p><strong>Encumbrance Penalty:</strong> −'+sp.encPenalty+' ft.</p>':'')+
        (exh>=2?'<p><strong>Exhaustion Penalty:</strong> '+(exh>=5?'Reduced to 0 ft. at Exhaustion 5+.':'Halved at Exhaustion 2+.')+'</p>':'')+
        '<p class="muted">Encumbrance over 5×STR reduces speed by 10 ft.; over 10×STR reduces speed by 20 ft. Difficult terrain costs extra movement.</p>';
    }else if(kind==="proficiency"){
      title="Proficiency Bonus";
      body='<p>Your Proficiency Bonus is <strong>'+fmtMod(pb)+'</strong> (scales by level: +2 at levels 1–4, +3 at 5–8, +4 at 9–10).</p><p>Added automatically to proficient skills, proficient saving throws, trained tools, and attacks with proficient weapons (doubled for Expertise).</p>';
    }else if(kind==="initiative"){
      title="Initiative";
      body='<p>Dexterity modifier: <strong>'+fmtMod(modOf(s.abilities.dex))+'</strong>.</p><p>At the start of combat, everyone rolls Initiative (d20 + Initiative bonus) to set turn order. Left-click the button to roll, or right-click for Advantage/Disadvantage.</p>';
    }else if(kind==="hp"){
      const rawMax=Number(s.maxHp||9), effMax=exh>=4?Math.max(1,Math.floor(rawMax/2)):rawMax;
      title="Hit Points & Resting";
      body='<p><strong>Current:</strong> '+Number(s.currentHp??effMax)+' / <strong>Max:</strong> '+effMax+(exh>=4?' (halved from '+rawMax+' by Exhaustion 4+)':'')+' · <strong>Temporary HP:</strong> '+Number(s.tempHp||0)+'.</p>'+
        '<p><strong>Hit Die:</strong> '+esc(s.hitDie)+' (used on Short Rests to recover HP).</p>'+
        '<p class="muted">Click the Current or Temp number directly to edit it, or use HEAL / DMG. A <strong>Long Rest</strong> can only be taken in a sheltered safe place; on a journey, a <strong>Short Rest</strong> takes 8 hours (or 1 hour after 24 hours stopped).</p>';
    }else if(kind==="inspiration"){
      title="Heroic Inspiration & Patron";
      body='<p>Status: <strong>'+(s.inspiration?'Inspired ✦':'None')+'</strong>.</p>'+
        '<p>Spend Inspiration to gain <strong>Advantage</strong> on an ability check, attack roll, or saving throw. If proficient with <strong>pipes</strong>, spend 1 use of pipe-weed and 1 hour smoking to gain Inspiration (1/Long Rest; or Prof Bonus/Long Rest with <em>The Art of Smoking</em>).</p>'+
        '<p><strong>Campaign Patron — Prince Imrahil:</strong> +1 Company Fellowship; favours Captain and Champion; spend 1 Fellowship point to roll an extra d20 after an attack roll (before the outcome is determined) and choose which d20 is used.</p>';
    }else if(kind==="exhaustion"){
      title="Exhaustion ("+exh+" / 6)";
      body='<p><strong>Current Effect:</strong> '+esc(EXHAUSTION_NOTES[exh]||EXHAUSTION_NOTES[0])+'</p>'+
        '<ul>'+EXHAUSTION_NOTES.slice(1).map(function(n){return '<li>'+esc(n)+'</li>';}).join("")+'</ul>'+
        '<p class="muted">Failed Journey Fatigue saves can inflict 1–3 Exhaustion levels. A Long Rest in a safe place reduces Exhaustion by 1.</p>';
    }else if(kind==="shadow"){
      const sh=getShadowState(), pathKey=Object.keys(DATA.SHADOW_PATHS||{}).find(function(k){return k.toLowerCase()===String(s.shadowPath||"").toLowerCase();});
      const pathSteps=(pathKey&&DATA.SHADOW_PATHS[pathKey])||[];
      const flawsOwned=s.shadowFlaws||[];
      title="Shadow & Madness ("+sh.total+" / "+sh.wis+" WIS)";
      body='<p><strong>Temporary Shadow:</strong> '+sh.temp+' · <strong>Shadow Scars:</strong> '+sh.scars+' · <strong>Total Shadow:</strong> '+sh.total+' / '+sh.wis+' Wisdom.</p>'+
        '<p><strong>Miserable (≥ '+sh.miserableThreshold+'):</strong> '+(sh.isMiserable?'<strong style="color:var(--danger)">ACTIVE</strong>':'Not yet')+' — Company Fellowship −1; d20 rolls of <strong>1 or 2</strong> fail automatically.</p>'+
        '<p><strong>Anguished (≥ '+sh.wis+'):</strong> '+(sh.isAnguished?'<strong style="color:var(--danger)">ACTIVE</strong>':'Not yet')+' — Miserable + <strong>Disadvantage</strong> on all ability checks, attack rolls, and saving throws until a Bout of Madness.</p>'+
        '<p><strong>Shadow Path:</strong> '+esc(s.shadowPath||"—")+(flawsOwned.length?' · <strong>Acquired Flaws:</strong> '+esc(flawsOwned.join(", ")):'')+'</p>'+
        (pathSteps.length?'<ul>'+pathSteps.map(function(st){const has=flawsOwned.includes(st.name);return '<li><strong>#'+st.step+' '+esc(st.name)+(has?' (Active Flaw)':'')+':</strong> '+esc(st.desc)+'</li>';}).join("")+'</ul>':'')+
        '<p class="muted"><strong>Saving Throws vs Shadow:</strong> Success reduces Shadow gained by 1 (or by 2 if you succeed by 5+). Misdeeds grant Shadow automatically.</p>';
      const actions=[{label:"Close",primary:true}];
      if(canEdit&&sh.temp>0&&sh.total<sh.wis){
        actions.unshift({label:"Harden Will (−"+sh.temp+" Temp, +1 Scar)",onClick:function(){
          s.shadow=0; s.shadowScars=Number(s.shadowScars||0)+1; queueSave(); renderAll();
        }});
      }
      if(canEdit&&sh.isAnguished){
        actions.unshift({label:"Resolve Bout of Madness",danger:true,onClick:function(){
          s.shadow=0;
          const nextStep=pathSteps[flawsOwned.length];
          if(nextStep){
            s.shadowFlaws.push(nextStep.name);
            s.features.push({title:"Shadow Flaw: "+nextStep.name,kind:"virtue",desc:nextStep.desc});
          }else if(flawsOwned.length>=4){
            openModal("Succumbed to the Shadow","<p>"+esc(currentChar.name)+" already bore all 4 flaws and reached Wisdom in Shadow. Per Chapter 8, they are lost to Madness (or depart to Valinor if an Elf).</p>");
            queueSave(); renderAll(); return false;
          }
          queueSave(); renderAll();
        }});
      }
      openModal(title,body,actions);
      return;
    }else if(kind==="fellowshipPool"){
      title="Company Fellowship Pool";
      body='<p>A shared pool for the whole Company. The pool can hold <strong>1 point per hero</strong>, and the Loremaster grants +1 at story landmarks.</p>'+
        '<p><strong>Spend 1</strong> to roll an extra d20 after making a check, attack, or save (before the outcome is determined), and choose which d20 is used.</p>'+
        '<p><strong>Spend 1 to hold onto Hope:</strong> when the Company would sink into despair, treat the result as a success instead.</p>'+
        '<p class="muted">Every hero sees the same pool — spending or adding updates it for the whole table, and the event is posted to the Table Display.</p>';
      openModal(title,body);
      return;
    }else if(kind==="shadowAdv"){
      title="Shadow Saving Throw Advantage";
      body='<p>'+((s.shadowAdvantages&&s.shadowAdvantages.length)?'You have <strong>Advantage</strong> on <strong>'+esc(s.shadowAdvantages.join(", ").toUpperCase())+'</strong> saving throws against Shadow effects.':'No cultural Shadow save advantages recorded.')+'</p>';
    }else if(kind==="load"){
      const enc=getEncumbranceState();
      title="Carrying Capacity & Encumbrance";
      body='<p><strong>Current Carried Load:</strong> '+enc.totalLoad+' lb · <strong>Strength:</strong> '+enc.strScore+(enc.isDwarf?' (Dwarven <em>Make Light of Burdens</em>: limits doubled)':'')+'.</p>'+
        '<ul><li><strong>Up to '+enc.enc1+' lb (5×STR'+(enc.isDwarf?'×2':'')+'):</strong> Unencumbered.</li>'+
        '<li><strong>Over '+enc.enc1+' lb:</strong> Speed −10 ft.; Disadvantage on Athletics, Acrobatics, and Journey fatigue saves.</li>'+
        '<li><strong>Over '+enc.enc2+' lb (10×STR'+(enc.isDwarf?'×2':'')+'):</strong> Speed −20 ft.; Disadvantage on STR, DEX, and CON checks, attacks, and saves.</li></ul>';
    }else if(kind==="origin"){
      const sh=getShadowState();
      title=currentChar.name+" — Origin & Summary";
      body='<p><strong>Heroic Culture:</strong> '+esc(currentChar.culture)+(currentChar.subculture?' ('+esc(currentChar.subculture)+')':'')+'<br>'+
        '<strong>Background:</strong> '+esc(currentChar.background||"—")+'<br>'+
        '<strong>Calling:</strong> '+esc(currentChar.calling)+(s.subclass?' ('+esc(s.subclass)+')':'')+' · <strong>Level:</strong> '+Number(currentChar.level||1)+'<br>'+
        '<strong>Standard of Living:</strong> '+esc(currentChar.standard_of_living||"Common")+'<br>'+
        (s.bonds?'<strong>Distinctive Features:</strong> '+esc(s.bonds)+'<br>':'')+
        (s.shadowPath?'<strong>Shadow Path:</strong> '+esc(s.shadowPath)+(sh.scars?' ('+sh.scars+' Shadow Scar'+(sh.scars>1?'s':'')+')':'')+'<br>':'')+
        '<strong>Campaign Patron:</strong> Prince Imrahil (+1 Fellowship; spend 1 Fellowship for extra d20 on an attack).</p>';
    }else{
      body='<p>No extra details available for this item.</p>';
    }
    openModal(title,body);
  }

  const pWrap=document.getElementById("portraitWrap");
  pWrap.addEventListener("click",openPortraitModal);
  pWrap.addEventListener("dragover",function(e){e.preventDefault();});
  pWrap.addEventListener("drop",async function(e){e.preventDefault();if(!canEdit)return;const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(f){currentChar.portrait_url=await compressImageFile(f);queueSave();renderAll();}});

  const sndBtn=document.getElementById("soundToggleBtn");
  function syncSoundBtn(){const sp=sndBtn.querySelector("span");if(sp)sp.textContent=(!window.SPDice||SPDice.isSoundEnabled())?"Dice Sound: On":"Dice Sound: Off";}
  sndBtn.addEventListener("click",function(){if(window.SPDice)SPDice.setSoundEnabled(!SPDice.isSoundEnabled());syncSoundBtn();}); syncSoundBtn();

  document.getElementById("levelUpHeaderBtn").addEventListener("click",openLevelUpWizard);

  const drawer=document.getElementById("manageDrawer");
  document.getElementById("manageToggleBtn").addEventListener("click",function(){manageTab="home";drawer.hidden=false;renderManageDrawerBody();});
  document.getElementById("closeManageBtn").addEventListener("click",function(){drawer.hidden=true;});
  document.getElementById("manageBackBtn").addEventListener("click",function(){manageTab="home";renderManageDrawerBody();});
  drawer.addEventListener("click",function(e){if(e.target===drawer)drawer.hidden=true;});
  document.getElementById("manageBody").addEventListener("click",function(e){
    const btn=e.target.closest("[data-manage]"); if(!btn||!canEdit)return;
    const go=btn.dataset.manage, click=function(id){drawer.hidden=true;document.getElementById(id).click();};
    if(go==="portrait"){drawer.hidden=true;openPortraitModal();}
    else if(go==="short")click("shortRestBtn");
    else if(go==="long")click("longRestBtn");
    else if(go==="level"){drawer.hidden=true;openLevelUpWizard();}
    else if(go==="choices"){if(!changeIsWaiting()){if(mountOpts.onEditChoices)mountOpts.onEditChoices(currentChar.id);else window.location.href="create.html?edit=1&id="+encodeURIComponent(currentChar.id);}else drawer.hidden=true;}
    else if(go==="gear"){drawer.hidden=true;document.querySelector('[data-tab="inventory"]').click();if(!manageGearOpen)document.getElementById("manageGearToggleBtn").click();document.getElementById("manageGearDrawer").scrollIntoView({block:"nearest"});}
    else{manageTab=go;renderManageDrawerBody();}
  });
  document.getElementById("approvalBanner").addEventListener("click",function(e){
    const btn=e.target.closest("[data-approval]"); if(!btn||!canEdit)return;
    btn.disabled=true;
    answerChange(btn.dataset.approval).catch(function(err){openModal("Could Not Answer","<p>"+esc(err.message)+"</p>");renderAll();});
  });
  document.getElementById("manageBody").addEventListener("change",function(e){
    if(!canEdit)return;
    if(e.target.hasAttribute("data-company"))currentChar.is_active_company=e.target.checked;
    if(e.target.dataset.m)currentChar[e.target.dataset.m]=e.target.dataset.m==="level"?Number(e.target.value):e.target.value;
    if(e.target.dataset.s){
      const k=e.target.dataset.s, strKeys=["bgTheme","outlineTheme","portraitFrame","hitDie","armorProfs","weaponProfs","toolLangs","subclass","fightingStyle"];
      currentChar.sheet[k]=strKeys.includes(k)?e.target.value:(e.target.value===""?null:Number(e.target.value));
    }
    if(e.target.dataset.ab)currentChar.sheet.abilities[e.target.dataset.ab]=Number(e.target.value||10);
    queueSave(); renderAll();
  });

  document.getElementById("addCustomActionBtn").addEventListener("click",function(){
    if(!canEdit)return;
    openModal("Add Custom Action or Resource",'<div class="manage-grid"><label style="grid-column:1 / -1">Name<input id="caName" placeholder="e.g. Second Wind"></label><label>Uses per Rest<input id="caUses" type="number" min="0" max="10" value="1"></label><label>Notes<input id="caDesc"></label></div>',[
      {label:"Cancel"},{label:"Add",primary:true,onClick:function(){const n=document.getElementById("caName").value.trim();if(!n)return;currentChar.sheet.customActions.push({id:"ca-"+Date.now(),name:n,maxUses:Math.max(0,Number(document.getElementById("caUses").value||0)),used:0,desc:document.getElementById("caDesc").value.trim()});queueSave();renderAll();}}
    ]);
  });
  document.getElementById("oppAttackBtn").addEventListener("click",function(){
    const w=currentChar.sheet.inventory.find(function(i){return i.equipped&&i.category==="Weapon"&&!/\//.test(i.range||"");});
    const ab=w&&/finesse/i.test(w.properties||"")?Math.max(modOf(currentChar.sheet.abilities.str),modOf(currentChar.sheet.abilities.dex)):modOf(currentChar.sheet.abilities.str);
    executeRoll({kind:"d20",label:"Opportunity Attack ("+(w?w.name:"Unarmed")+")",bonus:ab+profBonus()+meleeAttackBonus(),weapon:w?{name:w.name,damage:w.damage||"1d6",dmgBonus:ab+meleeDamageBonus(true)+favouredDamageBonus(),keen:w.reward==="keen",fell:w.reward==="fell"}:null,roll:"attack",ability:w&&/finesse/i.test(w.properties||"")&&modOf(currentChar.sheet.abilities.dex)>modOf(currentChar.sheet.abilities.str)?"dex":"str",heavy:Boolean(w&&/heavy/i.test(w.properties||""))},"auto");
  });

  document.getElementById("manageGearToggleBtn").addEventListener("click",function(){manageGearOpen=!manageGearOpen;document.getElementById("manageGearDrawer").hidden=!manageGearOpen;});
  document.getElementById("closeManageGearBtn").addEventListener("click",function(){manageGearOpen=false;document.getElementById("manageGearDrawer").hidden=true;});
  document.getElementById("openCustomItemBtn").addEventListener("click",function(){
    if(!canEdit)return;
    openModal("Add Custom Item",'<div class="manage-grid"><label>Item Name<input id="cName"></label><label>Category<select id="cCat"><option>Gear</option><option>Weapon</option><option>Armor</option><option>Shield</option><option>Consumable</option><option>Tool</option><option>Mount</option></select></label><label>Quantity<input id="cQty" type="number" min="1" value="1"></label><label>Load (lb)<input id="cLoad" type="number" min="0" step="0.5" value="1"></label><label>Damage / AC Base<input id="cStat" placeholder="1d8 or 12"></label><label>Cost / Properties<input id="cProps" placeholder="e.g. 5 s"></label><label style="grid-column:1 / -1">Description<textarea id="cDesc" rows="2"></textarea></label></div>',[
      {label:"Cancel"},{label:"Add Item",primary:true,onClick:function(){const name=document.getElementById("cName").value.trim();if(!name)return;const cat=document.getElementById("cCat").value,stat=document.getElementById("cStat").value.trim(),item={id:"itm-"+Date.now(),name:name,category:cat,qty:Math.max(1,Number(document.getElementById("cQty").value||1)),load:Math.max(0,Number(document.getElementById("cLoad").value||0)),properties:document.getElementById("cProps").value.trim(),desc:document.getElementById("cDesc").value.trim(),equipped:false};if(cat==="Weapon")item.damage=stat||"1d6";if(cat==="Armor"||cat==="Shield")item.acBase=Number(stat)||(cat==="Shield"?2:11);currentChar.sheet.inventory.push(item);queueSave();renderAll();}}
    ]);
  });

  document.getElementById("shortRestBtn").addEventListener("click",function(){
    if(!canEdit||blockedBecauseDead())return;
    const con=modOf(currentChar.sheet.abilities.con), die=currentChar.sheet.hitDie||"1d8";
    const cal=callingSlug(), lvl=Number(currentChar.level||1), isMessenger10=cal==="messenger"&&lvl>=10;
    const healer=cal==="scholar"&&lvl>=2, healerDie=lvl>=9?8:6, healerLimit=profBonus()*2, wiseHeal=healer&&hasFeature("wise leechcraft")?Math.max(1,modOf(currentChar.sheet.abilities.wis)):0;
    let rolledHitDice=0;
    const sides=Number((die.match(/d(\d+)/)||[0,8])[1]), maxHd=hasFeature("tough as old tree");
    openModal("Take a Short Rest",
      '<p>Catch your breath and bind wounds. Roll a Hit Die (<strong>'+esc(die)+' '+fmtMod(con)+' CON</strong>'+(maxHd?' — <em>Tough as Old Tree-Roots</em> gives max '+sides:'')+'). Each roll spends one die and heals straight away. Using your own dice? Enter the number spent and HP healed.</p>'+
      '<p style="margin-top:8px"><strong id="srLeft">Hit Dice left: '+hitDiceLeft()+' / '+hitDiceTotal()+'</strong> <span class="muted" id="srResult"></span></p>'+
      '<div style="display:flex;gap:8px;align-items:center;margin-top:10px"><button type="button" id="rollHitDieBtn">Roll '+esc(die)+fmtMod(con)+'</button></div>'+
      '<div style="display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap"><label>Own dice spent <input id="srDiceInput" type="number" min="0" value="0" style="width:70px"></label><label>HP healed <input id="srHealInput" type="number" min="0" value="0" style="width:70px"></label></div>'+
      (healer?'<div class="lvl-box"><strong>Hands of a Healer (d'+healerDie+')</strong><p class="muted">Choose up to '+healerLimit+' friendly creatures who spent Hit Dice. Roll one extra d'+healerDie+' per Hit Die spent.'+(wiseHeal?' Healing Tradition adds '+wiseHeal+' HP per die.':'')+'</p><label><input id="handsSelfTarget" type="checkbox"> I receive the extra healing for my Hit Dice</label><label style="display:block;margin-top:6px">Each other ally’s Hit Dice, comma-separated<input id="handsOtherDiceByTarget" placeholder="For example: 1, 2" aria-label="Hit Dice spent by each other target"></label></div>':'')+
      '<p class="muted" style="margin-top:8px">Short rests take 8 hours while travelling (or 1 hour after 24 hours stopped). Resets Leadership, Surge of Vigour, Craft Slots, Royalty Revealed, Baruk Khazâd!, Stone-Hard'+(isMessenger10?', and reduces Exhaustion by 1 (Messenger 10th)':'')+'.</p>',
      [{label:"Cancel"},{label:"Complete Short Rest",primary:true,onClick:function(){
        const heal=Math.max(0,Number(document.getElementById("srHealInput").value||0)), dice=Math.max(0,Math.floor(Number(document.getElementById("srDiceInput").value||0))), s=currentChar.sheet;
        if(dice>hitDiceLeft()||(heal>0&&!dice)){document.getElementById("srResult").textContent=dice>hitDiceLeft()?"You do not have that many Hit Dice.":"Enter how many Hit Dice you spent.";return false;}
        let handsSelf=0,handsOthers=[],otherTargets=0;
        if(healer){
          const selfTarget=document.getElementById("handsSelfTarget").checked;
          const otherDiceText=String(document.getElementById("handsOtherDiceByTarget").value||"").trim();
          if(otherDiceText){
            handsOthers=otherDiceText.split(",").map(function(x){return Number(x.trim());});
            if(handsOthers.some(function(n){return !Number.isInteger(n)||n<1||n>20;})){document.getElementById("srResult").textContent="Enter 1 to 20 Hit Dice for each ally, separated by commas.";return false;}
          }
          otherTargets=handsOthers.length;
          handsSelf=selfTarget?rolledHitDice+dice:0;
          if(otherTargets+(selfTarget?1:0)>healerLimit){document.getElementById("srResult").textContent="Hands of a Healer can target up to "+healerLimit+" creatures.";return false;}
          if(selfTarget&&!handsSelf){document.getElementById("srResult").textContent="You must spend at least one Hit Die to receive the extra healing.";return false;}
        }
        spendHitDice(dice);
        s.resourceUses.leadership=0; s.resourceUses.surge=0; s.resourceUses.craftSlots=0;
        s.resourceUses.baruk=0; s.resourceUses.stoneHard=0; s.resourceUses.royalty=0;
        s.resourceUses.challenge=0; s.resourceUses.brightBlade=0; s.resourceUses.rumour=0;
        if(cal==="scholar"&&lvl>=5)s.resourceUses.rhymes=0;
        s.situations={}; nextBoost=null;
        if(isMessenger10)s.exhaustion=Math.max(0,Number(s.exhaustion||0)-1);
        if(heal)s.currentHp=Math.min(maxHpNow(),Number(s.currentHp||0)+heal);
        if(handsSelf||handsOthers.length){
          const rollHealerDice=function(count){let total=0;const rolls=[];for(let i=0;i<count;i++){const r=Math.floor(Math.random()*healerDie)+1;rolls.push(r);total+=r+wiseHeal;}return{total:total,rolls:rolls};};
          const own=rollHealerDice(handsSelf), otherResults=[];
          handsOthers.forEach(function(count){otherResults.push(rollHealerDice(count));});
          const otherTotal=otherResults.reduce(function(total,result){return total+result.total;},0);
          const otherRolls=otherResults.reduce(function(all,result){return all.concat(result.rolls);},[]);
          const rolls=own.rolls.concat(otherRolls), details=[];
          if(handsSelf)details.push("You regain "+own.total+" extra HP ["+own.rolls.join("+")+"]");
          otherResults.forEach(function(result,index){details.push("Ally "+(index+1)+" regains "+result.total+" extra HP ["+result.rolls.join("+")+"]");});
          s.currentHp=Math.min(maxHpNow(),Number(s.currentHp||0)+own.total);
          if(window.SPDice&&rolls.length)SPDice.rollVisual(rolls.map(function(v){return{sides:healerDie,value:v,kept:true};}));
          showRollToast("Hands of a Healer",own.total+otherTotal,details.join("; ")+(wiseHeal?" · Includes +"+wiseHeal+" per die from Healing Tradition.":""));
        }
        queueSave(); renderAll();
      }}]
    );
    document.getElementById("rollHitDieBtn").addEventListener("click",function(){
      if(!hitDiceLeft()){document.getElementById("srResult").textContent="No Hit Dice left.";return;}
      const r=maxHd?sides:(Math.floor(Math.random()*sides)+1), heal=Math.max(0,r+con);
      if(window.SPDice)SPDice.rollVisual([{sides:sides,value:r,kept:true}]);
      spendHitDice(1);
      rolledHitDice++;
      currentChar.sheet.currentHp=Math.min(maxHpNow(),Number(currentChar.sheet.currentHp||0)+heal);
      queueSave();renderAll();
      document.getElementById("srLeft").textContent="Hit Dice left: "+hitDiceLeft()+" / "+hitDiceTotal();
      document.getElementById("srResult").textContent="Rolled "+r+", healed "+heal+".";
    });
  });

  document.getElementById("longRestBtn").addEventListener("click",function(){
    if(!canEdit||blockedBecauseDead())return;
    const s=currentChar.sheet, exh=Number(s.exhaustion||0);
    openModal("Take a Long Rest",
      '<p>Only available in a sheltered safe place (not on the road). Restores:</p><ul><li><strong>Hit Points</strong> to Maximum ('+Number(s.maxHp||9)+')</li><li><strong>Hit Dice</strong>: up to '+Math.max(1,Math.floor(hitDiceTotal()/2))+' spent dice return (half your total, at least 1)</li><li><strong>Exhaustion</strong> reduced by 1 ('+exh+' → '+Math.max(0,exh-1)+')</li><li>All Crafts, Virtues, and Calling resources reset.</li></ul>',
      [{label:"Cancel"},{label:"Complete Long Rest",primary:true,onClick:function(){
        s.exhaustion=Math.max(0,exh-1); s.currentHp=maxHpNow(); s.tempHp=0;
        s.hitDiceSpent=Math.max(0,Number(s.hitDiceSpent||0)-Math.max(1,Math.floor(hitDiceTotal()/2))); s.resourceUses={};
        (s.customActions||[]).forEach(function(ca){ca.used=0;}); s.situations={}; nextBoost=null; queueSave(); renderAll();
      }}]
    );
  });

  document.getElementById("situationBar").addEventListener("change",function(e){
    const box=e.target.closest("[data-situation]"); if(!box||!canEdit)return;
    setSituation(box.dataset.situation,box.checked);queueSave();renderAll();
  });
  document.getElementById("inspirationBtn").addEventListener("click",function(e){e.stopPropagation();if(!canEdit)return;currentChar.sheet.inspiration=!currentChar.sheet.inspiration;queueSave();renderAll();});
  function hpAmount(){return Math.max(1,Math.floor(Number(document.getElementById("hpDeltaInput").value||1)));}
  document.getElementById("healBtn").addEventListener("click",function(){if(!canEdit)return;healHero(hpAmount());});
  document.getElementById("dmgBtn").addEventListener("click",function(){
    if(!canEdit)return;
    const crit=document.getElementById("critHitToggle"), critical=crit.checked;
    crit.checked=false; damageHero(hpAmount(),critical);
  });
  document.getElementById("exhUpBtn").addEventListener("click",function(){if(!canEdit)return;currentChar.sheet.exhaustion=Math.min(6,Number(currentChar.sheet.exhaustion||0)+1);queueSave();renderAll();});
  document.getElementById("exhDownBtn").addEventListener("click",function(){if(!canEdit)return;currentChar.sheet.exhaustion=Math.max(0,Number(currentChar.sheet.exhaustion||0)-1);queueSave();renderAll();});
  document.getElementById("shadUpBtn").addEventListener("click",function(){
    if(!canEdit)return;
    const wis=Math.max(1,Number(currentChar.sheet.abilities.wis||10)), scars=Number(currentChar.sheet.shadowScars||0);
    const maxTemp=Math.max(0,wis-scars);
    currentChar.sheet.shadow=Math.min(maxTemp,Number(currentChar.sheet.shadow||0)+1);
    queueSave();renderAll();
  });
  document.getElementById("shadDownBtn").addEventListener("click",function(){if(!canEdit)return;currentChar.sheet.shadow=Math.max(0,Number(currentChar.sheet.shadow||0)-1);queueSave();renderAll();});

  document.querySelector(".tabs").addEventListener("click",function(e){
    const btn=e.target.closest("[data-tab]"); if(!btn)return;
    document.querySelectorAll(".tabs button").forEach(function(b){b.setAttribute("aria-pressed",String(b===btn));});
    document.querySelectorAll(".tab-panel").forEach(function(p){p.hidden=p.id!=="tab-"+btn.dataset.tab;});
  });
  document.getElementById("actionFilterTabs").addEventListener("click",function(e){const b=e.target.closest("[data-af]");if(!b)return;actionFilter=b.dataset.af;document.querySelectorAll("#actionFilterTabs button").forEach(function(x){x.setAttribute("aria-pressed",String(x===b));});renderAll();});
  document.getElementById("invFilterTabs").addEventListener("click",function(e){const b=e.target.closest("[data-if]");if(!b)return;invFilter=b.dataset.if;document.querySelectorAll("#invFilterTabs button").forEach(function(x){x.setAttribute("aria-pressed",String(x===b));});renderAll();});
  document.getElementById("featFilterTabs").addEventListener("click",function(e){const b=e.target.closest("[data-ff]");if(!b)return;featFilter=b.dataset.ff;document.querySelectorAll("#featFilterTabs button").forEach(function(x){x.setAttribute("aria-pressed",String(x===b));});renderAll();});
  document.getElementById("bgSubTabs").addEventListener("click",function(e){
    const b=e.target.closest("[data-bf]"); if(!b)return; bgSub=b.dataset.bf;
    document.querySelectorAll("#bgSubTabs button").forEach(function(x){x.setAttribute("aria-pressed",String(x===b));});
    document.getElementById("bgBlockJourney").hidden=bgSub!=="journey"; document.getElementById("bgBlockShadow").hidden=bgSub!=="shadow"; document.getElementById("bgBlockNotes").hidden=bgSub!=="notes";
  });

  function startInlineHpEdit(which){
    if(!canEdit||!currentChar)return;
    const s=currentChar.sheet, rawMax=Number(s.maxHp||9), exh=Math.max(0,Math.min(6,Number(s.exhaustion||0)));
    const effMax=exh>=4?Math.max(1,Math.floor(rawMax/2)):rawMax;
    const targetEl=document.getElementById(which==="temp"?"tempHpVal":"curHpVal");
    if(!targetEl||targetEl.querySelector("input"))return;
    const curVal=which==="temp"?Number(s.tempHp||0):Number(s.currentHp??effMax);
    const input=document.createElement("input");
    input.type="number"; input.min="0";
    if(which==="current")input.max=String(effMax);
    input.value=String(curVal);
    input.className="hp-inline-input";
    input.setAttribute("aria-label",which==="temp"?"Temporary HP":"Current HP");
    targetEl.replaceChildren(input);
    input.focus(); input.select();
    let done=false;
    function commit(save){
      if(done)return; done=true;
      if(save&&input.value.trim()!==""){
        const parsed=Math.max(0,Math.floor(Number(input.value)));
        if(Number.isFinite(parsed)){
          if(which==="temp")s.tempHp=parsed;
          else s.currentHp=Math.min(effMax,parsed);
          queueSave();
        }
      }
      renderAll();
    }
    input.addEventListener("keydown",function(ev){
      if(ev.key==="Enter"){ev.preventDefault();commit(true);}
      else if(ev.key==="Escape"){ev.preventDefault();commit(false);}
    });
    input.addEventListener("blur",function(){commit(true);});
  }

  document.getElementById("sheetMain").addEventListener("click",function(e){
    document.getElementById("rollCtxMenu").hidden=true;
    const manageOpenNow=!drawer.hidden;
    if(e.target.id==="initiativeBtn"){executeRoll(initiativeSpec(),"auto");return;}
    const saveLbl=e.target.closest("[data-save-key]");
    if(saveLbl&&manageOpenNow&&isLoremaster()){const k=saveLbl.dataset.saveKey;currentChar.sheet.savingThrows[k]=!currentChar.sheet.savingThrows[k];queueSave();renderAll();return;}
    const togSkill=e.target.closest("[data-toggle-skill]");
    if(togSkill&&manageOpenNow&&isLoremaster()){
      const k=togSkill.dataset.toggleSkill, isExp=currentChar.sheet.expertise.includes(k), isProf=Boolean(currentChar.sheet.skills[k]);
      if(!isProf&&!isExp)currentChar.sheet.skills[k]=true;
      else if(isProf&&!isExp)currentChar.sheet.expertise.push(k);
      else{currentChar.sheet.skills[k]=false;currentChar.sheet.expertise=currentChar.sheet.expertise.filter(function(x){return x!==k;});}
      queueSave();renderAll();return;
    }
    const rollEl=e.target.closest("[data-roll-spec]");
    if(rollEl){const spec=JSON.parse(rollEl.dataset.rollSpec);if(spec.sneakEligible)spec.sneak=document.getElementById("sneakToggle").checked;if(spec.roll==="attack")startAttackRoll(spec);else executeRoll(spec,"auto");return;}
    const itemInfo=e.target.closest("[data-item-info]"); if(itemInfo){openItemModal(itemInfo.dataset.itemInfo);return;}
    const editHpEl=e.target.closest("[data-edit-hp]");
    if(editHpEl&&canEdit){startInlineHpEdit(editHpEl.dataset.editHp);return;}
    const inspEl=e.target.closest("[data-inspect]"); if(inspEl){inspectStat(inspEl.dataset.inspect);return;}
    const useCa=e.target.closest("[data-use-ca]");
    if(useCa&&canEdit){const ca=currentChar.sheet.customActions.find(function(x){return x.id===useCa.dataset.useCa;});if(ca){ca.used=useCa.parentElement.querySelectorAll("input:checked").length;queueSave();}return;}
    const delCa=e.target.closest("[data-del-ca]"); if(delCa&&canEdit){currentChar.sheet.customActions=currentChar.sheet.customActions.filter(function(x){return x.id!==delCa.dataset.delCa;});queueSave();renderAll();return;}
    const eqBtn=e.target.closest("[data-equip-id]");
    if(eqBtn&&canEdit){
      const item=currentChar.sheet.inventory.find(function(i){return i.id===eqBtn.dataset.equipId;});
      if(item){if(!item.equipped&&item.category==="Armor")currentChar.sheet.inventory.forEach(function(i){if(i.category==="Armor")i.equipped=false;});item.equipped=!item.equipped;queueSave();renderAll();}
      return;
    }
    const delFeat=e.target.closest("[data-del-feat]"); if(delFeat&&isLoremaster()){currentChar.sheet.features.splice(Number(delFeat.dataset.delFeat),1);queueSave();renderAll();}
  });

  document.getElementById("sheetMain").addEventListener("contextmenu",function(e){
    let spec=null;
    if(e.target.id==="initiativeBtn")spec=initiativeSpec();
    else{const rollEl=e.target.closest("[data-roll-spec]");if(rollEl)spec=JSON.parse(rollEl.dataset.rollSpec);}
    if(!spec||spec.kind!=="d20")return;
    e.preventDefault(); pendingCtxRoll=spec;
    const menu=document.getElementById("rollCtxMenu"); menu.hidden=false;
    menu.style.left=Math.min(window.innerWidth-205,e.clientX)+"px";
    menu.style.top=Math.min(window.innerHeight-135,e.clientY)+"px";
  });
  document.getElementById("rollCtxMenu").addEventListener("click",function(e){const b=e.target.closest("[data-ctx-mode]");if(!b||!pendingCtxRoll)return;executeRoll(pendingCtxRoll,b.dataset.ctxMode);pendingCtxRoll=null;this.hidden=true;});
  const onDocClick=function(e){const menu=document.getElementById("rollCtxMenu");if(menu&&!e.target.closest("#rollCtxMenu"))menu.hidden=true;};
  document.addEventListener("click",onDocClick);

  document.getElementById("gearSearch").addEventListener("input",renderGearBrowser);
  document.getElementById("manageGearDrawer").addEventListener("click",function(e){
    const cat=e.target.closest("[data-gear-cat]"), buy=e.target.closest("[data-gear-buy]"), add=e.target.closest("[data-gear-add]");
    if(cat){gearCategory=cat.dataset.gearCat;document.getElementById("gearSearch").value="";document.getElementById("gearResults").scrollTop=0;renderGearBrowser();}
    else if(buy)handleGearAdd(buy.dataset.gearBuy,true);
    else if(add)handleGearAdd(add.dataset.gearAdd,false);
  });

  document.getElementById("addFeatBtn").addEventListener("click",function(){
    if(!isLoremaster())return;
    const t=document.getElementById("newFeatTitle").value.trim(), d=document.getElementById("newFeatDesc").value.trim(), k=document.getElementById("newFeatKind").value;
    if(!t)return;
    currentChar.sheet.features.push({title:t,kind:k,desc:d});
    document.getElementById("newFeatTitle").value=""; document.getElementById("newFeatDesc").value=""; queueSave(); renderAll();
  });

  ["shadowPathInput","bondsInput","mountNameInput","mountConInput","daysMountedInput","dutyGuideInput","dutyScoutInput","dutyLookoutInput","dutyHunterInput","charNotesInput"].forEach(function(id){
    document.getElementById(id).addEventListener("change",function(){
      if(!canEdit)return;
      const s=currentChar.sheet;
      s.shadowPath=document.getElementById("shadowPathInput").value.trim(); s.bonds=document.getElementById("bondsInput").value.trim();
      s.mount={name:document.getElementById("mountNameInput").value.trim(),conMod:Number(document.getElementById("mountConInput").value||0),daysMounted:Number(document.getElementById("daysMountedInput").value||0)};
      s.dutyBonuses={guide:Number(document.getElementById("dutyGuideInput").value||0),scout:Number(document.getElementById("dutyScoutInput").value||0),lookout:Number(document.getElementById("dutyLookoutInput").value||0),hunter:Number(document.getElementById("dutyHunterInput").value||0)};
      s.notes=document.getElementById("charNotesInput").value; queueSave();
    });
  });

  document.getElementById("closeToastBtn").addEventListener("click",function(){document.getElementById("rollToast").hidden=true;});
  document.getElementById("sheetModal").addEventListener("click",function(e){if(e.target===this)closeModal();});

  function bindFallbackHubLinks(container){
    if(!mountOpts.onBackToCompany)return;
    container.querySelectorAll('a[href="hub.html"]').forEach(function(link){
      link.addEventListener("click",function(e){e.preventDefault();mountOpts.onBackToCompany();});
    });
  }

  async function boot(){
    session=await STORE.getSession();
    if(disposed)return;
    const loadingBox=document.getElementById("loadingBox");
    if(!session){loadingBox.innerHTML='<div class="panel carved">Please <a class="nav-btn primary" href="hub.html">Sign In at Campaign Hub</a> first.</div>';bindFallbackHubLinks(loadingBox);return;}
    const params=new URLSearchParams(window.location.search);
    const wantedId=mountOpts.characterId!==undefined?mountOpts.characterId:params.get("id");
    const list=await STORE.listCharacters();
    if(disposed)return;
    currentChar=(wantedId&&list.find(function(c){return c.id===wantedId;}))||list.find(function(c){return c.owner_id===session.userId;})||list[0]||null;
    if(!currentChar){loadingBox.innerHTML='<div class="panel carved">No character found yet. <a class="nav-btn primary" href="hub.html">Return to Campaign Hub</a> to create one.</div>';bindFallbackHubLinks(loadingBox);return;}
    canEdit=currentChar.owner_id===session.userId||session.role==="lorekeeper";
    savedRequest=((currentChar.sheet||{}).pendingChange||{}).at||"";
    loadingBox.hidden=true; document.getElementById("sheetMain").hidden=false;
    renderAll();
  }
  boot().catch(function(err){if(!disposed){const lb=document.getElementById("loadingBox");if(lb)lb.innerHTML='<div class="panel carved">Could not load sheet: '+esc(err.message)+'</div>';}});
  return function cleanup(){
    disposed=true;
    clearTimeout(saveTimer);
    clearTimeout(pendingReqTimer);
    document.removeEventListener("click",onDocClick);
    document.querySelectorAll('canvas[style*="z-index:3500"]').forEach(function(el){if(el.parentNode)el.parentNode.removeChild(el);});
  };
  }
  window.SPMountSheet = mountSheet;
  if(!window.__SP_DEFER_AUTO_MOUNT__){
    mountSheet();
  }
})();
