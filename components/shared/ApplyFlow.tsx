"use client";

import Link from "next/link";
import { FileText } from "lucide-react";
import { Button, Modal, buttonClass } from "@/components/shared/ui";

/** A visitor who is not signed in pressed Apply: the real application form is in components/candidate/ApplyJob.tsx. */
export function ApplySignInPrompt({
  open,
  onClose,
  job,
}: {
  open: boolean;
  onClose: () => void;
  job: { id: string; title: string; company?: { name: string } };
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Sign in to apply"
      description={`${job.title}${job.company ? ` · ${job.company.name}` : ""}`}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Keep browsing
          </Button>
          <Link href={`/auth?intent=candidate&next=/jobs/${job.id}`} className={buttonClass("primary", "md")}>
            Sign in or create account
          </Link>
        </>
      }
    >
      <div className="space-y-2 text-xs leading-relaxed text-muted-foreground">
        <p className="flex items-center gap-2 text-foreground">
          <FileText className="h-4 w-4 text-primary" /> You can browse every job without an account.
        </p>
        <p>Signing in lets you apply, save roles and receive CV activity updates. A basic account is enough to start.</p>
      </div>
    </Modal>
  );
}
