"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export default function CreateOrganizationForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function createOrganization(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/organization", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not create organization.");
      router.push(`/dashboard/organizations/${result.organization.id}`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create organization.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="create-organization-form" onSubmit={createOrganization}>
      <label className="sr-only" htmlFor="organization-name">Organization name</label>
      <input id="organization-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Organization name" maxLength={100} required />
      <button className="button button-lime" disabled={pending}>{pending ? "Creating…" : "Create organization"}</button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  );
}
