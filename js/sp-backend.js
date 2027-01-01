(function () {
  "use strict";

  const LOCAL_STORE_KEY = "silverPilgrimsUnifiedStoreV1";
  const LOCAL_SESSION_KEY = "silverPilgrimsLocalSessionV1";
  let client = null;
  let initPromise = null;
  let realtimeChannel = null;
  const listeners = new Set();

  function cfg() {
    return (window.SP_CONFIG && typeof window.SP_CONFIG === "object") ? window.SP_CONFIG : {};
  }

  function isCloudConfigured() {
    const c = cfg();
    return Boolean(c.supabaseUrl && c.supabaseAnonKey && /^https:\/\//i.test(c.supabaseUrl));
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      if (window.supabase && typeof window.supabase.createClient === "function") {
        resolve();
        return;
      }
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = resolve;
      script.onerror = function () { reject(new Error("Could not load Supabase client library.")); };
      document.head.appendChild(script);
    });
  }

  async function ensureInit() {
    if (!isCloudConfigured()) return { mode: "local" };
    if (client) return { mode: "cloud", client: client };
    if (!initPromise) {
      initPromise = loadScript("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js")
        .then(function () {
          const c = cfg();
          client = window.supabase.createClient(c.supabaseUrl.trim(), c.supabaseAnonKey.trim());
          client.auth.onAuthStateChange(function () { notify("auth", null); });
          return { mode: "cloud", client: client };
        });
    }
    return initPromise;
  }

  function notify(eventName, detail) {
    listeners.forEach(function (fn) {
      try { fn(eventName, detail); } catch (err) { console.warn("Store listener error:", err); }
    });
  }

  function defaultLocalDb() {
    return {
      characters: [],
      campaignState: {
        id: "main",
        campaign_name: "The Silver Pilgrims",
        fourth_age_year: 20,
        fellowshipPool: 0,
        active_encounter: null,
        journey_snapshot: null,
        updated_at: new Date().toISOString()
      },
      tableEvents: []
    };
  }

  function readLocalDb() {
    try {
      const raw = JSON.parse(localStorage.getItem(LOCAL_STORE_KEY) || "null");
      if (!raw || typeof raw !== "object") return defaultLocalDb();
      return Object.assign(defaultLocalDb(), raw);
    } catch (_) {
      return defaultLocalDb();
    }
  }

  function writeLocalDb(db) {
    localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(db));
    notify("change", db);
  }

  function readLocalSession() {
    try {
      const s = JSON.parse(localStorage.getItem(LOCAL_SESSION_KEY) || "null");
      return s && s.role ? Object.assign({ mode: "local" }, s) : null;
    } catch (_) {
      return null;
    }
  }

  function makeId(prefix) {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return (prefix || "id") + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function createStarterCharacter(overrides) {
    const base = {
      id: makeId("char"),
      name: "New Silver Pilgrim",
      culture: "Hobbits of the Shire",
      subculture: "Fallohide",
      calling: "Treasure Hunter",
      background: "Tookish Blood",
      level: 1,
      standard_of_living: "Common",
      theme: "ranger-dark",
      portrait_url: "",
      is_active_company: false,
      sheet: {
        speed: 25,
        proficiencyBonus: 2,
        ac: 14,
        maxHp: 9,
        currentHp: 9,
        tempHp: 0,
        inspiration: false,
        exhaustion: 0,
        shadow: 0,
        shadowScars: 0,
        shadowFlaws: [],
        shadowPath: "Dragon-sickness",
        coins: { g: 0, s: 15, c: 0 },
        abilities: { str: 12, dex: 16, con: 12, int: 14, wis: 14, cha: 16 },
        savingThrows: { str: false, dex: true, con: false, int: true, wis: false, cha: false },
        shadowAdvantages: ["int", "wis", "cha"],
        skills: {
          acrobatics: false, animalHandling: false, athletics: false, deception: true,
          explore: false, hunting: false, insight: true, intimidation: false,
          investigation: true, medicine: false, nature: false, oldLore: true,
          perception: true, performance: false, persuasion: false, riddle: true,
          sleightOfHand: true, stealth: true, travel: false
        },
        expertise: ["sleightOfHand", "stealth"],
        dutyBonuses: { guide: 2, scout: 2, lookout: 4, hunter: 2 },
        mount: { name: "", conMod: 0, daysMounted: 0 },
        inventory: [
          { id: "itm-1", name: "Bow", category: "Weapon", cost: "25 s", equipped: true, qty: 1, load: 2, damage: "1d6", ability: "dex", range: "80/320", properties: "Simple, Ammunition, Two-Handed" },
          { id: "itm-2", name: "Short Sword", category: "Weapon", cost: "10 s", equipped: true, qty: 1, load: 2, damage: "1d6", ability: "dex", range: "5 ft.", properties: "Martial, Finesse, Light" },
          { id: "itm-3", name: "Dagger", category: "Weapon", cost: "2 s", equipped: true, qty: 1, load: 1, damage: "1d4", ability: "dex", range: "20/60", properties: "Simple, Finesse, Light, Thrown" },
          { id: "itm-4", name: "Leather corslet", category: "Armor", cost: "45 s", equipped: true, qty: 1, load: 10, acBase: 12, maxDex: 3, properties: "Light Armour" },
          { id: "itm-5", name: "Travelling Gear & Rations", category: "Gear", equipped: false, qty: 7, load: 4 }
        ],
        notes: ""
      }
    };
    return Object.assign({}, base, overrides || {});
  }

  async function getSession() {
    const env = await ensureInit();
    if (env.mode === "local") return readLocalSession();
    const { data, error } = await env.client.auth.getSession();
    if (error) throw error;
    if (!data.session) return readLocalSession();
    localStorage.removeItem(LOCAL_SESSION_KEY);
    const user = data.session.user;
    const { data: profile, error: pErr } = await env.client
      .from("profiles")
      .select("id, display_name, role")
      .eq("id", user.id)
      .maybeSingle();
    if (pErr) throw pErr;
    return {
      mode: "cloud",
      userId: user.id,
      email: user.email,
      displayName: (profile && profile.display_name) || user.email,
      role: (profile && profile.role) || "player"
    };
  }

  async function signInWithGoogle() {
    const env = await ensureInit();
    if (env.mode === "local") {
      throw new Error("Google Sign-In requires Supabase to be configured in js/sp-config.js.");
    }
    localStorage.removeItem(LOCAL_SESSION_KEY);
    const { error } = await env.client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + window.location.pathname }
    });
    if (error) throw error;
  }

  async function signIn(email, password) {
    const env = await ensureInit();
    if (env.mode === "local") {
      throw new Error("Cloud Sign-In requires Supabase URL & key in js/sp-config.js. Use Local Preview Mode below to test right away.");
    }
    localStorage.removeItem(LOCAL_SESSION_KEY);
    const { error } = await env.client.auth.signInWithPassword({ email: email, password: password });
    if (error) throw error;
    const session = await getSession();
    notify("auth", session);
    return session;
  }

  async function signUp(email, password, displayName) {
    const env = await ensureInit();
    if (env.mode === "local") {
      throw new Error("Account registration requires Supabase URL & key in js/sp-config.js.");
    }
    const { data, error } = await env.client.auth.signUp({
      email: email,
      password: password,
      options: { data: { display_name: displayName || email.split("@")[0] } }
    });
    if (error) throw error;
    return data;
  }

  async function demoSignIn(role, displayName) {
    const safeRole = role === "lorekeeper" ? "lorekeeper" : "player";
    const session = {
      mode: "local",
      userId: safeRole === "lorekeeper" ? "local-lorekeeper" : "local-player-1",
      email: safeRole + "@local.preview",
      displayName: String(displayName || (safeRole === "lorekeeper" ? "Lorekeeper" : "Traveller")).slice(0, 60),
      role: safeRole
    };
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(session));
    notify("auth", session);
    return session;
  }

  async function signOut() {
    const env = await ensureInit();
    localStorage.removeItem(LOCAL_SESSION_KEY);
    if (env.mode === "cloud") {
      await env.client.auth.signOut();
    }
    if (realtimeChannel && env.client) {
      env.client.removeChannel(realtimeChannel);
      realtimeChannel = null;
    }
    notify("auth", null);
  }

  async function listCharacters() {
    const env = await ensureInit();
    const session = await getSession();
    if (!session) return [];
    if (session.mode === "local" || env.mode === "local") {
      const db = readLocalDb();
      if (session.role === "lorekeeper") return db.characters.slice();
      return db.characters.filter(function (c) {
        return c.owner_id === session.userId || c.is_active_company;
      });
    }
    const { data, error } = await env.client
      .from("characters")
      .select("*")
      .order("updated_at", { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async function saveCharacter(character) {
    const env = await ensureInit();
    const session = await getSession();
    if (!session) throw new Error("Sign in before saving a character.");
    const now = new Date().toISOString();
    const record = Object.assign({}, character, {
      owner_id: character.owner_id || session.userId,
      updated_at: now
    });
    if (session.mode === "local" || env.mode === "local") {
      const db = readLocalDb();
      if (!record.id) record.id = makeId("char");
      const idx = db.characters.findIndex(function (c) { return c.id === record.id; });
      if (idx >= 0) db.characters[idx] = record;
      else db.characters.unshift(record);
      writeLocalDb(db);
      return record;
    }
    const { data, error } = await env.client
      .from("characters")
      .upsert(record)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async function deleteCharacter(characterId) {
    const env = await ensureInit();
    const session = await getSession();
    if (env.mode === "local" || (session && session.mode === "local")) {
      const db = readLocalDb();
      db.characters = db.characters.filter(function (c) { return c.id !== characterId; });
      writeLocalDb(db);
      return true;
    }
    const { error } = await env.client.from("characters").delete().eq("id", characterId);
    if (error) throw error;
    return true;
  }

  async function getCampaignState() {
    const env = await ensureInit();
    const session = await getSession();
    if (env.mode === "local" || (session && session.mode === "local")) return readLocalDb().campaignState;
    const { data, error } = await env.client
      .from("campaign_state")
      .select("*")
      .eq("id", "main")
      .maybeSingle();
    if (error) throw error;
    return data || defaultLocalDb().campaignState;
  }

  async function saveCampaignState(patch) {
    const env = await ensureInit();
    const session = await getSession();
    if (!session || session.role !== "lorekeeper") {
      throw new Error("Only the Lorekeeper can update shared campaign state.");
    }
    const next = Object.assign({ id: "main" }, patch, { updated_at: new Date().toISOString() });
    if (session.mode === "local" || env.mode === "local") {
      const db = readLocalDb();
      db.campaignState = Object.assign({}, db.campaignState, next);
      writeLocalDb(db);
      return db.campaignState;
    }
    const { data, error } = await env.client.from("campaign_state").upsert(next).select().single();
    if (error) throw error;
    return data;
  }

  async function updateFellowshipPool(delta, reason) {
    const env = await ensureInit();
    const session = await getSession();
    if (!session) throw new Error("Sign in before using the Fellowship Pool.");
    const current = await getCampaignState();
    const next = Math.max(0, Number(current.fellowshipPool || 0) + Number(delta || 0));
    const patch = { id: "main", fellowshipPool: next, updated_at: new Date().toISOString() };
    if (env.mode === "local" || (session && session.mode === "local")) {
      const db = readLocalDb();
      db.campaignState = Object.assign({}, db.campaignState, patch);
      writeLocalDb(db);
      await postTableEvent("fellowship", { character: session.displayName, delta: Number(delta || 0), pool: next, reason: String(reason || "") });
      return db.campaignState;
    }
    const { data, error } = await env.client.from("campaign_state").upsert(patch).select().single();
    if (error) throw error;
    await postTableEvent("fellowship", { character: session.displayName, delta: Number(delta || 0), pool: next, reason: String(reason || "") });
    return data;
  }

  async function postTableEvent(eventType, payload) {
    const env = await ensureInit();
    const session = await getSession();
    if (!session) throw new Error("Sign in first.");
    const row = {
      user_id: session.userId,
      actor_name: session.displayName,
      event_type: String(eventType || "note"),
      payload: payload || {}
    };
    if (session.mode === "local" || env.mode === "local") {
      const db = readLocalDb();
      db.tableEvents.unshift(Object.assign({ id: makeId("evt"), created_at: new Date().toISOString() }, row));
      db.tableEvents = db.tableEvents.slice(0, 60);
      writeLocalDb(db);
      return db.tableEvents[0];
    }
    const { data, error } = await env.client.from("table_events").insert(row).select().single();
    if (error) throw error;
    return data;
  }

  async function subscribe(callback) {
    listeners.add(callback);
    const env = await ensureInit();
    if (env.mode === "cloud" && !realtimeChannel) {
      realtimeChannel = env.client
        .channel("silver-pilgrims-campaign")
        .on("postgres_changes", { event: "*", schema: "public", table: "characters" }, function (p) { notify("characters", p); })
        .on("postgres_changes", { event: "*", schema: "public", table: "campaign_state" }, function (p) { notify("campaign_state", p); })
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "table_events" }, function (p) { notify("table_events", p); })
        .subscribe();
    }
    return function unsubscribe() { listeners.delete(callback); };
  }

  window.SPStore = {
    isCloudConfigured: isCloudConfigured,
    getSession: getSession,
    signIn: signIn,
    signUp: signUp,
    signInWithGoogle: signInWithGoogle,
    demoSignIn: demoSignIn,
    signOut: signOut,
    createStarterCharacter: createStarterCharacter,
    listCharacters: listCharacters,
    saveCharacter: saveCharacter,
    deleteCharacter: deleteCharacter,
    getCampaignState: getCampaignState,
    saveCampaignState: saveCampaignState,
    updateFellowshipPool: updateFellowshipPool,
    postTableEvent: postTableEvent,
    subscribe: subscribe
  };
})();
