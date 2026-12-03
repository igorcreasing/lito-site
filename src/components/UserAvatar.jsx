import React from 'react';
import { Image } from '@/components/ui/image';
import { getFrameAsset } from '@/lib/frameAssets';

const SIZES = {
  xs: 'w-9 h-9 text-sm',
  sm: 'w-10 h-10 text-base',
  md: 'w-20 h-20 text-3xl',
  lg: 'w-28 h-28 text-5xl',
};

/**
 * Reusable user avatar: shows the profile photo (or initial / equipped avatar emoji)
 * wrapped by the equipped frame (rendered by rarity so any moldura visibly applies),
 * with the equipped mascote badge. Drop-in for profile, community, rankings, etc.
 */
export default function UserAvatar({ user, profile, items, size = 'md', className = '', showMascote = true }) {
  const equippedFrame = items?.find(it => it.category === 'moldura' && it.equipped);
  const equippedAvatar = items?.find(it => it.category === 'avatar' && it.equipped);
  const equippedMascote = items?.find(it => it.category === 'mascote' && it.equipped);

  const frameUrl = getFrameAsset(equippedFrame);
  const sizeClass = SIZES[size] || SIZES.md;
  const photo = profile?.photo_url;
  const initial = (user?.full_name?.[0] || 'A').toUpperCase();

  return (
    <div className={`relative shrink-0 ${sizeClass} ${className}`}>
      <div className={`absolute ${frameUrl ? 'inset-[15%]' : 'inset-0 border-2 border-transparent'} rounded-full bg-primary/15 text-primary flex items-center justify-center font-extrabold overflow-hidden`}>
        {photo ? (
          <Image src={photo} alt={user?.full_name || 'Avatar'} fittingType="fill" className="w-full h-full" />
        ) : equippedAvatar ? (
          <span className="leading-none" style={{ fontSize: '1.6em' }}>{equippedAvatar.emoji_icon}</span>
        ) : (
          <span>{initial}</span>
        )}
      </div>
      {frameUrl && <Image src={frameUrl} alt={equippedFrame.item_title} fittingType="fit" className="absolute inset-0 z-10 w-full h-full pointer-events-none" />}
      {showMascote && equippedMascote && (
        <span className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-card border-2 border-border flex items-center justify-center text-lg shadow-sm" title={equippedMascote.item_title}>
          {equippedMascote.emoji_icon}
        </span>
      )}
    </div>
  );
}