import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/src/lib/auth";
import { db } from "@/src/prisma/db";
import {
  calculateLeaveDays,
  canCancelLeaveRequest,
  canReviewLeaveRequest,
  currentMonthString,
  todayDateString,
} from "@/src/lib/leave";
import LeaveWorkspace, {
  type LeaveRequestItem,
} from "@/src/components/leave/leave-workspace";
import OrganizationMembers from "@/src/components/organization/organization-members";

export default async function OrganizationPage({
  params,
}: {
  params: Promise<{ organizationId: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/");
  const { organizationId } = await params;
  const membership = await db.orm.public.OrganizationMember.first({
    organizationId,
    userId: session.user.id,
  });
  if (!membership) notFound();

  const [organization, members, leaveRows] = await Promise.all([
    db.orm.public.Organization.whereUnique({ id: organizationId }).first(),
    db.orm.public.OrganizationMember
      .where({ organizationId })
      .include("user", (user) => user.select("id", "name", "email", "image"))
      .all(),
    db.orm.public.LeaveRequest
      .where({ organizationId })
      .orderBy((r) => r.startDate.desc())
      .all(),
  ]);
  if (!organization) notFound();

  const visibleMembers = members.flatMap(({ userId, role, managerUserId, user }) =>
    user ? [{ userId, role, managerUserId, user }] : [],
  );
  const memberMap = new Map(visibleMembers.map((m) => [m.userId, m]));
  const today = todayDateString();
  const initialMonth = currentMonthString();
  const actorInfo = { userId: membership.userId, role: membership.role };

  const initialRequests: LeaveRequestItem[] = leaveRows.flatMap((row) => {
    const employee = memberMap.get(row.userId);
    if (!employee) return [];

    const isOwner = row.userId === membership.userId;
    const canReview =
      row.status === "Pending" && canReviewLeaveRequest(actorInfo, employee);
    const canView =
      isOwner ||
      row.status === "Approved" ||
      (row.status === "Pending" && canReview);
    if (!canView) return [];

    const reviewer = row.reviewedByUserId
      ? memberMap.get(row.reviewedByUserId) ?? null
      : null;

    return [
      {
        id: row.id,
        organizationId: row.organizationId,
        userId: row.userId,
        type: row.type,
        startDate: row.startDate,
        endDate: row.endDate,
        isHalfDay: row.isHalfDay,
        days: calculateLeaveDays(row.startDate, row.endDate, row.isHalfDay),
        reason: isOwner || canReview ? row.reason : null,
        status: row.status,
        reviewedByUserId: row.reviewedByUserId,
        reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
        reviewNote: isOwner || canReview ? row.reviewNote : null,
        createdAt: row.createdAt.toISOString(),
        employee: {
          userId: employee.userId,
          name: employee.user.name,
          email: employee.user.email,
          image: employee.user.image,
          role: employee.role,
        },
        reviewer: reviewer
          ? { userId: reviewer.userId, name: reviewer.user.name }
          : null,
        canReview,
        canCancel: canCancelLeaveRequest(membership.userId, row, today),
      },
    ];
  });

  return (
    <main className="workspace-page">
      <header className="workspace-header">
        <Link className="wordmark" href="/">
          <span className="wordmark-icon">d</span> daymark
        </Link>
        <Link className="quiet-link" href="/dashboard">
          All organizations
        </Link>
      </header>
      <section className="workspace-content">
        <div className="workspace-heading organization-detail-heading">
          <div>
            <p className="eyebrow">ORGANIZATION</p>
            <h1>{organization.name}</h1>
            <p className="workspace-muted">
              {members.length} {members.length === 1 ? "member" : "members"}
            </p>
          </div>
          <span className="role-pill">Your role: {membership.role}</span>
        </div>

        <LeaveWorkspace
          organizationId={organization.id}
          currentUserId={membership.userId}
          currentRole={membership.role}
          initialMonth={initialMonth}
          today={today}
          initialRequests={initialRequests}
        />

        <div className="members-section-header">
          <p className="eyebrow">TEAM</p>
          <h2>Members</h2>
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
