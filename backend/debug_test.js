const axios = require('axios');

const BASE_URL = 'https://www.jiosaavn.com/api.php';
const COMMON_PARAMS = {
  api_version: 4,
  _format: 'json',
  _marker: 0,
  ctx: 'web6dot0',
};

async function test() {
  const query = 'Believer';
  console.log(`Searching for "${query}"...`);
  const searchRes = await axios.get(BASE_URL, {
    params: {
      ...COMMON_PARAMS,
      __call: 'search.getResults',
      q: query,
    }
  });

  const song = searchRes.data.results[0];
  console.log(`Found: ${song.title} by ${song.subtitle}`);
  const encryptedUrl = song.more_info.encrypted_media_url;
  console.log(`Encrypted URL: ${encryptedUrl}`);

  console.log('Generating auth token...');
  const streamRes = await axios.get(BASE_URL, {
    params: {
      ...COMMON_PARAMS,
      __call: 'song.generateAuthToken',
      url: encryptedUrl,
      bitrate: 320,
    }
  });

  console.log('Stream Data:', JSON.stringify(streamRes.data, null, 2));
}

test();
