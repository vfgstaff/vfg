/* VFG franchise mode. Loaded by index.html after the main script; uses the helpers it shares in window.VFGX. */
(function(){
const {$, esc, key, VFG, ALLTIME, ptsOf, defPos, ovrOf, gEff, gTeamRatings, gPlayGame, gP, gPts, gLine, G_SHOW, CPU_NAMES, NFLC, badgeStyle, isQB, canon, knownName} = window.VFGX || {};
if (!window.VFGX) return;
{ const s = document.createElement("style"); s.textContent = "/* franchise mode */\n#p-franchise .frb{display:inline-grid;place-items:center;width:34px;height:28px;border-radius:6px;font:800 13px \"Barlow Condensed\";background:var(--ink);color:var(--bg);margin-inline-end:8px;vertical-align:middle;flex:none}\n#p-franchise .frb.big{width:52px;height:46px;font-size:19px;border-radius:10px;margin:0}\n.frgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr));gap:12px}\n.frpk{position:relative;display:grid;gap:6px;justify-items:start;text-align:left;padding:16px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:600 14px Barlow;cursor:pointer;transition:transform .15s,border-color .15s}\n.frpk:hover{transform:translateY(-2px);border-color:var(--ink)}\n.frpk b{font:800 20px \"Barlow Condensed\";letter-spacing:.02em}\n.frpk em{position:absolute;top:14px;right:16px;font:800 30px \"Barlow Condensed\";font-style:normal}\n.frtop{font-size:12px;color:var(--mute)} .frtop i{font-style:normal;font-weight:800;color:var(--ink)}\n.frhd{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:14px}\n.frhd>div{flex:1;min-width:160px;display:grid} .frhd b{font:800 26px/1.05 \"Barlow Condensed\"}\n.frtabs{display:flex;gap:6px;overflow-x:auto;margin-bottom:16px;padding-bottom:2px}\n.frtabs button{flex:none;min-height:38px;padding:0 14px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:700 14px Barlow;cursor:pointer}\n.frtabs button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}\n.frtabs.sm2 button{min-height:32px;padding:0 11px;font-size:13px}\n.frvs{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center;text-align:center;margin:8px 0 16px}\n.frvs>div{display:grid;justify-items:center;gap:4px} .frvs b{font:800 18px/1.1 \"Barlow Condensed\"} .frvs i{font:800 18px \"Barlow Condensed\";color:var(--mute);font-style:normal}\n.frbtns{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 8px} .frbtns .gbtn{flex:1;min-width:180px} .frbtns .gbtn:disabled{opacity:.4;cursor:default}\n.frsb{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;margin:6px 0 10px}\n.frsb>div{display:flex;align-items:center;gap:10px;opacity:.6} .frsb>div:last-child{justify-content:flex-end} .frsb>div.w{opacity:1}\n.frsb b{font:800 40px/1 \"Barlow Condensed\"} .frsb i{font:800 12px Barlow;letter-spacing:.12em;color:var(--mute);font-style:normal}\n.frlog{max-height:260px;overflow:auto;border-top:1px solid var(--line)}\n.frlog p{margin:0;padding:7px 0;border-bottom:1px solid var(--line);font-size:14px;color:var(--mute)} .frlog p.sc{color:var(--ink);font-weight:600}\n.frlog b{display:inline-block;min-width:52px;font-variant-numeric:tabular-nums;color:var(--ink)}\n.frbox{margin-top:10px} .frbox summary{cursor:pointer;font:700 14px Barlow}\n.frbox h4{margin:12px 0 4px;font:800 15px \"Barlow Condensed\";letter-spacing:.06em;text-transform:uppercase}\n.frbox p{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:8px;margin:0;padding:5px 0;border-bottom:1px solid var(--line);font-size:13px}\n.frbox i{font-style:normal;font-weight:800;color:var(--mute)} .frbox span{color:var(--mute);text-align:right}\n.frros{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px}\n.frpl{width:100%;display:grid;grid-template-columns:44px minmax(0,1fr) auto;grid-template-rows:auto auto;column-gap:10px;align-items:center;text-align:left;padding:9px 12px;margin-bottom:6px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:600 14px Barlow;cursor:pointer}\n.frpl i{grid-row:span 2;font-style:normal;font:800 13px \"Barlow Condensed\";color:var(--mute)}\n.frpl b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .frpl b small{color:var(--mute);font-weight:700}\n.frpl em{grid-row:1/span 2;grid-column:3;font:800 24px \"Barlow Condensed\";font-style:normal}\n.frpl .sm{grid-column:2} .frpl.sel{border-color:var(--ink);box-shadow:0 0 0 2px var(--ink) inset}\n.frpl .up{color:#2e9e5b;font-weight:800} .frpl .dn{color:#d2414b;font-weight:800}\n.frwk{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:12px}\n.frg{display:flex;align-items:center;gap:6px;margin:0;padding:6px 0;border-bottom:1px solid var(--line);font:700 14px Barlow;color:var(--mute)}\n.frg .frb{margin:0;width:30px;height:24px;font-size:12px} .frg span{flex:1} .frg span:last-of-type{text-align:right} .frg span.w{color:var(--ink)} .frg i{font-style:normal}\n.frg.my{color:var(--ink);background:linear-gradient(90deg,transparent,var(--line),transparent)}\n.frld{display:flex;align-items:center;gap:8px;margin:0;padding:6px 0;border-bottom:1px solid var(--line);font-size:14px}\n.frld>span{min-width:22px;color:var(--mute);font-weight:800} .frld b{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .frld em{font-style:normal;font-weight:800}\n.frld.my b{text-decoration:underline}\n#p-franchise tr.frme td{font-weight:800} #p-franchise tr.cut td{border-bottom:2px solid var(--ink)}\n.frbr{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:14px}\n.frbr small{display:block;font:800 11px Barlow;letter-spacing:.12em;color:var(--mute);margin-bottom:6px}\n.frbm{border:1px solid var(--line);border-radius:10px;padding:4px 10px;margin-bottom:8px}\n.frbm p{display:flex;align-items:center;gap:6px;margin:0;padding:4px 0;color:var(--mute);font-weight:700} .frbm p span{flex:1} .frbm p.w{color:var(--ink)}\n.frbm .frb{width:30px;height:24px;font-size:12px;margin:0}\n.frchamp{display:flex;align-items:center;gap:14px;margin:6px 0 12px} .frchamp small{font:800 11px Barlow;letter-spacing:.12em;color:var(--mute)} .frchamp b{display:block;font:800 30px/1 \"Barlow Condensed\"}\n.fraw{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}\n.fraw span{border:1px solid var(--line);border-radius:999px;padding:6px 12px;font-weight:700;font-size:14px} .fraw i{font-style:normal;color:var(--mute);margin-right:6px;font-weight:800} .fraw small{color:var(--mute)}\n.frawg{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:10px}\n.frawd{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto auto;column-gap:10px;align-items:center;padding:12px;border:1px solid var(--line);border-radius:12px}\n.frawd small{grid-column:1/-1;font:800 11px Barlow;letter-spacing:.12em;color:var(--mute)} .frawd .frb{grid-row:2/span 2;margin:0}\n.frawd b{font:800 18px/1.1 \"Barlow Condensed\";overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .frawd span{font-size:12px;color:var(--mute)}\n.frawd.my{border-color:var(--ink);box-shadow:0 0 0 1px var(--ink) inset}\n.frapg{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:14px} .frapl{display:block;font:800 11px Barlow;letter-spacing:.12em;color:var(--mute);margin:4px 0}\n.frapg .frld>span{min-width:30px} .frapg .frld .frb{margin:0;width:30px;height:24px;font-size:12px}\n.frwon{border-color:#d4af37;box-shadow:0 0 0 1px #d4af37 inset}\n.frset{display:grid;gap:12px} .frset .frld{gap:12px;flex-wrap:wrap} .frset .frld b{white-space:normal} .frset .frld b small{display:block;font-weight:500;color:var(--mute)}\n.frset .frtabs{margin:0}\n.frmode{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:10px;margin:0 0 18px}\n.frmode button{display:grid;gap:4px;text-align:left;padding:14px 16px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:500 13px Barlow;cursor:pointer}\n.frmode button b{font:800 20px \"Barlow Condensed\"} .frmode button span{color:var(--mute)}\n.frmode button.on{border-color:var(--ink);box-shadow:0 0 0 2px var(--ink) inset}\n.frclock{display:flex;align-items:center;gap:14px;margin:8px 0 10px} .frclock>div{display:grid} .frclock small{font:800 11px Barlow;letter-spacing:.12em;color:var(--mute)} .frclock b{font:800 26px/1.05 \"Barlow Condensed\"}\n"; document.head.appendChild(s); }
/* ===================== FRANCHISE MODE =====================
   Pick one of 8 real VFG franchises (the 8 biggest rosters), set your depth chart, make trades,
   play a 10-week season (everyone once, then 3 rematches), then a 4-team playoff and the VFG Bowl. Saved in this browser.
   Settings (per franchise): salary cap on/off, trade deadline on/off (trades close after week 7), trade difficulty.
   End of season: the full VFG awards (MVP, OPOY, DPOY, position awards, HCOTY) and the All-Pro teams, from the season's stats.
   Contracts: every player has a contract (years and pay, in millions) under a salary cap. When contracts run out
   the player hits free agency unless he's re-signed. A team's QB must have played 3+ games at QB in VFG (passing stats).
   Careers: players have ages, get better young and worse old, and retire. Retired players are reborn as 18-year-old rookies,
   and new rookies with random usernames join free agency every offseason. Awards, All-Pro picks and rings build each player's
   legacy; the best retire into the Hall of Fame. A franchise lasts 20 seasons, then you start a new one.
   Your depth chart is yours: it only changes when a starter leaves (retires, released, unsigned), and only that spot gets filled. */
const FR_CAPS = [90, 120, 150], FR_MAX = 12, FR_MIN = 8, FR_KEY = "vfgFranchise", FR_WEEKS = 10, FR_DEADLINE = 7, FR_END = 20, FR_HOF = 32, FR_SLOTS = [["QB","QB"],["WR","WR1"],["WR","WR2"],["TE","TE"],["OL","OL"],["DB","DB"],["DB","DB2"],["DE","DE"]];
let FR_NEWMODE = "auto", FR_DPOS = "all", FR_NEWSET = null, FR_FAF = "all", FR_MSG = "", FR = null, FR_TAB = "play", FR_SEL = null, FR_TR = {mine:null, theirs:null, team:null, msg:""}, FR_LIVE = null;
function frSave(){ try { localStorage.setItem(FR_KEY, JSON.stringify(FR)); } catch(e) {} }
function frLoad(){ try { const s = JSON.parse(localStorage.getItem(FR_KEY)||"null"); if (s && (s.v===1||s.v===2)) FR = s; } catch(e) {}
  if (FR && FR.v===1) frMigrate();
  if (FR) frSettings();
  /* saved franchises pick up rating changes from the site (plus each player's offseason gains or losses) */
  if (FR) FR.ret = FR.ret || [];
  if (FR) FR.teams.forEach(t=>{ t.players.forEach(p=>{ if (!p.age) frContract(p); if (/^FA /.test(p.n) || p.own) return; const b = frRate(p.n); p.r = Math.max(55, Math.min(99, b.r + (p.prog||0))); p.all = b.all; }); if (t.abbr!==FR.my) frAuto(t); else { const q = t.players.find(x=>x.id===t.depth.QB); t.noQB = !(q && frQBok(q)); } }); }
/* saves from before contracts: give everyone a contract and build the free agent pool */
function frMigrate(){ FR.teams.forEach(t=>t.players.forEach(p=>frContract(p))); FR.fa = frBuildFA(FR.teams); FR.dead = {}; FR.v = 2; }
function frHash(s){ let h = 7; for (const c of String(s)) h = (h*31 + c.charCodeAt(0)) >>> 0; return h; }
let FR_VFG = null;
function frRate(name, user){
  if (!FR_VFG) { FR_VFG = new Map(); const PM = {QBs:"QB",WRs:"WR",TEs:"TE",OLs:"OL",DEFs:"DB"};
    for (const [pos,list] of Object.entries(typeof ALLTIME!=="undefined"?ALLTIME:{})) { const sp = PM[pos]; if (!sp) continue; const mx = Math.max(1,...list.map(r=>ptsOf(pos,r)));
      for (const r of list) { const k = key(r[0]), v = Math.round(62+37*Math.pow(Math.max(0,ptsOf(pos,r))/mx,.6)), cur = FR_VFG.get(k);
        if (!cur || v>cur.r) { let p = sp; if (pos==="DEFs") { try { p = defPos(r); } catch(e) { p = "DB"; } } FR_VFG.set(k,{r:v,pos:p}); } } } }
  const st = FR_VFG.get(key(name)) || (user && FR_VFG.get(key(user))), o = ovrOf(name) || (user && ovrOf(user));
  const r = o || (st ? st.r : 64 + frHash(name)%13);
  const fp = {"47STARS":["TE","DE"]}[String(name).toUpperCase()];   /* positions the owner set */
  let all = fp || (st ? [st.pos] : ["ATH"]); if (isQB && (isQB(name) || (user && isQB(user)))) all = ["QB", ...all.filter(x=>x!=="QB"&&x!=="ATH")];
  return { r, all };
}
const frNm = p => (knownName ? knownName(p.n, p.disp, p.dc) : p.n);
function frEff(p, sp){ return (p.all||[]).includes("ATH") ? Math.round(p.r*.95) : gEff(p, sp); }
/* ---------- QB rule: the QB must have played 3+ games at QB in VFG (career passing stats, this season included) ---------- */
let FR_QBG = null, FR_QBSIG = "";
function frQBGames(p){
  const l = (ALLTIME && ALLTIME.QBs) || [], sig = l.length + ":" + l.reduce((s,r)=>s+(+r[2]||0),0);
  if (!FR_QBG || sig!==FR_QBSIG) { FR_QBSIG = sig; FR_QBG = {}; for (const r of l) { const k = key(r[0]); FR_QBG[k] = (FR_QBG[k]||0) + (+r[2]||0); } }
  let g = 0; for (const n of [p.n, canon && canon(p.n), knownName && knownName(p.n, p.disp, p.dc), p.disp, p.dc]) if (n) g = Math.max(g, FR_QBG[key(n)]||0);
  return g + (p.cq||0); }
const frQBok = p => !!p && (!!p.qb || frQBGames(p) >= 3);
/* ---------- contracts: pay (millions a season) comes from OVR; 1-3 years ---------- */
const frSal = r => Math.max(1, Math.round((r-58)/3));
const frAge0 = p => 18 + frHash(p.n+"age")%12;
function frContract(p, yrs){ if (!p.age) p.age = frAge0(p); p.sal = frSal(p.r); p.yrs = yrs || p.yrs || 1 + frHash(p.n)%3; return p; }
function frPay(t){ return t.players.reduce((s,p)=>s+(+p.sal||0),0) + ((FR&&FR.dead&&FR.dead[t.abbr])||0); }
/* ---------- settings ---------- */
const FR_DIFF = {easy:"Easy", normal:"Normal", hard:"Hard"};
/* cap size: $120M by default (a drafted 12-man roster of good players costs about $100M); $90M or $150M in Settings */
function frSettings(){ FR.set = Object.assign({cap:true, deadline:true, diff:"normal", capSize:120}, FR.set||{}); if (!FR_DIFF[FR.set.diff]) FR.set.diff = "normal"; if (!FR_CAPS.includes(+FR.set.capSize)) FR.set.capSize = 120; return FR.set; }
const frCap = () => +((FR && FR.set && FR.set.capSize) || 120);
const frCapOn = () => !FR || !FR.set || FR.set.cap !== false;
function frRoom(t){ return frCapOn() ? frCap() - frPay(t) : 999; }
const frCapTxt = t => frCapOn() ? `cap $${frPay(t)}/$${frCap()}M` : "no salary cap";
const frRoomTxt = t => frCapOn() ? `$${frRoom(t)}M` : "unlimited (no cap)";
/* trades: always open in the regular season up to the deadline (after week 7); with the deadline off, open all year */
function frTradeOpen(){ if (FR.phase==="draft") return false; if (FR.set && FR.set.deadline === false) return true; return FR.phase==="reg" && FR.week < FR_DEADLINE; }
function frKeys(p){ return [p.n, canon && canon(p.n), knownName && knownName(p.n, p.disp, p.dc)].filter(Boolean).map(key); }
/* free agents: real VFG free agents, players on VFG teams outside this league, and every VFG QB with 3+ games */
function frBuildFA(teams){
  const taken = new Set(); teams.forEach(t=>t.players.forEach(p=>frKeys(p).forEach(k=>taken.add(k))));
  const inL = new Set(teams.map(t=>t.name)), out = []; let uid = 0;
  const add = (n, disp, dc, fromTeam) => { const p = {id:"f"+(uid++)+"_"+frHash(n), n, disp:disp||"", dc:dc||"", role:"", prev:fromTeam||""};
    if (frKeys(p).some(k=>taken.has(k))) return; frKeys(p).forEach(k=>taken.add(k)); Object.assign(p, frRate(n)); frContract(p); out.push(p); };
  (VFG.teams||[]).filter(t=>!inL.has(t.name)).forEach(t=>(t.players||[]).forEach(p=>add(p.name, p.display, p.discord, t.name)));
  ((ALLTIME&&ALLTIME.QBs)||[]).filter(r=>(+r[2]||0)>=3).forEach(r=>add(r[0]));
  (VFG.free_agents||[]).forEach(p=>{ if (ovrOf(p.name)!=null) add(p.name, p.display, p.discord); });
  return out.sort((a,b)=>b.r-a.r).slice(0, 160); }
/* computer teams: sign a real QB if they don't have one, then fill the roster to 9 with the best they can afford */
function frCPUFill(t){
  const fa = FR.fa, pick = ok => { const i = fa.map((p,j)=>[p,j]).filter(([p])=>ok(p)).sort((a,b)=>b[0].r-a[0].r)[0]; if (!i) return false; fa.splice(i[1],1); t.players.push(i[0]); return true; };
  if (!t.players.some(frQBok)) pick(p=>frQBok(p) && (p.sal<=frRoom(t) || p.sal<=6));
  /* one real QB is enough: leave the other QBs in free agency for teams that need one */
  const hasQB = () => t.players.some(frQBok);
  while (t.players.length < 10 && pick(p=>p.sal<=frRoom(t) && !(frQBok(p) && hasQB()))) {}
  while (t.players.length < FR_MIN && pick(()=>true)) {}
  frAuto(t); }
function frTeamAb(t){ return t.abbr || t.name.split(" ").pop().slice(0,3).toUpperCase(); }
function frTeamsSrc(mine){
  /* the 8 franchise-mode teams are fixed; if one folds, the next biggest roster fills its spot */
  const FIX = ["Jacksonville Jaguars","Las Vegas Raiders","Carolina Panthers","Los Angeles Rams","Philadelphia Eagles","San Francisco 49ers","Tampa Bay Buccaneers","Houston Texans"];
  const all = [...(VFG.teams||[])].filter(t=>(t.players||[]).length), pick = FIX.map(n=>all.find(t=>t.name===n)).filter(Boolean);
  all.sort((a,b)=>(b.players.length-a.players.length)||((+b.w||0)-(+a.w||0))).forEach(t=>{ if (pick.length<8 && !pick.includes(t)) pick.push(t); });
  /* any VFG team can be yours: it joins the league in place of the last fixed team */
  const me = mine && all.find(t=>frTeamAb(t)===mine); if (me && !pick.includes(me)) { pick.pop(); pick.unshift(me); }
  return pick;
}
function frAuto(t){
  const left = new Set(t.players.map(p=>p.id)), open = new Set(FR_SLOTS.map(s=>s[1])), d = {};
  while (open.size && left.size) { let best = null;
    const anyQB = t.players.some(p=>left.has(p.id) && frQBok(p));
    for (const [sp,id] of FR_SLOTS) if (open.has(id)) for (const p of t.players) if (left.has(p.id)) { if (sp==="QB" && anyQB && !frQBok(p)) continue; const e = frEff(p,sp) + (sp==="QB"?.5:0) + (sp==="QB"&&frQBok(p)?40:0); if (!best || e>best.e) best = {e,id,p}; }
    d[best.id] = best.p.id; open.delete(best.id); left.delete(best.p.id); }
  t.depth = d;
  const q = t.players.find(p=>p.id===d.QB); t.noQB = !(q && frQBok(q));
}
/* keep the depth chart: only empty spots (or a spot whose player left) get filled with the best player not already starting */
function frFill(t){
  const ids = new Set(t.players.map(p=>p.id)), d = {...(t.depth||{})}, used = new Set();
  for (const k in d) { if (!ids.has(d[k]) || used.has(d[k])) delete d[k]; else used.add(d[k]); }
  /* the QB spot always goes to a real QB if you have one; if he was starting somewhere else, the two swap */
  const P = id => t.players.find(p=>p.id===id), qbs = t.players.filter(frQBok).sort((a,b)=>frEff(b,"QB")-frEff(a,"QB"));
  if (qbs.length && !frQBok(P(d.QB))) { const q = qbs.find(p=>!used.has(p.id)) || qbs[0], from = Object.keys(d).find(k=>d[k]===q.id), old = d.QB;
    if (from) { if (old) d[from] = old; else delete d[from]; } else if (old) used.delete(old);
    d.QB = q.id; used.add(q.id); }
  for (const [sp,id] of FR_SLOTS) if (!d[id]) { let best = null; const anyQB = t.players.some(p=>!used.has(p.id) && frQBok(p));
    for (const p of t.players) if (!used.has(p.id)) { if (sp==="QB" && anyQB && !frQBok(p)) continue; const e = frEff(p,sp) + (sp==="QB"&&frQBok(p)?40:0); if (!best || e>best.e) best = {e,p}; }
    if (best) { d[id] = best.p.id; used.add(best.p.id); } }
  t.depth = d; const q = t.players.find(p=>p.id===d.QB); t.noQB = !(q && frQBok(q));
}
function frRoster(t){ const o = {}; for (const [sp,id] of FR_SLOTS) { const p = t.players.find(x=>x.id===t.depth[id]); if (p) o[id] = {n:frNm(p), eff:frEff(p,sp), all:p.all, pid:p.id}; } return o; }
function frSide(t){ const roster = frRoster(t); return {roster, ...gTeamRatings(roster)}; }
/* team rating = the average OVR of everyone on the real roster */
function frOvr(t){ const l = t.players || []; return l.length ? Math.round(l.reduce((s,p)=>s+(+p.r||0),0)/l.length) : 0; }
function frRR(n){ const ids = [...Array(n).keys()], wk = [];
  for (let r=0; r<n-1; r++) { const g = []; for (let i=0;i<n/2;i++) { const a = ids[i], b = ids[n-1-i]; g.push((r+i)%2 ? [a,b] : [b,a]); } wk.push(g); ids.splice(1,0,ids.pop()); }
  return wk; }
function frNew(abbr){
  const src = frTeamsSrc(abbr); let uid = 0;
  const teams = src.map(t=>{ const ab = t.abbr || t.name.split(" ").pop().slice(0,3).toUpperCase();
    const players = t.players.map(p=>frContract({id:"p"+(uid++), n:p.name, disp:p.display||"", dc:p.discord||"", ...frRate(p.name, p.user), role:p.role||""}));
    while (players.length < 8) { const n = "FA " + (CPU_NAMES[uid%CPU_NAMES.length]); players.push(frContract({id:"p"+(uid++), n, r:60, all:["ATH"], role:""}, 1)); }
    const T = {abbr:ab, name:t.name, color:t.color||NFLC[ab]||"#555", players}; frAuto(T); return T; });
  const keep = FR_NEWSET; FR_NEWSET = null;
  FR = {v:2, season:1, my:abbr, teams, hist:[], trades:0, dead:{}, set:keep||undefined}; frSettings(); FR.fa = frBuildFA(teams);
  if (FR_NEWMODE==="draft") { frDraftStart(); return; }
  teams.forEach(t=>{ if (t.abbr!==abbr) frCPUFill(t); else frAuto(t); }); frSeason(); frSave();
}
/* ---------- FANTASY DRAFT ----------
   Every player on the 8 league rosters plus the free agent pool goes into one pool. 8 teams, 12 rounds, snake order
   (the order flips every round), so every roster ends at the 12-man cap. You pick on your turn; the computer teams fill
   their starting eight first (a real QB with 3+ VFG games early), then take the best player left. */
const FR_ROUNDS = FR_MAX;
/* draft position: QB only for a real QB (3+ VFG games at QB); anyone else listed at QB counts at his next spot */
const frDPos = p => frQBok(p) ? "QB" : ((p.all||[]).find(x=>x!=="QB") || "ATH");
function frDraftStart(){
  const pool = [];
  FR.teams.forEach(t=>{ t.players.forEach(p=>{ if (!/^FA /.test(p.n)) pool.push(p); }); t.players = []; t.depth = {}; t.noQB = true; });
  (FR.fa||[]).forEach(p=>pool.push(p)); FR.fa = [];
  pool.forEach(p=>{ delete p.prev; }); pool.sort((a,b)=>b.r-a.r);
  const order = FR.teams.map((t,i)=>i).sort(()=>Math.random()-.5);
  FR.draft = {order, pick:0, total:order.length*FR_ROUNDS, pool, picks:[]};
  FR.phase = "draft"; FR.week = 0; FR.sched = []; FR.stats = {}; FR.last = null; FR.po = null; FR.awards = null;
  FR.teams.forEach(t=>{ t.w=0; t.l=0; t.pf=0; t.pa=0; });
  frDraftRun(); frSave();
}
/* who picks at overall pick n (0-based): snake order */
function frOnClock(n){ const D = FR.draft, k = D.order.length, r = Math.floor(n/k), i = n%k; return D.order[r%2 ? k-1-i : i]; }
/* what a team still needs: a starting spot is filled when someone on the roster plays it near his full rating
   (anyone can play anywhere in 8v8, just worse out of position). QB needs a real QB. */
const FR_FIT = .9;   /* WR at TE (92%) counts; a DB at DE (80%) does not */
function frNeeds(t){
  const need = {QB:0, WR:0, TE:0, OL:0, DB:0, DE:0}, used = new Set();
  if (!t.players.some(frQBok)) need.QB = 1; else used.add(t.players.filter(frQBok).sort((a,b)=>b.r-a.r)[0].id);
  for (const [sp] of FR_SLOTS) { if (sp==="QB") continue;
    const c = t.players.filter(p=>!used.has(p.id) && frEff(p,sp) >= p.r*FR_FIT).sort((a,b)=>frEff(b,sp)-frEff(a,sp))[0];
    if (c) used.add(c.id); else need[sp]++; }
  return need;
}
/* a player's rating at a spot; QB only counts for real QBs */
const frAt = (p, sp) => sp==="QB" ? (frQBok(p) ? frEff(p,"QB") : 0) : frEff(p, sp);
function frCPUPick(ti){
  const D = FR.draft, t = FR.teams[ti], need = frNeeds(t), left = FR_ROUNDS - t.players.length, starters = Object.values(need).reduce((s,v)=>s+v,0);
  let best = null;
  for (const p of D.pool) { const ps = frDPos(p); let v = p.r + Math.random()*3;
    /* filling a need: value him at the needed spot he plays best */
    let fit = null; for (const sp in need) if (need[sp] && sp!=="QB") { const e = frAt(p,sp); if (e >= p.r*FR_FIT && (!fit || e > fit.e)) fit = {sp, e}; }
    /* QBs: one real QB each, early. Don't hoard a second one while another team still has none */
    const qbLeft = D.pool.filter(x=>frDPos(x)==="QB").length, qbNeed = FR.teams.filter(x=>x!==t && !x.players.some(frQBok)).length;
    if (ps==="QB") v += need.QB ? (D.pick < D.order.length*2 ? 10 : 25) : (qbLeft <= qbNeed ? -200 : -40);
    else if (fit) v = fit.e + 6 + Math.random()*3;
    else if (starters >= left) v -= 30;                                 /* last picks must fill the starting eight */
    else if (ps==="ATH") v -= 2;
    if (need.QB && left <= 2 && ps!=="QB") v -= 100;                    /* never finish without a real QB */
    if (!best || v > best.v) best = {p, v}; }
  return best && best.p;
}
function frDraftTake(p){
  const D = FR.draft, ti = frOnClock(D.pick), t = FR.teams[ti], i = D.pool.indexOf(p); if (i<0) return false;
  D.pool.splice(i,1); frContract(p, 1 + frHash(p.n+"draft")%3); t.players.push(p); frAuto(t);
  D.picks.push({n:D.pick+1, r:Math.floor(D.pick/D.order.length)+1, t:t.abbr, pid:p.id, name:frNm(p), pos:frDPos(p), ovr:p.r});
  D.pick++; if (D.pick >= D.total) frDraftEnd(); return true;
}
/* computer teams pick until it's your turn (or the draft ends). auto = also pick for you */
function frDraftRun(auto){
  const me = frMyI();
  while (FR.phase==="draft" && FR.draft.pick < FR.draft.total) { const ti = frOnClock(FR.draft.pick);
    if (ti===me && !auto) break; const p = frCPUPick(ti); if (!p || !frDraftTake(p)) break; }
}
function frDraftEnd(){
  const D = FR.draft; FR.fa = D.pool.sort((a,b)=>b.r-a.r).slice(0, 160);
  FR.teams.forEach(t=>frAuto(t)); FR.draftLog = D.picks; FR.draft = null; frSeason();
  const M = FR.teams[frMyI()], mine = (FR.draftLog||[]).filter(x=>x.t===M.abbr);
  FR_MSG = `Draft done. You took ${mine.length} players; your best pick was ${mine.slice().sort((a,b)=>b.ovr-a.ovr)[0].name} (${mine.slice().sort((a,b)=>b.ovr-a.ovr)[0].ovr}).`;
}
function frDraftTab(){
  const D = FR.draft, me = frMyI(), M = FR.teams[me], ti = frOnClock(D.pick), mine = ti===me, k = D.order.length;
  const rd = Math.floor(D.pick/k)+1, inRd = D.pick%k+1, next = (()=>{ for (let n=D.pick; n<D.total; n++) if (frOnClock(n)===me) return n; return -1; })();
  const need = frNeeds(M), POS = ["all","QB","WR","TE","OL","DB","DE","ATH"];
  /* All: by overall. A position: everyone, ranked by how well he plays that spot (QB: real QBs only). ATH: no VFG position yet. */
  const spot = !["all","ATH"].includes(FR_DPOS) ? FR_DPOS : null;
  const list = (spot ? D.pool.filter(p=>frAt(p,spot)>0).sort((a,b)=>frAt(b,spot)-frAt(a,spot)) : D.pool.filter(p=>FR_DPOS==="all" || frDPos(p)==="ATH")).slice(0, 50);
  const recent = D.picks.slice(-10).reverse();
  return `<div class="box frnext"><p class="kk">FANTASY DRAFT · ROUND ${rd} OF ${FR_ROUNDS} · PICK ${inRd} OF ${k} · ${D.pick+1} OVERALL</p>
    <div class="frclock">${frBadge(FR.teams[ti],true)}<div><small>${mine?"YOU'RE ON THE CLOCK":"ON THE CLOCK"}</small><b>${esc(FR.teams[ti].name)}</b><span class="sm">${mine?`Still need: ${Object.entries(need).filter(([,v])=>v).map(([p,v])=>v>1?`${v} ${p}`:p).join(", ")||"nothing, take the best player left"}${need.QB?" · you need a QB with 3+ VFG games":""}`:`Your next pick: #${next+1}`}</span></div></div>
    <div class="frbtns"><button class="gbtn2" type="button" data-fr="dauto1" ${mine?"":"disabled"}>Auto-pick for me</button><button class="gbtn2" type="button" data-fr="dautoall">Auto-draft the rest</button></div></div>
   <div class="frros" style="margin-top:14px"><div><p class="kk">BEST AVAILABLE${spot?` AT ${esc(spot)}`:""} · ${D.pool.length} LEFT</p>
     <div class="frtabs sm2" style="margin:6px 0 10px">${POS.map(x=>`<button type="button" class="${FR_DPOS===x?"on":""}" data-fr="dpos" data-k="${x}">${x==="all"?"All":x}</button>`).join("")}</div>
     ${list.map(p=>{ const ps = frDPos(p), at = spot ? frAt(p,spot) : p.r, off = spot && spot!==ps;
       return `<p class="frld"><span style="min-width:34px">${esc(ps)}</span><b>${esc(frNm(p))}${frQBok(p)?` <small>· ${frQBGames(p)?frQBGames(p)+" QB games":"rookie QB"}</small>`:""}${(spot?need[spot]:need[ps])?` <small class="up">need</small>`:""}${off?` <small>· ${p.r} at ${esc(ps)}</small>`:""}</b><em>${at}</em><button class="gbtn2" type="button" data-fr="dpick" data-k="${p.id}" style="min-height:30px" ${mine?"":"disabled"}>Draft</button></p>`; }).join("")||`<p class="sm">Nobody left at that spot.</p>`}</div>
    <div><p class="kk">YOUR TEAM · ${M.players.length}/${FR_ROUNDS}</p>${M.players.length?M.players.map(p=>`<p class="frld"><span style="min-width:34px">${esc(frDPos(p))}</span><b>${esc(frNm(p))}</b><em>${p.r}</em></p>`).join(""):`<p class="sm">No picks yet.</p>`}
     <p class="kk" style="margin-top:16px">LATEST PICKS</p>${recent.length?recent.map(x=>`<p class="frld${x.t===FR.my?" my":""}"><span>${x.n}</span>${frBadge(FR.teams.find(t=>t.abbr===x.t))}<b>${esc(x.name)} <small>${esc(x.pos)}</small></b><em>${x.ovr}</em></p>`).join(""):`<p class="sm">The draft is about to start.</p>`}</div></div>
   ${frDraftBoard(D.picks)}
   <p class="sm" style="margin-top:10px">${k} teams, ${FR_ROUNDS} rounds, snake order: the order flips every round, so the last pick of a round also gets the first pick of the next. Every team ends with ${FR_ROUNDS} players (the roster cap). The pool is every player on the league's rosters plus the free agents. Anyone can play any spot: picking a position shows everyone ranked by their rating there (players lose some rating out of position). You need a QB with 3+ VFG games at QB to play.</p>`;
}
function frDraftBoard(picks){
  if (!picks || !picks.length) return "";
  const k = FR.teams.length, rounds = Math.ceil(picks.length/k);
  return `<details class="frbox box" style="margin-top:14px"><summary>Full draft board (${picks.length} picks)</summary>${[...Array(rounds)].map((_,r)=>`<h4>Round ${r+1}</h4>${picks.slice(r*k, r*k+k).map(x=>`<p><i>${x.n}</i><b>${esc(x.t)} · ${esc(x.name)}</b><span>${esc(x.pos)} · ${x.ovr}</span></p>`).join("")}`).join("")}</details>`;
}
/* end of the offseason: your unsigned players hit free agency, computer teams sign theirs, the new season starts */
function frStartSeason(){
  const me = FR.teams[frMyI()]; me.players = me.players.filter(p=>{ if (p.yrs>0) return true; FR.fa.push(p); return false; });
  FR.fa.sort((a,b)=>b.r-a.r); FR.teams.forEach(t=>{ if (t.abbr!==FR.my) frCPUFill(t); });
  /* short of a starting eight (retirements, unsigned players): the best free agents you can afford fill in, a QB first if you have none */
  const added = []; const take = ok => { const i = FR.fa.findIndex(p=>ok(p) && (p.sal<=frRoom(me) || !frCapOn())), j = i>=0 ? i : FR.fa.findIndex(ok); if (j<0) return false; const p = FR.fa.splice(j,1)[0]; me.players.push(p); added.push(frNm(p)); return true; };
  if (!me.players.some(frQBok)) take(frQBok);
  while (me.players.length < FR_MIN && take(()=>true)) {}
  frFill(me); frSeason(); if (added.length) FR_MSG = `You were short on players, so ${added.join(", ")} signed to fill your roster.`; frSave(); }
function frSign(id){
  const me = FR.teams[frMyI()], i = FR.fa.findIndex(p=>p.id===id), p = FR.fa[i]; if (!p) return;
  if (me.players.length >= FR_MAX) { FR_MSG = `Your roster is full (${FR_MAX}). Release someone first.`; return; }
  if (frCapOn() && p.sal > frRoom(me)) { FR_MSG = `Not enough cap room: ${knownName(p.n,p.disp,p.dc)} wants $${p.sal}M, you have $${frRoom(me)}M.`; return; }
  FR.fa.splice(i,1); me.players.push(p); frFill(me); FR_MSG = `Signed ${knownName(p.n,p.disp,p.dc)}: ${p.yrs} year${p.yrs>1?"s":""}, $${p.sal}M a season.`; frSave(); }
function frRelease(id){
  const me = FR.teams[frMyI()], p = me.players.find(x=>x.id===id); if (!p) return;
  if (me.players.length <= FR_MIN) { FR_MSG = `You need at least ${FR_MIN} players.`; return; }
  me.players = me.players.filter(x=>x!==p); if (frCapOn()) FR.dead[me.abbr] = (FR.dead[me.abbr]||0) + (p.sal||0); const was = p.sal; frContract(p, 1); FR.fa.push(p); FR.fa.sort((a,b)=>b.r-a.r);
  frFill(me); FR_MSG = frCapOn() ? `Released ${knownName(p.n,p.disp,p.dc)}. His $${was}M still counts against your cap this season.` : `Released ${knownName(p.n,p.disp,p.dc)}.`; frSave(); }
function frResign(id, yes){
  const me = FR.teams[frMyI()], p = me.players.find(x=>x.id===id); if (!p) return;
  if (yes) { const ask = frSal(p.r); if (frCapOn() && ask - (p.sal||0) > frRoom(me)) { FR_MSG = `Not enough cap room to re-sign ${knownName(p.n,p.disp,p.dc)} ($${ask}M).`; return; } p.sal = ask; p.yrs = 1 + frHash(p.n+FR.season)%3; FR_MSG = `Re-signed ${knownName(p.n,p.disp,p.dc)}: ${p.yrs} year${p.yrs>1?"s":""}, $${p.sal}M.`; }
  FR.offer = (FR.offer||[]).filter(x=>x!==id); if (!yes) p.letGo = true; frSave(); }
function frSeason(){
  FR.teams.forEach(t=>{ t.w=0; t.l=0; t.pf=0; t.pa=0; });
  /* 10 weeks: everyone plays everyone once (7 weeks with 8 teams), then rematches of the first weeks with home and away swapped */
  const rr = frRR(FR.teams.length), wk = [...rr]; for (let i=0; wk.length<FR_WEEKS && i<rr.length; i++) wk.push(rr[i].map(([h,a])=>[a,h]));
  FR.sched = wk.map(g=>g.map(([h,a])=>({h,a,r:null})));
  FR.week = 0; FR.phase = "reg"; FR.po = null; FR.stats = {}; FR.last = null; FR.awards = null; FR.trades = 0; FR.news = [];
  FR.teams.forEach(t=>t.players.forEach(p=>{ p.sus = 0; })); (FR.fa||[]).forEach(p=>{ p.sus = 0; });
}
const frT = i => FR.teams[i], frMyI = () => FR.teams.findIndex(t=>t.abbr===FR.my);
/* ---------- random suspensions (on by default, Settings). Each regular-season week a team might lose a player for 1-3 games.
   Bail is free, you just have to do something stupid. Computer teams sometimes post bail; otherwise the backup starts. ---------- */
const FR_SUS_WHY = ["got caught stealing Gatorade from the sideline cooler", "got into a fist fight with the team mascot", "tried to pay the ref in Robux", "showed up to the game in Crocs (not even sport mode)", "got caught exploiting (swears he's on console)", "tweeted the whole playbook", "fell asleep in the huddle", "stole the commish's lunch out of the fridge", "hit the griddy on the ref's forehead", "got jumped in a Waffle House parking lot", "ate the playbook. like actually ate it", "called the ref \"bro\" eleven times", "brought his little brother to play QB", "got caught in another league's Discord", "showed up three days late with no explanation", "lag switched (allegedly)", "did the worm on the 50 yard line mid-play", "started beef with a goose that wandered onto the field", "spiked the ball directly into the commish", "stole a golf cart and did donuts on the field", "trash talked a 9 year old and lost", "wore the other team's jersey to practice", "dropped his phone in the toilet and missed practice", "sold the team's Gatorade on Facebook Marketplace", "said \"ratio\" to the league owner", "DM'd the ref a Shrek meme at 3am", "got arrested at Chuck E. Cheese", "started a food fight at the team dinner", "changed his Discord name to \"the real commish\"", "would not stop saying skibidi in the huddle", "tried to trade himself to a better team", "bit the ref's whistle in half", "left at halftime to get Taco Bell", "is banned from every Walmart in the state", "got caught by his mom gaming past bedtime", "ran onto the field pushing a shopping cart", "argued with Siri during a timeout", "unplugged the other team's router", "told the refs his OVR is 99", "stole the game ball and wouldn't give it back", "fumbled on purpose to win a bet", "brought a Roomba onto the field as a blocker", "got caught doing his taxes during the game", "flexed on the ref with a fake Rolex", "faked an injury to go to his cousin's quinceañera"];
const FR_BAIL = ["slap your mom (she knows what she did)", "eat a whole stick of butter on a livestream", "call your ex and sing happy birthday (it's not her birthday)", "walk into Walmart and yell \"WHO ORDERED THE DUCK\"", "hit the griddy in the middle of a job interview", "change your Discord pfp to a Minion for a week", "lick a shopping cart handle", "tell your dad you're dropping out to go pro in Fortnite", "moonwalk through the McDonald's drive-thru", "challenge a toddler to a 1v1 and lose", "fight a goose at the park", "put ketchup on your cereal and say it's fire", "ask the Waffle House cook for a Robux top-up", "name your firstborn Atlas", "rap your whole stat line in VC", "let the commish pick your Roblox fit for a month", "call Domino's and order in a Shrek voice", "do 100 pushups in a Pikachu onesie", "hug a stranger at Target and say \"it's been so long\"", "eat cereal with orange juice", "get a tattoo of your OVR", "kidnap the neighbor's garden gnome and send it on vacation", "pay the rival FO's phone bill", "ride a Lime scooter straight into the ocean", "arm wrestle your grandma (and lose)", "start beef with a Roomba", "propose to a vending machine", "bark at the mailman for a week", "write a 3 page apology letter to the football", "ask your crush's mom for a 1v1", "rename your WiFi \"FBI Surveillance Van 7\"", "go to church in a full Spider-Man suit", "fill the coach's car with packing peanuts", "leave a 1 star review on your own mixtape", "scream \"I'M BATMAN\" inside a Chuck E. Cheese", "drink pickle juice like it's Prime", "sell lemonade for 1 Robux a cup", "delete your Fortnite account on camera", "wear Crocs in sport mode to prom", "rob a Build-A-Bear", "give a TED talk on how the Falcons blew a 28-3 lead", "raid Area 51 with three guys named Kevin", "steal a goat from the petting zoo", "win a hot dog eating contest against a golden retriever", "teach your grandpa the griddy", "let your little sister do your makeup for media day", "do the Macarena in line at the DMV", "pay the bail in Chuck E. Cheese tokens", "get rejected by Siri", "narrate your whole day like a nature documentary", "start a GoFundMe for your OVR", "take your Roomba on a date", "wear a traffic cone as a hat for a whole day", "lose to your mom in Madden", "speak only in emojis for 24 hours", "wear a Raiders jersey to a church picnic", "ask a cop for a 1v1 in Roblox", "sing the national anthem in a Minion voice at your cousin's game", "get a haircut from a blindfolded barber", "change your Roblox name to IOweTheLeagueMoney", "do your taxes in Comic Sans", "let the GM read your search history out loud", "text your mom \"who is this\"", "dance in the Apple Store until they kick you out", "feed a seagull your whole paycheck", "bench press your grandma (with her permission)", "hand out business cards that just say \"Atlas\"", "pay the bail entirely in pennies", "ask Siri for legal advice and actually follow it", "wrestle a mall Santa", "regift your mom's birthday present back to her", "make your little brother your agent", "eat a Lunchable at a five star restaurant", "climb the Waffle House sign and claim it for VFG", "wear sunglasses to bed for a week", "sing karaoke at Chick-fil-A", "beatbox in the library", "cry during the Pixar lamp intro, on purpose", "order a Krabby Patty at McDonald's and argue when they don't have it", "go to the gym, take one selfie, leave", "lose a staring contest to a cat", "tell your boss \"I'm built different\" and walk out", "get your mom to hit the griddy", "race a shopping cart down a hill", "put your OVR on a billboard", "do every Fortnite dance at a wedding", "ask a horse for directions", "survive a week without your phone", "fly to Ohio for no reason", "call your teacher \"mom\" on purpose", "eat soup with a fork", "start a podcast with your dog as the co-host", "challenge the ref to a dance battle", "wear socks with sandals to the club", "send \"we need to talk\" to the group chat and log off", "play the kazoo at a library", "give your car a name and introduce it to people", "bring a lawn chair to Walmart and set up camp", "say \"thank you\" to the self checkout every time", "propose to your crush with a Ring Pop in front of the whole cafeteria", "let the other team's FO pick your haircut"];
function frSusOn(){ return !FR.set || FR.set.sus !== false; }
function frHis(t){ return String(t).replace(/\byou're\b/g,"he's").replace(/\byour\b/g,"his").replace(/\byou\b/g,"him"); }
function frAny(a){ return a[Math.floor(Math.random()*a.length)]; }
function frNews(t){ FR.news = [t, ...(FR.news||[])].slice(0, 15); }
/* suspended players sit; the depth chart stays, and the best player left fills each empty spot for that game */
function frSideFor(t){
  const out = new Set(t.players.filter(p=>p.sus>0).map(p=>p.id)); if (!out.size) return frSide(t);
  const d = {...t.depth}, used = new Set(); for (const id in d) { if (out.has(d[id])) delete d[id]; else used.add(d[id]); }
  for (const [sp,id] of FR_SLOTS) if (!d[id]) { let best = null; const free = p => !out.has(p.id) && !used.has(p.id), anyQB = t.players.some(q=>free(q) && frQBok(q));
    for (const p of t.players) if (free(p)) { if (sp==="QB" && anyQB && !frQBok(p)) continue; const e = frEff(p,sp); if (!best || e>best.e) best = {e,p}; }
    if (best) { d[id] = best.p.id; used.add(best.p.id); } }
  return frSide({...t, depth:d});
}
function frServe(){ FR.teams.forEach(t=>t.players.forEach(p=>{ if (p.sus>0) { p.sus--; if (!p.sus && t.abbr===FR.my) frNews(`✅ ${frNm(p)} served his suspension and is back.`); } })); }
function frRollSus(){
  if (!frSusOn() || FR.phase!=="reg") return;
  FR.teams.forEach(t=>{ if (Math.random() >= .12) return;
    const avail = t.players.filter(p=>!(p.sus>0)); if (avail.length <= FR_SLOTS.length) return;
    const qbs = avail.filter(frQBok), pool = avail.filter(p=>!(qbs.length===1 && qbs[0]===p)); if (!pool.length) return;
    const p = frAny(pool), r = Math.random(), g = r<.5 ? 1 : r<.85 ? 2 : 3;
    p.sus = g; p.susWhy = frAny(FR_SUS_WHY); p.bail = frAny(FR_BAIL);
    frNews(`🚨 ${t.abbr}: ${frNm(p)} is suspended ${g} game${g>1?"s":""}. He ${p.susWhy}.`);
    if (t.abbr!==FR.my && Math.random() < .4) { p.sus = 0; frNews(`💸 ${t.abbr} posted bail. ${frNm(p)} had to ${frHis(p.bail)}. He's back.`); } });
}
function frBailHTML(){
  if (FR.phase!=="reg" && FR.phase!=="po") return ""; const M = FR.teams[frMyI()], out = M.players.filter(p=>p.sus>0);
  return out.map(p=>`<div class="box frnext" style="border-color:#d2414b;margin-bottom:14px"><p class="kk">🚨 SUSPENDED · ${p.sus} GAME${p.sus>1?"S":""} LEFT</p>
    <p class="gmsg"><b>${esc(frNm(p))}</b> ${esc(p.susWhy||"did something dumb")}.</p>
    <p class="gmsg" style="margin-top:6px">Bail: <b>${esc(p.bail||frAny(FR_BAIL))}</b></p>
    <div class="frbtns"><button class="gbtn" type="button" data-fr="bail" data-k="${p.id}">I did it. Post bail</button><button class="gbtn2" type="button" data-fr="rebail" data-k="${p.id}">Different bail</button></div>
    <p class="sm">Don't want to? He sits, and the best player left takes his spot.</p></div>`).join("");
}
function frNewsHTML(){ return (FR.news||[]).length ? `<div class="box" style="margin-top:14px"><p class="kk">LEAGUE NEWS</p>${FR.news.map(n=>`<p class="frld" style="display:block">${esc(n)}</p>`).join("")}</div>` : ""; }
function frPlay(hi, ai, po){
  const H = frT(hi), A = frT(ai), sh = frSideFor(H), sa = frSideFor(A), res = gPlayGame(sh, sa, undefined, {sacks:true});
  [[H,sh,0],[A,sa,1]].forEach(([T,S,i])=>{ for (const id in S.roster) { const s = res.stats[i][id]; if (!s) continue; const pid = S.roster[id].pid;
    const o = FR.stats[pid] = FR.stats[pid] || {gp:0, pos:gP(id), team:T.abbr}; o.gp++; o.team = T.abbr; o.pos = gP(id); for (const k in s) o[k] = (o[k]||0) + s[k]; } });
  if (!po) { H.pf+=res.a; H.pa+=res.b; A.pf+=res.b; A.pa+=res.a; if (res.a>res.b) { H.w++; A.l++; } else { A.w++; H.l++; } }
  return {h:hi, a:ai, hs:res.a, as:res.b, res, hr:sh.roster, ar:sa.roster};
}
function frKeep(g, mine){ const o = {h:g.h, a:g.a, hs:g.hs, as:g.as}; if (mine) { o.log = g.res.drives.map(d=>[d.side,d.a,d.b,d.txt,d.pts]); o.box = [0,1].map(i=>{ const R = i?g.ar:g.hr; return G_SHOW.filter(id=>R[id]).map(id=>[id, R[id].n, gLine(id, g.res.stats[i][id])]); }); } return o; }
function frWeek(){
  if (FR.phase!=="reg") return null; const me = frMyI(); let mine = null;
  FR.sched[FR.week].forEach(m=>{ const g = frPlay(m.h, m.a); const my = m.h===me || m.a===me; m.r = frKeep(g, my); if (my) mine = m.r; });
  FR.week++; frServe(); if (FR.week>=FR.sched.length) frStartPO(); else frRollSus();
  if (mine) FR.last = {...mine, label:`Week ${FR.week}`}; return mine;
}
function frSeeds(){ return FR.teams.map((t,i)=>i).sort((x,y)=>{ const a = frT(x), b = frT(y); return (b.w-a.w) || ((b.pf-b.pa)-(a.pf-a.pa)) || (b.pf-a.pf); }); }
function frStartPO(){ const s = frSeeds(); FR.phase = "po"; FR.po = {seeds:s.slice(0,4), semis:[{h:s[0],a:s[3],r:null},{h:s[1],a:s[2],r:null}], final:null}; }
function frPORound(){
  const P = FR.po, me = frMyI(); let mine = null;
  const run = (m, lbl) => { const g = frPlay(m.h, m.a, true); const my = m.h===me||m.a===me; m.r = frKeep(g, my); if (my) { mine = m.r; FR.last = {...m.r, label:lbl}; } };
  if (!P.final) { P.semis.forEach(m=>run(m,"Semifinal")); const w = m => m.r.hs>m.r.as ? m.h : m.a; P.final = {h:w(P.semis[0]), a:w(P.semis[1]), r:null}; }
  else if (!P.final.r) { run(P.final, "VFG Bowl"); frFinish(); }
  frServe();
  return mine;
}
function frLeaders(){
  const all = []; FR.teams.forEach(t=>t.players.forEach(p=>{ const s = FR.stats[p.id]; if (s && s.gp) all.push({p, t, s}); })); return all; }
/* ---------- end-of-season awards (the real VFG awards) and the All-Pro teams ----------
   Stats only count games played at a spot. To qualify a player needs at least 40% of the regular season.
   Totals rank the position awards and All-Pro; MVP and HCOTY also weigh team wins. */
const FR_AWARDS = [
  ["MVP","Most Valuable Player"],["OPOY","Offensive Player of the Year"],["DPOY","Defensive Player of the Year"],
  ["QBOTY","Quarterback of the Year"],["WROTY","Wide Receiver of the Year"],["TEOTY","Tight End of the Year"],["OLOTY","Offensive Lineman of the Year"],
  ["DBOTY","Defensive Back of the Year"],["DEOTY","Defensive End of the Year"],["HCOTY","Head Coach of the Year"]];
const FR_AP = [["QB","QB"],["WR","WR"],["WR","WR"],["TE","TE"],["OL","OL"],["DB","DB"],["DB","DB"],["DE","DE"]];
function frAwards(){
  const games = (FR.sched||[]).length || FR_WEEKS, min = Math.max(1, Math.ceil(games*.4));
  const L = frLeaders().filter(x=>x.s.gp>=min), tot = x => gPts(x.s.pos, x.s), win = x => x.t.w;
  const nm = x => x ? {n:frNm(x.p), t:x.t.abbr, line:gLine(x.s.pos, x.s), pos:x.s.pos, pid:x.p.id} : null;
  const top = (flt, val) => L.filter(flt).sort((a,b)=>val(b)-val(a));
  const of = p => x => x.s.pos===p, off = x => ["WR","TE"].includes(x.s.pos), def = x => ["DB","DE"].includes(x.s.pos);
  /* MVP: the best QB/WR/TE season, with a bonus for winning; WRs and TEs need a little more */
  const mvp = top(x=>["QB","WR","TE"].includes(x.s.pos), x=>tot(x)*(x.s.pos==="QB"?1:.85) + win(x)*3)[0];
  const opoy = top(off, tot).find(x=>x!==mvp) || top(off, tot)[0];
  const A = {MVP:nm(mvp), OPOY:nm(opoy), DPOY:nm(top(def, tot)[0]),
    QBOTY:nm(top(of("QB"), tot)[0]), WROTY:nm(top(of("WR"), tot)[0]), TEOTY:nm(top(of("TE"), tot)[0]),
    OLOTY:nm(top(of("OL"), tot)[0]), DBOTY:nm(top(of("DB"), tot)[0]), DEOTY:nm(top(of("DE"), tot)[0])};
  /* HCOTY: the team that won the most compared with its roster rating */
  const avg = FR.teams.reduce((s,t)=>s+frOvr(t),0)/FR.teams.length, gpT = t => Math.max(1, t.w+t.l);
  const hc = FR.teams.slice().sort((a,b)=>((b.w/gpT(b)) - .5 - (frOvr(b)-avg)*.03) - ((a.w/gpT(a)) - .5 - (frOvr(a)-avg)*.03) || b.w-a.w)[0];
  A.HCOTY = hc ? {n:`${hc.name.split(" ").pop()} coaching staff`, t:hc.abbr, line:`${hc.w}-${hc.l} · roster rating ${frOvr(hc)}`, team:true} : null;
  /* All-Pro: first and second team at every spot of the starting eight */
  const ap = {first:[], second:[]}, used = {};
  for (const [pos,label] of FR_AP) { const l = top(of(pos), tot); used[pos] = used[pos]||0;
    ap.first.push([label, nm(l[used[pos]])]); used[pos]++; }
  for (const [pos,label] of FR_AP) { const l = top(of(pos), tot); ap.second.push([label, nm(l[used[pos]])]); used[pos]++; }
  return {list:A, allpro:ap};
}
function frFinish(){
  const f = FR.po.final, champ = f.r.hs>f.r.as ? f.h : f.a, me = frMyI();
  FR.awards = frAwards(); FR.phase = "done"; frCareers(champ);
  const my = FR.teams[me];
  FR.hist.push({s:FR.season, champ:frT(champ).abbr, rec:`${my.w}-${my.l}`, po: FR.po.seeds.includes(me) ? (champ===me ? "Won VFG Bowl" : (f.h===me||f.a===me) ? "Lost VFG Bowl" : "Lost semifinal") : "Missed playoffs", mvp:FR.awards.list.MVP, aw:FR.awards});
  if (champ===me) FR_PARTY = true;   /* confetti when you win it all */
}
let FR_PARTY = false;
/* confetti over the whole page for a VFG Bowl win (skipped for people who turn off motion) */
function frConfetti(color){
  try { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; } catch(e) {}
  const cv = document.createElement("canvas"); cv.setAttribute("aria-hidden","true");
  cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999";
  document.body.appendChild(cv); const x = cv.getContext("2d"), dpr = Math.min(2, devicePixelRatio||1);
  const size = () => { cv.width = innerWidth*dpr; cv.height = innerHeight*dpr; x.setTransform(dpr,0,0,dpr,0,0); }; size();
  const cols = [color||"#d4af37", "#ffffff", "#d4af37", "#f5d76e", color||"#c0c0c0"], N = Math.min(260, Math.round(innerWidth/4)+120);
  const ps = [...Array(N)].map((_,i)=>{ const left = i%2===0; return {x: left ? -10 : innerWidth+10, y: innerHeight*(.55+Math.random()*.4),
    vx: (left?1:-1)*(5+Math.random()*9), vy: -(10+Math.random()*12), w: 6+Math.random()*7, h: 3+Math.random()*5, r: Math.random()*6, vr: (Math.random()-.5)*.4, c: cols[i%cols.length], d: Math.random()*700}; });
  const t0 = performance.now(); addEventListener("resize", size);
  const tick = now => { const t = now - t0; x.clearRect(0,0,innerWidth,innerHeight); let alive = 0;
    for (const p of ps) { if (t < p.d) { alive++; continue; } p.vy += .32; p.vx *= .99; p.vy = Math.min(p.vy, 4.5); p.x += p.vx; p.y += p.vy; p.r += p.vr;
      if (p.y < innerHeight+20) alive++; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.globalAlpha = Math.max(0, Math.min(1, (6000-t)/1200)); x.fillStyle = p.c; x.fillRect(-p.w/2, -p.h/2, p.w, p.h); x.restore(); }
    if (alive && t < 6500) requestAnimationFrame(tick); else { removeEventListener("resize", size); cv.remove(); } };
  requestAnimationFrame(tick);
}
/* ---------- careers and legacy ---------- */
const FR_ACCW = {MVP:12, OPOY:7, DPOY:7, QBOTY:5, WROTY:5, TEOTY:5, OLOTY:5, DBOTY:5, DEOTY:5, AP1:3, AP2:1.5, ring:4};
const frCar = p => (p.car = p.car || {sn:0, tm:{}, st:{}});
const frScore = p => Math.round(Object.entries(p.acc||{}).reduce((s,[k,v])=>s+(FR_ACCW[k]||0)*v, 0) + frCar(p).sn);
function frMainPos(p){ const st = frCar(p).st; return Object.keys(st).sort((a,b)=>(st[b].gp||0)-(st[a].gp||0))[0] || null; }
/* end of a season: add the season to every rostered player's career, then hand out the awards, All-Pro picks and rings */
function frCareers(champ){
  const byId = new Map(); FR.teams.forEach(t=>t.players.forEach(p=>byId.set(p.id, p)));
  FR.teams.forEach(t=>t.players.forEach(p=>{ const c = frCar(p); c.sn++; c.tm[t.abbr] = (c.tm[t.abbr]||0) + 1;
    const s = FR.stats[p.id]; if (!s || !s.gp) return; const o = c.st[s.pos] = c.st[s.pos] || {};
    for (const k in s) if (typeof s[k]==="number") o[k] = (o[k]||0) + s[k];
    if (s.pos==="QB") p.cq = (p.cq||0) + s.gp; }));
  const give = (pid, k) => { const p = byId.get(pid); if (p) { p.acc = p.acc || {}; p.acc[k] = (p.acc[k]||0) + 1; } };
  const A = FR.awards; for (const [k] of FR_AWARDS) { const w = A.list[k]; if (w && w.pid) give(w.pid, k); }
  A.allpro.first.forEach(([,w])=>w && give(w.pid, "AP1")); A.allpro.second.forEach(([,w])=>w && give(w.pid, "AP2"));
  frT(champ).players.forEach(p=>give(p.id, "ring"));
}
function frAccTxt(acc){
  const a = acc || {}, aw = ["OPOY","DPOY","QBOTY","WROTY","TEOTY","OLOTY","DBOTY","DEOTY"].reduce((s,k)=>s+(a[k]||0),0), out = [];
  if (a.ring) out.push(`🏆${a.ring>1?"×"+a.ring:""}`); if (a.MVP) out.push(`${a.MVP>1?a.MVP+"× ":""}MVP`);
  if (aw) out.push(`${aw} award${aw>1?"s":""}`); if (a.AP1||a.AP2) out.push(`${(a.AP1||0)+(a.AP2||0)}× All-Pro`);
  return out.join(" · ");
}
/* a player's legacy card (kept when he retires) */
function frLegacy(p, team){
  const pos = frMainPos(p), sc = frScore(p);
  return {n:frNm(p), pos:pos || frDPos(p), age:p.age, sn:frCar(p).sn, tm:{...frCar(p).tm}, acc:{...(p.acc||{})}, score:sc,
    line: pos ? gLine(pos, frCar(p).st[pos]) : "", reb:p.reb||0, s:FR.season, last:team ? team.abbr : "", hof: sc >= FR_HOF};
}
/* rookies with random usernames */
const FR_UA = ["slime","drip","goat","ice","nova","shadow","blaze","lil","big","sauce","frost","toxic","clutch","swift","rizz","juke","turbo","ghost","neon","savage","crypt","vibe","astro","zero","pixel","hyper","venom","storm","lucky","flash","onyx","milo","kai","jet","rico","tank","sly","zay","dex","koa"];
const FR_UB = ["king","god","boy","yt","ttv","dawg","lord","man","wr","qb","baller","official","alt","hd","fn","zz","pro","goat","szn","x"];
const FR_RPOS = ["QB","WR","WR","WR","TE","OL","DB","DB","DB","DE"];
function frTakenNames(){ const s = new Set(); FR.teams.forEach(t=>t.players.forEach(p=>s.add(key(p.n)))); (FR.fa||[]).forEach(p=>s.add(key(p.n))); (FR.ret||[]).forEach(x=>s.add(key(x.n))); return s; }
function frRandName(taken){
  for (let i=0; i<50; i++) { const r = Math.random; let n = frAny(FR_UA) + (r()<.55 ? (r()<.3?"_":"") + frAny(FR_UB) : "") + (r()<.7 ? String(Math.floor(r()*(r()<.5?99:9999))+1) : "");
    if (r()<.25) n = n[0].toUpperCase() + n.slice(1); if (r()<.08) n = "xX" + n + "Xx"; if (!taken.has(key(n))) { taken.add(key(n)); return n; } }
  return "rookie" + Date.now()%100000; }
const frNewId = tag => tag + FR.season + "_" + Math.random().toString(36).slice(2,9);
function frRookies(n){
  const taken = frTakenNames(), out = [];
  for (let i=0; i<n; i++) { const pos = i<2 ? "QB" : frAny(FR_RPOS),   /* every class has at least 2 QBs */ p = {id:frNewId("rk"), n:frRandName(taken), disp:"", dc:"", role:"", all:[pos], r:58+Math.floor(Math.random()*13), age:18+Math.floor(Math.random()*4), own:true, gen:true, rookie:FR.season};
    if (pos==="QB") p.qb = true; out.push(frContract(p, 1+Math.floor(Math.random()*3))); }
  return out; }
/* rebirth: a retired player comes back as an 18-year-old rookie; every rebirth starts him a little higher */
function frReborn(p){
  const reb = (p.reb||0) + 1, np = {id:frNewId("rb"), n:p.n, disp:p.disp||"", dc:p.dc||"", role:"", all:(p.all||["ATH"]).slice(), age:18, reb, own:true, rookie:FR.season,
    r: Math.min(80, 58 + Math.floor(Math.random()*9) + reb*2)};
  if (frQBok(p)) np.qb = true; return frContract(np, 1+Math.floor(Math.random()*3)); }
function frNext(){
  /* offseason: everyone gets a year older. Young players improve, players past 30 decline, and old players retire.
     Retired players are reborn as rookies, and a class of new rookies with random usernames hits free agency. */
  const grow = p => { p.age = (p.age||frAge0(p)) + 1; const a = p.age, [lo,hi] = a<=22?[1,5]:a<=26?[-1,4]:a<=29?[-2,2]:a<=32?[-4,1]:[-6,0];
    const d = lo + Math.floor(Math.random()*(hi-lo+1)); const was = p.r; p.r = Math.max(50, Math.min(99, p.r+d)); p.dr = p.r - was; p.prog = (p.prog||0) + p.dr; };
  const quits = p => { const a = p.age; if (a>=38) return true; const ch = a>=36?.8:a>=35?.55:a>=34?.4:a>=33?.25:a>=32?.1:0; return Math.random() < ch + (a>=30 && p.r<62 ? .4 : 0); };
  const born = [], gone = [];
  const retire = (p, t) => { const L = frLegacy(p, t); gone.push(L); born.push(frReborn(p));
    if (L.hof) frNews(`🏛️ ${L.n} retires at ${p.age} and goes into the Hall of Fame${L.acc.ring?` with ${L.acc.ring} ring${L.acc.ring>1?"s":""}`:""}.`);
    else if (t && t.abbr===FR.my) frNews(`👋 ${L.n} retired at ${p.age} after ${L.sn} season${L.sn===1?"":"s"}.`); };
  FR.news = [];
  FR.teams.forEach(t=>{ t.players = t.players.filter(p=>{ grow(p); if (quits(p)) { retire(p, t); return false; } p.yrs = (p.yrs||1) - 1; return true; }); });
  FR.fa = (FR.fa||[]).filter(p=>{ grow(p); if (quits(p)) { retire(p, null); return false; } frContract(p, 1 + frHash(p.n+FR.season)%3); p.sal = frSal(p.r); return true; });
  FR.ret = (FR.ret||[]).concat(gone);
  const rookies = frRookies(6); FR.fa.push(...born, ...rookies); FR.fa.sort((a,b)=>b.r-a.r); if (FR.fa.length > 200) FR.fa.length = 200;
  if (born.length) frNews(`♻️ Reborn as rookies: ${born.map(p=>p.n).join(", ")}.`);
  frNews(`🆕 New rookie class in free agency: ${rookies.map(p=>`${p.n} (${p.all[0]})`).join(", ")}.`);
  FR.dead = {}; FR.season++;
  /* computer teams keep good players (new deal at their new rating), the rest hit free agency */
  FR.teams.forEach(t=>{ if (t.abbr===FR.my) return; t.players = t.players.filter(p=>{ if (p.yrs>0) return true; if (p.r>=72 && frSal(p.r)<=frRoom(t)+(p.sal||0)) { frContract(p, 1+frHash(p.n+FR.season)%3); p.sal = frSal(p.r); return true; } FR.fa.push(p); return false; }); });
  FR.phase = "off"; FR.offer = FR.teams[frMyI()].players.filter(p=>p.yrs<=0).map(p=>p.id); FR_TAB = "play"; frSave();
}
/* trades: the computer takes a 1-for-1 deal if it gets at least as much rating back (and a bit more for its starters) */
function frTrade(){
  const T = FR_TR, me = FR.teams[frMyI()], th = FR.teams.find(t=>t.abbr===T.team); if (!th || !T.mine || !T.theirs) return;
  const a = me.players.find(p=>p.id===T.mine), b = th.players.find(p=>p.id===T.theirs); if (!a || !b) return;
  if (!frTradeOpen()) { T.msg = "The trade deadline has passed."; return; }
  const starter = Object.values(th.depth).includes(b.id), dif = (FR.set||{}).diff || "normal";
  /* Easy: they'll take a little less back. Normal: at least as good, more for a starter, pickier the more you trade. Hard: clearly better, and much pickier. */
  const need = dif==="easy" ? b.r - 3 + (starter ? 1 : 0)
    : dif==="hard" ? b.r + 3 + (starter ? 3 : 0) + Math.min(6, FR.trades*2)
    : b.r + (starter ? 2 : 0) + Math.min(4, FR.trades);
  if (frCapOn() && (b.sal||0) - (a.sal||0) > frRoom(me)) { T.msg = `That trade puts you over the cap: ${frNm(b)} makes $${b.sal}M, ${frNm(a)} $${a.sal}M, and you have $${frRoom(me)}M of room.`; return; }
  if (a.r >= need) { me.players = me.players.filter(p=>p!==a).concat(b); th.players = th.players.filter(p=>p!==b).concat(a);
    for (const id in me.depth) if (me.depth[id]===a.id) me.depth[id] = b.id; frAuto(th); FR.trades++;
    T.msg = `Done. ${frNm(b)} joins the ${me.name.split(" ").pop()}, ${a.n} heads to the ${th.name.split(" ").pop()}.`.replace(a.n, frNm(a)); T.mine = T.theirs = null; frSave(); }
  else T.msg = `The ${th.name.split(" ").pop()} said no. They want more than ${frNm(a)} (${a.r}) for ${frNm(b)} (${b.r}).`;
}

/* ---------- drawing ---------- */
const frBadge = (t, big) => `<span class="frb${big?" big":""}" style="${badgeStyle({color:t.color})}">${esc(t.abbr)}</span>`;
function frPick(){
  const src = [...(VFG.teams||[])].filter(t=>(t.players||[]).length);
  if (src.length < 8) return `<div class="empty"><h3>Loading the franchises…</h3>Franchise mode needs 8 VFG teams with players. Give it a second.</div>`;
  const cards = src.map(t=>{ const ab = t.abbr || t.name.split(" ").pop().slice(0,3).toUpperCase(), ps = t.players.map(p=>({n:p.name, ...frRate(p.name,p.user)})).sort((a,b)=>b.r-a.r);
    const T = {abbr:ab, color:t.color||NFLC[ab], players:ps.map((p,i)=>({...p,id:"x"+i}))}; frAuto(T);
    return `<button class="frpk" type="button" data-fr="pick" data-ab="${esc(ab)}">${frBadge(T,true)}<b>${esc(t.name)}</b><span class="sm">${ps.length} players · real VFG record ${+t.w||0}-${+t.l||0}</span><span class="frtop">${ps.slice(0,3).map(p=>`${esc(p.n)} <i>${p.r}</i>`).join(" · ")}</span><em>${frOvr(T)}</em></button>`; }).join("");
  const S = FR_NEWSET = Object.assign({cap:true, deadline:true, diff:"normal", capSize:120}, FR_NEWSET||{});
  return `<details class="box frbox" style="margin:0 0 14px"><summary>League settings · cap ${S.cap?`$${S.capSize}M`:"off"} · deadline ${S.deadline?"on":"off"} · ${FR_DIFF[S.diff]} trades</summary><div style="margin-top:10px">${frSetHTML(S, true)}</div></details>
   <p class="kk">HOW DO YOU WANT TO START?</p><div class="frmode">
     <button type="button" class="${FR_NEWMODE==="auto"?"on":""}" data-fr="mode" data-k="auto"><b>Real roster</b><span>Start the season with your franchise's real VFG players.</span></button>
     <button type="button" class="${FR_NEWMODE==="draft"?"on":""}" data-fr="mode" data-k="draft"><b>Fantasy draft</b><span>All 8 teams start empty. ${FR_ROUNDS} rounds, snake order, ${FR_ROUNDS}-man rosters. Draft your team from every player in the league.</span></button></div>
   <p class="kk">STEP 1 · CHOOSE YOUR FRANCHISE${FR_NEWMODE==="draft"?" (YOU KEEP THE NAME AND COLORS, NOT THE ROSTER)":""}</p><div class="frgrid">${cards}</div><p class="sm" style="margin-top:12px">Every VFG franchise, with its real roster. The number in the corner is the team's average OVR. You play an 8-team league: your team plus 7 others, a ${FR_WEEKS}-game season, then a 4-team playoff, for ${FR_END} seasons. Players age, retire and get reborn as rookies, and the legends make your franchise's Hall of Fame. Short rosters get free agents to fill out a starting eight.</p>`;
}
function frGameHTML(g, full){
  const H = frT(g.h), A = frT(g.a), hw = g.hs>g.as;
  return `<div class="frsb"><div class="${hw?"w":""}">${frBadge(H)}<b>${g.hs}</b></div><i>FINAL</i><div class="${hw?"":"w"}"><b>${g.as}</b>${frBadge(A)}</div></div>` +
   (full && g.log ? `<div class="frlog" id="frLog">${g.log.map(([s,a,b,t,p])=>`<p class="${p?"sc":""}"><b>${a}–${b}</b>${esc(t)}</p>`).join("")}</div>
   <details class="frbox"><summary>Box score</summary>${[0,1].map(i=>`<h4>${esc((i?A:H).name)}</h4>${g.box[i].map(([id,n,l])=>`<p><i>${id}</i><b>${esc(n)}</b><span>${esc(l)}</span></p>`).join("")}`).join("")}</details>` : "");
}
function frPlayTab(){
  const me = frMyI(), M = FR.teams[me]; let h = "";
  if (FR.phase==="draft") return frDraftTab();
  if (FR_MSG && FR.phase==="reg" && FR.week===0) h += `<p class="gmsg" style="margin:0 0 12px">${esc(FR_MSG)}</p>`;
  if (FR.phase==="off") { const ex = M.players.filter(p=>(FR.offer||[]).includes(p.id));
    return `<div class="box frnext"><p class="kk">OFFSEASON · SEASON ${FR.season}</p><p class="gmsg">${ex.length?"These contracts are up. Re-sign who you want to keep; the rest hit free agency.":"Every expiring contract is handled."}</p>
     ${ex.map(p=>`<p class="frld"><b>${esc(frNm(p))}<br><small>${p.r} OVR · age ${p.age||"?"}${frQBok(p)?" · QB":""}</small></b><span style="min-width:auto;font-weight:600">asks $${frSal(p.r)}M</span><button class="gbtn2" type="button" data-fr="resign" data-k="${p.id}" style="min-height:30px">Re-sign</button><button class="gbtn2" type="button" data-fr="letgo" data-k="${p.id}" style="min-height:30px">Let go</button></p>`).join("")}
     ${FR_MSG?`<p class="gmsg" style="margin-top:10px">${esc(FR_MSG)}</p>`:""}<p class="sm" style="margin:10px 0">Cap room ${frRoomTxt(M)}. You can also sign free agents now, before the other teams do.</p>
     <div class="frbtns"><button class="gbtn" type="button" data-fr="startss">Start season ${FR.season} &rarr;</button><button class="gbtn2" type="button" data-fr="tab" data-k="fa">Free agency</button></div></div>${frNewsHTML()}`; }
  h += frBailHTML();
  if (FR.phase==="reg" && M.noQB) { h += `<div class="box frnext" style="border-color:#d2414b"><p class="kk">YOU NEED A QB</p><p class="gmsg">Nobody on your roster has played 3+ games at QB in VFG, so you can't play. Sign one in free agency or trade for one.</p><div class="frbtns"><button class="gbtn" type="button" data-fr="tab" data-k="fa">Find a QB</button></div></div>`; }
  else if (FR.phase==="reg") { const m = FR.sched[FR.week].find(x=>x.h===me||x.a===me), opp = frT(m.h===me?m.a:m.h);
    h += `<div class="box frnext"><p class="kk">WEEK ${FR.week+1} OF ${FR.sched.length} · ${m.h===me?"HOME":"AWAY"}</p><div class="frvs"><div>${frBadge(M,true)}<b>${esc(M.name)}</b><span class="sm">${M.w}-${M.l} · rating ${frOvr(M)}</span></div><i>VS</i><div>${frBadge(opp,true)}<b>${esc(opp.name)}</b><span class="sm">${opp.w}-${opp.l} · rating ${frOvr(opp)}</span></div></div>
     <div class="frbtns"><button class="gbtn" type="button" data-fr="play">Play week ${FR.week+1} &rarr;</button><button class="gbtn2" type="button" data-fr="simall">Sim rest of season</button></div></div>`; }
  else if (FR.phase==="po") { const P = FR.po, alive = !P.final ? P.semis.some(m=>m.h===me||m.a===me) : (P.final.h===me||P.final.a===me);
    const m = !P.final ? P.semis.find(x=>x.h===me||x.a===me) : P.final;
    h += `<div class="box frnext"><p class="kk">PLAYOFFS · ${!P.final?"SEMIFINALS":"VFG BOWL"}</p>${alive?`<div class="frvs"><div>${frBadge(frT(m.h),true)}<b>${esc(frT(m.h).name)}</b><span class="sm">#${P.seeds.indexOf(m.h)+1} seed</span></div><i>VS</i><div>${frBadge(frT(m.a),true)}<b>${esc(frT(m.a).name)}</b><span class="sm">#${P.seeds.indexOf(m.a)+1} seed</span></div></div>`:`<p class="gmsg">${P.seeds.includes(me)?"You're out. Watch the rest play out.":"You missed the playoffs. Top 4 make it."}</p>`}
     <div class="frbtns"><button class="gbtn" type="button" data-fr="po">${alive?(!P.final?"Play semifinal":"Play the VFG Bowl"):"Sim next round"} &rarr;</button></div>${frBracket()}</div>`; }
  else { const c = FR.hist[FR.hist.length-1], ct = FR.teams.find(t=>t.abbr===c.champ), won = c.champ===FR.my;
    h += `<div class="box frnext${won?" frwon":""}"><p class="kk">SEASON ${FR.season} IS OVER</p><div class="frchamp">${frBadge(ct,true)}<div><small>VFG BOWL CHAMPIONS</small><b>${esc(ct.name)}</b></div></div>
     <p class="gmsg">${won?"&#127942; You won it all. VFG Bowl champions.":esc(`You went ${c.rec}. ${c.po}.`)}</p>
     ${won?`<button class="gbtn2" type="button" data-fr="party" style="margin:0 0 6px">&#127881; Celebrate again</button>`:""}${frBracket()}
     ${FR.season>=FR_END ? "" : `<div class="frbtns"><button class="gbtn" type="button" data-fr="next">Go to the offseason &rarr;</button></div><p class="sm">In the offseason everyone gets a year older: young players improve, older ones decline and some retire. Retired players are reborn as rookies, new rookies join free agency, and you re-sign players or sign free agents. ${FR_END-FR.season} season${FR_END-FR.season===1?"":"s"} left in this franchise.</p>`}</div>
     ${FR.season>=FR_END ? frEndHTML() : ""}${frAwardsHTML(FR.awards)}`; }
  if (FR.last) h += `<div class="box" style="margin-top:14px"><p class="kk">LAST GAME · ${esc(FR.last.label.toUpperCase())}</p>${frGameHTML(FR.last, true)}</div>`;
  h += frNewsHTML();
  return h;
}
/* after season 20: the franchise is over. Recap, then start a new one */
function frEndHTML(){
  const M = FR.teams[frMyI()], titles = FR.hist.filter(h=>h.champ===FR.my).length;
  const rec = FR.hist.reduce((s,h)=>{ const [w,l] = String(h.rec).split("-").map(Number); return [s[0]+(w||0), s[1]+(l||0)]; }, [0,0]);
  const po = FR.hist.filter(h=>h.po!=="Missed playoffs").length, fhof = (FR.ret||[]).filter(x=>x.hof && (x.tm[FR.my]||0)>=2);
  return `<div class="box frnext frwon" style="margin-top:14px"><p class="kk">FRANCHISE COMPLETE · ${FR_END} SEASONS</p><div class="frchamp">${frBadge(M,true)}<div><small>THE ${esc(M.name.toUpperCase())} ERA</small><b>${titles} VFG Bowl${titles===1?"":"s"}</b></div></div>
    <p class="gmsg">${rec[0]}-${rec[1]} in the regular season · ${po} playoff trip${po===1?"":"s"} · ${fhof.length} franchise Hall of Famer${fhof.length===1?"":"s"}.</p>
    <div class="frbtns"><button class="gbtn" type="button" data-fr="tab" data-k="hof">See your Hall of Fame</button><button class="gbtn2" type="button" data-fr="reset">Start a new franchise</button></div>
    <p class="sm">Every franchise runs ${FR_END} seasons. Starting a new one erases this save.</p></div>`;
}
/* Hall of Fame / legacy: opens after 3 seasons */
function frHofCard(x, my){
  const yrs = my ? (x.tm[FR.my]||0) : x.sn;
  return `<div class="frawd${(x.tm[FR.my]||0)>=2?" my":""}"><small>${esc(x.pos)} · ${my?`${yrs} SEASON${yrs===1?"":"S"} WITH YOU`:`${x.sn} SEASONS`}${x.s?` · RETIRED S${x.s}`:" · ACTIVE"}</small><span class="frb">${x.score}</span><b>${esc(x.n)}${x.reb?` <small>♻${x.reb}</small>`:""}</b><span>${esc(frAccTxt(x.acc)||"no awards")}${x.line?` · ${esc(x.line)}`:""}</span></div>`;
}
function frHofTab(){
  const my = FR.my, hof = (FR.ret||[]).filter(x=>x.hof).sort((a,b)=>b.score-a.score), fhof = hof.filter(x=>(x.tm[my]||0)>=2);
  const active = []; FR.teams.forEach(t=>t.players.forEach(p=>{ if ((frCar(p).tm[my]||0)>=1) active.push({...frLegacy(p,t), s:0}); }));
  (FR.fa||[]).forEach(p=>{ if ((frCar(p).tm[my]||0)>=1) active.push({...frLegacy(p,null), s:0}); });
  const legends = active.concat((FR.ret||[]).filter(x=>(x.tm[my]||0)>=1)).sort((a,b)=>b.score-a.score || (b.tm[my]||0)-(a.tm[my]||0)).slice(0,10);
  const banners = FR.hist.filter(h=>h.champ===my), last = (FR.ret||[]).filter(x=>x.s===FR.season-1 || (FR.phase==="done" && x.s===FR.season));
  return `<div class="box"><p class="kk">${esc(FR.teams[frMyI()].name.toUpperCase())} HALL OF FAME</p>
    ${fhof.length?`<div class="frawg">${fhof.map(x=>frHofCard(x,true)).join("")}</div>`:`<p class="sm">Nobody yet. A player gets in when he retires with a big enough legacy (awards, All-Pro picks, rings and seasons) and spent 2+ seasons with you.</p>`}</div>
   <div class="box" style="margin-top:14px"><p class="kk">CHAMPIONSHIP BANNERS</p>${banners.length?`<div class="fraw">${banners.map(h=>`<span><i>S${h.s}</i>VFG Bowl champions <small>${esc(h.rec)}</small></span>`).join("")}</div>`:`<p class="sm">No VFG Bowls yet.</p>`}</div>
   <div class="box" style="margin-top:14px"><p class="kk">FRANCHISE LEGENDS · TOP 10 LEGACY SCORES</p>${legends.length?`<div class="frawg">${legends.map(x=>frHofCard(x,true)).join("")}</div>`:`<p class="sm">Play a season first.</p>`}</div>
   <div class="box" style="margin-top:14px"><p class="kk">LEAGUE HALL OF FAME · ${hof.length}</p>${hof.length?hof.map(x=>`<p class="frld${(x.tm[my]||0)>=2?" my":""}"><span>S${x.s}</span><b>${esc(x.n)} <small>${esc(x.pos)} · ${x.sn} seasons · ${esc(Object.keys(x.tm).join("/"))}${x.acc&&frAccTxt(x.acc)?" · "+esc(frAccTxt(x.acc)):""}</small></b><em>${x.score}</em></p>`).join(""):`<p class="sm">No one has retired into the Hall yet.</p>`}</div>
   ${last.length?`<div class="box" style="margin-top:14px"><p class="kk">LATEST RETIREMENTS</p>${last.map(x=>`<p class="frld"><span>${x.age}</span><b>${esc(x.n)} <small>${esc(x.pos)} · ${x.sn} seasons${x.hof?" · 🏛️ Hall of Fame":""}</small></b><em>${x.score}</em></p>`).join("")}</div>`:""}
   <p class="sm" style="margin-top:10px">Legacy score: MVP 12, OPOY/DPOY 7, position award 5, All-Pro 1st team 3, 2nd team 1.5, ring 4, plus 1 a season. ${FR_HOF}+ when he retires = Hall of Fame. Retired players are reborn as rookies (♻ = how many times), and their old career stays here.</p>`;
}
/* the awards ceremony: every award with the winner's season line, then the All-Pro teams. Older saves only had MVP / OPOY / DPOY. */
function frAwardsHTML(A, title){
  if (!A) return ""; const list = A.list || A, ap = A.allpro, tm = ab => FR.teams.find(t=>t.abbr===ab);
  const card = ([k,label]) => { const w = list[k]; if (!w) return ""; const t = tm(w.t);
    return `<div class="frawd${w.t===FR.my?" my":""}"><small>${esc(k)}</small>${t?frBadge(t):""}<b>${esc(w.n)}</b><span>${esc(label)}${w.line?` · ${esc(w.line)}`:""}</span></div>`; };
  const apCol = (rows, lbl) => `<div><small class="frapl">${lbl}</small>${rows.map(([pos,w])=>{ const t = w && tm(w.t);
    return `<p class="frld${w&&w.t===FR.my?" my":""}"><span>${esc(pos)}</span>${t?frBadge(t):""}<b>${w?esc(w.n):"—"}</b><em class="sm" style="font-weight:600">${w?esc(w.line||""):""}</em></p>`; }).join("")}</div>`;
  return `<div class="box" style="margin-top:14px"><p class="kk">${title||`SEASON ${FR.season} AWARDS`}</p><div class="frawg">${FR_AWARDS.map(card).join("")}</div>
    ${ap?`<p class="kk" style="margin-top:16px">ALL-PRO TEAMS</p><div class="frapg">${apCol(ap.first,"FIRST TEAM")}${apCol(ap.second,"SECOND TEAM")}</div>`:""}
    <p class="sm" style="margin-top:10px">Picked from this season's stats. Players need at least 40% of the regular season at a spot to qualify. Head Coach of the Year goes to the team that won the most for its roster rating.</p></div>`;
}
function frBracket(){ const P = FR.po; if (!P) return ""; const row = m => { const r = m.r; return `<div class="frbm">${[[m.h,r&&r.hs],[m.a,r&&r.as]].map(([t,s])=>`<p class="${r&&s===Math.max(r.hs,r.as)?"w":""}">${frBadge(frT(t))}<span>${esc(frT(t).name.split(" ").pop())}</span><b>${r?s:""}</b></p>`).join("")}</div>`; };
  return `<div class="frbr"><div><small>SEMIFINALS</small>${P.semis.map(row).join("")}</div><div><small>VFG BOWL</small>${P.final?row(P.final):`<div class="frbm"><p class="sm">TBD</p></div>`}</div></div>`; }
function frTable(){
  const s = frSeeds(), lead = frT(s[0]), played = FR.sched ? FR.sched.filter(w=>w[0]&&w[0].r).length : 0;
  return `<p class="sm" style="margin:0 0 8px">${FR.phase==="draft"?"The season starts after the draft.":FR.phase==="reg"?`Week ${played} of ${FR.sched.length} played.`:`Regular season over · ${FR.sched.length} games.`}</p><div class="scroll"><table><thead><tr><th>#</th><th>Team</th><th class="n">W</th><th class="n">L</th><th class="n">PCT</th><th class="n">GB</th><th class="n">PF</th><th class="n">PA</th><th class="n">Diff</th><th class="n">OVR</th></tr></thead><tbody>${s.map((i,k)=>{ const t = frT(i), d = t.pf-t.pa;
    const g = t.w+t.l, gb = ((lead.w-t.w)+(t.l-lead.l))/2;
    return `<tr class="${t.abbr===FR.my?"frme":""}${k===3?" cut":""}"><td class="rk">${k+1}</td><td>${frBadge(t)}${esc(t.name)}</td><td class="n">${t.w}</td><td class="n">${t.l}</td><td class="n">${g?(t.w/g).toFixed(3).replace(/^0/,""):".000"}</td><td class="n">${gb?gb.toFixed(gb%1?1:0):"—"}</td><td class="n">${t.pf}</td><td class="n">${t.pa}</td><td class="n">${d>0?"+":""}${d}</td><td class="n">${frOvr(t)}</td></tr>`; }).join("")}</tbody></table></div><p class="sm" style="margin-top:8px">Top 4 make the playoffs: 1st plays 4th and 2nd plays 3rd, winners meet in the VFG Bowl. Ties broken by point difference, then points scored.</p>`;
}
function frSched(){
  const me = frMyI();
  return `<div class="frwk">${FR.sched.map((w,i)=>`<div class="box"><p class="kk">WEEK ${i+1}${i===FR.week&&FR.phase==="reg"?" · NEXT":""}</p>${w.map(m=>{ const r = m.r, my = m.h===me||m.a===me;
    return `<p class="frg${my?" my":""}">${frBadge(frT(m.a))}<span class="${r&&r.as>r.hs?"w":""}">${esc(frT(m.a).abbr)} ${r?r.as:""}</span><i>@</i><span class="${r&&r.hs>r.as?"w":""}">${esc(frT(m.h).abbr)} ${r?r.hs:""}</span>${frBadge(frT(m.h))}</p>`; }).join("")}</div>`).join("")}</div>`;
}
function frRosterTab(){
  const M = FR.teams[frMyI()], inD = new Set(Object.values(M.depth)), bench = M.players.filter(p=>!inD.has(p.id)).sort((a,b)=>b.r-a.r);
  const row = (p, sp, id) => { const sel = FR_SEL===(id||p.id), s = FR.stats[p.id];
    return `<button type="button" class="frpl${sel?" sel":""}" data-fr="sel" data-k="${id||p.id}"><i>${id||(p.all[0]==="ATH"?"ATH":p.all[0])}</i><b>${esc(frNm(p))}${p.role?` <small>${esc(p.role)}</small>`:""}${sp==="QB"&&!frQBok(p)?` <small class=\"dn\">not a QB</small>`:""}${p.sus>0?` <small class=\"dn\">🚨 suspended ${p.sus}</small>`:""}${p.reb?` <small>♻${p.reb}</small>`:""}${frAccTxt(p.acc)?` <small>${esc(frAccTxt(p.acc))}</small>`:""}</b><span class="sm">age ${p.age||"?"} · ${s?esc(gLine(s.pos,s)):"no stats yet"}${p.dr?` · <span class="${p.dr>0?"up":"dn"}">${p.dr>0?"+":""}${p.dr}</span>`:""}</span><em>${sp?frEff(p,sp):p.r}</em></button>`; };
  return `<div class="frros"><div><p class="kk">STARTING EIGHT · TEAM RATING ${frOvr(M)}</p>${FR_SLOTS.map(([sp,id])=>{ const p = M.players.find(x=>x.id===M.depth[id]); return p ? row(p,sp,id) : ""; }).join("")}</div>
   <div><p class="kk">BENCH</p>${bench.map(p=>row(p)).join("")||`<p class="sm">Nobody on the bench.</p>`}<button class="gbtn2" type="button" data-fr="auto" style="margin-top:10px;width:100%">Auto-set best lineup</button></div></div>
   <div class="box" style="margin-top:14px"><p class="kk">CONTRACTS · ${frCapOn()?`$${frPay(M)}M OF $${frCap()}M CAP${(FR.dead||{})[M.abbr]?` · $${FR.dead[M.abbr]}M DEAD MONEY`:""}`:`$${frPay(M)}M IN SALARY · NO CAP`}</p>${M.players.slice().sort((a,b)=>(b.sal||0)-(a.sal||0)).map(p=>`<p class="frld"><b>${esc(frNm(p))}${frQBok(p)?` <small>${frQBGames(p)?"QB · "+frQBGames(p)+" games":"rookie QB"}</small>`:""}</b><span style="min-width:auto;font-weight:600">${p.yrs||1} yr${(p.yrs||1)>1?"s":""} · $${p.sal||1}M</span>${FR.phase==="reg"||FR.phase==="off"?`<button class="gbtn2" type="button" data-fr="rel" data-k="${p.id}" style="min-height:30px">Release</button>`:""}</p>`).join("")}</div>
   ${FR_MSG?`<p class="gmsg" style="margin-top:10px">${esc(FR_MSG)}</p>`:""}
   <p class="sm" style="margin-top:10px">Only a player with 3+ games at QB in VFG can start at QB. ${frCapOn()?"Released players still count against your cap until the season ends.":"The salary cap is off (Settings)."} Tap a starter, then tap anyone else to swap them. Players lose rating out of position (the number shown is their rating at that spot). ATH = no VFG stats yet, plays every spot about the same.</p>`;
}
function frTradeTab(){
  const M = FR.teams[frMyI()], T = FR_TR, others = FR.teams.filter(t=>t.abbr!==FR.my); if (!T.team) T.team = others[0].abbr; const th = FR.teams.find(t=>t.abbr===T.team);
  if (!frTradeOpen()) return `<div class="empty"><h3>${FR.phase==="reg"?"The trade deadline has passed":"Trades are closed"}</h3>${FR.phase==="reg"?`Trades close after week ${FR_DEADLINE}. They open again next season.`:"Trades open again when the next season starts."} You can turn the trade deadline off in Settings.</div>`;
  const list = (t, side) => t.players.slice().sort((a,b)=>b.r-a.r).map(p=>`<button type="button" class="frpl${T[side]===p.id?" sel":""}" data-fr="tp" data-side="${side}" data-k="${p.id}"><i>${frQBok(p)?"QB":p.all[0]}</i><b>${esc(frNm(p))}</b><span class="sm">${Object.values(t.depth).includes(p.id)?"starter":"bench"} · age ${p.age||"?"} · ${p.yrs||1}y · $${p.sal||1}M</span><em>${p.r}</em></button>`).join("");
  return `<div class="frtabs sm2">${others.map(t=>`<button type="button" class="${t.abbr===T.team?"on":""}" data-fr="tt" data-k="${t.abbr}">${esc(t.abbr)}</button>`).join("")}</div>
   <div class="frros"><div><p class="kk">YOU GIVE</p>${list(M,"mine")}</div><div><p class="kk">YOU GET · ${esc(th.name.toUpperCase())}</p>${list(th,"theirs")}</div></div>
   <div class="frbtns"><button class="gbtn" type="button" data-fr="trade" ${T.mine&&T.theirs?"":"disabled"}>Propose trade</button></div>${T.msg?`<p class="gmsg" style="margin-top:10px">${esc(T.msg)}</p>`:""}
   <p class="sm">1-for-1 trades. Trade difficulty: <b>${FR_DIFF[(FR.set||{}).diff]||"Normal"}</b>. ${({easy:"Teams take a slightly lower-rated player back.", normal:"Teams want a player rated at least as high back, more for a starter, and they get pickier the more you trade.", hard:"Teams want a clearly better player back, a lot more for a starter, and get much pickier with every trade."})[(FR.set||{}).diff]||""} ${FR.set&&FR.set.deadline===false?"No trade deadline.":`Deadline: after week ${FR_DEADLINE}.`}</p>`;
}
function frFATab(){
  const M = FR.teams[frMyI()], open = FR.phase==="reg" || FR.phase==="off";
  const list = (FR.fa||[]).filter(p=>FR_FAF!=="qb" || frQBok(p)).slice(0, 60);
  return `<div class="box"><p class="kk">FREE AGENCY · CAP ROOM ${frRoomTxt(M).toUpperCase()} · ROSTER ${M.players.length}/${FR_MAX}</p>
    <div class="frtabs sm2" style="margin:6px 0 10px"><button type="button" class="${FR_FAF!=="qb"?"on":""}" data-fr="faf" data-k="all">Everyone</button><button type="button" class="${FR_FAF==="qb"?"on":""}" data-fr="faf" data-k="qb">QBs (3+ games)</button></div>
    ${FR_MSG?`<p class="gmsg" style="margin:0 0 10px">${esc(FR_MSG)}</p>`:""}
    ${list.length?list.map(p=>`<p class="frld"><b>${esc(frNm(p))}${frNm(p)!==p.n?` <small>@${esc(p.n)}</small>`:""}<br><small>${frQBok(p)?`${frQBGames(p)?"QB · "+frQBGames(p)+" games":"rookie QB"}`:esc((p.all||[])[0]||"ATH")} · age ${p.age||"?"}${p.reb?` · ♻ reborn ×${p.reb}`:p.gen?" · rookie":""}${p.prev?" · from "+esc(p.prev.split(" ").pop()):""}${frAccTxt(p.acc)?" · "+esc(frAccTxt(p.acc)):""}</small></b><span style="min-width:auto;font-weight:800">${p.r}</span><span style="min-width:auto;font-weight:600">${p.yrs}y · $${p.sal}M</span>${open?`<button class="gbtn2" type="button" data-fr="sign" data-k="${p.id}" style="min-height:30px" ${p.sal>frRoom(M)||M.players.length>=FR_MAX?"disabled":""}>Sign</button>`:""}</p>`).join(""):`<p class="sm">No free agents here.</p>`}</div>
    <p class="sm" style="margin-top:10px">Free agents are real VFG players (free agents in the league, players on VFG teams outside your 8-team league, VFG QBs with 3+ games), plus each offseason's rookies: retired players reborn at 18 and new players with random usernames. Rookie QBs can start at QB. They sign for what they ask (shown)${frCapOn()?" if you have the cap room":""}. ${open?"":"Free agency opens again in the offseason."}</p>`;
}
function frLeadTab(){
  const L = frLeaders(), cat = (title, flt, val, fmt) => { const l = L.filter(flt).sort((a,b)=>val(b)-val(a)).slice(0,5);
    return `<div class="box"><p class="kk">${title}</p>${l.length?l.map((x,i)=>`<p class="frld${x.t.abbr===FR.my?" my":""}"><span>${i+1}</span>${frBadge(x.t)}<b>${esc(frNm(x.p))}</b><em>${fmt?fmt(x):val(x)}</em></p>`).join(""):`<p class="sm">No games yet.</p>`}</div>`; };
  return `<div class="frwk">${cat("PASSING YARDS",x=>x.s.pos==="QB",x=>x.s.yds||0)}${cat("PASSING TDS",x=>x.s.pos==="QB",x=>x.s.td||0)}${cat("RECEIVING YARDS",x=>["WR","TE"].includes(x.s.pos),x=>x.s.yds||0)}${cat("RECEIVING TDS",x=>["WR","TE"].includes(x.s.pos),x=>x.s.td||0)}${cat("INTERCEPTIONS",x=>x.s.pos==="DB",x=>x.s.int||0)}${cat("SACKS",x=>x.s.pos==="DE",x=>x.s.sk||0)}</div>
   ${FR.draftLog&&FR.season===1?frDraftBoard(FR.draftLog):""}${FR.hist.length?`<div class="box" style="margin-top:14px"><p class="kk">FRANCHISE HISTORY</p>${FR.hist.slice().reverse().map(h=>`<p class="frld"><span>S${h.s}</span><b>${esc(h.rec)} · ${esc(h.po)}${h.mvp?` <small>· MVP ${esc(h.mvp.n)} (${esc(h.mvp.t)})</small>`:""}</b><em>${esc(h.champ)} champs</em></p>${h.aw&&h.aw.list?`<details class="frbox"><summary>Season ${h.s} awards</summary>${frAwardsHTML(h.aw, `SEASON ${h.s} AWARDS`)}</details>`:""}`).join("")}</div>`:""}`;
}
/* settings: salary cap, trade deadline, trade difficulty. Inside a franchise they change that save; on the pick screen they apply to the next new franchise. */
function frSetHTML(S, pre){
  const opt = (k, v, lbl, on) => `<button type="button" class="${on?"on":""}" data-fr="set" data-sk="${k}" data-sv="${v}">${lbl}</button>`;
  return `<div class="frset">
    <p class="frld"><b>Salary cap<small>${S.cap?`$${S.capSize||120}M per team. Contracts, cap room and dead money all count.`:"Off: sign and trade for anyone. Contracts still run out each season."}</small></b><span class="frtabs sm2">${opt("cap",1,"On",S.cap)}${opt("cap",0,"Off",!S.cap)}</span></p>
    ${S.cap?`<p class="frld"><b>Cap size<small>How much each team can spend. A drafted roster of good players usually costs around $100M.</small></b><span class="frtabs sm2">${FR_CAPS.map(c=>opt("capSize",c,`$${c}M`,+S.capSize===c)).join("")}</span></p>`:""}
    <p class="frld"><b>Trade deadline<small>${S.deadline?`Trades close after week ${FR_DEADLINE} of ${FR_WEEKS}.`:"Off: trade any time, playoffs and offseason included."}</small></b><span class="frtabs sm2">${opt("deadline",1,"On",S.deadline)}${opt("deadline",0,"Off",!S.deadline)}</span></p>
    <p class="frld"><b>Random suspensions<small>${S.sus!==false?"Players sometimes get suspended for dumb stuff. Post bail by doing something even dumber.":"Off: nobody gets suspended."}</small></b><span class="frtabs sm2">${opt("sus",1,"On",S.sus!==false)}${opt("sus",0,"Off",S.sus===false)}</span></p>
    <p class="frld"><b>Trade difficulty<small>${({easy:"Teams take a slightly lower-rated player back.", normal:"Teams want a player rated at least as high back, more for starters, pickier the more you trade.", hard:"Teams want clearly better players back and get much pickier with every trade."})[S.diff]}</small></b><span class="frtabs sm2">${Object.entries(FR_DIFF).map(([v,l])=>opt("diff",v,l,S.diff===v)).join("")}</span></p>
  </div>${pre?"":`<p class="sm" style="margin-top:10px">Changes apply to this franchise right away. Season length: ${FR_WEEKS} games, then a 4-team playoff.</p>`}`;
}
function frSetTab(){ return `<div class="box"><p class="kk">FRANCHISE SETTINGS</p>${frSetHTML(frSettings())}</div>`; }
function frDraw(){
  const el = $("#frMain"); if (!el) return; if (!FR) frLoad();
  if (FR && FR.teams.findIndex(t=>t.abbr===FR.my) < 0) FR = null;
  if (!FR) { $("#frHead").innerHTML = ""; el.innerHTML = frPick(); return; }
  const M = FR.teams[frMyI()];
  $("#frHead").innerHTML = `<div class="frhd">${frBadge(M,true)}<div><b>${esc(M.name)}</b><span class="sm">Season ${FR.season} of ${FR_END} · ${M.w}-${M.l} · team rating ${frOvr(M)} · ${frCapTxt(M)}${FR.hist.filter(h=>h.champ===FR.my).length?` · &#127942; ×${FR.hist.filter(h=>h.champ===FR.my).length}`:""}</span></div><button class="gbtn2" type="button" data-fr="reset">New franchise</button></div>
   <div class="frtabs">${[["play","Play"],["table","Standings"],["sched","Schedule"],["roster","Roster"],["fa","Free agency"],["trade","Trades"],["lead","Leaders"],...(FR.hist.length>=3?[["hof","Hall of Fame"]]:[]),["set","Settings"]].map(([k,l])=>`<button type="button" class="${FR_TAB===k?"on":""}" data-fr="tab" data-k="${k}">${l}</button>`).join("")}</div>`;
  el.innerHTML = ({play:frPlayTab, table:frTable, sched:frSched, roster:frRosterTab, fa:frFATab, trade:frTradeTab, lead:frLeadTab, hof:frHofTab, set:frSetTab}[FR_TAB]||frPlayTab)();
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-fr]"); if (!b || !b.closest("#p-franchise")) return; const a = b.dataset.fr, k = b.dataset.k;
  if (a==="pick") { frNew(b.dataset.ab); FR_TAB = "play"; }
  else if (a==="mode") FR_NEWMODE = k;
  else if (a==="dpos") FR_DPOS = k;
  else if (a==="dpick") { if (FR.phase!=="draft" || frOnClock(FR.draft.pick)!==frMyI()) return; const p = FR.draft.pool.find(x=>x.id===k); if (p && frDraftTake(p)) frDraftRun(); frSave(); }
  else if (a==="dauto1") { if (FR.phase!=="draft" || frOnClock(FR.draft.pick)!==frMyI()) return; const p = frCPUPick(frMyI()); if (p && frDraftTake(p)) frDraftRun(); frSave(); }
  else if (a==="dautoall") { if (FR.phase!=="draft") return; frDraftRun(true); frSave(); }
  else if (a==="tab") { FR_TAB = k; FR_SEL = null; FR_MSG = ""; }
  else if (a==="sign") frSign(k);
  else if (a==="rel") { if (!confirmReset(b, "Tap again to release")) return; frRelease(k); }
  else if (a==="resign" || a==="letgo") frResign(k, a==="resign");
  else if (a==="startss") { frStartSeason(); FR_MSG = ""; }
  else if (a==="faf") FR_FAF = k;
  else if (a==="play") { if (FR.teams[frMyI()].noQB) return; frWeek(); frSave(); }
  else if (a==="simall") { if (FR.teams[frMyI()].noQB) return; while (FR.phase==="reg") frWeek(); frSave(); }
  else if (a==="po") { frPORound(); frSave(); }
  else if (a==="bail") { const p = FR.teams[frMyI()].players.find(x=>x.id===k); if (p && p.sus>0) { p.sus = 0; frNews(`💸 You posted bail for ${frNm(p)}. You had to ${p.bail}. He's back.`); frSave(); } }
  else if (a==="rebail") { const p = FR.teams[frMyI()].players.find(x=>x.id===k); if (p && p.sus>0) { let n = p.bail; while (n===p.bail) n = frAny(FR_BAIL); p.bail = n; frSave(); } }
  else if (a==="next") { if (FR.season>=FR_END) return; frNext(); FR_TAB = "play"; }
  else if (a==="reset") { if (!confirmReset(b)) return; FR = null; try { localStorage.removeItem(FR_KEY); } catch(err) {} }
  else if (a==="auto") { frAuto(FR.teams[frMyI()]); frSave(); }
  else if (a==="sel") { const M = FR.teams[frMyI()];
    if (!FR_SEL) FR_SEL = k; else if (FR_SEL===k) FR_SEL = null;
    else { const isSlot = x => M.depth[x]!==undefined, pidOf = x => isSlot(x) ? M.depth[x] : x;
      if (!isSlot(FR_SEL) && !isSlot(k)) FR_SEL = k;
      else { const x = FR_SEL, y = k, px = pidOf(x), py = pidOf(y), P = id => M.players.find(q=>q.id===id);
        if ((x==="QB" && !frQBok(P(py))) || (y==="QB" && !frQBok(P(px)))) { FR_MSG = `${frNm(P(x==="QB"?py:px))} hasn't played 3+ games at QB, so he can't start there.`; FR_SEL = null; }
        else { if (isSlot(x)) M.depth[x] = py; if (isSlot(y)) M.depth[y] = px; FR_SEL = null; FR_MSG = ""; const q = P(M.depth.QB); M.noQB = !(q && frQBok(q)); frSave(); } } } }
  else if (a==="tt") { FR_TR = {mine:FR_TR.mine, theirs:null, team:k, msg:""}; }
  else if (a==="tp") { FR_TR[b.dataset.side] = FR_TR[b.dataset.side]===k ? null : k; FR_TR.msg = ""; }
  else if (a==="trade") frTrade();
  else if (a==="set") { const sk = b.dataset.sk, sv = b.dataset.sv, val = sk==="diff" ? sv : sk==="capSize" ? +sv : sv==="1";
    const S = FR ? frSettings() : (FR_NEWSET = Object.assign({cap:true, deadline:true, diff:"normal", capSize:120}, FR_NEWSET||{})); S[sk] = val;
    if (FR) { if (sk==="cap" && val) FR.dead = FR.dead || {}; FR_TR.msg = ""; frSave(); }
    if (!FR) { const d = b.closest("details"); frDraw(); const nd = $("#frMain details"); if (d && nd) nd.open = true; return; } }
  else if (a==="party") { const M = FR.teams[frMyI()]; frConfetti(M && M.color); }
  frDraw();
  if (FR_PARTY) { FR_PARTY = false; const M = FR.teams[frMyI()]; frConfetti(M && M.color); }
  if (["play","po","simall"].includes(a)) { const l = $("#frLog"); if (l) l.scrollTop = l.scrollHeight; }
});
/* "New franchise" asks twice on the button itself instead of a browser pop-up */
function confirmReset(b, msg){ if (b.dataset.sure) return true; const was = b.textContent; b.dataset.sure = "1"; b.textContent = msg || "Tap again to erase"; setTimeout(()=>{ if (b.isConnected) { delete b.dataset.sure; b.textContent = was; } }, 3000); return false; }
addEventListener("hashchange", () => { if (location.hash==="#franchise") frDraw(); });
setTimeout(() => { if (location.hash==="#franchise") frDraw(); }, 2500);

frDraw();
})();
