# SandboxPilot

**Give every AI agent its own secure machine.**

SandboxPilot combines OpenUI Lang task-specific interfaces, Microsandbox hardware-isolated execution, and Monid's discover → inspect → approve → run tool network.

## Local setup

Node.js 22+:

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `THESYS_API_KEY` to enable generated interfaces and `MONID_API_KEY` to enable Monid discovery.

## Microsandbox worker

The persistent sandbox API keeps sandbox handles in worker-process memory. Run it as a dedicated long-lived Node.js worker on a supported virtualization host, not as a serverless function.

Set:

```dotenv
ENABLE_SANDBOX_EXECUTION=true
SANDBOXPILOT_WORKER_TOKEN=<long-random-secret>
```

Enter the worker token in the dashboard to generate OpenUI responses, discover/inspect/run Monid endpoints, and create, execute in, and stop sandboxes. The token is held in page memory and sent only to same-origin API routes. Server routes validate it with a constant-time comparison. Rotate it if exposed.

**Important:** this starter is a single-workspace buildathon deployment. Before public multi-user deployment, add user identity, per-user sandbox ownership, durable session metadata, quotas, concurrency limits, default-deny network egress, rate limits, output retention, and audit logs. Process-local sessions disappear on worker restart.

## API

- `POST /api/generate`: streams OpenUI Lang through the Thesys Gateway; workspace token required.
- `POST /api/monid`: discover, inspect, and run Monid endpoints. Paid runs require explicit UI confirmation; asynchronous runs can be polled via `GET /api/monid/runs/:runId`.
- `GET|POST /api/sandboxes`: list/create worker-local sandboxes; requires worker bearer token.
- `POST /api/sandboxes/:id/exec`: run Python or Node with a 30-second timeout; requires worker bearer token.
- `POST /api/sandboxes/:id/stream`: stream stdout/stderr and exit events over SSE.
- `GET|PUT /api/sandboxes/:id/files`: list/read/write files under `/workspace`.
- `GET /api/sandboxes/:id/metrics`: inspect CPU, memory, disk, and network counters.
- `DELETE /api/sandboxes/:id`: stop a sandbox; requires worker bearer token.

## Build

```bash
npm run typecheck
npm run build
```

OpenUI output is presentation, never executable backend code. Provider credentials stay server-side.
