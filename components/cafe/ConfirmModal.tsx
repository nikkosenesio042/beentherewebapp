"use client";

import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

export function ConfirmModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Comment Received!"
      titleClassName="mb-2 text-center text-h1 text-green-500"
      icon={
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/icons/success.png" alt="" width={80} height={80} className="mx-auto mb-4 size-20" />
      }
    >
      <div className="flex flex-col items-center gap-6 text-center">
        <p className="text-center text-body text-neutral-800">Thanks! Your comment will be posted once reviewed.</p>
        <Button variant="primary" className="w-full" onClick={onClose}>
          Got It
        </Button>
      </div>
    </Modal>
  );
}
