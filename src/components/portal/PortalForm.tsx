"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { portalAction } from "@/app/dashboard/showroom/actions";
import { managePortalAccess } from "@/app/admin/portal/actions";
import { CONTENT, type Field } from "@/lib/admin-config";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
export function PortalForm({
  kind,
  showroom,
  record = {},
  admin = false,
}: {
  kind: string;
  showroom?: string;
  record?: Record<string, unknown>;
  admin?: boolean;
}) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [pending, setPending] = useState<FormData | null>(null);
  const router = useRouter();
  const run = async (data: FormData) => {
    setBusy(true);
    try {
      const result = await (admin
        ? managePortalAccess(kind, data)
        : portalAction(kind, data));
      setMessage(result.message);
      if (result.ok) {
        router.refresh();
        if (kind === "vehicle")
          router.replace(`/dashboard/showroom?showroom=${showroom}`);
      }
    } catch {
      setMessage("Not saved. Please retry.");
    } finally {
      setBusy(false);
    }
  };
  const input = "mt-1 w-full rounded border border-subtle bg-canvas p-2";
  const fields: Field[] =
    kind === "vehicle"
      ? (CONTENT.vehicles.fields as Field[])
          .filter((f) => f.key !== "showroom_id")
          .map((f) =>
            f.key === "location"
              ? {
                  ...f,
                  label:
                    "Location — Uttara, Dhaka, Bangladesh only (no street address)",
                }
              : f.key === "status"
                ? { ...f, options: ["draft", "published", "sold", "archived"] }
                : f,
          )
      : kind === "profile"
        ? [
            { key: "name", label: "Showroom name", required: true },
            { key: "hours", label: "Hours" },
            { key: "phone", label: "Private phone — never public" },
            { key: "address", label: "Private exact address — never public" },
          ]
        : kind === "invite"
          ? [
              {
                key: "showroom",
                label: "Existing showroom UUID",
                required: true,
              },
              {
                key: "profile",
                label: "Existing account UUID",
                required: true,
              },
              {
                key: "role",
                label: "Portal permission",
                type: "select",
                options: ["staff", "owner"],
              },
            ]
          : kind === "inquiry"
            ? [
                {
                  key: "status",
                  label: "Workflow",
                  type: "select",
                  options: ["new", "contacted", "viewing", "closed"],
                },
              ]
            : [];
  const label =
    kind === "accept"
      ? "Accept invitation"
      : kind === "revoke-invite"
        ? "Revoke invitation"
        : kind === "revoke-member"
          ? "Revoke access"
          : kind === "invite"
            ? "Review invitation"
            : "Save";
  return (
    <div className="mt-4 rounded border border-subtle bg-surface p-4">
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          if (
            admin ||
            kind === "accept" ||
            (kind === "vehicle" &&
              ["archived", "sold"].includes(String(data.get("status")))) ||
            (kind === "vehicle" &&
              record.status === "published" &&
              data.get("status") !== "published")
          ) {
            setPending(data);
            setMessage("Review and confirm below.");
          } else await run(data);
        }}
      >
        {showroom && <input type="hidden" name="showroom" value={showroom} />}
        <input type="hidden" name="id" value={String(record.id || "")} />
        <input type="hidden" name="_id" value={String(record.id || "")} />
        <input
          type="hidden"
          name="_version"
          value={String(record.updated_at || "")}
        />
        {fields.map((f) => {
          const value =
            f.key === "status" && kind === "inquiry"
              ? record.workflow_status
              : record[f.key];
          const initial = Array.isArray(value)
            ? value.join("\n")
            : f.type === "date" && value
              ? String(value).slice(0, 10)
              : String(value ?? "");
          return (
            <label key={f.key} className="min-w-0 text-sm">
              {f.label}
              {f.type === "checkbox" ? (
                <input
                  className="ml-3"
                  type="checkbox"
                  name={f.key}
                  defaultChecked={value === true}
                />
              ) : f.type === "select" ? (
                <select
                  className={input}
                  name={f.key}
                  defaultValue={initial || f.options?.[0]}
                >
                  {f.options?.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              ) : f.type === "textarea" ? (
                <textarea
                  className={input}
                  name={f.key}
                  required={f.required}
                  maxLength={3000}
                  defaultValue={initial}
                />
              ) : (
                <input
                  className={input}
                  type={f.type || "text"}
                  name={f.key}
                  required={f.required}
                  min={f.type === "number" ? 0 : undefined}
                  maxLength={500}
                  defaultValue={initial}
                />
              )}
            </label>
          );
        })}
        <button
          disabled={busy}
          className="w-fit rounded bg-red-600 px-4 py-2 text-white disabled:opacity-50"
        >
          {busy ? "Working…" : label}
        </button>
        <p role="status" className="text-sm sm:col-span-2">
          {message}
        </p>
      </form>
      {pending && (
        <div className="mt-4">
          <ConfirmDialog
            label={label}
            description="Confirm this audited change. No record will be deleted. Invitations grant access only after the named account accepts."
            onConfirm={async () => {
              await run(pending);
              setPending(null);
            }}
          />
        </div>
      )}
    </div>
  );
}
