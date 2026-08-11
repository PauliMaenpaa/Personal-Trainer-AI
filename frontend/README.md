### Teknologiat:

- React + Vite (https://vite.dev/)
- React Router (https://reactrouter.com/)
- Chakra UI (https://chakra-ui.com/)
- Tailwind CSS (https://tailwindcss.com/)
- Zustand (https://zustand.docs.pmnd.rs/learn/getting-started/introduction)

## Projektirakenne

```text
src/
├── assets/          # Kuvat, ikonit ja muut staattiset tiedostot
├── components/      # Uudelleenkäytettävät omat komponentit (Navbar, Footer, jne.)
│   └── ui/          # Chakra UI CLI -työkalulla generoidut snippet-komponentit
├── pages/           # Sivukohtaiset komponentit (Home.jsx, About.jsx, jne.)
├── stores/          # tilanhallinta
├── App.jsx          # Reitityksen ja pääraameen määrittely
├── index.css        # Globaalit tyylit & Tailwind CSS
└── main.jsx         # Reactin ja Providerien alustuspiste

