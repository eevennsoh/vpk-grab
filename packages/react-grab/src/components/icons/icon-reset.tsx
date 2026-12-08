import type { Component } from "solid-js";
import { RESTART_ALT_ICON_PATHS } from "../../material-icon-paths.js";
import { MaterialIcon } from "./material-icon.js";

interface IconResetProps {
  size?: number;
  class?: string;
}

export const IconReset: Component<IconResetProps> = (props) => (
  <MaterialIcon paths={RESTART_ALT_ICON_PATHS} size={props.size ?? 12} class={props.class} />
);
