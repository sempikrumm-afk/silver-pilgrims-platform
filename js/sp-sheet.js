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
    "Attack":"Make one melee or ranged weapon attack (or more with Extra Attack). You may replace an attack with Grapple or Shove.",
    "Dash":"Gain extra movement this turn equal to your current Speed (after Exhaustion or Long Stride modifiers).",
    "Disengage":"Your movement doesn’t provoke Opportunity Attacks for the rest of this turn.",
    "Dodge":"Until your next turn, attacks against you have Disadvantage (if seen) and you make DEX saves with Advantage.",
    "Grapple":"Use Athletics (or target STR/DEX save vs DC 8 + Prof + STR) to seize a creature (its speed becomes 0).",
    "Help":"Aid an ally, granting Advantage on their next ability check or attack roll against a foe within 5 ft.",
    "Hide":"Make a DEX (Stealth) check while out of sight to become Hidden, granting Advantage on your next attack.",
    "Improvise":"Attempt a stunt not covered by standard actions—the Lorekeeper calls for a check if needed.",
    "Influence":"Use Persuasion, Deception, Intimidation, or Insight to sway a creature’s attitude or actions.",
    "Ready":"Prepare an action as a Reaction when a stated trigger occurs before your next turn.",
    "Search":"Focus on finding something hidden using Wisdom (Perception) or Intelligence (Investigation).",
    "Shove":"Push a creature within 5 ft back 5 ft or knock it Prone (Athletics / STR save DC 8 + Prof + STR).",
    "Study":"Make an Intelligence check (Old Lore, Investigation, Nature, Medicine) to recall lore or study a foe.",
    "Utilize":"Use an object, light a lantern, apply Athelas, or draw a draught."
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
    "keen":"Keen (Reward): Scores a Critical Hit on a d20 roll of 19 or 20!",
    "fell":"Fell (Reward): Roll two additional weapon damage dice on a Critical Hit!",
    "grievous":"Grievous (Reward): +1 bonus to damage rolls with this weapon."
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
  function callingSlug(){return String(currentChar.calling||"").toLowerCase().replace(/\s+/g,"-");}

  function ensureSheetDefaults(char){
    const starter=SPStore.createStarterCharacter();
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
    char.sheet.resourceUses=char.sheet.resourceUses&&typeof char.sheet.resourceUses==="object"?char.sheet.resourceUses:{};
    char.sheet.proficiencySources=char.sheet.proficiencySources&&typeof char.sheet.proficiencySources==="object"?char.sheet.proficiencySources:{};
    char.sheet.mount=Object.assign({name:"",conMod:0,daysMounted:0},char.sheet.mount||{});
    char.sheet.dutyBonuses=Object.assign({guide:0,scout:0,lookout:0,hunter:0},char.sheet.dutyBonuses||{});
    if(char.sheet.bgTheme==="shire-vellum")char.sheet.bgTheme="shire-hearth";
    char.sheet.bgTheme=char.sheet.bgTheme||"mirkwood-night";
    char.sheet.outlineTheme=char.sheet.outlineTheme||"lorien-gold";
    char.sheet.portraitFrame=char.sheet.portraitFrame||"silver-ring";
    char.sheet.portraitCrop=Object.assign({scale:1,x:50,y:50},char.sheet.portraitCrop||{});
    char.sheet.hitDie=char.sheet.hitDie||"1d8";
    return char;
  }

  function computeAc(){
    const s=currentChar.sheet, cal=callingSlug();
    if(s.acOverride!=null&&s.acOverride!==""&&Number.isFinite(Number(s.acOverride))){
      return{ac:Number(s.acOverride),note:"Manual override",breakdown:"Manual AC override: "+Number(s.acOverride)};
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
    const eff=exh>=5?0:exh>=2?Math.floor(base/2):base;
    return{base:base,eff:eff};
  }

  function queueSave(){
    if(!canEdit)return;
    document.getElementById("saveStatus").textContent="Saving…";
    clearTimeout(saveTimer);
    saveTimer=setTimeout(async function(){
      try{currentChar.sheet.ac=computeAc().ac;await SPStore.saveCharacter(currentChar);document.getElementById("saveStatus").textContent="Saved";}
      catch(_){document.getElementById("saveStatus").textContent="Save error";}
    },350);
  }

  function executeRoll(spec,mode){
    if(spec.kind==="d20"){
      const r1=Math.floor(Math.random()*20)+1, r2=Math.floor(Math.random()*20)+1;
      const kept=mode==="adv"?Math.max(r1,r2):mode==="dis"?Math.min(r1,r2):r1;
      const critMin=(spec.weapon&&spec.weapon.keen)?19:20;
      const isCrit=Boolean(spec.weapon&&kept>=critMin), isFumble=kept===1;
      const total=kept+Number(spec.bonus||0);
      const diceVis=mode==="normal"?[{sides:20,value:r1,kept:true,crit:isCrit}]:[{sides:20,value:r1,kept:r1===kept,crit:isCrit&&r1===kept},{sides:20,value:r2,kept:r2===kept,crit:isCrit&&r2===kept}];
      if(window.SPDice)SPDice.rollVisual(diceVis);
      pendingCritWeapon=isCrit?spec.weapon:null;
      const detail=(mode==="normal"?"d20 ("+r1+")":(mode==="adv"?"Advantage ["+r1+", "+r2+"] → "+kept:"Disadvantage ["+r1+", "+r2+"] → "+kept))+" "+fmtMod(Number(spec.bonus||0));
      const extraHtml=isCrit&&spec.weapon?'<button type="button" class="primary" id="rollCritDmgBtn">Roll Critical Damage (2× Dice)</button>':"";
      showRollToast(spec.label,total,detail,isCrit?"CRITICAL HIT!":isFumble?"Nat 1":"",extraHtml);
      if(isCrit&&spec.weapon){
        document.getElementById("rollCritDmgBtn").addEventListener("click",function(){
          executeRoll({kind:"damage",label:spec.weapon.name+" Critical Damage",dice:spec.weapon.damage,bonus:spec.weapon.dmgBonus,sneak:document.getElementById("sneakToggle").checked,crit:true,fell:spec.weapon.fell},"normal");
        });
      }
    }else if(spec.kind==="damage"){
      const useCrit=Boolean(spec.crit||(spec.weaponName&&pendingCritWeapon&&pendingCritWeapon.name===spec.weaponName));
      const fellBonus=(useCrit&&(spec.fell||(pendingCritWeapon&&pendingCritWeapon.fell)))?2:0;
      if(useCrit)pendingCritWeapon=null;
      const m=String(spec.dice||"1d6").trim().match(/^(\d+)d(\d+)$/i);
      const baseCount=m?Math.min(12,Number(m[1])):1, count=(useCrit?baseCount*2:baseCount)+fellBonus, sides=m?Math.min(100,Number(m[2])):6;
      const rolls=[], vis=[];
      for(let i=0;i<count;i++){const v=Math.floor(Math.random()*sides)+1;rolls.push(v);vis.push({sides:sides,value:v,kept:true,crit:useCrit});}
      let sneakSum=0, sneakRolls=[];
      const sdCount=computeSneakDice();
      if(spec.sneak&&sdCount>0){
        const sd=sdCount*(useCrit?2:1);
        for(let i=0;i<sd;i++){const sv=Math.floor(Math.random()*6)+1;sneakRolls.push(sv);sneakSum+=sv;vis.push({sides:6,value:sv,kept:true,crit:useCrit});}
      }
      if(window.SPDice)SPDice.rollVisual(vis);
      const total=rolls.reduce(function(a,b){return a+b;},0)+Number(spec.bonus||0)+sneakSum;
      const detail=count+"d"+sides+" ["+rolls.join("+")+"] "+fmtMod(Number(spec.bonus||0))+(fellBonus?" (incl. +2 Fell dice)":"")+(spec.sneak&&sdCount?" + Sneak ["+sneakRolls.join("+")+"]":"");
      showRollToast(spec.label+(useCrit?" (Critical)":""),total,detail,useCrit?"CRITICAL DMG!":"","");
    }
  }

  function showRollToast(title,total,breakdown,tagText,extraHtml){
    document.getElementById("rollTitle").innerHTML=esc(currentChar.name+" · "+title)+(tagText?'<span class="crit-tag">'+esc(tagText)+'</span>':'');
    document.getElementById("rollTotal").textContent=String(total);
    document.getElementById("rollBreakdown").textContent=breakdown;
    document.getElementById("rollExtraAction").innerHTML=extraHtml||"";
    document.getElementById("rollToast").hidden=false;
    SPStore.postTableEvent("roll",{character:currentChar.name,title:title,total:total,breakdown:breakdown}).catch(function(){});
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

  /* GUIDED LEVEL-UP WIZARD (LEVEL 1 -> 10) */
  function openLevelUpWizard(){
    if(!canEdit)return;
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
    const availVirtues=allVirtues.filter(function(v){return v.id==="prowess"||!takenFeatNames.has(("virtue: "+v.name).toLowerCase());});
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
        '<select id="wizSubclassSel" style="margin-top:6px">'+scObj.options.map(function(o){return '<option value="'+o.id+'">'+esc(o.name)+'</option>';}).join("")+'</select>'+
        '<div id="wizSubPreview" class="muted" style="margin-top:6px"></div></div>';
    }
    if(ch.includes("subclassFeature")&&RULES.SUBCLASSES[cal]&&s.subclass){
      const picked=RULES.SUBCLASSES[cal].options.find(function(o){return o.id===s.subclass;});
      if(picked&&picked.lvl7)html+='<div class="lvl-box"><strong>'+esc(picked.name)+' Feature (Level 7)</strong>'+picked.lvl7.map(function(f){return '<div class="muted" style="margin-top:4px"><strong>'+esc(f.title)+':</strong> '+esc(f.desc)+'</div>';}).join("")+'</div>';
    }
    if(ch.includes("fightingStyle")){
      html+='<div class="lvl-box"><strong>Choose Fighting Style</strong><select id="wizStyleSel" style="margin-top:6px">'+
        (RULES.FIGHTING_STYLES||[]).map(function(fs){return '<option value="'+fs.id+'">'+esc(fs.name)+' — '+esc(fs.desc)+'</option>';}).join("")+'</select></div>';
    }
    if(cal==="warden"&&[6,10].includes(nextLvl)){
      html+='<div class="lvl-box"><strong>Additional Favoured Foe</strong><select id="wizFoeSel" style="margin-top:6px"><option>Orcs</option><option>Evil Men</option><option>Beasts</option><option>Spiders / Monstrosities</option><option>Trolls / Giants</option><option>Undead</option></select></div>';
    }
    if(cal==="warden"&&[4,6,8,10].includes(nextLvl)){
      html+='<div class="lvl-box"><strong>Additional Warded Land</strong><input id="wizLandIn" style="margin-top:6px" placeholder="e.g. Cardolan, Eregion, Rhudaur, Rohan"></div>';
    }
    if(ch.includes("craftOrVirtue")){
      html+='<div class="lvl-box"><strong>Choose Virtue OR Craft (+1 Craft Slot)</strong>'+
        '<select id="wizCvMode" style="margin-top:6px"><option value="virtue">Take a Virtue</option><option value="craft">Learn a Craft (+1 Craft Slot)</option></select></div>';
    }
    if(ch.includes("virtue")||ch.includes("craftOrVirtue")){
      html+='<div class="lvl-box" id="wizVirtueBox"><strong>Select Virtue</strong>'+
        '<select id="wizVirtueSel" style="margin-top:6px">'+availVirtues.map(function(v){return '<option value="'+v.id+'">'+esc(v.name)+'</option>';}).join("")+'</select>'+
        '<div id="wizVirtueDesc" class="muted" style="margin-top:5px"></div>'+
        '<div class="manage-grid" style="margin-top:8px"><label>Ability +1<select id="wizVAbi1"></select></label><label id="wizVAbi2Wrap" hidden>2nd Ability +1<select id="wizVAbi2"></select></label></div>'+
        '<div id="wizVirtueExtra" style="margin-top:8px"></div></div>';
    }
    if((ch.includes("craft")||ch.includes("craftOrVirtue"))&&availCrafts.length){
      html+='<div class="lvl-box" id="wizCraftBox" '+(ch.includes("craftOrVirtue")?'hidden':'')+'><strong>Learn a Craft</strong>'+
        '<select id="wizCraftSel" style="margin-top:6px">'+availCrafts.map(function(cr){return '<option value="'+cr.id+'">'+esc(cr.name)+' — '+esc(cr.desc)+'</option>';}).join("")+'</select></div>';
    }
    if(ch.includes("expertise2")){
      const profSkills=(DATA.SKILLS||[]).filter(function(sk){return s.skills[sk[0]]&&!s.expertise.includes(sk[0]);});
      html+='<div class="lvl-box"><strong>Choose 2 Expertise Skills</strong><div class="manage-grid" style="margin-top:6px">'+
        '<select id="wizExp1">'+profSkills.map(function(sk){return '<option value="'+sk[0]+'">'+sk[2]+'</option>';}).join("")+'</select>'+
        '<select id="wizExp2">'+profSkills.map(function(sk,i){return '<option value="'+sk[0]+'"'+(i===1?' selected':'')+'>'+sk[2]+'</option>';}).join("")+'</select></div></div>';
    }
    if(ch.includes("reward")){
      const gear=s.inventory.filter(function(i){return ["Weapon","Armor","Shield"].includes(i.category);});
      html+='<div class="lvl-box"><strong>Choose a Reward (Level '+nextLvl+')</strong>'+
        '<p class="muted" style="margin:3px 0">Upgrade a piece of war gear in your inventory.</p>'+
        '<div class="manage-grid" style="margin-top:6px"><label>Reward<select id="wizRewardSel">'+(RULES.REWARDS||[]).map(function(r){return '<option value="'+r.id+'">'+esc(r.name)+' ('+r.target+')</option>';}).join("")+'</select></label>'+
        '<label>Apply to Item<select id="wizRewardItemSel">'+(gear.length?gear.map(function(g){return '<option value="'+esc(g.id)+'">'+esc(g.name)+' ('+g.category+')</option>';}).join(""):'<option value="">No eligible item yet</option>')+'</select></label></div>'+
        '<div id="wizRewardDesc" class="muted" style="margin-top:5px"></div></div>';
    }

    openModal("Level Up — "+currentChar.name+" (Level "+nextLvl+")", html, [
      {label:"Cancel"},
      {label:"Confirm Level "+nextLvl, primary:true, onClick:function(){
        const hpGain=Math.max(1,Number(document.getElementById("wizHpGain").value||1));
        currentChar.level=nextLvl;
        s.maxHp=Number(s.maxHp||9)+hpGain; s.currentHp=Number(s.currentHp||0)+hpGain;
        (prog.features||[]).forEach(function(f){s.features.push({title:f.title,kind:"calling",desc:f.desc});});

        const subSel=document.getElementById("wizSubclassSel");
        if(subSel){
          s.subclass=subSel.value;
          const obj=RULES.SUBCLASSES[cal].options.find(function(o){return o.id===s.subclass;});
          if(obj&&obj.lvl3)obj.lvl3.forEach(function(f){s.features.push({title:obj.name+": "+f.title,kind:"calling",desc:f.desc});});
          if(cal==="champion"&&s.subclass==="slayer"){s.maxHp+=3;s.currentHp+=3;}
          if(cal==="champion"&&s.subclass==="sharp-shooter"){s.skills.perception=true;s.proficiencySources["skill:perception"]="Sharp-Shooter (Lv 3)";}
          if(cal==="warden"&&s.subclass==="forayer"){s.skills.stealth=true;s.proficiencySources["skill:stealth"]="Forayer Oath (Lv 3)";}
          if(cal==="warden"&&s.subclass==="hunter"){s.skills.hunting=true;s.proficiencySources["skill:hunting"]="Hunter Oath (Lv 3)";}
        }
        if(ch.includes("subclassFeature")&&RULES.SUBCLASSES[cal]&&s.subclass){
          const obj=RULES.SUBCLASSES[cal].options.find(function(o){return o.id===s.subclass;});
          if(obj&&obj.lvl7)obj.lvl7.forEach(function(f){s.features.push({title:obj.name+": "+f.title,kind:"calling",desc:f.desc});});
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
            const extraSave=document.getElementById("wizConfSaveSel");
            if(extraSave){s.savingThrows[extraSave.value]=true;s.proficiencySources["save:"+extraSave.value]="Virtue: Confidence";}
            const extraSkill=document.getElementById("wizMastSkillSel");
            if(extraSkill){s.skills[extraSkill.value]=true;s.proficiencySources["skill:"+extraSkill.value]="Virtue: Mastery";}
            const extraExp=document.getElementById("wizMastExpSel");
            if(extraExp&&!s.expertise.includes(extraExp.value))s.expertise.push(extraExp.value);
            s.features.push({title:"Virtue: "+v.name,kind:"virtue",desc:v.desc});
          }
        }else if((ch.includes("craft")||ch.includes("craftOrVirtue"))&&document.getElementById("wizCraftSel")){
          const crId=document.getElementById("wizCraftSel").value, cr=DATA.CRAFTS.find(function(x){return x.id===crId;});
          if(cr){s.craftSlots=Number(s.craftSlots||0)+1;s.crafts.push({id:cr.id,name:cr.name,desc:cr.desc});s.features.push({title:"Craft: "+cr.name,kind:"calling",desc:cr.desc});}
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
      const updSub=function(){const o=RULES.SUBCLASSES[cal].options.find(function(x){return x.id===subSel.value;});document.getElementById("wizSubPreview").innerHTML=o&&o.lvl3?o.lvl3.map(function(f){return "<strong>"+esc(f.title)+":</strong> "+esc(f.desc);}).join("<br>"):"";};
      subSel.addEventListener("change",updSub); updSub();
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
        document.getElementById("wizVirtueDesc").textContent=v.desc;
        const aList=(v.asi&&v.asi.length)?v.asi:["str","dex","con","int","wis","cha"];
        document.getElementById("wizVAbi1").innerHTML=aList.map(function(k){return '<option value="'+k+'">'+k.toUpperCase()+'</option>';}).join("");
        document.getElementById("wizVAbi2Wrap").hidden=!v.prowess;
        if(v.prowess)document.getElementById("wizVAbi2").innerHTML=["str","dex","con","int","wis","cha"].map(function(k){return '<option value="'+k+'">'+k.toUpperCase()+'</option>';}).join("");
        const ex=document.getElementById("wizVirtueExtra");
        if(v.id==="confidence"){
          ex.innerHTML='<label>Saving Throw Proficiency<select id="wizConfSaveSel"><option value="int">INT</option><option value="wis">WIS</option><option value="cha">CHA</option></select></label>';
        }else if(v.id==="mastery"){
          ex.innerHTML='<div class="manage-grid"><label>New Skill Proficiency<select id="wizMastSkillSel">'+(DATA.SKILLS||[]).map(function(sk){return '<option value="'+sk[0]+'">'+sk[2]+'</option>';}).join("")+'</select></label>'+
            '<label>Expertise Skill<select id="wizMastExpSel">'+(DATA.SKILLS||[]).map(function(sk){return '<option value="'+sk[0]+'">'+sk[2]+'</option>';}).join("")+'</select></label></div>';
        }else ex.innerHTML="";
      };
      vSel.addEventListener("change",updV); updV();
    }
    const rSel=document.getElementById("wizRewardSel");
    if(rSel){const updR=function(){const rw=RULES.REWARDS.find(function(x){return x.id===rSel.value;});document.getElementById("wizRewardDesc").textContent=rw?rw.desc:"";};rSel.addEventListener("change",updR);updR();}
  }

  function inspectStat(what){
    const s=currentChar.sheet, pb=profBonus(), exh=Number(s.exhaustion||0);
    if(what==="origin"){
      openModal(currentChar.name+" — Origin & Standing",
        "<p><strong>Culture:</strong> "+esc(currentChar.culture||"—")+(currentChar.subculture?" ("+esc(currentChar.subculture)+")":"")+"</p>"+
        "<p><strong>Background & Calling:</strong> "+esc(currentChar.background||"—")+" · "+esc(currentChar.calling||"—")+(s.subclass?" ("+esc(s.subclass)+")":"")+"</p>"+
        "<p><strong>Standard of Living:</strong> "+esc(currentChar.standard_of_living||"Common")+" (determines starting gear and out-of-pocket inn/meal expenses).</p>");
    }else if(what==="ac"){
      const ac=computeAc(); openModal("Armor Class ("+ac.ac+")","<p><strong>What it is:</strong> How hard you are to hit in combat.</p><p><strong>Calculation:</strong> "+esc(ac.breakdown)+"</p>");
    }else if(what==="initiative"){
      const dex=modOf(s.abilities.dex); openModal("Initiative ("+fmtMod(dex)+")","<p><strong>What it is:</strong> Added to your d20 at the start of combat to determine turn order.</p><p><strong>Calculation:</strong> Dexterity modifier ("+fmtMod(dex)+").</p>");
    }else if(what==="speed"){
      const sp=computeSpeed(); openModal("Walking Speed ("+sp.eff+" ft.)","<p><strong>What it is:</strong> Combat movement and overland Journey pace.</p><p><strong>Calculation:</strong> "+sp.base+" ft. (Culture + Calling)"+(exh>=5?" → 0 ft. (Exhaustion 5)":exh>=2?" ÷ 2 = "+sp.eff+" ft. (Exhaustion 2+)":"")+".</p>");
    }else if(what==="proficiency"){
      openModal("Proficiency Bonus ("+fmtMod(pb)+")","<p>Added to proficient Skills, Saving Throws, Weapons, and Tools (doubled for Expertise).</p><p><strong>Calculation:</strong> Level "+Number(currentChar.level||1)+" grants "+fmtMod(pb)+".</p>");
    }else if(what==="inspiration"){
      openModal("Heroic Inspiration","<p>Spend Inspiration before making an Ability Check, Attack roll, or Saving Throw to gain <strong>Advantage</strong> (or grant it to an ally).</p>");
    }else if(what==="hp"){
      const rawMax=Number(s.maxHp||9), effMax=exh>=4?Math.max(1,Math.floor(rawMax/2)):rawMax;
      openModal("Hit Points ("+Number(s.currentHp??effMax)+" / "+effMax+")","<p>At 0 HP you fall Unconscious and make Death Saving Throws. Temporary HP absorbs damage first.</p>");
    }else if(what==="exhaustion"){
      openModal("Exhaustion ("+exh+" / 6)","<p>Accumulated from Journey fatigue and forced marches. A Long Rest removes 1 level.</p><ul>"+EXHAUSTION_NOTES.slice(1).map(function(l,i){return '<li style="'+(i+1<=exh?'color:var(--accent-ink);font-weight:600':'')+'">'+esc(l)+'</li>';}).join("")+"</ul>");
    }else if(what==="shadow"){
      openModal("Shadow ("+Number(s.shadow||0)+")","<p><strong>Shadow Path:</strong> "+esc(s.shadowPath||"None")+"</p><p>If Shadow equals or exceeds your Wisdom score (<strong>"+Number(s.abilities.wis)+"</strong>), you become <strong>Miserable</strong>.</p>");
    }else if(what==="shadowAdv"){
      openModal("Advantage Against Shadow","<p>Roll two d20s and keep the higher on Saving Throws against Shadow and Corruption for the listed abilities.</p>");
    }else if(what==="savingThrows"){
      openModal("Saving Throws","<p>Click any save name (like STR or WIS) to see what it resists, or click its number button to roll.</p>");
    }else if(what.startsWith("save:")){
      const k=what.slice(5), pair=ABILITIES.find(function(a){return a[0]===k;});
      const prof=Boolean(s.savingThrows[k]), valiant=(callingSlug()==="captain"&&Number(currentChar.level||1)>=3&&!prof)?Math.floor(pb/2):0;
      const abMod=modOf(s.abilities[k]), src=s.proficiencySources["save:"+k]||(prof?"Calling / Virtue":"Not proficient");
      openModal(pair[1]+" Saving Throw","<p><strong>Resists:</strong> "+esc(pair[3])+"</p><p><strong>Source:</strong> "+esc(src)+"</p><p><strong>Calculation:</strong> "+fmtMod(abMod)+" ("+k.toUpperCase()+") + "+(prof?fmtMod(pb)+" (Proficiency)":valiant?fmtMod(valiant)+" (Valiant)":"0")+" = <strong>"+fmtMod(abMod+(prof?pb:valiant))+"</strong>.</p>");
    }else if(what==="sensesOverview"){
      openModal("Passive Senses","<p>10 + Skill Bonus. Used automatically when you aren’t actively searching—especially for noticing threats on Journeys.</p>");
    }else if(what==="proficiencies"){
      openModal("Proficiencies & Training","<p>Click any individual Armour, Weapon, Tool, or Language badge to see exactly how your character gained it.</p>");
    }else if(what.startsWith("profchip:")){
      const item=what.slice(9), src=s.proficiencySources[item]||"Granted by Culture, Background, or Calling";
      openModal("Proficiency: "+item,"<p><strong>Granted by:</strong> "+esc(src)+"</p><p>Having proficiency means you add your Proficiency Bonus (<strong>"+fmtMod(pb)+"</strong>) when using this item or training, and suffer no penalties when wearing this armour.</p>");
    }else if(what==="skillsOverview"){
      openModal("Lord of the Rings 5e Skills","<p>Click any skill name for rules, source, and math. Filled dot = Proficient (+"+pb+"); double ring = Expertise (+"+(pb*2)+").</p>");
    }else if(what==="load"){
      const str=Number(s.abilities.str||10), mult=/dwarves/i.test(currentChar.culture||"")?30:15;
      openModal("Equipment Load & Capacity","<p>Carrying Capacity: Strength ("+str+") × "+mult+" = <strong>"+(str*mult)+" lb</strong>"+(mult===30?" (doubled by Make Light of Burdens!)":"")+".</p>");
    }else if(what.startsWith("sense:")||what.startsWith("skill:")){
      const sk=what.split(":")[1], meta=DATA.SKILLS.find(function(x){return x[0]===sk;});
      const isExp=s.expertise.includes(sk), isProf=Boolean(s.skills[sk])||isExp;
      const abMod=modOf(s.abilities[meta[1]]), pPart=isExp?pb*2:isProf?pb:0, src=s.proficiencySources["skill:"+sk];
      openModal((what.startsWith("sense:")?"Passive ":"")+meta[2]+" ("+meta[1].toUpperCase()+")",
        "<p>"+esc(SKILL_DESCS[sk]||"")+"</p>"+
        (src?"<p><strong>Trained via:</strong> "+esc(src)+"</p>":"")+
        "<p><strong>Calculation:</strong> "+(what.startsWith("sense:")?"10 + ":"")+meta[1].toUpperCase()+" ("+fmtMod(abMod)+") + "+(isExp?"Expertise ("+fmtMod(pb*2)+")":isProf?"Proficiency ("+fmtMod(pb)+")":"0")+" = <strong>"+fmtMod((what.startsWith("sense:")?10:0)+abMod+pPart)+"</strong>.</p>");
    }else if(what.startsWith("ab:")){
      const k=what.slice(3), pair=ABILITIES.find(function(a){return a[0]===k;}), sc=Number(s.abilities[k]||10);
      openModal(pair[1]+" ("+sc+" · "+fmtMod(modOf(sc))+")","<p>"+esc(pair[2])+"</p><p><strong>Modifier Formula:</strong> ("+sc+" − 10) ÷ 2 rounded down = <strong>"+fmtMod(modOf(sc))+"</strong>.</p>");
    }else if(what.startsWith("combat:")){
      const act=what.slice(7); openModal("Combat Action: "+act,"<p>"+esc(COMBAT_ACTIONS[act]||"")+"</p>");
    }else if(what.startsWith("props:")){
      const raw=what.slice(6).split(",").map(function(x){return x.trim();}).filter(Boolean);
      const html=raw.map(function(p){
        const k=Object.keys(WEAPON_PROPS).find(function(x){return p.toLowerCase().includes(x);});
        return "<p><strong>"+esc(p)+":</strong> "+esc(k?WEAPON_PROPS[k]:"Weapon property.")+"</p>";
      }).join("");
      openModal("Weapon Properties",html||"<p>Standard weapon.</p>");
    }
  }

  function compressImageFile(file){
    return new Promise(function(resolve,reject){
      if(!file||!file.type.startsWith("image/")){reject(new Error("Drop a valid image file."));return;}
      const r=new FileReader();
      r.onload=function(){
        const img=new Image();
        img.onload=function(){
          const max=420, sc=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
          const c=document.createElement("canvas"); c.width=Math.max(1,Math.round(img.naturalWidth*sc)); c.height=Math.max(1,Math.round(img.naturalHeight*sc));
          c.getContext("2d").drawImage(img,0,0,c.width,c.height);
          resolve(c.toDataURL("image/jpeg",0.84));
        };
        img.src=String(r.result);
      };
      r.readAsDataURL(file);
    });
  }
  function portraitStyleAttr(crop){
    const sc=Number(crop&&crop.scale||1), tx=(50-Number(crop&&crop.x!=null?crop.x:50))*0.7, ty=(50-Number(crop&&crop.y!=null?crop.y:50))*0.7;
    return "transform:translate("+tx+"%,"+ty+"%) scale("+sc+")";
  }

  function openPortraitModal(){
    if(!canEdit)return;
    const s=currentChar.sheet, crop=Object.assign({scale:1,x:50,y:50},s.portraitCrop||{});
    let tempUrl=currentChar.portrait_url||"";
    openModal("Customize Portrait & Frame",
      '<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-bottom:12px">'+
        '<div class="portrait-wrap" id="cropPreviewWrap" data-frame="'+esc(s.portraitFrame)+'" style="width:96px;height:96px;flex:0 0 96px"><div class="portrait-inner" id="cropPreviewBox"></div></div>'+
        '<div style="flex:1;min-width:210px"><label style="display:block;font-size:12px;margin-bottom:6px">Upload image:<input type="file" id="pFileInput" accept="image/*" style="width:100%;margin-top:4px"></label>'+
        '<label style="display:block;font-size:12px">Or paste URL:<input type="url" id="pUrlInput" value="'+esc(/^https?:\/\//i.test(tempUrl)?tempUrl:"")+'" placeholder="https://…" style="width:100%;margin-top:4px"></label></div>'+
      '</div><div class="manage-grid">'+
        '<label>Zoom (<span id="pZoomVal">'+Math.round(crop.scale*100)+'%</span>)<input type="range" id="pZoom" min="1" max="2.6" step="0.05" value="'+crop.scale+'"></label>'+
        '<label>Left / Right<input type="range" id="pX" min="0" max="100" value="'+crop.x+'"></label>'+
        '<label>Up / Down<input type="range" id="pY" min="0" max="100" value="'+crop.y+'"></label>'+
        '<label>Portrait Frame<select id="pFrame"><option value="silver-ring">Ring of Silver</option><option value="elven-leaf">Elven Leaf</option><option value="dwarven-knot">Dwarven Stone</option><option value="ranger-crest">Ranger Crest</option></select></label>'+
      '</div>',
      [
        {label:"Remove Portrait",danger:true,onClick:function(){currentChar.portrait_url="";queueSave();renderAll();}},
        {label:"Cancel"},
        {label:"Save Portrait",primary:true,onClick:function(){
          currentChar.portrait_url=tempUrl; s.portraitFrame=document.getElementById("pFrame").value;
          s.portraitCrop={scale:Number(document.getElementById("pZoom").value),x:Number(document.getElementById("pX").value),y:Number(document.getElementById("pY").value)};
          queueSave(); renderAll();
        }}
      ]
    );
    document.getElementById("pFrame").value=s.portraitFrame||"silver-ring";
    function updatePreview(){
      const box=document.getElementById("cropPreviewBox");
      const nc={scale:Number(document.getElementById("pZoom").value),x:Number(document.getElementById("pX").value),y:Number(document.getElementById("pY").value)};
      document.getElementById("pZoomVal").textContent=Math.round(nc.scale*100)+"%";
      document.getElementById("cropPreviewWrap").setAttribute("data-frame",document.getElementById("pFrame").value);
      if(tempUrl)box.innerHTML='<img src="'+esc(tempUrl)+'" style="'+portraitStyleAttr(nc)+'">';
      else box.textContent=(currentChar.name||"?").trim().charAt(0).toUpperCase();
    }
    updatePreview();
    document.getElementById("pFileInput").addEventListener("change",async function(){if(this.files&&this.files[0]){tempUrl=await compressImageFile(this.files[0]);updatePreview();}});
    document.getElementById("pUrlInput").addEventListener("change",function(){tempUrl=this.value.trim();updatePreview();});
    ["pZoom","pX","pY","pFrame"].forEach(function(id){document.getElementById(id).addEventListener("input",updatePreview);});
  }

  function openItemModal(itemId){
    const item=currentChar.sheet.inventory.find(function(i){return i.id===itemId;});
    if(!item)return;
    const baseDesc=item.desc||(DATA.WEAPONS[item.name]&&DATA.WEAPONS[item.name].desc)||(DATA.ARMOURS[item.name]&&DATA.ARMOURS[item.name].desc)||(DATA.EXTRA_GEAR[item.name]&&DATA.EXTRA_GEAR[item.name].desc)||"";
    openModal(item.name,
      '<p><strong>Category:</strong> '+esc(item.category)+' · <strong>Load:</strong> '+Number(item.load||0)+' lb each</p>'+
      (baseDesc?'<p>'+esc(baseDesc)+'</p>':'')+
      (item.damage?'<p><strong>Damage:</strong> '+esc(item.damage)+'</p>':'')+
      (item.acBase?'<p><strong>Base AC:</strong> '+Number(item.acBase)+'</p>':'')+
      (item.properties?'<p><strong>Properties:</strong> '+esc(item.properties)+'</p>':'')+
      (canEdit?'<label style="display:block;font-size:12px;margin-top:10px">Quantity:<input id="itemQtyEdit" type="number" min="0" value="'+Number(item.qty||1)+'" style="width:90px;margin-left:8px"></label>':''),
      canEdit?[
        {label:"Delete Item",danger:true,onClick:function(){currentChar.sheet.inventory=currentChar.sheet.inventory.filter(function(i){return i.id!==item.id;});queueSave();renderAll();}},
        {label:"Cancel"},
        {label:"Save Quantity",primary:true,onClick:function(){item.qty=Math.max(0,Number(document.getElementById("itemQtyEdit").value||0));queueSave();renderAll();}}
      ]:[{label:"Close",primary:true}]
    );
  }

  function renderCraftsAndAbilities(){
    const box=document.getElementById("craftsTabBody"), s=currentChar.sheet, cal=callingSlug(), lvl=Number(currentChar.level||1), pb=profBonus();
    const craftSlots=Number(s.craftSlots||(cal==="scholar"?(lvl>=9?5:lvl>=7?4:lvl>=5?3:lvl>=3?2:1):0));
    const usedSlots=Number(s.resourceUses.craftSlots||0);
    let html="";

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
        const r=Math.floor(Math.random()*8)+1, heal=Math.max(1,r+lvl+con);
        if(window.SPDice)SPDice.rollVisual([{sides:8,value:r,kept:true}]);
        s.currentHp=Math.min(Number(s.maxHp||9),Number(s.currentHp||0)+heal); s.resourceUses.surge=1;
        showRollToast("Surge of Vigour",heal,"1d8 ("+r+") + "+lvl+" + "+con+" CON"); queueSave(); renderAll();
      }});
    }
    if(cal==="scholar"){
      const die=lvl>=10?10:lvl>=5?8:6, uses=Math.max(1,modOf(s.abilities.int));
      activeCards.push({id:"rhymes",title:"Rhymes of Lore (d"+die+")",max:uses,desc:"Bonus action: grant ally within 30 ft a d"+die+" Lore die ("+uses+"/rest).",btnLabel:"Roll Lore Die (d"+die+")",onRun:function(){
        const r=Math.floor(Math.random()*die)+1;
        if(window.SPDice)SPDice.rollVisual([{sides:die,value:r,kept:true}]);
        s.resourceUses.rhymes=Math.min(uses,Number(s.resourceUses.rhymes||0)+1);
        showRollToast("Rhymes of Lore",r,"1d"+die+" Lore Die"); queueSave(); renderAll();
      }});
    }
    if(/elves/i.test(currentChar.culture||"")){
      activeCards.push({id:"elvenSkill",title:"Elven-skill (Magical Success)",max:pb,desc:"When not miserable, turn a proficient ability check into a magical success ("+pb+"/Long Rest)."});
    }
    if(hasFeature("foresight")){
      const fMax=Math.max(1,modOf(s.abilities.wis));
      activeCards.push({id:"foresight",title:"Foresight of their Kindred",max:fMax,desc:"Spend 1 point after a check, attack, save, or Journey Event d20 to reroll ("+fMax+"/Long Rest)."});
    }
    if(/pipe/i.test(s.toolLangs||"")){
      const pMax=hasFeature("art of smoking")?pb:1;
      activeCards.push({id:"pipeInsp",title:"Smoke Pipe for Inspiration",max:pMax,desc:"Spend 1 use of pipe-weed & 1 hour smoking to gain Heroic Inspiration.",btnLabel:"Smoke Pipe",onRun:function(){
        s.inspiration=true; s.resourceUses.pipeInsp=Math.min(pMax,Number(s.resourceUses.pipeInsp||0)+1);
        queueSave(); renderAll();
      }});
    }

    html+='<div class="block-head"><strong>Active Calling &amp; Cultural Abilities</strong></div>';
    if(!activeCards.length)html+='<p class="muted">No limited-use Calling or Cultural abilities yet. Level up to unlock more.</p>';
    activeCards.forEach(function(card){
      const curUsed=Number(s.resourceUses[card.id]||0);
      let checks=""; for(let i=0;i<card.max;i++)checks+='<input type="checkbox" data-res-id="'+card.id+'" '+(i<curUsed?'checked':'')+'>';
      html+='<div class="resource-row"><div><strong>'+esc(card.title)+'</strong><small class="muted" style="display:block">'+esc(card.desc)+'</small></div>'+
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><div class="use-checks">'+checks+'</div>'+
        (card.btnLabel?'<button type="button" class="primary" data-run-res="'+card.id+'">'+esc(card.btnLabel)+'</button>':'')+'</div></div>';
    });

    html+='<div class="action-block"><div class="block-head"><strong>Crafts &amp; Craft Slots ('+Math.max(0,craftSlots-usedSlots)+' / '+craftSlots+' available)</strong></div>';
    if(craftSlots>0){
      let slotChecks=""; for(let i=0;i<craftSlots;i++)slotChecks+='<input type="checkbox" data-res-id="craftSlots" '+(i<usedSlots?'checked':'')+'>';
      html+='<div class="resource-row"><span><strong>Craft Slots Expended</strong> (reset on Short/Long Rest)</span><div class="use-checks">'+slotChecks+'</div></div>';
    }
    if(!s.crafts.length){
      html+='<p class="muted">No Crafts learned yet. Scholars start with Crafts at Level 1; other Callings can take Crafts at Levels 2, 6, or 10.</p>';
    }else{
      s.crafts.forEach(function(cr){
        html+='<div class="resource-row"><div><strong>'+esc(cr.name)+'</strong><small class="muted" style="display:block">'+esc(cr.desc)+'</small></div>'+
          (cr.id==="leech-craft"?'<button type="button" class="primary" id="useLeechBtn">Spend Slot &amp; Heal</button>':'')+'</div>';
      });
    }
    html+='</div>';
    box.innerHTML=html;

    box.querySelectorAll("[data-res-id]").forEach(function(cb){cb.addEventListener("change",function(){s.resourceUses[cb.dataset.resId]=cb.parentElement.querySelectorAll("input:checked").length;queueSave();});});
    box.querySelectorAll("[data-run-res]").forEach(function(btn){btn.addEventListener("click",function(){const card=activeCards.find(function(c){return c.id===btn.dataset.runRes;});if(card&&card.onRun)card.onRun();});});
    const leechBtn=document.getElementById("useLeechBtn");
    if(leechBtn){
      leechBtn.addEventListener("click",function(){
        const r=Math.floor(Math.random()*20)+1, med=modOf(s.abilities.int)+(s.expertise.includes("medicine")?pb*2:s.skills.medicine?pb:0);
        const tot=r+med, healed=tot>=10?Math.max(1,tot-10):0;
        if(window.SPDice)SPDice.rollVisual([{sides:20,value:r,kept:true}]);
        s.resourceUses.craftSlots=Math.min(craftSlots,Number(s.resourceUses.craftSlots||0)+1);
        showRollToast("Leech-Craft (Medicine)",healed?healed+" HP":"Failed","d20 ("+r+") + "+med+" = "+tot+" vs DC 10");
        queueSave(); renderAll();
      });
    }
  }

  function renderManageDrawerBody(){
    const box=document.getElementById("manageBody"), s=currentChar.sheet;
    if(manageTab==="appearance"){
      const bgs=[["mirkwood-night","Mirkwood Night"],["fangorn-moss","Fangorn Moss"],["shire-hearth","Shire Hearth"],["bag-end-hearth","Bag End Hearth"],["rivendell-dusk","Rivendell Dusk"],["lothlorien-silverwood","Lothlórien Silverwood"],["moria-slate","Mines of Moria"],["pelargir-sea","Pelargir Sea"],["edoras-meadow","Edoras Meadow"],["citadel-marble","Citadel Marble"],["erebor-basalt","Erebor Basalt"],["mount-doom","Mount Doom Ember"]];
      const outs=[["lorien-gold","Lórien Gold"],["mithril-silver","Mithril Silver"],["elven-emerald","Elven Emerald"],["rohan-copper","Rohan Copper"],["numenorean-azure","Númenórean Azure"],["gondor-crimson","Gondor Crimson"],["shire-sage","Shire Sage"],["evenstar-lavender","Evenstar Lavender"],["sunlit-amber","Sunlit Amber"],["belfalas-teal","Belfalas Teal"],["mallorn-bronze","Mallorn Bronze"],["arnor-rosegold","Arnor Rose-Gold"],["ithilien-moss","Ithilien Moss"],["starlight-ivory","Starlight Ivory"]];
      box.innerHTML='<div class="manage-grid">'+
        '<label>Background<select data-s="bgTheme">'+bgs.map(function(b){return '<option value="'+b[0]+'"'+(s.bgTheme===b[0]?" selected":"")+'>'+b[1]+'</option>';}).join("")+'</select></label>'+
        '<label>Outline Color<select data-s="outlineTheme">'+outs.map(function(o){return '<option value="'+o[0]+'"'+(s.outlineTheme===o[0]?" selected":"")+'>'+o[1]+'</option>';}).join("")+'</select></label>'+
        '<label>Portrait Frame<select data-s="portraitFrame"><option value="silver-ring">Ring of Silver</option><option value="elven-leaf">Elven Leaf</option><option value="dwarven-knot">Dwarven Stone</option><option value="ranger-crest">Ranger Crest</option></select></label>'+
      '</div><p class="muted" style="margin-top:12px">Each Background subtly shifts card geometry &amp; filigree, and your 3D dice match your Background &amp; Outline Color.</p>';
      document.querySelector('#manageBody [data-s="portraitFrame"]').value=s.portraitFrame||"silver-ring";
    }else if(manageTab==="levels"){
      box.innerHTML=
        '<div class="lvl-box" style="display:flex;justify-content:space-between;align-items:center;gap:8px">'+
          '<div><strong>Level '+Number(currentChar.level||1)+'</strong><div class="muted">Proficiency '+fmtMod(profBonus())+' · Hit Die '+esc(s.hitDie)+'</div></div>'+
          '<button type="button" class="primary" id="drawerLevelUpBtn">Open Level-Up Wizard</button></div>'+
        '<div class="manage-grid">'+
          '<label>Level (Manual)<input data-m="level" type="number" min="1" max="10" value="'+Number(currentChar.level||1)+'"></label>'+
          '<label>Hit Die<select data-s="hitDie">'+["1d6","1d8","1d10","1d12"].map(function(v){return '<option'+(s.hitDie===v?' selected':'')+'>'+v+'</option>';}).join("")+'</select></label>'+
          '<label>Max HP<input data-s="maxHp" type="number" min="1" value="'+Number(s.maxHp||9)+'"></label>'+
          '<label>Base Speed (ft)<input data-s="speed" type="number" min="5" step="5" value="'+Number(s.speed||25)+'"></label>'+
          '<label>AC Override<input data-s="acOverride" type="number" placeholder="Auto" value="'+esc(s.acOverride==null?"":s.acOverride)+'"></label>'+
          ABILITIES.map(function(p){return '<label>'+p[1]+'<input data-ab="'+p[0]+'" type="number" min="1" max="30" value="'+Number(s.abilities[p[0]]||10)+'"></label>';}).join("")+
        '</div><p class="muted" style="margin-top:10px">While Manage Character is open, click any Saving Throw or Skill circle on the sheet to toggle Proficiency or Expertise.</p>';
      document.getElementById("drawerLevelUpBtn").addEventListener("click",function(){document.getElementById("manageDrawer").hidden=true;openLevelUpWizard();});
    }else{
      box.innerHTML='<div class="manage-grid">'+
        '<label>Name<input data-m="name" value="'+esc(currentChar.name)+'"></label>'+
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

  function populateQuickGear(){
    const sel=document.getElementById("quickGearSelect");
    if(!sel||sel.options.length>1)return;
    sel.add(new Option("Choose LotRR / 5e gear…",""));
    Object.values(DATA.WEAPONS||{}).forEach(function(w){sel.add(new Option("Weapon: "+w.name+" ("+w.damage+")","W:"+w.name));});
    Object.values(DATA.ARMOURS||{}).forEach(function(a){sel.add(new Option((a.category==="Shield"?"Shield: ":"Armour: ")+a.name+" ("+(a.category==="Shield"?"+2 AC":"AC "+a.acBase)+")","A:"+a.name));});
    Object.keys(DATA.EXTRA_GEAR||{}).forEach(function(k){sel.add(new Option("Gear: "+DATA.EXTRA_GEAR[k].name,"E:"+k));});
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
    ensureSheetDefaults(currentChar);
    populateQuickGear();
    const s=currentChar.sheet, pb=profBonus(), exh=Math.max(0,Math.min(6,Number(s.exhaustion||0)));
    document.body.setAttribute("data-bg",s.bgTheme||"mirkwood-night");
    document.body.setAttribute("data-outline",s.outlineTheme||"lorien-gold");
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
    const sp=computeSpeed();
    document.getElementById("speedVal").textContent=sp.eff+" ft.";
    document.getElementById("inspirationBtn").textContent=s.inspiration?"✦":"✧";
    document.getElementById("inspirationText").textContent=s.inspiration?"Inspired":"None";
    document.getElementById("initiativeBtn").textContent=fmtMod(modOf(s.abilities.dex));

    const ac=computeAc();
    document.getElementById("acVal").textContent=String(ac.ac);
    document.getElementById("acNote").textContent=ac.note;

    const rawMax=Number(s.maxHp||9), effMax=exh>=4?Math.max(1,Math.floor(rawMax/2)):rawMax;
    document.getElementById("curHpVal").textContent=String(Number(s.currentHp??effMax));
    document.getElementById("maxHpVal").textContent=String(effMax);
    document.getElementById("tempHpVal").textContent=String(Number(s.tempHp||0));
    document.getElementById("exhaustionVal").textContent=exh+" / 6";
    document.getElementById("shadowVal").textContent=String(Number(s.shadow||0));
    document.getElementById("exhaustionEffectText").textContent=EXHAUSTION_NOTES[exh]||EXHAUSTION_NOTES[0];

    const abBox=document.getElementById("abilityCards"); abBox.replaceChildren();
    ABILITIES.forEach(function(pair){
      const key=pair[0], label=pair[1], score=Number(s.abilities[key]||10), m=modOf(score);
      const card=document.createElement("div"); card.className="stat-card carved"; card.dataset.inspect="ab:"+key;
      card.innerHTML='<span class="stat-label">'+label+'</span>'+
        '<button type="button" class="stat-mod" data-roll-spec=\''+esc(JSON.stringify({kind:"d20",label:label+" Check",bonus:m}))+'\'>'+fmtMod(m)+'</button>'+
        '<span class="stat-score">'+score+'</span>';
      abBox.appendChild(card);
    });

    const savesBox=document.getElementById("savesGrid"); savesBox.replaceChildren();
    const valiantBonus=(callingSlug()==="captain"&&Number(currentChar.level||1)>=3)?Math.floor(pb/2):0;
    ABILITIES.forEach(function(pair){
      const key=pair[0], prof=Boolean(s.savingThrows[key]), bonus=modOf(s.abilities[key])+(prof?pb:valiantBonus);
      const pill=document.createElement("div"); pill.className="save-pill";
      pill.innerHTML='<span class="save-label" data-save-key="'+key+'" data-inspect="save:'+key+'"><span class="dot'+(prof?' prof':'')+'"></span>'+key.toUpperCase()+'</span>'+
        '<button type="button" class="save-roll-btn" data-roll-spec=\''+esc(JSON.stringify({kind:"d20",label:key.toUpperCase()+" Saving Throw",bonus:bonus}))+'\'>'+fmtMod(bonus)+'</button>';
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
    const errandBonus=(callingSlug()==="messenger"&&Number(currentChar.level||1)>=3)?Math.floor(pb/2):0;
    (DATA.SKILLS||[]).forEach(function(sk){
      const key=sk[0], ab=sk[1], label=sk[2], isExp=s.expertise.includes(key), isProf=Boolean(s.skills[key])||isExp;
      const bonus=modOf(s.abilities[ab])+(isExp?pb*2:isProf?pb:errandBonus);
      skillTotals[key]=bonus;
      const row=document.createElement("div"); row.className="skill-row";
      row.innerHTML='<button type="button" data-toggle-skill="'+key+'" style="padding:2px;border:0;box-shadow:none;background:transparent"><span class="dot'+(isExp?' exp':isProf?' prof':'')+'"></span></button>'+
        '<span class="skill-mod">'+ab.toUpperCase()+'</span>'+
        '<span class="skill-name" data-inspect="skill:'+key+'">'+label+'</span>'+
        '<button type="button" class="skill-btn" data-roll-spec=\''+esc(JSON.stringify({kind:"d20",label:label,bonus:bonus}))+'\'>'+fmtMod(bonus)+'</button>';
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

    const body=document.getElementById("actionsBody"); body.replaceChildren();
    const equippedWeapons=s.inventory.filter(function(i){return i.equipped&&i.category==="Weapon";});
    equippedWeapons.forEach(function(w){
      const isRanged=/\//.test(w.range||"")&&!/thrown/i.test(w.properties||"");
      const finesse=/finesse/i.test(w.properties||"")||(isRanged&&hasFeature("fierce shot"));
      const strM=modOf(s.abilities.str), dexM=modOf(s.abilities.dex);
      const abMod=(w.ability==="dex"||isRanged||(finesse&&dexM>strM))?dexM:strM;
      const hit=abMod+pb+((isRanged&&s.fightingStyle==="archery")?2:0);
      let dmgBonus=abMod+(w.reward==="grievous"?1:0);
      if(!isRanged&&abMod===strM&&hasFeature("dour-handed"))dmgBonus+=1;
      if(!isRanged&&s.fightingStyle==="duelling"&&equippedWeapons.length===1)dmgBonus+=2;
      const wPayload={name:w.name,damage:w.damage||"1d6",dmgBonus:dmgBonus,keen:w.reward==="keen"||/keen/i.test(w.properties||""),fell:w.reward==="fell"||/fell/i.test(w.properties||"")};
      const tr=document.createElement("tr");
      tr.innerHTML='<td><strong>'+esc(w.name)+'</strong></td><td>'+esc(w.range||"5 ft.")+'</td>'+
        '<td><button type="button" data-roll-spec=\''+esc(JSON.stringify({kind:"d20",label:w.name+" Attack",bonus:hit,weapon:wPayload}))+'\'>'+fmtMod(hit)+'</button></td>'+
        '<td><button type="button" data-roll-spec=\''+esc(JSON.stringify({kind:"damage",label:w.name+" Damage",weaponName:w.name,dice:w.damage||"1d6",bonus:dmgBonus,sneakEligible:true,fell:wPayload.fell}))+'\'>'+esc((w.damage||"1d6")+fmtMod(dmgBonus))+'</button></td>'+
        '<td><span class="prop-link" data-inspect="props:'+esc(w.properties||"")+'">'+esc(w.properties||"Standard")+'</span></td>';
      body.appendChild(tr);
    });
    const uHit=modOf(s.abilities.str)+pb, uDmg=Math.max(1,1+modOf(s.abilities.str));
    const uTr=document.createElement("tr");
    uTr.innerHTML='<td>Unarmed Strike</td><td>5 ft.</td>'+
      '<td><button type="button" data-roll-spec=\''+esc(JSON.stringify({kind:"d20",label:"Unarmed Strike",bonus:uHit,weapon:{name:"Unarmed Strike",damage:"1d1",dmgBonus:uDmg-1}}))+'\'>'+fmtMod(uHit)+'</button></td>'+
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

    document.getElementById("invCount").textContent=String(s.inventory.length);
    document.getElementById("livingVal").textContent=currentChar.standard_of_living||"Common";
    let totalLoad=0; const invBox=document.getElementById("inventoryList"); invBox.replaceChildren();
    s.inventory.forEach(function(item){
      totalLoad+=Number(item.load||0)*Number(item.qty||1);
      if(invFilter==="equipped"&&!item.equipped)return;
      if(invFilter==="weapons"&&item.category!=="Weapon")return;
      if(invFilter==="armor"&&!["Armor","Shield"].includes(item.category))return;
      if(invFilter==="gear"&&["Weapon","Armor","Shield"].includes(item.category))return;
      const row=document.createElement("div"); row.className="inv-item";
      const canEquip=["Weapon","Armor","Shield"].includes(item.category);
      row.innerHTML='<div class="inv-item-info" data-item-info="'+esc(item.id)+'"><strong>'+esc(item.name)+(Number(item.qty||1)>1?' ×'+Number(item.qty):'')+'</strong>'+
        '<small>'+esc(item.category)+' · Load '+Number(item.load||0)+(item.damage?' · '+esc(item.damage):'')+(item.acBase?' · AC '+Number(item.acBase):'')+(item.properties?' · '+esc(item.properties):'')+(item.desc?'<br>'+esc(item.desc):'')+'</small></div>'+
        '<div>'+(canEquip?'<button type="button" class="'+(item.equipped?'primary':'')+'" data-equip-id="'+esc(item.id)+'" '+(!canEdit?'disabled':'')+'>'+(item.equipped?'Equipped':'Equip')+'</button>':'')+'</div>';
      invBox.appendChild(row);
    });
    document.getElementById("totalLoadVal").textContent=String(Math.round(totalLoad*10)/10)+" lb";

    const fBox=document.getElementById("featuresList"); fBox.replaceChildren();
    s.features.forEach(function(f,idx){
      const fk=f.kind||"calling"; if(featFilter!=="all"&&fk!==featFilter)return;
      const box=document.createElement("div"); box.className="inv-item";
      box.innerHTML='<div><strong>'+esc(f.title)+'</strong><small>'+esc(fk.toUpperCase())+' · '+esc(f.desc)+'</small></div>'+(canEdit?'<button type="button" class="danger" data-del-feat="'+idx+'">✕</button>':'');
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
  document.getElementById("manageToggleBtn").addEventListener("click",function(){drawer.hidden=false;renderManageDrawerBody();});
  document.getElementById("closeManageBtn").addEventListener("click",function(){drawer.hidden=true;});
  drawer.addEventListener("click",function(e){if(e.target===drawer)drawer.hidden=true;});
  document.getElementById("manageTabs").addEventListener("click",function(e){
    const btn=e.target.closest("[data-mtab]"); if(!btn)return; manageTab=btn.dataset.mtab;
    document.querySelectorAll("#manageTabs button").forEach(function(b){b.setAttribute("aria-pressed",String(b===btn));});
    renderManageDrawerBody();
  });
  document.getElementById("manageBody").addEventListener("change",function(e){
    if(!canEdit)return;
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
    executeRoll({kind:"d20",label:"Opportunity Attack ("+(w?w.name:"Unarmed")+")",bonus:ab+profBonus(),weapon:w?{name:w.name,damage:w.damage||"1d6",dmgBonus:ab,keen:w.reward==="keen",fell:w.reward==="fell"}:null},"normal");
  });

  document.getElementById("manageGearToggleBtn").addEventListener("click",function(){manageGearOpen=!manageGearOpen;document.getElementById("manageGearDrawer").hidden=!manageGearOpen;});
  document.getElementById("closeManageGearBtn").addEventListener("click",function(){manageGearOpen=false;document.getElementById("manageGearDrawer").hidden=true;});
  document.getElementById("openCustomItemBtn").addEventListener("click",function(){
    if(!canEdit)return;
    openModal("Add Custom Item",'<div class="manage-grid"><label>Item Name<input id="cName"></label><label>Category<select id="cCat"><option>Gear</option><option>Weapon</option><option>Armor</option><option>Shield</option><option>Consumable</option></select></label><label>Quantity<input id="cQty" type="number" min="1" value="1"></label><label>Load (lb)<input id="cLoad" type="number" min="0" step="0.5" value="1"></label><label>Damage / AC Base<input id="cStat" placeholder="1d8 or 12"></label><label>Properties<input id="cProps"></label><label style="grid-column:1 / -1">Description<textarea id="cDesc" rows="2"></textarea></label></div>',[
      {label:"Cancel"},{label:"Add Item",primary:true,onClick:function(){const name=document.getElementById("cName").value.trim();if(!name)return;const cat=document.getElementById("cCat").value,stat=document.getElementById("cStat").value.trim(),item={id:"itm-"+Date.now(),name:name,category:cat,qty:Math.max(1,Number(document.getElementById("cQty").value||1)),load:Math.max(0,Number(document.getElementById("cLoad").value||0)),properties:document.getElementById("cProps").value.trim(),desc:document.getElementById("cDesc").value.trim(),equipped:false};if(cat==="Weapon")item.damage=stat||"1d6";if(cat==="Armor"||cat==="Shield")item.acBase=Number(stat)||(cat==="Shield"?2:11);currentChar.sheet.inventory.push(item);queueSave();renderAll();}}
    ]);
  });

  document.getElementById("shortRestBtn").addEventListener("click",function(){
    if(!canEdit)return;
    const con=modOf(currentChar.sheet.abilities.con), die=currentChar.sheet.hitDie||"1d8";
    const cal=callingSlug(), lvl=Number(currentChar.level||1), isMessenger10=cal==="messenger"&&lvl>=10;
    openModal("Take a Short Rest",
      '<p>Catch your breath and bind wounds. Roll a Hit Die (<strong>'+esc(die)+' '+fmtMod(con)+' CON</strong>) or enter HP healed:</p>'+
      '<div style="display:flex;gap:8px;align-items:center;margin-top:10px"><button type="button" id="rollHitDieBtn">Roll '+esc(die)+fmtMod(con)+'</button><input id="srHealInput" type="number" min="0" value="0" style="width:90px"> HP</div>'+
      '<p class="muted" style="margin-top:8px">Short rests reset Leadership, Surge of Vigour, Craft Slots'+(isMessenger10?', and reduce Exhaustion by 1 (Messenger 10th)':'')+'.</p>',
      [{label:"Cancel"},{label:"Complete Short Rest",primary:true,onClick:function(){
        const heal=Math.max(0,Number(document.getElementById("srHealInput").value||0)), s=currentChar.sheet;
        s.currentHp=Math.min(Number(s.maxHp||9),Number(s.currentHp||0)+heal);
        s.resourceUses.leadership=0; s.resourceUses.surge=0; s.resourceUses.craftSlots=0;
        if(isMessenger10)s.exhaustion=Math.max(0,Number(s.exhaustion||0)-1);
        queueSave(); renderAll();
      }}]
    );
    document.getElementById("rollHitDieBtn").addEventListener("click",function(){
      const sides=Number((die.match(/d(\d+)/)||[0,8])[1]), r=Math.floor(Math.random()*sides)+1;
      if(window.SPDice)SPDice.rollVisual([{sides:sides,value:r,kept:true}]);
      document.getElementById("srHealInput").value=String(Math.max(1,r+con));
    });
  });

  document.getElementById("longRestBtn").addEventListener("click",function(){
    if(!canEdit)return;
    const s=currentChar.sheet, exh=Number(s.exhaustion||0);
    openModal("Take a Long Rest",
      '<p>A full night’s safe haven rest restores:</p><ul><li><strong>Hit Points</strong> to Maximum ('+Number(s.maxHp||9)+')</li><li><strong>Exhaustion</strong> reduced by 1 ('+exh+' → '+Math.max(0,exh-1)+')</li><li>All Crafts, Virtues, and Calling resources reset.</li></ul>',
      [{label:"Cancel"},{label:"Complete Long Rest",primary:true,onClick:function(){
        s.exhaustion=Math.max(0,exh-1); s.currentHp=Number(s.maxHp||9); s.tempHp=0; s.resourceUses={};
        (s.customActions||[]).forEach(function(ca){ca.used=0;}); queueSave(); renderAll();
      }}]
    );
  });

  document.getElementById("inspirationBtn").addEventListener("click",function(e){e.stopPropagation();if(!canEdit)return;currentChar.sheet.inspiration=!currentChar.sheet.inspiration;queueSave();renderAll();});
  document.getElementById("healBtn").addEventListener("click",function(){if(!canEdit)return;const d=Math.max(1,Number(document.getElementById("hpDeltaInput").value||1));currentChar.sheet.currentHp=Math.min(Number(currentChar.sheet.maxHp||9),Number(currentChar.sheet.currentHp||0)+d);queueSave();renderAll();});
  document.getElementById("dmgBtn").addEventListener("click",function(){if(!canEdit)return;const d=Math.max(1,Number(document.getElementById("hpDeltaInput").value||1));currentChar.sheet.currentHp=Math.max(0,Number(currentChar.sheet.currentHp||0)-d);queueSave();renderAll();});
  document.getElementById("exhUpBtn").addEventListener("click",function(){if(!canEdit)return;currentChar.sheet.exhaustion=Math.min(6,Number(currentChar.sheet.exhaustion||0)+1);queueSave();renderAll();});
  document.getElementById("exhDownBtn").addEventListener("click",function(){if(!canEdit)return;currentChar.sheet.exhaustion=Math.max(0,Number(currentChar.sheet.exhaustion||0)-1);queueSave();renderAll();});
  document.getElementById("shadUpBtn").addEventListener("click",function(){if(!canEdit)return;currentChar.sheet.shadow=Number(currentChar.sheet.shadow||0)+1;queueSave();renderAll();});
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

  document.getElementById("sheetMain").addEventListener("click",function(e){
    document.getElementById("rollCtxMenu").hidden=true;
    const manageOpenNow=!drawer.hidden;
    if(e.target.id==="initiativeBtn"){executeRoll({kind:"d20",label:"Initiative",bonus:modOf(currentChar.sheet.abilities.dex)},"normal");return;}
    const saveLbl=e.target.closest("[data-save-key]");
    if(saveLbl&&manageOpenNow&&canEdit){const k=saveLbl.dataset.saveKey;currentChar.sheet.savingThrows[k]=!currentChar.sheet.savingThrows[k];queueSave();renderAll();return;}
    const togSkill=e.target.closest("[data-toggle-skill]");
    if(togSkill&&manageOpenNow&&canEdit){
      const k=togSkill.dataset.toggleSkill, isExp=currentChar.sheet.expertise.includes(k), isProf=Boolean(currentChar.sheet.skills[k]);
      if(!isProf&&!isExp)currentChar.sheet.skills[k]=true;
      else if(isProf&&!isExp)currentChar.sheet.expertise.push(k);
      else{currentChar.sheet.skills[k]=false;currentChar.sheet.expertise=currentChar.sheet.expertise.filter(function(x){return x!==k;});}
      queueSave();renderAll();return;
    }
    const rollEl=e.target.closest("[data-roll-spec]");
    if(rollEl){const spec=JSON.parse(rollEl.dataset.rollSpec);if(spec.sneakEligible)spec.sneak=document.getElementById("sneakToggle").checked;executeRoll(spec,"normal");return;}
    const itemInfo=e.target.closest("[data-item-info]"); if(itemInfo){openItemModal(itemInfo.dataset.itemInfo);return;}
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
    const delFeat=e.target.closest("[data-del-feat]"); if(delFeat&&canEdit){currentChar.sheet.features.splice(Number(delFeat.dataset.delFeat),1);queueSave();renderAll();}
  });

  document.getElementById("sheetMain").addEventListener("contextmenu",function(e){
    let spec=null;
    if(e.target.id==="initiativeBtn")spec={kind:"d20",label:"Initiative",bonus:modOf(currentChar.sheet.abilities.dex)};
    else{const rollEl=e.target.closest("[data-roll-spec]");if(rollEl)spec=JSON.parse(rollEl.dataset.rollSpec);}
    if(!spec||spec.kind!=="d20")return;
    e.preventDefault(); pendingCtxRoll=spec;
    const menu=document.getElementById("rollCtxMenu"); menu.hidden=false;
    menu.style.left=Math.min(window.innerWidth-205,e.clientX)+"px";
    menu.style.top=Math.min(window.innerHeight-135,e.clientY)+"px";
  });
  document.getElementById("rollCtxMenu").addEventListener("click",function(e){const b=e.target.closest("[data-ctx-mode]");if(!b||!pendingCtxRoll)return;executeRoll(pendingCtxRoll,b.dataset.ctxMode);pendingCtxRoll=null;this.hidden=true;});
  document.addEventListener("click",function(e){if(!e.target.closest("#rollCtxMenu"))document.getElementById("rollCtxMenu").hidden=true;});

  document.getElementById("quickAddGearBtn").addEventListener("click",function(){
    if(!canEdit)return;
    const val=document.getElementById("quickGearSelect").value; if(!val)return;
    const kind=val.slice(0,2), key=val.slice(2);
    let item=null;
    if(kind==="W:"&&DATA.WEAPONS[key])item=Object.assign({id:"itm-"+Date.now(),equipped:false},DATA.WEAPONS[key]);
    else if(kind==="A:"&&DATA.ARMOURS[key])item=Object.assign({id:"itm-"+Date.now(),equipped:false},DATA.ARMOURS[key]);
    else if(kind==="E:"&&DATA.EXTRA_GEAR[key])item=Object.assign({id:"itm-"+Date.now(),equipped:false},DATA.EXTRA_GEAR[key]);
    else item={id:"itm-"+Date.now(),name:key,category:"Gear",qty:1,load:1,equipped:false};
    currentChar.sheet.inventory.push(item); document.getElementById("quickGearSelect").value=""; queueSave(); renderAll();
  });

  document.getElementById("addFeatBtn").addEventListener("click",function(){
    if(!canEdit)return;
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

  async function boot(){
    session=await SPStore.getSession();
    if(!session){document.getElementById("loadingBox").innerHTML='<div class="panel carved">Please <a class="nav-btn primary" href="hub.html">Sign In at Campaign Hub</a> first.</div>';return;}
    const params=new URLSearchParams(window.location.search), wantedId=params.get("id"), list=await SPStore.listCharacters();
    currentChar=(wantedId&&list.find(function(c){return c.id===wantedId;}))||list.find(function(c){return c.owner_id===session.userId;})||list[0]||null;
    if(!currentChar){document.getElementById("loadingBox").innerHTML='<div class="panel carved">No character found yet. <a class="nav-btn primary" href="hub.html">Return to Campaign Hub</a> to create one.</div>';return;}
    canEdit=currentChar.owner_id===session.userId||session.role==="lorekeeper";
    document.getElementById("loadingBox").hidden=true; document.getElementById("sheetMain").hidden=false;
    renderAll();
  }
  boot().catch(function(err){document.getElementById("loadingBox").innerHTML='<div class="panel carved">Could not load sheet: '+esc(err.message)+'</div>';});
})();
