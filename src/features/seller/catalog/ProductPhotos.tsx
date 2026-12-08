import React, { useState } from 'react';
import { Star, X } from 'lucide-react';
import { FileUpload } from '../../../components/ui/FileUpload';
import { shrinkImage } from '../../../lib/shrinkImage';
import { MAX_PRODUCT_IMAGES, type ProductImage } from '../../../types/storeProducts';

/** Photos are shrunk in the browser to this longest side (WebP) before upload; the server allows 2 MB. */
const PHOTO_SIDE = 1200;
const PHOTO_MAX_BYTES = 2 * 1024 * 1024;

export interface ProductPhotoActions {
  addImage: (productId: string, photo: Blob, onProgress: (fraction: number) => void, signal: AbortSignal) => Promise<ProductImage[]>;
  removeImage: (productId: string, imageId: string) => Promise<ProductImage[]>;
  reorderImages: (productId: string, imageIds: string[]) => Promise<ProductImage[]>;
}

/**
 * Up to 5 photos for a shop product: the first is the cover customers see first. Each new photo is
 * shrunk in the browser and uploaded with progress (FileUpload). Changes save at once and stay
 * live. A catalog listing without photos of its own shows the catalog photo to customers.
 */
export const ProductPhotos: React.FC<{
  productId: string;
  productName: string;
  images: ProductImage[];
  /** The catalog photo customers see while there are none (catalog listings only). */
  catalogImageUrl?: string;
  actions: ProductPhotoActions;
}> = ({ productId, productName, images: initial, catalogImageUrl, actions }) => {
  // The server's latest list (each call returns it), so the grid updates before the list reloads.
  const [images, setImages] = useState(initial);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const act = async (imageId: string, action: () => Promise<ProductImage[]>) => {
    setBusyId(imageId);
    setError('');
    try {
      setImages(await action());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the photos. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const full = images.length >= MAX_PRODUCT_IMAGES;

  return (
    <section aria-labelledby={`photos-${productId}`} className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 id={`photos-${productId}`} className="text-sm font-semibold text-ink">
          Photos <span className="font-normal text-ink-muted">({images.length}/{MAX_PRODUCT_IMAGES})</span>
        </h3>
        <span className="text-xs text-ink-muted">First photo is the cover</span>
      </div>
      {images.length === 0 && catalogImageUrl && (
        <p className="flex items-center gap-2 rounded-xl bg-surface-muted p-2 text-xs text-ink-muted">
          <img src={catalogImageUrl} alt="" className="h-8 w-8 rounded-lg object-contain" />
          Using catalog photos. Add your own to show them in your shop instead.
        </p>
      )}
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {images.map((image, index) => (
          <li key={image.id} className="relative">
            <div className={`relative aspect-square overflow-hidden rounded-xl border border-line bg-surface-muted ${busyId === image.id ? 'opacity-50' : ''}`}>
              <img src={image.url} alt={`${productName} photo ${index + 1}`} loading="lazy" className="h-full w-full object-cover" />
              {index === 0 && (
                <span className="absolute left-1 top-1 rounded-full bg-inverse px-2 py-0.5 text-[11px] font-semibold text-white">Cover</span>
              )}
              <button
                type="button"
                aria-label={`Remove photo ${index + 1}`}
                disabled={busyId !== null}
                onClick={() => void act(image.id, () => actions.removeImage(productId, image.id))}
                className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/75 disabled:opacity-50 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {index > 0 && (
              <button
                type="button"
                disabled={busyId !== null}
                onClick={() =>
                  void act(image.id, () => actions.reorderImages(productId, [image.id, ...images.filter((i) => i.id !== image.id).map((i) => i.id)]))
                }
                className="mt-1 inline-flex min-h-8 w-full items-center justify-center gap-1 rounded-lg text-xs font-semibold text-brand-ink hover:bg-surface-muted disabled:opacity-50 cursor-pointer"
              >
                <Star className="h-3.5 w-3.5" aria-hidden="true" /> Make cover
              </button>
            )}
          </li>
        ))}
        {!full && (
          <li>
            <FileUpload
              variant="tile"
              label={images.length === 0 ? 'Add photo' : 'Add more'}
              accept="image/jpeg,image/png,image/webp"
              maxBytes={PHOTO_MAX_BYTES}
              transform={(file) => shrinkImage(file, PHOTO_SIDE, 0.8)}
              disabled={busyId !== null}
              upload={async (photo, onProgress, signal) => setImages(await actions.addImage(productId, photo, onProgress, signal))}
            />
          </li>
        )}
      </ul>
      {error && (
        <p role="alert" className="text-sm text-error-ink">
          {error}
        </p>
      )}
    </section>
  );
};
