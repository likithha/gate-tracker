import express from 'express';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { GoogleGenAI } from '@google/genai';
import { readFileSync } from 'fs';

const {
  DATABASE_URL,
  JWT_SECRET,
  PORT = 3000,
  GEMINI_API_KEY,
  GEMINI_MODEL = 'gemini-3.8-flash'
} = process.env;
if (!JWT_SECRET) throw new Error('JWT_SECRET is required');
const db = new pg.Pool({ connectionString: DATABASE_URL });
await db.query(readFileSync('schema.sql', 'utf8'));
const q = async (sql, p) => (await db.query(sql, p)).rows;
const ai = GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: GEMINI_API_KEY })
  : null;
const app = express();
app.use(express.json({ limit: '20kb' }));
const wrap = f => (req, res) => f(req, res).catch(e => {
  console.error(e);
  if (res.headersSent) return res.end('\n[Something went wrong]');
  res.status(400).json({ error: 'Request failed. Check your input.' });
});
const token = id => ({ token: jwt.sign({ id }, JWT_SECRET, { expiresIn: '7d' }) });

app.post('/api/register', wrap(async (req, res) => {
  const { email, password } = req.body;
  if (!email?.includes('@') || !(password?.length >= 8)) return res.status(400).json({ error: 'Use a valid email and 8+ character password' });
  const [u] = await q('INSERT INTO users(email,password_hash) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING id', [email.toLowerCase(), await bcrypt.hash(password, 10)]);
  if (!u) return res.status(409).json({ error: 'Email already registered. Log in instead.' });
  await q('INSERT INTO topics(user_id,subject_id) SELECT $1,id FROM subjects', [u.id]);
  res.json(token(u.id));
}));
app.post('/api/login', wrap(async (req, res) => {
  const [u] = await q('SELECT * FROM users WHERE email=$1', [String(req.body.email).toLowerCase()]);
  if (!u || !await bcrypt.compare(String(req.body.password), u.password_hash)) return res.status(401).json({ error: 'Wrong email or password' });
  res.json(token(u.id));
}));

app.use('/api', (req, res, next) => {
  try { req.uid = jwt.verify(req.headers.authorization?.slice(7), JWT_SECRET).id; next(); }
  catch { res.status(401).json({ error: 'Please log in again' }); }
});
const mistakes = uid => q('SELECT m.id,s.name subject,m.note FROM mistakes m JOIN topics t ON t.id=m.topic_id JOIN subjects s ON s.id=t.subject_id WHERE m.user_id=$1 ORDER BY m.id DESC LIMIT 50', [uid]);

app.get('/api/data', wrap(async (req, res) => {
  const u = [req.uid];
  res.json({
    topics: await q('SELECT t.id,s.name,t.status,COALESCE(SUM(l.hours),0)::float hours FROM topics t JOIN subjects s ON s.id=t.subject_id LEFT JOIN study_logs l ON l.topic_id=t.id WHERE t.user_id=$1 GROUP BY t.id,s.id ORDER BY s.id', u),
    mocks: await q("SELECT name,score::float,to_char(day,'DD Mon') date FROM mock_tests WHERE user_id=$1 ORDER BY day,id", u),
    mistakes: await mistakes(req.uid)
  });
}));
app.put('/api/topics/:id', wrap(async (req, res) => {
  await q('UPDATE topics SET status=$1 WHERE id=$2 AND user_id=$3', [req.body.status, req.params.id, req.uid]);
  res.json({});
}));
const own = async (req) => (await q('SELECT 1 FROM topics WHERE id=$1 AND user_id=$2', [req.body.topic_id, req.uid])).length;
for (const [path, table, col] of [['logs', 'study_logs', 'hours'], ['mistakes', 'mistakes', 'note']])
  app.post(`/api/${path}`, wrap(async (req, res) => {
    if (!await own(req)) return res.status(404).json({ error: 'Pick a subject' });
    await q(`INSERT INTO ${table}(user_id,topic_id,${col}) VALUES($1,$2,$3)`, [req.uid, req.body.topic_id, req.body[col]]);
    res.json({});
  }));
app.post('/api/mocks', wrap(async (req, res) => {
  await q('INSERT INTO mock_tests(user_id,name,score) VALUES($1,$2,$3)', [req.uid, req.body.name, req.body.score]);
  res.json({});
}));

const used = new Map(); // 30 AI calls per user per day, protects your API credits
const limit = (req, res, next) => {
  const k = req.uid + new Date().toDateString(), n = used.get(k) || 0;
  if (n >= 30) return res.status(429).json({ error: 'Daily AI limit reached' });
  used.set(k, n + 1); next();
};
const stream = async (res, system, content) => {
  if (!ai) {
    return res.status(503).send('Gemini API key is not configured.');
  }

  res.type('text/plain');

  const result = await ai.models.generateContentStream({
    model: GEMINI_MODEL,
    contents: content,
    config: {
      systemInstruction: system,
      maxOutputTokens: 1000
    }
  });

  for await (const chunk of result) {
    if (chunk.text) res.write(chunk.text);
  }

  res.end();
};
app.post('/api/analyze', limit, wrap(async (req, res) => {
  const rows = await mistakes(req.uid);
  if (!rows.length) return res.send('Log a few mistakes first.');
  await stream(res, 'You are a GATE CSE coach. Find recurring mistake patterns and give 3 concrete fixes. Plain text, under 200 words.', JSON.stringify(rows));
}));
app.post('/api/chat', limit, wrap(async (req, res) => {
  await stream(res, 'You are a GATE CSE doubt solver. Explain step by step in plain text. Say when unsure.', String(req.body.message).slice(0, 2000));
}));
app.use(express.static('dist'));
app.listen(PORT, () => console.log(`Running on ${PORT}`));
