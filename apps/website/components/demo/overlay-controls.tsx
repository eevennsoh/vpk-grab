"use client";

import {
  CONTENT_COPY_ICON_PATHS,
  DELETE_ICON_PATHS,
  KEYBOARD_ARROW_DOWN_ICON_PATHS,
  MORE_HORIZ_ICON_PATHS,
  SETTINGS_ICON_PATHS,
  MaterialIcon,
} from "@/components/icons/material-icon";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

// Lucide icons are client components; passing them from a server component
// into radix asChild triggers desyncs hydration and the triggers vanish, so
// this whole cluster lives behind one client boundary.
export const OverlayControls = () => (
  <div className="flex flex-wrap items-center gap-3">
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Open dialog</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete project</DialogTitle>
          <DialogDescription>
            This action cannot be undone. This will permanently delete your project.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost">Cancel</Button>
          <Button variant="destructive">
            <MaterialIcon paths={DELETE_ICON_PATHS} />
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">
          Actions
          <MaterialIcon paths={KEYBOARD_ARROW_DOWN_ICON_PATHS} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuLabel>My project</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem>
          <MaterialIcon paths={CONTENT_COPY_ICON_PATHS} />
          Duplicate
        </DropdownMenuItem>
        <DropdownMenuItem>
          <MaterialIcon paths={SETTINGS_ICON_PATHS} />
          Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">
          <MaterialIcon paths={DELETE_ICON_PATHS} />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>

    <Tooltip>
      <TooltipTrigger asChild>
        <Button size="icon" variant="outline" aria-label="More options">
          <MaterialIcon paths={MORE_HORIZ_ICON_PATHS} />
        </Button>
      </TooltipTrigger>
      <TooltipContent>Hover me, then grab me</TooltipContent>
    </Tooltip>
  </div>
);

OverlayControls.displayName = "OverlayControls";
