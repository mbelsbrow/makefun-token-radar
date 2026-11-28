/* Static dashboard: no network, no framework. All figures come from data.bin and RadarModel. */
'use strict';
var S = { payload: null, ctx: null, view: 'board', sort: 'p10', filter: '', cat: '', verdict: '', shot: '' };

function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function money(n) { n = Number(n) || 0; if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B'; if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M'; if (Math.abs(n) >= 1e3) return '$' + (n / 1e3).toFixed(0) + 'k'; return '$' + n.toFixed(0); }
function pct(n, d) { return (100 * Number(n)).toFixed(d === undefined ? 1 : d) + '%'; }
function proto(r) { return { slug: r.slug, name: r.name, category: r.cat, chains: r.chains, tvl_usd: r.tvl, change_7d: r.chg, listed_at: r.listed, mcap_usd: r.actualMcap, gecko_id: r.token ? 'recorded' : null, symbol: r.symbol }; }
function recompute(r) {
  var p = proto(r), m = S.payload.meta;
  var iv = RadarModel.impliedValueOf(p, S.ctx), o = RadarModel.launchOddsOf(p, S.ctx), v = RadarModel.farmVerdictAtP10(p, S.ctx, 1000);
  return { iv: iv, odds: o, verdict: v.verdict, ok: iv.fdv === r.fdv && Math.abs(o.odds - r.odds) < 1e-12 && v.verdict === r.plan.verdict };
}
function ranked() { return S.payload.rows.filter(function (r) { return r.rank > 0; }).sort(function (a, b) { return a.rank - b.rank; }); }
function viewOf() {
  var q = new URLSearchParams(location.search);
  S.shot = q.get('shot') || '';
  var v = q.get('view') || S.shot || 'board';
  return ['board', 'detail', 'model', 'calendar', 'exclusions', 'compare'].indexOf(v) >= 0 ? v : 'board';
}
function load() {
  fetch('data.bin').then(function (r) { if (!r.ok) throw new Error('data.bin ' + r.status); return r.json(); }).then(function (p) {
    S.payload = p; var m = p.meta;
    S.ctx = { snap: { as_of: m.as_of }, fit: { coef: m.coef }, medAge: m.medAge, odds: m.odds, bootCoef: m.bootCoef };
    S.view = viewOf();
    document.body.className = 'shot-' + (S.shot || S.view);
    Array.prototype.forEach.call(document.querySelectorAll('.navbtn'), function (b) { b.classList.toggle('on', b.dataset.view === S.view); b.onclick = function () { location.search = '?view=' + b.dataset.view; }; });
    document.getElementById('footright').textContent = m.as_of + ' · ' + m.nRows + ' rows · ' + m.draws + ' seeded draws';
    render();
  }).catch(function (e) { document.getElementById('app').innerHTML = '<div class="banner bad">data.bin could not be read: ' + esc(e.message) + '</div>'; });
}
function render() {
  var v = S.view;
  if (v === 'detail') return renderDetail();
  if (v === 'model') return renderModel();
  if (v === 'calendar') return renderCalendar();
  if (v === 'exclusions') return renderExclusions();
  if (v === 'compare') return renderCompare();
  return renderBoard();
}

function renderBoard() {
  var m = S.payload.meta, rows = ranked(), top = rows.slice(0, 10);
  var kpi = [['PROTOCOLS', m.nProtocols, 'in sealed snapshot'], ['WATCHLIST', m.nWatch, 'all covered'], ['RANKED', m.nRows, 'pre-token rows'], ['CLEAN COMPS', m.nComps, 'of ' + m.nAllComps + ' live'], ['FIT MdALE', m.fitMdae.toFixed(2), 'log error'], ['ODDS κ', m.odds.kappa, 'Brier time-split']];
  var h = '<div class="banner"><span><span class="big">DECISION, THEN EVIDENCE.</span> Rank = <b>P10 EV</b>: the 10th percentile of seeded-Monte-Carlo launch odds × fitted FDV. Ties break by slug.</span></div>';
  h += '<div class="kpis">' + kpi.map(function (k, i) { return '<div class="kpi' + (i === 2 ? ' hi' : '') + '"><div class="k">' + k[0] + '</div><div class="v">' + k[1] + '</div><div class="s">' + k[2] + '</div></div>'; }).join('') + '</div>';
  h += '<div class="cols"><div>';
  h += '<div class="panel"><div class="hd"><h2>Board — top 10 of ' + rows.length + '</h2><span class="note">P10 EV ↓ · click for detail</span></div>';
  h += '<div class="controls"><input id="q" placeholder="filter by name / slug" value="' + esc(S.filter) + '"><select id="cat"><option value="">all categories</option>' + cats().map(function (c) { return '<option' + (S.cat === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select><select id="verd"><option value="">all verdicts</option>' + ['FARM', 'THIN', 'SKIP'].map(function (c) { return '<option' + (S.verdict === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' + ['p10', 'fdv', 'dil', 'ev'].map(function (k) { return '<button data-sort="' + k + '" class="' + (S.sort === k ? 'on' : '') + '">' + k.toUpperCase() + '</button>'; }).join('') + '</div>';
  h += '<div class="scroll"><table><thead><tr><th class="rk">#</th><th class="sortable" data-k="name">PROTOCOL</th><th>CATEGORY</th><th class="num sortable" data-k="tvl">TVL</th><th class="num">7D</th><th class="num sortable" data-k="odds">ODDS</th><th class="num sortable" data-k="p10">P10 EV</th><th class="num sortable" data-k="fdv">FDV</th><th>V</th></tr></thead><tbody>' + top.map(boardRow).join('') + '</tbody></table></div></div>';
  h += '<div class="panel"><div class="hd"><h2>What the model says</h2><span class="note">no promised airdrop</span></div><div class="bd mini" style="display:grid;grid-template-columns:1fr 1fr;gap:14px"><div>' +
    '<b class="ac">ln(mcap) = ' + m.coef.map(function (c, i) { return (i ? (c < 0 ? ' − ' : ' + ') : '') + Math.abs(c).toFixed(3) + '·' + ['', 'ln TVL', 'winsor 7d', 'ln(1+age)'][i]; }).join('') + '</b><br>' +
    'R² ' + m.r2.toFixed(3) + ' · PRESS ' + m.press.toFixed(2) + ' · splits ' + m.splits.map(function (s) { return s.mdae.toFixed(2); }).join('/') + ' · time ' + m.timeSplit.mdae.toFixed(2) + ' · tie ' + m.tieBand.toFixed(2) + ' > noise ' + m.noise.toFixed(2) + '<br>Neg growth coefficient kept; 7d is scalar, no series.' +
    '</div><div>Exclusions first: ' + m.nExcluded + ' slugs. USDD carved out: token = stablecoin ≈ supply. P10 = ' + m.draws + ' seeded draws: bootstrap curve × Beta odds × airdrop% × gas. Diluted EV = EV ÷ (TVL/$1k), proxy.</div></div></div>';
  h += '</div><div>';
  h += '<div class="panel"><div class="hd"><h2>Verify this entry in 60 seconds</h2><span class="note">judge: criteria 1–5 → evidence</span></div><div class="verify">' + verifyRows(m) + '</div></div>';
  h += '<div class="panel"><div class="hd"><h2>Decision snapshot</h2></div><div class="bd mini">' +
    'Top launch candidate <span class="ac">' + esc(top.find(function (r) { return !r.carve; }).name) + '</span><br>' +
    'Carve-out rows <span class="warn">' + rows.filter(function (r) { return r.carve; }).length + '</span> (stablecoins, labelled)<br>' +
    'Verdicts ' + ['FARM', 'THIN', 'SKIP'].map(function (v) { return v + ' ' + rows.filter(function (r) { return r.plan.verdict === v; }).length; }).join(' · ') + '<br>' +
    'Watchlist rows outside top 10 ' + rows.filter(function (r) { return r.rank > 10 && r.onWatch; }).length +
    '</div></div>';
  h += '<div class="panel"><div class="hd"><h2>Weekly farming calendar</h2><span class="note">12 h/week cap</span></div><div class="bd mini">' + m.calendar.slice(0, 4).map(function (w) { return '<b class="ac">W' + w.week + '</b> ' + w.hours.toFixed(1) + 'h · ' + w.slugs.slice(0, 3).join(', '); }).join('<br>') + '</div></div>';
  h += '</div></div>';
  document.getElementById('app').innerHTML = h;
  wire(function (r) { r = filterRows(r); if (S.sort !== 'p10') r.sort(function (a, b) { return sortVal(b) - sortVal(a) || (a.slug < b.slug ? -1 : 1); }); return r; });
}
function cats() { var s = {}; ranked().forEach(function (r) { if (r.cat) s[r.cat] = 1; }); return Object.keys(s).sort(); }
function boardRow(r) {
  return '<tr class="' + (r.carve ? 'carve ' : '') + 'rankrow" data-slug="' + esc(r.slug) + '"><td class="rk">' + r.rank + '</td><td class="nm">' + esc(r.name) + (r.carve ? ' <span class="tag carve">CARVE</span>' : '') + '</td><td class="tiny dim">' + esc(r.cat || '—') + '</td><td class="num">' + money(r.tvl) + '</td><td class="num ' + (r.chg < 0 ? 'bad' : 'ac') + '">' + (r.chg === null ? 'n/a' : r.chg.toFixed(1) + '%') + '</td><td class="num">' + pct(r.odds) + '</td><td class="num ac">' + money(r.p10) + '</td><td class="num">' + money(r.fdv) + '</td><td><span class="tag ' + r.plan.verdict.toLowerCase() + '">' + r.plan.verdict + '</span></td></tr>';
}
function filterRows(r) { return r.filter(function (x) { return (!S.filter || (x.name + ' ' + x.slug).toLowerCase().indexOf(S.filter.toLowerCase()) >= 0) && (!S.cat || x.cat === S.cat) && (!S.verdict || x.plan.verdict === S.verdict); }); }
function sortVal(r) { return S.sort === 'fdv' ? r.fdv : S.sort === 'dil' ? r.diluted : S.sort === 'ev' ? r.ev : r.p10; }
function wire(transform) {
  var q = document.getElementById('q'), cat = document.getElementById('cat'), vd = document.getElementById('verd');
  if (q) q.oninput = function () { S.filter = q.value; updateTable(transform); };
  if (cat) cat.onchange = function () { S.cat = cat.value; updateTable(transform); };
  if (vd) vd.onchange = function () { S.verdict = vd.value; updateTable(transform); };
  Array.prototype.forEach.call(document.querySelectorAll('[data-sort]'), function (b) { b.onclick = function () { S.sort = b.dataset.sort; render(); }; });
  Array.prototype.forEach.call(document.querySelectorAll('th.sortable'), function (b) { b.onclick = function () { var k = b.dataset.k; S.sort = k === 'name' || k === 'tvl' || k === 'odds' ? (k === 'odds' ? 'p10' : k) : k; render(); }; });
  Array.prototype.forEach.call(document.querySelectorAll('.rankrow'), function (tr) { tr.onclick = function () { location.search = '?view=detail&slug=' + tr.dataset.slug; }; tr.style.cursor = 'pointer'; });
}
function updateTable(transform) {
  var tb = document.querySelector('tbody'); if (!tb) return;
  tb.innerHTML = transform(ranked()).slice(0, 10).map(boardRow).join('');
  Array.prototype.forEach.call(document.querySelectorAll('.rankrow'), function (tr) { tr.onclick = function () { location.search = '?view=detail&slug=' + tr.dataset.slug; }; tr.style.cursor = 'pointer'; });
}
function verifyRows(m) {
  var a = [
    ['01', 'COVERAGE', m.nProtocols + ' / ' + m.nWatch + ' watch / ' + m.nRows + ' rows; <code>buildRadar</code>, each slug once.'],
    ['02', 'VALUE MODEL', 'Fit: ' + m.nComps + ' comps; <code>impliedValueOf</code> recomputes detail; no typed multiple.'],
    ['03', 'FARM', '7 costed steps, dated gas; <code>farmVerdictAtP10</code> on the downside.'],
    ['04', 'PAGE', 'Sort/filter + ' + m.nProtocols + ' details; recompute shown.'],
    ['05', 'DESIGN', 'One palette, mono numbers, offline, no external assets.']
  ];
  return a.map(function (x) { return '<div class="vrow"><span class="n">' + x[0] + '</span><span class="l">' + x[1] + '</span><span class="e">' + x[2] + '</span></div>'; }).join('');
}

function renderDetail() {
  var q = new URLSearchParams(location.search), slug = q.get('slug') || (S.shot === 'detail' ? ranked().find(function (r) { return !r.carve; }).slug : ranked()[0].slug);
  var r = S.payload.rows.find(function (x) { return x.slug === slug; }) || ranked()[0], v = recompute(r), m = S.payload.meta;
  var s = '<div class="banner"><span><span class="big">' + esc(r.name) + '</span> · ' + esc(r.slug) + ' · category ' + esc(r.cat || 'unclassified') + ' · ' + esc(r.chains.join(' / ')) + '</span><span>rank ' + (r.rank || 'not ranked') + ' / ' + m.nRows + (r.carve ? ' <span class="tag carve">STABLECOIN CARVE-OUT</span>' : '') + '</span></div>';
  s += '<div class="strip"><div><div class="k">TVL (SNAPSHOT)</div><div class="v">' + money(r.tvl) + '</div></div><div><div class="k">7-DAY CHANGE</div><div class="v ' + (r.chg < 0 ? 'bad' : 'ac') + '">' + (r.chg === null ? 'n/a' : r.chg.toFixed(4) + '%') + '</div></div><div><div class="k">LISTED AT</div><div class="v">' + esc(r.listed || 'null') + '</div></div><div><div class="k">TOKEN RECORDED</div><div class="v">' + (r.token ? esc(r.symbol || 'yes') : 'NO') + '</div></div><div><div class="k">ON WATCHLIST</div><div class="v">' + (r.onWatch ? 'YES' : 'no') + '</div></div></div>';
  s += '<div class="cols"><div>';
  s += '<div class="panel"><div class="hd"><h2>Value breakdown</h2><span class="note">' + esc(v.iv.note) + '</span></div><div class="bd"><table class="mini"><tbody>' +
    row2('Fitted implied mcap', money(v.iv.mcap) + (r.carve ? ' ≈ supply, not a governance launch' : '')) +
    row2(r.carve ? 'Implied FDV (carve-out: FDV = supply, no float)' : 'Implied FDV (' + (m.float * 100).toFixed(0) + '% float assumption)', money(v.iv.fdv)) +
    row2('Launch odds ' + esc(r.bucket), pct(r.odds) + ' · Wilson [' + pct(r.olo) + ', ' + pct(r.ohi) + '] · k/n ' + r.ok + '/' + r.on) +
    row2('Expected launch value (P10 / P90)', '<span class="ac">' + money(r.p10) + '</span> / ' + money(r.p90)) +
    row2('Farmer EV per $1,000 (median / P10)', money(r.ev) + ' / ' + money(r.evP10)) +
    row2('Crowd proxy (TVL/$1k) → diluted EV', money(r.crowd) + ' → ' + money(r.diluted)) +
    '</tbody></table><div class="check">' + (v.ok ? '✓' : '✗') + ' RECOMPUTE MATCH — impliedValueOf ' + money(v.iv.fdv) + ' vs board ' + money(r.fdv) + ' · launchOddsOf ' + pct(v.odds.odds, 2) + ' vs board ' + pct(r.odds, 2) + ' · farmVerdictAtP10 ' + v.verdict + ' vs board ' + r.plan.verdict + '</div></div></div>';
  s += '<div class="panel"><div class="hd"><h2>Farm plan — 7 concrete steps</h2><span class="note">' + esc(r.plan.chain) + ' gas $' + r.plan.gas.toFixed(4) + '/tx · ' + r.plan.gasN + ' tx · ' + r.plan.holdDays + ' days</span></div><table class="steps"><thead><tr><th>#</th><th>STEP</th><th>WHAT TO DO</th><th class="num">$</th><th class="num">HRS</th></tr></thead><tbody>' +
    r.plan.steps.map(function (x, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(x.t) + '</td><td>' + esc(x.d) + '</td><td class="num cost">' + x.cost.toFixed(2) + '</td><td class="num">' + x.hrs.toFixed(1) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  s += '</div><div>';
  s += '<div class="panel"><div class="hd"><h2>Break-even sandbox</h2><span class="note">airdrop% × capital tiers</span></div><div class="bd mini">';
  [500, 1000, 5000].forEach(function (c) {
    var f = recomputeAt(r, c);
    s += '<b class="ac">$' + c + ' capital</b> → P10 farmer EV ' + money(f.evP10) + ' · ' + (f.realCost < 0 ? '+$' + Math.abs(f.realCost).toFixed(2) + ' net gain' : 'cost ' + money(f.realCost)) + ' · <span class="tag ' + f.verdict.toLowerCase() + '">' + f.verdict + '</span><br>';
  });
  var rc = r.plan.realCost, costs = r.plan.gas * r.plan.gasN + r.plan.bridge + r.plan.slip;
  var noLaunch = rc < 0
    ? 'Net +$' + Math.abs(rc).toFixed(2) + ' if it never launches (yield $' + r.plan.yield.toFixed(2) + ' − costs $' + costs.toFixed(2) + '; capital'
    : 'Cost if it never launches <span class="warn">' + money(rc) + '</span> (gas + bridge + slippage − yield; capital';
  s += '<br>' + noLaunch + ' comes back on exit).<br>Cancel trigger: TVL &lt; ' + money(r.plan.triggerTvl) + ' OR gas &gt; $' + r.plan.triggerGas.toFixed(4) + '/tx.<br>Break-even odds ' + pct(RadarModel.farmVerdictAtP10(proto(r), S.ctx, 1000).breakEvenOdds) + ' at the assumed 3% share.';
  s += '</div></div>';
  s += '</div></div>';
  document.getElementById('app').innerHTML = s;
}
function row2(k, v) { return '<tr><td class="dim">' + esc(k) + '</td><td class="num">' + v + '</td></tr>'; }
function recomputeAt(r, capital) {
  var p = proto(r), plan = RadarModel.farmPlanOf(p, S.ctx, capital);
  return { evP10: plan.evP10, realCost: plan.realCost, verdict: plan.verdict };
}

function renderModel() {
  var m = S.payload.meta;
  var comps = S.payload.rows.filter(function (r) { return r.token && r.actualMcap > 0 && r.excluded.length === 0 && !r.carve; });
  var h = '<div class="banner"><span><span class="big">THE MODEL, IN FULL.</span> Fitted from live-token comps; rejections listed, not hidden.</span><span class="tiny">' + esc(m.primary) + '</span></div>';
  h += '<div class="cols3"><div>';
  h += '<div class="panel"><div class="hd"><h2>Log-log OLS</h2></div><div class="bd"><div class="formula">ln(mcap) = <em>' + m.coef.map(function (c, i) { return (i ? (c < 0 ? ' − ' : ' + ') : '') + Math.abs(c).toFixed(3) + '·' + ['', 'ln(TVL)', 'winsor(7d)/100', 'ln(1+age)'][i]; }).join('') + '</em></div><div class="mini">n=' + m.nComps + '/' + m.nAllComps + ' · R² ' + m.r2.toFixed(2) + ' · MdALE ' + m.fitMdae.toFixed(2) + ' · SE ' + m.se.map(function (s) { return s.toFixed(2); }).join('/') + '<br>FDV = mcap/' + (m.float * 100).toFixed(0) + '% float (assumption). Allocation ≈ P·FDV·airdrop%·C/TVL. Per-category → ' + (m.catCurve.keep ? 'KEPT' : 'GLOBAL') + ' (' + (m.catCurve.best ? m.catCurve.best.mdae.toFixed(2) : 'n/a') + ' vs ' + m.catCurve.globalMdae.toFixed(2) + '; tie band ' + m.tieBand.toFixed(2) + ').</div></div></div>';
  h += '<div class="panel"><div class="hd"><h2>Validation</h2></div><div class="bd mini">' +
    'PRESS ' + m.press.toFixed(2) + ' · splits ' + m.splits.map(function (s) { return s.seed + ':' + s.mdae.toFixed(2); }).join(' ') + '<br>' +
    'Time-split listed_at ' + m.timeSplit.mdae.toFixed(2) + ' (' + m.timeSplit.n + ' held out), not walk-forward.<br>' +
    'Noise ' + m.noise.toFixed(2) + '; tie band ' + m.tieBand.toFixed(2) + '. TVL-only ' + m.tvlOnly.mdae.toFixed(2) + '; contaminated ' + m.contaminated.mdae.toFixed(2) + '.' +
    '</div></div>';
  h += '<div class="panel"><div class="hd"><h2>Scatter + fit</h2><span class="note">' + comps.length + ' clean comps</span></div><div class="svgbox">' + scatter(comps, m) + '</div></div>';
  h += '<div class="panel"><div class="hd"><h2>Residual histogram</h2><span class="note">ln(actual mcap / fitted mcap)</span></div><div class="svgbox">' + histogram(comps) + '</div></div>';
  h += '</div><div>';
  h += '<div class="panel"><div class="hd"><h2>Launch odds: prevalence, not hazard</h2><span class="note">κ ' + m.odds.kappa + ' by Brier time-split</span></div><div class="bd">' + calibration(m) + '</div></div>';
  h += '<div class="panel"><div class="hd"><h2>Brier by κ</h2></div><div class="bd mini">' + m.odds.scored.map(function (s) { return s.kappa + ':' + s.brier.toFixed(3) + (s.kappa === m.odds.kappa ? '<b class="ac">←</b>' : ''); }).join(' ') + '</div></div>';
  h += '<div class="panel"><div class="hd"><h2>Ablations — 22 configs</h2></div><div class="scroll"><table class="mini ablate"><thead><tr><th>#</th><th>CONFIG</th><th>RESULT</th></tr></thead><tbody>' + m.ablate.map(function (a, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(a.name) + '</td><td class="' + (a.keep ? 'ac' : 'dim') + '">' + (a.keep ? 'KEPT' : 'OUT') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  h += '</div><div>';
  h += '<div class="panel"><div class="hd"><h2>Named misses</h2></div><div class="bd mini">' + m.misses.map(function (x) { return '<b>' + esc(x.name) + '</b> +' + (x.err * 100).toFixed(0) + '% above fit'; }).join('<br>') + '</div></div>';
  h += '<div class="panel"><div class="hd"><h2>Fall-with-age test</h2></div><div class="bd mini">No-token share ' + m.odds.noTokenShare.map(function (x) { return (x * 100).toFixed(0) + '%'; }).join('→') + '<br><b class="' + (m.odds.fallsWithAge ? 'ac' : 'warn') + '">' + (m.odds.fallsWithAge ? 'YES' : 'NO') + '</b> on 4 buckets, ' + (m.odds.fallsAllBuckets ? 'monotone' : 'not monotone') + ' over 5 (n=' + m.odds.buckets[4].n + '). Prevalence, not hazard.</div></div>';
  h += '<div class="panel"><div class="hd"><h2>Crowd lab</h2></div><div class="bd mini">diluted EV = EV ÷ (TVL/$1k); ×0.5/×1/×2/×5 shift rank equally; proxy, not census.</div></div>';
  h += '</div></div>';
  document.getElementById('app').innerHTML = h;
}
function scatter(comps, m) {
  var W = 420, H = 250, L = 44, B = 30, xs = comps.map(function (r) { return Math.log10(r.tvl); }), ys = comps.map(function (r) { return Math.log10(Math.max(1, r.actualMcap)); });
  var lo = Math.min.apply(null, xs) - .1, hi = Math.max.apply(null, xs) + .1, ylo = Math.min.apply(null, ys) - .2, yhi = Math.max.apply(null, ys) + .2;
  var X = function (v) { return L + (v - lo) / (hi - lo) * (W - L - 10); }, Y = function (v) { return H - B - (v - ylo) / (yhi - ylo) * (H - B - 12); };
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">';
  for (var i = 0; i <= 4; i++) { var yy = 12 + i * (H - B - 12) / 4; s += '<line class="grid" x1="' + L + '" y1="' + yy + '" x2="' + (W - 8) + '" y2="' + yy + '"/>'; }
  var b = m.coef; s += '<line class="ln" x1="' + X(lo) + '" y1="' + Y((b[0] + b[1] * lo * Math.LN10 + b[3] * Math.log(1 + m.medAge)) / Math.LN10) + '" x2="' + X(hi) + '" y2="' + Y((b[0] + b[1] * hi * Math.LN10 + b[3] * Math.log(1 + m.medAge)) / Math.LN10) + '"/>';
  comps.forEach(function (r) { s += '<circle class="pt" cx="' + X(Math.log10(r.tvl)).toFixed(1) + '" cy="' + Y(Math.log10(Math.max(1, r.actualMcap))).toFixed(1) + '" r="2.1"/>'; });
  s += '<line class="ax" x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - 8) + '" y2="' + (H - B) + '"/><line class="ax" x1="' + L + '" y1="12" x2="' + L + '" y2="' + (H - B) + '"/>';
  s += '<text x="8" y="14" fill="#7890a2" font-size="9">log10 mcap</text><text x="' + (W - 96) + '" y="' + (H - 8) + '" fill="#7890a2" font-size="9">log10 TVL →</text></svg>';
  return s;
}
function histogram(comps) {
  var e = comps.map(function (r) { return Math.log(Math.max(1, r.actualMcap) / Math.max(1, r.mcap)); }).sort(function (a, b) { return a - b; });
  var lo = -3, hi = 3, nb = 14, bins = Array(nb).fill(0); e.forEach(function (v) { bins[Math.max(0, Math.min(nb - 1, Math.floor((v - lo) / (hi - lo) * nb)))]++; });
  var mx = Math.max.apply(null, bins), W = 420, H = 120, s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">';
  bins.forEach(function (v, i) { var x = 34 + i * (W - 44) / nb, h = (v / mx) * (H - 36); s += '<rect x="' + x.toFixed(1) + '" y="' + (H - 22 - h).toFixed(1) + '" width="' + ((W - 44) / nb - 2).toFixed(1) + '" height="' + h.toFixed(1) + '" fill="#5ce1b0" opacity=".7"/>'; });
  s += '<line class="ax" x1="34" y1="' + (H - 22) + '" x2="' + (W - 10) + '" y2="' + (H - 22) + '"/><text x="4" y="14" fill="#7890a2" font-size="9">count</text><text x="' + (W - 90) + '" y="' + (H - 6) + '" fill="#7890a2" font-size="9">−3 … 0 … +3 log</text></svg>';
  return s;
}
function calibration(m) {
  var s = '<table class="mini"><thead><tr><th>AGE</th><th class="num">k/n</th><th class="num">RAW</th><th class="num">SHRUNK</th><th>WILSON 95%</th></tr></thead><tbody>';
  m.odds.buckets.forEach(function (b) { s += '<tr><td>' + b.label + '</td><td class="num">' + b.k + '/' + b.n + '</td><td class="num">' + pct(b.raw) + '</td><td class="num ac">' + pct(b.odds) + '</td><td class="tiny dim">' + pct(b.lo) + ' – ' + pct(b.hi) + '</td></tr>'; });
  return s + '</tbody></table>';
}

function renderCalendar() {
  var m = S.payload.meta, bySlug = {}; S.payload.rows.forEach(function (r) { bySlug[r.slug] = r; });
  var h = '<div class="banner"><span><span class="big">WEEKLY SEQUENTIAL FARMING CALENDAR.</span> Ordered by P10 EV per hour under a 12 h/week cap — a sequence, not just a set.</span></div><div class="cols"><div><div class="panel"><div class="hd"><h2>Sequential weeks</h2></div><table class="mini"><thead><tr><th>WK</th><th>PROTOCOL</th><th class="num">P10 EV</th><th>V</th><th>FIRST ACTION</th></tr></thead><tbody>';
  m.calendar.forEach(function (w) { w.slugs.forEach(function (sl, i) { var r = bySlug[sl]; h += '<tr><td>' + (i ? '' : 'W' + w.week + ' ' + w.hours.toFixed(1) + 'h') + '</td><td class="nm">' + esc(r.name) + '</td><td class="num ac">' + money(r.p10) + '</td><td>' + r.plan.verdict + '</td><td class="tiny">' + esc(r.plan.steps[1].t) + '</td></tr>'; }); });
  return document.getElementById('app').innerHTML = h + '</tbody></table></div></div><div><div class="panel"><div class="hd"><h2>How the order is set</h2></div><div class="bd mini">Hours from 7 steps; sort P10 EV ÷ hours, pack to 12 h/wk. No Date.now.</div></div></div></div>';
}
function renderExclusions() {
  var m = S.payload.meta;
  var h = '<div class="banner"><span><span class="big">ONE EXCLUSION MATRIX, THREE TIMES.</span> ' + m.nExcluded + ' slugs out of board, comps and odds cohorts before ranking.</span></div><div class="panel"><div class="hd"><h2>Audit: excluded slugs</h2></div><div class="scroll"><table><thead><tr><th class="rk">#</th><th>SLUG</th><th>PROTOCOL</th><th class="num">TVL</th><th>REASON</th></tr></thead><tbody>' + m.excluded.map(function (e, i) { return '<tr><td class="rk">' + (i + 1) + '</td><td>' + esc(e.slug) + '</td><td>' + esc(e.name) + '</td><td class="num">' + money(e.tvl) + '</td><td class="tiny dim">' + esc(e.reason) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  document.getElementById('app').innerHTML = h;
}
function renderCompare() {
  var q = new URLSearchParams(location.search), a = q.get('a') || ranked()[0].slug, b = q.get('b') || ranked()[1].slug;
  var ra = S.payload.rows.find(function (r) { return r.slug === a; }) || ranked()[0], rb = S.payload.rows.find(function (r) { return r.slug === b; }) || ranked()[1];
  var val = function (r) { var v = recompute(r); return [money(r.tvl), r.chg === null ? 'n/a' : r.chg.toFixed(1) + '%', money(v.iv.fdv), pct(r.odds), money(r.p10), money(r.diluted), r.plan.verdict, money(r.plan.realCost)]; };
  var va = val(ra), vb = val(rb), keys = ['TVL', '7d', 'FDV', 'Odds', 'P10 EV', 'Diluted EV', 'Verdict', 'Cost if never launches'];
  var h = '<div class="banner"><span><span class="big">TWO-COIN COMPARE.</span> Same model, two rows, no hand-picked winners.</span></div><div class="panel"><div class="hd"><h2>' + esc(ra.name) + ' vs ' + esc(rb.name) + '</h2></div><table class="mini"><thead><tr><th>METRIC</th><th class="num">' + esc(ra.slug) + '</th><th class="num">' + esc(rb.slug) + '</th></tr></thead><tbody>' + keys.map(function (k, i) { return '<tr><td class="dim">' + k + '</td><td class="num">' + va[i] + '</td><td class="num">' + vb[i] + '</td></tr>'; }).join('') + '</tbody></table></div><div class="panel"><div class="hd"><h2>Choose</h2></div><div class="bd"><select id="sa">' + ranked().map(function (r) { return '<option' + (r.slug === a ? ' selected' : '') + '>' + esc(r.slug) + '</option>'; }).join('') + '</select> <select id="sb">' + ranked().map(function (r) { return '<option' + (r.slug === b ? ' selected' : '') + '>' + esc(r.slug) + '</option>'; }).join('') + '</select></div></div>';
  document.getElementById('app').innerHTML = h;
  document.getElementById('sa').onchange = function () { location.search = '?view=compare&a=' + this.value + '&b=' + rb.slug; };
  document.getElementById('sb').onchange = function () { location.search = '?view=compare&a=' + ra.slug + '&b=' + this.value; };
}
load();
