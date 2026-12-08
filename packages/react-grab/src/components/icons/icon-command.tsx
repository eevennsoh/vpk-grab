import type { Component } from "solid-js";
import { KEYBOARD_COMMAND_KEY_ICON_PATHS } from "../../material-icon-paths.js";
import { MaterialIcon } from "./material-icon.js";

interface IconCommandProps {
  size?: number;
  class?: string;
}

export const IconCommand: Component<IconCommandProps> = (props) => (
  <MaterialIcon
    paths={KEYBOARD_COMMAND_KEY_ICON_PATHS}
    size={props.size ?? 11}
    class={props.class}
  />
);
