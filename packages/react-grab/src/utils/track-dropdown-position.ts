import type { DropdownAnchor } from "../types.js";
import { nativeCancelAnimationFrame, nativeRequestAnimationFrame } from "./native-raf.js";

export const trackDropdownPosition = (
  getAnchor: () => DropdownAnchor | null,
  setPosition: (anchor: DropdownAnchor) => void,
): (() => void) => {
  let frameId: number | null = null;
  const updatePosition = () => {
    const anchor = getAnchor();
    if (anchor) setPosition(anchor);
    frameId = nativeRequestAnimationFrame(updatePosition);
  };
  updatePosition();
  return () => {
    if (frameId !== null) {
      nativeCancelAnimationFrame(frameId);
      frameId = null;
    }
  };
};
