import { LanguageIcon } from "@/components/icons/language-icon";
import { cn } from "@/lib/utils";

export function LanguageBadge({ language, className, showLabel = true, iconSize = "md" }: {
  language: string | null;
  className?: string;
  showLabel?: boolean;
  iconSize?: "sm" | "md" | "lg";
}) {
  if (!language) return null;

  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LanguageIcon language={language} className={cn("rounded-full", iconSize === "sm" ? "size-5" : iconSize === "lg" ? "size-9" : "size-7")} />
      {showLabel && <span className="text-sm text-muted-foreground">{language}</span>}
    </span>
  );
}
