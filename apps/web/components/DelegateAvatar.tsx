'use client';

function getInitials(name: string) {
  return name
    .replace(/^(Prof\.|Dr\.|Shri|Smt\.|Mr\.|Ms\.|Mrs\.|Er\.)\s*/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

export default function DelegateAvatar({
  name,
  photoUrl,
  className = 'h-16 w-16',
  textClassName = 'text-[18px]',
}: {
  name: string;
  photoUrl?: string;
  className?: string;
  textClassName?: string;
}) {
  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={name}
        className={`flex-shrink-0 rounded-sharp border border-[var(--hair)] object-cover ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`flex flex-shrink-0 items-center justify-center rounded-sharp border border-gold/50 bg-navy font-serif font-semibold tracking-wider text-gold-bright ${className} ${textClassName}`}
    >
      {getInitials(name) || 'VC'}
    </div>
  );
}
