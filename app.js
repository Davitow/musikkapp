const express = require("express");
const path = require("path");
const bcrypt = require("bcrypt");
const sqlite3 = require('better-sqlite3');
const session = require('express-session');
const dotenv = require('dotenv');

dotenv.config();
 
const db = sqlite3('./Musikk.db', { verbose: console.log }); 

const saltRounds = 10;
const app = express();
const staticPath = path.join(__dirname, 'public');

app.use(express.json());

//----------------Lager session med signert cookies for sikkerhet----------------//
app.use(session({
  secret: "superhemmelig",
  resave: false,
  saveUninitialized: false
}));

//----------------Register----------------//
app.post("/register", async (req, res) => {
  const { username, password } = req.body;

  try {
    const hashed = await bcrypt.hash(password, 10);

    const result = db.prepare(`
      INSERT INTO Users (username, password)
      VALUES (?, ?)
    `).run(username, hashed);

    res.json({ message: "Bruker opprettet!" });

  } catch (err) {
    res.status(500).json({ error: "Kunne ikke registrere bruker" });
  }
});

//----------------Login----------------//
app.post("/login", async (req, res) => {
  const { username, password } = req.body;

  const user = db.prepare(`
    SELECT * FROM Users WHERE username = ?
  `).get(username);

  if (!user) return res.status(400).json({ error: "Finnes ikke" });

  const ok = await bcrypt.compare(password, user.password);

  if (!ok) return res.status(400).json({ error: "Feil passord" });

  req.session.userId = user.id;

  res.json({ message: "Logget inn!" });
});

app.get("/me", (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Ikke logget inn" });
  }

  res.json({ userId: req.session.userId });
});

// ---------------- LOGOUT ---------------- //
app.post("/logout", (req, res) => {
  req.session.destroy(err => {
    if (err) {
      return res.status(500).json({ error: "Kunne ikke logge ut" });
    }

    res.clearCookie("connect.sid"); // fjerner session cookie
    res.json({ message: "Logget ut" });
  });
});

//---------------------LEGG TIL SANG----------------------//
app.post("/add-song", (req, res) => {
  let { song, artist, album } = req.body;

  const userId = req.session.userId;
  
  if (!userId) {
  return res.status(401).json({ error: "Ikke logget inn" });
}

  // normaliser (unngå duplikater)
  song = song.trim().toLowerCase();
  artist = artist.trim().toLowerCase();
  album = album ? album.trim().toLowerCase() : null;

  try {
    // ---------------- ARTIST ---------------- //
    let artistRow = db
      .prepare("SELECT id FROM Artist WHERE name = ?")
      .get(Artist);

    let artistId;

    if (artistRow) {
      artistId = artistRow.id;
    } else {
      const result = db
        .prepare("INSERT INTO Artist (name, recordlable) VALUES (?, ?)")
        .run(artist, "unknown");

      artistId = result.lastInsertRowid;
    }

    // ---------------- ALBUM ---------------- //
    let albumId = null;

    if (album) {
      let albumRow = db
        .prepare("SELECT id FROM Album WHERE name = ? AND idArtist = ?")
        .get(Album, idArtist);

      if (albumRow) {
        albumId = albumRow.id;
      } else {
        const result = db
          .prepare(
            "INSERT INTO Album (name, recordlable, duration, idArtist) VALUES (?, ?, ?, ?)"
          )
          .run(album, "unknown", "0", artistId);

        albumId = result.lastInsertRowid;
      }
    }

    // ---------------- SONG ---------------- //
    let songRow = db
      .prepare("SELECT id FROM Songs WHERE name = ? AND idArtist = ?")
      .get(song, idArtist);

    let songId;

    if (songRow) {
      songId = songRow.id;
    } else {
      const result = db
        .prepare(
          "INSERT INTO Songs (name, idArtist, idAlbum) VALUES (?, ?, ?)"
        )
        .run(song, artistId, albumId);

      songId = result.lastInsertRowid;
    }

    // ---------------- USER LIST ---------------- //
    const existing = db
      .prepare(
        "SELECT * FROM user_songs WHERE idUser = ? AND idSong = ?"
      )
      .get(idUser, idSong);

    if (!existing) {
      db.prepare(
        "INSERT INTO user_songs (idUser, idSong) VALUES (?, ?)"
      ).run(userId, songId);
    }

    res.json({ message: "Sang lagt til i listen!" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Noe gikk galt" });
  }
});

// ---------------- GET USER SONGS ---------------- //
app.get("/my-songs", (req, res) => {
  const userId = req.session.userId;
  
  if (!userId) {
  return res.status(401).json({ error: "Ikke logget inn" });
}

  const songs = db.prepare(`
    SELECT 
      Songs.name as song,
      Artist.name as artist,
      Album.name as album,
      user_songs.isListened
    FROM user_songs
    JOIN Songs ON Songs.id = user_songs.idSong
    JOIN Artist ON Artist.id = Songs.idArtist
    LEFT JOIN Album ON Album.id = Songs.idAlbum
    WHERE user_songs.idUser = ?
  `).all(userId);

  res.json(songs);
});

// ---------------- ADD ALBUM ---------------- //
app.post("/add-album", express.json(), (req, res) => {
  let { album, artist } = req.body;
  const userId = req.session.userId;
  
  if (!userId) {
  return res.status(401).json({ error: "Ikke logget inn" });
}

  album = album.trim().toLowerCase();
  artist = artist.trim().toLowerCase();

  try {
    // -------- ARTIST --------
    let artistRow = db
      .prepare("SELECT id FROM Artist WHERE name = ?")
      .get(artist);

    let artistId;

    if (artistRow) {
      artistId = artistRow.id;
    } else {
      const result = db
        .prepare("INSERT INTO Artist (name, recordlable) VALUES (?, ?)")
        .run(artist, "unknown");

      artistId = result.lastInsertRowid;
    }

    // -------- ALBUM --------
    let albumRow = db
      .prepare("SELECT id FROM Album WHERE name = ? AND idArtist = ?")
      .get(album, artistId);

    let albumId;

    if (albumRow) {
      albumId = albumRow.id;
    } else {
      const result = db
        .prepare(
          "INSERT INTO Album (name, recordlable, duration, idArtist) VALUES (?, ?, ?, ?)"
        )
        .run(album, "unknown", "0", artistId);

      albumId = result.lastInsertRowid;
    }

    console.log("albumId:", albumId);
    console.log("userId:", userId);

    const exists = db
      .prepare("SELECT * FROM user_albums WHERE idUser = ? AND idAlbum = ?")
      .get(userId, albumId);

    if (!exists) {
      db.prepare(
        "INSERT INTO user_albums (idUser, idAlbum) VALUES (?, ?)"
      ).run(userId, albumId);
    }

    res.json({ message: "Album lagt til!" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Feil ved lagring av album" });
  }
});

//-----------GET USER ALBUMS------------//
app.get("/my-albums", (req, res) => {
  const userId = req.session.userId;
  
  if (!userId) {
  return res.status(401).json({ error: "Ikke logget inn" });
}

  const albums = db.prepare(`
    SELECT 
      Album.id as id,
      Album.name as album,
      Artist.name as artist,
  user_albums.progress
    FROM user_albums
    JOIN Album ON Album.id = user_albums.idAlbum
    JOIN Artist ON Artist.id = Album.idArtist
    WHERE user_albums.idUser = ?
  `).all(userId);

  res.json(albums);
});

//--------------------Fjern/Fullfør--------------------//
app.delete("/remove-album/:id", (req, res) => {
  //const userId = req.session.userId; Bruk etter login er lagt til
  const userId = req.session.userId;
  
  if (!userId) {
  return res.status(401).json({ error: "Ikke logget inn" });
}

  const albumId = req.params.id;

  db.prepare(`
    DELETE FROM user_albums
    WHERE idUser = ? AND idAlbum = ?
  `).run(userId, albumId);

  res.json({ message: "Fjernet!" });
});

//-Path mot hovedside-//
app.use(express.static(path.join(__dirname, "public")));

//---------------------------RUN SERVER(SKAL ALLTID VÆRE PÅ BUNNEN)------------------------------//

app.listen(3000, () => {
    console.log("Server is running on http://localhost:3000");
});