import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { db } from "@/src/prisma/db";

const handler = NextAuth({
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google" && user.email) {
        const existingUser = await db.orm.public.User.where({
          email: user.email,
        }).first();

        if (!existingUser) {
          await db.orm.public.User.create({
            name: user.name as string,
            email: user.email,
            authProvider: "Google",
            verified: true,
            image: user.image,
          });
        } else {
          await db.orm.public.User.where({
            email: user.email,
          })
            .where({
              authProvider: "Google",
            })
            .updateFirst({
              name: user.name as string,
              image: user.image,
            });
        }
        const fullUser = await db.orm.public.User.whereUnique({
          email: user.email,
        }).first();
        if (fullUser) {
          user.id = fullUser.id;
        }
      }
      return true;
    },

    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
        token.image = user.image;
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string;
        session.user.email = token.email as string;
        session.user.name = token.name as string;
        session.user.image = token.image as string;
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/signin",
    signOut: "/signin",
  },
});

export { handler as GET, handler as POST };
