import { useState } from 'react';
import { User, Lock, Trash2, Save, Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/services/api';
import { useAuthStore } from '@/store/auth.store';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, Modal } from '@/components/ui/index';
import { getErrorMessage } from '@/utils';
import { useNavigate } from 'react-router-dom';

// ── API helpers ──────────────────────────────────────────────────────────────
const profileApi = {
  get:            ()           => api.get<{ data: { id: string; name: string; email: string; createdAt: string } }>('/profile'),
  update:         (data: object) => api.patch('/profile', data),
  changePassword: (data: object) => api.post('/profile/change-password', data),
  delete:         (password: string) => api.delete('/profile', { data: { password } }),
};

// ── Sub-components ───────────────────────────────────────────────────────────
function ProfileSection() {
  const queryClient = useQueryClient();
  const { setAuth, accessToken, refreshToken } = useAuthStore();

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: () => profileApi.get().then((r) => r.data.data),
  });

  const [form, setForm] = useState({ name: '', email: '' });
  const [dirty, setDirty] = useState(false);

  // Pre-fill once loaded
  if (profile && !dirty && !form.name && !form.email) {
    setForm({ name: profile.name, email: profile.email });
  }

  const { mutate: save, isPending } = useMutation({
    mutationFn: () => profileApi.update({ name: form.name, email: form.email }),
    onSuccess: (res) => {
      const updated = (res.data as { data: { name: string; email: string } }).data;
      // Update auth store so sidebar name refreshes
      const currentUser = useAuthStore.getState().user;
      if (currentUser && accessToken && refreshToken) {
        setAuth({ ...currentUser, ...updated }, accessToken, refreshToken);
      }
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast.success('Profile updated');
      setDirty(false);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <Card className="p-6 space-y-5">
      <div className="flex items-center gap-3 pb-4 border-b border-surface-200 dark:border-surface-800">
        <div className="w-9 h-9 rounded-xl bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center">
          <User className="w-4.5 h-4.5 text-brand-600 dark:text-brand-400" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
            Personal Information
          </h2>
          <p className="text-xs text-surface-400">Update your display name and email</p>
        </div>
      </div>

      <Input
        label="Full name"
        value={form.name}
        onChange={(e) => { setForm({ ...form, name: e.target.value }); setDirty(true); }}
        placeholder="Jane Doe"
      />
      <Input
        label="Email address"
        type="email"
        value={form.email}
        onChange={(e) => { setForm({ ...form, email: e.target.value }); setDirty(true); }}
        placeholder="you@example.com"
      />

      <div className="flex justify-end">
        <Button
          icon={<Save className="w-4 h-4" />}
          onClick={() => save()}
          loading={isPending}
          disabled={!dirty}
        >
          Save changes
        </Button>
      </div>
    </Card>
  );
}

function PasswordSection() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { mutate: change, isPending } = useMutation({
    mutationFn: () => profileApi.changePassword({
      currentPassword: form.currentPassword,
      newPassword: form.newPassword,
    }),
    onSuccess: () => {
      toast.success('Password changed successfully');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setErrors({});
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.currentPassword) e.currentPassword = 'Required';
    if (form.newPassword.length < 8) e.newPassword = 'At least 8 characters';
    else if (!/[A-Z]/.test(form.newPassword)) e.newPassword = 'Needs an uppercase letter';
    else if (!/[0-9]/.test(form.newPassword)) e.newPassword = 'Needs a number';
    if (form.newPassword !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  return (
    <Card className="p-6 space-y-5">
      <div className="flex items-center gap-3 pb-4 border-b border-surface-200 dark:border-surface-800">
        <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
          <Lock className="w-4.5 h-4.5 text-amber-600 dark:text-amber-400" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
            Change Password
          </h2>
          <p className="text-xs text-surface-400">Use a strong password you don't use elsewhere</p>
        </div>
      </div>

      <div className="relative">
        <Input
          label="Current password"
          type={show ? 'text' : 'password'}
          value={form.currentPassword}
          onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
          error={errors.currentPassword}
          autoComplete="current-password"
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          className="absolute right-3 top-9 text-surface-400"
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>

      <Input
        label="New password"
        type={show ? 'text' : 'password'}
        value={form.newPassword}
        onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
        error={errors.newPassword}
        autoComplete="new-password"
      />

      <Input
        label="Confirm new password"
        type={show ? 'text' : 'password'}
        value={form.confirmPassword}
        onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
        error={errors.confirmPassword}
        autoComplete="new-password"
      />

      <div className="flex justify-end">
        <Button
          icon={<Lock className="w-4 h-4" />}
          onClick={() => { if (validate()) change(); }}
          loading={isPending}
        >
          Update password
        </Button>
      </div>
    </Card>
  );
}

function DangerZone() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const { logout } = useAuthStore();
  const navigate = useNavigate();

  const { mutate: deleteAccount, isPending } = useMutation({
    mutationFn: () => profileApi.delete(password),
    onSuccess: () => {
      toast.success('Account deleted');
      logout();
      navigate('/login');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <>
      <Card className="p-6 border-red-200 dark:border-red-900/50">
        <div className="flex items-center gap-3 pb-4 border-b border-red-100 dark:border-red-900/30 mb-4">
          <div className="w-9 h-9 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
            <ShieldAlert className="w-4.5 h-4.5 text-red-600 dark:text-red-400" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-red-700 dark:text-red-400">Danger Zone</h2>
            <p className="text-xs text-surface-400">Irreversible account actions</p>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-surface-800 dark:text-surface-200">
              Delete account
            </p>
            <p className="text-xs text-surface-400 mt-0.5">
              Permanently remove your account, documents, and all data
            </p>
          </div>
          <Button
            variant="danger"
            size="sm"
            icon={<Trash2 className="w-4 h-4" />}
            onClick={() => setOpen(true)}
          >
            Delete
          </Button>
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Delete account permanently?">
        <p className="text-sm text-surface-600 dark:text-surface-400 mb-4">
          This will delete all your documents, chats, quizzes, and results.
          This action <strong>cannot be undone</strong>.
        </p>
        <Input
          label="Confirm with your password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter password to confirm"
        />
        <div className="flex gap-3 justify-end mt-5">
          <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            variant="danger"
            loading={isPending}
            disabled={!password}
            onClick={() => deleteAccount()}
          >
            Delete my account
          </Button>
        </div>
      </Modal>
    </>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
export default function ProfilePage() {
  return (
    <div className="p-6 max-w-2xl mx-auto">
      <PageHeader
        title="Account Settings"
        description="Manage your profile, password, and account preferences"
      />

      <div className="space-y-6">
        <ProfileSection />
        <PasswordSection />
        <DangerZone />
      </div>
    </div>
  );
}
