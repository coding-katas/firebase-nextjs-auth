# Firebase Authentication Setup Guide

This guide will walk you through setting up Firebase Authentication for your Next.js application.

---

## Table of Contents
1. [Create Firebase Project](#1-create-firebase-project)
2. [Enable Authentication Methods](#2-enable-authentication-methods)
3. [Get Firebase Configuration](#3-get-firebase-configuration)
4. [Create Service Account](#4-create-service-account)
5. [Configure Environment Variables](#5-configure-environment-variables)
6. [Enable Firestore Database](#6-enable-firestore-database)
7. [Deploy and Test](#7-deploy-and-test)

---

## 1. Create Firebase Project

### Step 1.1: Go to Firebase Console
1. Visit [https://console.firebase.google.com](https://console.firebase.google.com)
2. Sign in with your Google account
3. Click **"Add project"** or **"Create a project"**

### Step 1.2: Project Setup
1. **Enter project name**: e.g., `nextjs-auth-starter`
2. Click **Continue**
3. **Google Analytics** (optional): Toggle on/off based on your needs
4. Click **Create project**
5. Wait for project creation (30-60 seconds)
6. Click **Continue** when ready

---

## 2. Enable Authentication Methods

### Step 2.1: Navigate to Authentication
1. In the Firebase Console, click **Build** → **Authentication** in the left sidebar
2. Click **Get Started** button

### Step 2.2: Enable Email/Password Authentication
1. Go to the **Sign-in method** tab
2. Click on **Email/Password**
3. Toggle **Enable** switch to ON
4. Click **Save**

### Step 2.3: Enable Google Sign-In
1. In the same **Sign-in method** tab
2. Click on **Google**
3. Toggle **Enable** switch to ON
4. **Project support email**: Select your email from dropdown
5. Click **Save**

---

## 3. Get Firebase Configuration

### Step 3.1: Register Web App
1. In Firebase Console, click the **⚙️ Settings gear icon** → **Project settings**
2. Scroll down to **Your apps** section
3. Click the **</>** (Web) icon
4. **App nickname**: e.g., `Next.js Web App`
5. **Also set up Firebase Hosting**: Leave unchecked (optional)
6. Click **Register app**

### Step 3.2: Copy Configuration
You'll see a configuration object like this:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  authDomain: "your-project-id.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project-id.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef123456"
};
```

**Keep this window open** - you'll need these values in Step 5.

---

## 4. Create Service Account

### Step 4.1: Generate Service Account Key
1. In Firebase Console, click **⚙️ Settings** → **Project settings**
2. Go to the **Service accounts** tab
3. Click **Generate new private key**
4. Click **Generate key** in the confirmation dialog
5. A JSON file will download automatically (e.g., `your-project-firebase-adminsdk-xxxxx.json`)

### Step 4.2: Convert to Base64
**Important**: We need to encode the service account JSON as Base64 for the environment variable.

#### On Windows (PowerShell):
```powershell
$json = Get-Content -Path "path\to\your-service-account.json" -Raw
$bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
$base64 = [Convert]::ToBase64String($bytes)
$base64 | Set-Clipboard
Write-Host "Base64 encoded string copied to clipboard!"
```

#### On macOS/Linux:
```bash
base64 -i path/to/your-service-account.json | pbcopy
echo "Base64 encoded string copied to clipboard!"
```

#### Online (Alternative):
1. Go to [https://www.base64encode.org/](https://www.base64encode.org/)
2. Open the downloaded JSON file in a text editor
3. Copy the entire JSON content
4. Paste into the encoder
5. Click **Encode**
6. Copy the Base64 result

**⚠️ Security Warning**: Never commit the service account JSON or Base64 string to version control!

---

## 5. Configure Environment Variables

### Step 5.1: Create .env.local File
In your project root (where `package.json` is located), create a file named `.env.local`:

```bash
# You can copy from .env.example
cp .env.example .env.local
```

### Step 5.2: Fill in Configuration Values

Open `.env.local` and add your Firebase configuration:

```env
# Firebase Configuration (Client-side) - from Step 3.2
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789012
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789012:web:abcdef123456

# Firebase Admin (Server-side) - Base64 from Step 4.2
FIREBASE_SERVICE_ACCOUNT_KEY=ewogICJ0eXBlIjogInNlcnZpY2VfYWNjb3VudCIsC...

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

**Replace the placeholder values** with your actual Firebase configuration from Steps 3 and 4.

---

## 6. Enable Firestore Database

### Step 6.1: Create Firestore Database
1. In Firebase Console, click **Build** → **Firestore Database**
2. Click **Create database**

### Step 6.2: Security Rules
1. Select **Start in test mode** (for development)
   - **⚠️ Important**: Change to production rules before deploying!
2. Click **Next**

### Step 6.3: Choose Location
1. Select a Cloud Firestore location (e.g., `us-central1`)
2. **Note**: Location cannot be changed later
3. Click **Enable**
4. Wait for database creation (30-60 seconds)

### Step 6.4: Set Production Security Rules (Important!)
Before deploying to production, update Firestore rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users collection - users can only read/write their own data
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Add other collections as needed
  }
}
```

---

## 7. Deploy and Test

### Step 7.1: Install Dependencies
```bash
npm install
```

### Step 7.2: Start Development Server
```bash
npm run dev
```

The app should now be running at [http://localhost:3000](http://localhost:3000)

### Step 7.3: Test Authentication Flow

#### Test Sign Up (Email/Password)
1. Go to [http://localhost:3000/signup](http://localhost:3000/signup)
2. Fill in the form:
   - **Name**: John Doe
   - **Email**: john.doe@example.com
   - **Password**: password123
3. Click **Sign Up**
4. You should be redirected to the dashboard

#### Test Sign In (Email/Password)
1. Go to [http://localhost:3000/signin](http://localhost:3000/signin)
2. Enter your credentials:
   - **Email**: john.doe@example.com
   - **Password**: password123
3. Click **Sign In**
4. You should be redirected to the dashboard

#### Test Google Sign-In
1. Go to [http://localhost:3000/signin](http://localhost:3000/signin)
2. Click **Continue with Google**
3. Select your Google account
4. Authorize the application
5. You should be redirected to the dashboard

### Step 7.4: Verify in Firebase Console

#### Check Authentication
1. Go to Firebase Console → **Authentication** → **Users** tab
2. You should see the newly registered user(s)

#### Check Firestore
1. Go to Firebase Console → **Firestore Database** → **Data** tab
2. You should see a `users` collection
3. Click on a user document to see stored data

---

## 8. Troubleshooting

### Issue: "Firebase config not found"
- **Solution**: Make sure `.env.local` file exists and contains all required variables
- Restart the dev server after creating/editing `.env.local`

### Issue: "Auth domain not authorized"
1. Go to Firebase Console → **Authentication** → **Settings** tab
2. Scroll to **Authorized domains**
3. Add your domain (e.g., `localhost` should already be there)

### Issue: "Service account error"
- **Solution**: Check that the Base64 encoded service account is correct
- Make sure there are no extra spaces or line breaks
- Try encoding the JSON again

### Issue: "Firestore permission denied"
- **Solution**: Check Firestore security rules
- In test mode, make sure the user is authenticated
- For production, verify your security rules allow the operation

---

## 9. Security Best Practices

### Environment Variables
- ✅ Never commit `.env.local` to Git
- ✅ Use different Firebase projects for dev/staging/production
- ✅ Keep service account keys secure
- ✅ Rotate keys regularly

### Firestore Rules
- ✅ Always use authentication (`request.auth != null`)
- ✅ Validate data on write operations
- ✅ Test rules before deploying
- ✅ Use field-level security when possible

### Authentication
- ✅ Enforce email verification for sensitive operations
- ✅ Implement rate limiting
- ✅ Use strong password requirements
- ✅ Enable multi-factor authentication (MFA) for admin users

---

## 10. Next Steps

After successful authentication setup, you can:

1. **Add Email Verification**
   - Send verification emails after sign up
   - Restrict features until email is verified

2. **Implement Password Reset**
   - Add "Forgot Password" functionality
   - Use Firebase's `sendPasswordResetEmail()`

3. **Add More OAuth Providers**
   - GitHub, Facebook, Twitter, Apple, etc.
   - Configure in Firebase Console → Authentication

4. **Set Up Custom Claims**
   - Add user roles (admin, user, etc.)
   - Use Firebase Admin SDK to set custom claims

5. **Add Profile Management**
   - Allow users to update display name, photo
   - Store additional user data in Firestore

6. **Implement Session Management**
   - Add session cookies for SSR
   - Handle token refresh automatically

---

## 11. Quick Reference

### Firebase Console URLs
- **Main Console**: https://console.firebase.google.com
- **Project Settings**: Console → Settings ⚙️
- **Authentication**: Console → Build → Authentication
- **Firestore**: Console → Build → Firestore Database

### Important Files in Your Project
- **Client Config**: `lib/firebase.ts`
- **Server Config**: `lib/firebase-admin.ts`
- **Auth Context**: `contexts/AuthContext.tsx`
- **Environment**: `.env.local` (not committed to Git)

### Useful Commands
```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

---

## Support

If you encounter issues:
1. Check the [Firebase Documentation](https://firebase.google.com/docs)
2. Review the [Next.js Documentation](https://nextjs.org/docs)
3. Check browser console for error messages
4. Verify all environment variables are set correctly

---

**🎉 Congratulations!** You've successfully set up Firebase Authentication with your Next.js application!
