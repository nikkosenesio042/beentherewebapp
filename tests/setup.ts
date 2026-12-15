import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// Next-only modules that throw outside the Next runtime.
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn(), revalidateTag: vi.fn(), updateTag: vi.fn() }));
