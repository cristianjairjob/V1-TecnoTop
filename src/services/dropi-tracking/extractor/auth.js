// Adapted from the supplied extractor. Sessions remain encrypted in MySQL.
export const BASE_HEADERS = {
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'es-ES,es;q=0.7',
  'Content-Type': 'application/json',
  Origin: 'https://app.dropi.co', Referer: 'https://app.dropi.co/',
  priority: 'u=1, i',
  'sec-ch-ua': '"Chromium";v="158", "Not.A/Brand";v="24", "Brave";v="158"',
  'sec-ch-ua-mobile': '?1', 'sec-ch-ua-platform': '"iOS"',
  'sec-fetch-dest': 'empty', 'sec-fetch-mode': 'cors', 'sec-fetch-site': 'same-site', 'sec-gpc': '1',
  'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
  'x-captcha-token': '',
};

/** @param {{session: (force?: boolean) => Promise<string>}} client */
export async function getToken(client, forceRefresh = false) {
  const token = await client.session(forceRefresh);
  const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
  return { token, userId: payload.sub === undefined || payload.sub === null || payload.sub === '' ? '988947' : payload.sub };
}
