import Link from 'next/link';

export default function Home() {
    return (
        <div className="flex flex-col items-center gap-8 text-center max-w-2xl glass-panel p-12">
            <h1 className="text-6xl font-black bg-gradient-to-r from-blue-400 to-purple-500 text-transparent bg-clip-text">
                AI Assistant
            </h1>
            <p className="text-slate-400 text-xl">
                Enterprise-grade RAG Assistant with Premium Intelligence.
            </p>

            <div className="flex gap-4 mt-8">
                <Link href="/auth/login" className="btn-primary flex items-center gap-2">
                    Get Started
                </Link>
                <Link href="/auth/register" className="px-6 py-2 rounded-lg border border-white/10 hover:bg-white/5 transition-colors">
                    Register
                </Link>
            </div>
        </div>
    );
}
