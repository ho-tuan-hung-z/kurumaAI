

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, X, LoaderCircle, Sparkles, Check } from 'lucide-react';

interface ChatSetupProps {
  onSetupComplete: (preferences: { likes: string[]; dislikes: string[] }) => void;
}

const sampleCars = [
  { name: 'トヨタ プリウス', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/53/Toyota_Prius_ZVW51_A_Premium_2WD_201801.jpg/1024px-Toyota_Prius_ZVW51_A_Premium_2WD_201801.jpg' },
  { name: 'ホンダ N-BOX', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Honda_N-BOX_Custom_L_Turbo_Style%2B_Black_%286BA-JF3%29_front.jpg/1024px-Honda_N-BOX_Custom_L_Turbo_Style%2B_Black_%286BA-JF3%29_front.jpg' },
  { name: '日産 セレナ', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Nissan_Serena_e-Power_Highway_Star_V_%286AA-GFC28%29_front.jpg/1024px-Nissan_Serena_e-Power_Highway_Star_V_%286AA-GFC28%29_front.jpg' },
  { name: 'マツダ CX-5', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/2018_Mazda_CX-5_2.0_facelift_%28front%29.jpg/1024px-2018_Mazda_CX-5_2.0_facelift_%28front%29.jpg' },
  { name: 'スズキ ジムニー', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/2018_Suzuki_Jimny_1.5_front.jpg/1024px-2018_Suzuki_Jimny_1.5_front.jpg' },
];


const SetupCard: React.FC<{ car: { name: string; imageUrl: string } }> = ({ car }) => {
  return (
    <div className="bg-surface rounded-card overflow-hidden shadow-lg w-full h-full">
      <img src={car.imageUrl} alt={car.name} className="w-full h-2/3 object-cover" />
      <div className="p-4 flex items-center justify-center h-1/3">
        <h3 className="font-display text-xl font-bold text-accent text-center">{car.name}</h3>
      </div>
    </div>
  );
};

const ChatSetup: React.FC<ChatSetupProps> = ({ onSetupComplete }) => {
  const [step, setStep] = useState(0);
  const [preferences, setPreferences] = useState<{ likes: string[]; dislikes: string[] }>({ likes: [], dislikes: [] });
  const [exitDirection, setExitDirection] = useState(0);
  const [status, setStatus] = useState<'selecting' | 'loading' | 'done'>('selecting');

  const handleChoice = (choice: 'like' | 'dislike') => {
    const car = sampleCars[step];
    if (choice === 'like') {
      setPreferences(prev => ({ ...prev, likes: [...prev.likes, car.name] }));
      setExitDirection(1);
    } else {
      setPreferences(prev => ({ ...prev, dislikes: [...prev.dislikes, car.name] }));
      setExitDirection(-1);
    }
  };
  
  useEffect(() => {
    if(exitDirection !== 0) {
        const timer = setTimeout(() => {
            if (step < sampleCars.length - 1) {
                setStep(prev => prev + 1);
            } else {
                setStatus('loading');
            }
            setExitDirection(0);
        }, 300);
        return () => clearTimeout(timer);
    }
  }, [exitDirection, step]);

  useEffect(() => {
    if (status === 'loading') {
      const timer = setTimeout(() => {
        setStatus('done');
      }, 1500);
      return () => clearTimeout(timer);
    }
    if (status === 'done') {
        const timer = setTimeout(() => {
            onSetupComplete(preferences);
        }, 1200);
        return () => clearTimeout(timer);
    }
  }, [status, onSetupComplete, preferences]);
  
  const progress = (step / sampleCars.length) * 100;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 z-[100] flex flex-col items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ duration: 0.4, ease: [0.25, 1, 0.5, 1] }}
        className="w-full max-w-sm rounded-modal bg-surface border border-accent/10 p-8 text-center flex flex-col items-center shadow-lg"
      >
        <AnimatePresence mode="wait">
        {status === 'selecting' && (
            <motion.div
                key="selecting"
                initial={{opacity: 0}}
                animate={{opacity: 1}}
                exit={{opacity: 0}}
            >
                <div className="w-16 h-16 rounded-full bg-primary/20 border-2 border-primary flex items-center justify-center mb-4">
                  <Sparkles size={32} className="text-primary" />
                </div>
                <h2 className="font-display text-2xl font-bold mb-2 text-accent">AI Car Navigator</h2>
                <p className="text-accent/70 leading-relaxed mb-6">
                    あなたの好みを学習させて、<br/>ぴったりの一台を見つけましょう。
                </p>

                <div className="w-full max-w-[250px] h-[320px] relative mb-6">
                    <AnimatePresence custom={exitDirection}>
                        <motion.div
                            key={step}
                            custom={exitDirection}
                            variants={{
                                enter: { opacity: 1, scale: 1, x: 0 },
                                exit: (direction) => ({ opacity: 0, scale: 0.8, x: direction * 200 }),
                            }}
                            initial="enter"
                            animate="enter"
                            exit="exit"
                            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                            className="absolute inset-0"
                        >
                            <SetupCard car={sampleCars[step]} />
                        </motion.div>
                    </AnimatePresence>
                </div>
                
                 <div className="w-full h-2 bg-accent/10 rounded-full mb-6 overflow-hidden">
                    <motion.div
                        className="h-full bg-primary"
                        initial={{width: 0}}
                        animate={{width: `${progress}%`}}
                    />
                </div>

                <div className="flex gap-8 justify-center">
                    <button onClick={() => handleChoice('dislike')} className="w-20 h-20 rounded-full bg-surface flex items-center justify-center text-error shadow-custom hover:scale-105 active:scale-95 transition-transform"><X size={40} strokeWidth={2.5} /></button>
                    <button onClick={() => handleChoice('like')} className="w-20 h-20 rounded-full bg-success/20 flex items-center justify-center text-success shadow-custom hover:scale-105 active:scale-95 transition-transform"><Heart size={40} fill="currentColor" /></button>
                </div>
            </motion.div>
        )}
        {status === 'loading' && (
            <motion.div key="loading" initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}} className="flex flex-col items-center justify-center h-[520px]">
                <LoaderCircle className="text-primary animate-spin" size={48} />
                <p className="mt-4 text-accent/80 font-bold">あなたの好みを学習中...</p>
            </motion.div>
        )}
        {status === 'done' && (
             <motion.div key="done" initial={{opacity: 0, scale: 0.8}} animate={{opacity: 1, scale: 1}} exit={{opacity: 0}} className="flex flex-col items-center justify-center h-[520px]">
                <div className="w-24 h-24 rounded-full bg-success/20 flex items-center justify-center">
                    <Check size={60} className="text-success" />
                </div>
                <h3 className="font-heading text-2xl font-bold mt-6 text-accent">学習が完了しました</h3>
                <p className="text-accent/70 mt-2">あなただけのおすすめを準備します。</p>
            </motion.div>
        )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
};

export default ChatSetup;
