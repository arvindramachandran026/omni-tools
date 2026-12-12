const express = require('express');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const DATA_DIR = '/data';
const REQUESTS_FILE = path.join(DATA_DIR, 'requests.json');
const EMAILS_FILE = path.join(DATA_DIR, 'emails.txt');
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').toLowerCase();
// AUTH_CONTAINER_NAME can be set explicitly; if not, we find the container
// by its compose service label at restart time (works under Coolify's naming).
const AUTH_CONTAINER_NAME = process.env.AUTH_CONTAINER_NAME || '';

function readRequests() {
  try {
    return JSON.parse(fs.readFileSync(REQUESTS_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeRequests(requests) {
  fs.writeFileSync(REQUESTS_FILE, JSON.stringify(requests, null, 2));
}

function readEmails() {
  try {
    return fs
      .readFileSync(EMAILS_FILE, 'utf8')
      .split('\n')
      .map((e) => e.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

function addEmail(email) {
  const emails = readEmails();
  const lc = email.toLowerCase();
  if (!emails.includes(lc)) {
    emails.push(lc);
    fs.writeFileSync(EMAILS_FILE, emails.join('\n') + '\n');
  }
}

function requireAdmin(req, res, next) {
  const email = (req.headers['x-forwarded-email'] || '').toLowerCase();
  if (!email || email !== ADMIN_EMAIL) {
    return res.status(403).send('Forbidden — admin only');
  }
  next();
}

// Landing page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'landing.html'));
});

// Request access
app.post('/request-access', (req, res) => {
  const { name, email, reason } = req.body;
  if (!name || !email)
    return res.status(400).json({ error: 'name and email required' });

  const lc = email.toLowerCase();
  const requests = readRequests();

  if (requests.find((r) => r.email === lc && r.status === 'pending')) {
    return res.json({ ok: true });
  }

  // Check if already approved
  if (readEmails().includes(lc)) {
    return res.json({ ok: true, already: true });
  }

  requests.push({
    id: Date.now().toString(),
    name: name.trim(),
    email: lc,
    reason: (reason || '').trim(),
    timestamp: new Date().toISOString(),
    status: 'pending'
  });
  writeRequests(requests);
  res.json({ ok: true });
});

// Admin panel
app.get('/admin', requireAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/admin/requests', requireAdmin, (req, res) => {
  res.json(readRequests());
});

app.post('/admin/approve', requireAdmin, (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'email required' });

  addEmail(email);

  const requests = readRequests();
  const idx = requests.findIndex((r) => r.email === email.toLowerCase());
  if (idx !== -1) {
    requests[idx].status = 'approved';
    writeRequests(requests);
  }

  // Restart auth container so it re-reads emails.txt.
  // Use explicit name if provided, otherwise find by compose service label.
  const findAndRestart = (name) => {
    exec(`docker restart ${name}`, (err) => {
      if (err) console.error('[admin] docker restart failed:', err.message);
      else console.log('[admin] auth container restarted — approved', email);
    });
  };
  if (AUTH_CONTAINER_NAME) {
    findAndRestart(AUTH_CONTAINER_NAME);
  } else {
    exec(
      'docker ps --filter label=com.docker.compose.service=auth -q --no-trunc',
      (err, stdout) => {
        if (err || !stdout.trim()) {
          console.error('[admin] could not find auth container:', err?.message);
          return;
        }
        findAndRestart(stdout.trim().split('\n')[0]);
      }
    );
  }

  res.json({ ok: true });
});

app.post('/admin/reject', requireAdmin, (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'email required' });

  const requests = readRequests();
  const idx = requests.findIndex((r) => r.email === email.toLowerCase());
  if (idx !== -1) {
    requests[idx].status = 'rejected';
    writeRequests(requests);
  }

  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log(`[admin] listening on :${PORT}, admin=${ADMIN_EMAIL}`)
);
