import React, { useEffect } from 'react';
import { Icons } from './Icons';

interface ToastProps {
    message: string;
    type?: 'success' | 'error' | 'info';
    onClose: () => void;
    duration?: number;
}

export const Toast: React.FC<ToastProps> = ({ message, type = 'info', onClose, duration = 3000 }) => {
    useEffect(() => {
        const timer = setTimeout(() => {
            onClose();
        }, duration);

        return () => clearTimeout(timer);
    }, [duration, onClose]);

    const bgColors = {
        success: 'bg-green-500',
        error: 'bg-red-500',
        info: 'bg-blue-500'
    };

    const icons = {
        success: <Icons.CheckCircle className="w-5 h-5 text-white" />,
        error: <Icons.AlertTriangle className="w-5 h-5 text-white" />,
        info: <Icons.Lightbulb className="w-5 h-5 text-white" />
    };

    return (
        <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg shadow-black/10 text-white animate-in slide-in-from-bottom-5 fade-in duration-300 ${bgColors[type]}`}>
            {icons[type]}
            <p className="text-sm font-semibold">{message}</p>
            <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-lg transition-colors">
                <Icons.X className="w-4 h-4 text-white" />
            </button>
        </div>
    );
};
