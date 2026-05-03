import React, { useState } from 'react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, updateDoc } from 'firebase/firestore';
import { ref, set, update } from 'firebase/database';
import { auth, db, rtdb } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { motion } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export default function AuthScreen(props: { onAuthSuccess?: () => void }) {
  const { loginAdmin } = useAuth();
  const { showToast } = useToast();
  const [isLogin, setIsLogin] = useState(true);
  const [isAdminLogin, setIsAdminLogin] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    mobile: '',
    password: '',
    confirmPassword: '',
    name: ''
  });

  const [adminId, setAdminId] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    if (!adminId) {
      showToast('অ্যাডমিন আইডি লিখুন', 'error');
      setLoading(false);
      return;
    }
    
    if (adminId.length < 6 || !/^\d+$/.test(adminId)) {
      showToast('সঠিক অ্যাডমিন আইডি দিন', 'error');
      setLoading(false);
      return;
    }

    try {
      const HARDCODED_ADMIN_ID = "51535759";
      
      if (adminId === HARDCODED_ADMIN_ID) {
        try {
          await signInWithEmailAndPassword(auth, '01715836897@app.com', adminId);
        } catch (authErr: any) {
          if (authErr.code === 'auth/user-not-found' || authErr.code === 'auth/invalid-credential') {
            const userCredential = await createUserWithEmailAndPassword(auth, '01715836897@app.com', adminId);
            await setDoc(doc(db, 'users', userCredential.user.uid), {
              uid: userCredential.user.uid,
              role: 'admin',
              mobile: '01715836897',
              name: 'Admin',
              status: 'active',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            });
          } else {
            throw authErr;
          }
        }
        showToast('সফলভাবে অ্যাডমিন লগইন হয়েছে!', 'success');
        loginAdmin();
        if (props.onAuthSuccess) props.onAuthSuccess();
      } else {
        showToast('ভুল অ্যাডমিন আইডি', 'error');
      }
    } catch (err: any) {
      console.error(err);
      showToast('লগইন করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const authIdentifier = `${formData.mobile}@app.com`;

    try {
      if (isLogin) {
        const userCredential = await signInWithEmailAndPassword(auth, authIdentifier, formData.password);
        try {
          const now = new Date().toISOString();
          await update(ref(rtdb, `users/${userCredential.user.uid}`), {
            lastLoginAt: now
          });
          await updateDoc(doc(db, 'users', userCredential.user.uid), {
            lastLoginAt: now,
            updatedAt: now
          });
        } catch (e) {
          console.error("Failed to update lastLoginAt", e);
        }
        showToast('সফলভাবে লগইন হয়েছে!', 'success');
        if (props.onAuthSuccess) props.onAuthSuccess();
      } else {
        if (formData.password !== formData.confirmPassword) {
          throw new Error('পাসওয়ার্ড মিলছে না');
        }
        if (formData.mobile.length < 11) {
          throw new Error('সঠিক মোবাইল নাম্বার দিন');
        }

        const userCredential = await createUserWithEmailAndPassword(auth, authIdentifier, formData.password);
        const user = userCredential.user;

        await updateProfile(user, { displayName: formData.name });

        const now = new Date().toISOString();
        const userData = {
          uid: user.uid,
          mobile: formData.mobile,
          fullName: formData.name || 'ব্যবহারকারী',
          role: 'user',
          status: 'active',
          blocked: false,
          provider: 'phone',
          createdAt: now,
          updatedAt: now,
          lastLoginAt: now,
        };

        await setDoc(doc(db, 'users', user.uid), userData);
        try {
          await set(ref(rtdb, `users/${user.uid}`), userData);
        } catch (rtdbErr) {
          console.error("Failed to save to RTDB:", rtdbErr);
        }

        showToast('আপনার অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে', 'success');
        if (props.onAuthSuccess) props.onAuthSuccess();
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        showToast('মোবাইল নাম্বার বা পাসওয়ার্ড ভুল', 'error');
      } else if (err.code === 'auth/email-already-in-use') {
        showToast('এই মোবাইল নাম্বার দিয়ে ইতিমধ্যে অ্যাকাউন্ট খোলা হয়েছে', 'error');
      } else {
        showToast(err.message || 'কিছু একটা ভুল হয়েছে', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full bg-white relative overflow-hidden rounded-[2rem]">
      {/* Soft animated background elements */}
      <motion.div 
        animate={{ 
          scale: [1, 1.1, 1],
          opacity: [0.3, 0.5, 0.3] 
        }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-0 left-0 w-[500px] h-[500px] bg-blue-400/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none"
      />
      <motion.div 
        animate={{ 
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.6, 0.3] 
        }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-emerald-400/10 rounded-full blur-3xl translate-x-1/3 translate-y-1/3 pointer-events-none"
      />

      <div className="w-full relative z-10">
        <div className="p-8">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-2 tracking-tight">
              {isAdminLogin ? 'Admin Access' : (isLogin ? 'User Login' : 'Create Account')}
            </h1>
            <p className="text-sm text-gray-500">
              {isAdminLogin ? 'Enter your admin credentials' : (isLogin ? 'Welcome back! Please enter your details.' : 'Sign up to get started.')}
            </p>
          </div>

          {isAdminLogin ? (
            <form onSubmit={handleAdminAuth} className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">6-Digit Admin ID</label>
                <input
                  type="text"
                  name="adminId"
                  value={adminId}
                  onChange={(e) => setAdminId(e.target.value)}
                  placeholder="Enter Admin ID"
                  className="w-full px-4 py-3.5 rounded-xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all duration-300 text-gray-800 text-sm tracking-widest font-mono"
                  required
                  maxLength={8}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Password</label>
                <input
                  type="password"
                  name="adminPassword"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Enter Password"
                  className="w-full px-4 py-3.5 rounded-xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all duration-300 text-gray-800 text-sm"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-all duration-300 flex items-center justify-center gap-2 mt-2 active:scale-[0.98]"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Login as Admin'}
              </button>
              <div className="text-center mt-8">
                <button 
                  type="button"
                  onClick={() => setIsAdminLogin(false)}
                  className="text-sm font-medium text-gray-500 hover:text-blue-600 transition-colors"
                >
                  Back to User Login
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleAuth} className="space-y-5">
              {!isLogin && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter your name"
                    className="w-full px-4 py-3.5 rounded-xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all duration-300 text-gray-800 text-sm"
                    required
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Mobile Number</label>
                <input
                  type="tel"
                  name="mobile"
                  value={formData.mobile}
                  onChange={handleChange}
                  placeholder="01XXXXXXXXX"
                  className="w-full px-4 py-3.5 rounded-xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all duration-300 text-gray-800 text-sm"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Password</label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter password"
                  className="w-full px-4 py-3.5 rounded-xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all duration-300 text-gray-800 text-sm"
                  required
                />
              </div>
              {!isLogin && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Re-enter Password</label>
                  <input
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Re-enter password"
                    className="w-full px-4 py-3.5 rounded-xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all duration-300 text-gray-800 text-sm"
                    required
                  />
                </div>
              )}
              
              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium transition-all duration-300 flex items-center justify-center gap-2 mt-2 active:scale-[0.98]"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (isLogin ? 'Login' : 'Create Account')}
              </button>

              <div className="text-center mt-8 space-y-6">
                <button 
                  type="button"
                  onClick={() => setIsLogin(!isLogin)}
                  className="text-sm font-medium text-gray-500 hover:text-emerald-600 transition-colors"
                >
                  {isLogin ? "Don't have an account? Sign up" : "Already have an account? Login"}
                </button>
                
                <div className="pt-6 border-t border-gray-100">
                  <button 
                    type="button"
                    onClick={() => setIsAdminLogin(true)}
                    className="text-sm font-medium text-gray-400 hover:text-gray-900 transition-colors"
                  >
                    Admin Access
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
