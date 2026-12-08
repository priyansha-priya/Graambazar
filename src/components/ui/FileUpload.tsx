import React, { useEffect, useId, useRef, useState } from 'react';
import { ImagePlus, RotateCcw, X } from 'lucide-react';

type Phase =
  | { kind: 'idle' }
  | { kind: 'preparing' }
  | { kind: 'uploading'; progress: number }
  | { kind: 'error'; message: string };

export interface FileUploadProps {
  /** Shown on the control and read by screen readers, e.g. "Add photo". */
  label: string;
  /** `<input accept>`; also checked against the picked file's type. */
  accept: string;
  /** Largest file sent (after `transform`), in bytes. */
  maxBytes: number;
  /** Optional step before upload, e.g. shrink a photo in the browser. Throw an Error to show its message. */
  transform?: (file: File) => Promise<Blob>;
  /** Sends the file; call `onProgress` with 0..1 and stop when `signal` aborts. Throw to show the error. */
  upload: (file: Blob, onProgress: (fraction: number) => void, signal: AbortSignal) => Promise<void>;
  /** `tile`: a square slot (photo grids). `button`: an inline button with a bar below. */
  variant?: 'tile' | 'button';
  disabled?: boolean;
  className?: string;
}

const sizeLabel = (bytes: number) => (bytes >= 1024 * 1024 ? `${Math.round(bytes / (1024 * 1024))} MB` : `${Math.round(bytes / 1024)} KB`);

function matchesAccept(file: File, accept: string): boolean {
  return accept
    .split(',')
    .map((a) => a.trim().toLowerCase())
    .some((a) => (a.endsWith('/*') ? file.type.toLowerCase().startsWith(a.slice(0, -1)) : a.startsWith('.') ? file.name.toLowerCase().endsWith(a) : file.type.toLowerCase() === a));
}

/**
 * One file picker for the whole app: pick (or drop) a file, optionally prepare it (shrink a photo),
 * upload it with a live progress bar, and show the server's error with Retry. Cancel stops an
 * upload. The real `<input type="file">` stays in the page for keyboards and screen readers.
 */
export const FileUpload: React.FC<FileUploadProps> = ({
  label,
  accept,
  maxBytes,
  transform,
  upload,
  variant = 'button',
  disabled,
  className = '',
}) => {
  const inputId = useId();
  const statusId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastFile = useRef<File | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const busy = phase.kind === 'preparing' || phase.kind === 'uploading';

  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const run = async (file: File) => {
    lastFile.current = file;
    if (!matchesAccept(file, accept)) {
      setPhase({ kind: 'error', message: 'This file type is not supported.' });
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      setPhase({ kind: 'preparing' });
      const ready = transform ? await transform(file) : file;
      if (ready.size > maxBytes) throw new Error(`The file must be ${sizeLabel(maxBytes)} or smaller.`);
      if (file.type.startsWith('image/')) setPreview(URL.createObjectURL(ready));
      setPhase({ kind: 'uploading', progress: 0 });
      await upload(ready, (fraction) => setPhase({ kind: 'uploading', progress: Math.min(1, Math.max(0, fraction)) }), controller.signal);
      lastFile.current = null;
      setPreview(null);
      setPhase({ kind: 'idle' });
    } catch (error) {
      setPreview(null);
      if ((error as { name?: string }).name === 'AbortError') setPhase({ kind: 'idle' });
      else setPhase({ kind: 'error', message: error instanceof Error ? error.message : 'Could not upload the file.' });
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  };

  const pick = () => !disabled && !busy && inputRef.current?.click();
  const onFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (inputRef.current) inputRef.current.value = '';
    if (file) void run(file);
  };

  const percent = phase.kind === 'uploading' ? Math.round(phase.progress * 100) : 0;
  // All bytes sent; the server is still storing the file.
  const saving = phase.kind === 'uploading' && phase.progress >= 1;
  const statusText =
    phase.kind === 'preparing'
      ? 'Preparing…'
      : saving
        ? 'Saving…'
        : phase.kind === 'uploading'
        ? `Uploading ${percent}%`
        : phase.kind === 'error'
          ? phase.message
          : '';

  const input = (
    <input
      ref={inputRef}
      id={inputId}
      type="file"
      accept={accept}
      className="sr-only"
      tabIndex={-1}
      aria-hidden="true"
      disabled={disabled || busy}
      onChange={(event) => onFiles(event.target.files)}
    />
  );

  const progressBar = busy && (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={phase.kind === 'uploading' ? percent : undefined}
      className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted"
    >
      <div
        className={`h-full rounded-full bg-brand transition-[width] duration-150 ease-out ${phase.kind === 'preparing' ? 'w-1/4 animate-pulse' : ''}`}
        style={phase.kind === 'uploading' ? { width: `${Math.max(4, percent)}%` } : undefined}
      />
    </div>
  );

  const actions = (
    <>
      {busy && (
        <button
          type="button"
          onClick={() => abortRef.current?.abort()}
          className="inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-xs font-semibold text-ink-muted hover:bg-surface-muted cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" /> Cancel
        </button>
      )}
      {phase.kind === 'error' && lastFile.current && (
        <button
          type="button"
          onClick={() => lastFile.current && void run(lastFile.current)}
          className="inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-xs font-semibold text-brand-ink hover:bg-surface-muted cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Retry
        </button>
      )}
    </>
  );

  const status = (
    <p id={statusId} aria-live="polite" className={`text-xs ${phase.kind === 'error' ? 'text-error-ink' : 'text-ink-muted'}`}>
      {statusText}
    </p>
  );

  if (variant === 'tile') {
    return (
      <div className={`flex flex-col gap-1 ${className}`}>
        {input}
        <div
          onDragOver={(event) => {
            if (disabled || busy) return;
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            if (!disabled && !busy) onFiles(event.dataTransfer.files);
          }}
          className={`relative aspect-square overflow-hidden rounded-xl border-2 border-dashed transition-colors ${
            dragging ? 'border-brand bg-brand-soft' : phase.kind === 'error' ? 'border-error' : 'border-line bg-surface-muted'
          }`}
        >
          {preview && <img src={preview} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />}
          <button
            type="button"
            onClick={pick}
            disabled={disabled || busy}
            aria-describedby={statusId}
            className="relative flex h-full w-full flex-col items-center justify-center gap-1 p-2 text-center text-xs font-semibold text-ink-muted hover:text-ink disabled:cursor-default cursor-pointer"
          >
            {!busy && <ImagePlus className="h-6 w-6" aria-hidden="true" />}
            <span>{busy ? (saving ? 'Saving…' : phase.kind === 'uploading' ? `${percent}%` : 'Preparing…') : label}</span>
          </button>
          {busy && <div className="absolute inset-x-2 bottom-2">{progressBar}</div>}
        </div>
        <div className="flex min-h-5 flex-wrap items-center justify-between gap-1">
          {status}
          {actions}
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-1.5 ${className}`}>
      {input}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={pick}
          disabled={disabled || busy}
          aria-describedby={statusId}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-surface-muted disabled:opacity-60 cursor-pointer"
        >
          <ImagePlus className="h-4 w-4" aria-hidden="true" />
          {label}
        </button>
        {actions}
      </div>
      {progressBar}
      {status}
    </div>
  );
};
