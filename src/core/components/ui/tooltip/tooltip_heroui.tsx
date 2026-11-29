import { Tooltip as HeroTooltip } from "@heroui/react/tooltip";
import { useFocusable } from "react-aria/useFocusable";
import { mergeProps } from "react-aria/mergeProps";
import { mergeRefs } from "react-aria/mergeRefs";
import { cloneElement, isValidElement, useRef, type HTMLAttributes, type ReactElement, type Ref } from "react";
import { Button } from "../button";
import { useDefaultTextStyle } from "../provider/font_provider";
import { textWebStyle } from "../text/text_style_web";
import { useOverlayState } from "../utils/overlay/overlay_state";
import { useOverlayPortalContainer } from "../utils/overlay/overlay_portal_scope";
import { HeroUIOverlayLayer } from "../utils/overlay/heroui_layer.web";
import { resolveRenderProp } from "../utils/render";
import { cn } from "../utils/cn";
import type { TooltipProps } from "./types";

type TooltipChild = ReactElement<HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> }>;

/** Tooltip 只提供 hover/focus 描述，不能接管文件行的 press 或凭空增加 Tab 站点。 */
function TooltipFocusable({ child, isDisabled }: { child: TooltipChild; isDisabled?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const { focusableProps } = useFocusable({ isDisabled }, ref);
  const { tabIndex: _, ...interactions } = focusableProps;
  return cloneElement(child, { ...mergeProps(interactions, child.props), ref: mergeRefs(child.props.ref, ref) });
}

export function TooltipHeroUI(p: TooltipProps) {
  const font = textWebStyle(useDefaultTextStyle());
  const contentStyle = p.contentProps?.herouiWebProps?.style;
  const s = useOverlayState(p, p.isDisabled);
  const container = useOverlayPortalContainer();
  const child = isValidElement(p.children) ? p.children : <Button>{p.children}</Button>;
  return <HeroTooltip {...p.herouiWebProps} isOpen={s.open} onOpenChange={s.setOpen}
    delay={p.delay ?? 400} closeDelay={p.closeDelay ?? 0} isDisabled={p.isDisabled}>
    {/* Button 已消费 React Aria 的 FocusableContext，不能再注入同一组键盘事件。 */}
    {child.type === Button ? child : <TooltipFocusable child={child as TooltipChild} isDisabled={p.isDisabled} />}
    <HeroUIOverlayLayer><HeroTooltip.Content {...p.contentProps?.herouiWebProps} UNSTABLE_portalContainer={container ?? undefined}
      className={cn("w-max max-w-[min(20rem,calc(100svw-2rem))]", p.contentProps?.className)} placement={p.contentProps?.herouiWebProps?.placement ?? p.contentProps?.side ?? "top"}
      style={state => ({ ...font, ...(typeof contentStyle === "function" ? contentStyle(state) : contentStyle) })}
      offset={p.contentProps?.herouiWebProps?.offset ?? p.contentProps?.sideOffset ?? 8} showArrow={p.showArrow}>
      {p.showArrow && <HeroTooltip.Arrow />}
      {resolveRenderProp(p.content, { open: s.open })}
    </HeroTooltip.Content></HeroUIOverlayLayer>
  </HeroTooltip>;
}
