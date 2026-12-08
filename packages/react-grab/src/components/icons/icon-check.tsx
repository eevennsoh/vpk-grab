import type { Component } from "solid-js";
import { CHECK_CIRCLE_ICON_PATHS } from "../../material-icon-paths.js";
import { MaterialIcon } from "./material-icon.js";

interface IconCheckProps {
  size?: number;
  class?: string;
}

export const IconCheck: Component<IconCheckProps> = (props) => (
  <MaterialIcon
    paths={CHECK_CIRCLE_ICON_PATHS}
    size={props.size ?? 14}
    class={props.class}
    isFilled
  />
);
