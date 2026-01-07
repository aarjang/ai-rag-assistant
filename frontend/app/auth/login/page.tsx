"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const router = useRouter();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const formData = new FormData();
            formData.append('username', email);
            formData.append('password', password);

            const res = await api.post('/api/v1/auth/login/access-token', formData, {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                }
            });

            const { access_token, user_role, is_approved } = res.data;
            localStorage.setItem('token', access_token);
            localStorage.setItem('role', user_role);

            if (!is_approved && user_role !== 'admin') {
                setError("Your account is pending approval by an admin.");
                return;
            }

            if (user_role === 'admin') {
                router.push('/admin');
            } else {
                router.push('/chat');
            }
        } catch (err: any) {
            setError('Invalid credentials or server error.');
        }
    };

    return (
        <div className="glass-panel p-8 w-full max-w-md">
            <h2 className="text-3xl font-bold mb-6 text-center">Welcome Back</h2>
            {error && <div className="bg-red-500/20 text-red-200 p-3 rounded mb-4 text-sm">{error}</div>}
            <form onSubmit={handleLogin} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium mb-1 text-slate-400">Email</label>
                    <input
                        type="email"
                        className="input-primary"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1 text-slate-400">Password</label>
                    <input
                        type="password"
                        className="input-primary"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </div>
                <button type="submit" className="btn-primary w-full mt-4">
                    Login
                </button>
            </form>
            <div className="mt-4 text-center text-sm text-slate-400">
                Don't have an account? <Link href="/auth/register" className="text-blue-400 hover:text-blue-300">Register</Link>
            </div>
        </div>
    );
}
