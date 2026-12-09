import type { IndexStatus } from "@/lib/api";
import { Badge } from "@/components/ui/badge";

export function indexStatusLabel(status: IndexStatus) {
  switch (status) {
    case "READY": return "Ready";
    case "INDEXING": return "Indexing";
    case "FAILED": return "Failed";
    default: return "Not indexed";
  }
}

export function IndexStatusBadge({ status, className }: { status: IndexStatus; className?: string }) {
  return <Badge className={className} variant={status === "FAILED" ? "destructive" : status === "READY" ? "default" : "secondary"}>{indexStatusLabel(status)}</Badge>;
}
