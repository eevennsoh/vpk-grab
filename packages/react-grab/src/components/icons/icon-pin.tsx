import type { Component } from "solid-js";
import { PUSH_PIN_ICON_PATHS } from "../../material-icon-paths.js";
import { MaterialIcon } from "./material-icon.js";

interface IconPinProps {
  size?: number;
  class?: string;
  isFilled?: boolean;
}

export const IconPin: Component<IconPinProps> = (props) => (
  <MaterialIcon
    paths={PUSH_PIN_ICON_PATHS}
    size={props.size ?? 12}
    class={props.class}
    isFilled={props.isFilled}
  />
);
