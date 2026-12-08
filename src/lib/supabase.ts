import { createClient } from '@supabase/supabase-js'
const url = 'https://fcfudgyhqtoathlictwn.supabase.co'
const key = 'sb_publishable_VobfvCrcQBq1Qvk9qBRrGg_yB4TuMSs'
export const supabase = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } })
export type Role = 'super_admin' | 'office_admin' | 'inward_clerk' | 'outward_clerk' | 'officer' | 'section_employee' | 'auditor'
export const ROLES: Role[] = ['super_admin', 'office_admin', 'inward_clerk', 'outward_clerk', 'officer', 'section_employee', 'auditor']
export interface Office { id: string; code: string; name: string; name_te: string | null; year_type: 'calendar' | 'financial'; active: boolean; address: string | null }
export interface Section { id: string; office_id: string; code: string; name: string; name_te: string | null; active: boolean }
export interface Designation { id: string; name: string; name_te: string | null; rank: number }
export interface Profile { id: string; full_name: string; email: string | null; employee_code: string | null; phone: string | null; office_id: string | null; section_id: string | null; designation_id: string | null; active: boolean; lang: 'en' | 'te' }
export interface UserRole { id: string; user_id: string; office_id: string | null; section_id: string | null; role: Role }
export interface Inward { id: string; office_id: string; year_label: string; d_no: number; tracking_id: string; received_at: string; letter_no: string | null; letter_date: string | null; sender: string; sender_office: string | null; subject: string; reference_nos: string | null; priority: 'normal' | 'urgent' | 'most_urgent'; status: string; current_section_id: string | null; due_date: string | null; remarks: string | null; confidential: boolean }
export interface Outward { id: string; office_id: string; year_label: string; dispatch_no: number; tracking_id: string; recipient: string; letter_no: string | null; subject: string; dispatch_date: string; mode: string; postal_tracking_no: string | null; acknowledged: boolean; inward_id: string | null }
export function errText(e: unknown): string {
  const m = (e as { message?: string })?.message || String(e)
  if (/not permitted|row-level security|permission denied/i.test(m)) return 'You do not have permission for this action.'
  if (/duplicate key/i.test(m)) return 'This record already exists.'
  return m
}
