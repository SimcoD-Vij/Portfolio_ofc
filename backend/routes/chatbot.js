const router = require('express').Router();
const { db } = require('../db');

router.post('/', (req, res) => {
  const { query = '' } = req.body;
  const q = query.toLowerCase().trim();

  if (!q) return res.json({ reply: "Ask me anything about the projects in this portfolio!" });

  const projects = db.prepare(`
    SELECT p.title,p.domain,p.slug,p.short_desc,p.tech_stack,p.demo_link,p.blog_url,
           b.problem,b.result,b.learnings
    FROM projects p LEFT JOIN blogs b ON b.project_id=p.id AND b.is_public=1
    WHERE p.status='published'
  `).all();

  if (!projects.length) return res.json({ reply: "No projects published yet. Check back soon!" });

  if (/^(hi|hello|hey)/i.test(q))
    return res.json({ reply: `Hey! 👋 I can tell you about ${projects.length} projects here. Try asking about a specific project, tech, or domain!` });

  if (/list|all projects|what.*built/i.test(q)) {
    const list = projects.map(p => `• **${p.title}** (${p.domain})`).join('\n');
    return res.json({ reply: `Here are all the projects:\n\n${list}` });
  }

  const words = q.split(/\s+/).filter(w => w.length > 2);
  const scored = projects.map(p => {
    const tech = JSON.parse(p.tech_stack||'[]').join(' ').toLowerCase();
    const corpus = [p.title, p.domain, p.short_desc, tech, p.problem||'', p.result||''].join(' ').toLowerCase();
    let score = 0;
    words.forEach(w => {
      if (p.title.toLowerCase().includes(w)) score += 3;
      else if (p.domain.toLowerCase().includes(w)) score += 2;
      else if (tech.includes(w)) score += 2;
      else if (corpus.includes(w)) score += 1;
    });
    return { ...p, score };
  }).filter(p => p.score > 0).sort((a,b) => b.score - a.score);

  if (!scored.length) {
    const domains = [...new Set(projects.map(p => p.domain))].join(', ');
    return res.json({ reply: `No match for "${query}". I know about: ${domains}. Try one of those!` });
  }

  const t = scored[0];
  const tech = JSON.parse(t.tech_stack||'[]').join(', ');
  const blogUrl = t.blog_url || `http://localhost:3001/post.html?slug=${t.slug}`;
  let reply = `**${t.title}** (${t.domain})\n\n${t.short_desc}`;
  if (tech) reply += `\n\n🛠 ${tech}`;
  if (t.result) reply += `\n\n✅ ${t.result}`;
  if (t.demo_link) reply += `\n\n🔗 [Demo](${t.demo_link})`;
  reply += `\n\n📖 [Read case study](${blogUrl})`;
  if (scored.length > 1) reply += `\n\n_Also: ${scored.slice(1,3).map(p=>p.title).join(', ')}_`;

  res.json({ reply });
});

module.exports = router;
