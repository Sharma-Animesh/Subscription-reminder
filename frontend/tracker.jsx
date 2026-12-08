import { followingRenewal, scheduleState } from '../utils/renewal-schedule.js';
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

async function api(path, { token, body, signal, method } = {}) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api/v1/' + path, {
    method: method || (body ? 'POST' : 'GET'),
    headers,
    body: JSON.stringify(body),
    signal,
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(payload?.error || payload?.message || 'Request failed');
    error.status = response.status;
    throw error;
  }
  return payload.data;
}

function AccountForm({ onSubmit, busy }) {
  const [signup, setSignup] = useState(false);
  return <section id="account" className="card">
    <h1>{signup ? 'Create account' : 'Sign in'}</h1>
    <form onSubmit={event => onSubmit(event, signup)}>
      {signup && <label>Your name<input name="name" autoComplete="name" minLength="2" maxLength="50" required /></label>}
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <label>Password<input name="password" type="password" minLength={signup ? 6 : undefined} autoComplete={signup ? 'new-password' : 'current-password'} required /></label>
      <button className="primary" disabled={busy}>{signup ? 'Create account' : 'Sign in'}</button>
    </form>
    <button className="link" disabled={busy} onClick={() => setSignup(!signup)}>
      {signup ? 'Sign in to an existing account' : 'Create an account'}
    </button>
  </section>;
}

function Options({ values }) {
  return values.map(value => <option key={value}>{value}</option>);
}

function dateInput(value) {
  return value ? new Date(value).toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' }) : '';
}

function Dashboard({ items, onSubmit, onRemove, busy }) {
  const [editing, setEditing] = useState(null);
  const editor = React.useRef(null);
  const [preview, setPreview] = useState('');
  function previewSchedule(event) {
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    if (!fields.startDate || !fields.endDate || fields.endDate < fields.startDate) {
      setPreview('');
      return;
    }
    const schedule = {
      ...fields,
      startDate: fields.startDate + 'T00:00:00+05:30',
      endDate: fields.endDate + 'T00:00:00+05:30',
      renewalAnchor: fields.overrideDate ? fields.overrideDate + 'T00:00:00+05:30' : editing?.renewalAnchor,
    };
    const sameSchedule = editing && fields.startDate === dateInput(editing.startDate)
      && fields.endDate === dateInput(editing.endDate) && fields.frequency === editing.frequency;
    if (!fields.overrideDate && !sameSchedule) schedule.renewalAnchor = undefined;
    schedule.renewalDate = fields.overrideDate ? schedule.renewalAnchor : sameSchedule ? editing.renewalDate
      : scheduleState(schedule, new Date(Date.now() - 86400000)).renewalDate;
    const following = followingRenewal(schedule);
    setPreview(schedule.renewalDate ? 'Next: ' + dateInput(schedule.renewalDate) + ' · Following: ' + (dateInput(following) || 'None within this period') : 'No upcoming renewal within these dates.');

  }
  function edit(item) {
    setPreview('Next: ' + (dateInput(item.renewalDate) || 'None') + ' · Following: ' + (dateInput(followingRenewal(item)) || 'None within this period'));
    setEditing(item);
    editor.current.open = true;
    editor.current.scrollIntoView({ block: 'start' });
  }
  const subscriptions = items?.slice().sort((a, b) => (a.renewalDate ? Date.parse(a.renewalDate) : Infinity) - (b.renewalDate ? Date.parse(b.renewalDate) : Infinity));
  return <section>
    <div className="heading"><h1>Your subscriptions</h1>{items && <span>{items.length} tracked</span>}</div>
    <details className="card" ref={editor}>
      <summary>{editing ? 'Edit subscription' : 'Add a subscription'}</summary>
      <form key={editing?._id || 'new'} onChange={previewSchedule} onSubmit={event => onSubmit(event, editing?._id, () => { setEditing(null); setPreview(''); })}>
        <label>Subscription name<input name="name" defaultValue={editing?.name} required minLength="2" maxLength="100" placeholder="e.g. Spotify" /></label>
        <div className="pair">
          <label>Price<input type="number" name="price" defaultValue={editing?.price} min="0" step="0.01" required /></label>
          <label>Currency<select name="currency" defaultValue={editing?.currency}><Options values={['USD', 'EUR', 'GBP', 'INR']} /></select></label>
        </div>
        <div className="pair">
          <label>Billing frequency<select name="frequency" defaultValue={editing?.frequency}><Options values={['monthly', 'yearly', 'weekly', 'daily']} /></select></label>
          <label>Category<select name="category" defaultValue={editing?.category}><Options values={['other', 'entertainment', 'sports', 'news', 'lifestyle', 'technology', 'finance', 'politics']} /></select></label>
        </div>
        <label>Payment method<input name="paymentMethod" defaultValue={editing?.paymentMethod} required placeholder="e.g. Credit card" /></label>
        <div className="pair">
          <label>Start date<input name="startDate" defaultValue={dateInput(editing?.startDate)} type="date" required /></label>
          <label>End date<input name="endDate" defaultValue={dateInput(editing?.endDate)} type="date" required /></label>
        </div>
        <label>Change next renewal (optional)<input name="overrideDate" type="date" min={dateInput(new Date())} /></label>
        {preview && <small role="status">{preview}</small>}
        <button className="primary" disabled={busy || !items}>{editing ? 'Save changes' : 'Save subscription'}</button>
        {editing && <button type="button" disabled={busy} onClick={() => { setEditing(null); setPreview(''); editor.current.open = false; }}>Cancel edit</button>}
      </form>
    </details>
    <div id="list">
      {subscriptions?.length === 0 && 'Your subscriptions will appear here once you add one.'}
      {subscriptions?.map(item => {
        const price = new Intl.NumberFormat(undefined, { style: 'currency', currency: item.currency }).format(item.price);
        const date = new Date(item.renewalDate).toLocaleDateString(undefined, { timeZone: 'Asia/Kolkata', dateStyle: 'medium' });
        const following = followingRenewal(item);
        return <article key={item._id}>
          <div className="identity"><span className="monogram" aria-hidden="true">{item.name.slice(0, 1).toUpperCase()}</span><div><h2>{item.name}</h2><small>{item.category}</small></div></div>
          <div className="amount"><strong>{price}</strong><small>{item.frequency}</small></div><div className="renewal"><small>Next renewal</small>{item.renewalDate ? <time dateTime={item.renewalDate}>{date}</time> : <span>No further renewals</span>}{item.endDate && <small>Following renewal: {dateInput(following) || 'None within this period'}</small>}{item.endDate && <small>Ends {dateInput(item.endDate)}</small>}</div><span className="status" data-status={item.status}>{item.status}</span><div className="actions">
          <button disabled={busy} onClick={() => edit(item)}>Edit</button>
          <form onSubmit={event => {
            event.preventDefault();
            if (window.confirm('Remove ' + item.name + '?')) {
              onRemove(event, item._id, () => {
                if (editing?._id === item._id) { setEditing(null); setPreview(''); }
              });
            }
          }}>
            <button disabled={busy}>Remove</button>
          </form>
          </div>
        </article>;
      })}
    </div>
  </section>;
}

function App() {
  const [session, setSession] = useState(() => JSON.parse(sessionStorage.getItem('subdub') || 'null'));
  const [items, setItems] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

  function signOut() {
    sessionStorage.removeItem('subdub');
    setSession(null);
    setItems(null);
    setFeedback('');
  }

  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();
    setFeedback('Loading subscriptions…');
    api('subscriptions/user/' + encodeURIComponent(session.id), {
      token: session.token, signal: controller.signal,
    }).then(data => {
      setItems(data);
      setFeedback('');
    }).catch(error => {
      if (controller.signal.aborted) return;
      if (error.status === 401) signOut();
      setFeedback(error.status === 401 ? 'Please sign in again.' : error.message);
    });
    return () => controller.abort();
  }, [session]);

  useEffect(() => {
    if (!session || busy) return;
    const controller = new AbortController();
    let pending = false;
    async function refresh() {
      if (document.hidden || pending) return;
      pending = true;
      try {
        const data = await api('subscriptions/user/' + encodeURIComponent(session.id), {
          token: session.token, signal: controller.signal,
        });
        if (!controller.signal.aborted) setItems(data);
      } catch (error) {
        if (!controller.signal.aborted && error.status === 401) signOut();
      } finally {
        pending = false;
      }
    }
    const timer = setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [session, busy]);

  async function submit(event, action) {
    event.preventDefault();
    const form = event.currentTarget;
    setFeedback('');
    setBusy(true);
    try {
      await action(Object.fromEntries(new FormData(form)), form);
    } catch (error) {
      if (session && error.status === 401) signOut();
      setFeedback(error.message);
    } finally {
      setBusy(false);
    }
  }

  function signIn(event, signup) {
    return submit(event, async body => {
      const result = await api(signup ? 'auth/sign-up' : 'auth/sign-in', { body });
      const next = { token: result.token, id: result.user._id };
      sessionStorage.setItem('subdub', JSON.stringify(next));
      setSession(next);
    });
  }

  function saveSubscription(event, id, done) {
    return submit(event, async (body, form) => {
      if (body.endDate < body.startDate) throw new Error('Choose an end date on or after the start date.');
      if (body.overrideDate) {
        if (body.overrideDate <= body.startDate || body.overrideDate > body.endDate) throw new Error('Choose a renewal after the start date and on or before the end date.');
        body.renewalDate = body.overrideDate + 'T00:00:00+05:30';
      }
      delete body.overrideDate;
      body.startDate += 'T00:00:00+05:30';
      body.endDate += 'T00:00:00+05:30';
      const { subscription } = await api(id ? 'subscriptions/' + id : 'subscriptions', { body, token: session.token, method: id ? 'PUT' : 'POST' });
      setItems(current => id ? current.map(item => item._id === id ? subscription : item) : [...current, subscription]);
      form.reset();
      form.closest('details').open = false;
      done();
      setFeedback('Subscription saved.');
    });
  }

  function removeSubscription(event, id, done) {
    return submit(event, async () => {
      await api('subscriptions/' + id, { token: session.token, method: 'DELETE' });
      setItems(current => current.filter(item => item._id !== id));
      done();
      setFeedback('Subscription removed.');
    });
  }

  return <>
    <header>
      <strong className="brand"><span aria-hidden="true">↻</span> Renewly</strong>
      {session && <button disabled={busy} onClick={signOut}>Sign out</button>}
    </header>
    <main>
      {session
        ? <Dashboard items={items} busy={busy} onSubmit={saveSubscription} onRemove={removeSubscription} />
        : <AccountForm busy={busy} onSubmit={signIn} />}
      <p id="feedback" role="status">{feedback}</p>
    </main>
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
