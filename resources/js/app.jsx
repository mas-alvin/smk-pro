import '../css/app.css';
import 'react-toastify/dist/ReactToastify.css';

import { createRoot } from 'react-dom/client';
import { createInertiaApp } from '@inertiajs/react';
import { Provider } from 'react-redux';
import { ToastContainer } from 'react-toastify';
import { store } from './store';

const pages = import.meta.glob('./pages/**/*.jsx');

createInertiaApp({
    resolve: async (name) => {
        const importPage = pages[`./pages/${name}.jsx`];
        if (!importPage) {
            throw new Error(`Inertia React page not found: ./pages/${name}.jsx`);
        }
        return importPage();
    },
    setup({ el, App, props }) {
        createRoot(el).render(
            <Provider store={store}>
                <App {...props} />
                <ToastContainer
                    position="bottom-right"
                    autoClose={2800}
                    hideProgressBar={false}
                    newestOnTop
                    closeOnClick
                    pauseOnHover
                    theme="dark"
                    toastClassName="!text-xs !font-medium !rounded-sm !shadow-lg"
                />
            </Provider>,
        );
    },
    progress: {
        color: '#059669',
    },
});
