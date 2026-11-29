import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Fragment, useContext, useMemo, useRef } from "react";
import { Dropdown as Menu } from "@heroui/react/dropdown";
import { RootMenuTriggerStateContext } from "react-aria-components/Menu";
import { mergeRefs } from "react-aria/mergeRefs";
import { Label } from "@heroui/react/label";
import { Description } from "@heroui/react/description";
import { Separator } from "../separator";
import { useDefaultTextStyle } from "../provider/font_provider";
import { textWebStyle } from "../text/text_style_web";
import { useOverlayPortalContainer } from "../utils/overlay/overlay_portal_scope";
import { HeroUIOverlayLayer } from "../utils/overlay/heroui_layer.web";
import { cn } from "../utils/cn";
import { useMenuConfig } from "../context_menu/menu_provider";
import { fitContextMenuAnchorY } from "../context_menu/context_menu_position";
// Scoped Dialog / Sheet hosts may have zero size. Size against the viewport.
const menuViewportStyle = {
    minWidth: "min(calc(var(--spacing) * 55), calc(100svw - 2rem))",
    maxWidth: "calc(100svw - 2rem)",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
};
// HeroUI 没有 density API，约束真实行与文字，避免依赖上游 class 的层叠顺序。
const compactRowStyle = { minHeight: 30, paddingBlock: 4, gap: 8, borderRadius: 8 };
const compactLabelStyle = { fontSize: 13, lineHeight: "18px" };
const compactDetailStyle = { fontSize: 12, lineHeight: "16px" };
function MenuItems({ items, menubarOwner, compact }) {
    const font = textWebStyle(useDefaultTextStyle());
    return _jsx(_Fragment, { children: items.map(item => {
            if (item.separator)
                return _jsx(Separator, { variant: item.separatorVariant, thickness: item.separatorVariant === "thick" ? 6 : undefined, className: item.separatorVariant === "thick" ? "-mx-1 my-1 opacity-25" : "mx-2 my-1 opacity-75" }, item.value);
            const choice = item.checkbox || item.selected !== undefined;
            const rightIndicator = choice && item.selectionIndicatorPosition === "right";
            const webProps = {
                ...item.herouiWebProps,
                style: compact ? state => ({ ...compactRowStyle,
                    paddingInlineStart: choice && !rightIndicator ? 26 : 8,
                    paddingInlineEnd: item.subMenu ? 26 : 8,
                    ...(typeof item.herouiWebProps?.style === "function" ? item.herouiWebProps.style(state) : item.herouiWebProps?.style),
                }) : item.herouiWebProps?.style,
                // HeroUI 为所有选择标记预留左侧空间，右侧标记需恢复普通行的缩进。
                className: rightIndicator ? cn("ps-2.5", item.herouiWebProps?.className) : item.herouiWebProps?.className,
            };
            const indicator = _jsx(Menu.ItemIndicator, { type: item.selectionIndicatorVariant, className: rightIndicator ? "static translate-y-0" : undefined, children: item.indicator == null ? undefined : _jsx("span", { style: { visibility: item.selected ? "visible" : "hidden" }, children: item.indicator }) });
            const content = _jsxs(_Fragment, { children: [choice && item.selectionIndicatorPosition !== "right" && indicator, (item.icon != null || item.reserveIconSpace) && _jsx("span", { className: "flex size-5 shrink-0 items-center justify-center", style: compact ? { width: 16, height: 16, ...(item.subtitle == null ? { translate: "0 -1px" } : {}) } : undefined, children: item.icon }), _jsxs("span", { className: "flex min-w-0 flex-1 flex-col", children: [_jsx(Label, { style: compact ? compactLabelStyle : undefined, children: item.label }), item.subtitle && _jsx(Description, { style: compact ? compactDetailStyle : undefined, children: item.subtitle })] }), item.shortcut != null && _jsx("span", { className: "shrink-0 text-sm text-muted", style: compact ? compactDetailStyle : undefined, children: item.shortcut }), choice && item.selectionIndicatorPosition === "right" && indicator, item.subMenu && _jsx(Menu.SubmenuIndicator, {})] });
            if (item.subMenu)
                return _jsxs(Menu.SubmenuTrigger, { children: [_jsx(Menu.Item, { ...webProps, id: item.value, textValue: item.textValue, isDisabled: item.disabled, children: content }), _jsx(Menu.Popover, { style: { ...menuViewportStyle, ...(compact ? { minWidth: "min(200px, calc(100svw - 2rem))" } : {}) }, "data-ui-menubar-owner": menubarOwner, children: _jsx(HeroUIOverlayLayer, { children: _jsx(Menu.Menu, { "aria-label": item.textValue, style: { ...font, minHeight: 0, overflowY: "auto" }, "data-ui-submenu": "", children: _jsx(MenuItems, { items: item.subMenu, menubarOwner: menubarOwner, compact: compact }) }) }) })] }, item.value);
            const row = _jsx(Menu.Item, { ...webProps, id: item.value, textValue: item.textValue, isDisabled: item.disabled, variant: item.destructive ? "danger" : "default", shouldCloseOnSelect: item.shouldCloseOnSelect ?? item.herouiWebProps?.shouldCloseOnSelect ?? !item.checkbox, onAction: item.onAction, children: content });
            return choice ? _jsx(Menu.Section, { "aria-label": item.textValue, selectionMode: item.selectionIndicatorVariant === "dot" ? "single" : "multiple", selectedKeys: item.selected ? [item.value] : [], onSelectionChange: () => { }, children: row }, item.value)
                : _jsx(Fragment, { children: row }, item.value);
        }) });
}
export function MenuSurface({ items, contentProps: c, accessibilityLabel, fitContextMenuToViewport, isNonModal, menubarOwner, onKeyDownCapture }) {
    const font = textWebStyle(useDefaultTextStyle());
    const container = useOverlayPortalContainer();
    const config = useMenuConfig();
    const compact = (c?.webSize ?? config.webSize) === "sm";
    const { maxHeight, ...webProps } = c?.herouiWebProps ?? {};
    // RAC builds its collection after the first position pass. A maxHeight on
    // Popover prevents that pass from resetting the initial (empty) height, so
    // a bottom menu stays squeezed instead of flipping. Bound the menu instead.
    const contentMaxHeight = c?.maxHeight ?? maxHeight ?? config.webContentMaxHeight ?? (fitContextMenuToViewport ? "100dvh" : 320);
    const side = c?.side ?? "bottom";
    const horizontal = side === "left" || side === "right";
    const align = c?.align ?? (horizontal ? "center" : "start");
    const edge = align === "center" ? "" : horizontal ? (align === "start" ? "top" : "bottom") : align;
    const placement = side + (edge ? " " + edge : "");
    const offset = c?.sideOffset ?? webProps.offset ?? 8;
    const point = useContext(RootMenuTriggerStateContext)?.point;
    const popover = useRef(null);
    const callerRef = webProps.ref;
    const mergedRef = useMemo(() => mergeRefs(popover, callerRef), [callerRef]);
    const fitAnchor = fitContextMenuToViewport && side === "bottom" && !webProps.placement &&
        !webProps.boundaryElement && !webProps.getTargetRect && webProps.shouldFlip !== false;
    const getTargetRect = (target) => {
        if (!point || !popover.current)
            return;
        const win = target.ownerDocument.defaultView;
        if (!win)
            return;
        const viewport = win.visualViewport;
        const top = viewport?.offsetTop ?? 0;
        // React Aria 在这一回调前恢复可测高度，offsetHeight 不受入场动画的缩放影响。
        const y = fitContextMenuAnchorY(point.y, popover.current.offsetHeight, top, top + (viewport?.height ?? win.innerHeight), webProps.containerPadding ?? 12, offset);
        return new DOMRect(point.x, y, 0, 0);
    };
    // 由 Menu 单独滚动；flex 收缩继续遵守 RAC 动态计算的 Popover 可用高度。
    const menu = _jsx(Menu.Menu, { "aria-label": accessibilityLabel ?? "菜单", style: { ...font, minHeight: 0, maxHeight: contentMaxHeight, overflowY: "auto" }, children: _jsx(MenuItems, { items: items, menubarOwner: menubarOwner, compact: compact }) });
    return _jsx(Menu.Popover, { ...webProps, UNSTABLE_portalContainer: container ?? undefined, ref: fitAnchor ? mergedRef : callerRef, getTargetRect: fitAnchor ? getTargetRect : webProps.getTargetRect, "data-ui-menubar-owner": menubarOwner, isNonModal: isNonModal ?? c?.herouiWebProps?.isNonModal, shouldFlip: c?.herouiWebProps?.shouldFlip ?? true, className: c?.className, placement: c?.herouiWebProps?.placement ?? placement, offset: offset, style: { ...menuViewportStyle, ...(compact ? { minWidth: "min(200px, calc(100svw - 2rem))" } : {}), ...c?.herouiWebProps?.style }, children: _jsx(HeroUIOverlayLayer, { children: onKeyDownCapture ? _jsx("div", { onKeyDownCapture: onKeyDownCapture, style: { display: "flex", flexDirection: "column", minHeight: 0 }, children: menu }) : menu }) });
}
