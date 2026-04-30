const api = require('./backend/api');

async function debug() {
    try {
        console.log("Fetching top artists...");
        const artists = await api.getTopArtists();
        console.log("First artist sample:", JSON.stringify(artists[0], null, 2));
        
        if (artists.length > 0) {
            const id = artists[0].artistId || artists[0].id || artists[0].artist_id || artists[0].perma_url?.split('/').pop();
            console.log(`Fetching details for artist ID: ${id}`);
            const details = await api.getArtistPage(id);
            console.log("Artist details (topSongs count):", details.topSongs?.length);
            console.log("Artist details (topAlbums count):", details.topAlbums?.length);
            console.log("Artist details sample:", JSON.stringify({
                name: details.name,
                image: details.image,
                topSongs: details.topSongs?.slice(0, 2),
                topAlbums: details.topAlbums?.slice(0, 2)
            }, null, 2));
        }
    } catch (e) {
        console.error("Debug Error:", e);
    }
}

debug();
