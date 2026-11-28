# Manara (منارة)

A calm, bilingual (English / العربية) management system for private tutors: students, groups, schedule, lessons library with PDFs and images, attendance and payments, plus a student portal.

Built with plain **HTML, CSS and JavaScript**, **Bootstrap 5**, Bootstrap Icons, **Owl Carousel** and **PDF.js**. No build step.

## Run it

Open `index.html` in a browser, or serve the folder with any static server (for example the VS Code *Live Server* extension).

On first launch the teacher creates an account. The app starts with sample data (Settings → *Load sample data* restores it).

## Features

- Teacher dashboard: today's timeline, week carousel, calendar colour-coded by class, insights
- Students filtered by grade and group, balances and payment status
- Lessons library: notes, PDFs and images, presented full-screen with a page-by-page PDF viewer
- Zoom / online-room links for each lesson and WhatsApp invites
- Payments with InstaPay / Vodafone Cash details and student payment reports
- Student portal (own lessons, materials, payments)
- English and Arabic (right-to-left) interface
- Responsive: phone bottom bar, tablet and desktop layouts

## Notes

- All data is stored in the browser (localStorage and IndexedDB). Use Settings → *Save backup file* regularly.
- Login is a same-device demo and is **not** real security; a server is needed for that.
- The logo and brand files are in `assets/logo/`.
