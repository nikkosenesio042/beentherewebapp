import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const saveCafe = vi.fn();
vi.mock("@/app/admin/(protected)/cafes/actions", () => ({ saveCafe: (i: unknown) => saveCafe(i), setPublished: vi.fn(), deleteCafe: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/components/admin/RichTextEditor", () => ({ RichTextEditor: () => <div /> }));
vi.mock("@/components/admin/PlacePicker", () => ({ PlacePicker: () => <div /> }));
vi.mock("@/components/admin/PhotoManager", () => ({ PhotoManager: () => <div /> }));

import { CafeForm, EMPTY_CAFE } from "@/components/admin/CafeForm";

const photos = [1, 2, 3, 4, 5].map((n) => ({ path: `${n}.webp`, width: 9, height: 16 }));
const filled = { ...EMPTY_CAFE, name: "Foam", address: "1 St", city: "Antipolo", lat: "14.6", lng: "121.1", photos };

beforeEach(() => saveCafe.mockReset().mockResolvedValue({ id: "1", slug: "foam" }));

describe("CafeForm reel links", () => {
  it("shows an error and does not save a look-alike link", async () => {
    render(<CafeForm initial={{ ...filled, tiktokReelUrl: "https://evil.com/tiktok.com" }} />);
    await userEvent.click(screen.getByRole("button", { name: "Save cafe" }));
    expect(await screen.findByText(/full https link from tiktok\.com/)).toBeInTheDocument();
    expect(saveCafe).not.toHaveBeenCalled();
  });
  it("saves real reel links", async () => {
    render(<CafeForm initial={{ ...filled, tiktokReelUrl: "https://www.tiktok.com/@a/video/1", instagramReelUrl: "https://www.instagram.com/reel/x/" }} />);
    await userEvent.click(screen.getByRole("button", { name: "Save cafe" }));
    expect(saveCafe).toHaveBeenCalledWith(expect.objectContaining({ tiktokReelUrl: "https://www.tiktok.com/@a/video/1", instagramReelUrl: "https://www.instagram.com/reel/x/" }));
  });
  it("has labelled fields for both reel links", () => {
    render(<CafeForm initial={filled} />);
    expect(screen.getByLabelText(/TikTok reel link/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Instagram reel link/)).toBeInTheDocument();
  });
  it("saves a draft with no photos", async () => {
    render(<CafeForm initial={{ ...filled, photos: [] }} />);
    await userEvent.click(screen.getByRole("button", { name: "Save cafe" }));
    expect(saveCafe).toHaveBeenCalledWith(expect.objectContaining({ images: [] }));
  });
  it("asks for a photo before publishing", async () => {
    render(<CafeForm initial={{ ...filled, photos: [], published: true }} />);
    await userEvent.click(screen.getByRole("button", { name: "Save cafe" }));
    expect(await screen.findByText(/Add at least one photo before publishing/)).toBeInTheDocument();
    expect(saveCafe).not.toHaveBeenCalled();
  });
  it("does not need either reel link: blank links save, and only the filled one is sent", async () => {
    render(<CafeForm initial={{ ...filled, tiktokReelUrl: "", instagramReelUrl: "" }} />);
    await userEvent.click(screen.getByRole("button", { name: "Save cafe" }));
    expect(saveCafe).toHaveBeenCalledWith(expect.objectContaining({ tiktokReelUrl: "", instagramReelUrl: "" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });
  it("accepts a TikTok link on its own", async () => {
    render(<CafeForm initial={{ ...filled, tiktokReelUrl: "https://www.tiktok.com/@a/video/1", instagramReelUrl: "" }} />);
    await userEvent.click(screen.getByRole("button", { name: "Save cafe" }));
    expect(saveCafe).toHaveBeenCalledWith(expect.objectContaining({ tiktokReelUrl: "https://www.tiktok.com/@a/video/1", instagramReelUrl: "" }));
  });
});

describe("CafeForm price and tags", () => {
  it("has a labelled price field and a checkbox for every tag, grouped", () => {
    render(<CafeForm initial={filled} />);
    expect(screen.getByLabelText(/lowest typical spend per person/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/highest typical spend per person/i)).toBeInTheDocument();
    for (const g of ["Work", "Open", "Comfort", "Good for", "Food", "Payment"]) expect(screen.getByRole("group", { name: g })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Free Wi-Fi" })).not.toBeChecked();
    expect(screen.getAllByRole("checkbox")).toHaveLength(25 + 1); // 25 tags plus "published"
  });
  it("saves the price range and the ticked tags", async () => {
    render(<CafeForm initial={filled} />);
    await userEvent.type(screen.getByLabelText(/lowest typical spend per person/i), "300");
    await userEvent.type(screen.getByLabelText(/highest typical spend per person/i), "500");
    await userEvent.click(screen.getByRole("checkbox", { name: "Free Wi-Fi" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Pet-friendly" }));
    await userEvent.click(screen.getByRole("button", { name: "Save cafe" }));
    expect(saveCafe).toHaveBeenCalledWith(expect.objectContaining({ priceMin: "300", priceMax: "500", tags: ["wifi", "pet-friendly"] }));
  });
  it("loads the saved tags ticked, and unticking removes one", async () => {
    render(<CafeForm initial={{ ...filled, tags: ["wifi", "quiet"], priceMin: "300", priceMax: "500" }} />);
    expect(screen.getByRole("checkbox", { name: "Quiet" })).toBeChecked();
    expect(screen.getByLabelText(/lowest typical spend per person/i)).toHaveValue("300");
    expect(screen.getByLabelText(/highest typical spend per person/i)).toHaveValue("500");
    await userEvent.click(screen.getByRole("checkbox", { name: "Quiet" }));
    await userEvent.click(screen.getByRole("button", { name: "Save cafe" }));
    expect(saveCafe).toHaveBeenCalledWith(expect.objectContaining({ tags: ["wifi"] }));
  });
  it("shows an error and does not save a price that is not a whole number", async () => {
    render(<CafeForm initial={filled} />);
    await userEvent.type(screen.getByLabelText(/lowest typical spend per person/i), "abc");
    await userEvent.click(screen.getByRole("button", { name: "Save cafe" }));
    expect(await screen.findByText(/whole number of pesos/i)).toBeInTheDocument();
    expect(saveCafe).not.toHaveBeenCalled();
  });
  it("shows an error when the highest price is below the lowest", async () => {
    render(<CafeForm initial={filled} />);
    await userEvent.type(screen.getByLabelText(/lowest typical spend per person/i), "500");
    await userEvent.type(screen.getByLabelText(/highest typical spend per person/i), "300");
    await userEvent.click(screen.getByRole("button", { name: "Save cafe" }));
    expect((await screen.findAllByText(/highest price must be at least/i)).length).toBeGreaterThan(0);
    expect(saveCafe).not.toHaveBeenCalled();
  });
});
