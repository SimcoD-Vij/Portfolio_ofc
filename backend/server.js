require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { db, UPLOADS_DIR } = require('./db');

const app = express();
const PORT = process.env.PORT || 4000;

// Request logger
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

app.use(express.json({ limit: '10mb' }));
app.use(cors({
  origin: [
    process.env.PORTFOLIO_URL || 'http://localhost:3000',
    process.env.BLOG_URL      || 'http://localhost:3001',
    'http://localhost:3000', 'http://localhost:3001',
    'http://127.0.0.1:3000', 'http://127.0.0.1:3001'
  ],
  credentials: true
}));

// Serve uploaded images
app.use('/uploads', express.static(UPLOADS_DIR));

app.use('/api/auth',     require('./routes/auth'));
app.use('/api/public',   require('./routes/public'));
app.use('/api/blog',     require('./routes/blogpublic'));
app.use('/api/chatbot',  require('./routes/chatbot'));
app.use('/api/admin',    require('./routes/admin'));

app.get('/api/health', (_, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));
app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Server error' }); });

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 API on http://0.0.0.0:${PORT}`);
  console.log(`   Admin: ${process.env.ADMIN_USERNAME||'admin'} / ${process.env.ADMIN_PASSWORD||'admin123'}`);
});
