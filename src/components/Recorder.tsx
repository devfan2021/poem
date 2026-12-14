import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';

interface Props {
  poemId: string;
}

type Status = 'idle' | 'recording';

export default function Recorder({ poemId }: Props) {
  const recordings = useLiveQuery(
    () => db.recordings.where('poemId').equals(poemId).toArray(),
    [poemId],
  );
  const [status, setStatus] = useState<Status>('idle');
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');
  const [url, setUrl] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const sorted = [...(recordings ?? [])].sort((a, b) => b.createdAt - a.createdAt);
  const latest = sorted[0];

  useEffect(() => {
    if (!latest) {
      setUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(latest.blob);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [latest?.id]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  function describeError(err: unknown): string {
    if (err instanceof DOMException) {
      switch (err.name) {
        case 'NotAllowedError':
        case 'SecurityError':
          return '没有拿到麦克风权限。请在 Safari 设置里允许，或让家长用手机录。';
        case 'NotFoundError':
        case 'OverconstrainedError':
          return '没找到可用的麦克风，请检查设备。';
        case 'NotReadableError':
          return '麦克风被其它应用占用了，先关掉再试。';
        default:
          return `录音失败（${err.name}）。`;
      }
    }
    return '录音失败，请稍后再试。';
  }

  async function start() {
    setError('');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError('当前浏览器不支持录音：请用 Safari 11 以上，并通过 HTTPS 打开；若已加到主屏幕，请改用 Safari 标签页打开。');
      return;
    }
    if (typeof MediaRecorder === 'undefined') {
      setError('当前浏览器不支持 MediaRecorder，请升级 Safari 系统版本。');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const preferred = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((type) =>
        MediaRecorder.isTypeSupported(type),
      );
      const recorder = new MediaRecorder(stream, preferred ? { mimeType: preferred } : undefined);
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        stream.getTracks().forEach((track) => track.stop());
        if (timerRef.current) window.clearInterval(timerRef.current);
        setStatus('idle');
        if (blob.size > 0) {
          await db.recordings.add({
            poemId,
            blob,
            mime: blob.type,
            createdAt: Date.now(),
          });
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setSeconds(0);
      setStatus('recording');
      timerRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch (err) {
      console.error('[recorder] start failed', err);
      setError(describeError(err));
    }
  }

  function stop() {
    recorderRef.current?.stop();
    recorderRef.current = null;
  }

  return (
    <section className="card p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">录音回放</p>
        <span className="text-xs text-muted">{sorted.length > 0 ? `已有 ${sorted.length} 条` : '还没有录音'}</span>
      </div>

      <div className="mt-3 flex gap-2.5">
        {status === 'idle' ? (
          <button type="button" className="btn btn-ghost flex-1" onClick={start}>
            <span className="h-2.5 w-2.5 rounded-full bg-cinnabar" />
            开始录音
          </button>
        ) : (
          <button type="button" className="btn btn-primary flex-1" onClick={stop}>
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-white" />
            停止并保存 · {seconds}s
          </button>
        )}
      </div>

      {error && <p className="mt-2 text-xs text-cinnabar">{error}</p>}

      {url && (
        <div className="mt-3">
          <audio controls src={url} className="h-10 w-full" />
          <p className="mt-1.5 text-xs text-muted">这是最近一次录音，录音只保存在这台设备上。</p>
        </div>
      )}
    </section>
  );
}
