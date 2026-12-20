# Smart Campus Collaboration System

A responsive web platform where students share project ideas, find teammates by skills and interests, discuss in forums and stay updated through notifications.

**Tech stack:** HTML, CSS, JavaScript (no frameworks), JSON

## Features

| Area | What it does |
|------|--------------|
| Accounts | Sign up, log in, log out (session kept in the browser) |
| Project ideas | Post ideas, search and filter by skill or status, close, reopen or delete your own |
| Join requests | Ask to join a project; owners accept or decline with one click |
| Teammate recommendations | Ranks students using skills and interests (see below) |
| Project recommendations | Dashboard suggests open projects that fit your skills |
| Discussion forums | Categories, new threads, replies, delete own thread |
| Profiles | Bio, department, year, skills, interests, project list, editable by the owner |
| Notifications | Join requests, accept/decline results, forum replies and skill-matched new projects, with an unread badge |
| Responsive UI | Works on desktop and mobile, with a collapsible menu and automatic dark mode |

## Running it

**Easiest:** double-click `index.html`.

**Or with a local server** (recommended, loads `data.json` directly):

```bash
cd smart-campus
python3 -m http.server 8000
# open http://localhost:8000
```

Demo login: `aarav@campus.edu` / `password123` (all seed users share this password).

## Project structure

```
smart-campus/
├── index.html   page shell
├── style.css    responsive styles, light and dark themes
├── app.js       routing, views, recommendation engine, forms
├── data.json    seed data: users, projects, threads, notifications
├── seed.js      copy of data.json so the app works from file://
└── README.md
```

If you edit `data.json`, regenerate `seed.js`:

```bash
echo "window.SEED = $(cat data.json);" > seed.js
```

To reset the app to the seed data, clear the site's localStorage in your browser (or run `localStorage.clear()` in the console).

## How the recommendations work

All scoring is in `app.js` and uses case-insensitive matching.

- **Teammates for you:** `3 × skills they have that your open projects need + 2 × shared interests + 1 × shared skills`
- **Teammates for a project:** `3 × matching skills needed + 1 × matching topic tags`
- **Projects for you:** `3 × your skills that match the project's needs + 1 × interests that match its tags`, shown as a match percentage

Results with a score of zero are hidden, and the rest are sorted highest first.

## Data model (JSON)

- **user:** `id, name, email, password, department, year, bio, skills[], interests[]`
- **project:** `id, title, description, ownerId, skillsNeeded[], tags[], members[], requests[], status, createdAt`
- **thread:** `id, category, title, body, authorId, createdAt, replies[]`
- **notification:** `id, userId, text, link, read, createdAt`

## Notes and limits

This is a front-end project. Data lives in `localStorage`, so it is per browser and not shared between users, and passwords are stored in plain text for demo purposes only.

To turn it into a real multi-user system, the natural next step is a backend (Node.js + Express with MongoDB or PostgreSQL), hashed passwords with JWT or session auth, and the same JSON shapes as API responses. Other good extensions: real-time chat, file uploads, and email notifications.
