"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';

export default function Register() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const router = useRouter();

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.post('/api/v1/auth/register', {
                email,
                password
            });
            // Redirect to login with success message ideally, or just login
            router.push('/auth/login');
        } catch (err: any) {
            setError(err.response?.data?.detail || 'Registration failed.');
        }
    };

    return (
        <div className="glass-panel p-8 w-full max-w-md">
            <h2 className="text-3xl font-bold mb-6 text-center">Create Account</h2>
            {error && <div className="bg-red-500/20 text-red-200 p-3 rounded mb-4 text-sm">{error}</div>}
            <form onSubmit={handleRegister} className="space-y-4">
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
                    Sign Up
                </button>
            </form>
            <div className="mt-4 text-center text-sm text-slate-400">
                Already have an account? <Link href="/auth/login" className="text-blue-400 hover:text-blue-300">Login</Link>
            </div>
        </div>
    );
}
