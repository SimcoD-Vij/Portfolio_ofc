const router = require('express').Router();
const slugify = require('slugify');
const multer = require('multer');
const path = require('path');
const { db, UPLOADS_DIR } = require('../db');
const auth = require('../middleware/auth');

router.use(auth);

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOADS_DIR),
  filename: (_, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/\s+/g,'-')}`)
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// ── Site Settings ─────────────────────────────────────────────────────────────
router.get('/settings', (_, res) => {
  const rows = db.prepare('SELECT key,value FROM site_settings').all();
  res.json(Object.fromEntries(rows.map(r => [r.key, r.value])));
});

router.put('/settings', (req, res) => {
  const upsert = db.prepare('INSERT OR REPLACE INTO site_settings (key,value) VALUES (?,?)');
  const upsertAll = db.transaction(data => {
    for (const [k,v] of Object.entries(data)) upsert.run(k, v ?? '');
  });
  upsertAll(req.body);
  res.json({ success: true });
});

// Upload profile photo
router.post('/settings/photo', upload.single('photo'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });
  const url = `/uploads/${req.file.filename}`;
  db.prepare('INSERT OR REPLACE INTO site_settings (key,value) VALUES (?,?)').run('hero_photo_url', url);
  res.json({ url });
});

// ── Page Sections ─────────────────────────────────────────────────────────────
router.get('/sections', (_, res) => {
  const sections = db.prepare('SELECT * FROM page_sections ORDER BY position ASC').all();
  res.json(sections.map(s => ({ ...s, config: JSON.parse(s.config||'{}') })));
});

router.post('/sections', (req, res) => {
  const { type, title, subtitle, icon, config } = req.body;
  if (!type || !title) return res.status(400).json({ error: 'type and title required' });
  const maxPos = db.prepare('SELECT COALESCE(MAX(position),0) as m FROM page_sections').get().m;
  const { lastInsertRowid } = db.prepare(
    'INSERT INTO page_sections (type,title,subtitle,icon,position,is_visible,config) VALUES (?,?,?,?,?,1,?)'
  ).run(type, title, subtitle||'', icon||'📁', maxPos+1, JSON.stringify(config||{}));

  // If new projects section, link existing unlinked projects
  if (type === 'projects') {
    db.prepare("UPDATE projects SET section_id=? WHERE section_id IS NULL").run(lastInsertRowid);
  }
  res.status(201).json({ id: lastInsertRowid });
});

router.put('/sections/:id', (req, res) => {
  const { title, subtitle, icon, position, is_visible, config } = req.body;
  const s = db.prepare('SELECT * FROM page_sections WHERE id=?').get(req.params.id);
  if (!s) return res.status(404).json({ error: 'Not found' });
  db.prepare(`UPDATE page_sections SET title=?,subtitle=?,icon=?,position=?,is_visible=?,config=? WHERE id=?`)
    .run(title??s.title, subtitle??s.subtitle, icon??s.icon,
         position??s.position, is_visible??s.is_visible,
         JSON.stringify(config)||s.config, req.params.id);
  res.json({ success: true });
});

router.delete('/sections/:id', (req, res) => {
  const s = db.prepare('SELECT type FROM page_sections WHERE id=?').get(req.params.id);
  if (!s) return res.status(404).json({ error: 'Not found' });
  if (s.type === 'projects') return res.status(400).json({ error: 'Cannot delete the projects section' });
  db.prepare('DELETE FROM page_sections WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

// Reorder sections
router.put('/sections/reorder', (req, res) => {
  const { order } = req.body; // array of ids in new order
  const upd = db.prepare('UPDATE page_sections SET position=? WHERE id=?');
  db.transaction(() => order.forEach((id, i) => upd.run(i, id)))();
  res.json({ success: true });
});

// ── Contact Items ─────────────────────────────────────────────────────────────
router.get('/sections/:id/contact', (req, res) => {
  res.json(db.prepare('SELECT * FROM contact_items WHERE section_id=? ORDER BY position ASC').all(req.params.id));
});

router.post('/sections/:id/contact', (req, res) => {
  const { type, label, value, icon } = req.body;
  if (!label || !value) return res.status(400).json({ error: 'label and value required' });
  const maxPos = db.prepare('SELECT COALESCE(MAX(position),0) as m FROM contact_items WHERE section_id=?').get(req.params.id).m;
  const { lastInsertRowid } = db.prepare(
    'INSERT INTO contact_items (section_id,type,label,value,icon,position) VALUES (?,?,?,?,?,?)'
  ).run(req.params.id, type||'custom', label, value, icon||'', maxPos+1);
  res.status(201).json({ id: lastInsertRowid });
});

router.put('/contact/:id', (req, res) => {
  const { type, label, value, icon, position } = req.body;
  const c = db.prepare('SELECT * FROM contact_items WHERE id=?').get(req.params.id);
  if (!c) return res.status(404).json({ error: 'Not found' });
  db.prepare('UPDATE contact_items SET type=?,label=?,value=?,icon=?,position=? WHERE id=?')
    .run(type??c.type, label??c.label, value??c.value, icon??c.icon, position??c.position, req.params.id);
  res.json({ success: true });
});

router.delete('/contact/:id', (req, res) => {
  db.prepare('DELETE FROM contact_items WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

// ── Section Cards (achievements, experience, custom) ──────────────────────────
router.get('/sections/:id/cards', (req, res) => {
  const cards = db.prepare('SELECT * FROM section_cards WHERE section_id=? ORDER BY position ASC').all(req.params.id);
  res.json(cards.map(c => ({ ...c, tags: JSON.parse(c.tags||'[]') })));
});

router.post('/sections/:id/cards', (req, res) => {
  const { title, subtitle, description, tags, link_url, link_label, image_url } = req.body;
  if (!title) return res.status(400).json({ error: 'title required' });
  const maxPos = db.prepare('SELECT COALESCE(MAX(position),0) as m FROM section_cards WHERE section_id=?').get(req.params.id).m;
  const { lastInsertRowid } = db.prepare(`
    INSERT INTO section_cards (section_id,title,subtitle,description,tags,link_url,link_label,image_url,position)
    VALUES (?,?,?,?,?,?,?,?,?)
  `).run(req.params.id, title, subtitle||'', description||'',
         JSON.stringify(Array.isArray(tags)?tags:[]), link_url||'', link_label||'', image_url||'', maxPos+1);
  res.status(201).json({ id: lastInsertRowid });
});

router.put('/cards/:id', (req, res) => {
  const c = db.prepare('SELECT * FROM section_cards WHERE id=?').get(req.params.id);
  if (!c) return res.status(404).json({ error: 'Not found' });
  const { title,subtitle,description,tags,link_url,link_label,image_url,position,is_visible } = req.body;
  db.prepare(`UPDATE section_cards SET title=?,subtitle=?,description=?,tags=?,link_url=?,link_label=?,image_url=?,position=?,is_visible=? WHERE id=?`)
    .run(title??c.title, subtitle??c.subtitle, description??c.description,
         JSON.stringify(Array.isArray(tags)?tags:JSON.parse(c.tags||'[]')),
         link_url??c.link_url, link_label??c.link_label, image_url??c.image_url,
         position??c.position, is_visible??c.is_visible, req.params.id);
  res.json({ success: true });
});

router.delete('/cards/:id', (req, res) => {
  db.prepare('DELETE FROM section_cards WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

// ── Projects ──────────────────────────────────────────────────────────────────
router.get('/projects', (_, res) => {
  const projects = db.prepare(`
    SELECT p.*, b.id as blog_id, b.is_public,
           s.title as section_title
    FROM projects p
    LEFT JOIN blogs b ON b.project_id=p.id
    LEFT JOIN page_sections s ON s.id=p.section_id
    ORDER BY p.created_at DESC
  `).all().map(p => ({ ...p, tech_stack: JSON.parse(p.tech_stack||'[]') }));
  res.json(projects);
});

router.get('/projects/:id', (req, res) => {
  const p = db.prepare('SELECT * FROM projects WHERE id=?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  p.tech_stack = JSON.parse(p.tech_stack||'[]');
  const blog = db.prepare('SELECT * FROM blogs WHERE project_id=?').get(p.id);
  if (blog) {
    blog.sections = db.prepare('SELECT * FROM blog_sections WHERE blog_id=? ORDER BY position ASC').all(blog.id);
    p.blog = blog;
  }
  res.json(p);
});

router.post('/projects', (req, res) => {
  const { title, domain, short_desc, tech_stack, demo_link, github_link, section_id } = req.body;
  if (!title || !domain) return res.status(400).json({ error: 'title and domain required' });

  // Auto unique slug
  let base = slugify(title, { lower:true, strict:true });
  let slug = base, n = 0;
  while (db.prepare('SELECT id FROM projects WHERE slug=?').get(slug)) slug = `${base}-${++n}`;

  // Find projects section if not specified
  let secId = section_id;
  if (!secId) {
    const sec = db.prepare("SELECT id FROM page_sections WHERE type='projects' LIMIT 1").get();
    secId = sec?.id || null;
  }

  const blogBase = db.prepare("SELECT value FROM site_settings WHERE key='blog_base_url'").get()?.value || 'http://localhost:3001';
  const blog_url = `${blogBase}/post.html?slug=${slug}`;

  const { lastInsertRowid } = db.prepare(`
    INSERT INTO projects (section_id,title,domain,slug,short_desc,tech_stack,demo_link,github_link,blog_url)
    VALUES (?,?,?,?,?,?,?,?,?)
  `).run(secId, title, domain, slug, short_desc||'',
         JSON.stringify(Array.isArray(tech_stack)?tech_stack:[]),
         demo_link||'', github_link||'', blog_url);

  db.prepare('INSERT INTO blogs (project_id) VALUES (?)').run(lastInsertRowid);
  res.status(201).json({ id: lastInsertRowid, slug });
});

router.put('/projects/:id', (req, res) => {
  const p = db.prepare('SELECT * FROM projects WHERE id=?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  const { title,domain,short_desc,tech_stack,demo_link,github_link } = req.body;
  db.prepare(`UPDATE projects SET title=?,domain=?,short_desc=?,tech_stack=?,demo_link=?,github_link=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`)
    .run(title??p.title, domain??p.domain, short_desc??p.short_desc,
         tech_stack!==undefined ? JSON.stringify(Array.isArray(tech_stack)?tech_stack:[]) : p.tech_stack,
         demo_link??p.demo_link, github_link??p.github_link, req.params.id);
  res.json({ success: true });
});

router.delete('/projects/:id', (req, res) => {
  if (!db.prepare('SELECT id FROM projects WHERE id=?').get(req.params.id))
    return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM projects WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

router.put('/projects/:id/publish', (req, res) => {
  const p = db.prepare('SELECT status FROM projects WHERE id=?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  const newStatus = p.status === 'published' ? 'draft' : 'published';
  db.prepare("UPDATE projects SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(newStatus, req.params.id);
  db.prepare("UPDATE blogs SET is_public=? WHERE project_id=?").run(newStatus==='published'?1:0, req.params.id);
  res.json({ status: newStatus });
});

// ── Blog ──────────────────────────────────────────────────────────────────────
router.put('/blog/:id', (req, res) => {
  const b = db.prepare('SELECT * FROM blogs WHERE id=?').get(req.params.id);
  if (!b) return res.status(404).json({ error: 'Not found' });
  const { problem,approach,tech_detail,challenges,mistakes,result,learnings } = req.body;
  db.prepare(`UPDATE blogs SET problem=?,approach=?,tech_detail=?,challenges=?,mistakes=?,result=?,learnings=? WHERE id=?`)
    .run(problem??b.problem, approach??b.approach, tech_detail??b.tech_detail,
         challenges??b.challenges, mistakes??b.mistakes, result??b.result, learnings??b.learnings, req.params.id);
  res.json({ success: true });
});

router.post('/blog-sections', (req, res) => {
  const { blog_id, label, content, position } = req.body;
  if (!blog_id || !label) return res.status(400).json({ error: 'blog_id and label required' });
  const { lastInsertRowid } = db.prepare(
    'INSERT INTO blog_sections (blog_id,label,content,position) VALUES (?,?,?,?)'
  ).run(blog_id, label, content||'', position||0);
  res.status(201).json({ id: lastInsertRowid });
});

router.put('/blog-sections/:id', (req, res) => {
  const s = db.prepare('SELECT * FROM blog_sections WHERE id=?').get(req.params.id);
  if (!s) return res.status(404).json({ error: 'Not found' });
  const { label,content,position } = req.body;
  db.prepare('UPDATE blog_sections SET label=?,content=?,position=? WHERE id=?')
    .run(label??s.label, content??s.content, position??s.position, req.params.id);
  res.json({ success: true });
});

router.delete('/blog-sections/:id', (req, res) => {
  db.prepare('DELETE FROM blog_sections WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

// ── Stats ─────────────────────────────────────────────────────────────────────
router.get('/stats', (_, res) => {
  const total = db.prepare('SELECT COUNT(*) as c FROM projects').get().c;
  const published = db.prepare("SELECT COUNT(*) as c FROM projects WHERE status='published'").get().c;
  const sections = db.prepare('SELECT COUNT(*) as c FROM page_sections').get().c;
  res.json({ total, published, drafts: total-published, sections });
});

// ── Domains ───────────────────────────────────────────────────────────────────
router.get('/domains', (_, res) => {
  res.json(db.prepare('SELECT * FROM project_domains ORDER BY name ASC').all());
});

router.post('/domains', (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Name required' });
  try {
    const { lastInsertRowid } = db.prepare('INSERT INTO project_domains (name) VALUES (?)').run(name);
    res.status(201).json({ id: lastInsertRowid, name });
  } catch (e) { res.status(400).json({ error: 'Domain already exists' }); }
});

router.delete('/domains/:id', (req, res) => {
  db.prepare('DELETE FROM project_domains WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
