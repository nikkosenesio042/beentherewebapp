import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const publishCafes = vi.fn();
const unpublishCafes = vi.fn();
const refresh = vi.fn();
vi.mock("@/app/admin/(protected)/cafes/actions", () => ({ publishCafes: (ids: string[]) => publishCafes(ids), unpublishCafes: (ids: string[]) => unpublishCafes(ids) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh }) }));

import { CafeList, type CafeListItem } from "@/components/admin/CafeList";

const item = (n: number, over: Partial<CafeListItem> = {}): CafeListItem => ({
  id: `id${n}`, name: `Cafe ${n}`, city: "Antipolo", coverUrl: "/x.webp", published: false, photoCount: 3, ...over,
});

beforeEach(() => { publishCafes.mockReset().mockResolvedValue(undefined); unpublishCafes.mockReset().mockResolvedValue(undefined); refresh.mockReset(); });

describe("CafeList bulk publish", () => {
  it("lets you tick only drafts that have photos", () => {
    render(<CafeList items={[item(1), item(2, { photoCount: 0 }), item(3, { published: true })]} />);
    expect(screen.getByRole("checkbox", { name: /Select Cafe 1/ })).toBeEnabled();
    expect(screen.getByRole("checkbox", { name: /Select Cafe 2/ })).toBeDisabled();
    expect(screen.getByText(/Add a photo to publish/)).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Select Cafe 3/ })).toBeEnabled(); // a published cafe can be picked to unpublish
  });
  it("stops at five and says so", async () => {
    render(<CafeList items={[1, 2, 3, 4, 5, 6, 7].map((n) => item(n))} />);
    for (const n of [1, 2, 3, 4, 5]) await userEvent.click(screen.getByRole("checkbox", { name: new RegExp(`Select Cafe ${n}$`) }));
    expect(screen.getByRole("checkbox", { name: /Select Cafe 6/ })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: /Select Cafe 5$/ })).toBeEnabled(); // can still untick
    expect(screen.getByText(/up to 5/i)).toBeInTheDocument();
  });
  it("publishes the ticked cafes in one go", async () => {
    render(<CafeList items={[item(1), item(2), item(3)]} />);
    const button = screen.getByRole("button", { name: /Publish selected/ });
    expect(button).toBeDisabled();
    await userEvent.click(screen.getByRole("checkbox", { name: /Select Cafe 1/ }));
    await userEvent.click(screen.getByRole("checkbox", { name: /Select Cafe 3/ }));
    expect(screen.getByRole("button", { name: "Publish selected (2)" })).toBeEnabled();
    await userEvent.click(screen.getByRole("button", { name: "Publish selected (2)" }));
    expect(publishCafes).toHaveBeenCalledWith(["id1", "id3"]);
    expect(await screen.findByText(/Published 2 cafes/)).toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
  });
  it("shows an error and keeps the selection if publishing fails", async () => {
    publishCafes.mockRejectedValue(new Error("x"));
    render(<CafeList items={[item(1)]} />);
    await userEvent.click(screen.getByRole("checkbox", { name: /Select Cafe 1/ }));
    await userEvent.click(screen.getByRole("button", { name: /Publish selected/ }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Select Cafe 1/ })).toBeChecked();
  });
  it("still links each cafe to its edit page", () => {
    render(<CafeList items={[item(1)]} />);
    expect(within(screen.getByRole("list")).getByRole("link", { name: /Cafe 1/ })).toHaveAttribute("href", "/admin/cafes/id1");
  });
  it("unpublishes ticked published cafes with its own button", async () => {
    render(<CafeList items={[item(1, { published: true }), item(2, { published: true }), item(3)]} />);
    await userEvent.click(screen.getByRole("checkbox", { name: /Select Cafe 1/ }));
    await userEvent.click(screen.getByRole("checkbox", { name: /Select Cafe 2/ }));
    expect(screen.getByRole("button", { name: /Publish selected/ })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Unpublish selected (2)" }));
    expect(unpublishCafes).toHaveBeenCalledWith(["id1", "id2"]);
    expect(publishCafes).not.toHaveBeenCalled();
    expect(await screen.findByText(/Unpublished 2 cafes/)).toBeInTheDocument();
  });
  it("with a mix ticked, each button acts only on its own kind", async () => {
    render(<CafeList items={[item(1, { published: true }), item(2)]} />);
    await userEvent.click(screen.getByRole("checkbox", { name: /Select Cafe 1/ }));
    await userEvent.click(screen.getByRole("checkbox", { name: /Select Cafe 2/ }));
    await userEvent.click(screen.getByRole("button", { name: "Publish selected (1)" }));
    expect(publishCafes).toHaveBeenCalledWith(["id2"]);
    expect(unpublishCafes).not.toHaveBeenCalled();
  });
});
