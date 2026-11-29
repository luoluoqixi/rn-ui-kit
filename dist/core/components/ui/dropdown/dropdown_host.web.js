import { jsx as _jsx } from "react/jsx-runtime";
import { cloneElement, isValidElement, useEffect, useRef } from "react";
import { dropdownTrigger } from "./dropdown_heroui_shared";
import { elementMenuRect, useHostMenu } from "../menu/use_host_menu.web";
export function DropdownHost(p) {
    const ref = useRef(null);
    const disabled = !!(p.disabled || p.triggerProps?.disabled || p.triggerProps?.isDisabled);
    const measure = () => elementMenuRect(ref.current?.firstElementChild);
    const model = useHostMenu(p, "dropdown", disabled, measure, () => ref.current?.ownerDocument ?? document);
    const latest = useRef({ model, disabled });
    latest.current = { model, disabled };
    useEffect(() => {
        if (!p.__menuRef)
            return;
        p.__menuRef.current = { presentMenu: () => model.present() };
        return () => { if (p.__menuRef)
            p.__menuRef.current = null; };
    }, [p.__menuRef, model.present]);
    const triggerProps = {
        ...(p.triggerProps ?? {}),
        accessibilityRole: p.triggerProps?.accessibilityRole ?? "button",
        tabIndex: p.triggerProps?.tabIndex ?? 0,
        onPress: (event) => {
            p.triggerProps?.onPress?.(event);
            // RNW 的鼠标 onPress 本身来自 click，交给 click 捕获处理；
            // 非原生按钮的键盘 onPress 不一定还会生成 click。
            if (event?.nativeEvent?.type !== "click" && !event?.defaultPrevented && !disabled)
                model.present({ rect: measure() }, "keyboard");
        },
    };
    const trigger = dropdownTrigger({ ...p, triggerProps }, { native: true, open: model.open }, disabled);
    const triggerElement = isValidElement(trigger)
        ? cloneElement(trigger, {
            role: "button",
            tabIndex: trigger.props.tabIndex ?? 0,
            "aria-haspopup": "menu",
            "aria-expanded": model.open,
        })
        : trigger;
    return _jsx("div", { ref: ref, style: { display: "contents" }, onClickCapture: event => {
            if (disabled || event.defaultPrevented)
                return;
            const nativeEvent = event.nativeEvent;
            const source = event.detail === 0 ? "keyboard" : "pointer";
            // RNW 的 Button/Pressable 会停止 click 冒泡。捕获后在同一轮事件末尾读取
            // 原生 defaultPrevented，既接住这些入口，也让调用方的 onPress 优先取消。
            queueMicrotask(() => {
                if (!nativeEvent.defaultPrevented && !latest.current.disabled && ref.current?.isConnected)
                    latest.current.model.present({ rect: measure() }, source);
            });
        }, onClick: event => event.stopPropagation(), onKeyDown: event => {
            if (disabled || event.defaultPrevented || (event.key !== "ArrowDown" && event.key !== "ArrowUp"))
                return;
            event.preventDefault();
            event.stopPropagation();
            model.present({ rect: measure() }, "keyboard");
        }, children: triggerElement });
}
