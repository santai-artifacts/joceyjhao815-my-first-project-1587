import Database from "bun:sqlite";
import { mkdirSync } from "fs";

mkdirSync("./data", { recursive: true });

const db = new Database(process.env.DATABASE_URL || "./data/discography.db");

db.exec(`
  CREATE TABLE IF NOT EXISTS artists (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    bio TEXT,
    image_url TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS albums (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    artist_id INTEGER NOT NULL REFERENCES artists(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    year INTEGER,
    genre TEXT,
    cover_url TEXT,
    label TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS tracks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    album_id INTEGER NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    duration TEXT,
    track_number INTEGER,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    album_id INTEGER NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
    author TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

// Seed if empty
const count = db.query("SELECT COUNT(*) as n FROM artists").get() as { n: number };
if (count.n === 0) {
  const insertArtist = db.prepare("INSERT INTO artists (name, bio, image_url) VALUES (?, ?, ?)");
  const insertAlbum = db.prepare("INSERT INTO albums (artist_id, title, year, genre, cover_url, label) VALUES (?, ?, ?, ?, ?, ?)");
  const insertTrack = db.prepare("INSERT INTO tracks (album_id, title, duration, track_number) VALUES (?, ?, ?, ?)");

  const a1 = insertArtist.run(
    "Radiohead",
    "English rock band formed in Abingdon, Oxfordshire in 1985.",
    "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop"
  );
  const al1 = insertAlbum.run(a1.lastInsertRowid, "OK Computer", 1997, "Alternative Rock", "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=400&h=400&fit=crop", "Parlophone");
  [["Airbag","4:44",1],["Paranoid Android","6:23",2],["Subterranean Homesick Alien","4:27",3],["Exit Music","4:24",4],["Let Down","4:59",5],["Karma Police","4:21",6],["Fitter Happier","1:57",7],["Electioneering","3:50",8],["Climbing Up the Walls","4:45",9],["No Surprises","3:48",10],["Lucky","4:19",11],["The Tourist","5:24",12]].forEach(([t,d,n]) => insertTrack.run(al1.lastInsertRowid, t, d, n));

  const al2 = insertAlbum.run(a1.lastInsertRowid, "Kid A", 2000, "Electronic / Art Rock", "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&h=400&fit=crop", "Parlophone");
  [["Everything in Its Right Place","4:11",1],["Kid A","4:44",2],["The National Anthem","5:51",3],["How to Disappear Completely","5:55",4],["Treefingers","3:42",5],["Optimistic","5:15",6],["In Limbo","3:31",7],["Idioteque","5:09",8],["Morning Bell","4:35",9],["Motion Picture Soundtrack","7:01",10]].forEach(([t,d,n]) => insertTrack.run(al2.lastInsertRowid, t, d, n));

  const a2 = insertArtist.run(
    "Björk",
    "Icelandic singer, songwriter, and multi-instrumentalist. One of the most innovative artists of the modern era.",
    "https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=400&h=400&fit=crop"
  );
  const al3 = insertAlbum.run(a2.lastInsertRowid, "Homogenic", 1997, "Electronic / Art Pop", "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=400&h=400&fit=crop", "One Little Indian");
  [["Hunter","4:02",1],["Jóga","5:06",2],["Unravel","3:22",3],["Bachelorette","5:11",4],["All Neon Like","4:43",5],["5 Years","5:16",6],["Immature","4:17",7],["Alarm Call","4:16",8],["Pluto","3:21",9],["All Is Full of Love","4:47",10]].forEach(([t,d,n]) => insertTrack.run(al3.lastInsertRowid, t, d, n));

  const a3 = insertArtist.run(
    "Daft Punk",
    "French electronic music duo formed in Paris in 1993. Known for blending house, funk, and techno.",
    "https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=400&h=400&fit=crop"
  );
  const al4 = insertAlbum.run(a3.lastInsertRowid, "Random Access Memories", 2013, "Funk / Electronic", "https://images.unsplash.com/photo-1485579149621-3123dd979885?w=400&h=400&fit=crop", "Columbia");
  [["Give Life Back to Music","4:34",1],["The Game of Love","4:18",2],["Giorgio by Moroder","9:04",3],["Within","3:47",4],["Instant Crush","5:37",5],["Lose Yourself to Dance","5:53",6],["Touch","8:18",7],["Get Lucky","6:09",8],["Beyond","4:50",9],["Motherboard","5:40",10],["Fragments of Time","4:17",11],["Doin' it Right","4:11",12],["Contact","6:21",13]].forEach(([t,d,n]) => insertTrack.run(al4.lastInsertRowid, t, d, n));
}

export default db;
