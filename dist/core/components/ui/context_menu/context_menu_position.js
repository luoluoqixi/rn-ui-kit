export function fitContextMenuAnchorY(y, height, viewportTop, viewportBottom, padding, offset) {
    const below = viewportBottom - padding - y - offset;
    const above = y - offset - viewportTop - padding;
    if (height <= Math.max(below, above))
        return y;
    // 单侧都放不下时，让菜单跨过点击点，同时保留原来的横向锚点。
    return Math.max(viewportTop + padding - offset, viewportBottom - padding - height - offset);
}
