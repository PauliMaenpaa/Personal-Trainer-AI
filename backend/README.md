# Backend (Python)

# Teknologiat

- Flask (https://pypi.org/project/Flask/)
- Python (https://www.python.org/)

# Projektirakenne (Backend)

# Personal-Trainer-AI – Backend API

Tämä hakemisto sisältää Personal-Trainer-AI -sovelluksen taustajärjestelmän (Flask REST API). Backend vastaa käyttäjien hallinnasta, autentikaatiosta, suorituskykylaskennasta (1RM), treeni- ja ravintotietojen tallennuksesta sekä AI-treeniohjelmien generoinnista.

## Teknologiat

- **Kieli & Framework**: Python 3, Flask, Flask-CORS
- **Relaatiotietokanta**: PostgreSQL + SQLAlchemy (käyttäjätiedot & profiilit)
- **Dokumenttitietokanta**: Google Firebase Firestore (treenit, ravinto & AI-ohjelmat)
- **Tunnistautuminen**: JWT (JSON Web Tokens) & Werkzeug Password Hashing
- **Laskenta**: Epleyn kaava suorituskyvyn arviointiin ja kuormitussuosituksiin (60–80 % 1RM)

---

## Kansiorakenne /backend

## Kansiorakenne

```text
backend/
├── app/
│   ├── api/
│   │   └── v1/                  # API-reitit ja päätepisteet (Blueprints)
│   │       ├── analytics.py     # 1RM- ja kuormalaskentareitit
│   │       ├── auth.py          # Rekisteröinti- ja kirjautumisreitit
│   │       ├── deps.py          # JWT-tunnistautumisen dekoraattori (@token_required)
│   │       ├── tracking.py      # Treenien ja ravinnon kirjausreitit (Firestore)
│   │       ├── users.py         # Käyttäjäprofiilin hallintareitit
│   │       └── workouts.py      # Treeniohjelmien generointi- ja hakureitit
│   ├── core/
│   │   └── config.py            # Ympäristömuuttujat ja sovellusasetukset
│   ├── db/
│   │   └── session.py           # SQLAlchemy-tietokantayhteyden alustus
│   ├── models/
│   │   └── user.py              # PostgreSQL-tietokantamalli (käyttäjät)
│   ├── schemas/
│   │   └── user.py              # Datan validointi- ja serialisointirakenteet
│   ├── services/                # Liiketoimintalogiikka ja integraatiot
│   │   ├── ai_service.py        # Treeniohjelmien generointilogiikka
│   │   ├── analytics_service.py # Epleyn kaava ja suorituskykylaskenta
│   │   ├── auth_service.py      # Käyttäjän todennus ja salasanahajautus
│   │   └── firestore_service.py # Firebase Firestore -tietokantaoperaatiot
│   ├── __init__.py
│   └── main.py                  # Flask-sovelluksen pääohjelma ja konfiguraatio
├── .env                         # Ympäristömuuttujat (ei versionhallintaan)
├── .gitignore                   # Git-ohitettavat tiedostot
├── firebase-service-account.json # Firebasen hallintatunniste (ei versionhallintaan)
├── README.md                    # Projektin ohjeet ja API-dokumentaatio
└── requirements.txt             # Python-riippuvuudet
```

## Asennus ja käyttöönotto

### 1. Virtuaaliympäristö ja riippuvuudet

Siirry `backend`-kansioon, aktivoi virtuaaliympäristö ja asenna tarvittavat paketit:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```
