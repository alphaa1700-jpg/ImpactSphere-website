import { useEffect, useState } from 'react';
import Button from '../components/Button';
import Input from '../components/Input';
import { animalService } from '../services';

export default function AnimalWelfarePage() {
  const [form, setForm] = useState({ name: '', description: '', fundingTarget: '', startDate: '', endDate: '' });
  const [programs, setPrograms] = useState([]);
  const [error, setError] = useState('');

  const load = () => animalService.list().then(setPrograms).catch((e) => setError(e?.response?.data?.message || 'Failed to fetch programs'));
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await animalService.create({ ...form, fundingTarget: Number(form.fundingTarget) });
      setForm({ name: '', description: '', fundingTarget: '', startDate: '', endDate: '' });
      load();
    } catch (err) { setError(err?.response?.data?.message || 'Failed to create program'); }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Animal Welfare Programs</h1>
      <form className="grid gap-3 md:grid-cols-2" onSubmit={submit}>
        <Input label="Program Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <Input label="Funding Target" type="number" value={form.fundingTarget} onChange={(e) => setForm({ ...form, fundingTarget: e.target.value })} required />
        <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
        <Input label="Start Date" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
        <Input label="End Date" type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
        <Button type="submit">Create Program</Button>
      </form>
      {error ? <p className="text-red-600">{error}</p> : null}
      <table className="min-w-full border"><thead className="bg-slate-100"><tr><th className="p-2">Name</th><th>Target</th><th>Collected</th><th>Progress</th></tr></thead><tbody>{programs.map((p) => <tr key={p.id} className="border-t"><td className="p-2">{p.name}</td><td>{p.fundingTarget}</td><td>{p.collectedAmount}</td><td>{Math.min(100, ((Number(p.collectedAmount || 0) / Number(p.fundingTarget || 1)) * 100)).toFixed(1)}%</td></tr>)}</tbody></table>
    </div>
  );
}
