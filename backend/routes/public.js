const router = require('express').Router();
const { db } = require('../db');

// GET /api/public/site — all settings + all visible sections + their content
router.get('/site', (req, res) => {
  // Settings
  const rows = db.prepare('SELECT key,value FROM site_settings').all();
  const settings = Object.fromEntries(rows.map(r => [r.key, r.value]));

  // Visible sections ordered by position
  const sections = db.prepare(
    "SELECT * FROM page_sections WHERE is_visible=1 ORDER BY position ASC"
  ).all().map(sec => {
    sec.config = JSON.parse(sec.config || '{}');

    if (sec.type === 'projects') {
      sec.items = db.prepare(`
        SELECT id,title,domain,slug,short_desc,tech_stack,demo_link,github_link,blog_url,status,created_at
        FROM projects WHERE section_id=? AND status='published' ORDER BY created_at DESC
      `).all(sec.id).map(p => ({ ...p, tech_stack: JSON.parse(p.tech_stack||'[]') }));
    }
    else if (sec.type === 'contact') {
      sec.items = db.prepare(
        'SELECT * FROM contact_items WHERE section_id=? ORDER BY position ASC'
      ).all(sec.id);
    }
    else {
      // achievements, experience, skills, custom
      sec.items = db.prepare(
        'SELECT * FROM section_cards WHERE section_id=? AND is_visible=1 ORDER BY position ASC'
      ).all(sec.id).map(c => ({ ...c, tags: JSON.parse(c.tags||'[]') }));
    }
    return sec;
  });

  res.json({ settings, sections });
});

// GET /api/public/domains
router.get('/domains', (req, res) => {
  const rows = db.prepare("SELECT DISTINCT domain FROM projects WHERE status='published' ORDER BY domain").all();
  res.json(['All', ...rows.map(r => r.domain)]);
});

// GET /api/public/projects — with optional ?domain=
router.get('/projects', (req, res) => {
  const { domain } = req.query;
  let q = "SELECT * FROM projects WHERE status='published'";
  const params = [];
  if (domain && domain !== 'All') { q += ' AND domain=?'; params.push(domain); }
  q += ' ORDER BY created_at DESC';
  const projects = db.prepare(q).all(...params).map(p => ({ ...p, tech_stack: JSON.parse(p.tech_stack||'[]') }));
  res.json(projects);
});

module.exports = router;
