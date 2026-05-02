const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const db = new Database(path.join(DATA_DIR, 'portfolio.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ── Schema ───────────────────────────────────────────────────────────────────
db.exec(`
  -- Site-wide settings (hero, profile, social links)
  CREATE TABLE IF NOT EXISTS site_settings (
    key   TEXT PRIMARY KEY,
    value TEXT DEFAULT ''
  );

  -- Dynamic page sections (Projects, Contact, Work Experience, Achievements, etc.)
  CREATE TABLE IF NOT EXISTS page_sections (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    type        TEXT NOT NULL,          -- 'projects'|'contact'|'achievements'|'experience'|'skills'|'custom'
    title       TEXT NOT NULL,
    subtitle    TEXT DEFAULT '',
    icon        TEXT DEFAULT '📁',
    position    INTEGER DEFAULT 0,
    is_visible  INTEGER DEFAULT 1,
    config      TEXT DEFAULT '{}',      -- JSON for section-specific config
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Contact details (belongs to a contact section)
  CREATE TABLE IF NOT EXISTS contact_items (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    section_id  INTEGER REFERENCES page_sections(id) ON DELETE CASCADE,
    type        TEXT NOT NULL,          -- 'email'|'phone'|'linkedin'|'github'|'twitter'|'website'|'custom'
    label       TEXT NOT NULL,
    value       TEXT NOT NULL,
    icon        TEXT DEFAULT '',
    position    INTEGER DEFAULT 0
  );

  -- Generic cards for any section (achievements, experience, custom)
  CREATE TABLE IF NOT EXISTS section_cards (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    section_id  INTEGER REFERENCES page_sections(id) ON DELETE CASCADE,
    title       TEXT NOT NULL,
    subtitle    TEXT DEFAULT '',        -- company/org/date range
    description TEXT DEFAULT '',
    tags        TEXT DEFAULT '[]',      -- JSON array
    link_url    TEXT DEFAULT '',
    link_label  TEXT DEFAULT '',
    image_url   TEXT DEFAULT '',
    position    INTEGER DEFAULT 0,
    is_visible  INTEGER DEFAULT 1,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Projects
  CREATE TABLE IF NOT EXISTS projects (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    section_id  INTEGER REFERENCES page_sections(id) ON DELETE SET NULL,
    title       TEXT NOT NULL,
    domain      TEXT NOT NULL,
    slug        TEXT UNIQUE NOT NULL,
    short_desc  TEXT DEFAULT '',
    tech_stack  TEXT DEFAULT '[]',
    demo_link   TEXT DEFAULT '',
    github_link TEXT DEFAULT '',
    blog_url    TEXT DEFAULT '',        -- external blog URL (auto-set to blog site)
    status      TEXT DEFAULT 'draft' CHECK(status IN ('draft','published')),
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Blog case studies
  CREATE TABLE IF NOT EXISTS blogs (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id  INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    problem     TEXT DEFAULT '',
    approach    TEXT DEFAULT '',
    tech_detail TEXT DEFAULT '',
    challenges  TEXT DEFAULT '',
    mistakes    TEXT DEFAULT '',
    result      TEXT DEFAULT '',
    learnings   TEXT DEFAULT '',
    is_public   INTEGER DEFAULT 0
  );

  -- Custom blog sections
  CREATE TABLE IF NOT EXISTS blog_sections (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    blog_id     INTEGER NOT NULL REFERENCES blogs(id) ON DELETE CASCADE,
    label       TEXT NOT NULL,
    content     TEXT DEFAULT '',
    position    INTEGER DEFAULT 0
  );

  -- Admin users
  CREATE TABLE IF NOT EXISTS admin_users (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL
  );

  -- Project Domains
  CREATE TABLE IF NOT EXISTS project_domains (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    name  TEXT UNIQUE NOT NULL
  );
`);

// ── Seed admin ────────────────────────────────────────────────────────────────
const adminUsername = process.env.ADMIN_USERNAME || 'admin';
const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
if (!db.prepare('SELECT id FROM admin_users WHERE username=?').get(adminUsername)) {
  db.prepare('INSERT INTO admin_users (username,password) VALUES (?,?)').run(adminUsername, bcrypt.hashSync(adminPassword, 10));
  console.log(`✅ Admin created: ${adminUsername}`);
}

// ── Seed site settings ────────────────────────────────────────────────────────
const defaultSettings = {
  hero_name:       'Your Name',
  hero_tagline:    'Full-Stack Developer · AI · IoT · Web',
  hero_bio:        'I build things that work. Every project here has a detailed case study — the problem, approach, and what I learned along the way.',
  hero_photo_url:  '',
  social_github:   '',
  social_linkedin: '',
  social_twitter:  '',
  social_website:  '',
  social_email:    '',
  resume_url:      '',
  blog_base_url:   process.env.BLOG_URL || 'http://localhost:3001',
};
const insertSetting = db.prepare('INSERT OR IGNORE INTO site_settings (key,value) VALUES (?,?)');
for (const [k, v] of Object.entries(defaultSettings)) insertSetting.run(k, v);

// ── Seed domains ──────────────────────────────────────────────────────────────
const defaultDomains = ['AI', 'IoT', 'Web', 'Electronica', 'Blockchain', 'Mobile'];
const insertDomain = db.prepare('INSERT OR IGNORE INTO project_domains (name) VALUES (?)');
defaultDomains.forEach(d => insertDomain.run(d));

// ── Seed default page sections ────────────────────────────────────────────────
const sectionCount = db.prepare('SELECT COUNT(*) as c FROM page_sections').get().c;
if (sectionCount === 0) {
  const ins = db.prepare('INSERT INTO page_sections (type,title,subtitle,icon,position,is_visible,config) VALUES (?,?,?,?,?,?,?)');

  // Projects section
  const { lastInsertRowid: projSecId } = ins.run('projects','My Projects','A collection of things I\'ve built','🚀',0,1,'{}');

  // Contact section
  const { lastInsertRowid: contactSecId } = ins.run('contact','Get In Touch','Feel free to reach out','📬',1,1,'{}');

  // Seed sample contact items
  const insContact = db.prepare('INSERT INTO contact_items (section_id,type,label,value,icon,position) VALUES (?,?,?,?,?,?)');
  insContact.run(contactSecId,'email','Email','your@email.com','✉️',0);
  insContact.run(contactSecId,'github','GitHub','https://github.com/yourusername','🐙',1);
  insContact.run(contactSecId,'linkedin','LinkedIn','https://linkedin.com/in/yourusername','💼',2);

  // Seed sample projects
  const insProj = db.prepare(`INSERT INTO projects (section_id,title,domain,slug,short_desc,tech_stack,demo_link,github_link,status) VALUES (?,?,?,?,?,?,?,?,?)`);
  const insBlog = db.prepare('INSERT INTO blogs (project_id,problem,approach,tech_detail,challenges,mistakes,result,learnings,is_public) VALUES (?,?,?,?,?,?,?,?,?)');

  const samples = [
    { title:'AI Image Classifier', domain:'AI', slug:'ai-image-classifier',
      short_desc:'CNN that classifies images into 10 categories with 94% accuracy using transfer learning on ResNet50.',
      tech:'["Python","PyTorch","FastAPI","React","Docker"]',
      blog:{ problem:'Building an accurate image classifier that could run in real-time without expensive GPU infrastructure.',
             approach:'Used transfer learning on pre-trained ResNet50, fine-tuned on 50,000 custom images. Served via FastAPI.',
             tech_detail:'PyTorch for training, FastAPI for REST API, React frontend with drag-and-drop, Docker for deployment.',
             challenges:'Reducing inference latency. Initial model: 800ms. Switched to ONNX runtime → 120ms.',
             mistakes:'Trained from scratch first — terrible results. Lesson: always start with transfer learning.',
             result:'94.2% top-1 accuracy. 120ms inference. ~500 requests/day in production.',
             learnings:'Transfer learning is almost always the right start. ONNX is underrated for inference.' }},
    { title:'Smart Home Dashboard', domain:'IoT', slug:'smart-home-dashboard',
      short_desc:'Real-time IoT dashboard monitoring 12 home devices using MQTT with live sensor data visualization.',
      tech:'["Node.js","MQTT","InfluxDB","Grafana","Raspberry Pi"]',
      blog:{ problem:'Existing smart home apps too expensive and didn\'t support older non-WiFi devices.',
             approach:'MQTT as universal protocol, custom Node.js adapters per device, InfluxDB for time-series.',
             tech_detail:'RPi 4 as hub, Mosquitto MQTT broker, Node.js adapters, InfluxDB + Grafana.',
             challenges:'Unreliable IoT connections. Built retry queue + last-known-value cache.',
             mistakes:'First version polled every second — killed the RPi. Switched to event-driven MQTT. CPU: 80% → 4%.',
             result:'12 devices, <100ms latency, 99.7% uptime over 6 months.',
             learnings:'Event-driven beats polling for IoT. Don\'t use relational DB for time series.' }},
    { title:'Dev Portfolio CMS', domain:'Web', slug:'dev-portfolio-cms',
      short_desc:'This portfolio system — full-stack CMS with sections engine, admin panel, blog, JWT auth, Docker.',
      tech:'["Node.js","Express","SQLite","Tailwind CSS","Docker"]',
      blog:{ problem:'Static portfolio sites are hard to update and don\'t scale. Wanted a real CMS.',
             approach:'3-layer system: public portfolio, private admin, REST API. SQLite for simplicity.',
             tech_detail:'Express REST API, better-sqlite3, JWT auth, vanilla JS + Tailwind, Docker.',
             challenges:'Keeping admin decoupled from public site sharing the same DB.',
             mistakes:'Tried SPA first — too complex. Went multi-page HTML. Simpler and more maintainable.',
             result:'Full CMS with dynamic sections, publish workflow, blog site, chatbot in Docker.',
             learnings:'Simplicity wins. SQLite handles hundreds of concurrent reads fine.' }},
  ];

  for (const s of samples) {
    const { lastInsertRowid: pid } = insProj.run(projSecId, s.title, s.domain, s.slug, s.short_desc, s.tech, '', '', 'published');
    insBlog.run(pid, s.blog.problem, s.blog.approach, s.blog.tech_detail, s.blog.challenges, s.blog.mistakes, s.blog.result, s.blog.learnings, 1);
  }

  console.log('✅ Default sections + sample data seeded');
}

module.exports = { db, UPLOADS_DIR };
