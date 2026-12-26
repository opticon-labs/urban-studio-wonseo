import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'default' | 'primary' | 'danger'; size?: 'sm' | 'md' };

export function Button({ variant = 'default', size = 'md', className = '', ...rest }: Props) {
  const v = {
    default: 'bg-white border-slate-300 text-slate-800 hover:border-blue-500',
    primary: 'bg-blue-600 border-blue-600 text-white hover:bg-blue-700',
    danger: 'bg-white border-slate-300 text-red-600 hover:border-red-500',
  }[variant];
  const s = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1.5 text-sm';
  return (
    <button
      type="button"
      className={`rounded-md border whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${v} ${s} ${className}`}
      {...rest}
    />
  );
}
