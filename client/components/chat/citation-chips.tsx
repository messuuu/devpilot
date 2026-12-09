"use client";

import { FileCode2 } from "lucide-react";

import type { Citation } from "@/lib/api";

type CitationChipsProps = {
  citations: Citation[];
};

export function CitationChips({ citations }: CitationChipsProps) {
  if (citations.length === 0) return null;

  return (
    <div className="mt-3 flex flex-wrap gap-1.5 border-t pt-3">
      {citations.map((citation, index) => {
        const lineRange = citation.startLine == null
          ? ""
          : citation.endLine == null || citation.endLine === citation.startLine
            ? `:${citation.startLine}`
            : `:${citation.startLine}-${citation.endLine}`;

        return (
          <span
            key={`${citation.filePath ?? "source"}-${citation.startLine ?? index}-${index}`}
            title={citation.filePath ?? "Repository source"}
            className="inline-flex max-w-full items-center gap-1 rounded-full border bg-muted/60 px-2 py-1 text-xs text-muted-foreground"
          >
            <FileCode2 className="size-3 shrink-0" />
            <span className="truncate">
              {citation.filePath ?? "Source"}{lineRange}
            </span>
            {citation.language && (
              <span className="shrink-0 border-l pl-1.5">{citation.language}</span>
            )}
          </span>
        );
      })}
    </div>
  );
}
