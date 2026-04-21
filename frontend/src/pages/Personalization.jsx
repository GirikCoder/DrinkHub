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
    const [bitterness, setBitterness] = useState(70);
    const [sweetness, setSweetness] = useState(20);
    const [alcoholContent, setAlcoholContent] = useState(50);
    const [carbonation, setCarbonation] = useState(80);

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

    const getBitternessText = (val) => {
        if (val < 25) return "Mild";
        if (val < 50) return "Balanced";
        if (val < 75) return "Medium-High";
        return "Astringent";
    };

    const getSweetnessText = (val) => {
        if (val < 25) return "Bone Dry";
        if (val < 50) return "Dry";
        if (val < 75) return "Balanced";
        return "Syrupy";
    };

    const getAlcoholText = (val) => {
        if (val < 25) return "Sessionable";
        if (val < 50) return "Moderate";
        if (val < 75) return "High";
        return "Imperial";
    };

    const getCarbonationText = (val) => {
        if (val < 25) return "Still";
        if (val < 50) return "Moderate";
        if (val < 75) return "Crisp";
        return "Effervescent";
    };

    return (
        <main className="min-h-screen w-full relative flex items-center justify-center overflow-x-hidden overflow-y-auto py-12 md:py-20 px-4 sm:px-6 bg-surface text-on-surface font-body antialiased selection:bg-primary-container selection:text-on-primary-container">
            {/* Ambient Background: Simulating Amber Liquid and Dark Mahogany Speakeasy */}
            <div className="absolute inset-0 z-0 bg-surface fixed">
                <img 
                    className="w-full h-full object-cover opacity-30 mix-blend-luminosity scale-105" 
                    alt="close up macro shot of amber liquid in a crystal glass resting on a dark mahogany bar, soft bokeh background with warm dim lighting, speakeasy atmosphere" 
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuDtjRYGt2AWZmI8JTZR0hsGSrFZwXv9vrJCwDw7Jftn4i9e-0Vca_jURqnHAOGe9bAsJMzW8-EzRoxESpFubY-49ZQRCnBFk0Ga9vT35VCcEoeiz_skQR4MZ6ZK3xnuHbSP3IZPhjiQuoA7e1dODeL9w68FMK1IOsO2HGpvtExUQlse2aCj4wzgSt8MQjaTezrYMxYOXAJAuZAAoM3YSCTEQtIS93tEFnpF-rIfwwkqVcmGiHPK_QPNohfFCb_wGKtnKtU8veW8hGo"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/90 to-surface/40"></div>
                <div className="absolute top-1/4 -left-[10%] w-[50vw] h-[50vw] bg-primary-container/10 rounded-full blur-[150px] mix-blend-screen pointer-events-none"></div>
                <div className="absolute bottom-1/4 -right-[10%] w-[40vw] h-[40vw] bg-tertiary-container/10 rounded-full blur-[120px] mix-blend-screen pointer-events-none"></div>
            </div>

            {/* The Content Payload: Glassmorphism Card */}
            <div className="relative z-10 w-full max-w-[64rem] animate-fade-in-up opacity-0" style={{ animation: "fadeInUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards" }}>
                <div className="bg-surface-container-highest/70 backdrop-blur-xl p-8 sm:p-12 rounded-xl shadow-[0_20px_40px_rgba(0,0,0,0.5)] border border-outline-variant/15 flex flex-col gap-10">
                    <header className="flex flex-col items-center text-center max-w-2xl mx-auto gap-3">
                        <div className="w-16 h-16 rounded-full bg-surface-container-lowest/50 border border-outline-variant/30 flex items-center justify-center mb-2 shadow-[inset_0_2px_10px_rgba(255,184,117,0.1)] hover:rotate-180 transition-all duration-700">
                            <span className="material-symbols-outlined text-3xl text-primary" style={{fontVariationSettings: "'FILL' 1"}}>tune</span>
                        </div>
                        <h2 className="font-headline text-4xl md:text-5xl font-normal text-primary tracking-wide">Curate Your Palate</h2>
                        <p className="font-body text-base text-on-surface-variant leading-relaxed">
                            Adjust the scales below to define your ideal flavor profile. Our sommelier algorithm will craft recommendations tailored to your exact specifications.
                        </p>
                    </header>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                        {/* Structural Scales */}
                        <section className="lg:col-span-7 flex flex-col gap-6">
                            {/* Bitterness */}
                            <div className="bg-surface-container-lowest/40 border border-outline-variant/20 p-6 rounded-lg relative overflow-hidden group hover:bg-surface-container-low/60 hover:border-outline-variant/40 transition-all duration-300">
                                <div className="flex justify-between items-end mb-4">
                                    <div>
                                        <h3 className="font-headline text-xl text-on-surface">Bitterness</h3>
                                        <p className="text-sm text-on-surface-variant mt-1">IBU Tolerance</p>
                                    </div>
                                    <span className="font-body text-primary font-bold">{getBitternessText(bitterness)}</span>
                                </div>
                                <div className="relative pt-2 pb-4">
                                    <input 
                                        type="range" min="0" max="100" 
                                        value={bitterness} 
                                        onChange={(e) => setBitterness(parseInt(e.target.value))}
                                        className="w-full custom-range"
                                        style={{ background: `linear-gradient(to right, #ffb875 ${bitterness}%, #312826 ${bitterness}%)` }}
                                    />
                                    <div className="flex justify-between text-xs text-outline-variant mt-2 px-1">
                                        <span>Mild</span>
                                        <span>Astringent</span>
                                    </div>
                                </div>
                            </div>

                            {/* Sweetness */}
                            <div className="bg-surface-container-lowest/40 border border-outline-variant/20 p-6 rounded-lg relative overflow-hidden group hover:bg-surface-container-low/60 hover:border-outline-variant/40 transition-all duration-300">
                                <div className="flex justify-between items-end mb-4">
                                    <div>
                                        <h3 className="font-headline text-xl text-on-surface">Sweetness</h3>
                                        <p className="text-sm text-on-surface-variant mt-1">Malt Profile</p>
                                    </div>
                                    <span className="font-body text-primary font-bold">{getSweetnessText(sweetness)}</span>
                                </div>
                                <div className="relative pt-2 pb-4">
                                    <input 
                                        type="range" min="0" max="100" 
                                        value={sweetness} 
                                        onChange={(e) => setSweetness(parseInt(e.target.value))}
                                        className="w-full custom-range"
                                        style={{ background: `linear-gradient(to right, #ffb875 ${sweetness}%, #312826 ${sweetness}%)` }}
                                    />
                                    <div className="flex justify-between text-xs text-outline-variant mt-2 px-1">
                                        <span>Bone Dry</span>
                                        <span>Syrupy</span>
                                    </div>
                                </div>
                            </div>

                            {/* Alcohol Content */}
                            <div className="bg-surface-container-lowest/40 border border-outline-variant/20 p-6 rounded-lg relative overflow-hidden group hover:bg-surface-container-low/60 hover:border-outline-variant/40 transition-all duration-300">
                                <div className="flex justify-between items-end mb-4">
                                    <div>
                                        <h3 className="font-headline text-xl text-on-surface">Alcohol Content</h3>
                                        <p className="text-sm text-on-surface-variant mt-1">ABV Preference</p>
                                    </div>
                                    <span className="font-body text-primary font-bold">{getAlcoholText(alcoholContent)}</span>
                                </div>
                                <div className="relative pt-2 pb-4">
                                    <input 
                                        type="range" min="0" max="100" 
                                        value={alcoholContent} 
                                        onChange={(e) => setAlcoholContent(parseInt(e.target.value))}
                                        className="w-full custom-range"
                                        style={{ background: `linear-gradient(to right, #ffb875 ${alcoholContent}%, #312826 ${alcoholContent}%)` }}
                                    />
                                    <div className="flex justify-between text-xs text-outline-variant mt-2 px-1">
                                        <span>Sessionable</span>
                                        <span>Imperial</span>
                                    </div>
                                </div>
                            </div>

                            {/* Carbonation */}
                            <div className="bg-surface-container-lowest/40 border border-outline-variant/20 p-6 rounded-lg relative overflow-hidden group hover:bg-surface-container-low/60 hover:border-outline-variant/40 transition-all duration-300">
                                <div className="flex justify-between items-end mb-4">
                                    <div>
                                        <h3 className="font-headline text-xl text-on-surface">Carbonation</h3>
                                        <p className="text-sm text-on-surface-variant mt-1">Mouthfeel</p>
                                    </div>
                                    <span className="font-body text-primary font-bold">{getCarbonationText(carbonation)}</span>
                                </div>
                                <div className="relative pt-2 pb-4">
                                    <input 
                                        type="range" min="0" max="100" 
                                        value={carbonation} 
                                        onChange={(e) => setCarbonation(parseInt(e.target.value))}
                                        className="w-full custom-range"
                                        style={{ background: `linear-gradient(to right, #ffb875 ${carbonation}%, #312826 ${carbonation}%)` }}
                                    />
                                    <div className="flex justify-between text-xs text-outline-variant mt-2 px-1">
                                        <span>Still</span>
                                        <span>Effervescent</span>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Flavor Notes Tag Cloud */}
                        <section className="lg:col-span-5">
                            <div className="bg-surface-container-lowest/30 border border-outline-variant/15 p-8 rounded-lg h-full relative overflow-hidden flex flex-col">
                                {/* Glassmorphism decorative element */}
                                <div className="absolute -top-20 -right-20 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none"></div>
                                
                                <div className="mb-6 relative z-10">
                                    <h3 className="font-headline text-2xl text-primary mb-2">Tasting Notes</h3>
                                    <p className="text-sm text-on-surface-variant">Select the nuances you desire. (Max 5)</p>
                                </div>
                                
                                <div className="flex flex-wrap gap-3 mb-8 relative z-10">
                                    {ALL_TAGS.map(tag => {
                                        const isActive = selectedTags.includes(tag);
                                        return (
                                            <button 
                                                key={tag}
                                                onClick={() => toggleTag(tag)}
                                                className={`px-5 py-2 rounded-full border text-sm transition-all duration-300 font-body
                                                    ${isActive 
                                                        ? 'border-primary bg-primary/20 text-primary font-semibold tracking-wide hover:-translate-y-1 shadow-[0_4px_12px_rgba(255,184,117,0.3)]' 
                                                        : 'border-outline-variant bg-surface-container-lowest/50 text-on-surface-variant hover:border-outline hover:text-on-surface hover:bg-surface-container-low hover:-translate-y-1 hover:shadow-[0_4px_12px_rgba(0,0,0,0.3)]'}
                                                `}
                                            >
                                                {tag}
                                            </button>
                                        );
                                    })}
                                </div>
                                
                                <div className="mt-auto flex justify-end relative z-10">
                                    <button 
                                        type="button" 
                                        onClick={handleGenerate}
                                        disabled={selectedTags.length === 0}
                                        className={`w-full sm:w-auto py-4 px-8 rounded-full font-headline font-bold text-lg tracking-wide flex items-center justify-center gap-2 group transition-all duration-300 transform
                                            ${selectedTags.length > 0 
                                                ? 'bg-gradient-to-r from-primary to-primary-container text-on-primary hover:brightness-110 hover:shadow-[0_0_20px_rgba(216,133,45,0.3)] hover:-translate-y-0.5 active:translate-y-0 active:brightness-95' 
                                                : 'bg-surface-container border border-outline-variant text-outline cursor-not-allowed opacity-60'}
                                        `}
                                    >
                                        <span>Discover Matches</span>
                                        <span className={`material-symbols-outlined transition-all duration-300 ${selectedTags.length > 0 ? "text-on-primary opacity-70 group-hover:opacity-100 group-hover:translate-x-1" : "text-outline"}`} style={{fontVariationSettings: "'FILL' 0"}}>arrow_right_alt</span>
                                    </button>
                                </div>
                            </div>
                        </section>
                    </div>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{__html: `
                @import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200');
                .material-symbols-outlined { font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24; }
                
                @keyframes fadeInUp {
                    from { opacity: 0; transform: translateY(30px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                input[type=range].custom-range {
                    -webkit-appearance: none;
                    width: 100%;
                    background: transparent;
                    height: 4px;
                    border-radius: 2px;
                    outline: none;
                }
                input[type=range].custom-range::-webkit-slider-thumb {
                    -webkit-appearance: none;
                    height: 24px;
                    width: 24px;
                    border-radius: 50%;
                    background: #ffb875;
                    cursor: pointer;
                    margin-top: -10px;
                    box-shadow: 0 0 10px rgba(255, 184, 117, 0.5);
                    border: 2px solid #3c3330;
                    transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease;
                }
                input[type=range].custom-range::-webkit-slider-thumb:hover {
                    transform: scale(1.2);
                    box-shadow: 0 0 20px rgba(255, 184, 117, 0.8);
                }
                input[type=range].custom-range::-webkit-slider-runnable-track {
                    width: 100%;
                    height: 4px;
                    cursor: pointer;
                    background: transparent;
                    border-radius: 2px;
                }
            `}} />
        </main>
    );
};

export default Personalization;
