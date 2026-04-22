import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
        navigate('/signup');
    };

    return (
        <main className="relative min-h-screen flex items-center justify-center p-5 overflow-hidden bg-surface font-body antialiased text-on-surface">
            {/* Luminescent Background Accents */}
            <div className="absolute top-[-15%] left-[-10%] w-[60vw] h-[60vw] rounded-full bg-primary-container/20 blur-[120px] mix-blend-multiply"></div>
            <div className="absolute bottom-[-10%] right-[-5%] w-[50vw] h-[50vw] rounded-full bg-secondary-container/30 blur-[100px] mix-blend-multiply"></div>
            <div className="absolute top-[20%] right-[10%] w-[30vw] h-[30vw] rounded-full bg-tertiary-container/10 blur-[80px]"></div>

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

            {/* Glassmorphism Login Card */}
            <div className="relative w-full max-w-md bg-white/70 backdrop-blur-2xl border border-white/50 rounded-xl shadow-[0_20px_50px_rgba(255,92,0,0.1)] p-10 flex flex-col items-center z-10">
                {/* Brand Identity */}
                <div className="mb-10 flex flex-col items-center">
                    <span className="material-symbols-outlined text-[48px] text-primary mb-3" style={{fontVariationSettings: "'FILL' 1"}}>
                        local_bar
                    </span>
                    <span className="font-headline text-4xl font-black italic text-primary tracking-tight">SipSelect</span>
                </div>

                {/* Welcome Context */}
                <div className="text-center mb-16 w-full">
                    <h1 className="font-headline text-2xl text-on-surface mb-2 font-bold">Curate your taste</h1>
                    <p className="font-body text-base text-on-surface-variant">Enter your profile name to enter the lounge.</p>
                </div>

                {/* Single Input Form */}
                <form className="w-full flex flex-col gap-6" onSubmit={handleLogin}>
                    <div className="flex flex-col gap-1">
                        <label className="font-label text-sm font-semibold text-on-surface-variant px-3" htmlFor="profileName">Profile Name</label>
                        <div className="relative">
                            <input 
                                className="w-full bg-surface-container-low border border-outline-variant/50 rounded-full py-4 pl-6 pr-12 font-body text-lg text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/30 transition-all duration-300" 
                                id="profileName" 
                                name="profileName" 
                                placeholder="e.g. Connoisseur" 
                                type="text"
                                value={profileName}
                                onChange={(e) => setProfileName(e.target.value)}
                                required
                            />
                            <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant/50">
                                edit
                            </span>
                        </div>
                    </div>

                    {/* Prominent Action */}
                    <button className="group relative w-full bg-primary-container text-on-primary font-label text-sm font-semibold py-4 rounded-full mt-3 shadow-[0_8px_20px_rgba(255,92,0,0.25)] hover:shadow-[0_12px_24px_rgba(255,92,0,0.4)] hover:-translate-y-1 transition-all duration-300 overflow-hidden" type="submit">
                        <span className="relative z-10 flex items-center justify-center gap-3">
                            Continue
                            <span className="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform duration-300">
                                arrow_forward
                            </span>
                        </span>
                        <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
                    </button>
                </form>

                <div className="pt-6 mt-4 border-t border-outline-variant/15 text-center w-full">
                    <p className="font-body text-sm text-on-surface-variant">
                        New user? 
                        <button 
                            type="button"
                            onClick={handleSignup} 
                            className="font-headline text-primary font-bold ml-2 hover:text-primary-fixed transition-colors underline underline-offset-[4px] decoration-primary/40 hover:decoration-primary-fixed"
                        >
                            Register Profile
                        </button>
                    </p>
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

export default Login;
