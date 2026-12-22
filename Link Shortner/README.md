# Shortlink Studio

A responsive URL shortener built with Node.js and Express. Create shareable links, choose an optional custom alias, redirect visitors, and see click totals in an analytics dashboard.

## Project checklist

- [x] Responsive dashboard for desktop and mobile
- [x] Create short links from HTTP/HTTPS URLs
- [x] Generate a short code or choose a custom alias
- [x] Redirect short URLs to their destinations
- [x] Count clicks and record the latest visit time
- [x] Show active links, total clicks, top link, and a searchable list
- [x] Persist link data between restarts

## Structure and data flow

- `server.js` serves the static dashboard and exposes the REST API.
- `public/index.html`, `public/styles.css`, and `public/app.js` make up the responsive client.
- `POST /api/links` validates the destination, generates or reserves an alias, and saves a record.
- `GET /api/links` returns links for the dashboard.
- `GET /:code` increments the click count, records the visit time, and redirects with HTTP 302.
- Link records are stored in `data/links.json`, created automatically on first use.

Each record contains an ID, code, destination URL, click count, creation timestamp, and last-click timestamp. The JSON file is suitable for learning and a single local process. For a multi-user or production service, replace the storage helpers with MongoDB and add authentication, rate limiting, and abuse controls.

## Run locally

1. Install Node.js 20 or newer.
2. In this folder, run `npm install`.
3. Start the app with `npm start` (or `npm run dev` while developing).
4. Open `http://localhost:3000`.

Set `PORT` to change the listening port. Set `BASE_URL` for a public hostname, such as `https://s.example.com`.

## API examples

```sh
curl -X POST http://localhost:3000/api/links -H "Content-Type: application/json" -d "{\"url\":\"https://example.com/a/very/long/path\"}"
```

```sh
curl -X POST http://localhost:3000/api/links -H "Content-Type: application/json" -d "{\"url\":\"https://example.com\",\"customCode\":\"hello\"}"
```

`GET /api/health` returns `{ "status": "ok" }`.
