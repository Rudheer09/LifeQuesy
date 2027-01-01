import {
  Award,
  BookOpen,
  Brain,
  Code2,
  Coffee,
  Crown,
  Droplets,
  Dumbbell,
  Flame,
  Glasses,
  Heart,
  Lock,
  Moon,
  Rocket,
  Shield,
  ShieldCheck,
  Skull,
  Sparkles,
  Sunrise,
  Sword,
  Target,
  Timer,
  Trophy,
  Zap,
  type LucideProps,
} from 'lucide-react';
import type { FC } from 'react';

const ICON_MAP: Record<string, FC<LucideProps>> = {
  Award,
  BookOpen,
  Brain,
  Code2,
  Coffee,
  Crown,
  Droplets,
  Dumbbell,
  Flame,
  Glasses,
  Heart,
  Lock,
  Moon,
  Rocket,
  Shield,
  ShieldCheck,
  Skull,
  Sparkles,
  Sunrise,
  Sword,
  Target,
  Timer,
  Trophy,
  Zap,
};

export const HABIT_ICON_KEYS = [
  'Sunrise',
  'BookOpen',
  'Dumbbell',
  'Code2',
  'Glasses',
  'Droplets',
  'Brain',
  'Moon',
  'Flame',
  'Target',
  'Heart',
  'Shield',
  'Coffee',
  'Zap',
];

export function GameIcon({
  name,
  className = 'w-5 h-5',
  strokeWidth = 2,
}: {
  name: string;
  className?: string;
  strokeWidth?: number;
}) {
  const Icon = ICON_MAP[name] ?? Sparkles;
  return <Icon className={className} strokeWidth={strokeWidth} />;
}
