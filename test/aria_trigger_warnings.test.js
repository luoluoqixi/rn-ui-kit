import { expect, test } from "bun:test";

test("Web Tooltip 与菜单保留真实触发器语义和键盘事件边界", async () => {
  const child = Bun.spawn([process.execPath, "test", "./test/aria_trigger_warnings.fixture.jsx"], {
    cwd: new URL("../", import.meta.url).pathname,
    env: process.env, stdout: "pipe", stderr: "pipe",
  });
  const [code, stdout, stderr] = await Promise.all([child.exited, new Response(child.stdout).text(), new Response(child.stderr).text()]);
  expect({ code, output: code === 0 ? "passed" : stdout + stderr }).toEqual({ code: 0, output: "passed" });
}, 20000);
