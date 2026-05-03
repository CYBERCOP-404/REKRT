import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Loader2 } from 'lucide-react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';

export default function LoginModal({ isOpen, onClose, onLoginSuccess }: { isOpen: boolean, onClose: () => void, onLoginSuccess: () => void }) {
  const [isLogin, setIsLogin] = useState(true);
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!isLogin && password !== confirmPassword) {
      setError('পাসওয়ার্ড মিলছে না');
      return;
    }

    setLoading(true);
    const authIdentifier = `${mobile}@app.com`;

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, authIdentifier, password);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, authIdentifier, password);
        await setDoc(doc(db, 'users', userCredential.user.uid), {
          name,
          mobile,
          createdAt: new Date().toISOString()
        });
      }
      onLoginSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message === 'Firebase: Error (auth/invalid-credential).' ? 'ভুল মোবাইল নাম্বার বা পাসওয়ার্ড' : 'কিছু একটা সমস্যা হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          exit={{ opacity: 0 }} 
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[90] flex items-center justify-center p-4 pb-24"
        >
          <motion.div 
            initial={{ scale: 0.95, opacity: 0, y: 20 }} 
            animate={{ scale: 1, opacity: 1, y: 0 }} 
            exit={{ scale: 0.95, opacity: 0, y: 20 }} 
            transition={{ type: "spring", duration: 0.5 }}
            className="bg-white/95 backdrop-blur-xl w-full max-w-[400px] rounded-[2rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] max-h-[calc(100vh-120px)] overflow-y-auto relative overflow-hidden"
          >
            {/* Soft animated gradient background */}
            <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-br from-blue-50 to-emerald-50 opacity-50 pointer-events-none" />
            
            <div className="p-8 relative z-10">
              <div className="flex justify-between items-center mb-8">
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 tracking-tight">
                    {isLogin ? 'User Login' : 'Create Account'}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    {isLogin ? 'Welcome back! Please enter your details.' : 'Sign up to get started.'}
                  </p>
                </div>
                <button 
                  onClick={onClose} 
                  className="p-2.5 bg-gray-50 hover:bg-gray-100 text-gray-500 hover:text-gray-700 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {!isLogin && (
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-gray-700">Name</label>
                    <input 
                      type="text" 
                      required 
                      value={name} 
                      onChange={e => setName(e.target.value)} 
                      className="w-full px-4 py-3.5 rounded-xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all duration-300 text-gray-800 text-sm" 
                      placeholder="Enter your name" 
                    />
                  </div>
                )}
                
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Mobile Number</label>
                  <input 
                    type="tel" 
                    required 
                    value={mobile} 
                    onChange={e => setMobile(e.target.value)} 
                    className="w-full px-4 py-3.5 rounded-xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all duration-300 text-gray-800 text-sm" 
                    placeholder="01XXXXXXXXX" 
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Password</label>
                  <input 
                    type="password" 
                    required 
                    value={password} 
                    onChange={e => setPassword(e.target.value)} 
                    className="w-full px-4 py-3.5 rounded-xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all duration-300 text-gray-800 text-sm" 
                    placeholder="Enter password" 
                  />
                </div>

                {!isLogin && (
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-gray-700">Re-enter Password</label>
                    <input 
                      type="password" 
                      required 
                      value={confirmPassword} 
                      onChange={e => setConfirmPassword(e.target.value)} 
                      className="w-full px-4 py-3.5 rounded-xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all duration-300 text-gray-800 text-sm" 
                      placeholder="Re-enter password" 
                    />
                  </div>
                )}

                {error && (
                  <motion.p 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-red-500 text-sm font-medium text-center bg-red-50 py-2 rounded-lg"
                  >
                    {error}
                  </motion.p>
                )}

                <button 
                  disabled={loading} 
                  type="submit" 
                  className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium transition-all duration-300 flex items-center justify-center gap-2 mt-2 active:scale-[0.98]"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (isLogin ? 'Login' : 'Create Account')}
                </button>
              </form>

              <div className="mt-8 text-center">
                <button 
                  onClick={() => {
                    setIsLogin(!isLogin);
                    setError('');
                  }} 
                  className="text-sm font-medium text-gray-500 hover:text-emerald-600 transition-colors"
                >
                  {isLogin ? "Don't have an account? Sign up" : "Already have an account? Login"}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
