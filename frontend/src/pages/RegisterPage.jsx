import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import Input from '../components/Input';
import useAuth from '../hooks/useAuth';
import { getApiErrorMessage } from '../lib/errors';

const schema = z.object({
  fullName: z.string().min(2, 'Name is required'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['VOLUNTEER', 'CORPORATE', 'ADMIN'])
});

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({ resolver: zodResolver(schema), defaultValues: { fullName: '', email: '', password: '', role: 'VOLUNTEER' } });

  const onSubmit = async (values) => {
    try {
      await registerUser(values);
      toast.success('Account created');
      navigate('/dashboard');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Registration failed'));
    }
  };

  return (
    <div className="mx-auto mt-16 max-w-md px-4">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h1 className="mb-1 text-2xl font-semibold">Create Account</h1>
        <p className="mb-5 text-sm text-slate-500 dark:text-slate-400">Start managing volunteer operations</p>

        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <Input label="Full Name" {...register('fullName')} error={errors.fullName?.message} />
          <Input label="Email" type="email" {...register('email')} error={errors.email?.message} />
          <Input label="Password" type="password" {...register('password')} error={errors.password?.message} />
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Role
            <select {...register('role')} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
              <option value="VOLUNTEER">Volunteer</option>
              <option value="CORPORATE">Corporate</option>
              <option value="ADMIN">Admin</option>
            </select>
          </label>
          <Button type="submit" className="w-full" disabled={isSubmitting}>{isSubmitting ? 'Creating account...' : 'Create Account'}</Button>
        </form>

        <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
          Already have an account? <Link className="font-medium text-slate-900 underline dark:text-white" to="/login">Sign in</Link>
        </p>
      </motion.div>
    </div>
  );
}
