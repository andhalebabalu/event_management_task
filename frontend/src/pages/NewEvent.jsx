import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { flattenCategories, PATH_SEPARATOR } from '../categories.js';
import { describe, Field } from '../components/ui.jsx';
import { readWallTime } from '../time.js';
import { useToast } from '../toast.jsx';
import { useApi } from '../useApi.js';

const MAX_PHOTOS = 10;
const MAX_PHOTO_MB = 5;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const FIELD_ORDER = ['title', 'description', 'categoryId', 'photos', 'publishAt'];

const check = (form, photos, publish) => {
  const errors = {};
  if (form.title.trim().length < 3) errors.title = 'Enter a title of at least 3 characters.';
  if (form.description.trim().length < 10) errors.description = 'Enter a description of at least 10 characters.';
  if (!form.categoryId) errors.categoryId = 'Choose a category.';
  if (!photos.length) errors.photos = 'Add at least one photo.';
  if (!form.date || !form.time) errors.publishAt = 'Choose both a date and a time.';
  else if (!publish) errors.publishAt = 'This time does not exist in your time zone because clocks change then.';
  return errors;
};

export function NewEvent() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const categories = useApi('/categories');
  const options = useMemo(() => flattenCategories(categories.data?.categories ?? []), [categories.data]);
  const [form, setForm] = useState({ title: '', description: '', categoryId: '', date: '', time: '' });
  const [photos, setPhotos] = useState([]);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const formRef = useRef(null);

  const set = ({ target: { name, value } }) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name === 'date' || name === 'time' ? 'publishAt' : name]: null }));
  };
  const publish = form.date && form.time ? readWallTime(form.date, form.time, user.timezone) : null;

  const fail = (found) => {
    setErrors(found);
    const first = FIELD_ORDER.find((name) => found[name]);
    if (first) formRef.current.querySelector(`#${first}`)?.focus();
  };

  const addPhotos = (e) => {
    const picked = [...e.target.files];
    e.target.value = ''; // lets the same file be picked again after removing it
    const usable = picked.filter(({ type, size }) => PHOTO_TYPES.includes(type) && size <= MAX_PHOTO_MB * 1024 * 1024);
    const next = [...photos, ...usable].slice(0, MAX_PHOTOS);
    let error = null;
    if (usable.length < picked.length) error = `Some files were skipped. Use JPG, PNG, WebP or GIF up to ${MAX_PHOTO_MB} MB.`;
    else if (photos.length + usable.length > MAX_PHOTOS) error = `Only the first ${MAX_PHOTOS} photos were kept.`;
    setPhotos(next);
    setErrors((value) => ({ ...value, photos: error }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = check(form, photos, publish);
    if (Object.keys(found).length) {
      fail(found);
      return;
    }
    setErrors({});
    setBusy(true);
    const body = new FormData();
    ['title', 'description', 'categoryId'].forEach((name) => body.append(name, form[name]));
    body.append('publishAt', `${form.date}T${form.time}`);
    body.append('timezone', user.timezone);
    photos.forEach((photo) => body.append('photos', photo));
    try {
      toast((await api('/events', { method: 'POST', body })).message);
      navigate('/mine');
    } catch (err) {
      setBusy(false);
      fail({ ...err.fields, form: Object.keys(err.fields).length ? null : err.message });
    }
  };

  return (
    <div className="narrow">
      <h1>Add event</h1>
      <form ref={formRef} onSubmit={submit} noValidate className="stack">
        <Field id="title" label="Title" error={errors.title}>
          <input {...describe('title', { error: errors.title })} name="title" value={form.title} onChange={set} maxLength={150} />
        </Field>
        <Field id="description" label="Description" error={errors.description}>
          <textarea {...describe('description', { error: errors.description })} name="description" value={form.description} onChange={set} rows={5} maxLength={5000} />
        </Field>
        <Field id="categoryId" label="Category" error={errors.categoryId ?? categories.error?.message}>
          <select {...describe('categoryId', { error: errors.categoryId ?? categories.error })} name="categoryId" value={form.categoryId} onChange={set}>
            <option value="">{categories.data ? 'Choose a category' : 'Loading categories…'}</option>
            {options.map(({ id, path }) => <option key={id} value={id}>{path.join(PATH_SEPARATOR)}</option>)}
          </select>
        </Field>
        <Field id="photos" label="Photos" hint={`Up to ${MAX_PHOTOS}, each ${MAX_PHOTO_MB} MB or smaller. The first one is the cover.`} error={errors.photos}>
          <input {...describe('photos', { hint: true, error: errors.photos })} type="file" multiple accept={PHOTO_TYPES.join(',')} onChange={addPhotos} />
          {photos.length > 0 && (
            <ul className="previews">
              {photos.map((photo, index) => (
                <Preview key={`${photo.name}-${photo.lastModified}-${index}`} photo={photo} onRemove={() => setPhotos(photos.filter((item) => item !== photo))} />
              ))}
            </ul>
          )}
        </Field>
        <fieldset className="publish">
          <legend>Publish date and time</legend>
          <p className="hint" id="publishAt-hint">In {user.timezone.replaceAll('_', ' ')} time. The event stays hidden from the list until then.</p>
          <div className="pair">
            <label>Date<input {...describe('publishAt', { hint: true, error: errors.publishAt })} type="date" name="date" value={form.date} onChange={set} min="2000-01-01" max="2100-12-31" /></label>
            <label>Time<input type="time" name="time" value={form.time} onChange={set} aria-invalid={Boolean(errors.publishAt)} aria-describedby="publishAt-hint" /></label>
          </div>
          {errors.publishAt && <p className="field-error" id="publishAt-error">{errors.publishAt}</p>}
          {publish && (
            <p className={`publish-note ${publish.isPast ? 'published' : 'not_published'}`} role="status">
              {publish.isPast ? 'That time has passed, so the event is published right away.' : `Goes live ${publish.relative}.`}
            </p>
          )}
        </fieldset>
        {errors.form && <p className="message error" role="alert">{errors.form}</p>}
        <div className="form-actions">
          <button className="button" disabled={busy}>{busy ? 'Saving…' : publish && !publish.isPast ? 'Schedule event' : 'Publish event'}</button>
          <button type="button" className="button quiet" onClick={() => navigate(-1)}>Cancel</button>
        </div>
      </form>
    </div>
  );
}

function Preview({ photo, onRemove }) {
  const ref = useRef(null);
  useEffect(() => {
    const url = URL.createObjectURL(photo);
    ref.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [photo]);
  return (
    <li>
      <img ref={ref} alt={photo.name} />
      <button type="button" onClick={onRemove} aria-label={`Remove ${photo.name}`}>×</button>
    </li>
  );
}
