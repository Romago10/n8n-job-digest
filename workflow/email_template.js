// n8n Code node (Run Once for All Items).
const escapeHtml = value => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const items = $input.all();

const rows = items.map((item, i) => {
  const j = item.json;
  const title = escapeHtml(j.title || '(no title)');
  const rawUrl = String(j.url ?? '').trim();
  // Job data comes from external sources. Display only HTTP(S) links.
  const validUrl = /^https?:\/\/[^\s"'<>]+$/i.test(rawUrl);
  const role = validUrl ? `<a href="${escapeHtml(rawUrl)}">${title}</a>` : title;
  return `<tr>
    <td>${i + 1}</td>
    <td><strong>${escapeHtml(j.score)}/10</strong></td>
    <td>${role}</td>
    <td>${escapeHtml(j.company || '')}</td>
    <td>${escapeHtml(j.location || 'Remote')}</td>
  </tr>`;
}).join('');

const html = `
  <h2>Job Digest</h2>
  <table border="1" cellpadding="6" cellspacing="0">
    <thead><tr><th>#</th><th>Score</th><th>Role</th><th>Company</th><th>Location</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
`;

return [{ json: { subject: `Job Digest (${items.length} roles)`, html } }];
