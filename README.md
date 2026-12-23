# YourStars

Meet the people born under your sky. Enter when and where you were born, see your Vedic birth chart, and join the circles of people who share your placements.

- `front/` is the website: React and Vite. Vercel project `yourstars`.
- `server/` is the API: Express and MongoDB. Vercel project `yourstars-lj6b`.

## How it works

1. The chart is worked out in the browser (sidereal zodiac, Lahiri ayanamsa, whole sign houses). Nothing is sent anywhere until someone signs in.
2. Every placement is a circle, for example `/circles/moon-in-leo`. Planets in the same sign also make a shared circle, such as `/circles/moon-jupiter-in-sagittarius`. Circles follow from the chart, so nobody creates or joins them by hand.
3. Only people with a placement can post in its circle. The exception is the sign the Moon is in today: that circle is open to everyone until the Moon moves on.
4. "Compare" makes a link that holds a first name and signs, never birth details.

## Run it locally

You need [Node](https://nodejs.org) 20.19 or newer. Nothing else.

```bash
node local.mjs
```

This installs what is missing and starts the API and the website, which opens on http://localhost:3006. The first run also downloads MongoDB and can take a few minutes. Ctrl+C stops everything.

- The database is a throwaway one with 80 sample people. It is wiped each time you stop, and it can never reach the live data.
- Google sign-in is the real one. It works on `localhost` because that is in Firebase's authorised domains.
- To test as two people, sign in with a second Google account in a private window.
- Changes to the website show up straight away. After changing `server/`, stop and start again.

To run the API against your own MongoDB instead, copy `server/.env.example` to `server/.env`, then run `npm run dev` in `server/` and in `front/`.

## Tests

```bash
cd front && npm test
```

```bash
cd server && npm test
```

The API tests need MongoDB. They use a throwaway database and delete it afterwards. Set `TEST_MONGO_URI` if yours is not on `127.0.0.1:27017`.

## Settings

| Where | Name | Needed | What it is |
| --- | --- | --- | --- |
| server | `MONGO_URI` | yes | MongoDB connection string |
| server | `FIREBASE_PROJECT_ID` | no | Defaults to `yourstars-911b9` |
| front | `VITE_API_URL` | no | Defaults to the live API |

Set these in Vercel under Project settings, Environment Variables. Never commit `.env`. The Firebase values in `front/src/lib/firebase.js` are public by design; access is controlled by the list of authorised domains in the Firebase console.

## Where things are

| Path | What is there |
| --- | --- |
| `front/src/astro/` | Planet positions, circles, matching, rarity, the written readings and prompts |
| `front/src/pages/` | One file per page |
| `front/src/components/` | The sky wheel, forms, navigation |
| `front/src/styles/tokens.css` | The four colour themes: dawn, day, dusk, night |
| `front/scripts/` | Rebuild the city list and the 10,000 sample births behind the rarity numbers |
| `server/src/routes/` | One file per part of the API |

## API

`GET /` is public and says whether the database is connected. Everything else needs `Authorization: Bearer <Firebase ID token>`.

| Route | What it does |
| --- | --- |
| `GET PUT PATCH DELETE /me` | Your chart and settings. Delete removes your data |
| `GET /people` | People who share the most placements with you |
| `GET /circles?slugs=` | How many people and conversations each circle has |
| `GET /circles/recent` | Latest conversations |
| `GET /circles/:slug` | One circle |
| `POST /circles/:slug/discussions` | Start a conversation |
| `GET /discussions/:id` | One conversation |
| `POST /discussions/:id/messages` | Reply |
| `PUT /messages/:id/same` | "Same here" on or off |
| `DELETE /messages/:id` | Delete your own message |
| `POST /messages/:id/report` | Report a message |

Place names come from [GeoNames](https://www.geonames.org/), CC BY 4.0.
