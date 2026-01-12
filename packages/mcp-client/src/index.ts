import { request } from "undici";

export type McpCallOptions = {
  timeoutMs?: number;
  headers?: Record<string, string>;
};

export async function callTool(args: {
  routerUrl: string;          // e.g. http://mcp-router:7080
  tool: string;
  input: unknown;
  context: {
    traceId: string;
    tenantId: string;
    principal?: { userId: string; roles: string[]; groups?: string[] };
  };
  opts?: McpCallOptions;
}) {
  const url = `${args.routerUrl}/mcp/invoke`;
  const timeoutMs = args.opts?.timeoutMs ?? 10_000;

  const res = await request(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...(args.opts?.headers ?? {}) },
    body: JSON.stringify({ tool: args.tool, input: args.input, context: args.context }),
    headersTimeout: timeoutMs,
    bodyTimeout: timeoutMs
  });

  const json = await res.body.json();
  return { status: res.statusCode, json };
}
