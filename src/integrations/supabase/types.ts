export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      body_assessments: {
        Row: {
          arm_cm: number | null
          assessed_on: string
          body_fat_method: string | null
          body_fat_pct: number | null
          chest_cm: number | null
          created_at: string
          hip_cm: number | null
          id: string
          muscle_mass_kg: number | null
          notes: string | null
          photo_back: string | null
          photo_front: string | null
          photo_side: string | null
          thigh_cm: number | null
          user_id: string
          waist_cm: number | null
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          arm_cm?: number | null
          assessed_on?: string
          body_fat_method?: string | null
          body_fat_pct?: number | null
          chest_cm?: number | null
          created_at?: string
          hip_cm?: number | null
          id?: string
          muscle_mass_kg?: number | null
          notes?: string | null
          photo_back?: string | null
          photo_front?: string | null
          photo_side?: string | null
          thigh_cm?: number | null
          user_id?: string
          waist_cm?: number | null
          weight_kg?: number | null
        }
        Update: {
          arm_cm?: number | null
          assessed_on?: string
          body_fat_method?: string | null
          body_fat_pct?: number | null
          chest_cm?: number | null
          created_at?: string
          hip_cm?: number | null
          id?: string
          muscle_mass_kg?: number | null
          notes?: string | null
          photo_back?: string | null
          photo_front?: string | null
          photo_side?: string | null
          thigh_cm?: number | null
          user_id?: string
          waist_cm?: number | null
          weight_kg?: number | null
        }
        Relationships: []
      }
      body_fat_records: {
        Row: {
          age_years: number | null
          ai_analysis: string | null
          ai_report: Json | null
          assessed_on: string
          body_fat_pct: number | null
          created_at: string
          device: string | null
          fat_mass_kg: number | null
          height_cm: number | null
          hip_cm: number | null
          id: string
          kind: string
          lean_mass_kg: number | null
          method: string
          neck_cm: number | null
          notes: string | null
          photo_back: string | null
          photo_front: string | null
          photo_side: string | null
          recorded_by: string | null
          reliability: string | null
          sex: string | null
          user_id: string
          visual_range_high: number | null
          visual_range_low: number | null
          waist_cm: number | null
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          age_years?: number | null
          ai_analysis?: string | null
          ai_report?: Json | null
          assessed_on?: string
          body_fat_pct?: number | null
          created_at?: string
          device?: string | null
          fat_mass_kg?: number | null
          height_cm?: number | null
          hip_cm?: number | null
          id?: string
          kind: string
          lean_mass_kg?: number | null
          method: string
          neck_cm?: number | null
          notes?: string | null
          photo_back?: string | null
          photo_front?: string | null
          photo_side?: string | null
          recorded_by?: string | null
          reliability?: string | null
          sex?: string | null
          user_id?: string
          visual_range_high?: number | null
          visual_range_low?: number | null
          waist_cm?: number | null
          weight_kg?: number | null
        }
        Update: {
          age_years?: number | null
          ai_analysis?: string | null
          ai_report?: Json | null
          assessed_on?: string
          body_fat_pct?: number | null
          created_at?: string
          device?: string | null
          fat_mass_kg?: number | null
          height_cm?: number | null
          hip_cm?: number | null
          id?: string
          kind?: string
          lean_mass_kg?: number | null
          method?: string
          neck_cm?: number | null
          notes?: string | null
          photo_back?: string | null
          photo_front?: string | null
          photo_side?: string | null
          recorded_by?: string | null
          reliability?: string | null
          sex?: string | null
          user_id?: string
          visual_range_high?: number | null
          visual_range_low?: number | null
          waist_cm?: number | null
          weight_kg?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          birth_date: string | null
          body_consent_at: string | null
          created_at: string
          full_name: string | null
          goal: string | null
          height_cm: number | null
          id: string
          sex: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          body_consent_at?: string | null
          created_at?: string
          full_name?: string | null
          goal?: string | null
          height_cm?: number | null
          id: string
          sex?: string | null
          updated_at?: string
        }
        Update: {
          birth_date?: string | null
          body_consent_at?: string | null
          created_at?: string
          full_name?: string | null
          goal?: string | null
          height_cm?: number | null
          id?: string
          sex?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
