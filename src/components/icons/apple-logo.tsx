import { Image } from 'expo-image';
import { siApple } from 'simple-icons';

interface Props {
  size?: number;
}

const svg = `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="${siApple.path}" fill="#fff"/></svg>`;

const uri = `data:image/svg+xml;base64,${btoa(svg)}`;

export function AppleLogo({ size = 24 }: Props) {
  return (
    <Image
      source={{ uri }}
      style={{ width: size, height: size }}
      contentFit="contain"
    />
  );
}
