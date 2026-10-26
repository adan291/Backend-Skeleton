import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity } from 'lucide-react';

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
        className="flex-1 overflow-y-auto font-mono text-[11px] space-y-2 scroll-smooth pr-2 log-scroll"
      >
        <AnimatePresence mode="popLayout">
          {logs.length === 0 ? (
             <div className="text-slate-400 font-medium text-xs flex items-center gap-2 p-2">
               <Activity className="w-3.5 h-3.5 animate-pulse" /> Waiting for events...
             </div>
          ) : (
            logs.map((log) => (
              <motion.div
                key={log.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-2 items-start leading-relaxed"
              >
                <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
                  log.type === 'success' ? 'bg-green-500' : 
                  log.type === 'warning' ? 'bg-amber-500' : 
                  log.type === 'cpu' ? 'bg-blue-500' : 'bg-slate-300'
                }`} />
                <div className="flex flex-col">
                  <span className={`leading-snug ${
                    log.type === 'success' ? 'text-green-700' :
                    log.type === 'warning' ? 'text-amber-700' :
                    log.type === 'cpu' ? 'text-blue-700' :
                    'text-slate-600'
                  }`}>
                    {log.message}
                  </span>
                  <span className="text-[10px] text-slate-400">{log.timestamp}</span>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
