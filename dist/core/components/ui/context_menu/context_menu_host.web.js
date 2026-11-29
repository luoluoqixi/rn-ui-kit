import { jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useRef } from "react";
import { mergeProps } from "react-aria/mergeProps";
import { mergeRefs } from "react-aria/mergeRefs";
import { View } from "react-native";
import { resolveRenderProp } from "../utils/render";
import { elementMenuRect, useHostMenu } from "../menu/use_host_menu.web";
export function ContextMenuHost(p) {
    // 仅将 View 属性交给包装层，不把菜单配置泄漏到 DOM。
    const { items, itemProps, trigger, triggerProps, children, onOpenChange, onOpenWillChange, open, defaultOpen, disabled, native, nativeHaptics, nativeHapticsDelay, itemNativeHaptics, itemNativeHapticsDelay, contentProps, anchor, herouiNativeProps, herouiWebProps, menuAdapter, menuAdapterOptions, __menuRef, __unsafeIosProps, ref: forwardedRef, nativeShouldWaitForMenuToHideBeforeFiringOnPressMenuItem, ...viewProps } = p;
    const ref = useRef(null);
    const mergedRef = useMemo(() => mergeRefs(ref, forwardedRef), [forwardedRef]);
    const unavailable = !!(disabled || triggerProps?.disabled);
    const element = () => ref.current;
    const model = useHostMenu(p, "context-menu", unavailable, () => elementMenuRect(element()), () => element()?.ownerDocument ?? document);
    useEffect(() => {
        if (!__menuRef)
            return;
        __menuRef.current = { presentMenu: () => model.present() };
        return () => { __menuRef.current = null; };
    }, [__menuRef, model.present]);
    const { asChild, disabled: triggerDisabled, style, onContextMenu, onKeyDown, ...restTriggerProps } = triggerProps ?? {};
    return _jsxs(View, { ...mergeProps(viewProps, restTriggerProps, {
            onContextMenu: (event) => {
                onContextMenu?.(event);
                if (event.defaultPrevented || unavailable)
                    return;
                event.preventDefault();
                event.stopPropagation();
                model.present({ rect: elementMenuRect(event.currentTarget), point: { x: event.clientX, y: event.clientY } }, "pointer");
            },
            onKeyDown: (event) => {
                onKeyDown?.(event);
                if (event.defaultPrevented || unavailable ||
                    (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")))
                    return;
                event.preventDefault();
                event.stopPropagation();
                model.present({ rect: elementMenuRect(event.target) }, "keyboard");
            },
        }), ref: mergedRef, style: [viewProps.style, typeof style === "function" ? style({ pressed: false, hovered: false }) : style], children: [resolveRenderProp(trigger, { native: true, open: model.open }), children] });
}
