import { createSlice } from '@reduxjs/toolkit';

const getInitialSidebarCollapsed = () => {
    if (typeof window === 'undefined') return false;
    const saved = window.localStorage.getItem('sidebar_collapsed');
    if (saved !== null) return saved === 'true';
    return window.innerWidth >= 1024 && window.innerWidth < 1280;
};

const syncSidebarDomClass = (collapsed) => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('sidebar-is-collapsed', collapsed);
};

const initialState = {
    sidebarCollapsed: getInitialSidebarCollapsed(),
    mobileSidebarOpen: false,
    searchOpen: false,
    searchQuery: '',
    activeCampus: 'all',
};

const uiSlice = createSlice({
    name: 'ui',
    initialState,
    reducers: {
        toggleSidebar(state) {
            state.sidebarCollapsed = !state.sidebarCollapsed;
            if (typeof window !== 'undefined') {
                window.localStorage.setItem('sidebar_collapsed', String(state.sidebarCollapsed));
            }
            syncSidebarDomClass(state.sidebarCollapsed);
        },
        setSidebarCollapsed(state, action) {
            state.sidebarCollapsed = Boolean(action.payload);
            if (typeof window !== 'undefined') {
                window.localStorage.setItem('sidebar_collapsed', String(state.sidebarCollapsed));
            }
            syncSidebarDomClass(state.sidebarCollapsed);
        },
        setMobileSidebarOpen(state, action) {
            state.mobileSidebarOpen = Boolean(action.payload);
        },
        setSearchOpen(state, action) {
            state.searchOpen = Boolean(action.payload);
        },
        setSearchQuery(state, action) {
            state.searchQuery = action.payload;
        },
        setActiveCampus(state, action) {
            state.activeCampus = action.payload;
        },
    },
});

export const {
    toggleSidebar,
    setSidebarCollapsed,
    setMobileSidebarOpen,
    setSearchOpen,
    setSearchQuery,
    setActiveCampus,
} = uiSlice.actions;

export default uiSlice.reducer;
