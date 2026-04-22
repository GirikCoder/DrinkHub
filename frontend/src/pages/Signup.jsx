import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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

        if (registeredUsers.includes(trimmedName)) {
            alert('Account already in the database. Please pick a different name.');
            return;
        }

        localStorage.setItem('profileName', trimmedName);
        navigate('/onboarding');
    };

    const handleBackToLogin = () => {
        navigate('/login');
    };

    return (
        <main className="relative min-h-screen flex flex-col items-center justify-center p-5 md:p-12 overflow-hidden bg-surface font-body antialiased text-on-surface">
            {/* Decorative Ambient Background Gradient */}
            <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
                <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] rounded-full bg-primary-container/20 blur-[100px]"></div>
                <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-secondary-container/30 blur-[100px]"></div>
            </div>

            {/* Content Canvas */}
            <div className="w-full max-w-md relative z-10 flex flex-col">
                {/* Logo/Brand Identity */}
                <div className="text-center mb-10">
                    <span className="font-headline text-5xl font-black italic text-primary tracking-tight">SipSelect</span>
                </div>

                {/* Glassmorphic Card */}
                <div className="bg-white/70 backdrop-blur-2xl border border-white/50 rounded-xl p-6 md:p-10 text-center flex flex-col gap-10 shadow-[0_20px_50px_rgba(255,92,0,0.1)]">
                    {/* Headline */}
                    <div>
                        <h1 className="font-headline text-3xl font-bold text-on-surface mb-3">Join the Club</h1>
                        <p className="font-body text-base text-on-surface-variant">Create your profile to start discovering premium beverages.</p>
                    </div>

                    {/* Input Form */}
                    <form className="flex flex-col gap-6 text-left" onSubmit={handleSignup}>
                        <div className="flex flex-col gap-1">
                            <label className="font-label text-sm font-semibold text-on-surface ml-1" htmlFor="profileName">Profile Name</label>
                            <div className="relative">
                                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">person</span>
                                <input 
                                    className="w-full bg-surface-container-low border border-outline-variant/50 rounded-full py-3 pl-[44px] pr-3 font-body text-lg text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary-container focus:ring-2 focus:ring-primary-container/30 transition-all outline-none" 
                                    id="profileName" 
                                    name="profileName" 
                                    placeholder="e.g. MixMaster23" 
                                    type="text"
                                    value={profileName}
                                    onChange={(e) => setProfileName(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        {/* Submit Button */}
                        <button className="w-full bg-primary-container text-on-primary rounded-full py-4 px-6 font-label text-sm font-semibold shadow-md shadow-primary-container/30 hover:shadow-lg hover:shadow-primary-container/40 hover:-translate-y-0.5 transition-all mt-2 flex items-center justify-center gap-2 group" type="submit">
                            Create Account
                            <span className="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform duration-300">arrow_forward</span>
                        </button>
                    </form>

                    {/* Footer Link */}
                    <div className="mt-2 pt-6 border-t border-outline-variant/15 text-center">
                        <p className="font-body text-sm text-on-surface-variant">
                            Already have an account? 
                            <button 
                                type="button"
                                onClick={handleBackToLogin}
                                className="text-primary font-headline ml-2 font-bold hover:text-primary-fixed transition-colors underline underline-offset-[4px] decoration-primary/40 hover:decoration-primary-fixed"
                            >
                                Sign in
                            </button>
                        </p>
                    </div>
                </div>
            </div>

            {/* Inject Google Material Icons inline */}
            <style dangerouslySetInnerHTML={{__html: `
                @import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200');
                .material-symbols-outlined {
                  font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24
                }
            `}} />
        </main>
    );
};

export default Signup;
