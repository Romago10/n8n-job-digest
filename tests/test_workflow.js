const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = p => fs.readFileSync(path.join(__dirname, '..', 'workflow', p), 'utf8');
const score = read('scoring.js');
const email = read('email_template.js');
const workflow = JSON.parse(read('offline_demo.json'));
const run = (source, items = []) => new Function('$input', source)({ all: () => items });

test('offline example contains the same snippets and no live delivery nodes', () => {
  assert.equal(workflow.active, false);
  assert.equal(workflow.nodes[2].parameters.jsCode, score);
  assert.equal(workflow.nodes[3].parameters.jsCode, email);
  assert.deepEqual(workflow.nodes.map(n => n.type), [
    'n8n-nodes-base.manualTrigger', 'n8n-nodes-base.code',
    'n8n-nodes-base.code', 'n8n-nodes-base.code'
  ]);
  const ranked = run(score, run(workflow.nodes[1].parameters.jsCode));
  assert.equal(ranked.length, 2);
  assert.ok(ranked[0].json.score > ranked[1].json.score);
  assert.equal(ranked[0].json.title, 'Remote Data Analyst');
  const [digest] = run(email, ranked);
  assert.equal(digest.json.subject, 'Job Digest (2 roles)');
  assert.match(digest.json.html, /Remote Reporting Analyst/);
});

test('remote filtering, word matching, fallback de-duplication and score bounds', () => {
  const ranked = run(score, [
    { json: { title: 'Remote Maintenance', company: 'A', tags: 'unexpected' } },
    { json: { title: 'remote maintenance', company: 'a' } },
    { json: { title: 'Not eligible', location: 'On-site' } },
    { json: { title: 'Remote AI Analyst', tags: ['python', 'sql'], company: 'B' } },
    { json: { description: 'remote', company: 'C' } }
  ]);
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].json.title, 'Remote AI Analyst');
  assert.equal(ranked[1].json.score, 1);
  assert.ok(ranked.every(x => x.json.score >= 0 && x.json.score <= 10));
});

test('digest escapes untrusted fields and does not turn unsafe URLs into links', () => {
  const [digest] = run(email, [
    { json: { title: '<script>alert(1)</script>', company: 'A & B', score: 1, url: 'javascript:alert(1)' } },
    { json: { title: 'Safe', url: 'https://example.com/?a=1&b=2', score: 3 } }
  ]);
  assert.match(digest.json.html, /&lt;script&gt;/);
  assert.match(digest.json.html, /A &amp; B/);
  assert.doesNotMatch(digest.json.html, /<script>|javascript:/);
  assert.match(digest.json.html, /https:\/\/example\.com\/\?a=1&amp;b=2/);
});
