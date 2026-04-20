import { useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { colors, darkColors } from './index';

export function useColors() {
  const ctx = useContext(AppContext);
  return ctx?.user?.darkMode ? darkColors : colors;
}
