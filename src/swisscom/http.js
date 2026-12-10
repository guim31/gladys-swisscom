// -----------------------------------------------------------------------------
// The one function the Internet-Box client uses to reach the network: a POST
// on node:http or node:https, redirects not followed. Recent firmwares serve
// the web services over HTTPS only, with a certificate issued for
// internetbox.swisscom.ch that cannot match a local IP address: it is not
// checked, as the browser of the user is told to accept it. Older firmwares
// serve plain HTTP on the local network.
//
// The client takes this function as a parameter: the tests replace it with an
// in-memory box (test/helpers/fakeBox.js).
// -----------------------------------------------------------------------------

import http from 'node:http';
import https from 'node:https';

// The device list weighs about 5 KB per device (130 KB for 25 devices on an
// Internet-Box 4): a few hundred devices stay well below this.
const MAX_BODY_BYTES = 8 * 1024 * 1024;

/**
 * @param {string} url absolute http:// or https:// URL
 * @param {object} [options]
 * @param {'GET'|'POST'} [options.method]
 * @param {string} [options.body] request body (POST)
 * @param {Record<string, string>} [options.headers]
 * @param {number} [options.timeoutMs]
 * @returns {Promise<{ status: number, headers: Record<string, string|string[]>, body: string }>}
 */
export function httpRequest(url, { method = 'GET', body, headers = {}, timeoutMs = 15_000 } = {}) {
  const target = new URL(url);
  const payload = body === undefined ? null : Buffer.from(body);
  const secure = target.protocol === 'https:';
  const transport = secure ? https : http;

  return new Promise((resolve, reject) => {
    const request = transport.request(
      target,
      {
        method,
        headers: {
          accept: 'application/json, text/javascript, */*; q=0.01',
          ...(payload
            ? {
                'content-type': 'application/x-sah-ws-4-call+json',
                'content-length': payload.length,
              }
            : {}),
          ...headers,
        },
        timeout: timeoutMs,
        // Never reuse a socket across boxes or sessions.
        agent: false,
        ...(secure ? { rejectUnauthorized: false } : {}),
      },
      (response) => {
        const chunks = [];
        let size = 0;
        response.on('data', (chunk) => {
          size += chunk.length;
          if (size > MAX_BODY_BYTES) {
            request.destroy(new Error('Response too large'));
            return;
          }
          chunks.push(chunk);
        });
        response.on('end', () =>
          resolve({
            status: response.statusCode ?? 0,
            headers: response.headers,
            body: Buffer.concat(chunks).toString('utf8'),
          }),
        );
        response.on('error', reject);
      },
    );
    request.on('timeout', () => {
      const error = new Error(`Timed out after ${timeoutMs} ms`);
      error.code = 'ETIMEDOUT';
      request.destroy(error);
    });
    request.on('error', reject);
    request.end(payload ?? undefined);
  });
}
