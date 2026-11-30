import { neon } from "@neondatabase/serverless";
const sql = neon(process.env.DATABASE_URL);
import { checkPassword, makeSessionToken, SESSION_COOKIE, COOKIE_OPTS } from "@/lib/auth";
import { verifyRecaptcha } from "@/lib/recaptcha";

export async function POST(req) {
  const { email, password, captchaToken } = await req.json();
  if (!(await verifyRecaptcha(captchaToken))) {
    return Response.json({ error: "reCAPTCHA failed" }, { status: 400 });
  }

  const rows = await sql`SELECT id, password_hash, email_verified FROM users WHERE email = ${email}`;
  const user = rows[0];
  if (!user?.password_hash || !(await checkPassword(password, user.password_hash))) {
    return Response.json({ error: "Wrong email or password" }, { status: 401 });
  }
  if (!user.email_verified) {
    return Response.json({ error: "Verify your email first" }, { status: 403 });
  }

  const token = await makeSessionToken(user.id);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": `${SESSION_COOKIE}=${token}; ${COOKIE_OPTS}`,
    },
  });
}
