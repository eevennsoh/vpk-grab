import { FOLDER_CODE_ICON_PATHS, MaterialIcon } from "@/components/icons/material-icon";
import { VPK_GRAB_REPOSITORY_URL } from "@/lib/constants";

interface GithubLinkProps {
  className?: string;
}

export const GithubLink = ({ className = "" }: GithubLinkProps) => (
  <a
    href={VPK_GRAB_REPOSITORY_URL}
    target="_blank"
    rel="noopener noreferrer"
    aria-label="vpk-grab on GitHub"
    className={`text-faint transition-colors hover:text-ink ${className}`}
  >
    <MaterialIcon paths={FOLDER_CODE_ICON_PATHS} size={20} />
  </a>
);

GithubLink.displayName = "GithubLink";
