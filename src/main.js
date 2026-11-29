import React from 'react';
import {createRoot} from 'react-dom/client';
import seed from '../lib/catalog.json';
import {mount} from './app.js';
import './style.css';
mount(React, node => createRoot(document.getElementById('root')).render(node), seed);

if(import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
