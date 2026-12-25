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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      academic_sessions: {
        Row: {
          ends: string
          id: string
          name: string
          school_id: string
          starts: string
        }
        ComputedFields: never
        Insert: {
          ends: string
          id?: string
          name: string
          school_id: string
          starts: string
        }
        Update: {
          ends?: string
          id?: string
          name?: string
          school_id?: string
          starts?: string
        }
        Relationships: [
          {
            foreignKeyName: "academic_sessions_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      allocations: {
        Row: {
          amount: number
          charge_id: string
          id: string
          payment_id: string
          school_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          charge_id: string
          id?: string
          payment_id: string
          school_id: string
        }
        Update: {
          amount?: number
          charge_id?: string
          id?: string
          payment_id?: string
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "allocations_school_id_charge_id_fkey"
            columns: ["school_id", "charge_id"]
            isOneToOne: false
            referencedRelation: "charges"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "allocations_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "allocations_school_id_payment_id_fkey"
            columns: ["school_id", "payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["school_id", "id"]
          },
        ]
      }
      approvals: {
        Row: {
          actor: string
          decision: string
          expense_id: string
          id: string
          note: string | null
          recorded: string | null
          school_id: string
        }
        ComputedFields: never
        Insert: {
          actor: string
          decision: string
          expense_id: string
          id?: string
          note?: string | null
          recorded?: string | null
          school_id: string
        }
        Update: {
          actor?: string
          decision?: string
          expense_id?: string
          id?: string
          note?: string | null
          recorded?: string | null
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "approvals_school_id_actor_fkey"
            columns: ["school_id", "actor"]
            isOneToOne: false
            referencedRelation: "staff_memberships"
            referencedColumns: ["school_id", "user_id"]
          },
          {
            foreignKeyName: "approvals_school_id_expense_id_fkey"
            columns: ["school_id", "expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "approvals_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor: string
          id: string
          recorded: string
          school_id: string
          target: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor: string
          id?: string
          recorded?: string
          school_id: string
          target?: string | null
        }
        Update: {
          action?: string
          actor?: string
          id?: string
          recorded?: string
          school_id?: string
          target?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      charges: {
        Row: {
          amount: number
          discount: number
          due: string
          enrollment_id: string
          id: string
          name: string
          school_id: string
          structure_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          discount?: number
          due: string
          enrollment_id: string
          id?: string
          name: string
          school_id: string
          structure_id?: string | null
        }
        Update: {
          amount?: number
          discount?: number
          due?: string
          enrollment_id?: string
          id?: string
          name?: string
          school_id?: string
          structure_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "charges_school_id_enrollment_id_fkey"
            columns: ["school_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "charges_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "charges_school_id_structure_id_fkey"
            columns: ["school_id", "structure_id"]
            isOneToOne: false
            referencedRelation: "fee_structures"
            referencedColumns: ["school_id", "id"]
          },
        ]
      }
      classes: {
        Row: {
          id: string
          name: string
          school_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
          school_id: string
        }
        Update: {
          id?: string
          name?: string
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "classes_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      department_members: {
        Row: {
          department_id: string
          expires: string | null
          id: string
          member: string
          school_id: string
        }
        ComputedFields: never
        Insert: {
          department_id: string
          expires?: string | null
          id?: string
          member: string
          school_id: string
        }
        Update: {
          department_id?: string
          expires?: string | null
          id?: string
          member?: string
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "department_members_school_id_department_id_fkey"
            columns: ["school_id", "department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "department_members_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "department_members_school_id_member_fkey"
            columns: ["school_id", "member"]
            isOneToOne: false
            referencedRelation: "staff_memberships"
            referencedColumns: ["school_id", "user_id"]
          },
        ]
      }
      departments: {
        Row: {
          branch: string
          id: string
          name: string
          parent_id: string | null
          school_id: string
          section_id: string | null
        }
        ComputedFields: never
        Insert: {
          branch: string
          id?: string
          name: string
          parent_id?: string | null
          school_id: string
          section_id?: string | null
        }
        Update: {
          branch?: string
          id?: string
          name?: string
          parent_id?: string | null
          school_id?: string
          section_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "departments_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "departments_school_id_parent_id_fkey"
            columns: ["school_id", "parent_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "departments_school_id_section_id_fkey"
            columns: ["school_id", "section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["school_id", "id"]
          },
        ]
      }
      documents: {
        Row: {
          created: string | null
          enrollment_id: string | null
          expense_id: string | null
          id: string
          name: string
          owner_id: string
          path: string
          ready: boolean
          school_id: string
        }
        ComputedFields: never
        Insert: {
          created?: string | null
          enrollment_id?: string | null
          expense_id?: string | null
          id?: string
          name: string
          owner_id: string
          path: string
          ready?: boolean
          school_id: string
        }
        Update: {
          created?: string | null
          enrollment_id?: string | null
          expense_id?: string | null
          id?: string
          name?: string
          owner_id?: string
          path?: string
          ready?: boolean
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_school_id_enrollment_id_fkey"
            columns: ["school_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "documents_school_id_expense_id_fkey"
            columns: ["school_id", "expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "documents_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_school_id_owner_id_fkey"
            columns: ["school_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "staff_memberships"
            referencedColumns: ["school_id", "user_id"]
          },
        ]
      }
      employees: {
        Row: {
          department_id: string
          id: string
          job: string
          name: string
          school_id: string
        }
        ComputedFields: never
        Insert: {
          department_id: string
          id?: string
          job: string
          name: string
          school_id: string
        }
        Update: {
          department_id?: string
          id?: string
          job?: string
          name?: string
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employees_school_id_department_id_fkey"
            columns: ["school_id", "department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "employees_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          id: string
          roll: string
          school_id: string
          section_id: string
          status: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          roll: string
          school_id: string
          section_id: string
          status?: string
          student_id: string
        }
        Update: {
          id?: string
          roll?: string
          school_id?: string
          section_id?: string
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_school_id_section_id_fkey"
            columns: ["school_id", "section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "enrollments_school_id_student_id_fkey"
            columns: ["school_id", "student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["school_id", "id"]
          },
        ]
      }
      examinations: {
        Row: {
          day: string
          eligible: boolean
          id: string
          name: string
          school_id: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          eligible: boolean
          id?: string
          name: string
          school_id: string
          session_id: string
        }
        Update: {
          day?: string
          eligible?: boolean
          id?: string
          name?: string
          school_id?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "examinations_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "examinations_school_id_session_id_fkey"
            columns: ["school_id", "session_id"]
            isOneToOne: false
            referencedRelation: "academic_sessions"
            referencedColumns: ["school_id", "id"]
          },
        ]
      }
      expense_reversals: {
        Row: {
          day: string
          expense_id: string
          id: string
          reason: string
          school_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          expense_id: string
          id?: string
          reason: string
          school_id: string
        }
        Update: {
          day?: string
          expense_id?: string
          id?: string
          reason?: string
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_reversals_school_id_expense_id_fkey"
            columns: ["school_id", "expense_id"]
            isOneToOne: true
            referencedRelation: "expenses"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "expense_reversals_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          allowances: number
          amount: number | null
          base: number
          day: string
          deductions: number
          department_id: string
          employee_id: string | null
          id: string
          name: string
          paid: string | null
          period: string | null
          reimbursement: number
          school_id: string
          status: string
          vendor: string | null
        }
        ComputedFields: never
        Insert: {
          allowances?: number
          amount?: never
          base: number
          day: string
          deductions?: number
          department_id: string
          employee_id?: string | null
          id?: string
          name: string
          paid?: string | null
          period?: string | null
          reimbursement?: number
          school_id: string
          status: string
          vendor?: string | null
        }
        Update: {
          allowances?: number
          amount?: never
          base?: number
          day?: string
          deductions?: number
          department_id?: string
          employee_id?: string | null
          id?: string
          name?: string
          paid?: string | null
          period?: string | null
          reimbursement?: number
          school_id?: string
          status?: string
          vendor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expenses_school_id_department_id_fkey"
            columns: ["school_id", "department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "expenses_school_id_employee_id_fkey"
            columns: ["school_id", "employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "expenses_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      fee_accounts: {
        Row: {
          id: string
          school_id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          school_id: string
          student_id: string
        }
        Update: {
          id?: string
          school_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fee_accounts_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fee_accounts_school_id_student_id_fkey"
            columns: ["school_id", "student_id"]
            isOneToOne: true
            referencedRelation: "students"
            referencedColumns: ["school_id", "id"]
          },
        ]
      }
      fee_structures: {
        Row: {
          amount: number
          due: string
          id: string
          name: string
          school_id: string
          section_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          due: string
          id?: string
          name: string
          school_id: string
          section_id: string
        }
        Update: {
          amount?: number
          due?: string
          id?: string
          name?: string
          school_id?: string
          section_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fee_structures_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fee_structures_school_id_section_id_fkey"
            columns: ["school_id", "section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["school_id", "id"]
          },
        ]
      }
      guardians: {
        Row: {
          id: string
          name: string
          phone: string
          school_id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
          phone: string
          school_id: string
          student_id: string
        }
        Update: {
          id?: string
          name?: string
          phone?: string
          school_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "guardians_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guardians_school_id_student_id_fkey"
            columns: ["school_id", "student_id"]
            isOneToOne: true
            referencedRelation: "students"
            referencedColumns: ["school_id", "id"]
          },
        ]
      }
      import_batches: {
        Row: {
          id: string
          rows_count: number
          school_id: string
          section_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          rows_count: number
          school_id: string
          section_id: string
          token: string
        }
        Update: {
          id?: string
          rows_count?: number
          school_id?: string
          section_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "import_batches_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_batches_school_id_section_id_fkey"
            columns: ["school_id", "section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["school_id", "id"]
          },
        ]
      }
      invites: {
        Row: {
          email: string
          expires: string | null
          id: string
          issuer: string
          school_id: string
        }
        ComputedFields: never
        Insert: {
          email: string
          expires?: string | null
          id?: string
          issuer: string
          school_id: string
        }
        Update: {
          email?: string
          expires?: string | null
          id?: string
          issuer?: string
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invites_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invites_school_id_issuer_fkey"
            columns: ["school_id", "issuer"]
            isOneToOne: false
            referencedRelation: "staff_memberships"
            referencedColumns: ["school_id", "user_id"]
          },
        ]
      }
      payments: {
        Row: {
          actor: string
          amount: number
          day: string
          id: string
          method: string
          receipt: string
          school_id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          actor: string
          amount: number
          day: string
          id?: string
          method: string
          receipt: string
          school_id: string
          student_id: string
        }
        Update: {
          actor?: string
          amount?: number
          day?: string
          id?: string
          method?: string
          receipt?: string
          school_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_school_id_actor_fkey"
            columns: ["school_id", "actor"]
            isOneToOne: false
            referencedRelation: "staff_memberships"
            referencedColumns: ["school_id", "user_id"]
          },
          {
            foreignKeyName: "payments_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_school_id_student_id_fkey"
            columns: ["school_id", "student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["school_id", "id"]
          },
        ]
      }
      results: {
        Row: {
          earned: number
          enrollment_id: string
          id: string
          school_id: string
          subject_id: string
        }
        ComputedFields: never
        Insert: {
          earned: number
          enrollment_id: string
          id?: string
          school_id: string
          subject_id: string
        }
        Update: {
          earned?: number
          enrollment_id?: string
          id?: string
          school_id?: string
          subject_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "results_school_id_enrollment_id_fkey"
            columns: ["school_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "results_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "results_school_id_subject_id_fkey"
            columns: ["school_id", "subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["school_id", "id"]
          },
        ]
      }
      reversals: {
        Row: {
          day: string
          id: string
          payment_id: string
          reason: string
          school_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          id?: string
          payment_id: string
          reason: string
          school_id: string
        }
        Update: {
          day?: string
          id?: string
          payment_id?: string
          reason?: string
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reversals_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reversals_school_id_payment_id_fkey"
            columns: ["school_id", "payment_id"]
            isOneToOne: true
            referencedRelation: "payments"
            referencedColumns: ["school_id", "id"]
          },
        ]
      }
      roles: {
        Row: {
          ceiling: string[]
          id: string
          name: string
          rights: string[]
          school_id: string
        }
        ComputedFields: never
        Insert: {
          ceiling?: string[]
          id?: string
          name: string
          rights?: string[]
          school_id: string
        }
        Update: {
          ceiling?: string[]
          id?: string
          name?: string
          rights?: string[]
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "roles_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          cross_grade: boolean
          id: string
          include_ties: boolean
          name: string
          threshold: number | null
          timezone: string
        }
        ComputedFields: never
        Insert: {
          cross_grade?: boolean
          id?: string
          include_ties?: boolean
          name: string
          threshold?: number | null
          timezone?: string
        }
        Update: {
          cross_grade?: boolean
          id?: string
          include_ties?: boolean
          name?: string
          threshold?: number | null
          timezone?: string
        }
        Relationships: []
      }
      sections: {
        Row: {
          class_id: string
          id: string
          name: string
          school_id: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          id?: string
          name: string
          school_id: string
          session_id: string
        }
        Update: {
          class_id?: string
          id?: string
          name?: string
          school_id?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sections_school_id_class_id_fkey"
            columns: ["school_id", "class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "sections_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sections_school_id_session_id_fkey"
            columns: ["school_id", "session_id"]
            isOneToOne: false
            referencedRelation: "academic_sessions"
            referencedColumns: ["school_id", "id"]
          },
        ]
      }
      staff_memberships: {
        Row: {
          active: boolean
          name: string | null
          principal: boolean
          school_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          name?: string | null
          principal?: boolean
          school_id: string
          user_id: string
        }
        Update: {
          active?: boolean
          name?: string | null
          principal?: boolean
          school_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_memberships_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_plans: {
        Row: {
          id: string
          member: string
          name: string
          review: string | null
          school_id: string
          status: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          member: string
          name: string
          review?: string | null
          school_id: string
          status?: string | null
        }
        Update: {
          id?: string
          member?: string
          name?: string
          review?: string | null
          school_id?: string
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_plans_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_plans_school_id_member_fkey"
            columns: ["school_id", "member"]
            isOneToOne: false
            referencedRelation: "staff_memberships"
            referencedColumns: ["school_id", "user_id"]
          },
        ]
      }
      students: {
        Row: {
          admission: string
          archived: boolean
          id: string
          name: string
          phone: string
          school_id: string
        }
        ComputedFields: never
        Insert: {
          admission: string
          archived?: boolean
          id?: string
          name: string
          phone: string
          school_id: string
        }
        Update: {
          admission?: string
          archived?: boolean
          id?: string
          name?: string
          phone?: string
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "students_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      subjects: {
        Row: {
          exam_id: string
          id: string
          name: string
          possible: number
          school_id: string
        }
        ComputedFields: never
        Insert: {
          exam_id: string
          id?: string
          name: string
          possible: number
          school_id: string
        }
        Update: {
          exam_id?: string
          id?: string
          name?: string
          possible?: number
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subjects_school_id_exam_id_fkey"
            columns: ["school_id", "exam_id"]
            isOneToOne: false
            referencedRelation: "examinations"
            referencedColumns: ["school_id", "id"]
          },
          {
            foreignKeyName: "subjects_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_assignments: {
        Row: {
          ends: string
          entry: boolean
          id: string
          member: string
          school_id: string
          section_id: string
          starts: string
        }
        ComputedFields: never
        Insert: {
          ends: string
          entry: boolean
          id?: string
          member: string
          school_id: string
          section_id: string
          starts: string
        }
        Update: {
          ends?: string
          entry?: boolean
          id?: string
          member?: string
          school_id?: string
          section_id?: string
          starts?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_assignments_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_assignments_school_id_member_fkey"
            columns: ["school_id", "member"]
            isOneToOne: false
            referencedRelation: "staff_memberships"
            referencedColumns: ["school_id", "user_id"]
          },
          {
            foreignKeyName: "teacher_assignments_school_id_section_id_fkey"
            columns: ["school_id", "section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["school_id", "id"]
          },
        ]
      }
      user_roles: {
        Row: {
          expires: string | null
          id: string
          member: string
          role_id: string
          school_id: string
        }
        ComputedFields: never
        Insert: {
          expires?: string | null
          id?: string
          member: string
          role_id: string
          school_id: string
        }
        Update: {
          expires?: string | null
          id?: string
          member?: string
          role_id?: string
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_school_id_member_fkey"
            columns: ["school_id", "member"]
            isOneToOne: false
            referencedRelation: "staff_memberships"
            referencedColumns: ["school_id", "user_id"]
          },
          {
            foreignKeyName: "user_roles_school_id_role_id_fkey"
            columns: ["school_id", "role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["school_id", "id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      office_request: {
        Args: { op: string; p?: Json; s: string }
        Returns: Json
      }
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

