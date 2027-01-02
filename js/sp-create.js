(function () {
  "use strict";

  const DATA = window.LOTRR_DATA;
  const STEP_NAMES = [
    ["1","Culture & Sub"],["2","Background"],["3","Calling"],["4","Abilities"],
    ["5","Skills & Tools"],["6","Equipment"],["7","Identity & Art"],["8","Review & Save"]
  ];
  const POINT_COST = {8:0,9:1,10:2,11:3,12:4,13:5,14:7,15:9};
  const AB_KEYS = ["str","dex","con","int","wis","cha"];
  const AB_NAMES = {str:"Strength",dex:"Dexterity",con:"Constitution",int:"Intelligence",wis:"Wisdom",cha:"Charisma"};

  const STEP_GUIDES = [
    "<strong>What you are choosing:</strong> Your hero’s people and homeland in Middle-earth. <strong>What it means:</strong> It sets your starting Ability bonuses, Walking Speed, Size, Standard of Living (starting pack & coins), Cultural Traits, Languages, and—for Men of Dale or Men of Bree—a Starting Virtue.",
    "<strong>What you are choosing:</strong> Your hero’s life before setting out on the Road. <strong>What it means:</strong> Each background grants <strong>2 Skill Proficiencies</strong>, <strong>1 Tool Proficiency</strong>, and <strong>2 Distinctive Features</strong> (personality traits that can earn you Heroic Inspiration when played at the table). Click any skill or tool pill below to read what it does.",
    "<strong>What you are choosing:</strong> Your adventurer’s vocation and role in the Company. <strong>What it means:</strong> Your Calling determines your Hit Points per level, Saving Throw proficiencies, weapon & armour training, starting equipment choices, and special abilities from Level 1 to Level 10.",
    "<strong>What you are choosing:</strong> Your six core Ability Scores—Strength, Dexterity, Constitution, Intelligence, Wisdom, and Charisma. <strong>What it means:</strong> Each score produces a <strong>Modifier</strong> added to d20 rolls. Your Culture, Subculture, and Virtue bonuses are added automatically on top of your Base Score.",
    "<strong>What you are choosing:</strong> Your trained Skills, Tools, and (if applicable) Expertise and Starting Virtue. <strong>What (DEX +3) means:</strong> Each skill shows its governing Ability and your current Ability Modifier before Proficiency. <strong>Proficiency</strong> adds <strong>+2</strong> at Level 1; <strong>Expertise</strong> doubles that to <strong>+4</strong>. Click any <strong>ⓘ</strong> button to read what a skill or tool does before choosing.",
    "<strong>What you are choosing:</strong> Your starting weapons, armour, and adventuring gear. <strong>How to choose:</strong> Pick <strong>one option from each Calling group</strong> below (Melee, Ranged/Backup, Armour). Your <strong>Tools</strong> from Step 5 and your <strong>Standard of Living pack</strong> (rations, pack, light, and silver pennies) are added automatically.",
    "<strong>What you are choosing:</strong> Your hero’s name, portrait, visual sheet theme, and whether they join the table roster now. <strong>What Active Company means:</strong> Checking <em>Active Company</em> places this hero into the live campaign roster for Journeys and Encounters; unchecking keeps them saved in your Hub.",
    "<strong>What you are doing:</strong> Checking your complete Level 1 character sheet calculation (HP, Armour Class, Speed, Skills, Equipment, and Load) before saving to your ledger and opening the playable sheet."
  ];

  const BGS = [
    ["mirkwood-night","Mirkwood Night"],["fangorn-moss","Fangorn Moss"],["shire-hearth","Shire Hearth"],
    ["bag-end-hearth","Bag End Hearth"],["rivendell-dusk","Rivendell Dusk"],["lothlorien-silverwood","Lothlórien Silverwood"],
    ["moria-slate","Mines of Moria"],["pelargir-sea","Pelargir Sea"],["edoras-meadow","Edoras Meadow"],
    ["citadel-marble","Citadel Marble"],["erebor-basalt","Erebor Basalt"],["mount-doom","Mount Doom Ember"]
  ];
  const OUTLINES = [
    ["lorien-gold","Lórien Gold"],["mithril-silver","Mithril Silver"],["elven-emerald","Elven Emerald"],
    ["rohan-copper","Rohan Copper"],["numenorean-azure","Númenórean Azure"],["gondor-crimson","Gondor Crimson"],
    ["shire-sage","Shire Sage"],["evenstar-lavender","Evenstar Lavender"],["sunlit-amber","Sunlit Amber"],
    ["belfalas-teal","Belfalas Teal"],["mallorn-bronze","Mallorn Bronze"],["arnor-rosegold","Arnor Rose-Gold"],
    ["ithilien-moss","Ithilien Moss"],["starlight-ivory","Starlight Ivory"]
  ];

  // Tolkien vector emblems matching the D&D Beyond class/culture sigils
  const EMBLEMS = {
    captain:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><polygon points="12 2 14.5 9.5 22 12 14.5 14.5 12 22 9.5 14.5 2 12 9.5 9.5"/><circle cx="12" cy="12" r="2.2"/></svg>',
    champion:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 7c0 6 3 10 8 13 5-3 8-7 8-13l-4 2-4-4-4 4-4-2z"/></svg>',
    messenger:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="3"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5L19 19M19 5l-3.5 3.5M8.5 15.5L5 19"/></svg>',
    scholar:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M19 4C11 4 6 9 5 19c10-1 14-6 14-15z"/><path d="M5 19l9-9"/></svg>',
    "treasure-hunter":'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="13" r="6"/><path d="M9 5l3 3 3-3"/></svg>',
    warden:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 19l6-11 4 7 3-5 5 9H3z"/><circle cx="18" cy="6" r="2"/></svg>',
    bardings:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 20L20 4M14 4h6v6M7 13l4 4"/></svg>',
    dwarves:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><polygon points="12 3 20 8 20 16 12 21 4 16 4 8"/><line x1="12" y1="3" x2="12" y2="21"/></svg>',
    elves:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/></svg>',
    hobbits:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="13" r="7"/><circle cx="12" cy="13" r="2.2"/><path d="M5 13c0-5 14-5 14 0"/></svg>',
    bree:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 10l9-6 9 6v10H3V10z"/><path d="M9 20v-6h6v6"/></svg>',
    rangers:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><polygon points="12 2 15 9 22 9 16.5 13.5 18.5 21 12 16.5 5.5 21 7.5 13.5 2 9 9 9"/></svg>'
  };

  function mountCreate(opts) {
  const mountOpts = (opts && typeof opts === "object") ? opts : {};
  const STORE = mountOpts.store || window.SPStore;
  const themeRoot = mountOpts.rootEl || document.body;
  let disposed = false;
  let step = 0, session = null, saveTimer = null;
  let editing = null, originalDraft = null; // set when changing an existing hero

  const draft = {
    savedId: null,
    cultureId: "hobbits", subcultureId: "fallohide", rangerAnyAsi: "dex",
    cultureSkillPicks: [], cultureToolPick: "",
    backgroundIdx: 0, bgSkillPicks: [], bgToolPick: "",
    callingId: "treasure-hunter", callingSkillPicks: [], callingToolPick1: "", callingToolPick2: "", scholarCraftId: "leech-craft",
    instrumentPick: DATA.INSTRUMENTS[4],
    gamingSetPick: DATA.GAMING_SETS[0],
    abilityMethod: "standard",
    baseScores: { str:8, dex:15, con:12, int:13, wis:14, cha:10 },
    overrides: { str:null, dex:null, con:null, int:null, wis:null, cha:null },
    colvillePool: null, colvilleDice: null, colvilleDiscards: 0,
    colvilleAssign: { str:5, dex:0, con:2, int:3, wis:1, cha:4 },
    expertisePicks: [],
    virtueId: "", virtueAsiPick: "str", virtueAsiPick2: "dex",
    fightingStylePick:"", favouredFoe:"", wardedLand:"", subToolPick:"", weaponPicks:{},
    virtueSavePick: "wis",
    virtueMasteryProfType: "skill",
    virtueMasteryNewPick: "perception",
    virtueMasteryExpPick: "",
    equipChoices: {},
    name: "", portraitUrl: "", portraitFrame: "silver-ring",
    portraitCrop: { scale:1, x:50, y:50 },
    bgTheme: "mirkwood-night", outlineTheme: "lorien-gold",
    joinCompany: true, notes: ""
  };

  function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function mod(n){return Math.floor((Number(n||10)-10)/2);}
  function fmt(n){return (n>=0?"+":"")+n;}
  function getCulture(){return DATA.CULTURES.find(function(c){return c.id===draft.cultureId;})||DATA.CULTURES[0];}
  function getSubculture(){const c=getCulture();if(!c.subcultures.length)return null;return c.subcultures.find(function(s){return s.id===draft.subcultureId;})||c.subcultures[0];}
  function getBackground(){const c=getCulture();return c.backgrounds[draft.backgroundIdx]||c.backgrounds[0];}
  function getCalling(){return DATA.CALLINGS.find(function(c){return c.id===draft.callingId;})||DATA.CALLINGS[0];}
  function getAllVirtuesForCulture(){const c=getCulture(),list=DATA.COMMON_VIRTUES.slice();return DATA.CULTURAL_VIRTUES[c.id]?list.concat(DATA.CULTURAL_VIRTUES[c.id]):list;}
  function getChosenVirtue(){const c=getCulture();if(!c.startingVirtue)return null;const all=getAllVirtuesForCulture();return all.find(function(v){return v.id===draft.virtueId;})||all[0];}

  function openInfoModal(title, html){
    document.getElementById("cModalTitle").textContent=title;
    document.getElementById("cModalBody").innerHTML=html;
    document.getElementById("createModal").hidden=false;
  }
  function closeInfoModal(){document.getElementById("createModal").hidden=true;}

  function inspectSkill(skId){
    const meta=DATA.SKILLS.find(function(x){return x[0]===skId;}); if(!meta)return;
    const abKey=meta[1], abName=AB_NAMES[abKey]||abKey.toUpperCase(), abMod=mod(finalAbilities()[abKey]);
    const desc=(DATA.SKILL_DESCS&&DATA.SKILL_DESCS[skId])||"Skill check using "+abName+".";
    const isExp=finalExpertiseSet().has(skId), isProf=grantedSkillsSet().has(skId);
    openInfoModal(meta[2]+" ("+abName+")",
      '<p>'+esc(desc)+'</p>'+
      '<p><strong>Governing Ability:</strong> '+esc(abName)+' ('+fmt(abMod)+' right now).</p>'+
      '<p><strong>At Level 1:</strong> With <strong>Proficiency</strong> you add +2 (<strong>'+fmt(abMod+2)+'</strong> total). With <strong>Expertise</strong> you double that to +4 (<strong>'+fmt(abMod+4)+'</strong> total).</p>'+
      '<p class="muted">Current status on this draft: <strong>'+(isExp?"Expertise (+4)":isProf?"Proficient (+2)":"Not yet proficient")+'</strong>.</p>');
  }

  function inspectTool(rawName){
    const clean=String(rawName||"").trim(); if(!clean)return;
    const desc=(DATA.TOOL_DESCS&&DATA.TOOL_DESCS[clean])||
      ((DATA.INSTRUMENTS||[]).includes(clean)?"Musical instrument used with Performance to lift spirits in camp, earn hospitality, or pass tidings in song.":
      (DATA.GAMING_SETS||[]).includes(clean)?"Traditional gaming set used for reading opponents and passing quiet evenings around the hearth.":
      "Tool proficiency allowing you to add your Proficiency Bonus (+2 at Level 1) to ability checks made with "+clean+".");
    openInfoModal(clean,
      '<p>'+esc(desc)+'</p>'+
      '<p class="muted">Being proficient with a tool lets you add your Proficiency Bonus (+2 at Levels 1–4) whenever you use it for crafting, repairs, or checks.</p>');
  }

  function roll4d6DropLowestEntry(){
    const dice=[1,2,3,4].map(function(){return Math.floor(Math.random()*6)+1;});
    let minIdx=0;
    for(let i=1;i<4;i++){if(dice[i]<dice[minIdx])minIdx=i;}
    const total=dice.reduce(function(sum,v,idx){return idx===minIdx?sum:sum+v;},0);
    return{dice:dice,droppedIdx:minIdx,total:total};
  }
  function rollColvilleArray(){
    let discards=0, entries=null;
    for(let a=0;a<2000;a++){
      const set=[0,1,2,3,4,5].map(roll4d6DropLowestEntry).sort(function(x,y){return y.total-x.total;});
      if(set.filter(function(x){return x.total>=16;}).length>=2){entries=set;break;}
      discards++;
    }
    if(!entries){
      entries=[
        {dice:[6,6,5,2],droppedIdx:3,total:17},
        {dice:[6,5,5,1],droppedIdx:3,total:16},
        {dice:[5,4,4,2],droppedIdx:3,total:13},
        {dice:[4,4,4,1],droppedIdx:3,total:12},
        {dice:[4,3,3,2],droppedIdx:3,total:10},
        {dice:[3,3,3,1],droppedIdx:3,total:9}
      ];
    }
    draft.colvilleDice=entries;
    draft.colvillePool=entries.map(function(e){return e.total;});
    draft.colvilleDiscards=discards;
    if(window.SPDice&&entries[0]){
      SPDice.rollVisual(entries[0].dice.map(function(val,idx){
        return{sides:6,value:val,kept:idx!==entries[0].droppedIdx,crit:val===6&&idx!==entries[0].droppedIdx};
      }));
    }
  }
  function getBaseScore(k){return(draft.abilityMethod==="colville"&&draft.colvillePool)?(draft.colvillePool[draft.colvilleAssign[k]]||10):draft.baseScores[k];}
  function getBonusBreakdown(k){
    const c=getCulture(),sc=getSubculture(),v=getChosenVirtue(); let b=0;
    b+=Number((c.asi&&c.asi[k])||0)+(sc&&sc.asi?Number(sc.asi[k]||0):0);
    if(c.anyAsi&&draft.rangerAnyAsi===k)b+=1;
    if(v){
      if(v.prowess){if(draft.virtueAsiPick===k)b+=1;if(draft.virtueAsiPick2===k)b+=1;}
      else if(v.asi&&v.asi.length&&((v.asi.includes(draft.virtueAsiPick)?draft.virtueAsiPick:v.asi[0])===k))b+=1;
    }
    return b;
  }
  function finalAbilities(){
    const out={};
    AB_KEYS.forEach(function(k){
      const ov=draft.overrides&&draft.overrides[k];
      out[k]=(ov!=null&&ov!==""&&Number.isFinite(Number(ov)))?Number(ov):Math.min(20,getBaseScore(k)+getBonusBreakdown(k));
    });
    return out;
  }

  function autoAssignSuggested(){
    const cal=getCalling(), order=cal.suggested.concat(AB_KEYS.filter(function(k){return !cal.suggested.includes(k);}));
    if(draft.abilityMethod==="colville"&&draft.colvillePool){
      const sortedIdx=draft.colvillePool.map(function(v,i){return{v:v,i:i};}).sort(function(a,b){return b.v-a.v;}).map(function(x){return x.i;});
      order.forEach(function(k,idx){draft.colvilleAssign[k]=sortedIdx[idx];});
    }else{
      const arr=[15,14,13,12,10,8];
      draft.abilityMethod="standard";
      order.forEach(function(k,idx){draft.baseScores[k]=arr[idx];});
    }
  }

  const FOES=["Beasts","Evil Men","Giants","Monstrosities","Orcs","Undead"];
  const LANDS=["Arthedain","Cardolan","Enedwaith","Eregion","Lindon","Rhudaur"];
  // Dwarves of Erebor choose artisan's tools twice (culture, then Wrights of the Mountain).
  function secondToolChoices(){const c=getCulture(),sc=getSubculture();return (c.toolChoice&&sc&&sc.toolChoice)||null;}
  function secondTool(){const list=secondToolChoices();return list?(list.includes(draft.subToolPick)?draft.subToolPick:list[1]):"";}
  function wrightsExpertise(){
    const c=getCulture();
    if(!secondToolChoices())return "";
    const first=c.toolChoice.includes(draft.cultureToolPick)?draft.cultureToolPick:c.toolChoice[0];
    return first===secondTool()?first:"";
  }

  // Equipment entries such as "@simple-melee:Spear" mean "any of that kind, Spear unless changed".
  function weaponChoices(kind){
    return Object.keys(DATA.WEAPONS).filter(function(n){
      const p=DATA.WEAPONS[n].properties||"";
      return new RegExp(kind.split("-")[0],"i").test(p)&&(!/melee/.test(kind)||!/ammunition/i.test(p));
    });
  }
  function gearName(entry,key){
    if(entry.charAt(0)!=="@")return entry;
    const parts=entry.slice(1).split(":"), pick=(draft.weaponPicks||{})[key];
    return weaponChoices(parts[0]).includes(pick)?pick:parts[1];
  }

  function activeRawTools(){
    const c=getCulture(),sc=getSubculture(),bg=getBackground(),cal=getCalling(),v=getChosenVirtue(), raw=[];
    const cChoice=c.toolChoice||(sc&&sc.toolChoice)||null;
    if(cChoice)raw.push({src:sc?sc.name:c.name,val:cChoice.includes(draft.cultureToolPick)?draft.cultureToolPick:cChoice[0]});
    if(secondTool())raw.push({src:"Wrights of the Mountain",val:secondTool()});
    if(sc&&sc.toolFixed)raw.push({src:sc.name,val:sc.toolFixed});
    const bgPick=(bg.tools&&bg.tools.includes(draft.bgToolPick))?draft.bgToolPick:((bg.tools&&bg.tools[0])||"");
    if(bgPick)raw.push({src:"Background: "+bg.name,val:bgPick});
    if(cal.toolCount>=1)raw.push({src:"Calling: "+cal.name,val:cal.toolPool.includes(draft.callingToolPick1)?draft.callingToolPick1:cal.toolPool[0]});
    if(cal.toolCount>=2)raw.push({src:"Calling: "+cal.name,val:cal.toolPool.includes(draft.callingToolPick2)?draft.callingToolPick2:(cal.toolPool[1]||cal.toolPool[0])});
    if(v&&v.id==="mastery"&&draft.virtueMasteryProfType==="tool"&&draft.virtueMasteryNewPick){
      raw.push({src:"Virtue: Mastery",val:draft.virtueMasteryNewPick});
    }
    return raw;
  }
  function resolveToolName(raw){
    if(!raw)return "";
    if(/musical instrument/i.test(raw))return draft.instrumentPick||DATA.INSTRUMENTS[0];
    if(/gaming set/i.test(raw))return draft.gamingSetPick||DATA.GAMING_SETS[0];
    return raw;
  }
  function selectedToolList(){
    const list=activeRawTools().map(function(x){return resolveToolName(x.val);}).filter(Boolean);
    const c=getCulture();
    if(/hobbits|bree/i.test(c.name))list.push("Pipes");
    return Array.from(new Set(list));
  }
  function needsInstrumentPicker(){return activeRawTools().some(function(x){return /musical instrument/i.test(x.val);});}
  function needsGamingPicker(){return activeRawTools().some(function(x){return /gaming set/i.test(x.val);});}

  function baseSkillsBeforeVirtueSet(){
    const c=getCulture(),sc=getSubculture(),bg=getBackground();
    const bgSkills=bg.skillChoices?(draft.bgSkillPicks||[]):(bg.skills||[]);
    return new Set([].concat(c.skills||[],(sc&&sc.skills)||[],bgSkills,draft.cultureSkillPicks||[],draft.callingSkillPicks||[]));
  }
  function grantedSkillsSet(){
    const set=baseSkillsBeforeVirtueSet(), v=getChosenVirtue();
    if(v){
      if(v.id==="mastery"&&draft.virtueMasteryProfType==="skill"&&draft.virtueMasteryNewPick)set.add(draft.virtueMasteryNewPick);
      else if(v.id==="dwarf-friend")set.add("persuasion");
      else if(v.id==="friendly-familiar")set.add("insight");
      else if(v.id==="news-from-bree")set.add("investigation");
    }
    return set;
  }
  function finalExpertiseSet(){
    const set=new Set((draft.expertisePicks||[]).filter(function(x){return x.indexOf("tool:")!==0;})), v=getChosenVirtue(), base=baseSkillsBeforeVirtueSet();
    if(v){
      if(v.id==="dwarf-friend")set.add("persuasion");
      else if(v.id==="friendly-familiar")set.add("insight");
      else if(v.id==="news-from-bree"&&base.has("investigation"))set.add("investigation");
      else if(v.id==="mastery"){
        const expPick=draft.virtueMasteryExpPick||"";
        if(expPick.startsWith("skill:"))set.add(expPick.slice(6));
      }
    }
    return set;
  }
  function buildProficiencySources(){
    const c=getCulture(),sc=getSubculture(),bg=getBackground(),cal=getCalling(),v=getChosenVirtue(), sources={};
    function addSrc(item,src){if(!item)return;sources[item]=sources[item]?sources[item]+"; "+src:src;}
    (c.skills||[]).forEach(function(s){addSrc("skill:"+s,c.name+" Cultural Trait");});
    (sc&&sc.skills||[]).forEach(function(s){addSrc("skill:"+s,sc.name+" Subculture");});
    const bgSkills=bg.skillChoices?(draft.bgSkillPicks||[]):(bg.skills||[]);
    bgSkills.forEach(function(s){addSrc("skill:"+s,"Background: "+bg.name);});
    (draft.cultureSkillPicks||[]).forEach(function(s){addSrc("skill:"+s,c.name+" Skill Choice");});
    (draft.callingSkillPicks||[]).forEach(function(s){addSrc("skill:"+s,"Calling: "+cal.name);});
    if(v){
      if(v.id==="confidence")addSrc("save:"+draft.virtueSavePick,"Virtue: Confidence");
      if(v.id==="mastery"){
        if(draft.virtueMasteryProfType==="skill"&&draft.virtueMasteryNewPick)addSrc("skill:"+draft.virtueMasteryNewPick,"Virtue: Mastery");
        if(draft.virtueMasteryProfType==="weapon"&&draft.virtueMasteryNewPick)addSrc(draft.virtueMasteryNewPick,"Virtue: Mastery");
      }
      if(v.id==="dwarf-friend")addSrc("skill:persuasion","Virtue: Dwarf-Friend (Expertise)");
      if(v.id==="friendly-familiar")addSrc("skill:insight","Virtue: Friendly and Familiar (Expertise)");
      if(v.id==="news-from-bree")addSrc("skill:investigation","Virtue: Strange as News from Bree");
    }
    activeRawTools().forEach(function(t){addSrc(resolveToolName(t.val),t.src);});
    if(/hobbits|bree/i.test(c.name))addSrc("Pipes",c.name+" (Pipe-weed Lore)");
    cal.saves.forEach(function(sv){addSrc("save:"+sv,"Calling: "+cal.name);});
    ((sc&&sc.armorProfs)||cal.armorProfs).split(",").forEach(function(a){addSrc(a.trim(),sc&&sc.armorProfs?sc.name:"Calling: "+cal.name);});
    if(cal.weaponProfs)cal.weaponProfs.split(",").forEach(function(w){addSrc(w.trim(),"Calling: "+cal.name);});
    if(c.weaponProfs)c.weaponProfs.split(",").forEach(function(w){addSrc(w.trim(),c.name+" Cultural Trait");});
    c.languages.split(",").forEach(function(l){addSrc(l.trim(),c.name);});
    if(sc&&sc.languages)sc.languages.split(",").forEach(function(l){addSrc(l.trim(),sc.name);});
    return sources;
  }

  function skillLabelWithStat(skId){
    const meta=DATA.SKILLS.find(function(x){return x[0]===skId;}); if(!meta)return skId;
    const ab=finalAbilities();
    return '<strong>'+meta[2]+'</strong> <span style="color:var(--accent-ink)">('+meta[1].toUpperCase()+' '+fmt(mod(ab[meta[1]]))+')</span>';
  }

  function renderSkillCheckPill(sk, attrName, checked, disabled){
    return '<div class="check-pill'+(disabled?' locked':'')+'">'+
      '<label class="check-main"><input type="checkbox" '+attrName+'="'+sk+'" '+(checked?'checked':'')+' '+(disabled?'disabled':'')+'><span>'+skillLabelWithStat(sk)+'</span></label>'+
      '<button type="button" class="info-btn" data-inspect-skill="'+sk+'" title="Read what '+esc(sk)+' does">ⓘ</button></div>';
  }

  function buildInventory(){
    const c=getCulture(),cal=getCalling(); const list=[]; let idx=1;
    function pushItem(obj){list.push(Object.assign({id:"itm-"+Date.now()+"-"+(idx++)},obj));}
    cal.equipGroups.forEach(function(grp,gi){
      const opt=grp.options[draft.equipChoices[gi]||0]||grp.options[0];
      const oi=grp.options.indexOf(opt);
      opt.items.forEach(function(entry,ii){
        const itemName=gearName(entry,cal.id+"-"+gi+"-"+oi+"-"+ii);
        if(DATA.WEAPONS[itemName])pushItem(Object.assign({equipped:true},DATA.WEAPONS[itemName]));
        else if(DATA.ARMOURS[itemName])pushItem(Object.assign({equipped:true},DATA.ARMOURS[itemName]));
        else if(DATA.EXTRA_GEAR[itemName])pushItem(Object.assign({equipped:false},DATA.EXTRA_GEAR[itemName]));
        else pushItem({name:itemName,category:"Gear",qty:1,load:2,desc:"Starting calling equipment."});
      });
    });
    selectedToolList().forEach(function(t){pushItem({name:t,category:"Gear",qty:1,load:2,desc:"Artisan, musical, or adventuring tool granted by your origin or training."});});
    (DATA.STARTING_PACKS[c.living]||DATA.STARTING_PACKS.Common).forEach(pushItem);
    return list;
  }

  function calculatePreviewStats(){
    const ab=finalAbilities(),c=getCulture(),cal=getCalling(),v=getChosenVirtue();
    const conM=mod(ab.con),dexM=mod(ab.dex);
    const maxHp=cal.hitDie+conM+Number(c.hpPerLevel||0)+(v&&v.hpPerLevel?1:0);
    const inv=buildInventory();
    const armor=inv.find(function(i){return i.equipped&&i.category==="Armor";});
    const shield=inv.find(function(i){return i.equipped&&i.category==="Shield";});
    let ac=10+dexM;
    if(armor)ac=armor.acBase+Math.min(dexM,armor.maxDex==null?99:armor.maxDex);
    else if(cal.id==="messenger")ac=10+dexM+mod(ab.cha);
    else if(cal.id==="scholar")ac=10+dexM+mod(ab.wis);
    if(shield)ac+=2; else if(v&&v.acBonus)ac+=v.acBonus;
    let speed=c.speed; if(cal.id==="messenger")speed+=5;
    return{ab:ab,maxHp:Math.max(1,maxHp),ac:ac,speed:speed,inv:inv};
  }

  function getMissingItems(){
    const c=getCulture(),bg=getBackground(),cal=getCalling(),missing=[];
    if(!draft.name.trim())missing.push("Hero Name");
    if(bg.skillChoices&&draft.bgSkillPicks.length<bg.skillChoices.count)missing.push(bg.name+" Skills ("+draft.bgSkillPicks.length+"/"+bg.skillChoices.count+")");
    if(c.skillChoices&&draft.cultureSkillPicks.length<c.skillChoices.count)missing.push(c.name+" Skills ("+draft.cultureSkillPicks.length+"/"+c.skillChoices.count+")");
    if(draft.callingSkillPicks.length<cal.skillCount)missing.push(cal.name+" Skills ("+draft.callingSkillPicks.length+"/"+cal.skillCount+")");
    if(cal.id==="treasure-hunter"&&draft.expertisePicks.length<2)missing.push("Treasure Hunter Expertise ("+draft.expertisePicks.length+"/2)");
    if(cal.id==="champion"&&!draft.fightingStylePick)missing.push("Fighting Style");
    if(cal.id==="warden"&&!draft.favouredFoe)missing.push("Favoured Foe");
    if(cal.id==="warden"&&!draft.wardedLand)missing.push("Warded Land");
    if(draft.abilityMethod==="colville"&&!draft.colvillePool)missing.push("Ability Rolls");
    return missing;
  }

  function masteryOptionsList(profType){
    if(profType==="skill")return DATA.SKILLS.map(function(sk){return{val:sk[0],label:sk[2]+" ("+sk[1].toUpperCase()+")"};});
    if(profType==="tool")return DATA.ALL_TOOLS.map(function(t){return{val:t,label:t};});
    return Object.keys(DATA.WEAPONS).map(function(w){return{val:w,label:w};});
  }
  function masteryExpertiseOptions(){
    const skills=Array.from(grantedSkillsSet()).map(function(skId){
      const meta=DATA.SKILLS.find(function(x){return x[0]===skId;});
      return{val:"skill:"+skId,label:"Skill: "+(meta?meta[2]:skId)};
    });
    const tools=selectedToolList().map(function(t){return{val:"tool:"+t,label:"Tool: "+t};});
    return skills.concat(tools);
  }

  function weaponSelects(grp,gi,chosen){
    const oi=grp.options[chosen]?chosen:0, cal=getCalling();
    const html=grp.options[oi].items.map(function(entry,ii){
      if(entry.charAt(0)!=="@")return "";
      const kind=entry.slice(1).split(":")[0], key=cal.id+"-"+gi+"-"+oi+"-"+ii, current=gearName(entry,key);
      return '<label>'+(/^simple/.test(kind)?"Which simple weapon?":"Which martial weapon?")+'<select data-weapon-key="'+key+'">'+weaponChoices(kind).map(function(n){return '<option'+(n===current?' selected':'')+'>'+esc(n)+'</option>';}).join("")+'</select></label>';
    }).join("");
    return html?'<div class="form-grid">'+html+'</div>':"";
  }

  function buildCharacterPayload(isFinal){
    const c=getCulture(),sc=getSubculture(),bg=getBackground(),cal=getCalling(),v=getChosenVirtue();
    const st=calculatePreviewStats(),skillMap={},saveMap={};
    grantedSkillsSet().forEach(function(k){skillMap[k]=true;});
    cal.saves.forEach(function(k){saveMap[k]=true;});
    if(v&&v.id==="confidence"&&draft.virtueSavePick)saveMap[draft.virtueSavePick]=true;
    const features=[].concat(
      c.traits.map(function(t){return{title:t.title,kind:"culture",desc:t.desc};}),
      cal.lvl1Features.map(function(f){return{title:f.title,kind:"calling",desc:f.desc};})
    );
    const toolExpertise=(cal.id==="treasure-hunter"?draft.expertisePicks:[]).filter(function(x){return x.indexOf("tool:")===0;}).map(function(x){return x.slice(5);});
    if(toolExpertise.length)features.push({title:"Tool Expertise: "+toolExpertise.join(", "),kind:"calling",desc:"Double proficiency bonus on checks with these tools."});
    if(wrightsExpertise())features.push({title:"Wrights of the Mountain: "+wrightsExpertise(),kind:"culture",desc:"Double proficiency bonus on checks with these tools."});
    if(cal.id==="warden"&&draft.favouredFoe)features.push({title:"Favoured Foe: "+draft.favouredFoe,kind:"calling",desc:"Add Wisdom modifier to damage and to saves against "+draft.favouredFoe+"."});
    if(cal.id==="warden"&&draft.wardedLand)features.push({title:"Warded Land: "+draft.wardedLand,kind:"calling",desc:"Double proficiency on Intelligence and Wisdom checks related to "+draft.wardedLand+"."});
    if(v){
      let vDesc=v.desc;
      if(v.id==="confidence")vDesc+=" (Chosen save: "+draft.virtueSavePick.toUpperCase()+")";
      if(v.id==="mastery"){
        const expVal=draft.virtueMasteryExpPick||"";
        if(expVal.startsWith("tool:"))vDesc+=" (Tool Expertise: "+expVal.slice(5)+")";
      }
      features.push({title:"Virtue: "+v.name,kind:"virtue",desc:vDesc});
    }
    let crafts=[];
    if(cal.id==="scholar"){
      const cr=DATA.CRAFTS.find(function(x){return x.id===draft.scholarCraftId;});
      if(cr){crafts=[{id:cr.id,name:cr.name,desc:cr.desc}];features.push({title:"Craft: "+cr.name,kind:"calling",desc:cr.desc});}
    }
    const weaponList=[cal.weaponProfs,c.weaponProfs,(v&&v.id==="mastery"&&draft.virtueMasteryProfType==="weapon"?draft.virtueMasteryNewPick:"")].filter(Boolean);
    const startSilver=c.living==="Prosperous"?20:c.living==="Frugal"?10:15;
    const missing=getMissingItems();
    const charObj=STORE.createStarterCharacter({
      id:draft.savedId||undefined,
      name:draft.name.trim()||("Unnamed "+c.name+" "+cal.name),
      culture:c.name, subculture:sc&&c.id!=="elves"?sc.name:"",
      calling:cal.name, background:bg.name, level:1, standard_of_living:c.living,
      theme:"ranger-dark", portrait_url:draft.portraitUrl, is_active_company:draft.joinCompany
    });
    charObj.sheet=Object.assign(charObj.sheet,{
      isDraft:isFinal?false:missing.length>0,
      missingItems:isFinal?[]:missing,
      draftSnapshot:Object.assign({},draft),
      coins:{g:0,s:startSilver,c:0},
      // The sheet adds the Messenger's Tireless and Swift speed itself.
      speed:c.speed, fightingStyle:cal.id==="champion"?draft.fightingStylePick:"", hitDie:"1d"+cal.hitDie, ac:st.ac, maxHp:st.maxHp, currentHp:st.maxHp,
      shadowPath:cal.shadowPath, abilities:st.ab, savingThrows:saveMap,
      shadowAdvantages:c.shadowAdv||[], skills:skillMap, expertise:Array.from(finalExpertiseSet()),
      armorProfs:(sc&&sc.armorProfs)||cal.armorProfs,
      weaponProfs:weaponList.join(", "),
      toolLangs:[selectedToolList().join(", "),c.languages,sc&&sc.languages].filter(Boolean).join(" · "),
      proficiencySources:buildProficiencySources(),
      inventory:st.inv, features:features, crafts:crafts, craftSlots:cal.id==="scholar"?1:0,
      bonds:bg.features, bgTheme:draft.bgTheme, outlineTheme:draft.outlineTheme,
      portraitFrame:draft.portraitFrame, portraitCrop:draft.portraitCrop, notes:draft.notes,
      dutyBonuses:{
        guide:mod(st.ab.wis)+(skillMap.travel?2:0), scout:mod(st.ab.wis)+(skillMap.explore?2:0),
        lookout:mod(st.ab.wis)+(skillMap.perception?2:0), hunter:mod(st.ab.wis)+(skillMap.hunting?2:0)
      }
    });
    return charObj;
  }

  async function saveDraftNow(isFinal){
    if(disposed||!session||editing)return null;
    const badge=document.getElementById("draftBadge");
    if(badge)badge.textContent="Saving Draft…";
    const saved=await STORE.saveCharacter(buildCharacterPayload(isFinal));
    if(disposed)return saved;
    draft.savedId=saved.id;
    if(mountOpts.onDraftSaved){mountOpts.onDraftSaved(saved);}
    else{try{history.replaceState(null,"","create.html?id="+encodeURIComponent(saved.id));}catch(_){}}
    const missing=getMissingItems();
    if(badge)badge.textContent=isFinal?"Saved":(missing.length?"Draft Saved ("+missing.length+" incomplete)":"Draft Saved (Complete)");
    return saved;
  }

  function scheduleDraftSave(){
    if(disposed||editing)return;
    clearTimeout(saveTimer);
    saveTimer=setTimeout(function(){saveDraftNow(false).catch(function(){});},600);
  }

  function compressImageFile(file){
    return new Promise(function(resolve,reject){
      const isImgType=file&&typeof file.type==="string"&&file.type.startsWith("image/");
      const isImgName=file&&typeof file.name==="string"&&/\.(png|jpe?g|webp|gif|bmp|avif|svg|jfif)$/i.test(file.name);
      if(!file||(!isImgType&&!isImgName)){reject(new Error("Please choose a valid image file (PNG, JPG, WebP, or GIF)."));return;}
      const r=new FileReader();
      r.onerror=function(){reject(new Error("Could not read the selected image file."));};
      r.onload=function(){
        const img=new Image();
        img.onerror=function(){reject(new Error("That image format could not be decoded. Try PNG or JPG."));};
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
  function showError(msg){if(disposed)return;const el=document.getElementById("stepError");if(el){el.textContent=msg||"";el.hidden=!msg;}}
  function applyLiveTheme(){themeRoot.setAttribute("data-bg",draft.bgTheme);themeRoot.setAttribute("data-outline",draft.outlineTheme);}

  function renderTabs(){
    const box=document.getElementById("stepTabs"); box.replaceChildren();
    STEP_NAMES.forEach(function(pair,i){
      const b=document.createElement("button"); b.type="button"; b.className="step-btn";
      if(i===step)b.setAttribute("aria-current","step");
      b.innerHTML="<small>Step "+pair[0]+"</small><strong>"+pair[1]+"</strong>";
      b.addEventListener("click",function(){if(i<=step||validateStep(step)){step=i;renderStep();}});
      box.appendChild(b);
    });
  }

  function validateStep(sIdx){
    showError("");
    const c=getCulture(),bg=getBackground(),cal=getCalling();
    if(sIdx===3){
      if(draft.abilityMethod==="pointbuy"){
        const spent=AB_KEYS.reduce(function(sum,k){return sum+(POINT_COST[draft.baseScores[k]]||0);},0);
        if(spent>27){showError("Point Buy allows at most 27 points (currently "+spent+").");return false;}
      }
      if(draft.abilityMethod==="colville"&&!draft.colvillePool){showError("Click 'Roll 4d6 Drop Lowest' first.");return false;}
    }
    if(sIdx===4){
      if(bg.skillChoices&&draft.bgSkillPicks.length<bg.skillChoices.count){showError("Select "+bg.skillChoices.count+" background skill(s) for "+bg.name+".");return false;}
      if(c.skillChoices&&draft.cultureSkillPicks.length<c.skillChoices.count){showError("Select "+c.skillChoices.count+" cultural skill(s).");return false;}
      if(draft.callingSkillPicks.length<cal.skillCount){showError("Select "+cal.skillCount+" calling skill(s).");return false;}
      if(cal.id==="treasure-hunter"&&draft.expertisePicks.length<2){showError("Treasure Hunters choose 2 Expertise proficiencies.");return false;}
      if(cal.id==="champion"&&!draft.fightingStylePick){showError("Choose a Fighting Style.");return false;}
      if(cal.id==="warden"&&(!draft.favouredFoe||!draft.wardedLand)){showError("Choose a Favoured Foe and a Warded Land.");return false;}
    }
    if(sIdx===6&&!draft.name.trim()){showError("Give your hero a name (or click Suggest) before continuing.");return false;}
    return true;
  }

  function renderStep(){
    applyLiveTheme(); renderTabs(); showError(""); scheduleDraftSave();
    document.getElementById("prevBtn").disabled=step===0;
    document.getElementById("nextBtn").textContent=step<7?"Continue →":!editing?"Save & Open Character Sheet →":session.role==="lorekeeper"?"Save Changes →":"Send to Loremaster →";
    document.getElementById("stepProgress").textContent="Step "+(step+1)+" of 8";

    const guideEl=document.getElementById("stepGuide");
    if(guideEl){
      guideEl.innerHTML=STEP_GUIDES[step]||"";
      guideEl.hidden=!STEP_GUIDES[step];
    }

    const body=document.getElementById("stepBody"), c=getCulture(), sc=getSubculture(), bg=getBackground(), cal=getCalling();

    if(step===0){
      document.getElementById("stepTitle").textContent="1. Heroic Culture & Subculture";
      document.getElementById("stepIntro").textContent="Choose one of the six Heroic Cultures of Middle-earth from Chapter 3.";
      let html='<div class="choice-grid">'+DATA.CULTURES.map(function(item){
        const asiTxt=Object.entries(item.asi).map(function(e){return "+"+e[1]+" "+e[0].toUpperCase();}).join(", ")+(item.anyAsi?", +1 Any":"");
        return '<button type="button" class="choice-card" data-culture="'+item.id+'" aria-pressed="'+(item.id===c.id)+'">'+
          '<div class="choice-emblem">'+(EMBLEMS[item.id]||"")+'</div><div class="choice-body"><strong>'+esc(item.name)+'</strong><span class="muted">'+esc(item.summary)+'</span>'+
          '<div class="tags"><span class="tag">'+asiTxt+'</span><span class="tag">'+item.size+' · '+item.speed+' ft.</span><span class="tag">'+item.living+'</span></div></div></button>';
      }).join("")+'</div>';

      html+='<div class="lore-box"><p class="lore-quote">“'+esc(c.quote)+'”</p><p style="margin:0 0 10px">'+esc(c.lore)+'</p>'+
        '<div class="tags"><span class="tag">Adventuring Age: '+esc(c.age)+'</span><span class="tag">Languages: '+esc(c.languages)+'</span><span class="tag">Standard of Living: '+esc(c.living)+'</span></div>'+
        '<p style="margin:10px 0 0"><strong>Cultural Traits:</strong> '+c.traits.map(function(t){return esc(t.title)+" — "+esc(t.desc);}).join(" · ")+'</p></div>';

      if(c.subcultures.length>1){
        html+='<h3 style="margin:18px 0 4px">Choose Subculture</h3><p class="muted" style="margin:0 0 8px">Your subculture represents the specific branch of your people and grants extra ability bonuses or training.</p><div class="choice-grid">'+c.subcultures.map(function(sub){
          return '<button type="button" class="choice-card" data-sub="'+sub.id+'" aria-pressed="'+(sc&&sub.id===sc.id)+'"><div class="choice-body"><strong>'+esc(sub.name)+'</strong><span class="muted">'+esc(sub.desc)+'</span></div></button>';
        }).join("")+'</div>';
        if(sc&&sc.lore)html+='<div class="lore-box"><p class="lore-quote">'+esc(sc.quote||"")+'</p><p style="margin:0">'+esc(sc.lore)+'</p></div>';
      }
      if(c.anyAsi){
        html+='<div class="form-grid" style="margin-top:14px"><label>Ranger +1 Ability Choice<select id="rangerAsiSel">'+
          AB_KEYS.map(function(k){return '<option value="'+k+'"'+(draft.rangerAnyAsi===k?' selected':'')+'>'+AB_NAMES[k]+'</option>';}).join("")+'</select></label></div>';
      }
      body.innerHTML=html;
      body.querySelectorAll("[data-culture]").forEach(function(b){b.addEventListener("click",function(){draft.cultureId=b.dataset.culture;const nc=getCulture();draft.subcultureId=nc.subcultures[0]?nc.subcultures[0].id:"";draft.backgroundIdx=0;draft.bgSkillPicks=[];draft.cultureSkillPicks=[];draft.cultureToolPick="";draft.bgToolPick="";draft.virtueId=nc.startingVirtue?getAllVirtuesForCulture()[0].id:"";renderStep();});});
      body.querySelectorAll("[data-sub]").forEach(function(b){b.addEventListener("click",function(){draft.subcultureId=b.dataset.sub;draft.cultureToolPick="";renderStep();});});
      const rSel=document.getElementById("rangerAsiSel"); if(rSel)rSel.addEventListener("change",function(){draft.rangerAnyAsi=this.value;scheduleDraftSave();});
    }

    else if(step===1){
      document.getElementById("stepTitle").textContent="2. Background ("+c.name+")";
      document.getElementById("stepIntro").textContent="Each background grants two skill proficiencies, a starting tool, and two distinctive features.";
      let html='<div class="choice-grid">'+c.backgrounds.map(function(item,idx){
        const skillText=item.skillChoices
          ? "Choose "+item.skillChoices.count+" of "+item.skillChoices.pool.map(function(s){return DATA.SKILLS.find(function(x){return x[0]===s;})[2];}).join(", ")
          : item.skills.map(function(s){return DATA.SKILLS.find(function(x){return x[0]===s;})[2];}).join(", ");
        return '<button type="button" class="choice-card" data-bg-idx="'+idx+'" aria-pressed="'+(idx===draft.backgroundIdx)+'"><div class="choice-body">'+
          '<strong>'+esc(item.name)+'</strong>'+
          (item.goodAt?'<span class="muted"><strong>Good for:</strong> '+esc(item.goodAt)+'</span>':'')+
          '<span class="muted">Skills: '+esc(skillText)+' · Tool: '+esc(item.tools.join(" or "))+'</span>'+
          '<div class="tags"><span class="tag">'+esc(item.features)+'</span></div></div></button>';
      }).join("")+'</div>';
      const bgToolSelected=(bg.tools&&bg.tools.includes(draft.bgToolPick))?draft.bgToolPick:((bg.tools&&bg.tools[0])||"");
      const previewSkills=bg.skillChoices?bg.skillChoices.pool:bg.skills;
      html+='<div class="lore-box"><strong class="serif" style="font-size:18px">'+esc(bg.name)+'</strong>'+
        '<p style="margin:6px 0">'+esc(bg.lore||"")+'</p>'+
        (bg.goodAt?'<p style="margin:6px 0"><strong>What this background is good at:</strong> '+esc(bg.goodAt)+'</p>':'')+
        '<div class="inline-chip-row"><strong style="font-size:13px">'+(bg.skillChoices?'Choose 2 of these skills on Step 5 (click to inspect):':'Skills (click to inspect):')+'</strong>'+
        previewSkills.map(function(s){const meta=DATA.SKILLS.find(function(x){return x[0]===s;});return '<button type="button" class="inline-chip" data-inspect-skill="'+s+'">'+esc(meta?meta[2]:s)+' ⓘ</button>';}).join("")+
        '</div>'+
        '<div class="inline-chip-row"><strong style="font-size:13px">Tool:</strong>'+
        bg.tools.map(function(t){return '<button type="button" class="inline-chip" data-inspect-tool="'+esc(t)+'">'+esc(t)+' ⓘ</button>';}).join("")+
        '</div>'+
        '<div class="tags" style="margin-top:10px"><span class="tag">Distinctive Features: '+esc(bg.features)+'</span></div></div>';
      if(bg.tools.length>1){
        html+='<div class="form-grid"><label>Choose Background Tool<div class="tool-row"><select id="bgToolSel">'+bg.tools.map(function(t){return '<option'+((bgToolSelected)===t?' selected':'')+'>'+esc(t)+'</option>';}).join("")+'</select><button type="button" class="info-btn" data-inspect-tool-select="bgToolSel" title="Read what this tool does">ⓘ</button></div></label></div>';
      }
      body.innerHTML=html;
      body.querySelectorAll("[data-bg-idx]").forEach(function(b){b.addEventListener("click",function(){draft.backgroundIdx=Number(b.dataset.bgIdx);draft.bgSkillPicks=[];draft.bgToolPick="";renderStep();});});
      const tSel=document.getElementById("bgToolSel"); if(tSel)tSel.addEventListener("change",function(){draft.bgToolPick=this.value;scheduleDraftSave();});
    }

    else if(step===2){
      document.getElementById("stepTitle").textContent="3. Calling";
      document.getElementById("stepIntro").textContent="Choose your adventurer’s vocation in Middle-earth.";
      const chosenCraft=DATA.CRAFTS.find(function(cr){return cr.id===draft.scholarCraftId;})||DATA.CRAFTS[0];
      body.innerHTML='<div class="choice-grid">'+DATA.CALLINGS.map(function(item){
        return '<button type="button" class="choice-card" data-call="'+item.id+'" aria-pressed="'+(item.id===cal.id)+'">'+
          '<div class="choice-emblem">'+(EMBLEMS[item.id]||"")+'</div><div class="choice-body"><strong>'+esc(item.name)+'</strong><span class="muted">'+esc(item.summary)+'</span>'+
          '<div class="tags"><span class="tag">d'+item.hitDie+' HD</span><span class="tag">'+item.saves.join("/").toUpperCase()+' Saves</span><span class="tag">'+item.skillCount+' Skills</span></div></div></button>';
      }).join("")+'</div>'+
      '<div class="lore-box"><p class="lore-quote">“'+esc(cal.quote)+'”</p><p style="margin:0 0 10px">'+esc(cal.lore)+'</p>'+
        '<p style="margin:0 0 8px"><strong>Training:</strong> Armour: '+esc(cal.armorProfs)+' · Weapons: '+esc(cal.weaponProfs)+' · Saving Throws: '+esc(cal.saves.join(", ").toUpperCase())+'</p>'+
        '<p style="margin:0"><strong>Level 1 Features:</strong><br>'+cal.lvl1Features.map(function(f){return "• <strong>"+esc(f.title)+":</strong> "+esc(f.desc);}).join("<br>")+'</p></div>'+
      (cal.id==="scholar"
        ? '<div class="lore-box" style="margin-top:16px">'+
            '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">'+
              '<strong class="serif" style="font-size:18px;color:var(--accent-ink)">Scholar Crafts &amp; Craft Slots</strong>'+
              '<button type="button" id="browseCraftsBtn" class="info-btn">Browse All 8 Crafts ⓘ</button>'+
            '</div>'+
            '<p style="margin:0 0 8px">Crafts replace D&amp;D spellcasting in LOTR 5E—they are ancient, almost-magical techniques passed down through song, runes, herbs, and lore.</p>'+
            '<p class="muted" style="margin:0 0 10px"><strong>How Craft Slots work:</strong> You start at Level 1 with <strong>1 Craft Slot</strong> and learn <strong>1 Craft</strong> (gaining another slot &amp; Craft at Levels 3, 5, 7, and 9). Passive perks work anytime; active effects spend 1 Craft Slot and <strong>refresh on a Short or Long Rest</strong>.</p>'+
            '<label style="display:block;font-size:13px;color:var(--muted)">Choose Your Starting Craft<select id="craftSel" style="margin-top:5px">'+DATA.CRAFTS.map(function(cr){return '<option value="'+cr.id+'"'+(chosenCraft.id===cr.id?' selected':'')+'>'+esc(cr.name)+'</option>';}).join("")+'</select></label>'+
            '<div id="craftPreviewBox" style="margin-top:10px;padding:10px 12px;border:1px solid var(--line);border-radius:5px;background:var(--card)"><strong>'+esc(chosenCraft.name)+':</strong> '+esc(chosenCraft.desc)+'</div>'+
          '</div>'
        : '');
      body.querySelectorAll("[data-call]").forEach(function(b){b.addEventListener("click",function(){draft.callingId=b.dataset.call;draft.callingSkillPicks=[];draft.callingToolPick1="";draft.callingToolPick2="";draft.equipChoices={};renderStep();});});
      const crSel=document.getElementById("craftSel");
      if(crSel)crSel.addEventListener("change",function(){
        draft.scholarCraftId=this.value;
        const picked=DATA.CRAFTS.find(function(cr){return cr.id===crSel.value;});
        const box=document.getElementById("craftPreviewBox");
        if(box&&picked)box.innerHTML='<strong>'+esc(picked.name)+':</strong> '+esc(picked.desc);
        scheduleDraftSave();
      });
      const bCrafts=document.getElementById("browseCraftsBtn");
      if(bCrafts)bCrafts.addEventListener("click",function(){
        openInfoModal("All 8 Crafts (LOTR 5E)",
          '<p class="muted">Scholars learn 1 Craft at Levels 1, 3, 5, 7, and 9 (up to 5). Other Callings can pick a Craft instead of a Virtue at Levels 2, 6, or 10. Active Craft uses spend 1 Craft Slot (restored on a Short or Long Rest; Fellowship-Phase item upgrades remain active until the next Fellowship Phase).</p><ul>'+
          DATA.CRAFTS.map(function(cr){return '<li style="margin-bottom:8px"><strong>'+esc(cr.name)+':</strong> '+esc(cr.desc)+'</li>';}).join("")+'</ul>');
      });
    }

    else if(step===3){
      document.getElementById("stepTitle").textContent="4. Ability Scores";
      document.getElementById("stepIntro").textContent="Assign base scores below. Cultural, Subcultural, and Virtue bonuses are added automatically.";
      const spent=AB_KEYS.reduce(function(sum,k){return sum+(POINT_COST[draft.baseScores[k]]||0);},0);
      const ab=finalAbilities();
      let html='<div class="lore-box" style="margin-top:4px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">'+
        '<div><strong>Suggested Priority for '+esc(cal.name)+':</strong> '+cal.suggested.map(function(k){return AB_NAMES[k];}).join(" → ")+' <span class="muted">(suggestion only—assign however you wish)</span></div>'+
        '<button type="button" class="primary" id="suggestAbBtn">Auto-Assign Suggested</button></div>';

      html+='<div class="form-grid" style="align-items:end"><label>Generation Method<select id="abMethodSel">'+
        '<option value="standard"'+(draft.abilityMethod==="standard"?" selected":"")+'>Standard Array (15, 14, 13, 12, 10, 8)</option>'+
        '<option value="colville"'+(draft.abilityMethod==="colville"?" selected":"")+'>Matthew Colville</option>'+
        '<option value="pointbuy"'+(draft.abilityMethod==="pointbuy"?" selected":"")+'>Point Buy ('+spent+' / 27 pts)</option>'+
        '<option value="manual"'+(draft.abilityMethod==="manual"?" selected":"")+'>Manual Entry</option>'+
      '</select></label>';
      if(draft.abilityMethod==="colville"){
        const diceSummary=draft.colvilleDice
          ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">'+draft.colvilleDice.map(function(entry){
              const parts=entry.dice.map(function(d,i){
                return i===entry.droppedIdx?'<span style="opacity:.45;text-decoration:line-through">'+d+'</span>':'<span>'+d+'</span>';
              }).join(" + ");
              return '<span class="tag" style="text-transform:none;letter-spacing:0;font-size:12px">['+parts+'] = <strong>'+entry.total+'</strong></span>';
            }).join("")+'</div><div class="muted" style="font-size:12px;margin-top:4px">'+draft.colvilleDiscards+' set(s) rerolled to get at least two 16+ scores.</div>'
          : (draft.colvillePool?'<div class="muted" style="font-size:12px;margin-top:4px">Rolled: <strong>['+draft.colvillePool.join(", ")+']</strong> ('+draft.colvilleDiscards+' set(s) discarded)</div>':'');
        html+='<div><button type="button" class="primary" id="rollColvilleBtn">Roll 4d6 Drop Lowest</button>'+diceSummary+'</div>';
      }
      html+='</div><div class="ab-grid">';

      AB_KEYS.forEach(function(k){
        const base=getBaseScore(k), bonus=getBonusBreakdown(k), tot=ab[k], ov=draft.overrides[k];
        let baseCtrl="";
        if(draft.abilityMethod==="standard")baseCtrl='<select style="width:90px;padding:4px" data-base-ab="'+k+'">'+[15,14,13,12,10,8].map(function(n){return '<option value="'+n+'"'+(base===n?' selected':'')+'>'+n+'</option>';}).join("")+'</select>';
        else if(draft.abilityMethod==="colville")baseCtrl=draft.colvillePool?'<select style="width:90px;padding:4px" data-col-ab="'+k+'">'+draft.colvillePool.map(function(val,idx){return '<option value="'+idx+'"'+(draft.colvilleAssign[k]===idx?' selected':'')+'>'+val+'</option>';}).join("")+'</select>':'<span>—</span>';
        else if(draft.abilityMethod==="pointbuy")baseCtrl='<select style="width:110px;padding:4px" data-base-ab="'+k+'">'+[8,9,10,11,12,13,14,15].map(function(n){return '<option value="'+n+'"'+(base===n?' selected':'')+'>'+n+' ('+POINT_COST[n]+'p)</option>';}).join("")+'</select>';
        else baseCtrl='<input style="width:80px;padding:4px" type="number" min="3" max="20" data-base-ab="'+k+'" value="'+base+'">';

        html+='<div class="ab-calc-card"><div class="ab-calc-head"><span>'+AB_NAMES[k]+'</span>'+(cal.suggested.includes(k)?'<span class="tag">Recommended</span>':'')+'</div>'+
          '<div class="ab-calc-row highlight"><span>Total Score</span><strong>'+tot+'</strong></div>'+
          '<div class="ab-calc-row highlight"><span>Modifier</span><strong>'+fmt(mod(tot))+'</strong></div>'+
          '<div class="ab-calc-row"><span>Base Score</span>'+baseCtrl+'</div>'+
          '<div class="ab-calc-row"><span>Culture / Virtue Bonus</span><span>'+fmt(bonus)+'</span></div>'+
          '<div class="ab-calc-row"><span>Override Score</span><input style="width:70px;padding:4px" type="number" min="1" max="30" placeholder="—" data-ov-ab="'+k+'" value="'+esc(ov==null?"":ov)+'"></div></div>';
      });
      body.innerHTML=html+'</div>';

      document.getElementById("suggestAbBtn").addEventListener("click",function(){autoAssignSuggested();renderStep();});
      document.getElementById("abMethodSel").addEventListener("change",function(){
        draft.abilityMethod=this.value;
        if(this.value==="standard")draft.baseScores={str:8,dex:15,con:12,int:13,wis:14,cha:10};
        if(this.value==="colville"&&!draft.colvillePool)rollColvilleArray();
        renderStep();
      });
      const colBtn=document.getElementById("rollColvilleBtn"); if(colBtn)colBtn.addEventListener("click",function(){rollColvilleArray();renderStep();});
      body.querySelectorAll("[data-col-ab]").forEach(function(el){el.addEventListener("change",function(){const k=el.dataset.colAb,ni=Number(el.value);const sw=AB_KEYS.find(function(o){return o!==k&&draft.colvilleAssign[o]===ni;});if(sw)draft.colvilleAssign[sw]=draft.colvilleAssign[k];draft.colvilleAssign[k]=ni;renderStep();});});
      body.querySelectorAll("[data-base-ab]").forEach(function(el){el.addEventListener("change",function(){const k=el.dataset.baseAb,v=Number(el.value);if(draft.abilityMethod==="standard"){const sw=AB_KEYS.find(function(o){return o!==k&&draft.baseScores[o]===v;});if(sw)draft.baseScores[sw]=draft.baseScores[k];}draft.baseScores[k]=v;renderStep();});});
      body.querySelectorAll("[data-ov-ab]").forEach(function(el){el.addEventListener("change",function(){draft.overrides[el.dataset.ovAb]=el.value===""?null:Number(el.value);renderStep();});});
    }

    else if(step===4){
      document.getElementById("stepTitle").textContent="5. Skills, Tool Proficiency, and Starting Virtues";
      document.getElementById("stepIntro").textContent="Each skill shows its governing ability and your live modifier. Click ⓘ on any skill or tool to see what it does before choosing.";
      const fixed=new Set([].concat(c.skills||[],(sc&&sc.skills)||[],bg.skillChoices?[]:(bg.skills||[])));
      let html='<div class="inline-chip-row"><strong style="font-size:13.5px">Already Granted by Culture &amp; Background:</strong>'+
        Array.from(fixed).map(function(sk){return '<button type="button" class="inline-chip" data-inspect-skill="'+sk+'">'+skillLabelWithStat(sk)+' ⓘ</button>';}).join("")+'</div>';

      if(bg.skillChoices){
        html+='<h3 style="margin-top:16px">Background Skill Picks — '+esc(bg.name)+' ('+draft.bgSkillPicks.length+' / '+bg.skillChoices.count+')</h3><div class="check-grid">'+
          bg.skillChoices.pool.map(function(sk){
            const isFixed=fixed.has(sk), checked=isFixed||draft.bgSkillPicks.includes(sk);
            return renderSkillCheckPill(sk,"data-bg-skill",checked,isFixed);
          }).join("")+'</div>';
      }

      if(c.skillChoices){
        html+='<h3 style="margin-top:16px">Culture Skill Picks ('+draft.cultureSkillPicks.length+' / '+c.skillChoices.count+')</h3><div class="check-grid">'+
          c.skillChoices.pool.map(function(sk){
            const isFixed=fixed.has(sk)||draft.bgSkillPicks.includes(sk), checked=isFixed||draft.cultureSkillPicks.includes(sk);
            return renderSkillCheckPill(sk,"data-c-skill",checked,isFixed);
          }).join("")+'</div>';
      }

      html+='<h3 style="margin-top:16px">'+cal.name+' Skill Picks ('+draft.callingSkillPicks.length+' / '+cal.skillCount+')</h3><div class="check-grid">'+
        cal.skillPool.map(function(sk){
          const isFixed=fixed.has(sk)||draft.bgSkillPicks.includes(sk)||draft.cultureSkillPicks.includes(sk), checked=isFixed||draft.callingSkillPicks.includes(sk);
          return renderSkillCheckPill(sk,"data-k-skill",checked,isFixed);
        }).join("")+'</div>';

      if(cal.id==="treasure-hunter"){
        const allProfs=Array.from(baseSkillsBeforeVirtueSet()), tools=selectedToolList();
        draft.expertisePicks=draft.expertisePicks.filter(function(x){return x.indexOf("tool:")===0?tools.includes(x.slice(5)):allProfs.includes(x);});
        html+='<h3 style="margin-top:16px">Expertise ('+draft.expertisePicks.length+' / 2)</h3>'+
          '<p class="muted" style="margin:0 0 8px"><strong>What Expertise means:</strong> Pick 2 skills or tools you are already proficient in to <strong>double your Proficiency Bonus</strong> (+4 instead of +2 at Level 1).</p>'+
          '<div class="check-grid">'+
          allProfs.map(function(sk){return renderSkillCheckPill(sk,"data-exp-skill",draft.expertisePicks.includes(sk),false);}).join("")+
          tools.map(function(t){return '<label><input type="checkbox" data-exp-skill="tool:'+esc(t)+'"'+(draft.expertisePicks.includes("tool:"+t)?' checked':'')+'> Tool: '+esc(t)+'</label>';}).join("")+'</div>';
      }

      const pickOne=function(id,label,value,options){return '<label>'+label+'<select id="'+id+'"><option value="">Choose…</option>'+options.map(function(x){return '<option value="'+esc(x[0])+'"'+(value===x[0]?' selected':'')+'>'+esc(x[1])+'</option>';}).join("")+'</select></label>';};
      const same=function(x){return [x,x];};
      if(cal.id==="champion"){
        const styles=(window.LOTRR_RULES||{}).FIGHTING_STYLES||[], chosen=styles.find(function(x){return x.id===draft.fightingStylePick;});
        html+='<h3 style="margin-top:16px">Fighting Style</h3><div class="form-grid">'+pickOne("styleSel","Choose your style",draft.fightingStylePick,styles.map(function(x){return [x.id,x.name];}))+'</div>'+(chosen?'<p class="muted">'+esc(chosen.desc)+'</p>':'');
      }
      if(cal.id==="warden"){
        html+='<h3 style="margin-top:16px">Shadow-Lore &amp; Warded Lands</h3><div class="form-grid">'+pickOne("foeSel","Favoured Foe",draft.favouredFoe,FOES.map(same))+pickOne("landSel","Warded Land",draft.wardedLand,LANDS.map(same))+'</div>'+
          '<p class="muted">You also learn one language your foe speaks. Agree it with your Loremaster and add it to your notes.</p>';
      }

      const toolOpts=c.toolChoice||(sc&&sc.toolChoice)||null;
      let toolPickHtml="";
      if(toolOpts){
        toolPickHtml+='<label>Cultural Tool Proficiency<div class="tool-row"><select id="cToolSel">'+toolOpts.map(function(t){return '<option'+((draft.cultureToolPick||toolOpts[0])===t?' selected':'')+'>'+esc(t)+'</option>';}).join("")+'</select><button type="button" class="info-btn" data-inspect-tool-select="cToolSel" title="What does this tool do?">ⓘ</button></div></label>';
      }
      if(secondToolChoices()){
        toolPickHtml+='<label>Wrights of the Mountain<div class="tool-row"><select id="subToolSel">'+secondToolChoices().map(function(t){return '<option'+(secondTool()===t?' selected':'')+'>'+esc(t)+'</option>';}).join("")+'</select><button type="button" class="info-btn" data-inspect-tool-select="subToolSel" title="What does this tool do?">ⓘ</button></div></label>';
      }
      if(cal.toolCount>=1){
        toolPickHtml+='<label>'+cal.name+' Tool'+(cal.toolCount>1?' 1':'')+'<div class="tool-row"><select id="calTool1Sel">'+cal.toolPool.map(function(t){return '<option'+((draft.callingToolPick1||cal.toolPool[0])===t?' selected':'')+'>'+esc(t)+'</option>';}).join("")+'</select><button type="button" class="info-btn" data-inspect-tool-select="calTool1Sel" title="What does this tool do?">ⓘ</button></div></label>';
      }
      if(cal.toolCount>=2){
        toolPickHtml+='<label>'+cal.name+' Tool 2<div class="tool-row"><select id="calTool2Sel">'+cal.toolPool.map(function(t){return '<option'+((draft.callingToolPick2||cal.toolPool[1])===t?' selected':'')+'>'+esc(t)+'</option>';}).join("")+'</select><button type="button" class="info-btn" data-inspect-tool-select="calTool2Sel" title="What does this tool do?">ⓘ</button></div></label>';
      }
      if(needsInstrumentPicker()){
        toolPickHtml+='<label>Choose Specific Musical Instrument<div class="tool-row"><select id="instSel">'+DATA.INSTRUMENTS.map(function(i){return '<option'+(draft.instrumentPick===i?' selected':'')+'>'+esc(i)+'</option>';}).join("")+'</select><button type="button" class="info-btn" data-inspect-tool-select="instSel" title="What does this instrument do?">ⓘ</button></div></label>';
      }
      if(needsGamingPicker()){
        toolPickHtml+='<label>Choose Specific Gaming Set<div class="tool-row"><select id="gameSel">'+DATA.GAMING_SETS.map(function(g){return '<option'+(draft.gamingSetPick===g?' selected':'')+'>'+esc(g)+'</option>';}).join("")+'</select><button type="button" class="info-btn" data-inspect-tool-select="gameSel" title="What does this gaming set do?">ⓘ</button></div></label>';
      }
      if(toolPickHtml){
        html+='<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:18px"><h3 style="margin:0">Tool Proficiencies</h3><button type="button" id="browseToolsBtn" class="info-btn">Browse All Tools ⓘ</button></div><div class="form-grid">'+toolPickHtml+'</div>';
      }

      if(c.startingVirtue){
        const vList=getAllVirtuesForCulture(), v=getChosenVirtue();
        html+='<h3 style="margin-top:16px">Starting Virtue ('+c.name+')</h3><div class="form-grid">'+
          '<label>Choose Virtue<select id="virtueSel">'+vList.map(function(item){return '<option value="'+item.id+'"'+(v&&v.id===item.id?' selected':'')+'>'+esc(item.name)+'</option>';}).join("")+'</select></label>';
        if(v&&v.asi&&v.asi.length)html+='<label>Virtue +1 Ability<select id="vAsi1">'+v.asi.map(function(k){return '<option value="'+k+'"'+(draft.virtueAsiPick===k?' selected':'')+'>'+AB_NAMES[k]+'</option>';}).join("")+'</select></label>';
        if(v&&v.prowess)html+='<label>Prowess 2nd +1 (same = +2)<select id="vAsi2">'+AB_KEYS.map(function(k){return '<option value="'+k+'"'+(draft.virtueAsiPick2===k?' selected':'')+'>'+AB_NAMES[k]+'</option>';}).join("")+'</select></label>';
        if(v&&v.id==="confidence"){
          html+='<label>Saving Throw Proficiency<select id="vConfSave">'+["int","wis","cha"].map(function(k){return '<option value="'+k+'"'+(draft.virtueSavePick===k?' selected':'')+'>'+AB_NAMES[k]+' Save</option>';}).join("")+'</select></label>';
        }
        if(v&&v.id==="mastery"){
          const mOpts=masteryOptionsList(draft.virtueMasteryProfType);
          if(!mOpts.some(function(o){return o.val===draft.virtueMasteryNewPick;}))draft.virtueMasteryNewPick=mOpts[0].val;
          const expOpts=masteryExpertiseOptions();
          if(!expOpts.some(function(o){return o.val===draft.virtueMasteryExpPick;}))draft.virtueMasteryExpPick=(expOpts[0]&&expOpts[0].val)||"";
          html+='<label>Mastery New Proficiency Type<select id="vMastType">'+
            '<option value="skill"'+(draft.virtueMasteryProfType==="skill"?' selected':'')+'>Skill</option>'+
            '<option value="tool"'+(draft.virtueMasteryProfType==="tool"?' selected':'')+'>Tool</option>'+
            '<option value="weapon"'+(draft.virtueMasteryProfType==="weapon"?' selected':'')+'>Weapon</option></select></label>'+
            '<label>New Proficiency Choice<select id="vMastNew">'+mOpts.map(function(o){return '<option value="'+esc(o.val)+'"'+(draft.virtueMasteryNewPick===o.val?' selected':'')+'>'+esc(o.label)+'</option>';}).join("")+'</select></label>'+
            '<label>Expertise (Proficient Skill or Tool)<select id="vMastExp">'+expOpts.map(function(o){return '<option value="'+esc(o.val)+'"'+(draft.virtueMasteryExpPick===o.val?' selected':'')+'>'+esc(o.label)+'</option>';}).join("")+'</select></label>';
        }
        html+='</div><div class="lore-box">'+(v&&v.quote?'<p class="lore-quote">'+esc(v.quote)+'</p>':'')+(v&&v.lore?'<p style="margin:0 0 8px">'+esc(v.lore)+'</p>':'')+'<p style="margin:0"><strong>Mechanics:</strong> '+esc(v?v.desc:"")+'</p></div>';
      }

      body.innerHTML=html;
      body.querySelectorAll("[data-bg-skill]").forEach(function(cb){cb.addEventListener("change",function(){
        const sk=cb.dataset.bgSkill;
        if(this.checked&&draft.bgSkillPicks.length<bg.skillChoices.count){
          draft.bgSkillPicks.push(sk);
          draft.cultureSkillPicks=draft.cultureSkillPicks.filter(function(x){return x!==sk;});
          draft.callingSkillPicks=draft.callingSkillPicks.filter(function(x){return x!==sk;});
        }else draft.bgSkillPicks=draft.bgSkillPicks.filter(function(x){return x!==sk;});
        renderStep();
      });});
      body.querySelectorAll("[data-c-skill]").forEach(function(cb){cb.addEventListener("change",function(){
        const sk=cb.dataset.cSkill;
        if(this.checked&&draft.cultureSkillPicks.length<c.skillChoices.count){
          draft.cultureSkillPicks.push(sk);
          draft.callingSkillPicks=draft.callingSkillPicks.filter(function(x){return x!==sk;});
        }else draft.cultureSkillPicks=draft.cultureSkillPicks.filter(function(x){return x!==sk;});
        renderStep();
      });});
      body.querySelectorAll("[data-k-skill]").forEach(function(cb){cb.addEventListener("change",function(){if(this.checked&&draft.callingSkillPicks.length<cal.skillCount)draft.callingSkillPicks.push(this.dataset.kSkill);else draft.callingSkillPicks=draft.callingSkillPicks.filter(function(x){return x!==cb.dataset.kSkill;});renderStep();});});
      body.querySelectorAll("[data-exp-skill]").forEach(function(cb){cb.addEventListener("change",function(){if(this.checked&&draft.expertisePicks.length<2)draft.expertisePicks.push(this.dataset.expSkill);else draft.expertisePicks=draft.expertisePicks.filter(function(x){return x!==cb.dataset.expSkill;});renderStep();});});
      const ct=document.getElementById("cToolSel"); if(ct)ct.addEventListener("change",function(){draft.cultureToolPick=this.value;renderStep();});
      const ct1=document.getElementById("calTool1Sel"); if(ct1)ct1.addEventListener("change",function(){draft.callingToolPick1=this.value;renderStep();});
      const ct2=document.getElementById("calTool2Sel"); if(ct2)ct2.addEventListener("change",function(){draft.callingToolPick2=this.value;renderStep();});
      [["styleSel","fightingStylePick"],["foeSel","favouredFoe"],["landSel","wardedLand"],["subToolSel","subToolPick"]].forEach(function(pair){
        const el=document.getElementById(pair[0]); if(el)el.addEventListener("change",function(){draft[pair[1]]=this.value;renderStep();});
      });
      const ins=document.getElementById("instSel"); if(ins)ins.addEventListener("change",function(){draft.instrumentPick=this.value;renderStep();});
      const gms=document.getElementById("gameSel"); if(gms)gms.addEventListener("change",function(){draft.gamingSetPick=this.value;renderStep();});
      const brw=document.getElementById("browseToolsBtn");
      if(brw)brw.addEventListener("click",function(){
        openInfoModal("All Tools in LOTR 5E",
          '<p class="muted">Tool proficiencies let you add your Proficiency Bonus (+2 at Levels 1–4) when using that craft or kit:</p><ul>'+
          DATA.ALL_TOOLS.map(function(t){return '<li><strong>'+esc(t)+':</strong> '+esc((DATA.TOOL_DESCS&&DATA.TOOL_DESCS[t])||"")+'</li>';}).join("")+'</ul>');
      });
      const vs=document.getElementById("virtueSel"); if(vs)vs.addEventListener("change",function(){draft.virtueId=this.value;renderStep();});
      const va1=document.getElementById("vAsi1"); if(va1)va1.addEventListener("change",function(){draft.virtueAsiPick=this.value;scheduleDraftSave();});
      const va2=document.getElementById("vAsi2"); if(va2)va2.addEventListener("change",function(){draft.virtueAsiPick2=this.value;scheduleDraftSave();});
      const vcs=document.getElementById("vConfSave"); if(vcs)vcs.addEventListener("change",function(){draft.virtueSavePick=this.value;scheduleDraftSave();});
      const vmt=document.getElementById("vMastType"); if(vmt)vmt.addEventListener("change",function(){draft.virtueMasteryProfType=this.value;draft.virtueMasteryNewPick="";renderStep();});
      const vmn=document.getElementById("vMastNew"); if(vmn)vmn.addEventListener("change",function(){draft.virtueMasteryNewPick=this.value;renderStep();});
      const vme=document.getElementById("vMastExp"); if(vme)vme.addEventListener("change",function(){draft.virtueMasteryExpPick=this.value;scheduleDraftSave();});
    }

    else if(step===5){
      document.getElementById("stepTitle").textContent="6. Starting Equipment ("+c.living+")";
      document.getElementById("stepIntro").textContent="Choose your Calling gear below. Your Standard of Living pack and chosen Tools are included automatically with full rules descriptions.";
      let html='<div class="lore-box" style="margin-top:4px;margin-bottom:10px"><strong>Quick Guide to Equipment Choices:</strong><br>'+
        '• Click <strong>one option</strong> in each group below—this sets your starting armour and weapons.<br>'+
        '• <strong>Finesse</strong> weapons (Dagger, Short Sword, Sword) let you use Dexterity instead of Strength for attack &amp; damage.<br>'+
        '• <strong>Heavy</strong> armour (like Ring-mail) gives high AC but imposes Disadvantage on Stealth and Journey fatigue saves (unless Dwarven <em>Make Light of Burdens</em> applies).<br>'+
        '• Everything can still be swapped, bought with coins, or expanded later in your Character Sheet’s <strong>Inventory</strong> tab.</div>';
      html+=cal.equipGroups.map(function(grp,gi){
        const chosen=draft.equipChoices[gi]||0;
        return '<h3 style="margin:14px 0 4px">'+esc(grp.label)+'</h3><div class="choice-grid">'+
          grp.options.map(function(opt,oi){
            const descLine=opt.items.map(function(entry,ii){
              const name=gearName(entry,cal.id+"-"+gi+"-"+oi+"-"+ii);
              const rec=DATA.WEAPONS[name]||DATA.ARMOURS[name]||DATA.EXTRA_GEAR[name];
              return rec?(esc(name)+": "+esc(rec.desc||rec.properties||"")):esc(name);
            }).join(" | ");
            return '<button type="button" class="choice-card" data-eq-g="'+gi+'" data-eq-o="'+oi+'" aria-pressed="'+(chosen===oi)+'"><div class="choice-body"><strong>'+esc(opt.label)+'</strong><span class="muted" style="font-size:13px">'+descLine+'</span></div></button>';
          }).join("")+'</div>'+weaponSelects(grp,gi,chosen);
      }).join("");
      const pack=DATA.STARTING_PACKS[c.living]||DATA.STARTING_PACKS.Common;
      html+='<div class="lore-box"><strong>Included Tools:</strong> '+esc(selectedToolList().join(", ")||"None")+
        '<br><br><strong>Automatic '+c.living+' Starting Pack:</strong><br>'+pack.map(function(p){return "• <strong>"+esc(p.name)+(p.qty>1?" ×"+p.qty:"")+":</strong> "+esc(p.desc);}).join("<br>")+'</div>';
      body.innerHTML=html;
      body.querySelectorAll("[data-weapon-key]").forEach(function(el){el.addEventListener("change",function(){draft.weaponPicks=Object.assign({},draft.weaponPicks);draft.weaponPicks[el.dataset.weaponKey]=el.value;renderStep();});});
      body.querySelectorAll("[data-eq-g]").forEach(function(b){b.addEventListener("click",function(){draft.equipChoices[Number(b.dataset.eqG)]=Number(b.dataset.eqO);renderStep();});});
    }

    else if(step===6){
      document.getElementById("stepTitle").textContent="7. Identity, Portrait & Appearance";
      document.getElementById("stepIntro").textContent="Name your hero, drag or upload a portrait, and preview your sheet Background & Outline Color live.";
      body.innerHTML=
        '<div class="form-grid">'+
          '<label>Hero Name<div style="display:flex;gap:6px;margin-top:4px"><input id="cNameIn" autocomplete="off" value="'+esc(draft.name)+'" placeholder="Enter your hero’s name"><button type="button" id="suggestNameBtn">Suggest</button></div></label>'+
          '<label>Sheet Background (Live Preview)<select id="cBgSel">'+BGS.map(function(b){return '<option value="'+b[0]+'">'+b[1]+'</option>';}).join("")+'</select></label>'+
          '<label>Outline Color (Live Preview)<select id="cOutSel">'+OUTLINES.map(function(o){return '<option value="'+o[0]+'">'+o[1]+'</option>';}).join("")+'</select></label>'+
          '<label>Portrait Frame<select id="cFrameSel"><option value="silver-ring">Ring of Silver</option><option value="elven-leaf">Elven Leaf</option><option value="dwarven-knot">Dwarven Stone</option><option value="ranger-crest">Ranger Crest</option></select></label>'+
        '</div>'+
        '<div class="portrait-drop" id="cPortDrop">'+
          '<div class="portrait-preview" id="cPortPrev" data-frame="'+esc(draft.portraitFrame)+'"></div>'+
          '<div style="flex:1;min-width:220px"><strong>Portrait (Drop an image here, upload, or paste URL)</strong>'+
            '<div class="form-grid" style="margin-top:6px"><div><label for="cPortFile">Upload File</label><input type="file" id="cPortFile" accept="image/*"></div>'+
            '<label>Or Image URL<input id="cPortUrl" type="url" value="'+esc(/^https?:\/\//i.test(draft.portraitUrl)?draft.portraitUrl:"")+'" placeholder="https://…"></label>'+
            '<label>Zoom<input type="range" id="cZoom" min="1" max="2.5" step="0.05" value="'+draft.portraitCrop.scale+'"></label>'+
            '<label>Left / Right<input type="range" id="cPanX" min="0" max="100" value="'+draft.portraitCrop.x+'"></label>'+
            '<label>Up / Down<input type="range" id="cPanY" min="0" max="100" value="'+draft.portraitCrop.y+'"></label></div></div></div>'+
        '<div class="check-pill" style="margin-top:14px;width:fit-content"><label class="check-main"><input type="checkbox" id="cJoinComp" '+(draft.joinCompany?'checked':'')+'> <span>Mark as <strong>Active Company</strong> (participates in tabletop play)</span></label></div>'+
        '<label style="display:block;margin-top:12px;font-size:13px;color:var(--muted)">Backstory &amp; Notes<textarea id="cNotesIn" rows="3" style="margin-top:4px">'+esc(draft.notes)+'</textarea></label>';

      document.getElementById("cBgSel").value=draft.bgTheme; document.getElementById("cOutSel").value=draft.outlineTheme; document.getElementById("cFrameSel").value=draft.portraitFrame;
      function refreshPortPrev(){
        const box=document.getElementById("cPortPrev"); if(!box)return;
        box.setAttribute("data-frame",draft.portraitFrame);
        if(draft.portraitUrl)box.innerHTML='<img src="'+esc(draft.portraitUrl)+'" style="'+portraitStyleAttr(draft.portraitCrop)+'">';
        else box.textContent=(draft.name||"?").trim().charAt(0).toUpperCase();
      }
      async function applyPortraitFile(f){
        if(!f)return;
        try{
          showError("");
          const dataUrl=await compressImageFile(f);
          if(disposed)return;
          draft.portraitUrl=dataUrl;
          refreshPortPrev();
          scheduleDraftSave();
        }catch(err){
          if(!disposed)showError(err&&err.message?err.message:"Could not load portrait image.");
        }
      }
      refreshPortPrev();
      const dropEl=document.getElementById("cPortDrop");
      dropEl.addEventListener("dragover",function(e){e.preventDefault();});
      dropEl.addEventListener("drop",function(e){e.preventDefault();const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];void applyPortraitFile(f);});
      const fileEl=document.getElementById("cPortFile");
      fileEl.addEventListener("change",function(){const f=this.files&&this.files[0];void applyPortraitFile(f);this.value="";});
      document.getElementById("cPortUrl").addEventListener("change",function(){draft.portraitUrl=this.value.trim();refreshPortPrev();scheduleDraftSave();});
      ["cZoom","cPanX","cPanY"].forEach(function(id){document.getElementById(id).addEventListener("input",function(){draft.portraitCrop={scale:Number(document.getElementById("cZoom").value),x:Number(document.getElementById("cPanX").value),y:Number(document.getElementById("cPanY").value)};refreshPortPrev();scheduleDraftSave();});});
      document.getElementById("suggestNameBtn").addEventListener("click",function(){draft.name=c.names[Math.floor(Math.random()*c.names.length)];document.getElementById("cNameIn").value=draft.name;refreshPortPrev();scheduleDraftSave();});
      document.getElementById("cNameIn").addEventListener("input",function(){draft.name=this.value;refreshPortPrev();scheduleDraftSave();});
      document.getElementById("cBgSel").addEventListener("change",function(){draft.bgTheme=this.value;applyLiveTheme();scheduleDraftSave();});
      document.getElementById("cOutSel").addEventListener("change",function(){draft.outlineTheme=this.value;applyLiveTheme();scheduleDraftSave();});
      document.getElementById("cFrameSel").addEventListener("change",function(){draft.portraitFrame=this.value;refreshPortPrev();scheduleDraftSave();});
      document.getElementById("cJoinComp").addEventListener("change",function(){draft.joinCompany=this.checked;scheduleDraftSave();});
      document.getElementById("cNotesIn").addEventListener("change",function(){draft.notes=this.value;scheduleDraftSave();});
    }

    else if(step===7){
      const st=calculatePreviewStats(),skills=Array.from(grantedSkillsSet()),expList=Array.from(finalExpertiseSet()),v=getChosenVirtue(),tools=selectedToolList();
      const totalLoad=st.inv.reduce(function(sum,i){return sum+Number(i.load||0)*Number(i.qty||1);},0);
      const saves=(cal.saves||[]).slice();
      if(v&&v.id==="confidence"&&draft.virtueSavePick&&!saves.includes(draft.virtueSavePick))saves.push(draft.virtueSavePick);
      document.getElementById("stepTitle").textContent="8. Final Review — "+(draft.name||"Unnamed Hero");
      document.getElementById("stepIntro").textContent="Review every detail, stat calculation, and starting item before launching your Character Sheet.";
      body.innerHTML=
        '<div class="portrait-drop" style="border-style:solid;margin-top:6px"><div class="portrait-preview" data-frame="'+esc(draft.portraitFrame)+'">'+(draft.portraitUrl?'<img src="'+esc(draft.portraitUrl)+'" style="'+portraitStyleAttr(draft.portraitCrop)+'">':esc((draft.name||"?").charAt(0).toUpperCase()))+'</div>'+
          '<div><strong class="serif" style="font-size:23px">'+esc(draft.name)+'</strong><div class="muted">'+[c.name,sc&&c.id!=="elves"?sc.name:"",bg.name,cal.name,"Level 1"].filter(Boolean).join(" · ")+'</div>'+
          '<div class="tags"><span class="tag">'+c.size+'</span><span class="tag">Living: '+c.living+'</span><span class="tag">Shadow Path: '+esc(cal.shadowPath)+'</span>'+(draft.joinCompany?'<span class="tag">Active Company</span>':'')+'</div></div></div>'+
        '<div class="ab-grid" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr))">'+AB_KEYS.map(function(k){
          const base=getBaseScore(k),tot=st.ab[k],bonus=tot-base;
          return '<div class="ab-calc-card"><div class="ab-calc-head"><span>'+AB_NAMES[k]+'</span><span>'+fmt(mod(tot))+'</span></div><div class="ab-calc-row highlight"><span>Total</span><strong>'+tot+'</strong></div><div class="ab-calc-row"><span>Base</span><span>'+base+'</span></div><div class="ab-calc-row"><span>Bonus</span><span>'+fmt(bonus)+'</span></div></div>';
        }).join("")+'</div>'+
        '<div class="review-grid">'+
          '<div class="review-card"><h3>Combat &amp; Vitals</h3><strong>Hit Points:</strong> '+st.maxHp+' (1d'+cal.hitDie+')<br><strong>Armour Class:</strong> '+st.ac+'<br><strong>Walking Speed:</strong> '+st.speed+' ft.<br><strong>Initiative:</strong> '+fmt(mod(st.ab.dex))+' · <strong>Proficiency:</strong> +2<br><strong>Saving Throws:</strong> '+saves.join(", ").toUpperCase()+(c.shadowAdv&&c.shadowAdv.length?'<br><strong>Shadow Advantage:</strong> '+c.shadowAdv.join(", ").toUpperCase():'')+'</div>'+
          '<div class="review-card"><h3>Skills, Tools &amp; Languages</h3><strong>Skills ('+skills.length+'):</strong> '+skills.map(function(s){return DATA.SKILLS.find(function(x){return x[0]===s;})[2];}).join(", ")+'<br>'+(expList.length?'<strong>Expertise:</strong> '+expList.map(function(s){return DATA.SKILLS.find(function(x){return x[0]===s;})[2];}).join(", ")+'<br>':'')+'<strong>Tools:</strong> '+esc(tools.join(", ")||"None")+'<br><strong>Languages:</strong> '+esc([c.languages,sc&&sc.languages].filter(Boolean).join(", "))+'<br><strong>Distinctive Features:</strong> '+esc(bg.features)+'</div>'+
          '<div class="review-card"><h3>Traits, Calling &amp; Virtue</h3>'+c.traits.map(function(t){return '<strong>'+esc(t.title)+':</strong> '+esc(t.desc);}).join('<br>')+'<br>'+cal.lvl1Features.map(function(f){return '<strong>'+esc(f.title)+':</strong> '+esc(f.desc);}).join('<br>')+(v?'<br><strong>Starting Virtue ('+esc(v.name)+'):</strong> '+esc(v.desc):'')+'</div>'+
          '<div class="review-card"><h3>Starting Inventory ('+Math.round(totalLoad*10)/10+' lb)</h3>'+st.inv.map(function(i){return '• <strong>'+esc(i.name)+(i.qty>1?' ×'+i.qty:'')+'</strong>'+(i.desc?' — <span class="muted" style="font-size:12.5px">'+esc(i.desc)+'</span>':'');}).join('<br>')+(draft.notes?'<br><br><strong>Notes:</strong> '+esc(draft.notes):'')+'</div></div>';
    }
  }

  document.getElementById("stepBody").addEventListener("click",function(e){
    const skBtn=e.target.closest("[data-inspect-skill]");
    if(skBtn){e.preventDefault();e.stopPropagation();inspectSkill(skBtn.dataset.inspectSkill);return;}
    const tlBtn=e.target.closest("[data-inspect-tool]");
    if(tlBtn){e.preventDefault();e.stopPropagation();inspectTool(tlBtn.dataset.inspectTool);return;}
    const selBtn=e.target.closest("[data-inspect-tool-select]");
    if(selBtn){
      e.preventDefault();e.stopPropagation();
      const sel=document.getElementById(selBtn.dataset.inspectToolSelect);
      if(sel)inspectTool(sel.value);
    }
  });

  document.getElementById("cModalCloseBtn").addEventListener("click",closeInfoModal);
  document.getElementById("createModal").addEventListener("click",function(e){if(e.target===this)closeInfoModal();});
  const onKeyDown=function(e){if(e.key==="Escape"&&!document.getElementById("createModal").hidden)closeInfoModal();};
  document.addEventListener("keydown",onKeyDown);

  function tokens(v){return String(v||"").split(/\s*[,·]\s*/).filter(Boolean);}
  function sheetUrl(){return "sheet.html?id="+encodeURIComponent(editing.id);}
  function goToSheet(id){if(mountOpts.onOpenSheet)mountOpts.onOpenSheet(id);else window.location.href="sheet.html?id="+encodeURIComponent(id);}
  function goToHub(){if(mountOpts.onBackToCompany)mountOpts.onBackToCompany();else window.location.href="hub.html";}
  function bindFallbackNav(panel){
    if(!mountOpts.onBackToCompany&&!mountOpts.onOpenSheet)return;
    panel.querySelectorAll("a[href]").forEach(function(link){
      const href=link.getAttribute("href")||"";
      if(href==="hub.html"&&mountOpts.onBackToCompany){
        link.addEventListener("click",function(e){e.preventDefault();goToHub();});
      }else if(href.indexOf("sheet.html?id=")===0&&mountOpts.onOpenSheet){
        const sid=decodeURIComponent(href.slice("sheet.html?id=".length));
        link.addEventListener("click",function(e){e.preventDefault();goToSheet(sid);});
      }
    });
  }
  // Only what differs from the hero's original choices is changed, so levels,
  // equipment, coins and current health stay as they are.
  async function submitEdit(){
    const after=buildCharacterPayload(true), chosen=Object.assign({},draft);
    Object.assign(draft,JSON.parse(JSON.stringify(originalDraft)));
    const before=buildCharacterPayload(true);
    Object.assign(draft,chosen);
    const fresh=(await STORE.listCharacters()).find(function(c){return c.id===editing.id;});
    if(!fresh)throw new Error("That hero could not be found.");
    if(fresh.sheet.pendingChange)throw new Error("A change is already waiting for the Loremaster.");
    const level=Number(fresh.level||1);
    if(level>1&&before.calling!==after.calling)throw new Error("You can't change Calling after level 1. Talk to your Loremaster.");
    const patch=SPChanges.diff(before,after);
    const conNow=Number(fresh.sheet.abilities.con||10);
    patch.maxHp+=(mod(conNow+(patch.abilities.con||0))-mod(conNow))*(level-1);
    // Keep proficiencies gained since level 1.
    ["armorProfs","weaponProfs","toolLangs"].forEach(function(key){
      if(patch.values[key]===undefined)return;
      const extra=tokens(fresh.sheet[key]).filter(function(x){return !tokens(before.sheet[key]).includes(x);});
      patch.values[key]=[patch.values[key]].concat(extra.filter(function(x){return !tokens(patch.values[key]).includes(x);})).join(", ");
    });
    // Looks and notes never need approval.
    ["bgTheme","outlineTheme","portraitFrame","portraitCrop","notes"].forEach(function(key){
      if(JSON.stringify(before.sheet[key])!==JSON.stringify(after.sheet[key]))fresh.sheet[key]=after.sheet[key];
    });
    fresh.is_active_company=after.is_active_company;
    if(!SPChanges.isEmpty(patch)){
      if(session.role==="lorekeeper")SPChanges.apply(fresh,patch);
      else{fresh.sheet.pendingChange={at:new Date().toISOString(),kind:"Change of choices",patch:patch,lines:SPChanges.summary(patch)};fresh.sheet.lastDecision="";}
    }
    const saved=await STORE.saveCharacter(fresh);
    if(mountOpts.onDraftSaved)mountOpts.onDraftSaved(saved);
  }

  document.getElementById("prevBtn").addEventListener("click",function(){if(step>0){step--;renderStep();}});
  document.getElementById("nextBtn").addEventListener("click",async function(){
    if(!validateStep(step))return;
    if(step<7){step++;renderStep();}
    else if(getMissingItems().length){showError("Still to choose: "+getMissingItems().join(", ")+".");}
    else if(editing){
      const btn=document.getElementById("nextBtn"); btn.disabled=true;
      try{await submitEdit();if(!disposed)goToSheet(editing.id);}
      catch(err){if(!disposed){btn.disabled=false;showError(err.message||"Could not save.");}}
    }
    else{
      const btn=document.getElementById("nextBtn"); btn.disabled=true; btn.textContent="Saving hero…";
      try{const saved=await saveDraftNow(true);if(!disposed&&saved)goToSheet(saved.id);}
      catch(err){if(!disposed){btn.disabled=false;btn.textContent="Save & Open Character Sheet →";showError(err.message||"Could not save.");}}
    }
  });
  document.getElementById("backToHubBtn").addEventListener("click",async function(e){
    e.preventDefault();
    if(editing){goToSheet(editing.id);return;}
    try{await saveDraftNow(false);}catch(_){}
    if(!disposed)goToHub();
  });

  async function boot(){
    session=await STORE.getSession();
    if(disposed)return;
    const panel=document.getElementById("wizardPanel");
    if(!session){panel.innerHTML='<h2>Sign In Required</h2><p class="muted">Please sign in at the Campaign Hub first.</p><a class="nav-btn primary" href="hub.html">Go to Campaign Hub</a>';bindFallbackNav(panel);return;}
    const params=new URLSearchParams(window.location.search);
    const resumeId=mountOpts.characterId!==undefined?mountOpts.characterId:params.get("id");
    const list=await STORE.listCharacters();
    if(disposed)return;
    if(resumeId){
      const existing=list.find(function(c){return c.id===resumeId&&(c.owner_id===session.userId||session.role==="lorekeeper");});
      const finished=existing&&existing.sheet&&!existing.sheet.isDraft;
      if(finished&&(!existing.sheet.draftSnapshot||existing.sheet.pendingChange)){
        panel.innerHTML='<h2>Not Available Right Now</h2><p class="muted">'+(existing.sheet.pendingChange?"A change is already waiting for the Loremaster.":"This hero was not built in the character creator.")+'</p><a class="nav-btn primary" href="sheet.html?id='+encodeURIComponent(existing.id)+'">Back to the Sheet</a>';bindFallbackNav(panel);return;
      }
      if(existing&&existing.sheet&&existing.sheet.draftSnapshot){
        Object.assign(draft,JSON.parse(JSON.stringify(existing.sheet.draftSnapshot))); draft.savedId=existing.id;
        if(finished){
          editing=existing; draft.name=existing.name; draft.portraitUrl=existing.portrait_url||""; draft.joinCompany=Boolean(existing.is_active_company);
          ["bgTheme","outlineTheme","portraitFrame","portraitCrop","notes"].forEach(function(k){if(existing.sheet[k]!==undefined)draft[k]=existing.sheet[k];});
          const titled=function(start){const f=(existing.sheet.features||[]).find(function(x){return String(x.title).indexOf(start)===0;});return f?f.title.slice(start.length):"";};
          draft.fightingStylePick=draft.fightingStylePick||(getCalling().id==="champion"?existing.sheet.fightingStyle||"":"");
          draft.favouredFoe=draft.favouredFoe||titled("Favoured Foe: ");
          draft.wardedLand=draft.wardedLand||titled("Warded Land: ");
          originalDraft=JSON.parse(JSON.stringify(draft));
          Object.assign(originalDraft,existing.sheet.draftSnapshot,{savedId:existing.id,name:existing.name,portraitUrl:existing.portrait_url||""});
          document.getElementById("backToHubBtn").textContent="← Cancel and return to sheet";
          document.getElementById("editNotice").hidden=false;
        }
      }else if(!existing){
        panel.innerHTML='<h2>Hero Not Found</h2><a class="nav-btn primary" href="hub.html">Back to My Characters</a>';bindFallbackNav(panel);return;
      }
    }else{
      const mine=list.filter(function(c){return c.owner_id===session.userId;});
      if(session.role!=="lorekeeper"&&mine.length>=6){panel.innerHTML='<h2>All 6 Character Slots Used</h2><p class="muted">Remove an unused hero in the Hub before creating a new one.</p><a class="nav-btn primary" href="hub.html">← Back to My Characters</a>';bindFallbackNav(panel);return;}
    }
    renderStep();
  }
  boot().catch(function(err){showError(err.message);});
  return function cleanup(){
    disposed=true;
    clearTimeout(saveTimer);
    document.removeEventListener("keydown",onKeyDown);
    document.querySelectorAll('canvas[style*="z-index:3500"]').forEach(function(el){if(el.parentNode)el.parentNode.removeChild(el);});
  };
  }
  window.SPMountCreate = mountCreate;
  if(!window.__SP_DEFER_AUTO_MOUNT__){
    mountCreate();
  }
})();
