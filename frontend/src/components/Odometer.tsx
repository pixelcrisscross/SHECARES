const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

interface OdometerProps {
  value: number;
  className?: string;
}

export function Odometer({ value, className = '' }: OdometerProps) {
  const chars = String(Math.round(value)).split('');

  return (
    <span className={`sc-odo ${className}`} aria-label={String(Math.round(value))}>
      {chars.map((ch, idx) => {
        const digit = Number(ch);
        if (Number.isNaN(digit)) {
          return (
            <span key={`${idx}-${ch}`} aria-hidden="true">
              {ch}
            </span>
          );
        }
        return (
          <span key={`${chars.length}-${idx}`} className="sc-odo-col" aria-hidden="true">
            <span
              className="sc-odo-strip"
              style={{ transform: `translateY(-${digit}em)` }}
            >
              {DIGITS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}
