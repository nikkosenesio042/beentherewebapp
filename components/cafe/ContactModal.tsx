"use client";

import type { ReactNode } from "react";
import { IconBrandInstagram, IconBrandTiktok } from "@tabler/icons-react";
import { Modal } from "@/components/ui/Modal";
import { SOCIAL_HANDLE, instagramUrl, tiktokUrl } from "@/lib/urls";

function SocialLink({ href, icon, children }: { href: string; icon: ReactNode; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-neutral-500 bg-white px-6 text-body text-neutral-800"
    >
      {icon}
      {children}
    </a>
  );
}

// Soft puffs that rise above each mug; hidden entirely when the visitor prefers reduced motion.
function Steam({ className }: { className: string }) {
  return (
    <span
      data-steam
      aria-hidden="true"
      className={`pointer-events-none absolute hidden h-6 w-4 rounded-full bg-white/70 blur-[6px] motion-safe:block motion-safe:animate-steam ${className}`}
    />
  );
}

// Contact Us sends visitors to the owners' socials; the site collects no messages (owner decision).
export function ContactModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="We’d love to hear from you!"
      titleClassName="mb-2 text-center text-h1 text-green-500"
      media={
        <div className="relative overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/illustrations/contact.webp"
            alt=""
            width={358}
            height={188}
            className="block h-auto w-full origin-center motion-safe:animate-drift"
          />
          <Steam className="left-[41%] top-[44%]" />
          <Steam className="left-[54%] top-[42%] [animation-delay:2.2s]" />
        </div>
      }
    >
      <p className="mb-6 text-center text-body text-neutral-800">
        If you’d like to invite us, recommend a place, or give feedback about our site, reach out to us on our socials.
      </p>
      <div className="flex flex-col gap-3">
        <SocialLink href={instagramUrl(SOCIAL_HANDLE)} icon={<IconBrandInstagram size={20} className="text-orange-500" aria-hidden="true" />}>
          Check us out on Instagram
        </SocialLink>
        <SocialLink href={tiktokUrl(SOCIAL_HANDLE)} icon={<IconBrandTiktok size={20} className="text-orange-500" aria-hidden="true" />}>
          Check us out on Tiktok
        </SocialLink>
      </div>
    </Modal>
  );
}
