import type { Component } from "solid-js";
import { DISCLOSURE_CHEVRON_SIZE_PX } from "../../constants.js";
import { cn } from "../../utils/cn.js";
import { KEYBOARD_ARROW_DOWN_ICON_PATHS } from "../../material-icon-paths.js";
import { MaterialIcon } from "./material-icon.js";

interface IconChevronProps {
  size?: number;
  class?: string;
}

// Points down; rotate it for the other directions.
export const IconChevron: Component<IconChevronProps> = (props) => (
  <MaterialIcon paths={KEYBOARD_ARROW_DOWN_ICON_PATHS} size={props.size} class={props.class} />
);

export const DisclosureChevron: Component<Pick<IconChevronProps, "class">> = (props) => (
  <IconChevron
    size={DISCLOSURE_CHEVRON_SIZE_PX}
    class={cn(
      "shrink-0 text-[var(--rg-text-secondary)] group-hover:text-[var(--rg-text-primary)] transition-[transform,color] duration-150 ease-drawer motion-reduce:transition-none",
      props.class,
    )}
  />
);
