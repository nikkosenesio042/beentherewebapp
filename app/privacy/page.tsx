import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowLeft } from "@tabler/icons-react";
import { SOCIAL_HANDLE, instagramUrl, tiktokUrl } from "@/lib/urls";

export const metadata: Metadata = {
  title: "Privacy Policy · been there by nik & zel",
  robots: { index: false, follow: false },
};

const HANDLE = SOCIAL_HANDLE;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-h2 text-black">{title}</h2>
      <div className="mt-2 space-y-3 text-body text-black">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-10">
      <Link href="/" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-orange-500 px-6 text-button text-white">
        <IconArrowLeft size={20} aria-hidden="true" />
        Back to the map
      </Link>
      <h1 className="mt-6 text-h1 text-black">Privacy Policy</h1>
      <p className="mt-3 text-body text-black">
        This is a plain-language draft of how this site handles personal information. It has not been reviewed by a lawyer
        yet and may change. It is written with the Philippine Data Privacy Act of 2012 (RA 10173) in mind.
      </p>

      <Section title="What we collect">
        <ul className="list-disc space-y-1 pl-5">
          <li>When you leave a comment: the nickname you choose (optional), the comment text, and the time you posted it.</li>
          <li>
            To limit spam: your IP address is turned into a salted, one-way SHA-256 hash and used only for rate limiting.
            We do not store the IP address itself.
          </li>
          <li>For the two site owners only: the email address of their admin account.</li>
        </ul>
        <p>
          We do not collect messages through this site: “Contact us” only links to our social accounts. There are no visitor
          accounts, and there are no analytics or advertising trackers on this site.
        </p>
      </Section>

      <Section title="Why we use it">
        <p>
          Comments are shown on the cafe they belong to, after a person has approved them. The hashed IP is used to stop
          spam and flooding. The admin email is used to let the owners sign in and manage the site.
        </p>
      </Section>

      <Section title="How long we keep it">
        <ul className="list-disc space-y-1 pl-5">
          <li>Approved comments: [TO CONFIRM — owners to set a period] or until you ask us to remove them.</li>
          <li>Rejected or pending comments: [TO CONFIRM — owners to set a period].</li>
          <li>Hashed IP addresses: [TO CONFIRM — owners to set a period].</li>
        </ul>
      </Section>

      <Section title="Who handles it">
        <p>These services process data on our behalf:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Vercel — hosts the website.</li>
          <li>Supabase — stores cafes, comments and admin sign-in.</li>
          <li>Google Maps — shows the map; Google receives your browser details when the map loads.</li>
          <li>Cloudflare Turnstile — checks that a comment is posted by a person, not a bot.</li>
        </ul>
        <p>
          Cookies and similar storage: Google Maps and Turnstile may set their own cookies [TO CONFIRM — owners to verify
          against the live site]. Our own sign-in cookie is used by admins only; visitors get none from us.
        </p>
      </Section>

      <Section title="Your rights">
        <p>Under RA 10173 you may:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>ask what information we hold about you and get a copy (access, portability);</li>
          <li>ask us to correct it;</li>
          <li>ask us to erase or block it, or object to its use;</li>
          <li>claim damages if you were harmed by misuse of your data;</li>
          <li>complain to the National Privacy Commission.</li>
        </ul>
      </Section>

      <Section title="Contact">
        <p>
          Message us on Instagram{" "}
          <a className="underline" href={instagramUrl(HANDLE)} target="_blank" rel="noopener noreferrer">@{HANDLE}</a>{" "}
          or TikTok{" "}
          <a className="underline" href={tiktokUrl(HANDLE)} target="_blank" rel="noopener noreferrer">@{HANDLE}</a>{" "}
          and we will respond about any privacy request.
        </p>
      </Section>
    </main>
  );
}
