
import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Send, Plus, User, Search, MessageSquare, RefreshCw, Sparkles, Heart, Mic, Square } from 'lucide-react';
import type { Message, Car, ApiResponse, Tab, RawCarData } from './types';
import { getAiResponse } from './services/geminiService';
import ChatBubble from './components/ChatBubble';
import TypingIndicator from './components/TypingIndicator';
import VehicleDetailModal from './components/VehicleDetailModal';
import InquiryModal from './components/InquiryModal';
import SearchPage from './components/SearchPage';
import MyPage from './components/MyPage';
import RecommendPage from './components/RecommendPage';
import ChatSetup from './components/ChatSetup';


const tabs: { id: Tab; icon: React.ElementType; label: string }[] = [
  { id: 'recommend', icon: Sparkles, label: 'おすすめ' },
  { id: 'chat', icon: MessageSquare, label: 'AIチャット' },
  { id: 'search', icon: Search, label: '検索' },
  { id: 'my-page', icon: User, label: 'マイページ' },
];

interface TabBarProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

const TabBar: React.FC<TabBarProps> = ({ activeTab, onTabChange }) => {
  return (
    <nav className="fixed bottom-0 left-0 right-0 h-20 bg-surface/90 backdrop-blur-lg border-t border-accent/5 z-30 shadow-[0_-5px_20px_rgba(0,0,0,0.02)]">
      <div className="flex justify-around items-center h-full max-w-3xl mx-auto px-2 pb-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className="relative flex flex-col items-center justify-center gap-1.5 w-20 h-full text-center transition-colors duration-300 ease-in-out focus:outline-none rounded-xl"
              aria-current={isActive ? 'page' : undefined}
            >
              <div className={`relative p-1.5 rounded-full transition-all duration-300 ${isActive ? 'bg-primary/10 text-primary' : 'text-accent/40'}`}>
                  <tab.icon
                    size={22}
                    strokeWidth={isActive ? 2.5 : 2}
                  />
                  {isActive && (
                      <motion.div 
                        layoutId="activeTabIndicator"
                        className="absolute inset-0 border-2 border-primary rounded-full"
                        initial={false}
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      />
                  )}
              </div>
              <span className={`text-[10px] font-medium transition-colors duration-300 ${isActive ? 'text-primary' : 'text-accent/40'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

const FavoritesTutorialTooltip: React.FC<{ onClose: () => void }> = ({ onClose }) => (
    <motion.div
        className="fixed bottom-24 right-4 z-[100] w-72"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
    >
        <div className="bg-primary text-on-primary p-4 rounded-2xl shadow-xl relative">
            <div className="absolute -bottom-2 right-6 w-4 h-4 bg-primary transform rotate-45" />
            <div className="flex items-start gap-3">
                <Heart className="w-10 h-10 flex-shrink-0 text-on-primary" fill="currentColor" />
                <div>
                    <p className="font-bold">お気に入りに追加しました！</p>
                    <p className="text-sm mt-1 opacity-90">
                        追加した車両は「マイページ」タブからいつでも確認できます。
                    </p>
                </div>
            </div>
            <button onClick={onClose} className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1 rounded-full mt-3 float-right font-bold transition-colors">
                閉じる
            </button>
        </div>
    </motion.div>
);


const initialMessages: Message[] = [
  { id: 'initial-1', text: "こんにちは！あなたの専属カーコンシェルジュです。", sender: 'bot' },
  { 
    id: 'initial-2', 
    text: "どのような車をお探しですか？ご希望の条件やライフスタイルに合わせて提案します。", 
    sender: 'bot',
    quickReplies: ['50万円以下でおすすめの車種を教えて', '燃費の良い車を教えて', '人気のSUVランキング']
  },
];

const mapRawDataToCar = (rawData: RawCarData): Car => {
  return {
    id: rawData.global_key,
    name: `${rawData.maker_name} ${rawData.car_model_name}`,
    grade: rawData.grade1,
    year: parseInt(rawData.model_year, 10),
    mileage: rawData.mileage,
    price: Math.round(rawData.price / 10000), // convert to 万円
    imageUrl: rawData.photo_files?.[0] || 'https://picsum.photos/seed/placeholder/800/600',
    images: rawData.photo_files || [],
    description: rawData.information,
    specs: {
      engine: `${rawData.displacement}cc ${rawData.engine_type || ''}`.trim(),
      bodyType: rawData.body_type_name,
      transmission: rawData.mission_type_name,
    },
    features: rawData.equip_names || [],
    isFavorite: false,
    priceDropNotification: false,
  };
};

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedCar, setSelectedCar] = useState<Car | null>(null);
  const [inquiryCar, setInquiryCar] = useState<Car | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('recommend');
  const [showSetup, setShowSetup] = useState(false);
  const [showFavoritesTutorial, setShowFavoritesTutorial] = useState(false);
  
  const [chatHistory, setChatHistory] = useState<Message[][]>([]);
  const [favorites, setFavorites] = useState<Car[]>([]);
  const [browsingHistory, setBrowsingHistory] = useState<Car[]>([]);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [recommendedCars, setRecommendedCars] = useState<Car[]>([]);
  const [allCars, setAllCars] = useState<Car[]>([]);
  const [notificationSettings, setNotificationSettings] = useState({
      priceDrop: true,
      newArrivals: false,
      offers: true,
  });

  const chatEndRef = useRef<HTMLDivElement>(null);
  // Used to invalidate old requests when stopping or starting new ones.
  // If generationIdRef.current changes, any pending async operations should abort.
  const generationIdRef = useRef(0);

  useEffect(() => {
    const hasCompletedSetup = localStorage.getItem('hasCompletedSetup');
    if (!hasCompletedSetup) {
      setShowSetup(true);
    } else {
        fetchRecommendations();
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'chat') {
      // Scroll to bottom when messages change or loading state changes
      // Use setTimeout to ensure DOM has updated
      setTimeout(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [messages, isLoading, activeTab]);

  const fetchRecommendations = async (preferences?: { likes: string[], dislikes: string[] }) => {
      if(recommendedCars.length > 0 && !preferences) return;
      setIsLoading(true);
      
      try {
        const response = await fetch('/data_sample.json');
        const data: RawCarData[] = await response.json();
        
        let cars = data.map(mapRawDataToCar);
        setAllCars(cars);
        
        if (preferences) {
            const likes = new Set(preferences.likes);
            const dislikes = new Set(preferences.dislikes);
            
            cars = cars.sort((a, b) => {
                const aNameOnly = a.name.replace(a.grade, '').trim();
                const bNameOnly = b.name.replace(b.grade, '').trim();

                const aIsLiked = likes.has(aNameOnly);
                const bIsLiked = likes.has(bNameOnly);
                const aIsDisliked = dislikes.has(aNameOnly);
                const bIsDisliked = dislikes.has(bNameOnly);

                if (aIsLiked && !bIsLiked) return -1;
                if (!aIsLiked && bIsLiked) return 1;
                if (aIsDisliked && !bIsDisliked) return 1;
                if (!aIsDisliked && bIsDisliked) return -1;
                return 0;
            });
        }
        
        setRecommendedCars(cars);
      } catch (error) {
          console.error("Failed to load car data:", error);
      } finally {
          setIsLoading(false);
      }
  };
  
  const handleSetupComplete = (preferences: { likes: string[], dislikes: string[] }) => {
    setShowSetup(false);
    localStorage.setItem('hasCompletedSetup', 'true');
    fetchRecommendations(preferences);
  };

  const handleResetChat = () => {
    if (messages.length > initialMessages.length) {
      setChatHistory(prevHistory => [messages, ...prevHistory]);
    }
    setMessages(initialMessages);
    setIsLoading(false);
    generationIdRef.current += 1; // Invalidate any ongoing generation
  };

  const handleStopGeneration = () => {
    generationIdRef.current += 1; // Invalidate current process
    setIsLoading(false);
    setMessages(prev => [
        ...prev, 
        { 
            id: `stop-${Date.now()}`, 
            text: "停止しました。",
            sender: 'bot' 
        }
    ]);
  };

  const sendMessageToAi = async (text: string, currentMessages: Message[], carData: Car[]) => {
      const currentGenerationId = generationIdRef.current + 1;
      generationIdRef.current = currentGenerationId;
      
      setIsLoading(true);

      try {
        const history = currentMessages
          .filter(msg => msg.text && msg.text.trim())
          .map(msg => ({
            role: msg.sender === 'user' ? 'user' : 'model',
            parts: [{ text: msg.text! }],
          }));

        // We check generationId after await to ensure we haven't been stopped/replaced
        const apiResponse: ApiResponse = await getAiResponse(text, history, carData);
        
        if (generationIdRef.current !== currentGenerationId) return; // Stopped or new request started

        // Still loading UI state for the typing effect
        
        const botMessages: Message[] = [];
        let messageCounter = 0;
        
        const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

        if (apiResponse.graphData) {
            botMessages.push({
                id: `${Date.now()}-bot-graph-${messageCounter++}`,
                sender: 'bot',
                graphData: apiResponse.graphData,
            });
        }
        
        if (apiResponse.prosConsData) {
            botMessages.push({
                id: `${Date.now()}-bot-proscons-${messageCounter++}`,
                sender: 'bot',
                prosConsData: apiResponse.prosConsData,
            });
        }

        if (apiResponse.comparisonData) {
            botMessages.push({
                id: `${Date.now()}-bot-comparison-${messageCounter++}`,
                sender: 'bot',
                comparisonData: apiResponse.comparisonData,
            });
        }

        if (apiResponse.message) {
            const messageBlocks = apiResponse.message.split('\n\n').filter(block => block.trim() !== '');

            for (const block of messageBlocks) {
                const lines = block.trim().split('\n');
                const isTable = lines.length > 1 && lines[1].includes('---') && lines[0].includes('|');

                if (isTable) {
                    const parseRow = (row: string): string[] => row.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim());
                    const header = parseRow(lines[0]);
                    const rows = lines.slice(2).map(parseRow).filter(row => row.length > 1 || (row[0] && row[0] !== ''));
                    
                    botMessages.push({
                         id: `${Date.now()}-bot-table-${messageCounter++}`,
                         sender: 'bot',
                         tableData: { header, rows }
                    });
                } else {
                    botMessages.push({
                        id: `${Date.now()}-bot-text-${messageCounter++}`,
                        sender: 'bot',
                        text: block.trim()
                    });
                }
            }
        }
        
        if (apiResponse.cars && apiResponse.cars.length > 0) {
            botMessages.push({
                id: `${Date.now()}-bot-cars-${messageCounter++}`,
                sender: 'bot',
                cars: apiResponse.cars.map(c => ({...c, isFavorite: favorites.some(fav => fav.id === c.id)})),
            });
        }

        if (apiResponse.quickReplies && apiResponse.quickReplies.length > 0) {
            if (botMessages.length > 0) {
                const lastMessage = botMessages[botMessages.length - 1];
                if (!lastMessage.cars) {
                    lastMessage.quickReplies = apiResponse.quickReplies;
                } else {
                     botMessages.push({
                        id: `${Date.now()}-bot-qr-${messageCounter++}`,
                        sender: 'bot',
                        text: '', 
                        quickReplies: apiResponse.quickReplies,
                    });
                }
            } else {
                botMessages.push({
                    id: `${Date.now()}-bot-qr-${messageCounter++}`,
                    sender: 'bot',
                    text: '',
                    quickReplies: apiResponse.quickReplies,
                });
            }
        }

        // Simulate typing/processing by adding messages one by one
        for (const botMessage of botMessages) {
            if (generationIdRef.current !== currentGenerationId) break; // Stopped or replaced
            setMessages(prev => [...prev, botMessage]);
            await sleep(800);
        }

      } catch (error) {
        if (generationIdRef.current !== currentGenerationId) return; // Ignore error if stopped/replaced
        console.error("Failed to get AI response:", error);
        const errorMessage: Message = {
          id: `${Date.now()}-error`,
          text: "申し訳ありません、エラーが発生しました。もう一度お試しください。",
          sender: 'bot'
        };
        setMessages(prev => [...prev, errorMessage]);
      } finally {
        // Only turn off loading if we are still the active generation
        if (generationIdRef.current === currentGenerationId) {
            setIsLoading(false);
        }
      }
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || isLoading) return;

    const userMessage: Message = { id: Date.now().toString(), text: userInput, sender: 'user' };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    const textToSend = userInput;
    setUserInput('');
    await sendMessageToAi(textToSend, newMessages, allCars);
  };
  
  const handleRequestMoreCars = async () => {
    if (isLoading) return;
    const text = "もっと他の車も提案してください";
    const userMessage: Message = { id: Date.now().toString(), text, sender: 'user' };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    await sendMessageToAi(text, newMessages, allCars);
  };

  const handleQuickReplyClick = (replyText: string, messageId: string) => {
    // Do not send immediately. Populate input field.
    if (isLoading) return;
    setUserInput(replyText);
    // Optional: Focus input if we had a ref to it, but state update is usually enough
  };

  const handleToggleFavorite = (carToToggle: Car) => {
      const isFavorited = favorites.some(c => c.id === carToToggle.id);
       if (!isFavorited) {
        const hasViewed = localStorage.getItem('hasViewedFavoritesTutorial');
        if (!hasViewed) {
          setShowFavoritesTutorial(true);
          localStorage.setItem('hasViewedFavoritesTutorial', 'true');
        }
      }

      setFavorites(prev => {
          if (isFavorited) {
              return prev.filter(c => c.id !== carToToggle.id);
          } else {
              return [...prev, { ...carToToggle, isFavorite: true }];
          }
      });

      setMessages(prevMessages =>
        prevMessages.map(msg => {
            if (msg.cars) {
                return {
                    ...msg,
                    cars: msg.cars.map(car =>
                        car.id === carToToggle.id ? { ...car, isFavorite: !isFavorited } : car
                    ),
                };
            }
            return msg;
        })
      );
      
      if (selectedCar?.id === carToToggle.id) {
          setSelectedCar(prev => prev ? {...prev, isFavorite: !prev.isFavorite} : null);
      }
  };

  const handleTogglePriceDropNotification = (carToToggle: Car) => {
    const updatedCar = { ...carToToggle, priceDropNotification: !carToToggle.priceDropNotification };
    if (selectedCar?.id === carToToggle.id) {
      setSelectedCar(updatedCar);
    }
  };

  const handleCarSelect = (car: Car) => {
    setSelectedCar({...car, isFavorite: favorites.some(fav => fav.id === car.id)});
    if (!browsingHistory.some(bh => bh.id === car.id)) {
        setBrowsingHistory(prev => [car, ...prev]);
    }
  };

  const handleOpenInquiry = (car: Car) => {
    setInquiryCar(car);
    setSelectedCar(null);
  };
  
  const handleSwipe = (car: Car, direction: 'right' | 'left') => {
      setRecommendedCars(prev => prev.filter(c => c.id !== car.id));
      if(direction === 'right' && !favorites.some(fav => fav.id === car.id)) {
          handleToggleFavorite(car);
      }
  };
  
  const handleSearch = (query: string) => {
      if (!searchHistory.includes(query)) {
          setSearchHistory(prev => [query, ...prev]);
      }
  };

  const renderActiveTabContent = () => {
    switch (activeTab) {
      case 'chat':
        return (
          <motion.div key="chat" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{duration: 0.2}} className="flex flex-col h-full bg-gradient-to-b from-base to-[#EFF6FF] relative">
             <div className="p-4 flex justify-between items-center sticky top-0 z-20 bg-base/80 backdrop-blur-md border-b border-accent/5">
                <div className="flex items-center gap-2">
                    <div className="w-2 h-8 bg-primary rounded-full"></div>
                    <h2 className="font-display font-bold text-xl text-accent">AI Assistant</h2>
                </div>
                <button onClick={handleResetChat} title="チャットをリセット" className="p-2 rounded-full text-accent/60 hover:bg-accent/5 hover:text-accent transition-colors">
                    <RefreshCw size={18} />
                </button>
             </div>
            <div className="flex-1 overflow-y-auto relative scroll-smooth">
                {/* Messages container - Removed justify-end to align items to top */}
                <div className="min-h-full flex flex-col pb-24 px-4 pt-4">
                    {messages.map((msg) => <ChatBubble key={msg.id} message={msg} onQuickReplyClick={handleQuickReplyClick} onCarSelect={handleCarSelect} onRequestMoreCars={handleRequestMoreCars} />)}
                    {isLoading && <TypingIndicator />}
                    <div ref={chatEndRef} />
                </div>
            </div>
            
            {/* Floating Input Area */}
            <div className="absolute bottom-4 left-4 right-4 z-20">
              <form onSubmit={handleSendMessage} className="flex items-center gap-2 glass-effect p-2 pl-5 rounded-[28px] shadow-[0_8px_32px_rgba(0,0,0,0.1)] border border-white/60 backdrop-blur-xl bg-white/60 transition-all duration-300 focus-within:shadow-[0_12px_40px_rgba(0,122,255,0.15)] focus-within:border-primary/30 focus-within:bg-white/80">
                <input 
                    type="text" 
                    value={userInput} 
                    onChange={(e) => setUserInput(e.target.value)} 
                    placeholder="メッセージを入力..." 
                    className="flex-1 bg-transparent text-accent focus:outline-none placeholder:text-accent/30 text-[15px] py-2" 
                    disabled={isLoading} 
                />
                <button type="button" className="p-2 text-accent/40 hover:text-primary transition-colors rounded-full hover:bg-primary/10">
                    <Mic size={22} />
                </button>
                <button 
                    type={isLoading ? "button" : "submit"}
                    onClick={isLoading ? handleStopGeneration : undefined}
                    disabled={!isLoading && !userInput.trim()} 
                    className={`w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 ${isLoading ? 'bg-accent text-white hover:bg-accent/90' : 'bg-gradient-to-tr from-primary to-secondary text-on-primary hover:shadow-lg hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed'}`}
                >
                    {isLoading ? (
                        <Square size={16} fill="currentColor" />
                    ) : (
                        <Send size={18} className={userInput.trim() ? "ml-0.5" : ""} />
                    )}
                </button>
              </form>
            </div>
          </motion.div>
        );
      case 'search':
        return <SearchPage allCars={allCars} onCarSelect={handleCarSelect} onSearch={handleSearch} />;
      case 'my-page':
          return <MyPage 
            favorites={favorites}
            chatHistory={chatHistory}
            browsingHistory={browsingHistory}
            searchHistory={searchHistory}
            notificationSettings={notificationSettings}
            onNotificationChange={setNotificationSettings}
            onCarSelect={handleCarSelect}
            />;
      case 'recommend':
          return <RecommendPage cars={recommendedCars} onSwipe={handleSwipe} isLoading={isLoading} onCarSelect={handleCarSelect} onInquiryClick={handleOpenInquiry} />;
      default:
        return null;
    }
  };

  return (
    <div className="bg-base min-h-dvh h-dvh text-accent font-sans flex flex-col overflow-hidden">
      <main className="flex-1 overflow-y-auto pb-20 pt-safe-top relative">
        <AnimatePresence mode="wait">
          {renderActiveTabContent()}
        </AnimatePresence>
      </main>

      <TabBar activeTab={activeTab} onTabChange={setActiveTab} />
      
      <AnimatePresence>
        {selectedCar && (
            <VehicleDetailModal
              car={selectedCar}
              onClose={() => setSelectedCar(null)}
              onInquiryClick={handleOpenInquiry}
              onToggleFavorite={handleToggleFavorite}
              onTogglePriceDropNotification={handleTogglePriceDropNotification}
            />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {inquiryCar && (
            <InquiryModal car={inquiryCar} onClose={() => setInquiryCar(null)} />
        )}
      </AnimatePresence>

       <AnimatePresence>
        {showFavoritesTutorial && <FavoritesTutorialTooltip onClose={() => setShowFavoritesTutorial(false)} />}
      </AnimatePresence>
      
      <AnimatePresence>
        {showSetup && <ChatSetup onSetupComplete={handleSetupComplete} />}
      </AnimatePresence>
    </div>
  );
};

export default App;
