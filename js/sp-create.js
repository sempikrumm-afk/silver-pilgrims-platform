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

  const BGS = [
    ["mirkwood-night","Mirkwood Night"],["fangorn-moss","Fangorn Moss"],["shire-vellum","Aged Shire Vellum"],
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

  let step = 0, session = null;

  const draft = {
    cultureId:"hobbits", subcultureId:"fallohide", rangerAnyAsi:"dex",
    cultureSkillPicks:[], cultureToolPick:"",
    backgroundIdx:0, bgToolPick:"",
    callingId:"treasure-hunter", callingSkillPicks:[], callingToolPick1:"", callingToolPick2:"", scholarCraftId:"leech-craft",
    instrumentPick: DATA.INSTRUMENTS[4], // Harp default
    gamingSetPick: DATA.GAMING_SETS[0],  // Chess default
    abilityMethod:"standard",
    baseScores:{str:8,dex:15,con:12,int:13,wis:14,cha:10},
    colvillePool:null, colvilleDiscards:0,
    colvilleAssign:{str:5,dex:0,con:2,int:3,wis:1,cha:4},
    expertisePicks:[],
    virtueId:"", virtueAsiPick:"str", virtueAsiPick2:"dex", virtueSkillPick:"insight",
    equipChoices:{},
    name:"", portraitUrl:"", portraitFrame:"silver-ring",
    portraitCrop:{scale:1,x:50,y:50},
    bgTheme:"mirkwood-night", outlineTheme:"lorien-gold",
    joinCompany:true, notes:""
  };

  function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function mod(n){return Math.floor((Number(n||10)-10)/2);}
  function fmt(n){return (n>=0?"+":"")+n;}
  function getCulture(){return DATA.CULTURES.find(function(c){return c.id===draft.cultureId;})||DATA.CULTURES[0];}
  function getSubculture(){
    const c=getCulture(); if(!c.subcultures.length)return null;
    return c.subcultures.find(function(s){return s.id===draft.subcultureId;})||c.subcultures[0];
  }
  function getBackground(){const c=getCulture();return c.backgrounds[draft.backgroundIdx]||c.backgrounds[0];}
  function getCalling(){return DATA.CALLINGS.find(function(c){return c.id===draft.callingId;})||DATA.CALLINGS[0];}
  function getAllVirtuesForCulture(){
    const c=getCulture(), list=DATA.COMMON_VIRTUES.slice();
    return DATA.CULTURAL_VIRTUES[c.id]?list.concat(DATA.CULTURAL_VIRTUES[c.id]):list;
  }
  function getChosenVirtue(){
    const c=getCulture(); if(!c.startingVirtue)return null;
    const all=getAllVirtuesForCulture();
    return all.find(function(v){return v.id===draft.virtueId;})||all[0];
  }

  function roll4d6DropLowest(){
    const d=[1,2,3,4].map(function(){return Math.floor(Math.random()*6)+1;}).sort(function(a,b){return a-b;});
    return d[1]+d[2]+d[3];
  }
  function rollColvilleArray(){
    let discards=0, pool=null;
    for(let attempt=0;attempt<250;attempt++){
      const set=[0,1,2,3,4,5].map(roll4d6DropLowest).sort(function(a,b){return b-a;});
      if(set.filter(function(x){return x>=16;}).length>=2){pool=set;break;}
      discards++;
    }
    if(!pool)pool=[17,16,13,12,10,9];
    draft.colvillePool=pool; draft.colvilleDiscards=discards;
    if(window.SPDice)SPDice.rollVisual(pool.map(function(val){return{sides:6,value:val,kept:val>=16,crit:val>=16};}));
  }
  function getBaseScore(k){
    if(draft.abilityMethod==="colville"&&draft.colvillePool)return draft.colvillePool[draft.colvilleAssign[k]]||10;
    return draft.baseScores[k];
  }
  function finalAbilities(){
    const c=getCulture(), sc=getSubculture(), v=getChosenVirtue(), out={};
    AB_KEYS.forEach(function(k){
      out[k]=getBaseScore(k)+Number((c.asi&&c.asi[k])||0)+(sc&&sc.asi?Number(sc.asi[k]||0):0);
    });
    if(c.anyAsi&&draft.rangerAnyAsi)out[draft.rangerAnyAsi]+=1;
    if(v){
      if(v.prowess){
        if(draft.virtueAsiPick===draft.virtueAsiPick2)out[draft.virtueAsiPick]=Math.min(20,out[draft.virtueAsiPick]+2);
        else{out[draft.virtueAsiPick]=Math.min(20,out[draft.virtueAsiPick]+1);out[draft.virtueAsiPick2]=Math.min(20,out[draft.virtueAsiPick2]+1);}
      }else if(v.asi&&v.asi.length){
        const chosen=v.asi.includes(draft.virtueAsiPick)?draft.virtueAsiPick:v.asi[0];
        out[chosen]=Math.min(20,out[chosen]+1);
      }
    }
    return out;
  }

  function resolveToolName(raw){
    if(!raw)return "";
    if(/musical instrument/i.test(raw))return draft.instrumentPick||DATA.INSTRUMENTS[0];
    if(/gaming set/i.test(raw))return draft.gamingSetPick||DATA.GAMING_SETS[0];
    return raw;
  }
  function selectedToolList(){
    const c=getCulture(), sc=getSubculture(), bg=getBackground(), cal=getCalling();
    const raw=[];
    const cChoice=c.toolChoice||(sc&&sc.toolChoice)||null;
    if(cChoice)raw.push(draft.cultureToolPick||cChoice[0]);
    if(sc&&sc.toolFixed)raw.push(sc.toolFixed);
    const bgPick=draft.bgToolPick||(bg.tools&&bg.tools[0])||"";
    if(bgPick)raw.push(bgPick);
    if(cal.toolCount>=1)raw.push(draft.callingToolPick1||cal.toolPool[0]);
    if(cal.toolCount>=2)raw.push(draft.callingToolPick2||cal.toolPool[1]||cal.toolPool[0]);
    const resolved=raw.map(resolveToolName).filter(Boolean);
    return Array.from(new Set(resolved));
  }
  function needsInstrumentPicker(){
    const c=getCulture(), sc=getSubculture(), bg=getBackground(), cal=getCalling();
    const raw=[draft.cultureToolPick||((c.toolChoice||(sc&&sc.toolChoice)||[])[0]||""), (sc&&sc.toolFixed)||"", draft.bgToolPick||((bg.tools&&bg.tools[0])||""), cal.toolCount>=1?(draft.callingToolPick1||cal.toolPool[0]):"", cal.toolCount>=2?(draft.callingToolPick2||cal.toolPool[1]||""):""];
    return raw.some(function(r){return /musical instrument/i.test(r);});
  }
  function needsGamingPicker(){
    const c=getCulture(), sc=getSubculture(), bg=getBackground(), cal=getCalling();
    const raw=[draft.cultureToolPick||((c.toolChoice||(sc&&sc.toolChoice)||[])[0]||""), draft.bgToolPick||((bg.tools&&bg.tools[0])||""), cal.toolCount>=1?(draft.callingToolPick1||cal.toolPool[0]):"", cal.toolCount>=2?(draft.callingToolPick2||cal.toolPool[1]||""):""];
    return raw.some(function(r){return /gaming set/i.test(r);});
  }

  function grantedSkillsSet(){
    const c=getCulture(), sc=getSubculture(), bg=getBackground(), v=getChosenVirtue();
    const set=new Set([].concat(c.skills||[],(sc&&sc.skills)||[],bg.skills||[],draft.cultureSkillPicks||[],draft.callingSkillPicks||[]));
    if(v&&v.id==="mastery"&&draft.virtueSkillPick)set.add(draft.virtueSkillPick);
    return set;
  }

  function skillLabelWithStat(skId){
    const meta=DATA.SKILLS.find(function(x){return x[0]===skId;});
    if(!meta)return skId;
    const ab=finalAbilities();
    return meta[2]+' <span class="muted">('+meta[1].toUpperCase()+' '+fmt(mod(ab[meta[1]]))+')</span>';
  }

  function buildInventory(){
    const c=getCulture(), cal=getCalling(); const list=[]; let idx=1;
    function pushItem(obj){list.push(Object.assign({id:"itm-"+Date.now()+"-"+(idx++)},obj));}
    cal.equipGroups.forEach(function(grp,gi){
      const opt=grp.options[draft.equipChoices[gi]||0]||grp.options[0];
      opt.items.forEach(function(itemName){
        if(DATA.WEAPONS[itemName])pushItem(Object.assign({equipped:true},DATA.WEAPONS[itemName]));
        else if(DATA.ARMOURS[itemName])pushItem(Object.assign({equipped:true},DATA.ARMOURS[itemName]));
        else if(itemName==="Arrows (20)")pushItem({name:"Arrows (20)",category:"Consumable",qty:20,load:1});
        else pushItem({name:itemName,category:"Gear",qty:1,load:2});
      });
    });
    selectedToolList().forEach(function(t){pushItem({name:t,category:"Gear",qty:1,load:2});});
    (DATA.STARTING_PACKS[c.living]||DATA.STARTING_PACKS.Common).forEach(pushItem);
    return list;
  }

  function calculatePreviewStats(){
    const ab=finalAbilities(), c=getCulture(), cal=getCalling(), v=getChosenVirtue();
    const conM=mod(ab.con), dexM=mod(ab.dex);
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

  function compressImageFile(file){
    return new Promise(function(resolve,reject){
      if(!file||!file.type.startsWith("image/")){reject(new Error("Drop a valid image file."));return;}
      const r=new FileReader();
      r.onload=function(){
        const img=new Image();
        img.onload=function(){
          const max=420,sc=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
          const cv=document.createElement("canvas");
          cv.width=Math.max(1,Math.round(img.naturalWidth*sc));
          cv.height=Math.max(1,Math.round(img.naturalHeight*sc));
          cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);
          resolve(cv.toDataURL("image/jpeg",0.84));
        };
        img.src=String(r.result);
      };
      r.readAsDataURL(file);
    });
  }
  function portraitStyleAttr(crop){
    const sc=Number(crop&&crop.scale||1);
    const tx=(50-Number(crop&&crop.x!=null?crop.x:50))*0.7;
    const ty=(50-Number(crop&&crop.y!=null?crop.y:50))*0.7;
    return "transform:translate("+tx+"%,"+ty+"%) scale("+sc+")";
  }

  function showError(msg){const el=document.getElementById("stepError");el.textContent=msg||"";el.hidden=!msg;}
  function applyLiveTheme(){document.body.setAttribute("data-bg",draft.bgTheme);document.body.setAttribute("data-outline",draft.outlineTheme);}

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
    const c=getCulture(), cal=getCalling();
    if(sIdx===3){
      if(draft.abilityMethod==="pointbuy"){
        const spent=AB_KEYS.reduce(function(sum,k){return sum+(POINT_COST[draft.baseScores[k]]||0);},0);
        if(spent>27){showError("Point Buy allows at most 27 points (currently "+spent+").");return false;}
      }
      if(draft.abilityMethod==="colville"&&!draft.colvillePool){
        showError("Click 'Roll Heroic Array' to generate your Matthew Colville ability scores.");return false;
      }
    }
    if(sIdx===4){
      if(c.skillChoices&&draft.cultureSkillPicks.length<c.skillChoices.count){showError("Select "+c.skillChoices.count+" cultural skill(s) for "+c.name+".");return false;}
      if(draft.callingSkillPicks.length<cal.skillCount){showError("Select "+cal.skillCount+" calling skill(s) for "+cal.name+".");return false;}
      if(cal.id==="treasure-hunter"&&draft.expertisePicks.length<2){showError("Treasure Hunters choose 2 Expertise proficiencies at Level 1.");return false;}
    }
    if(sIdx===6&&!draft.name.trim()){showError("Give your hero a name (or click Suggest) before continuing.");return false;}
    return true;
  }

  function renderStep(){
    applyLiveTheme(); renderTabs(); showError("");
    document.getElementById("prevBtn").disabled=step===0;
    document.getElementById("nextBtn").textContent=step===7?"Save & Open Character Sheet →":"Continue →";
    document.getElementById("stepProgress").textContent="Step "+(step+1)+" of 8";

    const body=document.getElementById("stepBody");
    const c=getCulture(), sc=getSubculture(), bg=getBackground(), cal=getCalling();

    if(step===0){
      document.getElementById("stepTitle").textContent="1. Heroic Culture & Subculture";
      document.getElementById("stepIntro").textContent="Choose one of the six Heroic Cultures of Middle-earth from Chapter 3.";
      let html='<div class="choice-grid">'+DATA.CULTURES.map(function(item){
        const asiTxt=Object.entries(item.asi).map(function(e){return "+"+e[1]+" "+e[0].toUpperCase();}).join(", ")+(item.anyAsi?", +1 Any":"");
        return '<button type="button" class="choice-card" data-culture="'+item.id+'" aria-pressed="'+(item.id===c.id)+'">'+
          '<strong>'+esc(item.name)+'</strong><span class="muted">'+esc(item.summary)+'</span>'+
          '<div class="tags"><span class="tag">'+asiTxt+'</span><span class="tag">'+(item.size)+' · '+item.speed+' ft.</span><span class="tag">'+item.living+'</span></div>'+
        '</button>';
      }).join("")+'</div>';

      html+='<div class="lore-box"><p class="lore-quote">“'+esc(c.quote)+'”</p>'+
        '<p class="muted" style="margin:0 0 8px">'+esc(c.lore)+'</p>'+
        '<div class="tags"><span class="tag">Adventuring Age: '+esc(c.age)+'</span><span class="tag">Languages: '+esc(c.languages)+'</span></div>'+
        '<p class="muted" style="margin:8px 0 0"><strong>Cultural Traits:</strong> '+c.traits.map(function(t){return esc(t.title)+" ("+esc(t.desc)+")";}).join(" · ")+'</p></div>';

      if(c.subcultures.length>1){
        html+='<h3 style="margin:18px 0 4px">Choose Subculture</h3><div class="choice-grid">'+c.subcultures.map(function(sub){
          return '<button type="button" class="choice-card" data-sub="'+sub.id+'" aria-pressed="'+(sc&&sub.id===sc.id)+'">'+
            '<strong>'+esc(sub.name)+'</strong><span class="muted">'+esc(sub.desc)+'</span></button>';
        }).join("")+'</div>';
        if(sc&&sc.lore){
          html+='<div class="lore-box"><p class="lore-quote">'+esc(sc.quote||"")+'</p><p class="muted" style="margin:0">'+esc(sc.lore)+'</p></div>';
        }
      }
      if(c.anyAsi){
        html+='<div class="form-grid" style="margin-top:14px"><label>Ranger +1 Ability Choice<select id="rangerAsiSel">'+
          AB_KEYS.map(function(k){return '<option value="'+k+'"'+(draft.rangerAnyAsi===k?' selected':'')+'>'+AB_NAMES[k]+'</option>';}).join("")+
        '</select></label></div>';
      }
      body.innerHTML=html;
      body.querySelectorAll("[data-culture]").forEach(function(b){
        b.addEventListener("click",function(){
          draft.cultureId=b.dataset.culture;
          const nc=getCulture();
          draft.subcultureId=nc.subcultures[0]?nc.subcultures[0].id:"";
          draft.backgroundIdx=0; draft.cultureSkillPicks=[]; draft.cultureToolPick=""; draft.bgToolPick="";
          draft.virtueId=nc.startingVirtue?getAllVirtuesForCulture()[0].id:"";
          renderStep();
        });
      });
      body.querySelectorAll("[data-sub]").forEach(function(b){
        b.addEventListener("click",function(){draft.subcultureId=b.dataset.sub;draft.cultureToolPick="";renderStep();});
      });
      const rSel=document.getElementById("rangerAsiSel");
      if(rSel)rSel.addEventListener("change",function(){draft.rangerAnyAsi=this.value;});
    }

    else if(step===1){
      document.getElementById("stepTitle").textContent="2. Background ("+c.name+")";
      document.getElementById("stepIntro").textContent="Each background grants two skill proficiencies, a starting tool, and two distinctive features.";
      let html='<div class="choice-grid">'+c.backgrounds.map(function(item,idx){
        return '<button type="button" class="choice-card" data-bg-idx="'+idx+'" aria-pressed="'+(idx===draft.backgroundIdx)+'">'+
          '<strong>'+esc(item.name)+'</strong>'+
          '<span class="muted">Skills: '+item.skills.map(function(s){return DATA.SKILLS.find(function(x){return x[0]===s;})[2];}).join(", ")+'</span>'+
          '<span class="muted">Tool: '+esc(item.tools.join(" or "))+'</span>'+
          '<div class="tags"><span class="tag">'+esc(item.features)+'</span></div>'+
        '</button>';
      }).join("")+'</div>';

      html+='<div class="lore-box"><strong class="serif" style="font-size:16px">'+esc(bg.name)+'</strong>'+
        '<p class="muted" style="margin:6px 0">'+esc(bg.lore||"")+'</p>'+
        '<div class="tags"><span class="tag">Distinctive Features: '+esc(bg.features)+'</span><span class="tag">Tool: '+esc(bg.tools.join(" or "))+'</span></div></div>';

      if(bg.tools.length>1){
        html+='<div class="form-grid"><label>Choose Background Tool<select id="bgToolSel">'+
          bg.tools.map(function(t){return '<option'+(draft.bgToolPick===t?' selected':'')+'>'+esc(t)+'</option>';}).join("")+
        '</select></label></div>';
      }
      body.innerHTML=html;
      body.querySelectorAll("[data-bg-idx]").forEach(function(b){
        b.addEventListener("click",function(){draft.backgroundIdx=Number(b.dataset.bgIdx);draft.bgToolPick="";renderStep();});
      });
      const tSel=document.getElementById("bgToolSel");
      if(tSel)tSel.addEventListener("change",function(){draft.bgToolPick=this.value;});
    }

    else if(step===2){
      document.getElementById("stepTitle").textContent="3. Calling";
      document.getElementById("stepIntro").textContent="Choose your adventurer’s vocation in Middle-earth.";
      body.innerHTML='<div class="choice-grid">'+DATA.CALLINGS.map(function(item){
        return '<button type="button" class="choice-card" data-call="'+item.id+'" aria-pressed="'+(item.id===cal.id)+'">'+
          '<strong>'+esc(item.name)+'</strong><span class="muted">'+esc(item.summary)+'</span>'+
          '<div class="tags"><span class="tag">d'+item.hitDie+' HD</span><span class="tag">'+item.saves.join("/").toUpperCase()+' Saves</span><span class="tag">'+item.skillCount+' Skills</span></div>'+
          '<span class="muted" style="font-size:11px">Shadow Path: '+esc(item.shadowPath)+'</span>'+
        '</button>';
      }).join("")+'</div>'+
      '<div class="lore-box"><strong>Level 1 Calling Features:</strong><p class="muted" style="margin:6px 0 0">'+
        cal.lvl1Features.map(function(f){return "<strong>"+esc(f.title)+":</strong> "+esc(f.desc);}).join("<br>")+
      '</p></div>'+
      (cal.id==="scholar"?'<div class="form-grid"><label>Scholar Starting Craft<select id="craftSel">'+DATA.CRAFTS.map(function(cr){return '<option value="'+cr.id+'"'+(draft.scholarCraftId===cr.id?' selected':'')+'>'+esc(cr.name)+' — '+esc(cr.desc)+'</option>';}).join("")+'</select></label></div>':'');
      body.querySelectorAll("[data-call]").forEach(function(b){
        b.addEventListener("click",function(){draft.callingId=b.dataset.call;draft.callingSkillPicks=[];draft.callingToolPick1="";draft.callingToolPick2="";draft.equipChoices={};renderStep();});
      });
      const crSel=document.getElementById("craftSel");
      if(crSel)crSel.addEventListener("change",function(){draft.scholarCraftId=this.value;});
    }

    else if(step===3){
      document.getElementById("stepTitle").textContent="4. Ability Scores";
      document.getElementById("stepIntro").textContent="Choose Standard Array, Point Buy, Manual Entry, or Matthew Colville’s Heroic Rolling Method (4d6 drop lowest × 6, requiring at least two scores of 16+).";
      const spent=AB_KEYS.reduce(function(sum,k){return sum+(POINT_COST[draft.baseScores[k]]||0);},0);
      const ab=finalAbilities();
      let html='<div class="form-grid" style="align-items:end"><label>Method<select id="abMethodSel">'+
        '<option value="standard"'+(draft.abilityMethod==="standard"?" selected":"")+'>Standard Array (15, 14, 13, 12, 10, 8)</option>'+
        '<option value="colville"'+(draft.abilityMethod==="colville"?" selected":"")+'>Matthew Colville Heroic Roll (4d6 drop lowest, ≥ two 16+)</option>'+
        '<option value="pointbuy"'+(draft.abilityMethod==="pointbuy"?" selected":"")+'>Point Buy ('+spent+' / 27 pts)</option>'+
        '<option value="manual"'+(draft.abilityMethod==="manual"?" selected":"")+'>Manual Entry</option>'+
      '</select></label>';
      if(draft.abilityMethod==="colville"){
        html+='<div><button type="button" class="primary" id="rollColvilleBtn">🎲 '+(draft.colvillePool?"Re-roll Heroic Array":"Roll Heroic Array")+'</button>'+
          (draft.colvillePool?'<div class="muted" style="font-size:11px;margin-top:4px">Rolled: <strong>['+draft.colvillePool.join(", ")+']</strong> ('+draft.colvilleDiscards+' non-heroic set(s) discarded)</div>':'')+'</div>';
      }
      html+='</div><div class="ab-grid">';
      AB_KEYS.forEach(function(k){
        const base=getBaseScore(k), tot=ab[k], bonus=tot-base;
        let control="";
        if(draft.abilityMethod==="standard"){
          control='<select data-base-ab="'+k+'">'+[15,14,13,12,10,8].map(function(n){return '<option value="'+n+'"'+(base===n?' selected':'')+'>'+n+'</option>';}).join("")+'</select>';
        }else if(draft.abilityMethod==="colville"){
          if(draft.colvillePool){
            control='<select data-col-ab="'+k+'">'+draft.colvillePool.map(function(val,idx){return '<option value="'+idx+'"'+(draft.colvilleAssign[k]===idx?' selected':'')+'>'+val+'</option>';}).join("")+'</select>';
          }else control='<span class="muted">Click Roll above</span>';
        }else if(draft.abilityMethod==="pointbuy"){
          control='<select data-base-ab="'+k+'">'+[8,9,10,11,12,13,14,15].map(function(n){return '<option value="'+n+'"'+(base===n?' selected':'')+'>'+n+' ('+POINT_COST[n]+' pts)</option>';}).join("")+'</select>';
        }else{
          control='<input type="number" min="3" max="20" data-base-ab="'+k+'" value="'+base+'">';
        }
        html+='<div class="ab-box"><div class="muted">'+AB_NAMES[k].toUpperCase()+'</div>'+
          '<div class="ab-total">'+tot+' ('+fmt(mod(tot))+')</div>'+
          '<div class="muted" style="font-size:11px;margin-bottom:6px">Base '+base+(bonus?' + '+bonus+' Culture/Virtue':'')+'</div>'+control+'</div>';
      });
      body.innerHTML=html+'</div>';
      document.getElementById("abMethodSel").addEventListener("change",function(){
        draft.abilityMethod=this.value;
        if(this.value==="standard")draft.baseScores={str:8,dex:15,con:12,int:13,wis:14,cha:10};
        if(this.value==="colville"&&!draft.colvillePool)rollColvilleArray();
        renderStep();
      });
      const colBtn=document.getElementById("rollColvilleBtn");
      if(colBtn)colBtn.addEventListener("click",function(){rollColvilleArray();renderStep();});
      body.querySelectorAll("[data-col-ab]").forEach(function(el){
        el.addEventListener("change",function(){
          const k=el.dataset.colAb, newIdx=Number(el.value);
          const swap=AB_KEYS.find(function(other){return other!==k&&draft.colvilleAssign[other]===newIdx;});
          if(swap)draft.colvilleAssign[swap]=draft.colvilleAssign[k];
          draft.colvilleAssign[k]=newIdx; renderStep();
        });
      });
      body.querySelectorAll("[data-base-ab]").forEach(function(el){
        el.addEventListener("change",function(){
          const k=el.dataset.baseAb, val=Number(el.value);
          if(draft.abilityMethod==="standard"){
            const swap=AB_KEYS.find(function(other){return other!==k&&draft.baseScores[other]===val;});
            if(swap)draft.baseScores[swap]=draft.baseScores[k];
          }
          draft.baseScores[k]=val; renderStep();
        });
      });
    }

    else if(step===4){
      document.getElementById("stepTitle").textContent="5. Skills, Tools & Starting Virtue";
      document.getElementById("stepIntro").textContent="Each skill lists its governing ability and your modifier so you can play to your hero’s strengths.";
      const fixed=new Set([].concat(c.skills||[],(sc&&sc.skills)||[],bg.skills||[]));
      let html='<p class="muted"><strong>Granted by Culture &amp; Background:</strong> '+Array.from(fixed).map(skillLabelWithStat).join(", ")+'</p>';

      if(c.skillChoices){
        html+='<h3>Culture Skill Picks ('+draft.cultureSkillPicks.length+' / '+c.skillChoices.count+')</h3><div class="check-grid">'+
          c.skillChoices.pool.map(function(sk){
            const isFixed=fixed.has(sk), checked=isFixed||draft.cultureSkillPicks.includes(sk);
            return '<label class="check-pill'+(isFixed?' locked':'')+'"><input type="checkbox" data-c-skill="'+sk+'" '+(checked?'checked':'')+' '+(isFixed?'disabled':'')+'><span>'+skillLabelWithStat(sk)+'</span></label>';
          }).join("")+'</div>';
      }

      html+='<h3 style="margin-top:14px">'+cal.name+' Skill Picks ('+draft.callingSkillPicks.length+' / '+cal.skillCount+')</h3><div class="check-grid">'+
        cal.skillPool.map(function(sk){
          const isFixed=fixed.has(sk)||draft.cultureSkillPicks.includes(sk), checked=isFixed||draft.callingSkillPicks.includes(sk);
          return '<label class="check-pill'+(isFixed?' locked':'')+'"><input type="checkbox" data-k-skill="'+sk+'" '+(checked?'checked':'')+' '+(isFixed?'disabled':'')+'><span>'+skillLabelWithStat(sk)+'</span></label>';
        }).join("")+'</div>';

      if(cal.id==="treasure-hunter"){
        const allProfs=Array.from(grantedSkillsSet());
        html+='<h3 style="margin-top:14px">Expertise ('+draft.expertisePicks.length+' / 2)</h3><div class="check-grid">'+
          allProfs.map(function(sk){
            return '<label class="check-pill"><input type="checkbox" data-exp-skill="'+sk+'" '+(draft.expertisePicks.includes(sk)?'checked':'')+'><span>'+skillLabelWithStat(sk)+'</span></label>';
          }).join("")+'</div>';
      }

      const toolOpts=c.toolChoice||(sc&&sc.toolChoice)||null;
      let toolPickHtml="";
      if(toolOpts){
        toolPickHtml+='<label>Cultural Tool Proficiency<select id="cToolSel">'+
          toolOpts.map(function(t){return '<option'+((draft.cultureToolPick||toolOpts[0])===t?' selected':'')+'>'+esc(t)+'</option>';}).join("")+'</select></label>';
      }
      if(cal.toolCount>=1){
        toolPickHtml+='<label>'+cal.name+' Tool'+(cal.toolCount>1?' 1':'')+'<select id="calTool1Sel">'+
          cal.toolPool.map(function(t){return '<option'+((draft.callingToolPick1||cal.toolPool[0])===t?' selected':'')+'>'+esc(t)+'</option>';}).join("")+'</select></label>';
      }
      if(cal.toolCount>=2){
        toolPickHtml+='<label>'+cal.name+' Tool 2<select id="calTool2Sel">'+
          cal.toolPool.map(function(t){return '<option'+((draft.callingToolPick2||cal.toolPool[1])===t?' selected':'')+'>'+esc(t)+'</option>';}).join("")+'</select></label>';
      }
      if(needsInstrumentPicker()){
        toolPickHtml+='<label>Choose Specific Musical Instrument<select id="instSel">'+
          DATA.INSTRUMENTS.map(function(i){return '<option'+(draft.instrumentPick===i?' selected':'')+'>'+esc(i)+'</option>';}).join("")+'</select></label>';
      }
      if(needsGamingPicker()){
        toolPickHtml+='<label>Choose Specific Gaming Set<select id="gameSel">'+
          DATA.GAMING_SETS.map(function(g){return '<option'+(draft.gamingSetPick===g?' selected':'')+'>'+esc(g)+'</option>';}).join("")+'</select></label>';
      }
      if(toolPickHtml)html+='<h3 style="margin-top:16px">Tools &amp; Instruments</h3><div class="form-grid">'+toolPickHtml+'</div>';

      if(c.startingVirtue){
        const vList=getAllVirtuesForCulture(), v=getChosenVirtue();
        html+='<h3 style="margin-top:16px">Starting Virtue ('+c.name+')</h3><div class="form-grid">'+
          '<label>Choose Virtue<select id="virtueSel">'+vList.map(function(item){
            return '<option value="'+item.id+'"'+(v&&v.id===item.id?' selected':'')+'>'+esc(item.name)+'</option>';
          }).join("")+'</select></label>';
        if(v&&v.asi&&v.asi.length){
          html+='<label>Virtue +1 Ability<select id="vAsi1">'+v.asi.map(function(k){
            return '<option value="'+k+'"'+(draft.virtueAsiPick===k?' selected':'')+'>'+AB_NAMES[k]+'</option>';
          }).join("")+'</select></label>';
        }
        if(v&&v.prowess){
          html+='<label>Prowess 2nd +1 (same = +2)<select id="vAsi2">'+AB_KEYS.map(function(k){
            return '<option value="'+k+'"'+(draft.virtueAsiPick2===k?' selected':'')+'>'+AB_NAMES[k]+'</option>';
          }).join("")+'</select></label>';
        }
        html+='</div><div class="lore-box"><p class="muted" style="margin:0">'+esc(v?v.desc:"")+'</p></div>';
      }

      body.innerHTML=html;
      body.querySelectorAll("[data-c-skill]").forEach(function(cb){
        cb.addEventListener("change",function(){
          if(this.checked&&draft.cultureSkillPicks.length<c.skillChoices.count)draft.cultureSkillPicks.push(this.dataset.cSkill);
          else draft.cultureSkillPicks=draft.cultureSkillPicks.filter(function(x){return x!==cb.dataset.cSkill;});
          renderStep();
        });
      });
      body.querySelectorAll("[data-k-skill]").forEach(function(cb){
        cb.addEventListener("change",function(){
          if(this.checked&&draft.callingSkillPicks.length<cal.skillCount)draft.callingSkillPicks.push(this.dataset.kSkill);
          else draft.callingSkillPicks=draft.callingSkillPicks.filter(function(x){return x!==cb.dataset.kSkill;});
          renderStep();
        });
      });
      body.querySelectorAll("[data-exp-skill]").forEach(function(cb){
        cb.addEventListener("change",function(){
          if(this.checked&&draft.expertisePicks.length<2)draft.expertisePicks.push(this.dataset.expSkill);
          else draft.expertisePicks=draft.expertisePicks.filter(function(x){return x!==cb.dataset.expSkill;});
          renderStep();
        });
      });
      const ct=document.getElementById("cToolSel"); if(ct)ct.addEventListener("change",function(){draft.cultureToolPick=this.value;renderStep();});
      const ct1=document.getElementById("calTool1Sel"); if(ct1)ct1.addEventListener("change",function(){draft.callingToolPick1=this.value;renderStep();});
      const ct2=document.getElementById("calTool2Sel"); if(ct2)ct2.addEventListener("change",function(){draft.callingToolPick2=this.value;renderStep();});
      const ins=document.getElementById("instSel"); if(ins)ins.addEventListener("change",function(){draft.instrumentPick=this.value;});
      const gms=document.getElementById("gameSel"); if(gms)gms.addEventListener("change",function(){draft.gamingSetPick=this.value;});
      const vs=document.getElementById("virtueSel"); if(vs)vs.addEventListener("change",function(){draft.virtueId=this.value;renderStep();});
      const va1=document.getElementById("vAsi1"); if(va1)va1.addEventListener("change",function(){draft.virtueAsiPick=this.value;});
      const va2=document.getElementById("vAsi2"); if(va2)va2.addEventListener("change",function(){draft.virtueAsiPick2=this.value;});
    }

    else if(step===5){
      document.getElementById("stepTitle").textContent="6. Starting Equipment ("+c.living+")";
      document.getElementById("stepIntro").textContent="Select your Calling starting gear. Your Standard of Living pack and chosen Tools are included automatically.";
      let html=cal.equipGroups.map(function(grp,gi){
        const chosen=draft.equipChoices[gi]||0;
        return '<h3 style="margin:12px 0 4px">'+esc(grp.label)+'</h3><div class="choice-grid">'+
          grp.options.map(function(opt,oi){
            return '<button type="button" class="choice-card" data-eq-g="'+gi+'" data-eq-o="'+oi+'" aria-pressed="'+(chosen===oi)+'"><strong>'+esc(opt.label)+'</strong></button>';
          }).join("")+'</div>';
      }).join("");
      html+='<div class="lore-box"><strong>Included Tools:</strong> '+esc(selectedToolList().join(", ")||"None")+
        '<br><strong>Automatic '+c.living+' Pack:</strong> <span class="muted">'+DATA.STARTING_PACKS[c.living].map(function(p){return p.name+(p.qty>1?" ×"+p.qty:"");}).join(" · ")+'</span></div>';
      body.innerHTML=html;
      body.querySelectorAll("[data-eq-g]").forEach(function(b){
        b.addEventListener("click",function(){draft.equipChoices[Number(b.dataset.eqG)]=Number(b.dataset.eqO);renderStep();});
      });
    }

    else if(step===6){
      document.getElementById("stepTitle").textContent="7. Identity, Portrait & Appearance";
      document.getElementById("stepIntro").textContent="Name your hero, drag or upload a portrait, and preview your sheet Background & Outline Color live.";
      body.innerHTML=
        '<div class="form-grid">'+
          '<label>Hero Name<div style="display:flex;gap:6px;margin-top:4px"><input id="cNameIn" value="'+esc(draft.name)+'" placeholder="e.g. Miri Goodberry"><button type="button" id="suggestNameBtn">Suggest</button></div></label>'+
          '<label>Sheet Background (Live Preview)<select id="cBgSel">'+BGS.map(function(b){return '<option value="'+b[0]+'">'+b[1]+'</option>';}).join("")+'</select></label>'+
          '<label>Outline Color (Live Preview)<select id="cOutSel">'+OUTLINES.map(function(o){return '<option value="'+o[0]+'">'+o[1]+'</option>';}).join("")+'</select></label>'+
          '<label>Portrait Frame<select id="cFrameSel">'+
            '<option value="silver-ring">Ring of Silver</option><option value="elven-leaf">Elven Leaf</option>'+
            '<option value="dwarven-knot">Dwarven Stone</option><option value="ranger-crest">Ranger Crest</option>'+
          '</select></label>'+
        '</div>'+
        '<div class="portrait-drop" id="cPortDrop">'+
          '<div class="portrait-preview" id="cPortPrev" data-frame="'+esc(draft.portraitFrame)+'"></div>'+
          '<div style="flex:1;min-width:220px">'+
            '<strong>Portrait (Drop an image here, upload, or paste URL)</strong>'+
            '<div class="form-grid" style="margin-top:6px">'+
              '<label>Upload File<input type="file" id="cPortFile" accept="image/*"></label>'+
              '<label>Or Image URL<input id="cPortUrl" type="url" value="'+esc(/^https?:\/\//i.test(draft.portraitUrl)?draft.portraitUrl:"")+'" placeholder="https://…"></label>'+
              '<label>Zoom<input type="range" id="cZoom" min="1" max="2.5" step="0.05" value="'+draft.portraitCrop.scale+'"></label>'+
              '<label>Left / Right<input type="range" id="cPanX" min="0" max="100" value="'+draft.portraitCrop.x+'"></label>'+
              '<label>Up / Down<input type="range" id="cPanY" min="0" max="100" value="'+draft.portraitCrop.y+'"></label>'+
            '</div>'+
          '</div>'+
        '</div>'+
        '<label class="check-pill" style="margin-top:14px;width:fit-content"><input type="checkbox" id="cJoinComp" '+(draft.joinCompany?'checked':'')+'> Mark as <strong>Active Company</strong> (participates in tabletop play)</label>'+
        '<label style="display:block;margin-top:12px;font-size:12px;color:var(--muted)">Backstory &amp; Notes<textarea id="cNotesIn" rows="3" style="margin-top:4px">'+esc(draft.notes)+'</textarea></label>';

      document.getElementById("cBgSel").value=draft.bgTheme;
      document.getElementById("cOutSel").value=draft.outlineTheme;
      document.getElementById("cFrameSel").value=draft.portraitFrame;

      function refreshPortPrev(){
        const box=document.getElementById("cPortPrev");
        box.setAttribute("data-frame",draft.portraitFrame);
        if(draft.portraitUrl)box.innerHTML='<img src="'+esc(draft.portraitUrl)+'" style="'+portraitStyleAttr(draft.portraitCrop)+'">';
        else box.textContent=(draft.name||"?").trim().charAt(0).toUpperCase();
      }
      refreshPortPrev();

      const dropEl=document.getElementById("cPortDrop");
      dropEl.addEventListener("dragover",function(e){e.preventDefault();});
      dropEl.addEventListener("drop",async function(e){
        e.preventDefault();
        const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];
        if(f){draft.portraitUrl=await compressImageFile(f);refreshPortPrev();}
      });
      document.getElementById("cPortFile").addEventListener("change",async function(){
        if(this.files&&this.files[0]){draft.portraitUrl=await compressImageFile(this.files[0]);refreshPortPrev();}
      });
      document.getElementById("cPortUrl").addEventListener("change",function(){draft.portraitUrl=this.value.trim();refreshPortPrev();});
      ["cZoom","cPanX","cPanY"].forEach(function(id){
        document.getElementById(id).addEventListener("input",function(){
          draft.portraitCrop={scale:Number(document.getElementById("cZoom").value),x:Number(document.getElementById("cPanX").value),y:Number(document.getElementById("cPanY").value)};
          refreshPortPrev();
        });
      });

      document.getElementById("suggestNameBtn").addEventListener("click",function(){
        draft.name=c.names[Math.floor(Math.random()*c.names.length)];
        document.getElementById("cNameIn").value=draft.name; refreshPortPrev();
      });
      document.getElementById("cNameIn").addEventListener("input",function(){draft.name=this.value;refreshPortPrev();});
      document.getElementById("cBgSel").addEventListener("change",function(){draft.bgTheme=this.value;applyLiveTheme();});
      document.getElementById("cOutSel").addEventListener("change",function(){draft.outlineTheme=this.value;applyLiveTheme();});
      document.getElementById("cFrameSel").addEventListener("change",function(){draft.portraitFrame=this.value;refreshPortPrev();});
      document.getElementById("cJoinComp").addEventListener("change",function(){draft.joinCompany=this.checked;});
      document.getElementById("cNotesIn").addEventListener("change",function(){draft.notes=this.value;});
    }

    else if(step===7){
      const st=calculatePreviewStats(), skills=Array.from(grantedSkillsSet()), v=getChosenVirtue();
      const tools=selectedToolList();
      const totalLoad=st.inv.reduce(function(sum,i){return sum+Number(i.load||0)*Number(i.qty||1);},0);
      document.getElementById("stepTitle").textContent="8. Final Review — "+(draft.name||"Unnamed Hero");
      document.getElementById("stepIntro").textContent="Review every detail below before saving your character into your Fellowship Ledger.";

      body.innerHTML=
        '<div class="portrait-drop" style="border-style:solid;margin-top:6px">'+
          '<div class="portrait-preview" data-frame="'+esc(draft.portraitFrame)+'">'+(draft.portraitUrl?'<img src="'+esc(draft.portraitUrl)+'" style="'+portraitStyleAttr(draft.portraitCrop)+'">':esc((draft.name||"?").charAt(0).toUpperCase()))+'</div>'+
          '<div><strong class="serif" style="font-size:21px">'+esc(draft.name)+'</strong>'+
            '<div class="muted">'+[c.name,sc&&c.id!=="elves"?sc.name:"",bg.name,cal.name,"Level 1"].filter(Boolean).join(" · ")+'</div>'+
            '<div class="tags"><span class="tag">'+c.size+'</span><span class="tag">Living: '+c.living+'</span><span class="tag">Shadow Path: '+esc(cal.shadowPath)+'</span>'+(draft.joinCompany?'<span class="tag">Active Company</span>':'')+'</div>'+
          '</div>'+
        '</div>'+

        '<div class="ab-grid">'+AB_KEYS.map(function(k){
          const base=getBaseScore(k), tot=st.ab[k], bonus=tot-base;
          return '<div class="ab-box"><div class="muted">'+AB_NAMES[k].toUpperCase()+'</div><div class="ab-total">'+fmt(mod(tot))+'</div>'+
            '<div class="muted" style="font-size:11px">Total '+tot+' ('+base+(bonus?' + '+bonus:'')+')</div></div>';
        }).join("")+'</div>'+

        '<div class="review-grid">'+
          '<div class="review-card"><h3>Combat &amp; Vitals</h3>'+
            '<strong>Hit Points:</strong> '+st.maxHp+' (Hit Die 1d'+cal.hitDie+')<br>'+
            '<strong>Armour Class:</strong> '+st.ac+'<br>'+
            '<strong>Walking Speed:</strong> '+st.speed+' ft.<br>'+
            '<strong>Initiative:</strong> '+fmt(mod(st.ab.dex))+' · <strong>Proficiency:</strong> +2<br>'+
            '<strong>Saving Throws:</strong> '+cal.saves.join(", ").toUpperCase()+
            (c.shadowAdv&&c.shadowAdv.length?'<br><strong>Shadow Save Advantage:</strong> '+c.shadowAdv.join(", ").toUpperCase():'')+
          '</div>'+

          '<div class="review-card"><h3>Skills, Tools &amp; Languages</h3>'+
            '<strong>Proficient Skills ('+skills.length+'):</strong> '+skills.map(function(s){return DATA.SKILLS.find(function(x){return x[0]===s;})[2];}).join(", ")+'<br>'+
            (draft.expertisePicks.length?'<strong>Expertise:</strong> '+draft.expertisePicks.map(function(s){return DATA.SKILLS.find(function(x){return x[0]===s;})[2];}).join(", ")+'<br>':'')+
            '<strong>Tools:</strong> '+esc(tools.join(", ")||"None")+'<br>'+
            '<strong>Languages:</strong> '+esc([c.languages,sc&&sc.languages].filter(Boolean).join(", "))+'<br>'+
            '<strong>Distinctive Features:</strong> '+esc(bg.features)+
          '</div>'+

          '<div class="review-card"><h3>Traits, Calling &amp; Virtue</h3>'+
            c.traits.map(function(t){return '<strong>'+esc(t.title)+':</strong> '+esc(t.desc);}).join('<br>')+'<br>'+
            cal.lvl1Features.map(function(f){return '<strong>'+esc(f.title)+':</strong> '+esc(f.desc);}).join('<br>')+
            (v?'<br><strong>Starting Virtue ('+esc(v.name)+'):</strong> '+esc(v.desc):'')+
          '</div>'+

          '<div class="review-card"><h3>Starting Inventory ('+Math.round(totalLoad*10)/10+' lb)</h3>'+
            st.inv.map(function(i){return '• '+esc(i.name)+(i.qty>1?' ×'+i.qty:'')+(i.damage?' ('+esc(i.damage)+')':'')+(i.acBase?' (AC '+i.acBase+')':'');}).join('<br>')+
            (draft.notes?'<br><br><strong>Notes:</strong> '+esc(draft.notes):'')+
          '</div>'+
        '</div>';
    }
  }

  async function saveAndLaunch(){
    if(!validateStep(step))return;
    const nextBtn=document.getElementById("nextBtn");
    nextBtn.disabled=true; nextBtn.textContent="Saving hero…";
    try{
      const c=getCulture(), sc=getSubculture(), bg=getBackground(), cal=getCalling(), v=getChosenVirtue();
      const st=calculatePreviewStats(), skillMap={}, saveMap={};
      grantedSkillsSet().forEach(function(k){skillMap[k]=true;});
      cal.saves.forEach(function(k){saveMap[k]=true;});
      const features=[].concat(
        c.traits.map(function(t){return{title:t.title,kind:"culture",desc:t.desc};}),
        cal.lvl1Features.map(function(f){return{title:f.title,kind:"calling",desc:f.desc};})
      );
      if(v)features.push({title:"Virtue: "+v.name,kind:"virtue",desc:v.desc});
      if(cal.id==="scholar"){
        const cr=DATA.CRAFTS.find(function(x){return x.id===draft.scholarCraftId;});
        if(cr)features.push({title:"Craft: "+cr.name,kind:"calling",desc:cr.desc});
      }
      const tools=selectedToolList();
      const newChar=SPStore.createStarterCharacter({
        name:draft.name.trim(), culture:c.name, subculture:sc&&c.id!=="elves"?sc.name:"",
        calling:cal.name, background:bg.name, level:1, standard_of_living:c.living,
        theme:"ranger-dark", portrait_url:draft.portraitUrl, is_active_company:draft.joinCompany
      });
      newChar.sheet=Object.assign(newChar.sheet,{
        speed:st.speed, hitDie:"1d"+cal.hitDie, ac:st.ac, maxHp:st.maxHp, currentHp:st.maxHp,
        shadowPath:cal.shadowPath, abilities:st.ab, savingThrows:saveMap,
        shadowAdvantages:c.shadowAdv||[], skills:skillMap, expertise:draft.expertisePicks.slice(),
        armorProfs:(sc&&sc.armorProfs)||cal.armorProfs,
        weaponProfs:[cal.weaponProfs,c.weaponProfs].filter(Boolean).join(", "),
        toolLangs:[tools.join(", "),c.languages,sc&&sc.languages].filter(Boolean).join(" · "),
        inventory:st.inv, features:features, bonds:bg.features,
        bgTheme:draft.bgTheme, outlineTheme:draft.outlineTheme,
        portraitFrame:draft.portraitFrame, portraitCrop:draft.portraitCrop,
        notes:draft.notes,
        dutyBonuses:{
          guide:mod(st.ab.wis)+(skillMap.travel?2:0), scout:mod(st.ab.wis)+(skillMap.explore?2:0),
          lookout:mod(st.ab.wis)+(skillMap.perception?2:0), hunter:mod(st.ab.wis)+(skillMap.hunting?2:0)
        }
      });
      const saved=await SPStore.saveCharacter(newChar);
      window.location.href="sheet.html?id="+encodeURIComponent(saved.id);
    }catch(err){
      nextBtn.disabled=false; nextBtn.textContent="Save & Open Character Sheet →";
      showError(err.message||"Could not save character.");
    }
  }

  document.getElementById("prevBtn").addEventListener("click",function(){if(step>0){step--;renderStep();}});
  document.getElementById("nextBtn").addEventListener("click",function(){
    if(!validateStep(step))return;
    if(step<7){step++;renderStep();} else saveAndLaunch();
  });

  async function boot(){
    session=await SPStore.getSession();
    if(!session){
      document.getElementById("wizardPanel").innerHTML='<h2>Sign In Required</h2><p class="muted">Please sign in at the Campaign Hub first.</p><a class="nav-btn primary" href="hub.html">Go to Campaign Hub</a>';
      return;
    }
    const existing=(await SPStore.listCharacters()).filter(function(c){return c.owner_id===session.userId;});
    if(existing.length>=6){
      document.getElementById("wizardPanel").innerHTML='<h2>All 6 Character Slots Used</h2><p class="muted">Remove an unused hero in the Hub before creating a new one.</p><a class="nav-btn primary" href="hub.html">← Back to My Characters</a>';
      return;
    }
    renderStep();
  }
  boot().catch(function(err){showError(err.message);});
})();
