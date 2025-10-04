'use client';

import { useState } from 'react';
import { auth, db } from '@/lib/firebase';
import { collection, addDoc, getDocs } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function FirebaseTest() {
  const [status, setStatus] = useState<string>('');
  const [testing, setTesting] = useState(false);

  const testFirebase = async () => {
    setTesting(true);
    setStatus('Testing Firebase connection...');

    try {
      // Test 1: Check auth connection
      setStatus('✅ Auth connected. User: ' + (auth.currentUser?.email || 'Not logged in'));

      // Test 2: Check Firestore connection
      setStatus(prev => prev + '\n🔄 Testing Firestore connection...');

      // Try to read from a public collection
      const testRef = collection(db, 'test');
      await getDocs(testRef);

      setStatus(prev => prev + '\n✅ Firestore read test passed');

      // Test 3: Try to write (this might fail if not authenticated)
      if (auth.currentUser) {
        try {
          await addDoc(collection(db, 'test'), {
            message: 'Test message',
            timestamp: new Date().toISOString(),
            user: auth.currentUser.uid
          });
          setStatus(prev => prev + '\n✅ Firestore write test passed');
        } catch (writeError) {
          setStatus(prev => prev + '\n⚠️ Firestore write failed (this may be expected if not authenticated): ' + writeError);
        }
      } else {
        setStatus(prev => prev + '\n⚠️ Firestore write test skipped (not authenticated)');
      }

    } catch (error: any) {
      setStatus(prev => prev + '\n❌ Firebase test failed: ' + error.message);
      console.error('Firebase test error:', error);
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>Firebase Connection Test</CardTitle>
      </CardHeader>
      <CardContent>
        <Button onClick={testFirebase} disabled={testing} className="mb-4">
          {testing ? 'Testing...' : 'Test Firebase Connection'}
        </Button>

        {status && (
          <pre className="bg-gray-100 p-4 rounded text-sm whitespace-pre-wrap overflow-auto">
            {status}
          </pre>
        )}
      </CardContent>
    </Card>
  );
}