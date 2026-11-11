import { DayMetrics } from "@/types/records";

export interface DigestTemplateData {
  periodType: "week" | "month";
  periodStart: string;
  periodEnd: string;
  metrics: DayMetrics;
  currency?: string;
  userEmail?: string;
  dashboardUrl?: string;
}

export function generateDigestHtml({
  periodType,
  periodStart,
  periodEnd,
  metrics,
  currency = "USD",
  dashboardUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3030",
}: DigestTemplateData): string {
  const periodLabel = periodType === "week" ? "Weekly Summary" : "Monthly Summary";
  const viewUrl = `${dashboardUrl}/${periodType}`;

  const tasksTotal = metrics.tasks.total;
  const tasksCompleted = metrics.tasks.completed;
  const taskRate = metrics.tasks.completion_rate;

  const habitsLogged = metrics.habits.completed_count;
  const focusHours = metrics.time.total_hours.toFixed(1);

  const income = metrics.money.income.toFixed(2);
  const expense = metrics.money.expense.toFixed(2);
  const net = metrics.money.net.toFixed(2);
  const isNetPositive = metrics.money.net >= 0;

  // Render top time categories
  const timeCategories = Object.entries(metrics.time.by_category)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 4);

  // Render top expense categories
  const moneyCategories = Object.entries(metrics.money.by_category)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 4);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${periodLabel}: ${periodStart} to ${periodEnd}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #0f172a; margin: 0; padding: 0; -webkit-font-smoothing: antialiased; }
    .wrapper { max-width: 600px; margin: 30px auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
    .header { padding: 24px; border-bottom: 1px solid #e2e8f0; background-color: #ffffff; }
    .header h1 { margin: 0 0 4px 0; font-size: 18px; font-weight: 700; color: #0f172a; letter-spacing: -0.01em; }
    .header p { margin: 0; font-size: 13px; color: #64748b; }
    .content { padding: 24px; }
    .kpi-grid { display: table; width: 100%; border-collapse: separate; border-spacing: 10px; margin-bottom: 20px; }
    .kpi-row { display: table-row; }
    .kpi-card { display: table-cell; width: 50%; padding: 14px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; vertical-align: top; }
    .kpi-label { font-size: 11px; font-weight: 600; text-transform: uppercase; color: #64748b; margin-bottom: 6px; letter-spacing: 0.05em; }
    .kpi-val { font-size: 22px; font-weight: 700; color: #0f172a; line-height: 1.2; }
    .kpi-sub { font-size: 12px; color: #64748b; margin-top: 4px; }
    .positive { color: #16a34a; }
    .negative { color: #dc2626; }
    .section-title { font-size: 14px; font-weight: 600; color: #0f172a; margin: 24px 0 12px 0; padding-bottom: 6px; border-bottom: 1px solid #e2e8f0; }
    .breakdown-table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 20px; }
    .breakdown-table td { padding: 8px 0; border-bottom: 1px solid #f1f5f9; }
    .breakdown-table td.amount { text-align: right; font-weight: 600; }
    .btn-container { text-align: center; margin: 32px 0 16px 0; }
    .btn { display: inline-block; padding: 12px 24px; background-color: #0f172a; color: #ffffff !important; text-decoration: none; font-size: 13px; font-weight: 600; border-radius: 6px; }
    .footer { padding: 20px 24px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; text-align: center; line-height: 1.5; }
    .footer a { color: #64748b; text-decoration: underline; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <h1>Personal Records Tracker &bull; ${periodLabel}</h1>
      <p>${periodStart} &mdash; ${periodEnd}</p>
    </div>

    <div class="content">
      <!-- KPI Grid -->
      <div class="kpi-grid">
        <div class="kpi-row">
          <div class="kpi-card">
            <div class="kpi-label">Tasks Done</div>
            <div class="kpi-val">${tasksCompleted} <span style="font-size: 14px; font-weight: normal; color: #64748b;">/ ${tasksTotal}</span></div>
            <div class="kpi-sub">${taskRate}% completed</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Focus Hours</div>
            <div class="kpi-val">${focusHours}h</div>
            <div class="kpi-sub">${metrics.time.total_minutes} total minutes</div>
          </div>
        </div>
        <div class="kpi-row">
          <div class="kpi-card">
            <div class="kpi-label">Habits Logged</div>
            <div class="kpi-val">${habitsLogged}</div>
            <div class="kpi-sub">${metrics.habits.total_logged} total check-ins</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Net Cashflow</div>
            <div class="kpi-val ${isNetPositive ? "positive" : "negative"}">${isNetPositive ? "+" : ""}${net} ${currency}</div>
            <div class="kpi-sub">In: ${income} | Out: ${expense}</div>
          </div>
        </div>
      </div>

      <!-- Time by Category -->
      ${
        timeCategories.length > 0
          ? `
      <div class="section-title">Focus Time by Category</div>
      <table class="breakdown-table">
        ${timeCategories
          .map(
            ([cat, mins]) => `
          <tr>
            <td style="color: #334155;">${cat}</td>
            <td class="amount">${(mins / 60).toFixed(1)} hrs (${mins}m)</td>
          </tr>
        `
          )
          .join("")}
      </table>
      `
          : ""
      }

      <!-- Expenses by Category -->
      ${
        moneyCategories.length > 0
          ? `
      <div class="section-title">Transactions by Category</div>
      <table class="breakdown-table">
        ${moneyCategories
          .map(
            ([cat, amt]) => `
          <tr>
            <td style="color: #334155;">${cat}</td>
            <td class="amount">${amt >= 0 ? "+" : ""}${amt.toFixed(2)} ${currency}</td>
          </tr>
        `
          )
          .join("")}
      </table>
      `
          : ""
      }

      <div class="btn-container">
        <a href="${viewUrl}" class="btn">View Interactive Dashboard &rarr;</a>
      </div>
    </div>

    <div class="footer">
      <p>
        You are receiving this summary because email digests are enabled in your account.<br>
        Manage notification preferences anytime in <a href="${dashboardUrl}/settings">Settings</a>.
      </p>
    </div>
  </div>
</body>
</html>`;
}
