
'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { Subscription } from "@/lib/types";
import { format } from "date-fns";

type RenewalReminderDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscription: Subscription;
  onSnooze: (subscription: Subscription) => void;
  onMarkAsRenewed: (subscription: Subscription) => void;
};

export function RenewalReminderDialog({
  open,
  onOpenChange,
  subscription,
  onSnooze,
  onMarkAsRenewed,
}: RenewalReminderDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Subscription Renewal Reminder</AlertDialogTitle>
          <AlertDialogDescription>
            Your subscription for <strong>{subscription.name}</strong> is renewing on{" "}
            <strong>{format(subscription.renewalDate, "MMM dd, yyyy")}</strong>.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button variant="outline" onClick={() => onSnooze(subscription)}>Snooze</Button>
          </AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button onClick={() => onMarkAsRenewed(subscription)}>Mark as Renewed</Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
