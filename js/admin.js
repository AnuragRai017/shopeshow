const $ = (id) => document.getElementById(id);

function isFirebaseConfigured() {
  const fb = SITE_CONFIG.firebase || {};
  return fb.apiKey && !fb.apiKey.startsWith('YOUR_');
}

function detectKind(url) {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  if (yt) return { type: 'youtube', url: `https://www.youtube.com/embed/${yt[1]}` };
  if (/\.(mp4|webm|mov)(\?|$)/i.test(url)) return { type: 'video', url };
  if (/\.(mp3|wav|ogg|m4a)(\?|$)/i.test(url)) return { type: 'audio', url };
  return { type: 'image', url };
}

function mediaTypeFromFile(file) {
  if (file.type.startsWith('video/')) return 'video';
  if (file.type.startsWith('audio/')) return 'audio';
  return 'image';
}

let pickedFile = null;

function showPreview(file) {
  const img = $('file-preview');
  const vid = $('video-preview');
  const aud = $('audio-preview');
  [img, vid, aud].forEach((el) => {
    el.classList.remove('show');
    el.removeAttribute('src');
  });
  if (!file) return;
  const url = URL.createObjectURL(file);
  if (file.type.startsWith('video/')) { vid.src = url; vid.classList.add('show'); }
  else if (file.type.startsWith('audio/')) { aud.src = url; aud.classList.add('show'); }
  else { img.src = url; img.classList.add('show'); }
}

function setStatus(el, text, ok) {
  el.textContent = text;
  el.className = `status ${ok ? 'ok' : 'err'}`;
}

async function main() {
  if (!isFirebaseConfigured()) {
    $('setup-warning').hidden = false;
    $('login-card').hidden = true;
    return;
  }

  const { initializeApp } = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js');
  const authMod = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js');
  const fsMod = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');
  const stMod = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js');

  const app = initializeApp(SITE_CONFIG.firebase);
  const auth = authMod.getAuth(app);
  const db = fsMod.getFirestore(app);
  const storage = stMod.getStorage(app);

  authMod.onAuthStateChanged(auth, (user) => {
    const loggedIn = !!user;
    $('login-card').hidden = loggedIn;
    $('admin-panel').hidden = !loggedIn;
    $('logout-btn').hidden = !loggedIn;
    if (loggedIn) loadPosts();
  });

  $('logout-btn').addEventListener('click', () => authMod.signOut(auth));

  $('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    setStatus($('login-status'), 'Logging in…', true);
    try {
      await authMod.signInWithEmailAndPassword(auth, $('login-email').value, $('login-password').value);
      $('login-status').textContent = '';
    } catch (err) {
      setStatus($('login-status'), 'Login failed: ' + err.message, false);
    }
  });

  $('post-file').addEventListener('change', (e) => {
    pickedFile = e.target.files[0] || null;
    if (pickedFile) $('post-url').value = '';
    showPreview(pickedFile);
  });

  $('post-url').addEventListener('input', (e) => {
    if (e.target.value) {
      pickedFile = null;
      $('post-file').value = '';
      showPreview(null);
    }
  });

  $('post-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('submit-btn');
    const status = $('post-status');
    const title = $('post-title').value.trim();
    const desc = $('post-desc').value.trim();
    const category = $('post-category').value;
    const urlValue = $('post-url').value.trim();

    if (!pickedFile && !urlValue) {
      setStatus(status, 'Add a file or paste a media link first.', false);
      return;
    }

    btn.disabled = true;
    try {
      let media = null;
      if (pickedFile) {
        setStatus(status, 'Uploading media…', true);
        const type = mediaTypeFromFile(pickedFile);
        const safeName = pickedFile.name.replace(/[^\w.-]+/g, '_');
        const path = `posts/${Date.now()}_${safeName}`;
        const ref = stMod.ref(storage, path);
        await stMod.uploadBytes(ref, pickedFile);
        const mediaUrl = await stMod.getDownloadURL(ref);
        media = { type, url: mediaUrl, path };
      } else {
        media = { ...detectKind(urlValue), path: null };
      }

      setStatus(status, 'Publishing…', true);
      await fsMod.addDoc(fsMod.collection(db, 'posts'), {
        title,
        category,
        description: desc,
        mediaType: media.type,
        mediaUrl: media.url,
        filePath: media.path,
        createdAt: Date.now()
      });

      $('post-form').reset();
      pickedFile = null;
      showPreview(null);
      setStatus(status, 'Published!', true);
      loadPosts();
    } catch (err) {
      setStatus(status, 'Failed: ' + err.message, false);
    } finally {
      btn.disabled = false;
    }
  });

  async function loadPosts() {
    const list = $('admin-post-list');
    list.innerHTML = '';
    const snap = await fsMod.getDocs(fsMod.query(
      fsMod.collection(db, 'posts'),
      fsMod.orderBy('createdAt', 'desc')
    ));
    $('no-posts').hidden = !snap.empty;
    for (const docSnap of snap.docs) {
      const post = docSnap.data();
      const row = document.createElement('div');
      row.className = 'admin-post';

      const thumb = document.createElement('img');
      thumb.alt = '';
      thumb.src = post.mediaType === 'image' || post.mediaType === 'youtube'
        ? (post.mediaType === 'youtube' ? `https://i.ytimg.com/vi/${post.mediaUrl.split('/').pop()}/mqdefault.jpg` : post.mediaUrl)
        : '';
      thumb.addEventListener('error', () => (thumb.style.visibility = 'hidden'));
      row.appendChild(thumb);

      const meta = document.createElement('div');
      meta.className = 'meta';
      const strong = document.createElement('strong');
      strong.textContent = post.title;
      const span = document.createElement('span');
      span.textContent = post.category;
      meta.appendChild(strong);
      meta.appendChild(span);
      row.appendChild(meta);

      const del = document.createElement('button');
      del.className = 'btn btn-danger';
      del.textContent = 'Delete';
      del.addEventListener('click', () => deletePost(docSnap.id, post, del));
      row.appendChild(del);

      list.appendChild(row);
    }
  }

  async function deletePost(id, post, btn) {
    if (!confirm(`Delete "${post.title}"?`)) return;
    btn.disabled = true;
    try {
      if (post.filePath) {
        await stMod.deleteObject(stMod.ref(storage, post.filePath)).catch(() => {});
      }
      await fsMod.deleteDoc(fsMod.doc(db, 'posts', id));
      loadPosts();
    } catch (err) {
      alert('Delete failed: ' + err.message);
      btn.disabled = false;
    }
  }
}

main().catch((err) => console.error(err));
