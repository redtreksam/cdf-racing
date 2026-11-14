import {
  Bike,
  Gauge,
  Mountain,
  CircleSlash,
  Timer,
  type LucideIcon,
} from 'lucide-react';

export const disciplineIcon: Record<string, LucideIcon> = {
  Road: Bike,
  Criterium: CircleSlash,
  'Time Trial': Timer,
  Gravel: Mountain,
  Cyclocross: Mountain,
};

export function getDisciplineIcon(discipline: string): LucideIcon {
  return disciplineIcon[discipline] ?? Bike;
}

export const disciplineColors: Record<string, string> = {
  Road: 'bg-primary-50 text-primary-700 ring-primary-200',
  Criterium: 'bg-accent-50 text-accent-700 ring-accent-200',
  'Time Trial': 'bg-success-50 text-success-700 ring-success-200',
  Gravel: 'bg-amber-50 text-amber-700 ring-amber-200',
  Cyclocross: 'bg-slate-100 text-slate-700 ring-slate-300',
};

export function getDisciplineColor(discipline: string): string {
  return disciplineColors[discipline] ?? 'bg-slate-100 text-slate-700 ring-slate-300';
}
