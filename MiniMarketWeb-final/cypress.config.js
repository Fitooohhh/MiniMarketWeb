import { defineConfig } from 'cypress'

export default defineConfig({
  video: false,
  viewportWidth: 1440,
  viewportHeight: 900,
  screenshotOnRunFailure: true,
  retries: { runMode: 1, openMode: 0 },
  e2e: {
    baseUrl: 'https://localhost:3000',
    chromeWebSecurity: false,
    specPattern: 'cypress/e2e/**/*.cy.{js,jsx,ts,tsx}',
    supportFile: 'cypress/support/e2e.js',
  },
})
