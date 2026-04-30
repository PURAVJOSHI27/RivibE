const axios = require('axios');

const BASE_URL = 'https://www.jiosaavn.com/api.php';
const COMMON_PARAMS = {
  api_version: 4,
  _format: 'json',
  _marker: 0,
  ctx: 'web6dot0', // Updated as per user request
};

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'application/json',
  },
});

// Helper to format image URLs (Replace 150x150 with 500x500 for high-res)
const formatImageUrl = (url) => {
  if (!url) return null;
  return url.replace('150x150', '500x500').replace('50x50', '500x500');
};

// Helper to format song data
const formatSong = (song) => {
  if (!song) return null;
  const info = song.more_info || {};
  return {
    id: song.id || song.songid || song.perma_url?.split('/').pop(),
    title: (song.title || song.song || song.name || 'Unknown Track').replace(/&quot;/g, '"').replace(/&amp;/g, '&'),
    subtitle: (song.subtitle || song.description || song.music || '').replace(/&quot;/g, '"').replace(/&amp;/g, '&'),
    image: formatImageUrl(song.image),
    language: song.language,
    year: song.year,
    duration: info.duration || song.duration,
    album: info.album || song.album,
    album_id: info.album_id || song.albumid,
    encrypted_media_url: info.encrypted_media_url || song.encrypted_media_url,
    has_lyrics: (info.has_lyrics === 'true') || song.has_lyrics === 'true',
    artistMap: info.artistMap || song.artistMap,
    artist: info.music || song.music || song.artist || song.subtitle,
  };
};

const api = {
  // --- Discovery & Browse ---

  getLaunchData: async () => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'webapi.getLaunchData' } });
    return response.data;
  },

  getCharts: async () => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'content.getCharts' } });
    return (response.data || []).map(chart => ({ ...chart, image: formatImageUrl(chart.image) }));
  },

  getFeaturedPlaylists: async (page = 1, limit = 20) => {
    const response = await axiosInstance.get('', {
      params: { ...COMMON_PARAMS, __call: 'content.getFeaturedPlaylists', fetch_from_serialized_files: 'true', p: page, n: limit }
    });
    return (response.data.data || response.data || []).map(p => ({ ...p, image: formatImageUrl(p.image) }));
  },

  getTopArtists: async () => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'social.getTopArtists' } });
    return (response.data.top_artists || []).map(a => ({ ...a, image: formatImageUrl(a.image) }));
  },

  getNewReleases: async (page = 1, limit = 20) => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'content.getAlbums', p: page, n: limit } });
    return (response.data.data || response.data || []).map(a => ({ ...a, image: formatImageUrl(a.image) }));
  },

  getTrending: async (type = 'song', language = 'hindi') => {
    const response = await axiosInstance.get('', {
      params: { ...COMMON_PARAMS, __call: 'content.getTrending', entity_type: type, entity_language: language }
    });
    return (response.data || []).map(item => ({ ...item, image: formatImageUrl(item.image) }));
  },

  getTopSearches: async () => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'content.getTopSearches' } });
    return response.data || [];
  },

  getBrowseModules: async () => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'content.getBrowseModules' } });
    if (response.data.browse_discover) {
      response.data.browse_discover = response.data.browse_discover.map(item => ({ ...item, image: formatImageUrl(item.image) }));
    }
    return response.data;
  },

  getTopPodcasts: async (page = 1, limit = 20) => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'content.getTopShows', n: limit, p: page } });
    return (response.data.data || []).map(p => ({ ...p, image: formatImageUrl(p.image || p.more_info?.square_image) }));
  },

  // --- Content Details ---

  getSongDetails: async (pids) => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'song.getDetails', pids } });
    return (response.data.songs || []).map(formatSong);
  },

  getAlbumDetails: async (albumId) => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'content.getAlbumDetails', albumid: albumId } });
    return {
      ...response.data,
      image: formatImageUrl(response.data.image),
      list: (response.data.list || []).map(formatSong),
    };
  },

  getPlaylistDetails: async (listId, limit = 50) => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'playlist.getDetails', listid: listId, n: limit } });
    return {
      ...response.data,
      image: formatImageUrl(response.data.image),
      list: (response.data.list || []).map(formatSong),
    };
  },

  getMixDetails: async (mixId, limit = 50) => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'content.getMixDetails', mixid: mixId, n: limit } });
    return {
      ...response.data,
      image: formatImageUrl(response.data.image),
      list: (response.data.list || []).map(formatSong),
    };
  },

  getArtistPage: async (artistId, songLimit = 30, albumLimit = 10) => {
    const response = await axiosInstance.get('', {
      params: { 
        ...COMMON_PARAMS, 
        __call: 'artist.getArtistPageDetails', 
        artistId: artistId, 
        artist_id: artistId, // Adding fallback key
        n_song: songLimit, 
        n_album: albumLimit 
      }
    });
    const data = response.data;
    const songs = data.topSongs || data.top_songs || [];
    return {
      ...data,
      image: formatImageUrl(data.image),
      topSongs: songs.map(formatSong),
      topAlbums: (data.topAlbums || data.top_albums || []).map(a => ({ ...a, image: formatImageUrl(a.image) })),
    };
  },

  getArtistByToken: async (token, page = 0, nSong = 50, nAlbum = 50) => {
    const response = await axiosInstance.get('', {
      params: {
        ...COMMON_PARAMS,
        __call: 'webapi.get',
        token,
        type: 'artist',
        p: page,
        n_song: nSong,
        n_album: nAlbum,
        ctx: 'web6dot0'
      }
    });
    const data = response.data;
    const songs = data.topSongs || data.top_songs || [];
    return {
      ...data,
      image: formatImageUrl(data.image),
      topSongs: songs.map(formatSong),
      topAlbums: (data.topAlbums || data.top_albums || []).map(a => ({ ...a, image: formatImageUrl(a.image) })),
    };
  },

  getArtistAlbums: async (artistId, page = 1) => {
    const response = await axiosInstance.get('', {
      params: { ...COMMON_PARAMS, __call: 'artist.getArtistPageDetails', artistId, n_song: 0, n_album: 50, page }
    });
    return (response.data.topAlbums || []).map(a => ({ ...a, image: formatImageUrl(a.image) }));
  },

  getLyrics: async (songId) => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'lyrics.getLyrics', lyrics_id: songId } });
    return response.data;
  },

  // --- Streaming ---

  getStreamUrl: async (encryptedUrl, bitrate = '320') => {
    const response = await axiosInstance.get('', {
      params: { ...COMMON_PARAMS, __call: 'song.generateAuthToken', url: encryptedUrl, bitrate }
    });
    return response.data;
  },

  // --- Search ---

  searchSongs: async (query, page = 1, limit = 20) => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'search.getResults', q: query, p: page, n: limit } });
    const data = response.data;
    const results = data.results || (data.data && data.data.results) || [];
    return {
      results: results.map(formatSong),
      total: data.total || results.length,
    };
  },

  searchAutocomplete: async (query) => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'autocomplete.get', query } });
    return {
      albums: response.data.albums?.data?.map(a => ({ ...a, image: formatImageUrl(a.image) })) || [],
      playlists: response.data.playlists?.data?.map(p => ({ ...p, image: formatImageUrl(p.image) })) || [],
      artists: response.data.artists?.data?.map(a => ({ ...a, image: formatImageUrl(a.image) })) || [],
      songs: response.data.songs?.data?.map(formatSong) || [],
    };
  },

  searchAlbums: async (query, page = 1, limit = 20) => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'search.getAlbumResults', q: query, p: page, n: limit } });
    return response.data;
  },

  searchArtists: async (query, page = 1, limit = 20) => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'search.getArtistResults', q: query, p: page, n: limit } });
    return response.data;
  },

  searchPlaylists: async (query, page = 1, limit = 20) => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'search.getPlaylistResults', q: query, p: page, n: limit } });
    return response.data;
  },

  // --- Radio & Recommendations ---

  getRadioFeatured: async (languages = 'hindi,english') => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'webradio.getFeaturedStations', languages } });
    return response.data;
  },

  createFeaturedStation: async (name) => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'webradio.createFeaturedStation', name } });
    return response.data;
  },

  createArtistStation: async (artistName) => {
    const response = await axiosInstance.get('', {
      params: { ...COMMON_PARAMS, __call: 'webradio.createArtistStation', name: artistName, query: artistName, language: 'hindi' }
    });
    return response.data;
  },

  createSongStation: async (songId) => {
    const response = await axiosInstance.get('', {
      params: { ...COMMON_PARAMS, __call: 'webradio.createEntityStation', entity_id: `["${songId}"]`, entity_type: 'queue', freemium: 'true' }
    });
    return response.data;
  },

  getStationSongs: async (stationId, limit = 20) => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'webradio.getSong', stationid: stationId, k: limit } });
    // Returns object with numeric keys, convert to array
    return Object.values(response.data).filter(item => item && typeof item === 'object').map(formatSong);
  },

  getSongReco: async (songId, language = 'hindi,english') => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'reco.getreco', pid: songId, language, ctx: 'web6dot0' } });
    return (response.data || []).map(formatSong);
  },

  getAlbumReco: async (albumId) => {
    const response = await axiosInstance.get('', { params: { ...COMMON_PARAMS, __call: 'reco.getAlbumReco', albumid: albumId } });
    return (response.data || []).map(a => ({ ...a, image: formatImageUrl(a.image) }));
  },
};

module.exports = api;
