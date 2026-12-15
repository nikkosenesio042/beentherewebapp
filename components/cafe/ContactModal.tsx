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

// Contact Us sends visitors to the owners' socials; the site collects no messages (owner decision).
export function ContactModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="We’d love to hear from you!"
      titleClassName="mb-2 text-center text-h1 text-green-500"
      media={
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/illustrations/contact.webp" alt="" width={358} height={187} className="block h-auto w-full" />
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
