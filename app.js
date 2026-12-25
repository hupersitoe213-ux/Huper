const songs = [
  { title: "Midnight Bloom", artist: "Luna Vale", code: "MB", colors: ["#7a5ad6", "#ca98d8"], seed: 1 },
  { title: "Golden Hour", artist: "Ember Lane", code: "GH", colors: ["#edb64a", "#d8645d"], seed: 2 },
  { title: "Ocean Lines", artist: "Milo Blue", code: "OL", colors: ["#3189a8", "#8ec9c2"], seed: 3 },
  { title: "Soft Static", artist: "Nova Arcade", code: "SS", colors: ["#5f6dca", "#d27391"], seed: 4 },
  { title: "Velvet Sky", artist: "The Sundays", code: "VS", colors: ["#7252a5", "#2d7f78"], seed: 5 },
  { title: "Slow Motion", artist: "Kira Moss", code: "SM", colors: ["#ba605f", "#e7b884"], seed: 6 },
  { title: "Paper Clouds", artist: "June Hotel", code: "PC", colors: ["#728baf", "#bcbdc8"], seed: 7 },
  { title: "Neon Tide", artist: "Arlo Saint", code: "NT", colors: ["#5c38a9", "#20a69b"], seed: 8 }
];

let currentIndex = -1;
let isPlaying = false;
let progress = 0;
let timer = null;
let audioContext = null;
let oscillator = null;
let gain = null;
let liked = new Set();
let shuffle = false;
let repeat = false;

const featuredGrid = document.getElementById("featuredGrid");
const trackList = document.getElementById("trackList");
const playButton = document.getElementById("playButton");
const heroPlay = document.getElementById("heroPlay");
const progressInput = document.getElementById("progress");
const volumeInput = document.getElementById("volume");

function gradient(song) {
  return `linear-gradient(135deg, ${song.colors[0]}, ${song.colors[1]})`;
}

function render() {
  featuredGrid.innerHTML = songs.slice(0, 4).map((song, index) => `
    <article class="music-card" data-index="${index}">
      <div class="cover" style="background:${gradient(song)}">${song.code}</div>
      <button class="card-play" aria-label="Reproducir ${song.title}">
        <svg viewBox="0 0 24 24"><path d="m8 5 11 7-11 7z"/></svg>
      </button>
      <h3>${song.title}</h3>
      <p>${song.artist}</p>
    </article>
  `).join("");

  trackList.innerHTML = songs.slice(0, 6).map((song, index) => `
    <div class="track-row ${currentIndex === index ? "playing" : ""}" data-index="${index}">
      <div class="track-cover" style="background:${gradient(song)}">${song.code}</div>
      <div class="track-info">
        <strong>${song.title}</strong>
        <span>${song.artist}</span>
      </div>
      <button class="track-heart ${liked.has(index) ? "active" : ""}" data-like="${index}" aria-label="Favorito">
        <svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.7 7.8l1.1 1.1L12 21l7.7-7.5a5.5 5.5 0 0 0 1.1-8.9z"/></svg>
      </button>
    </div>
  `).join("");

  document.querySelectorAll(".music-card").forEach(card => {
    card.addEventListener("click", () => selectSong(Number(card.dataset.index), true));
  });
  document.querySelectorAll(".track-row").forEach(row => {
    row.addEventListener("click", event => {
      if (event.target.closest(".track-heart")) return;
      selectSong(Number(row.dataset.index), true);
    });
  });
  document.querySelectorAll(".track-heart").forEach(button => {
    button.addEventListener("click", event => {
      event.stopPropagation();
      toggleLike(Number(button.dataset.like));
    });
  });
}

function ensureAudio() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioContext.state === "suspended") audioContext.resume();
}

function startTone(seed) {
  stopTone();
  ensureAudio();
  oscillator = audioContext.createOscillator();
  gain = audioContext.createGain();
  const filter = audioContext.createBiquadFilter();

  oscillator.type = "sine";
  oscillator.frequency.value = 110 + seed * 18;
  filter.type = "lowpass";
  filter.frequency.value = 700 + seed * 140;
  gain.gain.value = Number(volumeInput.value) * 0.055;

  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start();
}

function stopTone() {
  if (oscillator) {
    try { oscillator.stop(); } catch (_) {}
    oscillator.disconnect();
    oscillator = null;
  }
  gain = null;
}

function selectSong(index, autoplay = true) {
  currentIndex = (index + songs.length) % songs.length;
  const song = songs[currentIndex];
  progress = 0;
  progressInput.value = 0;
  document.getElementById("nowTitle").textContent = song.title;
  document.getElementById("nowArtist").textContent = song.artist;
  document.getElementById("nowCover").textContent = song.code;
  document.getElementById("nowCover").style.background = gradient(song);
  document.getElementById("heartButton").classList.toggle("active", liked.has(currentIndex));
  document.getElementById("currentTime").textContent = "0:00";
  render();
  if (autoplay) setPlaying(true);
}

function setPlaying(value) {
  isPlaying = value;
  playButton.innerHTML = isPlaying
    ? '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zm6 0h4v14h-4z"/></svg>'
    : '<svg class="play-icon" viewBox="0 0 24 24"><path d="m8 5 11 7-11 7z"/></svg>';
  playButton.setAttribute("aria-label", isPlaying ? "Pausar" : "Reproducir");

  if (isPlaying) {
    if (currentIndex < 0) selectSong(0, true);
    else startTone(songs[currentIndex].seed);
    clearInterval(timer);
    timer = setInterval(() => {
      progress += 1;
      if (progress >= 180) {
        if (repeat) progress = 0;
        else nextSong();
      }
      progressInput.value = progress;
      updateProgress();
    }, 1000);
  } else {
    stopTone();
    clearInterval(timer);
  }
}

function nextSong() {
  if (shuffle) {
    let next = currentIndex;
    while (next === currentIndex) next = Math.floor(Math.random() * songs.length);
    selectSong(next, isPlaying);
  } else {
    selectSong(currentIndex + 1, isPlaying);
  }
}

function updateProgress() {
  const minutes = Math.floor(progress / 60);
  const seconds = String(progress % 60).padStart(2, "0");
  document.getElementById("currentTime").textContent = `${minutes}:${seconds}`;
}

function toggleLike(index) {
  liked.has(index) ? liked.delete(index) : liked.add(index);
  if (index === currentIndex) {
    document.getElementById("heartButton").classList.toggle("active", liked.has(index));
  }
  render();
}

playButton.addEventListener("click", () => setPlaying(!isPlaying));
heroPlay.addEventListener("click", () => selectSong(0, true));
document.getElementById("nextButton").addEventListener("click", nextSong);
document.getElementById("prevButton").addEventListener("click", () => {
  if (progress > 5) progress = 0;
  else selectSong(currentIndex - 1, isPlaying);
});
document.getElementById("shuffleButton").addEventListener("click", event => {
  shuffle = !shuffle;
  event.currentTarget.style.color = shuffle ? "var(--accent)" : "";
});
document.getElementById("repeatButton").addEventListener("click", event => {
  repeat = !repeat;
  event.currentTarget.style.color = repeat ? "var(--accent)" : "";
});
document.getElementById("heartButton").addEventListener("click", () => {
  if (currentIndex >= 0) toggleLike(currentIndex);
});

progressInput.addEventListener("input", () => {
  progress = Number(progressInput.value);
  updateProgress();
});
volumeInput.addEventListener("input", () => {
  if (gain) gain.gain.value = Number(volumeInput.value) * 0.055;
});

document.getElementById("searchInput").addEventListener("input", event => {
  const query = event.target.value.trim().toLowerCase();
  const matches = songs.filter(song =>
    song.title.toLowerCase().includes(query) || song.artist.toLowerCase().includes(query)
  );
  const source = query ? matches : songs.slice(0, 4);
  featuredGrid.innerHTML = source.map(song => {
    const index = songs.indexOf(song);
    return `
      <article class="music-card" data-index="${index}">
        <div class="cover" style="background:${gradient(song)}">${song.code}</div>
        <button class="card-play" aria-label="Reproducir ${song.title}">
          <svg viewBox="0 0 24 24"><path d="m8 5 11 7-11 7z"/></svg>
        </button>
        <h3>${song.title}</h3>
        <p>${song.artist}</p>
      </article>
    `;
  }).join("") || '<p style="color:var(--muted)">No encontramos resultados.</p>';
  document.querySelectorAll(".music-card").forEach(card => {
    card.addEventListener("click", () => selectSong(Number(card.dataset.index), true));
  });
});

document.querySelectorAll(".nav-item, .sidebar-link").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
    if (button.classList.contains("nav-item")) button.classList.add("active");
    if (button.dataset.view === "search") document.getElementById("searchInput").focus();
  });
});

document.querySelector(".mobile-menu").addEventListener("click", () => {
  document.querySelector(".sidebar").scrollIntoView({ behavior: "smooth" });
});

render();
