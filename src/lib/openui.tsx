import { createLibrary, defineComponent } from "@openuidev/react-lang";
import { z } from "zod/v4";

const Stack = defineComponent({
  name: "Stack",
  description: "A vertical layout for related interface elements.",
  props: z.object({ title: z.string().optional() }),
  component: ({ props, children }) => <section className="space-y-3">{props.title && <h3 className="font-semibold">{props.title}</h3>}{children}</section>
});
const Panel = defineComponent({
  name: "Panel",
  description: "A bordered card with a title and optional description.",
  props: z.object({ title: z.string(), description: z.string().optional() }),
  component: ({ props, children }) => <section className="panel p-4"><h3 className="font-semibold">{props.title}</h3>{props.description && <p className="muted text-xs mt-1">{props.description}</p>}<div className="mt-3">{children}</div></section>
});
const Metric = defineComponent({
  name: "Metric",
  description: "A compact label, value, and optional detail.",
  props: z.object({ label: z.string(), value: z.string(), detail: z.string().optional() }),
  component: ({ props }) => <div className="panel p-3"><div className="muted text-xs">{props.label}</div><div className="text-xl font-semibold mt-1">{props.value}</div>{props.detail && <div className="muted text-xs mt-1">{props.detail}</div>}</div>
});
const Terminal = defineComponent({
  name: "Terminal",
  description: "Displays inert command output. It does not execute code.",
  props: z.object({ command: z.string(), output: z.string(), status: z.enum(["success","error","running"]) }),
  component: ({ props }) => <div className="overflow-hidden rounded-xl border border-[#293340]"><div className="bg-[#151c25] px-3 py-2 text-xs muted">terminal · {props.status}</div><div className="bg-[#070a0e] p-3 font-mono text-xs"><div className="green">$ {props.command}</div><pre className="whitespace-pre-wrap text-[#c7d1dc] mt-2">{props.output}</pre></div></div>
});
const Notice = defineComponent({
  name: "Notice",
  description: "A status or security notice.",
  props: z.object({ heading: z.string(), body: z.string(), tone: z.enum(["info","success","warning","danger"]) }),
  component: ({ props }) => <div className="panel p-3"><div className="font-semibold text-sm">{props.heading}</div><p className="muted text-sm mt-1">{props.body}</p></div>
});
export const library = createLibrary({ root: "Stack", components: [Stack, Panel, Metric, Terminal, Notice] });
export const openUiSystemPrompt = library.prompt({
  preamble: [
    "You are SandboxPilot, an AI execution operator.",
    "Respond with compact task-specific interfaces, not walls of prose.",
    "Use only registered components and their declared properties.",
    "Never claim a task was executed unless a verified execution result is included in the conversation.",
    "Do not emit executable JavaScript, HTML, or arbitrary components.",
    "When presenting a plan, label it as a plan. When presenting results, distinguish verified output from suggestions."
  ].join(" ")
});
