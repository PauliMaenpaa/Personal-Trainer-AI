import { create } from "zustand";

export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  loading: false,
  error: null,
}));

// lisätään vielä login logiikkaa sitten kun tietokanta on saatu tehtyä ja lähetettyä pyyntöjä sinne

// teastaustarkoitukseen voitaisiin tehdä siten, että kirjaudu nappi muuttaa isAuthenticated trueksi, jotta
// päästään dashboardille
