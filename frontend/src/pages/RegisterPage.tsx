import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, Eye, EyeOff, Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useRegister } from '@/hooks';
import { cn } from '@/utils';

const passwordRules = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'One uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'One number', test: (p: string) => /[0-9]/.test(p) },
];

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { mutate: register, isPending } = useRegister();

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim() || form.name.length < 2) e.name = 'Name must be at least 2 characters';
    if (!form.email) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Invalid email';
    if (!form.password) e.password = 'Password is required';
    else if (!passwordRules.every((r) => r.test(form.password))) {
      e.password = 'Password does not meet requirements';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    register(form);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-surface-50 via-brand-50/30 to-surface-100 dark:from-surface-950 dark:via-brand-950/20 dark:to-surface-900 flex items-center justify-center p-4">
      <div className="w-full max-w-sm animate-slide-up">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2.5 mb-8">
          <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center shadow-glow">
            <GraduationCap className="w-5.5 h-5.5 text-white" strokeWidth={2.5} />
          </div>
          <span className="text-2xl font-bold text-surface-900 dark:text-white tracking-tight">
            Learnova
          </span>
        </div>

        <div className="card p-7">
          <h1 className="text-xl font-bold text-surface-900 dark:text-surface-100 mb-1">
            Create your account
          </h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mb-6">
            Start studying smarter with AI
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Full name"
              type="text"
              placeholder="Jane Doe"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              error={errors.name}
              autoFocus
            />

            <Input
              label="Email"
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              error={errors.email}
            />

            <div className="relative">
              <Input
                label="Password"
                type={showPw ? 'text' : 'password'}
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                error={errors.password}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-3 top-9 text-surface-400 hover:text-surface-600 transition-colors"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Password strength */}
            {form.password && (
              <div className="space-y-1.5 animate-fade-in">
                {passwordRules.map((rule) => {
                  const ok = rule.test(form.password);
                  return (
                    <div key={rule.label} className="flex items-center gap-2">
                      <div className={cn(
                        'w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 transition-colors',
                        ok ? 'bg-emerald-500' : 'bg-surface-200 dark:bg-surface-700'
                      )}>
                        <Check className={cn('w-2.5 h-2.5', ok ? 'text-white' : 'text-transparent')} />
                      </div>
                      <span className={cn(
                        'text-xs transition-colors',
                        ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-surface-400'
                      )}>
                        {rule.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <Button type="submit" className="w-full" loading={isPending}>
              Create account
            </Button>
          </form>

          <p className="text-center text-sm text-surface-500 mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-brand-600 dark:text-brand-400 font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
