# JavaScript Function Reference

This reference covers the application functions and the meaningful inline browser callbacks in the current site. Route paths below are the public paths after `routeImporter` mounts each router.

## Server Startup And Helpers

### [`app.js`](../app.js)

- **Request token middleware `(req, res, next)`**: Reads `req.cookies.token`, verifies it with `verifyToken`, and makes a valid decoded payload available to EJS as `res.locals.user`. Calls `next()` whether or not a token exists.
- **Rate-limit middleware**: Created with `express-rate-limit` and applied globally. The configured limit is 1,000 requests per five-minute window; the nearby source comment says 20 and is stale.
- **Server listen callback**: Logs the port after Express starts listening. The port comes from `PORT`, or defaults to 3000.

### [`functions/routeImporter.js`](../functions/routeImporter.js)

- **`importRoutes(app, routeFolderPath)`**: Reads the route directory, requires each file, and mounts its router using the filename as a URL prefix. The `base` router is mounted at `/`; other modules are mounted at `/<filename>`. Logs each mount. It is declared `async`, but currently performs no awaited work.

### [`functions/mongoHandler.js`](../functions/mongoHandler.js)

- **`Mongo()`**: Reads `MongoURI`, starts `mongoose.connect`, and logs either connection success or failure. The connection promise is handled internally, but `Mongo()` does not return or await it.

### [`functions/jwtHandler.js`](../functions/jwtHandler.js)

- **`generateToken(user, expires = '1h')`**: Signs a JWT containing `{ userId: user.Username }` with `JWT_SECRET`, using the provided expiry or one hour by default. Returns the token string.
- **`verifyToken(token)`**: Synchronously verifies a JWT and returns its decoded payload. On verification failure, logs the error and returns `undefined`. It does not accept a callback.

## Base Routes

### [`routes/base.js`](../routes/base.js)

- **`GET /` handler**: Renders `index.ejs` with the title `Home`.
- **`GET /about` handler**: Attempts to render `about.ejs`; that view is absent.
- **`GET /contact` handler**: Attempts to render `contact.ejs`; that view is absent.
- **`GET /writeups` handler**: Attempts to render `writeups/writeups.ejs`; that view is absent.
- **`GET /writeups/:id` handler**: Reads the route parameter, checks for `docs/writeups/:id.md` with `fs.existsSync`, and renders the writeup view with a static-file URL if it exists. Otherwise sends a 404 response.
- **`GET /login` handler**: Renders `auth/login.ejs` with the title `Login`.
- **`GET /register` handler**: Renders `auth/register.ejs` with the title `Register`.

## Authentication Routes

### [`routes/auth.js`](../routes/auth.js)

- **`POST /auth/login` handler**: Reads `username` and `password` from the request body, queries the User model by `Username`, and hashes the submitted password using the stored salt. Returns 401 for a missing user or hash mismatch, 500 for a hashing error, or a success JSON response with a token and a 15-minute HTTP-only cookie.
- **`POST /auth/register` handler**: Reads `username`, `email`, and `password`; attempts a duplicate-username lookup, hashes the password, creates a User model, and intends to save it, set a 15-minute HTTP-only cookie, and return a token. The lookup is not awaited before hashing/saving; additionally, the `.then((err) => ...)` callback treats the resolved saved document as an error. The intended success response is therefore unreliable.
- **`GET /auth/logout` handler**: Sends the literal response `Logout route`. It does not expire or clear the token cookie.
- **`GET /auth/profile` handler**: Reads a bearer token from the `Authorization` header and intends to verify it and return account details. The current implementation passes a callback to the synchronous `verifyToken`, so the callback is never invoked; it also uses an array-style lookup and lowercase properties that do not match the Mongoose model's field names.

The `hasher` value in this module is a configured `pbkdf2-password` instance; it is called with a callback to hash a new password or compare a password using a stored salt.

## Formula Routes

### [`routes/formula.js`](../routes/formula.js)

- **`isAuthenticated(req, res, next)`**: Checks only whether `req.cookies.token` exists. Calls `next()` if present and redirects to `/login` otherwise. It does not verify the token.
- **`GET /formula/search/:id` handler**: Finds a formula by MongoDB ID. Renders `formulas/formula.ejs` with the document, or sends a 404 response when no document exists.
- **`GET /formula/all-formulas` handler**: Renders the formula library view.
- **`GET /formula/all-data` handler**: Queries all formulas, sorts by `createdAt` descending, converts records to plain objects with `.lean()`, and returns `{ formulas }` as JSON. Logs failures and returns a JSON 500 response.
- **`GET /formula/create` handler**: Runs `isAuthenticated`, then renders the formula creation view.
- **`POST /formula/create` handler**: Reads formula fields from the body, splits comma-separated variables/tags/contributors, parses `Constances` as JSON, saves a Formula document, and redirects to its detail route. Logs save failures and returns status 500. There is no authentication middleware on this POST route.
- **`GET /formula/formula/:filter` handler**: Finds formulas whose `Tags` array includes the route parameter. Returns a JSON message and records, or a JSON 404 when no formulas match.
- **`GET /formula/all` handler**: Renders the same formula library view as `/formula/all-formulas`.

## Browser Functions And Callbacks

### [`views/index.ejs`](../views/index.ejs)

- **Fetch response callback**: Requests `/formula/?filter=popular`, rejects non-success responses, and parses JSON.
- **Fetch success callback**: Extracts the formula list, clears the popular-formula container, and displays an empty state or creates one card per formula.
- **Per-formula callback**: Creates a card and fills its text fields from expected lower-case properties (`name`, `description`, `author`, `id`). This does not match the Formula model/API shape, and the URL does not match the detail route.
- **Fetch error callback**: Replaces the popular section with an unavailable message.

### [`views/auth/login.ejs`](../views/auth/login.ejs)

- **Form submit callback**: Prevents native form submission, reads form values, posts JSON to `/auth/login`, parses JSON, and redirects to `/` when the response contains a token. The payload also reads an email field that the login form does not provide; the server ignores that extra property.

### [`views/auth/register.ejs`](../views/auth/register.ejs)

- **Form submit callback**: Prevents native submission, posts username, email, and password as JSON to `/auth/register`, parses JSON, and redirects to `/` when a token is returned.

### [`views/formulas/allFormulas.ejs`](../views/formulas/allFormulas.ejs)

The page's immediately invoked function expression (IIFE) owns the library state and event listeners.

- **`escapeHtml(value)`**: Converts a value to a string and escapes HTML-significant characters before insertion into markup.
- **`getTags(formula)`**: Returns the formula's tags when they are an array; otherwise returns an empty array.
- **`renderTags(tags)`**: Renders up to three tags as escaped tag elements.
- **`renderCards(items)`**: Marks the results as loaded, shows an empty message for no matches, or creates linked cards with escaped formula details.
- **`matchesVariableFilter(formula)`**: Tests whether a formula matches the selected exact variable count or the three-or-more option.
- **`applyFilters()`**: Applies text, tag, and variable-count filters; sorts by name or creation date; updates the result count and clear-filter button; and renders matching cards.
- **`populateTags()`**: Collects unique tags from the loaded formulas, sorts them, and adds escaped options to the tag selector.
- **Control event callbacks**: Re-run `applyFilters()` when search, tag, variable count, or sort changes. The clear button resets every control and reapplies the default view.
- **Fetch callbacks**: Load `/formula/all-data`, populate the tag selector, and apply initial filters; on failure, show an unavailable state.

### [`views/formulas/formula.ejs`](../views/formulas/formula.ejs)

The IIFE initializes calculator fields from the saved formula and uses Math.js to evaluate expressions and Plotly to graph them.

- **`addInput(container, name, value, labelPrefix)`**: Creates a labeled numeric input and appends it to the supplied container.
- **`compile()`**: Normalizes supported `Math.*` names and implicit products between known symbols, then compiles the expression with Math.js.
- **`getValues(names, container)`**: Reads the named numeric controls and returns their values as numbers.
- **`draw()`**: Reads variable and constant values, compiles/evaluates the expression, samples a 121-point graph around the chosen horizontal-axis input, updates the result output, and renders the plot.
- **`calculate(event)`**: Optionally prevents form submission, calls `draw()`, and displays a user-facing error if evaluation or graphing fails.
- **Input, submit, and resize callbacks**: Call `calculate()` when values change, the form submits, or the window resizes. An initial call renders the calculator and graph.

### [`views/formulas/formulaCreate.ejs`](../views/formulas/formulaCreate.ejs)

The IIFE manages expression parsing, sample inputs, constant serialization, preview evaluation, and submission validation.

- **`getOutputVariable()`**: Treats a valid identifier to the left of `=` as the expression's output variable.
- **`getExpressionSymbols()`**: Extracts identifiers from the right-hand expression; it splits certain two-lowercase-letter tokens into separate symbols to support implicit multiplication.
- **`getVariables()`**: Parses the comma-separated variable field, removes invalid identifiers and the output variable, and returns unique variable names.
- **`getConstants()`**: Finds expression symbols that are not declared variables, the output variable, or known Math names/functions.
- **`renderInputGroup(container, names, previousValues, prefix, defaultValue)`**: Rebuilds a group of labeled numeric inputs, preserving prior values when possible and otherwise applying a default.
- **`renderVariableInputs()`**: Recalculates variable and constant names, preserves existing input values, rebuilds both input groups, updates the constants label, and synchronizes the hidden constants field.
- **`compile()`**: Validates that at least one variable exists, extracts the right-hand expression, normalizes Math names and implicit products, and returns variable names, constant names, and a compiled Math.js expression.
- **`getValues(names, container)`**: Reads named numeric inputs as numbers.
- **`syncConstants()`**: Serializes current constant values into the hidden `Constances` form field as JSON.
- **`draw()`**: Compiles and evaluates the expression, updates the sample result, and plots a 121-point graph around the current horizontal-axis input.
- **`update()`**: Calls `draw()` and turns parsing/evaluation failures into preview status text; logs the underlying error to the console.
- **Input callbacks**: Rebuild preview inputs after variable or expression edits, redraw after general form changes, and synchronize constants when a constant input changes.
- **Symbol-button callback**: Inserts the selected symbol at the current expression selection and returns focus to the expression field.
- **Submit callback**: Validates compilation and evaluation before allowing the form POST; prevents submission and refreshes the error state on failure.
- **Resize callback**: Refreshes the graph when the window size changes. The IIFE also performs the initial input render and preview update.

### Shared Template Scripts

- **[`views/partials/header.ejs`](../views/partials/header.ejs), saved-theme initializer**: Reads `mcc-theme` from `localStorage` and sets the root element's theme before the page is displayed.
- **Header DOM-ready callback**: Sets the selector to the current theme and saves theme changes to the root element and `localStorage`.
- **[`views/partials/footer.ejs`](../views/partials/footer.ejs), cookie-notice IIFE**: Shows the notice when `cookiesAccepted` is not present in `localStorage`.
- **Cookie accept callback**: Stores the acceptance flag and hides the notice.
- **[`views/writeups/writeup.ejs`](../views/writeups/writeup.ejs)**: Has no application-defined functions. It selects among HTML, an external Markdown source, inline Markdown, or an unavailable message; the Markdown component is loaded externally.
- **[`views/english/paperScore.ejs`](../views/english/paperScore.ejs)**: Has no functions and is currently a placeholder template.

## Function-Free Modules

- [`schemas/formula.js`](../schemas/formula.js) defines the Formula Mongoose schema and model; it declares no application functions.
- [`schemas/user.js`](../schemas/user.js) defines the User Mongoose schema and model; it declares no application functions.
- The CSS files define presentation rules and contain no JavaScript functions.