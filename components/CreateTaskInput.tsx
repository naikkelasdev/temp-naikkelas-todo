import React, { useState } from 'react';
import { Icons } from './Icons';
import { parseTaskInput } from '../services/geminiService';
import { Task } from '../types';

interface CreateTaskInputProps {
  onAddTask: (task: Omit<Task, 'id' | 'completed'>) => void;
}

export const CreateTaskInput: React.FC<CreateTaskInputProps> = ({ onAddTask }) => {
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    setIsProcessing(true);
    try {
      const result = await parseTaskInput(input);
      if (result.isTask) {
        onAddTask({
          title: result.title,
          category: result.category,
          priority: result.priority,
          date: new Date(), // Default to today for demo
          startTime: result.startTime,
          endTime: result.endTime,
        });
        setInput('');
      } else {
          // Handle non-task input if needed, e.g., show a toast "Could not understand task"
          console.warn("Input was not identified as a task");
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed bottom-20 md:bottom-8 left-0 right-0 px-4 md:px-0 flex justify-center z-40 pointer-events-none">
       <form 
         onSubmit={handleSubmit}
         className="w-full max-w-2xl pointer-events-auto shadow-2xl shadow-primary/20 rounded-full"
        >
        <div className="relative group">
          <div className="absolute inset-0 bg-gradient-to-r from-primary to-orange-400 rounded-full blur opacity-20 group-hover:opacity-30 transition-opacity"></div>
          <div className="relative bg-white dark:bg-gray-800 flex items-center p-2 pl-6 rounded-full border border-gray-100 dark:border-gray-700">
            <Icons.Sparkles className={`w-5 h-5 mr-3 ${isProcessing ? 'text-primary animate-pulse' : 'text-gray-400'}`} />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Naikkelas to schedule something..."
              className="flex-1 bg-transparent border-none focus:ring-0 text-gray-800 placeholder-gray-400 h-10"
              disabled={isProcessing}
            />
            <button
              type="submit"
              disabled={!input.trim() || isProcessing}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 
                ${input.trim() 
                  ? 'bg-primary text-white hover:bg-primary-hover hover:scale-105 shadow-md' 
                  : 'bg-gray-100 text-gray-400'
                }`}
            >
              {isProcessing ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <Icons.Send size={18} className={input.trim() ? 'ml-0.5' : ''} />
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};