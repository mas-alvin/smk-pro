import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    rbacCache: { loaded: false, roles: [], assignments: [], userAssignments: [], userOptions: [], permissionCatalog: [], summary: {}, roleDetails: {} },
    systemSettingCache: { loaded: false, items: [], backupHistory: [] },
    cardTemplateCache: { pages: {}, details: {}, summary: {} },
};

const settingsSlice = createSlice({
    name: 'settings',
    initialState,
    reducers: {
        setRbacCache(state, action) {
            state.rbacCache = {
                ...state.rbacCache,
                loaded: true,
                roles: action.payload.roles || [],
                assignments: action.payload.assignments || [],
                userAssignments: action.payload.user_assignments || [],
                userOptions: action.payload.user_options || [],
                permissionCatalog: action.payload.permission_catalog || [],
                summary: action.payload.summary || {},
            };
        },
        setRbacRoleDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.rbacCache.roleDetails[id] = detail;
        },
        invalidateRbacCache(state) {
            state.rbacCache.loaded = false;
            state.rbacCache.roleDetails = {};
        },
        setSystemSettingCache(state, action) {
            if (Array.isArray(action.payload)) {
                state.systemSettingCache = {
                    ...state.systemSettingCache,
                    loaded: true,
                    items: action.payload,
                };
                return;
            }
            state.systemSettingCache = {
                loaded: true,
                items: action.payload?.items || [],
                backupHistory: action.payload?.backupHistory || [],
            };
        },
        setCardTemplatePageCache(state, action) {
            const { cacheKey, items, meta, summary } = action.payload;
            state.cardTemplateCache.pages[cacheKey] = { items, meta };
            if (summary) state.cardTemplateCache.summary = summary;
        },
        setCardTemplateDetailCache(state, action) {
            const { id, detail } = action.payload;
            state.cardTemplateCache.details[id] = detail;
        },
        invalidateCardTemplateCache(state, action) {
            state.cardTemplateCache.pages = {};
            state.cardTemplateCache.details = {};
            if (action.payload?.summary) state.cardTemplateCache.summary = action.payload.summary;
        },
    },
});

export const {
    setRbacCache,
    setRbacRoleDetailCache,
    invalidateRbacCache,
    setSystemSettingCache,
    setCardTemplatePageCache,
    setCardTemplateDetailCache,
    invalidateCardTemplateCache,
} = settingsSlice.actions;
export default settingsSlice.reducer;
