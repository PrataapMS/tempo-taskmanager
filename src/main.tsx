import '@fontsource-variable/plus-jakarta-sans/wght.css';
import './ui/theme/base.css';
import { render } from 'preact';
import { App } from './app/App';
import { createServices } from './app/composition-root';
import { startTheme } from './app/theme';

const services = createServices();
startTheme(services.settings);
// Spec §4: ask on first launch so the browser does not evict the data. Settings shows the result.
void services.storage.request();

const root = document.getElementById('app');
if (root) render(<App services={services} />, root);
