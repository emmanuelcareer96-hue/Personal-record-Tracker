"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export function DangerZone() {
  const router = useRouter();
  const { addToast } = useToast();
  const [isOpen, setIsOpen] = React.useState(false);
  const [confirmationText, setConfirmationText] = React.useState("");
  const [isDeleting, setIsDeleting] = React.useState(false);

  async function handleDeleteAccount() {
    if (confirmationText.trim() !== "DELETE") {
      addToast({
        type: "error",
        title: "Confirmation required",
        message: 'Please type "DELETE" exactly to confirm account deletion.',
      });
      return;
    }

    setIsDeleting(true);
    try {
      const res = await fetch("/api/account/delete", {
        method: "DELETE",
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete account");
      }

      addToast({
        type: "success",
        title: "Account deleted",
        message: "Your account and all associated data have been permanently erased.",
      });

      router.push("/login");
      router.refresh();
    } catch (err: any) {
      addToast({
        type: "error",
        title: "Deletion failed",
        message: err.message || "An unexpected error occurred. Please try again.",
      });
      setIsDeleting(false);
    }
  }

  return (
    <div className="rounded-lg border border-destructive/30 bg-card p-5 shadow-sm text-left space-y-4">
      <div>
        <h3 className="text-base font-semibold tracking-tight text-destructive flex items-center gap-2">
          <AlertTriangle className="h-4 w-4" />
          Danger Zone: Permanent Account Deletion
        </h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          Permanently delete your account, personal records, habits, tasks, finances, and journal summaries. This action is completely irreversible (GDPR / NDPR compliant).
        </p>
      </div>

      {!isOpen ? (
        <div className="flex justify-start">
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => setIsOpen(true)}
            className="gap-1.5 text-xs font-medium"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete My Account & All Data
          </Button>
        </div>
      ) : (
        <div className="rounded-md border border-destructive/20 bg-destructive/5 p-4 space-y-3">
          <p className="text-xs text-foreground font-medium">
            Are you absolutely sure? Type <span className="font-mono font-bold text-destructive">DELETE</span> below to permanently erase your profile and records.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-md">
            <Input
              type="text"
              value={confirmationText}
              onChange={(e) => setConfirmationText(e.target.value)}
              placeholder='Type "DELETE" to confirm'
              className="text-xs h-9 font-mono"
              disabled={isDeleting}
              autoFocus
            />

            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleDeleteAccount}
              disabled={confirmationText.trim() !== "DELETE" || isDeleting}
              className="h-9 text-xs shrink-0 gap-1.5"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Confirm Erasure"
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setIsOpen(false);
                setConfirmationText("");
              }}
              disabled={isDeleting}
              className="h-9 text-xs shrink-0"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
