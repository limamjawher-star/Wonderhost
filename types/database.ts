export type Json = string | number | boolean | null | { [key:string]: Json | undefined } | Json[];

export type DbAppRole = 'traveler' | 'host' | 'admin';

export type DbPropertyStatus =
  | 'draft'
  | 'pending_review'
  | 'changes_requested'
  | 'approved'
  | 'published'
  | 'rejected'
  | 'suspended'
  | 'archived';

export type DbReservationStatus =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'confirmed'
  | 'completed'
  | 'cancelled';

export type DbCancellationPolicy = 'flexible' | 'moderate' | 'strict';
export type DbSubscriptionStatus = 'inactive' | 'trialing' | 'active' | 'past_due' | 'cancelled';
export type DbReportStatus = 'open' | 'reviewing' | 'resolved_removed' | 'dismissed';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          account_status: 'active'|'suspended';
          id: string;
          email: string;
          full_name: string;
          avatar_url: string | null;
          phone: string | null;
          bio: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string;
          avatar_url?: string | null;
          phone?: string | null;
          bio?: string | null;
        };
        Update: {
          full_name?: string;
          avatar_url?: string | null;
          phone?: string | null;
          bio?: string | null;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          id: string;
          user_id: string;
          role: DbAppRole;
          granted_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          role: DbAppRole;
          granted_by?: string | null;
        };
        Update: never;
        Relationships: [];
      };
      user_preferences: {
        Row: {
          user_id: string;
          preferred_locale: 'en' | 'fr' | 'ar';
          preferred_currency: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          preferred_locale?: 'en' | 'fr' | 'ar';
          preferred_currency?: string;
        };
        Update: {
          preferred_locale?: 'en' | 'fr' | 'ar';
          preferred_currency?: string;
        };
        Relationships: [];
      };
      host_profiles: {
        Row: {
          hosting_suspended:boolean;
          id: string;
          user_id: string;
          slug: string;
          display_name: string;
          city: string;
          country: string;
          bio: string;
          languages: string[];
          response_rate_pct: number;
          response_time_hours: number;
          avatar_url: string | null;
          is_verified: boolean;
          is_demo: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          slug: string;
          display_name: string;
          city?: string;
          country?: string;
          bio?: string;
          languages?: string[];
          avatar_url?: string | null;
          is_demo?: boolean;
        };
        Update: {
          display_name?: string;
          city?: string;
          country?: string;
          bio?: string;
          languages?: string[];
          avatar_url?: string | null;
        };
        Relationships: [];
      };
      currencies: {
        Row: {
          code: string;
          symbol: string;
          name: string;
          minor_digits: number;
          demo_rate_from_usd: number;
          is_demo_rate: boolean;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          code: string;
          symbol: string;
          name: string;
          minor_digits?: number;
          demo_rate_from_usd: number;
          is_demo_rate?: boolean;
          is_active?: boolean;
        };
        Update: {
          demo_rate_from_usd?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      countries: {
        Row: {
          code: string;
          name: string;
          default_currency_code: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          code: string;
          name: string;
          default_currency_code: string;
        };
        Update: {
          name?: string;
          default_currency_code?: string;
        };
        Relationships: [];
      };
      regions: {
        Row: {
          id: string;
          country_code: string;
          name: string;
          slug: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          country_code: string;
          name: string;
          slug: string;
        };
        Update: {
          name?: string;
        };
        Relationships: [];
      };
      cities: {
        Row: {
          id: string;
          region_id: string;
          country_code: string;
          name: string;
          slug: string;
          timezone: string;
          lat: number;
          lng: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          region_id: string;
          country_code: string;
          name: string;
          slug: string;
          timezone: string;
          lat: number;
          lng: number;
        };
        Update: {
          name?: string;
          timezone?: string;
        };
        Relationships: [];
      };
      properties: {
        Row: {
          map_location_known: boolean;
          id: string;
          host_id: string;
          slug: string;
          title: string;
          category_slug: string;
          city_id: string | null;
          city_name: string;
          region_name: string;
          country_name: string;
          timezone: string;
          lat: number;
          lng: number;
          bedrooms: number;
          beds: number;
          bathrooms: number;
          max_guests: number;
          min_stay_nights: number;
          cancellation_policy: DbCancellationPolicy;
          instant_book: boolean;
          wifi_mbps: number | null;
          workspace_details: string | null;
          description: string;
          highlights: string[];
          accessibility_features: string[];
          selected: boolean;
          status: DbPropertyStatus;
          rejection_reason: string | null;
          rating_avg: number;
          review_count: number;
          is_demo: boolean;
          published_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          host_id: string;
          slug: string;
          title: string;
          category_slug: string;
          city_id?: string | null;
          city_name: string;
          region_name: string;
          country_name: string;
          timezone?: string;
          lat: number;
          lng: number;
          bedrooms: number;
          beds: number;
          bathrooms: number;
          max_guests: number;
          min_stay_nights?: number;
          cancellation_policy?: DbCancellationPolicy;
          instant_book?: boolean;
          wifi_mbps?: number | null;
          workspace_details?: string | null;
          description: string;
          highlights?: string[];
          accessibility_features?: string[];
          selected?: boolean;
          status?: DbPropertyStatus;
          is_demo?: boolean;
        };
        Update: {
          title?: string;
          category_slug?: string;
          city_name?: string;
          region_name?: string;
          country_name?: string;
          timezone?: string;
          bedrooms?: number;
          beds?: number;
          bathrooms?: number;
          max_guests?: number;
          min_stay_nights?: number;
          cancellation_policy?: DbCancellationPolicy;
          instant_book?: boolean;
          wifi_mbps?: number | null;
          workspace_details?: string | null;
          description?: string;
          highlights?: string[];
          accessibility_features?: string[];
          status?: DbPropertyStatus;
          rejection_reason?: string | null;
        };
        Relationships: [];
      };
      property_amenities: { Row:{property_id:string;amenity_slug:string};Insert:never;Update:never;Relationships:[] };
      property_experiences: { Row:{property_id:string;experience_slug:string};Insert:never;Update:never;Relationships:[] };
      property_rules: { Row:{id:string;property_id:string;rule_text:string};Insert:never;Update:never;Relationships:[] };
      property_availability: { Row:{id:string;property_id:string;stay_date:string;is_available:boolean;override_nightly_minor:number|null};Insert:never;Update:never;Relationships:[] };
      reservation_guests: { Row:{reservation_id:string;guest_name:string;guest_email:string;guest_type:string};Insert:never;Update:never;Relationships:[] };
      conversation_participants: { Row:{conversation_id:string;user_id:string;role_in_thread:'guest'|'host';last_read_at:string|null};Insert:never;Update:never;Relationships:[] };
      property_images: {
        Row: {
          id: string;
          property_id: string;
          bucket_id: 'property-photos-public' | 'property-photos-private' | 'external-demo';
          storage_path: string;
          public_url: string | null;
          alt_text: string;
          sort_order: number;
          is_cover: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          bucket_id: 'property-photos-public' | 'property-photos-private' | 'external-demo';
          storage_path: string;
          public_url?: string | null;
          alt_text?: string;
          sort_order?: number;
          is_cover?: boolean;
        };
        Update: {
          alt_text?: string;
          sort_order?: number;
          is_cover?: boolean;
        };
        Relationships: [];
      };
      property_pricing: {
        Row: {
          property_id: string;
          base_nightly_minor: number;
          cleaning_fee_minor: number;
          currency_code: string;
          tax_rate_bps: number;
          service_fee_rate_bps: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          property_id: string;
          base_nightly_minor: number;
          cleaning_fee_minor?: number;
          currency_code?: string;
          tax_rate_bps?: number;
          service_fee_rate_bps?: number;
        };
        Update: {
          base_nightly_minor?: number;
          cleaning_fee_minor?: number;
          currency_code?: string;
        };
        Relationships: [];
      };
      property_offers: {
        Row: {
          id: string;
          property_id: string;
          discount_percent: number;
          label: string;
          valid_until: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          discount_percent: number;
          label: string;
          valid_until: string;
          is_active?: boolean;
        };
        Update: {
          discount_percent?: number;
          label?: string;
          valid_until?: string;
          is_active?: boolean;
        };
        Relationships: [];
      };
      property_blocked_dates: {
        Row: {
          id: string;
          property_id: string;
          start_date: string;
          end_date: string;
          stay_range: string;
          reason: string;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          start_date: string;
          end_date: string;
          reason?: string;
          created_by?: string | null;
        };
        Update: {
          start_date?: string;
          end_date?: string;
          reason?: string;
        };
        Relationships: [];
      };
      reservations: {
        Row: {
          id: string;
          property_id: string;
          guest_user_id: string;
          host_id: string;
          idempotency_key: string | null;
          check_in: string;
          check_out: string;
          stay_range: string;
          adults: number;
          children: number;
          infants: number;
          currency_code: string;
          total_minor: number;
          status: DbReservationStatus;
          message_to_host: string | null;
          is_demo: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      reservation_price_breakdowns: {
        Row: {
          reservation_id: string;
          nights: number;
          nightly_rate_minor: number;
          base_subtotal_minor: number;
          discount_minor: number;
          cleaning_fee_minor: number;
          taxes_minor: number;
          service_fee_minor: number;
          total_minor: number;
          currency_code: string;
          commission_percent: number;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      favorites: {
        Row: {
          user_id: string;
          property_id: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          property_id: string;
        };
        Update: never;
        Relationships: [];
      };
      saved_searches: {
        Row: {
          id: string;
          user_id: string;
          label: string;
          query_string: string;
          destination: string | null;
          category_slug: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          label: string;
          query_string?: string;
          destination?: string | null;
          category_slug?: string | null;
        };
        Update: never;
        Relationships: [];
      };
      reviews: {
        Row: {
          id: string;
          property_id: string;
          reservation_id: string | null;
          author_user_id: string;
          author_location: string;
          rating: number;
          comment: string;
          is_hidden: boolean;
          is_demo: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          reservation_id?: string | null;
          author_user_id: string;
          author_location?: string;
          rating: number;
          comment: string;
          is_demo?: boolean;
        };
        Update: {
          is_hidden?: boolean;
          comment?: string;
          rating?: number;
        };
        Relationships: [];
      };
      conversations: {
        Row: {
          id: string;
          property_id: string;
          reservation_id: string | null;
          subject: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          reservation_id?: string | null;
          subject?: string;
        };
        Update: {
          subject?: string;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          conversation_id: string;
          sender_user_id: string;
          body: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          sender_user_id: string;
          body: string;
        };
        Update: never;
        Relationships: [];
      };
      subscription_plans: {
        Row: {
          id: 'free' | 'pro';
          name: string;
          monthly_price_minor_usd: number;
          annual_price_minor_usd: number;
          max_properties: number;
          commission_percent: number;
          is_provisional: boolean;
          billing_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: never;
        Update: {
          monthly_price_minor_usd?: number;
          annual_price_minor_usd?: number;
          max_properties?: number;
          commission_percent?: number;
        };
        Relationships: [];
      };
      host_subscriptions: {
        Row: {
          id: string;
          host_id: string;
          plan_id: 'free' | 'pro';
          status: DbSubscriptionStatus;
          billing_active: boolean;
          current_period_end: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      listing_approval_history: {
        Row: {
          id: string;
          property_id: string;
          actor_user_id: string | null;
          previous_status: DbPropertyStatus | null;
          new_status: DbPropertyStatus;
          reason: string | null;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      notifications: { Row:{id:string;user_id:string;notification_type:string;title:string;body:string;href:string;channel:string;read_at:string|null;created_at:string};Insert:never;Update:{read_at:string|null};Relationships:[] };
      contact_inquiries:{Row:{id:string;user_id:string;name:string;email:string;message:string;created_at:string};Insert:never;Update:never;Relationships:[]};
      content_reports: {
        Row: {
          id: string;
          reporter_user_id: string;
          target_type: 'review' | 'property' | 'message';
          target_id: string;
          reason: string;
          status: DbReportStatus;
          resolved_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          reporter_user_id: string;
          target_type: 'review' | 'property' | 'message';
          target_id: string;
          reason: string;
        };
        Update: {
          status?: DbReportStatus;
          resolved_by?: string | null;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_user_id: string | null;
          actor_label: string;
          action: string;
          target_type: string;
          target_id: string;
          target_label: string;
          details: string;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      admin_account:{Args:{p_id:string;p_status?:string;p_role?:string};Returns:boolean};
      admin_host:{Args:{p_id:string;p_suspended?:boolean;p_verified?:boolean};Returns:boolean};
      admin_settings:{Args:{p_patch:Json};Returns:boolean};
      read_marketplace_settings:{Args:Record<string,never>;Returns:Json};
      set_inventory_range:{Args:{p_id:string;p_start:string;p_end:string;p_available:boolean};Returns:number};
      report_review:{Args:{p_id:string;p_reason:string};Returns:string};
      resolve_review_report:{Args:{p_id:string;p_remove:boolean};Returns:boolean};
      submit_contact:{Args:{p_message:string};Returns:string};
      save_listing:{Args:{p_payload:Json;p_submit?:boolean};Returns:string};
      edit_listing:{Args:{p_id:string;p_patch:Json};Returns:string};
      set_inventory_day:{Args:{p_id:string;p_date:string;p_available:boolean};Returns:boolean};
      public_calendar:{Args:Record<string,never>;Returns:{property_id:string;stay_date:string}[]};
      manage_remote_calendar_job:{Args:{p_id:string;p_ciphertext:string;p_action:string};Returns:Json};
      claim_remote_calendar_job:{Args:Record<string,never>;Returns:Json};
      finish_remote_calendar_job:{Args:{p_id:string;p_lease:string;p_ranges:Json;p_ok:boolean};Returns:boolean};
      replace_calendar_snapshot:{Args:{p_id:string;p_ranges:Json;p_clear:boolean};Returns:number};
      read_host_calendar_ranges:{Args:{p_id:string};Returns:{start_date:string;end_date:string}[]};
      manage_calendar_subscription:{Args:{p_id:string;p_rotate:boolean};Returns:string|null};
      read_calendar_subscription:{Args:{p_token:string};Returns:Json};
      read_reviews:{Args:Record<string,never>;Returns:{id:string;property_id:string;reservation_id:string|null;author_user_id:string|null;author_name:string;author_location:string;rating:number;comment:string;created_at:string}[]};
      start_conversation:{Args:{p_property_id:string;p_body:string};Returns:string};
      current_user_has_role: {
        Args: { target_role: DbAppRole };
        Returns: boolean;
      };
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      activate_host_profile: {
        Args: {
          p_display_name: string;
          p_slug: string;
          p_city?: string;
          p_country?: string;
          p_bio?: string;
        };
        Returns: Database['public']['Tables']['host_profiles']['Row'];
      };
      create_reservation_request: {
        Args: {
          p_property_id: string;
          p_check_in: string;
          p_check_out: string;
          p_adults: number;
          p_children?: number;
          p_infants?: number;
          p_guest_name?: string;
          p_guest_email?: string;
          p_message?: string | null;
          p_idempotency_key?: string | null;
        };
        Returns: Database['public']['Tables']['reservations']['Row'];
      };
      transition_reservation_status: {
        Args: {
          p_reservation_id: string;
          p_next_status: DbReservationStatus;
          p_note?: string | null;
        };
        Returns: Database['public']['Tables']['reservations']['Row'];
      };
      admin_moderate_listing: {
        Args: {
          p_property_id: string;
          p_next_status: DbPropertyStatus;
          p_reason?: string | null;
          p_selected?: boolean | null;
        };
        Returns: Database['public']['Tables']['properties']['Row'];
      };
    };
    Enums: {
      app_role: DbAppRole;
      property_status: DbPropertyStatus;
      reservation_status: DbReservationStatus;
      cancellation_policy: DbCancellationPolicy;
      subscription_status: DbSubscriptionStatus;
      report_status: DbReportStatus;
    };
  };
}
