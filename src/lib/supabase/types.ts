export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '14.18'
  }
  public: {
    Tables: {
      account_pockets: {
        Row: {
          account_id: string
          active: boolean
          balance: number
          created_at: string
          id: string
          name: string
          target_amount: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          account_id: string
          active?: boolean
          balance?: number
          created_at?: string
          id?: string
          name: string
          target_amount?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          account_id?: string
          active?: boolean
          balance?: number
          created_at?: string
          id?: string
          name?: string
          target_amount?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'account_pockets_account_id_fkey'
            columns: ['account_id']
            isOneToOne: false
            referencedRelation: 'financial_accounts'
            referencedColumns: ['id']
          },
        ]
      }
      assignment_participants: {
        Row: {
          assignment_id: string
          created_at: string
          id: string
          is_responsible: boolean
          participant_name: string | null
          user_id: string | null
        }
        Insert: {
          assignment_id: string
          created_at?: string
          id?: string
          is_responsible?: boolean
          participant_name?: string | null
          user_id?: string | null
        }
        Update: {
          assignment_id?: string
          created_at?: string
          id?: string
          is_responsible?: boolean
          participant_name?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'assignment_participants_assignment_id_fkey'
            columns: ['assignment_id']
            isOneToOne: false
            referencedRelation: 'assignments'
            referencedColumns: ['id']
          },
        ]
      }
      assignment_reminders: {
        Row: {
          assignment_id: string
          created_at: string
          enabled: boolean
          id: string
          minutes_before: number
          user_id: string
        }
        Insert: {
          assignment_id: string
          created_at?: string
          enabled?: boolean
          id?: string
          minutes_before: number
          user_id: string
        }
        Update: {
          assignment_id?: string
          created_at?: string
          enabled?: boolean
          id?: string
          minutes_before?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'assignment_reminders_assignment_id_fkey'
            columns: ['assignment_id']
            isOneToOne: false
            referencedRelation: 'assignments'
            referencedColumns: ['id']
          },
        ]
      }
      assignments: {
        Row: {
          ai_extracted: boolean
          all_day: boolean
          created_at: string
          created_by: string
          description: string | null
          end_at: string | null
          id: string
          location: string | null
          organization_id: string | null
          owner_id: string | null
          scope: Database['public']['Enums']['assignment_scope']
          source_document_id: string | null
          start_at: string
          status: Database['public']['Enums']['assignment_status']
          title: string
          updated_at: string
        }
        Insert: {
          ai_extracted?: boolean
          all_day?: boolean
          created_at?: string
          created_by: string
          description?: string | null
          end_at?: string | null
          id?: string
          location?: string | null
          organization_id?: string | null
          owner_id?: string | null
          scope: Database['public']['Enums']['assignment_scope']
          source_document_id?: string | null
          start_at: string
          status?: Database['public']['Enums']['assignment_status']
          title: string
          updated_at?: string
        }
        Update: {
          ai_extracted?: boolean
          all_day?: boolean
          created_at?: string
          created_by?: string
          description?: string | null
          end_at?: string | null
          id?: string
          location?: string | null
          organization_id?: string | null
          owner_id?: string | null
          scope?: Database['public']['Enums']['assignment_scope']
          source_document_id?: string | null
          start_at?: string
          status?: Database['public']['Enums']['assignment_status']
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'assignments_organization_id_fkey'
            columns: ['organization_id']
            isOneToOne: false
            referencedRelation: 'organizations'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'assignments_source_document_id_fkey'
            columns: ['source_document_id']
            isOneToOne: false
            referencedRelation: 'documents'
            referencedColumns: ['id']
          },
        ]
      }
      budget_categories: {
        Row: {
          allocated_amount: number
          budget_id: string
          category_id: string
          created_at: string
          id: string
        }
        Insert: {
          allocated_amount: number
          budget_id: string
          category_id: string
          created_at?: string
          id?: string
        }
        Update: {
          allocated_amount?: number
          budget_id?: string
          category_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'budget_categories_budget_id_fkey'
            columns: ['budget_id']
            isOneToOne: false
            referencedRelation: 'monthly_budgets'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'budget_categories_category_id_fkey'
            columns: ['category_id']
            isOneToOne: false
            referencedRelation: 'financial_categories'
            referencedColumns: ['id']
          },
        ]
      }
      calendar_connections: {
        Row: {
          access_secret_ref: string | null
          calendar_id: string
          created_at: string
          google_email: string | null
          id: string
          is_active: boolean
          provider: string
          refresh_secret_ref: string | null
          token_expires_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          access_secret_ref?: string | null
          calendar_id?: string
          created_at?: string
          google_email?: string | null
          id?: string
          is_active?: boolean
          provider?: string
          refresh_secret_ref?: string | null
          token_expires_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          access_secret_ref?: string | null
          calendar_id?: string
          created_at?: string
          google_email?: string | null
          id?: string
          is_active?: boolean
          provider?: string
          refresh_secret_ref?: string | null
          token_expires_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      calendar_syncs: {
        Row: {
          assignment_id: string
          connection_id: string | null
          created_at: string
          error_message: string | null
          external_event_id: string | null
          id: string
          last_synced_at: string | null
          status: Database['public']['Enums']['sync_status']
          updated_at: string
          user_id: string
        }
        Insert: {
          assignment_id: string
          connection_id?: string | null
          created_at?: string
          error_message?: string | null
          external_event_id?: string | null
          id?: string
          last_synced_at?: string | null
          status?: Database['public']['Enums']['sync_status']
          updated_at?: string
          user_id: string
        }
        Update: {
          assignment_id?: string
          connection_id?: string | null
          created_at?: string
          error_message?: string | null
          external_event_id?: string | null
          id?: string
          last_synced_at?: string | null
          status?: Database['public']['Enums']['sync_status']
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'calendar_syncs_assignment_id_fkey'
            columns: ['assignment_id']
            isOneToOne: false
            referencedRelation: 'assignments'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'calendar_syncs_connection_id_fkey'
            columns: ['connection_id']
            isOneToOne: false
            referencedRelation: 'calendar_connections'
            referencedColumns: ['id']
          },
        ]
      }
      credit_card_installments: {
        Row: {
          amount: number
          created_at: string
          due_date: string
          id: string
          installment_number: number
          paid: boolean
          paid_at: string | null
          purchase_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          due_date: string
          id?: string
          installment_number: number
          paid?: boolean
          paid_at?: string | null
          purchase_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          due_date?: string
          id?: string
          installment_number?: number
          paid?: boolean
          paid_at?: string | null
          purchase_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'credit_card_installments_purchase_id_fkey'
            columns: ['purchase_id']
            isOneToOne: false
            referencedRelation: 'credit_card_purchases'
            referencedColumns: ['id']
          },
        ]
      }
      credit_card_purchases: {
        Row: {
          card_id: string
          category_id: string | null
          created_at: string
          description: string
          id: string
          installments: number
          purchase_date: string
          total_amount: number
          user_id: string
        }
        Insert: {
          card_id: string
          category_id?: string | null
          created_at?: string
          description: string
          id?: string
          installments?: number
          purchase_date: string
          total_amount: number
          user_id: string
        }
        Update: {
          card_id?: string
          category_id?: string | null
          created_at?: string
          description?: string
          id?: string
          installments?: number
          purchase_date?: string
          total_amount?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'credit_card_purchases_card_id_fkey'
            columns: ['card_id']
            isOneToOne: false
            referencedRelation: 'credit_cards'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'credit_card_purchases_category_id_fkey'
            columns: ['category_id']
            isOneToOne: false
            referencedRelation: 'financial_categories'
            referencedColumns: ['id']
          },
        ]
      }
      credit_cards: {
        Row: {
          active: boolean
          created_at: string
          credit_limit: number | null
          current_balance: number
          cutoff_day: number | null
          id: string
          institution: string | null
          interest_rate: number | null
          last_four: string | null
          name: string
          payment_day: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          credit_limit?: number | null
          current_balance?: number
          cutoff_day?: number | null
          id?: string
          institution?: string | null
          interest_rate?: number | null
          last_four?: string | null
          name: string
          payment_day?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          credit_limit?: number | null
          current_balance?: number
          cutoff_day?: number | null
          id?: string
          institution?: string | null
          interest_rate?: number | null
          last_four?: string | null
          name?: string
          payment_day?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      debt_payments: {
        Row: {
          amount: number
          created_at: string
          debt_id: string
          id: string
          interest_amount: number | null
          notes: string | null
          paid_at: string
          principal_amount: number | null
          reference: string | null
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          debt_id: string
          id?: string
          interest_amount?: number | null
          notes?: string | null
          paid_at?: string
          principal_amount?: number | null
          reference?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          debt_id?: string
          id?: string
          interest_amount?: number | null
          notes?: string | null
          paid_at?: string
          principal_amount?: number | null
          reference?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'debt_payments_debt_id_fkey'
            columns: ['debt_id']
            isOneToOne: false
            referencedRelation: 'debts'
            referencedColumns: ['id']
          },
        ]
      }
      debts: {
        Row: {
          active: boolean
          created_at: string
          current_balance: number
          debt_type: string
          end_date: string | null
          id: string
          institution: string | null
          interest_rate: number | null
          monthly_payment: number | null
          name: string
          notes: string | null
          original_amount: number
          payment_day: number | null
          remaining_installments: number | null
          start_date: string | null
          total_installments: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          current_balance: number
          debt_type: string
          end_date?: string | null
          id?: string
          institution?: string | null
          interest_rate?: number | null
          monthly_payment?: number | null
          name: string
          notes?: string | null
          original_amount: number
          payment_day?: number | null
          remaining_installments?: number | null
          start_date?: string | null
          total_installments?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          current_balance?: number
          debt_type?: string
          end_date?: string | null
          id?: string
          institution?: string | null
          interest_rate?: number | null
          monthly_payment?: number | null
          name?: string
          notes?: string | null
          original_amount?: number
          payment_day?: number | null
          remaining_installments?: number | null
          start_date?: string | null
          total_installments?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      documents: {
        Row: {
          created_at: string
          extracted_text: string | null
          file_name: string
          file_size: number | null
          id: string
          mime_type: string
          organization_id: string | null
          status: Database['public']['Enums']['document_status']
          storage_path: string
          updated_at: string
          uploaded_by: string
        }
        Insert: {
          created_at?: string
          extracted_text?: string | null
          file_name: string
          file_size?: number | null
          id?: string
          mime_type: string
          organization_id?: string | null
          status?: Database['public']['Enums']['document_status']
          storage_path: string
          updated_at?: string
          uploaded_by: string
        }
        Update: {
          created_at?: string
          extracted_text?: string | null
          file_name?: string
          file_size?: number | null
          id?: string
          mime_type?: string
          organization_id?: string | null
          status?: Database['public']['Enums']['document_status']
          storage_path?: string
          updated_at?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: 'documents_organization_id_fkey'
            columns: ['organization_id']
            isOneToOne: false
            referencedRelation: 'organizations'
            referencedColumns: ['id']
          },
        ]
      }
      extraction_jobs: {
        Row: {
          confidence: number | null
          created_at: string
          document_id: string
          error_message: string | null
          extracted_data: Json | null
          id: string
          processed_at: string | null
          provider: string
          requested_by: string
          status: Database['public']['Enums']['extraction_status']
        }
        Insert: {
          confidence?: number | null
          created_at?: string
          document_id: string
          error_message?: string | null
          extracted_data?: Json | null
          id?: string
          processed_at?: string | null
          provider?: string
          requested_by: string
          status?: Database['public']['Enums']['extraction_status']
        }
        Update: {
          confidence?: number | null
          created_at?: string
          document_id?: string
          error_message?: string | null
          extracted_data?: Json | null
          id?: string
          processed_at?: string | null
          provider?: string
          requested_by?: string
          status?: Database['public']['Enums']['extraction_status']
        }
        Relationships: [
          {
            foreignKeyName: 'extraction_jobs_document_id_fkey'
            columns: ['document_id']
            isOneToOne: false
            referencedRelation: 'documents'
            referencedColumns: ['id']
          },
        ]
      }
      financial_accounts: {
        Row: {
          account_type: string
          active: boolean
          created_at: string
          currency: string
          id: string
          initial_balance: number
          institution: string | null
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          account_type: string
          active?: boolean
          created_at?: string
          currency?: string
          id?: string
          initial_balance?: number
          institution?: string | null
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_type?: string
          active?: boolean
          created_at?: string
          currency?: string
          id?: string
          initial_balance?: number
          institution?: string | null
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      financial_categories: {
        Row: {
          color: string | null
          created_at: string
          icon: string | null
          id: string
          is_default: boolean
          name: string
          transaction_type: Database['public']['Enums']['financial_transaction_type']
          user_id: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          is_default?: boolean
          name: string
          transaction_type: Database['public']['Enums']['financial_transaction_type']
          user_id: string
        }
        Update: {
          color?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          is_default?: boolean
          name?: string
          transaction_type?: Database['public']['Enums']['financial_transaction_type']
          user_id?: string
        }
        Relationships: []
      }
      financial_transactions: {
        Row: {
          account_id: string | null
          amount: number
          category_id: string | null
          created_at: string
          description: string
          id: string
          is_transfer: boolean
          notes: string | null
          related_card_purchase_id: string | null
          related_obligation_id: string | null
          transaction_date: string
          transaction_type: Database['public']['Enums']['financial_transaction_type']
          updated_at: string
          user_id: string
        }
        Insert: {
          account_id?: string | null
          amount: number
          category_id?: string | null
          created_at?: string
          description: string
          id?: string
          is_transfer?: boolean
          notes?: string | null
          related_card_purchase_id?: string | null
          related_obligation_id?: string | null
          transaction_date: string
          transaction_type: Database['public']['Enums']['financial_transaction_type']
          updated_at?: string
          user_id: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          category_id?: string | null
          created_at?: string
          description?: string
          id?: string
          is_transfer?: boolean
          notes?: string | null
          related_card_purchase_id?: string | null
          related_obligation_id?: string | null
          transaction_date?: string
          transaction_type?: Database['public']['Enums']['financial_transaction_type']
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'financial_transactions_account_id_fkey'
            columns: ['account_id']
            isOneToOne: false
            referencedRelation: 'financial_accounts'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'financial_transactions_category_id_fkey'
            columns: ['category_id']
            isOneToOne: false
            referencedRelation: 'financial_categories'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'financial_transactions_related_card_purchase_id_fkey'
            columns: ['related_card_purchase_id']
            isOneToOne: false
            referencedRelation: 'credit_card_purchases'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'financial_transactions_related_obligation_id_fkey'
            columns: ['related_obligation_id']
            isOneToOne: false
            referencedRelation: 'payment_obligations'
            referencedColumns: ['id']
          },
        ]
      }
      monthly_budgets: {
        Row: {
          created_at: string
          id: string
          month: string
          name: string
          total_amount: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          month: string
          name: string
          total_amount: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          month?: string
          name?: string
          total_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          channel: string
          created_at: string
          id: string
          message: string
          read_at: string | null
          related_assignment_id: string | null
          related_obligation_id: string | null
          scheduled_at: string
          sent_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          channel?: string
          created_at?: string
          id?: string
          message: string
          read_at?: string | null
          related_assignment_id?: string | null
          related_obligation_id?: string | null
          scheduled_at: string
          sent_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          channel?: string
          created_at?: string
          id?: string
          message?: string
          read_at?: string | null
          related_assignment_id?: string | null
          related_obligation_id?: string | null
          scheduled_at?: string
          sent_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'notifications_related_assignment_id_fkey'
            columns: ['related_assignment_id']
            isOneToOne: false
            referencedRelation: 'assignments'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'notifications_related_obligation_id_fkey'
            columns: ['related_obligation_id']
            isOneToOne: false
            referencedRelation: 'payment_obligations'
            referencedColumns: ['id']
          },
        ]
      }
      obligation_payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          notes: string | null
          obligation_id: string
          payment_date: string
          receipt_path: string | null
          transaction_id: string | null
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          notes?: string | null
          obligation_id: string
          payment_date?: string
          receipt_path?: string | null
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          notes?: string | null
          obligation_id?: string
          payment_date?: string
          receipt_path?: string | null
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'obligation_payments_obligation_id_fkey'
            columns: ['obligation_id']
            isOneToOne: false
            referencedRelation: 'payment_obligations'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'obligation_payments_transaction_id_fkey'
            columns: ['transaction_id']
            isOneToOne: false
            referencedRelation: 'financial_transactions'
            referencedColumns: ['id']
          },
        ]
      }
      organization_members: {
        Row: {
          id: string
          joined_at: string
          organization_id: string
          role: Database['public']['Enums']['org_role']
          user_id: string
        }
        Insert: {
          id?: string
          joined_at?: string
          organization_id: string
          role?: Database['public']['Enums']['org_role']
          user_id: string
        }
        Update: {
          id?: string
          joined_at?: string
          organization_id?: string
          role?: Database['public']['Enums']['org_role']
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'organization_members_organization_id_fkey'
            columns: ['organization_id']
            isOneToOne: false
            referencedRelation: 'organizations'
            referencedColumns: ['id']
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      payment_obligations: {
        Row: {
          amount: number
          card_id: string | null
          created_at: string
          debt_id: string | null
          due_date: string
          id: string
          name: string
          notes: string | null
          occurrence_key: string | null
          paid_amount: number
          paid_at: string | null
          recurring_obligation_id: string | null
          status: Database['public']['Enums']['obligation_status']
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          card_id?: string | null
          created_at?: string
          debt_id?: string | null
          due_date: string
          id?: string
          name: string
          notes?: string | null
          occurrence_key?: string | null
          paid_amount?: number
          paid_at?: string | null
          recurring_obligation_id?: string | null
          status?: Database['public']['Enums']['obligation_status']
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          card_id?: string | null
          created_at?: string
          debt_id?: string | null
          due_date?: string
          id?: string
          name?: string
          notes?: string | null
          occurrence_key?: string | null
          paid_amount?: number
          paid_at?: string | null
          recurring_obligation_id?: string | null
          status?: Database['public']['Enums']['obligation_status']
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'payment_obligations_card_id_fkey'
            columns: ['card_id']
            isOneToOne: false
            referencedRelation: 'credit_cards'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'payment_obligations_debt_id_fkey'
            columns: ['debt_id']
            isOneToOne: false
            referencedRelation: 'debts'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'payment_obligations_recurring_obligation_id_fkey'
            columns: ['recurring_obligation_id']
            isOneToOne: false
            referencedRelation: 'recurring_obligations'
            referencedColumns: ['id']
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          currency: string
          full_name: string | null
          id: string
          timezone: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          currency?: string
          full_name?: string | null
          id: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          currency?: string
          full_name?: string | null
          id?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      recurring_obligations: {
        Row: {
          active: boolean
          amount: number
          auto_generate: boolean
          category_id: string | null
          created_at: string
          description: string | null
          end_date: string | null
          first_due_date: string
          frequency: Database['public']['Enums']['recurrence_frequency']
          id: string
          name: string
          next_due_date: string
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          amount: number
          auto_generate?: boolean
          category_id?: string | null
          created_at?: string
          description?: string | null
          end_date?: string | null
          first_due_date: string
          frequency: Database['public']['Enums']['recurrence_frequency']
          id?: string
          name: string
          next_due_date: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          amount?: number
          auto_generate?: boolean
          category_id?: string | null
          created_at?: string
          description?: string | null
          end_date?: string | null
          first_due_date?: string
          frequency?: Database['public']['Enums']['recurrence_frequency']
          id?: string
          name?: string
          next_due_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'recurring_obligations_category_id_fkey'
            columns: ['category_id']
            isOneToOne: false
            referencedRelation: 'financial_categories'
            referencedColumns: ['id']
          },
        ]
      }
      savings_goals: {
        Row: {
          active: boolean
          created_at: string
          current_amount: number
          id: string
          name: string
          target_amount: number
          target_date: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          current_amount?: number
          id?: string
          name: string
          target_amount: number
          target_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          current_amount?: number
          id?: string
          name?: string
          target_amount?: number
          target_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_access_assignment: { Args: { p_id: string }; Returns: boolean }
      can_manage_assignment: { Args: { p_id: string }; Returns: boolean }
      has_org_role: {
        Args: {
          p_org: string
          p_roles: Database['public']['Enums']['org_role'][]
        }
        Returns: boolean
      }
      is_org_member: { Args: { p_org: string }; Returns: boolean }
    }
    Enums: {
      assignment_scope: 'personal' | 'organization'
      assignment_status: 'pending' | 'confirmed' | 'completed' | 'cancelled'
      document_status: 'uploaded' | 'processing' | 'completed' | 'failed'
      extraction_status: 'pending' | 'processing' | 'review' | 'completed' | 'failed'
      financial_transaction_type: 'income' | 'expense'
      obligation_status: 'pending' | 'partial' | 'paid' | 'overdue' | 'cancelled'
      org_role: 'owner' | 'admin' | 'editor' | 'member' | 'viewer'
      recurrence_frequency: 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'yearly'
      sync_status: 'pending' | 'synced' | 'failed' | 'deleted'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      assignment_scope: ['personal', 'organization'],
      assignment_status: ['pending', 'confirmed', 'completed', 'cancelled'],
      document_status: ['uploaded', 'processing', 'completed', 'failed'],
      extraction_status: ['pending', 'processing', 'review', 'completed', 'failed'],
      financial_transaction_type: ['income', 'expense'],
      obligation_status: ['pending', 'partial', 'paid', 'overdue', 'cancelled'],
      org_role: ['owner', 'admin', 'editor', 'member', 'viewer'],
      recurrence_frequency: ['weekly', 'biweekly', 'monthly', 'quarterly', 'yearly'],
      sync_status: ['pending', 'synced', 'failed', 'deleted'],
    },
  },
} as const
