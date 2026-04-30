const API_BASE = 'http://localhost:5000/api';
const audio = document.getElementById('audioPlayer');

// --- UTILS ---
async function apiFetch(endpoint) {
    try {
        const res = await fetch(`${API_BASE}${endpoint}`);
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        return await res.json();
    } catch (e) {
        console.error('API Fetch Error:', e);
        return null;
    }
}

function formatTime(seconds) {
    if (isNaN(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

// UI Toggles
window.toggleAbout = function () {
    const aboutSection = document.getElementById('about-section');
    if (aboutSection) {
        aboutSection.classList.toggle('open');
    }
};

window.toggleArtist = function () {
    const artistSection = document.getElementById('artist-section');
    if (!artistSection) return;

    artistSection.classList.toggle('open');
    if (artistSection.classList.contains('open')) {
        window.showArtistList(); // Always show list first when opening from menu
    }
};

window.showArtistList = function () {
    document.getElementById('artist-list-view').style.display = 'grid';
    document.getElementById('artist-profile-view').style.display = 'none';
    document.getElementById('artist-back-btn').style.display = 'none';
    document.getElementById('artist-search-container').style.display = 'flex';
    document.getElementById('spec-artist-name').innerHTML = 'TOP<br>ASSETS';
    document.getElementById('artist-serial-no').innerText = 'DATABASE: RI/vibE // STATUS: ACTIVE STREAM';
    window.loadTopArtists();
};

window.loadTopArtists = async function () {
    const listView = document.getElementById('artist-list-view');

    try {
        const artists = await apiFetch('/top-artists');
        if (!artists || artists.length === 0) throw new Error("Empty artist database.");

        listView.innerHTML = '';
        artists.forEach(artist => {
            const card = document.createElement('div');
            card.className = 'artist-card-mini';
            // Prefer numeric ID (artistid) over token/name
            const id = artist.artistid || artist.id || artist.artistId || (artist.perma_url ? artist.perma_url.split('/').filter(Boolean).pop() : null);
            if (!id) return;

            card.innerHTML = `
                <img src="${artist.image}" alt="${artist.name}">
                <h4>${artist.name}</h4>
            `;
            card.onclick = () => window.openArtistProfile(id, artist.name);
            listView.appendChild(card);
        });
    } catch (error) {
        console.error("Top Artists Fetch Error:", error);
        listView.innerHTML = '<p style="padding: 20px;">Failed to load audio assets from global database.</p>';
    }
};

window.searchArtists = async function (query) {
    const listView = document.getElementById('artist-list-view');
    try {
        const data = await apiFetch(`/search/artists?q=${encodeURIComponent(query)}`);
        if (!data || !data.results || data.results.length === 0) {
            listView.innerHTML = '<p style="padding: 20px;">NO ARTISTS FOUND ON THIS FREQUENCY.</p>';
            return;
        }

        listView.innerHTML = '';
        data.results.forEach(artist => {
            const card = document.createElement('div');
            card.className = 'artist-card-mini';
            card.innerHTML = `
                <img src="${artist.image}" alt="${artist.name}">
                <h4>${artist.name}</h4>
            `;
            card.onclick = () => window.openArtistProfile(artist.id, artist.name);
            listView.appendChild(card);
        });
    } catch (error) {
        console.error("Artist Search Error:", error);
        listView.innerHTML = '<p style="padding: 20px;">ERROR SEARCHING ARTIST DATABASE.</p>';
    }
};

window.openArtistProfile = function (id, name) {
    const section = document.getElementById('artist-section');
    if (section) section.classList.add('open');
    document.getElementById('artist-list-view').style.display = 'none';
    document.getElementById('artist-profile-view').style.display = 'block';
    document.getElementById('artist-back-btn').style.display = 'inline-block';
    document.getElementById('artist-search-container').style.display = 'none';
    window.loadArtistProfile(id, name);
};

window.loadArtistProfile = async function (artistId, artistName) {
    try {
        const isNumeric = /^\d+$/.test(artistId);
        const params = `?n_song=30&n_album=10`;
        // Use the user-requested endpoint for numeric IDs. For tokens, we use the token endpoint.
        const endpoint = isNumeric ? `/artists/${artistId}${params}` : `/artists/token/${artistId}${params}`;

        const artist = await apiFetch(endpoint);
        if (!artist) throw new Error("Acoustic profile synchronization failed.");

        // --- 1. Update the Header (Main Spec Title) ---
        const displayName = artist.name || artistName || 'UNKNOWN ARTIST';
        document.getElementById('spec-artist-name').innerHTML = `${displayName.toUpperCase()}<br>PROFILE`;

        // --- 2. Update the Image (Visual Identification Module) ---
        document.getElementById('artist-api-image').src = artist.image || 'https://via.placeholder.com/300/000000/ffffff?text=NO+IDENTIFICATION';

        // --- 3. Update Stats ---
        document.getElementById('artist-stats').innerText = artist.follower_count || '--';

        // --- 4. Bio handling removed as requested ---

        // --- 5. Update the Tracklist (Latest Output) ---
        const songs = artist.topSongs || artist.top_songs || [];
        const artistTracklist = document.getElementById('artist-tracklist');
        if (artistTracklist) {
            if (songs.length > 0) {
                const firstSong = songs[0].title || songs[0].song;
                document.getElementById('latest-release').innerText = `LATEST: ${firstSong.toUpperCase()}`;
                window.renderSongs(songs, artistTracklist, (song, num, idx) => {
                    window.playArtistSong(songs, idx, num);
                });
            } else {
                document.getElementById('latest-release').innerText = "NO LATEST OUTPUT DETECTED";
                artistTracklist.innerHTML = '<p style="padding: 20px; color: var(--text-grey);">NO FREQUENCIES DETECTED IN THIS REGION.</p>';
            }
        }

        // --- 6. Update Top Albums ---
        const albums = artist.topAlbums || artist.top_albums || [];
        const albumsContainer = document.getElementById('artist-albums');
        const viewAllBtn = document.getElementById('view-all-albums');

        if (albumsContainer) {
            albumsContainer.innerHTML = '';
            if (albums.length > 0) {
                albums.forEach(album => {
                    const albumCard = document.createElement('div');
                    albumCard.className = 'album-card-small';
                    const albumTitle = album.name || album.title || 'UNKNOWN ALBUM';
                    albumCard.innerHTML = `
                        <img src="${album.image || 'https://via.placeholder.com/150'}" alt="${albumTitle}">
                        <div class="album-title">${albumTitle.toUpperCase()}</div>
                        <div class="album-year">${album.year || ''}</div>
                    `;
                    albumCard.onclick = () => window.openAlbum(album.id || album.albumid, album.name || album.title);
                    albumsContainer.appendChild(albumCard);
                });

                if (viewAllBtn) {
                    viewAllBtn.style.display = 'block';
                    viewAllBtn.onclick = () => window.loadAllArtistAlbums(artistId);
                }
            } else {
                albumsContainer.innerHTML = '<p style="font-size: 10px; color: var(--text-grey);">NO ASSETS DETECTED.</p>';
                if (viewAllBtn) viewAllBtn.style.display = 'none';
            }
        }

        // --- 7. Technical Serial ID ---
        const safeArtistId = artistId || 'UNKNOWN';
        const artistNamePrefix = (artist.name || 'ART').substring(0, 3).toUpperCase();
        const displayId = isNumeric ? safeArtistId.toString().slice(-4) : safeArtistId.toString().substring(0, 4).toUpperCase();
        document.getElementById('artist-serial-no').innerText = `ASSET ID: ${artistNamePrefix}-${displayId} // STATUS: ANALYZED`;

    } catch (error) {
        console.error("API Extraction Error:", error);
    }
};

window.loadAllArtistAlbums = async function (artistId, page = 1) {
    const albumsContainer = document.getElementById('artist-albums');
    const viewAllBtn = document.getElementById('view-all-albums');

    try {
        viewAllBtn.innerText = 'SYNCING ASSETS...';
        const endpoint = `/artists/${artistId}/albums?p=${page}`;
        const albums = await apiFetch(endpoint);

        if (albums && albums.length > 0) {
            if (page === 1) albumsContainer.innerHTML = '';

            albums.forEach(album => {
                const albumCard = document.createElement('div');
                albumCard.className = 'album-card-small';
                const albumTitle = album.name || album.title || 'UNKNOWN ALBUM';
                albumCard.innerHTML = `
                    <img src="${album.image || 'https://via.placeholder.com/150'}" alt="${albumTitle}">
                    <div class="album-title">${albumTitle.toUpperCase()}</div>
                    <div class="album-year">${album.year || ''}</div>
                `;
                albumCard.onclick = () => window.openAlbum(album.id || album.albumid, album.name || album.title);
                albumsContainer.appendChild(albumCard);
            });

            if (albums.length === 50) {
                viewAllBtn.innerText = 'LOAD MORE ASSETS';
                viewAllBtn.onclick = () => window.loadAllArtistAlbums(artistId, page + 1);
            } else {
                viewAllBtn.style.display = 'none';
            }
        }
    } catch (error) {
        console.error("Albums Pagination Error:", error);
        viewAllBtn.innerText = 'SYNC ERROR';
    }
};

window.openAlbum = async function (albumId, albumName) {
    const albumSection = document.getElementById('album-section');
    const albumSongsContainer = document.getElementById('album-songs-container');
    const albumNameDisplay = document.getElementById('spec-album-name');
    const albumSearch = document.getElementById('albumLocalSearch');

    try {
        // Open the right-side panel
        albumSection.classList.add('open');

        // Update Header
        albumNameDisplay.innerHTML = `${albumName.toUpperCase()}<br>ALBUM`;
        albumSongsContainer.innerHTML = '<p style="padding: 20px; opacity: 0.5;">Syncing album frequencies...</p>';

        // Fetch Album Details
        const data = await apiFetch(`/albums/${albumId}`);
        if (data && data.list) {
            window.currentQueue = data.list;

            const renderFilteredSongs = (filter = '') => {
                const filtered = data.list.filter(s =>
                    s.title.toLowerCase().includes(filter.toLowerCase()) ||
                    s.artist.toLowerCase().includes(filter.toLowerCase())
                );
                window.renderSongs(filtered, albumSongsContainer, (song, num) => {
                    const originalIdx = data.list.findIndex(ls => ls.id === song.id);
                    window.currentIndex = originalIdx;
                    window.playSong(song, num);
                });
            };

            renderFilteredSongs();

            // Local Search Logic
            albumSearch.oninput = (e) => renderFilteredSongs(e.target.value);

        } else {
            throw new Error("Album data extraction failed.");
        }
    } catch (error) {
        console.error("Open Album Error:", error);
        albumSongsContainer.innerHTML = '<p style="padding: 20px;">ERROR SYNCHRONIZING ALBUM ASSETS.</p>';
    }
};

window.toggleAlbumView = function () {
    const albumSection = document.getElementById('album-section');
    if (albumSection) albumSection.classList.toggle('open');
};

window.scrollAlbumsRight = function () {
    const albumsContainer = document.getElementById('artist-albums');
    if (albumsContainer) {
        albumsContainer.scrollBy({ left: 300, behavior: 'smooth' });
    }
};

window.scrollAlbumsLeft = function () {
    const albumsContainer = document.getElementById('artist-albums');
    if (albumsContainer) {
        albumsContainer.scrollBy({ left: -300, behavior: 'smooth' });
    }
};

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
    window.isPlaying = false;
    let circumference = 0;
    let currentRadius = 0;
    let currentPage = 1;
    let currentQuery = '';
    window.isSearchMode = false;
    window.currentQueue = [];
    window.currentIndex = -1;
    let searchTimeout = null;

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
        if (!circle) return;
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

    // --- RENDERER ---
    window.renderSongs = function (songs, container, onPlay, append = false, startNum = 1) {
        if (!append) {
            const title = container.querySelector('.section-title');
            container.innerHTML = '';
            if (title) container.appendChild(title);
        }

        if (!songs || songs.length === 0) {
            if (!append) {
                container.insertAdjacentHTML('beforeend', '<p style="padding: 20px; color: var(--text-grey);">NO RESULTS FOUND ON THIS FREQUENCY.</p>');
            }
            return;
        }

        songs.forEach((song, index) => {
            const num = startNum + index;
            const row = document.createElement('div');
            row.className = 'track-row';

            // Extract primary artist for linking
            let primaryArtist = { name: (song.artist || song.subtitle || 'Unknown').split(',')[0].trim(), id: null };
            if (song.artistMap && song.artistMap.primary_artists && song.artistMap.primary_artists.length > 0) {
                primaryArtist.id = song.artistMap.primary_artists[0].id;
                primaryArtist.name = song.artistMap.primary_artists[0].name;
            }

            row.innerHTML = `
                <span class="row-num">${num.toString().padStart(2, '0')}</span>
                <div class="album-art" style="background-image: url('${song.image}')"></div>
                <div class="row-info">
                    <span class="title">${song.title.toUpperCase()}</span>
                    <span class="album-link" data-id="${primaryArtist.id}" data-name="${primaryArtist.name}">${primaryArtist.name.toUpperCase()}</span>
                </div>
                <span class="duration">${song.duration ? formatTime(song.duration) : ''}</span>
            `;

            // Play song on row click
            row.addEventListener('click', (e) => {
                // If the user clicked the artist link specifically, don't play
                if (e.target.classList.contains('album-link')) return;
                onPlay(song, num, index);
            });

            // Open artist profile on name click
            const artistLink = row.querySelector('.album-link');
            if (artistLink) {
                artistLink.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const id = e.target.getAttribute('data-id');
                    const name = e.target.getAttribute('data-name');
                    if (id && id !== 'null') {
                        window.openArtistProfile(id, name);
                    } else {
                        // Fallback: search for artist if ID is missing
                        apiFetch(`/search/artists?q=${encodeURIComponent(name)}&n=1`).then(data => {
                            if (data && data.results && data.results.length > 0) {
                                window.openArtistProfile(data.results[0].id, name);
                            }
                        });
                    }
                });
            }

            container.appendChild(row);
        });
    }

    // --- PLAYER LOGIC ---
    window.playSong = async function (song, globalNum) {
        artistView.style.display = 'none';
        playerView.style.display = 'flex';

        playerSongTitle.textContent = song.title.toUpperCase();
        playerArtistName.textContent = (song.subtitle || song.artist || '').toUpperCase();
        currentPoster.src = song.image;
        playingTrackName.textContent = song.title.toUpperCase();
        playingTrackNum.textContent = globalNum.toString().padStart(2, '0') + '.';

        if (lyricsText) lyricsText.textContent = "Loading lyrics...";

        const [streamData, lyricsData] = await Promise.all([
            apiFetch(`/songs/${song.id}/stream?bitrate=320`),
            apiFetch(`/lyrics/${song.id}`)
        ]);

        if (lyricsText) lyricsText.textContent = lyricsData?.lyrics || "Lyrics not available.";

        const streamUrl = streamData?.auth_url || streamData?.url;
        if (!streamUrl) return;

        audio.src = `${API_BASE}/proxy/stream?url=${encodeURIComponent(streamUrl)}`;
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

    window.playArtistSong = function (queue, index, num) {
        window.currentQueue = queue;
        window.currentIndex = index;
        window.playSong(queue[index], num);
        // Hide artist section when playing
        const artistSection = document.getElementById('artist-section');
        if (artistSection) artistSection.classList.remove('open');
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
        const data = await apiFetch(`/trending?type=song&lang=hindi&p=${page}`);
        if (data) {
            window.renderSongs(data, tracklistContainer, (song, num, idx) => {
                window.currentIndex = ((page - 1) * 20) + idx;
                window.playSong(song, num);
            }, page > 1, page > 1 ? tracklistContainer.querySelectorAll('.track-row').length + 1 : 1);

            if (page === 1) {
                window.currentQueue = data;
                artistNameDisplay.innerHTML = "RI/vibE<br>MUSIC";
                genresDisplay.textContent = "EXPLORE THE BEST OF RI/vibE TRENDING";
            } else {
                window.currentQueue = [...window.currentQueue, ...data];
            }
        }
    }

    async function handleSearch(query, page = 1) {
        if (query.length < 2) {
            if (query.length === 0) {
                window.isSearchMode = false;
                currentPage = 1;
                fetchPopularSongs(1);
            }
            return;
        }

        // Switch to search results view automatically
        artistView.style.display = 'block';
        playerView.style.display = 'none';

        window.isSearchMode = true;
        currentQuery = query;
        const data = await apiFetch(`/search/songs?q=${encodeURIComponent(query)}&p=${page}`);
        if (data && data.results) {
            window.renderSongs(data.results, tracklistContainer, (song, num, idx) => {
                window.currentIndex = ((page - 1) * 20) + idx;
                window.playSong(song, num);
            }, page > 1, page > 1 ? tracklistContainer.querySelectorAll('.track-row').length + 1 : 1);

            if (page === 1) {
                window.currentQueue = data.results;
                let subtitle = data.results[0].subtitle || '';
                let artistText = subtitle.split(',').slice(0, 2).join('<br>').toUpperCase();
                artistNameDisplay.innerHTML = artistText || "SEARCH<br>RESULTS";
                genresDisplay.textContent = "RESULTS FOR: " + query.toUpperCase();
            } else {
                window.currentQueue = [...window.currentQueue, ...data.results];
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
        currentTimeDisplay.textContent = formatTime(audio.currentTime);
        totalDurationDisplay.textContent = formatTime(audio.duration);
    };

    const suggestionsBox = document.getElementById('searchSuggestions');

    async function showSuggestions(query) {
        if (query.length < 2) {
            suggestionsBox.style.display = 'none';
            return;
        }

        const data = await apiFetch(`/search/autocomplete?q=${encodeURIComponent(query)}`);
        if (!data) return;

        suggestionsBox.innerHTML = '';
        const all = [
            ...(data.songs || []).map(item => ({ ...item, type: 'song' })),
            ...(data.artists || []).map(item => ({ ...item, type: 'artist' })),
            ...(data.albums || []).map(item => ({ ...item, type: 'album' }))
        ].slice(0, 8);

        if (all.length === 0) {
            suggestionsBox.style.display = 'none';
            return;
        }

        all.forEach(item => {
            const div = document.createElement('div');
            div.className = 'suggestion-item';
            div.innerHTML = `
                <img src="${item.image}" alt="">
                <div class="suggestion-info">
                    <span class="suggestion-title">${item.title || item.name}</span>
                    <span class="suggestion-type">${item.type}</span>
                </div>
            `;
            div.onclick = () => {
                suggestionsBox.style.display = 'none';
                searchInput.value = item.title || item.name;
                if (item.type === 'artist') {
                    window.openArtistProfile(item.id, item.name);
                } else if (item.type === 'album') {
                    window.openAlbum(item.id, item.title);
                } else {
                    window.playSong(item, 1);
                }
            };
            suggestionsBox.appendChild(div);
        });

        suggestionsBox.style.display = 'block';
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const val = e.target.value;
            clearTimeout(searchTimeout);

            // Show suggestions immediately
            showSuggestions(val);

            searchTimeout = setTimeout(() => {
                currentPage = 1;
                handleSearch(val);
            }, 800);
        });
    }

    const artistGlobalSearch = document.getElementById('artistGlobalSearch');
    if (artistGlobalSearch) {
        artistGlobalSearch.addEventListener('input', (e) => {
            const val = e.target.value;
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                if (val.length >= 2) {
                    window.searchArtists(val);
                } else if (val.length === 0) {
                    window.loadTopArtists();
                }
            }, 500);
        });
    }

    // Hide suggestions on click outside
    document.addEventListener('click', (e) => {
        if (suggestionsBox && !suggestionsBox.contains(e.target) && e.target !== searchInput) {
            suggestionsBox.style.display = 'none';
        }
    });

    const volumeSlider = document.getElementById('volumeSlider');
    if (volumeSlider) {
        volumeSlider.addEventListener('input', (e) => {
            audio.volume = e.target.value;
        });
    }

    // Init
    setTimeout(initProgressRing, 100);
    fetchPopularSongs(1);

    // Top 5 Trending Section
    apiFetch(`/trending?type=song&lang=hindi`).then(data => {
        if (data) {
            renderSongs(data.slice(0, 5), trendingContainer, (song, num, idx) => {
                currentIndex = idx;
                currentQueue = data.slice(0, 5);
                playSong(song, num);
            }, false, 1);
        }
    });

    const vinylLabel = document.querySelector('.vinyl-label');
    if (vinylLabel) vinylLabel.addEventListener('click', (e) => {
        e.stopPropagation();
        togglePlay();
    });
});
