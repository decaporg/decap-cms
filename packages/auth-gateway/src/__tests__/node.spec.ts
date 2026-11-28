import { afterEach, describe, expect, it } from 'vitest';

import { createNodeServer } from '../node.js';

import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

let server: Server | undefined;

afterEach(async () => {
  await new Promise(resolve => server?.close(resolve));
  server = undefined;
});

async function listen() {
  server = createNodeServer({
    publicOrigin: 'https://auth.example.com',
    github: { clientId: 'client-id', clientSecret: 'client-secret' },
    secret: 'x'.repeat(40),
    allowedOrigins: ['https://cms.example.com'],
  });
  await new Promise<void>(resolve => server!.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

describe('createNodeServer', () => {
  it('builds URLs from the public origin and passes headers, status and cookies through', async () => {
    const base = await listen();
    const response = await fetch(`${base}/auth?provider=github&site_id=cms.example.com&scope=repo`, {
      redirect: 'manual',
    });
    expect(response.status).toBe(302);
    const location = new URL(response.headers.get('location')!);
    expect(location.searchParams.get('redirect_uri')).toBe('https://auth.example.com/callback');
    expect(response.headers.getSetCookie()[0]).toMatch(/^decap_gw_state=/);
  });

  it('passes request bodies to the handler', async () => {
    const base = await listen();
    const response = await fetch(`${base}/auth/refresh?provider=github&site_id=cms.example.com`, {
      method: 'POST',
      headers: { origin: 'https://cms.example.com', 'content-type': 'application/x-www-form-urlencoded' },
      body: '',
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ message: 'Missing refresh_token' });
  });
});
