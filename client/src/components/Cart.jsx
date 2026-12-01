import { useState } from "react"

export default function Cart({ items, onRemove, onCheckout }) {
  const [checkingOut, setCheckingOut] = useState(false)
  const [result, setResult] = useState(null)

  // Prices are floats, so round to cents to avoid totals like 12.600000000000001.
  const total = items.reduce((sum, item) => sum + item.price, 0)

  async function handleCheckout() {
    setCheckingOut(true)
    setResult(null)
    const outcome = await onCheckout()
    setCheckingOut(false)
    setResult(outcome)
  }

  return (
    <div style={{ padding: "16px 24px" }}>
      <h2 style={{ fontFamily: "'Bungee', cursive", color: "var(--teal)", fontSize: 22 }}>Cart</h2>

      {result && result.purchased > 0 && (
        <p role="status">
          Purchased {result.purchased} {result.purchased === 1 ? "item" : "items"}.
        </p>
      )}
      {result && result.failed.length > 0 && (
        <p className="error-text">
          No longer available: {result.failed.join(", ")}.
        </p>
      )}

      {items.length === 0 && <p>Your cart is empty.</p>}

      {items.map(item => (
        <div key={item.id} className="my-listing-row">
          <span><strong>{item.title}</strong> — ${item.price}</span>
          <button
            className="btn"
            style={{ borderColor: "var(--rust)", color: "var(--rust)" }}
            disabled={checkingOut}
            onClick={() => onRemove(item.id)}
          >
            Remove
          </button>
        </div>
      ))}

      {items.length > 0 && (
        <div className="cart-summary">
          <strong>Total: ${total.toFixed(2)}</strong>
          <button className="btn btn-primary" disabled={checkingOut} onClick={handleCheckout}>
            {checkingOut ? "Processing..." : "Checkout"}
          </button>
        </div>
      )}
    </div>
  )
}
