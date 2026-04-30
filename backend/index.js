require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const path = require('path');
const api = require('./api');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Serve frontend static files
app.use(express.static(path.join(__dirname, '../frontend')));

// --- ROUTES ---

// Discovery & Browse
app.get('/api/launch-data', async (req, res) => {
    try { res.json(await api.getLaunchData()); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/charts', async (req, res) => {
    try { res.json(await api.getCharts()); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/featured-playlists', async (req, res) => {
    try { res.json(await api.getFeaturedPlaylists(req.query.p, req.query.n)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/top-artists', async (req, res) => {
    try { res.json(await api.getTopArtists()); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/new-releases', async (req, res) => {
    try { res.json(await api.getNewReleases(req.query.p, req.query.n)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/trending', async (req, res) => {
    try { res.json(await api.getTrending(req.query.type, req.query.lang)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/top-searches', async (req, res) => {
    try { res.json(await api.getTopSearches()); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/browse-modules', async (req, res) => {
    try { res.json(await api.getBrowseModules()); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/podcasts', async (req, res) => {
    try { res.json(await api.getTopPodcasts(req.query.p, req.query.n)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

// Content Details
app.get('/api/songs/:id', async (req, res) => {
    try { res.json(await api.getSongDetails(req.params.id)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/albums/:id', async (req, res) => {
    try { res.json(await api.getAlbumDetails(req.params.id)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/playlists/:id', async (req, res) => {
    try { res.json(await api.getPlaylistDetails(req.params.id, req.query.n)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/mix/:id', async (req, res) => {
    try { res.json(await api.getMixDetails(req.params.id, req.query.n)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/artists/:id', async (req, res) => {
    try { res.json(await api.getArtistPage(req.params.id, req.query.n_song, req.query.n_album)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/artists/token/:token', async (req, res) => {
    try { res.json(await api.getArtistByToken(req.params.token, req.query.p, req.query.n_song, req.query.n_album)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/artists/:id/albums', async (req, res) => {
    try { res.json(await api.getArtistAlbums(req.params.id, req.query.p)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/lyrics/:id', async (req, res) => {
    try { res.json(await api.getLyrics(req.params.id)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

// Streaming
app.get('/api/songs/:id/stream', async (req, res) => {
    try {
        const songs = await api.getSongDetails(req.params.id);
        if (!songs?.length) return res.status(404).json({ error: 'Song not found' });
        const encryptedUrl = songs[0].encrypted_media_url;
        if (!encryptedUrl) return res.status(400).json({ error: 'No stream available' });
        res.json(await api.getStreamUrl(encryptedUrl, req.query.bitrate));
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// Search
app.get('/api/search/songs', async (req, res) => {
    try { res.json(await api.searchSongs(req.query.q, req.query.p, req.query.n)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/search/autocomplete', async (req, res) => {
    try { res.json(await api.searchAutocomplete(req.query.q)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/search/albums', async (req, res) => {
    try { res.json(await api.searchAlbums(req.query.q, req.query.p, req.query.n)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/search/artists', async (req, res) => {
    try { res.json(await api.searchArtists(req.query.q, req.query.p, req.query.n)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/search/playlists', async (req, res) => {
    try { res.json(await api.searchPlaylists(req.query.q, req.query.p, req.query.n)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

// Radio & Reco
app.get('/api/radio/featured', async (req, res) => {
    try { res.json(await api.getRadioFeatured(req.query.lang)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/radio/create/featured', async (req, res) => {
    try { res.json(await api.createFeaturedStation(req.query.name)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/radio/create/artist', async (req, res) => {
    try { res.json(await api.createArtistStation(req.query.name)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/radio/create/song', async (req, res) => {
    try { res.json(await api.createSongStation(req.query.id)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/radio/songs/:stationId', async (req, res) => {
    try { res.json(await api.getStationSongs(req.params.stationId, req.query.n)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/reco/songs/:id', async (req, res) => {
    try { res.json(await api.getSongReco(req.params.id, req.query.lang)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/reco/albums/:id', async (req, res) => {
    try { res.json(await api.getAlbumReco(req.params.id)); }
    catch (e) { res.status(500).json({ error: e.message }); }
});

// Proxy Stream
app.get('/api/proxy/stream', async (req, res) => {
    const { url } = req.query;
    if (!url) return res.status(400).json({ error: 'URL required' });
    try {
        const response = await axios({
            method: 'get', url, responseType: 'stream',
            headers: { 'Referer': 'https://www.jiosaavn.com/', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' }
        });
        res.set('Content-Type', response.headers['content-type']);
        if (response.headers['content-length']) res.set('Content-Length', response.headers['content-length']);
        res.set('Accept-Ranges', 'bytes');
        response.data.pipe(res);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

if (require.main === module) {
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;

