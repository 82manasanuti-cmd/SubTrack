import { Clapperboard, Briefcase, Barbell, Wrench, Shapes, type LucideProps } from 'lucide-react';
import type { Subscription } from '@/lib/types';

const categoryIcons: Record<Subscription['category'], React.ElementType> = {
  Entertainment: Clapperboard,
  Work: Briefcase,
  Lifestyle: Barbell,
  Utilities: Wrench,
  Other: Shapes,
};

export const CategoryIcon = ({ category, ...props }: { category: Subscription['category'] } & LucideProps) => {
  const Icon = categoryIcons[category] || Shapes;
  return <Icon {...props} />;
};
