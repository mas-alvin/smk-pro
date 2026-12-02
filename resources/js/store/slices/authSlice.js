import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    user: {
        name: 'Super Admin',
        role: 'Administrator Pusat',
        initials: 'SA',
    },
    institution: {
        name: "E-SMK AMT",
        subtitle: 'Sistem Informasi Akademik',
        copyright: "Hak Cipta © 2026 E-SMK AMT • Sistem Informasi Manajemen Pendidikan",
    },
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
        },
    },
});

export const { syncAuthContext } = authSlice.actions;
export default authSlice.reducer;
