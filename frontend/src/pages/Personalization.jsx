import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const ALL_TAGS = [
    'Citrus', 'Pine', 'Chocolate', 'Coffee', 
    'Floral', 'Caramel', 'Resin', 'Tropical Fruit', 
    'Earthy', 'Biscuit'
];

const Personalization = () => {
    const navigate = useNavigate();
    const [selectedTags, setSelectedTags] = useState([]);
    const [bitterness, setBitterness] = useState(70);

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
        // Compute standard 1-5 scale for Agent mapping instead of raw IBU 0-100
        let mappedBitterness = Math.max(1, Math.ceil(bitterness / 20));
        localStorage.setItem('customTags', JSON.stringify(selectedTags));
        localStorage.setItem('customBitterness', mappedBitterness.toString());
        navigate('/loading');
    };

    // Determine visual text for Bitterness based on scale
    const getBitternessText = (val) => {
        if (val < 25) return "Mild";
        if (val < 50) return "Balanced";
        if (val < 75) return "Medium-High";
        return "Astringent (High)";
    };

    return (
        <main className="min-h-screen w-full relative flex items-center justify-center overflow-x-hidden overflow-y-auto py-12 md:py-20 px-4 sm:px-6 bg-surface text-on-surface font-body antialiased selection:bg-primary-container selection:text-on-primary-container">
            {/* Ambient Background */}
            <div className="absolute inset-0 z-0 bg-surface fixed">
                <motion.img 
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1.05, opacity: 0.3 }}
                    transition={{ duration: 2, ease: "easeOut" }}
                    className="w-full h-full object-cover mix-blend-luminosity" 
                    alt="Dark mahogany bar with amber liquid" 
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuDtjRYGt2AWZmI8JTZR0hsGSrFZwXv9vrJCwDw7Jftn4i9e-0Vca_jURqnHAOGe9bAsJMzW8-EzRoxESpFubY-49ZQRCnBFk0Ga9vT35VCcEoeiz_skQR4MZ6ZK3xnuHbSP3IZPhjiQuoA7e1dODeL9w68FMK1IOsO2HGpvtExUQlse2aCj4wzgSt8MQjaTezrYMxYOXAJAuZAAoM3YSCTEQtIS93tEFnpF-rIfwwkqVcmGiHPK_QPNohfFCb_wGKtnKtU8veW8hGo"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/90 to-surface/40"></div>
                <motion.div 
                    animate={{ opacity: [0.5, 0.8, 0.5], scale: [1, 1.05, 1] }} 
                    transition={{ repeat: Infinity, duration: 8, ease: "easeInOut" }}
                    className="absolute top-1/4 -left-[10%] w-[50vw] h-[50vw] bg-primary-container/10 rounded-full blur-[150px] mix-blend-screen pointer-events-none"
                ></motion.div>
                <motion.div 
                    animate={{ opacity: [0.4, 0.7, 0.4], scale: [1, 1.02, 1] }} 
                    transition={{ repeat: Infinity, duration: 10, ease: "easeInOut", delay: 1 }}
                    className="absolute bottom-1/4 -right-[10%] w-[40vw] h-[40vw] bg-tertiary-container/10 rounded-full blur-[120px] mix-blend-screen pointer-events-none"
                ></motion.div>
            </div>

            {/* Content Payload */}
            <div className="relative z-10 w-full max-w-[64rem]">
                <motion.div 
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
                    className="bg-surface-container-highest/70 backdrop-blur-xl p-8 sm:p-12 rounded-xl shadow-[0_20px_40px_rgba(0,0,0,0.5)] border border-outline-variant/15 flex flex-col gap-10"
                >
                    <header className="flex flex-col items-center text-center max-w-2xl mx-auto gap-3">
                        <motion.div 
                            whileHover={{ rotate: 180 }}
                            transition={{ duration: 0.6 }}
                            className="w-16 h-16 rounded-full bg-surface-container-lowest/50 border border-outline-variant/30 flex items-center justify-center mb-2 shadow-[inset_0_2px_10px_rgba(255,184,117,0.1)]"
                        >
                            <span className="material-symbols-outlined text-3xl text-primary" style={{fontVariationSettings: "'FILL' 1"}}>tune</span>
                        </motion.div>
                        <h2 className="font-headline text-4xl md:text-5xl font-normal text-primary tracking-wide">Choose Your Preferences</h2>
                        <p className="font-body text-base text-on-surface-variant leading-relaxed">
                            Select your favorite flavors to help us find the perfect beer for you.
                        </p>
                    </header>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                        {/* Structural Scales - Stripped strictly to Backend Database Fields */}
                        <section className="lg:col-span-6 flex flex-col gap-6 justify-center">
                            {/* Bitterness */}
                            <motion.div 
                                whileHover={{ scale: 1.02 }}
                                transition={{ ease: "easeOut", duration: 0.2 }}
                                className="bg-surface-container-lowest/40 border border-outline-variant/20 p-6 rounded-lg relative overflow-hidden group hover:bg-surface-container-low/60 hover:border-outline-variant/40 transition-all duration-300"
                            >
                                <div className="flex justify-between items-end mb-4">
                                    <div>
                                        <h3 className="font-headline text-xl text-on-surface">Bitterness</h3>
                                        <p className="text-sm text-on-surface-variant mt-1">IBU Tolerance</p>
                                    </div>
                                    <span className="font-body text-primary font-bold">{getBitternessText(bitterness)}</span>
                                </div>
                                <div className="relative pt-2 pb-4">
                                    <input 
                                        type="range" 
                                        min="0" max="100" 
                                        value={bitterness}
                                        onChange={(e) => setBitterness(parseInt(e.target.value))}
                                        className="w-full accent-primary bg-surface-container-highest cursor-pointer h-1 rounded-full appearance-none outline-none focus:outline-none"
                                        style={{
                                            background: `linear-gradient(to right, #ffb875 ${bitterness}%, #312826 ${bitterness}%)`
                                        }}
                                    />
                                    <div className="flex justify-between text-xs text-outline-variant mt-2 px-1">
                                        <span>Mild</span>
                                        <span>Astringent</span>
                                    </div>
                                </div>
                            </motion.div>
                            
                            <div className="mt-8">
                                <p className="text-sm text-on-surface-variant italic border-l-2 border-primary pl-4">
                                    Your taste profile is saved automatically.
                                </p>
                            </div>
                        </section>

                        {/* Flavor Notes Tag Cloud */}
                        <section className="lg:col-span-6">
                            <div className="bg-surface-container-lowest/30 border border-outline-variant/15 p-8 rounded-lg h-full relative overflow-hidden flex flex-col">
                                <div className="absolute -top-20 -right-20 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none"></div>
                                <div className="mb-6">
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
                                        <span>Find Beers</span>
                                        <span className={`material-symbols-outlined transition-all duration-300 ${selectedTags.length > 0 ? "text-on-primary opacity-70 group-hover:opacity-100 group-hover:translate-x-1" : "text-outline"}`} style={{fontVariationSettings: "'FILL' 0"}}>arrow_right_alt</span>
                                    </button>
                                </div>
                            </div>
                        </section>
                    </div>
                </motion.div>
            </div>
            
            {/* Inject Range Slider Thumb styling & Google Material Icons */}
            <style dangerouslySetInnerHTML={{__html: `
                @import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200');
                .material-symbols-outlined {
                  font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24
                }
                
                input[type=range]::-webkit-slider-thumb {
                    -webkit-appearance: none;
                    background: #ffb875;
                    border: 2px solid #3c3330;
                    box-shadow: 0 0 10px rgba(255, 184, 117, 0.5);
                    cursor: pointer;
                    height: 24px;
                    width: 24px;
                    border-radius: 50%;
                    transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease;
                }
                input[type=range]::-webkit-slider-thumb:hover {
                    transform: scale(1.2);
                    box-shadow: 0 0 20px rgba(255, 184, 117, 0.8);
                }
            `}} />
        </main>
    );
};

export default Personalization;
