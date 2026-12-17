"use client";
import { Renderer } from "@openuidev/react-lang";
import { library } from "@/lib/openui";

export function GeneratedInterface({ response, isStreaming }: { response: string; isStreaming: boolean }) {
  if (!response) return <p className="muted text-sm py-5">Your task-specific interface will appear here.</p>;
  return <Renderer response={response} library={library} isStreaming={isStreaming} onError={(errors) => console.error("OpenUI render error", errors)} />;
}
