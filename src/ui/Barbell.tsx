import Svg, { Rect } from 'react-native-svg';
import { platesPerSide, type Unit } from '../lib/plates';

/** One side of a loaded bar, drawn in competition plate colours. */
export function Barbell({ weight, unit = 'lb', width = 110, height = 28 }: { weight: number; unit?: Unit; width?: number; height?: number }) {
  const { plates } = platesPerSide(weight, unit);
  const cy = height / 2;
  const x0 = width * 0.22;
  const sleeve = (
    <>
      <Rect x={2} y={cy - 1.5} width={width - 4} height={3} rx={1.5} fill="#9aa0a7" />
      <Rect x={x0 - 4} y={cy - 5} width={4} height={10} rx={1} fill="#9aa0a7" />
    </>
  );
  const plateW = Math.max(3, Math.min(7, (width - x0 - 4) / Math.max(plates.length, 1) - 1));
  return (
    <Svg width={width} height={height} accessibilityLabel={`${plates.map((p) => p.weight).join(', ') || 'empty bar'} per side`}>
      {sleeve}
      {plates.map((p, i) => {
        const h = p.height * height;
        return <Rect key={i} x={x0 + i * (plateW + 1)} y={cy - h / 2} width={plateW} height={h} rx={1.5} fill={p.color} />;
      })}
    </Svg>
  );
}
