'use client';

import Image from 'next/image';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import portraitDark from '../public/images/portrait-dark.jpg';
import portraitLight from '../public/images/portrait-light.jpg';

const emptySubscribe = () => () => {};

export default function ThemePortrait() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const { resolvedTheme } = useTheme();
  const portraitSrc =
    mounted && resolvedTheme === 'light' ? portraitLight : portraitDark;

  return (
    <Image
      alt='Yunior Batista - Senior Frontend Engineer'
      height={120}
      src={portraitSrc}
      width={120}
      sizes='(max-width: 1023px) 120px, (max-width: 1279px) 160px, (max-width: 1535px) 200px, 240px'
      className='rounded-full shadow-2xl object-cover'
      priority
      quality={80}
      placeholder='blur'
    />
  );
}
