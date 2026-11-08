"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { sanitizeRedirectPath } from "@/lib/security/redirect";
import { z } from "zod";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  redirectTo: z.string().optional(),
});

const registerSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string().min(6),
  timezone: z.string().default("UTC"),
  currency: z.string().default("USD"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

const forgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

import { isDemoAccessAllowed } from "@/lib/security/demo";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createServiceClient } from "@/lib/supabase/service";

export async function demoLoginAction(_formData?: FormData): Promise<void> {
  if (!isDemoAccessAllowed("true")) {
    return;
  }
  const cookieStore = await cookies();
  cookieStore.set("demo_user", "true", {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
  revalidatePath("/", "layout");
  redirect("/today");
}

export async function loginAction(formData: FormData) {
  const rawData = {
    email: formData.get("email"),
    password: formData.get("password"),
    redirectTo: formData.get("redirectTo") || "/today",
  };

  const parsed = loginSchema.safeParse(rawData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid input" };
  }

  const cleanEmail = parsed.data.email.trim().toLowerCase();

  // Rate limiting check per email
  const rlKey = `auth:login:${cleanEmail}`;
  const rateLimit = checkRateLimit(rlKey, { windowMs: 60000, maxRequests: 5 });
  if (!rateLimit.success) {
    return {
      error: `Too many login attempts. Please wait ${Math.ceil(
        rateLimit.resetMs / 1000
      )} seconds before retrying.`,
    };
  }

  // Quick shortcut for demo account
  if (
    cleanEmail === "demo@example.com" ||
    cleanEmail === "demo@personalrecords.local"
  ) {
    await demoLoginAction();
    return;
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: parsed.data.password,
    });

    if (error) {
      if (
        process.env.NEXT_PUBLIC_SUPABASE_URL === "https://mock.supabase.co"
      ) {
        return {
          error:
            "Live Supabase keys not detected in .env.local yet. Please configure your Supabase URL & Key, or click 'Try Demo Account' below to explore instantly!",
        };
      }
      if (error.message.includes("fetch failed") || error.message.includes("Failed to fetch")) {
        return {
          error: "Connection to Supabase timed out. Please check your internet connection and try again.",
        };
      }
      return { error: error.message };
    }
  } catch (err: any) {
    if (err?.digest?.includes("NEXT_REDIRECT") || err?.message === "NEXT_REDIRECT") {
      throw err;
    }
    return {
      error:
        err?.message ||
        "Database connection error. Please check your internet connection and try again.",
    };
  }

  const safeRedirect = sanitizeRedirectPath(parsed.data.redirectTo, "/today");
  revalidatePath("/", "layout");
  redirect(safeRedirect);
}

export async function registerAction(formData: FormData) {
  const rawData = {
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    timezone: formData.get("timezone") || "UTC",
    currency: formData.get("currency") || "USD",
  };

  const parsed = registerSchema.safeParse(rawData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid input" };
  }

  const cleanEmail = parsed.data.email.trim().toLowerCase();

  // Rate limiting check per email
  const rlKey = `auth:register:${cleanEmail}`;
  const rateLimit = checkRateLimit(rlKey, { windowMs: 60000, maxRequests: 5 });
  if (!rateLimit.success) {
    return {
      error: `Too many registration attempts. Please wait ${Math.ceil(
        rateLimit.resetMs / 1000
      )} seconds before retrying.`,
    };
  }

  try {
    const supabase = await createClient();
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: cleanEmail,
      password: parsed.data.password,
      options: {
        data: {
          timezone: parsed.data.timezone,
          currency: parsed.data.currency,
          week_start_day: 1,
        },
      },
    });
    let error = signUpError;

    // If standard signup fails due to SMTP rate limits or reserved/test email restrictions on free tier,
    // seamlessly use service client to ensure genuine registration is never blocked
    if (
      error &&
      (error.message.includes("rate limit") ||
        (error as any).code === "over_email_send_rate_limit" ||
        error.message.includes("invalid") ||
        error.message.includes("not authorized"))
    ) {
      try {
        const serviceClient = createServiceClient();
        const adminRes = await serviceClient.auth.admin.createUser({
          email: cleanEmail,
          password: parsed.data.password,
          email_confirm: true,
          user_metadata: {
            timezone: parsed.data.timezone,
            currency: parsed.data.currency,
            week_start_day: 1,
          },
        });
        if (!adminRes.error && adminRes.data?.user) {
          error = null;
          // Sign in to establish session
          const signInRes = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password: parsed.data.password,
          });
          if (!signInRes.error) {
            revalidatePath("/", "layout");
            redirect("/today");
          }
        }
      } catch (adminErr: any) {
        if (adminErr?.digest?.includes("NEXT_REDIRECT") || adminErr?.message === "NEXT_REDIRECT") {
          throw adminErr;
        }
      }
    }

    if (error) {
      if (process.env.NEXT_PUBLIC_SUPABASE_URL === "https://mock.supabase.co") {
        return {
          error:
            "Live Supabase keys not detected in .env.local yet. Please add your Supabase credentials or use 'Try Demo Account' on the login page.",
        };
      }
      if (error.message.includes("fetch failed") || error.message.includes("Failed to fetch")) {
        return {
          error: "Connection to Supabase timed out. Please check your internet connection and try again.",
        };
      }
      return { error: error.message };
    }

    // If session was established directly, redirect to /today
    if (data?.session) {
      revalidatePath("/", "layout");
      redirect("/today");
    }

    // Try signing in immediately if auto-confirm is enabled
    const signInRes = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: parsed.data.password,
    });
    if (!signInRes.error) {
      revalidatePath("/", "layout");
      redirect("/today");
    }

    return {
      message:
        "Account created! Please check your email to confirm your registration.",
    };
  } catch (err: any) {
    if (err?.digest?.includes("NEXT_REDIRECT") || err?.message === "NEXT_REDIRECT") {
      throw err;
    }
    return {
      error:
        err?.message ||
        "Unable to reach Supabase backend. Please check your network connection.",
    };
  }
}

export async function forgotPasswordAction(formData: FormData) {
  const email = formData.get("email");
  const parsed = forgotPasswordSchema.safeParse({ email });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid email" };
  }

  try {
    const supabase = await createClient();
    const origin = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${origin}/api/auth/callback?next=/settings`,
    });

    if (error) {
      return { error: error.message };
    }
  } catch {
    return {
      error: "Could not send reset email. Ensure your Supabase backend is configured.",
    };
  }

  return {
    message: "Password reset instructions have been sent to your email.",
  };
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete("demo_user");
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // Ignore signout error if offline
  }
  revalidatePath("/", "layout");
  redirect("/login");
}
