import React from 'react';
import { Image } from '@/components/ui/image';
import { getFrameAsset } from '@/lib/frameAssets';

const PREVIEW_PHOTO = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80';

export default function FramePreview({ item, photoUrl, className = 'w-20 h-20' }) {
  const frameUrl = getFrameAsset(item);
  if (!frameUrl) return <span className="text-4xl">{item?.emoji_icon || '🖼️'}</span>;
  const photo = photoUrl || PREVIEW_PHOTO;
  return (
    <div className={`relative shrink-0 ${className}`}>
      <div className="absolute inset-[15%] rounded-full overflow-hidden bg-primary/10">
        <Image src={photo} alt="Prévia da moldura" fittingType="fill" className="w-full h-full" />
      </div>
      <Image src={frameUrl} alt={item?.item_title || item?.title || 'Moldura'} fittingType="fit" className="absolute inset-0 z-10 w-full h-full pointer-events-none" />
    </div>
  );
}