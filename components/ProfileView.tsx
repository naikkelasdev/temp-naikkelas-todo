import React from 'react';
import { Icons } from './Icons';
import { authService, UserProfile } from '../services/authService';
import { useState } from 'react';

interface ProfileViewProps {
  userProfile: UserProfile | null;
  onLogout: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ userProfile, onLogout }) => {
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [isLoadingCode, setIsLoadingCode] = useState(false);

  const handleGenerateCode = async () => {
    if (generatedCode) return; // Already generated
    setIsLoadingCode(true);
    try {
      const code = await authService.generateConnectionCode();
      setGeneratedCode(code);
    } catch (error) {
      console.error('Failed to generate code', error);
      alert('Failed to generate code. Please try again.');
    } finally {
      setIsLoadingCode(false);
    }
  };

  // Helpers for display
  const getInitials = () => {
    if (userProfile?.full_name) {
      return userProfile.full_name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }
    return userProfile?.email?.substring(0, 2).toUpperCase() || 'U';
  };

  const getDisplayName = () => userProfile?.full_name || 'User';
  const getDisplayEmail = () => userProfile?.email || 'No email';
  const getMembershipId = () => userProfile?.id ? `#${userProfile.id.slice(0, 8)}` : '#Unknown';

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-6 p-4">
      <div className="flex flex-col items-center pt-4 pb-8">
        <div className="relative mb-4">
          <div className="w-24 h-24 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden ring-4 ring-white dark:ring-surface-dark shadow-lg">
            {userProfile?.avatar_url ? (
              <img src={userProfile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-primary/10 flex items-center justify-center text-primary font-bold text-3xl">
                {getInitials()}
              </div>
            )}

          </div>
          <button className="absolute bottom-0 right-0 p-1.5 bg-surface-light dark:bg-surface-dark rounded-full border border-gray-200 dark:border-gray-700 shadow-sm text-primary hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
            <Icons.Edit2 size={14} />
          </button>
        </div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">{getDisplayName()}</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 font-medium mt-1">{getDisplayEmail()}</p>
        <p className="text-xs text-gray-400 font-medium mt-1">ID: {getMembershipId()}</p>
      </div>

      <div className="space-y-3">
        <h3 className="px-2 text-xs font-bold text-gray-400 uppercase tracking-wider">App Settings</h3>
        <div className="bg-surface-light dark:bg-surface-dark rounded-3xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800 divide-y divide-gray-50 dark:divide-gray-800/50">
          <button className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group text-left">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-900/20 text-blue-500 flex items-center justify-center">
                <Icons.Sliders size={20} />
              </div>
              <span className="font-semibold text-gray-900 dark:text-white">Task Settings</span>
            </div>
            <Icons.ChevronRight className="text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300" size={20} />
          </button>
          <button className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group text-left">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-2xl bg-orange-50 dark:bg-orange-900/20 text-orange-500 flex items-center justify-center">
                <Icons.Bell size={20} />
              </div>
              <span className="font-semibold text-gray-900 dark:text-white">Notifications</span>
            </div>
            <Icons.ChevronRight className="text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300" size={20} />
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="px-2 text-xs font-bold text-gray-400 uppercase tracking-wider">Consultation</h3>
        <div className="bg-surface-light dark:bg-surface-dark rounded-3xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800">
          <button className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group text-left opacity-70 cursor-not-allowed">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-2xl bg-purple-50 dark:bg-purple-900/20 text-purple-500 flex items-center justify-center">
                <Icons.Headphones size={20} />
              </div>
              <span className="font-semibold text-gray-900 dark:text-white">AI Habit Consultation</span>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-[10px] font-bold text-gray-500 uppercase tracking-wider">Coming Soon</span>
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="px-2 text-xs font-bold text-gray-400 uppercase tracking-wider">Integrations</h3>
        <div className="bg-surface-light dark:bg-surface-dark rounded-3xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800 divide-y divide-gray-50 dark:divide-gray-800/50">
          <button
            onClick={handleGenerateCode}
            disabled={isLoadingCode || !!generatedCode}
            className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group text-left"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-2xl bg-[#229ED9]/10 text-[#229ED9] flex items-center justify-center">
                <Icons.Send size={20} />
              </div>
              <div className="flex flex-col">
                <span className="font-semibold text-gray-900 dark:text-white">Connect Agent to Telegram</span>
                <span className="text-xs text-gray-500">
                  {generatedCode ? `Your Code: ${generatedCode}` : 'Get updates directly in chat'}
                </span>
              </div>
            </div>

            {generatedCode ? (
              <div className="flex items-center gap-2">
                <span className="text-xl font-mono font-bold text-[#229ED9] tracking-wider">{generatedCode}</span>
                <Icons.CheckCircle size={16} className="text-green-500" />
              </div>
            ) : (
              <div className="w-8 h-8 rounded-full bg-gray-50 dark:bg-gray-800 flex items-center justify-center group-hover:bg-[#229ED9]/10 transition-colors">
                {isLoadingCode ? (
                  <Icons.Loader2 size={16} className="text-[#229ED9] animate-spin" />
                ) : (
                  <Icons.Link size={16} className="text-gray-400 group-hover:text-[#229ED9]" />
                )}
              </div>
            )}
          </button>
          <button className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group text-left">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-2xl bg-[#25D366]/10 text-[#25D366] flex items-center justify-center">
                <Icons.MessageCircle size={20} />
              </div>
              <div className="flex flex-col">
                <span className="font-semibold text-gray-900 dark:text-white">Connect Agent to WhatsApp</span>
                <span className="text-xs text-gray-500">Receive alerts on your phone</span>
              </div>
            </div>
            <div className="w-8 h-8 rounded-full bg-gray-50 dark:bg-gray-800 flex items-center justify-center group-hover:bg-[#25D366]/10 transition-colors">
              <Icons.Link size={16} className="text-gray-400 group-hover:text-[#25D366]" />
            </div>
          </button>
        </div>
      </div >

      <div className="pt-4 flex justify-center pb-24 md:pb-8">
        <button
          onClick={onLogout}
          className="text-red-500 hover:text-red-600 text-sm font-semibold flex items-center gap-2 px-4 py-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors"
        >
          <Icons.LogOut size={18} />
          Log Out
        </button>
      </div>
    </div >
  );
};