import type { ApiToolConfig } from "@/core/types";

function resolveTemplate(template: string, params: Record<string, unknown>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    return String(params[key] ?? "");
  });
}

export async function executeApiTool(
  config: ApiToolConfig,
  params: Record<string, unknown>
): Promise<{ status: number; body: unknown }> {
  const url = resolveTemplate(config.url, params);
  const bodyStr = config.bodyTemplate
    ? resolveTemplate(config.bodyTemplate, params)
    : undefined;

  const headers: Record<string, string> = { ...config.headers };
  if (bodyStr && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.timeout);

    const response = await fetch(url, {
      method: config.method,
      headers,
      body: bodyStr,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const contentType = response.headers.get("content-type") || "";
    const body = contentType.includes("application/json")
      ? await response.json()
      : await response.text();

    return { status: response.status, body };
  } catch (err: any) {
    return { status: 0, body: `API tool error: ${err.message}` };
  }
}
