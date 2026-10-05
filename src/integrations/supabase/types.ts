export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15";
  };
  public: {
    Tables: {
      billing_customers: {
        Row: {
          created_at: string;
          stripe_customer_id: string;
          stripe_mode: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          stripe_customer_id: string;
          stripe_mode: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          stripe_customer_id?: string;
          stripe_mode?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      billing_purchases: {
        Row: {
          access_expires_at: string | null;
          amount_pence: number;
          created_at: string;
          currency: string;
          id: string;
          product: string;
          purchased_at: string | null;
          refunded_at: string | null;
          resume_id: string | null;
          status: string;
          stripe_checkout_session_id: string | null;
          stripe_customer_id: string | null;
          stripe_mode: string;
          stripe_payment_intent_id: string | null;
          stripe_subscription_id: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          access_expires_at?: string | null;
          amount_pence: number;
          created_at?: string;
          currency?: string;
          id?: string;
          product: string;
          purchased_at?: string | null;
          refunded_at?: string | null;
          resume_id?: string | null;
          status?: string;
          stripe_checkout_session_id?: string | null;
          stripe_customer_id?: string | null;
          stripe_mode: string;
          stripe_payment_intent_id?: string | null;
          stripe_subscription_id?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          access_expires_at?: string | null;
          amount_pence?: number;
          created_at?: string;
          currency?: string;
          id?: string;
          product?: string;
          purchased_at?: string | null;
          refunded_at?: string | null;
          resume_id?: string | null;
          status?: string;
          stripe_checkout_session_id?: string | null;
          stripe_customer_id?: string | null;
          stripe_mode?: string;
          stripe_payment_intent_id?: string | null;
          stripe_subscription_id?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "billing_purchases_resume_owner_fkey";
            columns: ["resume_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "resumes";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      cover_letters: {
        Row: {
          company: string | null;
          content: string | null;
          created_at: string;
          hiring_manager: string | null;
          id: string;
          job_title: string | null;
          resume_id: string | null;
          tone: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          company?: string | null;
          content?: string | null;
          created_at?: string;
          hiring_manager?: string | null;
          id?: string;
          job_title?: string | null;
          resume_id?: string | null;
          tone?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          company?: string | null;
          content?: string | null;
          created_at?: string;
          hiring_manager?: string | null;
          id?: string;
          job_title?: string | null;
          resume_id?: string | null;
          tone?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cover_letters_resume_id_fkey";
            columns: ["resume_id"];
            isOneToOne: false;
            referencedRelation: "resumes";
            referencedColumns: ["id"];
          },
        ];
      };
      job_applications: {
        Row: {
          application_date: string | null;
          company: string;
          created_at: string;
          id: string;
          job_url: string | null;
          notes: string | null;
          position: string;
          salary: string | null;
          status: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          application_date?: string | null;
          company: string;
          created_at?: string;
          id?: string;
          job_url?: string | null;
          notes?: string | null;
          position: string;
          salary?: string | null;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          application_date?: string | null;
          company?: string;
          created_at?: string;
          id?: string;
          job_url?: string | null;
          notes?: string | null;
          position?: string;
          salary?: string | null;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          ai_actions_remaining: number;
          created_at: string;
          first_name: string | null;
          id: string;
          last_name: string | null;
          plan: string;
          plan_renews_at: string | null;
          plan_status: string;
          stripe_subscription_id: string | null;
          updated_at: string;
        };
        Insert: {
          ai_actions_remaining?: number;
          created_at?: string;
          first_name?: string | null;
          id: string;
          last_name?: string | null;
          plan?: string;
          plan_renews_at?: string | null;
          plan_status?: string;
          stripe_subscription_id?: string | null;
          updated_at?: string;
        };
        Update: {
          ai_actions_remaining?: number;
          created_at?: string;
          first_name?: string | null;
          id?: string;
          last_name?: string | null;
          plan?: string;
          plan_renews_at?: string | null;
          plan_status?: string;
          stripe_subscription_id?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      resume_entitlements: {
        Row: {
          access_expires_at: string;
          ats_checks_remaining: number;
          created_at: string;
          id: string;
          product: string;
          purchased_at: string;
          resume_id: string;
          status: string;
          stripe_checkout_session_id: string | null;
          stripe_payment_intent_id: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          access_expires_at?: string;
          ats_checks_remaining?: number;
          created_at?: string;
          id?: string;
          product?: string;
          purchased_at?: string;
          resume_id: string;
          status?: string;
          stripe_checkout_session_id?: string | null;
          stripe_payment_intent_id?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          access_expires_at?: string;
          ats_checks_remaining?: number;
          created_at?: string;
          id?: string;
          product?: string;
          purchased_at?: string;
          resume_id?: string;
          status?: string;
          stripe_checkout_session_id?: string | null;
          stripe_payment_intent_id?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "resume_entitlements_resume_owner_fkey";
            columns: ["resume_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "resumes";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      resumes: {
        Row: {
          ats_score: number | null;
          completed: boolean;
          completed_at: string | null;
          created_at: string;
          data: Json;
          id: string;
          settings: Json;
          target_job: string | null;
          template: string;
          title: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          ats_score?: number | null;
          completed?: boolean;
          completed_at?: string | null;
          created_at?: string;
          data?: Json;
          id?: string;
          settings?: Json;
          target_job?: string | null;
          template?: string;
          title?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          ats_score?: number | null;
          completed?: boolean;
          completed_at?: string | null;
          created_at?: string;
          data?: Json;
          id?: string;
          settings?: Json;
          target_job?: string | null;
          template?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      stripe_events: {
        Row: {
          attempt_count: number;
          event_id: string;
          last_error: string | null;
          processed_at: string | null;
          received_at: string;
          status: string;
          type: string;
          updated_at: string;
        };
        Insert: {
          attempt_count?: number;
          event_id: string;
          last_error?: string | null;
          processed_at?: string | null;
          received_at?: string;
          status?: string;
          type: string;
          updated_at?: string;
        };
        Update: {
          attempt_count?: number;
          event_id?: string;
          last_error?: string | null;
          processed_at?: string | null;
          received_at?: string;
          status?: string;
          type?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      delete_own_account: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
