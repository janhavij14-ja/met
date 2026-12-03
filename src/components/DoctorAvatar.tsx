import { useState } from 'react';

interface DoctorAvatarProps {
  src?: string;
  name: string;
  sizeClass?: string;
}

export function DoctorAvatar({ src, name, sizeClass = 'w-16 h-16' }: DoctorAvatarProps) {
  const [failed, setFailed] = useState(false);

  const initials = name
    .replace(/^Dr\.\s*/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  if (!src || failed) {
    return (
      <div
        aria-label={name}
        className={`${sizeClass} rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center font-headline font-semibold shrink-0 select-none`}
      >
        {initials || 'DR'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} rounded-full object-cover border border-light-outline-variant dark:border-dark-outline-variant shrink-0`}
    />
  );
}
