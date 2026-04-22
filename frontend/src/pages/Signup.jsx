import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';

const Signup = () => {
    const navigate = useNavigate();
    const [profileName, setProfileName] = useState('');
    const [registeredUsers, setRegisteredUsers] = useState([]);

    useEffect(() => {
        axios.get('http://localhost:8000/api/users')
            .then(res => setRegisteredUsers(res.data.users))
            .catch(e => console.error("Could not fetch users", e));
    }, []);

    const handleSignup = (e) => {
        e.preventDefault();
        const trimmedName = profileName.trim();
        if (!trimmedName) {
            alert('Please enter a Profile Name to register.');
            return;
        }

        // Check if the username already exists
        if (registeredUsers.includes(trimmedName)) {
            alert('Account already in the database. Please pick a different name.');
            return;
        }

        // Save to cache and proceed to personalization
        localStorage.setItem('profileName', trimmedName);
        navigate('/onboarding');
    };

    const handleBackToLogin = () => {
        navigate('/login');
    };

    return (
        <main className="min-h-screen w-full relative flex items-center justify-center overflow-hidden bg-surface text-on-surface font-body antialiased selection:bg-primary-container selection:text-on-primary-container">
            {/* Ambient Background */}
            <div className="absolute inset-0 z-0 bg-surface">
                <motion.img 
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1.05, opacity: 0.3 }}
                    transition={{ duration: 2, ease: "easeOut" }}
                    className="w-full h-full object-cover mix-blend-luminosity" 
                    alt="Dark mahogany bar" 
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuDtjRYGt2AWZmI8JTZR0hsGSrFZwXv9vrJCwDw7Jftn4i9e-0Vca_jURqnHAOGe9bAsJMzW8-EzRoxESpFubY-49ZQRCnBFk0Ga9vT35VCcEoeiz_skQR4MZ6ZK3xnuHbSP3IZPhjiQuoA7e1dODeL9w68FMK1IOsO2HGpvtExUQlse2aCj4wzgSt8MQjaTezrYMxYOXAJAuZAAoM3YSCTEQtIS93tEFnpF-rIfwwkqVcmGiHPK_QPNohfFCb_wGKtnKtU8veW8hGo"
                />
                
                {/* Tonal Overlays */}
                <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/90 to-surface/40"></div>
                
                {/* Faux Lighting */}
                <motion.div 
                    animate={{ opacity: [0.5, 0.8, 0.5], scale: [1, 1.05, 1] }} 
                    transition={{ repeat: Infinity, duration: 8, ease: "easeInOut" }}
                    className="absolute top-1/4 -left-[10%] w-[50vw] h-[50vw] bg-primary-container/10 rounded-full blur-[150px] mix-blend-screen pointer-events-none"
                ></motion.div>
            </div>

            {/* Content Payload */}
            <div className="relative z-10 w-full max-w-[28rem] px-6 sm:px-0">
                <motion.div 
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
                    className="bg-surface-container-highest/70 backdrop-blur-xl p-10 sm:p-12 rounded-xl shadow-[0_20px_40px_rgba(0,0,0,0.5)] border border-outline-variant/15 flex flex-col gap-10"
                >
                    <header className="flex flex-col items-center text-center gap-3">
                        <motion.div 
                            whileHover={{ rotate: -90 }}
                            transition={{ duration: 0.5 }}
                            className="w-16 h-16 rounded-full bg-surface-container-lowest/50 border border-outline-variant/30 flex items-center justify-center mb-2 shadow-[inset_0_2px_10px_rgba(255,184,117,0.1)]"
                        >
                            <span className="material-symbols-outlined text-3xl text-primary" style={{fontVariationSettings: "'FILL' 1"}}>person_add</span>
                        </motion.div>
                        <h1 className="font-headline text-4xl font-normal text-primary tracking-wide">Join BeverageHub</h1>
                        <p className="font-body text-base text-on-surface-variant">Create your unique profile.</p>
                    </header>

                    {/* Authentication Form */}
                    <form className="flex flex-col gap-8" onSubmit={handleSignup}>
                        <div className="flex flex-col gap-6">
                            <div className="flex flex-col gap-2 group relative">
                                <label className="font-label text-sm font-medium text-on-surface-variant tracking-wider uppercase ml-1" htmlFor="profileName">Profile Name</label>
                                <div className="relative">
                                    <input 
                                        className="w-full bg-surface-container-lowest border-0 border-b-2 border-outline-variant text-on-surface px-4 py-3 rounded-t-lg rounded-b-none focus:ring-0 focus:border-primary focus:bg-surface-container transition-all duration-300 placeholder:text-outline/50 font-body text-base" 
                                        id="profileName" 
                                        placeholder="Pick a unique username" 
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
                            <button 
                                type="submit" 
                                className="w-full py-4 px-8 bg-gradient-to-r from-primary to-primary-container text-on-primary rounded-full font-headline font-bold text-lg tracking-wide hover:brightness-110 hover:shadow-[0_0_20px_rgba(216,133,45,0.3)] transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 active:brightness-95 flex items-center justify-center gap-2 group"
                            >
                                <span>Create Account</span>
                                <motion.span 
                                    className="material-symbols-outlined text-on-primary opacity-70 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-300" 
                                    style={{fontVariationSettings: "'FILL' 0"}}
                                >
                                    arrow_right_alt
                                </motion.span>
                            </button>
                        </div>
                    </form>

                    {/* Footer / Login Switch */}
                    <div className="pt-6 border-t border-outline-variant/15 text-center">
                        <p className="font-body text-base text-on-surface-variant">
                            Already have an account? 
                            <button 
                                type="button"
                                onClick={handleBackToLogin} 
                                className="font-headline text-primary font-bold ml-2 hover:text-primary-fixed transition-colors underline underline-offset-[6px] decoration-primary/40 hover:decoration-primary-fixed"
                            >
                                Login
                            </button>
                        </p>
                    </div>
                </motion.div>
            </div>
            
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

export default Signup;
