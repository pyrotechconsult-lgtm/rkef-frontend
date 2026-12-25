# RKEF-TWIN frontend

Operator desk for the RKEF digital twin: HTML, CSS, JavaScript modules and a locally bundled Three.js. All engineering calculations run on the backend service.

**Status: synthetic software demonstration.** The desk cannot write to equipment.

## Run it

Start the backend first (port 8000), then:

```bash
npm ci
npm run dev
```

Open <http://127.0.0.1:5173>. On Windows PowerShell set another backend with `$env:API_BASE_URL="https://your-api.onrender.com"; npm run dev`.

## Build and test

```bash
npm test
API_BASE_URL=https://your-api.onrender.com npm run build   # output in dist/
```

`API_BASE_URL` is an origin only: scheme and host, no path, no trailing slash. It is written into the build, so rebuild whenever it changes.

## Screens

Overview, process flowsheet, 3D plant, kiln, furnace, products and taps, all trends; mass and energy, thermochemistry, models and estimator, cost and emissions; MPC review, scenario lab, blend desk; plant set-up, static design, data pack, guide. English with optional Bahasa Indonesia labels.

## Files

`public/app.js` shell and time cursor; `public/api.js` every network call; `public/charts.js` SVG and canvas charts; `public/scene.js` Three.js plant; `public/views/` one file per screen; `build.mjs` bundler and local server; `tests/openapi.json` copy of the backend contract used by the contract test.

## Troubleshooting

| Symptom | Fix |
|---|---|
| "Cannot reach the service" | Is the backend running? Is this page's exact origin in its `ALLOWED_ORIGINS`? |
| Old screen after a deploy | Hard refresh (Ctrl+F5). Clear the build cache on Render and deploy again. |
| Wrong API address | Set `API_BASE_URL` and rebuild. |
| 3D view shows a table | The browser has no WebGL. The flowsheet shows the same data. |
| A sleeping free instance | The first request can take up to a minute. |

## Documents

[Deployment guide](docs/DEPLOYMENT_GUIDE.md): GitHub, Render, checks, fixes, rollback.
