import { useMemo, useRef, useState } from 'react';
import { api } from '../api.js';
import { flattenCategories, PATH_SEPARATOR } from '../categories.js';
import { describe, Field, Loaded } from '../components/ui.jsx';
import { useToast } from '../toast.jsx';
import { useApi } from '../useApi.js';

export function AdminCategories() {
  const query = useApi('/admin/categories');
  const toast = useToast();
  const options = useMemo(() => flattenCategories(query.data?.categories ?? []), [query.data]);
  const [form, setForm] = useState({ name: '', parentId: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const nameRef = useRef(null);

  const addInside = (id) => {
    setForm((value) => ({ ...value, parentId: String(id) }));
    setErrors({});
    nameRef.current.focus();
  };

  const submit = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      setErrors({ name: 'Enter a name of at least 2 characters.' });
      nameRef.current.focus();
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      const body = { name: form.name, parentId: form.parentId ? Number(form.parentId) : null };
      toast((await api('/admin/categories', { method: 'POST', body })).message);
      setForm((value) => ({ ...value, name: '' })); // keep the parent, to add several in a row
      query.reload();
    } catch (err) {
      setErrors({ ...err.fields, form: Object.keys(err.fields).length ? null : err.message });
    } finally {
      setBusy(false);
      nameRef.current?.focus();
    }
  };

  return (
    <>
      <h1>Categories</h1>
      <div className="split">
        <form className="stack side-form" onSubmit={submit} noValidate>
          <h2>Add category</h2>
          <Field id="name" label="Name" error={errors.name}>
            <input ref={nameRef} {...describe('name', { error: errors.name })} value={form.name} maxLength={100} onChange={(e) => { setForm({ ...form, name: e.target.value }); setErrors({}); }} />
          </Field>
          <Field id="parentId" label="Inside" error={errors.parentId}>
            <select {...describe('parentId', { error: errors.parentId })} value={form.parentId} onChange={(e) => { setForm({ ...form, parentId: e.target.value }); setErrors({}); }}>
              <option value="">Top level</option>
              {options.map(({ id, path }) => <option key={id} value={id}>{path.join(PATH_SEPARATOR)}</option>)}
            </select>
          </Field>
          {errors.form && <p className="message error" role="alert">{errors.form}</p>}
          <button className="button" disabled={busy}>{busy ? 'Adding…' : 'Add category'}</button>
        </form>
        <div className="tree-wrap">
          <Loaded query={query}>
            {({ categories }) => (categories.length
              ? <Tree nodes={categories} onAdd={addInside} />
              : <div className="empty"><h2>No categories yet</h2><p>Add the first one with the form.</p></div>)}
          </Loaded>
        </div>
      </div>
    </>
  );
}

function Tree({ nodes, onAdd }) {
  return (
    <ul className="tree">
      {nodes.map((node) => (
        <li key={node.id}>
          <div className="tree-row">
            <span>{node.name}</span>
            <button type="button" className="link" onClick={() => onAdd(node.id)} aria-label={`Add a category inside ${node.name}`}>Add inside</button>
          </div>
          {node.children.length > 0 && <Tree nodes={node.children} onAdd={onAdd} />}
        </li>
      ))}
    </ul>
  );
}
