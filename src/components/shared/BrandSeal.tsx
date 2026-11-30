import React from 'react';

interface BrandSealProps {
  size?: 'sm' | 'md' | 'lg';
}

export const BrandSeal: React.FC<BrandSealProps> = ({ size = 'md' }) => {
  const dims =
    size === 'sm'
      ? 'w-9 h-9 text-[9px]'
      : size === 'lg'
      ? 'w-14 h-14 text-xs'
      : 'w-11 h-11 text-[10px]';

  return (
    <div
      className={`${dims} relative shrink-0 rounded-full bg-white p-[2.5px] shadow-md ring-1 ring-white/40 flex items-center justify-center`}
      aria-label="Mercadinho São Judas Tadeu"
    >
      <div className="w-full h-full rounded-full bg-gradient-to-br from-[#C81E1E] to-[#991B1B] border-[1.5px] border-dashed border-white/80 flex flex-col items-center justify-center text-white leading-none">
        <span className="font-display font-extrabold tracking-tight">MSJT</span>
        <span className="text-[6px] uppercase tracking-wider opacity-90 mt-0.5">
          S. Judas
        </span>
      </div>
    </div>
  );
};
