# Movies Watch List (React + Vite)

## Features
1. Add a movie and remove it from the list
2. Write, edit and save a comment review for each movie
3. Rate each movie with clickable stars (click the same star again to clear)
4. The rating is also shown as star emojis, e.g. ⭐⭐⭐ (3/5)
5. The list is saved in the browser (localStorage), so it survives a refresh

## Run
1. Install Node.js (LTS) from https://nodejs.org
2. Open this folder in VS Code
3. Open the terminal (Ctrl + `)
4. npm install
5. npm run dev
6. Open the link shown (usually http://localhost:5173)

Do NOT open index.html with Live Server (port 5500): the browser cannot run
.jsx files, so the page stays blank. Always use `npm run dev`.

## Structure
src/
  main.jsx               entry point
  App.jsx                owns the movies array (add / remove / rate / review)
  components/
    MovieForm.jsx        form to add a movie
    MovieCard.jsx        one movie: stars, emoji count, edit review, remove
    StarRating.jsx       clickable 1-5 star control
  hooks/useLocalStorage.js   useState that persists
  styles.css             dark theme
