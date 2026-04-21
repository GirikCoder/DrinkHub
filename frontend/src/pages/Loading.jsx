import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const Loading = () => {
  const [progress, setProgress] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    // 1. Dispatch custom personalization settings directly to the database layer
    const profileName = localStorage.getItem('profileName');
    const customTags = JSON.parse(localStorage.getItem('customTags') || '[]');
    const customBitterness = parseInt(localStorage.getItem('customBitterness') || '70');
    const customSweetness = parseInt(localStorage.getItem('customSweetness') || '20');
    const customAlcohol = parseInt(localStorage.getItem('customAlcohol') || '50');
    const customCarbonation = parseInt(localStorage.getItem('customCarbonation') || '80');
    
    if (profileName) {
        axios.post('http://localhost:8000/api/profile', {
            user_id: profileName,
            tags: customTags,
            bitterness: customBitterness,
            sweetness: customSweetness,
            alcohol_content: customAlcohol,
            carbonation: customCarbonation
        }).catch(e => console.error("Agent 1 Database Sync Error:", e));
    }

    // 2. Pre-computation timer (Simulates AI scraping and vector cache building)
    const interval = setInterval(() => {
      setProgress(p => {
        if (p >= 100) {
          clearInterval(interval);
          setTimeout(() => navigate('/dashboard'), 600);
          return 100;
        }
        return p + Math.random() * 15;
      });
    }, 450);
    return () => clearInterval(interval);
  }, [navigate]);

  return (
    <main className="min-h-screen flex-grow flex flex-col items-center justify-center p-8 relative bg-surface text-on-surface font-body overflow-hidden selection:bg-primary-container selection:text-on-primary-container">
        {/* Ambient Background Glow */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
            <motion.div 
                animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="w-96 h-96 bg-gradient-to-r from-primary to-primary-container rounded-full blur-[100px]"
            ></motion.div>
        </div>

        <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="z-10 flex flex-col items-center max-w-md w-full"
        >
            {/* Icon/Visual Glass Animation */}
            <div className="mb-12 relative flex items-center justify-center">
                
                {/* Abstract "Glass" Container */}
                <div className="w-32 h-40 rounded-b-xl border-x-2 border-b-2 border-outline-variant/30 flex items-end p-2 overflow-hidden shadow-[0_20px_40px_rgba(0,0,0,0.4)] backdrop-blur-md bg-surface-container-highest/20">
                    
                    {/* Faux Liquid (Dynamically scales with loading progress) */}
                    <motion.div 
                        initial={{ height: "0%" }}
                        animate={{ height: `${Math.min(100, progress)}%` }}
                        transition={{ ease: "linear", duration: 0.2 }}
                        className="w-full bg-gradient-to-t from-primary-container to-primary rounded-b-lg relative flex flex-col justify-end overflow-visible"
                    >
                        {/* Foam abstraction (Bobs slightly) */}
                        <motion.div 
                            animate={{ y: [-2, 2, -2] }}
                            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                            className="absolute top-0 left-0 w-full h-4 bg-tertiary-fixed opacity-80 rounded-t-lg shadow-inner -mt-2"
                        ></motion.div>

                        {/* Rising Bubbles inside liquid */}
                        {progress > 10 && (
                            <motion.div 
                                className="absolute bottom-2 left-2 w-1.5 h-1.5 bg-white/40 rounded-full"
                                animate={{ y: [0, -100], opacity: [0, 1, 0] }}
                                transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
                            />
                        )}
                        {progress > 30 && (
                            <motion.div 
                                className="absolute bottom-4 right-3 w-2 h-2 bg-white/30 rounded-full"
                                animate={{ y: [0, -120], opacity: [0, 1, 0] }}
                                transition={{ duration: 2, repeat: Infinity, ease: "easeOut", delay: 0.5 }}
                            />
                        )}
                        {progress > 60 && (
                            <motion.div 
                                className="absolute bottom-1 left-1/2 w-1 h-1 bg-white/50 rounded-full"
                                animate={{ y: [0, -140], opacity: [0, 0.8, 0] }}
                                transition={{ duration: 1.2, repeat: Infinity, ease: "easeOut", delay: 0.2 }}
                            />
                        )}
                    </motion.div>
                </div>

                {/* Star accent */}
                <motion.span 
                    animate={{ rotate: 360 }}
                    transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                    className="material-symbols-outlined absolute -top-4 -right-4 text-primary text-4xl drop-shadow-[0_0_10px_rgba(255,184,117,1)]" 
                    style={{fontVariationSettings: "'FILL' 1"}}
                >
                    temp_preferences_custom
                </motion.span>
            </div>

            {/* Loading Text */}
            <h1 className="font-headline text-3xl md:text-4xl text-primary text-center mb-4 tracking-wide">
                Loading...
            </h1>
            <p className="font-body text-on-surface-variant text-center mb-12 max-w-xs text-lg font-light leading-relaxed">
                Finding the best beers for you.
            </p>

            {/* Temperature Gauge / Loading Bar */}
            <div className="w-full relative">
                {/* Gauge Scale Notches */}
                <div className="flex justify-between w-full px-2 mb-2">
                    <div className="w-px h-2 bg-outline-variant/50"></div>
                    <div className="w-px h-1 bg-outline-variant/30 mt-1"></div>
                    <div className="w-px h-2 bg-outline-variant/50"></div>
                    <div className="w-px h-1 bg-outline-variant/30 mt-1"></div>
                    <div className="w-px h-2 bg-outline-variant/50"></div>
                </div>
                
                {/* Bar Background */}
                <div className="h-1.5 w-full bg-surface-container-low rounded-full overflow-hidden shadow-inner">
                    {/* Filling Progress Indicator hooked back to React state */}
                    <motion.div 
                        animate={{ width: `${Math.min(100, progress)}%` }}
                        transition={{ ease: "easeOut", duration: 0.3 }}
                        className="h-full bg-gradient-to-r from-primary-container to-primary rounded-full shadow-[0_0_10px_rgba(255,184,117,0.5)]"
                    ></motion.div>
                </div>
            </div>
        </motion.div>

        {/* Material Icon API Injection */}
        <style dangerouslySetInnerHTML={{__html: `
            @import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200');
            .material-symbols-outlined {
              font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24
            }
        `}} />
    </main>
  );
};

export default Loading;
