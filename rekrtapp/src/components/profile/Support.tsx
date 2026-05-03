import React, { useState } from 'react';
import { Phone, MessageSquare, Send } from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export default function Support() {
  const { user, userData } = useAuth();
  const { showToast } = useToast();
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  const contacts = [
    { name: 'অ্যাডমিন', number: '01715836897' },
    { name: 'ডেভেলপার', number: '01328276240' }
  ];

  const handleSendMessage = async () => {
    if (!message.trim()) return;
    if (!user) {
      showToast('মেসেজ পাঠাতে লগইন করুন', 'error');
      return;
    }

    setIsSending(true);
    try {
      await addDoc(collection(db, 'messages'), {
        message,
        userId: user.uid,
        userName: userData?.name || 'Unknown',
        userMobile: userData?.mobile || 'N/A',
        createdAt: serverTimestamp()
      });
      setMessage('');
      showToast('মেসেজ সফলভাবে পাঠানো হয়েছে', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'messages');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-bold">সাপোর্ট</h3>
      {contacts.map((contact, i) => (
        <div key={i} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <p className="font-bold text-sm">{contact.name}</p>
            <p className="text-xs text-gray-500">{contact.number}</p>
          </div>
          <div className="flex gap-2">
            <a href={`tel:${contact.number}`} className="p-3 bg-primary/10 text-primary rounded-full">
              <Phone className="w-5 h-5" />
            </a>
            <a href={`https://wa.me/${contact.number.replace(/^0/, '880')}`} target="_blank" rel="noopener noreferrer" className="p-3 bg-green-500/10 text-green-600 rounded-full">
              <MessageSquare className="w-5 h-5" />
            </a>
          </div>
        </div>
      ))}

      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 space-y-4">
        <h4 className="font-bold text-sm">অ্যাডমিনকে মেসেজ করুন</h4>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="আপনার মেসেজ লিখুন..."
          className="w-full p-3 bg-gray-50 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary/20"
          rows={4}
        />
        <button
          onClick={handleSendMessage}
          disabled={isSending || !message.trim()}
          className="w-full py-3 bg-primary text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {isSending ? 'পাঠানো হচ্ছে...' : <><Send className="w-4 h-4" /> মেসেজ পাঠান</>}
        </button>
      </div>
    </div>
  );
}
