import { getServerSession } from "next-auth";
import { authOptions } from "@/src/lib/auth";
import { db } from "@/src/prisma/db";
import {
  LEAVE_TYPES,
  calculateLeaveDays,
  canCancelLeaveRequest,
  canReviewLeaveRequest,
  datesOverlap,
  getMonthBounds,
  isValidDateString,
  isValidMonthString,
  type LeaveType,
} from "@/src/lib/leave";

type RouteParams = { params: Promise<{ organizationId: string }> };

function isLeaveType(value: unknown): value is LeaveType {
  return typeof value === "string" && (LEAVE_TYPES as readonly string[]).includes(value);
}

export async function GET(request: Request, { params }: RouteParams) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }

  const { organizationId } = await params;
  const actor = await db.orm.public.OrganizationMember.first({
    organizationId,
    userId: session.user.id,
  });
  if (!actor) {
    return Response.json({ error: "Organization not found." }, { status: 404 });
  }

  const url = new URL(request.url);
  const monthParam = url.searchParams.get("month");
  if (monthParam !== null && !isValidMonthString(monthParam)) {
    return Response.json(
      { error: "Month must use YYYY-MM format." },
      { status: 400 },
    );
  }
  const monthBounds = monthParam ? getMonthBounds(monthParam) : null;

  const [members, rows] = await Promise.all([
    db.orm.public.OrganizationMember
      .where({ organizationId })
      .include("user", (u) => u.select("id", "name", "email", "image"))
      .all(),
    db.orm.public.LeaveRequest
      .where({ organizationId })
      .orderBy((r) => r.startDate.desc())
      .all(),
  ]);

  const memberMap = new Map(
    members.flatMap((m) =>
      m.user
        ? [
            [
              m.userId,
              {
                userId: m.userId,
                role: m.role,
                managerUserId: m.managerUserId,
                name: m.user.name,
                email: m.user.email,
                image: m.user.image,
              },
            ] as const,
          ]
        : [],
    ),
  );

  const actorInfo = { userId: actor.userId, role: actor.role };
  const requests = rows.flatMap((row) => {
    const employee = memberMap.get(row.userId);
    if (!employee) return [];

    const isOwner = row.userId === actor.userId;
    const canReview =
      row.status === "Pending" && canReviewLeaveRequest(actorInfo, employee);

    const canView =
      isOwner ||
      row.status === "Approved" ||
      (row.status === "Pending" && canReview);
    if (!canView) return [];

    if (
      monthBounds &&
      !isOwner &&
      !datesOverlap(
        row.startDate,
        row.endDate,
        monthBounds.firstDate,
        monthBounds.lastDate,
      )
    ) {
      return [];
    }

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
          name: employee.name,
          email: employee.email,
          image: employee.image,
          role: employee.role,
        },
        reviewer: reviewer
          ? { userId: reviewer.userId, name: reviewer.name }
          : null,
        canReview,
        canCancel: canCancelLeaveRequest(actor.userId, row),
      },
    ];
  });

  return Response.json({ requests });
}

export async function POST(request: Request, { params }: RouteParams) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }

  const { organizationId } = await params;
  const actor = await db.orm.public.OrganizationMember
    .where({ organizationId, userId: session.user.id })
    .include("user", (u) => u.select("id", "name", "email", "image"))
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
  const type = isLeaveType(data.type) ? data.type : null;
  const startDate = isValidDateString(data.startDate) ? data.startDate : null;
  const isHalfDay = Boolean(data.isHalfDay);
  const endDate = isHalfDay
    ? startDate
    : isValidDateString(data.endDate)
      ? data.endDate
      : null;

  if (!type) {
    return Response.json(
      { error: `Leave type must be one of: ${LEAVE_TYPES.join(", ")}.` },
      { status: 400 },
    );
  }
  if (!startDate || !endDate) {
    return Response.json(
      { error: "Provide valid start and end dates (YYYY-MM-DD)." },
      { status: 400 },
    );
  }
  if (endDate < startDate) {
    return Response.json(
      { error: "End date cannot be before start date." },
      { status: 400 },
    );
  }
  if (isHalfDay && startDate !== endDate) {
    return Response.json(
      { error: "Half-day leave must be for a single date." },
      { status: 400 },
    );
  }

  const days = calculateLeaveDays(startDate, endDate, isHalfDay);
  if (days <= 0) {
    return Response.json(
      {
        error:
          "Selected dates contain no working days (weekends and holidays are excluded).",
      },
      { status: 400 },
    );
  }

  let reason: string | null = null;
  if (data.reason !== undefined && data.reason !== null) {
    if (typeof data.reason !== "string") {
      return Response.json(
        { error: "Reason must be text." },
        { status: 400 },
      );
    }
    const trimmed = data.reason.trim();
    if (trimmed.length > 500) {
      return Response.json(
        { error: "Reason must be 500 characters or fewer." },
        { status: 400 },
      );
    }
    reason = trimmed.length > 0 ? trimmed : null;
  }

  const existing = await db.orm.public.LeaveRequest
    .where({ organizationId, userId: session.user.id })
    .where((r) => r.status.in(["Pending", "Approved"]))
    .where((r) => r.startDate.lte(endDate))
    .where((r) => r.endDate.gte(startDate))
    .first();
  if (existing) {
    return Response.json(
      {
        error:
          "You already have a pending or approved leave request overlapping those dates.",
      },
      { status: 409 },
    );
  }

  const created = await db.orm.public.LeaveRequest.create({
    organizationId,
    userId: session.user.id,
    type,
    startDate,
    endDate,
    isHalfDay,
    reason,
    status: "Pending",
  });

  return Response.json(
    {
      request: {
        id: created.id,
        organizationId: created.organizationId,
        userId: created.userId,
        type: created.type,
        startDate: created.startDate,
        endDate: created.endDate,
        isHalfDay: created.isHalfDay,
        days,
        reason: created.reason,
        status: created.status,
        reviewedByUserId: null,
        reviewedAt: null,
        reviewNote: null,
        createdAt: created.createdAt.toISOString(),
        employee: {
          userId: actor.userId,
          name: actor.user.name,
          email: actor.user.email,
          image: actor.user.image,
          role: actor.role,
        },
        reviewer: null,
        canReview: canReviewLeaveRequest(
          { userId: actor.userId, role: actor.role },
          { userId: actor.userId, managerUserId: actor.managerUserId },
        ),
        canCancel: true,
      },
    },
    { status: 201 },
  );
}
