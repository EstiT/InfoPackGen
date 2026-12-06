# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

# Competition Info Pack Builder

A responsive React app that guides event organisers through a seven-step workflow and generates a downloadable A4 competition information pack.

<img width="2518" height="1278" alt="image" src="https://github.com/user-attachments/assets/5b982729-eb09-48c4-95d1-caf4d3a0f4fc" />

## Features

- Event, venue and transport details
- Competition disciplines, format and rules
- Category names, age ranges and place limits
- Schedule editor
- Registration pricing, deadlines and contact details
- Logo and sponsor image uploads
- Live event preview
- Browser-side PDF export with jsPDF

## Development

```sh
npm install
npm run dev
```

Build for production with `npm run build`.

## Access password

Set `VITE_ACCESS_PASSWORD` in a local `.env` file to use a custom password.

```sh
VITE_ACCESS_PASSWORD=your-password
```

The password gate unlock is kept for the current browser tab session. This is browser-side access control, not server-side authentication.
