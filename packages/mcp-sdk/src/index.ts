export type JsonSchema = Record<string, any>;

export type McpPrincipal = {
  userId: string;
  roles: string[];
  groups?: string[];
};

export type McpContext = {
  traceId: string;
  tenantId: string;
  principal?: McpPrincipal;
};

export type McpToolSpec = {
  name: string;              // "ticket.create"
  description: string;
  inputSchema: JsonSchema;   // JSON Schema for input validation
  outputSchema?: JsonSchema; // optional
};

export type McpInvokeRequest = {
  tool: string;
  input: unknown;
  context: McpContext;
};

export type McpInvokeResponse =
  | { ok: true; output: unknown }
  | { ok: false; error: { code: string; message: string; retryable?: boolean } };

export type McpToolHandler = (req: McpInvokeRequest) => Promise<McpInvokeResponse>;

export type McpTool = {
  spec: McpToolSpec;
  handler: McpToolHandler;
};

export function defineTool(tool: McpTool): McpTool {
  return tool;
}

/**
 * Tool server contract: a tool repo can export a list of tools.
 * The router (or a tool-host service) can load them.
 */
export function defineToolset(tools: McpTool[]) {
  const byName = new Map<string, McpTool>();
  for (const t of tools) {
    if (byName.has(t.spec.name)) throw new Error(`Duplicate tool name: ${t.spec.name}`);
    byName.set(t.spec.name, t);
  }
  return {
    listTools(): McpToolSpec[] {
      return tools.map(t => t.spec);
    },
    async invoke(req: McpInvokeRequest): Promise<McpInvokeResponse> {
      const t = byName.get(req.tool);
      if (!t) return { ok: false, error: { code: "TOOL_NOT_FOUND", message: `Tool not found: ${req.tool}` } };
      return await t.handler(req);
    }
  };
}
