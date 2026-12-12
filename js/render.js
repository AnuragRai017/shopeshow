let allPosts = [];
let context = null;

export function setAllPosts(posts, ctx) {
  allPosts = posts;
  context = ctx;
}

export function renderPosts(filter) {
  const grid = document.getElementById('posts-grid');
  const empty = document.getElementById('empty-state');
  grid.querySelectorAll('.post-card').forEach((el) => el.remove());
  const visible = allPosts.filter((p) => filter === 'all' || p.category === filter);

  if (visible.length === 0) {
    const anyPosted = allPosts.length > 0;
    empty.hidden = anyPosted;
    empty.querySelector('p').textContent = anyPosted
      ? 'No work in this category yet — check the other materials!'
      : 'No work posted yet. Please check back soon!';
    return;
  }
  empty.hidden = true;

  for (const post of visible) {
    grid.appendChild(createCard(post));
  }
}

function createCard(post) {
  const card = document.createElement('article');
  card.className = 'post-card';
  card.dataset.category = post.category;

  const media = document.createElement('div');
  media.className = 'post-media';
  media.appendChild(buildMedia(post));
  card.appendChild(media);

  const body = document.createElement('div');
  body.className = 'post-body';

  const head = document.createElement('div');
  head.className = 'post-head';
  const title = document.createElement('h3');
  title.textContent = post.title;
  const badge = document.createElement('span');
  badge.className = `badge badge-${post.category}`;
  badge.textContent = context.categoryLabel(post.category);
  head.appendChild(title);
  head.appendChild(badge);
  body.appendChild(head);

  if (post.description) {
    const desc = document.createElement('p');
    desc.className = 'post-desc';
    desc.textContent = post.description;
    body.appendChild(desc);
  }

  const cta = document.createElement('a');
  cta.className = 'btn btn-whatsapp btn-block';
  cta.href = context.waLink(
    `Hi! I saw your ${context.categoryLabel(post.category).toLowerCase()} work "${post.title}" on your website and I'd like to enquire about getting similar work done.`
  );
  cta.target = '_blank';
  cta.rel = 'noopener';
  cta.textContent = 'Enquire on WhatsApp';
  body.appendChild(cta);

  card.appendChild(body);
  return card;
}

function buildMedia(post) {
  if (post.mediaType === 'video' && post.mediaUrl) {
    const video = document.createElement('video');
    video.controls = true;
    video.preload = 'metadata';
    video.playsInline = true;
    video.src = post.mediaUrl;
    return video;
  }
  if (post.mediaType === 'audio' && post.mediaUrl) {
    const wrap = document.createElement('div');
    wrap.className = 'audio-wrap';
    const icon = document.createElement('div');
    icon.className = 'audio-icon';
    icon.textContent = '🎧';
    const audio = document.createElement('audio');
    audio.controls = true;
    audio.preload = 'metadata';
    audio.src = post.mediaUrl;
    wrap.appendChild(icon);
    wrap.appendChild(audio);
    return wrap;
  }
  const img = document.createElement('img');
  img.loading = 'lazy';
  img.alt = post.title;
  img.src = post.mediaUrl || '';
  img.addEventListener('error', () => {
    img.replaceWith(fallbackMedia());
  });
  return img;
}

function fallbackMedia() {
  const div = document.createElement('div');
  div.className = 'media-fallback';
  div.textContent = 'No preview available';
  return div;
}
