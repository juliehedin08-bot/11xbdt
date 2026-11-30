import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAppContext } from '../../context/AppContext';
import { BrandLogo } from '../../components/brand/BrandLogo';

export default function AdminLogin() {
  const navigate = useNavigate();
  const { loginAdmin, isAdmin } = useAppContext();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // If already logged in, redirect
  React.useEffect(() => {
    if (isAdmin) {
      navigate('/admin/dashboard');
    }
  }, [isAdmin, navigate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please fill in all fields');
      return;
    }
    
    // Mock authentication
    loginAdmin();
    toast.success('Logged in successfully');
    navigate('/admin/dashboard');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-base px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="mx-auto inline-flex items-center justify-center bg-[#060709] border border-white/15 px-5 py-3 rounded-2xl shadow-md mb-4">
            <BrandLogo className="h-12 w-auto max-w-[220px]" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Moderator Login</h1>
          <p className="text-text-secondary">Sign in to manage requests and settings.</p>
        </div>
        
        <Card>
          <CardContent className="p-6 md:p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              <Input
                label="Email Address"
                type="email"
                placeholder="admin@playflow.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Input
                label="Password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Button type="submit" fullWidth size="lg" className="mt-4">
                LOGIN TO DASHBOARD
              </Button>
            </form>
            <div className="mt-6 text-center text-xs text-text-secondary">
              For this prototype, any email/password combination will work.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
