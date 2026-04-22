import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const ALL_TAGS = [
    'Citrus', 'Pine', 'Chocolate', 'Coffee', 
    'Floral', 'Caramel', 'Resin', 'Tropical Fruit', 
    'Earthy', 'Biscuit'
];

const Personalization = () => {
    const navigate = useNavigate();
    const [selectedTags, setSelectedTags] = useState([]);
    const [bitterness, setBitterness] = useState(65);
    const [sweetness, setSweetness] = useState(30);
    const [alcoholContent, setAlcoholContent] = useState(50);
    const [carbonation, setCarbonation] = useState(85);

    const toggleTag = (tag) => {
        if (selectedTags.includes(tag)) {
            setSelectedTags(selectedTags.filter(t => t !== tag));
        } else {
            if (selectedTags.length < 5) {
                setSelectedTags([...selectedTags, tag]);
            }
        }
    };

    const handleGenerate = () => {
        // Save to local storage
        localStorage.setItem('customTags', JSON.stringify(selectedTags));
        localStorage.setItem('customBitterness', bitterness.toString());
        localStorage.setItem('customSweetness', sweetness.toString());
        localStorage.setItem('customAlcohol', alcoholContent.toString());
        localStorage.setItem('customCarbonation', carbonation.toString());
        
        navigate('/loading');
    };

    const getAlcoholText = (val) => {
        if (val < 25) return "Session";
        if (val < 50) return "Medium";
        if (val < 75) return "High";
        return "Imperial";
    };

    const getCarbonationText = (val) => {
        if (val < 25) return "Still";
        if (val < 50) return "Low";
        if (val < 75) return "Moderate";
        return "High";
    };

    return (
        <div className="bg-surface text-on-surface font-body min-h-screen pb-32 md:pb-0 relative overflow-x-hidden antialiased">
            {/* TopAppBar */}
            <header className="bg-white/70 backdrop-blur-lg fixed top-0 w-full z-50 border-b border-white/20 shadow-sm flex justify-between items-center px-6 h-16 hidden md:flex">
                <div className="flex-1"></div>
                <div className="font-headline font-black italic text-primary text-2xl flex-1 text-center">
                    SipSelect
                </div>
                <div className="flex-1 flex justify-end gap-4">
                    <button className="text-on-surface-variant hover:text-primary transition-colors duration-200">
                        <span className="material-symbols-outlined">notifications</span>
                    </button>
                    <button className="text-on-surface-variant hover:text-primary transition-colors duration-200">
                        <span className="material-symbols-outlined">shopping_bag</span>
                    </button>
                    <div className="w-8 h-8 rounded-full bg-surface-container-high overflow-hidden ml-2">
                        <img alt="User profile" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBoe3_YQFLraL88vX6hK3uSGKB--PnZy76HTII5fqGKIu--Y0BhAEevuLjrmq8znArOAFpMkJW-APqsCZ6jdwYvu2UB38IrQdjsUV0qfC67zYyoyvcPHbSPWpHDvKxz6WBi61j8SYvYuhVAXamNZTLsmhx7aNtKQG5YDHDcVaLIaOeHui5QCojsi9FBtIbur865Sm775-bdmh6G65tKg_pCFuhZLCKnvV5SvWPUy-5nxeImsS6eHwFFk5qMl6yR7a9NY_zIINlwQRqi"/>
                    </div>
                </div>
            </header>

            <main className="pt-12 md:pt-32 px-5 md:px-12 max-w-7xl mx-auto space-y-16">
                {/* Hero Section */}
                <section className="text-center md:text-left max-w-3xl">
                    <h1 className="font-headline text-4xl font-bold text-on-surface mb-4">Curate Your Palate</h1>
                    <p className="font-body text-lg text-on-surface-variant">Adjust the sliders and select your favorite notes to discover beverages tailored precisely to your taste profile. Our algorithm finds the perfect pour based on your preferences.</p>
                </section>

                {/* Dynamic Sliders Section (Bento Grid) */}
                <section className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                    {/* Bitterness */}
                    <div className="bg-surface-container-lowest rounded-lg p-6 shadow-sm border border-outline-variant/30 flex flex-col justify-center relative overflow-hidden group hover:scale-[1.02] transition-all duration-300">
                        <div className="flex justify-between items-end mb-6">
                            <div className="flex items-center gap-3">
                                <span className="material-symbols-outlined text-secondary text-2xl p-2 bg-secondary-fixed rounded-full" style={{fontVariationSettings: "'FILL' 1"}}>local_cafe</span>
                                <div>
                                    <h3 className="font-headline text-xl text-on-surface font-semibold">Bitterness</h3>
                                    <span className="font-label text-xs text-on-surface-variant uppercase tracking-wider">IBU Profile</span>
                                </div>
                            </div>
                            <span className="font-headline text-2xl text-primary-container font-bold">{bitterness}%</span>
                        </div>
                        <div className="relative h-4 bg-surface-container-high rounded-full w-full">
                            <div className="absolute top-0 left-0 h-full bg-gradient-to-r from-primary to-primary-container rounded-full pointer-events-none" style={{ width: `${bitterness}%` }}></div>
                            <div className="absolute top-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-[0_4px_10px_rgba(255,92,0,0.3)] border-2 border-primary-container z-10 pointer-events-none" style={{ left: `calc(${bitterness}% - 16px)` }}></div>
                            <input 
                                type="range" min="0" max="100" 
                                value={bitterness} 
                                onChange={(e) => setBitterness(parseInt(e.target.value))}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                            />
                        </div>
                        <div className="flex justify-between mt-3 font-label text-xs text-on-surface-variant">
                            <span>Mild</span>
                            <span>Intense</span>
                        </div>
                    </div>

                    {/* Sweetness */}
                    <div className="bg-surface-container-lowest rounded-lg p-6 shadow-sm border border-outline-variant/30 flex flex-col justify-center relative overflow-hidden group hover:scale-[1.02] transition-all duration-300">
                        <div className="flex justify-between items-end mb-6">
                            <div className="flex items-center gap-3">
                                <span className="material-symbols-outlined text-tertiary text-2xl p-2 bg-tertiary-fixed rounded-full" style={{fontVariationSettings: "'FILL' 1"}}>icecream</span>
                                <div>
                                    <h3 className="font-headline text-xl text-on-surface font-semibold">Sweetness</h3>
                                    <span className="font-label text-xs text-on-surface-variant uppercase tracking-wider">Residual Sugar</span>
                                </div>
                            </div>
                            <span className="font-headline text-2xl text-tertiary font-bold">{sweetness}%</span>
                        </div>
                        <div className="relative h-4 bg-surface-container-high rounded-full w-full">
                            <div className="absolute top-0 left-0 h-full bg-gradient-to-r from-tertiary to-tertiary-container rounded-full pointer-events-none" style={{ width: `${sweetness}%` }}></div>
                            <div className="absolute top-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-[0_4px_10px_rgba(188,0,79,0.3)] border-2 border-tertiary-container z-10 pointer-events-none" style={{ left: `calc(${sweetness}% - 16px)` }}></div>
                            <input 
                                type="range" min="0" max="100" 
                                value={sweetness} 
                                onChange={(e) => setSweetness(parseInt(e.target.value))}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                            />
                        </div>
                        <div className="flex justify-between mt-3 font-label text-xs text-on-surface-variant">
                            <span>Bone Dry</span>
                            <span>Dessert</span>
                        </div>
                    </div>

                    {/* Alcohol Content */}
                    <div className="bg-surface-container-lowest rounded-lg p-6 shadow-sm border border-outline-variant/30 flex flex-col justify-center relative overflow-hidden group hover:scale-[1.02] transition-all duration-300">
                        <div className="flex justify-between items-end mb-6">
                            <div className="flex items-center gap-3">
                                <span className="material-symbols-outlined text-primary text-2xl p-2 bg-primary-fixed rounded-full" style={{fontVariationSettings: "'FILL' 1"}}>water_drop</span>
                                <div>
                                    <h3 className="font-headline text-xl text-on-surface font-semibold">Strength</h3>
                                    <span className="font-label text-xs text-on-surface-variant uppercase tracking-wider">ABV Level</span>
                                </div>
                            </div>
                            <span className="font-headline text-2xl text-primary font-bold">{getAlcoholText(alcoholContent)}</span>
                        </div>
                        <div className="relative h-4 bg-surface-container-high rounded-full w-full">
                            <div className="absolute top-0 left-0 h-full bg-gradient-to-r from-primary to-primary-container rounded-full pointer-events-none" style={{ width: `${alcoholContent}%` }}></div>
                            <div className="absolute top-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-[0_4px_10px_rgba(255,92,0,0.3)] border-2 border-primary-container z-10 pointer-events-none" style={{ left: `calc(${alcoholContent}% - 16px)` }}></div>
                            <input 
                                type="range" min="0" max="100" 
                                value={alcoholContent} 
                                onChange={(e) => setAlcoholContent(parseInt(e.target.value))}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                            />
                        </div>
                        <div className="flex justify-between mt-3 font-label text-xs text-on-surface-variant">
                            <span>Session</span>
                            <span>High Gravity</span>
                        </div>
                    </div>

                    {/* Carbonation */}
                    <div className="bg-surface-container-lowest rounded-lg p-6 shadow-sm border border-outline-variant/30 flex flex-col justify-center relative overflow-hidden group hover:scale-[1.02] transition-all duration-300">
                        <div className="flex justify-between items-end mb-6">
                            <div className="flex items-center gap-3">
                                <span className="material-symbols-outlined text-secondary text-2xl p-2 bg-secondary-fixed rounded-full" style={{fontVariationSettings: "'FILL' 1"}}>bubble_chart</span>
                                <div>
                                    <h3 className="font-headline text-xl text-on-surface font-semibold">Effervescence</h3>
                                    <span className="font-label text-xs text-on-surface-variant uppercase tracking-wider">Carbonation</span>
                                </div>
                            </div>
                            <span className="font-headline text-2xl text-secondary font-bold">{getCarbonationText(carbonation)}</span>
                        </div>
                        <div className="relative h-4 bg-surface-container-high rounded-full w-full">
                            <div className="absolute top-0 left-0 h-full bg-gradient-to-r from-secondary to-secondary-container rounded-full pointer-events-none" style={{ width: `${carbonation}%` }}></div>
                            <div className="absolute top-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-[0_4px_10px_rgba(0,105,114,0.3)] border-2 border-secondary z-10 pointer-events-none" style={{ left: `calc(${carbonation}% - 16px)` }}></div>
                            <input 
                                type="range" min="0" max="100" 
                                value={carbonation} 
                                onChange={(e) => setCarbonation(parseInt(e.target.value))}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                            />
                        </div>
                        <div className="flex justify-between mt-3 font-label text-xs text-on-surface-variant">
                            <span>Still</span>
                            <span>Sparkling</span>
                        </div>
                    </div>
                </section>

                {/* Tasting Notes (Chips) */}
                <section className="bg-white/40 backdrop-blur-xl rounded-lg p-6 md:p-10 border border-white/50 shadow-sm">
                    <div className="mb-6">
                        <h2 className="font-headline text-2xl text-on-surface mb-2 font-bold">Tasting Notes</h2>
                        <p className="font-body text-base text-on-surface-variant">Select the dominant flavors you prefer in your beverage.</p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        {ALL_TAGS.map(tag => {
                            const isActive = selectedTags.includes(tag);
                            return (
                                <button 
                                    key={tag}
                                    onClick={() => toggleTag(tag)}
                                    className={`px-6 py-3 rounded-full font-label text-sm transition-all border ${
                                        isActive 
                                        ? 'bg-tertiary-container text-on-tertiary-container border-tertiary-container shadow-sm hover:opacity-90' 
                                        : 'bg-surface-container text-on-surface-variant border-transparent hover:bg-surface-container-highest'
                                    }`}
                                >
                                    {tag}
                                </button>
                            );
                        })}
                    </div>
                </section>

                {/* Action Area */}
                <section className="flex justify-center pt-8 pb-16">
                    <button 
                        onClick={handleGenerate}
                        disabled={selectedTags.length === 0}
                        className={`font-label text-sm font-semibold px-12 py-4 rounded-full transition-all flex items-center gap-2 group
                            ${selectedTags.length > 0
                                ? 'bg-primary-container text-on-primary shadow-[0_8px_20px_rgba(255,92,0,0.3)] hover:shadow-[0_12px_24px_rgba(255,92,0,0.4)] hover:scale-[1.02]'
                                : 'bg-surface-container text-on-surface-variant opacity-60 cursor-not-allowed'
                            }
                        `}
                    >
                        Find My Matches
                        <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">arrow_forward</span>
                    </button>
                </section>
            </main>

            {/* BottomNavBar (Mobile Only) */}
            <nav className="md:hidden bg-white/80 backdrop-blur-2xl fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-md rounded-full border border-white/30 shadow-[0_20px_50px_rgba(255,92,0,0.15)] z-50 flex justify-around items-center px-4 h-20">
                <a className="flex flex-col items-center justify-center text-on-surface-variant p-3 hover:text-primary transition-all" href="#">
                    <span className="material-symbols-outlined">local_bar</span>
                    <span className="font-headline text-[10px] font-semibold uppercase tracking-wider mt-1">Discover</span>
                </a>
                <a className="flex flex-col items-center justify-center bg-primary text-on-primary rounded-full p-3 scale-110 -translate-y-2 shadow-lg shadow-primary/40" href="#">
                    <span className="material-symbols-outlined">tune</span>
                    <span className="font-headline text-[10px] font-semibold uppercase tracking-wider mt-1">Palate</span>
                </a>
                <a className="flex flex-col items-center justify-center text-on-surface-variant p-3 hover:text-primary transition-all" href="#">
                    <span className="material-symbols-outlined">person</span>
                    <span className="font-headline text-[10px] font-semibold uppercase tracking-wider mt-1">Profile</span>
                </a>
            </nav>

            {/* Footer */}
            <footer className="bg-surface-container-lowest w-full py-12 px-8 border-t border-surface-container mt-12 pb-32 md:pb-12">
                <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                    <div className="flex flex-col gap-4 text-center md:text-left">
                        <span className="font-black text-primary text-2xl italic">SipSelect</span>
                        <p className="font-body text-sm text-on-surface-variant">© 2024 SipSelect Beverage Group.</p>
                    </div>
                    <div className="flex flex-wrap gap-6 justify-center md:justify-end">
                        <a className="font-body text-sm text-on-surface-variant hover:text-primary transition-colors" href="#">Explore</a>
                        <a className="font-body text-sm text-on-surface-variant hover:text-primary transition-colors" href="#">Partnerships</a>
                        <a className="font-body text-sm text-on-surface-variant hover:text-primary transition-colors" href="#">Privacy</a>
                        <a className="font-body text-sm text-on-surface-variant hover:text-primary transition-colors" href="#">Terms</a>
                    </div>
                </div>
            </footer>
            
            <style dangerouslySetInnerHTML={{__html: `
                @import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200');
                .material-symbols-outlined { font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24; }
            `}} />
        </div>
    );
};

export default Personalization;
