# Haritech Exclusive Portal

A premium multipurpose website for Haritech Exclusive Services — built with Express.js and EJS.

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Templating**: EJS
- **CSS**: Custom stylesheets
- **Storage**: Local JSON file database (bookings, inquiries, settings)

## Features

- Home page with service overview
- Solar calculator tool
- Consultation booking system
- Contact/inquiry form
- Admin dashboard (login, bookings management)
- Simulated email notifications
- Responsive design

## Getting Started

```bash
# Install dependencies
npm install

# Start the server
npm start

# Open in browser
# http://localhost:3000
```

## Project Structure

```
├── server.js                 # Express app entry point
├── package.json
├── public/                   # Static assets
│   ├── css/
│   ├── js/
│   └── images/
├── views/                    # EJS templates
│   ├── partials/             # Header, footer, head partials
│   ├── index.ejs
│   ├── services.ejs
│   ├── consult.ejs
│   ├── contact.ejs
│   ├── bookings.ejs
│   ├── admin-login.ejs
│   ├── admin-dash.ejs
│   └── 404.ejs
└── database/                 # JSON data storage
    ├── bookings.json
    ├── inquiries.json
    └── settings.json
```

## Deployment

This app is ready for deployment to **Vercel** or **Netlify**.

### Vercel

Add a `vercel.json`:

```json
{
  "builds": [
    { "src": "server.js", "use": "@vercel/node" }
  ],
  "routes": [
    { "src": "/(.*)", "dest": "server.js" }
  ]
}
```

### Netlify

Add a `netlify.toml`:

```toml
[build]
command = "npm install"
publish = "."

[[redirects]]
from = "/*"
to = "/server.js"
status = 200
```
