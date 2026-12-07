import { UserRound } from 'lucide-react';
import { cn } from './cn';

export function Avatar({
  name,
  size,
  className,
}: {
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const initials = (name ?? '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('');
  return (
    <span className={cn('avatar', size && size !== 'md' && `avatar--${size}`, className)} aria-hidden>
      {initials ? initials : <UserRound size={size === 'xl' ? 36 : 20} />}
    </span>
  );
}
