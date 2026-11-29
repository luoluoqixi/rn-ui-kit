import { Dropdown as Menu } from "@heroui/react/dropdown";
import { cloneElement, useContext, useRef, type ComponentProps, type ReactElement } from "react";
import { RootMenuTriggerStateContext } from "react-aria-components/Menu";
import { Pressable } from "react-aria-components/Pressable";
import { usePress } from "react-aria/usePress";
import { Button } from "../button";
import { MenuSurface } from "../menu/menu_heroui";
import { dropdownEntries, useDropdownModel } from "./dropdown_heroui_shared";
import { DropdownDefaultTrigger, DropdownNativeTrigger } from "./shared";
import type { DropdownProps } from "./types";

type NativeTriggerElement = ReactElement<ComponentProps<typeof DropdownNativeTrigger>>;

function AppMenuNativeTrigger({ trigger, disabled }: { trigger: NativeTriggerElement; disabled: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const state = useContext(RootMenuTriggerStateContext);
  // React Aria 只负责定位和焦点恢复，按压仍由已有的 RNW Pressable 处理。
  const { pressProps } = usePress({ ref, isDisabled: disabled });
  const props = trigger.props.nativeTriggerProps;
  return cloneElement(trigger, {
    ref: ref as unknown as ComponentProps<typeof DropdownNativeTrigger>["ref"],
    nativeTriggerProps: {
      id: pressProps.id,
      "aria-haspopup": "menu",
      "aria-expanded": state?.isOpen ?? false,
      "aria-controls": pressProps["aria-controls"],
      ...props,
      onPress: event => {
        (props?.onPress ?? trigger.props.onPress)?.(event);
        if (!disabled && !event.defaultPrevented) state?.toggle();
      },
      onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
        (props as React.HTMLAttributes<HTMLElement> | undefined)?.onKeyDown?.(event);
        if (disabled || event.defaultPrevented || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
        event.preventDefault();
        event.stopPropagation();
        state?.open(event.key === "ArrowUp" ? "last" : "first");
      },
    } as DropdownProps["nativeTriggerProps"],
  });
}

export function DropdownHeroUI(p: DropdownProps) {
  const m = useDropdownModel(p);
  return <Menu {...p.herouiWebProps} isOpen={m.open} onOpenChange={m.setOpen}>
    {/* 已经是交互控件的 RNW trigger 必须使用 asChild，不能再嵌套 React Aria Pressable。 */}
    {m.trigger.type === DropdownNativeTrigger
      ? <AppMenuNativeTrigger trigger={m.trigger as NativeTriggerElement} disabled={m.disabled} />
      : m.trigger.type === Button || m.trigger.type === DropdownDefaultTrigger ? m.trigger
        : <Pressable isDisabled={m.disabled}>{m.trigger}</Pressable>}
    <MenuSurface items={dropdownEntries(p.items ?? [], p, m.activate)}
      contentProps={p.contentProps} accessibilityLabel={p.accessibilityLabel} />
  </Menu>;
}
