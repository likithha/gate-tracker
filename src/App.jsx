import { useEffect, useState } from 'react';
import { ResponsiveContainer as RC, BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';

async function call(url, method = 'GET', body) {
  const r = await fetch('/api/' + url, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.token }, body: body && JSON.stringify(body) });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Request failed');
  return r;
}
const values = e => { e.preventDefault(); return Object.fromEntries(new FormData(e.target)); };

export default function App() {
  const [auth, setAuth] = useState(!!localStorage.token);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const logout = () => { localStorage.clear(); setAuth(false); setData(null); setReply(''); };
  const load = () => call('data').then(r => r.json()).then(setData).catch(e => setError(e.message));
  useEffect(() => { if (auth) load(); }, [auth]);
  const save = (url) => async e => {
    const form = e.target, body = values(e);
    try { await call(url, 'POST', body); form.reset(); setError(''); load(); } catch (x) { setError(x.message); }
  };
  const ask = async (url, body) => {
    setBusy(true); setReply('');
    try {
      const reader = (await call(url, 'POST', body)).body.pipeThrough(new TextDecoderStream()).getReader();
      for (;;) { const { value, done } = await reader.read(); if (done) break; setReply(t => t + value); }
    } catch (x) { setReply(x.message); }
    setBusy(false);
  };
  if (!auth) return (
    <form className="box max-w-sm mx-auto mt-24 space-y-3" onSubmit={async e => {
      const mode = e.nativeEvent.submitter.value, body = values(e);
      try { const { token } = await (await call(mode, 'POST', body)).json(); localStorage.token = token; setError(''); setAuth(true); }
      catch (x) { setError(x.message); }
    }}>
      <h1 className="text-3xl font-black">GATE Tracker</h1>
      <input className="field" name="email" type="email" placeholder="Email" required />
      <input className="field" name="password" type="password" placeholder="Password (8+ characters)" required />
      <button className="btn w-full" value="login">Log in</button>
      <button className="w-full underline" value="register">Create account</button>
      <p role="alert" className="text-red-700">{error}</p>
    </form>
  );
  if (!data) return <p className="p-8">{error || 'Loading…'} <button className="underline" onClick={logout}>Log out</button></p>;
  const pick = <select className="field" name="topic_id">{data.topics.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select>;
  return (
    <main className="max-w-5xl mx-auto p-4 grid gap-4 md:grid-cols-2">
      <header className="md:col-span-2 flex justify-between border-b-4 border-[#2440a8] pb-2">
        <h1 className="text-3xl font-black">GATE Tracker</h1><button onClick={logout} className="underline">Log out</button>
      </header>
      {error && <p role="alert" className="md:col-span-2 text-red-700">{error}</p>}
      <section className="box md:col-span-2"><h2 className="font-bold mb-2">Syllabus sheet (bubbles: not started, learning, done)</h2>
        <div className="grid sm:grid-cols-2 gap-x-8">{data.topics.map(t => (
          <div key={t.id} className="flex items-center gap-2 py-1"><span className="flex-1">{t.name}</span>
            {['not started', 'learning', 'done'].map((label, s) => <button key={s} aria-label={`${t.name}: ${label}`} aria-pressed={t.status === s}
              onClick={() => call('topics/' + t.id, 'PUT', { status: s }).then(load).catch(e => setError(e.message))}
              className={`w-6 h-6 rounded-full border-2 border-[#2440a8] transition ${t.status === s ? 'bg-[#2440a8] scale-110' : ''}`} />)}
          </div>))}
        </div>
      </section>
      <section className="box"><h2 className="font-bold">Hours per subject</h2>
        <RC height={300}><BarChart data={data.topics} layout="vertical"><XAxis type="number" /><YAxis type="category" dataKey="name" width={120} interval={0} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="hours" fill="#2440a8" /></BarChart></RC>
      </section>
      <section className="box"><h2 className="font-bold">Mock test scores</h2>
        <RC height={300}><LineChart data={data.mocks}><XAxis dataKey="date" /><YAxis /><Tooltip /><Line dataKey="score" stroke="#2440a8" strokeWidth={3} /></LineChart></RC>
      </section>
      <section className="box space-y-4">
        <form onSubmit={save('logs')} className="space-y-2"><h2 className="font-bold">Log study time</h2>{pick}<input className="field" name="hours" type="number" step="0.5" min="0.5" max="24" placeholder="Hours" required /><button className="btn">Save hours</button></form>
        <form onSubmit={save('mocks')} className="space-y-2"><h2 className="font-bold">Add mock test</h2><input className="field" name="name" placeholder="Test name" required /><input className="field" name="score" type="number" step="0.01" max="100" placeholder="Score out of 100" required /><button className="btn">Save score</button></form>
      </section>
      <section className="box space-y-2">
        <form onSubmit={save('mistakes')} className="space-y-2"><h2 className="font-bold">Mistake book</h2>{pick}<textarea className="field" name="note" placeholder="What went wrong?" required /><button className="btn">Save mistake</button></form>
        <ul className="max-h-40 overflow-auto text-sm">{data.mistakes.map(m => <li key={m.id} className="border-b py-1"><b>{m.subject}:</b> {m.note}</li>)}</ul>
        <button className="btn" disabled={busy} onClick={() => ask('analyze')}>Analyze my mistakes</button>
      </section>
      <section className="box md:col-span-2 space-y-2"><h2 className="font-bold">Ask a doubt</h2>
        <form className="flex gap-2" onSubmit={e => ask('chat', values(e))}><input className="field" name="message" placeholder="When does Belady's anomaly occur?" required /><button className="btn" disabled={busy}>Ask</button></form>
        <p className="whitespace-pre-wrap" aria-live="polite">{reply || (busy ? 'Thinking…' : '')}</p>
      </section>
    </main>
  );
}
