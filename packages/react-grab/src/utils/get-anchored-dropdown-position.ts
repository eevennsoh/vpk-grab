import type { DropdownAnchor, Rect } from "../types.js";
import { clampToViewport } from "./clamp-to-viewport.js";

interface DropdownPosition {
  left: number;
  top: number;
}

interface GetAnchoredDropdownPositionOptions {
  anchor: DropdownAnchor | null;
  measuredWidth: number;
  measuredHeight: number;
  viewportLeft?: number;
  viewportTop?: number;
  viewportWidth: number;
  viewportHeight: number;
  anchorGapPx: number;
  viewportPaddingPx: number;
  offscreenPosition: DropdownPosition;
  avoidBounds?: Rect | null;
}

export const getAnchoredDropdownPosition = ({
  anchor,
  measuredWidth,
  measuredHeight,
  viewportLeft = 0,
  viewportTop = 0,
  viewportWidth,
  viewportHeight,
  anchorGapPx,
  viewportPaddingPx,
  offscreenPosition,
  avoidBounds,
}: GetAnchoredDropdownPositionOptions): DropdownPosition => {
  if (!anchor || measuredWidth === 0 || measuredHeight === 0) {
    return offscreenPosition;
  }

  let rawLeft: number;
  let rawTop: number;

  if (anchor.edge === "left" || anchor.edge === "right") {
    rawLeft =
      anchor.edge === "left" ? anchor.x + anchorGapPx : anchor.x - measuredWidth - anchorGapPx;
    rawTop = anchor.y - measuredHeight / 2;
  } else {
    rawLeft = anchor.x - measuredWidth / 2;
    rawTop =
      anchor.edge === "top" ? anchor.y + anchorGapPx : anchor.y - measuredHeight - anchorGapPx;
  }

  const position = {
    left:
      viewportLeft +
      clampToViewport(rawLeft - viewportLeft, measuredWidth, viewportWidth, viewportPaddingPx),
    top:
      viewportTop +
      clampToViewport(rawTop - viewportTop, measuredHeight, viewportHeight, viewportPaddingPx),
  };

  if (
    !avoidBounds ||
    position.left + measuredWidth + anchorGapPx <= avoidBounds.left ||
    position.left >= avoidBounds.right + anchorGapPx ||
    position.top + measuredHeight + anchorGapPx <= avoidBounds.top ||
    position.top >= avoidBounds.bottom + anchorGapPx
  ) {
    return position;
  }

  const candidates = [
    { left: position.left, top: avoidBounds.top - measuredHeight - anchorGapPx },
    { left: position.left, top: avoidBounds.bottom + anchorGapPx },
    { left: avoidBounds.left - measuredWidth - anchorGapPx, top: position.top },
    { left: avoidBounds.right + anchorGapPx, top: position.top },
  ];
  let bestPosition = position;
  let smallestOverlap = Number.POSITIVE_INFINITY;
  let shortestDistance = Number.POSITIVE_INFINITY;

  for (const candidate of candidates) {
    candidate.left =
      viewportLeft +
      clampToViewport(
        candidate.left - viewportLeft,
        measuredWidth,
        viewportWidth,
        viewportPaddingPx,
      );
    candidate.top =
      viewportTop +
      clampToViewport(
        candidate.top - viewportTop,
        measuredHeight,
        viewportHeight,
        viewportPaddingPx,
      );
    if (
      (anchor.edge === "bottom" && candidate.top > position.top) ||
      (anchor.edge === "top" && candidate.top < position.top) ||
      (anchor.edge === "left" && candidate.left < position.left) ||
      (anchor.edge === "right" && candidate.left > position.left)
    )
      continue;
    const overlapWidth = Math.max(
      0,
      Math.min(candidate.left + measuredWidth, avoidBounds.right + anchorGapPx) -
        Math.max(candidate.left, avoidBounds.left - anchorGapPx),
    );
    const overlapHeight = Math.max(
      0,
      Math.min(candidate.top + measuredHeight, avoidBounds.bottom + anchorGapPx) -
        Math.max(candidate.top, avoidBounds.top - anchorGapPx),
    );
    const overlap = overlapWidth * overlapHeight;
    const distance = Math.hypot(candidate.left - position.left, candidate.top - position.top);
    if (overlap < smallestOverlap || (overlap === smallestOverlap && distance < shortestDistance)) {
      bestPosition = candidate;
      smallestOverlap = overlap;
      shortestDistance = distance;
    }
  }

  return bestPosition;
};
