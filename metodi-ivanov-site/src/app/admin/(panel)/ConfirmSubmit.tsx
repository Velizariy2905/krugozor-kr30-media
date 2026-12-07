"use client";

/** A submit button that asks for explicit confirmation before running a destructive server action. */
export default function ConfirmSubmit({
  formAction, message, children,
}: { formAction: () => Promise<void>; message: string; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      className="btn btn-danger btn-sm"
      formAction={formAction}
      formNoValidate
      onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}
    >
      {children}
    </button>
  );
}
