import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeImageProps {
  value: string;
  size: number;
  alt: string;
  className?: string;
}

export function QrCodeImage({ value, size, alt, className }: QrCodeImageProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size,
      margin: 1,
      color: {
        dark: '#1e2968',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        className={`flex items-center justify-center bg-indigo-50 text-indigo-700 text-xs font-bold rounded-lg ${className ?? ''}`}
      >
        QR
      </div>
    );
  }

  return <img src={dataUrl} alt={alt} className={className} />;
}
