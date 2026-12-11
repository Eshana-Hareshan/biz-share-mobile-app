# BizShare - Business Sharing Mobile Application

**BizShare** is a mobile application developed using React Native and Expo. It provides a platform where approved business owners can share business-related posts, images, and promotions with other users.

The application uses Firebase for authentication and real-time data management, with additional backend services for email verification and account security.

## 🚀 Features

- **User Authentication**
  - Email and password registration and login.
  - Google Sign-In integration.
  - Email OTP verification.
  - Password reset with OTP verification.

- **Business Management**
  - Business owner authentication.
  - Business approval-based posting access.
  - Only approved business owners can publish posts.

- **Post Management**
  - Create business posts with captions and images.
  - Upload images using Cloudinary.
  - Select post expiration dates.
  - View active and expired posts.
  - Delete posts.

- **Social Interaction**
  - Like posts.
  - Comment on posts.
  - View business-related content.

- **Post Expiration**
  - Automatically distinguish active and expired posts.
  - Allow owners to view their expired posts.
  - Scheduled deletion after 365 days from expiration (requires cleanup configuration).

## 🛠️ Technologies Used

### Frontend
- React Native
- Expo
- TypeScript
- Expo Router

### Backend
- Node.js
- Express.js
- Firebase Admin SDK
- Nodemailer

### Database & Services
- Firebase Authentication
- Cloud Firestore
- Cloudinary
- Google Sign-In
- AsyncStorage

### Development Tools
- Visual Studio Code
- Git & GitHub
- Expo EAS Build

## 📁 Project Structure

```text
biz-share-mobile-app/
│
├── app/                  # Application screens and navigation
├── assets/               # Images, icons and other assets
├── components/           # Reusable UI components
├── constants/            # Application constants
├── hooks/                # Custom React hooks
├── services/             # Firebase and API services
│
├── otp-server.js         # OTP verification backend
├── app.json              # Expo configuration
├── eas.json              # EAS build configuration
├── package.json          # Dependencies and scripts
├── tsconfig.json         # TypeScript configuration
│
└── README.md
```

*The structure above describes the main project areas.*

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Eshana-Hareshan/biz-share-mobile-app.git
```

### 2. Navigate to the Project

```bash
cd biz-share-mobile-app
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root.

```env
GMAIL_USER=your-email@gmail.com
GMAIL_APP_PASSWORD=your-gmail-app-password
OTP_SECRET=your-secret-key
PORT=5000
```

These variables are used by the OTP verification backend.

### 5. Configure Firebase

1. Create a Firebase project.
2. Enable Firebase Authentication.
3. Configure the required authentication providers.
4. Create a Cloud Firestore database.
5. Configure Firebase Admin SDK.
6. Add your Firebase configuration to the application.
7. Place the required `google-services.json` file in the appropriate project location.

**Important:** Never upload Firebase service account credentials or private API keys to GitHub.

### 6. Run the Application

Start both the OTP backend and Expo development server:

```bash
npm run dev
```

Alternatively, run them separately:

Start the backend:

```bash
npm run server
```

Start the Expo application:

```bash
npm start
```

## 📱 Available Scripts

| Command | Description |
|---|---|
| `npm start` | Start Expo development server |
| `npm run android` | Run Android application |
| `npm run ios` | Run iOS application |
| `npm run web` | Run web version |
| `npm run lint` | Check code quality |
| `npm run server` | Start OTP backend |
| `npm run dev` | Start backend and Expo together |

## 🔐 Security Notes

- Keep `.env` files private.
- Never commit `serviceAccountKey.json`.
- Never expose Firebase Admin credentials.
- Configure appropriate Firebase Security Rules.
- Use Gmail App Passwords instead of regular account passwords.
- Use a secure OTP secret in production.

## 📦 Android Build

The application uses Expo Application Services (EAS) for Android builds.

To create an Android build:

```bash
npx eas build --platform android
```

Build profiles are configured in `eas.json`.

## 👨‍💻 Developer

**Eshana Hareshan**

- GitHub: [Eshana-Hareshan](https://github.com/Eshana-Hareshan)
- LinkedIn: [Eshana Hareshan](https://www.linkedin.com/in/eshana-hareshan-a911853a6/)

## 📄 License

This project was developed for educational and academic purposes.