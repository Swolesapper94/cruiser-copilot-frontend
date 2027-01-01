# Jess preview

Use a Vercel preview with Standard Protection enabled. The optional API credential is a server-only secret, restricted to Responses write in a dedicated project and scoped only to the reviewed branch. Never put it into a public variable or a local HTML file. Usage can be filtered by project and key on the OpenAI dashboard. No model is called without the key.

The server searches the full exported public HDJ81 graph. The model sees a shortlist of public records, the current part ID, the quoted part IDs and the typed question. It returns a lookup type and a validated target. Prices, tax, choices and advisor notes stay in the browser. The app does not send the rest of the chat history. Do not type personal information into the input. The reference is a catalog snapshot. Vehicle-specific diagnosis and fit require shop confirmation.

## Click tests

1. Open / and select Ask Jess. Choose “Where is the thermostat?” then Show in 3D. Check the radiator view opens at the thermostat. View Jess’s instructions shows the exact prompt. A successful model lookup displays the model label. Reference search can operate without the model.
2. Open /?visit=customer and ask “How much without the bumper?” Expect $255 before tax for the sample visit. The estimate remains unchanged.
3. Open /goodes-visit.html. Follow the clickable test plan, add the bumper, prepare the simulated messages and open the customer link. Ask Jess “How much without the bumper?” Expect $258.71 including the simulated tax. Ask whether the inspection fee counts toward a repair. Forward the question to the demo shop, reply as the advisor, and complete the walkthrough. No real messages, orders or approvals are sent.
4. Run npm run check:jess to verify reference coverage, mock the provider contract, check invalid inputs and validate sample totals independently of browser tests.

Run npm run build before npm start. The preview build script regenerates the standalone walkthrough from the application scene, data, and lookup client. Production builds exclude the walkthrough and disable Jess. The per-instance traffic throttle supplements deployment protection and is insufficient for a public launch.
