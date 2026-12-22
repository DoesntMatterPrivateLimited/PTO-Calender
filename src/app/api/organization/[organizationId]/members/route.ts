import { getServerSession } from "next-auth";
import { authOptions } from "@/src/lib/auth";
import { db } from "@/src/prisma/db";

type RouteParams = { params: Promise<{ organizationId: string }> };

async function getMembership(organizationId: string, userId: string) {
  return db.orm.public.OrganizationMember.first({ organizationId, userId });
}

export async function POST(request: Request, { params }: RouteParams) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id)
    return Response.json({ error: "Sign in required." }, { status: 401 });
  const { organizationId } = await params;
  const actor = await getMembership(organizationId, session.user.id);
  if (!actor)
    return Response.json({ error: "Organization not found." }, { status: 404 });
  if (actor.role !== "Admin" && actor.role !== "Manager") {
    return Response.json(
      { error: "Only organization admins and managers can add members." },
      { status: 403 },
    );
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
  const email =
    typeof body === "object" &&
    body !== null &&
    "email" in body &&
    typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json(
      { error: "Enter the email address of an existing user." },
      { status: 400 },
    );
  }

  const user = await db.orm.public.User.where({ email }).first();
  if (!user || !user.active)
    return Response.json(
      { error: "No active user exists with that email." },
      { status: 404 },
    );
  const existing = await getMembership(organizationId, user.id);
  if (existing)
    return Response.json(
      { error: "That user is already a member." },
      { status: 409 },
    );

  const member = await db.orm.public.OrganizationMember.create({
    organizationId,
    userId: user.id,
    role: "Employee",
    managerUserId: actor.role === "Manager" ? session.user.id : null,
  });
  return Response.json(
    {
      member: {
        userId: user.id,
        role: member.role,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
        },
      },
    },
    { status: 201 },
  );
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id)
    return Response.json({ error: "Sign in required." }, { status: 401 });
  const { organizationId } = await params;
  const actor = await getMembership(organizationId, session.user.id);
  if (!actor)
    return Response.json({ error: "Organization not found." }, { status: 404 });
  if (actor.role !== "Admin")
    return Response.json(
      { error: "Only an organization admin can promote a member." },
      { status: 403 },
    );

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Provide a valid JSON body." },
      { status: 400 },
    );
  }
  const userId =
    typeof body === "object" &&
    body !== null &&
    "userId" in body &&
    typeof body.userId === "string"
      ? body.userId
      : "";
  if (!userId || userId === session.user.id) {
    return Response.json(
      { error: "Choose another employee to promote." },
      { status: 400 },
    );
  }
  const target = await getMembership(organizationId, userId);
  if (!target)
    return Response.json(
      { error: "That user is not a member of this organization." },
      { status: 404 },
    );
  if (target.role !== "Employee")
    return Response.json(
      { error: "Only employees can be promoted to manager." },
      { status: 409 },
    );

  await db.orm.public.OrganizationMember.where({
    organizationId,
    userId,
  }).updateFirst({
    role: "Manager",
    managerUserId: null,
  });
  return Response.json({ userId, role: "Manager" });
}
