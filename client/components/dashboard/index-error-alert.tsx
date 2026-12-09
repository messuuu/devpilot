"use client";

import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

const SUMMARY_LIMIT = 100;

function getErrorSummary(message: string) {
  const line = message.split("\n").map((part) => part.trim()).find(Boolean) ?? message;
  return line.length > SUMMARY_LIMIT ? `${line.slice(0, SUMMARY_LIMIT - 1)}…` : line;
}

export function IndexErrorAlert({ message }: { message: string }) {
  const [open, setOpen] = useState(false);
  const summary = getErrorSummary(message);
  const expandable = message.trim().length > summary.length;

  return (
    <Alert variant="destructive">
      <AlertTitle>Indexing failed</AlertTitle>
      <AlertDescription className="space-y-2">
        <p>{summary}</p>
        {expandable && <Button type="button" size="sm" variant="outline" onClick={() => setOpen(!open)}>{open ? "Show less" : "Show details"}</Button>}
        {open && <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words text-xs">{message}</pre>}
      </AlertDescription>
    </Alert>
  );
}
