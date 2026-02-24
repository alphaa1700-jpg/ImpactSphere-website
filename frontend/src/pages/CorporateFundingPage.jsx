import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, FolderSearch } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import Button from '../components/Button';
import Input from '../components/Input';
import Skeleton from '../components/ui/Skeleton';
import useAuth from '../hooks/useAuth';
import { corporateApi } from '../lib/api';
import { getApiErrorMessage } from '../lib/errors';

const schema = z.object({
  title: z.string().min(3, 'Title is required'),
  description: z.string().min(10, 'Description is too short'),
  requestedAmount: z.coerce.number().positive('Amount must be greater than zero'),
  corporateId: z.preprocess((value) => (value === '' || value == null ? undefined : value), z.coerce.number().positive().optional())
});

export default function CorporateFundingPage() {
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState('');
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState('');

  const canSubmit = useMemo(() => ['ADMIN', 'CORPORATE'].includes(user?.role), [user?.role]);
  const canReview = useMemo(() => user?.role === 'ADMIN', [user?.role]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { title: '', description: '', requestedAmount: '', corporateId: '' }
  });

  const load = async () => {
    try {
      setLoading(true);
      setForbidden(false);
      setError('');
      const result = await corporateApi.listProposals(statusFilter ? { status: statusFilter } : {});
      setProposals(result);
    } catch (e) {
      if (e?.response?.status === 403) {
        setForbidden(true);
        return;
      }
      setError(getApiErrorMessage(e, 'Failed to fetch proposals'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const submit = async (values) => {
    try {
      const payload = {
        title: values.title,
        description: values.description,
        requestedAmount: values.requestedAmount
      };
      if (user?.role === 'ADMIN' && values.corporateId) payload.corporateId = values.corporateId;
      await corporateApi.createProposal(payload);
      toast.success('Proposal submitted successfully');
      reset({ title: '', description: '', requestedAmount: '', corporateId: '' });
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'Failed to submit proposal'));
    }
  };

  const review = async (id, status) => {
    try {
      await corporateApi.reviewProposal(id, { status });
      toast.success(`Proposal ${status.toLowerCase()}`);
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'Review failed'));
    }
  };

  if (forbidden) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
        <div className="flex items-center gap-2 text-lg font-semibold"><AlertTriangle size={18} /> Access restricted</div>
        <p className="mt-2 text-sm">You do not have permission to access this section. Contact an administrator if this is unexpected.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Corporate Funding</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Manage submissions, approvals, and proposal status tracking.</p>
      </div>

      {canSubmit ? (
        <form className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-2 dark:border-slate-800 dark:bg-slate-900" onSubmit={handleSubmit(submit)}>
          <Input label="Title" {...register('title')} error={errors.title?.message} />
          <Input label="Requested Amount" type="number" step="0.01" {...register('requestedAmount')} error={errors.requestedAmount?.message} />
          {user?.role === 'ADMIN' ? <Input label="Corporate ID (Admin only)" type="number" {...register('corporateId')} error={errors.corporateId?.message} /> : null}
          <Input label="Description" {...register('description')} error={errors.description?.message} className="md:col-span-2" />
          <div className="md:col-span-2"><Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Submitting...' : 'Submit Proposal'}</Button></div>
        </form>
      ) : null}

      <div className="flex items-center gap-3">
        <label className="text-sm font-medium">Status Filter</label>
        <select className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {error ? <p className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">{error}</p> : null}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <table className="min-w-full text-sm">
          <thead className="text-left text-slate-500 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Corporate</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <tr key={i}><td colSpan={5} className="px-4 py-2"><Skeleton className="h-8" /></td></tr>
              ))
            ) : proposals.length ? (
              proposals.map((p) => (
                <tr key={p.id} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="px-4 py-3">{p.title}</td>
                  <td className="px-4 py-3">{p.corporateName}</td>
                  <td className="px-4 py-3">{p.requestedAmount}</td>
                  <td className="px-4 py-3">{p.status}</td>
                  <td className="px-4 py-3">
                    {canReview && p.status === 'PENDING' ? (
                      <div className="flex gap-2">
                        <Button type="button" variant="secondary" onClick={() => review(p.id, 'APPROVED')}>Approve</Button>
                        <Button type="button" variant="danger" onClick={() => review(p.id, 'REJECTED')}>Reject</Button>
                      </div>
                    ) : '-'}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="px-4 py-8" colSpan={5}>
                  <div className="flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400">
                    <FolderSearch size={20} />
                    <p>No proposals found for the selected filter.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
