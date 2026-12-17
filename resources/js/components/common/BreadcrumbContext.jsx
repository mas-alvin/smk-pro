import { createContext, useContext } from 'react';

export const BreadcrumbContext = createContext([]);

export function usePageBreadcrumb() {
    return useContext(BreadcrumbContext);
}
