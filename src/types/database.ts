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
    };
  };
}
