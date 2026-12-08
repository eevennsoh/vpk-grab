import type { Component } from "solid-js";
import { REFRESH_ICON_PATHS } from "../../material-icon-paths.js";
import { MaterialIcon } from "./material-icon.js";

interface IconRetryProps {
  size?: number;
  class?: string;
}

export const IconRetry: Component<IconRetryProps> = (props) => (
  <MaterialIcon paths={REFRESH_ICON_PATHS} size={props.size ?? 12} class={props.class} />
);
