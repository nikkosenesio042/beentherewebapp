import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@googlemaps/js-api-loader", () => ({ importLibrary: vi.fn(), setOptions: vi.fn() }));
vi.mock("@googlemaps/markerclusterer", () => ({ MarkerClusterer: class {} }));

import { ContactModal } from "@/components/cafe/ContactModal";
import { LandingShell } from "@/components/landing/LandingShell";
import { makeCafe } from "../helpers";

const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

const send = () => userEvent.click(screen.getByRole("button", { name: "Send" }));

describe("ContactModal", () => {
  it("renders nothing when closed", () => {
    render(<ContactModal open={false} onClose={() => {}} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  it("asks for a topic and a message only: no name or email fields", () => {
    render(<ContactModal open onClose={() => {}} />);
    expect(screen.getByRole("dialog", { name: "Contact Us" })).toBeInTheDocument();
    const group = screen.getByRole("radiogroup", { name: "Topic" });
    expect(group).toBeInTheDocument();
    expect(screen.getAllByRole("radio").map((r) => (r as HTMLInputElement).labels?.[0].textContent)).toEqual([
      "Invite us to your cafe", "Recommend a cafe", "Feedback on the site",
    ]);
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    expect(document.querySelector('input[type="email"], input[name*="name" i], input[name*="email" i]')).toBeNull();
    expect(screen.getByText("Want a reply? Add your Instagram handle or email here (optional).")).toBeInTheDocument();
  });
  it("requires a topic and a non-blank message before sending", async () => {
    render(<ContactModal open onClose={() => {}} />);
    await send();
    expect(screen.getByRole("alert")).toHaveTextContent(/topic/i);
    await userEvent.click(screen.getByRole("radio", { name: "Feedback on the site" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Message" }), "   ");
    await send();
    expect(screen.getByRole("alert")).toHaveTextContent(/message/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("posts the topic and message and shows a confirmation", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ status: "pending" }), { status: 201 }));
    const onClose = vi.fn();
    render(<ContactModal open onClose={onClose} />);
    await userEvent.click(screen.getByRole("radio", { name: "Recommend a cafe" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Message" }), "Try Kape ni Juan in Cubao!");
    await send();
    expect(await screen.findByText("Thanks! Your message was sent to Nik & Zel.")).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/messages");
    expect(JSON.parse(init.body)).toEqual({ topic: "recommend", body: "Try Kape ni Juan in Cubao!" });
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalled();
  });
  it("asks the visitor to wait when rate limited, keeping their message", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 429 }));
    render(<ContactModal open onClose={() => {}} />);
    await userEvent.click(screen.getByRole("radio", { name: "Invite us to your cafe" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Message" }), "Come visit!");
    await send();
    expect(await screen.findByRole("alert")).toHaveTextContent(/wait/i);
    expect(screen.getByRole("textbox", { name: "Message" })).toHaveValue("Come visit!");
  });
  it("shows a friendly error when the network fails", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));
    render(<ContactModal open onClose={() => {}} />);
    await userEvent.click(screen.getByRole("radio", { name: "Feedback on the site" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Message" }), "Hi");
    await send();
    expect(await screen.findByRole("alert")).toHaveTextContent(/try again/i);
  });
  it("does not send twice on a fast double click", async () => {
    let resolve!: (r: Response) => void;
    fetchMock.mockReturnValue(new Promise<Response>((r) => (resolve = r)));
    render(<ContactModal open onClose={() => {}} />);
    await userEvent.click(screen.getByRole("radio", { name: "Feedback on the site" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Message" }), "Hi");
    const button = screen.getByRole("button", { name: "Send" });
    await userEvent.click(button);
    await userEvent.click(button);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    resolve(new Response("{}", { status: 201 }));
    await waitFor(() => expect(screen.getByText(/was sent/)).toBeInTheDocument());
  });
});

describe("Contact Us from the landing page", () => {
  it("opens from the top nav button", async () => {
    render(<LandingShell cafes={[makeCafe()]} mapsApiKey="" />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Contact Us/ }));
    expect(screen.getByRole("dialog", { name: "Contact Us" })).toBeInTheDocument();
  });
});
