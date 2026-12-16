"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { TurnstileWidget } from "./TurnstileWidget";

type Props = {
  open: boolean;
  error: string | null;
  submitting: boolean;
  onCancel: () => void;
  onSubmit: (nickname: string, turnstileToken: string) => void;
};

export function NicknameModal({ open, error, submitting, onCancel, onSubmit }: Props) {
  const [nickname, setNickname] = useState("");
  const [token, setToken] = useState("");
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  // Each token works once: after an attempt finishes, get a fresh check.
  const [widgetKey, setWidgetKey] = useState(0);
  const wasSubmitting = useRef(false);
  useEffect(() => {
    if (wasSubmitting.current && !submitting) {
      setToken("");
      setWidgetKey((k) => k + 1);
    }
    wasSubmitting.current = submitting;
  }, [submitting]);
  const needsToken = Boolean(siteKey) && !token;
  return (
    <Modal open={open} onClose={onCancel} title="Before you post!" titleClassName="mb-1 text-center text-h1 text-green-500" showClose>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!submitting && !needsToken) onSubmit(nickname, token);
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
          <Button variant="secondary" className="flex-1" disabled={submitting || needsToken} onClick={() => { if (!submitting && !needsToken) onSubmit("", token); }}>
            Skip
          </Button>
          <Button variant="primary" type="submit" className="flex-1" disabled={submitting || needsToken}>
            Submit
          </Button>
        </div>
        {siteKey && <TurnstileWidget key={widgetKey} siteKey={siteKey} onToken={setToken} />}
      </form>
    </Modal>
  );
}
