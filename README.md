# Jim Business - Helper

A small, phone-friendly business helper for independent sellers. It runs as a static website with no install step or account required.

Live site: https://jim-business-helper.onrender.com/

## Open it

Open `index.html` in a modern browser, or serve this folder with any static web host. For example, from this folder run `python3 -m http.server 8000` and visit `http://localhost:8000`.

## Included tools

- **Receipts:** calculate a sale total, include a discount or delivery fee, then print the receipt or open WhatsApp with a shareable text version.
- **Customer balances:** save amounts due, record partial payments, mark a balance paid, and remove an entry.
- **Delivery fees:** calculate a quote from a starting fee, distance rate, and optional extra charge.
- **Business profile:** set the seller name, contact or social handle, and currency.
- **Light and dark themes:** follows the device setting until a visitor picks a theme; manual choices are remembered in that browser.

## How to use it

1. Open Business profile to set the business name, contact, and currency.
2. Create a receipt with the item, quantity, price, and payment status; then print it or share it through WhatsApp.
3. Add customer balances and record payments as they come in.
4. Calculate delivery by entering the distance, starting fee, and price per kilometer.

Profile details and balance notes are saved in the current browser using local storage. They do not sync to other devices or get uploaded by this site. Clearing browser storage removes them. WhatsApp sharing opens WhatsApp with a prepared message; the seller chooses whether and where to send it.
