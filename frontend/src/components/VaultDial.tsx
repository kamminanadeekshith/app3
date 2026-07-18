"use client";

interface VaultDialProps {
  progress: number; // 0-100
  size?: number;
  color?: string;
  glow?: string;
  ticks?: number;
  children?: React.ReactNode;
}

export function VaultDial({
  progress,
  size = 132,
  color = "#D4A24C",
  glow = "rgba(212,162,76,0.35)",
  ticks = 24,
  children,
}: VaultDialProps) {
  const radius = size / 2 - 14;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, progress));
  const offset = circumference * (1 - clamped / 100);
  const center = size / 2;

  const tickMarks = Array.from({ length: ticks }).map((_, i) => {
    const angle = (i / ticks) * 2 * Math.PI - Math.PI / 2;
    const inner = radius - 3;
    const outer = radius + 3;
    const x1 = center + inner * Math.cos(angle);
    const y1 = center + inner * Math.sin(angle);
    const x2 = center + outer * Math.cos(angle);
    const y2 = center + outer * Math.sin(angle);
    return (
      <line
        key={i}
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke="#26314D"
        strokeWidth={1.5}
      />
    );
  });

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="rotate-0">
        {tickMarks}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#1B2540"
          strokeWidth={6}
        />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${center} ${center})`}
          style={{ filter: `drop-shadow(0 0 6px ${glow})`, transition: "stroke-dashoffset 0.6s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}
