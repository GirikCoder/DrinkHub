import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';

const Login = () => {
    const navigate = useNavigate();
    const [profileName, setProfileName] = useState('');
    const [registeredUsers, setRegisteredUsers] = useState([]);

    useEffect(() => {
        axios.get('http://localhost:8000/api/users')
            .then(res => setRegisteredUsers(res.data.users))
            .catch(e => console.error("Could not fetch users", e));
    }, []);

    const handleLogin = (e) => {
        e.preventDefault();
        if (profileName.trim()) {
            localStorage.setItem('profileName', profileName.trim());
            // Direct to Dashboard for existing access
            navigate('/dashboard');
        }
    };

    const handleSignup = (e) => {
        e.preventDefault();
        if (profileName.trim()) {
            localStorage.setItem('profileName', profileName.trim());
            // Direct to Personalization for new access
            navigate('/onboarding');
        } else {
            alert('Please enter a Profile Name to register.');
        }
    };

    return (
        <main className="min-h-screen w-full relative flex items-center justify-center overflow-hidden bg-surface text-on-surface font-body antialiased selection:bg-primary-container selection:text-on-primary-container">
            {/* Ambient Background: Simulating Amber Liquid and Dark Mahogany Speakeasy */}
            <div className="absolute inset-0 z-0 bg-surface">
                {/* Source Image */}
                <motion.img 
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1.05, opacity: 0.3 }}
                    transition={{ duration: 2, ease: "easeOut" }}
                    className="w-full h-full object-cover mix-blend-luminosity" 
                    alt="close up macro shot of amber liquid in a crystal glass resting on a dark mahogany bar, soft bokeh background with warm dim lighting, speakeasy atmosphere" 
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuDtjRYGt2AWZmI8JTZR0hsGSrFZwXv9vrJCwDw7Jftn4i9e-0Vca_jURqnHAOGe9bAsJMzW8-EzRoxESpFubY-49ZQRCnBFk0Ga9vT35VCcEoeiz_skQR4MZ6ZK3xnuHbSP3IZPhjiQuoA7e1dODeL9w68FMK1IOsO2HGpvtExUQlse2aCj4wzgSt8MQjaTezrYMxYOXAJAuZAAoM3YSCTEQtIS93tEFnpF-rIfwwkqVcmGiHPK_QPNohfFCb_wGKtnKtU8veW8hGo"
                />
                
                {/* Tonal Overlays to enforce dark mode and amber glow */}
                <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/90 to-surface/40"></div>
                
                {/* Faux Lighting / Reflections */}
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

            {/* Quick Panel for Testing: Registered Users */}
            {registeredUsers.length > 0 && (
                <div className="absolute top-4 right-4 z-50 bg-surface-container-highest/80 backdrop-blur-md border border-outline-variant/30 p-4 rounded-xl shadow-2xl max-w-xs">
                    <h3 className="text-secondary font-headline text-sm uppercase tracking-widest mb-2 border-b border-outline-variant/30 pb-2">Registered Users</h3>
                    <div className="flex flex-wrap gap-2">
                        {registeredUsers.slice(0, 10).map(u => (
                            <button 
                                key={u} 
                                onClick={() => setProfileName(u)} 
                                className="px-2 py-1 text-xs bg-surface-container-lowest border border-outline-variant rounded hover:border-primary hover:text-primary transition-colors text-on-surface-variant cursor-pointer"
                            >
                                {u}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* The Content Payload: Glassmorphism Login Card */}
            <div className="relative z-10 w-full max-w-[28rem] px-6 sm:px-0">
                <motion.div 
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
                    className="bg-surface-container-highest/70 backdrop-blur-xl p-10 sm:p-12 rounded-xl shadow-[0_20px_40px_rgba(0,0,0,0.5)] border border-outline-variant/15 flex flex-col gap-10"
                >
                    {/* Editorial Header */}
                    <header className="flex flex-col items-center text-center gap-3">
                        <motion.div 
                            whileHover={{ rotate: 90 }}
                            transition={{ duration: 0.5 }}
                            className="w-16 h-16 rounded-full bg-surface-container-lowest/50 border border-outline-variant/30 flex items-center justify-center mb-2 shadow-[inset_0_2px_10px_rgba(255,184,117,0.1)]"
                        >
                            <span className="material-symbols-outlined text-3xl text-primary" style={{fontVariationSettings: "'FILL' 1"}}>local_bar</span>
                        </motion.div>
                        <h1 className="font-headline text-4xl font-normal text-primary tracking-wide">BeverageHub</h1>
                        <p className="font-body text-base text-on-surface-variant">Find your next favorite beer.</p>
                    </header>

                    {/* Authentication Form */}
                    <form className="flex flex-col gap-8" onSubmit={handleLogin}>
                        <div className="flex flex-col gap-6">
                            {/* Input Group: Profile Name mapping back to our backend */}
                            <div className="flex flex-col gap-2 group relative">
                                <label className="font-label text-sm font-medium text-on-surface-variant tracking-wider uppercase ml-1" htmlFor="profileName">Profile Name</label>
                                <div className="relative">
                                    <input 
                                        className="w-full bg-surface-container-lowest border-0 border-b-2 border-outline-variant text-on-surface px-4 py-3 rounded-t-lg rounded-b-none focus:ring-0 focus:border-primary focus:bg-surface-container transition-all duration-300 placeholder:text-outline/50 font-body text-base" 
                                        id="profileName" 
                                        placeholder="Enter your username" 
                                        type="text"
                                        value={profileName}
                                        onChange={(e) => setProfileName(e.target.value)}
                                        required
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Action Area */}
                        <div className="flex flex-col gap-6 mt-2">
                            {/* Primary CTA Button */}
                            <button 
                                type="submit" 
                                className="w-full py-4 px-8 bg-gradient-to-r from-primary to-primary-container text-on-primary rounded-full font-headline font-bold text-lg tracking-wide hover:brightness-110 hover:shadow-[0_0_20px_rgba(216,133,45,0.3)] transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 active:brightness-95 flex items-center justify-center gap-2 group"
                            >
                                <span>Login</span>
                                <motion.span 
                                    className="material-symbols-outlined text-on-primary opacity-70 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-300" 
                                    style={{fontVariationSettings: "'FILL' 0"}}
                                >
                                    arrow_right_alt
                                </motion.span>
                            </button>
                        </div>
                    </form>

                    {/* Footer / Sign Up Switch */}
                    <div className="pt-6 border-t border-outline-variant/15 text-center">
                        <p className="font-body text-base text-on-surface-variant">
                            New user? 
                            <button 
                                type="button"
                                onClick={handleSignup} 
                                className="font-headline text-primary font-bold ml-2 hover:text-primary-fixed transition-colors underline underline-offset-[6px] decoration-primary/40 hover:decoration-primary-fixed"
                            >
                                Register Profile
                            </button>
                        </p>
                    </div>
                </motion.div>
            </div>
            
            {/* Inject Google Material Icons inline so the 'local_bar' renders correctly */}
            <style dangerouslySetInnerHTML={{__html: `
                @import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200');
                .material-symbols-outlined {
                  font-variation-settings:
                  'FILL' 1,
                  'wght' 400,
                  'GRAD' 0,
                  'opsz' 24
                }
            `}} />
        </main>
    );
};

export default Login;
