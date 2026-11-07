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

export async function demoLoginAction(formData?: FormData) {
  if (!isDemoAccessAllowed("true")) {
    return { error: "Demo access is disabled in production." };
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

  // Rate limiting check per email
  const rlKey = `auth:login:${parsed.data.email.toLowerCase()}`;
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
    parsed.data.email.toLowerCase() === "demo@example.com" ||
    parsed.data.email.toLowerCase() === "demo@personalrecords.local"
  ) {
    return await demoLoginAction();
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) {
      if (
        error.message.includes("fetch failed") ||
        error.message.includes("Failed to fetch") ||
        process.env.NEXT_PUBLIC_SUPABASE_URL === "https://mock.supabase.co"
      ) {
        return {
          error:
            "Live Supabase keys not detected in .env.local yet. Please configure your Supabase URL & Key, or click 'Try Demo Account' below to explore instantly!",
        };
      }
      return { error: error.message };
    }
  } catch (err: any) {
    return {
      error:
        "Database connection error. Configure your Supabase project in .env.local, or click 'Try Demo Account' to preview the app.",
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

  // Rate limiting check per email
  const rlKey = `auth:register:${parsed.data.email.toLowerCase()}`;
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
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: {
          timezone: parsed.data.timezone,
          currency: parsed.data.currency,
          week_start_day: 1,
        },
      },
    });

    if (error) {
      if (
        error.message.includes("fetch failed") ||
        process.env.NEXT_PUBLIC_SUPABASE_URL === "https://mock.supabase.co"
      ) {
        return {
          error:
            "Live Supabase keys not detected in .env.local yet. Please add your Supabase credentials or use 'Try Demo Account' on the login page.",
        };
      }
      return { error: error.message };
    }

    // If Supabase has email confirmation enabled, data.session might be null
    if (!data.session) {
      return {
        message:
          "Account created! Please check your email to confirm your registration.",
      };
    }
  } catch (err: any) {
    return {
      error:
        "Unable to reach Supabase backend. Please check your .env.local credentials.",
    };
  }

  revalidatePath("/", "layout");
  redirect("/today");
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
