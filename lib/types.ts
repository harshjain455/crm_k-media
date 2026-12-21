export type Role = "admin" | "bde";

export type Profile = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  role: Role;
  is_active: boolean;
  is_available: boolean;
  created_at: string;
};

export type LeadStatus =
  | "new" | "contacted" | "interested" | "not_interested" | "follow_up"
  | "meeting" | "proposal" | "negotiation" | "converted" | "lost";

export type Lead = {
  id: string;
  lead_no: number;
  created_at: string;
  customer_name: string;
  phone: string;
  business_name: string | null;
  service_required: string | null;
  lead_source: string;
  campaign: string | null;
  first_message: string | null;
  assigned_bde_id: string | null;
  assigned_at: string | null;
  status: LeadStatus;
  estimated_budget: number | null;
  follow_up_at: string | null;
  last_contacted_at: string | null;
  deal_value: number | null;
  remarks: string | null;
  last_inbound_at: string | null;
  updated_at: string;
};

export type AppSettings = {
  id: number;
  auto_assign: boolean;
  notify_bde_whatsapp: boolean;
  notify_template_name: string;
  notify_template_lang: string;
  services: string[];
};

export type DashboardStats = {
  total: number; today: number; new: number; pending_followups: number;
  overdue_followups: number; interested: number; converted: number; lost: number;
  unassigned: number; converted_value: number;
  by_status: Partial<Record<LeadStatus, number>>;
  by_source: { source: string; n: number }[];
  open_count: number; open_pipeline: number;
  daily: { d: string; n: number }[];
};

export type BdePerformance = {
  bde_id: string; full_name: string; is_active: boolean; is_available: boolean;
  assigned: number; contacted: number; converted: number; revenue: number;
};
