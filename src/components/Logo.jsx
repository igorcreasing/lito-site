import React from 'react';
import { LOGO_URL, LOGO_DARK_URL, LOGO_COLOR_URL } from '@/lib/brand';

export default function Logo({ variant = 'mono', className = '' }) {
  const lightSrc = variant === 'color' ? LOGO_COLOR_URL : LOGO_URL;
  return (
    <>
      <img src={lightSrc} alt="Lito" className={`${className} w-auto object-contain dark:hidden`} />
      <img src={LOGO_DARK_URL} alt="Lito" className={`hidden dark:block ${className} w-auto object-contain`} />
    </>
  );
}