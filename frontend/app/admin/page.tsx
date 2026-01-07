"use client";
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useRouter } from 'next/navigation';

interface User {
    id: number;
    email: string;
    role: string;
    is_active: boolean;
    is_approved: boolean;
}

interface Document {
    id: number;
    filename: string;
    created_at: string;
}

export default function AdminDashboard() {
    const [users, setUsers] = useState<User[]>([]);
    const [documents, setDocuments] = useState<Document[]>([]);
    const [file, setFile] = useState<File | null>(null);
    const router = useRouter();

    useEffect(() => {
        fetchUsers();
        fetchDocuments();
    }, []);

    const fetchUsers = async () => {
        try {
            const res = await api.get('/api/v1/users/');
            setUsers(res.data);
        } catch (e) {
            // If 403, redirect?
        }
    };

    const fetchDocuments = async () => {
        try {
            const res = await api.get('/api/v1/documents/');
            setDocuments(res.data);
        } catch (e) {
            console.error(e)
        }
    };

    const handleApprove = async (userId: number, approved: boolean) => {
        await api.patch(`/api/v1/users/${userId}`, { is_approved: approved });
        fetchUsers();
    };

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);
        try {
            await api.post('/api/v1/documents/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setFile(null);
            fetchDocuments();
        } catch (e) {
            alert("Upload failed");
        }
    };

    return (
        <div className="w-full max-w-6xl p-6">
            <h1 className="text-4xl font-bold mb-8">Admin Dashboard</h1>

            {/* Stats / Overview could go here */}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

                {/* User Management */}
                <div className="glass-panel p-6">
                    <h2 className="text-2xl font-bold mb-4 flex justify-between items-center">
                        User Management <span>{users.length} Users</span>
                    </h2>
                    <div className="overflow-auto max-h-[500px]">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="text-slate-400 border-b border-white/10">
                                    <th className="p-2">Email</th>
                                    <th className="p-2">Role</th>
                                    <th className="p-2">Status</th>
                                    <th className="p-2">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map(u => (
                                    <tr key={u.id} className="border-b border-white/5 hover:bg-white/5">
                                        <td className="p-2">{u.email}</td>
                                        <td className="p-2 text-sm">{u.role}</td>
                                        <td className="p-2">
                                            {u.is_approved ?
                                                <span className="text-green-400 text-xs px-2 py-1 bg-green-400/10 rounded">Active</span> :
                                                <span className="text-yellow-400 text-xs px-2 py-1 bg-yellow-400/10 rounded">Pending</span>
                                            }
                                        </td>
                                        <td className="p-2">
                                            {!u.is_approved && (
                                                <button
                                                    onClick={() => handleApprove(u.id, true)}
                                                    className="text-blue-400 hover:text-blue-300 text-sm font-bold"
                                                >
                                                    Approve
                                                </button>
                                            )}
                                            {u.is_approved && u.role !== 'admin' && (
                                                <button
                                                    onClick={() => handleApprove(u.id, false)}
                                                    className="text-red-400 hover:text-red-300 text-sm"
                                                >
                                                    Revoke
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Knowledge Base */}
                <div className="glass-panel p-6">
                    <h2 className="text-2xl font-bold mb-4">Knowledge Base</h2>

                    <form onSubmit={handleUpload} className="mb-6 p-4 bg-white/5 rounded-lg border border-dashed border-white/20">
                        <label className="block mb-2 text-sm text-slate-400">Add New Document (PDF, DOCX, TXT)</label>
                        <div className="flex gap-2">
                            <input
                                type="file"
                                onChange={e => setFile(e.target.files?.[0] || null)}
                                className="block w-full text-sm text-slate-500
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-full file:border-0
                    file:text-sm file:font-semibold
                    file:bg-blue-600 file:text-white
                    hover:file:bg-blue-700"
                            />
                            <button
                                disabled={!file}
                                type="submit"
                                className="btn-primary py-1 px-4 text-sm"
                            >
                                Upload
                            </button>
                        </div>
                    </form>

                    <div className="space-y-2 max-h-[400px] overflow-auto">
                        {documents.map(d => (
                            <div key={d.id} className="flex items-center justify-between p-3 bg-white/5 rounded border border-white/5">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded bg-blue-500/20 flex items-center justify-center text-blue-400 text-xs font-bold">
                                        DOC
                                    </div>
                                    <div>
                                        <div className="text-sm font-medium">{d.filename}</div>
                                        <div className="text-xs text-slate-500">{new Date(d.created_at).toLocaleDateString()}</div>
                                    </div>
                                </div>
                            </div>
                        ))}
                        {documents.length === 0 && <div className="text-center text-slate-500 py-8">No documents uploaded yet.</div>}
                    </div>
                </div>

            </div>
        </div>
    );
}
