import { createServer } from 'node:http';
import { handleMcp } from '../mcp/server.mjs';

const catalogSite = process.env.CATALOG_SITE || 'http://127.0.0.1/';
const publicOrigin = process.env.PUBLIC_ORIGIN || catalogSite;
const submission = {
  submissionToken: process.env.MCP_SUBMISSION_TOKEN,
  githubToken: process.env.MCP_GITHUB_TOKEN,
};
const maxBody = 1024 * 1024;

createServer(async (req, res) => {
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > maxBody) {
        res.writeHead(413).end();
        return;
      }
      chunks.push(chunk);
    }
    const request = new Request(`${new URL(publicOrigin).origin}${req.url}`, {
      method: req.method,
      headers: req.headers,
      body: size ? Buffer.concat(chunks) : undefined,
    });
    const response = await handleMcp(request, catalogSite, '/api/mcp', bytes => Buffer.from(bytes).toString('base64'), publicOrigin, submission);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
}).listen(3100, '127.0.0.1');
