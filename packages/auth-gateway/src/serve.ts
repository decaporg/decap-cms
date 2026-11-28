#!/usr/bin/env node
// Runs the gateway with `node:http`, configured from the environment. See
// README.md for the variables.
import { createNodeServer } from './node.js';

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`[decap-auth-gateway] ${name} is required`);
    process.exit(1);
  }
  return value;
}

const publicOrigin = required('PUBLIC_ORIGIN');
const basePath = process.env.BASE_PATH;
const githubBaseUrl = process.env.GITHUB_BASE_URL;
const scopes = process.env.ALLOWED_SCOPES;

const server = createNodeServer({
  publicOrigin,
  github: {
    clientId: required('GITHUB_CLIENT_ID'),
    clientSecret: required('GITHUB_CLIENT_SECRET'),
    ...(githubBaseUrl ? { baseUrl: githubBaseUrl } : {}),
  },
  secret: required('STATE_SECRET'),
  allowedOrigins: required('ALLOWED_ORIGINS').split(',').map(origin => origin.trim()).filter(Boolean),
  ...(basePath ? { basePath } : {}),
  ...(scopes ? { scopes: scopes.split(',').map(scope => scope.trim()) } : {}),
});

const port = Number(process.env.PORT ?? 8787);
server.listen(port, () => {
  console.log(`[decap-auth-gateway] listening on :${port}, public at ${publicOrigin}`);
});
