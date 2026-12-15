const ITEMS = [
  '4', '90°', '2', '3', '7', '1', '6', '8', '5', '0', '9', '180°',
  '▭', '▯', '▢', '4', '90°', '12', '360°', '8', '4', '7', '3', '▭', '90°', '6',
];

export default function FloatingShapes() {
  return (
    <div className="floating-numbers" aria-hidden="true">
      {ITEMS.map((value, i) => {
        const left = `${(i * 37 + 5) % 96}%`;
        const duration = `${16 + (i % 7) * 2.5}s`;
        const delay = `-${(i * 2.3) % 20}s`;
        const size = `${2.2 + (i % 4) * 0.65}rem`;
        return (
          <span
            key={i}
            className="floating-number"
            style={{
              left,
              animationDelay: delay,
              animationDuration: duration,
              fontSize: size,
            }}
          >
            {value}
          </span>
        );
      })}
    </div>
  );
}
