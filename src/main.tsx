import '@fontsource-variable/plus-jakarta-sans/wght.css';
import './ui/theme/base.css';
import { render } from 'preact';
import { App } from './app/App';
import { createServices } from './app/composition-root';

const services = createServices();

const root = document.getElementById('app');
if (root) render(<App services={services} />, root);
