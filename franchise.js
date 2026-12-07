/* VFG franchise mode. Loaded by index.html after the main script; uses the helpers it shares in window.VFGX. */
(function(){
const {$, esc, key, VFG, ALLTIME, ptsOf, defPos, ovrOf, gEff, gTeamRatings, gPlayGame, gP, gPts, gLine, G_SHOW, CPU_NAMES, NFLC, badgeStyle, isQB} = window.VFGX || {};
if (!window.VFGX) return;
{ const s = document.createElement("style"); s.textContent = "/* franchise mode */\n#p-franchise .frb{display:inline-grid;place-items:center;width:34px;height:28px;border-radius:6px;font:800 13px \"Barlow Condensed\";background:var(--ink);color:var(--bg);margin-inline-end:8px;vertical-align:middle;flex:none}\n#p-franchise .frb.big{width:52px;height:46px;font-size:19px;border-radius:10px;margin:0}\n.frgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr));gap:12px}\n.frpk{position:relative;display:grid;gap:6px;justify-items:start;text-align:left;padding:16px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:600 14px Barlow;cursor:pointer;transition:transform .15s,border-color .15s}\n.frpk:hover{transform:translateY(-2px);border-color:var(--ink)}\n.frpk b{font:800 20px \"Barlow Condensed\";letter-spacing:.02em}\n.frpk em{position:absolute;top:14px;right:16px;font:800 30px \"Barlow Condensed\";font-style:normal}\n.frtop{font-size:12px;color:var(--mute)} .frtop i{font-style:normal;font-weight:800;color:var(--ink)}\n.frhd{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:14px}\n.frhd>div{flex:1;min-width:160px;display:grid} .frhd b{font:800 26px/1.05 \"Barlow Condensed\"}\n.frtabs{display:flex;gap:6px;overflow-x:auto;margin-bottom:16px;padding-bottom:2px}\n.frtabs button{flex:none;min-height:38px;padding:0 14px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:700 14px Barlow;cursor:pointer}\n.frtabs button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}\n.frtabs.sm2 button{min-height:32px;padding:0 11px;font-size:13px}\n.frvs{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center;text-align:center;margin:8px 0 16px}\n.frvs>div{display:grid;justify-items:center;gap:4px} .frvs b{font:800 18px/1.1 \"Barlow Condensed\"} .frvs i{font:800 18px \"Barlow Condensed\";color:var(--mute);font-style:normal}\n.frbtns{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 8px} .frbtns .gbtn{flex:1;min-width:180px} .frbtns .gbtn:disabled{opacity:.4;cursor:default}\n.frsb{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;margin:6px 0 10px}\n.frsb>div{display:flex;align-items:center;gap:10px;opacity:.6} .frsb>div:last-child{justify-content:flex-end} .frsb>div.w{opacity:1}\n.frsb b{font:800 40px/1 \"Barlow Condensed\"} .frsb i{font:800 12px Barlow;letter-spacing:.12em;color:var(--mute);font-style:normal}\n.frlog{max-height:260px;overflow:auto;border-top:1px solid var(--line)}\n.frlog p{margin:0;padding:7px 0;border-bottom:1px solid var(--line);font-size:14px;color:var(--mute)} .frlog p.sc{color:var(--ink);font-weight:600}\n.frlog b{display:inline-block;min-width:52px;font-variant-numeric:tabular-nums;color:var(--ink)}\n.frbox{margin-top:10px} .frbox summary{cursor:pointer;font:700 14px Barlow}\n.frbox h4{margin:12px 0 4px;font:800 15px \"Barlow Condensed\";letter-spacing:.06em;text-transform:uppercase}\n.frbox p{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:8px;margin:0;padding:5px 0;border-bottom:1px solid var(--line);font-size:13px}\n.frbox i{font-style:normal;font-weight:800;color:var(--mute)} .frbox span{color:var(--mute);text-align:right}\n.frros{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px}\n.frpl{width:100%;display:grid;grid-template-columns:44px minmax(0,1fr) auto;grid-template-rows:auto auto;column-gap:10px;align-items:center;text-align:left;padding:9px 12px;margin-bottom:6px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:600 14px Barlow;cursor:pointer}\n.frpl i{grid-row:span 2;font-style:normal;font:800 13px \"Barlow Condensed\";color:var(--mute)}\n.frpl b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .frpl b small{color:var(--mute);font-weight:700}\n.frpl em{grid-row:1/span 2;grid-column:3;font:800 24px \"Barlow Condensed\";font-style:normal}\n.frpl .sm{grid-column:2} .frpl.sel{border-color:var(--ink);box-shadow:0 0 0 2px var(--ink) inset}\n.frpl .up{color:#2e9e5b;font-weight:800} .frpl .dn{color:#d2414b;font-weight:800}\n.frwk{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:12px}\n.frg{display:flex;align-items:center;gap:6px;margin:0;padding:6px 0;border-bottom:1px solid var(--line);font:700 14px Barlow;color:var(--mute)}\n.frg .frb{margin:0;width:30px;height:24px;font-size:12px} .frg span{flex:1} .frg span:last-of-type{text-align:right} .frg span.w{color:var(--ink)} .frg i{font-style:normal}\n.frg.my{color:var(--ink);background:linear-gradient(90deg,transparent,var(--line),transparent)}\n.frld{display:flex;align-items:center;gap:8px;margin:0;padding:6px 0;border-bottom:1px solid var(--line);font-size:14px}\n.frld>span{min-width:22px;color:var(--mute);font-weight:800} .frld b{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .frld em{font-style:normal;font-weight:800}\n.frld.my b{text-decoration:underline}\n#p-franchise tr.frme td{font-weight:800} #p-franchise tr.cut td{border-bottom:2px solid var(--ink)}\n.frbr{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:14px}\n.frbr small{display:block;font:800 11px Barlow;letter-spacing:.12em;color:var(--mute);margin-bottom:6px}\n.frbm{border:1px solid var(--line);border-radius:10px;padding:4px 10px;margin-bottom:8px}\n.frbm p{display:flex;align-items:center;gap:6px;margin:0;padding:4px 0;color:var(--mute);font-weight:700} .frbm p span{flex:1} .frbm p.w{color:var(--ink)}\n.frbm .frb{width:30px;height:24px;font-size:12px;margin:0}\n.frchamp{display:flex;align-items:center;gap:14px;margin:6px 0 12px} .frchamp small{font:800 11px Barlow;letter-spacing:.12em;color:var(--mute)} .frchamp b{display:block;font:800 30px/1 \"Barlow Condensed\"}\n.fraw{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}\n.fraw span{border:1px solid var(--line);border-radius:999px;padding:6px 12px;font-weight:700;font-size:14px} .fraw i{font-style:normal;color:var(--mute);margin-right:6px;font-weight:800} .fraw small{color:var(--mute)}\n"; document.head.appendChild(s); }
/* ===================== FRANCHISE MODE =====================
   Pick one of 8 real VFG franchises (the 8 biggest rosters), set your depth chart, make trades,
   play a 7-week season against the other 7, then a 4-team playoff and the VFG Bowl. Saved in this browser. */
const FR_KEY = "vfgFranchise", FR_SLOTS = [["QB","QB"],["WR","WR1"],["WR","WR2"],["TE","TE"],["OL","OL"],["DB","DB"],["DB","DB2"],["DE","DE"]];
let FR = null, FR_TAB = "play", FR_SEL = null, FR_TR = {mine:null, theirs:null, team:null, msg:""}, FR_LIVE = null;
function frSave(){ try { localStorage.setItem(FR_KEY, JSON.stringify(FR)); } catch(e) {} }
function frLoad(){ try { const s = JSON.parse(localStorage.getItem(FR_KEY)||"null"); if (s && s.v===1) FR = s; } catch(e) {}
  /* saved franchises pick up rating changes from the site (plus each player's offseason gains or losses) */
  if (FR) FR.teams.forEach(t=>{ t.players.forEach(p=>{ if (/^FA /.test(p.n)) return; const b = frRate(p.n); p.r = Math.max(55, Math.min(99, b.r + (p.prog||0))); p.all = b.all; }); if (t.abbr!==FR.my) frAuto(t); }); }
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
function frEff(p, sp){ return (p.all||[]).includes("ATH") ? Math.round(p.r*.95) : gEff(p, sp); }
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
    for (const [sp,id] of FR_SLOTS) if (open.has(id)) for (const p of t.players) if (left.has(p.id)) { const e = frEff(p,sp) + (sp==="QB"?.5:0); if (!best || e>best.e) best = {e,id,p}; }
    d[best.id] = best.p.id; open.delete(best.id); left.delete(best.p.id); }
  t.depth = d;
}
function frRoster(t){ const o = {}; for (const [sp,id] of FR_SLOTS) { const p = t.players.find(x=>x.id===t.depth[id]); if (p) o[id] = {n:p.n, eff:frEff(p,sp), all:p.all, pid:p.id}; } return o; }
function frSide(t){ const roster = frRoster(t); return {roster, ...gTeamRatings(roster)}; }
/* team rating = the average OVR of everyone on the real roster */
function frOvr(t){ const l = t.players || []; return l.length ? Math.round(l.reduce((s,p)=>s+(+p.r||0),0)/l.length) : 0; }
function frRR(n){ const ids = [...Array(n).keys()], wk = [];
  for (let r=0; r<n-1; r++) { const g = []; for (let i=0;i<n/2;i++) { const a = ids[i], b = ids[n-1-i]; g.push((r+i)%2 ? [a,b] : [b,a]); } wk.push(g); ids.splice(1,0,ids.pop()); }
  return wk; }
function frNew(abbr){
  const src = frTeamsSrc(abbr); let uid = 0;
  const teams = src.map(t=>{ const ab = t.abbr || t.name.split(" ").pop().slice(0,3).toUpperCase();
    const players = t.players.map(p=>({id:"p"+(uid++), n:p.name, ...frRate(p.name, p.user), role:p.role||""}));
    while (players.length < 8) { const n = "FA " + (CPU_NAMES[uid%CPU_NAMES.length]); players.push({id:"p"+(uid++), n, r:60, all:["ATH"], role:""}); }
    const T = {abbr:ab, name:t.name, color:t.color||NFLC[ab]||"#555", players}; frAuto(T); return T; });
  FR = {v:1, season:1, my:abbr, teams, hist:[], trades:0}; frSeason(); frSave();
}
function frSeason(){
  FR.teams.forEach(t=>{ t.w=0; t.l=0; t.pf=0; t.pa=0; });
  FR.sched = frRR(FR.teams.length).map(g=>g.map(([h,a])=>({h,a,r:null})));
  FR.week = 0; FR.phase = "reg"; FR.po = null; FR.stats = {}; FR.last = null; FR.awards = null; FR.trades = 0;
}
const frT = i => FR.teams[i], frMyI = () => FR.teams.findIndex(t=>t.abbr===FR.my);
function frPlay(hi, ai, po){
  const H = frT(hi), A = frT(ai), sh = frSide(H), sa = frSide(A), res = gPlayGame(sh, sa);
  [[H,sh,0],[A,sa,1]].forEach(([T,S,i])=>{ for (const id in S.roster) { const s = res.stats[i][id]; if (!s) continue; const pid = S.roster[id].pid;
    const o = FR.stats[pid] = FR.stats[pid] || {gp:0, pos:gP(id), team:T.abbr}; o.gp++; o.team = T.abbr; o.pos = gP(id); for (const k in s) o[k] = (o[k]||0) + s[k]; } });
  if (!po) { H.pf+=res.a; H.pa+=res.b; A.pf+=res.b; A.pa+=res.a; if (res.a>res.b) { H.w++; A.l++; } else { A.w++; H.l++; } }
  return {h:hi, a:ai, hs:res.a, as:res.b, res, hr:sh.roster, ar:sa.roster};
}
function frKeep(g, mine){ const o = {h:g.h, a:g.a, hs:g.hs, as:g.as}; if (mine) { o.log = g.res.drives.map(d=>[d.side,d.a,d.b,d.txt,d.pts]); o.box = [0,1].map(i=>{ const R = i?g.ar:g.hr; return G_SHOW.filter(id=>R[id]).map(id=>[id, R[id].n, gLine(id, g.res.stats[i][id])]); }); } return o; }
function frWeek(){
  if (FR.phase!=="reg") return null; const me = frMyI(); let mine = null;
  FR.sched[FR.week].forEach(m=>{ const g = frPlay(m.h, m.a); const my = m.h===me || m.a===me; m.r = frKeep(g, my); if (my) mine = m.r; });
  FR.week++; if (FR.week>=FR.sched.length) frStartPO();
  if (mine) FR.last = {...mine, label:`Week ${FR.week}`}; return mine;
}
function frSeeds(){ return FR.teams.map((t,i)=>i).sort((x,y)=>{ const a = frT(x), b = frT(y); return (b.w-a.w) || ((b.pf-b.pa)-(a.pf-a.pa)) || (b.pf-a.pf); }); }
function frStartPO(){ const s = frSeeds(); FR.phase = "po"; FR.po = {seeds:s.slice(0,4), semis:[{h:s[0],a:s[3],r:null},{h:s[1],a:s[2],r:null}], final:null}; }
function frPORound(){
  const P = FR.po, me = frMyI(); let mine = null;
  const run = (m, lbl) => { const g = frPlay(m.h, m.a, true); const my = m.h===me||m.a===me; m.r = frKeep(g, my); if (my) { mine = m.r; FR.last = {...m.r, label:lbl}; } };
  if (!P.final) { P.semis.forEach(m=>run(m,"Semifinal")); const w = m => m.r.hs>m.r.as ? m.h : m.a; P.final = {h:w(P.semis[0]), a:w(P.semis[1]), r:null}; }
  else if (!P.final.r) { run(P.final, "VFG Bowl"); frFinish(); }
  return mine;
}
function frLeaders(){
  const all = []; FR.teams.forEach(t=>t.players.forEach(p=>{ const s = FR.stats[p.id]; if (s && s.gp) all.push({p, t, s}); })); return all; }
function frFinish(){
  const f = FR.po.final, champ = f.r.hs>f.r.as ? f.h : f.a, L = frLeaders(), pts = x => gPts(x.s.pos, x.s)/Math.max(1,x.s.gp);
  const best = (flt, w) => L.filter(flt).sort((a,b)=>(w?w(b):pts(b))-(w?w(a):pts(a)))[0];
  const mvp = best(x=>["QB","WR","TE"].includes(x.s.pos), x=>pts(x)*(x.s.pos==="QB"?1:.85) + frT(FR.teams.indexOf(x.t)).w*.8);
  const opoy = best(x=>["WR","TE"].includes(x.s.pos)), dpoy = best(x=>["DB","DE"].includes(x.s.pos));
  const nm = x => x ? {n:x.p.n, t:x.t.abbr} : null;
  FR.awards = {MVP:nm(mvp), OPOY:nm(opoy), DPOY:nm(dpoy)}; FR.phase = "done";
  const my = FR.teams[frMyI()];
  FR.hist.push({s:FR.season, champ:frT(champ).abbr, rec:`${my.w}-${my.l}`, po: FR.po.seeds.includes(frMyI()) ? (champ===frMyI() ? "Won VFG Bowl" : (f.h===frMyI()||f.a===frMyI()) ? "Lost VFG Bowl" : "Lost semifinal") : "Missed playoffs", mvp:FR.awards.MVP});
}
function frNext(){
  /* offseason: players get a bit better or worse, CPU teams reset their depth charts */
  FR.teams.forEach((t,i)=>{ t.players.forEach(p=>{ const d = Math.round((Math.random()*7)-3 + (p.r<72?1:p.r>92?-1:0)); p.r = Math.max(55, Math.min(99, p.r+d)); p.dr = d; p.prog = (p.prog||0) + d; }); if (t.abbr!==FR.my) frAuto(t); });
  FR.season++; frSeason(); frSave();
}
/* trades: the computer takes a 1-for-1 deal if it gets at least as much rating back (and a bit more for its starters) */
function frTrade(){
  const T = FR_TR, me = FR.teams[frMyI()], th = FR.teams.find(t=>t.abbr===T.team); if (!th || !T.mine || !T.theirs) return;
  const a = me.players.find(p=>p.id===T.mine), b = th.players.find(p=>p.id===T.theirs); if (!a || !b) return;
  const starter = Object.values(th.depth).includes(b.id), need = b.r + (starter ? 2 : 0) + Math.min(4, FR.trades);
  if (a.r >= need) { me.players = me.players.filter(p=>p!==a).concat(b); th.players = th.players.filter(p=>p!==b).concat(a);
    for (const id in me.depth) if (me.depth[id]===a.id) me.depth[id] = b.id; frAuto(th); FR.trades++;
    T.msg = `Done. ${b.n} joins the ${me.name.split(" ").pop()}, ${a.n} heads to the ${th.name.split(" ").pop()}.`; T.mine = T.theirs = null; frSave(); }
  else T.msg = `The ${th.name.split(" ").pop()} said no. They want more than ${a.n} (${a.r}) for ${b.n} (${b.r}).`;
}

/* ---------- drawing ---------- */
const frBadge = (t, big) => `<span class="frb${big?" big":""}" style="${badgeStyle({color:t.color})}">${esc(t.abbr)}</span>`;
function frPick(){
  const src = [...(VFG.teams||[])].filter(t=>(t.players||[]).length);
  if (src.length < 8) return `<div class="empty"><h3>Loading the franchises…</h3>Franchise mode needs 8 VFG teams with players. Give it a second.</div>`;
  const cards = src.map(t=>{ const ab = t.abbr || t.name.split(" ").pop().slice(0,3).toUpperCase(), ps = t.players.map(p=>({n:p.name, ...frRate(p.name,p.user)})).sort((a,b)=>b.r-a.r);
    const T = {abbr:ab, color:t.color||NFLC[ab], players:ps.map((p,i)=>({...p,id:"x"+i}))}; frAuto(T);
    return `<button class="frpk" type="button" data-fr="pick" data-ab="${esc(ab)}">${frBadge(T,true)}<b>${esc(t.name)}</b><span class="sm">${ps.length} players · real VFG record ${+t.w||0}-${+t.l||0}</span><span class="frtop">${ps.slice(0,3).map(p=>`${esc(p.n)} <i>${p.r}</i>`).join(" · ")}</span><em>${frOvr(T)}</em></button>`; }).join("");
  return `<p class="kk">STEP 1 · CHOOSE YOUR FRANCHISE</p><div class="frgrid">${cards}</div><p class="sm" style="margin-top:12px">Every VFG franchise, with its real roster. The number in the corner is the team's average OVR. You play an 8-team league: your team plus 7 others. Short rosters get free agents to fill out a starting eight.</p>`;
}
function frGameHTML(g, full){
  const H = frT(g.h), A = frT(g.a), hw = g.hs>g.as;
  return `<div class="frsb"><div class="${hw?"w":""}">${frBadge(H)}<b>${g.hs}</b></div><i>FINAL</i><div class="${hw?"":"w"}"><b>${g.as}</b>${frBadge(A)}</div></div>` +
   (full && g.log ? `<div class="frlog" id="frLog">${g.log.map(([s,a,b,t,p])=>`<p class="${p?"sc":""}"><b>${a}–${b}</b>${esc(t)}</p>`).join("")}</div>
   <details class="frbox"><summary>Box score</summary>${[0,1].map(i=>`<h4>${esc((i?A:H).name)}</h4>${g.box[i].map(([id,n,l])=>`<p><i>${id}</i><b>${esc(n)}</b><span>${esc(l)}</span></p>`).join("")}`).join("")}</details>` : "");
}
function frPlayTab(){
  const me = frMyI(), M = FR.teams[me]; let h = "";
  if (FR.phase==="reg") { const m = FR.sched[FR.week].find(x=>x.h===me||x.a===me), opp = frT(m.h===me?m.a:m.h);
    h += `<div class="box frnext"><p class="kk">WEEK ${FR.week+1} OF ${FR.sched.length} · ${m.h===me?"HOME":"AWAY"}</p><div class="frvs"><div>${frBadge(M,true)}<b>${esc(M.name)}</b><span class="sm">${M.w}-${M.l} · rating ${frOvr(M)}</span></div><i>VS</i><div>${frBadge(opp,true)}<b>${esc(opp.name)}</b><span class="sm">${opp.w}-${opp.l} · rating ${frOvr(opp)}</span></div></div>
     <div class="frbtns"><button class="gbtn" type="button" data-fr="play">Play week ${FR.week+1} &rarr;</button><button class="gbtn2" type="button" data-fr="simall">Sim rest of season</button></div></div>`; }
  else if (FR.phase==="po") { const P = FR.po, alive = !P.final ? P.semis.some(m=>m.h===me||m.a===me) : (P.final.h===me||P.final.a===me);
    const m = !P.final ? P.semis.find(x=>x.h===me||x.a===me) : P.final;
    h += `<div class="box frnext"><p class="kk">PLAYOFFS · ${!P.final?"SEMIFINALS":"VFG BOWL"}</p>${alive?`<div class="frvs"><div>${frBadge(frT(m.h),true)}<b>${esc(frT(m.h).name)}</b><span class="sm">#${P.seeds.indexOf(m.h)+1} seed</span></div><i>VS</i><div>${frBadge(frT(m.a),true)}<b>${esc(frT(m.a).name)}</b><span class="sm">#${P.seeds.indexOf(m.a)+1} seed</span></div></div>`:`<p class="gmsg">${P.seeds.includes(me)?"You're out. Watch the rest play out.":"You missed the playoffs. Top 4 make it."}</p>`}
     <div class="frbtns"><button class="gbtn" type="button" data-fr="po">${alive?(!P.final?"Play semifinal":"Play the VFG Bowl"):"Sim next round"} &rarr;</button></div>${frBracket()}</div>`; }
  else { const c = FR.hist[FR.hist.length-1], A = FR.awards || {}, aw = k => A[k] ? `<span><i>${k}</i>${esc(A[k].n)} <small>${esc(A[k].t)}</small></span>` : "";
    h += `<div class="box frnext"><p class="kk">SEASON ${FR.season} IS OVER</p><div class="frchamp">${frBadge(FR.teams.find(t=>t.abbr===c.champ),true)}<div><small>VFG BOWL CHAMPIONS</small><b>${esc(FR.teams.find(t=>t.abbr===c.champ).name)}</b></div></div>
     <p class="gmsg">${c.champ===FR.my?"&#127942; You won it all.":esc(`You went ${c.rec}. ${c.po}.`)}</p><div class="fraw">${aw("MVP")}${aw("OPOY")}${aw("DPOY")}</div>${frBracket()}
     <div class="frbtns"><button class="gbtn" type="button" data-fr="next">Start season ${FR.season+1} &rarr;</button></div><p class="sm">Next season, every player's rating moves a little up or down.</p></div>`; }
  if (FR.last) h += `<div class="box" style="margin-top:14px"><p class="kk">LAST GAME · ${esc(FR.last.label.toUpperCase())}</p>${frGameHTML(FR.last, true)}</div>`;
  return h;
}
function frBracket(){ const P = FR.po; if (!P) return ""; const row = m => { const r = m.r; return `<div class="frbm">${[[m.h,r&&r.hs],[m.a,r&&r.as]].map(([t,s])=>`<p class="${r&&s===Math.max(r.hs,r.as)?"w":""}">${frBadge(frT(t))}<span>${esc(frT(t).name.split(" ").pop())}</span><b>${r?s:""}</b></p>`).join("")}</div>`; };
  return `<div class="frbr"><div><small>SEMIFINALS</small>${P.semis.map(row).join("")}</div><div><small>VFG BOWL</small>${P.final?row(P.final):`<div class="frbm"><p class="sm">TBD</p></div>`}</div></div>`; }
function frTable(){
  const s = frSeeds();
  return `<div class="scroll"><table><thead><tr><th>#</th><th>Team</th><th class="n">W</th><th class="n">L</th><th class="n">PF</th><th class="n">PA</th><th class="n">Diff</th><th class="n">OVR</th></tr></thead><tbody>${s.map((i,k)=>{ const t = frT(i), d = t.pf-t.pa;
    return `<tr class="${t.abbr===FR.my?"frme":""}${k===3?" cut":""}"><td class="rk">${k+1}</td><td>${frBadge(t)}${esc(t.name)}</td><td class="n">${t.w}</td><td class="n">${t.l}</td><td class="n">${t.pf}</td><td class="n">${t.pa}</td><td class="n">${d>0?"+":""}${d}</td><td class="n">${frOvr(t)}</td></tr>`; }).join("")}</tbody></table></div><p class="sm" style="margin-top:8px">Top 4 make the playoffs. Ties broken by point difference.</p>`;
}
function frSched(){
  const me = frMyI();
  return `<div class="frwk">${FR.sched.map((w,i)=>`<div class="box"><p class="kk">WEEK ${i+1}${i===FR.week&&FR.phase==="reg"?" · NEXT":""}</p>${w.map(m=>{ const r = m.r, my = m.h===me||m.a===me;
    return `<p class="frg${my?" my":""}">${frBadge(frT(m.a))}<span class="${r&&r.as>r.hs?"w":""}">${esc(frT(m.a).abbr)} ${r?r.as:""}</span><i>@</i><span class="${r&&r.hs>r.as?"w":""}">${esc(frT(m.h).abbr)} ${r?r.hs:""}</span>${frBadge(frT(m.h))}</p>`; }).join("")}</div>`).join("")}</div>`;
}
function frRosterTab(){
  const M = FR.teams[frMyI()], inD = new Set(Object.values(M.depth)), bench = M.players.filter(p=>!inD.has(p.id)).sort((a,b)=>b.r-a.r);
  const row = (p, sp, id) => { const sel = FR_SEL===(id||p.id), s = FR.stats[p.id];
    return `<button type="button" class="frpl${sel?" sel":""}" data-fr="sel" data-k="${id||p.id}"><i>${id||(p.all[0]==="ATH"?"ATH":p.all[0])}</i><b>${esc(p.n)}${p.role?` <small>${esc(p.role)}</small>`:""}</b><span class="sm">${s?esc(gLine(s.pos,s)):"no stats yet"}${p.dr?` · <span class="${p.dr>0?"up":"dn"}">${p.dr>0?"+":""}${p.dr}</span>`:""}</span><em>${sp?frEff(p,sp):p.r}</em></button>`; };
  return `<div class="frros"><div><p class="kk">STARTING EIGHT · TEAM RATING ${frOvr(M)}</p>${FR_SLOTS.map(([sp,id])=>{ const p = M.players.find(x=>x.id===M.depth[id]); return p ? row(p,sp,id) : ""; }).join("")}</div>
   <div><p class="kk">BENCH</p>${bench.map(p=>row(p)).join("")||`<p class="sm">Nobody on the bench.</p>`}<button class="gbtn2" type="button" data-fr="auto" style="margin-top:10px;width:100%">Auto-set best lineup</button></div></div>
   <p class="sm" style="margin-top:10px">Tap a starter, then tap anyone else to swap them. Players lose rating out of position (the number shown is their rating at that spot). ATH = no VFG stats yet, plays every spot about the same.</p>`;
}
function frTradeTab(){
  const M = FR.teams[frMyI()], T = FR_TR, others = FR.teams.filter(t=>t.abbr!==FR.my); if (!T.team) T.team = others[0].abbr; const th = FR.teams.find(t=>t.abbr===T.team);
  if (FR.phase!=="reg") return `<div class="empty"><h3>The trade deadline has passed</h3>Trades open again when the next season starts.</div>`;
  const list = (t, side) => t.players.slice().sort((a,b)=>b.r-a.r).map(p=>`<button type="button" class="frpl${T[side]===p.id?" sel":""}" data-fr="tp" data-side="${side}" data-k="${p.id}"><i>${p.all[0]}</i><b>${esc(p.n)}</b><span class="sm">${Object.values(t.depth).includes(p.id)?"starter":"bench"}</span><em>${p.r}</em></button>`).join("");
  return `<div class="frtabs sm2">${others.map(t=>`<button type="button" class="${t.abbr===T.team?"on":""}" data-fr="tt" data-k="${t.abbr}">${esc(t.abbr)}</button>`).join("")}</div>
   <div class="frros"><div><p class="kk">YOU GIVE</p>${list(M,"mine")}</div><div><p class="kk">YOU GET · ${esc(th.name.toUpperCase())}</p>${list(th,"theirs")}</div></div>
   <div class="frbtns"><button class="gbtn" type="button" data-fr="trade" ${T.mine&&T.theirs?"":"disabled"}>Propose trade</button></div>${T.msg?`<p class="gmsg" style="margin-top:10px">${esc(T.msg)}</p>`:""}
   <p class="sm">1-for-1 trades. Teams want a player rated at least as high back, more for a starter, and they get pickier the more you trade.</p>`;
}
function frLeadTab(){
  const L = frLeaders(), cat = (title, flt, val, fmt) => { const l = L.filter(flt).sort((a,b)=>val(b)-val(a)).slice(0,5);
    return `<div class="box"><p class="kk">${title}</p>${l.length?l.map((x,i)=>`<p class="frld${x.t.abbr===FR.my?" my":""}"><span>${i+1}</span>${frBadge(x.t)}<b>${esc(x.p.n)}</b><em>${fmt?fmt(x):val(x)}</em></p>`).join(""):`<p class="sm">No games yet.</p>`}</div>`; };
  return `<div class="frwk">${cat("PASSING YARDS",x=>x.s.pos==="QB",x=>x.s.yds||0)}${cat("PASSING TDS",x=>x.s.pos==="QB",x=>x.s.td||0)}${cat("RECEIVING YARDS",x=>["WR","TE"].includes(x.s.pos),x=>x.s.yds||0)}${cat("RECEIVING TDS",x=>["WR","TE"].includes(x.s.pos),x=>x.s.td||0)}${cat("INTERCEPTIONS",x=>x.s.pos==="DB",x=>x.s.int||0)}${cat("SACKS",x=>x.s.pos==="DE",x=>x.s.sk||0)}</div>
   ${FR.hist.length?`<div class="box" style="margin-top:14px"><p class="kk">FRANCHISE HISTORY</p>${FR.hist.slice().reverse().map(h=>`<p class="frld"><span>S${h.s}</span><b>${esc(h.rec)} · ${esc(h.po)}</b><em>${esc(h.champ)} champs</em></p>`).join("")}</div>`:""}`;
}
function frDraw(){
  const el = $("#frMain"); if (!el) return; if (!FR) frLoad();
  if (FR && FR.teams.findIndex(t=>t.abbr===FR.my) < 0) FR = null;
  if (!FR) { $("#frHead").innerHTML = ""; el.innerHTML = frPick(); return; }
  const M = FR.teams[frMyI()];
  $("#frHead").innerHTML = `<div class="frhd">${frBadge(M,true)}<div><b>${esc(M.name)}</b><span class="sm">Season ${FR.season} · ${M.w}-${M.l} · team rating ${frOvr(M)}${FR.hist.filter(h=>h.champ===FR.my).length?` · &#127942; ×${FR.hist.filter(h=>h.champ===FR.my).length}`:""}</span></div><button class="gbtn2" type="button" data-fr="reset">New franchise</button></div>
   <div class="frtabs">${[["play","Play"],["table","Standings"],["sched","Schedule"],["roster","Roster"],["trade","Trades"],["lead","Leaders"]].map(([k,l])=>`<button type="button" class="${FR_TAB===k?"on":""}" data-fr="tab" data-k="${k}">${l}</button>`).join("")}</div>`;
  el.innerHTML = ({play:frPlayTab, table:frTable, sched:frSched, roster:frRosterTab, trade:frTradeTab, lead:frLeadTab}[FR_TAB]||frPlayTab)();
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-fr]"); if (!b || !b.closest("#p-franchise")) return; const a = b.dataset.fr, k = b.dataset.k;
  if (a==="pick") { frNew(b.dataset.ab); FR_TAB = "play"; }
  else if (a==="tab") { FR_TAB = k; FR_SEL = null; }
  else if (a==="play") { frWeek(); frSave(); }
  else if (a==="simall") { while (FR.phase==="reg") frWeek(); frSave(); }
  else if (a==="po") { frPORound(); frSave(); }
  else if (a==="next") { frNext(); FR_TAB = "play"; }
  else if (a==="reset") { if (!confirmReset(b)) return; FR = null; try { localStorage.removeItem(FR_KEY); } catch(err) {} }
  else if (a==="auto") { frAuto(FR.teams[frMyI()]); frSave(); }
  else if (a==="sel") { const M = FR.teams[frMyI()];
    if (!FR_SEL) FR_SEL = k; else if (FR_SEL===k) FR_SEL = null;
    else { const isSlot = x => M.depth[x]!==undefined, pidOf = x => isSlot(x) ? M.depth[x] : x;
      if (!isSlot(FR_SEL) && !isSlot(k)) FR_SEL = k;
      else { const x = FR_SEL, y = k, px = pidOf(x), py = pidOf(y); if (isSlot(x)) M.depth[x] = py; if (isSlot(y)) M.depth[y] = px; FR_SEL = null; frSave(); } } }
  else if (a==="tt") { FR_TR = {mine:FR_TR.mine, theirs:null, team:k, msg:""}; }
  else if (a==="tp") { FR_TR[b.dataset.side] = FR_TR[b.dataset.side]===k ? null : k; FR_TR.msg = ""; }
  else if (a==="trade") frTrade();
  frDraw();
  if (["play","po","simall"].includes(a)) { const l = $("#frLog"); if (l) l.scrollTop = l.scrollHeight; }
});
/* "New franchise" asks twice on the button itself instead of a browser pop-up */
function confirmReset(b){ if (b.dataset.sure) return true; b.dataset.sure = "1"; b.textContent = "Tap again to erase"; setTimeout(()=>{ if (b.isConnected) { delete b.dataset.sure; b.textContent = "New franchise"; } }, 3000); return false; }
addEventListener("hashchange", () => { if (location.hash==="#franchise") frDraw(); });
setTimeout(() => { if (location.hash==="#franchise") frDraw(); }, 2500);

frDraw();
})();
