// --- ELEMENTS HTML ---
const audio = document.getElementById('main-audio');
const playlistUI = document.getElementById('playlist');
const miniPlayerUI = document.getElementById('mini-player');
const fullPlayerUI = document.getElementById('full-player');
const progressBarFull = document.getElementById('progress-bar');
const progressContainerFull = document.getElementById('progress-container');
const playerImgFull = document.getElementById('rotating-img');
const themeBtn = document.getElementById('theme-toggle');
const listTitle = document.getElementById('list-title');
const fullFavBtn = document.getElementById('full-fav-btn');

// Nav Items
const navHome = document.getElementById('nav-home');
const navFav = document.getElementById('nav-fav');
const navReciters = document.getElementById('nav-reciters');

// Titres
const miniTrackName = document.getElementById('mini-track-name');
const fullTrackName = document.getElementById('full-track-name');
const fullTrackAr = document.getElementById('full-track-ar');

// --- VARIABLES D'ETAT ---
let allSurahs = []; 
let favoriteSurahs = JSON.parse(localStorage.getItem('quran_favs')) || [];
let currentIndex = -1;
let currentView = 'home'; // 'home' ou 'fav'

// --- 1. INITIALISATION ---
async function fetchAndInitSurahs() {
    try {
        const response = await fetch('https://api.alquran.cloud/v1/surah');
        if (!response.ok) throw new Error('Erreur réseau');
        const data = await response.json();
        allSurahs = data.data;
        renderSurahList(allSurahs);
        document.getElementById('surah-count').innerText = allSurahs.length;
    } catch (error) {
        console.error('Erreur:', error);
        playlistUI.innerHTML = '<li class="error-msg">Erreur de connexion.</li>';
    }
}

// --- 2. AFFICHAGE DE LA LISTE ---
function renderSurahList(surahList) {
    playlistUI.innerHTML = "";

    if (surahList.length === 0) {
        playlistUI.innerHTML = `<li class="no-results">${currentView === 'fav' ? 'Aucun favori pour le moment.' : 'Aucun résultat.'}</li>`;
        return;
    }

    surahList.forEach((surah) => {
        const { number, englishName, name, englishNameTranslation, numberOfAyahs } = surah;
        const isFav = favoriteSurahs.includes(number);
        
        const liSurah = document.createElement('li');
        liSurah.className = 'surah-item';
        liSurah.setAttribute('data-index', number - 1);

        liSurah.innerHTML = `
            <div class="surah-icon-status">
                <i class="fas fa-play-circle play-icon-list"></i>
                <span class="surah-num-list">${number}</span>
            </div>
            <div class="surah-item-titles" onclick="loadAndPlayTrack(${number - 1})">
                <span class="en-name">${englishName}</span>
                <span class="details">${englishNameTranslation} • ${numberOfAyahs}</span>
            </div>
            <button class="icon-btn fav-btn-list ${isFav ? 'active' : ''}" onclick="toggleFavorite(${number}, event)">
                <i class="${isFav ? 'fas' : 'far'} fa-heart"></i>
            </button>
            <div class="surah-item-ar" onclick="loadAndPlayTrack(${number - 1})">${name}</div>
        `;

        playlistUI.appendChild(liSurah);
    });
    highlightCurrentItem();
}

// --- 3. GESTION DES FAVORIS ---
function toggleFavorite(surahNumber, event) {
    if(event) event.stopPropagation();
    
    const index = favoriteSurahs.indexOf(surahNumber);
    if (index > -1) {
        favoriteSurahs.splice(index, 1);
    } else {
        favoriteSurahs.push(surahNumber);
    }
    
    localStorage.setItem('quran_favs', JSON.stringify(favoriteSurahs));
    
    if (currentView === 'fav') {
        const filtered = allSurahs.filter(s => favoriteSurahs.includes(s.number));
        renderSurahList(filtered);
    } else {
        renderSurahList(allSurahs);
    }
    updateFullPlayerFavIcon();
}

function updateFullPlayerFavIcon() {
    if (currentIndex === -1) return;
    const surahNum = allSurahs[currentIndex].number;
    if (favoriteSurahs.includes(surahNum)) {
        fullFavBtn.classList.add('active');
        fullFavBtn.innerHTML = '<i class="fas fa-heart"></i>';
    } else {
        fullFavBtn.classList.remove('active');
        fullFavBtn.innerHTML = '<i class="far fa-heart"></i>';
    }
}

fullFavBtn.addEventListener('click', () => {
    if (currentIndex !== -1) {
        toggleFavorite(allSurahs[currentIndex].number);
    }
});

// --- 4. NAVIGATION ---
function updateNavUI(activeId) {
    [navHome, navFav, navReciters].forEach(nav => nav.classList.remove('active'));
    document.getElementById(activeId).classList.add('active');
}

navHome.addEventListener('click', () => {
    currentView = 'home';
    listTitle.innerText = "Toutes les Sourates";
    updateNavUI('nav-home');
    renderSurahList(allSurahs);
});

navFav.addEventListener('click', () => {
    currentView = 'fav';
    listTitle.innerText = "Mes Favoris";
    updateNavUI('nav-fav');
    const filtered = allSurahs.filter(s => favoriteSurahs.includes(s.number));
    renderSurahList(filtered);
});

navReciters.addEventListener('click', () => {
    alert("Fonctionnalité 'Récitateurs' bientôt disponible dans la version Pro !");
});

// --- 5. LOGIQUE LECTURE & MEDIA SESSION (NOTIFICATIONS) ---
function loadAndPlayTrack(index) {
    if (index < 0 || index >= allSurahs.length) return;
    
    currentIndex = index;
    const selectedSurah = allSurahs[index];
    const formattedId = String(selectedSurah.number).padStart(3, '0');
    audio.src = `https://server12.mp3quran.net/maher/${formattedId}.mp3`;

    const titleEn = `${formattedId}. ${selectedSurah.englishName}`;
    miniTrackName.innerText = titleEn;
    fullTrackName.innerText = titleEn;
    fullTrackAr.innerText = selectedSurah.name;

    miniPlayerUI.style.display = 'flex';
    updateFullPlayerFavIcon();
    highlightCurrentItem();
    audio.play();

    // Mise à jour de la barre de notification Android/iOS
    updateMediaSession(selectedSurah);
}

function updateMediaSession(surah) {
    if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
            title: surah.englishName,
            artist: 'Maher Al-Muaiqly',
            album: 'Saint Coran',
            artwork: [
                { src: 'maher-al-mueaqly.png', sizes: '96x96',   type: 'image/png' },
                { src: 'maher-al-mueaqly.png', sizes: '128x128', type: 'image/png' },
                { src: 'maher-al-mueaqly.png', sizes: '192x192', type: 'image/png' },
                { src: 'maher-al-mueaqly.png', sizes: '256x256', type: 'image/png' },
                { src: 'maher-al-mueaqly.png', sizes: '384x384', type: 'image/png' },
                { src: 'maher-al-mueaqly.png', sizes: '512x512', type: 'image/png' },
            ]
        });

        // Contrôles depuis la notification
        navigator.mediaSession.setActionHandler('play', () => audio.play());
        navigator.mediaSession.setActionHandler('pause', () => audio.pause());
        navigator.mediaSession.setActionHandler('previoustrack', () => loadAndPlayTrack(currentIndex - 1));
        navigator.mediaSession.setActionHandler('nexttrack', () => loadAndPlayTrack(currentIndex + 1));
        navigator.mediaSession.setActionHandler('seekbackward', () => audio.currentTime -= 10);
        navigator.mediaSession.setActionHandler('seekforward', () => audio.currentTime += 10);
    }
}

function updatePlayPauseIcons(isPlaying) {
    const iconClass = isPlaying ? 'fas fa-pause' : 'fas fa-play';
    document.getElementById('mini-play-pause').innerHTML = `<i class="${iconClass}"></i>`;
    document.getElementById('full-play-pause').innerHTML = `<i class="${iconClass}"></i>`;
    
    if (isPlaying) {
        playerImgFull.classList.add('rotating');
        playerImgFull.classList.remove('paused-anim');
        if ('mediaSession' in navigator) navigator.mediaSession.playbackState = "playing";
    } else {
        playerImgFull.classList.add('paused-anim');
        if ('mediaSession' in navigator) navigator.mediaSession.playbackState = "paused";
    }
}

function togglePlayPause() {
    audio.paused ? audio.play() : audio.pause();
}

// --- EVENEMENTS AUDIO ---
document.getElementById('mini-play-pause').addEventListener('click', (e) => { e.stopPropagation(); togglePlayPause(); });
document.getElementById('full-play-pause').addEventListener('click', togglePlayPause);
audio.addEventListener('play', () => updatePlayPauseIcons(true));
audio.addEventListener('pause', () => updatePlayPauseIcons(false));

audio.addEventListener('timeupdate', () => {
    if (!audio.duration) return;
    const progressPercent = (audio.currentTime / audio.duration) * 100;
    document.getElementById('mini-progress-bar').style.width = `${progressPercent}%`;
    progressBarFull.style.width = `${progressPercent}%`;
    document.getElementById('current-time').innerText = formatTimeDuration(audio.currentTime);
    document.getElementById('duration-time').innerText = formatTimeDuration(audio.duration);
});

progressContainerFull.addEventListener('click', (e) => {
    audio.currentTime = (e.offsetX / progressContainerFull.clientWidth) * audio.duration;
});

function formatTimeDuration(time) {
    let min = Math.floor(time / 60);
    let sec = Math.floor(time % 60);
    return `${min}:${sec < 10 ? '0'+sec : sec}`;
}

// OVERLAY
document.getElementById('open-full-player').addEventListener('click', () => fullPlayerUI.classList.add('active'));
document.getElementById('hide-player').addEventListener('click', () => fullPlayerUI.classList.remove('active'));

// NAVIGATION TRACKS
document.getElementById('next-btn').addEventListener('click', () => loadAndPlayTrack(currentIndex + 1));
document.getElementById('prev-btn').addEventListener('click', () => loadAndPlayTrack(currentIndex - 1));
document.getElementById('forward-10').addEventListener('click', () => audio.currentTime += 10);
document.getElementById('back-10').addEventListener('click', () => audio.currentTime -= 10);
audio.addEventListener('ended', () => loadAndPlayTrack(currentIndex + 1));

// RECHERCHE
document.getElementById('search').addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    const filtered = allSurahs.filter(s => s.englishName.toLowerCase().includes(term) || s.number.toString().includes(term));
    renderSurahList(filtered);
});

// THEME
themeBtn.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    document.documentElement.setAttribute('data-theme', isDark ? 'light' : 'dark');
    themeBtn.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
});

function highlightCurrentItem() {
    const allItems = playlistUI.querySelectorAll('.surah-item');
    allItems.forEach(item => {
        item.classList.remove('active-playing');
        item.querySelector('.play-icon-list').style.display = 'none';
        item.querySelector('.surah-num-list').style.display = 'inline';
    });
    if (currentIndex !== -1) {
        const currentLi = playlistUI.querySelector(`.surah-item[data-index="${currentIndex}"]`);
        if (currentLi) {
            currentLi.classList.add('active-playing');
            currentLi.querySelector('.play-icon-list').style.display = 'inline';
            currentLi.querySelector('.surah-num-list').style.display = 'none';
        }
    }
}

// CSS DYNAMIQUE
const style = document.createElement('style');
style.innerHTML = `
    .surah-item.active-playing { border-color: var(--accent); background: var(--accent-glow); }
    .play-icon-list { display: none; color: var(--accent); }
    .error-msg, .no-results { text-align: center; padding: 40px; color: var(--text-sub); list-style: none; width: 100%; }
`;
document.head.appendChild(style);

fetchAndInitSurahs();