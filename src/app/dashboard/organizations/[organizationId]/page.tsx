import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/src/lib/auth";
import { db } from "@/src/prisma/db";
import OrganizationMembers from "@/src/components/organization/organization-members";

export default async function OrganizationPage({ params }: { params: Promise<{ organizationId: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/");
  const { organizationId } = await params;
  const membership = await db.orm.public.OrganizationMember.first({ organizationId, userId: session.user.id });
  if (!membership) notFound();

  const organization = await db.orm.public.Organization.whereUnique({ id: organizationId }).first();
  if (!organization) notFound();
  const members = await db.orm.public.OrganizationMember
    .where({ organizationId })
    .include("user", (user) => user.select("id", "name", "email", "image"))
    .all();
  const visibleMembers = members.flatMap(({ userId, role, managerUserId, user }) =>
    user ? [{ userId, role, managerUserId, user }] : [],
  );

  return (
    <main className="workspace-page">
      <header className="workspace-header">
        <Link className="wordmark" href="/"><span className="wordmark-icon">d</span> daymark</Link>
        <Link className="quiet-link" href="/dashboard">All organizations</Link>
      </header>
      <section className="workspace-content">
        <div className="workspace-heading organization-detail-heading">
          <div><p className="eyebrow">ORGANIZATION</p><h1>{organization.name}</h1><p className="workspace-muted">{members.length} {members.length === 1 ? "member" : "members"}</p></div>
          <span className="role-pill">Your role: {membership.role}</span>
        </div>
        <OrganizationMembers
          organizationId={organization.id}
          currentRole={membership.role}
          initialMembers={visibleMembers}
        />
      </section>
    </main>
  );
}
