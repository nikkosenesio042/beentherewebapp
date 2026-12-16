"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

type Props = {
  open: boolean;
  error: string | null;
  submitting: boolean;
  /** True while the bot check has not passed (e.g. its token was used or expired): posting waits. */
  waitingForCheck?: boolean;
  onCancel: () => void;
  onSubmit: (nickname: string) => void;
};

export function NicknameModal({ open, error, submitting, waitingForCheck = false, onCancel, onSubmit }: Props) {
  const [nickname, setNickname] = useState("");
  const blocked = submitting || waitingForCheck;
  return (
    <Modal open={open} onClose={onCancel} title="Before you post!" titleClassName="mb-1 text-center text-h1 text-green-500" showClose>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!blocked) onSubmit(nickname);
        }}
      >
        <p className="mb-4 text-center text-body text-neutral-800">Want to add a nickname? You can skip and post as Anonymous.</p>
        <input
          aria-label="Nickname"
          placeholder="Anonymous"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          className="mb-2 h-12 w-full rounded-full bg-neutral-50 px-4 text-body text-neutral-800 outline-none placeholder:text-neutral-500"
        />
        {error && (
          <p role="alert" className="mb-2 text-body-small text-orange-700">
            {error}
          </p>
        )}
        <div className="mt-2 flex gap-3">
          {/* Skip posts the comment as Anonymous, whatever was typed. */}
          <Button variant="secondary" className="flex-1" disabled={blocked} onClick={() => { if (!blocked) onSubmit(""); }}>
            Skip
          </Button>
          <Button variant="primary" type="submit" className="flex-1" disabled={blocked}>
            Submit
          </Button>
        </div>
      </form>
    </Modal>
  );
}
