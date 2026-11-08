"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { registerAction } from "../actions";

export default function RegisterPage() {
  const { addToast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [detectedTz, setDetectedTz] = React.useState("UTC");

  React.useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) setDetectedTz(tz);
    } catch {
      // Default to UTC
    }
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const formData = new FormData(event.currentTarget);
    formData.set("timezone", detectedTz);

    try {
      const result = await registerAction(formData);
      if (result?.error) {
        setErrorMessage(result.error);
        addToast({ type: "error", title: "Registration failed", message: result.error });
        setIsLoading(false);
      } else if (result?.message) {
        setSuccessMessage(result.message);
        addToast({ type: "info", title: "Check your email", message: result.message });
        setIsLoading(false);
      }
    } catch {
      // Redirect throws Next.js navigation error on success
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12 bg-background">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <Link
            href="/"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-foreground text-background font-bold text-sm tracking-tight mb-2"
          >
            PR
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Create an account
          </h1>
          <p className="text-sm text-muted-foreground">
            Start tracking records with automated daily, weekly, and monthly rollups
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-md bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive font-medium leading-relaxed"
            >
              {errorMessage}
            </div>
          )}

          {successMessage ? (
            <div className="text-center py-4 space-y-3">
              <div className="text-sm text-foreground font-medium">
                {successMessage}
              </div>
              <Link href="/login">
                <Button variant="outline" className="w-full mt-2">
                  Return to login
                </Button>
              </Link>
            </div>
          ) : (
            <>
              {/* Google OAuth Button */}
              <GoogleSignInButton label="Sign up with Google" redirectTo="/today" />

              <div className="relative flex items-center justify-center my-3">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border/60" />
                </div>
                <span className="relative bg-card px-2.5 text-[11px] uppercase tracking-wider text-muted-foreground">
                  or register with email
                </span>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                  label="Email address"
                  type="email"
                  name="email"
                  placeholder="name@example.com"
                  required
                  autoComplete="email"
                  autoFocus
                />

                <Input
                  label="Password (min 6 characters)"
                  type="password"
                  name="password"
                  placeholder="••••••••"
                  required
                  autoComplete="new-password"
                />

                <Input
                  label="Confirm password"
                  type="password"
                  name="confirmPassword"
                  placeholder="••••••••"
                  required
                  autoComplete="new-password"
                />

                <div className="grid grid-cols-2 gap-3 text-left">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-foreground tracking-wide">
                      Currency
                    </label>
                    <select
                      name="currency"
                      defaultValue="USD"
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                    >
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                      <option value="CAD">CAD ($)</option>
                      <option value="AUD">AUD ($)</option>
                      <option value="JPY">JPY (¥)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-foreground tracking-wide">
                      Timezone
                    </label>
                    <div className="flex h-10 w-full items-center truncate rounded-md border border-input bg-muted/40 px-3 py-2 text-xs text-muted-foreground select-none">
                      {detectedTz}
                    </div>
                  </div>
                </div>

                <Button type="submit" className="w-full" isLoading={isLoading}>
                  Create account (14-Day Free Trial)
                </Button>
                
                <p className="text-[11px] text-center text-muted-foreground leading-normal">
                  By creating an account, you agree to our{" "}
                  <Link href="/terms" className="underline hover:text-foreground">Terms</Link> and{" "}
                  <Link href="/privacy" className="underline hover:text-foreground">Privacy Policy</Link>.
                </p>
              </form>
            </>
          )}
        </div>

        <p className="text-center text-xs text-muted-foreground">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-foreground underline underline-offset-4 hover:opacity-80"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
