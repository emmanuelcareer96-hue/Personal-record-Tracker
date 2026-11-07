"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { loginAction, demoLoginAction } from "../actions";
import { Sparkles } from "lucide-react";

function LoginForm() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") || "/today";
  const urlError = searchParams.get("error");
  const { addToast } = useToast();

  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(urlError);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);

    const formData = new FormData(event.currentTarget);
    formData.append("redirectTo", redirectTo);

    try {
      const result = await loginAction(formData);
      if (result?.error) {
        setErrorMessage(result.error);
        addToast({ type: "error", title: "Login failed", message: result.error });
        setIsLoading(false);
      }
    } catch {
      // Next.js redirect() throws a special error which is caught here during success navigation
    }
  }

  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
      {errorMessage && (
        <div
          role="alert"
          className="rounded-md bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive font-medium leading-relaxed"
        >
          {errorMessage}
        </div>
      )}

      {/* Google OAuth Button */}
      <GoogleSignInButton label="Continue with Google" redirectTo={redirectTo} />

      <div className="relative flex items-center justify-center">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border/60" />
        </div>
        <span className="relative bg-card px-2.5 text-[11px] uppercase tracking-wider text-muted-foreground">
          or sign in with email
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

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-foreground tracking-wide">
              Password
            </span>
            <Link
              href="/forgot-password"
              className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            name="password"
            placeholder="••••••••"
            required
            autoComplete="current-password"
          />
        </div>

        <Button type="submit" className="w-full" isLoading={isLoading}>
          Sign in
        </Button>
      </form>

      {/* 1-Click Instant Demo Login */}
      <div className="pt-2 border-t border-border/50">
        <form action={demoLoginAction}>
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-md bg-muted/60 hover:bg-muted text-xs font-semibold text-foreground transition-colors border border-border/80"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            <span>⚡ Instant Demo Access (No Setup Needed)</span>
          </button>
        </form>
        <p className="text-[10px] text-muted-foreground text-center mt-1.5">
          Explore all 5 record types, rollups, heatmap & export immediately
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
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
            Sign in to your account
          </h1>
          <p className="text-sm text-muted-foreground">
            Enter your email and password to access your daily tracker
          </p>
        </div>

        <React.Suspense
          fallback={
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-4 animate-pulse">
              <div className="h-4 bg-muted rounded w-1/3"></div>
              <div className="h-10 bg-muted rounded"></div>
              <div className="h-4 bg-muted rounded w-1/4"></div>
              <div className="h-10 bg-muted rounded"></div>
              <div className="h-10 bg-muted rounded"></div>
            </div>
          }
        >
          <LoginForm />
        </React.Suspense>

        <p className="text-center text-xs text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-medium text-foreground underline underline-offset-4 hover:opacity-80"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
