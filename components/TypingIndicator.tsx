
import React from 'react';
import { motion } from 'framer-motion';
import { Bot } from 'lucide-react';

const TypingIndicator: React.FC = () => {
  return (
    <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9 }}
        transition={{ duration: 0.3 }}
        className="flex items-end gap-3 px-0 mb-6 self-start"
    >
        <div className="flex-shrink-0 w-9 h-9 rounded-full bg-gradient-to-br from-white to-blue-50 border border-white shadow-md flex items-center justify-center relative z-10 overflow-hidden">
            <Bot size={18} className="text-primary relative z-10" />
            <div className="absolute inset-0 bg-primary/5 z-0" />
        </div>
        <div className="bg-white/70 backdrop-blur-xl border border-white/60 shadow-[0_4px_20px_rgba(0,0,0,0.03)] px-4 py-3 rounded-2xl rounded-tl-sm flex items-center gap-1.5 h-[44px]">
            {[0, 1, 2].map((i) => (
                <motion.div
                    key={i}
                    className="w-1.5 h-1.5 bg-primary rounded-full"
                    animate={{
                        y: [0, -5, 0],
                        opacity: [0.4, 1, 0.4],
                        scale: [1, 1.2, 1]
                    }}
                    transition={{
                        duration: 0.8,
                        repeat: Infinity,
                        ease: "easeInOut",
                        delay: i * 0.15
                    }}
                />
            ))}
        </div>
    </motion.div>
  );
};

export default TypingIndicator;
