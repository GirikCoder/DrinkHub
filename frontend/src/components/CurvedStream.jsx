import React from 'react';
import { motion } from 'framer-motion';

const CurvedStream = ({ side = 'left' }) => {
  const isLeft = side === 'left';
  // Top corner curving inwards then straight down exactly 150px inward.
  const pathD = isLeft 
    ? "M -50,-50 Q 150,50 150,300 L 150,1100" 
    : "M 350,-50 Q 150,50 150,300 L 150,1100";

  return (
    <div className={`absolute top-0 ${isLeft ? 'left-0' : 'right-0'} w-[300px] h-screen pointer-events-none z-10 overflow-hidden`}>
      {/* The Liquid Stream SVG */}
      <svg className="w-full h-full" viewBox="0 0 300 1000" preserveAspectRatio="none">
        <defs>
          <linearGradient id={`liquid-grad-${side}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffb874" stopOpacity="0" />
            <stop offset="5%" stopColor="#f59e0b" />
            <stop offset="50%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#b45309" stopOpacity="0.5" />
          </linearGradient>
        </defs>
        
        {/* Core solid flowing curve */}
        <path 
          d={pathD} 
          fill="none" 
          stroke={`url(#liquid-grad-${side})`} 
          strokeWidth="14" 
          strokeLinecap="round" 
          style={{ filter: "drop-shadow(0 0 15px rgba(245, 158, 11, 0.6))" }}
        />
        
        {/* Rapid flowing highlights (the actual physical pouring illusion) */}
        <motion.path 
          d={pathD} 
          fill="none" 
          stroke="#fde68a" 
          strokeWidth="6" 
          strokeLinecap="round"
          strokeDasharray="40 150"
          animate={{ strokeDashoffset: [0, -1000] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
          style={{ filter: "drop-shadow(0 0 10px #fde68a)" }}
        />
      </svg>
      
      {/* Intersection Splash Bubbles */}
      <div className={`absolute bottom-[10%] ${isLeft ? 'left-[130px]' : 'right-[130px]'} w-10 h-10`}>
        {[...Array(6)].map((_, i) => (
            <motion.div
                key={i}
                className="absolute bottom-0 w-2 h-2 rounded-full border border-yellow-300 shadow-[0_0_8px_#fde68a] bg-yellow-200/50"
                initial={{ y: 0, x: Math.random() * 40 - 20, opacity: 1, scale: 0.2 }}
                animate={{ y: -80 - Math.random() * 60, opacity: 0, scale: Math.random() * 2 + 0.5 }}
                transition={{ duration: 1 + Math.random(), repeat: Infinity, delay: Math.random() * 1.5, ease: "easeOut" }}
            />
        ))}
      </div>
    </div>
  );
};

export default CurvedStream;
