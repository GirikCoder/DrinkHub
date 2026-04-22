import React from 'react';
import { useNavigate } from 'react-router-dom';

const Landing = () => {
    const navigate = useNavigate();

    return (
        <div className="bg-background text-on-background font-body antialiased overflow-x-hidden selection:bg-primary-container selection:text-on-primary-container">
            {/* TopAppBar */}
            <header className="fixed top-0 w-full z-50 bg-white/70 backdrop-blur-lg border-b border-white/20 shadow-sm flex justify-between items-center px-6 h-16 w-full">
                <div className="flex-1 flex items-center">
                    {/* Search hidden as per JSON */}
                </div>
                <div className="flex-1 flex justify-center">
                    <span className="text-2xl font-black italic text-primary font-headline tracking-tight">SipSelect</span>
                </div>
                <div className="flex-1 flex justify-end items-center gap-4">
                    <button className="text-on-surface-variant hover:text-primary transition-colors duration-200" onClick={() => navigate('/login')}>
                        <span className="font-label text-sm uppercase tracking-widest hidden sm:block">Sign In</span>
                        <span className="material-symbols-outlined sm:hidden" style={{fontVariationSettings: "'FILL' 0"}}>login</span>
                    </button>
                    {/* Replaced generic profile/cart with a more purposeful Sign In / Signup for Landing */}
                    <button className="text-on-surface-variant hover:text-primary transition-colors duration-200">
                        <span className="material-symbols-outlined" style={{fontVariationSettings: "'FILL' 0"}}>shopping_bag</span>
                    </button>
                </div>
            </header>

            <main className="pt-24 pb-32 md:pb-24 px-5 md:px-12 max-w-7xl mx-auto space-y-16">
                {/* Hero Section */}
                <section className="relative rounded-xl overflow-hidden min-h-[600px] flex items-center justify-center p-6 md:p-16 shadow-[0_20px_60px_rgba(255,92,0,0.15)]">
                    <img alt="Hero background" className="absolute inset-0 w-full h-full object-cover z-0" src="/hero_beer_bottle.png"/>
                    <div className="absolute inset-0 bg-gradient-to-br from-background/50 to-primary/10 z-0"></div>
                    <div className="relative z-10 glass-card rounded-lg p-10 max-w-2xl text-center space-y-6">
                        <span className="inline-block px-4 py-1 rounded-full bg-tertiary-container/20 text-tertiary font-label text-xs uppercase tracking-widest border border-tertiary/20">Experience Liquid Art</span>
                        <h1 className="font-headline text-5xl md:text-6xl text-on-surface font-black text-glow">
                            Curate Your <span className="text-primary-container">Perfect Pour.</span>
                        </h1>
                        <p className="font-body text-lg text-on-surface-variant max-w-lg mx-auto">
                            Discover, craft, and savor premium beverages tailored to your exact palate. The ultimate mixology experience delivered to your door.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-3">
                            <button onClick={() => navigate('/signup')} className="bg-primary-container text-on-primary px-8 py-4 rounded-full font-label text-sm font-semibold hover:shadow-[0_0_20px_rgba(255,92,0,0.4)] transition-all hover:scale-105 active:scale-95">
                                Get Started
                            </button>
                            <button onClick={() => navigate('/login')} className="bg-white/50 border border-secondary text-secondary px-8 py-4 rounded-full font-label text-sm font-semibold hover:bg-secondary-container/30 transition-all active:scale-95">
                                Explore Menu
                            </button>
                        </div>
                    </div>
                </section>

                {/* How It Works (Bento Grid) */}
                <section className="space-y-10">
                    <div className="text-center space-y-1">
                        <h2 className="font-headline text-3xl font-bold text-on-surface">The SipSelect Journey</h2>
                        <p className="font-body text-base text-on-surface-variant">Three steps to beverage perfection.</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Step 1 */}
                        <div className="glass-card rounded-lg p-6 flex flex-col items-center text-center space-y-3 hover:scale-[1.02] transition-transform duration-300">
                            <div className="w-16 h-16 rounded-full bg-primary-fixed flex items-center justify-center shadow-inner">
                                <span className="material-symbols-outlined text-primary text-3xl" style={{fontVariationSettings: "'FILL' 1"}}>tune</span>
                            </div>
                            <h3 className="font-headline text-xl text-on-surface font-bold">Profile Your Palate</h3>
                            <p className="font-body text-base text-on-surface-variant">Take our sensory quiz to define your unique flavor profile and preferences.</p>
                        </div>
                        {/* Step 2 */}
                        <div className="glass-card rounded-lg p-6 flex flex-col items-center text-center space-y-3 hover:scale-[1.02] transition-transform duration-300">
                            <div className="w-16 h-16 rounded-full bg-secondary-fixed flex items-center justify-center shadow-inner">
                                <span className="material-symbols-outlined text-secondary text-3xl" style={{fontVariationSettings: "'FILL' 1"}}>local_bar</span>
                            </div>
                            <h3 className="font-headline text-xl text-on-surface font-bold">Discover Matches</h3>
                            <p className="font-body text-base text-on-surface-variant">Browse AI-curated recommendations from top mixologists globally.</p>
                        </div>
                        {/* Step 3 */}
                        <div className="glass-card rounded-lg p-6 flex flex-col items-center text-center space-y-3 hover:scale-[1.02] transition-transform duration-300">
                            <div className="w-16 h-16 rounded-full bg-tertiary-fixed flex items-center justify-center shadow-inner">
                                <span className="material-symbols-outlined text-tertiary text-3xl" style={{fontVariationSettings: "'FILL' 1"}}>local_shipping</span>
                            </div>
                            <h3 className="font-headline text-xl text-on-surface font-bold">Savor at Home</h3>
                            <p className="font-body text-base text-on-surface-variant">Receive pre-measured, premium ingredients ready for your glass.</p>
                        </div>
                    </div>
                </section>

                {/* Popular Drinks (Asymmetric Cards) */}
                <section className="space-y-10">
                    <div className="flex justify-between items-end">
                        <div className="space-y-1">
                            <h2 className="font-headline text-3xl font-bold text-on-surface">Trending Pours</h2>
                            <p className="font-body text-base text-on-surface-variant">What our community is sipping right now.</p>
                        </div>
                        <button onClick={() => navigate('/login')} className="hidden md:flex items-center gap-2 text-primary font-label text-sm font-semibold hover:text-primary-container transition-colors">
                            View All <span className="material-symbols-outlined text-sm">arrow_forward</span>
                        </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                        {/* Large Featured Drink */}
                        <div className="md:col-span-8 glass-card rounded-xl overflow-hidden group relative h-[400px]">
                            <img alt="Featured Drink" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDmXPU9ACZrX1xPKi7qQES4tlZfC6lTdMxtkzKAk6VRHAxvYv8uQPwpNgH-URq5c_ScJXB424xe4sZxY6atvhXSLGyLzHP75So23H7gbv3Tl59CpF4r0VRLyfqemftMjXbj84gLxLic2rm05O8HR0fVy2GgnQWOCtWGNWG5vpH6oX6KKKfM9jToQxbghlYGbuX9vnUC6mB2mzf8KPi7F0yKOr1q6G7BRq2YVcYR5ZMl2_CUASvHG2f0lufbeRrfkmurhqjRymQAlguW"/>
                            <div className="absolute inset-0 bg-gradient-to-t from-on-background/80 via-transparent to-transparent"></div>
                            <div className="absolute bottom-0 left-0 p-10 w-full">
                                <div className="flex gap-2 mb-3">
                                    <span className="bg-surface/90 backdrop-blur-sm text-primary-container px-3 py-1 rounded-full font-label text-xs">Citrus</span>
                                    <span className="bg-surface/90 backdrop-blur-sm text-secondary px-3 py-1 rounded-full font-label text-xs">Effervescent</span>
                                </div>
                                <h3 className="font-headline text-4xl text-white mb-2 font-bold">Venetian Sunset</h3>
                                <p className="font-body text-base text-surface-variant max-w-md">A bitter-sweet symphony of crafted amaro and premium prosecco.</p>
                            </div>
                            <button className="absolute top-6 right-6 w-12 h-12 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white hover:bg-primary-container hover:scale-110 transition-all border border-white/30">
                                <span className="material-symbols-outlined" style={{fontVariationSettings: "'FILL' 0"}}>favorite</span>
                            </button>
                        </div>
                        
                        {/* Smaller Drink Cards */}
                        <div className="md:col-span-4 flex flex-col gap-4 h-[400px]">
                            <div className="flex-1 glass-card rounded-lg overflow-hidden group relative">
                                <img alt="Drink 2" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDfxhHKkJcRaVanxjFJ7WSYxWl-fwXGEaLrC8aPN__U65UWIaHu4Ifj0AHuQW7djvyGeQRcg4JQS7wWhFbdMmxFyL7GSm5m0rBruzKgQO1dYbeNbCsqiaUMksp7MHpomQtYk0DD45OELLaSgxVdQ2pFmUntPw3d1I_9P1UiTfU-9n8R12PyWt7kwZalvzgeBAjhcEiEUBTBdjwhDeWV0gJwcGNOp5Z5jAhpjW213NcbHYnljSy9O6OyGjZtNaUWHfpg3PPnqm3ExcbB"/>
                                <div className="absolute inset-0 bg-gradient-to-t from-on-background/70 to-transparent"></div>
                                <div className="absolute bottom-0 left-0 p-6">
                                    <h3 className="font-headline text-xl text-white font-bold">Midnight Oak</h3>
                                    <p className="font-body text-sm text-surface-variant">Smoky & Complex</p>
                                </div>
                            </div>
                            <div className="flex-1 glass-card rounded-lg overflow-hidden group relative">
                                <img alt="Drink 3" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDDmMijMBfxyRvu8HxTHZLKiMrXFxNI4W_aUYRmQ7WXWRSGLCPdsE5zjmMXNM0jiyToD-zjOiEqqZN5J9t-6dPJioY1r0ePd8Le_JW8-h6Ol6tFJe4gAHnIl1CFwJgChCQz-XgObJRT3myZ4y_5E5ZgInmz1snE2efLbl1gGc60cd67xInXrPtk3JwYOk5j8BAVcvhdqyCgy7U5dtDcXWf8nuZ5BxTmtbZPXdRF5F8ByXiidCanKIYqFOjqDfM5xZCrYxWOUvdFqRRS"/>
                                <div className="absolute inset-0 bg-gradient-to-t from-on-background/70 to-transparent"></div>
                                <div className="absolute bottom-0 left-0 p-6">
                                    <h3 className="font-headline text-xl text-white font-bold">Botanical Breeze</h3>
                                    <p className="font-body text-sm text-surface-variant">Herbal & Refreshing</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    <button onClick={() => navigate('/login')} className="md:hidden w-full mt-4 flex justify-center items-center gap-2 text-primary font-label text-sm font-semibold py-3 border border-primary-fixed rounded-full">
                        View All Pours
                    </button>
                </section>
            </main>

            {/* BottomNavBar (Mobile Only) */}
            <nav className="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-md rounded-full border border-white/30 bg-white/80 backdrop-blur-2xl shadow-[0_20px_50px_rgba(255,92,0,0.15)] flex justify-around items-center px-4 z-50 h-[72px]">
                {/* Active Tab: Discover */}
                <a className="flex flex-col items-center justify-center bg-primary text-on-primary rounded-full p-3 scale-110 -translate-y-2 shadow-lg shadow-primary/40 w-16 h-16" href="#">
                    <span className="material-symbols-outlined text-[24px]" style={{fontVariationSettings: "'FILL' 1"}}>local_bar</span>
                    <span className="font-headline text-[10px] font-semibold uppercase tracking-wider mt-1">Discover</span>
                </a>
                {/* Inactive Tabs */}
                <a className="flex flex-col items-center justify-center text-on-surface-variant p-3 hover:text-primary transition-all" href="#">
                    <span className="material-symbols-outlined text-[24px]" style={{fontVariationSettings: "'FILL' 0"}}>tune</span>
                    <span className="font-headline text-[10px] font-semibold uppercase tracking-wider mt-1 hidden sm:block">My Palate</span>
                </a>
                <a className="flex flex-col items-center justify-center text-on-surface-variant p-3 hover:text-primary transition-all" href="#">
                    <span className="material-symbols-outlined text-[24px]" style={{fontVariationSettings: "'FILL' 0"}}>receipt_long</span>
                    <span className="font-headline text-[10px] font-semibold uppercase tracking-wider mt-1 hidden sm:block">Orders</span>
                </a>
                <a className="flex flex-col items-center justify-center text-on-surface-variant p-3 hover:text-primary transition-all" onClick={(e) => { e.preventDefault(); navigate('/login'); }} href="#">
                    <span className="material-symbols-outlined text-[24px]" style={{fontVariationSettings: "'FILL' 0"}}>person</span>
                    <span className="font-headline text-[10px] font-semibold uppercase tracking-wider mt-1 hidden sm:block">Profile</span>
                </a>
            </nav>

            {/* Footer */}
            <footer className="w-full py-12 px-8 bg-surface-container-low border-t border-outline-variant/30 grid grid-cols-1 md:grid-cols-2 gap-8 items-center pb-32 md:pb-12">
                <div className="flex flex-col space-y-4 text-center md:text-left">
                    <span className="font-black text-primary text-2xl font-headline italic">SipSelect</span>
                    <p className="text-on-surface-variant font-body text-sm">© 2026 SipSelect Beverage Group.</p>
                </div>
                <div className="flex flex-wrap gap-6 justify-center md:justify-end">
                    <a className="text-on-surface-variant hover:text-primary transition-colors font-body text-sm" href="#">Explore</a>
                    <a className="text-on-surface-variant hover:text-primary transition-colors font-body text-sm" href="#">Partnerships</a>
                    <a className="text-on-surface-variant hover:text-primary transition-colors font-body text-sm" href="#">Privacy</a>
                    <a className="text-on-surface-variant hover:text-primary transition-colors font-body text-sm" href="#">Terms</a>
                </div>
            </footer>
            
            {/* Inject specific scoped styles */}
            <style dangerouslySetInnerHTML={{__html: `
                @import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200');
                .material-symbols-outlined { font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24; }
                .glass { background-color: rgba(255, 255, 255, 0.7); backdrop-filter: blur(16px); border: 1px solid rgba(255, 255, 255, 0.4); box-shadow: 0 8px 32px 0 rgba(0, 105, 114, 0.1); }
                .glass-card { background-color: rgba(255, 255, 255, 0.8); backdrop-filter: blur(24px); border: 1px solid rgba(255, 255, 255, 0.5); box-shadow: 0 12px 40px rgba(0, 105, 114, 0.08); }
                .text-glow { text-shadow: 0 0 20px rgba(255, 92, 0, 0.3); }
            `}} />
        </div>
    );
};

export default Landing;
