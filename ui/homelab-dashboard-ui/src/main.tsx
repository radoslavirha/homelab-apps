import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ConfigError, UiProvider } from '@radoslavirha/react-ui-kit';
import { RuntimeConfigError } from '@radoslavirha/react-runtime';
import { App } from './App.js';
import { loadConfig } from './runtime/RuntimeConfig.js';
import './styles.css';

const root = document.getElementById('root');
if (!root) {
    throw new Error('Missing #root element in index.html');
}

void loadConfig()
    .then(config => <App config={config} />)
    .catch((error: unknown) => <ConfigError error={error} hint={RuntimeConfigError.hintFor(error)} />)
    .then(page => {
        createRoot(root).render(
            <StrictMode>
                <UiProvider>{page}</UiProvider>
            </StrictMode>
        );
    });
