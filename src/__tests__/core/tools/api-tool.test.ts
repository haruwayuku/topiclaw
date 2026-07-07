import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { executeApiTool } from "@/core/tools/api-tool";
import http from "http";

let server: http.Server;
const PORT = 18999;

beforeAll(() => {
  server = http.createServer((req, res) => {
    if (req.url === "/api/echo" && req.method === "POST") {
      let body = "";
      req.on("data", chunk => body += chunk);
      req.on("end", () => {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ echo: JSON.parse(body), header: req.headers["x-custom"] }));
      });
    } else {
      res.writeHead(404);
      res.end();
    }
  });
  return new Promise<void>(resolve => server.listen(PORT, resolve));
});

afterAll(() => { server.close(); });

describe("API Tool Executor", () => {
  it("makes a POST request and returns response", async () => {
    const result = await executeApiTool(
      { method: "POST", url: `http://localhost:${PORT}/api/echo`, headers: { "Content-Type": "application/json", "X-Custom": "test-val" }, bodyTemplate: '{"greeting":"{{message}}"}', timeout: 5000 },
      { message: "hello world" }
    );
    expect(result.status).toBe(200);
    expect(result.body).toEqual({ echo: { greeting: "hello world" }, header: "test-val" });
  });

  it("resolves template variables in URL", async () => {
    const result = await executeApiTool(
      { method: "GET", url: `http://localhost:${PORT}/api/{{endpoint}}`, timeout: 5000 },
      { endpoint: "echo" }
    );
    expect(result.status).toBe(404);
  });

  it("returns error on connection failure", async () => {
    const result = await executeApiTool(
      { method: "GET", url: "http://localhost:19999/nonexistent", timeout: 1000 },
      {}
    );
    expect(result.status).toBe(0);
    expect(typeof result.body).toBe("string");
  });
});
