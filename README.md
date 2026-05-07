# Aquarrance Demo

This is a small demo web app (Express backend + React JSX front-end loaded via Babel in the browser) implementing the Login, Dashboard, and Aquariums pages similar to the designs you provided.

Quick start (Windows PowerShell):

```powershell
cd 'C:\Users\Admin\Documents\aqua'
npm install
npm start
```

Open http://localhost:3000 in your browser.

Demo credentials:
- Any email; password: `password` (this is a simple demo auth endpoint)

Notes and next steps:
- This demo uses in-memory aquarium data; restarting the server resets changes.
- For production use, replace the in-browser Babel + CDN approach with a proper build (Vite / Create React App) and a database for persistence.
- I can optionally add a build flow, authentication, or persistent storage if you'd like.
