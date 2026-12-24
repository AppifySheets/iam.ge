/*
  Tailwind config for privacy.html and terms.html, built into /privacy.css by tailwind/build.sh.
  This is now the only Tailwind build: the entry pages use the hand-written entry.css. The page
  still uses the earlier teal accent; moving it to the entry pages' blue is a design decision of
  its own.
*/
module.exports = {
    darkMode: 'class',
    content: ['privacy.html', 'terms.html'],
    theme: {
        extend: {
            colors: {
                accent: {
                    300: '#5eead4',
                    400: '#2dd4bf',
                    500: '#14b8a6',
                    600: '#0d9488',
                    700: '#0f766e',
                    900: '#134e4a',
                    950: '#042f2e',
                }
            }
        }
    }
}
