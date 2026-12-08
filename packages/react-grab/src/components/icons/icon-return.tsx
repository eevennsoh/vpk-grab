import type { Component } from "solid-js";
import { KEYBOARD_RETURN_ICON_PATHS } from "../../material-icon-paths.js";
import { MaterialIcon } from "./material-icon.js";

interface IconReturnProps {
  size?: number;
  class?: string;
}

export const IconReturn: Component<IconReturnProps> = (props) => (
  <MaterialIcon paths={KEYBOARD_RETURN_ICON_PATHS} size={props.size ?? 10} class={props.class} />
);
