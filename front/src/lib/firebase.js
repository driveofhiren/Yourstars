import { initializeApp } from 'firebase/app'
import { GoogleAuthProvider, getAuth, onIdTokenChanged, signInWithPopup, signOut } from 'firebase/auth'

// These values identify the Firebase project and are meant to be public.
const app = initializeApp({
	apiKey: 'AIzaSyAEoXxL7Zzxh1UoNO0ZkR5TUN6GdjcUl0c',
	authDomain: 'yourstars-911b9.firebaseapp.com',
	projectId: 'yourstars-911b9',
	appId: '1:974750799107:web:f122704a55cbf80566c536',
})
const auth = getAuth(app)

export const watchUser = (callback) => onIdTokenChanged(auth, callback)
export const signInWithGoogle = () => signInWithPopup(auth, new GoogleAuthProvider())
export const leave = () => signOut(auth)
export const idToken = () => auth.currentUser?.getIdToken()
