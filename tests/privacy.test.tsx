import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PrivacyPage, { metadata } from "@/app/privacy/page";

describe("/privacy", () => {
  it("is clearly labelled as a draft pending legal review", () => {
    render(<PrivacyPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Privacy Policy (DRAFT — pending legal review)" })).toBeInTheDocument();
    expect(screen.getByText(/has not been reviewed by a lawyer/i)).toBeInTheDocument();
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
  it("marks every retention period as a placeholder for the owners to confirm", () => {
    const { container } = render(<PrivacyPage />);
    expect(container.textContent?.match(/\[TO CONFIRM/g)?.length ?? 0).toBeGreaterThanOrEqual(3);
  });
  it("does not mention a contact form or messages (Contact Us only links to socials)", () => {
    const { container } = render(<PrivacyPage />);
    expect(container.textContent).not.toMatch(/contact form|contact message/i);
  });
  it("links back to the map and stays out of search engines while it is a draft", () => {
    render(<PrivacyPage />);
    expect(screen.getByRole("link", { name: /back to the map/i })).toHaveAttribute("href", "/");
    expect(metadata.robots).toMatchObject({ index: false });
  });
});
