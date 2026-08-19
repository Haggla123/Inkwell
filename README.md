# Inkwell — Blogging Platform

A full-stack blogging platform rebuilt with **React + Vite**, **Node.js / Express**, and **MongoDB**.

Faithfully re-implements the original Firebase/Firestore version with a clean self-hosted stack.

---

## ✨ Features

| Feature | Details |
|---|---|
| **Auth** | JWT-based register/login, persistent sessions via localStorage |
| **Roles** | Reader · Writer · Admin — role-gated routes and UI |
| **Post editor** | Markdown with live preview, cover image upload, tags, categories, schedule |
| **Feed** | Infinite-scroll with Intersection Observer, trending sidebar |
| **Post detail** | Full markdown rendering, likes, bookmarks, share, threaded comments/replies |
| **Profile** | Public profile with follow/unfollow, post list |
| **Dashboard** | Stats cards + post table with status tabs (all / published / draft / scheduled) |
| **Search** | Full-text search + category filter pills |
| **Bookmarks** | Per-user saved posts |
| **Settings** | Avatar upload, profile edit, password change |
| **Admin panel** | User list with role selector + ban toggle, all posts with delete |
| **Dark mode** | CSS variable system, persisted to localStorage |
| **Image uploads** | Multer → `/uploads/`, proxied through Vite in dev |

---

## 🗂 Project Structure

```
inkwell/
├── server/                  # Express API
│   ├── config/db.js
│   ├── middleware/auth.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Post.js
│   │   └── Social.js        # Comment, Like, Bookmark, Follow
│   ├── routes/
│   │   ├── auth.js
│   │   ├── posts.js
│   │   ├── comments.js
│   │   ├── users.js
│   │   ├── admin.js
│   │   └── upload.js
│   ├── uploads/             # Served statically
│   ├── .env.example
│   └── index.js
│
└── client/                  # React + Vite SPA
    ├── src/
    │   ├── api/index.js      # Axios + all API helpers
    │   ├── context/          # AuthContext, ThemeContext
    │   ├── components/       # Navbar, PostCard, Skeletons, FollowButton, ProtectedRoute
    │   ├── pages/            # Home, Auth, PostDetail, EditorPage, Dashboard,
    │   │                     # Profile, Search, Admin, Settings, Bookmarks, Legal
    │   ├── lib/utils.js
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css         # Full design system (CSS vars, dark mode, prose)
    ├── tailwind.config.js
    ├── vite.config.js
    └── index.html
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js ≥ 18
- MongoDB running locally (`mongod`) **or** a [MongoDB Atlas](https://cloud.mongodb.com) URI

---

### 1 — Server

```bash
cd server
npm install
cp .env.example .env
# Edit .env with your MONGODB_URI and a strong JWT_SECRET
mkdir -p uploads
npm run dev        # runs on http://localhost:5000
```

**`.env` minimum:**
```
MONGODB_URI=mongodb://localhost:27017/inkwell
JWT_SECRET=change_this_to_something_long_and_random
CLIENT_URL=http://localhost:5173
```

---

### 2 — Client

```bash
cd client
npm install
npm run dev        # runs on http://localhost:5173
```

Vite proxies `/api` and `/uploads` to `localhost:5000` automatically.

---

### 3 — Make yourself Admin

After registering your first account, open a MongoDB shell or Compass and run:

```js
// mongosh
use inkwell
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

Then re-login. The Admin Panel and writer features will unlock.

---

## 🌐 API Reference

### Auth  (`/api/auth`)
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/register` | — | Create account |
| POST | `/login` | — | Login, returns JWT |
| GET | `/me` | ✅ | Current user |
| PUT | `/profile` | ✅ | Update display name, bio, photo, social links |
| PUT | `/change-password` | ✅ | Change password |

### Posts  (`/api/posts`)
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | optional | Feed — supports `?page&limit&category&tag&search` |
| GET | `/trending` | — | Top 5 by views + likes |
| GET | `/my` | ✅ | Authenticated user's posts |
| GET | `/bookmarks` | ✅ | Bookmarked posts |
| GET | `/:id` | optional | Single post + related, increments views |
| POST | `/` | writer | Create post |
| PUT | `/:id` | author/admin | Update post |
| DELETE | `/:id` | author/admin | Delete post |
| POST | `/:id/like` | ✅ | Toggle like |
| POST | `/:id/bookmark` | ✅ | Toggle bookmark |

### Comments  (`/api/posts/:postId/comments`)
| Method | Path | Auth |
|---|---|---|
| GET | `/` | — |
| POST | `/` | ✅ |
| DELETE | `/:commentId` | author/admin |

### Users  (`/api/users`)
| Method | Path | Auth |
|---|---|---|
| GET | `/:id` | optional |
| POST | `/:id/follow` | ✅ |

### Admin  (`/api/admin`) — admin only
`GET /stats` · `GET /users` · `PUT /users/:id/role` · `PUT /users/:id/ban`
`GET /posts` · `DELETE /posts/:id`

### Upload  (`/api/upload`)
`POST /image` — multipart/form-data, field name `image`, returns `{ url }`

---

## 🎨 Design System

- **Fonts:** Playfair Display (headings) · DM Sans (body) · JetBrains Mono (code)
- **Colours:** Warm parchment / ink tones — `var(--bg)`, `var(--surface)`, `var(--accent)`
- **Dark mode:** CSS variable swap via `.dark` class on `<html>`
- **Utilities:** `.btn`, `.btn-primary`, `.btn-outline`, `.btn-ghost`, `.card`, `.input`, `.label`, `.badge`, `.skeleton`, `.prose-inkwell`

---

## 🛳 Deployment

**Server → Render / Railway**
- Set `NODE_ENV=production`, `MONGODB_URI` (Atlas), `JWT_SECRET`, `CLIENT_URL`
- The `uploads/` folder is ephemeral on Render free tier — consider Cloudinary for persistent images

**Client → Vercel / Netlify**
- `npm run build` → deploy `dist/`
- Set `VITE_API_URL` if your API is on a different domain and update `vite.config.js`

---

## 🔭 What's next

- Rich text editor (Tiptap / Lexical) instead of plain markdown textarea
- Email notifications via Nodemailer on follow / comment
- Scheduled post cron job (`node-cron`) — model & route already support `scheduledAt`
- Paywall / subscription tiers (Paystack integration — same pattern as your charity app)
- Full-text search index in MongoDB: `db.posts.createIndex({ title: "text", content: "text" })`
