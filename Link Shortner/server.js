const express = require('express');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const BASE_URL = (process.env.BASE_URL || '').replace(/\/$/, '');
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'links.json');
const CODE_PATTERN = /^[a-zA-Z0-9_-]{3,24}$/;

app.use(express.json({ limit: '16kb' }));
app.use(express.static(path.join(__dirname, 'public')));

async function readLinks() {
  try {
    const value = JSON.parse(await fs.readFile(DATA_FILE, 'utf8'));
    return Array.isArray(value) ? value : [];
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

let writeQueue = Promise.resolve();
function saveLinks(links) {
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tempFile = `${DATA_FILE}.${process.pid}.tmp`;
    await fs.writeFile(tempFile, JSON.stringify(links, null, 2));
    await fs.rename(tempFile, DATA_FILE);
  });
  return writeQueue;
}

function makeCode() {
  return crypto.randomBytes(5).toString('base64url').slice(0, 7);
}

function publicLink(link, req) {
  const origin = BASE_URL || `${req.protocol}://${req.get('host')}`;
  return { ...link, shortUrl: `${origin}/${link.code}` };
}

function normalizeUrl(input) {
  if (typeof input !== 'string' || input.trim().length > 2048) return null;
  try {
    const url = new URL(input.trim().match(/^https?:\/\//i) ? input.trim() : `https://${input.trim()}`);
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname.includes('.')) return null;
    return url.toString();
  } catch {
    return null;
  }
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.get('/api/links', async (_req, res, next) => {
  try {
    const links = await readLinks();
    links.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(links);
  } catch (error) { next(error); }
});

app.post('/api/links', async (req, res, next) => {
  try {
    const destination = normalizeUrl(req.body?.url);
    if (!destination) return res.status(400).json({ error: 'Enter a valid http or https URL.' });
    const requestedCode = typeof req.body?.customCode === 'string' ? req.body.customCode.trim() : '';
    if (requestedCode && !CODE_PATTERN.test(requestedCode)) {
      return res.status(400).json({ error: 'Custom aliases need 3–24 letters, numbers, hyphens, or underscores.' });
    }
    const links = await readLinks();
    let code = requestedCode;
    if (code && links.some((link) => link.code.toLowerCase() === code.toLowerCase())) {
      return res.status(409).json({ error: 'That alias is already taken. Try another one.' });
    }
    if (!code) {
      do { code = makeCode(); } while (links.some((link) => link.code === code));
    }
    const link = { id: crypto.randomUUID(), code, url: destination, clicks: 0, createdAt: new Date().toISOString(), lastClickedAt: null };
    links.push(link);
    await saveLinks(links);
    res.status(201).json(publicLink(link, req));
  } catch (error) { next(error); }
});

app.get('/:code', async (req, res, next) => {
  if (req.params.code.startsWith('api')) return res.status(404).send('Not found');
  try {
    const links = await readLinks();
    const link = links.find((item) => item.code === req.params.code);
    if (!link) return res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
    link.clicks += 1;
    link.lastClickedAt = new Date().toISOString();
    await saveLinks(links);
    return res.redirect(302, link.url);
  } catch (error) { next(error); }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

app.listen(PORT, () => console.log(`Shortlink Studio running at http://localhost:${PORT}`));
