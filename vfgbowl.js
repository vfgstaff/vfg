/* VFG Bowl: Retro Bowl-style football with the real VFG league. You play offense, your defense is simulated,
   and between games you run the franchise (stars, contracts, draft, free agency, trades, staff, facilities).
   Loaded by index.html after the main script; uses the helpers it shares in window.VFGX. Saves in this browser. */
(function(){
"use strict";
const X = window.VFGX; if (!X) return;
const {$, esc, key, VFG, ALLTIME, ptsOf, defPos, ovrOf, isQB, knownName, CPU_NAMES} = X;
const SAVE = "vfgBowl", VER = 1;

/* ---------- small helpers ---------- */
const R = Math.random, clamp = (v,a,b)=>v<a?a:v>b?b:v, rnd = (a,b)=>a+R()*(b-a), ri = (a,b)=>Math.floor(rnd(a,b+1));
const pick = a => a[Math.floor(R()*a.length)];
const gauss = () => (R()+R()+R()+R()-2)*1.732;
function hash(s){ let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h,16777619)>>>0; } return h; }
const hr = (s,a,b) => a + (hash(s)%10007)/10007*(b-a);
const sum = a => a.reduce((s,x)=>s+x,0);
const shuffle = a => { for (let i=a.length-1;i>0;i--) { const j = Math.floor(R()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; };

/* ---------- positions and attributes (Retro Bowl's set) ---------- */
const POS = ["QB","RB","WR","TE","OL","DL","LB","DB","K"];
const POSN = {QB:"Quarterback",RB:"Running back",WR:"Wide receiver",TE:"Tight end",OL:"Offensive lineman",DL:"Defensive lineman",LB:"Linebacker",DB:"Defensive back",K:"Kicker"};
const ATTR = {QB:["acc","str","sta","spd"], RB:["spd","str","cat","sta"], WR:["spd","cat","sta","str"], TE:["str","cat","sta","spd"],
  OL:["str","sta","blk"], DL:["str","tkl","spd"], LB:["spd","str","tkl"], DB:["spd","tkl","sta"], K:["leg","kac"]};
const ANAME = {acc:"Accuracy",str:"Strength",sta:"Stamina",spd:"Speed",cat:"Catching",blk:"Blocking",tkl:"Tackling",leg:"Kick power",kac:"Kick accuracy"};
const isOff = p => ["QB","RB","WR","TE","OL"].includes(p), isDef = p => ["DL","LB","DB"].includes(p);
const TRAITS = {
  "Scout":"+2 scouting reports every draft",
  "Motivator":"Morale rises faster after wins and drops slower after losses",
  "Talent Spotter":"Shows the potential of free agents and draft prospects",
  "Experience":"Players earn 25% more experience",
  "Fan Favorite":"Fans are happier every week",
  "Likeable":"Players are more willing to sign extensions",
  "Physical":"Players recover condition faster"};
const DIFF = {easy:"Easy", med:"Medium", hard:"Hard", ext:"Extreme", dyn:"Dynamic"};
const DIFFTXT = {easy:"Most forgiving. Good for learning the controls.", med:"A balanced challenge.", hard:"Tighter throws and better defenders.",
  ext:"Very hard. Every throw has to be on the money.", dyn:"Gets harder as you win and easier as you lose."};
const FAC = {stadium:["Stadium","Keeps the fans happy"], training:["Training facilities","Players gain experience faster"], rehab:["Rehab facilities","Players recover condition and come back from injury faster"]};
const TRAIN = {light:["Light","Less experience, more recovery, better morale"], normal:["Normal","A balance of development and recovery"], hard:["Hard","More experience, but more fatigue and injury risk"]};
const QLEN = 240, DEADLINE = 8;

/* ---------- ratings from the site (the same sources as franchise mode) ---------- */
let RT = null;
function realRate(name, user){
  if (!RT) { RT = new Map(); const PM = {QBs:"QB",WRs:"WR",TEs:"TE",OLs:"OL",DEFs:"DB",Kickers:"K"};
    for (const [pos,list] of Object.entries(typeof ALLTIME!=="undefined"&&ALLTIME?ALLTIME:{})) { const sp = PM[pos]; if (!sp || !Array.isArray(list)) continue;
      let mx = 1; try { mx = Math.max(1,...list.map(r=>ptsOf(pos,r)||0)); } catch(e) {}
      for (const r of list) { let pts = 0; try { pts = ptsOf(pos,r)||0; } catch(e) {}
        const k = key(r[0]), v = Math.round(62+37*Math.pow(Math.max(0,pts)/mx,.6)), g = +r[2]||0;
        const o = RT.get(k) || {by:{}, qbg:0, kg:0}; RT.set(k, o);
        if (sp==="QB") o.qbg += g; if (sp==="K") { o.kg += g; continue; }
        let p = sp; if (pos==="DEFs") { try { p = defPos(r); } catch(e) { p = "DB"; } } if (p==="DE") p = "DL"; if (!POS.includes(p)) p = "DB";
        if (!o.by[p] || v > o.by[p]) o.by[p] = v; } } }
  const st = RT.get(key(name)) || (user && RT.get(key(user)));
  let o = null; try { o = ovrOf(name) || (user && ovrOf(user)) || null; } catch(e) {}
  let pos = "ATH", best = 0;
  if (st) for (const [p,v] of Object.entries(st.by)) if (v > best) { best = v; pos = p; }
  let q = false; try { q = !!(isQB && (isQB(name) || (user && isQB(user)))); } catch(e) {}
  if (q || (st && st.qbg >= 5)) pos = "QB";
  else if (st && pos==="ATH" && st.kg >= 3) pos = "K";
  const r = o || (best || 62 + hash(name)%12);
  return {r, pos};
}

/* ---------- players ---------- */
let UID = 0;
const newId = () => "b" + Date.now().toString(36) + (UID++).toString(36) + Math.floor(R()*1e4).toString(36);
const avgA = p => { const v = Object.values(p.a); return v.length ? sum(v)/v.length : 1; };
const stars = p => Math.max(.5, Math.round(avgA(p))/2);
const salary = s => Math.max(1, Math.round(s*s*1.1 + s*1.4));
function mkPlayer(o){
  const p = {id:newId(), n:o.n, disp:o.disp||"", dc:o.dc||"", nick:"", pos:o.pos, age:o.age || Math.round(hr(o.n+"age",20,31)),
    a:{}, xp:0, lv:0, cond:100, mor:70, inj:0, rest:false, st:{}, car:{}, rook:!!o.rook, ex:0};
  const base = clamp((o.r-48)/5, 1, 10);
  for (const k of ATTR[p.pos]) p.a[k] = clamp(Math.round(base + (o.rook ? rnd(-1.4,1.4) : hr(o.n+k,-1.4,1.4))), 1, 10);
  const s = stars(p), up = p.age<=22 ? hr(o.n+"pot"+(o.rook?R():""),0.5,2.2) : p.age<=26 ? hr(o.n+"pot",0,1.2) : hr(o.n+"pot",0,.5);
  p.pot = Math.min(5, Math.round((s+up)*2)/2);
  p.sal = o.rook ? Math.max(1, Math.round(salary(s)*.6)) : salary(s);
  p.yrs = o.rook ? 3 : 1 + hash(o.n+"y")%3;
  return p;
}
const nm = p => !p ? "" : (p.nick || (knownName ? knownName(p.n, p.disp, p.dc) : p.n));
/* temporary boosts and drops from morale and condition (the permanent value is p.a) */
function eff(p, k){ let v = p.a[k]||1;
  if (p.mor < 30) v -= 1; else if (p.mor >= 85 && p.cond >= 90) v += 1;
  if (p.cond < 50) v -= 1; if (p.cond < 25) v -= 1;
  return clamp(v, 1, 11); }
const avail = p => p && !p.inj && !p.rest;

/* ---------- coordinators ---------- */
function mkCoach(n, role, seed, o){
  o = o || {};
  const s = o.s || Math.round(hr(n+role+seed,1.5,4.2)*2)/2;
  const tr = o.tr!=null ? o.tr : (hr(n+"tr"+seed,0,1) < .6 ? Object.keys(TRAITS)[hash(n+seed+"t")%7] : "");
  return {n, role, s, tr, disp:o.disp||"", dc:o.dc||""}; }
const cnm = c => c ? (knownName ? knownName(c.n, c.disp, c.dc) : c.n) : "—";
const hireCost = c => Math.round(c.s*c.s*3 + (c.tr?6:0));
const genPip = c => 1.6 + (c ? c.s : 2)*0.95;      /* rating of the non-star players a coordinator puts on the field */

/* ---------- state ---------- */
let B = null;
function save(){ try { localStorage.setItem(SAVE, JSON.stringify(B)); } catch(e) {} }
function load(){ try { const s = JSON.parse(localStorage.getItem(SAVE)||"null"); if (s && s.v===VER) B = s; } catch(e) { B = null; } }
const T = ab => B.teams.find(t=>t.ab===ab);
const me = () => T(B.my);
const capOf = () => (B.set.expCap ? 200 : 150) + (B.capUp||0);
const maxStars = () => B.set.expRoster ? 12 : 10;
const pay = t => sum(t.stars.map(p=>p.sal||0));
const room = t => capOf() - pay(t);
const teamAb = t => t.abbr || t.name.split(" ").pop().slice(0,3).toUpperCase();
function diffLevel(){ const d = B.set.diff; return d==="easy"?0 : d==="med"?1 : d==="hard"?2 : d==="ext"?3 : clamp(B.dyn==null?1:B.dyn,0,3); }

/* ---------- lineup: the best healthy star at each spot, the coordinator's players fill the rest ---------- */
const SLOTS = {QB:1,RB:1,WR:3,TE:1,OL:5,DL:4,LB:2,DB:5,K:1};
function lineup(t){
  const o = {};
  for (const pos of POS) { const l = t.stars.filter(p=>p.pos===pos && avail(p)).sort((a,b)=>avgA(b)-avgA(a));
    o[pos] = []; for (let i=0;i<SLOTS[pos];i++) o[pos].push(l[i] || null); }
  return o;
}
/* a 1-10 value for a spot */
function slotVal(t, p, side){ return p ? avgA(p) + (p.mor<30?-1:0) + (p.cond<50?-1:0) : genPip(side==="off"?t.oc:t.dc); }
const W_OFF = {QB:.3, RB:.1, WR:.1, TE:.08, OL:.042}, W_DEF = {DL:.1, LB:.1, DB:.08};
function unit(t){
  const L = lineup(t); let off = 0, def = 0;
  for (const [pos,w] of Object.entries(W_OFF)) for (const p of L[pos]) off += w*slotVal(t,p,"off");
  for (const [pos,w] of Object.entries(W_DEF)) for (const p of L[pos]) def += w*slotVal(t,p,"def");
  return {off:Math.round(off*10), def:Math.round(def*10), L}; }
const teamStars = t => { const u = unit(t); return Math.max(.5, Math.round(((u.off+u.def)/20))/2); };

/* ---------- new career ---------- */
function fixPositions(list){
  const has = new Set(list.filter(x=>x.pos!=="ATH").map(x=>x.pos));
  const want = ["RB","K","LB","DL","DB","WR","TE","OL"];
  for (const x of list) if (x.pos==="ATH") { const need = want.find(p=>!has.has(p)); x.pos = need || ["RB","LB","WR","DB","DL","TE"][hash(x.n)%6]; has.add(x.pos); }
}
function relPlayer(t, p){ t.stars = t.stars.filter(x=>x!==p); }
function trimCPU(t){
  t.stars.sort((a,b)=>avgA(b)-avgA(a));
  const cut = [];
  while (t.stars.length > maxStars()) cut.push(t.stars.pop());
  while (room(t) < 0 && t.stars.length) { const worst = [...t.stars].sort((a,b)=>(avgA(a)/a.sal)-(avgA(b)/b.sal))[0]; relPlayer(t, worst); cut.push(worst); }
  cut.forEach(p=>{ p.yrs = 1; B.pool.push(p); });
}
function newCareer(myAb, set){
  const src = (VFG.teams||[]).filter(t=>(t.players||[]).length);
  B = {v:VER, season:1, week:0, phase:"reg", my:myAb, set:Object.assign({diff:"med", expCap:false, expRoster:false, train:"normal"}, set||{}),
    teams:[], pool:[], fa:[], cc:40, capUp:0, fans:50, job:60, goal:null, dyn:1, fac:{stadium:3, training:3, rehab:3},
    hist:[], news:[], games:[], picks:[], po:null, off:null, scouts:0, coachPool:[], log:[], trades:0, last:null, offers:[], seen:{} };
  const used = new Set();
  for (const t of src) {
    const raw = t.players.map(p=>{ const r = realRate(p.name, p.user); return {n:p.name, disp:p.display, dc:p.discord, r:r.r, pos:r.pos, role:p.role}; });
    fixPositions(raw);
    const stars_ = raw.map(x=>{ used.add(key(x.n)); return mkPlayer(x); });
    const hc = raw.find(x=>x.role==="HC"), gm = raw.find(x=>x.role==="GM") || raw.find(x=>x.role==="FO");
    const oc = hc ? mkCoach(hc.n,"OC",1,{disp:hc.disp,dc:hc.dc}) : mkCoach(pick(CPU_NAMES)+" "+ri(2,99),"OC",t.name);
    const dc = gm && gm!==hc ? mkCoach(gm.n,"DC",1,{disp:gm.disp,dc:gm.dc}) : mkCoach(pick(CPU_NAMES)+" "+ri(2,99),"DC",t.name+"d");
    B.teams.push({ab:teamAb(t), name:t.name, color:t.color||"#555", stars:stars_, oc, dc, w:0, l:0, t:0, pf:0, pa:0});
  }
  /* the free-agent pool: real VFG free agents and players who've played in VFG but aren't on a roster */
  for (const p of (VFG.free_agents||[])) { if (used.has(key(p.name))) continue; used.add(key(p.name));
    const r = realRate(p.name); fixPositions([r]); const x = mkPlayer({n:p.name, disp:p.display, dc:p.discord, r:r.r, pos:r.pos==="ATH"?["WR","DB","RB","LB","DL","TE","OL"][hash(p.name)%7]:r.pos}); x.yrs = 1+hash(p.name+"fy")%2; B.pool.push(x); }
  /* the contracts players come in with were signed before: each team's payroll is scaled to fit under the cap */
  for (const t of B.teams) { const P = pay(t), lim = capOf()*.9; if (P > lim) { const f = lim/P; t.stars.forEach(p=>p.sal = Math.max(1, Math.floor(p.sal*f))); } }
  B.teams.filter(t=>t.ab!==myAb).forEach(trimCPU);
  /* short-handed computer teams sign real free agents */
  for (const t of B.teams) if (t.ab!==myAb) { let guard = 0; while (t.stars.length < 7 && guard++ < 20) { const p = [...B.pool].filter(x=>x.sal <= room(t)).sort((x,y)=>avgA(y)-avgA(x))[0]; if (!p) break; B.pool = B.pool.filter(x=>x!==p); t.stars.push(p); } }
  /* coordinator market: real VFG staff */
  buildCoachPool();
  B.sched = makeSched(B.teams.map(t=>t.ab));
  noOpenBye();
  makePicks();
  setGoal();
  refreshFA();
  news(`🏈 Welcome to VFG Bowl. You're the new head coach of the ${me().name}.`);
  save();
}
function buildCoachPool(){
  const seen = new Set(B.teams.flatMap(t=>[t.oc,t.dc].map(c=>key(c.n))));
  const cands = [];
  for (const t of (VFG.teams||[])) for (const p of (t.players||[])) if (["FO","GM","HC"].includes(p.role) && !seen.has(key(p.name))) cands.push(p);
  for (const p of (VFG.free_agents||[])) if (cands.length < 40 && !seen.has(key(p.name)) && hash(p.name)%5===0) cands.push(p);
  B.coachPool = shuffle(cands).slice(0,6).map((p,i)=>mkCoach(p.name, i%2?"DC":"OC", B.season+"s"+i, {disp:p.display, dc:p.discord, s:Math.round(rnd(1.5,4.5)*2)/2}));
}
function makeSched(abs){
  const ids = [...abs]; if (ids.length%2) ids.push(null);
  const n = ids.length, wk = [];
  for (let r=0; r<n-1; r++) { const g = [];
    for (let i=0;i<n/2;i++) { const a = ids[i], b = ids[n-1-i]; if (a && b) g.push((r+i)%2 ? {h:a,a:b} : {h:b,a:a}); }
    wk.push(g); ids.splice(1,0,ids.pop()); }
  return shuffle(wk).map(w=>w.map(g=>Object.assign(g,{hs:null,as:null})));
}
function noOpenBye(){ const i = B.sched.findIndex(w=>w.some(g=>g.h===B.my||g.a===B.my)); if (i>0) [B.sched[0], B.sched[i]] = [B.sched[i], B.sched[0]]; }
function makePicks(){ B.picks = []; for (const t of B.teams) for (let r=1;r<=3;r++) B.picks.push({r, from:t.ab, own:t.ab}); }
function setGoal(){
  const rank = [...B.teams].sort((a,b)=>teamStrength(b)-teamStrength(a)).findIndex(t=>t.ab===B.my);
  B.goal = rank<=1 ? {k:"champ", t:"Win the VFG Bowl"} : rank<=4 ? {k:"po", t:"Make the playoffs"} : {k:"wins", n:4, t:"Win at least 4 games"};
}
const teamStrength = t => { const u = unit(t); return u.off + u.def; };
function news(t){ B.news = [{t, s:B.season, w:B.week}, ...(B.news||[])].slice(0,30); }

/* ---------- free agency ---------- */
const faCost = p => Math.max(3, Math.round(stars(p)*stars(p)*2.4));
function refreshFA(){
  B.pool = B.pool.filter(p=>p.age < 36);
  const pool = shuffle([...B.pool]).sort((a,b)=>avgA(b)-avgA(a)+rnd(-2.5,2.5));
  B.fa = pool.slice(0, 8).map(p=>p.id);
}
function signFA(id){
  const t = me(), p = B.pool.find(x=>x.id===id); if (!p) return "That player is gone.";
  const c = faCost(p);
  if (t.stars.length >= maxStars()) return `Your roster is full (${maxStars()} stars). Release someone first.`;
  if (p.sal > room(t)) return `Not enough cap room: he wants $${p.sal}M and you have $${room(t)}M.`;
  if (B.cc < c) return `You need ${c} CC to sign him.`;
  B.cc -= c; B.pool = B.pool.filter(x=>x!==p); B.fa = B.fa.filter(x=>x!==id);
  p.yrs = Math.max(1, p.yrs||1); p.mor = 75; t.stars.push(p);
  news(`✍️ You signed ${nm(p)} (${p.pos}, ${stars(p)}★) for ${c} CC.`); save(); return "";
}
function release(id){
  const t = me(), p = t.stars.find(x=>x.id===id); if (!p) return;
  relPlayer(t, p); p.yrs = 1; p.mor = 50; B.pool.push(p);
  t.stars.forEach(x=>x.mor = clamp(x.mor - (stars(p)>=3.5?4:1), 0, 100));
  news(`👋 You released ${nm(p)}.`); save();
}

/* ---------- player development ---------- */
const canLevel = (p, k) => p.a[k] < 10 && (() => { const a = {...p.a}; a[k]++; return Math.round(sum(Object.values(a))/Object.keys(a).length)/2 <= p.pot; })();
function levelUp(id, k){
  const p = me().stars.find(x=>x.id===id); if (!p || !p.lv || !canLevel(p,k)) return;
  p.a[k]++; p.lv--; if (stars(p) > p.pot) p.pot = stars(p); save(); }
const meetCost = p => 6 + Math.round(stars(p)*3);
function meeting(id){
  const p = me().stars.find(x=>x.id===id); if (!p) return "";
  const c = meetCost(p); if (B.cc < c) return `A player meeting costs ${c} CC.`;
  if (!ATTR[p.pos].some(k=>canLevel(p,k))) return `${nm(p)} is already at his potential.`;
  B.cc -= c; p.lv++; p.mor = clamp(p.mor+6,0,100); save(); return ""; }
const EVT = 12;
function teamEvent(){ if (B.cc < EVT) return `A team event costs ${EVT} CC.`; B.cc -= EVT; me().stars.forEach(p=>p.mor = clamp(p.mor+12,0,100)); news("🍕 Team dinner. Everyone's morale went up."); save(); return ""; }
function trait(tr){ const t = me(); return t.oc.tr===tr || t.dc.tr===tr; }
const facCost = l => 15 + l*6;
function upgradeFac(k){ const l = B.fac[k]; if (l>=10) return "Already maxed."; const c = facCost(l); if (B.cc < c) return `That upgrade costs ${c} CC.`; B.cc -= c; B.fac[k]++; save(); return ""; }
const CAPUP = 100;
function capUp(){ if (B.cc < CAPUP) return `A $25M cap increase costs ${CAPUP} CC.`; B.cc -= CAPUP; B.capUp = (B.capUp||0)+25; news("💰 The owner approved a $25M salary cap increase."); save(); return ""; }

/* ---------- contracts ---------- */
const extCost = p => Math.max(2, Math.round(salary(stars(p))/2));
const willing = p => p.mor >= (trait("Likeable") ? 25 : 40);
function extend(id, yrs){
  const t = me(), p = t.stars.find(x=>x.id===id); if (!p) return "";
  if (!willing(p)) return `${nm(p)} isn't happy enough to talk (morale ${Math.round(p.mor)}). Try a meeting or a team event.`;
  const c = extCost(p), ns = salary(stars(p)) + (p.age<=26?1:0);
  if (B.cc < c) return `An extension costs ${c} CC.`;
  if (ns - p.sal > room(t)) return `His new salary ($${ns}M) doesn't fit under the cap.`;
  B.cc -= c; p.sal = ns; p.yrs = (p.yrs||0) + yrs; p.mor = clamp(p.mor+8,0,100);
  news(`🖊️ ${nm(p)} signed a ${yrs}-year extension at $${ns}M.`); save(); return ""; }

/* ---------- trades ---------- */
function pVal(p){ return stars(p)*10 + (p.age<=25 ? (p.pot-stars(p))*5 : 0) - Math.max(0,p.age-29)*3 - (p.inj?4:0); }
const PICKV = {1:24, 2:13, 3:6};
const tradeOpen = () => B.phase==="off" ? (B.off && B.off.step!=="draft") : (B.phase==="reg" && B.week < DEADLINE);
function tradeEval(give, get){       /* give/get: {p:[ids], k:[pick indexes]} from your view */
  const mt = me();
  const gp = give.p.map(id=>mt.stars.find(x=>x.id===id)).filter(Boolean), gk = give.k.map(i=>B.picks[i]);
  const other = get.t ? T(get.t) : null;
  const tp = other ? get.p.map(id=>other.stars.find(x=>x.id===id)).filter(Boolean) : [], tk = get.k.map(i=>B.picks[i]);
  const vg = sum(gp.map(pVal)) + sum(gk.map(k=>PICKV[k.r])), vt = sum(tp.map(pVal)) + sum(tk.map(k=>PICKV[k.r]));
  const need = [1.0, 1.05, 1.15, 1.25][diffLevel()];
  const capThem = other ? pay(other) - sum(tp.map(p=>p.sal)) + sum(gp.map(p=>p.sal)) <= capOf() : true;
  const capMe = pay(mt) - sum(gp.map(p=>p.sal)) + sum(tp.map(p=>p.sal)) <= capOf();
  const nThem = other ? other.stars.length - tp.length + gp.length : 0, nMe = mt.stars.length - gp.length + tp.length;
  let why = "";
  if (!gp.length && !gk.length) why = "Add something you're giving.";
  else if (!tp.length && !tk.length) why = "Pick what you want back.";
  else if (!capMe) why = "That puts you over the salary cap.";
  else if (nMe > maxStars()) why = "That puts you over the star limit.";
  else if (other && !capThem) why = `That puts the ${other.name} over the cap.`;
  else if (other && nThem > maxStars()) why = `The ${other.name} don't have room for that many stars.`;
  const ok = !why && vg >= vt*need;
  return {ok, why: why || (ok ? "" : "They want more for that."), vg, vt, gp, tp, gk, tk, other};
}
function doTrade(give, get){
  const e = tradeEval(give, get); if (!e.ok) return e.why;
  const mt = me(), o = e.other;
  e.gp.forEach(p=>{ relPlayer(mt,p); if (o) { o.stars.push(p); p.mor = 55; } });
  e.tp.forEach(p=>{ relPlayer(o,p); mt.stars.push(p); p.mor = 60; });
  const to = o ? o.ab : (e.tk[0] && e.tk[0].own);
  e.gk.forEach(k=>k.own = to); e.tk.forEach(k=>k.own = B.my);
  if (!o && e.gp.length) { const tt = T(to); e.gp.forEach(p=>{ tt.stars.push(p); p.mor = 55; }); trimCPU(tt); }
  if (o) trimCPU(o);
  if (e.gp.some(p=>stars(p)>=3.5)) mt.stars.forEach(p=>p.mor = clamp(p.mor-5,0,100));
  if (e.gp.some(p=>stars(p)>=4)) B.fans = clamp(B.fans-4,0,100);
  B.trades++;
  const g = [...e.gp.map(nm), ...e.gk.map(pickTxt)].join(", "), r = [...e.tp.map(nm), ...e.tk.map(pickTxt)].join(", ");
  news(`🔁 Trade with the ${T(to).name}: you sent ${g} for ${r}.`); save(); return "";
}
const pickTxt = k => `${k.from} round ${k.r} pick`;

/* ---------- simulated games (computer vs computer) ---------- */
function simPts(o, d, dl){
  const drives = ri(5,7); let pts = 0;
  for (let i=0;i<drives;i++) { const e = (o-d)/100, x = R();
    const pTD = clamp(.25 + e*.9, .05, .62), pFG = .16;
    if (x < pTD) pts += 6 + (R()<.95?1:0); else if (x < pTD+pFG) pts += 3; }
  return pts; }
function simGame(h, a, po){
  const H = T(h), A = T(a), uh = unit(H), ua = unit(A);
  let hs = simPts(uh.off+2, ua.def), as = simPts(ua.off, uh.def+2);
  if (hs===as) { if (po || R()<.7) { if (R() < .5+(uh.off-ua.off)/200) hs += 3; else as += 3; } }
  simStats(H, hs, as); simStats(A, as, hs);
  return {hs, as}; }
function addSt(p, k, v){ if (!p || !v) return; p.st[k] = (p.st[k]||0) + v; }
function simStats(t, pts, opp){
  const L = lineup(t), qb = L.QB[0], rb = L.RB[0], rec = [...L.WR, ...L.TE, rb].filter(Boolean);
  const pyd = Math.round(120 + pts*7 + rnd(-40,60)), ptd = Math.max(0, Math.round(pts/7*.65 + rnd(-.6,.6)));
  if (qb) { addSt(qb,"py",pyd); addSt(qb,"ptd",ptd); addSt(qb,"pa",ri(18,32)); addSt(qb,"pc",ri(11,22)); addSt(qb,"int",R()<.4?ri(1,2):0); addSt(qb,"gp",1); }
  if (rec.length) { let left = pyd; rec.forEach((p,i)=>{ const y = i===rec.length-1 ? left : Math.round(left*rnd(.25,.55)); left -= y; addSt(p,"rcy",Math.max(0,y)); addSt(p,"rec",ri(1,6)); addSt(p,"gp",1); });
    for (let i=0;i<ptd;i++) addSt(pick(rec),"rctd",1); }
  if (rb) { addSt(rb,"ry",ri(20,90)); addSt(rb,"ra",ri(6,15)); if (R()<pts/45) addSt(rb,"rtd",1); }
  const D = [...L.DL, ...L.LB, ...L.DB].filter(Boolean);
  if (D.length) { const sk = ri(0,3); for (let i=0;i<sk;i++) addSt(pick(D.filter(p=>p.pos!=="DB").concat(D).slice(0,6)),"sk",1);
    if (R() < .45) addSt(pick(D),"dint",1); D.forEach(p=>{ addSt(p,"tk",ri(1,5)); addSt(p,"gp",1); }); }
}

/* ---------- the week ---------- */
const myGame = () => (B.phase==="reg" ? (B.sched[B.week]||[]) : B.phase==="po" ? (B.po.round||[]) : []).find(g=>(g.h===B.my||g.a===B.my) && g.hs==null);
function finishWeek(){
  const games = B.phase==="reg" ? B.sched[B.week] : B.po.round;
  for (const g of games) if (g.hs==null) { const r = simGame(g.h, g.a, B.phase==="po"); g.hs = r.hs; g.as = r.as; if (B.phase==="reg") record(g); }
  B.teams.filter(t=>t.ab!==B.my).forEach(cpuWeek);
  if (!games.some(g=>g.h===B.my||g.a===B.my) && B.phase==="reg") weekly(null);      /* bye week */
  if (B.phase==="reg") { B.week++; refreshFA(); if (B.week >= B.sched.length) startPO(); }
  else nextPORound();
  save();
}
function record(g){
  const H = T(g.h), A = T(g.a); H.pf += g.hs; H.pa += g.as; A.pf += g.as; A.pa += g.hs;
  if (g.hs>g.as) { H.w++; A.l++; } else if (g.as>g.hs) { A.w++; H.l++; } else { H.t++; A.t++; } }
function cpuWeek(t){
  t.stars.forEach(p=>{ if (p.inj) p.inj--; p.cond = clamp(p.cond + 20, 0, 100); if (R()<.02) { p.inj = ri(1,3); } });
}
/* after each of your weeks: condition, injuries, experience, morale, fans */
function weekly(res){
  const t = me(), tr = B.set.train, fac = B.fac;
  const played = res ? res.played : new Set();
  for (const p of t.stars) {
    if (p.inj) { p.inj = Math.max(0, p.inj - 1 - (fac.rehab>=7 && R()<.4 ? 1 : 0)); if (!p.inj) news(`✅ ${nm(p)} is healthy again.`); }
    if (played.has(p.id)) {
      const loss = 10 + (tr==="hard"?8:tr==="light"?-3:2) + (10-(p.a.sta||5))*1.2;
      p.cond = clamp(p.cond - loss, 0, 100);
      const ir = .028 * (p.cond<40?2.2:p.cond<65?1.4:1) * (tr==="hard"?1.5:tr==="light"?.7:1) * (p.age>=31?1.4:1) * (1 - fac.rehab*.05);
      if (R() < ir) { p.inj = Math.max(1, ri(1,4) - (fac.rehab>=6?1:0)); news(`🚑 ${nm(p)} got hurt and is out ${p.inj} week${p.inj>1?"s":""}.`); }
    }
    const rec = (p.rest ? 40 : 16) + fac.rehab*2.2 + (trait("Physical")?8:0) + (tr==="light"?6:tr==="hard"?-4:0);
    p.cond = clamp(p.cond + rec, 0, 100);
    if (p.rest) { p.rest = false; }
    let xp = (tr==="hard"?22:tr==="light"?9:15) * (1 + fac.training*.06) * (trait("Experience")?1.25:1);
    if (res && res.xp[p.id]) xp += res.xp[p.id];
    if (played.has(p.id) || p.rest) xp += 4;
    p.xp += Math.round(xp);
    while (p.xp >= 100) { p.xp -= 100; if (ATTR[p.pos].some(k=>canLevel(p,k))) p.lv++; }
    let dm = 0;
    if (res) dm += res.win ? 5 : res.tie ? 0 : -5;
    if (trait("Motivator")) dm = dm>0 ? dm*1.5 : dm*.5;
    dm += tr==="light"?2:tr==="hard"?-2:0; dm += p.cond>80?1:p.cond<40?-2:0;
    if (p.yrs<=1 && B.phase!=="off") dm -= .5;
    p.mor = clamp(p.mor + dm + (70-p.mor)*.04, 0, 100);
  }
  const target = 25 + B.fac.stadium*6 + (trait("Fan Favorite")?8:0);
  B.fans = clamp(B.fans + (target - B.fans)*.08 + (trait("Fan Favorite")?.5:0), 0, 100);
}
/* the result of a game you played */
function applyGame(g, G){
  const mine = g.h===B.my, my = G.sc[0], op = G.sc[1];
  g.hs = mine ? my : op; g.as = mine ? op : my;
  if (B.phase==="reg") record(g);
  const win = my>op, tie = my===op, po = B.phase==="po";
  let cc = win ? 3 + Math.round(B.fans/25) : tie ? 2 : 1;
  if (win && po) cc += 4;
  if (win && po && B.po.final) cc += 10;
  B.cc += cc;
  B.fans = clamp(B.fans + (win ? (my-op>=14?5:3) : tie ? 0 : -3) + (po&&win?3:0), 0, 100);
  B.job = clamp(B.job + (win?2:tie?0:-2), 0, 100);
  if (B.set.diff==="dyn") B.dyn = clamp((B.dyn==null?1:B.dyn) + (win ? (my-op>=14?.3:.15) : tie ? 0 : -.25), 0, 3);
  /* stats: everything you did on offense, plus the defense's sacks and picks */
  for (const [id,s] of Object.entries(G.st)) { const p = me().stars.find(x=>x.id===id); if (!p) continue; for (const [k,v] of Object.entries(s)) addSt(p,k,v); addSt(p,"gp",1); }
  simStats(T(mine?g.a:g.h), op, my);
  const xp = {}; for (const [id,s] of Object.entries(G.st)) xp[id] = Math.min(40, Math.round((s.py||0)/12 + (s.ry||0)/5 + (s.rcy||0)/5 + ((s.ptd||0)+(s.rtd||0)+(s.rctd||0))*6 + (s.sk||0)*6 + (s.dint||0)*8 + (s.fg||0)*3));
  weekly({played:new Set(G.played), xp, win, tie});
  B.last = {s:B.season, w:B.week, po, opp:mine?g.a:g.h, my, op, cc, log:G.log.slice(-60), box:G.box};
  B.games.push({s:B.season, w:po?"PO":B.week+1, opp:mine?g.a:g.h, home:mine, my, op});
  news(`${win?"✅":tie?"➖":"❌"} ${win?"Beat":tie?"Tied":"Lost to"} the ${T(mine?g.a:g.h).name} ${my}-${op}. +${cc} CC.`);
  finishWeek();
}

/* ---------- playoffs: top 6, seeds 1-2 get a bye, then the VFG Bowl ---------- */
const pct = t => (t.w + t.t*.5) / Math.max(1, t.w+t.l+t.t);
function standings(){ return [...B.teams].sort((a,b)=>(pct(b)-pct(a)) || ((b.pf-b.pa)-(a.pf-a.pa)) || (b.pf-a.pf)); }
function startPO(){
  const s = standings().map(t=>t.ab), n = Math.min(6, s.length - (s.length%2));
  B.phase = "po";
  B.po = {seeds:s.slice(0,n), rd:1, alive:s.slice(0,n), done:[], final:false, champ:null};
  B.po.round = n===6 ? [{h:s[2],a:s[5],hs:null,as:null},{h:s[3],a:s[4],hs:null,as:null}] : pair(s.slice(0,n));
  if (B.po.round.length===1) B.po.final = true;
  const made = B.po.seeds.includes(B.my);
  news(made ? `🎟️ You made the playoffs as the #${B.po.seeds.indexOf(B.my)+1} seed.` : "📺 You missed the playoffs.");
  if (made) { B.job = clamp(B.job+6,0,100); B.fans = clamp(B.fans+4,0,100); }
}
function pair(l){ const o = []; for (let i=0;i<l.length/2;i++) o.push({h:l[i], a:l[l.length-1-i], hs:null, as:null}); return o; }
function nextPORound(){
  const P = B.po; P.done.push(P.round.map(g=>({...g})));
  const losers = P.round.map(g=>g.hs>g.as?g.a:g.h); P.alive = P.alive.filter(a=>!losers.includes(a));
  if (P.final) { P.champ = P.alive[0]; endSeason(); return; }
  P.rd++;
  const left = P.seeds.filter(s=>P.alive.includes(s));
  P.round = pair(left); P.final = P.round.length===1;
}

/* ---------- end of season and the offseason ---------- */
function awardScore(p){ const s = p.st;
  return (s.py||0)/25 + (s.ptd||0)*4 - (s.int||0)*2 + (s.ry||0)/10 + (s.rtd||0)*6 + (s.rcy||0)/10 + (s.rctd||0)*6 + (s.sk||0)*5 + (s.dint||0)*6 + (s.tk||0)*.4; }
function endSeason(){
  const P = B.po, t = me(), champ = P.champ===B.my;
  const all = B.teams.flatMap(tm=>tm.stars.map(p=>({p,t:tm})));
  const best = f => all.filter(f).sort((a,b)=>awardScore(b.p)*(.6+pct(b.t)) - awardScore(a.p)*(.6+pct(a.t)))[0];
  const mvp = best(()=>true), opoy = best(x=>isOff(x.p.pos) && x!==mvp), dpoy = best(x=>isDef(x.p.pos));
  const aw = [["MVP",mvp],["OPOY",opoy],["DPOY",dpoy]].filter(a=>a[1]).map(([k,x])=>({k, n:nm(x.p), ab:x.t.ab, pos:x.p.pos}));
  const madePO = P.seeds.includes(B.my), wins = t.w;
  const g = B.goal, met = g.k==="champ" ? champ : g.k==="po" ? madePO : wins >= g.n;
  const dj = (met ? 25 : -30) + (champ ? 40 : 0);
  B.job = clamp(B.job + dj, 0, 100);
  if (champ) { B.cc += 10; B.fans = clamp(B.fans+10,0,100); }
  const finish = champ ? "Won the VFG Bowl" : !madePO ? "Missed the playoffs" : P.alive.length && P.final ? "Lost in the VFG Bowl" : "Lost in the playoffs";
  B.hist.unshift({s:B.season, rec:`${t.w}-${t.l}${t.t?"-"+t.t:""}`, finish, champ:P.champ, aw, goal:g.t, met});
  B.phase = "off";
  B.off = {step:"review", aw, met, champ, dj, ret:[], exp:[], offers:[]};
  /* career stats roll over */
  for (const tm of B.teams) for (const p of tm.stars) { for (const [k,v] of Object.entries(p.st)) p.car[k] = (p.car[k]||0)+v; }
  /* aging, retirement, facilities wear down */
  for (const tm of B.teams) for (const p of [...tm.stars]) {
    p.age++;
    if (p.age >= 30) { for (const k of ATTR[p.pos]) if (R() < (p.age-29)*.12) p.a[k] = Math.max(1, p.a[k]-1); }
    else if (p.age <= 24 && tm.ab!==B.my) { const k = pick(ATTR[p.pos]); if (canLevel(p,k)) p.a[k]++; }
    const rp = p.age >= 36 ? 1 : p.age >= 32 ? (p.age-31)*.2 : 0;
    if (R() < rp) { relPlayer(tm,p); if (tm.ab===B.my) B.off.ret.push(nm(p)); }
  }
  B.pool.forEach(p=>p.age++);
  for (const k of Object.keys(B.fac)) if (R() < .6) B.fac[k] = Math.max(1, B.fac[k]-1);
  if (B.off.ret.length) news(`🎓 Retired: ${B.off.ret.join(", ")}.`);
  news(champ ? `🏆 ${t.name} won the VFG Bowl!` : `🏆 The ${T(P.champ).name} won the VFG Bowl.`);
  /* job offers: you're fired if the owner has had enough; a winner gets calls from other teams */
  const others = standings().filter(x=>x.ab!==B.my);
  if (B.job <= 0) B.off.fired = true;
  if (B.job <= 0 || champ || (madePO && R()<.35)) B.off.offers = shuffle(B.job<=0 ? others.slice(-5) : others.slice(0,7)).slice(0, B.job<=0?3:2).map(x=>x.ab);
  save();
}
/* contracts expire after the review */
function toResign(){
  B.off.step = "resign";
  for (const tm of B.teams) for (const p of [...tm.stars]) { p.yrs--; if (p.yrs <= 0) { if (tm.ab===B.my) { p.yrs = 0; }
      else if (R() < .7) { p.yrs = ri(1,3); p.sal = salary(stars(p)); } else { relPlayer(tm,p); p.yrs = 1; B.pool.push(p); } } }
  B.teams.filter(t=>t.ab!==B.my).forEach(trimCPU);
  save();
}
function resign(id, yrs, yes){
  const t = me(), p = t.stars.find(x=>x.id===id); if (!p) return "";
  if (!yes) { relPlayer(t,p); p.yrs = 1; B.pool.push(p); news(`👋 ${nm(p)} left in free agency.`); save(); return ""; }
  if (!willing(p)) return `${nm(p)} won't re-sign (morale ${Math.round(p.mor)}).`;
  const c = extCost(p), ns = salary(stars(p));
  if (B.cc < c) return `Re-signing him costs ${c} CC.`;
  if (ns - p.sal > room(t)) return `His new salary ($${ns}M) doesn't fit under the cap.`;
  B.cc -= c; p.sal = ns; p.yrs = yrs; p.mor = clamp(p.mor+6,0,100); news(`🖊️ Re-signed ${nm(p)} for ${yrs} years at $${ns}M.`); save(); return ""; }
function leaveResign(){ for (const p of [...me().stars]) if (p.yrs <= 0) resign(p.id, 0, false); startDraft(); }

/* ---------- the draft: 3 rounds, worst record picks first ---------- */
const PASSCC = {1:12, 2:7, 3:4};
function startDraft(){
  B.off.step = "draft";
  const order = standings().reverse().map(t=>t.ab);
  const champ = B.po && B.po.champ; if (champ) { const i = order.indexOf(champ); order.splice(i,1); order.push(champ); }
  const used = new Set(B.teams.flatMap(t=>t.stars.flatMap(p=>[key(p.n), key(nm(p))]))); B.pool.forEach(p=>{ used.add(key(p.n)); used.add(key(nm(p))); });
  const kn = n => { try { return key(knownName ? knownName(n) : n); } catch(e) { return key(n); } };
  const names = [];
  for (const [pos,list] of Object.entries(ALLTIME||{})) if (Array.isArray(list)) for (const r of list) if (!used.has(key(r[0])) && !used.has(kn(r[0]))) { used.add(key(r[0])); used.add(kn(r[0])); names.push(r[0]); }
  for (const t of (VFG.teams||[])) for (const p of (t.players||[])) if (!used.has(key(p.name)) && !used.has(kn(p.name))) { used.add(key(p.name)); used.add(kn(p.name)); names.push(p.name); }
  shuffle(names);
  const wantPos = ["QB","RB","WR","WR","TE","OL","DL","DL","LB","DB","DB","K"];
  const pros = [];
  for (let i=0;i<30;i++) { const n = names[i] || `${pick(CPU_NAMES)}${ri(10,999)}`, pos = wantPos[i%wantPos.length];
    const p = mkPlayer({n, r:rnd(56,80), pos, age:ri(19,22), rook:true});
    p.pot = Math.min(5, Math.max(stars(p), Math.round(rnd(stars(p)+.5, stars(p)+3)*2)/2)); p.mor = 75; pros.push(p); }
  const slots = [];
  for (let r=1;r<=3;r++) for (const ab of order) { const k = B.picks.find(x=>x.r===r && x.from===ab); if (k) slots.push({r, from:ab, own:k.own, took:null}); }
  B.dr = {pros, slots, at:0, scout:3 + (trait("Scout")?2:0), seen:{}};
  draftRun();
}
const draftPot = p => trait("Talent Spotter") || (B.dr && B.dr.seen[p.id]);
function draftRun(){
  const D = B.dr;
  while (D.at < D.slots.length && D.slots[D.at].own !== B.my) {
    const s = D.slots[D.at], t = T(s.own);
    const need = POS.filter(pos=>!t.stars.some(p=>p.pos===pos));
    const best = [...D.pros].sort((a,b)=>(b.pot*1.2+stars(b)+(need.includes(b.pos)?1:0)) - (a.pot*1.2+stars(a)+(need.includes(a.pos)?1:0)))[0];
    if (best && t.stars.length < maxStars()) { D.pros = D.pros.filter(x=>x!==best); t.stars.push(best); s.took = {n:nm(best), pos:best.pos}; }
    else s.took = {n:"(passed)"};
    D.at++;
  }
  if (D.at >= D.slots.length) endDraft();
  save();
}
function draftPick(id){
  const D = B.dr, s = D.slots[D.at], t = me(); if (!s || s.own!==B.my) return "";
  if (id==null) { B.cc += PASSCC[s.r]; s.took = {n:`(traded for ${PASSCC[s.r]} CC)`}; D.at++; draftRun(); return ""; }
  const p = D.pros.find(x=>x.id===id); if (!p) return "";
  if (t.stars.length >= maxStars()) return "Your roster is full. Release someone or pass on the pick for CC.";
  if (p.sal > room(t)) return "His rookie deal doesn't fit under your cap.";
  D.pros = D.pros.filter(x=>x!==p); t.stars.push(p); s.took = {n:nm(p), pos:p.pos, me:true};
  news(`🎓 You drafted ${nm(p)} (${p.pos}) in round ${s.r}.`); D.at++; draftRun(); return ""; }
function scout(id){ const D = B.dr; if (!D || D.scout<=0 || D.seen[id]) return; D.scout--; D.seen[id] = 1; save(); }
function endDraft(){
  const D = B.dr; D.pros.forEach(p=>{ p.yrs = 1; p.rook = false; B.pool.push(p); });
  B.off.step = "fa"; B.off.draft = D.slots.filter(s=>s.own===B.my || (s.took&&s.took.me)).map(s=>({r:s.r, took:s.took}));
  B.dr = null; makePicks(); buildCoachPool(); refreshFA();
  /* computer teams restock in free agency */
  for (const t of B.teams) if (t.ab!==B.my) { while (t.stars.length < 8 && B.pool.length) { const p = [...B.pool].sort((a,b)=>avgA(b)-avgA(a))[0]; if (p.sal > room(t)) break; B.pool = B.pool.filter(x=>x!==p); t.stars.push(p); } }
  save();
}
function newSeason(){
  B.season++; B.week = 0; B.phase = "reg"; B.po = null; B.off = null;
  B.teams.forEach(t=>{ t.w = t.l = t.t = t.pf = t.pa = 0; t.stars.forEach(p=>{ p.st = {}; p.cond = 100; p.inj = 0; p.rest = false; p.rook = false; }); });
  B.pool.forEach(p=>{ p.st = {}; });
  B.sched = makeSched(B.teams.map(t=>t.ab)); noOpenBye(); setGoal(); refreshFA();
  news(`📅 Season ${B.season} starts. The owner's goal: ${B.goal.t.toLowerCase()}.`); save();
}
function takeJob(ab){
  B.my = ab; B.job = 55; B.fans = 50; B.goal = null; news(`🤝 You're the new head coach of the ${me().name}.`);
  if (B.off) { B.off.offers = []; B.off.fired = false; } save(); }
/* coordinators */
function hire(i){
  const c = B.coachPool[i]; if (!c) return ""; const cost = hireCost(c);
  if (B.cc < cost) return `Hiring ${cnm(c)} costs ${cost} CC.`;
  const t = me(), old = c.role==="OC" ? t.oc : t.dc;
  B.cc -= cost; if (c.role==="OC") t.oc = c; else t.dc = c;
  B.coachPool.splice(i,1, mkCoach(old.n, old.role, B.season+"r", {disp:old.disp, dc:old.dc, s:old.s, tr:old.tr}));
  t.stars.forEach(p=>p.mor = clamp(p.mor-3,0,100)); B.fans = clamp(B.fans-3,0,100);
  news(`🧑‍💼 You hired ${cnm(c)} as ${c.role==="OC"?"offensive":"defensive"} coordinator and let ${cnm(old)} go.`); save(); return ""; }

/* ===================== ON THE FIELD ===================== */
const FW = 53.3, MID = FW/2;
let G = null;
const DSP = [.9,.97,1.02,1.07], EMUL = [.6,1,1.25,1.55];
const ROUTES = {
  go:[[0,45]], slant:[[0,3],[-9,12]], out:[[0,7],[14,0]], in:[[0,9],[-16,0]], post:[[0,10],[-9,18]], corner:[[0,10],[9,14]],
  curl:[[0,10],[-.6,-2]], comeback:[[0,13],[2,-3]], hitch:[[0,5],[0,-1]], fade:[[2.5,40]],
  flat:[[6,2],[8,0]], seam:[[0,40]], wheel:[[5,2],[0,30]], check:[[1,1.5],[3,3]], drag:[[-2,3],[-20,1]] };
const STOPS = new Set(["curl","comeback","hitch"]);
const RT_WR = ["go","slant","out","in","post","corner","curl","comeback","hitch","fade"], RT_TE = ["seam","out","curl","flat","drag","corner"], RT_RB = ["flat","wheel","check","drag"];
const d2 = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
const glog = (t, sc) => G.log.push({q:G.q, c:Math.max(0,Math.round(G.clock)), t, sc:!!sc});
const fmtC = s => { s = Math.max(0,Math.ceil(s)); return `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`; };
const spot = y => y<50 ? `own ${Math.round(y)}` : y>50 ? `opp ${Math.round(100-y)}` : "50";
const qn = q => q<=4 ? `Q${q}` : q===5 ? "OT" : `${q-4}OT`;
const halfLeft = () => (G.q===1||G.q===3) ? G.clock+QLEN : G.clock;
function stAdd(p, k, v){ if (!p) return; const s = G.st[p.id] || (G.st[p.id] = {}); s[k] = (s[k]||0) + v; }

function startGame(g){
  const opp = g.h===B.my ? g.a : g.h, mt = me(), ot = T(opp);
  G = {g:{h:g.h,a:g.a}, opp, sc:[0,0], q:1, clock:QLEN, to:3, los:25, down:1, togo:10, run:0, poss:"me", state:"pre",
    log:[], st:{}, box:null, lob:false, D:diffLevel(), po:B.phase==="po", final:B.phase==="po" && B.po.final, pat2:false, nextP:null, card:null, msg:null};
  G.myL = lineup(mt); G.opL = lineup(ot); G.myU = unit(mt); G.opU = unit(ot);
  G.played = Object.values(G.myL).flat().filter(Boolean).map(p=>p.id);
  const meFirst = R() < .5; G.recv2 = meFirst ? "opp" : "me";
  glog(`Coin toss: the ${meFirst?mt.name:ot.name} get the ball first.`);
  G.nextP = meFirst ? {who:"me", y:25} : {who:"opp", y:25, why:"kickoff"};
  advance();
}
function saveG(){ try { const c = {...G}; delete c.play; delete c.kick; localStorage.setItem(SAVE+"G", JSON.stringify(c)); } catch(e) {} }
function clearG(){ try { localStorage.removeItem(SAVE+"G"); } catch(e) {} }
function resumeG(){ try { const c = JSON.parse(localStorage.getItem(SAVE+"G")||"null"); if (!c || !B) return false; const g = myGame(); if (!g || g.h!==c.g.h || g.a!==c.g.a) { clearG(); return false; }
  G = c; G.myL = lineup(me()); G.opL = lineup(T(G.opp));
  if (["live","post","kick"].includes(G.state)) G.state = "pre";
  if (G.state==="pre") setupPlay(); return true; } catch(e) { return false; } }

/* ---------- drives ---------- */
function driveStart(y){
  G.poss = "me"; G.los = clamp(y,1,99); G.down = 1; G.togo = Math.min(10, 100-G.los); G.run = 0; G.pat2 = false;
  glog(`${me().ab} ball at the ${spot(G.los)}.`);
  G.state = "pre"; setupPlay(); saveG(); ui();
}
function consume(s){ while (s>0 && G.clock>0) { const t = Math.min(s, G.clock); G.clock -= t; s -= t; if (G.clock<=0 && (G.q===1||G.q===3)) { glog(`End of ${qn(G.q)}.`); G.q++; G.clock = QLEN; } } }
function advance(){
  if (G.clock <= 0 && endPeriod()) { ui(); return; }
  const n = G.nextP; G.nextP = null;
  if (!n || n.who==="me") { if (n && n.cont) { G.state = "pre"; setupPlay(); saveG(); ui(); } else driveStart(n ? n.y : 25); }
  else oppDrive(n.y, n.why);
}
function endPeriod(){
  const q = G.q;
  if (q===1 || q===3) { glog(`End of ${qn(q)}.`); G.q++; G.clock = QLEN; return false; }
  if (q===2) { glog("Halftime."); G.q = 3; G.clock = QLEN; G.to = 3; G.nextP = {who:G.recv2, y:25, why:"kickoff"};
    G.state = "card"; G.card = {h:"HALFTIME", l:[`${me().ab} ${G.sc[0]} - ${G.sc[1]} ${T(G.opp).ab}`, `The ${G.recv2==="me"?me().name:T(G.opp).name} get the ball to start the second half.`]}; saveG(); return true; }
  if (G.sc[0]!==G.sc[1] || (q>=5 && !G.po)) { finish(); return true; }
  G.q++; G.clock = QLEN; G.to = 2;
  const first = R()<.5 ? "me" : "opp"; G.nextP = first==="me" ? {who:"me", y:25} : {who:"opp", y:25, why:"kickoff"};
  glog(`Tied ${G.sc[0]}-${G.sc[1]}. Overtime!`);
  G.state = "card"; G.card = {h:"OVERTIME", l:[`Tied ${G.sc[0]}-${G.sc[1]}.`, `${G.po?"Playoff overtime: play until someone wins.":"One overtime period. Still tied after it and it's a tie."}`, `Coin toss: the ${first==="me"?me().name:T(G.opp).name} get the ball.`]};
  saveG(); return true;
}
function finish(){ G.state = "final"; glog(`Final: ${me().ab} ${G.sc[0]} - ${G.sc[1]} ${T(G.opp).ab}.`, true); clearG(); }

/* ---------- the other team's drives are simulated (you don't play defense) ---------- */
function oppDrive(sy, why){
  G.poss = "opp"; G.pat2 = false;
  const op = T(G.opp), u = G.opU, mu = G.myU, D = G.D, OL_ = G.opL, ML = G.myL;
  const e = (u.off - mu.def)/100, dist = 100 - sy;
  let pTD = clamp(.28 + e*.9 + (D-1)*.05, .05, .7) * clamp(1.35 - dist/150, .8, 1.3), pFG = dist <= 65 ? .2 : .13, pTO = clamp(.12 - e*.25 - (D-1)*.02, .04, .25);
  const left = halfLeft(), dur = ri(55,175), hurry = dur > left;
  if (hurry) { pTD *= left>60 ? .6 : .3; pFG = left>20 ? pFG*1.3 : .05; pTO *= .6; }
  const x = R(); let res;
  if (x < pTD) res = "td"; else if (x < pTD+pFG) res = R()<.8 ? "fg" : "fgx"; else if (x < pTD+pFG+pTO) res = R()<.62 ? "int" : "fum";
  else if (sy < 12 && R() < .08) res = "safety"; else res = hurry ? "end" : (dist < 48 && R() < .45 ? "downs" : "punt");
  consume(hurry ? left : (res==="td" ? Math.round(dur*.85) : dur));
  const qb = OL_.QB[0] ? nm(OL_.QB[0]) : `the ${op.ab} QB`, recs = [...OL_.WR, ...OL_.TE, ...OL_.RB].filter(Boolean), rb = OL_.RB[0] ? nm(OL_.RB[0]) : "their running back";
  const tgt = recs.length ? nm(pick(recs)) : "a receiver";
  const myD = [...ML.DL, ...ML.LB, ...ML.DB].filter(Boolean), myDB = ML.DB.filter(Boolean), myPR = [...ML.DL, ...ML.LB].filter(Boolean);
  const L = [why==="kickoff" ? `${op.name} ball at their ${Math.round(sy)} after the kickoff.` : `${op.name} ball at the ${op.ab} ${Math.round(sy<=50?sy:100-sy)}${sy>50?" (your side)":""}.`];
  if (myPR.length && R() < .25 + G.myU.def/400) { const s = pick(myPR); stAdd(s,"sk",1); L.push(`${nm(s)} sacks ${qb}.`); }
  let next;
  if (res==="td") { const xp = R() < .95; G.sc[1] += 6 + (xp?1:0);
    L.push(R()<.65 ? `${qb} finds ${tgt} for a ${ri(4,42)}-yard touchdown.` : `${rb} runs it in from ${ri(1,14)} yards out. Touchdown.`);
    if (!xp) L.push("The extra point is no good."); next = {who:"me", y:25}; }
  else if (res==="fg") { G.sc[1] += 3; L.push(`${op.ab} kick a ${ri(24,49)}-yard field goal.`); next = {who:"me", y:25}; }
  else if (res==="fgx") { L.push(`${op.ab} miss a ${ri(38,54)}-yard field goal.`); next = {who:"me", y:ri(25,38)}; }
  else if (res==="int") { const d = myDB.length ? pick(myDB) : (myD.length ? pick(myD) : null); if (d) stAdd(d,"dint",1); L.push(`INTERCEPTED! ${d?nm(d):"Your defense"} picks off ${qb}.`); next = {who:"me", y:ri(20,52)}; }
  else if (res==="fum") { const d = myD.length ? pick(myD) : null; L.push(`FUMBLE! ${d?nm(d)+" forces it and ":""}your defense recovers.`); next = {who:"me", y:ri(25,55)}; }
  else if (res==="safety") { G.sc[0] += 2; L.push(`SAFETY! ${myPR.length?nm(pick(myPR)):"Your defense"} drops ${qb} in the end zone.`); next = {who:"me", y:ri(30,45)}; }
  else if (res==="downs") { L.push(`Your defense stops them on fourth down.`); next = {who:"me", y:clamp(100-(sy+ri(15,40)),10,70)}; }
  else if (res==="punt") { L.push(`Three and out${R()<.5?"":" after a couple of first downs"}. ${op.ab} punt.`); next = {who:"me", y:ri(10,32)}; }
  else { L.push(`${op.ab} run out the clock.`); next = {who:"me", y:25}; }
  myD.forEach(p=>stAdd(p,"tk",R()<.5?ri(1,3):0));
  glog(L.slice(1).join(" "), ["td","fg","safety"].includes(res));
  G.nextP = next; G.state = "card"; G.card = {h:"DEFENSE", l:L, res}; saveG(); ui();
}

/* ---------- a play ---------- */
function ent(o){ return Object.assign({x:0,y:0,vx:0,vy:0,stun:0,cd:0,hist:[],brk:0}, o); }
function attrsOf(p, coach, keys){ const a = {}; for (const k of keys) a[k] = p && p.a[k]!=null ? eff(p,k) : (p ? clamp(Math.round(avgA(p)),1,10) : genPip(coach)); return a; }
function setupPlay(){
  const L = G.los, ML = G.myL, OL_ = G.opL, mt = me(), ot = T(G.opp), D = G.D;
  const off = (k, pos, i, x, y) => { const p = ML[pos][i]; const a = attrsOf(p, mt.oc, ["acc","str","sta","spd","cat","blk"]);
    const base = k==="QB" ? 5.3 : k==="OL" ? 4.6 : k==="TE" ? 5.9 : 6.3;
    return ent({o:true, k, p, a, x, y, sp: base + a.spd*(k==="OL"?.1:.33), nm:p?nm(p):"", num:(hash(k+i+mt.ab)%89)+1}); };
  const def = (k, pos, i, x, y) => { const p = OL_[pos][i]; const a = attrsOf(p, ot.dc, ["spd","tkl","str"]);
    const base = k==="DL" ? 5.0 : k==="LB" ? 5.8 : 6.1;
    return ent({o:false, k, p, a, x, y, sp:(base + a.spd*.31)*DSP[D], nm:p?nm(p):""}); };
  const cy = v => Math.min(v, 109);
  const E = [];
  const qb = off("QB","QB",0,MID,L-5), rb = off("RB","RB",0,MID+2.4,L-5.2);
  E.push(qb, rb);
  for (let i=0;i<5;i++) E.push(off("OL","OL",i,MID-4.4+i*2.2,L-1));
  const te = off("TE","TE",0,MID+6.8,L-1.2), w1 = off("WR","WR",0,5.5,L-1), w2 = off("WR","WR",1,FW-5.5,L-1), w3 = off("WR","WR",2,14,L-1.5);
  E.push(te, w1, w2, w3);
  const dls = [-5.5,-1.9,1.9,5.5].map((dx,i)=>def("DL","DL",i,MID+dx,L+1.3));
  const lb1 = def("LB","LB",0,MID+5,cy(L+5)), lb2 = def("LB","LB",1,MID-2,cy(L+5.5));
  const c1 = def("CB","DB",0,5.5,cy(L+6)), c2 = def("CB","DB",1,FW-5.5,cy(L+6)), c3 = def("CB","DB",2,14,cy(L+5.5));
  const s1 = def("S","DB",3,17,cy(L+14)), s2 = def("S","DB",4,FW-17,cy(L+14));
  E.push(...dls, lb1, lb2, c1, c2, c3, s1, s2);
  /* routes */
  const rt = (r, name) => { const s = r.x > MID ? 1 : -1; let x = r.x, y = r.y; r.pts = ROUTES[name].map(([dx,dy])=>{ x += dx*s; y += dy; return {x:clamp(x,1,FW-1), y:Math.min(y,109.5)}; }); r.rt = name; r.ri = 0; };
  [w1,w2,w3].forEach(r=>rt(r, pick(RT_WR))); rt(te, pick(RT_TE)); rt(rb, pick(RT_RB)); rb.delay = .45;
  /* coverage */
  c1.mark = w1; c2.mark = w2; c3.mark = w3; lb1.mark = te; lb2.mark = rb; s1.zone = 0; s2.zone = 1;
  const ol = E.filter(e=>e.k==="OL");
  dls.forEach((d,i)=>{ d.blk = ol[i<2?i:i+1]; });
  const olA = sum(ol.map(o=>(o.a.blk+o.a.str)/2))/5, dlA = sum(dls.map(d=>(d.a.str+d.a.tkl)/2))/4;
  const pr = clamp(2.5 + (olA-dlA)*.22 - (D-1)*.15 + rnd(-.35,.35), 1.3, 5);
  dls.forEach(d=>{ d.free = pr*rnd(.9,1.4); d.shed = rnd(.7,1.7)*clamp(olA/Math.max(1,dlA),.6,1.6); });
  G.play = {E, qb, rb, t:0, ph:"qb", car:null, ball:null, aim:null, over:null, olA, dlA, ho:false};
  G.cam = G.cam==null ? L-8 : G.cam;
}
function snap(){
  if (G.state!=="pre") return;
  if (G.run>0 && !G.pat2) { consume(G.run); G.run = 0; if (G.clock<=0) { G.nextP = {who:"me", cont:true}; advance(); return; } }
  G.state = "live"; G.msg = null; ui();
}
const isRec = e => e.o && ["WR","TE","RB"].includes(e.k);
function moveTo(e, tx, ty, sp, dt){ const dx = tx-e.x, dy = ty-e.y, d = Math.hypot(dx,dy); if (d < .05) { e.vx = e.vy = 0; return; }
  const v = Math.min(sp, d/dt); e.vx = dx/d*v; e.vy = dy/d*v; e.x += e.vx*dt; e.y += e.vy*dt; }

function step(dt){
  const P = G.play; if (!P || G.state!=="live") return;
  P.t += dt; if (!G.pat2 && G.clock>0) G.clock = Math.max(0, G.clock - dt);
  const {E, qb} = P, D = G.D, L = G.los;
  for (const e of E) { e.hist.push({t:P.t, x:e.x, y:e.y}); if (e.hist.length > 40) e.hist.shift(); if (e.stun>0) e.stun -= dt; if (e.cd>0) e.cd -= dt; }
  const car = P.car, ball = P.ball;
  /* offense */
  for (const e of E) if (e.o) {
    if (e===car) continue;
    const acc = Math.min(1, .45 + P.t*1.3);
    if (e.k==="QB") { if (!car) moveTo(e, MID, L-7, 6, dt); continue; }
    if (e.k==="OL") { const d = E.find(x=>x.blk===e && !x.o); const tgt = car || qb;
      if (d) moveTo(e, d.x + (tgt.x-d.x)*.12, d.y - .9, e.sp, dt); else moveTo(e, e.x, L-2.5, 3, dt); continue; }
    if (car && e!==car) { /* block downfield: drift toward the nearest defender in front of the carrier */
      const t = E.filter(x=>!x.o && x.y > car.y-2).sort((a,b)=>d2(a,e)-d2(b,e))[0]; if (t) moveTo(e, t.x, t.y-.6, e.sp*.8, dt); continue; }
    if (ball && ball.tgt===e) { moveTo(e, ball.x1, ball.y1, e.sp, dt); continue; }
    if (e.delay && P.t < e.delay) continue;
    if (e===P.rb && P.ho) continue;
    if (e.pts) { const w = e.pts[e.ri];
      if (w) { moveTo(e, w.x, w.y, e.sp*acc, dt); if (d2(e,w) < .5) e.ri++; }
      else if (STOPS.has(e.rt)) { e.vx *= .8; e.vy *= .8; e.x += e.vx*dt; e.y += e.vy*dt; }
      else { const a = e.pts[e.pts.length-1], b = e.pts.length>1 ? e.pts[e.pts.length-2] : {x:e.x, y:L}; let dx = a.x-b.x, dy = a.y-b.y; const n = Math.hypot(dx,dy)||1;
        e.x = clamp(e.x + dx/n*e.sp*.9*dt, .8, FW-.8); e.y = Math.min(109.5, e.y + dy/n*e.sp*.9*dt); }
    }
  }
  /* defense */
  for (const d of E) if (!d.o) {
    if (d.stun > 0) continue;
    const target = car || (ball ? null : qb);
    if (d.k==="DL") {
      const free = P.t >= (car && car!==qb ? Math.min(d.free, (P.tc||0) + d.shed) : d.free);
      if (!free) { const ref = car || qb; const b = d.blk; moveTo(d, d.x + (ref.x-d.x)*.03, Math.max(b ? b.y + .9 : d.y, d.y - .7*dt), 1.2, dt); continue; }
      if (ball && !car) { moveTo(d, ball.x1, ball.y1, d.sp*.5, dt); continue; }
      const t = car || qb, lead = car ? Math.min(1, d2(d,t)/d.sp)*.7 : 0; moveTo(d, t.x + t.vx*lead, t.y + t.vy*lead, d.sp, dt); continue;
    }
    if (car) { if (d.react==null) d.react = P.t + clamp(.32 - d.a.spd*.015 - (D-1)*.04, .08, .45);
      if (P.t < d.react) { d.x += d.vx*dt*.5; d.y += d.vy*dt*.5; continue; }
      const lead = Math.min(1, d2(d,car)/d.sp)*.7; moveTo(d, car.x + car.vx*lead, car.y + car.vy*lead, d.sp, dt); continue; }
    if (ball && d.brk && P.t >= d.brk) { moveTo(d, ball.x1, ball.y1, d.sp, dt); continue; }
    if (d.mark) { const m = d.mark;
      if (m.k==="RB" && m.y < L+1.5 && !ball) { moveTo(d, qb.x*.6 + d.x*.4, Math.min(109,L+4.5), d.sp*.7, dt); continue; }
      const lag = clamp(.42 - d.a.spd*.02 - D*.03, .1, .45), h = m.hist.find(s=>s.t >= P.t - lag) || m;
      const cush = Math.max(.7, 5.5 - P.t*2.8);
      moveTo(d, h.x + (MID-h.x)*.04, Math.min(109.5, h.y + cush), d.sp, dt); continue; }
    if (d.zone!=null) { const half = E.filter(r=>isRec(r) && (d.zone ? r.x>=MID : r.x<MID)); const deep = half.sort((a,b)=>b.y-a.y)[0];
      const zx = d.zone ? FW*.72 : FW*.28; const ty = Math.min(109.5, Math.max(L+9, deep ? deep.y+5 : L+12)), tx = deep ? deep.x*.6 + zx*.4 : zx;
      moveTo(d, tx, ty, d.sp*.92, dt); continue; }
  }
  /* the ball in the air */
  if (ball) { ball.t += dt; const s = Math.min(1, ball.t/ball.T); ball.x = ball.x0 + (ball.x1-ball.x0)*s; ball.y = ball.y0 + (ball.y1-ball.y0)*s;
    ball.z = (ball.lob ? 7 : 1.6)*4*s*(1-s) + 1.2;
    if (!ball.lob && s > .45) for (const d of E) if (!d.o && !ball.chk.has(d) && Math.hypot(d.x-ball.x, d.y-ball.y) < .8) { ball.chk.add(d);
      if (R() < .2 + d.a.spd*.012 + (D-1)*.04) return endPlay({k:"int", y:ball.y, by:d});
      if (R() < .35) return endPlay({k:"inc", why:`Batted down by ${d.nm || "the defense"}.`}); }
    if (s >= 1) return landing(); }
  /* the ball carrier */
  if (car) {
    const lat = car.sp*.8; let vy = car.sp*(car.slow>0?.5:1)*Math.min(1,.6+(P.t-(P.tc||0))*1.5), vx;
    if (car.slow>0) car.slow -= dt;
    if (car.dive>0) { car.dive -= dt; vy = 9; vx = car.vx*.3; if (car.dive<=0) return endPlay({k:"tackle", y:car.y, dive:true}); }
    else if (car.juke>0) { car.juke -= dt; vx = car.jd*11; }
    else if (IN.steer!=null) vx = clamp((IN.steer-car.x)*3.2, -lat, lat);
    else if (IN.kx) vx = IN.kx*lat;
    else vx = car.vx*.86;
    if (car.jcd>0) car.jcd -= dt;
    car.vx = vx; car.vy = vy; car.x += vx*dt; car.y += vy*dt;
    if (car.x < 0 || car.x > FW) return endPlay({k:"oob", y:Math.min(car.y,100)});
    if (car.y >= 100) return endPlay({k:"td"});
    for (const d of E) if (!d.o && d.stun<=0 && d.cd<=0 && d2(d,car) < .95) {
      let p = clamp(.6 + (d.a.tkl - (car.a.str||5))*.045 + (D-1)*.05, .25, .95); if (car.juke>0) p *= .3;
      if (R() < p) return endPlay({k:"tackle", y:car.y, by:d});
      d.stun = .7; d.cd = 1.1; car.slow = .2; if (car.p) flash(`Broken tackle! ${car.nm}`);
    }
  } else if (!ball) {
    /* sack */
    for (const d of E) if (!d.o && d.k==="DL" && d.stun<=0 && d.cd<=0 && d2(d,qb) < .95) { if (R() < .9) return endPlay({k:"sack", y:qb.y, by:d}); d.stun = .6; d.cd = 1; }
    if (P.t > 9) return endPlay({k:"sack", y:qb.y});
  }
}
function throwBall(tx, ty){
  const P = G.play; if (!P || P.ph!=="qb" || P.car || P.ball || G.state!=="live") return;
  const qb = P.qb, a = qb.a, D = G.D;
  let dx = tx-qb.x, dy = ty-qb.y, dist = Math.hypot(dx,dy); if (dist < 2) return;
  const mx = 22 + a.str*4.2; if (dist > mx) { dx *= mx/dist; dy *= mx/dist; dist = mx; }
  const press = P.E.some(d=>!d.o && d.k==="DL" && d2(d,qb) < 2.3);
  const sd = (.25 + dist*.035) * (1.25 - a.acc*.075) * EMUL[D] * (press?1.6:1) * (G.lob?1.1:1);
  const x1 = qb.x + dx + gauss()*sd, y1 = qb.y + dy + gauss()*sd*1.2;
  const T_ = G.lob ? .55 + dist/(11 + a.str*.45) : .05 + dist/(17 + a.str);
  const tgt = P.E.filter(isRec).sort((m,n)=>Math.hypot(m.x-x1,m.y-y1)-Math.hypot(n.x-x1,n.y-y1))[0];
  P.ball = {x0:qb.x, y0:qb.y, x1, y1, x:qb.x, y:qb.y, z:1.2, t:0, T:T_, lob:G.lob, tgt: tgt && Math.hypot(tgt.x-x1,tgt.y-y1) < 10 ? tgt : null, chk:new Set(), press};
  for (const d of P.E) if (!d.o && Math.hypot(d.x-x1, d.y-y1) < 16) d.brk = P.t + clamp(.3 + (10-d.a.spd)*.025 - (D-1)*.05 + (D===0?.15:0), .12, .6);
  P.ph = "air"; P.aim = null; stAdd(qb.p,"pa",1); P.pass = {qb:qb.p};
  ui();
}
function landing(){
  const P = G.play, b = P.ball, D = G.D;
  const out = b.x1 < 0 || b.x1 > FW || b.y1 > 110;
  const recs = P.E.filter(isRec).map(e=>({e, d:Math.hypot(e.x-b.x1, e.y-b.y1)})).filter(r=>r.d < 1.25 + r.e.a.cat*.07).sort((a,b)=>a.d-b.d);
  const defs = P.E.filter(e=>!e.o).map(e=>({e, d:Math.hypot(e.x-b.x1, e.y-b.y1)})).filter(r=>r.d < 1.0 + r.e.a.spd*.06).sort((a,b)=>a.d-b.d);
  const r = recs[0], d = defs[0];
  if (out) return endPlay({k:"inc", why:"Out of bounds."});
  if (r && (!d || r.d <= d.d + .35)) {
    const pc = .5 + r.e.a.cat*.045 - (d ? (1.6 - Math.min(1.6, d.d))*.32 : 0) - (D-1)*.03 + (b.lob ? .03 : 0);
    if (R() < pc) { const c = r.e; P.ball = null; P.car = c; P.tc = P.t; P.ph = "run"; P.caught = c; c.vx *= .5;
      stAdd(P.pass.qb,"pc",1); stAdd(c.p,"rec",1);
      if (b.y1 >= 100) return endPlay({k:"td"});
      flash(`Caught by ${c.nm || "#"+c.num}`); ui(); return; }
    if (d && R() < .22 + d.e.a.spd*.02) return endPlay({k:"int", y:b.y1, by:d.e});
    return endPlay({k:"inc", why: d ? `Broken up by ${d.e.nm || "the defender"}.` : `Dropped by ${r.e.nm || "the receiver"}.`});
  }
  if (d) { if (R() < .3 + d.e.a.spd*.035 + (D-1)*.05) return endPlay({k:"int", y:b.y1, by:d.e});
    return endPlay({k:"inc", why:`Broken up by ${d.e.nm || "the defender"}.`}); }
  return endPlay({k:"inc", why:"Incomplete."});
}
function handoff(){
  const P = G.play; if (!P || P.ph!=="qb" || P.car || P.ball || P.t > 1.4 || G.state!=="live") return;
  const rb = P.rb; rb.x = P.qb.x + 1.2; rb.y = P.qb.y + .2; P.car = rb; P.tc = P.t; P.ph = "run"; P.run = rb; P.ho = true; stAdd(rb.p,"ra",1); ui(); }
function scramble(){
  const P = G.play; if (!P || P.ph!=="qb" || P.car || P.ball || G.state!=="live") return;
  P.car = P.qb; P.tc = P.t; P.ph = "run"; P.run = P.qb; stAdd(P.qb.p,"ra",1); ui(); }
function juke(dir){ const c = G && G.play && G.play.car; if (!c || c.jcd>0 || c.dive>0) return; c.juke = .26; c.jd = dir; c.jcd = .55; }
function dive(){ const c = G && G.play && G.play.car; if (!c || c.dive>0) return; c.dive = .3; }
function slow(){ const c = G && G.play && G.play.car; if (c) c.slow = .6; }

function endPlay(r){
  const P = G.play; if (P.over) return; P.over = r; G.state = "post";
  const car = P.car, L = G.los;
  let txt = "";
  if (r.k==="td") { txt = "TOUCHDOWN!"; }
  else if (r.k==="int") txt = "INTERCEPTED!";
  else if (r.k==="sack") txt = "SACKED!";
  else if (r.k==="inc") txt = "INCOMPLETE";
  else if (r.k==="oob") txt = "OUT OF BOUNDS";
  else { const gain = Math.round(r.y - L); txt = gain >= 0 ? `+${gain} YARDS` : `${gain} YARDS`; }
  if ((r.k==="tackle"||r.k==="oob") && Math.round(r.y) >= L + G.togo && !G.pat2 && r.y < 100) txt = "FIRST DOWN!";
  if ((r.k==="tackle"||r.k==="sack") && r.y < 0) txt = "SAFETY!";
  if (r.k==="tackle" && !r.dive && R() < .02 + G.D*.006 - (car && car.a.str||5)*.001) { r.k = "fum"; txt = "FUMBLE!"; }
  if (r.k==="fum" && R() > .55) { r.k = "tackle"; txt = "FUMBLE! You recover."; }
  flash(txt, true);
  P.endAt = performance.now();
  setTimeout(()=>{ if (G && G.play===P) resolve(r); }, 1150);
}
function resolve(r){
  const P = G.play, car = P.car, L = G.los, qbP = P.qb.p, recv = P.caught ? P.caught.p : null, runner = P.run ? P.run.p : null;
  const nm_ = e => e ? (e.nm || `#${e.num}`) : "";
  G.play = null;
  const credit = (yds, td) => { if (recv) { stAdd(qbP,"py",yds); stAdd(recv,"rcy",yds); if (td) { stAdd(qbP,"ptd",1); stAdd(recv,"rctd",1); } }
    else if (runner) { stAdd(runner,"ry",yds); if (td) stAdd(runner,"rtd",1); } };
  const who = recv ? `${nm_(P.qb)} to ${nm_(P.caught)}` : runner ? nm_(car) : "";
  if (G.pat2) {
    G.pat2 = false;
    if (r.k==="td") { G.sc[0] += 2; credit(100-L, false); glog(`Two-point try is GOOD (${who}).`, true); }
    else glog("Two-point try fails.");
    G.nextP = {who:"opp", y:25, why:"kickoff"}; advance(); return;
  }
  if (r.k==="td") { const yds = Math.round(100-L); credit(yds, true); G.sc[0] += 6;
    glog(`TOUCHDOWN! ${recv ? `${nm_(P.qb)} hits ${nm_(P.caught)} for ${yds} yards` : `${who} runs ${yds} yards`}.`, true);
    G.state = "pat"; saveG(); ui(); return; }
  if (r.k==="int") { stAdd(qbP,"int",1); const y = r.y; glog(`Intercepted by ${r.by && r.by.nm || "the defense"} at the ${spot(clamp(y,1,99))}.`);
    G.nextP = {who:"opp", y: y>=100 ? 20 : clamp(100-y,1,99), why:"int"}; advance(); return; }
  if (r.k==="inc") { glog(`Incomplete. ${r.why||""}`.trim()); G.run = 0; return nextDown(L); }
  const y = r.y;
  if (y < 0) { G.sc[1] += 2; glog("Safety. Tackled in your own end zone.", true); G.nextP = {who:"opp", y:ri(35,50), why:"free kick"}; advance(); return; }
  const gain = Math.round(y - L);
  if (r.k==="sack") glog(`${nm_(P.qb)} sacked${r.by&&r.by.nm?` by ${r.by.nm}`:""} for ${gain} yards.`);
  else { credit(gain, false); glog(`${recv ? `${nm_(P.qb)} to ${nm_(P.caught)}` : `${who} run`} for ${gain} yards${r.k==="oob"?" (out of bounds)":""}.`); }
  if (r.k==="fum") { glog("Fumble lost."); G.nextP = {who:"opp", y:clamp(100-y,1,99), why:"fumble"}; advance(); return; }
  const late = (G.q===2||G.q>=4) && G.clock < 120;
  G.run = r.k==="oob" ? 0 : (late && G.sc[0] <= G.sc[1] ? ri(7,12) : ri(17,26));
  nextDown(y);
}
function nextDown(y){
  const L = G.los, nl = clamp(Math.round(y), 1, 99);
  if (nl >= L + G.togo) { G.los = nl; G.down = 1; G.togo = Math.min(10, 100-nl); }
  else { G.down++; G.togo = L + G.togo - nl; G.los = nl;
    if (G.down > 4) { glog("Turnover on downs."); G.nextP = {who:"opp", y:clamp(100-nl,1,99), why:"downs"}; advance(); return; } }
  G.nextP = {who:"me", cont:true}; advance();
}
/* ---------- kicking ---------- */
function kicker(){ const p = G.myL.K[0]; return {p, leg: p ? eff(p,"leg") : genPip(me().oc), kac: p ? eff(p,"kac") : genPip(me().oc)}; }
const maxFG = () => Math.round(36 + kicker().leg*2.6);
const fgDist = () => Math.round(100 - G.los + 17);
function startKick(type){
  const k = kicker(), dist = type==="xp" ? 33 : fgDist();
  if (type==="fg" && dist > maxFG()) return;
  G.kick = {type, dist, ph:R()*6, w:2 + dist/30 + G.D*.35 - k.kac*.06, win:clamp(.3 + k.kac*.035 - Math.max(0,dist-20)*.007 - G.D*.03, .07, .65), res:null};
  G.state = "kick"; G.play = null; ui(); }
function kickNow(){
  const K = G.kick; if (!K || K.res!=null) return;
  const n = Math.sin(K.ph); K.res = Math.abs(n) < K.win; K.n = n;
  const k = kicker();
  stAdd(k.p, K.type==="xp"?"xpa":"fga", 1); if (K.res) stAdd(k.p, K.type==="xp"?"xp":"fg", 1);
  flash(K.res ? "IT'S GOOD!" : "NO GOOD!", true);
  setTimeout(()=>{ if (!G || G.kick!==K) return; G.kick = null;
    if (K.type==="xp") { if (K.res) G.sc[0] += 1; glog(`Extra point ${K.res?"is good":"is no good"}.`, K.res); G.nextP = {who:"opp", y:25, why:"kickoff"}; }
    else { consume(5); if (K.res) { G.sc[0] += 3; glog(`${K.dist}-yard field goal is GOOD.`, true); G.nextP = {who:"opp", y:25, why:"kickoff"}; }
      else { glog(`${K.dist}-yard field goal is no good.`); G.nextP = {who:"opp", y:clamp(100-Math.max(G.los,20),1,80), why:"missed FG"}; } }
    advance(); }, 1200);
  ui(); }
function punt(){
  if (G.state!=="pre" || G.pat2) return;
  if (G.run>0) { consume(G.run); G.run = 0; }
  const k = kicker(), net = Math.round(34 + k.leg*1.7 + rnd(-6,6)), land = G.los + net;
  consume(8);
  const sy = land >= 100 ? 20 : clamp(100-land, 3, 80);
  glog(`Punt: ${land>=100?"touchback":`${net} yards`}.`);
  G.nextP = {who:"opp", y:sy, why:"punt"}; advance(); }
function timeout(){ if (G.state!=="pre" || G.to<=0 || G.run<=0) return; G.to--; G.run = 0; glog(`Timeout, ${me().ab} (${G.to} left).`); flash("TIMEOUT"); ui(); }
function patChoice(two){
  if (G.state!=="pat") return;
  if (two) { G.pat2 = true; G.los = 97; G.down = 1; G.togo = 3; G.state = "pre"; G.run = 0; setupPlay(); ui(); }
  else startKick("xp"); }

/* ===================== DRAWING THE FIELD ===================== */
let CV = null, CX = null, CW = 360, CH = 520, PPY = 6.75, RAF = 0, LAST = 0, MSGT = 0;
const IN = {steer:null, kx:0, aim:null, down:null};
function colorDist(a, b){ const p = c => { c = String(c).replace("#",""); if (c.length===3) c = c.split("").map(x=>x+x).join(""); return [0,2,4].map(i=>parseInt(c.slice(i,i+2),16)||0); };
  const x = p(a), y = p(b); return Math.hypot(x[0]-y[0], x[1]-y[1], x[2]-y[2]); }
function sizeCanvas(){
  if (!CV) return; const w = CV.parentElement.clientWidth || 360;
  CW = w; CH = Math.round(clamp(Math.min(w*1.45, window.innerHeight*.6), 340, 760)); PPY = CW/FW;
  const dpr = Math.min(2, window.devicePixelRatio||1);
  CV.width = Math.round(CW*dpr); CV.height = Math.round(CH*dpr); CV.style.height = CH+"px";
  CX = CV.getContext("2d"); CX.setTransform(dpr,0,0,dpr,0,0); CX.imageSmoothingEnabled = false;
}
const SX = x => x*PPY, SY = y => CH - (y - G.cam)*PPY;
const WX = sx => sx/PPY, WY = sy => G.cam + (CH - sy)/PPY;
function render(dt){
  if (!CX || !G) return;
  const P = G.play, vis = CH/PPY;
  let focus = G.los;
  if (P) { if (P.ball) focus = P.ball.y; else if (P.car) focus = P.car.y; else focus = Math.max(G.los, P.qb.y + 4); }
  if (G.state==="kick") focus = Math.min(104, G.los + 12);
  const tgt = clamp(focus - vis*.36, -11, 111 - vis);
  G.cam = G.cam==null ? tgt : G.cam + (tgt - G.cam)*Math.min(1, dt*5);
  const c = CX, my = me(), op = T(G.opp);
  /* grass */
  c.fillStyle = "#1f6f2c"; c.fillRect(0,0,CW,CH);
  for (let y=Math.floor(G.cam/5)*5; y<G.cam+vis+5; y+=5) { if (y<0||y>=100) continue; c.fillStyle = (y/5)%2 ? "#2b8a3a" : "#278035"; c.fillRect(0, SY(y+5), CW, 5*PPY+1); }
  /* end zones */
  const ez = (y0, col, txt) => { c.fillStyle = col; c.fillRect(0, SY(y0+10), CW, 10*PPY);
    c.save(); c.fillStyle = "rgba(255,255,255,.85)"; c.font = `900 ${Math.round(PPY*5)}px ui-monospace,Menlo,Consolas,monospace`; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(txt, CW/2, SY(y0+5)); c.restore(); };
  ez(-10, my.color, "VFG"); ez(100, op.color, op.ab);
  /* lines */
  c.fillStyle = "rgba(255,255,255,.9)";
  for (let y=0; y<=100; y+=5) { const s = SY(y); if (s<-4||s>CH+4) continue; c.fillRect(0, Math.round(s)-1, CW, y%10===0 ? 2.5 : 1.5); }
  c.fillStyle = "rgba(255,255,255,.75)";
  for (let y=1; y<100; y++) { const s = SY(y); if (s<0||s>CH) continue; c.fillRect(SX(23.6)-3, s, 6, 1); c.fillRect(SX(29.7)-3, s, 6, 1); c.fillRect(2, s, 5, 1); c.fillRect(CW-7, s, 5, 1); }
  c.fillStyle = "rgba(255,255,255,.8)"; c.font = `800 ${Math.round(PPY*1.7)}px ui-monospace,Menlo,Consolas,monospace`; c.textAlign = "center"; c.textBaseline = "middle";
  for (let y=10; y<100; y+=10) { const s = SY(y); if (s<0||s>CH) continue; const n = y<=50 ? y : 100-y; c.fillText(String(n), SX(6.5), s); c.fillText(String(n), SX(FW-6.5), s); }
  /* line of scrimmage and line to gain */
  if (G.state!=="card" && G.state!=="final") {
    c.fillStyle = "#3b82f6"; c.fillRect(0, SY(G.los)-1.5, CW, 3);
    if (!G.pat2 && G.los+G.togo < 100) { c.fillStyle = "#facc15"; c.fillRect(0, SY(G.los+G.togo)-1.5, CW, 3); }
  }
  /* players */
  const opCol = colorDist(my.color, op.color) < 140 ? "#eeeeee" : op.color;
  if (P) {
    for (const e of P.E) drawMan(e, e.o ? my.color : opCol, e===P.car);
    if (G.state==="pre" && G.D===0) { c.save(); c.strokeStyle = "rgba(255,255,255,.35)"; c.setLineDash([3,4]); c.lineWidth = 1.5;
      for (const r of P.E.filter(isRec)) if (r.pts) { c.beginPath(); c.moveTo(SX(r.x),SY(r.y)); r.pts.forEach(p=>c.lineTo(SX(p.x),SY(p.y))); c.stroke(); } c.restore(); }
    /* names over your stars before the snap, and over the ball carrier */
    c.font = "700 10px ui-monospace,Menlo,Consolas,monospace"; c.textAlign = "center"; c.textBaseline = "bottom";
    const lab = (e) => { const t = e.nm || ""; if (!t) return; const x = SX(e.x), y = SY(e.y) - PPY*1.4; c.fillStyle = "rgba(0,0,0,.55)"; const w = c.measureText(t).width + 6; c.fillRect(x-w/2, y-12, w, 13); c.fillStyle = "#fff"; c.fillText(t, x, y); };
    if (G.state==="pre") P.E.filter(e=>e.o && e.p && e.k!=="OL").forEach(lab); else if (P.car) lab(P.car); else if (P.ball && P.ball.tgt) lab(P.ball.tgt);
    /* the ball */
    const b = P.ball; if (b) { c.fillStyle = "rgba(0,0,0,.3)"; c.beginPath(); c.ellipse(SX(b.x), SY(b.y), PPY*.45, PPY*.25, 0, 0, 7); c.fill();
      c.fillStyle = "#8b4a1c"; c.beginPath(); c.ellipse(SX(b.x), SY(b.y) - b.z*PPY*.6, PPY*.42, PPY*.28, -.6, 0, 7); c.fill();
      c.fillStyle = "#fff"; c.fillRect(SX(b.x)-1, SY(b.y)-b.z*PPY*.6-1, 2, 2); }
    /* aiming */
    if (P.aim && P.ph==="qb") { const q = P.qb, t = aimTarget(); if (t) { const col = G.lob ? "#ffd84d" : "#ff5a5a";
      c.save(); c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([4,4]); c.beginPath(); c.moveTo(SX(q.x), SY(q.y));
      const mx = (q.x+t.x)/2, my_ = (q.y+t.y)/2, hgt = (G.lob ? 5 : 1.2)*Math.min(1, Math.hypot(t.x-q.x,t.y-q.y)/25);
      c.quadraticCurveTo(SX(mx), SY(my_) - hgt*PPY*2, SX(t.x), SY(t.y)); c.stroke(); c.setLineDash([]);
      c.beginPath(); c.arc(SX(t.x), SY(t.y), PPY*1.3, 0, 7); c.stroke(); c.beginPath(); c.arc(SX(t.x), SY(t.y), 2.5, 0, 7); c.fillStyle = col; c.fill(); c.restore(); } }
  }
  /* kicking */
  if (G.state==="kick" && G.kick) { const K = G.kick; K.ph += K.res==null ? K.w*dt : 0;
    const gy = SY(100), cx = CW/2, half = PPY*9.25/2*1.6;
    c.fillStyle = "#facc15"; c.fillRect(cx-half, gy-PPY*7, 4, PPY*7); c.fillRect(cx+half-4, gy-PPY*7, 4, PPY*7); c.fillRect(cx-half, gy-PPY*1.6, half*2, 4); c.fillRect(cx-2, gy-PPY*1.6, 4, PPY*1.6+6);
    const bw = Math.min(CW-40, 320), bx = (CW-bw)/2, by = CH-64;
    c.fillStyle = "rgba(0,0,0,.65)"; c.fillRect(bx-8, by-30, bw+16, 56);
    c.fillStyle = "#b91c1c"; c.fillRect(bx, by, bw, 14); c.fillStyle = "#16a34a"; c.fillRect(bx + bw/2*(1-K.win), by, bw*K.win, 14);
    const n = K.res==null ? Math.sin(K.ph) : K.n; c.fillStyle = "#fff"; c.fillRect(bx + bw/2*(1+n) - 2, by-6, 4, 26);
    c.font = "800 12px ui-monospace,Menlo,Consolas,monospace"; c.textAlign = "center"; c.textBaseline = "bottom"; c.fillText(`${K.type==="xp"?"EXTRA POINT":`${K.dist}-YD FIELD GOAL`} · TAP IN THE GREEN`, CW/2, by-10);
  }
}
function drawMan(e, col, car){
  const c = CX, x = Math.round(SX(e.x)), y = Math.round(SY(e.y)), u = Math.max(3, PPY*.55);
  c.fillStyle = "rgba(0,0,0,.28)"; c.fillRect(x-u, y+u*.6, u*2, u*.6);
  c.fillStyle = "#111"; c.fillRect(x-u-1, y-u-1, u*2+2, u*2.2+2);
  c.fillStyle = col; c.fillRect(x-u, y-u, u*2, u*2.2);
  c.fillStyle = e.o ? "#f4d9b8" : "#e8c39e"; c.fillRect(x-u*.55, y-u*1.9, u*1.1, u*.9);
  c.fillStyle = col; c.fillRect(x-u*.7, y-u*2.2, u*1.4, u*.6);
  if (e.stun>0) { c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(x-u, y-u, u*2, u*2.2); }
  if (car) { c.strokeStyle = "#fff"; c.lineWidth = 2; c.strokeRect(x-u-3, y-u*2.4, u*2+6, u*3.6+4);
    c.fillStyle = "#8b4a1c"; c.fillRect(x+u*.4, y-u*.2, u*.9, u*.6); }
}
function aimTarget(){ const P = G.play, a = IN.aim; if (!P || !a) return null; const q = P.qb;
  const dx = (a.x - a.x0)/PPY*2.4, dy = -(a.y - a.y0)/PPY*2.4; if (Math.hypot(dx,dy) < 1.5) return null;
  let tx = q.x + dx, ty = q.y + dy; const mx = 22 + q.a.str*4.2, d = Math.hypot(tx-q.x, ty-q.y); if (d > mx) { tx = q.x + (tx-q.x)*mx/d; ty = q.y + (ty-q.y)*mx/d; }
  return {x:tx, y:ty}; }
function flash(t, big){ if (!G) return; G.msg = {t, big}; MSGT = performance.now(); const m = $("#vbMsg"); if (m) { m.textContent = t; m.className = "vbmsg on" + (big?" big":""); } }
function loop(now){
  RAF = 0; if (!G || !CV || !document.body.contains(CV) || !pageOn()) return;
  const dt = Math.min(.05, (now - (LAST||now))/1000); LAST = now;
  if (G.state==="live") { let s = dt; while (s > 0) { const h = Math.min(.02, s); step(h); s -= h; if (G.state!=="live") break; } }
  render(dt); hud();
  const m = $("#vbMsg"); if (m && m.classList.contains("on") && now - MSGT > 1300) m.classList.remove("on");
  RAF = requestAnimationFrame(loop);
}
function startLoop(){ if (!RAF) { LAST = 0; RAF = requestAnimationFrame(loop); } }

/* ---------- input ---------- */
function bindCanvas(){
  const pos = ev => { const r = CV.getBoundingClientRect(); return {x:ev.clientX - r.left, y:ev.clientY - r.top}; };
  CV.addEventListener("contextmenu", ev=>{ ev.preventDefault(); if (G) { G.lob = !G.lob; ui(); } });
  CV.addEventListener("pointerdown", ev=>{
    if (!G) return; if (ev.button===2) return; const p = pos(ev); CV.setPointerCapture(ev.pointerId);
    IN.down = {x:p.x, y:p.y, t:performance.now()};
    const P = G.play;
    if (G.state==="live" && P && P.ph==="qb" && !P.car) { IN.aim = {x0:p.x, y0:p.y, x:p.x, y:p.y}; P.aim = true; }
    if (G.state==="kick") kickNow();
  });
  CV.addEventListener("pointermove", ev=>{
    if (!G || !IN.down) return; const p = pos(ev);
    if (IN.aim) { IN.aim.x = p.x; IN.aim.y = p.y; return; }
    const P = G.play; if (P && P.car && performance.now() - IN.down.t > 140) IN.steer = WX(p.x);
  });
  const up = ev=>{
    if (!G || !IN.down) { IN.down = null; return; } const p = pos(ev), d = IN.down; IN.down = null; IN.steer = null;
    const dx = p.x-d.x, dy = p.y-d.y, dt = performance.now()-d.t, P = G.play;
    if (IN.aim) { const t = aimTarget(); IN.aim = null; if (P) P.aim = null; if (t && Math.hypot(dx,dy) >= 10) throwBall(t.x, t.y); return; }
    if (G.state==="pre" && Math.hypot(dx,dy) < 12) { snap(); return; }
    if (P && P.car && dt < 320 && Math.hypot(dx,dy) > 22) {
      if (Math.abs(dx) > Math.abs(dy)) juke(dx>0?1:-1); else if (dy < 0) dive(); else slow(); }
  };
  CV.addEventListener("pointerup", up); CV.addEventListener("pointercancel", ()=>{ IN.down = null; IN.steer = null; IN.aim = null; if (G && G.play) G.play.aim = null; });
}
const pageOn = () => location.hash.slice(1)==="bowl";
document.addEventListener("keydown", ev=>{
  if (!G || !pageOn() || /input|select|textarea/i.test((ev.target||{}).tagName||"")) return;
  const k = ev.key, P = G.play;
  if (k===" ") { ev.preventDefault(); if (G.state==="pre") snap(); else if (P && P.car) dive(); else if (G.state==="kick") kickNow(); }
  else if (k==="ArrowLeft"||k==="ArrowRight") { ev.preventDefault(); const d = k==="ArrowLeft"?-1:1; if (P && P.car) { if (!ev.repeat) juke(d); IN.kx = d; } }
  else if (k==="ArrowUp") { ev.preventDefault(); dive(); }
  else if (k==="ArrowDown") { ev.preventDefault(); slow(); }
  else if (k==="l"||k==="L") { G.lob = !G.lob; ui(); }
  else if (k==="h"||k==="H") handoff();
  else if (k==="r"||k==="R") scramble();
  else if (k==="t"||k==="T") timeout();
});
document.addEventListener("keyup", ev=>{ if (ev.key==="ArrowLeft"||ev.key==="ArrowRight") IN.kx = 0; });

/* ===================== SCREENS ===================== */
let TAB = "play", SEL = null, MSG = "", TR = {t:null, gp:[], gk:[], tp:[], tk:[]}, FILTER = "all";
const root = () => $("#vbRoot");
const st = s => { const f = Math.floor(s), h = s-f >= .5; return `<span class="vbst" title="${s} stars">${"★".repeat(f)}${h?"½":""}<i>${"★".repeat(5-f-(h?1:0))}</i></span>`; };
const badge = (t, big) => `<span class="vbb${big?" big":""}" style="background:${esc(t.color)}">${esc(t.ab)}</span>`;
const pips = (v) => `<span class="vbpp">${Array.from({length:10},(_,i)=>`<span class="${i<v?"on":""}"></span>`).join("")}</span>`;
const meter = (v, cls) => `<span class="vbmt ${cls||""}"><span style="width:${clamp(v,0,100)}%"></span></span>`;
const rec = t => `${t.w}-${t.l}${t.t?"-"+t.t:""}`;
function draw(){
  const el = root(); if (!el) return;
  if (!B) { el.innerHTML = newScreen(); return; }
  if (G) { if (!$("#vbCv")) buildGame(); ui(); return; }
  el.innerHTML = hub();
}
function newScreen(){
  const teams = (VFG.teams||[]).filter(t=>(t.players||[]).length);
  if (!teams.length) { setTimeout(()=>{ if (!B) draw(); }, 600); return `<div class="box"><p class="sm">Loading the VFG league…</p></div>`; }
  const sel = NEW.ab || (teams[0] && teamAb(teams[0]));
  return `<div class="box vbnew"><p class="kk">NEW CAREER</p><h3>Pick your franchise</h3><p class="sm">Every team is a real VFG roster. Your stars are the league's players, rated from their OVRs and VFG stats.</p>
  <div class="vbpick">${teams.map(t=>{ const ab = teamAb(t); return `<button type="button" class="${ab===sel?"on":""}" data-a="nab" data-k="${esc(ab)}">${badge({ab, color:t.color||"#555"})}<b>${esc(t.name)}</b><span class="sm">${t.players.length} players</span></button>`; }).join("")}</div>
  <p class="kk" style="margin-top:16px">DIFFICULTY</p><div class="vbseg">${Object.entries(DIFF).map(([k,v])=>`<button type="button" class="${NEW.diff===k?"on":""}" data-a="ndiff" data-k="${k}">${v}</button>`).join("")}</div>
  <p class="sm">${DIFFTXT[NEW.diff]}</p>
  <label class="vbchk"><input type="checkbox" data-a="ncap" ${NEW.expCap?"checked":""}> Expanded salary cap ($200M instead of $150M)</label>
  <label class="vbchk"><input type="checkbox" data-a="nros" ${NEW.expRoster?"checked":""}> Expanded roster (12 star players instead of 10)</label>
  <button class="gbtn" type="button" data-a="start" style="margin-top:14px;width:100%">Start career</button></div>`;
}
const NEW = {ab:null, diff:"med", expCap:false, expRoster:false};
function head(){
  const t = me();
  return `<div class="vbhd">${badge(t,true)}<div><b>${esc(t.name)}</b><span class="sm">Season ${B.season} · ${B.phase==="reg"?`Week ${Math.min(B.week+1,B.sched.length)}`:B.phase==="po"?"Playoffs":"Offseason"} · ${rec(t)} · ${DIFF[B.set.diff]}</span></div>
   <div class="vbcc"><span><i>CC</i><b>${B.cc}</b></span><span><i>CAP</i><b>$${pay(t)}/${capOf()}M</b></span><span><i>FANS</i>${meter(B.fans)}</span><span><i>JOB</i>${meter(B.job, B.job<30?"bad":"")}</span></div></div>
   <div class="frtabs vbtabs">${[["play","Play"],["roster","Roster"],["staff","Staff"],["office","Front office"],["fa","Free agents"],["trade","Trades"],["league","League"],["help","How to play"]].map(([k,l])=>`<button type="button" class="${TAB===k?"on":""}" data-a="tab" data-k="${k}">${l}</button>`).join("")}</div>
   ${MSG?`<p class="vbmsgline">${esc(MSG)}</p>`:""}`;
}
function hub(){
  let body = "";
  try { body = ({play:playTab, roster:rosterTab, staff:staffTab, office:officeTab, fa:faTab, trade:tradeTab, league:leagueTab, help:helpTab}[TAB] || playTab)(); }
  catch(e) { console.error(e); body = `<p class="sm">Something went wrong drawing this tab.</p>`; }
  return head() + body;
}
function rosterIssues(){
  const t = me(), o = [];
  if (t.stars.length > maxStars()) o.push(`You have ${t.stars.length} star players and the limit is ${maxStars()}. Release or trade ${t.stars.length-maxStars()}.`);
  if (room(t) < 0) o.push(`You're $${-room(t)}M over the salary cap. Release or trade players to get under it.`);
  return o;
}
function playTab(){
  if (B.phase==="off") return offTab();
  const g = myGame(), t = me(), iss = rosterIssues();
  let h = !g && iss.length ? `<div class="box" style="margin-bottom:12px">${iss.map(x=>`<p class="vbwarn">${esc(x)}</p>`).join("")}<p class="sm">Fix this before your next game (Roster tab: release; Trades tab: trade).</p></div>` : "";
  if (B.phase==="po" && !B.po.seeds.includes(B.my)) h += `<div class="box"><p class="kk">PLAYOFFS</p><p>You missed the playoffs this year.</p><button class="gbtn" type="button" data-a="simwk">Sim ${B.po.final?"the VFG Bowl":"the next round"}</button></div>`;
  else if (g) {
    const opp = T(g.h===B.my?g.a:g.h), u1 = unit(t), u2 = unit(opp), rd = B.phase==="po" ? (B.po.final ? "THE VFG BOWL" : `PLAYOFFS · ROUND ${B.po.rd}`) : `WEEK ${B.week+1} OF ${B.sched.length}`;
    h += `<div class="box vbnext${B.phase==="po"&&B.po.final?" gold":""}"><p class="kk">${rd} · ${g.h===B.my?"HOME":"AWAY"}</p>
     <div class="frvs"><div>${badge(t,true)}<b>${esc(t.name)}</b><span class="sm">${rec(t)} · OFF ${u1.off} · DEF ${u1.def}</span></div><i>VS</i><div>${badge(opp,true)}<b>${esc(opp.name)}</b><span class="sm">${rec(opp)} · OFF ${u2.off} · DEF ${u2.def}</span></div></div>
     ${iss.map(x=>`<p class="vbwarn">${esc(x)}</p>`).join("")}
     ${G==null && localStorage.getItem(SAVE+"G") ? `<button class="gbtn" type="button" data-a="resume" style="width:100%">Resume game in progress</button>` : `<button class="gbtn" type="button" data-a="play" style="width:100%" ${iss.length?"disabled":""}>Play</button>`}
     <p class="sm" style="margin-top:8px">You play every offensive snap. Your defense is simulated from your defensive stars and your defensive coordinator.</p></div>`;
  } else if (B.phase==="reg") h += `<div class="box"><p class="kk">WEEK ${B.week+1}</p><p>Bye week. Your players rest up.</p><button class="gbtn" type="button" data-a="simwk">Sim the week</button></div>`;
  h += `<div class="box" style="margin-top:12px"><p class="kk">OWNER'S GOAL</p><p><b>${esc(B.goal?B.goal.t:"")}</b></p><p class="sm">Job security ${Math.round(B.job)}/100. Miss the goal and it drops a lot; if it hits zero after the season, you're fired.</p></div>`;
  if (B.last) h += lastGame();
  h += newsBox();
  return h;
}
function lastGame(){
  const L = B.last, o = T(L.opp); if (!o) return "";
  const box = Object.entries(L.box||{}).map(([id,s])=>{ const p = me().stars.find(x=>x.id===id); return p ? [p,s] : null; }).filter(Boolean);
  return `<details class="box frbox" style="margin-top:12px"><summary>Last game: ${L.my>L.op?"W":L.my<L.op?"L":"T"} ${L.my}-${L.op} vs ${esc(o.name)} (+${L.cc} CC)</summary>
   ${box.length?`<h4>Your stars</h4>${box.map(([p,s])=>`<p><i>${p.pos}</i><b>${esc(nm(p))}</b><span>${esc(statLine(p.pos,s))}</span></p>`).join("")}`:""}
   <h4>Play by play</h4><div class="frlog">${L.log.map(x=>`<p class="${x.sc?"sc":""}"><b>${qn(x.q)} ${fmtC(x.c)}</b> ${esc(x.t)}</p>`).join("")}</div></details>`;
}
function statLine(pos, s){
  const o = [];
  if (s.pa) o.push(`${s.pc||0}/${s.pa} ${s.py||0} yds ${s.ptd||0} TD ${s.int||0} INT`);
  if (s.ra) o.push(`${s.ra} car ${s.ry||0} yds${s.rtd?` ${s.rtd} TD`:""}`);
  if (s.rec) o.push(`${s.rec} rec ${s.rcy||0} yds${s.rctd?` ${s.rctd} TD`:""}`);
  if (s.sk) o.push(`${s.sk} sack${s.sk>1?"s":""}`); if (s.dint) o.push(`${s.dint} INT`); if (s.tk) o.push(`${s.tk} tkl`);
  if (s.fga) o.push(`FG ${s.fg||0}/${s.fga}`); if (s.xpa) o.push(`XP ${s.xp||0}/${s.xpa}`);
  return o.join(" · ") || "—";
}
const newsBox = () => (B.news||[]).length ? `<div class="box" style="margin-top:12px"><p class="kk">NEWS</p>${B.news.slice(0,10).map(n=>`<p class="frld" style="display:block">${esc(n.t)}</p>`).join("")}</div>` : "";

/* ---------- offseason ---------- */
function offTab(){
  const O = B.off, t = me();
  if (O.step==="review") {
    const H = B.hist[0];
    return `<div class="box"><p class="kk">SEASON ${H.s} REVIEW</p><h3>${esc(H.finish)} · ${H.rec}</h3>
     <p>Owner's goal: <b>${esc(H.goal)}</b> — ${H.met?"met ✅":"missed ❌"}. Job security ${O.dj>=0?"+":""}${O.dj} → ${Math.round(B.job)}/100.</p>
     <p class="sm">VFG Bowl champion: ${badge(T(H.champ)||{ab:"?",color:"#555"})}${esc((T(H.champ)||{}).name||"")}</p>
     <p class="kk" style="margin-top:12px">AWARDS</p><div class="fraw">${O.aw.map(a=>`<span><i>${a.k}</i>${esc(a.n)} <small>${a.pos} · ${a.ab}</small></span>`).join("")}</div>
     ${O.ret.length?`<p class="sm">Retired from your team: ${esc(O.ret.join(", "))}.</p>`:""}
     ${O.fired?`<p class="vbwarn">The owner fired you. Take one of the offers below or start a new career.</p>`:""}
     ${O.offers.length?`<p class="kk" style="margin-top:12px">JOB OFFERS</p>${O.offers.map(ab=>{ const x = T(ab); return `<p class="frld">${badge(x)}<b>${esc(x.name)}</b><em>${rec(x)}</em><button class="gbtn2" type="button" data-a="job" data-k="${ab}">Take the job</button></p>`; }).join("")}`:""}
     ${O.fired?`<button class="gbtn2" type="button" data-a="reset" style="margin-top:10px">New career</button>`:`<button class="gbtn" type="button" data-a="toresign" style="margin-top:14px;width:100%">Continue to contracts</button>`}</div>` + newsBox();
  }
  if (O.step==="resign") {
    const ex = t.stars.filter(p=>p.yrs<=0);
    return `<div class="box"><p class="kk">EXPIRING CONTRACTS</p>${ex.length?ex.map(p=>`<div class="vbrow"><div>${posTag(p)}<b>${esc(nm(p))}</b> ${st(stars(p))}<span class="sm">Age ${p.age} · morale ${Math.round(p.mor)} · asks $${salary(stars(p))}M · costs ${extCost(p)} CC</span></div>
      <div class="vbbtns">${[1,2,3,4].map(y=>`<button class="gbtn2" type="button" data-a="resign" data-k="${p.id}" data-y="${y}" ${willing(p)?"":"disabled"}>${y} yr</button>`).join("")}<button class="gbtn2" type="button" data-a="letgo" data-k="${p.id}">Let go</button></div></div>`).join("")
      :`<p class="sm">No contracts expiring on your team.</p>`}
     <p class="sm">Players with low morale won't re-sign. Anyone you don't re-sign leaves in free agency.</p>
     <button class="gbtn" type="button" data-a="todraft" style="margin-top:12px;width:100%">Continue to the draft</button></div>`;
  }
  if (O.step==="draft" && B.dr) return draftTab();
  return `<div class="box"><p class="kk">OFFSEASON</p><h3>Get ready for season ${B.season+1}</h3>
   ${(O.draft||[]).length?`<p class="sm">Your draft: ${O.draft.map(d=>`R${d.r} ${esc(d.took?d.took.n:"")}`).join(" · ")}</p>`:""}
   <p>Sign free agents, hire coordinators, upgrade facilities and make trades now. Then start the new season.</p>
   ${rosterIssues().map(x=>`<p class="vbwarn">${esc(x)}</p>`).join("")}
   <div class="vbbtns"><button class="gbtn2" type="button" data-a="tab" data-k="fa">Free agents</button><button class="gbtn2" type="button" data-a="tab" data-k="staff">Staff</button><button class="gbtn2" type="button" data-a="tab" data-k="office">Front office</button><button class="gbtn2" type="button" data-a="tab" data-k="trade">Trades</button></div>
   <button class="gbtn" type="button" data-a="newseason" style="margin-top:12px;width:100%">Start season ${B.season+1}</button></div>` + newsBox();
}
function draftTab(){
  const D = B.dr, s = D.slots[D.at], mine = s && s.own===B.my;
  const pros = [...D.pros].sort((a,b)=>stars(b)-stars(a));
  return `<div class="box"><p class="kk">VFG DRAFT · ROUND ${s?s.r:"-"} · PICK ${D.at+1} OF ${D.slots.length}</p>
   <p>${mine?"<b>You're on the clock.</b>":"Waiting…"} Scouting reports left: <b>${D.scout}</b>${trait("Talent Spotter")?" · your Talent Spotter shows every prospect's potential":""}</p>
   <p class="sm">Scouting reveals a prospect's potential. Or pass and trade the pick for ${PASSCC[s?s.r:3]} CC. Rookie deals are cheap and last 3 years.</p>
   ${mine?`<button class="gbtn2" type="button" data-a="dpass">Pass (+${PASSCC[s.r]} CC)</button>`:""}
   <div style="margin-top:10px">${pros.map(p=>`<div class="vbrow"><div>${posTag(p)}<b>${esc(nm(p))}</b> ${st(stars(p))}<span class="sm">Age ${p.age} · potential ${draftPot(p)?st(p.pot):"<b>?</b>"} · $${p.sal}M · ${ATTR[p.pos].map(k=>`${ANAME[k]} ${p.a[k]}`).join(", ")}</span></div>
     <div class="vbbtns">${!draftPot(p)?`<button class="gbtn2" type="button" data-a="scout" data-k="${p.id}" ${D.scout>0?"":"disabled"}>Scout</button>`:""}${mine?`<button class="gbtn2" type="button" data-a="dpick" data-k="${p.id}">Draft</button>`:""}</div></div>`).join("")}</div></div>
   <div class="box" style="margin-top:12px"><p class="kk">PICKS SO FAR</p>${D.slots.slice(0,D.at).map((x,i)=>`<p class="frld"><span>${i+1}</span>${badge(T(x.own))}<b>${esc(x.took?x.took.n:"")}</b><em>${x.took&&x.took.pos||""}</em></p>`).join("")||`<p class="sm">None yet.</p>`}</div>`;
}
const posTag = p => `<i class="vbpos">${p.pos}</i>`;

/* ---------- roster ---------- */
function rosterTab(){
  const t = me(), ord = p => POS.indexOf(p.pos);
  const list = [...t.stars].sort((a,b)=>ord(a)-ord(b) || avgA(b)-avgA(a));
  const L = lineup(t), starter = new Set(Object.values(L).flat().filter(Boolean).map(p=>p.id));
  const sel = list.find(p=>p.id===SEL);
  return `<div class="box"><div class="vbtop"><p class="kk">STAR PLAYERS · ${t.stars.length}/${maxStars()} · CAP $${pay(t)}/${capOf()}M</p>
    <div class="vbseg sm2">${Object.entries(TRAIN).map(([k,v])=>`<button type="button" class="${B.set.train===k?"on":""}" data-a="train" data-k="${k}" title="${esc(v[1])}">${v[0]} training</button>`).join("")}</div></div>
   <p class="sm">${esc(TRAIN[B.set.train][1])}. Everyone else on the field is a regular player whose rating comes from your coordinators.</p>
   ${rosterIssues().map(x=>`<p class="vbwarn">${esc(x)}</p>`).join("")}
   <div class="vbros">${list.map(p=>`<button type="button" class="vbpl${p.id===SEL?" sel":""}" data-a="sel" data-k="${p.id}">${posTag(p)}<b>${esc(nm(p))}${p.lv?` <small class="up">+${p.lv} LVL</small>`:""}${p.inj?` <small class="dn">INJ ${p.inj}w</small>`:""}${p.rest?` <small>REST</small>`:""}${starter.has(p.id)?"":` <small>bench</small>`}</b>
     ${st(stars(p))}<span class="sm">Age ${p.age} · $${p.sal}M × ${p.yrs}y · cond ${Math.round(p.cond)} · mor ${Math.round(p.mor)}</span></button>`).join("")}</div>
   <button class="gbtn2" type="button" data-a="event" style="margin-top:8px">Team dinner (+12 morale for everyone, ${EVT} CC)</button></div>
   ${sel ? playerCard(sel) : `<p class="sm" style="margin-top:10px">Tap a player to see his attributes, level him up, rest him, extend his contract or release him.</p>`}`;
}
function playerCard(p){
  const s = p.st, c = p.car;
  return `<div class="box vbcard2" style="margin-top:12px"><div class="vbhd">${posTag(p)}<div><b>${esc(nm(p))}</b><span class="sm">${POSN[p.pos]} · age ${p.age} · @${esc(p.n)}</span></div>${st(stars(p))}</div>
   <p class="sm">Potential ${st(p.pot)} · XP ${Math.round(p.xp)}/100 ${meter(p.xp)} ${p.lv?`· <b class="up">${p.lv} level-up${p.lv>1?"s":""} to spend</b>`:""}</p>
   ${ATTR[p.pos].map(k=>`<div class="vbattr"><span>${ANAME[k]}</span>${pips(p.a[k])}<b>${p.a[k]}${eff(p,k)!==p.a[k]?` <small class="${eff(p,k)>p.a[k]?"up":"dn"}">(${eff(p,k)})</small>`:""}</b>${p.lv && canLevel(p,k)?`<button class="gbtn2" type="button" data-a="lvl" data-k="${p.id}" data-y="${k}">+1</button>`:""}</div>`).join("")}
   <div class="vbattr"><span>Condition</span>${meter(p.cond, p.cond<50?"bad":"")}<b>${Math.round(p.cond)}</b></div>
   <div class="vbattr"><span>Morale</span>${meter(p.mor, p.mor<30?"bad":"")}<b>${Math.round(p.mor)}</b></div>
   <p class="sm">Contract: $${p.sal}M for ${p.yrs} more season${p.yrs===1?"":"s"}${p.inj?` · injured, out ${p.inj} week${p.inj>1?"s":""}`:""}.</p>
   <p class="sm">This season: ${esc(statLine(p.pos, s))}${Object.keys(c).length?` · Career: ${esc(statLine(p.pos, c))}`:""}</p>
   <div class="vbbtns">
    <button class="gbtn2" type="button" data-a="meet" data-k="${p.id}">Player meeting (+1 level, ${meetCost(p)} CC)</button>
    <button class="gbtn2" type="button" data-a="rest" data-k="${p.id}">${p.rest?"Don't rest":"Rest next game"}</button>
    ${p.yrs<=1 && B.phase!=="off" ? [1,2,3].map(y=>`<button class="gbtn2" type="button" data-a="ext" data-k="${p.id}" data-y="${y}">Extend ${y} yr (${extCost(p)} CC)</button>`).join("") : ""}
    <button class="gbtn2" type="button" data-a="rename" data-k="${p.id}">Rename</button>
    <button class="gbtn2" type="button" data-a="rel" data-k="${p.id}">Release</button></div></div>`;
}

/* ---------- staff, front office, free agents ---------- */
function coachCard(c, hireI){
  return `<div class="vbrow"><div><i class="vbpos">${c.role}</i><b>${esc(cnm(c))}</b> ${st(c.s)}<span class="sm">${c.tr?`<b>${esc(c.tr)}</b>: ${esc(TRAITS[c.tr])}`:"No special trait"}</span></div>
   ${hireI!=null?`<div class="vbbtns"><button class="gbtn2" type="button" data-a="hire" data-k="${hireI}">Hire (${hireCost(c)} CC)</button></div>`:""}</div>`;
}
function staffTab(){
  const t = me(), u = unit(t);
  return `<div class="box"><p class="kk">YOUR COORDINATORS</p>${coachCard(t.oc)}${coachCard(t.dc)}
   <p class="sm">Coordinators set the rating of every non-star player in their unit. Offense ${u.off} · Defense ${u.def}.</p></div>
   <div class="box" style="margin-top:12px"><p class="kk">AVAILABLE COORDINATORS</p>${B.coachPool.map((c,i)=>coachCard(c,i)).join("")||`<p class="sm">Nobody available right now.</p>`}
   <p class="sm">Hiring replaces your current coordinator in that role. Players and fans don't love staff changes (small morale and fan drop). New coaches show up every offseason.</p></div>`;
}
function officeTab(){
  const t = me(), u = unit(t);
  return `<div class="box"><p class="kk">COACHING CREDITS</p><h3>${B.cc} CC</h3><p class="sm">You earn CC by winning (more when fans are happy) and spend them on free agents, coordinators, facilities, extensions, cap increases and player meetings. Keep some in reserve.</p></div>
   <div class="box" style="margin-top:12px"><p class="kk">FACILITIES</p>${Object.entries(FAC).map(([k,[n,d]])=>`<div class="vbattr"><span>${n}</span>${pips(B.fac[k])}<b>${B.fac[k]}</b>${B.fac[k]<10?`<button class="gbtn2" type="button" data-a="fac" data-k="${k}">Upgrade (${facCost(B.fac[k])} CC)</button>`:""}</div><p class="sm" style="margin:-2px 0 8px">${d}.</p>`).join("")}
   <p class="sm">Facilities wear down a bit every offseason.</p></div>
   <div class="box" style="margin-top:12px"><p class="kk">SALARY CAP</p><p>$${pay(t)}M of $${capOf()}M used · room $${room(t)}M</p><button class="gbtn2" type="button" data-a="capup">Raise the cap by $25M (${CAPUP} CC)</button></div>
   <div class="box" style="margin-top:12px"><p class="kk">FANS AND OWNER</p>
    <div class="vbattr"><span>Fan happiness</span>${meter(B.fans)}<b>${Math.round(B.fans)}</b></div>
    <div class="vbattr"><span>Job security</span>${meter(B.job, B.job<30?"bad":"")}<b>${Math.round(B.job)}</b></div>
    <p class="sm">Owner's goal this season: <b>${esc(B.goal?B.goal.t:"")}</b>. Team rating: offense ${u.off}, defense ${u.def}.</p></div>
   <div class="box" style="margin-top:12px"><p class="kk">SETTINGS</p><div class="vbseg">${Object.entries(DIFF).map(([k,v])=>`<button type="button" class="${B.set.diff===k?"on":""}" data-a="diff" data-k="${k}">${v}</button>`).join("")}</div>
    <p class="sm">${DIFFTXT[B.set.diff]}${B.set.diff==="dyn"?` Current level: ${["Easy","Medium","Hard","Extreme"][Math.round(diffLevel())]}.`:""}</p>
    <label class="vbchk"><input type="checkbox" data-a="scap" ${B.set.expCap?"checked":""}> Expanded salary cap ($200M base)</label>
    <label class="vbchk"><input type="checkbox" data-a="sros" ${B.set.expRoster?"checked":""}> Expanded roster (12 stars)</label>
    <button class="gbtn2" type="button" data-a="reset" style="margin-top:8px">Start a new career</button></div>`;
}
function faTab(){
  const t = me(), list = B.fa.map(id=>B.pool.find(p=>p.id===id)).filter(Boolean), spot_ = trait("Talent Spotter");
  return `<div class="box"><p class="kk">FREE AGENTS · ${B.phase==="off"?"OFFSEASON":"THIS WEEK"}</p><p class="sm">Real VFG free agents and players without a team. Signing costs CC and his salary has to fit under your cap. The list changes every week.</p>
   <p class="sm">You have ${B.cc} CC, $${room(t)}M cap room, ${t.stars.length}/${maxStars()} stars.</p>
   ${list.map(p=>`<div class="vbrow"><div>${posTag(p)}<b>${esc(nm(p))}</b> ${st(stars(p))}<span class="sm">Age ${p.age} · potential ${spot_?st(p.pot):"?"} · $${p.sal}M × ${p.yrs}y · ${ATTR[p.pos].map(k=>`${ANAME[k]} ${p.a[k]}`).join(", ")}</span></div>
    <div class="vbbtns"><button class="gbtn2" type="button" data-a="sign" data-k="${p.id}">Sign (${faCost(p)} CC)</button></div></div>`).join("")||`<p class="sm">No free agents right now.</p>`}</div>`;
}

/* ---------- trades ---------- */
function tradeTab(){
  const open = tradeOpen(), t = me();
  if (!open) return `<div class="box"><p class="kk">TRADES</p><p>${B.phase==="reg"?`The trade deadline has passed (after week ${DEADLINE}). Trading opens again in the offseason.`:B.phase==="po"?"No trades during the playoffs.":"No trades during the draft."}</p></div>`;
  const other = TR.t ? T(TR.t) : null;
  const myPk = B.picks.map((k,i)=>[k,i]).filter(([k])=>k.own===B.my), thPk = other ? B.picks.map((k,i)=>[k,i]).filter(([k])=>k.own===other.ab) : [];
  const ev = other ? tradeEval({p:TR.gp, k:TR.gk}, {t:TR.t, p:TR.tp, k:TR.tk}) : null;
  const chk = (a, id, on, label) => `<label class="vbchk"><input type="checkbox" data-a="${a}" data-k="${id}" ${on?"checked":""}> ${label}</label>`;
  return `<div class="box"><p class="kk">TRADES${B.phase==="reg"?` · DEADLINE AFTER WEEK ${DEADLINE}`:""}</p>
   <p class="sm">Trade star players and draft picks with any team. Trading away a big name hurts morale and fans a little.</p>
   <div class="vbpick sm3">${B.teams.filter(x=>x.ab!==B.my).map(x=>`<button type="button" class="${TR.t===x.ab?"on":""}" data-a="trt" data-k="${x.ab}">${badge(x)}<b>${esc(x.name.split(" ").pop())}</b></button>`).join("")}</div>
   ${other?`<div class="vbtr"><div><p class="kk">YOU GIVE</p>${t.stars.map(p=>chk("trg",p.id,TR.gp.includes(p.id),`${p.pos} ${esc(nm(p))} ${st(stars(p))} <small>$${p.sal}M</small>`)).join("")}${myPk.map(([k,i])=>chk("trgk",i,TR.gk.includes(i),esc(pickTxt(k)))).join("")}</div>
    <div><p class="kk">YOU GET</p>${other.stars.map(p=>chk("trp",p.id,TR.tp.includes(p.id),`${p.pos} ${esc(nm(p))} ${st(stars(p))} <small>$${p.sal}M</small>`)).join("")}${thPk.map(([k,i])=>chk("trpk",i,TR.tk.includes(i),esc(pickTxt(k)))).join("")}</div></div>
    <p class="${ev.ok?"vbok":"vbwarn"}">${ev.ok?`The ${esc(other.name)} would accept this.`:esc(ev.why)}</p>
    <button class="gbtn" type="button" data-a="dotrade" ${ev.ok?"":"disabled"} style="width:100%">Make the trade</button>`:`<p class="sm">Pick a team.</p>`}</div>`;
}

/* ---------- league ---------- */
let LTAB = "stand";
function leagueTab(){
  const tabs = `<div class="frtabs sm2">${[["stand","Standings"],["sched","Schedule"],["lead","Leaders"],["po","Playoffs"],["hist","History"]].map(([k,l])=>`<button type="button" class="${LTAB===k?"on":""}" data-a="ltab" data-k="${k}">${l}</button>`).join("")}</div>`;
  let h = "";
  if (LTAB==="stand") { const s = standings(), cut = Math.min(6, s.length-(s.length%2));
    h = `<div class="box"><table class="vbtb"><thead><tr><th>#</th><th>Team</th><th>W-L</th><th>PF</th><th>PA</th><th>OFF</th><th>DEF</th></tr></thead><tbody>${s.map((t,i)=>{ const u = unit(t); return `<tr class="${t.ab===B.my?"me":""}${i===cut-1?" cut":""}"><td>${i+1}</td><td>${badge(t)}${esc(t.name)}</td><td>${rec(t)}</td><td>${t.pf}</td><td>${t.pa}</td><td>${u.off}</td><td>${u.def}</td></tr>`; }).join("")}</tbody></table><p class="sm">Top ${cut} make the playoffs. Seeds 1 and 2 get a bye.</p></div>`; }
  else if (LTAB==="sched") h = `<div class="box">${B.sched.map((w,i)=>`<p class="kk" style="margin-top:${i?12:0}px">WEEK ${i+1}${i===B.week&&B.phase==="reg"?" · NOW":""}</p>${w.map(g=>`<p class="frg${g.h===B.my||g.a===B.my?" my":""}">${badge(T(g.a))}<span class="${g.as>g.hs?"w":""}">${esc(T(g.a).ab)} ${g.as==null?"":g.as}</span><i>@</i><span class="${g.hs>g.as?"w":""}">${g.hs==null?"":g.hs} ${esc(T(g.h).ab)}</span>${badge(T(g.h))}</p>`).join("")}`).join("")}</div>`;
  else if (LTAB==="lead") { const all = B.teams.flatMap(t=>t.stars.map(p=>({p,t})));
    const cat = (title, k, f) => { const l = all.filter(x=>(x.p.st[k]||0)>0 && (!f||f(x.p))).sort((a,b)=>(b.p.st[k]||0)-(a.p.st[k]||0)).slice(0,5);
      return `<div class="box"><p class="kk">${title}</p>${l.map((x,i)=>`<p class="frld${x.t.ab===B.my?" my":""}"><span>${i+1}</span>${badge(x.t)}<b>${esc(nm(x.p))}</b><em>${x.p.st[k]}</em></p>`).join("")||`<p class="sm">No games yet.</p>`}</div>`; };
    h = `<div class="frwk">${cat("PASSING YARDS","py")}${cat("PASSING TDS","ptd")}${cat("RUSHING YARDS","ry")}${cat("RECEIVING YARDS","rcy")}${cat("RECEIVING TDS","rctd")}${cat("SACKS","sk")}${cat("INTERCEPTIONS","dint")}</div>`; }
  else if (LTAB==="po") { const P = B.po;
    h = P ? `<div class="box">${[...P.done, ...(P.champ?[]:[P.round])].map((r,i)=>`<p class="kk" style="margin-top:${i?12:0}px">${r.length===1?"VFG BOWL":`ROUND ${i+1}`}</p>${r.map(g=>`<p class="frg${g.h===B.my||g.a===B.my?" my":""}">${badge(T(g.a))}<span class="${g.as>g.hs?"w":""}">${esc(T(g.a).ab)} ${g.as==null?"":g.as}</span><i>@</i><span class="${g.hs>g.as?"w":""}">${g.hs==null?"":g.hs} ${esc(T(g.h).ab)}</span>${badge(T(g.h))}</p>`).join("")}`).join("")}
      ${P.champ?`<p class="vbok">🏆 ${esc(T(P.champ).name)} won the VFG Bowl.</p>`:`<p class="sm">Seeds: ${P.seeds.map((s,i)=>`${i+1}. ${s}`).join(" · ")}</p>`}</div>` : `<div class="box"><p class="sm">The playoffs start after week ${B.sched.length}: top 6 teams, seeds 1 and 2 get a bye, then the VFG Bowl.</p></div>`; }
  else h = `<div class="box">${B.hist.length?B.hist.map(x=>`<p class="frld" style="display:block"><b>Season ${x.s}</b> · ${x.rec} · ${esc(x.finish)} · champ ${esc(x.champ)} · ${x.aw.map(a=>`${a.k} ${esc(a.n)}`).join(", ")}</p>`).join(""):`<p class="sm">Finish a season to start your history.</p>`}
     <p class="kk" style="margin-top:12px">TITLES</p><p>${B.hist.filter(x=>x.champ===B.my).length} VFG Bowl${B.hist.filter(x=>x.champ===B.my).length===1?"":"s"} with the ${esc(me().name)}</p></div>`;
  return tabs + h;
}
function helpTab(){
  return `<div class="box vbhelp"><p class="kk">ON THE FIELD</p>
  <p><b>Snap:</b> tap the field or the Snap button (Space on a keyboard).</p>
  <p><b>Pass:</b> press anywhere on the field and drag toward where you want the ball to go, then let go. The dotted line shows the throw. Lead your receiver: throw to where he's going, not where he is.</p>
  <p><b>Bullet or lob:</b> the toggle button (right-click while aiming, or L). Bullets are fast and flat for tight windows. Lobs float so your receiver can run under them, but defenders have time to close.</p>
  <p><b>Handoff:</b> the Handoff button right after the snap (H). <b>Scramble:</b> the QB Run button (R).</p>
  <p><b>Ball carrier:</b> he runs forward on his own. Hold and slide your finger to steer, or swipe: left/right to side-step, down to slow down, up to dive. On a keyboard: ← → to side-step and steer, ↓ to slow, ↑ or Space to dive.</p>
  <p><b>Downs:</b> 4 tries to gain 10 yards. On 4th down you can go for it, punt or kick a field goal (field goals are allowed on any down when you're in range).</p>
  <p><b>Kicking:</b> tap when the needle is in the green. Longer kicks and weaker kickers mean a smaller green zone.</p>
  <p><b>Scoring:</b> touchdown 6, extra point 1, two-point conversion 2, field goal 3, safety 2.</p>
  <p><b>Clock:</b> 4-minute quarters. The clock keeps running after a tackle in bounds and stops on incompletions, out of bounds and scores. Call a timeout before the snap to stop the runoff (3 per half).</p>
  <p><b>Defense:</b> you don't play it. Your defensive stars and defensive coordinator decide how the other team's drives go.</p>
  <p class="kk" style="margin-top:14px">RUNNING THE TEAM</p>
  <p>Stars are your named players (up to ${maxStars()}). Their attributes go from 1 to 10 and their star rating comes from them. Players earn experience every week and level up: you pick which attribute goes up, up to their potential.</p>
  <p>Condition drops when players play and comes back with rest, rehab facilities and light training. Tired players play worse and get hurt more. Morale moves with wins, losses, training and your decisions. Unhappy players won't extend.</p>
  <p>The draft has 3 rounds. Free agency, coordinators, facilities, extensions, player meetings and cap increases cost coaching credits (CC). Trades close after week ${DEADLINE}. Players age and retire. Hit the owner's goal or your job's in danger.</p></div>`;
}

/* ---------- the game screen ---------- */
function buildGame(){
  root().innerHTML = `<div class="vbg"><div class="vbsb" id="vbSB"></div><div class="vbcw"><canvas id="vbCv"></canvas><div class="vbmsg" id="vbMsg"></div><div class="vbcard" id="vbCard"></div></div><div class="vbctl" id="vbCtl"></div></div>`;
  CV = $("#vbCv"); sizeCanvas(); bindCanvas(); startLoop();
  const g = $(".vbg"), hd = document.querySelector("header"); if (g) window.scrollTo(0, g.getBoundingClientRect().top + window.scrollY - (hd ? hd.getBoundingClientRect().bottom : 0) - 6);
}
let HUDK = "";
function hud(){
  const el = $("#vbSB"); if (!el || !G) return;
  const my = me(), op = T(G.opp);
  const dd = G.pat2 ? "2-PT TRY" : G.poss==="me" && !["card","final","pat","kick"].includes(G.state) ? `${["1st","2nd","3rd","4th"][G.down-1]||"4th"} & ${G.los+G.togo>=100?"Goal":G.togo} · ${spot(G.los).toUpperCase()}` : "";
  const k = [G.sc, G.q, Math.ceil(G.clock), dd, G.to, G.run].join("|"); if (k===HUDK) return; HUDK = k;
  el.innerHTML = `<div class="t" style="--c:${esc(my.color)}"><b>${esc(my.ab)}</b><em>${G.sc[0]}</em></div><div class="m"><b>${qn(G.q)} ${fmtC(G.clock)}</b><span>${esc(dd)}</span><span>TO ${"●".repeat(G.to)}${"○".repeat(Math.max(0,3-G.to))}</span></div><div class="t" style="--c:${esc(op.color)}"><em>${G.sc[1]}</em><b>${esc(op.ab)}</b></div>`;
}
function ui(){
  if (!G) return draw();
  if (!$("#vbCv")) { buildGame(); }
  HUDK = ""; hud();
  const C = $("#vbCtl"), K = $("#vbCard"); if (!C) return;
  const P = G.play, b = (a, l, cls, dis) => `<button class="${cls||"gbtn2"}" type="button" data-a="${a}" ${dis?"disabled":""}>${l}</button>`;
  const lob = b("lob", G.lob ? "LOB" : "BULLET", "gbtn2 vblob"+(G.lob?" on":""));
  let h = "";
  if (G.state==="pre") {
    const fg = !G.pat2 && fgDist() <= maxFG();
    h = b("snap","SNAP","gbtn") + lob + (G.pat2 ? "" : b("to",`TIMEOUT (${G.to})`,"gbtn2",G.to<=0||G.run<=0) + (fg ? b("fg",`FG ${fgDist()} YD`) : "") + (G.down===4 ? b("punt","PUNT") : ""));
    if (G.run>0 && !G.pat2) h += `<p class="vbhint">${G.run}s will run off at the snap${G.to?" unless you call a timeout":""}.</p>`;
  } else if (G.state==="live" && P) {
    if (!P.car && !P.ball) h = b("ho","HANDOFF","gbtn2",P.t>1.4) + b("qbrun","QB RUN") + lob + `<p class="vbhint">Drag on the field to aim, let go to throw.</p>`;
    else if (P.car) h = b("jl","◀ STEP") + b("slow","SLOW") + b("dive","DIVE") + b("jr","STEP ▶") + `<p class="vbhint">Swipe or hold and slide to run.</p>`;
    else h = `<p class="vbhint">Ball's in the air…</p>`;
  } else if (G.state==="pat") h = b("xp","KICK EXTRA POINT","gbtn") + b("two","GO FOR 2");
  else if (G.state==="kick") h = b("kick","KICK!","gbtn");
  C.innerHTML = h;
  if (G.state==="card" && G.card) { K.className = "vbcard on"; K.innerHTML = `<p class="kk">${esc(G.card.h)}</p>${G.card.l.map((x,i)=>`<p class="${i===G.card.l.length-1?"big":""}">${esc(x)}</p>`).join("")}<p class="sc">${esc(me().ab)} ${G.sc[0]} - ${G.sc[1]} ${esc(T(G.opp).ab)} · ${qn(G.q)} ${fmtC(G.clock)}</p><button class="gbtn" type="button" data-a="cont">Continue</button>`; }
  else if (G.state==="final") { const w = G.sc[0]>G.sc[1], t_ = G.sc[0]===G.sc[1];
    const box = Object.entries(G.st).map(([id,s])=>{ const p = me().stars.find(x=>x.id===id); return p ? `<p><i>${p.pos}</i><b>${esc(nm(p))}</b><span>${esc(statLine(p.pos,s))}</span></p>` : ""; }).join("");
    K.className = "vbcard on fin"; K.innerHTML = `<p class="kk">FINAL${G.q>4?" / OT":""}</p><p class="big">${w?(G.final?"🏆 VFG BOWL CHAMPIONS!":"VICTORY"):t_?"TIE":"DEFEAT"}</p><p class="sc">${esc(me().ab)} ${G.sc[0]} - ${G.sc[1]} ${esc(T(G.opp).ab)}</p><div class="frbox">${box}</div><button class="gbtn" type="button" data-a="done">Continue</button>`; }
  else { K.className = "vbcard"; K.innerHTML = ""; }
}

/* ---------- clicks ---------- */
function act(a, k, y, el){
  MSG = "";
  const say = m => { MSG = m || ""; };
  if (G && ["snap","lob","to","fg","punt","ho","qbrun","jl","jr","slow","dive","xp","two","kick","cont","done"].includes(a)) {
    if (a==="snap") snap(); else if (a==="lob") { G.lob = !G.lob; ui(); } else if (a==="to") timeout(); else if (a==="fg") startKick("fg"); else if (a==="punt") punt();
    else if (a==="ho") handoff(); else if (a==="qbrun") scramble(); else if (a==="jl") juke(-1); else if (a==="jr") juke(1); else if (a==="slow") slow(); else if (a==="dive") dive();
    else if (a==="xp") patChoice(false); else if (a==="two") patChoice(true); else if (a==="kick") kickNow();
    else if (a==="cont") { G.card = null; advance(); }
    else if (a==="done") { const g = myGame(); const Gs = G; G = null; CV = null; if (g) { Gs.box = Gs.st; applyGame(g, Gs); } TAB = "play"; draw(); window.scrollTo(0,0); }
    return;
  }
  if (a==="nab") { NEW.ab = k; return draw(); }
  if (a==="ndiff") { NEW.diff = k; return draw(); }
  if (a==="start") { const teams = (VFG.teams||[]).filter(t=>(t.players||[]).length); newCareer(NEW.ab || teamAb(teams[0]), {diff:NEW.diff, expCap:NEW.expCap, expRoster:NEW.expRoster}); TAB = "play"; return draw(); }
  if (!B) return;
  if (a==="tab") { TAB = k; SEL = null; window.scrollTo({top:root().getBoundingClientRect().top + window.scrollY - 90}); }
  else if (a==="ltab") LTAB = k;
  else if (a==="play") { const g = myGame(); if (g && !rosterIssues().length) { startGame(g); return; } }
  else if (a==="resume") { if (resumeG()) { draw(); return; } }
  else if (a==="simwk") finishWeek();
  else if (a==="sel") SEL = SEL===k ? null : k;
  else if (a==="train") { B.set.train = k; save(); }
  else if (a==="event") say(teamEvent());
  else if (a==="lvl") levelUp(k, y);
  else if (a==="meet") say(meeting(k));
  else if (a==="rest") { const p = me().stars.find(x=>x.id===k); if (p) { p.rest = !p.rest; save(); } }
  else if (a==="ext") say(extend(k, +y));
  else if (a==="rel") { const p = me().stars.find(x=>x.id===k); if (p && confirm(`Release ${nm(p)}? He goes to free agency.`)) { release(k); SEL = null; } }
  else if (a==="rename") { const p = me().stars.find(x=>x.id===k); if (p) { const n = prompt("New name (leave empty to use his real name):", p.nick || ""); if (n!==null) { p.nick = n.trim().slice(0,24); save(); } } }
  else if (a==="hire") say(hire(+k));
  else if (a==="fac") say(upgradeFac(k));
  else if (a==="capup") say(capUp());
  else if (a==="diff") { B.set.diff = k; if (k==="dyn" && B.dyn==null) B.dyn = 1; save(); }
  else if (a==="sign") say(signFA(k));
  else if (a==="trt") { TR = {t:k, gp:[], gk:[], tp:[], tk:[]}; }
  else if (a==="dotrade") { const m = doTrade({p:TR.gp, k:TR.gk}, {t:TR.t, p:TR.tp, k:TR.tk}); say(m || "Trade done."); if (!m) TR = {t:TR.t, gp:[], gk:[], tp:[], tk:[]}; }
  else if (a==="toresign") toResign();
  else if (a==="resign") say(resign(k, +y, true));
  else if (a==="letgo") resign(k, 0, false);
  else if (a==="todraft") leaveResign();
  else if (a==="scout") scout(k);
  else if (a==="dpick") say(draftPick(k));
  else if (a==="dpass") say(draftPick(null));
  else if (a==="newseason") { if (rosterIssues().length) say("Fix your roster first: "+rosterIssues()[0]); else newSeason(); }
  else if (a==="job") { takeJob(k); }
  else if (a==="reset") { if (confirm("Start a new career? Your current one will be deleted.")) { B = null; G = null; clearG(); try { localStorage.removeItem(SAVE); } catch(e) {} } }
  draw();
}
function onChange(ev){
  const el = ev.target, a = el.dataset && el.dataset.a; if (!a) return;
  if (a==="ncap") NEW.expCap = el.checked; else if (a==="nros") NEW.expRoster = el.checked;
  else if (a==="scap") { B.set.expCap = el.checked; save(); } else if (a==="sros") { B.set.expRoster = el.checked; if (!el.checked) B.teams.filter(t=>t.ab!==B.my).forEach(trimCPU); save(); }
  else { const k = el.dataset.k, l = {trg:"gp", trp:"tp", trgk:"gk", trpk:"tk"}[a]; if (l) { const v = l.endsWith("k") ? +k : k; TR[l] = el.checked ? [...TR[l], v] : TR[l].filter(x=>x!==v); } }
  draw();
}

/* ===================== STYLES AND STARTUP ===================== */
{ const s = document.createElement("style"); s.textContent = `
#nav a[href="#bowl"]{white-space:nowrap}
#p-bowl .vbb{display:inline-grid;place-items:center;min-width:34px;height:26px;padding:0 4px;border-radius:6px;font:800 12px "Barlow Condensed";color:#fff;text-shadow:0 1px 1px #0008;margin-inline-end:8px;vertical-align:middle;flex:none}
#p-bowl .vbb.big{min-width:50px;height:44px;font-size:18px;border-radius:10px;margin:0}
.vbst{color:#d4a017;letter-spacing:1px;white-space:nowrap;font-size:14px}.vbst i{font-style:normal;color:var(--line)}
.vbhd{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}.vbhd>div{flex:1;min-width:150px;display:grid}.vbhd>div>b{font:800 24px/1.05 "Barlow Condensed"}
.vbcc{flex:1 1 100%!important;display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.vbcc span{display:grid;gap:3px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--card)}.vbcc i{font:800 10px Barlow;letter-spacing:.12em;color:var(--mute);font-style:normal}.vbcc b{font:800 18px "Barlow Condensed"}
.vbmt{display:block;width:100%;max-width:220px;height:8px;border-radius:99px;background:var(--line);overflow:hidden}.vbmt>span{display:block;height:100%;background:#2e9e5b}.vbmt.bad>span{background:#d2414b}
.vbpp{display:inline-flex;gap:2px;vertical-align:middle}.vbpp>span{width:9px;height:12px;border-radius:2px;background:var(--line)}.vbpp>span.on{background:var(--ink)}
.vbtabs{margin-bottom:12px}
.vbmsgline{margin:0 0 12px;padding:10px 14px;border-radius:12px;background:#d2414b1f;border:1px solid #d2414b55;font-weight:700}
.vbwarn{margin:8px 0;padding:8px 12px;border-radius:10px;background:#d2414b1a;color:#d2414b;font-weight:700;font-size:14px}.vbok{margin:8px 0;padding:8px 12px;border-radius:10px;background:#2e9e5b1a;color:#2e9e5b;font-weight:700;font-size:14px}
.vbrow{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:10px 0;border-bottom:1px solid var(--line)}.vbrow>div:first-child{display:grid;gap:2px;min-width:0;flex:1 1 220px}.vbrow>div:first-child b{font-size:15px}
.vbbtns{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.vbpos{display:inline-grid;place-items:center;min-width:30px;height:22px;padding:0 4px;border-radius:5px;background:var(--ink);color:var(--bg);font:800 12px "Barlow Condensed";font-style:normal;margin-inline-end:6px;vertical-align:middle}
.vbattr{display:grid;grid-template-columns:110px auto 52px auto;gap:10px;align-items:center;padding:5px 0;font-size:14px}.vbattr>span:first-child{color:var(--mute);font-weight:700}.vbattr .vbmt{max-width:none}.vbattr .gbtn2{min-height:30px;padding:0 10px}
.vbros{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr));gap:8px;margin-top:10px}
.vbpl .vbpos{justify-self:start}.vbpl{display:grid;gap:3px;justify-items:start;text-align:left;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:600 14px Barlow;cursor:pointer}.vbpl.sel{border-color:var(--ink);box-shadow:0 0 0 2px var(--ink) inset}
.vbpl small,.vbattr small{font-weight:800;color:var(--mute)} .up{color:#2e9e5b!important} .dn{color:#d2414b!important}
.vbtop{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.vbseg{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.vbseg button{min-height:36px;padding:0 12px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:700 13px Barlow;cursor:pointer}.vbseg button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.vbseg.sm2 button{min-height:30px;font-size:12px}
.vbchk{display:flex;gap:8px;align-items:center;padding:6px 0;font-size:14px;cursor:pointer}.vbchk input{width:18px;height:18px;flex:none}
.vbpick{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr));gap:8px;margin-top:10px}.vbpick.sm3{grid-template-columns:repeat(auto-fill,minmax(130px,1fr))}
.vbpick button{display:flex;align-items:center;gap:4px;flex-wrap:wrap;text-align:left;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:700 14px Barlow;cursor:pointer}.vbpick button.on{border-color:var(--ink);box-shadow:0 0 0 2px var(--ink) inset}.vbpick button .sm{flex-basis:100%}
.vbtr{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:12px}@media(max-width:560px){.vbtr{grid-template-columns:1fr}.vbcc{grid-template-columns:1fr 1fr}.vbattr{grid-template-columns:96px 1fr 44px}.vbattr .gbtn2{grid-column:1/-1}}
.vbtb{width:100%;border-collapse:collapse;font-size:14px}.vbtb th{text-align:left;font:800 11px Barlow;letter-spacing:.1em;color:var(--mute);padding:6px 4px}.vbtb td{padding:7px 4px;border-top:1px solid var(--line)}.vbtb tr.me td{font-weight:800}.vbtb tr.cut td{border-bottom:2px solid var(--ink)}
.vbnext.gold{border-color:#d4af37;box-shadow:0 0 0 1px #d4af37 inset}
.vbhelp p{margin:6px 0;font-size:15px}
.vbg{max-width:540px;margin:0 auto;background:#0d0d0d;border-radius:16px;padding:10px;color:#f2f2ee;font-family:ui-monospace,Menlo,Consolas,monospace;user-select:none;-webkit-user-select:none}
.vbsb{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center;padding:4px 4px 10px}
.vbsb .t{display:flex;align-items:center;gap:8px}.vbsb .t:last-child{justify-content:flex-end}
.vbsb .t b{display:inline-grid;place-items:center;min-width:44px;height:30px;padding:0 4px;border-radius:6px;background:var(--c);color:#fff;font-weight:900;font-size:14px;text-shadow:0 1px 1px #000}
.vbsb .t em{font-style:normal;font-weight:900;font-size:30px;line-height:1}
.vbsb .m{display:grid;justify-items:center;gap:2px;font-size:11px;color:#bdbdb6}.vbsb .m b{font-size:17px;color:#fff;letter-spacing:.04em}
.vbcw{position:relative;border-radius:10px;overflow:hidden;border:2px solid #000}
.vbcw canvas{display:block;width:100%;touch-action:none;cursor:crosshair}
.vbmsg{position:absolute;left:50%;top:22%;transform:translate(-50%,-50%) scale(.9);padding:8px 14px;border-radius:8px;background:#000c;color:#fff;font-weight:900;font-size:15px;letter-spacing:.06em;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;white-space:nowrap;max-width:92%;overflow:hidden;text-overflow:ellipsis}
.vbmsg.on{opacity:1;transform:translate(-50%,-50%) scale(1)}.vbmsg.big{font-size:24px;color:#ffd84d;text-shadow:2px 2px 0 #000;background:#000d}
.vbcard{position:absolute;inset:0;display:none;flex-direction:column;justify-content:center;gap:6px;padding:20px;background:#000d;overflow:auto}
.vbcard.on{display:flex}.vbcard .kk{color:#ffd84d;letter-spacing:.2em;font-weight:900}.vbcard p{margin:0;font-size:14px;line-height:1.45}.vbcard p.big{font-size:17px;font-weight:900;color:#fff}.vbcard p.sc{margin:8px 0;color:#bdbdb6}
.vbcard .gbtn{background:#ffd84d;color:#000;box-shadow:inset 0 -3px 0 #b48a00;margin-top:10px;flex:none}
.vbcard.fin p.big{font-size:26px;color:#ffd84d}.vbcard .frbox p{display:grid;grid-template-columns:34px minmax(0,1fr);gap:2px 8px;padding:5px 0;border-bottom:1px solid #333;font-size:12px}.vbcard .frbox span{grid-column:2;color:#bdbdb6}
.vbctl{display:flex;flex-wrap:wrap;gap:8px;padding-top:10px}.vbctl .gbtn,.vbctl .gbtn2{flex:1 1 auto;min-height:48px;font-family:inherit;font-weight:900;letter-spacing:.04em}
.vbctl .gbtn{background:#ffd84d;color:#000;box-shadow:inset 0 -3px 0 #b48a00}.vbctl .gbtn2{background:#1d1d1d;color:#fff;border-color:#3a3a3a}
.vbctl .vblob{border-color:#ff5a5a;color:#ff8a8a}.vbctl .vblob.on{border-color:#ffd84d;color:#ffd84d}
.vbhint{flex-basis:100%;margin:2px 0 0;font-size:12px;color:#9d9d97;text-align:center}
`; document.head.appendChild(s); }

function boot(){
  const el = root(); if (!el) return;
  load();
  el.addEventListener("click", ev=>{ const b = ev.target.closest("[data-a]"); if (!b || b.tagName==="INPUT" || b.disabled) return; act(b.dataset.a, b.dataset.k, b.dataset.y, b); });
  el.addEventListener("change", onChange);
  window.addEventListener("resize", ()=>{ if (G && CV) sizeCanvas(); });
  window.addEventListener("hashchange", ()=>{ if (pageOn()) { draw(); if (G && CV) { sizeCanvas(); startLoop(); } } });
  draw();
}
boot();
/* for testing in a browser console */
window.__vfgBowl = {get B(){ return B; }, get G(){ return G; }, step, throwBall, handoff, scramble, snap, juke, dive, finishWeek, simGame, applyGame, act, kickNow, advance, unit, lineup, myGame};
})();
