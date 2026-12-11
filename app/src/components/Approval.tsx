import { useId, useState } from "react";
import type { Theme } from "../types";
import { STORES } from "../data";

/** Whole dollars for an estimate, e.g. $1,180. */
const dollars = (n: number) => `$${Math.round(n).toLocaleString("en-CA")}`;

type Status = "pending" | "declining" | "approved" | "declined";

const REASONS = ["Keep the stock in store", "Wait for the restock", "Something else"] as const;

/**
 * The agent turns chat demand into a stock transfer it proposes, never one it makes.
 * A manager can approve, change the quantity, or decline with a reason, and undo either choice.
 */
export function Approval({ theme }: { theme: Theme }) {
  const store = STORES[theme.store];
  const t = store.merchant.transfer;
  const price = store.picks[0].price;

  const [status, setStatus] = useState<Status>("pending");
  const [qty, setQty] = useState(t.suggest);
  const [reason, setReason] = useState<string>(REASONS[0]);
  const id = useId();

  const leftInStore = t.onHand - qty;
  const value = dollars(Math.min(qty, t.asked) * price);

  return (
    <section className="sg" aria-labelledby={`${id}-h`}>
      <div className="sg-head">
        <span className={`sg-pill ${status === "approved" ? "ok" : status === "declined" ? "off" : ""}`}>
          {status === "approved" ? "Approved" : status === "declined" ? "Declined" : "Needs your approval"}
        </span>
        <small>Suggested by {theme.bot}, your store assistant</small>
      </div>

      <h3 id={`${id}-h`}>
        Move {qty} × {t.item} from {t.from} to online stock
      </h3>

      <ul className="sg-why" aria-label="Why the assistant suggests this">
        <li>
          <b>{t.asked}</b> shoppers asked for it in chat this week, and it's sold out online
        </li>
        <li>
          <b>{t.onHand}</b> in stock at {t.from}, which sold <b>{t.soldLastWeek}</b> last week
        </li>
        <li>
          Could recover up to <b>{value}</b> in orders, with <b>{leftInStore}</b> left in store
        </li>
      </ul>

      <div aria-live="polite">
        {status === "pending" && (
          <div className="sg-act">
            <div className="sg-qty" role="group" aria-label="Units to move">
              <button type="button" aria-label="One fewer" disabled={qty <= 1} onClick={() => setQty((q) => q - 1)}>
                −
              </button>
              <output aria-label={`${qty} units`}>{qty}</output>
              <button type="button" aria-label="One more" disabled={qty >= t.onHand} onClick={() => setQty((q) => q + 1)}>
                +
              </button>
            </div>
            <button type="button" className="sg-btn primary" onClick={() => setStatus("approved")}>
              Approve transfer
            </button>
            <button type="button" className="sg-btn" onClick={() => setStatus("declining")}>
              Decline
            </button>
          </div>
        )}

        {status === "declining" && (
          <fieldset className="sg-reasons">
            <legend>Why not? This helps {theme.bot} suggest better next time.</legend>
            {REASONS.map((r) => (
              <label key={r}>
                <input type="radio" name={`${id}-reason`} value={r} checked={reason === r} onChange={() => setReason(r)} />
                {r}
              </label>
            ))}
            <div className="sg-act">
              <button type="button" className="sg-btn primary" onClick={() => setStatus("declined")}>
                Confirm decline
              </button>
              <button type="button" className="sg-btn" onClick={() => setStatus("pending")}>
                Back
              </button>
            </div>
          </fieldset>
        )}

        {status === "approved" && (
          <div className="sg-done">
            <p>
              Transfer requested: {qty} moving from {t.from}, live online by {t.arrives}. Shoppers who asked to be notified
              will get a message when it's back.
            </p>
            <button type="button" className="sg-btn" onClick={() => setStatus("pending")}>
              Undo
            </button>
          </div>
        )}

        {status === "declined" && (
          <div className="sg-done">
            <p>
              Declined: {reason.toLowerCase()}. Nothing moved, and {theme.bot} will keep pointing shoppers to the restock date.
            </p>
            <button type="button" className="sg-btn" onClick={() => setStatus("pending")}>
              Undo
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
