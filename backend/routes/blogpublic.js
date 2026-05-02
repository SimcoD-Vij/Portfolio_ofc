const router = require('express').Router();
const { db } = require('../db');

// GET /api/blog/list — all published blogs (for blog site homepage)
router.get('/list', (req, res) => {
  const rows = db.prepare(`
    SELECT p.id,p.title,p.domain,p.slug,p.short_desc,p.tech_stack,p.created_at,
           b.id as blog_id, b.problem, b.result
    FROM projects p JOIN blogs b ON b.project_id=p.id
    WHERE p.status='published' AND b.is_public=1
    ORDER BY p.created_at DESC
  `).all().map(r => ({ ...r, tech_stack: JSON.parse(r.tech_stack||'[]') }));
  res.json(rows);
});

// GET /api/blog/:slug — single case study
router.get('/:slug', (req, res) => {
  const row = db.prepare(`
    SELECT p.title,p.domain,p.slug,p.tech_stack,p.demo_link,p.github_link,p.created_at,
           b.id as blog_id,b.problem,b.approach,b.tech_detail,b.challenges,b.mistakes,b.result,b.learnings
    FROM projects p JOIN blogs b ON b.project_id=p.id
    WHERE p.slug=? AND p.status='published' AND b.is_public=1
  `).get(req.params.slug);
  if (!row) return res.status(404).json({ error: 'Not found' });
  row.tech_stack = JSON.parse(row.tech_stack||'[]');
  row.sections = db.prepare(
    'SELECT label,content,position FROM blog_sections WHERE blog_id=? ORDER BY position ASC'
  ).all(row.blog_id);
  res.json(row);
});

module.exports = router;
