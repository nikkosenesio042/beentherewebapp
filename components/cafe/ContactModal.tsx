"use client";

import { useState } from "react";
import { IconCircleCheck } from "@tabler/icons-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { validateMessage } from "@/lib/validation";

const TOPICS = [
  { value: "invite", label: "Invite us to your cafe" },
  { value: "recommend", label: "Recommend a cafe" },
  { value: "feedback", label: "Feedback on the site" },
] as const;

const GENERIC_ERROR = "Something went wrong. Please check your connection and try again.";

// Deliberately has no name or email field (owner decision); visitors may volunteer a handle in the message.
export function ContactModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [topic, setTopic] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  function close() {
    onClose();
    if (sent) {
      setSent(false);
      setTopic("");
      setBody("");
    }
    setError(null);
  }

  async function submit() {
    if (submitting) return;
    const v = validateMessage({ topic, body });
    if (!v.ok) {
      setError(v.errors.topic ?? v.errors.body ?? GENERIC_ERROR);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ topic: v.value.topic, body: v.value.body }),
      });
      if (res.status === 201) setSent(true);
      else if (res.status === 429) setError("You're sending messages a bit fast. Please wait a few minutes and try again.");
      else setError(GENERIC_ERROR);
    } catch {
      setError(GENERIC_ERROR);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={close} title="Contact Us">
      {sent ? (
        <div className="flex flex-col items-center gap-4 text-center">
          <IconCircleCheck size={48} className="text-brand-green" aria-hidden="true" />
          <p className="text-body text-neutral-800">Thanks! Your message was sent to Nik &amp; Zel.</p>
          <Button variant="primary" className="w-full" onClick={close}>
            Close
          </Button>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <div role="radiogroup" aria-label="Topic" className="mb-4 flex flex-wrap gap-2">
            {TOPICS.map((t) => (
              <label key={t.value} className="cursor-pointer">
                <input
                  type="radio"
                  name="topic"
                  value={t.value}
                  checked={topic === t.value}
                  onChange={() => setTopic(t.value)}
                  className="peer sr-only"
                />
                <span className="inline-flex items-center rounded-full border border-neutral-500 bg-white px-3 py-1 text-body-small text-neutral-800 peer-checked:border-brand-green peer-checked:bg-brand-green peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-orange-500">
                  {t.label}
                </span>
              </label>
            ))}
          </div>
          <textarea
            aria-label="Message"
            aria-describedby="contact-helper"
            rows={5}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full resize-none rounded-2xl bg-neutral-50 p-4 text-body text-neutral-800 outline-none placeholder:text-neutral-500"
            placeholder="Write your message"
          />
          <p id="contact-helper" className="mb-2 mt-1 text-body-small text-neutral-500">
            Want a reply? Add your Instagram handle or email here (optional).
          </p>
          {error && (
            <p role="alert" className="mb-2 text-body-small text-orange-700">
              {error}
            </p>
          )}
          <div className="mt-2 flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={close}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" className="flex-1" disabled={submitting}>
              Send
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
