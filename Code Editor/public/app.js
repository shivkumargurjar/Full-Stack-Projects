const editor = document.querySelector('#code-editor');
const languageSelect = document.querySelector('#language-select');
const lineNumbers = document.querySelector('#line-numbers');
const defaults = {
  javascript: `// Welcome to your playground\n// A small idea can go a long way.\n\nconst name = "the curious mind";\nconst ideas = ["build", "learn", "repeat"];\n\nconsole.log("Hello, " + name + "!");\nconsole.log("Today we " + ideas.join(", ") + ".");`,
  python: `# Welcome to your playground\n# A small idea can go a long way.\n\nname = "the curious mind"\nideas = ["build", "learn", "repeat"]\n\nprint(f"Hello, {name}!")\nprint("Today we " + ", ".join(ideas) + ".")`,
};
let toastTimer;
function updateEditorMeta() {
  const lines = editor.value.split('\n').length;
  lineNumbers.textContent = Array.from({ length: lines }, (_, i) => i + 1).join('\n');
  document.querySelector('#line-count').textContent = `${lines} line${lines === 1 ? '' : 's'}`;
  const before = editor.value.slice(0, editor.selectionStart).split('\n');
  document.querySelector('#cursor-position').textContent = `Ln ${before.length}, Col ${before.at(-1).length + 1}`;
  document.querySelector('.unsaved-dot').style.opacity = editor.value === defaults[languageSelect.value] ? '.35' : '1';
}
function showToast(message) {
  const el = document.querySelector('#toast'); el.textContent = message; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
}
function setLanguage(language) {
  languageSelect.value = language;
  const isPython = language === 'python';
  document.querySelector('#file-name').textContent = isPython ? 'main.py' : 'main.js';
  document.querySelector('#file-icon').textContent = isPython ? 'PY' : 'JS';
  document.querySelector('#file-icon').style.background = isPython ? '#7bb1dc' : '#e7cb69';
  document.querySelector('#language-dot').classList.toggle('python', isPython);
  editor.value = defaults[language]; updateEditorMeta();
}
editor.value = defaults.javascript;
updateEditorMeta();
editor.addEventListener('input', updateEditorMeta);
editor.addEventListener('click', updateEditorMeta);
editor.addEventListener('keyup', updateEditorMeta);
editor.addEventListener('scroll', () => { lineNumbers.scrollTop = editor.scrollTop; });
languageSelect.addEventListener('change', () => setLanguage(languageSelect.value));
document.querySelector('#run-button').addEventListener('click', runCode);
editor.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); runCode(); }
  if (event.key === 'Tab') { event.preventDefault(); const start = editor.selectionStart; editor.setRangeText('  ', start, editor.selectionEnd, 'end'); updateEditorMeta(); }
});
document.querySelector('#reset-button').addEventListener('click', () => {
  setLanguage(languageSelect.value); document.querySelector('#stdin').value = '';
  document.querySelector('#output').innerHTML = '<span class="output-placeholder">Your output will appear here</span>';
  document.querySelector('#run-status').textContent = 'READY'; document.querySelector('#run-status').className = 'run-status';
  document.querySelector('#output-footnote').textContent = 'Run your code to see the results.';
});
document.querySelector('#clear-button').addEventListener('click', () => {
  document.querySelector('#output').innerHTML = '<span class="output-placeholder">Your output will appear here</span>';
  document.querySelector('#run-status').textContent = 'READY'; document.querySelector('#run-status').className = 'run-status';
  document.querySelector('#output-footnote').textContent = 'Run your code to see the results.';
});
document.querySelector('#copy-button').addEventListener('click', async () => {
  const output = document.querySelector('#output').innerText;
  if (!output || output === 'Your output will appear here') return showToast('Nothing to copy yet');
  try { await navigator.clipboard.writeText(output); showToast('Output copied'); } catch { showToast('Clipboard unavailable'); }
});
async function runCode() {
  const button = document.querySelector('#run-button'); const status = document.querySelector('#run-status');
  button.disabled = true; button.querySelector('span:last-of-type').textContent = 'Running…';
  status.textContent = 'RUNNING'; status.className = 'run-status';
  document.querySelector('#output').textContent = 'Executing your code…';
  const started = performance.now();
  try {
    const response = await fetch('/api/run', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ language: languageSelect.value, code: editor.value, input: document.querySelector('#stdin').value }) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Request failed');
    const content = `${result.stdout || ''}${result.stderr ? `${result.stdout ? '\n' : ''}${result.stderr}` : ''}`;
    document.querySelector('#output').textContent = content || (result.exitCode === 0 ? 'Program finished with no output.' : 'Program exited without output.');
    const failed = result.exitCode !== 0 || result.timedOut;
    status.textContent = failed ? 'ERROR' : 'SUCCESS'; status.className = `run-status ${failed ? 'error' : 'success'}`;
    document.querySelector('#output-footnote').textContent = `${result.timedOut ? 'Stopped after time limit' : `Finished in ${Math.max(1, Math.round(performance.now() - started))} ms`}${result.exitCode != null ? ` · exit code ${result.exitCode}` : ''}`;
  } catch (error) {
    document.querySelector('#output').textContent = error.message;
    status.textContent = 'ERROR'; status.className = 'run-status error';
    document.querySelector('#output-footnote').textContent = 'Could not run your code. Is the API server online?';
  } finally { button.disabled = false; button.querySelector('span:last-of-type').textContent = 'Run code'; }
}
