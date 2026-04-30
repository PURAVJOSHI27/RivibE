const API_BASE = 'http://localhost:5000/api';

const api = {
    async fetch(endpoint) {
        try {
            const res = await fetch(`${API_BASE}${endpoint}`);
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            return await res.json();
        } catch (e) {
            console.error('API Fetch Error:', e);
            return null;
        }
    },

    async getTrending(page = 1) {
        return this.fetch(`/trending?type=song&lang=hindi&p=${page}`);
    },

    async searchSongs(query, page = 1) {
        return this.fetch(`/search/songs?q=${encodeURIComponent(query)}&p=${page}`);
    },

    async getStream(songId) {
        return this.fetch(`/songs/${songId}/stream?bitrate=320`);
    },

    async getLyrics(songId) {
        return this.fetch(`/lyrics/${songId}`);
    }
};

export default api;
