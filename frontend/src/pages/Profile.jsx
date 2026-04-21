import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';

// Dynamic image proxy via backend Bing scraper
const getDrinkImage = (name) => {
    return `http://localhost:8000/api/image?q=${encodeURIComponent(name || 'beer')}`;
};

const Profile = () => {
    const navigate = useNavigate();
    const [profileName, setProfileName] = useState('');
    const [profileData, setProfileData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const user = localStorage.getItem('profileName');
        if (!user) { navigate('/'); return; }
        setProfileName(user);

        axios.get(`http://localhost:8000/api/user/profile?user_id=${user}`)
            .then(res => {
                setProfileData(res.data);
                setLoading(false);
            })
            .catch(e => {
                console.error("Could not fetch profile", e);
                setLoading(false);
            });
    }, [navigate]);

    return (
        <main className="min-h-screen w-full relative flex flex-col items-center overflow-x-hidden overflow-y-auto py-12 md:py-20 px-4 sm:px-6 bg-surface text-on-surface font-body antialiased selection:bg-primary-container selection:text-on-primary-container">
            {/* Ambient Background */}
            <div className="absolute inset-0 z-0 bg-surface fixed">
                <img 
                    className="w-full h-full object-cover opacity-30 mix-blend-luminosity scale-105" 
                    alt="Bar background" 
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuDtjRYGt2AWZmI8JTZR0hsGSrFZwXv9vrJCwDw7Jftn4i9e-0Vca_jURqnHAOGe9bAsJMzW8-EzRoxESpFubY-49ZQRCnBFk0Ga9vT35VCcEoeiz_skQR4MZ6ZK3xnuHbSP3IZPhjiQuoA7e1dODeL9w68FMK1IOsO2HGpvtExUQlse2aCj4wzgSt8MQjaTezrYMxYOXAJAuZAAoM3YSCTEQtIS93tEFnpF-rIfwwkqVcmGiHPK_QPNohfFCb_wGKtnKtU8veW8hGo"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/90 to-surface/40"></div>
                <div className="absolute top-1/4 -left-[10%] w-[50vw] h-[50vw] bg-primary-container/10 rounded-full blur-[150px] mix-blend-screen pointer-events-none"></div>
                <div className="absolute bottom-1/4 -right-[10%] w-[40vw] h-[40vw] bg-tertiary-container/10 rounded-full blur-[120px] mix-blend-screen pointer-events-none"></div>
            </div>

            {/* Top Bar for Navigation */}
            <div className="relative z-20 w-full max-w-[64rem] mb-8 flex justify-between items-center">
                <button 
                    onClick={() => navigate('/dashboard')}
                    className="flex items-center gap-2 text-on-surface-variant hover:text-primary transition-colors font-headline"
                >
                    <span className="material-symbols-outlined">arrow_back</span>
                    Back to Dashboard
                </button>
            </div>

            {/* The Content Payload: Glassmorphism Card */}
            <div className="relative z-10 w-full max-w-[64rem] animate-fade-in-up">
                <div className="bg-surface-container-highest/70 backdrop-blur-xl p-8 sm:p-12 rounded-xl shadow-[0_20px_40px_rgba(0,0,0,0.5)] border border-outline-variant/15 flex flex-col gap-10">
                    
                    <header className="flex flex-col items-center text-center max-w-2xl mx-auto gap-3">
                        <div className="w-20 h-20 rounded-full bg-surface-container-lowest/50 border border-outline-variant/30 flex items-center justify-center mb-2 shadow-[inset_0_2px_10px_rgba(255,184,117,0.1)]">
                            <span className="material-symbols-outlined text-4xl text-primary" style={{fontVariationSettings: "'FILL' 1"}}>account_circle</span>
                        </div>
                        <h2 className="font-headline text-4xl md:text-5xl font-normal text-primary tracking-wide">{profileName}</h2>
                        <p className="font-body text-base text-on-surface-variant leading-relaxed uppercase tracking-widest text-sm">
                            BeverageHub Member
                        </p>
                    </header>

                    {loading ? (
                        <div className="flex justify-center py-20">
                            <div className="w-12 h-12 border-4 border-outline-variant border-t-primary rounded-full animate-spin"></div>
                        </div>
                    ) : profileData && !profileData.error ? (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                            
                            {/* Left Column: Stats & Tastes */}
                            <section className="lg:col-span-5 flex flex-col gap-6">
                                
                                {/* Quick Stats */}
                                <div className="bg-surface-container-lowest/40 border border-outline-variant/20 p-6 rounded-lg relative overflow-hidden group">
                                    <h3 className="font-headline text-xl text-on-surface mb-4 flex items-center gap-2">
                                        <span className="material-symbols-outlined text-primary text-xl">bar_chart</span>
                                        Overview
                                    </h3>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-surface-container-low/50 p-4 rounded-md text-center border border-outline-variant/10">
                                            <span className="block text-3xl font-headline text-primary mb-1">{profileData.reviews_count}</span>
                                            <span className="text-xs text-on-surface-variant uppercase tracking-wider">Drinks Rated</span>
                                        </div>
                                        <div className="bg-surface-container-low/50 p-4 rounded-md text-center border border-outline-variant/10">
                                            <span className="block text-3xl font-headline text-primary mb-1">
                                                {profileData.custom_profile ? "Yes" : "No"}
                                            </span>
                                            <span className="text-xs text-on-surface-variant uppercase tracking-wider">Taste Profile</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Taste Profile Summary */}
                                {profileData.custom_profile && (
                                    <div className="bg-surface-container-lowest/40 border border-outline-variant/20 p-6 rounded-lg relative overflow-hidden flex-grow">
                                        <h3 className="font-headline text-xl text-on-surface mb-6 flex items-center gap-2">
                                            <span className="material-symbols-outlined text-primary text-xl">psychology</span>
                                            Palate Blueprint
                                        </h3>
                                        
                                        <div className="space-y-4">
                                            <div className="flex justify-between items-center border-b border-outline-variant/10 pb-2">
                                                <span className="text-sm text-on-surface-variant uppercase tracking-wider">Bitterness (IBU)</span>
                                                <span className="font-headline text-primary text-lg">{profileData.custom_profile.bitterness}/100</span>
                                            </div>
                                            <div className="flex justify-between items-center border-b border-outline-variant/10 pb-2">
                                                <span className="text-sm text-on-surface-variant uppercase tracking-wider">Sweetness (Malt)</span>
                                                <span className="font-headline text-primary text-lg">{profileData.custom_profile.sweetness || 20}/100</span>
                                            </div>
                                            <div className="flex justify-between items-center border-b border-outline-variant/10 pb-2">
                                                <span className="text-sm text-on-surface-variant uppercase tracking-wider">Alcohol (ABV)</span>
                                                <span className="font-headline text-primary text-lg">{profileData.custom_profile.alcohol_content || 50}/100</span>
                                            </div>
                                            <div className="flex justify-between items-center border-b border-outline-variant/10 pb-2">
                                                <span className="text-sm text-on-surface-variant uppercase tracking-wider">Carbonation</span>
                                                <span className="font-headline text-primary text-lg">{profileData.custom_profile.carbonation || 80}/100</span>
                                            </div>
                                        </div>

                                        <div className="mt-6">
                                            <span className="text-sm text-on-surface-variant uppercase tracking-wider mb-3 block">Favorite Notes</span>
                                            <div className="flex flex-wrap gap-2">
                                                {profileData.custom_profile.tags && profileData.custom_profile.tags.map(tag => (
                                                    <span key={tag} className="px-3 py-1 bg-primary/10 border border-primary/30 text-primary rounded-full text-xs font-semibold">
                                                        {tag}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </section>

                            {/* Right Column: Rated Drinks History */}
                            <section className="lg:col-span-7">
                                <div className="bg-surface-container-lowest/30 border border-outline-variant/15 p-6 rounded-lg h-full flex flex-col">
                                    <h3 className="font-headline text-xl text-on-surface mb-6 flex items-center gap-2">
                                        <span className="material-symbols-outlined text-primary text-xl">history</span>
                                        Rating History
                                    </h3>

                                    {profileData.reviews_count === 0 ? (
                                        <div className="flex-grow flex flex-col items-center justify-center text-center opacity-70">
                                            <span className="material-symbols-outlined text-6xl text-outline-variant mb-4">sports_bar</span>
                                            <p className="text-on-surface-variant text-lg">No ratings yet.</p>
                                            <p className="text-sm text-outline">Explore the dashboard to find your next favorite drink.</p>
                                        </div>
                                    ) : (
                                        <div className="flex-grow overflow-y-auto pr-2 space-y-4" style={{maxHeight: '500px'}}>
                                            {profileData.reviews.map((review, idx) => (
                                                <motion.div 
                                                    key={idx}
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={{ delay: idx * 0.05 }}
                                                    className="flex items-center gap-4 bg-surface-container-low/40 p-4 rounded-lg border border-outline-variant/10 hover:border-primary/30 transition-colors"
                                                >
                                                    <div className="w-16 h-16 rounded-md overflow-hidden shrink-0 border border-outline-variant/30 bg-surface">
                                                        <img 
                                                            src={getDrinkImage(review.beerId)} 
                                                            alt={review.beerId}
                                                            className="w-full h-full object-cover"
                                                            onError={(e) => {e.target.src = "https://lh3.googleusercontent.com/aida-public/AB6AXuCmz0DJi-ISgJSEJT3E-_99WpeQUFxagY4Uu64o9f3npzYQuIwz3kNXwh0GVwIgSCQ9j4ta0tCWf0ue-lyv26-9vf5G3DNOWfhJxIEhS8BrkrlKfKM6XVToTNEcGn21aAVY7_dSKga4XixmK1DZYfFUKcfUKeCvzmnwAivdhAcRTRX-Wh5Cdt0RK2wtikqWJ8BvqVXeFJgohMRUPVSJIUMoW8QiTbKP3xiqj_wKbILdOBoshV3t0KZl9svrpeeVpn7Gvwrh7xT_D_0"}}
                                                        />
                                                    </div>
                                                    <div className="flex-grow min-w-0">
                                                        <h4 className="text-on-surface font-headline text-lg truncate" title={review.beerId}>{review.beerId}</h4>
                                                        <div className="flex items-center gap-1 text-sm mt-1">
                                                            <span className="text-on-surface-variant">Rating:</span>
                                                            <span className="text-secondary font-bold flex items-center gap-1">
                                                                {review.rating} <span className="material-symbols-outlined text-[12px]" style={{fontVariationSettings: "'FILL' 1"}}>star</span>
                                                            </span>
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </section>

                        </div>
                    ) : (
                        <div className="text-center py-20 text-on-surface-variant">
                            Could not load profile data.
                        </div>
                    )}
                </div>
            </div>

            <style dangerouslySetInnerHTML={{__html: `
                @import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200');
                .material-symbols-outlined { font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24; }
                @keyframes fadeInUp {
                    from { opacity: 0; transform: translateY(30px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in-up {
                    animation: fadeInUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
                }
            `}} />
        </main>
    );
};

export default Profile;
