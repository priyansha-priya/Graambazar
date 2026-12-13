import React from 'react';
import { ContactCard, DocLink, Info, List, Note, P, Sub, type LegalDocument } from './legalText';
import { TERMS_PATH } from './legalInfo';

/**
 * Privacy Policy text. Keep it true to what the product does: when a feature, integration or data
 * use changes (for example online payments, SMS sign-in, live delivery tracking or analytics), update
 * the matching section and `LEGAL_TEXT_UPDATED` in `legalInfo.ts`.
 */
export const PRIVACY_POLICY: LegalDocument = {
  title: 'Privacy Policy',
  description:
    'How Tazgo collects, uses, shares and protects personal data of customers, partner shops and delivery partners, and the rights you have under Indian law.',
  intro: (
    <>
      <P>
        This Privacy Policy explains what personal data Tazgo collects when you use our website and apps, why we collect
        it, who we share it with, and the choices and rights you have. We have written it to be read, not skimmed past:
        each section says plainly what happens to your information.
      </P>
      <Note>
        In short: we use your data to run the marketplace (accounts, orders, delivery and support). We share what is
        needed with the shop and the delivery partner handling your order and with service providers who help us run
        Tazgo. We do not sell your personal data, and we do not use advertising or analytics trackers.
      </Note>
    </>
  ),
  sections: [
    {
      id: 'introduction',
      title: 'Introduction and scope',
      body: (
        <>
          <P>
            Tazgo is an online marketplace that connects customers with local shops, restaurants and stores, and with the
            people who deliver their orders. Through Tazgo you can browse sections such as Food and Instant Delivery,
            order from shops that serve your address, collect orders yourself where a shop offers pickup, and track your
            orders.
          </P>
          <P>This policy applies to everyone who uses Tazgo, including:</P>
          <List
            items={[
              <>
                <b>Customers</b> who browse, order and receive deliveries;
              </>,
              <>
                <b>Partners</b>: the shops, restaurants and stores that register to sell on Tazgo, and the people who run
                them;
              </>,
              <>
                <b>Delivery partners</b> (riders) who deliver orders using the Tazgo Rider app;
              </>,
              <>
                <b>Visitors</b> who use the website without an account.
              </>,
            ]}
          />
          <P>
            It covers the Tazgo website and the Tazgo Customer, Partner and Rider mobile apps (together, the
            "Platform"). It does not cover websites or services of other companies that we link to (see{' '}
            <DocLink to="#third-parties">Third-party links and services</DocLink>).
          </P>
          <P>
            This policy is published under the Digital Personal Data Protection Act, 2023 ("DPDP Act") and the rules made
            under it, the Information Technology Act, 2000 and its rules, and other applicable Indian laws. Using the
            Platform is also governed by our <DocLink to={TERMS_PATH}>Terms &amp; Conditions</DocLink>.
          </P>
        </>
      ),
    },
    {
      id: 'who-we-are',
      title: 'Who is responsible for your data',
      body: (
        <>
          <P>
            The Platform is operated by <Info k="legalEntityName" /> ("Tazgo", "we", "us"), with its registered office at{' '}
            <Info k="registeredAddress" /> (<Info k="corporateId" />
            ). For the personal data described in this policy, Tazgo is the "Data Fiduciary" under the DPDP Act: we
            decide why and how it is processed.
          </P>
          <P>
            Partner shops and delivery partners are independent businesses and individuals, not Tazgo employees. When
            they receive your details to prepare or deliver an order, they must use them only for that order and in line
            with applicable law. Where a store is operated by Tazgo or a related entity rather than an independent
            partner, Tazgo handles your order data for that store as well.
          </P>
        </>
      ),
    },
    {
      id: 'information-we-collect',
      title: 'Information we collect',
      body: (
        <>
          <Sub>Account and registration details</Sub>
          <List
            items={[
              <>
                <b>Name</b>, <b>email address</b> and <b>mobile number</b> that you give when you create an account or
                update your profile.
              </>,
              <>
                <b>Password</b>, if you choose to sign in with one. We store only a secure one-way hash, never the
                password itself.
              </>,
              <>
                <b>Profile photo</b>, if you upload one.
              </>,
              <>
                Whether your email address and mobile number have been verified, and your account type (customer,
                partner, delivery partner or Tazgo team member).
              </>,
              <>Your preferences on the Platform, such as notification language (English or Hindi).</>,
            ]}
          />

          <Sub>Google Sign-In</Sub>
          <P>
            If you choose "Continue with Google", Google shares with us your <b>name</b>, <b>email address</b>, whether
            that email is verified, your <b>profile picture</b> and a Google account identifier. We use these only to
            create and sign in to your Tazgo account and to fill in your profile. We do not receive your Google password
            and we do not access your contacts, Gmail, Drive, calendar or any other Google data. Google's handling of your
            data is governed by Google's own privacy policy. You can remove Tazgo's access at any time from your Google
            Account's security settings.
          </P>

          <Sub>Customers</Sub>
          <List
            items={[
              <>
                <b>Addresses and delivery locations</b>: saved addresses (house or flat, street, landmark, area, city,
                state and pincode), an optional label such as Home or Work, and, if you place a pin or use your current
                location, the map coordinates of that address.
              </>,
              <>
                <b>Orders</b>: the items, sizes and add-ons you order, the shop or store, prices, fees and taxes charged,
                delivery or pickup choice, instructions you add, order status history, cancellations and the reasons
                given, returns and refunds, and receipts.
              </>,
              <>
                <b>Cart and browsing state</b>: your carts, chosen location and recent searches are kept on your own
                device (see <DocLink to="#cookies">Cookies and similar technologies</DocLink>); the server receives
                cart contents only to price them or place an order.
              </>,
              <>
                <b>Ratings and reviews</b> you give to shops or orders, where that feature is available.
              </>,
              <>
                <b>Support</b>: messages and details you share when you contact us about an order or your account.
              </>,
            ]}
          />

          <Sub>Payment-related information</Sub>
          <P>
            At present, orders on Tazgo are paid by cash on delivery (or cash at pickup). We record the payment method,
            the amounts due and paid, and the payment and refund status of each order. We do not collect or store card
            numbers, UPI PINs, net-banking passwords or similar payment credentials. If online payments are introduced,
            they will be handled by a licensed payment service provider and we will update this policy first.
          </P>

          <Sub>Partners (shops, restaurants and stores)</Sub>
          <List
            items={[
              <>
                <b>Business details</b>: shop name, sections you sell in, shop address, map location, delivery areas,
                opening hours, minimum order, delivery and packaging fees, contact phone and the owner's name.
              </>,
              <>
                <b>Registration and compliance documents</b> requested for your section, such as your FSSAI licence,
                GST or trade licence, agricultural input licence, PAN, a photo of your shop, and the last four digits of
                your Aadhaar number (we do not ask for or store the full Aadhaar number). Uploaded documents are kept as
                private files that only authorised Tazgo staff can open, through short-lived links.
              </>,
              <>
                <b>Bank details</b> for settlements: account holder name, IFSC and account number. The account number is
                stored encrypted, and only its last four digits are ever shown again.
              </>,
              <>
                <b>Products and listings</b>: product names, descriptions, prices, stock, photos and other listing
                details, and the moderation status of each listing.
              </>,
              <>
                <b>Store activity</b>: orders received, accept and reject decisions, runner assignments, food safety
                checklists, training and assessment results, and certificates, where applicable.
              </>,
            ]}
          />

          <Sub>Delivery partners (riders)</Sub>
          <List
            items={[
              <>
                <b>Profile</b>: name, mobile number, the area you work in, vehicle type and number, verification status,
                and the Tazgo account linked to your rider profile.
              </>,
              <>
                <b>Availability and deliveries</b>: whether you are available, offline or on a delivery, the orders
                assigned to you and the status updates you make (for example picked up, delivered or delivery failed,
                with the reason).
              </>,
              <>
                <b>Location</b>: while you use the Rider app for work, it sends your current location so that orders
                can be assigned and handed over. We keep only your latest location point and the time it was recorded,
                not a history of your movements. See <DocLink to="#location">Location data</DocLink>.
              </>,
            ]}
          />

          <Sub>Device, usage and technical information</Sub>
          <List
            items={[
              <>
                <b>Sign-in sessions</b>: when you sign in we record the session, its expiry, and the IP address and
                browser or app details (user agent) it was created from, to keep your account secure.
              </>,
              <>
                <b>Notification tokens</b>: if you allow notifications, a push token for your browser or device, which
                app and platform it belongs to (for example the Customer app on Android) and your notification
                language.
              </>,
              <>
                <b>Server logs</b>: for security and reliability our servers log each request's time, the type of page
                or action, the result, how long it took and, when you are signed in, your account identifier. Your IP
                address is used to protect the Platform from abuse (for example rate limits on searches and orders).
              </>,
              <>
                <b>Audit records</b>: important actions, such as changes to orders, refunds, partner applications and
                account deletion, are recorded with who made them and when, so that they can be checked later.
              </>,
            ]}
          />
        </>
      ),
    },
    {
      id: 'how-we-collect',
      title: 'How we collect information',
      body: (
        <List
          items={[
            <>
              <b>From you</b>, when you create an account, fill in your profile, save an address, place an order,
              register as a partner, upload documents or photos, or contact us.
            </>,
            <>
              <b>From Google</b>, if you choose Google Sign-In, as described above.
            </>,
            <>
              <b>From your device</b>, with your permission, such as your location when you tap "Use my current
              location" or use the Rider app, photos you choose to upload, and a push token if you allow notifications.
            </>,
            <>
              <b>From other users of the Platform</b>, as part of an order: for example, a shop updating your order's
              status, or a delivery partner marking it delivered.
            </>,
            <>
              <b>Automatically</b>, through sign-in sessions and server logs, as described above.
            </>,
            <>
              <b>From our team</b>, when a Tazgo team member adds or verifies information, for example while reviewing
              a partner application or registering a delivery partner.
            </>,
          ]}
        />
      ),
    },
    {
      id: 'how-we-use',
      title: 'How we use your information',
      body: (
        <>
          <P>We use personal data only for clear purposes connected with the Platform:</P>
          <List
            items={[
              <>
                <b>To run your account</b>: create it, sign you in, keep it secure, and let you update or delete it.
              </>,
              <>
                <b>To show you what is available</b>: find the sections and shops that deliver to your address, and
                work out delivery fees and availability.
              </>,
              <>
                <b>To process orders</b>: price your cart, place your order, pass it to the shop and, for deliveries, a
                delivery partner, show you its progress, and handle cancellations, returns and refunds.
              </>,
              <>
                <b>To send service messages</b>: order updates, receipts, password reset and email verification links,
                partner application decisions and similar messages about your use of the Platform.
              </>,
              <>
                <b>To onboard and manage partners and delivery partners</b>: review applications and documents, open
                stores, assign deliveries and settle payments.
              </>,
              <>
                <b>To provide support and resolve disputes</b> about orders, refunds and accounts.
              </>,
              <>
                <b>To keep the Platform safe</b>: prevent fraud, abuse and duplicate orders, enforce our Terms, and
                investigate security incidents.
              </>,
              <>
                <b>To meet legal obligations</b>, such as keeping tax and accounting records and responding to lawful
                requests from authorities.
              </>,
              <>
                <b>To improve the Platform</b>, using information about how features work and fail, such as error
                reports and service performance.
              </>,
              <>
                <b>To send announcements</b> about Tazgo, offers or new sections, where you have allowed notifications.
                You can turn notifications off at any time.
              </>,
            ]}
          />
          <P>
            We process personal data on the basis of your consent (for example when you sign up, allow location or
            notifications, or register as a partner) or, where the DPDP Act permits, for legitimate uses, such as
            information you voluntarily provide for a specific purpose, complying with law, or responding to an
            emergency. Where we rely on consent, you can withdraw it at any time (see{' '}
            <DocLink to="#your-rights">Your rights and choices</DocLink>); withdrawal does not affect processing that
            already happened, and some features may stop working without the data they need.
          </P>
          <P>We do not use your personal data to make automated decisions that produce legal effects about you.</P>
        </>
      ),
    },
    {
      id: 'sharing',
      title: 'How information is shared',
      body: (
        <>
          <Note>We do not sell your personal data, and we do not share it with advertisers.</Note>
          <Sub>Between customers, partners and delivery partners</Sub>
          <P>To fulfil an order, the people handling it need some of each other's details:</P>
          <List
            items={[
              <>
                <b>The shop or store</b> you order from receives your name, mobile number, the items ordered, your
                delivery address and pin (or that you will pick up), and any instructions you add.
              </>,
              <>
                <b>The delivery partner</b> assigned to your order, whether a Tazgo rider or the shop's own delivery
                person, receives your name, mobile number, delivery address and the order details needed to deliver it.
              </>,
              <>
                <b>You</b> can see the shop's name, address and contact details, and the name and phone number of the
                person delivering your order.
              </>,
              <>
                <b>Ratings and reviews</b>, where that feature is available, may be shown to other users together
                with the name on your account.
              </>,
            ]}
          />
          <P>
            Shops and delivery partners may use these details only to prepare, deliver or support that order. They must
            not keep or use them for any other purpose.
          </P>

          <Sub>Service providers</Sub>
          <P>
            We use trusted companies to run parts of the Platform. They process personal data on our behalf, under our
            instructions and only for the service they provide:
          </P>
          <List
            items={[
              <>
                <b>Hosting and databases</b>: our website is hosted on Vercel, our servers on Render, and our database
                on Neon (PostgreSQL).
              </>,
              <>
                <b>File storage</b>: Cloudinary stores profile photos, product photos and partners' registration
                documents (the documents as private files).
              </>,
              <>
                <b>Email</b>: Mailjet sends account, order, receipt and partner application emails.
              </>,
              <>
                <b>Push notifications</b>: Google Firebase Cloud Messaging delivers notifications to browsers and
                devices.
              </>,
              <>
                <b>Maps and addresses</b>: when you use your current location, Google's Geocoding service turns the
                map point into an address and pincode.
              </>,
              <>
                <b>Sign-in</b>: Google, if you choose Google Sign-In.
              </>,
            ]}
          />

          <Sub>Other cases</Sub>
          <List
            items={[
              <>
                <b>Legal reasons</b>: when required by law, court order or a lawful request from a government
                authority, or to protect the rights, safety and property of our users, partners, the public or Tazgo.
              </>,
              <>
                <b>Business changes</b>: if Tazgo is involved in a merger, acquisition or sale of assets, personal data
                may be transferred as part of that deal, subject to this policy.
              </>,
              <>
                <b>With your consent</b>, in any other case.
              </>,
            ]}
          />
        </>
      ),
    },
    {
      id: 'payments',
      title: 'Payments and third-party service providers',
      body: (
        <>
          <P>
            Orders are currently paid in cash to the shop or the person delivering the order. Tazgo does not currently
            work with any online payment gateway, so no card, UPI or bank login details pass through the Platform.
          </P>
          <P>
            For partners, we store the bank details you provide (encrypted) to settle amounts due to you, and we keep
            records of settlements and commissions. Settlement details are shared with banks or payment providers only
            as needed to make those transfers.
          </P>
          <P>
            If we add online payments, a regulated payment service provider will collect your payment details directly,
            under its own terms and privacy policy. We will update this policy before that happens.
          </P>
        </>
      ),
    },
    {
      id: 'notifications',
      title: 'Push notifications and messages',
      body: (
        <>
          <P>
            If you allow notifications in your browser or our apps, we use Google Firebase Cloud Messaging (FCM) to send
            them. To do so we store a push token for your browser or device, which Tazgo app it belongs to, its platform
            and your chosen language. We use notifications for:
          </P>
          <List
            items={[
              <>order updates for customers, such as accepted, out for delivery, delivered or cancelled;</>,
              <>new orders and order updates for partners, and new deliveries for delivery partners;</>,
              <>refund and support case updates, and partner application decisions;</>,
              <>announcements and offers from Tazgo, which may be sent to customers or partners in an area.</>,
            ]}
          />
          <P>
            You can turn notifications off in your profile settings, in your browser or in your phone's settings.
            Signing out removes your browser's push token from your account.
          </P>
          <P>
            We send service emails (for example receipts, verification and password reset links, and partner
            application decisions) through Mailjet. Sign-in by SMS one-time password is not offered at present; if it is
            introduced, your mobile number will be shared with an SMS provider only to deliver the code.
          </P>
        </>
      ),
    },
    {
      id: 'location',
      title: 'Location data',
      body: (
        <>
          <List
            items={[
              <>
                <b>Customers</b>: we use the address or pincode you choose to show shops that deliver there and to work
                out delivery fees. If you tap "Use my current location" or place a pin, your browser or phone asks for
                permission and shares your location once; we turn it into an address with Google's Geocoding service and
                save it only if you save the address. We do not track your location in the background.
              </>,
              <>
                <b>Partners</b>: the shop's location is used to show the shop to customers nearby and to calculate
                delivery distance.
              </>,
              <>
                <b>Delivery partners</b>: while you are working in the Rider app, it shares your current location so
                orders can be assigned and handed over. We keep only the latest point and its time, not a route
                history. Location is not shared with customers for live tracking at present; if that changes, we will
                update this policy.
              </>,
            ]}
          />
          <P>
            You can refuse or withdraw location permission in your browser or phone settings at any time. You can still
            enter an address or pincode by hand; delivery partners need location sharing to receive deliveries.
          </P>
        </>
      ),
    },
    {
      id: 'security',
      title: 'Data storage, protection and security',
      body: (
        <>
          <P>We take reasonable security practices and procedures to protect personal data, including:</P>
          <List
            items={[
              <>encrypted connections (HTTPS) between your device and the Platform;</>,
              <>passwords stored only as secure hashes, and partners' bank account numbers stored encrypted;</>,
              <>
                partners' registration documents kept as private files, opened only by authorised staff through
                links that expire within minutes;
              </>,
              <>
                role-based access for Tazgo staff, so each team member sees only what their role needs, with important
                actions recorded in audit logs;
              </>,
              <>secure, http-only session cookies and protections against automated abuse.</>,
            ]}
          />
          <P>
            <b className="font-semibold text-ink">Where data is stored.</b> Our database and some service providers
            store and process data on servers that may be located outside India, including in the United States. The DPDP
            Act allows such transfers except to countries the Government of India restricts. We transfer personal data
            only to providers that have committed to protect it, and we will follow any such restriction.
          </P>
          <P>
            No method of storing or sending data over the internet is completely secure, so we cannot guarantee absolute
            security. If a personal data breach occurs, we will notify the Data Protection Board of India and affected
            users as the law requires.
          </P>
          <P>
            You can help protect your account by using a strong password, not sharing sign-in links or codes, and
            signing out on shared devices.
          </P>
        </>
      ),
    },
    {
      id: 'retention',
      title: 'Data retention and deletion',
      body: (
        <>
          <P>
            We keep personal data only for as long as it is needed for the purposes in this policy, or as long as the law
            requires us to keep it. In particular:
          </P>
          <List
            items={[
              <>
                <b>Account data</b> is kept while your account is active. When you delete your account, your profile is
                anonymised and your saved addresses and push tokens are deleted.
              </>,
              <>
                <b>Order and payment records</b>, including the name, phone number and address on past orders, are kept
                after account deletion for as long as needed for tax, accounting, consumer protection and dispute
                resolution, as required by applicable law.
              </>,
              <>
                <b>Partner records</b>, such as applications, documents, store records and settlements, are kept while
                the partner is active and afterwards as required by law and for resolving disputes.
              </>,
              <>
                <b>Security logs and audit records</b> are kept for a limited period to protect the Platform and meet
                legal obligations.
              </>,
            ]}
          />
          <P>
            When data is no longer needed, we delete it or anonymise it so that it can no longer identify you. If an
            account is inactive for a long period, we may delete or anonymise it as the DPDP rules require, after
            telling you first.
          </P>
        </>
      ),
    },
    {
      id: 'your-rights',
      title: 'Your rights and choices',
      body: (
        <>
          <P>Under the DPDP Act and applicable law, you have the right to:</P>
          <List
            items={[
              <>
                <b>Access</b> a summary of the personal data we process about you and the processing activities, and
                the identities of those we have shared it with;
              </>,
              <>
                <b>Correction and update</b>: fix inaccurate or incomplete data. You can change your name, email, mobile
                number, photo, password and saved addresses yourself in your profile;
              </>,
              <>
                <b>Erasure</b>: ask us to delete your personal data when it is no longer needed, subject to what the law
                requires us to keep;
              </>,
              <>
                <b>Withdraw consent</b> at any time, as easily as you gave it, for example by turning off notifications
                or location, or by deleting your account;
              </>,
              <>
                <b>Grievance redressal</b>: raise a complaint with our Grievance Officer and get a response;
              </>,
              <>
                <b>Nominate</b> another person to exercise your rights if you die or become unable to do so.
              </>,
            ]}
          />
          <Sub>Deleting your account</Sub>
          <P>
            You can delete your account yourself in the Tazgo Customer app (Account → Delete account), or ask us to
            delete it by writing to <Info k="supportEmail" />.
            For your security we may ask you to sign in again before deleting it. We cannot delete an account while it
            has an order in progress, an open support case or refund, a partner store or application, or outstanding
            dues; we will tell you what needs to be resolved first. Deletion is permanent: you will not be able to sign
            in again or recover your order history.
          </P>
          <P>
            To exercise any other right, contact us using the details in{' '}
            <DocLink to="#contact">Contact and grievance redressal</DocLink>. We may need to verify your identity
            before acting on a request. If you are not satisfied with our response, you may complain to the Data
            Protection Board of India.
          </P>
        </>
      ),
    },
    {
      id: 'cookies',
      title: 'Cookies and similar technologies',
      body: (
        <>
          <P>
            The Tazgo website uses a small number of cookies and browser storage items that are needed for it to work.
            We do not use advertising cookies, cross-site tracking or third-party analytics.
          </P>
          <List
            items={[
              <>
                <b>Session cookie</b>: a secure, http-only cookie that keeps you signed in. It is removed when you sign
                out or it expires.
              </>,
              <>
                <b>Local storage on your device</b>: your carts, chosen delivery location, last selected section,
                recent searches, light or dark theme, notification settings and language, and an unfinished partner
                registration form, so they are still there when you come back. This information stays in your browser
                unless you use it to place an order or save it to your account.
              </>,
              <>
                <b>Notifications</b>: if you allow push notifications, your browser stores the data Firebase Cloud
                Messaging needs to deliver them.
              </>,
            ]}
          />
          <P>
            You can clear cookies and site data in your browser settings at any time. If you block the session cookie,
            you will not be able to sign in.
          </P>
        </>
      ),
    },
    {
      id: 'third-parties',
      title: 'Third-party links and services',
      body: (
        <P>
          The Platform may contain links to, or features provided by, other companies, such as Google Sign-In or a map
          link to a shop's address. When you use them, the other company's terms and privacy policy apply, and we are not
          responsible for how they handle your information. Please read their policies before sharing information with
          them.
        </P>
      ),
    },
    {
      id: 'children',
      title: "Children's privacy",
      body: (
        <>
          <P>
            The Platform is meant for adults. You must be at least 18 years old to create an account, place orders,
            register as a partner or work as a delivery partner. We do not knowingly collect personal data of children
            (under 18) without verifiable consent from a parent or lawful guardian, and we do not track, monitor or
            target advertising at children.
          </P>
          <P>
            If you believe a child has given us personal data, please contact us and we will delete it as the law
            requires.
          </P>
        </>
      ),
    },
    {
      id: 'changes',
      title: 'Changes to this policy',
      body: (
        <P>
          We may update this policy when our services, the information we collect or the law change. We will change the
          "Last updated" date at the top and, for significant changes, tell you through the Platform or by email before
          they take effect. Where a change needs your consent, we will ask for it. Continuing to use the Platform after
          a change takes effect means you accept the updated policy.
        </P>
      ),
    },
    {
      id: 'contact',
      title: 'Contact and grievance redressal',
      body: (
        <>
          <P>
            For questions about this policy, to exercise your rights, or to report a concern about your personal data,
            contact us. In accordance with the Information Technology Act, 2000 and its rules, the DPDP Act and the
            Consumer Protection (E-Commerce) Rules, 2020, our Grievance Officer's details are:
          </P>
          <ContactCard />
          <P>
            We will acknowledge your complaint within 48 hours and aim to resolve it within the time limits set by
            applicable law. If you are not satisfied with how we handle a personal data complaint, you may approach the
            Data Protection Board of India after using our grievance process.
          </P>
        </>
      ),
    },
  ],
};
