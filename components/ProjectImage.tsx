'use client';

import Image from 'next/image';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';

const emptySubscribe = () => () => {};

type ProjectImageProps = {
  imageUrl: string;
  imageUrlLight?: string;
  name: string;
  featured?: boolean;
};

export default function ProjectImage({
  imageUrl,
  imageUrlLight,
  name,
  featured = false,
}: ProjectImageProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const { resolvedTheme } = useTheme();
  const src =
    mounted && resolvedTheme === 'light' ? imageUrlLight || imageUrl : imageUrl;

  if (featured) {
    return (
      <Image
        src={src || '/No-Image-Placeholder.svg'}
        width={800}
        height={450}
        alt={`${name} project screenshot`}
        className='w-full h-full object-cover'
        loading='lazy'
        sizes='(max-width: 768px) 100vw, 58vw'
        quality={80}
      />
    );
  }

  return (
    <Image
      src={src || '/No-Image-Placeholder.svg'}
      width={400}
      height={300}
      alt={`${name} project screenshot`}
      className='w-full h-full object-contain object-[50%_35%]'
      loading='lazy'
      sizes='(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw'
      quality={75}
    />
  );
}
