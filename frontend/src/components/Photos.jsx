import { useState } from 'react';
import { Dialog } from './Dialog.jsx';

export function Photos({ event, size = 'large' }) {
  const [open, setOpen] = useState(false);
  const { media, title } = event;
  if (!media.length) return null;

  return (
    <>
      <button
        type="button"
        className={`photos photos-${size}`}
        onClick={() => setOpen(true)}
        aria-label={`View ${media.length === 1 ? 'the photo' : `all ${media.length} photos`} of ${title}`}
      >
        <img src={media[0].url} alt="" loading="lazy" />
        {media.length > 1 && <span className="photo-count">{size === 'large' ? `${media.length} photos` : media.length}</span>}
      </button>
      {open && (
        <Dialog title={title} className="gallery" onClose={() => setOpen(false)}>
          <div className="gallery-photos">
            {media.map((photo, index) => <img key={photo.id} src={photo.url} alt={`${title}, photo ${index + 1} of ${media.length}`} />)}
          </div>
          <div className="dialog-actions">
            <button type="button" className="button quiet" onClick={() => setOpen(false)}>Close</button>
          </div>
        </Dialog>
      )}
    </>
  );
}
