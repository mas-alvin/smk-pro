import { configureStore } from '@reduxjs/toolkit';
import uiReducer from './slices/uiSlice';
import authReducer from './slices/authSlice';
import academicReducer from './slices/academicSlice';
import attendanceReducer from './slices/attendanceSlice';

export const store = configureStore({
    reducer: {
        ui: uiReducer,
        auth: authReducer,
        academic: academicReducer,
        attendance: attendanceReducer,
    },
});

export default store;
