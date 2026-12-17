import type { Sandbox } from "microsandbox";

type Entry = { sandbox: Sandbox; createdAt: number; owner: string };
const globalStore = globalThis as typeof globalThis & { __sandboxPilotStore?: Map<string, Entry> };
const store = globalStore.__sandboxPilotStore ??= new Map<string, Entry>();

export function saveSandbox(id: string, entry: Entry) { store.set(id, entry); }
export function getSandbox(id: string) { return store.get(id); }
export function listSandboxes() {
  return [...store.entries()].map(([id, entry]) => ({ id, name: entry.sandbox.name, createdAt: entry.createdAt }));
}
export function removeSandbox(id: string) { const entry = store.get(id); store.delete(id); return entry; }
