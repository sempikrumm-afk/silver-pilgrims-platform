// Major character changes that wait for the Loremaster's approval.
// A change is stored as "what is different", so play that happens while it
// waits (damage, shopping, resting) is not overwritten when it is approved.
(function () {
  "use strict";

  const TOP = ["name", "culture", "subculture", "background", "calling", "standard_of_living", "portrait_url", "level"];
  const VALUES = ["subclass", "fightingStyle", "hitDie", "speed", "craftSlots", "armorProfs", "weaponProfs",
    "toolLangs", "shadowPath", "shadowAdvantages", "bonds", "proficiencySources", "draftSnapshot",
    "hunterPrey", "defensiveTactic", "stoutResistanceSave", "weaponCraft"];
  const LABELS = { name: "Name", culture: "Culture", subculture: "Subculture", background: "Background",
    calling: "Calling", standard_of_living: "Standard of living", level: "Level", subclass: "Calling path",
    fightingStyle: "Fighting style", hitDie: "Hit Die", speed: "Speed", craftSlots: "Craft slots",
    armorProfs: "Armour proficiencies", weaponProfs: "Weapon proficiencies", toolLangs: "Tools and languages",
    hunterPrey: "Hunter’s Prey", defensiveTactic: "Defensive Tactics",
    stoutResistanceSave: "Stout Resistance saving throw", weaponCraft: "Weapon-Craft choice" };

  const copy = function (v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); };
  const same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
  const titleOf = function (f) { return f.title; };
  const idOf = function (c) { return c.id; };

  function listChange(before, after, key) {
    const a = (before || []).map(key), b = (after || []).map(key);
    return {
      add: copy((after || []).filter(function (x) { return !a.includes(key(x)); })),
      remove: a.filter(function (x) { return !b.includes(x); })
    };
  }

  function diff(before, after) {
    const p = { top: {}, values: {}, abilities: {}, skills: {}, saves: {}, items: [], maxHp: 0 };
    const bs = before.sheet, as = after.sheet;
    TOP.forEach(function (k) { if (!same(before[k] || "", after[k] || "")) p.top[k] = copy(after[k]); });
    VALUES.forEach(function (k) { if (as[k] !== undefined && !same(bs[k], as[k])) p.values[k] = copy(as[k]); });
    Object.keys(as.abilities || {}).forEach(function (k) {
      const d = Number(as.abilities[k]) - Number((bs.abilities || {})[k]);
      if (d) p.abilities[k] = d;
    });
    [["skills", "skills"], ["saves", "savingThrows"]].forEach(function (pair) {
      const b = bs[pair[1]] || {}, a = as[pair[1]] || {};
      Object.keys(Object.assign({}, b, a)).forEach(function (k) {
        if (Boolean(b[k]) !== Boolean(a[k])) p[pair[0]][k] = Boolean(a[k]);
      });
    });
    p.expertise = listChange(bs.expertise, as.expertise, function (x) { return x; });
    p.features = listChange(bs.features, as.features, titleOf);
    p.crafts = listChange(bs.crafts, as.crafts, idOf);
    p.maxHp = Number(as.maxHp || 0) - Number(bs.maxHp || 0);
    // Rewards change an item that is already carried.
    (as.inventory || []).forEach(function (item) {
      const old = (bs.inventory || []).find(function (x) { return x.id === item.id; });
      if (old && (old.reward !== item.reward || old.properties !== item.properties)) {
        p.items.push({ id: item.id, name: item.name, reward: item.reward, properties: item.properties, load: item.load });
      }
    });
    return p;
  }

  function isEmpty(p) {
    return !p.maxHp && !p.items.length &&
      ["top", "values", "abilities", "skills", "saves"].every(function (k) {
        return !Object.keys(p[k]).filter(function (x) { return x !== "draftSnapshot"; }).length;
      }) &&
      ["expertise", "features", "crafts"].every(function (k) { return !p[k].add.length && !p[k].remove.length; });
  }

  function apply(character, p) {
    const s = character.sheet;
    Object.assign(character, copy(p.top));
    Object.assign(s, copy(p.values));
    s.abilities = Object.assign({}, s.abilities);
    Object.keys(p.abilities).forEach(function (k) { s.abilities[k] = Number(s.abilities[k] || 10) + p.abilities[k]; });
    s.skills = Object.assign({}, s.skills, p.skills);
    s.savingThrows = Object.assign({}, s.savingThrows, p.saves);
    s.expertise = (s.expertise || []).filter(function (x) { return !p.expertise.remove.includes(x); });
    p.expertise.add.forEach(function (x) { if (!s.expertise.includes(x)) s.expertise.push(x); });
    [["features", titleOf], ["crafts", idOf]].forEach(function (pair) {
      const key = pair[0], id = pair[1];
      s[key] = (s[key] || []).filter(function (x) { return !p[key].remove.includes(id(x)); }).concat(copy(p[key].add));
    });
    if (p.maxHp) {
      s.maxHp = Math.max(1, Number(s.maxHp || 0) + p.maxHp);
      const hp = Number(s.currentHp || 0);
      if (hp > 0) s.currentHp = Math.max(1, Math.min(s.maxHp, hp + p.maxHp));
    }
    p.items.forEach(function (change) {
      const item = (s.inventory || []).find(function (x) { return x.id === change.id; });
      if (item) Object.assign(item, { reward: change.reward, properties: change.properties, load: change.load });
    });
    return character;
  }

  function summary(p) {
    const lines = [], signed = function (n) { return (n > 0 ? "+" : "") + n; };
    const show = function (k, v) { if (LABELS[k]) lines.push(LABELS[k] + ": " + (v === "" || v == null ? "none" : v)); };
    Object.keys(p.top).forEach(function (k) { if (k === "portrait_url") lines.push("New portrait"); else show(k, p.top[k]); });
    Object.keys(p.values).forEach(function (k) {
      if (k === "weaponCraft") {
        const choice = p.values[k] || {};
        lines.push("Weapon-Craft: " + (choice.weaponName || "none") + (choice.ability ? " (" + choice.ability.toUpperCase() + ")" : ""));
      } else show(k, p.values[k]);
    });
    Object.keys(p.abilities).forEach(function (k) { lines.push(k.toUpperCase() + " " + signed(p.abilities[k])); });
    if (p.maxHp) lines.push("Maximum HP " + signed(p.maxHp));
    [["skills", "Skill"], ["saves", "Saving throw"]].forEach(function (pair) {
      Object.keys(p[pair[0]]).forEach(function (k) { lines.push((p[pair[0]][k] ? "Gain " : "Lose ") + pair[1].toLowerCase() + ": " + k); });
    });
    p.expertise.add.forEach(function (k) { lines.push("Gain expertise: " + k); });
    p.expertise.remove.forEach(function (k) { lines.push("Lose expertise: " + k); });
    p.features.add.forEach(function (f) { lines.push("Gain " + f.title); });
    p.features.remove.forEach(function (t) { lines.push("Lose " + t); });
    p.crafts.add.forEach(function (c) { lines.push("Learn " + c.name); });
    p.crafts.remove.forEach(function (c) { lines.push("Forget " + c); });
    p.items.forEach(function (i) { lines.push("Reward on " + i.name); });
    return lines;
  }

  window.SPChanges = { diff: diff, apply: apply, isEmpty: isEmpty, summary: summary };
})();
