import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { apiSend } from '../../../lib/api';
import { queryKeys } from '../../../lib/queryKeys';
import type { ProductImage } from '../../../types/storeProducts';

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

/**
 * A product's photos for admins: who uploaded each (Partner or Admin) and when, with Remove.
 * Removing saves at once; the next photo becomes the cover.
 */
export const AdminProductPhotos: React.FC<{ productId: string; productName: string; images: ProductImage[] }> = ({
  productId,
  productName,
  images: initial,
}) => {
  const queryClient = useQueryClient();
  const [images, setImages] = useState(initial);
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
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminProducts });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove the photo. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section aria-label="Product photos" className="space-y-2">
      <h4 className="text-xs font-bold uppercase tracking-wider text-ink-muted">Photos ({images.length})</h4>
      {images.length === 0 ? (
        <p className="text-xs text-ink-muted">No photos uploaded for this product.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((image, index) => (
            <li key={image.id} className={`space-y-1 ${busyId === image.id ? 'opacity-50' : ''}`}>
              <div className="relative aspect-square overflow-hidden rounded-xl border border-line bg-surface-muted">
                <img src={image.url} alt={`${productName} photo ${index + 1}`} loading="lazy" className="h-full w-full object-cover" />
                {index === 0 && (
                  <span className="absolute left-1 top-1 rounded-full bg-inverse px-2 py-0.5 text-[11px] font-semibold text-white">Cover</span>
                )}
              </div>
              <p className="text-xs text-ink-muted [overflow-wrap:anywhere]">
                {image.uploadedBy ? (
                  <>
                    Uploaded by <span className="font-semibold text-ink">{image.uploadedBy.name || 'Unknown'}</span> (
                    {image.uploadedBy.role === 'ADMIN' ? 'Admin' : 'Partner'})
                  </>
                ) : (
                  'Uploaded before photo tracking'
                )}
                {formatDate(image.createdAt) && <> · {formatDate(image.createdAt)}</>}
              </p>
              <button
                type="button"
                disabled={busyId !== null}
                onClick={() => void remove(image)}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-error-ink hover:bg-error-soft disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Remove
              </button>
            </li>
          ))}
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
