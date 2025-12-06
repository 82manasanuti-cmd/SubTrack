import { Clapperboard, Briefcase, Dumbbell, Wrench, Shapes, GraduationCap, type LucideProps } from 'lucide-react';
import type { Subscription } from '@/lib/types';

const categoryIcons: Record<Subscription['category'], React.ElementType> = {
  Entertainment: Clapperboard,
  Work: Briefcase,
  Lifestyle: Dumbbell,
  Utilities: Wrench,
  Education: GraduationCap,
  Other: Shapes,
};

export const CategoryIcon = ({ category, ...props }: { category: Subscription['category'] } & LucideProps) => {
  const Icon = categoryIcons[category] || Shapes;
  return <Icon {...props} />;
};
