# SandboxPilot

**Give every AI agent its own secure machine.**

SandboxPilot is an OpenUI-powered execution workspace combining task-specific interfaces, isolated Microsandbox execution, and governed external tool invocation through Monid.

## Architecture

- Next.js + React + TypeScript application.
- OpenUI Lang for streaming, generated interfaces.
- Microsandbox TypeScript SDK for isolated execution.
- Monid discovery, endpoint inspection, explicit approval, and invocation.
- Server-only credentials; browser never receives provider secrets.

## Status

Buildathon implementation in progress. Sandbox execution is disabled by default and must run on a dedicated host with a supported virtualization backend. Do not expose the starter routes publicly without authentication, authorization, quotas, network restrictions, and audit logging.

## Local setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Configure `THESYS_API_KEY` for OpenUI. Configure `MONID_API_KEY` for Monid. Enable Microsandbox only on a supported host by setting `ENABLE_SANDBOX_EXECUTION=true`.

See the project source and deployment notes for the current implementation and limitations.
