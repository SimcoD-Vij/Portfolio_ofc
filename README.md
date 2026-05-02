# Developer Portfolio System v2

A fully editable portfolio with a standalone blog site, dynamic sections engine, and complete admin panel.

## One-command start

```bash
cd portfolio-v2
docker-compose up --build
```

| Service        | URL                                    |
|----------------|----------------------------------------|
| Portfolio site | http://localhost:3000                  |
| Blog site      | http://localhost:3001                  |
| Admin panel    | http://localhost:3000/admin/login.html |
| Backend API    | http://localhost:4000/api/health       |

**Default login:** `admin` / `admin123`

---

## What's editable from the admin panel

### Profile & Hero (`/admin/profile.html`)
- Your name, tagline, bio
- Profile photo (upload)
- GitHub, LinkedIn, Twitter, website, email links
- Resume URL
- Blog site base URL

### Sections (`/admin/dashboard.html` → Sections)
Every section on the homepage is independently manageable:
- **Show/hide** any section with one click
- **Edit** title, subtitle, icon
- **Delete** any non-core section
- **Add new sections** of these types:
  - 🏆 Achievements
  - 💼 Work Experience
  - ⚡ Skills
  - 🎓 Education
  - 📌 Custom (any name you want)

### Contact section (`/admin/section-editor.html?id=X`)
Add/edit/remove contact items:
- Email, Phone, LinkedIn, GitHub, Twitter, Website, Instagram, or Custom
- Each item has: type, label, value, icon
- Items render as clickable cards on the portfolio

### Achievements / Experience / Custom sections
Each card has:
- Title, subtitle (e.g. company name / date)
- Description
- Tags (comma-separated)
- Optional link + link label

### Projects (`/admin/project-editor.html`)
- Title, domain, short description
- Tech stack (tag input)
- Demo URL, GitHub URL
- Full 7-section blog case study (problem → approach → tech → challenges → mistakes → result → learnings)
- Unlimited custom blog sections
- Draft / Publish toggle

---

## System architecture

```
portfolio-v2/
├── backend/               # Node.js + Express API (port 4000)
│   ├── server.js
│   ├── db.js              # SQLite schema + seeding
│   └── routes/
│       ├── auth.js        # Login + token verify
│       ├── public.js      # Public site data
│       ├── blogpublic.js  # Public blog data
│       ├── chatbot.js     # AI chatbot
│       └── admin.js       # All admin CRUD (JWT protected)
│
├── frontend/              # Portfolio site (port 3000)
│   ├── index.html         # Homepage — fully dynamic sections
│   ├── admin/
│   │   ├── login.html
│   │   ├── dashboard.html     # Overview + section management
│   │   ├── profile.html       # Hero + social links editor
│   │   ├── section-editor.html # Edit any section's content
│   │   └── project-editor.html # Full project + blog editor
│
└── blog-site/             # Blog site (port 3001)
    ├── index.html         # All published case studies
    └── post.html          # Single post with TOC + progress bar
```

---

## Database schema

**site_settings** — key/value pairs (name, bio, social links, etc.)

**page_sections** — each row is one section on the homepage
- type: `projects` | `contact` | `achievements` | `experience` | `skills` | `education` | `custom`
- title, subtitle, icon, position, is_visible

**contact_items** — items inside a contact section

**section_cards** — cards inside any non-project, non-contact section

**projects** — your project entries (linked to a projects section)

**blogs** — case study content for each project

**blog_sections** — custom extra sections per blog post

---

## Change admin password

Edit `docker-compose.yml`:
```yaml
environment:
  - ADMIN_USERNAME=yourname
  - ADMIN_PASSWORD=strongpassword
  - JWT_SECRET=long_random_string_here
```
Then: `docker-compose down && docker-compose up --build`

---

## Deploy to production

### Backend → Render.com
1. Push `backend/` to GitHub
2. New Web Service on Render
3. Add env vars: `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `PORTFOLIO_URL`, `BLOG_URL`
4. Build: `npm install` · Start: `node server.js`

### Frontend & Blog → Vercel or Netlify
1. Update `API_BASE` in both `frontend/js/api.js` and `blog-site/js/blog.js` to your Render URL
2. Update portfolio URL in blog nav links
3. Deploy as static sites

---

## Future upgrades

**LLM chatbot** — replace keyword matching in `backend/routes/chatbot.js` with OpenAI/Claude API call

**PostgreSQL** — swap `better-sqlite3` for `pg`, schema is identical

**Analytics** — add Plausible or self-hosted Umami

**Resume generator** — `/api/admin/export/resume?domain=AI` endpoint that compiles matching projects into PDF
