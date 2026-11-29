import { afterEach, expect, mock, test } from "bun:test";
import { Window } from "happy-dom";

const win = new Window({ url: "http://localhost/" });
for (const key of ["window", "document", "navigator", "HTMLElement", "HTMLButtonElement", "HTMLAnchorElement", "HTMLInputElement", "HTMLTextAreaElement", "SVGElement", "Element", "Node", "NodeFilter", "HTMLLabelElement", "Event", "CustomEvent", "FocusEvent", "Document", "HTMLFormElement", "HTMLSelectElement", "DOMRect", "Range", "InputEvent", "MouseEvent", "KeyboardEvent", "PointerEvent", "ShadowRoot", "MutationObserver", "ResizeObserver", "CSSRuleList", "CSS"])
  globalThis[key] = key === "window" ? win : win[key];
globalThis.getComputedStyle = win.getComputedStyle.bind(win);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.requestAnimationFrame = fn => setTimeout(fn, 0);
globalThis.cancelAnimationFrame = clearTimeout;
const React = await import("react");
const { act } = React;
const RNW = await import("react-native-web");
mock.module("react-native", () => RNW);
mock.module("uniwind", () => ({ withUniwind: component => component, useCSSVariable: () => "#123456", ScopedVariables: ({ children }) => children, Uniwind: { updateCSSVariables() {}, setTheme() {} }, useUniwind: () => ({ theme: "light" }) }));
mock.module("../src/core/components/ui/utils/haptics", () => ({ useResolvedNativeHaptics: () => false, triggerNativeHaptics() {} }));
mock.module("../src/core/components/ui/button/button_loading_icon", () => ({ ButtonLoadingIcon: ({ children }) => children }));
const svg = {};
for (const name of ["Svg", "Path", "Circle", "G", "Defs", "LinearGradient", "Stop", "Rect", "Line", "Polyline", "Polygon", "Ellipse", "ClipPath", "Mask", "Text", "TSpan", "Use", "Symbol", "Pattern", "Image", "RadialGradient"])
  svg[name] = React.forwardRef(({ children, ...props }, ref) => React.createElement(name === "Svg" ? "svg" : name.toLowerCase(), { ...props, ref }, children));
mock.module("react-native-svg", () => ({ default: svg.Svg, ...svg }));
const scope = await import("../src/core/components/ui/utils/overlay/overlay_portal_scope.web");
mock.module("../src/core/components/ui/utils/overlay/overlay_portal_scope", () => scope);
const { TooltipHeroUI: Tooltip } = await import("../src/core/components/ui/tooltip/tooltip_heroui");
const { MenubarHeroUI: Menubar } = await import("../src/core/components/ui/menubar/menubar_heroui");
const { Button } = await import("../src/core/components/ui/button");
const { DropdownHeroUI: Dropdown } = await import("../src/core/components/ui/dropdown/dropdown_heroui");
const { ContextMenuHeroUI: ContextMenu } = await import("../src/core/components/ui/context_menu/context_menu_heroui");
const contextMenuHost = await import("../src/core/components/ui/context_menu/context_menu_host.web");
mock.module("../src/core/components/ui/context_menu/context_menu_host", () => contextMenuHost);
const { ContextMenu: PublicContextMenu } = await import("../src/core/components/ui/context_menu/context_menu");
const { MenuProvider } = await import("../src/core/components/ui/context_menu/menu_provider");
const { createRoot } = await import("react-dom/client");
const diagnostics = [];
for (const method of ["warn", "error"]) {
  const original = console[method].bind(console);
  console[method] = (...args) => { diagnostics.push(args.map(String).join(" ")); original(...args); };
}
const warnings = () => diagnostics.filter(message => /<(?:Pressable|Focusable)>|stopPropagation is now/.test(message));
let root;
async function settle() { await act(async () => new Promise(resolve => setTimeout(resolve, 40))); }
async function render(content) {
  const mount = document.createElement("div"); document.body.append(mount); root = createRoot(mount);
  await act(() => root.render(content)); await settle();
}
async function key(node, value) {
  for (const type of ["keydown", "keyup"]) await act(() => node.dispatchEvent(new win.KeyboardEvent(type, { key: value, bubbles: true, cancelable: true })));
  await settle();
}
afterEach(async () => { await act(() => root?.unmount()); root = undefined; await settle(); document.body.replaceChildren(); diagnostics.length = 0; });

test("ContextMenu 不截断文件树首个 mousedown，关闭右键菜单后同一行仍能左键", async () => {
  const presses = [];
  const options = { bubbles: true, cancelable: true, detail: 1, clientX: 20, clientY: 10 };
  await render(<ContextMenu trigger={<RNW.Pressable role="treeitem" testID="file" onPressIn={() => presses.push("in")} onPress={() => presses.push("press")}>
    <RNW.Text>文件</RNW.Text>
  </RNW.Pressable>} items={[{ value: "open", label: "打开" }]} />);
  const row = document.querySelector('[data-testid="file"]');
  const click = async () => {
    const down = new win.MouseEvent("mousedown", { ...options, button: 0, buttons: 1 });
    const reachedDocument = mock(() => {});
    document.addEventListener("mousedown", reachedDocument, { once: true });
    try {
      await act(() => row.dispatchEvent(down));
      await act(() => row.dispatchEvent(new win.MouseEvent("mouseup", { ...options, button: 0 })));
      await act(() => row.dispatchEvent(new win.MouseEvent("click", { ...options, button: 0 })));
      expect(reachedDocument).toHaveBeenCalledTimes(1);
    } finally {
      document.removeEventListener("mousedown", reachedDocument);
    }
  };
  await click();
  expect(presses).toEqual(["in", "press"]);
  await act(() => row.dispatchEvent(new win.MouseEvent("contextmenu", { ...options, button: 2 })));
  await settle();
  const menu = document.querySelector('[role="menu"]');
  expect(menu).toBeTruthy();
  await key(menu, "Escape");
  expect(document.querySelector('[role="menu"]')).toBeNull();
  await click();
  expect(presses).toEqual(["in", "press", "in", "press"]);
  expect(diagnostics.filter(message => /Cannot record touch|Touch Bank:/.test(message))).toEqual([]);
});

test.each([
  [420, "168px", "420px"],
  [600, "12px", "576px"],
])("ContextMenu 内容高 %i 时保留横向位置并使用两侧高度", async (height, top, maxHeight) => {
  const viewport = Object.assign(new win.EventTarget(), {
    width: 800, height: 600, offsetTop: 0, offsetLeft: 0, pageTop: 0, pageLeft: 0, scale: 1,
  });
  const oldViewport = Object.getOwnPropertyDescriptor(win, "visualViewport");
  const oldHeight = Object.getOwnPropertyDescriptor(win.HTMLElement.prototype, "offsetHeight");
  Object.defineProperty(win, "visualViewport", { configurable: true, value: viewport });
  Object.defineProperty(win.HTMLElement.prototype, "offsetHeight", {
    configurable: true,
    get() { return this.dataset.slot === "dropdown-popover" ? height : oldHeight?.get?.call(this) ?? 0; },
  });
  try {
    await render(<ContextMenu trigger={<RNW.Pressable role="treeitem" testID="tall-menu" />}
      items={[{ value: "open", label: "打开" }]} />);
    const target = document.querySelector('[data-testid="tall-menu"]');
    await act(() => target.dispatchEvent(new win.MouseEvent("contextmenu", {
      bubbles: true, cancelable: true, button: 2, clientX: 100, clientY: 280,
    })));
    await settle();
    const menu = document.querySelector('[data-slot="dropdown-popover"]');
    expect(menu.style.left).toBe("100px");
    expect(menu.style.top).toBe(top);
    expect(menu.style.maxHeight).toBe(maxHeight);
    expect(menu.querySelector('[role="menu"]').style.overflowY).toBe("auto");
  } finally {
    if (oldViewport) Object.defineProperty(win, "visualViewport", oldViewport);
    else delete win.visualViewport;
    if (oldHeight) Object.defineProperty(win.HTMLElement.prototype, "offsetHeight", oldHeight);
    else delete win.HTMLElement.prototype.offsetHeight;
  }
});

test("ContextMenu 保留含输入框的 RNW 列表行语义，右键仍能打开", async () => {
  await render(<ContextMenu trigger={<RNW.Pressable disabled testID="list-row"><textarea aria-label="描述" /></RNW.Pressable>}
    items={[{ value: "manage", label: "管理" }]} />);
  const row = document.querySelector('[data-testid="list-row"]');
  expect(row.getAttribute("role")).toBeNull();
  expect(warnings()).toEqual([]);
  const input = row.querySelector("textarea");
  await act(() => input.dispatchEvent(new win.MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 })));
  await settle();
  expect(document.querySelector('[role="menu"]')).toBeTruthy();
});

test("Tooltip 普通布局容器不引入交互角色警告或额外 Tab 站点", async () => {
  await render(<Tooltip content="完整路径"><RNW.View testID="path"><RNW.Text>文件名.md</RNW.Text></RNW.View></Tooltip>);
  expect(warnings()).toEqual([]);
  expect(document.querySelector('[data-testid="path"]').getAttribute("role")).toBeNull();
  expect(document.querySelector('[data-testid="path"]').tabIndex).toBe(-1);
});

test("Tooltip presentation 容器保留布局语义", async () => {
  await render(<Tooltip content="完整路径"><RNW.View role="presentation" tabIndex={-1} testID="path"><RNW.Text>文件名.md</RNW.Text></RNW.View></Tooltip>);
  expect(warnings()).toEqual([]);
  expect(document.querySelector('[data-testid="path"]').getAttribute("role")).toBe("presentation");
});

test.each([false, true])("Tooltip 可以锚定编辑器标签的 ContextMenu DOM（系统菜单 %s）", async (native) => {
  const menuRef = React.createRef();
  const triggerRef = React.createRef();
  const onPointerMove = mock(() => {});
  await render(<MenuProvider value={{ native, menuAdapter: { open: () => ({}) } }}>
    <Tooltip content="目录/笔记.md" open>
      <PublicContextMenu ref={menuRef} onPointerMove={onPointerMove} tabIndex={-1}
        trigger={<RNW.Pressable ref={triggerRef} role="tab" testID="editor-tab" />}
        triggerProps={{ asChild: true }} items={[{ value: "close", label: "关闭" }]} />
    </Tooltip>
  </MenuProvider>);
  const tab = document.querySelector('[data-testid="editor-tab"]');
  const tooltip = document.querySelector('[role="tooltip"]');
  const anchor = native ? tab.parentElement : tab;
  expect(menuRef.current === anchor).toBe(true);
  expect(triggerRef.current === tab).toBe(true);
  expect(tooltip.textContent).toBe("目录/笔记.md");
  expect(anchor.getAttribute("aria-describedby")).toBe(tooltip.id);
  await act(() => tab.dispatchEvent(new win.PointerEvent("pointermove", { bubbles: true })));
  expect(onPointerMove).toHaveBeenCalledTimes(1);
  expect(warnings()).toEqual([]);
});

test("Tooltip 禁用按钮不产生 focusable 警告", async () => {
  await render(<Tooltip content="刷新"><Button disabled>刷新</Button></Tooltip>);
  expect(warnings()).toEqual([]);
  expect(document.querySelector("button").disabled).toBe(true);
});

test("Menubar 通过消费者 render 转发 DOM 后空格正常展开且没有事件警告", async () => {
  await render(<Menubar items={[{ value: "file", title: "文件", triggerProps: { herouiWebProps: { render: props => <button {...props} data-app-menu-trigger="file" /> } }, items: [{ value: "new", label: "新建" }] }]} />);
  const trigger = document.querySelector('[data-app-menu-trigger="file"]');
  await act(() => trigger.focus()); await key(trigger, " " );
  expect(document.querySelector('[role="menu"]')).toBeTruthy();
  expect(warnings()).toEqual([]);
});

test("Dropdown 默认按钮空格展开不重复包装 React Aria 键盘事件", async () => {
  await render(<Dropdown items={[{ value: "new", label: "新建" }]} />);
  const trigger = document.querySelector("button"); await act(() => trigger.focus()); await key(trigger, " " );
  expect(document.querySelector('[role="menu"]')).toBeTruthy();
  expect(warnings()).toEqual([]);
});

test("ContextMenu 的 Button 短按空格保留回调且没有事件警告", async () => {
  let pressed = 0;
  await render(<ContextMenu trigger={<Button onPress={() => pressed++}>文件</Button>} items={[{ value: "open", label: "打开" }]} />);
  const trigger = document.querySelector("button"); await act(() => trigger.focus()); await key(trigger, " " );
  expect(pressed).toBe(1);
  expect(warnings()).toEqual([]);
});

test("ContextMenu 不重复包装文件树的 Pressable 触发器", async () => {
  await render(<ContextMenu trigger={<RNW.Pressable role="treeitem" testID="tree-row"><RNW.Text>文件</RNW.Text></RNW.Pressable>}
    items={[{ value: "open", label: "打开" }]} />);
  const trigger = document.querySelector('[data-testid="tree-row"]');
  expect(trigger.getAttribute("role")).toBe("treeitem");
  expect(trigger.parentElement.getAttribute("role")).toBeNull();
  expect(warnings()).toEqual([]);
});
