'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { onSnapshot, doc } from 'firebase/firestore';

export function FirestoreStatus() {
  const [isOnline, setIsOnline] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Create a dummy listener to test Firestore connectivity
    const unsubscribe = onSnapshot(
      doc(db, 'connection-test', 'status'),
      (doc) => {
        setIsOnline(true);
        setError(null);
      },
      (error) => {
        setIsOnline(false);
        setError(error.message);
        console.warn('Firestore connection error:', error);
      }
    );

    return unsubscribe;
  }, []);

  if (isOnline === null) {
    return (
      <div className="text-sm text-gray-500">
        🔄 Checking Firestore connection...
      </div>
    );
  }

  if (!isOnline) {
    return (
      <div className="text-sm text-yellow-600 bg-yellow-50 p-2 rounded">
        ⚠️ Firestore offline: {error}
      </div>
    );
  }

  return (
    <div className="text-sm text-green-600">
      ✅ Firestore connected
    </div>
  );
}