import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ImageOff, X } from 'lucide-react';
import { apiSend } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import type { ProductImage } from '../../../types/storeProducts';

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

/**
 * A product's photos for admins: a compact grid (first = cover), who uploaded each (Partner or
 * Admin) and when. Tap a photo to open it full size. Remove asks once, then saves at once; the
 * next photo becomes the cover.
 */
export const AdminProductPhotos: React.FC<{ productId: string; productName: string; images: ProductImage[] }> = ({
  productId,
  productName,
  images: initial,
}) => {
  const queryClient = useQueryClient();
  const [images, setImages] = useState(initial);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const remove = async (image: ProductImage) => {
    setBusyId(image.id);
    setError('');
    try {
      const { images: next } = await apiSend<{ images: ProductImage[] }>(
        `/api/admin/products/${encodeURIComponent(productId)}/images/${encodeURIComponent(image.id)}`,
        'DELETE',
        undefined,
        'Could not remove the photo. Please try again.'
      );
      setImages(next);
      setConfirmId(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminProducts });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove the photo. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section aria-label="Product photos" className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-ink">
          Photos <span className="font-normal text-ink-muted">({images.length}/5)</span>
        </h4>
        {images.length > 0 && <span className="text-xs text-ink-muted">Tap a photo to view full size</span>}
      </div>

      {images.length === 0 ? (
        <div className="flex items-center gap-3 rounded-xl border border-dashed border-line p-3 text-xs text-ink-muted">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-ink-subtle">
            <ImageOff className="h-5 w-5" aria-hidden="true" />
          </span>
          No photos from the Partner. Customers see the catalog photo, or a placeholder tile.
        </div>
      ) : (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {images.map((image, index) => {
            const confirming = confirmId === image.id;
            const busy = busyId === image.id;
            return (
              <li key={image.id} className={`min-w-0 ${busy ? 'opacity-50' : ''}`}>
                <div className="relative">
                  <a
                    href={image.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block aspect-square overflow-hidden rounded-xl border border-line bg-surface-muted focus-visible:outline-2 focus-visible:outline-brand"
                  >
                    <img src={image.url} alt={`${productName} photo ${index + 1}`} loading="lazy" className="h-full w-full object-cover" />
                  </a>
                  {index === 0 && (
                    <span className="pointer-events-none absolute left-1 top-1 rounded-full bg-inverse px-2 py-0.5 text-[11px] font-semibold text-white">
                      Cover
                    </span>
                  )}
                  {!confirming && (
                    <button
                      type="button"
                      aria-label={`Remove photo ${index + 1}`}
                      disabled={busyId !== null}
                      onClick={() => setConfirmId(image.id)}
                      className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white transition-[scale,background-color] duration-150 hover:bg-black/75 active:scale-95 disabled:opacity-50 cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
                {confirming ? (
                  <div role="group" aria-label={`Remove photo ${index + 1}?`} className="mt-1.5 flex gap-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void remove(image)}
                      className="min-h-8 flex-1 rounded-lg bg-error-fill px-2 text-xs font-semibold text-white transition-[scale] duration-150 active:scale-95 disabled:opacity-50 cursor-pointer"
                    >
                      {busy ? 'Removing…' : 'Remove'}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirmId(null)}
                      className="min-h-8 rounded-lg px-2 text-xs font-semibold text-ink-muted hover:bg-surface-muted cursor-pointer"
                    >
                      Keep
                    </button>
                  </div>
                ) : (
                  <p className="mt-1.5 text-[11px] leading-tight text-ink-muted">
                    {image.uploadedBy ? (
                      <>
                        <span className="block truncate font-semibold text-ink" title={image.uploadedBy.name}>
                          {image.uploadedBy.name || 'Unknown'}
                        </span>
                        {image.uploadedBy.role === 'ADMIN' ? 'Admin' : 'Partner'}
                      </>
                    ) : (
                      <span className="block">Earlier upload</span>
                    )}
                    {formatDate(image.createdAt) && <> · {formatDate(image.createdAt)}</>}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {error && (
        <p role="alert" className="text-sm text-error-ink">
          {error}
        </p>
      )}
    </section>
  );
};
