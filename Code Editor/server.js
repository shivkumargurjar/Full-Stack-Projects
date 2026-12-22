const express = require('express');
const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const app = express();
const PORT = process.env.PORT || 3000;
const RUNNERS = {
  javascript: { command: process.execPath, args: file => ['--disallow-code-generation-from-strings', file], extension: '.js' },
  python: { command: process.platform === 'win32' ? 'python' : 'python3', args: file => ['-I', '-B', file], extension: '.py' },
};

app.use(express.json({ limit: '64kb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/run', async (req, res) => {
  const { language, code, input = '' } = req.body || {};
  const runner = RUNNERS[language];
  if (!runner) return res.status(400).json({ error: 'Choose JavaScript or Python.' });
  if (typeof code !== 'string' || code.length > 50_000) return res.status(400).json({ error: 'Code must be text under 50 KB.' });
  if (typeof input !== 'string' || input.length > 10_000) return res.status(400).json({ error: 'Input must be text under 10 KB.' });

  let dir;
  try {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'playground-'));
    const file = path.join(dir, `main${runner.extension}`);
    await fs.writeFile(file, code, 'utf8');
    const child = spawn(runner.command, runner.args(file), {
      cwd: dir,
      windowsHide: true,
      env: { PATH: process.env.PATH || '', SYSTEMROOT: process.env.SYSTEMROOT || '', LANG: 'C.UTF-8', PYTHONIOENCODING: 'utf-8' },
      windowsVerbatimArguments: false,
    });
    let stdout = '', stderr = '', finished = false;
    const cap = 64 * 1024;
    const done = (result) => { if (finished) return; finished = true; clearTimeout(timer); res.json(result); };
    const timer = setTimeout(() => { child.kill(); done({ stdout, stderr: stderr || 'Execution timed out after 5 seconds.', timedOut: true }); }, 5000);
    child.stdout.on('data', chunk => { stdout = (stdout + chunk.toString()).slice(0, cap); if (stdout.length >= cap) child.kill(); });
    child.stderr.on('data', chunk => { stderr = (stderr + chunk.toString()).slice(0, cap); if (stderr.length >= cap) child.kill(); });
    child.on('error', error => done({ stdout, stderr: error.message, exitCode: 1 }));
    child.on('close', code => done({ stdout, stderr, exitCode: code }));
    child.stdin.end(input);
  } catch (error) {
    if (!res.headersSent) res.status(500).json({ error: error.message });
  } finally {
    if (dir) setTimeout(() => fs.rm(dir, { recursive: true, force: true }).catch(() => {}), 5_200);
  }
});

app.listen(PORT, () => console.log(`Playground IDE running at http://localhost:${PORT}`));
