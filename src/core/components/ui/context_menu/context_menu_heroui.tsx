import { cloneElement, useContext, useRef, type HTMLAttributes, type JSX, type ReactElement, type Ref } from "react";
import { Dropdown as Menu } from "@heroui/react/dropdown";
import { RootMenuTriggerStateContext } from "react-aria-components/Menu";
import { useContextMenu } from "react-aria/useContextMenu";
import { usePress } from "react-aria/usePress";
import { filterDOMProps } from "react-aria/filterDOMProps";
import { mergeProps } from "react-aria/mergeProps";
import { mergeRefs } from "react-aria/mergeRefs";
import { Pressable } from "react-aria-components/Pressable";
import { ClearPressResponder } from "react-aria/private/interactions/PressResponder";
import { Image, Pressable as NativePressable, ScrollView, StyleSheet, Text, View, type PressableProps, type PressableStateCallbackType } from "react-native";
import { Button } from "../button";
import { MenuSurface } from "../menu/menu_heroui";
import { useContextMenuModel } from "./context_menu_heroui_shared";
import type { ContextMenuProps } from "./types";

const triggerFocusProps = new Set(["onFocus", "onBlur", "onKeyDown", "onKeyUp", "tabIndex"]);

/** RNW 交互子项自己管理左键，菜单仅绑定右键/长按，不能拦截 mousedown。 */
function ContextMenuChild({ child, disabled }: { child: ReactElement; disabled: boolean }) {
  const element = child as ReactElement<HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> }>;
  const ref = useRef<HTMLElement>(null);
  const state = useContext(RootMenuTriggerStateContext);
  // 注册真实触发器及焦点恢复 ref；左键事件仍由子项的 RNW Pressable 处理。
  const { pressProps } = usePress({ ref, isDisabled: disabled });
  const { contextMenuProps } = useContextMenu({
    onContextMenu: disabled ? undefined : event => {
      const rect = event.target.getBoundingClientRect();
      state?.setPoint({ x: rect.x + event.x, y: rect.y + event.y });
      state?.open();
    },
  });
  return cloneElement(element, {
    ...mergeProps({ id: pressProps.id }, contextMenuProps, element.props),
    ref: mergeRefs(element.props.ref, ref),
  });
}

export function ContextMenuHeroUI(p: ContextMenuProps) {
  const m = useContextMenuModel(p);
  const { asChild, ...triggerProps } = p.triggerProps ?? {};
  const element = m.trigger as ReactElement<{ style?: PressableProps["style"]; ref?: Ref<HTMLElement> }>;
  // 菜单的触发区域尺寸叠加在原布局上，不能覆盖文件行的 flex、缩进和按压反馈。
  const childStyle = element.props.style;
  const addedStyle = triggerProps.style;
  const style = addedStyle === undefined ? childStyle
    : typeof element.type === "string" ? StyleSheet.flatten([
      typeof childStyle === "function" ? undefined : childStyle,
      typeof addedStyle === "function" ? undefined : addedStyle,
    ]) : typeof childStyle === "function" || typeof addedStyle === "function"
      ? (state: PressableStateCallbackType) => [
        typeof childStyle === "function" ? childStyle(state) : childStyle,
        typeof addedStyle === "function" ? addedStyle(state) : addedStyle,
      ] : [childStyle, addedStyle];
  const props = { ...triggerProps, style };
  const anchorProps = filterDOMProps(p as Parameters<typeof filterDOMProps>[0], {
    labelable: true, events: true, propNames: triggerFocusProps,
  });
  const anchorRef = p.ref as Ref<HTMLElement> | undefined;
  const interactive = asChild ?? ![View, Text, Image, ScrollView].some(type => element.type === type);
  const useExistingPress = asChild ?? element.type === NativePressable;
  const trigger = interactive ? cloneElement(element, {
    ...mergeProps(anchorProps, { ...element.props, ...props }),
    ref: anchorRef ? mergeRefs(element.props.ref, anchorRef) : element.props.ref,
  }) as JSX.Element : (
    <div {...anchorProps} ref={anchorRef as Ref<HTMLDivElement>} role="button" aria-disabled={m.disabled || undefined}>
      {cloneElement(element, props)}
    </div>
  );
  // 隔离嵌套菜单的触发器；自定义 RNW 子项只接入上下文菜单事件。
  const triggerNode = element.type === Button ? trigger
    : useExistingPress ? <ContextMenuChild child={trigger} disabled={m.disabled} />
    : <Pressable isDisabled={m.disabled}>{trigger}</Pressable>;
  return <ClearPressResponder><Menu {...p.herouiWebProps} trigger="contextMenu" isOpen={m.open} onOpenChange={m.setOpen}>
    {triggerNode}
    <MenuSurface items={m.items} contentProps={p.contentProps} accessibilityLabel={p.accessibilityLabel} fitContextMenuToViewport />
  </Menu></ClearPressResponder>;
}
