import {
  File,
  Flag,
  ListOrdered,
  Gauge,
  Plane,
  Apple,
  type LucideIcon,
} from 'lucide-react';
import type { DocumentCategory } from '@/lib/supabase';

export const documentCategoryMeta: Record<
  DocumentCategory,
  { label: string; icon: LucideIcon; color: string }
> = {
  general: { label: 'General', icon: File, color: 'text-slate-500 bg-slate-100' },
  regulations: { label: 'Regulations', icon: Flag, color: 'text-error-600 bg-error-50' },
  'start-list': { label: 'Start List', icon: ListOrdered, color: 'text-primary-600 bg-primary-50' },
  results: { label: 'Results', icon: Gauge, color: 'text-success-600 bg-success-50' },
  travel: { label: 'Travel', icon: Plane, color: 'text-accent-600 bg-accent-50' },
  nutrition: { label: 'Nutrition', icon: Apple, color: 'text-emerald-600 bg-emerald-50' },
};
