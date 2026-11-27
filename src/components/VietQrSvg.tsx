import { useMemo } from 'react';
import QRCode from 'qrcode';

interface VietQrSvgProps {
  emvPayload: string;
  className?: string;
}

export function VietQrSvg({ emvPayload, className = 'h-44 w-44' }: VietQrSvgProps) {
  const qrData = useMemo(() => {
    const qr = QRCode.create(emvPayload, { errorCorrectionLevel: 'M' });
    const size = qr.modules.size;
    const cells: { x: number; y: number }[] = [];
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (qr.modules.get(x, y)) {
          cells.push({ x, y });
        }
      }
    }
    return { size, cells };
  }, [emvPayload]);

  const quiet = 3;
  const viewSize = qrData.size + quiet * 2;

  return (
    <svg
      viewBox={`0 0 ${viewSize} ${viewSize}`}
      className={className}
      role="img"
      aria-label="Techcombank VietQR EMVCo NAPAS 247 payment code"
      shapeRendering="crispEdges"
    >
      <rect width={viewSize} height={viewSize} fill="#ffffff" />
      {qrData.cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x + quiet}
          y={cell.y + quiet}
          width={1}
          height={1}
          fill="#12141a"
        />
      ))}
    </svg>
  );
}
