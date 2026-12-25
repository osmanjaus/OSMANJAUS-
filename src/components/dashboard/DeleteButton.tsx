import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { TrashIcon } from "@/components/site/Icons";
import { deletePost } from "@/lib/writer";

export function DeleteButton({ id, title, onDeleted, compact }: { id: string; title: string; onDeleted?: () => void; compact?: boolean }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true);
    try {
      await deletePost(id);
      await Promise.all([qc.invalidateQueries({ queryKey: ["writer"] }), qc.invalidateQueries({ queryKey: ["posts"] })]);
      toast.success(`“${title}” was deleted.`);
      onDeleted?.();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete this piece.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button
          type="button"
          aria-label={`Delete “${title}”`}
          className={`inline-flex items-center gap-1.5 rounded-full border border-border text-base text-destructive transition hover:border-destructive ${compact ? "h-9 w-9 justify-center" : "h-10 px-4"}`}
        >
          <TrashIcon className="h-4 w-4" />
          {!compact && "Delete"}
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display text-2xl">Delete this piece?</AlertDialogTitle>
          <AlertDialogDescription className="text-lg">
            “{title}” will be removed from the site and can't be brought back.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="text-base">Keep it</AlertDialogCancel>
          <AlertDialogAction onClick={() => void run()} disabled={busy} className="bg-destructive text-base text-destructive-foreground hover:bg-destructive/90">
            {busy ? "Deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
