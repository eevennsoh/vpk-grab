import type { Component } from "solid-js";
import { ARROW_UPWARD_ICON_PATHS } from "../../material-icon-paths.js";
import { MaterialIcon } from "./material-icon.js";

interface IconSubmitProps {
  size?: number;
  class?: string;
}

export const IconSubmit: Component<IconSubmitProps> = (props) => (
  <MaterialIcon paths={ARROW_UPWARD_ICON_PATHS} size={props.size ?? 10} class={props.class} />
);
