# BriefReady

![BriefReady](hdr.webp)

<p align="center">
  <a href="https://briefready-mocha-tau.vercel.app/"><strong>Try BriefReady</strong></a>　·　<a href="https://briefready-mocha-tau.vercel.app/#cafe-film"><strong>Watch the 90-second film</strong></a>　·　<a href="#try-the-same-chat">Try this story</a>
</p>

**BriefReady helps freelancers and small teams agree on what to build before they quote a price.** Paste a client message in English, Hindi or Hinglish. Get an editable English brief, a checklist and questions you can send back. When the client replies, you decide what changes.

<p align="center">
  <a href="../../README.md#architecture">Architecture</a> · <a href="../../README.md#tests">Tests</a> · <a href="../../README.md#run-it-locally">Local setup</a>
</p>

## How much would you charge for “Book a table”?

Meera runs a café. Kabir builds websites. Before he can give her a price, he needs to know what should happen when a guest taps that button.

![Meera asks for a café website](opening.webp)

A **request form** lets staff call back. An **instant booking** needs a live calendar that stops two guests from reserving the same table. Both fit Meera’s message. Only one belongs in Kabir’s estimate.

## What did Meera actually say?

Kabir pastes the chat and checks the privacy preview. He can remove private details before the message leaves his browser.

[![The original café message in the BriefReady workspace](../cafe/message.png)](../cafe/message.png)

He searches for **hum denge**. BriefReady keeps Meera’s words next to the English decision, so Kabir can check who promised what.

<a href="../cafe/photos.png"><picture>
  <source media="(max-width: 600px)" srcset="../cafe/phone-photos.png">
  <img src="../cafe/photos.png" width="100%" alt="Confirmed. Photos hum denge means the client will provide the photos.">
</picture></a>

**“Photos hum denge”** settles who sends the photos. **“Agar time mila, photos hum denge”** means *we’ll send them if we get time*. That promise still needs checking.

## One question changes the estimate

[Booking method](../cafe/booking.png) is **unclear**. The launch date is **missing**. Kabir uses **Ask Aura** to draft a follow-up, edits it and sends it himself.

> **Kabir**　Should guests book instantly, or will your team call them back?
>
> **Meera**　Just a form, please. We’ll call to confirm.

Kabir can leave the live calendar out. Then another message arrives.

## “Three pages now. Can we add Stripe too?”

**Five pages or three?** The new number conflicts with the first request. Kabir checks both quotes and chooses **Use reply**.

<a href="../cafe/pages.png"><picture>
  <source media="(max-width: 600px)" srcset="../cafe/phone-pages.png">
  <img src="../cafe/pages.png" width="100%" alt="Five pages in the original message and three in the reply.">
</picture></a>

**What about payments?** Meera originally ruled them out. Stripe would add checkout, refunds and testing. BriefReady flags the extra work for approval so Kabir can discuss time and cost first.

<a href="../cafe/stripe.png"><picture>
  <source media="(max-width: 600px)" srcset="../cafe/phone-stripe.png">
  <img src="../cafe/stripe.png" width="100%" alt="The original exclusion and the new Stripe request appear together. The app flags a conflict and extra work.">
</picture></a>

Meera decides payments can wait. Kabir chooses **Keep current** for payments, then **Apply decisions**.

## What Kabir will build

<a href="../cafe/result.png"><picture>
  <source media="(max-width: 600px)" srcset="../cafe/phone-result.png">
  <img src="../cafe/result.png" width="100%" alt="Confirmed deliverables. Three pages, a request form and photos from Meera.">
</picture></a>

**The budget and launch date are still open.** Kabir can copy the remaining questions, save a version, export a PDF or Word document, or share one copy for review.

![Meera and Kabir at the café](final.webp)

## Try the same chat

[Open BriefReady](https://briefready-mocha-tau.vercel.app/) and paste this fictional request. Choose **Check privacy**, then **Analyse Request**.

```text
Hume cafe ke liye 5 pages ki website chahiye.
Need a way to book tables. No online payments. Photos hum denge.
```

Open **Add client reply**, paste the reply below and choose **Check changes**.

```text
Ab teen pages karo. Add Stripe payments.
Just a booking request form. We will call to confirm.
```

Accept the form and three pages. Keep the original payment exclusion. Open **Your brief** after applying the decisions and check the result against the example above.

### On a phone

<p align="center">
  <a href="../cafe/phone-message.png"><img src="../cafe/phone-message.png" width="31%" alt="Paste the client message on mobile"></a>
  <a href="../cafe/phone-aura.png"><img src="../cafe/phone-aura.png" width="31%" alt="Aura lists decisions that need answers"></a>
  <a href="../cafe/phone-brief.png"><img src="../cafe/phone-brief.png" width="31%" alt="Save or download the editable brief on mobile"></a>
</p>

Select any screenshot to read it at full size.

[Client message](../cafe/phone-message.png) · [Booking question](../cafe/phone-booking.png) · [Aura](../cafe/phone-aura.png) · [Brief](../cafe/phone-brief.png) · [Payment review](../cafe/phone-stripe.png)

The screenshots show a local build with fictional data. The mobile captures use Chromium’s phone viewport. [Film file](../../frontend/public/cafe-story.mp4) · [English captions](../../frontend/public/cafe-story.vtt)
