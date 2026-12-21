import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { TopNav } from "@/components/ui/TopNav";
import { SearchField } from "@/components/ui/SearchField";
import { CafeCard } from "@/components/ui/CafeCard";
import { PageIndicator } from "@/components/ui/PageIndicator";
import { RoundFrame } from "@/components/ui/RoundFrame";
import { CommentField } from "@/components/ui/CommentField";
import { Modal } from "@/components/ui/Modal";
import { directionsUrl } from "@/lib/urls";
import { makeCafe } from "../helpers";

describe("Button", () => {
  it("primary is 48px high, orange 500 with white text", () => {
    render(<Button variant="primary">Primary</Button>);
    const b = screen.getByRole("button", { name: "Primary" });
    expect(b).toHaveClass("h-12", "bg-orange-500", "text-white", "rounded-full", "text-button");
  });
  it("secondary is white with a neutral 500 stroke and neutral 800 text", () => {
    render(<Button variant="secondary">Secondary</Button>);
    const b = screen.getByRole("button", { name: "Secondary" });
    expect(b).toHaveClass("h-12", "bg-white", "border", "border-neutral-500", "text-neutral-800");
  });
  it("fires onClick", async () => {
    const onClick = vi.fn();
    render(<Button variant="primary" onClick={onClick}>Go</Button>);
    await userEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("Chip", () => {
  it("default is white with a neutral 500 stroke and exposes aria-pressed=false", () => {
    render(<Chip selected={false}>Makati</Chip>);
    const c = screen.getByRole("button", { name: "Makati" });
    expect(c).toHaveClass("bg-white", "border-neutral-500", "text-neutral-800", "px-3", "py-1");
    expect(c).toHaveAttribute("aria-pressed", "false");
  });
  it("selected uses the brand green with white text", () => {
    render(<Chip selected>Makati</Chip>);
    const c = screen.getByRole("button", { name: "Makati" });
    expect(c).toHaveClass("bg-brand-green", "text-white");
    expect(c).toHaveAttribute("aria-pressed", "true");
  });
});

describe("TopNav", () => {
  it("shows the logo and an orange Contact Us button that calls onContact", async () => {
    const onContact = vi.fn();
    render(<TopNav onContact={onContact} />);
    const logo = screen.getByAltText("been there");
    expect(logo).toHaveAttribute("src", "/brand/logo-horizontal.svg");
    expect(logo).toHaveAttribute("height", "20");
    const btn = screen.getByRole("button", { name: /Contact Us/ });
    expect(btn).toHaveClass("bg-orange-500", "h-12", "text-[16px]");
    expect(btn.querySelector("img")).toHaveAttribute("src", "/icons/wave.webp");
    expect(btn.querySelector("img")).toHaveClass("motion-safe:animate-wave"); // waves only when motion is allowed
    expect((btn.querySelector("img") as HTMLElement).style.transformOrigin).toBe("70% 90%"); // pivots at the wrist
    await userEvent.click(btn);
    expect(onContact).toHaveBeenCalledTimes(1);
  });
});

describe("SearchField", () => {
  it("is a 48px neutral 50 field and reports typing", async () => {
    const onChange = vi.fn();
    render(<SearchField value="" onChange={onChange} />);
    const input = screen.getByRole("searchbox", { name: "Search cafes" });
    expect(input.parentElement).toHaveClass("h-12", "bg-neutral-50", "rounded-full");
    await userEvent.type(input, "a");
    expect(onChange).toHaveBeenCalledWith("a");
  });
  it("types in Body regular 14/16", () => {
    render(<SearchField value="" onChange={() => {}} />);
    expect(screen.getByRole("searchbox", { name: "Search cafes" })).toHaveClass("text-body");
  });
});

describe("CafeCard", () => {
  it("renders name, address, hours and handle, linking to the cafe", () => {
    const cafe = makeCafe({
      name: "Sanfo Coffee", slug: "sanfo-coffee", address: "32 Mayon St, Mandaluyong",
      openingHours: "Mon-Thurs: 1PM-10PM", instagramHandle: "@sanfokafe",
    });
    render(<CafeCard cafe={cafe} href="/cafe/sanfo-coffee" />);
    const link = screen.getByRole("link", { name: /Sanfo Coffee/ });
    expect(link).toHaveAttribute("href", "/cafe/sanfo-coffee");
    expect(screen.getByRole("heading", { name: "Sanfo Coffee" })).toHaveClass("text-h1");
    expect(screen.getByText("32 Mayon St, Mandaluyong")).toBeInTheDocument();
    expect(screen.getByText("Mon-Thurs: 1PM-10PM")).toBeInTheDocument();
    expect(screen.getByText("@sanfokafe")).toBeInTheDocument();
    expect(link).toHaveClass("bg-neutral-50");
    expect(screen.getByAltText("Sanfo Coffee cover photo")).toHaveAttribute("src", cafe.coverThumbUrl);
  });
  it("shows the small copy, and the full photo if the small copy does not exist (older photos)", () => {
    const cafe = makeCafe({ name: "Old", coverImageUrl: "/full.webp", coverThumbUrl: "/full.thumb.webp" });
    render(<CafeCard cafe={cafe} href="/x" />);
    const img = screen.getByAltText("Old cover photo");
    expect(img).toHaveAttribute("src", "/full.thumb.webp");
    fireEvent.error(img);
    expect(img).toHaveAttribute("src", "/full.webp");
    fireEvent.error(img); // no loop if the full photo fails too
    expect(img).toHaveAttribute("src", "/full.webp");
  });
  it("uses a standard 3:4 portrait thumbnail", () => {
    render(<CafeCard cafe={makeCafe({ name: "P" })} href="/x" />);
    const img = screen.getByAltText("P cover photo");
    expect(img).toHaveClass("aspect-[3/4]");
    expect(img).not.toHaveClass("size-20");
  });
  it("spaces title, location, hours and social 8px apart and uses the supplied icons", () => {
    const { container } = render(<CafeCard cafe={makeCafe({ name: "G" })} href="/x" />);
    expect(screen.getByRole("heading", { name: "G" }).parentElement).toHaveClass("flex", "flex-col", "gap-2");
    const srcs = [...container.querySelectorAll("a img")].map((i) => i.getAttribute("src"));
    expect(srcs).toEqual(expect.arrayContaining(["/icons/location.webp", "/icons/clock.webp", "/icons/social.webp"]));
  });
});

describe("PageIndicator and RoundFrame", () => {
  it("page indicator is a 48px pill with the title in H1", () => {
    render(<PageIndicator title="Sanfo Coffee" />);
    expect(screen.getByText("Sanfo Coffee")).toHaveClass("text-h1");
    expect(screen.getByText("Sanfo Coffee").parentElement).toHaveClass("h-12", "rounded-full");
  });
  it("back frame is a 48px round button", async () => {
    const onClick = vi.fn();
    render(<RoundFrame kind="back" onClick={onClick} />);
    const b = screen.getByRole("button", { name: "Back" });
    expect(b).toHaveClass("size-12", "rounded-full");
    await userEvent.click(b);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
  it("back and directions icons are 24px", () => {
    const { container, rerender } = render(<RoundFrame kind="back" onClick={() => {}} />);
    expect(container.querySelector("svg")).toHaveAttribute("width", "24");
    rerender(<RoundFrame kind="directions" href="/x" />);
    expect(container.querySelector("svg")).toHaveAttribute("width", "24");
  });
  it("directions frame links to the Google Maps directions url in a new tab", () => {
    const href = directionsUrl(14.6, 121.0);
    render(<RoundFrame kind="directions" href={href} />);
    const a = screen.getByRole("link", { name: "Get directions" });
    expect(a).toHaveAttribute("href", href);
    expect(a).toHaveAttribute("target", "_blank");
    expect(a).toHaveAttribute("rel", "noopener noreferrer");
    expect(a).toHaveClass("size-12", "rounded-full");
  });
});

function Harness({ onSend }: { onSend: () => void }) {
  const [v, setV] = useState("");
  return <CommentField value={v} onChange={setV} onSend={onSend} />;
}

describe("CommentField", () => {
  it("send is inactive (neutral 300, disabled) when empty or whitespace", async () => {
    const onSend = vi.fn();
    render(<Harness onSend={onSend} />);
    const send = screen.getByRole("button", { name: "Send comment" });
    expect(send).toHaveClass("bg-neutral-300", "size-8");
    expect(send).toBeDisabled();
    await userEvent.type(screen.getByRole("textbox", { name: "Add a comment" }), "   ");
    expect(send).toBeDisabled();
    expect(onSend).not.toHaveBeenCalled();
  });
  it("send turns orange once there is text and calls onSend", async () => {
    const onSend = vi.fn();
    render(<Harness onSend={onSend} />);
    await userEvent.type(screen.getByRole("textbox", { name: "Add a comment" }), "Nice!");
    const send = screen.getByRole("button", { name: "Send comment" });
    expect(send).toHaveClass("bg-orange-500");
    expect(send).toBeEnabled();
    await userEvent.click(send);
    expect(onSend).toHaveBeenCalledTimes(1);
  });
});

describe("Modal", () => {
  function Wrap() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button onClick={() => setOpen(true)}>open</button>
        <Modal open={open} onClose={() => setOpen(false)} title="Before you post!">
          <input aria-label="Nickname" />
        </Modal>
      </>
    );
  }
  it("renders nothing when closed", () => {
    render(<Modal open={false} onClose={() => {}} title="Hidden">x</Modal>);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  it("is a labelled dialog, focuses inside, closes on Escape and returns focus", async () => {
    render(<Wrap />);
    const opener = screen.getByRole("button", { name: "open" });
    await userEvent.click(opener);
    const dialog = screen.getByRole("dialog", { name: "Before you post!" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });
  it("keeps Tab focus inside the dialog", async () => {
    render(<Wrap />);
    await userEvent.click(screen.getByRole("button", { name: "open" }));
    const dialog = screen.getByRole("dialog");
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });
});

describe("Modal backdrop", () => {
  it("closes when the dimmed backdrop is clicked but not when the dialog itself is clicked", async () => {
    const onClose = vi.fn();
    render(<Modal open onClose={onClose} title="T"><p>inside</p></Modal>);
    await userEvent.click(screen.getByText("inside"));
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("dialog").parentElement!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
