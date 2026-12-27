import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    user: {
        name: 'Super Admin',
        role: 'Administrator Pusat',
        institution_name: "SMKS Al-Mujtama'",
        initials: 'SA',
    },
    institution: {
        name: "E-SMK AMT",
        subtitle: 'Sistem Informasi Akademik',
        copyright: "Hak Cipta © 2026 E-SMK AMT | All rights reserved. | Built by Pesantren Dev",
    },
    applications: [],
    currentApp: null,
    profileUrl: 'http://localhost:5251/profile',
};

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        syncAuthContext(state, action) {
            if (action.payload?.user) {
                state.user = action.payload.user;
            }
            if (action.payload?.institution) {
                state.institution = action.payload.institution;
            }
            if (Array.isArray(action.payload?.applications)) {
                state.applications = action.payload.applications;
            }
            if (action.payload?.currentApp) {
                state.currentApp = action.payload.currentApp;
            }
            if (action.payload?.profileUrl) {
                state.profileUrl = action.payload.profileUrl;
            }
        },
    },
});

export const { syncAuthContext } = authSlice.actions;
export default authSlice.reducer;
