import type { SVGProps } from "react";

import { cn } from "@/lib/utils";

type DevPilotIconProps = SVGProps<SVGSVGElement> & {
  variant?: "color" | "mono";
};

export function DevPilotIcon({
  className,
  variant = "color",
  ...props
}: DevPilotIconProps) {
  const mono = variant === "mono";

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0", className)}
      {...props}
    >
      <rect
        x="4" y="4" width="56" height="56" rx="14"
        fill={mono ? "currentColor" : "#F97316"}
        fillOpacity={mono ? 0.12 : 1}
      />
      <path
        d="M25 22 15 32l10 10M39 22l10 10-10 10M35 18l-6 28"
        stroke={mono ? "currentColor" : "#FFFFFF"}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
