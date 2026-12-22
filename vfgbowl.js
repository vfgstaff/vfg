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
const lsGet = k => { try { return localStorage.getItem(k); } catch(e) { return null; } };
const lsSet = (k,v) => { try { localStorage.setItem(k,v); } catch(e) {} };
function load(){ try { const s = JSON.parse(localStorage.getItem(SAVE)||"null"); if (s && s.v===VER) B = s; } catch(e) { B = null; } }
const T = ab => B.teams.find(t=>t.ab===ab);
const me = () => T(B.my);
const capOf = () => (B.set.expCap ? 200 : 150) + (B.capUp||0);
const maxStars = () => B.set.expRoster ? 12 : 10;
const pay = t => sum(t.stars.map(p=>p.sal||0));
const room = t => capOf() - pay(t);
const teamAb = t => t.abbr || t.name.split(" ").pop().slice(0,3).toUpperCase();
function diffLevel(){ const d = B.set.diff; return d==="easy"?0 : d==="med"?1 : d==="hard"?2 : d==="ext"?3 : Math.round(clamp(B.dyn==null?1:B.dyn,0,3)); }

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
/* one tap to get under the star limit and the cap: lets the least valuable players go */
function autoFix(){
  const t = me(), out = []; let guard = 0;
  while ((t.stars.length > maxStars() || room(t) < 0) && t.stars.length > 1 && guard++ < 30) {
    const over = room(t) < 0, cnt = pos => t.stars.filter(p=>p.pos===pos).length;
    const p = [...t.stars].sort((a,b)=>{ const f = x => pVal(x) - (over ? x.sal*1.2 : 0) - (cnt(x.pos) > SLOTS[x.pos] ? 12 : 0) + (x.pos==="QB" && cnt("QB")===1 ? 40 : 0); return f(a)-f(b); })[0];
    relPlayer(t, p); p.yrs = 1; p.mor = 50; B.pool.push(p); out.push(nm(p)); }
  if (out.length) { news(`👋 You released ${out.join(", ")}.`); save(); }
  return out.length ? `Released ${out.join(", ")}.` : ""; }
/* the rest of a game (or all of it) without playing it */
function simWeekGame(){
  const g = myGame(); if (!g || rosterIssues().length) return; const mine = g.h===B.my, r = simGame(g.h, g.a, B.phase==="po"), my = mine?r.hs:r.as, op = mine?r.as:r.hs;
  applyGame(g, {simmed:true, sc:[my,op], st:{}, log:[{q:4,c:0,t:`Simulated: ${B.my} ${my} - ${op} ${mine?g.a:g.h}.`,sc:true}], box:{}, played:Object.values(lineup(me())).flat().filter(Boolean).map(p=>p.id)});
  return `${my>op?"Won":my<op?"Lost":"Tied"} ${my}-${op}.`; }
function simRest(){
  if (!G || G.state==="final") return;
  const q = Math.min(G.q,4), left = Math.max(0, G.clock) + (4-q)*QLEN, n = left/230, uM = G.myU, uO = G.opU;
  const one = (o,d) => { const e = (o-d)/100, x = R(), td = clamp(.27+e*.9,.05,.62); return x<td ? (R()<.95?7:6) : x<td+.16 ? 3 : 0; };
  const go = (o,d) => { let t = 0, k = Math.floor(n) + (R() < n%1 ? 1 : 0); while (k-- > 0) t += one(o,d); return t; };
  if (G.state==="pat") G.sc[0]++;
  G.sc[0] += go(uM.off, uO.def); G.sc[1] += go(uO.off, uM.def);
  if (G.sc[0]===G.sc[1] && (G.po || R()<.8)) { G.q = 5; if (R() < .5 + (uM.off-uO.off)/200) G.sc[0] += 3; else G.sc[1] += 3; } else G.q = Math.max(4, G.q);
  G.clock = 0; G.play = null; G.kick = null; G.card = null; glog("The rest of the game was simulated."); finish(); ui(); }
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
    const rested = p.rest; p.rest = false;
    let xp = (tr==="hard"?22:tr==="light"?9:15) * (1 + fac.training*.06) * (trait("Experience")?1.25:1);
    if (res && res.xp[p.id]) xp += res.xp[p.id];
    if (played.has(p.id) || rested) xp += 4;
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
  if (!G.simmed) {
    for (const [id,s] of Object.entries(G.st)) { const p = me().stars.find(x=>x.id===id); if (!p) continue; for (const [k,v] of Object.entries(s)) addSt(p,k,v); addSt(p,"gp",1); }
    simStats(T(mine?g.a:g.h), op, my); }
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
  for (const t of B.teams) if (t.ab!==B.my) { while (t.stars.length < 8 && B.pool.length) { const p = B.pool.filter(x=>x.sal <= room(t)).sort((a,b)=>avgA(b)-avgA(a))[0]; if (!p) break; B.pool = B.pool.filter(x=>x!==p); t.stars.push(p); } }
  save();
}
function newSeason(){
  B.season++; B.week = 0; B.phase = "reg"; B.po = null; B.off = null;
  B.teams.forEach(t=>{ t.w = t.l = t.t = t.pf = t.pa = 0; t.stars.forEach(p=>{ p.st = {}; p.cond = 100; p.inj = 0; p.rest = false; p.rook = false; }); });
  B.pool.forEach(p=>{ p.st = {}; });
  B.teams.filter(t=>t.ab!==B.my).forEach(trimCPU);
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
const PURS = [1.15, 1.17, 1.19, 1.18], TKL = [0.56, 0.66, 0.71, 0.74];      /* how fast tacklers close, and how often a hit brings him down */
const DSP = [.85,.92,.98,1.04], EMUL = [.45,.7,.95,1.25];
const ROUTES = {
  go:[[0,45]], slant:[[0,3],[-9,12]], out:[[0,7],[14,0]], in:[[0,9],[-16,0]], post:[[0,10],[-9,18]], corner:[[0,10],[9,14]],
  curl:[[0,10],[-.6,-2]], comeback:[[0,13],[2,-3]], hitch:[[0,5],[0,-1]], fade:[[2.5,40]],
  flat:[[6,2],[8,0]], seam:[[0,40]], wheel:[[5,2],[0,30]], check:[[1,1.5],[3,3]], drag:[[-2,3],[-20,1]] };
const STOPS = new Set(["curl","comeback","hitch"]);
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
  if (!lsGet(SAVE+"Tut")) { lsSet(SAVE+"Tut","1"); G.state = "card"; G.card = {h:"QUICK START", l:["Tap the field to snap the ball.","Tap a receiver to throw to him. Green number = open, red = covered.","With the ball: hold above or below your runner to steer. Swipe to juke, swipe forward to dive.","HANDOFF right after the snap runs the ball."]}; saveG(); ui(); return; }
  advance();
}
function saveG(){ try { const c = {...G}; delete c.play; delete c.kick; if (c.state==="kick") c.state = G.kick && G.kick.type==="xp" ? "pat" : "pre"; localStorage.setItem(SAVE+"G", JSON.stringify(c)); } catch(e) {} }
function clearG(){ try { localStorage.removeItem(SAVE+"G"); } catch(e) {} }
function resumeG(){ try { const c = JSON.parse(localStorage.getItem(SAVE+"G")||"null"); if (!c || !B) return false; const g = myGame(); if (!g || g.h!==c.g.h || g.a!==c.g.a) { clearG(); return false; }
  G = c; G.D = clamp(Math.round(G.D||0),0,3); G.myL = lineup(me()); G.opL = lineup(T(G.opp));
  if (["live","post","kick"].includes(G.state)) G.state = "pre";
  if (G.state==="card" && !G.card) { advance(); return true; }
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
function finish(){
  G.state = "final"; glog(`Final: ${me().ab} ${G.sc[0]} - ${G.sc[1]} ${T(G.opp).ab}.`, true);
  const t = me(), o = T(G.opp), w = G.sc[0]>G.sc[1];
  G.end = {ab:t.ab, op:o.ab, c1:t.color, c2:o.color, rows:Object.entries(G.st).map(([id,s])=>{ const p = t.stars.find(x=>x.id===id); return p ? [p.pos, nm(p), statLine(p.pos,s)] : null; }).filter(x=>x && x[2]!=="—").sort((a,b)=>POS.indexOf(a[0])-POS.indexOf(b[0]))};
  const g = myGame(); if (g && g.h===G.g.h && g.a===G.g.a) { G.box = G.st; const cc0 = B.cc; applyGame(g, G); G.end.cc = Math.max(0, B.cc-cc0); }
  clearG(); sfx(w ? "win" : "lose"); if (w) confetti(90); }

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
  const ye = res==="td" ? 100 : res==="safety" ? 0 : res==="fg"||res==="fgx" ? clamp(sy+ri(15,40),62,92) : next.who==="me" && ["int","fum","downs"].includes(res) ? clamp(100-next.y,1,99) : clamp(sy+ri(2,24),1,70);
  if (["int","fum","safety"].includes(res)) sfx("first"); else if (res==="td") sfx("bad");
  G.nextP = next; G.state = "card"; G.card = {h:"YOUR DEFENSE", l:L, res, bar:[sy, Math.max(ye, res==="safety"?0:Math.min(sy,99))]}; saveG(); ui();
}

/* ---------- the playbook: WR top, WR bottom, slot, TE, RB ---------- */
const BOOK = [
  ["SLANTS",["slant","slant","hitch","flat","check"]], ["CURLS",["curl","curl","out","curl","flat"]], ["DEEP OUTS",["out","comeback","out","seam","check"]],
  ["FOUR VERTS",["go","go","post","seam","check"]], ["SMASH",["hitch","hitch","corner","seam","flat"]], ["POST WHEEL",["post","go","in","drag","wheel"]],
  ["FLOOD",["go","in","corner","out","flat"]], ["CROSSERS",["in","drag","slant","drag","wheel"]] ];
const NEARG = [0,1,4,7];                      /* the ones that work close to the goal line */
function pickPlay(){ const near = G.los > 86, last = G.pb; let i = last, n = 0; while ((i===last || i==null) && n++ < 20) i = near ? pick(NEARG) : (G.togo > 12 && R()<.5 ? pick([2,3,5,6]) : Math.floor(R()*BOOK.length)); G.pb = i || 0; }
function audible(){ if (G.state!=="pre" || !G.play) return; if (G.los > 86) { const k = NEARG.indexOf(G.pb); G.pb = NEARG[(k+1)%NEARG.length]; } else G.pb = ((G.pb||0)+1)%BOOK.length; setRoutes(); sfx("tick"); ui(); }
function setRoutes(){
  const P = G.play, R_ = BOOK[G.pb||0][1];
  P.recs.forEach((r,i)=>{ const s_ = r.x > MID ? 1 : -1; let x = r.x, y = r.y; r.pts = ROUTES[R_[i]].map(([dx,dy])=>{ x += dx*s_; y += dy; return {x:clamp(x,1,FW-1), y:Math.min(y,109.5)}; }); r.rt = R_[i]; r.ri = 0; r.tag = i+1; });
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
  rb.delay = .45;
  /* coverage */
  c1.mark = w1; c2.mark = w2; c3.mark = w3; lb1.mark = te; lb2.mark = rb; s1.zone = 0; s2.zone = 1;
  const ol = E.filter(e=>e.k==="OL");
  dls.forEach((d,i)=>{ d.blk = ol[i<2?i:i+1]; });
  const olA = sum(ol.map(o=>(o.a.blk+o.a.str)/2))/5, dlA = sum(dls.map(d=>(d.a.str+d.a.tkl)/2))/4;
  const pr = clamp(3.2 + (olA-dlA)*.25 - (D-1)*.2 + rnd(-.4,.4), 1.8, 5.5);
  dls.forEach(d=>{ d.free = pr*rnd(.9,1.4); d.shed = rnd(1.1,2.4)*clamp(olA/Math.max(1,dlA),.6,1.6); });
  /* now and then a linebacker comes on a blitz: he creeps up to the line, so you can spot it */
  let blitz = null; if (R() < .1 + D*.05) { blitz = R()<.5 ? lb1 : lb2; blitz.mark = null; blitz.blitz = true; blitz.y = cy(L+2.6); blitz.x = MID + (blitz===lb1 ? 6.6 : -6.6); }
  IN.steer = null; IN.sp = null; IN.down = null; IN.aim = null; IN.kx = IN.held||0;
  G.play = {E, qb, rb, blitz, recs:[w2,w1,w3,te,rb], t:0, ph:"qb", car:null, ball:null, aim:null, over:null, olA, dlA, ho:false};
  if (!G.keepPb || G.pb==null) pickPlay(); G.keepPb = false; setRoutes();
}
function snap(){
  if (G.state!=="pre") return;
  if (G.run>0 && !G.pat2) { consume(G.run); G.run = 0; if (G.clock<=0) { G.nextP = {who:"me", cont:true}; advance(); return; } }
  G.state = "live"; G.msg = null; sfx("snap"); ui();
}
const isRec = e => e.o && ["WR","TE","RB"].includes(e.k);
const flightT = (dist, str, lob) => lob ? .5 + dist/(13 + str*.5) : .05 + dist/(20 + str*1.1);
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
      if (d) moveTo(e, d.x + (tgt.x-d.x)*.12, d.y - .9, e.sp, dt); else if (car && car.y < e.y+6) { const m = E.filter(x=>!x.o && x.k!=="DL").sort((a,b)=>d2(a,car)-d2(b,car))[0]; if (m) moveTo(e, m.x, m.y-.8, e.sp*1.25, dt); }   /* the center climbs to the nearest linebacker */
      else moveTo(e, e.x, L-2.5, 3, dt); continue; }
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
  const blockers = car ? E.filter(e=>e.o && e!==car && e.k!=="QB") : null;
  for (const d of E) if (!d.o) {
    if (d.stun > 0) continue;
    /* blocks: a teammate in his way holds a tackler up for a moment */
    if (car && (d.bt||0) < [1.05, 0.9, 0.8, 0.85][D] && d2(d,car) > 1.3 && blockers.some(e=>d2(e,d) < 1.35 && d2(e,car) < d2(d,car)+1)) { d.bt = (d.bt||0) + dt; d.held = P.t; moveTo(d, car.x, car.y, d.sp*.22, dt); continue; }
    const target = car || (ball ? null : qb);
    if (d.k==="DL") {
      const free = P.t >= (car && car!==qb ? Math.min(d.free, (P.tc||0) + d.shed) : d.free);
      d.loose = free; if (!free) { const ref = car || qb; const b = d.blk; moveTo(d, d.x + (ref.x-d.x)*.03, Math.max(b ? b.y + .9 : d.y, d.y - .7*dt), 1.2, dt); continue; }
      if (ball && !car) { moveTo(d, ball.x1, ball.y1, d.sp*.5, dt); continue; }
      const t = car || qb, lead = car ? Math.min(1, d2(d,t)/d.sp)*.7 : 0; moveTo(d, t.x + t.vx*lead, t.y + t.vy*lead, d.sp, dt); continue;
    }
    if (d.blitz && !car) { if (ball) { moveTo(d, ball.x1, ball.y1, d.sp*.5, dt); continue; } const wx = Math.abs(d.y-L) < 1.6 ? MID + (d.x>MID?6.8:-6.8) : qb.x; moveTo(d, d.y > L-.4 ? wx : qb.x, d.y > L-.4 ? L-1.2 : qb.y, d.sp*.9, dt); continue; }
    if (car) { if (d.react==null) d.react = P.t + clamp(.32 - d.a.spd*.015 - (D-1)*.04, .08, .45) + (P.ho ? [0.25, 0.14, 0.14, 0.16][D] : 0);
      if (P.t < d.react) { d.x += d.vx*dt*.5; d.y += d.vy*dt*.5; continue; }
      /* take an angle: run to where he'll be, not where he is */
      const lead = Math.min(1.6, d2(d,car)/d.sp)*1.0, up = Math.max(0, car.y - d.y) > 1 ? 1 : 0; moveTo(d, clamp(car.x + (car.svx||0)*lead, .5, FW-.5), car.y + car.vy*lead*(up?1.1:.75), d.sp*PURS[D], dt); continue; }
    if (ball && d.brk && P.t >= d.brk) { moveTo(d, ball.x1, ball.y1, d.sp, dt); continue; }
    if (d.mark) { const m = d.mark;
      if (m.k==="RB" && m.y < L+1.5 && !ball) { moveTo(d, qb.x*.6 + d.x*.4, Math.min(109,L+4.5), d.sp*.7, dt); continue; }
      const lag = clamp(.5 - d.a.spd*.02 - D*.04, .14, .5), h = m.hist.find(s=>s.t >= P.t - lag) || m;
      const cush = Math.max(1, 6 - P.t*2.5);
      moveTo(d, h.x + (MID-h.x)*.04, Math.min(109.5, h.y + cush), d.sp, dt); continue; }
    if (d.zone!=null) { const half = E.filter(r=>isRec(r) && (d.zone ? r.x>=MID : r.x<MID)); const deep = half.sort((a,b)=>b.y-a.y)[0];
      const zx = d.zone ? FW*.72 : FW*.28; const ty = Math.min(109.5, Math.max(L+9, deep ? deep.y+5 : L+12)), tx = deep ? deep.x*.6 + zx*.4 : zx;
      moveTo(d, tx, ty, d.sp*.92, dt); continue; }
  }
  /* the ball in the air */
  if (ball) { ball.t += dt; const s = Math.min(1, ball.t/ball.T); ball.x = ball.x0 + (ball.x1-ball.x0)*s; ball.y = ball.y0 + (ball.y1-ball.y0)*s;
    ball.z = (ball.lob ? 7 : 1.6)*4*s*(1-s) + 1.2;
    if (!ball.lob && s > .45) for (const d of E) if (!d.o && !ball.chk.has(d) && Math.hypot(d.x-ball.x, d.y-ball.y) < .7) { ball.chk.add(d);
      if (R() < .12 + d.a.spd*.01 + (D-1)*.04) return endPlay({k:"int", y:ball.y, by:d});
      if (R() < .3) return endPlay({k:"inc", why:`Batted down by ${d.nm || "the defense"}.`}); }
    if (s >= 1) return landing(); }
  /* the ball carrier */
  if (car) {
    if (car.burst==null) car.burst = rnd(0.87,1.14); const lat = car.sp*0.74; let vy = car.burst*car.sp*1.0*(car.slow>0?.5:1)*Math.min(1,.6+(P.t-(P.tc||0))*1.5), vx;
    if (car.slow>0) car.slow -= dt;
    if (car.dive>0) { car.dive -= dt; vy = 9; vx = car.vx*.3; if (car.dive<=0) return endPlay({k:"tackle", y:car.y, dive:true}); }
    else if (car.juke>0) { car.juke -= dt; vx = car.jd*11; }
    else if (IN.steer!=null) vx = clamp((IN.steer-car.x)*3.2, -lat, lat);
    else if (IN.kx) vx = IN.kx*lat;
    else vx = car.vx*.86;
    if (car.jcd>0) car.jcd -= dt;
    car.vx = vx; car.vy = vy; car.svx = (car.svx||0) + (vx-(car.svx||0))*Math.min(1,dt*6); car.x += vx*dt; car.y += vy*dt;
    if (car.x < 0 || car.x > FW) return endPlay({k:"oob", y:Math.min(car.y,100)});
    if (car.y >= 100) return endPlay({k:"td"});
    for (const d of E) if (!d.o && d.stun<=0 && d.cd<=0 && d2(d,car) < 1.0) {
      let p = clamp(TKL[D] + (d.a.tkl - (car.a.str||5))*.035, .3, .95); if ((d.k==="DL" && !d.loose) || P.t-(d.held||-9) < .15) p *= 0.06; if (car.juke>0) p *= 0.4;
      if (R() < p) return endPlay({k:"tackle", y:car.y, by:d});
      d.stun = .7; d.cd = 1.1; car.slow = .2; sfx("break"); puff(car.x, car.y, 5); flash(car.nm ? `Broken tackle! ${car.nm}` : "Broken tackle!");
    }
  } else if (!ball) {
    /* sack */
    for (const d of E) if (!d.o && (d.k==="DL"||d.blitz) && d.stun<=0 && d.cd<=0 && d2(d,qb) < .95) { if (R() < .9) return endPlay({k:"sack", y:qb.y, by:d}); d.stun = .6; d.cd = 1; }
    if (P.t > 9) return endPlay({k:"sack", y:qb.y});
  }
}
function throwBall(tx, ty){
  const P = G.play; if (!P || P.ph!=="qb" || P.car || P.ball || G.state!=="live") return;
  const qb = P.qb, a = qb.a, D = G.D;
  let dx = tx-qb.x, dy = ty-qb.y, dist = Math.hypot(dx,dy); if (dist < 2) return;
  const mx = 22 + a.str*4.2; if (dist > mx) { dx *= mx/dist; dy *= mx/dist; dist = mx; }
  const press = P.E.some(d=>!d.o && (d.k==="DL"||d.blitz) && d2(d,qb) < 2.3);
  const sd = (.2 + dist*.022) * (1.2 - a.acc*.065) * EMUL[D] * (press?1.5:1) * (G.lob?1.1:1);
  const x1 = qb.x + dx + gauss()*sd, y1 = qb.y + dy + gauss()*sd*1.2;
  const T_ = flightT(dist, a.str, G.lob);
  const tgt = P.E.filter(isRec).sort((m,n)=>Math.hypot(m.x-x1,m.y-y1)-Math.hypot(n.x-x1,n.y-y1))[0];
  P.ball = {x0:qb.x, y0:qb.y, x1, y1, x:qb.x, y:qb.y, z:1.2, t:0, T:T_, lob:G.lob, tgt: tgt && Math.hypot(tgt.x-x1,tgt.y-y1) < 10 ? tgt : null, chk:new Set(), press};
  for (const d of P.E) if (!d.o && Math.hypot(d.x-x1, d.y-y1) < 16) d.brk = P.t + clamp(.38 + (10-d.a.spd)*.025 - (D-1)*.06 + (D===0?.15:0), .15, .7);
  P.ph = "air"; P.aim = null; sfx("throw"); if (!G.pat2) stAdd(qb.p,"pa",1); P.pass = {qb:qb.p};
  ui();
}
function landing(){
  const P = G.play, b = P.ball, D = G.D;
  const out = b.x1 < 0 || b.x1 > FW || b.y1 > 110;
  const recs = P.E.filter(isRec).map(e=>({e, d:Math.hypot(e.x-b.x1, e.y-b.y1)})).filter(r=>r.d < 1.7 + r.e.a.cat*.08).sort((a,b)=>a.d-b.d);
  const defs = P.E.filter(e=>!e.o).map(e=>({e, d:Math.hypot(e.x-b.x1, e.y-b.y1)})).filter(r=>r.d < .9 + r.e.a.spd*.05).sort((a,b)=>a.d-b.d);
  const r = recs[0], d = defs[0];
  if (out) return endPlay({k:"inc", why:"Out of bounds."});
  if (r && (!d || r.d <= d.d + .6)) {
    const pc = .62 + r.e.a.cat*.035 - (d ? (1.4 - Math.min(1.4, d.d))*.28 : 0) - (D-1)*.04 + (b.lob ? .03 : 0);
    if (R() < pc) { const c = r.e; P.ball = null; P.car = c; P.tc = P.t; P.ph = "run"; P.caught = c; c.vx *= .5; sfx("catch");
      if (!G.pat2) { stAdd(P.pass.qb,"pc",1); stAdd(c.p,"rec",1); }
      if (b.y1 >= 100) return endPlay({k:"td"});
      flash(`Caught by ${c.nm || "#"+c.num}`); ui(); return; }
    if (d && R() < .15 + d.e.a.spd*.015) return endPlay({k:"int", y:b.y1, by:d.e});
    return endPlay({k:"inc", why: d ? `Broken up by ${d.e.nm || "the defender"}.` : `Dropped by ${r.e.nm || "the receiver"}.`});
  }
  if (d) { if (R() < .22 + d.e.a.spd*.03 + (D-1)*.05) return endPlay({k:"int", y:b.y1, by:d.e});
    return endPlay({k:"inc", why:`Broken up by ${d.e.nm || "the defender"}.`}); }
  return endPlay({k:"inc", why:"Incomplete."});
}
function handoff(){
  const P = G.play; if (!P || P.ph!=="qb" || P.car || P.ball || P.t > 1.4 || G.state!=="live") return;
  const rb = P.rb; rb.x = P.qb.x + 1.2; rb.y = P.qb.y + .2; P.car = rb; P.tc = P.t; P.ph = "run"; P.run = rb; P.ho = true; sfx("tick"); if (!G.pat2) stAdd(rb.p,"ra",1); ui(); }
function scramble(){
  const P = G.play; if (!P || P.ph!=="qb" || P.car || P.ball || G.state!=="live") return;
  P.car = P.qb; P.tc = P.t; P.ph = "run"; P.run = P.qb; if (!G.pat2) stAdd(P.qb.p,"ra",1); ui(); }
function juke(dir){ const c = G && G.play && G.play.car; if (!c || c.jcd>0 || c.dive>0) return; c.juke = .26; c.jd = dir; c.jcd = .55; sfx("juke"); puff(c.x, c.y, 3); }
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
  if (["tackle","sack","oob"].includes(r.k) && r.y < 0) txt = "SAFETY!";
  else if (!G.pat2 && G.down===4 && ["tackle","sack","oob","inc"].includes(r.k) && !((r.k==="tackle"||r.k==="oob") && Math.round(r.y) >= L + G.togo)) txt = "TURNOVER ON DOWNS";
  if (r.k==="tackle" && !r.dive && r.y >= 0 && !G.pat2 && R() < .02 + G.D*.006 - (car && car.a.str||5)*.001) { r.k = "fum"; txt = "FUMBLE!"; }
  if (r.k==="fum" && R() > .55) { r.k = "tackle"; txt = "FUMBLE! You recover."; }
  IN.steer = null; IN.sp = null; IN.aim = null; P.aimR = null;
  const dn = r.k==="sack" ? P.qb : (r.k==="tackle"||r.k==="fum") ? car : null; if (dn) { dn.down = true; dn.vx = dn.vy = 0; puff(dn.x, dn.y, 7); if (r.by) SHAKE = r.k==="sack" ? 5 : 3; try { navigator.vibrate && navigator.vibrate(r.k==="sack"?40:18); } catch(e) {} }
  if (r.k==="td") { P.td = true; confetti(70); }
  sfx({td:"td", int:"bad", sack:"hit", fum:"bad", tackle:txt==="FIRST DOWN!"?"first":"hit", oob:txt==="FIRST DOWN!"?"first":"whistle", inc:"whistle"}[r.k] || "whistle");
  flash(txt, true); ui();
  setTimeout(()=>{ if (G && G.play===P) resolve(r); }, r.k==="td" ? 1700 : txt==="TURNOVER ON DOWNS" || r.k==="int" ? 1300 : 900);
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
    if (r.k==="td") { G.sc[0] += 2; glog(`Two-point try is GOOD (${who}).`, true); }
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
  G.state = "kick"; G.play = null; if (type==="xp") G.los = 85; ui(); }
function kickNow(){
  const K = G.kick; if (!K || K.res!=null) return;
  const n = Math.sin(K.ph); K.res = Math.abs(n) < K.win; K.n = n;
  const k = kicker();
  stAdd(k.p, K.type==="xp"?"xpa":"fga", 1); if (K.res) stAdd(k.p, K.type==="xp"?"xp":"fg", 1);
  K.t = 0; K.y0 = G.los - 7; K.xEnd = MID + n*(K.res ? 2.6/Math.max(.2,K.win) : 9); if (!K.res && Math.abs(K.xEnd-MID) < 4.4) K.xEnd = MID + Math.sign(n||1)*4.8;
  sfx("kick"); setTimeout(()=>{ if (!G || G.kick!==K) return; flash(K.res ? "IT'S GOOD!" : "NO GOOD!", true); sfx(K.res ? "good" : "bad"); }, 950);
  setTimeout(()=>{ if (!G || G.kick!==K) return; G.kick = null;
    if (K.type==="xp") { if (K.res) G.sc[0] += 1; glog(`Extra point ${K.res?"is good":"is no good"}.`, K.res); G.nextP = {who:"opp", y:25, why:"kickoff"}; }
    else { consume(5); if (K.res) { G.sc[0] += 3; glog(`${K.dist}-yard field goal is GOOD.`, true); G.nextP = {who:"opp", y:25, why:"kickoff"}; }
      else { glog(`${K.dist}-yard field goal is no good.`); G.nextP = {who:"opp", y:clamp(100-Math.max(G.los,20),1,80), why:"missed FG"}; } }
    advance(); }, 2000);
  ui(); }
function punt(){
  if (G.state!=="pre" || G.pat2) return;
  if (G.run>0) { consume(G.run); G.run = 0; }
  const k = kicker(), net = Math.round(34 + k.leg*1.7 + rnd(-6,6)), land = G.los + net;
  consume(8);
  const sy = land >= 100 ? 20 : clamp(100-land, 3, 80);
  glog(`Punt: ${land>=100?"touchback":`${net} yards`}.`);
  G.nextP = {who:"opp", y:sy, why:"punt"}; advance(); }
function kneel(){
  if (G.state!=="pre" || G.pat2) return; if (G.run>0) { consume(G.run); G.run = 0; if (G.clock<=0) { G.nextP = {who:"me", cont:true}; advance(); return; } }
  G.clock = Math.max(0, G.clock-2); glog("Kneel down."); G.run = 32; nextDown(Math.max(1, G.los-1)); }
function timeout(){ if (G.state!=="pre" || G.to<=0 || G.run<=0) return; G.to--; G.run = 0; glog(`Timeout, ${me().ab} (${G.to} left).`); flash("TIMEOUT"); ui(); }
function patChoice(two){
  if (G.state!=="pat") return;
  if (two) { G.pat2 = true; G.los = 97; G.down = 1; G.togo = 3; G.state = "pre"; G.run = 0; setupPlay(); ui(); }
  else startKick("xp"); }

/* ===================== THE FIELD (side view, pixel art) ===================== */
let CV = null, CX = null, LC = null, LX = null, RAF = 0, LAST = 0, MSGT = 0;
const VW = {IW:400, IH:216, K:2, sx:11, sy:5.5, camY:0, camX:20, base:.56, w:800, h:432, dpr:1};
const IN = {steer:null, sp:null, kx:0, held:0, aim:null, down:null};
let PAUSE = false, SHAKE = 0; const FX = [];
const FONT = "'Press Start 2P', ui-monospace, Menlo, monospace";
function colorDist(a, b){ const p = c => { c = String(c).replace("#",""); if (c.length===3) c = c.split("").map(x=>x+x).join(""); return [0,2,4].map(i=>parseInt(c.slice(i,i+2),16)||0); };
  const x = p(a), y = p(b); return Math.hypot(x[0]-y[0], x[1]-y[1], x[2]-y[2]); }
function shade(c, f){ c = String(c).replace("#",""); if (c.length===3) c = c.split("").map(x=>x+x).join("");
  const v = [0,2,4].map(i=>clamp(Math.round((parseInt(c.slice(i,i+2),16)||0)*f),0,255)); return `rgb(${v[0]},${v[1]},${v[2]})`; }
function sizeCanvas(){
  if (!CV) return; const w = CV.offsetWidth || 400, h = CV.offsetHeight || 300;
  const dpr = Math.min(2, window.devicePixelRatio||1);
  if (VW.cv===CV && VW.w===w && VW.h===h && VW.dpr===dpr) return;
  VW.cv = CV; VW.w = w; VW.h = h; VW.dpr = dpr;
  if (w/h < 1.2) { VW.IW = 240; VW.IH = Math.round(240*h/w); } else { VW.IH = 216; VW.IW = Math.round(216*w/h); }
  VW.K = w / VW.IW; VW.sx = clamp(VW.IW/42, 6.5, 11);
  const topPad = 64/VW.K + 12, botPad = 86/VW.K + 3, free = VW.IH - topPad - botPad;
  VW.sy = clamp(free/FW, 2.3, VW.sx*(w/h < 1.2 ? .72 : .56)); VW.base = 1 - botPad/VW.IH; VW.free = free; VW.gap = Math.max(0, free - FW*VW.sy);
  CV.width = Math.round(w*dpr); CV.height = Math.round(h*dpr);
  CX = CV.getContext("2d"); CX.imageSmoothingEnabled = false;
  if (!LC) LC = document.createElement("canvas");
  LC.width = VW.IW; LC.height = VW.IH; LX = LC.getContext("2d"); LX.imageSmoothingEnabled = false; VW.init = null;
}
/* world (x across the field, y along it) to low-res screen pixels */
const PX = y => Math.round((y - VW.camY)*VW.sx);
const PY = (x, z) => Math.round(VW.IH*VW.base - (x - VW.camX)*VW.sy - (z||0)*VW.sx*.5);
const toWorld = (lx, ly) => ({y: VW.camY + lx/VW.sx, x: VW.camX + (VW.IH*VW.base - ly)/VW.sy});
/* little effects: dust and confetti */
function puff(x, y, n){ for (let i=0;i<n;i++) FX.push({x:x+rnd(-.5,.5), y:y+rnd(-.5,.5), z:0, vx:rnd(-3,3), vy:rnd(-3,3), vz:rnd(1,4), g:9, t:rnd(.25,.5), c:pick(["#d8cfae","#7fb06b","#c9b98a"])}); }
function confetti(n){ const g = G && me().color; for (let i=0;i<n;i++) FX.push({scr:1, x:R(), y:-R()*.4, vx:rnd(-.06,.06), vy:rnd(.28,.62), t:rnd(1.6,3), c:pick(["#ffd84d","#ffffff","#c8202f","#3b82f6",g||"#22c55e"])}); }
/* sounds: made in the browser, no files */
let AC = null, MUTE = lsGet(SAVE+"Mute")==="1";
function audioOn(){ if (MUTE) return; try { if (!AC) AC = new (window.AudioContext||window.webkitAudioContext)(); if (AC.state==="suspended") AC.resume(); } catch(e) {} }
function tone(f, d, o){ o = o||{}; const t = AC.currentTime + (o.at||0), a = AC.createOscillator(), g = AC.createGain(); a.type = o.w||"square"; a.frequency.setValueAtTime(f,t); if (o.to) a.frequency.exponentialRampToValueAtTime(o.to,t+d);
  g.gain.setValueAtTime(o.v||.05,t); g.gain.exponentialRampToValueAtTime(.0001,t+d); a.connect(g).connect(AC.destination); a.start(t); a.stop(t+d+.02); }
function hiss(d, v, f, at){ const n = Math.floor(AC.sampleRate*d), b = AC.createBuffer(1,n,AC.sampleRate), c = b.getChannelData(0); for (let i=0;i<n;i++) c[i] = (R()*2-1)*Math.sin(Math.PI*Math.min(1,(i/n)*1.02));
  const t = AC.currentTime+(at||0), a = AC.createBufferSource(), q = AC.createBiquadFilter(), g = AC.createGain(); a.buffer = b; q.type = "bandpass"; q.frequency.value = f; q.Q.value = .7; g.gain.value = v; a.connect(q).connect(g).connect(AC.destination); a.start(t); }
function sfx(k){ if (MUTE || !AC || AC.state!=="running") return; try {
  const run = (l, w, v) => l.forEach(([f,d,at])=>tone(f,d,{at,w:w||"square",v:v||.05}));
  if (k==="tick") tone(660,.05,{v:.03}); else if (k==="snap") { tone(220,.06,{v:.05}); tone(330,.06,{at:.05,v:.04}); } else if (k==="throw") tone(320,.2,{to:900,w:"triangle",v:.09});
  else if (k==="catch") { tone(520,.06); tone(780,.1,{at:.05}); hiss(.5,.1,900); } else if (k==="juke") tone(500,.08,{to:800,w:"triangle",v:.07}); else if (k==="break") { hiss(.12,.3,300); tone(420,.12,{at:.06,to:840}); }
  else if (k==="hit") { hiss(.16,.45,220); tone(110,.14,{to:50,w:"triangle",v:.16}); } else if (k==="whistle") tone(2100,.22,{w:"triangle",v:.035}); else if (k==="kick") { hiss(.09,.35,260); tone(150,.35,{to:620,w:"triangle",v:.07}); }
  else if (k==="first") { run([[523,.09,0],[659,.09,.09],[784,.16,.18]]); hiss(.8,.12,900); } else if (k==="good") { run([[659,.1,0],[880,.22,.1]]); hiss(1,.14,900); }
  else if (k==="td") { run([[523,.11,0],[523,.11,.12],[523,.11,.24],[698,.3,.36],[880,.4,.62]]); hiss(2.2,.24,850); } else if (k==="win") { run([[523,.14,0],[659,.14,.15],[784,.14,.3],[1047,.5,.45]]); hiss(2.6,.24,850); }
  else if (k==="bad") run([[300,.16,0],[220,.3,.16]],"sawtooth",.04); else if (k==="lose") run([[330,.2,0],[277,.2,.2],[220,.5,.4]],"triangle",.08); } catch(e) {} }
function setMute(m){ MUTE = m; lsSet(SAVE+"Mute", m?"1":"0"); if (!m) { audioOn(); setTimeout(()=>sfx("tick"),60); } const b = document.querySelector('#vbBox [data-a="snd"]'); if (b) b.textContent = m ? "🔇" : "🔊"; }
/* the crowd: built once, scrolled with the camera */
let CROWD = null;
function crowd(){
  if (CROWD) return CROWD;
  const c = document.createElement("canvas"); c.width = 240; c.height = 44; const x = c.getContext("2d");
  x.fillStyle = "#1b1e27"; x.fillRect(0,0,240,44);
  const cols = ["#e9e3d5","#c8202f","#2f6fd1","#f2c14e","#3fa45b","#ffffff","#ff7a2f","#9b59d0","#222","#d9a066","#6b4226"];
  for (let r=0;r<6;r++) { x.fillStyle = r%2 ? "#262a35" : "#2d3240"; x.fillRect(0, 4+r*6, 240, 6);
    for (let i=0;i<60;i++) { const px = i*4 + (r%2?2:0) + ((i*7+r*3)%3===0?1:0); x.fillStyle = cols[(i*13+r*7+((i*r)%5))%cols.length]; x.fillRect(px, 5+r*6, 2, 2); x.fillStyle = cols[(i*5+r*11)%cols.length]; x.fillRect(px, 7+r*6, 2, 2); } }
  x.fillStyle = "#0e1016"; x.fillRect(0,40,240,4);
  for (let i=0;i<240;i+=24) { x.fillStyle = i%48 ? "#c8202f" : "#f2f2ee"; x.fillRect(i,40,20,3); }
  CROWD = c; return c;
}
const RCOL = ["#7dd3fc","#fda4af","#fde047","#c4b5fd","#86efac"];
const SKIN = ["#f1c7a0","#d9a066","#a8703f","#6b4226"];
function sprite(c, fx, fy, col, face, frame, opt){
  /* a 9x16 pixel player, feet at (fx, fy) */
  const P = (dx, dy, w, h, f) => { c.fillStyle = f; c.fillRect(face>0 ? fx+dx : fx-dx-w+1, fy-dy-h+1, w, h); };
  c.fillStyle = "rgba(0,0,0,.32)"; c.fillRect(fx-4, fy, 9, 2);
  if (opt.down) { c.fillStyle = "rgba(0,0,0,.28)"; c.fillRect(fx-8, fy, 17, 2); P(-8,0,2,3,"#111"); P(-6,0,3,4,opt.sock); P(-3,0,4,5,opt.pants); P(1,0,4,6,col.j); P(5,0,5,5,col.h); P(8,1,2,2,opt.skin); return; }
  const run = opt.run, f = frame%4;
  const la = run ? [-2,-1,1,-1][f] : -2, lb = run ? [1,0,-2,0][f] : 1;
  P(la, 0, 2, 1, "#111"); P(lb, 0, 2, 1, "#111");
  P(la, 1, 2, 2, opt.sock); P(lb, 1, 2, 2, opt.sock);
  P(-3, 3, 7, 3, opt.pants); P(-3, 3, 7, 1, shade(opt.pants,.8));
  P(-3, 6, 7, 5, col.j); P(-3, 6, 7, 1, shade(col.j,.7)); P(-3, 8, 7, 1, col.stripe);
  P(-4, 9, 9, 2, col.j);
  const arm = run ? [0,1,0,-1][f] : 0;
  P(-4, 6+arm, 1, 3, opt.skin); P(4, 6-arm, 1, 3, opt.skin);
  P(-3, 11, 6, 4, col.h); P(-1, 14, 2, 1, col.hs); P(1, 11, 2, 2, opt.skin); P(3, 11, 1, 3, "#9aa0a6");
  if (opt.ball) { P(3, 8, 2, 1, "#7a3e17"); P(4, 8, 1, 1, "#a9561f"); }
  if (opt.stun) { c.fillStyle = "rgba(255,255,255,.45)"; c.fillRect(fx-4, fy-14, 9, 15); }
}
const isC_ = (e, P) => e===P.car || e===P.caught;
/* how open a receiver is: green, yellow, red */
function openCol(r, P){ let d = 99; for (const e of P.E) if (!e.o) d = Math.min(d, d2(e,r)); return d > 2.6 ? "#4ade80" : d > 1.3 ? "#facc15" : "#f87171"; }
function render(dt){
  if (!CX || !LX || !G) return;
  const P = G.play, L = LX, IW = VW.IW, IH = VW.IH, sx = VW.sx;
  const visY = IW/sx;
  let fy = G.los + 6, fx = MID;
  if (P) { if (P.ball) { fy = P.ball.y; fx = P.ball.x; } else if (P.car) { fy = P.car.y + 4; fx = P.car.x; } else { fy = Math.max(G.los+5, P.qb.y+9); fx = MID; } }
  const KK = G.state==="kick" ? G.kick : null; if (KK) { if (KK.t!=null && !PAUSE) KK.t += dt; KK.by = KK.t==null ? G.los-7 : KK.y0 + (113-KK.y0)*Math.min(1,KK.t/.95); fy = KK.by + (KK.t==null ? 9 : 5); fx = MID; }
  const ty = clamp(fy - visY*.42, -16, 121 - visY);
  const over = FW*VW.sy - VW.free, tx = over > 0 ? clamp(fx - VW.free/2/VW.sy, 0, over/VW.sy) : -VW.gap/2/VW.sy;
  if (VW.init!==G) { VW.camY = ty; VW.camX = tx; VW.init = G; }
  const k = Math.min(1, dt*5); VW.camY += (ty - VW.camY)*k; VW.camX += (tx - VW.camX)*k;
  const my = me(), op = T(G.opp);
  L.setTransform(1,0,0,1,0,0); if (SHAKE > .3) { L.translate(Math.round(rnd(-SHAKE,SHAKE)*.5), Math.round(rnd(-SHAKE,SHAKE)*.5)); SHAKE *= Math.pow(.02, dt*2.2); } else SHAKE = 0;
  /* stands */
  L.fillStyle = "#14161d"; L.fillRect(0,0,IW,IH);
  const top = PY(FW), bot = PY(0), cr = crowd(), off = ((VW.camY*sx*.85) % cr.width + cr.width) % cr.width;
  for (let x=-off; x<IW; x+=cr.width) for (let y=top-47; y>-44; y-=40) L.drawImage(cr, Math.round(x), y);
  /* grass */
  L.fillStyle = "#215f2b"; L.fillRect(0, top-3, IW, IH-top+3);
  for (let y=Math.floor(VW.camY/5)*5-5; y<VW.camY+visY+5; y+=5) { if (y<-10||y>=110) continue;
    L.fillStyle = (Math.floor(y/5)%2+2)%2 ? "#2f8a3c" : "#2a7f37"; L.fillRect(PX(y), top, Math.ceil(5*sx)+1, bot-top); }
  const ez = (y0, c1, txt) => { const a = PX(y0), b = PX(y0+10); if (b<0||a>IW) return; L.fillStyle = c1; L.fillRect(a, top, b-a, bot-top);
    L.save(); L.fillStyle = "rgba(255,255,255,.88)"; L.font = `8px ${FONT}`; L.textAlign = "center"; L.textBaseline = "middle";
    const mid = Math.round((a+b)/2); for (let i=0;i<txt.length;i++) L.fillText(txt[i], mid, Math.round(top + (bot-top)*(i+1)/(txt.length+1))); L.restore(); };
  ez(-10, my.color, "VFG"); ez(100, op.color, op.ab.slice(0,4));
  L.fillStyle = "#1c5025"; L.fillRect(0, bot, IW, IH-bot);
  /* lines */
  L.fillStyle = "#f2f2ee"; L.fillRect(0, top, IW, 1); L.fillRect(0, bot, IW, 1);
  for (let y=-10; y<=110; y+=5) { const x = PX(y); if (x<-2||x>IW+2) continue; L.fillStyle = (y===0||y===100||y===-10||y===110) ? "#ffffff" : "rgba(255,255,255,.8)"; L.fillRect(x, top, 1, bot-top); }
  L.fillStyle = "rgba(255,255,255,.7)";
  for (let y=1; y<100; y++) { const x = PX(y); if (x<0||x>IW) continue; L.fillRect(x-1, PY(29.7), 2, 1); L.fillRect(x-1, PY(23.6), 2, 1); L.fillRect(x-1, PY(1), 2, 1); L.fillRect(x-1, PY(FW-1), 2, 1); }
  L.font = `8px ${FONT}`; L.textAlign = "center"; L.textBaseline = "middle"; L.fillStyle = "rgba(255,255,255,.75)";
  for (let y=10; y<100; y+=10) { const x = PX(y); if (x<-10||x>IW+10) continue; const n = String(y<=50?y:100-y); L.fillText(n, x, PY(8)); L.fillText(n, x, PY(FW-8)); }
  /* goal posts */
  const post = y => { const x = PX(y); if (x<-20||x>IW+20) return; const a = PY(MID-3.1), b = PY(MID+3.1), base = PY(MID);
    L.fillStyle = "#f2c14e"; L.fillRect(x, base-14, 2, 14); L.fillRect(x-1, Math.min(a,b)-30, 1, 0); 
    L.fillRect(x, a-14-22, 1, 22); L.fillRect(x, b-14-22, 1, 22);
    for (let t=0;t<=1;t+=.05) L.fillRect(x, Math.round(a + (b-a)*t) - 14, 1, 1);
    L.fillStyle = "rgba(0,0,0,.25)"; L.fillRect(x+2, base-1, 6, 1); };
  post(110); post(-10);
  /* line of scrimmage, line to gain */
  if (G.state!=="card" && G.state!=="final") {
    L.fillStyle = "#3b82f6"; L.fillRect(PX(G.los), top+1, 2, bot-top-1);
    if (!G.pat2 && G.los+G.togo < 100) { L.fillStyle = "#facc15"; L.fillRect(PX(G.los+G.togo), top+1, 2, bot-top-1); }
  }
  /* players */
  const clash = colorDist(my.color, op.color) < 140, opJ = clash ? "#f4f4f4" : op.color;
  const myC = {j:my.color, h:shade(my.color,.85), hs:"#ffffff", stripe:"#ffffff"}, opC = {j:opJ, h:clash?"#f4f4f4":op.color, hs:"#111111", stripe:clash?"#111111":"#ffffff"}, opP = clash ? "#30343f" : "#d7d7d0";
  if (P) {
    const ents = [...P.E].sort((a,b)=>b.x-a.x);
    for (const e of ents) {
      const hop = P.td && isC_(e,P) ? Math.abs(Math.sin(performance.now()/110))*1.6 : 0, sx_ = PX(e.y), sy_ = PY(e.x, hop); if (sx_<-12||sx_>IW+12) continue;
      const moving = Math.hypot(e.vx||0, e.vy||0) > .4; e.fr = (e.fr||0) + (moving ? dt*Math.hypot(e.vx,e.vy)*1.6 : 0);
      const face = e.o ? ((e.vy||0) < -1.5 ? -1 : 1) : ((e.vy||0) > 1.5 ? 1 : -1);
      const skin = SKIN[hash((e.nm||"")+e.k+(e.num||0)+(e.o?1:2))%4];
      const isC = e===P.car;
      if (isC || (P.aimR && P.aimR===e)) { L.fillStyle = isC ? "#ffd84d" : "#ffffff"; L.fillRect(sx_-5, sy_+2, 11, 1); L.fillRect(sx_-6, sy_+1, 1, 1); L.fillRect(sx_+6, sy_+1, 1, 1); }
      sprite(L, sx_, sy_, e.o ? myC : opC, face, Math.floor(e.fr), {run:moving, skin, pants:e.o?"#e9e9e4":opP, sock:e.o?my.color:op.color, ball:(isC || (e===P.qb && !P.car && !P.ball)), stun:e.stun>0, down:e.down});
      if (isC) { L.fillStyle = "#ffd84d"; L.fillRect(sx_-1, sy_-21, 3, 1); L.fillRect(sx_, sy_-20, 1, 1); }
    }
    if (G.state==="pre" && G.D<3) {
      P.recs.forEach((r,i)=>{ if (!r.pts) return; L.fillStyle = RCOL[i]; let a = {x:r.x,y:r.y}, n = 0; for (const p of r.pts) { const ln = Math.hypot((p.y-a.y)*VW.sx,(p.x-a.x)*VW.sy)||1; for (let t=0;t<ln;t+=1) if ((n++)%4<2) L.fillRect(PX(a.y+(p.y-a.y)*t/ln), PY(a.x+(p.x-a.x)*t/ln), 1, 1); a = p; }
        const x = PX(a.y), y = PY(a.x); L.fillRect(x-1,y-1,3,3); }); }
    if (P.blitz && G.D<2 && (G.state==="pre" || (G.state==="live" && P.ph==="qb" && P.t<.8))) { const x = PX(P.blitz.y), y = PY(P.blitz.x)-24; L.fillStyle = "#ff4d4d"; L.fillRect(x-1,y,3,5); L.fillRect(x-1,y+6,3,2); }
    /* the ball */
    const b = P.ball; if (b) { const bx = PX(b.y), by = PY(b.x); L.fillStyle = "rgba(0,0,0,.35)"; L.fillRect(bx-1, by, 3, 1);
      const bz = PY(b.x, b.z*1.6); L.fillStyle = "#7a3e17"; L.fillRect(bx-1, bz-1, 4, 2); L.fillStyle = "#fff"; L.fillRect(bx+1, bz-1, 1, 1); }
    /* aiming */
    if (IN.aim && P.ph==="qb" && !P.car && !P.ball) { const t = aimNow(); if (t) { const q = P.qb, col = G.lob ? "#ffd84d" : "#ff5a5a";
      const d = Math.hypot(t.x-q.x, t.y-q.y), arc = (G.lob ? 9 : 2.5)*Math.min(1, d/25);
      L.fillStyle = col; for (let s=0;s<=1;s+=.04) { const wx = q.x+(t.x-q.x)*s, wy = q.y+(t.y-q.y)*s; L.fillRect(PX(wy), PY(wx, 2 + arc*4*s*(1-s)), 1, 1); }
      const cx = PX(t.y), cy = PY(t.x); for (let a=0;a<6.28;a+=.4) L.fillRect(Math.round(cx+Math.cos(a)*5), Math.round(cy+Math.sin(a)*2.5), 1, 1); L.fillRect(cx, cy, 1, 1); } }
  }
  /* the kick: holder, kicker and the ball sailing at the posts */
  if (KK) { const y0 = G.los-7, s = KK.t==null ? 0 : Math.min(1, KK.t/.95), k = {pants:"#e9e9e4", sock:my.color, skin:SKIN[1]};
    sprite(L, PX(y0-.3), PY(MID+.9), myC, 1, 0, {...k}); sprite(L, PX(y0 - (KK.t==null ? 3.2 : .5)), PY(MID-1.1), myC, 1, Math.floor(performance.now()/120), {...k, run:KK.t!=null && KK.t<.2});
    for (let i=0;i<5;i++) { sprite(L, PX(G.los-1), PY(MID-4.4+i*2.2), myC, 1, 0, {...k}); sprite(L, PX(G.los+1), PY(MID-4.4+i*2.2), opC, -1, 0, {pants:opP, sock:op.color, skin:SKIN[2]}); }
    const bx = MID + ((KK.xEnd==null?MID:KK.xEnd)-MID)*s, z = KK.t==null ? .4 : .4 + 4*s*(1-s)*13 + s*6; L.fillStyle = "rgba(0,0,0,.35)"; L.fillRect(PX(KK.by)-1, PY(bx), 3, 1);
    L.fillStyle = "#7a3e17"; L.fillRect(PX(KK.by)-1, PY(bx,z)-1, 4, 3); L.fillStyle = "#fff"; L.fillRect(PX(KK.by)+1, PY(bx,z)-1, 1, 1); }
  /* dust and confetti */
  for (let i=FX.length-1;i>=0;i--) { const f = FX[i]; f.t -= dt; if (f.t<=0) { FX.splice(i,1); continue; } f.x += f.vx*dt; f.y += f.vy*dt; L.fillStyle = f.c;
    if (f.scr) L.fillRect(Math.round(f.x*IW), Math.round(f.y*IH), 2, ((f.t*9)|0)%2?1:2); else { f.z = Math.max(0, f.z + f.vz*dt); f.vz -= f.g*dt; L.fillRect(PX(f.y), PY(f.x,f.z), 1, 1); } }
  L.setTransform(1,0,0,1,0,0);
  /* upscale */
  CX.setTransform(1,0,0,1,0,0); CX.imageSmoothingEnabled = false; CX.drawImage(LC, 0, 0, CV.width, CV.height);
  /* names (sharp) */
  const S = VW.K*VW.dpr; CX.font = `${Math.round(7*VW.dpr)}px ${FONT}`; CX.textAlign = "center"; CX.textBaseline = "bottom";
  const lab = (e, col) => { const t = (e.nm || "").slice(0,14); if (!t) return; const x = PX(e.y)*S, y = (PY(e.x)-19)*S; const w = CX.measureText(t).width + 8*VW.dpr;
    CX.fillStyle = "rgba(0,0,0,.7)"; CX.fillRect(x-w/2, y-11*VW.dpr, w, 12*VW.dpr); CX.fillStyle = col||"#fff"; CX.fillText(t, x, y); };
  if (P) { if (G.state==="pre") P.E.filter(e=>e.o && e.p && e.k!=="OL").forEach(e=>lab(e)); else if (P.car) lab(P.car, "#ffd84d"); else if (P.aimR) lab(P.aimR, "#fff"); else if (P.ball && P.ball.tgt) lab(P.ball.tgt); }
  /* the receivers' numbers: colour shows how open he is (not on Hard and Extreme) */
  if (P && P.recs && (G.state==="pre" || (G.state==="live" && P.ph==="qb" && !P.car && !P.ball))) { const q = 13*VW.dpr;
    P.recs.forEach((e,i)=>{ if (G.state==="live" && e.delay && P.t < e.delay) return; const x = clamp(PX(e.y)*S, q, CV.width-q), y = (PY(e.x)-18)*S - (G.state==="pre" && e.nm ? 12*VW.dpr : 0);
      CX.fillStyle = "#000"; CX.fillRect(x-q/2-VW.dpr, y-q-VW.dpr, q+2*VW.dpr, q+2*VW.dpr); CX.fillStyle = G.state==="pre" ? RCOL[i] : G.D<2 ? openCol(e,P) : "#fff"; CX.fillRect(x-q/2, y-q, q, q);
      CX.fillStyle = "#000"; CX.textBaseline = "middle"; CX.fillText(String(i+1), x+.5*VW.dpr, y-q/2+VW.dpr); CX.textBaseline = "bottom"; }); }
  /* kicking meter */
  if (G.state==="kick" && G.kick && (G.kick.t==null || G.kick.t<.35)) { const K = G.kick; K.ph += K.res==null && !PAUSE ? K.w*dt : 0;
    const W = CV.width, H = CV.height, bw = Math.min(W*.84, 420*VW.dpr), bx = (W-bw)/2, by = H*.6, bh = 18*VW.dpr;
    CX.fillStyle = "rgba(0,0,0,.75)"; CX.fillRect(bx-10*VW.dpr, by-34*VW.dpr, bw+20*VW.dpr, bh+46*VW.dpr);
    CX.fillStyle = "#b91c1c"; CX.fillRect(bx, by, bw, bh); CX.fillStyle = "#22c55e"; CX.fillRect(bx + bw/2*(1-K.win), by, bw*K.win, bh);
    const n = K.res==null ? Math.sin(K.ph) : K.n; CX.fillStyle = "#fff"; CX.fillRect(bx + bw/2*(1+n) - 3*VW.dpr, by-6*VW.dpr, 6*VW.dpr, bh+12*VW.dpr);
    CX.fillStyle = "#ffd84d"; CX.font = `${Math.round(9*VW.dpr)}px ${FONT}`; CX.textAlign = "center"; CX.textBaseline = "bottom";
    CX.fillText(`${K.type==="xp"?"EXTRA POINT":`${K.dist} YD FG`} - TAP IN THE GREEN`, W/2, by-12*VW.dpr); }
}
/* where the throw goes right now: the finger, pulled toward the receiver you're aiming at and led to where he'll be */
function assist(raw, force){
  const P = G.play, D = G.D, q = P.qb;
  const R_ = force ? 4.5 : [7,5.5,4,2.5][D], W_ = force ? [1,.97,.88,.75][D] : [1,.92,.75,.5][D];
  let best = null, bd = 1e9;
  for (const r of P.E.filter(isRec)) { const d = force ? Math.hypot((r.x-raw.x)*VW.sy, (r.y-raw.y)*VW.sx)/6 : Math.hypot(r.x-raw.x, r.y-raw.y); if (d < bd) { bd = d; best = r; } }
  if (!best || bd > R_) { P.aimR = null; return {x:raw.x, y:raw.y, r:null}; }
  let px = best.x, py = best.y;
  for (let i=0;i<3;i++) { const T_ = flightT(Math.hypot(px-q.x, py-q.y), q.a.str, G.lob); px = best.x + (best.vx||0)*T_; py = best.y + (best.vy||0)*T_; }
  px = clamp(px, .8, FW-.8);
  P.aimR = best;
  return {x: raw.x + (px-raw.x)*W_, y: raw.y + (py-raw.y)*W_, r:best};
}
/* throw straight to receiver 1-5 (number keys) */
function throwTo(i){ const P = G && G.play; if (!P || G.state!=="live" || P.ph!=="qb" || P.car || P.ball) return; const r = P.recs[i]; if (!r || (r.delay && P.t < r.delay)) return; const t = assist({x:r.x, y:r.y}, true); P.aimR = null; if (t.r) throwBall(t.x, t.y); }
function aimNow(){ const a = IN.aim; if (!a || !G.play || G.state!=="live") return null; const w = toWorld(a.lx, a.ly - a.off); return assist(w, a.force); }
function flash(t, big){ if (!G) return; G.msg = {t, big}; MSGT = performance.now(); const m = $("#vbMsg"); if (m) { m.textContent = t; m.className = "vbmsg on" + (big?" big":""); } }
function loop(now){
  RAF = 0; if (!G || !CV || !document.body.contains(CV) || !pageOn()) return;
  const dt = Math.min(.05, (now - (LAST||now))/1000); LAST = now;
  RAF = requestAnimationFrame(loop);
  try {
    const P0 = G.play;
    if (P0 && P0.car && IN.sp && IN.down && now - IN.down.t > 110) IN.steer = clamp(toWorld(IN.sp.lx, IN.sp.ly).x, 1, FW-1);
    if (G.state==="live" && !PAUSE) { const t0 = P0.t; let s = dt; while (s > 0) { const h = Math.min(.02, s); step(h); s -= h; if (G.state!=="live") break; }
      if (t0 <= 1.4 && P0.t > 1.4 && G.play===P0 && G.state==="live") ui(); }
    if (!G) return;
    render(PAUSE ? 0 : dt); hud();
  } catch(e) { console.error(e); }
  const m = $("#vbMsg"); if (m && m.classList.contains("on") && now - MSGT > 1300) m.classList.remove("on");
}
function startLoop(){ if (!RAF) { LAST = 0; RAF = requestAnimationFrame(loop); } }

/* ---------- input ---------- */
function cpos(ev){ const r = CV.getBoundingClientRect(), rot = box() && box().classList.contains("rot");
  const x = rot ? ev.clientY - r.top : ev.clientX - r.left, y = rot ? r.right - ev.clientX : ev.clientY - r.top;
  return {x, y, lx:x/VW.K, ly:y/VW.K}; }
function bindCanvas(){
  CV.addEventListener("contextmenu", ev=>{ ev.preventDefault(); if (G && !PAUSE) { G.lob = !G.lob; ui(); } });
  CV.addEventListener("pointerdown", ev=>{
    if (!G || PAUSE || ev.button===2 || ev.button===1) return; ev.preventDefault(); if (IN.down && IN.down.id!==ev.pointerId && performance.now()-IN.down.t < 4000) return;
    const p = cpos(ev); try { CV.setPointerCapture(ev.pointerId); } catch(e) {}
    const P = G.play; IN.down = {id:ev.pointerId, x:p.x, y:p.y, t:performance.now(), st:G.state, car:!!(P && P.car)}; IN.sp = null; IN.aim = null;
    if (G.state==="kick") { kickNow(); return; }
    if (G.state==="live" && P && P.ph==="qb" && !P.car && !P.ball) { IN.aim = {lx:p.lx, ly:p.ly, off: ev.pointerType==="touch" ? 12 : 0, force:false}; return; }
    IN.sp = {lx:p.lx, ly:p.ly};
  });
  CV.addEventListener("pointermove", ev=>{
    if (!G || !IN.down || IN.down.id!==ev.pointerId) return; const p = cpos(ev);
    if (IN.aim) { IN.aim.lx = p.lx; IN.aim.ly = p.ly; return; }
    IN.sp = {lx:p.lx, ly:p.ly};
  });
  const up = ev=>{
    if (!G || !IN.down || IN.down.id!==ev.pointerId) return; const p = cpos(ev), d = IN.down, aim = IN.aim; IN.down = null; IN.steer = null; IN.sp = null; IN.aim = null;
    if (PAUSE) return;
    const dx = p.x-d.x, dy = p.y-d.y, dt = performance.now()-d.t, P = G.play, moved = Math.hypot(dx,dy);
    if (aim) {
      if (G.state!=="live" || !P) return;
      if (moved < 14) { aim.force = true; aim.off = -9; }       /* a tap on (or near) a receiver throws it to him */
      aim.lx = p.lx; aim.ly = p.ly; IN.aim = aim; const t = aimNow(); IN.aim = null; P.aimR = null;
      if (t && (moved >= 14 || t.r)) throwBall(t.x, t.y);
      return; }
    if (d.st==="pre" && G.state==="pre" && moved < 16) { snap(); return; }
    if (P && P.car && d.car && dt < 320 && moved > 22) {
      if (Math.abs(dy) > Math.abs(dx)) juke(dy < 0 ? 1 : -1); else if (dx > 0) dive(); else slow(); }
  };
  CV.addEventListener("pointerup", up);
  const drop = ev=>{ if (IN.down && IN.down.id!==ev.pointerId) return; IN.down = null; IN.steer = null; IN.sp = null; IN.aim = null; if (G && G.play) G.play.aimR = null; };
  CV.addEventListener("pointercancel", drop);
}
const pageOn = () => location.hash.slice(1)==="bowl";
document.addEventListener("keydown", ev=>{
  if (!G || !pageOn() || /input|select|textarea/i.test((ev.target||{}).tagName||"")) return;
  const k = ev.key, P = G.play;
  if (DLG) { if (k==="Escape") { ev.preventDefault(); DLG.esc && DLG.esc(); } return; }
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return; audioOn();
  if (/^[1-5]$/.test(k)) { throwTo(+k-1); return; }
  if (k==="p"||k==="P") { act("menu"); return; }
  if (k==="a"||k==="A") { audible(); return; }
  if (k===" "||k==="Enter") { ev.preventDefault(); if (G.state==="pre") snap(); else if (P && P.car) dive(); else if (G.state==="kick") kickNow(); else if (G.state==="card") { G.card = null; advance(); } }
  else if (k==="ArrowUp"||k==="ArrowDown") { ev.preventDefault(); const d = k==="ArrowUp"?1:-1; if (P && P.car && !ev.repeat) juke(d); IN.kx = IN.held = d; }
  else if (k==="ArrowRight") { ev.preventDefault(); dive(); }
  else if (k==="ArrowLeft") { ev.preventDefault(); slow(); }
  else if (k==="l"||k==="L") { G.lob = !G.lob; ui(); }
  else if (k==="h"||k==="H") handoff();
  else if (k==="r"||k==="R") scramble();
  else if (k==="t"||k==="T") timeout();
  else if (k==="f"||k==="F") toggleFS();
  else if (k==="Escape" && FS) toggleFS(false);
});
document.addEventListener("keyup", ev=>{ if (ev.key==="ArrowUp"||ev.key==="ArrowDown") IN.kx = IN.held = 0; });
window.addEventListener("blur", ()=>{ IN.kx = IN.held = 0; });
document.addEventListener("visibilitychange", ()=>{ if (document.hidden) { IN.kx = IN.held = 0; if (G && G.state==="live" && !DLG) act("menu"); } });

/* ===================== THE GAME BOX ===================== */
let TAB = "play", SEL = null, MSG = "", TR = {t:null, gp:[], gk:[], tp:[], tk:[]}, SCREEN = "load", FS = false;
const root = () => $("#vbRoot");
const box = () => $("#vbBox");
const st = s => { const f = Math.floor(s), h = s-f >= .5; return `<span class="vbst" title="${s} stars">${"★".repeat(f)}${h?"½":""}<i>${"★".repeat(5-f-(h?1:0))}</i></span>`; };
const badge = (t, big) => `<span class="vbb${big?" big":""}" style="background:${esc(t.color)}">${esc(t.ab)}</span>`;
const pips = (v) => `<span class="vbpp">${Array.from({length:10},(_,i)=>`<span class="${i<v?"on":""}"></span>`).join("")}</span>`;
const meter = (v, cls) => `<span class="vbmt ${cls||""}"><span style="width:${clamp(v,0,100)}%"></span></span>`;
const rec = t => `${t.w}-${t.l}${t.t?"-"+t.t:""}`;
function shell(){
  const r = root(); if (!r || box()) return;
  r.innerHTML = `<div class="vbx" id="vbBox"><div class="vbx-bar"><span class="vbx-logo">VFG <b>BOWL</b></span><span class="vbx-sub" id="vbSub"></span>
   <button type="button" class="vbx-ic" data-a="snd" title="Sound" aria-label="Sound on or off">${MUTE?"🔇":"🔊"}</button><button type="button" class="vbx-ic" data-a="menu" title="Main menu" aria-label="Main menu">☰</button><button type="button" class="vbx-ic" data-a="fs" title="Fullscreen (F)" aria-label="Fullscreen">⛶</button></div>
   <div class="vbx-scr" id="vbScr"></div></div>`;
}
function toggleFS(on){
  const b = box(); if (!b) return; FS = on==null ? !FS : !!on;
  b.classList.toggle("fs", FS); document.documentElement.classList.toggle("vbx-lock", FS);
  try { if (FS && b.requestFullscreen && !document.fullscreenElement) b.requestFullscreen().then(()=>{ try { screen.orientation.lock("landscape").catch(()=>{}); } catch(e) {} }).catch(()=>{});
    else if (!FS && document.fullscreenElement) document.exitFullscreen().catch(()=>{}); } catch(e) {}
  orient(); setTimeout(()=>{ orient(); sizeCanvas(); }, 80); setTimeout(()=>{ orient(); sizeCanvas(); }, 400);
}
function orient(){ const b = box(); if (b) b.classList.toggle("rot", FS && window.innerHeight > window.innerWidth*1.1); }
let DLG = null;
function dlg(o){ const b = box(); if (!b) return; closeDlg(); PAUSE = true; const d = document.createElement("div"); d.className = "vbdlg"; d.setAttribute("role","dialog");
  d.innerHTML = `<div class="in"><p class="kk">${esc(o.h)}</p>${o.p?`<p>${esc(o.p)}</p>`:""}${o.input!=null?`<input type="text" maxlength="24" value="${esc(o.input)}" aria-label="${esc(o.h)}">`:""}${o.b.map(([l,,c],i)=>`<button type="button" class="${c||"gbtn2"}" data-i="${i}">${esc(l)}</button>`).join("")}</div>`;
  d.addEventListener("click", ev=>{ ev.stopPropagation(); const t = ev.target.closest("[data-i]"); if (!t) return; const v = d.querySelector("input"); const f = o.b[+t.dataset.i][1]; closeDlg(); if (f) f(v ? v.value : undefined); });
  b.appendChild(d); DLG = {el:d, esc:()=>{ const f = o.b[o.b.length-1][1]; closeDlg(); if (f && o.escRuns) f(); }}; const f = d.querySelector("input"); if (f) f.focus(); }
function closeDlg(){ if (DLG) DLG.el.remove(); DLG = null; PAUSE = false; LAST = 0; }
function pauseMenu(){
  dlg({h:"PAUSED", b:[["RESUME",null,"gbtn"],[MUTE?"SOUND: OFF":"SOUND: ON",()=>{ setMute(!MUTE); pauseMenu(); }],["HOW TO PLAY",()=>dlg({h:"CONTROLS", p:"Tap a receiver (or press 1-5) to throw to him, or drag to aim. Hold above or below your runner to steer. Swipe up or down to juke, forward to dive, back to slow down. PLAY changes the play before the snap.", b:[["BACK",pauseMenu,"gbtn"]], escRuns:true})],
    ["SIM THE REST",()=>dlg({h:"SIM THE REST?", p:"The computer finishes this game from here. You can't undo it.", b:[["YES, SIM IT",()=>simRest(),"gbtn"],["GO BACK",pauseMenu]], escRuns:true})],
    ["SAVE AND QUIT",quitGame]]}); }
function quitGame(){ if (!G) return; const P = G.play;
  if (G.state==="post" && P && P.over) resolve(P.over);           /* the play is over: it counts */
  if (G && G.state==="kick" && G.kick && G.kick.res!=null) { const K = G.kick; G.kick = null; if (K.type==="xp") { if (K.res) G.sc[0]++; G.nextP = {who:"opp",y:25,why:"kickoff"}; } else if (K.res) { G.sc[0] += 3; G.nextP = {who:"opp",y:25,why:"kickoff"}; } else G.nextP = {who:"opp", y:clamp(100-Math.max(G.los,20),1,80), why:"missed FG"}; advance(); }
  if (G && G.state!=="final") saveG(); G = null; CV = null; SCREEN = "title"; draw.reset = true; draw(); }
function sub(){ const s = $("#vbSub"); if (!s) return; s.textContent = B && SCREEN!=="title" && SCREEN!=="new" ? `${me().ab} · S${B.season} · ${rec(me())}` : ""; }
function draw(){
  shell(); const S = $("#vbScr"); if (!S) return; sub();
  if (SCREEN==="load") return;
  if (G) { if (!$("#vbCv")) buildGame(); ui(); return; }
  CV = null;
  const old = S.querySelector(".vbm"), sc = old ? old.scrollTop : 0;
  const html = SCREEN==="title" ? titleScreen() : (SCREEN==="help" && !B) ? `<button class="gbtn" type="button" data-a="back" style="margin-bottom:10px">◀ BACK</button>${helpTab()}` : (!B || SCREEN==="new") ? newScreen() : hub();
  S.innerHTML = `<div class="vbm${SCREEN==="title"?" ttl":""}">${html}</div>`;
  if (!draw.reset) S.querySelector(".vbm").scrollTop = sc; draw.reset = false;
}
function loading(){
  const S = $("#vbScr"); if (!S) return;
  S.innerHTML = `<div class="vbload"><div class="vbx-big">VFG <b>BOWL</b></div><p>LOADING THE VFG LEAGUE</p><div class="vbbar"><span id="vbLb"></span></div><p class="dim">VICTORY FOOTBALL GRIDIRON</p></div>`;
  const t0 = performance.now();
  const tick = () => { const b = $("#vbLb"); const ready = (VFG.teams||[]).some(t=>(t.players||[]).length) && (!document.fonts || document.fonts.check(`8px ${FONT}`) || performance.now()-t0 > 3000);
    const p = Math.min(1, (performance.now()-t0)/1400); if (b) b.style.width = Math.round((ready ? p : Math.min(p,.85))*100) + "%";
    if (p >= 1 && ready) { SCREEN = "title"; draw(); return; } setTimeout(tick, 50); };
  tick();
}
function titleScreen(){
  return `<div class="vbtitle"><div class="vbx-big">VFG <b>BOWL</b></div><p class="dim">THE REAL VFG LEAGUE · RETRO FOOTBALL</p>
   <div class="vbfield"><span></span><span></span><span></span><span></span><span></span><i>🏈</i></div>
   ${B?`<button class="gbtn" type="button" data-a="go">CONTINUE</button><p class="dim">${esc(me().name)} · SEASON ${B.season} · ${rec(me())}</p>`:""}
   <button class="${B?"gbtn2":"gbtn"}" type="button" data-a="newc">NEW CAREER</button>
   <button class="gbtn2" type="button" data-a="howto">HOW TO PLAY</button>
   <p class="dim">TIP: HIT ⛶ FOR FULLSCREEN. ON A PHONE, TURN IT SIDEWAYS.</p></div>`;
}
function newScreen(){
  const teams = (VFG.teams||[]).filter(t=>(t.players||[]).length);
  const sel = NEW.ab || (teams[0] && teamAb(teams[0]));
  return `<div class="box vbnew"><p class="kk">NEW CAREER</p><h3>PICK YOUR FRANCHISE</h3><p class="sm">Every team is a real VFG roster. Your stars are the league's players, rated from their OVRs and VFG stats.</p>
  <div class="vbpick">${teams.map(t=>{ const ab = teamAb(t); return `<button type="button" class="${ab===sel?"on":""}" data-a="nab" data-k="${esc(ab)}">${badge({ab, color:t.color||"#555"})}<b>${esc(t.name)}</b><span class="sm">${t.players.length} players</span></button>`; }).join("")}</div>
  <p class="kk" style="margin-top:16px">DIFFICULTY</p><div class="vbseg">${Object.entries(DIFF).map(([k,v])=>`<button type="button" class="${NEW.diff===k?"on":""}" data-a="ndiff" data-k="${k}">${v}</button>`).join("")}</div>
  <p class="sm">${DIFFTXT[NEW.diff]}</p>
  <label class="vbchk"><input type="checkbox" data-a="ncap" ${NEW.expCap?"checked":""}> Expanded salary cap ($200M instead of $150M)</label>
  <label class="vbchk"><input type="checkbox" data-a="nros" ${NEW.expRoster?"checked":""}> Expanded roster (12 star players instead of 10)</label>
  ${B?`<p class="vbwarn">Starting a new career deletes your current one.</p>`:""}
  <div class="vbbtns"><button class="gbtn2" type="button" data-a="back">BACK</button><button class="gbtn" type="button" data-a="start" style="flex:1">START CAREER</button></div></div>`;
}
const NEW = {ab:null, diff:"med", expCap:false, expRoster:false};
function head(){
  const t = me();
  return `<div class="vbhd">${badge(t,true)}<div><b>${esc(t.name)}</b><span class="sm">SEASON ${B.season} · ${B.phase==="reg"?`WEEK ${Math.min(B.week+1,B.sched.length)}`:B.phase==="po"?"PLAYOFFS":"OFFSEASON"} · ${rec(t)} · ${DIFF[B.set.diff].toUpperCase()}</span></div>
   <div class="vbcc"><span><i>CC</i><b>${B.cc}</b></span><span><i>CAP</i><b>$${pay(t)}/${capOf()}M</b></span><span><i>FANS</i>${meter(B.fans)}</span><span><i>JOB</i>${meter(B.job, B.job<30?"bad":"")}</span></div></div>
   <div class="frtabs vbtabs">${[["play","PLAY"],["roster","ROSTER"],["staff","STAFF"],["office","OFFICE"],["fa","FREE AGENTS"],["trade","TRADES"],["league","LEAGUE"],["help","HOW TO PLAY"]].map(([k,l])=>`<button type="button" class="${TAB===k?"on":""}" data-a="tab" data-k="${k}">${l}</button>`).join("")}</div>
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
  let h = !g && iss.length ? `<div class="box" style="margin-bottom:12px">${iss.map(x=>`<p class="vbwarn">${esc(x)}</p>`).join("")}<p class="sm">Release or trade players, or let the front office handle it.</p><button class="gbtn" type="button" data-a="autofix">FIX MY ROSTER</button></div>` : "";
  if (B.phase==="po" && !B.po.seeds.includes(B.my)) h += `<div class="box"><p class="kk">PLAYOFFS</p><p>You missed the playoffs this year.</p><button class="gbtn" type="button" data-a="simwk">SIM ${B.po.final?"THE VFG BOWL":"THE NEXT ROUND"}</button></div>`;
  else if (g) {
    const opp = T(g.h===B.my?g.a:g.h), u1 = unit(t), u2 = unit(opp), rd = B.phase==="po" ? (B.po.final ? "THE VFG BOWL" : `PLAYOFFS · ROUND ${B.po.rd}`) : `WEEK ${B.week+1} OF ${B.sched.length}`;
    h += `<div class="box vbnext${B.phase==="po"&&B.po.final?" gold":""}"><p class="kk">${rd} · ${g.h===B.my?"HOME":"AWAY"}</p>
     <div class="frvs"><div>${badge(t,true)}<b>${esc(t.name)}</b><span class="sm">${rec(t)} · OFF ${u1.off} · DEF ${u1.def}</span></div><i>VS</i><div>${badge(opp,true)}<b>${esc(opp.name)}</b><span class="sm">${rec(opp)} · OFF ${u2.off} · DEF ${u2.def}</span></div></div>
     ${iss.map(x=>`<p class="vbwarn">${esc(x)}</p>`).join("")}${iss.length?`<button class="gbtn" type="button" data-a="autofix" style="width:100%;margin-bottom:8px">FIX MY ROSTER</button>`:""}
     ${G==null && lsGet(SAVE+"G") ? `<button class="gbtn" type="button" data-a="resume" style="width:100%">RESUME GAME</button>` : `<button class="gbtn" type="button" data-a="play" style="width:100%" ${iss.length?"disabled":""}>▶ KICK OFF</button><button class="gbtn2" type="button" data-a="simgame" style="width:100%;margin-top:8px" ${iss.length?"disabled":""}>SIM THIS GAME</button>`}
     <p class="sm" style="margin-top:8px">You play every offensive snap. Your defense is simulated from your defensive stars and your defensive coordinator.</p></div>`;
  } else if (B.phase==="po") { const out = !B.po.alive.includes(B.my);
    h += `<div class="box vbnext"><p class="kk">PLAYOFFS · ROUND ${B.po.rd}</p><p>${out?"Your season is over. See who wins it all.":"You earned a first-round bye. Your players rest while the others fight for a spot."}</p><button class="gbtn" type="button" data-a="simwk" style="width:100%">SIM ${B.po.final?"THE VFG BOWL":"THIS ROUND"}</button></div>`;
  } else if (B.phase==="reg") h += `<div class="box"><p class="kk">WEEK ${B.week+1}</p><p>Bye week. Your players rest up.</p><button class="gbtn" type="button" data-a="simwk">SIM THE WEEK</button></div>`;
  h += `<div class="box" style="margin-top:12px"><p class="kk">OWNER'S GOAL</p><p><b>${esc(B.goal?B.goal.t:"")}</b></p><p class="sm">Job security ${Math.round(B.job)}/100. Miss the goal and it drops a lot; if it hits zero after the season, you're fired.</p></div>`;
  if (B.last) h += lastGame();
  h += newsBox();
  return h;
}
function lastGame(){
  const L = B.last, o = T(L.opp); if (!o) return "";
  const box_ = Object.entries(L.box||{}).map(([id,s])=>{ const p = me().stars.find(x=>x.id===id); return p ? [p,s] : null; }).filter(Boolean);
  return `<details class="box frbox" style="margin-top:12px"><summary>LAST GAME: ${L.my>L.op?"W":L.my<L.op?"L":"T"} ${L.my}-${L.op} VS ${esc(o.name.toUpperCase())} (+${L.cc} CC)</summary>
   ${box_.length?`<h4>Your stars</h4>${box_.map(([p,s])=>`<p><i>${p.pos}</i><b>${esc(nm(p))}</b><span>${esc(statLine(p.pos,s))}</span></p>`).join("")}`:""}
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
     ${O.offers.length?`<p class="kk" style="margin-top:12px">JOB OFFERS</p>${O.offers.map(ab=>{ const x = T(ab); return `<p class="frld">${badge(x)}<b>${esc(x.name)}</b><em>${rec(x)}</em><button class="gbtn2" type="button" data-a="job" data-k="${ab}">TAKE THE JOB</button></p>`; }).join("")}`:""}
     ${O.fired?`<button class="gbtn2" type="button" data-a="newc" style="margin-top:10px">NEW CAREER</button>`:`<button class="gbtn" type="button" data-a="toresign" style="margin-top:14px;width:100%">CONTINUE TO CONTRACTS</button>`}</div>` + newsBox();
  }
  if (O.step==="resign") {
    const ex = t.stars.filter(p=>p.yrs<=0);
    return `<div class="box"><p class="kk">EXPIRING CONTRACTS</p>${ex.length?ex.map(p=>`<div class="vbrow"><div>${posTag(p)}<b>${esc(nm(p))}</b> ${st(stars(p))}<span class="sm">Age ${p.age} · morale ${Math.round(p.mor)} · asks $${salary(stars(p))}M · costs ${extCost(p)} CC</span></div>
      <div class="vbbtns">${[1,2,3,4].map(y=>`<button class="gbtn2" type="button" data-a="resign" data-k="${p.id}" data-y="${y}" ${willing(p)?"":"disabled"}>${y} YR</button>`).join("")}<button class="gbtn2" type="button" data-a="letgo" data-k="${p.id}">LET GO</button></div></div>`).join("")
      :`<p class="sm">No contracts expiring on your team.</p>`}
     <p class="sm">Players with low morale won't re-sign. Anyone you don't re-sign leaves in free agency.</p>
     <button class="gbtn" type="button" data-a="todraft" style="margin-top:12px;width:100%">CONTINUE TO THE DRAFT</button></div>`;
  }
  if (O.step==="draft" && B.dr) return draftTab();
  return `<div class="box"><p class="kk">OFFSEASON</p><h3>GET READY FOR SEASON ${B.season+1}</h3>
   ${(O.draft||[]).length?`<p class="sm">Your draft: ${O.draft.map(d=>`R${d.r} ${esc(d.took?d.took.n:"")}`).join(" · ")}</p>`:""}
   <p>Sign free agents, hire coordinators, upgrade facilities and make trades now. Then start the new season.</p>
   ${rosterIssues().map(x=>`<p class="vbwarn">${esc(x)}</p>`).join("")}
   <div class="vbbtns"><button class="gbtn2" type="button" data-a="tab" data-k="fa">FREE AGENTS</button><button class="gbtn2" type="button" data-a="tab" data-k="staff">STAFF</button><button class="gbtn2" type="button" data-a="tab" data-k="office">OFFICE</button><button class="gbtn2" type="button" data-a="tab" data-k="trade">TRADES</button></div>
   ${rosterIssues().length?`<button class="gbtn" type="button" data-a="autofix" style="margin-top:10px;width:100%">FIX MY ROSTER</button>`:""}
   <button class="gbtn" type="button" data-a="newseason" style="margin-top:12px;width:100%">START SEASON ${B.season+1}</button></div>` + newsBox();
}
function draftTab(){
  const D = B.dr, s = D.slots[D.at], mine = s && s.own===B.my;
  const pros = [...D.pros].sort((a,b)=>stars(b)-stars(a));
  return `<div class="box"><p class="kk">VFG DRAFT · ROUND ${s?s.r:"-"} · PICK ${D.at+1} OF ${D.slots.length}</p>
   <p>${mine?"<b>You're on the clock.</b>":"Waiting…"} Scouting reports left: <b>${D.scout}</b>${trait("Talent Spotter")?" · your Talent Spotter shows every prospect's potential":""}</p>
   <p class="sm">Scouting reveals a prospect's potential. Or pass and trade the pick for ${PASSCC[s?s.r:3]} CC. Rookie deals are cheap and last 3 years.</p>
   ${mine?`<button class="gbtn2" type="button" data-a="dpass">PASS (+${PASSCC[s.r]} CC)</button>`:""}
   <div style="margin-top:10px">${pros.map(p=>`<div class="vbrow"><div>${posTag(p)}<b>${esc(nm(p))}</b> ${st(stars(p))}<span class="sm">Age ${p.age} · potential ${draftPot(p)?st(p.pot):"<b>?</b>"} · $${p.sal}M · ${ATTR[p.pos].map(k=>`${ANAME[k]} ${p.a[k]}`).join(", ")}</span></div>
     <div class="vbbtns">${!draftPot(p)?`<button class="gbtn2" type="button" data-a="scout" data-k="${p.id}" ${D.scout>0?"":"disabled"}>SCOUT</button>`:""}${mine?`<button class="gbtn2" type="button" data-a="dpick" data-k="${p.id}">DRAFT</button>`:""}</div></div>`).join("")}</div></div>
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
    <div class="vbseg sm2">${Object.entries(TRAIN).map(([k,v])=>`<button type="button" class="${B.set.train===k?"on":""}" data-a="train" data-k="${k}" title="${esc(v[1])}">${v[0].toUpperCase()} TRAINING</button>`).join("")}</div></div>
   <p class="sm">${esc(TRAIN[B.set.train][1])}. Everyone else on the field is a regular player whose rating comes from your coordinators.</p>
   ${rosterIssues().map(x=>`<p class="vbwarn">${esc(x)}</p>`).join("")}
   ${sel ? playerCard(sel) : ""}
   <div class="vbros">${list.map(p=>`<button type="button" class="vbpl${p.id===SEL?" sel":""}" data-a="sel" data-k="${p.id}">${posTag(p)}<b>${esc(nm(p))}${p.lv?` <small class="up">+${p.lv} LVL</small>`:""}${p.inj?` <small class="dn">INJ ${p.inj}w</small>`:""}${p.rest?` <small>REST</small>`:""}${starter.has(p.id)?"":` <small>bench</small>`}</b>
     ${st(stars(p))}<span class="sm">Age ${p.age} · $${p.sal}M × ${p.yrs}y · cond ${Math.round(p.cond)} · mor ${Math.round(p.mor)}</span></button>`).join("")}</div>
   <button class="gbtn2" type="button" data-a="event" style="margin-top:8px">TEAM DINNER (+12 MORALE, ${EVT} CC)</button>
   ${sel ? "" : `<p class="sm" style="margin-top:10px">Tap a player to see his attributes, level him up, rest him, extend his contract or release him.</p>`}</div>`;
}
function playerCard(p){
  const s = p.st, c = p.car;
  return `<div class="box vbcard2"><div class="vbhd">${posTag(p)}<div><b>${esc(nm(p))}</b><span class="sm">${POSN[p.pos]} · age ${p.age} · @${esc(p.n)}</span></div>${st(stars(p))}</div>
   <p class="sm">Potential ${st(p.pot)} · XP ${Math.round(p.xp)}/100 ${p.lv?`· <b class="up">${p.lv} level-up${p.lv>1?"s":""} to spend</b>`:""}</p>${meter(p.xp)}
   ${ATTR[p.pos].map(k=>`<div class="vbattr"><span>${ANAME[k]}</span>${pips(p.a[k])}<b>${p.a[k]}${eff(p,k)!==p.a[k]?` <small class="${eff(p,k)>p.a[k]?"up":"dn"}">(${eff(p,k)})</small>`:""}</b>${p.lv && canLevel(p,k)?`<button class="gbtn2" type="button" data-a="lvl" data-k="${p.id}" data-y="${k}">+1</button>`:""}</div>`).join("")}
   <div class="vbattr"><span>Condition</span>${meter(p.cond, p.cond<50?"bad":"")}<b>${Math.round(p.cond)}</b></div>
   <div class="vbattr"><span>Morale</span>${meter(p.mor, p.mor<30?"bad":"")}<b>${Math.round(p.mor)}</b></div>
   <p class="sm">Contract: $${p.sal}M for ${p.yrs} more season${p.yrs===1?"":"s"}${p.inj?` · injured, out ${p.inj} week${p.inj>1?"s":""}`:""}.</p>
   <p class="sm">This season: ${esc(statLine(p.pos, s))}${Object.keys(c).length?` · Career: ${esc(statLine(p.pos, c))}`:""}</p>
   <div class="vbbtns">
    <button class="gbtn2" type="button" data-a="meet" data-k="${p.id}">MEETING (+1 LVL, ${meetCost(p)} CC)</button>
    <button class="gbtn2" type="button" data-a="rest" data-k="${p.id}">${p.rest?"DON'T REST":"REST NEXT GAME"}</button>
    ${p.yrs<=1 && B.phase!=="off" ? [1,2,3].map(y=>`<button class="gbtn2" type="button" data-a="ext" data-k="${p.id}" data-y="${y}">EXTEND ${y}Y (${extCost(p)} CC)</button>`).join("") : ""}
    <button class="gbtn2" type="button" data-a="rename" data-k="${p.id}">RENAME</button>
    <button class="gbtn2" type="button" data-a="rel" data-k="${p.id}">RELEASE</button></div></div>`;
}

/* ---------- staff, front office, free agents ---------- */
function coachCard(c, hireI){
  return `<div class="vbrow"><div><i class="vbpos">${c.role}</i><b>${esc(cnm(c))}</b> ${st(c.s)}<span class="sm">${c.tr?`<b>${esc(c.tr)}</b>: ${esc(TRAITS[c.tr])}`:"No special trait"}</span></div>
   ${hireI!=null?`<div class="vbbtns"><button class="gbtn2" type="button" data-a="hire" data-k="${hireI}">HIRE (${hireCost(c)} CC)</button></div>`:""}</div>`;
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
   <div class="box" style="margin-top:12px"><p class="kk">FACILITIES</p>${Object.entries(FAC).map(([k,[n,d]])=>`<div class="vbattr"><span>${n}</span>${pips(B.fac[k])}<b>${B.fac[k]}</b>${B.fac[k]<10?`<button class="gbtn2" type="button" data-a="fac" data-k="${k}">UPGRADE (${facCost(B.fac[k])} CC)</button>`:""}</div><p class="sm" style="margin:-2px 0 8px">${d}.</p>`).join("")}
   <p class="sm">Facilities wear down a bit every offseason.</p></div>
   <div class="box" style="margin-top:12px"><p class="kk">SALARY CAP</p><p>$${pay(t)}M of $${capOf()}M used · room $${room(t)}M</p><button class="gbtn2" type="button" data-a="capup">RAISE THE CAP $25M (${CAPUP} CC)</button></div>
   <div class="box" style="margin-top:12px"><p class="kk">FANS AND OWNER</p>
    <div class="vbattr"><span>Fan happiness</span>${meter(B.fans)}<b>${Math.round(B.fans)}</b></div>
    <div class="vbattr"><span>Job security</span>${meter(B.job, B.job<30?"bad":"")}<b>${Math.round(B.job)}</b></div>
    <p class="sm">Owner's goal this season: <b>${esc(B.goal?B.goal.t:"")}</b>. Team rating: offense ${u.off}, defense ${u.def}.</p></div>
   <div class="box" style="margin-top:12px"><p class="kk">SETTINGS</p><div class="vbseg">${Object.entries(DIFF).map(([k,v])=>`<button type="button" class="${B.set.diff===k?"on":""}" data-a="diff" data-k="${k}">${v}</button>`).join("")}</div>
    <p class="sm">${DIFFTXT[B.set.diff]}${B.set.diff==="dyn"?` Current level: ${["Easy","Medium","Hard","Extreme"][Math.round(diffLevel())]}.`:""}</p>
    <label class="vbchk"><input type="checkbox" data-a="scap" ${B.set.expCap?"checked":""}> Expanded salary cap ($200M base)</label>
    <label class="vbchk"><input type="checkbox" data-a="sros" ${B.set.expRoster?"checked":""}> Expanded roster (12 stars)</label>
    <button class="gbtn2" type="button" data-a="newc" style="margin-top:8px">START A NEW CAREER</button></div>`;
}
function faTab(){
  const t = me(), list = B.fa.map(id=>B.pool.find(p=>p.id===id)).filter(Boolean), spot_ = trait("Talent Spotter");
  return `<div class="box"><p class="kk">FREE AGENTS · ${B.phase==="off"?"OFFSEASON":"THIS WEEK"}</p><p class="sm">Real VFG free agents and players without a team. Signing costs CC and his salary has to fit under your cap. The list changes every week.</p>
   <p class="sm">You have ${B.cc} CC, $${room(t)}M cap room, ${t.stars.length}/${maxStars()} stars.</p>
   ${list.map(p=>`<div class="vbrow"><div>${posTag(p)}<b>${esc(nm(p))}</b> ${st(stars(p))}<span class="sm">Age ${p.age} · potential ${spot_?st(p.pot):"?"} · $${p.sal}M × ${p.yrs}y · ${ATTR[p.pos].map(k=>`${ANAME[k]} ${p.a[k]}`).join(", ")}</span></div>
    <div class="vbbtns"><button class="gbtn2" type="button" data-a="sign" data-k="${p.id}">SIGN (${faCost(p)} CC)</button></div></div>`).join("")||`<p class="sm">No free agents right now.</p>`}</div>`;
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
    <button class="gbtn" type="button" data-a="dotrade" ${ev.ok?"":"disabled"} style="width:100%">MAKE THE TRADE</button>`:`<p class="sm">Pick a team.</p>`}</div>`;
}

/* ---------- league ---------- */
let LTAB = "stand";
function leagueTab(){
  const tabs = `<div class="frtabs sm2">${[["stand","STANDINGS"],["sched","SCHEDULE"],["lead","LEADERS"],["po","PLAYOFFS"],["hist","HISTORY"]].map(([k,l])=>`<button type="button" class="${LTAB===k?"on":""}" data-a="ltab" data-k="${k}">${l}</button>`).join("")}</div>`;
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
  <p><b>Snap:</b> tap the field (or SNAP, or Space).</p>
  <p><b>Pass:</b> tap a receiver to throw it to him. The game leads him for you. Or press and drag to put the target exactly where you want, then let go. The dotted arc shows the throw and the receiver you're aiming at gets a ring.</p>
  <p><b>Bullet or lob:</b> the BULLET/LOB button (L, or right-click). Bullets are fast and flat for tight windows. Lobs float over defenders for deep balls.</p>
  <p><b>Plays:</b> the button next to SNAP shows the play. Tap it to call a different one (A). The dotted lines are the routes.</p>
  <p><b>Open or covered:</b> on Easy and Medium the receivers' numbers turn green when they're open and red when they're covered. On a keyboard, press 1-5 to throw to that receiver. A red "!" before the snap means a linebacker is blitzing: throw it fast.</p>
  <p><b>Handoff:</b> HANDOFF right after the snap (H). <b>Scramble:</b> QB RUN (R).</p>
  <p><b>Running:</b> your runner goes forward by himself. Hold your finger above or below him to steer. Swipe up/down to juke, swipe forward to dive, swipe back to slow down. Keyboard: ↑ ↓ juke and steer, → dive, ← slow.</p>
  <p><b>Downs:</b> 4 tries to gain 10 yards. Punt or kick a field goal on 4th down (field goals work on any down in range).</p>
  <p><b>Kicking:</b> tap when the needle is in the green.</p>
  <p><b>Scoring:</b> TD 6, extra point 1, two-point try 2, field goal 3, safety 2.</p>
  <p><b>Clock:</b> 4-minute quarters. It keeps running after tackles in bounds. Use a timeout before the snap to stop the runoff (3 per half).</p>
  <p><b>Pause:</b> ☰ (or P). From there you can also sim the rest of the game. <b>Kneel:</b> run out the clock when you're ahead in the last 2 minutes.</p>
  <p><b>Defense:</b> you don't play it. Your defensive stars and coordinator decide how the other team's drives go.</p>
  <p><b>Fullscreen:</b> ⛶ at the top of the box (or F). On a phone, turn it sideways.</p>
  <p class="kk" style="margin-top:14px">RUNNING THE TEAM</p>
  <p>Stars are your named players (up to ${B?maxStars():10}). Attributes go from 1 to 10 and make up the star rating. Players earn experience every week and level up: you pick which attribute goes up, up to their potential.</p>
  <p>Condition drops when players play and comes back with rest, rehab facilities and light training. Morale moves with wins, losses, training and your decisions. Unhappy players won't extend.</p>
  <p>The draft has 3 rounds. Free agency, coordinators, facilities, extensions, player meetings and cap increases cost coaching credits (CC). Trades close after week ${DEADLINE}. Players age and retire. Hit the owner's goal or your job's in danger.</p></div>`;
}

/* ---------- the game screen ---------- */
function buildGame(){
  const S = $("#vbScr"); if (!S) return;
  S.innerHTML = `<div class="vbgame"><canvas id="vbCv"></canvas><div class="vbhud" id="vbSB"></div><div class="vbmsg" id="vbMsg"></div><div class="vbcard" id="vbCard"></div><div class="vbctl" id="vbCtl"></div></div>`;
  CV = $("#vbCv"); sizeCanvas(); bindCanvas(); startLoop();
  const b = box(), hd = document.querySelector("header"); if (b && !FS) { const top = b.getBoundingClientRect().top + window.scrollY - (hd ? hd.getBoundingClientRect().height : 0) - 34; window.scrollTo(0, Math.max(0, top)); }
}
let HUDK = "";
function hud(){
  const el = $("#vbSB"); if (!el || !G) return;
  const my = me(), op = T(G.opp);
  const dd = G.pat2 ? "2-PT TRY" : G.poss==="me" && !["card","final","pat","kick"].includes(G.state) ? `${["1ST","2ND","3RD","4TH"][G.down-1]||"4TH"} & ${G.los+G.togo>=100?"GOAL":G.togo}  ·  ${spot(G.los).toUpperCase()}` : "";
  const k = [G.sc, G.q, Math.ceil(G.clock), dd, G.to].join("|"); if (k===HUDK) return; HUDK = k;
  el.innerHTML = `<div class="vbs"><span class="vbtm" style="--c:${esc(my.color)}">${esc(my.ab)}</span><span class="vbsc">${G.sc[0]}</span><span class="vbclk">${qn(G.q)} ${fmtC(G.clock)}</span><span class="vbsc">${G.sc[1]}</span><span class="vbtm" style="--c:${esc(op.color)}">${esc(op.ab)}</span></div>${dd?`<div class="vbdd">${esc(dd)}<span>TO ${"■".repeat(G.to)}${"□".repeat(Math.max(0,3-G.to))}</span></div>`:""}`;
}
/* only touch the page when something changed: replacing a button mid-tap eats the tap */
function put(el, h){ if (el.__h===h) return; el.__h = h; el.innerHTML = h; }
function ui(){
  if (!G) return draw();
  if (!$("#vbCv")) { buildGame(); }
  HUDK = ""; hud();
  const C = $("#vbCtl"), K = $("#vbCard"); if (!C) return;
  const P = G.play, b = (a, l, cls, dis) => `<button class="${cls||"gbtn2"}" type="button" data-a="${a}" ${dis?"disabled":""}>${l}</button>`;
  const lob = b("lob", G.lob ? "LOB" : "BULLET", "gbtn2 vblob"+(G.lob?" on":""));
  let h = "", hint = "";
  if (G.state==="pre") {
    const fg = !G.pat2 && fgDist() <= maxFG(), ice = !G.pat2 && G.q>=4 && G.clock<=120 && G.sc[0]>G.sc[1];
    h = b("snap","SNAP","gbtn") + b("aud", `${BOOK[G.pb||0][0]} ⟳`, "gbtn2 vbpb") + lob + (G.pat2 ? "" : (G.to>0 && G.run>0 ? b("to",`TIMEOUT`) : "") + (fg ? b("fg",`FG ${fgDist()}`) : "") + (G.down===4 ? b("punt","PUNT") : "") + (ice ? b("kneel","KNEEL") : ""));
    hint = P && P.blitz && G.D<2 ? "WATCH THE BLITZ!" : G.run>0 && !G.pat2 ? `${G.run}s RUNS OFF AT THE SNAP` : "TAP THE FIELD TO SNAP";
  } else if (G.state==="live" && P) {
    if (!P.car && !P.ball) { h = (P.t<=1.4 ? b("ho","HANDOFF") : "") + b("qbrun","QB RUN") + lob; hint = G.D<2 ? "TAP A RECEIVER · GREEN = OPEN" : "TAP A RECEIVER TO THROW"; }
    else if (P.car) { h = b("ju","▲ JUKE") + b("dive","DIVE") + b("jd","▼ JUKE"); hint = "HOLD ABOVE/BELOW TO STEER"; }
  } else if (G.state==="pat") h = b("xp","KICK EXTRA POINT","gbtn") + b("two","GO FOR 2");
  else if (G.state==="kick" && G.kick && G.kick.res==null) { h = b("kick","KICK!","gbtn"); }
  put(C, (hint ? `<p class="vbhint">${hint}</p>` : "") + (h ? `<div class="row">${h}</div>` : ""));
  if (G.state==="card" && G.card) { const d = G.card.bar; K.className = "vbcard on";
    put(K, `<div class="in"><p class="kk">${esc(G.card.h)}</p>${d?`<div class="vbdrv" style="--a:${clamp(100-d[0],0,100)}%;--b:${clamp(100-d[1],0,100)}%;--c:${esc(T(G.opp).color)}"><i></i><b></b></div>`:""}${G.card.l.map((x,i)=>`<p class="${i===G.card.l.length-1?"big":""}">${esc(x)}</p>`).join("")}<p class="sc">${esc(me().ab)} ${G.sc[0]} - ${G.sc[1]} ${esc(T(G.opp).ab)} · ${qn(G.q)} ${fmtC(G.clock)}</p><button class="gbtn" type="button" data-a="cont">CONTINUE ▶</button></div>`); }
  else if (G.state==="final") { const E = G.end || {rows:[]}, w = G.sc[0]>G.sc[1], t_ = G.sc[0]===G.sc[1];
    K.className = "vbcard on fin"; put(K, `<div class="in"><p class="kk">FINAL${G.q>4?" / OT":""}</p><p class="big">${w?(G.final?"🏆 VFG BOWL CHAMPS!":"VICTORY!"):t_?"TIE":"DEFEAT"}</p><p class="sc">${esc(E.ab)} ${G.sc[0]} - ${G.sc[1]} ${esc(E.op)}${E.cc?` · +${E.cc} CC`:""}</p><button class="gbtn" type="button" data-a="done">CONTINUE ▶</button><div class="frbox">${E.rows.map(([p,n,l])=>`<p><i>${p}</i><b>${esc(n)}</b><span>${esc(l)}</span></p>`).join("")}</div></div>`); }
  else { K.className = "vbcard"; put(K, ""); }
}

/* ---------- clicks ---------- */
let el_ok = false;
function act(a, k, y, el){
  MSG = "";
  const say = m => { MSG = m || ""; };
  if (a==="fs") { toggleFS(); return; }
  if (a==="snd") { setMute(!MUTE); return; }
  if (a==="menu") { if (DLG) return; if (G && G.state!=="final") { pauseMenu(); return; } G = null; CV = null; SCREEN = "title"; draw.reset = true; return draw(); }
  if (G && PAUSE) return;
  if (G && ["snap","lob","to","fg","punt","ho","qbrun","ju","jd","slow","dive","xp","two","kick","cont","done","aud","kneel"].includes(a)) {
    if (a==="snap") snap(); else if (a==="aud") audible(); else if (a==="kneel") kneel(); else if (a==="lob") { G.lob = !G.lob; ui(); } else if (a==="to") timeout(); else if (a==="fg") startKick("fg"); else if (a==="punt") punt();
    else if (a==="ho") handoff(); else if (a==="qbrun") scramble(); else if (a==="ju") juke(1); else if (a==="jd") juke(-1); else if (a==="slow") slow(); else if (a==="dive") dive();
    else if (a==="xp") patChoice(false); else if (a==="two") patChoice(true); else if (a==="kick") kickNow();
    else if (a==="cont") { G.card = null; advance(); }
    else if (a==="done") { G = null; CV = null; TAB = "play"; SCREEN = "hub"; draw.reset = true; draw(); }
    return;
  }
  if (a==="go") { SCREEN = "hub"; TAB = "play"; draw.reset = true; return draw(); }
  if (a==="newc") { SCREEN = "new"; draw.reset = true; return draw(); }
  if (a==="back") { SCREEN = B ? "hub" : "title"; draw.reset = true; return draw(); }
  if (a==="howto") { if (B) { SCREEN = "hub"; TAB = "help"; } else { SCREEN = "help"; } draw.reset = true; return draw(); }
  if (a==="nab") { NEW.ab = k; return draw(); }
  if (a==="ndiff") { NEW.diff = k; return draw(); }
  if (a==="start" && B && !el_ok) { dlg({h:"START OVER?", p:"This deletes your current career.", b:[["START THE NEW CAREER",()=>{ el_ok = true; act("start"); el_ok = false; },"gbtn"],["KEEP MY CAREER",null]]}); return; }
  if (a==="start") { const teams = (VFG.teams||[]).filter(t=>(t.players||[]).length); clearG(); G = null; newCareer(NEW.ab || teamAb(teams[0]), {diff:NEW.diff, expCap:NEW.expCap, expRoster:NEW.expRoster}); TAB = "play"; SCREEN = "hub"; draw.reset = true; return draw(); }
  if (!B) return;
  if (a==="tab") { TAB = k; SEL = null; draw.reset = true; }
  else if (a==="ltab") LTAB = k;
  else if (a==="play") { const g = myGame(); if (g && !rosterIssues().length) { SCREEN = "game"; startGame(g); return; } }
  else if (a==="resume") { if (resumeG()) { SCREEN = "game"; draw(); return; } }
  else if (a==="simwk") finishWeek();
  else if (a==="autofix") { MSG = autoFix(); SEL = null; }
  else if (a==="simgame") { dlg({h:"SIM THIS GAME?", p:"The computer plays it for you, using your team's ratings.", b:[["YES, SIM IT",()=>{ MSG = simWeekGame()||""; draw.reset = true; draw(); },"gbtn"],["GO BACK",null]]}); return; }
  else if (a==="sel") { SEL = SEL===k ? null : k; }
  else if (a==="train") { B.set.train = k; save(); }
  else if (a==="event") say(teamEvent());
  else if (a==="lvl") levelUp(k, y);
  else if (a==="meet") say(meeting(k));
  else if (a==="rest") { const p = me().stars.find(x=>x.id===k); if (p) { p.rest = !p.rest; save(); } }
  else if (a==="ext") say(extend(k, +y));
  else if (a==="rel") { const p = me().stars.find(x=>x.id===k); if (p) dlg({h:"RELEASE "+nm(p).toUpperCase()+"?", p:"He goes to free agency.", b:[["RELEASE HIM",()=>{ release(k); SEL = null; draw(); },"gbtn"],["KEEP HIM",null]]}); return; }
  else if (a==="rename") { const p = me().stars.find(x=>x.id===k); if (p) dlg({h:"NEW NAME", p:"Leave it empty to use his real name.", input:p.nick||"", b:[["SAVE",v=>{ p.nick = String(v||"").trim().slice(0,24); save(); draw(); },"gbtn"],["CANCEL",null]]}); return; }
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
  if (MSG) draw.reset = true;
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
if (!document.querySelector('link[data-vb-font]')) { const l = document.createElement("link"); l.rel = "stylesheet"; l.dataset.vbFont = "1";
  l.href = "https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap"; document.head.appendChild(l); }
{ const s = document.createElement("style"); s.textContent = `
#nav a[href="#bowl"]{white-space:nowrap}
html.vbx-lock,html.vbx-lock body{overflow:hidden!important}
.vbx{position:relative;--ink:#f2f2ee;--bg:#0e1118;--card:#161b26;--line:#2a3142;--mute:#9aa3b5;--y:#ffd84d;--px:'Press Start 2P',ui-monospace,Menlo,monospace;--vt:'VT323',ui-monospace,Menlo,monospace;
 max-width:1000px;margin:0 auto;background:#0b0d12;border:4px solid #000;border-radius:16px;box-shadow:0 0 0 3px #2a2f3d,0 22px 50px rgba(0,0,0,.45);overflow:hidden;color:var(--ink);font-family:var(--vt);display:flex;flex-direction:column;-webkit-tap-highlight-color:transparent}
.vbx-bar{display:flex;align-items:center;gap:8px;padding:8px 10px;background:linear-gradient(#1f2535,#131722);border-bottom:3px solid #000}
.vbx-logo{font:12px var(--px);color:#fff;letter-spacing:1px;white-space:nowrap}.vbx-logo b{color:var(--y)}
.vbx-sub{flex:1;font:8px var(--px);color:var(--mute);text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vbx-ic{flex:none;width:36px;height:32px;background:#262d3e;border:2px solid #000;color:#fff;font-size:16px;line-height:1;border-radius:6px;box-shadow:inset 0 -3px 0 #0008;cursor:pointer}
.vbx-scr{position:relative;aspect-ratio:16/9;background:#0e1118;overflow:hidden}
@media(max-width:700px){.vbx-scr{aspect-ratio:auto;height:min(136vw,74vh);height:min(136vw,74svh)}}
.vbx.fs{position:fixed;inset:0;z-index:2147483000;max-width:none;width:100vw;height:100vh;height:100dvh;border:0;border-radius:0;box-shadow:none}
.vbx.fs .vbx-scr{aspect-ratio:auto;height:auto;flex:1}
.vbx.fs.rot{inset:auto;top:0;left:100vw;width:100vh;width:100dvh;height:100vw;transform:rotate(90deg);transform-origin:top left}
.vbm{position:absolute;inset:0;overflow:auto;padding:12px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;background:#0e1118 repeating-linear-gradient(0deg,#ffffff05 0 2px,transparent 2px 4px)}
.vbm.ttl{padding:0}
.vbx p{margin:6px 0;font:20px/1.15 var(--vt)}
.vbx .sm{font:18px/1.15 var(--vt);color:var(--mute)}
.vbx .kk{font:9px/1.5 var(--px);color:var(--y);letter-spacing:1px;margin:0 0 8px}
.vbx h3{font:13px/1.5 var(--px);margin:6px 0 8px;color:#fff}
.vbx .box{background:var(--card);border:3px solid #000;border-radius:8px;box-shadow:inset 0 0 0 2px var(--line);padding:12px 14px;color:var(--ink)}
.vbx .gbtn,.vbx .gbtn2{font:10px/1.2 var(--px);border:3px solid #000;border-radius:6px;cursor:pointer;text-transform:uppercase;letter-spacing:.5px}
.vbx button{touch-action:manipulation}.vbgame,.vbx button{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.vbx .gbtn{flex:none;background:var(--y);color:#111;box-shadow:inset 0 -4px 0 #b48a00;min-height:46px;padding:0 16px}
.vbx .gbtn2{background:#262d3e;color:#fff;box-shadow:inset 0 -3px 0 #0009;min-height:38px;padding:0 10px}
.vbx .gbtn:active,.vbx .gbtn2:active{transform:translateY(2px);box-shadow:none}
.vbx .gbtn:disabled,.vbx .gbtn2:disabled{opacity:.35;cursor:not-allowed}
.vbx .frtabs{display:flex;gap:6px;overflow-x:auto;margin-bottom:12px;padding-bottom:4px}
.vbx .frtabs button{flex:none;min-height:34px;padding:0 10px;border:3px solid #000;border-radius:6px;background:#262d3e;color:#cfd3dc;font:8px var(--px);cursor:pointer}
.vbx .frtabs button.on{background:var(--y);color:#111}
.vbb{display:inline-grid;place-items:center;min-width:34px;height:24px;padding:0 4px;border:2px solid #000;border-radius:4px;font:8px var(--px);color:#fff;text-shadow:1px 1px 0 #000;margin-inline-end:8px;vertical-align:middle;flex:none}
.vbb.big{min-width:52px;height:40px;font-size:11px;margin:0}
.vbst{color:#f2c14e;letter-spacing:1px;white-space:nowrap;font-size:18px}.vbst i{font-style:normal;color:#39404f}
.vbhd{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}.vbhd>div{flex:1;min-width:140px;display:grid;gap:4px}.vbhd>div>b{font:12px/1.4 var(--px);color:#fff}
.vbcc{flex:1 1 100%!important;display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.vbcc>span{display:grid;gap:5px;padding:7px 8px;border:3px solid #000;border-radius:6px;background:#1c2230}.vbcc i{font:7px var(--px);color:var(--mute);font-style:normal}.vbcc b{font:11px var(--px);color:#fff}
.vbmt{display:block;width:100%;max-width:240px;height:10px;border:2px solid #000;background:#0b0d12;overflow:hidden}.vbmt>span{display:block;height:100%;background:repeating-linear-gradient(90deg,#3fbf6f 0 6px,#2e9e5b 6px 8px)}.vbmt.bad>span{background:repeating-linear-gradient(90deg,#e24b55 0 6px,#b8323b 6px 8px)}
.vbpp{display:inline-flex;gap:2px;vertical-align:middle}.vbpp>span{width:9px;height:12px;background:#2a3142;border:1px solid #000}.vbpp>span.on{background:var(--y)}
.vbmsgline{margin:0 0 12px;padding:8px 12px;border:3px solid #000;border-radius:6px;background:#3a1d23;color:#ffd0d4}
.vbwarn{margin:8px 0;padding:6px 10px;border:2px solid #000;border-radius:6px;background:#3a1d23;color:#ff9aa2!important}.vbok{margin:8px 0;padding:6px 10px;border:2px solid #000;border-radius:6px;background:#173323;color:#7ee2a2!important}
.vbrow{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:8px 0;border-bottom:2px solid var(--line)}.vbrow>div:first-child{display:grid;gap:2px;min-width:0;flex:1 1 220px;font-size:20px}
.vbbtns{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.vbpos{display:inline-grid;place-items:center;min-width:30px;height:20px;padding:0 3px;border:2px solid #000;border-radius:4px;background:#f2f2ee;color:#111;font:7px var(--px);font-style:normal;margin-inline-end:6px;vertical-align:middle}
.vbattr{display:grid;grid-template-columns:120px auto 52px auto;gap:10px;align-items:center;padding:4px 0;font-size:19px}.vbattr>span:first-child{color:var(--mute)}.vbattr .vbmt{max-width:none}.vbattr .gbtn2{min-height:30px;padding:0 10px}
.vbros{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr));gap:8px;margin-top:10px}
.vbpl{display:grid;gap:3px;justify-items:start;text-align:left;padding:8px 10px;border:3px solid #000;border-radius:6px;background:#1c2230;color:var(--ink);font:19px var(--vt);cursor:pointer;box-shadow:inset 0 -3px 0 #0006}.vbpl.sel{background:#2b3346;outline:2px solid var(--y)}
.vbpl small,.vbattr small{color:var(--mute)} .vbx .up{color:#7ee2a2!important} .vbx .dn{color:#ff8a93!important}
.vbtop{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.vbseg{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.vbseg button{min-height:34px;padding:0 10px;border:3px solid #000;border-radius:6px;background:#262d3e;color:#fff;font:8px var(--px);cursor:pointer}.vbseg button.on{background:var(--y);color:#111}
.vbchk{display:flex;gap:8px;align-items:center;padding:5px 0;font:19px var(--vt);cursor:pointer}.vbchk input{width:18px;height:18px;flex:none;accent-color:#ffd84d}
.vbpick{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,190px),1fr));gap:8px;margin-top:10px}.vbpick.sm3{grid-template-columns:repeat(auto-fill,minmax(130px,1fr))}
.vbpick button{display:flex;align-items:center;gap:4px;flex-wrap:wrap;text-align:left;padding:8px 10px;border:3px solid #000;border-radius:6px;background:#1c2230;color:#fff;font:19px var(--vt);cursor:pointer;box-shadow:inset 0 -3px 0 #0006}.vbpick button.on{background:#2b3346;outline:2px solid var(--y)}.vbpick button .sm{flex-basis:100%}
.vbtr{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:12px}
.vbtb{width:100%;border-collapse:collapse;font:19px var(--vt)}.vbtb th{text-align:left;font:7px var(--px);color:var(--mute);padding:6px 4px}.vbtb td{padding:6px 4px;border-top:2px solid var(--line)}.vbtb tr.me td{color:var(--y)}.vbtb tr.cut td{border-bottom:3px solid var(--y)}
.vbnext.gold{box-shadow:inset 0 0 0 2px #d4af37}
.vbx .frvs{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center;text-align:center;margin:8px 0 14px}.vbx .frvs>div{display:grid;justify-items:center;gap:6px}.vbx .frvs b{font:10px/1.4 var(--px)}.vbx .frvs i{font:12px var(--px);color:var(--y);font-style:normal}
.vbx .frld,.vbx .frg{display:flex;align-items:center;gap:6px;margin:0;padding:5px 0;border-bottom:2px solid var(--line);font:19px var(--vt);color:var(--mute)}.vbx .frld b,.vbx .frg span.w{color:#fff}.vbx .frld em{font-style:normal;color:var(--y)} .vbx .frld>span{min-width:22px}
.vbx .frg span{flex:1}.vbx .frg span:last-of-type{text-align:right}.vbx .frg i{font-style:normal}.vbx .frg.my,.vbx .frld.my{color:#fff;background:#ffd84d14}
.vbx .frbox summary{cursor:pointer;font:9px/1.6 var(--px);color:#fff}.vbx .frbox h4{margin:12px 0 4px;font:8px var(--px);color:var(--y)}
.vbx .frbox p{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:8px;margin:0;padding:4px 0;border-bottom:2px solid var(--line);font-size:18px}.vbx .frbox i{font-style:normal;color:var(--mute)}.vbx .frbox span{color:var(--mute)}
.vbx .frlog{max-height:260px;overflow:auto}.vbx .frlog p{display:block;font-size:18px;color:var(--mute)}.vbx .frlog p.sc{color:#fff}.vbx .frlog b{color:var(--y);font-weight:400;margin-right:6px}
.vbx .fraw{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.vbx .fraw span{border:2px solid #000;background:#1c2230;border-radius:6px;padding:4px 10px;font-size:19px}.vbx .fraw i{font-style:normal;color:var(--y);margin-right:6px}
.vbx .frwk{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));gap:10px}
.vbhelp p{font-size:20px}
.vbload,.vbtitle{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;padding:16px;background:radial-gradient(ellipse at 50% 35%,#1d2a40,#0b0d12 70%)}
.vbx-big{font:30px/1.2 var(--px);color:#fff;text-shadow:4px 4px 0 #c8202f,8px 8px 0 #000;letter-spacing:2px}.vbx-big b{color:var(--y);font-weight:400}
.vbbar{width:min(320px,80%);height:18px;border:3px solid #000;box-shadow:0 0 0 2px var(--line);background:#111}.vbbar span{display:block;height:100%;width:0;background:repeating-linear-gradient(90deg,#ffd84d 0 8px,#e3b400 8px 16px);transition:width .1s}
.vbx .dim{font:8px/1.7 var(--px);color:var(--mute);margin:0}
.vbtitle .gbtn,.vbtitle .gbtn2{width:min(320px,82%)}
.vbfield{position:relative;width:min(340px,86%);height:38px;border:3px solid #000;background:repeating-linear-gradient(90deg,#2f8a3c 0 34px,#2a7f37 34px 68px);overflow:hidden;margin:4px 0}
.vbfield span{position:absolute;top:0;bottom:0;width:2px;background:#ffffffb0}.vbfield span:nth-child(1){left:10%}.vbfield span:nth-child(2){left:30%}.vbfield span:nth-child(3){left:50%}.vbfield span:nth-child(4){left:70%}.vbfield span:nth-child(5){left:90%}
.vbfield i{position:absolute;top:6px;left:-30px;font-style:normal;font-size:20px;animation:vbfly 2.8s linear infinite}
@keyframes vbfly{0%{left:-30px;transform:translateY(8px) rotate(-20deg)}50%{transform:translateY(-6px) rotate(10deg)}100%{left:105%;transform:translateY(8px) rotate(30deg)}}
.vbgame{position:absolute;inset:0;background:#14161d}
.vbgame canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;image-rendering:pixelated;cursor:crosshair}
.vbhud{position:absolute;top:6px;left:50%;transform:translateX(-50%);pointer-events:none;display:grid;justify-items:center;gap:4px;max-width:98%}
.vbhud .vbs{display:flex;align-items:center;gap:6px;background:#000d;border:2px solid #000;box-shadow:0 0 0 2px #2a3142;border-radius:6px;padding:4px 6px;font:12px var(--px);color:#fff;white-space:nowrap}
.vbhud .vbtm{background:var(--c);padding:4px 5px;border:2px solid #000;border-radius:3px;font-size:9px;text-shadow:1px 1px 0 #000}
.vbhud .vbsc{font:14px var(--px);min-width:26px;text-align:center;color:#fff}.vbhud .vbclk{color:var(--y);padding:0 6px;font-size:9px}
.vbhud .vbdd{display:flex;gap:10px;background:#000c;border:2px solid #000;padding:4px 8px;border-radius:4px;font:8px var(--px);color:#fff;white-space:nowrap}.vbhud .vbdd span{color:var(--mute)}
.vbctl{position:absolute;left:0;right:0;bottom:6px;display:flex;flex-direction:column;align-items:center;gap:5px;pointer-events:none}
.vbctl .row{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;pointer-events:auto;padding:0 6px}
.vbctl .gbtn,.vbctl .gbtn2{min-height:42px;font-size:9px;padding:0 11px}@media(max-width:560px){.vbctl .gbtn,.vbctl .gbtn2{font-size:8px;padding:0 9px}.vbmsg.big{font-size:16px}}
.vbctl .vblob{color:#ff8a8a}.vbctl .vblob.on{color:var(--y)}
.vbx .vbhint{font:7px/1.5 var(--px);color:#fff;background:#000a;padding:3px 7px;border-radius:3px;margin:0;text-align:center}
.vbmsg{position:absolute;left:50%;top:36%;transform:translate(-50%,-50%) scale(.8);font:11px var(--px);color:#fff;background:#000d;padding:8px 12px;border:2px solid #000;border-radius:6px;opacity:0;transition:opacity .15s,transform .15s;pointer-events:none;white-space:nowrap;max-width:94%;overflow:hidden;text-overflow:ellipsis}
.vbmsg.on{opacity:1;transform:translate(-50%,-50%) scale(1)}.vbmsg.big{font-size:22px;color:var(--y);text-shadow:3px 3px 0 #c8202f,5px 5px 0 #000;background:transparent;border:0}
.vbcard{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:#000b;padding:12px}
.vbcard.on{display:flex}.vbcard .in{width:min(480px,100%);max-height:100%;overflow:auto;background:var(--card);border:3px solid #000;box-shadow:0 0 0 3px var(--line);border-radius:8px;padding:14px}
.vbcard p{font:20px/1.15 var(--vt);margin:5px 0}.vbcard p.big{font:11px/1.6 var(--px);color:#fff}.vbcard.fin p.big{font-size:16px;color:var(--y);text-shadow:3px 3px 0 #000}.vbcard p.sc{color:var(--mute)}
.vbcard .gbtn{width:100%;margin-top:10px}
.vbdrv{position:relative;height:16px;margin:4px 0 10px;border:3px solid #000;background:repeating-linear-gradient(90deg,#2f8a3c 0 10%,#2a7f37 10% 20%)}.vbdrv i{position:absolute;top:3px;bottom:3px;left:min(var(--a),var(--b));width:max(3px,calc(var(--a) - var(--b)));background:var(--c);outline:1px solid #fff}.vbdrv b{position:absolute;top:-3px;left:calc(var(--b) - 5px);width:10px;height:16px;border-radius:50%;background:#7a3e17;border:1px solid #fff}
.vbdlg{position:absolute;inset:0;z-index:30;display:grid;place-items:center;background:#000c;padding:12px}.vbdlg .in{display:grid;gap:8px;width:min(380px,100%);max-height:100%;overflow:auto;background:var(--card);border:3px solid #000;box-shadow:0 0 0 3px var(--line);border-radius:8px;padding:16px}.vbdlg p{margin:0}.vbdlg input{font:20px var(--vt);padding:10px;border:3px solid #000;border-radius:6px;background:#0b0d12;color:#fff}
.vbctl .vbpb{color:#7dd3fc}
.vbcard .frbox p{grid-template-columns:34px minmax(0,1fr);font-size:17px}.vbcard .frbox span{grid-column:2}
@media(max-width:560px){.vbtr{grid-template-columns:1fr}.vbcc{grid-template-columns:1fr 1fr}.vbattr{grid-template-columns:100px 1fr 40px}.vbattr .gbtn2{grid-column:1/-1}.vbx-big{font-size:22px}.vbx-logo{font-size:10px}}
`; document.head.appendChild(s); }

function boot(){
  const el = root(); if (!el) return;
  load(); shell();
  el.addEventListener("pointerdown", ev=>{ audioOn(); if (ev.button) return; const b = ev.target.closest(".vbctl [data-a]"); if (!b || b.disabled) return; ev.preventDefault(); act(b.dataset.a); });   /* on the field, buttons fire on press */
  el.addEventListener("click", ev=>{ const b = ev.target.closest("[data-a]"); if (!b || b.tagName==="INPUT" || b.disabled) return; if (ev.detail>0 && b.closest(".vbctl")) return; if (!b.closest(".vbctl")) sfx("tick"); act(b.dataset.a, b.dataset.k, b.dataset.y, b); });
  el.addEventListener("change", onChange);
  window.addEventListener("resize", ()=>{ orient(); if (G && CV) sizeCanvas(); });
  window.addEventListener("hashchange", ()=>{ if (pageOn()) { draw(); if (G && CV) { sizeCanvas(); startLoop(); } } else { if (G && G.state==="live" && !DLG) pauseMenu(); if (FS) toggleFS(false); } });
  document.addEventListener("fullscreenchange", ()=>{ if (!document.fullscreenElement && FS) { FS = false; const b = box(); if (b) b.classList.remove("fs","rot"); document.documentElement.classList.remove("vbx-lock"); setTimeout(sizeCanvas, 80); } });
  loading();
}
boot();
/* for testing in a browser console */
window.__vfgBowl = {setupPlay, get B(){ return B; }, get G(){ return G; }, step, throwBall, handoff, scramble, snap, juke, dive, finishWeek, simGame, applyGame, act, kickNow, advance, unit, autoFix, simRest, get PAUSE(){ return PAUSE; }, IN, VW, lineup, myGame, assist, toggleFS, get SCREEN(){ return SCREEN; }};
})();
