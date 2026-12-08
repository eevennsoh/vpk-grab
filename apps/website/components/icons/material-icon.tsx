import { MATERIAL_ICON_VIEW_BOX } from "../../../../packages/react-grab/src/material-icon-paths";
import type { MaterialIconPaths } from "../../../../packages/react-grab/src/types";

export {
  ADD_ICON_PATHS,
  ARROW_BACK_ICON_PATHS,
  CHECK_ICON_PATHS,
  CLOSE_ICON_PATHS,
  CODE_ICON_PATHS,
  CONTENT_COPY_ICON_PATHS,
  DELETE_ICON_PATHS,
  FOLDER_CODE_ICON_PATHS,
  GRID_VIEW_ICON_PATHS,
  KEYBOARD_ARROW_DOWN_ICON_PATHS,
  MORE_HORIZ_ICON_PATHS,
  NORTH_EAST_ICON_PATHS,
  PAUSE_ICON_PATHS,
  PLAY_ARROW_ICON_PATHS,
  PROGRESS_ACTIVITY_ICON_PATHS,
  SETTINGS_ICON_PATHS,
  SKIP_NEXT_ICON_PATHS,
  SKIP_PREVIOUS_ICON_PATHS,
} from "../../../../packages/react-grab/src/material-icon-paths";

interface MaterialIconProps {
  paths: MaterialIconPaths;
  size?: number;
  isFilled?: boolean;
  className?: string;
}

export const MaterialIcon = ({ paths, size = 24, isFilled, className }: MaterialIconProps) => (
  <svg
    width={size}
    height={size}
    viewBox={MATERIAL_ICON_VIEW_BOX}
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d={isFilled ? paths.filled : paths.outline} />
  </svg>
);
