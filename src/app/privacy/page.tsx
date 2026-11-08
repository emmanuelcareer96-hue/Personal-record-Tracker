import Link from "next/link";
import { ArrowLeft, Shield, Lock, Trash2, EyeOff, Server, Mail } from "lucide-react";

export const metadata = {
  title: "Privacy Policy | Personal Records Tracker",
  description: "How we collect, store, and protect your personal records and private information.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-border/40 px-6 py-4">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
          <div className="flex items-center gap-2 font-semibold text-sm">
            <span className="flex h-6 w-6 items-center justify-center rounded bg-foreground text-background text-xs font-bold">
              PR
            </span>
            Privacy Policy
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-3xl px-6 py-12">
        <div className="space-y-4 mb-10">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
            <Shield className="h-3.5 w-3.5 text-emerald-500" />
            Last updated: November 8, 2026
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Privacy Policy</h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Personal Records Tracker is designed around one core principle: your private notes, habits, tasks, finances, and journal belong to you alone. We do not sell your personal data, run ads, or train AI models on your private tracking entries.
          </p>
        </div>

        <div className="space-y-10 text-sm leading-relaxed text-foreground/90">
          <section className="space-y-3">
            <h2 className="text-lg font-bold flex items-center gap-2 text-foreground">
              <Lock className="h-4 w-4 text-emerald-500" />
              1. What We Collect
            </h2>
            <p>
              When you use Personal Records Tracker, we collect:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
              <li><strong>Account Credentials:</strong> Your email address and encrypted password hash managed securely via Supabase Auth.</li>
              <li><strong>Personal Records:</strong> Tracking entries you log voluntarily (tasks, habits, time sessions, cashflow amounts, and journal reflections).</li>
              <li><strong>User Preferences:</strong> Your configured IANA timezone, week start day (Monday/Sunday), default currency, and digest notification preferences.</li>
              <li><strong>Operational Logs:</strong> Minimal server logs (IP address and browser User-Agent) retained for 14 days solely for rate limiting, DDoS mitigation, and security diagnostics.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold flex items-center gap-2 text-foreground">
              <EyeOff className="h-4 w-4 text-blue-500" />
              2. How We Protect Your Data
            </h2>
            <p>
              Every database query and table is guarded by strict PostgreSQL <strong>Row Level Security (RLS)</strong>. Your tenant ID is enforced at the database kernel level: User A cannot read, query, update, or delete User B&apos;s records under any circumstance.
            </p>
            <p className="text-muted-foreground">
              All network communication between your browser and our infrastructure is strictly encrypted using TLS 1.3 in transit and AES-256 at rest.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold flex items-center gap-2 text-foreground">
              <Server className="h-4 w-4 text-amber-500" />
              3. Sub-Processors & Infrastructure
            </h2>
            <p>
              We rely only on trusted infrastructure providers to deliver our service:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
              <li><strong>Supabase Inc.:</strong> Managed PostgreSQL database, authentication, and encrypted data storage located in AWS EU-Central (Frankfurt).</li>
              <li><strong>Resend Technologies:</strong> Transactional email delivery for password resets and weekly/monthly performance digests.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold flex items-center gap-2 text-foreground">
              <Trash2 className="h-4 w-4 text-red-500" />
              4. Data Ownership & Right to Deletion (GDPR / NDPR)
            </h2>
            <p>
              Under global data privacy laws including GDPR and NDPR, you possess complete ownership of your personal data:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
              <li><strong>Right to Export:</strong> You can export 100% of your records at any time to standard RFC 4180 CSV via the Export dashboard.</li>
              <li><strong>Right to Erasure (Self-Service Deletion):</strong> You can permanently delete your account and all associated data at any time from your Settings page. When confirmed, all records, summaries, categories, goals, and credentials are permanently purged from all database tables immediately.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold flex items-center gap-2 text-foreground">
              <Mail className="h-4 w-4 text-purple-500" />
              5. Contact Us
            </h2>
            <p className="text-muted-foreground">
              If you have any questions or data requests regarding this Privacy Policy, please email our security officer at{" "}
              <a href="mailto:privacy@personalrecords.app" className="underline text-foreground hover:text-foreground/80">
                privacy@personalrecords.app
              </a>.
            </p>
          </section>
        </div>
      </main>

      <footer className="border-t border-border/40 py-6 text-center text-xs text-muted-foreground">
        Personal Records Tracker &bull; All Rights Reserved
      </footer>
    </div>
  );
}
