import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth, getAuthDatabase } from "@/lib/auth";
import { isTrustedMutationRequest, getClientIp, checkPersistentRateLimit } from "@/lib/api-security";
import { ObjectId } from "mongodb";

export async function POST(request: Request) {
  if (!isTrustedMutationRequest(request)) {
    return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
  }

  const clientIp = getClientIp(request);
  try {
    const rateLimit = await checkPersistentRateLimit(`calendar_disconnect:${clientIp}`, 10, 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json({ error: "Too many requests. Please wait a moment." }, { status: 429 });
    }
  } catch {
    // continue if persistent store has a momentary error
  }

  try {
    const requestHeaders = await headers();
    const session = await auth.api.getSession({ headers: requestHeaders });
    if (!session) {
      // If no session exists, it is already disconnected
      return NextResponse.json({ disconnected: true });
    }

    const userId = session.user.id;
    const db = await getAuthDatabase();

    // 1. Revoke Google OAuth access token if present
    try {
      const accounts = await auth.api.listUserAccounts({ headers: requestHeaders });
      const googleAccount = accounts.find((account) => account.providerId === "google");
      if (googleAccount) {
        try {
          const token = await auth.api.getAccessToken({
            body: { accountId: googleAccount.id },
            headers: requestHeaders,
          });
          if (token?.accessToken) {
            await fetch("https://oauth2.googleapis.com/revoke", {
              method: "POST",
              headers: { "Content-Type": "application/x-www-form-urlencoded" },
              body: new URLSearchParams({ token: token.accessToken }),
              signal: AbortSignal.timeout(5_000),
            });
          }
        } catch {
          // Token decryption or fetch error - continue with unlinking
        }

        // Try Better Auth unlinking
        try {
          await auth.api.unlinkAccount({
            body: { accountId: googleAccount.id },
            headers: requestHeaders,
          });
        } catch (unlinkErr) {
          console.warn("[Disconnect] Better Auth unlinkAccount skipped or failed:", unlinkErr);
        }
      }
    } catch {
      // listUserAccounts failed - continue to direct DB cleanup
    }

    // 2. Ensure Google account record is unlinked in MongoDB
    try {
      const userObjId = ObjectId.isValid(userId) ? new ObjectId(userId) : null;
      await db.collection("account").deleteMany({
        $or: [
          { userId: userId },
          ...(userObjId ? [{ userId: userObjId }] : []),
        ],
        providerId: "google",
      });
    } catch (dbErr) {
      console.warn("[Disconnect] Direct DB account cleanup warning:", dbErr);
    }

    return NextResponse.json({ disconnected: true });
  } catch (error) {
    console.error("[Disconnect Route Error]", error);
    return NextResponse.json(
      { error: "The server could not disconnect Google. Check the auth and database setup, then try again." },
      { status: 503 }
    );
  }
}
