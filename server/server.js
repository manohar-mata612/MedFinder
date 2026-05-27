/**
 * MedFinder Job Application — Express Backend
 *
 * Responsibilities:
 *  1. Proxy all /api/mcp POST requests to the upstream Hatch MCP server
 *  2. Serve the built React app from ../client/dist for every other route
 *
 * The MCP server uses JSON-RPC 2.0 over HTTP with no authentication.
 * Node 18+ built-in fetch is used — no extra dependencies required.
 */

const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8080;
const MCP_UPSTREAM = process.env.MCP_UPSTREAM || 'https://hatch-one.vercel.app/api/mcp';

app.use(express.json({ limit: '2mb' }));

app.post('/api/mcp', async (req, res) => {
  try {
    const upstream = await fetch(MCP_UPSTREAM, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body),
    });

    const data = await upstream.json();
    res.status(upstream.status).json(data);
  } catch (err) {
    console.error('[MCP proxy error]', err.message);
    res.status(502).json({
      jsonrpc: '2.0',
      id: req.body?.id ?? null,
      error: { code: -32603, message: `Upstream error: ${err.message}` },
    });
  }
});

const distDir = path.resolve(__dirname, '..', 'client', 'dist');
app.use(express.static(distDir));
app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`MedFinder server listening on http://0.0.0.0:${PORT}`);
});
