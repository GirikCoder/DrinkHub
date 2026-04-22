import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

const Landing = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-surface text-on-surface font-body overflow-x-hidden selection:bg-primary/20 selection:text-primary">
            {/* Header */}
            <header className="fixed top-0 w-full z-50 px-6 md:px-12 py-6 flex justify-between items-center bg-surface/80 backdrop-blur-md border-b border-outline-variant/30">
                <div className="text-2xl font-bold font-headline text-primary tracking-widest uppercase">BeverageHub</div>
                <div className="flex gap-6 items-center">
                    <button onClick={() => navigate('/login')} className="font-label text-sm uppercase tracking-widest text-on-surface-variant hover:text-primary transition-colors hidden sm:block">Sign In</button>
                    <button onClick={() => navigate('/signup')} className="font-label text-sm uppercase tracking-widest bg-primary text-on-primary px-6 py-2.5 rounded-full hover:bg-primary-container transition-all hover:shadow-lg">Get Started</button>
                </div>
            </header>

            {/* Hero Section */}
            <section className="relative pt-40 pb-20 px-6 min-h-[90vh] flex flex-col items-center justify-center text-center">
                <div className="absolute inset-0 shadow-[inset_0_0_200px_rgba(139,26,16,0.03)] pointer-events-none"></div>
                <motion.div 
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className="max-w-4xl mx-auto z-10"
                >
                    <h1 className="font-headline text-6xl md:text-8xl text-primary leading-tight mb-6">Elevate Your<br/>Tasting Experience.</h1>
                    <p className="text-xl md:text-2xl text-on-surface-variant max-w-2xl mx-auto mb-12 font-light leading-relaxed">
                        Discover curated beverages, track your favorites, and consult with your personal AI Sommelier to find the perfect pour for any occasion.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <button onClick={() => navigate('/signup')} className="bg-primary text-on-primary px-10 py-4 rounded-full font-label tracking-widest uppercase hover:bg-primary-container transition-all hover:-translate-y-1 hover:shadow-xl text-sm">
                            Curate Your Profile
                        </button>
                        <button onClick={() => navigate('/login')} className="border border-outline-variant text-on-surface px-10 py-4 rounded-full font-label tracking-widest uppercase hover:bg-surface-container transition-all text-sm">
                            Access Collection
                        </button>
                    </div>
                </motion.div>
                
                {/* Decorative image/element */}
                <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 1.5, delay: 0.3 }}
                    className="mt-20 w-full max-w-5xl mx-auto relative h-[400px] md:h-[600px] rounded-t-full md:rounded-[4rem] overflow-hidden shadow-2xl border border-outline-variant/30"
                >
                    <img src="https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&q=80" alt="Cocktails" className="w-full h-full object-cover object-center" />
                    <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent opacity-80"></div>
                </motion.div>
            </section>

            {/* Features Section */}
            <section className="py-32 px-6 bg-surface-container-low border-y border-outline-variant/20">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-20">
                        <h2 className="font-headline text-4xl md:text-5xl text-primary mb-4">A Refined Approach</h2>
                        <div className="w-24 h-1 bg-primary/30 mx-auto"></div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-8 lg:gap-16">
                        {/* Feature 1 */}
                        <div className="text-center p-8 bg-surface rounded-3xl shadow-sm border border-outline-variant/30 hover:shadow-xl transition-all duration-500 hover:-translate-y-2">
                            <div className="w-20 h-20 mx-auto bg-surface-container rounded-full flex items-center justify-center mb-6">
                                <span className="material-symbols-outlined text-4xl text-primary" style={{fontVariationSettings: "'FILL' 1"}}>auto_awesome</span>
                            </div>
                            <h3 className="font-headline text-2xl mb-4 text-on-surface">AI Sommelier</h3>
                            <p className="text-on-surface-variant leading-relaxed">
                                Experience personalized recommendations. Chat with our intelligent assistant to discover drinks perfectly tailored to your unique palate and current mood.
                            </p>
                        </div>
                        {/* Feature 2 */}
                        <div className="text-center p-8 bg-surface rounded-3xl shadow-sm border border-outline-variant/30 hover:shadow-xl transition-all duration-500 hover:-translate-y-2">
                            <div className="w-20 h-20 mx-auto bg-surface-container rounded-full flex items-center justify-center mb-6">
                                <span className="material-symbols-outlined text-4xl text-primary" style={{fontVariationSettings: "'FILL' 1"}}>local_bar</span>
                            </div>
                            <h3 className="font-headline text-2xl mb-4 text-on-surface">Global Curation</h3>
                            <p className="text-on-surface-variant leading-relaxed">
                                Browse an expansive, carefully curated selection of the world's finest beers, spirits, and wines. Search seamlessly and find exactly what you desire.
                            </p>
                        </div>
                        {/* Feature 3 */}
                        <div className="text-center p-8 bg-surface rounded-3xl shadow-sm border border-outline-variant/30 hover:shadow-xl transition-all duration-500 hover:-translate-y-2">
                            <div className="w-20 h-20 mx-auto bg-surface-container rounded-full flex items-center justify-center mb-6">
                                <span className="material-symbols-outlined text-4xl text-primary" style={{fontVariationSettings: "'FILL' 1"}}>star</span>
                            </div>
                            <h3 className="font-headline text-2xl mb-4 text-on-surface">Taste Portfolio</h3>
                            <p className="text-on-surface-variant leading-relaxed">
                                Rate, review, and track every drink you taste. Build a beautiful digital portfolio of your beverage journey that evolves with your preferences.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Call to Action */}
            <section className="py-32 px-6 text-center">
                <h2 className="font-headline text-4xl md:text-5xl text-primary mb-8">Ready to expand your palate?</h2>
                <button onClick={() => navigate('/signup')} className="bg-primary text-on-primary px-12 py-5 rounded-full font-label tracking-widest uppercase hover:bg-primary-container transition-all hover:-translate-y-1 hover:shadow-xl">
                    Join BeverageHub Today
                </button>
            </section>

            {/* Footer */}
            <footer className="py-12 text-center bg-surface-container-low border-t border-outline-variant/30">
                <p className="font-headline text-2xl text-primary tracking-widest uppercase mb-4">BeverageHub</p>
                <p className="text-sm text-on-surface-variant font-label uppercase tracking-widest">© 2026 BeverageHub. All Rights Reserved.</p>
            </footer>
        </div>
    );
};

export default Landing;
