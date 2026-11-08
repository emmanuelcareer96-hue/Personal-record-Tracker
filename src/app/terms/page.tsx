import Link from "next/link";
import { ArrowLeft, FileText, CheckCircle2, AlertCircle, RefreshCw, Scale } from "lucide-react";

export const metadata = {
  title: "Terms of Service | Personal Records Tracker",
  description: "Terms and conditions governing your use of Personal Records Tracker.",
};

export default function TermsPage() {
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
            Terms of Service
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-3xl px-6 py-12">
        <div className="space-y-4 mb-10">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
            <FileText className="h-3.5 w-3.5 text-blue-500" />
            Last updated: November 8, 2026
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Terms of Service</h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Please read these terms carefully before creating an account or using Personal Records Tracker. By accessing or using our service, you agree to be bound by these terms.
          </p>
        </div>

        <div className="space-y-10 text-sm leading-relaxed text-foreground/90">
          <section className="space-y-3">
            <h2 className="text-lg font-bold flex items-center gap-2 text-foreground">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              1. Accounts & Eligibility
            </h2>
            <p className="text-muted-foreground">
              You must provide accurate information when registering. You are solely responsible for maintaining the confidentiality of your credentials and all activity occurring under your account. Notify us immediately if you suspect unauthorized access.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold flex items-center gap-2 text-foreground">
              <RefreshCw className="h-4 w-4 text-blue-500" />
              2. 14-Day Free Trial & Subscriptions
            </h2>
            <p>
              Every new account receives a <strong>14-day free trial</strong> with full access to all features (unlimited records, automated rollups, email digests, and CSV export). No credit card is required to begin your trial.
            </p>
            <p className="text-muted-foreground">
              After your trial period concludes, access to add new records or trigger automated rollups requires an active subscription or a lifetime access license. If you do not choose to subscribe, your existing records remain safely stored and exportable via CSV at any time.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold flex items-center gap-2 text-foreground">
              <AlertCircle className="h-4 w-4 text-amber-500" />
              3. Refund & Cancellation Policy
            </h2>
            <p className="text-muted-foreground">
              You can cancel your subscription at any time with a single click from your account settings. Subscriptions remain active until the end of the paid billing period. We offer a no-questions-asked <strong>14-day money-back guarantee</strong> on all first-time subscription charges and lifetime licenses.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold flex items-center gap-2 text-foreground">
              <Scale className="h-4 w-4 text-purple-500" />
              4. Acceptable Use & Fair Access
            </h2>
            <p className="text-muted-foreground">
              You agree not to misuse our service, attempt to bypass security boundaries or rate limits, reverse-engineer proprietary algorithms, or use the service for illegal or harmful purposes. We reserve the right to suspend accounts that systematically violate these guidelines or abuse server resources.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-foreground">5. Disclaimer of Warranties</h2>
            <p className="text-muted-foreground">
              Personal Records Tracker is provided &quot;as is&quot; without warranties of any kind, whether express or implied. While we employ rigorous database isolation and automated backups, we are not liable for incidental or consequential damages resulting from data loss or service downtime.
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
