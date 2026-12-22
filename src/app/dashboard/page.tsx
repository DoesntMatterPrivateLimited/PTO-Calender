import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/src/lib/auth";
import { db } from "@/src/prisma/db";
import CreateOrganizationForm from "@/src/components/organization/create-organization-form";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/");

  const memberships = await db.orm.public.OrganizationMember
    .where({ userId: session.user.id })
    .include("organization", (organization) => organization.select("id", "name", "slug"))
    .all();
  const organizations = memberships.flatMap(({ organization, role }) => organization ? [{ organization, role }] : []);

  return (
    <main className="workspace-page">
      <header className="workspace-header">
        <Link className="wordmark" href="/"><span className="wordmark-icon">d</span> daymark</Link>
        <span>{session.user.name ?? session.user.email}</span>
      </header>
      <section className="workspace-content">
        <div className="workspace-heading">
          <div><p className="eyebrow">YOUR WORKSPACE</p><h1>Organizations</h1><p className="workspace-muted">Choose an organization to view its members.</p></div>
          <CreateOrganizationForm />
        </div>
        {organizations.length ? (
          <div className="organization-list">
            {organizations.map(({ organization, role }) => (
              <Link className="organization-card" href={`/dashboard/organizations/${organization.id}`} key={organization.id}>
                <span className="organization-mark">{organization.name.slice(0, 1).toUpperCase()}</span>
                <span className="organization-card-copy"><strong>{organization.name}</strong><small>{organization.slug}</small></span>
                <span className="role-pill">{role}</span><span className="organization-arrow" aria-hidden="true">↗</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-organizations"><h2>No organizations yet</h2><p>Create an organization to get started. You’ll be its admin.</p></div>
        )}
      </section>
    </main>
  );
}
