// الواجهة الحالية: Firebase. هذا الملف هو المكان الوحيد الذي يعرف Firebase.
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyBYMtDF5lcLhSc2vvNlvkH0VkYV-PaoL2I",
  authDomain: "gat-chat-b7187.firebaseapp.com",
  projectId: "gat-chat-b7187",
  storageBucket: "gat-chat-b7187.firebasestorage.app",
  messagingSenderId: "1062482533282",
  appId: "1:1062482533282:web:745104a6415898bac530fb",
  databaseURL: "https://gat-chat-b7187-default-rtdb.firebaseio.com",
  measurementId: "G-ZW607L85LT"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const rdb = getDatabase(app);

export {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  verifyBeforeUpdateEmail,
  deleteUser
} from 'firebase/auth';
export type { User } from 'firebase/auth';

export {
  collection,
  collectionGroup,
  documentId,
  onSnapshot,
  addDoc,
  deleteDoc,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  updateDoc,
  arrayUnion,
  arrayRemove,
  limit,
  limitToLast,
  startAfter,
  endBefore,
  runTransaction,
  increment
} from 'firebase/firestore';

export {
  ref,
  child,
  get,
  set,
  update,
  onValue,
  onDisconnect,
  serverTimestamp as rtdbServerTimestamp,
  query as rtdbQuery,
  orderByChild as rtdbOrderByChild,
  equalTo as rtdbEqualTo
} from 'firebase/database';
