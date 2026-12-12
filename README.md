# Client Work Showcase Website

A single-page website where the client posts their finished work (aluminum, wood, iron —
photos, videos and audio), and customers browse it and enquire directly on WhatsApp with a
pre-filled message about the exact post they are interested in.

Includes an **admin panel** (`admin.html`) protected by login, where the client adds and
deletes posts himself — no code changes needed for everyday use.

## Files

```
index.html        Public website (hero, filterable gallery, WhatsApp buttons)
admin.html        Admin panel (login, add/delete posts with media upload)
css/style.css     All styling
js/config.js      ⭐ Business name, WhatsApp number, Firebase keys — the only file to edit
js/app.js         Public site logic
js/render.js      Post card rendering and category filters
js/sample-data.js Demo posts shown until Firebase is configured
js/admin.js       Admin panel logic
```

## Quick start (preview)

Open `index.html` in a browser. Until Firebase is configured, the site shows 4 sample posts
so you can see the design. The WhatsApp buttons will not work until you set the real number.

## One-time setup (about 15 minutes)

### 1. Set the business details

Open `js/config.js` and change:

- `businessName` — the client's business name
- `tagline` — the headline on the homepage
- `whatsappNumber` — WhatsApp number in international format, digits only
  (e.g. India: `"919876543210"`). This is the number customers will chat with.
- `location` — optional, shown near the contact button

### 2. Create a free Firebase project (for the admin panel and media storage)

1. Go to <https://console.firebase.google.com> and click **Add project** (free "Spark" plan).
2. In the project, click the **web icon (`</>`)** to register a web app, then copy the
   `firebaseConfig` values (apiKey, authDomain, projectId, storageBucket, messagingSenderId,
   appId) into the `firebase` section of `js/config.js`.
3. **Authentication** → Get started → enable **Email/Password** → Users tab → **Add user**.
   Set the client's email and a strong password. This is what they log in with at `admin.html`.
4. **Firestore Database** → Create database → Start in **production mode** → pick a region.
5. **Storage** → Get started → accept the default rules.

### 3. Set security rules (who can read/write)

**Firestore → Rules** — replace with:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /posts/{postId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

**Storage → Rules** — replace with:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /posts/{file} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

This means: anyone can **view** the work; only a logged-in admin can **add/delete** posts.

### 4. Publish the site

Any static host works. With GitHub Pages (free):

1. Push this folder to a GitHub repository.
2. Repository **Settings → Pages** → Source: *Deploy from a branch* → branch `main`, folder
   `/ (root)` → Save.
3. The site is live at `https://<username>.github.io/<repo>/` and the admin panel at
   `.../admin.html`.

Then in the admin panel the client simply logs in, fills in **Title / Material /
Description**, picks a photo, video or audio file (or pastes a YouTube/Drive link), and
clicks **Publish post** — it appears on the site immediately.

## How customers enquire

Every post has an **Enquire on WhatsApp** button that opens a chat with the client with a
pre-filled message like:

> Hi! I saw your wood work "Teak Wood Main Door" on your website and I'd like to enquire
> about getting similar work done.

The header, contact section and floating button all open WhatsApp too.
