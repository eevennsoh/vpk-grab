import type { Component } from "solid-js";
import { CLOSE_SMALL_ICON_PATHS } from "../../material-icon-paths.js";
import { MaterialIcon } from "./material-icon.js";

interface IconCloseProps {
  size?: number;
  class?: string;
}

export const IconClose: Component<IconCloseProps> = (props) => (
  <MaterialIcon paths={CLOSE_SMALL_ICON_PATHS} size={props.size ?? 12} class={props.class} />
);
