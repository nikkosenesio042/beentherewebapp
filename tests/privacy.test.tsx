import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PrivacyPage, { metadata } from "@/app/privacy/page";

describe("/privacy", () => {
  it("has a plain Privacy Policy heading", () => {
    render(<PrivacyPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/lawyer|legal review|draft/i);
  });
  it("names every processor and the law", () => {
    const { container } = render(<PrivacyPage />);
    const text = container.textContent ?? "";
    for (const name of ["Vercel", "Supabase", "Google Maps", "Cloudflare Turnstile", "RA 10173"]) expect(text).toContain(name);
  });
  it("covers what is collected, why, how long, rights, contact, and says there is no analytics", () => {
    render(<PrivacyPage />);
    for (const h of [/what we collect/i, /why we use it/i, /how long we keep it/i, /who handles it/i, /your rights/i, /contact/i]) {
      expect(screen.getByRole("heading", { name: h })).toBeInTheDocument();
    }
    expect(screen.getAllByText(/no analytics/i)[0]).toBeInTheDocument();
    expect(screen.getAllByText(/nickname/i).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: /@been\.there\.nz/ }).length).toBeGreaterThan(0);
  });
  it("has no placeholders left and states each retention period", () => {
    const { container } = render(<PrivacyPage />);
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/TO CONFIRM|\[|\]/);
    expect(text).toMatch(/Approved comments:[^.]*until you or the commenter ask/i);
    expect(text).toMatch(/Pending or rejected comments:[^.]*30 days/i);
    expect(text).toMatch(/Hashed IP addresses:[^.]*30 days/i);
  });
  it("says only admins get a sign-in cookie and that Google and Cloudflare may use their own", () => {
    const { container } = render(<PrivacyPage />);
    const text = container.textContent ?? "";
    expect(text).toMatch(/Google Maps and Cloudflare Turnstile may use their own cookies/i);
    expect(text).toMatch(/sign-in cookie is used by admins only/i);
  });
  it("does not mention a contact form or messages (Contact Us only links to socials)", () => {
    const { container } = render(<PrivacyPage />);
    expect(container.textContent).not.toMatch(/contact form|contact message/i);
  });
  it("links back to the map and can be found by search engines", () => {
    render(<PrivacyPage />);
    const back = screen.getByRole("link", { name: /back to the map/i });
    expect(back).toHaveAttribute("href", "/");
    expect(back.className).toContain("bg-orange-500");
    expect(back.querySelector("svg")).not.toBeNull();
    expect(metadata.robots).toBeUndefined();
  });
});
