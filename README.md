# ModelSwitch

Local model router · by Mudassir Abbas

Pick a task and enter battery and temperature readings. Read host memory on demand. Rank the example catalog or sync installed models from [Ollama](https://docs.ollama.com/api/tags). For real inference, install Ollama separately, download a suitable local model and run Sync, then Generate locally. Generated responses are excluded from history.

## How it chooses

Model disk size × 1.25 plus 0.75 GiB is a planning heuristic. Context length, offloading and caches can substantially change consumption. Reserve additional headroom. Each model gets an editable quality rating, a matching-task bonus and a memory penalty weighted by battery and temperature. At 90°C or 5% battery the router pauses. This is a user-defined policy, not hardware protection. Generation rechecks installed names and current free RAM. It never downloads models. Example quality ratings are synthetic. Only use trusted local models. The service at 127.0.0.1:11434 receives the prompt.

## Launch

Use Node.js 24 or newer. No package downloads are required. Extract the folder first. On Windows double-click **Start.cmd**, or run `node server.mjs` from this folder and open [the workspace](http://127.0.0.1:4313). Stop with Ctrl+C. Change the PORT environment variable when launching manually to pick another port.

## Verification and internals

Run `node --test test.mjs`. The suite checks the engine, a real HTTP round trip, local origin controls and storage behavior. The front end is in index.html, style.css and ui.js. The server calls run(input) in engine.mjs. See the sample object in test.mjs for a request. POST /api/run accepts JSON up to 8 MiB, with the X-Session value from the local page. Responses provide a title and project-specific fields.

Responses are retained locally in .data/history.sqlite in plain text. History can open or delete any of the latest 60 saved results. GET /api/history lists results, GET or DELETE /api/history/{id} opens or removes one. Send save=false as a JSON boolean to skip persistence. Keep the data folder private. This single-user tool listens on loopback. Do not expose it through a public tunnel or share the session token.
