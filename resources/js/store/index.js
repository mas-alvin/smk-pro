import { configureStore } from '@reduxjs/toolkit';
import uiReducer from './slices/uiSlice';
import authReducer from './slices/authSlice';
import academicReducer from './slices/academicSlice';
import attendanceReducer from './slices/attendanceSlice';
import civitasReducer from './slices/civitasSlice';
import kesiswaanReducer from './slices/kesiswaanSlice';
import settingsReducer from './slices/settingsSlice';

export const store = configureStore({
    reducer: {
        ui: uiReducer,
        auth: authReducer,
        academic: academicReducer,
        attendance: attendanceReducer,
        civitas: civitasReducer,
        kesiswaan: kesiswaanReducer,
        settings: settingsReducer,
    },
});

export default store;
