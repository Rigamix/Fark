/* Every boss rule independent of enchantments can appear on a cursed seat.
 * Test the general pool here. tests/tavern-night.cjs covers the opening night. */
const v = {}, notes = {};

/* The live tell list, off RUNGS rather than off a hand-kept copy.
   IT WAS TIERS IN THE FIRST VERSION and TIERS carries no `tell` field, so the
   walk returned [] and `missing` was empty for the most vacuous reason there
   is. The census control below is the only thing that made that visible - the
   coverage key was reporting a clean pass over nothing at all. */
const tells = [];
try {
  (typeof RUNGS !== 'undefined' ? RUNGS : []).forEach(function (r) {
    if (r && r.tell && r.tell.id && tells.indexOf(r.tell.id) < 0) tells.push(r.tell.id);
  });
} catch (e) { notes._rungsErr = String(e).slice(0, 80); }

const pool = (typeof _SEAL_POOL !== 'undefined' ? _SEAL_POOL : []).slice();
const missing = tells.filter(function (id) { return id !== 'kindred' && pool.indexOf(id) < 0; });
notes._census = { tells: tells, tellCount: tells.length, pool: pool, poolCount: pool.length,
                  missing: missing };

/* CONTROL: the walk found tells at all. Without this, an empty list makes the
   coverage claim below true and meaningless. */
v.tellCensusFoundTells = tells.length >= 8;
v.allGearIndependentRulesAvailable = tells.length >= 8 && missing.length === 0;
v.noEnchantPrerequisite = !pool.includes('kindred') && !pool.includes('zero_hour');

/* CONTROL: membership is not reachability - drive the picker. */
const drawn = {};
try { for (let i = 0; i < 400; i++) { const r = _rollSealTell(); drawn[r] = (drawn[r] || 0) + 1; } }
catch (e) { notes._pickErr = String(e).slice(0, 80); }
notes._picker = { distinct: Object.keys(drawn).length, drawn: drawn };
v.pickerProducesEveryPooledRule = pool.every(function (id) { return drawn[id] > 0; });
/* and produces nothing else - the picker is bounded by the array */
v.pickerProducesNothingOutsideThePool = Object.keys(drawn).every(function (id) { return pool.indexOf(id) >= 0; });

for (const k of Object.keys(v)) { if (k[0] === '_') { notes[k] = v[k]; delete v[k]; } }
return { verdict: v, notes: notes };
