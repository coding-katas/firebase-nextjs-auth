'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Mail, Lock, User, ShoppingCart, Store } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';

export function SignUpForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [roles, setRoles] = useState<string[]>(['BUYER']); // Default to BUYER
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const { signUp } = useAuth();

  const handleRoleChange = (role: string, checked: boolean) => {
    if (checked) {
      setRoles(prev => [...prev, role]);
    } else {
      setRoles(prev => prev.filter(r => r !== role));
    }
  };

  const validatePassword = (password: string) => {
    const minLength = 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    if (password.length < minLength) {
      return `Password must be at least ${minLength} characters long`;
    }
    if (!hasUpperCase) {
      return 'Password must contain at least one uppercase letter';
    }
    if (!hasLowerCase) {
      return 'Password must contain at least one lowercase letter';
    }
    if (!hasNumbers) {
      return 'Password must contain at least one number';
    }
    if (!hasSpecialChar) {
      return 'Password must contain at least one special character';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Validate password strength
    const passwordError = validatePassword(password);
    if (passwordError) {
      setError(passwordError);
      setLoading(false);
      return;
    }

    // Check password confirmation
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    // Check role selection
    if (roles.length === 0) {
      setError('Please select at least one role');
      setLoading(false);
      return;
    }

    try {
      await signUp(email, password, name, roles);
      // Account created successfully
      console.log('✅ Account created successfully');
      setSuccess(true);
      setError('');

      // Immediate redirect for better UX - Firebase auth state will handle the rest
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 100);

    } catch (err: any) {
      console.error('❌ Sign up error:', err);
      setError(err.message || 'Failed to create account');
      setLoading(false);
      setSuccess(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Create Account</CardTitle>
        <CardDescription>Sign up to get started</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-50 text-green-600 p-3 rounded-md text-sm">
              ✅ Account created successfully! You will be redirected shortly.
            </div>
          )}
          
          <div className="space-y-2">
            <label className="text-sm font-medium">Name</label>
            <div className="relative">
              <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="pl-10"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Account Type</label>
            <div className="space-y-3">
              <div className="flex items-center space-x-3 p-3 border rounded-lg">
                <Checkbox
                  id="buyer"
                  checked={roles.includes('BUYER')}
                  onCheckedChange={(checked) => handleRoleChange('BUYER', checked as boolean)}
                />
                <div className="flex items-center space-x-2">
                  <ShoppingCart className="h-4 w-4 text-green-600" />
                  <div>
                    <label htmlFor="buyer" className="text-sm font-medium cursor-pointer">
                      Buyer
                    </label>
                    <p className="text-xs text-gray-500">Purchase products from our marketplace</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-3 p-3 border rounded-lg">
                <Checkbox
                  id="seller"
                  checked={roles.includes('SELLER')}
                  onCheckedChange={(checked) => handleRoleChange('SELLER', checked as boolean)}
                />
                <div className="flex items-center space-x-2">
                  <Store className="h-4 w-4 text-blue-600" />
                  <div>
                    <label htmlFor="seller" className="text-sm font-medium cursor-pointer">
                      Seller
                    </label>
                    <p className="text-xs text-gray-500">Sell your products on our marketplace</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-10"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10"
                required
                minLength={8}
              />
            </div>
            <div className="text-xs text-gray-500 space-y-1">
              <p>Password must contain:</p>
              <ul className="ml-2 space-y-1">
                <li className={password.length >= 8 ? 'text-green-600' : 'text-gray-400'}>
                  • At least 8 characters
                </li>
                <li className={/[A-Z]/.test(password) ? 'text-green-600' : 'text-gray-400'}>
                  • One uppercase letter
                </li>
                <li className={/[a-z]/.test(password) ? 'text-green-600' : 'text-gray-400'}>
                  • One lowercase letter
                </li>
                <li className={/\d/.test(password) ? 'text-green-600' : 'text-gray-400'}>
                  • One number
                </li>
                <li className={/[!@#$%^&*(),.?":{}|<>]/.test(password) ? 'text-green-600' : 'text-gray-400'}>
                  • One special character
                </li>
              </ul>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Confirm Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="pl-10"
                required
              />
            </div>
            {confirmPassword && password !== confirmPassword && (
              <p className="text-sm text-red-600">Passwords do not match</p>
            )}
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading && success
              ? 'Account created! Redirecting...'
              : loading
              ? 'Creating account...'
              : 'Sign Up'
            }
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
