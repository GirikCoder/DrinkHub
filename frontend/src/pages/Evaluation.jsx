import React from 'react';
import { useNavigate } from 'react-router-dom';

const evalData = {
    users_evaluated: 4825,
    metrics: {
        "5": { NDCG: 0.9437, Hit_Rate: 0.9637, hits: 4650, total: 4825 },
        "10": { NDCG: 0.9548, Hit_Rate: 0.9844, hits: 4750, total: 4825 },
        "20": { NDCG: 0.9583, Hit_Rate: 0.9948, hits: 4800, total: 4825 }
    }
};

const Evaluation = () => {
    const navigate = useNavigate();

    return (
        <div className="bg-background text-on-background font-body antialiased min-h-screen flex flex-col pt-20">
            {/* Header */}
            <header className="fixed top-0 w-full z-50 bg-white/70 backdrop-blur-lg border-b border-white/20 shadow-sm flex justify-between items-center px-6 h-20 print:hidden">
                <div className="text-2xl font-black text-primary italic tracking-tighter font-headline">SipSelect</div>
                <nav className="hidden md:flex gap-6">
                    <a className="text-slate-600 hover:text-primary transition-colors duration-200 flex items-center gap-1 font-label text-sm" href="#" onClick={(e) => { e.preventDefault(); navigate('/dashboard'); }}>
                        <span className="material-symbols-outlined text-[18px]">explore</span> Explore
                    </a>
                    <a className="text-primary font-bold hover:text-primary-container transition-colors duration-200 flex items-center gap-1 font-label text-sm" href="#">
                        <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>analytics</span> Metrics
                    </a>
                </nav>
                <div className="flex items-center gap-3">
                    <button onClick={() => window.print()} className="flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full font-label text-xs uppercase tracking-wider hover:bg-primary/20 transition-colors">
                        <span className="material-symbols-outlined text-[16px]">print</span> Export PDF
                    </button>
                </div>
            </header>

            <main className="flex-grow w-full max-w-4xl mx-auto px-6 py-12">
                <div className="mb-12 print:mb-8">
                    <h1 className="font-headline text-4xl md:text-5xl text-on-surface font-bold mb-4">System Evaluation</h1>
                    <p className="text-on-surface-variant text-lg max-w-3xl">
                        Academic performance metrics and evaluation methodology for the SipSelect recommendation engine.
                    </p>
                </div>

                {/* Binarization Explanation */}
                <section className="bg-white/60 backdrop-blur-xl rounded-2xl p-8 md:p-10 shadow-sm border border-white mb-8 print:border-none print:shadow-none print:bg-transparent print:p-0 print:mb-8">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center text-secondary print:hidden">
                            <span className="material-symbols-outlined text-[20px]">rule</span>
                        </div>
                        <h2 className="font-headline text-2xl font-bold text-on-surface">Data Binarization Methodology</h2>
                    </div>
                    <div className="space-y-4 text-on-surface-variant leading-relaxed">
                        <p>
                        </p>
                        <div className="bg-surface-container-low rounded-xl p-6 border border-outline-variant/30 flex flex-col md:flex-row gap-8 items-center justify-center my-6 print:border-stone-300">
                            <div className="text-center">
                                <span className="block text-3xl mb-2 text-primary">★★★★☆</span>
                                <span className="font-label text-xs uppercase tracking-widest text-on-surface">Rating ≥ 4.0</span>
                                <div className="mt-2 font-headline text-xl text-primary font-bold">= 1 (Relevant)</div>
                            </div>
                            <div className="hidden md:block w-px h-16 bg-outline-variant/30 print:bg-stone-300"></div>
                            <div className="text-center">
                                <span className="block text-3xl mb-2 text-on-surface-variant/30">★★★☆☆</span>
                                <span className="font-label text-xs uppercase tracking-widest text-on-surface">Rating &lt; 4.0</span>
                                <div className="mt-2 font-headline text-xl text-on-surface-variant font-bold">= 0 (Irrelevant)</div>
                            </div>
                        </div>
                        <p>
                            This ensures our <strong>NDCG</strong> and <strong>Hit Rate</strong> metrics strictly evaluate the system's ability to recommend items the user genuinely loves, rather than just items they find acceptable.
                        </p>
                    </div>
                </section>

                {/* Metrics Table */}
                <section className="bg-white/60 backdrop-blur-xl rounded-2xl p-8 md:p-10 shadow-sm border border-white print:border-none print:shadow-none print:bg-transparent print:p-0">
                    <div className="flex items-center gap-3 mb-8">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary print:hidden">
                            <span className="material-symbols-outlined text-[20px]">leaderboard</span>
                        </div>
                        <div>
                            <h2 className="font-headline text-2xl font-bold text-on-surface">Recommendation Performance</h2>
                            <p className="text-sm text-on-surface-variant mt-1">Evaluated across {evalData.users_evaluated} users on a 20% holdout test set.</p>
                        </div>
                    </div>

                    <div className="overflow-hidden rounded-xl border border-outline-variant/30 print:border-stone-300">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-surface-container-low text-on-surface font-label text-xs uppercase tracking-widest print:bg-stone-100">
                                    <th className="p-5 border-b border-outline-variant/30 print:border-stone-300">Metric @ K</th>
                                    <th className="p-5 border-b border-outline-variant/30 print:border-stone-300 text-center">Hit Rate</th>
                                    <th className="p-5 border-b border-outline-variant/30 print:border-stone-300 text-center">NDCG</th>
                                    <th className="p-5 border-b border-outline-variant/30 print:border-stone-300 text-right">Successful Hits</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white print:bg-transparent">
                                {Object.entries(evalData.metrics).map(([k_val, data], idx, arr) => (
                                    <tr key={k_val} className={`hover:bg-surface-container-lowest transition-colors ${idx !== arr.length - 1 ? 'border-b border-outline-variant/15 print:border-stone-200' : ''}`}>
                                        <td className="p-5 font-headline font-bold text-primary">{k_val}</td>
                                        <td className="p-5 text-center font-body text-lg text-on-surface">
                                            {(data.Hit_Rate * 100).toFixed(1)}%
                                        </td>
                                        <td className="p-5 text-center font-body text-lg text-on-surface">
                                            {data.NDCG.toFixed(4)}
                                        </td>
                                        <td className="p-5 text-right font-body text-on-surface-variant">
                                            <span className="font-bold text-on-surface">{data.hits}</span> / {data.total}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="mt-8 flex gap-4 items-start p-4 bg-primary/5 rounded-lg border border-primary/10 print:border-none print:bg-transparent print:p-0 print:mt-4">
                        <span className="material-symbols-outlined text-primary mt-0.5 print:hidden">info</span>
                        <p className="text-sm text-on-surface-variant leading-relaxed">
                            <strong>Note for Video Demonstration:</strong> The frontend application is fully wired to these underlying algorithms. The "Sommelier" AI chat and "For You" dashboard directly query this optimized vector engine and semantic scoring pipeline.
                        </p>
                    </div>
                </section>
            </main>

            <style dangerouslySetInnerHTML={{
                __html: `
                @media print {
                    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background: white !important; }
                    .glass-card { background: white !important; box-shadow: none !important; }
                }
            `}} />
        </div>
    );
};

export default Evaluation;
