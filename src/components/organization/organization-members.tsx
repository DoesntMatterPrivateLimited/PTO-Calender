"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

type OrganizationRole = "Admin" | "Manager" | "Employee";
type Member = {
  userId: string;
  role: OrganizationRole;
  managerUserId: string | null;
  user: { id: string; name: string; email: string; image: string | null };
};

export default function OrganizationMembers({
  organizationId,
  currentRole,
  initialMembers,
}: {
  organizationId: string;
  currentRole: OrganizationRole;
  initialMembers: Member[];
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [members, setMembers] = useState(initialMembers);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const canAdd = currentRole === "Admin" || currentRole === "Manager";

  async function addMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/organization/${organizationId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not add member.");
      setMembers((current) => [...current, result.member as Member]);
      setEmail("");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not add member.");
    } finally {
      setPending(false);
    }
  }

  async function promote(userId: string) {
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/organization/${organizationId}/members`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not promote member.");
      setMembers((current) => current.map((member) => member.userId === userId ? { ...member, role: "Manager" } : member));
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not promote member.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="members-panel" aria-label="Organization members">
      {canAdd && (
        <form className="add-member-form" onSubmit={addMember}>
          <label htmlFor="member-email">Add an existing user</label>
          <div><input id="member-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" required /><button className="button button-lime" disabled={pending}>{pending ? "Saving…" : "Add member"}</button></div>
          {error && <p className="form-error" role="alert">{error}</p>}
        </form>
      )}
      <div className="member-list">
        {members.map((member) => (
          <article className="member-row" key={member.userId}>
            <span className="member-avatar member-avatar-fallback">{member.user.name.slice(0, 1).toUpperCase()}</span>
            <div className="member-info"><strong>{member.user.name}</strong><span>{member.user.email}</span></div>
            <span className={`role-pill role-${member.role.toLowerCase()}`}>{member.role}</span>
            {currentRole === "Admin" && member.role === "Employee" && <button className="promote-button" disabled={pending} onClick={() => promote(member.userId)}>Promote to manager</button>}
          </article>
        ))}
      </div>
    </section>
  );
}
