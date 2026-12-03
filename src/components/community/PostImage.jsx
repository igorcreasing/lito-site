import React, { useState } from 'react';
import { Image } from '@/components/ui/image';

export default function PostImage({ src }) {
  const [ratio, setRatio] = useState(1);
  return <div className="rounded-xl overflow-hidden mb-3">
    <Image src={src} alt="Imagem da publicação" fittingType="fit"
      className="block w-full object-contain" style={{ aspectRatio: ratio }}
      onLoad={event => {
        const { naturalWidth, naturalHeight } = event.currentTarget;
        if (naturalWidth && naturalHeight) setRatio(naturalWidth / naturalHeight);
      }} />
  </div>;
}