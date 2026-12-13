import { defineFunction } from "@aws-amplify/backend";

/** Handles every link-holder operation, the organizer's draw, and connect requests by email. */
export const exchangeApi = defineFunction({
  name: "exchange-api",
  entry: "./handler.ts",
  timeoutSeconds: 20,
  resourceGroupName: "data",
  environment: {
    SITE_URL: "https://www.mygiftlockers.com",
    FROM_ADDRESS: "My Gift Lockers <no-reply@mygiftlockers.com>",
    REPLY_TO: "hello@mygiftlockers.com",
  },
});
