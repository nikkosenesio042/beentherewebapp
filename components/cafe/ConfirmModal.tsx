"use client";

import { IconCircleCheck } from "@tabler/icons-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

export function ConfirmModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Comment received!">
      <div className="flex flex-col items-center gap-4 text-center">
        <IconCircleCheck size={48} className="text-brand-green" aria-hidden="true" />
        <p className="text-body text-neutral-800">
          Thanks! Your comment is waiting for approval and will appear once Nik &amp; Zel have reviewed it.
        </p>
        <Button variant="primary" className="w-full" onClick={onClose}>
          Got it
        </Button>
      </div>
    </Modal>
  );
}
