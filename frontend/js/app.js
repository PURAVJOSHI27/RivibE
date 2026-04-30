import api from './api.js';
import ui from './ui.js';

const audio = document.getElementById('audioPlayer');

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const tracklistContainer = document.querySelector('.tracklist-container');
    const trendingContainer = document.getElementById('trendingList');
    const playingTrackName = document.querySelector('.playing-info .track-name');
    const playingTrackNum = document.querySelector('.playing-info .track-num');
    const vinylDisk = document.querySelector('.vinyl-disk');
    const equalizerBars = document.querySelectorAll('.equalizer span');
    const searchInput = document.getElementById('songSearch');
    const artistNameDisplay = document.querySelector('.artist-name');
    const genresDisplay = document.querySelector('.genres');
    const currentTimeDisplay = document.getElementById('current-time');
    const totalDurationDisplay = document.getElementById('total-duration');
    const circle = document.querySelector('.progress-ring__circle');
    const bgCircle = document.querySelector('.progress-bg');
    const progressDot = document.querySelector('.progress-dot');
    const vinylControls = document.getElementById('vinyl-controls');
    const playPauseBtn = document.querySelector('.play-pause-btn');
    const loadMoreBtn = document.getElementById('loadMoreBtn');

    const artistView = document.getElementById('artist-view');
    const playerView = document.getElementById('player-view');
    const playerSongTitle = document.getElementById('player-song-title');
    const playerArtistName = document.getElementById('player-artist-name');
    const currentPoster = document.getElementById('current-poster');
    const backBtn = document.getElementById('backToTracks');
    const lyricsText = document.getElementById('lyrics-text');

    const mainPlayPauseBtn = document.getElementById('mainPlayPauseBtn');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');

    // State
    let isPlaying = false;
    let circumference = 0;
    let currentRadius = 0;
    let currentPage = 1;
    let currentQuery = '';
    let isSearchMode = false;
    let currentQueue = [];
    let currentIndex = -1;

    // Initialize Progress Ring
    function initProgressRing() {
        if (!circle) return;
        const r = circle.getBoundingClientRect().width / 2;
        currentRadius = r;
        circumference = r * 2 * Math.PI;
        [circle, bgCircle].forEach(c => {
            if (c) {
                c.style.strokeDasharray = `${circumference} ${circumference}`;
                c.style.strokeDashoffset = (c === bgCircle) ? 0 : circumference;
            }
        });
        updateDotPosition(0);
    }

    function setProgress(percent) {
        const offset = circumference - (percent / 100) * circumference;
        circle.style.strokeDashoffset = offset;
        updateDotPosition(percent);
    }

    function updateDotPosition(percent) {
        if (!progressDot) return;
        const angle = (percent / 100) * 2 * Math.PI - (Math.PI / 2);
        const svgCenterX = parseFloat(circle.getAttribute('cx')) || currentRadius;
        const svgCenterY = parseFloat(circle.getAttribute('cy')) || currentRadius;
        const r = parseFloat(circle.getAttribute('r')) || currentRadius;
        const x = svgCenterX + r * Math.cos(angle);
        const y = svgCenterY + r * Math.sin(angle);
        progressDot.setAttribute('cx', x);
        progressDot.setAttribute('cy', y);
    }

    // --- PLAYER LOGIC ---
    async function playSong(song, globalNum) {
        artistView.style.display = 'none';
        playerView.style.display = 'flex';

        playerSongTitle.textContent = song.title.toUpperCase();
        playerArtistName.textContent = (song.subtitle || song.artist || '').toUpperCase();
        currentPoster.src = song.image;
        playingTrackName.textContent = song.title.toUpperCase();
        playingTrackNum.textContent = globalNum.toString().padStart(2, '0') + '.';

        if (lyricsText) lyricsText.textContent = "Loading lyrics...";

        const [streamData, lyricsData] = await Promise.all([
            api.getStream(song.id),
            api.getLyrics(song.id)
        ]);

        if (lyricsText) lyricsText.textContent = lyricsData?.lyrics || "Lyrics not available.";

        const streamUrl = streamData?.auth_url || streamData?.url;
        if (!streamUrl) return;

        audio.src = `http://localhost:5000/api/proxy/stream?url=${encodeURIComponent(streamUrl)}`;
        audio.load();
        audio.play().catch(e => console.error("Playback failed", e));
    }

    function playNext() {
        if (currentIndex < currentQueue.length - 1) {
            currentIndex++;
            playSong(currentQueue[currentIndex], currentIndex + 1);
        }
    }

    function playPrev() {
        if (currentIndex > 0) {
            currentIndex--;
            playSong(currentQueue[currentIndex], currentIndex + 1);
        }
    }

    function togglePlay() {
        if (!audio.src) return;
        audio.paused ? audio.play() : audio.pause();
    }

    function updateAnimationState(playing) {
        vinylDisk.style.animationPlayState = playing ? 'running' : 'paused';
        equalizerBars.forEach(bar => bar.style.animationPlayState = playing ? 'running' : 'paused');
        const icon = playing ? '⏸' : '▶';
        if (playPauseBtn) playPauseBtn.textContent = icon;
        if (mainPlayPauseBtn) mainPlayPauseBtn.textContent = icon;
    }

    // --- VIEW LOGIC ---
    async function fetchPopularSongs(page = 1) {
        const data = await api.getTrending(page);
        if (data) {
            ui.renderSongs(data, tracklistContainer, (song, num, idx) => {
                currentIndex = ((page - 1) * 20) + idx;
                playSong(song, num);
            }, page > 1, page > 1 ? tracklistContainer.querySelectorAll('.track-row').length + 1 : 1);

            if (page === 1) {
                currentQueue = data;
                artistNameDisplay.innerHTML = "SAVIOM<br>MUSIC";
                genresDisplay.textContent = "EXPLORE THE BEST OF JIOSAAVN TRENDING";
            } else {
                currentQueue = [...currentQueue, ...data];
            }
        }
    }

    async function handleSearch(query, page = 1) {
        if (query.length < 2) {
            if (query.length === 0) { isSearchMode = false; currentPage = 1; fetchPopularSongs(1); }
            return;
        }
        isSearchMode = true;
        currentQuery = query;
        const data = await api.searchSongs(query, page);
        if (data && data.results) {
            ui.renderSongs(data.results, tracklistContainer, (song, num, idx) => {
                currentIndex = ((page - 1) * 20) + idx;
                playSong(song, num);
            }, page > 1, page > 1 ? tracklistContainer.querySelectorAll('.track-row').length + 1 : 1);

            if (page === 1) {
                currentQueue = data.results;
                let artistText = (data.results[0].subtitle || '').split(',').slice(0, 2).join('<br>').toUpperCase();
                artistNameDisplay.innerHTML = artistText || "SEARCH<br>RESULTS";
                genresDisplay.textContent = "RESULTS FOR: " + query.toUpperCase();
            } else {
                currentQueue = [...currentQueue, ...data.results];
            }
        }
    }

    // --- EVENTS ---
    if (backBtn) backBtn.addEventListener('click', () => { artistView.style.display = 'block'; playerView.style.display = 'none'; });
    if (nextBtn) nextBtn.addEventListener('click', playNext);
    if (prevBtn) prevBtn.addEventListener('click', playPrev);
    if (mainPlayPauseBtn) mainPlayPauseBtn.addEventListener('click', togglePlay);
    if (loadMoreBtn) loadMoreBtn.addEventListener('click', () => { currentPage++; isSearchMode ? handleSearch(currentQuery, currentPage) : fetchPopularSongs(currentPage); });

    audio.onplay = () => { isPlaying = true; updateAnimationState(true); };
    audio.onpause = () => { isPlaying = false; updateAnimationState(false); };
    audio.onended = () => { isPlaying = false; updateAnimationState(false); setProgress(0); playNext(); };
    audio.ontimeupdate = () => {
        if (!audio.duration) return;
        setProgress((audio.currentTime / audio.duration) * 100);
        currentTimeDisplay.textContent = ui.formatTime(audio.currentTime);
        totalDurationDisplay.textContent = ui.formatTime(audio.duration);
    };

    if (searchInput) {
        const debouncedSearch = (e) => {
            clearTimeout(this.searchTimeout);
            this.searchTimeout = setTimeout(() => {
                currentPage = 1;
                handleSearch(e.target.value);
            }, 500);
        };
        searchInput.addEventListener('input', debouncedSearch);
    }

    // Init
    setTimeout(initProgressRing, 100);
    fetchPopularSongs(1);

    // Top 5 Trending Section
    api.getTrending(1).then(data => {
        if (data) ui.renderSongs(data.slice(0, 5), trendingContainer, (song, num, idx) => {
            currentIndex = idx;
            currentQueue = data.slice(0, 5);
            playSong(song, num);
        }, false, 1);
    });
});
