import type { DailyHistoryPoint } from '../domain/types';

interface WeeklyBarChartProps {
  points: DailyHistoryPoint[];
  selectedDate: string;
  onSelectDate?: (dateKey: string) => void;
}

/** กราฟแท่ง 7 วัน (Inline SVG น้ำหนักเบา ไม่มีสีแดงตำหนิเมื่อทานไม่ครบเป้า) */
export function WeeklyBarChart({ points, selectedDate, onSelectDate }: WeeklyBarChartProps) {
  const maxValue = Math.max(
    10,
    ...points.map((p) => Math.max(p.totalProteinG, p.targetProteinG)),
  );
  const chartHeight = 128;
  const chartTop = 18;
  const chartBottom = chartTop + chartHeight;
  const svgWidth = 350;
  const svgHeight = 176;
  const slotWidth = svgWidth / Math.max(1, points.length);
  const barWidth = Math.min(28, slotWidth * 0.54);

  // เส้นอ้างอิงเป้าหมายเฉลี่ยของ 7 วัน
  const avgTarget =
    points.length > 0
      ? points.reduce((sum, p) => sum + p.targetProteinG, 0) / points.length
      : 100;
  const targetY = chartBottom - Math.min(1, avgTarget / (maxValue * 1.12)) * chartHeight;

  return (
    <div className="w-full overflow-x-auto no-scrollbar">
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="w-full max-w-full"
        role="img"
        aria-label="กราฟแท่งสรุปปริมาณโปรตีนย้อนหลัง 7 วัน"
      >
        {/* เส้นประเป้าหมาย */}
        <line
          x1={8}
          x2={svgWidth - 8}
          y1={targetY}
          y2={targetY}
          stroke="var(--accent)"
          strokeWidth={1.5}
          strokeDasharray="4 4"
          opacity={0.55}
        />

        {points.map((point, index) => {
          const cx = index * slotWidth + slotWidth / 2;
          const x = cx - barWidth / 2;
          const normalized = Math.min(1, Math.max(0, point.totalProteinG / (maxValue * 1.12)));
          const barH = point.totalProteinG > 0 ? Math.max(6, normalized * chartHeight) : 4;
          const y = chartBottom - barH;
          const isSelected = point.date === selectedDate;
          const fillColor = point.hitGoal
            ? 'var(--accent)'
            : point.totalProteinG > 0
              ? 'var(--coral)'
              : 'var(--neutral-bar)';

          return (
            <g
              key={point.date}
              onClick={onSelectDate ? () => onSelectDate(point.date) : undefined}
              style={{ cursor: onSelectDate ? 'pointer' : 'default' }}
            >
              {/* พื้นหลังแท่งเบาๆ ช่วยกดง่าย */}
              <rect
                x={cx - slotWidth / 2 + 2}
                y={chartTop - 4}
                width={slotWidth - 4}
                height={chartHeight + 34}
                rx={10}
                fill={isSelected ? 'var(--accent-soft)' : 'transparent'}
              />

              {/* ค่าโปรตีนด้านบนแท่ง */}
              {point.totalProteinG > 0 && (
                <text
                  x={cx}
                  y={Math.max(12, y - 5)}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="600"
                  fill="var(--text-secondary)"
                  className="tabular-nums"
                >
                  {Math.round(point.totalProteinG)}
                </text>
              )}

              {/* แท่งกราฟ */}
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barH}
                rx={7}
                fill={fillColor}
                opacity={point.hitGoal ? 1 : point.totalProteinG > 0 ? 0.72 : 0.6}
              />

              {/* ชื่อวันภาษาไทย */}
              <text
                x={cx}
                y={svgHeight - 10}
                textAnchor="middle"
                fontSize="11"
                fontWeight={isSelected ? '700' : '500'}
                fill={isSelected ? 'var(--accent-text)' : 'var(--text-muted)'}
              >
                {point.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
