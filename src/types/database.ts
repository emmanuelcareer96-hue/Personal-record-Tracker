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
          created_at?: string;
          updated_at?: string;
        };
      };
      categories: {
        Row: {
          id: string;
          user_id: string;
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
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      compute_user_rollups: {
        Args: {
          p_user_id: string;
          p_target_date: string;
        };
        Returns: void;
      };
      compute_all_active_rollups: {
        Args: Record<string, never>;
        Returns: void;
      };
    };
  };
}
