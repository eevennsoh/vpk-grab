import Link from "next/link";
import { ARROW_BACK_ICON_PATHS, MaterialIcon } from "@/components/icons/material-icon";
import type { ReactNode } from "react";
import { GithubLink } from "@/components/github-link";

interface PageHeaderProps {
  title: ReactNode;
  subtitle?: string;
}

export const PageHeader = ({ title, subtitle }: PageHeaderProps) => (
  <header className="flex flex-col gap-1.5">
    <Link
      href="/"
      className="mb-3 inline-flex w-fit items-center gap-1.5 text-sm text-faint transition-colors hover:text-prose"
    >
      <MaterialIcon paths={ARROW_BACK_ICON_PATHS} size={13} />
      vpk-grab
    </Link>
    <div className="flex items-center justify-between">
      <h1 className="text-h2 font-medium text-title">{title}</h1>
      <GithubLink />
    </div>
    {subtitle && <p className="text-prose">{subtitle}</p>}
  </header>
);

PageHeader.displayName = "PageHeader";
