import { useDispatch, useSelector, useStore } from 'react-redux';

export const useAppDispatch = useDispatch;
export const useAppSelector = useSelector;
export const useAuth = () => useSelector((s) => s.auth);
export const useAppStore = useStore;
