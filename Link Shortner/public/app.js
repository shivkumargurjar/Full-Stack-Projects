const form = document.querySelector('#create-form');
const urlInput = document.querySelector('#url-input');
const aliasInput = document.querySelector('#alias-input');
const advancedRow = document.querySelector('#advanced-row');
const advancedToggle = document.querySelector('#advanced-toggle');
const message = document.querySelector('#form-message');
const linksBody = document.querySelector('#links-body');
const emptyState = document.querySelector('#empty-state');
const noResults = document.querySelector('#no-results');
const searchInput = document.querySelector('#search-input');
const toast = document.querySelector('#toast');
let links = [];
let toastTimer;

document.querySelector('#today-label').textContent = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date());
document.querySelector('#alias-prefix').textContent = `${location.host}/`;

advancedToggle.addEventListener('click', () => {
  const opening = advancedRow.hidden;
  advancedRow.hidden = !opening;
  advancedToggle.setAttribute('aria-expanded', String(opening));
  advancedToggle.innerHTML = opening ? 'Custom alias <span>⌃</span>' : 'Custom alias <span>⌄</span>';
  if (opening) aliasInput.focus();
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  setMessage('');
  const button = form.querySelector('.shorten-button');
  button.disabled = true;
  button.querySelector('span:first-child').textContent = 'Creating…';
  try {
    const response = await fetch('/api/links', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: urlInput.value, customCode: aliasInput.value.trim() })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not create link.');
    urlInput.value = '';
    aliasInput.value = '';
    advancedRow.hidden = true;
    advancedToggle.setAttribute('aria-expanded', 'false');
    advancedToggle.innerHTML = 'Custom alias <span>⌄</span>';
    setMessage(`Your link is ready: ${result.shortUrl}`, 'success');
    showToast('Link created — ready to share.');
    await loadLinks();
  } catch (error) {
    setMessage(error.message, 'error');
  } finally {
    button.disabled = false;
    button.querySelector('span:first-child').textContent = 'Shorten link';
  }
});

searchInput.addEventListener('input', renderLinks);
document.querySelector('#refresh-button').addEventListener('click', loadLinks);

async function loadLinks() {
  try {
    const response = await fetch('/api/links');
    if (!response.ok) throw new Error('Could not load your links.');
    links = await response.json();
    renderLinks();
  } catch (error) { setMessage(error.message, 'error'); }
}

function renderLinks() {
  const query = searchInput.value.trim().toLowerCase();
  const filtered = links.filter((link) => `${link.code} ${link.url}`.toLowerCase().includes(query));
  linksBody.replaceChildren(...filtered.map(makeRow));
  const totalClicks = links.reduce((sum, link) => sum + link.clicks, 0);
  document.querySelector('#total-clicks').textContent = totalClicks.toLocaleString();
  document.querySelector('#active-links').textContent = links.length.toLocaleString();
  document.querySelector('#nav-count').textContent = links.length;
  document.querySelector('#result-count').textContent = links.length;
  document.querySelector('#showing-count').textContent = `Showing ${filtered.length} of ${links.length} link${links.length === 1 ? '' : 's'}`;
  emptyState.hidden = links.length > 0;
  noResults.hidden = links.length === 0 || filtered.length > 0;
  if (links.length) {
    const top = links.reduce((best, item) => item.clicks > best.clicks ? item : best, links[0]);
    document.querySelector('#top-link-value').textContent = `/${top.code}`;
    document.querySelector('#top-link-foot').textContent = `${top.clicks.toLocaleString()} click${top.clicks === 1 ? '' : 's'} so far`;
  } else {
    document.querySelector('#top-link-value').textContent = '—';
    document.querySelector('#top-link-foot').textContent = 'Waiting for your first click';
  }
}

function makeRow(link) {
  const row = document.createElement('tr');
  const shortCell = document.createElement('td');
  shortCell.className = 'short-cell';
  const shortAnchor = document.createElement('a');
  shortAnchor.href = `/${encodeURIComponent(link.code)}`;
  shortAnchor.target = '_blank';
  shortAnchor.rel = 'noopener noreferrer';
  shortAnchor.textContent = `${location.host}/${link.code}`;
  shortCell.append(shortAnchor);
  const destination = document.createElement('td');
  destination.className = 'destination-cell';
  destination.title = link.url;
  destination.textContent = link.url;
  const clicks = document.createElement('td');
  clicks.className = 'clicks-cell';
  clicks.textContent = link.clicks.toLocaleString();
  const created = document.createElement('td');
  created.className = 'created-cell';
  created.textContent = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(link.createdAt));
  const actions = document.createElement('td');
  actions.className = 'actions-cell';
  const copy = document.createElement('button');
  copy.className = 'copy-button';
  copy.type = 'button';
  copy.title = 'Copy short link';
  copy.setAttribute('aria-label', `Copy short link ${link.code}`);
  copy.textContent = '▢';
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(new URL(`/${encodeURIComponent(link.code)}`, location.origin).href);
      showToast('Short link copied to clipboard.');
    } catch { showToast('Clipboard access is unavailable in this browser.'); }
  });
  actions.append(copy);
  row.append(shortCell, destination, clicks, created, actions);
  return row;
}

function setMessage(text, type = '') {
  message.textContent = text;
  message.className = `form-message ${type}`;
}
function showToast(text) {
  toast.textContent = text;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2600);
}

loadLinks();
setInterval(loadLinks, 15000);
