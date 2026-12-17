# SandboxPilot

**Give every AI agent its own secure machine.**

SandboxPilot combines task-specific OpenUI interfaces, Microsandbox microVM execution, and Monid's discover → inspect → approve → run tool network.

## Local setup

Requirements: Node.js 22+.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Configure `THESYS_API_KEY` for generated interfaces and `MONID_API_KEY` for Monid. To create local VMs on a KVM-enabled Linux host, set `ENABLE_SANDBOX_EXECUTION=true` in `.env.local` and keep `MSB_BACKEND=local`. The dashboard's worker token is sent only to same-origin API routes; keep all provider credentials server-side.

## Deploy on Render

The repository includes a Render Blueprint (`render.yaml`). In Render, choose **New → Blueprint**, connect `mahmudsudo/SandBoxPilot`, and select `main`.

The Blueprint creates a paid, always-on Node web service. Add these secrets when Render prompts for them:

- `SANDBOXPILOT_WORKER_TOKEN`: generated automatically by the Blueprint; copy its value from the Render service's environment settings when entering the dashboard.
- `THESYS_API_KEY`: required for OpenUI generation.
- `MSB_API_KEY`: Microsandbox Cloud API key, required for remote VM execution.
- `MONID_API_KEY`: optional; required only for Monid discovery and tool calls. `MONID_API_BASE_URL` defaults to `https://api.monid.ai/v1`.

The Blueprint selects `MSB_BACKEND=cloud`, sets `MSB_API_URL=https://api.microsandbox.dev`, generates a strong worker token, and leaves `ENABLE_SANDBOX_EXECUTION=false` as a safe default. After adding a valid Microsandbox Cloud key and a Thesys key, set `ENABLE_SANDBOX_EXECUTION=true` in the Render service environment and redeploy. Keep the worker token private; enter it in the dashboard when using the app.

Microsandbox's local Linux runtime requires KVM. Render documents Docker and long-running web services, but does not document KVM device passthrough. This deployment therefore uses Microsandbox Cloud's cloud backend rather than attempting to launch local microVMs inside Render. The SDK uses the same sandbox API with `MSB_BACKEND=cloud` and `MSB_API_KEY`.

Use a paid Render instance: free web services spin down when idle. The application keeps active sandbox handles in process memory, so use one Render instance (no horizontal scaling) for this buildathon deployment. A process restart loses the app's in-memory session index; stop or recreate sessions after a restart.

## Runtime and security notes

- Sandbox execution is disabled by default. Enable it only after configuring Microsandbox Cloud.
- OpenUI output is presentation, never executable backend code.
- Monid paid runs require an explicit approval step. The server re-inspects pricing immediately before invocation and rejects changes to the pricing model, amount, flat fee, or currency. Asynchronous runs are polled through Monid's run-status API.
- This is a single-workspace buildathon deployment, not a multi-tenant production control plane. Before public multi-user use, add user identity, per-user sandbox ownership, durable session metadata, quotas, concurrency limits, default-deny egress policy, rate limits, output retention, and audit logs.
- Never commit `.env.local`, API keys, or worker tokens.

## API

- `POST /api/generate`: streams OpenUI Lang responses through the Thesys-compatible chat-completions API.
- `POST /api/monid`: discover, inspect, and run Monid endpoints.
- `GET /api/monid/runs/:runId`: poll asynchronous Monid runs.
- `GET|POST /api/sandboxes`: list/create sandbox sessions.
- `POST /api/sandboxes/:id/exec`: execute Python or Node code.
- `POST /api/sandboxes/:id/stream`: stream stdout/stderr and exit events over SSE.
- `GET|PUT /api/sandboxes/:id/files`: list/read/write files under `/workspace`.
- `GET /api/sandboxes/:id/metrics`: inspect resource metrics.
- `DELETE /api/sandboxes/:id`: stop a sandbox.
- `GET /api/health`: deployment health check.

## Verify locally

```bash
npm run typecheck
npm run build
```
