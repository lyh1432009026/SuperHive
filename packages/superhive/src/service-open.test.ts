import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { LOCAL_SECRET_FILENAME, localBrowserUrl, openBrowser, savedStartArgs } from "./service.js";

describe("openBrowser", () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  });

  it("stays quiet without a desktop or when the user opted out", () => {
    const url = "http://127.0.0.1:8787";
    expect(openBrowser(url, { CI: "1" })).toBe(false);
    expect(openBrowser(url, { BROWSER: "none" })).toBe(false);
    expect(openBrowser(url, { HIVE_NO_OPEN: "1" })).toBe(false);
    if (process.platform === "linux") expect(openBrowser(url, {})).toBe(false);
  });

  it("appends #local=<secret> from local-secret when present, and omits it when missing", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "hive-service-open-"));
    dirs.push(dir);
    expect(localBrowserUrl("http://127.0.0.1:8787", dir)).toBe("http://127.0.0.1:8787");
    writeFileSync(path.join(dir, LOCAL_SECRET_FILENAME), "abcd1234\n", { mode: 0o600 });
    expect(localBrowserUrl("http://127.0.0.1:8787", dir)).toBe(
      "http://127.0.0.1:8787/#local=abcd1234",
    );
  });

  it("preserves --trust-loopback in savedStartArgs", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "hive-service-args-"));
    dirs.push(dir);
    writeFileSync(
      path.join(dir, "server.json"),
      JSON.stringify({
        pid: process.pid,
        instanceId: "inst-1",
        healthUrl: "http://127.0.0.1:8787/health",
        publicUrl: "http://127.0.0.1:8787",
        dataDir: dir,
        logPath: path.join(dir, "server.log"),
        startedAt: new Date().toISOString(),
        startOptions: { host: "127.0.0.1", port: 8787, trustLoopback: true },
      }),
    );
    expect(savedStartArgs(dir)).toContain("--trust-loopback");
  });
});
