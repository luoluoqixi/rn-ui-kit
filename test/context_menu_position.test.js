import { expect, test } from "bun:test";
import { fitContextMenuAnchorY } from "../src/core/components/ui/context_menu/context_menu_position";

test("右键菜单能放在点击点下方或上方时，保留原锚点以便正常翻转", () => {
  expect(fitContextMenuAnchorY(100, 300, 0, 600, 12, 8)).toBe(100);
  expect(fitContextMenuAnchorY(500, 300, 0, 600, 12, 8)).toBe(500);
});

test("两侧均放不下时，菜单向窗口内移动，并尽可能显示全部内容", () => {
  expect(fitContextMenuAnchorY(280, 420, 0, 600, 12, 8)).toBe(160);
  expect(fitContextMenuAnchorY(280, 700, 0, 600, 12, 8)).toBe(4);
  expect(fitContextMenuAnchorY(300, 700, 40, 600, 12, 8)).toBe(44);
});
