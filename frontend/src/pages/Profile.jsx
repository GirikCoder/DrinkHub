import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';

const getDrinkImage = (name) => {
    return `http://localhost:8000/api/image?q=${encodeURIComponent(name || 'beer')}`;
};

const safeNum = (val) => {
    const parsed = parseFloat(val);
    return isNaN(parsed) ? 0 : parsed;
};

const Profile = () => {
    const navigate = useNavigate();
    const [profileName, setProfileName] = useState('');
    const [profileData, setProfileData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedReview, setSelectedReview] = useState(null);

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

    const getAvgRating = () => {
        if (!profileData || !profileData.reviews || profileData.reviews.length === 0) return 0;
        const sum = profileData.reviews.reduce((acc, r) => acc + safeNum(r.rating), 0);
        return (sum / profileData.reviews.length).toFixed(1);
    };

    return (
        <div className="bg-background text-on-background font-body antialiased min-h-screen flex flex-col pb-24 md:pb-0 pt-20">
            {/* TopAppBar */}
            <header className="fixed top-0 w-full z-50 bg-white/70 backdrop-blur-lg border-b border-white/20 shadow-[0_4px_20px_-5px_rgba(255,92,0,0.1)] flex justify-between items-center px-6 h-20">
                <div className="text-2xl font-black text-primary italic tracking-tighter font-headline">SipSelect</div>
                {/* Desktop Nav */}
                <nav className="hidden md:flex gap-6">
                    <a className="text-slate-600 hover:text-primary transition-colors duration-200 active:scale-95 flex items-center gap-1 font-label text-sm" href="#" onClick={(e) => { e.preventDefault(); navigate('/dashboard'); }}>
                        <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 0" }}>explore</span>
                        Explore
                    </a>
                    <a className="text-slate-600 hover:text-primary transition-colors duration-200 active:scale-95 flex items-center gap-1 font-label text-sm" href="#" onClick={(e) => { e.preventDefault(); navigate('/onboarding'); }}>
                        <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 0" }}>tune</span>
                        Palate
                    </a>
                    <a className="text-primary font-bold hover:text-primary-container transition-colors duration-200 active:scale-95 flex items-center gap-1 font-label text-sm" href="#">
                        <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>person</span>
                        Profile
                    </a>
                </nav>
                <div className="flex items-center gap-3">
                    <button className="text-primary hover:text-primary-container transition-colors duration-200 active:scale-95">
                        <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 0" }}>notifications</span>
                    </button>
                    <button className="text-primary hover:text-primary-container transition-colors duration-200 active:scale-95">
                        <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 0" }}>shopping_bag</span>
                    </button>
                    <img alt="User profile" className="w-10 h-10 rounded-full object-cover border-2 border-white ml-2 hidden md:block shadow-sm" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBoe3_YQFLraL88vX6hK3uSGKB--PnZy76HTII5fqGKIu--Y0BhAEevuLjrmq8znArOAFpMkJW-APqsCZ6jdwYvu2UB38IrQdjsUV0qfC67zYyoyvcPHbSPWpHDvKxz6WBi61j8SYvYuhVAXamNZTLsmhx7aNtKQG5YDHDcVaLIaOeHui5QCojsi9FBtIbur865Sm775-bdmh6G65tKg_pCFuhZLCKnvV5SvWPUy-5nxeImsS6eHwFFk5qMl6yR7a9NY_zIINlwQRqi" />
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-grow w-full max-w-7xl mx-auto px-5 md:px-12 py-10 flex flex-col gap-10">

                {loading ? (
                    <div className="flex justify-center py-20">
                        <div className="w-12 h-12 border-4 border-outline-variant border-t-primary rounded-full animate-spin"></div>
                    </div>
                ) : profileData && !profileData.error ? (
                    <>
                        {/* Profile Header Bento */}
                        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* User Info Card */}
                            <div className="md:col-span-2 bg-white/60 backdrop-blur-xl rounded-lg p-6 shadow-[0_8px_30px_-5px_rgba(255,92,0,0.08)] border border-white flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-64 h-64 bg-primary-fixed rounded-full blur-3xl opacity-30 -mr-20 -mt-20 pointer-events-none"></div>
                                <img alt="Profile picture" className="w-24 h-24 sm:w-32 sm:h-32 rounded-full object-cover border-4 border-white shadow-md z-10 bg-surface-container" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBoe3_YQFLraL88vX6hK3uSGKB--PnZy76HTII5fqGKIu--Y0BhAEevuLjrmq8znArOAFpMkJW-APqsCZ6jdwYvu2UB38IrQdjsUV0qfC67zYyoyvcPHbSPWpHDvKxz6WBi61j8SYvYuhVAXamNZTLsmhx7aNtKQG5YDHDcVaLIaOeHui5QCojsi9FBtIbur865Sm775-bdmh6G65tKg_pCFuhZLCKnvV5SvWPUy-5nxeImsS6eHwFFk5qMl6yR7a9NY_zIINlwQRqi" />
                                <div className="z-10 flex flex-col gap-1 flex-grow w-full">
                                    <h1 className="font-headline text-3xl md:text-4xl text-on-surface font-bold">{profileName}</h1>
                                    <p className="font-body text-base text-on-surface-variant flex items-center justify-center sm:justify-start gap-1">
                                        <span className="material-symbols-outlined text-secondary text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>location_on</span>
                                        SipSelect Lounge
                                    </p>

                                    {/* AI Palate Summary injected into the bio area */}
                                    <p className="font-body text-sm text-on-surface-variant mt-3 max-w-md italic border-l-2 border-primary-container pl-3">
                                        {profileData.llm_user_summary || "Curating a custom taste profile. Start reviewing to build your palate map."}
                                    </p>

                                    <div className="flex gap-3 mt-5 justify-center sm:justify-start">
                                        <button className="bg-primary-container text-on-primary px-6 py-2 rounded-full font-label text-sm font-semibold hover:shadow-[0_4px_15px_-3px_rgba(255,92,0,0.4)] transition-all duration-300 active:scale-95 flex items-center gap-1">
                                            <span className="material-symbols-outlined text-[18px]">edit</span> Edit Profile
                                        </button>
                                        <button className="border border-secondary text-secondary px-6 py-2 rounded-full font-label text-sm font-semibold hover:bg-secondary-container transition-all duration-300 active:scale-95 flex items-center gap-1">
                                            <span className="material-symbols-outlined text-[18px]">share</span> Share
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Stats Mini Cards */}
                            <div className="grid grid-cols-2 grid-rows-2 gap-3 md:col-span-1">
                                <div className="bg-surface-container-lowest rounded-2xl p-4 flex flex-col justify-center items-center shadow-sm border border-surface-variant/50 hover:scale-[1.02] transition-transform">
                                    <span className="font-headline text-3xl font-bold text-primary">{safeNum(profileData.reviews_count)}</span>
                                    <span className="font-label text-xs text-on-surface-variant uppercase tracking-wider mt-1">Ratings</span>
                                </div>
                                <div className="bg-surface-container-lowest rounded-2xl p-4 flex flex-col justify-center items-center shadow-sm border border-surface-variant/50 hover:scale-[1.02] transition-transform">
                                    <span className="font-headline text-3xl font-bold text-secondary">{safeNum(profileData.styles_count)}</span>
                                    <span className="font-label text-xs text-on-surface-variant uppercase tracking-wider mt-1">Styles</span>
                                </div>
                                <div className="bg-surface-container-lowest rounded-2xl p-4 flex flex-col justify-center items-center shadow-sm border border-surface-variant/50 hover:scale-[1.02] transition-transform">
                                    <span className="font-headline text-3xl font-bold text-secondary">0</span>
                                    <span className="font-label text-xs text-on-surface-variant uppercase tracking-wider mt-1">Following</span>
                                </div>
                                <div className="bg-surface-container-lowest rounded-2xl p-4 flex flex-col justify-center items-center shadow-sm border border-surface-variant/50 hover:scale-[1.02] transition-transform">
                                    <span className="font-headline text-3xl font-bold text-tertiary">{getAvgRating()}</span>
                                    <span className="font-label text-xs text-on-surface-variant uppercase tracking-wider mt-1">Avg Rating</span>
                                </div>
                            </div>
                        </section>

                        {/* Rating History List */}
                        <section className="flex flex-col gap-6">
                            <div className="flex justify-between items-end">
                                <h2 className="font-headline text-2xl font-bold text-on-surface">Recent Ratings</h2>
                                <a className="font-label text-sm font-semibold text-primary hover:underline cursor-pointer">View All</a>
                            </div>

                            <div className="bg-white/60 backdrop-blur-xl rounded-lg p-6 shadow-[0_8px_30px_-5px_rgba(255,92,0,0.08)] border border-white flex flex-col gap-2">
                                {profileData.reviews_count === 0 ? (
                                    <div className="flex flex-col items-center justify-center text-center py-10 opacity-70">
                                        <span className="material-symbols-outlined text-5xl text-outline-variant mb-3">sports_bar</span>
                                        <p className="text-on-surface-variant text-base">No ratings yet.</p>
                                        <p className="text-sm text-outline-variant mt-1">Explore the dashboard to find your next favorite drink.</p>
                                    </div>
                                ) : (
                                    profileData.reviews.slice(0, 10).map((review, idx) => (
                                        <React.Fragment key={idx}>
                                            <div 
                                                onClick={() => setSelectedReview(review)}
                                                className="flex items-center gap-4 p-3 rounded-lg hover:bg-surface-container-low transition-colors group cursor-pointer border border-transparent hover:border-surface-variant/30"
                                            >
                                                <img
                                                    alt={review.name}
                                                    className="w-16 h-16 rounded-lg object-cover shadow-sm group-hover:scale-105 transition-transform duration-300 bg-surface"
                                                    src={getDrinkImage(review.name)}
                                                    onError={(e) => { e.target.src = "https://lh3.googleusercontent.com/aida-public/AB6AXuCmz0DJi-ISgJSEJT3E-_99WpeQUFxagY4Uu64o9f3npzYQuIwz3kNXwh0GVwIgSCQ9j4ta0tCWf0ue-lyv26-9vf5G3DNOWfhJxIEhS8BrkrlKfKM6XVToTNEcGn21aAVY7_dSKga4XixmK1DZYfFUKcfUKeCvzmnwAivdhAcRTRX-Wh5Cdt0RK2wtikqWJ8BvqVXeFJgohMRUPVSJIUMoW8QiTbKP3xiqj_wKbILdOBoshV3t0KZl9svrpeeVpn7Gvwrh7xT_D_0" }}
                                                />
                                                <div className="flex-grow min-w-0">
                                                    <h3 className="font-headline text-lg text-on-surface font-semibold truncate" title={review.name}>{review.name}</h3>
                                                    <p className="font-body text-sm text-on-surface-variant truncate">{review.style || 'Beverage'}</p>
                                                </div>
                                                <div className="flex flex-col items-end gap-1 shrink-0">
                                                    <div className="flex items-center text-primary-container">
                                                        {[1, 2, 3, 4, 5].map(s => (
                                                            <span key={s} className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: `'FILL' ${s <= safeNum(review.rating) ? 1 : 0}` }}>
                                                                star
                                                            </span>
                                                        ))}
                                                    </div>
                                                    <span className="font-label text-xs text-on-surface-variant">
                                                        {safeNum(review.rating)}/5
                                                    </span>
                                                </div>
                                            </div>
                                            {
                                                idx < profileData.reviews.length - 1 && idx < 9 && (
                                                    <div className="w-full h-[1px] bg-surface-variant/50 my-1"></div>
                                                )
                                            }
                                        </React.Fragment>
                                    ))
                                )}
                            </div>
                        </section>
                    </>
                ) : (
                    <div className="text-center py-20 text-on-surface-variant">
                        Could not load profile data.
                    </div>
                )}
            </main>

            {/* Selected Review Details Modal */}
            <AnimatePresence>
                {selectedReview && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 md:p-10"
                    >
                        <motion.div 
                            initial={{ y: 50, scale: 0.95 }}
                            animate={{ y: 0, scale: 1 }}
                            exit={{ y: 20, scale: 0.95 }}
                            className="bg-surface rounded-2xl overflow-hidden flex flex-col md:flex-row max-w-4xl w-full max-h-[90vh] md:max-h-[80vh] shadow-2xl relative"
                        >
                            {/* Left Image Section */}
                            <div className="md:w-2/5 h-64 md:h-auto relative bg-black shrink-0">
                                <img 
                                    src={getDrinkImage(selectedReview.name)} 
                                    alt={selectedReview.name} 
                                    className="w-full h-full object-cover opacity-80" 
                                    onError={(e) => { e.target.src = "https://lh3.googleusercontent.com/aida-public/AB6AXuCmz0DJi-ISgJSEJT3E-_99WpeQUFxagY4Uu64o9f3npzYQuIwz3kNXwh0GVwIgSCQ9j4ta0tCWf0ue-lyv26-9vf5G3DNOWfhJxIEhS8BrkrlKfKM6XVToTNEcGn21aAVY7_dSKga4XixmK1DZYfFUKcfUKeCvzmnwAivdhAcRTRX-Wh5Cdt0RK2wtikqWJ8BvqVXeFJgohMRUPVSJIUMoW8QiTbKP3xiqj_wKbILdOBoshV3t0KZl9svrpeeVpn7Gvwrh7xT_D_0" }}
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-surface md:from-surface/90 via-transparent to-transparent flex flex-col justify-end p-8">
                                    <span className="font-label text-xs uppercase tracking-widest text-primary-container mb-2">Drink Details</span>
                                    <h2 className="font-headline text-3xl text-on-surface mb-2 leading-tight">{selectedReview.name}</h2>
                                    <p className="font-body text-on-surface-variant text-sm">From the collection</p>
                                </div>
                            </div>

                            {/* Right Details Section */}
                            <div className="md:w-3/5 p-8 md:p-12 flex flex-col overflow-y-auto bg-surface relative">
                                <button onClick={() => setSelectedReview(null)} className="absolute top-6 right-6 w-10 h-10 flex items-center justify-center rounded-full bg-surface-variant/50 text-on-surface-variant hover:text-on-surface hover:bg-surface-variant transition-colors">
                                    <span className="material-symbols-outlined text-[20px]">close</span>
                                </button>

                                <div className="flex items-center gap-2 mb-2 text-primary">
                                    <span className="material-symbols-outlined text-[18px]" style={{fontVariationSettings: "'FILL' 1"}}>stars</span>
                                    <span className="font-label text-xs uppercase tracking-widest font-semibold">Personal Diary</span>
                                </div>
                                <h3 className="font-headline text-3xl text-primary-container mb-8">Your Tasting Notes</h3>

                                {/* Metric Cards */}
                                <div className="flex flex-wrap gap-4 mb-8">
                                    {[
                                        { label: 'Overall', val: selectedReview.rating },
                                        { label: 'Aroma', val: selectedReview.aroma },
                                        { label: 'Taste', val: selectedReview.taste },
                                        { label: 'Appearance', val: selectedReview.appearance },
                                        { label: 'Palate', val: selectedReview.palate }
                                    ].map(m => (
                                        <div key={m.label} className="bg-surface-variant/40 rounded-xl p-4 flex flex-col items-center justify-center min-w-[100px] flex-1 border border-outline-variant/20 shadow-sm">
                                            <span className="font-headline text-2xl text-primary-container mb-1">{safeNum(m.val)}</span>
                                            <span className="font-label text-[10px] uppercase tracking-widest text-on-surface-variant">{m.label}</span>
                                        </div>
                                    ))}
                                </div>

                                {/* Review Text */}
                                <div className="mb-3 text-center">
                                    <span className="font-label text-xs uppercase tracking-widest text-on-surface-variant italic relative before:content-[''] before:w-12 before:h-[1px] before:bg-outline-variant/50 before:absolute before:right-full before:top-1/2 before:-translate-y-1/2 before:mr-3 after:content-[''] after:w-12 after:h-[1px] after:bg-outline-variant/50 after:absolute after:left-full after:top-1/2 after:-translate-y-1/2 after:ml-3">
                                        What you wrote
                                    </span>
                                </div>
                                <div className="bg-surface-variant/30 border-l-4 border-primary-container p-6 rounded-r-xl mt-2">
                                    <p className="font-body text-on-surface-variant italic leading-relaxed text-sm">
                                        "{selectedReview.text || 'No tasting notes provided for this beverage.'}"
                                    </p>
                                </div>

                                <div className="mt-auto pt-8 flex justify-end">
                                    <button onClick={() => setSelectedReview(null)} className="bg-primary text-on-primary font-label text-sm px-6 py-3 rounded-full hover:bg-primary-container transition-colors shadow-md">
                                        Close Details
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* BottomNavBar */}
            <nav className="md:hidden fixed bottom-0 left-0 w-full flex justify-around items-end px-4 pb-6 pt-2 bg-white/80 backdrop-blur-2xl rounded-t-[2.5rem] z-50 shadow-[0_-8px_30px_rgba(255,92,0,0.08)] border border-white/50">
                <a className="flex flex-col items-center justify-center text-slate-500 p-2 hover:bg-surface-container-low rounded-full transition-all" href="#" onClick={(e) => { e.preventDefault(); navigate('/dashboard'); }}>
                    <span className="material-symbols-outlined mb-1 text-[24px]" style={{ fontVariationSettings: "'FILL' 0" }}>explore</span>
                    <span className="font-label text-[10px]">Explore</span>
                </a>
                <a className="flex flex-col items-center justify-center text-slate-500 p-2 hover:bg-surface-container-low rounded-full transition-all" href="#" onClick={(e) => { e.preventDefault(); navigate('/onboarding'); }}>
                    <span className="material-symbols-outlined mb-1 text-[24px]" style={{ fontVariationSettings: "'FILL' 0" }}>tune</span>
                    <span className="font-label text-[10px]">Palate</span>
                </a>
                <a className="flex flex-col items-center justify-center bg-primary text-on-primary rounded-full p-3 mb-2 scale-110 shadow-lg shadow-primary/40 transition-all" href="#">
                    <span className="material-symbols-outlined mb-1 text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>person</span>
                    <span className="font-label text-[10px] uppercase tracking-wider font-semibold">Profile</span>
                </a>
            </nav>

            <style dangerouslySetInnerHTML={{
                __html: `
                @import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200');
                .material-symbols-outlined { font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24; }
            `}} />
        </div >
    );
};

export default Profile;
