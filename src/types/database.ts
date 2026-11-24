export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type RecordType = "task" | "habit" | "time" | "money" | "journal";
export type RecordStatus = "todo" | "doing" | "done";
export type PeriodType = "day" | "week" | "month";
export type WorkspaceRole = "owner" | "admin" | "member" | "viewer";
export type BillingProvider = "stripe";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string | null;
          timezone: string;
          week_start_day: number;
          currency: string;
          email_digest_weekly: boolean;
          email_digest_monthly: boolean;
          subscription_status: "trialing" | "active" | "past_due" | "canceled";
          trial_ends_at: string;
          customer_id: string | null;
          subscription_id: string | null;
          plan_id: string | null;
          billing_provider: BillingProvider;
          api_key: string | null;
          calendar_token: string | null;
          role: "user" | "admin" | "owner";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email?: string | null;
          timezone?: string;
          week_start_day?: number;
          currency?: string;
          email_digest_weekly?: boolean;
          email_digest_monthly?: boolean;
          subscription_status?: "trialing" | "active" | "past_due" | "canceled";
          trial_ends_at?: string;
          customer_id?: string | null;
          subscription_id?: string | null;
          plan_id?: string | null;
          billing_provider?: BillingProvider;
          api_key?: string | null;
          calendar_token?: string | null;
          role?: "user" | "admin" | "owner";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string | null;
          timezone?: string;
          week_start_day?: number;
          currency?: string;
          email_digest_weekly?: boolean;
          email_digest_monthly?: boolean;
          subscription_status?: "trialing" | "active" | "past_due" | "canceled";
          trial_ends_at?: string;
          customer_id?: string | null;
          subscription_id?: string | null;
          plan_id?: string | null;
          billing_provider?: BillingProvider;
          api_key?: string | null;
          calendar_token?: string | null;
          role?: "user" | "admin" | "owner";
          created_at?: string;
          updated_at?: string;
        };
      };
      categories: {
        Row: {
          id: string;
          user_id: string;
          workspace_id?: string | null;
          type: RecordType;
          name: string;
          color: string;
          is_archived: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          workspace_id?: string | null;
          type: RecordType;
          name: string;
          color?: string;
          is_archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          workspace_id?: string | null;
          type?: RecordType;
          name?: string;
          color?: string;
          is_archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      records: {
        Row: {
          id: string;
          user_id: string;
          workspace_id?: string | null;
          type: RecordType;
          category_id: string | null;
          occurred_at: string;
          title: string;
          numeric_value: number | null;
          unit: string | null;
          status: RecordStatus | null;
          payload: Json;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          workspace_id?: string | null;
          type: RecordType;
          category_id?: string | null;
          occurred_at?: string;
          title: string;
          numeric_value?: number | null;
          unit?: string | null;
          status?: RecordStatus | null;
          payload?: Json;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          workspace_id?: string | null;
          type?: RecordType;
          category_id?: string | null;
          occurred_at?: string;
          title?: string;
          numeric_value?: number | null;
          unit?: string | null;
          status?: RecordStatus | null;
          payload?: Json;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      workspaces: {
        Row: {
          id: string;
          name: string;
          owner_id: string;
          is_family: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          owner_id: string;
          is_family?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          owner_id?: string;
          is_family?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      workspace_members: {
        Row: {
          id: string;
          workspace_id: string;
          user_id: string;
          role: WorkspaceRole;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          user_id: string;
          role?: WorkspaceRole;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          user_id?: string;
          role?: WorkspaceRole;
          created_at?: string;
        };
      };
      workspace_invites: {
        Row: {
          id: string;
          workspace_id: string;
          email: string;
          role: WorkspaceRole;
          token: string;
          status: "pending" | "accepted" | "declined" | "revoked";
          invited_by: string;
          expires_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          email: string;
          role?: WorkspaceRole;
          token?: string;
          status?: "pending" | "accepted" | "declined" | "revoked";
          invited_by: string;
          expires_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          email?: string;
          role?: WorkspaceRole;
          token?: string;
          status?: "pending" | "accepted" | "declined" | "revoked";
          invited_by?: string;
          expires_at?: string;
          created_at?: string;
        };
      };
      webhooks: {
        Row: {
          id: string;
          user_id: string;
          workspace_id: string | null;
          url: string;
          events: string[];
          secret: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          workspace_id?: string | null;
          url: string;
          events?: string[];
          secret?: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          workspace_id?: string | null;
          url?: string;
          events?: string[];
          secret?: string;
          is_active?: boolean;
          created_at?: string;
        };
      };
      summaries: {
        Row: {
          id: string;
          user_id: string;
          period_type: PeriodType;
          period_start: string;
          period_end: string;
          metrics: Json;
          computed_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          period_type: PeriodType;
          period_start: string;
          period_end: string;
          metrics?: Json;
          computed_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          period_type?: PeriodType;
          period_start?: string;
          period_end?: string;
          metrics?: Json;
          computed_at?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      goals: {
        Row: {
          id: string;
          user_id: string;
          category_id: string;
          period_type: PeriodType;
          target_value: number;
          operator: "gte" | "lte";
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          category_id: string;
          period_type: PeriodType;
          target_value: number;
          operator?: "gte" | "lte";
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          category_id?: string;
          period_type?: PeriodType;
          target_value?: number;
          operator?: "gte" | "lte";
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      recurring_rules: {
        Row: {
          id: string;
          user_id: string;
          frequency: "daily" | "weekly" | "monthly";
          record_template: Json;
          next_due_at: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          frequency: "daily" | "weekly" | "monthly";
          record_template: Json;
          next_due_at: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          frequency?: "daily" | "weekly" | "monthly";
          record_template?: Json;
          next_due_at?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      activity_logs: {
        Row: {
          id: string;
          user_id: string;
          action: string;
          entity_type: string;
          entity_id: string | null;
          details: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          details?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          action?: string;
          entity_type?: string;
          entity_id?: string | null;
          details?: Json;
          created_at?: string;
        };
      };
      entitlements: {
        Row: {
          id: string;
          user_id: string;
          feature: string;
          is_enabled: boolean;
          granted_by: "system" | "stripe" | "owner_override" | "manual";
          expires_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          feature: string;
          is_enabled?: boolean;
          granted_by?: "system" | "stripe" | "owner_override" | "manual";
          expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          feature?: string;
          is_enabled?: boolean;
          granted_by?: "system" | "stripe" | "owner_override" | "manual";
          expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      audit_log: {
        Row: {
          id: string;
          user_id: string | null;
          action: string;
          details: Json;
          ip_address: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          action: string;
          details?: Json;
          ip_address?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          action?: string;
          details?: Json;
          ip_address?: string | null;
          created_at?: string;
        };
      };
      plan_templates: {
        Row: {
          id: string;
          slug: string;
          title: string;
          description: string | null;
          is_system: boolean;
          owner_only: boolean;
          definition: Json;
          version: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          description?: string | null;
          is_system?: boolean;
          owner_only?: boolean;
          definition: Json;
          version?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          title?: string;
          description?: string | null;
          is_system?: boolean;
          owner_only?: boolean;
          definition?: Json;
          version?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      goal_plans: {
        Row: {
          id: string;
          user_id: string;
          template_id: string | null;
          title: string;
          vision_statement: string | null;
          start_date: string;
          end_date: string;
          status: "draft" | "active" | "completed" | "archived";
          timezone: string;
          commitment_signature: string | null;
          commitment_signed_at: string | null;
          config: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          template_id?: string | null;
          title: string;
          vision_statement?: string | null;
          start_date: string;
          end_date: string;
          status?: "draft" | "active" | "completed" | "archived";
          timezone?: string;
          commitment_signature?: string | null;
          commitment_signed_at?: string | null;
          config?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          template_id?: string | null;
          title?: string;
          vision_statement?: string | null;
          start_date?: string;
          end_date?: string;
          status?: "draft" | "active" | "completed" | "archived";
          timezone?: string;
          commitment_signature?: string | null;
          commitment_signed_at?: string | null;
          config?: Json;
          created_at?: string;
          updated_at?: string;
        };
      };
      goal_areas: {
        Row: {
          id: string;
          plan_id: string;
          user_id: string;
          key: "business" | "financial" | "health" | "spiritual" | "material" | "custom";
          name: string;
          color: string;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          plan_id: string;
          user_id: string;
          key: "business" | "financial" | "health" | "spiritual" | "material" | "custom";
          name: string;
          color?: string;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          plan_id?: string;
          user_id?: string;
          key?: "business" | "financial" | "health" | "spiritual" | "material" | "custom";
          name?: string;
          color?: string;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      objectives: {
        Row: {
          id: string;
          plan_id: string;
          area_id: string;
          user_id: string;
          title: string;
          description: string | null;
          quarter: number | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          plan_id: string;
          area_id: string;
          user_id: string;
          title: string;
          description?: string | null;
          quarter?: number | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          plan_id?: string;
          area_id?: string;
          user_id?: string;
          title?: string;
          description?: string | null;
          quarter?: number | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      key_results: {
        Row: {
          id: string;
          plan_id: string;
          objective_id: string;
          user_id: string;
          slug: string;
          title: string;
          metric_type: "counter" | "currency" | "boolean" | "duration" | "chapter_range";
          unit: string;
          target_total: number;
          stated_monthly_values: Json;
          stated_weekly_values: Json;
          stated_daily_values: Json;
          computed_daily_values: Json;
          is_cumulative: boolean;
          aggregation: "sum" | "last";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          plan_id: string;
          objective_id: string;
          user_id: string;
          slug: string;
          title: string;
          metric_type: "counter" | "currency" | "boolean" | "duration" | "chapter_range";
          unit: string;
          target_total: number;
          stated_monthly_values?: Json;
          stated_weekly_values?: Json;
          stated_daily_values?: Json;
          computed_daily_values?: Json;
          is_cumulative?: boolean;
          aggregation?: "sum" | "last";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          plan_id?: string;
          objective_id?: string;
          user_id?: string;
          slug?: string;
          title?: string;
          metric_type?: "counter" | "currency" | "boolean" | "duration" | "chapter_range";
          unit?: string;
          target_total?: number;
          stated_monthly_values?: Json;
          stated_weekly_values?: Json;
          stated_daily_values?: Json;
          computed_daily_values?: Json;
          is_cumulative?: boolean;
          aggregation?: "sum" | "last";
          created_at?: string;
          updated_at?: string;
        };
      };
      milestones: {
        Row: {
          id: string;
          plan_id: string;
          user_id: string;
          area_id: string;
          title: string;
          deadline_date: string;
          rank_code: string | null;
          main_achievement: string;
          next_action: string;
          status: "pending" | "done" | "late";
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          plan_id: string;
          user_id: string;
          area_id: string;
          title: string;
          deadline_date: string;
          rank_code?: string | null;
          main_achievement: string;
          next_action: string;
          status?: "pending" | "done" | "late";
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          plan_id?: string;
          user_id?: string;
          area_id?: string;
          title?: string;
          deadline_date?: string;
          rank_code?: string | null;
          main_achievement?: string;
          next_action?: string;
          status?: "pending" | "done" | "late";
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      goal_schedule_rules: {
        Row: {
          id: string;
          plan_id: string;
          user_id: string;
          key_result_id: string | null;
          title: string;
          days_of_week: number[];
          start_time: string;
          end_time: string;
          duration_minutes: number;
          monthly_night_hours: Json;
          task_category: string;
          escalation_profile: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          plan_id: string;
          user_id: string;
          key_result_id?: string | null;
          title: string;
          days_of_week?: number[];
          start_time: string;
          end_time: string;
          duration_minutes: number;
          monthly_night_hours?: Json;
          task_category?: string;
          escalation_profile?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          plan_id?: string;
          user_id?: string;
          key_result_id?: string | null;
          title?: string;
          days_of_week?: number[];
          start_time?: string;
          end_time?: string;
          duration_minutes?: number;
          monthly_night_hours?: Json;
          task_category?: string;
          escalation_profile?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      occurrences: {
        Row: {
          id: string;
          rule_id: string | null;
          plan_id: string;
          user_id: string;
          key_result_id: string | null;
          date: string;
          start_at: string;
          end_at: string;
          title: string;
          task_category: string;
          target_value: number;
          actual_value: number;
          unit: string;
          status: "pending" | "in_progress" | "done" | "partial" | "missed" | "skipped" | "carried";
          carried_from_id: string | null;
          carry_count: number;
          skip_reason: string | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          rule_id?: string | null;
          plan_id: string;
          user_id: string;
          key_result_id?: string | null;
          date: string;
          start_at: string;
          end_at: string;
          title: string;
          task_category?: string;
          target_value?: number;
          actual_value?: number;
          unit?: string;
          status?: "pending" | "in_progress" | "done" | "partial" | "missed" | "skipped" | "carried";
          carried_from_id?: string | null;
          carry_count?: number;
          skip_reason?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          rule_id?: string | null;
          plan_id?: string;
          user_id?: string;
          key_result_id?: string | null;
          date?: string;
          start_at?: string;
          end_at?: string;
          title?: string;
          task_category?: string;
          target_value?: number;
          actual_value?: number;
          unit?: string;
          status?: "pending" | "in_progress" | "done" | "partial" | "missed" | "skipped" | "carried";
          carried_from_id?: string | null;
          carry_count?: number;
          skip_reason?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      progress_events: {
        Row: {
          id: string;
          user_id: string;
          plan_id: string | null;
          occurrence_id: string | null;
          key_result_id: string | null;
          event_type: string;
          delta_value: number;
          idempotency_key: string;
          metadata: Json;
          device_id: string | null;
          occurred_at: string;
          synced_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          plan_id?: string | null;
          occurrence_id?: string | null;
          key_result_id?: string | null;
          event_type: string;
          delta_value?: number;
          idempotency_key: string;
          metadata?: Json;
          device_id?: string | null;
          occurred_at: string;
          synced_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          plan_id?: string | null;
          occurrence_id?: string | null;
          key_result_id?: string | null;
          event_type?: string;
          delta_value?: number;
          idempotency_key?: string;
          metadata?: Json;
          device_id?: string | null;
          occurred_at?: string;
          synced_at?: string;
        };
      };
      carryovers: {
        Row: {
          id: string;
          user_id: string;
          plan_id: string | null;
          origin_occurrence_id: string;
          target_date: string;
          goal_type: "cumulative_quantity" | "time_slot" | "binary_habit" | "milestone";
          metric_category: string;
          amount: number;
          consecutive_days: number;
          reason: string | null;
          is_resolved: boolean;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          plan_id?: string | null;
          origin_occurrence_id: string;
          target_date: string;
          goal_type: "cumulative_quantity" | "time_slot" | "binary_habit" | "milestone";
          metric_category: string;
          amount: number;
          consecutive_days?: number;
          reason?: string | null;
          is_resolved?: boolean;
          resolved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          plan_id?: string | null;
          origin_occurrence_id?: string;
          target_date?: string;
          goal_type?: "cumulative_quantity" | "time_slot" | "binary_habit" | "milestone";
          metric_category?: string;
          amount?: number;
          consecutive_days?: number;
          reason?: string | null;
          is_resolved?: boolean;
          resolved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      risk_alerts: {
        Row: {
          id: string;
          user_id: string;
          plan_id: string | null;
          alert_type: "snowball_backlog" | "pacing_catchup" | "burnout_warning" | "lagging_team" | "milestone_at_risk";
          severity: "info" | "warning" | "critical";
          title: string;
          message: string;
          metadata: Json;
          is_dismissed: boolean;
          dismissed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          plan_id?: string | null;
          alert_type: "snowball_backlog" | "pacing_catchup" | "burnout_warning" | "lagging_team" | "milestone_at_risk";
          severity?: "info" | "warning" | "critical";
          title: string;
          message: string;
          metadata?: Json;
          is_dismissed?: boolean;
          dismissed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          plan_id?: string | null;
          alert_type?: "snowball_backlog" | "pacing_catchup" | "burnout_warning" | "lagging_team" | "milestone_at_risk";
          severity?: "info" | "warning" | "critical";
          title?: string;
          message?: string;
          metadata?: Json;
          is_dismissed?: boolean;
          dismissed_at?: string | null;
          created_at?: string;
        };
      };
      notification_schedule: {
        Row: {
          id: string;
          user_id: string;
          occurrence_id: string | null;
          channel: "in_app" | "web_push" | "native_push" | "email" | "sms" | "whatsapp" | "telegram";
          scheduled_for: string;
          alert_tier: "pre_alert" | "start_alert" | "nudge" | "strong_alarm" | "end_of_day_missed";
          payload: Json;
          status: "pending" | "dispatched" | "canceled" | "failed";
          canceled_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          occurrence_id?: string | null;
          channel: "in_app" | "web_push" | "native_push" | "email" | "sms" | "whatsapp" | "telegram";
          scheduled_for: string;
          alert_tier: "pre_alert" | "start_alert" | "nudge" | "strong_alarm" | "end_of_day_missed";
          payload: Json;
          status?: "pending" | "dispatched" | "canceled" | "failed";
          canceled_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          occurrence_id?: string | null;
          channel?: "in_app" | "web_push" | "native_push" | "email" | "sms" | "whatsapp" | "telegram";
          scheduled_for?: string;
          alert_tier?: "pre_alert" | "start_alert" | "nudge" | "strong_alarm" | "end_of_day_missed";
          payload?: Json;
          status?: "pending" | "dispatched" | "canceled" | "failed";
          canceled_at?: string | null;
          created_at?: string;
        };
      };
      notification_log: {
        Row: {
          id: string;
          schedule_id: string | null;
          user_id: string;
          channel: string;
          provider_message_id: string | null;
          status: "delivered" | "failed" | "bounced";
          attempt_count: number;
          error_message: string | null;
          dispatched_at: string;
        };
        Insert: {
          id?: string;
          schedule_id?: string | null;
          user_id: string;
          channel: string;
          provider_message_id?: string | null;
          status: "delivered" | "failed" | "bounced";
          attempt_count?: number;
          error_message?: string | null;
          dispatched_at?: string;
        };
        Update: {
          id?: string;
          schedule_id?: string | null;
          user_id?: string;
          channel?: string;
          provider_message_id?: string | null;
          status?: "delivered" | "failed" | "bounced";
          attempt_count?: number;
          error_message?: string | null;
          dispatched_at?: string;
        };
      };
      push_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          user_agent: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          user_agent?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          endpoint?: string;
          p256dh?: string;
          auth?: string;
          user_agent?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      notification_preferences: {
        Row: {
          user_id: string;
          sound_enabled: boolean;
          voice_enabled: boolean;
          voice_pitch: number;
          voice_rate: number;
          voice_name: string | null;
          pre_alert_offset_minutes: number;
          nudge_offset_minutes: number;
          strong_alarm_offset_minutes: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          sound_enabled?: boolean;
          voice_enabled?: boolean;
          voice_pitch?: number;
          voice_rate?: number;
          voice_name?: string | null;
          pre_alert_offset_minutes?: number;
          nudge_offset_minutes?: number;
          strong_alarm_offset_minutes?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          sound_enabled?: boolean;
          voice_enabled?: boolean;
          voice_pitch?: number;
          voice_rate?: number;
          voice_name?: string | null;
          pre_alert_offset_minutes?: number;
          nudge_offset_minutes?: number;
          strong_alarm_offset_minutes?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
  };
}
