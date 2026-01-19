'use client';
import {
  Auth,
  signInWithEmailAndPassword,
} from 'firebase/auth';

/**
 * Signs in a user with email and password.
 * @param authInstance The Firebase Auth instance.
 * @param email The user's email.
 * @param password The user's password.
 * @returns A promise that resolves with the UserCredential.
 */
export async function signInWithEmail(authInstance: Auth, email: string, password: string) {
  return signInWithEmailAndPassword(authInstance, email, password);
}
