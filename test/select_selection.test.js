import { expect, test } from "bun:test";
import { fileURLToPath } from "node:url";

test("Web Select 选中对勾和 renderer 边界", async () => {
  const child = Bun.spawn([process.execPath, "test", "./test/select_selection.fixture.jsx"], {
    cwd: fileURLToPath(new URL("../", import.meta.url)), stdout: "pipe", stderr: "pipe",
  });
  const [code, stdout, stderr] = await Promise.all([child.exited, new Response(child.stdout).text(), new Response(child.stderr).text()]);
  expect({ code, output: code === 0 ? "passed" : stdout + stderr }).toEqual({ code: 0, output: "passed" });
}, 30000);
