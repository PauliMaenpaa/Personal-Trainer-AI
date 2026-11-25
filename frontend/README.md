### Teknologiat:

- React + Vite (https://vite.dev/)
- React Router (https://reactrouter.com/)
- Tailwind CSS (https://tailwindcss.com/)

Sovelluksen juurikansio on `frontend/app/`. Aja asennus-, kehitys- ja
build-komennot tästä kansiosta.

## Projektirakenne

```text
frontend/app/src/
├── features/
│   ├── auth/        # Kirjautumissivu ja tilin luonti
│   └── dashboard/   # Dashboard-sivu ja sen komponentit
├── data/            # Eristetty mock-data
├── types/           # Jaetut TypeScript-tyypit
├── styles/          # Globaalit tokenit sekä sivukohtaiset tyylit
├── App.tsx          # Reitit
└── main.tsx         # React- ja router-alustus

