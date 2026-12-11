/**
 * The React context that carries the login state. Components read it with useAuth().
 * (Kept in its own file so AuthProvider.jsx exports only a component.)
 */
import { createContext } from 'react';

export const AuthContext = createContext(null);