"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { forgotPasswordAction } from "../actions";

export default function ForgotPasswordPage() {
  const { addToast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const formData = new FormData(event.currentTarget);

    const result = await forgotPasswordAction(formData);
    setIsLoading(false);

    if (result?.error) {
      setErrorMessage(result.error);
      addToast({ type: "error", title: "Error", message: result.error });
    } else if (result?.message) {
      setSuccessMessage(result.message);
      addToast({ type: "info", title: "Check your inbox", message: result.message });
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
            Reset your password
          </h1>
          <p className="text-sm text-muted-foreground">
            Enter your email and we will send you a link to reset your password
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          {errorMessage && (
            <div
              role="alert"
              className="mb-4 rounded-md bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive font-medium"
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

              <Button type="submit" className="w-full" isLoading={isLoading}>
                Send reset link
              </Button>
            </form>
          )}
        </div>

        <div className="text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
