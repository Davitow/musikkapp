// =====================
// AUTH CHECK (ME ROUTE)
// =====================

async function checkAuth() {
  try {
    const res = await fetch("/me", {
      credentials: "include"
    });
    
    if (!res.ok) {
      window.location.href = "/login.html";
    }
  } catch (err) {
    console.error("Auth error:", err);
    window.location.href = "/login.html";
  }
}

async function checkAuth() {
  try {
    const res = await fetch("/me", {
      credentials: "include"
    });

    const logoutBtn = document.querySelector("#logout-btn");

    if (!res.ok) {
      if (logoutBtn) logoutBtn.style.display = "none";
      window.location.href = "/login.html";
    } else {
      if (logoutBtn) logoutBtn.style.display = "block";
    }

  } catch (err) {
    window.location.href = "/login.html";
  }
}

// Kjør kun på beskyttede sider
window.addEventListener("DOMContentLoaded", () => {
  const publicPages = ["/login.html", "/register.html"];

  if (!publicPages.includes(window.location.pathname)) {
    checkAuth();
  }

  loadSongs();
  loadAlbums();
});


// =====================
// LOGIN
// =====================

const loginForm = document.querySelector("#login-form");

if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const data = {
      username: loginForm.username.value,
      password: loginForm.password.value
    };

    try {
      const res = await fetch("/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data)
      });

      const result = await res.json();

      if (res.ok) {
        alert(result.message);
        window.location.href = "/index.html";
      } else {
        alert(result.error);
      }
    } catch (err) {
      alert("Serverfeil ved login");
    }
  });
}


// =====================
// REGISTER
// =====================

const registerForm = document.querySelector("#register-form");

if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const data = {
      username: registerForm.username.value,
      password: registerForm.password.value
    };

    try {
      const res = await fetch("/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data)
      });

      const result = await res.json();

      if (res.ok) {
        alert(result.message);
        window.location.href = "/login.html";
      } else {
        alert(result.error);
      }
    } catch (err) {
      alert("Serverfeil ved registrering");
    }
  });
}

//----------Logg ut knapp----------//
const logoutBtn = document.querySelector("#logout-btn");

if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    await fetch("/logout", {
      method: "POST",
      credentials: "include"
    });

    window.location.href = "/login.html";
  });
}

// =====================
// SONG FORM
// =====================

const songForm = document.querySelector("form");

if (songForm && songForm.querySelector("[name='song']")) {
  songForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const formData = new FormData(songForm);

    const data = {
      song: formData.get("song"),
      artist: formData.get("artist"),
      album: formData.get("album")
    };

    await fetch("/add-song", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      credentials: "include",
      body: JSON.stringify(data)
    });

    alert("Sang lagt til!");
    loadSongs();
  });
}


// =====================
// LOAD SONGS
// =====================

async function loadSongs() {
  const res = await fetch("/my-songs", {
    credentials: "include"
  });

  if (!res.ok) return;

  const data = await res.json();

  const list = document.querySelector("ul");
  if (!list) return;

  list.innerHTML = "";

  data.forEach(song => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${song.song} - ${song.artist}</span>`;
    list.appendChild(li);
  });
}


// =====================
// ALBUM FORM
// =====================

const albumForm = document.querySelector("#album-form");

if (albumForm) {
  albumForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const formData = new FormData(albumForm);

    const data = {
      album: formData.get("album"),
      artist: formData.get("artist")
    };

    await fetch("/add-album", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      credentials: "include",
      body: JSON.stringify(data)
    });

    alert("Album lagt til!");
    loadAlbums();
  });
}


// =====================
// LOAD ALBUMS
// =====================

async function loadAlbums() {
  const res = await fetch("/my-albums", {
    credentials: "include"
  });

  if (!res.ok) return;

  const data = await res.json();

  const list = document.querySelector("#album-list");
  if (!list) return;

  list.innerHTML = "";

  data.forEach(album => {
    const li = document.createElement("li");

    li.innerHTML = `
      <span>${album.album} - ${album.artist}</span>
      <progress value="${album.progress}" max="100"></progress>
      <button onclick="removeAlbum(${album.id})">✔</button>
    `;

    list.appendChild(li);
  });
}


// =====================
// DELETE ALBUM
// =====================

async function removeAlbum(id) {
  await fetch(`/remove-album/${id}`, {
    method: "DELETE",
    credentials: "include"
  });

  loadAlbums();
}