import { createServer } from 'node:http';
import { Readable } from 'node:stream';

import { createGateway } from './gateway.js';

import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import type { ReadableStream as WebReadableStream } from 'node:stream/web';
import type { GatewayHandler, GatewayOptions } from './gateway.js';

const MAX_BODY_BYTES = 16 * 1024;

/** Converts a `node:http` request to a Fetch API Request. */
export async function toRequest(req: IncomingMessage, origin: string): Promise<Request> {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) value.forEach(item => headers.append(key, item));
    else if (value !== undefined) headers.set(key, value);
  }
  const method = req.method ?? 'GET';
  let body: Uint8Array<ArrayBuffer> | undefined;
  if (method !== 'GET' && method !== 'HEAD') {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of req as AsyncIterable<Buffer>) {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) throw new Error('Request body too large');
      chunks.push(chunk);
    }
    body = new Uint8Array(Buffer.concat(chunks));
  }
  return new Request(new URL(req.url ?? '/', origin), { method, headers, ...(body ? { body } : {}) });
}

/** Writes a Fetch API Response to a `node:http` response. */
export async function writeResponse(response: Response, res: ServerResponse): Promise<void> {
  res.statusCode = response.status;
  const cookies = response.headers.getSetCookie();
  response.headers.forEach((value, key) => {
    if (key !== 'set-cookie') res.setHeader(key, value);
  });
  if (cookies.length > 0) res.setHeader('set-cookie', cookies);
  if (!response.body) {
    res.end();
    return;
  }
  await new Promise<void>((resolve, reject) => {
    Readable.fromWeb(response.body as WebReadableStream).pipe(res).on('finish', resolve).on(
      'error',
      reject,
    );
  });
}

export interface NodeServerOptions extends GatewayOptions {
  /**
   * The public origin the gateway is reached at, e.g.
   * `https://auth.example.com`. Used to rebuild request URLs; behind a proxy
   * the Host header cannot be trusted for that.
   */
  publicOrigin: string;
}

/** A `node:http` server running the gateway. Call `.listen(port)` on it. */
export function createNodeServer(options: NodeServerOptions): Server {
  const { publicOrigin, ...gatewayOptions } = options;
  const origin = new URL(publicOrigin).origin;
  const handler: GatewayHandler = createGateway(gatewayOptions);
  return createServer((req, res) => {
    toRequest(req, origin)
      .then(handler)
      .then(response => writeResponse(response, res))
      .catch(error => {
        console.error('[decap-auth-gateway]', error);
        if (!res.headersSent) res.statusCode = 400;
        res.end();
      });
  });
}
