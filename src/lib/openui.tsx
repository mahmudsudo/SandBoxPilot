import { createLibrary, defineComponent } from "@openuidev/react-lang";
import { z } from "zod/v4";

const TextBlock = defineComponent({
  name: "TextBlock",
  description: "A short heading and explanatory paragraph.",
  props: z.object({ title: z.string(), body: z.string() }),
  component: ({ props }) => <div><h3 className="font-semibold">{props.title}</h3><p className="muted text-sm mt-1 leading-6">{props.body}</p></div>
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
const Panel = defineComponent({
  name: "Panel",
  description: "A titled panel containing generated interface components.",
  props: z.object({ title: z.string(), children: z.array(z.union([TextBlock.ref, Metric.ref, Terminal.ref, Notice.ref])) }),
  component: ({ props, renderNode }) => <section className="panel p-4"><h3 className="font-semibold">{props.title}</h3><div className="mt-3 space-y-3">{renderNode(props.children)}</div></section>
});
const Stack = defineComponent({
  name: "Stack",
  description: "The root vertical layout containing panels, metrics, terminal output, notices, and text blocks.",
  props: z.object({ children: z.array(z.union([Panel.ref, TextBlock.ref, Metric.ref, Terminal.ref, Notice.ref])) }),
  component: ({ props, renderNode }) => <div className="space-y-3">{renderNode(props.children)}</div>
});
export const library = createLibrary({
  root: "Stack",
  components: [Stack, Panel, TextBlock, Metric, Terminal, Notice],
  componentGroups: [
    { name: "Layout", components: ["Stack", "Panel"] },
    { name: "Execution", components: ["Terminal", "Metric", "Notice", "TextBlock"] }
  ]
});
export const openUiSystemPrompt = library.prompt({
  preamble: [
    "You are SandboxPilot, an AI execution operator.",
    "Respond with compact task-specific interfaces, not walls of prose.",
    "Always start with root = Stack([...]).",
    "Use only registered components and their declared properties.",
    "Never claim a task was executed unless a verified execution result is included in the conversation.",
    "Do not emit executable JavaScript, HTML, or arbitrary components.",
    "When presenting a plan, label it as a plan. Distinguish verified output from suggestions."
  ].join(" "),
  examples: [
    'root = Stack([Panel("Plan", [TextBlock("Step 1", "Inspect the input and identify its format."), Notice("Safety", "Execution happens in an isolated VM.", "info")]), Metric("Runtime", "Microsandbox", "Isolated execution")])'
  ]
});
