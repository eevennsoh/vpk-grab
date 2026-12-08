import type { Component } from "solid-js";
import { PROGRESS_ACTIVITY_ICON_PATHS } from "../../material-icon-paths.js";
import { cn } from "../../utils/cn.js";
import { MaterialIcon } from "./material-icon.js";

interface IconLoaderProps {
  size?: number;
  class?: string;
}

export const IconLoader: Component<IconLoaderProps> = (props) => (
  <MaterialIcon
    paths={PROGRESS_ACTIVITY_ICON_PATHS}
    size={props.size ?? 16}
    class={cn("icon-loader", props.class)}
  />
);
