const posts = document.getElementById('posts');
const message = document.getElementById('status');
const dateFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC'
});
const mediaPath = /^media\/[a-f0-9]{64}\.(png|jpe?g|webp|gif|mp4|mov)$/;

function link(href, label) {
  const a = document.createElement('a');
  a.href = href;
  a.textContent = label;
  return a;
}

function attachment(path, index) {
  const video = /\.(mp4|mov)$/.test(path);
  const label = `${video ? 'Video' : 'Image'} ${index + 1} from @clankerware`;
  const item = video ? document.createElement('video') : link(path, '');
  const media = video ? item : document.createElement('img');
  if (video) {
    media.controls = true;
    media.playsInline = true;
    media.preload = 'metadata';
    media.setAttribute('aria-label', label);
  } else {
    media.loading = 'lazy';
    media.alt = label;
    item.append(media);
  }
  media.addEventListener('error', () => item.replaceWith(link(path, `Open ${label.toLowerCase()}`)));
  media.src = path;
  return item;
}

function renderPost({ id, publishedAt, text, media }) {
  const article = document.createElement('article');
  article.id = `post-${id}`;
  article.tabIndex = -1;
  const date = document.createElement('time');
  date.dateTime = publishedAt;
  date.textContent = `${dateFormat.format(new Date(publishedAt))} UTC`;
  const permalink = link(`#${article.id}`, '');
  permalink.append(date);
  article.setAttribute('aria-label', `Update from ${date.textContent}`);
  const byline = document.createElement('div');
  byline.className = 'byline';
  byline.append(link('https://x.com/clankerware', '@clankerware'), permalink);
  article.append(byline);
  if (text) {
    const body = document.createElement('p');
    body.textContent = text;
    article.append(body);
  }
  const paths = media.filter(path => typeof path === 'string' && mediaPath.test(path));
  if (paths.length) {
    const gallery = document.createElement('div');
    gallery.className = 'gallery';
    gallery.append(...paths.map(attachment));
    article.append(gallery);
  }
  article.append(link(`https://x.com/clankerware/status/${id}`, 'View on X ↗'));
  return article;
}

function showTarget() {
  if (!/^#post-\d+$/.test(location.hash)) return;
  const target = document.getElementById(location.hash.slice(1));
  if (target) {
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: 'instant' });
  }
}

async function load() {
  message.textContent = 'Loading updates…';
  try {
    const response = await fetch('posts.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error('Feed unavailable');
    const data = await response.json();
    const entries = data.filter(post => post && typeof post.id === 'string' && /^\d+$/.test(post.id)
      && typeof post.text === 'string' && Array.isArray(post.media)
      && typeof post.publishedAt === 'string' && Number.isFinite(Date.parse(post.publishedAt)));
    if (data.length && !entries.length) throw new Error('Invalid feed');
    if (!entries.length) {
      message.replaceChildren('No updates yet. ', link('https://x.com/clankerware', 'Follow @clankerware on X ↗'));
      return;
    }
    message.replaceChildren();
    posts.append(...entries.map(renderPost));
    showTarget();
    window.addEventListener('hashchange', showTarget);
  } catch {
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.textContent = 'Try again';
    retry.addEventListener('click', load);
    message.replaceChildren('Couldn’t load updates. ', retry);
  }
}

load();
