import React from 'react';
import FramePreview from '@/components/FramePreview';

export default function ItemVisual({ item, photoUrl, className = 'w-20 h-20' }) {
  if (item?.category === 'moldura') return <FramePreview item={item} photoUrl={photoUrl} className={className} />;
  return <span className="text-4xl">{item?.emoji_icon}</span>;
}