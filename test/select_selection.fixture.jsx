import { afterEach, expect, mock, test } from "bun:test";
import { Window } from "happy-dom";
const win = new Window({ url: "http://localhost/" });
for (const key of ["window", "document", "navigator", "HTMLElement", "HTMLButtonElement", "HTMLInputElement", "HTMLSelectElement", "HTMLTextAreaElement", "HTMLFormElement", "HTMLLabelElement", "SVGElement", "Element", "Node", "NodeFilter", "Document", "DocumentFragment", "Event", "CustomEvent", "FocusEvent", "InputEvent", "MouseEvent", "KeyboardEvent", "PointerEvent", "ShadowRoot", "MutationObserver", "ResizeObserver", "DOMRect", "Range", "CSS"])
  globalThis[key] = key === "window" ? win : win[key];
globalThis.getComputedStyle = win.getComputedStyle.bind(win);
globalThis.IS_REACT_ACT_ENVIRONMENT = true; globalThis.__DEV__ = false;
globalThis.requestAnimationFrame = callback => setTimeout(callback, 0); globalThis.cancelAnimationFrame = clearTimeout;
const React = await import("react"); const { act } = React;
const { createRoot } = await import("react-dom/client");
const RNW = await import("react-native-web");
const svg = {};
for (const name of ["Svg", "Path", "Circle", "G", "Defs", "LinearGradient", "Stop", "Rect", "Line", "Polyline", "Polygon", "Ellipse", "ClipPath", "Mask", "Text", "TSpan", "Use", "Symbol", "Pattern", "Image", "RadialGradient"])
  svg[name] = React.forwardRef(({ children, ...props }, ref) => React.createElement(name === "Svg" ? "svg" : name.toLowerCase(), { ...props, ref }, children));
mock.module("react-native-svg", () => ({ default: svg.Svg, ...svg }));
function interop(Component) { return React.forwardRef(({ className, style, ...props }, ref) => <Component {...props} ref={ref} style={[className ? { $$css: true, tailwind: className } : {}, style]} />); }
mock.module("react-native", () => ({ ...RNW, View: interop(RNW.View), Text: interop(RNW.Text), Pressable: interop(RNW.Pressable) }));
mock.module("uniwind", () => ({ withUniwind: value => value, useCSSVariable: () => "#123456" }));
mock.module("@react-navigation/native", () => ({ NavigationContext: React.createContext(undefined) }));
mock.module("../src/core/components/ui/utils/haptics", () => ({ triggerNativeHaptics() {}, useResolvedNativeHaptics: value => value }));
mock.module("../src/core/components/ui/utils", () => ({ triggerNativeHaptics() {} }));
mock.module("../src/core/components/ui/utils/theme", () => ({ useUiTheme: () => ({ surface: "white", foreground: "black", muted: "gray", accent: "blue" }), useAppBackgroundColors: () => ({ screen: "gray", card: "white" }) }));
mock.module("../src/core/components/ui/utils/platform", () => ({ isIos15: () => false }));
mock.module("../src/core/components/ui/select/select_sheet", () => ({ SelectSheet: () => null }));
mock.module("../src/core/components/ui/select/select_dropdown", () => ({ SelectDropdown: () => null }));
mock.module("../src/core/components/ui/switch", () => ({ Switch: () => null }));
mock.module("../src/core/components/ui/scroll_view", () => ({ ScrollView: RNW.ScrollView }));
mock.module("../src/core/components/ui/context_menu", () => ({ ContextMenu: ({ trigger }) => trigger }));
mock.module("../src/core/components/ui/dropdown", () => ({ Dropdown: () => null }));
mock.module("../src/core/components/ui/button/button_loading_icon", () => ({ ButtonLoadingIcon: ({ children }) => children }));
mock.module("../src/core/components/ui/native_list/input_control", () => ({ Input: RNW.TextInput }));
mock.module("../src/core/components/ui/native_list/textarea_control", () => ({ Textarea: RNW.TextInput }));
const { MenuProvider } = await import("../src/core/components/ui/context_menu/menu_provider");
const nativeSelect = await import("../src/core/components/ui/select/select_native.web");
mock.module("../src/core/components/ui/select/select_native", () => nativeSelect);
const { Select } = await import("../src/core/components/ui/select");
const { NativeListSelectItem } = await import("../src/core/components/ui/native_list/native_list_basic/native_list_select_item");
let root;
const items = [{ value: "light", label: "浅色" }, { value: "dark", label: "深色" }, { value: "disabled", label: "不可用", disabled: true }];
afterEach(async () => { await act(async () => root?.unmount()); root = undefined; document.body.replaceChildren(); });
async function settle() { await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); }); }
async function render(content, config = {}) { root ??= createRoot(document.body.appendChild(document.createElement("div"))); await act(async () => root.render(<MenuProvider value={config}>{content}</MenuProvider>)); await settle(); }
async function click(node) { expect(node).toBeTruthy(); await act(async () => node.click()); await settle(); }
const button = () => document.querySelector("button[aria-haspopup]");
const option = label => [...document.querySelectorAll("[role=option]")].find(node => node.textContent.includes(label));
const indicator = label => option(label)?.querySelector('[data-slot="list-box-item-indicator"]');

// 捕获 Select 只更新 trigger 文案、未将选中状态交给真实 HeroUI collection 的破坏。
test("应用 Select 初始值与切换值始终显示唯一选中对勾", async () => {
  await render(<Select native={false} defaultValue="light" items={items} />);
  await click(button());
  expect(option("浅色").getAttribute("aria-selected")).toBe("true");
  expect(indicator("浅色").getAttribute("data-visible")).toBe("true");
  expect(indicator("浅色").querySelector("svg").getAttribute("stroke-dashoffset")).toBe("44");
  expect(indicator("深色").hasAttribute("data-visible")).toBe(false);
  await click(option("深色"));
  expect(button().textContent).toContain("深色");
  await click(button());
  expect(indicator("浅色").hasAttribute("data-visible")).toBe(false);
  expect(indicator("深色").getAttribute("data-visible")).toBe("true");
  expect(document.querySelectorAll('[data-slot="list-box-item-indicator"][data-visible=true]')).toHaveLength(1);
});

// 宿主 adapter 属于外部边界；故意让其抛错，实际断言仍是 Select 可打开、选中和显示对勾。
test("菜单宿主配置不接管 Select 的应用选择器", async () => {
  await render(<Select nativeTrigger defaultValue="light" items={items} />, {
    native: true, menuAdapter: { open() { throw new Error("Select 不允许调用宿主 adapter"); } },
  });
  await click(button());
  expect(document.querySelector("[role=listbox]")).toBeTruthy();
  expect(indicator("浅色").getAttribute("data-visible")).toBe("true");
  await click(option("深色"));
  expect(button().textContent).toContain("深色");
});

test("显式 Web native Select 保留浏览器控件", async () => {
  await render(<Select native nativeTrigger defaultValue="light" items={items} />, {
    menuAdapter: { open() { throw new Error("Select 不允许调用宿主 adapter"); } },
  });
  const select = document.querySelector("select");
  expect(select).toBeTruthy();
  expect(select.value).toBe("light");
  await act(async () => { select.value = "dark"; select.dispatchEvent(new win.Event("change", { bubbles: true })); });
  expect(select.value).toBe("dark");
});

test("没有菜单配置时 Select 保留 HeroUI 选项默认尺寸", async () => {
  await render(<Select native={false} items={items} />);
  await click(button());
  expect(option("浅色").style.minHeight).toBe("");
});

// 外观设置使用 options + 受控 system 值，不能只验证独立 Select 的 defaultValue。
test("NativeList 主题模式的受控 system 值显示对勾并随选择更新", async () => {
  function Example() {
    const [value, setValue] = React.useState("system");
    return <NativeListSelectItem title="主题模式" selectProps={{
      native: false, contentSize: "sm", nativeTriggerProps: { size: "sm" }, value, onValueChange: setValue,
      options: [{ value: "light", label: "浅色" }, { value: "dark", label: "深色" }, { value: "system", label: "跟随系统" }],
    }} />;
  }
  await render(<Example />, { native: false, webSize: "sm" });
  await click(button());
  expect(option("跟随系统").getAttribute("aria-selected")).toBe("true");
  expect(indicator("跟随系统").getAttribute("data-visible")).toBe("true");
  expect(indicator("浅色").hasAttribute("data-visible")).toBe(false);
  await click(option("深色"));
  expect(button().textContent).toContain("深色");
  await click(button());
  expect(indicator("深色").getAttribute("data-visible")).toBe("true");
  expect(indicator("跟随系统").hasAttribute("data-visible")).toBe(false);
});
