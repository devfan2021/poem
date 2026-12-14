import { toPinyinChars } from '../lib/pinyin';

interface Props {
  lines: string[];
  showPinyin?: boolean;
  size?: 'lg' | 'md';
  onLineClick?: (line: string) => void;
}

export default function PoemText({ lines, showPinyin = false, size = 'lg', onLineClick }: Props) {
  const textSize = size === 'lg' ? 'text-[22px] sm:text-[26px]' : 'text-lg';
  const leading = showPinyin ? 'leading-[2.6]' : 'leading-[2]';

  return (
    <div className={`poem-text text-center ${textSize} ${leading}`}>
      {lines.map((line, index) => (
        <p
          key={index}
          className={`poem-line py-0.5 ${onLineClick ? 'cursor-pointer' : ''}`}
          onClick={() => onLineClick?.(line)}
          title={onLineClick ? '点一下，单独听这一句' : undefined}
        >
          {showPinyin ? (
            toPinyinChars(line).map((item, i) =>
              item.isZh ? (
                <ruby key={i}>
                  {item.char}
                  <rt>{item.py}</rt>
                </ruby>
              ) : (
                <span key={i}>{item.char}</span>
              ),
            )
          ) : (
            line
          )}
        </p>
      ))}
    </div>
  );
}
