import React from 'react';
import {inject as injectAnalytics} from '@vercel/analytics';
import {injectSpeedInsights} from '@vercel/speed-insights';
import {createRoot} from 'react-dom/client';
import seed from '../lib/catalog.json';
import {mount} from './app.js';
import '@fontsource/cairo/400.css';
import '@fontsource/cairo/500.css';
import '@fontsource/cairo/600.css';
import '@fontsource/cairo/700.css';
import '@fontsource/cairo/800.css';
import '@fontsource/amiri/400.css';
import '@fontsource/amiri/700.css';
import variants from './generated-images.json';
import './style.css';
mount(React, node => createRoot(document.getElementById('root')).render(node), seed, x=>x, variants);

if(import.meta.env.PROD){try{injectAnalytics()}catch{}try{injectSpeedInsights()}catch{}}

if(import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
