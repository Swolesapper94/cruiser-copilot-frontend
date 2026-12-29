# Build and shop estimates

Explore, Build and Work share the map frame. Build leaves the inspection scene mounted and switches the catalog, viewport tools and editor in place. The draft survives mode changes. Full-truck mode shares the viewing direction. Returning to an inspection preserves its selected component and original camera.

## Customer

- Add a supplier listing from Shop parts on desktop or Parts on a phone. The regular selectors remain available for custom options. A related dropdown change removes incompatible product and price choices. Models are illustrative and retain the existing mounting links, comparison, axle travel and separation controls.
- Open My truck to enter details or copy the active Garage vehicle’s family, year, engine and market. Choose the airbag status explicitly. The local photo is a reference beside the model. Opening a photo never sends it to a server. Save build retains visual settings and parts prices on this device. Use Export JSON to carry a reviewed estimate with inspections to another device.
- In Explore, open an individual component, then Request inspection. Cost now includes this location beside any accessories. Enter a symptom or equipment details manually. Diagram and component IDs are never sold as order numbers.
- Enter parts, hours, rate, any shared time deduction, freight, fees and tax. Blank means pending. The shop confirms fitment, stock and charges. Check the vehicle before sending. Review the exact data before choosing an email draft, printing, exporting or sending to an invited shop.
- For direct delivery, check the shop code, confirm the named recipient, send once and copy the private receipt. Use Cost → Track a request to check the response and changes. Keep the receipt private. It works for 30 days unless the shop removes the request earlier.

## Shop operator

Sign in to the configured Garage owner account, open Garage → Shop inbox, create a one-time invitation and share the code privately. Refresh the inbox for new work. Review the original request and amounts. Send a note with a preliminary review, or confirm all costs and checks to publish a reviewed quote. Each revision compares with the customer's original. This pilot supports one shop per private Garage installation. There is no automatic ordering, payment, work authorization or email delivery.

## Maintenance

The backend catalog and vehicle graph define product IDs and mounting targets. Keep the shopQuote.ts contract identical across repositories. Verify the five source links and update observed and expires when renewing the 30-day reference prices. A sold-out or unpriced option requires a shop amount. The existing vehicle export stays unchanged. Regenerate the two sets of 32 fallback views with node scripts/build-shop-views.mjs from the frontend after changing the catalog geometry. They illustrate the 1992 reference and the five matching options only.

Run the standard verification commands plus browser specs for build-studio, shop and view-motion. Test private delivery using an isolated store. Real shop submissions are outside release testing.
