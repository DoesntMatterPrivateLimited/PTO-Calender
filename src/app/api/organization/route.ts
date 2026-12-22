import { getServerSession } from "next-auth";
import { authOptions } from "@/src/lib/auth";
import { db } from "@/src/prisma/db";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return Response.json({ error: "Sign in required." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Provide a valid JSON body." }, { status: 400 });
  }
  const name = typeof body === "object" && body !== null && "name" in body && typeof body.name === "string"
    ? body.name.trim()
    : "";
  if (name.length < 2 || name.length > 100) {
    return Response.json({ error: "Organization name must be between 2 and 100 characters." }, { status: 400 });
  }

  const baseSlug = name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70) || "organization";
  let slug = baseSlug;
  for (let suffix = 2; await db.orm.public.Organization.where({ slug }).first(); suffix += 1) {
    slug = `${baseSlug}-${suffix}`;
  }

  const organization = await db.transaction(async (tx) => {
    const created = await tx.orm.public.Organization.create({ name, slug });
    await tx.orm.public.OrganizationMember.create({
      organizationId: created.id,
      userId: session.user.id,
      role: "Admin",
    });
    return created;
  });

  return Response.json({ organization: { ...organization, role: "Admin" } }, { status: 201 });
}
