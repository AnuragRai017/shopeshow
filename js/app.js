import { renderPosts, setAllPosts, escapeHtml } from './render.js';

const CATEGORIES = {
  aluminum: 'Aluminum',
  wood: 'Wood',
  iron: 'Iron',
  other: 'Other'
};

function applyBranding() {
  const name = SITE_CONFIG.businessName || 'Our Work';
  document.title = `${name} — ${SITE_CONFIG.tagline || 'Our Work'}`;
  document.getElementById('brand-name').textContent = name;
  document.getElementById('footer-brand').textContent = name;
  document.getElementById('page-desc').setAttribute(
    'content',
    `${SITE_CONFIG.tagline || 'Our work'}. Browse our work and enquire on WhatsApp.`
  );
  document.getElementById('hero-title').textContent = SITE_CONFIG.tagline || 'Custom Aluminum, Wood & Iron Work';
  const location = SITE_CONFIG.location ? ` — ${SITE_CONFIG.location}` : '';
  document.getElementById('contact-note').textContent = SITE_CONFIG.location
    ? `Serving ${SITE_CONFIG.location}. Tap the button to start a chat.`
    : '';
}

function waLink(message) {
  const number = (SITE_CONFIG.whatsappNumber || '').replace(/\D/g, '');
  const text = encodeURIComponent(message);
  return `https://wa.me/${number}?text=${text}`;
}

function setupGeneralWhatsApp() {
  const msg = `Hi ${SITE_CONFIG.businessName || 'there'}! I visited your website and I'd like to enquire about your work.`;
  document.querySelectorAll('.js-whatsapp-general').forEach((a) => {
    a.href = waLink(msg);
  });
}

function setupFilters() {
  const chips = document.querySelectorAll('#filters .chip');
  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      chips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      renderPosts(chip.dataset.filter);
    });
  });
}

function applyPosts(posts) {
  const normalized = posts.map((p) => ({
    id: p.id,
    title: p.title || 'Untitled work',
    category: CATEGORIES[p.category] ? p.category : 'other',
    description: p.description || '',
    mediaType: p.mediaType || 'image',
    mediaUrl: p.mediaUrl || ''
  }));
  setAllPosts(normalized, {
    waLink,
    categoryLabel: (c) => CATEGORIES[c]
  });
  renderPosts('all');
}

function isFirebaseConfigured() {
  const fb = SITE_CONFIG.firebase || {};
  return fb.apiKey && !fb.apiKey.startsWith('YOUR_');
}

async function loadPosts() {
  if (!isFirebaseConfigured()) {
    applyPosts(window.SAMPLE_POSTS || []);
    showEmptyIfNone();
    return;
  }
  const { initializeApp } = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js');
  const { getFirestore, collection, getDocs, query, orderBy } = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');
  const app = initializeApp(SITE_CONFIG.firebase);
  const db = getFirestore(app);
  const snap = await getDocs(query(collection(db, 'posts'), orderBy('createdAt', 'desc')));
  const posts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  applyPosts(posts);
  showEmptyIfNone();
}

function showEmptyIfNone() {
  const grid = document.getElementById('posts-grid');
  const empty = document.getElementById('empty-state');
  if (!grid.querySelector('.post-card')) empty.hidden = false;
}

applyBranding();
setupGeneralWhatsApp();
setupFilters();
loadPosts().catch((err) => {
  console.error('Failed to load posts:', err);
  showEmptyIfNone();
});
