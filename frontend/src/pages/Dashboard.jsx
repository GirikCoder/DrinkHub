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
    const [recLimit, setRecLimit] = useState(10); // NEW: State for recommendation count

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
                rating: rev["review/overall"],
                metrics: {
                    aroma: rev["review/aroma"],
                    taste: rev["review/taste"],
                    appearance: rev["review/appearance"],
                    palate: rev["review/palate"],
                    overall: rev["review/overall"]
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
                rating: item.averages?.overall || 0,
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

    // Instant Click Handler (No API required)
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

    // Correctly mapped Agent 3 Recommendation Fetcher
    const handleFetchRecommendations = async (limit = recLimit) => {
        setViewMode('foryou');
        setRecsLoading(true);
        try {
            const res = await axios.get(`http://localhost:8000/api/user/recommendations?user_id=${profileName}&k=${limit}`);
            const formattedRecs = (res.data.drinks || []).map(drink => ({
                id: drink.id,
                name: drink.name,
                rating: drink.rating,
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
        <div className="antialiased flex h-screen overflow-hidden bg-surface text-on-surface font-body">

            {/* Sidebar */}
            <nav className="w-64 fixed left-0 h-full bg-surface-container-low/90 backdrop-blur-3xl border-r border-outline-variant/30 text-primary font-body text-sm uppercase tracking-widest shadow-[10px_0_30px_rgba(74,46,42,0.05)] z-40 py-8 hidden md:flex flex-col">
                <div className="px-6 mb-12">
                    <h1 className="font-headline text-on-surface text-2xl font-bold tracking-wider">BeverageHub</h1>
                    <p className="text-on-surface-variant text-xs mt-1 lowercase tracking-normal">Your Personal Guide</p>
                </div>

                <div className="flex flex-col flex-grow">
                    <button
                        onClick={() => setActiveTab('bar')}
                        className={`flex items-center gap-4 py-4 px-6 text-left transition-all duration-300 ease-in-out border-l-4
                            ${activeTab === 'bar' ? 'text-primary bg-surface-container border-primary rounded-r-full' : 'text-on-surface-variant border-transparent hover:bg-surface-container hover:text-primary'}
                        `}
                    >
                        <span className="material-symbols-outlined" style={activeTab === 'bar' ? { fontVariationSettings: "'FILL' 1" } : {}}>local_bar</span>
                        Browse Beers
                    </button>

                    <button
                        onClick={() => setActiveTab('sommelier')}
                        className={`flex items-center gap-4 py-4 px-6 text-left transition-all duration-300 ease-in-out border-l-4 mt-2
                            ${activeTab === 'sommelier' ? 'text-primary bg-surface-container border-primary rounded-r-full' : 'text-on-surface-variant border-transparent hover:bg-surface-container hover:text-primary'}
                        `}
                    >
                        <span className="material-symbols-outlined" style={activeTab === 'sommelier' ? { fontVariationSettings: "'FILL' 1" } : {}}>chat_bubble</span>
                        AI Assistant
                    </button>

                    <button
                        onClick={() => navigate('/profile')}
                        className="flex items-center gap-4 py-4 px-6 text-left transition-all duration-300 ease-in-out border-l-4 mt-2 text-on-surface-variant border-transparent hover:bg-surface-container hover:text-primary"
                    >
                        <span className="material-symbols-outlined">person</span>
                        My Profile
                    </button>
                </div>

                <div className="px-6 mt-auto">
                    <button onClick={() => { localStorage.removeItem('profileName'); navigate('/'); }} className="w-full bg-surface-container border border-outline-variant text-on-surface-variant hover:text-white rounded-full py-3 px-4 font-bold transition-all duration-300">
                        Logout
                    </button>
                </div>
            </nav>

            {/* Mobile TopBar */}
            <header className="md:hidden fixed top-0 w-full z-50 flex justify-between items-center px-6 h-20 bg-surface-container-low/90 backdrop-blur-md text-on-surface shadow-sm border-b border-outline-variant/30">
                <div className="text-xl font-bold font-headline text-primary">BeverageHub</div>
                <div className="flex gap-4">
                    <button onClick={() => setActiveTab('bar')} className={`${activeTab === 'bar' ? 'text-primary' : 'text-on-surface-variant'}`}><span className="material-symbols-outlined">local_bar</span></button>
                    <button onClick={() => setActiveTab('sommelier')} className={`${activeTab === 'sommelier' ? 'text-primary' : 'text-on-surface-variant'}`}><span className="material-symbols-outlined">chat_bubble</span></button>
                    <button onClick={() => navigate('/profile')} className="text-on-surface-variant hover:text-primary transition-colors"><span className="material-symbols-outlined">person</span></button>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-grow md:ml-64 relative min-h-screen pt-20 md:pt-0 overflow-hidden w-full">
                {/* Background */}
                <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none bg-surface">
                    <div className="absolute inset-0 bg-gradient-to-br from-surface-container-low via-surface to-surface-container opacity-50"></div>
                    <div className="absolute inset-0 shadow-[inset_0_0_150px_rgba(46,74,66,0.08)]"></div>
                </div>

                <div className="relative z-10 w-full h-full p-6 md:p-12 flex flex-col">
                    <AnimatePresence mode="wait">

                        {/* ==================== THE BAR ==================== */}
                        {activeTab === 'bar' && (
                            <motion.div
                                key="bar"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                transition={{ duration: 0.4 }}
                                className="flex-grow flex flex-col h-full"
                            >
                                <div className="flex flex-col xl:flex-row justify-between items-start xl:items-end mb-8 gap-6 w-full">
                                    <div>
                                        <h2 className="font-headline text-5xl md:text-7xl text-primary tracking-wide mb-2" style={{ textShadow: "0 4px 20px rgba(139,26,16,0.1)" }}>{viewMode === 'foryou' ? 'For You' : viewMode === 'search' ? 'Search Results' : 'Browse Beers'}</h2>
                                        <p className="text-on-surface-variant text-lg max-w-md">
                                            {viewMode === 'history' ? "Drinks you've tried and rated." : viewMode === 'foryou' ? "Personalised picks based on your taste profile." : viewMode === 'search' ? `Showing results for "${searchQuery}"` : "Top picks from the collection."}
                                        </p>
                                    </div>
                                    <div className="flex flex-col items-end gap-4 w-full xl:w-auto">
                                        <form onSubmit={handleSearch} className="flex bg-surface-container-high rounded-full overflow-hidden shadow-lg border border-outline-variant/15 w-full md:w-80">
                                            <input
                                                type="text"
                                                placeholder="Search drinks..."
                                                value={searchQuery}
                                                onChange={(e) => setSearchQuery(e.target.value)}
                                                className="bg-transparent border-none outline-none text-on-surface px-6 py-3 font-body text-sm w-full focus:ring-0"
                                            />
                                            <button type="submit" className="px-5 text-primary hover:bg-surface-container-highest transition-colors flex items-center justify-center border-l border-outline-variant/15">
                                                <span className="material-symbols-outlined text-lg">search</span>
                                            </button>
                                        </form>
                                        <div className="bg-surface-container-high rounded-full p-1.5 flex flex-wrap items-center shadow-lg border border-outline-variant/15">
                                            <button
                                                onClick={() => setViewMode('history')}
                                                className={`rounded-full px-6 py-2.5 font-label text-sm uppercase tracking-widest transition-all ${viewMode === 'history' ? "bg-surface-container-highest text-primary shadow-md" : "text-on-surface-variant hover:text-on-surface"}`}
                                            >My Ratings</button>
                                            <button
                                                onClick={() => setViewMode('global')}
                                                className={`rounded-full px-6 py-2.5 font-label text-sm uppercase tracking-widest transition-all ${viewMode === 'global' ? "bg-surface-container-highest text-primary shadow-md" : "text-on-surface-variant hover:text-on-surface"}`}
                                            >Top Picks</button>

                                            {/* Dynamic Filter Section for "For You" */}
                                            <div className="flex items-center">
                                                <button
                                                    onClick={() => handleFetchRecommendations(recLimit)}
                                                    className={`rounded-full px-6 py-2.5 font-label text-sm uppercase tracking-widest transition-all flex items-center gap-1.5 ${viewMode === 'foryou' ? "bg-surface-container-highest text-primary shadow-md" : "text-on-surface-variant hover:text-on-surface"}`}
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
                                                        className="bg-transparent text-primary text-sm font-label outline-none border border-outline-variant/30 rounded-full px-2 py-1 ml-2 mr-2 appearance-none text-center cursor-pointer hover:bg-surface-container-highest transition-colors"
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

                                {/* Draggable Carousel */}
                                <div className="flex-grow relative overflow-hidden -mx-6 md:-mx-12 cursor-grab active:cursor-grabbing flex items-center" ref={sliderRef}>
                                    {recsLoading || isSearching ? (
                                        <div className="w-full flex flex-col items-center justify-center gap-4">
                                            <div className="w-12 h-12 border-4 border-outline-variant border-t-primary rounded-full animate-spin"></div>
                                            <p className="text-on-surface-variant uppercase tracking-widest text-sm">{isSearching ? "Searching..." : "Finding your perfect beers..."}</p>
                                        </div>
                                    ) : currentDrinks.length === 0 ? (
                                        <div className="w-full text-center text-outline-variant italic px-12 text-lg">
                                            {viewMode === 'search' ? "No drinks found for your search." : "You haven't rated anything yet. Please rate some drinks to get better preferences!"}
                                        </div>
                                    ) : (
                                        <motion.div
                                            drag="x"
                                            dragConstraints={sliderRef}
                                            className="flex gap-12 px-12 md:px-24 items-center pl-[20vw] pr-[20vw]"
                                        >
                                            {currentDrinks.map((drink, idx) => (
                                                <motion.div
                                                    key={`drink-${drink.id}-${idx}`}
                                                    whileHover={{ y: -15, scale: 1.02 }}
                                                    onClick={() => handleDrinkClick(drink)}
                                                    className="flex-shrink-0 w-64 md:w-[22rem] group cursor-pointer"
                                                >
                                                    <div className="relative h-[450px] flex flex-col items-center justify-end pb-4">
                                                        <div className="absolute inset-x-0 bottom-0 top-1/2 bg-primary/5 group-hover:bg-primary/10 blur-3xl rounded-full transition-colors duration-500 pointer-events-none"></div>

                                                        <div className="h-64 w-full flex items-center justify-center mb-6">
                                                            <img
                                                                draggable="false"
                                                                className="h-full w-48 object-cover rounded-xl shadow-xl border border-outline-variant/30 z-10 pointer-events-none group-hover:shadow-[0_0_40px_rgba(255,81,47,0.3)] transition-all duration-500"
                                                                src={getDrinkImage(drink.name)}
                                                                alt={decodeHTMLEntities(drink.name)}
                                                            />
                                                        </div>

                                                        <div className="text-center z-20 flex flex-col justify-start px-2 mt-2">
                                                            <span className="block font-headline text-primary text-2xl group-hover:text-primary-container transition-colors line-clamp-2" style={{ textShadow: "0 2px 10px rgba(0,0,0,1)" }}>
                                                                {decodeHTMLEntities(drink.name)}
                                                            </span>
                                                            {historyDrinks.some(hd => hd.id === drink.id) ? (
                                                                <div className="flex items-center justify-center gap-1 font-label text-on-surface-variant text-sm mt-2">
                                                                    <span className="material-symbols-outlined text-lg text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                                                                    <span className="text-secondary font-bold">{historyDrinks.find(hd => hd.id === drink.id).rating}</span>
                                                                    <span className="ml-1 text-xs opacity-60">(Rated)</span>
                                                                </div>
                                                            ) : (
                                                                <div className="flex items-center justify-center gap-1 font-label text-on-surface-variant text-sm mt-2" onClick={(e) => e.stopPropagation()}>
                                                                    {[1, 2, 3, 4, 5].map((star) => (
                                                                        <button
                                                                            key={star}
                                                                            onClick={() => handleDirectRate(drink, star)}
                                                                            className="hover:scale-125 transition-transform p-1"
                                                                        >
                                                                            <span className="material-symbols-outlined text-lg text-outline-variant hover:text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                                                                        </button>
                                                                    ))}
                                                                    <span className="ml-2 text-xs opacity-60">
                                                                        ({drink.rating ? `${drink.rating} / 5` : "New"})
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            ))}
                                        </motion.div>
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
                                className="flex gap-6 flex-grow h-[calc(100vh-10rem)]"
                            >
                                {/* Chat Panel */}
                                <aside className="flex-1 bg-surface-container-low/40 backdrop-blur-xl rounded-xl flex flex-col border border-outline-variant/20 overflow-hidden shadow-[0_20px_40px_rgba(0,0,0,0.4)]">
                                    <div className="p-5 border-b border-outline-variant/30 bg-surface-container-low/50 flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-full bg-surface-container-lowest flex items-center justify-center border border-outline-variant/50 shadow-inner overflow-hidden">
                                            <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuCwxFUs3aj-Ort-uRwsBp2z7QI1oAu6c3m654GZNBzB6n7MPwU6eraRReVvqZANYeB5TL28KEx9jcsh1Lwp4kHynLYso3iudjrPSIrtL567U05odow58qQlFwsOPxlFlu6mVRj-OwjIlsosyv6yKWDqHBzzt-HspvxtWoqOh0YKqf7IDIC0bk1C5j8sHWg5gjK9c5RR9p57D6i7xxEx3KWgA5wXqtQPoa_X-hZxCYV9aJnhEnEaXTiDJwUfekYJMlb9wiN5RcCrlU8" alt="Sommelier" className="w-full h-full object-cover" />
                                        </div>
                                        <div>
                                            <h3 className="font-headline text-lg text-on-surface">AI Assistant</h3>
                                            <p className="text-xs text-tertiary">Ask me anything</p>
                                        </div>
                                    </div>

                                    <div className="flex-1 overflow-y-auto p-6 space-y-6 flex flex-col hide-scrollbar">
                                        {messages.map((msg, idx) => (
                                            msg.author === 'user' ? (
                                                <div key={idx} className="self-end max-w-[85%]">
                                                    <div className="bg-surface-container-lowest text-on-surface p-4 rounded-t-xl rounded-bl-xl rounded-br-sm border border-outline-variant/20 shadow-sm">
                                                        <p className="font-body text-sm">{msg.text}</p>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div key={idx} className="self-start max-w-[90%]">
                                                    <div className="bg-surface-container-high text-on-surface-variant p-5 rounded-t-xl rounded-br-xl rounded-bl-sm border border-outline-variant/20 shadow-md">
                                                        <div className="font-body text-sm leading-relaxed">
                                                            <FormatMessage text={msg.text} />
                                                        </div>
                                                    </div>
                                                    <span className="text-[10px] text-stone-500 mt-1 block pl-1">AI Assistant</span>
                                                </div>
                                            )
                                        ))}
                                        <div ref={chatEndRef} />
                                    </div>

                                    <form onSubmit={handleChatSubmit} className="p-5 bg-surface-container-low/80 backdrop-blur-sm border-t border-outline-variant/30">
                                        <div className="bg-surface-container-lowest rounded-lg flex items-end p-2 border-b-2 border-outline focus-within:border-primary transition-all duration-300">
                                            <input
                                                type="text"
                                                value={chatInput}
                                                onChange={(e) => setChatInput(e.target.value)}
                                                className="w-full bg-transparent border-none text-on-surface text-sm focus:ring-0 py-2.5 px-3 placeholder:text-stone-600 font-body outline-none"
                                                placeholder="Ask about your tastes, a drink, or get a recommendation..."
                                            />
                                            <button type="submit" className="p-2 text-primary hover:text-primary-container transition-colors ml-2">
                                                <span className="material-symbols-outlined text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>send</span>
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
                                            className="w-80 shrink-0 hidden md:flex flex-col items-center justify-center group"
                                        >
                                            <div className="relative w-full h-[450px] flex flex-col items-center justify-end">
                                                <div className="absolute inset-0 bg-primary/5 group-hover:bg-primary/10 blur-3xl rounded-full transition-colors duration-500"></div>
                                                <img
                                                    draggable="false"
                                                    className="w-48 h-64 mx-auto object-cover rounded-xl shadow-xl border border-outline-variant/30 z-10 pointer-events-none"
                                                    src={getDrinkImage(generatedDrink.name)}
                                                    alt={decodeHTMLEntities(generatedDrink.name)}
                                                />
                                                <div className="text-center mt-6 z-20 w-full px-2">
                                                    <span className="block font-headline text-primary text-2xl group-hover:text-primary-container transition-colors line-clamp-2" style={{ textShadow: "0 2px 10px rgba(0,0,0,1)" }}>{decodeHTMLEntities(generatedDrink.name)}</span>
                                                    <span className="flex items-center justify-center gap-1 font-label text-on-surface-variant text-sm mt-1">
                                                        <span className="material-symbols-outlined text-sm text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                                                        {generatedDrink.rating ? `${generatedDrink.rating} / 5 Match` : "Recommended"}
                                                    </span>
                                                    <div className="mt-6 flex flex-col items-center">
                                                        <p className="text-xs text-on-surface-variant mb-2">Rate this drink to save it:</p>
                                                        <div className="flex gap-2 justify-center">
                                                            {[1, 2, 3, 4, 5].map(star => (
                                                                <button key={star} onClick={() => handleRate(star)} className="text-outline hover:text-secondary hover:scale-125 transition-all text-2xl">★</button>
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
                </div>

                {/* MODAL - Beautiful UI merged with JSON/API Metrics Data */}
                <AnimatePresence>
                    {selectedDrinkInfo && (
                        <motion.div
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="fixed inset-0 z-50 bg-surface-container-lowest/60 backdrop-blur-md flex items-center justify-center p-6"
                        >
                            <motion.div
                                initial={{ y: 50, scale: 0.9 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, scale: 0.9 }}
                                className="relative w-full max-w-5xl max-h-[90vh] overflow-hidden rounded-xl shadow-[0_40px_80px_rgba(0,0,0,0.6)] flex bg-surface-container-low"
                            >
                                {/* Left Side: Image */}
                                <div className="w-2/5 relative overflow-hidden flex-col hidden md:flex">
                                    <div className="absolute inset-0 z-0 bg-surface-container-highest">
                                        <img src={getDrinkImage(selectedDrinkInfo.name)} alt="" className="w-full h-full object-cover opacity-60 scale-110 filter blur-sm" />
                                        <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest via-transparent to-black/20"></div>
                                        <img src={getDrinkImage(selectedDrinkInfo.name)} alt="" className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[80%] h-[70%] object-cover rounded-2xl shadow-2xl border-4 border-surface z-10" />
                                    </div>
                                    <div className="relative z-20 mt-auto p-10 bg-surface-container-low/70 backdrop-blur-xl border-t border-outline-variant/30">
                                        <span className="text-primary text-xs uppercase tracking-[0.2em] font-bold">Drink Details</span>
                                        <h2 className="text-3xl font-headline leading-tight mt-1 line-clamp-2">{decodeHTMLEntities(selectedDrinkInfo.name)}</h2>
                                        <p className="text-on-surface-variant font-medium text-sm mt-1">From the collection</p>
                                    </div>
                                </div>

                                {/* Right Side: Metrics and Reviews */}
                                <div className="w-full md:w-3/5 overflow-y-auto p-8 md:p-12 bg-surface-container-low flex flex-col relative hide-scrollbar">
                                    <div className="flex justify-between items-start mb-8">
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="material-symbols-outlined text-primary text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>stars</span>
                                                <span className="text-primary-container uppercase text-xs tracking-widest font-bold">
                                                    {selectedDrinkInfo.isHistory ? "Personal Diary" : "Drink Details"}
                                                </span>
                                            </div>
                                            <h3 className="text-2xl font-headline text-primary">
                                                {selectedDrinkInfo.isHistory ? "Your Tasting Notes" : "Sommelier Analysis"}
                                            </h3>
                                        </div>
                                        <button onClick={() => setSelectedDrinkInfo(null)} className="material-symbols-outlined text-on-surface-variant hover:text-primary transition-colors p-2 rounded-full hover:bg-white/5">close</button>
                                    </div>

                                    {/* The 5 Metrics Grid */}
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
                                        {['overall', 'aroma', 'taste', 'appearance', 'palate'].map(metric => (
                                            <div key={metric} className="bg-surface-container-high p-4 rounded-lg border border-outline-variant/10 text-center">
                                                <span className="block text-primary text-2xl font-headline mb-1">
                                                    {selectedDrinkInfo.metrics?.[metric] != null ? Number(selectedDrinkInfo.metrics[metric]).toFixed(1) : "-"}
                                                </span>
                                                <span className="text-on-surface-variant font-label text-[10px] uppercase tracking-wider">{metric}</span>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Exact Review Text or LLM Summary */}
                                    <div className="space-y-4">
                                        <div className="flex items-center gap-4 text-on-surface-variant">
                                            <div className="h-px flex-1 bg-outline-variant/15"></div>
                                            <span className="font-headline italic text-lg">
                                                {selectedDrinkInfo.isHistory ? "What you wrote" : "Tasting Notes"}
                                            </span>
                                            <div className="h-px flex-1 bg-outline-variant/15"></div>
                                        </div>
                                        <div className="bg-surface-container-highest/30 p-8 rounded-lg border-l-4 border-primary-container shadow-inner">
                                            <p className="text-[#d8c3ae] leading-relaxed font-body text-base italic whitespace-pre-wrap">
                                                "{selectedDrinkInfo.reviewText || "No review data available."}"
                                            </p>
                                        </div>
                                    </div>

                                    {/* Footer */}
                                    <div className="mt-12 flex justify-end border-t border-outline-variant/10 pt-6">
                                        <button onClick={() => setSelectedDrinkInfo(null)} className="px-8 py-3 rounded-full font-headline text-sm bg-gradient-to-r from-primary to-primary-container text-on-primary font-bold shadow-md hover:opacity-90 transition-all">Close Details</button>
                                    </div>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>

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