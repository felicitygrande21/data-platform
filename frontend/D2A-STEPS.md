# D2a: build fixes (Felicity)

Do this after F1a/F1b are merged (App.vue and the views are being rewritten by Bao and Fatima).

## 1. Drop in these files (no one else is editing them)
- `vite.config.js` (ES module safe, no require/__dirname)
- `package.json` (vite + plugin-vue moved to devDependencies, unused Vue 2 `vuelidate` removed, `preview` script added)
- `index.html` (`lang="en"`)
- `.env.example` (new)

Then refresh the lockfile:

    npm install

## 2. File-name casing (breaks on Linux, hidden on Mac)
`router/index.js` imports `../views/eventdetails.vue`. If the file is `eventDetails.vue`, Mac works and Linux/CI fails.
Check, then rename in two steps so git records the case change:

    git ls-files src/views | grep -i eventdetails
    git mv src/views/eventDetails.vue src/views/eventdetails.tmp.vue
    git mv src/views/eventdetails.tmp.vue src/views/eventdetails.vue

## 3. Asset path in App.vue (breaks on Mac/Linux)
Change

    <img class="m-auto" src="@\assets\DanPersona.svg" />
to

    <img class="m-auto" src="@/assets/DanPersona.svg" alt="Data Platform logo" />

## 4. VITE_ROOT_API
    cp .env.example .env      # set VITE_ROOT_API to the backend URL
`api.js` already reads `import.meta.env.VITE_ROOT_API`. The value is baked in at build time, so rebuild after changing it.

## 5. Verify (D2-1)
    npm run build             # must exit 0
    npm run serve             # vite preview, http://localhost:4173
Log in, open a client, press refresh on `/clientdetails/<id>`. It should load, not 404.
`vite preview` already falls back to index.html for unknown paths. A real host needs the same rule (D2b).
