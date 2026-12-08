# Site Guide

This document describes the parts of the MCC Capstone site that are present in the repository and how requests move through them. For a function-by-function inventory, see the [JavaScript function reference](function-reference.md).

For ReadMe.com's API reference, import the [OpenAPI specification](openapi.yaml). It covers the JSON and form endpoints; rendered EJS pages and browser-only behavior remain documented in this guide.

## Project Structure

| Location | Responsibility |
| --- | --- |
| [`app.js`](../app.js) | Starts Express, configures middleware and static folders, and imports route modules. |
| [`routes/`](../routes/) | Defines the base, authentication, and formula HTTP routes. |
| [`views/`](../views/) | EJS page templates rendered by Express. |
| [`views/partials/`](../views/partials/) | Shared navigation, theme picker, footer, and cookie notice. |
| [`functions/`](../functions/) | Route discovery, MongoDB connection startup, and JWT helpers. |
| [`schemas/`](../schemas/) | Mongoose models for users and formulas. |
| [`css/`](../css/) | Shared theme and page-specific styling. |
| [`docs/writeups/`](writeups/) | Markdown writeups served as static files and referenced by writeup pages. |

## Pages And Features

### Home

`GET /` renders [`views/index.ejs`](../views/index.ejs). The page introduces the project and has links to browse formulas, check a paper, and create a formula or register. The popular-formula area makes a browser `fetch` request and builds cards from the response.

The home template requests `/formula/?filter=popular`, but the implemented formula filter endpoint is `GET /formula/formula/:filter`. The template also expects lower-case response fields and links to `/formula/:id`, while the formula model uses capitalized fields and the detail route is `/formula/search/:id`. Therefore, the popular section is not currently connected to the formula API as implemented.

### Formula Library

`GET /formula/all-formulas` and `GET /formula/all` both render [`views/formulas/allFormulas.ejs`](../views/formulas/allFormulas.ejs). The page loads all records from `GET /formula/all-data` and then filters and sorts them in the browser. Controls search name, expression, description, and tags; filter by tag and number of variables; sort by newest, oldest, or name; and clear all filters.

Formula cards link to `/formula/search/:id`. This page is backed by the `Formula` model in [`schemas/formula.js`](../schemas/formula.js).

### Formula Details And Calculator

`GET /formula/search/:id` looks up a MongoDB formula by ID and renders [`views/formulas/formula.ejs`](../views/formulas/formula.ejs), or returns 404 if it does not exist. The page displays the formula name, description, tags, contributors, and expression. Its calculator builds inputs for variables and constants, evaluates the expression with Math.js, and graphs a range around the current input with Plotly.

### Formula Creation

`GET /formula/create` renders [`views/formulas/formulaCreate.ejs`](../views/formulas/formulaCreate.ejs) when a `token` cookie is present; otherwise it redirects to `/login`. The page collects the formula name, expression, variables, tags, description, and contributor. A live preview builds sample inputs and a graph. On submission, the server splits comma-separated fields, parses the hidden `Constances` JSON value, saves a Formula document, and redirects to its detail page.

The GET check only checks for the presence of a cookie; it does not validate the token. `POST /formula/create` has no authentication middleware, so the server does not enforce the same check for submissions.

### Login And Registration

`GET /login` and `GET /register` render the corresponding templates under [`views/auth/`](../views/auth/). Login JavaScript submits credentials as JSON to `POST /auth/login`. Registration submits username, email, and password to `POST /auth/register`. The server uses `pbkdf2-password` for password hashes and JWTs for login tokens. Intended success responses set an HTTP-only `token` cookie.

The registration handler currently does not wait for its username lookup before continuing to hash and save, and its save promise treats the resolved document as an error argument. Registration success is therefore not reliably implemented. See the [function reference](function-reference.md#authentication-routes) for the handler behavior.

### Writeups

`GET /writeups/:id` checks for `docs/writeups/:id.md`, then renders [`views/writeups/writeup.ejs`](../views/writeups/writeup.ejs), which loads the Markdown using the external `md-block` component. It returns 404 when the requested file does not exist. `GET /writeups` points to a writeup-list template that is not present in the repository.

### Shared Header And Footer

[`views/partials/header.ejs`](../views/partials/header.ejs) provides the brand link, navigation, conditional links for a user local, and theme selector. The selected theme is stored in `localStorage` and applied through the root element's `data-theme` attribute. [`views/partials/footer.ejs`](../views/partials/footer.ejs) provides footer links and a cookie notice whose dismissal is stored in `localStorage`.

The templates link to `/formula/my`, `/account`, `/privacy`, and `/terms`, but no routes for those paths are registered. `/contact` is registered, but its `about` and `contact` templates are absent.

### Paper Scoring

[`views/english/paperScore.ejs`](../views/english/paperScore.ejs) is only a placeholder containing a header include and stylesheet reference. There is no `/english` route, and no grammar, plagiarism, or scoring implementation is present in the current route or view code.

## Route Map

[`functions/routeImporter.js`](../functions/routeImporter.js) mounts route files using their filenames as prefixes, except `base.js`, which is mounted at `/`.

| Method and URL | Behavior |
| --- | --- |
| `GET /` | Render home page. |
| `GET /about` | Attempts to render a missing `about` template. |
| `GET /contact` | Attempts to render a missing `contact` template. |
| `GET /writeups` | Attempts to render a missing writeup-list template. |
| `GET /writeups/:id` | Render a writeup if its Markdown file exists; otherwise 404. |
| `GET /login` | Render login page. |
| `GET /register` | Render registration page. |
| `POST /auth/login` | Verify credentials and return JSON; intended to set a token cookie. |
| `POST /auth/register` | Attempt to create a user and return JSON; currently has promise-flow issues. |
| `GET /auth/logout` | Return the text `Logout route`; does not clear the cookie. |
| `GET /auth/profile` | Intended to return profile data; current handler does not complete the intended lookup/response. |
| `GET /formula/search/:id` | Render formula details or 404. |
| `GET /formula/all-formulas` | Render formula library. |
| `GET /formula/all` | Render formula library. |
| `GET /formula/all-data` | Return formulas as JSON, newest first. |
| `GET /formula/create` | Render create form if a token cookie exists; otherwise redirect to login. |
| `POST /formula/create` | Save a formula, then redirect to its detail page. |
| `GET /formula/formula/:filter` | Return formulas with a matching tag, or JSON 404. |

## Data Models

### Formula

The Formula model stores `Name`, `Variables`, `Formula`, `Description`, `Tags`, `Contributor`, `createdAt`, and optional `Constances` (a map of numeric values). Required fields and the unique formula name are defined in [`schemas/formula.js`](../schemas/formula.js).

### User

The User model stores `Username`, `Email`, password `Hash`, password `Salt`, and `DateJoined`. Username and email are required and unique. Passwords are represented by a hash and salt rather than a plaintext field. The model is defined in [`schemas/user.js`](../schemas/user.js).

## Application Startup

The application loads environment variables, configures EJS, serves `/css`, `/scripts`, and `/docs` as static directories, parses form and JSON bodies and cookies, then installs token-reading middleware and a global rate limiter before registering routes. It starts the MongoDB connection and listens on `PORT`, defaulting to `3000`.

The codebase does not include a `scripts/` directory, despite registering it as a static folder. MongoDB startup is initiated but not awaited before the HTTP server begins listening. Configure `MongoURI` and `JWT_SECRET` in the environment for database and token features.