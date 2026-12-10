import { Buffer } from 'node:buffer';
import { handleMcp } from '../mcp/server.mjs';

export default {
  fetch(request) {
    const site = process.env.CATALOG_SITE || 'https://liao123.github.io/AI-web-Compentent/';
    return handleMcp(request, site, '/api/mcp', bytes => Buffer.from(bytes).toString('base64'));
  },
};
