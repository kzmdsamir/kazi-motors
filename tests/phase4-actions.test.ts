import { it, expect, vi, beforeEach } from "vitest";

const state = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireAdmin: vi.fn(),
  revalidatePath: vi.fn(),
  rpc: vi.fn(),
  getUser: vi.fn(),
}));
vi.mock("../src/lib/supabase/server", () => ({
  createClient: state.createClient,
}));
vi.mock("../src/lib/server/authorization", () => ({
  requireAdmin: state.requireAdmin,
}));
vi.mock("next/cache", () => ({ revalidatePath: state.revalidatePath }));

import { placeAuctionBid } from "../src/app/auctions/actions";
import {
  cancelAuction,
  createAuction,
  rescheduleAuction,
  runAuctionCloser,
} from "../src/app/admin/actions/auctions";

const AUCTION = "50000000-0000-4000-8000-000000000001";
const VEHICLE = "50000000-0000-4000-8000-000000000002";

function bidForm(amount: string) {
  const fd = new FormData();
  fd.set("auction", AUCTION);
  fd.set("amount", amount);
  return fd;
}

beforeEach(() => {
  vi.resetAllMocks();
  state.rpc.mockResolvedValue({ data: null, error: null });
  state.getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
  state.createClient.mockResolvedValue({
    auth: { getUser: state.getUser },
    rpc: state.rpc,
  });
  state.requireAdmin.mockResolvedValue({ db: { rpc: state.rpc } });
});

it("requires a signed-in user before any bid RPC", async () => {
  state.getUser.mockResolvedValue({ data: { user: null } });
  const r = await placeAuctionBid(bidForm("500000"));
  expect(r.ok).toBe(false);
  expect(r.message).toContain("Sign in");
  expect(state.rpc).not.toHaveBeenCalled();
});

it("rejects non-integer or oversized amounts before calling SQL", async () => {
  for (const bad of ["abc", "12.5", "", "12345678901"]) {
    const r = await placeAuctionBid(bidForm(bad));
    expect(r.ok).toBe(false);
  }
  expect(state.rpc).not.toHaveBeenCalled();
});

it("maps SQL minimum-bid rejections to the public minimum", async () => {
  state.rpc.mockResolvedValue({
    data: null,
    error: { message: "bid must be at least 505000" },
  });
  const r = await placeAuctionBid(bidForm("500000"));
  expect(r.ok).toBe(false);
  expect(r.message).toContain("minimum");
  expect(r.message).toContain("5,05,000");
});

it("maps ended/not-live/seller rejections honestly", async () => {
  for (const [msg, expectText] of [
    ["auction has ended", "already ended"],
    ["auction is not live", "not accepting bids"],
    ["cannot bid on your own showroom vehicle", "own lot"],
  ] as const) {
    state.rpc.mockResolvedValue({ data: null, error: { message: msg } });
    const r = await placeAuctionBid(bidForm("999999"));
    expect(r.ok).toBe(false);
    expect(r.message).toContain(expectText);
  }
});

it("revalidates auction pages after a successful bid", async () => {
  const r = await placeAuctionBid(bidForm("500000"));
  expect(r.ok).toBe(true);
  expect(state.rpc).toHaveBeenCalledWith("place_bid", {
    p_auction_id: AUCTION,
    p_amount: 500000,
  });
  expect(state.revalidatePath).toHaveBeenCalledWith("/auctions");
  expect(state.revalidatePath).toHaveBeenCalledWith(`/auctions/${AUCTION}`);
});

it("reports an unconfigured database without claiming a bid", async () => {
  state.createClient.mockResolvedValue(null);
  const r = await placeAuctionBid(bidForm("500000"));
  expect(r.ok).toBe(false);
  expect(r.message).toContain("not configured");
  expect(state.rpc).not.toHaveBeenCalled();
});

it("requires admin before any auction management RPC", async () => {
  state.requireAdmin.mockRejectedValue(new Error("Forbidden"));
  const fd = new FormData();
  expect((await createAuction(fd)).ok).toBe(false);
  expect((await cancelAuction(fd)).ok).toBe(false);
  expect((await rescheduleAuction(fd)).ok).toBe(false);
  expect((await runAuctionCloser()).ok).toBe(false);
  expect(state.rpc).not.toHaveBeenCalled();
});

it("rejects malformed schedules and amounts before calling SQL", async () => {
  const fd = new FormData();
  fd.set("vehicle", VEHICLE);
  fd.set("starting", "500000");
  fd.set("reserve", "");
  fd.set("min_increment", "");
  fd.set("starts_at", "not-a-date");
  fd.set("ends_at", "2026-12-12T10:00");
  expect((await createAuction(fd)).ok).toBe(false);
  fd.set("starts_at", "2026-12-11T10:00");
  fd.set("starting", "0");
  expect((await createAuction(fd)).ok).toBe(false);
  expect(state.rpc).not.toHaveBeenCalled();
});

it("converts Dhaka wall time to UTC instants for the admin RPC", async () => {
  const fd = new FormData();
  fd.set("vehicle", VEHICLE);
  fd.set("starting", "500000");
  fd.set("reserve", "700000");
  fd.set("min_increment", "5000");
  fd.set("starts_at", "2026-12-11T10:00");
  fd.set("ends_at", "2026-12-12T10:00");
  const r = await createAuction(fd);
  expect(r.ok).toBe(true);
  expect(state.rpc).toHaveBeenCalledWith("admin_create_auction", {
    p_vehicle: VEHICLE,
    p_starting: 500000,
    p_reserve: 700000,
    p_min_increment: 5000,
    p_starts_at: "2026-12-11T04:00:00.000Z",
    p_ends_at: "2026-12-12T04:00:00.000Z",
  });
});

it("cancels only with a valid uuid and reports audited success", async () => {
  expect((await cancelAuction(new FormData())).ok).toBe(false);
  const fd = new FormData();
  fd.set("id", AUCTION);
  const r = await cancelAuction(fd);
  expect(r.ok).toBe(true);
  expect(r.message).toContain("audited");
  expect(state.rpc).toHaveBeenCalledWith("admin_cancel_auction", { p_id: AUCTION });
});

it("surfaces honest closer results, including the nothing-due case", async () => {
  state.rpc.mockResolvedValue({
    data: { started: 0, closed: 0, ending_soon: 0, resumed_live: 0 },
    error: null,
  });
  const idle = await runAuctionCloser();
  expect(idle.ok).toBe(true);
  expect(idle.message).toContain("nothing was due");
  state.rpc.mockResolvedValue({
    data: { started: 1, closed: 2, ending_soon: 0, resumed_live: 0 },
    error: null,
  });
  const busy = await runAuctionCloser();
  expect(busy.ok).toBe(true);
  expect(busy.message).toContain("1 started");
  expect(busy.message).toContain("2 closed");
});
