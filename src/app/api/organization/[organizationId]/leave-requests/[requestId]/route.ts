import { getServerSession } from "next-auth";
import { authOptions } from "@/src/lib/auth";
import { db } from "@/src/prisma/db";
import {
  calculateLeaveDays,
  canCancelLeaveRequest,
  canReviewLeaveRequest,
} from "@/src/lib/leave";

type RouteParams = {
  params: Promise<{ organizationId: string; requestId: string }>;
};

export async function PATCH(request: Request, { params }: RouteParams) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }

  const { organizationId, requestId } = await params;
  const actor = await db.orm.public.OrganizationMember
    .where({ organizationId, userId: session.user.id })
    .include("user", (u) => u.select("id", "name"))
    .first();
  if (!actor || !actor.user) {
    return Response.json({ error: "Organization not found." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Provide a valid JSON body." },
      { status: 400 },
    );
  }

  if (typeof body !== "object" || body === null) {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const data = body as Record<string, unknown>;
  const action = data.action;
  if (action !== "approve" && action !== "reject" && action !== "cancel") {
    return Response.json(
      { error: "Action must be approve, reject, or cancel." },
      { status: 400 },
    );
  }

  let reviewNote: string | null = null;
  if (data.reviewNote !== undefined && data.reviewNote !== null) {
    if (typeof data.reviewNote !== "string") {
      return Response.json(
        { error: "Review note must be text." },
        { status: 400 },
      );
    }
    const trimmed = data.reviewNote.trim();
    if (trimmed.length > 500) {
      return Response.json(
        { error: "Review note must be 500 characters or fewer." },
        { status: 400 },
      );
    }
    reviewNote = trimmed.length > 0 ? trimmed : null;
  }

  const leaveRequest = await db.orm.public.LeaveRequest.first({
    id: requestId,
  });
  if (!leaveRequest || leaveRequest.organizationId !== organizationId) {
    return Response.json({ error: "Leave request not found." }, { status: 404 });
  }

  const targetMember = await db.orm.public.OrganizationMember
    .where({ organizationId, userId: leaveRequest.userId })
    .include("user", (u) => u.select("id", "name", "email", "image"))
    .first();
  if (!targetMember || !targetMember.user) {
    return Response.json({ error: "Employee not found." }, { status: 404 });
  }

  if (action === "cancel") {
    if (leaveRequest.userId !== actor.userId) {
      return Response.json(
        { error: "You can only cancel your own leave requests." },
        { status: 403 },
      );
    }
    if (!canCancelLeaveRequest(actor.userId, leaveRequest)) {
      return Response.json(
        { error: "This leave request can no longer be cancelled." },
        { status: 409 },
      );
    }

    const updated = await db.orm.public.LeaveRequest
      .where({ id: requestId, organizationId })
      .updateFirst({ status: "Cancelled" });
    if (!updated) {
      return Response.json({ error: "Leave request not found." }, { status: 404 });
    }

    return Response.json({
      request: {
        id: updated.id,
        organizationId: updated.organizationId,
        userId: updated.userId,
        type: updated.type,
        startDate: updated.startDate,
        endDate: updated.endDate,
        isHalfDay: updated.isHalfDay,
        days: calculateLeaveDays(
          updated.startDate,
          updated.endDate,
          updated.isHalfDay,
        ),
        reason: updated.reason,
        status: updated.status,
        reviewedByUserId: updated.reviewedByUserId,
        reviewedAt: updated.reviewedAt ? updated.reviewedAt.toISOString() : null,
        reviewNote: updated.reviewNote,
        createdAt: updated.createdAt.toISOString(),
        employee: {
          userId: targetMember.userId,
          name: targetMember.user.name,
          email: targetMember.user.email,
          image: targetMember.user.image,
          role: targetMember.role,
        },
        reviewer: null,
        canReview: false,
        canCancel: false,
      },
    });
  }

  // approve or reject
  if (
    !canReviewLeaveRequest(
      { userId: actor.userId, role: actor.role },
      { userId: targetMember.userId, managerUserId: targetMember.managerUserId },
    )
  ) {
    return Response.json(
      { error: "You do not have permission to review this leave request." },
      { status: 403 },
    );
  }
  if (leaveRequest.status !== "Pending") {
    return Response.json(
      { error: "Only pending leave requests can be approved or rejected." },
      { status: 409 },
    );
  }

  const nextStatus = action === "approve" ? "Approved" : "Rejected";
  const updated = await db.orm.public.LeaveRequest
    .where({ id: requestId, organizationId })
    .updateFirst({
      status: nextStatus,
      reviewedByUserId: actor.userId,
      reviewedAt: new Date(),
      reviewNote,
    });
  if (!updated) {
    return Response.json({ error: "Leave request not found." }, { status: 404 });
  }

  return Response.json({
    request: {
      id: updated.id,
      organizationId: updated.organizationId,
      userId: updated.userId,
      type: updated.type,
      startDate: updated.startDate,
      endDate: updated.endDate,
      isHalfDay: updated.isHalfDay,
      days: calculateLeaveDays(
        updated.startDate,
        updated.endDate,
        updated.isHalfDay,
      ),
      reason: updated.reason,
      status: updated.status,
      reviewedByUserId: updated.reviewedByUserId,
      reviewedAt: updated.reviewedAt ? updated.reviewedAt.toISOString() : null,
      reviewNote: updated.reviewNote,
      createdAt: updated.createdAt.toISOString(),
      employee: {
        userId: targetMember.userId,
        name: targetMember.user.name,
        email: targetMember.user.email,
        image: targetMember.user.image,
        role: targetMember.role,
      },
      reviewer: { userId: actor.userId, name: actor.user.name },
      canReview: false,
      canCancel: canCancelLeaveRequest(actor.userId, updated),
    },
  });
}
