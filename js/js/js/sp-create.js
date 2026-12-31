(function () {
  "use strict";

  const DATA = window.LOTRR_DATA;
  const STEP_NAMES = [
    ["1", "Culture & Sub"], ["2", "Background"], ["3", "Calling"], ["4", "Abilities"],
    ["5", "Skills & Virtues"], ["6", "Equipment"], ["7", "Identity & Art"], ["8", "Review & Save"]
  ];
  const POINT_COST = { 8:0, 9:1, 10:2, 11:3, 12:4, 13:5, 14:7, 15:9 };
  const AB_KEYS = ["str","dex","con","int","wis","cha"];
  const AB_NAMES = { str:"Strength", dex:"Dexterity", con:"Constitution", int:"Intelligence", wis:"Wisdom", cha:"Charisma" };

  let step = 0;
  let session = null;

  const draft = {
    cultureId: "hobbits",
    subcultureId: "fallohide",
    rangerAnyAsi: "dex",
    cultureSkillPicks: [],
    cultureToolPick: "",
    backgroundIdx: 0,
    bgToolPick: "",
    callingId: "treasure-hunter",
    callingSkillPicks: [],
    scholarCraftId: "leech-craft",
    abilityMethod: "standard",
    baseScores: { str:8, dex:15, con:12, int:13, wis:14, cha:10 },
    expertisePicks: [],
    virtueId: "",
    virtueAsiPick: "str",
    virtueAsiPick2: "dex",
    virtueSkillPick: "insight",
    virtueSavePick: "wis",
    equipChoices: {},
    name: "",
    portraitUrl: "",
    bgTheme: "mirkwood-night",
    outlineTheme: "lorien-gold",
    joinCompany: true,
    notes: ""
  };

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c];
    });
  }
  function mod(n) { return Math.floor((Number(n || 10) - 10) / 2); }
  function fmt(n) { return (n >= 0 ? "+" : "") + n; }

  function getCulture() { return DATA.CULTURES.find(function (c) { return c.id === draft.cultureId; }) || DATA.CULTURES[0]; }
  function getSubculture() {
    const c = getCulture();
    if (!c.subcultures.length) return null;
    return c.subcultures.find(function (s) { return s.id === draft.subcultureId; }) || c.subcultures[0];
  }
  function getBackground() {
    const c = getCulture();
    return c.backgrounds[draft.backgroundIdx] || c.backgrounds[0];
  }
  function getCalling() { return DATA.CALLINGS.find(function (c) { return c.id === draft.callingId; }) || DATA.CALLINGS[0]; }

  function getAllVirtuesForCulture() {
    const c = getCulture();
    const list = DATA.COMMON_VIRTUES.slice();
    if (DATA.CULTURAL_VIRTUES[c.id]) return list.concat(DATA.CULTURAL_VIRTUES[c.id]);
    return list;
  }

  function getChosenVirtue() {
    const c = getCulture();
    if (!c.startingVirtue) return null;
    const all = getAllVirtuesForCulture();
    return all.find(function (v) { return v.id === draft.virtueId; }) || all[0];
  }

  function finalAbilities() {
    const c = getCulture(), sc = getSubculture(), v = getChosenVirtue();
    const out = Object.assign({}, draft.baseScores);
    AB_KEYS.forEach(function (k) {
      out[k] += Number((c.asi && c.asi[k]) || 0);
      if (sc && sc.asi) out[k] += Number(sc.asi[k] || 0);
    });
    if (c.anyAsi && draft.rangerAnyAsi) out[draft.rangerAnyAsi] += 1;
    if (v) {
      if (v.prowess) {
        if (draft.virtueAsiPick === draft.virtueAsiPick2) out[draft.virtueAsiPick] = Math.min(20, out[draft.virtueAsiPick] + 2);
        else {
          out[draft.virtueAsiPick] = Math.min(20, out[draft.virtueAsiPick] + 1);
          out[draft.virtueAsiPick2] = Math.min(20, out[draft.virtueAsiPick2] + 1);
        }
      } else if (v.asi && v.asi.length) {
        const chosen = v.asi.includes(draft.virtueAsiPick) ? draft.virtueAsiPick : v.asi[0];
        out[chosen] = Math.min(20, out[chosen] + 1);
      }
    }
    return out;
  }

  function grantedSkillsSet() {
    const c = getCulture(), sc = getSubculture(), bg = getBackground(), v = getChosenVirtue();
    const set = new Set([].concat(c.skills || [], (sc && sc.skills) || [], bg.skills || [], draft.cultureSkillPicks || [], draft.callingSkillPicks || []));
    if (v && v.id === "mastery" && draft.virtueSkillPick) set.add(draft.virtueSkillPick);
    return set;
  }

  function buildInventory() {
    const c = getCulture(), cal = getCalling(), bg = getBackground();
    const list = [];
    let idx = 1;
    function pushItem(obj) { list.push(Object.assign({ id: "itm-" + Date.now() + "-" + (idx++) }, obj)); }
    cal.equipGroups.forEach(function (grp, gi) {
      const choiceIdx = draft.equipChoices[gi] || 0;
      const opt = grp.options[choiceIdx] || grp.options[0];
      opt.items.forEach(function (itemName) {
        if (DATA.WEAPONS[itemName]) pushItem(Object.assign({ equipped: true }, DATA.WEAPONS[itemName]));
        else if (DATA.ARMOURS[itemName]) pushItem(Object.assign({ equipped: true }, DATA.ARMOURS[itemName]));
        else if (itemName === "Arrows (20)") pushItem({ name: "Arrows (20)", category: "Consumable", qty: 20, load: 1 });
        else pushItem({ name: itemName, category: "Gear", qty: 1, load: 2 });
      });
    });
    const bgTool = draft.bgToolPick || (bg.tools && bg.tools[0]) || "";
    if (bgTool) pushItem({ name: bgTool, category: "Gear", qty: 1, load: 3 });
    (DATA.STARTING_PACKS[c.living] || DATA.STARTING_PACKS.Common).forEach(pushItem);
    return list;
  }

  function calculatePreviewStats() {
    const ab = finalAbilities(), c = getCulture(), cal = getCalling(), v = getChosenVirtue();
    const conM = mod(ab.con), dexM = mod(ab.dex);
    const maxHp = cal.hitDie + conM + Number(c.hpPerLevel || 0) + (v && v.hpPerLevel ? 1 : 0);
    const inv = buildInventory();
    const armor = inv.find(function (i) { return i.equipped && i.category === "Armor"; });
    const shield = inv.find(function (i) { return i.equipped && i.category === "Shield"; });
    let ac = 10 + dexM;
    if (armor) ac = armor.acBase + Math.min(dexM, armor.maxDex == null ? 99 : armor.maxDex);
    else if (cal.id === "messenger") ac = 10 + dexM + mod(ab.cha);
    else if (cal.id === "scholar") ac = 10 + dexM + mod(ab.wis);
    if (shield) ac += 2;
    else if (v && v.acBonus) ac += v.acBonus;
    let speed = c.speed;
    if (cal.id === "messenger") speed += 5;
    return { ab: ab, maxHp: Math.max(1, maxHp), ac: ac, speed: speed, inv: inv };
  }

  function showError(msg) {
    const el = document.getElementById("stepError");
    el.textContent = msg || "";
    el.hidden = !msg;
  }

  function renderTabs() {
    const box = document.getElementById("stepTabs");
    box.replaceChildren();
    STEP_NAMES.forEach(function (pair, i) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "step-btn";
      if (i === step) b.setAttribute("aria-current", "step");
      b.innerHTML = "<small>Step " + pair[0] + "</small><strong>" + pair[1] + "</strong>";
      b.addEventListener("click", function () { if (i <= step || validateStep(step)) { step = i; renderStep(); } });
      box.appendChild(b);
    });
  }

  function validateStep(sIdx) {
    showError("");
    const c = getCulture(), cal = getCalling();
    if (sIdx === 3 && draft.abilityMethod === "pointbuy") {
      const spent = AB_KEYS.reduce(function (sum, k) { return sum + (POINT_COST[draft.baseScores[k]] || 0); }, 0);
      if (spent > 27) { showError("Point Buy allows at most 27 points (currently " + spent + " spent). Lower a score before continuing."); return false; }
    }
    if (sIdx === 4) {
      if (c.skillChoices && draft.cultureSkillPicks.length < c.skillChoices.count) {
        showError("Select " + c.skillChoices.count + " cultural skill(s) for " + c.name + "."); return false;
      }
      if (draft.callingSkillPicks.length < cal.skillCount) {
        showError("Select " + cal.skillCount + " calling skill(s) for " + cal.name + "."); return false;
      }
      if (cal.id === "treasure-hunter" && draft.expertisePicks.length < 2) {
        showError("Treasure Hunters choose 2 Expertise proficiencies at Level 1."); return false;
      }
    }
    if (sIdx === 6 && !draft.name.trim()) {
      showError("Give your hero a name (or click Suggest Name) before reviewing."); return false;
    }
    return true;
  }

  function renderStep() {
    renderTabs();
    showError("");
    document.getElementById("prevBtn").disabled = step === 0;
    document.getElementById("nextBtn").textContent = step === 7 ? "Save & Open Character Sheet →" : "Continue →";
    document.getElementById("stepProgress").textContent = "Step " + (step + 1) + " of 8";

    const body = document.getElementById("stepBody");
    const c = getCulture(), sc = getSubculture(), bg = getBackground(), cal = getCalling();

    if (step === 0) {
      document.getElementById("stepTitle").textContent = "1. Heroic Culture & Subculture";
      document.getElementById("stepIntro").textContent = "Choose one of the six official Heroic Cultures from LotRR Chapter 3.";
      let html = '<div class="choice-grid">' + DATA.CULTURES.map(function (item) {
        const asiTxt = Object.entries(item.asi).map(function (e) { return "+" + e[1] + " " + e[0].toUpperCase(); }).join(", ") + (item.anyAsi ? ", +1 Any" : "");
        return '<button type="button" class="choice-card" data-culture="' + item.id + '" aria-pressed="' + (item.id === c.id) + '">' +
          '<strong>' + esc(item.name) + '</strong><span class="muted">' + esc(item.summary) + '</span>' +
          '<div class="tags"><span class="tag">' + asiTxt + '</span><span class="tag">' + item.size + ' · ' + item.speed + ' ft.</span><span class="tag">' + item.living + '</span></div>' +
        '</button>';
      }).join("") + '</div>';

      if (c.subcultures.length) {
        html += '<h3 style="margin:18px 0 4px">Subculture</h3><div class="choice-grid">' + c.subcultures.map(function (sub) {
          return '<button type="button" class="choice-card" data-sub="' + sub.id + '" aria-pressed="' + (sc && sub.id === sc.id) + '">' +
            '<strong>' + esc(sub.name) + '</strong><span class="muted">' + esc(sub.desc) + '</span></button>';
        }).join("") + '</div>';
      }
      if (c.anyAsi) {
        html += '<div class="form-grid" style="margin-top:14px"><label>Ranger +1 Ability Choice<select id="rangerAsiSel">' +
          AB_KEYS.filter(function (k) { return !["str","con","wis"].includes(k); }).concat(["str","con","wis"]).map(function (k) {
            return '<option value="' + k + '"' + (draft.rangerAnyAsi === k ? ' selected' : '') + '>' + AB_NAMES[k] + '</option>';
          }).join("") + '</select></label></div>';
      }
      body.innerHTML = html;
      body.querySelectorAll("[data-culture]").forEach(function (b) {
        b.addEventListener("click", function () {
          draft.cultureId = b.dataset.culture;
          const nc = getCulture();
          draft.subcultureId = nc.subcultures[0] ? nc.subcultures[0].id : "";
          draft.backgroundIdx = 0;
          draft.cultureSkillPicks = [];
          draft.virtueId = nc.startingVirtue ? getAllVirtuesForCulture()[0].id : "";
          renderStep();
        });
      });
      body.querySelectorAll("[data-sub]").forEach(function (b) {
        b.addEventListener("click", function () { draft.subcultureId = b.dataset.sub; renderStep(); });
      });
      const rSel = document.getElementById("rangerAsiSel");
      if (rSel) rSel.addEventListener("change", function () { draft.rangerAnyAsi = this.value; });
    }

    else if (step === 1) {
      document.getElementById("stepTitle").textContent = "2. Background (" + c.name + ")";
      document.getElementById("stepIntro").textContent = "Each background grants two skill proficiencies, a starting tool, and two distinctive features.";
      let html = '<div class="choice-grid">' + c.backgrounds.map(function (item, idx) {
        return '<button type="button" class="choice-card" data-bg-idx="' + idx + '" aria-pressed="' + (idx === draft.backgroundIdx) + '">' +
          '<strong>' + esc(item.name) + '</strong>' +
          '<span class="muted">Skills: ' + item.skills.map(function (s) { return DATA.SKILLS.find(function (x) { return x[0] === s; })[2]; }).join(", ") + '</span>' +
          '<span class="muted">Tool: ' + esc(item.tools.join(" or ")) + '</span>' +
          '<div class="tags"><span class="tag">' + esc(item.features) + '</span></div>' +
        '</button>';
      }).join("") + '</div>';
      if (bg.tools.length > 1) {
        html += '<div class="form-grid"><label>Choose Background Tool<select id="bgToolSel">' +
          bg.tools.map(function (t) { return '<option' + (draft.bgToolPick === t ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join("") +
        '</select></label></div>';
      }
      body.innerHTML = html;
      body.querySelectorAll("[data-bg-idx]").forEach(function (b) {
        b.addEventListener("click", function () { draft.backgroundIdx = Number(b.dataset.bgIdx); draft.bgToolPick = ""; renderStep(); });
      });
      const tSel = document.getElementById("bgToolSel");
      if (tSel) tSel.addEventListener("change", function () { draft.bgToolPick = this.value; });
    }

    else if (step === 2) {
      document.getElementById("stepTitle").textContent = "3. Calling";
      document.getElementById("stepIntro").textContent = "Choose your adventurer’s vocation in Middle-earth.";
      body.innerHTML = '<div class="choice-grid">' + DATA.CALLINGS.map(function (item) {
        return '<button type="button" class="choice-card" data-call="' + item.id + '" aria-pressed="' + (item.id === cal.id) + '">' +
          '<strong>' + esc(item.name) + '</strong><span class="muted">' + esc(item.summary) + '</span>' +
          '<div class="tags"><span class="tag">d' + item.hitDie + ' HD</span><span class="tag">' + item.saves.join("/").toUpperCase() + ' Saves</span><span class="tag">' + item.skillCount + ' Skills</span></div>' +
          '<span class="muted" style="font-size:11px">Shadow Path: ' + esc(item.shadowPath) + '</span>' +
        '</button>';
      }).join("") + '</div>' +
      (cal.id === "scholar" ? '<div class="form-grid"><label>Scholar Starting Craft<select id="craftSel">' + DATA.CRAFTS.map(function (cr) { return '<option value="' + cr.id + '"' + (draft.scholarCraftId === cr.id ? ' selected' : '') + '>' + esc(cr.name) + ' — ' + esc(cr.desc.slice(0, 65)) + '</option>'; }).join("") + '</select></label></div>' : '');
      body.querySelectorAll("[data-call]").forEach(function (b) {
        b.addEventListener("click", function () { draft.callingId = b.dataset.call; draft.callingSkillPicks = []; draft.equipChoices = {}; renderStep(); });
      });
      const crSel = document.getElementById("craftSel");
      if (crSel) crSel.addEventListener("change", function () { draft.scholarCraftId = this.value; });
    }

    else if (step === 3) {
      document.getElementById("stepTitle").textContent = "4. Ability Scores";
      document.getElementById("stepIntro").textContent = "Assign base scores using Standard Array (15,14,13,12,10,8), Point Buy (27 pts), or Manual entry. Cultural bonuses are added automatically.";
      const spent = AB_KEYS.reduce(function (sum, k) { return sum + (POINT_COST[draft.baseScores[k]] || 0); }, 0);
      const ab = finalAbilities();
      let html = '<div class="form-grid"><label>Method<select id="abMethodSel">' +
        '<option value="standard"' + (draft.abilityMethod === "standard" ? " selected" : "") + '>Standard Array (15, 14, 13, 12, 10, 8)</option>' +
        '<option value="pointbuy"' + (draft.abilityMethod === "pointbuy" ? " selected" : "") + '>Point Buy (' + spent + ' / 27 pts)</option>' +
        '<option value="manual"' + (draft.abilityMethod === "manual" ? " selected" : "") + '>Manual / Rolled Scores</option>' +
      '</select></label></div><div class="ab-grid">';

      AB_KEYS.forEach(function (k) {
        const base = draft.baseScores[k], tot = ab[k], bonus = tot - base;
        let control = "";
        if (draft.abilityMethod === "standard") {
          control = '<select data-base-ab="' + k + '">' + [15,14,13,12,10,8].map(function (n) { return '<option value="' + n + '"' + (base === n ? ' selected' : '') + '>' + n + '</option>'; }).join("") + '</select>';
        } else if (draft.abilityMethod === "pointbuy") {
          control = '<select data-base-ab="' + k + '">' + [8,9,10,11,12,13,14,15].map(function (n) { return '<option value="' + n + '"' + (base === n ? ' selected' : '') + '>' + n + ' (' + POINT_COST[n] + ' pts)</option>'; }).join("") + '</select>';
        } else {
          control = '<input type="number" min="3" max="20" data-base-ab="' + k + '" value="' + base + '">';
        }
        html += '<div class="ab-box"><div class="muted">' + AB_NAMES[k].toUpperCase() + '</div>' +
          '<div class="ab-total">' + tot + ' (' + fmt(mod(tot)) + ')</div>' +
          '<div class="muted" style="font-size:11px;margin-bottom:6px">Base ' + base + (bonus ? ' + ' + bonus + ' Culture/Virtue' : '') + '</div>' + control + '</div>';
      });
      body.innerHTML = html + '</div>';
      document.getElementById("abMethodSel").addEventListener("change", function () {
        draft.abilityMethod = this.value;
        if (this.value === "standard") draft.baseScores = { str:8, dex:15, con:12, int:13, wis:14, cha:10 };
        renderStep();
      });
      body.querySelectorAll("[data-base-ab]").forEach(function (el) {
        el.addEventListener("change", function () {
          const k = el.dataset.baseAb, val = Number(el.value);
          if (draft.abilityMethod === "standard") {
            const swap = AB_KEYS.find(function (other) { return other !== k && draft.baseScores[other] === val; });
            if (swap) draft.baseScores[swap] = draft.baseScores[k];
          }
          draft.baseScores[k] = val;
          renderStep();
        });
      });
    }

    else if (step === 4) {
      document.getElementById("stepTitle").textContent = "5. Skills, Tools & Starting Virtue";
      document.getElementById("stepIntro").textContent = "Choose your Calling skills (and Cultural skills/Virtue if your culture grants them).";
      const fixed = new Set([].concat(c.skills || [], (sc && sc.skills) || [], bg.skills || []));
      let html = '<p class="muted"><strong>Already granted by Culture &amp; Background:</strong> ' + Array.from(fixed).map(function (s) { return DATA.SKILLS.find(function (x) { return x[0] === s; })[2]; }).join(", ") + '</p>';

      if (c.skillChoices) {
        html += '<h3>Culture Skill Picks (' + draft.cultureSkillPicks.length + ' / ' + c.skillChoices.count + ')</h3><div class="check-grid">' +
          c.skillChoices.pool.map(function (sk) {
            const label = DATA.SKILLS.find(function (x) { return x[0] === sk; })[2];
            const isFixed = fixed.has(sk), checked = isFixed || draft.cultureSkillPicks.includes(sk);
            return '<label class="check-pill' + (isFixed ? ' locked' : '') + '"><input type="checkbox" data-c-skill="' + sk + '" ' + (checked ? 'checked' : '') + ' ' + (isFixed ? 'disabled' : '') + '>' + label + '</label>';
          }).join("") + '</div>';
      }

      html += '<h3 style="margin-top:14px">' + cal.name + ' Skill Picks (' + draft.callingSkillPicks.length + ' / ' + cal.skillCount + ')</h3><div class="check-grid">' +
        cal.skillPool.map(function (sk) {
          const label = DATA.SKILLS.find(function (x) { return x[0] === sk; })[2];
          const isFixed = fixed.has(sk) || draft.cultureSkillPicks.includes(sk), checked = isFixed || draft.callingSkillPicks.includes(sk);
          return '<label class="check-pill' + (isFixed ? ' locked' : '') + '"><input type="checkbox" data-k-skill="' + sk + '" ' + (checked ? 'checked' : '') + ' ' + (isFixed ? 'disabled' : '') + '>' + label + '</label>';
        }).join("") + '</div>';

      if (cal.id === "treasure-hunter") {
        const allProfs = Array.from(grantedSkillsSet());
        html += '<h3 style="margin-top:14px">Expertise (' + draft.expertisePicks.length + ' / 2)</h3><div class="check-grid">' +
          allProfs.map(function (sk) {
            const label = DATA.SKILLS.find(function (x) { return x[0] === sk; })[2];
            return '<label class="check-pill"><input type="checkbox" data-exp-skill="' + sk + '" ' + (draft.expertisePicks.includes(sk) ? 'checked' : '') + '>' + label + '</label>';
          }).join("") + '</div>';
      }

      const toolOpts = c.toolChoice || (sc && sc.toolChoice) || null;
      if (toolOpts) {
        html += '<div class="form-grid"><label>Cultural Tool Proficiency<select id="cToolSel">' +
          toolOpts.map(function (t) { return '<option' + (draft.cultureToolPick === t ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join("") + '</select></label></div>';
      }

      if (c.startingVirtue) {
        const vList = getAllVirtuesForCulture(), v = getChosenVirtue();
        html += '<h3 style="margin-top:16px">Starting Virtue (' + c.name + ')</h3><div class="form-grid">' +
          '<label>Choose Virtue<select id="virtueSel">' + vList.map(function (item) {
            return '<option value="' + item.id + '"' + (v && v.id === item.id ? ' selected' : '') + '>' + esc(item.name) + '</option>';
          }).join("") + '</select></label>';
        if (v && v.asi && v.asi.length) {
          html += '<label>Virtue +1 Ability<select id="vAsi1">' + v.asi.map(function (k) {
            return '<option value="' + k + '"' + (draft.virtueAsiPick === k ? ' selected' : '') + '>' + AB_NAMES[k] + '</option>';
          }).join("") + '</select></label>';
        }
        if (v && v.prowess) {
          html += '<label>Prowess 2nd +1 (same = +2)<select id="vAsi2">' + AB_KEYS.map(function (k) {
            return '<option value="' + k + '"' + (draft.virtueAsiPick2 === k ? ' selected' : '') + '>' + AB_NAMES[k] + '</option>';
          }).join("") + '</select></label>';
        }
        html += '</div><p class="muted" style="margin-top:8px">' + esc(v ? v.desc : "") + '</p>';
      }

      body.innerHTML = html;
      body.querySelectorAll("[data-c-skill]").forEach(function (cb) {
        cb.addEventListener("change", function () {
          if (this.checked && draft.cultureSkillPicks.length < c.skillChoices.count) draft.cultureSkillPicks.push(this.dataset.cSkill);
          else draft.cultureSkillPicks = draft.cultureSkillPicks.filter(function (x) { return x !== cb.dataset.cSkill; });
          renderStep();
        });
      });
      body.querySelectorAll("[data-k-skill]").forEach(function (cb) {
        cb.addEventListener("change", function () {
          if (this.checked && draft.callingSkillPicks.length < cal.skillCount) draft.callingSkillPicks.push(this.dataset.kSkill);
          else draft.callingSkillPicks = draft.callingSkillPicks.filter(function (x) { return x !== cb.dataset.kSkill; });
          renderStep();
        });
      });
      body.querySelectorAll("[data-exp-skill]").forEach(function (cb) {
        cb.addEventListener("change", function () {
          if (this.checked && draft.expertisePicks.length < 2) draft.expertisePicks.push(this.dataset.expSkill);
          else draft.expertisePicks = draft.expertisePicks.filter(function (x) { return x !== cb.dataset.expSkill; });
          renderStep();
        });
      });
      const ct = document.getElementById("cToolSel"); if (ct) ct.addEventListener("change", function () { draft.cultureToolPick = this.value; });
      const vs = document.getElementById("virtueSel"); if (vs) vs.addEventListener("change", function () { draft.virtueId = this.value; renderStep(); });
      const va1 = document.getElementById("vAsi1"); if (va1) va1.addEventListener("change", function () { draft.virtueAsiPick = this.value; });
      const va2 = document.getElementById("vAsi2"); if (va2) va2.addEventListener("change", function () { draft.virtueAsiPick2 = this.value; });
    }

    else if (step === 5) {
      document.getElementById("stepTitle").textContent = "6. Starting Equipment (" + c.living + ")";
      document.getElementById("stepIntro").textContent = "Select your Calling starting gear. Your Standard of Living pack and Background tool are included automatically.";
      let html = cal.equipGroups.map(function (grp, gi) {
        const chosen = draft.equipChoices[gi] || 0;
        return '<h3 style="margin:12px 0 4px">' + esc(grp.label) + '</h3><div class="choice-grid">' +
          grp.options.map(function (opt, oi) {
            return '<button type="button" class="choice-card" data-eq-g="' + gi + '" data-eq-o="' + oi + '" aria-pressed="' + (chosen === oi) + '"><strong>' + esc(opt.label) + '</strong></button>';
          }).join("") + '</div>';
      }).join("");
      html += '<p class="muted" style="margin-top:14px"><strong>Automatic ' + c.living + ' Pack:</strong> ' + DATA.STARTING_PACKS[c.living].map(function (p) { return p.name + (p.qty > 1 ? " ×" + p.qty : ""); }).join(" · ") + '</p>';
      body.innerHTML = html;
      body.querySelectorAll("[data-eq-g]").forEach(function (b) {
        b.addEventListener("click", function () { draft.equipChoices[Number(b.dataset.eqG)] = Number(b.dataset.eqO); renderStep(); });
      });
    }

    else if (step === 6) {
      document.getElementById("stepTitle").textContent = "7. Identity, Portrait & Appearance";
      document.getElementById("stepIntro").textContent = "Name your hero, pick your sheet colors, and decide whether they join the Active Company.";
      body.innerHTML =
        '<div class="form-grid">' +
          '<label>Hero Name<div style="display:flex;gap:6px;margin-top:4px"><input id="cNameIn" value="' + esc(draft.name) + '" placeholder="e.g. Miri Goodberry"><button type="button" id="suggestNameBtn">Suggest</button></div></label>' +
          '<label>Portrait URL (or edit later on sheet)<input id="cPortIn" type="url" value="' + esc(draft.portraitUrl) + '" placeholder="https://…"></label>' +
          '<label>Sheet Background<select id="cBgSel">' +
            '<option value="mirkwood-night">Mirkwood Night</option><option value="fangorn-moss">Fangorn Moss</option>' +
            '<option value="shire-vellum">Aged Shire Vellum</option><option value="rivendell-dusk">Rivendell Dusk</option>' +
            '<option value="moria-slate">Mines of Moria</option><option value="pelargir-sea">Pelargir Sea</option>' +
          '</select></label>' +
          '<label>Outline Color<select id="cOutSel">' +
            '<option value="lorien-gold">Lórien Gold</option><option value="mithril-silver">Mithril Silver</option>' +
            '<option value="elven-emerald">Elven Emerald</option><option value="rohan-copper">Rohan Copper</option>' +
            '<option value="numenorean-azure">Númenórean Azure</option><option value="gondor-crimson">Gondor Crimson</option>' +
          '</select></label>' +
        '</div>' +
        '<label class="check-pill" style="margin-top:14px;width:fit-content"><input type="checkbox" id="cJoinComp" ' + (draft.joinCompany ? 'checked' : '') + '> Mark as <strong>Active Company</strong> (participates in tabletop play)</label>' +
        '<label style="display:block;margin-top:12px;font-size:12px;color:var(--muted)">Backstory / Notes<textarea id="cNotesIn" rows="3" style="margin-top:4px">' + esc(draft.notes) + '</textarea></label>';
      document.getElementById("cBgSel").value = draft.bgTheme;
      document.getElementById("cOutSel").value = draft.outlineTheme;
      document.getElementById("suggestNameBtn").addEventListener("click", function () {
        draft.name = c.names[Math.floor(Math.random() * c.names.length)];
        document.getElementById("cNameIn").value = draft.name;
      });
      document.getElementById("cNameIn").addEventListener("input", function () { draft.name = this.value; });
      document.getElementById("cPortIn").addEventListener("change", function () { draft.portraitUrl = this.value.trim(); });
      document.getElementById("cBgSel").addEventListener("change", function () { draft.bgTheme = this.value; });
      document.getElementById("cOutSel").addEventListener("change", function () { draft.outlineTheme = this.value; });
      document.getElementById("cJoinComp").addEventListener("change", function () { draft.joinCompany = this.checked; });
      document.getElementById("cNotesIn").addEventListener("change", function () { draft.notes = this.value; });
    }

    else if (step === 7) {
      const st = calculatePreviewStats(), skills = Array.from(grantedSkillsSet()), v = getChosenVirtue();
      document.getElementById("stepTitle").textContent = "8. Review & Save — " + (draft.name || "Unnamed Hero");
      document.getElementById("stepIntro").textContent = [c.name, sc && sc.name, bg.name, cal.name, "Level 1"].filter(Boolean).join(" · ");
      body.innerHTML =
        '<div class="ab-grid">' + AB_KEYS.map(function (k) {
          return '<div class="ab-box"><div class="muted">' + k.toUpperCase() + '</div><div class="ab-total">' + fmt(mod(st.ab[k])) + '</div><div class="muted">' + st.ab[k] + '</div></div>';
        }).join("") + '</div>' +
        '<div class="form-grid" style="margin-top:14px">' +
          '<div class="ab-box"><strong>Hit Points:</strong> ' + st.maxHp + '<br><strong>Armour Class:</strong> ' + st.ac + '<br><strong>Speed:</strong> ' + st.speed + ' ft.</div>' +
          '<div class="ab-box" style="text-align:left"><strong>Saves:</strong> ' + cal.saves.join(", ").toUpperCase() +
            '<br><strong>Skills:</strong> ' + skills.map(function (s) { return DATA.SKILLS.find(function (x) { return x[0] === s; })[2]; }).join(", ") +
            (v ? '<br><strong>Starting Virtue:</strong> ' + esc(v.name) : '') + '</div>' +
        '</div>' +
        '<p class="muted" style="margin-top:12px"><strong>Starting Inventory:</strong> ' + st.inv.map(function (i) { return esc(i.name) + (i.qty > 1 ? " ×" + i.qty : ""); }).join(", ") + '</p>';
    }
  }

  async function saveAndLaunch() {
    if (!validateStep(step)) return;
    const nextBtn = document.getElementById("nextBtn");
    nextBtn.disabled = true; nextBtn.textContent = "Saving hero…";
    try {
      const c = getCulture(), sc = getSubculture(), bg = getBackground(), cal = getCalling(), v = getChosenVirtue();
      const st = calculatePreviewStats();
      const skillMap = {};
      grantedSkillsSet().forEach(function (k) { skillMap[k] = true; });
      const saveMap = {};
      cal.saves.forEach(function (k) { saveMap[k] = true; });
      const features = []
        .concat(c.traits.map(function (t) { return { title: t.title, kind: "culture", desc: t.desc }; }))
        .concat(cal.lvl1Features.map(function (f) { return { title: f.title, kind: "calling", desc: f.desc }; }));
      if (v) features.push({ title: "Virtue: " + v.name, kind: "virtue", desc: v.desc });
      if (cal.id === "scholar") {
        const cr = DATA.CRAFTS.find(function (x) { return x.id === draft.scholarCraftId; });
        if (cr) features.push({ title: "Craft: " + cr.name, kind: "calling", desc: cr.desc });
      }
      const bgTool = draft.bgToolPick || (bg.tools && bg.tools[0]) || "";
      const cTool = draft.cultureToolPick || (c.toolChoice && c.toolChoice[0]) || (sc && sc.toolChoice && sc.toolChoice[0]) || "";
      const toolStr = [cTool, bgTool].filter(Boolean).join(", ");

      const newChar = SPStore.createStarterCharacter({
        name: draft.name.trim(),
        culture: c.name,
        subculture: sc ? sc.name : "",
        calling: cal.name,
        background: bg.name,
        level: 1,
        standard_of_living: c.living,
        theme: "ranger-dark",
        portrait_url: draft.portraitUrl,
        is_active_company: draft.joinCompany
      });
      newChar.sheet = Object.assign(newChar.sheet, {
        speed: st.speed,
        hitDie: "1d" + cal.hitDie,
        ac: st.ac,
        maxHp: st.maxHp,
        currentHp: st.maxHp,
        shadowPath: cal.shadowPath,
        abilities: st.ab,
        savingThrows: saveMap,
        shadowAdvantages: c.shadowAdv || [],
        skills: skillMap,
        expertise: draft.expertisePicks.slice(),
        armorProfs: (sc && sc.armorProfs) || cal.armorProfs,
        weaponProfs: [cal.weaponProfs, c.weaponProfs].filter(Boolean).join(", "),
        toolLangs: [toolStr, c.languages, sc && sc.languages].filter(Boolean).join(" · "),
        inventory: st.inv,
        features: features,
        bonds: bg.features,
        bgTheme: draft.bgTheme,
        outlineTheme: draft.outlineTheme,
        notes: draft.notes,
        dutyBonuses: {
          guide: mod(st.ab.wis) + (skillMap.travel ? 2 : 0),
          scout: mod(st.ab.wis) + (skillMap.explore ? 2 : 0),
          lookout: mod(st.ab.wis) + (skillMap.perception ? 2 : 0),
          hunter: mod(st.ab.wis) + (skillMap.hunting ? 2 : 0)
        }
      });
      const saved = await SPStore.saveCharacter(newChar);
      window.location.href = "sheet.html?id=" + encodeURIComponent(saved.id);
    } catch (err) {
      nextBtn.disabled = false; nextBtn.textContent = "Save & Open Character Sheet →";
      showError(err.message || "Could not save character.");
    }
  }

  document.getElementById("prevBtn").addEventListener("click", function () { if (step > 0) { step--; renderStep(); } });
  document.getElementById("nextBtn").addEventListener("click", function () {
    if (!validateStep(step)) return;
    if (step < 7) { step++; renderStep(); }
    else saveAndLaunch();
  });

  async function boot() {
    session = await SPStore.getSession();
    if (!session) {
      document.getElementById("wizardPanel").innerHTML = '<h2>Sign In Required</h2><p class="muted">Please sign in at the Campaign Hub first.</p><a class="nav-btn primary" href="hub.html">Go to Campaign Hub</a>';
      return;
    }
    const existing = (await SPStore.listCharacters()).filter(function (c) { return c.owner_id === session.userId; });
    if (existing.length >= 6) {
      document.getElementById("wizardPanel").innerHTML = '<h2>All 6 Character Slots Used</h2><p class="muted">Remove an unused hero in the Hub before creating a new one.</p><a class="nav-btn primary" href="hub.html">← Back to My Characters</a>';
      return;
    }
    renderStep();
  }

  boot().catch(function (err) { showError(err.message); });
})();
