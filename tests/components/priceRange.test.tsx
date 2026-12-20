import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PriceRange } from "@/components/filters/PriceRange";
import { LAST_STOP } from "@/lib/filters";

const setup = (from: number, to: number) => {
  const onChange = vi.fn();
  render(<PriceRange from={from} to={to} onChange={onChange} />);
  return { onChange, min: screen.getByLabelText("Minimum price per person"), max: screen.getByLabelText("Maximum price per person") };
};

describe("PriceRange", () => {
  it("shows the chosen range, with a plus on the open top end", () => {
    setup(3, LAST_STOP);
    expect(screen.getByText("₱ 300.00 - ₱ 4,000.00+")).toBeInTheDocument();
  });
  it("moves each handle freely inside the bar", () => {
    const { onChange, min, max } = setup(5, 10);
    fireEvent.change(min, { target: { value: "7" } });
    expect(onChange).toHaveBeenLastCalledWith(7, 10);
    fireEvent.change(max, { target: { value: "20" } });
    expect(onChange).toHaveBeenLastCalledWith(5, 20);
  });
  it("never lets the two handles sit on the same stop (one would be impossible to grab)", () => {
    const { onChange, min, max } = setup(5, 10);
    fireEvent.change(min, { target: { value: "25" } });
    expect(onChange).toHaveBeenLastCalledWith(9, 10); // stops one step short of the other handle
    fireEvent.change(max, { target: { value: "1" } });
    expect(onChange).toHaveBeenLastCalledWith(5, 6);
  });
  it("keeps the gap at the very ends too", () => {
    const top = setup(28, LAST_STOP);
    fireEvent.change(top.min, { target: { value: String(LAST_STOP) } });
    expect(top.onChange).toHaveBeenLastCalledWith(LAST_STOP - 1, LAST_STOP);
  });
});
