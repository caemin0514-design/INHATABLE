interface QrCodeGraphicProps {
  code: string;
  size?: number;
}

export function QrCodeGraphic({ code, size = 148 }: QrCodeGraphicProps) {
  let seed = 0;
  for (let i = 0; i < code.length; i += 1) {
    seed = (seed * 31 + code.charCodeAt(i)) >>> 0;
  }

  const gridSize = 11;
  const cells: { x: number; y: number; color: string }[] = [];

  const isFinderZone = (x: number, y: number) => {
    const topLeft = x < 4 && y < 4;
    const topRight = x >= gridSize - 4 && y < 4;
    const bottomLeft = x < 4 && y >= gridSize - 4;
    return topLeft || topRight || bottomLeft;
  };

  for (let y = 0; y < gridSize; y += 1) {
    for (let x = 0; x < gridSize; x += 1) {
      if (isFinderZone(x, y)) continue;
      const hash = ((seed ^ (x * 73 + y * 139)) >>> 0) % 11;
      if (hash < 5) {
        cells.push({
          x,
          y,
          color: hash === 1 || hash === 4 ? '#4F46E5' : '#0F172A',
        });
      }
    }
  }

  const renderFinder = (ox: number, oy: number) => (
    <g key={`finder-${ox}-${oy}`}>
      <rect
        x={ox}
        y={oy}
        width={3}
        height={3}
        rx={0.45}
        fill="none"
        stroke="#0F172A"
        strokeWidth={0.62}
      />
      <rect x={ox + 0.9} y={oy + 0.9} width={1.2} height={1.2} rx={0.2} fill="#4F46E5" />
    </g>
  );

  return (
    <svg
      width={size}
      height={size}
      viewBox={`-0.6 -0.6 ${gridSize + 1.2} ${gridSize + 1.2}`}
      role="img"
      aria-label={`예약 QR 코드 ${code}`}
      className="block rounded-2xl bg-white p-2.5 shadow-sm ring-1 ring-slate-200/80"
    >
      {renderFinder(0.3, 0.3)}
      {renderFinder(gridSize - 3.3, 0.3)}
      {renderFinder(0.3, gridSize - 3.3)}
      {cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x + 0.14}
          y={cell.y + 0.14}
          width={0.72}
          height={0.72}
          rx={0.14}
          fill={cell.color}
        />
      ))}
    </svg>
  );
}
