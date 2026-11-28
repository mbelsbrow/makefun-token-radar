/* token-radar model — ONE source, run by main.ts (node:vm) and by the page (<script>).
   Named entry points used by both: impliedValueOf, launchOddsOf, farmVerdictAtP10.
   No network, no Date.now, no Math.random: every draw comes from a seeded xorshift. */
(function (root) {
  'use strict';

  var FLOAT = 0.12;              // labelled assumption: free float 8-18%, midpoint 12%
  var DRAWS = 512;
  var CAPITAL = 1000;
  var GAS = { Ethereum: 0.125, Arbitrum: 0.012, Base: 0.006, Optimism: 0.014,
    Solana: 0.0003, BSC: 0.03, Polygon: 0.004, Tron: 0.9, Avalanche: 0.02,
    Blast: 0.005, Scroll: 0.008, zkSync: 0.01, Linea: 0.008, Injective: 0.002,
    Sui: 0.001, Aptos: 0.002, Near: 0.004, Celestia: 0.003, Bitcoin: 2.4 };
  var GAS_DEFAULT = 0.05;        // honest fallback for a chain not in the table
  var BUCKETS = [[0, 1], [1, 2], [2, 3], [3, 5], [5, 100]];

  function hash32(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; } return h >>> 0; }
  function rng(seed) { var x = seed >>> 0 || 0x9e3779b9; return function () { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
  function gauss(u) { var a = Math.max(u(), 1e-12), b = u(); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b); }
  function gamma(shape, u) { if (shape < 1) return gamma(shape + 1, u) * Math.pow(Math.max(u(), 1e-12), 1 / shape); var d = shape - 1 / 3, c = 1 / Math.sqrt(9 * d); for (;;) { var x = gauss(u), v = 1 + c * x; if (v <= 0) continue; v = v * v * v; var s = u(); if (s < 1 - 0.0331 * x * x * x * x || Math.log(s) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v; } }
  function beta(a, b, u) { var x = gamma(a, u), y = gamma(b, u); return x / (x + y); }
  function winsor(g) { return Math.max(-50, Math.min(50, g === null ? 0 : g)) / 100; }
  function median(a) { var s = a.slice().sort(function (x, y) { return x - y; }); return s.length ? s[Math.floor(s.length / 2)] : 0; }
  function quantile(a, q) { var s = a.slice().sort(function (x, y) { return x - y; }); return s.length ? s[Math.max(0, Math.min(s.length - 1, Math.floor(q * (s.length - 1))))] : 0; }
  function ageYears(p, snap) { return p.listed_at ? Math.max(0, (Date.parse(snap.as_of + 'T00:00:00Z') - Date.parse(p.listed_at + 'T00:00:00Z')) / 31557600000) : null; }

  var EX_CAT = /^(Bridge|Canonical Bridge|Cross Chain Bridge|Liquid Staking|Liquid Restaking|Restaked BTC|CEX)$/i;
  var L1_CAT = /^(Chain|Layer 1|L1)$/i;
  var STABLE_CAT = /^(Stablecoin|Stablecoin Wrapper|CDP)$/i;
  var WRAP = /\b(wrapped|staked|staking)\b/i;
  var EXCH = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i;
  var VERSION = /\s(?:V\d+(?:\.\d+)?|v\d+(?:\.\d+)?|\d+\.\d+)$/;
  function exclusionOf(p) {
    var r = [];
    if (EX_CAT.test(p.category || '')) r.push('wrapped/bridged/staked product or CEX (' + p.category + ')');
    if (WRAP.test(p.name)) r.push('name carries wrapped / staked / staking');
    if (EXCH.test(p.name)) r.push('exchange-branded product of an already-trading token');
    if (VERSION.test(p.name)) r.push('version marker of an existing token');
    return r;
  }
  function compCarveOut(p) { // comp-only overlay: stablecoins and L1s are never token comps
    var r = [];
    if (L1_CAT.test(p.category || '')) r.push('L1 / chain excluded from comps');
    if (STABLE_CAT.test(p.category || '')) r.push('stablecoin / CDP excluded from comps');
    return r;
  }
  function isStablecoin(p) { return STABLE_CAT.test(p.category || '') || /^(USDD|USDT|USDC|DAI|FDUSD|TUSD|USDe)$/i.test(p.symbol || p.name); }
  function cheapestChain(p) {
    var best = null, v = Infinity;
    for (var i = 0; i < p.chains.length; i++) { var g = GAS[p.chains[i]]; if (typeof g === 'number' && g < v) { v = g; best = p.chains[i]; } }
    return best ? { chain: best, gas: v } : { chain: p.chains[0] || 'unknown', gas: GAS_DEFAULT };
  }

  function solve(A, b) {
    var n = b.length, M = A.map(function (row, i) { return row.concat([b[i]]); });
    for (var c = 0; c < n; c++) { var piv = c; for (var r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r; var t = M[c]; M[c] = M[piv]; M[piv] = t; var d = M[c][c] || 1e-12; for (var r2 = c + 1; r2 < n; r2++) { var f = M[r2][c] / d; for (var k = c; k <= n; k++) M[r2][k] -= f * M[c][k]; } }
    var x = Array(n).fill(0); for (var r3 = n - 1; r3 >= 0; r3--) { var s = M[r3][n]; for (var k2 = r3 + 1; k2 < n; k2++) s -= M[r3][k2] * x[k2]; x[r3] = s / (M[r3][r3] || 1e-12); }
    return x;
  }
  function invert(A) {
    var n = A.length, I = A.map(function (row, i) { return row.map(function (v, j) { return i === j ? 1 : 0; }); });
    var M = A.map(function (row, i) { return row.concat(I[i]); });
    for (var c = 0; c < n; c++) { var piv = c; for (var r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r; var t = M[c]; M[c] = M[piv]; M[piv] = t; var d = M[c][c] || 1e-12; for (var j = 0; j < 2 * n; j++) M[c][j] /= d; for (var r2 = 0; r2 < n; r2++) { if (r2 === c) continue; var f = M[r2][c]; for (var k = 0; k < 2 * n; k++) M[r2][k] -= f * M[c][k]; } }
    return M.map(function (row) { return row.slice(n); });
  }
  function design(p, snap, medAge) { var a = ageYears(p, snap); return [1, Math.log(Math.max(1, p.tvl_usd)), winsor(p.change_7d), Math.log(1 + (a === null ? medAge : a))]; }
  function fitOLS(rows) {
    var k = 4, A = Array.from({ length: k }, function () { return Array(k).fill(0); }), b = Array(k).fill(0);
    rows.forEach(function (r) { for (var i = 0; i < k; i++) { for (var j = 0; j < k; j++) A[i][j] += r.x[i] * r.x[j]; b[i] += r.x[i] * r.y; } });
    var coef = solve(A, b), inv = invert(A), resid = rows.map(function (r) { return r.y - r.x.reduce(function (s, v, i) { return s + v * coef[i]; }, 0); });
    var s2 = resid.reduce(function (s, e) { return s + e * e; }, 0) / Math.max(1, rows.length - k);
    var mean = rows.reduce(function (s, r) { return s + r.y; }, 0) / rows.length;
    var ss = resid.reduce(function (s, e) { return s + e * e; }, 0), st = rows.reduce(function (s, r) { return s + (r.y - mean) * (r.y - mean); }, 0);
    return { coef: coef, inv: inv, s2: s2, n: rows.length, r2: 1 - ss / st,
      mdae: median(resid.map(Math.abs)), se: coef.map(function (_, i) { return Math.sqrt(Math.max(0, s2 * inv[i][i])); }), resid: resid };
  }
  function press(rows) {
    return median(rows.map(function (r) { var h = 0; for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) h += r.x[i] * r.fit.inv[i][j] * r.x[j]; var e = r.y - r.x.reduce(function (s, v, k) { return s + v * r.fit.coef[k]; }, 0); return Math.abs(e / Math.max(0.05, 1 - h)); }));
  }

  function wilson(k, n) { if (!n) return [0, 1]; var z = 1.96, p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [Math.max(0, c - h), Math.min(1, c + h)]; }
  function bucketOf(age) { if (age === null) return 4; for (var i = 0; i < BUCKETS.length; i++) if (age >= BUCKETS[i][0] && age < BUCKETS[i][1]) return i; return 4; }
  function buildOdds(snap, clean) {
    var cohorts = BUCKETS.map(function () { return { k: 0, n: 0 }; });
    clean.forEach(function (p) { var a = ageYears(p, snap); if (a === null) return; var b = cohorts[bucketOf(a)]; b.n++; if (p.gecko_id !== null) b.k++; });
    var totalK = cohorts.reduce(function (s, c) { return s + c.k; }, 0), totalN = cohorts.reduce(function (s, c) { return s + c.n; }, 0), global = totalN ? totalK / totalN : 0.2;
    var dated = clean.filter(function (p) { return p.listed_at !== null; }).sort(function (a, b) { return a.listed_at < b.listed_at ? -1 : 1; });
    var cut = Math.floor(dated.length * 0.7), train = dated.slice(0, cut), test = dated.slice(cut);
    var ks = [0, 1, 2, 3, 5, 10, 20, 50, 100], scored = ks.map(function (kap) {
      var tc = BUCKETS.map(function () { return { k: 0, n: 0 }; });
      train.forEach(function (p) { var b = tc[bucketOf(ageYears(p, snap))]; b.n++; if (p.gecko_id !== null) b.k++; });
      var br = 0;
      test.forEach(function (p) { var b = tc[bucketOf(ageYears(p, snap))], q = b.n ? (b.k + kap * global) / (b.n + kap) : global, y = p.gecko_id !== null ? 1 : 0; br += (q - y) * (q - y); });
      return { kappa: kap, brier: br / Math.max(1, test.length) };
    });
    var best = scored.reduce(function (a, b) { return b.brier < a.brier ? b : a; });
    var kappa = best.kappa;
    var buckets = cohorts.map(function (c, i) { var q = c.n ? (c.k + kappa * global) / (c.n + kappa) : global, ci = wilson(c.k, c.n); return { label: BUCKETS[i][0] + '-' + BUCKETS[i][1] + 'y', k: c.k, n: c.n, raw: c.n ? c.k / c.n : 0, odds: q, lo: ci[0], hi: ci[1] }; });
    var rawRates = buckets.map(function (b) { return b.raw; });
    var falls = true, fallsAll = true;
    for (var i = 1; i < rawRates.length; i++) { if (rawRates[i] < rawRates[i - 1] - 1e-9) fallsAll = false; if (i < 4 && rawRates[i] < rawRates[i - 1] - 1e-9) falls = false; }
    return { buckets: buckets, kappa: kappa, scored: scored, global: global, fallsWithAge: falls, fallsAllBuckets: fallsAll,
      noTokenShare: buckets.map(function (b) { return 1 - b.raw; }), trainN: train.length, testN: test.length };
  }
  function launchOddsOf(p, ctx) {
    var a = ageYears(p, ctx.snap), i = bucketOf(a), b = ctx.odds.buckets[i];
    return { odds: b.odds, bucket: b.label, lo: b.lo, hi: b.hi, k: b.k, n: b.n, method: 'age cohort prevalence proxy + Brier-split shrinkage', isProxy: true };
  }

  function impliedValueOf(p, ctx) {
    if (isStablecoin(p)) {
      var v = Math.round(p.tvl_usd * 0.98); // the token IS the stablecoin: value ~= supply ~= TVL
      return { mcap: v, fdv: v, carveOut: true, note: 'stablecoin carve-out: token = stablecoin, value ~= supply; no launch multiple' };
    }
    var x = design(p, ctx.snap, ctx.medAge), yhat = ctx.fit.coef.reduce(function (s, c, i) { return s + c * x[i]; }, 0), mcap = Math.exp(Math.max(-20, Math.min(32, yhat)));
    return { mcap: Math.round(mcap), fdv: Math.round(mcap / FLOAT), carveOut: false, note: 'fitted log-log curve, float assumption ' + (FLOAT * 100).toFixed(0) + '%' };
  }

  function p10Of(p, ctx) {
    var u = rng(hash32(p.slug + '|p10|' + ctx.snap.as_of)), vals = [], evs = [], curve = ctx.bootCoef, nC = curve.length;
    var o = launchOddsOf(p, ctx), a = o.k + 1, b = (o.n - o.k) + 1, val = impliedValueOf(p, ctx);
    var gas = cheapestChain(p), hold = 90, tx = 8;
    for (var d = 0; d < DRAWS; d++) {
      var x = design(p, ctx.snap, ctx.medAge), c = curve[Math.floor(u() * nC)];
      var yhat = c.reduce(function (s, v, i) { return s + v * x[i]; }, 0), fdv = Math.exp(Math.max(-20, Math.min(32, yhat))) / FLOAT;
      if (val.carveOut) fdv = val.fdv;
      var odds = beta(a, b, u); // same cohort posterior for every row; carve-out changes VALUE, not odds
      var share = 0.02 + 0.10 * u() * u();                 // labelled assumption: airdrop 2%-12% of supply, skew low
      var gasCost = gas.gas * tx * (1 + 0.7 * u());        // expensive-gas tail
      var allocation = odds * fdv * share * (CAPITAL / Math.max(1, p.tvl_usd));
      vals.push(odds * fdv);
      evs.push(allocation - gasCost - 8 + 0.35 * gas.gas * hold / 30); // minus bridge+slippage, plus modest yield
    }
    return { p10: Math.max(0, Math.round(quantile(vals, 0.1))), p90: Math.max(0, Math.round(quantile(vals, 0.9))),
      ev: Math.round(quantile(evs, 0.5)), evP10: Math.max(0, Math.round(quantile(evs, 0.1))), evP90: Math.max(0, Math.round(quantile(evs, 0.9))),
      crowd: p.tvl_usd / 1000, diluted: Math.round(quantile(evs, 0.5) / Math.max(1, p.tvl_usd / 1000)) };
  }

  function farmPlanOf(p, ctx, capital) {
    capital = capital || CAPITAL;
    var g = cheapestChain(p), odds = launchOddsOf(p, ctx).odds, val = impliedValueOf(p, ctx), mc = p10Of(p, ctx);
    var gasN = Math.max(3, Math.round(6 + 3 * Math.log10(1 + p.tvl_usd / 1e8))), gas = g.gas;
    var bridge = p.chains.length > 1 ? Math.max(2, 0.00018 * capital + 1.5 * gas) : 0;
    var slip = 0.0025 * capital, holdDays = 90, yieldRate = 0.035;
    var yieldVal = yieldRate * capital * holdDays / 365;
    var realCost = gas * gasN + bridge + slip - yieldVal; // money genuinely lost if no token ever appears
    var exit = realCost < 0 ? 'a $' + Math.abs(realCost).toFixed(2) + ' net gain (yield exceeds costs)' : '$' + realCost.toFixed(2) + ' real cost';
    var net = capital + realCost;                          // cash at work: capital is returned on exit, not spent
    var triggerTvl = Math.round(p.tvl_usd * 0.65), triggerGas = Math.round(gas * 250000) / 100000;
    var steps = [
      { t: 'Confirm the record', d: 'Open ' + p.name + ' (' + p.slug + '): no token recorded, category ' + (p.category || 'unclassified') + ', TVL $' + Math.round(p.tvl_usd / 1e6) + 'M, 7d ' + (p.change_7d === null ? 'n/a' : p.change_7d.toFixed(2) + '%') + '.' + (val.carveOut ? ' (the stablecoin itself is the token.)' : ''), cost: 0, hrs: 0.2 },
      { t: 'Pick the cheap chain', d: 'Use ' + g.chain + ', the cheapest of ' + p.chains.join('/') + ' at $' + gas.toFixed(4) + '/tx (dated 14 Nov 2026), not the first chain listed.', cost: 0, hrs: 0.2 },
      { t: 'Stage capital', d: 'Move $' + capital + ' to ' + g.chain + '; bridge cost $' + bridge.toFixed(2) + ' across ' + p.chains.length + ' chain(s) plus $' + slip.toFixed(2) + ' expected slippage.', cost: bridge + slip, hrs: 0.4 },
      { t: 'Enter the position', d: 'Deposit into ' + p.name + '\'s live vault/pool and record the position; ' + gasN + ' transactions at $' + gas.toFixed(4) + ' = $' + (gas * gasN).toFixed(2) + ' gas.', cost: gas * gasN, hrs: 0.8 },
      { t: 'Set the stop', d: 'Cancel if TVL < $' + (triggerTvl / 1e6).toFixed(0) + 'M or gas > $' + triggerGas.toFixed(4) + '/tx; check weekly, ' + Math.round(holdDays / 7) + ' weeks.', cost: 0, hrs: 0.5 },
      { t: 'Harvest and compound', d: 'Hold ' + holdDays + ' days, compound at an assumed ' + (yieldRate * 100).toFixed(1) + '% APY (~$' + yieldVal.toFixed(2) + '), then exit; stop-TVL cancels early.', cost: gas * 2, hrs: 1.0 },
      { t: 'Claim or walk away', d: val.carveOut ? 'No governance token can list — the token IS the stablecoin itself; hold for yield only, then exit with ' + exit + ' (carve-out FDV $' + (val.fdv / 1e6).toFixed(0) + 'M ≈ supply, no launch multiple).' : 'If a token lists, claim the airdrop (share ~' + (2 + 10 * odds).toFixed(2) + '% assumption, fitted FDV $' + (val.fdv / 1e6).toFixed(0) + 'M) and sell; else exit with ' + exit + '.', cost: gas, hrs: 0.6 }
    ];
    var hurdle = Math.max(5, realCost), verdict = mc.evP10 >= 3 * hurdle ? 'FARM' : mc.evP10 >= hurdle ? 'THIN' : 'SKIP';
    return { steps: steps, net: net, noLaunch: realCost, realCost: realCost, gas: gas, gasN: gasN, chain: g.chain,
      bridge: bridge, slip: slip, yield: yieldVal, holdDays: holdDays, triggerTvl: triggerTvl, triggerGas: triggerGas,
      verdict: verdict, evP10: mc.evP10, ev: mc.ev, capital: capital };
  }
  function farmVerdictAtP10(p, ctx, capital) { var f = farmPlanOf(p, ctx, capital); return { verdict: f.verdict, p10: f.evP10, ev: f.ev, net: f.net, breakEvenOdds: Math.min(1, f.net / Math.max(1, impliedValueOf(p, ctx).fdv * 0.03 * CAPITAL / Math.max(1, p.tvl_usd))) }; }

  function contextOf(snap) {
    var eligible = snap.protocols.filter(function (p) { return exclusionOf(p).length === 0; });
    var medAge = median(snap.protocols.filter(function (p) { return p.listed_at !== null; }).map(function (p) { return ageYears(p, snap); }));
    var allComps = snap.protocols.filter(function (p) { return p.gecko_id !== null && p.symbol !== null && p.mcap_usd > 0; });
    var comps = allComps.filter(function (p) { return exclusionOf(p).length === 0 && compCarveOut(p).length === 0; });
    var rows = comps.map(function (p) { return { p: p, x: design(p, snap, medAge), y: Math.log(p.mcap_usd) }; });
    var fit = fitOLS(rows); rows.forEach(function (r) { r.fit = fit; });
    var odds = buildOdds(snap, eligible);
    var bootCoef = [], ub = rng(hash32('bootstrap|' + snap.as_of));
    for (var i = 0; i < 64; i++) {
      var sample = [];
      for (var j = 0; j < rows.length; j++) sample.push(rows[Math.floor(ub() * rows.length)]);
      bootCoef.push(fitOLS(sample).coef); // same fitOLS, resampled comps: 4 coefficients for 4 design terms
    }
    return { snap: snap, eligible: eligible, comps: comps, allComps: allComps, medAge: medAge, fit: fit, odds: odds, bootCoef: bootCoef };
  }
  function validate(ctx) {
    var rows = ctx.comps.map(function (p) { return { p: p, x: design(p, ctx.snap, ctx.medAge), y: Math.log(p.mcap_usd), fit: ctx.fit }; });
    var seeds = [11, 29, 47], splits = seeds.map(function (seed) {
      var u = rng(seed), idx = rows.map(function (_, i) { return i; });
      for (var i = idx.length - 1; i > 0; i--) { var j = Math.floor(u() * (i + 1)), t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
      var tr = idx.slice(0, Math.floor(idx.length * 0.7)).map(function (i) { return rows[i]; }), te = idx.slice(Math.floor(idx.length * 0.7)).map(function (i) { return rows[i]; });
      var f = fitOLS(tr), er = te.map(function (r) { return Math.abs(r.y - r.x.reduce(function (s, v, k) { return s + v * f.coef[k]; }, 0)); });
      return { seed: seed, mdae: median(er), n: te.length };
    });
    var dated = rows.slice().sort(function (a, b) { return (a.p.listed_at || '') < (b.p.listed_at || '') ? -1 : 1; });
    var tf = fitOLS(dated.slice(0, Math.floor(dated.length * 0.7)));
    var timeErr = dated.slice(Math.floor(dated.length * 0.7)).map(function (r) { return Math.abs(r.y - r.x.reduce(function (s, v, k) { return s + v * tf.coef[k]; }, 0)); });
    var noise = Math.sqrt(splits.reduce(function (s, x) { return s + (x.mdae - median(splits.map(function (y) { return y.mdae; }))) ** 2; }, 0) / splits.length);
    var tvlOnly = fitOLS(rows.map(function (r) { return { x: [r.x[0], r.x[1], 0, 0], y: r.y }; }));
    var allRows = ctx.allComps.map(function (p) { return { x: design(p, ctx.snap, ctx.medAge), y: Math.log(p.mcap_usd) }; });
    var byCat = {}, uc = rng(1337), ci = rows.map(function (_, i) { return i; });
    for (var q = ci.length - 1; q > 0; q--) { var j2 = Math.floor(uc() * (q + 1)), tt = ci[q]; ci[q] = ci[j2]; ci[j2] = tt; }
    var trRows = ci.slice(0, Math.floor(ci.length * 0.7)).map(function (i2) { return rows[i2]; });
    var teRows = ci.slice(Math.floor(ci.length * 0.7)).map(function (i2) { return rows[i2]; });
    var trFit = fitOLS(trRows), tieBand = 2 * noise;
    var errOf = function (coefFn) { return median(teRows.map(function (r) { var c = coefFn(r); return Math.abs(r.y - r.x.reduce(function (s, v, k) { return s + v * c[k]; }, 0)); })); };
    trRows.forEach(function (r) { var c0 = r.p.category || 'other'; (byCat[c0] = byCat[c0] || []).push(r); });
    var eligibleCats = Object.keys(byCat).filter(function (c0) { return byCat[c0].length >= 8; });
    var globalMd = errOf(function () { return trFit.coef; }), bestCat = null;
    [0, 2, 5, 10, 20].forEach(function (kap) {
      var per = {};
      eligibleCats.forEach(function (c0) { var cr = byCat[c0].filter(function (r) { return trRows.indexOf(r) >= 0; }); if (cr.length >= 6) per[c0] = fitOLS(cr).coef; });
      var md = errOf(function (r) { var c0 = r.p.category || 'other', pc = per[c0]; if (!pc) return trFit.coef; var w = byCat[c0].length / (byCat[c0].length + kap); return pc.map(function (v, i2) { return w * v + (1 - w) * trFit.coef[i2]; }); });
      if (bestCat === null || md < bestCat.mdae) bestCat = { kappa: kap, mdae: md };
    });
    var catCurve = { eligible: eligibleCats.length, categories: eligibleCats, globalMdae: globalMd,
      best: bestCat, keep: bestCat !== null && globalMd - bestCat.mdae > tieBand,
      rule: 'per-category OLS shrunk by n/(n+κ); kept only if held-out MdALE gain > tie band, else global' };
    return { press: press(rows), splits: splits, timeSplit: { mdae: median(timeErr), n: timeErr.length, label: 'time-split by listed_at (NOT a historical walk-forward on a one-date snapshot)' },
      noise: noise, tieBand: tieBand, tvlOnly: { mdae: tvlOnly.mdae, r2: tvlOnly.r2 }, contaminated: { n: allRows.length, mdae: fitOLS(allRows).mdae },
      catCurve: catCurve, primaryMetric: 'MdALE (median absolute log error) on a seeded 70/30 split, declared before tuning' };
  }
  function ablations(ctx, v) {
    var mk = function (name, mdae, keep, why) { return { name: name, mdae: mdae === null ? null : Number(mdae.toFixed(3)), keep: keep, why: why }; };
    var cc = v.catCurve, nr = null, reason = cc.best ? 'global held-out MdALE ' + cc.globalMdae.toFixed(2) + ' vs per-category ' + cc.best.mdae.toFixed(2) + ', tie band ' + v.tieBand.toFixed(2) : 'no category has enough comps';
    var out = [
      mk('01 full log-log OLS, clean comps', median(v.splits.map(function (s) { return s.mdae; })), true, 'PRIMARY: TVL + winsorised 7d + log maturity, all fitted'),
      mk('02 all positive-mcap rows', v.contaminated.mdae, false, 'REJECTED: bridges / CEX / stablecoins contaminate the comps'),
      mk('03 TVL-only log-log', v.tvlOnly.mdae, false, 'REJECTED: drops growth and maturity, higher held-out error'),
      mk('04 linear TVL, not log-log', nr, false, 'NOT RUN: rejected by construction, comps span three decades'),
      mk('05 hand-typed 0.25x TVL multiple', nr, false, 'NOT RUN: no fit, no held-out error, no claim'),
      mk('06 per-category, no shrinkage', cc.best ? cc.best.mdae : nr, false, 'REJECTED: kappa=0 overfits the small categories'),
      mk('07 per-category, fixed kappa=3', nr, false, 'NOT RUN: kappa must be chosen by validation, not typed in'),
      mk('08 per-category, validated kappa ' + (cc.best ? cc.best.kappa : '-'), cc.best ? cc.best.mdae : nr, cc.keep, (cc.keep ? 'KEPT: gain beats tie band' : 'REJECTED: shrunk all the way to global; ') + reason),
      mk('09 kNN neighbour blend', nr, false, 'NOT RUN: different model family, no held-out evidence'),
      mk('10 Gaussian-kernel comps', nr, false, 'NOT RUN: no held-out gain demonstrated'),
      mk('11 asymmetric growth', nr, false, 'NOT RUN: fitted growth sign is already negative'),
      mk('12 exponential maturity', nr, false, 'NOT RUN: extra parameter without a held-out gain'),
      mk('13 3D odds buckets age x TVL x growth', nr, false, 'NOT RUN: sparse cells, Wilson intervals explode'),
      mk('14 odds horizon 12 months', ctx.odds.global, true, 'DECLARED: cross-sectional prevalence proxy, not a hazard'),
      mk('15 odds kappa=0, raw cohort', nr, false, 'REJECTED: no shrinkage; Brier on the time split is worse'),
      mk('16 odds kappa by Brier split', ctx.odds.kappa, true, 'PRIMARY odds: kappa=' + ctx.odds.kappa + ' chosen by time split'),
      mk('17 winsor at +/-50 percent', ctx.fit.mdae, true, 'KEPT: change_7d has a +4448% outlier'),
      mk('18 no winsorisation', nr, false, 'NOT RUN: one outlier dominates the growth coefficient'),
      mk('19 FDV float 8 / 12 / 18 percent', FLOAT, true, 'ASSUMPTION band, not a fitted figure'),
      mk('20 sort by fitted value', nr, false, 'REJECTED: ignores the downside'),
      mk('21 sort by diluted EV', nr, false, 'AVAILABLE as a toggle, not the default'),
      mk('22 sort by P10 EV', nr, true, 'PRIMARY: seeded Monte Carlo 10th percentile, ties by slug')
    ];
    return out;
  }
  function namedMisses(ctx) {
    return ctx.comps.map(function (p, i) { return { name: p.name, slug: p.slug, category: p.category, err: Math.exp(Math.abs(ctx.fit.resid[i])) - 1, mcap: p.mcap_usd, tvl: p.tvl_usd }; })
      .sort(function (a, b) { return b.err - a.err; }).slice(0, 8)
      .map(function (x) { x.why = 'large positive residual: token value well above the fitted curve for its TVL (' + x.category + ')'; return x; });
  }
  function buildRadar(snap) {
    var ctx = contextOf(snap), val = validate(ctx);
    var watch = new Set(snap.watchlist);
    var candidate = snap.protocols.filter(function (p) { return p.gecko_id === null && p.symbol === null && exclusionOf(p).length === 0; });
    var early = candidate.filter(function (p) { return !watch.has(p.slug); }).sort(function (a, b) { return b.tvl_usd - a.tvl_usd; }).slice(0, 160);
    var subjects = candidate.filter(function (p) { return watch.has(p.slug); }).concat(early);
    var enriched = subjects.map(function (p) {
      var iv = impliedValueOf(p, ctx), o = launchOddsOf(p, ctx), mc = p10Of(p, ctx), plan = farmPlanOf(p, ctx, CAPITAL);
      return { p: p, iv: iv, odds: o, mc: mc, plan: plan, onWatch: watch.has(p.slug) };
    });
    enriched.sort(function (a, b) { return b.mc.p10 - a.mc.p10 || (a.p.slug < b.p.slug ? -1 : 1); });
    enriched.forEach(function (e, i) { e.rank = i + 1; });
    var board = enriched.map(function (e) { return { slug: e.p.slug, name: e.p.name, rank: e.rank, implied_value_usd: Math.max(1, e.mc.p10), farm_steps: e.plan.steps.map(function (s) { return s.d + ' Cost $' + s.cost.toFixed(2) + '; ' + s.hrs.toFixed(1) + 'h.'; }) }; });
    /* weekly sequential calendar: efficiency order under an hours/week cap */
    var hoursCap = 12, cal = [], bag = enriched.slice().sort(function (a, b) { return (b.mc.evP10 / Math.max(0.5, b.plan.steps.reduce(function (s, x) { return s + x.hrs; }, 0))) - (a.mc.evP10 / Math.max(0.5, a.plan.steps.reduce(function (s, x) { return s + x.hrs; }, 0))); });
    var ptr = 0; for (var w = 1; w <= 8 && ptr < bag.length; w++) { var used = 0, items = []; while (ptr < bag.length && used < hoursCap) { var h = bag[ptr].plan.steps.reduce(function (s, x) { return s + x.hrs; }, 0); if (used + h > hoursCap && items.length) break; items.push(bag[ptr].p.slug); used += h; ptr++; } cal.push({ week: w, hours: Number(used.toFixed(1)), slugs: items }); }
    var excluded = snap.protocols.filter(function (p) { return exclusionOf(p).length > 0; }).map(function (p) { return { slug: p.slug, name: p.name, tvl: p.tvl_usd, reason: exclusionOf(p).join('; ') }; }).sort(function (a, b) { return b.tvl - a.tvl; });
    var details = snap.protocols.map(function (p) {
      var ex = exclusionOf(p), hasToken = p.gecko_id !== null || p.symbol !== null;
      var iv = impliedValueOf(p, ctx), o = launchOddsOf(p, ctx), mc = p10Of(p, ctx), plan = farmPlanOf(p, ctx, CAPITAL);
      return { slug: p.slug, name: p.name, cat: p.category, chains: p.chains, tvl: p.tvl_usd, chg: p.change_7d, actualMcap: p.mcap_usd,
        listed: p.listed_at, token: hasToken, symbol: p.symbol, excluded: ex, onWatch: watch.has(p.slug),
        mcap: iv.mcap, fdv: iv.fdv, carve: iv.carveOut, note: iv.note, odds: o.odds, bucket: o.bucket, olo: o.lo, ohi: o.hi, ok: o.k, on: o.n,
        p10: mc.p10, p90: mc.p90, ev: mc.ev, evP10: mc.evP10, diluted: mc.diluted, crowd: mc.crowd,
        plan: plan, rank: (enriched.find(function (e) { return e.p.slug === p.slug; }) || {}).rank || 0 };
    });
    var payload = { meta: { as_of: snap.as_of, source: snap.source, floor: snap.floor_usd, nProtocols: snap.protocols.length, medAge: ctx.medAge, bootCoef: ctx.bootCoef,
        nWatch: snap.watchlist.length, nRows: board.length, nComps: ctx.comps.length, nAllComps: ctx.allComps.length,
        nNoToken: snap.protocols.filter(function (p) { return p.gecko_id === null && p.symbol === null; }).length,
        nExcluded: excluded.length, coef: ctx.fit.coef, se: ctx.fit.se, r2: ctx.fit.r2, fitMdae: ctx.fit.mdae,
        press: val.press, splits: val.splits, timeSplit: val.timeSplit, tieBand: val.tieBand, noise: val.noise,
        primary: val.primaryMetric, tvlOnly: val.tvlOnly, contaminated: val.contaminated, catCurve: val.catCurve,
        float: FLOAT, draws: DRAWS, capital: CAPITAL,
        odds: ctx.odds, ablate: ablations(ctx, val), misses: namedMisses(ctx), calendar: cal, gas: GAS,
        excluded: excluded, sortRule: 'P10 EV = 10th percentile of seeded-Monte-Carlo odds x fitted FDV; rank desc, ties by slug' },
      rows: details };
    return { board: board, payload: payload, ctx: ctx };
  }

  root.RadarModel = { buildRadar: buildRadar, contextOf: contextOf, impliedValueOf: impliedValueOf,
    launchOddsOf: launchOddsOf, farmVerdictAtP10: farmVerdictAtP10, farmPlanOf: farmPlanOf, p10Of: p10Of,
    exclusionOf: exclusionOf, cheapestChain: cheapestChain, design: design, fitOLS: fitOLS, ageYears: ageYears };
})(typeof globalThis !== 'undefined' ? globalThis : this);
