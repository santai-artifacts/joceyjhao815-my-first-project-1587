import { Hono } from "hono";
import { serveStatic } from "hono/bun";
import db from "./db";

const app = new Hono();

// ── API ──────────────────────────────────────────────────────────────

// Artists
app.get("/api/artists", (c) => {
  const artists = db.query(`
    SELECT a.*, COUNT(DISTINCT al.id) as album_count
    FROM artists a
    LEFT JOIN albums al ON al.artist_id = a.id
    GROUP BY a.id ORDER BY a.name
  `).all();
  return c.json(artists);
});

app.get("/api/artists/:id", (c) => {
  const artist = db.query("SELECT * FROM artists WHERE id = ?").get(c.req.param("id"));
  if (!artist) return c.json({ error: "Not found" }, 404);
  const albums = db.query("SELECT * FROM albums WHERE artist_id = ? ORDER BY year DESC").all(c.req.param("id"));
  return c.json({ artist, albums });
});

app.post("/api/artists", async (c) => {
  const { name, bio, image_url } = await c.req.json();
  if (!name) return c.json({ error: "Name required" }, 400);
  const r = db.prepare("INSERT INTO artists (name, bio, image_url) VALUES (?, ?, ?)").run(name, bio || null, image_url || null);
  return c.json({ id: r.lastInsertRowid }, 201);
});

app.put("/api/artists/:id", async (c) => {
  const { name, bio, image_url } = await c.req.json();
  db.prepare("UPDATE artists SET name=?, bio=?, image_url=? WHERE id=?").run(name, bio, image_url, c.req.param("id"));
  return c.json({ ok: true });
});

app.delete("/api/artists/:id", (c) => {
  db.prepare("DELETE FROM artists WHERE id=?").run(c.req.param("id"));
  return c.json({ ok: true });
});

// Albums
app.get("/api/albums/:id", (c) => {
  const album = db.query("SELECT al.*, a.name as artist_name FROM albums al JOIN artists a ON a.id = al.artist_id WHERE al.id = ?").get(c.req.param("id"));
  if (!album) return c.json({ error: "Not found" }, 404);
  const tracks = db.query("SELECT * FROM tracks WHERE album_id = ? ORDER BY track_number").all(c.req.param("id"));
  return c.json({ album, tracks });
});

app.post("/api/albums", async (c) => {
  const { artist_id, title, year, genre, cover_url, label } = await c.req.json();
  if (!artist_id || !title) return c.json({ error: "artist_id and title required" }, 400);
  const r = db.prepare("INSERT INTO albums (artist_id, title, year, genre, cover_url, label) VALUES (?, ?, ?, ?, ?, ?)").run(artist_id, title, year || null, genre || null, cover_url || null, label || null);
  return c.json({ id: r.lastInsertRowid }, 201);
});

app.put("/api/albums/:id", async (c) => {
  const { title, year, genre, cover_url, label } = await c.req.json();
  db.prepare("UPDATE albums SET title=?, year=?, genre=?, cover_url=?, label=? WHERE id=?").run(title, year, genre, cover_url, label, c.req.param("id"));
  return c.json({ ok: true });
});

app.delete("/api/albums/:id", (c) => {
  db.prepare("DELETE FROM albums WHERE id=?").run(c.req.param("id"));
  return c.json({ ok: true });
});

// Tracks
app.post("/api/tracks", async (c) => {
  const { album_id, title, duration, track_number } = await c.req.json();
  if (!album_id || !title) return c.json({ error: "album_id and title required" }, 400);
  const r = db.prepare("INSERT INTO tracks (album_id, title, duration, track_number) VALUES (?, ?, ?, ?)").run(album_id, title, duration || null, track_number || null);
  return c.json({ id: r.lastInsertRowid }, 201);
});

app.delete("/api/tracks/:id", (c) => {
  db.prepare("DELETE FROM tracks WHERE id=?").run(c.req.param("id"));
  return c.json({ ok: true });
});

// Reviews
app.get("/api/albums/:id/reviews", (c) => {
  const albumId = c.req.param("id");
  const album = db.query("SELECT * FROM albums WHERE id = ?").get(albumId);
  if (!album) return c.json({ error: "Album not found" }, 404);

  const albumReviews = db.query(`
    SELECT r.*,
           (SELECT COUNT(*) FROM reviews WHERE album_id = ?) as review_count,
           (SELECT COALESCE(AVG(rating), 0) FROM reviews WHERE album_id = ?) as avg_rating
    FROM reviews r
    WHERE r.album_id = ?
    ORDER BY r.created_at DESC
  `, albumId, albumId, albumId).all();

  return c.json({ albumReviews });
});

app.post("/api/albums/:id/reviews", async (c) => {
  const albumId = c.req.param("id");
  const album = db.query("SELECT * FROM albums WHERE id = ?").get(albumId);
  if (!album) return c.json({ error: "Album not found" }, 404);

  const { author, rating, comment } = await c.req.json();
  if (!author || rating == null) {
    return c.json({ error: "Author and rating are required" }, 400);
  }
  if (rating < 1 || rating > 5) {
    return c.json({ error: "Rating must be between 1 and 5" }, 400);
  }

  const r = db.prepare("INSERT INTO reviews (album_id, author, rating, comment) VALUES (?, ?, ?, ?)").run(albumId, author, rating, comment || null);
  return c.json({ id: r.lastInsertRowid }, 201);
});

app.delete("/api/reviews/:id", (c) => {
  db.prepare("DELETE FROM reviews WHERE id=?").run(c.req.param("id"));
  return c.json({ ok: true });
});

// Search
app.get("/api/search", (c) => {
  const q = `%${c.req.query("q") || ""}%`;
  const artists = db.query("SELECT * FROM artists WHERE name LIKE ? LIMIT 5").all(q);
  const albums = db.query("SELECT al.*, a.name as artist_name FROM albums al JOIN artists a ON a.id=al.artist_id WHERE al.title LIKE ? LIMIT 5").all(q);
  return c.json({ artists, albums });
});

// ── Static ────────────────────────────────────────────────────────────
app.get("*", serveStatic({ root: `${import.meta.dir}/public` }));
app.get("*", (c) => c.redirect("/"));

export default { port: process.env.PORT || 3000, fetch: app.fetch };
