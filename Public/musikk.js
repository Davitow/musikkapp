const form = document.querySelector("form");

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const formData = new FormData(form);

  const data = {
    song: formData.get("song"),
    artist: formData.get("artist"),
    album: formData.get("album")
  };

  await fetch("http://localhost:3000/add-song", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(data)
  });

  alert("Sang lagt til!");
  loadSongs();
});

// ---------------- LOAD USER SONGS ----------------
async function loadSongs() {
  const res = await fetch("http://localhost:3000/my-songs");
  const data = await res.json();

  const list = document.querySelector("ul");
  list.innerHTML = "";

  data.forEach(song => {
    const li = document.createElement("li");

    li.innerHTML = `
      <span>${song.song} - ${song.artist}</span>
    `;

    list.appendChild(li);
  });
}

loadSongs();

// -------- ADD ALBUM --------
const albumForm = document.querySelector("#album-form");

albumForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const formData = new FormData(albumForm);

  const data = {
    album: formData.get("album"),
    artist: formData.get("artist")
  };

  await fetch("http://localhost:3000/add-album", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(data)
  });

  alert("Album lagt til!");
  loadAlbums();
});

async function loadAlbums() {
  const res = await fetch("http://localhost:3000/my-albums");
  const data = await res.json();

  const list = document.querySelector("#album-list");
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

// -------- DELETE --------
async function removeAlbum(id) {
  await fetch(`http://localhost:3000/remove-album/${id}`, {
    method: "DELETE"
  });

  loadAlbums();
}

// LOAD ON START
loadAlbums();