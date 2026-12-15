import { Fragment } from 'react';
import { toPinyinChars } from '../lib/pinyin';

interface Props {
  lines: string[];
  showPinyin?: boolean;
  size?: 'lg' | 'md';
  onLineClick?: (line: string) => void;
}

/** 词曲的一「行」常是一整句长句（如《长相思》20 字），窄屏放不下需要在标点处折行 */
const BREAK_AFTER = /[，。？！；、]/;
const SEGMENTS = /([^，。？！；、]*[，。？！；、]?)/;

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
            toPinyinChars(line).map((item, i) => (
              <Fragment key={i}>
                {item.isZh ? (
                  <ruby>
                    {item.char}
                    <rt>{item.py}</rt>
                  </ruby>
                ) : (
                  <span>{item.char}</span>
                )}
                {BREAK_AFTER.test(item.char) && <wbr />}
              </Fragment>
            ))
          ) : (
            <>
              {line.split(SEGMENTS).map((seg, i) => (
                <Fragment key={i}>
                  {seg}
                  {seg && BREAK_AFTER.test(seg.slice(-1)) && <wbr />}
                </Fragment>
              ))}
            </>
          )}
        </p>
      ))}
    </div>
  );
}
