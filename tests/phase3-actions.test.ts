import { it, expect, vi, beforeEach } from "vitest";
const state = vi.hoisted(() => ({
  access: vi.fn(),
  identity: vi.fn(),
  admin: vi.fn(),
  rpc: vi.fn(),
  revalidate: vi.fn(),
}));
vi.mock("../src/lib/server/portal", () => ({
  requireShowroom: state.access,
  requirePortalIdentity: state.identity,
}));
vi.mock("../src/lib/server/authorization", () => ({
  requireAdmin: state.admin,
}));
vi.mock("next/cache", () => ({ revalidatePath: state.revalidate }));
import { portalAction } from "../src/app/dashboard/showroom/actions";
import { managePortalAccess } from "../src/app/admin/portal/actions";
const id = "10000000-0000-4000-8000-000000000001";
beforeEach(() => {
  vi.resetAllMocks();
  state.rpc.mockResolvedValue({ error: null });
  state.access.mockResolvedValue({ db: { rpc: state.rpc }, showroom: id });
  state.identity.mockResolvedValue({ db: { rpc: state.rpc } });
  state.admin.mockResolvedValue({ db: { rpc: state.rpc } });
});
it("requires server membership before any tenant write", async () => {
  state.access.mockRejectedValue(new Error());
  const result = await portalAction("profile", new FormData());
  expect(result.ok).toBe(false);
  expect(state.rpc).not.toHaveBeenCalled();
});
it("requires server owner permission for profile writes", async () => {
  state.access.mockRejectedValue(new Error());
  const form = new FormData();
  form.set("showroom", id);
  await portalAction("profile", form);
  expect(state.access).toHaveBeenCalledWith(id, true);
});
it("claims only through authenticated identity and named invitation", async () => {
  const form = new FormData();
  form.set("id", id);
  expect((await portalAction("accept", form)).ok).toBe(true);
  expect(state.identity).toHaveBeenCalled();
  expect(state.rpc).toHaveBeenCalledWith("accept_showroom_invitation", {
    p_id: id,
  });
});
it("reports expired/forged invitations as not saved", async () => {
  state.rpc.mockResolvedValue({ error: { message: "unavailable" } });
  const form = new FormData();
  form.set("id", id);
  expect((await portalAction("accept", form)).ok).toBe(false);
});
it("requires administrator server guard before inviting", async () => {
  state.admin.mockRejectedValue(new Error());
  expect((await managePortalAccess("invite", new FormData())).ok).toBe(false);
  expect(state.rpc).not.toHaveBeenCalled();
});
it("invites existing accounts without pretending an email was sent", async () => {
  const form = new FormData();
  form.set("showroom", id);
  form.set("profile", id);
  form.set("role", "staff");
  const r = await managePortalAccess("invite", form);
  expect(r.ok).toBe(true);
  expect(r.message).toContain("no email has been sent");
});
it("rejects attempts to invite an administrator role", async () => {
  const form = new FormData();
  form.set("showroom", id);
  form.set("profile", id);
  form.set("role", "Administrator");
  expect((await managePortalAccess("invite", form)).ok).toBe(false);
  expect(state.rpc).not.toHaveBeenCalled();
});
it("rejects arbitrary action names", async () => {
  expect((await portalAction("delete-all", new FormData())).ok).toBe(false);
  expect(state.rpc).not.toHaveBeenCalled();
});
