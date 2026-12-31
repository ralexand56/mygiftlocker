import { a, defineData, type ClientSchema } from "@aws-amplify/backend";
import { eventReminders } from "../functions/event-reminders/resource";
import { exchangeApi } from "../functions/exchange-api/resource";
import { authMessage } from "../functions/auth-message/resource";
import { giftIdeas } from "../functions/gift-ideas/resource";

/**
 * Data model. Mirrors the TypeScript types in packages/core.
 *
 * Access model:
 *  - Signed-in users (organizers / locker owners) read and write their own rows
 *    directly. Ownership is the Cognito `sub` (identityClaim("sub")).
 *  - Everyone else uses a link. Link holders call the custom operations at the
 *    bottom (API key), which run in the `exchange-api` function. That function
 *    checks the secret token in the link, so a participant only ever sees their
 *    own wishlist and their own match.
 */
const schema = a
  .schema({
    PartialDate: a.customType({
      month: a.integer().required(),
      day: a.integer().required(),
      year: a.integer(),
    }),

    PersonKind: a.enum(["adult", "child"]),

    /** Someone in a locker. Created by the owner, or by an invitee via `submitInvite`. */
    Profile: a
      .model({
        ownerSub: a.string(),
        name: a.string().required(),
        kind: a.ref("PersonKind").required(),
        relationship: a.string(),
        color: a.string(),
        /** SizeProfile from @mgl/core, always stored in US sizing. */
        sizes: a.json(),
        /** Address from @mgl/core. */
        address: a.json(),
        /** PaymentHandles from @mgl/core (money gifts). Private unless shared. */
        payments: a.json(),
        birthday: a.ref("PartialDate"),
        anniversary: a.ref("PartialDate"),
        favorites: a.json(),
        /** For child profiles: Cognito subs of guardians who can edit. */
        guardians: a.string().array(),
        fromInviteId: a.id(),
        /** Owner-set: HolidayId[] from @mgl/core (christmas, valentines, mothers-day, fathers-day). */
        holidays: a.string().array(),
        /** Owner's private note about this person. Never returned to link holders. */
        ownerNote: a.string(),
        /** Owner-set: occasions already gifted (gift keys from @mgl/core). Never returned to link holders. */
        gifted: a.string().array(),
        /** Set when this card is linked to the person's own profile (Connection). */
        connectionId: a.id(),
        syncedAt: a.datetime(),
        connectionEnded: a.boolean(),
        /** Owner-only: storage paths of up to 5 photos (adults only), used for gift ideas. */
        photos: a.string().array(),
        /** The last gift list ({ ideas, request, at }), so reopening it is free. */
        giftIdeas: a.json(),
        /** GalleryItem[] from @mgl/core: saved by the owner, or synced (their "people" items only). */
        gallery: a.json(),
      })
      .authorization((allow) => [allow.ownerDefinedIn("ownerSub").identityClaim("sub"), allow.ownersDefinedIn("guardians").identityClaim("sub")]),

    /** The signed-in user's own sizes, dates and favorites. One per account; not part of their locker. */
    SelfProfile: a
      .model({
        ownerSub: a.string().required(),
        name: a.string().required(),
        sizes: a.json(),
        address: a.json(),
        /** PaymentHandles from @mgl/core (money gifts). Private unless shared. */
        payments: a.json(),
        birthday: a.ref("PartialDate"),
        anniversary: a.ref("PartialDate"),
        favorites: a.json(),
        /** Owner-only: up to 5 photos of themselves (never synced), used for their own gift ideas. */
        photos: a.string().array(),
        /** Their last "ideas for me" list. */
        giftIdeas: a.json(),
        /** GalleryItem[] from @mgl/core. Items marked "me" never leave this row. */
        gallery: a.json(),
      })
      .identifier(["ownerSub"])
      .authorization((allow) => [allow.ownerDefinedIn("ownerSub").identityClaim("sub")]),

    /** declined: a connect request the recipient turned down (its link stops working). */
    InviteStatus: a.enum(["pending", "accepted", "revoked", "declined"]),

    /** "Please share your sizes with me." The link carries the Invite id. */
    Invite: a
      .model({
        ownerSub: a.string(),
        fromName: a.string().required(),
        toName: a.string(),
        ask: a.json().required(),
        note: a.string(),
        status: a.ref("InviteStatus"),
        acceptedProfileId: a.id(),
        /** "connect": asks the person on an existing card (targetProfileId) to link their own profile. */
        purpose: a.string(),
        /** The card this is about. Without a purpose: their answers fill it in instead of adding a new card. */
        targetProfileId: a.id(),
        /** One-time secret returned only to whoever answered; required to connect that card. */
        claimToken: a.string(),
        /** Connect links: ConnectionShares the sender offers back (two-way). Their consent, set when they make the link. */
        shareBack: a.json(),
        /**
         * Connect by email: the address the request was sent to (lower case). Set only by
         * sendConnectRequest; it puts the request in that person's in-app inbox once they sign in.
         */
        toEmail: a.string(),
      })
      .secondaryIndexes((index) => [index("toEmail")])
      .authorization((allow) => [allow.ownerDefinedIn("ownerSub").identityClaim("sub")]),

    GiftJobStatus: a.enum(["pending", "running", "done", "error"]),

    /**
     * One "find the perfect gift" run. The owner creates it (status pending) and calls
     * findGifts; the gift-ideas function fills in ideas or an error. The owner polls it.
     */
    GiftJob: a
      .model({
        ownerSub: a.string().required(),
        profileId: a.id().required(),
        /** What they asked for in their own words ("under $50, something for her garden"). */
        request: a.string(),
        locale: a.string(),
        status: a.ref("GiftJobStatus"),
        /** GiftIdea[] from @mgl/core. */
        ideas: a.json(),
        error: a.string(),
      })
      .authorization((allow) => [allow.ownerDefinedIn("ownerSub").identityClaim("sub").to(["create", "read", "delete"])]),

    /** "ownerSub#YYYY-MM-DD": gift lists run that day, for the daily cap. */
    GiftUsage: a
      .model({
        id: a.id().required(),
        ownerSub: a.string().required(),
        count: a.integer().required(),
      })
      .authorization((allow) => [allow.ownerDefinedIn("ownerSub").identityClaim("sub").to(["read"])]),

    /** "ownerSub#YYYY-MM-DD": connect-request emails sent that day, for the daily cap. */
    SendUsage: a
      .model({
        id: a.id().required(),
        ownerSub: a.string().required(),
        count: a.integer().required(),
      })
      .authorization((allow) => [allow.ownerDefinedIn("ownerSub").identityClaim("sub").to(["read"])]),

    /**
     * Picks: products the site owner showcases (see @mgl/core picks.ts). Anyone can read them
     * (the shelf shows to visitors too); only the "admins" Cognito group can change them.
     */
    Pick: a
      .model({
        title: a.string().required(),
        brand: a.string(),
        price: a.float(),
        currency: a.string(),
        url: a.string().required(),
        /** https URL, or a storage path under picks/ (public read). */
        image: a.string(),
        note: a.string(),
        tags: a.string().array(),
        badge: a.string(),
        featured: a.boolean(),
        sortOrder: a.integer(),
        active: a.boolean(),
      })
      .authorization((allow) => [allow.publicApiKey().to(["read"]), allow.authenticated().to(["read"]), allow.groups(["admins"])]),

    /** Site-wide settings the owner edits on the website (id = setting name, e.g. "picksName"). */
    SiteSetting: a
      .model({
        id: a.id().required(),
        value: a.string(),
      })
      .authorization((allow) => [allow.publicApiKey().to(["read"]), allow.authenticated().to(["read"]), allow.groups(["admins"])]),

    // A member-selected snapshot for one connection. Recipients can only
    // read via connectionPortrait, which checks the live connection each time.
    ConnectionPortrait: a
      .model({
        connectionId: a.id().required(),
        memberSub: a.string().required(),
        jpeg: a.string().required(),
      })
      .identifier(["connectionId"])
      .authorization((allow) => [allow.ownerDefinedIn("memberSub").identityClaim("sub").to(["read"])]),

    ConnectionStatus: a.enum(["active", "ended"]),

    /**
     * A locker card (profileId, owned by ownerSub) kept in sync with memberSub's own profile.
     * Both sides can read it; every change goes through the exchange-api function.
     */
    Connection: a
      .model({
        ownerSub: a.string().required(),
        memberSub: a.string().required(),
        profileId: a.id().required(),
        ownerName: a.string(),
        memberName: a.string(),
        /** ConnectionShares from @mgl/core. */
        shares: a.json(),
        status: a.ref("ConnectionStatus"),
        syncedAt: a.datetime(),
        endedAt: a.datetime(),
      })
      .secondaryIndexes((index) => [index("memberSub"), index("ownerSub")])
      .authorization((allow) => [
        allow.ownerDefinedIn("ownerSub").identityClaim("sub").to(["read"]),
        allow.ownerDefinedIn("memberSub").identityClaim("sub").to(["read"]),
      ]),

    ExchangeStatus: a.enum(["open", "drawn"]),

    Exchange: a
      .model({
        adminSub: a.string(),
        /** The organizer's own Participant row (they play too). */
        organizerParticipantId: a.id(),
        name: a.string().required(),
        date: a.date(),
        budgetAmount: a.float(),
        currency: a.string(),
        message: a.string(),
        wishCount: a.integer().required(),
        singleLoop: a.boolean(),
        status: a.ref("ExchangeStatus"),
        /** [participantId, participantId][] */
        exclusions: a.json(),
        /** Earlier rounds' assignments, to avoid repeats. */
        previous: a.json(),
        drawnAt: a.datetime(),
      })
      .authorization((allow) => [allow.ownerDefinedIn("adminSub").identityClaim("sub")]),

    Participant: a
      .model({
        exchangeId: a.id().required(),
        /** Copied from the exchange so the organizer can manage participants. */
        adminSub: a.string(),
        name: a.string().required(),
        email: a.string(),
        /** Secret in the participant's private link. */
        token: a.string().required(),
        /** For kids: the organizer or parent who manages their wishes. */
        managedBySub: a.string(),
        /** WishItem[] from @mgl/core */
        wishlist: a.json(),
        /** SharedProfile from @mgl/core: sizes and favorites they chose to show their Santa. */
        shared: a.json(),
        joinedAt: a.datetime(),
      })
      .secondaryIndexes((index) => [index("exchangeId")])
      .authorization((allow) => [allow.ownerDefinedIn("adminSub").identityClaim("sub")]),

    Assignment: a
      .model({
        exchangeId: a.id().required(),
        adminSub: a.string(),
        giverId: a.id().required(),
        receiverId: a.id().required(),
      })
      .secondaryIndexes((index) => [index("exchangeId")])
      // The organizer may "peek"; participants only see their own via `getMyExchange`.
      .authorization((allow) => [allow.ownerDefinedIn("adminSub").identityClaim("sub").to(["read"])]),

    // ---- Link-holder operations (no account needed) -----------------------
    getPublicExchange: a
      .query()
      .arguments({ exchangeId: a.id().required() })
      .returns(a.json())
      .authorization((allow) => [allow.publicApiKey(), allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    joinExchange: a
      .mutation()
      .arguments({ exchangeId: a.id().required(), name: a.string().required(), email: a.string(), wishlist: a.json(), shared: a.json() })
      .returns(a.json())
      .authorization((allow) => [allow.publicApiKey(), allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    getMyExchange: a
      .query()
      .arguments({ exchangeId: a.id().required(), token: a.string().required() })
      .returns(a.json())
      .authorization((allow) => [allow.publicApiKey(), allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    saveWishlist: a
      .mutation()
      .arguments({ exchangeId: a.id().required(), token: a.string().required(), wishlist: a.json().required() })
      .returns(a.json())
      .authorization((allow) => [allow.publicApiKey(), allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    /** Share (or with null, stop sharing) sizes and favorites with whoever draws you. */
    saveShared: a
      .mutation()
      .arguments({ exchangeId: a.id().required(), token: a.string().required(), shared: a.json() })
      .returns(a.json())
      .authorization((allow) => [allow.publicApiKey(), allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    getPublicInvite: a
      .query()
      .arguments({ inviteId: a.id().required() })
      .returns(a.json())
      .authorization((allow) => [allow.publicApiKey(), allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    submitInvite: a
      .mutation()
      .arguments({ inviteId: a.id().required(), profile: a.json().required(), kids: a.json() })
      .returns(a.json())
      .authorization((allow) => [allow.publicApiKey(), allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    // ---- Reminder emails ----------------------------------------------------
    /** One per locker owner. The token goes in the unsubscribe link (no sign-in needed). */
    ReminderSettings: a
      .model({
        ownerSub: a.string().required(),
        remindersOff: a.boolean(),
        unsubscribeToken: a.string().required(),
        /** Language for reminder emails (Locale from @mgl/core); set from the website. */
        locale: a.string(),
      })
      .identifier(["ownerSub"])
      .secondaryIndexes((index) => [index("unsubscribeToken")])
      .authorization((allow) => [allow.ownerDefinedIn("ownerSub").identityClaim("sub").to(["read"])]),

    /** "ownerSub#YYYY-MM-DD": written before sending so a retried run never emails twice. */
    ReminderLog: a
      .model({
        id: a.id().required(),
        ownerSub: a.string().required(),
        count: a.integer(),
      })
      .authorization((allow) => [allow.ownerDefinedIn("ownerSub").identityClaim("sub").to(["read"])]),

    /** From the email's unsubscribe link: turn reminders off (or back on). */
    setReminders: a
      .mutation()
      .arguments({ token: a.string().required(), enabled: a.boolean().required() })
      .returns(a.json())
      .authorization((allow) => [allow.publicApiKey(), allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    /** Signed in: the language to send this owner's reminder emails in. */
    setMyLocale: a
      .mutation()
      .arguments({ locale: a.string().required() })
      .returns(a.json())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    // ---- Connections (signed in) -------------------------------------------
    /**
     * Link the caller's own profile to the card an invite created (or targets).
     * addBack: on connect links that offer it, also keep the sender's profile in the caller's
     * locker, on backProfileId (one of the caller's cards) or a new card.
     */
    connectProfile: a
      .mutation()
      .arguments({ inviteId: a.id().required(), shares: a.json(), claimToken: a.string(), addBack: a.boolean(), backProfileId: a.id() })
      .returns(a.json())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    /**
     * Connect by email: send the connect link the caller made (inviteId) to an email address.
     * The same email goes out whether or not that address has an account, and the answer is the
     * same either way, so nobody can use it to find out who's a user. Capped per day.
     */
    sendConnectRequest: a
      .mutation()
      .arguments({ inviteId: a.id().required(), email: a.string().required(), locale: a.string() })
      .returns(a.json())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    /** Pending connect requests sent to the caller's email address (their in-app inbox). */
    myConnectRequests: a
      .query()
      .returns(a.json())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    /** Turn down a connect request sent to the caller's email address. */
    declineConnectRequest: a
      .mutation()
      .arguments({ inviteId: a.id().required() })
      .returns(a.json())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    /** Copy the caller's own profile onto every card they're connected to. */
    syncMyProfile: a
      .mutation()
      .returns(a.json())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    connectionPortrait: a
      .query()
      .arguments({ connectionId: a.id().required() })
      .returns(a.json())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    setConnectionPortrait: a
      .mutation()
      .arguments({ connectionId: a.id().required(), jpeg: a.string().required() })
      .returns(a.json())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    /** Member: change what's shared. */
    setConnectionSharing: a
      .mutation()
      .arguments({ connectionId: a.id().required(), shares: a.json().required() })
      .returns(a.json())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    /** Either side: stop syncing. The card keeps the last shared version. both: also end the reverse direction. */
    endConnection: a
      .mutation()
      .arguments({ connectionId: a.id().required(), both: a.boolean() })
      .returns(a.json())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    /** Title, photo and price of a web page, for saving it to a gallery. Fetches public pages only. */
    linkPreview: a
      .query()
      .arguments({ url: a.string().required() })
      .returns(a.json())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    // ---- Gift ideas (signed in) ----------------------------------------------
    /**
     * Runs a GiftJob the caller created. Asynchronous: returns at once; the function writes
     * the result to the job. photoUrls are short-lived signed URLs for the person's photos.
     */
    findGifts: a
      .mutation()
      .arguments({ jobId: a.id().required(), photoUrls: a.string().array() })
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(giftIdeas).async()),

    // ---- Organizer operations ---------------------------------------------
    drawNames: a
      .mutation()
      .arguments({ exchangeId: a.id().required() })
      .returns(a.json())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    /**
     * Deletes everything the caller owns (locker, profile, invites, exchanges, connections, settings).
     * The app then deletes their photos and their Cognito account. Required by the App Store.
     */
    deleteMyAccount: a
      .mutation()
      .returns(a.json())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),

    /** Deletes the exchange with its participants and assignments (organizers can't delete assignments directly). */
    removeExchange: a
      .mutation()
      .arguments({ exchangeId: a.id().required() })
      .returns(a.json())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(exchangeApi)),
  })
  .authorization((allow) => [allow.resource(exchangeApi), allow.resource(eventReminders), allow.resource(authMessage).to(["query", "mutate"]), allow.resource(giftIdeas)]);

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: "userPool",
    apiKeyAuthorizationMode: { expiresInDays: 365 },
  },
});
