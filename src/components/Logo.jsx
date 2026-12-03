import React from 'react';
import { Image } from '@/components/ui/image';
import { LOGO_URL, LOGO_DARK_URL, LOGO_COLOR_URL } from '@/lib/brand';

/**
 * Lito brand mark.
 * variant="mono"  -> navy mono in light, white-bordered in dark
 * variant="color" -> colorful logo in light, white-bordered in dark
 */
export default function Logo({ variant = 'mono', className = '' }) {
  const lightSrc = variant === 'color' ? LOGO_COLOR_URL : LOGO_URL;
  return (
    <>
      <Image src={lightSrc} alt="Lito" fittingType="fit" className={`${className} dark:hidden`} />
      <Image src={LOGO_DARK_URL} alt="Lito" fittingType="fit" className={`hidden dark:block ${className}`} />
    </>
  );
}