// n8n Code node (Run Once for All Items).
// Edit these terms and the limit to adapt the ranking to your own search.
const SKILLS = 'sql,python,excel,tableau,power bi,automation,n8n,github,etl'
  .split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
const BONUS_TERMS = ['remote', 'analyst', 'automation', 'ai'];
const TOP_N = 20;

const normalize = value => String(value ?? '').trim().toLowerCase();
const words = value => normalize(value).match(/[a-z0-9]+/g) ?? [];
function containsTerm(text, term) {
  const haystack = ' ' + words(text).join(' ') + ' ';
  const needle = words(term).join(' ');
  return Boolean(needle) && haystack.includes(' ' + needle + ' ');
}

function scoreJob(job) {
  const tags = Array.isArray(job.tags) ? job.tags : [];
  const text = [job.title, job.company, job.description, job.location, ...tags]
    .filter(Boolean).join(' ');
  const matches = SKILLS.filter(term => containsTerm(text, term)).length;
  const coverage = matches / Math.max(SKILLS.length, 1);
  const bonus = BONUS_TERMS.filter(term => containsTerm(text, term)).length * 0.5;
  return Math.min(10, Math.round(coverage * 10 + bonus));
}

// De-duplicate within this run using URL, or title/company when URL is absent.
const seen = new Set();
const results = [];
for (const item of $input.all()) {
  const job = item.json;
  if (!job || typeof job !== 'object' || !normalize(job.title)) continue;
  const text = [job.title, job.description, job.location].filter(Boolean).join(' ');
  // Keyword-based remote filter; manually confirm actual eligibility.
  if (!containsTerm(text, 'remote')) continue;
  const url = String(job.url ?? '').trim();
  const key = url ? 'url:' + url : 'role:' + normalize(job.title) + '::' + normalize(job.company);
  if (seen.has(key)) continue;
  seen.add(key);
  results.push({ json: { ...job, score: scoreJob(job) } });
}

return results.sort((a, b) => b.json.score - a.json.score).slice(0, TOP_N);
