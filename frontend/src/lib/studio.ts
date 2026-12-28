import type { Decision } from "./types";
export function hints(t: string) {
  const rules: [RegExp, string][] = [
    [
      /\b(?:modern|simple|clean|stylish)\b|आधुनिक/i,
      "Ask for a design reference",
    ],
    [/\b(?:asap|soon|quickly|jaldi)\b|जल्दी/i, "Ask for a launch date"],
    [
      /\b(?:\d+|one|two|three|four|five|teen|paanch)[ -]+pages?|(?:एक|दो|तीन|चार|पाँच|पांच|[०-९0-9]+) पेज/i,
      "Check the page count",
    ],
    [/payments?|stripe|razorpay|भुगतान/i, "Verify payment scope"],
    [/bookings?|book tables|बुकिंग/i, "Form or instant booking?"],
    [/photos?|फोटो/i, "Check who supplies photos"],
  ];
  const found = rules.flatMap(([r, label]) => {
    const match = t.match(r);
    return match ? [{ quote: match[0], label }] : [];
  });
  if (
    /^(?:photos? hum denge|हम फोटो देंगे)[.!]?$/im.test(
      t
        .split(/[.!?।]/)
        .map((x) => x.trim())
        .join("\n"),
    )
  ) {
    const photo = found.find((x) => x.label === "Check who supplies photos");
    if (photo) {
      photo.quote =
        t.match(/photos? hum denge|हम फोटो देंगे/i)?.[0] || photo.quote;
      photo.label = "Likely client-supplied · verify";
    }
  }
  if (t.trim().length > 15 && !/budget|₹|\$|usd|inr|बजट|rs\.?\s*\d/i.test(t))
    found.push({
      quote: "Budget",
      label: "No obvious amount. Check with client.",
    });
  return found;
}
export function health(ds: Decision[]) {
  const open = ds.filter((d) => ["Missing", "Unclear"].includes(d.status)),
    blockers = open.filter((d) => d.is_critical_blocker);
  return {
    open,
    blockers,
    settled: ds.length - open.length,
    score: ds.length
      ? Math.round((100 * (ds.length - open.length)) / ds.length)
      : 0,
  };
}
export function estimate(rate: number, hours: number[], day: number) {
  if (
    !hours.length ||
    ![rate, day, ...hours].every((v) => Number.isFinite(v) && v >= 0.001) ||
    day > 24 ||
    rate > 1e7 ||
    hours.some((h) => h > 1e4)
  )
    return null;
  const total = hours.reduce((a, b) => a + b, 0);
  return {
    hours: +total.toFixed(3),
    cost: Math.round(total * rate * 100) / 100,
    days: Math.ceil(total / day - 1e-10) || 1,
  };
}
export function listed(text: string) {
  const part = text.split("\n\n").find((x) => x.startsWith("Included work\n"));
  return (
    part
      ?.slice(14)
      .split("\n• ")
      .map((x) => x.replace(/^• /, ""))
      .filter(Boolean) ?? []
  );
}
