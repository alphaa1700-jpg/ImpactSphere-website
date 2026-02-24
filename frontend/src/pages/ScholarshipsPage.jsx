import { useEffect, useState } from 'react';
import Button from '../components/Button';
import Input from '../components/Input';
import { scholarshipService } from '../services';
import useAuth from '../hooks/useAuth';

export default function ScholarshipsPage() {
  const { user } = useAuth();
  const [scholarships, setScholarships] = useState([]);
  const [applications, setApplications] = useState([]);
  const [error, setError] = useState('');
  const [schForm, setSchForm] = useState({ name: '', description: '', budget: '' });
  const [appForm, setAppForm] = useState({ fullName: '', email: '', phone: '', statement: '', scholarshipId: '' });

  const load = async () => {
    try {
      const sch = await scholarshipService.list();
      setScholarships(sch);
      if (user?.role === 'ADMIN') {
        const apps = await scholarshipService.listApplications();
        setApplications(apps);
      }
    } catch (e) {
      setError(e?.response?.data?.message || 'Failed to load scholarship data');
    }
  };

  useEffect(() => { load(); }, []);

  const createScholarship = async (e) => {
    e.preventDefault();
    try {
      await scholarshipService.create({ ...schForm, budget: Number(schForm.budget) });
      setSchForm({ name: '', description: '', budget: '' });
      load();
    } catch (err) { setError(err?.response?.data?.message || 'Failed to create scholarship'); }
  };

  const apply = async (e) => {
    e.preventDefault();
    try {
      await scholarshipService.apply({ ...appForm, scholarshipId: Number(appForm.scholarshipId) });
      setAppForm({ fullName: '', email: '', phone: '', statement: '', scholarshipId: '' });
      load();
    } catch (err) { setError(err?.response?.data?.message || 'Failed to submit application'); }
  };

  const review = async (id, status) => {
    try { await scholarshipService.reviewApplication(id, { status }); load(); }
    catch (err) { setError(err?.response?.data?.message || 'Failed to review application'); }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Scholarships</h1>
      {user?.role === 'ADMIN' ? (
        <form className="grid gap-3 md:grid-cols-2" onSubmit={createScholarship}>
          <Input label="Name" value={schForm.name} onChange={(e) => setSchForm({ ...schForm, name: e.target.value })} required />
          <Input label="Budget" type="number" value={schForm.budget} onChange={(e) => setSchForm({ ...schForm, budget: e.target.value })} required />
          <Input label="Description" value={schForm.description} onChange={(e) => setSchForm({ ...schForm, description: e.target.value })} required />
          <Button type="submit">Create Scholarship</Button>
        </form>
      ) : null}
      <form className="grid gap-3 md:grid-cols-2" onSubmit={apply}>
        <Input label="Applicant Name" value={appForm.fullName} onChange={(e) => setAppForm({ ...appForm, fullName: e.target.value })} required />
        <Input label="Email" type="email" value={appForm.email} onChange={(e) => setAppForm({ ...appForm, email: e.target.value })} required />
        <Input label="Phone" value={appForm.phone} onChange={(e) => setAppForm({ ...appForm, phone: e.target.value })} required />
        <Input label="Statement" value={appForm.statement} onChange={(e) => setAppForm({ ...appForm, statement: e.target.value })} required />
        <label className="text-sm">Scholarship<select className="mt-1 w-full rounded border px-3 py-2" value={appForm.scholarshipId} onChange={(e) => setAppForm({ ...appForm, scholarshipId: e.target.value })} required><option value="">Select</option>{scholarships.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <Button type="submit">Submit Application</Button>
      </form>
      {error ? <p className="text-red-600">{error}</p> : null}
      <h2 className="text-lg font-semibold">Scholarship List</h2>
      <table className="min-w-full border"><thead className="bg-slate-100"><tr><th className="p-2">Name</th><th>Description</th><th>Budget</th><th>Open</th></tr></thead><tbody>{scholarships.map((s) => <tr key={s.id} className="border-t"><td className="p-2">{s.name}</td><td>{s.description}</td><td>{s.budget}</td><td>{String(s.open)}</td></tr>)}</tbody></table>
      {user?.role === 'ADMIN' ? <><h2 className="text-lg font-semibold">Applications</h2><table className="min-w-full border"><thead className="bg-slate-100"><tr><th className="p-2">Name</th><th>Email</th><th>Scholarship</th><th>Status</th><th>Action</th></tr></thead><tbody>{applications.map((a) => <tr key={a.id} className="border-t"><td className="p-2">{a.fullName}</td><td>{a.email}</td><td>{a.scholarshipName}</td><td>{a.status}</td><td>{a.status === 'SUBMITTED' || a.status === 'UNDER_REVIEW' ? <div className="flex gap-2"><button className="rounded border px-2" onClick={() => review(a.id, 'APPROVED')}>Approve</button><button className="rounded border px-2" onClick={() => review(a.id, 'REJECTED')}>Reject</button></div> : '-'}</td></tr>)}</tbody></table></> : null}
    </div>
  );
}
