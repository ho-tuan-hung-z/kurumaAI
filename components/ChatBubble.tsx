
import React from 'react';
import { motion } from 'framer-motion';
import { Bot, Check, X, Sparkles, TrendingUp } from 'lucide-react';
import type { Message, Car, GraphData, ProsConsData, ComparisonData } from '../types';
import CarCarousel from './CarCarousel';

interface ChatBubbleProps {
  message: Message;
  onQuickReplyClick: (replyText: string, messageId: string) => void;
  onCarSelect: (car: Car) => void;
  onRequestMoreCars: () => void;
}

const renderMarkdownContent = (text: string) => {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={index} className="font-bold text-primary-700">{part.slice(2, -2)}</strong>;
        }
        return part;
      })}
    </>
  );
};

const BarChart: React.FC<{ data: GraphData }> = ({ data }) => {
  const maxValue = data.items.reduce((max, item) => Math.max(max, item.value), 0);

  return (
    <div className="bg-white/80 backdrop-blur-lg rounded-2xl p-5 border border-white/60 shadow-sm my-3 w-full">
      <div className="flex items-center gap-2 mb-4">
        <div className="p-1.5 bg-primary/10 rounded-full text-primary shadow-sm">
            <TrendingUp size={16} />
        </div>
        <h4 className="font-bold text-sm text-accent">{data.title}</h4>
      </div>
      <div className="space-y-4">
        {data.items.map((item, index) => (
          <div key={index} className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-accent/80">
                <span className="truncate pr-2">{item.label}</span>
                <span className="font-mono text-primary font-bold">{item.value.toLocaleString()} <span className="text-[10px] text-accent/50 font-normal">{data.unit}</span></span>
            </div>
            <div className="bg-surface rounded-full h-2 overflow-hidden relative">
              <motion.div
                className="bg-gradient-to-r from-primary to-secondary h-full rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${(item.value / maxValue) * 100}%` }}
                transition={{ duration: 0.8, type: 'spring', stiffness: 100, delay: 0.1 * index }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const TableRenderer: React.FC<{ data: { header: string[]; rows: string[][] } }> = ({ data }) => {
    const { header, rows } = data;
    return (
        <div className="overflow-hidden rounded-2xl border border-white/60 bg-white/80 backdrop-blur-lg shadow-sm my-3 w-full">
            <div className="overflow-x-auto">
                <table className="min-w-full text-sm text-left">
                    <thead className="bg-primary/5 text-accent/80 border-b border-white/40">
                        <tr>
                            {header.map((cell, idx) => (
                                <th key={idx} className="px-4 py-3 font-bold whitespace-nowrap text-xs uppercase tracking-wider text-primary/80">
                                    {renderMarkdownContent(cell)}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/40">
                        {rows.map((row, rowIdx) => (
                            <tr key={rowIdx} className="hover:bg-white/40 transition-colors last:border-0">
                                {row.map((cell, cellIdx) => (
                                    <td key={cellIdx} className="px-4 py-3 text-accent/90 text-xs font-medium">
                                        {renderMarkdownContent(cell)}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const ProsConsViewer: React.FC<{ data: ProsConsData }> = ({ data }) => (
    <div className="w-full my-3">
        <h4 className="font-bold text-sm text-accent mb-3 flex items-center gap-2 pl-1">
            <Sparkles size={16} className="text-yellow-500" fill="currentColor" />
            {data.title}
        </h4>
        <div className="grid grid-cols-1 gap-2.5">
            <div className="bg-white/80 backdrop-blur-xl rounded-2xl p-4 border border-success/20 shadow-sm relative overflow-hidden">
                 <div className="absolute top-0 right-0 w-12 h-12 bg-success/10 rounded-bl-3xl -mr-4 -mt-4" />
                <h5 className="font-bold text-success text-[11px] flex items-center gap-1.5 mb-3 uppercase tracking-wider">
                    <div className="w-5 h-5 flex items-center justify-center bg-success/10 rounded-full"><Check size={12} strokeWidth={3} /></div>
                    Good
                </h5>
                <ul className="space-y-2">
                    {data.pros.map((pro, i) => (
                        <li key={`pro-${i}`} className="text-xs text-accent/80 flex items-start gap-2 leading-relaxed">
                            <span className="w-1 h-1 bg-success/50 rounded-full mt-2 flex-shrink-0"/>
                            {pro}
                        </li>
                    ))}
                </ul>
            </div>
            <div className="bg-white/80 backdrop-blur-xl rounded-2xl p-4 border border-error/20 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-12 h-12 bg-error/10 rounded-bl-3xl -mr-4 -mt-4" />
                <h5 className="font-bold text-error text-[11px] flex items-center gap-1.5 mb-3 uppercase tracking-wider">
                     <div className="w-5 h-5 flex items-center justify-center bg-error/10 rounded-full"><X size={12} strokeWidth={3} /></div>
                    Bad
                </h5>
                <ul className="space-y-2">
                    {data.cons.map((con, i) => (
                        <li key={`con-${i}`} className="text-xs text-accent/80 flex items-start gap-2 leading-relaxed">
                            <span className="w-1 h-1 bg-error/50 rounded-full mt-2 flex-shrink-0"/>
                            {con}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    </div>
);

const ComparisonViewer: React.FC<{ data: ComparisonData }> = ({ data }) => {
    const [carA, carB] = data.cars;
    return (
        <div className="bg-white/80 backdrop-blur-lg rounded-2xl border border-white/60 shadow-sm overflow-hidden my-3 w-full">
            <div className="p-3 bg-white/40 border-b border-white/40 flex justify-center">
                 <h4 className="font-bold text-[10px] text-accent/60 uppercase tracking-widest bg-white/60 px-3 py-1 rounded-full shadow-sm border border-white/50">{data.title}</h4>
            </div>
            <div className="grid grid-cols-2 divide-x divide-white/40">
                 {/* Headers */}
                <div className="p-3 text-center bg-gradient-to-b from-white/40 to-transparent">
                    <div className="relative rounded-lg overflow-hidden mb-2 shadow-sm aspect-[16/10] bg-gray-100">
                        <img src={carA.imageUrl} alt={carA.name} className="w-full h-full object-cover"/>
                    </div>
                    <p className="font-bold text-[10px] sm:text-xs text-accent line-clamp-2 leading-tight">{carA.name}</p>
                </div>
                <div className="p-3 text-center bg-gradient-to-b from-white/40 to-transparent">
                    <div className="relative rounded-lg overflow-hidden mb-2 shadow-sm aspect-[16/10] bg-gray-100">
                         <img src={carB.imageUrl} alt={carB.name} className="w-full h-full object-cover"/>
                    </div>
                    <p className="font-bold text-[10px] sm:text-xs text-accent line-clamp-2 leading-tight">{carB.name}</p>
                </div>
            </div>
            
            <div className="divide-y divide-white/40 text-xs">
                {data.features.map((item, i) => (
                    <div key={i} className="grid grid-cols-2 divide-x divide-white/40 relative group">
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none mt-0.5">
                            <span className="bg-white/95 backdrop-blur-md px-2 py-0.5 rounded-full text-[9px] font-bold text-accent/60 shadow-sm border border-white/60 z-10">
                                {item.feature}
                            </span>
                        </div>
                        <div className="p-3 text-center text-accent/80 pt-5 pb-3 group-hover:bg-white/30 transition-colors">{item.values[0]}</div>
                        <div className="p-3 text-center text-accent/80 pt-5 pb-3 group-hover:bg-white/30 transition-colors">{item.values[1]}</div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const QuickReplyChips: React.FC<{ replies: string[], onClick: (reply: string) => void }> = ({ replies, onClick }) => (
    <motion.div 
        className="flex overflow-x-auto gap-2 py-3 px-1 no-scrollbar w-full"
        style={{ maskImage: 'linear-gradient(to right, transparent, black 10px, black 90%, transparent)' }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
    >
        {replies.map((reply, idx) => (
            <motion.button
                key={`${reply}-${idx}`}
                onClick={() => onClick(reply)}
                className="flex-shrink-0 px-4 py-2 text-xs font-bold rounded-full bg-white/90 border border-primary/10 text-primary shadow-sm hover:bg-primary hover:text-white hover:border-primary hover:shadow-md transition-all duration-300 whitespace-nowrap active:scale-95 backdrop-blur-md"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.95 }}
            >
                {reply}
            </motion.button>
        ))}
    </motion.div>
);

const ChatBubble: React.FC<ChatBubbleProps> = ({ message, onQuickReplyClick, onCarSelect, onRequestMoreCars }) => {
  const isBot = message.sender === 'bot';

  const bubbleVariants = {
    hidden: { opacity: 0, y: 10, scale: 0.98 },
    visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.4, type: 'spring' as const } },
  };

  if (isBot && message.cars && message.cars.length > 0) {
    return (
      <motion.div
        variants={bubbleVariants}
        initial="hidden"
        animate="visible"
        className="w-full my-4"
      >
        <CarCarousel cars={message.cars} onCarSelect={onCarSelect} onRequestMoreCars={onRequestMoreCars} />
        {/* Quick replies for car results usually go after carousel */}
        {message.quickReplies && message.quickReplies.length > 0 && (
             <div className="mt-2 px-2">
                <QuickReplyChips 
                    replies={message.quickReplies} 
                    onClick={(reply) => onQuickReplyClick(reply, message.id)}
                />
            </div>
        )}
      </motion.div>
    );
  }

  const hasContent = message.graphData || message.tableData || message.text || message.prosConsData || message.comparisonData;

  // User Message
  if (!isBot) {
    return (
       <motion.div
        variants={bubbleVariants}
        initial="hidden"
        animate="visible"
        className="flex justify-end mb-6 px-0"
      >
        <div className="max-w-[85%] md:max-w-[70%] bg-gradient-to-br from-primary to-[#4A47D4] text-white rounded-2xl rounded-tr-sm shadow-lg shadow-primary/20 px-5 py-3.5 text-sm leading-relaxed selection:bg-white/30 border border-white/10">
            {message.text}
        </div>
      </motion.div>
    );
  }

  // Bot Message
  return (
    <motion.div
      variants={bubbleVariants}
      initial="hidden"
      animate="visible"
      className="flex flex-col items-start mb-6 px-0 max-w-full"
    >
        <div className="flex items-end gap-3 max-w-full lg:max-w-[90%]">
            <div className="flex-shrink-0 w-9 h-9 rounded-full bg-gradient-to-br from-white to-blue-50 border border-white shadow-md flex items-center justify-center relative z-10 overflow-hidden">
                <Bot size={18} className="text-primary relative z-10" />
                <div className="absolute inset-0 bg-primary/5 z-0" />
            </div>
            
            <div className="flex flex-col gap-1 min-w-0 w-full">
                {hasContent && (
                    <div className={`
                        px-5 py-4 rounded-2xl rounded-tl-sm
                        bg-white/80 backdrop-blur-xl border border-white/60 shadow-[0_2px_15px_rgba(0,0,0,0.04)]
                        text-accent text-sm leading-relaxed w-full overflow-hidden
                        relative group
                    `}>
                        {message.text && (
                            <div className="whitespace-pre-wrap prose prose-sm max-w-none prose-p:text-accent/90 prose-headings:text-accent prose-strong:text-primary-700 prose-strong:font-bold prose-a:text-primary">
                                {renderMarkdownContent(message.text)}
                            </div>
                        )}
                        {message.graphData && <BarChart data={message.graphData} />}
                        {message.tableData && <TableRenderer data={message.tableData} />}
                        {message.prosConsData && <ProsConsViewer data={message.prosConsData} />}
                        {message.comparisonData && <ComparisonViewer data={message.comparisonData} />}
                    </div>
                )}
            </div>
        </div>

        {/* Quick Replies */}
        {message.quickReplies && message.quickReplies.length > 0 && (
            <div className="pl-0 mt-2 w-full overflow-hidden">
                 <QuickReplyChips 
                    replies={message.quickReplies} 
                    onClick={(reply) => onQuickReplyClick(reply, message.id)}
                />
            </div>
        )}
    </motion.div>
  );
};

export default ChatBubble;
