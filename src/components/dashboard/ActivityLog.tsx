import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Terminal as TerminalIcon, Cpu, Activity } from 'lucide-react';

interface LogEntry {
  id: string;
  message: string;
  timestamp: string;
  type: 'info' | 'success' | 'warning' | 'cpu';
}

interface Props {
  logs: LogEntry[];
}

export function ActivityLog({ logs }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto font-mono text-[9px] space-y-1.5 scroll-smooth pr-2 log-scroll"
      >
        <AnimatePresence mode="popLayout text-gray-400">
          {logs.length === 0 ? (
             <div className="text-gray-400/30 font-bold uppercase tracking-widest text-[8px] flex items-center gap-2 p-2">
               <Activity className="w-3 h-3 animate-pulse" /> Listening for events...
             </div>
          ) : (
            logs.map((log) => (
              <motion.div
                key={log.id}
                initial={{ opacity: 0, scale: 0.95, filter: 'blur(4px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                className="flex gap-2.5 items-start leading-tight"
              >
                <div className="flex flex-col items-center gap-1 shrink-0 pt-0.5">
                   <div className={`w-1 h-1 rounded-full ${
                     log.type === 'success' ? 'bg-green-500 shadow-[0_0_8px_#22c55e]' : 
                     log.type === 'warning' ? 'bg-orange-500' : 
                     log.type === 'cpu' ? 'bg-blue-500 animate-pulse' : 'bg-gray-400'
                   }`} />
                   <div className="w-px flex-1 bg-gray-100 min-h-[8px]" />
                </div>
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400 font-bold">[{log.timestamp}]</span>
                    <span className={`font-black uppercase tracking-tighter text-[8px]
                      ${log.type === 'success' ? 'text-green-500' : ''}
                      ${log.type === 'info' ? 'text-gray-400' : ''}
                      ${log.type === 'warning' ? 'text-orange-500' : ''}
                      ${log.type === 'cpu' ? 'text-blue-500' : ''}
                    `}>
                      {log.type.toUpperCase()}:
                    </span>
                  </div>
                  <span className={`
                    ${log.type === 'success' ? 'text-gray-700 font-medium' : ''}
                    ${log.type === 'info' ? 'text-gray-400' : ''}
                    ${log.type === 'warning' ? 'text-orange-600' : ''}
                    ${log.type === 'cpu' ? 'text-blue-600 font-bold' : ''}
                  `}>
                    {log.message}
                  </span>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
