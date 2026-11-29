import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Dropdown as Menu } from "@heroui/react/dropdown";
import { cloneElement, useContext, useRef } from "react";
import { RootMenuTriggerStateContext } from "react-aria-components/Menu";
import { Pressable } from "react-aria-components/Pressable";
import { usePress } from "react-aria/usePress";
import { Button } from "../button";
import { MenuSurface } from "../menu/menu_heroui";
import { dropdownEntries, useDropdownModel } from "./dropdown_heroui_shared";
import { DropdownDefaultTrigger, DropdownNativeTrigger } from "./shared";
function AppMenuNativeTrigger({ trigger, disabled }) {
    const ref = useRef(null);
    const state = useContext(RootMenuTriggerStateContext);
    // React Aria 只负责定位和焦点恢复，按压仍由已有的 RNW Pressable 处理。
    const { pressProps } = usePress({ ref, isDisabled: disabled });
    const props = trigger.props.nativeTriggerProps;
    return cloneElement(trigger, {
        ref: ref,
        nativeTriggerProps: {
            id: pressProps.id,
            "aria-haspopup": "menu",
            "aria-expanded": state?.isOpen ?? false,
            "aria-controls": pressProps["aria-controls"],
            ...props,
            onPress: event => {
                (props?.onPress ?? trigger.props.onPress)?.(event);
                if (!disabled && !event.defaultPrevented)
                    state?.toggle();
            },
            onKeyDown: (event) => {
                props?.onKeyDown?.(event);
                if (disabled || event.defaultPrevented || (event.key !== "ArrowDown" && event.key !== "ArrowUp"))
                    return;
                event.preventDefault();
                event.stopPropagation();
                state?.open(event.key === "ArrowUp" ? "last" : "first");
            },
        },
    });
}
export function DropdownHeroUI(p) {
    const m = useDropdownModel(p);
    return _jsxs(Menu, { ...p.herouiWebProps, isOpen: m.open, onOpenChange: m.setOpen, children: [m.trigger.type === DropdownNativeTrigger
                ? _jsx(AppMenuNativeTrigger, { trigger: m.trigger, disabled: m.disabled })
                : m.trigger.type === Button || m.trigger.type === DropdownDefaultTrigger ? m.trigger
                    : _jsx(Pressable, { isDisabled: m.disabled, children: m.trigger }), _jsx(MenuSurface, { items: dropdownEntries(p.items ?? [], p, m.activate), contentProps: p.contentProps, accessibilityLabel: p.accessibilityLabel })] });
}
