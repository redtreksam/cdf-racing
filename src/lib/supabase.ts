import { BookOpen, FileText, ShieldCheck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type RaceStatus = 'upcoming' | 'live' | 'completed';

export type Race = {
  id: string;
  name: string;
  date: string;
  end_date: string | null;
  location: string;
  discipline: string;
  status: RaceStatus;
  description: string | null;
  course_map_url: string | null;
  course_map_embed: string | null;
  distance_km: number | null;
  elevation_m: number | null;
  created_at: string;
};

export type Accommodation = {
  id: string;
  race_id: string;
  name: string;
  address: string | null;
  check_in: string | null;
  check_out: string | null;
  phone: string | null;
  booking_ref: string | null;
  notes: string | null;
  created_at: string;
};

export type DocumentCategory =
  | 'general'
  | 'regulations'
  | 'start-list'
  | 'results'
  | 'travel'
  | 'nutrition';

export type RaceDocument = {
  id: string;
  race_id: string;
  title: string;
  url: string;
  category: DocumentCategory;
  created_at: string;
};

export type RaceCategory = 'men_elite' | 'women_elite' | 'men_u19' | 'women_u19'| 'men_u23'| 'women_u23' | 'women_elite_u23';

export type RaceCategoryDetail = {
  id: string;
  race_id: string;
  category: RaceCategory;
  race_date: string;
  start_time: string | null;
  distance_km: number | null;
  elevation_m: number | null;
  time_minutes: number | null;
  laps: number | null;
  stage_number: number | null;
  created_at: string;
};

export type RaceFlight = {
  id: string;
  race_id: string;
  flight_date: string;
  flight_number: string;
  departure_time: string;
  departure_airport: string;
  arrival_time: string;
  arrival_airport: string;
  created_at: string;
};

export type TeamMemberLicence = {
  id: string;
  team_member_id: string;
  storage_path: string;
  file_name: string;
  created_at: string;
};

export const GENDERS = ['Male', 'Female'] as const;
export type Gender = (typeof GENDERS)[number];

export type TeamMember = {
  id: string;
  first_name: string;
  surname: string;
  contact_number: string;
  email: string;
  age_category: AgeCategory;
  gender: Gender;
  ac_licence_number: string | null;
  uci_licence_number: string | null;
  psl: boolean;
  created_at: string;
  team_member_licences?: TeamMemberLicence[];
};

export const AC_LICENCES_BUCKET = 'ac-licences';
export const MAX_LICENCE_FILES = 2;
export const ACCEPTED_LICENCE_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
];
export const AGE_CATEGORIES = ['U19', 'U23', 'Elite'] as const;
export type AgeCategory = (typeof AGE_CATEGORIES)[number];

export type RaceTeamSide = 'men' | 'women' | 'individuals';

export type RaceTeamSelection = {
  id: string;
  race_id: string;
  team_side: RaceTeamSide;
  team_member_id: string;
  slot_number: number;
  is_reserve: boolean;
  created_at: string;
};

export type StaffMemberLicence = {
  id: string;
  staff_member_id: string;
  storage_path: string;
  file_name: string;
  created_at: string;
};

export type StaffMember = {
  id: string;
  name: string;
  role: string;
  phone_number: string;
  email: string;
  ac_licence_number: string | null;
  uci_licence_number: string | null;
  created_at: string;
  staff_member_licences?: StaffMemberLicence[];
};

export type TeamDocumentCategory = 'general' | 'policy' | 'guide';

export type TeamDocument = {
  id: string;
  title: string;
  category: TeamDocumentCategory;
  storage_path: string;
  file_name: string;
  uploaded_by: string | null;
  created_at: string;
};

export const TEAM_DOCUMENTS_BUCKET = 'team-documents';
export const MAX_TEAM_DOCUMENT_SIZE_MB = 25;
export const TEAM_DOCUMENT_CATEGORY_META: Record<
  TeamDocumentCategory,
  { label: string; icon: LucideIcon; color: string }
> = {
  general: { label: 'General', icon: FileText, color: 'text-slate-500 bg-slate-100' },
  policy: { label: 'Policy', icon: ShieldCheck, color: 'text-primary-600 bg-primary-50' },
  guide: { label: 'Guide', icon: BookOpen, color: 'text-accent-600 bg-accent-50' },
};

export type RaceAvailabilityStatus = 'available' | 'unavailable';

export type RaceAvailability = {
  id: string;
  race_id: string;
  team_member_id: string;
  status: RaceAvailabilityStatus;
  updated_at: string;
};

export type RaceWithDetails = Race & {
  accommodations: Accommodation[];
  documents: RaceDocument[];
  race_details: RaceCategoryDetail[];
  race_flights: RaceFlight[];
  race_availability: RaceAvailability[];
};
