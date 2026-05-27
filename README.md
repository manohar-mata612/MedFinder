# MedFinder Job Application Portal

React + Vite client and an Express server that proxies the upstream Hatch MCP server and serves the built SPA.

## Project layout

```
.
├── client/        # React + Vite SPA (built into client/dist)
├── server/        # Express MCP proxy + static host
├── package.json   # Root orchestrator + Cloud Run buildpack entry
└── .gcloudignore
```

## Local development

```bash
# install everything
npm run install:all

# build the client once
npm run build

# run the server (serves built SPA on http://localhost:8080)
npm start
```

For client hot-reload during UI work:

```bash
# terminal 1
npm run dev:server

# terminal 2  (Vite dev server on :5173, proxies /api/mcp to :8080)
npm run dev:client
```

## Deploy to Google Cloud Run (no Docker)

The root `package.json` is shaped for Google Cloud Buildpacks:

- `npm install` installs the server dependency (`express`)
- `gcp-build` installs client deps and builds `client/dist`
- `npm start` runs `node server/server.js`

Deploy directly from source:

```bash
gcloud run deploy medfinder-app \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --port 8080
```

Cloud Run will detect Node.js, run the buildpack, and host the resulting service. No Dockerfile is needed.

## Environment variables

| Name           | Default                                   | Purpose                           |
| -------------- | ----------------------------------------- | --------------------------------- |
| `PORT`         | `8080`                                    | Port the Express server binds.    |
| `MCP_UPSTREAM` | `https://hatch-one.vercel.app/api/mcp`    | Upstream MCP server URL.          |
