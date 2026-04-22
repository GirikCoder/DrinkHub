import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

// Import local JSON databases
import usersData from '../assets/top_500_users.json';
import itemsData from '../assets/top_500_items.json';

// Decode HTML Entities for drink names
const decodeHTMLEntities = (text) => {
    const textArea = document.createElement('textarea');
    textArea.innerHTML = text || '';
    return textArea.value;
};

// Dynamic image proxy via backend Bing scraper
const getDrinkImage = (name) => {
    return `http://localhost:8000/api/image?q=${encodeURIComponent(name || 'beer')}`;
};

const safeNum = (val) => {
    const parsed = parseFloat(val);
    return isNaN(parsed) ? 0 : parsed;
};

// Clean up agent prefixes from backend response
const cleanText = (text) => {
    return (text || '')
        .replace(/^Agent \d+ Analysis:\n?/i, '')
        .replace(/^Agent 1 Analysis:\n?/i, '')
        .replace(/^Agent 2 Analysis:\n?/i, '')
        .trim();
};

// Parse **bold** markdown into React elements
const parseBold = (text) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={i} className="text-primary font-semibold">{part.slice(2, -2)}</strong>;
        }
        return part;
    });
};

// Format long text into nice structured message bubbles
const FormatMessage = ({ text }) => {
    const cleaned = cleanText(text);
    const lines = cleaned.split('\n').filter(l => l.trim());

    if (lines.length > 1) {
        return (
            <div className="space-y-3">
                {lines.map((line, i) => {
                    const trimmed = line.trim().replace(/^[-•]\s*/, '');
                    const boldLabelMatch = trimmed.match(/^(\*\*[^*]+\*\*):?\s*(.*)/);
                    if (boldLabelMatch) {
                        const label = boldLabelMatch[1];
                        const value = boldLabelMatch[2];
                        return (
                            <div key={i} className="flex gap-3 items-start">
                                <span className="text-secondary mt-0.5 text-lg leading-none">›</span>
                                <p className="leading-relaxed">
                                    <strong className="text-primary font-semibold">{label.slice(2, -2)}:</strong>{' '}
                                    {parseBold(value)}
                                </p>
                            </div>
                        );
                    }
                    return (
                        <div key={i} className="flex gap-3 items-start">
                            <span className="text-secondary mt-0.5 text-lg leading-none">›</span>
                            <p className="leading-relaxed">{parseBold(trimmed)}</p>
                        </div>
                    );
                })}
            </div>
        );
    }
    return <p className="leading-relaxed">{parseBold(cleaned.replace(/^[-•]\s*/, ''))}</p>;
};

const Dashboard = () => {
    const navigate = useNavigate();
    const [profileName, setProfileName] = useState('');
    const [activeTab, setActiveTab] = useState('bar');
    const [viewMode, setViewMode] = useState('history');

    // Data
    const [historyDrinks, setHistoryDrinks] = useState([]);
    const [globalDrinks, setGlobalDrinks] = useState([]);
    const [recommendedDrinks, setRecommendedDrinks] = useState([]);
    const [recsLoading, setRecsLoading] = useState(false);
    const [recLimit, setRecLimit] = useState(10);

    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const [selectedDrinkInfo, setSelectedDrinkInfo] = useState(null);

    // Chat
    const [chatInput, setChatInput] = useState('');
    const [messages, setMessages] = useState([]);
    const [generatedDrink, setGeneratedDrink] = useState(null);
    const chatEndRef = useRef(null);
    const sliderRef = useRef(null);

    // Initial Data Load (JSON Integration)
    useEffect(() => {
        const user = localStorage.getItem('profileName');
        if (!user) { navigate('/'); return; }
        setProfileName(user);

        // Load History (My Ratings)
        const userData = usersData[user];
        if (userData && userData.reviews) {
            const formattedHistory = userData.reviews.map(rev => ({
                id: rev["beer/beerId"],
                name: rev["beer/name"],
                rating: safeNum(rev["review/overall"]),
                metrics: {
                    aroma: safeNum(rev["review/aroma"]),
                    taste: safeNum(rev["review/taste"]),
                    appearance: safeNum(rev["review/appearance"]),
                    palate: safeNum(rev["review/palate"]),
                    overall: safeNum(rev["review/overall"])
                },
                reviewText: rev["review/text"],
                style: rev["beer/style"],
                isHistory: true
            }));
            setHistoryDrinks(formattedHistory);
        }

        // Load Top Picks (Global)
        const sortedItems = Object.values(itemsData)
            .sort((a, b) => (b.averages?.overall || 0) - (a.averages?.overall || 0))
            .slice(0, 20)
            .map(item => ({
                id: item.beer_id,
                name: item.beer_name,
                rating: safeNum(item.averages?.overall),
                metrics: item.averages,
                reviewText: item.llm_summary,
                isGlobal: true
            }));
        setGlobalDrinks(sortedItems);

        setMessages([{ author: 'agent', text: `Welcome back, ${user}! Ask me anything — your taste profile, info about a drink, or get a new recommendation.` }]);
    }, [navigate]);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const handleDrinkClick = (drink) => {
        setSelectedDrinkInfo(drink);
    };

    const handleChatSubmit = async (e) => {
        e.preventDefault();
        if (!chatInput.trim()) return;

        const query = chatInput.trim();
        setMessages(prev => [...prev, { author: 'user', text: query }]);
        setChatInput('');

        try {
            const res = await axios.post('http://localhost:8000/api/chat', { user_id: profileName, query });
            if (res.data.action === 'spawn_drink' && res.data.drink) {
                setGeneratedDrink(res.data.drink);
                setMessages(prev => [...prev, { author: 'agent', text: res.data.message }]);
            } else {
                setMessages(prev => [...prev, { author: 'agent', text: res.data.message }]);
            }
        } catch (error) {
            setMessages(prev => [...prev, { author: 'agent', text: "Could not connect to the server. Make sure the backend is running." }]);
        }
    };

    const handleRate = async (rating) => {
        if (!generatedDrink) return;
        try {
            await axios.post('http://localhost:8000/api/rate', { user_id: profileName, beer_id: generatedDrink.id, rating });
            const dName = generatedDrink.name;
            setGeneratedDrink(null);
            setMessages(prev => [...prev, { author: 'agent', text: `Got it! Your ${rating}-star rating for "${dName}" has been saved.` }]);
        } catch (e) {
            console.error("Failed to rate", e);
        }
    };

    const handleFetchRecommendations = async (limit = recLimit) => {
        setViewMode('foryou');
        setRecsLoading(true);
        try {
            const res = await axios.get(`http://localhost:8000/api/user/recommendations?user_id=${profileName}&k=${limit}`);
            const formattedRecs = (res.data.drinks || []).map(drink => ({
                id: drink.id,
                name: drink.name,
                rating: safeNum(drink.rating),
                metrics: drink.averages || {},
                reviewText: drink.llm_summary || "",
                isRecommendation: true
            }));
            setRecommendedDrinks(formattedRecs);
        } catch (e) {
            console.error("Recommendations fetch error:", e);
            setRecommendedDrinks([]);
        } finally {
            setRecsLoading(false);
        }
    };

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!searchQuery.trim()) return;
        setViewMode('search');
        setIsSearching(true);
        try {
            const res = await axios.get(`http://localhost:8000/api/search?q=${encodeURIComponent(searchQuery)}`);
            setSearchResults(res.data.drinks || []);
        } catch (error) {
            console.error("Search error:", error);
            setSearchResults([]);
        } finally {
            setIsSearching(false);
        }
    };

    const handleDirectRate = async (drink, rating) => {
        try {
            await axios.post('http://localhost:8000/api/rate', {
                user_id: profileName,
                beer_id: drink.id,
                rating
            });
            // Instantly flip the card to "Rated" by adding to history state
            setHistoryDrinks(prev => {
                const already = prev.find(hd => hd.id === drink.id);
                if (already) {
                    return prev.map(hd => hd.id === drink.id ? { ...hd, rating } : hd);
                }
                return [...prev, { ...drink, rating, isHistory: true }];
            });
        } catch (e) {
            console.error("Failed to rate directly", e);
        }
    };

    const currentDrinks = viewMode === 'history' ? historyDrinks : viewMode === 'foryou' ? recommendedDrinks : viewMode === 'search' ? searchResults : globalDrinks;

    return (
        <div className="bg-background text-on-background font-body antialiased min-h-screen flex flex-col pb-24 md:pb-0 pt-20 overflow-hidden">

            {/* TopAppBar */}
            <header className="fixed top-0 w-full z-50 bg-white/70 backdrop-blur-lg border-b border-white/20 shadow-[0_4px_20px_-5px_rgba(255,92,0,0.1)] flex justify-between items-center px-6 h-20">
                <div className="text-2xl font-black text-primary italic tracking-tighter font-headline">DrinkHub</div>
                {/* Desktop Nav */}
                <nav className="hidden md:flex gap-6">
                    <a className="text-primary font-bold hover:text-primary-container transition-colors duration-200 active:scale-95 flex items-center gap-1 font-label text-sm" href="#">
                        <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>explore</span>
                        Explore
                    </a>
                    <a className="text-slate-600 hover:text-primary transition-colors duration-200 active:scale-95 flex items-center gap-1 font-label text-sm" href="#" onClick={(e) => { e.preventDefault(); navigate('/onboarding'); }}>
                        <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 0" }}>tune</span>
                        Palate
                    </a>
                    <a className="text-slate-600 hover:text-primary transition-colors duration-200 active:scale-95 flex items-center gap-1 font-label text-sm" href="#" onClick={(e) => { e.preventDefault(); navigate('/profile'); }}>
                        <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 0" }}>person</span>
                        Profile
                    </a>
                    <a className="text-slate-600 hover:text-primary transition-colors duration-200 active:scale-95 flex items-center gap-1 font-label text-sm" href="#" onClick={(e) => { e.preventDefault(); navigate('/metrics'); }}>
                        <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 0" }}>analytics</span>
                        Metrics
                    </a>
                </nav>
                <div className="flex items-center gap-3">
                    <button onClick={() => { localStorage.removeItem('profileName'); navigate('/'); }} className="hidden md:flex items-center gap-1 text-on-surface-variant hover:text-primary transition-colors duration-200 active:scale-95 font-label text-xs uppercase tracking-wider mr-4">
                        Logout
                    </button>
                    <button className="text-primary hover:text-primary-container transition-colors duration-200 active:scale-95">
                        <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 0" }}>notifications</span>
                    </button>
                    <button className="text-primary hover:text-primary-container transition-colors duration-200 active:scale-95">
                        <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 0" }}>shopping_bag</span>
                    </button>
                    <img alt="User profile" className="w-10 h-10 rounded-full object-cover border-2 border-white ml-2 hidden md:block shadow-sm" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBoe3_YQFLraL88vX6hK3uSGKB--PnZy76HTII5fqGKIu--Y0BhAEevuLjrmq8znArOAFpMkJW-APqsCZ6jdwYvu2UB38IrQdjsUV0qfC67zYyoyvcPHbSPWpHDvKxz6WBi61j8SYvYuhVAXamNZTLsmhx7aNtKQG5YDHDcVaLIaOeHui5QCojsi9FBtIbur865Sm775-bdmh6G65tKg_pCFuhZLCKnvV5SvWPUy-5nxeImsS6eHwFFk5qMl6yR7a9NY_zIINlwQRqi" />
                </div>
            </header>

            {/* Main Content Area */}
            <main className="flex-grow w-full max-w-[96%] mx-auto px-2 md:px-4 py-8 flex flex-col h-full relative z-10">

                {/* Main Toggle (Bar vs Sommelier) */}
                <div className="flex justify-center w-full mb-8 shrink-0">
                    <div className="bg-white/60 backdrop-blur-xl rounded-full p-1 flex items-center shadow-sm border border-white/50">
                        <button onClick={() => setActiveTab('bar')} className={`rounded-full px-6 py-2.5 font-label text-sm uppercase tracking-widest transition-all flex items-center gap-2 ${activeTab === 'bar' ? "bg-primary text-white shadow-md" : "text-on-surface-variant hover:text-on-surface"}`}>
                            <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: activeTab === 'bar' ? "'FILL' 1" : "'FILL' 0" }}>local_bar</span> Browse
                        </button>
                        <button onClick={() => setActiveTab('sommelier')} className={`rounded-full px-6 py-2.5 font-label text-sm uppercase tracking-widest transition-all flex items-center gap-2 ${activeTab === 'sommelier' ? "bg-primary text-white shadow-md" : "text-on-surface-variant hover:text-on-surface"}`}>
                            <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: activeTab === 'sommelier' ? "'FILL' 1" : "'FILL' 0" }}>chat_bubble</span> Sommelier
                        </button>
                    </div>
                </div>

                <AnimatePresence mode="wait">
                    {/* ==================== THE BAR ==================== */}
                    {activeTab === 'bar' && (
                        <motion.div
                            key="bar"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.4 }}
                            className="flex-grow flex flex-col min-h-0"
                        >
                            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-end mb-8 gap-6 w-full shrink-0">
                                <div>
                                    <h2 className="font-headline text-4xl md:text-5xl text-on-surface tracking-wide mb-2 font-bold">{viewMode === 'foryou' ? 'For You' : viewMode === 'search' ? 'Search Results' : 'Browse Beers'}</h2>
                                    <p className="text-on-surface-variant text-lg max-w-md">
                                        {viewMode === 'history' ? "Drinks you've tried and rated." : viewMode === 'foryou' ? "Personalized picks based on your taste profile." : viewMode === 'search' ? `Showing results for "${searchQuery}"` : "Top picks from the collection."}
                                    </p>
                                </div>
                                <div className="flex flex-col items-end gap-4 w-full xl:w-auto">
                                    <form onSubmit={handleSearch} className="flex bg-white/60 backdrop-blur-xl rounded-full overflow-hidden shadow-sm border border-white/50 w-full md:w-80">
                                        <input
                                            type="text"
                                            placeholder="Search drinks..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            className="bg-transparent border-none outline-none text-on-surface px-6 py-3 font-body text-sm w-full focus:ring-0"
                                        />
                                        <button type="submit" className="px-5 text-primary hover:bg-surface-container-low transition-colors flex items-center justify-center border-l border-white/30">
                                            <span className="material-symbols-outlined text-lg">search</span>
                                        </button>
                                    </form>
                                    <div className="bg-white/60 backdrop-blur-xl rounded-full p-1.5 flex flex-wrap items-center shadow-sm border border-white/50">
                                        <button
                                            onClick={() => setViewMode('history')}
                                            className={`rounded-full px-5 py-2 font-label text-xs uppercase tracking-widest transition-all ${viewMode === 'history' ? "bg-white text-primary shadow-sm" : "text-on-surface-variant hover:text-on-surface"}`}
                                        >My Ratings</button>
                                        <button
                                            onClick={() => setViewMode('global')}
                                            className={`rounded-full px-5 py-2 font-label text-xs uppercase tracking-widest transition-all ${viewMode === 'global' ? "bg-white text-primary shadow-sm" : "text-on-surface-variant hover:text-on-surface"}`}
                                        >Top Picks</button>

                                        <div className="flex items-center">
                                            <button
                                                onClick={() => handleFetchRecommendations(recLimit)}
                                                className={`rounded-full px-5 py-2 font-label text-xs uppercase tracking-widest transition-all flex items-center gap-1.5 ${viewMode === 'foryou' ? "bg-white text-primary shadow-sm" : "text-on-surface-variant hover:text-on-surface"}`}
                                            >
                                                <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
                                                For You
                                            </button>
                                            {viewMode === 'foryou' && (
                                                <select
                                                    value={recLimit}
                                                    onChange={(e) => {
                                                        const newLimit = parseInt(e.target.value);
                                                        setRecLimit(newLimit);
                                                        handleFetchRecommendations(newLimit);
                                                    }}
                                                    className="bg-transparent text-primary text-xs font-label outline-none border border-outline-variant/30 rounded-full px-2 py-1 ml-1 mr-1 appearance-none text-center cursor-pointer hover:bg-white/50 transition-colors"
                                                >
                                                    <option value="5">5</option>
                                                    <option value="10">10</option>
                                                    <option value="20">20</option>
                                                </select>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Scrolling Grid */}
                            <div className="flex-grow overflow-y-auto hide-scrollbar pb-10 w-full relative">
                                {recsLoading || isSearching ? (
                                    <div className="w-full h-full flex flex-col items-center justify-center gap-4 py-20">
                                        <div className="w-12 h-12 border-4 border-outline-variant border-t-primary rounded-full animate-spin"></div>
                                        <p className="text-on-surface-variant uppercase tracking-widest text-sm">{isSearching ? "Searching..." : "Finding your perfect beers..."}</p>
                                    </div>
                                ) : currentDrinks.length === 0 ? (
                                    <div className="w-full text-center text-outline-variant italic py-20 text-lg">
                                        {viewMode === 'search' ? "No drinks found for your search." : "You haven't rated anything yet. Please rate some drinks to get better preferences!"}
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6 gap-6 px-2 md:px-4 pb-8">
                                        {currentDrinks.map((drink, idx) => (
                                            <div
                                                key={`drink-${drink.id}-${idx}`}
                                                onClick={() => handleDrinkClick(drink)}
                                                className="bg-white/60 backdrop-blur-xl rounded-2xl overflow-hidden group hover:scale-[1.02] transition-transform duration-300 relative cursor-pointer flex flex-col h-full shadow-[0_8px_30px_-5px_rgba(255,92,0,0.08)] border border-white"
                                            >
                                                <div className="relative h-56 bg-surface-container-low overflow-hidden w-full shrink-0">
                                                    <img
                                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                        src={getDrinkImage(drink.name)}
                                                        alt={decodeHTMLEntities(drink.name)}
                                                        onError={(e) => { e.target.src = "https://lh3.googleusercontent.com/aida-public/AB6AXuCmz0DJi-ISgJSEJT3E-_99WpeQUFxagY4Uu64o9f3npzYQuIwz3kNXwh0GVwIgSCQ9j4ta0tCWf0ue-lyv26-9vf5G3DNOWfhJxIEhS8BrkrlKfKM6XVToTNEcGn21aAVY7_dSKga4XixmK1DZYfFUKcfUKeCvzmnwAivdhAcRTRX-Wh5Cdt0RK2wtikqWJ8BvqVXeFJgohMRUPVSJIUMoW8QiTbKP3xiqj_wKbILdOBoshV3t0KZl9svrpeeVpn7Gvwrh7xT_D_0" }}
                                                    />
                                                    <button className="absolute top-3 right-3 p-1.5 bg-white/80 backdrop-blur-sm rounded-full text-surface-dim hover:text-primary transition-colors shadow-sm" onClick={(e) => e.stopPropagation()}>
                                                        <span className="material-symbols-outlined text-[18px]">favorite</span>
                                                    </button>
                                                    <div className="absolute bottom-3 left-3 bg-primary text-white px-3 py-1 rounded-full font-label text-xs shadow-md flex items-center gap-1">
                                                        <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span> {safeNum(drink.rating) ? safeNum(drink.rating) : "New"}
                                                    </div>
                                                </div>

                                                <div className="p-5 flex-1 flex flex-col justify-between w-full">
                                                    <div>
                                                        <h3 className="font-headline text-lg text-slate-900 font-extrabold line-clamp-1 mb-1" title={decodeHTMLEntities(drink.name)}>
                                                            {decodeHTMLEntities(drink.name)}
                                                        </h3>
                                                        <p className="font-body text-sm text-slate-700 mb-4 line-clamp-1 font-medium">
                                                            {drink.style || "Craft Beverage"}
                                                        </p>
                                                    </div>
                                                    <div className="mt-auto">
                                                        {/* Rate Section */}
                                                        {historyDrinks.some(hd => hd.id === drink.id) ? (
                                                            <div className="flex items-center gap-1.5 mb-4 bg-surface-container/50 py-1.5 px-3 rounded-md w-fit" onClick={(e) => e.stopPropagation()}>
                                                                <span className="material-symbols-outlined text-[16px] text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                                                                <span className="text-[10px] uppercase tracking-wider text-secondary font-bold">Rated {safeNum(historyDrinks.find(hd => hd.id === drink.id).rating)}/5</span>
                                                            </div>
                                                        ) : (
                                                            <div className="flex items-center gap-1 mb-4" onClick={(e) => e.stopPropagation()}>
                                                                {[1, 2, 3, 4, 5].map((star) => (
                                                                    <button
                                                                        key={star}
                                                                        onClick={() => handleDirectRate(drink, star)}
                                                                        className="hover:scale-125 transition-transform p-0.5"
                                                                    >
                                                                        <span className="material-symbols-outlined text-[18px] text-outline-variant hover:text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                                                                    </button>
                                                                ))}
                                                                <span className="ml-2 text-[10px] uppercase text-slate-700 tracking-widest font-bold opacity-90">Rate</span>
                                                            </div>
                                                        )}
                                                        <button className="w-full py-2.5 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 rounded-full font-label text-xs uppercase tracking-widest transition-colors active:scale-95">
                                                            View Details
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )}

                    {/* ==================== SOMMELIER (Chat) ==================== */}
                    {activeTab === 'sommelier' && (
                        <motion.div
                            key="sommelier"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ duration: 0.4 }}
                            className="flex gap-6 flex-grow min-h-0"
                        >
                            {/* Chat Panel */}
                            <aside className="flex-1 bg-white/60 backdrop-blur-xl rounded-2xl flex flex-col border border-white shadow-[0_8px_30px_-5px_rgba(255,92,0,0.08)] overflow-hidden h-full">
                                <div className="p-5 border-b border-white/40 bg-white/40 flex items-center gap-4 shrink-0">
                                    <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center border border-white shadow-sm overflow-hidden p-1">
                                        <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuCwxFUs3aj-Ort-uRwsBp2z7QI1oAu6c3m654GZNBzB6n7MPwU6eraRReVvqZANYeB5TL28KEx9jcsh1Lwp4kHynLYso3iudjrPSIrtL567U05odow58qQlFwsOPxlFlu6mVRj-OwjIlsosyv6yKWDqHBzzt-HspvxtWoqOh0YKqf7IDIC0bk1C5j8sHWg5gjK9c5RR9p57D6i7xxEx3KWgA5wXqtQPoa_X-hZxCYV9aJnhEnEaXTiDJwUfekYJMlb9wiN5RcCrlU8" alt="Sommelier" className="w-full h-full object-cover rounded-full" />
                                    </div>
                                    <div>
                                        <h3 className="font-headline text-lg text-primary font-bold">AI Sommelier</h3>
                                        <p className="text-xs text-on-surface-variant">Ask me anything about drinks</p>
                                    </div>
                                </div>

                                <div className="flex-1 overflow-y-auto p-6 space-y-6 flex flex-col hide-scrollbar">
                                    {messages.map((msg, idx) => (
                                        msg.author === 'user' ? (
                                            <div key={idx} className="self-end max-w-[85%]">
                                                <div className="bg-primary text-white p-4 rounded-t-2xl rounded-bl-2xl rounded-br-sm shadow-md">
                                                    <p className="font-body text-sm">{msg.text}</p>
                                                </div>
                                            </div>
                                        ) : (
                                            <div key={idx} className="self-start max-w-[90%] flex gap-3">
                                                <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuCwxFUs3aj-Ort-uRwsBp2z7QI1oAu6c3m654GZNBzB6n7MPwU6eraRReVvqZANYeB5TL28KEx9jcsh1Lwp4kHynLYso3iudjrPSIrtL567U05odow58qQlFwsOPxlFlu6mVRj-OwjIlsosyv6yKWDqHBzzt-HspvxtWoqOh0YKqf7IDIC0bk1C5j8sHWg5gjK9c5RR9p57D6i7xxEx3KWgA5wXqtQPoa_X-hZxCYV9aJnhEnEaXTiDJwUfekYJMlb9wiN5RcCrlU8" className="w-8 h-8 rounded-full shadow-sm mt-1" alt="AI" />
                                                <div>
                                                    <div className="bg-white text-on-surface-variant p-5 rounded-t-2xl rounded-br-2xl rounded-bl-sm shadow-sm border border-white/50">
                                                        <div className="font-body text-sm leading-relaxed text-on-surface">
                                                            <FormatMessage text={msg.text} />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )
                                    ))}
                                    <div ref={chatEndRef} />
                                </div>

                                <form onSubmit={handleChatSubmit} className="p-5 bg-white/40 backdrop-blur-sm border-t border-white/40 shrink-0">
                                    <div className="bg-white rounded-full flex items-center p-1.5 border border-white/50 shadow-sm focus-within:ring-2 ring-primary/20 transition-all duration-300">
                                        <input
                                            type="text"
                                            value={chatInput}
                                            onChange={(e) => setChatInput(e.target.value)}
                                            className="flex-grow bg-transparent border-none text-on-surface text-sm focus:ring-0 py-2 px-4 placeholder:text-stone-400 font-body outline-none"
                                            placeholder="Ask about your tastes, a drink, or get a recommendation..."
                                        />
                                        <button type="submit" className="w-10 h-10 flex items-center justify-center bg-primary text-white rounded-full hover:bg-primary-container transition-colors shadow-md shrink-0">
                                            <span className="material-symbols-outlined text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>send</span>
                                        </button>
                                    </div>
                                </form>
                            </aside>

                            {/* Recommended Drink Card */}
                            <AnimatePresence>
                                {generatedDrink && (
                                    <motion.div
                                        initial={{ opacity: 0, x: 40 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 40 }}
                                        transition={{ duration: 0.5, ease: "easeOut" }}
                                        className="w-80 shrink-0 hidden md:flex flex-col items-center justify-center"
                                    >
                                        <div className="bg-white/60 backdrop-blur-xl rounded-2xl p-6 shadow-[0_8px_30px_-5px_rgba(255,92,0,0.08)] border border-white w-full flex flex-col items-center relative overflow-hidden">
                                            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-2xl -mr-10 -mt-10"></div>
                                            <h4 className="font-label text-xs uppercase tracking-widest text-primary mb-4 w-full text-center">AI Recommendation</h4>

                                            <img
                                                draggable="false"
                                                className="w-32 h-auto max-h-48 object-contain drop-shadow-xl z-10 mb-4"
                                                src={getDrinkImage(generatedDrink.name)}
                                                alt={decodeHTMLEntities(generatedDrink.name)}
                                            />
                                            <div className="text-center w-full z-20">
                                                <span className="block font-headline text-on-surface text-xl font-bold line-clamp-2 mb-1">{decodeHTMLEntities(generatedDrink.name)}</span>
                                                <span className="flex items-center justify-center gap-1 font-label text-on-surface-variant text-xs">
                                                    <span className="material-symbols-outlined text-sm text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                                                    {generatedDrink.rating ? `${safeNum(generatedDrink.rating)}/5 Match` : "Recommended"}
                                                </span>
                                                <div className="mt-6 pt-4 border-t border-outline-variant/20 w-full flex flex-col items-center">
                                                    <p className="text-[10px] uppercase tracking-wider text-on-surface-variant mb-2">Rate this drink</p>
                                                    <div className="flex gap-1 justify-center">
                                                        {[1, 2, 3, 4, 5].map(star => (
                                                            <button key={star} onClick={() => handleRate(star)} className="text-outline-variant hover:text-secondary hover:scale-125 transition-all p-1">
                                                                <span className="material-symbols-outlined text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>

            {/* BottomNavBar */}
            <nav className="md:hidden fixed bottom-0 left-0 w-full flex justify-around items-end px-4 pb-6 pt-2 bg-white/80 backdrop-blur-2xl rounded-t-[2.5rem] z-50 shadow-[0_-8px_30px_rgba(255,92,0,0.08)] border border-white/50">
                <a className="flex flex-col items-center justify-center bg-primary text-on-primary rounded-full p-3 mb-2 scale-110 shadow-lg shadow-primary/40 transition-all" href="#">
                    <span className="material-symbols-outlined mb-1 text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>explore</span>
                    <span className="font-label text-[10px] uppercase tracking-wider font-semibold">Explore</span>
                </a>
                <a className="flex flex-col items-center justify-center text-slate-500 p-2 hover:bg-surface-container-low rounded-full transition-all" href="#" onClick={(e) => { e.preventDefault(); navigate('/onboarding'); }}>
                    <span className="material-symbols-outlined mb-1 text-[24px]" style={{ fontVariationSettings: "'FILL' 0" }}>tune</span>
                    <span className="font-label text-[10px]">Palate</span>
                </a>
                <a className="flex flex-col items-center justify-center text-slate-500 p-2 hover:bg-surface-container-low rounded-full transition-all" href="#" onClick={(e) => { e.preventDefault(); navigate('/profile'); }}>
                    <span className="material-symbols-outlined mb-1 text-[24px]" style={{ fontVariationSettings: "'FILL' 0" }}>person</span>
                    <span className="font-label text-[10px]">Profile</span>
                </a>
            </nav>

            {/* Modal */}
            <AnimatePresence>
                {selectedDrinkInfo && (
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
                                    src={getDrinkImage(selectedDrinkInfo.name)}
                                    alt={selectedDrinkInfo.name}
                                    className="w-full h-full object-cover opacity-80"
                                    onError={(e) => { e.target.src = "https://lh3.googleusercontent.com/aida-public/AB6AXuCmz0DJi-ISgJSEJT3E-_99WpeQUFxagY4Uu64o9f3npzYQuIwz3kNXwh0GVwIgSCQ9j4ta0tCWf0ue-lyv26-9vf5G3DNOWfhJxIEhS8BrkrlKfKM6XVToTNEcGn21aAVY7_dSKga4XixmK1DZYfFUKcfUKeCvzmnwAivdhAcRTRX-Wh5Cdt0RK2wtikqWJ8BvqVXeFJgohMRUPVSJIUMoW8QiTbKP3xiqj_wKbILdOBoshV3t0KZl9svrpeeVpn7Gvwrh7xT_D_0" }}
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-surface md:from-surface/90 via-transparent to-transparent flex flex-col justify-end p-8">
                                    <span className="font-label text-xs uppercase tracking-widest text-primary-container mb-2">Drink Details</span>
                                    <h2 className="font-headline text-3xl text-on-surface mb-2 leading-tight">{decodeHTMLEntities(selectedDrinkInfo.name)}</h2>
                                    <p className="font-body text-on-surface-variant text-sm">From the collection</p>
                                </div>
                            </div>

                            {/* Right Details Section */}
                            <div className="md:w-3/5 p-8 md:p-12 flex flex-col overflow-y-auto bg-surface relative">
                                <button onClick={() => setSelectedDrinkInfo(null)} className="absolute top-6 right-6 w-10 h-10 flex items-center justify-center rounded-full bg-surface-variant/50 text-on-surface-variant hover:text-on-surface hover:bg-surface-variant transition-colors">
                                    <span className="material-symbols-outlined text-[20px]">close</span>
                                </button>

                                <div className="flex items-center gap-2 mb-2 text-primary">
                                    <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>stars</span>
                                    <span className="font-label text-xs uppercase tracking-widest font-semibold">{selectedDrinkInfo.isHistory ? "Personal Diary" : "Drink Analysis"}</span>
                                </div>
                                <h3 className="font-headline text-3xl text-primary-container mb-8">{selectedDrinkInfo.isHistory ? "Your Tasting Notes" : "Sommelier Insights"}</h3>

                                {/* Metric Cards */}
                                <div className="flex flex-wrap gap-4 mb-8">
                                    {[
                                        { label: 'Overall', val: selectedDrinkInfo.rating },
                                        { label: 'Aroma', val: selectedDrinkInfo.metrics?.aroma },
                                        { label: 'Taste', val: selectedDrinkInfo.metrics?.taste },
                                        { label: 'Appearance', val: selectedDrinkInfo.metrics?.appearance },
                                        { label: 'Palate', val: selectedDrinkInfo.metrics?.palate }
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
                                        {selectedDrinkInfo.isHistory ? "What you wrote" : "Tasting Notes"}
                                    </span>
                                </div>
                                <div className="bg-surface-variant/30 border-l-4 border-primary-container p-6 rounded-r-xl mt-2">
                                    <p className="font-body text-on-surface-variant italic leading-relaxed text-sm">
                                        "{selectedDrinkInfo.reviewText || 'No notes provided for this beverage.'}"
                                    </p>
                                </div>

                                <div className="mt-auto pt-8 flex justify-end">
                                    <button onClick={() => setSelectedDrinkInfo(null)} className="bg-primary text-on-primary font-label text-sm px-6 py-3 rounded-full hover:bg-primary-container transition-colors shadow-md">
                                        Close Details
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            <style dangerouslySetInnerHTML={{
                __html: `
                @import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200');
                .material-symbols-outlined { font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24; }
                .hide-scrollbar::-webkit-scrollbar { display: none; }
                .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}} />
        </div>
    );
};

export default Dashboard;
