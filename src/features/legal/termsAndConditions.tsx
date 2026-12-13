import React from 'react';
import { ContactCard, DocLink, Info, List, Note, P, Sub, type LegalDocument } from './legalText';
import { PRIVACY_POLICY_PATH } from './legalInfo';

/**
 * Terms & Conditions text. Keep it true to how the product works (cash on delivery, shop-accepted
 * orders, automatic cancellation of unaccepted orders, server-calculated fees) and update
 * `LEGAL_TEXT_UPDATED` in `legalInfo.ts` with every change.
 */
export const TERMS_AND_CONDITIONS: LegalDocument = {
  title: 'Terms & Conditions',
  description:
    'The terms for using Tazgo as a customer, partner shop or delivery partner: accounts, orders, pricing, cancellations, refunds, delivery and your rights under Indian law.',
  intro: (
    <>
      <P>
        These Terms &amp; Conditions ("Terms") are an agreement between you and <Info k="legalEntityName" /> ("Tazgo",
        "we", "us") about your use of the Tazgo website and the Tazgo Customer, Partner and Rider apps (together, the
        "Platform"). Please read them carefully, together with our{' '}
        <DocLink to={PRIVACY_POLICY_PATH}>Privacy Policy</DocLink>.
      </P>
      <Note>
        Tazgo is a marketplace. Most products are sold by independent partner shops, which are responsible for what
        they sell, and deliveries are made by delivery partners or by the shops themselves. These Terms explain who
        does what, and what you can expect when something goes wrong.
      </Note>
    </>
  ),
  sections: [
    {
      id: 'acceptance',
      title: 'Acceptance of these terms',
      body: (
        <>
          <P>
            By creating an account, placing an order, registering as a partner, working as a delivery partner or
            otherwise using the Platform, you agree to these Terms and to the Privacy Policy. If you do not agree, please
            do not use the Platform.
          </P>
          <P>
            Partners and delivery partners may also sign separate agreements with Tazgo. If those agreements differ from
            these Terms, the separate agreement applies to that relationship.
          </P>
          <P>
            These Terms are an electronic record under the Information Technology Act, 2000 and the rules made under it,
            and do not need a physical or digital signature.
          </P>
        </>
      ),
    },
    {
      id: 'about',
      title: 'About Tazgo and its services',
      body: (
        <>
          <P>
            Tazgo is a technology platform and online marketplace. It lets customers discover and order food, groceries,
            daily essentials and other products from shops, restaurants and stores that serve their address, in sections
            such as Food and Instant Delivery. Customers can choose delivery or, where a shop offers it, pickup.
          </P>
          <List
            items={[
              <>
                <b>Partner shops</b> are independent businesses. They list their products, set their prices, prepare and
                pack orders, and are the sellers of those products.
              </>,
              <>
                <b>Instant Delivery</b> orders are fulfilled by a store that serves your address; its name is shown
                before you order. Where that store is operated by Tazgo or a related entity rather than an independent
                partner, Tazgo or that entity is the seller for that order.
              </>,
              <>
                <b>Delivery</b> is carried out by delivery partners using the Tazgo Rider app or by the shop's own
                delivery staff. Delivery partners are independent and are not employees of Tazgo.
              </>,
            ]}
          />
          <P>
            As an intermediary, Tazgo provides the Platform, passes orders and messages between customers, shops and
            delivery partners, and provides customer support. Unless Tazgo is itself the seller, Tazgo does not own,
            make or sell the products listed, and the sale is a contract between you and the shop. In line with the
            Consumer Protection (E-Commerce) Rules, 2020, we show the seller's name and address with each listing or
            order, and you can raise any complaint with our Grievance Officer.
          </P>
        </>
      ),
    },
    {
      id: 'eligibility',
      title: 'Eligibility and account registration',
      body: (
        <>
          <List
            items={[
              <>
                You must be at least 18 years old and able to enter into a binding contract under the Indian Contract
                Act, 1872 to create an account or use the Platform.
              </>,
              <>
                You can register with your email address and a password, or with Google Sign-In. We may ask you to
                verify your email address or mobile number.
              </>,
              <>
                The information you give must be true, complete and kept up to date, including your name, mobile number
                and delivery addresses.
              </>,
              <>
                Each person may hold one customer account. An account that owns a partner store is used for that store;
                to shop as a customer, use a separate customer account.
              </>,
              <>
                Partners and delivery partners must also complete the registration and verification Tazgo asks for
                before they can sell or deliver.
              </>,
            ]}
          />
        </>
      ),
    },
    {
      id: 'customer-responsibilities',
      title: 'Customer responsibilities',
      body: (
        <List
          items={[
            <>Give a correct, complete delivery address and a mobile number on which you can be reached.</>,
            <>Check your cart, the shop, the delivery or pickup choice and the total before placing an order.</>,
            <>
              Be available to receive the order, or collect it on time for pickup, and pay the amount due on delivery
              or pickup.
            </>,
            <>
              Check age-restricted, prescription or other regulated items are lawful for you to buy, where such items
              are offered.
            </>,
            <>
              Treat shop staff and delivery partners with respect. Abuse, harassment or threats may lead to your account
              being suspended.
            </>,
            <>Report problems with an order promptly, ideally on the same day, with details and photos where helpful.</>,
          ]}
        />
      ),
    },
    {
      id: 'partner-responsibilities',
      title: 'Partner (shop and store) responsibilities',
      body: (
        <>
          <P>If you sell on Tazgo as a partner, you agree to:</P>
          <List
            items={[
              <>
                hold and keep valid every licence, registration and permission your business needs, such as an FSSAI
                licence for food, GST or trade registration, and any other licence for the products you sell, and give
                Tazgo true copies when asked;
              </>,
              <>
                list only products you are allowed to sell, with accurate names, descriptions, photos, prices, sizes and
                quantities, and with any information required by the Legal Metrology (Packaged Commodities) Rules, 2011
                and food safety laws;
              </>,
              <>
                keep stock, prices and opening hours up to date, and pause your store or listings when you cannot take
                orders;
              </>,
              <>
                accept or reject new orders promptly; orders not accepted in time may be cancelled automatically;
              </>,
              <>
                prepare and pack orders hygienically and safely, with the items ordered, and hand them to the delivery
                partner or customer on time;
              </>,
              <>
                charge customers no more than the price shown on the Platform, and issue invoices or bills as required
                by law;
              </>,
              <>
                use customers' personal details only to fulfil their orders, and keep them confidential;
              </>,
              <>
                handle complaints, returns, replacements and refunds for your products fairly and in line with consumer
                protection law and these Terms.
              </>,
            ]}
          />
          <P>
            You are responsible for the products you sell, their quality, safety and legality, and for any warranty or
            guarantee you give. Tazgo may review, edit for format, reject or remove listings that break these Terms or
            the law.
          </P>
        </>
      ),
    },
    {
      id: 'delivery-partner-responsibilities',
      title: 'Delivery partner responsibilities',
      body: (
        <>
          <P>If you deliver orders through the Tazgo Rider app, you agree to:</P>
          <List
            items={[
              <>
                hold a valid driving licence, vehicle registration, insurance and any other document the law requires
                for your vehicle, and give Tazgo true details when asked;
              </>,
              <>follow traffic laws and ride safely; never deliver under the influence of alcohol or drugs;</>,
              <>
                keep your availability status accurate, share your location while working, and update each order's
                status honestly (picked up, delivered, or delivery failed with the reason);
              </>,
              <>
                handle orders carefully, without opening or tampering with packages, and deliver them to the address
                given;
              </>,
              <>
                collect the exact amount due for cash orders and hand it over or account for it as Tazgo or the shop
                instructs;
              </>,
              <>
                use customers' details only to complete the delivery, and never contact customers for any other
                purpose.
              </>,
            ]}
          />
        </>
      ),
    },
    {
      id: 'account-security',
      title: 'Account security and misuse',
      body: (
        <List
          items={[
            <>
              You are responsible for keeping your password and sign-in links private and for everything done through
              your account.
            </>,
            <>
              Tell us at once at <Info k="supportEmail" /> if you think someone else has used your account.
            </>,
            <>
              Do not share, sell or transfer your account, or use someone else's account without permission.
            </>,
            <>
              We may ask you to sign in again, verify your details, or temporarily restrict your account if we see signs
              of misuse, to protect you and others.
            </>,
          ]}
        />
      ),
    },
    {
      id: 'listings',
      title: 'Product listings, descriptions and availability',
      body: (
        <>
          <P>
            Product information, photos, prices and availability are provided by the shops (or, for products in Tazgo's
            shared catalogue, prepared from information shops and brands supply). We try to keep listings accurate, but
            we do not guarantee that every description, photo or nutritional detail is complete or error-free. Photos
            are for illustration: the product may look slightly different.
          </P>
          <P>
            Availability is shown for your delivery address and can change at any time, for example when a shop closes,
            pauses or runs out of stock. Limits may apply to the quantity of an item per order. If an item becomes
            unavailable after you order, the shop may cancel it or the order, and you will not be charged for anything
            not supplied.
          </P>
        </>
      ),
    },
    {
      id: 'ordering',
      title: 'Ordering and order confirmation',
      body: (
        <>
          <List
            items={[
              <>
                Each order is placed with one shop or store. Before you place it, you will see the items, the seller,
                delivery or pickup, all fees and taxes, and the total payable.
              </>,
              <>
                Placing an order is an offer to buy. The order is confirmed when the shop accepts it (some stores, such
                as Instant Delivery stores, accept orders automatically). You will see the status on the order page and,
                if you allow notifications, receive updates.
              </>,
              <>
                A shop may reject an order, for example because items are out of stock or it cannot deliver in time. An
                order the shop does not accept within the time we set may be cancelled automatically. You will not be
                charged for a rejected or automatically cancelled order.
              </>,
              <>
                We or the shop may refuse or cancel an order that appears fraudulent, contains an obvious pricing error,
                or breaks these Terms or the law.
              </>,
            ]}
          />
        </>
      ),
    },
    {
      id: 'fulfilment',
      title: 'Order preparation and fulfilment',
      body: (
        <P>
          Once accepted, the shop prepares and packs your order. Preparation times shown are estimates and depend on the
          shop, the items and how busy it is. For delivery orders, the order is handed to a delivery partner or the
          shop's own delivery staff; for pickup orders, you collect it from the shop when it is ready. The shop is
          responsible for the contents and condition of the order until it is handed over.
        </P>
      ),
    },
    {
      id: 'pricing',
      title: 'Pricing, taxes, charges and payments',
      body: (
        <>
          <List
            items={[
              <>
                <b>Prices</b> are set by the shops and shown in Indian Rupees, including applicable taxes unless shown
                otherwise. Prices may differ from those in the shop's physical store.
              </>,
              <>
                <b>Charges</b>: depending on the shop, section and your address, an order may include a delivery fee, a
                handling fee, a packaging fee and a small-cart fee for orders below a set amount. Every charge is shown
                before you place the order; we never add a charge you were not shown.
              </>,
              <>
                <b>Price changes</b>: the total is checked again when you place the order. If a price or charge has
                changed, you will see the new total before the order is placed.
              </>,
              <>
                <b>Payment</b>: orders are currently paid by cash on delivery or cash at pickup. Online payment options
                may be added later; when they are, they will be processed by a licensed payment service provider.
              </>,
              <>
                <b>Invoices</b>: you can download a receipt for a completed order. Tax invoices for products are the
                responsibility of the seller.
              </>,
            ]}
          />
        </>
      ),
    },
    {
      id: 'cancellations-refunds',
      title: 'Cancellation and refund policy',
      body: (
        <>
          <Sub>Cancelling an order</Sub>
          <List
            items={[
              <>
                You can cancel an order from the order page while the option to cancel is shown, usually before the shop
                starts preparing it. After that, cancellation may not be possible, particularly for food that is already
                being prepared.
              </>,
              <>
                If a cancellation fee applies to an order, you will be told the amount before you confirm the
                cancellation.
              </>,
              <>
                The shop, or Tazgo, may cancel an order that cannot be fulfilled, that the shop does not accept in time,
                or that breaks these Terms. We will tell you when this happens.
              </>,
            ]}
          />
          <Sub>Refunds</Sub>
          <List
            items={[
              <>
                For cash orders you only pay for what you receive, so most cancellations need no refund.
              </>,
              <>
                Where you have paid for items that were missing, damaged, wrong, unsafe or not as described, report it
                with details and photos. If the claim is approved, the refund will be for the amount you paid for the
                affected items (and related charges where appropriate), and never more than the amount you paid.
              </>,
              <>
                We will tell you how and when an approved refund will be paid. Refund status is shown on your order
                page.
              </>,
              <>
                Refunds may be refused where a claim is not supported, is made long after delivery, or where we see
                misuse of the refund process.
              </>,
            ]}
          />
          <P>Nothing in this section limits any right you have under the Consumer Protection Act, 2019.</P>
        </>
      ),
    },
    {
      id: 'returns',
      title: 'Returns and replacements',
      body: (
        <P>
          Because most products on Tazgo are food and everyday essentials, returns are generally accepted only for items
          that were damaged, defective, expired, wrong or not as described when delivered. Prepared food cannot be
          returned once delivered, except where it is unsafe or not what you ordered. Some sections or shops may offer
          returns or replacements for other products; where they do, the conditions are shown with the product or order.
          A return or replacement can only be raised for a completed order and is reviewed by the shop and Tazgo
          support.
        </P>
      ),
    },
    {
      id: 'delivery',
      title: 'Delivery timelines and failed deliveries',
      body: (
        <>
          <List
            items={[
              <>
                Delivery times shown are estimates, not guarantees. They can be affected by preparation time, weather,
                traffic, demand and other things outside our control.
              </>,
              <>
                Delivery is available only to addresses that a shop serves, which depends on its delivery distance and
                areas.
              </>,
              <>
                A delivery may fail if the address is wrong or incomplete, you cannot be reached, nobody is available to
                receive the order, or payment is refused. The delivery partner records the reason.
              </>,
              <>
                If a delivery fails for reasons within your control, the order may be cancelled and you may not be
                eligible for a refund of any amount already paid, and repeated failures may lead to restrictions on
                your account. If it fails for reasons within the shop's or delivery partner's control, you will not be
                charged.
              </>,
            ]}
          />
        </>
      ),
    },
    {
      id: 'promotions',
      title: 'Promotions, coupons and discounts',
      body: (
        <List
          items={[
            <>
              Offers, coupons and discounts are optional, may be offered by Tazgo or by shops, and are subject to the
              conditions shown with them (such as minimum order value, area, dates, number of uses and maximum
              discount).
            </>,
            <>Coupons have no cash value, cannot be exchanged or transferred, and cannot be combined unless stated.</>,
            <>
              We may withdraw or change an offer at any time, and may cancel benefits obtained by misuse, such as
              creating multiple accounts.
            </>,
          ]}
        />
      ),
    },
    {
      id: 'prohibited',
      title: 'Prohibited activities and fraudulent transactions',
      body: (
        <>
          <P>When using the Platform you must not:</P>
          <List
            items={[
              <>break any law, or buy, sell or list anything that is illegal, counterfeit, unsafe or restricted;</>,
              <>give false information, impersonate anyone, or create accounts for others without their permission;</>,
              <>place fake orders, refuse genuine orders in bad faith, or misuse cancellations, refunds or offers;</>,
              <>post content that is false, defamatory, obscene, hateful or infringes someone else's rights;</>,
              <>
                copy, scrape or harvest data from the Platform, or use bots or automated tools to access it without our
                permission;
              </>,
              <>
                try to break, overload or get around the Platform's security, or access accounts, data or systems that
                are not yours;
              </>,
              <>upload viruses or any harmful code;</>,
              <>
                arrange to complete orders found through Tazgo outside the Platform in order to avoid fees or these
                Terms.
              </>,
            ]}
          />
          <P>
            We may investigate suspected fraud or misuse, cancel affected orders, withhold amounts linked to them, and
            report illegal activity to the authorities.
          </P>
        </>
      ),
    },
    {
      id: 'commercial-terms',
      title: 'Commercial terms for partners and delivery partners',
      body: (
        <List
          items={[
            <>
              <b>Approval</b>: Tazgo reviews partner applications and documents and may approve, ask for changes or
              reject them. An approved store starts paused, so you can check your details before taking orders.
            </>,
            <>
              <b>Commission and fees</b>: partners pay the commission and any other fees set out in their partner
              agreement or shown in the partner portal. Tazgo may change these with advance notice.
            </>,
            <>
              <b>Settlements</b>: amounts due to partners are settled to the verified bank account on the schedule set
              out in their agreement, after deducting commission, fees, refunds and any amounts owed to Tazgo.
            </>,
            <>
              <b>Delivery partner earnings</b> are as agreed with Tazgo or the shop that engages you.
            </>,
            <>
              <b>Taxes</b>: partners and delivery partners are responsible for their own taxes, registrations and
              filings, including GST where applicable. Tazgo may collect or deduct tax at source where the law
              requires.
            </>,
            <>
              <b>Independence</b>: nothing in these Terms makes a partner or delivery partner an employee, agent or
              partner (in the legal sense) of Tazgo.
            </>,
          ]}
        />
      ),
    },
    {
      id: 'availability',
      title: 'Service availability and interruptions',
      body: (
        <P>
          We work to keep the Platform available and working correctly, but we do not guarantee that it will be
          uninterrupted, error-free or available in every area at every time. We may suspend parts of the Platform for
          maintenance, updates or security reasons, sometimes without notice, and services may be affected by events
          beyond our reasonable control, such as network failures, power cuts, natural events, strikes or government
          action. We may add, change or stop features and sections, or change the areas we serve.
        </P>
      ),
    },
    {
      id: 'intellectual-property',
      title: 'Intellectual property',
      body: (
        <>
          <P>
            The Platform, including its software, design, the Tazgo name, logos, icons and content we create, belongs to
            Tazgo or its licensors and is protected by law. We give you a limited, personal, non-transferable licence to
            use the Platform for its intended purpose. You may not copy, modify, distribute, sell or reverse-engineer any
            part of it without our written permission.
          </P>
          <P>
            Partners keep ownership of their names, logos, photos and product content, and give Tazgo a non-exclusive,
            royalty-free licence to use, display and adapt them on the Platform and in promoting the Platform while they
            sell on Tazgo. Partners confirm they have the right to give this licence.
          </P>
        </>
      ),
    },
    {
      id: 'liability',
      title: 'Limitation of liability',
      body: (
        <>
          <P>To the extent permitted by law:</P>
          <List
            items={[
              <>
                The Platform is provided "as is" and "as available". Where Tazgo acts as an intermediary, it is not
                responsible for the quality, safety, legality or description of products sold by partner shops, which
                remain the responsibility of the seller.
              </>,
              <>
                Tazgo is not liable for indirect, incidental, special or consequential losses, or for loss of profit,
                business, data or goodwill.
              </>,
              <>
                Tazgo's total liability to a customer for any claim relating to an order is limited to the amount paid
                for that order.
              </>,
            ]}
          />
          <P>
            Nothing in these Terms limits liability that cannot be limited by law, including liability for death or
            personal injury caused by negligence, for fraud, or your rights as a consumer under the Consumer Protection
            Act, 2019.
          </P>
        </>
      ),
    },
    {
      id: 'indemnity',
      title: 'Indemnification',
      body: (
        <P>
          You agree to indemnify and hold harmless Tazgo, its directors, employees and agents from claims, losses,
          penalties and reasonable costs (including legal fees) that arise from your breach of these Terms, your breach
          of any law, or your violation of anyone else's rights. For partners this includes claims about the products
          you sell and your compliance with licensing, food safety, tax and consumer laws; for delivery partners it
          includes claims arising from how you carry out deliveries.
        </P>
      ),
    },
    {
      id: 'suspension',
      title: 'Account suspension and termination',
      body: (
        <>
          <P>
            We may warn you, restrict features (for example ordering), suspend or close your account, pause a store, or
            remove listings if you break these Terms or the law, if we suspect fraud or misuse, if a partner's licences
            or documents are no longer valid, or if required by an authority. Where reasonable, we will tell you why and
            give you a chance to respond.
          </P>
          <P>
            You may stop using the Platform at any time and can delete your account as described in the{' '}
            <DocLink to={`${PRIVACY_POLICY_PATH}#your-rights`}>Privacy Policy</DocLink>. Orders in progress, amounts
            owed, and sections of these Terms that by their nature should continue (such as liability, indemnity and
            dispute resolution) survive the end of your account.
          </P>
        </>
      ),
    },
    {
      id: 'changes',
      title: 'Changes to these terms',
      body: (
        <P>
          We may update these Terms from time to time, for example when we add features or when the law changes. We will
          update the "Last updated" date and, for significant changes, tell you through the Platform or by email before
          they take effect. Continuing to use the Platform after the changes take effect means you accept them. If you do
          not agree, please stop using the Platform and you may delete your account.
        </P>
      ),
    },
    {
      id: 'governing-law',
      title: 'Governing law and jurisdiction',
      body: (
        <P>
          These Terms are governed by the laws of India, including the Information Technology Act, 2000, the Consumer
          Protection Act, 2019 and the Consumer Protection (E-Commerce) Rules, 2020, the Digital Personal Data Protection
          Act, 2023, and the Indian Contract Act, 1872. Subject to the dispute resolution section below and to your
          right as a consumer to approach a consumer commission, the courts at <Info k="jurisdictionCity" />, India have
          exclusive jurisdiction.
        </P>
      ),
    },
    {
      id: 'disputes',
      title: 'Dispute resolution',
      body: (
        <>
          <List
            items={[
              <>
                <b>Talk to us first</b>: most problems are solved fastest through customer support or our Grievance
                Officer (see below).
              </>,
              <>
                <b>Consumer complaints</b>: if you are a consumer and your complaint is not resolved, you may approach
                the National Consumer Helpline (dial 1915 or visit consumerhelpline.gov.in) or the appropriate Consumer
                Disputes Redressal Commission under the Consumer Protection Act, 2019.
              </>,
              <>
                <b>Partners and delivery partners</b>: disputes with Tazgo that cannot be resolved by discussion within
                30 days will be referred to arbitration by a sole arbitrator under the Arbitration and Conciliation Act,
                1996. The seat and venue will be <Info k="jurisdictionCity" />, and the language English.
              </>,
            ]}
          />
        </>
      ),
    },
    {
      id: 'contact',
      title: 'Contact and grievance redressal',
      body: (
        <>
          <P>
            For questions about these Terms, help with an order, or complaints, contact our support team. In accordance
            with the Information Technology Act, 2000 and its rules and the Consumer Protection (E-Commerce) Rules, 2020,
            our Grievance Officer's details are:
          </P>
          <ContactCard />
          <P>
            We will acknowledge complaints within 48 hours and aim to resolve them within one month of receipt, or
            sooner where the law requires.
          </P>
        </>
      ),
    },
  ],
};
